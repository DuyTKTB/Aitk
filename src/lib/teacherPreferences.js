/* ============================================================
   teacherPreferences.js — Nguồn sự thật duy nhất cho:
     • Môn dạy mặc định (mainSubject) + Môn phụ (subSubjects)
     • Vai trò giảng dạy (teachingRole: 'both' | 'subject' | 'homeroom')
     • Phân tách chuẩn lớp Chủ nhiệm (GVCN) vs lớp Bộ môn (GVBM)
     • Đồng bộ 2 chiều localStorage ↔ Firestore (users/{uid})
       + bắn sự kiện CustomEvent để toàn bộ Dashboard tự cập nhật.
   ============================================================ */

import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { normalizeSubjectOption } from './classRosterParser.js';

export const TEACHER_PREFS_EVENT = 'elec-teacher-prefs-changed';
export const HOMEROOM_MULTI_SUBJECT = 'Đa môn (Chủ nhiệm)';

export const TEACHING_ROLES = [
  {
    key: 'both',
    label: 'Vừa Chủ nhiệm (GVCN) vừa dạy Bộ môn',
    shortLabel: 'GVCN & Bộ môn',
    badge: 'GVCN + GVBM',
    desc: 'Quản lý 1 lớp chủ nhiệm (Sổ GVCN, mời GVBM) đồng thời dạy chuyên môn nhiều lớp, nhiều khối.',
  },
  {
    key: 'subject',
    label: 'Chỉ dạy Bộ môn (GVBM)',
    shortLabel: 'GV Bộ môn',
    badge: 'GVBM',
    desc: 'Ưu tiên không gian Lớp dạy bộ môn, nhận lớp qua Key từ GVCN hoặc tự tạo nhóm bộ môn.',
  },
  {
    key: 'homeroom',
    label: 'Quản lý Chủ nhiệm (GVCN)',
    shortLabel: 'GV Chủ nhiệm',
    badge: 'GVCN',
    desc: 'Tập trung quản lý lớp chủ nhiệm, Sổ GVCN (điểm danh, nề nếp, quỹ lớp, TT22) và điều phối GVBM.',
  },
];

export function profileStorageKeyOf(uid) {
  return `cs-teacher-profile-v1:${uid || 'guest'}`;
}

export function examPrefsStorageKeyOf(uid) {
  return `cs-teacher-exam-prefs-v1:${uid || 'guest'}`;
}

export function normalizeTeachingRole(val) {
  if (val === 'subject' || val === 'homeroom' || val === 'both') return val;
  return 'both';
}

export function getTeachingRoleMeta(role) {
  const key = normalizeTeachingRole(role);
  return TEACHING_ROLES.find((r) => r.key === key) || TEACHING_ROLES[0];
}

export function isHomeroomClass(cls) {
  return Boolean(cls && !cls._linked && cls.classRole !== 'subject');
}

export function isSubjectClass(cls) {
  return Boolean(cls && (cls._linked || cls.classRole === 'subject'));
}

/**
 * Tách rạch ròi 2 danh sách lớp của giáo viên để mọi bộ đếm & tab nhất quán 100%:
 *   - homeroomClasses: lớp GV tự tạo với vai trò Chủ nhiệm (classRole !== 'subject')
 *   - selfSubjectClasses: lớp GV tự tạo với vai trò Dạy bộ môn (classRole === 'subject')
 *   - linkedSubjectClasses: lớp GV nhận dạy bộ môn qua Key GV-XXXXXX từ GVCN khác
 *   - subjectClasses: tổng hợp tất cả lớp Dạy bộ môn (linked + selfSubject, không trùng id)
 *   - allClasses: tất cả lớp (homeroom + subject, không trùng id)
 */
export function splitTeacherClasses(ownedClasses = [], linkedClasses = []) {
  const owned = Array.isArray(ownedClasses) ? ownedClasses.filter(Boolean) : [];
  const linked = Array.isArray(linkedClasses) ? linkedClasses.filter(Boolean) : [];

  const homeroomClasses = owned.filter((c) => c.classRole !== 'subject');
  const selfSubjectClasses = owned.filter((c) => c.classRole === 'subject');

  const subjMap = new Map();
  linked.forEach((c) => {
    if (c?.id) subjMap.set(c.id, c);
  });
  selfSubjectClasses.forEach((c) => {
    if (c?.id && !subjMap.has(c.id)) subjMap.set(c.id, c);
  });
  const subjectClasses = [...subjMap.values()];

  const allMap = new Map();
  homeroomClasses.forEach((c) => {
    if (c?.id) allMap.set(c.id, c);
  });
  subjectClasses.forEach((c) => {
    if (c?.id && !allMap.has(c.id)) allMap.set(c.id, c);
  });

  return {
    homeroomClasses,
    selfSubjectClasses,
    linkedSubjectClasses: linked,
    subjectClasses,
    allClasses: [...allMap.values()],
  };
}

export function isConcreteSubject(subj) {
  const s = String(subj || '').trim();
  if (!s) return false;
  const low = s.toLowerCase();
  return low !== 'đa môn' && low !== 'đa môn (chủ nhiệm)' && low !== 'chuyên môn';
}

