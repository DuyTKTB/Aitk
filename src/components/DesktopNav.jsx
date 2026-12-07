import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useLiveStreak } from '../hooks.js';
import UserProfileNavDropdown from './UserProfileNavDropdown.jsx';
import StudyGoalNavDropdown from './aspiration/StudyGoalNavDropdown.jsx';
import NavCreditPopover from './NavCreditPopover.jsx';
import NavStreakPopover from './NavStreakPopover.jsx';
import NavNotificationPopover from './NavNotificationPopover.jsx';
import { LOGO_GLIDE_TRANSITION, useElecIntro } from './ElecIntroLoader.jsx';
import { AquariumThemeToggle, NavSpotlightBeam } from './ElecEffectsKit.jsx';
import '../styles/nav-dropdowns.css';
import '../styles/nav-redesign-v2.css';
import {
  IconHome,
  IconElecAiGlass,
  IconExamClipboard,
  IconRoadmap,
  IconGradCap,
  IconGridTools,
  IconSparklesGlass,
  IconChalkboard3D,
  IconDocStudio,
  IconErrorNotebook,
  IconAdmissionNews,
  IconCareerCompass,
  IconChart,
  IconAtom,
  IconFlask,
  IconPhysics,
  IconDna,
  IconProjectile,
  IconCircuit,
  IconOptics,
  IconWaveSim,
  IconPendulum,
  IconHeart,
  IconCalc,
  IconMicroscope,
  IconScale,
  IconTimer,
  IconCalendar,
  IconTarget,
  IconGamepad,
  IconTools,
} from './Icons.jsx';

const NavNotchEar = ({ side = 'left' }) => (
  <svg
    className={`nav-notch-ear is-${side}`}
    width="22"
    height="22"
    viewBox="0 0 22 22"
    fill="none"
    style={{ overflow: 'visible' }}
    aria-hidden="true"
  >
    <path
      d={
        side === 'left'
          ? 'M23 -1 H0 V0 C12.15 0 22 9.85 22 22 H23 V-1 Z'
          : 'M-1 -1 H22 V0 C9.85 0 0 9.85 0 22 H-1 V-1 Z'
      }
      fill="var(--notch-bg)"
    />
    <path
      d={
        side === 'left'
          ? 'M0 0.5 C11.9 0.5 21.5 10.1 21.5 22'
          : 'M22 0.5 C10.1 0.5 0.5 10.1 0.5 22'
      }
      stroke="var(--notch-border)"
      strokeWidth="1"
    />
  </svg>
);

/* ============ CUSTOM FROSTED OCEAN GLASS NAV ICONS ============ */
const NavIconHome = ({ size = 18 }) => <IconHome size={size} />;

const NavIconExam = ({ size = 18 }) => <IconExamClipboard size={size} />;

const NavIconAi = ({ size = 20 }) => <IconElecAiGlass size={size} />;

const NavIconRoadmap = ({ size = 18 }) => <IconRoadmap size={size} />;

const IconClass = ({ size = 18, className = '' }) => <IconGradCap size={size} className={className} />;

const NavIconGridTools = ({ size = 18 }) => <IconGridTools size={size} />;

const IconSearch = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={`anim-ico-svg anim-ico-search ${className}`} aria-hidden="true">
    <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
  </svg>
);

const IconArrow = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
    className={`anim-ico-svg anim-ico-arrow ${className}`} aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const IconDash = ({ size = 16, className = '' }) => <IconGridTools size={size} className={className} />;

