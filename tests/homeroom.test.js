import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('../src/lib/firebase.js', () => ({
  db: {},
  auth: { currentUser: { uid: 'gvcn_1', emailVerified: true } },
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ __col: name })),
  doc: vi.fn((colOrDb, nameOrId, maybeId) => ({ __col: nameOrId || colOrDb?.__col, id: maybeId || nameOrId || 'doc_1' })),
  getDocs: vi.fn(async () => ({ docs: [] })),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  setDoc: vi.fn(async () => {}),
  deleteDoc: vi.fn(async () => {}),
  query: vi.fn((...args) => args),
  where: vi.fn((...args) => args),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}));

import {
  buildBalancedTeamMap,
  summarizeAttendance,
  summarizeConduct,
  summarizeFees,
  summarizeDuties,
  summarizeActivities,
  computeTT22AcademicRank,
  suggestTT22ConductRank,
  buildHomeroomParentMessage,
  groupClassesByGradeAndSubject,
} from '../src/lib/homeroomCore.js';
import HomeroomWorkspace from '../src/components/teacher/HomeroomWorkspace.jsx';
import { formatClassBadge } from '../src/components/ClassDetailModal.jsx';
import { TrendChart } from '../src/components/DashShell.jsx';

const MEMBERS = [
  { id: 's1', name: 'Nguyễn Văn An' },
  { id: 's2', name: 'Trần Thị Bình' },
  { id: 's3', name: 'Lê Minh Châu' },
  { id: 's4', name: 'Phạm Gia Huy' },
];

