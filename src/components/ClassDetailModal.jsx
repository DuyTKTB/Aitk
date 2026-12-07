/* ============================================================
   ClassDetailModal.jsx — Modal chi tiết lớp học (Vitality) v3
   ------------------------------------------------------------
   v3:
     • Tab "Xin thi lại" có ô ghi chú khi duyệt / từ chối.
     • Lịch sử yêu cầu (đã duyệt, từ chối, đã dùng).
     • Chỉ dùng SVG, không emoji.
   ============================================================ */
import { useMemo, useState, useEffect, useCallback } from 'react';
import { getSubmissionsByExam } from '../lib/classroom.js';
import { Avatar, Donut, TrendChart } from './DashShell.jsx';
import StudentModal from './StudentModal.jsx';
import SubjectTeacherPanel from './teacher/SubjectTeacherPanel.jsx';
import LearningAnalytics from './teacher/LearningAnalytics.jsx';
import TeacherVipLock from './teacher/TeacherVipLock.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { useTeacherPro } from '../hooks/useTeacherPro.js';
import { resolveEntitlements } from '../lib/entitlements.js';
import {
  CLASS_GRADE_OPTIONS,
  CLASS_SUBJECT_OPTIONS,
  getSchoolYearOptions,
} from '../lib/classRosterParser.js';
import { HOMEROOM_MULTI_SUBJECT } from '../lib/teacherPreferences.js';
import '../styles/class-detail.css';

const Svg = ({ size = 18, sw = 1.8, children, title }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : 'true'}
    focusable="false"
  >
    {children}
  </svg>
);

const IconClose = (p) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
const IconUsers = (p) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M2.5 20c.6-3.4 3.3-5.5 6.5-5.5S15 16.6 15.6 20" />
    <circle cx="17" cy="9" r="2.6" />
    <path d="M16 14.5c2.4.3 4.3 2.1 4.8 4.8" />
  </Svg>
);
const IconBook = (p) => (
  <Svg {...p}>
    <path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z" />
    <path d="M4 20a2 2 0 0 0 2 1h13v-3" />
    <path d="M8 7h7" />
  </Svg>
);
const IconGrid = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </Svg>
);
const IconTable = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18M9 4v16M15 4v16" />
  </Svg>
);
const IconSearch = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </Svg>
);
const IconDownload = (p) => (
  <Svg {...p}>
    <path d="M12 4v12M7 11l5 5 5-5" />
    <path d="M4 20h16" />
  </Svg>
);
const IconCheck = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l3 3 5-6" />
  </Svg>
);
const IconAlert = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5" />
    <circle cx="12" cy="16.2" r=".6" fill="currentColor" />
  </Svg>
);
const IconTrendUp = (p) => (
  <Svg {...p}>
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M14 7h7v7" />
  </Svg>
);
const IconChevron = (p) => <Svg {...p}><path d="M9 6l6 6-6 6" /></Svg>;
const IconUserPlus = (p) => (
  <Svg {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <line x1="20" y1="8" x2="20" y2="14" />
    <line x1="23" y1="11" x2="17" y2="11" />
  </Svg>
);
const IconX = (p) => (
  <Svg {...p}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </Svg>
);
const IconBell = (p) => (
  <Svg {...p}>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Svg>
);
const IconUnlock = (p) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 7.464-2" />
  </Svg>
);
const IconLock = (p) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);
const IconTrash = (p) => (
  <Svg {...p}>
    <path d="M4 7h16M10 11v6M14 11v6" />
    <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
    <path d="M9 7V4h6v3" />
  </Svg>
);
const IconCopy = (p) => (
  <Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </Svg>
);
const IconQr = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="M14 14h3v3h-3zM17 20h4v-3M20 14v1" />
  </Svg>
);
const IconShield = (p) => (
  <Svg {...p}>
    <path d="M12 3l7 3v5c0 4.6-2.9 8.4-7 10-4.1-1.6-7-5.4-7-10V6z" />
    <path d="M9.5 12l1.8 1.8 3.4-3.6" />
  </Svg>
);

export function formatClassBadge(name = '') {
  const cleaned = String(name || '').replace(/^lớp\s+/i, '').trim();
  if (!cleaned) return '?';
  const compact = cleaned.replace(/\s+/g, '');
  if (compact.length <= 4) return compact.toUpperCase();
  const words = cleaned.split(/[\s\-–—/·]+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words[0] && /^\d{1,2}[A-Za-z0-9]{1,3}$/.test(words[0])) {
    return words[0].toUpperCase();
  }
  if (words.length >= 2) {
    return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }
  return compact.slice(0, 3).toUpperCase();
}

const tsMs = (v) => {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v?.toMillis === 'function') return v.toMillis();
  if (v?.seconds) return v.seconds * 1000;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? 0 : t;
};

