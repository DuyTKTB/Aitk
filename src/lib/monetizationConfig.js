/* ============================================================
   monetizationConfig.js — Trung tâm Cấu hình Động:
   Giá VIP/PRO · Bật/Tắt yêu cầu VIP từng tính năng · Số lượt Free ·
   Biểu giá Credit AI · Gói nạp tiền · Thông tin ngân hàng VietQR
   ------------------------------------------------------------
   • Thuần ESM, đồng bộ tức thời từ Firestore `siteConfig/global.monetization`
     qua SettingsContext xuống toàn bộ ứng dụng (entitlements.js, creditService.js,
     PaymentPanel, CreditTopUp, TeacherDashboard, FinanceHealthPage...).
   • Giữ 100% giá trị mặc định chuẩn để tương thích ngược mọi kiểm thử cũ.
   ============================================================ */

export const MONETIZATION_EVENT = 'elec-monetization-config-change';

export const FEATURE_GATE_CATALOG = [
  // ================= GIÁO VIÊN (10 TÍNH NĂNG) =================
  {
    key: 'teacher_ai_exam',
    role: 'teacher',
    label: 'AI Tạo đề & Tách đề PDF/Ảnh OCR',
    desc: 'AutoExam Studio sinh đề theo ma trận GDPT 2018 & tách đề bằng AI',
    defaultRequiresVip: true,
    limitKey: 'maxAiExamTrials',
    limitUnit: 'lượt thử Free',
  },
  {
    key: 'teacher_omr',
    role: 'teacher',
    label: 'Chấm phiếu trắc nghiệm giấy OMR A4',
    desc: 'Quét camera / ảnh phiếu tô A4 3 phần và xuất bảng điểm Excel',
    defaultRequiresVip: true,
    limitKey: 'maxOmrTrialSheets',
    limitUnit: 'phiếu Free',
  },
  {
    key: 'teacher_word_import',
    role: 'teacher',
    label: 'Nhập đề từ file Word (.docx)',
    desc: 'Bóc tách tự động câu hỏi 3 phần, công thức Toán/Hóa & hình ảnh từ .docx',
    defaultRequiresVip: true,
    limitKey: 'maxWordImports',
    limitUnit: 'lượt Free',
  },
  {
    key: 'teacher_manual_entry',
    role: 'teacher',
    label: 'Tạo / nhập đề thủ công',
    desc: 'Giới hạn số lượt soạn đề hoặc thêm câu hỏi thủ công cho GV Free',
    defaultRequiresVip: true,
    limitKey: 'maxManualEntries',
    limitUnit: 'lượt Free',
  },
  {
    key: 'teacher_shuffle_a4',
    role: 'teacher',
    label: 'Đảo 4–12 mã đề & Xuất ZIP in A4',
    desc: 'Trộn đề giữ nhóm độ khó, xuất Word A4 Times New Roman & Excel QM 2025',
    defaultRequiresVip: true,
    limitKey: 'maxPreviewShuffles',
    limitUnit: 'lượt thử Free',
  },
  {
    key: 'teacher_live_proctor',
    role: 'teacher',
    label: 'Phòng thi LIVE, Camera/Audio AI & Siêu chặt',
    desc: 'Giám sát phòng thi trực tuyến, phát hiện rời tab, camera MediaPipe cục bộ',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'teacher_gvbm',
    role: 'teacher',
    label: 'Mời & Liên kết Giáo viên Bộ môn (GVBM)',
    desc: 'GVCN cấp Key liên kết theo môn để GVBM dạy chung và chấm điểm chung lớp',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'teacher_ai_analytics',
    role: 'teacher',
    label: 'Phân tích học lực AI & Báo cáo lớp',
    desc: 'AI phân tích chuyên đề yếu, cảnh báo học sinh dưới 5.0 và gợi ý phụ đạo',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'teacher_ai_bank_tools',
    role: 'teacher',
    label: '4 công cụ AI trong Ngân hàng câu hỏi',
    desc: 'AI viết lời giải, gắn tag Bloom, kiểm định đáp án và sinh câu tương tự',
    defaultRequiresVip: true,
    limitKey: 'maxAiBankTools',
    limitUnit: 'lượt thử Free',
  },
  {
    key: 'teacher_unlimited_classes',
    role: 'teacher',
    label: 'Giới hạn số lớp & sĩ số học sinh',
    desc: 'Nếu tắt, GV Free được tạo không giới hạn số lớp, sĩ số, đề thi & ngân hàng',
    defaultRequiresVip: true,
    limitKey: 'maxClasses',
    limitUnit: 'lớp Free',
  },

  // ================= HỌC SINH (8 TÍNH NĂNG) =================
  {
    key: 'student_vip_exams',
    role: 'student',
    label: 'Kho đề thi thử PRO / VIP (THPTQG, ĐGNL, TSA)',
    desc: 'Các bộ đề tuyển chọn gắn nhãn PRO/VIP trong Phòng thi ảo',
    defaultRequiresVip: true,
    limitKey: 'studentFreeMaxHearts',
    limitUnit: 'tim/ngày (Free)',
  },
  {
    key: 'student_doc_studio',
    role: 'student',
    label: 'AI Doc Studio (Tóm tắt PDF, Flashcard, Quiz)',
    desc: 'Tải lên tài liệu PDF/Word/Ảnh để AI tóm tắt và tạo thẻ ôn tập tự động',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_exam_diagnostic',
    role: 'student',
    label: 'AI Chẩn đoán lỗ hổng & Đơn thuốc luyện lại',
    desc: 'Phân tích nguyên nhân sai từng câu sau khi nộp bài và đề xuất lộ trình vá lỗi',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_voice_tutor',
    role: 'student',
    label: 'Gia sư giọng nói AI & Bảng phấn 3D',
    desc: 'Đọc giảng tự nhiên bằng giọng Việt AI và giải tương tác trên bảng phấn',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_career_ai',
    role: 'student',
    label: 'Hướng nghiệp RIASEC & Tư vấn Nguyện vọng AI',
    desc: 'Báo cáo phân tích ngành nghề và tối ưu danh mục 3 tầng nguyện vọng 105 ĐH',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_element_ai',
    role: 'student',
    label: 'Hỏi AI chuyên sâu trong Bảng tuần hoàn & So sánh',
    desc: 'Hỏi nhanh tính chất hóa học và so sánh chuyên sâu bằng AI',
    defaultRequiresVip: true,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_roadmap',
    role: 'student',
    label: 'Lộ trình kiến thức Elo (49 chương KHTN)',
    desc: 'Mặc định mở Miễn phí cho mọi học sinh (Admin có thể bật VIP nếu cần)',
    defaultRequiresVip: false,
    limitKey: null,
    limitUnit: '',
  },
  {
    key: 'student_wrong_notebook',
    role: 'student',
    label: 'Sổ tay câu sai & Ôn tập SRS',
    desc: 'Mặc định mở Miễn phí cho mọi học sinh (Admin có thể bật VIP nếu cần)',
    defaultRequiresVip: false,
    limitKey: null,
    limitUnit: '',
  },
];

