/* ============================================================
   learnerIntelligence.js — BỘ NÃO THẤU HIỂU NGƯỜI HỌC TOÀN HỆ THỐNG ELEC AI
   ------------------------------------------------------------
   Nguồn chân lý duy nhất (Single Source of Truth) kết nối:
     1. Khảo sát đầu vào (OnboardingSurveyModal)
     2. Hồ sơ & Bộ nhớ AI (userProfileService + aiMemory)
     3. Nguyện vọng Đại học (aspirationService + studentAnalytics)
     4. Toàn bộ Động cơ AI (ai.js, AIChat, ElecAiAgentSidebar, StudentAiContextDock,
        DocStudio, AIQuizGenerator, CareerPath, aiTutorService, examAiUtils)
     5. Toàn bộ Lộ trình & Kế hoạch học (autoRoadmapEngine, RoadmapPage,
        StudyPlanCard, weeklyPlanService, Home Dashboard)

   Đảm bảo: Bất kỳ AI hay lộ trình nào trên toàn website đều hiểu sâu:
     • Học sinh là ai, học lớp mấy, đang thi kỳ thi gì, còn bao nhiêu ngày
     • Điểm xuất phát thật, đích đến điểm số / trường mơ ước, khoảng cách cần bù
     • Đang học tổ hợp / môn nào, yếu chính xác chương nào (khớp ID CURRICULUM_NODES)
     • Rào cản tâm lý / kỹ năng lớn nhất (bẫy Đúng/Sai, mất gốc, bấm Casio, mất tập trung...)
     • Muốn AI đồng hành theo phong cách nào & học bao nhiêu phút/ngày, khung giờ nào
   ============================================================ */

import { auth } from './firebase.js';
import {
  getUserProfile,
  saveUserProfile,
  USER_PROFILE_CHANGE_EVENT,
} from './userProfileService.js';
import {
  loadProfile as loadAiMemoryProfile,
  saveProfile as saveAiMemoryProfile,
  noteWeakTopic,
} from './aiMemory.js';
import {
  getUserAspirationsState,
  setSelectedExam,
  upsertAspiration,
  updateUserSettings,
  getSchoolById,
  getMajorsBySchool,
} from './aspirationService.js';
import { savePlanSettings } from './studyPlanStore.js';
import {
  CURRICULUM_NODES,
  SUBJECT_META,
  getSubjectsForBlock,
  getCurriculumChapters,
} from '../data/curriculumDag.js';
import { getOnboardingConfig } from './onboardingConfig.js';

export const LEARNER_INTEL_SYNC_EVENT = 'elec-learner-intelligence-sync';

/* ============================================================
   1. DANH MỤC CHUẨN (DÙNG CHUNG CHO KHẢO SÁT, AI, LỘ TRÌNH & HOME)
   ============================================================ */

export const SURVEY_GOALS = [
  {
    id: 'thptqg',
    title: 'Ôn thi Tốt nghiệp THPT & Xét ĐH',
    short: 'Thi THPTQG & ĐH',
    desc: 'Bám cấu trúc 3 phần Bộ GD&ĐT 2025–2026 (Trắc nghiệm · Đúng/Sai · Trả lời ngắn)',
    defaultExamType: 'THPTQG',
    defaultTarget10: 8.5,
  },
  {
    id: 'dgnl',
    title: 'Ôn thi ĐGNL (HSA / V-ACT) & ĐGTD (TSA)',
    short: 'ĐGNL / ĐGTD',
    desc: 'Tư duy định lượng, xử lý số liệu KHTN thực nghiệm & đọc hiểu tốc độ cao',
    defaultExamType: 'HSA',
    defaultTarget10: 8.5,
  },
  {
    id: 'hoc_tot',
    title: 'Học chắc trên lớp & Kéo GPA học kỳ',
    short: 'Học tốt & GPA',
    desc: 'Hiểu sâu bản chất SGK GDPT 2018, đạt 8.5–9+ kiểm tra 15p, giữa kỳ & cuối kỳ',
    defaultExamType: 'SCHOOL',
    defaultTarget10: 8.25,
  },
  {
    id: 'hsg',
    title: 'Ôn Học sinh giỏi / Trường Chuyên',
    short: 'HSG / Chuyên',
    desc: 'Bài toán vận dụng cao, lập luận chuyên sâu, cơ chế phản ứng & Olympiad',
    defaultExamType: 'HSG',
    defaultTarget10: 9.5,
  },
  {
    id: 'giang_day',
    title: 'Giảng dạy & Tạo đề kiểm tra',
    short: 'Giáo viên',
    desc: 'Soạn đề chuẩn ma trận 2025–2026, chấm OMR & phân tích lỗ hổng lớp học',
    defaultExamType: 'THPTQG',
    defaultTarget10: 9.0,
  },
];

export const EXAM_HORIZONS = [
  { id: '2w', label: 'Trong 2 tuần tới', sub: 'Nước rút kiểm tra / thi thử', days: 14 },
  { id: '1m', label: 'Trong 1 tháng tới', sub: 'Thi giữa kỳ / cuối kỳ', days: 30 },
  { id: '3m', label: '2 – 3 tháng tới', sub: 'Giai đoạn tăng tốc luyện đề', days: 90 },
  { id: '6m', label: 'Học kỳ này (4–6 tháng)', sub: 'Đủ thời gian vá gốc & về đích', days: 165 },
  { id: 'thptqg', label: 'Kỳ thi THPTQG sắp tới', sub: 'Mốc chuẩn cuối tháng 6', days: null },
  { id: '1y', label: 'Còn hơn 1 năm (Lớp 10–11)', sub: 'Xây nền tảng vững từ sớm', days: 365 },
];

export const SURVEY_SUBJECTS = [
  { id: 'hoa_hoc', key: 'hoa', label: 'Hóa học', short: 'Hóa', accent: '#0891b2' },
  { id: 'vat_ly', key: 'ly', label: 'Vật lí', short: 'Lý', accent: '#7c3aed' },
  { id: 'sinh_hoc', key: 'sinh', label: 'Sinh học', short: 'Sinh', accent: '#059669' },
  { id: 'toan', key: 'toan', label: 'Toán học', short: 'Toán', accent: '#2563eb' },
];

export const SURVEY_BLOCKS = [
  { id: 'A00', label: 'Khối A00', sub: 'Toán · Vật lí · Hóa học', subjects: ['toan', 'vat_ly', 'hoa_hoc'] },
  { id: 'B00', label: 'Khối B00', sub: 'Toán · Hóa học · Sinh học', subjects: ['toan', 'hoa_hoc', 'sinh_hoc'] },
  { id: 'A01', label: 'Khối A01', sub: 'Toán · Vật lí · Tiếng Anh', subjects: ['toan', 'vat_ly'] },
  { id: 'D07', label: 'Khối D07', sub: 'Toán · Hóa học · Tiếng Anh', subjects: ['toan', 'hoa_hoc'] },
  { id: 'A02', label: 'Khối A02', sub: 'Toán · Vật lí · Sinh học', subjects: ['toan', 'vat_ly', 'sinh_hoc'] },
  { id: 'DGNL', label: 'ĐGNL / Tổng hợp KHTN', sub: 'Đa môn Lý · Hóa · Sinh · Toán', subjects: ['hoa_hoc', 'vat_ly', 'sinh_hoc', 'toan'] },
  { id: 'other', label: 'Chưa chốt / Tự chọn môn', sub: 'Học theo môn bạn chọn bên trên', subjects: null },
];

