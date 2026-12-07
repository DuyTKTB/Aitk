import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CURRICULUM_NODES, getCurriculumChapters } from '../src/data/curriculumDag.js';
import { findLessonsByChapter } from '../src/data/dedicatedLessonsData.js';
import { getInfographicsForTopic } from '../src/data/knowledgeManifest.js';
import {
  build50QuestionPack,
  lookupPractice50Question,
  lookupPractice50FullQuestion,
} from '../src/data/roadmapPractice50Engine.js';
import { SHORT_ANSWERS_BY_TOPIC } from '../src/data/roadmapPractice50ShortAnswers.js';
import { getChapterPedagogy } from '../src/lib/roadmapPedagogy.js';
import { buildAiContext, MASTERED_SCORE, MIN_ANSWERS } from '../src/lib/roadmapEngine.js';
import { readStore, saveStageCheckpoint, recordInlineAnswer, readDiagnosticHistory, saveDiagnosticHistoryEntry } from '../src/lib/roadmapStore.js';
import { loadQuestionsByIds, loadReviewQuestions } from '../src/lib/roadmapEvidence.js';
import {
  buildAutoRoadmapData,
  saveScheduleConfig,
  saveExternalSubjectScore,
  readExternalSubjectScores,
  computeAdmissionBlockBreakdown,
} from '../src/lib/autoRoadmapEngine.js';
import { buildStudyPlan, planToICal } from '../src/lib/studyPlan.js';
import { rateManyFsrs, previewFsrsIntervals, readCards } from '../src/lib/flashcardStore.js';
import { selectFreshPracticeQuestions } from '../src/components/roadmap/PracticeRunner.jsx';
import { buildStratifiedDiagnosticQuestions } from '../src/components/roadmap/DiagnosticTestModal.jsx';
import {
  recordWrongAnswers,
  getWrongQuestions,
  markWrongQuestionsMasteredByIds,
} from '../src/lib/wrongQuestionService.js';

const mem = new Map();
beforeEach(() => {
  mem.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
    clear: () => { mem.clear(); },
  });
  vi.stubGlobal('window', {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
});