/* ============ CÔNG CỤ PHÂN CHIA THEO TỆP MÔN KHTN ============ */
export const SUBJECT_TOOL_GROUPS = [
  {
    id: 'hoa',
    title: 'Môn Hóa học',
    badge: 'Tệp Hóa học',
    color: '#0284c7',
    tintBg: 'rgba(2, 132, 199, 0.1)',
    tintText: '#0284c7',
    Icon: IconFlask,
    description: 'Bảng tuần hoàn tương tác, cân bằng PTHH đại số, phân tích chất & công thức Hóa',
    tools: [
      {
        id: 'table',
        name: 'Bảng tuần hoàn IUPAC',
        desc: '118 nguyên tố tương tác, cấu hình electron & độ âm điện',
        Icon: IconAtom,
        href: '#table',
      },
      {
        id: 'balance',
        name: 'Cân bằng PTHH',
        desc: 'Cân bằng phương trình hóa học bằng đại số & bảo toàn',
        Icon: IconScale,
        href: '#balance',
      },
      {
        id: 'analyze',
        name: 'Phân tích & Tra cứu',
        desc: 'Nhận diện chất, phản ứng hóa học & hiện tượng thực tế',
        Icon: IconMicroscope,
        href: '#analyze',
      },
      {
        id: 'formulas',
        name: 'Sổ tay công thức Hóa',
        desc: 'Nồng độ mol, bảo toàn khối lượng, mol e, pH dung dịch',
        Icon: IconCalc,
        href: '#formulas',
      },
    ],
  },
  {
    id: 'ly',
    title: 'Môn Vật lí',
    badge: 'Tệp Vật lí',
    color: '#2f6bff',
    tintBg: 'rgba(47, 107, 255, 0.1)',
    tintText: '#1d4ed8',
    Icon: IconPhysics,
    description: 'Phòng thí nghiệm Vật lí ảo 7 mô phỏng (Ném xiên, Mạch điện, Quang hình, Sóng 2D, Con lắc kép, Olympiad) & Sổ công thức GDPT 2018',
    tools: [
      {
        id: 'physics-lab',
        sim: 'projectile',
        name: 'Mô phỏng Chuyển động Ném xiên',
        desc: 'Quỹ đạo parabol, vectơ (vx, vy), so sánh góc 30°–60° & lực cản',
        Icon: IconProjectile,
        href: '#physics-lab?sim=projectile',
      },
      {
        id: 'physics-lab',
        sim: 'circuit',
        name: 'Lắp ráp & Tính toán Mạch điện DC',
        desc: 'Nối tiếp, song song, hỗn hợp, Định luật Ôm toàn mạch & khóa K',
        Icon: IconCircuit,
        href: '#physics-lab?sim=circuit',
      },
      {
        id: 'physics-lab',
        sim: 'optics',
        name: 'Quang hình: Khúc xạ & Thấu kính',
        desc: 'Vẽ 3 tia qua thấu kính hội tụ/phân kì, Snell & Phản xạ toàn phần',
        Icon: IconOptics,
        href: '#physics-lab?sim=optics',
      },
      {
        id: 'physics-lab',
        sim: 'wave',
        name: 'Mô phỏng Sóng 2D & Giao thoa',
        desc: 'Bể sóng 2 chiều thời gian thực, cùng pha/ngược pha & đếm cực đại',
        Icon: IconWaveSim,
        href: '#physics-lab?sim=wave',
      },
      {
        id: 'physics-lab',
        sim: 'mechanics',
        name: 'Cơ học 2D & Bảo toàn Động lượng',
        desc: 'Kéo thả bắn bi, va chạm đàn hồi Newton, va chạm mềm & không trọng lực',
        Icon: IconPhysics,
        href: '#physics-lab?sim=mechanics',
      },
      {
        id: 'physics-lab',
        sim: 'pendulum',
        name: 'Con lắc kép & Hỗn loạn (RK4)',
        desc: 'Tích phân Runge-Kutta bậc 4 & chế độ Hiệu ứng Cánh bướm lệch 0,1°',
        Icon: IconPendulum,
        href: '#physics-lab?sim=pendulum',
      },
      {
        id: 'physics-lab',
        sim: 'olympiad',
        name: 'Thí nghiệm Lớp 8–12 & Olympiad',
        desc: 'Đo g con lắc đơn, đặc tuyến U–I hồi quy R² & Lực đẩy Archimedes',
        Icon: IconChart,
        href: '#physics-lab?sim=olympiad',
      },
      {
        id: 'sim-lab',
        name: 'Mô phỏng Mạch RLC & Sóng Y-âng',
        desc: 'Kéo thanh trượt R-L-C-f, xem giản đồ Fresnel & vân giao thoa trực tiếp',
        Icon: IconMicroscope,
        href: '#sim-lab',
      },
      {
        id: 'formulas',
        name: 'Sổ tay công thức Vật lí',
        desc: 'Vật lí Nhiệt 12, Khí lí tưởng, Từ trường, Hạt nhân & Dao động sóng',
        Icon: IconCalc,
        href: '#formulas',
      },
      {
        id: 'ai',
        name: 'Máy tính & Giải bài tập Vật lí',
        desc: 'Tính chu kỳ, trở kháng RLC, năng lượng dao động cùng AI',
        Icon: IconElecAiGlass,
        href: '#ai',
      },
    ],
  },
  {
    id: 'sinh',
    title: 'Môn Sinh học',
    badge: 'Tệp Sinh học · 20 Lab',
    color: '#2f6bff',
    tintBg: 'rgba(47, 107, 255, 0.1)',
    tintText: '#1d4ed8',
    Icon: IconDna,
    description: '20 Mô phỏng Sinh học 2D/3D: Tế bào, Di truyền phân tử, Giải phẫu người 3D, Sinh thái & Kính hiển vi',
    gridCols: 2,
    tools: [
      {
        id: 'biology-lab',
        name: 'Phòng Lab Sinh học Ảo (20 Mô phỏng)',
        desc: 'Tế bào 3D, Nguyên phân, Quang hợp, DNA 3D, Mendel, Giải phẫu người 3D, SIR & Kính hiển vi',
        Icon: IconDna,
        href: '#biology-lab',
      },
      {
        id: 'biology-lab-atlas',
        name: 'Giải phẫu Cơ thể người & Tim 3D',
        desc: 'Tách lớp cơ, xương, thần kinh, tuần hoàn tim 3D, hô hấp phế nang & cung phản xạ',
        Icon: IconHeart,
        href: '#biology-lab?sim=human-atlas',
      },
      {
        id: 'biology-lab-microscope',
        name: 'Kính hiển vi ảo & Bàn thí nghiệm Sinh',
        desc: 'Soi 8 tiêu bản 40×–1000×, thí nghiệm Biuret, Enzyme Catalase, Co nguyên sinh (Xuất Excel/PDF)',
        Icon: IconMicroscope,
        href: '#biology-lab?sim=microscope',
      },
      {
        id: 'formulas',
        name: 'Sổ tay công thức Sinh học',
        desc: 'Tính số nu A-T-G-X, liên kết hiđrô, phiên mã mRNA, dịch mã & di truyền quần thể',
        Icon: IconCalc,
        href: '#formulas',
      },
      {
        id: 'ai',
        name: 'Trợ lý Di truyền & Men-đen',
        desc: 'Giải bài tập lai Men-đen, tương tác gen & sinh thái học cùng Bé ELEC AI',
        Icon: IconElecAiGlass,
        href: '#ai',
      },
      {
        id: 'notebook',
        name: 'Sổ tay bẫy lý thuyết Sinh',
        desc: 'Ghi chú câu sai, bẫy trắc nghiệm di truyền học, sinh lý & sinh thái',
        Icon: IconErrorNotebook,
        href: '#notebook',
      },
    ],
  },
  {
    id: 'suite',
    title: 'KHTN & Học tập thông minh',
    badge: 'Tệp KHTN',
    color: '#2563eb',
    tintBg: 'rgba(37, 99, 235, 0.1)',
    tintText: '#2563eb',
    Icon: IconSparklesGlass,
    description: 'Bộ công cụ học tập thông minh: Bảng phấn 3D, AI Doc Studio, Sổ tay lỗi sai & Định hướng đại học',
    gridCols: 2,
    tools: [
      {
        id: 'chalkboard',
        name: 'Bảng phấn 3D & Voice Tutor',
        desc: 'Mô phỏng không gian & vấn đáp giọng nói',
        Icon: IconChalkboard3D,
        href: '#chalkboard',
      },
      {
        id: 'doc-studio',
        name: 'AI Doc Studio',
        desc: 'Tóm tắt PDF/Word & tạo đề tự động',
        Icon: IconDocStudio,
        href: '#doc-studio',
      },
      {
        id: 'notebook',
        name: 'Sổ tay lỗi sai & Vá lỗi 5p',
        desc: 'Lưu câu sai & tạo đề vá lỗ hổng cấp tốc',
        Icon: IconErrorNotebook,
        href: '#notebook',
      },
      {
        id: 'admission',
        name: 'Điểm chuẩn & Nguyện vọng',
        desc: 'Đo độ vừa sức khối A00, B00, A01, D07',
        Icon: IconTarget,
        href: '#admission',
      },
      {
        id: 'baoelec',
        name: 'Báo Tuyển sinh (105 ĐH)',
        desc: 'Điểm chuẩn, đề án & học phí đại học 2026',
        Icon: IconAdmissionNews,
        href: '/baoelec/',
      },
      {
        id: 'career',
        name: 'Hướng nghiệp AI (RIASEC)',
        desc: 'Trắc nghiệm tính cách & gợi ý ngành học',
        Icon: IconCareerCompass,
        href: '#career',
      },
      {
        id: 'pomodoro',
        name: 'Clock Hub (Pomodoro)',
        desc: 'Hẹn giờ tập trung 25/5 & đếm ngược ngày thi',
        Icon: IconTimer,
        href: '#pomodoro',
      },
      {
        id: 'schedule',
        name: 'Thời khóa biểu KHTN',
        desc: 'Lập kế hoạch phân bổ Lý - Hóa - Sinh',
        Icon: IconCalendar,
        href: '#schedule',
      },
      {
        id: 'stats',
        name: 'Thống kê năng lực & Elo',
        desc: 'Phân tích điểm dự đoán theo từng môn',
        Icon: IconChart,
        href: '#stats',
      },
      {
        id: 'games',
        name: 'Trò chơi Khoa học',
        desc: 'Đấu trí phản xạ kiến thức KHTN',
        Icon: IconGamepad,
        href: '#games',
      },
    ],
  },
];

