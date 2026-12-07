import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  freshRecord,
  srsReview,
  mastery,
  isDue,
  dueCount,
  pickNext,
  stats,
} from './lib/srs.js';

/* ============================================================
   useState + LocalStorage, tự đồng bộ giữa các component
   - Chống infinite loop: cờ isRemoteUpdate
   ============================================================ */
export function useLocalStorage(key, initial) {
  const initialRef = useRef(initial);
  initialRef.current = initial;

  const [value, setValue] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      if (s === null) return initial;
      try {
        return JSON.parse(s);
      } catch {
        return s;
      }
    } catch {
      return initial;
    }
  });
  const cur = useRef(value);
  cur.current = value;
  const isRemoteUpdate = useRef(false);
  const dirtyRef = useRef(false);

  const setStoredValue = useCallback((updater) => {
    dirtyRef.current = true;
    setValue(updater);
  }, []);

  useEffect(() => {
    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false;
      return;
    }
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    try {
      const raw = JSON.stringify(value);
      if (localStorage.getItem(key) !== raw) {
        localStorage.setItem(key, raw);
        dispatchEvent(new CustomEvent('cs-ls', { detail: key }));
      }
    } catch {
      /* bỏ qua khi bị chặn */
    }
  }, [key, value]);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const s = localStorage.getItem(key);
        if (s === null) {
          if (JSON.stringify(initialRef.current) !== JSON.stringify(cur.current)) {
            isRemoteUpdate.current = true;
            setValue(initialRef.current);
          }
          return;
        }
        let parsed;
        try { parsed = JSON.parse(s); } catch { parsed = s; }
        if (JSON.stringify(parsed) !== JSON.stringify(cur.current)) {
          isRemoteUpdate.current = true;
          setValue(parsed);
        }
      } catch {
        /* bỏ qua */
      }
    };
    const on = (e) => {
      if (e.detail !== key) return;
      syncFromStorage();
    };
    const onStorage = (e) => {
      if (e.key === key) syncFromStorage();
    };
    addEventListener('cs-ls', on);
    addEventListener('storage', onStorage);
    addEventListener('cs-cloud-sync-update', syncFromStorage);
    return () => {
      removeEventListener('cs-ls', on);
      removeEventListener('storage', onStorage);
      removeEventListener('cs-cloud-sync-update', syncFromStorage);
    };
  }, [key]);

  return [value, setStoredValue];
}

/* ============================================================
   Ngày theo GIỜ VIỆT NAM (UTC+7) — đồng bộ tuyệt đối với chatStreak & BXH
   ============================================================ */
const VN_OFFSET_MS = 7 * 3600 * 1000;
const p2 = (n) => String(n).padStart(2, '0');
export const dayKey = (t = Date.now()) => {
  const d = new Date(t + VN_OFFSET_MS);
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
};

const FREEZE_COUNT_KEY = 'cs-streak-freeze-count';

function parseDayKeyUtcMs(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function dayDiffFromKey(olderKey, newerKey) {
  const a = parseDayKeyUtcMs(olderKey);
  const b = parseDayKeyUtcMs(newerKey);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  return Math.round((b - a) / 864e5);
}

function mergeHistoryKeys(...lists) {
  const set = new Set();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const k of list) {
      if (typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k)) set.add(k);
    }
  }
  return Array.from(set).sort().slice(-60);
}

/**
 * Tự động kích hoạt 1 Khiên Đóng Băng nếu người dùng quên học đúng 1 ngày (cách đây 2 ngày).
 * Trả về object streak đã được bảo vệ (last = hôm qua) và trừ 1 khiên trong localStorage.
 */
