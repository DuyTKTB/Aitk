/* ============================================================
   HomeroomWorkspace.jsx — Không gian Giáo viên Chủ nhiệm (GVCN)
   ------------------------------------------------------------
   7 phân hệ chuyên biệt của GVCN:
     1. Tổng quan Chủ nhiệm & Cảnh báo
     2. Điểm danh chuyên cần theo ngày / thống kê tháng
     3. Nề nếp & Thi đua theo Tổ (Tổ 1–4)
     4. Thu tiền & Quỹ lớp (Thu / Chi / Tồn quỹ)
     5. Lao động & Trực nhật
     6. Phong trào Văn hóa – Văn nghệ – Thể thao
     7. Tổng hợp Học lực đa môn & Hạnh kiểm / Rèn luyện (TT22)
        + Gửi tin nhắn Zalo Phụ huynh 1 chạm
   ============================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ATTENDANCE_STATUSES,
  CONDUCT_PRESETS,
  DEFAULT_TEAMS,
  DUTY_TYPES,
  DUTY_STATUSES,
  ACTIVITY_CATEGORIES,
  FEE_STATUSES,
  TT22_CONDUCT_LEVELS,
  TT22_ACADEMIC_LEVELS,
  DEFAULT_TT22_SUBJECTS,
  todayIsoDate,
  memberIdOf,
  memberNameOf,
  formatVnd,
  buildBalancedTeamMap,
  summarizeAttendance,
  summarizeConduct,
  summarizeFees,
  summarizeDuties,
  summarizeActivities,
  computeTT22AcademicRank,
  suggestTT22ConductRank,
  buildHomeroomParentMessage,
} from '../../lib/homeroomCore.js';
import {
  loadHomeroomBundle,
  saveAttendanceDay,
  saveStudentTeams,
  addConductLog,
  deleteConductLog,
  saveFeeCampaign,
  deleteFeeCampaign,
  addFundExpense,
  deleteFundExpense,
  saveDutyItem,
  deleteDutyItem,
  saveActivityItem,
  deleteActivityItem,
  saveTermEvaluation,
  exportHomeroomWorkbook,
} from '../../lib/homeroomService.js';
import { classifyExamGradeColumn, computeStudentPeriodGrades } from '../../lib/excelExport.js';
import '../../styles/homeroom-workspace.css';

const Svg = ({ size = 15, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IcoGrid = (p) => <Svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Svg>;
const IcoCheckSq = (p) => <Svg {...p}><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></Svg>;
const IcoShield = (p) => <Svg {...p}><path d="M12 3l7 3v5c0 4.6-2.9 8.4-7 10-4.1-1.6-7-5.4-7-10V6z" /><path d="M9.5 12l1.8 1.8 3.4-3.6" /></Svg>;
const IcoWallet = (p) => <Svg {...p}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M16 12h6" /><circle cx="17" cy="12" r="1" fill="currentColor" /></Svg>;
const IcoBroom = (p) => <Svg {...p}><path d="M14 3l7 7-9 9-7-7z" /><path d="M2 22l5-5" /></Svg>;
const IcoTrophy = (p) => <Svg {...p}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2z" /></Svg>;
const IcoAward = (p) => <Svg {...p}><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></Svg>;
const IcoDownload = (p) => <Svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Svg>;
const IcoMessage = (p) => <Svg {...p}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></Svg>;
const IcoTrash = (p) => <Svg {...p}><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" /><path d="M9 7V4h6v3" /></Svg>;
const IcoPlus = (p) => <Svg {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Svg>;

const TABS = [
  { key: 'overview', label: 'Tổng quan', Icon: IcoGrid },
  { key: 'attendance', label: 'Điểm danh', Icon: IcoCheckSq },
  { key: 'conduct', label: 'Nề nếp', Icon: IcoShield },
  { key: 'fees', label: 'Quỹ lớp', Icon: IcoWallet },
  { key: 'duties', label: 'Trực nhật', Icon: IcoBroom },
  { key: 'activities', label: 'Phong trào', Icon: IcoTrophy },
  { key: 'evaluation', label: 'Học lực & HK', Icon: IcoAward },
];

export default function HomeroomWorkspace({
  classes = [],
  initialClassId = '',
  initialTab = 'overview',
  exams = [],
  submissionsMap = {},
  user = null,
  onToast = null,
  onCreateHomeroomClass = null,
  onOpenClassModal = null,
}) {
  const homeroomClasses = useMemo(
    () => (classes || []).filter((c) => c && c.classRole !== 'subject'),
    [classes]
  );

  const [selectedClassId, setSelectedClassId] = useState(
    () => initialClassId || homeroomClasses[0]?.id || ''
  );
  const [tab, setTab] = useState(initialTab);
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialClassId && homeroomClasses.some((c) => c.id === initialClassId)) {
      setSelectedClassId(initialClassId);
    } else if (!homeroomClasses.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(homeroomClasses[0]?.id || '');
    }
  }, [initialClassId, homeroomClasses, selectedClassId]);

  const activeClass = useMemo(
    () => homeroomClasses.find((c) => c.id === selectedClassId) || homeroomClasses[0] || null,
    [homeroomClasses, selectedClassId]
  );

  const members = useMemo(
    () => (Array.isArray(activeClass?.members) ? activeClass.members : []),
    [activeClass]
  );

  const actor = useMemo(() => ({
    uid: user?.uid || activeClass?.teacherId || '',
    name: user?.displayName || activeClass?.teacherName || user?.email || 'GV Chủ nhiệm',
  }), [user, activeClass]);

  const reload = useCallback(async () => {
    if (!activeClass?.id) return;
    setLoading(true);
    try {
      const data = await loadHomeroomBundle(activeClass.id);
      setBundle(data);
    } catch (e) {
      onToast?.(`Không tải được dữ liệu chủ nhiệm: ${e?.message || e}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeClass?.id, onToast]);

  useEffect(() => {
    reload();
  }, [reload]);

  /* ---------------- SUMMARIES ---------------- */
  const attSummary = useMemo(
    () => summarizeAttendance(bundle?.attendance || [], members),
    [bundle?.attendance, members]
  );
  const conductSummary = useMemo(
    () => summarizeConduct(bundle?.conduct || [], members, bundle?.teamMap || {}),
    [bundle?.conduct, members, bundle?.teamMap]
  );
  const feeSummary = useMemo(
    () => summarizeFees(bundle?.fees || [], bundle?.expenses || [], members),
    [bundle?.fees, bundle?.expenses, members]
  );
  const dutySummary = useMemo(
    () => summarizeDuties(bundle?.duties || [], members),
    [bundle?.duties, members]
  );
  const activitySummary = useMemo(
    () => summarizeActivities(bundle?.activities || [], members),
    [bundle?.activities, members]
  );

  /* ---------------- 1. ATTENDANCE STATE ---------------- */
  const [attDate, setAttDate] = useState(() => todayIsoDate());
  const [attDraft, setAttDraft] = useState({});
  useEffect(() => {
    const existing = (bundle?.attendance || []).find((r) => r.date === attDate);
    const next = {};
    members.forEach((m, idx) => {
      const sid = memberIdOf(m, idx);
      const saved = existing?.entries?.[sid];
      next[sid] = {
        status: typeof saved === 'string' ? saved : (saved?.status || 'present'),
        note: typeof saved === 'object' ? (saved?.note || '') : '',
        name: memberNameOf(m, idx),
      };
    });
    setAttDraft(next);
  }, [bundle?.attendance, attDate, members]);

  const handleMarkAllPresent = () => {
    setAttDraft((prev) => {
      const next = { ...prev };
      members.forEach((m, idx) => {
        const sid = memberIdOf(m, idx);
        next[sid] = { ...(next[sid] || {}), status: 'present', name: memberNameOf(m, idx) };
      });
      return next;
    });
  };

  const handleSaveAttendance = async () => {
    if (!activeClass?.id) return;
    setBusy(true);
    try {
      await saveAttendanceDay(activeClass.id, attDate, attDraft, actor);
      await reload();
      onToast?.(`Đã lưu điểm danh ngày ${attDate}`, 'success');
    } catch (e) {
      onToast?.(`Lỗi lưu điểm danh: ${e?.message || e}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- 2. CONDUCT & TEAMS STATE ---------------- */
  const [condStudentId, setCondStudentId] = useState('');
  const [condTitle, setCondTitle] = useState('');
  const [condPoints, setCondPoints] = useState(-2);
  const [condDate, setCondDate] = useState(() => todayIsoDate());
  const [condNote, setCondNote] = useState('');
  useEffect(() => {
    if (!condStudentId && members.length) {
      setCondStudentId(memberIdOf(members[0], 0));
    }
  }, [condStudentId, members]);

  const handleAutoSplitTeams = async () => {
    if (!activeClass?.id || !members.length) return;
    setBusy(true);
    try {
      const map = buildBalancedTeamMap(members, DEFAULT_TEAMS);
      await saveStudentTeams(activeClass.id, map, actor);
      await reload();
      onToast?.('Đã chia đều học sinh vào 4 Tổ', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeStudentTeam = async (sid, team) => {
    if (!activeClass?.id) return;
    const nextMap = { ...(bundle?.teamMap || {}), [sid]: team };
    await saveStudentTeams(activeClass.id, nextMap, actor);
    await reload();
  };

  const handleAddConduct = async (e) => {
    e?.preventDefault();
    if (!activeClass?.id || !condStudentId || !condTitle.trim()) {
      onToast?.('Vui lòng chọn học sinh và nhập nội dung nề nếp', 'warning');
      return;
    }
    const mIdx = members.findIndex((m, idx) => memberIdOf(m, idx) === condStudentId);
    const sName = mIdx >= 0 ? memberNameOf(members[mIdx], mIdx) : 'Học sinh';
    const team = bundle?.teamMap?.[condStudentId] || DEFAULT_TEAMS[Math.max(0, mIdx) % DEFAULT_TEAMS.length];
    setBusy(true);
    try {
      await addConductLog(activeClass.id, {
        studentId: condStudentId,
        studentName: sName,
        team,
        title: condTitle,
        points: Number(condPoints) || 0,
        date: condDate,
        note: condNote,
      }, actor);
      setCondTitle('');
      setCondNote('');
      await reload();
      onToast?.('Đã ghi nhận sổ nề nếp', 'success');
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- 3. FEES & FUND STATE ---------------- */
  const [feeTitle, setFeeTitle] = useState('');
  const [feeAmount, setFeeAmount] = useState(100000);
  const [feeDue, setFeeDue] = useState('');
  const [activeFeeId, setActiveFeeId] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState(50000);
  const [expDate, setExpDate] = useState(() => todayIsoDate());

  useEffect(() => {
    if (feeSummary.campaigns.length && !feeSummary.campaigns.some((c) => c.id === activeFeeId)) {
      setActiveFeeId(feeSummary.campaigns[0].id);
    }
  }, [feeSummary.campaigns, activeFeeId]);

  const activeFee = useMemo(
    () => feeSummary.campaigns.find((c) => c.id === activeFeeId) || feeSummary.campaigns[0] || null,
    [feeSummary.campaigns, activeFeeId]
  );

  const handleCreateFee = async (e) => {
    e?.preventDefault();
    if (!activeClass?.id || !feeTitle.trim()) {
      onToast?.('Nhập tên khoản thu trước khi tạo', 'warning');
      return;
    }
    setBusy(true);
    try {
      const created = await saveFeeCampaign(activeClass.id, {
        title: feeTitle,
        amountPerStudent: Number(feeAmount) || 0,
        dueDate: feeDue,
        payments: {},
      }, actor);
      setFeeTitle('');
      setFeeDue('');
      setActiveFeeId(created.id);
      await reload();
      onToast?.(`Đã tạo khoản thu "${created.title}"`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFeeStatus = async (campaign, sid, status) => {
    if (!activeClass?.id || !campaign) return;
    const nextPayments = {
      ...(campaign.payments || {}),
      [sid]: {
        status,
        amount: status === 'paid' ? campaign.amountPerStudent : 0,
        paidAtMs: status === 'paid' ? Date.now() : 0,
      },
    };
    await saveFeeCampaign(activeClass.id, { ...campaign, payments: nextPayments }, actor);
    await reload();
  };

  const handleMarkAllPaid = async (campaign) => {
    if (!activeClass?.id || !campaign) return;
    const nextPayments = { ...(campaign.payments || {}) };
    members.forEach((m, idx) => {
      const sid = memberIdOf(m, idx);
      if (nextPayments[sid]?.status !== 'exempt') {
        nextPayments[sid] = { status: 'paid', amount: campaign.amountPerStudent, paidAtMs: Date.now() };
      }
    });
    await saveFeeCampaign(activeClass.id, { ...campaign, payments: nextPayments }, actor);
    await reload();
    onToast?.('Đã đánh dấu cả lớp đã đóng khoản thu này', 'success');
  };

  const handleAddExpense = async (e) => {
    e?.preventDefault();
    if (!activeClass?.id || !expTitle.trim()) return;
    setBusy(true);
    try {
      await addFundExpense(activeClass.id, {
        title: expTitle,
        amount: Number(expAmount) || 0,
        date: expDate,
      }, actor);
      setExpTitle('');
      await reload();
      onToast?.('Đã ghi nhận khoản chi quỹ lớp', 'success');
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- 4. DUTIES / LABOR STATE ---------------- */
  const [dutyTitle, setDutyTitle] = useState('');
  const [dutyType, setDutyType] = useState('daily');
  const [dutyDate, setDutyDate] = useState(() => todayIsoDate());
  const [dutyTeam, setDutyTeam] = useState('Tổ 1');
  const [dutySelectedIds, setDutySelectedIds] = useState([]);

  const assignTeamToDuty = (teamName) => {
    setDutyTeam(teamName);
    if (teamName === 'ALL') {
      setDutySelectedIds(members.map((m, idx) => memberIdOf(m, idx)));
      return;
    }
    const ids = members
      .map((m, idx) => ({ sid: memberIdOf(m, idx), team: bundle?.teamMap?.[memberIdOf(m, idx)] || DEFAULT_TEAMS[idx % DEFAULT_TEAMS.length] }))
      .filter((x) => x.team === teamName)
      .map((x) => x.sid);
    setDutySelectedIds(ids);
  };

  const handleCreateDuty = async (e) => {
    e?.preventDefault();
    if (!activeClass?.id || !dutyTitle.trim()) {
      onToast?.('Nhập nội dung trực nhật / lao động', 'warning');
      return;
    }
    const sids = dutySelectedIds.length
      ? dutySelectedIds
      : members
          .map((m, idx) => ({ sid: memberIdOf(m, idx), team: bundle?.teamMap?.[memberIdOf(m, idx)] || DEFAULT_TEAMS[idx % DEFAULT_TEAMS.length] }))
          .filter((x) => x.team === dutyTeam)
          .map((x) => x.sid);
    const statuses = {};
    sids.forEach((sid) => { statuses[sid] = 'pending'; });
    setBusy(true);
    try {
      await saveDutyItem(activeClass.id, {
        title: dutyTitle,
        type: dutyType,
        date: dutyDate,
        team: dutyTeam,
        studentIds: sids,
        memberStatuses: statuses,
      }, actor);
      setDutyTitle('');
      await reload();
      onToast?.('Đã tạo lịch lao động / trực nhật', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleDutyMemberStatus = async (duty, sid, status) => {
    if (!activeClass?.id) return;
    await saveDutyItem(activeClass.id, {
      ...duty,
      memberStatuses: { ...(duty.memberStatuses || {}), [sid]: status },
    }, actor);
    await reload();
  };

  /* ---------------- 5. ACTIVITIES / MOVEMENTS STATE ---------------- */
  const [actTitle, setActTitle] = useState('');
  const [actCategory, setActCategory] = useState('van_nghe');
  const [actDate, setActDate] = useState(() => todayIsoDate());
  const [actAward, setActAward] = useState('');
  const [actBonus, setActBonus] = useState(3);
  const [actParticipants, setActParticipants] = useState([]);

  const handleCreateActivity = async (e) => {
    e?.preventDefault();
    if (!activeClass?.id || !actTitle.trim()) {
      onToast?.('Nhập tên phong trào / hội thi', 'warning');
      return;
    }
    setBusy(true);
    try {
      await saveActivityItem(activeClass.id, {
        title: actTitle,
        category: actCategory,
        date: actDate,
        award: actAward,
        bonusPoints: Number(actBonus) || 0,
        participants: actParticipants,
      }, actor);
      setActTitle('');
      setActAward('');
      setActParticipants([]);
      await reload();
      onToast?.('Đã lưu hoạt động phong trào', 'success');
    } finally {
      setBusy(false);
    }
  };

  /* ---------------- 6. TT22 EVALUATION & ZALO PARENT STATE ---------------- */
  const [termKey, setTermKey] = useState('hk1');
  const [evalDraft, setEvalDraft] = useState({ subjects: DEFAULT_TT22_SUBJECTS.slice(0, 8), students: {} });
  const [parentModalStudent, setParentModalStudent] = useState(null);
  const [parentTone, setParentTone] = useState('gentle');
  const [copiedParentMsg, setCopiedParentMsg] = useState(false);

  useEffect(() => {
    const saved = bundle?.evaluations?.[termKey];
    if (saved) {
      setEvalDraft({
        subjects: saved.subjects?.length ? saved.subjects : DEFAULT_TT22_SUBJECTS.slice(0, 8),
        students: saved.students || {},
      });
    } else {
      setEvalDraft({ subjects: DEFAULT_TT22_SUBJECTS.slice(0, 8), students: {} });
    }
  }, [bundle?.evaluations, termKey]);

  const classExams = useMemo(
    () => (exams || []).filter((e) => e.classId === activeClass?.id),
    [exams, activeClass?.id]
  );

  const handleSyncExamScoresToEval = () => {
    if (!classExams.length) {
      onToast?.('Lớp chưa có đề thi nào từ GVBM để kéo điểm', 'info');
      return;
    }
    const subjectsSet = new Set(evalDraft.subjects || []);
    const bySubjExams = {};
    classExams.forEach((ex) => {
      const subj = String(ex.subject || activeClass?.subject || 'Môn chung').trim();
      subjectsSet.add(subj);
      if (!bySubjExams[subj]) bySubjExams[subj] = [];
      bySubjExams[subj].push(ex);
    });

    const nextStudents = { ...(evalDraft.students || {}) };
    members.forEach((m, idx) => {
      const sid = memberIdOf(m, idx);
      const cur = nextStudents[sid] || {};
      const nextScores = { ...(cur.scores || {}) };
      Object.entries(bySubjExams).forEach(([subj, subjExams]) => {
        const res = computeStudentPeriodGrades({ id: sid, name: memberNameOf(m, idx) }, subjExams, submissionsMap);
        if (res.tb !== null && res.tb !== undefined) {
          nextScores[subj] = res.tb;
        }
      });
      nextStudents[sid] = { ...cur, scores: nextScores };
    });

    setEvalDraft({
      subjects: [...subjectsSet],
      students: nextStudents,
    });
    onToast?.('Đã kéo điểm TB các môn có bài thi trên ELEC AI vào bảng tổng hợp!', 'success');
  };

  const handleScoreCellChange = (sid, subj, val) => {
    setEvalDraft((prev) => {
      const cur = prev.students?.[sid] || {};
      const scores = { ...(cur.scores || {}), [subj]: val === '' ? '' : Math.min(10, Math.max(0, Number(val))) };
      return {
        ...prev,
        students: {
          ...(prev.students || {}),
          [sid]: { ...cur, scores },
        },
      };
    });
  };

  const handleStudentEvalField = (sid, field, val) => {
    setEvalDraft((prev) => ({
      ...prev,
      students: {
        ...(prev.students || {}),
        [sid]: { ...(prev.students?.[sid] || {}), [field]: val },
      },
    }));
  };

  const handleAutoComments = () => {
    const nextStudents = { ...(evalDraft.students || {}) };
    members.forEach((m, idx) => {
      const sid = memberIdOf(m, idx);
      const cur = nextStudents[sid] || {};
      const att = attSummary.byStudent[sid] || {};
      const cond = conductSummary.byStudent[sid] || {};
      const act = activitySummary.byStudent[sid] || {};
      const duty = dutySummary.byStudent[sid] || {};
      const acad = computeTT22AcademicRank(cur.scores || {});
      const condSugg = suggestTT22ConductRank({
        unexcusedAbsences: att.unexcused || 0,
        lateCount: att.late || 0,
        conductScore: cond.score ?? 100,
        activityCount: act.count || 0,
        dutyAbsent: duty.absent || 0,
      });
      const commentParts = [];
      if (acad.avg !== null) commentParts.push(`Học lực ${acad.label} (ĐTB ${acad.avg})`);
      commentParts.push(`Rèn luyện ${condSugg.label}`);
      if (act.count > 0) commentParts.push(`tích cực tham gia ${act.count} hoạt động phong trào`);
      if (att.unexcused > 0) commentParts.push(`cần khắc phục việc nghỉ không phép (${att.unexcused} buổi)`);
      else commentParts.push('chuyên cần tốt, chấp hành nội quy lớp');

      nextStudents[sid] = {
        ...cur,
        academicRank: cur.academicRank || acad.key,
        conductRank: cur.conductRank || condSugg.key,
        comment: cur.comment || `${commentParts.join(', ')}.`,
      };
    });
    setEvalDraft((prev) => ({ ...prev, students: nextStudents }));
    onToast?.('Đã gợi ý xếp loại & nhận xét TT22 cho cả lớp', 'success');
  };

  const handleSaveEvaluations = async () => {
    if (!activeClass?.id) return;
    setBusy(true);
    try {
      await saveTermEvaluation(activeClass.id, termKey, evalDraft, actor);
      await reload();
      onToast?.(`Đã lưu sổ đánh giá ${termKey.toUpperCase()}`, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleExportExcel = async () => {
    if (!activeClass) return;
    try {
      await exportHomeroomWorkbook({
        classInfo: activeClass,
        bundle: bundle || {},
        termKey,
        termEval: evalDraft,
      });
      onToast?.('Đã xuất Sổ Chủ nhiệm Excel (.xlsx)', 'success');
    } catch (e) {
      onToast?.(`Không xuất được Excel: ${e?.message || e}`, 'error');
    }
  };

  /* ---------------- EMPTY HOMEROOM STATE ---------------- */
  if (!homeroomClasses.length) {
    return (
      <div className="hr-wrap">
        <div className="hr-empty">
          <h3 style={{ margin: '0 0 0.45rem', color: 'var(--t-ink)' }}>Chưa có Lớp Chủ nhiệm nào</h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.9rem' }}>
            Tạo lớp với vai trò <b>Lớp Chủ nhiệm (GVCN)</b> để dùng trọn bộ Sổ Chủ nhiệm: Điểm danh, Nề nếp tổ, Thu tiền quỹ lớp, Lao động, Phong trào &amp; Đánh giá Hạnh kiểm – Học lực Thông tư 22.
            Nếu bạn chỉ dạy bộ môn nhiều lớp, hãy dùng mục <b>Lớp dạy bộ môn</b>.
          </p>
          {onCreateHomeroomClass && (
            <button type="button" className="vt-btn primary" onClick={onCreateHomeroomClass}>
              <IcoPlus size={15} /> Tạo lớp Chủ nhiệm đầu tiên
            </button>
          )}
        </div>
      </div>
    );
  }

  const todayAttRecord = (bundle?.attendance || []).find((r) => r.date === todayIsoDate());
  const todayPresentCount = todayAttRecord
    ? Object.values(todayAttRecord.entries || {}).filter((e) => (typeof e === 'string' ? e : e?.status) === 'present').length
    : null;

  const parentPreviewText = parentModalStudent
    ? (() => {
        const sid = memberIdOf(parentModalStudent, 0);
        const stEval = evalDraft.students?.[sid] || {};
        const acad = computeTT22AcademicRank(stEval.scores || {});
        const cond = conductSummary.byStudent[sid];
        const att = attSummary.byStudent[sid];
        const act = activitySummary.byStudent[sid];
        const duty = dutySummary.byStudent[sid];
        const condSugg = suggestTT22ConductRank({
          unexcusedAbsences: att?.unexcused || 0,
          lateCount: att?.late || 0,
          conductScore: cond?.score ?? 100,
          activityCount: act?.count || 0,
          dutyAbsent: duty?.absent || 0,
        });
        const rKey = stEval.conductRank || condSugg.key;
        const rLabel = TT22_CONDUCT_LEVELS.find((x) => x.key === rKey)?.label || condSugg.label;
        return buildHomeroomParentMessage({
          studentName: memberNameOf(parentModalStudent, 0),
          className: activeClass?.name || '',
          teacherName: actor.name,
          attendance: att,
          conduct: cond,
          unpaidFees: feeSummary.studentUnpaidMap[sid] || [],
          academic: acad,
          conductRankLabel: rLabel,
          activityCount: act?.count || 0,
          tone: parentTone,
        });
      })()
    : '';

  const copyParentMessage = async () => {
    try {
      await navigator.clipboard.writeText(parentPreviewText);
      setCopiedParentMsg(true);
      setTimeout(() => setCopiedParentMsg(false), 1800);
      onToast?.('Đã sao chép tin nhắn gửi phụ huynh', 'success');
    } catch { /* ignore */ }
  };

  return (
    <div className="hr-wrap">
      {/* TOP BAR */}
      <div className="hr-topbar">
        <div className="hr-topbar-left">
          <span className="hr-role-pill">Sổ Giáo viên Chủ nhiệm</span>
          <select
            className="hr-class-select"
            aria-label="Chọn lớp chủ nhiệm"
            value={activeClass?.id || ''}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            {homeroomClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.members?.length || 0} HS{c.grade ? ` · Khối ${c.grade}` : ''})
              </option>
            ))}
          </select>
          <span style={{ fontSize: '0.84rem', color: 'var(--t-ink-muted)' }}>
            Mã lớp HS: <code>{activeClass?.key}</code> · {classExams.length} đề thi từ các môn
          </span>
        </div>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {onOpenClassModal && activeClass && (
            <button type="button" className="vt-btn sm" onClick={() => onOpenClassModal(activeClass, 'teachers')}>
              Mời GV Bộ môn
            </button>
          )}
          <button type="button" className="vt-btn sm primary" onClick={handleExportExcel} disabled={!members.length}>
            <IcoDownload size={14} /> Xuất Sổ Chủ nhiệm (.xlsx)
          </button>
        </div>
      </div>

      {/* SUB-TABS */}
      <nav className="hr-tabs" role="tablist" aria-label="Nghiệp vụ Giáo viên Chủ nhiệm">
        {TABS.map((t) => {
          const Icon = t.Icon;
          const badge =
            t.key === 'attendance' && attSummary.warningStudents.length > 0
              ? attSummary.warningStudents.length
              : t.key === 'fees' && feeSummary.totalRemaining > 0
                ? feeSummary.campaigns.filter((c) => c.unpaidCount > 0).length
                : 0;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`hr-tab${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              <Icon size={15} />
              <span>{t.label}</span>
              {badge > 0 && <span className="hr-tab-badge">{badge}</span>}
            </button>
          );
        })}
      </nav>

      {members.length === 0 ? (
        <div className="hr-empty">
          <h3 style={{ margin: '0 0 0.4rem', color: 'var(--t-ink)' }}>Lớp {activeClass?.name} chưa có học sinh</h3>
          <p style={{ margin: '0 0 0.9rem', fontSize: '0.88rem' }}>
            Gửi mã lớp <code>{activeClass?.key}</code> cho học sinh hoặc mở chi tiết lớp để nhập danh sách Excel trước khi điểm danh và quản lý quỹ lớp.
          </p>
          {onOpenClassModal && (
            <button type="button" className="vt-btn primary" onClick={() => onOpenClassModal(activeClass, 'members')}>
              Quản lý danh sách học sinh →
            </button>
          )}
        </div>
      ) : loading && !bundle ? (
        <div className="hr-card">Đang tải dữ liệu Sổ Chủ nhiệm…</div>
      ) : (
        <>
          {/* ==================== 1. TỔNG QUAN GVCN ==================== */}
          {tab === 'overview' && (
            <>
              <div className="hr-kpi-grid">
                <div className="hr-kpi">
                  <span className="hr-kpi-label"><IcoCheckSq size={14} /> Chuyên cần</span>
                  <span className="hr-kpi-val">
                    {attSummary.overallRate !== null ? `${attSummary.overallRate}%` : 'Chưa điểm danh'}
                  </span>
                  <span className="hr-kpi-sub">
                    {todayPresentCount !== null
                      ? `Hôm nay: ${todayPresentCount}/${members.length} có mặt`
                      : `${attSummary.daysCount} ngày đã ghi nhận · ${attSummary.totalUnexcused} buổi KP`}
                  </span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label"><IcoShield size={14} /> Điểm nề nếp TB</span>
                  <span className="hr-kpi-val">{conductSummary.avgClassScore} đ</span>
                  <span className="hr-kpi-sub">
                    {conductSummary.attentionStudents.length > 0
                      ? `${conductSummary.attentionStudents.length} HS cần nhắc nhở`
                      : 'Tập thể nề nếp ổn định'}
                  </span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label"><IcoWallet size={14} /> Tồn quỹ lớp</span>
                  <span className="hr-kpi-val" style={{ color: feeSummary.balance >= 0 ? '#047857' : '#dc2626' }}>
                    {formatVnd(feeSummary.balance)}
                  </span>
                  <span className="hr-kpi-sub">
                    Thu {formatVnd(feeSummary.totalCollected)} · Chi {formatVnd(feeSummary.totalExpenses)}
                  </span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label"><IcoTrophy size={14} /> Lao động &amp; Phong trào</span>
                  <span className="hr-kpi-val">{activitySummary.totalActivities} sự kiện</span>
                  <span className="hr-kpi-sub">
                    {dutySummary.totalDuties} buổi trực/lao động · {activitySummary.activeStudents} HS tham gia
                  </span>
                </div>
              </div>

              <div className="hr-grid-2">
                <section className="hr-card">
                  <div className="hr-card-head">
                    <div>
                      <h3 className="hr-card-title"><IcoShield size={16} /> Bảng thi đua theo Tổ</h3>
                      <p className="hr-card-sub">Điểm nề nếp trung bình (mốc khởi điểm 100)</p>
                    </div>
                    <button type="button" className="vt-btn sm" onClick={() => setTab('conduct')}>Quản lý Tổ →</button>
                  </div>
                  <div className="hr-team-grid">
                    {conductSummary.teams.map((t, idx) => (
                      <div key={t.team} className="hr-team-box">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                          <span>#{idx + 1} {t.team}</span>
                          <span className="hr-tag good">{t.avgScore} đ</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--t-ink-muted)', marginTop: 4 }}>
                          {t.members} HS · +{t.plusCount} việc tốt · -{t.minusCount} nhắc nhở
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="hr-card">
                  <div className="hr-card-head">
                    <div>
                      <h3 className="hr-card-title"><IcoMessage size={16} /> Việc GVCN cần xử lý nhanh</h3>
                      <p className="hr-card-sub">Tự tổng hợp từ Điểm danh, Quỹ lớp &amp; Nề nếp</p>
                    </div>
                  </div>
                  <div className="hr-list-stack">
                    <div className="hr-list-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b>Điểm danh hôm nay ({todayIsoDate()})</b>
                        <button type="button" className="vt-btn sm primary" onClick={() => setTab('attendance')}>
                          {todayAttRecord ? 'Xem / Sửa' : 'Điểm danh ngay'}
                        </button>
                      </div>
                      <span style={{ fontSize: '0.82rem', color: 'var(--t-ink-muted)' }}>
                        {attSummary.warningStudents.length > 0
                          ? `${attSummary.warningStudents.length} HS cần chú ý chuyên cần (vắng KP ≥ 2 hoặc đi muộn ≥ 3)`
                          : 'Chưa có cảnh báo chuyên cần nào.'}
                      </span>
                    </div>

                    <div className="hr-list-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b>Khoản thu còn thiếu</b>
                        <button type="button" className="vt-btn sm" onClick={() => setTab('fees')}>Mở sổ thu chi</button>
                      </div>
                      <span style={{ fontSize: '0.82rem', color: 'var(--t-ink-muted)' }}>
                        {feeSummary.totalRemaining > 0
                          ? `Còn ${formatVnd(feeSummary.totalRemaining)} chưa thu đủ từ các đợt thu hiện tại.`
                          : feeSummary.campaigns.length ? 'Tất cả khoản thu đã hoàn tất.' : 'Chưa tạo khoản thu nào.'}
                      </span>
                    </div>

                    <div className="hr-list-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b>Đánh giá Học lực &amp; Rèn luyện (TT22)</b>
                        <button type="button" className="vt-btn sm" onClick={() => setTab('evaluation')}>Chốt xếp loại</button>
                      </div>
                      <span style={{ fontSize: '0.82rem', color: 'var(--t-ink-muted)' }}>
                        Có thể kéo tự động điểm từ {classExams.length} đề thi của GVBM và tạo tin nhắn Zalo phụ huynh từng em.
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* ==================== 2. ĐIỂM DANH CHUYÊN CẦN ==================== */}
          {tab === 'attendance' && (
            <section className="hr-card">
              <div className="hr-card-head">
                <div>
                  <h3 className="hr-card-title"><IcoCheckSq size={16} /> Điểm danh chuyên cần theo ngày</h3>
                  <p className="hr-card-sub">Chạm 1 nút để đổi trạng thái · Đã ghi nhận {attSummary.daysCount} ngày</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="date"
                    value={attDate}
                    onChange={(e) => setAttDate(e.target.value)}
                    style={{ padding: '0.42rem 0.65rem', borderRadius: 10, border: '1px solid var(--t-border-strong)' }}
                  />
                  <button type="button" className="vt-btn sm" onClick={handleMarkAllPresent}>
                    Tất cả Có mặt
                  </button>
                  <button type="button" className="vt-btn sm primary" onClick={handleSaveAttendance} disabled={busy}>
                    {busy ? 'Đang lưu…' : 'Lưu điểm danh'}
                  </button>
                </div>
              </div>

              <div className="hr-table-wrap">
                <table className="hr-table">
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th>Họ và tên</th>
                      <th>Trạng thái ngày {attDate}</th>
                      <th>Ghi chú / Lý do</th>
                      <th>Tích lũy (CM / P / KP / M)</th>
                      <th>Tỷ lệ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, idx) => {
                      const sid = memberIdOf(m, idx);
                      const cur = attDraft[sid] || { status: 'present', note: '' };
                      const stSum = attSummary.byStudent[sid] || {};
                      return (
                        <tr key={sid}>
                          <td>{idx + 1}</td>
                          <td><b>{memberNameOf(m, idx)}</b></td>
                          <td>
                            <div className="hr-seg">
                              {ATTENDANCE_STATUSES.map((st) => (
                                <button
                                  key={st.key}
                                  type="button"
                                  className={`hr-pill-btn ${cur.status === st.key ? `active ${st.tone}` : ''}`}
                                  onClick={() => setAttDraft((prev) => ({
                                    ...prev,
                                    [sid]: { ...(prev[sid] || {}), status: st.key, name: memberNameOf(m, idx) },
                                  }))}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={cur.note || ''}
                              placeholder="Lý do (nếu vắng/muộn)"
                              onChange={(e) => setAttDraft((prev) => ({
                                ...prev,
                                [sid]: { ...(prev[sid] || {}), note: e.target.value, name: memberNameOf(m, idx) },
                              }))}
                              style={{ width: '100%', minWidth: 140, padding: '0.32rem 0.55rem', borderRadius: 8, border: '1px solid var(--t-border)' }}
                            />
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {stSum.present || 0} / {stSum.excused || 0} / <b style={{ color: stSum.unexcused ? '#dc2626' : undefined }}>{stSum.unexcused || 0}</b> / {stSum.late || 0}
                          </td>
                          <td>
                            <span className={`hr-tag ${stSum.warning ? 'bad' : 'good'}`}>
                              {stSum.rate !== null && stSum.rate !== undefined ? `${stSum.rate}%` : '—'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ==================== 3. NỀ NẾP & THI ĐUA TỔ ==================== */}
          {tab === 'conduct' && (
            <div className="hr-grid-2">
              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title"><IcoShield size={16} /> Ghi nhận nề nếp / việc tốt</h3>
                    <p className="hr-card-sub">Chọn mẫu nhanh hoặc tự nhập số điểm cộng/trừ</p>
                  </div>
                </div>

                <div className="hr-presets">
                  {CONDUCT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`hr-preset-chip ${p.kind}`}
                      onClick={() => { setCondTitle(p.label); setCondPoints(p.points); }}
                    >
                      {p.points > 0 ? `+${p.points}` : p.points} · {p.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleAddConduct} className="hr-list-stack">
                  <div className="hr-form-row">
                    <label className="hr-field">
                      <span>Học sinh</span>
                      <select value={condStudentId} onChange={(e) => setCondStudentId(e.target.value)}>
                        {members.map((m, idx) => (
                          <option key={memberIdOf(m, idx)} value={memberIdOf(m, idx)}>
                            {memberNameOf(m, idx)} ({bundle?.teamMap?.[memberIdOf(m, idx)] || DEFAULT_TEAMS[idx % DEFAULT_TEAMS.length]})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="hr-field">
                      <span>Điểm (+/-)</span>
                      <input type="number" min="-20" max="20" value={condPoints} onChange={(e) => setCondPoints(Number(e.target.value))} />
                    </label>
                    <label className="hr-field">
                      <span>Ngày</span>
                      <input type="date" value={condDate} onChange={(e) => setCondDate(e.target.value)} />
                    </label>
                  </div>
                  <div className="hr-form-row">
                    <label className="hr-field">
                      <span>Nội dung sự việc</span>
                      <input value={condTitle} onChange={(e) => setCondTitle(e.target.value)} placeholder="VD: Đi muộn 10 phút / Giúp bạn học tập..." />
                    </label>
                    <label className="hr-field">
                      <span>Ghi chú (tùy chọn)</span>
                      <input value={condNote} onChange={(e) => setCondNote(e.target.value)} placeholder="Tiết sinh hoạt / GVBM phản ánh..." />
                    </label>
                  </div>
                  <div>
                    <button type="submit" className="vt-btn primary" disabled={busy}>
                      <IcoPlus size={14} /> Ghi vào sổ nề nếp
                    </button>
                  </div>
                </form>

                <div className="hr-card-head" style={{ marginTop: '0.4rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9rem' }}>Nhật ký gần đây ({(bundle?.conduct || []).length})</h4>
                </div>
                <div className="hr-list-stack" style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {(bundle?.conduct || []).length === 0 ? (
                    <span style={{ fontSize: '0.84rem', color: 'var(--t-ink-muted)' }}>Chưa có ghi nhận nề nếp nào.</span>
                  ) : (
                    (bundle?.conduct || []).slice(0, 30).map((log) => (
                      <div key={log.id} className="hr-list-item" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <b>{log.studentName}</b> <span className="hr-tag na">{log.team || 'Tổ'}</span> · {log.title}
                          <div style={{ fontSize: '0.76rem', color: 'var(--t-ink-muted)' }}>
                            {log.date}{log.note ? ` · ${log.note}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className={`hr-tag ${log.points >= 0 ? 'good' : 'bad'}`}>
                            {log.points >= 0 ? `+${log.points}` : log.points}
                          </span>
                          <button
                            type="button"
                            className="vt-icon-btn"
                            title="Xóa ghi nhận"
                            onClick={async () => { await deleteConductLog(activeClass.id, log.id); await reload(); }}
                          >
                            <IcoTrash size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title">Bảng điểm Nề nếp &amp; Phân Tổ</h3>
                    <p className="hr-card-sub">Phân tổ để chấm thi đua và xếp lịch trực nhật nhanh</p>
                  </div>
                  <button type="button" className="vt-btn sm" onClick={handleAutoSplitTeams} disabled={busy}>
                    Tự chia đều 4 Tổ
                  </button>
                </div>

                <div className="hr-table-wrap" style={{ maxHeight: 480, overflowY: 'auto' }}>
                  <table className="hr-table">
                    <thead>
                      <tr>
                        <th>Họ và tên</th>
                        <th>Tổ</th>
                        <th>Cộng / Trừ</th>
                        <th>Tổng điểm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conductSummary.rows.map((r) => (
                        <tr key={r.studentId}>
                          <td><b>{r.studentName}</b></td>
                          <td>
                            <select
                              value={r.team}
                              onChange={(e) => handleChangeStudentTeam(r.studentId, e.target.value)}
                              style={{ padding: '0.24rem 0.45rem', borderRadius: 8, border: '1px solid var(--t-border)' }}
                            >
                              {DEFAULT_TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </td>
                          <td style={{ fontSize: '0.8rem' }}>
                            <span style={{ color: '#047857' }}>+{r.plusPoints}</span> / <span style={{ color: '#dc2626' }}>-{r.minusPoints}</span>
                          </td>
                          <td>
                            <span className={`hr-tag ${r.score >= 100 ? 'good' : r.score >= 90 ? 'ex' : 'bad'}`}>
                              {r.score} đ
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ==================== 4. THU TIỀN & QUỸ LỚP ==================== */}
          {tab === 'fees' && (
            <>
              <div className="hr-kpi-grid">
                <div className="hr-kpi">
                  <span className="hr-kpi-label">Tổng đã thu</span>
                  <span className="hr-kpi-val" style={{ color: '#047857' }}>{formatVnd(feeSummary.totalCollected)}</span>
                  <span className="hr-kpi-sub">Dự kiến: {formatVnd(feeSummary.totalExpected)}</span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label">Còn chưa thu</span>
                  <span className="hr-kpi-val" style={{ color: feeSummary.totalRemaining > 0 ? '#b45309' : undefined }}>
                    {formatVnd(feeSummary.totalRemaining)}
                  </span>
                  <span className="hr-kpi-sub">{feeSummary.campaigns.length} khoản thu đang mở</span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label">Tổng đã chi</span>
                  <span className="hr-kpi-val" style={{ color: '#dc2626' }}>{formatVnd(feeSummary.totalExpenses)}</span>
                  <span className="hr-kpi-sub">{(bundle?.expenses || []).length} phiếu chi</span>
                </div>
                <div className="hr-kpi">
                  <span className="hr-kpi-label">Tồn quỹ hiện tại</span>
                  <span className="hr-kpi-val">{formatVnd(feeSummary.balance)}</span>
                  <span className="hr-kpi-sub">Minh bạch theo từng đợt thu – chi</span>
                </div>
              </div>

              <div className="hr-grid-2">
                <section className="hr-card">
                  <div className="hr-card-head">
                    <h3 className="hr-card-title"><IcoWallet size={16} /> Tạo khoản thu mới</h3>
                  </div>
                  <form onSubmit={handleCreateFee} className="hr-form-row">
                    <label className="hr-field">
                      <span>Tên khoản thu</span>
                      <input value={feeTitle} onChange={(e) => setFeeTitle(e.target.value)} placeholder="VD: Quỹ lớp HK1 / BHYT / Chụp ảnh kỷ yếu" />
                    </label>
                    <label className="hr-field">
                      <span>Mức thu / HS (VNĐ)</span>
                      <input type="number" min="0" step="1000" value={feeAmount} onChange={(e) => setFeeAmount(Number(e.target.value))} />
                    </label>
                    <label className="hr-field">
                      <span>Hạn nộp</span>
                      <input type="date" value={feeDue} onChange={(e) => setFeeDue(e.target.value)} />
                    </label>
                    <button type="submit" className="vt-btn primary" disabled={busy}>+ Tạo khoản thu</button>
                  </form>

                  <div className="hr-list-stack">
                    {feeSummary.campaigns.map((c) => (
                      <div
                        key={c.id}
                        className={`hr-list-item${activeFee?.id === c.id ? ' is-selected' : ''}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setActiveFeeId(c.id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div>
                            <b>{c.title}</b> · <span>{formatVnd(c.amountPerStudent)}/HS</span>
                            <div style={{ fontSize: '0.78rem', color: 'var(--t-ink-muted)' }}>
                              Đã đóng {c.paidCount}/{members.length - c.exemptCount} HS ({c.pct}%) · Thu {formatVnd(c.collected)}
                              {c.dueDate ? ` · Hạn ${c.dueDate}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="vt-icon-btn"
                            title="Xóa khoản thu"
                            onClick={async (ev) => {
                              ev.stopPropagation();
                              await deleteFeeCampaign(activeClass.id, c.id);
                              await reload();
                            }}
                          >
                            <IcoTrash size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="hr-card">
                  <div className="hr-card-head">
                    <h3 className="hr-card-title">Sổ Chi quỹ lớp</h3>
                  </div>
                  <form onSubmit={handleAddExpense} className="hr-form-row">
                    <label className="hr-field">
                      <span>Nội dung chi</span>
                      <input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="VD: Mua hoa 20/11 / Phấn, giấy kiểm tra" />
                    </label>
                    <label className="hr-field">
                      <span>Số tiền (VNĐ)</span>
                      <input type="number" min="0" step="1000" value={expAmount} onChange={(e) => setExpAmount(Number(e.target.value))} />
                    </label>
                    <label className="hr-field">
                      <span>Ngày chi</span>
                      <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
                    </label>
                    <button type="submit" className="vt-btn primary" disabled={busy}>+ Ghi khoản chi</button>
                  </form>

                  <div className="hr-list-stack" style={{ maxHeight: 260, overflowY: 'auto' }}>
                    {(bundle?.expenses || []).length === 0 ? (
                      <span style={{ fontSize: '0.84rem', color: 'var(--t-ink-muted)' }}>Chưa có khoản chi nào.</span>
                    ) : (
                      (bundle?.expenses || []).map((ex) => (
                        <div key={ex.id} className="hr-list-item" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <b>{ex.title}</b>
                            <div style={{ fontSize: '0.76rem', color: 'var(--t-ink-muted)' }}>{ex.date}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="hr-tag bad">- {formatVnd(ex.amount)}</span>
                            <button
                              type="button"
                              className="vt-icon-btn"
                              onClick={async () => { await deleteFundExpense(activeClass.id, ex.id); await reload(); }}
                            >
                              <IcoTrash size={14} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              {activeFee && (
                <section className="hr-card">
                  <div className="hr-card-head">
                    <div>
                      <h3 className="hr-card-title">Danh sách nộp tiền: {activeFee.title}</h3>
                      <p className="hr-card-sub">
                        {formatVnd(activeFee.amountPerStudent)}/HS · Đã thu {formatVnd(activeFee.collected)} / {formatVnd(activeFee.expected)}
                      </p>
                    </div>
                    <button type="button" className="vt-btn sm primary" onClick={() => handleMarkAllPaid(activeFee)}>
                      Đánh dấu cả lớp đã đóng
                    </button>
                  </div>
                  <div className="hr-table-wrap">
                    <table className="hr-table">
                      <thead>
                        <tr>
                          <th>STT</th>
                          <th>Họ và tên</th>
                          <th>Trạng thái đóng tiền</th>
                          <th>Số tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members.map((m, idx) => {
                          const sid = memberIdOf(m, idx);
                          const st = activeFee.payments?.[sid]?.status || 'unpaid';
                          return (
                            <tr key={sid}>
                              <td>{idx + 1}</td>
                              <td><b>{memberNameOf(m, idx)}</b></td>
                              <td>
                                <div className="hr-seg">
                                  {FEE_STATUSES.map((fs) => (
                                    <button
                                      key={fs.key}
                                      type="button"
                                      className={`hr-pill-btn ${st === fs.key ? `active ${fs.tone}` : ''}`}
                                      onClick={() => handleToggleFeeStatus(activeFee, sid, fs.key)}
                                    >
                                      {fs.label}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td>
                                {st === 'paid' ? formatVnd(activeFee.amountPerStudent) : st === 'exempt' ? 'Miễn' : '0 đ'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}

          {/* ==================== 5. LAO ĐỘNG & TRỰC NHẬT ==================== */}
          {tab === 'duties' && (
            <div className="hr-grid-2">
              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title"><IcoBroom size={16} /> Phân công Lao động &amp; Trực nhật</h3>
                    <p className="hr-card-sub">Chọn nhanh theo Tổ hoặc tick từng học sinh</p>
                  </div>
                </div>
                <form onSubmit={handleCreateDuty} className="hr-list-stack">
                  <div className="hr-form-row">
                    <label className="hr-field">
                      <span>Loại công việc</span>
                      <select value={dutyType} onChange={(e) => setDutyType(e.target.value)}>
                        {DUTY_TYPES.map((dt) => <option key={dt.key} value={dt.key}>{dt.label}</option>)}
                      </select>
                    </label>
                    <label className="hr-field">
                      <span>Ngày thực hiện</span>
                      <input type="date" value={dutyDate} onChange={(e) => setDutyDate(e.target.value)} />
                    </label>
                  </div>
                  <label className="hr-field">
                    <span>Nội dung cụ thể</span>
                    <input value={dutyTitle} onChange={(e) => setDutyTitle(e.target.value)} placeholder="VD: Trực nhật tuần 12 / Lao động dọn bồn hoa sân trường" />
                  </label>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Chọn nhanh:</span>
                    {[...DEFAULT_TEAMS, 'ALL'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`hr-pill-btn ${dutyTeam === t ? 'active ex' : ''}`}
                        onClick={() => assignTeamToDuty(t)}
                      >
                        {t === 'ALL' ? 'Cả lớp' : t}
                      </button>
                    ))}
                  </div>
                  <div className="hr-chip-check-grid">
                    {members.map((m, idx) => {
                      const sid = memberIdOf(m, idx);
                      const on = dutySelectedIds.includes(sid);
                      return (
                        <button
                          key={sid}
                          type="button"
                          className={`hr-chip-check${on ? ' on' : ''}`}
                          onClick={() => setDutySelectedIds((prev) => (on ? prev.filter((x) => x !== sid) : [...prev, sid]))}
                        >
                          {memberNameOf(m, idx)}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <button type="submit" className="vt-btn primary" disabled={busy}>+ Giao lịch trực / lao động</button>
                  </div>
                </form>
              </section>

              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title">Lịch đã phân công ({(bundle?.duties || []).length})</h3>
                    <p className="hr-card-sub">
                      Tỷ lệ hoàn thành: {dutySummary.completionRate !== null ? `${dutySummary.completionRate}%` : 'Chưa chấm'}
                    </p>
                  </div>
                </div>
                <div className="hr-list-stack" style={{ maxHeight: 520, overflowY: 'auto' }}>
                  {(bundle?.duties || []).length === 0 ? (
                    <span style={{ fontSize: '0.84rem', color: 'var(--t-ink-muted)' }}>Chưa có lịch trực nhật / lao động nào.</span>
                  ) : (
                    (bundle?.duties || []).map((d) => (
                      <div key={d.id} className="hr-list-item">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div>
                            <b>{d.title}</b>
                            <div style={{ fontSize: '0.76rem', color: 'var(--t-ink-muted)' }}>
                              {d.date} · {DUTY_TYPES.find((x) => x.key === d.type)?.label || d.type} · {d.studentIds?.length || 0} HS
                            </div>
                          </div>
                          <button
                            type="button"
                            className="vt-icon-btn"
                            onClick={async () => { await deleteDutyItem(activeClass.id, d.id); await reload(); }}
                          >
                            <IcoTrash size={14} />
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          {(d.studentIds || []).map((sid) => {
                            const mIdx = members.findIndex((m, idx) => memberIdOf(m, idx) === sid);
                            const sName = mIdx >= 0 ? memberNameOf(members[mIdx], mIdx) : sid;
                            const st = d.memberStatuses?.[sid] || 'pending';
                            return (
                              <div key={sid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
                                <span>{sName}</span>
                                <div className="hr-seg">
                                  {DUTY_STATUSES.map((ds) => (
                                    <button
                                      key={ds.key}
                                      type="button"
                                      className={`hr-pill-btn ${st === ds.key ? `active ${ds.tone}` : ''}`}
                                      onClick={() => handleDutyMemberStatus(d, sid, ds.key)}
                                    >
                                      {ds.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ==================== 6. PHONG TRÀO VH - VN - TT ==================== */}
          {tab === 'activities' && (
            <div className="hr-grid-2">
              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title"><IcoTrophy size={16} /> Ghi nhận Phong trào VH – VN – TT</h3>
                    <p className="hr-card-sub">Theo dõi đội văn nghệ, thể thao, văn hóa, hoạt động Đoàn/Đội</p>
                  </div>
                </div>
                <form onSubmit={handleCreateActivity} className="hr-list-stack">
                  <div className="hr-form-row">
                    <label className="hr-field">
                      <span>Nhóm phong trào</span>
                      <select value={actCategory} onChange={(e) => setActCategory(e.target.value)}>
                        {ACTIVITY_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                      </select>
                    </label>
                    <label className="hr-field">
                      <span>Ngày diễn ra</span>
                      <input type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} />
                    </label>
                  </div>
                  <label className="hr-field">
                    <span>Tên phong trào / hội thi</span>
                    <input value={actTitle} onChange={(e) => setActTitle(e.target.value)} placeholder="VD: Hội diễn văn nghệ 20/11 / Giải bóng đá cấp trường" />
                  </label>
                  <div className="hr-form-row">
                    <label className="hr-field">
                      <span>Kết quả / Thành tích</span>
                      <input value={actAward} onChange={(e) => setActAward(e.target.value)} placeholder="VD: Giải Nhì toàn trường" />
                    </label>
                    <label className="hr-field">
                      <span>Điểm cộng rèn luyện</span>
                      <input type="number" min="0" max="20" value={actBonus} onChange={(e) => setActBonus(Number(e.target.value))} />
                    </label>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Học sinh tham gia ({actParticipants.length}/{members.length})</span>
                      <button
                        type="button"
                        className="hr-pill-btn"
                        onClick={() => setActParticipants(
                          actParticipants.length === members.length ? [] : members.map((m, idx) => memberIdOf(m, idx))
                        )}
                      >
                        {actParticipants.length === members.length ? 'Bỏ chọn tất cả' : 'Chọn cả lớp'}
                      </button>
                    </div>
                    <div className="hr-chip-check-grid">
                      {members.map((m, idx) => {
                        const sid = memberIdOf(m, idx);
                        const on = actParticipants.includes(sid);
                        return (
                          <button
                            key={sid}
                            type="button"
                            className={`hr-chip-check${on ? ' on' : ''}`}
                            onClick={() => setActParticipants((prev) => (on ? prev.filter((x) => x !== sid) : [...prev, sid]))}
                          >
                            {memberNameOf(m, idx)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <button type="submit" className="vt-btn primary" disabled={busy}>+ Lưu phong trào</button>
                  </div>
                </form>
              </section>

              <section className="hr-card">
                <div className="hr-card-head">
                  <div>
                    <h3 className="hr-card-title">Danh sách phong trào ({(bundle?.activities || []).length})</h3>
                    <p className="hr-card-sub">{activitySummary.activeStudents} HS đã tham gia phong trào</p>
                  </div>
                </div>
                <div className="hr-list-stack" style={{ maxHeight: 500, overflowY: 'auto' }}>
                  {(bundle?.activities || []).length === 0 ? (
                    <span style={{ fontSize: '0.84rem', color: 'var(--t-ink-muted)' }}>Chưa có phong trào nào được ghi nhận.</span>
                  ) : (
                    (bundle?.activities || []).map((act) => (
                      <div key={act.id} className="hr-list-item">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div>
                            <span className="hr-tag ex" style={{ marginRight: 6 }}>
                              {ACTIVITY_CATEGORIES.find((c) => c.key === act.category)?.label || act.category}
                            </span>
                            <b>{act.title}</b>
                            <div style={{ fontSize: '0.78rem', color: 'var(--t-ink-muted)', marginTop: 3 }}>
                              {act.date} · {act.participants?.length || 0} HS tham gia
                              {act.award ? ` · Thành tích: ${act.award}` : ''}
                              {act.bonusPoints ? ` · +${act.bonusPoints}đ rèn luyện` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="vt-icon-btn"
                            onClick={async () => { await deleteActivityItem(activeClass.id, act.id); await reload(); }}
                          >
                            <IcoTrash size={14} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {/* ==================== 7. HỌC LỰC & HẠNH KIỂM (TT22) ==================== */}
          {tab === 'evaluation' && (
            <section className="hr-card">
              <div className="hr-card-head">
                <div>
                  <h3 className="hr-card-title"><IcoAward size={16} /> Tổng hợp Học lực &amp; Hạnh kiểm (Thông tư 22)</h3>
                  <p className="hr-card-sub">
                    GVBM phụ trách giao đề &amp; chấm điểm từng môn · GVCN tổng hợp đa môn, đánh giá rèn luyện &amp; gửi phụ huynh
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    value={termKey}
                    onChange={(e) => setTermKey(e.target.value)}
                    style={{ padding: '0.42rem 0.65rem', borderRadius: 10, border: '1px solid var(--t-border-strong)', fontWeight: 700 }}
                  >
                    <option value="hk1">Học kỳ I</option>
                    <option value="hk2">Học kỳ II</option>
                    <option value="cn">Cả năm</option>
                  </select>
                  <button type="button" className="vt-btn sm" onClick={handleSyncExamScoresToEval}>
                    Kéo điểm từ GVBM ({classExams.length} đề)
                  </button>
                  <button type="button" className="vt-btn sm" onClick={handleAutoComments}>
                    Gợi ý xếp loại &amp; nhận xét
                  </button>
                  <button type="button" className="vt-btn sm primary" onClick={handleSaveEvaluations} disabled={busy}>
                    {busy ? 'Đang lưu…' : 'Lưu bảng đánh giá'}
                  </button>
                </div>
              </div>

              <div className="hr-table-wrap">
                <table className="hr-table">
                  <thead>
                    <tr>
                      <th>Học sinh</th>
                      {(evalDraft.subjects || []).map((subj) => (
                        <th key={subj}>{subj}</th>
                      ))}
                      <th>ĐTB</th>
                      <th>Học lực TT22</th>
                      <th>Rèn luyện (Hạnh kiểm)</th>
                      <th>Nhận xét học bạ</th>
                      <th>Phụ huynh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, idx) => {
                      const sid = memberIdOf(m, idx);
                      const stEval = evalDraft.students?.[sid] || {};
                      const scores = stEval.scores || {};
                      const acadAuto = computeTT22AcademicRank(scores);
                      const att = attSummary.byStudent[sid] || {};
                      const cond = conductSummary.byStudent[sid] || {};
                      const act = activitySummary.byStudent[sid] || {};
                      const duty = dutySummary.byStudent[sid] || {};
                      const condAuto = suggestTT22ConductRank({
                        unexcusedAbsences: att.unexcused || 0,
                        lateCount: att.late || 0,
                        conductScore: cond.score ?? 100,
                        activityCount: act.count || 0,
                        dutyAbsent: duty.absent || 0,
                      });
                      const acadValue = stEval.academicRank || acadAuto.key || '';
                      const condValue = stEval.conductRank || condAuto.key || 'tot';

                      return (
                        <tr key={sid}>
                          <td style={{ minWidth: 150 }}>
                            <b>{memberNameOf(m, idx)}</b>
                            <div style={{ fontSize: '0.73rem', color: 'var(--t-ink-muted)' }}>
                              Nề nếp {cond.score ?? 100}đ · KP {att.unexcused || 0} · PT {act.count || 0}
                            </div>
                          </td>
                          {(evalDraft.subjects || []).map((subj) => (
                            <td key={subj}>
                              <input
                                type="number"
                                min="0"
                                max="10"
                                step="0.1"
                                className="hr-score-mini"
                                value={scores[subj] ?? ''}
                                placeholder="—"
                                onChange={(e) => handleScoreCellChange(sid, subj, e.target.value)}
                              />
                            </td>
                          ))}
                          <td><b>{acadAuto.avg !== null ? acadAuto.avg.toFixed(1) : '—'}</b></td>
                          <td>
                            <select
                              value={acadValue}
                              onChange={(e) => handleStudentEvalField(sid, 'academicRank', e.target.value)}
                              style={{ padding: '0.26rem 0.45rem', borderRadius: 8, border: '1px solid var(--t-border)' }}
                            >
                              <option value="">Tự động ({acadAuto.label})</option>
                              {TT22_ACADEMIC_LEVELS.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
                            </select>
                          </td>
                          <td>
                            <select
                              value={condValue}
                              onChange={(e) => handleStudentEvalField(sid, 'conductRank', e.target.value)}
                              title={condAuto.reasons.join(' · ')}
                              style={{ padding: '0.26rem 0.45rem', borderRadius: 8, border: '1px solid var(--t-border)' }}
                            >
                              {TT22_CONDUCT_LEVELS.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
                            </select>
                          </td>
                          <td>
                            <input
                              type="text"
                              value={stEval.comment || ''}
                              placeholder="Nhận xét cuối kỳ..."
                              onChange={(e) => handleStudentEvalField(sid, 'comment', e.target.value)}
                              style={{ minWidth: 190, padding: '0.28rem 0.5rem', borderRadius: 8, border: '1px solid var(--t-border)' }}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="vt-btn sm"
                              onClick={() => { setParentModalStudent(m); setCopiedParentMsg(false); }}
                            >
                              <IcoMessage size={13} /> Zalo PH
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* MODAL TIN NHẮN ZALO PHỤ HUYNH */}
      {parentModalStudent && (
        <div
          className="hr-modal-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && setParentModalStudent(null)}
        >
          <div className="hr-modal" role="dialog" aria-modal="true" aria-label="Tin nhắn Zalo Phụ huynh">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Sổ liên lạc Zalo: {memberNameOf(parentModalStudent, 0)}</h3>
              <button type="button" className="vt-btn sm" onClick={() => setParentModalStudent(null)}>Đóng</button>
            </div>
            <div className="hr-seg">
              {[
                { key: 'gentle', label: 'Thân thiện & Đồng hành' },
                { key: 'formal', label: 'Trang trọng (Thông báo)' },
                { key: 'urgent', label: 'Nhắc nhở gấp' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`hr-pill-btn ${parentTone === t.key ? 'active ex' : ''}`}
                  onClick={() => setParentTone(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <textarea
              readOnly
              rows={10}
              value={parentPreviewText}
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 12,
                border: '1px solid var(--t-border-strong)',
                background: 'var(--t-surface-2, #f8fafc)',
                color: 'var(--t-ink)',
                fontFamily: 'inherit',
                fontSize: '0.88rem',
                lineHeight: 1.5,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="vt-btn primary" onClick={copyParentMessage}>
                {copiedParentMsg ? 'Đã sao chép!' : 'Sao chép gửi Zalo Phụ huynh'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
