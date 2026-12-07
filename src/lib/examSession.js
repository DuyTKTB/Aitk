/* ============================================================
   examSession.js — Quản lý PHÒNG THI TRỰC TIẾP (Live Exam Session) v2
   ------------------------------------------------------------
   KHÔNG dùng orderBy trong query để tránh cần composite index.
   Sort client-side.

   Firestore structure:
     /examSessions/{sessionId}
       ├─ examId, examToken, classId, teacherId, teacherName
       ├─ title, duration, status, startedAt, closesAt
       ├─ stats: { joined, submitted, violationCount }
       └─ /students/{studentId}
           ├─ studentName, joinedAt, lastSeen
           ├─ status: 'joined' | 'examining' | 'submitted' | 'kicked' | 'paused'
           ├─ paused: boolean               ← MỚI: GV bật/tắt
           ├─ pausedAtMs: number            ← MỚI: thời điểm bật
           ├─ currentQuestion, answered
           ├─ thumbnail (base64), thumbnailAt, thumbnailAtMs, motion
           ├─ burst: { frames, reason, at }
           ├─ warning: { message, at }
           └─ violations: [{ type, severity, at, snapshotUrl, meta }]

   Thay đổi so với v1:
     • Thêm setStudentPaused({ sessionId, studentId, paused }) → GV
       điều khiển thật sự, không còn qua regex tin nhắn.
     • markStudentSubmitted: check status trước khi tăng stats.submitted
       → tránh gọi 2 lần (nộp tay + auto) tăng stats 2 lần.
   ============================================================ */
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, setDoc,
  query, where, serverTimestamp, onSnapshot, arrayUnion, increment,
  Timestamp, limit, runTransaction,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { serverNow } from './serverClock.js';
import {
  isProctorRtdbReady,
  initProctorRtdbSession,
  cleanupProctorRtdbSession,
  uploadThumbnailRtdb,
  uploadBurstRtdb,
  writePresenceRtdb,
  listenProctorRtdbMedia,
  listenProctorRtdbPresence,
} from './proctorRtdb.js';

const SESSIONS = 'examSessions';
const HEARTBEAT_TIMEOUT_MS = 60 * 1000;

/* ============ HELPERS ============ */
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function isStudentOnline(student, now = serverNow()) {
  const ts = student?.lastSeenMs ?? student?.lastSeen?.toMillis?.() ?? student?.lastSeen;
  if (!ts) return false;
  return now - ts < HEARTBEAT_TIMEOUT_MS;
}

export function timeRemaining(session, now = serverNow()) {
  if (!session?.closesAt) return 0;
  const end = session.closesAt?.toMillis?.() ?? session.closesAtMs ?? session.closesAt;
  return Math.max(0, Math.floor((end - now) / 1000));
}

export function secondsSinceUpdate(student, now = Date.now()) {
  const ts = student?.thumbnailAtMs || 0;
  if (!ts) return Infinity;
  return Math.floor((now - ts) / 1000);
}

/* ============================================================
   1) TEACHER — Tạo / quản lý session
   ============================================================ */

export async function createExamSession({
  examId,
  examToken,
  classId,
  teacherId,
  teacherName,
  title,
  duration = 15,
}) {
  if (!examId || !classId || !teacherId) {
    throw new Error('Thiếu thông tin để tạo phòng thi.');
  }

  const now = Date.now();
  const dur = Number(duration) > 0 ? Number(duration) : 15;
  const closesAt = Timestamp.fromMillis(now + dur * 60 * 1000);

  const data = {
    sessionId: rid(),
    examId,
    examToken: examToken || null,
    classId,
    teacherId,
    teacherName: teacherName || 'Giáo viên',
    title: title || 'Bài kiểm tra',
    duration: dur,
    status: 'live',
    startedAt: serverTimestamp(),
    startedAtMs: now,
    closesAt,
    closesAtMs: now + dur * 60 * 1000,
    endedAt: null,
    endedAtMs: null,
    stats: {
      joined: 0,
      submitted: 0,
      violationCount: 0,
    },
    createdAt: serverTimestamp(),
  };

  const newDocRef = doc(collection(db, SESSIONS));
  const sessionId = newDocRef.id;
  const sessionData = {
    id: sessionId,
    ...data,
  };

  // Chờ ghi Firestore hoàn tất để đảm bảo học sinh thấy phòng thi ngay và bắt được lỗi nếu mất quyền/mạng
  await setDoc(newDocRef, data);
  initProctorRtdbSession({ sessionId, teacherId }).catch(() => {});

  return sessionData;
}

