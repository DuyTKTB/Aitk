/* ============================================================
   roadmapStore.js — PHIÊN LUYỆN + MỤC TIÊU TUẦN (lưu trên thiết bị)
   ------------------------------------------------------------
   Vì sao lưu localStorage chứ không thêm bảng Supabase/Firestore:
     • App đăng nhập bằng Firebase, KHÔNG có session Supabase
       (xem hooks/useAuth.jsx) nên ghi vào các bảng có RLS
       auth.uid() = user_id sẽ bị từ chối.
     • Firestore rules chỉ mở /users/{uid} và 2 subcollection
       friends/friendRequests → thêm subcollection mới phải deploy
       rules. Không tự nới rule để chạy tính năng.
   => Phiên luyện lưu theo TÀI KHOẢN trên thiết bị này, cùng cơ chế
      với cs-xp / cs-srs / cs-quiz-stats đang dùng. Dữ liệu bài thi
      của lớp (Firestore submissions) và bài luyện trên Supabase vẫn
      được đọc và gộp vào cùng một bộ bằng chứng.

   Dữ liệu ở đây KHÔNG phải điểm thưởng, KHÔNG ảnh hưởng XP.
   ============================================================ */

import { recordDailyStreak } from '../hooks.js';

const VERSION = 1;
const MAX_SESSIONS = 1000;
const INLINE_MERGE_WINDOW_MS = 20 * 60 * 1000;
const EVT = 'cs-roadmap';

const keyOf = (uid) => `cs-roadmap-v${VERSION}:${uid || 'guest'}`;
const checkpointKeyOf = (uid) => `cs-roadmap-checkpoints-v1:${uid || 'guest'}`;

export function readStageCheckpoints(uid) {
  try {
    const raw = localStorage.getItem(checkpointKeyOf(uid));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStageCheckpoint(uid, { stageId, subjectKey, scorePct, passed, chapterIds = [] } = {}) {
  if (!stageId) return null;
  const cur = readStageCheckpoints(uid);
  const rec = {
    stageId,
    subjectKey: subjectKey || 'hoa',
    scorePct: Math.round(Number(scorePct) || 0),
    passed: Boolean(passed),
    at: Date.now(),
    chapterIds: Array.isArray(chapterIds) ? chapterIds : [],
  };
  const next = { ...cur, [stageId]: rec };
  const cpKey = checkpointKeyOf(uid);
  try {
    localStorage.setItem(cpKey, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: cpKey }));
    }
  } catch { /* ignore quota */ }

  /* Không chế tạo bằng chứng 6/6 ảo — câu trả lời thật của bài Checkpoint
     được ghi trực tiếp qua DiagnosticTestModal -> saveSession để tránh tính trùng. */
  try { window.dispatchEvent(new Event(EVT)); } catch { /* SSR/test */ }
  return rec;
}

const empty = () => ({ version: VERSION, sessions: [], goal: null });

export function readStore(uid) {
  try {
    const raw = localStorage.getItem(keyOf(uid));
    if (!raw) return empty();
    const box = JSON.parse(raw);
    if (!box || typeof box !== 'object') return empty();
    return {
      version: VERSION,
      sessions: Array.isArray(box.sessions) ? box.sessions.filter((s) => s && s.topicId) : [],
      goal: Number.isFinite(box.goal) && box.goal > 0 ? Math.round(box.goal) : null,
    };
  } catch {
    return empty();
  }
}

function writeStore(uid, next) {
  const lsKey = keyOf(uid);
  try {
    localStorage.setItem(lsKey, JSON.stringify(next));
  } catch (e) {
    /* Hết dung lượng / chế độ riêng tư: bỏ phiên cũ nhất rồi thử lại 1 lần */
    try {
      const trimmed = { ...next, sessions: next.sessions.slice(0, 120) };
      localStorage.setItem(lsKey, JSON.stringify(trimmed));
    } catch {
      console.warn('[roadmapStore] không lưu được:', e && e.message);
    }
  }
  try {
    window.dispatchEvent(new Event(EVT));
    window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
  } catch { /* SSR/test */ }
}

/* ============================================================
   Ghi 1 phiên luyện đã hoàn tất
   session = { topicId, total, correct, durationMs, answers:[{qid, ok}] }
   ============================================================ */
export function saveSession(uid, session) {
  if (!session || !session.topicId || !session.total) return null;
  const store = readStore(uid);
  const total = Math.max(0, Math.round(Number(session.total) || 0));
  if (!total) return null;
  const correct = Math.min(total, Math.max(0, Math.round(Number(session.correct) || 0)));
  const rec = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    topicId: String(session.topicId),
    at: Date.now(),
    total,
    correct,
    durationMs: Math.max(0, Math.round(Number(session.durationMs) || 0)),
    source: session.source || 'practice',
    answers: (session.answers || []).map((a) => ({ qid: String(a.qid || ''), ok: a.ok === true })),
  };
  const sessions = [rec, ...store.sessions].slice(0, MAX_SESSIONS);
  writeStore(uid, { ...store, sessions });
  try {
    recordDailyStreak();
    const curFood = Number(localStorage.getItem('cs-pet-food')) || 0;
    localStorage.setItem('cs-pet-food', String(curFood + 1));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: 'cs-pet-food' }));
    }
  } catch { /* ignore */ }
  return rec;
}

