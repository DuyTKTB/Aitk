/* ============================================================
   wrongQuestionService.js — Đồng bộ câu hỏi sai từ MỌI nguồn
   ------------------------------------------------------------
   Nguồn ghi:
     1. ExamJoin.jsx (bài thi lớp học)
     2. VirtualExamRoom.jsx (phòng thi ảo THPT)
     3. PracticeRunner.jsx (luyện tập chuyên đề Lộ trình)
     4. Quiz.jsx (ôn tập nguyên tố)
   Nguồn đọc:
     1. WrongNotebook.jsx (Sổ tay lỗi sai)
     2. RoadmapPage.jsx Tab 3
   ============================================================ */
import { supabase } from './supabase.js';

export const WRONG_STORAGE_PREFIX = 'cs-wrong-notebook:';
export const WRONG_UPDATE_EVENT = 'cs-wrong-questions-update';

const keyOf = (uid) => `${WRONG_STORAGE_PREFIX}${uid || 'guest'}`;

export function inferSubjectFromTopicId(topicId = '') {
  const id = String(topicId || '').trim().toLowerCase();
  if (!id) return null;
  if (id.startsWith('ly-') || /^(dao-dong|song-co|dong-dien|quang-hoc|luong-tu|hat-nhan|dong-hoc|dong-luc|cac-dinh-luat|nhiet-hoc|dien-tich)/.test(id)) {
    return { id: 'ly', name: 'Vật lí' };
  }
  if (id.startsWith('sinh-') || /^(di-truyen|sinh-hoc|bien-di|ung-dung-di-truyen|tien-hoa|sinh-thai|te-bao|thuc-vat|dong-vat)/.test(id)) {
    return { id: 'sinh', name: 'Sinh học' };
  }
  if (/^c(10|11|12)-/.test(id)) {
    return { id: 'hoa', name: 'Hóa học' };
  }
  return null;
}

