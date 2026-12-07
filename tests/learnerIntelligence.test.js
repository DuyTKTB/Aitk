import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../src/lib/firebase.js', () => ({
  auth: { currentUser: { uid: 'u-intel-test' } },
  db: {},
}));
vi.mock('../src/lib/supabase.js', () => ({
  supabase: {
    from: () => ({
      upsert: vi.fn(async () => ({ error: null })),
    }),
  },
}));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  setDoc: vi.fn(async () => {}),
}));

import {
  getDynamicWeakTopicOptions,
  applyOnboardingProfileToEcosystem,
  buildLearnerProfile,
  buildGlobalAiLearnerContext,
  buildPersonalizedStarterPrompts,
} from '../src/lib/learnerIntelligence.js';
import {
  DEFAULT_ONBOARDING_CONFIG,
  MIN_ACTIVE_SURVEY_VERSION,
  applyOnboardingConfig,
  getOnboardingConfig,
  resetOnboardingConfigCache,
  shouldShowOnboardingSurvey,
} from '../src/lib/onboardingConfig.js';
import { loadProfile as loadAiMemoryProfile } from '../src/lib/aiMemory.js';
import { buildRequestPlan } from '../src/lib/ai.js';
import { buildAutoRoadmapData } from '../src/lib/autoRoadmapEngine.js';
import { readPlanState } from '../src/lib/studyPlanStore.js';
import { getWeeklyPlan } from '../src/lib/weeklyPlanService.js';
import { getUserAspirationsState } from '../src/lib/aspirationService.js';