export async function endExamSession(sessionId) {
  if (!sessionId) return;
  try {
    await updateDoc(doc(db, SESSIONS, sessionId), {
      status: 'ended',
      endedAt: serverTimestamp(),
      endedAtMs: Date.now(),
    });
    cleanupProctorRtdbSession(sessionId).catch(() => {});
  } catch (err) {
    console.warn('[endExamSession] updateDoc warning:', err?.message);
    throw err;
  }
}

export async function extendExamSession(sessionId, extraMinutes = 5) {
  if (!sessionId) return;
  const mins = Number(extraMinutes) || 5;
  try {
    const snap = await getDoc(doc(db, SESSIONS, sessionId));
    if (!snap || !snap.exists()) throw new Error('Phòng thi không tồn tại.');
    const cur = snap.data();
    const baseEnd = cur.closesAt?.toMillis?.() ?? cur.closesAtMs ?? Date.now();
    const nextEndMs = Math.max(Date.now(), baseEnd) + mins * 60 * 1000;
    await updateDoc(doc(db, SESSIONS, sessionId), {
      duration: (Number(cur.duration) || 15) + mins,
      closesAt: Timestamp.fromMillis(nextEndMs),
      closesAtMs: nextEndMs,
    });
  } catch (err) {
    console.warn('[extendExamSession] warning:', err?.message);
    throw err;
  }
}

