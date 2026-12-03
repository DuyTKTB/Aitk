import { isAdmin as checkIsAdmin } from './isAdmin.js';
import { getUserRole } from './userRole.js';
import {
  getMonetizationConfig,
  subscribeMonetizationConfig,
  isFeatureVipRequired as checkFeatureVipRequired,
} from './monetizationConfig.js';

export const TEACHER_VIP_ANNUAL_PRICE = 999000;
export const TEACHER_VIP_MONTHLY_PRICE = TEACHER_VIP_ANNUAL_PRICE;
export const TEACHER_VIP_PRICE_TEXT = '999.000đ';
export const TEACHER_VIP_PERIOD_TEXT = '999.000đ/năm';
export const STUDENT_VIP_ANNUAL_PRICE = 299000;
export const STUDENT_VIP_MONTHLY_PRICE = STUDENT_VIP_ANNUAL_PRICE;
export const STUDENT_VIP_PRICE_TEXT = '299.000đ';
export const STUDENT_VIP_PERIOD_TEXT = '299.000đ/năm';

export const FREE_TEACHER_LIMITS = {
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
};

export const FREE_STUDENT_LIMITS = {
  maxHearts: 5,
};

export const VIP_STUDENT_LIMITS = {
  maxHearts: 99,
};

// Explicitly kept free per user directive
export const STUDENT_FREE_EXCLUDED_MODULES = Object.freeze([
  'roadmap',
  'aspiration',
  'wrong-notebook',
]);

export const SUBSCRIPTION_CATALOG = {
  // ======================== HỌC SINH (299k / 1 năm) ========================
  'hs-12m': {
    id: 'hs-12m',
    role: 'student',
    planCode: 'VIP',
    label: 'ELEC AI Học Sinh VIP — 1 năm',
    shortLabel: 'Học Sinh VIP 1 năm',
    sublabel: 'Trọn 1 năm học (≈24.900đ/tháng) · Mở khóa 100% kho đề PRO/VIP & tặng 700 Credit AI',
    months: 12,
    days: 365,
    amount: STUDENT_VIP_ANNUAL_PRICE,
    price: STUDENT_VIP_ANNUAL_PRICE,
    originalPrice: 599000,
    period: '/ 1 năm',
    badge: '299k / 1 năm',
    featured: true,
    bonusCredits: 700,
  },

  // ======================== GIÁO VIÊN VIP (999k / 1 năm) ========================
  'gv-12m': {
    id: 'gv-12m',
    role: 'teacher',
    planCode: 'PRO',
    label: 'ELEC AI Giáo Viên VIP — 1 năm',
    shortLabel: 'Giáo Viên VIP 1 năm',
    sublabel: 'Trọn 1 năm học (≈83.250đ/tháng) · Không giới hạn lớp, AI tạo đề, OMR & tặng 800 Credit AI',
    months: 12,
    days: 365,
    amount: TEACHER_VIP_ANNUAL_PRICE,
    price: TEACHER_VIP_ANNUAL_PRICE,
    originalPrice: 1990000,
    period: '/ 1 năm',
    badge: '999k / 1 năm',
    featured: true,
    bonusCredits: 800,
  },
};

export function getTeacherVipPrice() {
  return SUBSCRIPTION_CATALOG['gv-12m'].price;
}

export function getStudentVipPrice() {
  return SUBSCRIPTION_CATALOG['hs-12m'].price;
}

export function getTeacherVipPriceText() {
  return formatVnd(getTeacherVipPrice());
}

export function getStudentVipPriceText() {
  return formatVnd(getStudentVipPrice());
}

export function isFeatureVipRequired(featureKey) {
  return checkFeatureVipRequired(featureKey);
}

export function canUseTeacherFeature(entitlements, featureKey) {
  if (!checkFeatureVipRequired(featureKey)) return true;
  if (!entitlements) return false;
  return Boolean(entitlements.isAdmin || entitlements.isTeacherVip);
}

