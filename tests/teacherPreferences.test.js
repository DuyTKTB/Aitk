import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/lib/firebase.js', () => ({
  db: {},
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, col, id) => ({ col, id })),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  setDoc: vi.fn(async () => {}),
  updateDoc: vi.fn(async () => {}),
}));

import {
  HOMEROOM_MULTI_SUBJECT,
  splitTeacherClasses,
  resolveTeacherPrimarySubject,
  needsTeacherQuickSetup,
  normalizeTeachingRole,
  getTeachingRoleMeta,
  saveTeacherPreferences,
  readTeacherProfileLocal,
} from '../src/lib/teacherPreferences.js';

describe('teacherPreferences — Tách bạch GVCN vs GVBM & Môn mặc định', () => {
  beforeEach(() => {
    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    };
  });

  it('splitTeacherClasses tách đúng lớp Chủ nhiệm vs lớp Bộ môn (tự tạo + liên kết)', () => {
    const owned = [
      { id: 'c1', name: '11A1', classRole: 'homeroom', subject: HOMEROOM_MULTI_SUBJECT },
      { id: 'c2', name: '10A2', subject: 'Toán học' }, // lớp cũ chưa có classRole → chủ nhiệm
      { id: 'c3', name: '12A3 - Lý', classRole: 'subject', subject: 'Vật lý' },
    ];
    const linked = [
      { id: 'c4', name: '12A5', _linked: true, subject: 'Vật lý' },
      { id: 'c3', name: '12A3 - Lý', _linked: true, subject: 'Vật lý' }, // trùng id
    ];

    const res = splitTeacherClasses(owned, linked);
    expect(res.homeroomClasses.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(res.selfSubjectClasses.map((c) => c.id)).toEqual(['c3']);
    expect(res.subjectClasses.map((c) => c.id)).toEqual(['c4', 'c3']);
    expect(res.allClasses.map((c) => c.id)).toEqual(['c1', 'c2', 'c4', 'c3']);
  });

  it('resolveTeacherPrimarySubject không ép cứng Hóa học và bỏ qua nhãn Đa môn', () => {
    expect(resolveTeacherPrimarySubject({
      profile: { mainSubject: '' },
      classes: [{ id: 'c1', classRole: 'homeroom', subject: HOMEROOM_MULTI_SUBJECT }],
      linkedClasses: [],
    })).toBe('');

    expect(resolveTeacherPrimarySubject({
      profile: { mainSubject: 'Ngữ văn' },
      classes: [{ id: 'c1', subject: 'Hóa học' }],
    })).toBe('Ngữ văn');

    expect(resolveTeacherPrimarySubject({
      profile: {},
      classes: [{ id: 'c1', classRole: 'homeroom', subject: HOMEROOM_MULTI_SUBJECT }],
      linkedClasses: [{ id: 'c2', _mySubject: 'Tiếng Anh' }],
    })).toBe('Tiếng Anh');
  });

  it('needsTeacherQuickSetup chỉ mở với giáo viên chưa thiết lập và chưa bấm Để sau', () => {
    expect(needsTeacherQuickSetup(null)).toBe(true);
    expect(needsTeacherQuickSetup({})).toBe(true);
    expect(needsTeacherQuickSetup({ setupCompleted: true })).toBe(false);
    expect(needsTeacherQuickSetup({ setupDismissedAt: Date.now() })).toBe(false);
    expect(needsTeacherQuickSetup({ mainSubject: 'Toán học', teachingRole: 'subject' })).toBe(false);
  });

  it('saveTeacherPreferences đồng bộ môn mặc định sang profile, examPrefs và AutoExamStudio', async () => {
    const saved = await saveTeacherPreferences('gv_42', {
      mainSubject: 'Vật lý',
      teachingRole: 'subject',
    }, { user: { email: 'gv42@school.edu.vn' } });

    expect(saved.mainSubject).toBe('Vật lý');
    expect(saved.teachingRole).toBe('subject');
    expect(saved.setupCompleted).toBe(true);

    expect(readTeacherProfileLocal('gv_42')?.mainSubject).toBe('Vật lý');
    expect(JSON.parse(localStorage.getItem('cs-teacher-exam-prefs-v1:gv_42')).defaultSubject).toBe('Vật lý');
    expect(localStorage.getItem('aes_last_subject:gv_42')).toBe('Vật lý');
  });

  it('normalizeTeachingRole và getTeachingRoleMeta trả về nhãn hợp lệ', () => {
    expect(normalizeTeachingRole('subject')).toBe('subject');
    expect(normalizeTeachingRole('homeroom')).toBe('homeroom');
    expect(normalizeTeachingRole('unknown')).toBe('both');
    expect(getTeachingRoleMeta('subject').badge).toBe('GVBM');
    expect(getTeachingRoleMeta('homeroom').badge).toBe('GVCN');
    expect(getTeachingRoleMeta('both').badge).toBe('GVCN + GVBM');
  });
});
