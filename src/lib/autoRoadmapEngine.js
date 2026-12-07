/* ============================================================
   autoRoadmapEngine.js — ĐỘNG CƠ LỘ TRÌNH TỰ ĐỘNG (GIAI ĐOẠN 4 & 5)
   ------------------------------------------------------------
   • Đồng bộ trực tiếp với nguyện vọng đang chọn từ aspirationService.js
   • Tính toán thực tế:
     1. Điểm Hóa dự đoán (thang 10) & Điểm quy đổi theo thang kỳ thi (30 / 150 / 100...)
     2. Đường tiến độ lý tưởng (Ideal Trajectory) từ hôm nay đến ngày thi
     3. Công thức tiến độ: so sánh Điểm thực tế vs Đường lý tưởng
        (chênh lệch >= 1 điểm -> "Cần tăng tốc" + tự tăng khối lượng chương yếu)
     4. Lộ trình tự động theo mốc: Tháng -> Tuần -> Ngày (chương Hóa, số câu,
        ngày ôn lỗi sai, ngày thi thử, điểm kỳ vọng từng mốc)
     5. Gom nhóm Sổ lỗi sai theo từng chương Hóa học
   ============================================================ */

import {
  getExams,
  getUserAspirationsState,
  computeStudentProgress,
} from './aspirationService.js';
import { getSavedAiStrategy } from './aspirationAiEngine.js';
import { buildLearnerProfile } from './learnerIntelligence.js';
import { builtinRawById } from '../data/roadmapExercises.js';
import { lookupPractice50Question } from '../data/roadmapPractice50Engine.js';
import { chapterName } from '../data/roadmap.js';
import { MASTERED_SCORE, MIN_ANSWERS, summarizeEvents, buildChapterViews } from './roadmapEngine.js';
import { getWrongQuestions, inferSubjectFromTopicId } from './wrongQuestionService.js';
import {
  SUBJECT_META,
  getChapterMeta,
  getCurriculumChapters,
  getSubjectsForBlock,
  getBlockTrackInfo,
  computeWeightedExamScore,
  detectAdaptiveDetour,
} from '../data/curriculumDag.js';

const WEEKLY_SETTINGS_KEY = 'elec_ai_roadmap_schedule_v1:';
const SUBJECT_TARGETS_KEY = 'elec_ai_subject_targets_v1:';
const EXT_SUBJECT_SCORES_KEY = 'elec_ai_ext_scores_v1:';
const DAY_MS = 86400000;

/* Thành phần chính xác 3 môn cho các tổ hợp xét tuyển đại học phổ biến (thang 30) */
export const BLOCK_SUBJECT_COMPOSITION = {
  A00: ['toan', 'ly', 'hoa'],
  A01: ['toan', 'ly', 'anh'],
  A02: ['toan', 'ly', 'sinh'],
  A03: ['toan', 'ly', 'su'],
  A04: ['toan', 'ly', 'dia'],
  A05: ['toan', 'hoa', 'su'],
  A06: ['toan', 'hoa', 'dia'],
  A07: ['toan', 'su', 'dia'],
  A08: ['toan', 'su', 'gdktpl'],
  A09: ['toan', 'dia', 'gdktpl'],
  A10: ['toan', 'ly', 'gdktpl'],
  A11: ['toan', 'hoa', 'gdktpl'],
  B00: ['toan', 'hoa', 'sinh'],
  B01: ['toan', 'sinh', 'su'],
  B02: ['toan', 'sinh', 'dia'],
  B03: ['toan', 'sinh', 'van'],
  B04: ['toan', 'sinh', 'gdktpl'],
  B08: ['toan', 'sinh', 'anh'],
  C00: ['van', 'su', 'dia'],
  C01: ['van', 'toan', 'ly'],
  C02: ['van', 'toan', 'hoa'],
  C05: ['van', 'ly', 'hoa'],
  C06: ['van', 'ly', 'sinh'],
  C07: ['van', 'ly', 'su'],
  C08: ['van', 'hoa', 'sinh'],
  D01: ['toan', 'van', 'anh'],
  D07: ['toan', 'hoa', 'anh'],
  D08: ['toan', 'sinh', 'anh'],
  D11: ['van', 'ly', 'anh'],
  D12: ['van', 'hoa', 'anh'],
  D13: ['van', 'sinh', 'anh'],
  D90: ['toan', 'anh', 'hoa'],
};

const EXT_SUBJECT_META = {
  toan: { shortName: 'Toán', name: 'Toán học', defaultScore: 7.5 },
  anh: { shortName: 'Anh', name: 'Tiếng Anh', defaultScore: 7.5 },
  van: { shortName: 'Văn', name: 'Ngữ văn', defaultScore: 7.5 },
  su: { shortName: 'Sử', name: 'Lịch sử', defaultScore: 7.5 },
  dia: { shortName: 'Địa', name: 'Địa lí', defaultScore: 7.5 },
  gdktpl: { shortName: 'KTPL', name: 'GD KT & PL', defaultScore: 7.5 },
};

