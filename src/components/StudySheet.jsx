/* ============================================================
   StudySheet.jsx — Ngăn kéo Menu 3 gạch chuẩn Mobile App (ELEC AI)
   Chứa đầy đủ: Hồ sơ & Mục tiêu NV1 · Chuỗi & Credit · Khám phá ·
   Toàn bộ Tiện ích & Công cụ KHTN · Tài khoản (Đổi Sáng/Tối, Cài đặt, Đăng xuất)
   ============================================================ */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { useLiveStreak } from '../hooks.js';
import { loadTargetUniversity } from '../lib/studentAnalytics.js';
import {
  IconHome, IconMicroscope, IconScale, IconTimer, IconCalendar,
  IconNote, IconTarget, IconQuiz, IconGamepad, IconCalc,
  IconAtom, IconChart, IconClose, IconLogout, IconRobot,
} from './Icons.jsx';
import UserAvatar from './UserAvatar.jsx';
import '../styles/mobile-drawer-v2.css';

const MAIN_LINKS = [
  { id: 'home', label: 'Trang chủ', Icon: IconHome },
  { id: 'virtual-exams', label: 'Phòng thi ảo', Icon: IconQuiz },
  { id: 'ai', label: 'ELEC AI Studio', Icon: IconRobot },
  { id: 'roadmap', label: 'Lộ trình KHTN', Icon: IconTarget },
];

const TOOL_LINKS = [
  { id: 'doc-studio', label: 'AI Doc Studio', Icon: IconNote },
  { id: 'notebook', label: 'Sổ tay lỗi sai', Icon: IconNote },
  { id: 'table', label: 'Bảng tuần hoàn 118 NT', Icon: IconAtom },
  { id: 'formulas', label: 'Công thức KHTN', Icon: IconCalc },
  { id: 'balance', label: 'Cân bằng PTHH', Icon: IconScale },
  { id: 'analyze', label: 'Phân tích hợp chất', Icon: IconMicroscope },
  { id: 'casio', label: 'Máy tính fx-580VN X', Icon: IconCalc },
  { id: 'physics-lab', label: 'Phòng Lab Vật lí Ảo', Icon: IconMicroscope },
  { id: 'biology-lab', label: 'Phòng Lab Sinh học 3D', Icon: IconMicroscope },
  { id: 'sim-lab', label: 'Mô phỏng Lý & Sinh', Icon: IconMicroscope },
  { id: 'chalkboard', label: 'Bảng phấn 3D', Icon: IconScale },
  { id: 'admission', label: 'Tra cứu điểm chuẩn ĐH', Icon: IconTarget },
  { id: '/baoelec/', label: 'Báo Tuyển sinh (105 ĐH)', Icon: IconTarget },
  { id: 'career', label: 'Hướng nghiệp AI', Icon: IconTarget },
  { id: 'grade', label: 'Tính điểm xét tuyển', Icon: IconCalc },
  { id: 'pomodoro', label: 'Clock Hub · Pomodoro', Icon: IconTimer },
  { id: 'schedule', label: 'Thời khóa biểu', Icon: IconCalendar },
  { id: 'stats', label: 'Thống kê năng lực', Icon: IconChart },
  { id: 'leaderboard', label: 'Bảng xếp hạng', Icon: IconChart },
  { id: 'games', label: 'Trò chơi Khoa học', Icon: IconGamepad },
];

function fmtCredit(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  return n.toLocaleString('vi-VN');
}

