/* ============================================================
   onboardingConfig.js — Trung tâm Cấu hình Động Khảo sát Đầu vào & AI
   ------------------------------------------------------------
   • Đồng bộ thời gian thực từ Firestore `siteConfig/global.onboardingSurvey`
     qua SettingsContext xuống toàn bộ ứng dụng (OnboardingSurveyModal,
     learnerIntelligence, ai.js, autoRoadmapEngine, AuthenticatedAppShell).
   • Cho phép Admin thêm/sửa/xóa/bật-tắt:
     - Hiển thị & hành vi (bật/tắt tự mở, cho phép bỏ qua, chọn trường ĐH,
       ô nhắn riêng cho AI, phát hành phiên bản khảo sát mới v+1)
     - Tiêu đề, mô tả từng bước khảo sát & màn hình Blueprint
     - Danh sách Mục tiêu, Tổ hợp khối thi, Rào cản học tập (+ chỉ dẫn AI),
       Phong cách Gia sư AI (+ câu mẫu preview & chỉ dẫn AI), Mốc phút/ngày,
       Chuyên đề yếu bổ sung & Chỉ dẫn AI toàn cục.
   ============================================================ */

export const ONBOARDING_CONFIG_EVENT = 'elec-onboarding-config-change';
const STORAGE_KEY = 'elec-onboarding-config-v1';

/**
 * Phiên bản sàn tối thiểu của đợt khảo sát toàn hệ thống (v3):
 * Mọi học sinh cũ (đã làm bản v1/v2 hoặc từng bấm "Để sau" trước đó)
 * và học sinh mới đều sẽ được mời thực hiện bộ khảo sát nâng cấp này 1 lần.
 */
export const MIN_ACTIVE_SURVEY_VERSION = 3;