export const STUDENT_FEATURE_KEY_ALIASES = {
  roadmap: 'student_roadmap',
  aspiration: 'student_career_ai',
  'wrong-notebook': 'student_wrong_notebook',
  'doc-studio': 'student_doc_studio',
  docStudio: 'student_doc_studio',
  'vip-exams': 'student_vip_exams',
  'exam-diagnostic': 'student_exam_diagnostic',
  'voice-tutor': 'student_voice_tutor',
  'career-ai': 'student_career_ai',
  'element-ai': 'student_element_ai',
};

export const CREDIT_TARIFF_META = [
  { key: 'CHAT_FAST',        group: 'ai',    label: 'Chat nhanh với ELEC AI',            unit: 'Credit / lượt' },
  { key: 'CHAT_IMAGE_ADDON', group: 'ai',    label: 'Phụ phí ảnh / OCR bài tập',         unit: '+Credit / ảnh' },
  { key: 'CHAT_DOC_ADDON',   group: 'ai',    label: 'Phụ phí đọc tài liệu đính kèm',     unit: '+Credit / tệp' },
  { key: 'CHAT_DEEP',        group: 'ai',    label: 'Suy luận sâu (DeepThink)',          unit: 'Credit / lượt' },
  { key: 'TUTOR_CONTEXT',    group: 'ai',    label: 'Gia sư ngữ cảnh & Word Copilot',    unit: 'Credit / lượt' },
  { key: 'ERROR_ANALYSIS',   group: 'ai',    label: 'Phân tích lỗi sai / Quét PDF-Word', unit: 'Credit / lượt' },
  { key: 'CAREER_REPORT',    group: 'ai',    label: 'Báo cáo định hướng ngành nghề AI',  unit: 'Credit / báo cáo' },
  { key: 'EXAM_GEN_SMALL',   group: 'exam',  label: 'AI Tạo đề (≤ 10 câu)',              unit: 'Credit / đề' },
  { key: 'EXAM_GEN_MEDIUM',  group: 'exam',  label: 'AI Tạo đề (11 – 20 câu)',           unit: 'Credit / đề' },
  { key: 'EXAM_GEN_LARGE',   group: 'exam',  label: 'AI Tạo đề (21 – 40 câu)',           unit: 'Credit / đề' },
  { key: 'EXAM_GEN_XLARGE',  group: 'exam',  label: 'AI Tạo đề (> 40 câu / tổng hợp)',   unit: 'Credit / đề' },
  { key: 'SIGNUP_BONUS',     group: 'bonus', label: 'Quà đăng ký mới (email đã xác thực)', unit: 'Credit tặng' },
  { key: 'WELCOME_BONUS',    group: 'bonus', label: 'Quà chào mừng (nhận 1 lần)',        unit: 'Credit tặng' },
  { key: 'REFERRAL_BONUS',   group: 'bonus', label: 'Quà nhập mã giới thiệu / kích hoạt', unit: 'Credit tặng' },
  { key: 'STREAK_FREEZE',    group: 'bonus', label: 'Mua Khiên đóng băng chuỗi Streak',  unit: 'Credit / khiên' },
];