export const SURVEY_LEVELS = [
  {
    id: 'mat_goc',
    title: 'Mất gốc / Xây lại từ đầu',
    band: 'Dưới 5.5đ',
    defaultCurrent10: 4.5,
    defaultTarget10: 7.5,
    desc: 'Cần AI giải chậm từ khái niệm gốc, công thức cơ bản & ví dụ cực dễ hiểu',
  },
  {
    id: 'trung_binh',
    title: 'Trung bình – Khá',
    band: '6.0 – 7.5đ',
    defaultCurrent10: 6.5,
    defaultTarget10: 8.25,
    desc: 'Làm được câu cơ bản nhưng hay sai vặt lý thuyết và vướng bài vận dụng',
  },
  {
    id: 'kha_gioi',
    title: 'Khá – Giỏi',
    band: '7.75 – 8.5đ',
    defaultCurrent10: 8.0,
    defaultTarget10: 9.0,
    desc: 'Muốn khóa trọn điểm Phần II Đúng/Sai và bứt phá câu phân loại Phần III',
  },
  {
    id: 'thu_khoa',
    title: 'Săn 9+ / Mục tiêu Thủ khoa',
    band: '8.75 – 10đ',
    defaultCurrent10: 8.75,
    defaultTarget10: 9.75,
    desc: 'Tối ưu tốc độ 50 phút, mẹo Casio nâng cao & xử lý gọn câu vận dụng cao',
  },
];

export const STUDY_BLOCKERS = [
  {
    id: 'sai_bay_ds',
    label: 'Hay dính bẫy Đúng/Sai Phần II',
    hint: 'AI luôn gạch chân từ khóa bẫy & điều kiện ẩn',
  },
  {
    id: 'mat_goc',
    label: 'Hổng kiến thức gốc từ lớp dưới',
    hint: 'Lộ trình ưu tiên vá chương tiên quyết trước',
  },
  {
    id: 'cham_tinh_toan',
    label: 'Tính toán chậm / hay bấm nhầm Casio',
    hint: 'AI ưu tiên bảo toàn nhanh & hướng dẫn phím fx-580VN X',
  },
  {
    id: 'chua_co_lo_trinh',
    label: 'Chưa có lộ trình, hay học lan man',
    hint: 'Tự động chia rõ 3 chặng & kế hoạch 7 ngày cụ thể',
  },
  {
    id: 'hoc_truoc_quen_sau',
    label: 'Học trước quên sau, khó nhớ công thức',
    hint: 'Tăng cường Flashcard SRS & mẹo nhớ ngắn cuối mỗi câu',
  },
  {
    id: 'ap_luc_thoi_gian',
    label: 'Thi 50 phút thường không kịp giờ',
    hint: 'Rèn chiến thuật phân bổ giây/câu cho 3 phần thi',
  },
];

export const SURVEY_AI_STYLES = [
  {
    id: 'step_by_step',
    title: 'Chi tiết từng bước',
    badge: 'Dễ theo dõi',
    desc: 'Đọc đề → Công thức → Thay số → Kiểm tra lại & Mẹo nhớ',
    chatMode: 'detail',
    sidebarPersona: 'gentle',
    dockPersona: 'fast',
    sampleReply: 'Bước 1: Đổi thể tích về điều kiện chuẩn đkc (24,79 L/mol) → n = 0,2 mol. Bước 2: Viết bảo toàn e: 3·n(Fe) = 3·n(NO) → m(Fe) = 11,2g. Mẹo nhớ: Luôn check HNO₃ loãng hay đặc!',
  },
  {
    id: 'socratic',
    title: 'Gợi mở tư duy (Socratic)',
    badge: 'Nhớ lâu gấp 2',
    desc: 'AI gợi ý từng chặng nhỏ để bạn tự bật ra cách giải thay vì chép đáp án',
    chatMode: 'steps',
    sidebarPersona: 'socratic',
    dockPersona: 'socratic',
    sampleReply: 'Khoan vội bấm máy nhé! Trước hết bạn nhìn xem trong phản ứng Fe + HNO₃ loãng sinh khí NO, số oxi hóa của Fe và N thay đổi như thế nào? Thử viết 2 quá trình nhường – nhận e xem nào!',
  },
  {
    id: 'concise',
    title: 'Siêu tốc 30s & Mẹo Casio',
    badge: 'Chiến thần 9+',
    desc: 'Chốt công thức giải nhanh, bấm máy fx-580VN X & chỉ thẳng 1 bẫy lớn nhất',
    chatMode: 'auto',
    sidebarPersona: 'tactical',
    dockPersona: 'fast',
    sampleReply: 'Dùng bảo toàn e 1 dòng: n(Fe) = n(NO) = 0,2 mol ⇒ m = 0,2 × 56 = 11,2g. Bấm Casio: 4.958 ÷ 24.79 × 56 = 11,2. Bẫy đề: Coi chừng đề cho Fe dư tạo Fe²⁺!',
  },
  {
    id: 'friendly',
    title: 'Dịu dàng & Khích lệ',
    badge: 'Hết áp lực',
    desc: 'Giảng cực gần gũi như anh/chị khóa trên, chia nhỏ bài để hết sợ môn khó',
    chatMode: 'detail',
    sidebarPersona: 'gentle',
    dockPersona: 'socratic',
    sampleReply: 'Bài này nhìn dài nhưng thật ra chỉ có 1 ý siêu dễ thương thôi! Mình cùng gỡ từng nút một nhé: trước tiên ta tính số mol khí NO ở đkc bằng cách chia 24,79...',
  },
  {
    id: 'strict_coach',
    title: 'Huấn luyện viên Kỷ luật',
    badge: 'Chốt KPI',
    desc: 'Chỉ thẳng lỗ hổng, ép tốc độ làm bài & đặt KPI câu đúng mỗi ngày',
    chatMode: 'check',
    sidebarPersona: 'strict',
    dockPersona: 'trap',
    sampleReply: 'Bạn đang chậm ở bước đổi đkc (24,79) và dễ rơi điểm Phần II. KPI hôm nay: xử gọn 10 câu Bảo toàn e dưới 8 phút, sai dưới 1 câu. Bắt đầu ngay câu 1!',
  },
];

export const LEARNING_METHODS = [
  { id: 'mixed', label: 'Cân bằng 50/50', desc: 'Lý thuyết ngắn + Luyện bài ngay' },
  { id: 'practice_first', label: 'Thực chiến luyện đề', desc: 'Làm đề trước, sai đâu vá đó' },
  { id: 'theory_first', label: 'Chắc gốc lý thuyết', desc: 'Học kỹ SGK trước khi làm bài' },
  { id: 'flashcard_srs', label: 'Flashcard & Công thức', desc: 'Ôn lặp ngắt quãng nhớ lâu' },
];