export function getWrongQuestions(uid) {
  try {
    const raw = localStorage.getItem(keyOf(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWrongQuestions(uid, list) {
  try {
    const lsKey = keyOf(uid);
    localStorage.setItem(lsKey, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(WRONG_UPDATE_EVENT, { detail: { uid: uid || 'guest', count: list.length } }));
    window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
  } catch (e) {
    console.warn('[wrongQuestionService] save error:', e);
  }
}

/**
 * Ghi nhận danh sách câu trả lời sai từ bất kỳ bài thi nào
 * @param {string} uid - User ID
 * @param {Array} items - Mảng { question, userPicked, isCorrect, examTitle, source, topicId, subject, subjectName }
 */
export function recordWrongAnswers(uid, items = []) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const effectiveUid = uid || 'guest';
  const wrongOnly = items.filter((it) => it && it.isCorrect === false && it.question);
  if (wrongOnly.length === 0) return [];

  const existing = getWrongQuestions(effectiveUid);
  const map = new Map(existing.map((item) => [String(item.questionId || item.id), item]));

  const now = new Date().toISOString();

  wrongOnly.forEach((it) => {
    const q = it.question;
    const qid = String(q.id || q.questionId || `${it.examTitle || 'exam'}_${(q.content || q.q || '').slice(0, 30)}`);
    const prev = map.get(qid);
    const resolvedTopicId = q.topic_id || q.topicId || it.topicId || '';
    const inferred = inferSubjectFromTopicId(resolvedTopicId);

    const explicitSubj = it.subject || q.subject || inferred?.id || null;
    const titleLower = String(it.examTitle || '').toLowerCase();
    const subjId = explicitSubj
      || (titleLower.includes('vật lí') || titleLower.includes('vật lý') ? 'ly'
      : titleLower.includes('sinh học') ? 'sinh'
      : 'hoa');
    const subjName = it.subjectName
      || q.subjectName
      || inferred?.name
      || (subjId === 'ly' ? 'Vật lí' : subjId === 'sinh' ? 'Sinh học' : 'Hóa học');

    const qType = q.type || (Array.isArray(q.statements) ? 'true_false' : (q.answer != null && !Array.isArray(q.options) ? 'short_answer' : 'mcq'));

    let normalizedAnswers = [];
    let correctAnswer = q.correct ?? q.correctIndex;
    let correctAnswerText = '';

    if (qType === 'true_false' && Array.isArray(q.statements)) {
      normalizedAnswers = q.statements.map((st, idx) => {
        const letter = st.letter || st.key || String.fromCharCode(97 + idx);
        return {
          id: `${qid}_st_${letter}`,
          label: `${letter})`,
          content: `${st.text || st.statement || ''} → ${st.isTrue ? 'Đúng' : 'Sai'}`,
          is_correct: Boolean(st.isTrue),
        };
      });
      correctAnswerText = q.statements
        .map((st, idx) => `${st.letter || st.key || String.fromCharCode(97 + idx)}:${st.isTrue ? 'Đ' : 'S'}`)
        .join(' · ');
      correctAnswer = correctAnswerText;
    } else if (qType === 'short_answer') {
      correctAnswerText = `${q.answer ?? q.correctAnswer ?? ''}${q.unit ? ` ${q.unit}` : ''}`.trim();
      correctAnswer = correctAnswerText;
      normalizedAnswers = correctAnswerText
        ? [{ id: `${qid}_sa_ans`, label: 'Đáp án', content: correctAnswerText, is_correct: true }]
        : [];
    } else if (Array.isArray(q.options)) {
      normalizedAnswers = q.options.map((opt, idx) => ({
        id: `${qid}_opt_${idx}`,
        label: String.fromCharCode(65 + idx),
        content: typeof opt === 'string' ? opt : (opt.text || opt.content || ''),
        is_correct: idx === (q.correct ?? q.correctIndex),
      }));
      const rightOpt = normalizedAnswers.find((a) => a.is_correct);
      correctAnswerText = rightOpt ? rightOpt.content : '';
    } else {
      normalizedAnswers = q.answers || [];
    }

    const updatedItem = {
      id: prev?.id || `local_wrong_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      questionId: qid,
      wrong_count: (prev?.wrong_count || 0) + 1,
      mastered: false,
      last_wrong_at: now,
      source: it.source || prev?.source || 'exam',
      examTitle: it.examTitle || prev?.examTitle || 'Bài kiểm tra',
      subject: subjId,
      questionType: qType,
      question: {
        id: qid,
        type: qType,
        content: q.content || q.q || '',
        explanation: q.explanation || q.explain || '',
        difficulty: q.difficulty || q.level || 'medium',
        topic_id: resolvedTopicId || 'c12-ester',
        subject: subjId,
        statements: qType === 'true_false' ? (q.statements || []) : undefined,
        shortAnswer: qType === 'short_answer' ? correctAnswerText : undefined,
        exam: {
          id: it.examId || 'local',
          title: it.examTitle || 'Bài thi',
          subject: { name: subjName, id: subjId },
        },
        answers: normalizedAnswers,
      },
      userPicked: it.userPicked,
      correctAnswer,
      correctAnswerText,
    };

    map.set(qid, updatedItem);
  });

  const nextList = [...map.values()].sort((a, b) => new Date(b.last_wrong_at).getTime() - new Date(a.last_wrong_at).getTime());
  saveWrongQuestions(effectiveUid, nextList);

  // Thử đồng bộ ngầm với Supabase nếu có mạng và có uid đăng nhập
  if (supabase && uid) {
    try {
      wrongOnly.forEach((it) => {
        if (it.question?.id && typeof it.question.id === 'number') {
          supabase.from('wrong_questions').upsert({
            user_id: uid,
            question_id: it.question.id,
            mastered: false,
            last_wrong_at: now,
          }, { onConflict: 'user_id,question_id' }).then(() => {}).catch(() => {});
        }
      });
    } catch { /* ignore offline */ }
  }

  return nextList;
}

/**
 * Đánh dấu đã khắc phục (mastered = true) cho các câu hỏi học sinh vừa trả lời đúng lại
 * → Đồng bộ 2 chiều giữa PracticeRunner / Sổ sai Lộ trình và WrongNotebook toàn app.
 */
export function markWrongQuestionsMasteredByIds(uid, qids = []) {
  if (!Array.isArray(qids) || qids.length === 0) return [];
  const effectiveUid = uid || 'guest';
  const idSet = new Set(qids.map((x) => String(x)));
  const existing = getWrongQuestions(effectiveUid);
  let changed = false;
  const nextList = existing.map((item) => {
    const key = String(item.questionId || item.id);
    if (idSet.has(key) && !item.mastered) {
      changed = true;
      return { ...item, mastered: true, mastered_at: new Date().toISOString() };
    }
    return item;
  });
  if (changed) {
    saveWrongQuestions(effectiveUid, nextList);
    if (supabase && uid) {
      try {
        qids.forEach((id) => {
          if (typeof id === 'number' || /^\d+$/.test(String(id))) {
            supabase.from('wrong_questions')
              .update({ mastered: true })
              .eq('user_id', uid)
              .eq('question_id', Number(id))
              .then(() => {}).catch(() => {});
          }
        });
      } catch { /* ignore offline */ }
    }
  }
  return nextList;
}

export function markQuestionMastered(uid, idOrQid) {
  if (!uid) return;
  const list = getWrongQuestions(uid);
  const next = list.map((item) => {
    if (item.id === idOrQid || item.questionId === idOrQid || item.question?.id === idOrQid) {
      return { ...item, mastered: true, masteredAt: new Date().toISOString() };
    }
    return item;
  });
  saveWrongQuestions(uid, next);
}

export function removeWrongQuestion(uid, idOrQid) {
  if (!uid) return;
  const list = getWrongQuestions(uid);
  const next = list.filter((item) => item.id !== idOrQid && item.questionId !== idOrQid && item.question?.id !== idOrQid);
  saveWrongQuestions(uid, next);
}
