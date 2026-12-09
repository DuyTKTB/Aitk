/* ============================================================
   proctorRtdb.js — Đẩy toàn bộ Ảnh Camera, Heartbeat & Video Trực Tiếp
   WebRTC P2P (24–30 FPS mượt) sang Firebase Realtime Database (RTDB).
   ------------------------------------------------------------
   Lợi ích cho kỳ thi 600+ học sinh:
   • 0 lượt Đọc Firestore & 0 lượt Ghi Firestore cho camera/heartbeat!
   • Video P2P WebRTC truyền thẳng từ camera học sinh → màn hình giáo viên
     khi giáo viên mở xem chi tiết 1 thí sinh (mượt như Zoom/Meet, 0đ băng thông server).
   • Tự động fallback sang ảnh lưới RTDB tốc độ cao nếu mạng chặn P2P.
   ============================================================ */
import {
  ref,
  get,
  set,
  update,
  push,
  remove,
  onValue,
  onChildAdded,
  onChildRemoved,
  onDisconnect,
} from 'firebase/database';
import { rtdb } from './firebase.js';
import { serverNow } from './serverClock.js';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

export const isProctorRtdbReady = () => Boolean(rtdb);

const proctorRef = (...parts) => ref(rtdb, ['proctor', ...parts].join('/'));

/* ---------- 1. KHỞI TẠO & DỌN DẸP PHIÊN TRÊN RTDB ---------- */
export async function initProctorRtdbSession({ sessionId, teacherId }) {
  if (!rtdb || !sessionId || !teacherId) return false;
  try {
    await update(proctorRef(sessionId, 'meta'), {
      teacherId,
      updatedAt: Date.now(),
    });
    return true;
  } catch (e) {
    console.warn('[proctorRtdb] initProctorRtdbSession warning:', e?.message);
    return false;
  }
}

export async function readProctorRtdbMediaOnce(sessionId) {
  if (!rtdb || !sessionId) return new Map();
  try {
    const snap = await get(proctorRef(sessionId, 'media'));
    const val = snap.val() || {};
    const map = new Map();
    for (const [uid, data] of Object.entries(val)) {
      if (data && typeof data === 'object') map.set(uid, data);
    }
    return map;
  } catch (e) {
    console.warn('[proctorRtdb] readProctorRtdbMediaOnce warning:', e?.message);
    return new Map();
  }
}

export async function cleanupProctorRtdbSession(sessionId) {
  if (!rtdb || !sessionId) return;
  try {
    await remove(proctorRef(sessionId));
  } catch { /* ignore */ }
}

/* ---------- 2. ẢNH CAMERA & HEARTBEAT TRÊN RTDB (0 FIRESTORE WRITES) ---------- */
const attachedDisconnectKeys = new Set();

export async function uploadThumbnailRtdb({ sessionId, studentId, dataUrl, motion = false }) {
  if (!rtdb || !sessionId || !studentId || !dataUrl) return false;
  try {
    const r = proctorRef(sessionId, 'media', studentId);
    const dk = `m:${sessionId}:${studentId}`;
    if (!attachedDisconnectKeys.has(dk)) {
      attachedDisconnectKeys.add(dk);
      try { onDisconnect(r).remove(); } catch { /* ignore */ }
    }
    await update(r, {
      thumbnail: dataUrl,
      thumbnailAtMs: serverNow(),
      motion: Boolean(motion),
    });
    return true;
  } catch (e) {
    console.warn('[proctorRtdb] uploadThumbnailRtdb warning:', e?.message);
    return false;
  }
}

export async function uploadBurstRtdb({ sessionId, studentId, frames, reason = '' }) {
  if (!rtdb || !sessionId || !studentId || !Array.isArray(frames) || !frames.length) return false;
  try {
    const cleanFrames = frames.filter(Boolean).slice(0, 6);
    if (!cleanFrames.length) return false;
    await update(proctorRef(sessionId, 'media', studentId), {
      burst: { frames: cleanFrames, reason, at: serverNow() },
    });
    return true;
  } catch (e) {
    console.warn('[proctorRtdb] uploadBurstRtdb warning:', e?.message);
    return false;
  }
}