export const STUDY_WINDOWS = [
  { id: 'morning', label: 'Sáng sớm', time: '5h – 8h' },
  { id: 'afternoon', label: 'Buổi chiều', time: '14h – 18h' },
  { id: 'evening', label: 'Buổi tối', time: '19h – 22h' },
  { id: 'night', label: 'Đêm khuya', time: 'Sau 22h' },
];

export const DAILY_MINUTE_OPTIONS = [
  { value: 20, label: '20 phút / ngày', hint: 'Nhẹ nhàng giữ chuỗi đều' },
  { value: 30, label: '30 phút / ngày', hint: 'Chuẩn cân bằng (Khuyên dùng)' },
  { value: 45, label: '45 phút / ngày', hint: 'Tăng tốc rõ sau 2 tuần' },
  { value: 60, label: '60 phút / ngày', hint: 'Bứt phá điểm số mục tiêu' },
  { value: 90, label: '90+ phút / ngày', hint: 'Cường độ cao săn 9+' },
];

/* Map từ mã môn survey ('hoa_hoc') <-> mã môn KHTN nội bộ ('hoa') */
const SURVEY_SUB_TO_KEY = {
  hoa_hoc: 'hoa',
  vat_ly: 'ly',
  sinh_hoc: 'sinh',
  hoa: 'hoa',
  ly: 'ly',
  sinh: 'sinh',
};

const KEY_TO_SURVEY_SUB = {
  hoa: 'hoa_hoc',
  ly: 'vat_ly',
  sinh: 'sinh_hoc',
};

/* ============================================================
   2. TIỆN ÍCH CƠ BẢN & AUTO-RESOLVE UID AN TOÀN
   ============================================================ */

function safeGetLS(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetLS(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, val);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: key }));
    }
  } catch { /* ignore storage quota */ }
}

/**
 * Tự động tìm uid đang đăng nhập nếu caller (vd: DocStudio, AIQuizGenerator, CareerPath...)
 * quên truyền opts.uid vào askAI(). Đảm bảo 100% AI trong app đều đọc được hồ sơ người học!
 */
export function resolveActiveUid(explicitUid = null) {
  if (explicitUid && explicitUid !== 'guest') return String(explicitUid);
  try {
    const curUid = auth?.currentUser?.uid;
    if (curUid) return String(curUid);
  } catch { /* test / SSR */ }
  const owner = safeGetLS('cs-study-owner');
  if (owner && owner !== 'guest') return owner;
  return explicitUid ? String(explicitUid) : 'guest';
}

export function gradeStringToNum(gradeStr = '') {
  const m = String(gradeStr || '').match(/\b(10|11|12)\b/);
  return m ? m[1] : 'all';
}

export function gradeStringToRoadmapLevelKey(gradeStr = '') {
  const num = gradeStringToNum(gradeStr);
  if (num === '10') return 'lop10';
  if (num === '11') return 'lop11';
  if (num === '12') return 'lop12';
  return 'lop12';
}