describe('learnerIntelligence — Khảo sát thấu hiểu người học đồng bộ toàn web (AI + Lộ trình + Kế hoạch)', () => {
  beforeEach(() => {
    const store = new Map();
    globalThis.window = {
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    };
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    };
    resetOnboardingConfigCache();
  });

  it('sinh danh sách chuyên đề yếu động khớp đúng môn & khối lớp thật trong CURRICULUM_NODES', () => {
    const physTopics = getDynamicWeakTopicOptions({
      subjects: ['vat_ly'],
      grade: 'Lớp 12',
      examBlock: 'A01',
    });
    expect(physTopics.length).toBeGreaterThan(0);
    expect(physTopics.every((t) => t.subjectKey === 'ly')).toBe(true);
    expect(physTopics[0].grade).toBe(12);

    const bioTopics = getDynamicWeakTopicOptions({
      subjects: ['sinh_hoc'],
      grade: 'Lớp 12',
      examBlock: 'B08',
    });
    expect(bioTopics.length).toBeGreaterThan(0);
    expect(bioTopics.every((t) => t.subjectKey === 'sinh')).toBe(true);
  });

  it('applyOnboardingProfileToEcosystem đồng bộ liền mạch sang Hồ sơ, AI Memory, Nguyện vọng, Lộ trình, StudyPlan & Kế hoạch tuần', () => {
    const intel = applyOnboardingProfileToEcosystem('u-intel-test', {
      grade: 'Lớp 12',
      goal: 'thptqg',
      examType: 'THPTQG',
      examHorizon: 'thptqg',
      subjects: ['vat_ly', 'hoa_hoc', 'toan'],
      primarySubject: 'ly',
      examBlock: 'A00',
      currentLevel: 'trung_binh',
      currentScore10: 6.25,
      targetScore10: 8.75,
      targetScore30: 26.25,
      targetSchoolId: 'BKA',
      targetSchoolCode: 'BKA',
      targetSchoolName: 'Đại học Bách khoa Hà Nội',
      aiStyle: 'socratic',
      weakTopicIds: ['ly-c4-tutruong', 'c12-ester'],
      weakAreas: ['Từ trường & Cảm ứng điện từ', 'Ester – Lipid'],
      studyBlockers: ['sai_bay_ds', 'cham_tinh_toan'],
      dailyMinutes: 45,
      studyWindow: 'evening',
      learningMethod: 'mixed',
      customNote: 'Mình hay nhầm câu Đúng/Sai phần Từ trường và muốn rèn bấm Casio nhanh.',
      regenerateWeeklyPlan: true,
    });

    expect(intel.isCompleted).toBe(true);
    expect(intel.primarySubjectKey).toBe('ly');
    expect(intel.scoreGap10).toBe(2.5);
    expect(intel.priorityChapters[0].id).toBe('ly-c4-tutruong');

    // 1. aiMemory đã nhận đủ thông tin
    const mem = loadAiMemoryProfile('u-intel-test');
    expect(mem.grade).toBe('Lớp 12');
    expect(mem.aiStyle).toBe('socratic');
    expect(mem.targetScore10).toBe(8.75);
    expect(mem.notes).toContain('Từ trường');

    // 2. Aspiration Service đã ghim NV1 BKA
    const asp = getUserAspirationsState('u-intel-test');
    expect(asp.aspirations.length).toBeGreaterThanOrEqual(1);
    expect(asp.aspirations[0].schoolId).toBe('BKA');

    // 3. StudyPlanStore & Global Subject & AIChat defaults đã đồng bộ
    const planState = readPlanState('u-intel-test');
    expect(planState.settings.minutesPerDay).toBe(45);
    expect(planState.settings.examDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(localStorage.getItem('elec-current-subject')).toBe('ly');
    expect(localStorage.getItem('cs-roadmap-grade-v2')).toBe('12');
    expect(JSON.parse(localStorage.getItem('cs-ai-mode'))).toBe('steps');

    // 4. Kế hoạch tuần 7 ngày khớp đúng chuyên đề yếu & thời lượng
    const weekly = getWeeklyPlan('u-intel-test');
    expect(weekly.tasks).toHaveLength(7);
    expect(weekly.tasks[0].text).toContain('Từ trường');
    expect(weekly.tasks[1].text).toContain('Đúng/Sai');
  });

  it('mọi lệnh gọi AI (kể cả khi không truyền opts.uid) đều tự động nhận Hồ sơ Thấu hiểu Người học', () => {
    applyOnboardingProfileToEcosystem('u-intel-test', {
      grade: 'Lớp 12',
      goal: 'thptqg',
      subjects: ['hoa_hoc'],
      primarySubject: 'hoa',
      examBlock: 'D07',
      currentScore10: 5.5,
      targetScore10: 8.5,
      aiStyle: 'concise',
      weakTopicIds: ['c12-ester'],
      weakAreas: ['Ester – Lipid'],
      studyBlockers: ['sai_bay_ds', 'cham_tinh_toan'],
      dailyMinutes: 30,
      customNote: 'Cần mẹo giải nhanh este phenol',
    });

    const ctx = buildGlobalAiLearnerContext();
    expect(ctx).toContain('HỒ SƠ THẤU HIỂU NGƯỜI HỌC ELEC AI');
    expect(ctx).toContain('Ester – Lipid');
    expect(ctx).toContain('Đúng/Sai Phần II');
    expect(ctx).toContain('Casio');
    expect(ctx).toContain('este phenol');

    // buildRequestPlan không truyền opts.uid vẫn tự resolve từ auth.currentUser.uid
    const plan = buildRequestPlan(
      [{ role: 'user', parts: [{ text: 'Giải giúp mình bài este này' }] }],
      {}
    );
    expect(plan.systemPrompt).toContain('HỒ SƠ THẤU HIỂU NGƯỜI HỌC ELEC AI');
    expect(plan.systemPrompt).toContain('Ester – Lipid');

    // Starter prompts cá nhân hóa
    const intel = buildLearnerProfile('u-intel-test');
    const starters = buildPersonalizedStarterPrompts(intel);
    expect(starters).toHaveLength(4);
    expect(starters[0].title).toContain('Ester');
  });

  it('autoRoadmapEngine tự động dùng điểm mục tiêu khảo sát & đẩy chuyên đề yếu khảo sát lên ưu tiên số 1', () => {
    applyOnboardingProfileToEcosystem('u-intel-test', {
      grade: 'Lớp 12',
      goal: 'thptqg',
      subjects: ['hoa_hoc'],
      primarySubject: 'hoa',
      examBlock: 'D07',
      currentScore10: 6.0,
      targetScore10: 9.25,
      weakTopicIds: ['c12-polymer'],
      weakAreas: ['Polymer & Vật liệu Polymer'],
      dailyMinutes: 60,
    });

    const mockChapters = [
      { chapter: { id: 'c12-ester', name: 'Ester – Lipid', bank: true }, summary: null, mastery: { score: null } },
      { chapter: { id: 'c12-polymer', name: 'Polymer & Vật liệu Polymer', bank: true }, summary: null, mastery: { score: null } },
    ];

    const rm = buildAutoRoadmapData({
      uid: 'u-intel-test',
      subjectKey: 'hoa',
      overview: { hasEvidence: false },
      chapters: mockChapters,
    });

    expect(rm.targetChem10).toBe(9.25);
    expect(rm.predictedChem10).toBe(6.0);
    // Dù Ester trọng số cao hơn Polymer, Polymer được đánh dấu yếu trong khảo sát phải được đẩy lên ưu tiên #1!
    expect(rm.primaryAction.chapterId).toBe('c12-polymer');
    expect(rm.enrichedChapters.find((c) => c.chapter.id === 'c12-polymer').isSurveyWeak).toBe(true);
  });

  it('Admin chỉnh sửa cấu hình khảo sát (chỉ dẫn AI toàn cục, rào cản, chuyên đề mở rộng, version) đồng bộ tức thì vào toàn bộ AI & khảo sát', () => {
    applyOnboardingConfig({
      ...DEFAULT_ONBOARDING_CONFIG,
      surveyVersion: 5,
      globalAiDirective: 'Luôn nhắc học sinh kiểm tra đơn vị SI và định luật bảo toàn cuối bài.',
      studyBlockers: [
        {
          id: 'custom_blk',
          label: 'Hay nhầm công thức nhiệt lượng',
          hint: 'Nhắc rõ dấu Q thu và Q tỏa',
          aiDirective: 'Luôn phân biệt rõ Q thu và Q tỏa kèm đơn vị Jun/kg.K.',
          enabled: true,
        },
      ],
      customExtraTopics: [
        {
          id: 'custom-dgnl-hoa',
          name: 'Xử lý bảng số liệu thực nghiệm ĐGNL',
          subjectKey: 'hoa',
          grade: 12,
          questionsInExam: '3 câu ĐGNL',
          enabled: true,
        },
      ],
    });

    expect(getOnboardingConfig().surveyVersion).toBe(5);

    // Chuyên đề mở rộng của Admin xuất hiện ngay trong Bước 3
    const topics = getDynamicWeakTopicOptions({ subjects: ['hoa_hoc'], grade: 'Lớp 12' });
    expect(topics.some((t) => t.id === 'custom-dgnl-hoa')).toBe(true);

    // Hoàn thành khảo sát lưu đúng configVersion = 5 và tiêm chỉ dẫn Admin vào mọi AI
    applyOnboardingProfileToEcosystem('u-intel-test', {
      grade: 'Lớp 12',
      goal: 'dgnl',
      subjects: ['hoa_hoc'],
      primarySubject: 'hoa',
      studyBlockers: ['custom_blk'],
      dailyMinutes: 30,
    });

    const ctx = buildGlobalAiLearnerContext('u-intel-test');
    expect(ctx).toContain('Q thu và Q tỏa');
    expect(ctx).toContain('đơn vị SI và định luật bảo toàn');

    const plan = buildRequestPlan(
      [{ role: 'user', parts: [{ text: 'Tính nhiệt lượng cần đun nóng nước' }] }],
      { uid: 'u-intel-test' }
    );
    expect(plan.systemPrompt).toContain('Q thu và Q tỏa');
    expect(plan.systemPrompt).toContain('đơn vị SI và định luật bảo toàn');
  });

  it('shouldShowOnboardingSurvey kích hoạt khảo sát lại cho TOÀN BỘ học sinh cũ (đã làm v1/v2 hoặc từng bỏ qua) và học sinh mới', () => {
    expect(MIN_ACTIVE_SURVEY_VERSION).toBe(3);

    // 1. Học sinh mới hoàn toàn → MỞ
    expect(shouldShowOnboardingSurvey({ survey: {} })).toBe(true);

    // 2. Học sinh cũ đã làm bản khảo sát cũ (chưa có configVersion) → MỞ LẠI
    expect(shouldShowOnboardingSurvey({ survey: { completed: true, completedAt: 1700000000000 } })).toBe(true);

    // 3. Học sinh cũ đã làm bản v2 → MỞ LẠI cho v3
    expect(shouldShowOnboardingSurvey({ survey: { completed: true, configVersion: 2 } })).toBe(true);

    // 4. Học sinh cũ từng bấm "Để sau" ở bản cũ (skippedAt > 0, chưa có skippedConfigVersion) → MỞ LẠI cho v3
    expect(shouldShowOnboardingSurvey({ survey: { completed: false, skippedAt: 1700000000000 } })).toBe(true);

    // 5. Học sinh đã hoàn thành bản v3 → KHÔNG mở lặp lại
    expect(shouldShowOnboardingSurvey({ survey: { completed: true, configVersion: 3 } })).toBe(false);

    // 6. Học sinh bấm "Để sau" ở chính bản v3 → KHÔNG làm phiền lại
    expect(shouldShowOnboardingSurvey({ survey: { completed: false, skippedAt: Date.now(), skippedConfigVersion: 3 } })).toBe(false);

    // 7. Giáo viên / Admin → KHÔNG tự mở
    expect(shouldShowOnboardingSurvey({ survey: {} }, null, { isTeacher: true })).toBe(false);

    // 8. Khi Admin phát hành v4 → học sinh đã làm v3 cũng tự được mời cập nhật lại
    const v4Cfg = { ...DEFAULT_ONBOARDING_CONFIG, surveyVersion: 4 };
    expect(shouldShowOnboardingSurvey({ survey: { completed: true, configVersion: 3 } }, v4Cfg)).toBe(true);
  });
});
