/* ============================================================================
   DiagnosticTestModal.jsx — PHÒNG ĐÁNH GIÁ NĂNG LỰC THÍCH ỨNG (STUDIO PRO v4)
   ----------------------------------------------------------------------------
   Kiến trúc Khảo thí Chuyên sâu 3 Giai đoạn (Bluebook / Grade.vn / Azota Pro):
     • Giai đoạn 1 (BRIEFING & BẢNG ĐẶC TẢ MA TRẬN ĐỀ):
       - Bộ lọc Khối lớp (Tất cả 10-11-12 · Trọng tâm Lớp 12 · Lớp 11 · Lớp 10).
       - Chọn Quy mô đề (15 / 25 / 40 câu), Trọng tâm phân hóa (Chuẩn BGD / Gốc / 8.5+),
         Chế độ làm bài (Gia sư tức thì / Phòng thi thực chiến).
       - Bảng Ma trận Đặc tả 6 cột (Khối · Chuyên đề · NB · TH · VD · Tổng & Tỷ trọng %).
     • Giai đoạn 2 (TESTING — Phòng thi 2 cột + Công cụ Bluebook):
       - Bộ đếm thời gian suy nghĩ từng câu (giây/câu) + Tổng thời gian.
       - Công cụ "Gạch loại trừ phương án nhiễu" (Cross-out A/B/C/D kiểu SAT Bluebook).
       - Hồ sơ Sư phạm 3 tầng sau mỗi câu:
         (1) Lời giải chi tiết từng bước
         (2) Tóm tắt Lý thuyết cốt lõi SGK GDPT 2018 của chương đó
         (3) Cảnh báo các Bẫy kinh điển học sinh hay sai nhất + Nút Hỏi sâu Bé Elec AI.
     • Giai đoạn 3 (REPORT — Báo cáo Chẩn đoán & Phác đồ Cá nhân hóa 3 Chặng):
       - 4 KPI + Dự báo khoảng điểm thi THPTQG & Phân tích theo từng Khối lớp (10/11/12).
       - Phác đồ Ôn tập 3 Chặng (Khẩn cấp 48h · Tăng tốc tuần này · Duy trì 8.5+)
         kèm tóm tắt kiến thức gốc cần bù ngay cho từng chương yếu.
       - Rà soát từng câu kèm thời gian làm mỗi câu, phương án đã chọn & hỏi AI.
   ============================================================================ */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  builtinQuestions,
  chapterGuide,
  LEVEL_META,
  shuffleOptions,
} from '../../data/roadmapExercises.js';
import { chapterName } from '../../data/roadmap.js';
import {
  CURRICULUM_NODES,
  getChapterMeta,
  SUBJECT_META,
} from '../../data/curriculumDag.js';
import { findLessonsByChapter } from '../../data/dedicatedLessonsData.js';
import { build50QuestionPack } from '../../data/roadmapPractice50Engine.js';
import {
  saveSession,
  saveStageCheckpoint,
  readDiagnosticHistory,
  saveDiagnosticHistoryEntry,
} from '../../lib/roadmapStore.js';
import { recordWrongAnswers, markWrongQuestionsMasteredByIds } from '../../lib/wrongQuestionService.js';
import { askAI } from '../HomePlus.jsx';
import { IconClose, IconPin, IconBulb } from '../Icons.jsx';
import MathText from '../MathText.jsx';
import {
  DialogRoot,
  DialogPortal,
  DialogBackdrop,
  DialogPopup,
} from '../ui/AnimateDialog.jsx';
import '../../styles/diagnostic-studio-pro.css';

function normalizeDiagShortAns(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/,/g, '.');
}

function checkDiagShortAnswer(userRaw, q) {
  const uNorm = normalizeDiagShortAns(userRaw);
  if (!uNorm) return false;
  const accepted = Array.isArray(q?.accepted) && q.accepted.length ? q.accepted : [q?.answer];
  for (const acc of accepted) {
    const aNorm = normalizeDiagShortAns(acc);
    if (!aNorm) continue;
    if (uNorm === aNorm) return true;
    const uNum = Number(uNorm);
    const aNum = Number(aNorm);
    if (Number.isFinite(uNum) && Number.isFinite(aNum) && Math.abs(uNum - aNum) <= 0.025) {
      return true;
    }
  }
  return false;
}

function scoreDiagTrueFalseRubric(correctSubCount) {
  if (correctSubCount >= 4) return 1.0;
  if (correctSubCount === 3) return 0.5;
  if (correctSubCount === 2) return 0.25;
  if (correctSubCount === 1) return 0.1;
  return 0;
}

function isDiagPickedAnswered(q, val) {
  if (val === undefined || val === null) return false;
  const t = q?.type || 'mcq';
  if (t === 'mcq') return typeof val === 'number' && val >= 0;
  if (t === 'true_false') {
    const sts = q?.statements || [];
    return sts.length > 0 && sts.some((_, si) => typeof val?.[si] === 'boolean');
  }
  return String(val).trim().length > 0;
}

function gradeDiagnosticAnswer(q, val) {
  const t = q?.type || 'mcq';
  if (!isDiagPickedAnswered(q, val)) {
    return { answered: false, ok: false, points: 0, rightSubs: 0, totalSubs: q?.statements?.length || 0 };
  }
  if (t === 'mcq') {
    const ok = val === q.correct;
    return { answered: true, ok, points: ok ? 1 : 0, rightSubs: ok ? 1 : 0, totalSubs: 1 };
  }
  if (t === 'true_false') {
    const sts = q.statements || [];
    let rightSubs = 0;
    sts.forEach((s, si) => {
      if (typeof val?.[si] === 'boolean' && val[si] === Boolean(s.isTrue)) {
        rightSubs += 1;
      }
    });
    const points = scoreDiagTrueFalseRubric(rightSubs);
    const ok = sts.length > 0 && rightSubs === sts.length;
    return { answered: true, ok, points, rightSubs, totalSubs: sts.length };
  }
  const ok = checkDiagShortAnswer(val, q);
  return { answered: true, ok, points: ok ? 1 : 0, rightSubs: ok ? 1 : 0, totalSubs: 1 };
}

function cleanStem(text) {
  if (!text) return '';
  return String(text)
    .replace(
      /^\[(?:Trọng tâm SGK mới|Thông hiểu\s*[–-]\s*ĐGNL|Phân tích bản chất|Vận dụng\s*[–-]\s*Đề chuẩn THPTQG)\]\s*/i,
      ''
    )
    .trim();
}

/**
 * Rút bộ đề Đánh giá năng lực phân tầng xoay vòng (Stratified Round-Robin)
 * - Tuyệt đối chỉ lấy câu hỏi thuộc đúng môn học
 * - Hỗ trợ lọc theo khối lớp (gradeFilter: 'all' | 10 | 11 | 12)
 * - Hỗ trợ 2 chuẩn cấu trúc:
 *     • 'mcq'      (mặc định — giữ nguyên tương thích 100%): thuần trắc nghiệm 4 chọn 1
 *     • 'gdpt2026' (chuẩn Bộ GD&ĐT 2026): Phần I (MCQ) + Phần II (Đúng/Sai 4 ý) + Phần III (Trả lời ngắn)
 */
export function buildStratifiedDiagnosticQuestions(
  topicIds = [],
  desiredCount = 25,
  { subjectKey = 'hoa', focusMode = 'balanced', gradeFilter = 'all', formatMode = 'mcq' } = {}
) {
  const subjectNodes = CURRICULUM_NODES.filter((n) => n.subject === subjectKey);
  const subjectIdSet = new Set(subjectNodes.map((n) => n.id));

  let validTopics = (topicIds || []).filter((id) => subjectIdSet.has(id));
  if (validTopics.length === 0) {
    validTopics = subjectNodes.map((n) => n.id);
  }

  if (gradeFilter !== 'all') {
    const targetGrade = Number(gradeFilter);
    const gradeFiltered = validTopics.filter((tid) => {
      const meta = getChapterMeta(tid);
      return Number(meta?.grade) === targetGrade;
    });
    if (gradeFiltered.length > 0) {
      validTopics = gradeFiltered;
    }
  }

  const buckets = new Map();
  validTopics.forEach((tid) => {
    const meta = getChapterMeta(tid);
    const guide = chapterGuide(tid);
    const defaultTip = guide?.mistakes?.[0] || guide?.points?.[0] || '';
    const pool = [];
    const seenTexts = new Set();

    // 1. Nguồn chuẩn biên soạn trong roadmapExercises (đủ 50/50 chương)
    const builtinList = builtinQuestions(tid, { level: 'all' });
    builtinList.forEach((q) => {
      const stem = cleanStem(q.q);
      if (!stem || seenTexts.has(stem)) return;
      seenTexts.add(stem);
      pool.push({
        ...q,
        type: 'mcq',
        q: stem,
        topicId: tid,
        grade: meta?.grade || 12,
        tip: q.tip || defaultTip,
      });
    });

    // 2. Nguồn bài học chuyên sâu DEDICATED_LESSONS (trộn đáp án bằng shuffleOptions)
    const dedId = meta?.dedicatedChapterId || tid;
    const lessons = findLessonsByChapter(dedId);
    lessons.forEach((les) => {
      const rawQs = [...(les.sampleQuestions || []), ...(les.practiceQuestions || [])];
      rawQs.forEach((q, idx) => {
        if (!q || !Array.isArray(q.options) || q.options.length < 2) return;
        const stem = cleanStem(q.prompt || q.q || q.question);
        if (!stem || seenTexts.has(stem)) return;
        seenTexts.add(stem);
        const correctIdx = Number.isInteger(q.correct)
          ? Math.min(q.options.length - 1, Math.max(0, q.correct))
          : 0;
        const rawLv = String(q.level || '').toLowerCase();
        const level =
          rawLv.includes('vận dụng') || rawLv === 'vd'
            ? 'vd'
            : rawLv.includes('thông hiểu') || rawLv === 'th'
              ? 'th'
              : 'nb';
        const normalized = shuffleOptions({
          id: `dl-${tid}-${q.id || idx}`,
          type: 'mcq',
          topicId: tid,
          grade: meta?.grade || 12,
          level,
          q: stem,
          options: q.options.slice(0, 4),
          correct: correctIdx,
          explain: q.solution || q.explain || '',
          tip: q.fastTip || q.trapAlert || defaultTip,
          tag: q.targetExam || meta?.title || '',
        });
        pool.push(normalized);
      });
    });

    if (pool.length > 0) {
      buckets.set(tid, pool);
    }
  });

  const activeTopics = Array.from(buckets.keys());
  if (activeTopics.length === 0) return [];

  const levelCycle =
    focusMode === 'foundation'
      ? ['nb', 'nb', 'th']
      : focusMode === 'advanced'
        ? ['th', 'vd', 'vd']
        : ['nb', 'th', 'vd'];

  const isGdpt2026 = formatMode === 'gdpt2026';
  const tfTarget = isGdpt2026 ? (desiredCount >= 35 ? 6 : desiredCount >= 20 ? 4 : 2) : 0;
  const saTarget = isGdpt2026 ? (desiredCount >= 35 ? 6 : desiredCount >= 20 ? 4 : 2) : 0;
  const mcqTarget = isGdpt2026 ? Math.max(1, desiredCount - tfTarget - saTarget) : desiredCount;

  const pickedMcq = [];
  const usedIds = new Set();
  let pass = 0;

  while (pickedMcq.length < mcqTarget && pass < 28) {
    const targetLv = levelCycle[pass % levelCycle.length];
    let addedInPass = 0;

    for (let i = 0; i < activeTopics.length && pickedMcq.length < mcqTarget; i += 1) {
      const tid = activeTopics[i];
      const pool = buckets.get(tid) || [];
      const candidate =
        pool.find((q) => !usedIds.has(q.id) && q.level === targetLv) ||
        (pass >= 5 ? pool.find((q) => !usedIds.has(q.id)) : null);

      if (candidate) {
        usedIds.add(candidate.id);
        pickedMcq.push(candidate);
        addedInPass += 1;
      }
    }

    if (addedInPass === 0 && pass >= 6) break;
    pass += 1;
  }

  if (!isGdpt2026) return pickedMcq;

  /* Rút phân tầng Phần II (Đúng/Sai 4 ý) & Phần III (Trả lời ngắn) từ bộ 50 câu chuẩn của từng chương */
  const tfBuckets = new Map();
  const saBuckets = new Map();
  activeTopics.forEach((tid) => {
    const meta = getChapterMeta(tid);
    const pack = build50QuestionPack(tid);
    const normLv = (lv) => (lv === 'vdc' ? 'vd' : (lv === 'nb' || lv === 'th' || lv === 'vd' ? lv : 'th'));
    const tfs = (pack?.questions || [])
      .filter((q) => q.type === 'true_false' && Array.isArray(q.statements) && q.statements.length >= 4)
      .map((q) => ({
        ...q,
        type: 'true_false',
        topicId: tid,
        grade: meta?.grade || 12,
        level: normLv(q.level || q.difficulty),
      }));
    const sas = (pack?.questions || [])
      .filter((q) => q.type === 'short_answer' && q.answer !== undefined)
      .map((q) => ({
        ...q,
        type: 'short_answer',
        topicId: tid,
        grade: meta?.grade || 12,
        level: normLv(q.level || q.difficulty),
      }));
    if (tfs.length) tfBuckets.set(tid, tfs);
    if (sas.length) saBuckets.set(tid, sas);
  });

  const pickRoundRobin = (bMap, limit) => {
    const out = [];
    const keys = Array.from(bMap.keys());
    if (!keys.length || limit <= 0) return out;
    let round = 0;
    while (out.length < limit && round < 10) {
      let added = 0;
      for (let i = 0; i < keys.length && out.length < limit; i += 1) {
        const list = bMap.get(keys[i]) || [];
        const cand = list[round];
        if (cand && !usedIds.has(cand.id)) {
          usedIds.add(cand.id);
          out.push(cand);
          added += 1;
        }
      }
      if (added === 0) break;
      round += 1;
    }
    return out;
  };

  const pickedTf = pickRoundRobin(tfBuckets, tfTarget);
  const pickedSa = pickRoundRobin(saBuckets, saTarget);
  return [...pickedMcq, ...pickedTf, ...pickedSa];
}