export const LIMIT_FIELDS_META = [
  { key: 'maxClasses',           role: 'teacher', label: 'Số lớp tối đa (GV Free)',           unit: 'lớp',    min: 0, max: 500 },
  { key: 'maxStudentsPerClass',  role: 'teacher', label: 'Sĩ số tối đa mỗi lớp (GV Free)',    unit: 'HS/lớp', min: 1, max: 2000 },
  { key: 'maxExams',             role: 'teacher', label: 'Số đề thi tối đa (GV Free)',        unit: 'đề',     min: 0, max: 5000 },
  { key: 'maxBankQuestions',     role: 'teacher', label: 'Số câu Ngân hàng cá nhân (GV Free)', unit: 'câu',    min: 0, max: 50000 },
  { key: 'maxWordImports',       role: 'teacher', label: 'Lượt nhập file Word thử (GV Free)', unit: 'lượt',   min: 0, max: 1000 },
  { key: 'maxManualEntries',     role: 'teacher', label: 'Lượt soạn thủ công thử (GV Free)',  unit: 'lượt',   min: 0, max: 1000 },
  { key: 'maxOmrTrialSheets',    role: 'teacher', label: 'Số phiếu chấm OMR thử (GV Free)',   unit: 'phiếu',  min: 0, max: 5000 },
  { key: 'maxAiExamTrials',      role: 'teacher', label: 'Lượt AI Tạo đề dùng thử (GV Free)', unit: 'lượt',   min: 0, max: 500 },
  { key: 'maxAiBankTools',       role: 'teacher', label: 'Lượt 4 công cụ AI Ngân hàng (GV Free)', unit: 'lượt', min: 0, max: 500 },
  { key: 'maxPreviewShuffles',   role: 'teacher', label: 'Lượt Đảo mã đề A4 dùng thử (GV Free)', unit: 'lượt', min: 0, max: 500 },
  { key: 'studentFreeMaxHearts', role: 'student', label: 'Số tim luyện tập/ngày (HS Free)',   unit: 'tim',    min: 1, max: 999 },
  { key: 'studentVipMaxHearts',  role: 'student', label: 'Số tim luyện tập/ngày (HS VIP)',    unit: 'tim',    min: 1, max: 999 },
];