function tryAutoConsumeFreezeShield(cur) {
  if (!cur || !(Number(cur.n) > 0) || !cur.last) return cur;
  const today = dayKey();
  const diff = dayDiffFromKey(cur.last, today);
  if (diff !== 2) return cur; // Chỉ cứu khi lỡ đúng 1 ngày (hôm qua quên học)

  try {
    const rawFreeze = localStorage.getItem(FREEZE_COUNT_KEY);
    const freezeCount = rawFreeze !== null ? Math.max(0, Number(rawFreeze) || 0) : 1;
    if (freezeCount <= 0) return cur;

    const yesterday = dayKey(Date.now() - 864e5);
    const rescued = {
      ...cur,
      last: yesterday,
      rescuedOn: yesterday,
      history: mergeHistoryKeys(cur.history, [cur.last, yesterday]),
    };
    const nextFreeze = freezeCount - 1;
    localStorage.setItem(FREEZE_COUNT_KEY, String(nextFreeze));
    const raw = JSON.stringify(rescued);
    localStorage.setItem(STREAK_KEY, raw);
    localStorage.setItem(LEGACY_STREAK_KEY, raw);
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('cs-ls', { detail: FREEZE_COUNT_KEY }));
        window.dispatchEvent(new CustomEvent('cs-ls', { detail: STREAK_KEY }));
        window.dispatchEvent(new CustomEvent('cs-streak-ui-sync'));
      }
    } catch { /* ignore */ }
    return rescued;
  } catch {
    return cur;
  }
}

export function studyToday(s) {
  const safe = s && typeof s === 'object' ? s : { last: '', n: 0, total: 0, history: [] };
  const today = dayKey();
  const prevHistory = mergeHistoryKeys(safe.history, safe.last ? [safe.last] : []);
  if (safe.last === today) {
    const nFixed = Math.max(1, Number(safe.n) || 1);
    const totalFixed = Math.max(nFixed, Number(safe.total) || nFixed);
    return {
      ...safe,
      last: today,
      n: nFixed,
      total: totalFixed,
      history: mergeHistoryKeys(prevHistory, [today]),
    };
  }
  const yesterday = dayKey(Date.now() - 864e5);
  const nextN = safe.last === yesterday ? Math.max(1, (Number(safe.n) || 0) + 1) : 1;
  return {
    last: today,
    n: nextN,
    total: Math.max(nextN, (Number(safe.total) || 0) + 1),
    history: mergeHistoryKeys(prevHistory, [today]),
  };
}

export const liveStreak = (s) => {
  if (!s || typeof s !== 'object') return 0;
  const today = dayKey();
  const yesterday = dayKey(Date.now() - 864e5);
  return s.last === today || s.last === yesterday ? Math.max(0, Number(s.n) || 0) : 0;
};

export const STREAK_KEY = 'cs-streak-v2';
export const LEGACY_STREAK_KEY = 'cs-streak';
export const STREAK_CHANGE_EVENT = 'cs-streak-change';

export function getStreakData() {
  try {
    let cur = { last: '', n: 0, total: 0, history: [] };
    const v2 = localStorage.getItem(STREAK_KEY);
    if (v2) {
      try {
        const parsed = JSON.parse(v2);
        if (parsed && typeof parsed === 'object') {
          cur = {
            last: String(parsed.last || ''),
            n: Math.max(0, Number(parsed.n) || 0),
            total: Math.max(0, Number(parsed.total) || Number(parsed.n) || 0),
            history: mergeHistoryKeys(parsed.history, parsed.last ? [parsed.last] : []),
          };
        }
      } catch { /* ignore */ }
    }
    const v1 = localStorage.getItem(LEGACY_STREAK_KEY);
    if (v1) {
      try {
        const p1 = JSON.parse(v1);
        if (p1 && typeof p1 === 'object') {
          const n1 = Math.max(0, Number(p1.n) || 0);
          const total1 = Math.max(0, Number(p1.total) || n1);
          const last1 = String(p1.last || '');
          const v2Live = liveStreak(cur);
          const v1Live = liveStreak({ last: last1, n: n1 });
          const mergedHist = mergeHistoryKeys(cur.history, p1.history, last1 ? [last1] : []);
          if (v1Live > v2Live || (!cur.last && last1)) {
            cur = {
              last: last1 || cur.last,
              n: v1Live > v2Live ? n1 : cur.n,
              total: Math.max(cur.total, total1),
              history: mergedHist,
            };
            localStorage.setItem(STREAK_KEY, JSON.stringify(cur));
          } else if (mergedHist.length !== cur.history.length) {
            cur.history = mergedHist;
          }
        }
      } catch { /* ignore */ }
    }
    // Tự động dùng Khiên Đóng Băng cứu chuỗi nếu người dùng lỡ quên đúng 1 ngày
    cur = tryAutoConsumeFreezeShield(cur);
    return cur;
  } catch {
    return { last: '', n: 0, total: 0, history: [] };
  }
}

