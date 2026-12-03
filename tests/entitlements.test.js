import { describe, it, expect, beforeEach } from 'vitest';
import {
  TEACHER_VIP_ANNUAL_PRICE,
  STUDENT_VIP_ANNUAL_PRICE,
  TEACHER_VIP_MONTHLY_PRICE,
  STUDENT_VIP_MONTHLY_PRICE,
  FREE_TEACHER_LIMITS,
  SUBSCRIPTION_CATALOG,
  getPackagesForRole,
  findPackageById,
  isPackageAllowedForRole,
  resolveEntitlements,
  getTeacherQuotaStatus,
  canUseStudentFeature,
  getOmrTrialUsed,
  incrementOmrTrialUsed,
  getOmrTrialRemaining,
  resetOmrTrialCounterForTest,
  getWordImportTrialUsed,
  incrementWordImportTrialUsed,
  getWordImportTrialRemaining,
  resetWordImportTrialCounterForTest,
  getManualEntryTrialUsed,
  incrementManualEntryTrialUsed,
  getManualEntryTrialRemaining,
  resetManualEntryTrialCounterForTest,
  getAiExamTrialUsed,
  incrementAiExamTrialUsed,
  getAiExamTrialRemaining,
  resetAiExamTrialCounterForTest,
  getAiBankToolTrialUsed,
  incrementAiBankToolTrialUsed,
  getAiBankToolTrialRemaining,
  resetAiBankToolTrialCounterForTest,
  getShufflePreviewTrialUsed,
  incrementShufflePreviewTrialUsed,
  getShufflePreviewTrialRemaining,
  resetShufflePreviewTrialCounterForTest,
  buildIdentCode,
} from '../src/lib/entitlements.js';
import { canAccessVirtualExam, redeemActivationCode, getSubscriptionAndQuota } from '../src/data/virtualExamsBank.js';
import { getTier as getQuotaTier, canSend as canSendQuota, consumeQuota, resetQuota } from '../src/lib/quota.js';