const fmtDate = (t) => {
  if (!t) return '—';
  const d = new Date(tsMs(t));
  return d.toLocaleDateString('vi-VN') + ' ' +
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

const fmtTime = (sec) => {
  const t = Math.round(Number(sec) || 0);
  if (!t) return '—';
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  if (h > 0) return `${h}h${String(m).padStart(2, '0')}p`;
  return `${m}p${String(t % 60).padStart(2, '0')}s`;
};

const pctOf = (sub) => {
  if (!sub) return 0;
  if (typeof sub.percentage === 'number' && !Number.isNaN(sub.percentage)) return Math.round(sub.percentage);
  if (sub.totalPoints > 0 && typeof sub.score === 'number' && !Number.isNaN(sub.score)) {
    return Math.round((sub.score / sub.totalPoints) * 100);
  }
  if (sub.totalQuestions > 0 && typeof sub.correctCount === 'number' && !Number.isNaN(sub.correctCount)) {
    return Math.round((sub.correctCount / sub.totalQuestions) * 100);
  }
  const n = Number(sub.score);
  return Number.isNaN(n) ? 0 : Math.round(n);
};

export function buildTrendPoints(exams = [], submissionsMap = {}) {
  return (exams || [])
    .filter((ex) => (submissionsMap[ex.id] || []).length > 0)
    .slice(-7)
    .map((ex) => {
      const subs = submissionsMap[ex.id] || [];
      const scores = subs.map(pctOf);
      const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      return { label: ex.title, value: avg };
    });
}

const timeAgoShort = (t) => {
  const ms = Date.now() - tsMs(t);
  if (ms < 60e3) return 'vừa xong';
  const m = Math.floor(ms / 60e3);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return new Date(tsMs(t)).toLocaleDateString('vi-VN');
};

export default function ClassDetailModal({
  classInfo,
  exams = [],
  initialTab = 'overview',
  initialSubmissionsMap = null,
  isTeacherVip = undefined,
  onRequestUpgrade = null,
  onClose,
  onExportCsv,
  onExportRoster,
  onOpenExam,
  onApprove,
  onReject,
  onApproveAll,
  onToggleApproval,
  onRemoveMember,
  retryRequests = [],
  allowances = {},
  onApproveRetry,
  onDenyRetry,
  onToggleAllowance,
  onRename,
  onUpdateClass,
  onRegenKey,
  onDeleteClass,
  onShareKey,
  onOpenHomeroom,
  onCreateExamForClass,
  onStartExamSession,
  onEditExam,
  onExamDetail,
}) {
  const { user, tier } = useAuth();
  const pro = useTeacherPro();
  const vipUnlocked = typeof isTeacherVip === 'boolean'
    ? isTeacherVip
    : resolveEntitlements({ user, pro, tier, userRole: 'teacher' }).isTeacherVip;
  const isClassOwner = !classInfo?._linked && (!classInfo?.teacherId || !user?.uid || classInfo.teacherId === user.uid);
  const isHomeroomOwned = isClassOwner && classInfo?.classRole !== 'subject';
  const isSelfSubjectOwned = isClassOwner && classInfo?.classRole === 'subject';
  const mapInitialTab = (t) => {
    if (t === 'pending' || t === 'retry') return 'members';
    if (t === 'analytics') return 'scores';
    if (!isHomeroomOwned && t === 'teachers') return 'overview';
    if (!isClassOwner && t === 'settings') return 'overview';
    return t || 'overview';
  };
  const [tab, setTab] = useState(() => mapInitialTab(initialTab));
  const [peopleSubTab, setPeopleSubTab] = useState(() => (
    initialTab === 'pending' && isClassOwner ? 'pending' : initialTab === 'retry' ? 'retry' : 'roster'
  ));
  const [scoreSubTab, setScoreSubTab] = useState(() => (
    initialTab === 'analytics' ? 'ai' : 'matrix'
  ));
  const [copiedKey, setCopiedKey] = useState(false);
  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('all');
  const [memberSort, setMemberSort] = useState('score_desc');
  const [examSearch, setExamSearch] = useState('');
  const [copiedExamId, setCopiedExamId] = useState(null);
  const [scoreSearch, setScoreSearch] = useState('');
  const [submissionsMap, setSubmissionsMap] = useState(() => initialSubmissionsMap || {});
  const [loadingSubs, setLoadingSubs] = useState(!initialSubmissionsMap);
  const [openStudent, setOpenStudent] = useState(null);

  const [retryNote, setRetryNote] = useState({});
  const [retryActioning, setRetryActioning] = useState(null);
  const [renameVal, setRenameVal] = useState(classInfo?.name || '');
  const [roleVal, setRoleVal] = useState(classInfo?.classRole === 'subject' ? 'subject' : 'homeroom');
  const [subjectVal, setSubjectVal] = useState(() => {
    const s = String(classInfo?.subject || '').trim();
    if (!s) return classInfo?.classRole === 'subject' ? '' : HOMEROOM_MULTI_SUBJECT;
    if (s === HOMEROOM_MULTI_SUBJECT || CLASS_SUBJECT_OPTIONS.includes(s)) return s;
    return '__custom__';
  });
  const [customSubjectVal, setCustomSubjectVal] = useState(() => {
    const s = String(classInfo?.subject || '').trim();
    if (!s || s === HOMEROOM_MULTI_SUBJECT || CLASS_SUBJECT_OPTIONS.includes(s)) return '';
    return s;
  });
  const [gradeVal, setGradeVal] = useState(classInfo?.grade ? String(classInfo.grade) : '');
  const [yearVal, setYearVal] = useState(classInfo?.schoolYear || '');
  const [savingSettings, setSavingSettings] = useState(false);

  const schoolYearChoices = useMemo(() => {
    const base = getSchoolYearOptions();
    if (classInfo?.schoolYear && !base.includes(classInfo.schoolYear)) {
      return [classInfo.schoolYear, ...base];
    }
    return base;
  }, [classInfo?.schoolYear]);

  useEffect(() => {
    setRenameVal(classInfo?.name || '');
    const nextRole = classInfo?.classRole === 'subject' ? 'subject' : 'homeroom';
    setRoleVal(nextRole);
    const s = String(classInfo?.subject || '').trim();
    if (!s) {
      setSubjectVal(nextRole === 'subject' ? '' : HOMEROOM_MULTI_SUBJECT);
      setCustomSubjectVal('');
    } else if (s === HOMEROOM_MULTI_SUBJECT || CLASS_SUBJECT_OPTIONS.includes(s)) {
      setSubjectVal(s);
      setCustomSubjectVal('');
    } else {
      setSubjectVal('__custom__');
      setCustomSubjectVal(s);
    }
    setGradeVal(classInfo?.grade ? String(classInfo.grade) : '');
    setYearVal(classInfo?.schoolYear || '');
  }, [classInfo?.id, classInfo?.name, classInfo?.classRole, classInfo?.subject, classInfo?.grade, classInfo?.schoolYear]);

  const members = classInfo?.members || [];
  const pending = classInfo?.pendingMembers || [];
  const pendingRetry = useMemo(
    () => (retryRequests || []).filter((r) => r.status === 'pending'),
    [retryRequests]
  );
  const historyRetry = useMemo(
    () => (retryRequests || []).filter((r) => r.status !== 'pending').slice(0, 30),
    [retryRequests]
  );

  const loadSubmissions = useCallback(async () => {
    if (!exams.length) { setLoadingSubs(false); return; }
    setLoadingSubs(true);
    try {
      const map = {};
      await Promise.all(exams.map(async (ex) => {
        try {
          const subs = await getSubmissionsByExam(ex.id);
          map[ex.id] = subs || [];
        } catch {
          map[ex.id] = [];
        }
      }));
      setSubmissionsMap(map);
    } catch (e) {
      console.warn('[ClassDetailModal] load submissions lỗi:', e);
    } finally {
      setLoadingSubs(false);
    }
  }, [exams]);

  useEffect(() => { loadSubmissions(); }, [loadSubmissions]);

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape' && !openStudent) onClose?.(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, openStudent]);

  const classStats = useMemo(() => {
    const allSubs = Object.values(submissionsMap).flat();
    const totalExams = exams.length;
    const totalStudents = members.length;
    const totalSubs = allSubs.length;

    const scores = allSubs
      .filter((s) => s.totalPoints > 0)
      .map((s) => (s.score / s.totalPoints) * 100);
    const avgScore = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

    const passed = scores.filter((s) => s >= 50).length;
    const passRate = scores.length ? Math.round((passed / scores.length) * 100) : 0;

    const activeStudentIds = new Set(allSubs.map((s) => s.studentId));
    const completedRate = totalStudents
      ? Math.round((activeStudentIds.size / totalStudents) * 100)
      : 0;

    const examsWithSubsCount = exams.filter((ex) => (submissionsMap[ex.id] || []).length > 0).length;
    const totalViolations = allSubs.reduce((sum, s) => sum + (s.violationCount || 0), 0);

    return {
      totalExams,
      totalStudents,
      totalSubs,
      examsWithSubsCount,
      avgScore,
      passRate,
      completedRate,
      totalViolations,
    };
  }, [submissionsMap, exams, members.length]);

  const studentsStats = useMemo(() => {
    return members.map((m) => {
      const mySubs = [];
      exams.forEach((ex) => {
        const subs = submissionsMap[ex.id] || [];
        const mySubsForExam = subs.filter((s) => s.studentId === m.id);
        mySubsForExam.forEach((sub) => {
          mySubs.push({
            ...sub,
            examTitle: ex.title,
            examId: ex.id,
            examDuration: ex.duration,
          });
        });
      });

      const doneCount = mySubs.length;
      const scores = mySubs.map(pctOf);
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

      const totalViolations = mySubs.reduce((sum, s) => sum + (s.violationCount || 0), 0);
      const lastSub = mySubs.reduce((latest, s) => {
        const t = tsMs(s.submittedAt);
        return t > tsMs(latest?.submittedAt) ? s : latest;
      }, null);

      return {
        ...m,
        doneCount,
        totalExams: exams.length,
        avgScore: avg,
        totalViolations,
        lastSubAt: lastSub?.submittedAt,
        submissions: mySubs,
      };
    });
  }, [members, exams, submissionsMap]);

  const filteredStudents = useMemo(() => {
    let list = studentsStats;

    if (memberFilter === 'done') list = list.filter((s) => s.doneCount > 0);
    else if (memberFilter === 'no-do') list = list.filter((s) => s.doneCount === 0);
    else if (memberFilter === 'perfect') list = list.filter((s) => s.doneCount === s.totalExams && s.totalExams > 0);

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        String(s.sbd || s.studentCode || s.code || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (memberSort === 'name_asc') {
        return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
      }
      if (memberSort === 'viol_desc') {
        return (b.totalViolations || 0) - (a.totalViolations || 0) || (b.avgScore || 0) - (a.avgScore || 0);
      }
      if (memberSort === 'score_asc') {
        if (a.avgScore == null && b.avgScore != null) return 1;
        if (b.avgScore == null && a.avgScore != null) return -1;
        return (a.avgScore || 0) - (b.avgScore || 0);
      }
      if (a.avgScore == null && b.avgScore != null) return 1;
      if (b.avgScore == null && a.avgScore != null) return -1;
      return (b.avgScore || 0) - (a.avgScore || 0);
    });
  }, [studentsStats, memberFilter, search, memberSort]);

  const filteredClassExams = useMemo(() => {
    const kw = examSearch.trim().toLowerCase();
    if (!kw) return exams;
    return exams.filter((ex) => `${ex.title || ''} ${ex.subject || ''}`.toLowerCase().includes(kw));
  }, [exams, examSearch]);

  const filteredMatrixStudents = useMemo(() => {
    const kw = scoreSearch.trim().toLowerCase();
    if (!kw) return studentsStats;
    return studentsStats.filter((s) => (s.name || '').toLowerCase().includes(kw));
  }, [studentsStats, scoreSearch]);

  const copyExamLink = (ex) => {
    if (!ex?.token) return;
    const link = `${window.location.origin}${window.location.pathname}#exam/${ex.token}`;
    try { navigator.clipboard?.writeText(link); } catch { /* */ }
    setCopiedExamId(ex.id);
    setTimeout(() => setCopiedExamId((cur) => (cur === ex.id ? null : cur)), 1800);
  };

  const trendPoints = useMemo(
    () => buildTrendPoints(exams, submissionsMap),
    [exams, submissionsMap],
  );

  const classBadge = useMemo(() => formatClassBadge(classInfo?.name), [classInfo?.name]);
  const unattemptedCount = useMemo(
    () => studentsStats.filter((s) => s.doneCount === 0).length,
    [studentsStats],
  );
  const emptyQuestionExamsCount = useMemo(
    () => exams.filter((ex) => (ex.questions?.length || 0) === 0).length,
    [exams],
  );

  const interactiveTileProps = (action) => ({
    role: 'button',
    tabIndex: 0,
    onClick: action,
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        action();
      }
    },
  });

  const TABS = [
    { key: 'overview', label: 'Tổng quan', Icon: IconGrid },
    {
      key: 'members',
      label: 'Học sinh',
      Icon: IconUsers,
      badge: members.length,
      alertBadge: (isClassOwner ? pending.length : 0) + pendingRetry.length,
    },
    { key: 'exams', label: 'Đề thi', Icon: IconBook, badge: exams.length },
    { key: 'scores', label: 'Bảng điểm & AI', Icon: IconTable },
    ...(isHomeroomOwned ? [
      { key: 'teachers', label: 'GV bộ môn', Icon: IconUserPlus },
    ] : []),
    ...(isClassOwner ? [
      { key: 'settings', label: 'Cài đặt', Icon: IconLock },
    ] : []),
  ];

  const handleCopyClassKey = async () => {
    if (!classInfo?.key) return;
    try {
      await navigator.clipboard.writeText(classInfo.key);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1500);
    } catch { /* ignore */ }
  };

  const handleRetryAction = async (r, action) => {
    setRetryActioning(r.id);
    try {
      const note = (retryNote[r.id] || '').trim();
      if (action === 'approve') {
        await onApproveRetry?.(r, note);
      } else {
        await onDenyRetry?.(r, note);
      }
      setRetryNote((prev) => {
        const next = { ...prev };
        delete next[r.id];
        return next;
      });
    } finally {
      setRetryActioning(null);
    }
  };

  return (
    <div
      className="t-shell cd-fullscreen-shell"
    >
      <div className="cd-modal vt-modal xl cd-fullscreen-page" role="dialog" aria-modal="true" aria-label={`Chi tiết lớp ${classInfo?.name}`}>
        <header className="cd-head">
          <button
            type="button"
            className="cd-back-btn"
            onClick={onClose}
            title="Quay lại danh sách lớp"
            aria-label="Quay lại"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <span className={`cd-head-avatar${classBadge.length >= 3 ? ' is-long' : ''}`}>
            {classBadge}
          </span>
          <div className="cd-head-info">
            <div className="cd-head-title-row">
              <h2>{classInfo?.name || 'Lớp học'}</h2>
              {(classInfo?.subject || classInfo?.grade || classInfo?.schoolYear) && (
                <span className="cd-subject-pill">
                  {[
                    classInfo?.subject,
                    classInfo?.grade ? `Khối ${classInfo.grade}` : '',
                    classInfo?.schoolYear,
                  ].filter(Boolean).join(' · ')}
                </span>
              )}
              {classInfo?.key && (
                <button
                  type="button"
                  className={`cd-key-pill${copiedKey ? ' copied' : ''}`}
                  onClick={handleCopyClassKey}
                  title="Bấm để sao chép mã lớp"
                >
                  <span><b>{classInfo.key}</b></span>
                  <small>
                    {copiedKey ? <IconCheck size={12} /> : <IconCopy size={12} />}
                    {copiedKey ? 'Đã chép' : 'Sao chép'}
                  </small>
                </button>
              )}
            </div>
            <p>
              {isSelfSubjectOwned ? 'GV Bộ môn: ' : 'GVCN: '}
              <b>{classInfo?.teacherName || 'Giáo viên'}</b>
              {isSelfSubjectOwned ? ' · Nhóm Bộ môn tự tạo' : (!classInfo?._linked ? ' · Lớp Chủ nhiệm' : ' · Lớp Liên kết GVBM')}
              {` · ${members.length} học sinh · ${exams.length} đề`}
              {classInfo?.description ? ` · ${classInfo.description}` : ''}
            </p>
          </div>
          <div className="cd-head-actions">
            {isClassOwner && classInfo?.classRole !== 'subject' && onOpenHomeroom && (
              <button
                type="button"
                className="cd-action-btn"
                onClick={() => { onClose?.(); onOpenHomeroom(classInfo); }}
                title="Mở Sổ Chủ nhiệm: Điểm danh, Nề nếp, Thu tiền, Lao động, Phong trào, Hạnh kiểm"
              >
                <IconShield size={14} /> <span>Sổ GVCN</span>
              </button>
            )}
            {isClassOwner && onShareKey && (
              <button
                type="button"
                className="cd-action-btn"
                onClick={() => onShareKey(classInfo)}
                title="Mở mã QR tham gia lớp"
              >
                <IconQr size={14} /> <span>Mã QR</span>
              </button>
            )}
            {onExportCsv && (
              <button
                type="button"
                className="cd-action-btn"
                onClick={() => onExportCsv(classInfo, exams, submissionsMap)}
                title="Xuất bảng điểm lớp ra Excel (.xlsx)"
              >
                <IconDownload size={14} /> <span>Xuất Excel</span>
              </button>
            )}
            <button type="button" className="cd-close" onClick={onClose} aria-label="Đóng">
              <IconClose size={18} />
            </button>
          </div>
        </header>

        <nav className="cd-tabs" role="tablist">
          {TABS.map((t) => {
            const I = t.Icon;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                className={'cd-tab' + (tab === t.key ? ' on' : '')}
                onClick={() => setTab(t.key)}
              >
                <I size={15} />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <em>{t.badge}</em>
                )}
                {t.alertBadge > 0 && (
                  <em className="danger">
                    {t.alertBadge}
                  </em>
                )}
              </button>
            );
          })}
        </nav>

        <div className="cd-body">
          {tab === 'teachers' && isHomeroomOwned && (
            vipUnlocked ? (
              <SubjectTeacherPanel
                classInfo={classInfo}
                classId={classInfo?.id}
                className={classInfo?.name}
                exams={exams}
                submissionsMap={submissionsMap}
                teacherId={classInfo?.teacherId}
              />
            ) : (
              <TeacherVipLock
                title="Quản lý Giáo viên Bộ môn (GVBM) thuộc gói Giáo viên VIP"
                description="Mời và phân quyền Giáo viên bộ môn cùng giảng dạy, chia sẻ đề thi và theo dõi kết quả theo từng môn trong lớp."
                onUpgrade={onRequestUpgrade}
              />
            )
          )}

          {tab === 'overview' && (
            <div className="cd-overview">
              {/* Cảnh báo nhanh nếu có HS chờ duyệt hoặc xin thi lại */}
              {((isClassOwner && pending.length > 0) || pendingRetry.length > 0) && (
                <div className="cd-quick-alerts">
                  {isClassOwner && pending.length > 0 && (
                    <div className="cd-quick-alert-item">
                      <span><b>{pending.length} học sinh</b> đang chờ duyệt vào lớp</span>
                      <button
                        type="button"
                        className="vt-btn sm primary"
                        onClick={() => { setTab('members'); setPeopleSubTab('pending'); }}
                      >
                        Xem &amp; Duyệt ngay →
                      </button>
                    </div>
                  )}
                  {pendingRetry.length > 0 && (
                    <div className="cd-quick-alert-item warn">
                      <span><b>{pendingRetry.length} yêu cầu</b> xin thi lại đang chờ xử lý</span>
                      <button
                        type="button"
                        className="vt-btn sm primary"
                        onClick={() => { setTab('members'); setPeopleSubTab('retry'); }}
                      >
                        Xử lý đơn →
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="cd-stat-grid">
                <div
                  className="cd-stat is-clickable"
                  data-tone="acc"
                  {...interactiveTileProps(() => { setTab('members'); setPeopleSubTab('roster'); })}
                >
                  <span className="cd-stat-ico"><IconUsers size={18} /></span>
                  <div>
                    <small>Học sinh</small>
                    <b>{classStats.totalStudents}</b>
                    <span className="cd-stat-sub">
                      {classStats.totalStudents === 0 ? 'Chưa có HS' : 'Đang tham gia'}
                    </span>
                  </div>
                </div>
                <div
                  className="cd-stat is-clickable"
                  data-tone="violet"
                  {...interactiveTileProps(() => setTab('exams'))}
                >
                  <span className="cd-stat-ico violet"><IconBook size={18} /></span>
                  <div>
                    <small>Đề thi</small>
                    <b>{classStats.totalExams}</b>
                    <span className="cd-stat-sub">
                      {classStats.totalExams === 0
                        ? 'Chưa giao đề'
                        : emptyQuestionExamsCount > 0
                          ? `${emptyQuestionExamsCount} đề thiếu câu hỏi`
                          : `${classStats.examsWithSubsCount || 0} đề đã có bài`}
                    </span>
                  </div>
                </div>
                <div
                  className="cd-stat is-clickable"
                  data-tone="ok"
                  {...interactiveTileProps(() => { setTab('scores'); setScoreSubTab('matrix'); })}
                >
                  <span className="cd-stat-ico ok"><IconCheck size={18} /></span>
                  <div>
                    <small>Lượt nộp</small>
                    <b>{classStats.totalSubs}</b>
                    <span className="cd-stat-sub">
                      {classStats.totalSubs === 0
                        ? 'Đang chờ bài nộp'
                        : `Đạt ${classStats.passRate}%`}
                    </span>
                  </div>
                </div>
                <div className="cd-stat" data-tone={classStats.totalViolations > 0 ? 'warn' : 'ok'}>
                  <span className={`cd-stat-ico ${classStats.totalViolations > 0 ? 'warn' : 'ok'}`}>
                    {classStats.totalViolations > 0 ? <IconAlert size={18} /> : <IconShield size={18} />}
                  </span>
                  <div>
                    <small>Vi phạm</small>
                    <b>{classStats.totalViolations}</b>
                    <span className="cd-stat-sub">
                      {classStats.totalViolations > 0 ? 'Cần rà soát' : 'Chưa ghi nhận'}
                    </span>
                  </div>
                </div>
              </div>

              {classStats.totalSubs === 0 ? (
                <section className="cd-launchpad" aria-label="Thiết lập lớp học">
                  <div className="cd-launchpad-intro">
                    <div>
                      <h3>Chuẩn bị lớp học</h3>
                      <p>Hoàn tất 2 bước bên dưới để học sinh bắt đầu làm bài và mở khóa biểu đồ thống kê.</p>
                    </div>
                    <span className="cd-launchpad-progress">
                      {(members.length > 0 ? 1 : 0) + (exams.length > 0 && emptyQuestionExamsCount === 0 ? 1 : 0)}/2 bước hoàn tất
                    </span>
                  </div>
                  <div className="cd-checklist">
                    <div className={`cd-check-step${members.length > 0 ? ' is-done' : ''}`}>
                      <div className="cd-step-top">
                        <span className="cd-step-num" aria-hidden="true">
                          {members.length > 0 ? <IconCheck size={15} /> : '1'}
                        </span>
                        <div className="cd-step-body">
                          <b>Mời học sinh vào lớp</b>
                          <small>
                            {members.length > 0
                              ? `Đã có ${members.length} học sinh tham gia lớp.`
                              : 'Gửi mã lớp, chiếu mã QR lên bảng hoặc nhập nhanh danh sách Excel.'}
                          </small>
                        </div>
                      </div>
                      <div className="cd-step-actions">
                        {members.length > 0 ? (
                          <span className="cd-step-done-pill">✓ Hoàn tất</span>
                        ) : (
                          <>
                            {classInfo?.key && (
                              <button type="button" className="cd-btn-primary" onClick={handleCopyClassKey}>
                                {copiedKey ? <IconCheck size={14} /> : <IconCopy size={14} />}
                                {copiedKey ? 'Đã chép mã' : 'Sao chép mã'}
                              </button>
                            )}
                            {isClassOwner && onShareKey && (
                              <button type="button" className="cd-btn-outline" onClick={() => onShareKey(classInfo)}>
                                <IconQr size={14} /> Chiếu mã QR
                              </button>
                            )}
                            <button
                              type="button"
                              className="cd-btn-outline"
                              onClick={() => { setTab('members'); setPeopleSubTab('roster'); }}
                            >
                              Nhập DS / Thêm HS
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className={`cd-check-step${
                        exams.length > 0 && emptyQuestionExamsCount === 0
                          ? ' is-done'
                          : emptyQuestionExamsCount > 0
                            ? ' is-warn'
                            : ''
                      }`}
                    >
                      <div className="cd-step-top">
                        <span className="cd-step-num" aria-hidden="true">
                          {exams.length > 0 && emptyQuestionExamsCount === 0 ? (
                            <IconCheck size={15} />
                          ) : emptyQuestionExamsCount > 0 ? (
                            <IconAlert size={15} />
                          ) : (
                            '2'
                          )}
                        </span>
                        <div className="cd-step-body">
                          <b>Đề kiểm tra của lớp</b>
                          <small>
                            {exams.length === 0
                              ? 'Chưa giao đề kiểm tra nào cho lớp này.'
                              : emptyQuestionExamsCount > 0
                                ? `${emptyQuestionExamsCount}/${exams.length} đề cần bổ sung thêm câu hỏi.`
                                : `Đã gán ${exams.length} đề hợp lệ · Sẵn sàng phát đề & nhận bài nộp.`}
                          </small>
                        </div>
                      </div>
                      <div className="cd-step-actions">
                        {exams.length > 0 && emptyQuestionExamsCount === 0 ? (
                          <>
                            <span className="cd-step-done-pill">✓ Sẵn sàng</span>
                            <button type="button" className="cd-btn-outline" onClick={() => setTab('exams')}>
                              Quản lý đề →
                            </button>
                          </>
                        ) : (
                          <button type="button" className="cd-btn-primary" onClick={() => setTab('exams')}>
                            Mở mục Đề thi →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              ) : (
                <div className="cd-overview-cols">
                  <div className="cd-card">
                    <h3>
                      <IconTrendUp size={15} /> Điểm TB lớp &amp; Mức độ hoàn thành
                    </h3>
                    <div className="cd-overview-chart">
                      <Donut
                        value={classStats.avgScore ?? 0}
                        max={100}
                        size={112}
                        stroke={10}
                        tone={
                          classStats.avgScore == null ? 'acc'
                            : classStats.avgScore >= 70 ? 'acc'
                              : classStats.avgScore >= 50 ? 'warn'
                                : 'danger'
                        }
                      >
                        {classStats.avgScore == null ? (
                          <>
                            <strong>—</strong>
                            <small>chưa có điểm</small>
                          </>
                        ) : (
                          <>
                            <strong>{classStats.avgScore}<sup>%</sup></strong>
                            <small>trung bình</small>
                          </>
                        )}
                      </Donut>
                      <ul className="cd-overview-facts">
                        <li>
                          <div className="cd-fact-row">
                            <span>Tỷ lệ bài đạt (≥ 50%)</span>
                            <b>{classStats.passRate}%</b>
                          </div>
                          <span className="cd-fact-bar">
                            <i className="ok" style={{ width: `${classStats.passRate}%` }} />
                          </span>
                        </li>
                        <li>
                          <div className="cd-fact-row">
                            <span>HS đã làm ít nhất 1 đề</span>
                            <b>{classStats.completedRate}%</b>
                          </div>
                          <span className="cd-fact-bar">
                            <i style={{ width: `${classStats.completedRate}%` }} />
                          </span>
                        </li>
                        <li>
                          <div className="cd-fact-row">
                            <span>Chưa làm bài nào</span>
                            <b>{unattemptedCount} HS</b>
                          </div>
                          <span className="cd-fact-bar">
                            <i
                              className="amber"
                              style={{ width: `${members.length ? Math.round((unattemptedCount / members.length) * 100) : 0}%` }}
                            />
                          </span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="cd-card">
                    <div className="cd-card-head-row">
                      <h3>
                        <IconTrendUp size={15} /> Xu hướng điểm qua các đề
                      </h3>
                      {trendPoints.length > 0 && (
                        <span className="cd-card-pill">{trendPoints.length} đề có bài</span>
                      )}
                    </div>
                    {trendPoints.length > 0 ? (
                      <div className="cd-trend-box">
                        <TrendChart points={trendPoints} mode="line" max={100} />
                        <div className="cd-trend-labels">
                          {trendPoints.map((pt, idx) => (
                            <span key={idx} title={pt.label}>
                              <b>{pt.value}%</b>
                              <small>{pt.label.length > 12 ? `${pt.label.slice(0, 12)}…` : pt.label}</small>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="cd-chart-empty">
                        <span className="cd-chart-empty-ico">
                          <IconTrendUp size={18} />
                        </span>
                        <strong>Chưa có dữ liệu xu hướng</strong>
                        <small>Các đề chưa đủ dữ liệu điểm hợp lệ để vẽ đường xu hướng.</small>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Hàng dưới: Đề thi gần đây & Học sinh tiêu biểu / Cần chú ý */}
              <div className="cd-overview-cols">
                <div className="cd-card">
                  <div className="cd-card-head-row">
                    <h3><IconBook size={15} /> Đề kiểm tra của lớp ({exams.length})</h3>
                    {exams.length > 0 ? (
                      <button type="button" className="cd-link-btn" onClick={() => setTab('exams')}>
                        Xem tất cả →
                      </button>
                    ) : (
                      <button type="button" className="cd-link-btn" onClick={() => setTab('exams')}>
                        Gán đề →
                      </button>
                    )}
                  </div>
                  {exams.length === 0 ? (
                    <div className="cd-mini-empty">
                      <strong>Chưa có đề kiểm tra nào</strong>
                      <small>Gán đề từ ngân hàng đề hoặc tạo đề mới trong mục Đề thi.</small>
                    </div>
                  ) : (
                    <ul className="cd-mini-list">
                      {exams.slice(0, 4).map((ex) => {
                        const subs = submissionsMap[ex.id] || [];
                        const qCount = ex.questions?.length || 0;
                        const scores = subs.filter((s) => s.totalPoints > 0).map((s) => (s.score / s.totalPoints) * 100);
                        const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
                        return (
                          <li key={ex.id} className="cd-mini-item" onClick={() => onOpenExam?.(ex.id)}>
                            <div className="cd-mini-main">
                              <b>{ex.title}</b>
                              <small>
                                {qCount > 0 ? `${qCount} câu` : <span className="cd-warn-tag">Chưa có câu hỏi</span>}
                                {' · '}
                                {ex.duration || 45} phút
                              </small>
                            </div>
                            <div className="cd-mini-right">
                              <span className="cd-badge">{subs.length}/{members.length} nộp</span>
                              <strong style={{ color: avg == null ? 'var(--mut)' : avg >= 70 ? '#16a34a' : avg >= 50 ? '#f59e0b' : '#ef4444' }}>
                                {avg == null ? '—' : `${avg}%`}
                              </strong>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="cd-card">
                  <div className="cd-card-head-row">
                    <h3><IconUsers size={15} /> Học sinh trong lớp ({members.length})</h3>
                    <button type="button" className="cd-link-btn" onClick={() => { setTab('members'); setPeopleSubTab('roster'); }}>
                      Quản lý HS →
                    </button>
                  </div>
                  {studentsStats.length === 0 ? (
                    <div className="cd-mini-empty">
                      <strong>Chưa có học sinh nào tham gia</strong>
                      <small>Gửi mã lớp cho học sinh hoặc nhập nhanh danh sách lớp từ file Excel.</small>
                      <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="cd-btn-primary"
                          onClick={() => { setTab('members'); setPeopleSubTab('roster'); }}
                        >
                          <IconUserPlus size={14} /> Thêm học sinh / Nhập Excel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <ul className="cd-mini-list">
                      {studentsStats.slice(0, 5).map((s) => (
                        <li key={s.id} className="cd-mini-item" onClick={() => setOpenStudent(s)}>
                          <div className="cd-cell-student compact">
                            <Avatar name={s.name} size={28} />
                            <div>
                              <b>{s.name}</b>
                              <small>{s.doneCount}/{s.totalExams} đề đã làm{s.totalViolations > 0 ? ` · ${s.totalViolations} vi phạm` : ''}</small>
                            </div>
                          </div>
                          <div className="cd-mini-right">
                            <strong style={{
                              color: s.avgScore == null ? 'var(--mut)'
                                : s.avgScore >= 70 ? '#16a34a'
                                  : s.avgScore >= 50 ? '#f59e0b'
                                    : '#ef4444',
                            }}>
                              {s.avgScore == null ? 'Chưa làm' : `${s.avgScore}%`}
                            </strong>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'members' && (
            <div className="cd-members">
              {/* Thanh chuyển nhanh 3 mục Con người: Danh sách lớp | Chờ duyệt | Xin thi lại */}
              <div className="cd-subnav-bar">
                <div className="cd-seg" role="tablist" aria-label="Quản lý học sinh">
                  <button
                    type="button"
                    className={peopleSubTab === 'roster' ? 'on' : ''}
                    onClick={() => setPeopleSubTab('roster')}
                  >
                    Danh sách lớp <em>{members.length}</em>
                  </button>
                  {isClassOwner && (
                    <button
                      type="button"
                      className={peopleSubTab === 'pending' ? 'on' : ''}
                      onClick={() => setPeopleSubTab('pending')}
                    >
                      Chờ duyệt vào lớp <em style={pending.length > 0 ? { background: '#dc2626', color: '#fff' } : undefined}>{pending.length}</em>
                    </button>
                  )}
                  <button
                    type="button"
                    className={peopleSubTab === 'retry' ? 'on' : ''}
                    onClick={() => setPeopleSubTab('retry')}
                  >
                    Đơn xin thi lại <em style={pendingRetry.length > 0 ? { background: '#dc2626', color: '#fff' } : undefined}>{pendingRetry.length}</em>
                  </button>
                </div>
              </div>

              {peopleSubTab === 'roster' && (
                <>
                  <div className="cd-toolbar cd-toolbar-row">
                    <label className="cd-search">
                      <IconSearch size={16} />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm tên, SBD hoặc email..."
                        aria-label="Tìm học sinh"
                      />
                    </label>
                    <div className="cd-seg" role="group" aria-label="Lọc thành viên">
                      <button
                        type="button"
                        className={memberFilter === 'all' ? 'on' : ''}
                        onClick={() => setMemberFilter('all')}
                      >
                        Tất cả <em>{studentsStats.length}</em>
                      </button>
                      <button
                        type="button"
                        className={memberFilter === 'done' ? 'on' : ''}
                        onClick={() => setMemberFilter('done')}
                      >
                        Đã làm <em>{studentsStats.filter((s) => s.doneCount > 0).length}</em>
                      </button>
                      <button
                        type="button"
                        className={memberFilter === 'no-do' ? 'on' : ''}
                        onClick={() => setMemberFilter('no-do')}
                      >
                        Chưa làm <em>{studentsStats.filter((s) => s.doneCount === 0).length}</em>
                      </button>
                    </div>
                    <select
                      className="cd-sort-select"
                      value={memberSort}
                      onChange={(e) => setMemberSort(e.target.value)}
                      aria-label="Sắp xếp học sinh"
                    >
                      <option value="score_desc">Điểm TB cao → thấp</option>
                      <option value="score_asc">Điểm TB thấp → cao</option>
                      <option value="name_asc">Tên A → Z</option>
                      <option value="viol_desc">Vi phạm nhiều nhất</option>
                    </select>
                    <div className="cd-toolbar-right">
                      {isClassOwner && onShareKey && (
                        <button type="button" className="cd-btn-outline" onClick={() => onShareKey(classInfo)}>
                          <IconQr size={14} /> Mã QR
                        </button>
                      )}
                      {onExportRoster && members.length > 0 && (
                        <button
                          type="button"
                          className="cd-btn-outline"
                          onClick={() => onExportRoster(classInfo)}
                          title="Xuất danh sách học sinh lớp ra Excel (.xlsx)"
                        >
                          <IconDownload size={14} /> Xuất Excel
                        </button>
                      )}
                    </div>
                  </div>

                  {members.length === 0 ? (
                    <div className="cd-empty" style={{ padding: '42px 24px', borderRadius: 22, background: 'var(--t-surface-0, #fff)', border: '1px solid var(--t-border)' }}>
                      <span><IconUsers size={34} /></span>
                      <h3 style={{ fontSize: 19, margin: '8px 0 6px' }}>Lớp {classInfo?.name} chưa có học sinh nào</h3>
                      <p style={{ fontSize: 15, maxWidth: 520, margin: '0 auto 18px', lineHeight: 1.5 }}>
                        Gửi mã lớp <b>{classInfo?.key || '—'}</b> vào nhóm lớp hoặc chiếu mã QR lên màn hình để học sinh tự tham gia ngay.
                      </p>
                      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
                        {classInfo?.key && (
                          <button type="button" className="cd-btn-primary" onClick={handleCopyClassKey}>
                            {copiedKey ? <IconCheck size={15} /> : <IconCopy size={15} />}
                            {copiedKey ? 'Đã sao chép mã lớp' : 'Sao chép mã lớp'}
                          </button>
                        )}
                        {isClassOwner && onShareKey && (
                          <button type="button" className="cd-btn-outline" onClick={() => onShareKey(classInfo)}>
                            <IconQr size={15} /> Chiếu mã QR lên bảng
                          </button>
                        )}
                      </div>
                      {isClassOwner && onToggleApproval && (
                        <label className="cd-check" style={{ justifyContent: 'center', fontSize: 14.5 }}>
                          <input
                            type="checkbox"
                            checked={classInfo?.requireApproval !== false}
                            onChange={(e) => onToggleApproval?.(classInfo, e.target.checked)}
                          />
                          <span>Yêu cầu giáo viên duyệt từng học sinh khi vào lớp (tắt để HS nhập mã là vào ngay)</span>
                        </label>
                      )}
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="cd-empty">
                      <span><IconUsers size={30} /></span>
                      <h3>Không tìm thấy học sinh phù hợp</h3>
                      <p>Thử đổi bộ lọc hoặc xoá từ khóa tìm kiếm.</p>
                    </div>
                  ) : (
                    <div className="cd-table-wrap">
                      <table className="cd-table">
                        <thead>
                          <tr>
                            <th style={{ width: 40 }}>#</th>
                            <th>Học sinh</th>
                            <th style={{ width: 100 }}>Đã làm</th>
                            <th style={{ width: 100 }}>Điểm TB</th>
                            <th style={{ width: 100 }}>Vi phạm</th>
                            <th style={{ width: 140 }}>Lần cuối</th>
                            <th style={{ width: 60 }} />
                          </tr>
                        </thead>
                        <tbody>
                          {filteredStudents.map((s, i) => {
                            const sbdVal = s.sbd || s.studentCode || s.code || '';
                            const isExcelOnly = s.source === 'excel_roster' || String(s.id || '').startsWith('roster-');
                            return (
                            <tr key={s.id} className="cd-row">
                              <td className="cd-idx">{i + 1}</td>
                              <td onClick={() => setOpenStudent(s)} style={{ cursor: 'pointer' }}>
                                <div className="cd-cell-student">
                                  <Avatar name={s.name} size={34} />
                                  <div>
                                    <b style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                      <span>{s.name}</span>
                                      {sbdVal && (
                                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '1px 6px', borderRadius: 6, background: 'rgba(37, 99, 235, 0.12)', color: 'var(--t-accent, #2563eb)', fontFamily: 'var(--mono, monospace)' }}>
                                          SBD {sbdVal}
                                        </span>
                                      )}
                                      {isExcelOnly && (
                                        <span
                                          title="Nhập từ danh sách Excel — sẽ tự động ghép khi học sinh nhập mã vào lớp"
                                          style={{ fontSize: '0.7rem', fontWeight: 600, padding: '1px 6px', borderRadius: 6, background: 'rgba(245, 158, 11, 0.15)', color: '#b45309' }}
                                        >
                                          DS Excel
                                        </span>
                                      )}
                                    </b>
                                    <small>{isExcelOnly ? (s.email && s.email.includes('@') ? s.email : 'Chưa liên kết tài khoản ELEC AI') : s.email}</small>
                                  </div>
                                </div>
                              </td>
                              <td onClick={() => setOpenStudent(s)} style={{ cursor: 'pointer' }}>
                                <span className="cd-badge">
                                  <b>{s.doneCount}</b>/{s.totalExams}
                                </span>
                              </td>
                              <td onClick={() => setOpenStudent(s)} style={{ cursor: 'pointer' }}>
                                {s.avgScore == null ? (
                                  <span className="cd-muted">—</span>
                                ) : (
                                  <b
                                    className="cd-score"
                                    style={{
                                      color: s.avgScore >= 70 ? '#16a34a'
                                        : s.avgScore >= 50 ? '#f59e0b'
                                          : '#ef4444',
                                    }}
                                  >
                                    {s.avgScore}%
                                  </b>
                                )}
                              </td>
                              <td onClick={() => setOpenStudent(s)} style={{ cursor: 'pointer' }}>
                                {s.totalViolations === 0 ? (
                                  <span className="cd-muted">0</span>
                                ) : (
                                  <span className="cd-badge danger">
                                    <IconAlert size={11} /> {s.totalViolations}
                                  </span>
                                )}
                              </td>
                              <td className="cd-muted" style={{ fontSize: '0.88rem' }}>
                                {s.lastSubAt ? fmtDate(s.lastSubAt) : '—'}
                              </td>
                              <td>
                                {isClassOwner && onRemoveMember && (
                                  <button
                                    type="button"
                                    className="vt-icon-btn danger"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onRemoveMember(classInfo, s);
                                    }}
                                    title="Xóa khỏi lớp"
                                    aria-label={`Xóa ${s.name} khỏi lớp`}
                                  >
                                    <IconTrash size={14} />
                                  </button>
                                )}
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}

              {peopleSubTab === 'pending' && isClassOwner && (
                <>
                  <div className="cd-toolbar">
                    <label className="cd-check">
                      <input
                        type="checkbox"
                        checked={classInfo?.requireApproval !== false}
                        onChange={(e) => onToggleApproval?.(classInfo, e.target.checked)}
                      />
                      Học sinh phải được duyệt mới vào lớp
                    </label>
                    {pending.length > 0 && (
                      <button
                        type="button"
                        className="vt-btn sm primary"
                        onClick={() => onApproveAll?.(classInfo)}
                      >
                        <IconCheck size={13} /> Duyệt tất cả ({pending.length})
                      </button>
                    )}
                  </div>

                  {pending.length === 0 ? (
                    <div className="cd-empty">
                      <span><IconUserPlus size={30} /></span>
                      <h3>Không có yêu cầu chờ duyệt</h3>
                      <p>Học sinh nhập mã lớp sẽ xuất hiện tại đây để bạn phê duyệt.</p>
                    </div>
                  ) : (
                    <ul className="cd-sub-list">
                      {pending.map((p) => (
                        <li key={p.id} className="cd-sub-item">
                          <Avatar name={p.name} size={40} />
                          <div className="cd-sub-main">
                            <h4>{p.name}</h4>
                            <p className="cd-sub-meta">
                              {p.email || '—'} · yêu cầu {timeAgoShort(p.requestedAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="vt-btn sm primary"
                            onClick={() => onApprove?.(classInfo, p.id)}
                          >
                            <IconCheck size={13} /> Duyệt
                          </button>
                          <button
                            type="button"
                            className="vt-btn sm danger"
                            onClick={() => onReject?.(classInfo, p.id)}
                          >
                            <IconX size={13} /> Từ chối
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}

              {peopleSubTab === 'retry' && (
                <>
                  {pendingRetry.length === 0 && historyRetry.length === 0 ? (
                    <div className="cd-empty">
                      <span><IconBell size={30} /></span>
                      <h3>Chưa có yêu cầu thi lại</h3>
                      <p>Khi học sinh gửi đơn xin thi lại, yêu cầu sẽ hiển thị ở đây.</p>
                    </div>
                  ) : (
                    <>
                      {pendingRetry.length > 0 && (
                        <>
                          <h3 style={{ margin: '0 0 .6rem', font: '800 .92rem var(--sans)', color: 'var(--ink)' }}>
                            Yêu cầu chờ duyệt ({pendingRetry.length})
                          </h3>
                          <ul className="cd-sub-list" style={{ marginBottom: '1rem' }}>
                            {pendingRetry.map((r) => {
                              const examTitle = exams.find((e) => e.id === r.examId)?.title || 'Đề không xác định';
                              const isActing = retryActioning === r.id;
                              return (
                                <li key={r.id} className="cd-sub-item" style={{ flexWrap: 'wrap' }}>
                                  <Avatar name={r.studentName} size={38} />
                                  <div className="cd-sub-main" style={{ flex: '1 1 200px' }}>
                                    <h4>{r.studentName}</h4>
                                    <p className="cd-sub-meta"><b>{examTitle}</b></p>
                                    <p className="cd-sub-meta">
                                      {r.reason ? `Lý do: ${r.reason}` : 'Không có lý do'}
                                      {' · '}{timeAgoShort(r.requestedAt)}
                                    </p>
                                  </div>
                                  <div className="cd-retry-action-col">
                                    <input
                                      type="text"
                                      className="cd-inline-input"
                                      placeholder="Ghi chú gửi học sinh (không bắt buộc)"
                                      value={retryNote[r.id] || ''}
                                      onChange={(e) => setRetryNote((prev) => ({ ...prev, [r.id]: e.target.value }))}
                                      maxLength={200}
                                      disabled={isActing}
                                    />
                                    <div style={{ display: 'flex', gap: '.4rem' }}>
                                      <button
                                        type="button"
                                        className="vt-btn sm primary"
                                        onClick={() => handleRetryAction(r, 'approve')}
                                        disabled={isActing}
                                      >
                                        <IconCheck size={13} /> {isActing ? 'Đang xử lý...' : 'Duyệt'}
                                      </button>
                                      <button
                                        type="button"
                                        className="vt-btn sm danger"
                                        onClick={() => handleRetryAction(r, 'deny')}
                                        disabled={isActing}
                                      >
                                        <IconX size={13} /> Từ chối
                                      </button>
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                      {historyRetry.length > 0 && (
                        <>
                          <h3 style={{ margin: '0 0 .6rem', font: '800 .92rem var(--sans)', color: 'var(--ink)' }}>
                            Lịch sử đã xử lý ({historyRetry.length})
                          </h3>
                          <ul className="cd-sub-list" style={{ marginBottom: '1rem' }}>
                            {historyRetry.map((r) => {
                              const examTitle = exams.find((e) => e.id === r.examId)?.title || 'Đề không xác định';
                              const statusLabel = r.status === 'approved'
                                ? 'Đã duyệt'
                                : r.status === 'used'
                                  ? 'Đã sử dụng'
                                  : 'Đã từ chối';
                              return (
                                <li key={r.id} className="cd-sub-item" style={{ flexWrap: 'wrap' }}>
                                  <Avatar name={r.studentName} size={36} />
                                  <div className="cd-sub-main" style={{ flex: '1 1 200px' }}>
                                    <h4>{r.studentName}</h4>
                                    <p className="cd-sub-meta">
                                      <b>{examTitle}</b> · {statusLabel}
                                      {r.decidedAt || r.decidedAtMs ? ` · ${timeAgoShort(r.decidedAt || r.decidedAtMs)}` : ''}
                                    </p>
                                    {r.note && (
                                      <p className="cd-sub-meta">Ghi chú GV: “{r.note}”</p>
                                    )}
                                  </div>
                                  <span className={'vt-chip ' + (r.status === 'denied' ? 'closed' : 'ready')}>
                                    {statusLabel}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                    </>
                  )}

                  {members.length > 0 && (
                    <>
                      <h3 style={{ margin: '.6rem 0 .5rem', font: '800 .92rem var(--sans)', color: 'var(--ink)' }}>
                        Cấp quyền thi lại tự do cho từng học sinh
                      </h3>
                      <ul className="cd-sub-list">
                        {members.map((m) => {
                          const allowed = !!allowances[m.id];
                          return (
                            <li key={m.id} className="cd-sub-item">
                              <Avatar name={m.name} size={36} />
                              <div className="cd-sub-main">
                                <h4>{m.name}</h4>
                                <p className="cd-sub-meta">{m.email || '—'}</p>
                              </div>
                              <button
                                type="button"
                                className={'vt-btn sm' + (allowed ? ' danger' : ' primary')}
                                onClick={() => onToggleAllowance?.(classInfo, m, !allowed)}
                              >
                                {allowed ? (
                                  <><IconLock size={13} /> Khóa thi lại</>
                                ) : (
                                  <><IconUnlock size={13} /> Cho thi lại mọi đề</>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {tab === 'exams' && (
            <div className="cd-exams" style={{ display: 'grid', gap: 16 }}>
              <div className="cd-toolbar" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <label className="cd-search" style={{ minWidth: 260, maxWidth: 420 }}>
                  <IconSearch size={15} />
                  <input
                    type="search"
                    value={examSearch}
                    onChange={(e) => setExamSearch(e.target.value)}
                    placeholder="Tìm tên đề thi trong lớp..."
                    aria-label="Tìm đề thi"
                  />
                </label>
                {onCreateExamForClass && (
                  <button
                    type="button"
                    className="cd-btn-primary"
                    onClick={() => onCreateExamForClass(classInfo)}
                  >
                    + Tạo / Giao đề mới cho lớp {classInfo?.name}
                  </button>
                )}
              </div>

              {exams.length === 0 ? (
                <div className="cd-empty" style={{ padding: '42px 24px', borderRadius: 22, background: 'var(--t-surface-0, #fff)', border: '1px solid var(--t-border)' }}>
                  <span><IconBook size={34} /></span>
                  <h3 style={{ fontSize: 19, margin: '8px 0 6px' }}>Lớp chưa có đề kiểm tra nào</h3>
                  <p style={{ fontSize: 15, margin: '0 auto 18px' }}>Tạo đề bằng AI, nhập từ file Word hoặc gán đề có sẵn cho lớp này.</p>
                  {onCreateExamForClass && (
                    <button
                      type="button"
                      className="cd-btn-primary"
                      onClick={() => onCreateExamForClass(classInfo)}
                    >
                      + Tạo đề đầu tiên cho lớp {classInfo?.name}
                    </button>
                  )}
                </div>
              ) : filteredClassExams.length === 0 ? (
                <div className="cd-empty">
                  <span><IconBook size={30} /></span>
                  <h3>Không tìm thấy đề phù hợp</h3>
                  <p>Thử nhập từ khóa khác.</p>
                </div>
              ) : (
                <ul className="cd-exam-list" style={{ gap: 14 }}>
                  {filteredClassExams.map((ex) => {
                    const subs = submissionsMap[ex.id] || [];
                    const scores = subs.filter((s) => s.totalPoints > 0).map((s) => (s.score / s.totalPoints) * 100);
                    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
                    const submitPct = members.length > 0 ? Math.min(100, Math.round((subs.length / members.length) * 100)) : 0;
                    return (
                      <li key={ex.id} className="cd-exam-card cd-exam-card-pro">
                        <div className="cd-exam-ico">
                          <IconBook size={22} />
                        </div>
                        <div className="cd-exam-main" style={{ flex: '1 1 280px', minWidth: 0 }}>
                          <h4 style={{ fontSize: 17, margin: '0 0 5px', fontWeight: 800 }}>{ex.title}</h4>
                          <p style={{ fontSize: 14, margin: 0, color: 'var(--t-ink-muted)' }}>
                            {(ex.questions?.length || 0) > 0
                              ? `${ex.questions.length} câu`
                              : <span className="cd-warn-tag">Chưa có câu hỏi</span>}
                            {' · '}
                            {ex.duration || '—'} phút · {ex.totalPoints || 0} điểm
                          </p>
                          {members.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, maxWidth: 280 }}>
                              <div style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--t-surface-3, #e2e8f0)', overflow: 'hidden' }}>
                                <div style={{ width: `${submitPct}%`, height: '100%', borderRadius: 999, background: 'var(--t-accent, #2563eb)' }} />
                              </div>
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--t-ink-muted)' }}>{submitPct}% đã nộp</span>
                            </div>
                          )}
                        </div>
                        <div className="cd-exam-stats" style={{ gap: 22 }}>
                          <div>
                            <small style={{ fontSize: 13 }}>Đã nộp</small>
                            <b style={{ fontSize: 19 }}>{subs.length}/{members.length}</b>
                          </div>
                          <div>
                            <small style={{ fontSize: 13 }}>Điểm TB</small>
                            <b style={{ fontSize: 19, color: avg == null ? 'var(--mut)' : avg >= 70 ? '#16a34a' : avg >= 50 ? '#d97706' : '#dc2626' }}>
                              {avg == null ? '—' : `${avg}%`}
                            </b>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          {onStartExamSession && (
                            <button
                              type="button"
                              className="cd-btn-primary"
                              onClick={() => onStartExamSession(ex)}
                              title="Thiết lập và mở phòng thi trực tuyến LIVE"
                            >
                              ▶ Mở phòng LIVE
                            </button>
                          )}
                          {ex.token && (
                            <button
                              type="button"
                              className="cd-btn-outline"
                              onClick={() => copyExamLink(ex)}
                              title="Sao chép đường link làm bài gửi học sinh"
                            >
                              {copiedExamId === ex.id ? <><IconCheck size={14} /> Đã chép</> : <><IconCopy size={14} /> Chép link</>}
                            </button>
                          )}
                          {onEditExam && (!ex.teacherId || ex.teacherId === user?.uid) && (
                            <button
                              type="button"
                              className="cd-btn-outline"
                              onClick={() => onEditExam(ex)}
                            >
                              Sửa đề
                            </button>
                          )}
                          <button
                            type="button"
                            className="cd-btn-outline"
                            onClick={() => onOpenExam?.(ex.id)}
                          >
                            Thống kê
                          </button>
                          {onExamDetail && (
                            <button
                              type="button"
                              className="cd-btn-outline"
                              onClick={() => onExamDetail(ex)}
                            >
                              Công cụ
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {tab === 'scores' && (
            <div className="cd-scores">
              <div className="cd-toolbar" style={{ justifyContent: 'space-between' }}>
                <div className="cd-seg" role="tablist" aria-label="Chế độ xem điểm">
                  <button
                    type="button"
                    className={scoreSubTab === 'matrix' ? 'on' : ''}
                    onClick={() => setScoreSubTab('matrix')}
                  >
                    <IconTable size={14} /> Bảng điểm ma trận
                  </button>
                  <button
                    type="button"
                    className={scoreSubTab === 'ai' ? 'on' : ''}
                    onClick={() => setScoreSubTab('ai')}
                  >
                    <IconTrendUp size={14} /> Phân tích AI chuyên sâu
                  </button>
                </div>
                {scoreSubTab === 'matrix' && (
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    {members.length > 0 && exams.length > 0 && (
                      <label className="cd-search" style={{ minWidth: 220 }}>
                        <IconSearch size={15} />
                        <input
                          type="search"
                          value={scoreSearch}
                          onChange={(e) => setScoreSearch(e.target.value)}
                          placeholder="Tìm tên học sinh..."
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      className="cd-btn-outline"
                      onClick={() => onExportCsv?.(classInfo, exams, submissionsMap)}
                    >
                      <IconDownload size={14} /> Xuất Excel (.xlsx)
                    </button>
                  </div>
                )}
              </div>

              {scoreSubTab === 'ai' ? (
                vipUnlocked ? (
                  <LearningAnalytics
                    classInfo={classInfo}
                    exams={exams}
                    submissionsMap={submissionsMap}
                    loadingSubmissions={loadingSubs}
                    isClassOwner={isClassOwner}
                  />
                ) : (
                  <TeacherVipLock
                    title="Phân tích Học lực & Điểm yếu AI thuộc gói Giáo viên VIP"
                    description="AI tổng hợp điểm yếu theo chuyên đề của cả lớp, cảnh báo học sinh tụt phong độ và gợi ý tạo đề ôn bù cá nhân hóa."
                    onUpgrade={onRequestUpgrade}
                  />
                )
              ) : exams.length === 0 || members.length === 0 ? (
                <div className="cd-empty" style={{ padding: '42px 24px', borderRadius: 22, background: 'var(--t-surface-0, #fff)', border: '1px solid var(--t-border)' }}>
                  <span><IconTable size={34} /></span>
                  <h3 style={{ fontSize: 19, margin: '8px 0 6px' }}>Chưa đủ dữ liệu tạo bảng điểm</h3>
                  <p style={{ fontSize: 15, margin: '0 auto 18px' }}>
                    {members.length === 0 && exams.length === 0
                      ? 'Cần mời học sinh vào lớp và giao ít nhất 1 đề kiểm tra.'
                      : members.length === 0
                        ? 'Lớp đã có đề nhưng chưa có học sinh nào tham gia.'
                        : 'Lớp đã có học sinh nhưng chưa có đề kiểm tra nào.'}
                  </p>
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                    {members.length === 0 && (
                      <button type="button" className="cd-btn-primary" onClick={() => { setTab('members'); setPeopleSubTab('roster'); }}>
                        <IconUserPlus size={14} /> Mời học sinh ngay →
                      </button>
                    )}
                    {exams.length === 0 && (
                      <button type="button" className="cd-btn-primary" onClick={() => (onCreateExamForClass ? onCreateExamForClass(classInfo) : setTab('exams'))}>
                        + Tạo / Giao đề ngay →
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="cd-score-wrap">
                  <table className="cd-score-table cd-matrix-clean">
                    <thead>
                      <tr>
                        <th className="cd-sticky-col" style={{ minWidth: 240 }}>Học sinh</th>
                        {exams.map((ex, i) => (
                          <th key={ex.id} title={ex.title} style={{ textAlign: 'center', minWidth: 160 }}>
                            {ex.title || `Đề ${i + 1}`}
                          </th>
                        ))}
                        <th style={{ textAlign: 'center', width: 120 }}>Trung bình</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMatrixStudents.map((s) => {
                        const totalPct = s.avgScore;
                        return (
                          <tr key={s.id} onClick={() => setOpenStudent(s)} style={{ cursor: 'pointer' }}>
                            <td className="cd-sticky-col">
                              <div className="cd-cell-student compact">
                                <Avatar name={s.name} size={32} />
                                <b>{s.name}</b>
                              </div>
                            </td>
                            {exams.map((ex) => {
                              const sub = (submissionsMap[ex.id] || []).find((x) => x.studentId === s.id);
                              if (!sub) {
                                return (
                                  <td key={ex.id} style={{ textAlign: 'center' }}>
                                    <span className="cd-score-pill is-empty">—</span>
                                  </td>
                                );
                              }
                              const pct = pctOf(sub);
                              const tone = pct >= 80 ? 'is-ok' : pct >= 50 ? 'is-mid' : 'is-low';
                              return (
                                <td
                                  key={ex.id}
                                  style={{ textAlign: 'center' }}
                                  title={`${fmtDate(sub.submittedAt)} · ${fmtTime(sub.timeSpent)}`}
                                >
                                  <span className={`cd-score-pill ${tone}`}>{pct}%</span>
                                </td>
                              );
                            })}
                            <td style={{ textAlign: 'center' }}>
                              <b className="cd-matrix-avg">
                                {totalPct == null ? '—' : `${totalPct}%`}
                              </b>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && isClassOwner && (() => {
            const effectiveSubject = subjectVal === '__custom__'
              ? customSubjectVal.trim()
              : (subjectVal || (roleVal === 'homeroom' ? HOMEROOM_MULTI_SUBJECT : ''));
            const currentRole = classInfo?.classRole === 'subject' ? 'subject' : 'homeroom';
            const hasMetaChanges = (
              renameVal.trim() !== String(classInfo?.name || '').trim()
              || roleVal !== currentRole
              || effectiveSubject !== String(classInfo?.subject || '').trim()
              || String(gradeVal || '') !== String(classInfo?.grade || '')
              || String(yearVal || '') !== String(classInfo?.schoolYear || '')
            );
            const canSaveSettings = (
              !savingSettings
              && Boolean(renameVal.trim())
              && (subjectVal !== '__custom__' || Boolean(customSubjectVal.trim()))
              && (roleVal === 'homeroom' || Boolean(effectiveSubject))
              && hasMetaChanges
            );

            const handleSaveClassSettings = async () => {
              if (!canSaveSettings) return;
              setSavingSettings(true);
              try {
                if (onUpdateClass) {
                  await onUpdateClass(classInfo, {
                    name: renameVal.trim(),
                    classRole: roleVal,
                    subject: effectiveSubject || HOMEROOM_MULTI_SUBJECT,
                    ...(gradeVal ? { grade: Number(gradeVal) } : {}),
                    schoolYear: yearVal,
                  });
                } else if (onRename && renameVal.trim() !== classInfo?.name) {
                  await onRename(classInfo, renameVal.trim());
                }
              } finally {
                setSavingSettings(false);
              }
            };

            return (
            <div className="cd-settings-grid">
              <section className="cd-card">
                <div className="cd-card-head-row">
                  <h3><IconLock size={15} /> Thông tin, Vai trò &amp; Môn học của lớp</h3>
                </div>

                <label className="cd-field">
                  <span>Tên lớp học</span>
                  <input
                    type="text"
                    className="cd-text-input"
                    value={renameVal}
                    maxLength={48}
                    placeholder="Nhập tên lớp..."
                    onChange={(e) => setRenameVal(e.target.value)}
                    aria-label="Tên lớp"
                  />
                </label>

                <div className="cd-field" style={{ marginTop: 12 }}>
                  <span>Vai trò của bạn tại lớp này</span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className={`vt-btn sm ${roleVal === 'homeroom' ? 'primary' : ''}`}
                      style={{ justifyContent: 'center', padding: '0.55rem 0.75rem' }}
                      onClick={() => {
                        setRoleVal('homeroom');
                        if (!subjectVal) setSubjectVal(HOMEROOM_MULTI_SUBJECT);
                      }}
                    >
                      Lớp Chủ nhiệm (GVCN)
                    </button>
                    <button
                      type="button"
                      className={`vt-btn sm ${roleVal === 'subject' ? 'primary' : ''}`}
                      style={{ justifyContent: 'center', padding: '0.55rem 0.75rem' }}
                      onClick={() => {
                        setRoleVal('subject');
                        if (subjectVal === HOMEROOM_MULTI_SUBJECT) setSubjectVal('');
                      }}
                    >
                      Lớp Dạy bộ môn (GVBM)
                    </button>
                  </div>
                  <small style={{ display: 'block', marginTop: 6, fontSize: 12.5, color: 'var(--t-ink-muted)' }}>
                    {roleVal === 'homeroom'
                      ? 'Lớp sẽ xuất hiện trong mục Chủ nhiệm (có Sổ GVCN & tab mời GV Bộ môn).'
                      : 'Lớp sẽ xuất hiện trong mục Lớp dạy bộ môn, tách gọn khỏi Sổ Chủ nhiệm.'}
                  </small>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 12 }}>
                  <label className="cd-field">
                    <span>{roleVal === 'homeroom' ? 'Môn dạy tại lớp (tuỳ chọn)' : 'Môn học phụ trách *'}</span>
                    <select
                      className="cd-text-input"
                      value={subjectVal}
                      onChange={(e) => setSubjectVal(e.target.value)}
                      aria-label="Môn học của lớp"
                    >
                      {roleVal === 'homeroom' ? (
                        <option value={HOMEROOM_MULTI_SUBJECT}>{HOMEROOM_MULTI_SUBJECT}</option>
                      ) : (
                        !subjectVal && <option value="">-- Chọn môn học --</option>
                      )}
                      {CLASS_SUBJECT_OPTIONS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                      <option value="__custom__">Môn khác (tự nhập)...</option>
                    </select>
                  </label>

                  <label className="cd-field">
                    <span>Khối lớp</span>
                    <select
                      className="cd-text-input"
                      value={gradeVal}
                      onChange={(e) => setGradeVal(e.target.value)}
                      aria-label="Khối lớp"
                    >
                      <option value="">Chưa gắn khối</option>
                      {CLASS_GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>Khối {g}</option>
                      ))}
                    </select>
                  </label>

                  <label className="cd-field">
                    <span>Năm học</span>
                    <select
                      className="cd-text-input"
                      value={yearVal}
                      onChange={(e) => setYearVal(e.target.value)}
                      aria-label="Năm học"
                    >
                      <option value="">Chưa chọn</option>
                      {schoolYearChoices.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {subjectVal === '__custom__' && (
                  <label className="cd-field" style={{ marginTop: 10 }}>
                    <span>Tên môn học tự nhập *</span>
                    <input
                      type="text"
                      className="cd-text-input"
                      value={customSubjectVal}
                      maxLength={40}
                      placeholder="VD: Khoa học tự nhiên, Bồi dưỡng HSG..."
                      onChange={(e) => setCustomSubjectVal(e.target.value)}
                    />
                  </label>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <button
                    type="button"
                    className="vt-btn sm primary"
                    disabled={!canSaveSettings}
                    onClick={handleSaveClassSettings}
                  >
                    {savingSettings ? 'Đang lưu…' : 'Lưu thay đổi lớp'}
                  </button>
                </div>

                <div className="cd-code-row" style={{ marginTop: 16 }}>
                  <div className="cd-code-info">
                    <small>Mã tham gia lớp</small>
                    <code>{classInfo?.key || '—'}</code>
                  </div>
                  <div className="cd-btn-row">
                    {classInfo?.key && (
                      <button type="button" className="vt-btn sm" onClick={handleCopyClassKey}>
                        {copiedKey ? <IconCheck size={13} /> : <IconCopy size={13} />}
                        {copiedKey ? 'Đã chép!' : 'Sao chép mã'}
                      </button>
                    )}
                    <button type="button" className="vt-btn sm" onClick={() => onShareKey?.(classInfo)}>
                      <IconQr size={13} /> Mã QR
                    </button>
                    <button type="button" className="vt-btn sm" onClick={() => onRegenKey?.(classInfo)}>
                      Đổi mã lớp
                    </button>
                  </div>
                </div>

                {onToggleApproval && (
                  <div style={{ marginTop: 16, padding: '14px 16px', borderRadius: 16, background: 'var(--t-surface-2, #f8fafc)', border: '1px solid var(--t-border)' }}>
                    <label className="cd-check" style={{ alignItems: 'flex-start', gap: 12 }}>
                      <input
                        type="checkbox"
                        checked={classInfo?.requireApproval !== false}
                        onChange={(e) => onToggleApproval?.(classInfo, e.target.checked)}
                        style={{ width: 18, height: 18, marginTop: 2 }}
                      />
                      <span>
                        <b style={{ display: 'block', fontSize: 15, color: 'var(--t-ink)' }}>Duyệt học sinh trước khi vào lớp</b>
                        <small style={{ display: 'block', fontSize: 13.5, color: 'var(--t-ink-muted)', marginTop: 2 }}>
                          Bật: Học sinh nhập mã sẽ nằm ở mục Chờ duyệt. Tắt: Học sinh nhập đúng mã lớp sẽ tự động vào lớp ngay.
                        </small>
                      </span>
                    </label>
                  </div>
                )}
              </section>

              <section className="cd-card cd-danger-card">
                <div className="cd-card-head-row">
                  <h3><IconAlert size={15} /> Vùng thao tác nhạy cảm</h3>
                </div>
                <p className="cd-danger-note">
                  Xóa lớp sẽ gỡ toàn bộ học sinh và hủy liên kết các đề kiểm tra khỏi lớp này. Hành động này không thể hoàn tác.
                </p>
                <div className="cd-btn-row">
                  <button type="button" className="vt-btn sm danger" onClick={() => onDeleteClass?.(classInfo)}>
                    <IconTrash size={13} /> Xóa lớp
                  </button>
                </div>
              </section>
            </div>
            );
          })()}
        </div>
      </div>

      {openStudent && (
        <StudentModal
          student={openStudent}
          onClose={() => setOpenStudent(null)}
        />
      )}
    </div>
  );
}