export default function StudySheet({
  open,
  onClose,
  theme = 'light',
  onToggleTheme,
  credits = null,
  isAdmin = false,
  isTeacher = false,
}) {
  const { user, logout } = useAuth();
  const { count: streakDays = 0 } = useLiveStreak() || {};

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const uid = user?.uid || 'guest';
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Học sinh ELEC AI';
  const nv1 = loadTargetUniversity(uid);

  const go = (hash) => {
    if (typeof hash === 'string' && hash.startsWith('/')) {
      onClose();
      window.location.href = hash;
      return;
    }
    window.location.hash = hash;
    onClose();
  };

  return createPortal(
    <div className="mdr-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Menu điều hướng ELEC AI">
      <aside className="mdr-drawer" onClick={(e) => e.stopPropagation()}>
        {/* 1. HEADER: Logo ELEC AI + Nút đóng X */}
        <header className="mdr-head">
          <a href="#home" className="mdr-brand" onClick={onClose}>
            <img src="/img/logo.png" alt="ELEC AI" className="mdr-logo" />
            <span className="mdr-wordmark">
              <b>ELEC</b>
              <i>AI</i>
            </span>
          </a>
          <button type="button" className="mdr-close" onClick={onClose} aria-label="Đóng menu">
            <IconClose size={18} />
          </button>
        </header>

        {/* 2. BODY CUỘN MƯỢT */}
        <div className="mdr-body">
          {/* Hồ sơ người dùng + Mục tiêu */}
          <div className="mdr-profile" onClick={() => go('profile')}>
            <UserAvatar user={user} size={46} />
            <div className="mdr-profile-info">
              <strong>{displayName}</strong>
              <small>{user?.email || 'Tài khoản ELEC AI'}</small>
              {nv1 && (
                <span className="mdr-nv1-pill">
                  Mục tiêu: {nv1.code} · {nv1.major}
                </span>
              )}
            </div>
          </div>

          {/* Thanh chỉ số Chuỗi + Credit */}
          <div className="mdr-stats-pill">
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new CustomEvent('elec-open-streak-modal'));
              }}
            >
              <span className="mdr-stat-val">{streakDays}</span>
              <span className="mdr-stat-lbl">Chuỗi ngày</span>
            </button>
            <i className="mdr-stat-div" />
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new CustomEvent('elec-open-credit-topup'));
              }}
            >
              <span className="mdr-stat-val is-cobalt">{fmtCredit(credits)}</span>
              <span className="mdr-stat-lbl">ELEC Credit</span>
            </button>
          </div>

          {/* Mục KHÁM PHÁ */}
          <div className="mdr-section">
            <div className="mdr-kicker">KHÁM PHÁ</div>
            {MAIN_LINKS.map(({ id, label, Icon }) => (
              <button key={id} type="button" className="mdr-item" onClick={() => go(id)}>
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              className="mdr-item"
              onClick={() => go(isTeacher ? 'classroom' : 'my-classes')}
            >
              <IconQuiz size={18} />
              <span>{isTeacher ? 'Quản lý lớp (GV)' : 'Lớp học của tôi'}</span>
            </button>
          </div>

          {/* Mục TIỆN ÍCH & CÔNG CỤ */}
          <div className="mdr-section">
            <div className="mdr-kicker">TIỆN ÍCH & CÔNG CỤ</div>
            {TOOL_LINKS.map(({ id, label, Icon }) => (
              <button key={id} type="button" className="mdr-item" onClick={() => go(id)}>
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Mục TÀI KHOẢN */}
          <div className="mdr-section">
            <div className="mdr-kicker">TÀI KHOẢN</div>
            <button type="button" className="mdr-item" onClick={() => go('profile')}>
              <IconTarget size={17} />
              <span>Hồ sơ cá nhân</span>
            </button>
            <button
              type="button"
              className="mdr-item"
              onClick={() => {
                onToggleTheme?.();
              }}
            >
              <IconTimer size={17} />
              <span>Giao diện: {theme === 'dark' ? 'Tối (nhấn đổi Sáng)' : 'Sáng (nhấn đổi Tối)'}</span>
            </button>
            <button type="button" className="mdr-item" onClick={() => go('settings')}>
              <IconScale size={17} />
              <span>Cài đặt ứng dụng</span>
            </button>
            {isAdmin && (
              <button type="button" className="mdr-item is-accent" onClick={() => go('admin')}>
                <IconChart size={17} />
                <span>Trang Quản trị (Admin)</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. FOOTER CỐ ĐỊNH: Chuỗi + Đăng xuất */}
        <footer className="mdr-foot">
          <span className="mdr-foot-streak">Chuỗi: {streakDays} ngày</span>
          <button
            type="button"
            className="mdr-logout-btn"
            onClick={() => {
              onClose();
              logout?.();
            }}
          >
            <IconLogout size={16} />
            <span>Đăng xuất</span>
          </button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