/* Ghi câu trả lời inline trong bài học (gom vào cùng phiên trong 20 phút để không xả 300 phiên rác) */
export function recordInlineAnswer(uid, { topicId, qid, ok, durationMs = 25000, source = 'lesson_2026' } = {}) {
  if (!topicId || !qid) return null;
  const now = Date.now();
  const store = readStore(uid);
  const qidStr = String(qid);
  const isOk = ok === true;
  const top = store.sessions[0];

  if (
    top
    && top.topicId === String(topicId)
    && top.source === source
    && (now - (Number(top.at) || 0)) <= INLINE_MERGE_WINDOW_MS
  ) {
    const prevAnswers = Array.isArray(top.answers) ? top.answers.slice() : [];
    const existingIdx = prevAnswers.findIndex((a) => String(a.qid) === qidStr);
    if (existingIdx >= 0) {
      prevAnswers[existingIdx] = { qid: qidStr, ok: isOk };
    } else {
      prevAnswers.push({ qid: qidStr, ok: isOk });
    }
    const updated = {
      ...top,
      at: now,
      total: prevAnswers.length,
      correct: prevAnswers.filter((a) => a.ok === true).length,
      durationMs: (Number(top.durationMs) || 0) + Math.max(0, Math.round(Number(durationMs) || 0)),
      answers: prevAnswers,
    };
    const nextSessions = [updated, ...store.sessions.slice(1)].slice(0, MAX_SESSIONS);
    writeStore(uid, { ...store, sessions: nextSessions });
    return updated;
  }

  return saveSession(uid, {
    topicId,
    total: 1,
    correct: isOk ? 1 : 0,
    durationMs,
    source,
    answers: [{ qid: qidStr, ok: isOk }],
  });
}

export function setWeeklyGoal(uid, goal) {
  const store = readStore(uid);
  const g = Number(goal);
  writeStore(uid, { ...store, goal: Number.isFinite(g) && g > 0 ? Math.round(g) : null });
}

export function clearSessions(uid) {
  const store = readStore(uid);
  writeStore(uid, { ...store, sessions: [] });
}

/* ============================================================
   Lịch sử bài Đánh giá năng lực (Diagnostic History · per uid)
   ============================================================ */
const DIAG_HISTORY_PREFIX = 'cs-roadmap-diag-history-v1:';
const MAX_DIAG_HISTORY = 30;

export function readDiagnosticHistory(uid, subjectKey = null) {
  try {
    const raw = localStorage.getItem(`${DIAG_HISTORY_PREFIX}${uid || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    if (!subjectKey) return list;
    return list.filter((it) => it && it.subjectKey === subjectKey);
  } catch {
    return [];
  }
}

export function saveDiagnosticHistoryEntry(uid, entry = {}) {
  const list = readDiagnosticHistory(uid);
  const rec = {
    id: `diag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    at: Number(entry.at) || Date.now(),
    subjectKey: String(entry.subjectKey || 'hoa'),
    formatMode: entry.formatMode === 'gdpt2026' ? 'gdpt2026' : 'mcq',
    total: Math.max(0, Number(entry.total) || 0),
    correct: Math.max(0, Number(entry.correct) || 0),
    score10: Number.isFinite(Number(entry.score10)) ? Math.round(Number(entry.score10) * 100) / 100 : 0,
    accuracyPct: Math.max(0, Math.min(100, Math.round(Number(entry.accuracyPct) || 0))),
    durationSec: Math.max(0, Math.round(Number(entry.durationSec) || 0)),
    partScores: entry.partScores && typeof entry.partScores === 'object' ? entry.partScores : null,
    weakCount: Math.max(0, Number(entry.weakCount) || 0),
  };
  const next = [rec, ...list].slice(0, MAX_DIAG_HISTORY);
  try {
    const lsKey = `${DIAG_HISTORY_PREFIX}${uid || 'guest'}`;
    localStorage.setItem(lsKey, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: lsKey }));
      window.dispatchEvent(new Event(EVT));
    }
  } catch {
    /* ignore storage quota */
  }
  return rec;
}

/* ============================================================
   Phiên → bằng chứng cho engine
   ============================================================ */
export function sessionsToEvents(sessions = []) {
  const out = [];
  sessions.forEach((s) => {
    const at = Number(s.at) || 0;
    (s.answers || []).forEach((a) => {
      out.push({
        qid: a.qid || null,
        topicId: s.topicId,
        correct: a.ok === true,
        at,
        source: s.source || 'practice',
        sessionId: s.id,
      });
    });
  });
  return out;
}

/* ============================================================
   Theo dõi thay đổi trong cùng tab (dùng ở trang Lộ trình)
   ============================================================ */
export function subscribeRoadmap(cb) {
  if (typeof window === 'undefined') return () => {};
  const onEvt = () => cb();
  const onStorage = (e) => { if (e.key && e.key.indexOf('cs-roadmap-v') === 0) cb(); };
  window.addEventListener(EVT, onEvt);
  window.addEventListener('cs-cloud-sync-update', onEvt);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVT, onEvt);
    window.removeEventListener('cs-cloud-sync-update', onEvt);
    window.removeEventListener('storage', onStorage);
  };
}
