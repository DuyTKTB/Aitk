import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '../hooks/useAuth.jsx';
import { db, translateAuthError } from '../lib/firebase.js';
import VerifiedBadge from './VerifiedBadge.jsx';
import Glyph, { pwStrength, STRENGTH_LABELS } from './AuthKit.jsx';
import ProfileStats from './ProfileStats.jsx';
import ProfileAchievements from './ProfileAchievements.jsx';
import ActivityHeatmap365 from './ActivityHeatmap365.jsx';
import StudentAbilityHub from './StudentAbilityHub.jsx';
import TeacherProPanel from './TeacherProPanel.jsx';
import PaymentPanel from './PaymentPanel.jsx';
import CreditTopUp from './CreditTopUp.jsx';
import ProfileEditSection from './ProfileEditSection.jsx';
import SubscriptionTiers from './SubscriptionTiers.jsx';
import { getCredits, grantActivationCredits } from '../lib/creditService.js';
import { useTeacherPro } from '../hooks/useTeacherPro.js';
import { setUserTier } from '../lib/tier.js';
import { adminGrantProDirect, getProStatus } from '../lib/proKeyApi.js';
import { setUserRole } from '../lib/userRole.js';
import { resolveEntitlements } from '../lib/entitlements.js';
import { getStreakData, liveStreak, dayKey } from '../hooks.js';
import { getClassesByStudent } from '../lib/classroom.js';
import { listenFriends } from '../lib/social.js';
import { IcoCamera, IcoSpinner } from './ProfileIcons.jsx';
import {
  VIRTUAL_EXAMS,
  POINTS_PER_CODE_ENTRY,
  getFavoriteExamIds,
  toggleFavoriteExamId,
  getVirtualExamHistory,
  getSubscriptionAndQuota,
  redeemActivationCode,
  getUserReports,
  addUserReport,
} from '../data/virtualExamsBank.js';
import { readStore } from '../lib/roadmapStore.js';
import UserAvatar from './UserAvatar.jsx';
import StudentAvatar from './StudentAvatar.jsx';
import ProfileAtlasDashboard from './ProfileAtlasDashboard.jsx';
import './ProfileFB.css';
import '../styles/profile-modern-mobile.css';
import '../styles/profile-apple-luxe.css';
import '../styles/profile-atlas.css';
import '../styles/profile-fullwidth-redesign.css';

const AVATAR_COLORS = ['#ff4d1a', '#a7c4f2', '#b7dc9a', '#ffc46b', '#f2b6c6', '#c1b4f0', '#8fd6c4', '#ff9b85'];
const hashStr = (s = '') => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const autoColor = (name) => AVATAR_COLORS[hashStr(name) % AVATAR_COLORS.length];
const rankFor = (tier) => (tier?.key === 'vip' ? 'Nhà Hóa học cấp cao' : 'Nhà Hóa học tập sự');
const ls = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const PW_RULES = [
  ['Từ 6 ký tự', (p) => p.length >= 6],
  ['Có chữ hoa và chữ thường', (p) => /[a-z]/.test(p) && /[A-Z]/.test(p)],
  ['Có chữ số', (p) => /\d/.test(p)],
  ['Có ký tự đặc biệt', (p) => /[^A-Za-z0-9]/.test(p)],
];

/* Đọc ?tab=... từ URL hash (#profile?tab=upgrade) và ánh xạ sang các tab chính */
function readTabFromHash() {
  if (typeof window === 'undefined') return 'overview';
  const h = window.location.hash || '';
  const qIdx = h.indexOf('?');
  if (qIdx < 0) return 'overview';
  const params = new URLSearchParams(h.slice(qIdx + 1));
  const raw = params.get('tab');
  if (!raw) return 'overview';
  if (['vip', 'upgrade', 'tiers'].includes(raw)) return 'vip';
  if (['guide', 'overview'].includes(raw)) return 'overview';
  if (['achievements', 'stats'].includes(raw)) return 'achievements';
  if (['classroom', 'classes', 'friends', 'teacher'].includes(raw)) return 'classroom';
  if (['history', 'favorites'].includes(raw)) return 'history';
  if (['settings', 'info', 'security', 'invoice', 'notifications', 'referral', 'reports', 'feedback', 'billing'].includes(raw)) return 'settings';
  return 'overview';
}

function readSubTabFromHash() {
  if (typeof window === 'undefined') return 'info';
  const h = window.location.hash || '';
  const qIdx = h.indexOf('?');
  if (qIdx < 0) return 'info';
  const params = new URLSearchParams(h.slice(qIdx + 1));
  const raw = params.get('tab');
  if (['info', 'invoice', 'notifications', 'security', 'billing', 'reports', 'referral'].includes(raw)) {
    return raw;
  }
  return 'info';
}

function Field({ id, label, hint, locked, right, children }) {
  return (
    <div className="pf-field">
      <label htmlFor={id}>{label}</label>
      <div className={'pf-input' + (locked ? ' locked' : '')}>
        {children}
        {right}
      </div>
      {hint && <span className="pf-hint">{hint}</span>}
    </div>
  );
}

function PwInput({ id, label, value, onChange, show, onToggle, hint, ...rest }) {
  return (
    <Field
      id={id} label={label} hint={hint}
      right={
        <button type="button" className="pf-eye" onClick={onToggle} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
          <Glyph name={show ? 'eyeOff' : 'eye'} size={17} />
        </button>
      }
    >
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" {...rest} />
    </Field>
  );
}

/* Bộ icon SVG thuần cho Trang Hồ sơ — 100% không dùng emoji */
const PfSvg = {
  crown: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 6l4 5 6-7 6 7 4-5-2 13H4L2 6z" />
      <path d="M4 22h16" />
    </svg>
  ),
  edit: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  ),
  bookmark: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    </svg>
  ),
  history: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  flag: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  ),
  chat: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  help: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  ),
  gift: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C9.5 3 12 8 12 8s2.5-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  ),
  lock: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  gradCap: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
  doc: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  heartFilled: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  ),
  heartEmpty: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  ),
  sparkleAi: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2f6bff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  copy: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
  eye: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eyeOff: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ),
  share: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  ),
  flame: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c1.5 3.5 4 5.5 4 9a4 4 0 0 1-8 0c0-1.5.5-3 1.2-4.2C8 8.5 6 11 6 14a6 6 0 0 0 12 0c0-5-3.5-8.5-6-12z" />
    </svg>
  ),
  bolt: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  trophy: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1h10v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34" />
      <path d="M6 4h12v7a6 6 0 0 1-12 0V4z" />
    </svg>
  ),
  exam: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M9 12h6" />
      <path d="M9 16h6" />
    </svg>
  ),
  target: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  star: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  users: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  settings: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  chevronDown: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  logout: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

/* Linh vật ELEC AI chính hiệu tách nền */
function ElecSubMascot() {
  return (
    <img
      src="/img/elec/elec-default.png"
      alt="ELEC AI"
      className="ns9-sub-mascot-img"
      draggable={false}
      style={{
        width: '110px',
        height: '110px',
        objectFit: 'contain',
        filter: 'drop-shadow(0 12px 24px rgba(37,99,235,0.22))',
      }}
    />
  );
}