describe('Student vs Teacher Free/VIP Entitlements & Pricing', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
  });

  it('sets Teacher VIP to 999.000đ/year, Student VIP to 299.000đ/year, and separates roles strictly', () => {
    expect(TEACHER_VIP_ANNUAL_PRICE).toBe(999000);
    expect(STUDENT_VIP_ANNUAL_PRICE).toBe(299000);
    expect(TEACHER_VIP_MONTHLY_PRICE).toBe(999000);
    expect(STUDENT_VIP_MONTHLY_PRICE).toBe(299000);
    expect(SUBSCRIPTION_CATALOG['gv-12m'].amount).toBe(999000);
    expect(SUBSCRIPTION_CATALOG['gv-12m'].months).toBe(12);
    expect(SUBSCRIPTION_CATALOG['hs-12m'].amount).toBe(299000);
    expect(SUBSCRIPTION_CATALOG['hs-12m'].months).toBe(12);
    expect(findPackageById('gv-khoi-dau')?.amount).toBe(999000);
    expect(findPackageById('gv-1m')?.amount).toBe(999000);
    expect(findPackageById('hs-hoc-ba')?.amount).toBe(299000);
    expect(findPackageById('hs-1m')?.amount).toBe(299000);

    const teacherPkgs = getPackagesForRole('teacher');
    const studentPkgs = getPackagesForRole('student');
    expect(teacherPkgs.length).toBeGreaterThanOrEqual(1);
    expect(studentPkgs.length).toBeGreaterThanOrEqual(1);
    expect(teacherPkgs.every((p) => p.role === 'teacher')).toBe(true);
    expect(studentPkgs.every((p) => p.role === 'student')).toBe(true);

    // Cross-role purchase guard
    expect(isPackageAllowedForRole('teacher', SUBSCRIPTION_CATALOG['hs-12m'])).toBe(false);
    expect(isPackageAllowedForRole('student', SUBSCRIPTION_CATALOG['gv-12m'])).toBe(false);
    expect(isPackageAllowedForRole('teacher', SUBSCRIPTION_CATALOG['gv-12m'])).toBe(true);
    expect(isPackageAllowedForRole('student', SUBSCRIPTION_CATALOG['hs-12m'])).toBe(true);
  });

  it('keeps Teacher FREE strictly gated and fixes Free teacher getting PRO in VirtualExamRoom', () => {
    const teacherUser = { uid: 't-free-1', role: 'teacher', email: 'gv@school.edu.vn' };
    const ent = resolveEntitlements({
      user: teacherUser,
      pro: { isPro: false },
      userRole: 'teacher',
      subQuota: { planName: 'FREE' },
    });

    expect(ent.isTeacherAccount).toBe(true);
    expect(ent.isTeacherVip).toBe(false);
    expect(ent.hasVipAccess).toBe(false);
    expect(ent.virtualExamPlan).toBe('FREE');
    expect(ent.maxHearts).toBe(5);
    expect(ent.teacherLimits).toEqual({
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
    });

    expect(canAccessVirtualExam(ent.virtualExamPlan, 'FREE')).toBe(true);
    expect(canAccessVirtualExam(ent.virtualExamPlan, 'PRO')).toBe(false);
    expect(canAccessVirtualExam(ent.virtualExamPlan, 'VIP')).toBe(false);
  });

  it('prevents Student VIP from unlocking Teacher VIP, while unlocking Teacher VIP properly', () => {
    const teacherWithStudentVip = resolveEntitlements({
      user: { uid: 't-1', role: 'teacher' },
      pro: { isPro: true, isTeacherPro: false, isStudentVip: true },
      userRole: 'teacher',
    });
    expect(teacherWithStudentVip.isTeacherVip).toBe(false);

    const paidTeacherVip = resolveEntitlements({
      user: { uid: 't-2', role: 'teacher' },
      pro: { isPro: true, isTeacherPro: true, isStudentVip: false },
      userRole: 'teacher',
    });
    expect(paidTeacherVip.isTeacherVip).toBe(true);
    expect(paidTeacherVip.hasVipAccess).toBe(true);
    expect(paidTeacherVip.virtualExamPlan).toBe('VIP');
    expect(paidTeacherVip.teacherLimits).toBeNull();
    expect(canAccessVirtualExam(paidTeacherVip.virtualExamPlan, 'PRO')).toBe(true);
    expect(canAccessVirtualExam(paidTeacherVip.virtualExamPlan, 'VIP')).toBe(true);
  });

  it('handles Student FREE vs Student VIP while preserving excluded free modules (Roadmap, Aspiration, WrongNotebook)', () => {
    const freeStudent = resolveEntitlements({
      user: { uid: 's-free-1', role: 'student' },
      pro: { isPro: false },
      tier: { key: 'free' },
      userRole: 'student',
    });
    expect(freeStudent.isStudentVip).toBe(false);
    expect(freeStudent.isTeacherVip).toBe(false);
    expect(freeStudent.virtualExamPlan).toBe('FREE');
    expect(canUseStudentFeature(freeStudent, 'roadmap')).toBe(true);
    expect(canUseStudentFeature(freeStudent, 'aspiration')).toBe(true);
    expect(canUseStudentFeature(freeStudent, 'wrong-notebook')).toBe(true);
    expect(canUseStudentFeature(freeStudent, 'docStudio')).toBe(false);
    expect(canUseStudentFeature(freeStudent, 'voiceTutor')).toBe(false);
    expect(canUseStudentFeature(freeStudent, 'aiDiagnostic')).toBe(false);

    const vipStudent = resolveEntitlements({
      user: { uid: 's-vip-1', role: 'student' },
      pro: { isPro: true, isTeacherPro: false, isStudentVip: true },
      userRole: 'student',
    });
    expect(vipStudent.isStudentVip).toBe(true);
    expect(vipStudent.isTeacherVip).toBe(false);
    expect(vipStudent.hasVipAccess).toBe(true);
    expect(vipStudent.virtualExamPlan).toBe('VIP');
    expect(vipStudent.maxHearts).toBe(99);
    expect(canUseStudentFeature(vipStudent, 'docStudio')).toBe(true);
  });

  it('tracks Teacher Free quotas accurately (3 classes, 30 exams, 100 bank, 15 Word, 40 manual, 20 OMR, 3 AI/shuffle trials)', () => {
    expect(FREE_TEACHER_LIMITS.maxClasses).toBe(3);
    expect(FREE_TEACHER_LIMITS.maxStudentsPerClass).toBe(40);
    expect(FREE_TEACHER_LIMITS.maxExams).toBe(30);
    expect(FREE_TEACHER_LIMITS.maxOmrTrialSheets).toBe(20);
    expect(FREE_TEACHER_LIMITS.maxBankQuestions).toBe(100);
    expect(FREE_TEACHER_LIMITS.maxWordImports).toBe(15);
    expect(FREE_TEACHER_LIMITS.maxManualEntries).toBe(40);
    expect(FREE_TEACHER_LIMITS.maxAiExamTrials).toBe(3);
    expect(FREE_TEACHER_LIMITS.maxAiBankTools).toBe(3);
    expect(FREE_TEACHER_LIMITS.maxPreviewShuffles).toBe(3);

    const under = getTeacherQuotaStatus({
      classesCount: 2,
      examsCount: 2,
      bankCount: 19,
      omrUsed: 19,
      wordImportUsed: 14,
      manualEntryUsed: 39,
      aiExamUsed: 2,
      aiBankUsed: 2,
      shufflePreviewUsed: 2,
      isTeacherVip: false,
    });
    expect(under.canCreateClass).toBe(true);
    expect(under.canCreateExam).toBe(true);
    expect(under.canAddBankQuestion).toBe(true);
    expect(under.canUseOmr).toBe(true);
    expect(under.canImportWord).toBe(true);
    expect(under.canUseManualEntry).toBe(true);
    expect(under.canUseAiExam).toBe(true);
    expect(under.canUseAiBankTool).toBe(true);
    expect(under.canUseShufflePreview).toBe(true);
    expect(under.remainingWordImports).toBe(1);
    expect(under.remainingManualEntries).toBe(1);
    expect(under.remainingOmr).toBe(1);
    expect(under.remainingAiExamTrials).toBe(1);

    const atCap = getTeacherQuotaStatus({
      classesCount: 3,
      examsCount: 30,
      bankCount: 100,
      omrUsed: 20,
      wordImportUsed: 15,
      manualEntryUsed: 40,
      aiExamUsed: 3,
      aiBankUsed: 3,
      shufflePreviewUsed: 3,
      isTeacherVip: false,
    });
    expect(atCap.canCreateClass).toBe(false);
    expect(atCap.canCreateExam).toBe(false);
    expect(atCap.canAddBankQuestion).toBe(false);
    expect(atCap.canUseOmr).toBe(false);
    expect(atCap.canImportWord).toBe(false);
    expect(atCap.canUseManualEntry).toBe(false);
    expect(atCap.canUseAiExam).toBe(false);
    expect(atCap.canUseAiBankTool).toBe(false);
    expect(atCap.canUseShufflePreview).toBe(false);
    expect(atCap.remainingOmr).toBe(0);
    expect(atCap.remainingWordImports).toBe(0);
    expect(atCap.remainingManualEntries).toBe(0);
    expect(atCap.remainingAiExamTrials).toBe(0);

    const vip = getTeacherQuotaStatus({
      classesCount: 10,
      examsCount: 50,
      bankCount: 500,
      omrUsed: 200,
      wordImportUsed: 50,
      manualEntryUsed: 200,
      aiExamUsed: 20,
      aiBankUsed: 20,
      shufflePreviewUsed: 20,
      isTeacherVip: true,
    });
    expect(vip.canCreateClass).toBe(true);
    expect(vip.canCreateExam).toBe(true);
    expect(vip.canAddBankQuestion).toBe(true);
    expect(vip.canUseOmr).toBe(true);
    expect(vip.canImportWord).toBe(true);
    expect(vip.canUseManualEntry).toBe(true);
    expect(vip.canUseAiExam).toBe(true);
    expect(vip.remainingOmr).toBe(Infinity);
    expect(vip.remainingWordImports).toBe(Infinity);
    expect(vip.remainingManualEntries).toBe(Infinity);
    expect(vip.remainingAiExamTrials).toBe(Infinity);
  });

  it('tracks persistent OMR 20-sheet trial count cleanly across sessions and floor counts', () => {
    const uid = 'teacher-omr-test';
    resetOmrTrialCounterForTest(uid);
    expect(getOmrTrialRemaining(uid, false, 0)).toBe(20);
    expect(incrementOmrTrialUsed(uid, 5, 0)).toBe(5);
    expect(getOmrTrialRemaining(uid, false, 0)).toBe(15);
    // FloorTotal overrides smaller stored value if teacher cleared storage
    expect(getOmrTrialUsed(uid, 18)).toBe(18);
    expect(getOmrTrialRemaining(uid, false, 18)).toBe(2);
    incrementOmrTrialUsed(uid, 2, 18);
    expect(getOmrTrialRemaining(uid, false, 18)).toBe(0);
    // VIP is unlimited regardless of usage
    expect(getOmrTrialRemaining(uid, true, 50)).toBe(Infinity);
  });

  it('blocks client-side ELECVIP free bypass code while keeping stable SePay identCode generation', async () => {
    const uid = 'no-bypass-' + Date.now();
    // 4. Client bypass & SePay identCode
    const res = await redeemActivationCode(uid, 'ELECVIP');
    expect(res.ok).toBe(false);
    expect(getSubscriptionAndQuota(uid).planName).toBe('Free');

    expect(buildIdentCode('teacher@elec.vn')).toBe(buildIdentCode('teacher@elec.vn'));
    expect(buildIdentCode('teacher@elec.vn')).toMatch(/^ELECAI-[0-9A-F]{1,6}$/);
  });

  it('ignores expired or unverified local subQuota so Free accounts never keep stale VIP access', () => {
    const uid = 'expired-sub-' + Date.now();
    const expiredIso = new Date(Date.now() - 86400000).toISOString();
    const prevStorage = globalThis.localStorage;
    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(String(k), String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    };
    try {
      localStorage.setItem(`cs-user-subscription:${uid}`, JSON.stringify({
        uid,
        planName: 'VIP',
        hearts: 99,
        maxHearts: 99,
        expiry: expiredIso,
      }));

      const subQuota = getSubscriptionAndQuota(uid);
      expect(subQuota.planName).toBe('Free');
      expect(subQuota.maxHearts).toBe(5);
    } finally {
      globalThis.localStorage = prevStorage;
    }

    const freeStudent = resolveEntitlements({
      user: { uid, role: 'student' },
      pro: { isPro: false, serverChecked: true },
      tier: { key: 'free' },
      subQuota: { planName: 'VIP', expiry: expiredIso },
    });
    expect(freeStudent.isStudentVip).toBe(false);
    expect(freeStudent.hasVipAccess).toBe(false);
    expect(freeStudent.virtualExamPlan).toBe('FREE');

    const unverifiedSubWithServerFree = resolveEntitlements({
      user: { uid, role: 'student' },
      pro: { isPro: false, serverChecked: true },
      tier: { key: 'free' },
      subQuota: { planName: 'VIP' },
    });
    expect(unverifiedSubWithServerFree.isStudentVip).toBe(false);
    expect(unverifiedSubWithServerFree.hasVipAccess).toBe(false);
  });

  it('tracks persistent 15x Word import, 40x manual entry & 3x AI/shuffle trial quotas per teacher uid', () => {
    const uidA = 'teacher-trial-a';
    const uidB = 'teacher-trial-b';
    resetWordImportTrialCounterForTest(uidA);
    resetWordImportTrialCounterForTest(uidB);
    resetManualEntryTrialCounterForTest(uidA);
    resetManualEntryTrialCounterForTest(uidB);
    resetAiExamTrialCounterForTest(uidA);
    resetAiBankToolTrialCounterForTest(uidA);
    resetShufflePreviewTrialCounterForTest(uidA);

    expect(getWordImportTrialRemaining(uidA, false)).toBe(15);
    expect(getManualEntryTrialRemaining(uidA, false)).toBe(40);
    expect(getAiExamTrialRemaining(uidA, false)).toBe(3);
    expect(getAiBankToolTrialRemaining(uidA, false)).toBe(3);
    expect(getShufflePreviewTrialRemaining(uidA, false)).toBe(3);

    expect(incrementWordImportTrialUsed(uidA, 1)).toBe(1);
    expect(getWordImportTrialUsed(uidA)).toBe(1);
    expect(getWordImportTrialRemaining(uidA, false)).toBe(14);
    expect(getWordImportTrialRemaining(uidB, false)).toBe(15);

    incrementWordImportTrialUsed(uidA, 14);
    expect(getWordImportTrialRemaining(uidA, false)).toBe(0);
    expect(getWordImportTrialRemaining(uidA, true)).toBe(Infinity);

    expect(incrementManualEntryTrialUsed(uidA, 25)).toBe(25);
    expect(getManualEntryTrialRemaining(uidA, false)).toBe(15);
    expect(getManualEntryTrialRemaining(uidB, false)).toBe(40);

    incrementManualEntryTrialUsed(uidA, 15);
    expect(getManualEntryTrialUsed(uidA)).toBe(40);
    expect(getManualEntryTrialRemaining(uidA, false)).toBe(0);
    expect(getManualEntryTrialRemaining(uidA, true)).toBe(Infinity);

    expect(incrementAiExamTrialUsed(uidA, 2)).toBe(2);
    expect(getAiExamTrialRemaining(uidA, false)).toBe(1);
    incrementAiExamTrialUsed(uidA, 1);
    expect(getAiExamTrialRemaining(uidA, false)).toBe(0);
    expect(getAiExamTrialRemaining(uidA, true)).toBe(Infinity);

    expect(incrementAiBankToolTrialUsed(uidA, 3)).toBe(3);
    expect(getAiBankToolTrialRemaining(uidA, false)).toBe(0);
    expect(incrementShufflePreviewTrialUsed(uidA, 2)).toBe(2);
    expect(getShufflePreviewTrialRemaining(uidA, false)).toBe(1);
  });

  it('treats Teacher PRO tier as unlimited in AI Chat quota.js and resolves Teacher PRO from tier fallback', () => {
    resetQuota();
    expect(getQuotaTier('pro').key).toBe('pro');
    expect(getQuotaTier({ key: 'pro' }).quotaText).toBe(Infinity);
    expect(canSendQuota('teacher-pro-1', { key: 'pro' }, false)).toBe(true);
    expect(canSendQuota('teacher-pro-1', { key: 'pro' }, true)).toBe(true);
    const q = consumeQuota('teacher-pro-1', { key: 'pro' }, false);
    expect(q.textLeft).toBe(Infinity);

    const entFromTier = resolveEntitlements({
      user: { uid: 'teacher-pro-1', role: 'teacher' },
      pro: { isPro: false },
      tier: { key: 'pro' },
      userRole: 'teacher',
    });
    expect(entFromTier.isTeacherVip).toBe(true);
    expect(entFromTier.hasVipAccess).toBe(true);
    expect(entFromTier.virtualExamPlan).toBe('VIP');
  });
});
