import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseExcelClassRoster,
  buildAutoSbdText,
  buildFormattedNamesText,
  buildRosterMembers,
  inferGradeFromClassName,
  normalizeSubjectOption,
  formatProperVietnameseName,
  suggestNextClassNames,
  getDefaultSchoolYear,
} from '../src/lib/classRosterParser.js';
import { autoGenerateSbdRoster } from '../src/lib/paperGrade.js';

vi.mock('../src/lib/firebase.js', () => ({ db: {}, auth: {} }));
const setDocMock = vi.fn(async () => {});
const getDocMock = vi.fn(async () => ({ exists: () => false }));
const updateDocMock = vi.fn(async () => {});

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ __col: name })),
  doc: vi.fn((colOrDb, nameOrId, maybeId) => {
    if (colOrDb?.__col) return { __col: colOrDb.__col, id: nameOrId || 'cls_mock_1' };
    return { __col: nameOrId, id: maybeId || 'cls_mock_1' };
  }),
  setDoc: (...args) => setDocMock(...args),
  getDocs: vi.fn(async () => ({ docs: [] })),
  getDoc: (...args) => getDocMock(...args),
  addDoc: vi.fn(async () => ({ id: 'doc_1' })),
  updateDoc: (...args) => updateDocMock(...args),
  deleteDoc: vi.fn(async () => {}),
  query: vi.fn((...args) => args),
  where: vi.fn((...args) => args),
  orderBy: vi.fn((...args) => args),
  limit: vi.fn((n) => n),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
  arrayUnion: vi.fn((...args) => args),
  arrayRemove: vi.fn((...args) => args),
  onSnapshot: vi.fn(() => () => {}),
  writeBatch: vi.fn(() => ({ set: vi.fn(), update: vi.fn(), delete: vi.fn(), commit: async () => {} })),
  runTransaction: vi.fn(async () => {}),
}));

import { createClass, approveMember, isRosterPlaceholder } from '../src/lib/classroom.js';