function syncEntitlementsFromConfig(cfg) {
  if (!cfg) return;
  const lim = cfg.limits || {};
  FREE_TEACHER_LIMITS.maxClasses = lim.maxClasses ?? 3;
  FREE_TEACHER_LIMITS.maxStudentsPerClass = lim.maxStudentsPerClass ?? 40;
  FREE_TEACHER_LIMITS.maxExams = lim.maxExams ?? 30;
  FREE_TEACHER_LIMITS.maxOmrTrialSheets = lim.maxOmrTrialSheets ?? 20;
  FREE_TEACHER_LIMITS.maxBankQuestions = lim.maxBankQuestions ?? 100;
  FREE_TEACHER_LIMITS.maxWordImports = lim.maxWordImports ?? 15;
  FREE_TEACHER_LIMITS.maxManualEntries = lim.maxManualEntries ?? 40;
  FREE_TEACHER_LIMITS.maxAiExamTrials = lim.maxAiExamTrials ?? 3;
  FREE_TEACHER_LIMITS.maxAiBankTools = lim.maxAiBankTools ?? 3;
  FREE_TEACHER_LIMITS.maxPreviewShuffles = lim.maxPreviewShuffles ?? 3;

  FREE_STUDENT_LIMITS.maxHearts = lim.studentFreeMaxHearts ?? 5;
  VIP_STUDENT_LIMITS.maxHearts = lim.studentVipMaxHearts ?? 99;

  const sPkg = cfg.packages?.studentVip;
  if (sPkg && SUBSCRIPTION_CATALOG['hs-12m']) {
    const perMonth = sPkg.months > 0 ? Math.round(sPkg.price / sPkg.months) : sPkg.price;
    const periodText = sPkg.months === 12 ? '/ 1 năm' : `/ ${sPkg.months} tháng`;
    Object.assign(SUBSCRIPTION_CATALOG['hs-12m'], {
      label: sPkg.label,
      shortLabel: sPkg.shortLabel,
      months: sPkg.months,
      days: sPkg.days,
      amount: sPkg.price,
      price: sPkg.price,
      originalPrice: sPkg.originalPrice,
      period: periodText,
      badge: sPkg.badge,
      bonusCredits: sPkg.bonusCredits,
      enabled: sPkg.enabled !== false,
      sublabel: `Trọn ${sPkg.months === 12 ? '1 năm học' : `${sPkg.months} tháng`} (≈${perMonth.toLocaleString('vi-VN')}đ/tháng) · Mở khóa 100% kho đề PRO/VIP & tặng ${Number(sPkg.bonusCredits || 0).toLocaleString('vi-VN')} Credit AI`,
    });
  }

  const tPkg = cfg.packages?.teacherVip;
  if (tPkg && SUBSCRIPTION_CATALOG['gv-12m']) {
    const perMonth = tPkg.months > 0 ? Math.round(tPkg.price / tPkg.months) : tPkg.price;
    const periodText = tPkg.months === 12 ? '/ 1 năm' : `/ ${tPkg.months} tháng`;
    Object.assign(SUBSCRIPTION_CATALOG['gv-12m'], {
      label: tPkg.label,
      shortLabel: tPkg.shortLabel,
      months: tPkg.months,
      days: tPkg.days,
      amount: tPkg.price,
      price: tPkg.price,
      originalPrice: tPkg.originalPrice,
      period: periodText,
      badge: tPkg.badge,
      bonusCredits: tPkg.bonusCredits,
      enabled: tPkg.enabled !== false,
      sublabel: `Trọn ${tPkg.months === 12 ? '1 năm học' : `${tPkg.months} tháng`} (≈${perMonth.toLocaleString('vi-VN')}đ/tháng) · Không giới hạn lớp, AI tạo đề, OMR & tặng ${Number(tPkg.bonusCredits || 0).toLocaleString('vi-VN')} Credit AI`,
    });
  }
}

syncEntitlementsFromConfig(getMonetizationConfig());
subscribeMonetizationConfig(syncEntitlementsFromConfig);