const FOLDER_TABS = [
  { id: 'suite', label: 'Tiện ích Học tập', Icon: IconSparklesGlass, color: '#2f6bff' },
  { id: 'hoa', label: 'Môn Hóa học', Icon: IconFlask, color: '#2f6bff' },
  { id: 'ly', label: 'Môn Vật lí', Icon: IconPhysics, color: '#2f6bff' },
  { id: 'sinh', label: 'Môn Sinh học', Icon: IconDna, color: '#2f6bff' },
];

const ALL_TOOL_IDS = SUBJECT_TOOL_GROUPS.flatMap((g) => g.tools.map((t) => t.id));

export default function DesktopNav({
  page,
  theme,
  scrolled,
  isAdmin,
  isPro,
  userRole,
  credits,
  toolOpen: toolOpenProp,
  onToolOpen,
  navRef,
  onSearch,
  onToggleTheme,
  onLogout,
  agentOpen = false,
  onToggleAgent,
}) {
  const [localToolOpen, setLocalToolOpen] = useState(false);
  const [toolFolder, setToolFolder] = useState('suite');
  const [toolSearch, setToolSearch] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const localRef = useRef(null);
  const navLinksRef = useRef(null);
  const toolOpen = toolOpenProp !== undefined ? toolOpenProp : localToolOpen;
  const setToolOpen = onToolOpen || setLocalToolOpen;
  const wrapRef = navRef || localRef;
  const { user, isLoggedIn } = useAuth();
  const { count: streakCount, isToday: hasStreakToday } = useLiveStreak();
  const { playing: introPlaying } = useElecIntro();


  useEffect(() => {
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setToolOpen(false);
        setMoreOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setToolOpen(false);
        setMoreOpen(false);
      }
    };
    const onCloseOthers = (e) => {
      if (e.detail?.except !== 'tools') setToolOpen(false);
      if (e.detail?.except !== 'more') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('elec-close-nav-dropdowns', onCloseOthers);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('elec-close-nav-dropdowns', onCloseOthers);
    };
  }, []);

  const toggleToolsMenu = () => {
    const next = !toolOpen;
    if (next) {
      window.dispatchEvent(new CustomEvent('elec-close-nav-dropdowns', { detail: { except: 'tools' } }));
      setToolSearch('');
    }
    setToolOpen(next);
  };

  const toggleMoreMenu = () => {
    const next = !moreOpen;
    if (next) {
      window.dispatchEvent(new CustomEvent('elec-close-nav-dropdowns', { detail: { except: 'more' } }));
    }
    setMoreOpen(next);
  };

  const normalizedToolSearch = toolSearch.trim().toLowerCase();
  const matchedToolsAcrossFolders = normalizedToolSearch
    ? SUBJECT_TOOL_GROUPS.flatMap((g) =>
        g.tools
          .filter(
            (t) =>
              t.name.toLowerCase().includes(normalizedToolSearch) ||
              t.desc.toLowerCase().includes(normalizedToolSearch) ||
              g.title.toLowerCase().includes(normalizedToolSearch)
          )
          .map((t) => ({ ...t, tintBg: g.tintBg, tintText: g.tintText }))
      )
    : null;

  const isTeacher = Boolean(isPro || userRole === 'teacher');
  const isStudent = userRole === 'student';

  return (
    <div className={'nav-wrap' + (scrolled ? ' scrolled' : '')} ref={wrapRef}>
      <div className="nav-top-canopy" aria-hidden="true" />
      <nav className="nav-apple" aria-label="Điều hướng chính">
        {/* ============ CỤM TRÁI: CÁNH NOTCH TRÁI — LOGO + MỤC TIÊU ============ */}
        <div className="nav-left-cluster">
          <a className="nav-logo" href="#home" aria-label="Trang chủ ELEC AI">
            {!introPlaying && (
              <motion.div
                layoutId="elec-brand-logo"
                transition={{ layout: LOGO_GLIDE_TRANSITION }}
                className="nav-logo-motion-wrap"
              >
                <img
                  src="/img/logo.png"
                  alt=""
                  className="nav-logo-img"
                />
              </motion.div>
            )}
            <span className="nav-brand-wordmark" aria-hidden="true">
              <span className="nav-bw-elec">ELEC</span>
              <span className="nav-bw-ai">AI</span>
            </span>
          </a>

          <span className="nav-zone-divider" aria-hidden="true" />

          {/* Context Switcher phẳng chuẩn Linear: Thi THPTQG · Chọn NV */}
          <StudyGoalNavDropdown uid={user?.uid} autoOpenForNewStudent={false} />
          <NavNotchEar side="right" />
        </div>

        {/* ============ CỤM GIỮA: ORGANIC CENTER NOTCH BRIDGE — 6 MỤC CHÍNH ============ */}
        <div className="nav-center-notch">
          <NavNotchEar side="left" />
          <div className="nav-links" ref={navLinksRef}>
          <NavSpotlightBeam containerRef={navLinksRef} activeKey={page} />
          {/* 1. Trang chủ */}
          <a
            href="#home"
            className={'nav-item' + (page === 'home' ? ' active' : '')}
          >
            <span className="nav-ico"><NavIconHome size={18} /></span>
            <span className="nav-label">Trang chủ</span>
          </a>

          {/* 2. Phòng thi ảo — hiệu ứng icon & chữ lấp lánh + chấm live cam chuẩn 9study */}
          <a
            href="#virtual-exams"
            className={'nav-item ns9-nav-virtual-exam' + (page === 'quiz' || page === 'virtual-exams' ? ' active' : '')}
          >
            <span className="nav-ico ns9-vex-nav-ico">
              <NavIconExam size={18} />
              <svg className="ns9-vex-glint ns9-vex-glint-1" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </svg>
              <svg className="ns9-vex-glint ns9-vex-glint-2" width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
              </svg>
            </span>
            <span className="nav-label ns9-vex-nav-label">Phòng thi ảo</span>
            <span className="nav-live-dot" aria-hidden="true" />
          </a>

          {/* 3. Trợ lý AI KHTN (Custom Ocean Glass ELEC AI Brand Icon) */}
          <a
            href="#ai"
            className={'nav-item' + (page === 'ai' ? ' active' : '')}
            title="Trợ lý AI giải bài tập Lý - Hóa - Sinh & Chấm nháp viết tay"
          >
            <span className="nav-ico"><NavIconAi size={20} /></span>
            <span className="nav-label">ELEC AI</span>
          </a>

          {/* 4. Lộ trình */}
          <a
            href="#roadmap"
            className={'nav-item nav-item-collapsible' + (page === 'roadmap' ? ' active' : '')}
          >
            <span className="nav-ico"><NavIconRoadmap size={18} /></span>
            <span className="nav-label">Lộ trình</span>
          </a>

          {/* 5. Lớp học */}
          {isTeacher ? (
            <a
              href="#classroom"
              className={'nav-item nav-item-collapsible' + (page === 'classroom' ? ' active' : '')}
            >
              <span className="nav-ico"><IconClass size={18} /></span>
              <span className="nav-label">Quản lý lớp</span>
            </a>
          ) : (
            <a
              href="#my-classes"
              className={'nav-item nav-item-collapsible' + (page === 'my-classes' || page === 'classroom' ? ' active' : '')}
            >
              <span className="nav-ico"><IconClass size={18} /></span>
              <span className="nav-label">Lớp học</span>
            </a>
          )}

          {/* Menu gộp Tablet (768px–1080px): chống tràn ngang 100% */}
          <div className="nav-more-tablet">
            <button
              type="button"
              className={'nav-item has-drop' + (moreOpen || page === 'roadmap' || page === 'classroom' || page === 'my-classes' ? ' active' : '')}
              onClick={toggleMoreMenu}
              aria-expanded={moreOpen}
              aria-label="Thêm mục điều hướng"
            >
              <span className="nav-label">Thêm</span>
              <svg width="11" height="11" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5.5 7.5 4.5 4.5 4.5-4.5" />
              </svg>
            </button>
            {moreOpen && (
              <div className="nav-more-popover" role="menu">
                <a href="#roadmap" className={page === 'roadmap' ? 'active' : ''} onClick={() => setMoreOpen(false)}>
                  <NavIconRoadmap size={16} /><span>Lộ trình ôn thi</span>
                </a>
                <a
                  href={isTeacher ? '#classroom' : '#my-classes'}
                  className={page === 'classroom' || page === 'my-classes' ? 'active' : ''}
                  onClick={() => setMoreOpen(false)}
                >
                  <IconClass size={16} /><span>{isTeacher ? 'Quản lý lớp' : 'Lớp học'}</span>
                </a>
                <a href="#leaderboard" className={page === 'leaderboard' ? 'active' : ''} onClick={() => setMoreOpen(false)}>
                  <IconChart size={16} /><span>Bảng xếp hạng &amp; Quân đoàn</span>
                </a>
              </div>
            )}
          </div>

          {/* Menu phụ: Gom toàn bộ Công cụ theo từng tệp môn học KHTN */}
          <div className="nav-drop">
            <button
              type="button"
              className={
                'nav-item has-drop' +
                (ALL_TOOL_IDS.includes(page) ? ' active' : '')
              }
              onClick={toggleToolsMenu}
              aria-expanded={toolOpen}
              aria-label="Mở menu Công cụ theo môn Khoa học Tự nhiên"
            >
              <span className="nav-ico"><NavIconGridTools size={18} /></span>
              <span className="nav-label">Công cụ</span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="nav-drop-chevron-svg"
                style={{
                  transition: 'transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1)',
                  transform: toolOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  marginLeft: '1px',
                  opacity: 0.78,
                }}
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {toolOpen && (
              <div className="nav-drop-menu open nav-drop-tools">
                <div className="nav-mega-head">
                  <div className="nav-mega-title-wrap">
                    <h3 className="nav-mega-title">Công cụ Khoa học Tự nhiên</h3>
                  </div>
                  <a href="#tools" className="nav-mega-all" onClick={() => setToolOpen(false)}>
                    <span>Xem tất cả</span>
                    <IconArrow size={13} />
                  </a>
                </div>

                {/* Ô tìm nhanh công cụ */}
                <div className="nav-tools-search-row">
                  <IconSearch size={17} />
                  <input
                    type="text"
                    value={toolSearch}
                    onChange={(e) => setToolSearch(e.target.value)}
                    placeholder="Tìm nhanh công cụ (Ném xiên, Bảng tuần hoàn, Pomodoro, Điểm chuẩn...)"
                    aria-label="Tìm nhanh công cụ"
                  />
                  {toolSearch && (
                    <button
                      type="button"
                      className="nav-tools-search-clear"
                      onClick={() => setToolSearch('')}
                      aria-label="Xóa tìm kiếm"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Thanh tab chọn tệp môn học (Icon Vector thuần nhất) */}
                {!matchedToolsAcrossFolders && (
                  <div className="nav-tools-folder-tabs" role="tablist" aria-label="Chọn tệp môn học">
                    {FOLDER_TABS.map((tab) => {
                      const TabIcon = tab.Icon;
                      const isActive = toolFolder === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`nav-tools-folder-tab ${isActive ? 'is-active' : ''}`}
                          style={{ '--tab-color': tab.color }}
                          onClick={() => setToolFolder(tab.id)}
                        >
                          <TabIcon size={18} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Danh sách công cụ gọn phẳng chuẩn Apple / Linear */}
                <div className="nav-tools-folder-content">
                  {matchedToolsAcrossFolders ? (
                    matchedToolsAcrossFolders.length > 0 ? (
                      <div className="nav-tools-grid-2col">
                        {matchedToolsAcrossFolders.map((tool) => {
                          const ToolIcon = tool.Icon;
                          return (
                            <a
                              key={`${tool.href}-${tool.name}`}
                              href={tool.href}
                              className={`nav-tool-item-bento ${page === tool.id ? 'active' : ''}`}
                              onClick={() => setToolOpen(false)}
                            >
                              <span className="nav-tool-bento-icon" style={{ background: tool.tintBg, color: tool.tintText }}>
                                <ToolIcon size={26} />
                              </span>
                              <span className="nav-tool-bento-info">
                                <span className="nav-tool-bento-title">{tool.name}</span>
                                <span className="nav-tool-bento-desc">{tool.desc}</span>
                              </span>
                            </a>
                          );
                        })}
                      </div>
                    ) : (
                      <p style={{ padding: '14px 6px', margin: 0, fontSize: '0.8rem', opacity: 0.7 }}>
                        Không tìm thấy công cụ nào khớp với &ldquo;{toolSearch}&rdquo;.
                      </p>
                    )
                  ) : (
                    SUBJECT_TOOL_GROUPS.filter((g) => toolFolder === g.id).map((group) => (
                      <div key={group.id} className="nav-tools-folder-section">
                        <div className="nav-tools-grid-2col">
                          {group.tools.map((tool) => {
                            const ToolIcon = tool.Icon;
                            const currentHash = typeof window !== 'undefined' ? window.location.hash : '';
                            const isToolActive = tool.sim
                              ? page === tool.id && currentHash.includes(`sim=${tool.sim}`)
                              : page === tool.id;
                            return (
                              <a
                                key={tool.name}
                                href={tool.href}
                                className={`nav-tool-item-bento ${isToolActive ? 'active' : ''}`}
                                onClick={() => setToolOpen(false)}
                              >
                                <span
                                  className="nav-tool-bento-icon"
                                  style={{ background: group.tintBg, color: group.tintText }}
                                >
                                  <ToolIcon size={26} />
                                </span>
                                <span className="nav-tool-bento-info">
                                  <span className="nav-tool-bento-title">{tool.name}</span>
                                  <span className="nav-tool-bento-desc">{tool.desc}</span>
                                </span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="nav-mega-foot">
                  <span className="nav-mega-copy">© 2026 ELEC Science AI · Bản quyền Nguyễn Thế Duy (Duy TK)</span>
                  {isAdmin && (
                    <a href="#admin" className="nav-mega-admin" onClick={() => setToolOpen(false)}>
                      <IconDash size={17} /> Quản trị
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
          </div>
          <NavNotchEar side="right" />
        </div>

        {/* ============ CỤM PHẢI TỐI GIẢN (1 MÀU CHỦ ĐẠO ROYAL COBALT) ============ */}
        <div className="nav-actions nav-right-cutout">
          <NavNotchEar side="left" />
          <div className="nav-status-hud">
            <NavStreakPopover
              userId={user?.uid}
              streakCount={streakCount}
              hasStreakToday={hasStreakToday}
            />

            {credits != null && (
              <NavCreditPopover userId={user?.uid} credits={credits} />
            )}
          </div>

          <div className="nav-actions-icons-cluster">
            {/* 1. Nút Đổi Sáng / Tối tối giản chuẩn Apple / Linear */}
            <button
              type="button"
              className="nav-action-icon-btn nav-theme-clean-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={theme === 'dark' ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
            >
              {theme === 'dark' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {/* 2. Trung tâm Thông báo */}
            <NavNotificationPopover />

            {/* 3. Nút bật / tắt thanh Trợ lý ELEC AI Agent */}
            {onToggleAgent && (
              <button
                type="button"
                className={`nav-elec-agent-btn ${agentOpen ? 'is-open' : ''}`}
                onClick={onToggleAgent}
                aria-pressed={agentOpen}
                title={agentOpen ? 'Thu gọn thanh ELEC AI Agent' : 'Mở thanh trợ lý ELEC AI Agent'}
              >
                <img src="/img/elec/elec-happy.png" alt="" className="nav-elec-agent-ico" draggable={false} />
                <span>ELEC AI</span>
              </button>
            )}
          </div>

          {/* 4. Avatar cá nhân */}
          <UserProfileNavDropdown
            user={user}
            page={page}
            isTeacher={isTeacher}
            onLogout={onLogout}
          />
        </div>
      </nav>

    </div>
  );
}
