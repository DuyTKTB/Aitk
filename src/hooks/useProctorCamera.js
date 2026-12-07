/* ============================================================
   useProctorCamera — Giám sát camera khi thi (MediaPipe) — v3
   Nâng cấp so với v2:
     1. MƯỢT TRÊN CẢ ĐIỆN THOẠI & MÁY TÍNH:
        • Phân tầng phần cứng thực (desktop: EfficientDet-Lite2 INT8 448×448;
          mobile/máy tầm trung: EfficientDet-Lite0 INT8 4.6MB siêu nhẹ)
        • Không còn tắt AI điện thoại trên mobile hay cửa sổ <= 900px
        • Chạy xen kẽ theo từng pha (Staggered Time-Slicing): mỗi tick chỉ chạy
          1 model (Face / Object / Hand) rồi nhường main thread theo thời gian
          suy luận thực (Adaptive Latency Budget) → không đơ cuộn / chọn đáp án
        • Tạm dừng Object/Hand khi ẩn tab; dùng lại 1 canvas duy nhất tránh GC lag
     2. PHÁT HIỆN ĐIỆN THOẠI CHUẨN HƠN RÕ RỆT:
        • Cửa sổ trượt + Burst Verify (xác minh trong 1.0–1.8s thay vì 4–6s,
          rớt 1 frame mờ không bị mất dấu về 0)
        • ROI Crop Zoom: tự phóng to vùng quanh tay / vật nghi vấn để bắt điện
          thoại nhỏ, cầm nghiêng, màn hình tối hoặc để xa webcam
        • Kết hợp đa tín hiệu: Object (cell phone + remote có ngữ cảnh) + Hand
          (2 tay nhắn tin / cầm chụp đề, lọc chống cằm) + Gaze nhìn xuống + Screen Glow
        • Lọc hình học + chống báo oan máy tính Casio để yên sát mép bàn
        • Vẽ sẵn khung đỏ + % tin cậy trực tiếp lên ảnh bằng chứng gửi giáo viên
     3. VÁ TOÀN BỘ LỖI KỸ THUẬT:
        • Bỏ khóa cứng objectTried → tự retry có backoff khi mạng chập chờn
        • Timestamp tăng đơn điệu chuẩn cho MediaPipe VIDEO mode
        • Tách grace 3s riêng cho phone_detected (không miễn 12s đầu như trước)
        • Reset đầy đủ stateRef & tracker trong stop(); không trễ cảnh báo 6s chờ upload
   ============================================================ */
import { useEffect, useRef, useState, useCallback } from 'react';
import { storage } from '../lib/firebase.js';
import {
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage';
import {
  detectHardwareTier,
  AdaptiveBudgetController,
  evaluateObjectDetections,
  computeRoiCrop,
  remapRoiDetection,
  handBoundingBox,
  PhoneEvidenceTracker,
  analyzeScreenGlow,
  drawPhoneEvidenceOverlay,
} from '../lib/phoneDetectionEngine.js';

const NO_FACE_MS = 5000;
const MULTI_FACE_MS = 3000;
const LOOK_AWAY_MS = 5000;
const HAND_RAISE_MS = 1500;
const PHONE_LIKE_MS = 2200;

const COOLDOWN_MS = 15000;
const PHONE_COOLDOWN_MS = 12000;
const CAMERA_GRACE_MS = 12000;
const PHONE_GRACE_MS = 3000;
const UPLOAD_TIMEOUT_MS = 6000;
const UPLOAD_FAST_WAIT_MS = 1000;
const UPLOAD_MAX_FAILS = 2;
const UPLOAD_COOLDOWN_MS = 45000;
const MODEL_RETRY_MS = 8000;
const AUX_MODEL_MAX_RETRIES = 3;
const NEVER_SEEN_MS = 12000;
const COVERED_MS = 4000;
const FROZEN_TIME_MS = 5000;
const STATIC_FEED_MS = 7000;
const ROI_CANVAS_SIZE = 320;

/* Ưu tiên WASM cục bộ trong /models để tránh phụ thuộc CDN; fallback CDN đúng phiên bản @1.1.0 khi thiếu */
const WASM_SOURCES = [
  '/models',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm',
];

/* Firebase tự retry upload tới 10 phút → giảm còn 8 giây */
if (storage) {
  try { storage.maxUploadRetryTime = 8000; } catch { /* bỏ qua */ }
}

/* Dùng chung toàn app */
let sharedVisionModule = null;
let sharedFileset = null;
let sharedFaceDetector = null;
let sharedHandDetector = null;
let sharedObjectDetector = null;
let sharedObjectModelPath = null;
let sharedFaceLoadPromise = null;
let sharedAuxLoadPromise = null;
let lastFaceFailAt = 0;
let lastAuxFailAt = 0;
let auxRetryCount = 0;
let uploadFails = 0;
let lastUploadFailAt = 0;

/* Timestamp tăng nghiêm ngặt cho từng detector trong MediaPipe VIDEO mode */
const lastDetectorTs = { face: 0, hand: 0, object: 0 };
function nextDetectorTs(key) {
  const now = Math.floor(typeof performance !== 'undefined' ? performance.now() : Date.now());
  const prev = lastDetectorTs[key] || 0;
  const ts = now > prev ? now : prev + 1;
  lastDetectorTs[key] = ts;
  return ts;
}

function getOptimalVideoConstraints() {
  return detectHardwareTier().videoConstraints;
}

async function resolveVisionFileset() {
  if (sharedVisionModule && sharedFileset) {
    return { mod: sharedVisionModule, fileset: sharedFileset };
  }
  const mod = sharedVisionModule || await import('@mediapipe/tasks-vision');
  sharedVisionModule = mod;
  let lastErr;
  for (const src of WASM_SOURCES) {
    try {
      const fileset = await mod.FilesetResolver.forVisionTasks(src);
      sharedFileset = fileset;
      return { mod, fileset };
    } catch (e) {
      lastErr = e;
      console.warn(`[proctor] Fileset WASM (${src}) lỗi:`, e?.message);
    }
  }
  throw lastErr || new Error('Không tải được WASM MediaPipe.');
}

async function createWithFallback(Cls, fileset, modelAssetPath, extra, delegates = ['GPU', 'CPU']) {
  const list = Array.isArray(delegates) ? delegates : (delegates ? ['CPU', 'GPU'] : ['GPU', 'CPU']);
  let lastErr;
  for (const delegate of list) {
    try {
      return await Cls.createFromOptions(fileset, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'VIDEO',
        ...extra,
      });
    } catch (e) {
      lastErr = e;
      console.warn(`[proctor] ${Cls.name} (${modelAssetPath}, ${delegate}) lỗi:`, e?.message);
    }
  }
  throw lastErr || new Error(`Không khởi tạo được ${Cls.name}`);
}

/**
 * Tải ưu tiên FaceLandmarker trước để vào phòng thi/preflight tức thì,
 * đồng thời kích hoạt tải nền ObjectDetector + HandLandmarker không chặn UI.
 */