export const TEACHER_VIP_HIGHLIGHTS = Object.freeze([
  'Không giới hạn số lớp học & sĩ số học sinh (Free: 3 lớp / 40 HS)',
  'Không giới hạn nhập file Word (.docx) & soạn thủ công (Free: 15 Word · 40 thủ công · 100 câu ngân hàng)',
  'Mở khóa không giới hạn AI Tạo Đề theo ma trận, tách đề PDF / Ảnh OCR & Word A4 (Free: 3 lượt AI thử)',
  'Ngân hàng câu hỏi không giới hạn kèm 4 công cụ AI (Giải, Gắn tag, Kiểm định, Sinh đề)',
  'Chấm phiếu OMR A4 không giới hạn số tờ (Free: 20 lượt thử) & xuất bảng điểm Excel',
  'Giám sát phòng thi trực tiếp (LIVE Proctor), Camera/Audio AI, Chế độ Siêu chặt & Trộn 4–8 mã A4',
  'Phân tích học lực AI, kết nối GVBM nhiều lớp & Trợ lý AI Copilot không giới hạn',
]);

export const STUDENT_VIP_HIGHLIGHTS = Object.freeze([
  'Mở khóa 100% đề thi thử PRO & VIP các kỳ THPT QG, ĐGNL, TSA',
  'Mở rộng lên 99 tim luyện tập/ngày & thống kê chi tiết phòng thi',
  'AI Chẩn đoán lỗ hổng kiến thức & Đơn thuốc luyện lại chuyên sâu',
  'Studio Soạn Đề & Tài liệu thông minh từ PDF/Word/Ảnh',
  'Gia sư giọng nói AI trong Bài giảng 3D & Phân tích Hướng nghiệp AI',
  'Không giới hạn bảng so sánh & Trợ lý AI phân tích nguyên tố',
]);

export function formatVnd(amount) {
  return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
}