export function readExternalSubjectScores(uid) {
  try {
    const raw = localStorage.getItem(`${EXT_SUBJECT_SCORES_KEY}${uid || 'guest'}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveExternalSubjectScore(uid, subCode, score) {
  const cur = readExternalSubjectScores(uid);
  const clamped = Math.min(10, Math.max(0, Math.round(Number(score) * 4) / 4));
  const next = { ...cur, [subCode]: clamped };
  try {
    const lsKey = `${EXT_SUBJECT_SCORES_KEY}${uid || 'guest'}`;
    localStorage.setItem(lsKey, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
    }
  } catch {
    /* ignore storage quota */
  }
  return next;
}

/**
 * Mô phỏng điểm tổng 3 môn (Thang 30) cho tổ hợp xét tuyển:
 * - Môn KHTN (Hóa / Lý / Sinh): tính điểm dự báo THẬT từ allEvents theo trọng số 3 phần GDPT 2026.
 * - Môn ngoài KHTN (Toán / Anh / Văn / Sử / Địa): lấy điểm học sinh tự nhập (mặc định tạm tính 7.5).
 */
export function computeAdmissionBlockBreakdown({
  uid,
  blockCode,
  allEvents = [],
  targetScore30 = null,
  now = Date.now(),
} = {}) {
  const code = String(blockCode || '').trim().toUpperCase();
  const comp = BLOCK_SUBJECT_COMPOSITION[code];
  if (!comp) return null;

  const summaryByTopic = summarizeEvents(Array.isArray(allEvents) ? allEvents : []);
  const extSaved = readExternalSubjectScores(uid);

  const subjects = comp.map((subCode) => {
    if (SUBJECT_META[subCode]) {
      const nodes = getCurriculumChapters(subCode, 'all').map((n) => ({
        id: n.id,
        name: n.name,
        prereq: n.prereq,
        bank: true,
        grade: n.grade,
        subjectKey: n.subject,
      }));
      const views = buildChapterViews({ key: subCode, chapters: nodes }, summaryByTopic, now);
      const weighted = computeWeightedExamScore(views.chapters || [], subCode);
      const score = weighted.hasEvidence ? weighted.total10 : 5.5;
      return {
        code: subCode,
        label: SUBJECT_META[subCode].shortName,
        fullName: SUBJECT_META[subCode].name,
        accent: SUBJECT_META[subCode].accent,
        isKhtn: true,
        hasEvidence: weighted.hasEvidence,
        isEstimate: !weighted.hasEvidence,
        score: Math.round(score * 100) / 100,
      };
    }

    const meta = EXT_SUBJECT_META[subCode] || { shortName: subCode.toUpperCase(), name: subCode, defaultScore: 7.5 };
    const savedVal = Number(extSaved[subCode]);
    const hasSaved = Number.isFinite(savedVal) && savedVal >= 0 && savedVal <= 10;
    return {
      code: subCode,
      label: meta.shortName,
      fullName: meta.name,
      accent: '#64748b',
      isKhtn: false,
      hasEvidence: hasSaved,
      isEstimate: !hasSaved,
      score: hasSaved ? Math.round(savedVal * 100) / 100 : meta.defaultScore,
    };
  });

  const total30 = Math.round(subjects.reduce((acc, s) => acc + s.score, 0) * 100) / 100;
  const targetNum = Number(targetScore30);
  const hasTarget = Number.isFinite(targetNum) && targetNum > 0 && targetNum <= 30;
  const gap30 = hasTarget ? Math.round((targetNum - total30) * 100) / 100 : null;

  return {
    blockCode: code,
    subjects,
    total30,
    targetScore30: hasTarget ? targetNum : null,
    gap30,
    hasRealKhtn: subjects.some((s) => s.isKhtn && s.hasEvidence),
  };
}

export function readSubjectTargetOverrides(uid) {
  try {
    const raw = localStorage.getItem(`${SUBJECT_TARGETS_KEY}${uid || 'guest'}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSubjectTargetOverride(uid, subjectKey, score) {
  const cur = readSubjectTargetOverrides(uid);
  const clamped = Math.min(10, Math.max(4, Math.round(Number(score) * 4) / 4));
  const next = { ...cur, [subjectKey]: clamped };
  try {
    const lsKey = `${SUBJECT_TARGETS_KEY}${uid || 'guest'}`;
    localStorage.setItem(lsKey, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
    }
  } catch {
    /* ignore storage quota */
  }
  return next;
}

/* Trọng số thực tế của từng chuyên đề trong đề thi THPTQG / ĐGNL */
export const CHAPTER_EXAM_WEIGHTS = {
  // Lớp 12 — Trọng tâm thi Đại học (chiếm ~70-75% đề thi)
  'c12-ester': { questionsInExam: '3–4 câu', weightLabel: 'Trọng tâm đề thi', priorityWeight: 10 },
  'c12-carbohydrate': { questionsInExam: '2–3 câu', weightLabel: 'Trọng tâm đề thi', priorityWeight: 9 },
  'c12-carb': { questionsInExam: '2–3 câu', weightLabel: 'Trọng tâm đề thi', priorityWeight: 9 },
  'c12-amine': { questionsInExam: '3–4 câu', weightLabel: 'Hay ra câu phân loại', priorityWeight: 10 },
  'c12-polymer': { questionsInExam: '2–3 câu', weightLabel: 'Dễ lấy điểm trọn vẹn', priorityWeight: 8 },
  'c12-poly': { questionsInExam: '2–3 câu', weightLabel: 'Dễ lấy điểm trọn vẹn', priorityWeight: 8 },
  'c12-electro': { questionsInExam: '3–4 câu', weightLabel: 'Trọng tâm chương trình mới', priorityWeight: 10 },
  'c12-metal': { questionsInExam: '3–4 câu', weightLabel: 'Trọng tâm vô cơ', priorityWeight: 9 },
  'c12-metal-main': { questionsInExam: '2–3 câu', weightLabel: 'Thực tiễn & Nhận biết', priorityWeight: 8 },
  'c12-group': { questionsInExam: '2–3 câu', weightLabel: 'Thực tiễn & Nhận biết', priorityWeight: 8 },
  'c12-transition': { questionsInExam: '1–2 câu', weightLabel: 'Điểm 8.5–10 (Mới GDPT 2018)', priorityWeight: 7 },
  'c12-complex': { questionsInExam: '1–2 câu', weightLabel: 'Điểm 8.5–10 (Mới GDPT 2018)', priorityWeight: 7 },
  'c12-sustain': { questionsInExam: '1 câu', weightLabel: 'Hóa học & phát triển bền vững', priorityWeight: 6 },
  // Lớp 11 — Nền tảng Hữu cơ & Cân bằng (~20% đề thi)
  'c11-equilibrium': { questionsInExam: '2 câu', weightLabel: 'Nền tảng tính pH & chuẩn độ', priorityWeight: 9 },
  'c11-eq': { questionsInExam: '2 câu', weightLabel: 'Nền tảng tính pH & chuẩn độ', priorityWeight: 9 },
  'c11-nitrogen': { questionsInExam: '1–2 câu', weightLabel: 'Hóa vô cơ thực tiễn', priorityWeight: 7 },
  'c11-n-s': { questionsInExam: '1–2 câu', weightLabel: 'Hóa vô cơ thực tiễn', priorityWeight: 7 },
  'c11-organic-gen': { questionsInExam: '1–2 câu', weightLabel: 'Gốc hữu cơ & phổ IR/MS', priorityWeight: 9 },
  'c11-organic': { questionsInExam: '1–2 câu', weightLabel: 'Gốc hữu cơ & phổ IR/MS', priorityWeight: 9 },
  'c11-hydrocarbon': { questionsInExam: '2 câu', weightLabel: 'Nền tảng Hydrocarbon', priorityWeight: 8 },
  'c11-hc': { questionsInExam: '2 câu', weightLabel: 'Nền tảng Hydrocarbon', priorityWeight: 8 },
  'c11-halide': { questionsInExam: '1 câu', weightLabel: 'Bổ trợ chuỗi phản ứng', priorityWeight: 6 },
  'c11-alcohol': { questionsInExam: '2 câu', weightLabel: 'Hay gặp trong bài tổng hợp', priorityWeight: 8 },
  'c11-carbonyl': { questionsInExam: '2 câu', weightLabel: 'Tráng bạc & Carboxylic acid', priorityWeight: 9 },
  // Lớp 10 — Gốc Nguyên tử, Liên kết, Nhiệt & Động hóa học (~10% đề thi)
  'c10-atom': { questionsInExam: '1 câu', weightLabel: 'Gốc cấu hình electron', priorityWeight: 8 },
  'c10-periodic': { questionsInExam: '1 câu', weightLabel: 'Quy luật tuần hoàn', priorityWeight: 8 },
  'c10-table': { questionsInExam: '1 câu', weightLabel: 'Quy luật tuần hoàn', priorityWeight: 8 },
  'c10-bonding': { questionsInExam: '1 câu', weightLabel: 'Liên kết & tương tác phân tử', priorityWeight: 7 },
  'c10-bond': { questionsInExam: '1 câu', weightLabel: 'Liên kết & tương tác phân tử', priorityWeight: 7 },
  'c10-redox': { questionsInExam: '1–2 câu', weightLabel: 'Bảo toàn electron cốt lõi', priorityWeight: 10 },
  'c10-energy': { questionsInExam: '1–2 câu', weightLabel: 'Biến thiên Enthalpy (Mới)', priorityWeight: 8 },
  'c10-thermo': { questionsInExam: '1–2 câu', weightLabel: 'Biến thiên Enthalpy (Mới)', priorityWeight: 8 },
  'c10-rate': { questionsInExam: '1 câu', weightLabel: 'Tốc độ phản ứng', priorityWeight: 7 },
  'c10-halogen': { questionsInExam: '1–2 câu', weightLabel: 'Nhóm Halogen', priorityWeight: 7 },
  // Vật lí — 14 chuyên đề KHTN
  'ly-c1-donghoc': { questionsInExam: '1–2 câu', weightLabel: 'Động học & Đồ thị v-t', priorityWeight: 7 },
  'ly-c2-dongluchoc': { questionsInExam: '2 câu', weightLabel: 'Định luật Newton & Lực', priorityWeight: 8 },
  'ly-c1-daodong': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm Dao động cơ', priorityWeight: 10 },
  'ly-c2-song': { questionsInExam: '3–4 câu', weightLabel: 'Trọng tâm Sóng & Giao thoa', priorityWeight: 9 },
  'ly-c3-dientruong': { questionsInExam: '3–4 câu', weightLabel: 'Điện trường & Dòng điện', priorityWeight: 9 },
  'ly-c1-nhiet': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm Vật lí Nhiệt & Khí lí tưởng', priorityWeight: 10 },
  'ly-c4-tutruong': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm Từ trường & Cảm ứng điện từ', priorityWeight: 10 },
  'ly-c5-hatnhan': { questionsInExam: '3–4 câu', weightLabel: 'Vật lí Hạt nhân & Phóng xạ', priorityWeight: 9 },
  'dao-dong-co': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm đề thi Vật lí', priorityWeight: 10 },
  'song-co': { questionsInExam: '3–4 câu', weightLabel: 'Trọng tâm sóng & giao thoa', priorityWeight: 9 },
  'dong-dien-xc': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm RLC & cộng hưởng', priorityWeight: 10 },
  'dao-dong-dien-tu': { questionsInExam: '2 câu', weightLabel: 'Mạch dao động LC', priorityWeight: 8 },
  'quang-hoc': { questionsInExam: '3 câu', weightLabel: 'Giao thoa & sóng ánh sáng', priorityWeight: 9 },
  'luong-tu-anh-sang': { questionsInExam: '3 câu', weightLabel: 'Hiện tượng quang điện & photon', priorityWeight: 9 },
  'hat-nhan-nguyen-tu': { questionsInExam: '3–4 câu', weightLabel: 'Độ hụt khối & phóng xạ', priorityWeight: 9 },
  'dong-hoc': { questionsInExam: '1–2 câu', weightLabel: 'Chuyển động biến đổi đều', priorityWeight: 7 },
  'dong-luc-hoc': { questionsInExam: '2 câu', weightLabel: 'Định luật Newton & lực', priorityWeight: 8 },
  'cac-dinh-luat-bao-toan': { questionsInExam: '2 câu', weightLabel: 'Bảo toàn cơ năng & động lượng', priorityWeight: 8 },
  'nhiet-hoc': { questionsInExam: '2 câu', weightLabel: 'Nhiệt học & khí lí tưởng', priorityWeight: 8 },
  'dien-tich-dien-truong': { questionsInExam: '1–2 câu', weightLabel: 'Điện trường & hiệu điện thế', priorityWeight: 7 },
  // Sinh học — 11 chuyên đề KHTN (Chuẩn Đề THPT 2026 MĐ 0435)
  'sinh-c1-phantu': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm DNA, Phiên mã, Dịch mã & Operon Lac', priorityWeight: 10 },
  'sinh-c1-tebao': { questionsInExam: '2–3 câu', weightLabel: 'Cấu trúc Tế bào, Quang hợp & Hô hấp', priorityWeight: 8 },
  'sinh-c2-ditruyen': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm Quy luật Mendel & Tương tác gene', priorityWeight: 10 },
  'sinh-c3-lienket': { questionsInExam: '3–4 câu', weightLabel: 'Phân loại Hoán vị gene Morgan & Di truyền giới tính', priorityWeight: 10 },
  'sinh-c4-quanthe': { questionsInExam: '2–3 câu', weightLabel: 'Quần thể Tự thụ & Cân bằng Hardy-Weinberg', priorityWeight: 9 },
  'sinh-c5-tienhoa': { questionsInExam: '3–4 câu', weightLabel: 'Bằng chứng tiến hóa, Học thuyết tổng hợp & Hình thành loài', priorityWeight: 9 },
  'sinh-c9-sinhthai': { questionsInExam: '3–4 câu', weightLabel: 'Quần thể, Quần xã, Lưới thức ăn & Hệ sinh thái', priorityWeight: 9 },
  'sinh-c6-ditruyen-nguoi': { questionsInExam: '2–3 câu', weightLabel: 'Phân loại Phả hệ người & Y học tư vấn (Phần III)', priorityWeight: 10 },
  'sinh-c7-sinh11-cothe': { questionsInExam: '3–4 câu', weightLabel: 'Sinh lý Thực vật C3/C4/CAM & Tuần hoàn - Nội môi', priorityWeight: 9 },
  'sinh-c7b-dongvat': { questionsInExam: '2–3 câu', weightLabel: 'Sinh lý Động vật, Miễn dịch & Nội môi', priorityWeight: 9 },
  'sinh-c7c-sinhtruong-sinhsan': { questionsInExam: '1–2 câu', weightLabel: 'Hormone, Sinh trưởng & Thụ tinh kép', priorityWeight: 8 },
  'sinh-c8-sinh10-tebao-virus': { questionsInExam: '2–3 câu', weightLabel: 'Nguyên phân - Giảm phân & Vi sinh vật - Virus', priorityWeight: 8 },
  'di-truyen-hoc': { questionsInExam: '4–5 câu', weightLabel: 'Trọng tâm quy luật Menđen', priorityWeight: 10 },
  'sinh-hoc-phan-tu': { questionsInExam: '4 câu', weightLabel: 'ADN, nhân đôi & phiên mã', priorityWeight: 10 },
  'bien-di-di-truyen': { questionsInExam: '3–4 câu', weightLabel: 'Đột biến gen & NST', priorityWeight: 9 },
  'ung-dung-di-truyen': { questionsInExam: '2 câu', weightLabel: 'Chọn giống & công nghệ tế bào', priorityWeight: 8 },
  'tien-hoa': { questionsInExam: '3 câu', weightLabel: 'Thuyết tiến hóa & CLTN', priorityWeight: 8 },
  'sinh-thai-hoc': { questionsInExam: '4 câu', weightLabel: 'Hệ sinh thái & chuỗi thức ăn', priorityWeight: 9 },
  'te-bao-hoc': { questionsInExam: '2 câu', weightLabel: 'Cấu trúc & chức năng tế bào', priorityWeight: 7 },
  'thuc-vat': { questionsInExam: '2 câu', weightLabel: 'Quang hợp & hô hấp thực vật', priorityWeight: 8 },
  'dong-vat': { questionsInExam: '2 câu', weightLabel: 'Tuần hoàn & cân bằng nội môi', priorityWeight: 8 },
  'sinh-hoc-co-the': { questionsInExam: '1–2 câu', weightLabel: 'Cảm ứng & sinh sản', priorityWeight: 7 },
};

export function getDefaultExamDateISO() {
  const now = new Date();
  const year = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
  return `${year}-06-26`; // Kỳ thi THPT Quốc gia cuối tháng 6
}

export function readScheduleConfig(uid) {
  const fallback = {
    weeklyFreeHours: 4.5, // ~4.5 giờ/tuần (mặc định ~40 phút/ngày)
    examDate: getDefaultExamDateISO(),
    configuredOnce: false,
  };
  try {
    const raw = localStorage.getItem(`${WEEKLY_SETTINGS_KEY}${uid || 'guest'}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      weeklyFreeHours: Math.min(20, Math.max(1.5, Number(parsed.weeklyFreeHours) || 4.5)),
      examDate: parsed.examDate || fallback.examDate,
      configuredOnce: Boolean(parsed.configuredOnce),
    };
  } catch {
    return fallback;
  }
}

export function saveScheduleConfig(uid, partial = {}, { syncStudyPlan = true } = {}) {
  const cur = readScheduleConfig(uid);
  const next = {
    ...cur,
    ...partial,
    weeklyFreeHours: Math.min(20, Math.max(1.5, Number(partial.weeklyFreeHours ?? cur.weeklyFreeHours) || 4.5)),
    examDate: partial.examDate || cur.examDate,
    configuredOnce: true,
  };
  try {
    const lsKey = `${WEEKLY_SETTINGS_KEY}${uid || 'guest'}`;
    localStorage.setItem(lsKey, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
    }
    /* Đồng bộ 2 chiều với StudyPlanCard (cs-study-plan-v1) để không lệch ngày thi & phút/ngày */
    if (syncStudyPlan) {
      const spKey = `cs-study-plan-v1:${uid || 'guest'}`;
      const rawSp = localStorage.getItem(spKey);
      const spBox = rawSp ? JSON.parse(rawSp) : { settings: { examDate: '', minutesPerDay: 60, restDays: [0], maxTasksPerDay: 3 }, done: {} };
      const studyDaysPerWeek = Math.max(1, 7 - (Array.isArray(spBox?.settings?.restDays) ? spBox.settings.restDays.length : 1));
      const derivedMins = Math.max(15, Math.min(240, Math.round((next.weeklyFreeHours * 60) / studyDaysPerWeek / 5) * 5));
      const nextSpSettings = {
        ...(spBox.settings || {}),
        examDate: next.examDate,
        minutesPerDay: derivedMins,
      };
      if (
        spBox?.settings?.examDate !== nextSpSettings.examDate
        || spBox?.settings?.minutesPerDay !== nextSpSettings.minutesPerDay
      ) {
        localStorage.setItem(spKey, JSON.stringify({ ...spBox, settings: nextSpSettings }));
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new Event('cs-study-plan'));
        }
      }
    }
  } catch {
    /* ignore storage quota */
  }
  return next;
}

/**
 * Tính toán toàn diện bảng điều khiển "Lộ trình của em" và Lộ trình tự động
 */
export function buildAutoRoadmapData({
  uid,
  subjectKey = 'hoa',
  overview = {},
  chapters = [],
  events = [],
  dueByTopic = {},
  dueTotal = 0,
  cardsDue = 0,
  now = Date.now(),
} = {}) {
  const aspState = getUserAspirationsState(uid);
  const learnerProfile = buildLearnerProfile(uid);
  const exams = getExams();
  const activeExam = exams.find((e) => e.id === aspState.selectedExamId) || exams[0];
  const activeAsp = aspState.activeAspiration || aspState.aspirations[0] || null;
  const schedule = readScheduleConfig(uid);

  const activeSubjectKey = SUBJECT_META[subjectKey] ? subjectKey : 'hoa';
  const subjectMeta = SUBJECT_META[activeSubjectKey];
  const subjectLabel = subjectMeta.name;
  const effectiveBlock = activeAsp?.block || (learnerProfile?.examBlock && learnerProfile.examBlock !== 'other' ? learnerProfile.examBlock : '');
  const blockTrackInfo = getBlockTrackInfo(effectiveBlock);
  const trackSubjects = blockTrackInfo.khtnSubjects;
  const isSubjectInAspirationBlock = !activeAsp || blockTrackInfo.isNonKhtnBlock
    ? !blockTrackInfo.isNonKhtnBlock
    : trackSubjects.includes(activeSubjectKey);
  const suggestedSubjectForBlock = (!isSubjectInAspirationBlock && trackSubjects.length > 0)
    ? trackSubjects[0]
    : null;

  const progress = computeStudentProgress(uid, {
    overview,
    events,
    now,
  });

  const examScale = progress.scale || activeExam.scale || 30;
  const subjectTargetOverrides = readSubjectTargetOverrides(uid);
  const customSubTarget = subjectTargetOverrides[activeSubjectKey];

  // Điểm mục tiêu trên thang 10 tách riêng cho từng môn (ưu tiên: override riêng > NV1 > khảo sát > mặc định)
  const surveyTarget10 = learnerProfile?.isCompleted && Number.isFinite(learnerProfile.targetScore10)
    ? learnerProfile.targetScore10
    : null;
  const defaultAspSubjectTarget = Number.isFinite(activeAsp?.targetChemScore)
    ? activeAsp.targetChemScore
    : (surveyTarget10 ?? (examScale === 30 ? Math.min(10, Math.round(((progress.targetScore || 24) / 3) * 4) / 4) : 8.5));
  const targetChem10 = Number.isFinite(Number(customSubTarget)) && Number(customSubTarget) >= 4
    ? Number(customSubTarget)
    : defaultAspSubjectTarget;

  // Dự đoán điểm THPT 2025–2026 theo trọng số thực tế + phân tách Phần I / II / III
  const weightedExam = computeWeightedExamScore(chapters, activeSubjectKey);

  const rawMastery = overview?.avgMastery ?? overview?.accuracy ?? (overview?.hasEvidence ? 55 : null);
  const validMastery = rawMastery !== null && rawMastery !== undefined && Number.isFinite(Number(rawMastery))
    ? Number(rawMastery)
    : null;
  const hasEvidence = Boolean(weightedExam.hasEvidence || (overview?.hasEvidence && validMastery !== null));
  const surveyBaseline10 = learnerProfile?.isCompleted && Number.isFinite(learnerProfile.currentScore10)
    ? learnerProfile.currentScore10
    : 5.5;
  const predictedChem10 = weightedExam.hasEvidence
    ? weightedExam.total10
    : (hasEvidence
      ? Math.min(10, Math.max(2, Math.round((validMastery / 10) * 4) / 4))
      : surveyBaseline10);

  const chemGap10 = Number.isFinite(targetChem10) && Number.isFinite(predictedChem10)
    ? Math.round((targetChem10 - predictedChem10) * 100) / 100
    : 0;

  // Tính số ngày còn lại tới kỳ thi & tốc độ tăng điểm cần thiết mỗi tuần
  const examTime = Date.parse(schedule.examDate) || (now + 120 * DAY_MS);
  const daysUntilExam = Math.max(14, Math.ceil((examTime - now) / DAY_MS));
  const weeksUntilExam = Math.max(2, Math.ceil(daysUntilExam / 7));
  const requiredGainPerWeek = chemGap10 > 0
    ? Math.round((chemGap10 / weeksUntilExam) * 100) / 100
    : 0;
  // Nhịp tăng bền vững theo quỹ giờ/tuần (~0.14đ/tuần cho 4.5h/tuần, tối đa 0.35đ/tuần)
  const sustainableGainPerWeek = Math.min(0.35, Math.max(0.12, Math.round(((schedule.weeklyFreeHours / 4.5) * 0.14) * 100) / 100));

  let paceStatus = 'Đúng tiến độ';
  let paceTone = 'info';
  let paceAdvice = `Còn ${weeksUntilExam} tuần (cần tăng ~${requiredGainPerWeek}đ/tuần môn ${subjectLabel}). Nhịp học hiện tại hoàn toàn bám sát mục tiêu.`;

  if (!hasEvidence) {
    paceStatus = 'Chưa đo điểm';
    paceTone = 'muted';
    paceAdvice = `Làm thử bài đánh giá năng lực hoặc 10 câu đầu tiên môn ${subjectLabel} để hệ thống đo chính xác điểm 3 phần thi (I · II · III).`;
  } else if (chemGap10 <= 0) {
    paceStatus = 'Vượt tiến độ';
    paceTone = 'ok';
    paceAdvice = `Tuyệt vời! Điểm dự đoán ${subjectLabel} đã chạm mốc mục tiêu (${targetChem10}đ). Hãy khóa điểm Phần III & giữ lịch ôn chống quên.`;
  } else if (
    requiredGainPerWeek > sustainableGainPerWeek
    || chemGap10 >= 2.0
    || (daysUntilExam <= 30 && chemGap10 >= 0.5)
  ) {
    paceStatus = 'Cần tăng tốc';
    paceTone = 'warn';
    paceAdvice = `Đang thấp hơn mục tiêu ${chemGap10} điểm ${subjectLabel} (cần tăng ~${requiredGainPerWeek}đ/tuần trong ${weeksUntilExam} tuần tới). Hệ thống ưu tiên các chuyên đề trọng số cao nhất của đề 2025–2026.`;
  }

  // Lấy chiến lược AI đã lưu (nếu học sinh đã kích hoạt theo nguyện vọng) + chuyên đề yếu từ khảo sát đầu vào
  const savedStrategy = getSavedAiStrategy(uid);
  const aiBoostTopicIds = new Set(
    (savedStrategy?.diagnosedTopics || []).slice(0, 3).map((t) => t.id),
  );
  const surveyWeakTopicIds = new Set(
    (learnerProfile?.weakTopicIds || []).filter(Boolean),
  );

  // Phân loại và chấm điểm ưu tiên cho từng chương Hóa học / KHTN
  const chapterViewById = Object.fromEntries(
    (chapters || []).map((c) => [c.chapter.id, c]),
  );

  const enrichedChapters = (chapters || []).map((c, idx) => {
    const chId = c.chapter.id;
    const dagMeta = getChapterMeta(chId);
    const isAiBoosted = aiBoostTopicIds.has(chId);
    const isSurveyWeak = surveyWeakTopicIds.has(chId);
    const weightInfo = dagMeta
      ? {
          questionsInExam: dagMeta.questionsInExam,
          weightLabel: dagMeta.weightLabel,
          priorityWeight: Math.min(10, Math.max(5, Math.round((dagMeta.examWeight || 8) / 1.4))),
        }
      : (CHAPTER_EXAM_WEIGHTS[chId] || {
          questionsInExam: '1–2 câu',
          weightLabel: 'Chuyên đề nền tảng',
          priorityWeight: 7,
        });
    const answers = c.summary?.answers || 0;
    const correct = c.summary?.correct || 0;
    const accuracyPct = answers > 0 ? Math.round((correct / answers) * 100) : 0;
    const masteryPct = c.mastery?.score ?? 0;
    /* % hoàn thành phản ánh mức làm chủ thật (không tính 0/20 câu sai là 100% hoàn thành) */
    const completionPct = answers === 0 ? 0 : Math.min(100, Math.round(masteryPct));
    const wrongDue = dueByTopic[chId] || 0;
    const adaptiveDetour = detectAdaptiveDetour(chId, chapterViewById);

    // Trạng thái dễ hiểu cho học sinh — đồng nhất ngưỡng 80% / ≥5 câu với roadmapEngine.js
    let studentStatus = 'Chưa học';
    let studentTone = 'muted';
    let groupKey = 'priority'; // 'priority' | 'learning' | 'mastered'

    if (answers === 0) {
      studentStatus = isSurveyWeak
        ? 'Ưu tiên từ khảo sát'
        : (isAiBoosted ? 'Chiến lược AI ưu tiên' : 'Chưa bắt đầu');
      studentTone = (isSurveyWeak || isAiBoosted) ? 'info' : 'muted';
      groupKey = 'priority';
    } else if (c.review?.isDue) {
      studentStatus = c.review.overdueDays > 0 ? `Quá hạn ôn ${c.review.overdueDays} ngày` : 'Đến hạn ôn chống quên';
      studentTone = 'warn';
      groupKey = 'priority';
    } else if (masteryPct >= MASTERED_SCORE && answers >= MIN_ANSWERS) {
      studentStatus = 'Đã nắm vững';
      studentTone = 'ok';
      groupKey = 'mastered';
    } else if (accuracyPct < 60 || wrongDue >= 3) {
      studentStatus = 'Đang yếu · Cần ôn ngay';
      studentTone = 'err';
      groupKey = 'priority';
    } else {
      studentStatus = isSurveyWeak ? 'Đang vá theo khảo sát' : (isAiBoosted ? 'Trọng tâm AI đề xuất' : 'Đang luyện tập');
      studentTone = 'info';
      groupKey = 'learning';
    }

    // Điểm ưu tiên để xếp lịch tự động (chương trọng số cao + quá hạn ôn + khảo sát yếu + AI đề xuất + đang yếu lên đầu)
    const urgencyScore =
      weightInfo.priorityWeight * 10
      + (100 - masteryPct) * 0.65
      + wrongDue * 12
      + (c.review?.isDue ? 28 + Math.min(20, c.review.overdueDays || 0) : 0)
      + (answers === 0 ? 18 : 0)
      + (isSurveyWeak ? 38 : 0)
      + (isAiBoosted ? 35 : 0);

    return {
      ...c,
      dagMeta,
      adaptiveDetour,
      isSurveyWeak,
      orderIndex: idx + 1,
      questionsInExam: weightInfo.questionsInExam,
      weightLabel: weightInfo.weightLabel,
      answers,
      correct,
      accuracyPct,
      masteryPct,
      completionPct,
      wrongDue,
      studentStatus,
      studentTone,
      groupKey,
      urgencyScore,
    };
  });

  // Sắp xếp chương cần ưu tiên nhất lên đầu, đồng thời TÔN TRỌNG GỐC TIÊN QUYẾT DAG
  const rawUrgency = [...enrichedChapters]
    .filter((c) => c.chapter.bank !== false)
    .sort((a, b) => b.urgencyScore - a.urgencyScore);

  const enrichedById = new Map(enrichedChapters.map((c) => [c.chapter.id, c]));
  const sortedByUrgency = [];
  const placedIds = new Set();
  for (const ch of rawUrgency) {
    const detourId = ch.adaptiveDetour?.rootId;
    if (detourId && !placedIds.has(detourId)) {
      const rootItem = enrichedById.get(detourId);
      if (rootItem && rootItem.groupKey !== 'mastered') {
        sortedByUrgency.push(rootItem);
        placedIds.add(detourId);
      }
    }
    if (!placedIds.has(ch.chapter.id)) {
      sortedByUrgency.push(ch);
      placedIds.add(ch.chapter.id);
    }
  }

  const primaryChapter = rawUrgency[0] || enrichedChapters[0] || null;

  // Khi ở trạng thái "Cần tăng tốc", tự động tăng số câu luyện mỗi phiên từ 10 lên 15 câu
  const isAccelerating = paceStatus === 'Cần tăng tốc';
  const recommendedQuestionsPerSession = isAccelerating ? 15 : 10;
  const isPrimaryAiBoosted = primaryChapter ? aiBoostTopicIds.has(primaryChapter.chapter.id) : false;

  // 1 Hành động chính nổi bật duy nhất trên màn hình
  const primaryAction = primaryChapter
    ? {
        chapterId: primaryChapter.chapter.id,
        chapterName: primaryChapter.chapter.name,
        mode: primaryChapter.wrongDue >= 3 ? 'review' : 'fresh',
        buttonLabel: primaryChapter.wrongDue >= 3
          ? `Ôn ngay ${primaryChapter.wrongDue} câu hay sai`
          : (isPrimaryAiBoosted ? 'Luyện chuyên đề mục tiêu' : 'Luyện tập ngay'),
        headline: isPrimaryAiBoosted
          ? `Chuyên đề chiến lược AI đề xuất: ${primaryChapter.chapter.name}`
          : (primaryChapter.answers === 0
            ? `Bắt đầu chuyên đề trọng tâm: ${primaryChapter.chapter.name}`
            : primaryChapter.wrongDue >= 3
              ? `Xử lý ${primaryChapter.wrongDue} câu sai ở chuyên đề ${primaryChapter.chapter.name}`
              : `Tăng tốc chuyên đề ${primaryChapter.chapter.name} (Hiện đạt ${primaryChapter.masteryPct}%)`),
        subline: isPrimaryAiBoosted
          ? `Mục tiêu bứt phá theo nguyện vọng ${activeAsp?.school?.code || 'ĐH'} · Làm ${recommendedQuestionsPerSession} câu để tiến gần điểm chuẩn`
          : `${primaryChapter.weightLabel} (${primaryChapter.questionsInExam}) · Làm ${recommendedQuestionsPerSession} câu để nâng khoảng +0.25đ dự đoán`,
      }
    : null;

  // Sinh lộ trình theo mốc: Tháng -> Tuần -> Ngày (4 tuần tới, đáp ứng quỹ giờ học thật + DAG)
  const weeklyMinutes = Math.round(schedule.weeklyFreeHours * 60);
  const studySlotsPerWeek = schedule.weeklyFreeHours >= 7 ? 3 : (schedule.weeklyFreeHours < 3.5 ? 1 : 2);
  const sessionsPerWeek = studySlotsPerWeek + 2; // study slots + ngày ôn lỗi sai + cuối tuần tổng ôn/thi thử
  const scoreStepPerWeek = chemGap10 > 0
    ? Math.round((chemGap10 / Math.min(8, weeksUntilExam)) * 100) / 100
    : 0.15;

  const subjectChapterIdSet = new Set(enrichedChapters.map((c) => c.chapter.id));
  const subjectDueTotal = Object.entries(dueByTopic || {}).reduce((acc, [tid, cnt]) => {
    if (subjectChapterIdSet.has(tid) || getChapterMeta(tid)?.subject === activeSubjectKey) {
      return acc + (Number(cnt) || 0);
    }
    return acc;
  }, 0);

  const milestones = [1, 2, 3, 4].map((weekNum) => {
    const baseOffset = (weekNum - 1) * studySlotsPerWeek;
    const poolLen = Math.max(1, sortedByUrgency.length);
    const picks = Array.from({ length: studySlotsPerWeek }, (_, k) => sortedByUrgency[(baseOffset + k) % poolLen]);
    const pickA = picks[0] || null;
    const expectedChemScore = Math.min(
      10,
      Math.round((predictedChem10 + scoreStepPerWeek * weekNum) * 100) / 100,
    );

    const studyDayLabels = studySlotsPerWeek === 1
      ? ['Thứ 2 – Thứ 4']
      : studySlotsPerWeek === 3
        ? ['Thứ 2 & Thứ 3', 'Thứ 4', 'Thứ 5']
        : ['Thứ 2 & Thứ 3', 'Thứ 4 & Thứ 5'];

    const days = picks.map((pk, idx) => ({
      dayLabel: studyDayLabels[idx] || `Buổi ${idx + 1}`,
      type: 'study',
      actionType: 'practice',
      title: pk
        ? (idx === 0
          ? `Học trọng tâm & luyện ${recommendedQuestionsPerSession} câu: ${pk.chapter.name}`
          : `Luyện phân loại NB → TH → VD: ${pk.chapter.name}`)
        : 'Luyện chuyên đề trọng tâm',
      chapterId: pk?.chapter?.id || null,
      questionCount: recommendedQuestionsPerSession,
      badge: pk?.questionsInExam || '2–3 câu đề thi',
    }));

    days.push(
      {
        dayLabel: 'Thứ 6',
        type: 'review',
        actionType: 'review',
        title: `Ngày ôn lại Sổ lỗi sai ${subjectLabel} & Thẻ ghi nhớ chống quên`,
        chapterId: pickA?.chapter?.id || null,
        questionCount: Math.max(10, subjectDueTotal || 10),
        badge: 'Ôn lỗi sai',
      },
      {
        dayLabel: 'Cuối tuần',
        type: 'mock',
        actionType: weekNum % 2 === 0 ? 'diagnostic' : 'practice',
        title: weekNum % 2 === 0
          ? `Làm 1 đề kiểm tra tổng hợp ${subjectLabel} chuẩn ${activeExam.name} (25 câu)`
          : 'Hệ thống hóa công thức & làm 15 câu vận dụng tổng hợp',
        chapterId: pickA?.chapter?.id || null,
        questionCount: weekNum % 2 === 0 ? 25 : 15,
        badge: weekNum % 2 === 0 ? 'Thi thử định kỳ' : 'Tổng ôn tuần',
      },
    );

    return {
      weekNum,
      title: `Tuần ${weekNum}`,
      phaseLabel: weekNum === 1
        ? 'Xây gốc DAG & Xử lý chương yếu nhất'
        : weekNum === 2
          ? 'Bứt phá chuyên đề trọng số cao'
          : weekNum === 3
            ? 'Nâng cấp câu hỏi Thông hiểu – Vận dụng'
            : 'Luyện đề chuẩn cấu trúc & Về đích',
      expectedChemScore,
      sessionsPerWeek,
      weeklyMinutes,
      days,
    };
  });

  // Gom nhóm câu sai theo từng chương cho Sổ lỗi sai (chỉ môn đang chọn)
  const wrongByChapter = enrichedChapters
    .filter((c) => c.wrongDue > 0 || (c.answers > c.correct))
    .map((c) => ({
      chapterId: c.chapter.id,
      chapterName: c.chapter.name,
      wrongCount: Math.max(c.wrongDue, c.answers - c.correct),
      dueCount: c.wrongDue,
      accuracyPct: c.accuracyPct,
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount);

  // Trích xuất chi tiết từng câu hỏi CHƯA KHẮC PHỤC thuộc ĐÚNG MÔN đang chọn
  const belongsToActiveSubject = (topicId, explicitSubj = null) => {
    if (explicitSubj && SUBJECT_META[explicitSubj]) return explicitSubj === activeSubjectKey;
    if (topicId && subjectChapterIdSet.has(topicId)) return true;
    const meta = getChapterMeta(topicId);
    if (meta?.subject) return meta.subject === activeSubjectKey;
    const inf = inferSubjectFromTopicId(topicId);
    if (inf?.id) return inf.id === activeSubjectKey;
    return activeSubjectKey === 'hoa';
  };

  const qErrorMap = new Map();
  (events || []).forEach((ev) => {
    if (!ev || !ev.qid) return;
    const qidStr = String(ev.qid);
    if (/^(?:lc-|cp-)/i.test(qidStr)) return;
    if (!belongsToActiveSubject(ev.topicId)) return;
    const at = Number(ev.at) || 0;
    const prev = qErrorMap.get(qidStr) || {
      qid: qidStr,
      topicId: ev.topicId || '',
      wrongTimes: 0,
      rightTimes: 0,
      lastAt: 0,
      lastOk: null,
    };
    const isOk = typeof ev.correct === 'boolean' ? ev.correct : ev.ok;
    if (isOk === false) prev.wrongTimes += 1;
    else if (isOk === true) prev.rightTimes += 1;
    if (at >= prev.lastAt) {
      prev.lastAt = at;
      prev.lastOk = isOk === true;
    }
    if (!prev.topicId && ev.topicId) prev.topicId = ev.topicId;
    qErrorMap.set(qidStr, prev);
  });

  // Giữ câu còn cần ôn (đồng nhất với reviewQueue: lần gần nhất sai HOẶC số lần đúng < số lần sai)
  const unresolvedFromEvents = [...qErrorMap.values()]
    .filter((item) => item.wrongTimes > 0 && (item.lastOk === false || item.rightTimes < item.wrongTimes))
    .map((item) => {
      const p50 = lookupPractice50Question(item.qid, item.topicId);
      const rawQ = p50 ? null : builtinRawById(item.qid);
      const resolvedTopicId = item.topicId || p50?.topicId || rawQ?.topicId || '';
      const dagNode = getChapterMeta(resolvedTopicId);
      const resolvedTitle = dagNode?.name || chapterName(resolvedTopicId) || `Chuyên đề ${subjectLabel}`;
      const options = p50?.options || rawQ?.options || [];
      const correctIndex = p50
        ? (Number.isInteger(p50.correctIndex) ? p50.correctIndex : -1)
        : (rawQ ? (Number.isInteger(rawQ.correct) ? rawQ.correct : 0) : -1);
      const correctAnswer = p50?.correctAnswer ?? (rawQ?.options?.[rawQ.correct ?? 0] ?? null);
      return {
        qid: item.qid,
        topicId: resolvedTopicId,
        subjectKey: dagNode?.subject || activeSubjectKey,
        chapterTitle: resolvedTitle,
        wrongTimes: item.wrongTimes,
        rightTimes: item.rightTimes,
        lastAt: item.lastAt,
        q: p50?.q || rawQ?.q || `Câu hỏi luyện tập chuyên đề ${resolvedTitle}`,
        type: p50?.type || 'mcq',
        correctAnswer,
        correctIndex,
        distractors: options.filter((o) => o !== correctAnswer),
        options,
        explain: p50?.explain || rawQ?.explain || '',
        level: p50?.level || rawQ?.level || 'th',
      };
    });

  // Hợp nhất thêm câu sai chưa khắc phục từ WrongNotebook toàn app (VirtualExam / ExamJoin...) cùng môn
  const seenWrongQids = new Set(unresolvedFromEvents.map((x) => x.qid));
  const notebookExtras = (getWrongQuestions(uid) || [])
    .filter((w) => w && !w.mastered && w.question)
    .filter((w) => belongsToActiveSubject(w.question?.topic_id, w.subject))
    .filter((w) => !seenWrongQids.has(String(w.questionId || w.id)))
    .map((w) => {
      const qObj = w.question || {};
      const resolvedTopicId = qObj.topic_id || '';
      const dagNode = getChapterMeta(resolvedTopicId);
      const resolvedTitle = dagNode?.name || chapterName(resolvedTopicId) || w.examTitle || `Chuyên đề ${subjectLabel}`;
      const ansArr = Array.isArray(qObj.answers) ? qObj.answers : [];
      const options = ansArr.map((a) => a.content).filter(Boolean);
      const rightIdx = ansArr.findIndex((a) => a.is_correct);
      const correctAnswer = w.correctAnswerText || (rightIdx >= 0 ? ansArr[rightIdx].content : null);
      return {
        qid: String(w.questionId || w.id),
        topicId: resolvedTopicId,
        subjectKey: activeSubjectKey,
        chapterTitle: resolvedTitle,
        wrongTimes: Number(w.wrong_count) || 1,
        rightTimes: 0,
        lastAt: Date.parse(w.last_wrong_at || '') || 0,
        q: qObj.content || `Câu hỏi luyện tập ${resolvedTitle}`,
        type: w.questionType || qObj.type || 'mcq',
        correctAnswer,
        correctIndex: rightIdx,
        distractors: options.filter((o) => o !== correctAnswer),
        options,
        explain: qObj.explanation || '',
        level: qObj.difficulty || 'th',
      };
    });

  const wrongQuestionsList = [...unresolvedFromEvents, ...notebookExtras]
    .sort((a, b) => (b.lastAt - a.lastAt) || (b.wrongTimes - a.wrongTimes))
    .slice(0, 30);

  const resolvedTargetExamScore = (Number.isFinite(progress.targetScore) ? progress.targetScore : null)
    || (Number.isFinite(activeAsp?.targetScore) ? activeAsp.targetScore : null)
    || activeExam.defaultTarget
    || Math.round(examScale * 0.8);

  const blockBreakdown = effectiveBlock
    ? computeAdmissionBlockBreakdown({
        uid,
        blockCode: effectiveBlock,
        allEvents: events,
        targetScore30: examScale === 30 ? resolvedTargetExamScore : null,
        now,
      })
    : null;

  return {
    aspState,
    learnerProfile,
    activeExam,
    activeAsp,
    subjectKey: activeSubjectKey,
    subjectLabel,
    subjectMeta,
    trackSubjects,
    blockTrackInfo,
    blockBreakdown,
    isSubjectInAspirationBlock,
    suggestedSubjectForBlock,
    hasCustomSubjectTarget: Number.isFinite(Number(customSubTarget)),
    weightedExam,
    primaryDetour: primaryChapter?.adaptiveDetour || null,
    schedule,
    daysUntilExam,
    weeksUntilExam,
    requiredGainPerWeek,
    sustainableGainPerWeek,
    hasEvidence,
    predictedChem10: Number.isFinite(predictedChem10) ? predictedChem10 : 5.5,
    targetChem10: Number.isFinite(targetChem10) ? targetChem10 : 8.5,
    chemGap10: Number.isFinite(chemGap10) ? chemGap10 : 0,
    predictedSubject10: Number.isFinite(predictedChem10) ? predictedChem10 : 5.5,
    targetSubject10: Number.isFinite(targetChem10) ? targetChem10 : 8.5,
    subjectGap10: Number.isFinite(chemGap10) ? chemGap10 : 0,
    predictedExamScore: (Number.isFinite(progress.predictedScore) ? progress.predictedScore : null) ?? (hasEvidence && Number.isFinite(predictedChem10) ? Number((Math.round((predictedChem10 / 10) * examScale * 4) / 4).toFixed(2)) : null),
    targetExamScore: resolvedTargetExamScore,
    examScale: examScale || 30,
    elo: Number.isFinite(progress.elo) ? progress.elo : 1000,
    eloHistory: progress.eloHistory || [],
    paceStatus,
    paceTone,
    paceAdvice,
    isAccelerating,
    recommendedQuestionsPerSession,
    primaryAction,
    enrichedChapters,
    priorityChapters: enrichedChapters.filter((c) => c.groupKey === 'priority'),
    learningChapters: enrichedChapters.filter((c) => c.groupKey === 'learning'),
    masteredChapters: enrichedChapters.filter((c) => c.groupKey === 'mastered'),
    milestones,
    wrongByChapter,
    wrongQuestionsList,
    dueTotal: subjectDueTotal,
    allSubjectsDueTotal: dueTotal,
    cardsDue,
  };
}