export const VIETNAM_BANK_PRESETS = [
  { bankId: '970422', bankName: 'MB BANK' },
  { bankId: '970436', bankName: 'VIETCOMBANK' },
  { bankId: '970407', bankName: 'TECHCOMBANK' },
  { bankId: '970415', bankName: 'VIETINBANK' },
  { bankId: '970418', bankName: 'BIDV' },
  { bankId: '970416', bankName: 'ACB' },
  { bankId: '970432', bankName: 'VPBANK' },
  { bankId: '970423', bankName: 'TPBANK' },
  { bankId: '970405', bankName: 'AGRIBANK' },
];

const DEFAULT_FEATURE_GATES = Object.fromEntries(
  FEATURE_GATE_CATALOG.map((item) => [item.key, item.defaultRequiresVip])
);

export const DEFAULT_MONETIZATION_CONFIG = {
  globalFreePass: false,
  freeCreditMode: false,
  packages: {
    studentVip: {
      price: 299000,
      originalPrice: 599000,
      months: 12,
      days: 365,
      bonusCredits: 700,
      badge: '299k / 1 năm',
      label: 'ELEC AI Học Sinh VIP — 1 năm',
      shortLabel: 'Học Sinh VIP 1 năm',
      enabled: true,
    },
    teacherVip: {
      price: 999000,
      originalPrice: 1990000,
      months: 12,
      days: 365,
      bonusCredits: 800,
      badge: '999k / 1 năm',
      label: 'ELEC AI Giáo Viên VIP — 1 năm',
      shortLabel: 'Giáo Viên VIP 1 năm',
      enabled: true,
    },
  },
  featureGates: { ...DEFAULT_FEATURE_GATES },
  limits: {
    maxClasses: 3,
    maxStudentsPerClass: 40,
    maxExams: 30,
    maxOmrTrialSheets: 20,
    maxBankQuestions: 100,
    maxWordImports: 15,
    maxManualEntries: 40,
    maxAiExamTrials: 3,
    maxAiBankTools: 3,
    maxPreviewShuffles: 3,
    studentFreeMaxHearts: 5,
    studentVipMaxHearts: 99,
  },
  creditTariff: {
    SIGNUP_BONUS: 1000,
    WELCOME_BONUS: 500,
    REFERRAL_BONUS: 500,
    STREAK_FREEZE: 500,
    CHAT_FAST: 100,
    CHAT_IMAGE_ADDON: 200,
    CHAT_DOC_ADDON: 100,
    CHAT_DEEP: 500,
    TUTOR_CONTEXT: 300,
    ERROR_ANALYSIS: 1000,
    CAREER_REPORT: 2000,
    EXAM_GEN_SMALL: 1000,
    EXAM_GEN_MEDIUM: 1500,
    EXAM_GEN_LARGE: 2500,
    EXAM_GEN_XLARGE: 3000,
  },
  bank: {
    bankId: '970422',
    bankName: 'MB BANK',
    accountNo: '999988882010',
    accountName: 'NGUYEN THE DUY',
    template: 'compact2',
    minCreditTopupVnd: 10000,
    maxCreditTopupVnd: 50000000,
  },
  creditPackages: [
    { amount: 10000,  credits: 10000,  bonus: 0,      name: 'PRO 1',   badge: 'Từ 10k',                popular: false, coins: 1 },
    { amount: 30000,  credits: 30000,  bonus: 0,      name: 'PRO 2',   badge: '',                      popular: false, coins: 1 },
    { amount: 60000,  credits: 60000,  bonus: 0,      name: 'PRO 3',   badge: '',                      popular: false, coins: 2 },
    { amount: 100000, credits: 100000, bonus: 0,      name: 'PREMIUM', badge: 'ĐƯỢC CHỌN NHIỀU NHẤT', popular: true,  coins: 3 },
    { amount: 200000, credits: 200000, bonus: 20000,  name: 'PRO MAX', badge: '+10% Thưởng',           popular: false, coins: 3 },
    { amount: 500000, credits: 500000, bonus: 100000, name: 'VIP MAX', badge: '+20% Thưởng',           popular: false, coins: 3 },
  ],
};