export function hashEmailStr(s = '') {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function buildIdentCode(email = '') {
  return 'ELECAI-' + hashEmailStr(email || 'guest').toString(16).slice(0, 6).toUpperCase();
}

export function getPackagesForRole(role) {
  const targetRole = role === 'teacher' ? 'teacher' : 'student';
  return Object.values(SUBSCRIPTION_CATALOG).filter((p) => p.role === targetRole);
}

export function findPackageById(id) {
  if (!id) return null;
  if (SUBSCRIPTION_CATALOG[id]) return SUBSCRIPTION_CATALOG[id];
  const normalized = String(id).trim().toLowerCase();
  // Backward compatibility for legacy package IDs if any deep link/cache holds them
  if (
    normalized === 'gv-khoi-dau' ||
    normalized === 'gv-1m' ||
    normalized === 'gv-chuyen-nghiep' ||
    normalized === 'gv-6m' ||
    normalized === 'gv-toan-nang' ||
    normalized === 'gv-12m'
  ) {
    return SUBSCRIPTION_CATALOG['gv-12m'];
  }
  if (
    normalized === 'hs-ve-dich' ||
    normalized === 'hs-12m' ||
    normalized === 'hs-tinh-anh' ||
    normalized === 'hs-6m' ||
    normalized === 'hs-hoc-ba-3m' ||
    normalized === 'hs-3m' ||
    normalized === 'hs-hoc-ba' ||
    normalized === 'hs-1m'
  ) {
    return SUBSCRIPTION_CATALOG['hs-12m'];
  }
  return null;
}

export function isPackageAllowedForRole(accountRole, pkg) {
  if (!pkg) return false;
  const normalizedRole = accountRole === 'teacher' ? 'teacher' : 'student';
  const pkgRole = pkg.role === 'teacher' ? 'teacher' : 'student';
  return normalizedRole === pkgRole;
}

export function resolveAccountRole({ user = null, userRole = null, pro = null } = {}) {
  if (userRole === 'teacher' || userRole === 'student') return userRole;
  if (user?.role === 'teacher' || user?.role === 'student') return user.role;
  const metaRole = getUserRole(user);
  if (metaRole === 'teacher' || metaRole === 'student') return metaRole;
  if (pro?.isPro && pro?.isTeacherPro === true) return 'teacher';
  return 'student';
}

function parseExpiryMs(expiry) {
  if (!expiry) return null;
  if (typeof expiry?.toMillis === 'function') return expiry.toMillis();
  const ms = typeof expiry === 'number' ? expiry : Date.parse(expiry);
  return Number.isFinite(ms) ? ms : null;
}

function hasActiveSubQuota(subQuota, expectedPlanName) {
  if (!subQuota || subQuota.planName !== expectedPlanName) return false;
  if (!subQuota.expiry) return true;
  const expMs = parseExpiryMs(subQuota.expiry);
  return expMs !== null && expMs > Date.now();
}

/**
 * Resolve strict role-separated entitlements for Student vs Teacher.
 * - Student VIP unlocks student VIP modules only; NEVER unlocks Teacher VIP.
 * - Teacher FREE stays on FREE (1 class, 40 students, 3 exams, 5 OMR sheets, 20 bank items) and sees FREE VirtualExamRoom.
 * - Teacher VIP (999k/năm) unlocks all Teacher VIP tools + VirtualExamRoom VIP + DocStudio.
 */
export function resolveEntitlements({
  user = null,
  pro = null,
  tier = null,
  userRole = null,
  subQuota = null,
} = {}) {
  const admin = Boolean(checkIsAdmin(user));
  const role = resolveAccountRole({ user, userRole, pro });
  const isTeacherAccount = role === 'teacher';
  const subIsPro = hasActiveSubQuota(subQuota, 'PRO') && (!pro?.serverChecked || Boolean(subQuota?.expiry));
  const subIsVip = hasActiveSubQuota(subQuota, 'VIP') && (!pro?.serverChecked || Boolean(subQuota?.expiry));

  const hasTeacherProSignal = Boolean(
    pro?.isPro && pro?.isTeacherPro !== false
  ) || Boolean(
    isTeacherAccount && !pro?.source && (tier?.key === 'pro' || subIsPro)
  );

  const hasStudentVipSignal = Boolean(
    pro?.isStudentVip ||
    (!isTeacherAccount && (tier?.key === 'vip' || subIsVip))
  );

  const liveCfg = getMonetizationConfig();
  const freePass = Boolean(liveCfg?.globalFreePass);
  const isTeacherVip = admin || freePass || hasTeacherProSignal;
  const isStudentVip = admin || freePass || hasStudentVipSignal;
  // Teacher VIP also receives student-side AI/Exam access (so teachers can preview/demo VIP exams & DocStudio)
  const hasVipAccess = isTeacherVip || isStudentVip;

  let virtualExamPlan = 'FREE';
  if (admin) virtualExamPlan = 'ADMIN';
  else if (isTeacherVip || isStudentVip || !checkFeatureVipRequired('student_vip_exams')) virtualExamPlan = 'VIP';
  else if (!isTeacherAccount && subQuota?.planName === 'PRO') virtualExamPlan = 'PRO';

  return {
    role,
    isAdmin: admin,
    isTeacherAccount,
    isTeacherVip,
    isStudentVip,
    hasVipAccess,
    virtualExamPlan,
    maxHearts: hasVipAccess ? VIP_STUDENT_LIMITS.maxHearts : FREE_STUDENT_LIMITS.maxHearts,
    teacherLimits: isTeacherVip ? null : FREE_TEACHER_LIMITS,
    planLabel: admin
      ? 'ADMIN'
      : isTeacherVip
      ? 'GIÁO VIÊN VIP'
      : isStudentVip
      ? 'HỌC SINH VIP'
      : isTeacherAccount
      ? 'GIÁO VIÊN FREE'
      : 'HỌC SINH FREE',
  };
}

export function getTeacherQuotaStatus({
  classesCount = 0,
  examsCount = 0,
  bankCount = 0,
  omrUsed = 0,
  wordImportUsed = 0,
  manualEntryUsed = 0,
  aiExamUsed = 0,
  aiBankUsed = 0,
  shufflePreviewUsed = 0,
  isTeacherVip = false,
} = {}) {
  if (isTeacherVip) {
    return {
      isVip: true,
      canCreateClass: true,
      canCreateExam: true,
      canAddBankQuestion: true,
      canUseOmr: true,
      canImportWord: true,
      canUseManualEntry: true,
      canUseAiExam: true,
      canUseAiBankTool: true,
      canUseShufflePreview: true,
      remainingOmr: Infinity,
      remainingClasses: Infinity,
      remainingExams: Infinity,
      remainingBank: Infinity,
      remainingWordImports: Infinity,
      remainingManualEntries: Infinity,
      remainingAiExamTrials: Infinity,
      remainingAiBankTools: Infinity,
      remainingPreviewShuffles: Infinity,
    };
  }
  const classGated = checkFeatureVipRequired('teacher_unlimited_classes');
  const omrGated = checkFeatureVipRequired('teacher_omr');
  const wordGated = checkFeatureVipRequired('teacher_word_import');
  const manualGated = checkFeatureVipRequired('teacher_manual_entry');
  const aiExamGated = checkFeatureVipRequired('teacher_ai_exam');
  const aiBankGated = checkFeatureVipRequired('teacher_ai_bank_tools');
  const shuffleGated = checkFeatureVipRequired('teacher_shuffle_a4');

  const remainingClasses = classGated ? Math.max(0, FREE_TEACHER_LIMITS.maxClasses - Number(classesCount || 0)) : Infinity;
  const remainingExams = classGated ? Math.max(0, FREE_TEACHER_LIMITS.maxExams - Number(examsCount || 0)) : Infinity;
  const remainingBank = classGated ? Math.max(0, FREE_TEACHER_LIMITS.maxBankQuestions - Number(bankCount || 0)) : Infinity;
  const remainingOmr = omrGated ? Math.max(0, FREE_TEACHER_LIMITS.maxOmrTrialSheets - Number(omrUsed || 0)) : Infinity;
  const remainingWordImports = wordGated ? Math.max(0, FREE_TEACHER_LIMITS.maxWordImports - Number(wordImportUsed || 0)) : Infinity;
  const remainingManualEntries = manualGated ? Math.max(0, FREE_TEACHER_LIMITS.maxManualEntries - Number(manualEntryUsed || 0)) : Infinity;
  const remainingAiExamTrials = aiExamGated ? Math.max(0, FREE_TEACHER_LIMITS.maxAiExamTrials - Number(aiExamUsed || 0)) : Infinity;
  const remainingAiBankTools = aiBankGated ? Math.max(0, FREE_TEACHER_LIMITS.maxAiBankTools - Number(aiBankUsed || 0)) : Infinity;
  const remainingPreviewShuffles = shuffleGated ? Math.max(0, FREE_TEACHER_LIMITS.maxPreviewShuffles - Number(shufflePreviewUsed || 0)) : Infinity;
  return {
    isVip: false,
    canCreateClass: remainingClasses > 0,
    canCreateExam: remainingExams > 0 && remainingManualEntries > 0,
    canAddBankQuestion: remainingBank > 0 && remainingManualEntries > 0,
    canUseOmr: remainingOmr > 0,
    canImportWord: remainingWordImports > 0,
    canUseManualEntry: remainingManualEntries > 0,
    canUseAiExam: remainingAiExamTrials > 0,
    canUseAiBankTool: remainingAiBankTools > 0,
    canUseShufflePreview: remainingPreviewShuffles > 0,
    remainingOmr,
    remainingClasses,
    remainingExams,
    remainingBank,
    remainingWordImports,
    remainingManualEntries,
    remainingAiExamTrials,
    remainingAiBankTools,
    remainingPreviewShuffles,
  };
}

export function canUseStudentFeature(entitlements, featureKey) {
  if (featureKey === 'aspiration') return true;
  if (!checkFeatureVipRequired(featureKey)) return true;
  if (!entitlements) return false;
  return Boolean(entitlements.hasVipAccess);
}

/* ============================================================
   OMR Free Trial Counter (persisted per uid + floor from Firestore papers)
   ============================================================ */
const memoryOmrCounters = new Map();

function omrStorageKey(uid) {
  return `elec-omr-trial-count:${uid || 'guest'}`;
}

export function getOmrTrialUsed(uid, floorTotal = 0) {
  const safeFloor = Math.max(0, Number(floorTotal) || 0);
  const key = omrStorageKey(uid);
  const memVal = memoryOmrCounters.get(key) || 0;
  let stored = memVal;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = Number(localStorage.getItem(key) || '0');
      stored = Math.max(stored, Number.isFinite(raw) ? raw : 0);
    } catch { /* ignore */ }
  }
  const best = Math.max(stored, safeFloor);
  memoryOmrCounters.set(key, best);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && best > stored) {
    try {
      localStorage.setItem(key, String(best));
    } catch { /* ignore */ }
  }
  return best;
}