export const DEFAULT_ONBOARDING_CONFIG = {
  enabled: true,
  allowSkip: true,
  showSchoolPicker: true,
  showCustomNote: true,
  showLocationFields: true,
  autoGenerateWeeklyPlan: true,
  surveyVersion: MIN_ACTIVE_SURVEY_VERSION,
  badgeText: 'Hồ sơ Thấu hiểu ELEC AI',
  step1Title: 'Chào {name}, mục tiêu quan trọng nhất của bạn là gì?',
  step1Desc: 'Toàn bộ Gia sư AI, Lộ trình KHTN và Phòng thi ảo sẽ tự động căn chỉnh theo đúng giai đoạn của bạn.',
  step2Title: 'Môn trọng tâm, thực lực & đích điểm số của bạn',
  step2Desc: 'Giúp lộ trình tính chính xác khoảng cách cần bù và ưu tiên đúng tổ hợp xét tuyển.',
  step3Title: 'Chẩn đoán chính xác chỗ bạn hay mất điểm',
  step3Desc: 'Danh sách chuyên đề bên dưới được lọc động theo đúng môn & khối lớp bạn chọn — chọn xong Lộ trình sẽ ưu tiên vá ngay.',
  step4Title: 'Thiết kế Gia sư AI & Nhịp học vừa sức mỗi ngày',
  step4Desc: 'Mọi AI trên web (AI Chat, Thanh AI bên phải, Gia sư ngữ cảnh) sẽ dùng đúng phong cách bạn chọn dưới đây.',
  blueprintTitle: 'Bản thiết kế học tập riêng cho {name} đã sẵn sàng!',
  blueprintDesc: 'AI Chat, Thanh Trợ lý AI, Lộ trình KHTN, Kế hoạch 7 ngày và Phòng thi ảo đã tự động cấu hình theo hồ sơ của bạn.',
  globalAiDirective: '',

  goals: [
    {
      id: 'thptqg',
      title: 'Ôn thi Tốt nghiệp THPT & Xét ĐH',
      short: 'Thi THPTQG & ĐH',
      desc: 'Bám cấu trúc 3 phần Bộ GD&ĐT 2025–2026 (Trắc nghiệm · Đúng/Sai · Trả lời ngắn)',
      defaultExamType: 'THPTQG',
      defaultTarget10: 8.5,
      enabled: true,
    },
    {
      id: 'dgnl',
      title: 'Ôn thi ĐGNL (HSA / V-ACT) & ĐGTD (TSA)',
      short: 'ĐGNL / ĐGTD',
      desc: 'Tư duy định lượng, xử lý số liệu KHTN thực nghiệm & đọc hiểu tốc độ cao',
      defaultExamType: 'HSA',
      defaultTarget10: 8.5,
      enabled: true,
    },
    {
      id: 'hoc_tot',
      title: 'Học chắc trên lớp & Kéo GPA học kỳ',
      short: 'Học tốt & GPA',
      desc: 'Hiểu sâu bản chất SGK GDPT 2018, đạt 8.5–9+ kiểm tra 15p, giữa kỳ & cuối kỳ',
      defaultExamType: 'SCHOOL',
      defaultTarget10: 8.25,
      enabled: true,
    },
    {
      id: 'hsg',
      title: 'Ôn Học sinh giỏi / Trường Chuyên',
      short: 'HSG / Chuyên',
      desc: 'Bài toán vận dụng cao, lập luận chuyên sâu, cơ chế phản ứng & Olympiad',
      defaultExamType: 'HSG',
      defaultTarget10: 9.5,
      enabled: true,
    },
    {
      id: 'giang_day',
      title: 'Giảng dạy & Tạo đề kiểm tra',
      short: 'Giáo viên',
      desc: 'Soạn đề chuẩn ma trận 2025–2026, chấm OMR & phân tích lỗ hổng lớp học',
      defaultExamType: 'THPTQG',
      defaultTarget10: 9.0,
      enabled: true,
    },
  ],

  blocks: [
    { id: 'A00', label: 'Khối A00', sub: 'Toán · Vật lí · Hóa học', subjects: ['toan', 'vat_ly', 'hoa_hoc'], enabled: true },
    { id: 'B00', label: 'Khối B00', sub: 'Toán · Hóa học · Sinh học', subjects: ['toan', 'hoa_hoc', 'sinh_hoc'], enabled: true },
    { id: 'A01', label: 'Khối A01', sub: 'Toán · Vật lí · Tiếng Anh', subjects: ['toan', 'vat_ly'], enabled: true },
    { id: 'D07', label: 'Khối D07', sub: 'Toán · Hóa học · Tiếng Anh', subjects: ['toan', 'hoa_hoc'], enabled: true },
    { id: 'A02', label: 'Khối A02', sub: 'Toán · Vật lí · Sinh học', subjects: ['toan', 'vat_ly', 'sinh_hoc'], enabled: true },
    { id: 'DGNL', label: 'ĐGNL / Tổng hợp KHTN', sub: 'Đa môn Lý · Hóa · Sinh · Toán', subjects: ['hoa_hoc', 'vat_ly', 'sinh_hoc', 'toan'], enabled: true },
    { id: 'other', label: 'Chưa chốt / Tự chọn môn', sub: 'Học theo môn bạn chọn bên trên', subjects: null, enabled: true },
  ],

  studyBlockers: [
    {
      id: 'sai_bay_ds',
      label: 'Hay dính bẫy Đúng/Sai Phần II',
      hint: 'AI luôn gạch chân từ khóa bẫy & điều kiện ẩn',
      aiDirective: 'Người học hay mất điểm câu Đúng/Sai Phần II → luôn chỉ rõ 1 từ khóa bẫy hoặc điều kiện ẩn trong lý thuyết/thí nghiệm.',
      enabled: true,
    },
    {
      id: 'mat_goc',
      label: 'Hổng kiến thức gốc từ lớp dưới',
      hint: 'Lộ trình ưu tiên vá chương tiên quyết trước',
      aiDirective: 'Người học đang mất gốc → giải thích từ bản chất gốc rễ bằng ví dụ trực quan, tránh dùng từ hàn lâm nhảy cóc, hỏi xác nhận nhẹ sau bước quan trọng.',
      enabled: true,
    },
    {
      id: 'cham_tinh_toan',
      label: 'Tính toán chậm / hay bấm nhầm Casio',
      hint: 'AI ưu tiên bảo toàn nhanh & hướng dẫn phím fx-580VN X',
      aiDirective: 'Người học tính toán chậm → luôn kèm hướng dẫn mẹo tính nhanh (bảo toàn, quy đổi) hoặc phím bấm Casio fx-580VN X.',
      enabled: true,
    },
    {
      id: 'chua_co_lo_trinh',
      label: 'Chưa có lộ trình, hay học lan man',
      hint: 'Tự động chia rõ 3 chặng & kế hoạch 7 ngày cụ thể',
      aiDirective: 'Người học dễ học lan man → sau khi giải đáp, gợi ý 1 bước nhỏ rõ ràng tiếp theo để làm ngay trong 10–15 phút.',
      enabled: true,
    },
    {
      id: 'hoc_truoc_quen_sau',
      label: 'Học trước quên sau, khó nhớ công thức',
      hint: 'Tăng cường Flashcard SRS & mẹo nhớ ngắn cuối mỗi câu',
      aiDirective: 'Người học hay quên công thức → luôn chốt 1 quy tắc/công thức lõi dễ nhớ ở cuối câu trả lời.',
      enabled: true,
    },
    {
      id: 'ap_luc_thoi_gian',
      label: 'Thi 50 phút thường không kịp giờ',
      hint: 'Rèn chiến thuật phân bổ giây/câu cho 3 phần thi',
      aiDirective: 'Người học bị áp lực thời gian 50 phút → ưu tiên đường đi ngắn nhất và nhắc mẹo phân bổ giây/câu khi làm đề.',
      enabled: true,
    },
  ],

  aiStyles: [
    {
      id: 'step_by_step',
      title: 'Chi tiết từng bước',
      badge: 'Dễ theo dõi',
      desc: 'Đọc đề → Công thức → Thay số → Kiểm tra lại & Mẹo nhớ',
      chatMode: 'detail',
      sidebarPersona: 'gentle',
      dockPersona: 'fast',
      aiDirective: 'Phong cách Chi tiết từng bước: trình bày rõ Dữ kiện → Công thức → Thay số → Đáp số → Tự kiểm tra.',
      sampleReply: 'Bước 1: Đổi thể tích về điều kiện chuẩn đkc (24,79 L/mol) → n = 0,2 mol. Bước 2: Viết bảo toàn e: 3·n(Fe) = 3·n(NO) → m(Fe) = 11,2g. Mẹo nhớ: Luôn check HNO₃ loãng hay đặc!',
      enabled: true,
    },
    {
      id: 'socratic',
      title: 'Gợi mở tư duy (Socratic)',
      badge: 'Nhớ lâu gấp 2',
      desc: 'AI gợi ý từng chặng nhỏ để bạn tự bật ra cách giải thay vì chép đáp án',
      chatMode: 'steps',
      sidebarPersona: 'socratic',
      dockPersona: 'socratic',
      aiDirective: 'Phong cách Socratic: ưu tiên gợi mở từng bước để học sinh tự nghĩ trước khi chốt đáp số cuối (trừ khi học sinh yêu cầu giải thẳng).',
      sampleReply: 'Khoan vội bấm máy nhé! Trước hết bạn nhìn xem trong phản ứng Fe + HNO₃ loãng sinh khí NO, số oxi hóa của Fe và N thay đổi như thế nào? Thử viết 2 quá trình nhường – nhận e xem nào!',
      enabled: true,
    },
    {
      id: 'concise',
      title: 'Siêu tốc 30s & Mẹo Casio',
      badge: 'Chiến thần 9+',
      desc: 'Chốt công thức giải nhanh, bấm máy fx-580VN X & chỉ thẳng 1 bẫy lớn nhất',
      chatMode: 'auto',
      sidebarPersona: 'tactical',
      dockPersona: 'fast',
      aiDirective: 'Phong cách Siêu tốc 30s: đi thẳng công thức lõi, đáp án và mẹo bấm máy gọn nhất.',
      sampleReply: 'Dùng bảo toàn e 1 dòng: n(Fe) = n(NO) = 0,2 mol ⇒ m = 0,2 × 56 = 11,2g. Bấm Casio: 4.958 ÷ 24.79 × 56 = 11,2. Bẫy đề: Coi chừng đề cho Fe dư tạo Fe²⁺!',
      enabled: true,
    },
    {
      id: 'friendly',
      title: 'Dịu dàng & Khích lệ',
      badge: 'Hết áp lực',
      desc: 'Giảng cực gần gũi như anh/chị khóa trên, chia nhỏ bài để hết sợ môn khó',
      chatMode: 'detail',
      sidebarPersona: 'gentle',
      dockPersona: 'socratic',
      aiDirective: 'Phong cách Dịu dàng: giọng văn gần gũi, khích lệ tinh thần, chia nhỏ từng ý dễ nuốt.',
      sampleReply: 'Bài này nhìn dài nhưng thật ra chỉ có 1 ý siêu dễ thương thôi! Mình cùng gỡ từng nút một nhé: trước tiên ta tính số mol khí NO ở đkc bằng cách chia 24,79...',
      enabled: true,
    },
    {
      id: 'strict_coach',
      title: 'Huấn luyện viên Kỷ luật',
      badge: 'Chốt KPI',
      desc: 'Chỉ thẳng lỗ hổng, ép tốc độ làm bài & đặt KPI câu đúng mỗi ngày',
      chatMode: 'check',
      sidebarPersona: 'strict',
      dockPersona: 'trap',
      aiDirective: 'Phong cách Huấn luyện viên kỷ luật: chỉ thẳng lỗi sai, chốt KPI định lượng (số câu/phút), không nói dài dòng.',
      sampleReply: 'Bạn đang chậm ở bước đổi đkc (24,79) và dễ rơi điểm Phần II. KPI hôm nay: xử gọn 10 câu Bảo toàn e dưới 8 phút, sai dưới 1 câu. Bắt đầu ngay câu 1!',
      enabled: true,
    },
  ],

  dailyMinutes: [
    { value: 20, label: '20 phút / ngày', hint: 'Nhẹ nhàng giữ chuỗi đều' },
    { value: 30, label: '30 phút / ngày', hint: 'Chuẩn cân bằng (Khuyên dùng)' },
    { value: 45, label: '45 phút / ngày', hint: 'Tăng tốc rõ sau 2 tuần' },
    { value: 60, label: '60 phút / ngày', hint: 'Bứt phá điểm số mục tiêu' },
    { value: 90, label: '90+ phút / ngày', hint: 'Cường độ cao săn 9+' },
  ],

  /* Chuyên đề bổ sung do Admin tự thêm (vd: đề thi đặc thù trường/sở, ĐGNL...) */
  customExtraTopics: [],
};