const MASCOT_BY_SUBJ = {
  hoa: '/img/elec/elec-think.png',
  ly: '/img/elec/elec-fighting.png',
  sinh: '/img/elec/elec-happy.png',
};

const GRADE_FILTERS = [
  { key: 'all', label: 'Trọn bộ THPT (Lớp 10 · 11 · 12)', sub: 'Rải đều toàn bộ chương trình' },
  { key: '12', label: 'Trọng tâm Lớp 12 (Thi THPTQG)', sub: 'Chiếm 70–80% cấu trúc đề thi' },
  { key: '11', label: 'Chuyên đề Lớp 11 (Nền tảng)', sub: 'Phần câu hỏi phân hóa liên thông' },
  { key: '10', label: 'Chuyên đề Lớp 10 (Kiến thức gốc)', sub: 'Củng cố gốc bản chất KHTN' },
];

const SCALE_OPTIONS = [
  {
    count: 15,
    title: '15 câu · Khảo sát nhanh',
    durationText: '~12 phút',
    desc: 'Kiểm tra nhanh phản xạ các chuyên đề cốt lõi trước giờ học.',
  },
  {
    count: 25,
    title: '25 câu · Chuẩn Đánh giá ĐH',
    durationText: '~20 phút',
    desc: 'Độ phủ rộng khắp các chương, đo chính xác điểm dự đoán thang 10.',
  },
  {
    count: 40,
    title: '40 câu · Toàn diện THPT',
    durationText: '~35 phút',
    desc: 'Quét sâu toàn bộ lỗ hổng kiến thức và độ bền tâm lý phòng thi.',
  },
];

const FOCUS_OPTIONS = [
  {
    key: 'balanced',
    title: 'Ma trận Phân tầng chuẩn',
    ratioText: '40% NB · 35% TH · 25% VD',
    desc: 'Cân bằng 3 mức độ nhận thức theo đúng ma trận đề thi THPT Quốc gia.',
  },
  {
    key: 'foundation',
    title: 'Củng cố Nền tảng SGK',
    ratioText: '65% NB · 35% TH',
    desc: 'Tập trung rà soát khái niệm, công thức gốc và chống liệt / mất điểm câu dễ.',
  },
  {
    key: 'advanced',
    title: 'Thực chiến Mục tiêu 8.5+',
    ratioText: '35% TH · 65% VD',
    desc: 'Tăng cường câu hỏi vận dụng, bài toán thực nghiệm và bẫy lý thuyết sâu.',
  },
];

const MODE_OPTIONS = [
  {
    key: 'tutor',
    title: 'Chế độ Gia sư (Chấm & Mở hồ sơ lý thuyết ngay)',
    desc: 'Chọn đáp án xong chấm ngay, mở lời giải từng bước + Tóm tắt SGK chương đó + Bẫy cần tránh.',
  },
  {
    key: 'exam',
    title: 'Chế độ Phòng thi (Nộp bài mới chấm)',
    desc: 'Đổi phương án tự do, gạch loại trừ đáp án nhiễu, đánh dấu câu phân vân; chỉ chấm khi Nộp bài.',
  },
];