export function computeExamDateFromHorizon(horizonId = 'thptqg', now = Date.now()) {
  const d = new Date(now);
  if (horizonId === 'thptqg' || !horizonId) {
    const year = d.getMonth() >= 6 ? d.getFullYear() + 1 : d.getFullYear();
    return `${year}-06-26`;
  }
  const found = EXAM_HORIZONS.find((h) => h.id === horizonId);
  const days = found?.days || 150;
  const target = new Date(now + days * 86400000);
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function subjectIdsToKhtnKeys(subjects = [], examBlock = '') {
  const keys = [];
  (Array.isArray(subjects) ? subjects : []).forEach((s) => {
    const k = SURVEY_SUB_TO_KEY[s];
    if (k && !keys.includes(k)) keys.push(k);
  });
  if (keys.length === 0 && examBlock && examBlock !== 'other') {
    const fromBlock = getSubjectsForBlock(examBlock);
    fromBlock.forEach((k) => {
      if (SUBJECT_META[k] && !keys.includes(k)) keys.push(k);
    });
  }
  return keys.length ? keys : ['hoa'];
}

/**
 * Lấy danh sách chuyên đề THẬT từ CURRICULUM_NODES theo môn & khối lớp người dùng chọn
 * để hiển thị ở Bước 3 khảo sát (100% đồng bộ ID với Lộ trình & DAG!).
 */
export function getDynamicWeakTopicOptions({ subjects = ['hoa_hoc', 'vat_ly'], grade = '', examBlock = '' } = {}) {
  const khtnKeys = subjectIdsToKhtnKeys(subjects, examBlock);
  const gNum = Number(gradeStringToNum(grade));
  const out = [];

  khtnKeys.forEach((subKey) => {
    const nodes = getCurriculumChapters(subKey) || [];
    // Ưu tiên chương cùng khối lớp (hoặc lớp 12 trọng tâm nếu đang ôn THPTQG / Tự do)
    const prioritized = [...nodes].sort((a, b) => {
      const aMatch = Number.isFinite(gNum) && a.grade === gNum ? 1 : 0;
      const bMatch = Number.isFinite(gNum) && b.grade === gNum ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      // Nếu là lớp 12 / tự do, ưu tiên trọng số đề thi cao nhất
      return (b.examWeight || 0) - (a.examWeight || 0);
    });

    const perSubjectLimit = khtnKeys.length === 1 ? 8 : khtnKeys.length === 2 ? 5 : 4;
    prioritized.slice(0, perSubjectLimit).forEach((n) => {
      out.push({
        id: n.id,
        name: n.name,
        grade: n.grade,
        subjectKey: subKey,
        subjectShort: SUBJECT_META[subKey]?.shortName || subKey,
        questionsInExam: n.questionsInExam || '',
      });
    });
  });

  // Gộp thêm chuyên đề bổ sung do Admin cấu hình (nếu có)
  try {
    const cfg = getOnboardingConfig();
    const extras = (cfg.customExtraTopics || []).filter(
      (t) => t.enabled !== false && khtnKeys.includes(t.subjectKey)
    );
    extras.forEach((t) => {
      if (!out.some((x) => x.id === t.id)) {
        out.push({
          id: t.id,
          name: t.name,
          grade: t.grade || 12,
          subjectKey: t.subjectKey,
          subjectShort: SUBJECT_META[t.subjectKey]?.shortName || t.subjectKey,
          questionsInExam: t.questionsInExam || 'Chuyên đề mở rộng',
        });
      }
    });
  } catch { /* ignore */ }

  return out;
}

/* ============================================================
   3. DỰNG BỨC TRANH THẤU HIỂU NGƯỜI HỌC (LEARNER INTELLIGENCE PROFILE)
   ============================================================ */

export function buildLearnerProfile(explicitUid = null, userFallback = null) {
  const uid = resolveActiveUid(explicitUid);
  const userProf = getUserProfile(uid, userFallback);
  const survey = userProf?.survey || {};
  const aiMem = loadAiMemoryProfile(uid);

  let aspState = null;
  try {
    aspState = getUserAspirationsState(uid);
  } catch { /* ignore */ }
  const activeAsp = aspState?.activeAspiration || aspState?.aspirations?.[0] || null;

  const isCompleted = Boolean(survey.completed);
  const displayName = userProf?.fullName || aiMem?.displayName || userFallback?.displayName || '';
  const grade = userProf?.grade || aiMem?.grade || '';
  const gradeNum = gradeStringToNum(grade);

  const cfg = getOnboardingConfig();
  const cfgGoals = cfg.goals?.length ? cfg.goals : SURVEY_GOALS;
  const cfgStyles = cfg.aiStyles?.length ? cfg.aiStyles : SURVEY_AI_STYLES;

  const goalId = survey.goal || aiMem?.goal || (survey.role === 'teacher' ? 'giang_day' : 'thptqg');
  const goalMeta = cfgGoals.find((g) => g.id === goalId)
    || SURVEY_GOALS.find((g) => g.id === goalId)
    || cfgGoals[0]
    || SURVEY_GOALS[0];

  const examType = survey.examType || activeAsp?.examId || aiMem?.examType || goalMeta.defaultExamType || 'THPTQG';
  const examBlock = survey.examBlock || activeAsp?.block || aiMem?.examBlock || '';

  const subjects = (Array.isArray(survey.subjects) && survey.subjects.length)
    ? survey.subjects
    : (Array.isArray(aiMem?.subjects) && aiMem.subjects.length ? aiMem.subjects : []);
  const khtnSubjects = subjectIdsToKhtnKeys(subjects, examBlock);
  const primarySubjectKey = (survey.primarySubject && SUBJECT_META[survey.primarySubject])
    ? survey.primarySubject
    : khtnSubjects[0] || 'hoa';

  const levelId = survey.currentLevel || aiMem?.currentLevel || 'trung_binh';
  const levelMeta = SURVEY_LEVELS.find((l) => l.id === levelId) || SURVEY_LEVELS[1];

  const currentScore10 = Number(survey.currentScore10) || Number(aiMem?.currentScore10) || levelMeta.defaultCurrent10;
  const aspTarget10 = Number.isFinite(activeAsp?.targetChemScore) ? Number(activeAsp.targetChemScore) : 0;
  const targetScore10 = Number(survey.targetScore10) || aspTarget10 || Number(aiMem?.targetScore10) || levelMeta.defaultTarget10;
  const targetScore30 = Number(survey.targetScore30)
    || Number(activeAsp?.targetScore)
    || Number(aiMem?.targetScore30)
    || Number((targetScore10 * 3).toFixed(1));
  const scoreGap10 = Math.max(0, Math.round((targetScore10 - currentScore10) * 100) / 100);

  const targetSchoolCode = activeAsp?.school?.code || survey.targetSchoolCode || '';
  const targetSchoolName = activeAsp?.school?.name || survey.targetSchoolName || aiMem?.targetSchoolName || '';
  const targetMajorName = activeAsp?.major?.name || survey.targetMajorName || aiMem?.targetMajorName || '';

  const aiStyleId = survey.aiStyle || aiMem?.aiStyle || 'step_by_step';
  const aiStyleMeta = cfgStyles.find((s) => s.id === aiStyleId)
    || SURVEY_AI_STYLES.find((s) => s.id === aiStyleId)
    || cfgStyles[0]
    || SURVEY_AI_STYLES[0];

  const dailyMinutes = Number(survey.dailyMinutes) || Number(aiMem?.dailyMinutes) || 30;
  const weeklyHours = Math.max(2, Math.round((dailyMinutes * 7) / 60 * 10) / 10);
  const studyWindow = survey.studyWindow || aiMem?.studyWindow || 'evening';
  const learningMethod = survey.learningMethod || aiMem?.learningMethod || 'mixed';

  const weakTopicIds = Array.isArray(survey.weakTopicIds) ? survey.weakTopicIds.filter(Boolean) : [];
  const weakAreas = Array.isArray(survey.weakAreas) && survey.weakAreas.length
    ? survey.weakAreas
    : (aiMem?.weakTopics || []).map((w) => w?.topic).filter(Boolean).slice(0, 5);
  const studyBlockers = Array.isArray(survey.studyBlockers) && survey.studyBlockers.length
    ? survey.studyBlockers
    : (Array.isArray(aiMem?.studyBlockers) ? aiMem.studyBlockers : []);
  const customNote = String(survey.customNote || aiMem?.notes || '').trim();

  const examDate = survey.examDate || aiMem?.examDate || computeExamDateFromHorizon(survey.examHorizon || 'thptqg');
  const daysLeft = Math.max(7, Math.ceil((Date.parse(examDate) - Date.now()) / 86400000));

  // Dự báo số tuần đạt mục tiêu dựa theo khoảng cách điểm và nhịp học hằng ngày
  const gainPerWeek = Math.max(0.18, (dailyMinutes / 30) * 0.28);
  const estimatedWeeksToGoal = scoreGap10 <= 0.25
    ? 2
    : Math.min(24, Math.max(3, Math.ceil(scoreGap10 / gainPerWeek)));

  // Tìm 3 chuyên đề ưu tiên thật từ CURRICULUM_NODES
  const priorityChapters = [];
  const seenIds = new Set();
  weakTopicIds.forEach((cid) => {
    const node = CURRICULUM_NODES[cid];
    if (node && !seenIds.has(cid)) {
      seenIds.add(cid);
      priorityChapters.push({
        id: node.id,
        name: node.name,
        subjectKey: node.subject,
        subjectName: SUBJECT_META[node.subject]?.shortName || node.subject,
        reason: 'Bạn đánh dấu cần vá gấp trong khảo sát',
      });
    }
  });
  if (priorityChapters.length < 3) {
    khtnSubjects.forEach((subKey) => {
      const nodes = getCurriculumChapters(subKey) || [];
      const sorted = [...nodes].sort((a, b) => {
        const gMatchA = gradeNum !== 'all' && String(a.grade) === gradeNum ? 1 : 0;
        const gMatchB = gradeNum !== 'all' && String(b.grade) === gradeNum ? 1 : 0;
        if (gMatchA !== gMatchB) return gMatchB - gMatchA;
        return (b.examWeight || 0) - (a.examWeight || 0);
      });
      sorted.forEach((node) => {
        if (priorityChapters.length < 3 && !seenIds.has(node.id)) {
          seenIds.add(node.id);
          priorityChapters.push({
            id: node.id,
            name: node.name,
            subjectKey: node.subject,
            subjectName: SUBJECT_META[node.subject]?.shortName || node.subject,
            reason: `Trọng số cao (${node.questionsInExam || '3–4 câu'} đề thi)`,
          });
        }
      });
    });
  }

  // Gợi ý 3 chặng lộ trình cá nhân hóa thực tế
  const phases = levelId === 'mat_goc'
    ? [
        { step: 1, title: 'Khóa gốc & Công thức lõi', range: `${currentScore10} → ${Math.min(targetScore10, 6.5)}đ`, desc: 'Vá lỗ hổng khái niệm cơ bản, chắc 100% câu Nhận biết Phần I.' },
        { step: 2, title: 'Chắc Thông hiểu & Chặn sai vặt', range: `6.5 → ${Math.min(targetScore10, 7.75)}đ`, desc: 'Làm chủ kỹ thuật đọc đề Đúng/Sai Phần II & bấm Casio chính xác.' },
        { step: 3, title: 'Luyện đề chuẩn 50 phút', range: `→ Đích ${targetScore10}đ`, desc: 'Thi thử bấm giờ, ôn lại Sổ lỗi sai bằng lặp lại ngắt quãng SRS.' },
      ]
    : levelId === 'thu_khoa'
      ? [
          { step: 1, title: 'Quét sạch bẫy Đúng/Sai Phần II', range: `${currentScore10} → 9.0đ`, desc: 'Triệt tiêu 100% lỗi chủ quan lý thuyết & điều kiện thí nghiệm.' },
          { step: 2, title: 'Chinh phục Phần III & VDC', range: `9.0 → ${targetScore10}đ`, desc: 'Giải nhanh bài toán tổng hợp bằng bảo toàn, quy đổi & Casio nâng cao.' },
          { step: 3, title: 'Tối ưu tốc độ phòng thi 50 phút', range: `Khóa đích ${targetScore10}đ`, desc: 'Rèn nhịp < 90s/câu khó, thi thử liên trường & phân tích phổ sai.' },
        ]
      : [
          { step: 1, title: 'Vá ngay chuyên đề yếu trọng tâm', range: `${currentScore10} → ${Math.min(targetScore10, Number((currentScore10 + scoreGap10 * 0.45).toFixed(2)))}đ`, desc: `Tập trung 2 tuần đầu xử gọn ${priorityChapters[0]?.name || 'chương trọng số cao'}.` },
          { step: 2, title: 'Bứt phá Phần II Đúng/Sai & Phần III', range: `→ ${Math.min(targetScore10, Number((currentScore10 + scoreGap10 * 0.8).toFixed(2)))}đ`, desc: 'Luyện câu vận dụng thực tế GDPT 2018 & tăng tốc độ tính toán.' },
          { step: 3, title: 'Luyện đề thực chiến & Khóa điểm', range: `→ Đích ${targetScore10}đ`, desc: `Duy trì ${dailyMinutes}p/ngày, làm đề 50 phút & dọn sạch Sổ lỗi sai.` },
        ];

  return {
    uid,
    isCompleted,
    hasAnyData: Boolean(isCompleted || grade || activeAsp || subjects.length || weakAreas.length || customNote),
    role: survey.role || (goalId === 'giang_day' ? 'teacher' : 'student'),
    displayName,
    grade,
    gradeNum,
    province: userProf?.province || '',
    highSchool: userProf?.highSchool || '',
    goalId,
    goalLabel: goalMeta.title,
    goalShort: goalMeta.short,
    examType,
    examHorizon: survey.examHorizon || 'thptqg',
    examDate,
    daysLeft,
    subjects,
    khtnSubjects,
    primarySubjectKey,
    primarySubjectName: SUBJECT_META[primarySubjectKey]?.name || 'Hóa học',
    examBlock,
    levelId,
    levelTitle: levelMeta.title,
    currentScore10,
    targetScore10,
    targetScore30,
    scoreGap10,
    targetSchoolCode,
    targetSchoolName,
    targetMajorName,
    aiStyleId,
    aiStyleTitle: aiStyleMeta.title,
    mappedChatMode: aiStyleMeta.chatMode,
    mappedSidebarPersona: aiStyleMeta.sidebarPersona,
    mappedDockPersona: aiStyleMeta.dockPersona,
    weakAreas,
    weakTopicIds,
    studyBlockers,
    learningMethod,
    studyWindow,
    dailyMinutes,
    weeklyHours,
    customNote,
    estimatedWeeksToGoal,
    priorityChapters,
    phases,
  };
}

/* ============================================================
   4. DỰNG KHỐI CHỈ DẪN THẤU HIỂU TOÀN CỤC CHO MỌI AI TRÊN WEBSITE
   ============================================================ */

const BLOCKER_DIRECTIVES = {
  sai_bay_ds: 'Người học hay mất điểm câu Đúng/Sai Phần II → luôn chỉ rõ 1 từ khóa bẫy hoặc điều kiện ẩn trong lý thuyết/thí nghiệm.',
  mat_goc: 'Người học đang mất gốc → giải thích từ bản chất gốc rễ bằng ví dụ trực quan, tránh dùng từ hàn lâm nhảy cóc, hỏi xác nhận nhẹ sau bước quan trọng.',
  cham_tinh_toan: 'Người học tính toán chậm → luôn kèm hướng dẫn mẹo tính nhanh (bảo toàn, quy đổi) hoặc phím bấm Casio fx-580VN X.',
  chua_co_lo_trinh: 'Người học dễ học lan man → sau khi giải đáp, gợi ý 1 bước nhỏ rõ ràng tiếp theo để làm ngay trong 10–15 phút.',
  hoc_truoc_quen_sau: 'Người học hay quên công thức → luôn chốt 1 quy tắc/công thức lõi dễ nhớ ở cuối câu trả lời.',
  ap_luc_thoi_gian: 'Người học bị áp lực thời gian 50 phút → ưu tiên đường đi ngắn nhất và nhắc mẹo phân bổ giây/câu khi làm đề.',
};

/**
 * Trả về khối ngữ cảnh chuẩn để tiêm tự động vào mọi lệnh gọi AI trên toàn web
 * (AIChat, ElecAiAgentSidebar, StudentAiContextDock, DocStudio, AIQuizGenerator,
 *  CareerPath, aiTutorService, ExamAiDiagnostic, ChalkboardView...).
 */
export function buildGlobalAiLearnerContext(explicitUid = null, { compact = false } = {}) {
  const intel = buildLearnerProfile(explicitUid);
  if (!intel.hasAnyData || intel.role === 'teacher') return '';

  const lines = [];
  const who = [
    intel.displayName ? `Tên: "${intel.displayName}"` : '',
    intel.grade || '',
    intel.highSchool ? `Trường ${intel.highSchool}` : '',
  ].filter(Boolean).join(' · ');
  if (who) lines.push(`Học viên: ${who}.`);

  const targetLine = intel.targetSchoolName
    ? `${intel.goalLabel} (${intel.examType}) — Đích: ${intel.targetSchoolName}${intel.targetMajorName ? ` · Ngành ${intel.targetMajorName}` : ''} (Mục tiêu ${intel.targetScore10}/10đ môn trọng tâm, ~${intel.targetScore30}/30đ, còn ~${intel.daysLeft} ngày).`
    : `${intel.goalLabel} (${intel.examType}) — Hiện tại ~${intel.currentScore10}/10đ → Mục tiêu ${intel.targetScore10}/10đ (còn ~${intel.daysLeft} ngày).`;
  lines.push(`Mục tiêu & Đích đến: ${targetLine}`);

  const subNames = intel.subjects.length
    ? intel.subjects.map((id) => SURVEY_SUBJECTS.find((s) => s.id === id)?.label || id).join(', ')
    : intel.khtnSubjects.map((k) => SUBJECT_META[k]?.name || k).join(', ');
  lines.push(`Môn học & Tổ hợp: ${subNames}${intel.examBlock && intel.examBlock !== 'other' ? ` (Khối ${intel.examBlock})` : ''} · Môn ưu tiên số 1: ${intel.primarySubjectName}.`);

  lines.push(`Trình độ & Nhịp học: ${intel.levelTitle} · Cam kết ${intel.dailyMinutes} phút/ngày (~${intel.weeklyHours} giờ/tuần).`);

  if (intel.weakAreas.length) {
    lines.push(`Chuyên đề người học đang yếu / cần kèm kỹ: ${intel.weakAreas.slice(0, 5).join('; ')}.`);
  }

  if (intel.customNote) {
    lines.push(`Chia sẻ trực tiếp của học sinh: "${intel.customNote.slice(0, 220)}".`);
  }

  // Chỉ dẫn sư phạm thực thi cho AI (ưu tiên cấu hình Admin từ onboardingConfig.js)
  const cfg = getOnboardingConfig();
  const directives = [];
  const styleCfg = (cfg.aiStyles || []).find((s) => s.id === intel.aiStyleId);
  if (styleCfg?.aiDirective) {
    directives.push(styleCfg.aiDirective);
  } else if (intel.aiStyleId === 'socratic') {
    directives.push('Phong cách Socratic: ưu tiên gợi mở từng bước để học sinh tự nghĩ trước khi chốt đáp số cuối (trừ khi học sinh yêu cầu giải thẳng).');
  } else if (intel.aiStyleId === 'concise') {
    directives.push('Phong cách Siêu tốc 30s: đi thẳng công thức lõi, đáp án và mẹo bấm máy gọn nhất.');
  } else if (intel.aiStyleId === 'strict_coach') {
    directives.push('Phong cách Huấn luyện viên kỷ luật: chỉ thẳng lỗi sai, chốt KPI định lượng (số câu/phút), không nói dài dòng.');
  } else if (intel.aiStyleId === 'friendly') {
    directives.push('Phong cách Dịu dàng: giọng văn gần gũi, khích lệ tinh thần, chia nhỏ từng ý dễ nuốt.');
  } else {
    directives.push('Phong cách Chi tiết từng bước: trình bày rõ Dữ kiện → Công thức → Thay số → Đáp số → Tự kiểm tra.');
  }

  if (!compact) {
    intel.studyBlockers.slice(0, 3).forEach((b) => {
      const blockerCfg = (cfg.studyBlockers || []).find((x) => x.id === b);
      const text = blockerCfg?.aiDirective || BLOCKER_DIRECTIVES[b];
      if (text) directives.push(text);
    });
  }

  if (cfg.globalAiDirective) {
    directives.push(`Chỉ dẫn chung từ ban chuyên môn ELEC AI: ${cfg.globalAiDirective}`);
  }

  return [
    'HỒ SƠ THẤU HIỂU NGƯỜI HỌC ELEC AI (ÁP DỤNG XUYÊN SUỐT TOÀN WEBSITE — KHÔNG NHẮC LẠI THÔ CỨNG, HÃY ĐIỀU CHỈNH TỰ NHIÊN):',
    ...lines.map((l) => `- ${l}`),
    'CHỈ DẪN SƯ PHẠM CÁ NHÂN HÓA:',
    ...directives.map((d) => `- ${d}`),
  ].join('\n');
}

/* ============================================================
   5. ĐỒNG BỘ 1 CHẠM TỪ KHẢO SÁT → TOÀN BỘ HỆ SINH THÁI WEBSITE
   ============================================================ */

/**
 * Gọi ngay khi học sinh hoàn tất (hoặc cập nhật) Khảo sát đầu vào.
 * Đồng bộ liền mạch tới:
 *   1. userProfileService (localStorage + Firestore + Supabase + aiMemory)
 *   2. aiMemory (weakTopics + notes + preferences)
 *   3. aspirationService (examId + weeklyFreeHours + optional NV1 school/major)
 *   4. autoRoadmapEngine storage (examDate + weeklyFreeHours + subject target scores)
 *   5. studyPlanStore (examDate + minutesPerDay)
 *   6. Global SubjectSwitcher + Roadmap grade filter + Home grade
 *   7. AIChat defaults (grade, mode, subjectLens)
 *   8. weeklyPlanService (kế hoạch 7 ngày thực tế đúng môn & điểm yếu)
 */
export function applyOnboardingProfileToEcosystem(uid, payload = {}) {
  if (!uid) return null;

  const cfg = getOnboardingConfig();
  const isTeacher = payload.goal === 'giang_day' || payload.grade === 'Sinh viên / Giáo viên';
  const khtnKeys = subjectIdsToKhtnKeys(payload.subjects, payload.examBlock);
  const primarySubject = payload.primarySubject && SUBJECT_META[payload.primarySubject]
    ? payload.primarySubject
    : khtnKeys[0] || 'hoa';

  const cfgGoals = cfg.goals?.length ? cfg.goals : SURVEY_GOALS;
  const cfgStyles = cfg.aiStyles?.length ? cfg.aiStyles : SURVEY_AI_STYLES;
  const goalMeta = cfgGoals.find((g) => g.id === payload.goal) || SURVEY_GOALS[0];
  const examType = payload.examType || goalMeta.defaultExamType || 'THPTQG';
  const examDate = payload.examDate || computeExamDateFromHorizon(payload.examHorizon || 'thptqg');
  const dailyMinutes = Math.max(15, Number(payload.dailyMinutes) || 30);
  const weeklyHours = Math.max(2, Math.round(((dailyMinutes * 7) / 60) * 10) / 10);
  const levelMeta = SURVEY_LEVELS.find((l) => l.id === payload.currentLevel) || SURVEY_LEVELS[1];
  const currentScore10 = Number(payload.currentScore10) || levelMeta.defaultCurrent10;
  const targetScore10 = Number(payload.targetScore10) || levelMeta.defaultTarget10;
  const targetScore30 = Number(payload.targetScore30) || Number((targetScore10 * 3).toFixed(1));
  const aiStyleMeta = cfgStyles.find((s) => s.id === payload.aiStyle) || SURVEY_AI_STYLES[0];

  const weakTopicIds = Array.isArray(payload.weakTopicIds) ? payload.weakTopicIds.filter(Boolean) : [];
  const weakAreas = Array.isArray(payload.weakAreas) ? payload.weakAreas.filter(Boolean) : [];
  const studyBlockers = Array.isArray(payload.studyBlockers) ? payload.studyBlockers.filter(Boolean) : [];
  const customNote = String(payload.customNote || '').trim();

  // 1. Lưu hồ sơ trung tâm (tự đồng bộ Firestore + Supabase + aiMemory)
  saveUserProfile(uid, {
    ...(payload.grade ? { grade: payload.grade } : {}),
    ...(payload.province ? { province: payload.province } : {}),
    ...(payload.ward?.trim() ? { ward: payload.ward.trim() } : {}),
    ...(payload.highSchool?.trim() ? { highSchool: payload.highSchool.trim() } : {}),
    survey: {
      version: 2,
      configVersion: cfg.surveyVersion || 2,
      completed: true,
      completedAt: Date.now(),
      skippedAt: 0,
      role: isTeacher ? 'teacher' : 'student',
      goal: payload.goal || 'thptqg',
      examType,
      examHorizon: payload.examHorizon || 'thptqg',
      examDate,
      subjects: Array.isArray(payload.subjects) && payload.subjects.length ? payload.subjects : [KEY_TO_SURVEY_SUB[primarySubject] || 'hoa_hoc'],
      primarySubject,
      examBlock: payload.examBlock || 'A00',
      currentLevel: payload.currentLevel || 'trung_binh',
      currentScore10,
      targetScore10,
      targetScore30,
      targetSchoolId: payload.targetSchoolId || '',
      targetSchoolCode: payload.targetSchoolCode || '',
      targetSchoolName: payload.targetSchoolName || '',
      targetMajorId: payload.targetMajorId || '',
      targetMajorName: payload.targetMajorName || '',
      aiStyle: payload.aiStyle || 'step_by_step',
      weakAreas,
      weakTopicIds,
      studyBlockers,
      learningMethod: payload.learningMethod || 'mixed',
      studyWindow: payload.studyWindow || 'evening',
      dailyMinutes,
      customNote,
    },
  });

  // 2. Ghi nhận từng chuyên đề yếu & ghi chú cá nhân vào aiMemory
  weakAreas.forEach((topic) => {
    try { noteWeakTopic(uid, topic); } catch { /* ignore */ }
  });
  if (customNote) {
    try { saveAiMemoryProfile(uid, { notes: customNote }); } catch { /* ignore */ }
  }

  // 3. Đồng bộ Aspiration Service (Kỳ thi, giờ học/tuần, và NV1 nếu học sinh chọn trường mơ ước)
  try {
    const validAspExams = ['THPTQG', 'HSA', 'TSA', 'V-ACT', 'SPT', 'H-SCA'];
    if (validAspExams.includes(examType)) {
      setSelectedExam(uid, examType);
    }
    updateUserSettings(uid, {
      weeklyFreeHours: Math.max(2, Math.round(weeklyHours)),
      onboardingCompleted: true,
    });

    if (payload.targetSchoolId) {
      const sch = getSchoolById(payload.targetSchoolId);
      if (sch) {
        const majors = getMajorsBySchool(sch.id) || [];
        const pickedMajor = majors.find((m) => m.id === payload.targetMajorId) || majors[0] || null;
        if (pickedMajor) {
          const aspState = getUserAspirationsState(uid);
          const existingFirst = aspState?.aspirations?.find((a) => a.priority === 1);
          upsertAspiration(uid, {
            id: existingFirst?.id,
            examId: validAspExams.includes(examType) ? examType : 'THPTQG',
            schoolId: sch.id,
            majorId: pickedMajor.id,
            block: (payload.examBlock && payload.examBlock !== 'other' && payload.examBlock !== 'DGNL')
              ? payload.examBlock
              : (pickedMajor.blocks?.[0] || 'A00'),
            priority: 1,
            targetScore: targetScore30,
            targetChemScore: targetScore10,
          });
        }
      }
    }
  } catch { /* ignore */ }

  // 4. Đồng bộ AutoRoadmap schedule & subject target overrides
  try {
    safeSetLS(
      `elec_ai_roadmap_schedule_v1:${uid}`,
      JSON.stringify({
        weeklyFreeHours: Math.min(20, Math.max(1.5, weeklyHours)),
        examDate,
        configuredOnce: true,
      })
    );

    const existingTargetsRaw = safeGetLS(`elec_ai_subject_targets_v1:${uid}`);
    const existingTargets = existingTargetsRaw ? JSON.parse(existingTargetsRaw) : {};
    const nextTargets = { ...(existingTargets && typeof existingTargets === 'object' ? existingTargets : {}) };
    khtnKeys.forEach((k) => {
      nextTargets[k] = Math.min(10, Math.max(4, Math.round(targetScore10 * 4) / 4));
    });
    safeSetLS(`elec_ai_subject_targets_v1:${uid}`, JSON.stringify(nextTargets));
  } catch { /* ignore */ }

  // 5. Đồng bộ StudyPlanStore (Kế hoạch tới ngày thi trong trang Lộ trình)
  try {
    savePlanSettings(uid, {
      examDate,
      minutesPerDay: Math.min(120, Math.max(30, dailyMinutes)),
    });
  } catch { /* ignore */ }

  // 6. Đồng bộ Môn học toàn cục, Bộ lọc khối lớp Lộ trình & Trang chủ
  try {
    const chosenGlobalSub = khtnKeys.length === 1 ? khtnKeys[0] : (khtnKeys.length > 1 ? primarySubject : 'all');
    safeSetLS('elec-current-subject', chosenGlobalSub);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('elec-subject-change', { detail: { subject: chosenGlobalSub } }));
    }

    const gradeNum = gradeStringToNum(payload.grade);
    if (['10', '11', '12'].includes(gradeNum)) {
      safeSetLS('cs-roadmap-grade-v2', gradeNum);
      safeSetLS('cs-home-grade', gradeStringToRoadmapLevelKey(payload.grade));
    } else {
      safeSetLS('cs-roadmap-grade-v2', 'all');
    }
  } catch { /* ignore */ }

  // 7. Đồng bộ mặc định cho trang AI Chat (Khối lớp, Chế độ gia sư, Ống kính môn)
  try {
    if (['Lớp 10', 'Lớp 11', 'Lớp 12'].includes(payload.grade)) {
      safeSetLS('cs-ai-grade', JSON.stringify(payload.grade));
    }
    safeSetLS('cs-ai-mode', JSON.stringify(aiStyleMeta.chatMode || 'auto'));
    safeSetLS('cs-ai-subject-lens', JSON.stringify(khtnKeys.length === 1 ? khtnKeys[0] : 'all'));
  } catch { /* ignore */ }

  // 8. Khởi tạo Kế hoạch 7 ngày cá nhân hóa thực tế nếu Admin bật và người dùng chưa có kế hoạch
  try {
    const intel = buildLearnerProfile(uid);
    const planKey = `elec_weekly_plan_v1_${uid}`;
    const existingRaw = safeGetLS(planKey);
    const existing = existingRaw ? JSON.parse(existingRaw) : null;
    if (cfg.autoGenerateWeeklyPlan !== false && (!existing || !Array.isArray(existing.tasks) || existing.tasks.length === 0 || payload.regenerateWeeklyPlan)) {
      const generatedTasks = buildPersonalizedWeeklyTasksFromIntel(intel);
      const nextPlan = {
        targetAspirationId: intel.targetSchoolName
          ? `${intel.targetSchoolName}${intel.targetMajorName ? ` · ${intel.targetMajorName}` : ''}`
          : intel.goalShort,
        focusMinutes: Math.min(50, Math.max(20, dailyMinutes >= 50 ? 45 : 25)),
        tasks: generatedTasks,
      };
      safeSetLS(planKey, JSON.stringify(nextPlan));
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('elec-weekly-plan-changed', { detail: nextPlan }));
      }
    }

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(LEARNER_INTEL_SYNC_EVENT, { detail: { uid, intel } }));
      window.dispatchEvent(new CustomEvent(USER_PROFILE_CHANGE_EVENT, { detail: { uid, profile: getUserProfile(uid) } }));
    }
    return intel;
  } catch {
    return buildLearnerProfile(uid);
  }
}