function sanitizeArray(arr, fallback, normalizeItem) {
  if (!Array.isArray(arr) || arr.length === 0) return fallback.map((x) => ({ ...x }));
  const cleaned = arr
    .filter((item) => item && typeof item === 'object')
    .map(normalizeItem)
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback.map((x) => ({ ...x }));
}

export function normalizeOnboardingConfig(raw = null) {
  const src = raw && typeof raw === 'object' ? raw : {};

  const goals = sanitizeArray(src.goals, DEFAULT_ONBOARDING_CONFIG.goals, (g) => {
    const id = String(g.id || '').trim();
    const title = String(g.title || '').trim();
    if (!id || !title) return null;
    return {
      id,
      title,
      short: String(g.short || title).trim().slice(0, 32),
      desc: String(g.desc || '').trim(),
      defaultExamType: String(g.defaultExamType || 'THPTQG').trim(),
      defaultTarget10: Math.min(10, Math.max(4, Number(g.defaultTarget10) || 8.5)),
      enabled: g.enabled !== false,
    };
  });

  const blocks = sanitizeArray(src.blocks, DEFAULT_ONBOARDING_CONFIG.blocks, (b) => {
    const id = String(b.id || '').trim();
    const label = String(b.label || '').trim();
    if (!id || !label) return null;
    return {
      id,
      label,
      sub: String(b.sub || '').trim(),
      subjects: Array.isArray(b.subjects) ? b.subjects.filter(Boolean) : null,
      enabled: b.enabled !== false,
    };
  });

  const studyBlockers = sanitizeArray(src.studyBlockers, DEFAULT_ONBOARDING_CONFIG.studyBlockers, (blk) => {
    const id = String(blk.id || '').trim();
    const label = String(blk.label || '').trim();
    if (!id || !label) return null;
    return {
      id,
      label,
      hint: String(blk.hint || '').trim(),
      aiDirective: String(blk.aiDirective || '').trim(),
      enabled: blk.enabled !== false,
    };
  });

  const aiStyles = sanitizeArray(src.aiStyles, DEFAULT_ONBOARDING_CONFIG.aiStyles, (st) => {
    const id = String(st.id || '').trim();
    const title = String(st.title || '').trim();
    if (!id || !title) return null;
    return {
      id,
      title,
      badge: String(st.badge || '').trim(),
      desc: String(st.desc || '').trim(),
      chatMode: String(st.chatMode || 'auto').trim(),
      sidebarPersona: String(st.sidebarPersona || 'gentle').trim(),
      dockPersona: String(st.dockPersona || 'fast').trim(),
      aiDirective: String(st.aiDirective || '').trim(),
      sampleReply: String(st.sampleReply || '').trim(),
      enabled: st.enabled !== false,
    };
  });

  const dailyMinutes = sanitizeArray(src.dailyMinutes, DEFAULT_ONBOARDING_CONFIG.dailyMinutes, (dm) => {
    const value = Math.max(10, Math.min(240, Number(dm.value) || 0));
    if (!value) return null;
    return {
      value,
      label: String(dm.label || `${value} phút / ngày`).trim(),
      hint: String(dm.hint || '').trim(),
    };
  });

  const customExtraTopics = Array.isArray(src.customExtraTopics)
    ? src.customExtraTopics
        .filter((t) => t && typeof t === 'object' && String(t.name || '').trim())
        .map((t, idx) => ({
          id: String(t.id || `custom-topic-${idx + 1}`).trim(),
          name: String(t.name || '').trim(),
          subjectKey: ['hoa', 'ly', 'sinh'].includes(t.subjectKey) ? t.subjectKey : 'hoa',
          grade: [10, 11, 12].includes(Number(t.grade)) ? Number(t.grade) : 12,
          questionsInExam: String(t.questionsInExam || 'Chuyên đề Admin').trim(),
          enabled: t.enabled !== false,
        }))
    : [];

  return {
    enabled: src.enabled !== false,
    allowSkip: src.allowSkip !== false,
    showSchoolPicker: src.showSchoolPicker !== false,
    showCustomNote: src.showCustomNote !== false,
    showLocationFields: src.showLocationFields !== false,
    autoGenerateWeeklyPlan: src.autoGenerateWeeklyPlan !== false,
    surveyVersion: Math.max(
      MIN_ACTIVE_SURVEY_VERSION,
      Math.round(Number(src.surveyVersion) || MIN_ACTIVE_SURVEY_VERSION)
    ),
    badgeText: String(src.badgeText ?? DEFAULT_ONBOARDING_CONFIG.badgeText).trim() || DEFAULT_ONBOARDING_CONFIG.badgeText,
    step1Title: String(src.step1Title ?? DEFAULT_ONBOARDING_CONFIG.step1Title).trim() || DEFAULT_ONBOARDING_CONFIG.step1Title,
    step1Desc: String(src.step1Desc ?? DEFAULT_ONBOARDING_CONFIG.step1Desc).trim(),
    step2Title: String(src.step2Title ?? DEFAULT_ONBOARDING_CONFIG.step2Title).trim() || DEFAULT_ONBOARDING_CONFIG.step2Title,
    step2Desc: String(src.step2Desc ?? DEFAULT_ONBOARDING_CONFIG.step2Desc).trim(),
    step3Title: String(src.step3Title ?? DEFAULT_ONBOARDING_CONFIG.step3Title).trim() || DEFAULT_ONBOARDING_CONFIG.step3Title,
    step3Desc: String(src.step3Desc ?? DEFAULT_ONBOARDING_CONFIG.step3Desc).trim(),
    step4Title: String(src.step4Title ?? DEFAULT_ONBOARDING_CONFIG.step4Title).trim() || DEFAULT_ONBOARDING_CONFIG.step4Title,
    step4Desc: String(src.step4Desc ?? DEFAULT_ONBOARDING_CONFIG.step4Desc).trim(),
    blueprintTitle: String(src.blueprintTitle ?? DEFAULT_ONBOARDING_CONFIG.blueprintTitle).trim() || DEFAULT_ONBOARDING_CONFIG.blueprintTitle,
    blueprintDesc: String(src.blueprintDesc ?? DEFAULT_ONBOARDING_CONFIG.blueprintDesc).trim(),
    globalAiDirective: String(src.globalAiDirective ?? '').trim(),
    goals,
    blocks,
    studyBlockers,
    aiStyles,
    dailyMinutes,
    customExtraTopics,
  };
}