export default function DiagnosticTestModal({
  open,
  uid,
  levelKey = 'Trọn bộ THPT',
  subjectKey = 'hoa',
  chapters = [],
  checkpointStage = null,
  onClose,
  onCompleted,
}) {
  const isCheckpoint = Boolean(checkpointStage);
  const effSubject = checkpointStage?.subjectKey || subjectKey || 'hoa';
  const subMeta = SUBJECT_META[effSubject] || SUBJECT_META.hoa;

  const [phase, setPhase] = useState(isCheckpoint ? 'testing' : 'briefing');
  const [gradeFilter, setGradeFilter] = useState('all'); // 'all' | '10' | '11' | '12'
  const [formatMode, setFormatMode] = useState(isCheckpoint ? 'mcq' : 'gdpt2026'); // 'gdpt2026' | 'mcq'
  const [desiredCount, setDesiredCount] = useState(isCheckpoint ? 12 : 25);
  const [focusMode, setFocusMode] = useState('balanced');
  const [examMode, setExamMode] = useState('tutor'); // 'tutor' | 'exam'
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedMap, setPickedMap] = useState({});
  /* Với Đúng/Sai & Trả lời ngắn ở chế độ Gia sư: lưu tạm trước khi bấm Kiểm tra */
  const [tfDraft, setTfDraft] = useState({});
  const [saDraft, setSaDraft] = useState('');
  const [flaggedMap, setFlaggedMap] = useState({});
  const [showHintMap, setShowHintMap] = useState({});
  // Map lưu các phương án học sinh gạch loại trừ (Cross-out): { [`${stepIdx}-${optIdx}`]: true }
  const [eliminatedMap, setEliminatedMap] = useState({});
  // Map lưu số giây học sinh suy nghĩ trên từng câu: { [stepIdx]: seconds }
  const [timeSpentMap, setTimeSpentMap] = useState({});
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'wrong' | 'flagged'
  const [elapsedSec, setElapsedSec] = useState(0);
  const [quizSeed, setQuizSeed] = useState(0);
  const [copiedId, setCopiedId] = useState('');
  const [historyTick, setHistoryTick] = useState(0);
  const [prevAttempt, setPrevAttempt] = useState(null);
  const startedAtRef = useRef(Date.now());
  const stepIdxRef = useRef(0);
  stepIdxRef.current = stepIdx;

  const diagHistory = useMemo(
    () => (open ? readDiagnosticHistory(uid, effSubject) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, uid, effSubject, historyTick],
  );

  const topicIds = useMemo(() => {
    if (checkpointStage?.chapterIds?.length) return checkpointStage.chapterIds;
    return (chapters || []).map((c) => c.chapter?.id || c.id).filter(Boolean);
  }, [chapters, checkpointStage]);

  useEffect(() => {
    if (!open) return;
    setPhase(isCheckpoint ? 'testing' : 'briefing');
    setGradeFilter('all');
    setFormatMode(isCheckpoint ? 'mcq' : 'gdpt2026');
    setDesiredCount(isCheckpoint ? 12 : 25);
    setStepIdx(0);
    setPickedMap({});
    setTfDraft({});
    setSaDraft('');
    setFlaggedMap({});
    setShowHintMap({});
    setEliminatedMap({});
    setTimeSpentMap({});
    setReviewFilter('all');
    setElapsedSec(0);
    setPrevAttempt(null);
    setHistoryTick((t) => t + 1);
    startedAtRef.current = Date.now();
  }, [open, isCheckpoint, checkpointStage?.id, effSubject]);

  // Đồng hồ bấm giờ toàn đề + đo thời gian từng câu
  useEffect(() => {
    if (!open || phase !== 'testing') return undefined;
    const t = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      const curIdx = stepIdxRef.current;
      setTimeSpentMap((prev) => ({ ...prev, [curIdx]: (prev[curIdx] || 0) + 1 }));
    }, 1000);
    return () => clearInterval(t);
  }, [open, phase]);

  const questions = useMemo(() => {
    if (!open) return [];
    return buildStratifiedDiagnosticQuestions(topicIds, desiredCount, {
      subjectKey: effSubject,
      focusMode,
      gradeFilter,
      formatMode: isCheckpoint ? 'mcq' : formatMode,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, topicIds, desiredCount, effSubject, focusMode, gradeFilter, formatMode, isCheckpoint, quizSeed]);

  const totalQ = questions.length;
  const currentQ = questions[stepIdx] || null;
  const currentType = currentQ?.type || 'mcq';
  const currentPicked = pickedMap[stepIdx] !== undefined ? pickedMap[stepIdx] : null;
  const currentGrade = currentQ && currentPicked !== null ? gradeDiagnosticAnswer(currentQ, currentPicked) : null;
  const answeredCount = questions.reduce((acc, qItem, i) => acc + (isDiagPickedAnswered(qItem, pickedMap[i]) ? 1 : 0), 0);
  const flaggedCount = Object.keys(flaggedMap).filter((k) => flaggedMap[k]).length;
  const currentQuestionSec = timeSpentMap[stepIdx] || 0;

  /* Nạp lại draft khi đổi câu */
  useEffect(() => {
    const existing = pickedMap[stepIdx];
    if (currentType === 'true_false') {
      setTfDraft(existing && typeof existing === 'object' ? existing : {});
      setSaDraft('');
    } else if (currentType === 'short_answer') {
      setTfDraft({});
      setSaDraft(typeof existing === 'string' ? existing : '');
    } else {
      setTfDraft({});
      setSaDraft('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, currentType]);

  // Phân tích chi tiết Bảng Đặc tả Ma trận Đề (hiển thị từng chương × NB/TH/VD + 3 dạng bài)
  const blueprintSummary = useMemo(() => {
    const lvCounts = { nb: 0, th: 0, vd: 0 };
    const typeCounts = { mcq: 0, true_false: 0, short_answer: 0 };
    const gradeCounts = { 10: 0, 11: 0, 12: 0 };
    const chMap = new Map();
    questions.forEach((q) => {
      lvCounts[q.level] = (lvCounts[q.level] || 0) + 1;
      const qt = q.type || 'mcq';
      typeCounts[qt] = (typeCounts[qt] || 0) + 1;
      const tid = q.topicId;
      const meta = getChapterMeta(tid);
      const g = Number(meta?.grade || q.grade || 12);
      gradeCounts[g] = (gradeCounts[g] || 0) + 1;
      if (!chMap.has(tid)) {
        chMap.set(tid, {
          tid,
          title: chapterName(tid) || meta?.title || tid,
          grade: g,
          nb: 0,
          th: 0,
          vd: 0,
          count: 0,
        });
      }
      const row = chMap.get(tid);
      row[q.level] = (row[q.level] || 0) + 1;
      row.count += 1;
    });
    return {
      lvCounts,
      typeCounts,
      gradeCounts,
      chapters: Array.from(chMap.values()),
    };
  }, [questions]);

  const currentStreak = useMemo(() => {
    if (examMode === 'exam') return 0;
    let s = 0;
    for (let i = stepIdx; i >= 0; i -= 1) {
      if (pickedMap[i] === undefined) continue;
      if (questions[i] && gradeDiagnosticAnswer(questions[i], pickedMap[i]).ok) s += 1;
      else break;
    }
    return s;
  }, [pickedMap, questions, stepIdx, examMode]);

  const startTestingPhase = () => {
    setStepIdx(0);
    setPickedMap({});
    setTfDraft({});
    setSaDraft('');
    setFlaggedMap({});
    setShowHintMap({});
    setEliminatedMap({});
    setTimeSpentMap({});
    setElapsedSec(0);
    setPrevAttempt(null);
    startedAtRef.current = Date.now();
    setPhase('testing');
  };

  const regenerateAndReset = (
    nextCount = desiredCount,
    nextFocus = focusMode,
    nextGrade = gradeFilter,
    nextFormat = formatMode,
  ) => {
    setDesiredCount(nextCount);
    setFocusMode(nextFocus);
    setGradeFilter(nextGrade);
    setFormatMode(nextFormat);
    setStepIdx(0);
    setPickedMap({});
    setTfDraft({});
    setSaDraft('');
    setFlaggedMap({});
    setShowHintMap({});
    setEliminatedMap({});
    setTimeSpentMap({});
    setQuizSeed((s) => s + 1);
  };

  const handlePickOption = (optIdx) => {
    if (!currentQ || currentType !== 'mcq') return;
    if (examMode === 'tutor' && currentPicked !== null) return;
    setPickedMap((prev) => ({ ...prev, [stepIdx]: optIdx }));
  };

  const handlePickTfStatement = (si, val) => {
    if (!currentQ || currentType !== 'true_false') return;
    if (examMode === 'tutor' && currentPicked !== null) return;
    setTfDraft((prev) => {
      const next = { ...prev, [si]: val };
      if (examMode === 'exam') {
        setPickedMap((pm) => ({ ...pm, [stepIdx]: next }));
      }
      return next;
    });
  };

  const handleSubmitTutorTf = () => {
    if (!currentQ || currentType !== 'true_false' || currentPicked !== null) return;
    const sts = currentQ.statements || [];
    if (sts.some((_, si) => typeof tfDraft[si] !== 'boolean')) return;
    setPickedMap((prev) => ({ ...prev, [stepIdx]: { ...tfDraft } }));
  };

  const handleChangeShortAns = (val) => {
    if (!currentQ || currentType !== 'short_answer') return;
    if (examMode === 'tutor' && currentPicked !== null) return;
    setSaDraft(val);
    if (examMode === 'exam') {
      setPickedMap((pm) => {
        if (!String(val).trim()) {
          const copy = { ...pm };
          delete copy[stepIdx];
          return copy;
        }
        return { ...pm, [stepIdx]: val };
      });
    }
  };

  const handleSubmitTutorShortAns = () => {
    if (!currentQ || currentType !== 'short_answer' || currentPicked !== null) return;
    if (!saDraft.trim()) return;
    setPickedMap((prev) => ({ ...prev, [stepIdx]: saDraft.trim() }));
  };

  const toggleEliminateOption = (e, optIdx) => {
    e.stopPropagation();
    const key = `${stepIdx}-${optIdx}`;
    setEliminatedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleFlagCurrent = () => {
    setFlaggedMap((prev) => ({ ...prev, [stepIdx]: !prev[stepIdx] }));
  };

  const toggleHintCurrent = () => {
    setShowHintMap((prev) => ({ ...prev, [stepIdx]: !prev[stepIdx] }));
  };

  const computeScoresSnapshot = (finalMap) => {
    const list = questions.map((q, idx) => {
      const chosen = finalMap[idx];
      const g = gradeDiagnosticAnswer(q, chosen);
      return {
        q,
        idx,
        chosen: chosen ?? null,
        answered: g.answered,
        ok: g.ok,
        points: g.points,
        rightSubs: g.rightSubs,
        totalSubs: g.totalSubs,
        flagged: Boolean(flaggedMap[idx]),
        spentSec: timeSpentMap[idx] || 0,
      };
    });

    const p1Items = list.filter((a) => (a.q.type || 'mcq') === 'mcq');
    const p2Items = list.filter((a) => a.q.type === 'true_false');
    const p3Items = list.filter((a) => a.q.type === 'short_answer');
    const has3Parts = p2Items.length > 0 || p3Items.length > 0;

    let score10 = 0;
    let partScores = null;
    if (has3Parts) {
      const p1 = p1Items.length
        ? Math.round((p1Items.reduce((s, x) => s + x.points, 0) / p1Items.length) * 4.5 * 100) / 100
        : 0;
      const p2 = p2Items.length
        ? Math.round((p2Items.reduce((s, x) => s + x.points, 0) / p2Items.length) * 4.0 * 100) / 100
        : 0;
      const p3 = p3Items.length
        ? Math.round((p3Items.reduce((s, x) => s + x.points, 0) / p3Items.length) * 1.5 * 100) / 100
        : 0;
      const maxScale = (p1Items.length ? 4.5 : 0) + (p2Items.length ? 4.0 : 0) + (p3Items.length ? 1.5 : 0);
      const raw10 = maxScale > 0 ? ((p1 + p2 + p3) / maxScale) * 10 : 0;
      score10 = Math.round(raw10 * 20) / 20;
      partScores = { p1, p2, p3 };
    } else {
      const okCnt = list.filter((a) => a.ok).length;
      score10 = Math.round((okCnt / Math.max(1, list.length)) * 10 * 20) / 20;
    }

    return { list, score10, partScores, has3Parts };
  };

  const finishAssessment = (finalMap = pickedMap) => {
    const snap = computeScoresSnapshot(finalMap);
    const answerList = snap.list.filter((a) => a.answered);

    const byTopic = new Map();
    answerList.forEach((item) => {
      const tId = item.q.topicId;
      if (!byTopic.has(tId)) byTopic.set(tId, []);
      byTopic.get(tId).push(item);
    });

    const totalSec = Math.max(30, Math.round((Date.now() - startedAtRef.current) / 1000));
    const secPerTopic = Math.max(10, Math.round(totalSec / Math.max(1, byTopic.size)));
    const totalCorrect = snap.list.filter((a) => a.ok).length;
    const scorePct = Math.round((totalCorrect / Math.max(1, questions.length)) * 100);

    if (isCheckpoint && checkpointStage) {
      const passed = scorePct >= 85;
      saveStageCheckpoint(uid, {
        stageId: checkpointStage.id,
        subjectKey: effSubject,
        scorePct,
        passed,
        chapterIds: checkpointStage.chapterIds || topicIds,
      });
    } else {
      const priorList = readDiagnosticHistory(uid, effSubject);
      setPrevAttempt(priorList[0] || null);
      const weakChapterCount = Array.from(byTopic.values())
        .filter((arr) => (arr.filter((x) => x.ok).length / Math.max(1, arr.length)) < 0.5).length;
      saveDiagnosticHistoryEntry(uid, {
        subjectKey: effSubject,
        formatMode: snap.has3Parts ? 'gdpt2026' : 'mcq',
        total: questions.length,
        correct: totalCorrect,
        score10: snap.score10,
        accuracyPct: scorePct,
        durationSec: totalSec,
        partScores: snap.partScores,
        weakCount: weakChapterCount,
      });
      setHistoryTick((t) => t + 1);
    }

    /* Ghi nhận bằng chứng trả lời THẬT cho cả tài khoản đã đăng nhập lẫn khách (guest) */
    byTopic.forEach((list, tId) => {
      const correctCount = list.filter((x) => x.ok).length;
      saveSession(uid, {
        topicId: tId,
        total: list.length,
        correct: correctCount,
        durationMs: secPerTopic * 1000,
        source: isCheckpoint ? 'checkpoint' : 'diagnostic',
        answers: list.map((x) => ({ qid: x.q.id, ok: x.ok })),
      });
    });

    /* Đồng bộ câu sai/đúng từ bài Đánh giá năng lực & Checkpoint sang Sổ tay lỗi sai toàn app */
    try {
      const wrongItems = answerList
        .filter((a) => !a.ok && a.q)
        .map((a) => ({
          question: a.q,
          userPicked: a.chosen,
          isCorrect: false,
          examTitle: isCheckpoint
            ? `Checkpoint ${checkpointStage?.code || ''} · ${subMeta.name}`
            : `Đánh giá năng lực · ${subMeta.name}`,
          examId: a.q.topicId || effSubject,
          source: isCheckpoint ? `checkpoint:${checkpointStage?.id}` : `diagnostic:${effSubject}`,
          topicId: a.q.topicId,
          subject: effSubject,
          subjectName: subMeta.name,
        }));
      if (wrongItems.length > 0) recordWrongAnswers(uid, wrongItems);

      const rightIds = answerList.filter((a) => a.ok && a.q?.id).map((a) => a.q.id);
      if (rightIds.length > 0) markWrongQuestionsMasteredByIds(uid, rightIds);
    } catch { /* ignore */ }

    setPhase('report');
    onCompleted?.();
  };

  const handleNext = () => {
    if (stepIdx + 1 < totalQ) {
      setStepIdx(stepIdx + 1);
      return;
    }
    finishAssessment(pickedMap);
  };

  const jumpToFirstUnanswered = () => {
    const idx = questions.findIndex((qItem, i) => !isDiagPickedAnswered(qItem, pickedMap[i]));
    if (idx >= 0) setStepIdx(idx);
  };

  const handleAskAiAboutQuestion = (qObj, chosenVal) => {
    if (!qObj) return;
    const code = String(qObj.id || 'ELEC-Q').toUpperCase();
    const t = qObj.type || 'mcq';
    let detailPrompt = '';
    if (t === 'true_false') {
      const stText = (qObj.statements || [])
        .map((s, si) => `${s.letter || s.key || String.fromCharCode(97 + si)}) ${s.text} [Đáp án: ${s.isTrue ? 'Đúng' : 'Sai'}]`)
        .join('\n');
      detailPrompt = `Các phát biểu Đúng/Sai:\n${stText}\nHãy phân tích rõ vì sao từng ý a, b, c, d là Đúng hay Sai và chỉ ra bẫy thường gặp.`;
    } else if (t === 'short_answer') {
      detailPrompt = `Đáp án chuẩn: ${qObj.answer}${qObj.unit ? ` ${qObj.unit}` : ''}${chosenVal ? ` · Mình đã nhập: ${chosenVal}` : ''}.\nHãy hướng dẫn giải từng bước ngắn gọn và mẹo làm tròn số.`;
    } else {
      const optsText = (qObj.options || [])
        .map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`)
        .join(' | ');
      const userChoiceText =
        typeof chosenVal === 'number' && chosenVal >= 0 && qObj.options?.[chosenVal]
          ? `Mình đã chọn đáp án ${String.fromCharCode(65 + chosenVal)} (${qObj.options[chosenVal]}).`
          : 'Mình đang phân vân câu này.';
      detailPrompt = `Các phương án: ${optsText}.\n${userChoiceText} Hãy phân tích tại sao đáp án đúng là ${String.fromCharCode(65 + qObj.correct)} và tại sao các phương án còn lại là bẫy.`;
    }
    onClose?.();
    askAI(
      `Giải thích thật chi tiết bản chất câu hỏi [${code}] thuộc chuyên đề "${chapterName(qObj.topicId) || subMeta.name}":\n"${qObj.q}"\n${detailPrompt}`
    );
  };

  useEffect(() => {
    if (!open || phase !== 'testing') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
        return;
      }
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentQ) return;
      if (currentType === 'mcq') {
        const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
        const k = map[String(e.key).toLowerCase()];
        if (k !== undefined && k < (currentQ.options || []).length) {
          if (examMode === 'exam' || currentPicked === null) {
            e.preventDefault();
            handlePickOption(k);
            return;
          }
        }
      }
      if ((e.key === 'Enter' || e.key === 'ArrowRight') && (currentPicked !== null || examMode === 'exam')) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
        e.preventDefault();
        setStepIdx(stepIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const liveSnapshot = computeScoresSnapshot(pickedMap);
  const answersList = liveSnapshot.list;
  const correctTotal = answersList.filter((a) => a.ok).length;
  const scorePct = Math.round((correctTotal / Math.max(1, totalQ)) * 100);
  const estimatedScoreNum = liveSnapshot.score10;
  const estimatedScore10 = estimatedScoreNum.toFixed(2);
  const scoreDelta = prevAttempt && Number.isFinite(Number(prevAttempt.score10))
    ? Math.round((estimatedScoreNum - Number(prevAttempt.score10)) * 100) / 100
    : null;
  const predictedBandLow = Math.max(0, estimatedScoreNum - 0.5).toFixed(2);
  const predictedBandHigh = Math.min(10, estimatedScoreNum + 0.5).toFixed(2);
  const avgSecPerQ = Math.max(1, Math.round(elapsedSec / Math.max(1, answeredCount || totalQ)));

  const tierStats = ['nb', 'th', 'vd'].map((lv) => {
    const items = answersList.filter((a) => a.q.level === lv);
    const ok = items.filter((a) => a.ok).length;
    const pct = items.length ? Math.round((ok / items.length) * 100) : 0;
    const avgTime = items.length
      ? Math.round(items.reduce((s, a) => s + a.spentSec, 0) / items.length)
      : 0;
    let advice = 'Đạt yêu cầu, tiếp tục duy trì phản xạ.';
    if (pct < 50) {
      advice = lv === 'nb'
        ? 'Lỗ hổng lý thuyết nền: Cần đọc lại khái niệm, danh pháp IUPAC & công thức gốc SGK GDPT 2018.'
        : lv === 'th'
          ? 'Cần luyện thêm kỹ năng biến đổi công thức, bảo toàn và đọc bảng số liệu thí nghiệm.'
          : 'Tập trung làm chắc 100% nhóm Nhận biết – Thông hiểu trước khi giải câu Vận dụng cao.';
    } else if (pct >= 80) {
      advice = 'Nền tảng rất vững và tốc độ xử lý tốt ở nhóm câu hỏi này!';
    }
    return {
      lv,
      label: LEVEL_META[lv]?.label || lv,
      total: items.length,
      ok,
      pct,
      avgTime,
      advice,
    };
  });

  // Thống kê theo Khối lớp 10 / 11 / 12
  const gradeStats = [10, 11, 12]
    .map((g) => {
      const items = answersList.filter((a) => Number(getChapterMeta(a.q.topicId)?.grade || a.q.grade || 12) === g);
      const ok = items.filter((a) => a.ok).length;
      const pct = items.length ? Math.round((ok / items.length) * 100) : 0;
      return { grade: g, total: items.length, ok, pct };
    })
    .filter((g) => g.total > 0);

  const chapterBreakdown = (() => {
    const map = new Map();
    answersList.forEach((a) => {
      const tid = a.q.topicId;
      const meta = getChapterMeta(tid);
      const guide = chapterGuide(tid);
      if (!map.has(tid)) {
        map.set(tid, {
          tid,
          name: chapterName(tid) || meta?.title || tid,
          grade: meta?.grade || a.q.grade || 12,
          total: 0,
          ok: 0,
          nbOk: 0,
          nbTot: 0,
          thOk: 0,
          thTot: 0,
          vdOk: 0,
          vdTot: 0,
          points: guide?.points || [],
          mistakes: guide?.mistakes || [],
        });
      }
      const rec = map.get(tid);
      rec.total += 1;
      if (a.ok) rec.ok += 1;
      if (a.q.level === 'nb') { rec.nbTot += 1; if (a.ok) rec.nbOk += 1; }
      if (a.q.level === 'th') { rec.thTot += 1; if (a.ok) rec.thOk += 1; }
      if (a.q.level === 'vd') { rec.vdTot += 1; if (a.ok) rec.vdOk += 1; }
    });
    return Array.from(map.values())
      .map((r) => {
        const pct = Math.round((r.ok / Math.max(1, r.total)) * 100);
        const status =
          pct >= 75
            ? { label: 'Đã nắm vững (≥75%)', tone: 'good', stage: 3 }
            : pct >= 50
              ? { label: 'Cần luyện thêm TH–VD', tone: 'mid', stage: 2 }
              : { label: 'Lỗ hổng ưu tiên bù gấp', tone: 'weak', stage: 1 };
        return { ...r, pct, status };
      })
      .sort((a, b) => a.pct - b.pct);
  })();

  const masteredChaptersCount = chapterBreakdown.filter((c) => c.pct >= 75).length;
  const urgentChapters = chapterBreakdown.filter((c) => c.pct < 50);
  const midChapters = chapterBreakdown.filter((c) => c.pct >= 50 && c.pct < 75);

  const filteredReview =
    reviewFilter === 'wrong'
      ? answersList.filter((a) => !a.ok)
      : reviewFilter === 'flagged'
        ? answersList.filter((a) => a.flagged)
        : answersList;

  const currentCode = currentQ
    ? String(currentQ.id || `${effSubject}-${stepIdx + 1}`).toUpperCase()
    : '';
  const currentMeta = currentQ ? getChapterMeta(currentQ.topicId) : null;
  const currentGuide = currentQ ? chapterGuide(currentQ.topicId) : null;
  const currentHintText =
    currentQ?.tip ||
    currentGuide?.points?.[0] ||
    'Áp dụng định luật bảo toàn hoặc công thức cơ bản của chuyên đề này, chú ý đổi đơn vị chuẩn GDPT 2018.';

  return (
    <DialogRoot open={open} onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup
          from="top"
          size="xl"
          className="ns9-diag-animate-popup"
          aria-label={isCheckpoint ? `Checkpoint ${checkpointStage.title}` : `Đánh giá năng lực môn ${subMeta.name}`}
        >
          <div className={`dsp-modal tone-${effSubject}`}>
            {/* ============================================================
                HEADER STUDIO PRO — THANH TIẾN TRÌNH 3 BƯỚC RÕ RÀNG & LOGIC
               ============================================================ */}
            <header className="dsp-head">
              <div className="dsp-head-top">
                <div className="dsp-brand-row">
                  <img
                    src={MASCOT_BY_SUBJ[effSubject] || MASCOT_BY_SUBJ.hoa}
                    alt="Bé Elec Khảo Thí"
                    className="dsp-mascot"
                    width="48"
                    height="48"
                  />
                  <div>
                    <div className="dsp-eyebrow">
                      <span className="dsp-pill-subj">
                        {isCheckpoint
                          ? `CHECKPOINT ${checkpointStage.code || ''} · ${subMeta.name} (ĐẠT ≥ 85%)`
                          : `PHÒNG KHẢO THÍ & CHẨN ĐOÁN NĂNG LỰC · ${subMeta.name.toUpperCase()}`}
                      </span>
                      {phase === 'testing' && (
                        <>
                          <span className="dsp-pill-stat">⏱ Tổng: {formatTimer(elapsedSec)}</span>
                          <span className="dsp-pill-stat">Câu này: {currentQuestionSec}s</span>
                          <span className="dsp-pill-stat">
                            Đã làm: {answeredCount}/{totalQ}
                          </span>
                          {flaggedCount > 0 && (
                            <span className="dsp-pill-stat">★ Đánh dấu: {flaggedCount}</span>
                          )}
                          {currentStreak >= 2 && (
                            <span className="dsp-pill-streak">Chuỗi đúng {currentStreak}x</span>
                          )}
                        </>
                      )}
                    </div>
                    <h2 className="dsp-title">
                      {phase === 'briefing'
                        ? `Thiết lập Ma trận & Bảng Đặc tả Đề Đánh giá Năng lực ${subMeta.name}`
                        : phase === 'report'
                          ? `Báo cáo Chẩn đoán Năng lực ${subMeta.name}: ${estimatedScore10}/10 điểm (${correctTotal}/${totalQ} câu)`
                          : `Câu ${stepIdx + 1}/${totalQ} · ${chapterName(currentQ?.topicId) || currentMeta?.title || subMeta.name}`}
                    </h2>
                  </div>
                </div>

                <div className="dsp-head-right">
                  {!isCheckpoint && (
                    <div className="dsp-stepper" aria-label="Quy trình khảo thí 3 bước">
                      <span className={`dsp-step-chip ${phase === 'briefing' ? 'is-active' : 'is-done'}`}>
                        1. Ma trận &amp; Đặc tả
                      </span>
                      <span className={`dsp-step-chip ${phase === 'testing' ? 'is-active' : phase === 'report' ? 'is-done' : ''}`}>
                        2. Phòng thi ({totalQ} câu)
                      </span>
                      <span className={`dsp-step-chip ${phase === 'report' ? 'is-active' : ''}`}>
                        3. Báo cáo &amp; Phác đồ
                      </span>
                    </div>
                  )}
                  <button type="button" className="dsp-close" onClick={onClose} aria-label="Đóng">
                    <IconClose size={18} />
                  </button>
                </div>
              </div>
            </header>

            {/* ============================================================
                GIAI ĐOẠN 1 (BRIEFING): CẤU HÌNH ĐỀ & BẢNG ĐẶC TẢ MA TRẬN 6 CỘT
               ============================================================ */}
            {phase === 'briefing' && (
              <div className="dsp-body dsp-briefing-body">
                <div className="dsp-brief-grid">
                  {/* Cột trái: 4 Bước cấu hình đề thi */}
                  <div className="dsp-brief-config">
                    <div className="dsp-config-block">
                      <div className="dsp-config-head">
                        <span className="dsp-config-step">BƯỚC 1</span>
                        <h4>Chọn cấu trúc đề thi khảo sát</h4>
                      </div>
                      <div className="dsp-choice-cards dsp-choice-2col">
                        <button
                          type="button"
                          className={`dsp-choice-card ${formatMode === 'gdpt2026' ? 'is-selected' : ''}`}
                          onClick={() => regenerateAndReset(desiredCount, focusMode, gradeFilter, 'gdpt2026')}
                        >
                          <div className="dsp-choice-top">
                            <strong>Chuẩn Bộ GD&amp;ĐT 2026 (3 Phần)</strong>
                            <span className="dsp-choice-badge">Khuyên dùng</span>
                          </div>
                          <p>Đủ Phần I (4 chọn 1 · 4.5đ) · Phần II (Đúng/Sai 4 ý · 4.0đ) · Phần III (Trả lời ngắn · 1.5đ).</p>
                        </button>
                        <button
                          type="button"
                          className={`dsp-choice-card ${formatMode === 'mcq' ? 'is-selected' : ''}`}
                          onClick={() => regenerateAndReset(desiredCount, focusMode, gradeFilter, 'mcq')}
                        >
                          <div className="dsp-choice-top">
                            <strong>Thuần trắc nghiệm 4 chọn 1</strong>
                          </div>
                          <p>Tốc độ nhanh, đánh giá nhanh độ phủ lý thuyết và tính toán toàn bộ chương.</p>
                        </button>
                      </div>
                    </div>

                    <div className="dsp-config-block">
                      <div className="dsp-config-head">
                        <span className="dsp-config-step">BƯỚC 2</span>
                        <h4>Chọn phạm vi Khối lớp khảo sát</h4>
                      </div>
                      <div className="dsp-choice-cards dsp-choice-2col">
                        {GRADE_FILTERS.map((gf) => (
                          <button
                            key={gf.key}
                            type="button"
                            className={`dsp-choice-card ${gradeFilter === gf.key ? 'is-selected' : ''}`}
                            onClick={() => regenerateAndReset(desiredCount, focusMode, gf.key, formatMode)}
                          >
                            <div className="dsp-choice-top">
                              <strong>{gf.label}</strong>
                            </div>
                            <p>{gf.sub}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="dsp-config-block">
                      <div className="dsp-config-head">
                        <span className="dsp-config-step">BƯỚC 3</span>
                        <h4>Chọn quy mô đề &amp; thời lượng khuyến nghị</h4>
                      </div>
                      <div className="dsp-choice-cards">
                        {SCALE_OPTIONS.map((opt) => (
                          <button
                            key={opt.count}
                            type="button"
                            className={`dsp-choice-card ${desiredCount === opt.count ? 'is-selected' : ''}`}
                            onClick={() => regenerateAndReset(opt.count, focusMode, gradeFilter, formatMode)}
                          >
                            <div className="dsp-choice-top">
                              <strong>{opt.title}</strong>
                              <span className="dsp-choice-badge">{opt.durationText}</span>
                            </div>
                            <p>{opt.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="dsp-config-block">
                      <div className="dsp-config-head">
                        <span className="dsp-config-step">BƯỚC 4</span>
                        <h4>Chọn ma trận phân hóa &amp; chế độ phòng thi</h4>
                      </div>
                      <div className="dsp-choice-cards">
                        {FOCUS_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            className={`dsp-choice-card ${focusMode === opt.key ? 'is-selected' : ''}`}
                            onClick={() => regenerateAndReset(desiredCount, opt.key, gradeFilter, formatMode)}
                          >
                            <div className="dsp-choice-top">
                              <strong>{opt.title}</strong>
                              <span className="dsp-choice-badge">{opt.ratioText}</span>
                            </div>
                            <p>{opt.desc}</p>
                          </button>
                        ))}
                      </div>
                      <div className="dsp-choice-cards dsp-choice-2col" style={{ marginTop: 8 }}>
                        {MODE_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            className={`dsp-choice-card ${examMode === opt.key ? 'is-selected' : ''}`}
                            onClick={() => setExamMode(opt.key)}
                          >
                            <div className="dsp-choice-top">
                              <strong>{opt.title}</strong>
                            </div>
                            <p>{opt.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Cột phải: Bảng Đặc tả Ma trận Đề 6 cột chi tiết từng chương × NB/TH/VD */}
                  <aside className="dsp-blueprint-card">
                    <div className="dsp-bp-head">
                      <div>
                        <span className="dsp-bp-kicker">BẢNG ĐẶC TẢ MA TRẬN ĐỀ (CHUẨN CV 7991 / BGD&amp;ĐT)</span>
                        <h4>
                          Cấu trúc {totalQ} câu hỏi · Môn {subMeta.name}
                          {formatMode === 'gdpt2026' && (
                            <small style={{ display: 'block', fontWeight: 500, opacity: 0.8, marginTop: 2 }}>
                              Phần I: {blueprintSummary.typeCounts.mcq} TN · Phần II: {blueprintSummary.typeCounts.true_false} Đ/S · Phần III: {blueprintSummary.typeCounts.short_answer} TLN
                            </small>
                          )}
                        </h4>
                      </div>
                      <button
                        type="button"
                        className="dsp-btn-sm"
                        onClick={() => setQuizSeed((s) => s + 1)}
                        title="Sinh mã đề ngẫu nhiên khác theo đúng bảng đặc tả này"
                      >
                        Trộn mã đề mới ↻
                      </button>
                    </div>

                    {diagHistory.length > 0 && (
                      <div
                        style={{
                          marginBottom: 10,
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: 'rgba(37, 99, 235, 0.06)',
                          border: '1px solid rgba(37, 99, 235, 0.18)',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: 4 }}>
                          Lịch sử đo năng lực {subMeta.name} ({diagHistory.length} lần)
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {diagHistory.slice(0, 4).map((h, hi) => {
                            const prev = diagHistory[hi + 1];
                            const diff = prev ? Math.round((h.score10 - prev.score10) * 100) / 100 : null;
                            const dt = new Date(h.at);
                            const dateStr = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
                            return (
                              <span
                                key={h.id || hi}
                                style={{
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                  background: '#fff',
                                  border: '1px solid rgba(148,163,184,0.35)',
                                  fontSize: 11.5,
                                }}
                              >
                                {dateStr}: <b>{Number(h.score10).toFixed(2)}đ</b>
                                {h.formatMode === 'gdpt2026' ? ' (3P)' : ''}
                                {diff !== null && (
                                  <em style={{ marginLeft: 4, fontStyle: 'normal', fontWeight: 700, color: diff >= 0 ? '#059669' : '#dc2626' }}>
                                    {diff >= 0 ? `+${diff}` : diff}
                                  </em>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="dsp-bp-tiers">
                      <div className="dsp-bp-tier">
                        <span>Nhận biết (NB)</span>
                        <strong>{blueprintSummary.lvCounts.nb} câu</strong>
                        <small>{Math.round((blueprintSummary.lvCounts.nb / Math.max(1, totalQ)) * 100)}% toàn đề</small>
                      </div>
                      <div className="dsp-bp-tier">
                        <span>Thông hiểu (TH)</span>
                        <strong>{blueprintSummary.lvCounts.th} câu</strong>
                        <small>{Math.round((blueprintSummary.lvCounts.th / Math.max(1, totalQ)) * 100)}% toàn đề</small>
                      </div>
                      <div className="dsp-bp-tier">
                        <span>Vận dụng (VD)</span>
                        <strong>{blueprintSummary.lvCounts.vd} câu</strong>
                        <small>{Math.round((blueprintSummary.lvCounts.vd / Math.max(1, totalQ)) * 100)}% toàn đề</small>
                      </div>
                    </div>

                    {/* Bảng Ma trận Đặc tả 6 cột chi tiết */}
                    <div className="dsp-bp-table-wrap">
                      <table className="dsp-bp-table">
                        <thead>
                          <tr>
                            <th>Khối</th>
                            <th>Chuyên đề SGK ({blueprintSummary.chapters.length} chương)</th>
                            <th>NB</th>
                            <th>TH</th>
                            <th>VD</th>
                            <th>Tổng (%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {blueprintSummary.chapters.map((ch) => (
                            <tr key={ch.tid}>
                              <td><span className="dsp-bp-grade">Lớp {ch.grade}</span></td>
                              <td className="dsp-bp-td-title">{ch.title}</td>
                              <td>{ch.nb || '–'}</td>
                              <td>{ch.th || '–'}</td>
                              <td>{ch.vd || '–'}</td>
                              <td>
                                <strong>{ch.count}c</strong>{' '}
                                <small>({Math.round((ch.count / Math.max(1, totalQ)) * 100)}%)</small>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="dsp-bp-note">
                      <strong>Cơ chế đảm bảo công bằng khảo thí:</strong> Rút xoay vòng phân tầng (Stratified Round-Robin) không trùng câu, chuẩn hóa khí đkc <code>24,79 L/mol</code> và tự động trộn vị trí 4 phương án A/B/C/D.
                    </div>
                  </aside>
                </div>

                <footer className="dsp-foot">
                  <span className="dsp-foot-hint">
                    Sau khi nộp bài, hệ thống sẽ lập Phác đồ Ôn tập 3 Chặng &amp; tự động đẩy các chuyên đề dưới 50% lên đầu Lộ trình.
                  </span>
                  <div className="dsp-foot-actions">
                    <button type="button" className="dsp-btn" onClick={onClose}>
                      Đóng
                    </button>
                    <button
                      type="button"
                      className="dsp-btn dsp-btn-primary"
                      onClick={startTestingPhase}
                    >
                      Bắt đầu làm bài đánh giá ({totalQ} câu) →
                    </button>
                  </div>
                </footer>
              </div>
            )}

            {/* ============================================================
                GIAI ĐOẠN 2 (TESTING): PHÒNG THI 2 CỘT + CÔNG CỤ BLUEBOOK
               ============================================================ */}
            {phase === 'testing' && currentQ && (
              <div className="dsp-body dsp-testing-body">
                <div className="dsp-workbench-2col">
                  {/* CỘT TRÁI: CÂU HỎI, LOẠI TRỪ ĐÁP ÁN & HỒ SƠ SƯ PHẠM 3 TẦNG */}
                  <div className="dsp-question-col">
                    <div className="dsp-qmeta-bar">
                      <div className="dsp-qmeta-left">
                        <button
                          type="button"
                          className="dsp-id-badge"
                          onClick={() => {
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(currentCode);
                              setCopiedId(currentCode);
                              setTimeout(() => setCopiedId(''), 1800);
                            }
                          }}
                          title="Bấm để sao chép Mã định danh câu hỏi [ELEC-ID]"
                        >
                          {copiedId === currentCode ? `✓ Đã chép ${currentCode}` : `ID: ${currentCode}`}
                        </button>
                        <span className="dsp-grade-badge">
                          Lớp {currentMeta?.grade || currentQ.grade || 12}
                        </span>
                        <span className="dsp-ch-badge">
                          {chapterName(currentQ.topicId) || currentMeta?.title || subMeta.name}
                        </span>
                        {currentQ.level && LEVEL_META[currentQ.level] && (
                          <span className={`dsp-lv-badge lv-${currentQ.level}`}>
                            Mức độ: {LEVEL_META[currentQ.level].label}
                          </span>
                        )}
                      </div>

                      <div className="dsp-qmeta-tools">
                        <button
                          type="button"
                          className={`dsp-tool-chip ${showHintMap[stepIdx] ? 'is-on' : ''}`}
                          onClick={toggleHintCurrent}
                        >
                          <IconBulb size={13} />
                          <span>{showHintMap[stepIdx] ? 'Ẩn gợi ý' : 'Gợi ý công thức'}</span>
                        </button>
                        <button
                          type="button"
                          className={`dsp-tool-chip ${flaggedMap[stepIdx] ? 'is-flagged' : ''}`}
                          onClick={toggleFlagCurrent}
                        >
                          <IconPin size={12} />
                          <span>{flaggedMap[stepIdx] ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</span>
                        </button>
                      </div>
                    </div>

                    {showHintMap[stepIdx] && (
                      <div className="dsp-hint-banner">
                        <strong>Gợi ý định luật &amp; công thức cốt lõi ({chapterName(currentQ.topicId) || subMeta.name}):</strong>{' '}
                        <MathText>{currentHintText}</MathText>
                      </div>
                    )}

                    <div className="dsp-qbox">
                      <div className="dsp-qnumber-row">
                        <span>CÂU HỎI SỐ {stepIdx + 1} / {totalQ}</span>
                        <small>
                          {currentQ.tag ? `Chủ điểm: ${currentQ.tag} · ` : ''}
                          Thời gian suy nghĩ: {currentQuestionSec}s (Chuẩn: 45s)
                        </small>
                      </div>
                      <div className="dsp-qtext">
                        <MathText>{currentQ.q}</MathText>
                      </div>
                    </div>

                    {/* ── ĐỊNH DẠNG 1: TRẮC NGHIỆM 4 LỰA CHỌN (Kèm Gạch loại trừ kiểu SAT Bluebook) ── */}
                    {currentType === 'mcq' && (
                      <div className="dsp-options">
                        {(currentQ.options || []).map((opt, idx) => {
                          const isPicked = currentPicked === idx;
                          const isRight = idx === currentQ.correct;
                          const isEliminated = Boolean(eliminatedMap[`${stepIdx}-${idx}`]);
                          let cls = 'dsp-opt';
                          if (isEliminated && currentPicked === null) cls += ' is-eliminated';
                          if (examMode === 'exam') {
                            if (isPicked) cls += ' is-selected';
                          } else if (currentPicked !== null) {
                            if (isRight) cls += ' is-correct';
                            else if (isPicked) cls += ' is-wrong';
                          }
                          return (
                            <div key={idx} className="dsp-opt-row">
                              <button
                                type="button"
                                className={cls}
                                disabled={examMode === 'tutor' && currentPicked !== null}
                                onClick={() => handlePickOption(idx)}
                              >
                                <span className="dsp-opt-key">{String.fromCharCode(65 + idx)}</span>
                                <span className="dsp-opt-txt">
                                  <MathText>{opt}</MathText>
                                </span>
                                {examMode === 'tutor' && currentPicked !== null && isRight && (
                                  <span className="dsp-opt-tag is-ok">✓ Đáp án đúng</span>
                                )}
                                {examMode === 'tutor' && currentPicked !== null && isPicked && !isRight && (
                                  <span className="dsp-opt-tag is-bad">✕ Bạn chọn</span>
                                )}
                                {examMode === 'exam' && isPicked && (
                                  <span className="dsp-opt-tag is-picked">Đã chọn</span>
                                )}
                              </button>
                              {(examMode === 'exam' || currentPicked === null) && (
                                <button
                                  type="button"
                                  className={`dsp-elim-btn ${isEliminated ? 'is-on' : ''}`}
                                  onClick={(e) => toggleEliminateOption(e, idx)}
                                  title={isEliminated ? 'Bỏ gạch loại trừ phương án này' : 'Gạch loại trừ phương án nhiễu này (Kiểu Bluebook)'}
                                >
                                  {isEliminated ? 'Khôi phục' : 'Loại trừ'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* ── ĐỊNH DẠNG 2: ĐÚNG / SAI 4 Ý (PHẦN II GDPT 2026) ── */}
                    {currentType === 'true_false' && (
                      <div className="p50-tf-wrap" style={{ marginTop: 10 }}>
                        {(currentQ.statements || []).map((st, si) => {
                          const lockedTutor = examMode === 'tutor' && currentPicked !== null;
                          const chosen = lockedTutor ? currentPicked?.[si] : tfDraft[si];
                          const isSubOk = lockedTutor ? chosen === Boolean(st.isTrue) : null;
                          return (
                            <div key={st.id || si} className={`p50-tf-row ${lockedTutor ? (isSubOk ? 'is-ok' : 'is-bad') : ''}`}>
                              <div className="p50-tf-main">
                                <span className="p50-tf-letter">{st.letter || st.key || String.fromCharCode(97 + si)})</span>
                                <div className="p50-tf-text">
                                  <MathText as="div">{st.text}</MathText>
                                </div>
                                <div className="p50-tf-btns" role="group">
                                  <button
                                    type="button"
                                    className={`p50-tf-btn ${chosen === true ? 'is-selected is-true' : ''}`}
                                    disabled={lockedTutor}
                                    onClick={() => handlePickTfStatement(si, true)}
                                  >
                                    Đúng
                                  </button>
                                  <button
                                    type="button"
                                    className={`p50-tf-btn ${chosen === false ? 'is-selected is-false' : ''}`}
                                    disabled={lockedTutor}
                                    onClick={() => handlePickTfStatement(si, false)}
                                  >
                                    Sai
                                  </button>
                                </div>
                              </div>
                              {lockedTutor && st.explain && (
                                <div className={`p50-tf-sub-exp ${isSubOk ? 'ok' : 'bad'}`}>
                                  <b>{isSubOk ? '✓ Đúng' : '✕ Chưa đúng'} · Chuẩn: {st.isTrue ? 'ĐÚNG' : 'SAI'}</b>
                                  <MathText as="div">{st.explain}</MathText>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {examMode === 'tutor' && currentPicked === null && (
                          <div className="p50-submit-row">
                            <button
                              type="button"
                              className="dsp-btn dsp-btn-primary"
                              disabled={(currentQ.statements || []).some((_, si) => typeof tfDraft[si] !== 'boolean')}
                              onClick={handleSubmitTutorTf}
                            >
                              Kiểm tra 4 ý a–d ({Object.keys(tfDraft).length}/{(currentQ.statements || []).length})
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* ── ĐỊNH DẠNG 3: TRẢ LỜI NGẮN (PHẦN III GDPT 2026) ── */}
                    {currentType === 'short_answer' && (
                      <div className="p50-sa-wrap" style={{ marginTop: 12 }}>
                        <div className="p50-sa-input-row">
                          <input
                            type="text"
                            inputMode="decimal"
                            className={`p50-sa-input ${examMode === 'tutor' && currentGrade ? (currentGrade.ok ? 'is-ok' : 'is-bad') : ''}`}
                            placeholder="Nhập đáp án số (hỗ trợ dấu phẩy , hoặc dấu chấm .)..."
                            value={examMode === 'tutor' && currentPicked !== null ? String(currentPicked) : saDraft}
                            disabled={examMode === 'tutor' && currentPicked !== null}
                            onChange={(e) => handleChangeShortAns(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && examMode === 'tutor' && currentPicked === null && saDraft.trim()) {
                                e.preventDefault();
                                handleSubmitTutorShortAns();
                              }
                            }}
                          />
                          {currentQ.unit && <span className="p50-sa-unit">{currentQ.unit}</span>}
                          {examMode === 'tutor' && currentPicked === null && (
                            <button
                              type="button"
                              className="dsp-btn dsp-btn-primary"
                              disabled={!saDraft.trim()}
                              onClick={handleSubmitTutorShortAns}
                            >
                              Kiểm tra đáp án
                            </button>
                          )}
                        </div>
                        <small className="p50-sa-hint">
                          {examMode === 'exam'
                            ? 'Đáp án tự động lưu vào phiếu thi, có thể sửa bất cứ lúc nào trước khi Nộp bài.'
                            : 'Hỗ trợ nhập cả dấu phẩy (,) và dấu chấm (.) thập phân.'}
                        </small>
                      </div>
                    )}

                    {/* HỒ SƠ SƯ PHẠM 3 TẦNG SAU KHI CHỌN ĐÁP ÁN (CHẾ ĐỘ GIA SƯ) */}
                    {examMode === 'tutor' && currentPicked !== null && currentGrade && (
                      <div className={`dsp-solution ${currentGrade.ok ? 'is-ok' : 'is-bad'}`}>
                        <div className="dsp-sol-head">
                          <b>
                            {currentType === 'true_false'
                              ? (currentGrade.ok
                                ? `✓ Xuất sắc (${currentQuestionSec}s)! Đúng cả 4/4 ý (+1,0đ chuẩn Bộ)`
                                : `Đúng ${currentGrade.rightSubs}/${currentGrade.totalSubs} ý (+${String(currentGrade.points).replace('.', ',')}đ chuẩn Bộ)`)
                              : currentType === 'short_answer'
                                ? (currentGrade.ok
                                  ? `✓ Chính xác (${currentQuestionSec}s)! Đáp án chuẩn: ${currentQ.answer}${currentQ.unit ? ` ${currentQ.unit}` : ''}`
                                  : `✕ Chưa chính xác — Đáp án chuẩn: ${currentQ.answer}${currentQ.unit ? ` ${currentQ.unit}` : ''}`)
                                : (currentGrade.ok
                                  ? `✓ Chính xác (${currentQuestionSec}s)! Đáp án chuẩn là ${String.fromCharCode(65 + currentQ.correct)}`
                                  : `✕ Chưa chính xác — Đáp án đúng phải là ${String.fromCharCode(65 + currentQ.correct)}`)}
                          </b>
                          <button
                            type="button"
                            className="dsp-ask-ai-btn"
                            onClick={() => handleAskAiAboutQuestion(currentQ, currentPicked)}
                          >
                            Hỏi sâu Bé Elec AI về câu này ↗
                          </button>
                        </div>

                        {/* Tầng 1: Lời giải chi tiết của câu hỏi */}
                        <div className="dsp-sol-block">
                          <span className="dsp-sol-label">1. PHÂN TÍCH &amp; HƯỚNG DẪN GIẢI CHI TIẾT</span>
                          {currentQ.explain ? (
                            <div className="dsp-sol-steps">
                              {String(currentQ.explain)
                                .split(/\n|(?=• )/)
                                .map((line) => line.trim())
                                .filter(Boolean)
                                .map((step, sIdx) => (
                                  <p key={sIdx}>
                                    <MathText>{step}</MathText>
                                  </p>
                                ))}
                            </div>
                          ) : (
                            <p className="dsp-sol-fallback">
                              {currentType === 'mcq' && currentQ.options?.[currentQ.correct] ? (
                                <>Đáp án đúng là <strong>{String.fromCharCode(65 + currentQ.correct)}</strong> (<MathText>{currentQ.options[currentQ.correct]}</MathText>).</>
                              ) : currentType === 'short_answer' ? (
                                <>Đáp án chuẩn là <strong>{currentQ.answer}{currentQ.unit ? ` ${currentQ.unit}` : ''}</strong>.</>
                              ) : (
                                <>Xem chi tiết từng ý Đúng/Sai ở bảng phía trên.</>
                              )}
                            </p>
                          )}
                        </div>

                        {/* Tầng 2: Kiến thức cốt lõi SGK GDPT 2018 của chuyên đề này */}
                        {currentGuide?.points?.length > 0 && (
                          <div className="dsp-sol-block">
                            <span className="dsp-sol-label">
                              2. KIẾN THỨC GỐC SGK GDPT 2018 ({chapterName(currentQ.topicId) || subMeta.name})
                            </span>
                            <ul className="dsp-sol-list">
                              {currentGuide.points.slice(0, 3).map((pt, pIdx) => (
                                <li key={pIdx}><MathText>{pt}</MathText></li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Tầng 3: Bẫy đề thi thường gặp ở chương này */}
                        {(currentGuide?.mistakes?.length > 0 || currentHintText) && (
                          <div className="dsp-sol-tip">
                            <b style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <IconBulb size={14} /> 3. Bẫy đề thi &amp; Lỗi sai kinh điển cần tránh:
                            </b>
                            <ul className="dsp-sol-list" style={{ marginTop: 4 }}>
                              {(currentGuide?.mistakes?.length
                                ? currentGuide.mistakes.slice(0, 2)
                                : [currentHintText]
                              ).map((mItem, mIdx) => (
                                <li key={mIdx}><MathText>{mItem}</MathText></li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* CỘT PHẢI: BẢNG ĐIỀU HƯỚNG CÂU HỎI 1..N & THỐNG KÊ TỨC THÌ */}
                  <aside className="dsp-nav-sidebar" aria-label="Bảng điều khiển và bản đồ câu hỏi">
                    <div className="dsp-nav-card">
                      <div className="dsp-nav-head">
                        <span>BẢN ĐỒ CÂU HỎI (1..{totalQ})</span>
                        <strong>{Math.round((answeredCount / Math.max(1, totalQ)) * 100)}%</strong>
                      </div>

                      <div className="dsp-nav-progress-bar">
                        <div
                          className="dsp-nav-progress-fill"
                          style={{ width: `${Math.round((answeredCount / Math.max(1, totalQ)) * 100)}%` }}
                        />
                      </div>

                      {/* Thống kê trực tiếp trong lúc làm bài */}
                      <div className="dsp-live-mini-stats">
                        <div>
                          <small>Đã trả lời</small>
                          <b>{answeredCount}/{totalQ}</b>
                        </div>
                        <div>
                          <small>Còn trống</small>
                          <b>{totalQ - answeredCount}</b>
                        </div>
                        <div>
                          <small>Tốc độ TB</small>
                          <b>{avgSecPerQ}s/câu</b>
                        </div>
                      </div>

                      <div className="dsp-palette-grid" role="navigation" aria-label="Chọn câu hỏi">
                        {questions.map((q, idx) => {
                          const ans = pickedMap[idx];
                          const isAns = isDiagPickedAnswered(q, ans);
                          const isCur = idx === stepIdx;
                          const isFlagged = Boolean(flaggedMap[idx]);
                          let cls = 'dsp-qdot';
                          if (isCur) cls += ' is-current';
                          else if (isAns) {
                            if (examMode === 'exam') cls += ' is-answered';
                            else cls += gradeDiagnosticAnswer(q, ans).ok ? ' is-ok' : ' is-bad';
                          }
                          if (isFlagged) cls += ' is-flagged';
                          const typeTag = q.type === 'true_false' ? 'Đ/S' : q.type === 'short_answer' ? 'TLN' : 'TN';
                          return (
                            <button
                              key={q.id || idx}
                              type="button"
                              className={cls}
                              onClick={() => setStepIdx(idx)}
                              title={`Câu ${idx + 1} [${typeTag} · ${LEVEL_META[q.level]?.short || 'NB'}]: ${chapterName(q.topicId) || subMeta.name}`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      <div className="dsp-palette-legend">
                        <span><i className="dot-cur" /> Đang xem</span>
                        {examMode === 'exam' ? (
                          <span><i className="dot-ans" /> Đã chọn ({answeredCount})</span>
                        ) : (
                          <>
                            <span><i className="dot-ok" /> Đúng</span>
                            <span><i className="dot-bad" /> Sai</span>
                          </>
                        )}
                        <span><i className="dot-flag" /> Đánh dấu ({flaggedCount})</span>
                      </div>

                      <div className="dsp-nav-actions">
                        {answeredCount < totalQ && (
                          <button
                            type="button"
                            className="dsp-btn-sm dsp-w-full"
                            onClick={jumpToFirstUnanswered}
                          >
                            Đi tới câu chưa làm ({totalQ - answeredCount} câu) →
                          </button>
                        )}
                        {!isCheckpoint && (
                          <button
                            type="button"
                            className="dsp-btn-sm dsp-w-full"
                            onClick={() => setPhase('briefing')}
                          >
                            ⚙ Xem lại Ma trận / Đổi cấu hình
                          </button>
                        )}
                        <button
                          type="button"
                          className="dsp-btn dsp-btn-primary dsp-w-full"
                          disabled={answeredCount === 0}
                          onClick={() => finishAssessment(pickedMap)}
                        >
                          Nộp bài &amp; Xem Báo cáo ({answeredCount}/{totalQ})
                        </button>
                      </div>
                    </div>
                  </aside>
                </div>

                <footer className="dsp-foot">
                  <span className="dsp-foot-hint">
                    Phím tắt: A/B/C/D chọn đáp án · ← / → hoặc Enter chuyển câu · Bấm "Loại trừ" để gạch phương án nhiễu
                  </span>
                  <div className="dsp-foot-actions">
                    <button
                      type="button"
                      className="dsp-btn"
                      disabled={stepIdx === 0}
                      onClick={() => setStepIdx(Math.max(0, stepIdx - 1))}
                    >
                      ← Câu trước
                    </button>
                    <button
                      type="button"
                      className="dsp-btn dsp-btn-primary"
                      disabled={currentPicked === null && examMode === 'tutor'}
                      onClick={handleNext}
                    >
                      {stepIdx + 1 < totalQ ? 'Câu tiếp theo →' : 'Hoàn thành & Chấm điểm →'}
                    </button>
                  </div>
                </footer>
              </div>
            )}

            {/* ============================================================
                GIAI ĐOẠN 3 (REPORT): BÁO CÁO ĐA CHIỀU & PHÁC ĐỒ ÔN TẬP 3 CHẶNG
               ============================================================ */}
            {phase === 'report' && (
              <div className="dsp-body dsp-report-body">
                {/* 4 Thẻ KPI Tổng quan + Dự báo khoảng điểm THPTQG */}
                <div className="dsp-kpi-grid">
                  <div className="dsp-kpi-card is-primary">
                    <span>ĐIỂM NĂNG LỰC &amp; DỰ BÁO THI THPT</span>
                    <strong>{isCheckpoint ? `${scorePct}%` : `${estimatedScore10} / 10`}</strong>
                    <small>
                      Khoảng điểm dự báo thực tế: <b>{predictedBandLow} – {predictedBandHigh}đ</b>
                      {!isCheckpoint && scoreDelta !== null && (
                        <span
                          style={{
                            display: 'block',
                            marginTop: 2,
                            fontWeight: 700,
                            color: scoreDelta >= 0 ? '#059669' : '#d97706',
                          }}
                        >
                          So với lần trước ({Number(prevAttempt.score10).toFixed(2)}đ): {scoreDelta >= 0 ? `+${scoreDelta.toFixed(2)}` : scoreDelta.toFixed(2)}đ
                        </span>
                      )}
                      {liveSnapshot.has3Parts && liveSnapshot.partScores && (
                        <span style={{ display: 'block', marginTop: 2 }}>
                          P.I: <b>{liveSnapshot.partScores.p1.toFixed(2)}</b>/4.5 · P.II: <b>{liveSnapshot.partScores.p2.toFixed(2)}</b>/4.0 · P.III: <b>{liveSnapshot.partScores.p3.toFixed(2)}</b>/1.5
                        </span>
                      )}
                    </small>
                  </div>
                  <div className="dsp-kpi-card">
                    <span>ĐỘ CHÍNH XÁC TOÀN ĐỀ</span>
                    <strong>{correctTotal} / {totalQ} câu</strong>
                    <small>Tỷ lệ đúng: {scorePct}% ({totalQ - correctTotal} câu cần bù lỗ hổng)</small>
                  </div>
                  <div className="dsp-kpi-card">
                    <span>NHỊP ĐỘ XỬ LÝ TRUNG BÌNH</span>
                    <strong>{avgSecPerQ} giây/câu</strong>
                    <small>
                      Tổng: {formatTimer(elapsedSec)} · {avgSecPerQ <= 45 ? 'Đạt tốc độ phòng thi' : 'Cần tăng tốc phản xạ'}
                    </small>
                  </div>
                  <div className="dsp-kpi-card">
                    <span>CHUYÊN ĐỀ ĐẠT CHUẨN (≥75%)</span>
                    <strong>{masteredChaptersCount} / {chapterBreakdown.length} chương</strong>
                    <small>Còn {urgentChapters.length} chương lỗ hổng đỏ cần ưu tiên</small>
                  </div>
                </div>

                {/* Phân tích theo 3 Cấp độ nhận thức + Theo từng Khối lớp 10 / 11 / 12 */}
                <div className="dsp-section-card">
                  <div className="dsp-section-head">
                    <h4>1. Chẩn đoán Chiều sâu theo 3 Cấp độ Nhận thức &amp; Khối lớp SGK</h4>
                    {gradeStats.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {gradeStats.map((gs) => (
                          <span key={gs.grade} className="dsp-pill-stat">
                            <b>Lớp {gs.grade}:</b> {gs.ok}/{gs.total} câu ({gs.pct}%)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="dsp-tier-grid">
                    {tierStats.map((t) => (
                      <div key={t.lv} className="dsp-tier-card">
                        <div className="dsp-tier-top">
                          <span>Cấp độ {t.label}</span>
                          <b>{t.ok}/{t.total} câu ({t.pct}%)</b>
                        </div>
                        <div className="dsp-ch-track">
                          <div
                            className="dsp-ch-fill"
                            style={{
                              width: `${t.pct}%`,
                              background: t.pct >= 75 ? '#10b981' : t.pct >= 50 ? '#f59e0b' : '#ef4444',
                            }}
                          />
                        </div>
                        <small style={{ fontSize: '11px', fontWeight: 700, color: '#2f6bff' }}>
                          Thời gian suy nghĩ TB: {t.avgTime}s / câu
                        </small>
                        <p className="dsp-tier-advice">{t.advice}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PHÁC ĐỒ ÔN TẬP CÁ NHÂN HÓA 3 CHẶNG KÈM TÓM TẮT LÝ THUYẾT CẦN BÙ */}
                <div className="dsp-section-card">
                  <div className="dsp-section-head">
                    <h4>2. Phác đồ Ôn tập Cá nhân hóa &amp; Kiến thức Gốc Cần Bù Ngay ({chapterBreakdown.length} chuyên đề)</h4>
                  </div>

                  <div className="dsp-ch-bars">
                    {chapterBreakdown.map((ch, idx) => {
                      const barColor = ch.pct >= 75 ? '#10b981' : ch.pct >= 50 ? '#f59e0b' : '#ef4444';
                      return (
                        <div key={ch.tid} className="dsp-ch-bar-item">
                          <div className="dsp-ch-bar-top">
                            <div className="dsp-ch-title-wrap">
                              <span className="dsp-bp-grade">Lớp {ch.grade}</span>
                              <strong>#{idx + 1}. {ch.name}</strong>
                              <span className={`dsp-status-tag tone-${ch.status.tone}`}>
                                {ch.status.label}
                              </span>
                            </div>
                            <span style={{ color: barColor, fontWeight: 850 }}>
                              {ch.ok}/{ch.total} ({ch.pct}%)
                            </span>
                          </div>

                          <div className="dsp-ch-track">
                            <div className="dsp-ch-fill" style={{ width: `${ch.pct}%`, background: barColor }} />
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--dsp-muted)' }}>
                            <span>
                              NB: {ch.nbOk}/{ch.nbTot} · TH: {ch.thOk}/{ch.thTot} · VD: {ch.vdOk}/{ch.vdTot}
                            </span>
                            <span>
                              {ch.pct < 50
                                ? 'Chặng 1: Bù gốc trong 48h tới'
                                : ch.pct < 75
                                  ? 'Chặng 2: Luyện thêm bài tập TH-VD'
                                  : 'Chặng 3: Duy trì đề tổng hợp'}
                            </span>
                          </div>

                          {/* Nếu chương yếu (< 75%), hiển thị ngay kiến thức cốt lõi & bẫy cần đọc lại */}
                          {ch.pct < 75 && ch.points.length > 0 && (
                            <div className="dsp-ch-prescription">
                              <strong>Trọng tâm cần ôn lại ngay:</strong> <MathText>{ch.points[0]}</MathText>
                              {ch.mistakes[0] && (
                                <div style={{ marginTop: 2, color: '#b45309' }}>
                                  <strong>Lưu ý tránh bẫy:</strong> <MathText>{ch.mistakes[0]}</MathText>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Chi tiết đáp án & lời giải từng câu */}
                <div className="dsp-section-card">
                  <div className="dsp-section-head">
                    <h4>3. Hồ sơ Rà soát Chi tiết Từng Câu hỏi ({filteredReview.length} câu)</h4>
                    <div className="dsp-seg-group">
                      <button
                        type="button"
                        className={`dsp-seg-btn${reviewFilter === 'all' ? ' is-on' : ''}`}
                        onClick={() => setReviewFilter('all')}
                      >
                        Tất cả ({answersList.length})
                      </button>
                      <button
                        type="button"
                        className={`dsp-seg-btn${reviewFilter === 'wrong' ? ' is-on' : ''}`}
                        onClick={() => setReviewFilter('wrong')}
                      >
                        Câu làm sai ({answersList.filter((a) => !a.ok).length})
                      </button>
                      {flaggedCount > 0 && (
                        <button
                          type="button"
                          className={`dsp-seg-btn${reviewFilter === 'flagged' ? ' is-on' : ''}`}
                          onClick={() => setReviewFilter('flagged')}
                        >
                          Câu đánh dấu ({flaggedCount})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="dsp-review-list">
                    {filteredReview.map((item) => {
                      const qCode = String(item.q.id || `Q-${item.idx + 1}`).toUpperCase();
                      const itemGuide = chapterGuide(item.q.topicId);
                      return (
                        <article
                          key={item.q.id || item.idx}
                          className={`dsp-review-item ${item.ok ? 'is-ok' : 'is-bad'}`}
                        >
                          <div className="dsp-review-top">
                            <div className="dsp-review-badges">
                              <span className="dsp-review-num">Câu {item.idx + 1}</span>
                              <span className="dsp-id-badge">ID: {qCode}</span>
                              <span className="dsp-ch-badge">
                                {chapterName(item.q.topicId) || getChapterMeta(item.q.topicId)?.title || subMeta.name}
                              </span>
                              {item.q.level && LEVEL_META[item.q.level] && (
                                <span className={`dsp-lv-badge lv-${item.q.level}`}>
                                  {LEVEL_META[item.q.level].label}
                                </span>
                              )}
                              <span className="dsp-pill-stat">⏱ {item.spentSec}s</span>
                            </div>
                            <button
                              type="button"
                              className="dsp-ask-ai-btn"
                              onClick={() => handleAskAiAboutQuestion(item.q, item.chosen)}
                            >
                              Nhờ Bé Elec AI giảng sâu ↗
                            </button>
                          </div>

                          <div className="dsp-review-stem">
                            <MathText>{item.q.q}</MathText>
                          </div>

                          {(item.q.type || 'mcq') === 'mcq' && Array.isArray(item.q.options) && (
                            <div className="dsp-review-opts-grid">
                              {item.q.options.map((opt, oIdx) => {
                                const isRight = oIdx === item.q.correct;
                                const isChosen = oIdx === item.chosen;
                                let optCls = 'dsp-review-opt';
                                if (isRight) optCls += ' is-right';
                                else if (isChosen) optCls += ' is-chosen-wrong';
                                return (
                                  <div key={oIdx} className={optCls}>
                                    <span className="dsp-opt-key">{String.fromCharCode(65 + oIdx)}</span>
                                    <span className="dsp-opt-txt"><MathText>{opt}</MathText></span>
                                    {isRight && <em className="dsp-rv-tag ok">✓ Đáp án đúng</em>}
                                    {isChosen && !isRight && <em className="dsp-rv-tag bad">✕ Bạn chọn</em>}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {item.q.type === 'true_false' && Array.isArray(item.q.statements) && (
                            <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                              {item.q.statements.map((st, si) => {
                                const pickedBool = item.chosen && typeof item.chosen === 'object' ? item.chosen[si] : undefined;
                                const subOk = typeof pickedBool === 'boolean' && pickedBool === Boolean(st.isTrue);
                                return (
                                  <div
                                    key={st.id || si}
                                    className={`dsp-review-opt ${subOk ? 'is-right' : 'is-chosen-wrong'}`}
                                    style={{ justifyContent: 'space-between', gap: 8 }}
                                  >
                                    <span className="dsp-opt-txt">
                                      <b>{st.letter || st.key || String.fromCharCode(97 + si)})</b>{' '}
                                      <MathText as="span">{st.text}</MathText>
                                    </span>
                                    <em className={`dsp-rv-tag ${subOk ? 'ok' : 'bad'}`}>
                                      Chuẩn: {st.isTrue ? 'Đúng' : 'Sai'}
                                      {typeof pickedBool === 'boolean' ? ` · Bạn: ${pickedBool ? 'Đúng' : 'Sai'}` : ' · Chưa chọn'}
                                    </em>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {item.q.type === 'short_answer' && (
                            <div className="dsp-review-opts-grid" style={{ marginTop: 8 }}>
                              <div className="dsp-review-opt is-right">
                                <span className="dsp-opt-txt">
                                  Đáp án chuẩn: <b>{item.q.answer}{item.q.unit ? ` ${item.q.unit}` : ''}</b>
                                </span>
                                <em className="dsp-rv-tag ok">✓ Chuẩn</em>
                              </div>
                              <div className={`dsp-review-opt ${item.ok ? 'is-right' : 'is-chosen-wrong'}`}>
                                <span className="dsp-opt-txt">
                                  Bạn trả lời: <b>{item.chosen ? `${item.chosen}${item.q.unit ? ` ${item.q.unit}` : ''}` : 'Chưa trả lời'}</b>
                                </span>
                                <em className={`dsp-rv-tag ${item.ok ? 'ok' : 'bad'}`}>{item.ok ? '✓ Đúng' : '✕ Chưa đúng'}</em>
                              </div>
                            </div>
                          )}

                          {item.q.explain && (
                            <div className="dsp-review-explain">
                              <strong>Hướng dẫn giải chi tiết:</strong> <MathText>{item.q.explain}</MathText>
                            </div>
                          )}

                          {!item.ok && itemGuide?.points?.[0] && (
                            <div className="dsp-ch-prescription">
                              <strong>Kiến thức gốc SGK cần nhớ:</strong> <MathText>{itemGuide.points[0]}</MathText>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>

                <footer className="dsp-foot">
                  <span className="dsp-foot-hint">
                    Kết quả chẩn đoán và {urgentChapters.length} chuyên đề ưu tiên đã được đồng bộ vào Lộ trình cá nhân hóa.
                  </span>
                  <div className="dsp-foot-actions">
                    <button
                      type="button"
                      className="dsp-btn"
                      onClick={() => setPhase('briefing')}
                    >
                      Thiết lập đề đánh giá khác
                    </button>
                    <button type="button" className="dsp-btn dsp-btn-primary" onClick={onClose}>
                      Áp dụng Phác đồ vào Lộ trình ngay →
                    </button>
                  </div>
                </footer>
              </div>
            )}
          </div>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
