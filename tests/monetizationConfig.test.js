import { describe, it, expect, afterEach } from 'vitest';
import {
  DEFAULT_MONETIZATION_CONFIG,
  applyMonetizationConfig,
  resetMonetizationConfig,
  normalizeMonetizationConfig,
  isFeatureVipRequired,
} from '../src/lib/monetizationConfig.js';
import {
  SUBSCRIPTION_CATALOG,
  FREE_TEACHER_LIMITS,
  FREE_STUDENT_LIMITS,
  getTeacherVipPrice,
  getStudentVipPrice,
  getTeacherVipPriceText,
  resolveEntitlements,
  getTeacherQuotaStatus,
  canUseStudentFeature,
  getOmrTrialRemaining,
  getWordImportTrialRemaining,
} from '../src/lib/entitlements.js';
import {
  CREDIT_TARIFF,
  BANK_INFO,
  CREDIT_PACKAGES,
  resolveCreditOrderAmount,
  spendCredit,
} from '../src/lib/creditService.js';

describe('Dynamic Admin Monetization Config (Pricing, VIP Gates, Free Limits & Credits)', () => {
  afterEach(() => {
    resetMonetizationConfig();
  });

  it('dynamically updates VIP/PRO prices, bonus credits, and catalog labels', () => {
    applyMonetizationConfig({
      packages: {
        studentVip: { price: 199000, originalPrice: 399000, months: 6, days: 180, bonusCredits: 1200 },
        teacherVip: { price: 699000, originalPrice: 1490000, months: 12, days: 365, bonusCredits: 2500 },
      },
    });

    expect(getStudentVipPrice()).toBe(199000);
    expect(getTeacherVipPrice()).toBe(699000);
    expect(getTeacherVipPriceText()).toBe('699.000đ');
    expect(SUBSCRIPTION_CATALOG['hs-12m'].amount).toBe(199000);
    expect(SUBSCRIPTION_CATALOG['hs-12m'].days).toBe(180);
    expect(SUBSCRIPTION_CATALOG['hs-12m'].bonusCredits).toBe(1200);
    expect(SUBSCRIPTION_CATALOG['gv-12m'].amount).toBe(699000);
    expect(SUBSCRIPTION_CATALOG['gv-12m'].bonusCredits).toBe(2500);
  });

  it('toggles individual VIP feature gates and dynamically adjusts Free limits', () => {
    const freeStudent = resolveEntitlements({ user: { uid: 'stu-1', role: 'student' }, pro: { isPro: false } });
    expect(canUseStudentFeature(freeStudent, 'student_doc_studio')).toBe(false);
    expect(canUseStudentFeature(freeStudent, 'student_roadmap')).toBe(true);

    // Admin unlocks Doc Studio for Free & locks Roadmap behind VIP, and raises Teacher Word/OMR limits
    applyMonetizationConfig({
      featureGates: {
        student_doc_studio: false,
        student_roadmap: true,
        teacher_omr: false,
      },
      limits: {
        maxClasses: 10,
        maxWordImports: 50,
        studentFreeMaxHearts: 15,
      },
    });

    expect(isFeatureVipRequired('student_doc_studio')).toBe(false);
    expect(isFeatureVipRequired('student_roadmap')).toBe(true);
    expect(canUseStudentFeature(freeStudent, 'student_doc_studio')).toBe(true);
    expect(canUseStudentFeature(freeStudent, 'student_roadmap')).toBe(false);

    expect(FREE_TEACHER_LIMITS.maxClasses).toBe(10);
    expect(FREE_TEACHER_LIMITS.maxWordImports).toBe(50);
    expect(FREE_STUDENT_LIMITS.maxHearts).toBe(15);

    // teacher_omr unlocked -> remaining becomes Infinity even for non-VIP teacher
    expect(getOmrTrialRemaining('t-free', false, 999)).toBe(Infinity);
    expect(getWordImportTrialRemaining('t-free', false, 10)).toBe(40);

    const quota = getTeacherQuotaStatus({ classesCount: 5, omrUsed: 500, wordImportUsed: 10, isTeacherVip: false });
    expect(quota.canCreateClass).toBe(true);
    expect(quota.remainingClasses).toBe(5);
    expect(quota.canUseOmr).toBe(true);
    expect(quota.remainingOmr).toBe(Infinity);
  });

  it('supports globalFreePass (unlocks all VIP) and freeCreditMode (0 credit spend)', async () => {
    applyMonetizationConfig({
      globalFreePass: true,
      freeCreditMode: true,
    });

    const freeTeacher = resolveEntitlements({
      user: { uid: 't-free-pass', role: 'teacher' },
      pro: { isPro: false },
      userRole: 'teacher',
    });
    expect(freeTeacher.isTeacherVip).toBe(true);
    expect(freeTeacher.hasVipAccess).toBe(true);
    expect(freeTeacher.virtualExamPlan).toBe('VIP');

    const spend = await spendCredit('u-test', 0, 500, { reason: 'Test free credit mode' });
    expect(spend.ok).toBe(true);
    expect(spend.cost).toBe(0);
    expect(spend.freeMode).toBe(true);
  });

  it('updates Credit tariffs, Bank VietQR details, and top-up packages live', () => {
    applyMonetizationConfig({
      creditTariff: { CHAT_FAST: 50, EXAM_GEN_SMALL: 500 },
      bank: {
        bankId: '970436',
        bankName: 'VIETCOMBANK',
        accountNo: '0123456789',
        accountName: 'elec science ai',
        minCreditTopupVnd: 20000,
      },
      creditPackages: [
        { amount: 20000, credits: 20000, bonus: 5000, name: 'FLASH 20K', badge: '+25%' },
      ],
    });

    expect(CREDIT_TARIFF.CHAT_FAST).toBe(50);
    expect(CREDIT_TARIFF.EXAM_GEN_SMALL).toBe(500);
    expect(BANK_INFO.bankId).toBe('970436');
    expect(BANK_INFO.bankName).toBe('VIETCOMBANK');
    expect(BANK_INFO.accountNo).toBe('0123456789');
    expect(BANK_INFO.accountName).toBe('ELEC SCIENCE AI');
    expect(resolveCreditOrderAmount(10000).ok).toBe(false);
    const okOrder = resolveCreditOrderAmount(20000);
    expect(okOrder.ok).toBe(true);
    expect(okOrder.total).toBe(25000);
    expect(CREDIT_PACKAGES[0].name).toBe('FLASH 20K');
  });

  it('safely clamps invalid/negative inputs during normalization', () => {
    const clean = normalizeMonetizationConfig({
      packages: { studentVip: { price: -500, months: 0 } },
      limits: { maxClasses: -10, studentFreeMaxHearts: -1 },
      creditTariff: { CHAT_FAST: -999 },
    });
    expect(clean.packages.studentVip.price).toBe(0);
    expect(clean.packages.studentVip.months).toBe(1);
    expect(clean.limits.maxClasses).toBe(0);
    expect(clean.limits.studentFreeMaxHearts).toBe(1);
    expect(clean.creditTariff.CHAT_FAST).toBe(0);
    expect(DEFAULT_MONETIZATION_CONFIG.packages.teacherVip.price).toBe(999000);
  });
});
