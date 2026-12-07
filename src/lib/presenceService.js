/* ============================================================================
   presenceService.js — Trạng thái Online / Hoạt động thời gian thực (Firebase RTDB)
   ----------------------------------------------------------------------------
   Thiết kế chuẩn Messenger / Discord:
     • Dùng Firebase Realtime Database (`users/{uid}/presence`) + `.info/connected`
       + `onDisconnect()` → 0 tốn lượt ghi Firestore, tắt tab / rớt mạng tự chuyển
       Ngoại tuyến ngay lập tức ở phía máy chủ.
     • Hỗ trợ đa tab (multi-tab safe): mỗi tab giữ 1 `sessionId` riêng dưới
       `users/{uid}/presence/sessions/{sessionId}`. Đóng 1 tab khi tab khác còn
       mở sẽ KHÔNG bị mất trạng thái online.
     • Tự dọn phiên mồ côi (stale > 8 phút) khi máy sập nguồn đột ngột.
     • Tính trạng thái chuẩn xác: Đang tập trung / Đang hoạt động / Hoạt động X phút trước / Ngoại tuyến.
   ============================================================================ */
import {
  ref,
  set,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp as rtdbServerTimestamp,
} from 'firebase/database';
import { rtdb } from './firebase.js';

export const ACTIVE_SESSION_WINDOW_MS = 3.5 * 60 * 1000; // 3.5 phút cho tab đang mở
export const BG_SESSION_WINDOW_MS = 6 * 60 * 1000;       // 6 phút cho tab nền (mobile throttle)
export const FOCUS_ACTIVE_WINDOW_MS = 4 * 60 * 1000;     // 4 phút cho phiên tập trung Pomodoro
const HEARTBEAT_MS = 60 * 1000;                          // nhịp cập nhật 60 giây
const STALE_CLEANUP_MS = 10 * 60 * 1000;                 // dọn session mồ côi > 10 phút

let activeUid = null;
let activeSessionId = null;
let unsubConnected = null;
let heartbeatTimer = null;
let boundListeners = null;
let connectedNow = false;
let latestOwnSessions = null;
let unsubOwnSessions = null;

function createSessionId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `s_${Date.now().toString(36)}_${rand}`;
}

function isPageVisible() {
  if (typeof document === 'undefined') return true;
  return document.visibilityState !== 'hidden';
}

function presenceRootRef(uid) {
  return ref(rtdb, `users/${uid}/presence`);
}

function sessionRefOf(uid, sid) {
  return ref(rtdb, `users/${uid}/presence/sessions/${sid}`);
}

function lastSeenRefOf(uid) {
  return ref(rtdb, `users/${uid}/presence/lastSeen`);
}

function pruneStaleOwnSessions(uid, currentSid, sessionsObj) {
  if (!rtdb || !uid || !sessionsObj || typeof sessionsObj !== 'object') return;
  const now = Date.now();
  for (const [sid, val] of Object.entries(sessionsObj)) {
    if (sid === currentSid) continue;
    const at = Number(val?.at) || 0;
    if (!at || now - at > STALE_CLEANUP_MS) {
      remove(sessionRefOf(uid, sid)).catch(() => {});
    }
  }
}

/**
 * Bắt đầu phát trạng thái online toàn ứng dụng cho tài khoản đang đăng nhập.
 * An toàn khi gọi lặp nhiều lần (idempotent theo uid).
 */
export function startGlobalPresence(uid) {
  if (!rtdb || !uid || uid === 'anonymous') return () => {};
  if (activeUid === uid && unsubConnected) {
    return () => { stopGlobalPresence(); };
  }

  // Nếu đang chạy cho uid khác, dọn sạch trước
  if (activeUid && activeUid !== uid) {
    stopGlobalPresence();
  }

  const sid = createSessionId();
  activeUid = uid;
  activeSessionId = sid;
  connectedNow = false;
  latestOwnSessions = null;

  const sRef = sessionRefOf(uid, sid);
  const lsRef = lastSeenRefOf(uid);
  const connRef = ref(rtdb, '.info/connected');

  const writeAlive = () => {
    if (!connectedNow || activeUid !== uid || activeSessionId !== sid) return;
    const vis = isPageVisible() ? 1 : 0;
    set(sRef, { at: rtdbServerTimestamp(), vis }).catch(() => {});
    set(lsRef, rtdbServerTimestamp()).catch(() => {});
  };

  unsubConnected = onValue(connRef, (snap) => {
    const isConn = snap.val() === true;
    connectedNow = isConn;
    if (!isConn || activeUid !== uid || activeSessionId !== sid) return;

    try {
      onDisconnect(sRef).remove().catch(() => {});
      onDisconnect(lsRef).set(rtdbServerTimestamp()).catch(() => {});
    } catch { /* ignore */ }

    writeAlive();
    if (latestOwnSessions) {
      pruneStaleOwnSessions(uid, sid, latestOwnSessions);
    }
  });

  // Lắng nghe nhẹ danh sách session của chính mình để dọn session mồ côi nếu trình duyệt từng sập đột ngột
  unsubOwnSessions = onValue(ref(rtdb, `users/${uid}/presence/sessions`), (snap) => {
    latestOwnSessions = snap.exists() ? snap.val() : null;
    if (connectedNow && latestOwnSessions) {
      pruneStaleOwnSessions(uid, sid, latestOwnSessions);
    }
  }, () => {});

  heartbeatTimer = setInterval(() => {
    if (connectedNow) writeAlive();
  }, HEARTBEAT_MS);

  const onVisibility = () => {
    if (connectedNow) writeAlive();
  };
  const onPageHide = () => {
    if (activeUid !== uid || activeSessionId !== sid) return;
    try {
      remove(sRef).catch(() => {});
      set(lsRef, rtdbServerTimestamp()).catch(() => {});
    } catch { /* ignore */ }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);
  }
  boundListeners = { onVisibility, onPageHide };

  return () => { stopGlobalPresence(); };
}