export async function deleteExamSession(sessionId) {
  if (!sessionId) return;
  cleanupProctorRtdbSession(sessionId).catch(() => {});
  // Firestore không tự xóa subcollection → dọn học sinh + ảnh camera để không sót dữ liệu của trẻ vị thành niên
  for (const sub of ['students', MEDIA]) {
    // eslint-disable-next-line no-await-in-loop
    const snap = await getDocs(collection(db, SESSIONS, sessionId, sub));
    // eslint-disable-next-line no-await-in-loop
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
  await deleteDoc(doc(db, SESSIONS, sessionId));
}

export async function getExamSession(sessionId) {
  if (!sessionId) return null;
  const snap = await getDoc(doc(db, SESSIONS, sessionId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getLiveSessionForClass(classId) {
  if (!classId) return null;
  const q = query(
    collection(db, SESSIONS),
    where('classId', '==', classId),
    where('status', '==', 'live')
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  docs.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
  return docs[0];
}

export async function getSessionsByTeacher(teacherId, max = 30) {
  if (!teacherId) return [];
  const q = query(
    collection(db, SESSIONS),
    where('teacherId', '==', teacherId),
    limit(max)
  );
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
  return list;
}

export async function getSessionByExam(examId) {
  if (!examId) return null;
  const q = query(
    collection(db, SESSIONS),
    where('examId', '==', examId),
    limit(10)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  docs.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
  return docs[0];
}

/* ============================================================
   2) TEACHER — Real-time listeners
   ============================================================ */

export function listenSession(sessionId, cb) {
  if (!sessionId) return () => {};
  return onSnapshot(
    doc(db, SESSIONS, sessionId),
    (snap) => {
      if (!snap.exists()) return cb(null);
      cb({ id: snap.id, ...snap.data() });
    },
    (err) => console.warn('[examSession] listenSession error:', err.message)
  );
}

export function listenSessionStudents(sessionId, cb) {
  if (!sessionId) return () => {};
  let students = [];
  let media = new Map();
  let presence = new Map();
  let ready = false;
  let hasEmitted = false;
  let timerId = null;

  // Gộp ảnh (media) + heartbeat (presence) từ Realtime Database vào từng học sinh
  // → 0 lượt đọc Firestore cho toàn bộ ảnh camera & heartbeat khi 600+ HS thi!
  // Throttle 350ms sau lần đầu để không làm đơ trình duyệt giáo viên.
  const flush = () => {
    timerId = null;
    if (!ready) return;
    hasEmitted = true;
    const list = students.map((st) => {
      const m = media.get(st.id);
      const p = presence.get(st.id);
      const merged = { ...st };
      if (p) {
        if ((p.lastSeenMs || 0) > (merged.lastSeenMs || 0)) merged.lastSeenMs = p.lastSeenMs;
        if (typeof p.currentQuestion === 'number') merged.currentQuestion = p.currentQuestion;
        if (typeof p.answered === 'number') merged.answered = Math.max(merged.answered || 0, p.answered);
      }
      if (m) {
        if (m.thumbnail && (m.thumbnailAtMs || 0) >= (merged.thumbnailAtMs || 0)) {
          merged.thumbnail = m.thumbnail;
          merged.thumbnailAtMs = m.thumbnailAtMs;
          merged.motion = m.motion;
        }
        if (m.burst) merged.burst = m.burst;
      }
      return merged;
    });
    list.sort((a, b) => (a.joinedAtMs || 0) - (b.joinedAtMs || 0));
    cb(list);
  };

  const emit = () => {
    if (!ready) return;
    if (!hasEmitted) {
      flush();
      return;
    }
    if (!timerId) {
      timerId = setTimeout(flush, 350);
    }
  };

  const unsubStudents = onSnapshot(
    query(collection(db, SESSIONS, sessionId, 'students')),
    (snap) => {
      students = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      ready = true;
      emit();
    },
    (err) => console.warn('[examSession] listenSessionStudents error:', err.message)
  );

  let unsubMedia = () => {};
  let unsubPresence = () => {};

  if (isProctorRtdbReady()) {
    unsubMedia = listenProctorRtdbMedia(sessionId, (map) => {
      media = map;
      emit();
    });
    unsubPresence = listenProctorRtdbPresence(sessionId, (map) => {
      presence = map;
      emit();
    });
  } else {
    unsubMedia = onSnapshot(
      query(collection(db, SESSIONS, sessionId, MEDIA)),
      (snap) => {
        media = new Map(snap.docs.map((d) => {
          const { expireAt, ...rest } = d.data(); // eslint-disable-line no-unused-vars
          return [d.id, rest];
        }));
        emit();
      },
      (err) => console.warn('[examSession] listen media error:', err.message)
    );
  }

  return () => {
    if (timerId) clearTimeout(timerId);
    unsubStudents();
    unsubMedia();
    unsubPresence();
  };
}

export function listenLiveSessionForClass(classId, cb) {
  if (!classId) return () => {};
  const q = query(
    collection(db, SESSIONS),
    where('classId', '==', classId),
    where('status', '==', 'live')
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return cb(null);
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
      cb(docs[0]);
    },
    (err) => console.warn('[examSession] listenLiveSessionForClass error:', err.message)
  );
}

/** Lắng nghe phiên thi trực tiếp theo mã đề thi (Realtime cho học sinh đang chờ mở bài) */
export function listenLiveSessionForExam(examId, cb) {
  if (!examId) return () => {};
  const q = query(
    collection(db, SESSIONS),
    where('examId', '==', examId),
    where('status', '==', 'live')
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return cb(null);
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
      cb(docs[0]);
    },
    (err) => console.warn('[examSession] listenLiveSessionForExam error:', err.message)
  );
}

/** Lắng nghe toàn bộ danh sách phòng thi của giáo viên theo thời gian thực (Realtime cho TeacherDashboard) */
export function listenSessionsByTeacher(teacherId, cb, max = 50) {
  if (!teacherId) return () => {};
  const q = query(
    collection(db, SESSIONS),
    where('teacherId', '==', teacherId),
    limit(max)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
      cb(list);
    },
    (err) => console.warn('[examSession] listenSessionsByTeacher error:', err.message)
  );
}

/* ============================================================
   3) STUDENT — Join / heartbeat / submit
   ============================================================ */

export async function joinExamSession({
  sessionId,
  studentId,
  studentName,
  lockToken = null,
  deviceLabel = null,
}) {
  if (!sessionId || !studentId) {
    throw new Error('Thiếu sessionId hoặc studentId.');
  }

  const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
  const now = serverNow();

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (e) {
    console.error('[examSession] getDoc failed:', e.code, e.message);
    throw new Error(`Không đọc được session (${e.code || 'unknown'}): ${e.message}`);
  }

  if (snap.exists()) {
    const prev = snap.data() || {};
    const prevToken = prev.activeLockToken || null;
    const isActiveElsewhere = Boolean(
      lockToken &&
      prevToken &&
      prevToken !== lockToken &&
      prev.status === 'examining' &&
      now - (prev.lastSeenMs || 0) < 20000
    );

    const patch = {
      lastSeen: serverTimestamp(),
      lastSeenMs: now,
    };
    if (lockToken) patch.activeLockToken = lockToken;
    if (deviceLabel) patch.deviceLabel = deviceLabel;

    try {
      await updateDoc(ref, patch);
    } catch (e) {
      console.error('[examSession] updateDoc failed:', e.code, e.message);
      throw new Error(`Không update được session (${e.code || 'unknown'}): ${e.message}`);
    }
    return {
      id: studentId,
      restored: true,
      tookOverActive: isActiveElsewhere,
      previousDeviceLabel: prev.deviceLabel || null,
    };
  }

  try {
    await setDoc(ref, {
      studentId,
      studentName: studentName || 'Học sinh',
      joinedAt: serverTimestamp(),
      joinedAtMs: now,
      lastSeen: serverTimestamp(),
      lastSeenMs: now,
      activeLockToken: lockToken || null,
      deviceLabel: deviceLabel || null,
      status: 'joined',
      paused: false,
      pausedAtMs: null,
      forceSubmit: false,
      currentQuestion: 0,
      answered: 0,
      thumbnail: null,
      thumbnailAt: null,
      thumbnailAtMs: null,
      motion: false,
      burst: null,
      violations: [],
      warning: null,
    });
  } catch (e) {
    console.error('[examSession] setDoc failed:', e.code, e.message);
    throw new Error(`Không tạo được document HS (${e.code || 'unknown'}): ${e.message}`);
  }

  try {
    await updateDoc(doc(db, SESSIONS, sessionId), {
      'stats.joined': increment(1),
    });
  } catch (e) {
    console.warn('[examSession] increment stats failed:', e.message);
  }

  return { id: studentId, restored: false, tookOverActive: false };
}

export async function heartbeat({
  sessionId,
  studentId,
  currentQuestion,
  answered,
  status,
  studentName,
  lockToken,
}) {
  if (!sessionId || !studentId) return;

  // Ưu tiên đẩy Heartbeat sang Firebase Realtime Database (0 lượt đọc & 0 lượt ghi Firestore!)
  if (isProctorRtdbReady()) {
    const ok = await writePresenceRtdb({
      sessionId,
      studentId,
      currentQuestion,
      answered,
      status: status || 'examining',
      lockToken,
    });
    if (ok) return;
  }

  const now = serverNow();
  const patch = {
    lastSeen: serverTimestamp(),
    lastSeenMs: now,
  };
  if (typeof currentQuestion === 'number') patch.currentQuestion = currentQuestion;
  if (typeof answered === 'number') patch.answered = answered;
  if (status) patch.status = status;

  const ref = doc(db, SESSIONS, sessionId, 'students', studentId);

  try {
    // Transaction: heartbeat không được ghi đè trạng thái 'kicked'/'submitted' hay chiếm quyền lockToken khác
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw Object.assign(new Error('not-found'), { code: 'not-found' });
      const data = snap.data() || {};
      if (lockToken && data.activeLockToken && data.activeLockToken !== lockToken) {
        return; // Tab/thiết bị cũ không còn giữ quyền phiên
      }
      const cur = data.status;
      const p = { ...patch };
      if (cur === 'submitted' || cur === 'kicked') delete p.status;
      tx.update(ref, p);
    });
  } catch (e) {
    if (e.code === 'not-found') {
      console.warn('[examSession] heartbeat: doc không tồn tại, tự tạo lại.');
      try {
        await setDoc(ref, {
          studentId,
          studentName: studentName || 'Học sinh',
          joinedAt: serverTimestamp(),
          joinedAtMs: now,
          activeLockToken: lockToken || null,
          ...patch,
          paused: false,
          pausedAtMs: null,
          forceSubmit: false,
          thumbnail: null,
          thumbnailAt: null,
          thumbnailAtMs: null,
          motion: false,
          burst: null,
          violations: [],
          warning: null,
        });
        try {
          await updateDoc(doc(db, SESSIONS, sessionId), {
            'stats.joined': increment(1),
          });
        } catch { /* */ }
      } catch (err2) {
        console.error('[examSession] heartbeat: tạo lại doc fail:', err2.code, err2.message);
      }
    } else {
      console.warn('[examSession] heartbeat failed:', e.code, e.message);
    }
  }
}

export async function uploadThumbnail({ sessionId, studentId, dataUrl }) {
  return uploadThumbnailV2({ sessionId, studentId, dataUrl, motion: false });
}

/* ------------------------------------------------------------
   ẢNH CAMERA nằm ở doc RIÊNG: examSessions/{sid}/media/{studentId}
   • Heartbeat (cập nhật mỗi vài giây) chỉ ghi doc `students` nhỏ, không đẩy lại ảnh
     → giảm hẳn lượt đọc/băng thông khi giáo viên nghe nhiều học sinh,
     → không chạm giới hạn 1MB/doc.
   • `expireAt` dùng cho Firestore TTL → thật sự tự xóa theo lời hứa trong form.
     Bật 1 lần:  gcloud firestore fields ttls update expireAt --collection-group=media --enable-ttl
   ------------------------------------------------------------ */
const MEDIA = 'media';
const DEFAULT_RETENTION_DAYS = 30;
const expireAtFrom = (days) => Timestamp.fromMillis(Date.now() + (Number(days) || DEFAULT_RETENTION_DAYS) * 86400000);

export async function uploadThumbnailV2({ sessionId, studentId, dataUrl, motion = false, retentionDays }) {
  if (!sessionId || !studentId || !dataUrl) return;
  // Đẩy ảnh camera sang Firebase Realtime Database → 0 lượt ghi & 0 lượt đọc Firestore!
  if (isProctorRtdbReady()) {
    const ok = await uploadThumbnailRtdb({ sessionId, studentId, dataUrl, motion });
    if (ok) return;
  }
  try {
    await setDoc(doc(db, SESSIONS, sessionId, MEDIA, studentId), {
      thumbnail: dataUrl,
      thumbnailAt: serverTimestamp(),
      thumbnailAtMs: serverNow(),
      motion,
      expireAt: expireAtFrom(retentionDays),
    }, { merge: true });
  } catch (e) {
    console.warn('[examSession] uploadThumbnailV2 failed:', e.message);
  }
}

export async function uploadBurst({ sessionId, studentId, frames, reason = '', retentionDays }) {
  if (!sessionId || !studentId || !Array.isArray(frames) || frames.length === 0) return;
  const cleanFrames = frames.filter(Boolean).slice(0, 6);
  if (cleanFrames.length === 0) return;
  if (isProctorRtdbReady()) {
    const ok = await uploadBurstRtdb({ sessionId, studentId, frames: cleanFrames, reason });
    if (ok) return;
  }
  try {
    await setDoc(doc(db, SESSIONS, sessionId, MEDIA, studentId), {
      burst: { frames: cleanFrames, reason, at: serverNow() },
      expireAt: expireAtFrom(retentionDays),
    }, { merge: true });
  } catch (e) {
    console.warn('[examSession] uploadBurst failed:', e.message);
  }
}

export async function reportViolation({
  sessionId,
  studentId,
  type,
  severity = 'hard',
  snapshotUrl = null,
  meta = {},
  studentName,
}) {
  if (!sessionId || !studentId || !type) return;

  const now = serverNow();
  const safeMeta = { ...(meta || {}) };
  // Không giữ inlineThumb lớn bên trong meta nếu đã có snapshotUrl chuẩn từ Storage
  if (snapshotUrl && !String(snapshotUrl).startsWith('data:') && safeMeta.inlineThumb) {
    delete safeMeta.inlineThumb;
  }

  const violation = {
    type,
    severity,
    at: now,
    snapshotUrl: snapshotUrl || safeMeta.inlineThumb || null,
    meta: safeMeta,
  };

  const ref = doc(db, SESSIONS, sessionId, 'students', studentId);

  try {
    await updateDoc(ref, {
      violations: arrayUnion(violation),
      lastSeen: serverTimestamp(),
      lastSeenMs: now,
    });
  } catch (e) {
    if (e.code === 'not-found') {
      console.warn('[examSession] reportViolation: doc chưa có, tự tạo.');
      try {
        await setDoc(ref, {
          studentId,
          studentName: studentName || 'Học sinh',
          joinedAt: serverTimestamp(),
          joinedAtMs: now,
          lastSeen: serverTimestamp(),
          lastSeenMs: now,
          status: 'examining',
          paused: false,
          pausedAtMs: null,
          forceSubmit: false,
          currentQuestion: 0,
          answered: 0,
          thumbnail: null,
          thumbnailAt: null,
          thumbnailAtMs: null,
          motion: false,
          burst: null,
          violations: [violation],
          warning: null,
        });
      } catch (err2) {
        console.error('[examSession] reportViolation: tạo doc fail:', err2.code, err2.message);
      }
    } else {
      console.warn('[examSession] reportViolation failed:', e.code, e.message);
    }
  }

  if (severity === 'hard') {
    try {
      await updateDoc(doc(db, SESSIONS, sessionId), {
        'stats.violationCount': increment(1),
      });
    } catch { /* */ }
  }
}

/* ============================================================
   FIX #8: markStudentSubmitted
   ------------------------------------------------------------
   Trước đây gọi 2 lần (nộp tay + auto) sẽ tăng stats.submitted 2 lần.
   Nay đọc doc HS trước, nếu đã 'submitted' thì không tăng nữa.
   ============================================================ */
export async function markStudentSubmitted({ sessionId, studentId }) {
  if (!sessionId || !studentId) return;
  const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
  const sref = doc(db, SESSIONS, sessionId);
  try {
    // Transaction với timeout 2000ms để không bị kẹt khi mạng/quota chậm
    const txPromise = runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists() && snap.data()?.status === 'submitted') return;
      tx.set(ref, {
        studentId,
        status: 'submitted',
        submittedAt: serverTimestamp(),
        submittedAtMs: Date.now(),
        lastSeen: serverTimestamp(),
        lastSeenMs: Date.now(),
      }, { merge: true });
      tx.update(sref, { 'stats.submitted': increment(1) });
    });

    await Promise.race([
      txPromise,
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  } catch (e) {
    console.warn('[examSession] markStudentSubmitted fallback:', e.message);
    try {
      await Promise.race([
        setDoc(ref, {
          studentId,
          status: 'submitted',
          submittedAtMs: Date.now(),
          lastSeenMs: Date.now(),
        }, { merge: true }),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch { /* ignore */ }
  }
}

/* ============================================================
   4) TEACHER — Actions
   ============================================================ */

export async function kickStudent({ sessionId, studentId, reason = '' }) {
  if (!sessionId || !studentId) return;
  try {
    const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data()?.status === 'submitted') {
      return;
    }
    await updateDoc(ref, {
      status: 'kicked',
      kickedAt: serverTimestamp(),
      kickedAtMs: Date.now(),
      kickReason: reason,
    });
  } catch (e) {
    console.warn('[examSession] kickStudent failed:', e.message);
    throw e;
  }
}

export async function warnStudent({ sessionId, studentId, message }) {
  if (!sessionId || !studentId || !message) return;
  try {
    const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
    await updateDoc(ref, {
      warning: {
        message: String(message).slice(0, 200),
        at: Date.now(),
      },
    });
  } catch (e) {
    console.warn('[examSession] warnStudent failed:', e.message);
    throw e;
  }
}

/* ============================================================
   FIX #5: setStudentPaused — GV điều khiển tạm dừng thật sự
   ------------------------------------------------------------
   Trước đây GV gửi tin nhắn có chữ "TẠM DỪNG", HS listener dùng
   regex để nhận biết → dễ sai + HS tự bấm "Tôi đã hiểu" là tiếp
   tục được. Nay dùng field `paused: boolean` trên doc HS:
     • GV bật: setStudentPaused({ paused: true })
     • GV tắt: setStudentPaused({ paused: false })
   HS listener chỉ cần đọc `doc.paused`.
   ============================================================ */
export async function setStudentPaused({ sessionId, studentId, paused }) {
  if (!sessionId || !studentId) return;
  try {
    const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
    const now = serverNow();
    await updateDoc(ref, {
      paused: !!paused,
      pausedAtMs: now,
    });
  } catch (e) {
    console.warn('[examSession] setStudentPaused failed:', e.message);
    throw e;
  }
}

/**
 * Giáo viên thu bài ngay lập tức của một học sinh đang thi.
 */
export async function setStudentForceSubmit({ sessionId, studentId, reason = 'teacher_forced' }) {
  if (!sessionId || !studentId) return;
  try {
    const ref = doc(db, SESSIONS, sessionId, 'students', studentId);
    const now = serverNow();
    await updateDoc(ref, {
      forceSubmit: true,
      forceSubmitReason: reason,
      forceSubmitAtMs: now,
    });
  } catch (e) {
    console.warn('[examSession] setStudentForceSubmit failed:', e.message);
    throw e;
  }
}

/* ============================================================
   5) TEACHER — Xem chi tiết
   ============================================================ */

export async function getStudentInSession(sessionId, studentId) {
  if (!sessionId || !studentId) return null;
  const snap = await getDoc(doc(db, SESSIONS, sessionId, 'students', studentId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getSessionStudents(sessionId) {
  if (!sessionId) return [];
  const snap = await getDocs(collection(db, SESSIONS, sessionId, 'students'));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => (a.joinedAtMs || 0) - (b.joinedAtMs || 0));
  return list;
}

/* ============================================================
   6) STUDENT — Lắng nghe
   ============================================================ */

export function listenMySessionDoc(sessionId, studentId, cb) {
  if (!sessionId || !studentId) return () => {};
  return onSnapshot(
    doc(db, SESSIONS, sessionId, 'students', studentId),
    (snap) => {
      if (!snap.exists()) return cb(null);
      cb({ id: snap.id, ...snap.data() });
    },
    (err) => console.warn('[examSession] listenMySessionDoc error:', err.message)
  );
}

/* ============================================================
   7) TIỆN ÍCH
   ============================================================ */

export function countOnline(students, now = Date.now()) {
  return students.filter((s) => isStudentOnline(s, now)).length;
}

export function countViolators(students) {
  return students.filter((s) =>
    (s.violations || []).some((v) => v.severity === 'hard')
  ).length;
}

export function latestViolation(student) {
  const list = student?.violations || [];
  if (!list.length) return null;
  return list[list.length - 1];
}

export function shortName(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  return parts[parts.length - 1] || name;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}