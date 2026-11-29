import { describe, it, expect, vi } from 'vitest';
import {
  parseExcelClassRoster,
  buildAutoSbdText,
  buildRosterMembers,
} from '../src/lib/classRosterParser.js';
import { autoGenerateSbdRoster } from '../src/lib/paperGrade.js';

vi.mock('../src/lib/firebase.js', () => ({ db: {} }));
const setDocMock = vi.fn(async () => {});
vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ __col: name })),
  doc: vi.fn((colOrDb, nameOrId, maybeId) => {
    if (colOrDb?.__col) return { __col: colOrDb.__col, id: nameOrId || 'cls_mock_1' };
    return { __col: nameOrId, id: maybeId || 'cls_mock_1' };
  }),
  setDoc: (...args) => setDocMock(...args),
  getDocs: vi.fn(async () => ({ docs: [] })),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  addDoc: vi.fn(async () => ({ id: 'doc_1' })),
  updateDoc: vi.fn(async () => {}),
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
}));

import { createClass } from '../src/lib/classroom.js';

describe('classRosterParser — Copy từ Excel dán vào tạo lớp học', () => {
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

  it('buildAutoSbdText cấp SBD 6 chữ số không trùng cho các dòng thiếu SBD', () => {
    const parsed = parseExcelClassRoster('261001\tNguyễn Văn An\nTrần Thị Bình\nLê Minh Châu');
    const filled = buildAutoSbdText(parsed.students, { grade: '10', yearPrefix: '26' });
    const reparsed = parseExcelClassRoster(filled);
    expect(reparsed.missingSbdCount).toBe(0);
    expect(reparsed.duplicateSbds).toEqual([]);
    expect(reparsed.students.map((s) => s.sbd)).toEqual(['261001', '261002', '261003']);
  });

  it('buildRosterMembers đồng bộ chuẩn SBD sang createClass và autoGenerateSbdRoster (OMR)', async () => {
    const parsed = parseExcelClassRoster('260101\tNguyễn Văn An\n260102\tTrần Thị Bình');
    const members = buildRosterMembers(parsed.students);

    const created = await createClass({
      name: '10A1',
      subject: 'Sinh học',
      grade: '10',
      schoolYear: '2026 - 2027',
      initialMembers: members,
      teacherId: 'gv_test',
      teacherName: 'Cô Lan',
    });

    expect(created.schoolYear).toBe('2026 - 2027');
    expect(created.members).toHaveLength(2);
    expect(created.members[0]).toMatchObject({ name: 'Nguyễn Văn An', sbd: '260101', studentCode: '260101' });

    const omrRoster = autoGenerateSbdRoster(created.members);
    expect(omrRoster.map['260101']?.name).toBe('Nguyễn Văn An');
    expect(omrRoster.map['260102']?.name).toBe('Trần Thị Bình');
  });
});
