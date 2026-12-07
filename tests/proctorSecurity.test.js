import { describe, it, expect } from 'vitest';
import { defaultProctor } from '../src/lib/classroom.js';
import { VIOLATION_META, violationMeta } from '../src/lib/sessionIcons.jsx';
import { serverNow } from '../src/lib/serverClock.js';
import { isDevtoolsViewportSuspect } from '../src/hooks/useExamGuard.js';
import {
  isFrameCovered,
  updatePoseCalibration,
  analyzeGazeAndHead,
  isGazeLookingDown,
  classifyHandNearFace,
} from '../src/hooks/useProctorCamera.js';
import {
  detectHardwareTier,
  AdaptiveBudgetController,
  evaluateObjectDetections,
  computeRoiCrop,
  remapRoiDetection,
  PhoneEvidenceTracker,
  analyzeScreenGlow,
  MODEL_TIERS,
} from '../src/lib/phoneDetectionEngine.js';

describe('Proctor configuration & metadata integrity', () => {
  it('defaultProctor enables core lockdown hardening flags safely', () => {
    const cfg = defaultProctor();
    expect(cfg.fullscreenLock).toBe(true);
    expect(cfg.blockCopyPaste).toBe(true);
    expect(cfg.strictMode).toBe(true);
    expect(cfg.blurOnFocusLost).toBe(true);
    expect(cfg.singleDeviceLock).toBe(true);
    expect(cfg.blockMultiScreen).toBe(true);
    expect(cfg.watermark).toBe(true);
    expect(cfg.motionGuard).toBe(true);
    expect(cfg.softToHard).toBe(5);
    expect(cfg.audioMonitor).toBe(false); // opt-in / Lockdown preset
    expect(cfg.lockdown).toBe(false);
  });

  it('VIOLATION_META provides localized metadata and valid severity for every emitted event type', () => {
    const expectedTypes = [
      'tab_hidden', 'window_blur', 'long_blur', 'exit_fullscreen',
      'window_shrunk', 'multi_screen', 'multi_device',
      'no_face', 'multi_face', 'camera_lost', 'camera_covered', 'camera_frozen',
      'look_away', 'hand_raise', 'phone_like', 'phone_detected',
      'voice_detected', 'devtools_open', 'devtools_shortcut',
      'screenshot_attempt', 'print_attempt', 'paste_spike',
      'copy', 'paste', 'cut', 'copy_attempt', 'contextmenu', 'context_menu',
      'device_lifted', 'orientation_change', 'pinch_zoom', 'multi_touch',
      'back_pressed', 'page_hide', 'app_switch', 'soft_escalation', 'force_submit',
    ];

    for (const key of expectedTypes) {
      expect(VIOLATION_META[key]).toBeDefined();
      const meta = violationMeta(key);
      expect(typeof meta.Icon).toBe('function');
      expect(typeof meta.label).toBe('string');
      expect(meta.label.length).toBeGreaterThan(2);
      expect(meta.label).not.toBe(key);
      expect(['hard', 'soft']).toContain(meta.severity);
    }

    // Critical anti-cheat events must stay 'hard'
    for (const hardKey of [
      'multi_device', 'camera_covered', 'camera_frozen',
      'camera_lost', 'phone_detected', 'devtools_open', 'force_submit',
    ]) {
      expect(VIOLATION_META[hardKey].severity).toBe('hard');
    }
  });

  it('serverNow returns valid current timestamp ms', () => {
    const t = serverNow();
    expect(typeof t).toBe('number');
    expect(t).toBeGreaterThan(1700000000000);
  });
});

function makeFaceLandmarks({ noseX = 0.5, noseY = 0.52, chinY = 0.62, eyeY = 0.42 } = {}) {
  const lm = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  lm[1] = { x: noseX, y: noseY, z: 0 };       // mũi
  lm[234] = { x: 0.35, y: 0.5, z: 0 };        // má trái
  lm[454] = { x: 0.65, y: 0.5, z: 0 };        // má phải
  lm[152] = { x: 0.5, y: chinY, z: 0 };       // cằm
  lm[159] = { x: 0.45, y: eyeY, z: 0 };       // mắt trái
  return lm;
}