export function readTeacherProfileLocal(uid) {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(profileStorageKeyOf(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Suy luận môn dạy chính của giáo viên theo thứ tự ưu tiên rõ ràng,
 * KHÔNG ép cứng về 'Hóa học' khi giáo viên đã chọn hoặc đang có môn khác.
 */
export function resolveTeacherPrimarySubject({
  profile = null,
  classes = [],
  linkedClasses = [],
  availableSubjects = [],
  fallback = '',
} = {}) {
  if (isConcreteSubject(profile?.mainSubject)) {
    return normalizeSubjectOption(profile.mainSubject, profile.mainSubject);
  }
  const fromLinked = (linkedClasses || []).find((c) => isConcreteSubject(c?.subject || c?._mySubject));
  if (fromLinked) {
    const raw = fromLinked._mySubject || fromLinked.subject;
    return normalizeSubjectOption(raw, raw);
  }
  const fromSelfSubject = (classes || []).find((c) => c?.classRole === 'subject' && isConcreteSubject(c?.subject));
  if (fromSelfSubject) {
    return normalizeSubjectOption(fromSelfSubject.subject, fromSelfSubject.subject);
  }
  const fromOwned = (classes || []).find((c) => isConcreteSubject(c?.subject));
  if (fromOwned) {
    return normalizeSubjectOption(fromOwned.subject, fromOwned.subject);
  }
  const fromAvailable = (availableSubjects || []).find(isConcreteSubject);
  if (fromAvailable) {
    return normalizeSubjectOption(fromAvailable, fromAvailable);
  }
  return fallback;
}

/**
 * Xác định có nên mở hộp thoại thiết lập nhanh (môn dạy + vai trò) cho giáo viên hay không.
 * Chỉ mở tự động khi giáo viên chưa từng hoàn tất setup và chưa bấm "Để sau".
 */
export function needsTeacherQuickSetup(profile) {
  if (!profile || typeof profile !== 'object') return true;
  if (profile.setupCompleted) return false;
  if (profile.setupDismissedAt) return false;
  if (isConcreteSubject(profile.mainSubject) && profile.teachingRole) return false;
  return true;
}

export function dispatchTeacherPrefsChange(uid, profile) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(TEACHER_PREFS_EVENT, {
      detail: { uid: uid || 'guest', profile },
    }));
  } catch { /* ignore */ }
}

/**
 * Tải hồ sơ giáo viên từ Firestore (users/{uid}.teacherProfile) và đồng bộ xuống localStorage.
 */
export async function loadTeacherPreferencesFromCloud(uid) {
  const local = readTeacherProfileLocal(uid);
  if (!uid || uid === 'guest') return local;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return local;
    const remote = snap.data()?.teacherProfile;
    if (remote && typeof remote === 'object') {
      const merged = { ...(local || {}), ...remote };
      try {
        localStorage.setItem(profileStorageKeyOf(uid), JSON.stringify(merged));
      } catch { /* ignore */ }
      dispatchTeacherPrefsChange(uid, merged);
      return merged;
    }
    return local;
  } catch (err) {
    console.warn('[teacherPreferences] Không tải được hồ sơ GV từ cloud:', err?.code || err?.message);
    return local;
  }
}

/**
 * Lưu cài đặt môn mặc định + vai trò giáo viên đồng bộ toàn hệ thống
 * (localStorage + AutoExamStudio lastSubject + examPrefs + Firestore users/{uid}).
 */
export async function saveTeacherPreferences(uid, patch = {}, { user = null, syncExamPrefs = true } = {}) {
  const key = profileStorageKeyOf(uid);
  const prev = readTeacherProfileLocal(uid) || {};
  const next = {
    ...prev,
    ...patch,
    updatedAt: Date.now(),
  };

  if (patch.mainSubject !== undefined) {
    const cleanSubj = String(patch.mainSubject || '').trim();
    next.mainSubject = cleanSubj ? normalizeSubjectOption(cleanSubj, cleanSubj) : '';
  }
  if (patch.teachingRole !== undefined) {
    next.teachingRole = normalizeTeachingRole(patch.teachingRole);
  }
  if (patch.setupCompleted !== undefined) {
    next.setupCompleted = Boolean(patch.setupCompleted);
  } else if (patch.mainSubject !== undefined || patch.teachingRole !== undefined) {
    next.setupCompleted = true;
  }

  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch { /* ignore */ }

  let updatedExamPrefs = null;
  if (syncExamPrefs && isConcreteSubject(next.mainSubject)) {
    try {
      const examKey = examPrefsStorageKeyOf(uid);
      const rawPrefs = localStorage.getItem(examKey);
      const prevPrefs = rawPrefs ? JSON.parse(rawPrefs) : {};
      updatedExamPrefs = {
        ...(prevPrefs && typeof prevPrefs === 'object' ? prevPrefs : {}),
        defaultSubject: next.mainSubject,
      };
      localStorage.setItem(examKey, JSON.stringify(updatedExamPrefs));
      localStorage.setItem(`aes_last_subject:${uid || 'guest'}`, next.mainSubject);
    } catch { /* ignore */ }
  }

  dispatchTeacherPrefsChange(uid, next);

  if (uid && uid !== 'guest') {
    try {
      const uRef = doc(db, 'users', uid);
      const snap = await getDoc(uRef);
      const remotePayload = {
        teacherProfile: next,
        ...(updatedExamPrefs ? { teacherExamPrefs: updatedExamPrefs } : {}),
        updatedAt: Date.now(),
      };
      if (snap.exists()) {
        await updateDoc(uRef, remotePayload);
      } else {
        await setDoc(uRef, {
          role: 'teacher',
          email: String(user?.email || ''),
          displayName: String(user?.displayName || next.displayName || 'Giáo viên'),
          ...remotePayload,
          createdAt: Date.now(),
        });
      }
    } catch (err) {
      console.warn('[teacherPreferences] Không đồng bộ được lên Firestore:', err?.code || err?.message);
    }
  }

  return next;
}

export async function dismissTeacherQuickSetup(uid, { user = null } = {}) {
  return saveTeacherPreferences(
    uid,
    { setupDismissedAt: Date.now() },
    { user, syncExamPrefs: false }
  );
}