export function incrementOmrTrialUsed(uid, delta = 1, floorTotal = 0) {
  const key = omrStorageKey(uid);
  const cur = getOmrTrialUsed(uid, floorTotal);
  const next = cur + Math.max(0, Number(delta) || 0);
  memoryOmrCounters.set(key, next);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, String(next));
    } catch { /* ignore */ }
  }
  emitTeacherTrialQuotaChange();
  return next;
}

export function resetOmrTrialCounterForTest(uid) {
  const key = omrStorageKey(uid);
  memoryOmrCounters.delete(key);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch { /* ignore */ }
  }
}

export function getOmrTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_omr')) return Infinity;
  const used = getOmrTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxOmrTrialSheets - used);
}

/* ============================================================
   Word Import (10) & Manual Entry (30) Free Trial Counters
   ============================================================ */
export const TEACHER_TRIAL_QUOTA_EVENT = 'cs-teacher-trial-quota-change';
const memoryWordImportCounters = new Map();
const memoryManualEntryCounters = new Map();

function wordImportStorageKey(uid) {
  return `elec-word-import-trial-count:${uid || 'guest'}`;
}

function manualEntryStorageKey(uid) {
  return `elec-manual-entry-trial-count:${uid || 'guest'}`;
}

function emitTeacherTrialQuotaChange() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(TEACHER_TRIAL_QUOTA_EVENT));
  } catch { /* ignore */ }
}

