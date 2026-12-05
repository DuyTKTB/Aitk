import { motion } from 'motion/react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useLiveStreak } from '../hooks.js';
import UserProfileNavDropdown from './UserProfileNavDropdown.jsx';
import NavNotificationPopover from './NavNotificationPopover.jsx';
import { LOGO_GLIDE_TRANSITION, useElecIntro } from './ElecIntroLoader.jsx';
import '../styles/nav-dropdowns.css';

function formatCompactCredits(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 10_000) return `${Math.round(num / 1_000)}k`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

const SUBPAGE_TITLES = {
  'table': 'Bảng tuần hoàn IUPAC',
  'physics-lab': 'Phòng Lab Vật lí Ảo',
  'biology-lab': 'Phòng Lab Sinh học (20 Lab)',
  'sim-lab': 'Lab Mô phỏng Lý & Sinh',
  'chalkboard': 'Bảng phấn 3D & Voice AI',
  'notebook': 'Sổ tay lỗi sai & Đề 5 Phút',
  'admission': 'Điểm chuẩn & Độ vừa sức',
  'career': 'Hướng nghiệp AI (RIASEC)',
  'doc-studio': 'AI Doc Studio',
  'formulas': 'Sổ tay Công thức KHTN',
  'balance': 'Cân bằng PTHH',
  'analyze': 'Phân tích Hợp chất',
  'pomodoro': 'Đồng hồ Pomodoro & Thi',
  'schedule': 'Thời khóa biểu KHTN',
  'stats': 'Thống kê Năng lực Elo',
  'grade': 'Tính điểm Xét tuyển ĐH',
  'notes': 'Ghi chú học tập',
  'games': 'Trò chơi Khoa học',
  'profile': 'Hồ sơ cá nhân',
  'settings': 'Cài đặt ứng dụng',
  'leaderboard': 'Bảng xếp hạng Toàn quốc',
  'feedback': 'Góp ý & Báo lỗi',
  'tools': 'Kho công cụ KHTN',
  'exam': 'Đếm ngược Kỳ thi THPT',
  'casio': 'Máy tính Casio 580',
  'casio580': 'Máy tính Casio 580',
  'my-classes': 'Lớp học của tôi',
};

const MAIN_TAB_PAGES = new Set([
  '',
  'home',
  'virtual-exams',
  'quiz',
  'roadmap',
  'classroom',
  'my-classes',
]);

const SUBJECT_STRIP_PAGES = new Set([
  '',
  'home',
  'virtual-exams',
  'quiz',
  'roadmap',
  'formulas',
  'notebook',
]);

/* ============================================================
   MOBILE HEADER — chỉ hiện trên mobile (< 768px)
   Chuẩn Native iOS / Super-App:
     - Màn hình chính (Main Tabs): [Logo]   [Chuỗi] [XP] [Chat] [Tìm] [Avatar]
     - Màn hình con (Sub-screens): [< Quay lại]   [Tên màn hình]   [Tiện ích] [AI]
     - Thanh chọn môn Segmented Control: chỉ hiện ở các màn hình học tập KHTN
   ============================================================ */
export default function MobileHeader({ page, theme, userRole = 'student', isPro = false, credits, onSearch, onToggleTheme, onMenu, agentOpen = false, onToggleAgent }) {
  const { user, logout } = useAuth();
  const { count: streakCount, isToday: hasStreakToday } = useLiveStreak();
  const { playing: introPlaying } = useElecIntro();
  const isTeacher = Boolean(isPro || userRole === 'teacher');

  const cleanPage = (page || 'home').split('?')[0];
  const isMainTab = MAIN_TAB_PAGES.has(cleanPage);
  const showSubjectStrip = SUBJECT_STRIP_PAGES.has(cleanPage);
  const subpageTitle = SUBPAGE_TITLES[cleanPage]
    || (cleanPage.startsWith('games/') ? 'Trò chơi Khoa học' : null)
    || (cleanPage.startsWith('truong/') ? 'Chi tiết Trường Đại học' : null)
    || 'Tiện ích ELEC AI';

  const handleBack = () => {
    if (window.history.length > 2) {
      window.history.back();
    } else {
      window.location.hash = '#home';
    }
  };

  return (
    <div className="mhead-sticky-container">
      {isMainTab ? (
        <header className="mhead-bar" style={{ display: 'flex' }}>
          {/* ----- BÊN TRÁI: Logo ELEC AI to rõ nét ----- */}
          <a href="#home" className="mhead-logo mhead-logo-rich" aria-label="Trang chủ ELEC AI">
            {!introPlaying && (
              <motion.div
                layoutId="elec-brand-logo"
                transition={{ layout: LOGO_GLIDE_TRANSITION }}
                className="nav-logo-motion-wrap"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <img src="/img/logo.png" alt="ELEC AI" className="mhead-logo-img" />
                <span className="mhead-brand-wordmark">
                  <b>ELEC</b>
                  <i>AI</i>
                </span>
              </motion.div>
            )}
          </a>

          {/* ----- BÊN PHẢI TỐI GIẢN: Nút ELEC AI Agent + Nút Menu 3 gạch (chứa toàn bộ tiện ích & tài khoản) ----- */}
          <div className="mhead-right">
            {onToggleAgent && (
              <button
                type="button"
                className={`mhead-btn mhead-agent-btn ${agentOpen ? 'is-open' : ''}`}
                onClick={onToggleAgent}
                aria-label="Mở trợ lý ELEC AI Agent"
                title="Mở trợ lý ELEC AI Agent"
              >
                <img src="/img/elec/elec-happy.png" alt="ELEC AI" width={22} height={22} style={{ width: 22, height: 22, objectFit: 'contain' }} draggable={false} />
              </button>
            )}

            <button
              type="button"
              className="mhead-hamburger-btn"
              onClick={onMenu}
              aria-label="Mở menu điều hướng & tiện ích"
              title="Menu & Tiện ích"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            </button>
          </div>
        </header>
      ) : (
        /* ----- CHẾ ĐỘ NATIVE SUB-SCREEN NAVIGATION BAR ----- */
        <header className="mhead-bar mhead-subpage-bar" style={{ display: 'flex' }}>
          <button
            type="button"
            className="mhead-back-btn"
            onClick={handleBack}
            aria-label="Quay lại"
          >
            <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m12.5 5-5 5 5 5" />
            </svg>
            <span>Quay lại</span>
          </button>

          <h1 className="mhead-subpage-title">{subpageTitle}</h1>

          <div className="mhead-subpage-actions">
            {onToggleAgent && (
              <button
                type="button"
                className={`mhead-btn mhead-agent-btn ${agentOpen ? 'is-open' : ''}`}
                onClick={onToggleAgent}
                aria-label="Mở trợ lý ELEC AI Agent"
                title="Mở trợ lý ELEC AI Agent"
              >
                <img src="/img/elec/elec-happy.png" alt="ELEC AI" width={20} height={20} style={{ width: 20, height: 20, objectFit: 'contain' }} draggable={false} />
              </button>
            )}
            {typeof onMenu === 'function' && (
              <button
                type="button"
                className="mhead-hamburger-btn"
                onClick={onMenu}
                aria-label="Mở menu tiện ích"
                title="Menu & Tiện ích"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              </button>
            )}
          </div>
        </header>
      )}
    </div>
  );
}