function ensureModels() {
  if (sharedFaceDetector) {
    ensureAuxModels();
    return Promise.resolve(true);
  }
  if (sharedFaceLoadPromise) return sharedFaceLoadPromise;
  if (Date.now() - lastFaceFailAt < MODEL_RETRY_MS) return Promise.resolve(false);

  const tier = detectHardwareTier();
  console.log(`[proctor] Bắt đầu load FaceLandmarker (tier=${tier.id})...`);

  sharedFaceLoadPromise = (async () => {
    const { mod, fileset } = await resolveVisionFileset();
    if (!sharedFaceDetector) {
      const preferCpuFace = tier.id === 'lowend';
      sharedFaceDetector = await createWithFallback(
        mod.FaceLandmarker,
        fileset,
        '/models/face_landmarker.task',
        { numFaces: 2, outputFaceBlendshapes: true },
        preferCpuFace
      );
      console.log('[proctor] FaceLandmarker OK');
    }
    // Khởi chạy tải model phụ (ObjectDetector + HandLandmarker) ở nền
    ensureAuxModels();
    return true;
  })()
    .catch((e) => {
      console.error('[proctor] Load FaceLandmarker lỗi:', e);
      lastFaceFailAt = Date.now();
      return false;
    })
    .finally(() => { sharedFaceLoadPromise = null; });

  return sharedFaceLoadPromise;
}

/**
 * Tải nền ObjectDetector (Lite2 INT8 cho máy tính / Lite0 INT8 cho điện thoại)
 * và HandLandmarker; hỗ trợ retry có backoff nếu mạng chập chờn.
 */
function ensureAuxModels() {
  const tier = detectHardwareTier();
  const needHand = tier.allowHand && !sharedHandDetector;
  const needObj = !sharedObjectDetector;
  if (!needObj && !needHand) return Promise.resolve(true);
  if (sharedAuxLoadPromise) return sharedAuxLoadPromise;
  if (auxRetryCount >= AUX_MODEL_MAX_RETRIES) return Promise.resolve(false);
  if (Date.now() - lastAuxFailAt < MODEL_RETRY_MS) return Promise.resolve(false);

  sharedAuxLoadPromise = (async () => {
    const { mod, fileset } = await resolveVisionFileset();
    let anyFail = false;

    // 1. Ưu tiên ObjectDetector (phát hiện điện thoại thật) trước HandLandmarker
    if (!sharedObjectDetector && mod.ObjectDetector) {
      let loaded = false;
      for (const spec of tier.objectModels) {
        const modelPath = typeof spec === 'string' ? spec : spec.path;
        const delegates = typeof spec === 'string' ? ['GPU', 'CPU'] : spec.delegates;
        try {
          sharedObjectDetector = await createWithFallback(
            mod.ObjectDetector,
            fileset,
            modelPath,
            {
              scoreThreshold: 0.24,
              maxResults: 6,
              categoryAllowlist: ['cell phone', 'remote'],
            },
            delegates
          );
          sharedObjectModelPath = modelPath;
          loaded = true;
          console.log(`[proctor] ObjectDetector OK (${modelPath}, tier=${tier.id})`);
          break;
        } catch (e) {
          console.warn(`[proctor] Thử ObjectDetector (${modelPath}) thất bại:`, e?.message);
        }
      }
      if (!loaded) anyFail = true;
    }

    // 2. HandLandmarker (bổ trợ phân tích tư thế tay & định vị ROI zoom)
    if (tier.allowHand && !sharedHandDetector && mod.HandLandmarker) {
      try {
        sharedHandDetector = await createWithFallback(
          mod.HandLandmarker,
          fileset,
          '/models/hand_landmarker.task',
          { numHands: 2 },
          ['GPU', 'CPU']
        );
        console.log('[proctor] HandLandmarker OK');
      } catch (e) {
        anyFail = true;
        console.warn('[proctor] Không load được HandLandmarker:', e?.message);
      }
    }

    if (anyFail) {
      auxRetryCount += 1;
      lastAuxFailAt = Date.now();
    } else {
      auxRetryCount = 0;
    }
    return !anyFail;
  })()
    .catch((e) => {
      auxRetryCount += 1;
      lastAuxFailAt = Date.now();
      console.warn('[proctor] Load aux models lỗi:', e?.message);
      return false;
    })
    .finally(() => { sharedAuxLoadPromise = null; });

  return sharedAuxLoadPromise;
}

function createInitialState() {
  return {
    noFaceSince: 0,
    multiFaceSince: 0,
    lookAwaySince: 0,
    handRaiseSince: 0,
    phoneLikeSince: 0,
    coveredSince: 0,
    frozenSince: 0,
    stalledSince: 0,
    lastFaceAt: 0,
    lastObjAt: 0,
    lastHandAt: 0,
    lastHandRoiAt: 0,
    lastFireAt: {},
    snapshotCount: 0,
    uploading: false,
    // Ngữ cảnh chia sẻ giữa các pha chạy xen kẽ (staggered)
    faceCount: 0,
    faceRawBox: null,
    gazeDown: false,
    lookAway: false,
    screenGlow: false,
    latestHands: [],
    handStatus: { handRaise: false, phoneLike: false, inTight: false, twoHandPhone: false },
  };
}