export default function ProfilePage({ credits: propCredits }) {
  const {
    user, tier, logout,
    updateDisplayName, changePassword, sendVerifyEmail,
    refreshUser, refreshTier, uploadAvatar,
  } = useAuth();

  const pro = useTeacherPro();
  const uid = user?.uid;

  const [tab, setTab] = useState(() => readTabFromHash());
  const [secTab, setSecTab] = useState('password');
  const [name, setName] = useState(user?.displayName || '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [caps, setCaps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);
  const [copied, setCopied] = useState(false);
  const [askLogout, setAskLogout] = useState(false);
  const [pickedColor, setPickedColor] = useState(() => ls.get('cs-avatar-color', ''));
  const [showPayment, setShowPayment] = useState(false);
  const [customPkg, setCustomPkg] = useState(null);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [credits, setCredits] = useState(() => (propCredits != null ? propCredits : null));

  /* Accordion mở rộng trong tab Cài đặt */
  const [openSettingsGroup, setOpenSettingsGroup] = useState('profile'); // 'profile' | 'security' | 'feedback'

  /* Lớp học và bạn bè */
  const [classes, setClasses] = useState([]);
  const [friends, setFriends] = useState([]);
  const [nudgedFriends, setNudgedFriends] = useState({});

  useEffect(() => {
    if (propCredits != null) setCredits(propCredits);
  }, [propCredits]);

  /* Dữ liệu Gói dùng, Đề yêu thích, Lịch sử, Báo lỗi & Góp ý */
  const [subQuota, setSubQuota] = useState(() => getSubscriptionAndQuota(uid));
  const [activationInput, setActivationInput] = useState('');
  const [favIds, setFavIds] = useState(() => getFavoriteExamIds(uid));
  const [examHistory, setExamHistory] = useState(() => getVirtualExamHistory(uid));
  const [reports, setReports] = useState(() => getUserReports(uid));
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackTopic, setFeedbackTopic] = useState('Góp ý tính năng');
  const [historyFilter, setHistoryFilter] = useState('all'); // 'all' | 'exam' | 'roadmap' | 'fav'

  const [syncTick, setSyncTick] = useState(0);
  const [contextTagsVisible, setContextTagsVisible] = useState({
    subject: true,
    tier: true,
    ident: true,
  });

  const toastTimer = useRef(null);
  const dlg = useRef(null);
  const fileInputRef = useRef(null);
  const abilityHubRef = useRef(null);

  const email = user?.email || '';
  const display = user?.displayName || '';
  const initial = (display || email || '?').trim().charAt(0).toUpperCase();
  const color = pickedColor || autoColor(display || email);
  const isGoogle = user?.providerData?.some((p) => p.providerId === 'google.com');
  const isVip = tier?.key === 'vip' || subQuota.planName === 'VIP';
  const dirty = name.trim() !== display;

  const created = user?.metadata?.creationTime ? new Date(user.metadata.creationTime) : null;
  const createdAt = created ? created.toLocaleDateString('vi-VN') : '—';
  const lastLogin = user?.metadata?.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleString('vi-VN') : '—';
  const daysJoined = created ? Math.max(1, Math.ceil((Date.now() - created.getTime()) / 864e5)) : 0;
  const identCode = useMemo(() => 'ELECAI-' + hashStr(email || 'guest').toString(16).slice(0, 6).toUpperCase(), [email]);
  const pwScore = pwStrength(newPw);

  /* Đồng bộ identCode lên Firestore để Webhook SePay tra cứu chính xác khi chuyển khoản */
  useEffect(() => {
    if (!uid || !identCode) return;
    let alive = true;
    const ref = doc(db, 'users', uid);
    getDoc(ref)
      .then((snap) => {
        if (!alive || !snap.exists()) return;
        if (snap.data()?.identCode !== identCode) {
          return setDoc(ref, { identCode }, { merge: true });
        }
        return null;
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [uid, identCode]);

  /* Email ẩn/hiện an toàn */
  const maskedEmail = useMemo(() => {
    if (!email) return '—';
    if (showEmail) return email;
    const parts = email.split('@');
    if (parts.length < 2) return '••••••';
    const pre = parts[0].slice(0, Math.min(2, parts[0].length));
    return `${pre}••••@${parts[1]}`;
  }, [email, showEmail]);

  /* Chuỗi streak hiện tại (tự cập nhật khi cs-streak-change / cloud sync) */
  const currentStreak = useMemo(() => {
    try {
      const data = getStreakData();
      return liveStreak(data);
    } catch {
      return 0;
    }
  }, [syncTick]);

  /* Mini Streak Calendar 30 ngày trong tháng */
  const calendarDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Thứ 2 = 0
    const todayDate = now.getDate();
    const days = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, empty: true });
    }

    for (let d = 1; d <= totalDays; d++) {
      const isToday = d === todayDate;
      const hasStreak = isToday
        ? currentStreak > 0
        : (todayDate - d < currentStreak && todayDate > d);
      days.push({ day: d, isToday, hasStreak, empty: false });
    }
    return days;
  }, [currentStreak]);

  const say = useCallback((type, text) => {
    clearTimeout(toastTimer.current);
    setToast({ type, text });
    toastTimer.current = setTimeout(() => setToast(null), type === 'error' ? 7000 : 4000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const ok = (t) => say('ok', t);
  const fail = (t) => say('error', t);
  const err = (e) => fail(e.code ? translateAuthError(e.code) : e.message);

  /* Đồng bộ tab khi URL hash thay đổi */
  useEffect(() => {
    const syncFromHash = () => {
      const nextTab = readTabFromHash();
      if (nextTab) setTab(nextTab);
      const h = typeof window !== 'undefined' ? window.location.hash : '';
      const qIdx = h.indexOf('?');
      if (qIdx >= 0) {
        const raw = new URLSearchParams(h.slice(qIdx + 1)).get('tab');
        if (raw === 'favorites') setHistoryFilter('fav');
        else if (raw === 'history') setHistoryFilter('all');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  /* Đảm bảo không bao giờ mở chồng chéo hai modal thanh toán */
  useEffect(() => {
    const handleClosePayment = () => setShowPayment(false);
    window.addEventListener('elec-open-credit-topup', handleClosePayment);
    return () => window.removeEventListener('elec-open-credit-topup', handleClosePayment);
  }, []);

  useEffect(() => {
    ls.set('cs-profile-tab', tab);
  }, [tab]);

  useEffect(() => {
    const syncProfileStores = () => {
      setSubQuota(getSubscriptionAndQuota(uid));
      setFavIds(getFavoriteExamIds(uid));
      setExamHistory(getVirtualExamHistory(uid));
      setReports(getUserReports(uid));
      setSyncTick((t) => t + 1);
    };
    syncProfileStores();
    window.addEventListener('cs-streak-change', syncProfileStores);
    window.addEventListener('cs-cloud-sync-update', syncProfileStores);
    window.addEventListener('elec-fav-exams-changed', syncProfileStores);
    window.addEventListener('elec-exam-history-changed', syncProfileStores);
    window.addEventListener('elec-quota-changed', syncProfileStores);
    return () => {
      window.removeEventListener('cs-streak-change', syncProfileStores);
      window.removeEventListener('cs-cloud-sync-update', syncProfileStores);
      window.removeEventListener('elec-fav-exams-changed', syncProfileStores);
      window.removeEventListener('elec-exam-history-changed', syncProfileStores);
      window.removeEventListener('elec-quota-changed', syncProfileStores);
    };
  }, [uid, pro?.isPro]);

  /* Tải lớp học và bạn bè */
  useEffect(() => {
    if (!uid) return;
    let unmounted = false;
    getClassesByStudent(uid)
      .then((cls) => {
        if (!unmounted) setClasses(cls || []);
      })
      .catch(() => {});
    return () => { unmounted = true; };
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    try {
      const unsub = listenFriends(uid, (fList) => setFriends(fList || []));
      return () => unsub?.();
    } catch {}
  }, [uid]);

  useEffect(() => {
    if (!user?.uid) return;
    getCredits(user.uid).then((c) => setCredits(c.balance)).catch(() => {});
    const onCreditEvt = (e) => {
      if (e.detail?.balance != null) {
        setCredits(e.detail.balance);
      } else if (e.detail?.delta != null) {
        setCredits((prev) => (prev != null ? prev + e.detail.delta : e.detail.delta));
      }
    };
    window.addEventListener('cs-credit-update', onCreditEvt);
    return () => window.removeEventListener('cs-credit-update', onCreditEvt);
  }, [user?.uid]);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (askLogout && !d.open) d.showModal();
    if (!askLogout && d.open) d.close();
  }, [askLogout]);

  const pickColor = (c) => {
    setPickedColor(c);
    ls.set('cs-avatar-color', c);
    ok('Đã chọn màu ảnh đại diện!');
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(identCode);
      setCopied(true);
      ok('Đã sao chép mã giới thiệu!');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      fail('Trình duyệt không cho phép sao chép.');
    }
  };

  /* Chia sẻ hồ sơ với Web Share API */
  const handleShareProfile = async () => {
    const url = window.location.origin + window.location.pathname + '#profile';
    const shareData = {
      title: `Hồ sơ học tập Khoa học Tự nhiên — ${display || 'Học sinh ELEC AI'}`,
      text: `Khám phá chuỗi ngày học KHTN (Lý - Hóa - Sinh) và bảng thành tích của ${display || 'mình'} trên ELEC AI!`,
      url,
    };
    if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.(shareData)) {
      try {
        await navigator.share(shareData);
        ok('Đã chia sẻ hồ sơ!');
      } catch (err) {
        if (err.name !== 'AbortError') {
          copyId();
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        ok('Đã sao chép liên kết hồ sơ vào khay nhớ tạm!');
      } catch {
        ok('Liên kết: ' + url);
      }
    }
  };

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      await uploadAvatar(file);
      ok('Đã cập nhật ảnh đại diện!');
      setAvatarMenuOpen(false);
    } catch (x) {
      err(x);
    } finally {
      setUploading(false);
    }
  };

  const saveName = async (e) => {
    e.preventDefault();
    const t = name.trim();
    if (t.length < 2) return fail('Tên phải từ 2 ký tự.');
    if (!dirty) return fail('Tên chưa thay đổi.');
    setLoading(true);
    try {
      await updateDisplayName(t);
      await refreshUser();
      ok('Đã cập nhật tên hiển thị.');
    } catch (x) {
      err(x);
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (isGoogle) return fail('Tài khoản Google không cần đổi mật khẩu.');
    if (newPw.length < 6) return fail('Mật khẩu mới phải từ 6 ký tự.');
    if (newPw !== confirmPw) return fail('Mật khẩu xác nhận không khớp.');
    if (newPw === oldPw) return fail('Mật khẩu mới phải khác mật khẩu cũ.');
    setLoading(true);
    try {
      await changePassword(oldPw, newPw);
      setOldPw('');
      setNewPw('');
      setConfirmPw('');
      ok('Đã đổi mật khẩu thành công!');
    } catch (x) {
      if (x.code === 'auth/wrong-password' || x.code === 'auth/invalid-credential') fail('Mật khẩu hiện tại không đúng.');
      else err(x);
    } finally {
      setLoading(false);
    }
  };

  const run = (fn, good) => async () => {
    setLoading(true);
    try { const r = await fn(); good(r); } catch (x) { err(x); } finally { setLoading(false); }
  };
  const sendVerify = run(sendVerifyEmail, () => ok('Đã gửi email xác thực. Kiểm tra hộp thư (cả mục Spam).'));
  const checkVerify = run(refreshUser, (u) => (u?.emailVerified ? ok('Email đã được xác thực.') : fail('Email vẫn chưa xác thực.')));

  const applyLocalUpgradeState = useCallback(async ({ role, months, days, expiryDate, pkgLabel, amountText, bonusCredits = 0 }) => {
    try {
      localStorage.setItem('cs-vip-status', JSON.stringify({
        uid,
        isPro: true,
        isVip: role !== 'teacher',
        tier: role === 'teacher' ? 'pro' : 'vip',
        plan: role === 'teacher' ? 'PRO' : 'VIP',
        expiry: expiryDate,
        daysLeft: days,
        source: 'payment',
      }));
    } catch {}
    try {
      const curSub = getSubscriptionAndQuota(uid);
      const newTx = {
        id: 'TX-' + Date.now().toString(36).toUpperCase(),
        title: `Nâng cấp thành công gói ${pkgLabel}`,
        amount: amountText,
        status: 'Thành công',
        at: new Date().toLocaleString('vi-VN'),
      };
      const updatedSub = {
        ...curSub,
        planName: role === 'teacher' ? 'PRO' : 'VIP',
        planDesc: role === 'teacher'
          ? 'Quản lý không giới hạn lớp học & Đề thi AI'
          : 'Đặc quyền Bộ đề VIP + Tặng kèm Credit AI & Ưu đãi',
        durationLabel: `${months} tháng`,
        examAccessLabel: role === 'teacher' ? 'Toàn bộ đề FREE, PRO, VIP' : 'Mở khóa 100% đề VIP, PRO, FREE mọi kỳ thi',
        hearts: 99,
        maxHearts: 99,
        expiry: expiryDate,
        transactions: [newTx, ...(curSub.transactions || [])],
      };
      localStorage.setItem(`cs-user-subscription:${uid}`, JSON.stringify(updatedSub));
      setSubQuota(updatedSub);
    } catch {}
    window.dispatchEvent(new CustomEvent('cs-vip-update'));
    window.dispatchEvent(new CustomEvent('cs-tier-update'));
    window.dispatchEvent(new CustomEvent('user-profile-change'));
    await pro?.refresh?.();
    await refreshTier();
    await refreshUser();
    if (bonusCredits > 0 && uid) {
      await getCredits(uid).catch(() => {});
    }
  }, [uid, pro, refreshTier, refreshUser]);

  const handleCheckPaymentStatus = useCallback(async () => {
    if (!uid) return { ok: false };
    try {
      const [proStatus, userSnap] = await Promise.all([
        getProStatus(uid, email).catch(() => null),
        getDoc(doc(db, 'users', uid)).catch(() => null),
      ]);
      const data = userSnap?.exists() ? userSnap.data() : {};
      const vipExpRaw = data?.vipExpiresAt || data?.vipUntil || data?.proUntil;
      const vipExpMs = vipExpRaw?.toMillis ? vipExpRaw.toMillis() : (vipExpRaw ? new Date(vipExpRaw).getTime() : 0);
      const isFirestoreVip = data?.tier === 'vip' || data?.tier === 'pro' || data?.pro === true || vipExpMs > Date.now();
      const isActive = Boolean(proStatus?.isPro || isFirestoreVip);
      if (!isActive) return { ok: false };

      const isTeacherActive = Boolean(
        (proStatus?.isPro && proStatus?.isTeacherPro !== false) || data?.role === 'teacher' || data?.plan === 'PRO'
      );
      const expiryDate = proStatus?.expiry || (vipExpMs ? new Date(vipExpMs).toISOString() : new Date(Date.now() + 365 * 864e5).toISOString());
      const days = Math.max(1, Math.ceil((new Date(expiryDate).getTime() - Date.now()) / 864e5));
      await applyLocalUpgradeState({
        role: isTeacherActive ? 'teacher' : 'student',
        months: Math.max(1, Math.round(days / 30)),
        days,
        expiryDate,
        pkgLabel: isTeacherActive ? 'ELEC AI Giáo Viên PRO' : 'ELEC AI Học Sinh VIP',
        amountText: 'Đã xác nhận',
        bonusCredits: 1,
      });
      ok('Tài khoản đã được xác nhận nâng cấp thành công!');
      return { isVip: true, isPro: true, ok: true };
    } catch {
      return { ok: false };
    }
  }, [uid, email, applyLocalUpgradeState, ok]);

  const handlePaymentSuccess = useCallback(async (completedPkg) => {
    const targetPkg = completedPkg || customPkg;
    // Chỉ cho phép kích hoạt trực tiếp từ client khi có mã ưu đãi giảm 100% đã được xác thực
    if (!targetPkg?.isFree) {
      return handleCheckPaymentStatus();
    }
    const role = targetPkg?.role || 'student';
    const months = Number(targetPkg?.months) || 12;
    const days = months * 30;
    const expiryDate = new Date(Date.now() + days * 86400000).toISOString();
    const pkgLabel = targetPkg?.label || (role === 'teacher' ? 'ELEC AI Giáo Viên PRO' : 'ELEC AI Học Sinh VIP');

    if (role === 'teacher') {
      try { setUserRole(uid, 'teacher'); } catch {}
      try {
        await adminGrantProDirect({ userId: uid, durationDays: days, note: `${pkgLabel} (${targetPkg.discountCode || 'FREE'})` });
      } catch (err) {
        console.warn('adminGrantProDirect error:', err);
      }
    } else {
      try {
        await setUserTier(uid, role === 'teacher' ? 'pro' : 'vip');
      } catch (err) {
        console.warn('setUserTier error:', err);
      }
      const bonusCredits = months >= 12 ? 3000 : months >= 3 ? 1000 : 300;
      try {
        await grantActivationCredits(uid, bonusCredits, targetPkg.discountCode || 'VIP_VOUCHER');
      } catch (crErr) {
        console.warn('grantActivationCredits on VIP upgrade error:', crErr);
      }
    }

    await applyLocalUpgradeState({
      role,
      months,
      days,
      expiryDate,
      pkgLabel,
      amountText: 'Miễn phí (Voucher)',
      bonusCredits: 1,
    });
    ok(`Nâng cấp thành công gói ${pkgLabel}!`);
    return { isVip: true, isPro: true, ok: true };
  }, [uid, customPkg, handleCheckPaymentStatus, applyLocalUpgradeState, ok]);

  const handleRedeemCode = async (e) => {
    e.preventDefault();
    const raw = activationInput;
    const res = await redeemActivationCode(uid, raw);
    if (!res.ok) {
      fail(res.message);
      return;
    }
    setSubQuota(res.data);
    setActivationInput('');
    await pro?.refresh?.();
    await refreshTier?.();

    const nextPoints = (credits ?? 0) + POINTS_PER_CODE_ENTRY;
    setCredits(nextPoints);
    try {
      window.dispatchEvent(new CustomEvent('cs-credit-update', {
        detail: { balance: nextPoints, delta: POINTS_PER_CODE_ENTRY },
      }));
    } catch { /* */ }

    if (uid) {
      try {
        const creditRes = await grantActivationCredits(uid, POINTS_PER_CODE_ENTRY, raw);
        if (creditRes?.balance != null) {
          setCredits(creditRes.balance);
        }
      } catch (err) {
        console.warn('grantActivationCredits err:', err);
      }
    }
    ok(res.message);
  };

  const handleSubmitReportOrFeedback = (e, kind) => {
    e.preventDefault();
    if (!feedbackText.trim()) {
      fail('Vui lòng nhập nội dung chi tiết.');
      return;
    }
    const next = addUserReport(uid, {
      kind,
      category: feedbackTopic,
      content: feedbackText.trim(),
      userName: user?.displayName || '',
      userEmail: user?.email || '',
    });
    setReports(next);
    setFeedbackText('');
    ok(kind === 'report' ? 'Đã gửi báo lỗi! Đội ngũ chuyên môn sẽ kiểm tra sớm nhất.' : 'Cảm ơn góp ý quý báu của bạn!');
  };

  const handleNudge = (friend) => {
    const friendId = friend.uid || friend.id;
    if (nudgedFriends[friendId]) {
      say('ok', `Bạn đã gửi lời nhắc ${friend.displayName || 'bạn'} hôm nay rồi!`);
      return;
    }
    setNudgedFriends((prev) => ({ ...prev, [friendId]: true }));
    say('ok', `Đã gửi lời nhắc giữ chuỗi tới ${friend.displayName || 'bạn'}!`);
  };

  const selectTab = (id) => {
    setTab(id);
    setToast(null);
    window.history.replaceState(null, '', `#profile?tab=${id}`);
  };

  const favExamsList = useMemo(
    () => VIRTUAL_EXAMS.filter((ex) => favIds.includes(ex.id)),
    [favIds]
  );

  const roadmapSessions = useMemo(() => {
    const st = readStore(uid);
    return (st?.sessions || []).slice(0, 15);
  }, [uid, tab, syncTick]);

  /* Tính điểm trung bình thực tế từ lịch sử thi */
  const avgScore = useMemo(() => {
    if (!examHistory || examHistory.length === 0) return '—';
    const sum = examHistory.reduce((acc, h) => acc + (parseFloat(h.score10) || 0), 0);
    return (sum / examHistory.length).toFixed(1);
  }, [examHistory]);

  const ent = useMemo(
    () => resolveEntitlements({ user, pro, tier, subQuota }),
    [user, pro, tier, subQuota]
  );
  const isTeacherAccount = ent.isTeacherAccount;
  const isTeacher = ent.isTeacherVip;
  const effectivePlanName = ent.planLabel;
  const planDesc = isTeacher
    ? 'Toàn quyền quản lý lớp học, biên soạn đề AI, chấm OMR không giới hạn & Giám sát thi'
    : ent.isStudentVip
    ? 'Đặc quyền Bộ đề VIP + Gia sư AI + Chẩn đoán chuyên sâu & Credit ưu đãi'
    : isTeacherAccount
    ? 'Gói miễn phí: tối đa 1 lớp, 40 HS/lớp, 3 đề thủ công, 5 phiếu OMR dùng thử'
    : (subQuota.planDesc || 'Nội dung miễn phí · Lộ trình & Sổ tay lỗi sai miễn phí');
  const durationLabel = (isTeacher || ent.isStudentVip) && pro?.expiry
    ? `${pro.daysLeft != null ? `${pro.daysLeft} ngày` : 'Đang hoạt động'} (đến ${new Date(pro.expiry).toLocaleDateString('vi-VN')})`
    : ent.isStudentVip
    ? 'Đang hoạt động'
    : (subQuota.durationLabel || 'Trọn đời');
  const examAccessLabel = isTeacher
    ? 'Không giới hạn lớp học, đề thi AI, OMR & Toàn bộ Phòng thi ảo VIP'
    : ent.isStudentVip
    ? 'Mở khóa 100% đề VIP, PRO, FREE mọi kỳ thi'
    : isTeacherAccount
    ? 'Giới hạn cơ bản Free · Phòng thi ảo FREE (5 tim/ngày)'
    : (subQuota.examAccessLabel || 'Đề FREE (5 tim/ngày) · Nâng cấp để mở PRO & VIP');
  const heartsCount = ent.hasVipAccess ? 99 : (subQuota.hearts || 5);
  const maxHeartsCount = ent.maxHearts || 5;

  const MAIN_TABS = [
    { id: 'overview', label: 'Tổng quan', icon: PfSvg.crown, mascot: '/img/elec/elec-hello.png' },
    { id: 'vip', label: 'Gói VIP & Lộ trình', icon: PfSvg.crown, mascot: '/img/elec/elec-cool.png' },
    { id: 'achievements', label: 'Thành tích', icon: PfSvg.star, mascot: '/img/elec/elec-celebrate.png' },
    { id: 'classroom', label: 'Lớp & Bạn', icon: PfSvg.users, mascot: '/img/elec/elec-happy.png' },
    { id: 'history', label: 'Hoạt động', icon: PfSvg.history, mascot: '/img/elec/elec-think.png' },
    { id: 'settings', label: 'Chỉnh sửa hồ sơ', icon: PfSvg.settings, mascot: '/img/elec/elec-fighting.png' },
  ];

  const visibleTagCount = Object.values(contextTagsVisible).filter(Boolean).length;

  return (
    <section className="pf pf-modern-container pf-atlas-container">
      {/* Toast thông báo */}
      <div className={'pf-toast' + (toast ? ' show ' + toast.type : '')} role="status" aria-live="polite">
        {toast && (
          <>
            <Glyph name={toast.type === 'ok' ? 'check' : 'alert'} size={15} />
            <span>{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Đóng">×</button>
          </>
        )}
      </div>

      {tab !== 'settings' && tab !== 'vip' && (
        <header className="pf-atlas-top-shell">
          {/* ============================================================
             1. ATLAS TOPBAR (IDENTITY + DARK PILL CTA + UTILITY CIRCLES)
             ============================================================ */}
          <div className="pf-atlas-topbar">
            <div className="pf-atlas-identity">
              <button
                type="button"
                className="pf-atlas-avatar-trigger"
                onClick={() => setAvatarMenuOpen(true)}
                aria-label="Đổi ảnh đại diện hoặc màu sắc"
                title="Đổi ảnh đại diện"
              >
                <UserAvatar user={user} size={57} title={display} />
                {uploading && (
                  <div className="pf-avatar-loading">
                    <IcoSpinner size={22} className="pf-spin" />
                  </div>
                )}
                <span className="pf-atlas-avatar-edit-dot" aria-hidden="true">
                  <IcoCamera size={12} />
                </span>
              </button>

              <div className="pf-atlas-name-block">
                <div className="pf-atlas-name-line">
                  <span className="pf-atlas-name">
                    {display || (isTeacherAccount ? 'Giáo viên ELEC AI' : 'Học sinh ELEC AI')}
                  </span>
                  {ent.hasVipAccess && <VerifiedBadge isVip size={17} />}
                  <span className={`pf-atlas-plan-chip ${ent.hasVipAccess ? 'vip' : 'free'}`}>
                    {effectivePlanName}
                  </span>
                </div>

                <div className="pf-atlas-subline">
                  <span>{isTeacherAccount ? 'Giáo viên — Quản lý lớp học' : rankFor(tier)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Tham gia {daysJoined} ngày</span>
                  <span aria-hidden="true">·</span>
                  <span>{maskedEmail}</span>
                  <button
                    type="button"
                    className="pf-atlas-eye-toggle"
                    onClick={() => setShowEmail((s) => !s)}
                    aria-label={showEmail ? 'Ẩn email' : 'Hiện email'}
                    title={showEmail ? 'Ẩn email' : 'Hiện email'}
                  >
                    {showEmail ? PfSvg.eyeOff : PfSvg.eye}
                  </button>
                </div>
              </div>
            </div>

            <div className="pf-atlas-top-actions">
              {isTeacherAccount && (
                <a
                  href="#classroom"
                  className="pf-atlas-cta-dark"
                >
                  {PfSvg.crown}
                  <span>Quản lý lớp học</span>
                </a>
              )}

              <button
                type="button"
                className="pf-atlas-cta-dark"
                onClick={() => selectTab('settings')}
              >
                {PfSvg.edit}
                <span>Chỉnh sửa hồ sơ</span>
              </button>

              <button
                type="button"
                className="pf-atlas-icon-circle"
                onClick={handleShareProfile}
                aria-label="Chia sẻ hồ sơ"
                title="Chia sẻ hồ sơ"
              >
                {PfSvg.share}
              </button>

              <button
                type="button"
                className="pf-atlas-icon-circle"
                onClick={() => {
                  setShowPayment(false);
                  window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
                }}
                aria-label="Nạp ELEC AI Credit"
                title={`ELEC AI Credit: ${credits != null ? credits.toLocaleString('vi-VN') : 0}`}
              >
                {PfSvg.bolt}
              </button>

              <button
                type="button"
                className="pf-atlas-icon-circle danger"
                onClick={() => setAskLogout(true)}
                aria-label="Đăng xuất"
                title="Đăng xuất"
              >
                {PfSvg.logout}
              </button>
            </div>
          </div>

          {/* ============================================================
             2. PILL FILTER TABS + SLIDERS BADGE + CONTEXT TAG CHIPS
             ============================================================ */}
          <div className="pf-atlas-tabs-bar">
            <nav className="pf-atlas-pills-scroll" role="tablist" aria-label="Danh mục hồ sơ">
              {MAIN_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`pf-atlas-pill ${tab === t.id ? 'on' : ''}`}
                  onClick={() => selectTab(t.id)}
                >
                  <span aria-hidden="true" style={{ display: 'inline-flex' }}>{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </nav>

            <button
              type="button"
              className="pf-atlas-filter-btn"
              title={visibleTagCount < 3 ? 'Khôi phục tất cả thẻ ngữ cảnh' : 'Mở cài đặt hồ sơ'}
              aria-label="Tùy chỉnh thẻ lọc hồ sơ"
              onClick={() => {
                if (visibleTagCount < 3) {
                  setContextTagsVisible({ subject: true, tier: true, ident: true });
                } else {
                  selectTab('settings');
                }
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              {visibleTagCount > 0 && (
                <span className="pf-atlas-filter-badge">{visibleTagCount}</span>
              )}
            </button>
          </div>

          {visibleTagCount > 0 && (
            <div className="pf-atlas-chip-row" aria-label="Ngữ cảnh hồ sơ">
              {contextTagsVisible.subject && (
                <button
                  type="button"
                  className="pf-atlas-tag-chip"
                  onClick={() => setContextTagsVisible((s) => ({ ...s, subject: false }))}
                  title="Bấm để ẩn thẻ này"
                >
                  <span>Khoa học Tự nhiên · GDPT 2025</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}

              {contextTagsVisible.tier && (
                <button
                  type="button"
                  className="pf-atlas-tag-chip"
                  onClick={() => setContextTagsVisible((s) => ({ ...s, tier: false }))}
                  title="Bấm để ẩn thẻ này"
                >
                  <span>
                    {effectivePlanName} · {avgScore === '—' ? 'Chưa có ĐTB' : `ĐTB ${avgScore}`}
                  </span>
                  <span aria-hidden="true">×</span>
                </button>
              )}

              {contextTagsVisible.ident && (
                <button
                  type="button"
                  className="pf-atlas-tag-chip neutral"
                  onClick={copyId}
                  title="Bấm sao chép mã định danh thanh toán"
                >
                  <span>{copied ? 'Đã sao chép ' : ''}{identCode}</span>
                </button>
              )}
            </div>
          )}
        </header>
      )}

      {/* ============================================================
         4. TAB 1: TỔNG QUAN (SPATIAL PEARL + ROYAL COBALT ATLAS)
         ============================================================ */}
      {tab === 'overview' && (
        <>
          <ProfileAtlasDashboard
            uid={uid || 'guest'}
            credits={credits}
            isPro={ent.hasVipAccess}
            tierLabel={effectivePlanName}
            currentStreak={currentStreak}
            examHistory={examHistory}
            classes={classes}
            friends={friends}
            favIds={favIds}
            heartsCount={heartsCount}
            maxHeartsCount={maxHeartsCount}
            isTeacher={isTeacherAccount}
            createdAt={user?.metadata?.creationTime || null}
            onSelectTab={selectTab}
            onOpenCreditTopUp={() => {
              setShowPayment(false);
              window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
            }}
            onScrollToAbilityHub={() => {
              abilityHubRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />

          <div className="pf-atlas-lower-grid pf-v2-bento-row">
            {/* ── THẺ 1: GÓI ĐANG SỬ DỤNG (PHIÊN BẢN SPATIAL BENTO 2.0) ── */}
            <article className={`pf-v2-card pf-v2-plan-card ${ent.hasVipAccess ? 'is-vip' : 'is-free'}`}>
              <div className="pf-v2-card-head">
                <div className="pf-v2-card-title-row">
                  <span className="pf-v2-card-kicker">GÓI TÀI KHOẢN</span>
                  <h3>Gói đang sử dụng</h3>
                </div>
                <span className={`pf-v2-live-pill ${ent.hasVipAccess ? 'is-vip' : 'is-free'}`}>
                  <i aria-hidden="true" />
                  {ent.hasVipAccess ? 'Đang hoạt động' : 'Miễn phí'}
                </span>
              </div>

              <div className={`pf-v2-plan-banner ${ent.hasVipAccess ? 'is-vip' : 'is-free'}`}>
                <div className="pf-v2-plan-banner-l">
                  <div className="pf-v2-plan-badge-row">
                    <span className="pf-v2-plan-ico" aria-hidden="true">
                      {effectivePlanName === 'Free' ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M7 20h10" />
                          <path d="M10 20c5.5-2.5.8-6.4 3-10" />
                          <path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
                          <path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 6l4 5 6-7 6 7 4-5-2 13H4L2 6z" />
                          <path d="M4 22h16" />
                        </svg>
                      )}
                    </span>
                    <strong className="pf-v2-plan-name">{effectivePlanName}</strong>
                  </div>
                  <p className="pf-v2-plan-desc">{planDesc}</p>
                </div>
                <img
                  src={ent.hasVipAccess ? '/img/elec/elec-celebrate.png' : '/img/elec/elec-hello.png'}
                  alt="Bé Elec gói tài khoản"
                  className="pf-v2-plan-mascot"
                  draggable={false}
                />
              </div>

              <div className="pf-v2-spec-grid">
                <div className="pf-v2-spec-tile">
                  <span className="pf-v2-spec-lbl">{PfSvg.history} Thời hạn</span>
                  <strong className="pf-v2-spec-val">
                    {(isTeacher || ent.isStudentVip) && pro?.daysLeft != null
                      ? `${pro.daysLeft.toLocaleString('vi-VN')} ngày`
                      : durationLabel}
                  </strong>
                  {(isTeacher || ent.isStudentVip) && pro?.expiry && (
                    <small className="pf-v2-spec-sub">Đến {new Date(pro.expiry).toLocaleDateString('vi-VN')}</small>
                  )}
                </div>

                <div className="pf-v2-spec-tile">
                  <span className="pf-v2-spec-lbl">{PfSvg.crown} {isTeacher && pro.pro?.key ? 'Mã Key PRO' : 'Hạng truy cập'}</span>
                  <strong className={`pf-v2-spec-val ${isTeacher && pro.pro?.key ? 'is-mono' : ''}`}>
                    {isTeacher && pro.pro?.key ? pro.pro.key : (ent.hasVipAccess ? 'Full VIP / PRO' : 'Cơ bản Free')}
                  </strong>
                  <small className="pf-v2-spec-sub">{ent.hasVipAccess ? 'Đồng bộ đa thiết bị' : 'Nâng cấp bất kỳ lúc nào'}</small>
                </div>
              </div>

              <div className="pf-v2-access-strip">
                <span className="pf-v2-access-ico" aria-hidden="true">{PfSvg.doc}</span>
                <span>{examAccessLabel}</span>
              </div>

              <div className="pf-v2-plan-actions">
                {isTeacherAccount && (
                  <a href="#classroom" className="pf-v2-btn is-primary">
                    <span>Vào quản lý lớp học</span>
                    <span aria-hidden="true">→</span>
                  </a>
                )}
                <button
                  type="button"
                  className={`pf-v2-btn ${isTeacherAccount ? 'is-soft' : 'is-primary'}`}
                  onClick={() => selectTab('vip')}
                >
                  <span>
                    {isTeacher
                      ? 'Quản lý & Gia hạn VIP'
                      : isTeacherAccount
                        ? 'Nâng cấp Giáo viên VIP (999k/năm)'
                        : 'Nâng cấp gói VIP (299k/năm)'}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <div className="pf-v2-mini-buddy">
                <img
                  src={ent.hasVipAccess ? '/img/elec/elec-cool.png' : '/img/elec/elec-wink.png'}
                  alt=""
                  aria-hidden="true"
                />
                <span>
                  {ent.hasVipAccess
                    ? 'Tài khoản đã mở khóa toàn bộ đặc quyền cao cấp ELEC AI!'
                    : 'Nâng cấp VIP chỉ ~820đ/ngày để mở 100% đề thi & AI!'}
                </span>
              </div>
            </article>

            {/* ── THẺ 2: HẠN MỨC & NĂNG LƯỢNG HỌC TẬP (KHÔNG CÒN KHOẢNG TRỐNG) ── */}
            <article className="pf-v2-card pf-v2-quota-card">
              <div className="pf-v2-card-head">
                <div className="pf-v2-card-title-row">
                  <span className="pf-v2-card-kicker">NĂNG LƯỢNG &amp; VÍ AI</span>
                  <h3>Hạn mức sử dụng</h3>
                </div>
                <span className={heartsCount >= maxHeartsCount ? 'ns9-hearts-full-pill' : heartsCount === 0 ? 'ns9-hearts-full-pill is-empty' : 'ns9-hearts-full-pill is-recovering'}>
                  {heartsCount >= maxHeartsCount ? 'Năng lượng đầy' : heartsCount === 0 ? 'Hết lượt' : 'Đang hồi phục'}
                </span>
              </div>

              {/* Khối 1: Mạng luyện tập */}
              <div className="pf-v2-energy-box is-hearts">
                <div className="pf-v2-energy-top">
                  <div className="pf-v2-energy-title">
                    <i className="ns9-heart-dot" aria-hidden="true">{PfSvg.heartFilled}</i>
                    <span>Mạng luyện tập</span>
                  </div>
                  <img src="/img/elec/elec-heart-eyes.png" alt="" className="pf-v2-inline-mascot" aria-hidden="true" />
                </div>

                <div className="pf-v2-energy-num-row">
                  <div className="pf-v2-big-num">
                    <strong>{heartsCount}</strong>
                    <span>/ {maxHeartsCount} tim</span>
                  </div>
                  <div className="ns9-hearts-icons" aria-label={`${heartsCount} mạng luyện tập`}>
                    {Array.from({ length: 5 }, (_, i) => {
                      const threshold = Math.round(((i + 1) / 5) * maxHeartsCount);
                      const isFilled = heartsCount >= threshold || (i === 0 && heartsCount > 0);
                      return (
                        <span key={i} className={`ns9-heart-svg ${isFilled ? 'filled' : 'empty'}`} aria-hidden="true">
                          {isFilled ? PfSvg.heartFilled : PfSvg.heartEmpty}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="ns9-hearts-bar">
                  <i style={{ width: `${Math.min(100, Math.max(0, Math.round(((heartsCount || 5) / (maxHeartsCount || 5)) * 100)))}%` }} />
                </div>
              </div>

              {/* Khối 2: Ví ELEC AI Credit (số gọn 1 dòng không rớt chữ) */}
              <div className="pf-v2-energy-box is-credit">
                <div className="pf-v2-energy-top">
                  <div className="pf-v2-energy-title is-blue">
                    {PfSvg.sparkleAi}
                    <span>ELEC AI Credit khả dụng</span>
                  </div>
                  <button
                    type="button"
                    className="pf-v2-topup-chip"
                    onClick={() => {
                      setShowPayment(false);
                      window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
                    }}
                  >
                    + Nạp thêm
                  </button>
                </div>

                <div className="pf-v2-credit-figure">
                  <strong>{credits != null ? credits.toLocaleString('vi-VN') : 0}</strong>
                  <span>Credit AI</span>
                </div>

                <div className="ns9-credit-quota-bar">
                  <i style={{ width: credits != null && credits > 0 ? `${Math.min(100, Math.max(8, Math.round((Math.log10(credits + 1) / 7) * 100)))}%` : '0%' }} />
                </div>
              </div>

              {/* Khối 3: Trạm Năng Lượng Bé Elec (lấp đầy cân đối & hữu ích) */}
              <div className="pf-v2-coach-box">
                <img
                  src="/img/elec/elec-super-saiyan.png"
                  alt="Bé Elec tiếp năng lượng"
                  className="pf-v2-coach-mascot"
                  draggable={false}
                />
                <div className="pf-v2-coach-body">
                  <strong>Trạm năng lượng sẵn sàng!</strong>
                  <p>
                    {heartsCount >= maxHeartsCount
                      ? 'Tim đã đầy 100% — thử sức ngay 1 đề chuẩn cấu trúc để ghi điểm ELO nhé!'
                      : 'Hỏi Gia sư AI hoặc ôn Sổ lỗi sai để củng cố kiến thức ngay hôm nay.'}
                  </p>
                  <div className="pf-v2-coach-links">
                    <a href="#virtual-exams" className="pf-v2-mini-link is-blue">Phòng thi ảo →</a>
                    <a href="#ai" className="pf-v2-mini-link">Hỏi ELEC AI →</a>
                  </div>
                </div>
              </div>
            </article>

            {/* ── THẺ 3: LỊCH DUY TRÌ CHUỖI HỌC TẬP (SINH ĐỘNG & CÓ LINH VẬT) ── */}
            <article className="pf-v2-card pf-v2-streak-card">
              <img
                src={currentStreak > 0 ? '/img/elec/elec-fighting.png' : '/img/elec/elec-wink.png'}
                alt=""
                className="pf-v2-corner-mascot"
                aria-hidden="true"
              />
              <div className="pf-v2-card-head is-with-corner">
                <div className="pf-v2-card-title-row">
                  <span className="pf-v2-card-kicker">THÓI QUEN MỖI NGÀY</span>
                  <h3>Chuỗi ngày học</h3>
                </div>
                <span className="pf-m-cal-streak-tag">
                  <span className="pf-m-cal-fire-ico" aria-hidden="true">{PfSvg.flame}</span>
                  <span>{currentStreak} ngày liên tiếp</span>
                </span>
              </div>

              <div className="pf-v2-cal-wrap">
                <div className="pf-m-cal-weekdays">
                  <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>
                </div>

                <div className="pf-m-cal-grid">
                  {calendarDays.map((c, i) => (
                    <div
                      key={i}
                      className={`pf-m-cal-day ${c.empty ? 'empty' : ''} ${c.hasStreak ? 'has-streak' : ''} ${c.isToday ? 'is-today' : ''}`}
                    >
                      {c.day && <span>{c.day}</span>}
                      {c.hasStreak && (
                        <span className="pf-m-cal-fire-dot" aria-hidden="true">
                          {PfSvg.flame}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Khối mục tiêu chuỗi + Bé Elec cổ vũ */}
              {(() => {
                const nextGoal = currentStreak < 7 ? 7 : currentStreak < 14 ? 14 : 30;
                const pct = Math.min(100, Math.round((currentStreak / nextGoal) * 100));
                return (
                  <div className="pf-v2-streak-foot">
                    <img
                      src={currentStreak >= 3 ? '/img/elec/elec-happy.png' : '/img/elec/elec-hello.png'}
                      alt="Bé Elec giữ chuỗi ngày học"
                      className="pf-v2-streak-mascot"
                      draggable={false}
                    />
                    <div className="pf-v2-streak-meta">
                      <div className="pf-v2-streak-goal-row">
                        <strong>Mục tiêu mốc {nextGoal} ngày</strong>
                        <span>{currentStreak}/{nextGoal} ngày</span>
                      </div>
                      <div className="pf-v2-streak-bar">
                        <i style={{ width: `${Math.max(6, pct)}%` }} />
                      </div>
                      <small>
                        {currentStreak === 0
                          ? 'Hoàn thành 1 bài luyện nhỏ hôm nay để thắp lửa chuỗi đầu tiên!'
                          : `Giữ nhịp tuyệt vời! Còn ${Math.max(0, nextGoal - currentStreak)} ngày nữa là chạm mốc!`}
                      </small>
                    </div>
                  </div>
                );
              })()}
            </article>

            {/* Thẻ 4 (Full-span): Nhập mã kích hoạt (+15 điểm / lượt) */}
            <article className="ns9-sub-card ns9-sub-code s9-hm365-fullspan">
              <h2 className="ns9-sub-card-title">Mã kích hoạt</h2>
              <p className="ns9-sub-code-sub">
                Nhập mã quà tặng hoặc key kích hoạt từ Admin (Ví dụ mã thưởng Credit: <b>ELEC15</b>)
              </p>

              <form className="ns9-sub-code-form" onSubmit={handleRedeemCode}>
                <input
                  type="text"
                  value={activationInput}
                  onChange={(e) => setActivationInput(e.target.value)}
                  placeholder="Nhập mã quà tặng hoặc key kích hoạt"
                  aria-label="Nhập mã kích hoạt"
                />
                <button type="submit">Kiểm tra</button>
              </form>
            </article>

            {/* Thẻ 5 (Full-span): Hồ sơ Năng lực 6 trục + Thẻ Học Bá (.png) + Bản đồ nhiệt 26 tuần */}
            <div ref={abilityHubRef} id="pf-ability-hub-anchor" className="s9-hm365-fullspan">
              <StudentAbilityHub
                uid={uid || 'guest'}
                displayName={user?.displayName || name || 'Học sinh ELEC AI'}
                streakDays={currentStreak}
              />
            </div>
            <div className="s9-hm365-fullspan">
              <ActivityHeatmap365 uid={uid || 'guest'} streakDays={currentStreak} />
            </div>
          </div>
        </>
      )}

      {/* ============================================================
         4B. TAB RIÊNG "GÓI CỦA TÔI" — KHÔNG VƯỚNG HỒ SƠ, CHIA ĐỀU 3 CỘT GIÁ
         ============================================================ */}
      {tab === 'vip' && (
        <div className="ns9-myplan-shell">
          <div className="ns9-myplan-topbar">
            <div className="ns9-myplan-topbar-l">
              <button
                type="button"
                className="ns9-myplan-back-btn"
                onClick={() => selectTab('overview')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Quay lại hồ sơ</span>
              </button>
              <span className="ns9-myplan-page-badge">Gói của tôi</span>
            </div>

            <div className="ns9-myplan-status-pills">
              <div className={`ns9-myplan-status-pill ${ent.hasVipAccess ? 'is-active' : 'is-free'}`}>
                <span className="ns9-myplan-dot" aria-hidden="true" />
                <strong>{ent.hasVipAccess ? `${effectivePlanName} đang hoạt động` : 'Gói Free (0đ)'}</strong>
                {ent.hasVipAccess && pro?.daysLeft != null && (
                  <span className="ns9-myplan-meta">· Còn {pro.daysLeft.toLocaleString('vi-VN')} ngày</span>
                )}
                {ent.hasVipAccess && pro?.expiry && (
                  <span className="ns9-myplan-meta">· Hạn {new Date(pro.expiry).toLocaleDateString('vi-VN')}</span>
                )}
                {isTeacher && pro?.pro?.key && (
                  <code className="ns9-myplan-key">{pro.pro.key}</code>
                )}
              </div>

              <button
                type="button"
                className="ns9-myplan-credit-pill"
                onClick={() => {
                  setShowPayment(false);
                  window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
                }}
                title="Bấm để nạp thêm ELEC AI Credit"
              >
                {PfSvg.bolt}
                <span>{credits != null ? credits.toLocaleString('vi-VN') : 0} Credit</span>
              </button>
            </div>
          </div>

          <SubscriptionTiers
            lockedRole={isTeacherAccount ? 'teacher' : 'student'}
            isCurrentVip={ent.hasVipAccess}
            onRedeemVoucher={async (code) => {
              const res = await redeemActivationCode(uid, code);
              if (res?.ok) {
                setSubQuota(getSubscriptionAndQuota(uid));
                setSyncTick((n) => n + 1);
                if (typeof pro?.refresh === 'function') pro.refresh();
                return { ok: true, text: res.message || 'Kích hoạt mã thành công!' };
              }
              return { ok: false, text: res?.message || 'Mã không hợp lệ hoặc đã sử dụng.' };
            }}
            onUpgrade={(pkg) => {
              window.dispatchEvent(new CustomEvent('elec-close-credit-topup'));
              setCustomPkg({ ...pkg, lockedRole: isTeacherAccount ? 'teacher' : 'student' });
              setShowPayment(true);
            }}
          />
        </div>
      )}

      {/* ============================================================
         5. TAB 2: THÀNH TÍCH (ACHIEVEMENTS)
         ============================================================ */}
      {tab === 'achievements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <StudentAbilityHub
            uid={uid || 'guest'}
            displayName={user?.displayName || name || 'Học sinh ELEC AI'}
            streakDays={currentStreak}
          />
          <ProfileAchievements />
          <ProfileStats />
          <ActivityHeatmap365 uid={uid || 'guest'} streakDays={currentStreak} />
        </div>
      )}

      {/* ============================================================
         6. TAB 3: LỚP HỌC & BẠN BÈ (CLASSROOM)
         ============================================================ */}
      {tab === 'classroom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Lớp học đang tham gia */}
          <div className="pf-m-card">
            <h3 className="pf-m-card-title">
              {PfSvg.gradCap}
              <span>Lớp học của bạn ({classes.length})</span>
            </h3>

            {classes.length === 0 ? (
              <div className="pf-m-empty">
                <p>Bạn chưa tham gia lớp học nào. Hãy dán mã lớp hoặc link mời từ thầy cô tại mục Lớp học!</p>
                <a href="#my-classes" className="pf-m-btn primary" style={{ textDecoration: 'none' }}>
                  Tham gia lớp học ngay →
                </a>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {classes.map((cls) => (
                  <div key={cls.id} className="pf-m-class-card">
                    <div className="pf-m-class-info">
                      <b>{cls.name}</b>
                      <small>Giáo viên: {cls.teacherName || 'Thầy cô'} · {cls.studentsCount || 0} học sinh</small>
                    </div>
                    <a href="#my-classes" className="pf-m-btn" style={{ padding: '6px 10px', fontSize: '0.78rem' }}>
                      Phòng chat lớp →
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chuỗi Bạn bè */}
          <div className="pf-m-card">
            <h3 className="pf-m-card-title">
              {PfSvg.users}
              <span>Chuỗi bạn bè học tập ({friends.length})</span>
            </h3>

            {friends.length === 0 ? (
              <div className="pf-m-empty">
                <p>Chưa có bạn bè kết nối. Hãy kết bạn với bạn cùng lớp trong khung chat cộng đồng hoặc phòng chat lớp!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {friends.map((f) => (
                  <div key={f.uid || f.id} className="pf-m-friend-item">
                    <div className="pf-m-friend-left">
                      <StudentAvatar uid={f.uid || f.id} name={f.displayName} photoURL={f.photoURL} size={36} />
                      <div className="pf-m-friend-name">
                        <b>{f.displayName || 'Bạn học'}</b>
                        <small style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {PfSvg.flame} Chuỗi {f.streakCount || 0} ngày
                        </small>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="pf-m-nudge-btn"
                        onClick={() => handleNudge(f)}
                      >
                        {nudgedFriends[f.uid || f.id] ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {PfSvg.check} Đã nhắc
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {PfSvg.flame} Nhắc bạn
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Giáo viên PRO */}
          {(isTeacher || user?.role === 'teacher') && (
            <div className="pf-m-card">
              <TeacherProPanel />
            </div>
          )}
        </div>
      )}

      {/* ============================================================
         7. TAB 4: HOẠT ĐỘNG / LỊCH SỬ (HISTORY)
         ============================================================ */}
      {tab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Sub-filter selector */}
          <div className="pf-m-card" style={{ padding: '10px 14px' }}>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none' }}>
              {[
                ['all', 'Tất cả'],
                ['exam', 'Đề thi thử'],
                ['roadmap', 'Lộ trình'],
                ['fav', `Đề yêu thích (${favExamsList.length})`],
              ].map(([fId, fLabel]) => (
                <button
                  key={fId}
                  type="button"
                  className={`pf-m-tab-btn ${historyFilter === fId ? 'on' : ''}`}
                  onClick={() => setHistoryFilter(fId)}
                >
                  {fLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Danh sách đề yêu thích */}
          {(historyFilter === 'all' || historyFilter === 'fav') && favExamsList.length > 0 && (
            <div className="pf-m-card">
              <h3 className="pf-m-card-title">
                {PfSvg.bookmark}
                <span>Đề yêu thích đã lưu ({favExamsList.length})</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {favExamsList.map((ex) => (
                  <div key={ex.id} className="pf-m-exam-item">
                    <div className="pf-m-exam-title">
                      <b>{ex.title}</b>
                      <small>{ex.examType} · {ex.questionCount} câu · {ex.durationMinutes} phút</small>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <a href="#quiz" className="pf-m-exam-cta">Làm đề</a>
                      <button
                        type="button"
                        className="pf-m-btn"
                        style={{ padding: '5px 8px', fontSize: '0.72rem' }}
                        onClick={() => setFavIds(toggleFavoriteExamId(uid, ex.id))}
                      >
                        Bỏ lưu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lịch sử đề thi thử Phòng thi ảo */}
          {(historyFilter === 'all' || historyFilter === 'exam') && (
            <div className="pf-m-card">
              <h3 className="pf-m-card-title">
                {PfSvg.history}
                <span>Lịch sử đề thi Phòng thi ảo ({examHistory.length})</span>
              </h3>

              {examHistory.length === 0 ? (
                <div className="pf-m-empty">
                  <p>Bạn chưa thi thử đề nào. Hãy vào Phòng thi ảo làm bài để ghi nhận điểm số!</p>
                  <a href="#quiz" className="pf-m-btn primary" style={{ textDecoration: 'none' }}>
                    Vào Phòng thi ảo →
                  </a>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {examHistory.map((h) => (
                    <div key={h.id} className="pf-m-exam-item">
                      <div className="pf-m-exam-title">
                        <b>{h.examTitle}</b>
                        <small>Đúng {h.correct}/{h.total} câu · {new Date(h.at).toLocaleDateString('vi-VN')}</small>
                      </div>
                      <strong style={{ fontSize: '1.1rem', color: '#10b981' }}>{h.score10}đ</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Lịch sử lộ trình chuyên đề */}
          {(historyFilter === 'all' || historyFilter === 'roadmap') && (
            <div className="pf-m-card">
              <h3 className="pf-m-card-title">
                {PfSvg.doc}
                <span>Phiên ôn luyện Chuyên đề ({roadmapSessions.length})</span>
              </h3>

              {roadmapSessions.length === 0 ? (
                <div className="pf-m-empty">
                  <p>Chưa có phiên luyện chuyên đề. Khám phá Lộ trình để ôn luyện theo chương!</p>
                  <a href="#roadmap" className="pf-m-btn primary" style={{ textDecoration: 'none' }}>
                    Mở Lộ trình học tập →
                  </a>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {roadmapSessions.map((s) => (
                    <div key={s.id} className="pf-m-exam-item">
                      <div className="pf-m-exam-title">
                        <b>Chuyên đề: {s.topicId}</b>
                        <small>Đúng {s.correct}/{s.total} câu · {new Date(s.at).toLocaleDateString('vi-VN')}</small>
                      </div>
                      <strong style={{ fontSize: '1rem', color: '#2f6bff' }}>
                        {Math.round(((s.correct || 0) / Math.max(1, s.total || 1)) * 100)}%
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

            {/* ============================================================
         8. TAB 5: CHỈNH SỬA HỒ SƠ & CÀI ĐẶT (CHUẨN 100% ẢNH 1)
         ============================================================ */}
      {tab === 'settings' && (
        <ProfileEditSection
          onBack={() => selectTab('overview')}
          onOpenAvatarModal={() => setAvatarMenuOpen(true)}
          initialSubTab={readSubTabFromHash()}
          subQuota={subQuota}
          identCode={identCode}
          reports={reports}
          onAddReport={addUserReport}
          onRefreshData={() => {
            setSubQuota(getSubscriptionAndQuota(uid));
            setReports(getUserReports(uid));
          }}
        />
      )}

      {/* ============================================================
         MODAL / ACTION SHEET ĐỔI ẢNH ĐẠI DIỆN
         ============================================================ */}
      {avatarMenuOpen && (
        <div className="pf-m-modal-backdrop" onClick={() => setAvatarMenuOpen(false)}>
          <div className="pf-m-avatar-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="pf-m-sheet-head">
              <h3>Đổi ảnh đại diện</h3>
              <button
                type="button"
                className="pf-m-sheet-close"
                onClick={() => setAvatarMenuOpen(false)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="pf-m-btn primary"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <IcoCamera size={16} />
                <span>{uploading ? 'Đang tải ảnh lên…' : 'Chọn ảnh từ thư viện thiết bị'}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handleUpload(f);
                }}
              />

              <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: 10 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--mut)' }}>
                  Hoặc chọn màu ảnh đại diện:
                </span>
                <div className="pf-m-swatches">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`pf-m-swatch ${c === color ? 'active' : ''}`}
                      style={{ background: c }}
                      onClick={() => {
                        pickColor(c);
                        setAvatarMenuOpen(false);
                      }}
                      aria-label={`Chọn màu ${c}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
         MODAL NÂNG CẤP GÓI / THANH TOÁN QR
         ============================================================ */}
      {showPayment && (
        <div className="pf-modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="pf-modal-close"
              onClick={() => setShowPayment(false)}
              aria-label="Đóng"
            >
              ×
            </button>
            <PaymentPanel
              identCode={identCode}
              userId={uid}
              lockedRole={isTeacherAccount ? 'teacher' : 'student'}
              onPaymentSuccess={handlePaymentSuccess}
              onCheckStatus={handleCheckPaymentStatus}
              onClose={() => setShowPayment(false)}
              customPackage={customPkg}
            />
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận Đăng xuất */}
      <dialog ref={dlg} className="pf-dialog" onClose={() => setAskLogout(false)} onClick={(e) => e.target === dlg.current && setAskLogout(false)}>
        <h3>Đăng xuất?</h3>
        <p>Tài khoản <b>{display || email}</b> sẽ thoát khỏi thiết bị này.</p>
        <div className="pf-actions flat">
          <button type="button" className="pf-btn" onClick={() => setAskLogout(false)}>Ở lại</button>
          <button type="button" className="pf-btn danger" onClick={logout}>Đăng xuất</button>
        </div>
      </dialog>
    </section>
  );
}
