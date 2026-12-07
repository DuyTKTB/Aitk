/* ============================================================
   CLASSROOM — Firestore version (v4)
   ------------------------------------------------------------
   Bao gồm:
     • Tính năng A: Duyệt thi lại (retry permits + allowance)
     • Tính năng B: Duyệt thành viên lớp (pending members)
     • Fix 1.1: startAttempt reset khi allowRetry=true
     • Fix joinClassByKey: gửi yêu cầu thay vì vào thẳng
   ============================================================ */
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, setDoc,
  query, where, serverTimestamp, arrayUnion, arrayRemove, onSnapshot,
  orderBy, limit, writeBatch, runTransaction,
} from 'firebase/firestore';
import { scoreExam, scoreQuestion, isAnswered, qType } from './examScoring.js';
import { getSubjectExamProfile } from './subjects.js';
import { normalizeStudentNameKey } from './classRosterParser.js';
import { stripUndefined } from './examSubmit.js';
import { serverNow, clockSynced, syncServerClock } from './serverClock.js';
import {
  stripAnswerKeys,
  extractAnswerKey,
  mergeAnswerKeyIntoQuestions,
  hasEmbeddedAnswers,
} from './examSecurity.js';
import { auth, db } from './firebase.js';

/* ============ HELPERS ============ */
/* Mã ngẫu nhiên an toàn (crypto), bỏ ký tự dễ nhầm: 0/O, 1/I */
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 ký tự
function secureRandom(len, alphabet = KEY_ALPHABET) {
  const out = [];
  const buf = new Uint32Array(len);
  (globalThis.crypto || window.crypto).getRandomValues(buf);
  for (let i = 0; i < len; i++) out.push(alphabet[buf[i] % alphabet.length]);
  return out.join('');
}

/* Key lớp: 8 ký tự ngẫu nhiên → 32^8 ≈ 1,1 nghìn tỷ khả năng (trước đây chỉ ~1,6 triệu) */
export function generateClassKey(className = 'LOP') {
  const clean = className
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'LOP';
  return `${clean}-${secureRandom(4)}${secureRandom(4)}`;
}

export function generateExamToken() {
  return secureRandom(14, 'abcdefghijkmnpqrstuvwxyz23456789');
}

/* Giới hạn dò key phía client (5 lần sai / 10 phút). Chặn thật sự cần Cloud Function / rules. */
const JOIN_LIMIT = { max: 5, windowMs: 10 * 60 * 1000, lsKey: 'cs-join-attempts' };
function joinAttempts() {
  try {
    const arr = JSON.parse(localStorage.getItem(JOIN_LIMIT.lsKey) || '[]');
    return arr.filter((t) => Date.now() - t < JOIN_LIMIT.windowMs);
  } catch { return []; }
}
function noteJoinFail() {
  try { localStorage.setItem(JOIN_LIMIT.lsKey, JSON.stringify([...joinAttempts(), Date.now()])); } catch { /* */ }
}
export function joinThrottle() {
  const a = joinAttempts();
  if (a.length < JOIN_LIMIT.max) return { blocked: false, left: JOIN_LIMIT.max - a.length };
  const wait = Math.ceil((JOIN_LIMIT.windowMs - (Date.now() - a[0])) / 60000);
  return { blocked: true, waitMinutes: Math.max(1, wait) };
}

function friendlyFirestoreError(e, context = '') {
  if (!e) return 'Lỗi không xác định';
  const code = e.code || '';
  const msg = e.message || '';

  if (code === 'permission-denied' || /insufficient permissions/i.test(msg)) {
    return `Không thể đồng bộ dữ liệu đám mây${context ? ` (${context})` : ''}. Hệ thống đang sử dụng dữ liệu lưu trên thiết bị.`;
  }
  if (code === 'resource-exhausted' || /quota exceeded/i.test(msg)) {
    return 'Hệ thống đang tạm đạt giới hạn truy vấn của Firebase (Spark quota). Dữ liệu đã được lưu tạm an toàn.';
  }
  if (code === 'unavailable') return 'Không kết nối được Firestore. Kiểm tra mạng.';
  if (code === 'not-found') return 'Không tìm thấy dữ liệu (có thể đã bị xóa).';
  if (code === 'already-exists') return 'Dữ liệu đã tồn tại.';
  if (code === 'failed-precondition') return 'Truy vấn không hợp lệ (thiếu index?).';
  return msg || 'Lỗi không xác định';
}

function localTeacherKey(prefix, teacherId) {
  return `cs-local-${prefix}:${teacherId || 'guest'}`;
}