function makeHandLandmarks({ curled = false, cx = 0.5, cy = 0.52 } = {}) {
  const h = Array.from({ length: 21 }, (_, idx) => ({
    x: cx + ((idx % 5) - 2) * 0.015,
    y: cy + Math.floor(idx / 5) * 0.015,
    z: 0,
  }));
  h[0] = { x: cx, y: cy + 0.12, z: 0 }; // cổ tay
  h[9] = { x: cx, y: cy + 0.02, z: 0 }; // gốc ngón giữa -> palmSize = 0.10
  h[4] = { x: cx - 0.06, y: cy + 0.03, z: 0 };
  h[17] = { x: cx + 0.06, y: cy + 0.03, z: 0 }; // palmWidth = 0.12
  const tipOffset = curled ? 0.02 : -0.09; // gập ngón ~0.10..0.11 vs duỗi ~0.21
  h[8] = { x: cx - 0.03, y: cy + tipOffset, z: 0 };
  h[12] = { x: cx, y: cy + tipOffset, z: 0 };
  h[16] = { x: cx + 0.03, y: cy + tipOffset, z: 0 };
  return h;
}

describe('Proctor anti-cheat precision & false-positive guards', () => {
  it('isDevtoolsViewportSuspect ignores browser zoom and toolbars while catching docked DevTools', () => {
    expect(isDevtoolsViewportSuspect({ outerWidth: 1920, innerWidth: 1904, outerHeight: 1040, innerHeight: 880 })).toBe(false);
    // Zoom 125% (1920x1040 với thanh công cụ 90px) -> tỷ lệ co giãn đều cả 2 trục
    expect(isDevtoolsViewportSuspect({ outerWidth: 1920, innerWidth: 1536, outerHeight: 1040, innerHeight: 760 })).toBe(false);
    // Zoom 150% fullscreen
    expect(isDevtoolsViewportSuspect({ outerWidth: 1920, innerWidth: 1280, outerHeight: 1080, innerHeight: 720 })).toBe(false);
    // Dock DevTools bên phải
    expect(isDevtoolsViewportSuspect({ outerWidth: 1920, innerWidth: 1420, outerHeight: 1040, innerHeight: 950 })).toBe(true);
    // Dock DevTools dưới đáy
    expect(isDevtoolsViewportSuspect({ outerWidth: 1920, innerWidth: 1904, outerHeight: 1040, innerHeight: 620 })).toBe(true);
  });

  it('isFrameCovered avoids false positives in dim rooms when face/edges exist and catches covered lens', () => {
    // Phòng tối nhưng AI vẫn nhận diện được mặt
    expect(isFrameCovered({ meanLuma: 9, lumaStd: 5, meanEdge: 2.5 }, 1)).toBe(false);
    // Khung hình trống nhưng nét cảnh thật rõ
    expect(isFrameCovered({ meanLuma: 85, lumaStd: 30, meanEdge: 7.4 }, 0)).toBe(false);
    // Che đen ống kính
    expect(isFrameCovered({ meanLuma: 4, lumaStd: 1.5, meanEdge: 0.4 }, 0)).toBe(true);
    // Ngón tay áp sát ống kính (sáng đỏ nhòe đều, không có cạnh)
    expect(isFrameCovered({ meanLuma: 48, lumaStd: 5.2, meanEdge: 1.1 }, 0)).toBe(true);
  });

  it('updatePoseCalibration & analyzeGazeAndHead adapt to webcam tilt and catch eye glances', () => {
    const calib = { samples: [], baseYaw: 0, basePitch: 0.28, ready: false };
    // Học sinh ngồi dưới góc camera hơi cao khiến pitch nghỉ tự nhiên là ~0.37 (chin-nose lớn hơn 0.28)
    const restingTilt = makeFaceLandmarks({ noseX: 0.5, noseY: 0.50, chinY: 0.62, eyeY: 0.30 }); // pitch = 0.12/0.32 = 0.375
    for (let i = 0; i < 5; i++) updatePoseCalibration(calib, restingTilt);
    expect(calib.ready).toBe(true);
    expect(analyzeGazeAndHead(restingTilt, null, calib)).toBe(false);

    // Quay hẳn đầu sang phải -> bắt look_away
    const turnedHead = makeFaceLandmarks({ noseX: 0.60, noseY: 0.50, chinY: 0.62, eyeY: 0.30 });
    expect(analyzeGazeAndHead(turnedHead, null, calib)).toBe(true);

    // Đầu vẫn thẳng nhưng mắt liếc xuống đọc điện thoại
    const glanceDown = [
      { categoryName: 'eyeLookDownLeft', score: 0.72 },
      { categoryName: 'eyeLookDownRight', score: 0.68 },
    ];
    expect(analyzeGazeAndHead(restingTilt, glanceDown, calib)).toBe(true);
  });

  it('classifyHandNearFace separates curled phone grip from open hand raise without double-counting', () => {
    const faceBox = { x0: 0.4, y0: 0.35, x1: 0.6, y1: 0.65, w: 0.2, h: 0.3 };

    const curled = makeHandLandmarks({ curled: true, cx: 0.5, cy: 0.55 });
    const resPhone = classifyHandNearFace([curled], faceBox);
    expect(resPhone.phoneLike).toBe(true);
    expect(resPhone.handRaise).toBe(false);

    const openHand = makeHandLandmarks({ curled: false, cx: 0.5, cy: 0.5 });
    const resRaise = classifyHandNearFace([openHand], faceBox);
    expect(resRaise.handRaise).toBe(true);
    expect(resRaise.phoneLike).toBe(false);
  });

  it('classifyHandNearFace suppresses single-hand chin-rest false positives and detects 2-hand phone posture', () => {
    const faceBox = { x0: 0.4, y0: 0.30, x1: 0.6, y1: 0.60, w: 0.2, h: 0.3 };

    // 1 tay chống sát cằm khi mắt vẫn nhìn thẳng và không có tín hiệu object/glow -> không báo oan
    const chinRest = makeHandLandmarks({ curled: true, cx: 0.5, cy: 0.58 });
    const resChin = classifyHandNearFace([chinRest], faceBox, {
      gazeDown: false,
      hasObjectHint: false,
      screenGlow: false,
    });
    expect(resChin.phoneLike).toBe(false);

    // 2 tay chụm gần nhau dưới cằm + mắt nhìn xuống -> bắt tư thế cầm/nhắn tin điện thoại
    const leftHand = makeHandLandmarks({ curled: true, cx: 0.45, cy: 0.72 });
    const rightHand = makeHandLandmarks({ curled: true, cx: 0.55, cy: 0.72 });
    const resTwo = classifyHandNearFace([leftHand, rightHand], faceBox, { gazeDown: true });
    expect(resTwo.twoHandPhone).toBe(true);
    expect(resTwo.phoneLike).toBe(true);
  });

  it('detectHardwareTier keeps AI active on both mobile and desktop (including narrow desktop windows)', () => {
    // Desktop mở cửa sổ hẹp 800px vẫn được dùng tier desktop (EfficientDet-Lite2 INT8)
    const desktopNarrow = detectHardwareTier({
      navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', hardwareConcurrency: 8, deviceMemory: 8 },
      window: { innerWidth: 800, screen: { width: 1920 }, matchMedia: () => ({ matches: false }) },
    });
    expect(desktopNarrow.id).toBe('desktop');
    expect(desktopNarrow.objectModels[0].path).toContain('efficientdet_lite2_int8');
    expect(desktopNarrow.objectModels[0].delegates).toEqual(['GPU']);

    // iPhone / Android hiện đại dùng tier mobile (EfficientDet-Lite0 INT8 4.6MB) chứ KHÔNG tắt AI
    const modernPhone = detectHardwareTier({
      navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile', hardwareConcurrency: 6, deviceMemory: 4 },
      window: { innerWidth: 390, screen: { width: 390 }, matchMedia: () => ({ matches: true }) },
    });
    expect(modernPhone.id).toBe('mobile');
    expect(modernPhone.objectModels[0].path).toContain('efficientdet_lite0_int8');

    // Máy siêu yếu 2 core / 2GB RAM -> lowend (vẫn giữ ObjectDetector, bỏ Hand để mượt)
    const weakPhone = detectHardwareTier({
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 10) Mobile', hardwareConcurrency: 2, deviceMemory: 2 },
      window: { innerWidth: 360, screen: { width: 360 }, matchMedia: () => ({ matches: true }) },
    });
    expect(weakPhone.id).toBe('lowend');
    expect(weakPhone.allowHand).toBe(false);
    expect(weakPhone.objectModels.length).toBeGreaterThan(0);
  });

  it('AdaptiveBudgetController adapts intervals dynamically when mobile/PC slows down', () => {
    const budget = new AdaptiveBudgetController(MODEL_TIERS.mobile);
    const fastNormal = budget.getObjectIntervalMs(false);
    const fastBurst = budget.getObjectIntervalMs(true);
    expect(fastBurst).toBeLessThan(fastNormal);
    expect(budget.canUseRoiZoom()).toBe(true);

    // Giả lập máy nóng chậm lên ~360ms/frame -> tự giãn interval & tắt ROI zoom để giữ mượt 60fps
    for (let i = 0; i < 8; i++) budget.recordLatency('object', 380);
    expect(budget.getObjectIntervalMs(false)).toBeGreaterThan(fastNormal);
    expect(budget.canUseRoiZoom()).toBe(false);
    expect(budget.getYieldGapMs(350)).toBeGreaterThanOrEqual(220);
  });

  it('PhoneEvidenceTracker detects real phones fast (1-2s), survives 1 dropped frame, and rejects single glitches', () => {
    const tracker = new PhoneEvidenceTracker();
    const phoneDet = evaluateObjectDetections(
      [{
        boundingBox: { originX: 200, originY: 180, width: 80, height: 140 },
        categories: [{ categoryName: 'cell phone', score: 0.72 }],
      }],
      640,
      480,
      { gazeDown: true }
    );
    expect(phoneDet).not.toBeNull();

    // 1 frame nhiễu đơn lẻ KHÔNG được báo oan
    const r1 = tracker.pushObservation(1000, phoneDet, { gazeDown: true });
    expect(r1.triggered).toBe(false);
    expect(r1.inBurst).toBe(true);

    // Rớt 1 frame mờ ở giữa KHÔNG làm mất dấu
    const rDrop = tracker.pushObservation(1400, null, { gazeDown: true });
    expect(rDrop.triggered).toBe(false);
    expect(rDrop.hits).toBe(1);

    // Hit thứ 2 ngay sau đó (~0.8s sau hit 1) -> báo phone_detected ngay!
    const r2 = tracker.pushObservation(1800, phoneDet, { gazeDown: true });
    expect(r2.triggered).toBe(true);
    expect(r2.best?.label).toBe('cell phone');
  });

  it('evaluateObjectDetections filters background noise, requires context for remote, and computes accurate ROI remap', () => {
    // Khung quá lớn (nền/màn hình > 48% diện tích) -> bị loại
    const huge = evaluateObjectDetections(
      [{
        boundingBox: { originX: 0, originY: 0, width: 500, height: 400 },
        categories: [{ categoryName: 'cell phone', score: 0.85 }],
      }],
      640,
      480
    );
    expect(huge).toBeNull();

    // 'remote' không có tay/nhìn xuống/ánh sáng màn hình -> loại để chống báo oan
    const strayRemote = evaluateObjectDetections(
      [{
        boundingBox: { originX: 100, originY: 100, width: 60, height: 110 },
        categories: [{ categoryName: 'remote', score: 0.55 }],
      }],
      640,
      480,
      { gazeDown: false, screenGlow: false }
    );
    expect(strayRemote).toBeNull();

    // 'remote' kèm nhìn xuống -> giữ lại để chạy ROI Zoom xác minh
    const suspectRemote = evaluateObjectDetections(
      [{
        boundingBox: { originX: 100, originY: 100, width: 60, height: 110 },
        categories: [{ categoryName: 'remote', score: 0.55 }],
      }],
      640,
      480,
      { gazeDown: true }
    );
    expect(suspectRemote).not.toBeNull();
    expect(suspectRemote.needsRoiVerify).toBe(true);

    // ROI crop & remap ngược tọa độ về video gốc chính xác
    const crop = computeRoiCrop(suspectRemote.box, 640, 480);
    expect(crop).not.toBeNull();
    const roiFake = {
      label: 'cell phone',
      rawScore: 0.74,
      effectiveScore: 0.74,
      box: { x0: 0.25, y0: 0.25, x1: 0.75, y1: 0.75, w: 0.5, h: 0.5, cx: 0.5, cy: 0.5, area: 0.25 },
    };
    const remapped = remapRoiDetection(roiFake, crop, 320, 640, 480);
    expect(remapped).not.toBeNull();
    expect(remapped.roiVerified).toBe(true);
    expect(remapped.box.x0).toBeGreaterThanOrEqual(0);
    expect(remapped.box.x1).toBeLessThanOrEqual(1);
  });

  it('analyzeScreenGlow & isGazeLookingDown detect lower-screen phone reflection and downward glance', () => {
    const w = 24, h = 18;
    const probe = { baseBotBoost: 0, baseBlueDiff: 0 };
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const i = (row * w + col) * 4;
        if (row < Math.floor(h * 0.55)) {
          rgba[i] = 80; rgba[i + 1] = 80; rgba[i + 2] = 80; rgba[i + 3] = 255;
        } else {
          // Nửa dưới sáng vọt lên kèm sắc xanh của màn hình điện thoại
          rgba[i] = 105; rgba[i + 1] = 115; rgba[i + 2] = 148; rgba[i + 3] = 255;
        }
      }
    }
    const glowRes = analyzeScreenGlow(rgba, w, h, probe);
    expect(glowRes.glow).toBe(true);

    const lm = makeFaceLandmarks();
    expect(isGazeLookingDown(lm, [
      { categoryName: 'eyeLookDownLeft', score: 0.65 },
      { categoryName: 'eyeLookDownRight', score: 0.62 },
    ])).toBe(true);
  });
});