/**
 * Ngắt trạng thái online ngay lập tức (gọi TRƯỚC signOut(auth) để quyền ghi RTDB còn hiệu lực).
 */
export async function stopGlobalPresence() {
  const uid = activeUid;
  const sid = activeSessionId;

  activeUid = null;
  activeSessionId = null;
  connectedNow = false;
  latestOwnSessions = null;

  if (unsubConnected) {
    try { unsubConnected(); } catch { /* ignore */ }
    unsubConnected = null;
  }
  if (unsubOwnSessions) {
    try { unsubOwnSessions(); } catch { /* ignore */ }
    unsubOwnSessions = null;
  }
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (boundListeners) {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', boundListeners.onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', boundListeners.onPageHide);
      window.removeEventListener('beforeunload', boundListeners.onPageHide);
    }
    boundListeners = null;
  }

  if (rtdb && uid && sid) {
    const sRef = sessionRefOf(uid, sid);
    const lsRef = lastSeenRefOf(uid);
    try { await onDisconnect(sRef).cancel(); } catch { /* ignore */ }
    try { await onDisconnect(lsRef).cancel(); } catch { /* ignore */ }
    await Promise.allSettled([
      remove(sRef),
      set(lsRef, rtdbServerTimestamp()),
    ]);
  }
}

/**
 * Lắng nghe trạng thái online thời gian thực của 1 người dùng bất kỳ trên RTDB.
 */
export function subscribeUserPresence(uid, onUpdate) {
  if (!rtdb || !uid || uid === 'anonymous') {
    onUpdate?.(null);
    return () => {};
  }
  const pRef = presenceRootRef(uid);
  const unsub = onValue(
    pRef,
    (snap) => {
      onUpdate?.(snap.exists() ? snap.val() : null);
    },
    () => {
      onUpdate?.(null);
    }
  );
  return () => {
    try { unsub(); } catch { /* ignore */ }
  };
}

/**
 * Định dạng nhãn trạng thái chuẩn tiếng Việt giống Messenger / Threads.
 */
export function formatPresenceLabel({ online, isFocusing, lastSeenAt, nowMs = Date.now() }) {
  if (isFocusing) return 'Đang tập trung';
  if (online) return 'Đang hoạt động';
  const ts = Number(lastSeenAt) || 0;
  if (!ts) return 'Ngoại tuyến';
  const diffMs = Math.max(0, nowMs - ts);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Vừa hoạt động';
  if (mins < 60) return `Hoạt động ${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hoạt động ${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days <= 7) return `Hoạt động ${days} ngày trước`;
  return 'Ngoại tuyến';
}

/**
 * Đánh giá trạng thái online CHÍNH XÁC từ RTDB presence + FocusLive.
 * - KHÔNG bao giờ báo online ảo chỉ vì Firestore onSnapshot kết nối được.
 * - Tôn trọng đa tab, tab nền và tự loại phiên treo/mồ côi quá hạn.
 */
export function evaluateUserPresence(presenceNode, focusLive = null, nowMs = Date.now()) {
  const fl = focusLive && typeof focusLive === 'object' ? focusLive : null;
  const focusPing = Number(fl?.lastPingAt) || 0;
  const isFocusing = Boolean(
    fl &&
    fl.active !== false &&
    focusPing > 0 &&
    nowMs - focusPing < FOCUS_ACTIVE_WINDOW_MS
  );

  let hasLiveForeground = false;
  let hasLiveSession = false;
  let freshestSessionAt = 0;

  const sessions = presenceNode?.sessions && typeof presenceNode.sessions === 'object'
    ? presenceNode.sessions
    : null;

  if (sessions) {
    for (const s of Object.values(sessions)) {
      if (!s || typeof s !== 'object') continue;
      const at = Number(s.at) || 0;
      if (!at) continue;
      if (at > freshestSessionAt) freshestSessionAt = at;
      const age = nowMs - at;
      const isFg = s.vis !== 0;
      const maxWindow = isFg ? ACTIVE_SESSION_WINDOW_MS : BG_SESSION_WINDOW_MS;
      // Cho phép sai lệch đồng hồ client nhỏ (age >= -60s)
      if (age < maxWindow) {
        hasLiveSession = true;
        if (isFg) hasLiveForeground = true;
      }
    }
  }

  const lastSeenAt = Math.max(
    Number(presenceNode?.lastSeen) || 0,
    freshestSessionAt,
    focusPing
  );

  const online = isFocusing || hasLiveSession;
  const status = isFocusing
    ? 'focusing'
    : hasLiveForeground
      ? 'online'
      : hasLiveSession
        ? 'away'
        : 'offline';

  return {
    online,
    isFocusing,
    status,
    lastSeenAt,
    label: formatPresenceLabel({ online, isFocusing, lastSeenAt, nowMs }),
  };
}