function clampInt(val, fallback, min = 0, max = 100000000) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanText(val, fallback, maxLen = 120) {
  const s = typeof val === 'string' ? val.trim() : '';
  return s ? s.slice(0, maxLen) : fallback;
}

export function formatShortK(amount) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  if (n >= 1000 && n % 1000 === 0) return `${(n / 1000).toLocaleString('vi-VN')}k`;
  return `${n.toLocaleString('vi-VN')}đ`;
}

export function normalizeMonetizationConfig(raw = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawPkgs = src.packages && typeof src.packages === 'object' ? src.packages : {};
  const rawStudent = rawPkgs.studentVip && typeof rawPkgs.studentVip === 'object' ? rawPkgs.studentVip : {};
  const rawTeacher = rawPkgs.teacherVip && typeof rawPkgs.teacherVip === 'object' ? rawPkgs.teacherVip : {};

  const sDef = DEFAULT_MONETIZATION_CONFIG.packages.studentVip;
  const tDef = DEFAULT_MONETIZATION_CONFIG.packages.teacherVip;

  const sPrice = clampInt(rawStudent.price, sDef.price, 0, 50000000);
  const sOrig = clampInt(rawStudent.originalPrice, Math.max(sDef.originalPrice, sPrice), 0, 100000000);
  const sMonths = clampInt(rawStudent.months, sDef.months, 1, 60);
  const sDays = clampInt(rawStudent.days, sMonths === 12 ? 365 : sMonths * 30, 1, 3650);
  const sBonus = clampInt(rawStudent.bonusCredits, sDef.bonusCredits, 0, 5000000);

  const tPrice = clampInt(rawTeacher.price, tDef.price, 0, 50000000);
  const tOrig = clampInt(rawTeacher.originalPrice, Math.max(tDef.originalPrice, tPrice), 0, 100000000);
  const tMonths = clampInt(rawTeacher.months, tDef.months, 1, 60);
  const tDays = clampInt(rawTeacher.days, tMonths === 12 ? 365 : tMonths * 30, 1, 3650);
  const tBonus = clampInt(rawTeacher.bonusCredits, tDef.bonusCredits, 0, 5000000);

  const rawGates = src.featureGates && typeof src.featureGates === 'object' ? src.featureGates : {};
  const featureGates = {};
  for (const item of FEATURE_GATE_CATALOG) {
    featureGates[item.key] = typeof rawGates[item.key] === 'boolean'
      ? rawGates[item.key]
      : item.defaultRequiresVip;
  }

  const rawLimits = src.limits && typeof src.limits === 'object' ? src.limits : {};
  const limits = {};
  for (const field of LIMIT_FIELDS_META) {
    limits[field.key] = clampInt(
      rawLimits[field.key],
      DEFAULT_MONETIZATION_CONFIG.limits[field.key],
      field.min,
      field.max
    );
  }

  const rawTariff = src.creditTariff && typeof src.creditTariff === 'object' ? src.creditTariff : {};
  const creditTariff = {};
  for (const key of Object.keys(DEFAULT_MONETIZATION_CONFIG.creditTariff)) {
    creditTariff[key] = clampInt(rawTariff[key], DEFAULT_MONETIZATION_CONFIG.creditTariff[key], 0, 1000000);
  }

  const rawBank = src.bank && typeof src.bank === 'object' ? src.bank : {};
  const bDef = DEFAULT_MONETIZATION_CONFIG.bank;
  const minTopup = clampInt(rawBank.minCreditTopupVnd, bDef.minCreditTopupVnd, 1000, 10000000);
  const maxTopup = clampInt(rawBank.maxCreditTopupVnd, bDef.maxCreditTopupVnd, minTopup, 500000000);
  const bank = {
    bankId: cleanText(rawBank.bankId, bDef.bankId, 20),
    bankName: cleanText(rawBank.bankName, bDef.bankName, 40),
    accountNo: cleanText(rawBank.accountNo, bDef.accountNo, 32),
    accountName: cleanText(rawBank.accountName, bDef.accountName, 60).toUpperCase(),
    template: cleanText(rawBank.template, bDef.template, 24),
    minCreditTopupVnd: minTopup,
    maxCreditTopupVnd: maxTopup,
  };

  const rawCreditPkgs = Array.isArray(src.creditPackages) && src.creditPackages.length > 0
    ? src.creditPackages
    : DEFAULT_MONETIZATION_CONFIG.creditPackages;

  const creditPackages = rawCreditPkgs
    .map((p, idx) => {
      const amount = clampInt(p?.amount, 10000 * (idx + 1), 1000, 50000000);
      const credits = clampInt(p?.credits, amount, 0, 100000000);
      const bonus = clampInt(p?.bonus, 0, 0, 100000000);
      return {
        amount,
        credits,
        bonus,
        total: credits + bonus,
        name: cleanText(p?.name, `GÓI ${idx + 1}`, 24),
        label: `${amount.toLocaleString('vi-VN')} đ`,
        badge: typeof p?.badge === 'string' ? p.badge.trim().slice(0, 36) : '',
        popular: Boolean(p?.popular),
        coins: clampInt(p?.coins, amount >= 100000 ? 3 : amount >= 50000 ? 2 : 1, 1, 3),
        rate: credits > 0 ? `${Math.max(1, Math.round(amount / credits))}đ / credit` : 'Tùy chỉnh',
      };
    })
    .slice(0, 12);

  return {
    globalFreePass: Boolean(src.globalFreePass),
    freeCreditMode: Boolean(src.freeCreditMode),
    packages: {
      studentVip: {
        price: sPrice,
        originalPrice: sOrig,
        months: sMonths,
        days: sDays,
        bonusCredits: sBonus,
        badge: cleanText(rawStudent.badge, `${formatShortK(sPrice)} / ${sMonths === 12 ? '1 năm' : `${sMonths} tháng`}`, 40),
        label: cleanText(rawStudent.label, sDef.label, 80),
        shortLabel: cleanText(rawStudent.shortLabel, sDef.shortLabel, 48),
        enabled: rawStudent.enabled !== false,
      },
      teacherVip: {
        price: tPrice,
        originalPrice: tOrig,
        months: tMonths,
        days: tDays,
        bonusCredits: tBonus,
        badge: cleanText(rawTeacher.badge, `${formatShortK(tPrice)} / ${tMonths === 12 ? '1 năm' : `${tMonths} tháng`}`, 40),
        label: cleanText(rawTeacher.label, tDef.label, 80),
        shortLabel: cleanText(rawTeacher.shortLabel, tDef.shortLabel, 48),
        enabled: rawTeacher.enabled !== false,
      },
    },
    featureGates,
    limits,
    creditTariff,
    bank,
    creditPackages,
  };
}

let activeConfig = normalizeMonetizationConfig(DEFAULT_MONETIZATION_CONFIG);
const listeners = new Set();

export function getMonetizationConfig() {
  return activeConfig;
}

export function subscribeMonetizationConfig(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function isFeatureVipRequired(featureKey) {
  if (activeConfig.globalFreePass) return false;
  if (!featureKey) return true;
  const normalized = STUDENT_FEATURE_KEY_ALIASES[featureKey] || featureKey;
  if (Object.prototype.hasOwnProperty.call(activeConfig.featureGates, normalized)) {
    return Boolean(activeConfig.featureGates[normalized]);
  }
  return true;
}

export function applyMonetizationConfig(raw = null) {
  activeConfig = normalizeMonetizationConfig(raw);
  listeners.forEach((fn) => {
    try { fn(activeConfig); } catch { /* ignore listener errors */ }
  });
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent(MONETIZATION_EVENT, { detail: activeConfig }));
    } catch { /* ignore */ }
  }
  return activeConfig;
}

export function resetMonetizationConfig() {
  return applyMonetizationConfig(DEFAULT_MONETIZATION_CONFIG);
}