export function useProctorCamera({ active, examId, studentId, config, onEvent }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const mountedRef = useRef(true);
  const runIdRef = useRef(0);
  const onEventRef = useRef(onEvent);
  const configRef = useRef(config);
  const startTimeRef = useRef(0);
  const everSawFaceRef = useRef(false);
  const streamStableRef = useRef(false);
  const stableTimerRef = useRef(null);
  const muteTimerRef = useRef(null);
  const probeRef = useRef({
    canvas: null,
    ctx: null,
    prevLuma: null,
    baseBotBoost: null,
    baseBlueDiff: null,
    roiCanvas: null,
    roiCtx: null,
    snapCanvas: null,
    snapCtx: null,
    thumbCanvas: null,
    thumbCtx: null,
  });
  const calibRef = useRef({ samples: [], baseYaw: 0, basePitch: 0.28, ready: false });
  const budgetRef = useRef(null);
  const trackerRef = useRef(new PhoneEvidenceTracker());
  const stateRef = useRef(createInitialState());

  const [status, setStatus] = useState('idle');
  const [faces, setFaces] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => { onEventRef.current = onEvent; }, [onEvent]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const inGrace = (graceMs = CAMERA_GRACE_MS) =>
    startTimeRef.current > 0 && (Date.now() - startTimeRef.current) < graceMs;

  const shouldFire = (type) => {
    const now = Date.now();
    const cd = type === 'phone_detected' ? PHONE_COOLDOWN_MS : COOLDOWN_MS;
    const last = stateRef.current.lastFireAt[type] || 0;
    if (now - last < cd) return false;
    stateRef.current.lastFireAt[type] = now;
    return true;
  };

  const emitEvent = useCallback((type, severity, meta = {}) => {
    if (!mountedRef.current) return;
    try { onEventRef.current?.({ type, severity, meta, at: Date.now() }); } catch { /* */ }
  }, []);

  /* Chụp ảnh vi phạm ngay (có vẽ khung đỏ bbox nếu là phone_detected), upload nhanh không làm trễ cảnh báo */
  const captureSnapshot = useCallback(async (eventType, meta = {}) => {
    const st = stateRef.current;
    let inlineThumb = null;
    try {
      const cfg = configRef.current;
      if (!cfg?.snapshotOnEvent) return { snapshotUrl: null, inlineThumb: null };
      if (!examId || !studentId) return { snapshotUrl: null, inlineThumb: null };
      if (st.snapshotCount >= (cfg.maxSnapshots || 15)) return { snapshotUrl: null, inlineThumb: null };

      const v = videoRef.current;
      if (!v || !v.videoWidth || !v.videoHeight || v.readyState < 2) {
        return { snapshotUrl: null, inlineThumb: null };
      }

      const probe = probeRef.current;
      const w = eventType === 'phone_detected' ? 400 : 320;
      const h = Math.round((v.videoHeight / v.videoWidth) * w) || 240;
      if (!probe.snapCanvas) {
        probe.snapCanvas = document.createElement('canvas');
        probe.snapCtx = probe.snapCanvas.getContext('2d');
      }
      const canvas = probe.snapCanvas;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = probe.snapCtx;
      if (!ctx) return { snapshotUrl: null, inlineThumb: null };
      ctx.drawImage(v, 0, 0, w, h);

      // Vẽ khung đỏ + % tin cậy trực tiếp lên ảnh bằng chứng để giáo viên đối chiếu ngay (điện thoại vs Casio)
      if (eventType === 'phone_detected' && meta?.bbox) {
        drawPhoneEvidenceOverlay(ctx, w, h, meta);
      }

      // Tạo thumbnail dự phòng rõ nét (~4–7KB) để GV luôn xem được ảnh ngay cả khi mạng chậm/Storage lỗi
      try {
        const tw = eventType === 'phone_detected' ? 220 : 160;
        const th = Math.round((v.videoHeight / v.videoWidth) * tw) || 120;
        if (!probe.thumbCanvas) {
          probe.thumbCanvas = document.createElement('canvas');
          probe.thumbCtx = probe.thumbCanvas.getContext('2d');
        }
        if (probe.thumbCanvas.width !== tw || probe.thumbCanvas.height !== th) {
          probe.thumbCanvas.width = tw;
          probe.thumbCanvas.height = th;
        }
        probe.thumbCtx?.drawImage(canvas, 0, 0, tw, th);
        inlineThumb = probe.thumbCanvas.toDataURL('image/jpeg', eventType === 'phone_detected' ? 0.52 : 0.42);
      } catch { /* */ }

      const canUploadStorage = Boolean(
        storage &&
        !st.uploading &&
        (uploadFails < UPLOAD_MAX_FAILS || Date.now() - lastUploadFailAt >= UPLOAD_COOLDOWN_MS)
      );
      if (!canUploadStorage) {
        if (inlineThumb) st.snapshotCount += 1;
        return { snapshotUrl: null, inlineThumb };
      }

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.58));
      if (!blob) {
        if (inlineThumb) st.snapshotCount += 1;
        return { snapshotUrl: null, inlineThumb };
      }

      st.uploading = true;
      const ref = storageRef(storage, `proctor/${examId}/${studentId}/${Date.now()}_${eventType}.jpg`);
      const task = uploadBytesResumable(ref, blob, { contentType: 'image/jpeg' });

      const uploadPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          try { task.cancel(); } catch { /* */ }
          reject(new Error('upload timeout'));
        }, UPLOAD_TIMEOUT_MS);
        task.on(
          'state_changed',
          null,
          (err) => { clearTimeout(timer); reject(err); },
          () => { clearTimeout(timer); resolve(); }
        );
      })
        .then(() => getDownloadURL(ref))
        .then((url) => {
          st.snapshotCount += 1;
          uploadFails = 0;
          return url;
        })
        .catch((e) => {
          uploadFails += 1;
          lastUploadFailAt = Date.now();
          console.warn(
            `[proctor] snapshot lỗi (${uploadFails}/${UPLOAD_MAX_FAILS}):`, e?.code || e?.message
          );
          return null;
        })
        .finally(() => {
          st.uploading = false;
        });

      // Chờ tối đa 1 giây cho upload Storage; nếu mạng chậm vẫn trả inlineThumb ngay để không trễ cảnh báo!
      const fastUrl = await Promise.race([
        uploadPromise,
        new Promise((resolve) => setTimeout(() => resolve(undefined), UPLOAD_FAST_WAIT_MS)),
      ]);

      if (fastUrl) {
        return { snapshotUrl: fastUrl, inlineThumb: null };
      }
      if (inlineThumb) st.snapshotCount += 1;
      return { snapshotUrl: null, inlineThumb };
    } catch (e) {
      uploadFails += 1;
      lastUploadFailAt = Date.now();
      console.warn('[proctor] captureSnapshot lỗi:', e?.message);
      if (inlineThumb) st.snapshotCount += 1;
      return { snapshotUrl: null, inlineThumb };
    }
  }, [examId, studentId]);

  const fireEvent = useCallback(async (type, severity, meta = {}) => {
    const graceMs = type === 'phone_detected' ? PHONE_GRACE_MS : CAMERA_GRACE_MS;
    if (inGrace(graceMs)) {
      console.log('[proctor] Grace period — bỏ qua sự kiện:', type);
      return;
    }
    if (!shouldFire(type)) return;
    const { snapshotUrl, inlineThumb } = await captureSnapshot(type, meta);
    emitEvent(type, severity, { ...meta, snapshotUrl, inlineThumb });
  }, [captureSnapshot, emitEvent]);

  const waitForVideo = (timeoutMs = 3000) =>
    new Promise((resolve) => {
      const startAt = Date.now();
      const check = () => {
        if (videoRef.current) return resolve(videoRef.current);
        if (Date.now() - startAt > timeoutMs) return resolve(null);
        setTimeout(check, 50);
        return undefined;
      };
      check();
    });

  const releaseStream = (stream) => {
    try { stream?.getTracks().forEach((t) => t.stop()); } catch { /* */ }
  };

  const start = useCallback(async () => {
    if (streamRef.current) return true;

    const myRun = ++runIdRef.current;
    const stale = () => !mountedRef.current || myRun !== runIdRef.current;

    startTimeRef.current = Date.now();
    everSawFaceRef.current = false;
    streamStableRef.current = false;
    calibRef.current = { samples: [], baseYaw: 0, basePitch: 0.28, ready: false };
    budgetRef.current = new AdaptiveBudgetController(detectHardwareTier());
    trackerRef.current.reset();
    stateRef.current = createInitialState();
    clearTimeout(stableTimerRef.current);

    setStatus('starting');
    setErrorMsg('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: getOptimalVideoConstraints(),
        audio: false,
      });

      if (stale()) { releaseStream(stream); return false; }
      streamRef.current = stream;

      const v = await waitForVideo(3000);
      if (stale()) { releaseStream(stream); if (streamRef.current === stream) streamRef.current = null; return false; }
      if (!v) {
        setStatus('error');
        setErrorMsg('Không tìm thấy thẻ video.');
        releaseStream(stream);
        streamRef.current = null;
        return false;
      }

      v.srcObject = stream;
      v.muted = true;
      v.playsInline = true;
      try {
        await v.play();
      } catch (playErr) {
        console.warn('[proctor] video.play() lỗi:', playErr?.name);
      }
      if (stale()) { releaseStream(stream); if (streamRef.current === stream) streamRef.current = null; return false; }

      stableTimerRef.current = setTimeout(() => { streamStableRef.current = true; }, 2000);

      const track = stream.getVideoTracks()[0];
      if (track) {
        track.addEventListener('ended', () => {
          if (!mountedRef.current || myRun !== runIdRef.current) return;
          if (!streamStableRef.current) {
            console.log('[proctor] Track ended trong grace — bỏ qua');
            return;
          }
          setStatus('lost');
          fireEvent('camera_lost', 'hard');
        });
        track.addEventListener('mute', () => {
          clearTimeout(muteTimerRef.current);
          muteTimerRef.current = setTimeout(() => {
            if (!mountedRef.current || myRun !== runIdRef.current) return;
            if (track.muted || track.readyState === 'ended') {
              fireEvent('camera_lost', 'hard', { reason: 'track_muted' });
            }
          }, 2500);
        });
        track.addEventListener('unmute', () => {
          clearTimeout(muteTimerRef.current);
        });
      }

      setStatus('ok');
      return true;
    } catch (e) {
      console.warn('[proctor] getUserMedia lỗi:', e?.name, e?.message);
      if (stale()) return false;
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') {
        setStatus('denied');
        setErrorMsg('Bạn đã từ chối quyền camera.');
      } else if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') {
        setStatus('unavailable');
        setErrorMsg('Không tìm thấy camera.');
      } else {
        setStatus('error');
        setErrorMsg(e.message || 'Không mở được camera.');
      }
      return false;
    }
  }, [fireEvent]);

  const stop = useCallback(() => {
    runIdRef.current += 1; // vô hiệu mọi start() đang chờ
    clearTimeout(stableTimerRef.current);
    clearTimeout(muteTimerRef.current);
    releaseStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      try { videoRef.current.srcObject = null; } catch { /* */ }
    }
    lastVideoTimeRef.current = -1;
    everSawFaceRef.current = false;
    streamStableRef.current = false;
    probeRef.current.prevLuma = null;
    probeRef.current.baseBotBoost = null;
    probeRef.current.baseBlueDiff = null;
    calibRef.current = { samples: [], baseYaw: 0, basePitch: 0.28, ready: false };
    trackerRef.current.reset();
    stateRef.current = createInitialState();
    if (mountedRef.current) {
      setStatus('idle');
      setFaces(0);
    }
  }, []);

  /* Load model sớm khi bật */
  useEffect(() => {
    if (active) ensureModels().then((ok) => {
      if (!ok && mountedRef.current) setErrorMsg('Không tải được model nhận diện.');
    });
  }, [active]);

  /* Vòng detect chạy xen kẽ (Staggered Time-Slicing) — KHÔNG chạy dồn 3 model cùng 1 tick */
  useEffect(() => {
    if (!active || status !== 'ok') return undefined;

    if (!budgetRef.current) {
      budgetRef.current = new AdaptiveBudgetController(detectHardwareTier());
    }

    let cancelled = false;
    let timerId = null;

    const getRoiCanvas = () => {
      const probe = probeRef.current;
      if (!probe.roiCanvas) {
        const c = document.createElement('canvas');
        c.width = ROI_CANVAS_SIZE;
        c.height = ROI_CANVAS_SIZE;
        probe.roiCanvas = c;
        probe.roiCtx = c.getContext('2d', { willReadFrequently: false });
      }
      return { canvas: probe.roiCanvas, ctx: probe.roiCtx };
    };

    const runRoiObjectCheck = (video, normBox, context) => {
      const crop = computeRoiCrop(normBox, video.videoWidth, video.videoHeight);
      if (!crop || !sharedObjectDetector) return null;
      const { canvas, ctx } = getRoiCanvas();
      if (!ctx) return null;
      ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, ROI_CANVAS_SIZE, ROI_CANVAS_SIZE);
      const t0 = performance.now();
      const roiRes = sharedObjectDetector.detectForVideo(canvas, nextDetectorTs('object'));
      budgetRef.current.recordLatency('object', performance.now() - t0);
      const roiBest = evaluateObjectDetections(
        roiRes?.detections || [],
        ROI_CANVAS_SIZE,
        ROI_CANVAS_SIZE,
        { gazeDown: context.gazeDown, screenGlow: context.screenGlow }
      );
      if (!roiBest) return null;
      return remapRoiDetection(roiBest, crop, ROI_CANVAS_SIZE, video.videoWidth, video.videoHeight);
    };

    const runFaceStep = (v, nowMs, cfg, checks, grace) => {
      const st = stateRef.current;
      const budget = budgetRef.current;
      st.lastFaceAt = nowMs;

      // Kiểm tra đứng hình / nguồn video ngừng cập nhật kể cả khi MediaPipe chưa sẵn sàng
      if (v.currentTime === lastVideoTimeRef.current) {
        if (!grace) {
          if (!st.stalledSince) st.stalledSince = nowMs;
          else if (nowMs - st.stalledSince >= FROZEN_TIME_MS) {
            fireEvent('camera_frozen', 'hard', { reason: 'video_stalled' });
            st.stalledSince = nowMs;
          }
        }
        return 0;
      }
      st.stalledSince = 0;
      lastVideoTimeRef.current = v.currentTime;

      let workMs = 0;
      let faceCount = 0;
      let lookAway = false;
      let gazeDown = false;
      let faceRawBox = null;

      if (sharedFaceDetector) {
        try {
          const t0 = performance.now();
          const res = sharedFaceDetector.detectForVideo(v, nextDetectorTs('face'));
          workMs = performance.now() - t0;
          budget.recordLatency('face', workMs);

          faceCount = res?.faceLandmarks?.length || 0;
          if (mountedRef.current) setFaces((prev) => (prev === faceCount ? prev : faceCount));
          if (faceCount > 0) everSawFaceRef.current = true;
          if (faceCount >= 1) faceRawBox = rawBoxOf(res.faceLandmarks[0]);
          if (faceCount === 1) {
            updatePoseCalibration(calibRef.current, res.faceLandmarks[0]);
            const cats = res?.faceBlendshapes?.[0]?.categories;
            gazeDown = isGazeLookingDown(res.faceLandmarks[0], cats, calibRef.current);
            if (checks.lookAway) {
              lookAway = analyzeGazeAndHead(res.faceLandmarks[0], cats, calibRef.current);
            }
          }
        } catch { /* bỏ qua lỗi từng frame */ }
      }

      st.faceCount = faceCount;
      st.faceRawBox = faceRawBox;
      st.lookAway = lookAway;
      st.gazeDown = gazeDown;

      // Kiểm tra độ sáng, chi tiết cạnh (che camera), ảnh tĩnh & ánh sáng màn hình hắt lên mặt (~0.1ms)
      const liveness = analyzeFrameLiveness(v, probeRef.current);
      st.screenGlow = Boolean(liveness?.screenGlow?.glow);

      if (liveness && !grace) {
        const isCovered = isFrameCovered(liveness, sharedFaceDetector ? faceCount : 0);
        if (isCovered) {
          if (!st.coveredSince) st.coveredSince = nowMs;
          else if (nowMs - st.coveredSince >= COVERED_MS) {
            fireEvent('camera_covered', 'hard', {
              meanLuma: Math.round(liveness.meanLuma),
              lumaStd: Number(liveness.lumaStd.toFixed(1)),
              meanEdge: Number(liveness.meanEdge.toFixed(1)),
            });
            st.coveredSince = nowMs;
          }
        } else {
          st.coveredSince = 0;
        }

        if (liveness.frameDiff !== null && liveness.frameDiff < 0.18 && !isCovered) {
          if (!st.frozenSince) st.frozenSince = nowMs;
          else if (nowMs - st.frozenSince >= STATIC_FEED_MS) {
            fireEvent('camera_frozen', 'hard', {
              reason: 'static_feed',
              frameDiff: Number(liveness.frameDiff.toFixed(2)),
            });
            st.frozenSince = nowMs;
          }
        } else {
          st.frozenSince = 0;
        }
      } else {
        st.coveredSince = 0;
        st.frozenSince = 0;
      }

      if (!sharedFaceDetector) {
        ensureModels();
        return workMs;
      }

      // no_face
      const neverSeen = !everSawFaceRef.current && nowMs - startTimeRef.current > NEVER_SEEN_MS;
      const neverSeenSeverity = (cfg.camera === 'required' || cfg.lockdown || cfg.strictMode) ? 'hard' : 'soft';
      if (checks.noFace && (everSawFaceRef.current || neverSeen) && !grace) {
        if (faceCount === 0) {
          if (!st.noFaceSince) st.noFaceSince = nowMs;
          else if (nowMs - st.noFaceSince >= NO_FACE_MS) {
            fireEvent('no_face', neverSeen ? neverSeenSeverity : 'hard', { duration: NO_FACE_MS, neverSeen });
            st.noFaceSince = nowMs;
          }
        } else st.noFaceSince = 0;
      } else st.noFaceSince = 0;

      // multi_face
      if (checks.multiFace && !grace) {
        if (faceCount > 1) {
          if (!st.multiFaceSince) st.multiFaceSince = nowMs;
          else if (nowMs - st.multiFaceSince >= MULTI_FACE_MS) {
            fireEvent('multi_face', 'hard', { count: faceCount });
            st.multiFaceSince = nowMs;
          }
        } else st.multiFaceSince = 0;
      } else st.multiFaceSince = 0;

      // look_away
      if (checks.lookAway && !grace) {
        if (lookAway) {
          if (!st.lookAwaySince) st.lookAwaySince = nowMs;
          else if (nowMs - st.lookAwaySince >= LOOK_AWAY_MS) {
            fireEvent('look_away', 'soft');
            st.lookAwaySince = nowMs;
          }
        } else st.lookAwaySince = 0;
      } else st.lookAwaySince = 0;

      return workMs;
    };

    const runObjectStep = (v, nowMs, checks) => {
      const st = stateRef.current;
      const budget = budgetRef.current;
      const tracker = trackerRef.current;
      st.lastObjAt = nowMs;

      if (!sharedObjectDetector) {
        ensureAuxModels();
        return 0;
      }
      if (!checks.phoneLike || inGrace(PHONE_GRACE_MS)) return 0;

      let workMs = 0;
      try {
        const t0 = performance.now();
        const dets = sharedObjectDetector.detectForVideo(v, nextDetectorTs('object'))?.detections || [];
        workMs = performance.now() - t0;
        budget.recordLatency('object', workMs);

        const ctxInfo = {
          hands: st.latestHands,
          faceBox: st.faceRawBox,
          gazeDown: st.gazeDown,
          screenGlow: st.screenGlow,
        };
        let candidate = evaluateObjectDetections(dets, v.videoWidth, v.videoHeight, ctxInfo);

        // ROI Crop Zoom: phóng to vùng nghi vấn mập mờ (0.24..0.57 hoặc remote) để xác nhận cực chuẩn
        if (candidate && candidate.needsRoiVerify && budget.canUseRoiZoom()) {
          const roiCand = runRoiObjectCheck(v, candidate.box, ctxInfo);
          if (roiCand && roiCand.label === 'cell phone' && roiCand.effectiveScore > candidate.effectiveScore) {
            candidate = roiCand;
          }
        } else if (
          !candidate &&
          st.latestHands.length > 0 &&
          (st.handStatus.phoneLike || st.handStatus.twoHandPhone || (st.gazeDown && st.screenGlow)) &&
          budget.canUseRoiZoom() &&
          budget.emaObjMs < 150 &&
          nowMs - st.lastHandRoiAt > 2200
        ) {
          // Trường hợp điện thoại nhỏ cầm trên tay bị bỏ lọt ở khung hình rộng → zoom quanh bàn tay
          st.lastHandRoiAt = nowMs;
          const hb = handBoundingBox(st.latestHands[0]);
          if (hb) {
            const roiCand = runRoiObjectCheck(v, hb, ctxInfo);
            if (roiCand && roiCand.label === 'cell phone' && roiCand.rawScore >= 0.34) {
              candidate = roiCand;
            }
          }
        }

        const obs = tracker.pushObservation(nowMs, candidate, {
          gazeDown: st.gazeDown,
          handPhonePosture: Boolean(st.handStatus.phoneLike || st.handStatus.twoHandPhone),
          screenGlow: st.screenGlow,
        });

        if (obs.triggered && obs.best) {
          fireEvent('phone_detected', 'hard', {
            source: obs.best.roiVerified ? 'object_roi' : 'object',
            label: obs.best.label,
            score: Number(obs.best.effectiveScore.toFixed(2)),
            rawScore: Number(obs.best.rawScore.toFixed(2)),
            hits: obs.hits,
            bbox: {
              x0: Number(obs.best.box.x0.toFixed(3)),
              y0: Number(obs.best.box.y0.toFixed(3)),
              w: Number(obs.best.box.w.toFixed(3)),
              h: Number(obs.best.box.h.toFixed(3)),
            },
            roiVerified: obs.best.roiVerified,
            model: sharedObjectModelPath ? sharedObjectModelPath.split('/').pop() : 'unknown',
            tier: budget.tier.id,
          });
        }
      } catch { /* bỏ qua lỗi từng frame */ }

      return workMs;
    };

    const runHandStep = (v, nowMs, checks, grace) => {
      const st = stateRef.current;
      const budget = budgetRef.current;
      st.lastHandAt = nowMs;

      if (!sharedHandDetector) {
        ensureAuxModels();
        return 0;
      }
      if (!st.faceRawBox || (!checks.handRaise && !checks.phoneLike)) {
        st.latestHands = [];
        st.phoneLikeSince = 0;
        st.handRaiseSince = 0;
        return 0;
      }

      let workMs = 0;
      let handStatus = { handRaise: false, phoneLike: false, inTight: false, twoHandPhone: false };
      try {
        const t0 = performance.now();
        const hands = sharedHandDetector.detectForVideo(v, nextDetectorTs('hand'))?.landmarks || [];
        workMs = performance.now() - t0;
        budget.recordLatency('hand', workMs);

        st.latestHands = hands;
        handStatus = classifyHandNearFace(hands, st.faceRawBox, {
          gazeDown: st.gazeDown,
          hasObjectHint: trackerRef.current.isInBurst(nowMs),
          screenGlow: st.screenGlow,
        });
        st.handStatus = handStatus;
      } catch {
        st.latestHands = [];
      }

      const phoneHit = checks.phoneLike && (handStatus.phoneLike || handStatus.twoHandPhone);
      if (phoneHit && !grace) {
        if (!st.phoneLikeSince) st.phoneLikeSince = nowMs;
        else if (nowMs - st.phoneLikeSince >= PHONE_LIKE_MS) {
          fireEvent('phone_like', 'soft', {
            twoHand: Boolean(handStatus.twoHandPhone),
            gazeDown: st.gazeDown,
          });
          st.phoneLikeSince = nowMs;
        }
      } else st.phoneLikeSince = 0;

      const handHit = checks.handRaise && (handStatus.handRaise || (!checks.phoneLike && handStatus.inTight));
      if (handHit && !phoneHit && !grace) {
        if (!st.handRaiseSince) st.handRaiseSince = nowMs;
        else if (nowMs - st.handRaiseSince >= HAND_RAISE_MS) {
          fireEvent('hand_raise', 'soft');
          st.handRaiseSince = nowMs;
        }
      } else st.handRaiseSince = 0;

      return workMs;
    };

    const tick = () => {
      if (cancelled) return;
      const v = videoRef.current;
      const budget = budgetRef.current;
      const st = stateRef.current;

      if (!v || v.readyState < 2 || !v.videoWidth) {
        timerId = setTimeout(tick, 350);
        return;
      }

      // Tự khôi phục phát video nếu iOS/Safari tạm dừng <video> sau khi quay lại tab trong khi stream vẫn sống
      if (v.paused && streamRef.current?.getVideoTracks().some((t) => t.readyState === 'live')) {
        try { v.play()?.catch?.(() => {}); } catch { /* */ }
      }

      const nowMs = Date.now();
      const grace = inGrace(CAMERA_GRACE_MS);
      const cfg = configRef.current || {};
      const checks = cfg.cameraChecks
        || { noFace: true, multiFace: true, lookAway: true, handRaise: true, phoneLike: true };
      const tabHidden = typeof document !== 'undefined' && document.hidden;

      const inBurst = trackerRef.current.isInBurst(nowMs);
      const faceDue = nowMs - st.lastFaceAt >= budget.getFaceIntervalMs();
      const objDue = !tabHidden && checks.phoneLike && (nowMs - st.lastObjAt >= budget.getObjectIntervalMs(inBurst));
      const handDue = !tabHidden && (checks.handRaise || checks.phoneLike) && (nowMs - st.lastHandAt >= budget.getHandIntervalMs());

      // Mỗi nhịp chỉ thực thi ĐÚNG 1 model rồi nhường main thread → giữ giao diện 60fps trên cả mobile lẫn PC
      let workMs = 0;
      try {
        if (inBurst && objDue) {
          workMs = runObjectStep(v, nowMs, checks);
        } else if (faceDue) {
          workMs = runFaceStep(v, nowMs, cfg, checks, grace);
        } else if (objDue) {
          workMs = runObjectStep(v, nowMs, checks);
        } else if (handDue) {
          workMs = runHandStep(v, nowMs, checks, grace);
        }
      } catch { /* không để lỗi khung hình làm chết vòng lặp */ }

      // Tính thời gian chờ tối ưu đến pha kế tiếp
      const nextNow = Date.now();
      const remainFace = Math.max(0, budget.getFaceIntervalMs() - (nextNow - st.lastFaceAt));
      const remainObj = (!tabHidden && checks.phoneLike && !budget.objectPaused)
        ? Math.max(0, budget.getObjectIntervalMs(trackerRef.current.isInBurst(nextNow)) - (nextNow - st.lastObjAt))
        : 2000;
      const remainHand = (!tabHidden && (checks.handRaise || checks.phoneLike) && !budget.handPaused)
        ? Math.max(0, budget.getHandIntervalMs() - (nextNow - st.lastHandAt))
        : 2000;

      const soonest = Math.min(remainFace, remainObj, remainHand);
      const minYield = budget.getYieldGapMs(workMs);
      const delay = Math.max(minYield, Math.min(soonest, 900));
      timerId = setTimeout(tick, delay);
    };

    timerId = setTimeout(tick, 220);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [active, status, fireEvent]);

  useEffect(() => {
    if (active) start();
    return () => { stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return {
    videoRef,
    status,
    faces,
    errorMsg,
    start,
    stop,
    snapshotCount: stateRef.current.snapshotCount,
  };
}

/* Phân tích độ sáng + mật độ cạnh + chênh lệch frame + ánh sáng màn hình hắt lên mặt trên canvas 24x18 */
function analyzeFrameLiveness(video, probe) {
  try {
    const w = 24;
    const h = 18;
    if (!probe.canvas) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      probe.canvas = c;
      probe.ctx = c.getContext('2d', { willReadFrequently: true });
    }
    const ctx = probe.ctx;
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const n = w * h;
    const luma = new Float32Array(n);
    let sum = 0;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      luma[p] = y;
      sum += y;
    }
    const meanLuma = sum / n;
    let varSum = 0;
    let diffSum = 0;
    let edgeSum = 0;
    let edgeCount = 0;
    const prev = probe.prevLuma;
    for (let p = 0; p < n; p++) {
      const d = luma[p] - meanLuma;
      varSum += d * d;
      if (prev) diffSum += Math.abs(luma[p] - prev[p]);
      const col = p % w;
      const row = (p - col) / w;
      if (col < w - 1) { edgeSum += Math.abs(luma[p] - luma[p + 1]); edgeCount++; }
      if (row < h - 1) { edgeSum += Math.abs(luma[p] - luma[p + w]); edgeCount++; }
    }
    const lumaStd = Math.sqrt(varSum / n);
    const meanEdge = edgeCount ? edgeSum / edgeCount : 0;
    const frameDiff = prev ? diffSum / n : null;
    probe.prevLuma = luma;
    const screenGlow = analyzeScreenGlow(data, w, h, probe);
    return { meanLuma, lumaStd, meanEdge, frameDiff, screenGlow };
  } catch {
    return null;
  }
}