describe('Roadmap Full Audit Regression Suite (50/50 chuyên đề KHTN)', () => {
  it('50/50 chuyên đề đủ 50 câu, 0 câu lặp đệm, 0 lỗi undefined Đúng/Sai, 0 từ lộ đáp án, 100% Trả lời ngắn đúng chương & SVG tồn tại', () => {
    expect(CURRICULUM_NODES.length).toBe(50);

    for (const node of CURRICULUM_NODES) {
      expect(SHORT_ANSWERS_BY_TOPIC[node.id]?.length, `Thiếu kho TLN riêng cho ${node.id}`).toBeGreaterThanOrEqual(8);

      const infos = getInfographicsForTopic(node.id);
      expect(infos.length, `Thiếu infographic cho ${node.id}`).toBeGreaterThan(0);
      for (const inf of infos) {
        if (inf.url?.startsWith('/')) {
          expect(fs.existsSync(path.join('public', inf.url)), `Thiếu file ảnh ${inf.url}`).toBe(true);
        }
      }

      const lessons = findLessonsByChapter(node.dedicatedChapterId || node.id);
      expect(lessons.length, `Thiếu bài học cho ${node.id}`).toBeGreaterThan(0);

      const pack = build50QuestionPack(node.id, lessons[0]);
      expect(pack.stats.total, `${node.id} phải có đúng 50 câu`).toBe(50);

      for (const q of pack.questions) {
        expect(String(q.q || '')).not.toMatch(/^\[Luyện phản xạ nhanh/);
        if (q.type === 'true_false') {
          const looked = lookupPractice50Question(q.id, node.id);
          expect(looked, `lookup TF thất bại cho ${q.id}`).not.toBeNull();
          expect(String(looked.correctAnswer)).not.toContain('undefined');
          for (const st of q.statements || []) {
            expect(st.text).not.toContain('áp dụng trực tiếp sai lầm');
            expect(st.text).not.toContain('luôn sai hoàn toàn');
          }
        }
      }

      const ped = getChapterPedagogy(node.id, node.name);
      expect(ped.concepts.length).toBeGreaterThan(0);
      expect(ped.algorithms.length).toBeGreaterThan(0);
      if (node.subject !== 'hoa') {
        expect(ped.algorithms.map((a) => a.instruction).join(' ')).not.toContain('bản chất hóa học');
      }
    }
  });

  it('câu Trả lời ngắn không trộn chéo lớp/chương (Động học 10 không gặp Phóng xạ 12; Nguyên tử 10 không gặp Halogen)', () => {
    const donghocPack = build50QuestionPack('ly-c1-donghoc', null);
    const donghocSas = donghocPack.questions.filter((q) => q.type === 'short_answer');
    expect(donghocSas.length).toBe(8);
    expect(donghocSas.some((q) => /phóng xạ|suất điện động|chu kì bán rã/i.test(q.q))).toBe(false);

    const atomPack = build50QuestionPack('c10-atom', null);
    const atomSas = atomPack.questions.filter((q) => q.type === 'short_answer');
    expect(atomSas.length).toBe(8);
    expect(atomSas.some((q) => /Van’t Hoff|Cl₂|HCl|Enthalpy/i.test(q.q))).toBe(false);
  });

  it('loadQuestionsByIds & loadReviewQuestions khôi phục đúng câu p50-* (MCQ, Đúng/Sai, Trả lời ngắn) và dl-*', async () => {
    const pack = build50QuestionPack('ly-c1-nhiet', null);
    const tfQ = pack.questions.find((q) => q.type === 'true_false');
    const saQ = pack.questions.find((q) => q.type === 'short_answer');

    const res = await loadQuestionsByIds([tfQ.id, saQ.id], { topicId: 'ly-c1-nhiet' });
    expect(res.questions.map((q) => q.id)).toEqual([tfQ.id, saQ.id]);

    const rev = await loadReviewQuestions('ly-c1-nhiet', { wrongIds: [tfQ.id, saQ.id], limit: 5 });
    expect(rev.questions[0].id).toBe(tfQ.id);
    expect(rev.questions[1].id).toBe(saQ.id);

    const dlHit = lookupPractice50FullQuestion('dl-sinh-c7c-sinhtruong-sinhsan-q-sinh11-stpt-1', 'sinh-c7c-sinhtruong-sinhsan');
    expect(dlHit).not.toBeNull();
    expect(dlHit.topicId).toBe('sinh-c7c-sinhtruong-sinhsan');
  });

  it('Sổ sai tách biệt tuyệt đối theo môn, tự gỡ câu đã làm đúng lại & cung cấp correctIndex thật cho AI', () => {
    const lyChapters = getCurriculumChapters('ly').map((n) => ({
      chapter: n,
      summary: n.id === 'ly-c1-nhiet' ? { answers: 4, correct: 2 } : null,
      mastery: n.id === 'ly-c1-nhiet' ? { score: 40, accuracy: 50 } : { score: null, accuracy: null },
      review: { isDue: false, overdueDays: 0 },
    }));

    const now = Date.now();
    const mixedEvents = [
      // Câu Hóa sai → KHÔNG được rò sang tab Vật lí
      { qid: 'bi-c12-ester-01', topicId: 'c12-ester', correct: false, at: now - 5000 },
      // Câu Lý sai rồi làm đúng lại 2 lần → phải được GỠ khỏi Sổ sai
      { qid: 'bi-ly-c1-nhiet-01', topicId: 'ly-c1-nhiet', correct: false, at: now - 4000 },
      { qid: 'bi-ly-c1-nhiet-01', topicId: 'ly-c1-nhiet', correct: true, at: now - 2000 },
      { qid: 'bi-ly-c1-nhiet-01', topicId: 'ly-c1-nhiet', correct: true, at: now - 1000 },
      // Câu Lý vẫn đang sai → phải HIỂN THỊ
      { qid: 'bi-ly-c1-nhiet-02', topicId: 'ly-c1-nhiet', correct: false, at: now - 500 },
    ];

    const rm = buildAutoRoadmapData({
      uid: 'u-sub-iso',
      subjectKey: 'ly',
      overview: { hasEvidence: true, avgMastery: 40, accuracy: 50 },
      chapters: lyChapters,
      events: mixedEvents,
      dueByTopic: { 'c12-ester': 5, 'ly-c1-nhiet': 1 },
      dueTotal: 6,
      now,
    });

    expect(rm.dueTotal).toBe(1);
    expect(rm.wrongQuestionsList.map((q) => q.qid)).toEqual(['bi-ly-c1-nhiet-02']);
    expect(rm.wrongQuestionsList[0].subjectKey).toBe('ly');
    expect(rm.wrongQuestionsList[0].correctAnswer).toBeTruthy();
  });

  it('paceStatus tính theo quỹ thời gian thật; milestones ưu tiên gốc DAG, đổi số buổi theo weeklyFreeHours và đồng bộ 2 chiều với StudyPlan', () => {
    const now = Date.parse('2026-10-01T00:00:00Z');
    // Còn ~38 tuần (~268 ngày), chênh nhỏ 1.1đ → ~0.03đ/tuần ⇒ phải là Đúng tiến độ (không ép Tăng tốc vô lí)
    saveScheduleConfig('u-pace', { weeklyFreeHours: 8, examDate: '2027-06-26' });
    expect(JSON.parse(localStorage.getItem('cs-study-plan-v1:u-pace')).settings.examDate).toBe('2027-06-26');

    const hoaChapters = getCurriculumChapters('hoa').map((n) => ({
      chapter: n,
      summary: { answers: 12, correct: 10 },
      mastery: { score: 83, accuracy: 83 },
      review: { isDue: false, overdueDays: 0 },
    }));
    const rmCalm = buildAutoRoadmapData({
      uid: 'u-pace',
      subjectKey: 'hoa',
      overview: { hasEvidence: true, avgMastery: 83, accuracy: 83 },
      chapters: hoaChapters,
      events: [],
      now,
    });
    expect(rmCalm.masteredChapters.length).toBe(22);
    expect(rmCalm.milestones[0].days.length).toBe(5); // 8h/tuần => 3 buổi học + 1 ôn sai + 1 cuối tuần
    expect(rmCalm.milestones[1].days.at(-1).actionType).toBe('diagnostic');

    // Gấp: chỉ còn 20 ngày nhưng thiếu 0.8đ ⇒ phải báo Cần tăng tốc
    saveScheduleConfig('u-urgent', { weeklyFreeHours: 2.5, examDate: '2026-10-21' });
    const rmUrgent = buildAutoRoadmapData({
      uid: 'u-urgent',
      subjectKey: 'hoa',
      overview: { hasEvidence: true, avgMastery: 74, accuracy: 74 },
      chapters: getCurriculumChapters('hoa').map((n) => ({
        chapter: n,
        summary: { answers: 10, correct: 7 },
        mastery: { score: 74, accuracy: 70 },
        review: { isDue: false, overdueDays: 0 },
      })),
      events: [],
      now,
    });
    expect(rmUrgent.paceStatus).toBe('Cần tăng tốc');
    expect(rmUrgent.milestones[0].days.length).toBe(3); // 2.5h/tuần => 1 buổi học + 1 ôn sai + 1 cuối tuần
  });

  it('saveStageCheckpoint không bơm 6/6 ảo; recordInlineAnswer gộp phiên gọn; wrongQuestionService nhận đúng môn Lý/Sinh & tự đồng bộ mastered', () => {
    saveStageCheckpoint('u-cp', {
      stageId: 'ly-s1',
      subjectKey: 'ly',
      scorePct: 92,
      passed: true,
      chapterIds: ['ly-c1-donghoc', 'ly-c2-dongluchoc'],
    });
    expect(readStore('u-cp').sessions).toHaveLength(0);

    recordInlineAnswer('u-cp', { topicId: 'ly-c1-donghoc', qid: 'q1', ok: true });
    recordInlineAnswer('u-cp', { topicId: 'ly-c1-donghoc', qid: 'q2', ok: false });
    const sessions = readStore('u-cp').sessions;
    expect(sessions).toHaveLength(1);
    expect(sessions[0].total).toBe(2);
    expect(sessions[0].correct).toBe(1);

    recordWrongAnswers('u-cp', [{
      question: { id: 'p50-ly-c1-nhiet-sa-1', type: 'short_answer', q: 'Tính Δt?', answer: '5', unit: '°C', topicId: 'ly-c1-nhiet' },
      userPicked: '10',
      isCorrect: false,
      topicId: 'ly-c1-nhiet',
    }]);
    const list = getWrongQuestions('u-cp');
    expect(list).toHaveLength(1);
    expect(list[0].subject).toBe('ly');
    expect(list[0].question.exam.subject.name).toBe('Vật lí');
    expect(list[0].correctAnswerText).toBe('5 °C');

    markWrongQuestionsMasteredByIds('u-cp', ['p50-ly-c1-nhiet-sa-1']);
    expect(getWrongQuestions('u-cp')[0].mastered).toBe(true);
  });

  it('buildAiContext dùng đúng tên môn Vật lí / Sinh học không dính nhãn Hoá học', () => {
    const ctx = buildAiContext({
      levelKey: 'Lớp 12',
      level: { goal: 'Chinh phục 9+', subjectName: 'Vật lí' },
      chapterViews: [],
      overview: { chaptersMastered: 0, chaptersTotal: 14, answered: 0, accuracy: null, reviewDue: 0 },
    });
    expect(ctx).toContain('chương trình Vật lí');
    expect(ctx).not.toContain('Hoá học');
    expect(MASTERED_SCORE).toBe(80);
    expect(MIN_ANSWERS).toBe(5);
  });

  it('Round 2: selectFreshPracticeQuestions ưu tiên câu CHƯA LÀM trước thay vì lặp lại 10 câu đầu', () => {
    const pack = build50QuestionPack('c12-ester', null);
    const firstBatch = selectFreshPracticeQuestions(pack.questions, {}, 10, 'all');
    expect(firstBatch).toHaveLength(10);
    const priorStats = Object.fromEntries(
      firstBatch.map((q) => [q.id, { seen: 1, right: 1, wrong: 0, lastOk: true, lastAt: 1000 }]),
    );
    const secondBatch = selectFreshPracticeQuestions(pack.questions, priorStats, 10, 'all');
    expect(secondBatch).toHaveLength(10);
    const overlap = secondBatch.filter((q) => priorStats[q.id]);
    expect(overlap).toHaveLength(0);
  });

  it('Round 2: flashcardStore FSRS v4.5 (rateManyFsrs + previewFsrsIntervals) tính đúng 4 mức & chu kỳ tăng dần', () => {
    const now = Date.parse('2026-10-10T00:00:00Z');
    const previews = previewFsrsIntervals(null, now);
    expect(Object.keys(previews)).toEqual(['1', '2', '3', '4']);
    expect(previews[4]).toBeGreaterThanOrEqual(previews[3]);
    expect(previews[3]).toBeGreaterThanOrEqual(previews[1]);

    rateManyFsrs('u-fsrs', [{ qid: 'p50-c12-ester-tf-1', topicId: 'c12-ester', rating: 3 }], now);
    const store = readCards('u-fsrs');
    const card = store.cards['p50-c12-ester-tf-1'];
    expect(card).toBeTruthy();
    expect(card.stability).toBeGreaterThan(0);
    expect(card.difficulty).toBeGreaterThan(0);
    expect(card.dueAt).toBeGreaterThan(now);
  });

  it('Round 2: studyPlan tôn trọng DAG prerequisite & planToICal xuất đúng RFC 5545 DTEND = DTSTART + 1 ngày', () => {
    const now = Date.parse('2026-10-01T00:00:00Z');
    // c12-ester có prereq là c11-carbonyl; cả hai chưa vững → c11-carbonyl phải xếp trước c12-ester
    const chapters = [
      {
        chapter: { id: 'c12-ester', name: 'Ester – Lipid', bank: true },
        summary: null,
        mastery: { score: null, state: 'new' },
      },
      {
        chapter: { id: 'c11-carbonyl', name: 'Hợp chất Carbonyl – Carboxylic acid', bank: true },
        summary: null,
        mastery: { score: null, state: 'new' },
      },
    ];
    const plan = buildStudyPlan({
      chapters,
      dueByTopic: {},
      settings: { examDate: '2026-10-15', minutesPerDay: 45, maxTasksPerDay: 2, restDays: [] },
      now,
    });
    expect(plan.ok).toBe(true);
    expect(plan.days[0].tasks[0].chapterId).toBe('c11-carbonyl');

    const ics = planToICal(plan);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261001');
    expect(ics).toContain('DTEND;VALUE=DATE:20261002');
  });

  it('Round 2: computeAdmissionBlockBreakdown mô phỏng tổng 3 môn (A00 / B00) kết hợp KHTN thật + Toán/Anh tự nhập', () => {
    saveExternalSubjectScore('u-sim', 'toan', 8.75);
    expect(readExternalSubjectScores('u-sim').toan).toBe(8.75);

    const now = Date.now();
    const events = [
      ...Array.from({ length: 10 }, (_, i) => ({ qid: `q-hoa-${i}`, topicId: 'c12-ester', correct: true, at: now - 1000 })),
      ...Array.from({ length: 10 }, (_, i) => ({ qid: `q-ly-${i}`, topicId: 'ly-c1-nhiet', correct: i < 8, at: now - 1000 })),
    ];

    const a00 = computeAdmissionBlockBreakdown({
      uid: 'u-sim',
      blockCode: 'A00',
      allEvents: events,
      targetScore30: 26.5,
      now,
    });
    expect(a00.subjects.map((s) => s.code)).toEqual(['toan', 'ly', 'hoa']);
    expect(a00.subjects[0].score).toBe(8.75);
    expect(a00.subjects[0].isEstimate).toBe(false);
    expect(a00.subjects[1].hasEvidence).toBe(true);
    expect(a00.subjects[2].hasEvidence).toBe(true);
    expect(a00.total30).toBeCloseTo(a00.subjects[0].score + a00.subjects[1].score + a00.subjects[2].score, 2);
    expect(a00.gap30).toBeCloseTo(26.5 - a00.total30, 2);
  });

  it('Round 2: Diagnostic GDPT 2026 sinh đủ 3 định dạng (MCQ · Đúng/Sai · Trả lời ngắn) & lưu Diagnostic History', () => {
    const qs = buildStratifiedDiagnosticQuestions([], 25, { subjectKey: 'hoa', formatMode: 'gdpt2026' });
    expect(qs).toHaveLength(25);
    expect(qs.filter((q) => (q.type || 'mcq') === 'mcq').length).toBe(17);
    expect(qs.filter((q) => q.type === 'true_false').length).toBe(4);
    expect(qs.filter((q) => q.type === 'short_answer').length).toBe(4);

    // Chế độ mặc định vẫn giữ thuần MCQ 100% tương thích ngược
    const mcqOnly = buildStratifiedDiagnosticQuestions([], 15, { subjectKey: 'ly' });
    expect(mcqOnly).toHaveLength(15);
    expect(mcqOnly.every((q) => (q.type || 'mcq') === 'mcq')).toBe(true);

    saveDiagnosticHistoryEntry('u-diag', { subjectKey: 'hoa', formatMode: 'gdpt2026', total: 25, correct: 18, score10: 7.5, accuracyPct: 72 });
    saveDiagnosticHistoryEntry('u-diag', { subjectKey: 'hoa', formatMode: 'gdpt2026', total: 25, correct: 21, score10: 8.6, accuracyPct: 84 });
    const hist = readDiagnosticHistory('u-diag', 'hoa');
    expect(hist).toHaveLength(2);
    expect(hist[0].score10).toBe(8.6);
    expect(hist[1].score10).toBe(7.5);
  });
});