function readPersistentCounter(memMap, key, floorTotal = 0) {
  const safeFloor = Math.max(0, Number(floorTotal) || 0);
  const memVal = memMap.get(key) || 0;
  let stored = memVal;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = Number(localStorage.getItem(key) || '0');
      stored = Math.max(stored, Number.isFinite(raw) ? raw : 0);
    } catch { /* ignore */ }
  }
  const best = Math.max(stored, safeFloor);
  memMap.set(key, best);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined' && best > stored) {
    try {
      localStorage.setItem(key, String(best));
    } catch { /* ignore */ }
  }
  return best;
}

function incrementPersistentCounter(memMap, key, delta = 1, floorTotal = 0) {
  const cur = readPersistentCounter(memMap, key, floorTotal);
  const next = cur + Math.max(0, Number(delta) || 0);
  memMap.set(key, next);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, String(next));
    } catch { /* ignore */ }
  }
  emitTeacherTrialQuotaChange();
  return next;
}

function resetPersistentCounter(memMap, key) {
  memMap.delete(key);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch { /* ignore */ }
  }
  emitTeacherTrialQuotaChange();
}

export function getWordImportTrialUsed(uid, floorTotal = 0) {
  return readPersistentCounter(memoryWordImportCounters, wordImportStorageKey(uid), floorTotal);
}

export function incrementWordImportTrialUsed(uid, delta = 1, floorTotal = 0) {
  return incrementPersistentCounter(memoryWordImportCounters, wordImportStorageKey(uid), delta, floorTotal);
}

