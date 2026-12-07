/* ============================================================
   TeacherDashboard.jsx — Quản lý lớp học (Vitality) v7
   ------------------------------------------------------------
   v7 (fix + tối ưu):
     • FIX #1: Nút "Xem trước & In A4" chuẩn hóa dữ liệu exam
       trước khi truyền vào ExamPreviewSimulator.
     • FIX: classInsights không tính lại mỗi giây khi có live session.
     • FIX: Bọc Suspense trong ErrorBoundary.
     • MỚI: Skeleton loading.
     • MỚI: Memo cho các component nặng.
   ============================================================ */
import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense, memo } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { isAdmin as checkAdmin } from '../lib/isAdmin.js';
import { buildClassInsights } from '../lib/classInsights.js';
import { getDefaultSchoolYear, normalizeSubjectOption } from '../lib/classRosterParser.js';
import {
  TEACHER_PREFS_EVENT,
  HOMEROOM_MULTI_SUBJECT,
  splitTeacherClasses,
  readTeacherProfileLocal,
  loadTeacherPreferencesFromCloud,
  saveTeacherPreferences,
  dismissTeacherQuickSetup,
  resolveTeacherPrimarySubject,
  needsTeacherQuickSetup,
  getTeachingRoleMeta,
  normalizeTeachingRole,
} from '../lib/teacherPreferences.js';
import { listMyLinkedClasses } from '../lib/classTeachers.js';
import { notifyClassOwner } from '../lib/notices.js';
import {
  groupNotices, unreadCount, noticeSummary,
} from '../lib/noticesCore.js';
import {
  subscribeNotices as watchNotices, markNoticeRead, markAllNoticesRead, deleteNotice,
} from '../lib/notices.js';
import {
  getClassesByTeacher,
  getExamsByTeacher,
  getExamsByClass,
  getSubmissionsByExam,
  listenSubmissions,
  listenSubmissionsByClass,
  listenExamsByTeacher,
  listenClassesByTeacher,
  createClass,
  createExam,
  updateExam,
  removeClassMember,
  deleteExam as deleteExamFs,
  updateClass,
  setExamVisibility,
  setExamLock,
  regenerateClassKey,
  deleteClass,
  classJoinUrl,
  approveMember,
  rejectMember,
  approveAllMembers,
  setClassApproval,
  getClassById,
  approveRetry,
  denyRetry,
  setStudentRetryAllowance,
  listenRetryRequestsByClasses,
  listenRetryRequestsByTeacher,
  getClassAllowances,
  defaultProctor,
  gradeSubmissionEssays,
  hydrateExamAnswerKey,
} from '../lib/classroom.js';
import {
  createExamSession,
  endExamSession,
  deleteExamSession,
  listenSession,
  listenSessionsByTeacher,
  getSessionsByTeacher,
  timeRemaining,
} from '../lib/examSession.js';
import ClassDetailModal, { formatClassBadge } from './ClassDetailModal.jsx';
import LinkedClassesPanel from './teacher/LinkedClassesPanel.jsx';
import ExamEditModal from './teacher/ExamEditModal.jsx';
import OpenLiveSessionStudio from './teacher/OpenLiveSessionStudio.jsx';
import ClassAnalytics from './teacher/ClassAnalytics.jsx';
import LinkClassPanel from './teacher/LinkClassPanel.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import {
  exportStyledWorkbook,
  classifyExamGradeColumn,
  computeStudentPeriodGrades,
} from '../lib/excelExport.js';

const LiveProctorView = lazy(() => import('./LiveProctorView.jsx'));
const CreateExamPage = lazy(() => import('./teacher/CreateExamPage.jsx'));
const QuestionBank = lazy(() => import('./teacher/QuestionBank.jsx'));
const PaperGrading = lazy(() => import('./teacher/PaperGrading.jsx'));
const TeacherSimulatorHub = lazy(() => import('./teacher/TeacherSimulatorHub.jsx'));
const ExamPreviewSimulator = lazy(() => import('./teacher/ExamPreviewSimulator.jsx'));
const InsightPanel = lazy(() => import('./teacher/InsightPanel.jsx'));
const TeacherProfileSection = lazy(() => import('./teacher/TeacherProfileSection.jsx'));
const ExamImporter = lazy(() => import('./teacher/ExamImporter.jsx'));
const WordDocxEditor = lazy(() => import('./teacher/WordDocxEditor.jsx'));
const ClassroomToolkitModal = lazy(() => import('./teacher/ClassroomToolkitModal.jsx'));
const CreateClassModal = lazy(() => import('./teacher/CreateClassModal.jsx'));
const HomeroomWorkspace = lazy(() => import('./teacher/HomeroomWorkspace.jsx'));
const TeacherSetupModal = lazy(() => import('./teacher/TeacherSetupModal.jsx'));
import TeacherFloatingChat from './teacher/TeacherFloatingChat.jsx';
import '../styles/teacher-setup-modal.css';
import { ElecFlaskBrandSvg, ElecMascot } from './teacher/ElecBrandMark.jsx';
import TeacherVipLock from './teacher/TeacherVipLock.jsx';
import { useTeacherPro } from '../hooks/useTeacherPro.js';
import SubscriptionTiers from './SubscriptionTiers.jsx';
import PaymentPanel from './PaymentPanel.jsx';
import {
  resolveEntitlements,
  FREE_TEACHER_LIMITS,
  TEACHER_VIP_PRICE_TEXT,
  TEACHER_TRIAL_QUOTA_EVENT,
  getWordImportTrialRemaining,
  getManualEntryTrialRemaining,
  buildIdentCode,
} from '../lib/entitlements.js';
import { adminGrantProDirect, getProStatus } from '../lib/proKeyApi.js';
import { setUserTier } from '../lib/tier.js';
import { setUserRole } from '../lib/userRole.js';
import {
  OFFICIAL_TUTORIAL_VIDEOS,
  OFFICIAL_TUTORIAL_BY_ID,
  OFFICIAL_YOUTUBE_CHANNEL_URL,
  OFFICIAL_TEACHER_ZALO_GROUP_URL,
} from '../lib/youtubeService.js';
import { YouTubeVideoModal } from './YouTubeVideoSection.jsx';

/* ============ SVG ICONS (NO EMOJI) ============ */
const Svg = ({ size = 18, sw = 2, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IcoPlayCircle = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="10 8 16 12 10 16 10 8" />
  </Svg>
);

const IcoMessageCircle = (p) => (
  <Svg {...p}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </Svg>
);

const IcoScan = (p) => (
  <Svg {...p}>
    <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
    <line x1="4" y1="12" x2="20" y2="12" />
  </Svg>
);

const IcoShuffle = (p) => (
  <Svg {...p}>
    <polyline points="16 3 21 3 21 8" />
    <line x1="4" y1="20" x2="21" y2="3" />
    <polyline points="21 16 21 21 16 21" />
    <line x1="15" y1="15" x2="21" y2="21" />
    <line x1="4" y1="4" x2="9" y2="9" />
  </Svg>
);

const IcoFileDoc = (p) => (
  <Svg {...p}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </Svg>
);

const IcoEye = (p) => (
  <Svg {...p}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

const IcoSparkles = ({ variant = 'current', size = 18, className, style }) => (
  <ElecFlaskBrandSvg variant={variant} size={size} className={className} style={style} />
);

const IcoPin = (p) => (
  <Svg {...p} sw={1.8}>
    <line x1="12" y1="17" x2="12" y2="22" />
    <path d="M5 17h14v-2l-2-2V5a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v8l-2 2z" />
  </Svg>
);

const IcoBolt = (p) => (
  <Svg {...p} sw={2}>
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </Svg>
);

const IcoSubject = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M4 4h16v16H4z" />
    <path d="M4 9h16M9 4v16" />
  </Svg>
);

const IcoUser = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Svg>
);

const IcoCalendar = (p) => (
  <Svg {...p} sw={1.8}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </Svg>
);

const IcoFolder = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </Svg>
);

const IcoSend = (p) => (
  <Svg {...p} sw={1.8}>
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </Svg>
);

const IcoGlobe = (p) => (
  <Svg {...p} sw={1.8}>
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </Svg>
);

const IcoLock = (p) => (
  <Svg {...p} sw={1.8}>
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Svg>
);

const IcoPlus = (p) => (
  <Svg {...p} sw={2.2}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </Svg>
);

const IcoArrowLeft = (p) => (
  <Svg {...p} sw={2}>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </Svg>
);

const IcoCamera = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </Svg>
);

const IcoSchool = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M2 22h20" />
    <path d="M12 2 2 7l10 5 10-5-10-5Z" />
    <path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5" />
  </Svg>
);

const IcoGradCap = (p) => (
  <Svg {...p} sw={1.8}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </Svg>
);

const IcoArrowRight = (p) => (
  <Svg {...p} sw={2}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </Svg>
);

const IcoDotsVertical = (p) => (
  <Svg {...p} sw={2}>
    <circle cx="12" cy="12" r="1.5" />
    <circle cx="12" cy="5" r="1.5" />
    <circle cx="12" cy="19" r="1.5" />
  </Svg>
);

const IcoQrCode = (p) => (
  <Svg {...p} sw={1.8}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <line x1="7" y1="17" x2="7" y2="17.01" />
    <line x1="17" y1="7" x2="17" y2="7.01" />
  </Svg>
);

const IcoCheckSvg = (p) => (
  <Svg {...p} sw={2.2}>
    <path d="M20 6L9 17l-5-5" />
  </Svg>
);

const IcoCrossSvg = (p) => (
  <Svg {...p} sw={2.2}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </Svg>
);

const AcademicCrestSvg = ({ size = 15 }) => (
  <ElecFlaskBrandSvg variant="gradient" size={size} />
);

const AiStudioHeroSvg = ({ className = '' }) => (
  <svg className={className} width="160" height="76" viewBox="0 0 160 76" fill="none" aria-hidden="true">
    <circle cx="112" cy="38" r="32" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
    <circle cx="112" cy="38" r="20" stroke="currentColor" strokeWidth="1.5" />
    <path d="M112 10v56M84 38h56" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
    <polygon points="48,14 58,28 48,42 38,28" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="144" cy="18" r="6" fill="currentColor" />
  </svg>
);

const SparklineSvg = ({ values = [32, 45, 40, 58, 54, 72], color = 'currentColor', id = 'kpi-sp' }) => {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const w = 68;
  const h = 28;
  const pts = values.map((v, i) => {
    const x = Math.round((i / Math.max(values.length - 1, 1)) * (w - 4) + 2);
    const y = Math.round(h - 4 - ((v - min) / span) * (h - 8));
    return [x, y];
  });
  const line = pts.map(([x, y]) => `${x},${y}`).join(' ');
  const area = `${pts[0][0]},${h} ${line} ${pts[pts.length - 1][0]},${h}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id})`} />
      <polyline points={line} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.8" fill={color} />
    </svg>
  );
};

const MiniRingSvg = ({ pct = 0, color = '#2563eb', size = 40 }) => {
  const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const r = 15;
  const c = 2 * Math.PI * r;
  const offset = c - (safePct / 100) * c;
  return (
    <svg width={size} height={size} viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="19" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="3.5" />
      <circle
        cx="19"
        cy="19"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 19 19)"
      />
      <text
        x="19"
        y="21.5"
        textAnchor="middle"
        fontSize="9.2"
        fontWeight="800"
        fill="currentColor"
      >
        {safePct}%
      </text>
    </svg>
  );
};