/**
 * Sinh 7 nhiệm vụ 7 ngày thực tế khớp 100% với môn, chuyên đề yếu, rào cản & thời lượng phút/ngày
 */
export function buildPersonalizedWeeklyTasksFromIntel(intel) {
  const mins = Math.max(15, Number(intel?.dailyMinutes) || 30);
  const subName = intel?.primarySubjectName || 'Hóa học';
  const secondSubKey = intel?.khtnSubjects?.[1] || intel?.primarySubjectKey || 'hoa';
  const secondSubName = SUBJECT_META[secondSubKey]?.name || subName;
  const ch1 = intel?.priorityChapters?.[0]?.name || 'Chuyên đề trọng tâm số 1';
  const ch2 = intel?.priorityChapters?.[1]?.name || 'Chuyên đề trọng tâm số 2';
  const ch3 = intel?.priorityChapters?.[2]?.name || 'Tổng ôn chuyên đề cốt lõi';
  const hasTrapBlocker = (intel?.studyBlockers || []).includes('sai_bay_ds');
  const hasCasioBlocker = (intel?.studyBlockers || []).includes('cham_tinh_toan');
  const isDgnl = intel?.goalId === 'dgnl' || ['HSA', 'TSA', 'V-ACT'].includes(intel?.examType);

  const now = Date.now();
  const raw = [
    {
      dayIndex: 0,
      text: `Vá gốc & luyện 12 câu chuyên đề "${ch1}"`,
      subject: subName,
      durationMin: Math.min(45, mins),
    },
    {
      dayIndex: 1,
      text: hasTrapBlocker
        ? `Luyện 4 câu Đúng/Sai Phần II soi bẫy lý thuyết (${subName})`
        : `Học nhanh lý thuyết & làm bài tập trọng tâm "${ch2}"`,
      subject: secondSubName,
      durationMin: Math.min(45, mins),
    },
    {
      dayIndex: 2,
      text: 'Dọn sạch 5–8 câu sai trong Sổ lỗi sai & ôn Flashcard SRS',
      subject: 'KHTN',
      durationMin: Math.max(15, Math.round(mins * 0.7)),
    },
    {
      dayIndex: 3,
      text: hasCasioBlocker
        ? `Rèn giải nhanh & bấm Casio fx-580VN X dạng toán "${ch1}"`
        : `Luyện vận dụng & tự kiểm tra chuyên đề "${ch3}"`,
      subject: subName,
      durationMin: Math.min(50, mins),
    },
    {
      dayIndex: 4,
      text: isDgnl
        ? `Luyện 15 câu Tư duy khoa học & xử lý số liệu ${intel?.examType || 'ĐGNL'}`
        : `Luyện 6 câu Trả lời ngắn Phần III (${secondSubName})`,
      subject: secondSubName,
      durationMin: Math.min(45, mins),
    },
    {
      dayIndex: 5,
      text: `Thi thử 1 đề bấm giờ 50 phút chuẩn GDPT 2018 (${subName})`,
      subject: 'Thi thử',
      durationMin: Math.max(35, Math.min(60, Math.max(50, mins))),
    },
    {
      dayIndex: 6,
      text: `Tổng kết tuần, xem biểu đồ Elo & nhờ AI soát lại lỗ hổng mục tiêu ${intel?.targetScore10 || 8.5}đ`,
      subject: 'Tổng kết',
      durationMin: Math.max(15, Math.round(mins * 0.6)),
    },
  ];

  return raw.map((tpl, i) => ({
    id: `task_ai_${now}_${i}`,
    dayIndex: tpl.dayIndex,
    text: tpl.text,
    subject: tpl.subject,
    durationMin: tpl.durationMin,
    completed: false,
    createdAt: new Date(now).toISOString(),
  }));
}