export function resetWordImportTrialCounterForTest(uid) {
  resetPersistentCounter(memoryWordImportCounters, wordImportStorageKey(uid));
}

export function getWordImportTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_word_import')) return Infinity;
  const used = getWordImportTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxWordImports - used);
}

export function getManualEntryTrialUsed(uid, floorTotal = 0) {
  return readPersistentCounter(memoryManualEntryCounters, manualEntryStorageKey(uid), floorTotal);
}

export function incrementManualEntryTrialUsed(uid, delta = 1, floorTotal = 0) {
  return incrementPersistentCounter(memoryManualEntryCounters, manualEntryStorageKey(uid), delta, floorTotal);
}

export function resetManualEntryTrialCounterForTest(uid) {
  resetPersistentCounter(memoryManualEntryCounters, manualEntryStorageKey(uid));
}

export function getManualEntryTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_manual_entry')) return Infinity;
  const used = getManualEntryTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxManualEntries - used);
}

/* ============================================================
   AI Exam Gen (3), AI Bank Tools (3) & Shuffle Preview (3) Trials
   ============================================================ */
const memoryAiExamCounters = new Map();
const memoryAiBankCounters = new Map();
const memoryShufflePreviewCounters = new Map();

function aiExamStorageKey(uid) {
  return `elec-ai-exam-trial-count:${uid || 'guest'}`;
}

function aiBankStorageKey(uid) {
  return `elec-ai-bank-trial-count:${uid || 'guest'}`;
}

function shufflePreviewStorageKey(uid) {
  return `elec-shuffle-preview-trial-count:${uid || 'guest'}`;
}

export function getAiExamTrialUsed(uid, floorTotal = 0) {
  return readPersistentCounter(memoryAiExamCounters, aiExamStorageKey(uid), floorTotal);
}

export function incrementAiExamTrialUsed(uid, delta = 1, floorTotal = 0) {
  return incrementPersistentCounter(memoryAiExamCounters, aiExamStorageKey(uid), delta, floorTotal);
}

export function resetAiExamTrialCounterForTest(uid) {
  resetPersistentCounter(memoryAiExamCounters, aiExamStorageKey(uid));
}

export function getAiExamTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_ai_exam')) return Infinity;
  const used = getAiExamTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxAiExamTrials - used);
}

export function getAiBankToolTrialUsed(uid, floorTotal = 0) {
  return readPersistentCounter(memoryAiBankCounters, aiBankStorageKey(uid), floorTotal);
}

export function incrementAiBankToolTrialUsed(uid, delta = 1, floorTotal = 0) {
  return incrementPersistentCounter(memoryAiBankCounters, aiBankStorageKey(uid), delta, floorTotal);
}

export function resetAiBankToolTrialCounterForTest(uid) {
  resetPersistentCounter(memoryAiBankCounters, aiBankStorageKey(uid));
}

export function getAiBankToolTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_ai_bank_tools')) return Infinity;
  const used = getAiBankToolTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxAiBankTools - used);
}

export function getShufflePreviewTrialUsed(uid, floorTotal = 0) {
  return readPersistentCounter(memoryShufflePreviewCounters, shufflePreviewStorageKey(uid), floorTotal);
}

export function incrementShufflePreviewTrialUsed(uid, delta = 1, floorTotal = 0) {
  return incrementPersistentCounter(memoryShufflePreviewCounters, shufflePreviewStorageKey(uid), delta, floorTotal);
}

export function resetShufflePreviewTrialCounterForTest(uid) {
  resetPersistentCounter(memoryShufflePreviewCounters, shufflePreviewStorageKey(uid));
}

export function getShufflePreviewTrialRemaining(uid, isTeacherVip, floorTotal = 0) {
  if (isTeacherVip || !checkFeatureVipRequired('teacher_shuffle_a4')) return Infinity;
  const used = getShufflePreviewTrialUsed(uid, floorTotal);
  return Math.max(0, FREE_TEACHER_LIMITS.maxPreviewShuffles - used);
}