const DonutDistributionSvg = ({ dist, total = 0 }) => {
  const segs = [
    { key: 'gioi', count: dist?.gioi || 0, color: '#10b981' },
    { key: 'kha', count: dist?.kha || 0, color: '#3b82f6' },
    { key: 'tb', count: dist?.tb || 0, color: '#f59e0b' },
    { key: 'yeu', count: dist?.yeu || 0, color: '#ef4444' },
  ];
  const sum = segs.reduce((s, item) => s + item.count, 0);
  const r = 46;
  const circ = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div className="t-donut-box">
      <svg width="124" height="124" viewBox="0 0 124 124" aria-label="Biểu đồ phổ điểm tròn">
        <circle cx="62" cy="62" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="14" />
        {sum > 0 &&
          segs.map((seg) => {
            if (seg.count <= 0) return null;
            const dash = (seg.count / sum) * circ;
            const dashOffset = circ - acc;
            acc += dash;
            return (
              <circle
                key={seg.key}
                cx="62"
                cy="62"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${Math.max(0, dash - 2)} ${circ}`}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 62 62)"
              />
            );
          })}
        <text x="62" y="59" textAnchor="middle" fontSize="20" fontWeight="800" fill="currentColor">
          {total}
        </text>
        <text x="62" y="75" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="currentColor" opacity="0.62">
          bài nộp
        </text>
      </svg>
    </div>
  );
};

const SubjectWatermarkSvg = ({ index = 0, variant = '', className = '' }) => {
  const v = variant || String(index % 4);
  if (v === 'grad-chem' || v === '0') {
    return (
      <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <polygon points="60,16 94,36 94,76 60,96 26,76 26,36" stroke="currentColor" strokeWidth="6" />
        <polygon points="60,32 80,44 80,68 60,80 40,68 40,44" stroke="currentColor" strokeWidth="4" />
        <circle cx="60" cy="56" r="10" fill="currentColor" />
      </svg>
    );
  }
  if (v === 'grad-phys' || v === '1') {
    return (
      <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(30 60 60)" stroke="currentColor" strokeWidth="5" />
        <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(-30 60 60)" stroke="currentColor" strokeWidth="5" />
        <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(90 60 60)" stroke="currentColor" strokeWidth="5" />
        <circle cx="60" cy="60" r="8" fill="currentColor" />
      </svg>
    );
  }
  if (v === 'grad-bio' || v === '2') {
    return (
      <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <rect x="24" y="22" width="32" height="32" rx="10" fill="currentColor" />
        <rect x="64" y="22" width="32" height="32" rx="16" stroke="currentColor" strokeWidth="6" />
        <rect x="24" y="64" width="32" height="32" rx="16" stroke="currentColor" strokeWidth="6" />
        <rect x="64" y="64" width="32" height="32" rx="10" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="42" stroke="currentColor" strokeWidth="6" />
      <circle cx="60" cy="60" r="26" stroke="currentColor" strokeWidth="5" strokeDasharray="8 6" />
      <circle cx="60" cy="60" r="10" fill="currentColor" />
    </svg>
  );
};

function TeacherAgendaStrip({ liveCount = 0, classesCount = 0, atRiskCount = 0, onGo }) {
  const now = new Date();
  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - 3 + i);
    return {
      key: d.toISOString().slice(0, 10),
      dow: dayNames[d.getDay()],
      date: d.getDate(),
      isToday: i === 3,
      hasEvent: i === 3 || (liveCount > 0 && i === 4) || (classesCount > 0 && i === 1),
    };
  });

  return (
    <div className="t-agenda-card">
      <div className="t-agenda-info">
        <h3 className="t-agenda-title">
          <IcoCalendar size={16} /> Lịch giảng dạy &amp; khảo thí trong tuần
        </h3>
        <p className="t-agenda-sub">
          {liveCount > 0
            ? `Đang có ${liveCount} phòng thi trực tuyến đang mở`
            : `${classesCount} lớp đang theo dõi · ${atRiskCount} học sinh cần kèm phụ đạo`}
        </p>
      </div>

      <div className="t-agenda-days" role="list">
        {days.map((d) => (
          <button
            key={d.key}
            type="button"
            className={`t-agenda-day ${d.isToday ? 'today' : ''}`}
            onClick={() => onGo(liveCount > 0 ? 'sessions' : 'analytics')}
            title={d.isToday ? 'Hôm nay' : `Ngày ${d.date}`}
          >
            <span className="t-agenda-dow">{d.dow}</span>
            <span className="t-agenda-num">{d.date}</span>
            {d.hasEvent && <span className="t-agenda-dot" />}
          </button>
        ))}
      </div>

      <button type="button" className="vt-btn sm" onClick={() => onGo('sessions')}>
        <IcoVideo size={14} /> Giám sát
      </button>
    </div>
  );
}

import {
  DashFrame, Topbar, Modal, ConfirmDialog, Donut, TrendChart, Avatar,
  tsMs, fmtMMSS, fmtClock,
} from './DashShell.jsx';
import {
  IcoPlay, IcoStop, IcoRefresh, IcoUsers, IcoBook, IcoChart, IcoClock,
  IcoCheckCircle, IcoCopy, IcoTrash, IcoVideo, IcoDot, IcoGrid,
  IcoDownload, IcoChevronRight, IcoAlert, IcoKey, IcoMonitor,
   IcoBell, IcoLibrary,
} from '../lib/sessionIcons.jsx';
/* 🎨 CSS bây giờ lazy-loaded trong useEffect. */

/* ============================================================
   HELPERS
   ============================================================ */
const pctOf = (s) => {
  if (!s) return 0;
  if (typeof s.percentage === 'number' && !Number.isNaN(s.percentage)) return s.percentage;
  if (s.totalPoints > 0 && typeof s.score === 'number' && !Number.isNaN(s.score)) {
    return (s.score / s.totalPoints) * 100;
  }
  if (s.totalQuestions > 0 && typeof s.correctCount === 'number' && !Number.isNaN(s.correctCount)) {
    return (s.correctCount / s.totalQuestions) * 100;
  }
  const n = Number(s.score);
  return Number.isNaN(n) ? 0 : n;
};
const avgOf = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

function examStatus(ex, liveSession, now) {
  if (liveSession) return { key: 'live', label: 'Đang thi' };
  if (ex.isDraft || ex.status === 'draft' || ex.kind === 'draft') return { key: 'draft', label: 'Nháp' };
  const opensMs = tsMs(ex.opensAt);
  const closesMs = tsMs(ex.closesAt);
  if (opensMs && now < opensMs) return { key: 'soon', label: 'Chưa mở' };
  if (closesMs && now > closesMs) return { key: 'closed', label: 'Đã kết thúc' };
  return { key: 'ready', label: 'Đã giao' };
}

/**
 * FIX #1: Chuẩn hóa cấu trúc exam trước khi truyền vào ExamPreviewSimulator.
 */
function normalizeExamForPreview(exam) {
  if (!exam) return null;
  const questions = (exam.questions || []).map((q) => ({
    ...q,
    q: q.q ?? q.content ?? '',
    options: q.options ?? q.answers?.map((o) => (typeof o === 'string' ? o : o.content || '')) ?? [],
    correct: typeof q.correct === 'number' ? q.correct : -1,
    explain: q.explain ?? q.explanation ?? '',
    points: q.points ?? 1,
    level: q.level || '',
    topic: q.topic || '',
    type: q.type || 'single_choice',
    ...(q.passage ? { passage: q.passage } : {}),
    ...(q.instruction ? { instruction: q.instruction } : {}),
    ...(q.passageId != null ? { passageId: q.passageId } : {}),
    ...((q.groupId || q.pg) ? { groupId: q.groupId || q.pg } : {}),
  }));
  return {
    ...exam,
    title: exam.title || 'Đề kiểm tra',
    duration: exam.duration || 45,
    subject: exam.subject || detectExamSubject(exam) || '',
    grade: exam.grade || exam.classGrade || '12',
    questions,
  };
}

async function exportExamCsv(exam, subs) {
  const sorted = [...subs].sort((a, b) => (b.score || 0) - (a.score || 0));
  const safe = (exam.title || 'de-thi').replace(/[^\p{L}\p{N}]+/gu, '-');
  const qStats = (exam.questions || []).map((q, qIdx) => {
    let ok = 0;
    let total = 0;
    const isEssay = (q.type || 'single_choice') === 'essay';
    sorted.forEach((s) => {
      const d = s.detail?.[qIdx];
      if (!d) return;
      if (isEssay && !d.manualGraded && !d.isCorrect && !(Number(d.earned) > 0)) return;
      total += 1;
      if (d.isCorrect) ok += 1;
    });
    return {
      stt: qIdx + 1,
      question: String(q.q || q.passage || '').slice(0, 140),
      topic: q.topic || 'Chưa phân loại',
      correctRate: total ? Math.round((ok / total) * 100) / 100 : null,
      answeredCount: total,
    };
  });

  await exportStyledWorkbook({
    filename: `bang-diem-${safe}.xlsx`,
    mascot: 'celebrate',
    sheets: [
      {
        name: 'Bảng điểm Đề thi',
        mascot: 'celebrate',
        title: `BẢNG ĐIỂM CHI TIẾT — ${(exam.title || 'ĐỀ KIỂM TRA').toUpperCase()}`,
        subtitle: `Tổng số ${sorted.length} bài nộp · Môn: ${exam.subject || 'Tổng hợp'} · Thời lượng: ${exam.duration || 45} phút`,
        columns: [
          { header: 'Hạng', key: 'rank', align: 'center', width: 8 },
          { header: 'Họ và tên học sinh', key: 'name', align: 'left', width: 26 },
          { header: 'Điểm', key: 'score', align: 'center', numFmt: '0.0', width: 10 },
          { header: 'Tổng điểm', key: 'totalPoints', align: 'center', width: 12 },
          { header: 'Thang 10', key: 'score10', align: 'center', numFmt: '0.0', isScore10: true, width: 12 },
          { header: 'Tỉ lệ (%)', key: 'pct', align: 'center', numFmt: '0%', width: 12 },
          { header: 'Số câu đúng', key: 'correctCount', align: 'center', width: 13 },
          { header: 'Tổng câu', key: 'totalQ', align: 'center', width: 11 },
          { header: 'Thời gian (phút)', key: 'mins', align: 'center', width: 15 },
          { header: 'Vi phạm', key: 'violations', align: 'center', width: 11 },
          { header: 'Xếp loại', key: 'band', align: 'center', isScoreBand: true, width: 15 },
          { header: 'Nộp tự động', key: 'autoSub', align: 'center', width: 13 },
        ],
        rows: sorted.map((s, i) => {
          const pctVal = pctOf(s);
          const sc10 = Math.round((pctVal / 10) * 10) / 10;
          const band = sc10 >= 8.0 ? 'Giỏi' : (sc10 >= 6.5 ? 'Khá' : (sc10 >= 5.0 ? 'Đạt' : 'Chưa đạt'));
          return {
            rank: i + 1,
            name: s.studentName || 'Học sinh',
            score: Number(s.score) || 0,
            totalPoints: Number(s.totalPoints) || 10,
            score10: sc10,
            pct: Math.round(pctVal) / 100,
            correctCount: s.correctCount || 0,
            totalQ: s.totalQuestions || (exam.questions?.length || 0),
            mins: Math.round((s.timeSpent || 0) / 60),
            violations: s.violationCount || 0,
            band,
            autoSub: s.autoSubmitted ? 'Có' : 'Không',
          };
        }),
        summaryRow: {
          labelCol: 1,
          label: 'TRUNG BÌNH TOÀN BÀI THI',
          cells: {
            score10: ({ dataStartRow, dataEndRow }) => ({ formula: `IFERROR(ROUND(AVERAGE(E${dataStartRow}:E${dataEndRow}),1),"")` }),
            pct: ({ dataStartRow, dataEndRow }) => ({ formula: `IFERROR(AVERAGE(F${dataStartRow}:F${dataEndRow}),0)` }),
          },
        },
      },
      ...(qStats.length > 0 ? [{
        name: 'Phân tích Câu hỏi',
        mascot: 'think',
        title: `PHÂN TÍCH ĐỘ KHÓ TỪNG CÂU — ${(exam.title || 'ĐỀ THI').toUpperCase()}`,
        subtitle: 'Tỉ lệ học sinh trả lời đúng từng câu giúp nhận diện câu hỏi cần chữa trên lớp',
        columns: [
          { header: 'Câu', key: 'stt', align: 'center', width: 8 },
          { header: 'Nội dung câu hỏi (tóm tắt)', key: 'question', align: 'left', width: 46, wrapText: true },
          { header: 'Chuyên đề', key: 'topic', align: 'left', width: 22 },
          { header: 'Số lượt chấm', key: 'answeredCount', align: 'center', width: 14 },
          { header: 'Tỉ lệ đúng (%)', key: 'correctRate', align: 'center', numFmt: '0%', width: 16 },
        ],
        rows: qStats,
      }] : []),
    ],
  });
}

function detectExamSubject(exam) {
  if (exam.subject) return exam.subject;
  const q = exam.questions?.[0];
  if (q?.subject) return q.subject;
  return '—';
}

function isAiGeneratedExam(exam) {
  if (exam.source === 'ai' || exam.aiGenerated) return true;
  const firstQ = exam.questions?.[0];
  return Boolean(firstQ?.topic && firstQ?.level && firstQ?.qualityScore !== undefined);
}

/* ============================================================
   MEMOIZED COMPONENTS
   ============================================================ */
const MemoAvatar = memo(Avatar);

/* ============================================================
   SKELETON LOADERS
   ============================================================ */
function DashboardSkeleton() {
  return (
    <div className="vt" style={{ padding: '2rem' }}>
      <div className="t-skeleton" style={{ height: 60, marginBottom: 20, borderRadius: 16 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
        <div className="t-skeleton" style={{ height: 140, borderRadius: 20 }} />
        <div className="t-skeleton" style={{ height: 140, borderRadius: 20 }} />
        <div className="t-skeleton" style={{ height: 140, borderRadius: 20 }} />
        <div className="t-skeleton" style={{ height: 140, borderRadius: 20 }} />
      </div>
    </div>
  );
}

function InsightSkeleton() {
  return (
    <div className="t-skeleton" style={{ height: 320, borderRadius: 24 }} />
  );
}

/* ============================================================
   FLOE-STYLE SAAS VISUAL COMPONENTS (CARDS, STACKS, COVERS)
   ============================================================ */
function FloeAvatarStack({ count = 35, names = [] }) {
  const displayNames = names.length > 0 ? names.slice(0, 3) : ['A', 'B', 'C'];
  const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];
  return (
    <div className="t-avatar-stack" title={`${count} học sinh`}>
      {displayNames.map((n, i) => (
        <span
          key={i}
          className="t-avatar-circle"
          style={{ background: colors[i % colors.length] }}
        >
          {String(n || 'H').charAt(0).toUpperCase()}
        </span>
      ))}
      {count > 3 && (
        <span className="t-avatar-circle more">
          +{count - 3}
        </span>
      )}
    </div>
  );
}

function formatHardestQuestionItem(q = {}, idx = 0) {
  const rawTitle = q.text || q.questionText || q.topic || `Câu hỏi #${idx + 1}`;
  const correctPct = q.rate ?? q.pctCorrect ?? 0;
  const okCount = q.ok ?? q.correctCount ?? 0;
  const totalCount = q.rated ?? q.totalAttempts ?? 0;
  return { rawTitle, correctPct, okCount, totalCount };
}

function getSubjectGradClass(subject) {
  const s = String(subject || '').toLowerCase();
  if (s.includes('hóa') || s.includes('chem')) return 'grad-chem';
  if (s.includes('lý') || s.includes('vật lí') || s.includes('phys')) return 'grad-phys';
  if (s.includes('sinh') || s.includes('bio')) return 'grad-bio';
  if (s.includes('toán') || s.includes('math')) return 'grad-math';
  if (s.includes('khtn') || s.includes('khoa học')) return 'grad-khtn';
  return 'grad-default';
}

function FloeWorkflowCard({
  exam,
  liveSession,
  cls,
  submissions = [],
  onStart,
  onViewLive,
  onDetail,
  starting = false,
}) {
  const pcts = submissions.map(pctOf);
  const avg = submissions.length ? Math.round(avgOf(pcts)) : null;
  const memberCount = cls?.members?.length || 40;
  const subCount = submissions.length;
  const subPct = memberCount > 0 ? Math.min(100, Math.round((subCount / memberCount) * 100)) : 0;
  const liveCount = liveSession
    ? Math.max(0, (liveSession.stats?.joined || 0) - (liveSession.stats?.submitted || 0))
    : 0;

  const subject = exam.subject || cls?.subject || 'Chuyên môn';
  const gradClass = getSubjectGradClass(subject);

  return (
    <article className="t-workflow-card" onClick={() => onDetail(exam)}>
      <div className={`t-workflow-cover ${gradClass}`}>
        <SubjectWatermarkSvg variant={gradClass} className="t-workflow-cover-watermark" />
        <div className={`t-workflow-status-notch ${liveSession ? 'live' : ''}`}>
          {liveSession ? (
            <>
              <span className="pulse-dot" />
              <span style={{ fontWeight: 800 }}>Đang thi LIVE ({liveCount} HS)</span>
            </>
          ) : exam.isDraft ? (
            <>
              <IcoFileDoc size={12} />
              <span>Bản nháp</span>
            </>
          ) : (
            <>
              <IcoCheckCircle size={12} />
              <span>Đã giao bài</span>
            </>
          )}
        </div>

        <button
          type="button"
          className="t-workflow-cover-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDetail(exam);
          }}
          title="Xem chi tiết & thao tác"
        >
          <IcoDotsVertical size={15} />
        </button>
      </div>

      <div className="t-workflow-body">
        <div className="t-workflow-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <IcoClock size={12} /> {exam.duration || 45} phút
          </span>
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <IcoGradCap size={12} /> {(exam.questions || []).length || 40} câu
          </span>
          <span>•</span>
          <span style={{ fontWeight: 600, color: 'var(--t-accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <IcoSchool size={12} /> Lớp {cls?.name || 'Chung'}
          </span>
        </div>

        <h3 className="t-workflow-title" title={exam.title}>
          {exam.title}
        </h3>

        <div className="t-workflow-progress">
          <div className="t-workflow-progress-info">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <IcoUsers size={12} /> {subCount > 0 ? `${subCount}/${memberCount} đã nộp` : 'Chưa có bài nộp'}
            </span>
            <span>{avg != null ? `Điểm TB: ${avg}%` : `${subPct}%`}</span>
          </div>
          <div className="t-workflow-progress-track">
            <div className="t-workflow-progress-bar" style={{ width: `${Math.max(6, subPct)}%` }} />
          </div>
        </div>

        <div className="t-workflow-footer" onClick={(e) => e.stopPropagation()}>
          <FloeAvatarStack count={memberCount} names={cls?.members?.map((m) => m.name || m.studentName || '')} />

          <div className="t-workflow-footer-actions" style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {liveSession ? (
              <button
                type="button"
                className="vt-btn sm primary"
                style={{ background: '#059669', borderColor: '#059669', fontSize: '0.84rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => onViewLive(liveSession.id)}
              >
                <IcoVideo size={13} /> Giám sát ({liveCount})
              </button>
            ) : (
              <button
                type="button"
                className="vt-btn sm primary"
                style={{ fontSize: '0.84rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => onStart(exam)}
                disabled={starting}
              >
                <IcoPlay size={13} /> {starting ? 'Đang mở...' : 'Bắt đầu thi'}
              </button>
            )}
            <button
              type="button"
              className="vt-btn sm"
              style={{ fontSize: '0.84rem', padding: '0.3rem 0.65rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              onClick={() => onDetail(exam)}
            >
              <IcoEye size={13} /> Chi tiết
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   MAIN
   ============================================================ */
export default function TeacherDashboard({ onExit } = {}) {
  const { user, tier, refreshTier } = useAuth();
  const pro = useTeacherPro();
  const ent = useMemo(
    () => resolveEntitlements({ user, pro, tier, userRole: 'teacher' }),
    [user, pro, tier]
  );
  const isTeacherVip = ent.isTeacherVip;
  const [trialQuotaTick, setTrialQuotaTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTrialQuotaTick((n) => n + 1);
    window.addEventListener(TEACHER_TRIAL_QUOTA_EVENT, onChange);
    return () => window.removeEventListener(TEACHER_TRIAL_QUOTA_EVENT, onChange);
  }, []);
  void trialQuotaTick;
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [vipModalReason, setVipModalReason] = useState('');
  const [vipPaymentPkg, setVipPaymentPkg] = useState(null);
  const [activeTutorialVideo, setActiveTutorialVideo] = useState(null);
  const teacherIdentCode = useMemo(() => buildIdentCode(user?.email || 'guest'), [user?.email]);

  const openTeacherUpgrade = useCallback((reason = '') => {
    setVipModalReason(typeof reason === 'string' ? reason : '');
    setVipPaymentPkg(null);
    setVipModalOpen(true);
  }, []);



  const [section, setSection] = useState(() => {
    try {
      const searchCode = new URLSearchParams(window.location.search || '').get('shareCode');
      if (searchCode) return 'profile';
      const hash = window.location.hash || '';
      const qIdx = hash.indexOf('?');
      if (qIdx !== -1 && new URLSearchParams(hash.slice(qIdx + 1)).get('shareCode')) {
        return 'profile';
      }
    } catch {
      /* ignore URL parse errors */
    }
    return 'overview';
  });
  const [subTab, setSubTab] = useState('all');
  const [search, setSearch] = useState('');
  const [range, setRange] = useState('30');
  const [chartMode, setChartMode] = useState('line');
  const [subjectFilter, setSubjectFilter] = useState('');
  /* ❗ MỚI: xem đề dạng NHÓM THEO LỚP (thư mục gập/mở) hay danh sách phẳng */
  const [examGroupMode, setExamGroupMode] = useState('class');
  const [openGroups, setOpenGroups] = useState(() => new Set());
  const toggleGroup = (key) => setOpenGroups((prev) => {
    const n = new Set(prev);
    if (n.has(key)) n.delete(key); else n.add(key);
    return n;
  });

  const [classes, setClasses] = useState([]);
  /* Lớp đã liên kết (giáo viên bộ môn) — để thẻ đề hiện đúng tên lớp, môn, chủ nhiệm */
  const [linkedClasses, setLinkedClasses] = useState([]);

  /* Phân tách rạch ròi 2 vai trò: Lớp Chủ nhiệm vs Lớp Dạy bộ môn (tự tạo + liên kết) */
  const {
    homeroomClasses,
    selfSubjectClasses,
    subjectClasses,
    allClasses: allTeacherClasses,
  } = useMemo(() => splitTeacherClasses(classes, linkedClasses), [classes, linkedClasses]);

  /* Hồ sơ chuyên môn & vai trò giảng dạy (nguồn sự thật duy nhất, đồng bộ localStorage ↔ Firestore) */
  const [teacherProfile, setTeacherProfile] = useState(() => readTeacherProfileLocal(user?.uid));
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupFirstTime, setSetupFirstTime] = useState(false);
  const setupAutoCheckedRef = useRef(false);
  const classTabUserTouchedRef = useRef(false);

  const teachingRole = normalizeTeachingRole(teacherProfile?.teachingRole);
  const teachingRoleMeta = getTeachingRoleMeta(teachingRole);

  useEffect(() => {
    let alive = true;
    setTeacherProfile(readTeacherProfileLocal(user?.uid));
    setupAutoCheckedRef.current = false;
    loadTeacherPreferencesFromCloud(user?.uid).then((merged) => {
      if (!alive) return;
      if (merged) setTeacherProfile(merged);
      if (!setupAutoCheckedRef.current && user?.uid) {
        setupAutoCheckedRef.current = true;
        if (needsTeacherQuickSetup(merged)) {
          setSetupFirstTime(true);
          setSetupModalOpen(true);
        }
      }
    });
    const onPrefs = (e) => {
      if (!e?.detail) return;
      if (e.detail.uid && user?.uid && e.detail.uid !== user.uid) return;
      if (e.detail.profile) setTeacherProfile(e.detail.profile);
    };
    window.addEventListener(TEACHER_PREFS_EVENT, onPrefs);
    return () => {
      alive = false;
      window.removeEventListener(TEACHER_PREFS_EVENT, onPrefs);
    };
  }, [user?.uid]);

  /* Chuông thông báo (notices: liên kết mới / gỡ liên kết / đề mới) */
  /* Đề đang lưu chế độ công khai (chặn bấm nhiều lần) */
  const [savingVis, setSavingVis] = useState('');
  /* Đề đang lưu chế độ khoá bài */
  const [savingLock, setSavingLock] = useState('');
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [importerModalOpen, setImporterModalOpen] = useState(false);
  const [wordEditorOpen, setWordEditorOpen] = useState(false);
  const [wordEditorExam, setWordEditorExam] = useState(null);

  const [bellOpen, setBellOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [noticesErr, setNoticesErr] = useState('');
  const [detailTab, setDetailTab] = useState('overview');
  const [exams, setExams] = useState([]);
  const [submissionsMap, setSubmissionsMap] = useState({});
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [now, setNow] = useState(Date.now());

  const [showCreateClass, setShowCreateClass] = useState(false);
  const [createClassDefaultRole, setCreateClassDefaultRole] = useState('homeroom');
  const [homeroomClassId, setHomeroomClassId] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('');
  const [newClassGrade, setNewClassGrade] = useState('12');
  const [aiPreset, setAiPreset] = useState(null);
  const [copyExamTarget, setCopyExamTarget] = useState(null);
  const [copyTargetClassId, setCopyTargetClassId] = useState('');
  const [copyExamBusy, setCopyExamBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [shareClass, setShareClass] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  const [selectedClass, setSelectedClass] = useState(null);

  /* Giáo viên bộ môn: lưu lớp đã chọn khi bấm "Giao đề" và đồng bộ trạng thái liên kết */
  const [extClass, setExtClass] = useState(null);
  /* true = đang tạo đề cho lớp đã liên kết (dùng đúng trang 3 tab như mục "AI Tạo đề") */
  const [extCreate, setExtCreate] = useState(false);
  const [linkedReloadTick, setLinkedReloadTick] = useState(0);
  const [gvbmHighlight, setGvbmHighlight] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [viewingSessionId, setViewingSessionId] = useState(null);
  const [previewExam, setPreviewExam] = useState(null);
  const [detailExamModal, setDetailExamModal] = useState(null);
  const [atRiskModalOpen, setAtRiskModalOpen] = useState(false);
  const openNewExamRef = useRef(null);

  const [confirmState, setConfirmState] = useState(null);
  const [toast, setToast] = useState(null);
  const [toastTone, setToastTone] = useState('info');
  const [toastUndo, setToastUndo] = useState(null);
  const [startingId, setStartingId] = useState(null);
  const [simulatorInitialExam, setSimulatorInitialExam] = useState(null);

  /* Trạng thái nâng cấp Mục C & D4: Lọc, Sắp xếp, Chế độ Lưới/Danh sách, Đặt lịch, Duyệt hàng loạt */
  const [classSectionTab, setClassSectionTab] = useState(() => (
    normalizeTeachingRole(readTeacherProfileLocal(user?.uid)?.teachingRole) === 'subject' ? 'linked' : 'my'
  )); // 'my' | 'linked'

  useEffect(() => {
    if (classTabUserTouchedRef.current) return;
    if (teachingRole === 'subject' && homeroomClasses.length === 0) {
      setClassSectionTab('linked');
    } else if (teachingRole === 'homeroom') {
      setClassSectionTab('my');
    }
  }, [teachingRole, homeroomClasses.length]);
  const [classViewMode, setClassViewMode] = useState('grid'); // 'grid' | 'list'
  const [classSort, setClassSort] = useState('name'); // 'name' | 'members' | 'exams'
  const [classFilter, setClassFilter] = useState('all'); // 'all' | 'pending' | 'hasExams'

  /* Bảng Tìm Kiếm & Lệnh Nhanh Toàn Cục (Ctrl+K Command Palette) */
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toolkitOpen, setToolkitOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  const [examSort, setExamSort] = useState('newest'); // 'newest' | 'title' | 'subs'
  const [scheduleExamModal, setScheduleExamModal] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({ opensAt: '', closesAt: '' });
  const [scheduleSaving, setScheduleSaving] = useState(false);

  const [sessionViewMode, setSessionViewMode] = useState('grid'); // 'grid' | 'list'
  const [sessionSort, setSessionSort] = useState('newest'); // 'newest' | 'active'

  const [retryStatusFilter, setRetryStatusFilter] = useState('pending'); // 'pending' | 'resolved' | 'all'
  const [retryClassFilter, setRetryClassFilter] = useState('all');
  const [selectedRetryIds, setSelectedRetryIds] = useState(() => new Set());
  const [bulkRetryBusy, setBulkRetryBusy] = useState(false);
  const [bulkRetryNote, setBulkRetryNote] = useState('');

  const [allRetryRequests, setRetryRequests] = useState([]);
  /* Yêu cầu theo NGƯỜI TẠO ĐỀ (bắt cả đề không gắn lớp — trước đây bị mất) */
  const [teacherRetryRequests, setTeacherRetryRequests] = useState([]);
  const retryRequests = useMemo(() => {
    const byId = new Map();
    for (const r of [...allRetryRequests, ...teacherRetryRequests]) byId.set(r.id, r);
    return [...byId.values()].filter(
      (r) => r.teacherId === user?.uid || classes.some((c) => c.id === r.classId)
    );
  }, [allRetryRequests, teacherRetryRequests, classes, user?.uid]);

  /* ❗ MỚI: sửa đề đã tạo (thông tin + câu hỏi + camera/chống gian lận) */
  const [editingExam, setEditingExam] = useState(null);
  const [openSessionStudio, setOpenSessionStudio] = useState(null);

  const [allowances, setAllowances] = useState({});
  const [retryNotes, setRetryNotes] = useState({});
  const [retryActioning, setRetryActioning] = useState(null);

  const toastTimer = useRef(null);
  const say = useCallback((text, tone = 'info', opts = {}) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    setToastTone(tone);
    const hasUndo = typeof opts?.onUndo === 'function';
    setToastUndo(hasUndo ? { label: opts.undoLabel || 'Hoàn tác', onUndo: opts.onUndo } : null);
    toastTimer.current = setTimeout(() => {
      setToast(null);
      setToastUndo(null);
    }, hasUndo ? 6000 : 3000);
  }, []);

  const guardTeacherVip = useCallback((reason = '') => {
    if (isTeacherVip) return true;
    const msg = reason || `Tính năng này dành riêng cho Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`;
    say(msg, 'error');
    openTeacherUpgrade(msg);
    return false;
  }, [isTeacherVip, openTeacherUpgrade, say]);

  const openCreateClassGuarded = useCallback((defaultRole = null) => {
    const fallbackRole = teachingRole === 'subject' ? 'subject' : 'homeroom';
    const roleVal = typeof defaultRole === 'string' && (defaultRole === 'subject' || defaultRole === 'homeroom')
      ? defaultRole
      : fallbackRole;
    if (!isTeacherVip && classes.length >= FREE_TEACHER_LIMITS.maxClasses) {
      guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxClasses} lớp học. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để tạo không giới hạn lớp học.`);
      return;
    }
    setCreateClassDefaultRole(roleVal);
    setShowCreateClass(true);
  }, [isTeacherVip, classes.length, guardTeacherVip, teachingRole]);

  const toggleAiChatGuarded = useCallback(() => {
    setAiChatOpen((v) => !v);
  }, []);

  useEffect(() => {
    if (pro.loading || !user?.uid || !classes.length) return;
    const targetCap = isTeacherVip ? null : FREE_TEACHER_LIMITS.maxStudentsPerClass;
    classes.forEach((cls) => {
      if (!cls?.id || cls.teacherId !== user.uid) return;
      const curCap = cls.maxStudents ?? null;
      if (curCap !== targetCap) {
        updateClass(cls.id, { maxStudents: targetCap }).catch(() => {});
      }
    });
  }, [pro.loading, user?.uid, isTeacherVip, classes]);

  /* Phím tắt toàn cục Khu vực Giáo viên: Ctrl+K mở Bảng lệnh nhanh, "/" tìm kiếm, "N" tạo mới, "Esc" đóng cửa sổ */
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery('');
        setCmdIndex(0);
        return;
      }
      const tag = (e.target?.tagName || '').toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if (e.key === 'Escape') {
        if (aiChatOpen) { setAiChatOpen(false); return; }
        if (cmdOpen) { setCmdOpen(false); return; }
        if (confirmState) { setConfirmState(null); return; }
        if (copyExamTarget) { setCopyExamTarget(null); return; }
        if (scheduleExamModal) { setScheduleExamModal(null); return; }
        if (showCreateClass) { setShowCreateClass(false); return; }
        if (showClassPicker) { setShowClassPicker(false); return; }
        if (shareClass) { setShareClass(null); return; }
        if (bellOpen) { setBellOpen(false); return; }
        if (detailExamModal) { setDetailExamModal(null); return; }
        if (openSessionStudio) { setOpenSessionStudio(null); return; }
        if (selectedExam) { setSelectedExam(null); return; }
        if (editingExam) { setEditingExam(null); return; }
        if (previewExam) { setPreviewExam(null); return; }
        if (selectedClass) { setSelectedClass(null); return; }
        return;
      }
      if (isInput || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/') {
        const searchEl = document.querySelector('.vt-search-input, .vt-search input, .ta-search-input, .qb-search input, .st-search');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        } else {
          e.preventDefault();
          setCmdOpen(true);
          setCmdQuery('');
          setCmdIndex(0);
        }
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (section === 'classes') openCreateClassGuarded();
        else openNewExamRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cmdOpen, confirmState, scheduleExamModal, showCreateClass, showClassPicker,
    shareClass, bellOpen, detailExamModal, openSessionStudio, selectedExam,
    editingExam, previewExam, selectedClass, section,
    aiChatOpen, copyExamTarget, openCreateClassGuarded,
  ]);

  const showAdminLink = checkAdmin(user);

  /* Live timer — chỉ chạy khi thực sự có session live còn thời gian */
  const hasLiveSessions = useMemo(
    () => sessions.some((s) => s.status === 'live' && timeRemaining(s, now) > 0),
    [sessions, now]
  );
  useEffect(() => {
    if (!hasLiveSessions) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [hasLiveSessions]);

  /* Thông báo: chỉ nghe đúng hộp thư của mình; lỗi quyền không làm hỏng dashboard */
  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = watchNotices(
      user.uid,
      (list) => { setNotices(list); setNoticesErr(''); },
      (err) => {
        setNotices([]);
        setNoticesErr(err?.code === 'permission-denied'
          ? 'Chưa có quyền đọc thông báo — cần deploy firestore.rules (mục notices).'
          : 'Không tải được thông báo.');
      },
    );
    return () => unsub?.();
  }, [user?.uid]);

  const unreadNotices = useMemo(() => unreadCount(notices), [notices]);
  const noticeGroups = useMemo(() => groupNotices(notices), [notices]);

  const openNotice = async (n) => {
    setBellOpen(false);
    if (!n.read) { try { await markNoticeRead(n.id); } catch { /* bỏ qua */ } }
    const cls = classById[n.classId];
    if (!cls) {
      say('Lớp này không còn trong danh sách của bạn (có thể đã bị xoá hoặc bạn đã gỡ liên kết).', 'error');
      return;
    }
    setDetailTab(n.tab || 'teachers');
    setSelectedClass(cls);
  };

  const goSection = (key) => {
    if (key === 'link') {
      setSection('classes');
      setClassSectionTab('linked');
    } else {
      setSection(key);
    }
    setSubTab('all');
    setSearch('');
    /* Rời trang tạo đề → bỏ khoá lớp của luồng "giao đề lớp khác",
       tránh lần sau vào "AI Tạo đề" vẫn bị ghim vào lớp cũ. */
    if (key !== 'create') {
      setExtCreate(false);
      setExtClass(null);
    }
  };

  const focusGvbmKeyInput = () => {
    setGvbmHighlight(true);
    setTimeout(() => setGvbmHighlight(false), 1600);
    const el = document.querySelector('input[data-gvbm-key-input="true"]');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  /* ---------- LOAD ---------- */
  const subsCacheRef = useRef({});

  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    setLoadError('');
    try {
      const [cls, ex, sess] = await Promise.all([
        getClassesByTeacher(user.uid).catch(() => []),
        getExamsByTeacher(user.uid).catch(() => []),
        getSessionsByTeacher(user.uid).catch(() => []),
      ]);

      /* Lấy thêm các đề do GV bộ môn (GVBM) giao vào các lớp chủ nhiệm của tôi */
      let combinedExams = [...ex];
      try {
        const classExamArrays = await Promise.all(
          cls.map((c) => getExamsByClass(c.id).catch(() => []))
        );
        const seenIds = new Set(combinedExams.map((e) => e.id));
        const extraClassExams = [];
        classExamArrays.flat().forEach((ce) => {
          if (ce && ce.id && !seenIds.has(ce.id)) {
            seenIds.add(ce.id);
            extraClassExams.push(ce);
          }
        });
        const hydratedExtra = await Promise.all(
          extraClassExams.map((ce) => hydrateExamAnswerKey(ce).catch(() => ce))
        );
        combinedExams.push(...hydratedExtra);
      } catch (e) {
        console.warn('[TeacherDashboard] Không tải được đề của lớp chủ nhiệm:', e);
      }

      setClasses((prev) => {
        const map = new Map(cls.map((c) => [c.id, c]));
        prev.forEach((p) => {
          if (p?.id && /^local-/.test(String(p.id)) && !map.has(p.id)) map.set(p.id, p);
        });
        return Array.from(map.values());
      });
      setExams((prev) => {
        const map = new Map(combinedExams.map((e) => [e.id, e]));
        prev.forEach((p) => {
          if (p?.id && /^local-/.test(String(p.id)) && !map.has(p.id)) map.set(p.id, p);
        });
        const res = Array.from(map.values());
        res.sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0));
        return res;
      });
      setSessions(() => {
        const res = [...sess];
        res.sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
        return res;
      });
      setLoading(false); // Dashboard hiển thị ngay lập tức, không để giáo viên chờ lâu

      /* Lớp đã liên kết bằng key (GVBM) — đề giao cho lớp đó cần tên lớp/môn/chủ nhiệm
         để hiển thị đúng thay vì "Lớp —". Lỗi quyền (chưa deploy rules) không được
         làm hỏng phần còn lại của dashboard. */
      try {
        const links = await listMyLinkedClasses(user.uid);
        const docs = await Promise.all(links.map(async (l) => {
          try {
            const c = await getClassById(l.classId);
            return c ? { ...c, _linked: true, _mySubject: l.subject || '' } : null;
          } catch {
            return null;
          }
        }));
        setLinkedClasses(docs.filter(Boolean));
      } catch {
        setLinkedClasses([]);
      }

      const priorityExams = combinedExams.slice(0, 8);
      const priorityPatch = {};
      await Promise.all(priorityExams.map(async (e) => {
        try {
          const s = await getSubmissionsByExam(e.id);
          priorityPatch[e.id] = s;
        } catch {
          // keep existing cached submissions for this exam on network error
        }
      }));
      setSubmissionsMap((prev) => ({ ...prev, ...priorityPatch }));

      if (combinedExams.length > 8) {
        const remaining = combinedExams.slice(8);
        Promise.all(remaining.map(async (e) => {
          try {
            const s = await getSubmissionsByExam(e.id);
            return { id: e.id, subs: s, ok: true };
          } catch {
            return { id: e.id, subs: [], ok: false };
          }
        })).then((results) => {
          setSubmissionsMap((prev) => {
            const next = { ...prev };
            results.forEach((r) => {
              if (r.ok || !next[r.id]) next[r.id] = r.subs;
            });
            return next;
          });
        });
      }
    } catch (err) {
      console.error('[TeacherDashboard] load error:', err);
      setLoadError(err.message || 'Không tải được dữ liệu lớp học.');
      say('Không tải được dữ liệu. Vui lòng thử lại.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, say]);

  useEffect(() => { refresh(); }, [refresh]);

  /* Realtime: Lắng nghe toàn bộ phiên thi của giáo viên theo thời gian thực */
  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = listenSessionsByTeacher(user.uid, (freshList) => {
      const sorted = [...(freshList || [])].sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
      setSessions(sorted);
    });
    return () => unsub?.();
  }, [user?.uid]);

  /* Realtime: Lắng nghe toàn bộ đề thi của giáo viên theo thời gian thực (tạo/nhân bản đề xuất hiện ngay) */
  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = listenExamsByTeacher(user.uid, (freshExams) => {
      setExams((prev) => {
        const freshMap = new Map(freshExams.map((e) => [e.id, e]));
        const others = prev.filter((e) => e.teacherId && e.teacherId !== user.uid);
        const combined = [...freshExams, ...others];
        combined.sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0));
        return combined;
      });
    });
    return () => unsub?.();
  }, [user?.uid]);

  /* Realtime: Lắng nghe danh sách lớp của giáo viên theo thời gian thực */
  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = listenClassesByTeacher(user.uid, (freshClasses) => {
      setClasses(freshClasses);
    });
    return () => unsub?.();
  }, [user?.uid]);

  /* Realtime live session progress / proctoring */
  const liveIdsKey = sessions.filter((s) => s.status === 'live').map((s) => s.id).join(',');
  useEffect(() => {
    if (!liveIdsKey) return undefined;
    const unsubs = liveIdsKey.split(',').map((id) =>
      listenSession(id, (updated) => {
        if (!updated) return;
        setSessions((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      })
    );
    return () => unsubs.forEach((u) => u && u());
  }, [liveIdsKey]);

  /* Realtime retry requests */
  const classIdsKey = classes.map((c) => c.id).sort().join(',');
  useEffect(() => {
    if (!user?.uid) return undefined;
    const ids = classIdsKey ? classIdsKey.split(',') : [];
    const unsub = listenRetryRequestsByClasses(
      ids,
      (list) => setRetryRequests(list || []),
      (err) => say(`Không đọc được yêu cầu thi lại (${err.code || 'lỗi'}).`, 'error')
    );
    return () => unsub?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, classIdsKey]);

  /* ❗ MỚI: lắng nghe yêu cầu theo NGƯỜI TẠO ĐỀ — đề Supabase không có classId,
     nên trước đây mọi yêu cầu thi lại của loại đề này không bao giờ tới giáo viên */
  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = listenRetryRequestsByTeacher(
      user.uid,
      (list) => setTeacherRetryRequests(list || []),
      (err) => say(`Không đọc được yêu cầu thi lại (${err.code || 'lỗi'}).`, 'error')
    );
    return () => unsub?.();
  }, [user?.uid]);

  /* Realtime submissions: Tự động cập nhật bài nộp của học sinh ngay khi vừa nộp */
  const allClassIdsKey = [...classes, ...linkedClasses].map((c) => c.id).filter(Boolean).sort().join(',');
  useEffect(() => {
    if (!allClassIdsKey) return undefined;
    const ids = allClassIdsKey.split(',');
    const unsubs = ids.map((cid) =>
      listenSubmissionsByClass(cid, (list) => {
        const safeList = Array.isArray(list) ? list : [];
        setSubmissionsMap((prev) => {
          const next = { ...prev };
          const incomingIds = new Set(safeList.map((s) => s.id).filter(Boolean));
          Object.keys(next).forEach((eid) => {
            const oldArr = next[eid] || [];
            if (oldArr.some((s) => s?.classId === cid)) {
              const kept = oldArr.filter((s) => s?.classId !== cid || incomingIds.has(s.id));
              if (kept.length !== oldArr.length) next[eid] = kept;
            }
          });
          const touchedExams = new Set();
          safeList.forEach((sub) => {
            if (!sub.examId) return;
            if (!touchedExams.has(sub.examId)) {
              touchedExams.add(sub.examId);
              next[sub.examId] = [...(next[sub.examId] || [])];
            }
            const arr = next[sub.examId];
            const idx = arr.findIndex((x) => x.id === sub.id);
            if (idx >= 0) arr[idx] = sub;
            else arr.unshift(sub);
          });
          return next;
        });
      })
    );
    return () => unsubs.forEach((u) => u && u());
  }, [allClassIdsKey]);

  /* Lắng nghe nộp bài mới từ học sinh trong cùng trình duyệt (storage event giữa các tab) */
  useEffect(() => {
    const handleSubChange = () => {
      subsCacheRef.current = {};
      refresh().catch(() => {});
    };
    const onStorageEvent = (e) => {
      if (e.key === 'cs-last-submission-ts' || e.key === 'cs-submit-queue-v1') {
        handleSubChange();
      }
    };
    window.addEventListener('storage', onStorageEvent);
    window.addEventListener('cs-submission-created', handleSubChange);
    return () => {
      window.removeEventListener('storage', onStorageEvent);
      window.removeEventListener('cs-submission-created', handleSubChange);
    };
  }, [refresh]);

  /* Load allowances khi chọn lớp (có guard tránh ghi đè modal đã đóng hoặc mất _linked/_mySubject) */
  useEffect(() => {
    const classId = selectedClass?.id;
    if (!classId) {
      setAllowances({});
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const [fresh, nextAllowances] = await Promise.all([
          getClassById(classId),
          getClassAllowances(classId),
        ]);
        if (cancelled) return;
        if (fresh) {
          setSelectedClass((prev) => (prev && prev.id === fresh.id ? { ...prev, ...fresh } : prev));
        }
        setAllowances(nextAllowances || {});
      } catch (e) {
        if (!cancelled) console.warn(e);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedClass?.id]);

  /* Helper dùng chung sau khi tạo/nhập/trộn đề thành công: đồng bộ state, mở thư mục lớp và báo GVCN nếu là lớp liên kết */
  const handleExamPersisted = useCallback((createdExam, { navigateToExams = true } = {}) => {
    if (!createdExam?.id) return null;
    subsCacheRef.current = {};
    setExams((prev) => [createdExam, ...prev.filter((x) => x.id !== createdExam.id)]);
    const groupKey = createdExam.classId || '__none__';
    setOpenGroups((prev) => {
      const next = new Set(prev);
      next.add(groupKey);
      return next;
    });
    const targetCls = [...classes, ...linkedClasses].find((c) => c.id === createdExam.classId);
    if (targetCls?._linked && targetCls?.teacherId && targetCls.teacherId !== user?.uid) {
      notifyClassOwner({
        type: 'exam_assigned',
        toUid: targetCls.teacherId,
        actorId: user.uid,
        actorName: user.displayName || user.email || 'Giáo viên',
        classId: targetCls.id,
        className: targetCls.name,
        subject: createdExam.subject || targetCls.subject || '',
        title: createdExam.title || 'Đề mới',
        body: `vừa giao đề “${createdExam.title || 'Đề mới'}” cho lớp ${targetCls.name || ''}.`,
        tab: 'exams',
      }).catch(() => {});
    }
    if (navigateToExams) goSection('exams');
    refresh().catch(() => {});
    return targetCls || null;
  }, [classes, linkedClasses, user, refresh]);

  /* FIX #5: Refresh trước khi mở AI Studio + hỗ trợ truyền Preset từ InsightPanel */
  const openNewExam = async (presetOrEvent = null) => {
    const validPreset = (presetOrEvent && typeof presetOrEvent === 'object' && !presetOrEvent.nativeEvent && !presetOrEvent.target)
      ? presetOrEvent
      : null;
    setAiPreset(validPreset);

    if (classes.length === 0 && linkedClasses.length === 0) {
      say('Hãy tạo hoặc liên kết lớp trước khi tạo đề', 'error');
      goSection('classes');
      return;
    }

    try {
      subsCacheRef.current = {};
      await refresh();
    } catch (e) {
      console.warn('[TeacherDashboard] refresh trước AI Studio lỗi:', e);
    }

    if (validPreset?.classId) {
      const ownTarget = classes.find((c) => c.id === validPreset.classId);
      if (ownTarget) {
        setExtCreate(false);
        setExtClass(null);
        setSelectedClass(ownTarget);
        goSection('create');
        return;
      }
      const linkedTarget = linkedClasses.find((c) => c.id === validPreset.classId);
      if (linkedTarget) {
        setSelectedClass(null);
        setExtClass(linkedTarget);
        setExtCreate(true);
        goSection('create');
        return;
      }
    }

    if (classes.length === 1 && linkedClasses.length === 0) {
      setSelectedClass(classes[0]);
      goSection('create');
      return;
    }
    if (classes.length === 0 && linkedClasses.length === 1) {
      setExtClass(linkedClasses[0]);
      setExtCreate(true);
      goSection('create');
      return;
    }
    setShowClassPicker(true);
  };

  /* ---------- ACTIONS ---------- */
  const copyText = useCallback(async (text, keyId, msg = 'Đã sao chép') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(keyId);
      say(msg, 'success');
      setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      say('Không sao chép được', 'error');
    }
  }, [say]);

  openNewExamRef.current = openNewExam;

  const handleCreateClass = async (payload = null) => {
    const clsName = String(payload?.name ?? newClassName ?? '').trim();
    const clsRole = payload?.classRole === 'subject' ? 'subject' : 'homeroom';
    const rawSubject = payload?.subject || (clsRole === 'subject' ? (primarySubject || newClassSubject) : '');
    const clsSubject = rawSubject
      ? (rawSubject === HOMEROOM_MULTI_SUBJECT ? HOMEROOM_MULTI_SUBJECT : normalizeSubjectOption(rawSubject, rawSubject))
      : (clsRole === 'homeroom' ? HOMEROOM_MULTI_SUBJECT : (primarySubject || 'Chuyên môn'));
    const clsGrade = payload?.grade || newClassGrade || '10';
    const clsYear = payload?.schoolYear || getDefaultSchoolYear();
    const clsDescription = String(payload?.description || '').trim();
    const requireApproval = payload?.requireApproval !== false;
    const initialMembers = Array.isArray(payload?.initialMembers) ? payload.initialMembers : [];
    if (!clsName) return null;
    if (!isTeacherVip && classes.length >= FREE_TEACHER_LIMITS.maxClasses) {
      guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxClasses} lớp học. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để tạo không giới hạn.`);
      return null;
    }
    try {
      const createdCls = await createClass({
        name: clsName,
        subject: clsSubject,
        grade: clsGrade,
        schoolYear: clsYear,
        description: clsDescription,
        initialMembers,
        teacherId: user.uid,
        teacherName: user.displayName || user.email,
        requireApproval,
        maxStudents: isTeacherVip ? null : FREE_TEACHER_LIMITS.maxStudentsPerClass,
        classRole: clsRole,
      });
      if (createdCls?.id) {
        setClasses((prev) => [createdCls, ...prev.filter((c) => c.id !== createdCls.id)]);
      }
      setNewClassName('');
      if (clsSubject && clsSubject !== HOMEROOM_MULTI_SUBJECT) setNewClassSubject(clsSubject);
      if (clsGrade) setNewClassGrade(String(clsGrade));
      setClassSectionTab(clsRole === 'subject' ? 'linked' : 'my');
      const countNote = createdCls?.members?.length ? ` · ${createdCls.members.length} học sinh` : '';
      if (createdCls?._localOnly) {
        say(
          `Đã lưu tạm lớp ${clsName} trên thiết bị (chưa đồng bộ đám mây — học sinh chưa thể dùng mã lớp ngay).`,
          'warning'
        );
      } else {
        say(`Đã tạo lớp ${clsName} (${clsSubject} · Khối ${clsGrade}${clsYear ? ` · ${clsYear}` : ''}${countNote})`, 'success');
      }
      refresh().catch(() => {});
      return createdCls;
    } catch (e) {
      say('Lỗi: ' + e.message, 'error');
      return false;
    }
  };

  /* Giao / Nhân bản đề có sẵn sang một lớp khác (bao gồm cả lớp liên kết) */
  const handleCopyExamToClass = async () => {
    if (!copyExamTarget || !copyTargetClassId) return;
    if (!isTeacherVip && exams.length >= FREE_TEACHER_LIMITS.maxExams) {
      guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxExams} đề kiểm tra. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để nhân bản & giao không giới hạn.`);
      return;
    }
    const targetCls = [...classes, ...linkedClasses].find((c) => c.id === copyTargetClassId);
    setCopyExamBusy(true);
    try {
      const hydrated = await hydrateExamAnswerKey(copyExamTarget).catch(() => copyExamTarget);
      const cloned = await createExam({
        teacherId: user.uid,
        teacherName: user.displayName || user.email,
        classId: copyTargetClassId,
        title: hydrated.title || 'Đề kiểm tra',
        description: hydrated.description || '',
        duration: hydrated.duration || 45,
        questions: hydrated.questions || [],
        showAnswerAfter: hydrated.showAnswerAfter ?? true,
        allowRetry: hydrated.allowRetry ?? false,
        shuffle: hydrated.shuffle ?? true,
        proctor: hydrated.proctor,
        subject: hydrated.subject || targetCls?._mySubject || targetCls?.subject || '',
        grade: hydrated.grade || targetCls?.grade || '',
        gradeType: hydrated.gradeType || '',
        source: hydrated.source || 'assigned-copy',
      });
      setExams((prev) => [cloned, ...prev]);
      if (targetCls?._linked && targetCls?.teacherId && targetCls.teacherId !== user.uid) {
        try {
          await notifyClassOwner({
            type: 'exam_assigned',
            toUid: targetCls.teacherId,
            actorId: user.uid,
            actorName: user.displayName || user.email || 'Giáo viên',
            classId: targetCls.id,
            className: targetCls.name,
            subject: cloned.subject || '',
            title: cloned.title,
            body: `vừa giao đề “${cloned.title}” sang lớp ${targetCls.name || ''}.`,
            tab: 'exams',
          });
        } catch { /* ignore */ }
      }
      setCopyExamTarget(null);
      say(`Đã giao đề “${cloned.title}” sang lớp ${targetCls?.name || copyTargetClassId}`, 'success', {
        undoLabel: 'Hoàn tác',
        onUndo: async () => {
          try {
            await deleteExamFs(cloned.id);
            setExams((prev) => prev.filter((e) => e.id !== cloned.id));
            say('Đã thu hồi đề vừa giao sang lớp khác', 'info');
          } catch { /* ignore */ }
        },
      });
    } catch (e) {
      say('Không giao được đề sang lớp khác: ' + (e.message || e), 'error');
    } finally {
      setCopyExamBusy(false);
    }
  };

  const persistAssignedShuffledExam = async (assignPayload) => {
    if (!isTeacherVip && exams.length >= FREE_TEACHER_LIMITS.maxExams) {
      guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxExams} đề kiểm tra. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để giao & trộn đề không giới hạn.`);
      throw new Error(`Đã đạt giới hạn ${FREE_TEACHER_LIMITS.maxExams} đề kiểm tra của gói Giáo viên Free.`);
    }
    try {
      const targetClassId = assignPayload?.classId !== undefined
        ? assignPayload.classId
        : (classes[0]?.id || linkedClasses[0]?.id || '');
      const isDraft = Boolean(assignPayload?.isDraft || !targetClassId);
      const created = await createExam({
        teacherId: user.uid,
        teacherName: user.displayName || user.email,
        classId: isDraft ? '' : targetClassId,
        isDraft,
        title: assignPayload?.title || assignPayload?.examTitle || 'Đề thi đã trộn mã',
        description: assignPayload?.description || '',
        duration: Number(assignPayload?.duration) || 45,
        questions: assignPayload?.questions || [],
        subject: assignPayload?.subject || primarySubject || 'Chuyên môn',
        grade: assignPayload?.grade || '12',
        gradeType: assignPayload?.gradeType || '',
        shuffle: assignPayload?.shuffle ?? true,
        showAnswerAfter: assignPayload?.showAnswerAfter ?? true,
        allowRetry: assignPayload?.allowRetry ?? false,
        proctor: assignPayload?.proctor,
        source: 'shuffled-assign',
      });
      const targetCls = handleExamPersisted(created, { navigateToExams: false });
      say(
        targetCls
          ? `Đã giao đề “${created.title}” cho lớp ${targetCls.name}!`
          : `Đã lưu bản nháp “${created.title}” vào Kho đề!`,
        'success'
      );
      return created;
    } catch (err) {
      say('Không giao được đề: ' + (err?.message || err), 'error');
      throw err;
    }
  };

  const handleStartSession = useCallback((exam = null) => {
    if (!guardTeacherVip(`Mở phòng thi Giám sát trực tiếp (LIVE Proctor) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) {
      return;
    }
    setOpenSessionStudio({ initialExam: exam || null });
  }, [guardTeacherVip]);

  const handleEndSession = useCallback((session) => {
    setConfirmState({
      title: 'Kết thúc phòng thi?',
      body: `Tất cả HS đang làm bài "${session.title}" sẽ được yêu cầu nộp bài ngay.`,
      okLabel: 'Kết thúc',
      danger: true,
      onOk: async () => {
        try {
          await endExamSession(session.id);
          setSessions((prev) =>
            prev.map((s) => (s.id === session.id ? { ...s, status: 'ended', endedAtMs: Date.now() } : s))
          );
          say('Đã kết thúc phòng thi', 'success');
        } catch (e) {
          say('Không kết thúc được: ' + e.message, 'error');
        }
      },
    });
  }, [say]);

  const handleDeleteSession = useCallback((s) => {
    setConfirmState({
      title: 'Xóa phiên thi?',
      body: `Phiên "${s.title}" và dữ liệu giám sát sẽ bị xóa khỏi danh sách.`,
      okLabel: 'Xóa',
      danger: true,
      onOk: async () => {
        try {
          await deleteExamSession(s.id);
          setSessions((prev) => prev.filter((x) => x.id !== s.id));
          say('Đã xóa phiên', 'success');
        } catch (e) {
          say('Không xóa được: ' + e.message, 'error');
        }
      },
    });
  }, [say]);

  const handleDeleteExam = useCallback((exam) => {
    setConfirmState({
      title: 'Xóa đề thi?',
      body: `Đề "${exam.title}" sẽ bị xóa khỏi danh sách. Bạn có thể bấm Hoàn tác trong 6 giây sau khi xóa.`,
      okLabel: 'Xóa đề',
      danger: true,
      onOk: async () => {
        const snapshot = await hydrateExamAnswerKey(exam).catch(() => ({ ...exam }));
        try {
          await deleteExamFs(exam.id);
          setExams((prev) => prev.filter((e) => e.id !== exam.id));
          setDetailExamModal((cur) => (cur?.id === exam.id ? null : cur));
          delete subsCacheRef.current[exam.id];
          say(`Đã xóa đề “${exam.title}”`, 'success', {
            undoLabel: 'Hoàn tác',
            onUndo: async () => {
              try {
                const { id: _id, token: _token, ...rest } = snapshot;
                const recreated = await createExam({
                  ...rest,
                  isDraft: Boolean(snapshot.isDraft || !snapshot.classId),
                  teacherId: user.uid,
                  teacherName: user.displayName || user.email,
                });
                setExams((prev) => [recreated, ...prev]);
                say(`Đã khôi phục đề “${snapshot.title}”`, 'success');
              } catch (err) {
                say('Không khôi phục được đề: ' + (err.message || err), 'error');
              }
            },
          });
        } catch (e) {
          say('Lỗi: ' + e.message, 'error');
        }
      },
    });
  }, [say, user]);

  /* Nhân bản đề thi (Mục D4) */
  const handleDuplicateExam = useCallback(async (exam) => {
    if (!isTeacherVip && exams.length >= FREE_TEACHER_LIMITS.maxExams) {
      guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxExams} đề kiểm tra. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để nhân bản không giới hạn.`);
      return;
    }
    try {
      const hydrated = await hydrateExamAnswerKey(exam).catch(() => exam);
      const copyTitle = `${hydrated.title || 'Đề kiểm tra'} (Bản sao)`;
      const duplicated = await createExam({
        teacherId: user.uid,
        teacherName: user.displayName || user.email,
        classId: hydrated.classId || '',
        isDraft: Boolean(hydrated.isDraft || !hydrated.classId),
        title: copyTitle,
        description: hydrated.description || '',
        duration: hydrated.duration || 45,
        questions: hydrated.questions || [],
        showAnswerAfter: hydrated.showAnswerAfter ?? true,
        allowRetry: hydrated.allowRetry ?? false,
        shuffle: hydrated.shuffle ?? true,
        proctor: hydrated.proctor,
        subject: hydrated.subject,
        grade: hydrated.grade,
        gradeType: hydrated.gradeType || '',
        source: hydrated.source || 'duplicate',
      });
      setExams((prev) => [duplicated, ...prev]);
      say(`Đã nhân bản đề “${copyTitle}”`, 'success', {
        undoLabel: 'Hoàn tác',
        onUndo: async () => {
          try {
            await deleteExamFs(duplicated.id);
            setExams((prev) => prev.filter((e) => e.id !== duplicated.id));
            say('Đã hủy bản nhân bản', 'info');
          } catch { /* ignore */ }
        },
      });
    } catch (e) {
      say('Không nhân bản được đề: ' + (e.message || e), 'error');
    }
  }, [user, say, isTeacherVip, exams.length, guardTeacherVip]);

  /* Đặt lịch mở / đóng đề thi (Mục D4) */
  const openScheduleModal = useCallback((exam) => {
    const toLocalInput = (val) => {
      if (!val) return '';
      const ms = tsMs(val);
      if (!ms) return '';
      const d = new Date(ms - new Date().getTimezoneOffset() * 60000);
      return d.toISOString().slice(0, 16);
    };
    setScheduleExamModal(exam);
    setScheduleForm({
      opensAt: toLocalInput(exam.opensAt),
      closesAt: toLocalInput(exam.closesAt),
    });
  }, []);

  const handleSaveSchedule = async () => {
    if (!scheduleExamModal) return;
    const prevOpens = scheduleExamModal.opensAt || null;
    const prevCloses = scheduleExamModal.closesAt || null;
    const nextOpens = scheduleForm.opensAt ? new Date(scheduleForm.opensAt).toISOString() : null;
    const nextCloses = scheduleForm.closesAt ? new Date(scheduleForm.closesAt).toISOString() : null;
    if (nextOpens && nextCloses && new Date(nextOpens) >= new Date(nextCloses)) {
      say('Thời gian đóng đề phải sau thời gian mở đề.', 'error');
      return;
    }
    setScheduleSaving(true);
    try {
      const targetId = scheduleExamModal.id;
      await updateExam(targetId, { opensAt: nextOpens, closesAt: nextCloses });
      setExams((prev) => prev.map((e) => (
        e.id === targetId ? { ...e, opensAt: nextOpens, closesAt: nextCloses } : e
      )));
      setScheduleExamModal(null);
      say('Đã lưu lịch mở/đóng đề thi', 'success', {
        undoLabel: 'Hoàn tác',
        onUndo: async () => {
          await updateExam(targetId, { opensAt: prevOpens, closesAt: prevCloses });
          setExams((prev) => prev.map((e) => (
            e.id === targetId ? { ...e, opensAt: prevOpens, closesAt: prevCloses } : e
          )));
          say('Đã khôi phục lịch đề thi cũ', 'info');
        },
      });
    } catch (e) {
      say('Không lưu được lịch: ' + (e.message || e), 'error');
    } finally {
      setScheduleSaving(false);
    }
  };

  /* Xuất danh sách học sinh của 1 lớp ra Excel (.xlsx) */
  const exportClassRosterCsv = useCallback(async (cls) => {
    if (!guardTeacherVip(`Xuất danh sách học sinh Excel (.xlsx) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
    const members = cls?.members || [];
    const pending = cls?.pendingMembers || [];
    if (!members.length && !pending.length) {
      say('Lớp chưa có học sinh nào để xuất danh sách', 'error');
      return;
    }
    const safe = (cls.name || 'lop').replace(/[^\p{L}\p{N}]+/gu, '-');
    const rosterRows = [
      ...members.map((m, idx) => ({ stt: idx + 1, sbd: m.sbd || m.studentCode || m.code || '', name: m.name || 'Học sinh', email: m.email || '', status: 'Chính thức', key: cls.key || '' })),
      ...pending.map((m, idx) => ({ stt: members.length + idx + 1, sbd: m.sbd || m.studentCode || m.code || '', name: m.name || 'Học sinh', email: m.email || '', status: 'Chờ duyệt', key: cls.key || '' })),
    ];
    await exportStyledWorkbook({
      filename: `danh-sach-hoc-sinh-${safe}.xlsx`,
      mascot: 'hello',
      sheets: [{
        name: 'Danh sách Học sinh',
        mascot: 'hello',
        title: `DANH SÁCH THÀNH VIÊN LỚP ${(cls.name || '').toUpperCase()}`,
        subtitle: `Chính thức: ${members.length} HS · Chờ duyệt: ${pending.length} HS · Mã lớp: ${cls.key || '—'}`,
        columns: [
          { header: 'STT', key: 'stt', align: 'center', width: 8 },
          { header: 'Số báo danh', key: 'sbd', align: 'center', width: 15 },
          { header: 'Họ và tên học sinh', key: 'name', align: 'left', width: 28 },
          { header: 'Email / Ghi chú', key: 'email', align: 'left', width: 28 },
          { header: 'Trạng thái', key: 'status', align: 'center', isScoreBand: true, width: 16 },
          { header: 'Mã lớp', key: 'key', align: 'center', width: 14 },
        ],
        rows: rosterRows,
      }],
    });
    say(`Đã xuất danh sách ${members.length} học sinh lớp ${cls.name} (.xlsx)`, 'success');
  }, [say, guardTeacherVip]);

  const reloadClass = async (id) => {
    const fresh = await getClassById(id);
    setSelectedClass(fresh);
  };

  const handleRemoveMember = (cls, m) => {
    setConfirmState({
      title: 'Xóa khỏi lớp?',
      body: `${m.name} sẽ không còn thấy đề của lớp ${cls.name}.`,
      okLabel: 'Xóa',
      danger: true,
      onOk: async () => {
        try {
          await removeClassMember(cls.id, m.id);
          await refresh();
          await reloadClass(cls.id);
          say('Đã xóa thành viên', 'success');
        } catch (e) {
          say('Lỗi: ' + e.message, 'error');
        }
      },
    });
  };

  const handleApprove = async (cls, sid) => {
    const r = await approveMember(cls.id, sid, {
      isVip: isTeacherVip,
      maxStudents: isTeacherVip ? 0 : FREE_TEACHER_LIMITS.maxStudentsPerClass,
    });
    if (r.limitReached) {
      guardTeacherVip(r.error);
      return;
    }
    say(
      r.ok
        ? (r.mergedRoster
          ? `Đã duyệt và tự ghép SBD ${r.sbd || ''} từ danh sách Excel`
          : 'Đã duyệt vào lớp')
        : r.error,
      r.ok ? 'success' : 'error'
    );
    if (r.ok) { await reloadClass(cls.id); await refresh(); }
  };

  const handleReject = async (cls, sid) => {
    const r = await rejectMember(cls.id, sid);
    say(r.ok ? 'Đã từ chối' : r.error, r.ok ? 'success' : 'error');
    if (r.ok) { await reloadClass(cls.id); await refresh(); }
  };

  const handleApproveAll = async (cls) => {
    const r = await approveAllMembers(cls.id, {
      isVip: isTeacherVip,
      maxStudents: isTeacherVip ? 0 : FREE_TEACHER_LIMITS.maxStudentsPerClass,
    });
    if (r.limitReached) {
      guardTeacherVip(r.error);
      return;
    }
    if (r.ok && r.skippedByLimit > 0) {
      say(`Đã duyệt ${r.count} học sinh (còn ${r.skippedByLimit} em vượt quá giới hạn ${r.limit} HS/lớp gói Free). Nâng cấp VIP để duyệt hết!`, 'warning');
      await reloadClass(cls.id);
      await refresh();
      return;
    }
    say(
      r.ok
        ? `Đã duyệt ${r.count || 0} yêu cầu${r.mergedCount ? ` (tự ghép SBD cho ${r.mergedCount} HS)` : ''}`
        : r.error,
      r.ok ? 'success' : 'error'
    );
    if (r.ok) { await reloadClass(cls.id); await refresh(); }
  };

  const handleToggleApproval = async (cls, v) => {
    await setClassApproval(cls.id, v);
    await reloadClass(cls.id);
    await refresh();
    say(v ? 'Bật duyệt thành viên' : 'Tắt duyệt thành viên', 'success');
  };

  const handleRenameClass = async (cls, name) => {
    const next = (name || renameDraft).trim();
    if (!next) return;
    const r = await updateClass(cls.id, { name: next });
    say(r.ok ? 'Đã đổi tên lớp' : r.error, r.ok ? 'success' : 'error');
    if (r.ok) { setRenameDraft(''); await reloadClass(cls.id); await refresh(); }
  };

  const handleUpdateClassSettings = async (cls, patch = {}) => {
    if (!cls?.id) return;
    const r = await updateClass(cls.id, patch);
    if (!r.ok) {
      say(r.error || 'Không cập nhật được thông tin lớp', 'error');
      return;
    }
    setClasses((prev) => prev.map((c) => (c.id === cls.id ? { ...c, ...patch } : c)));
    setSelectedClass((cur) => (cur?.id === cls.id ? { ...cur, ...patch } : cur));
    if (patch.classRole === 'subject' && cls.classRole !== 'subject') {
      setClassSectionTab('linked');
      say(`Đã chuyển lớp ${patch.name || cls.name} sang Lớp Dạy bộ môn (${patch.subject || cls.subject})`, 'success');
    } else if (patch.classRole === 'homeroom' && cls.classRole === 'subject') {
      setClassSectionTab('my');
      say(`Đã chuyển lớp ${patch.name || cls.name} sang Lớp Chủ nhiệm (GVCN)`, 'success');
    } else {
      say('Đã cập nhật thông tin lớp học', 'success');
    }
    await reloadClass(cls.id);
    await refresh();
  };

  const handleSaveTeacherSetup = async (prefsPatch) => {
    const next = await saveTeacherPreferences(user?.uid, prefsPatch, { user, syncExamPrefs: true });
    setTeacherProfile(next);
    setSetupModalOpen(false);
    setSetupFirstTime(false);
    if (next.mainSubject) setNewClassSubject(next.mainSubject);
    if (next.teachingRole === 'subject') {
      classTabUserTouchedRef.current = false;
      setClassSectionTab('linked');
    } else if (next.teachingRole === 'homeroom') {
      classTabUserTouchedRef.current = false;
      setClassSectionTab('my');
    }
    const roleMeta = getTeachingRoleMeta(next.teachingRole);
    say(
      next.mainSubject
        ? `Đã lưu cài đặt: ${roleMeta.shortLabel} · Môn mặc định ${next.mainSubject}`
        : `Đã lưu cài đặt: ${roleMeta.shortLabel}`,
      'success'
    );
  };

  const handleDismissTeacherSetup = async () => {
    setSetupModalOpen(false);
    setSetupFirstTime(false);
    const next = await dismissTeacherQuickSetup(user?.uid, { user });
    setTeacherProfile(next);
  };

  const handleRegenKey = (cls) => {
    setConfirmState({
      title: 'Đổi mã lớp?',
      body: 'Mã cũ sẽ không dùng được nữa. Học sinh mới phải nhập mã mới.',
      okLabel: 'Đổi mã',
      danger: true,
      onOk: async () => {
        const r = await regenerateClassKey(cls.id);
        if (!r.ok) { say(r.error, 'error'); return; }
        say(`Mã mới: ${r.key}`, 'success');
        await reloadClass(cls.id);
        await refresh();
        setShareClass({ ...cls, key: r.key });
      },
    });
  };

  const handleDeleteClass = (cls) => {
    setConfirmState({
      title: 'Xóa lớp?',
      body: `Lớp "${cls.name}", đề và bài nộp của lớp sẽ bị xóa. Không hoàn tác được.`,
      okLabel: 'Xóa lớp',
      danger: true,
      onOk: async () => {
        const r = await deleteClass(cls.id);
        if (!r.ok) { say(r.error, 'error'); return; }
        setSelectedClass(null);
        say('Đã xóa lớp', 'success');
        await refresh();
      },
    });
  };

  /* ============ DUYỆT THI LẠI (ĐƠN LẺ & HÀNG LOẠT — MỤC D4) ============ */
  const pickRetryNote = (req, noteOverride) =>
    (typeof noteOverride === 'string' && noteOverride.trim() ? noteOverride : retryNotes[req?.id] || '').trim();

  const handleApproveRetry = async (req, noteOverride = '') => {
    const note = pickRetryNote(req, noteOverride);
    setRetryActioning(req.id);
    const r = await approveRetry({
      permitId: req.id,
      teacherId: user.uid,
      note,
    });
    say(r.ok ? `Đã duyệt cho ${req.studentName} thi lại` : r.error, r.ok ? 'success' : 'error', r.ok ? {
      undoLabel: 'Hoàn tác (Từ chối lại)',
      onUndo: async () => {
        await denyRetry({ permitId: req.id, teacherId: user.uid, note: 'Hoàn tác duyệt' });
        say(`Đã hoàn tác duyệt của ${req.studentName}`, 'info');
      },
    } : {});
    if (r.ok) {
      setRetryNotes((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    }
    setRetryActioning(null);
  };

  const handleDenyRetry = async (req, noteOverride = '') => {
    const note = pickRetryNote(req, noteOverride);
    setRetryActioning(req.id);
    const r = await denyRetry({
      permitId: req.id,
      teacherId: user.uid,
      note,
    });
    say(r.ok ? `Đã từ chối ${req.studentName}` : r.error, r.ok ? 'success' : 'error', r.ok ? {
      undoLabel: 'Hoàn tác (Duyệt lại)',
      onUndo: async () => {
        await approveRetry({ permitId: req.id, teacherId: user.uid, note: 'Hoàn tác từ chối' });
        say(`Đã duyệt lại cho ${req.studentName}`, 'success');
      },
    } : {});
    if (r.ok) {
      setRetryNotes((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    }
    setRetryActioning(null);
  };

  const handleBulkRetryAction = async (mode = 'approve') => {
    const ids = [...selectedRetryIds];
    if (!ids.length) return;
    const targets = retryRequests.filter((r) => ids.includes(r.id) && r.status === 'pending');
    if (!targets.length) {
      say('Các yêu cầu đã chọn đều đã được xử lý.', 'error');
      return;
    }
    setBulkRetryBusy(true);
    const note = bulkRetryNote.trim();
    let okCount = 0;
    for (const req of targets) {
      try {
        const res = mode === 'approve'
          ? await approveRetry({ permitId: req.id, teacherId: user.uid, note: note || retryNotes[req.id] || '' })
          : await denyRetry({ permitId: req.id, teacherId: user.uid, note: note || retryNotes[req.id] || 'Không đủ điều kiện thi lại' });
        if (res?.ok) okCount += 1;
      } catch { /* ignore individual failure */ }
    }
    setBulkRetryBusy(false);
    setSelectedRetryIds(new Set());
    setBulkRetryNote('');
    say(
      mode === 'approve'
        ? `Đã duyệt hàng loạt ${okCount}/${targets.length} yêu cầu thi lại`
        : `Đã từ chối hàng loạt ${okCount}/${targets.length} yêu cầu`,
      'success',
    );
  };

  const handleToggleAllowance = async (cls, m, allowed) => {
    const r = await setStudentRetryAllowance({
      classId: cls.id,
      studentId: m.id,
      allowed,
      teacherId: user.uid,
    });
    if (r.ok) {
      setAllowances((prev) => ({ ...prev, [m.id]: allowed }));
      say(allowed ? `Đã bật thi lại cho ${m.name}` : `Đã khóa thi lại của ${m.name}`, 'success');
    } else {
      say(r.error || 'Lỗi', 'error');
    }
  };

  /* ---------- DERIVED ---------- */
  const q = search.trim().toLowerCase();

  const liveSessions = useMemo(
    () => sessions.filter((s) => s.status === 'live' && timeRemaining(s, now) > 0),
    [sessions, now]
  );

  const subsAll = useMemo(
    () => Object.entries(submissionsMap).flatMap(([examId, list]) => list.map((s) => ({ ...s, examId }))),
    [submissionsMap]
  );

  // Làm tròn mốc cutoff theo từng phút để live timer 1s không recompute toàn bộ biểu đồ thống kê mỗi giây
  const minuteBucket = Math.floor(now / 60000) * 60000;
  const cutoff = range === 'all' ? 0 : minuteBucket - Number(range) * 86400000;
  const subsInRange = useMemo(
    () => subsAll.filter((s) => {
      if (range === 'all') return true;
      const t = tsMs(s.submittedAt);
      return t > 0 && t >= cutoff;
    }),
    [subsAll, cutoff, range]
  );

  const avgPct = Math.round(avgOf(subsInRange.map(pctOf)));
  const passRate = subsInRange.length
    ? Math.round((subsInRange.filter((s) => pctOf(s) >= 50).length / subsInRange.length) * 100)
    : 0;
  const avgScore10 = (avgPct / 10).toFixed(1);

  const scoreDistOverview = useMemo(() => {
    if (!subsInRange.length) return { gioi: 0, kha: 0, tb: 0, yeu: 0, pcts: { gioi: 0, kha: 0, tb: 0, yeu: 0 } };
    const total = subsInRange.length;
    const gioi = subsInRange.filter((s) => pctOf(s) >= 80).length;
    const kha = subsInRange.filter((s) => pctOf(s) >= 65 && pctOf(s) < 80).length;
    const tb = subsInRange.filter((s) => pctOf(s) >= 50 && pctOf(s) < 65).length;
    const yeu = subsInRange.filter((s) => pctOf(s) < 50).length;
    return {
      gioi,
      kha,
      tb,
      yeu,
      total,
      pcts: {
        gioi: Math.round((gioi / total) * 100),
        kha: Math.round((kha / total) * 100),
        tb: Math.round((tb / total) * 100),
        yeu: Math.round((yeu / total) * 100),
      },
    };
  }, [subsInRange]);

  const classHealthGrade = useMemo(() => {
    if (!subsInRange.length) return { grade: '—', label: 'Chưa có bài nộp' };
    if (avgPct >= 85 && passRate >= 90) return { grade: 'A+', label: 'Xuất sắc' };
    if (avgPct >= 75 && passRate >= 80) return { grade: 'A', label: 'Tốt' };
    if (avgPct >= 65 && passRate >= 70) return { grade: 'B+', label: 'Khá' };
    if (avgPct >= 50) return { grade: 'B', label: 'Đạt chuẩn' };
    return { grade: 'C', label: 'Cần hỗ trợ' };
  }, [subsInRange.length, avgPct, passRate]);

  const atRiskStudents = useMemo(() => {
    const map = {};
    subsInRange.forEach((s) => {
      const p = pctOf(s);
      if (p < 50) {
        if (!map[s.studentId] || map[s.studentId].pct > p) {
          map[s.studentId] = { studentId: s.studentId, studentName: s.studentName, pct: Math.round(p) };
        }
      }
    });
    return Object.values(map);
  }, [subsInRange]);

  /* FIX: classInsights dùng Date.now() thay vì `now` để tránh recalc mỗi giây */
  const classInsights = useMemo(
    () => buildClassInsights({
      exams,
      submissionsMap,
      rangeDays: range,
      now: Date.now(),
    }),
    [exams, submissionsMap, range]
  );

  const trend = useMemo(() => {
    return [...exams]
      .sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt))
      .map((e) => {
        const subs = submissionsMap[e.id] || [];
        if (!subs.length) return null;
        return { label: e.title, value: Math.round(avgOf(subs.map(pctOf))) };
      })
      .filter(Boolean)
      .slice(-8);
  }, [exams, submissionsMap]);

  const roomStudents = liveSessions.reduce(
    (a, s) => a + Math.max(0, (s.stats?.joined || 0) - (s.stats?.submitted || 0)), 0
  );
  const roomViol = liveSessions.reduce((a, s) => a + (s.stats?.violationCount || 0), 0);

  const recentExams = useMemo(
    () => [...exams].sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)).slice(0, 4),
    [exams]
  );

  /* Gồm cả lớp đã liên kết (GVBM) để thẻ đề/phiên thi hiện đúng tên lớp + chủ nhiệm */
  const classById = useMemo(() => {
    const map = Object.fromEntries(classes.map((c) => [c.id, c]));
    linkedClasses.forEach((c) => {
      if (c?.id && !map[c.id]) map[c.id] = c;
    });
    return map;
  }, [classes, linkedClasses]);

  const totalPendingMembers = useMemo(
    () => classes.reduce((sum, c) => sum + (c.pendingMembers?.length || 0), 0),
    [classes]
  );
  const totalPendingRetry = useMemo(
    () => retryRequests.filter((r) => r.status === 'pending').length,
    [retryRequests]
  );
  const retryRequestsForClass = useMemo(() => {
    if (!selectedClass?.id) return [];
    return retryRequests.filter((r) => r.classId === selectedClass.id);
  }, [retryRequests, selectedClass?.id]);

  const availableSubjects = useMemo(() => {
    const set = new Set();
    exams.forEach((e) => {
      const s = detectExamSubject(e);
      if (s && s !== '—') set.add(s);
    });
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [exams]);

  const exportAllCsv = async () => {
    if (!guardTeacherVip(`Xuất bảng điểm tổng hợp Excel (.xlsx) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
    if (subsInRange.length === 0) { say('Chưa có bài nộp để xuất', 'error'); return; }
    const examById = Object.fromEntries(exams.map((e) => [e.id, e]));
    await exportStyledWorkbook({
      filename: `bang-diem-tong-hop-${new Date().toISOString().slice(0, 10)}.xlsx`,
      mascot: 'celebrate',
      sheets: [{
        name: 'Tổng hợp Bài nộp',
        mascot: 'celebrate',
        title: 'BẢNG ĐIỂM TỔNG HỢP TẤT CẢ CÁC LỚP',
        subtitle: `Tổng hợp ${subsInRange.length} lượt nộp bài trong khoảng thời gian đang lọc`,
        columns: [
          { header: 'STT', key: 'stt', align: 'center', width: 8 },
          { header: 'Đề kiểm tra', key: 'exam', align: 'left', width: 32 },
          { header: 'Học sinh', key: 'student', align: 'left', width: 25 },
          { header: 'Điểm', key: 'score', align: 'center', numFmt: '0.0', width: 10 },
          { header: 'Tổng điểm', key: 'total', align: 'center', width: 12 },
          { header: 'Thang 10', key: 'sc10', align: 'center', numFmt: '0.0', isScore10: true, width: 12 },
          { header: 'Tỉ lệ (%)', key: 'pct', align: 'center', numFmt: '0%', width: 12 },
          { header: 'Câu đúng', key: 'correct', align: 'center', width: 12 },
          { header: 'Tổng câu', key: 'totalQ', align: 'center', width: 12 },
          { header: 'Vi phạm', key: 'violations', align: 'center', width: 11 },
        ],
        rows: subsInRange.map((s, idx) => {
          const p = pctOf(s);
          return {
            stt: idx + 1,
            exam: examById[s.examId]?.title || s.examId,
            student: s.studentName || 'Học sinh',
            score: Number(s.score) || 0,
            total: Number(s.totalPoints) || 10,
            sc10: Math.round((p / 10) * 10) / 10,
            pct: Math.round(p) / 100,
            correct: s.correctCount || 0,
            totalQ: s.totalQuestions || 0,
            violations: s.violationCount || 0,
          };
        }),
      }],
    });
    say('Đã xuất bảng điểm tổng hợp Excel (.xlsx)', 'success');
  };

  const exportClassCsv = useCallback(async (cls, clsExams, subsMap) => {
    if (!guardTeacherVip(`Xuất bảng điểm lớp Excel (.xlsx) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
    if (!cls || !clsExams?.length) { say('Chưa có dữ liệu để xuất', 'error'); return; }
    const members = cls.members || [];
    const safe = (cls.name || 'lop').replace(/[^\p{L}\p{N}]+/gu, '-');

    const columns = [
      { header: 'STT', key: 'stt', align: 'center', width: 8 },
      { header: 'Họ và tên học sinh', key: 'name', align: 'left', width: 25 },
      { header: 'Email', key: 'email', align: 'left', width: 26 },
      ...clsExams.slice(0, 14).map((ex, i) => ({
        header: `[${classifyExamGradeColumn(ex).toUpperCase()}] Đề ${i + 1}`,
        key: `ex_${ex.id}`,
        align: 'center',
        numFmt: '0.0',
        isScore10: true,
        width: 14,
      })),
      { header: 'Điểm TB (/10)', key: 'tb', align: 'center', numFmt: '0.0', isScore10: true, width: 14 },
      { header: 'Xếp loại', key: 'status', align: 'center', isScoreBand: true, width: 16 },
    ];

    const rows = members.map((m, idx) => {
      const grades = computeStudentPeriodGrades(m, clsExams, subsMap);
      const rowObj = {
        stt: idx + 1,
        name: m.name || 'Học sinh',
        email: m.email || '',
        tb: grades.tb,
        status: grades.status,
      };
      clsExams.slice(0, 14).forEach((ex) => {
        const sub = (subsMap[ex.id] || []).find((x) => x.studentId === m.id);
        rowObj[`ex_${ex.id}`] = sub
          ? Math.round((Math.max(0, Number(sub.score) || 0) / Math.max(1, Number(sub.totalPoints) || 10)) * 100) / 10
          : null;
      });
      return rowObj;
    });

    await exportStyledWorkbook({
      filename: `bang-diem-${safe}.xlsx`,
      mascot: 'celebrate',
      sheets: [{
        name: 'Bảng điểm Lớp',
        mascot: 'celebrate',
        title: `BẢNG ĐIỂM LỚP ${(cls.name || '').toUpperCase()}`,
        subtitle: `Tổng hợp ${members.length} học sinh · ${clsExams.length} đề thi (Thang điểm 10)`,
        columns,
        rows,
      }],
    });
    say(`Đã xuất bảng điểm Excel lớp ${cls.name}`, 'success');
  }, [say, guardTeacherVip]);

  /* Môn dạy chính lấy từ nguồn sự thật thống nhất (Hồ sơ GV ↔ lớp/đề hiện có, không ép cứng Hóa học) */
  const primarySubject = useMemo(
    () => resolveTeacherPrimarySubject({
      profile: teacherProfile,
      classes,
      linkedClasses,
      availableSubjects,
      fallback: '',
    }),
    [teacherProfile, classes, linkedClasses, availableSubjects]
  );

  /* ---------- EARLY RETURN ---------- */
  if (viewingSessionId && isTeacherVip) {
    const vs = sessions.find((s) => s.id === viewingSessionId);
    const vExam = exams.find((e) => e.id === vs?.examId);
    return (
      <ErrorBoundary>
        <Suspense fallback={<DashboardSkeleton />}>
          <LiveProctorView
            sessionId={viewingSessionId}
            className={classById[vs?.classId]?.name}
            totalQuestions={vExam?.questions?.length || 0}
            cameraMode={vExam?.proctor?.camera || 'off'}
            onBack={() => setViewingSessionId(null)}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (loadError) {
    return (
      <div className="vt"><div className="vt-loading">
        <p style={{ color: 'var(--acc)', fontWeight: 600 }}>{loadError}</p>
        <button type="button" className="vt-btn primary" onClick={refresh}>Thử lại</button>
      </div></div>
    );
  }

  /* ============================================================
     NAV ITEMS — SIDEBAR GỌN NHẸ, ĐỦ CHỨC NĂNG
     ============================================================ */
  const navItems = [
    {
      key: 'overview',
      shortLabel: 'Trang chủ',
      label: 'Trang chủ',
      Icon: IcoGrid,
      group: 'Giảng dạy',
    },
    {
      key: 'classes',
      matchKeys: ['classes', 'link'],
      shortLabel: 'Lớp học',
      label: 'Lớp học',
      Icon: IcoUsers,
      badge: totalPendingMembers > 0 ? totalPendingMembers : null,
      count: allTeacherClasses.length || null,
      live: totalPendingMembers > 0,
      group: 'Giảng dạy',
    },
    ...(teachingRole !== 'subject' || homeroomClasses.length > 0 ? [{
      key: 'homeroom',
      shortLabel: 'Sổ GVCN',
      label: 'Sổ GVCN',
      Icon: IcoSchool,
      count: homeroomClasses.length || null,
      group: 'Giảng dạy',
    }] : []),
    {
      key: 'toolkit',
      shortLabel: 'Công cụ',
      label: 'Công cụ lớp',
      Icon: IcoSparkles,
      group: 'Giảng dạy',
      onClick: () => setToolkitOpen(true),
    },
    {
      key: 'exams',
      matchKeys: ['exams', 'create', 'bank', 'simulator'],
      shortLabel: 'Đề thi',
      label: 'Đề thi',
      Icon: IcoBook,
      count: exams.length || null,
      group: 'Khảo thí',
    },
    {
      key: 'sessions',
      matchKeys: ['sessions', 'paper', 'retry'],
      shortLabel: 'Phòng thi',
      label: 'Phòng thi',
      Icon: IcoVideo,
      badge: (liveSessions.length + totalPendingRetry) || null,
      live: liveSessions.length > 0,
      group: 'Khảo thí',
    },
    {
      key: 'analytics',
      shortLabel: 'Thống kê',
      label: 'Thống kê',
      Icon: IcoChart,
      group: 'Khảo thí',
    },
    {
      key: 'profile',
      shortLabel: 'Hồ sơ',
      label: 'Hồ sơ',
      Icon: IcoUser,
      group: 'Tài khoản',
    },
    ...(showAdminLink ? [{
      key: 'admin',
      shortLabel: 'Quản trị',
      label: 'Quản trị',
      Icon: IcoMonitor,
      group: 'Tài khoản',
      onClick: () => { window.location.hash = 'admin'; },
    }] : []),
  ];

  const examsWithStatus = exams.map((ex) => {
    const liveSession = sessions.find((s) => s.examId === ex.id && s.status === 'live' && timeRemaining(s, now) > 0);
    return { ex, liveSession, st: examStatus(ex, liveSession, now) };
  });
  const countBy = (k) => examsWithStatus.filter((x) => x.st.key === k).length;

  const examTabs = [
    { key: 'all', label: 'Tất cả', count: exams.length },
    { key: 'draft', label: 'Nháp', count: countBy('draft') },
    { key: 'ready', label: 'Đã giao', count: countBy('ready') },
    { key: 'live', label: 'Đang thi', count: countBy('live') },
    { key: 'soon', label: 'Chưa mở', count: countBy('soon') },
    { key: 'closed', label: 'Đã kết thúc', count: countBy('closed') },
  ];
  const sessionTabs = [
    { key: 'all', label: 'Tất cả', count: sessions.length },
    { key: 'live', label: 'Đang thi (LIVE)', count: sessions.filter((s) => s.status === 'live').length },
    { key: 'ended', label: 'Đã kết thúc', count: sessions.filter((s) => s.status === 'ended').length },
  ];

  const topProps = {
    overview: {
      title: 'Trang chủ giáo viên',
      subtitle: 'Tạo đề, quản lý lớp & theo dõi điểm số nhanh gọn',
    },
    analytics: {
      title: 'Thống kê & Phổ điểm',
      subtitle: 'Xu hướng điểm số, phân bố 4 mức độ & học sinh cần hỗ trợ',
    },
    link: {
      title: 'Lớp dạy bộ môn',
      subtitle: 'Nhập key từ GVCN hoặc giao đề đa lớp theo khối',
    },
    classes: {
      title: 'Lớp học của tôi',
      subtitle: `${homeroomClasses.length} lớp chủ nhiệm · ${subjectClasses.length} lớp bộ môn · ${classes.reduce((a, c) => a + (c.members?.length || 0), 0)} học sinh`,
      onSearch: setSearch,
      placeholder: 'Tìm tên lớp hoặc mã lớp...',
    },
    homeroom: {
      title: 'Sổ Chủ nhiệm (GVCN)',
      subtitle: 'Điểm danh, nề nếp, thu chi, trực nhật, phong trào & đánh giá TT22',
    },
    exams: {
      title: 'Đề thi & Kho đề',
      subtitle: `${exams.length} đề thi · ${countBy('ready')} đã giao`,
      onSearch: setSearch, placeholder: 'Tìm đề thi...',
    },
    sessions: {
      title: 'Phòng thi & Chấm A4',
      subtitle: `${sessions.length} phiên thi${liveSessions.length > 0 ? ` · ${liveSessions.length} đang LIVE` : ''}`,
      onSearch: setSearch, placeholder: 'Tìm phiên thi...',
    },
    create: {
      title: 'AutoExam AI Studio',
      subtitle: 'Tạo đề AI, nhập file Word hoặc soạn thủ công chuẩn GDPT 2025',
    },
    simulator: {
      title: 'Mô phỏng & Đảo đề',
      subtitle: 'Trộn nhiều mã đề và xem trước trước khi giao lớp',
    },
    bank: {
      title: 'Ngân hàng câu hỏi',
      subtitle: 'Lưu trữ, phân loại và tái sử dụng câu hỏi theo chuyên đề',
    },
    paper: {
      title: 'Chấm phiếu trắc nghiệm A4',
      subtitle: 'Quét phiếu tự động bằng Camera hoặc ảnh chụp OMR',
    },
    retry: {
      title: 'Xin thi lại',
      subtitle: `${totalPendingRetry} yêu cầu đang chờ duyệt`,
      onSearch: setSearch,
      placeholder: 'Tìm học sinh hoặc lý do...',
    },
    profile: {
      title: 'Hồ sơ giáo viên',
      subtitle: 'Thông tin giảng dạy, thành tựu & cài đặt tài khoản',
    },
  }[section] || {};

  /* Công khai ⇄ riêng tư. Công khai phải xác nhận qua hộp thoại nội bộ + có Hoàn tác */
  const applyVisibilityChange = async (exam, next) => {
    const prev = exam.visibility || 'private';
    setSavingVis(exam.id);
    try {
      await setExamVisibility(exam.id, next);
      setExams((cur) => cur.map((e) => (e.id === exam.id ? { ...e, visibility: next } : e)));
      setDetailExamModal((cur) => (cur?.id === exam.id ? { ...cur, visibility: next } : cur));
      say(
        next === 'public' ? 'Đề đã chuyển sang Công khai' : 'Đề đã chuyển sang Riêng tư',
        'success',
        {
          undoLabel: 'Hoàn tác',
          onUndo: async () => {
            await setExamVisibility(exam.id, prev);
            setExams((cur) => cur.map((e) => (e.id === exam.id ? { ...e, visibility: prev } : e)));
            setDetailExamModal((cur) => (cur?.id === exam.id ? { ...cur, visibility: prev } : cur));
            say('Đã hoàn tác chế độ hiển thị đề', 'info');
          },
        },
      );
    } catch (e) {
      say(e?.message || 'Không đổi được chế độ công khai', 'error');
    } finally {
      setSavingVis('');
    }
  };

  const toggleVisibility = (exam) => {
    const next = exam.visibility === 'public' ? 'private' : 'public';
    if (next === 'public') {
      setConfirmState({
        title: 'Công khai đề thi này?',
        body: 'Ai có liên kết cũng mở và làm bài được, kể cả học sinh ngoài lớp. Bài nộp của các em vẫn được ghi nhận.',
        okLabel: 'Công khai đề',
        danger: false,
        onOk: () => applyVisibilityChange(exam, next),
      });
      return;
    }
    applyVisibilityChange(exam, next);
  };

  /* Bật/tắt khoá bài qua hộp thoại nội bộ + Hoàn tác */
  const applyLockChange = async (exam, next) => {
    const prev = !!exam.lockUntilStart;
    setSavingLock(exam.id);
    try {
      await setExamLock(exam.id, next);
      setExams((cur) => cur.map((e) => (e.id === exam.id ? { ...e, lockUntilStart: next } : e)));
      setDetailExamModal((cur) => (cur?.id === exam.id ? { ...cur, lockUntilStart: next } : cur));
      say(
        next ? 'Đã khoá bài: học sinh chỉ luyện tập cho tới khi bạn bắt đầu' : 'Đã mở: học sinh vào thi được ngay',
        'success',
        {
          undoLabel: 'Hoàn tác',
          onUndo: async () => {
            await setExamLock(exam.id, prev);
            setExams((cur) => cur.map((e) => (e.id === exam.id ? { ...e, lockUntilStart: prev } : e)));
            setDetailExamModal((cur) => (cur?.id === exam.id ? { ...cur, lockUntilStart: prev } : cur));
            say('Đã hoàn tác chế độ khoá bài', 'info');
          },
        },
      );
    } catch (e) {
      say(e?.message || 'Không đổi được chế độ khoá bài', 'error');
    } finally {
      setSavingLock('');
    }
  };

  const toggleLock = (exam) => {
    const next = !exam.lockUntilStart;
    if (next) {
      setConfirmState({
        title: 'Bật khoá bài cho đến khi bắt đầu?',
        body: 'Học sinh mở liên kết sẽ thấy bảng “Chưa đến giờ thi — đang chờ giáo viên”, chỉ vào thi thật khi bạn bấm “Bắt đầu thi”.',
        okLabel: 'Bật khoá bài',
        danger: false,
        onOk: () => applyLockChange(exam, next),
      });
      return;
    }
    applyLockChange(exam, next);
  };

  const goBell = () => setBellOpen(true);

  /* Header thanh điều hướng nhóm con: Biên soạn & Kho đề */
  const renderExamHubNav = () => (
    <div className="t-hub-subnav-bar t-subnav-compact">
      <div className="t-hub-subnav-pills" role="tablist" aria-label="Nhóm biên soạn &amp; kho đề">
        <button
          type="button"
          role="tab"
          aria-selected={section === 'create'}
          className={`t-hub-subnav-pill ${section === 'create' ? 'active' : ''}`}
          onClick={() => goSection('create')}
        >
          Tạo đề AI &amp; Word
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'exams'}
          className={`t-hub-subnav-pill ${section === 'exams' ? 'active' : ''}`}
          onClick={() => goSection('exams')}
        >
          Kho đề ({exams.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'bank'}
          className={`t-hub-subnav-pill ${section === 'bank' ? 'active' : ''}`}
          onClick={() => goSection('bank')}
        >
          Ngân hàng câu
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'simulator'}
          className={`t-hub-subnav-pill ${section === 'simulator' ? 'active' : ''}`}
          onClick={() => goSection('simulator')}
        >
          Đảo đề A4
        </button>
      </div>
      <button
        type="button"
        className="t-hub-subnav-pill t-hub-help-pill"
        onClick={() => {
          if (section === 'create') {
            setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-ai-tao-de-3-phan'] || OFFICIAL_TUTORIAL_VIDEOS[0]);
          } else if (section === 'simulator') {
            setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live'] || OFFICIAL_TUTORIAL_VIDEOS[0]);
          } else {
            setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-tron-de-word-3-phan'] || OFFICIAL_TUTORIAL_VIDEOS[0]);
          }
        }}
        title="Xem video hướng dẫn thực tế trên YouTube ELEC AI"
      >
        <IcoPlayCircle size={14} />
        <span>
          {section === 'create'
            ? 'Video tạo đề (1p)'
            : section === 'simulator'
              ? 'Video đảo 4 mã A4 (5p)'
              : 'Video trộn đề (1p)'}
        </span>
      </button>
    </div>
  );

  /* Header thanh điều hướng nhóm con: Khảo thí & Chấm thi */
  const renderAssessmentHubNav = () => (
    <div className="t-hub-subnav-bar t-subnav-compact">
      <div className="t-hub-subnav-pills" role="tablist" aria-label="Nhóm khảo thí &amp; chấm thi">
        <button
          type="button"
          role="tab"
          aria-selected={section === 'sessions'}
          className={`t-hub-subnav-pill ${section === 'sessions' ? 'active' : ''}`}
          onClick={() => goSection('sessions')}
        >
          Phòng thi {liveSessions.length > 0 && <span className="t-pill-badge-live">{liveSessions.length}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'paper'}
          className={`t-hub-subnav-pill ${section === 'paper' ? 'active' : ''}`}
          onClick={() => goSection('paper')}
        >
          Chấm phiếu A4
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'retry'}
          className={`t-hub-subnav-pill ${section === 'retry' ? 'active' : ''}`}
          onClick={() => goSection('retry')}
        >
          Xin thi lại {totalPendingRetry > 0 && <span className="t-pill-badge-warn">{totalPendingRetry}</span>}
        </button>
      </div>
      <button
        type="button"
        className="t-hub-subnav-pill t-hub-help-pill"
        onClick={() => setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live'] || OFFICIAL_TUTORIAL_VIDEOS[0])}
        title="Xem video hướng dẫn chi tiết Tạo đề Word, Đảo 4 mã A4 & Coi thi LIVE 30 học sinh"
      >
        <IcoPlayCircle size={14} />
        <span>Video coi thi LIVE (5p)</span>
      </button>
    </div>
  );

  /* Khối Giao diện Hợp nhất: Không gian giảng dạy Lớp bộ môn (GVBM) */
  const renderUnifiedLinkedClassesHub = () => (
    <div className="gvbm-hub-grid">
      <div className="gvbm-hub-main">
        <LinkedClassesPanel
          user={user}
          reloadToken={linkedReloadTick}
          selfSubjectClasses={classes.filter((c) => c.classRole === 'subject')}
          allExams={exams}
          onSay={say}
          onFocusKeyInput={focusGvbmKeyInput}
          onCreateSubjectClass={() => openCreateClassGuarded('subject')}
          onOpenSelfClass={(cls) => {
            setSelectedClass(cls);
            setDetailTab('overview');
          }}
          onLinkedChange={async () => {
            await refresh();
          }}
          onAssign={(classInfo) => {
            setExtClass(classInfo);
            setExtCreate(true);
            goSection('create');
          }}
          onMonitor={(session) => {
            setSessions((prev) => (
              prev.some((s) => s.id === session.id) ? prev : [session, ...prev]
            ));
            setViewingSessionId(session.id);
          }}
        />
      </div>

      <aside className="gvbm-hub-side">
        <LinkClassPanel
          hideList
          highlighted={gvbmHighlight}
          knownClasses={[...classes, ...linkedClasses]}
          onJumpToClass={(cls) => {
            setExtClass(cls);
            setExtCreate(true);
            goSection('create');
          }}
          onLinked={async () => {
            setLinkedReloadTick((t) => t + 1);
            await refresh();
          }}
        />
      </aside>
    </div>
  );

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <DashFrame
      items={navItems}
      active={section}
      onChange={goSection}
      fullscreen
      onOpenCommandPalette={() => {
        setCmdOpen(true);
        setCmdQuery('');
        setCmdIndex(0);
      }}
      onOpenAiCopilot={toggleAiChatGuarded}
      user={user}
      roleLabel={isTeacherVip
        ? (subjectClasses.length > 0 || homeroomClasses.length > 0
          ? `GV VIP · ${homeroomClasses.length} CN · ${subjectClasses.length} BM`
          : 'GV VIP')
        : `GV Free · ${classes.length}/${FREE_TEACHER_LIMITS.maxClasses} lớp`}
      quickAction={isTeacherVip
        ? { label: 'Tạo đề AI', mobileLabel: 'Tạo đề', onClick: () => openNewExam({ initialTab: 'ai' }) }
        : { label: `Nâng cấp VIP (${TEACHER_VIP_PRICE_TEXT})`, mobileLabel: 'VIP', isUpgrade: true, onClick: () => openTeacherUpgrade() }}
      onOpenProfile={() => goSection('profile')}
      extraNav={(
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button
            type="button"
            className="t-rail-btn"
            onClick={() => setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live'] || OFFICIAL_TUTORIAL_VIDEOS[0])}
            title="Xem Video hướng dẫn chi tiết (Word · Đảo A4 · Coi thi LIVE)"
          >
            <span className="t-rail-btn-icon"><IcoPlayCircle size={17} /></span>
            <span className="t-rail-btn-label">Hướng dẫn</span>
          </button>
          <button
            type="button"
            className="t-rail-btn"
            onClick={() => window.open(OFFICIAL_TEACHER_ZALO_GROUP_URL, '_blank', 'noopener,noreferrer')}
            title="Nhóm Zalo hỗ trợ giáo viên ELEC AI"
          >
            <span className="t-rail-btn-icon"><IcoMessageCircle size={17} /></span>
            <span className="t-rail-btn-label">Zalo GV</span>
          </button>
        </div>
      )}
      exitLabel="Về ELEC AI"
      onExit={() => {
        if (onExit) onExit();
        else window.location.hash = 'home';
      }}
    >
      <Topbar
        {...topProps}
        onOpenAiCopilot={toggleAiChatGuarded}
        right={(
          <button
            type="button"
            className={`t-quick-context-btn${!primarySubject ? ' is-unset' : ''}`}
            onClick={() => {
              setSetupFirstTime(false);
              setSetupModalOpen(true);
            }}
            title="Bấm để đổi môn dạy mặc định hoặc vai trò Chủ nhiệm / Bộ môn"
          >
            <span className="t-qctx-role">{teachingRoleMeta.badge}</span>
            <span className="t-qctx-sep" aria-hidden="true">·</span>
            <span>{primarySubject ? `Môn: ${primarySubject}` : 'Chọn môn dạy'}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        )}
        search={section !== 'create' && section !== 'simulator' && section !== 'bank' && section !== 'profile' && section !== 'analytics' && section !== 'link' && section !== 'homeroom' ? search : undefined}
        bell={section !== 'create' && section !== 'bank' ? {
          on: liveSessions.length > 0 || totalPendingRetry > 0 || totalPendingMembers > 0 || unreadNotices > 0,
          onClick: goBell,
          title: [
            liveSessions.length ? `${liveSessions.length} phòng LIVE` : '',
            totalPendingRetry ? `${totalPendingRetry} yêu cầu thi lại` : '',
            totalPendingMembers ? `${totalPendingMembers} HS chờ duyệt` : '',
          ].filter(Boolean).join(' · ') || 'Không có thông báo mới',
        } : undefined}
      />

      {/* ============================================================
          TRANG CHỦ — GIAO DIỆN GỌN ĐẸP CÓ ẢNH MINH HỌA & NÚT RÕ RÀNG
         ============================================================ */}
      {section === 'overview' && (() => {
        const rawName = (user?.displayName || user?.email?.split('@')[0] || 'Giáo viên').trim();
        const hasPrefix = /^(thầy|cô|gv|giáo viên)\b/i.test(rawName);
        const greetingName = `${hasPrefix ? '' : 'Thầy/Cô '}${rawName}`;
        const combinedClasses = [...classes, ...linkedClasses];
        const ownedStudentsCount = classes.reduce((sum, c) => sum + (c.members?.length || 0), 0);
        const recentClasses = combinedClasses
          .filter((c) => !q || String(c.name || '').toLowerCase().includes(q) || String(c.key || '').toLowerCase().includes(q))
          .slice(0, 4);

        return (
          <div className="tc-home-stage">
            <div className="tc-home">
              {/* 1. LỜI CHÀO GỌN */}
              <div className="tc-header">
                <div>
                  <h1 className="tc-greeting">Chào {greetingName}</h1>
                  <p className="tc-sub">
                    {homeroomClasses.length} lớp chủ nhiệm · {subjectClasses.length} lớp bộ môn · {ownedStudentsCount} HS chính thức
                    {primarySubject ? ` · Môn chính: ${primarySubject}` : ''}
                  </p>
                </div>
                {(liveSessions.length > 0 || totalPendingRetry > 0 || totalPendingMembers > 0) && (
                  <div className="tc-header-meta" aria-label="Việc cần xử lý">
                    {liveSessions.length > 0 && (
                      <button type="button" className="tc-urgent-pill" onClick={() => goSection('sessions')}>
                        <span className="tc-urgent-tag">LIVE</span>
                        <span>{liveSessions.length} phòng thi</span>
                      </button>
                    )}
                    {totalPendingRetry > 0 && (
                      <button type="button" className="tc-urgent-pill" onClick={() => goSection('retry')}>
                        <span className="tc-urgent-tag">{totalPendingRetry}</span>
                        <span>Xin thi lại</span>
                      </button>
                    )}
                    {totalPendingMembers > 0 && (
                      <button type="button" className="tc-urgent-pill" onClick={() => goSection('classes')}>
                        <span className="tc-urgent-tag">{totalPendingMembers}</span>
                        <span>HS chờ duyệt</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 2. 4 THẺ CHÍNH (2:1:1:1 GỌN SẠCH, 2 TÔNG MÀU APPLE) + 6 NÚT PHỤ */}
              <section aria-label="Chức năng chính">
                <div className="tc-hero-grid">
                  <button
                    type="button"
                    className="tc-hero-card is-accent"
                    onClick={() => openNewExam({ initialTab: 'ai' })}
                  >
                    <span className="tc-hero-icon" aria-hidden="true">
                      <IcoBook size={22} />
                    </span>
                    <div className="tc-hero-copy">
                      <strong>Tạo đề</strong>
                      <small>AI, Word &amp; Ngân hàng đề</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="tc-hero-card"
                    onClick={() => openCreateClassGuarded('homeroom')}
                  >
                    <span className="tc-hero-icon" aria-hidden="true">
                      <IcoUsers size={22} />
                    </span>
                    <div className="tc-hero-copy">
                      <strong>Tạo lớp</strong>
                      <small>Quản lý lớp học</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="tc-hero-card"
                    onClick={() => goSection(exams.length > 0 ? 'sessions' : 'exams')}
                  >
                    <span className="tc-hero-icon" aria-hidden="true">
                      <IcoVideo size={22} />
                    </span>
                    <div className="tc-hero-copy">
                      <strong>Phòng thi</strong>
                      <small>{liveSessions.length > 0 ? `${liveSessions.length} đang LIVE` : 'Thi trực tuyến'}</small>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="tc-hero-card"
                    onClick={() => goSection('paper')}
                  >
                    <span className="tc-hero-icon" aria-hidden="true">
                      <IcoCamera size={22} />
                    </span>
                    <div className="tc-hero-copy">
                      <strong>Chấm A4</strong>
                      <small>Quét phiếu OMR</small>
                    </div>
                  </button>
                </div>

                <div className="tc-more-tools" aria-label="Công cụ nhanh">
                  <button type="button" className="tc-tool-pill" onClick={() => openNewExam({ initialTab: 'file' })}>
                    <IcoFileDoc size={14} /> Nhập Word
                  </button>
                  <button type="button" className="tc-tool-pill" onClick={() => openNewExam({ initialTab: 'manual' })}>
                    <IcoPlus size={14} /> Soạn thủ công
                  </button>
                  <button type="button" className="tc-tool-pill" onClick={() => goSection('homeroom')}>
                    <IcoSchool size={14} /> Sổ chủ nhiệm
                  </button>
                  <button type="button" className="tc-tool-pill" onClick={() => setToolkitOpen(true)}>
                    <IcoSparkles size={14} /> Công cụ lớp học
                  </button>
                  <button
                    type="button"
                    className="tc-tool-pill"
                    onClick={() => { goSection('classes'); setClassSectionTab('linked'); }}
                  >
                    <IcoKey size={14} /> Lớp bộ môn
                  </button>
                  <button type="button" className="tc-tool-pill" onClick={toggleAiChatGuarded}>
                    <IcoMessageCircle size={14} /> Trợ lý AI
                  </button>
                </div>
              </section>

              {/* 3. SỐ LIỆU: 1 THANH TRẮNG 4 CỘT CÂN ĐỐI */}
              <div className="tc-kpi-bar" role="region" aria-label="Số liệu tổng quan">
                <button type="button" className="tc-kpi-col" onClick={() => goSection('classes')}>
                  <span className="tc-kpi-label">Lớp học</span>
                  <span className="tc-kpi-val">{allTeacherClasses.length}</span>
                  <span className="tc-kpi-sub">{homeroomClasses.length} CN · {subjectClasses.length} BM</span>
                </button>
                <button type="button" className="tc-kpi-col" onClick={() => goSection('classes')}>
                  <span className="tc-kpi-label">Học sinh</span>
                  <span className="tc-kpi-val">{ownedStudentsCount}</span>
                  <span className="tc-kpi-sub">{subsInRange.length} bài đã nộp</span>
                </button>
                <button type="button" className="tc-kpi-col" onClick={() => goSection('analytics')}>
                  <span className="tc-kpi-label">Điểm TB</span>
                  <span className="tc-kpi-val">{subsInRange.length ? avgScore10 : '—'}</span>
                  <span className="tc-kpi-sub">Đạt chuẩn: {passRate}%</span>
                </button>
                <button type="button" className="tc-kpi-col" onClick={() => setAtRiskModalOpen(true)}>
                  <span className="tc-kpi-label">Cần hỗ trợ</span>
                  <span className="tc-kpi-val is-accent">{atRiskStudents.length}</span>
                  <span className="tc-kpi-sub is-link">Xem danh sách →</span>
                </button>
              </div>

              {/* 4. LỚP GẦN ĐÂY (4 THẺ GỌN CÂN XỨNG) */}
              <section className="tc-classes-section">
                <div className="tc-section-label">
                  <h2>Lớp gần đây</h2>
                  <div className="tc-section-links">
                    <button type="button" className="tc-view-all-link" onClick={() => goSection('exams')}>
                      Kho đề ({exams.length}) →
                    </button>
                    <button type="button" className="tc-view-all-link" onClick={() => goSection('classes')}>
                      Tất cả lớp ({combinedClasses.length}) →
                    </button>
                  </div>
                </div>
                {recentClasses.length === 0 ? (
                  <div className="t-split-card" style={{ textAlign: 'center', padding: '1.25rem' }}>
                    <p style={{ margin: '0 0 10px', fontSize: '15px', color: 'var(--t-ink-muted)' }}>Chưa có lớp học nào.</p>
                    <button type="button" className="tc-btn primary" onClick={() => openCreateClassGuarded('homeroom')}>
                      <IcoPlus size={15} /> Tạo lớp đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="tc-recent-classes-grid">
                    {recentClasses.map((c) => {
                      const isLinkedCls = Boolean(c._linked) || c.classRole === 'subject';
                      const members = c.members || [];
                      const classExams = exams.filter((e) => e.classId === c.id);

                      return (
                        <article
                          key={c.id}
                          className="tc-class-card"
                          onClick={() => {
                            setSelectedClass(c);
                            setDetailTab('overview');
                            classTabUserTouchedRef.current = true;
                            setClassSectionTab(isLinkedCls ? 'linked' : 'my');
                            goSection('classes');
                          }}
                        >
                          <span className={`tc-class-stripe ${isLinkedCls ? 'is-muted' : ''}`} aria-hidden="true" />
                          <h3 className="tc-class-name" title={c.name}>{c.name}</h3>
                          <p className="tc-class-meta">
                            {isLinkedCls ? 'Bộ môn' : 'Chủ nhiệm'} · {c.subject || primarySubject || 'Đa môn'} · {members.length} HS · {classExams.length} đề
                          </p>

                          <div className="tc-class-actions" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className="tc-class-btn-primary"
                              onClick={() => {
                                if (members.length === 0) {
                                  setSelectedClass(c);
                                  setDetailTab('members');
                                  classTabUserTouchedRef.current = true;
                                  setClassSectionTab(isLinkedCls ? 'linked' : 'my');
                                  goSection('classes');
                                  return;
                                }
                                if (c._linked) {
                                  setSelectedClass(null);
                                  setExtClass(c);
                                  setExtCreate(true);
                                } else {
                                  setExtCreate(false);
                                  setExtClass(null);
                                  setSelectedClass(c);
                                }
                                goSection('create');
                              }}
                            >
                              {members.length === 0 ? 'Thêm HS' : 'Giao đề'}
                            </button>
                            {!c._linked && !isLinkedCls && (
                              <button
                                type="button"
                                className="tc-class-btn-secondary"
                                onClick={() => { setHomeroomClassId(c.id); goSection('homeroom'); }}
                              >
                                Sổ GVCN
                              </button>
                            )}
                            <button
                              type="button"
                              className="tc-class-btn-arrow"
                              aria-label={`Xem chi tiết lớp ${c.name}`}
                              onClick={() => {
                                setSelectedClass(c);
                                setDetailTab('overview');
                                classTabUserTouchedRef.current = true;
                                setClassSectionTab(isLinkedCls ? 'linked' : 'my');
                                goSection('classes');
                              }}
                            >
                              <IcoArrowRight size={15} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 5. BENTO DƯỚI GỌN SẠCH: ĐỀ THI GẦN ĐÂY & PHỔ ĐIỂM */}
              <section className="tc-bottom-bento" aria-label="Hoạt động gần đây và phổ điểm">
                <div className="tc-bento-panel">
                  <div className="tc-bento-head">
                    <h3>Đề thi gần đây</h3>
                    <button type="button" className="tc-view-all-link" onClick={() => goSection('exams')}>
                      Kho đề ({exams.length}) →
                    </button>
                  </div>

                  {recentExams.length === 0 ? (
                    <div className="tc-bento-empty">
                      <p>Chưa có đề thi nào được tạo.</p>
                      <button type="button" className="tc-btn primary" onClick={() => openNewExam({ initialTab: 'ai' })}>
                        <IcoPlus size={14} /> Tạo đề AI đầu tiên
                      </button>
                    </div>
                  ) : (
                    <div className="tc-recent-exams-list">
                      {recentExams.slice(0, 3).map((ex) => {
                        const subs = submissionsMap[ex.id] || [];
                        const qCount = Array.isArray(ex.questions)
                          ? ex.questions.length
                          : Number(ex.questionCount || ex.questionsCount || 0);
                        const clsObj = ex.classId ? classById[ex.classId] : null;
                        const examAvg = subs.length ? (avgOf(subs.map(pctOf)) / 10).toFixed(1) : null;
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            className="tc-recent-exam-row"
                            onClick={() => setDetailExamModal(ex)}
                          >
                            <div className="tc-recent-exam-main">
                              <strong>{ex.title || 'Đề kiểm tra'}</strong>
                              <small>
                                {detectExamSubject(ex)} · {qCount} câu
                                {clsObj?.name ? ` · ${formatClassBadge(clsObj.name)}` : ''}
                              </small>
                            </div>
                            <div className="tc-recent-exam-right">
                              <span className={`tc-exam-stat-pill ${subs.length > 0 ? 'has-data' : ''}`}>
                                {subs.length > 0 ? `${subs.length} bài · TB ${examAvg}` : 'Chưa nộp'}
                              </span>
                              <IcoChevronRight size={15} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="tc-bento-panel">
                  <div className="tc-bento-head">
                    <h3>Phổ điểm lớp học</h3>
                    <button type="button" className="tc-view-all-link" onClick={() => goSection('analytics')}>
                      Thống kê →
                    </button>
                  </div>

                  <div className="tc-dist-card">
                    <div className="tc-dist-top">
                      <span>{subsInRange.length} bài nộp · Xếp hạng {classHealthGrade.grade}</span>
                      <strong>Đạt chuẩn {passRate}%</strong>
                    </div>
                    <div className="tc-dist-bar" role="img" aria-label="Biểu đồ phổ điểm học sinh">
                      <span style={{ width: `${scoreDistOverview.pcts.gioi}%` }} className="seg-gioi" title={`Giỏi: ${scoreDistOverview.gioi}`} />
                      <span style={{ width: `${scoreDistOverview.pcts.kha}%` }} className="seg-kha" title={`Khá: ${scoreDistOverview.kha}`} />
                      <span style={{ width: `${scoreDistOverview.pcts.tb}%` }} className="seg-tb" title={`Trung bình: ${scoreDistOverview.tb}`} />
                      <span style={{ width: `${scoreDistOverview.pcts.yeu}%` }} className="seg-yeu" title={`Dưới 5.0: ${scoreDistOverview.yeu}`} />
                    </div>
                    <div className="tc-dist-legend">
                      <span><i className="dot seg-gioi" /> Giỏi ({scoreDistOverview.gioi})</span>
                      <span><i className="dot seg-kha" /> Khá ({scoreDistOverview.kha})</span>
                      <span><i className="dot seg-tb" /> TB ({scoreDistOverview.tb})</span>
                      <span><i className="dot seg-yeu" /> &lt;5.0 ({scoreDistOverview.yeu})</span>
                    </div>
                  </div>

                  <div className="tc-bento-footer-links">
                    <button type="button" className="tc-footer-link-btn" onClick={() => setAtRiskModalOpen(true)}>
                      <span>{atRiskStudents.length} HS dưới 5.0</span>
                      <IcoArrowRight size={14} />
                    </button>
                    <button type="button" className="tc-footer-link-btn" onClick={() => exportAllCsv()}>
                      <span>Xuất bảng điểm Excel</span>
                      <IcoDownload size={14} />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        );
      })()}


      {section === 'analytics' && (
        <ClassAnalytics
          classes={linkedClasses.length ? [...classes, ...linkedClasses] : classes}
          exams={exams}
          submissionsMap={submissionsMap}
          loading={loading}
          isTeacherVip={isTeacherVip}
          onRequestUpgrade={openTeacherUpgrade}
          onCreateRemedialExam={(preset) => openNewExam(preset)}
        />
      )}

      {section === 'homeroom' && (
        <ErrorBoundary>
          <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải Sổ Chủ nhiệm...</p></div>}>
            <HomeroomWorkspace
              classes={classes}
              initialClassId={homeroomClassId}
              exams={exams}
              submissionsMap={submissionsMap}
              user={user}
              onToast={say}
              onCreateHomeroomClass={() => openCreateClassGuarded('homeroom')}
              onOpenClassModal={(cls, initialTab = 'overview') => {
                setSelectedClass(cls);
                setDetailTab(initialTab);
              }}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {section === 'classes' && (() => {
        const homeroomOwnedClasses = homeroomClasses;
        const totalSubjectClassesCount = subjectClasses.length;
        const filteredClasses = homeroomOwnedClasses
          .filter((c) => {
            if (q && !c.name?.toLowerCase().includes(q) && !c.key?.toLowerCase().includes(q)) return false;
            if (classFilter === 'pending') return (c.pendingMembers?.length || 0) > 0;
            if (classFilter === 'hasExams') return exams.some((e) => e.classId === c.id);
            return true;
          })
          .sort((a, b) => {
            if (classSort === 'members') return (b.members?.length || 0) - (a.members?.length || 0);
            if (classSort === 'exams') {
              const ea = exams.filter((e) => e.classId === a.id).length;
              const eb = exams.filter((e) => e.classId === b.id).length;
              return eb - ea;
            }
            return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
          });

        return (
          <>
            {/* TOOLBAR CHUYỂN ĐỔI LỚP CHỦ NHIỆM - BỘ MÔN TINH GỌN (BỎ BANNER LẶP) */}
            <div className="t-classes-toolbar">
              <div className="t-classes-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={classSectionTab === 'my'}
                  className={`t-classes-tab ${classSectionTab === 'my' ? 'active' : ''}`}
                  onClick={() => { classTabUserTouchedRef.current = true; setClassSectionTab('my'); }}
                >
                  <IcoSchool size={14} /> Lớp chủ nhiệm ({homeroomOwnedClasses.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={classSectionTab === 'linked'}
                  className={`t-classes-tab ${classSectionTab === 'linked' ? 'active' : ''}`}
                  onClick={() => { classTabUserTouchedRef.current = true; setClassSectionTab('linked'); }}
                >
                  <IcoBook size={14} /> Lớp dạy bộ môn ({totalSubjectClassesCount})
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {classSectionTab === 'my' ? (
                  <button type="button" className="vt-btn sm primary" onClick={() => openCreateClassGuarded('homeroom')}>
                    <IcoPlus size={14} /> Tạo lớp mới {!isTeacherVip ? `(${classes.length}/${FREE_TEACHER_LIMITS.maxClasses})` : '(N)'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="vt-btn sm"
                      onClick={() => openCreateClassGuarded('subject')}
                    >
                      <IcoPlus size={14} /> Tạo lớp bộ môn
                    </button>
                    <button
                      type="button"
                      className="vt-btn sm primary"
                      onClick={focusGvbmKeyInput}
                    >
                      <IcoKey size={14} /> Nhập key nhận lớp
                    </button>
                  </>
                )}
              </div>
            </div>

            {classSectionTab === 'linked' ? (
              renderUnifiedLinkedClassesHub()
            ) : (
              <>
                {(homeroomOwnedClasses.length >= 2 || totalPendingMembers > 0 || Boolean(q)) && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {[
                      { k: 'all', label: `Tất cả (${homeroomOwnedClasses.length})` },
                      { k: 'pending', label: `Có HS chờ duyệt (${homeroomOwnedClasses.filter((c) => (c.pendingMembers?.length || 0) > 0).length})` },
                      { k: 'hasExams', label: `Đang có đề (${homeroomOwnedClasses.filter((c) => exams.some((e) => e.classId === c.id)).length})` },
                    ].map((f) => (
                      <button
                        key={f.k}
                        type="button"
                        className={`vt-btn sm ${classFilter === f.k ? 'primary' : ''}`}
                        onClick={() => setClassFilter(f.k)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      aria-label="Sắp xếp lớp học"
                      value={classSort}
                      onChange={(e) => setClassSort(e.target.value)}
                      style={{
                        padding: '0.4rem 0.7rem',
                        borderRadius: 10,
                        border: '1px solid var(--soft)',
                        background: 'var(--panel)',
                        color: 'var(--ink)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                      }}
                    >
                      <option value="name">Sắp xếp: Tên lớp A → Z</option>
                      <option value="members">Sắp xếp: Sĩ số giảm dần</option>
                      <option value="exams">Sắp xếp: Số đề giảm dần</option>
                    </select>

                    <div style={{ display: 'inline-flex', background: 'var(--vt-tint)', borderRadius: 10, padding: '0.2rem', gap: '0.2rem' }} role="group" aria-label="Chế độ hiển thị lớp học">
                      <button
                        type="button"
                        onClick={() => setClassViewMode('grid')}
                        aria-label="Chế độ lưới"
                        style={{
                          padding: '0.32rem 0.65rem',
                          borderRadius: 8,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          background: classViewMode === 'grid' ? 'var(--acc)' : 'transparent',
                          color: classViewMode === 'grid' ? 'var(--acc-text, #fff)' : 'var(--ink)',
                        }}
                      >
                        Lưới
                      </button>
                      <button
                        type="button"
                        onClick={() => setClassViewMode('list')}
                        aria-label="Chế độ danh sách"
                        style={{
                          padding: '0.32rem 0.65rem',
                          borderRadius: 8,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          background: classViewMode === 'list' ? 'var(--acc)' : 'transparent',
                          color: classViewMode === 'list' ? 'var(--acc-text, #fff)' : 'var(--ink)',
                        }}
                      >
                        Danh sách
                      </button>
                    </div>
                  </div>
                </div>
                )}

                <div className={classViewMode === 'list' ? 'vt-stackcards' : 't-folders-grid'}>
                  <button
                    type="button"
                    className="t-folder-card"
                    style={{
                      border: '2px dashed var(--t-border-strong)',
                      background: 'var(--t-surface-1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      minHeight: 180,
                    }}
                    onClick={() => openCreateClassGuarded('homeroom')}
                  >
                    <div className="t-kpi-icon-box" style={{ width: 42, height: 42 }}>
                      <IcoPlus size={20} />
                    </div>
                    <b style={{ color: 'var(--t-ink)', fontSize: '0.95rem' }}>
                      Tạo lớp chủ nhiệm <span className="t-kbd-hint">(Phím N)</span>
                    </b>
                    <small style={{ color: 'var(--t-ink-3)' }}>Cấp mã lớp cho học sinh tự tham gia</small>
                  </button>

                  {filteredClasses.map((cls, idx) => {
                    const members = cls.members || [];
                    const classExams = exams.filter((e) => e.classId === cls.id);
                    const pendingCount = cls.pendingMembers?.length || 0;
                    const tints = ['tint-lavender', 'tint-sky', 'tint-peach', 'tint-mint'];
                    const tint = tints[idx % tints.length];
                    return (
                      <article
                        key={cls.id}
                        className={`t-folder-card ${tint}`}
                        onClick={() => { setSelectedClass(cls); setDetailTab('overview'); }}
                      >
                        <SubjectWatermarkSvg index={idx} className="t-folder-watermark" />
                        <div className="t-folder-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span className="t-role-badge homeroom">
                              <IcoSchool size={12} /> Chủ nhiệm
                            </span>
                            {pendingCount > 0 && (
                              <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--t-status-warn, #b45309)', background: 'var(--t-status-warn-subtle, #fef3c7)', padding: '0.15rem 0.5rem', borderRadius: 999 }}>
                                {pendingCount} chờ duyệt
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }} onClick={(e) => e.stopPropagation()}>
                            <span
                              className="t-folder-code"
                              onClick={() => copyText(cls.key, cls.id, 'Đã sao chép mã lớp')}
                              title="Bấm để sao chép mã lớp"
                              style={{ cursor: 'pointer' }}
                            >
                              Mã: <code style={{ fontWeight: 700 }}>{cls.key}</code>
                            </span>
                            <button
                              type="button"
                              className="vt-icon-btn"
                              aria-label="Chia sẻ mã QR"
                              onClick={() => setShareClass(cls)}
                              title="Chia sẻ mã QR"
                            >
                              <IcoQrCode size={15} />
                            </button>
                          </div>
                        </div>

                        <h3 className="t-folder-name" style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          <span>{cls.name}</span>
                          {(cls._localOnly || /^local-/.test(String(cls.id || ''))) && (
                            <span
                              title="Lớp đang lưu tạm trên thiết bị, chưa đồng bộ Firestore"
                              style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.12rem 0.45rem', borderRadius: 999, background: 'rgba(245, 158, 11, 0.18)', color: '#b45309' }}
                            >
                              Lưu tạm
                            </span>
                          )}
                        </h3>
                        <span style={{ fontSize: '0.88rem', color: 'var(--t-ink-muted)' }}>
                          {cls.subject || 'Đa môn'}{cls.grade ? ` · Khối ${cls.grade}` : ''}{cls.schoolYear ? ` · ${cls.schoolYear}` : ''} · <b>{classExams.length}</b> đề thi
                        </span>
                        {cls.description && (
                          <span style={{ fontSize: '0.82rem', color: 'var(--t-ink-faint, var(--t-ink-muted))' }}>
                            {cls.description}
                          </span>
                        )}

                        {pendingCount > 0 && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '.45rem',
                              padding: '.45rem .75rem',
                              borderRadius: 12,
                              background: 'rgba(245, 158, 11, 0.13)',
                              border: '1px solid rgba(245, 158, 11, 0.34)',
                              color: 'var(--t-warn, #d97706)',
                              fontSize: '0.88rem',
                              fontWeight: 700,
                            }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span>{pendingCount} học sinh chờ vào lớp</span>
                            <button
                              type="button"
                              className="vt-btn sm primary"
                              style={{ padding: '0.2rem 0.55rem', fontSize: '0.7rem' }}
                              onClick={() => handleApproveAll(cls)}
                              title="Duyệt tất cả học sinh đang chờ"
                            >
                              Duyệt tất cả
                            </button>
                          </div>
                        )}

                        {cls.announcement?.text && (
                          <div style={{
                            fontSize: '0.88rem',
                            color: 'var(--t-ink, var(--ink))',
                            background: 'var(--t-surface-2, rgba(148, 163, 184, 0.14))',
                            padding: '0.35rem 0.6rem',
                            borderRadius: 10,
                            border: '1px solid var(--t-border)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                          }}>
                            <IcoPin size={13} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                              {cls.announcement.text}
                            </span>
                          </div>
                        )}

                        <div className="t-folder-foot" onClick={(e) => e.stopPropagation()}>
                          <FloeAvatarStack count={members.length} names={members.map((m) => m.name || m.studentName || '')} />
                          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="vt-btn sm"
                              onClick={() => { setHomeroomClassId(cls.id); goSection('homeroom'); }}
                              title="Mở Sổ Chủ nhiệm: Điểm danh, Nề nếp, Quỹ lớp, Lao động, Phong trào, Hạnh kiểm"
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.84rem' }}
                            >
                              Sổ GVCN
                            </button>
                            <button
                              type="button"
                              className="vt-btn sm"
                              onClick={() => { setDetailTab('teachers'); setSelectedClass(cls); }}
                              title="Mời GV Bộ môn"
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.84rem' }}
                            >
                              GV Bộ môn
                            </button>
                            <button
                              type="button"
                              className="vt-btn sm primary"
                              onClick={() => { setSelectedClass(cls); openNewExam({ classId: cls.id }); }}
                              style={{ padding: '0.25rem 0.65rem', fontSize: '0.84rem' }}
                            >
                              Giao đề →
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </>
        );
      })()}

      {/* ============================================================
          ĐỀ THI — LỌC TRẠNG THÁI, NHÂN BẢN, ĐẶT LỊCH, THEO DÕI TRỰC TIẾP
         ============================================================ */}
      {section === 'exams' && (() => {
        const list = examsWithStatus
          .filter(({ ex, st }) => {
            if (subTab !== 'all' && st.key !== subTab) return false;
            if (subjectFilter && detectExamSubject(ex) !== subjectFilter) return false;
            if (q && !ex.title?.toLowerCase().includes(q)) return false;
            return true;
          })
          .sort((a, b) => {
            if (examSort === 'title') return String(a.ex.title || '').localeCompare(String(b.ex.title || ''), 'vi');
            if (examSort === 'subs') {
              return (submissionsMap[b.ex.id]?.length || 0) - (submissionsMap[a.ex.id]?.length || 0);
            }
            return tsMs(b.ex.createdAt) - tsMs(a.ex.createdAt);
          });

        /* ❗ Thẻ đề Floe Workflow Cards phong cách hiện đại */
        const renderExamCard = ({ ex, liveSession, st }) => {
          const cls = classById[ex.classId];
          const subs = submissionsMap[ex.id] || [];
          return (
            <FloeWorkflowCard
              key={ex.id}
              exam={ex}
              liveSession={liveSession}
              cls={cls}
              submissions={subs}
              onStart={handleStartSession}
              onViewLive={(sid) => {
                if (!guardTeacherVip(`Giám sát phòng thi trực tiếp (LIVE Proctor) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
                setViewingSessionId(sid);
              }}
              onDetail={(e) => setDetailExamModal(e)}
              starting={startingId === ex.id}
            />
          );
        };

        /* ❗ MỚI: gom đề theo LỚP → môn (thư mục). Nhóm có phòng LIVE tự mở. */
        const groups = (() => {
          const map = new Map();
          for (const item of list) {
            const cid = item.ex.classId || '__none__';
            if (!map.has(cid)) map.set(cid, { key: cid, cls: classById[cid] || null, items: [], mons: [] });
            map.get(cid).items.push(item);
          }
          const arr = [...map.values()];
          for (const g of arr) {
            const monMap = new Map();
            for (const it of g.items) {
              const mon = detectExamSubject(it.ex) || 'Khác';
              if (!monMap.has(mon)) monMap.set(mon, []);
              monMap.get(mon).push(it);
            }
            g.mons = [...monMap.entries()].map(([name, items]) => ({ name, items }));
            g.live = g.items.filter((it) => it.liveSession).length;
          }
          arr.sort((a, b) => (b.live - a.live)
            || ((a.key === '__none__') - (b.key === '__none__'))
            || String(a.cls?.name || '').localeCompare(String(b.cls?.name || ''), 'vi'));
          return arr;
        })();

        if (exams.length === 0) {
          const wordLeft = getWordImportTrialRemaining(user?.uid, isTeacherVip);
          const manualLeft = getManualEntryTrialRemaining(user?.uid, isTeacherVip);
          return (
            <>
              {renderExamHubNav()}
              <div className="vt-empty">
                <span><IcoBook size={30} /></span>
                <h3>Chưa có đề nào trong kho</h3>
                <p>
                  Tạo đề bằng AI hoặc nhập đề từ file Word{!isTeacherVip ? ` (Còn ${wordLeft}/${FREE_TEACHER_LIMITS.maxWordImports} lượt Word · ${manualLeft}/${FREE_TEACHER_LIMITS.maxManualEntries} lượt thủ công · tối đa ${FREE_TEACHER_LIMITS.maxExams} đề Free)` : ' để giao bài cho học sinh.'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', marginTop: '0.35rem' }}>
                  <button type="button" className="vt-btn primary" onClick={openNewExam}>+ Tạo đề đầu tiên cùng AI</button>
                  <button type="button" className="vt-btn" onClick={() => goSection('create')}>
                    Nhập file Word / Tạo bản nháp
                  </button>
                </div>
              </div>
            </>
          );
        }

        return (
          <>
            {renderExamHubNav()}
            <div className="t-assess-toolbar t-exam-filter-toolbar">
              <div className="t-assess-toolbar-left">
                <div className="t-assess-seg" role="tablist" aria-label="Lọc trạng thái đề thi">
                  {examTabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={subTab === t.key}
                      className={subTab === t.key ? 'is-on' : ''}
                      onClick={() => setSubTab(t.key)}
                    >
                      <span>{t.label}</span>
                      {(t.count > 0 || t.key === 'all') && (
                        <span className="t-seg-count">{t.count}</span>
                      )}
                    </button>
                  ))}
                </div>
                {roomStudents > 0 && (
                  <span style={{ padding: '0.32rem 0.75rem', borderRadius: 999, background: 'rgba(0,102,204,0.1)', color: '#0066cc', fontSize: '13px', fontWeight: 700 }}>
                    ● {roomStudents} HS đang thi
                  </span>
                )}
              </div>

              <div className="t-assess-toolbar-right">
                <select
                  aria-label="Sắp xếp đề thi"
                  className="t-assess-select"
                  value={examSort}
                  onChange={(e) => setExamSort(e.target.value)}
                >
                  <option value="newest">Mới tạo gần đây</option>
                  <option value="title">Tên đề A → Z</option>
                  <option value="subs">Nhiều bài nộp nhất</option>
                </select>
                <div className="t-assess-seg" role="group" aria-label="Chế độ xem kho đề">
                  <button
                    type="button"
                    className={examGroupMode === 'class' ? 'is-on' : ''}
                    onClick={() => setExamGroupMode('class')}
                  >
                    Theo lớp
                  </button>
                  <button
                    type="button"
                    className={examGroupMode === 'flat' ? 'is-on' : ''}
                    onClick={() => setExamGroupMode('flat')}
                  >
                    Danh sách
                  </button>
                </div>
              </div>
            </div>
            {availableSubjects.length > 1 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--mut)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Môn:
                </span>
                <button
                  type="button"
                  className={'vt-chip' + (!subjectFilter ? ' active' : '')}
                  onClick={() => setSubjectFilter('')}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: 999,
                    border: '1.5px solid ' + (!subjectFilter ? 'var(--acc)' : 'var(--soft)'),
                    background: !subjectFilter ? 'var(--acc)' : 'var(--panel)',
                    color: !subjectFilter ? 'var(--acc-text, #fff)' : 'var(--ink)',
                    cursor: 'pointer',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                  }}
                >
                  Tất cả ({exams.length})
                </button>
                {availableSubjects.map((s) => {
                  const count = exams.filter((e) => detectExamSubject(e) === s).length;
                  const active = subjectFilter === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      className={'vt-chip' + (active ? ' active' : '')}
                      onClick={() => setSubjectFilter(s)}
                      style={{
                        padding: '0.35rem 0.85rem',
                        borderRadius: 999,
                        border: '1.5px solid ' + (active ? 'var(--acc)' : 'var(--soft)'),
                        background: active ? 'var(--acc)' : 'var(--panel)',
                        color: active ? 'var(--acc-text, #fff)' : 'var(--ink)',
                        cursor: 'pointer',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                      }}
                    >
                      {s} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {list.length === 0 ? (
              <div className="vt-empty">
                <span><IcoBook size={30} /></span>
                <h3>Không có đề phù hợp</h3>
                <p>Thử đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
                {subjectFilter && (
                  <button type="button" className="vt-btn" onClick={() => setSubjectFilter('')}>
                    Xóa bộ lọc môn
                  </button>
                )}
              </div>
            ) : (
              examGroupMode === 'flat' ? (
                <div className="t-workflows-grid">
                  {list.map(renderExamCard)}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '.6rem' }}>
                  {groups.map((g) => {
                    const open = openGroups.has(g.key) || g.live > 0;
                    return (
                      <div key={g.key} style={{ display: 'grid', gap: '.55rem' }}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(g.key)}
                          className="vt-card"
                          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '.8rem', padding: '.7rem .95rem', cursor: 'pointer', textAlign: 'left', borderRadius: 16 }}
                        >
                          <span style={{ width: 42, height: 42, borderRadius: 13, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z" /></svg>
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ font: '800 .95rem var(--t-font-sans)', color: 'var(--t-ink)', display: 'block' }}>{g.cls?.name || 'Chưa gắn lớp'}</b>
                            <small style={{ color: 'var(--t-ink-muted)', font: '600 .74rem var(--t-font-sans)', display: 'block' }}>
                              {g.mons.map((m) => m.name).join(', ') || '—'}
                              {` · ${g.items.length} đề`}
                              {g.cls?.teacherName ? ` · GV chủ nhiệm: ${g.cls.teacherName}` : ''}
                              {g.cls?.members?.length ? ` · ${g.cls.members.length} HS` : ''}
                            </small>
                          </span>
                          {g.live > 0 && (
                            <span style={{ padding: '.25rem .6rem', borderRadius: 999, background: 'var(--t-status-ok-subtle)', color: 'var(--t-status-ok)', font: '800 .7rem var(--t-font-sans)' }}>● LIVE {g.live}</span>
                          )}
                          <span style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s ease', color: 'var(--t-ink-muted)', display: 'grid' }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                          </span>
                        </button>
                        {open && (
                          <div style={{ display: 'grid', gap: '.7rem', paddingLeft: '.3rem' }}>
                            {g.mons.map((m) => (
                              <div key={m.name}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem', margin: '.1rem 0 .45rem' }}>
                                  <b style={{ font: '800 .7rem var(--t-font-sans)', letterSpacing: '.09em', textTransform: 'uppercase', color: 'var(--t-ink-muted)' }}>{m.name}</b>
                                  <span style={{ height: 1, flex: 1, background: 'var(--soft)' }} />
                                  <small style={{ color: 'var(--t-ink-muted)', font: '600 .72rem var(--t-font-sans)' }}>{m.items.length} đề</small>
                                </div>
                                <div className="t-workflows-grid">
                                  {m.items.map(renderExamCard)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </>
        );
      })()}

      {/* ============================================================
          PHÒNG THI — THEO DÕI TRỰC TIẾP SỐ HỌC SINH ĐANG LÀM
         ============================================================ */}
      {section === 'sessions' && (() => {
        const list = sessions
          .filter((s) => (subTab === 'all' || s.status === subTab) && (!q || s.title?.toLowerCase().includes(q)))
          .sort((a, b) => {
            if (sessionSort === 'active') {
              const aa = Math.max(0, (a.stats?.joined || 0) - (a.stats?.submitted || 0));
              const bb = Math.max(0, (b.stats?.joined || 0) - (b.stats?.submitted || 0));
              return bb - aa;
            }
            return (b.startedAtMs || 0) - (a.startedAtMs || 0);
          });

        const totalSubmittedAll = sessions.reduce((sum, s) => sum + (s.stats?.submitted || 0), 0);
        const totalViolAll = sessions.reduce((sum, s) => sum + (s.stats?.violationCount || 0), 0);

        return (
          <>
            {renderAssessmentHubNav()}

            {/* TRUNG TÂM ĐIỀU HÀNH KHẢO THÍ & PHÒNG GIÁM SÁT AI */}
            <section className="t-exam-cmd-hero" aria-label="Trung tâm Điều hành Khảo thí AI">
              <div className="t-exam-cmd-left">
                <div className="t-exam-cmd-mascot-box">
                  <ElecMascot
                    mood={liveSessions.length > 0 ? 'cool' : 'fighting'}
                    size={48}
                    alt="ELEC AI Giám thị"
                  />
                </div>
                <div className="t-exam-cmd-copy">
                  <div className="t-exam-cmd-eyebrow">
                    <ElecFlaskBrandSvg size={14} variant="gradient" />
                    <span>ELEC AI Proctor Studio</span>
                    {liveSessions.length > 0 ? (
                      <span className="t-exam-cmd-live-pill">
                        <span className="t-exam-cmd-pulse-dot" /> Đang giám sát {liveSessions.length} phòng LIVE
                      </span>
                    ) : (
                      <span className="t-exam-cmd-ready-pill">Sẵn sàng mở phòng thi</span>
                    )}
                  </div>
                  <h2 className="t-exam-cmd-title">Phòng thi trực tuyến &amp; Giám sát AI</h2>
                  <p className="t-exam-cmd-sub">
                    {isTeacherVip
                      ? 'Theo dõi tiến độ làm bài theo thời gian thực, phát hiện rời tab và can thiệp kịp thời.'
                      : 'Chế độ Cơ bản (Free): theo dõi tiến độ làm bài & nộp bài. Nâng cấp VIP để bật Camera AI, Micro & Khóa Siêu chặt.'}
                  </p>
                </div>
              </div>

              <div className="t-exam-cmd-right">
                <div className="t-exam-cmd-stats">
                  <div className={`t-exam-cmd-stat ${liveSessions.length > 0 ? 'is-live' : ''}`}>
                    <strong>{liveSessions.length}</strong>
                    <span>Phòng LIVE</span>
                  </div>
                  <div className="t-exam-cmd-stat">
                    <strong>{roomStudents}</strong>
                    <span>Đang làm bài</span>
                  </div>
                  <div className="t-exam-cmd-stat">
                    <strong>{totalSubmittedAll}</strong>
                    <span>Lượt đã nộp</span>
                  </div>
                  <div className={`t-exam-cmd-stat ${totalViolAll > 0 ? 'is-alert' : ''}`}>
                    <strong>{totalViolAll}</strong>
                    <span>Cảnh báo AI</span>
                  </div>
                </div>
                <div className="t-exam-cmd-actions">
                  {liveSessions.length > 0 && (
                    <button
                      type="button"
                      className="vt-btn sm primary t-cmd-cta"
                      onClick={() => setViewingSessionId(liveSessions[0].id)}
                    >
                      <IcoMonitor size={14} /> Vào phòng Giám sát LIVE
                    </button>
                  )}
                  <button
                    type="button"
                    className={`vt-btn sm ${liveSessions.length === 0 ? 'primary t-cmd-cta' : ''}`}
                    onClick={() => handleStartSession(null)}
                  >
                    <IcoPlus size={14} /> Mở phòng thi mới
                  </button>
                </div>
              </div>
            </section>

            <div className="t-assess-toolbar">
              <div className="t-assess-toolbar-left">
                <h2>Danh sách Phiên thi ({list.length})</h2>
                <div className="t-assess-seg" role="group" aria-label="Lọc trạng thái phiên thi">
                  {[
                    { k: 'all', l: 'Tất cả' },
                    { k: 'live', l: `LIVE (${liveSessions.length})` },
                    { k: 'ended', l: 'Đã kết thúc' },
                  ].map((f) => (
                    <button
                      key={f.k}
                      type="button"
                      className={subTab === f.k ? 'is-on' : ''}
                      onClick={() => setSubTab(f.k)}
                    >
                      {f.l}
                    </button>
                  ))}
                </div>
                {roomStudents > 0 && (
                  <span className="t-exam-cmd-live-pill">
                    <span className="t-exam-cmd-pulse-dot" /> {roomStudents} đang thi
                  </span>
                )}
              </div>

              <div className="t-assess-toolbar-right">
                <select
                  aria-label="Sắp xếp phiên thi"
                  className="t-assess-select"
                  value={sessionSort}
                  onChange={(e) => setSessionSort(e.target.value)}
                >
                  <option value="newest">Mới mở gần đây</option>
                  <option value="active">Đông học sinh đang làm</option>
                </select>

                <div className="t-assess-seg" role="group" aria-label="Chế độ hiển thị phiên thi">
                  <button
                    type="button"
                    className={sessionViewMode === 'grid' ? 'is-on' : ''}
                    onClick={() => setSessionViewMode('grid')}
                  >
                    Lưới
                  </button>
                  <button
                    type="button"
                    className={sessionViewMode === 'list' ? 'is-on' : ''}
                    onClick={() => setSessionViewMode('list')}
                  >
                    Danh sách
                  </button>
                </div>

                <button type="button" className="vt-btn sm" onClick={refresh}>
                  <IcoRefresh size={13} /> Làm mới
                </button>
              </div>
            </div>

            {list.length === 0 ? (
              <div className="vt-empty">
                <span><IcoVideo size={30} /></span>
                <h3>Chưa có phiên thi nào</h3>
                <p>Vào mục Đề thi và bấm "Bắt đầu thi" để mở phòng.</p>
                <button type="button" className="vt-btn primary" onClick={() => goSection('exams')}>
                  Đến mục Đề thi
                </button>
              </div>
            ) : (
              <div className={sessionViewMode === 'list' ? 't-session-list' : 't-session-grid'}>
                {list.map((s) => {
                  const exam = exams.find((e) => e.id === s.examId);
                  const remaining = timeRemaining(s, now);
                  const isLive = s.status === 'live';
                  const expired = isLive && remaining <= 0;
                  const totalSec = Math.max(1, (s.duration || 1) * 60);
                  const joined = s.stats?.joined || 0;
                  const submitted = s.stats?.submitted || 0;
                  const doingNow = Math.max(0, joined - submitted);
                  const viol = s.stats?.violationCount || 0;
                  const pctBar = isLive
                    ? Math.max(0, Math.min(100, Math.round((remaining / totalSec) * 100)))
                    : joined > 0
                      ? Math.max(0, Math.min(100, Math.round((submitted / joined) * 100)))
                      : 0;
                  const barTone = isLive
                    ? (remaining < 60 ? 'is-danger' : remaining < 300 ? 'is-warn' : 'is-live')
                    : (joined > 0 && submitted >= joined ? 'is-done' : 'is-neutral');
                  return (
                    <article
                      key={s.id}
                      className={`t-session-card${isLive ? ' is-live' : ' is-ended'}${sessionViewMode === 'list' ? ' is-row' : ''}`}
                    >
                      <header className="t-sc-head">
                        <span className={`t-sc-status ${isLive ? (expired ? 'is-expired' : 'is-live') : 'is-ended'}`}>
                          <span className="t-sc-dot" />
                          {isLive ? (expired ? 'Hết giờ' : 'Đang thi LIVE') : 'Đã kết thúc'}
                        </span>
                        <time className="t-sc-time">{fmtClock(s.startedAtMs)}</time>
                      </header>

                      <div className="t-sc-body">
                        <h3 className="t-sc-title" title={s.title || 'Phiên thi'}>
                          {s.title || 'Phiên thi chưa đặt tên'}
                        </h3>
                        <div className="t-sc-meta">
                          <span>{exam?.questions?.length || 0} câu</span>
                          <span>·</span>
                          <span>{s.duration} phút</span>
                          {isLive && (
                            <>
                              <span>·</span>
                              <span className="t-sc-clock">
                                <IcoClock size={12} /> {fmtMMSS(remaining)}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="t-sc-progress">
                          <div className="t-sc-progress-top">
                            <span>{isLive ? 'Thời gian còn lại' : 'Tỉ lệ hoàn thành'}</span>
                            <b>{isLive ? `${pctBar}%` : `${submitted}/${joined} bài`}</b>
                          </div>
                          <div className="t-sc-track">
                            <div className={`t-sc-fill ${barTone}`} style={{ width: `${pctBar}%` }} />
                          </div>
                        </div>

                        {viol > 0 && (
                          <div className="t-sc-alert" title={`AI ghi nhận ${viol} tín hiệu cần rà soát`}>
                            <ElecFlaskBrandSvg size={12} variant="current" />
                            <span>AI ghi nhận {viol} tín hiệu cần rà soát</span>
                          </div>
                        )}
                      </div>

                      <dl className="t-sc-metrics">
                        <div>
                          <dd>{doingNow}</dd>
                          <dt>Đang làm</dt>
                        </div>
                        <div>
                          <dd>{submitted}/{joined}</dd>
                          <dt>Đã nộp</dt>
                        </div>
                        <div className={viol > 0 ? 'is-danger' : ''}>
                          <dd>{viol}</dd>
                          <dt>Vi phạm</dt>
                        </div>
                      </dl>

                      <footer className="t-sc-foot">
                        <div className="t-sc-foot-main">
                          {isLive ? (
                            <>
                              <button type="button" className="vt-btn sm primary t-cmd-cta" onClick={() => setViewingSessionId(s.id)}>
                                <IcoMonitor size={13} /> Giám sát
                              </button>
                              <button type="button" className="vt-btn sm danger" onClick={() => handleEndSession(s)}>
                                <IcoStop size={13} /> Kết thúc
                              </button>
                            </>
                          ) : (
                            <button type="button" className="vt-btn sm t-sc-review-btn" onClick={() => setViewingSessionId(s.id)}>
                              <IcoChart size={13} /> Xem lại báo cáo
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          className="t-sc-del-btn"
                          aria-label="Xóa phiên thi"
                          onClick={() => handleDeleteSession(s)}
                          title="Xóa phiên thi"
                        >
                          <IcoTrash size={14} />
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        );
      })()}

      {/* ============================================================
          MÔ PHỎNG & ĐẢO ĐỀ
         ============================================================ */}
      {section === 'simulator' && (
        <>
          {renderExamHubNav()}
          <ErrorBoundary>
            <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải bộ mô phỏng...</p></div>}>
              <TeacherSimulatorHub
                teacherExams={exams}
                classes={allTeacherClasses}
                initialImportedExam={simulatorInitialExam}
                isTeacherVip={isTeacherVip}
                onRequestUpgrade={openTeacherUpgrade}
                onImportPreset={async (presetData) => {
                  try {
                    const targetClassId = presetData?.classId !== undefined
                      ? presetData.classId
                      : (classes[0]?.id || linkedClasses[0]?.id || '');
                    const isDraft = Boolean(presetData?.isDraft || !targetClassId);
                    const created = await createExam({
                      teacherId: user.uid,
                      teacherName: user.displayName || user.email,
                      classId: isDraft ? '' : targetClassId,
                      isDraft,
                      title: presetData?.title || 'Đề kiểm tra từ Word',
                      description: presetData?.description || 'Nhập từ bộ Trộn Đề Thi',
                      duration: Number(presetData?.duration) || 45,
                      questions: presetData?.questions || [],
                      subject: presetData?.subject || primarySubject || 'Chuyên môn',
                      grade: presetData?.grade || '12',
                      shuffle: true,
                      showAnswerAfter: true,
                      source: presetData?.sourceFile ? 'word-importer' : 'word-mixer',
                    });
                    const targetCls = handleExamPersisted(created, { navigateToExams: false });
                    say(
                      targetCls
                        ? `Đã lưu đề “${created.title}” vào lớp ${targetCls.name}!`
                        : `Đã lưu bản nháp “${created.title}” vào Kho đề thi!`,
                      'success'
                    );
                    return created;
                  } catch (err) {
                    say('Không lưu được đề: ' + (err?.message || err), 'error');
                    throw err;
                  }
                }}
                onAssignShuffled={persistAssignedShuffledExam}
              />
            </Suspense>
          </ErrorBoundary>
        </>
      )}

      {/* ============================================================
          NGÂN HÀNG CÂU HỎI
         ============================================================ */}
      {section === 'bank' && (
        <>
          {renderExamHubNav()}
          <ErrorBoundary>
            <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải ngân hàng...</p></div>}>
              <QuestionBank
                classes={allTeacherClasses}
                isTeacherVip={isTeacherVip}
                onRequestUpgrade={openTeacherUpgrade}
                onSoftExamCreated={(exam) => {
                  if (exam?.id) {
                    setExams((prev) => [exam, ...prev.filter((x) => x.id !== exam.id)]);
                  }
                  refresh().catch(() => {});
                }}
                onOpenAiStudio={openNewExam}
              />
            </Suspense>
          </ErrorBoundary>
        </>
      )}

      {/* ============================================================
          CHẤM PHIẾU A4 (OMR)
         ============================================================ */}
      {section === 'paper' && (
        <>
          {renderAssessmentHubNav()}
          <ErrorBoundary>
            <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải chấm phiếu A4...</p></div>}>
              <PaperGrading
                classes={allTeacherClasses}
                exams={exams}
                isTeacherVip={isTeacherVip}
                onRequestUpgrade={openTeacherUpgrade}
              />
            </Suspense>
          </ErrorBoundary>
        </>
      )}

      {/* ============================================================
          HỒ SƠ GIÁO VIÊN BỘ MÔN (MỤC D3)
         ============================================================ */}
      {section === 'profile' && (
        <ErrorBoundary>
          <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải hồ sơ giáo viên...</p></div>}>
            <TeacherProfileSection
              user={user}
              classes={classes}
              linkedClasses={linkedClasses}
              sessions={sessions}
              exams={exams}
              submissionsMap={submissionsMap}
              onNavigate={(sec, arg) => {
                if (sec === 'create') {
                  openNewExam(arg && typeof arg === 'object' ? arg : null);
                  return;
                }
                if (sec === 'classes' && arg?.id) {
                  const isLinked = (linkedClasses || []).some((lc) => lc.id === arg.id);
                  setClassSectionTab(isLinked ? 'linked' : 'my');
                  setSelectedClass(arg);
                }
                goSection(sec);
              }}
              onExamImported={(exam) => {
                if (exam?.id) {
                  setExams((prev) => [exam, ...prev.filter((x) => x.id !== exam.id)]);
                }
                refresh().catch(() => {});
              }}
              onSay={say}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* ============================================================
          XIN THI LẠI — DUYỆT/TỪ CHỐI KÈM LÝ DO & DUYỆT HÀNG LOẠT (MỤC D4)
         ============================================================ */}
      {section === 'retry' && (() => {
        const filteredRetries = retryRequests.filter((r) => {
          if (retryStatusFilter === 'pending' && r.status !== 'pending') return false;
          if (retryStatusFilter === 'resolved' && r.status === 'pending') return false;
          if (retryClassFilter !== 'all' && r.classId !== retryClassFilter) return false;
          if (q && !r.studentName?.toLowerCase().includes(q) && !r.reason?.toLowerCase().includes(q)) return false;
          return true;
        });
        const pendingFiltered = filteredRetries.filter((r) => r.status === 'pending');
        const allPendingSelected = pendingFiltered.length > 0 && pendingFiltered.every((r) => selectedRetryIds.has(r.id));

        const toggleSelectOne = (id) => {
          setSelectedRetryIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          });
        };

        const toggleSelectAllPending = () => {
          if (allPendingSelected) {
            setSelectedRetryIds(new Set());
          } else {
            setSelectedRetryIds(new Set(pendingFiltered.map((r) => r.id)));
          }
        };

        return (
          <>
            {renderAssessmentHubNav()}
            <div className="t-assess-toolbar">
              <div className="t-assess-toolbar-left">
                {[
                  { k: 'pending', label: `Chờ duyệt (${retryRequests.filter((r) => r.status === 'pending').length})` },
                  { k: 'resolved', label: `Đã xử lý (${retryRequests.filter((r) => r.status !== 'pending').length})` },
                  { k: 'all', label: `Tất cả (${retryRequests.length})` },
                ].map((tab) => (
                  <button
                    key={tab.k}
                    type="button"
                    className={`vt-btn sm ${retryStatusFilter === tab.k ? 'primary' : ''}`}
                    onClick={() => setRetryStatusFilter(tab.k)}
                  >
                    {tab.label}
                  </button>
                ))}

                <select
                  aria-label="Lọc yêu cầu theo lớp"
                  className="t-assess-select"
                  value={retryClassFilter}
                  onChange={(e) => setRetryClassFilter(e.target.value)}
                >
                  <option value="all">Tất cả lớp</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>Lớp {c.name}</option>
                  ))}
                </select>
              </div>

              <div className="t-assess-toolbar-right">
                <button
                  type="button"
                  className="vt-btn sm"
                  onClick={async () => {
                    await refresh();
                    say('Đã tải lại danh sách yêu cầu thi lại', 'success');
                  }}
                >
                  <IcoRefresh size={13} /> Làm mới
                </button>
              </div>
            </div>

            {pendingFiltered.length > 0 && (
              <div className="t-retry-bulk-bar">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={allPendingSelected}
                    onChange={toggleSelectAllPending}
                  />
                  Chọn tất cả ({selectedRetryIds.size}/{pendingFiltered.length} yêu cầu chờ duyệt)
                </label>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
                  <input
                    type="text"
                    className="t-retry-input"
                    placeholder="Lý do / ghi chú chung khi duyệt hoặc từ chối hàng loạt..."
                    value={bulkRetryNote}
                    onChange={(e) => setBulkRetryNote(e.target.value)}
                    style={{ minWidth: 220, flex: '1 1 220px', maxWidth: 360 }}
                  />
                  <button
                    type="button"
                    className="vt-btn sm primary"
                    disabled={selectedRetryIds.size === 0 || bulkRetryBusy}
                    onClick={() => handleBulkRetryAction('approve')}
                  >
                    <IcoCheckCircle size={13} /> Duyệt hàng loạt ({selectedRetryIds.size})
                  </button>
                  <button
                    type="button"
                    className="vt-btn sm"
                    disabled={bulkRetryBusy}
                    onClick={async () => {
                      const safePending = pendingFiltered.filter((r) => {
                        const prevSubs = submissionsMap[r.examId] || [];
                        const prev = prevSubs.find((s) => s.studentId === r.studentId || s.studentName === r.studentName);
                        if (!prev) return true;
                        const pct = pctOf(prev);
                        return pct < 50 && (prev.violationCount || 0) === 0;
                      });
                      if (!safePending.length) {
                        say('Không có đơn chờ duyệt nào thỏa tiêu chí (<50% điểm & 0 vi phạm).', 'info');
                        return;
                      }
                      setBulkRetryBusy(true);
                      let ok = 0;
                      for (const req of safePending) {
                        try {
                          const res = await approveRetry({
                            permitId: req.id,
                            teacherId: user.uid,
                            note: bulkRetryNote.trim() || 'Duyệt tự động: Điểm dưới 50% & 0 vi phạm quy chế',
                          });
                          if (res?.ok) ok += 1;
                        } catch { /* ignore */ }
                      }
                      setBulkRetryBusy(false);
                      say(`Đã duyệt nhanh ${ok}/${safePending.length} đơn hợp lệ (<50% & 0 vi phạm)`, 'success');
                    }}
                    title="Tự động duyệt ngay các đơn mà bài thi lần trước dưới 50% điểm và không có vi phạm gian lận"
                  >
                    <IcoSparkles size={13} /> Duyệt nhanh (&lt;50% &amp; 0 vi phạm)
                  </button>
                  <button
                    type="button"
                    className="vt-btn sm danger"
                    disabled={selectedRetryIds.size === 0 || bulkRetryBusy}
                    onClick={() => handleBulkRetryAction('deny')}
                  >
                    Từ chối hàng loạt ({selectedRetryIds.size})
                  </button>
                </div>
              </div>
            )}

            {filteredRetries.length === 0 ? (
              <div className="vt-empty">
                <span><IcoBell size={30} /></span>
                <h3>Không có yêu cầu nào</h3>
                <p>Khi học sinh gửi đơn xin thi lại, yêu cầu sẽ xuất hiện tại đây để bạn duyệt hoặc từ chối.</p>
              </div>
            ) : (
              <div className="vt-stackcards">
                {filteredRetries.map((r) => {
                  const exam = exams.find((e) => e.id === r.examId);
                  const cls = classById[r.classId];
                  const isActing = retryActioning === r.id;
                  const isPending = r.status === 'pending';
                  const prevSub = (submissionsMap[r.examId] || []).find(
                    (s) => s.studentId === r.studentId || s.studentName === r.studentName
                  );
                  return (
                    <article key={r.id} className="t-retry-card">
                      <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                        {isPending && (
                          <input
                            type="checkbox"
                            aria-label={`Chọn yêu cầu của ${r.studentName}`}
                            checked={selectedRetryIds.has(r.id)}
                            onChange={() => toggleSelectOne(r.id)}
                            style={{ marginTop: '0.85rem', width: 17, height: 17, cursor: 'pointer' }}
                          />
                        )}
                        <MemoAvatar name={r.studentName} size={44} />
                        <div style={{ flex: 1, minWidth: 200 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <h3 style={{ margin: 0, font: '800 0.98rem var(--sans)', letterSpacing: '-.02em' }}>
                              {r.studentName}
                            </h3>
                            <span className={'vt-chip ' + (isPending ? 'soon' : r.status === 'approved' ? 'ready' : 'closed')}>
                              {isPending ? 'Chờ duyệt' : r.status === 'approved' ? 'Đã duyệt' : 'Đã từ chối'}
                            </span>
                            {prevSub && (
                              <span className={`t-retry-prev-chip ${(prevSub.violationCount || 0) > 0 ? 'is-viol' : ''}`}>
                                Lần trước: {prevSub.score}/{prevSub.totalPoints} ({Math.round(pctOf(prevSub))}%) · {prevSub.violationCount || 0} vi phạm
                                {(prevSub.timeSpent || prevSub.timeTaken) ? ` · ${Math.max(1, Math.round((prevSub.timeSpent || prevSub.timeTaken) / 60))} phút` : ''}
                              </span>
                            )}
                          </div>
                          <p style={{ margin: '.25rem 0 0', color: 'var(--mut)', font: '500 .8rem var(--sans)' }}>
                            Lớp <b>{cls?.name || '—'}</b> · Đề <b>{exam?.title || '—'}</b>
                          </p>
                          {r.reason && (
                            <p className="t-retry-reason">
                              Lý do xin thi lại: “{r.reason}”
                            </p>
                          )}
                          <p style={{ margin: '.5rem 0 0', color: 'var(--mut)', font: '500 .74rem var(--sans)' }}>
                            Gửi cách đây {Math.max(1, Math.round((Date.now() - (r.requestedAtMs || tsMs(r.requestedAt))) / 60000))} phút
                            {r.note ? ` · Phản hồi GV: “${r.note}”` : ''}
                          </p>

                          {isPending && (
                            <input
                              type="text"
                              className="t-retry-input"
                              placeholder="Lý do duyệt / từ chối gửi học sinh (không bắt buộc)"
                              value={retryNotes[r.id] || ''}
                              onChange={(e) => setRetryNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                              maxLength={200}
                              disabled={isActing}
                              style={{ marginTop: '.65rem', width: '100%' }}
                            />
                          )}
                        </div>
                        {isPending && (
                          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', flexShrink: 0 }}>
                            <button
                              type="button"
                              className="vt-btn primary"
                              onClick={() => handleApproveRetry(r)}
                              disabled={isActing}
                            >
                              <IcoCheckCircle size={14} /> {isActing ? 'Đang xử lý...' : 'Duyệt'}
                            </button>
                            <button
                              type="button"
                              className="vt-btn danger"
                              onClick={() => handleDenyRetry(r)}
                              disabled={isActing}
                            >
                              Từ chối
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        );
      })()}

      {/* ============================================================
          TẠO ĐỀ (AUTOEXAM AI STUDIO)
         ============================================================ */}
      {section === 'create' && (
        <div
          className="t-shell"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99980,
            background: 'var(--t-bg)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'var(--t-font-sans, inherit)',
          }}
        >
          {/* Header cố định toàn màn hình cho Tạo & Giao đề */}
          <header style={{
            background: 'var(--t-surface-0)',
            borderBottom: '1px solid var(--t-border)',
            padding: '12px clamp(16px, 3vw, 32px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedClass(null);
                  setExtClass(null);
                  setExtCreate(false);
                  setAiPreset(null);
                  goSection('exams');
                }}
                title="Quay lại kho đề"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 999,
                  border: '1px solid var(--t-border-strong)',
                  background: 'var(--t-surface-0)',
                  color: 'var(--t-ink)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: 'clamp(1.15rem, 1.6vw, 1.38rem)', fontWeight: 800, color: 'var(--t-ink)' }}>
                    Studio Tạo &amp; Giao Đề Thi
                  </h2>
                  {(extCreate && extClass) ? (
                    <span style={{ padding: '3px 12px', borderRadius: 999, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', fontSize: 13, fontWeight: 700 }}>
                      Giao cho lớp {extClass.name || extClass.id}
                    </span>
                  ) : selectedClass ? (
                    <span style={{ padding: '3px 12px', borderRadius: 999, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', fontSize: 13, fontWeight: 700 }}>
                      Lớp {selectedClass.name}
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', marginTop: 2 }}>
                  Tạo đề bằng AI, nhập file Word chuẩn GDPT 2025, soạn thủ công và giao ngay cho lớp
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="vt-btn sm"
                style={{ minHeight: 38, borderRadius: 999, fontSize: 14 }}
                onClick={() => setActiveTutorialVideo(OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live'] || OFFICIAL_TUTORIAL_VIDEOS[0])}
              >
                <IcoPlay size={14} /> Video hướng dẫn (5p)
              </button>
              <button
                type="button"
                className="vt-btn sm"
                style={{ minHeight: 38, borderRadius: 999, fontSize: 14 }}
                onClick={() => {
                  setSelectedClass(null);
                  setExtClass(null);
                  setExtCreate(false);
                  goSection('exams');
                }}
              >
                Kho đề ({exams.length})
              </button>
            </div>
          </header>

          {/* Body rộng 100% */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px clamp(16px, 2.5vw, 28px) 16px' }}>
            <ErrorBoundary>
              <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải AI Studio...</p></div>}>
                <CreateExamPage
                  classInfo={extCreate && extClass ? extClass : (selectedClass || classes[0] || linkedClasses[0])}
                  classes={extCreate && extClass
                    ? [extClass, ...allTeacherClasses.filter((c) => c.id !== extClass.id)]
                    : (linkedClasses.length ? [...classes, ...linkedClasses] : classes)}
                  existingExamCount={exams.length}
                  isTeacherVip={isTeacherVip}
                  onRequestUpgrade={openTeacherUpgrade}
                  classInsights={classInsights}
                  initialPreset={aiPreset}
                  grades={[]}
                  subjects={[]}
                  onDone={async (createdExam) => {
                    const wasExt = Boolean(extCreate && extClass);
                    const prevExtClass = extClass;
                    setSelectedClass(null);
                    setExtClass(null);
                    setExtCreate(false);
                    setAiPreset(null);
                    const targetCls = handleExamPersisted(createdExam, { navigateToExams: true });
                    refresh().catch(() => {});
                    if (wasExt && prevExtClass) {
                      say(`Đã giao đề cho lớp ${targetCls?.name || prevExtClass.name || ''}`.trim(), 'success');
                    }
                  }}
                  onCancel={() => {
                    setSelectedClass(null);
                    setExtClass(null);
                    setExtCreate(false);
                    setAiPreset(null);
                    goSection('exams');
                  }}
                />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      )}

      {/* ============ MODAL CHI TIẾT ĐỀ THI ("ẤN VÀO LÀ HIỆN RA") ============ */}
      {detailExamModal && (() => {
        const ex = detailExamModal;
        const cls = classById[ex.classId];
        const subs = submissionsMap[ex.id] || [];
        const pcts = subs.map(pctOf);
        const avg = subs.length ? Math.round(avgOf(pcts)) : null;
        const best = subs.length ? Math.round(Math.max(...pcts)) : null;
        const link = `${window.location.origin}${window.location.pathname}#exam/${ex.token}`;
        const memberCount = cls?.members?.length || 0;
        const subject = detectExamSubject(ex) || cls?.subject || '—';
        const isPublic = ex.visibility === 'public';
        const canEditExamVis = !ex.teacherId || ex.teacherId === user?.uid;
        const liveSession = sessions.find((s) => s.examId === ex.id && s.status === 'live' && timeRemaining(s, now) > 0);
        const liveDoingCount = liveSession
          ? Math.max(0, (liveSession.stats?.joined || 0) - (liveSession.stats?.submitted || 0))
          : 0;

        return (
          <div
            className="t-shell"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99990,
              background: 'var(--t-bg)',
              display: 'flex',
              flexDirection: 'column',
              fontFamily: 'var(--t-font-sans, inherit)',
            }}
          >
            {/* Header cố định */}
            <header style={{
              background: 'var(--t-surface-0)',
              borderBottom: '1px solid var(--t-border)',
              padding: '14px clamp(18px, 3vw, 36px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 320px' }}>
                <button
                  type="button"
                  onClick={() => setDetailExamModal(null)}
                  title="Quay lại danh sách đề"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 999,
                    border: '1px solid var(--t-border-strong)',
                    background: 'var(--t-surface-0)',
                    color: 'var(--t-ink)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                  </svg>
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h2 style={{
                      margin: 0,
                      fontSize: 'clamp(1.15rem, 1.7vw, 1.45rem)',
                      fontWeight: 800,
                      color: 'var(--t-ink)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '100%',
                    }}>
                      {ex.title}
                    </h2>
                    {canEditExamVis ? (
                      <button
                        type="button"
                        className="vt-chip"
                        disabled={savingVis === ex.id}
                        style={{
                          cursor: savingVis === ex.id ? 'wait' : 'pointer',
                          padding: '4px 12px',
                          borderRadius: 999,
                          fontSize: 13,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          ...(isPublic
                            ? { background: 'rgba(16, 185, 129, 0.14)', color: '#047857', borderColor: 'rgba(16, 185, 129, 0.35)' }
                            : {}),
                        }}
                        onClick={() => toggleVisibility(ex)}
                        title="Bấm để chuyển đổi giữa Riêng tư và Công khai"
                      >
                        {savingVis === ex.id
                          ? 'Đang lưu...'
                          : isPublic
                            ? <><IcoGlobe size={13} /> Công khai</>
                            : <><IcoLock size={13} /> Riêng tư</>}
                      </button>
                    ) : (
                      <span className="vt-chip" style={{ padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {isPublic ? <><IcoGlobe size={13} /> Công khai</> : <><IcoLock size={13} /> Riêng tư</>}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 14, color: 'var(--t-ink-muted)', marginTop: 3, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span>Lớp: <b style={{ color: 'var(--t-ink)' }}>{cls?.name || '—'}</b></span>
                    <span>· Môn: <b style={{ color: 'var(--t-ink)' }}>{subject}</b></span>
                    <span>· <b>{(ex.questions || []).length}</b> câu</span>
                    <span>· <b>{ex.duration}</b> phút</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {liveSession ? (
                  <button
                    type="button"
                    className="vt-btn primary"
                    style={{ minHeight: 44, padding: '0 22px', borderRadius: 999, fontSize: 15, fontWeight: 700 }}
                    onClick={() => {
                      if (!guardTeacherVip(`Giám sát phòng LIVE thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
                      setDetailExamModal(null);
                      setViewingSessionId(liveSession.id);
                    }}
                  >
                    <IcoVideo size={16} /> Giám sát phòng LIVE ({liveDoingCount})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="vt-btn primary"
                    style={{ minHeight: 44, padding: '0 22px', borderRadius: 999, fontSize: 15, fontWeight: 700 }}
                    onClick={() => { setDetailExamModal(null); handleStartSession(ex); }}
                    disabled={startingId === ex.id}
                  >
                    <IcoPlay size={16} /> Mở phòng thi ngay
                  </button>
                )}
              </div>
            </header>

            {/* Nội dung rộng rãi */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px clamp(18px, 3.5vw, 44px) 48px' }}>
              <div style={{ maxWidth: 1360, margin: '0 auto', display: 'grid', gap: 22 }}>
                {/* 2 thẻ tổng quan: Link làm bài + Tình hình nộp bài */}
                <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))' }}>
                  <div style={{
                    background: 'var(--t-surface-0)',
                    border: '1px solid var(--t-border)',
                    borderRadius: 22,
                    padding: '22px 24px',
                    boxShadow: 'var(--t-shadow-card)',
                    display: 'grid',
                    gap: 14,
                  }}>
                    <h4 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: 'var(--t-ink)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <IcoBook size={18} /> Link làm bài cho học sinh
                    </h4>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        readOnly
                        value={link}
                        title={link}
                        style={{
                          flex: '1 1 220px',
                          minHeight: 44,
                          padding: '10px 14px',
                          borderRadius: 14,
                          border: '1px solid var(--t-border-strong)',
                          background: 'var(--t-surface-2)',
                          color: 'var(--t-ink)',
                          fontSize: 14.5,
                          fontWeight: 500,
                        }}
                      />
                      <button
                        type="button"
                        className="vt-btn primary"
                        style={{ minHeight: 44, padding: '0 18px', borderRadius: 14, fontSize: 14.5, fontWeight: 700 }}
                        onClick={() => copyText(link, ex.id, 'Đã sao chép liên kết đề!')}
                      >
                        {copiedKey === ex.id ? <><IcoCheckCircle size={16} /> Đã chép</> : <><IcoCopy size={16} /> Chép link</>}
                      </button>
                    </div>
                  </div>

                  <div style={{
                    background: 'var(--t-surface-0)',
                    border: '1px solid var(--t-border)',
                    borderRadius: 22,
                    padding: '22px 24px',
                    boxShadow: 'var(--t-shadow-card)',
                    display: 'grid',
                    gap: 14,
                  }}>
                    <h4 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: 'var(--t-ink)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <IcoChart size={18} /> Tình hình nộp bài
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                      <Donut value={memberCount ? subs.length : 0} max={memberCount || 1} size={74} stroke={8}>
                        <strong style={{ fontSize: 17 }}>{subs.length}</strong>
                      </Donut>
                      <div style={{ display: 'grid', gap: 2 }}>
                        <b style={{ fontSize: 22, fontWeight: 800, color: 'var(--t-ink)' }}>
                          {subs.length} <small style={{ fontSize: 15, fontWeight: 600, color: 'var(--t-ink-muted)' }}>/ {memberCount || '?'} HS</small>
                        </b>
                        <small style={{ fontSize: 14, color: 'var(--t-ink-muted)' }}>Đã nộp bài</small>
                      </div>
                      <div style={{ display: 'grid', gap: 2 }}>
                        <b style={{ fontSize: 22, fontWeight: 800, color: 'var(--t-accent)' }}>{avg == null ? '—' : `${avg}%`}</b>
                        <small style={{ fontSize: 14, color: 'var(--t-ink-muted)' }}>Điểm TB</small>
                      </div>
                      <div style={{ display: 'grid', gap: 2 }}>
                        <b style={{ fontSize: 22, fontWeight: 800, color: 'var(--t-status-ok)' }}>{best == null ? '—' : `${best}%`}</b>
                        <small style={{ fontSize: 14, color: 'var(--t-ink-muted)' }}>Cao nhất</small>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Công cụ & Thao tác — Lưới thẻ rộng rãi, chữ to 1 dòng không gãy cụt */}
                <section style={{
                  background: 'var(--t-surface-0)',
                  border: '1px solid var(--t-border)',
                  borderRadius: 22,
                  padding: '22px 24px',
                  boxShadow: 'var(--t-shadow-card)',
                }}>
                  <h4 style={{ margin: '0 0 16px', fontSize: 17, fontWeight: 800, color: 'var(--t-ink)' }}>
                    Công cụ &amp; Thao tác đề thi
                  </h4>
                  <div style={{
                    display: 'grid',
                    gap: 14,
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  }}>
                    <button
                      type="button"
                      className="vt-edm-tool-btn"
                      style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                      onClick={() => { setDetailExamModal(null); setPreviewExam(ex); }}
                    >
                      <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IcoEye size={20} />
                      </span>
                      <span>
                        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Xem trước &amp; In A4</b>
                        <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Mô phỏng thi, in đề &amp; đảo mã đề</small>
                      </span>
                    </button>

                    <button
                      type="button"
                      className="vt-edm-tool-btn"
                      style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                      onClick={() => {
                        if (!guardTeacherVip(`Trình soạn thảo Word Office 365 thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
                        setDetailExamModal(null);
                        setWordEditorExam(ex);
                        setWordEditorOpen(true);
                      }}
                    >
                      <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IcoFileDoc size={20} />
                      </span>
                      <span>
                        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Word Office 365 {!isTeacherVip ? '(VIP)' : ''}</b>
                        <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Mở trong trình soạn thảo Word</small>
                      </span>
                    </button>

                    {(!ex.teacherId || ex.teacherId === user?.uid) && (
                      <>
                        <button
                          type="button"
                          className="vt-edm-tool-btn"
                          style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                          onClick={() => { setDetailExamModal(null); setEditingExam(ex); }}
                        >
                          <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
                          </span>
                          <span>
                            <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Chỉnh sửa đề</b>
                            <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Sửa câu hỏi, đáp án &amp; bảo mật</small>
                          </span>
                        </button>

                        <button
                          type="button"
                          className="vt-edm-tool-btn"
                          style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                          onClick={() => openScheduleModal(ex)}
                        >
                          <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <IcoCalendar size={20} />
                          </span>
                          <span>
                            <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Đặt lịch mở / đóng</b>
                            <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Hẹn giờ mở và đóng đề tự động</small>
                          </span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      className="vt-edm-tool-btn"
                      style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                      onClick={() => handleDuplicateExam(ex)}
                    >
                      <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-surface-2)', color: 'var(--t-ink-2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IcoCopy size={20} />
                      </span>
                      <span>
                        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Nhân bản đề</b>
                        <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Tạo bản sao mới từ đề này</small>
                      </span>
                    </button>

                    {(classes.length + linkedClasses.length) > 1 && (
                      <button
                        type="button"
                        className="vt-edm-tool-btn"
                        style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                        onClick={() => {
                          const allTargets = [...classes, ...linkedClasses];
                          const defaultCls = allTargets.find((c) => c.id !== ex.classId) || allTargets[0];
                          setCopyTargetClassId(defaultCls?.id || '');
                          setCopyExamTarget(ex);
                        }}
                      >
                        <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-surface-2)', color: 'var(--t-ink-2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <IcoSend size={20} />
                        </span>
                        <span>
                          <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Giao lớp khác</b>
                          <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Phân phối đề sang lớp khác</small>
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="vt-edm-tool-btn"
                      style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                      onClick={() => { setDetailExamModal(null); setSelectedExam(ex); }}
                    >
                      <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-status-ok-subtle)', color: 'var(--t-status-ok)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IcoChart size={20} />
                      </span>
                      <span>
                        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Thống kê chi tiết</b>
                        <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Phổ điểm &amp; bài làm học sinh</small>
                      </span>
                    </button>

                    <button
                      type="button"
                      className="vt-edm-tool-btn"
                      style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                      onClick={() => {
                        if (!guardTeacherVip(`Xuất bảng điểm Excel (.xlsx) thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
                        if (subs.length) exportExamCsv(ex, subs);
                        else say('Chưa có bài nộp để xuất Excel', 'error');
                      }}
                    >
                      <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-status-ok-subtle)', color: 'var(--t-status-ok)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IcoDownload size={20} />
                      </span>
                      <span>
                        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Xuất Excel (.xlsx)</b>
                        <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Tải bảng điểm chi tiết về máy</small>
                      </span>
                    </button>

                    {(!ex.teacherId || ex.teacherId === user?.uid) && (
                      <button
                        type="button"
                        className="vt-edm-tool-btn danger"
                        style={{ minHeight: 74, padding: '14px 18px', borderRadius: 16, justifyContent: 'flex-start', textAlign: 'left', gap: 14, fontSize: 15.5 }}
                        onClick={() => handleDeleteExam(ex)}
                      >
                        <span style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--t-status-err-subtle)', color: 'var(--t-status-err)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <IcoTrash size={20} />
                        </span>
                        <span>
                          <b style={{ display: 'block', fontSize: 15.5, fontWeight: 750 }}>Xoá đề thi</b>
                          <small style={{ fontSize: 13, color: 'var(--t-ink-muted)', fontWeight: 500 }}>Xoá vĩnh viễn đề này</small>
                        </span>
                      </button>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============ MODAL ĐẶT LỊCH ĐỀ THI (MỤC D4) ============ */}
      {scheduleExamModal && (
        <Modal
          title={`Đặt lịch mở/đóng đề: ${scheduleExamModal.title}`}
          size="md"
          onClose={() => setScheduleExamModal(null)}
          foot={
            <>
              {(scheduleForm.opensAt || scheduleForm.closesAt) && (
                <button
                  type="button"
                  className="vt-btn danger"
                  onClick={() => setScheduleForm({ opensAt: '', closesAt: '' })}
                  disabled={scheduleSaving}
                >
                  Xóa lịch
                </button>
              )}
              <button type="button" className="vt-btn" onClick={() => setScheduleExamModal(null)} disabled={scheduleSaving}>
                Hủy
              </button>
              <button type="button" className="vt-btn primary" onClick={handleSaveSchedule} disabled={scheduleSaving}>
                <IcoCheckCircle size={14} /> {scheduleSaving ? 'Đang lưu...' : 'Lưu lịch thi'}
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <p className="vt-muted" style={{ margin: 0 }}>
              Thiết lập khung giờ tự động mở đề và đóng đề cho học sinh. Để trống nếu muốn mở tự do.
            </p>
            <label className="vt-field">
              <span>Thời điểm mở đề (Học sinh bắt đầu vào làm được)</span>
              <input
                type="datetime-local"
                value={scheduleForm.opensAt}
                onChange={(e) => setScheduleForm((prev) => ({ ...prev, opensAt: e.target.value }))}
              />
            </label>
            <label className="vt-field">
              <span>Thời điểm đóng đề (Hạn chót nộp bài)</span>
              <input
                type="datetime-local"
                value={scheduleForm.closesAt}
                onChange={(e) => setScheduleForm((prev) => ({ ...prev, closesAt: e.target.value }))}
              />
            </label>
          </div>
        </Modal>
      )}

      {/* ============ TOAST KÈM NÚT HOÀN TÁC (MỤC B) ============ */}
      {toast && (
        <div
          className={'vt-toast' + (toastTone === 'error' ? ' error' : toastTone === 'success' ? ' success' : '')}
          role="status"
          aria-live="polite"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}
        >
          <span>{toast}</span>
          {toastUndo && (
            <button
              type="button"
              onClick={async () => {
                const fn = toastUndo.onUndo;
                setToast(null);
                setToastUndo(null);
                clearTimeout(toastTimer.current);
                await fn?.();
              }}
              style={{
                padding: '0.25rem 0.65rem',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.45)',
                background: 'rgba(255,255,255,0.18)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '0.88rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {toastUndo.label || 'Hoàn tác'}
            </button>
          )}
        </div>
      )}

      {/* ============ THIẾT LẬP NHANH VAI TRÒ & MÔN DẠY MẶC ĐỊNH ============ */}
      {setupModalOpen && (
        <Suspense fallback={null}>
          <TeacherSetupModal
            open={setupModalOpen}
            isFirstTime={setupFirstTime}
            initialSubject={teacherProfile?.mainSubject || primarySubject || ''}
            initialRole={teachingRole}
            initialSubSubjects={teacherProfile?.subSubjects || []}
            onSave={handleSaveTeacherSetup}
            onDismiss={handleDismissTeacherSetup}
            onClose={() => {
              setSetupModalOpen(false);
              setSetupFirstTime(false);
            }}
          />
        </Suspense>
      )}

      {/* ============ TẠO LỚP ============ */}
      {showCreateClass && (
        <Suspense fallback={null}>
          <CreateClassModal
            defaultSubject={primarySubject || newClassSubject || ''}
            defaultGrade={newClassGrade || '10'}
            defaultSchoolYear={getDefaultSchoolYear()}
            defaultClassRole={createClassDefaultRole}
            maxStudents={isTeacherVip ? null : FREE_TEACHER_LIMITS.maxStudentsPerClass}
            existingClasses={classes}
            canCreateMore={isTeacherVip || classes.length < FREE_TEACHER_LIMITS.maxClasses}
            onClose={() => setShowCreateClass(false)}
            onSubmit={handleCreateClass}
            onToast={say}
            onOpenQr={(cls) => setShareClass(cls)}
            onOpenClass={(cls) => {
              setSelectedClass(cls);
              setDetailTab('overview');
            }}
            onRequestUpgrade={openTeacherUpgrade}
          />
        </Suspense>
      )}

      {/* ============ GIAO ĐỀ CÓ SẴN SANG LỚP KHÁC ============ */}
      {copyExamTarget && (
        <Modal
          title={`Giao đề sang lớp khác: ${copyExamTarget.title}`}
          size="md"
          onClose={() => setCopyExamTarget(null)}
          foot={
            <>
              <button type="button" className="vt-btn" onClick={() => setCopyExamTarget(null)} disabled={copyExamBusy}>
                Hủy
              </button>
              <button
                type="button"
                className="vt-btn primary"
                onClick={handleCopyExamToClass}
                disabled={!copyTargetClassId || copyExamBusy}
              >
                <IcoSend size={14} /> {copyExamBusy ? 'Đang giao...' : 'Giao đề ngay'}
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <p className="vt-muted" style={{ margin: 0 }}>
              Chọn lớp chủ nhiệm hoặc lớp liên kết mà bạn muốn giao bản sao của đề <b>{copyExamTarget.title}</b> ({(copyExamTarget.questions || []).length} câu · {copyExamTarget.duration} phút):
            </p>
            <label className="vt-field">
              <span>Chọn lớp nhận đề</span>
              <select
                value={copyTargetClassId}
                onChange={(e) => setCopyTargetClassId(e.target.value)}
              >
                {[...classes, ...linkedClasses].map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c._linked ? `(Lớp liên kết · Môn ${c._mySubject || 'GVBM'})` : `(${c.members?.length || 0} HS)`}
                    {c.id === copyExamTarget.classId ? ' — Lớp hiện tại' : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Modal>
      )}

      {/* ============ CHỌN LỚP ĐỂ TẠO ĐỀ ============ */}
      {showClassPicker && (
        <Modal title="Tạo đề cho lớp nào?" size="sm" onClose={() => setShowClassPicker(false)}>
          <ul className="vt-group picker">
            {[...classes, ...linkedClasses].map((c) => {
              const isLinkedCls = Boolean(c._linked) || (!classes.some((o) => o.id === c.id) && linkedClasses.some((l) => l.id === c.id));
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowClassPicker(false);
                      if (isLinkedCls) {
                        setSelectedClass(null);
                        setExtClass(c);
                        setExtCreate(true);
                      } else {
                        setExtClass(null);
                        setExtCreate(false);
                        setSelectedClass(c);
                      }
                      goSection('create');
                    }}
                  >
                    <MemoAvatar name={c.name} size={44} />
                    <div>
                      <b>{c.name}</b>
                      <small>
                        {isLinkedCls ? `Lớp Bộ môn${c._mySubject ? ` · ${c._mySubject}` : ''}` : `${c.members?.length || 0} học sinh`}
                      </small>
                    </div>
                    <IcoChevronRight size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Modal>
      )}

      {/* ============ THÔNG BÁO (chuông) ============ */}
      {bellOpen && (
        <Modal title="Thông báo" size="md" onClose={() => setBellOpen(false)}>
          {noticesErr && <p className="st-error">{noticesErr}</p>}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.55rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', color: 'var(--mut)' }}>
              {unreadNotices} chưa đọc · {notices.length} thông báo
            </span>
            {unreadNotices > 0 && (
              <button
                type="button"
                className="vt-btn sm"
                onClick={async () => {
                  try { await markAllNoticesRead(notices); } catch { /* bỏ qua */ }
                }}
              >
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>

          {notices.length === 0 ? (
            <p className="st-empty">
              Chưa có thông báo nào. Khi giáo viên bộ môn liên kết hoặc giao đề, thông báo sẽ hiện ở đây.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '55vh', overflowY: 'auto' }}>
              {[...noticeGroups.unread, ...noticeGroups.read].map((n) => (
                <li
                  key={n.id}
                  style={{
                    border: '1px solid var(--soft)',
                    borderRadius: 12,
                    padding: '0.55rem 0.7rem',
                    background: n.read ? 'transparent' : 'rgba(37, 99, 235, 0.07)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', alignItems: 'baseline' }}>
                    <b style={{ fontSize: '0.84rem' }}>{n.title || 'Thông báo'}</b>
                    <small style={{ color: 'var(--mut)', fontSize: '0.7rem', whiteSpace: 'nowrap' }}>
                      {n.createdAtMs
                        ? new Date(n.createdAtMs).toLocaleString('vi-VN', {
                          day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
                        })
                        : ''}
                    </small>
                  </div>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', lineHeight: 1.45 }}>
                    {noticeSummary(n)}
                  </p>
                  <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                    <button type="button" className="vt-btn sm primary" onClick={() => openNotice(n)}>Mở lớp</button>
                    {!n.read && (
                      <button
                        type="button"
                        className="vt-btn sm"
                        onClick={async () => {
                          try { await markNoticeRead(n.id); } catch { /* bỏ qua */ }
                        }}
                      >
                        Đã đọc
                      </button>
                    )}
                    <button
                      type="button"
                      className="vt-btn sm"
                      onClick={async () => {
                        try { await deleteNotice(n.id); } catch { /* bỏ qua */ }
                      }}
                    >
                      Xoá
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {(liveSessions.length > 0 || totalPendingRetry > 0 || totalPendingMembers > 0) && (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.75rem', paddingTop: '0.6rem', borderTop: '1px solid var(--soft)' }}>
              {liveSessions.length > 0 && (
                <button type="button" className="vt-btn sm" onClick={() => { setBellOpen(false); goSection('sessions'); }}>
                  {liveSessions.length} phòng thi đang mở
                </button>
              )}
              {totalPendingRetry > 0 && (
                <button type="button" className="vt-btn sm" onClick={() => { setBellOpen(false); goSection('retry'); }}>
                  {totalPendingRetry} đơn xin thi lại
                </button>
              )}
              {totalPendingMembers > 0 && (
                <button type="button" className="vt-btn sm" onClick={() => { setBellOpen(false); goSection('classes'); }}>
                  {totalPendingMembers} thành viên chờ duyệt
                </button>
              )}
            </div>
          )}
        </Modal>
      )}

      {/* ============ CHI TIẾT LỚP ============ */}
      {selectedClass && section !== 'create' && (
        <ClassDetailModal
          classInfo={selectedClass}
          initialTab={detailTab}
          exams={exams.filter((e) => e.classId === selectedClass.id)}
          isTeacherVip={isTeacherVip}
          onRequestUpgrade={openTeacherUpgrade}
          onClose={() => { setSelectedClass(null); setDetailTab('overview'); }}
          onExportCsv={exportClassCsv}
          onExportRoster={exportClassRosterCsv}
          onOpenExam={(examId) => {
            setSelectedClass(null);
            const ex = exams.find((e) => e.id === examId);
            if (ex) setSelectedExam(ex);
          }}
          onApprove={handleApprove}
          onReject={handleReject}
          onApproveAll={handleApproveAll}
          onToggleApproval={handleToggleApproval}
          onRemoveMember={handleRemoveMember}
          retryRequests={retryRequestsForClass}
          allowances={allowances}
          onRename={handleRenameClass}
          onUpdateClass={handleUpdateClassSettings}
          onRegenKey={handleRegenKey}
          onDeleteClass={handleDeleteClass}
          onShareKey={(cls) => setShareClass(cls)}
          onOpenHomeroom={(cls) => {
            setHomeroomClassId(cls?.id || '');
            goSection('homeroom');
          }}
          onApproveRetry={handleApproveRetry}
          onDenyRetry={handleDenyRetry}
          onToggleAllowance={handleToggleAllowance}
          onCreateExamForClass={(cls) => {
            openNewExam({ classId: cls?.id || selectedClass?.id });
          }}
          onStartExamSession={(ex) => {
            handleStartSession(ex);
          }}
          onEditExam={(ex) => {
            setEditingExam(ex);
          }}
          onExamDetail={(ex) => {
            setDetailExamModal(ex);
          }}
        />
      )}

      {/* ============ THỐNG KÊ (STUDIO TOÀN MÀN HÌNH) ============ */}
      {selectedExam && (
        <ExamStats
          exam={selectedExam}
          subs={submissionsMap[selectedExam.id] || []}
          onClose={() => setSelectedExam(null)}
          onExport={(freshSubs) => {
            if (!guardTeacherVip(`Xuất Excel kết quả đề thi thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`)) return;
            exportExamCsv(selectedExam, freshSubs || submissionsMap[selectedExam.id] || []);
          }}
        />
      )}

      {atRiskModalOpen && (
        <Modal
          title={`Học sinh cần hỗ trợ (${atRiskStudents.length})`}
          size="md"
          onClose={() => setAtRiskModalOpen(false)}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {atRiskStudents.length === 0 ? (
              <p style={{ margin: 0, fontSize: '15px', color: 'var(--t-ink-muted)' }}>
                Không có học sinh nào dưới 5.0 điểm.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
                {atRiskStudents.map((st, idx) => (
                  <div
                    key={st.studentId || st.studentName || idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--t-border)',
                      background: 'var(--t-surface-2)',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: '15px', color: 'var(--t-ink)' }}>
                        {st.studentName || 'Học sinh'}
                      </strong>
                      <span style={{ fontSize: '15px', color: 'var(--t-ink-muted)' }}>
                        Điểm dưới chuẩn (&lt; 5.0)
                      </span>
                    </div>
                    <strong style={{ fontSize: '18px', color: '#dc2626' }}>
                      {((st.pct ?? st.avgPct ?? 0) / 10).toFixed(1)} / 10
                    </strong>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button
                type="button"
                className="vt-btn"
                onClick={() => {
                  setAtRiskModalOpen(false);
                  goSection('analytics');
                }}
              >
                Xem Thống kê
              </button>
              {atRiskStudents.length > 0 && (
                <button
                  type="button"
                  className="vt-btn primary"
                  onClick={() => {
                    setAtRiskModalOpen(false);
                    openNewExam({
                      classId: classes[0]?.id || '',
                      subject: primarySubject || '',
                      title: `Đề ôn tập củng cố (${atRiskStudents.length} HS < 5.0)`,
                      topics: (classInsights?.hardest || []).map((t) => t.topic).filter(Boolean).slice(0, 3),
                      count: 10,
                      gradeType: 'tx',
                      remedialStudents: atRiskStudents.map((s) => s.studentName),
                    });
                  }}
                >
                  Tạo đề ôn AI
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {shareClass && (
        <Modal title={`Chia sẻ lớp ${shareClass.name}`} size="sm" onClose={() => setShareClass(null)}>
          <div className="ap-qr-modal">
            <div className="ap-qr-img-box">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(classJoinUrl(shareClass.key))}&margin=1`}
                width={200}
                height={200}
                alt={`QR mã lớp ${shareClass.key}`}
              />
            </div>
            <div className="ap-qr-code-pill">{shareClass.key}</div>
            <p className="vt-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Học sinh quét mã QR hoặc nhập mã lớp để tham gia lớp học.
            </p>
            <div className="ap-class-tools" style={{ justifyContent: 'center', width: '100%' }}>
              <button type="button" className="vt-btn sm primary" onClick={() => copyText(shareClass.key, shareClass.id, 'Đã chép mã lớp')}>
                <IcoCopy size={13} /> Chép mã lớp
              </button>
              <button type="button" className="vt-btn sm" onClick={() => copyText(classJoinUrl(shareClass.key), `${shareClass.id}-url`, 'Đã chép liên kết')}>
                Chép link mời
              </button>
              <button type="button" className="vt-btn sm" onClick={() => handleRegenKey(shareClass)}>
                Đổi mã mới
              </button>
            </div>

            <ul className="ap-qr-steps">
              <li><b>1</b> Học sinh mở ELEC AI và vào mục <strong>Lớp học</strong></li>
              <li><b>2</b> Bấm <strong>Vào lớp</strong> và dán mã lớp <strong>{shareClass.key}</strong></li>
              <li><b>3</b> Đợi giáo viên duyệt hoặc bắt đầu làm bài thi trực tiếp</li>
            </ul>
          </div>
        </Modal>
      )}

      {/* ============ CONFIRM ============ */}
      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title}
        body={confirmState?.body}
        okLabel={confirmState?.okLabel}
        danger={confirmState?.danger}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const fn = confirmState?.onOk;
          setConfirmState(null);
          fn?.();
        }}
      />

      {/* ============ MODAL XEM TRƯỚC & MÔ PHỎNG A4 ============ */}
      {previewExam && (
        <ErrorBoundary>
          <Suspense fallback={null}>
            <ExamPreviewSimulator
              exam={normalizeExamForPreview(previewExam)}
              questions={normalizeExamForPreview(previewExam)?.questions || []}
              classes={allTeacherClasses}
              isTeacherVip={isTeacherVip}
              onRequestUpgrade={openTeacherUpgrade}
              onAssignShuffled={persistAssignedShuffledExam}
              onClose={() => setPreviewExam(null)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* ❗ MỚI: Studio Thiết lập & Mở Phòng Thi Trực Tuyến */}
      {openSessionStudio && (
        <OpenLiveSessionStudio
          exams={exams}
          classes={[...classes, ...(linkedClasses || []).filter((lc) => !classes.some((mc) => mc.id === lc.id))]}
          sessions={sessions}
          user={user}
          initialExam={openSessionStudio.initialExam}
          onClose={() => setOpenSessionStudio(null)}
          onCreated={({ session, autoEnterMonitor }) => {
            setSessions((prev) => [session, ...prev.filter((s) => s.id !== session.id)]);
            setOpenSessionStudio(null);
            say('Đã mở phòng thi trực tuyến!', 'success');
            goSection('sessions');
            if (autoEnterMonitor && session?.id) {
              setViewingSessionId(session.id);
            }
          }}
        />
      )}

      {/* ❗ MỚI: modal sửa đề (thông tin + câu hỏi + camera/chống gian lận) */}
      {editingExam && (
        <ExamEditModal
          exam={editingExam}
          classes={[...classes, ...(linkedClasses || []).filter((lc) => !classes.some((mc) => mc.id === lc.id))]}
          isTeacherVip={isTeacherVip}
          onRequestUpgrade={openTeacherUpgrade}
          onClose={() => setEditingExam(null)}
          onSaved={(updated) => {
            setExams((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
            say('Đã lưu thay đổi đề thi.');
          }}
        />
      )}

      {/* ============ BẢNG TÌM KIẾM & LỆNH NHANH TOÀN CỤC (CTRL + K) ============ */}
      {cmdOpen && (() => {
        const normVi = (str) => String(str || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/gi, 'd')
          .toLowerCase()
          .trim();
        const kq = normVi(cmdQuery);

        const quickActions = [
          { id: 'act-create-exam', group: 'Lệnh nhanh', title: 'Tạo đề mới cùng AI Studio', sub: 'Phím tắt N · Lập ma trận & sinh câu hỏi tự động', run: () => openNewExam() },
          { id: 'act-create-class', group: 'Lệnh nhanh', title: 'Tạo lớp học mới', sub: 'Tạo mã lớp để học sinh tham gia', run: () => { goSection('classes'); setClassSectionTab('my'); openCreateClassGuarded(); } },
          { id: 'act-shuffle', group: 'Lệnh nhanh', title: 'Mở Mô phỏng & Đảo mã đề (4 bước)', sub: 'Đảo 2–8 mã đề, xem song song & in A4', run: () => goSection('simulator') },
          { id: 'act-bank', group: 'Lệnh nhanh', title: 'Mở Ngân hàng câu hỏi 3 vùng', sub: 'Tìm kiếm toàn văn, phát hiện câu trùng & AI giải chi tiết', run: () => goSection('bank') },
          { id: 'act-paper', group: 'Lệnh nhanh', title: 'Chấm phiếu trắc nghiệm A4 bằng Camera/Ảnh', sub: 'Quét phiếu OMR & kiểm tra ô nghi ngờ', run: () => goSection('paper') },
          { id: 'act-export-csv', group: 'Lệnh nhanh', title: 'Xuất bảng điểm tổng hợp toàn bộ lớp (Excel .xlsx)', sub: `${subsInRange.length} bài nộp trong khoảng đang chọn`, run: () => exportAllCsv() },
          ...navItems.map((it) => ({
            id: `nav-${it.key}`,
            group: `Chuyển trang · ${it.group || 'Điều hướng'}`,
            title: it.label,
            sub: `Mở trang ${it.label}`,
            run: () => {
              if (it.onClick) it.onClick();
              else goSection(it.key);
            },
          })),
        ];

        const classItems = [
          ...classes.map((c) => ({ c, isLinked: false })),
          ...(linkedClasses || []).filter((lc) => !classes.some((mc) => mc.id === lc.id)).map((c) => ({ c, isLinked: true })),
        ].map(({ c, isLinked }) => ({
          id: `cls-${c.id}`,
          group: isLinked ? 'Lớp bộ môn' : 'Lớp học của tôi',
          title: `Lớp ${c.name}`,
          sub: `${isLinked ? 'Bộ môn · ' : ''}Mã lớp: ${c.key || '---'} · ${c.members?.length || 0} học sinh`,
          run: () => {
            goSection('classes');
            setClassSectionTab(isLinked ? 'linked' : 'my');
            setSelectedClass(c);
          },
        }));

        const examItems = exams.slice(0, 30).map((ex) => ({
          id: `ex-${ex.id}`,
          group: 'Đề thi',
          title: ex.title || 'Đề kiểm tra',
          sub: `${(ex.questions || []).length} câu · ${ex.duration || 45} phút · Lớp ${classById[ex.classId]?.name || '—'}`,
          run: () => {
            goSection('exams');
            setDetailExamModal(ex);
          },
        }));

        const studentItems = [
          ...classes.map((c) => ({ c, isLinked: false })),
          ...(linkedClasses || []).filter((lc) => !classes.some((mc) => mc.id === lc.id)).map((c) => ({ c, isLinked: true })),
        ].flatMap(({ c, isLinked }) =>
          (c.members || []).map((m) => ({
            id: `stu-${c.id}-${m.id}`,
            group: 'Học sinh',
            title: m.name || 'Học sinh',
            sub: `Lớp ${c.name}${isLinked ? ' (Bộ môn)' : ''}${m.email ? ` · ${m.email}` : ''}`,
            run: () => {
              goSection('classes');
              setClassSectionTab(isLinked ? 'linked' : 'my');
              setSelectedClass(c);
            },
          }))
        );

        const allEntries = [...quickActions, ...classItems, ...examItems, ...studentItems];
        const matched = kq
          ? allEntries.filter((item) => normVi(`${item.title} ${item.sub} ${item.group}`).includes(kq)).slice(0, 18)
          : [...quickActions.slice(0, 8), ...classItems.slice(0, 4), ...examItems.slice(0, 4)];

        const safeIdx = matched.length ? Math.min(cmdIndex, matched.length - 1) : 0;

        return (
          <div
            className="t-cmd-backdrop"
            onMouseDown={(e) => { if (e.target === e.currentTarget) setCmdOpen(false); }}
            role="presentation"
          >
            <div className="t-cmd-modal" role="dialog" aria-modal="true" aria-label="Tìm kiếm và lệnh nhanh">
              <div className="t-cmd-head">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => {
                    setCmdQuery(e.target.value);
                    setCmdIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setCmdIndex((i) => (matched.length ? (i + 1) % matched.length : 0));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setCmdIndex((i) => (matched.length ? (i - 1 + matched.length) % matched.length : 0));
                    } else if (e.key === 'Enter' && matched[safeIdx]) {
                      e.preventDefault();
                      setCmdOpen(false);
                      matched[safeIdx].run();
                    }
                  }}
                  placeholder="Gõ tên lớp, đề thi, tên học sinh hoặc lệnh nhanh (không cần dấu)..."
                />
                <button
                  type="button"
                  className="vt-btn sm"
                  onClick={() => setCmdOpen(false)}
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.88rem' }}
                >
                  Esc
                </button>
              </div>

              <div className="t-cmd-body">
                {matched.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--t-ink-muted)', fontSize: '0.86rem' }}>
                    Không tìm thấy kết quả nào khớp với “{cmdQuery}”.
                  </div>
                ) : (
                  matched.map((item, idx) => {
                    const prevGroup = idx > 0 ? matched[idx - 1].group : null;
                    return (
                      <div key={item.id}>
                        {item.group !== prevGroup && (
                          <div className="t-cmd-group-title">{item.group}</div>
                        )}
                        <button
                          type="button"
                          className={`t-cmd-item ${idx === safeIdx ? 'selected' : ''}`}
                          onMouseEnter={() => setCmdIndex(idx)}
                          onClick={() => {
                            setCmdOpen(false);
                            item.run();
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--t-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.title}
                            </div>
                            <div style={{ fontSize: '0.88rem', color: 'var(--t-ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.sub}
                            </div>
                          </div>
                          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--t-accent)', flexShrink: 0 }}>
                            Mở ↵
                          </span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="t-cmd-foot">
                <span>↑↓ để di chuyển · Enter để chọn · Esc để đóng</span>
                <span>{classes.length + linkedClasses.length} lớp · {exams.length} đề thi</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================
          BỘ CÔNG CỤ DẠY HỌC TRÊN LỚP (CLASSROOM TOOLKIT)
          ============================================================ */}
      {toolkitOpen && (
        <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang mở công cụ lớp học...</p></div>}>
          <ClassroomToolkitModal
            classes={linkedClasses.length ? [...classes, ...linkedClasses.filter((lc) => !classes.some((mc) => mc.id === lc.id))] : classes}
            initialClassId={selectedClass?.id || classes[0]?.id || linkedClasses[0]?.id || ''}
            onClose={() => setToolkitOpen(false)}
          />
        </Suspense>
      )}

      {/* ============================================================
          MODAL NHẬP ĐỀ THI TỪ FILE WORD / PDF (EXAM IMPORTER V4.0)
          ============================================================ */}
      {importerModalOpen && (
        <Suspense fallback={<div className="vt-loading"><div className="page-loader-spinner" /><p>Đang tải trình nhập đề...</p></div>}>
          <ExamImporter
            open={importerModalOpen}
            isModal={true}
            allowSoftExam={true}
            isTeacherVip={isTeacherVip}
            onRequestUpgrade={openTeacherUpgrade}
            classInfo={selectedClass || classes[0] || linkedClasses[0] || null}
            classes={linkedClasses.length ? [...classes, ...linkedClasses] : classes}
            defaultSubject={primarySubject || classes[0]?.subject || 'Toán học'}
            defaultGrade={classes[0]?.grade || linkedClasses[0]?.grade || '12'}
            onClose={() => setImporterModalOpen(false)}
            onSendToMixer={(data) => {
              setImporterModalOpen(false);
              setSimulatorInitialExam(data);
              goSection('simulator');
            }}
            onCreateSoftExam={async (examData) => {
              if (!isTeacherVip && exams.length >= FREE_TEACHER_LIMITS.maxExams) {
                openTeacherUpgrade(
                  `Tài khoản miễn phí tối đa ${FREE_TEACHER_LIMITS.maxExams} đề thi. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để tạo không giới hạn đề thi!`
                );
                return;
              }
              try {
                const targetClassId = examData.classId !== undefined
                  ? examData.classId
                  : (classes[0]?.id || linkedClasses[0]?.id || '');
                const isDraft = Boolean(examData.isDraft || !targetClassId);
                const created = await createExam({
                  teacherId: user.uid,
                  teacherName: user.displayName || user.email,
                  classId: isDraft ? '' : targetClassId,
                  isDraft,
                  title: examData.title || 'Đề nhập từ file Word',
                  duration: Number(examData.duration) || 45,
                  questions: examData.questions || [],
                  subject: examData.subject || primarySubject || 'Toán học',
                  grade: examData.grade || '12',
                  shuffle: examData.shuffle ?? true,
                  showAnswerAfter: examData.showAnswerAfter ?? true,
                  source: 'word-importer',
                });
                const targetCls = handleExamPersisted(created, { navigateToExams: true });
                setImporterModalOpen(false);
                say(
                  targetCls
                    ? `Đã lưu đề “${created.title}” vào lớp ${targetCls.name} thành công!`
                    : `Đã lưu bản nháp “${created.title}” vào Kho đề!`,
                  'success'
                );
              } catch (e) {
                say(e.message || 'Lỗi lưu đề', 'error');
                throw e;
              }
            }}
          />
        </Suspense>
      )}

      {/* ============================================================
          TRÌNH SOẠN THẢO WORD OFFICE 365 (CASUAL DOCS V1.4.2)
          ============================================================ */}
      {wordEditorOpen && isTeacherVip && (
        <Suspense fallback={null}>
          <WordDocxEditor
            open={wordEditorOpen}
            onClose={() => setWordEditorOpen(false)}
            initialExam={wordEditorExam || null}
            initialClassId={selectedClass?.id || classes[0]?.id || linkedClasses[0]?.id || ''}
            classes={linkedClasses.length ? [...classes, ...linkedClasses] : classes}
            onSaveToClass={async (newExam) => {
              try {
                const targetClassId = newExam?.classId !== undefined
                  ? newExam.classId
                  : (classes[0]?.id || linkedClasses[0]?.id || '');
                const isDraft = Boolean(newExam?.isDraft || !targetClassId);
                const created = await createExam({
                  teacherId: user.uid,
                  teacherName: user.displayName || user.email,
                  classId: isDraft ? '' : targetClassId,
                  isDraft,
                  title: newExam.title || 'Đề soạn từ Word Office 365',
                  questions: newExam.questions || [],
                  duration: Number(newExam.duration || newExam.timeLimitMinutes) || 45,
                  allowRetry: Boolean(newExam.allowRetake ?? newExam.allowRetry),
                  showAnswerAfter: newExam.showAnswerAfter ?? true,
                  shuffle: Boolean(newExam.shuffleVariants ?? newExam.shuffle ?? true),
                  proctor: newExam.antiCheat === false
                    ? { ...defaultProctor(), fullscreenLock: false, strictMode: false, blockCopyPaste: false, tabSwitchLimit: 0 }
                    : defaultProctor(),
                  subject: newExam.subject || primarySubject || 'Toán học',
                  grade: newExam.grade || '12',
                  gradeType: newExam.gradeType || '',
                  source: 'word-editor-365',
                });
                const targetCls = handleExamPersisted(created, { navigateToExams: true });
                say(
                  targetCls
                    ? `Đã lưu đề “${created.title}” vào lớp ${targetCls.name} thành công!`
                    : `Đã lưu bản nháp “${created.title}” vào Kho đề!`,
                  'success'
                );
                setWordEditorOpen(false);
              } catch (err) {
                say(err.message || 'Lỗi khi lưu đề thi', 'error');
                throw err;
              }
            }}
            onSay={(msg, type) => say(msg, type === 'error' ? 'error' : 'success')}
          />
        </Suspense>
      )}

      {/* ============================================================
          AI CHATBOT ĐỒNG HÀNH LUÔN HIỆN DIỆN (SÁT THỰC TẾ WEB)
          ============================================================ */}
      <TeacherFloatingChat
        user={user}
        classes={linkedClasses.length ? [...classes, ...linkedClasses] : classes}
        exams={exams}
        submissionsMap={submissionsMap}
        liveSessions={liveSessions}
        teacherSubject={primarySubject}
        activeSection={section}
        activeSubTab={subTab}
        selectedClass={selectedClass}
        selectedExam={detailExamModal || selectedExam}
        viewingSessionId={viewingSessionId}
        wordEditorOpen={wordEditorOpen}
        wordEditorExam={wordEditorExam}
        onOpenSimulator={(simExam) => {
          if (simExam) {
            setSimulatorInitialExam(simExam);
          }
          goSection('simulator');
        }}
        onCreateExam={async (newExam) => {
          try {
            const targetClassId = newExam?.classId !== undefined
              ? newExam.classId
              : (classes[0]?.id || linkedClasses[0]?.id || '');
            const isDraft = Boolean(newExam?.isDraft || !targetClassId);
            const created = await createExam({
              teacherId: user.uid,
              teacherName: user.displayName || user.email,
              classId: isDraft ? '' : targetClassId,
              isDraft,
              title: newExam?.title || 'Đề thi từ AI Trợ lý',
              description: newExam?.description || '',
              duration: Number(newExam?.duration) || 45,
              questions: newExam?.questions || [],
              subject: newExam?.subject || primarySubject || 'Toán học',
              grade: newExam?.grade || '12',
              gradeType: newExam?.gradeType || '',
              shuffle: newExam?.shuffle ?? true,
              showAnswerAfter: newExam?.showAnswerAfter ?? true,
              allowRetry: newExam?.allowRetry ?? false,
              proctor: newExam?.proctor,
              source: 'ai-assistant',
            });
            const targetCls = handleExamPersisted(created, { navigateToExams: true });
            say(
              targetCls
                ? `Đã lưu đề “${created.title}” vào lớp ${targetCls.name}!`
                : `Đã lưu bản nháp “${created.title}” vào Kho đề!`,
              'success'
            );
          } catch (e) {
            say(e.message || 'Lỗi khi lưu đề', 'error');
            throw e;
          }
        }}
        onOpenImporter={() => {
          if (!isTeacherVip && getWordImportTrialRemaining(user?.uid, false) <= 0) {
            guardTeacherVip(`Bạn đã dùng hết ${FREE_TEACHER_LIMITS.maxWordImports}/${FREE_TEACHER_LIMITS.maxWordImports} lượt dùng thử nhập file Word. Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm) để nhập không giới hạn.`);
            return;
          }
          setImporterModalOpen(true);
        }}
        onCreateClass={async ({ name, subject, grade, schoolYear }) => {
          if (!isTeacherVip && classes.length >= FREE_TEACHER_LIMITS.maxClasses) {
            guardTeacherVip(`Tài khoản Giáo viên Free tạo tối đa ${FREE_TEACHER_LIMITS.maxClasses} lớp học.`);
            return null;
          }
          try {
            const resolvedSubject = normalizeSubjectOption(
              subject || primarySubject || newClassSubject || HOMEROOM_MULTI_SUBJECT,
              HOMEROOM_MULTI_SUBJECT
            );
            const createdCls = await createClass({
              name: (name || 'Lớp mới').trim(),
              subject: resolvedSubject,
              grade: String(grade || newClassGrade || '12'),
              schoolYear: schoolYear || getDefaultSchoolYear(),
              teacherId: user.uid,
              teacherName: user.displayName || user.email,
              requireApproval: true,
              maxStudents: isTeacherVip ? null : FREE_TEACHER_LIMITS.maxStudentsPerClass,
            });
            if (createdCls?.id) {
              setClasses((prev) => [createdCls, ...prev.filter((c) => c.id !== createdCls.id)]);
              say(
                createdCls._localOnly
                  ? `Đã lưu tạm lớp ${createdCls.name} trên máy (chưa đồng bộ đám mây).`
                  : `Đã tạo thành công lớp ${createdCls.name}!`,
                createdCls._localOnly ? 'warning' : 'success'
              );
              refresh().catch(() => {});
            }
            return createdCls;
          } catch (e) {
            say('Lỗi tạo lớp: ' + (e.message || e), 'error');
            return null;
          }
        }}
        onNavigate={(sec) => goSection(sec)}
        onSay={say}
        isTeacherVip={isTeacherVip}
        onRequestUpgrade={openTeacherUpgrade}
        isOpen={aiChatOpen}
        onToggleOpen={(next) => setAiChatOpen(Boolean(next))}
      />

      {vipModalOpen && (
        <Modal
          title={vipPaymentPkg ? 'Thanh toán Giáo viên VIP' : `Nâng cấp Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm)`}
          size="lg"
          onClose={() => { setVipModalOpen(false); setVipPaymentPkg(null); }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {vipModalReason && (
              <div
                role="status"
                style={{
                  padding: '0.7rem 0.95rem',
                  borderRadius: 12,
                  background: 'var(--t-accent-subtle, #F5F5F7)',
                  border: '1px solid var(--t-border, #E5E5EA)',
                  color: 'var(--t-accent, #0066CC)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                {vipModalReason}
              </div>
            )}
            {!vipPaymentPkg ? (
              <SubscriptionTiers
                lockedRole="teacher"
                isModal={false}
                isCurrentVip={isTeacherVip}
                onUpgrade={(pkg) => setVipPaymentPkg({ ...pkg, lockedRole: 'teacher' })}
                onOpenCreditTopUp={() => {
                  setVipModalOpen(false);
                  setVipPaymentPkg(null);
                  window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
                }}
              />
            ) : (
              <div>
                <button
                  type="button"
                  className="vt-btn sm"
                  style={{ marginBottom: '0.75rem' }}
                  onClick={() => setVipPaymentPkg(null)}
                >
                  ← Chọn lại thời hạn gói
                </button>
                <PaymentPanel
                  identCode={teacherIdentCode}
                  userId={user?.uid}
                  lockedRole="teacher"
                  customPackage={vipPaymentPkg}
                  onClose={() => setVipPaymentPkg(null)}
                  onCheckStatus={async () => {
                    try {
                      const status = await getProStatus(user?.uid, user?.email);
                      if (status?.isPro && status?.isTeacherPro !== false) {
                        await pro.refresh?.();
                        await refreshTier?.();
                        setVipModalOpen(false);
                        setVipPaymentPkg(null);
                        say('Kích hoạt Giáo viên VIP thành công!', 'success');
                        return { isPro: true, isVip: true, ok: true };
                      }
                    } catch { /* ignore */ }
                    return { isPro: false };
                  }}
                  onPaymentSuccess={async (completedPkg) => {
                    const targetUid = user?.uid;
                    if (completedPkg?.isFree && targetUid) {
                      const months = Number(completedPkg?.months) || 1;
                      const days = months * 30;
                      const expiryDate = new Date(Date.now() + days * 86400000).toISOString();
                      const expiryMs = new Date(expiryDate).getTime();
                      const pkgLabel = completedPkg?.label || 'ELEC AI Giáo Viên VIP';
                      try { setUserRole(targetUid, 'teacher'); } catch {}
                      try {
                        await setUserTier(targetUid, 'pro');
                      } catch {}
                      try {
                        await adminGrantProDirect({
                          userId: targetUid,
                          durationDays: days,
                          note: `${pkgLabel} (${completedPkg.discountCode || 'FREE'})`,
                        });
                      } catch (err) {
                        console.warn('adminGrantProDirect error:', err);
                      }
                      try {
                        localStorage.setItem('cs-vip-status', JSON.stringify({
                          uid: targetUid,
                          vip: true,
                          pro: true,
                          isPro: true,
                          isTeacherPro: true,
                          tier: 'pro',
                          plan: 'PRO',
                          expiry: expiryMs,
                          daysLeft: days,
                          source: 'payment',
                        }));
                        const prevRaw = localStorage.getItem(`cs-user-subscription:${targetUid}`);
                        const prevSub = prevRaw ? JSON.parse(prevRaw) : {};
                        localStorage.setItem(`cs-user-subscription:${targetUid}`, JSON.stringify({
                          ...prevSub,
                          uid: targetUid,
                          planName: 'PRO',
                          planDesc: 'Quản lý không giới hạn lớp học & Đề thi AI',
                          durationLabel: `${months} tháng`,
                          examAccessLabel: 'Toàn bộ đề FREE, PRO, VIP',
                          hearts: 99,
                          maxHearts: 99,
                          expiry: expiryDate,
                        }));
                      } catch { /* ignore */ }
                      window.dispatchEvent(new CustomEvent('cs-vip-update'));
                      window.dispatchEvent(new CustomEvent('cs-tier-update'));
                    }
                    await pro.refresh?.();
                    setVipModalOpen(false);
                    setVipPaymentPkg(null);
                    say('Kích hoạt Giáo viên VIP thành công!', 'success');
                    return { isPro: true, isVip: true, ok: true };
                  }}
                />
              </div>
            )}
          </div>
        </Modal>
      )}

      {activeTutorialVideo && (
        <YouTubeVideoModal
          video={activeTutorialVideo}
          onClose={() => setActiveTutorialVideo(null)}
        />
      )}
    </DashFrame>
  );
}

/* ============================================================
   THỐNG KÊ ĐỀ + XEM BÀI LÀM CHI TIẾT TỪNG HỌC SINH
   ============================================================ */
function ExamStats({ exam: rawExam, subs: initialSubs = [], onExport, onClose }) {
  const [exam, setExam] = useState(rawExam);
  const [subs, setSubs] = useState(initialSubs || []);
  const [loading, setLoading] = useState(!initialSubs || initialSubs.length === 0);
  const [statsTab, setStatsTab] = useState('overview'); // 'overview' | 'ranking' | 'questions' | 'flagged'
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState('all'); // 'all' | 'high' | 'mid' | 'low' | 'flagged'
  const [studentSort, setStudentSort] = useState('score_desc'); // 'score_desc' | 'score_asc' | 'viol_desc'
  const [qSortMode, setQSortMode] = useState('hardest'); // 'hardest' | 'order'
  const [inspectSub, setInspectSub] = useState(null);
  const [essayDraftScores, setEssayDraftScores] = useState({});
  const [essayNote, setEssayNote] = useState('');
  const [savingEssay, setSavingEssay] = useState(false);
  const [essayMsg, setEssayMsg] = useState('');

  useEffect(() => {
    let alive = true;
    setExam(rawExam);
    if (rawExam?.id && rawExam?.secureAnswerKey) {
      hydrateExamAnswerKey(rawExam)
        .then((hydrated) => { if (alive && hydrated) setExam(hydrated); })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [rawExam]);

  useEffect(() => {
    if (!inspectSub) {
      setEssayDraftScores({});
      setEssayNote('');
      setEssayMsg('');
      return;
    }
    const nextDraft = {};
    (exam?.questions || []).forEach((q, idx) => {
      if ((q?.type || 'single_choice') !== 'essay') return;
      const d = inspectSub.detail?.[idx];
      if (d && (d.manualGraded || (!d.needsManualGrading && typeof d.earned === 'number'))) {
        nextDraft[idx] = String(d.earned ?? 0);
      }
    });
    setEssayDraftScores(nextDraft);
    setEssayNote(inspectSub.teacherComment ?? inspectSub.teacherNote ?? '');
    setEssayMsg('');
  }, [inspectSub?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!exam?.id) return;
    setLoading(true);
    const unsub = listenSubmissions(exam.id, (fresh) => {
      setSubs(fresh || []);
      setLoading(false);
    });
    return () => unsub?.();
  }, [exam?.id]);

  const reloadSubmissions = async () => {
    if (!exam?.id) return;
    setLoading(true);
    try {
      const fresh = await getSubmissionsByExam(exam.id);
      setSubs(fresh || []);
    } catch (e) {
      console.warn('[ExamStats] Lỗi tải bài nộp:', e);
    } finally {
      setLoading(false);
    }
  };

  const pcts = useMemo(() => subs.map(pctOf), [subs]);
  const avg = subs.length ? Math.round(avgOf(pcts)) : 0;
  const maxPct = subs.length ? Math.round(Math.max(...pcts)) : 0;
  const minPct = subs.length ? Math.round(Math.min(...pcts)) : 0;
  const passCount = useMemo(() => pcts.filter((p) => p >= 50).length, [pcts]);
  const passRate = subs.length ? Math.round((passCount / subs.length) * 100) : 0;

  const bins = useMemo(() => {
    const b = [0, 0, 0, 0, 0];
    pcts.forEach((p) => { b[Math.min(4, Math.floor(p / 20))] += 1; });
    return b;
  }, [pcts]);
  const maxBin = Math.max(...bins, 1);

  const perQ = useMemo(() => (exam?.questions || []).map((qq, i) => {
    const qType = qq.type || 'single_choice';
    const rated = subs.filter((s) => {
      const d = s.detail?.[i];
      if (!d) return false;
      if (qType === 'essay') return Boolean(d.manualGraded || d.isCorrect || Number(d.earned) > 0);
      return true;
    });
    const labelText = qq.q || (qq.passage ? qq.passage.slice(0, 120) : `Câu ${i + 1}`);
    if (!rated.length) return { i, text: labelText, type: qType, rate: null, ratedCount: 0 };
    const maxPts = Number(qq.points) > 0 ? Number(qq.points) : 1;
    let totalRatio = 0;
    rated.forEach((s) => {
      const d = s.detail[i] || {};
      if (qType === 'true_false' || qType === 'essay') {
        const earned = typeof d.earned === 'number' ? d.earned : (d.isCorrect ? maxPts : 0);
        totalRatio += Math.min(1, Math.max(0, earned / maxPts));
      } else {
        totalRatio += d.isCorrect ? 1 : 0;
      }
    });
    return { i, text: labelText, type: qType, rate: Math.round((totalRatio / rated.length) * 100), ratedCount: rated.length };
  }).filter((x) => x.rate != null), [exam?.questions, subs]);

  const hardest = useMemo(() => [...perQ].sort((a, b) => a.rate - b.rate).slice(0, 6), [perQ]);
  const sortedPerQ = useMemo(
    () => (qSortMode === 'hardest' ? [...perQ].sort((a, b) => a.rate - b.rate) : perQ),
    [perQ, qSortMode],
  );

  const flagged = useMemo(
    () => subs.filter((s) => (s.violationCount || 0) > 0 || s.autoSubmitted),
    [subs],
  );

  const filteredSubs = useMemo(() => {
    const kw = studentSearch.trim().toLowerCase();
    const list = subs.filter((s) => {
      const p = pctOf(s);
      if (studentFilter === 'high' && p < 80) return false;
      if (studentFilter === 'mid' && (p < 50 || p >= 80)) return false;
      if (studentFilter === 'low' && p >= 50) return false;
      if (studentFilter === 'flagged' && !((s.violationCount || 0) > 0 || s.autoSubmitted)) return false;
      if (kw && !String(s.studentName || '').toLowerCase().includes(kw)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (studentSort === 'score_asc') return (a.score || 0) - (b.score || 0);
      if (studentSort === 'viol_desc') return (b.violationCount || 0) - (a.violationCount || 0) || (b.score || 0) - (a.score || 0);
      return (b.score || 0) - (a.score || 0);
    });
  }, [subs, studentSearch, studentFilter, studentSort]);

  const cardStyle = {
    background: 'var(--t-surface-0)',
    border: '1px solid var(--t-border)',
    borderRadius: 22,
    padding: '22px 24px',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.035), 0 10px 26px -14px rgba(15, 23, 42, 0.06)',
  };

  const inspectIdx = inspectSub ? filteredSubs.findIndex((s) => s.id === inspectSub.id) : -1;

  const renderInspectBody = () => {
    const questions = exam.questions || [];
    const detail = inspectSub.detail || [];
    const hasEssayQ = questions.some((q) => (q?.type || 'single_choice') === 'essay');
    const handleSaveEssayGrades = async () => {
      if (savingEssay) return;
      const numericScores = {};
      for (const [k, v] of Object.entries(essayDraftScores)) {
        const idx = Number(k);
        if (v === '' || v == null) continue;
        const n = Number(String(v).replace(',', '.'));
        if (!Number.isFinite(n) || n < 0) continue;
        numericScores[idx] = n;
      }
      setSavingEssay(true);
      setEssayMsg('');
      try {
        const updated = await gradeSubmissionEssays({
          submission: inspectSub,
          exam,
          essayScores: numericScores,
          teacherNote: essayNote,
        });
        setInspectSub((prev) => (prev ? { ...prev, ...updated } : prev));
        setSubs((prev) => prev.map((s) => (s.id === inspectSub.id ? { ...s, ...updated } : s)));
        setEssayMsg('Đã lưu điểm tự luận thành công.');
      } catch (e) {
        setEssayMsg(e?.message || 'Lỗi lưu điểm tự luận.');
      } finally {
        setSavingEssay(false);
      }
    };

    return (
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'grid', gap: 18 }}>
        <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <MemoAvatar name={inspectSub.studentName} size={48} />
            <div>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--t-ink)' }}>
                Bài làm của {inspectSub.studentName}
              </h3>
              <div style={{ fontSize: 14.5, color: 'var(--t-ink-muted)', marginTop: 3, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span>Điểm: <b style={{ color: 'var(--t-ink)' }}>{inspectSub.score}/{inspectSub.totalPoints}</b> ({Math.round(pctOf(inspectSub))}%)</span>
                <span>· Đúng <b>{inspectSub.correctCount}/{inspectSub.totalQuestions}</b> câu</span>
                <span>· <b style={{ color: (inspectSub.violationCount || 0) > 0 ? 'var(--t-status-err)' : 'var(--t-ink)' }}>{inspectSub.violationCount || 0} vi phạm</b></span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {inspectIdx > 0 && (
              <button type="button" className="vt-btn sm" style={{ minHeight: 38, borderRadius: 999 }} onClick={() => setInspectSub(filteredSubs[inspectIdx - 1])}>
                ← HS trước
              </button>
            )}
            {inspectIdx >= 0 && inspectIdx < filteredSubs.length - 1 && (
              <button type="button" className="vt-btn sm" style={{ minHeight: 38, borderRadius: 999 }} onClick={() => setInspectSub(filteredSubs[inspectIdx + 1])}>
                HS tiếp theo →
              </button>
            )}
            <button type="button" className="vt-btn sm primary" style={{ minHeight: 38, borderRadius: 999 }} onClick={() => setInspectSub(null)}>
              Quay lại danh sách
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {questions.map((q, idx) => {
            const d = detail[idx] || {};
            const isOk = !!d.isCorrect;
            const type = q.type || 'single_choice';
            const isPendingEssay = type === 'essay' && !d.manualGraded && !isOk;
            return (
              <div
                key={idx}
                style={{
                  ...cardStyle,
                  padding: '18px 22px',
                  border: `1.5px solid ${isPendingEssay ? 'rgba(217,119,6,0.4)' : isOk ? 'rgba(21,128,61,0.35)' : 'rgba(220,38,38,0.35)'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--t-ink)' }}>
                    Câu {idx + 1} · <span style={{ fontWeight: 600, color: 'var(--t-ink-muted)' }}>{type === 'true_false' ? 'Đúng/Sai 4 ý' : type === 'short_answer' ? 'Trả lời ngắn' : type === 'essay' ? 'Tự luận' : 'Trắc nghiệm'}</span>
                  </span>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: 999,
                    fontSize: 13.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: isPendingEssay ? 'var(--t-status-warn-subtle)' : isOk ? 'var(--t-status-ok-subtle)' : 'var(--t-status-err-subtle)',
                    color: isPendingEssay ? 'var(--t-status-warn)' : isOk ? 'var(--t-status-ok)' : 'var(--t-status-err)',
                  }}>
                    {isOk ? <IcoCheckSvg size={14} /> : isPendingEssay ? null : <IcoCrossSvg size={14} />}
                    <span>
                      {isPendingEssay ? 'Chờ chấm tay' : isOk ? 'Chính xác' : 'Sai / Chưa trọn vẹn'} ({d.earned ?? (isOk ? (q.points || 1) : 0)}/{q.points || 1} đ)
                    </span>
                  </span>
                </div>

                {(q.instruction || q.passage) && (
                  <div style={{ margin: '0 0 10px', padding: '12px 14px', borderRadius: 12, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)', fontSize: 15, whiteSpace: 'pre-wrap' }}>
                    {q.instruction && <div style={{ fontStyle: 'italic', marginBottom: q.passage ? 6 : 0, color: 'var(--t-ink-muted)' }}>{q.instruction}</div>}
                    {q.passage}
                  </div>
                )}

                <p style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 650, lineHeight: 1.55, color: 'var(--t-ink)' }}>{q.q}</p>

                {type === 'essay' && (
                  <div style={{ display: 'grid', gap: 10, fontSize: 15 }}>
                    <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)', whiteSpace: 'pre-wrap' }}>
                      <b>HS trả lời:</b> {String(d.picked || '').trim() || 'Bỏ trống'}
                    </div>
                    {q.answer && (
                      <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--t-status-ok-subtle)', color: 'var(--t-status-ok)', whiteSpace: 'pre-wrap' }}>
                        <b>Gợi ý chấm:</b> {q.answer}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <label htmlFor={`essay-score-${idx}`} style={{ fontWeight: 700, color: 'var(--t-ink)' }}>Chấm điểm câu {idx + 1}:</label>
                      <input
                        id={`essay-score-${idx}`}
                        type="number"
                        min={0}
                        max={Number(q.points) > 0 ? Number(q.points) : 10}
                        step={0.25}
                        value={essayDraftScores[idx] ?? ''}
                        placeholder={String(d.earned ?? 0)}
                        onChange={(e) => setEssayDraftScores((prev) => ({ ...prev, [idx]: e.target.value }))}
                        style={{ width: 92, padding: '6px 10px', borderRadius: 10, border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)', color: 'var(--t-ink)', fontWeight: 700 }}
                      />
                      <span>/ {q.points || 1} đ</span>
                    </div>
                  </div>
                )}

                {type === 'single_choice' && (
                  <div style={{ fontSize: 15, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                    <span>HS chọn: <b style={{ color: isOk ? 'var(--t-status-ok)' : 'var(--t-status-err)' }}>{d.picked != null && d.picked >= 0 ? `${String.fromCharCode(65 + Number(d.picked))}. ${q.options?.[d.picked] || ''}` : 'Bỏ trống'}</b></span>
                    <span>Đáp án đúng: <b style={{ color: 'var(--t-status-ok)' }}>{typeof q.correct === 'number' && q.correct >= 0 ? `${String.fromCharCode(65 + q.correct)}. ${q.options?.[q.correct] || ''}` : '—'}</b></span>
                  </div>
                )}

                {type === 'short_answer' && (
                  <div style={{ fontSize: 15, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                    <span>HS điền: <b style={{ color: isOk ? 'var(--t-status-ok)' : 'var(--t-status-err)' }}>{d.answerText || d.picked || 'Bỏ trống'}</b></span>
                    <span>Đáp án chuẩn: <b style={{ color: 'var(--t-status-ok)' }}>{q.answer}</b></span>
                  </div>
                )}

                {type === 'true_false' && Array.isArray(q.statements) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, fontSize: 14.5 }}>
                    {q.statements.map((st, si) => {
                      const pickedVal = d.picked?.[st.key] ?? d.picked?.[si];
                      const expectedVal = st.answer !== undefined ? st.answer : st.correct;
                      const match = pickedVal === expectedVal;
                      return (
                        <div key={st.key || si} style={{ padding: '10px 12px', borderRadius: 12, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)' }}>
                          <b>{st.key || String.fromCharCode(97 + si)})</b> {st.text}{' '}
                          <span style={{ color: match ? 'var(--t-status-ok)' : 'var(--t-status-err)', fontWeight: 700, display: 'inline-block', marginLeft: 4 }}>
                            [HS: {pickedVal === true ? 'Đ' : pickedVal === false ? 'S' : '—'} · Chuẩn: {expectedVal ? 'Đ' : 'S'}]
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {hasEssayQ && (
          <div style={{ ...cardStyle, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', position: 'sticky', bottom: 0 }}>
            <input
              type="text"
              value={essayNote}
              onChange={(e) => setEssayNote(e.target.value)}
              placeholder="Nhận xét bài làm tự luận (tùy chọn)..."
              style={{ flex: '1 1 260px', minHeight: 42, padding: '8px 14px', borderRadius: 12, border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)', color: 'var(--t-ink)', fontSize: 15 }}
            />
            <button type="button" className="vt-btn primary" style={{ minHeight: 42, borderRadius: 999 }} onClick={handleSaveEssayGrades} disabled={savingEssay}>
              {savingEssay ? 'Đang lưu...' : 'Lưu điểm tự luận'}
            </button>
            {essayMsg && <span style={{ color: essayMsg.includes('Lỗi') ? 'var(--t-status-err)' : 'var(--t-status-ok)', fontWeight: 700, fontSize: 14 }}>{essayMsg}</span>}
          </div>
        )}
      </div>
    );
  };

  const TABS = [
    { id: 'overview', label: 'Tổng quan & Phổ điểm' },
    { id: 'ranking', label: `Bảng điểm (${subs.length})` },
    { id: 'questions', label: `Phân tích câu (${perQ.length})` },
    { id: 'flagged', label: `Cần xem lại (${flagged.length})` },
  ];

  return (
    <div
      className="t-shell"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99995,
        background: 'var(--t-bg)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--t-font-sans, inherit)',
      }}
    >
      {/* Header Studio cố định */}
      <header style={{
        background: 'var(--t-surface-0)',
        borderBottom: '1px solid var(--t-border)',
        padding: '12px clamp(16px, 3vw, 32px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 280px' }}>
          <button
            type="button"
            onClick={() => (inspectSub ? setInspectSub(null) : onClose?.())}
            title={inspectSub ? 'Quay lại thống kê' : 'Đóng trang thống kê'}
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              border: '1px solid var(--t-border-strong)',
              background: 'var(--t-surface-0)',
              color: 'var(--t-ink)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{
              margin: 0,
              fontSize: 'clamp(1.1rem, 1.6vw, 1.38rem)',
              fontWeight: 800,
              color: 'var(--t-ink)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              Thống kê: {exam?.title}
            </h2>
            <div style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', marginTop: 2 }}>
              <b>{subs.length}</b> bài nộp · <b>{(exam?.questions || []).length}</b> câu · <b>{exam?.duration || 0}</b> phút
            </div>
          </div>
        </div>

        {!inspectSub && subs.length > 0 && (
          <nav style={{
            display: 'inline-flex',
            gap: 4,
            padding: 4,
            borderRadius: 14,
            background: 'var(--t-surface-2)',
            border: '1px solid var(--t-border)',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            maxWidth: '100%',
            WebkitOverflowScrolling: 'touch',
          }}>
            {TABS.map((t) => {
              const active = statsTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatsTab(t.id)}
                  style={{
                    minHeight: 36,
                    padding: '6px 14px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 13.5,
                    fontWeight: active ? 750 : 600,
                    whiteSpace: 'nowrap',
                    flex: '0 0 auto',
                    background: active ? '#2563eb' : 'transparent',
                    color: active ? '#ffffff' : 'var(--t-ink-muted)',
                    boxShadow: active ? '0 4px 12px rgba(37, 99, 235, 0.28)' : 'none',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="vt-btn sm"
            style={{ minHeight: 40, padding: '0 14px', borderRadius: 999, fontSize: 14 }}
            onClick={reloadSubmissions}
          >
            <IcoRefresh size={15} /> Tải lại
          </button>
          {subs.length > 0 && (
            <button
              type="button"
              className="vt-btn primary"
              style={{ minHeight: 40, padding: '0 18px', borderRadius: 999, fontSize: 14.5, fontWeight: 700 }}
              onClick={() => onExport?.(subs)}
            >
              <IcoDownload size={16} /> Xuất Excel (.xlsx)
            </button>
          )}
        </div>
      </header>

      {/* Body toàn màn hình */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px clamp(16px, 3.5vw, 44px) 48px' }}>
        {loading && subs.length === 0 ? (
          <div style={{ ...cardStyle, maxWidth: 560, margin: '48px auto', textAlign: 'center', padding: 40 }}>
            <p style={{ margin: 0, fontSize: 16, color: 'var(--t-ink-muted)' }}>Đang tải danh sách bài nộp...</p>
          </div>
        ) : subs.length === 0 ? (
          <div style={{ ...cardStyle, maxWidth: 560, margin: '48px auto', textAlign: 'center', padding: 40 }}>
            <p style={{ margin: '0 0 16px', fontSize: 16, color: 'var(--t-ink-muted)' }}>Chưa có bài nộp nào cho đề thi này.</p>
            <button type="button" className="vt-btn primary" style={{ borderRadius: 999 }} onClick={reloadSubmissions}>
              <IcoRefresh size={15} /> Tải lại dữ liệu
            </button>
          </div>
        ) : inspectSub ? (
          renderInspectBody()
        ) : (
          <div style={{ maxWidth: 1380, margin: '0 auto', display: 'grid', gap: 18, minWidth: 0 }}>
            {/* 5 KPI Cards lớn */}
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(138px, 1fr))', minWidth: 0 }}>
              {[
                { label: 'Tổng bài nộp', val: subs.length, color: 'var(--t-ink)' },
                { label: 'Điểm trung bình', val: `${avg}%`, color: '#2563eb' },
                { label: 'Tỷ lệ đạt (≥ 50%)', val: `${passRate}%`, color: '#1d4ed8' },
                { label: 'Điểm cao nhất', val: `${maxPct}%`, color: '#2563eb' },
                { label: 'Điểm thấp nhất', val: `${minPct}%`, color: minPct < 50 ? 'var(--t-status-err)' : 'var(--t-ink)' },
              ].map((k) => (
                <div key={k.label} style={{ ...cardStyle, padding: '14px 16px', minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 650, color: 'var(--t-ink-muted)' }}>{k.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: k.color, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{k.val}</div>
                </div>
              ))}
            </div>

            {/* ===== TAB 1: TỔNG QUAN & PHỔ ĐIỂM ===== */}
            {statsTab === 'overview' && (
              <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', alignItems: 'start', minWidth: 0 }}>
                <section style={cardStyle}>
                  <h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Phổ điểm bài làm</h3>
                  <div className="vt-hist" style={{ minHeight: 220, gap: 16 }}>
                    {bins.map((n, i) => (
                      <div key={i} className="vt-hist-col">
                        <span className="vt-hist-n" style={{ fontSize: 15, fontWeight: 800 }}>{n}</span>
                        <i style={{ height: `${Math.max(8, (n / maxBin) * 100)}%`, borderRadius: 12 }} />
                        <small style={{ fontSize: 13.5, fontWeight: 600 }}>{i * 20}–{i === 4 ? 100 : i * 20 + 19}%</small>
                      </div>
                    ))}
                  </div>
                </section>

                <section style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Câu sai nhiều nhất</h3>
                    {perQ.length > 0 && (
                      <button type="button" onClick={() => setStatsTab('questions')} style={{ border: 'none', background: 'none', color: 'var(--t-accent)', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                        Xem cả {perQ.length} câu →
                      </button>
                    )}
                  </div>
                  {hardest.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--t-ink-muted)', fontSize: 15 }}>Chưa có dữ liệu từng câu hỏi.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: 12 }}>
                      {hardest.map((h) => (
                        <div key={h.i} style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)', display: 'grid', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                            <span style={{ padding: '3px 10px', borderRadius: 999, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', fontWeight: 800, fontSize: 13 }}>
                              Câu {h.i + 1}
                            </span>
                            <b style={{ fontSize: 14.5, color: h.rate < 50 ? 'var(--t-status-err)' : 'var(--t-ink)' }}>
                              {h.rate}% đúng
                            </b>
                          </div>
                          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--t-ink)', lineHeight: 1.45 }}>{h.text}</div>
                          <div style={{ height: 8, borderRadius: 999, background: 'var(--t-surface-3)', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${h.rate}%`, borderRadius: 999, background: h.rate < 40 ? '#ef4444' : h.rate < 70 ? '#f59e0b' : '#10b981' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ===== TAB 2: BẢNG ĐIỂM HỌC SINH ===== */}
            {statsTab === 'ranking' && (
              <section style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: '1 1 320px' }}>
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Tìm tên học sinh..."
                      style={{ flex: '1 1 200px', maxWidth: 320, minHeight: 42, padding: '8px 14px', borderRadius: 14, border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)', color: 'var(--t-ink)', fontSize: 15 }}
                    />
                    <select
                      value={studentFilter}
                      onChange={(e) => setStudentFilter(e.target.value)}
                      style={{ minHeight: 42, padding: '8px 14px', borderRadius: 14, border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)', color: 'var(--t-ink)', fontSize: 14.5, fontWeight: 600 }}
                    >
                      <option value="all">Tất cả ({subs.length})</option>
                      <option value="high">Giỏi (≥ 80%)</option>
                      <option value="mid">Đạt (50% – 79%)</option>
                      <option value="low">Cần kèm (&lt; 50%)</option>
                      <option value="flagged">Có vi phạm ({flagged.length})</option>
                    </select>
                    <select
                      value={studentSort}
                      onChange={(e) => setStudentSort(e.target.value)}
                      style={{ minHeight: 42, padding: '8px 14px', borderRadius: 14, border: '1px solid var(--t-border-strong)', background: 'var(--t-surface-0)', color: 'var(--t-ink)', fontSize: 14.5, fontWeight: 600 }}
                    >
                      <option value="score_desc">Điểm cao → thấp</option>
                      <option value="score_asc">Điểm thấp → cao</option>
                      <option value="viol_desc">Vi phạm nhiều nhất</option>
                    </select>
                  </div>
                  <span style={{ fontSize: 14, color: 'var(--t-ink-muted)', fontWeight: 600 }}>
                    Hiển thị {filteredSubs.length} / {subs.length} học sinh
                  </span>
                </div>

                <div style={{ overflowX: 'auto', borderRadius: 16, border: '1px solid var(--t-border)' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15.5 }}>
                    <thead>
                      <tr style={{ background: 'var(--t-surface-2)', textAlign: 'left' }}>
                        <th style={{ padding: '13px 16px', width: 64 }}>Hạng</th>
                        <th style={{ padding: '13px 16px' }}>Học sinh</th>
                        <th style={{ padding: '13px 16px' }}>Số câu đúng</th>
                        <th style={{ padding: '13px 16px' }}>Điểm số</th>
                        <th style={{ padding: '13px 16px' }}>Tỷ lệ</th>
                        <th style={{ padding: '13px 16px' }}>Giám sát</th>
                        <th style={{ padding: '13px 16px', textAlign: 'right' }}>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubs.map((s, i) => {
                        const pct = Math.round(pctOf(s));
                        const hasViol = (s.violationCount || 0) > 0 || s.autoSubmitted;
                        return (
                          <tr
                            key={s.id}
                            onClick={() => setInspectSub(s)}
                            style={{ borderTop: '1px solid var(--t-border)', cursor: 'pointer' }}
                          >
                            <td style={{ padding: '14px 16px', fontWeight: 800, color: i < 3 ? 'var(--t-accent)' : 'var(--t-ink-muted)' }}>#{i + 1}</td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <MemoAvatar name={s.studentName} size={36} />
                                <b style={{ fontSize: 15.5, color: 'var(--t-ink)' }}>{s.studentName}</b>
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px', fontWeight: 600 }}>{s.correctCount}/{s.totalQuestions} câu</td>
                            <td style={{ padding: '14px 16px', fontWeight: 800, fontSize: 16.5, fontVariantNumeric: 'tabular-nums' }}>{s.score}/{s.totalPoints}</td>
                            <td style={{ padding: '14px 16px' }}>
                              <span style={{
                                padding: '4px 12px',
                                borderRadius: 999,
                                fontSize: 13.5,
                                fontWeight: 700,
                                background: pct >= 80 ? 'var(--t-status-ok-subtle)' : pct >= 50 ? 'var(--t-accent-subtle)' : 'var(--t-status-err-subtle)',
                                color: pct >= 80 ? 'var(--t-status-ok)' : pct >= 50 ? 'var(--t-accent)' : 'var(--t-status-err)',
                              }}>
                                {pct}%
                              </span>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              {hasViol ? (
                                <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 13, fontWeight: 700, background: 'var(--t-status-err-subtle)', color: 'var(--t-status-err)' }}>
                                  {s.violationCount || 0} vi phạm{s.autoSubmitted ? ' · tự nộp' : ''}
                                </span>
                              ) : (
                                <span style={{ fontSize: 13.5, color: 'var(--t-status-ok)', fontWeight: 600 }}>Bình thường</span>
                              )}
                            </td>
                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                              <button type="button" className="vt-btn sm" style={{ borderRadius: 999 }}>Xem bài →</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ===== TAB 3: PHÂN TÍCH TỪNG CÂU ===== */}
            {statsTab === 'questions' && (
              <section style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Phân tích tỷ lệ làm đúng tất cả câu hỏi ({perQ.length})</h3>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <button
                      type="button"
                      className={'vt-btn sm' + (qSortMode === 'hardest' ? ' primary' : '')}
                      style={{ borderRadius: 999 }}
                      onClick={() => setQSortMode('hardest')}
                    >
                      Sai nhiều nhất trước
                    </button>
                    <button
                      type="button"
                      className={'vt-btn sm' + (qSortMode === 'order' ? ' primary' : '')}
                      style={{ borderRadius: 999 }}
                      onClick={() => setQSortMode('order')}
                    >
                      Theo thứ tự Câu 1 → N
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {sortedPerQ.map((h) => (
                    <div key={h.i} style={{ padding: '14px 18px', borderRadius: 16, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)', display: 'grid', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                        <span style={{ padding: '4px 12px', borderRadius: 999, background: 'var(--t-accent-subtle)', color: 'var(--t-accent)', fontWeight: 800, fontSize: 13.5 }}>
                          Câu {h.i + 1}
                        </span>
                        <b style={{ fontSize: 15, color: h.rate < 40 ? 'var(--t-status-err)' : h.rate < 70 ? 'var(--t-status-warn)' : 'var(--t-status-ok)' }}>
                          {h.rate}% đúng ({h.ratedCount} lượt chấm)
                        </b>
                      </div>
                      <div style={{ fontSize: 15.5, fontWeight: 600, color: 'var(--t-ink)', lineHeight: 1.5 }}>{h.text}</div>
                      <div style={{ height: 9, borderRadius: 999, background: 'var(--t-surface-3)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${h.rate}%`, borderRadius: 999, background: h.rate < 40 ? '#ef4444' : h.rate < 70 ? '#f59e0b' : '#10b981' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ===== TAB 4: CẦN XEM LẠI (VI PHẠM) ===== */}
            {statsTab === 'flagged' && (
              <section style={cardStyle}>
                <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <IcoAlert size={18} /> Học sinh cần xem lại ({flagged.length})
                </h3>
                {flagged.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 15.5, color: 'var(--t-status-ok)', fontWeight: 600 }}>
                    Không có học sinh nào bị ghi nhận vi phạm trong bài thi này.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {flagged.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setInspectSub(s)}
                        style={{
                          padding: '14px 18px',
                          borderRadius: 16,
                          background: 'var(--t-status-err-subtle)',
                          border: '1px solid color-mix(in srgb, var(--t-status-err) 30%, transparent)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          flexWrap: 'wrap',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <MemoAvatar name={s.studentName} size={40} />
                          <div>
                            <b style={{ fontSize: 16, color: 'var(--t-ink)', display: 'block' }}>{s.studentName}</b>
                            <small style={{ fontSize: 14, color: 'var(--t-ink-2)' }}>Điểm: <b>{s.score}/{s.totalPoints}</b> ({Math.round(pctOf(s))}%)</small>
                          </div>
                        </div>
                        <span style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--t-status-err)' }}>
                          {s.violationCount || 0} vi phạm{s.autoSubmitted ? ' · tự động nộp' : ''} · Xem bài →
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}