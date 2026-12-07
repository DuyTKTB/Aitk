/* ============================================================
   RoadmapCard.jsx — "Lộ trình kiến thức" 3 môn KHTN (Hóa · Lý · Sinh)
   ------------------------------------------------------------
   Bản nâng cấp đồng bộ 100% với curriculumDag.js (50 chuyên đề GDPT 2018):
   1. Hỗ trợ trọn vẹn 3 môn Hóa học (22) · Vật lí (14) · Sinh học (14)
      theo từng khối Lớp 10 · Lớp 11 · Lớp 12, đồng bộ SubjectSwitcher.
   2. Kết hợp tiến độ THẬT từ useTopicProgress (cloud) + roadmapStore (local
      cho cả khách & cập nhật tức thì ngay sau khi làm bài).
   3. Ghim "Học tiếp" — chương đầu tiên chưa đạt chuẩn thành thạo 80%.
   4. Bấm chương → Vào bài học 50 câu · Học nhanh AI · Luyện 5 câu AI · Sổ lỗi sai.
   5. Deep link #home?topic=<chapterId> mở đúng môn, đúng lớp & đúng chương.
   ============================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { askAI } from './HomePlus.jsx';
import { IcoBook, IconClose } from './Icons.jsx';
import {
  SUBJECT_META,
  SUBJECT_ORDER,
  getChapterMeta,
  getCurriculumChapters,
} from '../data/curriculumDag.js';
import { useCurrentSubject } from './SubjectSwitcher.jsx';
import { useTopicProgress } from '../lib/topicProgress.js';
import { readStore, sessionsToEvents, subscribeRoadmap } from '../lib/roadmapStore.js';
import { masteryOf, summarizeEvents } from '../lib/roadmapEngine.js';
import { subscribeCards } from '../lib/flashcardStore.js';
import { dueSummary } from '../lib/reviewQueue.js';
import { readAspirations, subscribeAspirations } from '../lib/aspirationStore.js';

const GRADE_KEY = 'cs-home-grade';
const GRADE_KEYS = ['Lớp 10', 'Lớp 11', 'Lớp 12'];
const DEFAULT_GRADE = 'Lớp 12';
const MASTERED_PCT = 80;

const GRADE_GOAL = {
  hoa: {
    'Lớp 10': 'Xây nền nguyên tử, bảng tuần hoàn, liên kết & oxi hóa – khử chuẩn IUPAC.',
    'Lớp 11': 'Làm chủ cân bằng hóa học, Nitơ – Lưu huỳnh & nền tảng Hữu cơ (Alkane → Carboxylic acid).',
    'Lớp 12': 'Chinh phục Ester – Carbohydrate – Amine – Polymer, Pin điện & Kim loại – Phức chất.',
  },
  ly: {
    'Lớp 10': 'Nắm chắc động học, định luật Newton, công – năng lượng & động lượng.',
    'Lớp 11': 'Thành thạo dao động điều hòa, sóng cơ – giao thoa & điện trường – mạch điện.',
    'Lớp 12': 'Bứt phá Vật lí nhiệt, Khí lí tưởng, Từ trường 12 & Vật lí hạt nhân chuẩn GDPT 2018.',
  },
  sinh: {
    'Lớp 10': 'Củng cố cấu trúc tế bào, chuyển hóa năng lượng, phân bào & vi sinh vật – virus.',
    'Lớp 11': 'Hiểu sâu trao đổi chất, cảm ứng, sinh trưởng – phát triển & sinh sản ở sinh vật.',
    'Lớp 12': 'Trọng tâm thi THPT: Di truyền phân tử, Quy luật Menđen, Quần thể, Tiến hóa & Sinh thái.',
  },
};

function readGrade() {
  try {
    const g = localStorage.getItem(GRADE_KEY);
    return GRADE_KEYS.includes(g) ? g : DEFAULT_GRADE;
  } catch {
    return DEFAULT_GRADE;
  }
}

function readTopicParam() {
  try {
    const q = window.location.hash.split('?')[1] || '';
    return new URLSearchParams(q).get('topic');
  } catch {
    return null;
  }
}

function Ring({ pct }) {
  const R = 11;
  const C = 2 * Math.PI * R;
  const has = pct !== null;
  const tone = !has ? '' : pct >= MASTERED_PCT ? ' tone-ok' : pct >= 50 ? ' tone-warn' : ' tone-err';
  return (
    <svg className={'road-ring' + (has ? '' : ' is-empty') + tone} width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="15" cy="15" r={R} className="road-ring-bg" />
      {has && (
        <circle
          cx="15" cy="15" r={R}
          className="road-ring-fg"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - pct / 100)}
          transform="rotate(-90 15 15)"
        />
      )}
      {has && <text x="15" y="19" textAnchor="middle" className="road-ring-t">{pct}</text>}
    </svg>
  );
}

export default function RoadmapCard() {
  const { user } = useAuth();
  const uid = user?.uid || null;
  const { subject: globalSubject, setSubject: setGlobalSubject } = useCurrentSubject();
  const [fallbackSubject, setFallbackSubject] = useState('hoa');
  const activeSubject = SUBJECT_META[globalSubject] ? globalSubject : fallbackSubject;
  const subMeta = SUBJECT_META[activeSubject] || SUBJECT_META.hoa;

  const { map: cloudProgress, loading } = useTopicProgress(uid);
  const [grade, setGrade] = useState(readGrade);
  const [sheet, setSheet] = useState(null);
  const [dueTick, setDueTick] = useState(0);
  const sheetRef = useRef(null);

  useEffect(() => subscribeRoadmap(() => setDueTick((t) => t + 1)), []);
  useEffect(() => subscribeCards(() => setDueTick((t) => t + 1)), []);
  useEffect(() => subscribeAspirations(() => setDueTick((t) => t + 1)), []);
  useEffect(() => {
    const onSync = () => {
      setGrade(readGrade());
      setDueTick((t) => t + 1);
    };
    window.addEventListener('cs-cloud-sync-update', onSync);
    return () => window.removeEventListener('cs-cloud-sync-update', onSync);
  }, []);

  const aspiration = useMemo(() => readAspirations(uid), [uid, dueTick]);
  const nv1 = aspiration?.wishes?.[0] || null;

  /* Hợp nhất tiến độ cloud (useTopicProgress) + tiến độ local (roadmapStore) cho cả khách & học sinh */
  const { pctByChapter, dueToday } = useMemo(() => {
    const events = sessionsToEvents(readStore(uid).sessions || []);
    const localSummary = summarizeEvents(events);
    const pctMap = {};

    Object.entries(cloudProgress || {}).forEach(([cid, entry]) => {
      if (entry && entry.total > 0) {
        pctMap[cid] = Math.round((entry.correct / entry.total) * 100);
      }
    });

    Object.entries(localSummary || {}).forEach(([cid, s]) => {
      if (!s || !s.answers) return;
      const m = masteryOf(s);
      if (m.score !== null) {
        pctMap[cid] = m.score;
      } else if (pctMap[cid] === undefined) {
        pctMap[cid] = Math.round((s.correct / s.answers) * 100);
      }
    });

    return {
      pctByChapter: pctMap,
      dueToday: dueSummary(uid, events).total,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, cloudProgress, dueTick]);

  const chapters = useMemo(
    () => getCurriculumChapters(activeSubject, grade),
    [activeSubject, grade],
  );

  const stats = useMemo(() => {
    let done = 0;
    let practiced = 0;
    chapters.forEach((c) => {
      const pct = pctByChapter[c.id] ?? null;
      if (pct !== null) {
        practiced += 1;
        if (pct >= MASTERED_PCT) done += 1;
      }
    });
    return { total: chapters.length, done, practiced };
  }, [chapters, pctByChapter]);

  const next = useMemo(() => {
    for (let i = 0; i < chapters.length; i += 1) {
      const c = chapters[i];
      const pct = pctByChapter[c.id] ?? null;
      if (pct === null || pct < MASTERED_PCT) {
        return { chapter: c, index: i, pct };
      }
    }
    return null;
  }, [chapters, pctByChapter]);

  const open = useCallback((chapter, index, lv, subKey) => {
    setSheet({ chapter, index, levelKey: lv, subjectKey: subKey || activeSubject });
  }, [activeSubject]);

  const close = useCallback(() => setSheet(null), []);

  const pickSubject = useCallback((subKey) => {
    if (!SUBJECT_META[subKey]) return;
    setFallbackSubject(subKey);
    setGlobalSubject(subKey);
  }, [setGlobalSubject]);

  /* Đổi lớp + nhớ lựa chọn */
  const pick = useCallback((key) => {
    if (!GRADE_KEYS.includes(key)) return;
    setGrade(key);
    try {
      localStorage.setItem(GRADE_KEY, key);
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: GRADE_KEY }));
    } catch { /* */ }
  }, []);

  /* Deep link #home?topic=<id> — hỗ trợ cả 50 chuyên đề Hóa · Lý · Sinh */
  useEffect(() => {
    const apply = () => {
      const id = readTopicParam();
      if (!id) return;
      const meta = getChapterMeta(id);
      if (!meta) return;
      const lv = `Lớp ${meta.grade}`;
      pickSubject(meta.subject);
      pick(lv);
      const list = getCurriculumChapters(meta.subject, lv);
      const idx = Math.max(0, list.findIndex((c) => c.id === meta.id));
      open(meta, idx, lv, meta.subject);
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, [open, pick, pickSubject]);

  /* Esc đóng sheet + giữ focus trong sheet */
  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const back = document.activeElement;
    window.addEventListener('keydown', onKey);
    if (sheetRef.current && sheetRef.current.focus) sheetRef.current.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      if (back && back.focus && document.contains(back)) back.focus();
    };
  }, [sheet, close]);

  const goFullLesson = (chapter, subjectKey) => {
    close();
    window.location.hash = `roadmap?subject=${encodeURIComponent(subjectKey || activeSubject)}&chapter=${encodeURIComponent(chapter.id)}`;
  };

  const goSummary = (chapter, levelKey, subjectKey) => {
    const sName = SUBJECT_META[subjectKey || activeSubject]?.name || 'Hóa học';
    askAI(
      `Tóm tắt kiến thức trọng tâm chuyên đề "${chapter.name}" môn ${sName} ${levelKey} (GDPT 2018) kèm 3 câu hỏi trắc nghiệm ôn tập`,
      levelKey,
    );
  };

  const goPractice = (chapter, levelKey, subjectKey) => {
    const sName = SUBJECT_META[subjectKey || activeSubject]?.name || 'Hóa học';
    askAI(
      `Tạo 5 câu trắc nghiệm chuyên đề "${chapter.name}" môn ${sName} ${levelKey} (GDPT 2018), mỗi câu 4 lựa chọn, có đáp án đúng và giải thích ngắn.`,
      levelKey,
    );
  };

  const goNotebook = (chapter) => {
    if (!chapter.id) return;
    close();
    window.location.hash = 'notebook?topic=' + encodeURIComponent(chapter.id);
  };

  const sheetPct = sheet ? (pctByChapter[sheet.chapter.id] ?? null) : null;
  const activeGoal = GRADE_GOAL[activeSubject]?.[grade] || subMeta.tagline;
  const targetScoreForSub = aspiration?.subjectTargets?.[activeSubject] ?? aspiration?.targetChemScore;

  return (
    <article className="bento-card bento-roadmap tone-purple">
      <div className="bento-widget-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <span className="bento-wt">
          <i className="bento-wt-ico"><IcoBook size={16} /></i>
          Lộ trình {subMeta.name}
        </span>
        <div role="tablist" aria-label="Chọn môn KHTN" style={{ display: 'inline-flex', gap: 4 }}>
          {SUBJECT_ORDER.map((subKey) => {
            const m = SUBJECT_META[subKey];
            const isOn = subKey === activeSubject;
            return (
              <button
                key={subKey}
                type="button"
                role="tab"
                aria-selected={isOn}
                onClick={() => pickSubject(subKey)}
                style={{
                  border: '1px solid ' + (isOn ? m.accent : 'var(--border, rgba(148,163,184,0.35))'),
                  background: isOn ? m.accent : 'transparent',
                  color: isOn ? '#fff' : 'inherit',
                  borderRadius: 999,
                  padding: '2px 9px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  lineHeight: 1.5,
                }}
              >
                {m.shortName}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bento-segmented-control" role="tablist" aria-label="Chọn khối lớp">
        {GRADE_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === grade}
            className={'bento-segmented-btn' + (k === grade ? ' active' : '')}
            onClick={() => pick(k)}
          >
            {k}
          </button>
        ))}
      </div>

      <p className="bento-road-goal">{activeGoal}</p>

      {nv1 && (
        <button
          type="button"
          className="road-next"
          onClick={() => {
            window.location.hash = `roadmap?subject=${encodeURIComponent(activeSubject)}&level=${encodeURIComponent(grade)}`;
          }}
          title="Mở Trung tâm Nguyện vọng & Quy trình Lộ trình 5 bước"
        >
          <span className="road-next-tag">NV1 · {aspiration.examType}</span>
          <span className="road-next-name">{nv1.uni} — {nv1.major}</span>
          <span className="road-next-meta">
            Chuẩn 2025: {nv1.s2025 ?? 'Xét riêng'} · Mục tiêu {subMeta.shortName}: {targetScoreForSub}/10đ
          </span>
          <span className="road-next-go" aria-hidden="true">›</span>
        </button>
      )}

      {stats.total > 0 && (
        <div className="road-progress">
          <div className="road-progress-top">
            <span>Đã nắm <b>{stats.done}</b>/{stats.total} chuyên đề</span>
            <span className="road-progress-note">
              {loading ? 'đang tải…' : stats.practiced === 0 ? 'luyện đề để có số liệu' : `đã luyện ${stats.practiced}`}
            </span>
          </div>
          <div className="road-bar" role="progressbar" aria-valuemin={0} aria-valuemax={stats.total} aria-valuenow={stats.done}>
            <i style={{ width: `${stats.total ? (stats.done / stats.total) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {next && (
        <button
          type="button"
          className="road-next"
          onClick={() => open(next.chapter, next.index, grade, activeSubject)}
        >
          <span className="road-next-tag">Học tiếp</span>
          <span className="road-next-name">{next.chapter.name}</span>
          <span className="road-next-meta">{next.pct === null ? 'chưa luyện' : `${next.pct}% · mục tiêu ${MASTERED_PCT}%`}</span>
          <span className="road-next-go" aria-hidden="true">›</span>
        </button>
      )}

      <div className="road-list">
        {chapters.map((c, i) => {
          const pct = pctByChapter[c.id] ?? null;
          const done = pct !== null && pct >= MASTERED_PCT;
          return (
            <button
              key={c.id}
              type="button"
              className={'road-row' + (done ? ' is-done' : '')}
              onClick={() => open(c, i, grade, activeSubject)}
              aria-label={`${c.name}${pct === null ? ' — chưa luyện' : ` — ${pct}% thành thạo`}`}
            >
              <span className="road-row-num">{i + 1}</span>
              <span className="road-row-name">{c.name}</span>
              <Ring pct={pct} />
              <span className="road-row-chev" aria-hidden="true">›</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="road-next road-open-full"
        onClick={() => {
          window.location.hash = `roadmap?subject=${encodeURIComponent(activeSubject)}&level=${encodeURIComponent(grade)}`;
        }}
      >
        <span className="road-next-tag">{dueToday > 0 ? `Cần ôn (${dueToday})` : 'Lộ trình đầy đủ'}</span>
        <span className="road-next-name">Bản đồ DAG 50 chuyên đề, mức thành thạo &amp; gợi ý</span>
        <span className="road-next-meta">{dueToday > 0 ? `${dueToday} câu/thẻ đến hạn ôn hôm nay` : `Hóa · Lý · Sinh chuẩn GDPT 2018`}</span>
        <span className="road-next-go" aria-hidden="true">›</span>
      </button>

      {sheet && createPortal((
        <div className="road-sheet-backdrop" onClick={close} role="presentation">
          <div
            className="road-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={sheet.chapter.name}
            tabIndex={-1}
            ref={sheetRef}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="road-sheet-grip" aria-hidden="true" />

            <div className="road-sheet-head">
              <span className="road-row-num">{sheet.index + 1}</span>
              <div className="road-sheet-titles">
                <b>{sheet.chapter.name}</b>
                <small>
                  {SUBJECT_META[sheet.subjectKey]?.name || subMeta.name} · {sheet.levelKey}
                  {sheetPct === null ? ' · chưa luyện' : ` · ${sheetPct}% thành thạo`}
                </small>
              </div>
              <button type="button" className="road-sheet-x" onClick={close} aria-label="Đóng" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <IconClose size={16} />
              </button>
            </div>

            <div className="road-sheet-actions">
              <button type="button" className="road-act" onClick={() => goFullLesson(sheet.chapter, sheet.subjectKey)}>
                <b>Vào bài học &amp; 50 câu</b>
                <span>Lý thuyết 4 trụ cột + phòng luyện chuẩn GDPT 2026</span>
              </button>

              <button type="button" className="road-act" onClick={() => goSummary(sheet.chapter, sheet.levelKey, sheet.subjectKey)}>
                <b>Học nhanh AI</b>
                <span>Tóm tắt trọng tâm + 3 câu ôn tập ngay với Gia sư</span>
              </button>

              <button type="button" className="road-act" onClick={() => goPractice(sheet.chapter, sheet.levelKey, sheet.subjectKey)}>
                <b>Luyện nhanh 5 câu AI</b>
                <span>Trắc nghiệm có đáp án &amp; giải thích ngắn</span>
              </button>

              <button
                type="button"
                className="road-act"
                onClick={() => goNotebook(sheet.chapter)}
                disabled={!sheet.chapter.id}
              >
                <b>Sổ lỗi sai</b>
                <span>Chỉ xem câu sai của chuyên đề này</span>
              </button>
            </div>
          </div>
        </div>
      ), document.body)}
    </article>
  );
}