/**
 * Gợi ý nhanh cá nhân hóa cho Home / AI Chat / Sidebar dựa trên hồ sơ thật
 */
export function buildPersonalizedStarterPrompts(intel) {
  if (!intel || !intel.hasAnyData) return [];
  const sub = intel.primarySubjectName || 'KHTN';
  const ch1 = intel.priorityChapters?.[0]?.name || 'chuyên đề trọng tâm';
  const ch2 = intel.priorityChapters?.[1]?.name || 'các bẫy lý thuyết';
  const targetTxt = intel.targetSchoolName
    ? `${intel.targetSchoolName} (${intel.targetScore10}đ ${sub})`
    : `${intel.targetScore10}/10đ ${sub}`;

  return [
    {
      kind: intel.primarySubjectKey || 'hoa',
      title: `Vá gấp chuyên đề: ${ch1}`,
      sub: `Lộ trình ưu tiên số 1 cho đích ${targetTxt}`,
      prompt: `Mình đang ở mức ${intel.currentScore10}đ và nhắm mục tiêu ${targetTxt}. Hãy giảng ngắn gọn bản chất cốt lõi của "${ch1}" (${sub}) và cho 3 câu luyện phản xạ chuẩn GDPT 2025.`,
    },
    {
      kind: 'quiz',
      title: (intel.studyBlockers || []).includes('sai_bay_ds')
        ? `Chặn bẫy Đúng/Sai Phần II (${sub})`
        : `Đề 5 câu tương tác theo đúng mục tiêu`,
      sub: `Khớp trình độ ${intel.levelTitle} · mở ngay trên Canvas`,
      prompt: `Tạo cho mình 5 câu trắc nghiệm tương tác chuẩn THPT 2025–2026 môn ${sub} (gồm cả câu Đúng/Sai Phần II và Trả lời ngắn Phần III) xoay quanh "${ch1}" và "${ch2}", độ khó bám sát mức ${intel.currentScore10} → ${intel.targetScore10}đ.`,
    },
    {
      kind: intel.khtnSubjects?.[1] || intel.primarySubjectKey || 'ly',
      title: `Kế hoạch học ${intel.dailyMinutes} phút hôm nay`,
      sub: `Chia chặng siêu thực chiến cho ${intel.goalShort}`,
      prompt: `Thiết kế cho mình lịch tự học đúng ${intel.dailyMinutes} phút hôm nay cho mục tiêu ${targetTxt} (ưu tiên vá "${ch1}" và khắc phục điểm yếu của mình). Chia rõ từng chặng phút để làm được ngay.`,
    },
    {
      kind: 'hoa',
      title: intel.targetSchoolName
        ? `Chiến lược đỗ ${intel.targetSchoolCode || intel.targetSchoolName}`
        : `Bí kíp tăng từ ${intel.currentScore10} → ${intel.targetScore10}đ`,
      sub: `${intel.examType} · Còn ${intel.daysLeft} ngày tới kỳ thi`,
      prompt: `Dựa vào hồ sơ hiện tại của mình (${intel.grade || 'THPT'}, ${intel.examBlock || 'KHTN'}, hiện ${intel.currentScore10}đ → đích ${targetTxt}, còn ${intel.daysLeft} ngày), hãy vạch chiến lược 3 bước thực tế nhất để về đích chắc chắn.`,
    },
  ];
}