/** Kết hợp mật độ cạnh & kết quả nhận diện mặt để tránh báo nhầm ở phòng tối */
export function isFrameCovered(liveness, faceCount = 0) {
  if (!liveness || faceCount > 0) return false;
  const edge = liveness.meanEdge ?? 99;
  if (liveness.meanLuma < 12 && liveness.lumaStd < 8 && edge < 3.0) return true;
  return liveness.lumaStd < 2.2 || (liveness.lumaStd < 7.0 && edge < 1.6);
}

/* ============ HÌNH HỌC & ÁNH MẮT ============ */
export function rawBoxOf(lm) {
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const p of lm) {
    if (p.x < x0) x0 = p.x;
    if (p.x > x1) x1 = p.x;
    if (p.y < y0) y0 = p.y;
    if (p.y > y1) y1 = p.y;
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

export function padBox(box, ratio = 0.5) {
  return {
    x0: box.x0 - box.w * ratio,
    x1: box.x1 + box.w * ratio,
    y0: box.y0 - box.h * ratio,
    y1: box.y1 + box.h * ratio,
  };
}

export function computeHeadMetrics(lm) {
  if (!lm || lm.length < 468) return null;
  const nose = lm[1];
  const leftCheek = lm[234];
  const rightCheek = lm[454];
  const chin = lm[152];
  const leftEye = lm[159];
  if (!nose || !leftCheek || !rightCheek || !chin || !leftEye) return null;

  const dx = (rightCheek.x - leftCheek.x) || 1e-6;
  const yaw = (nose.x - leftCheek.x) / dx - 0.5;
  const faceH = Math.abs(chin.y - leftEye.y) || 1e-6;
  const pitch = (chin.y - nose.y) / faceH;
  return { yaw, pitch };
}

const clampNum = (v, min, max) => Math.max(min, Math.min(max, v));

export function updatePoseCalibration(calib, lm) {
  if (!calib || calib.ready) return;
  const m = computeHeadMetrics(lm);
  if (!m) return;
  // Chỉ lấy mẫu chuẩn khi tư thế ban đầu tương đối thẳng camera
  if (Math.abs(m.yaw) > 0.22 || m.pitch < 0.14 || m.pitch > 0.44) return;
  calib.samples.push(m);
  if (calib.samples.length >= 5) {
    const n = calib.samples.length;
    const avgYaw = calib.samples.reduce((s, x) => s + x.yaw, 0) / n;
    const avgPitch = calib.samples.reduce((s, x) => s + x.pitch, 0) / n;
    calib.baseYaw = clampNum(avgYaw, -0.12, 0.12);
    calib.basePitch = clampNum(avgPitch, 0.18, 0.38);
    calib.ready = true;
  }
}

/** Phát hiện riêng trạng thái cúi đầu hoặc liếc mắt xuống (dấu hiệu đọc/bấm điện thoại dưới bàn) */
export function isGazeLookingDown(lm, blendshapeCategories = null, calib = null) {
  const m = computeHeadMetrics(lm);
  if (m) {
    const basePitch = calib?.ready ? calib.basePitch : 0.28;
    // Khi cúi đầu xuống, khoảng cách (chin.y - nose.y) thu nhỏ đáng kể so với basePitch
    if (basePitch - m.pitch > 0.11) return true;
  }
  if (Array.isArray(blendshapeCategories) && blendshapeCategories.length > 0) {
    let downL = 0, downR = 0;
    for (const c of blendshapeCategories) {
      if (c.categoryName === 'eyeLookDownLeft') downL = c.score || 0;
      else if (c.categoryName === 'eyeLookDownRight') downR = c.score || 0;
    }
    if ((downL + downR) / 2 > 0.50) return true;
  }
  return false;
}

export function analyzeGazeAndHead(lm, blendshapeCategories = null, calib = null) {
  const m = computeHeadMetrics(lm);
  if (!m) return false;
  const baseYaw = calib?.ready ? calib.baseYaw : 0;
  const basePitch = calib?.ready ? calib.basePitch : 0.28;
  const yawOff = Math.abs(m.yaw - baseYaw);
  const pitchOff = Math.abs(m.pitch - basePitch);
  if (yawOff > 0.18 || pitchOff > 0.17) return true;

  if (Array.isArray(blendshapeCategories) && blendshapeCategories.length > 0) {
    let downL = 0, downR = 0, outL = 0, inL = 0, outR = 0, inR = 0;
    for (const c of blendshapeCategories) {
      switch (c.categoryName) {
        case 'eyeLookDownLeft': downL = c.score || 0; break;
        case 'eyeLookDownRight': downR = c.score || 0; break;
        case 'eyeLookOutLeft': outL = c.score || 0; break;
        case 'eyeLookInLeft': inL = c.score || 0; break;
        case 'eyeLookOutRight': outR = c.score || 0; break;
        case 'eyeLookInRight': inR = c.score || 0; break;
        default: break;
      }
    }
    if ((downL + downR) / 2 > 0.58) return true;
    if ((outL + inR) / 2 > 0.62 || (outR + inL) / 2 > 0.62) return true;
  }
  return false;
}

const dist2D = (a, b) => Math.hypot((a?.x || 0) - (b?.x || 0), (a?.y || 0) - (b?.y || 0));

function countPointsInBox(hand, box) {
  let hit = 0;
  for (const p of hand) {
    if (p.x >= box.x0 && p.x <= box.x1 && p.y >= box.y0 && p.y <= box.y1) {
      hit++;
      if (hit >= 5) return true;
    }
  }
  return false;
}

/**
 * Phân biệt tư thế cầm điện thoại (1 tay giơ chụp / 2 tay nhắn tin dưới cằm)
 * với đưa tay che mặt và chống cằm suy nghĩ (giảm báo oan khi có context).
 */
export function classifyHandNearFace(hands, faceRawBox, context = null) {
  if (!Array.isArray(hands) || !hands.length || !faceRawBox) {
    return { handRaise: false, phoneLike: false, inTight: false, twoHandPhone: false };
  }
  const tightBox = padBox(faceRawBox, 0.2);
  const looseBox = padBox(faceRawBox, 0.55);
  const hasContext = Boolean(context);
  const gazeDown = Boolean(context?.gazeDown);
  const hasObjectHint = Boolean(context?.hasObjectHint);
  const screenGlow = Boolean(context?.screenGlow);

  let handRaise = false;
  let phoneLike = false;
  let inTightAny = false;
  let twoHandPhone = false;
  const curledPalms = [];

  for (const h of hands) {
    if (!h || !h.length) continue;
    const inTight = countPointsInBox(h, tightBox);
    const inLoose = inTight || countPointsInBox(h, looseBox);
    if (inTight) inTightAny = true;

    if (h.length < 21) {
      if (inTight) handRaise = true;
      continue;
    }

    const palmSize = dist2D(h[9], h[0]) || 1e-6;
    const avgTipDist = (dist2D(h[8], h[0]) + dist2D(h[12], h[0]) + dist2D(h[16], h[0])) / 3;
    const curlRatio = avgTipDist / palmSize;
    const palmWidthRatio = dist2D(h[4], h[17]) / palmSize;
    const isCurledOrEdge = curlRatio < 1.48 || palmWidthRatio < 0.65;

    if (isCurledOrEdge) {
      curledPalms.push({ palm: h[9], wrist: h[0], inTight, inLoose });
    }

    if (!inLoose) continue;

    if (isCurledOrEdge) {
      // Lọc chống cằm / đẩy kính khi có ngữ cảnh thực tế:
      // 1 tay đơn lẻ đặt sát rìa dưới cằm trong khi mắt vẫn nhìn thẳng màn hình và không có dấu hiệu object/screenGlow → không báo oan
      const palm = h[9];
      const wrist = h[0];
      const looksLikeChinRest =
        hasContext &&
        hands.length === 1 &&
        !gazeDown &&
        !hasObjectHint &&
        !screenGlow &&
        palm.y >= faceRawBox.y1 - faceRawBox.h * 0.22 &&
        wrist.y > palm.y;

      if (!looksLikeChinRest) {
        phoneLike = true;
      }
    } else if (inTight) {
      handRaise = true;
    }
  }

  // Phát hiện 2 tay chụm gần nhau dưới mặt / trước ngực (tư thế nhắn tin hoặc cầm điện thoại 2 tay)
  if (hands.length >= 2 && curledPalms.length >= 1) {
    const p0 = hands[0]?.[9];
    const p1 = hands[1]?.[9];
    if (p0 && p1) {
      const palmGap = dist2D(p0, p1);
      const belowEyes = p0.y > faceRawBox.y0 + faceRawBox.h * 0.45 && p1.y > faceRawBox.y0 + faceRawBox.h * 0.45;
      if (belowEyes && palmGap < Math.max(0.28, faceRawBox.w * 1.45)) {
        if (!hasContext || gazeDown || hasObjectHint || screenGlow || curledPalms.length >= 2) {
          twoHandPhone = true;
          phoneLike = true;
        }
      }
    }
  }

  return { handRaise, phoneLike, inTight: inTightAny, twoHandPhone };
}

/* ============================================================
   useCameraPreflight — TEST CAMERA trước khi vào thi
   • Bật camera, nhận diện khuôn mặt; thấy đúng 1 mặt liên tục (~1,6s) → ready = true
   • Không tải được model nhận diện → degraded: vẫn cho vào (không chặn oan) nhưng báo rõ
   • release() phải gọi trước khi vào phòng thi để nhả camera cho useProctorCamera
   ============================================================ */
export function useCameraPreflight({ active, requireAiModel = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const okCountRef = useRef(0);
  const runRef = useRef(0);
  const [status, setStatus] = useState('idle');
  const [faces, setFaces] = useState(0);
  const [ready, setReady] = useState(false);
  const [modelOk, setModelOk] = useState(null);

  const release = useCallback(() => {
    runRef.current += 1;
    try { streamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* */ }
    streamRef.current = null;
    if (videoRef.current) { try { videoRef.current.srcObject = null; } catch { /* */ } }
  }, []);

  const start = useCallback(async () => {
    release();
    const myRun = runRef.current;
    okCountRef.current = 0;
    setReady(false);
    setFaces(0);
    setStatus('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: getOptimalVideoConstraints(), audio: false,
      });
      if (myRun !== runRef.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      streamRef.current = stream;
      let v = null;
      for (let i = 0; i < 60 && !v; i++) {
        v = videoRef.current;
        // eslint-disable-next-line no-await-in-loop
        if (!v) await new Promise((r) => setTimeout(r, 50));
      }
      if (!v || myRun !== runRef.current) { release(); return; }
      v.srcObject = stream;
      v.muted = true;
      v.playsInline = true;
      try { await v.play(); } catch { /* */ }
      setStatus('ok');
    } catch (e) {
      if (myRun !== runRef.current) return;
      if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') setStatus('denied');
      else if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') setStatus('unavailable');
      else setStatus('error');
    }
  }, [release]);

  useEffect(() => {
    if (active) start(); else { release(); setStatus('idle'); setReady(false); setFaces(0); }
    return () => release();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;
    let alive = true;
    ensureModels().then((ok) => { if (alive) setModelOk(!!ok && !!sharedFaceDetector); });
    return () => { alive = false; };
  }, [active]);

  const degraded = status === 'ok' && modelOk === false;
  useEffect(() => {
    if (degraded && !requireAiModel) setReady(true);
  }, [degraded, requireAiModel]);

  useEffect(() => {
    if (!active || status !== 'ok') return undefined;
    const id = setInterval(() => {
      const v = videoRef.current;
      if (!v || v.readyState < 2 || !v.videoWidth || !sharedFaceDetector) return;
      try {
        const n = sharedFaceDetector.detectForVideo(v, nextDetectorTs('face'))?.faceLandmarks?.length || 0;
        setFaces(n);
        if (n === 1) {
          okCountRef.current += 1;
          if (okCountRef.current >= 4) setReady(true);
        } else okCountRef.current = 0;
      } catch { /* */ }
    }, 450);
    return () => clearInterval(id);
  }, [active, status]);

  let message = '';
  if (status === 'starting') message = 'Đang bật camera…';
  else if (status === 'denied') message = 'Bạn chưa cho phép camera. Bấm biểu tượng ổ khoá cạnh thanh địa chỉ → cho phép camera → bấm "Thử lại".';
  else if (status === 'unavailable') message = 'Không tìm thấy camera trên thiết bị này.';
  else if (status === 'error') message = 'Không mở được camera. Hãy đóng ứng dụng khác đang dùng camera rồi bấm "Thử lại".';
  else if (status === 'ok') {
    if (degraded && requireAiModel) message = 'Chưa tải được AI nhận diện khuôn mặt — không thể bỏ qua ở chế độ giám sát chặt. Hãy tắt chặn nội dung hoặc bấm "Thử lại".';
    else if (degraded) message = 'Không tải được bộ nhận diện khuôn mặt — tạm cho phép vào thi.';
    else if (ready) message = 'Đã nhận diện được khuôn mặt — bạn có thể bắt đầu thi.';
    else if (modelOk === null) message = 'Đang tải bộ nhận diện khuôn mặt…';
    else if (faces > 1) message = 'Có nhiều hơn 1 khuôn mặt trong khung hình. Chỉ mình bạn được ngồi trước camera.';
    else if (faces === 1) message = 'Đã thấy khuôn mặt — giữ yên một chút…';
    else message = 'Chưa thấy khuôn mặt. Hãy ngồi thẳng, nhìn vào camera và đảm bảo đủ sáng.';
  }

  return { videoRef, status, faces, ready, degraded, message, retry: start, release };
}