function readLocalTeacherList(prefix, teacherId) {
  try {
    if (typeof localStorage === 'undefined' || !teacherId) return [];
    const raw = localStorage.getItem(localTeacherKey(prefix, teacherId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalTeacherList(prefix, teacherId, list) {
  try {
    if (typeof localStorage === 'undefined' || !teacherId) return;
    const maxItems = prefix === 'exams' ? 12 : 35;
    const slimList = (list || []).slice(0, maxItems).map((item) => {
      if (!item || typeof item !== 'object') return item;
      if (prefix === 'exams' && Array.isArray(item.questions)) {
        // Không lưu chuỗi ảnh base64 nặng vào localStorage fallback để tránh đầy 5MB làm sập Firestore
        return {
          ...item,
          questions: item.questions.map((q) => {
            if (!q || typeof q !== 'object') return q;
            const copy = { ...q };
            if (typeof copy.imageUrl === 'string' && copy.imageUrl.length > 500) delete copy.imageUrl;
            if (typeof copy.image === 'string' && copy.image.length > 500) delete copy.image;
            if (typeof copy.svgDiagram === 'string' && copy.svgDiagram.length > 1200) delete copy.svgDiagram;
            return copy;
          }),
        };
      }
      return item;
    });
    const raw = JSON.stringify(slimList);
    if (raw.length > 150000) return; // Bảo vệ hạn mức localStorage cho Firestore tab sync
    localStorage.setItem(localTeacherKey(prefix, teacherId), raw);
  } catch { /* ignore quota */ }
}

function upsertLocalTeacherItem(prefix, teacherId, item) {
  if (!teacherId || !item?.id) return;
  const cur = readLocalTeacherList(prefix, teacherId).filter((x) => x?.id !== item.id);
  writeLocalTeacherList(prefix, teacherId, [item, ...cur]);
}

function removeLocalTeacherItem(prefix, itemId) {
  try {
    if (typeof localStorage === 'undefined' || !itemId) return;
    const keyPrefix = `cs-local-${prefix}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(keyPrefix)) continue;
      try {
        const raw = localStorage.getItem(k);
        const parsed = raw ? JSON.parse(raw) : null;
        if (!Array.isArray(parsed)) continue;
        const next = parsed.filter((x) => x?.id !== itemId);
        if (next.length !== parsed.length) {
          localStorage.setItem(k, JSON.stringify(next));
        }
      } catch { /* ignore malformed entry */ }
    }
  } catch { /* ignore storage errors */ }
}

function computeExamTotalPoints(questions = [], subject = '') {
  const list = Array.isArray(questions) ? questions : [];
  if (!list.length) return 0;
  const prof = getSubjectExamProfile(subject);
  const ppq = prof?.pointPerQuestion || {};
  const total = list.reduce((sum, q) => {
    const explicit = Number(q?.points);
    if (explicit > 0) return sum + explicit;
    const t = qType(q);
    if (t === 'true_false') return sum + (ppq.true_false || 1);
    if (t === 'short_answer') return sum + (ppq.short_answer > 0 ? ppq.short_answer : 0.25);
    if (t === 'essay') return sum + (ppq.essay > 0 ? ppq.essay : 1);
    return sum + (ppq.single_choice > 0 ? ppq.single_choice : 0.25);
  }, 0);
  return Math.round(total * 100) / 100;
}

function isFallbackRecoverableError(e) {
  const code = String(e?.code || '').toLowerCase();
  const msg = String(e?.message || '').toLowerCase();
  return code === 'permission-denied' || code === 'unavailable' || /insufficient permissions|offline|network/i.test(msg);
}

/* ============================================================
   CLASSES
   ============================================================ */
export function isRosterPlaceholder(member) {
  if (!member || typeof member !== 'object') return false;
  const id = String(member.id || '');
  return member.source === 'excel_roster' || id.startsWith('roster-');
}

function findMatchingRosterPlaceholder(members = [], student = {}) {
  const placeholders = (members || []).filter(isRosterPlaceholder);
  if (!placeholders.length) return null;

  const studentEmail = String(student?.email || '').trim().toLowerCase();
  if (studentEmail && studentEmail.includes('@')) {
    const byEmail = placeholders.find(
      (m) => String(m.email || '').trim().toLowerCase() === studentEmail
    );
    if (byEmail) return byEmail;
  }

  const targetName = normalizeStudentNameKey(student?.name || '');
  if (!targetName) return null;
  const byName = placeholders.filter(
    (m) => normalizeStudentNameKey(m.name || '') === targetName
  );
  // Chỉ tự ghép khi khớp duy nhất 1 học sinh trong danh sách Excel để tránh ghép nhầm trùng tên
  return byName.length === 1 ? byName[0] : null;
}

export async function createClass({
  name,
  teacherId,
  teacherName,
  subject,
  grade = null,
  schoolYear = '',
  description = '',
  initialMembers = [],
  requireApproval = true,
  maxStudents = null,
  classRole = 'homeroom',
}) {
  const cap = Number(maxStudents || 0);
  const parsedGrade = grade !== null && grade !== undefined && String(grade).trim() !== '' ? Number(grade) : NaN;
  const rawFilteredMembers = Array.isArray(initialMembers)
    ? initialMembers.filter((m) => m && (m.name || m.sbd || m.studentCode))
    : [];
  const limitCap = cap > 0 ? cap : 500;
  const truncatedCount = Math.max(0, rawFilteredMembers.length - limitCap);
  const cleanedMembers = rawFilteredMembers
    .slice(0, limitCap)
    .map((m, idx) => {
      const sbd = String(m.sbd || m.studentCode || m.code || '').trim();
      const memberName = String(m.name || (sbd ? `Học sinh ${sbd}` : `Học sinh ${idx + 1}`)).trim();
      return {
        id: m.id || `roster-${sbd || idx + 1}-${idx + 1}`,
        name: memberName,
        ...(sbd ? { sbd, studentCode: sbd, code: sbd } : {}),
        email: m.email !== undefined && String(m.email).trim() ? String(m.email).trim() : (sbd ? `SBD: ${sbd}` : ''),
        source: m.source || 'excel_roster',
        joinedAt: m.joinedAt || Date.now(),
      };
    });
  const cleanYear = String(schoolYear || '').trim().slice(0, 24);
  const cleanDesc = String(description || '').trim().slice(0, 200);
  const cleanRole = classRole === 'subject' ? 'subject' : 'homeroom';
  const defaultSubjLabel = cleanRole === 'subject' ? 'Chuyên môn' : 'Đa môn (Chủ nhiệm)';
  const data = {
    name: String(name || 'Lớp mới').trim().slice(0, 48),
    subject: String(subject || defaultSubjLabel).trim().slice(0, 40),
    ...(Number.isFinite(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12 ? { grade: parsedGrade } : {}),
    ...(cleanYear ? { schoolYear: cleanYear } : {}),
    ...(cleanDesc ? { description: cleanDesc } : {}),
    teacherId,
    teacherName,
    classRole: cleanRole,
    key: generateClassKey(name),
    members: cleanedMembers,
    memberIds: cleanedMembers.map((m) => m.id),
    pendingMembers: [],
    pendingIds: [],
    requireApproval: requireApproval !== false,
    ...(cap > 0 ? { maxStudents: cap } : {}),
    createdAt: serverTimestamp(),
  };
  try {
    const newDocRef = doc(collection(db, 'classes'));
    const classData = {
      id: newDocRef.id,
      ...data,
      _localOnly: false,
      ...(truncatedCount > 0 ? { _truncatedCount: truncatedCount } : {}),
    };
    await setDoc(newDocRef, stripUndefined(data));
    upsertLocalTeacherItem('classes', teacherId, { ...classData, createdAt: Date.now() });
    return classData;
  } catch (e) {
    if (isFallbackRecoverableError(e) && teacherId) {
      const localCls = {
        id: `local-cls-${Date.now().toString(36)}`,
        ...data,
        createdAt: Date.now(),
        _localOnly: true,
        _syncError: friendlyFirestoreError(e, 'tạo lớp'),
        ...(truncatedCount > 0 ? { _truncatedCount: truncatedCount } : {}),
      };
      upsertLocalTeacherItem('classes', teacherId, localCls);
      return localCls;
    }
    console.error('[createClass] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tạo lớp'));
  }
}

export async function getClassesByTeacher(teacherId) {
  if (!teacherId) return [];
  try {
    const q = query(collection(db, 'classes'), where('teacherId', '==', teacherId));
    const snap = await getDocs(q);
    const cloudList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const localList = readLocalTeacherList('classes', teacherId);
    const map = new Map(cloudList.map((c) => [c.id, c]));
    // Chỉ giữ các lớp tạo tạm offline (`local-cls-...`), không hồi sinh lớp cloud đã bị xóa
    localList.forEach((c) => {
      if (c?.id && /^local-/.test(String(c.id)) && !map.has(c.id)) map.set(c.id, c);
    });
    const merged = Array.from(map.values());
    writeLocalTeacherList('classes', teacherId, merged);
    return merged;
  } catch (e) {
    if (isFallbackRecoverableError(e)) {
      console.warn('[getClassesByTeacher] Fallback local:', e.code || e.message);
      return readLocalTeacherList('classes', teacherId);
    }
    console.error('[getClassesByTeacher] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải lớp của giáo viên'));
  }
}

export async function getClassesByStudent(studentId) {
  if (!studentId) return [];
  try {
    const q = query(
      collection(db, 'classes'),
      where('memberIds', 'array-contains', studentId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('[getClassesByStudent] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải lớp của học sinh'));
  }
}

export async function getPendingClassesByStudent(studentId) {
  if (!studentId) return [];
  try {
    const q = query(
      collection(db, 'classes'),
      where('pendingIds', 'array-contains', studentId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn('[getPendingClassesByStudent]', e.message);
    return [];
  }
}

export async function getClassById(classId) {
  if (!classId) return null;
  try {
    const snap = await getDoc(doc(db, 'classes', classId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (e) {
    console.error('[getClassById] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải lớp'));
  }
}

export async function findClassByKey(key) {
  if (!key) return null;
  try {
    const q = query(collection(db, 'classes'), where('key', '==', key.trim().toUpperCase()));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...d.data() };
  } catch (e) {
    console.error('[findClassByKey] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tìm lớp theo key'));
  }
}

/* ============================================================
   TÍNH NĂNG B — Duyệt thành viên lớp
   ============================================================ */
export async function joinClassByKey(classKey, student) {
  try {
    const th = joinThrottle();
    if (th.blocked) {
      return { ok: false, error: `Bạn nhập sai quá nhiều lần. Thử lại sau ${th.waitMinutes} phút.` };
    }

    const cls = await findClassByKey(classKey);
    if (!cls) {
      noteJoinFail();
      return { ok: false, error: 'Key không đúng hoặc lớp không tồn tại.' };
    }

    const memberIds = cls.memberIds || [];
    if (memberIds.includes(student.id)) {
      console.log('[joinClassByKey] HS đã ở trong lớp này');
      return { ok: true, class: cls, already: true };
    }

    const pendingIds = cls.pendingIds || [];
    if (pendingIds.includes(student.id)) {
      return { ok: true, class: cls, pending: true, already: true };
    }

    const maxStudents = Number(cls.maxStudents || 0);
    const existingMembers = cls.members || [];
    const matchedRoster = findMatchingRosterPlaceholder(existingMembers, student);
    const realMemberCount = existingMembers.filter((m) => !isRosterPlaceholder(m)).length;
    if (maxStudents > 0 && memberIds.length >= maxStudents) {
      // Nếu lớp đang có danh sách Excel chờ liên kết tài khoản và số tài khoản thật chưa vượt hạn mức,
      // vẫn cho học sinh khớp tên (hoặc gửi yêu cầu chờ duyệt để GV ghép) tham gia bình thường.
      const canMergeSlot = realMemberCount < maxStudents && (Boolean(matchedRoster) || cls.requireApproval !== false);
      if (!canMergeSlot) {
        return {
          ok: false,
          limitReached: true,
          error: `Lớp "${cls.name}" đã đạt giới hạn tối đa ${maxStudents} học sinh (Gói Giáo viên Free). Giáo viên cần nâng cấp VIP để mở rộng sĩ số.`,
        };
      }
    }

    const person = {
      id: student.id,
      name: student.name,
      email: student.email,
      ...(matchedRoster?.sbd ? { sbd: matchedRoster.sbd, studentCode: matchedRoster.sbd, code: matchedRoster.sbd } : {}),
      requestedAt: new Date().toISOString(),
    };
    const ref = doc(db, 'classes', cls.id);

    // Nếu lớp không cần duyệt → vào thẳng
    if (cls.requireApproval === false) {
      const member = { ...person, role: 'member', joinedAt: person.requestedAt };
      delete member.requestedAt;
      await updateDoc(ref, {
        members: arrayUnion(member),
        memberIds: arrayUnion(student.id),
      });
      console.log('[joinClassByKey] ✅ Vào lớp ngay (không cần duyệt)');
      return { ok: true, class: cls };
    }

    // Cần duyệt → gửi yêu cầu
    await updateDoc(ref, {
      pendingMembers: arrayUnion(person),
      pendingIds: arrayUnion(student.id),
    });
    console.log('[joinClassByKey] ⏳ Đã gửi yêu cầu chờ duyệt');
    return { ok: true, class: cls, pending: true };
  } catch (e) {
    console.error('[joinClassByKey] ❌ Lỗi chi tiết:', {
      code: e.code,
      message: e.message,
      name: e.name,
    });

    return {
      ok: false,
      error: friendlyFirestoreError(e, 'join lớp'),
      code: e.code,
    };
  }
}

/**
 * Tự động thêm học sinh đã đăng nhập vào đúng lớp gắn với đề thi công khai (`visibility === 'public'`).
 * Tuân thủ đúng Firestore rule `selfJoin()` (chỉ tự thêm chính mình, tối đa 500 HS).
 */
export async function autoJoinClassFromPublicExam({ classId, student }) {
  if (!classId || !student?.id) return { ok: false, skipped: true };
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại.' };
    if (cls.teacherId === student.id) return { ok: true, class: cls, isTeacher: true };

    const memberIds = Array.isArray(cls.memberIds) ? cls.memberIds : [];
    const existingMembers = Array.isArray(cls.members) ? cls.members : [];
    if (memberIds.includes(student.id) || existingMembers.some((m) => (m?.id || m?.uid) === student.id)) {
      return { ok: true, class: cls, already: true };
    }
    if (memberIds.length >= 500) {
      return { ok: false, limitReached: true, class: cls };
    }

    const matchedRoster = findMatchingRosterPlaceholder(existingMembers, student);
    const joinedAt = new Date().toISOString();
    const member = {
      id: student.id,
      name: student.name || student.email || 'Học sinh',
      email: student.email || '',
      role: 'member',
      joinedAt,
      joinedVia: 'public-exam',
      ...(matchedRoster?.sbd ? { sbd: matchedRoster.sbd, studentCode: matchedRoster.sbd, code: matchedRoster.sbd } : {}),
    };

    const ref = doc(db, 'classes', cls.id);
    const pendingIds = Array.isArray(cls.pendingIds) ? cls.pendingIds : [];
    const patch = {
      members: arrayUnion(member),
      memberIds: arrayUnion(student.id),
    };
    if (pendingIds.includes(student.id)) {
      patch.pendingIds = pendingIds.filter((id) => id !== student.id);
      patch.pendingMembers = (Array.isArray(cls.pendingMembers) ? cls.pendingMembers : []).filter(
        (m) => (m?.id || m?.uid) !== student.id
      );
    }

    await updateDoc(ref, patch);
    return { ok: true, class: cls, joinedNow: true };
  } catch (e) {
    console.warn('[autoJoinClassFromPublicExam] không thể tự động vào lớp:', e?.code || e?.message);
    return { ok: false, error: e?.message || 'Không thể tự động vào lớp.' };
  }
}

export async function approveMember(classId, studentId, opts = {}) {
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại' };
    const p = (cls.pendingMembers || []).find((m) => m.id === studentId);
    if (!p) return { ok: false, error: 'Yêu cầu không còn tồn tại.' };

    const curMembers = Array.isArray(cls.members) ? cls.members : [];
    const curMemberIds = Array.isArray(cls.memberIds) ? cls.memberIds : [];
    const matchedRoster = findMatchingRosterPlaceholder(curMembers, p);

    const effectiveMax = opts?.isVip ? 0 : Number(opts?.maxStudents ?? cls.maxStudents ?? 0);
    const willIncreaseCount = !matchedRoster;
    if (effectiveMax > 0 && willIncreaseCount && curMemberIds.length >= effectiveMax) {
      return {
        ok: false,
        limitReached: true,
        error: `Lớp đã đạt tối đa ${effectiveMax} học sinh theo gói Miễn phí. Nâng cấp Giáo viên VIP (999.000đ/năm) để không giới hạn sĩ số!`,
      };
    }

    const inheritedSbd = matchedRoster?.sbd || matchedRoster?.studentCode || p.sbd || '';
    const member = {
      id: p.id,
      name: p.name || matchedRoster?.name || 'Học sinh',
      email: p.email || '',
      role: 'member',
      ...(inheritedSbd ? { sbd: inheritedSbd, studentCode: inheritedSbd, code: inheritedSbd } : {}),
      ...(matchedRoster ? { source: 'linked', linkedFromRoster: true } : { source: 'account' }),
      joinedAt: new Date().toISOString(),
    };

    if (matchedRoster) {
      // Hợp nhất trực tiếp vào dòng danh sách Excel để không nhân đôi sĩ số và giữ nguyên SBD OMR
      const nextMembers = curMembers.map((m) => (m.id === matchedRoster.id ? member : m));
      const nextMemberIds = Array.from(
        new Set(curMemberIds.map((id) => (id === matchedRoster.id ? p.id : id)).concat(p.id))
      );
      await updateDoc(doc(db, 'classes', classId), {
        members: nextMembers,
        memberIds: nextMemberIds,
        pendingMembers: arrayRemove(p),
        pendingIds: arrayRemove(studentId),
      });
      return { ok: true, mergedRoster: true, sbd: inheritedSbd || null };
    }

    await updateDoc(doc(db, 'classes', classId), {
      members: arrayUnion(member),
      memberIds: arrayUnion(studentId),
      pendingMembers: arrayRemove(p),
      pendingIds: arrayRemove(studentId),
    });
    return { ok: true };
  } catch (e) {
    console.error('[approveMember] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'duyệt học sinh') };
  }
}

export async function rejectMember(classId, studentId) {
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại' };
    const p = (cls.pendingMembers || []).find((m) => m.id === studentId);
    if (!p) return { ok: true };

    await updateDoc(doc(db, 'classes', classId), {
      pendingMembers: arrayRemove(p),
      pendingIds: arrayRemove(studentId),
    });
    return { ok: true };
  } catch (e) {
    console.error('[rejectMember] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'từ chối học sinh') };
  }
}

export async function approveAllMembers(classId, opts = {}) {
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại' };
    const pending = cls.pendingMembers || [];
    if (pending.length === 0) return { ok: true, count: 0 };

    const effectiveMax = opts?.isVip ? 0 : Number(opts?.maxStudents ?? cls.maxStudents ?? 0);
    const joinedAt = new Date().toISOString();
    let nextMembers = Array.isArray(cls.members) ? [...cls.members] : [];
    let nextMemberIds = Array.isArray(cls.memberIds) ? [...cls.memberIds] : [];
    const approvedPending = [];
    let mergedCount = 0;

    for (const p of pending) {
      if (nextMemberIds.includes(p.id)) {
        approvedPending.push(p);
        continue;
      }
      const matchedRoster = findMatchingRosterPlaceholder(nextMembers, p);
      if (!matchedRoster && effectiveMax > 0 && nextMemberIds.length >= effectiveMax) {
        continue;
      }
      const inheritedSbd = matchedRoster?.sbd || matchedRoster?.studentCode || p.sbd || '';
      const member = {
        id: p.id,
        name: p.name || matchedRoster?.name || 'Học sinh',
        email: p.email || '',
        role: 'member',
        ...(inheritedSbd ? { sbd: inheritedSbd, studentCode: inheritedSbd, code: inheritedSbd } : {}),
        ...(matchedRoster ? { source: 'linked', linkedFromRoster: true } : { source: 'account' }),
        joinedAt,
      };
      if (matchedRoster) {
        nextMembers = nextMembers.map((m) => (m.id === matchedRoster.id ? member : m));
        nextMemberIds = nextMemberIds.map((id) => (id === matchedRoster.id ? p.id : id));
        if (!nextMemberIds.includes(p.id)) nextMemberIds.push(p.id);
        mergedCount += 1;
      } else {
        nextMembers.push(member);
        nextMemberIds.push(p.id);
      }
      approvedPending.push(p);
    }

    if (approvedPending.length === 0) {
      return {
        ok: false,
        limitReached: true,
        error: `Lớp đã đạt tối đa ${effectiveMax} học sinh theo gói Miễn phí. Nâng cấp Giáo viên VIP (999.000đ/năm) để không giới hạn sĩ số!`,
      };
    }

    const approvedIdSet = new Set(approvedPending.map((p) => p.id));
    const remainingPending = pending.filter((p) => !approvedIdSet.has(p.id));
    const remainingPendingIds = remainingPending.map((p) => p.id);

    await updateDoc(doc(db, 'classes', classId), {
      members: nextMembers,
      memberIds: Array.from(new Set(nextMemberIds)),
      pendingMembers: remainingPending,
      pendingIds: remainingPendingIds,
    });
    return {
      ok: true,
      count: approvedPending.length,
      mergedCount,
      skippedByLimit: remainingPending.length,
      limit: effectiveMax,
    };
  } catch (e) {
    console.error('[approveAllMembers] Lỗi:', e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'duyệt tất cả') };
  }
}

export async function setClassApproval(classId, required) {
  try {
    await updateDoc(doc(db, 'classes', classId), { requireApproval: !!required });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendlyFirestoreError(e, 'đổi chế độ duyệt') };
  }
}

export async function removeClassMember(classId, memberId) {
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại' };
    const member = (cls.members || []).find((m) => m.id === memberId);
    if (!member) return { ok: false, error: 'Không tìm thấy thành viên' };

    await updateDoc(doc(db, 'classes', classId), {
      members: arrayRemove(member),
      memberIds: arrayRemove(memberId),
    });
    return { ok: true };
  } catch (e) {
    console.error('[removeClassMember] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'xóa thành viên') };
  }
}

export async function leaveClass(classId, studentId) {
  if (!classId || !studentId) return { ok: false, error: 'Thiếu thông tin.' };
  return removeClassMember(classId, studentId);
}

export async function cancelJoinRequest(classId, studentId) {
  if (!classId || !studentId) return { ok: false, error: 'Thiếu thông tin.' };
  return rejectMember(classId, studentId);
}

export async function updateClass(classId, patch = {}) {
  if (!classId) return { ok: false, error: 'Thiếu mã lớp' };
  const data = {};
  if (typeof patch.name === 'string' && patch.name.trim()) data.name = patch.name.trim().slice(0, 48);
  if (typeof patch.subject === 'string') data.subject = patch.subject.trim().slice(0, 40);
  if (patch.classRole === 'homeroom' || patch.classRole === 'subject') data.classRole = patch.classRole;
  if (typeof patch.schoolYear === 'string') data.schoolYear = patch.schoolYear.trim().slice(0, 24);
  if (typeof patch.description === 'string') data.description = patch.description.trim().slice(0, 200);
  if (patch.grade !== undefined && patch.grade !== null) {
    const g = Number(patch.grade);
    if (!Number.isNaN(g) && g >= 1 && g <= 12) data.grade = g;
  }
  if (patch.announcement !== undefined) {
    data.announcement = patch.announcement === null
      ? null
      : {
          text: String(patch.announcement?.text || '').trim().slice(0, 500),
          updatedAt: Date.now(),
        };
  }
  if (patch.bandThresholds && typeof patch.bandThresholds === 'object') {
    const b = patch.bandThresholds;
    const hasPctKeys = b.gioi !== undefined || b.kha !== undefined || b.tb !== undefined;
    const toPct = (v, fallback) => {
      if (v === null || v === undefined || v === '') return fallback;
      const n = Number(v);
      if (!Number.isFinite(n)) return fallback;
      return !hasPctKeys && n <= 10 ? Math.round(n * 10) : Math.round(n);
    };
    const gioi = Math.min(100, Math.max(2, toPct(b.gioi ?? b.good, 80)));
    const kha = Math.min(gioi - 1, Math.max(1, toPct(b.kha ?? b.fair, 65)));
    const tb = Math.min(kha - 1, Math.max(0, toPct(b.tb ?? b.pass, 50)));
    data.bandThresholds = hasPctKeys
      ? { gioi, kha, tb }
      : {
          good: Number(b.good) || 8,
          fair: Number(b.fair) || 6.5,
          pass: Number(b.pass) || 5,
          gioi,
          kha,
          tb,
        };
  }
  if ('maxStudents' in patch) {
    if (patch.maxStudents === null || patch.maxStudents === undefined || Number(patch.maxStudents) <= 0) {
      data.maxStudents = null;
    } else if (Number.isFinite(Number(patch.maxStudents))) {
      data.maxStudents = Math.floor(Number(patch.maxStudents));
    }
  }
  if (!Object.keys(data).length) return { ok: false, error: 'Không có thay đổi.' };
  data.updatedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'classes', classId), data);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendlyFirestoreError(e, 'sửa lớp') };
  }
}

export async function regenerateClassKey(classId) {
  if (!classId) return { ok: false, error: 'Thiếu mã lớp' };
  try {
    const cls = await getClassById(classId);
    if (!cls) return { ok: false, error: 'Lớp không tồn tại' };
    const key = generateClassKey(cls.name);
    await updateDoc(doc(db, 'classes', classId), { key, updatedAt: serverTimestamp() });
    return { ok: true, key };
  } catch (e) {
    return { ok: false, error: friendlyFirestoreError(e, 'đổi mã lớp') };
  }
}

export function classJoinUrl(key) {
  if (typeof window === 'undefined') return `#join/${key}`;
  const base = `${window.location.origin}${window.location.pathname || '/'}`;
  return `${base}#join/${String(key || '').toUpperCase()}`;
}

export async function deleteClass(classId) {
  if (!classId) return { ok: false, error: 'Thiếu mã lớp' };
  try {
    const exams = await getExamsByClass(classId);
    const currentUid = auth?.currentUser?.uid || null;
    // Chỉ xoá các đề do chính GV đang xoá lớp tạo — tránh làm hỏng private/answerKey của đề GVBM
    const ownedExams = exams.filter((ex) => !ex.teacherId || !currentUid || ex.teacherId === currentUid);
    await Promise.all(ownedExams.map((ex) => deleteExam(ex.id).catch(() => {})));
    await deleteDoc(doc(db, 'classes', classId));
    removeLocalTeacherItem('classes', classId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: friendlyFirestoreError(e, 'xóa lớp') };
  }
}

export const MAX_FIRESTORE_EXAM_BYTES = 950 * 1024;

/** Ước lượng dung lượng byte UTF-8 của payload trước khi ghi Firestore (giới hạn 1 MiB). */
export function estimateFirestoreDocBytes(data) {
  const seen = new WeakSet();
  const safeJson = JSON.stringify(data, (_, value) => {
    if (value && typeof value === 'object') {
      if (seen.has(value)) return undefined;
      seen.add(value);
      // Bỏ qua sentinel của Firebase (serverTimestamp, Timestamp...) khi ước lượng thô
      if (typeof value._methodName === 'string') return '__sentinel__';
    }
    return value;
  });
  if (!safeJson) return 0;
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(safeJson).length;
  }
  return safeJson.length * 2;
}

/* ============================================================
   EXAMS
   ============================================================ */
export async function createExam({
  teacherId, teacherName, classId,
  title, description, duration, questions,
  showAnswerAfter, allowRetry, shuffle,
  opensAt = null, closesAt = null,
  proctor = null,
  source = '',
  kind = '',
  subject = '',
  grade = 0,
  gradeType = '',
  isDraft = false,
  /* 'private' = chỉ thành viên lớp vào được (mặc định); 'public' = ai có link cũng làm được */
  visibility = 'private',
}) {
  if (!teacherId) {
    throw new Error('Không xác định được tài khoản giáo viên.');
  }
  const cleanClassId = typeof classId === 'string' ? classId.trim() : '';
  const effectiveIsDraft = !cleanClassId ? true : Boolean(isDraft);
  const totalPoints = computeExamTotalPoints(questions || [], subject);

  const rawQuestions = questions || [];
  const publicQuestions = stripAnswerKeys(rawQuestions);
  const privateAnswerKey = extractAnswerKey(rawQuestions);

  const data = {
    token: generateExamToken(),
    teacherId,
    teacherName,
    classId: cleanClassId,
    isDraft: effectiveIsDraft,
    visibility: visibility === 'public' ? 'public' : 'private',
    visibilityUpdatedAt: null,
    title: title || 'Đề kiểm tra',
    description: description || '',
    duration: Number(duration) || 15,
    questions: publicQuestions,
    secureAnswerKey: true,
    totalPoints,
    showAnswerAfter: showAnswerAfter ?? true,
    allowRetry: allowRetry ?? false,
    shuffle: shuffle ?? false,
    opensAt: opensAt || null,
    closesAt: closesAt || null,
    proctor: proctor || defaultProctor(),
    createdAt: serverTimestamp(),
    active: true,
  };
  if (source) data.source = source;
  if (kind) data.kind = kind;
  if (subject) data.subject = subject;
  if (grade) data.grade = Number(grade) || 0;
  if (gradeType && ['tx', 'dgk', 'ckk'].includes(gradeType)) data.gradeType = gradeType;

  const cleanData = stripUndefined(data);
  const estimatedBytes = estimateFirestoreDocBytes(cleanData);
  if (estimatedBytes > MAX_FIRESTORE_EXAM_BYTES) {
    const mb = (estimatedBytes / 1024 / 1024).toFixed(2);
    throw new Error(
      `Đề thi quá lớn (~${mb} MB), vượt giới hạn 1 MB của hệ thống do chứa nhiều ảnh dung lượng cao. Vui lòng nén hoặc bớt hình ảnh rồi lưu lại.`
    );
  }

  try {
    const newDocRef = doc(collection(db, 'exams'));
    const examData = { id: newDocRef.id, ...data, questions: rawQuestions };
    await setDoc(newDocRef, cleanData);
    await setDoc(
      doc(db, 'exams', newDocRef.id, 'private', 'answerKey'),
      stripUndefined({
        questionsKey: privateAnswerKey,
        updatedAt: serverTimestamp(),
      }),
    );
    upsertLocalTeacherItem('exams', teacherId, { ...examData, createdAt: Date.now() });
    return examData;
  } catch (e) {
    console.error('[createExam] Lỗi:', e?.code, e?.message);
    throw new Error(friendlyFirestoreError(e, 'tạo đề'));
  }
}

export function defaultProctor() {
  return {
    fullscreenLock: true,
    tabSwitchLimit: 3,
    blockCopyPaste: true,
    strictMode: true,
    camera: 'off',
    cameraChecks: {
      noFace: true,
      multiFace: true,
      lookAway: true,
      handRaise: true,
      phoneLike: true,
    },
    snapshotOnEvent: true,
    maxSnapshots: 15,
    retentionDays: 30,
    blockDevTools: true,
    blockPrintScreen: true,
    blockLongBlur: true,
    allowPauseByTeacher: true,
    blurOnFocusLost: true,
    singleDeviceLock: true,
    blockMultiScreen: true,
    watermark: true,
    audioMonitor: false,
    requireAiModel: false,
    softToHard: 5,
    motionGuard: true,
    lockdown: false,
  };
}

/* ❗ MỚI: GV sửa đề đã tạo (thông tin + câu hỏi + cấu hình giám sát camera...)
   Tự tách đáp án vào `exams/{examId}/private/answerKey` để học sinh không bao giờ thấy đáp án. */
export async function updateTeacherExam(examId, patch) {
  if (!examId) throw new Error('Thiếu examId.');
  try {
    const nextPatch = { ...(patch || {}) };
    if (nextPatch.classId !== undefined && nextPatch.isDraft === undefined) {
      nextPatch.isDraft = !String(nextPatch.classId || '').trim();
    }
    let privateKey = null;
    if (Array.isArray(nextPatch.questions)) {
      if (nextPatch.totalPoints === undefined) {
        nextPatch.totalPoints = computeExamTotalPoints(nextPatch.questions, nextPatch.subject || '');
      }
      privateKey = extractAnswerKey(nextPatch.questions);
      nextPatch.questions = stripAnswerKeys(nextPatch.questions);
      nextPatch.secureAnswerKey = true;
    }

    const cleanPatch = stripUndefined({
      ...nextPatch,
      updatedAt: serverTimestamp(),
    });
    if (Array.isArray(nextPatch.questions)) {
      const estimatedBytes = estimateFirestoreDocBytes(cleanPatch);
      if (estimatedBytes > MAX_FIRESTORE_EXAM_BYTES) {
        const mb = (estimatedBytes / 1024 / 1024).toFixed(2);
        throw new Error(
          `Đề thi quá lớn (~${mb} MB), vượt giới hạn 1 MB của hệ thống do chứa nhiều ảnh dung lượng cao. Vui lòng nén hoặc bớt hình ảnh rồi lưu lại.`
        );
      }
    }

    await updateDoc(doc(db, 'exams', examId), cleanPatch);

    if (privateKey) {
      await setDoc(
        doc(db, 'exams', examId, 'private', 'answerKey'),
        stripUndefined({
          questionsKey: privateKey,
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return true;
  } catch (e) {
    console.error('[updateTeacherExam] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'lưu đề'));
  }
}

/** Gộp đáp án bí mật cho giáo viên (khi sửa/xem/nhân bản/chấm lại). Học sinh gọi sẽ bị rules chặn và nhận nguyên bản không đáp án. */
export async function hydrateExamAnswerKey(exam) {
  if (!exam?.id || !exam.secureAnswerKey) return exam;
  try {
    const snap = await getDoc(doc(db, 'exams', exam.id, 'private', 'answerKey'));
    if (!snap.exists()) return exam;
    const keyEntries = snap.data()?.questionsKey;
    if (!Array.isArray(keyEntries) || keyEntries.length === 0) return exam;
    return {
      ...exam,
      questions: mergeAnswerKeyIntoQuestions(exam.questions || [], keyEntries),
    };
  } catch {
    return exam;
  }
}

export async function getExamsByTeacher(teacherId) {
  if (!teacherId) return [];
  try {
    const q = query(collection(db, 'exams'), where('teacherId', '==', teacherId));
    const snap = await getDocs(q);
    const rawCloud = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const cloudList = await Promise.all(rawCloud.map((ex) => hydrateExamAnswerKey(ex)));
    const localList = readLocalTeacherList('exams', teacherId);
    const map = new Map(cloudList.map((e) => [e.id, e]));
    // Chỉ giữ các đề tạo tạm offline (`local-...`), không hồi sinh đề cloud đã bị xóa
    localList.forEach((e) => {
      if (e?.id && /^local-/.test(String(e.id)) && !map.has(e.id)) map.set(e.id, e);
    });
    const merged = Array.from(map.values());
    writeLocalTeacherList('exams', teacherId, merged);
    return merged;
  } catch (e) {
    if (isFallbackRecoverableError(e)) {
      console.warn('[getExamsByTeacher] Fallback local:', e.code || e.message);
      return readLocalTeacherList('exams', teacherId);
    }
    console.error('[getExamsByTeacher] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải đề của giáo viên'));
  }
}

export async function getExamsByClass(classId) {
  if (!classId) return [];
  try {
    const q = query(collection(db, 'exams'), where('classId', '==', classId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('[getExamsByClass] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải đề của lớp'));
  }
}

/* Chuyển đổi timestamp / ISO string / millis an toàn */
export const tsMs = (v) => {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v?.toMillis === 'function') return v.toMillis();
  if (v?.seconds) return v.seconds * 1000;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? 0 : t;
};

export async function getExamByToken(token) {
  if (!token) return null;
  try {
    const q = query(collection(db, 'exams'), where('token', '==', token));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    const exam = { id: d.id, ...d.data() };

    if (!clockSynced() && typeof window !== 'undefined') {
      await Promise.race([
        syncServerClock().catch(() => 0),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }

    const now = serverNow();
    let status = 'ok';
    const opensMs = tsMs(exam.opensAt);
    const closesMs = tsMs(exam.closesAt);
    if (opensMs && now < opensMs) status = 'not-open';
    else if (closesMs && now > closesMs) status = 'closed';

    return { ...exam, status };
  } catch (e) {
    console.error('[getExamByToken] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải đề'));
  }
}

export async function getExamById(id) {
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, 'exams', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (e) {
    console.error('[getExamById] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải đề theo ID'));
  }
}

export async function deleteExam(examId) {
  if (!examId) return;
  try {
    // Xóa kèm dữ liệu liên quan (Firestore không tự xóa subcollection / doc tham chiếu)
    const kill = async (q) => {
      try {
        const s = await getDocs(q);
        await Promise.all(s.docs.map((d) => deleteDoc(d.ref).catch((err) => console.warn('[deleteExam sub]', err))));
      } catch (err) {
        console.warn('[deleteExam subquery]', err);
      }
    };
    await kill(query(collection(db, 'submissions'), where('examId', '==', examId)));
    await kill(query(collection(db, 'examRetryPermits'), where('examId', '==', examId)));
    // Xoá luôn subcollection students & media của từng phòng thi để không sót ảnh camera học sinh
    try {
      const sessSnap = await getDocs(query(collection(db, 'examSessions'), where('examId', '==', examId)));
      for (const sDoc of sessSnap.docs) {
        await kill(collection(db, 'examSessions', sDoc.id, 'students'));
        await kill(collection(db, 'examSessions', sDoc.id, 'media'));
        await deleteDoc(sDoc.ref).catch((err) => console.warn('[deleteExam session]', err));
      }
    } catch (err) {
      console.warn('[deleteExam sessions]', err);
    }
    await kill(collection(db, 'exams', examId, 'attempts'));
    await kill(collection(db, 'exams', examId, 'private'));
    await deleteDoc(doc(db, 'exams', examId));
    removeLocalTeacherItem('exams', examId);
  } catch (e) {
    console.error('[deleteExam] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'xóa đề'));
  }
}

/* ============================================================
   ATTEMPTS
   ============================================================ */
export async function startAttempt({ examId, student, forceNew = false, lockToken = null, retryPermitId = null }) {
  if (!examId || !student?.id) throw new Error('Thiếu thông tin attempt');
  const attemptId = `${examId}_${student.id}`;
  const ref = doc(db, 'exams', examId, 'attempts', attemptId);
  const now = serverNow();

  try {
    const snap = await getDoc(ref);

    if (snap.exists() && !forceNew) {
      const data = snap.data();

      if (!data.submittedAt) {
        // Kiểm tra xem attempt dở dang này có quá hạn từ lâu không theo đồng hồ máy chủ
        const exam = await getExamById(examId);
        const durationSec = (exam?.duration || 0) * 60;
        const elapsedSec = Math.max(0, (now - (data.startedAt || 0)) / 1000);

        // Nếu đề có giới hạn thời lượng và đã quá thời lượng + 10 phút gia hạn
        if (durationSec > 0 && elapsedSec > durationSec + 600) {
          if (exam?.allowRetry) {
            console.log('[startAttempt] Attempt dở dang đã quá hạn từ lâu và đề cho làm lại — tạo attempt mới');
          } else {
            return { id: attemptId, ...data, restored: true, submitted: true, expired: true };
          }
        } else {
          if (lockToken) {
            updateDoc(ref, { activeLockToken: lockToken, lockUpdatedAt: now }).catch(() => {});
          }
          return {
            id: attemptId,
            ...data,
            violationCount: data.violationCount || 0,
            restored: true,
            submitted: false,
          };
        }
      } else {
        const exam = await getExamById(examId);
        if (!exam?.allowRetry) {
          return { id: attemptId, ...data, restored: true, submitted: true };
        }
      }

      console.log('[startAttempt] Đề cho làm lại hoặc forceNew — tạo attempt mới');
    }

    const data = {
      studentId: student.id,
      studentName: student.name || student.email || 'Học sinh',
      startedAt: now,
      activeLockToken: lockToken || null,
      lockUpdatedAt: now,
      ...(retryPermitId ? { retryPermitId } : {}),
      answers: {},
      submittedAt: null,
      timeSpent: 0,
      events: [],
      violationCount: 0,
      autoSubmitted: false,
      cameraStatus: 'off',
    };
    await setDoc(ref, data);
    return { id: attemptId, ...data, restored: false, submitted: false };
  } catch (e) {
    console.error('[startAttempt] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'bắt đầu làm bài'));
  }
}

export async function saveAttemptAnswers({ examId, studentId, answers }) {
  if (!examId || !studentId) return;
  const attemptId = `${examId}_${studentId}`;
  const ref = doc(db, 'exams', examId, 'attempts', attemptId);
  try {
    await updateDoc(ref, stripUndefined({ answers }));
  } catch (e) {
    if (e.code !== 'not-found') {
      console.warn('[saveAttemptAnswers] Lỗi:', e.code, e.message);
    }
  }
}

export async function getAttempt({ examId, studentId }) {
  if (!examId || !studentId) return null;
  const attemptId = `${examId}_${studentId}`;
  try {
    const snap = await getDoc(doc(db, 'exams', examId, 'attempts', attemptId));
    if (!snap.exists()) return null;
    return { id: attemptId, ...snap.data() };
  } catch (e) {
    if (e.code !== 'not-found') {
      console.warn('[getAttempt] Lỗi:', e.code, e.message);
    }
    return null;
  }
}

/**
 * Ghi thêm sự kiện giám sát và đồng bộ violationCount đơn điệu tăng (không cho F5 reset).
 */
export async function appendAttemptEvents({ examId, studentId, events, violationCount }) {
  if (!examId || !studentId || (!events?.length && typeof violationCount !== 'number')) return;
  const attemptId = `${examId}_${studentId}`;
  const ref = doc(db, 'exams', examId, 'attempts', attemptId);
  try {
    await Promise.race([
      runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const cur = snap.data() || {};
        const prevCount = cur.violationCount || 0;
        const nextCount = typeof violationCount === 'number'
          ? Math.max(prevCount, violationCount)
          : prevCount;
        const patch = { violationCount: nextCount };
        if (events?.length) patch.events = arrayUnion(...events);
        tx.update(ref, patch);
      }),
      new Promise((resolve) => setTimeout(resolve, 1800)),
    ]).catch(() => {
      const patch = {};
      if (events?.length) patch.events = arrayUnion(...events);
      if (typeof violationCount === 'number') patch.violationCount = violationCount;
      if (Object.keys(patch).length) return updateDoc(ref, patch).catch(() => {});
    });
  } catch (e) {
    if (e.code !== 'not-found') {
      console.warn('[appendAttemptEvents] Lỗi:', e.code, e.message);
    }
  }
}

export async function getAttemptsByExam(examId) {
  if (!examId) return [];
  try {
    const snap = await getDocs(collection(db, 'exams', examId, 'attempts'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('[getAttemptsByExam] Lỗi:', e.code, e.message);
    return [];
  }
}

/* ============================================================
   SUBMISSIONS
   ============================================================ */
const inflightSubmit = new Map();
export function submitExam(args) {
  const k = `${args?.examId}_${args?.student?.id}`;
  if (inflightSubmit.has(k)) return inflightSubmit.get(k); // bấm nhanh 2 lần → dùng chung 1 lượt
  const p = _submitExamImpl(args).finally(() => inflightSubmit.delete(k));
  inflightSubmit.set(k, p);
  return p;
}

/** Chấm bài luyện tập qua server khi đề đã tách đáp án bí mật (`secureAnswerKey: true`) */
export async function gradePracticeExam({ examId, answers }) {
  if (!examId) return { ok: false, error: 'Thiếu mã đề.' };
  const idToken = await auth?.currentUser?.getIdToken?.().catch(() => '');
  if (!idToken) return { ok: false, error: 'Vui lòng đăng nhập lại.' };
  const resp = await fetch('/api/submit-exam', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ examId, answers, mode: 'practice' }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.ok) {
    return { ok: false, error: data?.error || 'Không chấm được bài luyện tập trên máy chủ.' };
  }
  return data;
}

async function _submitExamImpl({ examId, student, answers, timeSpent, attemptMeta = {} }) {
  if (!examId || !student?.id) {
    return { ok: false, error: 'Thiếu thông tin nộp bài.' };
  }

  // ── LUỒNG CHÍNH MỨC 2: CHẤM ĐIỂM & XÁC THỰC 100% TRÊN SERVER (/api/submit-exam) ──
  let serverUnavailableFallback = false;
  try {
    const idToken = await auth?.currentUser?.getIdToken?.().catch(() => '');
    if (idToken && typeof fetch === 'function') {
      const resp = await fetch('/api/submit-exam', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          examId,
          student: { id: student.id, name: student.name || student.email || 'Học sinh' },
          answers,
          timeSpent: timeSpent || 0,
          attemptMeta,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.ok) {
        return data;
      }
      // Lỗi nghiệp vụ thật từ server (400/401/403/404): KHÔNG cho client bypass
      if (resp.status >= 400 && resp.status < 500) {
        return {
          ok: false,
          error: data?.error || 'Không được phép nộp bài.',
          saveError: data?.error || 'Không được phép nộp bài.',
        };
      }
      // 503 admin_not_configured (môi trường local dev không có service account): chỉ fallback cho đề cũ chưa tách đáp án
      if (resp.status === 503 && data?.code === 'admin_not_configured') {
        serverUnavailableFallback = true;
      } else {
        return {
          ok: false,
          error: data?.error || 'Lỗi máy chủ khi chấm bài. Đang thử lại...',
          saveError: data?.error || 'Lỗi máy chủ khi chấm bài.',
        };
      }
    } else {
      serverUnavailableFallback = true;
    }
  } catch (netErr) {
    // Mất mạng / offline → trả lỗi mạng để submitQueue đưa vào hàng đợi tự nộp khi có mạng lại
    const msg = netErr?.message || 'Failed to fetch (offline / network error)';
    return {
      ok: false,
      error: msg,
      saveError: msg,
    };
  }

  if (!serverUnavailableFallback) {
    return { ok: false, error: 'Không thể xác thực bài nộp trên máy chủ.' };
  }

  // ── FALLBACK TƯƠNG THÍCH NGƯỢC (CHỈ KHI LOCAL DEV CHƯA CÓ ADMIN KEY VÀ ĐỀ CŨ CÓ ĐÁP ÁN NHÚNG) ──
  let exam;
  try {
    exam = await getExamById(examId);
  } catch (e) {
    return { ok: false, error: e.message };
  }

  if (!exam) return { ok: false, error: 'Đề không tồn tại.' };
  if (exam.secureAnswerKey || !hasEmbeddedAnswers(exam.questions)) {
    return {
      ok: false,
      error: 'Đề thi được bảo vệ ở chế độ chống gian lận Mức 2 (cần máy chủ chấm thi /api/submit-exam).',
      saveError: 'Chưa kết nối được máy chủ chấm thi.',
    };
  }

  const now = serverNow();
  const opensMs = tsMs(exam.opensAt);
  const closesMs = tsMs(exam.closesAt);
  if (opensMs && now < opensMs) {
    return { ok: false, error: 'Đề chưa mở.' };
  }
  // Cho nộp trễ tối đa bằng thời lượng đề (HS bắt đầu trước giờ đóng vẫn được nộp)
  const durationMs = (Number(exam.duration) || 0) * 60000;
  const isLateAllowed = !!attemptMeta.autoSubmitted || !!attemptMeta.isRetry;
  if (!isLateAllowed && closesMs && now > closesMs + Math.max(durationMs, 15 * 60000)) {
    return { ok: false, error: 'Đề đã đóng.' };
  }

  // Kiểm tra đã nộp chưa
  let oldSnap;
  try {
    const oldQ = query(
      collection(db, 'submissions'),
      where('examId', '==', examId),
      where('studentId', '==', student.id)
    );
    oldSnap = await getDocs(oldQ);
  } catch (e) {
    console.warn('[submitExam] Không check được submission cũ:', e.code, e.message);
    oldSnap = { empty: true, docs: [] };
  }

  // Thi lại: phải có permit/allowance hợp lệ (kiểm tra lại ở đây, không tin cờ từ client)
  let retryOk = false;
  let retryPermit = null;
  if (attemptMeta.isRetry && oldSnap.docs?.length > 0) {
    retryPermit = await checkRetryPermit({ examId, classId: exam.classId, studentId: student.id });
    retryOk = !!retryPermit.canRetry;
  }

  if (!exam.allowRetry && !retryOk && oldSnap.docs?.length > 0) {
    const prev = oldSnap.docs[0].data();
    return {
      ok: true,
      id: oldSnap.docs[0].id,
      score: prev.score,
      correct: prev.correctCount,
      total: prev.totalQuestions || exam.questions.length,
      totalPoints: prev.totalPoints || exam.totalPoints,
      detail: prev.detail || [],
      alreadySubmitted: true,
    };
  }

  // Chấm điểm
  const { detail, correctCount, score } = scoreExam(exam.questions, answers);

  const data = {
    examId,
    /* cần cho bảng xếp hạng theo lớp + rule đọc bài của bạn cùng lớp */
    classId: exam.classId || '',
    studentId: student.id,
    studentName: student.name || student.email || 'Học sinh',
    answers,
    detail,
    score,
    totalPoints: exam.totalPoints,
    correctCount,
    totalQuestions: exam.questions.length,
    timeSpent: timeSpent || 0,
    submittedAt: serverTimestamp(),
    graded: !detail.some((d) => d?.needsManualGrading),
    autoSubmitted: !!attemptMeta.autoSubmitted,
    violationCount: attemptMeta.violationCount || 0,
    cameraStatus: attemptMeta.cameraStatus || 'off',
    isRetry: !!attemptMeta.isRetry,
  };

  // ID cố định theo (đề, học sinh, lần làm) → bấm nộp 2 lần / 2 tab chỉ ghi ĐÚNG 1 bài
  let subId;
  let att = null;
  try {
    att = await Promise.race([
      getAttempt({ examId, studentId: student.id }),
      new Promise((r) => setTimeout(() => r(null), 1500)),
    ]).catch(() => null);

    data.violationCount = Math.max(attemptMeta.violationCount || 0, att?.violationCount || 0);
    subId = `${examId}_${student.id}_${att?.startedAt || serverNow()}`;
    const subDocRef = doc(db, 'submissions', subId);

    await setDoc(subDocRef, stripUndefined(data));
  } catch (e) {
    console.error('[submitExam] Ghi submission lỗi:', e.code, e.message);
    const errText = friendlyFirestoreError(e, 'lưu bài nộp');
    return {
      ok: false,
      id: null,
      score,
      correct: correctCount,
      total: exam.questions.length,
      totalPoints: exam.totalPoints,
      detail,
      error: errText,
      saveError: errText,
      data,
    };
  }

  // Thi lại bằng permit riêng → đánh dấu ĐÃ DÙNG để 1 lần duyệt chỉ thi lại 1 lần
  if (retryOk && retryPermit?.source === 'permit' && retryPermit.permit?.id) {
    markPermitUsed({ permitId: retryPermit.permit.id }).catch(() => {});
  }

  // Đánh dấu attempt đã nộp
  try {
    const attemptId = `${examId}_${student.id}`;
    const attemptRef = doc(db, 'exams', examId, 'attempts', attemptId);
    await Promise.race([
      updateDoc(attemptRef, {
        submittedAt: serverNow(),
        timeSpent: timeSpent || 0,
        autoSubmitted: !!attemptMeta.autoSubmitted,
        violationCount: data.violationCount,
        cameraStatus: attemptMeta.cameraStatus || 'off',
        submissionId: subId,
      }),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]).catch((err) => {
      console.warn('[submitExam] update attempt warning:', err?.message);
    });
  } catch (e) {
    if (e.code !== 'not-found') {
      console.warn('[submitExam] update attempt lỗi:', e.code, e.message);
    }
  }

  return {
    ok: true,
    id: subId,
    score,
    correct: correctCount,
    total: exam.questions.length,
    totalPoints: exam.totalPoints,
    detail,
  };
}

/**
 * Giáo viên chấm điểm thủ công các câu Tự luận (`essay`) trên bài nộp của học sinh.
 * Cập nhật `detail[i]`, tổng điểm `score`, số câu đúng `correctCount` trên Firestore.
 */
export async function gradeSubmissionEssays({ submission, exam, essayScores = {}, teacherNote = '' } = {}) {
  if (!submission?.id) throw new Error('Thiếu mã bài nộp cần chấm.');
  const questions = Array.isArray(exam?.questions) ? exam.questions : [];
  const origDetail = Array.isArray(submission.detail) ? submission.detail : [];
  const nextDetail = questions.map((q, idx) => {
    const cur = { ...(origDetail[idx] || { index: idx, type: qType(q), picked: submission.answers?.[idx] ?? '' }) };
    if (qType(q) === 'essay') {
      const maxPts = Number(q?.points) > 0 ? Number(q.points) : 1;
      const rawInput = essayScores[idx];
      if (rawInput !== undefined && rawInput !== '' && Number.isFinite(Number(rawInput))) {
        const clamped = Math.round(Math.max(0, Math.min(maxPts, Number(rawInput))) * 100) / 100;
        cur.earned = clamped;
        cur.isCorrect = clamped >= maxPts * 0.5 && clamped > 0;
        cur.needsManualGrading = false;
        cur.manualGraded = true;
      }
    }
    return cur;
  });
  origDetail.forEach((d, idx) => {
    if (idx >= nextDetail.length) nextDetail.push(d);
  });

  const nextScore = Math.round(nextDetail.reduce((sum, d) => sum + (Number(d?.earned) || 0), 0) * 100) / 100;
  const nextCorrectCount = nextDetail.filter((d) => d?.isCorrect).length;
  const hasPending = nextDetail.some((d) => d?.needsManualGrading);

  const patch = stripUndefined({
    detail: nextDetail,
    score: nextScore,
    correctCount: nextCorrectCount,
    graded: !hasPending,
    manualGraded: true,
    manualGradedAt: serverTimestamp(),
    ...(String(teacherNote || '').trim() ? { teacherComment: String(teacherNote).trim() } : {}),
  });

  await updateDoc(doc(db, 'submissions', submission.id), patch);
  return { ...submission, ...patch, manualGradedAt: Date.now() };
}

export async function getSubmissionsByExam(examId) {
  if (!examId) return [];
  try {
    const q = query(collection(db, 'submissions'), where('examId', '==', examId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('[getSubmissionsByExam] Lỗi:', e.code, e.message);
    throw new Error(friendlyFirestoreError(e, 'tải bài nộp'));
  }
}

export function listenSubmissionsByClass(classId, cb, onErr) {
  if (!classId) return () => {};
  const q = query(collection(db, 'submissions'), where('classId', '==', classId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cb(list);
    },
    (err) => {
      console.warn('[listenSubmissionsByClass] error:', err.message);
      onErr?.(err);
    }
  );
}

export function listenSubmissionsByExam(examId, cb, onErr) {
  if (!examId) return () => {};
  const q = query(collection(db, 'submissions'), where('examId', '==', examId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cb(list);
    },
    (err) => {
      console.warn('[listenSubmissionsByExam] error:', err.message);
      onErr?.(err);
    }
  );
}

export async function getSubmissionsByStudent(studentId) {
  if (!studentId) return [];
  try {
    const q = query(collection(db, 'submissions'), where('studentId', '==', studentId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('[getSubmissionsByStudent] Lỗi:', e.code, e.message);
    return [];
  }
}

export async function getSubmissionForStudent(arg1, arg2) {
  const examId = typeof arg1 === 'object' && arg1 !== null ? arg1.examId : arg1;
  const studentId = typeof arg1 === 'object' && arg1 !== null ? arg1.studentId : arg2;
  if (!examId || !studentId) return null;
  try {
    const q = query(
      collection(db, 'submissions'),
      where('examId', '==', examId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const ms = (x) => x?.submittedAt?.toMillis?.() ?? x?.submittedAt ?? 0;
    const list = snap.docs.map((x) => ({ id: x.id, ...x.data() })).sort((a, b) => ms(b) - ms(a));
    return list[0]; // bài nộp MỚI NHẤT
  } catch (e) {
    console.error('[getSubmissionForStudent] Lỗi:', e.code, e.message);
    return null;
  }
}

/* Lấy tất cả submissions của 1 HS cho 1 đề (để hiện lịch sử thi lại) */
export async function getAllSubmissionsForStudent(arg1, arg2) {
  const examId = typeof arg1 === 'object' && arg1 !== null ? arg1.examId : arg1;
  const studentId = typeof arg1 === 'object' && arg1 !== null ? arg1.studentId : arg2;
  if (!examId || !studentId) return [];
  try {
    const q = query(
      collection(db, 'submissions'),
      where('examId', '==', examId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn('[getAllSubmissionsForStudent]', e.message);
    return [];
  }
}

/* ============================================================
   TÍNH NĂNG A — DUYỆT THI LẠI
   ------------------------------------------------------------
   Data model:
     /examRetryPermits/{permitId}
       examId, classId, studentId, studentName,
       status: pending|approved|denied|used,
       reason, requestedAt, decidedAt, decidedBy, usedAt, note
     /studentRetryAllowance/{classId_studentId}
       classId, studentId, allowed, updatedAt, updatedBy
   ============================================================ */

/* ------ HS: gửi yêu cầu xin thi lại ------ */
export async function requestRetry({ examId, classId, teacherId, student, reason = '' }) {
  if (!examId || !student?.id) {
    return { ok: false, error: 'Thiếu thông tin.' };
  }
  try {
    // Kiểm tra xem đã có yêu cầu pending chưa
    /* ❗ Kiểm tra trùng lặp theo CẢ teacherId: yêu cầu cũ (lưu trước khi có teacherId,
       classId=null) sẽ không chặn việc gửi lại yêu cầu mới đã định tuyến đúng */
    const conds = [
      where('examId', '==', examId),
      where('studentId', '==', student.id),
      where('status', '==', 'pending'),
    ];
    if (teacherId) conds.push(where('teacherId', '==', teacherId));
    const snap = await getDocs(query(collection(db, 'examRetryPermits'), ...conds));
    if (!snap.empty) {
      return { ok: false, error: 'Bạn đã gửi yêu cầu rồi. Chờ giáo viên duyệt nhé.', duplicate: true };
    }

    const data = {
      examId,
      classId: classId || null,
      /* ❗ FIX: đề trong hệ chính (Supabase) KHÔNG có trường classId — trước đây
         classId luôn null → giáo viên chỉ lắng nghe theo classId nên KHÔNG BAO GIỜ
         thấy yêu cầu. Giờ lưu thêm teacherId (người tạo đề) để định tuyến đúng. */
      teacherId: teacherId || null,
      studentId: student.id,
      studentName: student.name || 'Học sinh',
      status: 'pending',
      reason: String(reason || '').slice(0, 300),
      requestedAt: serverTimestamp(),
      requestedAtMs: Date.now(),
      decidedAt: null,
      decidedBy: null,
      usedAt: null,
      note: '',
    };
    const newDocRef = doc(collection(db, 'examRetryPermits'));
    const permitData = { ok: true, id: newDocRef.id, ...data };
    await setDoc(newDocRef, stripUndefined(data));
    return permitData;
  } catch (e) {
    console.error('[requestRetry] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'gửi yêu cầu thi lại') };
  }
}

/* ------ GV: duyệt yêu cầu ------ */
export async function approveRetry({ permitId, teacherId, note = '' }) {
  if (!permitId) return { ok: false, error: 'Thiếu permitId' };
  try {
    await updateDoc(doc(db, 'examRetryPermits', permitId), {
      status: 'approved',
      decidedAt: serverTimestamp(),
      decidedAtMs: Date.now(),
      decidedBy: teacherId || null,
      note: String(note || '').slice(0, 200),
    });
    return { ok: true };
  } catch (e) {
    console.error('[approveRetry] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'duyệt thi lại') };
  }
}

/* ------ GV: từ chối yêu cầu ------ */
export async function denyRetry({ permitId, teacherId, note = '' }) {
  if (!permitId) return { ok: false, error: 'Thiếu permitId' };
  try {
    await updateDoc(doc(db, 'examRetryPermits', permitId), {
      status: 'denied',
      decidedAt: serverTimestamp(),
      decidedAtMs: Date.now(),
      decidedBy: teacherId || null,
      note: String(note || '').slice(0, 200),
    });
    return { ok: true };
  } catch (e) {
    console.error('[denyRetry] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'từ chối thi lại') };
  }
}

/* ------ GV: bật cho HS thi lại mọi đề của lớp ------ */
export async function setStudentRetryAllowance({ classId, studentId, allowed, teacherId }) {
  if (!classId || !studentId) return { ok: false, error: 'Thiếu thông tin.' };
  const id = `${classId}_${studentId}`;
  try {
    await setDoc(doc(db, 'studentRetryAllowance', id), {
      classId,
      studentId,
      allowed: !!allowed,
      updatedAt: serverTimestamp(),
      updatedAtMs: Date.now(),
      updatedBy: teacherId || null,
    }, { merge: true });
    return { ok: true, allowed: !!allowed };
  } catch (e) {
    console.error('[setStudentRetryAllowance] Lỗi:', e.code, e.message);
    return { ok: false, error: friendlyFirestoreError(e, 'bật quyền thi lại') };
  }
}

/* ------ HS: kiểm tra permit trước khi vào thi ------ */
export async function checkRetryPermit({ examId, classId, studentId }) {
  if (!examId || !studentId) return { canRetry: false, source: 'none' };
  try {
    // 1. Check permit riêng cho đề này
    const q = query(
      collection(db, 'examRetryPermits'),
      where('examId', '==', examId),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    const approved = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status === 'approved');

    if (approved.length > 0) {
      return { canRetry: true, source: 'permit', permit: approved[0] };
    }

    // 2. Check allowance của lớp
    if (classId) {
      const allowId = `${classId}_${studentId}`;
      const allowSnap = await getDoc(doc(db, 'studentRetryAllowance', allowId));
      if (allowSnap.exists() && allowSnap.data()?.allowed === true) {
        return { canRetry: true, source: 'allowance', allowanceId: allowId };
      }
    }

    return { canRetry: false, source: 'none' };
  } catch (e) {
    console.warn('[checkRetryPermit] Lỗi:', e.code, e.message);
    return { canRetry: false, source: 'error', error: e.message };
  }
}

/* ------ HS: đánh dấu permit đã dùng ------ */
export async function markPermitUsed({ permitId, teacherId }) {
  if (!permitId) return { ok: false };
  try {
    await Promise.race([
      updateDoc(doc(db, 'examRetryPermits', permitId), {
        status: 'used',
        usedAt: serverTimestamp(),
        usedAtMs: Date.now(),
      }),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]).catch(() => {});
    return { ok: true };
  } catch (e) {
    console.warn('[markPermitUsed] Lỗi:', e.message);
    return { ok: false };
  }
}

/* ------ GV: lấy quyền thi lại theo lớp → { [studentId]: true } ------ */
export async function getClassAllowances(classId) {
  if (!classId) return {};
  try {
    const snap = await getDocs(query(collection(db, 'studentRetryAllowance'), where('classId', '==', classId)));
    const map = {};
    snap.docs.forEach((d) => { const x = d.data(); if (x.allowed === true) map[x.studentId] = true; });
    return map;
  } catch (e) {
    console.warn('[getClassAllowances]', e.message);
    return {};
  }
}

/* ------ GV: lấy danh sách yêu cầu ------ */
export async function getRetryRequests({ examId = null, classId = null, status = null } = {}) {
  if (!examId && !classId) return [];
  try {
    const constraints = [];
    if (examId) constraints.push(where('examId', '==', examId));
    if (classId) constraints.push(where('classId', '==', classId));
    if (status) constraints.push(where('status', '==', status));
    constraints.push(limit(200));

    const q = query(collection(db, 'examRetryPermits'), ...constraints);
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.requestedAtMs || 0) - (a.requestedAtMs || 0));
  } catch (e) {
    console.error('[getRetryRequests] Lỗi:', e.code, e.message);
    return [];
  }
}

/* ------ GV: lắng nghe yêu cầu thi lại của CÁC LỚP CỦA MÌNH ------
   Mỗi lớp 1 listener chỉ với where('classId','==',id): không cần composite index,
   và khớp các Firestore Rules giới hạn theo lớp. Sắp xếp phía client. */
export function listenRetryRequestsByClasses(classIds, cb, onError) {
  const ids = [...new Set((classIds || []).filter(Boolean))];
  if (ids.length === 0) { cb([]); return () => {}; }
  const bucket = new Map();
  const emit = () => cb(
    [...bucket.values()].flat().sort((a, b) => (b.requestedAtMs || 0) - (a.requestedAtMs || 0))
  );
  const unsubs = ids.map((id) => onSnapshot(
    query(collection(db, 'examRetryPermits'), where('classId', '==', id)),
    (snap) => {
      bucket.set(id, snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      emit();
    },
    (err) => {
      console.warn('[listenRetryRequestsByClasses] Lỗi:', err.code, err.message);
      onError?.(err);
    }
  ));
  return () => unsubs.forEach((u) => u && u());
}

/* GV: lắng nghe yêu cầu theo NGƯỜI TẠO ĐỀ — bắt cả yêu cầu từ đề không gắn lớp
   (đề Supabase không có classId nên trước đây những yêu cầu này biến mất). */
export function listenRetryRequestsByTeacher(teacherId, cb, onError) {
  if (!teacherId) { cb([]); return () => {}; }
  return onSnapshot(
    query(collection(db, 'examRetryPermits'), where('teacherId', '==', teacherId)),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.warn('[listenRetryRequestsByTeacher] Lỗi:', err.code, err.message);
      onError?.(err);
    }
  );
}

/* ------ GV: lắng nghe realtime ------ */
export function listenRetryRequests(cb, { classId = null, examId = null, status = null } = {}) {
  if (!classId && !examId) { cb([]); return () => {}; }
  const constraints = [];
  if (classId) constraints.push(where('classId', '==', classId));
  if (examId) constraints.push(where('examId', '==', examId));
  if (status) constraints.push(where('status', '==', status));
  constraints.push(limit(200));

  const q = query(collection(db, 'examRetryPermits'), ...constraints);
  return onSnapshot(q, (snap) => {
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.requestedAtMs || 0) - (a.requestedAtMs || 0));
    cb(list);
  }, (err) => {
    console.warn('[listenRetryRequests] Lỗi:', err.code, err.message);
  });
}

/* ============ REALTIME ============ */
export function listenExamsByClass(classId, cb) {
  if (!classId) return () => {};
  const q = query(collection(db, 'exams'), where('classId', '==', classId));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (err) => {
    console.warn('[listenExamsByClass] Lỗi:', err.code, err.message);
  });
}

/** Lắng nghe toàn bộ đề thi do giáo viên tạo theo thời gian thực (Realtime cho TeacherDashboard) */
export function listenExamsByTeacher(teacherId, cb) {
  if (!teacherId) return () => {};
  const q = query(collection(db, 'exams'), where('teacherId', '==', teacherId));
  let seq = 0;
  return onSnapshot(q, async (snap) => {
    const ticket = ++seq;
    const rawList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    rawList.sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0));
    const hydrated = await Promise.all(rawList.map((ex) => hydrateExamAnswerKey(ex)));
    if (ticket !== seq) return;
    cb(hydrated);
  }, (err) => {
    console.warn('[listenExamsByTeacher] Lỗi:', err.code, err.message);
  });
}

/** Lắng nghe danh sách lớp học do giáo viên phụ trách theo thời gian thực (Realtime cho TeacherDashboard) */
export function listenClassesByTeacher(teacherId, cb) {
  if (!teacherId) return () => {};
  const q = query(collection(db, 'classes'), where('teacherId', '==', teacherId));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0));
    cb(list);
  }, (err) => {
    console.warn('[listenClassesByTeacher] Lỗi:', err.code, err.message);
  });
}

export function listenSubmissions(examId, cb) {
  if (!examId) return () => {};
  const q = query(collection(db, 'submissions'), where('examId', '==', examId));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (err) => {
    console.warn('[listenSubmissions] Lỗi:', err.code, err.message);
  });
}

export function listenAttempts(examId, cb) {
  if (!examId) return () => {};
  return onSnapshot(collection(db, 'exams', examId, 'attempts'), (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (err) => {
    console.warn('[listenAttempts] Lỗi:', err.code, err.message);
  });
}

/* ============================================================
   QUẢN LÝ ĐỀ (v5): sửa / nhân bản / đóng-mở / gia hạn / chấm lại
   ============================================================ */
const sumPoints = (qs = []) => Math.round(qs.reduce((t, q) => t + (Number(q.points) || 1), 0) * 100) / 100;

/** Sửa thông tin đề. Nếu đổi `questions` thì tự tính lại tổng điểm và tách đáp án bí mật. */
export async function updateExam(examId, patch = {}) {
  if (!examId) throw new Error('Thiếu mã đề');
  const allowed = ['title', 'description', 'duration', 'questions', 'showAnswerAfter',
    'allowRetry', 'shuffle', 'opensAt', 'closesAt', 'proctor', 'active', 'visibility', 'lockUntilStart'];
  const data = {};
  allowed.forEach((k) => { if (k in patch) data[k] = patch[k]; });
  let privateQuestionsKey = null;
  if (Array.isArray(data.questions)) {
    const rawQuestions = data.questions;
    data.totalPoints = sumPoints(rawQuestions);
    privateQuestionsKey = extractAnswerKey(rawQuestions);
    data.questions = stripAnswerKeys(rawQuestions);
    data.secureAnswerKey = true;
  }
  if ('duration' in data) data.duration = Number(data.duration) || 15;
  data.updatedAt = serverTimestamp();
  try {
    await updateDoc(doc(db, 'exams', examId), stripUndefined(data));
    if (privateQuestionsKey) {
      await setDoc(
        doc(db, 'exams', examId, 'private', 'answerKey'),
        stripUndefined({
          questionsKey: privateQuestionsKey,
          updatedAt: serverTimestamp(),
        }),
      );
    }
    return { ok: true };
  } catch (e) {
    throw new Error(friendlyFirestoreError(e, 'sửa đề'));
  }
}

/**
 * Công khai / riêng tư một đề.
 * 'private'  → chỉ thành viên lớp (và giáo viên) vào được bằng link.
 * 'public'   → ai có link cũng làm được (đề ôn tập, đề thi thử).
 * Rules kiểm tra lại giá trị này khi đọc đề và khi nộp bài.
 */
/**
 * Khoá bài: bật → học sinh chỉ vào được khi giáo viên ĐÃ bấm "Bắt đầu thi"
 * (có phòng thi trực tiếp đang mở). Chưa mở phòng thì học sinh vào chế độ
 * LUYỆN TẬP: chấm tại chỗ, không ghi bài nộp, không tính vi phạm.
 */
export async function setExamLock(examId, locked) {
  if (!examId) throw new Error('Thiếu mã đề');
  const lockUntilStart = !!locked;
  try {
    await updateDoc(doc(db, 'exams', examId), { lockUntilStart });
    return { ok: true, lockUntilStart };
  } catch (e) {
    throw new Error(friendlyFirestoreError(e, 'đổi chế độ khoá bài'));
  }
}

export async function setExamVisibility(examId, visibility) {
  if (!examId) throw new Error('Thiếu mã đề');
  const v = visibility === 'public' ? 'public' : 'private';
  try {
    await updateDoc(doc(db, 'exams', examId), {
      visibility: v,
      visibilityUpdatedAt: serverTimestamp(),
    });
    return { ok: true, visibility: v };
  } catch (e) {
    throw new Error(friendlyFirestoreError(e, 'đổi chế độ công khai'));
  }
}

/** Nhân bản đề (sang lớp khác nếu truyền classId). Token mới, không chép bài nộp. */
export async function duplicateExam(examId, { classId = null, titleSuffix = ' (bản sao)' } = {}) {
  const rawSrc = await getExamById(examId);
  if (!rawSrc) throw new Error('Đề gốc không tồn tại');
  const src = await hydrateExamAnswerKey(rawSrc);
  return createExam({
    teacherId: src.teacherId,
    teacherName: src.teacherName,
    classId: classId || src.classId,
    title: `${src.title}${titleSuffix}`,
    description: src.description,
    duration: src.duration,
    questions: src.questions,
    showAnswerAfter: src.showAnswerAfter,
    allowRetry: src.allowRetry,
    shuffle: src.shuffle,
    opensAt: null,
    closesAt: null,
    proctor: src.proctor,
    subject: src.subject || '',
    grade: src.grade || 0,
    gradeType: src.gradeType || '',
  });
}

/** Đóng đề ngay (học sinh không vào được nữa) hoặc mở lại. */
export const setExamActive = (examId, active) => updateExam(examId, { active: !!active });

/** Gia hạn: dời giờ đóng thêm `minutes` phút (tính từ giờ đóng cũ, hoặc từ bây giờ nếu đã quá hạn). */
export async function extendExam(examId, minutes = 15) {
  const exam = await getExamById(examId);
  if (!exam) throw new Error('Đề không tồn tại');
  const prevCloseMs = tsMs(exam.closesAt);
  const base = Math.max(Date.now(), prevCloseMs || 0);
  const closesAt = new Date(base + Number(minutes) * 60000).toISOString();
  await updateExam(examId, { closesAt, active: true });
  return { ok: true, closesAt };
}

/** Điểm một bài theo đáp án hiện tại của đề. */
export function gradeAnswers(questions, answers = {}) {
  return scoreExam(questions, answers);
}

/**
 * CHẤM LẠI khi giáo viên đổi đáp án đúng (hỗ trợ cả 3 phần: Trắc nghiệm, Đúng/Sai, Trả lời ngắn).
 * changes: { [chỉ số câu]: chỉ số đáp án đúng mới | { statements } | { answer, accepted } }
 * Trả về { ok, changed, total, avg }
 */
export async function regradeExam(examId, changes = {}) {
  const rawExam = await getExamById(examId);
  if (!rawExam) throw new Error('Đề không tồn tại');
  const exam = await hydrateExamAnswerKey(rawExam);

  const questions = (exam.questions || []).map((q, i) => {
    const c = changes[i];
    if (c == null) return q;
    if (typeof c === 'object' && !Array.isArray(c)) {
      const next = { ...q, ...c };
      if (Array.isArray(c.statements)) {
        next.statements = c.statements.map((s) => ({
          ...s,
          answer: Boolean(s.answer ?? s.correct),
          correct: Boolean(s.answer ?? s.correct),
        }));
      }
      return next;
    }
    return { ...q, correct: Number(c) };
  });
  const totalPoints = sumPoints(questions);

  const subs = await getSubmissionsByExam(examId);
  let changed = 0;
  let sum = 0;

  // Tính kết quả chấm lại trong bộ nhớ trước (bảo toàn điểm Tự luận giáo viên đã chấm tay)
  const regradedRows = subs.map((sub) => {
    const g = gradeAnswers(questions, sub.answers || {});
    const prevDetail = Array.isArray(sub.detail) ? sub.detail : [];
    const mergedDetail = g.detail.map((item, idx) => {
      const prev = prevDetail[idx];
      if (qType(questions[idx]) === 'essay' && prev?.manualGraded === true) {
        const maxPts = Number(item?.maxPoints ?? questions[idx]?.points) || 1;
        const clampedEarned = Math.max(0, Math.min(maxPts, Number(prev.earned) || 0));
        return {
          ...item,
          earned: Math.round(clampedEarned * 100) / 100,
          maxPoints: maxPts,
          correct: maxPts > 0 && clampedEarned >= maxPts,
          needsManualGrading: false,
          manualGraded: true,
          ...(prev.comment !== undefined ? { comment: prev.comment } : {}),
          ...(prev.gradedBy !== undefined ? { gradedBy: prev.gradedBy } : {}),
          ...(prev.gradedAt !== undefined ? { gradedAt: prev.gradedAt } : {}),
        };
      }
      return item;
    });
    const finalScore = Math.round(mergedDetail.reduce((acc, d) => acc + (Number(d?.earned) || 0), 0) * 100) / 100;
    const finalCorrect = mergedDetail.filter((d) => d?.correct).length;
    const isGraded = !mergedDetail.some((d) => d?.needsManualGrading);
    sum += finalScore;
    if (finalScore !== sub.score || finalCorrect !== sub.correctCount) changed += 1;
    return {
      sub,
      detail: mergedDetail,
      score: finalScore,
      correctCount: finalCorrect,
      graded: isGraded,
    };
  });

  // Cập nhật đề và đáp án bí mật TRƯỚC khi ghi batch bài nộp để lỗi quyền (non-author) không làm lệch dữ liệu
  await updateDoc(doc(db, 'exams', examId), stripUndefined({
    questions: stripAnswerKeys(questions),
    secureAnswerKey: true,
    totalPoints,
    regradedAt: serverTimestamp(),
    stats: { submitted: subs.length, avg: subs.length ? +(sum / subs.length).toFixed(2) : 0 },
  }));
  await setDoc(
    doc(db, 'exams', examId, 'private', 'answerKey'),
    stripUndefined({
      questionsKey: extractAnswerKey(questions),
      updatedAt: serverTimestamp(),
    }),
  );

  // Firestore giới hạn 500 thao tác / batch
  for (let i = 0; i < regradedRows.length; i += 400) {
    const batch = writeBatch(db);
    regradedRows.slice(i, i + 400).forEach((row) => {
      batch.update(doc(db, 'submissions', row.sub.id), stripUndefined({
        detail: row.detail,
        score: row.score,
        correctCount: row.correctCount,
        graded: row.graded,
        totalPoints,
        regradedAt: serverTimestamp(),
      }));
    });
    // eslint-disable-next-line no-await-in-loop
    await batch.commit();
  }

  return { ok: true, changed, total: subs.length, avg: subs.length ? sum / subs.length : 0 };
}

/* ============================================================
   THỐNG KÊ & PHÂN TÍCH ĐÁP ÁN NHIỄU (tính từ submissions đã tải, chuẩn 3 phần)
   ============================================================ */
export function analyzeSubmissions(exam, subs = []) {
  const n = subs.length;
  const examTotalPts = Number(exam?.totalPoints) || sumPoints(exam?.questions || []) || 10;
  const scores10 = subs.map((s) => {
    const raw = Number(s?.score) || 0;
    const max = Number(s?.totalPoints) || examTotalPts || 10;
    return max > 0 ? Math.round(((raw / max) * 10) * 100) / 100 : raw;
  });

  const questions = (exam?.questions || []).map((q, qi) => {
    const type = qType(q);
    const isMC = type === 'single_choice';
    const isTF = type === 'true_false';
    const isSA = type === 'short_answer';
    const counts = new Array(isMC ? (q.options || []).length : 0).fill(0);
    const stmtCorrectCounts = isTF ? new Array((q.statements || []).length).fill(0) : [];
    const wrongShortMap = new Map();
    let skipped = 0;
    let earnedRatioSum = 0;
    let fullCorrectCount = 0;

    subs.forEach((s) => {
      const rawAns = s.answers?.[qi] !== undefined ? s.answers[qi] : s.detail?.[qi]?.picked;
      const answered = isAnswered(q, rawAns);
      if (!answered) {
        skipped += 1;
        return;
      }
      const res = scoreQuestion(q, rawAns);
      const ratio = res.max > 0 ? (res.earned / res.max) : (res.isCorrect ? 1 : 0);
      earnedRatioSum += ratio;
      if (res.isCorrect) fullCorrectCount += 1;

      if (isMC) {
        const p = typeof rawAns === 'number' ? rawAns : res.picked;
        if (typeof p === 'number' && p >= 0 && p < counts.length) counts[p] += 1;
      } else if (isTF) {
        const stmts = q.statements || [];
        const pickedArr = Array.isArray(res.picked) ? res.picked : [];
        stmts.forEach((stmt, si) => {
          const target = Boolean(stmt.answer ?? stmt.correct);
          if (pickedArr[si] === target) stmtCorrectCounts[si] += 1;
        });
      } else if (isSA && !res.isCorrect) {
        const txt = String(rawAns ?? '').trim();
        if (txt) wrongShortMap.set(txt, (wrongShortMap.get(txt) || 0) + 1);
      }
    });

    const correctRate = n
      ? (isMC ? (counts[q.correct] || 0) / n : earnedRatioSum / n)
      : 0;
    const fullCorrectRate = n ? fullCorrectCount / n : 0;

    const topWrong = isMC
      ? counts
          .map((c, oi) => ({ oi, c }))
          .filter((x) => x.oi !== q.correct)
          .sort((a, b) => b.c - a.c)[0]
      : null;

    let topWrongShort = null;
    if (isSA && wrongShortMap.size > 0) {
      const sorted = [...wrongShortMap.entries()].sort((a, b) => b[1] - a[1]);
      topWrongShort = { text: sorted[0][0], c: sorted[0][1] };
    }

    const statementRates = isTF
      ? stmtCorrectCounts.map((c) => (n ? c / n : 0))
      : [];

    return {
      index: qi,
      type,
      counts,
      skipped,
      correctRate,
      fullCorrectRate,
      statementRates,
      difficulty: correctRate >= 0.8 ? 'dễ' : correctRate >= 0.5 ? 'vừa' : 'khó',
      topDistractor: topWrong && topWrong.c > 0 ? topWrong : null,
      topWrongShort,
      suspicious: n >= 3 && correctRate < 0.2 && skipped < n * 0.8,
    };
  });

  return {
    submitted: n,
    avg: n ? Math.round((scores10.reduce((a, b) => a + b, 0) / n) * 100) / 100 : 0,
    max: n ? Math.max(...scores10) : 0,
    min: n ? Math.min(...scores10) : 0,
    questions,
  };
}

/* ============================================================
   LỊCH SỬ & THÔNG BÁO THI LẠI cho học sinh
   ============================================================ */
export function listenMyRetryRequests(studentId, cb, onError) {
  if (!studentId) return () => {};
  const q = query(collection(db, 'examRetryPermits'), where('studentId', '==', studentId));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (e) => { console.warn('[listenMyRetryRequests]', e.code, e.message); onError?.(e); }
  );
}

/* ============================================================
   TOP CHUỖI LỚP HỌC (cho ChatWidget & BXH)
   ============================================================ */
export async function getTopStreakClasses(limitCount = 3) {
  try {
    const q = query(collection(db, 'classes'), limit(20));
    const snap = await getDocs(q);
    if (snap.empty) return [];
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((c) => (c.streak?.count || 0) > 0);
    list.sort((a, b) => (b.streak?.count || 0) - (a.streak?.count || 0));
    return list.slice(0, limitCount);
  } catch (e) {
    console.warn('[getTopStreakClasses]', e);
    return [];
  }
}