describe('homeroomCore — Nghiệp vụ Giáo viên Chủ nhiệm (GVCN)', () => {
  it('buildBalancedTeamMap chia đều học sinh vào 4 tổ', () => {
    const map = buildBalancedTeamMap(MEMBERS);
    expect(map).toEqual({
      s1: 'Tổ 1',
      s2: 'Tổ 2',
      s3: 'Tổ 3',
      s4: 'Tổ 4',
    });
  });

  it('summarizeAttendance tính đúng chuyên cần và gắn cờ cảnh báo nghỉ không phép >= 2', () => {
    const records = [
      {
        date: '2026-11-01',
        entries: {
          s1: { status: 'present' },
          s2: { status: 'unexcused', note: 'Nghỉ không phép' },
          s3: { status: 'excused', note: 'Ốm' },
          s4: { status: 'late' },
        },
      },
      {
        date: '2026-11-02',
        entries: {
          s1: { status: 'present' },
          s2: { status: 'unexcused', note: 'Vắng không lý do' },
          s3: { status: 'present' },
          s4: { status: 'present' },
        },
      },
    ];

    const sum = summarizeAttendance(records, MEMBERS);
    expect(sum.daysCount).toBe(2);
    expect(sum.byStudent.s1.rate).toBe(100);
    expect(sum.byStudent.s1.warning).toBe(false);
    expect(sum.byStudent.s2.unexcused).toBe(2);
    expect(sum.byStudent.s2.rate).toBe(0);
    expect(sum.byStudent.s2.warning).toBe(true);
    expect(sum.byStudent.s3.excused).toBe(1);
    expect(sum.byStudent.s4.late).toBe(1);
    expect(sum.warningStudents.map((w) => w.studentId)).toEqual(['s2']);
  });

  it('summarizeConduct tính điểm nề nếp và xếp hạng theo Tổ', () => {
    const teamMap = { s1: 'Tổ 1', s2: 'Tổ 1', s3: 'Tổ 2', s4: 'Tổ 2' };
    const logs = [
      { id: 'c1', studentId: 's1', points: 5, title: 'Đạt giải thể thao' },
      { id: 'c2', studentId: 's3', points: -6, title: 'Nghỉ không phép' },
      { id: 'c3', studentId: 's3', points: -6, title: 'Bỏ trực nhật' },
    ];
    const sum = summarizeConduct(logs, MEMBERS, teamMap);
    expect(sum.byStudent.s1.score).toBe(105);
    expect(sum.byStudent.s3.score).toBe(88);
    expect(sum.teams[0].team).toBe('Tổ 1');
    expect(sum.teams[0].avgScore).toBe(102.5);
    expect(sum.attentionStudents.map((x) => x.studentId)).toEqual(['s3']);
  });

  it('summarizeFees tính đúng Tổng thu, Tổng chi, Tồn quỹ và danh sách HS còn nợ', () => {
    const campaigns = [
      {
        id: 'f1',
        title: 'Quỹ lớp HK1',
        amountPerStudent: 100000,
        payments: {
          s1: { status: 'paid', amount: 100000 },
          s2: { status: 'exempt' },
          s3: { status: 'unpaid' },
        },
      },
    ];
    const expenses = [
      { id: 'e1', title: 'Mua hoa 20/11', amount: 40000 },
    ];
    const sum = summarizeFees(campaigns, expenses, MEMBERS);
    expect(sum.totalCollected).toBe(100000);
    expect(sum.totalExpected).toBe(300000); // s2 miễn giảm nên dự kiến 3 HS
    expect(sum.totalRemaining).toBe(200000);
    expect(sum.totalExpenses).toBe(40000);
    expect(sum.balance).toBe(60000);
    expect(sum.studentUnpaidMap.s3).toHaveLength(1);
    expect(sum.studentUnpaidMap.s4).toHaveLength(1);
    expect(sum.studentUnpaidMap.s1).toHaveLength(0);
    expect(sum.studentUnpaidMap.s2).toHaveLength(0);
  });

  it('summarizeDuties & summarizeActivities tổng hợp trực nhật và phong trào VH-VN-TT', () => {
    const duties = [
      {
        id: 'd1',
        title: 'Trực nhật tuần 1',
        studentIds: ['s1', 's2'],
        memberStatuses: { s1: 'done', s2: 'absent' },
      },
    ];
    const activities = [
      {
        id: 'a1',
        title: 'Văn nghệ 20/11',
        category: 'van_nghe',
        award: 'Giải Nhất',
        bonusPoints: 5,
        participants: ['s1', 's3'],
      },
    ];
    const dSum = summarizeDuties(duties, MEMBERS);
    expect(dSum.completionRate).toBe(50);
    expect(dSum.byStudent.s2.absent).toBe(1);

    const aSum = summarizeActivities(activities, MEMBERS);
    expect(aSum.activeStudents).toBe(2);
    expect(aSum.byStudent.s1.bonusPoints).toBe(5);
    expect(aSum.byStudent.s1.awards[0]).toContain('Giải Nhất');
  });

  it('computeTT22AcademicRank & suggestTT22ConductRank xếp loại chuẩn Thông tư 22', () => {
    const tot = computeTT22AcademicRank({
      Toan: 8.5, Van: 8.0, Anh: 8.2, Ly: 8.4, Hoa: 9.0, Sinh: 8.1, Su: 7.5, Dia: 7.8,
    });
    expect(tot.key).toBe('tot');
    expect(tot.label).toBe('Tốt');

    const kha = computeTT22AcademicRank({
      Toan: 7.0, Van: 6.5, Anh: 7.2, Ly: 6.8, Hoa: 7.5, Sinh: 6.6, Su: 5.5, Dia: 6.0,
    });
    expect(kha.key).toBe('kha');

    const chuaDat = computeTT22AcademicRank({
      Toan: 3.0, Van: 5.5, Anh: 6.0, Ly: 5.5, Hoa: 5.0, Sinh: 5.2,
    });
    expect(chuaDat.key).toBe('chua_dat');

    expect(suggestTT22ConductRank({ conductScore: 102, activityCount: 1 }).key).toBe('tot');
    expect(suggestTT22ConductRank({ unexcusedAbsences: 2, conductScore: 95 }).key).toBe('dat');
    expect(suggestTT22ConductRank({ unexcusedAbsences: 5, conductScore: 70 }).key).toBe('chua_dat');
  });

  it('buildHomeroomParentMessage tạo tin nhắn Zalo đầy đủ chuyên cần, nề nếp, học lực và khoản thu', () => {
    const msg = buildHomeroomParentMessage({
      studentName: 'Nguyễn Văn An',
      className: '11A2',
      teacherName: 'Cô Hương',
      attendance: { present: 18, late: 1, excused: 1, unexcused: 0, totalDays: 20 },
      conduct: { score: 103, minusCount: 0 },
      unpaidFees: [{ title: 'Quỹ lớp HK1', amount: 100000 }],
      academic: { avg: 8.3, label: 'Tốt' },
      conductRankLabel: 'Tốt',
      activityCount: 2,
      tone: 'gentle',
    });
    expect(msg).toContain('Nguyễn Văn An');
    expect(msg).toContain('11A2');
    expect(msg).toContain('19/20 buổi');
    expect(msg).toContain('Quỹ lớp HK1');
    expect(msg).toContain('8.3/10 (Tốt)');
  });

  it('groupClassesByGradeAndSubject gom lớp của 1 GVBM theo Khối giảm dần (12 -> 11 -> 10)', () => {
    const groups = groupClassesByGradeAndSubject(
      [
        { classId: 'c10', subject: 'Hóa học', cls: { id: 'c10', name: '10A1', grade: 10, members: [1, 2] }, mine: [] },
        { classId: 'c12', subject: 'Hóa học', cls: { id: 'c12', name: '12A3', grade: 12, members: [1] }, mine: [{}] },
      ],
      [{ id: 's11', name: '11B2', grade: 11, subject: 'Hóa học', classRole: 'subject', members: [] }]
    );
    expect(groups.map((g) => g.grade)).toEqual(['12', '11', '10']);
    expect(groups[1].items[0].isSelfCreated).toBe(true);
  });

  it('HomeroomWorkspace render đầy đủ 7 phân hệ GVCN không dùng emoji', () => {
    globalThis.React = React;
    const html = renderToStaticMarkup(
      React.createElement(HomeroomWorkspace, {
        classes: [
          {
            id: 'cls_11a1',
            name: '11A1',
            key: '11A1-ABCD',
            grade: 11,
            classRole: 'homeroom',
            teacherId: 'gvcn_1',
            teacherName: 'Thầy Duy',
            members: MEMBERS,
          },
        ],
        user: { uid: 'gvcn_1', displayName: 'Thầy Duy' },
      })
    );
    expect(html).toContain('Sổ Giáo viên Chủ nhiệm');
    expect(html).toContain('Tổng quan');
    expect(html).toContain('Điểm danh');
    expect(html).toContain('Nề nếp');
    expect(html).toContain('Quỹ lớp');
    expect(html).toContain('Trực nhật');
    expect(html).toContain('Phong trào');
    expect(html).toContain('Học lực &amp; HK');
  });

  it('Sửa lỗi Apple Shell: formatClassBadge("11A7 - Cô Thắm") -> "11A7" và TrendChart 1 đề -> "Cần thêm đề để xem xu hướng"', () => {
    globalThis.React = React;
    expect(formatClassBadge('11A7 - Cô Thắm')).toBe('11A7');
    const chartHtml = renderToStaticMarkup(
      React.createElement(TrendChart, { points: [{ label: 'Đề 1', value: 52 }] })
    );
    expect(chartHtml).toContain('Cần thêm đề để xem xu hướng');
  });
});