export async function writePresenceRtdb({
  sessionId,
  studentId,
  currentQuestion = 0,
  answered = 0,
  status = 'examining',
  lockToken = null,
}) {
  if (!rtdb || !sessionId || !studentId) return false;
  try {
    const r = proctorRef(sessionId, 'presence', studentId);
    const dk = `p:${sessionId}:${studentId}`;
    if (!attachedDisconnectKeys.has(dk)) {
      attachedDisconnectKeys.add(dk);
      try { onDisconnect(r).remove(); } catch { /* ignore */ }
    }
    const payload = {
      lastSeenMs: serverNow(),
      currentQuestion: Number(currentQuestion) || 0,
      answered: Number(answered) || 0,
      status,
    };
    if (lockToken) payload.activeLockToken = lockToken;
    await update(r, payload);
    return true;
  } catch (e) {
    console.warn('[proctorRtdb] writePresenceRtdb warning:', e?.message);
    return false;
  }
}

export function listenProctorRtdbMedia(sessionId, cb) {
  if (!rtdb || !sessionId) return () => {};
  const r = proctorRef(sessionId, 'media');
  return onValue(
    r,
    (snap) => {
      const val = snap.val() || {};
      const map = new Map();
      for (const [uid, data] of Object.entries(val)) {
        if (data && typeof data === 'object') map.set(uid, data);
      }
      cb(map);
    },
    (err) => console.warn('[proctorRtdb] listenMedia warning:', err?.message)
  );
}

export function listenProctorRtdbPresence(sessionId, cb) {
  if (!rtdb || !sessionId) return () => {};
  const r = proctorRef(sessionId, 'presence');
  return onValue(
    r,
    (snap) => {
      const val = snap.val() || {};
      const map = new Map();
      for (const [uid, data] of Object.entries(val)) {
        if (data && typeof data === 'object') map.set(uid, data);
      }
      cb(map);
    },
    (err) => console.warn('[proctorRtdb] listenPresence warning:', err?.message)
  );
}

/* ---------- 3. WEBRTC P2P VIDEO MƯỢT 24–30 FPS (SIGNALING QUA RTDB) ---------- */
/**
 * Phía HỌC SINH: nằm chờ thụ động (0% CPU / 0 băng thông khi không ai xem).
 * Ngay khi giáo viên mở xem thí sinh này, tự thiết lập kết nối WebRTC P2P phát video mượt.
 */
export function startStudentWebRTCResponder({ sessionId, studentId, getStream }) {
  if (!rtdb || !sessionId || !studentId || typeof RTCPeerConnection === 'undefined') {
    return () => {};
  }

  const rootRef = proctorRef(sessionId, 'rtc', studentId);
  try { onDisconnect(rootRef).remove(); } catch { /* ignore */ }

  const peers = new Map(); // viewerId -> { pc, unsubCand }

  const closePeer = (viewerId) => {
    const entry = peers.get(viewerId);
    if (!entry) return;
    peers.delete(viewerId);
    try { entry.unsubCand?.(); } catch { /* ignore */ }
    try { entry.pc?.close(); } catch { /* ignore */ }
  };

  const handleViewer = async (viewerId, data) => {
    if (!data?.offer || peers.has(viewerId)) return;
    const stream = typeof getStream === 'function' ? getStream() : null;
    const videoTracks = stream?.getVideoTracks?.().filter((t) => t.readyState === 'live') || [];
    if (!videoTracks.length) return;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const viewerRef = proctorRef(sessionId, 'rtc', studentId, viewerId);
    const studentCandRef = proctorRef(sessionId, 'rtc', studentId, viewerId, 'studentCandidates');
    const teacherCandRef = proctorRef(sessionId, 'rtc', studentId, viewerId, 'teacherCandidates');

    const pendingRemoteCands = [];
    let remoteSet = false;

    const unsubCand = onChildAdded(teacherCandRef, (cSnap) => {
      const cand = cSnap.val();
      if (!cand) return;
      if (remoteSet) {
        pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      } else {
        pendingRemoteCands.push(cand);
      }
    });

    peers.set(viewerId, { pc, unsubCand });

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        push(studentCandRef, ev.candidate.toJSON()).catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
        closePeer(viewerId);
      }
    };

    try {
      const track = videoTracks[0];
      const sender = pc.addTrack(track, stream);
      // Giới hạn bitrate ~260 kbps để video 20–30 FPS cực mượt kể cả trên 4G / WiFi trường học
      try {
        const params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = 260_000;
        params.encodings[0].maxFramerate = 24;
        await sender.setParameters(params);
      } catch { /* một số trình duyệt không cho chỉnh encodings */ }

      await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
      remoteSet = true;
      for (const c of pendingRemoteCands) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await update(viewerRef, {
        answer: { type: answer.type, sdp: answer.sdp },
        answeredAt: Date.now(),
      });
    } catch (e) {
      console.warn('[proctorRtdb] Student WebRTC answer failed:', e?.message);
      closePeer(viewerId);
    }
  };

  const unsubAdd = onChildAdded(rootRef, (snap) => {
    handleViewer(snap.key, snap.val());
  });
  const unsubRemove = onChildRemoved(rootRef, (snap) => {
    closePeer(snap.key);
  });

  return () => {
    try { unsubAdd(); } catch { /* ignore */ }
    try { unsubRemove(); } catch { /* ignore */ }
    for (const vid of [...peers.keys()]) closePeer(vid);
    remove(rootRef).catch(() => {});
  };
}

