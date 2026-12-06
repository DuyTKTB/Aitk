/* ============================================================
   PracticeRunner.jsx — PHÒNG LUYỆN TẬP 50 CÂU CHUẨN GDPT 2026
   ------------------------------------------------------------
   • Hỗ trợ đầy đủ 3 định dạng đề thi Bộ GD&ĐT 2026:
       - Phần I  : Trắc nghiệm 4 lựa chọn (mcq)
       - Phần II : Đúng / Sai 4 ý a, b, c, d (true_false — chấm điểm chuẩn Bộ)
       - Phần III: Trả lời ngắn (short_answer — hỗ trợ dấu phẩy/chấm & dung sai)
   • Đủ 4 tầng nhận thức: Nhận biết · Thông hiểu · Vận dụng · Nâng cao (VDC)
   • Tích hợp ảnh & sơ đồ minh họa (QuestionIllustration) + MathText LaTeX
   • Bài giải chi tiết từng bước + công thức trọng tâm + mẹo tránh bẫy
   • Bộ lọc mức độ, dạng câu, số câu (10 / 25 / 50) & bảng nhảy nhanh 1..50
   ============================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadReviewQuestions, loadQuestionsByIds } from '../../lib/roadmapEvidence.js';
import { readStore, saveSession, sessionsToEvents } from '../../lib/roadmapStore.js';
import { masteryOf, questionStats, reviewQueue, summarizeEvents } from '../../lib/roadmapEngine.js';
import { LEVEL_META } from '../../data/roadmapExercises.js';
import { build50QuestionPack } from '../../data/roadmapPractice50Engine.js';
import { recordWrongAnswers } from '../../lib/wrongQuestionService.js';
import { recordActivity } from '../../lib/progress.js';
import { recordGamificationResult } from '../../hooks/useGamification.js';
import MathText from '../MathText.jsx';
import QuestionIllustration from './QuestionIllustration.jsx';
import { IconClose, IconPin, IconBook, IconBulb, IconTrophy } from '../Icons.jsx';

const fmtTimer = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

function normalizeShortAns(raw = '') {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/,/g, '.');
}

function checkShortAnswer(userRaw, q) {
  const uNorm = normalizeShortAns(userRaw);
  if (!uNorm) return false;
  const accepted = Array.isArray(q.accepted) && q.accepted.length ? q.accepted : [q.answer];
  for (const acc of accepted) {
    const aNorm = normalizeShortAns(acc);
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

function scoreTrueFalseRubric(correctSubCount) {
  if (correctSubCount >= 4) return 1.0;
  if (correctSubCount === 3) return 0.5;
  if (correctSubCount === 2) return 0.25;
  if (correctSubCount === 1) return 0.1;
  return 0;
}

const TYPE_META = {
  mcq: { label: 'Trắc nghiệm', short: 'TN' },
  true_false: { label: 'Đúng / Sai (4 ý)', short: 'Đ/S' },
  short_answer: { label: 'Trả lời ngắn', short: 'TLN' },
};

export default function PracticeRunner({
  chapterId,
  chapterName,
  lesson = null,
  uid,
  onDone,
  onClose,
  onAi,
  mode = 'fresh',
  size = 50,
  level = 'all',
}) {
  const [state, setState] = useState('loading');
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState(null);
  const [idx, setIdx] = useState(0);

  /* Bộ lọc động ngay trong phòng luyện */
  const [activeLevel, setActiveLevel] = useState(level || 'all');
  const [activeType, setActiveType] = useState('all'); // 'all' | 'mcq' | 'true_false' | 'short_answer'
  const [activeSize, setActiveSize] = useState(size >= 50 ? 50 : size);

  /* Trạng thái trả lời từng câu (Map theo qIndex để nhảy tự do 1..50!) */
  const [answerMap, setAnswerMap] = useState({});
  /* Trạng thái tạm cho Đúng/Sai & Trả lời ngắn trước khi bấm Kiểm tra */
  const [tfDraft, setTfDraft] = useState({}); // { 0: true, 1: false, ... }
  const [saDraft, setSaDraft] = useState('');

  const [result, setResult] = useState(null);
  const [priorStats, setPriorStats] = useState({});
  const [beforeScore, setBeforeScore] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [confirmClose, setConfirmClose] = useState(false);

  const startedAt = useRef(Date.now());
  const alive = useRef(true);
  const saved = useRef(false);
  const runId = useRef(0);

  /* Bộ 50 câu gốc của bài/chương (dùng để đếm số lượng theo mức & dạng) */
  const fullPack = useMemo(() => {
    if (!chapterId) return { questions: [], stats: { total: 0, byType: {}, byLevel: {} } };
    return build50QuestionPack(chapterId, lesson);
  }, [chapterId, lesson]);

  const load = useCallback((customIds = null) => {
    runId.current += 1;
    const myRun = runId.current;
    setState('loading');
    setError(null);
    setIdx(0);
    setAnswerMap({});
    setTfDraft({});
    setSaDraft('');
    setResult(null);
    setConfirmClose(false);
    setElapsedSec(0);
    saved.current = false;
    startedAt.current = Date.now();

    const sessions = readStore(uid).sessions || [];
    const events = sessionsToEvents(sessions);
    const stats = questionStats(events);
    setPriorStats(stats);
    const before = summarizeEvents(events)[chapterId];
    setBeforeScore(masteryOf(before).score);

    if (Array.isArray(customIds) && customIds.length) {
      const idSet = new Set(customIds.map(String));
      const localMatches = fullPack.questions.filter((item) => idSet.has(String(item.id)));
      if (localMatches.length > 0) {
        setQuestions(localMatches);
        startedAt.current = Date.now();
        setState('run');
        return;
      }
      loadQuestionsByIds(customIds)
        .then((r) => {
          if (!alive.current || myRun !== runId.current) return;
          if (!r.questions.length) { setState('empty'); return; }
          setQuestions(r.questions);
          startedAt.current = Date.now();
          setState('run');
        })
        .catch((e) => {
          if (!alive.current || myRun !== runId.current) return;
          setError(e?.message || 'Lỗi tải câu ôn lại');
          setState('error');
        });
      return;
    }

    if (mode === 'review') {
      const queue = reviewQueue(stats, { topicId: chapterId, limit: activeSize });
      loadReviewQuestions(chapterId, { wrongIds: queue.map((x) => x.qid), limit: activeSize, level: activeLevel })
        .then((r) => {
          if (!alive.current || myRun !== runId.current) return;
          if (!r.questions.length) { setState('empty'); return; }
          setQuestions(r.questions);
          startedAt.current = Date.now();
          setState('run');
        })
        .catch((e) => {
          if (!alive.current || myRun !== runId.current) return;
          setError(e?.message || 'Lỗi không xác định');
          setState('error');
        });
      return;
    }

    /* Chế độ fresh: dùng kho 50 câu chuẩn GDPT 2026 */
    let pool = fullPack.questions.slice();
    if (activeLevel && activeLevel !== 'all') {
      pool = pool.filter((item) => (item.level || item.difficulty) === activeLevel);
    }
    if (activeType && activeType !== 'all') {
      pool = pool.filter((item) => (item.type || 'mcq') === activeType);
    }
    if (!pool.length) {
      setQuestions([]);
      setState('empty');
      return;
    }

    /* Nếu chọn 10 hoặc 25 câu và không lọc dạng: lấy đều cả MCQ + Đúng/Sai + Trả lời ngắn */
    let selected = pool;
    if (activeSize < pool.length) {
      if (activeType === 'all') {
        const mcqs = pool.filter((x) => (x.type || 'mcq') === 'mcq');
        const tfs = pool.filter((x) => x.type === 'true_false');
        const sas = pool.filter((x) => x.type === 'short_answer');
        const tfTake = activeSize >= 25 ? Math.min(4, tfs.length) : Math.min(2, tfs.length);
        const saTake = activeSize >= 25 ? Math.min(4, sas.length) : Math.min(2, sas.length);
        const mcqTake = Math.max(0, activeSize - tfTake - saTake);
        selected = [...mcqs.slice(0, mcqTake), ...tfs.slice(0, tfTake), ...sas.slice(0, saTake)];
      } else {
        selected = pool.slice(0, activeSize);
      }
    }

    setQuestions(selected);
    startedAt.current = Date.now();
    setState('run');
  }, [chapterId, mode, activeSize, activeLevel, activeType, uid, fullPack]);

  useEffect(() => {
    alive.current = true;
    load();
    return () => { alive.current = false; };
  }, [load]);

  /* Reset draft mỗi khi nhảy sang câu khác */
  useEffect(() => {
    setTfDraft({});
    setSaDraft('');
  }, [idx]);

  /* Đồng hồ đếm thời gian làm bài */
  useEffect(() => {
    if (state !== 'run') return undefined;
    const t = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [state]);

  const q = questions[idx] || null;
  const qType = q?.type || 'mcq';
  const curAns = answerMap[idx] || null;
  const answeredCount = Object.keys(answerMap).length;

  /* 1. Xử lý chọn đáp án MCQ */
  const pickMcq = useCallback((optionIndex) => {
    if (curAns || !q || (q.type || 'mcq') !== 'mcq') return;
    const ok = optionIndex === q.correct;
    setAnswerMap((prev) => ({
      ...prev,
      [idx]: { qid: q.id, type: 'mcq', ok, score: ok ? 1 : 0, picked: optionIndex },
    }));
  }, [curAns, q, idx]);

  /* 2. Xử lý chấm Đúng / Sai 4 ý */
  const submitTrueFalse = useCallback(() => {
    if (curAns || !q || q.type !== 'true_false') return;
    const sts = q.statements || [];
    if (sts.some((_, si) => typeof tfDraft[si] !== 'boolean')) return;
    let rightSubs = 0;
    sts.forEach((s, si) => {
      if (tfDraft[si] === Boolean(s.isTrue)) rightSubs += 1;
    });
    const earned = scoreTrueFalseRubric(rightSubs);
    const ok = rightSubs === sts.length;
    setAnswerMap((prev) => ({
      ...prev,
      [idx]: {
        qid: q.id,
        type: 'true_false',
        ok,
        partial: rightSubs > 0 && rightSubs < sts.length,
        rightSubs,
        totalSubs: sts.length,
        score: earned,
        picked: { ...tfDraft },
      },
    }));
  }, [curAns, q, idx, tfDraft]);

  /* 3. Xử lý chấm Trả lời ngắn */
  const submitShortAnswer = useCallback(() => {
    if (curAns || !q || q.type !== 'short_answer') return;
    if (!saDraft.trim()) return;
    const ok = checkShortAnswer(saDraft, q);
    setAnswerMap((prev) => ({
      ...prev,
      [idx]: {
        qid: q.id,
        type: 'short_answer',
        ok,
        score: ok ? 1 : 0,
        picked: saDraft.trim(),
      },
    }));
  }, [curAns, q, idx, saDraft]);

  /* Hoàn thành & nộp phiên luyện */
  const finishSession = useCallback(() => {
    if (saved.current) return;
    saved.current = true;
    const answersArr = questions.map((item, i) => answerMap[i] || { qid: item.id, ok: false, score: 0, picked: null });
    const correct = answersArr.filter((a) => a.ok).length;
    const earnedPoints = Number(answersArr.reduce((acc, a) => acc + (a.score || 0), 0).toFixed(2));
    const durationMs = Date.now() - startedAt.current;

    const rec = saveSession(uid, {
      topicId: chapterId,
      total: questions.length,
      correct,
      durationMs,
      source: mode === 'review' ? 'review' : 'practice',
      answers: answersArr.map((a) => ({ qid: a.qid, ok: a.ok })),
    });

    try {
      const wrongItems = questions
        .map((item, i) => {
          const a = answersArr[i];
          return {
            question: item,
            userPicked: a ? a.picked : null,
            isCorrect: a ? a.ok : false,
            examTitle: `Luyện 50 câu · ${chapterName || chapterId}`,
            examId: chapterId,
            source: `roadmap:${chapterId}`,
            topicId: chapterId,
          };
        })
        .filter((it) => !it.isCorrect);
      recordWrongAnswers(uid, wrongItems);
    } catch (err) {
      console.warn('[PracticeRunner] recordWrongAnswers error:', err);
    }

    try {
      recordActivity({ type: 'practice', title: `Luyện ${chapterName || chapterId}`, hash: 'roadmap', count: 1 });
      recordGamificationResult(uid, {
        correctCount: correct,
        wrongCount: Math.max(0, questions.length - correct),
      });
    } catch { /* ignore */ }

    const after = masteryOf(summarizeEvents(sessionsToEvents(readStore(uid).sessions))[chapterId]).score;
    setResult({ correct, earnedPoints, total: questions.length, durationMs, rec, before: beforeScore, after, answersArr });
    setState('done');
    onDone?.(rec);
  }, [questions, answerMap, uid, chapterId, chapterName, mode, beforeScore, onDone]);

  const goNext = useCallback(() => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      return;
    }
    finishSession();
  }, [idx, questions.length, finishSession]);

  /* Phím tắt: 1–4 chọn MCQ, Enter sang câu tiếp */
  useEffect(() => {
    if (state !== 'run') return undefined;
    const onKey = (e) => {
      if (confirmClose) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target && e.target.tagName;
      if (e.key === 'Enter' && (tag === 'BUTTON' || tag === 'A')) return;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (qType === 'mcq' && /^[1-4]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (q && i < (q.options || []).length) pickMcq(i);
      } else if (e.key === 'Enter' && curAns) {
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, confirmClose, q, qType, curAns, pickMcq, goNext]);

  const handleRequestClose = () => {
    if (state === 'run' && answeredCount > 0) {
      setConfirmClose(true);
      return;
    }
    onClose?.();
  };

  const delta = result && result.before !== null && result.after !== null
    ? result.after - result.before
    : null;

  const wrongIdsInSession = questions
    .filter((_, i) => answerMap[i] && !answerMap[i].ok)
    .map((item) => item.id);

  const lvMeta = q ? LEVEL_META[q.level || q.difficulty] : null;
  const qHistory = q ? priorStats[q.id] : null;
  const allTfPicked = qType === 'true_false' && (q?.statements || []).length > 0
    && (q.statements || []).every((_, si) => typeof tfDraft[si] === 'boolean');

  return (
    <div className="rm-practice rm-practice-50" style={{ position: 'relative' }}>
      {confirmClose && (
        <div className="rm-confirm-overlay" role="alertdialog" aria-modal="true" aria-label="Xác nhận thoát phiên luyện">
          <div className="rm-confirm-box">
            <p><b>Bạn đã làm {answeredCount}/{questions.length} câu</b></p>
            <small>Đóng ngay sẽ chưa ghi điểm phiên luyện này. Bạn muốn làm tiếp hay nộp kết quả hiện tại?</small>
            <div className="rm-confirm-actions">
              <button type="button" className="rm-btn" onClick={() => setConfirmClose(false)}>Làm tiếp</button>
              <button type="button" className="rm-btn primary" onClick={() => { setConfirmClose(false); finishSession(); }}>Nộp bài</button>
              <button type="button" className="rm-btn" onClick={onClose}>Thoát</button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER PHÒNG LUYỆN */}
      <div className="rm-practice-head ns9-practice-head">
        <div>
          <small>
            {mode === 'review' ? 'Ôn câu từng sai · ' : 'Phòng luyện tập chuẩn GDPT 2026 · '}
            {chapterName}
          </small>
          {state === 'run' && (
            <b>
              Câu {idx + 1} / {questions.length}
              <span className="p50-head-done-count"> · Đã trả lời {answeredCount}/{questions.length}</span>
            </b>
          )}
          {state === 'loading' && <b>Đang chuẩn bị bộ 50 câu ôn tập…</b>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {state === 'run' && answeredCount > 0 && (
            <button type="button" className="p50-finish-early-btn" onClick={finishSession}>
              Nộp bài ({answeredCount}/{questions.length})
            </button>
          )}
          {state === 'run' && (
            <span className="rm-session-timer ns9-timer-pill" aria-label="Thời gian đã làm">⏱ {fmtTimer(elapsedSec)}</span>
          )}
          <button type="button" className="rm-x ns9-quiz-exit-btn" onClick={handleRequestClose} aria-label="Đóng phần luyện tập" title="Quay lại">
            <IconClose size={18} />
          </button>
        </div>
      </div>

      {/* BỘ LỌC NGANG: MỨC ĐỘ (NB · TH · VD · NÂNG CAO) + DẠNG CÂU (TN · ĐÚNG/SAI · TRẢ LỜI NGẮN) + SỐ CÂU */}
      {mode === 'fresh' && state !== 'done' && (
        <div className="p50-filter-bar" aria-label="Bộ lọc bộ 50 câu ôn tập">
          <div className="p50-filter-row">
            <span className="p50-filter-lbl">Mức độ:</span>
            <div className="p50-pill-strip">
              {[
                { id: 'all', label: `Tất cả (${fullPack.stats.total})` },
                { id: 'nb', label: `Nhận biết (${fullPack.stats.byLevel?.nb || 0})` },
                { id: 'th', label: `Thông hiểu (${fullPack.stats.byLevel?.th || 0})` },
                { id: 'vd', label: `Vận dụng (${fullPack.stats.byLevel?.vd || 0})` },
                { id: 'vdc', label: `Nâng cao (${fullPack.stats.byLevel?.vdc || 0})` },
              ].map((lv) => (
                <button
                  key={lv.id}
                  type="button"
                  className={`p50-pill ${activeLevel === lv.id ? 'is-on' : ''} ${lv.id === 'vdc' ? 'is-vdc' : ''}`}
                  onClick={() => setActiveLevel(lv.id)}
                >
                  {lv.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p50-filter-row">
            <span className="p50-filter-lbl">Dạng bài:</span>
            <div className="p50-pill-strip">
              {[
                { id: 'all', label: 'Đủ 3 phần GDPT' },
                { id: 'mcq', label: `Trắc nghiệm (${fullPack.stats.byType?.mcq || 0})` },
                { id: 'true_false', label: `Đúng / Sai (${fullPack.stats.byType?.true_false || 0})` },
                { id: 'short_answer', label: `Trả lời ngắn (${fullPack.stats.byType?.short_answer || 0})` },
              ].map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  className={`p50-pill ${activeType === tp.id ? 'is-on-teal' : ''}`}
                  onClick={() => setActiveType(tp.id)}
                >
                  {tp.label}
                </button>
              ))}
            </div>

            <div className="p50-size-group">
              {[10, 25, 50].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`p50-size-btn ${activeSize === n ? 'is-on' : ''}`}
                  onClick={() => setActiveSize(n)}
                >
                  {n} câu
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* THANH TIẾN ĐỘ + BẢNG NHẢY NHANH 1..50 */}
      {state === 'run' && (
        <>
          <div className="rm-practice-progress" role="progressbar" aria-valuemin={1} aria-valuemax={questions.length} aria-valuenow={answeredCount}>
            <i style={{ width: `${(answeredCount / Math.max(1, questions.length)) * 100}%` }} />
          </div>
          <div className="ns9-q-dots p50-palette" aria-label="Bảng chọn nhanh câu hỏi">
            {questions.map((item, qIndex) => {
              const ans = answerMap[qIndex];
              const tShort = TYPE_META[item.type || 'mcq']?.short || 'TN';
              let dotCls = 'ns9-q-dot p50-dot';
              if (qIndex === idx) dotCls += ' is-cur';
              if (ans) {
                dotCls += ans.ok ? ' is-ok' : ans.partial ? ' is-partial' : ' is-bad';
              }
              return (
                <button
                  key={item.id || qIndex}
                  type="button"
                  className={dotCls}
                  onClick={() => setIdx(qIndex)}
                  title={`Câu ${qIndex + 1} · ${TYPE_META[item.type || 'mcq']?.label || 'Trắc nghiệm'}`}
                >
                  <span>{qIndex + 1}</span>
                  <small className="p50-dot-tag">{tShort}</small>
                </button>
              );
            })}
          </div>
        </>
      )}

      {state === 'loading' && (
        <div className="rm-skel-wrap" role="status" aria-live="polite">
          <span className="rm-skel" style={{ height: 18, width: '70%' }} />
          <span className="rm-skel" style={{ height: 120 }} />
          <span className="rm-skel" style={{ height: 44 }} />
          <span className="rm-skel" style={{ height: 44 }} />
          <span className="rm-hint">Đang nạp 50 câu hỏi &amp; sơ đồ minh họa…</span>
        </div>
      )}

      {state === 'error' && (
        <div className="rm-state err" role="alert">
          <b>Không tải được câu hỏi</b>
          <p>{error}</p>
          <button type="button" className="rm-btn" onClick={() => load()}>Thử lại</button>
        </div>
      )}

      {state === 'empty' && (
        <div className="rm-state">
          <b>{mode === 'review' ? 'Chưa có câu nào cần ôn ở chương này' : 'Không có câu hỏi khớp bộ lọc hiện tại'}</b>
          <p>Bấm đặt lại bộ lọc sang "Tất cả" để luyện trọn bộ 50 câu của bài học.</p>
          <div className="rm-quiz-foot">
            <button type="button" className="rm-btn primary" onClick={() => { setActiveLevel('all'); setActiveType('all'); setActiveSize(50); }}>
              Hiện đủ 50 câu
            </button>
          </div>
        </div>
      )}

      {/* THẺ CÂU HỎI HIỆN TẠI */}
      {state === 'run' && q && (
        <div className="rm-quiz ns9-quiz-card p50-quiz-card">
          <div className="rm-quiz-history ns9-quiz-meta-row">
            <span className={`p50-type-badge is-${qType}`}>
              {qType === 'true_false' ? 'Phần II · Đúng / Sai (4 ý)' : qType === 'short_answer' ? 'Phần III · Trả lời ngắn' : 'Phần I · Trắc nghiệm'}
            </span>
            {lvMeta && (
              <span className={`rm-badge tone-${lvMeta.tone} ns9-lv-pill`}>
                {lvMeta.label}
                {q.level === 'nb' ? ' · 5.0–6.5đ' : q.level === 'th' ? ' · 6.5–7.5đ' : q.level === 'vd' ? ' · 7.5–8.5đ' : q.level === 'vdc' ? ' · 8.5–10đ' : ''}
              </span>
            )}
            {q.tag && (
              <span className="ns9-q-skill-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <IconPin size={12} /> {q.tag}
              </span>
            )}
            {qHistory?.wrong > 0 && (
              <span className="rm-quiz-tag">↻ Từng sai {qHistory.wrong} lần</span>
            )}
          </div>

          {/* ĐỀ BÀI + ẢNH / SƠ ĐỒ MINH HỌA */}
          <div className="ns9-quiz-qbox">
            <div className="rm-quiz-q ns9-quiz-q">
              <MathText as="div">{q.q}</MathText>
            </div>
            {q.figure && <QuestionIllustration figure={q.figure} />}
          </div>

          {/* ── ĐỊNH DẠNG 1: TRẮC NGHIỆM 4 LỰA CHỌN ── */}
          {qType === 'mcq' && (
            <div className="rm-quiz-opts ns9-quiz-opts" role="radiogroup" aria-label="Chọn đáp án">
              {(q.options || []).map((text, i) => {
                const isPicked = curAns?.picked === i;
                const isRight = Boolean(curAns) && i === q.correct;
                const cls = 'rm-quiz-opt ns9-quiz-opt'
                  + (isPicked ? ' is-picked' : '')
                  + (isRight ? ' is-right' : '')
                  + (isPicked && i !== q.correct ? ' is-wrong' : '');
                return (
                  <button
                    key={i}
                    type="button"
                    className={cls}
                    role="radio"
                    aria-checked={isPicked}
                    onClick={() => pickMcq(i)}
                    disabled={Boolean(curAns)}
                  >
                    <span className="rm-quiz-key ns9-quiz-key">{String.fromCharCode(65 + i)}</span>
                    <span className="ns9-opt-txt"><MathText as="span">{text}</MathText></span>
                    {isRight && <span className="rm-quiz-mark ok" aria-hidden="true">✓ Đúng</span>}
                    {isPicked && i !== q.correct && <span className="rm-quiz-mark bad" aria-hidden="true">✕ Sai</span>}
                  </button>
                );
              })}
            </div>
          )}

          {/* ── ĐỊNH DẠNG 2: ĐÚNG / SAI 4 Ý a, b, c, d ── */}
          {qType === 'true_false' && (
            <div className="p50-tf-wrap">
              {(q.statements || []).map((st, si) => {
                const chosen = curAns ? curAns.picked?.[si] : tfDraft[si];
                const isSubCorrect = curAns ? chosen === Boolean(st.isTrue) : null;
                return (
                  <div
                    key={st.id || si}
                    className={`p50-tf-row ${curAns ? (isSubCorrect ? 'is-ok' : 'is-bad') : ''}`}
                  >
                    <div className="p50-tf-main">
                      <span className="p50-tf-letter">{st.letter || String.fromCharCode(97 + si)})</span>
                      <div className="p50-tf-text">
                        <MathText as="div">{st.text}</MathText>
                      </div>
                      <div className="p50-tf-btns" role="group" aria-label={`Chọn Đúng hoặc Sai cho ý ${st.letter || si}`}>
                        <button
                          type="button"
                          className={`p50-tf-btn ${chosen === true ? 'is-selected is-true' : ''}`}
                          disabled={Boolean(curAns)}
                          onClick={() => setTfDraft((prev) => ({ ...prev, [si]: true }))}
                        >
                          Đúng
                        </button>
                        <button
                          type="button"
                          className={`p50-tf-btn ${chosen === false ? 'is-selected is-false' : ''}`}
                          disabled={Boolean(curAns)}
                          onClick={() => setTfDraft((prev) => ({ ...prev, [si]: false }))}
                        >
                          Sai
                        </button>
                      </div>
                    </div>

                    {curAns && (
                      <div className={`p50-tf-sub-exp ${isSubCorrect ? 'ok' : 'bad'}`}>
                        <b>{isSubCorrect ? '✓ Chính xác' : '✕ Chưa đúng'} · Đáp án chuẩn: {st.isTrue ? 'ĐÚNG' : 'SAI'}</b>
                        <MathText as="div">{st.explain}</MathText>
                      </div>
                    )}
                  </div>
                );
              })}

              {!curAns && (
                <div className="p50-submit-row">
                  <button
                    type="button"
                    className="rm-btn primary p50-check-btn"
                    disabled={!allTfPicked}
                    onClick={submitTrueFalse}
                  >
                    Kiểm tra 4 ý a–d ({Object.keys(tfDraft).length}/{(q.statements || []).length})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── ĐỊNH DẠNG 3: TRẢ LỜI NGẮN ── */}
          {qType === 'short_answer' && (
            <div className="p50-sa-wrap">
              <div className="p50-sa-input-row">
                <input
                  type="text"
                  inputMode="decimal"
                  className={`p50-sa-input ${curAns ? (curAns.ok ? 'is-ok' : 'is-bad') : ''}`}
                  placeholder="Nhập đáp án số (VD: 63,54 hoặc 200)..."
                  value={curAns ? (curAns.picked || '') : saDraft}
                  disabled={Boolean(curAns)}
                  onChange={(e) => setSaDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !curAns && saDraft.trim()) {
                      e.preventDefault();
                      submitShortAnswer();
                    }
                  }}
                />
                {q.unit && <span className="p50-sa-unit">{q.unit}</span>}
                {!curAns && (
                  <button
                    type="button"
                    className="rm-btn primary p50-check-btn"
                    disabled={!saDraft.trim()}
                    onClick={submitShortAnswer}
                  >
                    Kiểm tra đáp án
                  </button>
                )}
              </div>
              <small className="p50-sa-hint">
                Hỗ trợ nhập cả dấu phẩy (<code>,</code>) và dấu chấm (<code>.</code>) thập phân.
              </small>
            </div>
          )}

          {/* BÀI GIẢI ĐẦY ĐỦ CHI TIẾT */}
          {curAns && (
            <div className={'rm-quiz-feedback ns9-quiz-solution' + (curAns.ok ? ' ok' : ' bad')} role="status">
              <div className="ns9-sol-head">
                <b>
                  {qType === 'true_false'
                    ? (curAns.ok
                      ? `✓ Xuất sắc! Đúng cả 4/4 ý (+1,0 điểm chuẩn Bộ)`
                      : `Đúng ${curAns.rightSubs}/${curAns.totalSubs} ý (+${String(curAns.score).replace('.', ',')} điểm chuẩn Bộ)`)
                    : (curAns.ok ? '✓ Chính xác! Bạn nắm rất vững bản chất câu này' : '✕ Chưa chính xác')}
                </b>
                {qType === 'mcq' && !curAns.ok && (
                  <span className="ns9-sol-correct-ans">
                    Đáp án đúng: <b>{String.fromCharCode(65 + q.correct)}. <MathText as="span">{q.options[q.correct]}</MathText></b>
                  </span>
                )}
                {qType === 'short_answer' && (
                  <span className="ns9-sol-correct-ans">
                    Đáp án chuẩn: <b>{q.answer}{q.unit ? ` ${q.unit}` : ''}</b>
                  </span>
                )}
              </div>

              {q.formula && (
                <div className="p50-sol-formula">
                  <span>Công thức trọng tâm:</span>
                  <b><MathText as="span">{`$${q.formula}$`}</MathText></b>
                </div>
              )}

              {q.explain && (
                <div className="ns9-sol-steps">
                  <span className="ns9-sol-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IconBook size={14} /> Phân tích &amp; Bài giải chi tiết từng bước:
                  </span>
                  {String(q.explain)
                    .split(/\n|(?=• )/)
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((step, sIdx) => (
                      <div key={sIdx} className="ns9-sol-step-line">
                        <MathText as="span">{step}</MathText>
                      </div>
                    ))}
                </div>
              )}

              {q.tip && (
                <div className="ns9-sol-tip">
                  <b style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IconBulb size={14} /> Mẹo giải nhanh &amp; Bẫy phòng thi:
                  </b>{' '}
                  <span><MathText as="span">{q.tip}</MathText></span>
                </div>
              )}

              {onAi && (
                <div className="ns9-sol-actions">
                  <button
                    type="button"
                    className="rm-btn-ai-explain ns9-ai-deep-btn"
                    onClick={() => onAi('explain', q)}
                  >
                    ✦ Hỏi Gia sư ELEC AI phân tích sâu từng bước câu này
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ĐIỀU HƯỚNG CÂU TRƯỚC / CÂU TIẾP */}
          <div className="rm-quiz-foot ns9-quiz-foot">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="rm-btn"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
              >
                ← Câu trước
              </button>
              <span className="rm-hint p50-key-hint">
                {qType === 'mcq' ? '⌨ Phím 1–4 chọn · Enter tiếp' : 'Nhấn vào số 1–50 phía trên để nhảy nhanh'}
              </span>
            </div>
            <button type="button" className="rm-btn primary ns9-next-q-btn" onClick={goNext}>
              {idx + 1 < questions.length ? 'Câu tiếp theo →' : 'Hoàn thành & Xem điểm →'}
            </button>
          </div>
        </div>
      )}

      {/* MÀN HÌNH KẾT QUẢ & TỔNG KẾT CHI TIẾT */}
      {state === 'done' && result && (
        <div className="rm-done">
          {result.correct === result.total ? (
            <>
              <div className="rm-done-celebrate" aria-hidden="true" style={{ color: 'var(--amber, #f59e0b)' }}>
                <IconTrophy size={48} />
              </div>
              <p className="rm-done-msg perfect">Tuyệt đối! Bạn chinh phục trọn vẹn {result.total}/{result.total} câu.</p>
            </>
          ) : result.correct / Math.max(1, result.total) >= 0.7 ? (
            <p className="rm-done-msg good">Rất tốt! Xem kỹ lời giải các câu chưa trọn điểm bên dưới để bứt phá 9+.</p>
          ) : (
            <p className="rm-done-msg struggle">Đừng nản! Đọc kỹ lời giải chi tiết từng câu sai rồi bấm &ldquo;Ôn ngay câu vừa sai&rdquo;.</p>
          )}

          <div className="rm-done-score">
            <b>{result.earnedPoints}/{result.total}</b>
            <span>điểm ({result.correct} câu đúng tuyệt đối) · {fmtTimer(Math.round(result.durationMs / 1000))}</span>
          </div>

          <div className="rm-done-delta">
            {result.after === null ? (
              <span>Đã ghi nhận {result.total} câu trả lời — cần tối thiểu 5 câu để tính điểm thành thạo.</span>
            ) : result.before === null ? (
              <span>Bằng chứng đầu tiên của chương: điểm thành thạo <b>{result.after}%</b>.</span>
            ) : (
              <span>
                Điểm thành thạo <b>{result.before}% → {result.after}%</b>{' '}
                <i className={delta > 0 ? 'up' : delta < 0 ? 'down' : ''}>
                  ({delta > 0 ? '+' : ''}{delta}%)
                </i>
              </span>
            )}
          </div>

          <ul className="rm-done-list">
            {questions.map((item, i) => {
              const a = result.answersArr[i];
              const t = item.type || 'mcq';
              const rightText = t === 'mcq'
                ? item.options?.[item.correct]
                : t === 'short_answer'
                  ? `${item.answer}${item.unit ? ` ${item.unit}` : ''}`
                  : (item.statements || []).map((s) => `${s.letter}-${s.isTrue ? 'Đ' : 'S'}`).join(' · ');
              return (
                <li key={item.id || i} className={a?.ok ? 'ok' : 'bad'}>
                  <div className="rm-done-q">
                    <span aria-hidden="true">{a?.ok ? '✓ ' : '✕ '}</span>
                    <b>Câu {i + 1} [{TYPE_META[t]?.short}]: </b>
                    <MathText as="span">{item.q}</MathText>
                  </div>
                  <div className="rm-done-ans">
                    <span className="correct">Đáp án chuẩn: <MathText as="span">{rightText}</MathText></span>
                  </div>
                  {item.explain && (
                    <div className="rm-done-expl"><MathText as="div">{item.explain}</MathText></div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="rm-quiz-foot">
            {wrongIdsInSession.length > 0 && (
              <button type="button" className="rm-done-review-btn" onClick={() => load(wrongIdsInSession)}>
                ↻ Ôn ngay {wrongIdsInSession.length} câu chưa đúng
              </button>
            )}
            <button type="button" className="rm-btn" onClick={() => load()}>Luyện lại</button>
            <button type="button" className="rm-btn primary" onClick={onClose}>Xong</button>
          </div>
        </div>
      )}
    </div>
  );
}
