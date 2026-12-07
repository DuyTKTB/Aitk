/* ============================================================
   ElecTutorOnboardingModal.jsx — GIAI ĐOẠN 4 (COMPACT VISIONOS PRO)
   ------------------------------------------------------------
   • Bố cục 2 cột tối ưu không gian chuẩn 1 màn hình (Zero-clipping):
     - Trái: Không gian thao tác Bento Glassmorphism gọn gàng, mật độ thông tin tinh gọn.
     - Phải: Sân khấu Linh vật ELEC AI kèm bong bóng thoại Glassmorphic tương tác,
       vòng hào quang năng lượng & thẻ tín hiệu chiến lược trực tiếp.
   • Chức năng nâng cấp toàn diện:
     1. Thanh điều hướng bước (Stepper) tương tác bấm nhảy trực tiếp + Chuyển kỳ thi (THPTQG/HSA/TSA/V-ACT...).
     2. Bước 1: Bộ lọc nhanh theo khối trường & thành phố + trường nổi bật + bàn phím ↑↓ Enter.
     3. Bước 2: Lọc theo tổ hợp môn, sắp xếp theo điểm chuẩn, hiển thị xu hướng điểm 2024–2025.
     4. Bước 3: Thanh trượt điểm có vạch ghim Điểm chuẩn trực quan, nút chọn nhanh mức an toàn,
        xem trước phân tầng ngay lúc kéo & chỉnh sửa trực tiếp nguyện vọng đã lưu.
     5. Bước 4: Đồng hồ Radial SVG đo Độ an toàn (0–100%), Giả lập điểm thi thử trực tiếp,
        Tự động sắp xếp chống nghịch đảo 1 chạm, Sắp xếp ↑/↓ & Sửa nhanh từng NV,
        Gợi ý 1-chạm trường Bảo hiểm an toàn thông minh từ kho 350+ ngành.
     6. Bước 5: Lộ trình 3 bước tinh gọn dạng lưới ngang + CTA Bài test chẩn đoán nổi bật.
   ============================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getReferenceMetadata,
  getExams,
  searchSchools,
  getMajorsBySchool,
  getSchoolById,
  getMajorById,
  getExamById,
  getCutoffForMajor,
  suggestTargetScore,
  getUserAspirationsState,
  upsertAspiration,
  deleteAspiration,
  reorderAspirations,
  setSelectedExam,
  updateUserSettings,
} from '../../lib/aspirationService.js';
import { calculateSubjectScoreBreakdown } from '../../lib/aspirationAiEngine.js';
import {
  evaluatePortfolioHealth,
  classifyAspirationTier,
  findSmartSafetyRecommendations,
} from '../../lib/aspirationPortfolioOptimizer.js';
import '../../styles/elec-tutor-modal.css';

/* ============================================================
   BỘ ICON SVG THUẦN (CHUẨN LUCIDE THIN/MEDIUM — 0 EMOJI)
   ============================================================ */
const IcoClose = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IcoSearch = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7.5" />
    <line x1="20.5" y1="20.5" x2="16.2" y2="16.2" />
  </svg>
);

const IcoArrowLeft = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const IcoArrowRight = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const IcoArrowUp = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

const IcoArrowDown = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IcoPlus = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const IcoCheck = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IcoLayers = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const IcoShieldCheck = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const IcoAlertTriangle = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IcoTrash = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const IcoEdit = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const IcoBolt = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const IcoSparkles = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    <path d="M19 3l.8 2.2L22 6l-2.2.8L19 9l-.8-2.2L16 6l2.2-.8L19 3z" />
  </svg>
);

const IcoTargetSmall = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

const IcoCompass = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </svg>
);

const IcoSliders = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
);

const IcoAward = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);

/* ============================================================
   CẤU HÌNH BỘ LỌC & BIỂU CẢM LINH VẬT ELEC AI
   ============================================================ */
const SCHOOL_FILTER_CHIPS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Kỹ thuật', label: 'Kỹ thuật' },
  { id: 'Kinh tế', label: 'Kinh tế' },
  { id: 'Y Dược', label: 'Y Dược' },
  { id: 'Sư phạm', label: 'Sư phạm' },
  { id: 'Công an', label: 'Công an · QĐ' },
  { id: 'Hà Nội', label: 'Hà Nội' },
  { id: 'TP.HCM', label: 'TP.HCM' },
];

const ELEC_TUTOR_MOOD_MAP = {
  default: '/img/elec/elec-hello.png',
  hello: '/img/elec/elec-hello.png',
  welcome: '/img/elec/elec-hello.png',
  think: '/img/elec/elec-think.png',
  thinking: '/img/elec/elec-think.png',
  wink: '/img/elec/elec-wink.png',
  happy: '/img/elec/elec-happy.png',
  celebrate: '/img/elec/elec-celebrate.png',
  fighting: '/img/elec/elec-fighting.png',
  test: '/img/elec/elec-fighting.png',
  cool: '/img/elec/elec-cool.png',
  shocked: '/img/elec/elec-shocked.png',
  love: '/img/elec/elec-love.png',
  saiyan: '/img/elec/elec-super-saiyan.png',
};

const MASCOT_CHEERS = [
  { mood: 'celebrate', text: 'Tin mình đi, chỉ cần phân bổ rổ 3 tầng chuẩn là tỷ lệ đỗ công lập gần như 100%!' },
  { mood: 'fighting', text: 'Tăng đều mỗi tuần +0.5đ bằng sổ tay lỗi sai — mục tiêu top đầu hoàn toàn trong tầm tay!' },
  { mood: 'cool', text: 'Mẹo nhỏ: Hãy thử kéo thanh "Giả lập điểm thi" ở bước Hồ sơ để kiểm tra sức bền nguyện vọng nhé!' },
  { mood: 'love', text: 'Cố lên nhé! ELEC AI luôn đồng hành cùng bạn từ hôm nay đến ngày nhận giấy báo trúng tuyển!' },
];

const STEP_LIST = [
  { num: 1, label: 'Trường' },
  { num: 2, label: 'Ngành' },
  { num: 3, label: 'Mục tiêu' },
  { num: 4, label: 'Hồ sơ' },
  { num: 5, label: 'Lộ trình' },
];

/* ── Vòng đo sức khỏe SVG mượt mà ── */
function SafetyGaugeRing({ score = 50, tone = 'info' }) {
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className={`et-gauge-ring tone-${tone}`} aria-label={`Độ an toàn ${clamped}%`}>
      <svg viewBox="0 0 58 58" className="et-gauge-svg">
        <circle cx="29" cy="29" r={radius} className="et-gauge-track" />
        <circle
          cx="29"
          cy="29"
          r={radius}
          className="et-gauge-fill"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="et-gauge-center">
        <b>{clamped}</b>
        <span>%</span>
      </div>
    </div>
  );
}