/**
 * Phía GIÁO VIÊN: gọi khi mở cửa sổ xem chi tiết 1 thí sinh để nhận video WebRTC mượt.
 * Nếu sau 8 giây chưa nối được P2P (ví dụ mạng chặn UDP), tự chuyển sang trạng thái 'fallback'.
 */
export function connectTeacherWebRTCStream({
  sessionId,
  studentId,
  teacherId,
  onStream,
  onState,
}) {
  if (!rtdb || !sessionId || !studentId || typeof RTCPeerConnection === 'undefined') {
    onState?.('fallback');
    return () => {};
  }

  let closed = false;
  let connected = false;
  const viewerId = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const viewerRef = proctorRef(sessionId, 'rtc', studentId, viewerId);
  const answerRef = proctorRef(sessionId, 'rtc', studentId, viewerId, 'answer');
  const teacherCandRef = proctorRef(sessionId, 'rtc', studentId, viewerId, 'teacherCandidates');
  const studentCandRef = proctorRef(sessionId, 'rtc', studentId, viewerId, 'studentCandidates');

  const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
  const pendingCands = [];
  let answerApplied = false;
  let unsubAnswer = null;
  let unsubCand = null;

  onState?.('connecting');

  const fallbackTimer = setTimeout(() => {
    if (!closed && !connected) {
      onState?.('fallback');
    }
  }, 8500);

  pc.ontrack = (ev) => {
    if (closed) return;
    const stream = ev.streams?.[0] || new MediaStream([ev.track]);
    connected = true;
    clearTimeout(fallbackTimer);
    onStream?.(stream);
    onState?.('live');
  };

  pc.onicecandidate = (ev) => {
    if (ev.candidate && !closed) {
      push(teacherCandRef, ev.candidate.toJSON()).catch(() => {});
    }
  };

  pc.onconnectionstatechange = () => {
    if (closed) return;
    if (pc.connectionState === 'connected') {
      connected = true;
      clearTimeout(fallbackTimer);
      onState?.('live');
    } else if (pc.connectionState === 'failed') {
      connected = false;
      onStream?.(null);
      onState?.('fallback');
    } else if (pc.connectionState === 'disconnected') {
      if (!connected) onState?.('fallback');
    }
  };

  (async () => {
    try {
      try { onDisconnect(viewerRef).remove(); } catch { /* ignore */ }
      pc.addTransceiver('video', { direction: 'recvonly' });
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (closed) return;

      await set(viewerRef, {
        teacherId: teacherId || '',
        offer: { type: offer.type, sdp: offer.sdp },
        createdAt: Date.now(),
      });

      unsubCand = onChildAdded(studentCandRef, (snap) => {
        const cand = snap.val();
        if (!cand || closed) return;
        if (answerApplied) {
          pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
        } else {
          pendingCands.push(cand);
        }
      });

      unsubAnswer = onValue(answerRef, async (snap) => {
        const ans = snap.val();
        if (!ans?.sdp || answerApplied || closed) return;
        answerApplied = true;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(ans));
          for (const c of pendingCands) {
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
        } catch (e) {
          console.warn('[proctorRtdb] Teacher setRemoteDescription failed:', e?.message);
          onState?.('fallback');
        }
      });
    } catch (e) {
      console.warn('[proctorRtdb] Teacher WebRTC offer failed:', e?.message);
      if (!closed) onState?.('fallback');
    }
  })();

  return () => {
    closed = true;
    clearTimeout(fallbackTimer);
    try { unsubAnswer?.(); } catch { /* ignore */ }
    try { unsubCand?.(); } catch { /* ignore */ }
    try { pc.close(); } catch { /* ignore */ }
    remove(viewerRef).catch(() => {});
    onState?.('closed');
  };
}