describe('classRosterParser — Copy từ Excel dán vào tạo lớp học', () => {
  beforeEach(() => {
    setDocMock.mockReset();
    setDocMock.mockImplementation(async () => {});
    getDocMock.mockReset();
    getDocMock.mockImplementation(async () => ({ exists: () => false }));
    updateDocMock.mockReset();
    updateDocMock.mockImplementation(async () => {});
  });

  it('tách chuẩn 2 cột SBD + Họ tên dán từ Excel và tự bỏ dòng tiêu đề', () => {
    const raw = [
      'Số báo danh\tHọ và tên',
      '260101\tNguyễn Văn An',
      '260102\tTrần Thị Bình',
    ].join('\n');

    const res = parseExcelClassRoster(raw);
    expect(res.skippedHeaders).toBe(1);
    expect(res.count).toBe(2);
    expect(res.duplicateSbds).toEqual([]);
    expect(res.students[0]).toMatchObject({ sbd: '260101', name: 'Nguyễn Văn An', missingSbd: false });
    expect(res.students[1]).toMatchObject({ sbd: '260102', name: 'Trần Thị Bình', missingSbd: false });
  });

  it('không nhận nhầm 2 cột STT + Họ tên thành SBD và bỏ qua nhiều dòng tiêu ngữ vnEdu/SMAS', () => {
    const raw = [
      'SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI',
      'TRƯỜNG THPT CHU VĂN AN',
      'DANH SÁCH HỌC SINH LỚP 11A5',
      'Năm học: 2026 - 2027',
      'STT\tHọ và tên',
      '1\tNguyễn Văn An',
      '2\tTrần Thị Bình',
      '3\tLê Minh Châu',
    ].join('\n');

    const res = parseExcelClassRoster(raw);
    expect(res.skippedHeaders).toBe(5);
    expect(res.detectedSttAsFirstCol).toBe(true);
    expect(res.count).toBe(3);
    expect(res.missingSbdCount).toBe(3);
    expect(res.students.map((s) => [s.sbd, s.name])).toEqual([
      ['', 'Nguyễn Văn An'],
      ['', 'Trần Thị Bình'],
      ['', 'Lê Minh Châu'],
    ]);
  });

  it('hỗ trợ 3 cột (STT + SBD + Họ tên) và 3 cột vnEdu/SMAS (SBD + Họ đệm + Tên)', () => {
    const withStt = '1\t260101\tNguyễn Văn An\n2\t260102\tTrần Thị Bình';
    const r1 = parseExcelClassRoster(withStt);
    expect(r1.students.map((s) => [s.sbd, s.name])).toEqual([
      ['260101', 'Nguyễn Văn An'],
      ['260102', 'Trần Thị Bình'],
    ]);

    const vnEdu = '260101\tNguyễn Văn\tAn\t12/05/2010\tNam\n260102\tTrần Thị\tBình\t03/08/2010\tNữ';
    const r2 = parseExcelClassRoster(vnEdu);
    expect(r2.students.map((s) => [s.sbd, s.name])).toEqual([
      ['260101', 'Nguyễn Văn An'],
      ['260102', 'Trần Thị Bình'],
    ]);
  });

  it('hỗ trợ cột ngược (Họ tên + SBD), chỉ có Họ tên, và cảnh báo SBD trùng lặp', () => {
    const mixed = [
      'Nguyễn Văn An\t260101',
      '260101\tTrần Thị Bình',
      'Lê Minh Châu',
    ].join('\n');

    const res = parseExcelClassRoster(mixed);
    expect(res.count).toBe(3);
    expect(res.duplicateSbds).toEqual(['260101']);
    expect(res.missingSbdCount).toBe(1);
    expect(res.students[0]).toMatchObject({ sbd: '260101', name: 'Nguyễn Văn An', duplicateSbd: true });
    expect(res.students[1]).toMatchObject({ sbd: '260101', name: 'Trần Thị Bình', duplicateSbd: true });
    expect(res.students[2]).toMatchObject({ sbd: '', name: 'Lê Minh Châu', missingSbd: true });
  });

  it('buildAutoSbdText cấp SBD 6 chữ số, tự sửa trùng SBD và chuẩn hóa viết hoa tên', () => {
    const parsed = parseExcelClassRoster('261001\tNGUYỄN VĂN AN\n261001\ttrần thị bình\nLÊ MINH CHÂU');
    const filled = buildAutoSbdText(parsed.students, { grade: '10', yearPrefix: '26', fixDuplicates: true });
    const reparsed = parseExcelClassRoster(filled);
    expect(reparsed.missingSbdCount).toBe(0);
    expect(reparsed.duplicateSbds).toEqual([]);
    expect(reparsed.students.map((s) => s.sbd)).toEqual(['261001', '261002', '261003']);

    const formatted = buildFormattedNamesText(reparsed.students);
    const re2 = parseExcelClassRoster(formatted);
    expect(re2.students.map((s) => s.name)).toEqual(['Nguyễn Văn An', 'Trần Thị Bình', 'Lê Minh Châu']);
    expect(formatProperVietnameseName('  ĐẶNG   hoàng   NAM ')).toBe('Đặng Hoàng Nam');
  });

  it('buildAutoSbdText giữ đúng 6 chữ số OMR ngay cả khi danh sách >= 100 học sinh', () => {
    const big = Array.from({ length: 105 }, (_, i) => `Học sinh ${i + 1}`).join('\n');
    const parsed = parseExcelClassRoster(big);
    const filled = buildAutoSbdText(parsed.students, { grade: '12', yearPrefix: '26' });
    const reparsed = parseExcelClassRoster(filled);
    expect(reparsed.count).toBe(105);
    expect(reparsed.duplicateSbds).toEqual([]);
    expect(reparsed.students.every((s) => /^\d{6}$/.test(s.sbd))).toBe(true);
  });

  it('suy luận khối lớp, chuẩn hóa môn học, gợi ý tên lớp và năm học hiện hành', () => {
    expect(inferGradeFromClassName('11A5')).toBe('11');
    expect(inferGradeFromClassName('Lớp 9/2')).toBe('9');
    expect(inferGradeFromClassName('12 Chuyên Hóa')).toBe('12');
    expect(inferGradeFromClassName('CLB Hóa')).toBeNull();

    expect(normalizeSubjectOption('Toán')).toBe('Toán học');
    expect(normalizeSubjectOption('Vật lí')).toBe('Vật lý');
    expect(normalizeSubjectOption('Hóa học')).toBe('Hóa học');

    const suggestions = suggestNextClassNames([{ name: '10A1' }, { name: '10A2' }], '10');
    expect(suggestions).toContain('10A3');
    expect(suggestions).not.toContain('10A1');
    expect(suggestions).not.toContain('10A2');

    expect(getDefaultSchoolYear(new Date('2026-09-05'))).toBe('2026 - 2027');
    expect(getDefaultSchoolYear(new Date('2026-03-10'))).toBe('2025 - 2026');
  });

  it('buildRosterMembers đồng bộ chuẩn SBD sang createClass và autoGenerateSbdRoster (OMR)', async () => {
    const parsed = parseExcelClassRoster('260101\tNguyễn Văn An\n260102\tTrần Thị Bình');
    const members = buildRosterMembers(parsed.students);

    const created = await createClass({
      name: '10A1',
      subject: 'Sinh học',
      grade: '10',
      schoolYear: '2026 - 2027',
      description: 'Phòng 204',
      requireApproval: false,
      initialMembers: members,
      teacherId: 'gv_test',
      teacherName: 'Cô Lan',
    });

    expect(created._localOnly).toBe(false);
    expect(created.schoolYear).toBe('2026 - 2027');
    expect(created.description).toBe('Phòng 204');
    expect(created.requireApproval).toBe(false);
    expect(created.members).toHaveLength(2);
    expect(created.members[0]).toMatchObject({ name: 'Nguyễn Văn An', sbd: '260101', studentCode: '260101' });
    expect(isRosterPlaceholder(created.members[0])).toBe(true);

    const omrRoster = autoGenerateSbdRoster(created.members);
    expect(omrRoster.map['260101']?.name).toBe('Nguyễn Văn An');
    expect(omrRoster.map['260102']?.name).toBe('Trần Thị Bình');
  });

  it('createClass gắn cờ _localOnly = true khi lưu Firestore lỗi permission-denied', async () => {
    setDocMock.mockRejectedValueOnce({ code: 'permission-denied', message: 'Missing permissions' });
    const created = await createClass({
      name: '10A9',
      subject: 'Hóa học',
      grade: '10',
      teacherId: 'gv_offline',
      teacherName: 'Thầy Nam',
    });
    expect(created._localOnly).toBe(true);
    expect(created.id).toMatch(/^local-cls-/);
    expect(created._syncError).toBeTruthy();
  });

  it('approveMember tự ghép tài khoản học sinh thật với dòng Excel trùng tên, không nhân đôi sĩ số và giữ nguyên SBD', async () => {
    const rosterMembers = buildRosterMembers(
      parseExcelClassRoster('261001\tNguyễn Văn An\n261002\tTrần Thị Bình').students
    );
    getDocMock.mockResolvedValueOnce({
      exists: () => true,
      id: 'cls_merge_1',
      data: () => ({
        name: '10A1',
        maxStudents: 2, // Đã chạm trần 2/2 bằng danh sách Excel
        members: rosterMembers,
        memberIds: rosterMembers.map((m) => m.id),
        pendingMembers: [
          { id: 'uid_an_real', name: 'Nguyễn Văn An', email: 'an@school.edu.vn', requestedAt: '2026-10-01T00:00:00Z' },
        ],
        pendingIds: ['uid_an_real'],
      }),
    });

    const res = await approveMember('cls_merge_1', 'uid_an_real', { isVip: false, maxStudents: 2 });
    expect(res.ok).toBe(true);
    expect(res.mergedRoster).toBe(true);
    expect(res.sbd).toBe('261001');
    expect(updateDocMock).toHaveBeenCalledTimes(1);

    const patch = updateDocMock.mock.calls[0][1];
    expect(patch.members).toHaveLength(2);
    expect(patch.memberIds).toHaveLength(2);
    expect(patch.memberIds).toContain('uid_an_real');
    const mergedAn = patch.members.find((m) => m.id === 'uid_an_real');
    expect(mergedAn).toMatchObject({
      id: 'uid_an_real',
      name: 'Nguyễn Văn An',
      email: 'an@school.edu.vn',
      sbd: '261001',
      source: 'linked',
      linkedFromRoster: true,
    });
  });
});