let cachedConfig = null;

function readInitialCache() {
  if (cachedConfig) return cachedConfig;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        cachedConfig = normalizeOnboardingConfig(JSON.parse(raw));
        return cachedConfig;
      }
    }
  } catch { /* ignore */ }
  cachedConfig = normalizeOnboardingConfig(DEFAULT_ONBOARDING_CONFIG);
  return cachedConfig;
}

export function getOnboardingConfig() {
  return readInitialCache();
}

export function applyOnboardingConfig(raw) {
  const next = normalizeOnboardingConfig(raw);
  cachedConfig = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch { /* ignore quota */ }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(ONBOARDING_CONFIG_EVENT, { detail: next }));
    }
  } catch { /* ignore */ }
  return next;
}

export function resetOnboardingConfigCache() {
  cachedConfig = normalizeOnboardingConfig(DEFAULT_ONBOARDING_CONFIG);
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  } catch { /* ignore */ }
  return cachedConfig;
}

/**
 * Quyết định chính xác có cần mở modal khảo sát cho người dùng hay không.
 * - Tôn trọng bật/tắt của Admin (`config.enabled`).
 * - Không tự mở cho tài khoản Giáo viên / Admin.
 * - Bắt đủ cả 3 nhóm:
 *     1) Học sinh mới chưa từng làm khảo sát (`doneVer = 0`, `skippedVer = 0`)
 *     2) Học sinh cũ đã làm bản trước (`completed: true` nhưng `configVersion < targetVer`, gồm cả bản v1 chưa có trường `configVersion`)
 *     3) Học sinh cũ từng bấm "Để sau" ở bản trước (`skippedAt > 0` nhưng `skippedConfigVersion < targetVer`)
 */
export function shouldShowOnboardingSurvey(profile, config = null, { isTeacher = false } = {}) {
  const cfg = config ? normalizeOnboardingConfig(config) : getOnboardingConfig();
  if (cfg.enabled === false) return false;
  const s = profile?.survey && typeof profile.survey === 'object' ? profile.survey : {};
  if (isTeacher || s.role === 'teacher') return false;

  const targetVer = Math.max(1, Number(cfg.surveyVersion) || MIN_ACTIVE_SURVEY_VERSION);
  const doneVer = Number(s.configVersion) > 0
    ? Number(s.configVersion)
    : (s.completed ? 1 : 0);
  const skippedVer = Number(s.skippedConfigVersion) > 0
    ? Number(s.skippedConfigVersion)
    : (s.skippedAt ? 1 : 0);

  return doneVer < targetVer && skippedVer < targetVer;
}