/* ── Sân khấu Linh vật tương tác bên phải ── */
function ElecCompanionStage({ mood = 'default', message = '', step = 1, onMascotTap, cheerActive = false, quickStats = null }) {
  const imgSrc = ELEC_TUTOR_MOOD_MAP[mood] || '/img/elec/elec-default.png';

  return (
    <div className="et-companion-wrap">
      {/* Bong bóng thoại Glassmorphic gắn liền linh vật */}
      <div className={`et-bubble-glass ${cheerActive ? 'is-cheer' : ''}`} role="status" aria-live="polite">
        <div className="et-bubble-head">
          <div className="et-bubble-badge">
            <span className="et-live-dot" />
            <span>ELEC Tutor AI</span>
          </div>
          <span className="et-bubble-step-tag">Bước {step}/5</span>
        </div>
        <p key={message} className="et-bubble-text">{message}</p>
        <div className="et-bubble-tail" aria-hidden="true" />
      </div>

      {/* Linh vật bay bổng + Hào quang + Hạt năng lượng */}
      <button
        type="button"
        className="et-mascot-stage"
        onClick={onMascotTap}
        title="Bấm vào ELEC để nhận mẹo tuyển sinh!"
        aria-label="Linh vật ELEC AI — bấm để xem mẹo"
      >
        <div className={`et-mascot-halo mood-${mood}`} aria-hidden="true" />
        <div className="et-mascot-orbit" aria-hidden="true">
          <span className="et-orb-dot d1" />
          <span className="et-orb-dot d2" />
          <span className="et-orb-dot d3" />
        </div>
        <img
          key={imgSrc}
          src={imgSrc}
          alt="Linh vật ELEC AI"
          className={`et-mascot-img mood-${mood}`}
          draggable={false}
          onError={(e) => {
            e.currentTarget.src = '/img/elec/elec-default.png';
          }}
        />
        <span className="et-mascot-floor-shadow" aria-hidden="true" />
      </button>

      {/* Thẻ tín hiệu nhanh gọn dưới chân linh vật */}
      {quickStats && (
        <div className="et-companion-telemetry">
          <div className="et-tele-item">
            <small>{quickStats.label1}</small>
            <b className={quickStats.tone1 ? `tone-${quickStats.tone1}` : ''}>{quickStats.val1}</b>
          </div>
          <div className="et-tele-divider" />
          <div className="et-tele-item">
            <small>{quickStats.label2}</small>
            <b className={quickStats.tone2 ? `tone-${quickStats.tone2}` : ''}>{quickStats.val2}</b>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ElecTutorOnboardingModal({
  open,
  uid,
  initialAspiration = null,
  initialExamId = null,
  onClose,
  onCompleted,
  onStartDiagnostic,
}) {
  const meta = useMemo(() => getReferenceMetadata(), []);
  const exams = useMemo(() => getExams(), []);
  const [userState, setUserState] = useState(() => getUserAspirationsState(uid));

  const [step, setStep] = useState(1); // 1: Trường, 2: Ngành, 3: Mục tiêu, 4: Hồ sơ, 5: Lộ trình & Test
  const [schoolQuery, setSchoolQuery] = useState('');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [majorQuery, setMajorQuery] = useState('');
  const [majorBlockFilter, setMajorBlockFilter] = useState('ALL');
  const [majorSort, setMajorSort] = useState('default'); // default | desc | asc
  const [highlightIdx, setHighlightIdx] = useState(0);

  const [editingAspId, setEditingAspId] = useState(null);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [selectedMajor, setSelectedMajor] = useState(null);
  const [selectedBlock, setSelectedBlock] = useState('A00');
  const [targetScore, setTargetScore] = useState(25.5);
  const [targetChemScore, setTargetChemScore] = useState(8.5);

  // Giả lập điểm thi thử trực tiếp ở Bước 4
  const [simScore, setSimScore] = useState(null);
  const [showSafetySuggestions, setShowSafetySuggestions] = useState(false);

  // Tương tác vui khi bấm vào linh vật ELEC
  const [cheerIdx, setCheerIdx] = useState(-1);
  const cheerTimerRef = useRef(null);

  // Toast phản hồi mượt mà khi thêm / sắp xếp / lưu
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  const examId = userState.selectedExamId || initialExamId || 'THPTQG';
  const exam = useMemo(() => getExamById(examId), [examId]);

  const showToast = (msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  };

  // Ẩn hoàn toàn navbar & các phần tử nổi trên trang khi modal mở
  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('et-modal-open');
    return () => {
      document.body.classList.remove('et-modal-open');
      if (cheerTimerRef.current) clearTimeout(cheerTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const latest = getUserAspirationsState(uid);
    setUserState(latest);
    setSimScore(null);
    setShowSafetySuggestions(false);
    setCheerIdx(-1);

    if (initialAspiration) {
      const sch = getSchoolById(initialAspiration.schoolId) || initialAspiration.school;
      const maj = getMajorById(initialAspiration.majorId) || initialAspiration.major;
      setEditingAspId(initialAspiration.id || null);
      setSelectedSchool(sch);
      setSelectedMajor(maj);
      setSelectedBlock(initialAspiration.block || maj?.blocks?.[0] || 'A00');
      setTargetScore(initialAspiration.targetScore || 25.5);
      setTargetChemScore(initialAspiration.targetChemScore || 8.5);
      setStep(3);
    } else if (latest.aspirations && latest.aspirations.length > 0) {
      setEditingAspId(null);
      setStep(4);
    } else {
      setEditingAspId(null);
      setSelectedSchool(null);
      setSelectedMajor(null);
      setSchoolQuery('');
      setSchoolFilter('all');
      setMajorQuery('');
      setMajorBlockFilter('ALL');
      setHighlightIdx(0);
      setStep(1);
    }
  }, [open, uid, initialAspiration]);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => {
      if (searchInputRef.current && (step === 1 || step === 2)) {
        searchInputRef.current.focus();
      }
    }, 70);
    return () => clearTimeout(t);
  }, [open, step]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Danh sách trường đã lọc theo search + quick filter chip
  const schools = useMemo(() => {
    const base = searchSchools(schoolQuery);
    if (schoolFilter === 'all') return base;
    return base.filter((s) => {
      const grp = String(s.group || '');
      const city = String(s.city || '');
      if (schoolFilter === 'Hà Nội' || schoolFilter === 'TP.HCM') {
        return city.includes(schoolFilter);
      }
      if (schoolFilter === 'Công an') {
        return /Công an|Quân đội/i.test(grp);
      }
      return grp.toLowerCase().includes(schoolFilter.toLowerCase());
    });
  }, [schoolQuery, schoolFilter]);

  // Danh sách ngành của trường đã chọn + lọc tổ hợp + sắp xếp điểm chuẩn
  const rawMajors = useMemo(
    () => (selectedSchool ? getMajorsBySchool(selectedSchool.id, majorQuery) : []),
    [selectedSchool, majorQuery],
  );

  const availableMajorBlocks = useMemo(() => {
    const set = new Set();
    rawMajors.forEach((m) => (m.blocks || []).forEach((b) => set.add(b)));
    return Array.from(set).slice(0, 6);
  }, [rawMajors]);

  const majors = useMemo(() => {
    let list = rawMajors;
    if (majorBlockFilter !== 'ALL') {
      list = list.filter((m) => (m.blocks || []).includes(majorBlockFilter));
    }
    if (majorSort !== 'default') {
      list = [...list].sort((a, b) => {
        const sa = a.cutoffs?.find((c) => c.examId === exam.id)?.score ?? a.cutoffs?.[0]?.score ?? 0;
        const sb = b.cutoffs?.find((c) => c.examId === exam.id)?.score ?? b.cutoffs?.[0]?.score ?? 0;
        return majorSort === 'desc' ? sb - sa : sa - sb;
      });
    }
    return list;
  }, [rawMajors, majorBlockFilter, majorSort, exam.id]);

  const suggestion = useMemo(
    () => (selectedMajor ? suggestTargetScore(selectedMajor, exam.id) : null),
    [selectedMajor, exam.id],
  );

  const subjectBreakdown = useMemo(() => {
    return calculateSubjectScoreBreakdown(selectedBlock, targetScore, exam.scale);
  }, [selectedBlock, targetScore, exam.scale]);

  // Điểm dự đoán mặc định (hoặc điểm người dùng kéo giả lập ở Bước 4)
  const defaultEstimatedPred = useMemo(() => {
    const nv1Target = Number(userState.aspirations?.[0]?.targetScore);
    const fallbackPred = exam.scale === 30 ? 24.5 : Number((exam.scale * 0.82).toFixed(1));
    if (Number.isFinite(nv1Target) && nv1Target > 0 && nv1Target <= exam.scale) {
      return Number((nv1Target * 0.94).toFixed(1));
    }
    return fallbackPred;
  }, [userState.aspirations, exam.scale]);

  const effectivePredScore = simScore != null ? simScore : defaultEstimatedPred;

  const portfolioEvaluation = useMemo(() => {
    return evaluatePortfolioHealth(userState.aspirations, effectivePredScore, exam.scale);
  }, [userState.aspirations, effectivePredScore, exam.scale]);

  // Gợi ý 1-chạm trường Bảo hiểm an toàn chuẩn logic (đúng khối thi + khu vực + nhóm ngành)
  const safetyNetSuggestions = useMemo(() => {
    if (userState.aspirations.length >= 3 || portfolioEvaluation.hasSafetyNet) return [];
    return findSmartSafetyRecommendations(
      userState.aspirations,
      effectivePredScore,
      exam.id,
      exam.scale,
    );
  }, [userState.aspirations, portfolioEvaluation.hasSafetyNet, effectivePredScore, exam.id, exam.scale]);

  // Xem trước phân loại tầng & xác suất đỗ ngay trong Bước 3 khi kéo thanh trượt
  const liveStep3Tier = useMemo(() => {
    if (suggestion?.cutoffScore == null) return null;
    return classifyAspirationTier(suggestion.cutoffScore, targetScore, exam.scale, suggestion.cutoffTrend || 0);
  }, [suggestion, targetScore, exam.scale]);

  useEffect(() => {
    if (!listRef.current) return;
    const activeEl = listRef.current.querySelector('[data-highlighted="true"]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightIdx, step]);

  // Thông số ngắn dưới chân linh vật (đặt trước early return để đảm bảo Rules of Hooks)
  const quickStats = useMemo(() => {
    if (step === 3 && selectedMajor) {
      const gap = suggestion?.cutoffScore != null ? targetScore - suggestion.cutoffScore : 0;
      return {
        label1: 'Xác suất đỗ',
        val1: liveStep3Tier ? `~${liveStep3Tier.winChance}%` : '—',
        tone1: liveStep3Tier?.tierTone || 'info',
        label2: 'Biên an toàn',
        val2: `${gap >= 0 ? '+' : ''}${gap.toFixed(2)}đ`,
        tone2: gap >= 0.5 ? 'ok' : gap >= 0 ? 'info' : 'warn',
      };
    }
    if (step === 4 || step === 5) {
      return {
        label1: 'Đỗ ≥ 1 trường',
        val1: `~${portfolioEvaluation.passAtLeastOnePct ?? portfolioEvaluation.healthScore}%`,
        tone1: (portfolioEvaluation.passAtLeastOnePct ?? 0) >= 85 ? 'ok' : 'warn',
        label2: 'Độ an toàn rổ',
        val2: `${portfolioEvaluation.healthScore}%`,
        tone2: portfolioEvaluation.statusTone || 'info',
      };
    }
    return {
      label1: 'Dữ liệu chuẩn',
      val1: '111 Trường ĐH',
      tone1: 'info',
      label2: 'Kỳ thi đang chọn',
      val2: exam.id,
      tone2: 'ok',
    };
  }, [step, selectedMajor, suggestion, targetScore, liveStep3Tier, exam.id, portfolioEvaluation]);

  if (!open) return null;

  /* ── Handlers ── */
  const handleSwitchExam = (nextExamId) => {
    if (!nextExamId || nextExamId === exam.id) return;
    const updated = setSelectedExam(uid, nextExamId);
    setUserState(updated);
    setSimScore(null);
    if (selectedMajor) {
      const sug = suggestTargetScore(selectedMajor, nextExamId);
      setTargetScore(sug.suggestedTarget);
      setTargetChemScore(sug.targetChemScore);
    }
    showToast(`Đã chuyển sang kỳ thi ${getExamById(nextExamId)?.name || nextExamId}`);
  };

  const pickSchool = (sch) => {
    if (!sch) return;
    setSelectedSchool(sch);
    setMajorQuery('');
    setMajorBlockFilter('ALL');
    setMajorSort('default');
    setHighlightIdx(0);
    setStep(2);
  };

  const pickMajor = (maj) => {
    if (!maj) return;
    setSelectedMajor(maj);
    setSelectedBlock(maj.blocks?.[0] || 'A00');
    const sug = suggestTargetScore(maj, exam.id);
    setTargetScore(sug.suggestedTarget);
    setTargetChemScore(sug.targetChemScore);
    setStep(3);
  };

  const handleConfirmTarget = () => {
    if (!selectedSchool || !selectedMajor) return;
    const updated = upsertAspiration(uid, {
      id: editingAspId || initialAspiration?.id,
      examId: exam.id,
      schoolId: selectedSchool.id,
      majorId: selectedMajor.id,
      block: selectedBlock,
      targetScore,
      targetChemScore,
      setActive: true,
    });
    setUserState(updated);
    setEditingAspId(null);
    setSimScore(null);
    showToast(editingAspId ? 'Đã cập nhật mục tiêu nguyện vọng!' : `Đã lưu ${selectedSchool.code} · ${selectedMajor.name}`);
    setStep(4);
  };

  const handleEditAspiration = (asp) => {
    const sch = getSchoolById(asp.schoolId) || asp.school;
    const maj = getMajorById(asp.majorId) || asp.major;
    setEditingAspId(asp.id);
    setSelectedSchool(sch);
    setSelectedMajor(maj);
    setSelectedBlock(asp.block || maj?.blocks?.[0] || 'A00');
    setTargetScore(asp.targetScore || 25.5);
    setTargetChemScore(asp.targetChemScore || 8.5);
    setStep(3);
  };

  const handleMoveAspiration = (index, direction) => {
    const list = [...userState.aspirations];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    const updated = reorderAspirations(uid, list.map((a) => a.id));
    setUserState(updated);
    showToast(`Đã đổi vị trí sang NV${targetIdx + 1}`);
  };

  const handleAutoSortByCutoff = () => {
    const sorted = [...userState.aspirations].sort(
      (a, b) => (b.cutoffScore ?? b.targetScore ?? 0) - (a.cutoffScore ?? a.targetScore ?? 0),
    );
    const updated = reorderAspirations(uid, sorted.map((a) => a.id));
    setUserState(updated);
    showToast('Đã sắp xếp giảm dần theo điểm chuẩn (Chuẩn Bộ GD&ĐT)!');
  };

  const handleQuickAddSafety = (item) => {
    if (userState.aspirations.length >= 3) return;
    const sug = suggestTargetScore(item.id, exam.id);
    const updated = upsertAspiration(uid, {
      examId: exam.id,
      schoolId: item.schoolId,
      majorId: item.id,
      block: item.bestBlock || 'A00',
      targetScore: sug.suggestedTarget,
      targetChemScore: sug.targetChemScore,
      setActive: false,
    });
    setUserState(updated);
    setShowSafetySuggestions(false);
    showToast(`Đã thêm phao bảo hiểm: ${item.code} — ${item.major}`);
  };

  const handleAddAnother = () => {
    if (userState.aspirations.length >= 3) return;
    setEditingAspId(null);
    setSelectedSchool(null);
    setSelectedMajor(null);
    setSchoolQuery('');
    setSchoolFilter('all');
    setMajorQuery('');
    setHighlightIdx(0);
    setStep(1);
  };

  const handleFinish = () => {
    updateUserSettings(uid, { onboardingCompleted: true });
    onCompleted?.(getUserAspirationsState(uid));
    onClose?.();
  };

  const handleStartDiagnostic = () => {
    updateUserSettings(uid, { onboardingCompleted: true });
    onCompleted?.(getUserAspirationsState(uid));
    onClose?.();
    onStartDiagnostic?.();
  };

  const handleKeyDownStep1 = (e) => {
    if (!schools.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => (i + 1) % schools.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => (i - 1 + schools.length) % schools.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pickSchool(schools[highlightIdx] || schools[0]);
    }
  };

  const handleKeyDownStep2 = (e) => {
    if (!majors.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => (i + 1) % majors.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => (i - 1 + majors.length) % majors.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pickMajor(majors[highlightIdx] || majors[0]);
    }
  };

  const handleTargetSlider = (val) => {
    const num = Number(val);
    setTargetScore(num);
    const ratio = num / (exam.scale || 30);
    const chem = Math.min(10, Math.max(5, Math.round((ratio * 10 + 0.25) * 4) / 4));
    setTargetChemScore(chem);
  };

  const handleDeleteAspiration = (aspId) => {
    const nextState = deleteAspiration(uid, aspId);
    setUserState(nextState);
    if (nextState.aspirations.length === 0) {
      setStep(1);
    }
    showToast('Đã xóa nguyện vọng khỏi hồ sơ');
  };

  const handleMascotTap = () => {
    const nextIdx = (cheerIdx + 1) % MASCOT_CHEERS.length;
    setCheerIdx(nextIdx);
    if (cheerTimerRef.current) clearTimeout(cheerTimerRef.current);
    cheerTimerRef.current = setTimeout(() => setCheerIdx(-1), 5200);
  };

  const canJumpToStep = (targetNum) => {
    if (targetNum === step) return false;
    if (targetNum === 1) return true;
    if (targetNum === 2) return Boolean(selectedSchool);
    if (targetNum === 3) return Boolean(selectedSchool && selectedMajor);
    if (targetNum === 4 || targetNum === 5) return userState.aspirations.length > 0;
    return false;
  };

  /* ── Nội dung hội thoại & biểu cảm linh vật theo ngữ cảnh ── */
  let bubbleMessage = '';
  let mood = 'hello';
  if (step === 1) {
    bubbleMessage = 'Chào bạn! Chọn trường đại học mục tiêu trước nhé — bạn có thể lọc nhanh theo khối ngành hoặc tìm bằng mã trường.';
    mood = 'hello';
  } else if (step === 2) {
    bubbleMessage = `Tuyệt! Ở ${selectedSchool?.shortName || selectedSchool?.name}, bạn nhắm ngành nào? Dùng bộ lọc tổ hợp để chọn nhanh nhé.`;
    mood = 'think';
  } else if (step === 3) {
    const cutoffText = suggestion?.cutoffScore != null
      ? `điểm chuẩn ${suggestion.cutoffScore}đ`
      : 'ngưỡng xét tuyển riêng';
    bubbleMessage = `Ngành ${selectedMajor?.name} (${selectedSchool?.code}) có ${cutoffText}. Mình gợi ý ${suggestion?.suggestedTarget}/${exam.scale}đ để luôn có biên an toàn!`;
    mood = liveStep3Tier?.tierKey === 'safety' ? 'cool' : liveStep3Tier?.tierKey === 'overreach' ? 'shocked' : 'wink';
  } else if (step === 4) {
    if (portfolioEvaluation.hasInversion) {
      bubbleMessage = 'Khoan đã! Thứ tự NV đang bị nghịch đảo điểm chuẩn. Bấm nút "Tự động sắp xếp" để tránh bị hủy NV mơ ước nhé!';
      mood = 'shocked';
    } else if (portfolioEvaluation.healthScore >= 75) {
      bubbleMessage = `Hồ sơ cực vững với độ an toàn ${portfolioEvaluation.healthScore}%! Bạn có thể kéo thanh giả lập điểm để kiểm thử mọi kịch bản thi.`;
      mood = 'celebrate';
    } else {
      bubbleMessage = `Hồ sơ đang ở mức ${portfolioEvaluation.healthScore}% (${userState.aspirations.length}/3 NV). Hãy thêm 1 trường Bảo hiểm an toàn bên trái để chống trượt tuyệt đối nhé!`;
      mood = 'wink';
    }
  } else {
    const nv1 = userState.aspirations[0];
    const nv1Label = nv1 ? `${nv1.school?.code} · ${nv1.major?.name}` : 'mục tiêu đại học';
    bubbleMessage = `Sẵn sàng chinh phục ${nv1Label}! Làm nhanh bài test chẩn đoán 12 câu để ELEC AI đo xuất phát điểm và mở khóa lộ trình riêng cho bạn!`;
    mood = 'fighting';
  }

  const activeCheer = cheerIdx >= 0 ? MASCOT_CHEERS[cheerIdx] : null;
  const displayMood = activeCheer ? activeCheer.mood : mood;
  const displayMessage = activeCheer ? activeCheer.text : bubbleMessage;

  const aspirationsCount = userState.aspirations.length;
  const isMaxReached = aspirationsCount >= 3;

  // Tính % vị trí thanh trượt và ghim điểm chuẩn ở Bước 3
  const sliderMin = suggestion?.min || 15;
  const sliderMax = suggestion?.max || exam.scale || 30;
  const sliderPct = Math.max(0, Math.min(100, ((targetScore - sliderMin) / (sliderMax - sliderMin)) * 100));
  const cutoffPinPct = suggestion?.cutoffScore != null
    ? Math.max(2, Math.min(98, ((suggestion.cutoffScore - sliderMin) / (sliderMax - sliderMin)) * 100))
    : null;

  return createPortal(
    <div
      className="et-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="ELEC Tutor — Chọn nguyện vọng đại học và đặt mục tiêu"
    >
      {/* ── Nền không gian sâu + Hào quang Aurora + Lưới chấm tinh tế ── */}
      <div className="et-ambient-glow-1" aria-hidden="true" />
      <div className="et-ambient-glow-2" aria-hidden="true" />
      <div className="et-ambient-glow-3" aria-hidden="true" />
      <div className="et-grid-pattern" aria-hidden="true" />

      {/* Toast thông báo hành động */}
      {toastMsg && (
        <div className="et-toast" role="status">
          <IcoSparkles size={13} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── KHUNG WORKSPACE TẬP TRUNG GỌN GÀNG ── */}
      <div className="et-shell">
        {/* ── TOPBAR 1 DÒNG TINH GỌN ── */}
        <header className="et-topbar">
          <div className="et-brand">
            <div className="et-brand-logo-frame">
              <img
                src="/img/logo.png"
                alt="ELEC AI"
                className="et-brand-logomark"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="et-brand-meta">
              <div className="et-brand-title-row">
                <strong>ELEC AI</strong>
                <span className="et-brand-sub-badge">TUTOR</span>
              </div>
              <span>Tuyển sinh {meta.nam} · Cập nhật 2025–2026</span>
            </div>
          </div>

          {/* Thanh Stepper tương tác bấm nhảy trực tiếp */}
          <nav className="et-step-indicator" aria-label={`Bước ${step} trên 5`}>
            {STEP_LIST.map((s, idx) => {
              const isCurrent = step === s.num;
              const isDone = step > s.num;
              const clickable = canJumpToStep(s.num);
              return (
                <div key={s.num} className="et-step-segment">
                  <button
                    type="button"
                    className={`et-step-btn ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''} ${clickable ? 'is-clickable' : ''}`}
                    onClick={() => clickable && setStep(s.num)}
                    disabled={!clickable && !isCurrent}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="et-step-num">
                      {isDone ? <IcoCheck size={11} /> : s.num}
                    </span>
                    <span className="et-step-label">{s.label}</span>
                  </button>
                  {idx < STEP_LIST.length - 1 && (
                    <span className={`et-step-connector ${isDone ? 'is-filled' : ''}`} aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </nav>

          {/* Kỳ thi + Đếm NV + Đóng */}
          <div className="et-topbar-right">
            <label className="et-exam-select-wrap" title="Chuyển nhanh kỳ thi xét tuyển">
              <select
                value={exam.id}
                onChange={(e) => handleSwitchExam(e.target.value)}
                aria-label="Chọn kỳ thi xét tuyển"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.id} ({ex.scale}đ)
                  </option>
                ))}
              </select>
            </label>

            <span className="et-count-pill" title="Tối đa 3 nguyện vọng">
              NV <b>{aspirationsCount}/3</b>
            </span>

            <button
              type="button"
              className="et-close-btn"
              onClick={onClose}
              aria-label="Đóng cửa sổ chọn nguyện vọng"
            >
              <IcoClose size={15} />
              <span className="et-close-text">Đóng</span>
            </button>
          </div>
        </header>

        {/* ── NỘI DUNG 2 CỘT CÂN ĐỐI ── */}
        <div className="et-stage">
          {/* CỘT TRÁI: WORKSPACE THAO TÁC CHÍNH */}
          <main className="et-left-col" key={`step-${step}`}>
            {/* ── BƯỚC 1: CHỌN TRƯỜNG ĐẠI HỌC ── */}
            {step === 1 && (
              <section className="et-card et-step-anim">
                <div className="et-card-head">
                  <div>
                    <h2 className="et-card-title">Chọn trường đại học mục tiêu</h2>
                    <p className="et-card-sub">Tìm theo tên, mã trường hoặc lọc nhanh theo nhóm ngành</p>
                  </div>
                  <span className="et-result-count">{schools.length} trường</span>
                </div>

                <div className="et-search-wrap">
                  <span className="et-search-ico" aria-hidden="true">
                    <IcoSearch size={15} />
                  </span>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={schoolQuery}
                    onChange={(e) => {
                      setSchoolQuery(e.target.value);
                      setHighlightIdx(0);
                    }}
                    onKeyDown={handleKeyDownStep1}
                    placeholder="VD: Bách Khoa, NEU, Ngoại Thương, Y Hà Nội, BKA..."
                    aria-label="Tìm trường đại học theo tên hoặc mã viết tắt"
                  />
                  {schoolQuery && (
                    <button
                      type="button"
                      className="et-search-clear"
                      onClick={() => setSchoolQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      <IcoClose size={12} />
                    </button>
                  )}
                  <span className="et-search-kbd">↑↓ ↵</span>
                </div>

                <div className="et-filter-strip" role="tablist" aria-label="Lọc nhanh trường">
                  {SCHOOL_FILTER_CHIPS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      role="tab"
                      aria-selected={schoolFilter === chip.id}
                      className={`et-filter-chip ${schoolFilter === chip.id ? 'on' : ''}`}
                      onClick={() => {
                        setSchoolFilter(chip.id);
                        setHighlightIdx(0);
                      }}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="et-scroll-list" role="listbox" aria-label="Danh sách trường đại học" ref={listRef}>
                  {schools.length === 0 ? (
                    <div className="et-empty">
                      Không tìm thấy trường phù hợp với &ldquo;{schoolQuery}&rdquo;.
                    </div>
                  ) : (
                    schools.map((sch, idx) => {
                      const isHi = idx === highlightIdx;
                      return (
                        <button
                          key={sch.id}
                          type="button"
                          role="option"
                          aria-selected={isHi}
                          data-highlighted={isHi}
                          className={`et-list-item ${isHi ? 'is-hi' : ''}`}
                          onMouseEnter={() => setHighlightIdx(idx)}
                          onClick={() => pickSchool(sch)}
                        >
                          <div className="et-school-row-main">
                            <span className="et-item-title">{sch.name}</span>
                            <small className="et-item-sub">
                              <span>{sch.city || 'Toàn quốc'}</span>
                              {sch.group && <span> · {sch.group}</span>}
                              {sch.cutoffRange && <span> · Chuẩn {sch.cutoffRange}</span>}
                            </small>
                          </div>
                          <span className="et-code-badge">{sch.code}</span>
                        </button>
                      );
                    })
                  )}
                </div>

                {aspirationsCount > 0 && (
                  <div className="et-step-footer">
                    <button type="button" className="et-back-link" onClick={() => setStep(4)}>
                      <IcoArrowLeft size={14} />
                      <span>Quay lại hồ sơ ({aspirationsCount}/3 NV)</span>
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* ── BƯỚC 2: CHỌN NGÀNH ĐÀO TẠO ── */}
            {step === 2 && (
              <section className="et-card et-step-anim">
                <div className="et-card-head">
                  <div className="et-selected-school-bar">
                    <span className="et-code-badge large">{selectedSchool?.code}</span>
                    <div>
                      <h2 className="et-card-title">{selectedSchool?.name}</h2>
                      <p className="et-card-sub">Chọn ngành đào tạo bạn muốn theo học</p>
                    </div>
                  </div>
                  <span className="et-result-count">{majors.length} ngành</span>
                </div>

                <div className="et-search-wrap">
                  <span className="et-search-ico" aria-hidden="true">
                    <IcoSearch size={15} />
                  </span>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={majorQuery}
                    onChange={(e) => {
                      setMajorQuery(e.target.value);
                      setHighlightIdx(0);
                    }}
                    onKeyDown={handleKeyDownStep2}
                    placeholder="Tìm tên ngành, mã ngành hoặc tổ hợp (VD: CNTT, Y khoa, A00)..."
                    aria-label="Tìm ngành theo tên hoặc mã ngành"
                  />
                  {majorQuery && (
                    <button
                      type="button"
                      className="et-search-clear"
                      onClick={() => setMajorQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      <IcoClose size={12} />
                    </button>
                  )}
                  <span className="et-search-kbd">↑↓ ↵</span>
                </div>

                {/* Bộ lọc tổ hợp + Sắp xếp điểm chuẩn */}
                <div className="et-major-toolbar">
                  <div className="et-filter-strip compact">
                    <button
                      type="button"
                      className={`et-filter-chip ${majorBlockFilter === 'ALL' ? 'on' : ''}`}
                      onClick={() => setMajorBlockFilter('ALL')}
                    >
                      Mọi tổ hợp
                    </button>
                    {availableMajorBlocks.map((blk) => (
                      <button
                        key={blk}
                        type="button"
                        className={`et-filter-chip ${majorBlockFilter === blk ? 'on' : ''}`}
                        onClick={() => setMajorBlockFilter(blk)}
                      >
                        {blk}
                      </button>
                    ))}
                  </div>

                  <select
                    className="et-sort-select"
                    value={majorSort}
                    onChange={(e) => setMajorSort(e.target.value)}
                    aria-label="Sắp xếp ngành theo điểm chuẩn"
                  >
                    <option value="default">Mặc định</option>
                    <option value="desc">Điểm cao → thấp</option>
                    <option value="asc">Điểm thấp → cao</option>
                  </select>
                </div>

                <div className="et-scroll-list" role="listbox" aria-label="Danh sách ngành đào tạo" ref={listRef}>
                  {majors.length === 0 ? (
                    <div className="et-empty">
                      Không tìm thấy ngành khớp với bộ lọc hiện tại.
                    </div>
                  ) : (
                    majors.map((maj, idx) => {
                      const isHi = idx === highlightIdx;
                      const cutoff = getCutoffForMajor(maj, exam.id);
                      const trend = cutoff?.trend;
                      return (
                        <button
                          key={maj.id}
                          type="button"
                          role="option"
                          aria-selected={isHi}
                          data-highlighted={isHi}
                          className={`et-list-item major-row ${isHi ? 'is-hi' : ''}`}
                          onMouseEnter={() => setHighlightIdx(idx)}
                          onClick={() => pickMajor(maj)}
                        >
                          <div className="et-major-info">
                            <span className="et-item-title">{maj.name}</span>
                            <small className="et-major-meta">
                              <span>Khối: <b>{(maj.blocks || []).slice(0, 4).join(', ')}</b></span>
                              {maj.majorCode && <span> · Mã {maj.majorCode}</span>}
                              {cutoff?.isConverted && <span> · Quy đổi phân vị</span>}
                            </small>
                          </div>
                          <div className="et-major-right">
                            {cutoff?.score != null ? (
                              <div className="et-cutoff-stack">
                                <span className="et-cutoff-pill">
                                  {cutoff.score}đ <small>({cutoff.year})</small>
                                </span>
                                {trend != null && Math.abs(trend) >= 0.1 && (
                                  <span className={`et-trend-tag ${trend > 0 ? 'up' : 'down'}`}>
                                    {trend > 0 ? `▲ +${trend}` : `▼ ${trend}`}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="et-code-badge">{maj.majorCode}</span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="et-step-footer">
                  <button type="button" className="et-back-link" onClick={() => setStep(1)}>
                    <IcoArrowLeft size={14} />
                    <span>Đổi trường khác</span>
                  </button>
                  <span className="et-ref-tag">Thang điểm {exam.name}: {exam.scale}đ</span>
                </div>
              </section>
            )}

            {/* ── BƯỚC 3: ĐẶT MỤC TIÊU ĐIỂM SỐ & PHÂN RÃ 3 MÔN ── */}
            {step === 3 && selectedSchool && selectedMajor && (
              <section className="et-card et-target-panel et-step-anim">
                <div className="et-target-head">
                  <div className="et-target-school-row">
                    <span className="et-code-badge large">{selectedSchool.code}</span>
                    <div className="et-target-titles">
                      <strong>{selectedMajor.name}</strong>
                      <span>{selectedSchool.name} · Mã ngành {selectedMajor.majorCode}</span>
                    </div>
                  </div>
                  <div className="et-target-cutoff-box">
                    <small>Chuẩn {suggestion?.cutoffYear || meta.nam}</small>
                    <b>{suggestion?.cutoffScore != null ? `${suggestion.cutoffScore}đ` : 'Xét riêng'}</b>
                    {suggestion?.cutoffTrend != null && Math.abs(suggestion.cutoffTrend) >= 0.1 && (
                      <span className={`et-trend-tag ${suggestion.cutoffTrend > 0 ? 'up' : 'down'}`}>
                        {suggestion.cutoffTrend > 0 ? `▲ +${suggestion.cutoffTrend} vs 2024` : `▼ ${suggestion.cutoffTrend} vs 2024`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Chọn tổ hợp môn */}
                {Array.isArray(selectedMajor.blocks) && selectedMajor.blocks.length > 0 && (
                  <div className="et-block-picker">
                    <span className="et-block-label">Tổ hợp xét tuyển</span>
                    <div className="et-block-pills">
                      {selectedMajor.blocks.map((blk) => (
                        <button
                          key={blk}
                          type="button"
                          className={`et-block-pill ${selectedBlock === blk ? 'on' : ''}`}
                          onClick={() => setSelectedBlock(blk)}
                        >
                          {blk}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Thanh trượt điểm + Ghim điểm chuẩn + Nút chọn nhanh */}
                <div className="et-slider-card">
                  <div className="et-slider-head">
                    <div>
                      <span className="et-slider-title">Mục tiêu điểm thi ({exam.id})</span>
                      {liveStep3Tier && (
                        <span className={`et-mini-tier tone-${liveStep3Tier.tierTone}`}>
                          {liveStep3Tier.tierKey === 'safety'
                            ? 'An toàn cao'
                            : liveStep3Tier.tierKey === 'target'
                            ? 'Sát ngưỡng chuẩn'
                            : 'Thử sức bứt phá'}
                        </span>
                      )}
                    </div>
                    <div className="et-slider-target-val">
                      <strong>{targetScore.toFixed(2).replace(/\.00$/, '.0')}</strong>
                      <small>/ {exam.scale}đ</small>
                    </div>
                  </div>

                  <div className="et-slider-range-wrap">
                    {cutoffPinPct != null && (
                      <div
                        className="et-cutoff-pin"
                        style={{ left: `${cutoffPinPct}%` }}
                        title={`Điểm chuẩn tham khảo: ${suggestion.cutoffScore}đ`}
                      >
                        <span>Chuẩn {suggestion.cutoffScore}</span>
                      </div>
                    )}
                    <input
                      type="range"
                      min={sliderMin}
                      max={sliderMax}
                      step={suggestion?.step || 0.25}
                      value={targetScore}
                      onChange={(e) => handleTargetSlider(e.target.value)}
                      className="et-range-input"
                      style={{ '--slider-pct': `${sliderPct}%` }}
                      aria-label={`Mục tiêu điểm thi ${exam.name}`}
                    />
                  </div>

                  {/* Nút chọn nhanh mốc điểm mục tiêu */}
                  {suggestion?.cutoffScore != null && (
                    <div className="et-preset-row">
                      {[
                        { label: 'Bằng chuẩn', delta: 0 },
                        { label: 'An toàn +0.5đ', delta: exam.scale === 30 ? 0.5 : exam.scale * 0.02 },
                        { label: 'Chắc chắn +1.5đ', delta: exam.scale === 30 ? 1.5 : exam.scale * 0.05 },
                      ].map((preset) => {
                        const presetVal = Math.min(
                          sliderMax,
                          Math.max(sliderMin, Number((suggestion.cutoffScore + preset.delta).toFixed(2))),
                        );
                        const isActive = Math.abs(targetScore - presetVal) < 0.05;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            className={`et-preset-chip ${isActive ? 'on' : ''}`}
                            onClick={() => handleTargetSlider(presetVal)}
                          >
                            {preset.label} ({presetVal})
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Bảng phân rã 3 môn gọn đẹp */}
                <div className="et-subject-breakdown-card">
                  <div className="et-breakdown-head">
                    <div className="et-breakdown-title-wrap">
                      <IcoLayers size={13} />
                      <span>Phân bổ mục tiêu 3 môn ({selectedBlock})</span>
                    </div>
                    <span className="et-breakdown-sub">
                      Mục tiêu KHTN: <b>{targetChemScore}/10đ</b>
                    </span>
                  </div>

                  <div className="et-subject-breakdown-grid">
                    {subjectBreakdown.map((subj) => {
                      const pct = Math.min(100, Math.max(0, (Number(subj.targetScore) / 10) * 100));
                      return (
                        <div key={subj.subjectName} className={`et-subj-pill tone-${subj.roleTone || 'info'}`}>
                          <div className="et-subj-top">
                            <span className="et-subj-name">{subj.subjectName}</span>
                            <span className="et-subj-score">
                              <b>{subj.targetScore}</b>
                              <small>/10</small>
                            </span>
                          </div>
                          <div className="et-subj-bar">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                          <span className="et-subj-role">{subj.role}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="et-step-footer">
                  <button
                    type="button"
                    className="et-back-link"
                    onClick={() => (editingAspId ? setStep(4) : setStep(2))}
                  >
                    <IcoArrowLeft size={14} />
                    <span>{editingAspId ? 'Quay lại hồ sơ' : 'Đổi ngành'}</span>
                  </button>
                  <button type="button" className="et-primary-btn" onClick={handleConfirmTarget}>
                    <span>{editingAspId ? 'Lưu thay đổi' : 'Xác nhận nguyện vọng'}</span>
                    <IcoArrowRight size={14} />
                  </button>
                </div>
              </section>
            )}

            {/* ── BƯỚC 4: HỒ SƠ NGUYỆN VỌNG & BỘ TỐI ƯU 3 TẦNG PRO ── */}
            {step === 4 && (
              <section className="et-card et-summary-panel et-step-anim">
                <div className="et-summary-head">
                  <div>
                    <h2 className="et-card-title">Hồ sơ nguyện vọng ({aspirationsCount}/3)</h2>
                    <p className="et-card-sub">Phân tầng Mơ ước · Vừa sức · Bảo hiểm theo Bộ GD&amp;ĐT</p>
                  </div>
                  {/* Thanh giả lập điểm thi thử nhỏ gọn ngay góc phải */}
                  <div className="et-sim-pill" title="Kéo thử điểm dự kiến để kiểm tra độ bền hồ sơ">
                    <IcoSliders size={12} />
                    <span>Giả lập:</span>
                    <button
                      type="button"
                      className="et-sim-step"
                      onClick={() => {
                        const delta = exam.scale === 1200 ? 20 : exam.scale === 150 ? 2 : exam.scale === 100 ? 2 : 0.5;
                        setSimScore(Number(Math.max(exam.scale * 0.4, effectivePredScore - delta).toFixed(1)));
                      }}
                      aria-label="Giảm điểm giả lập"
                    >
                      −
                    </button>
                    <b>{effectivePredScore.toFixed(exam.scale === 1200 ? 0 : 1)}đ</b>
                    <button
                      type="button"
                      className="et-sim-step"
                      onClick={() => {
                        const delta = exam.scale === 1200 ? 20 : exam.scale === 150 ? 2 : exam.scale === 100 ? 2 : 0.5;
                        setSimScore(Number(Math.min(exam.scale, effectivePredScore + delta).toFixed(1)));
                      }}
                      aria-label="Tăng điểm giả lập"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Thẻ Radial Health Gauge + Phân bổ 3 tầng trực quan */}
                {aspirationsCount > 0 && (
                  <div className={`et-health-card tone-${portfolioEvaluation.statusTone || 'info'}`}>
                    <SafetyGaugeRing
                      score={portfolioEvaluation.healthScore}
                      tone={portfolioEvaluation.statusTone || 'info'}
                    />
                    <div className="et-health-body">
                      <div className="et-health-top-row">
                        <strong className="et-health-status">{portfolioEvaluation.statusLabel}</strong>
                        <div className="et-tier-dots">
                          <span className={`et-tier-dot ${portfolioEvaluation.tiersCount.reach + portfolioEvaluation.tiersCount.overreach > 0 ? 'on warn' : ''}`}>
                            Mơ ước ({portfolioEvaluation.tiersCount.reach + portfolioEvaluation.tiersCount.overreach})
                          </span>
                          <span className={`et-tier-dot ${portfolioEvaluation.tiersCount.target > 0 ? 'on info' : ''}`}>
                            Vừa sức ({portfolioEvaluation.tiersCount.target})
                          </span>
                          <span className={`et-tier-dot ${portfolioEvaluation.tiersCount.safety > 0 ? 'on ok' : ''}`}>
                            Bảo hiểm ({portfolioEvaluation.tiersCount.safety})
                          </span>
                        </div>
                      </div>
                      <p className="et-health-tip">
                        {portfolioEvaluation.recommendations[0] || 'Cân bằng 3 tầng giúp đảm bảo an toàn đỗ Đại học công lập.'}
                      </p>

                      {/* Nút hành động thông minh 1 chạm */}
                      <div className="et-smart-actions">
                        {portfolioEvaluation.hasInversion && (
                          <button
                            type="button"
                            className="et-smart-chip danger"
                            onClick={handleAutoSortByCutoff}
                          >
                            <IcoAlertTriangle size={12} />
                            <span>Sửa lỗi nghịch đảo tự động</span>
                          </button>
                        )}
                        {!isMaxReached && !portfolioEvaluation.hasSafetyNet && safetyNetSuggestions.length > 0 && (
                          <button
                            type="button"
                            className="et-smart-chip emerald"
                            onClick={() => setShowSafetySuggestions((v) => !v)}
                          >
                            <IcoShieldCheck size={12} />
                            <span>
                              {showSafetySuggestions ? 'Ẩn gợi ý bảo hiểm' : 'Gợi ý 1-chạm trường Bảo hiểm'}
                            </span>
                          </button>
                        )}
                        {portfolioEvaluation.hasBlockMismatch && (
                          <span className="et-smart-chip amber-static">
                            Trộn {portfolioEvaluation.distinctBlocks.join(' & ')} — chú ý phân bổ môn ôn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Gợi ý 1-chạm trường Bảo hiểm an toàn */}
                {showSafetySuggestions && safetyNetSuggestions.length > 0 && !isMaxReached && (
                  <div className="et-safety-drawer">
                    <div className="et-safety-drawer-head">
                      <span><IcoSparkles size={12} /> Gợi ý phao bảo hiểm đúng khối &amp; khu vực (an toàn ≥90%)</span>
                      <button type="button" onClick={() => setShowSafetySuggestions(false)} aria-label="Đóng gợi ý">
                        <IcoClose size={12} />
                      </button>
                    </div>
                    <div className="et-safety-grid">
                      {safetyNetSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="et-safety-card"
                          onClick={() => handleQuickAddSafety(item)}
                        >
                          <div className="et-safety-card-top">
                            <span className="et-code-badge">{item.code}</span>
                            <span className="et-safety-cut">{item.cutoffDisplay}đ</span>
                          </div>
                          <b>{item.major}</b>
                          <small>{item.uni} · {item.bestBlock} · ~{item.winChance || 92}% đỗ</small>
                          <span className="et-safety-add">
                            <IcoPlus size={11} /> Thêm làm NV{aspirationsCount + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Danh sách nguyện vọng siêu gọn & tương tác */}
                <ol className="et-summary-list">
                  {userState.aspirations.map((asp, idx) => {
                    const analysis = portfolioEvaluation.analyzedList[idx];
                    const tier = analysis?.classification;
                    const diffVal = tier?.diff ?? 0;
                    return (
                      <li key={asp.id} className={`et-summary-item tone-${tier?.tierTone || 'info'}`}>
                        <div className="et-prio-col">
                          <span className={`et-prio-badge p${asp.priority}`}>NV{asp.priority}</span>
                          {tier && (
                            <span className={`et-tier-pill tone-${tier.tierTone || 'info'}`}>
                              {tier.tierKey === 'safety'
                                ? 'Bảo hiểm'
                                : tier.tierKey === 'target'
                                ? 'Vừa sức'
                                : tier.tierKey === 'reach'
                                ? 'Mơ ước'
                                : 'Rủi ro'}
                            </span>
                          )}
                        </div>

                        <div className="et-summary-body">
                          <div className="et-summary-title-line">
                            <b>{asp.school.code} — {asp.school.shortName || asp.school.name}</b>
                          </div>
                          <small className="et-summary-meta">
                            {asp.major.name} · Khối <b>{asp.block}</b>
                            {asp.cutoffScore != null && (
                              <span> · Chuẩn {asp.cutoffYear || 2025}: <b>{asp.cutoffScore}đ</b></span>
                            )}
                          </small>
                          {tier && (
                            <span className={`et-tier-delta tone-${tier.tierTone}`}>
                              {diffVal >= 0 ? `+${diffVal}đ trên chuẩn` : `${diffVal}đ so với chuẩn`}
                              {tier.winChance != null && ` · ~${tier.winChance}% đỗ`}
                            </span>
                          )}
                        </div>

                        <div className="et-summary-right">
                          <div className="et-summary-score">
                            <b>{asp.targetScore}<small>/{asp.exam?.scale || 30}</small></b>
                            <span>KHTN {asp.targetChemScore}đ</span>
                          </div>

                          <div className="et-item-controls">
                            {userState.aspirations.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  className="et-ctrl-btn"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveAspiration(idx, -1)}
                                  title="Đẩy lên ưu tiên cao hơn"
                                  aria-label={`Đẩy NV${asp.priority} lên`}
                                >
                                  <IcoArrowUp size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="et-ctrl-btn"
                                  disabled={idx === userState.aspirations.length - 1}
                                  onClick={() => handleMoveAspiration(idx, 1)}
                                  title="Hạ xuống ưu tiên thấp hơn"
                                  aria-label={`Hạ NV${asp.priority} xuống`}
                                >
                                  <IcoArrowDown size={12} />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="et-ctrl-btn"
                              onClick={() => handleEditAspiration(asp)}
                              title="Chỉnh sửa mục tiêu & tổ hợp"
                              aria-label={`Sửa NV${asp.priority}`}
                            >
                              <IcoEdit size={12} />
                            </button>
                            <button
                              type="button"
                              className="et-ctrl-btn danger"
                              onClick={() => handleDeleteAspiration(asp.id)}
                              title="Xóa nguyện vọng"
                              aria-label={`Xóa NV${asp.priority}`}
                            >
                              <IcoTrash size={12} />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {/* Hành động chân trang gọn 1 hàng */}
                <div className="et-summary-actions">
                  <button
                    type="button"
                    className="et-secondary-btn"
                    disabled={isMaxReached}
                    onClick={handleAddAnother}
                  >
                    <IcoPlus size={14} />
                    <span>
                      {isMaxReached
                        ? 'Đã đủ 3/3 nguyện vọng'
                        : `Thêm nguyện vọng (${aspirationsCount}/3)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="et-primary-btn"
                    onClick={() => setStep(5)}
                  >
                    <span>Lộ trình &amp; Test thử</span>
                    <IcoArrowRight size={14} />
                  </button>
                </div>

                <div className="et-compact-skip-row">
                  <button type="button" className="et-skip-link" onClick={handleFinish}>
                    <span>Lưu hồ sơ &amp; vào thẳng bảng Lộ trình</span>
                    <IcoArrowRight size={12} />
                  </button>
                </div>
              </section>
            )}

            {/* ── BƯỚC 5: LỘ TRÌNH 3 BƯỚC & BÀI TEST CHẨN ĐOÁN 12 CÂU ── */}
            {step === 5 && (() => {
              const nv1 = userState.aspirations[0] || (selectedSchool && selectedMajor ? {
                school: selectedSchool,
                major: selectedMajor,
                block: selectedBlock,
                targetScore,
                targetChemScore,
                cutoffScore: suggestion?.cutoffScore,
              } : null);
              const nv1Breakdown = calculateSubjectScoreBreakdown(
                nv1?.block || selectedBlock || 'A00',
                nv1?.targetScore || targetScore || 25.5,
                exam.scale,
              );

              return (
                <section className="et-card et-study-guide-box et-step-anim">
                  {/* 1. Tóm tắt NV1 gọn 1 thẻ */}
                  {nv1 && (
                    <div className="et-guide-goal-card">
                      <div className="et-guide-goal-top">
                        <div className="et-guide-goal-school">
                          <span className="et-code-badge large">{nv1.school?.code}</span>
                          <div className="et-guide-goal-meta">
                            <strong>{nv1.school?.shortName || nv1.school?.name}</strong>
                            <div className="et-guide-goal-sub">
                              {nv1.major?.name} · Khối <b>{nv1.block}</b>
                            </div>
                          </div>
                        </div>
                        <div className="et-guide-goal-score">
                          <small>Mục tiêu NV1</small>
                          <b>{nv1.targetScore}<small>/{exam.scale}</small></b>
                        </div>
                      </div>

                      <div className="et-guide-subjs-strip">
                        {nv1Breakdown.map((subj) => (
                          <div key={subj.subjectName} className="et-guide-subj-chip">
                            <span>{subj.subjectName}</span>
                            <b>{subj.targetScore}đ</b>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Quy trình 3 bước dạng lưới ngang siêu gọn */}
                  <div className="et-guide-steps-grid">
                    <div className="et-guide-mini-step">
                      <div className="et-mini-step-top">
                        <span className="et-step-num-badge">1</span>
                        <span className="et-step-badge blue">Khởi điểm</span>
                      </div>
                      <b>Test chẩn đoán 12 câu</b>
                      <p>Đo xuất phát điểm, gán chỉ số Elo &amp; khoanh lỗ hổng kiến thức.</p>
                    </div>
                    <div className="et-guide-mini-step">
                      <div className="et-mini-step-top">
                        <span className="et-step-num-badge">2</span>
                        <span className="et-step-badge purple">Tăng tốc</span>
                      </div>
                      <b>Lộ trình 3 giai đoạn</b>
                      <p>Nền tảng 7.0+ → Chuyên đề đòn bẩy 8.5 → Vận dụng cao 9.0+.</p>
                    </div>
                    <div className="et-guide-mini-step">
                      <div className="et-mini-step-top">
                        <span className="et-step-num-badge">3</span>
                        <span className="et-step-badge green">Về đích</span>
                      </div>
                      <b>Luyện đề &amp; Sổ lỗi sai</b>
                      <p>Thi thử bấm giờ, chấm OMR tự động &amp; tối ưu tăng trưởng Elo.</p>
                    </div>
                  </div>

                  {/* 3. Thẻ CTA Test chẩn đoán nổi bật */}
                  <div className="et-diag-cta-card">
                    <div className="et-diag-cta-glow" aria-hidden="true" />
                    <div className="et-diag-cta-header">
                      <div className="et-diag-cta-badge">
                        <IcoAward size={12} />
                        <span>KHUYÊN DÙNG NGAY · ~10 PHÚT</span>
                      </div>
                      <h3 className="et-diag-cta-title">
                        Bài test chẩn đoán năng lực đầu vào (12 câu)
                      </h3>
                      <p className="et-diag-cta-desc">
                        Mở khóa ngay Điểm dự đoán cá nhân hóa, hệ số Elo và bản đồ chuyên đề cần ưu tiên cho mục tiêu {nv1?.targetScore || targetScore}đ.
                      </p>
                    </div>

                    <div className="et-diag-features-row">
                      <span><IcoTargetSmall size={12} /> 3 mức độ phân loại</span>
                      <span><IcoBolt size={12} /> Tính Elo &amp; điểm dự đoán</span>
                      <span><IcoCompass size={12} /> Chỉ rõ chương yếu</span>
                    </div>

                    <button
                      type="button"
                      className="et-primary-btn et-diag-cta-btn"
                      onClick={handleStartDiagnostic}
                    >
                      <IcoBolt size={16} />
                      <span>Bắt đầu làm bài test chẩn đoán ngay</span>
                      <IcoArrowRight size={15} />
                    </button>
                  </div>

                  <div className="et-step-footer">
                    <button type="button" className="et-back-link" onClick={() => setStep(4)}>
                      <IcoArrowLeft size={14} />
                      <span>Quay lại hồ sơ</span>
                    </button>
                    <button type="button" className="et-skip-link" onClick={handleFinish}>
                      <span>Để sau, vào thẳng Lộ trình</span>
                      <IcoArrowRight size={12} />
                    </button>
                  </div>
                </section>
              );
            })()}
          </main>

          {/* CỘT PHẢI: SÂN KHẤU LINH VẬT ELEC AI + BONG BÓNG THOẠI GLASSMORPHIC */}
          <aside className="et-right-col">
            <ElecCompanionStage
              mood={displayMood}
              message={displayMessage}
              step={step}
              onMascotTap={handleMascotTap}
              cheerActive={Boolean(activeCheer)}
              quickStats={quickStats}
            />
          </aside>
        </div>
      </div>
    </div>,
    document.body,
  );
}