export function recordDailyStreak() {
  try {
    const cur = getStreakData();
    const next = studyToday(cur);
    const raw = JSON.stringify(next);
    localStorage.setItem(STREAK_KEY, raw);
    localStorage.setItem(LEGACY_STREAK_KEY, raw);
    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent(STREAK_CHANGE_EVENT, { detail: next }));
        window.dispatchEvent(new CustomEvent('cs-ls', { detail: STREAK_KEY }));
        window.dispatchEvent(new CustomEvent('cs-ls', { detail: LEGACY_STREAK_KEY }));
      }
    } catch { /* ignore in non-browser env */ }
    return next;
  } catch {
    return { last: '', n: 0, total: 0 };
  }
}

export function useLiveStreak() {
  const [streakObj, setStreakObj] = useState(getStreakData);
  const [dayTick, setDayTick] = useState(() => dayKey());

  useEffect(() => {
    const sync = () => {
      setStreakObj(getStreakData());
      setDayTick(dayKey());
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') sync();
    };
    // Tự kiểm tra sang ngày mới mỗi 60 giây (nếu mở tab xuyên qua 00:00)
    const timer = setInterval(() => {
      const nowKey = dayKey();
      setDayTick((prev) => {
        if (prev !== nowKey) {
          setStreakObj(getStreakData());
          return nowKey;
        }
        return prev;
      });
    }, 60 * 1000);

    window.addEventListener(STREAK_CHANGE_EVENT, sync);
    window.addEventListener('cs-cloud-sync-update', sync);
    window.addEventListener('cs-streak-ui-sync', sync);
    document.addEventListener('visibilitychange', onVis);
    const onCsLs = (e) => {
      if (e.detail === STREAK_KEY || e.detail === LEGACY_STREAK_KEY || e.detail === FREEZE_COUNT_KEY) sync();
    };
    window.addEventListener('cs-ls', onCsLs);
    const onStorage = (e) => {
      if (e.key === STREAK_KEY || e.key === LEGACY_STREAK_KEY || e.key === FREEZE_COUNT_KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      clearInterval(timer);
      window.removeEventListener(STREAK_CHANGE_EVENT, sync);
      window.removeEventListener('cs-cloud-sync-update', sync);
      window.removeEventListener('cs-streak-ui-sync', sync);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('cs-ls', onCsLs);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const count = liveStreak(streakObj);
  const isToday = streakObj?.last === dayTick;
  return { count, streakObj, isToday, setStreakObj, recordDailyStreak };
}

/* ============================================================
   useSRS — Spaced Repetition
   ============================================================ */
export function useSRS() {
  const [records, setRecords] = useLocalStorage('cs-srs', {});

  const get = useCallback(
    (z) => records[z] || freshRecord(),
    [records]
  );

  const record = useCallback(
    (z, quality) => {
      let next;
      setRecords((prev) => {
        const cur = prev[z] || freshRecord();
        next = srsReview(cur, quality);
        return { ...prev, [z]: next };
      });
      return next;
    },
    [setRecords]
  );

  const due = useMemo(() => dueCount(records), [records]);

  const getStats = useCallback(
    (elements) => stats(records, elements),
    [records]
  );

  const next = useCallback(
    (elements, lastZ) => pickNext(elements, records, lastZ),
    [records]
  );

  return {
    records,
    get,
    record,
    due,
    stats: getStats,
    pickNext: next,
    freshRecord,
    isDue,
    mastery,
  };
}