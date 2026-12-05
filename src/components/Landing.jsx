import { useEffect, useRef, useState, lazy, Suspense, useCallback } from 'react';
import SiteFooter from './SiteFooter.jsx';
import { ApplePricingSection } from './AppleShowcaseSections.jsx';
import './landing-v3.css';
import './landing-ocean.css';
import './landing-class.css';
import './landing-elec-signature.css';
import { IconDefs, FaqIcon } from './Art3D.jsx';
import { peekPostAuthRedirect } from '../lib/userRole.js';
import {
  OFFICIAL_TUTORIAL_BY_ID,
  OFFICIAL_YOUTUBE_VIDEOS_URL,
  OFFICIAL_TEACHER_ZALO_GROUP_URL,
} from '../lib/youtubeService.js';

const LoginPage = lazy(() => import('./LoginPage.jsx'));

const LOGO_SRC = '/img/logo-96.webp';
const openAuth = (mode = 'login') => { location.hash = mode; };

/* ============================================================
   ICONS
   ============================================================ */
const Ico = ({ size = 18, sw = 1.9, solid = false, children }) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill={solid ? 'currentColor' : 'none'}
    stroke={solid ? 'none' : 'currentColor'}
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  >
    {children}
  </svg>
);
const IcoSend = (p) => <Ico sw={2.3} {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Ico>;
const IcoThink = (p) => <Ico {...p}><path d="M12 3a6 6 0 0 0-3.5 10.9c.4.3.6.7.6 1.2v.9h5.8v-.9c0-.5.2-.9.6-1.2A6 6 0 0 0 12 3z" /><path d="M9.5 19h5M10.5 21.5h3" /></Ico>;
const IcoSpark = (p) => <Ico {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" /></Ico>;
const IcoCamera = (p) => <Ico {...p}><path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" /><circle cx="12" cy="12.5" r="3.5" /></Ico>;
const IcoArrow = (p) => <Ico sw={2} {...p}><path d="M5 12h14M12 5l7 7-7 7" /></Ico>;
const IcoUpRight = (p) => <Ico sw={2.1} {...p}><path d="M7 17 17 7M9 7h8v8" /></Ico>;
const IcoUp = (p) => <Ico sw={2.2} {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Ico>;
const IcoCheck = (p) => <Ico sw={2.5} {...p}><path d="M20 6L9 17l-5-5" /></Ico>;
const IcoClose = (p) => <Ico sw={2.2} {...p}><path d="M18 6L6 18M6 6l12 12" /></Ico>;
const IcoChat = (p) => <Ico sw={2} {...p}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></Ico>;
const IcoBug = (p) => <Ico {...p}><rect x="8" y="6" width="8" height="14" rx="4" /><path d="M9 6V4a3 3 0 0 1 6 0v2M3 13h2M19 13h2M4 19l2-1M18 18l2 1M4 7l2 1M18 8l2-1" /></Ico>;
const IcoBulb = (p) => <Ico {...p}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" /></Ico>;
const IcoStar = (p) => <Ico {...p}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></Ico>;
const IcoPlus = (p) => <Ico sw={2.4} {...p}><path d="M12 5v14M5 12h14" /></Ico>;
const IcoSun = (p) => <Ico {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></Ico>;
const IcoMoon = (p) => <Ico {...p}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></Ico>;
const IcoChev = (p) => <Ico sw={2.3} {...p}><path d="M6 9l6 6 6-6" /></Ico>;
const IcoCal = (p) => <Ico sw={1.9} {...p}><rect x="3" y="4" width="18" height="18" rx="3" /><path d="M16 2v4M8 2v4M3 10h18" /></Ico>;
const IcoVolOn = (p) => <Ico solid {...p}><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" /></Ico>;
const IcoVolOff = (p) => <Ico solid {...p}><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" /></Ico>;

/* ============================================================
   DỮ LIỆU ĐỘC QUYỀN ELEC SCIENCE AI
   ============================================================ */
const TOP_NAV = [
  { label: 'Nổi bật', id: 'el-winners' },
  { label: 'Công cụ', id: 'el-tools', badge: 'Mới' },
  { label: 'Báo Tuyển sinh', href: '/baoelec/' },
  { label: 'Giáo viên', id: 'el-teacher' },
  { label: 'Dấu ấn', id: 'el-proof' },
  { label: 'Video', id: 'lp-video' },
  { label: 'Bảng giá', id: 'el-pricing' },
];

const QUICK_PROMPTS = [
  { label: 'Chụp ảnh giải đề', q: 'Mình sẽ gửi ảnh đề bài, giải từng bước giúp mình nhé', icon: 'cam' },
  { label: 'Cân bằng Fe + HNO₃', q: 'Cân bằng phản ứng Fe + HNO3 loãng sinh NO bằng phương pháp thăng bằng e' },
  { label: 'Mạch RLC cộng hưởng', q: 'Giải nhanh bài toán cộng hưởng điện trong mạch RLC nối tiếp' },
  { label: 'Tính liên kết H của ADN', q: 'Tính số liên kết hiđrô và chiều dài gen ADN lớp 12' },
];

const HERO_SLIDES = [
  {
    id: 'ai',
    eyebrow: 'TRỢ LÝ AI 3 MÔN',
    title: 'ELEC AI Studio — Giải sâu Lý · Hóa · Sinh',
    meta: 'DeepThink · Socratic · Chụp 10 ảnh đề · Chuẩn KaTeX',
    lightImg: '/img/showcase/light-ai-live.jpg',
    darkImg: '/img/showcase/screen-ai.jpg',
    mascot: '/img/elec/elec-wink.png',
    href: '/tro-ly-ai-giai-hoa',
  },
  {
    id: 'exam',
    eyebrow: 'KHẢO THÍ THPTQG 2026',
    title: 'Phòng Thi Ảo Chuẩn Cấu Trúc 3 Phần',
    meta: '62+ bộ đề Trường Chuyên · Chấm lũy tiến 4 ý Đúng/Sai',
    lightImg: '/img/showcase/light-exam-live.jpg',
    darkImg: '/img/showcase/screen-exam.jpg',
    mascot: '/img/elec/elec-fighting.png',
    href: '/phong-thi-ao',
  },
  {
    id: 'docstudio',
    eyebrow: 'NOTEBOOKLM ENGINE',
    title: 'Doc Studio Pro — PDF, Word sang Flashcard',
    meta: 'Tạo Cẩm nang · Sơ đồ tư duy · Thẻ lặp lại FSRS',
    lightImg: '/img/showcase/light-docstudio-live.jpg',
    darkImg: '/img/showcase/screen-docstudio.jpg',
    mascot: '/img/elec/elec-happy.png',
    href: '/ai-doc-studio',
  },
  {
    id: 'teacher',
    eyebrow: 'KHÔNG GIAN GIÁO VIÊN',
    title: 'Trang Chủ Giáo Viên — Tạo Đề AI & Chấm A4 OMR',
    meta: 'Quản lý lớp · Đảo 4 mã đề Word · Phổ điểm Excel',
    lightImg: '/img/showcase/light-teacher-home.jpg',
    darkImg: '/img/showcase/light-teacher-home.jpg',
    mascot: '/img/elec/elec-cool.png',
    href: '#register?role=teacher',
  },
];

const WINNERS_GRID = [
  {
    eyebrow: 'AI GIA SƯ',
    title: 'Trợ lý AI 6 Chế độ Sư phạm',
    by: 'ELEC AI Studio',
    tag: 'PRO',
    mascot: '/img/elec/elec-wink.png',
    lightImg: '/img/showcase/light-ai-live.jpg',
    darkImg: '/img/showcase/screen-ai.jpg',
    href: '/tro-ly-ai-giai-hoa',
  },
  {
    eyebrow: 'PHÒNG THI ẢO',
    title: 'Luyện đề 3 Phần THPTQG & ĐGNL',
    by: 'Khảo thí 2026',
    tag: 'HOT',
    mascot: '/img/elec/elec-fighting.png',
    lightImg: '/img/showcase/light-exam-live.jpg',
    darkImg: '/img/showcase/screen-exam.jpg',
    href: '/phong-thi-ao',
  },
  {
    eyebrow: 'MÔ PHỎNG VẬT LÍ',
    title: '7 Phòng Thí Nghiệm Vật Lí Ảo',
    by: 'RK4 · 60fps',
    tag: 'FREE',
    mascot: '/img/elec/elec-super-saiyan.png',
    lightImg: '/img/showcase/light-physics.jpg',
    darkImg: '/img/showcase/screen-physics.jpg',
    href: '/phong-thi-nghiem-vat-li',
  },
  {
    eyebrow: 'HÓA HỌC IUPAC',
    title: 'Bảng Tuần Hoàn 118 Nguyên Tố',
    by: 'Chuẩn IUPAC',
    tag: 'FREE',
    mascot: '/img/elec/elec-heart-eyes.png',
    lightImg: '/img/showcase/light-table.jpg',
    darkImg: '/img/showcase/screen-table.jpg',
    href: '/bang-tuan-hoan',
  },
];

const TOOL_CARDS = [
  {
    cat: 'HÓA HỌC · GAUSS',
    title: 'Máy Cân Bằng PTHH Tuyến Tính',
    sub: 'Giải hệ ma trận hữu tỉ, bảo toàn nguyên tố hai vế tức thì cho mọi phản ứng phức tạp.',
    metricLabel: 'Chi phí',
    metricVal: 'Miễn phí',
    score: '9.8/10',
    mascot: '/img/elec/elec-think.png',
    lightImg: '/img/showcase/light-balance.jpg',
    darkImg: '/img/showcase/screen-balance.jpg',
    href: '/can-bang-phuong-trinh-hoa-hoc',
  },
  {
    cat: 'NOTEBOOKLM ENGINE',
    title: 'AI Doc Studio — PDF sang Flashcard',
    sub: 'Tải đề cương PDF/Word để tạo Cẩm nang, Mindmap SVG & thẻ nhớ lặp lại FSRS.',
    metricLabel: 'Thuật toán',
    metricVal: 'FSRS 4.5',
    score: '9.7/10',
    mascot: '/img/elec/elec-happy.png',
    lightImg: '/img/showcase/light-docstudio-live.jpg',
    darkImg: '/img/showcase/screen-docstudio.jpg',
    href: '/ai-doc-studio',
  },
  {
    cat: 'TUYỂN SINH ĐH',
    title: 'Tra Cứu Điểm Chuẩn 105+ Đại Học',
    sub: 'So sánh điểm chuẩn 3 năm, ghim Nguyện vọng 1 & dự toán điểm tốt nghiệp 50–50.',
    metricLabel: 'Dữ liệu',
    metricVal: '105+ ĐH',
    score: '9.9/10',
    mascot: '/img/elec/elec-celebrate.png',
    lightImg: '/img/showcase/light-admission.jpg',
    darkImg: '/img/showcase/screen-admission.jpg',
    href: '/tra-cuu-diem-chuan',
  },
];

const DIRECTORY_ROWS = [
  { name: 'Trộn Đề Word 3 Phần & Xuất ZIP A4', cat: 'Giáo viên', badge: '4 mã đề', href: '#register?role=teacher' },
  { name: 'Phòng Coi Thi LIVE & Thống Kê Câu Sai', cat: 'Khảo thí số', badge: 'Real-time', href: '#register?role=teacher' },
  { name: 'Quét Chấm Phiếu OMR A4 Qua Camera', cat: 'Tự động hóa', badge: '0.4s / bài', href: '#register?role=teacher' },
  { name: 'Sổ Tay Câu Sai & Nhắc Ôn Ngắt Quãng', cat: 'Học sinh', badge: 'FSRS', href: '/phong-thi-ao' },
  { name: 'Phòng Lab Vật Lí & Bảng Tuần Hoàn 118', cat: 'Tự học KHTN', badge: 'Miễn phí', href: '/bang-tuan-hoan' },
  { name: 'Hồ Sơ Nhà Sáng Lập & Báo Chí .edu.vn', cat: 'Báo chí', badge: 'HYTV 2026', href: '/nha-sang-lap' },
];

const PRESS_ARTICLES = [
  {
    outlet: 'Đài Truyền hình HYTV',
    outletColor: 'is-blue',
    badge: 'PHÓNG SỰ THỰC TẾ',
    kicker: 'SỞ GD&ĐT HƯNG YÊN · KHỞI NGHIỆP 2026',
    title: 'Đài Truyền hình Hưng Yên phỏng vấn Nhà sáng lập nền tảng học KHTN ELEC Science AI',
    meta: 'Chứng nhận Giải Ba Cuộc thi Khởi nghiệp Tỉnh Hưng Yên · 2026',
    cta: 'Xem phóng sự & hồ sơ HYTV',
    img: '/img/author/nguyen-the-duy-phong-van-hytv-elec-ai-2026.jpg',
    href: '/nha-sang-lap#founder-press',
  },
  {
    outlet: 'THPT Đông Thụy Anh (.edu.vn)',
    outletColor: 'is-emerald',
    badge: '2 BÀI GHI NHẬN',
    kicker: 'CỔNG THÔNG TIN GIÁO DỤC CHÍNH THỐNG',
    title: 'Gian hàng trải nghiệm ELEC AI cùng hệ sinh thái trộn đề Word & chấm phiếu OMR cho giáo viên',
    meta: 'Trình diễn thực tế AI & OMR trước Ban Giám khảo · 2026',
    cta: 'Đọc bài ghi nhận trên .edu.vn',
    img: '/img/author/gian-hang-elec-ai-thpt-dong-thuy-anh-2026.jpg',
    href: '/nha-sang-lap#founder-awards',
  },
];

const EXAM_CARDS = [
  {
    code: 'THPTQG',
    meta: '50 Phút · 3 Phần',
    issuer: 'BỘ GIÁO DỤC & ĐÀO TẠO',
    title: 'Kỳ thi Tốt nghiệp THPT 2026 (Lý · Hóa · Sinh)',
    cta: 'Luyện đề ngay',
    href: '/phong-thi-ao',
  },
  {
    code: 'HSA',
    meta: '150 Câu · 195 Phút',
    issuer: 'ĐHQG HÀ NỘI',
    title: 'Kỳ thi Đánh giá Năng lực ĐHQG Hà Nội (HSA)',
    cta: 'Luyện đề ngay',
    href: '/phong-thi-ao',
  },
  {
    code: 'TSA',
    meta: '100 Điểm · 150 Phút',
    issuer: 'ĐH BÁCH KHOA HÀ NỘI',
    title: 'Kỳ thi Đánh giá Tư duy ĐH Bách Khoa (TSA)',
    cta: 'Luyện đề ngay',
    href: '/phong-thi-ao',
  },
  {
    code: 'V-ACT',
    meta: '120 Câu · 1.200 Điểm',
    issuer: 'ĐHQG TP. HỒ CHÍ MINH',
    title: 'Kỳ thi Đánh giá Năng lực ĐHQG TP.HCM (V-ACT)',
    cta: 'Luyện đề ngay',
    href: '/phong-thi-ao',
  },
  {
    code: 'LAB 60FPS',
    meta: '118 IUPAC · 7 Mô phỏng',
    issuer: 'THỰC HÀNH KHTN MIỄN PHÍ',
    title: 'Bảng Tuần Hoàn, Cân Bằng PTHH & Lab Vật Lí',
    cta: 'Mở công cụ',
    href: '/bang-tuan-hoan',
  },
  {
    code: 'XÉT TUYỂN',
    meta: '105+ Đại học · 50–50',
    issuer: 'TUYỂN SINH ĐẠI HỌC 2026',
    title: 'Tra Cứu Điểm Chuẩn & Tính Điểm Tốt Nghiệp',
    cta: 'Tra cứu ngay',
    href: '/tra-cuu-diem-chuan',
  },
];

const REVIEWS_ROW_1 = [
  {
    name: 'Minh Anh',
    school: 'Lớp 12A1 · Ôn thi khối A00',
    tag: 'Giải đề AI',
    avatar: '/img/elec/elec-wink.png',
    quote: 'Chụp ảnh bài Hóa hữu cơ khó, AI giải từng bước rõ ràng theo đúng chương trình mới, không chỉ quăng mỗi đáp án cuối như chỗ khác.',
  },
  {
    name: 'Thầy Hoàng Nam',
    school: 'Giáo viên Vật lí THPT',
    tag: 'Trộn đề A4',
    avatar: '/img/elec/elec-cool.png',
    quote: 'Tải file Word lên là tự tách chuẩn 3 phần rồi đảo 4 mã đề in A4 trong chưa đầy 1 phút. Quét chấm phiếu OMR bằng điện thoại cực nhanh.',
  },
  {
    name: 'Gia Bảo',
    school: 'Lớp 11 · Chuyên KHTN',
    tag: 'Lab Vật lí',
    avatar: '/img/elec/elec-super-saiyan.png',
    quote: '7 phòng thí nghiệm Vật lí chạy mượt 60fps ngay trên trình duyệt. Kéo thả mạch điện DC và thấu kính hội tụ hiểu bản chất ngay tại chỗ.',
  },
  {
    name: 'Khánh Linh',
    school: 'Lớp 12 · Khối B00',
    tag: 'Phòng thi 3 phần',
    avatar: '/img/elec/elec-heart-eyes.png',
    quote: 'Phòng thi ảo bấm giờ 50 phút, tính điểm lũy tiến 4 ý Đúng/Sai chuẩn Bộ GD. Làm xong lưu thẳng câu sai vào sổ tay FSRS để ôn lại.',
  },
];

const REVIEWS_ROW_2 = [
  {
    name: 'Cô Thu Hà',
    school: 'Tổ trưởng Hóa học THPT',
    tag: 'Giáo viên OMR',
    avatar: '/img/elec/elec-happy.png',
    quote: 'Giao bài online có thống kê câu nào học sinh hay sai nhất để chữa ngay trên lớp. Cả tổ mình dùng miễn phí mà giao diện siêu dễ thao tác.',
  },
  {
    name: 'Đức Huy',
    school: 'Thí sinh ôn thi HSA 2026',
    tag: 'Bảng tuần hoàn',
    avatar: '/img/elec/elec-fighting.png',
    quote: 'Bảng tuần hoàn 118 nguyên tố chuẩn danh pháp IUPAC kèm máy cân bằng phương trình tuyến tính giúp mình tra cực nhanh lúc ôn bài.',
  },
  {
    name: 'Ngọc Mai',
    school: 'Lớp 12 · Dự thi ĐGNL',
    tag: 'AI Doc Studio',
    avatar: '/img/elec/elec-celebrate.png',
    quote: 'Tải file PDF đề cương Sinh học lên AI Doc Studio là ra ngay mindmap tóm tắt và bộ thẻ Flashcard ôn cực vào trước ngày kiểm tra.',
  },
  {
    name: 'Tuấn Kiệt',
    school: 'Lớp 12A3 · Khối A01',
    tag: 'Điểm chuẩn ĐH',
    avatar: '/img/elec/elec-love.png',
    quote: 'Mình hay dùng công cụ tính điểm xét tuyển 50–50 và so sánh điểm chuẩn 3 năm của 105 trường ĐH để đặt mục tiêu nguyện vọng 1.',
  },
];

const CTA_CHECKLIST = [
  'Gia sư AI giải chi tiết Lý · Hóa · Sinh từ ảnh chụp, chuẩn KaTeX',
  'Phòng thi ảo 3 phần bấm giờ thật & chấm lũy tiến Đúng/Sai 2026',
  'Miễn phí Bảng tuần hoàn 118 IUPAC, cân bằng PTHH & 7 Lab Vật lí',
  'Giáo viên tách & đảo 4 mã đề Word A4, quét chấm OMR trong 0.4s',
  'Sổ tay lỗi sai thông minh nhắc ôn tập theo thuật toán FSRS',
];

const FAQS = [
  { cat: 'Cơ bản', icon: 'bulb', q: 'ELEC Science AI (ELEC AI) là gì?', a: 'ELEC Science AI (ELEC AI, tại https://www.elecai.id.vn/) là nền tảng học tập, trợ lý AI giải bài tập từng bước và phòng thi ảo Khoa học Tự nhiên (Vật lí, Hóa học, Sinh học) chuẩn chương trình GDPT 2018 & ĐGNL (HSA, TSA, V-ACT), kèm công cụ giao đề và chấm phiếu OMR cho giáo viên.' },
  { cat: 'Cơ bản', icon: 'bulb', q: 'Ai là nhà sáng lập ELEC AI?', a: 'Nhà sáng lập và phát triển chính của ELEC Science AI là Nguyễn Thế Duy (Tk Media / Duy TK, sinh năm 2010 tại Thái Bình, học sinh Trường THPT Đông Thụy Anh). Dự án đạt Giải Ba Cuộc thi Khởi nghiệp tỉnh Hưng Yên năm 2026, được Đài Truyền hình Hưng Yên (HYTV) phỏng vấn và ghi nhận trên Cổng thông tin Trường THPT Đông Thụy Anh. Xem thêm tại /nha-sang-lap.' },
  { cat: 'Cơ bản', icon: 'bulb', q: 'Học sinh có phải trả phí không?', a: 'Các công cụ cốt lõi đều miễn phí: bảng tuần hoàn, cân bằng PTHH, phòng Lab ảo, quiz, sổ câu sai và tra cứu điểm chuẩn. Gói VIP chỉ dành cho nhu cầu dùng AI chuyên sâu không giới hạn.' },
  { cat: 'AI', icon: 'bot', q: 'AI có giải được bài từ ảnh chụp không?', a: 'Có. Bạn chụp hoặc dán ảnh đề (tối đa 10 ảnh), AI đọc nội dung và giải chi tiết từng bước cho cả 3 môn Vật lí, Hóa học và Sinh học.' },
  { cat: 'Lớp học', icon: 'school', q: 'Giáo viên dùng nền tảng này thế nào?', a: 'Giáo viên tải file Word/PDF để tách đề, đảo mã đề in A4, giao bài online có bấm giờ hoặc quét chấm phiếu OMR trực tiếp.' },
  { cat: 'Cơ bản', icon: 'phone', q: 'Hiệu ứng lăn chuột có làm lag máy yếu không?', a: 'Không. Toàn bộ hiệu ứng lăn chuột đều chạy trên GPU gốc (transform/opacity), không dùng mô hình 3D xoay nặng nên cuộn mượt 60fps trên mọi điện thoại và laptop học sinh.' },
];

const FEEDBACK = [['bug', 'Báo lỗi'], ['idea', 'Góp ý'], ['star', 'Khen ngợi']];

/* ============================================================
   GPU SCROLL CHOREOGRAPHY
   ============================================================ */
function useElecScrollChoreography(rootRef, setActiveSection, setDockVisible) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reveals = Array.from(root.querySelectorAll('[data-reveal]'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => io.observe(el));

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sectionIds = TOP_NAV.filter((n) => n.id).map((n) => n.id);
    const bar = root.querySelector('.el-progress-bar > i');
    const stageEl = root.querySelector('.el-hero-stage');
    let raf = 0;

    const onFrame = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight || 1;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const sp = Math.min(1, Math.max(0, y / maxScroll));

      if (bar) bar.style.transform = `scaleX(${sp.toFixed(4)})`;
      setDockVisible(y > 240);

      if (!reduced && stageEl && y < vh * 1.3) {
        const unfold = Math.min(1, Math.max(0, y / 260));
        stageEl.style.setProperty('--unfold', unfold.toFixed(4));
      }

      let current = sectionIds[0];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= vh * 0.42) current = id;
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(onFrame);
    };

    onFrame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [rootRef, setActiveSection, setDockVisible]);
}

function onCardGlow(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
}

/* ============================================================
   VIDEO TỰ ĐỘNG PHÁT NGAY KHI CUỘN TỚI + CHỌN VIDEO YOUTUBE
   ============================================================ */
function VideoSection() {
  const [mode, setMode] = useState('local'); // 'local' (tự chạy MP4 không quảng cáo) | 'yt'
  const [muted, setMuted] = useState(true);
  const [activeVideoId, setActiveVideoId] = useState(
    OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live']?.videoId || '3C_vBS3oePc'
  );
  const videoRef = useRef(null);
  const sectionRef = useRef(null);

  const featuredVideos = [
    OFFICIAL_TUTORIAL_BY_ID['elec-full-word-dao-de-coi-thi-live'],
    OFFICIAL_TUTORIAL_BY_ID['elec-ai-tao-de-3-phan'],
    OFFICIAL_TUTORIAL_BY_ID['elec-tron-de-word-3-phan'],
    OFFICIAL_TUTORIAL_BY_ID['elec-ai-agent-60s'],
  ].filter(Boolean);

  const featuredLabels = [
    'Đầy đủ 5p25: Word & Coi thi LIVE',
    'AI Tạo đề 3 phần (1p)',
    'Trộn đề Word A4 (1p)',
    'ELEC AI Agent (60s)',
  ];

  const featuredMascots = [
    '/img/elec/elec-celebrate.png',
    '/img/elec/elec-happy.png',
    '/img/elec/elec-cool.png',
    '/img/elec/elec-heart-eyes.png',
  ];

  // Tự động chạy video ngay khi cuộn vào vùng nhìn thấy, tự tạm dừng khi cuộn đi để tiết kiệm pin/GPU
  useEffect(() => {
    const el = sectionRef.current;
    const vid = videoRef.current;
    if (!el || !vid || mode !== 'local') return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const currentVideo = featuredVideos.find((v) => v.videoId === activeVideoId) || featuredVideos[0];

  return (
    <section className="el-sec el-band-surface el-video-curtain" id="lp-video" ref={sectionRef}>
      <div className="el-wrap">
        <div className="el-sec-head" data-reveal>
          <div className="el-head-with-mascot">
            <img src="/img/elec/elec-happy.png" alt="Bé Elec xem video" width={62} height={62} className="el-head-mascot" loading="lazy" />
            <div>
              <span className="el-eyebrow">VIDEO HƯỚNG DẪN TỰ ĐỘNG PHÁT</span>
              <h2>Xem thao tác <span>thực tế A–Z</span>.</h2>
            </div>
          </div>
          <div className="el-vid-links">
            <a href={OFFICIAL_YOUTUBE_VIDEOS_URL} target="_blank" rel="noopener noreferrer" className="el-btn-out">
              YouTube @ELECAI-idvn ↗
            </a>
            <a href={OFFICIAL_TEACHER_ZALO_GROUP_URL} target="_blank" rel="noopener noreferrer" className="el-btn-out">
              Nhóm Zalo GV ↗
            </a>
          </div>
        </div>

        <div className="el-vid-tabs" data-reveal>
          <button
            type="button"
            className={'el-pill-tab' + (mode === 'local' ? ' on' : '')}
            onClick={() => setMode('local')}
          >
            <img src="/img/elec/elec-hello.png" alt="" width={20} height={20} />
            <span>Giới thiệu ELEC AI (Tự phát)</span>
          </button>
          {featuredVideos.map((vid, idx) => {
            const active = mode === 'yt' && currentVideo?.videoId === vid.videoId;
            return (
              <button
                key={vid.videoId}
                type="button"
                className={'el-pill-tab' + (active ? ' on' : '')}
                onClick={() => {
                  setActiveVideoId(vid.videoId);
                  setMode('yt');
                }}
              >
                <img src={featuredMascots[idx % featuredMascots.length]} alt="" width={20} height={20} loading="lazy" />
                <span>{featuredLabels[idx] || vid.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="el-video-stage" data-reveal>
          {mode === 'local' ? (
            <div className="el-auto-video-wrap">
              <video
                ref={videoRef}
                src="/video/ai-intro.mp4"
                poster="https://i.ytimg.com/vi/3C_vBS3oePc/hqdefault.jpg"
                autoPlay
                muted={muted}
                loop
                playsInline
                preload="metadata"
                onError={() => setMode('yt')}
                aria-label="Video giới thiệu ELEC Science AI"
              />
              <div className="el-video-hud">
                <span className="el-vid-live-tag"><i /> Đang tự động phát</span>
                <button type="button" className="el-mute-btn" onClick={toggleMute} aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
                  {muted ? <IcoVolOff size={16} /> : <IcoVolOn size={16} />}
                  <span>{muted ? 'Bật tiếng' : 'Đang bật tiếng'}</span>
                </button>
              </div>
            </div>
          ) : (
            <iframe
              key={currentVideo?.videoId || '3C_vBS3oePc'}
              title={currentVideo?.title || 'Video hướng dẫn ELEC AI'}
              src={`https://www.youtube-nocookie.com/embed/${currentVideo?.videoId || '3C_vBS3oePc'}?rel=0&autoplay=1&mute=1`}
              loading="lazy"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FAQ ITEM (SINGLE-COLUMN EDITORIAL ACCORDION)
   ============================================================ */
function FaqItem({ item, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <article
      className={'el-faq-card' + (open ? ' is-open' : '')}
      itemScope
      itemProp="mainEntity"
      itemType="https://schema.org/Question"
    >
      <button type="button" className="el-faq-trigger" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="el-faq-q" itemProp="name">{item.q}</span>
        <span className="el-faq-chev" aria-hidden="true"><IcoChev size={16} /></span>
      </button>
      <div className="el-faq-body" role="region" itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
        <div className="el-faq-body-inner"><p itemProp="text">{item.a}</p></div>
      </div>
    </article>
  );
}

/* ============================================================
   MAIN LANDING — SIGNATURE ELEC SCIENCE AI
   ============================================================ */
export default function Landing({ theme, onToggleTheme, authOpen, authMode }) {
  const [prompt, setPrompt] = useState('');
  const [ctaPrompt, setCtaPrompt] = useState('');
  const [chatFocus, setChatFocus] = useState(false);
  const [aiMode, setAiMode] = useState('think');
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeSection, setActiveSection] = useState(TOP_NAV[0].id);
  const [dockVisible, setDockVisible] = useState(false);
  const [fbOpen, setFbOpen] = useState(false);
  const [fbSent, setFbSent] = useState(false);
  const [fbType, setFbType] = useState('idea');

  const rootRef = useRef(null);
  const dlg = useRef(null);
  const fbDlg = useRef(null);

  useElecScrollChoreography(rootRef, setActiveSection, setDockVisible);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const t = setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 5200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (authOpen && !d.open) d.showModal();
    if (!authOpen && d.open) d.close();
  }, [authOpen]);

  useEffect(() => {
    const d = fbDlg.current;
    if (!d) return;
    if (fbOpen && !d.open) d.showModal();
    if (!fbOpen && d.open) d.close();
  }, [fbOpen]);

  const ask = useCallback((text) => {
    const q = (typeof text === 'string' ? text : prompt).trim();
    if (q) {
      try {
        localStorage.setItem('cs-ai-pending', JSON.stringify({ text: q, grade: 'Lớp 11', mode: aiMode, t: Date.now() }));
      } catch { /* ignore */ }
    }
    openAuth('login');
  }, [prompt, aiMode]);

  const go = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendFeedback = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const message = String(fd.get('fb-msg') || '').trim();
    const email = String(fd.get('fb-email') || '').trim();
    if (!message) return;
    try {
      import('../data/virtualExamsBank.js')
        .then(({ addUserReport }) => {
          addUserReport('guest', {
            kind: fbType === 'bug' ? 'report' : 'feedback',
            category: fbType || 'idea',
            content: message,
            userEmail: email || 'Khách (Landing)',
            rating: 5,
            submittedAt: Date.now(),
          });
        })
        .catch(() => {});
    } catch { /* ignore */ }
    form.reset();
    setFbSent(true);
    setTimeout(() => { setFbOpen(false); setTimeout(() => setFbSent(false), 300); }, 1400);
  };

  const isDark = theme === 'dark';
  const pickImg = (item) => (isDark ? item.darkImg : item.lightImg);
  const curHero = HERO_SLIDES[heroIdx];
  const prevIdx = (heroIdx + HERO_SLIDES.length - 1) % HERO_SLIDES.length;
  const nextIdx = (heroIdx + 1) % HERO_SLIDES.length;
  const prevHero = HERO_SLIDES[prevIdx];
  const nextHero = HERO_SLIDES[nextIdx];

  return (
    <div className={'lp is-static lp-elec' + (isDark ? ' is-dark' : ' is-light')} ref={rootRef}>
      <IconDefs />

      {/* Thanh tiến độ cuộn bản quyền Electric Cobalt → Cyan */}
      <div className="el-progress-bar" aria-hidden="true"><i /></div>

      {/* ============ 1. FLOATING CAPSULE TOP NAV (ĐẸP, SANG, ĐÚNG LOGO ELEC AI) ============ */}
      <header className="el-nav-wrap">
        <div className="el-nav-pill">
          <a
            href="#home"
            className="el-brand"
            aria-label="ELEC Science AI Trang chủ"
            onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          >
            <img src={LOGO_SRC} alt="ELEC AI" width={34} height={34} />
            <span><b>ELEC</b><em>AI</em></span>
          </a>

          <nav className="el-nav" aria-label="Điều hướng chính">
            {TOP_NAV.map((item) =>
              item.href ? (
                <a key={item.href} href={item.href}>
                  <span>{item.label}</span>
                  {item.badge && <em className="el-nav-badge">{item.badge}</em>}
                </a>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  className={activeSection === item.id ? 'is-on' : ''}
                  onClick={() => go(item.id)}
                >
                  <span>{item.label}</span>
                  {item.badge && <em className="el-nav-badge">{item.badge}</em>}
                </button>
              )
            )}
          </nav>

          <div className="el-h-right">
            <button
              type="button"
              className="el-theme-btn"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={isDark ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối'}
            >
              {isDark ? <IcoSun size={16} /> : <IcoMoon size={16} />}
            </button>
            <a href="#login" className="el-h-link">Đăng nhập</a>
            <a href="#register" className="el-btn-pri">Dùng miễn phí</a>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {/* ============ 2. HERO: CHỮ LẤP LÁNH MÀU CHẠY + LINH VẬT + SÂN KHẤU & KHUNG CHAT NỀN TỐI NỔI BẬT ============ */}
        <section className="el-hero">
          <div className="el-hero-mesh" aria-hidden="true" />
          <div className="el-hero-grid-bg" aria-hidden="true" />

          <div className="el-wrap el-hero-inner">
            {/* CHỮ NỀN KHỔNG LỒ ELEC SCIENCE AI CHẠY MÀU XANH DƯƠNG ĐẶT PHÍA SAU CỬA SỔ CHÍNH */}
            <div className="el-title-row el-title-backdrop el-anim-1">
              <img src="/img/elec/elec-hello.png" alt="Bé Elec chào bạn" width={88} height={88} className="el-hero-mascot is-l" />
              <h1 className="el-giant-title">
                <span className="el-shimmer-text">ELEC SCIENCE AI</span>
              </h1>
              <img src="/img/elec/elec-celebrate.png" alt="Bé Elec vui vẻ" width={88} height={88} className="el-hero-mascot is-r" />
            </div>

            {/* SÂN KHẤU 3 MÀN HÌNH XẾP QUẠT NỔI LÊN TRƯỚC CHỮ NỀN */}
            <div className="el-hero-stage el-anim-3">
              <div className="el-stage-deck">
                {/* Màn hình phụ bên trái phía sau */}
                <button
                  type="button"
                  className="el-stage-wing is-left"
                  onClick={() => setHeroIdx(prevIdx)}
                  aria-label={`Xem màn hình ${prevHero.title}`}
                >
                  <div className="el-wing-chrome" aria-hidden="true">
                    <div className="el-dots"><span /><span /><span /></div>
                    <span>{prevHero.eyebrow}</span>
                  </div>
                  <img
                    key={prevHero.id + '-wl-' + (isDark ? 'd' : 'l')}
                    src={pickImg(prevHero)}
                    alt={prevHero.title}
                  />
                </button>

                {/* Màn hình chính ở giữa */}
                <div className="el-stage-frame">
                <div className="el-stage-chrome" aria-hidden="true">
                  <div className="el-dots"><span /><span /><span /></div>
                  <span className="el-chrome-url">
                    <img src={LOGO_SRC} alt="" width={16} height={16} />
                    elecai.id.vn{curHero.href}
                  </span>
                  <a href={curHero.href} className="el-chrome-open">
                    Mở trang này <IcoUpRight size={13} />
                  </a>
                </div>

                {/* Vùng ảnh sản phẩm sạch đẹp (không bị dải đen cắt ngang chữ) */}
                <a href={curHero.href} className="el-stage-viewport">
                  <img
                    key={curHero.id + '-' + (isDark ? 'd' : 'l')}
                    src={pickImg(curHero)}
                    alt={curHero.title}
                    className="el-stage-img"
                  />
                </a>

                {/* KHU VỰC ĐEN SÂU CHUYÊN NGHIỆP CHỨA KHUNG CHAT AI NỔI BẬT + LINH VẬT */}
                <div className="el-stage-command-deck">
                  <div className="el-deck-meta">
                    <img src={curHero.mascot} alt="Bé Elec" width={46} height={46} className="el-deck-mascot" />
                    <div>
                      <small>{curHero.eyebrow}</small>
                      <strong>{curHero.title}</strong>
                    </div>
                    <a href={curHero.href} className="el-deck-open-btn" aria-label={`Mở ${curHero.title}`}>
                      <span>Trải nghiệm</span>
                      <IcoUpRight size={15} />
                    </a>
                  </div>

                  {/* KHUNG CHAT AI NỀN TỐI ĐẶT TRONG KHU VỰC ĐEN SÂU -> CỰC NỔI BẬT & CHUYÊN NGHIỆP */}
                  <div className={'el-chat-beam' + (chatFocus ? ' is-focus' : '')}>
                    <form
                      className="el-chat-box"
                      onSubmit={(e) => {
                        e.preventDefault();
                        ask(prompt || QUICK_PROMPTS[1].q);
                      }}
                    >
                      <div className="el-chat-top">
                        <img src={LOGO_SRC} alt="" width={28} height={28} className="el-chat-logo" />
                        <textarea
                          rows={1}
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          onFocus={() => setChatFocus(true)}
                          onBlur={() => setChatFocus(false)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              ask();
                            }
                          }}
                          placeholder="Hỏi bất cứ bài Vật lí, Hóa học, Sinh học nào hoặc dán ảnh đề…"
                          aria-label="Nhập câu hỏi cho trợ lý ELEC AI"
                        />
                        <button type="submit" className="el-chat-send">
                          <span>Giải ngay</span>
                          <IcoSend size={14} />
                        </button>
                      </div>

                      <div className="el-chat-bar">
                        <div className="el-chat-modes">
                          <button
                            type="button"
                            className={aiMode === 'think' ? 'on' : ''}
                            onClick={() => setAiMode('think')}
                          >
                            <IcoThink size={14} /> DeepThink
                          </button>
                          <button
                            type="button"
                            className={aiMode === 'socratic' ? 'on' : ''}
                            onClick={() => setAiMode('socratic')}
                          >
                            <IcoSpark size={14} /> Socratic
                          </button>
                          <button
                            type="button"
                            className="is-cam"
                            onClick={() => ask(QUICK_PROMPTS[0].q)}
                          >
                            <IcoCamera size={14} /> Chụp ảnh đề
                          </button>
                        </div>

                        <div className="el-deck-quick">
                          {QUICK_PROMPTS.slice(1).map((c) => (
                            <button key={c.label} type="button" onClick={() => ask(c.q)}>
                              {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
                </div>

                {/* Màn hình phụ bên phải phía sau */}
                <button
                  type="button"
                  className="el-stage-wing is-right"
                  onClick={() => setHeroIdx(nextIdx)}
                  aria-label={`Xem màn hình ${nextHero.title}`}
                >
                  <div className="el-wing-chrome" aria-hidden="true">
                    <div className="el-dots"><span /><span /><span /></div>
                    <span>{nextHero.eyebrow}</span>
                  </div>
                  <img
                    key={nextHero.id + '-wr-' + (isDark ? 'd' : 'l')}
                    src={pickImg(nextHero)}
                    alt={nextHero.title}
                  />
                </button>
              </div>

              {/* 4 Tab chuyển màn hình ngay dưới sân khấu */}
              <div className="el-stage-tabs" role="tablist" aria-label="Chọn màn hình sản phẩm">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={heroIdx === idx}
                    className={'el-stage-tab' + (heroIdx === idx ? ' on' : '')}
                    onClick={() => setHeroIdx(idx)}
                  >
                    <img src={s.mascot} alt="" width={26} height={26} />
                    <div>
                      <span>0{idx + 1}</span>
                      <b>{s.eyebrow}</b>
                    </div>
                    {heroIdx === idx && <i className="el-tab-prog" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============ DẢI CHỮ CHUYỂN ĐỘNG BẢN QUYỀN ELEC (GPU 60FPS) ============ */}
        <div className="el-ticker" aria-hidden="true">
          <div className="el-ticker-track">
            {[0, 1].map((k) => (
              <div key={k} className="el-ticker-group">
                <span>ELEC SCIENCE AI</span><i className="is-cobalt" />
                <span>VẬT LÍ · HÓA HỌC · SINH HỌC</span><i className="is-cyan" />
                <span>PHÒNG THI ẢO 2026</span><i className="is-indigo" />
                <span>118 NGUYÊN TỐ IUPAC</span><i className="is-emerald" />
                <span>7 PHÒNG LAB VẬT LÍ 60FPS</span><i className="is-cobalt" />
                <span>GIẢI BA KHỞI NGHIỆP HƯNG YÊN 2026</span><i className="is-cyan" />
              </div>
            ))}
          </div>
        </div>

        {/* ============ 3. LỚP CHỒNG 1 — PHÂN HỆ TIÊU BIỂU + LINH VẬT BÉ ELEC ============ */}
        <section className="el-sec el-stack-sheet is-sheet-1" id="el-winners">
          <div className="el-wrap">
            <div className="el-sec-head" data-reveal>
              <div className="el-head-with-mascot">
                <img src="/img/elec/elec-super-saiyan.png" alt="Bé Elec siêu năng lượng" width={62} height={62} className="el-head-mascot" loading="lazy" />
                <div>
                  <span className="el-eyebrow">01 / PHÂN HỆ TIÊU BIỂU</span>
                  <h2>Học &amp; Thi <span className="el-shimmer-inline">trực quan</span>.</h2>
                </div>
              </div>
              <p className="el-sec-note">Ảnh chụp thực tế từ web ELEC AI — đồng bộ cả giao diện Sáng &amp; Tối, chạm để mở ngay.</p>
            </div>

            <div className="el-grid-2">
              {WINNERS_GRID.map((card, idx) => (
                <article
                  key={card.title}
                  className="el-winner-card"
                  data-reveal
                  style={{ '--stagger': `${idx * 80}ms` }}
                  onPointerMove={onCardGlow}
                >
                  <a href={card.href} className="el-figure">
                    <img src={pickImg(card)} alt={card.title} loading="lazy" />
                    <div className="el-rollover">
                      <div className="el-roll-meta">
                        <small>{card.eyebrow}</small>
                        <strong>{card.title}</strong>
                      </div>
                      <span className="el-roll-btn" aria-hidden="true"><IcoUpRight size={17} /></span>
                    </div>
                  </a>
                  <div className="el-card-attr">
                    <a href={card.href} className="el-attr-title">{card.title}</a>
                    <span className="el-attr-by">
                      <img src={card.mascot} alt="" width={24} height={24} loading="lazy" />
                      <b>{card.by}</b>
                      <em className={`el-tag-${card.tag.toLowerCase()}`}>{card.tag}</em>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 4. LỚP CHỒNG 2 — 3 CÔNG CỤ CHUYÊN SÂU + LINH VẬT ============ */}
        <section className="el-sec el-stack-sheet is-sheet-2" id="el-tools">
          <div className="el-wrap">
            <div className="el-sec-head" data-reveal>
              <div className="el-head-with-mascot">
                <img src="/img/elec/elec-think.png" alt="Bé Elec tư duy" width={62} height={62} className="el-head-mascot" loading="lazy" />
                <div>
                  <span className="el-eyebrow">02 / HỆ SINH THÁI KHTN</span>
                  <h2>Mở ngay <span className="el-shimmer-inline">trên trình duyệt</span>.</h2>
                </div>
              </div>
              <a href="#register" className="el-link-line">Khám phá toàn bộ 17+ công cụ →</a>
            </div>

            <div className="el-grid-3">
              {TOOL_CARDS.map((c, idx) => (
                <article
                  key={c.title}
                  className="el-tool-card"
                  data-reveal
                  style={{ '--stagger': `${idx * 85}ms` }}
                  onPointerMove={onCardGlow}
                >
                  <a href={c.href} className="el-tc-media">
                    <img src={pickImg(c)} alt={c.title} loading="lazy" />
                    <img src={c.mascot} alt="" width={42} height={42} className="el-tc-mascot" loading="lazy" />
                  </a>
                  <div className="el-tc-body">
                    <span className="el-tc-cat">{c.cat}</span>
                    <h3><a href={c.href}>{c.title}</a></h3>
                    <p>{c.sub}</p>
                  </div>
                  <div className="el-tc-foot">
                    <div>
                      <small>{c.metricLabel}</small>
                      <b>{c.metricVal}</b>
                    </div>
                    <div className="el-score-pill">
                      <small>Đánh giá</small>
                      <strong>{c.score}</strong>
                      <i aria-hidden="true" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 5. LỚP CHỒNG 3 — KHÔNG GIAN GIÁO VIÊN & DIRECTORY CHẤM BI ============ */}
        <section className="el-sec el-stack-sheet is-sheet-3" id="el-teacher">
          <div className="el-wrap">
            <div className="el-center-head" data-reveal>
              <span className="el-eyebrow">03 / KHẢO THÍ SỐ &amp; LỚP HỌC</span>
              <h2 className="el-display-mid">
                ELEC <span className="el-logo-inline"><img src={LOGO_SRC} alt="" width={40} height={40} /></span> GIÁO VIÊN
              </h2>
              <p>Tự động hóa từ tách &amp; trộn đề Word 4 mã A4, coi thi trực tiếp đến quét chấm phiếu OMR camera.</p>
            </div>

            <div className="el-grid-2 el-cobalt-cards">
              <article className="el-spotlight-card is-cobalt" data-reveal onPointerMove={onCardGlow}>
                <div className="el-sc-top">
                  <div>
                    <span className="el-sc-badge">SOẠN &amp; TRỘN ĐỀ</span>
                    <h3>Tách đề Word 3 phần &amp; Đảo 4 mã A4</h3>
                  </div>
                  <div className="el-sc-right-art">
                    <img src="/img/elec/elec-cool.png" alt="Bé Elec Giáo viên" width={54} height={54} loading="lazy" />
                    <div className="el-stat-box">
                      <small>Tốc độ</small>
                      <b>60s</b>
                    </div>
                  </div>
                </div>
                <div className="el-sc-shot">
                  <img src="/img/showcase/light-teacher-home.jpg" alt="Trang chủ Giáo viên — Tạo đề AI, Lớp học & Phổ điểm" loading="lazy" />
                </div>
                <div className="el-sc-foot">
                  <span>Xuất ZIP A4 in ngay · Kèm đáp án &amp; phổ điểm lớp</span>
                  <a href="#register?role=teacher" className="el-sc-btn">Dùng thử →</a>
                </div>
              </article>

              <article className="el-spotlight-card is-indigo" data-reveal style={{ '--stagger': '90ms' }} onPointerMove={onCardGlow}>
                <div className="el-sc-top">
                  <div>
                    <span className="el-sc-badge is-cyan">COI THI &amp; OMR</span>
                    <h3>Giám sát LIVE &amp; Chấm phiếu OMR Camera</h3>
                  </div>
                  <div className="el-sc-right-art">
                    <img src="/img/elec/elec-fighting.png" alt="Bé Elec coi thi" width={54} height={54} loading="lazy" />
                    <div className="el-stat-box">
                      <small>Chấm bài</small>
                      <b>0.4s</b>
                    </div>
                  </div>
                </div>
                <div className="el-sc-shot">
                  <img src="/img/showcase/light-teacher-proctor.jpg" alt="ELEC AI Proctor Studio — Phòng thi trực tuyến & Chấm phiếu A4" loading="lazy" />
                </div>
                <div className="el-sc-foot">
                  <span>Cảnh báo chuyển tab · Xuất bảng điểm Excel</span>
                  <a href="#register?role=teacher" className="el-sc-btn">Tạo lớp học →</a>
                </div>
              </article>
            </div>

            <div className="el-dir-table" data-reveal>
              <div className="el-dir-head">
                <span>Tính năng &amp; Phân hệ</span>
                <span>Phân loại</span>
                <span>Điểm nổi bật</span>
                <span aria-hidden="true" />
              </div>
              {DIRECTORY_ROWS.map((row) => (
                <div key={row.name} className="el-dir-row">
                  <strong>{row.name}</strong>
                  <span className="el-dir-cat">{row.cat}</span>
                  <span className="el-dir-badge">{row.badge}</span>
                  <a href={row.href} className="el-dir-view">Mở ngay →</a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 6. BÁO CHÍ & TRUYỀN THÔNG (EDITORIAL 3-CỘT BẤT ĐỐI XỨNG) ============ */}
        <section className="el-sec el-notebook-canvas" id="el-proof">
          <div className="el-wrap">
            <div className="el-press-head" data-reveal>
              <div>
                <span className="el-eyebrow">04 / BÁO CHÍ &amp; GHI NHẬN CHÍNH THỐNG</span>
                <h2>Truyền thông nói gì về <span className="el-shimmer-inline">ELEC AI</span>?</h2>
              </div>
              <div className="el-press-head-right">
                <p>Ghi nhận chính thức từ Sở GD&amp;ĐT Hưng Yên, Đài Truyền hình HYTV và Cổng thông tin Trường THPT Đông Thụy Anh.</p>
                <span className="el-press-date"><IcoCal size={14} /> Hưng Yên · 2026</span>
              </div>
            </div>

            <div className="el-press-bento">
              {/* Cột trái: Thẻ trích dẫn đậm Navy-Cobalt nổi bật */}
              <article className="el-press-quote" data-reveal>
                <span className="el-quote-mark" aria-hidden="true">”</span>
                <blockquote>
                  “ELEC Science AI ra đời để mọi học sinh THPT đều có thể học Vật lí, Hóa học, Sinh học trực quan bằng AI và phòng thí nghiệm miễn phí — đồng thời giúp thầy cô tiết kiệm 80% thời gian trộn đề, coi thi và chấm bài OMR.”
                </blockquote>
                <div className="el-pq-foot">
                  <img
                    src="/img/author/nguyen-the-duy-giai-ba-khoi-nghiep-hung-yen-2026.jpg"
                    alt="Nguyễn Thế Duy — Nhà sáng lập ELEC Science AI"
                    width={52}
                    height={52}
                    loading="lazy"
                  />
                  <div>
                    <div className="el-pq-name">
                      <strong>Nguyễn Thế Duy</strong>
                      <span>Giải Ba Khởi nghiệp 2026</span>
                    </div>
                    <small>Nhà sáng lập ELEC Science AI · THPT Đông Thụy Anh</small>
                  </div>
                </div>
                <i className="el-pq-bar" aria-hidden="true" />
              </article>

              {/* 2 Cột phải: 2 Thẻ báo chí nền ảnh mờ phía trên + link tròn xanh */}
              {PRESS_ARTICLES.map((art, idx) => (
                <article
                  key={art.outlet}
                  className="el-press-article"
                  data-reveal
                  style={{ '--stagger': `${(idx + 1) * 80}ms` }}
                  onPointerMove={onCardGlow}
                >
                  <div className="el-pa-backdrop" aria-hidden="true">
                    <img src={art.img} alt="" loading="lazy" />
                  </div>
                  <div className="el-pa-top">
                    <span className={`el-pa-outlet ${art.outletColor}`}>{art.outlet}</span>
                    <span className="el-pa-badge">{art.badge}</span>
                  </div>
                  <div className="el-pa-body">
                    <span className="el-pa-kicker">{art.kicker}</span>
                    <h3><a href={art.href}>{art.title}</a></h3>
                    <p>{art.meta}</p>
                  </div>
                  <a href={art.href} className="el-pa-action">
                    <span>{art.cta}</span>
                    <i aria-hidden="true"><IcoUpRight size={15} /></i>
                  </a>
                </article>
              ))}
            </div>

            <div className="el-press-footnote" data-reveal>
              <span>* Toàn bộ chứng nhận, hình ảnh phóng sự HYTV và mã kiểm chứng SHA-256 đều công khai tại <a href="/nha-sang-lap">/nha-sang-lap</a>.</span>
              <code>ID: 2026-HYTV-SOGDDT-ELECAI</code>
            </div>
          </div>
        </section>

        {/* ============ 7. CHINH PHỤC MỌI KỲ THI (LƯỚI 3×2 SẠCH ĐẸP) ============ */}
        <section className="el-sec el-notebook-canvas el-sec-exams" id="el-exams">
          <div className="el-wrap">
            <div className="el-center-head" data-reveal>
              <span className="el-eyebrow">LUYỆN THI &amp; CÔNG CỤ KHTN 2026</span>
              <h2 className="el-h2-clean">Chinh phục mọi kỳ thi cùng <span className="el-shimmer-inline">ELEC AI</span></h2>
              <p>Đề thi bám sát cấu trúc 3 phần Bộ GD&amp;ĐT và các kỳ thi Đánh giá năng lực hàng đầu — chấm tự động và giải chi tiết bằng AI.</p>
            </div>

            <div className="el-exam-grid">
              {EXAM_CARDS.map((ex, idx) => (
                <a
                  key={ex.code}
                  href={ex.href}
                  className="el-exam-card"
                  data-reveal
                  style={{ '--stagger': `${idx * 55}ms` }}
                  onPointerMove={onCardGlow}
                >
                  <div className="el-exam-top">
                    <strong className="el-exam-code">{ex.code}</strong>
                    <span className="el-exam-meta">{ex.meta}</span>
                  </div>
                  <span className="el-exam-issuer">{ex.issuer}</span>
                  <h3>{ex.title}</h3>
                  <span className="el-exam-cta">{ex.cta} <IcoArrow size={14} /></span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 8. HỌC SINH & GIÁO VIÊN NÓI GÌ (MARQUEE 2 HÀNG MƯỢT) ============ */}
        <section className="el-sec el-notebook-canvas el-sec-reviews" id="el-reviews">
          <div className="el-wrap">
            <div className="el-center-head" data-reveal>
              <span className="el-eyebrow">CỘNG ĐỒNG HỌC TẬP KHTN</span>
              <h2 className="el-h2-clean">Học sinh &amp; Giáo viên nói gì về <span className="el-shimmer-inline">ELEC AI</span>?</h2>
              <p>Trải nghiệm thực tế mỗi ngày trong việc giải bài tập, luyện đề 3 phần và chấm thi OMR trên trình duyệt.</p>
            </div>
          </div>

          <div className="el-rv-belt-wrap" aria-label="Đánh giá từ học sinh và giáo viên">
            <div className="el-rv-belt">
              {[0, 1].map((dup) => (
                <div key={dup} className="el-rv-lane" aria-hidden={dup === 1 || undefined}>
                  {REVIEWS_ROW_1.map((rv) => (
                    <article key={`${dup}-${rv.name}`} className="el-review-card">
                      <span className="el-rv-wm" aria-hidden="true">”</span>
                      <div className="el-rv-head">
                        <img src={rv.avatar} alt="" width={40} height={40} loading="lazy" />
                        <div className="el-rv-author">
                          <strong>{rv.name}</strong>
                          <small>{rv.school}</small>
                        </div>
                        <span className="el-rv-tag">{rv.tag}</span>
                      </div>
                      <div className="el-rv-stars" aria-label="5 trên 5 sao">★★★★★</div>
                      <p className="el-rv-quote">“{rv.quote}”</p>
                    </article>
                  ))}
                </div>
              ))}
            </div>

            <div className="el-rv-belt is-rev">
              {[0, 1].map((dup) => (
                <div key={dup} className="el-rv-lane" aria-hidden={dup === 1 || undefined}>
                  {REVIEWS_ROW_2.map((rv) => (
                    <article key={`${dup}-${rv.name}`} className="el-review-card">
                      <span className="el-rv-wm" aria-hidden="true">”</span>
                      <div className="el-rv-head">
                        <img src={rv.avatar} alt="" width={40} height={40} loading="lazy" />
                        <div className="el-rv-author">
                          <strong>{rv.name}</strong>
                          <small>{rv.school}</small>
                        </div>
                        <span className="el-rv-tag">{rv.tag}</span>
                      </div>
                      <div className="el-rv-stars" aria-label="5 trên 5 sao">★★★★★</div>
                      <p className="el-rv-quote">“{rv.quote}”</p>
                    </article>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============ 9. VIDEO TỰ ĐỘNG PHÁT & BẢNG GIÁ ============ */}
        <VideoSection />

        <div id="el-pricing" className="el-pricing-band">
          <ApplePricingSection />
        </div>

        {/* ============ 10. BANNER CTA XANH COBALT KÈM KHUNG CHAT AI TRỰC QUAN + BÉ ELEC ============ */}
        <section className="el-sec el-notebook-canvas el-cta-sec" id="lp-cta">
          <div className="el-wrap">
            <div className="el-cta-banner" data-reveal>
              <div className="el-ctab-left">
                <h2>Học KHTN thông minh hơn cùng ELEC AI</h2>
                <p>Nền tảng kết hợp Gia sư AI giải bài từng bước, phòng thi 3 phần 2026 và hệ sinh thái trộn đề – chấm OMR cho giáo viên.</p>
                <ul className="el-ctab-checks">
                  {CTA_CHECKLIST.map((line) => (
                    <li key={line}>
                      <i aria-hidden="true"><IcoCheck size={12} /></i>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <div className="el-ctab-actions">
                  <a href="#register" className="el-ctab-pri">Trải nghiệm ELEC AI ngay <IcoArrow size={15} /></a>
                  <a href="#register?role=teacher" className="el-ctab-sec">Dành cho Giáo viên →</a>
                </div>
              </div>

              <div className="el-ctab-right">
                <img
                  src="/img/elec/elec-hello.png"
                  alt="Bé Elec trợ lý AI"
                  width={92}
                  height={92}
                  className="el-ctab-peek"
                  loading="lazy"
                />
                <div className="el-ctab-mock">
                  <div className="el-mock-head">
                    <div className="el-mock-brand">
                      <img src={LOGO_SRC} alt="" width={30} height={30} />
                      <div>
                        <strong>Trợ lý ELEC Science AI</strong>
                        <small><i /> Đang trực tuyến</small>
                      </div>
                    </div>
                    <span className="el-mock-pill">DeepThink</span>
                  </div>

                  <div className="el-mock-user">
                    Làm sao cân bằng nhanh phản ứng Fe + HNO₃ loãng tạo khí NO?
                  </div>

                  <div className="el-mock-reply">
                    <strong>ELEC AI hướng dẫn từng bước:</strong>
                    <ol>
                      <li><span>1</span> <b>Thăng bằng e:</b> Fe⁰ → Fe⁺³ (+3e) và N⁺⁵ → N⁺² (−3e).</li>
                      <li><span>2</span> <b>Phương trình:</b> Fe + 4HNO₃ → Fe(NO₃)₃ + NO↑ + 2H₂O.</li>
                      <li><span>3</span> <b>Mẹo kiểm tra:</b> 4 nguyên tử N = 3 gốc NO₃⁻ + 1 khí NO.</li>
                    </ol>
                  </div>

                  <form
                    className="el-mock-input"
                    onSubmit={(e) => {
                      e.preventDefault();
                      ask(ctaPrompt || 'Cân bằng phản ứng Fe + HNO3 loãng sinh NO bằng phương pháp thăng bằng e');
                    }}
                  >
                    <input
                      type="text"
                      value={ctaPrompt}
                      onChange={(e) => setCtaPrompt(e.target.value)}
                      placeholder="Hỏi ELEC AI bất cứ bài Lý, Hóa, Sinh nào..."
                      aria-label="Hỏi nhanh ELEC AI"
                    />
                    <button type="submit" aria-label="Gửi câu hỏi cho ELEC AI">
                      <IcoUpRight size={16} />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============ 11. CÂU HỎI THƯỜNG GẶP (ACCORDION 1 CỘT SANG TRỌNG) ============ */}
        <section className="el-sec el-notebook-canvas el-faq-sec" id="lp-faq" itemScope itemType="https://schema.org/FAQPage">
          <div className="el-wrap">
            <div className="el-center-head" data-reveal>
              <span className="el-eyebrow">HỎI ĐÁP NHANH</span>
              <h2 className="el-h2-clean">Những câu hỏi thường gặp về <span className="el-shimmer-inline">ELEC AI</span></h2>
              <p>Mọi thông tin quan trọng về tài khoản miễn phí, trợ lý AI giải bài từ ảnh và công cụ dành cho giáo viên.</p>
            </div>
            <div className="el-faq-stack">
              {FAQS.map((item, idx) => (
                <FaqItem key={item.q} item={item} defaultOpen={idx === 0} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      {/* ============ NÚT LÊN ĐẦU TRANG NHANH ============ */}
      <div className={'el-dock-shell' + (dockVisible ? ' is-visible' : '')}>
        <button
          type="button"
          className="el-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
        >
          <IcoUp size={16} />
        </button>
      </div>

      <button type="button" className="lp-fab el-fab" onClick={() => setFbOpen(true)} aria-label="Gửi phản hồi">
        <IcoChat />
        <b>Phản hồi</b>
      </button>

      {/* ============ FEEDBACK DIALOG ============ */}
      <dialog
        ref={fbDlg}
        className="lp-dialog lp-dialog-sm"
        onClose={() => setFbOpen(false)}
        onClick={(e) => e.target === fbDlg.current && fbDlg.current.close()}
      >
        <button type="button" className="lp-x" aria-label="Đóng" onClick={() => fbDlg.current.close()}><IcoClose /></button>
        {!fbSent ? (
          <form className="lp-fb" onSubmit={sendFeedback}>
            <h3>Góp ý cho ELEC AI</h3>
            <p>Mọi góp ý đều giúp giao diện và trải nghiệm tốt hơn.</p>
            <div className="lp-fb-types">
              {FEEDBACK.map(([ic, t]) => (
                <label key={t}>
                  <input type="radio" name="fb-type" checked={fbType === ic} onChange={() => setFbType(ic)} />
                  <span>
                    <i>{ic === 'bug' ? <IcoBug size={16} /> : ic === 'idea' ? <IcoBulb size={16} /> : <IcoStar size={16} />}</i>
                    {t}
                  </span>
                </label>
              ))}
            </div>
            <textarea name="fb-msg" rows={4} placeholder="Viết góp ý của bạn…" required />
            <input type="email" name="fb-email" placeholder="Email (không bắt buộc)" />
            <button type="submit" className="lp-btn pri lg">Gửi phản hồi</button>
          </form>
        ) : (
          <div className="lp-fb-done">
            <div className="lp-fb-check" aria-hidden="true"><IcoCheck size={28} /></div>
            <h3>Cảm ơn bạn!</h3>
            <p>Phản hồi đã được ghi nhận.</p>
          </div>
        )}
      </dialog>

      {/* ============ AUTH DIALOG ============ */}
      <dialog
        ref={dlg}
        className="lp-dialog lp-dialog-auth"
        onClose={() => {
          if (peekPostAuthRedirect() === 'classroom' || /^#classroom/.test(location.hash)) return;
          if (/^#(login|register)/.test(location.hash) || authOpen) location.hash = 'home';
        }}
        onClick={(e) => e.target === dlg.current && dlg.current.close()}
      >
        <button type="button" className="lp-x" aria-label="Đóng" onClick={() => dlg.current.close()}><IcoClose /></button>
        {authOpen && (
          <Suspense fallback={<p className="lp-load">Đang tải…</p>}>
            <LoginPage initialMode={authMode} />
          </Suspense>
        )}
      </dialog>
    </div>
  );
}
