/* ============================================================
   ExamEditModal.jsx — Studio Chỉnh Sửa Đề Khoa Học & Trực Quan (v6)
   ------------------------------------------------------------
   - Full-bleed Studio layout (tràn đều màn hình, không trống 2 bên lề)
   - Sidebar trái: Chuyển đổi Danh sách chi tiết (trích đoạn câu + điểm)
     hoặc Lưới số gọn, tìm kiếm & lọc câu, thêm câu & chia điểm nhanh
   - Vùng soạn thảo chính: SVG icon sắc nét (không mất nét mũi tên),
     đổi dạng câu, xem trước công thức MathText, bài đọc & lời giải
   - Chống mất dữ liệu (isDirty + Ctrl+S + Esc guard)
   ============================================================ */
import { useEffect, useMemo, useRef, useState } from 'react';
import { updateTeacherExam } from '../../lib/classroom.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useTeacherPro } from '../../hooks/useTeacherPro.js';
import { resolveEntitlements, TEACHER_VIP_PRICE_TEXT } from '../../lib/entitlements.js';
import MathText from '../MathText.jsx';
import { IconClose, IconImage, IconScale, IconBook, IconSave } from '../Icons.jsx';

/* ---- SVG Icons sắc nét cho Studio (tránh lỗi ký tự Unicode bị nhỏ/mất nét) ---- */
const IcoBack = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);
const IcoUp = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);
const IcoDown = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14M5 12l7 7 7-7" />
  </svg>
);
const IcoPrev = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);
const IcoNext = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18l6-6-6-6" />
  </svg>
);
const IcoCopy = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);
const IcoEye = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/* ---- 4 dạng câu chuẩn THPT 2025 ---- */
const normType = (q) => {
  const t = q?.type;
  if (t === 'true_false' || t === 'short_answer' || t === 'essay') return t;
  return 'single_choice';
};
const round2 = (n) => Math.round(n * 100) / 100;
const rawPtsOf = (q) => {
  if (q?.points === '' || q?.points == null) return 0;
  const v = Number(q.points);
  return Number.isFinite(v) ? v : 0;
};
const ptsOf = (q) => {
  const v = Number(q?.points);
  return Number.isFinite(v) && v > 0 ? v : 1;
};
const blankQ = (type) => {
  if (type === 'true_false') {
    return { type, q: '', statements: [0, 1, 2, 3].map(() => ({ text: '', answer: true })), options: [], correct: -1, points: 1 };
  }
  if (type === 'short_answer') {
    return { type, q: '', answer: '', accepted: [], options: [], correct: -1, points: 0.25 };
  }
  if (type === 'essay') {
    return { type, q: '', answer: '', options: [], correct: -1, points: 1 };
  }
  return { type: 'single_choice', q: '', options: ['', '', '', ''], correct: 0, points: 0.25 };
};
const TYPE_LABEL = {
  single_choice: 'Trắc nghiệm',
  true_false: 'Đúng/Sai',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
};

const convertQuestionType = (q, nextType) => {
  const cur = normType(q);
  if (cur === nextType) return q;
  const base = {
    ...q,
    type: nextType,
    points: rawPtsOf(q) > 0 ? q.points : (nextType === 'true_false' || nextType === 'essay' ? 1 : 0.25),
  };
  if (nextType === 'true_false') {
    const existing = Array.isArray(q.statements) && q.statements.length === 4
      ? q.statements
      : [0, 1, 2, 3].map((k) => ({ text: q.options?.[k] || '', answer: Number(q.correct) === k }));
    return { ...base, statements: existing, options: [], correct: -1 };
  }
  if (nextType === 'short_answer') {
    const fallbackAns = cur === 'single_choice' && Number(q.correct) >= 0 ? (q.options?.[Number(q.correct)] || '') : (q.answer || '');
    return { ...base, answer: fallbackAns, accepted: q.accepted || [], options: [], correct: -1 };
  }
  if (nextType === 'essay') {
    return { ...base, answer: q.answer || '', options: [], correct: -1 };
  }
  const opts = Array.isArray(q.options) && q.options.length >= 2
    ? q.options
    : (Array.isArray(q.statements) && q.statements.length >= 2
      ? q.statements.map((s) => s.text || '')
      : ['', '', '', '']);
  return { ...base, options: opts, correct: Number(q.correct) >= 0 && Number(q.correct) < opts.length ? Number(q.correct) : 0 };
};

const getQuestionIssues = (q) => {
  const issues = [];
  if (!String(q?.q || '').trim()) issues.push('Chưa nhập nội dung câu hỏi');
  if (rawPtsOf(q) <= 0) issues.push('Điểm phải lớn hơn 0');
  const t = normType(q);
  if (t === 'single_choice') {
    const opts = q?.options || [];
    const filled = opts.filter((o) => String(o || '').trim()).length;
    if (filled < 2) issues.push('Cần ít nhất 2 phương án có nội dung');
    else {
      const cIdx = Number(q?.correct);
      if (cIdx < 0 || cIdx >= opts.length || !String(opts[cIdx] || '').trim()) {
        issues.push('Đáp án đúng đang trỏ vào phương án trống');
      }
    }
  } else if (t === 'true_false') {
    if ((q?.statements || []).length !== 4 || q.statements.some((s) => !String(s?.text || '').trim())) {
      issues.push('Đúng/Sai cần đủ 4 nhận định a, b, c, d có nội dung');
    }
  } else if (t === 'short_answer') {
    if (!String(q?.answer ?? q?.accepted?.[0] ?? '').trim()) {
      issues.push('Chưa nhập đáp án đúng cho câu trả lời ngắn');
    }
  }
  return issues;
};

/* ---- Ảnh minh hoạ ---- */
const fileToDataUrl = (file, maxW = 1000, quality = 0.75) => new Promise((resolve, reject) => {
  if (!file || !/^image\//.test(file.type)) { reject(new Error('File không phải là ảnh.')); return; }
  if (file.size > 10 * 1024 * 1024) { reject(new Error('Ảnh quá lớn (tối đa 10MB).')); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, maxW / img.width);
    const w = Math.max(1, Math.round(img.width * r));
    const h = Math.max(1, Math.round(img.height * r));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    resolve(c.toDataURL('image/jpeg', quality));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh này.')); };
  img.src = url;
});
const IMG_BUDGET = 850 * 1024;
const kb = (n) => `${Math.round(n / 1024)} KB`;

const fitTotal = (pts, target) => {
  const r = pts.map((p) => round2(p));
  if (!r.length) return r;
  const diff = round2(target - r.reduce((a, b) => a + b, 0));
  if (diff) r[r.length - 1] = round2(Math.max(0.01, r[r.length - 1] + diff));
  return r;
};

const SYM_GROUPS = [
  {
    name: 'Công thức (LaTeX $…$)',
    items: [
      { l: 'a/b', t: '$\\frac{a}{b}$', a: 7, b: 8, title: 'Phân số — gõ tử số đè lên "a"' },
      { l: '√x', t: '$\\sqrt{x}$', a: 7, b: 8, title: 'Căn bậc hai' },
      { l: 'x²', t: '$x^{2}$', a: 4, b: 5, title: 'Bình phương' },
      { l: 'xⁿ', t: '$x^{}$', a: 4, b: 4, title: 'Lũy thừa — gõ số mũ vào chỗ trống' },
      { l: 'x₁', t: '$x_{}$', a: 4, b: 4, title: 'Chỉ số dưới' },
      { l: '(a;b)', t: '$\\left(a; b\\right)$', a: 8, b: 8, title: 'Khoảng' },
      { l: 'sin', t: '$\\sin x$', a: 6, b: 6, title: 'Sin' },
      { l: 'cos', t: '$\\cos x$', a: 6, b: 6, title: 'Cos' },
      { l: 'lim', t: '$\\lim_{x\\to 0}$', a: 6, b: 6, title: 'Giới hạn' },
    ],
  },
  {
    name: 'Hy Lạp',
    items: [
      { l: 'α', t: 'α' }, { l: 'β', t: 'β' }, { l: 'γ', t: 'γ' }, { l: 'δ', t: 'δ' },
      { l: 'θ', t: 'θ' }, { l: 'λ', t: 'λ' }, { l: 'μ', t: 'μ' }, { l: 'π', t: 'π' },
      { l: 'σ', t: 'σ' }, { l: 'φ', t: 'φ' }, { l: 'ω', t: 'ω' }, { l: 'Δ', t: 'Δ' },
      { l: 'Σ', t: 'Σ' }, { l: 'Ω', t: 'Ω' },
    ],
  },
  {
    name: 'So sánh & tập hợp',
    items: [
      { l: '≠', t: '≠' }, { l: '≈', t: '≈' }, { l: '≤', t: '≤' }, { l: '≥', t: '≥' },
      { l: '±', t: '±' }, { l: '×', t: '×' }, { l: '÷', t: '÷' }, { l: '°', t: '°' },
      { l: '∈', t: '∈' }, { l: '∉', t: '∉' }, { l: '⊂', t: '⊂' }, { l: '∪', t: '∪' },
      { l: '∩', t: '∩' }, { l: '∅', t: '∅' }, { l: 'ℝ', t: 'ℝ' }, { l: 'ℕ', t: 'ℕ' },
      { l: 'ℤ', t: 'ℤ' }, { l: '∞', t: '∞' }, { l: '⇒', t: '⇒' }, { l: '⇔', t: '⇔' },
    ],
  },
  {
    name: 'Hóa học',
    items: [
      { l: '→', t: '→' }, { l: '⇌', t: '⇌' }, { l: '↑', t: '↑' }, { l: '↓', t: '↓' },
      { l: '₂', t: '₂' }, { l: '₃', t: '₃' }, { l: '₄', t: '₄' },
      { l: '⁺', t: '⁺' }, { l: '⁻', t: '⁻' }, { l: '²⁺', t: '²⁺' }, { l: '³⁺', t: '³⁺' },
      { l: '²⁻', t: '²⁻' }, { l: '³⁻', t: '³⁻' }, { l: '⊥', t: '⊥' },
    ],
  },
  {
    name: 'Mũ & chỉ số',
    items: [
      { l: '²', t: '²' }, { l: '³', t: '³' }, { l: '⁴', t: '⁴' }, { l: 'ⁿ', t: 'ⁿ' },
      { l: '₀', t: '₀' }, { l: '₁', t: '₁' }, { l: '½', t: '½' }, { l: '¼', t: '¼' },
      { l: '⅓', t: '⅓' }, { l: '‰', t: '‰' },
    ],
  },
];

function SymbolBar({ onInsert }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="ee-chip-btn">
        <span>∑</span>
        <span>Ký hiệu &amp; công thức</span>
      </button>
    );
  }
  return (
    <div style={{
      border: '1px solid var(--t-border)', borderRadius: 16,
      background: 'var(--t-surface-2)', padding: '12px 14px', marginBottom: 12,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <small style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--t-ink-muted)' }}>
          Chạm vào ký hiệu để chèn tại vị trí con trỏ
        </small>
        <button
          type="button"
          onClick={() => setOpen(false)}
          style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--t-accent)', fontSize: 13.5, fontWeight: 700 }}
        >
          Thu gọn ▴
        </button>
      </div>
      <div style={{ maxHeight: 170, overflowY: 'auto', display: 'grid', gap: 8 }}>
        {SYM_GROUPS.map((g) => (
          <div key={g.name}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--t-ink-faint)', marginBottom: 4 }}>{g.name}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {g.items.map((it) => (
                <button
                  key={it.l}
                  type="button"
                  title={it.title || `Chèn ${it.l}`}
                  onClick={() => onInsert(it)}
                  style={{
                    minWidth: 38, padding: '5px 9px', borderRadius: 10,
                    border: '1px solid var(--t-border)', background: 'var(--t-surface-0)',
                    color: 'var(--t-ink)', fontSize: 14, fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  {it.l}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const S = {
  card: {
    background: 'var(--t-surface-0)',
    border: '1px solid var(--t-border)',
    borderRadius: 20,
    padding: '22px 26px',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(15, 23, 42, 0.06)',
  },
  label: {
    display: 'block',
    fontSize: 14,
    fontWeight: 700,
    color: 'var(--t-ink-2)',
    margin: '0 0 7px',
  },
  input: {
    width: '100%',
    minHeight: 44,
    padding: '10px 14px',
    borderRadius: 14,
    border: '1px solid var(--t-border-strong)',
    background: 'var(--t-surface-0)',
    color: 'var(--t-ink)',
    fontSize: 15.5,
    fontWeight: 500,
    fontFamily: 'inherit',
    boxSizing: 'border-box',
  },
  btn: {
    minHeight: 38,
    padding: '7px 16px',
    borderRadius: 999,
    border: '1px solid transparent',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 650,
    fontFamily: 'inherit',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    transition: 'all .14s ease',
    whiteSpace: 'nowrap',
  },
};

const Row = ({ children }) => (
  <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
    {children}
  </div>
);

const Switch = ({ label, checked, onChange, hint }) => (
  <label style={{
    display: 'flex',
    gap: 12,
    alignItems: 'flex-start',
    cursor: 'pointer',
    padding: '13px 15px',
    borderRadius: 16,
    border: `1px solid ${checked ? 'color-mix(in srgb, var(--t-accent) 45%, transparent)' : 'var(--t-border)'}`,
    background: checked ? 'var(--t-accent-subtle)' : 'var(--t-surface-2)',
    transition: 'border-color .15s ease, background .15s ease',
  }}>
    <input
      type="checkbox"
      checked={!!checked}
      onChange={(e) => onChange(e.target.checked)}
      style={{ width: 19, height: 19, marginTop: 2, accentColor: 'var(--t-accent)', flexShrink: 0, cursor: 'pointer' }}
    />
    <span>
      <b style={{ fontSize: 15, fontWeight: 700, color: 'var(--t-ink)', display: 'block', lineHeight: 1.35 }}>{label}</b>
      {hint && <small style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--t-ink-muted)', display: 'block', marginTop: 2, lineHeight: 1.4 }}>{hint}</small>}
    </span>
  </label>
);

export default function ExamEditModal({
  exam,
  classes = [],
  isTeacherVip = undefined,
  onRequestUpgrade = null,
  onClose,
  onSaved,
  onUploadImage,
}) {
  const { user, tier } = useAuth();
  const pro = useTeacherPro();
  const vipUnlocked = typeof isTeacherVip === 'boolean'
    ? isTeacherVip
    : resolveEntitlements({ user, pro, tier, userRole: 'teacher' }).isTeacherVip;

  const [activeTab, setActiveTab] = useState('questions');
  const [navView, setNavView] = useState('list'); // 'list' (khoa học, có trích đoạn) | 'grid' (lưới số)
  const [title, setTitle] = useState(exam.title || '');
  const [description, setDescription] = useState(exam.description || '');
  const [duration, setDuration] = useState(exam.duration || 15);
  const [subject, setSubject] = useState(exam.subject || '');
  const [grade, setGrade] = useState(exam.grade ? String(exam.grade) : '');
  const [classId, setClassId] = useState(exam.classId || '');
  const [showAnswerAfter, setShowAnswerAfter] = useState(exam.showAnswerAfter ?? true);
  const [allowRetry, setAllowRetry] = useState(exam.allowRetry ?? false);
  const [shuffle, setShuffle] = useState(exam.shuffle ?? false);
  const [displayMode, setDisplayMode] = useState(exam.displayMode || 'auto');
  const [gradeType, setGradeType] = useState(exam.gradeType || '');

  const [opensAt, setOpensAt] = useState(() => (exam.opensAt ? toLocalInput(exam.opensAt) : ''));
  const [closesAt, setClosesAt] = useState(() => (exam.closesAt ? toLocalInput(exam.closesAt) : ''));

  const [proctor, setProctor] = useState(() => ({
    fullscreenLock: true, tabSwitchLimit: 3, blockCopyPaste: true, strictMode: true,
    camera: 'off',
    snapshotOnEvent: true, maxSnapshots: 15, retentionDays: 30,
    blockDevTools: true, blockPrintScreen: true, blockLongBlur: true, allowPauseByTeacher: true,
    blurOnFocusLost: true, singleDeviceLock: true, blockMultiScreen: true, watermark: true,
    audioMonitor: false, requireAiModel: false, lockdown: false,
    motionGuard: true, softToHard: 5,
    ...(exam.proctor || {}),
    cameraChecks: { noFace: true, multiFace: true, lookAway: true, handRaise: true, phoneLike: true, ...(exam.proctor?.cameraChecks || {}) },
  }));

  const [questions, setQuestions] = useState(() => (exam.questions || []).map((q) => ({
    ...q,
    type: normType(q),
    ...(normType(q) === 'short_answer'
      ? { _origAnswer: String(q.answer ?? (q.accepted?.[0] || '')).trim().replace(/\./g, ',') }
      : {}),
  })));
  const [openQ, setOpenQ] = useState(0);
  const [qSearch, setQSearch] = useState('');
  const [qFilter, setQFilter] = useState('all');
  const [previewMode, setPreviewMode] = useState(false);
  const [showPassageBox, setShowPassageBox] = useState(false);
  const [showExplainBox, setShowExplainBox] = useState(false);
  const [imgBusy, setImgBusy] = useState(-1);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [typePts, setTypePts] = useState({ single_choice: '0.25', true_false: '1', short_answer: '0.25', essay: '1' });
  const [targetTotal, setTargetTotal] = useState('10');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const markDirty = () => { if (!isDirty) setIsDirty(true); };
  const editorScrollRef = useRef(null);
  const fieldRef = useRef(null);
  const targetRef = useRef({ type: 'q', i: 0 });

  const selectQuestion = (idx) => {
    setOpenQ(idx);
    setShowPassageBox(false);
    setShowExplainBox(false);
    editorScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const insertSym = (it) => {
    const el = fieldRef.current;
    if (!el) return;
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    const next = el.value.slice(0, s) + it.t + el.value.slice(e);
    const a = s + (it.a ?? it.t.length);
    const b = s + (it.b ?? it.a ?? it.t.length);
    const tgt = targetRef.current;
    markDirty();
    if (tgt.type === 'opt') {
      setQuestions((qs) => qs.map((qq, k) => (
        k === tgt.i ? { ...qq, options: (qq.options || []).map((o, k2) => (k2 === tgt.oi ? next : o)) } : qq
      )));
    } else if (tgt.type === 'stmt') {
      setQuestions((qs) => qs.map((qq, k) => (
        k === tgt.i ? { ...qq, statements: (qq.statements || []).map((st, k2) => (k2 === tgt.si ? { ...st, text: next } : st)) } : qq
      )));
    } else if (tgt.type === 'sa' || tgt.type === 'essay') {
      patchQ(tgt.i, { answer: next });
    } else if (tgt.type === 'explanation') {
      patchQ(tgt.i, { explanation: next });
    } else {
      patchQ(tgt.i, { q: next });
    }
    requestAnimationFrame(() => {
      try { el.focus(); el.setSelectionRange(a, b); } catch { /* */ }
    });
  };

  const totalPoints = useMemo(() => round2(questions.reduce((s, q) => s + rawPtsOf(q), 0)), [questions]);
  const issuesByQ = useMemo(() => questions.map(getQuestionIssues), [questions]);
  const incompleteCount = useMemo(() => issuesByQ.filter((list) => list.length > 0).length, [issuesByQ]);

  const promptVipProctor = () => {
    const msg = `Giám sát Camera AI & Chế độ Siêu chặt thuộc gói Giáo viên VIP (${TEACHER_VIP_PRICE_TEXT}/năm).`;
    if (typeof onRequestUpgrade === 'function') onRequestUpgrade(msg);
    else if (typeof window !== 'undefined') window.location.hash = 'profile?tab=vip';
  };
  const VIP_PROCTOR_KEYS = ['camera', 'audioMonitor', 'requireAiModel', 'singleDeviceLock', 'blockMultiScreen', 'blockDevTools', 'blockPrintScreen', 'snapshotOnEvent', 'strictMode', 'lockdown'];
  const setP = (patch) => {
    if (!vipUnlocked && Object.entries(patch).some(([k, v]) => VIP_PROCTOR_KEYS.includes(k) && v && v !== 'off')) {
      promptVipProctor();
      return;
    }
    markDirty();
    setProctor((p) => ({ ...p, ...patch }));
  };
  const setPC = (patch) => {
    if (!vipUnlocked) { promptVipProctor(); return; }
    markDirty();
    setProctor((p) => ({ ...p, cameraChecks: { ...p.cameraChecks, ...patch } }));
  };
  const toggleLockdown = () => {
    if (!vipUnlocked) { promptVipProctor(); return; }
    markDirty();
    setProctor((p) => {
      const next = !p.lockdown;
      return {
        ...p,
        lockdown: next,
        strictMode: true,
        fullscreenLock: true,
        blockCopyPaste: true,
        blockDevTools: true,
        blockPrintScreen: true,
        blockLongBlur: true,
        blurOnFocusLost: true,
        singleDeviceLock: true,
        blockMultiScreen: true,
        watermark: true,
        motionGuard: true,
        ...(next ? {
          tabSwitchLimit: Math.min(p.tabSwitchLimit || 3, 2),
          softToHard: 3,
          camera: p.camera === 'off' ? 'required' : p.camera,
          requireAiModel: true,
          audioMonitor: true,
          snapshotOnEvent: true,
          cameraChecks: { noFace: true, multiFace: true, lookAway: true, handRaise: true, phoneLike: true },
        } : {}),
      };
    });
  };

  const patchQ = (i, patch) => {
    markDirty();
    setQuestions((qs) => qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  };
  const addQ = (type = 'single_choice') => {
    markDirty();
    setQuestions((qs) => {
      const next = [...qs, blankQ(type)];
      selectQuestion(next.length - 1);
      return next;
    });
    setActiveTab('questions');
  };
  const duplicateQ = (i) => {
    markDirty();
    setQuestions((qs) => {
      const src = qs[i];
      if (!src) return qs;
      const copy = JSON.parse(JSON.stringify(src));
      const next = [...qs.slice(0, i + 1), copy, ...qs.slice(i + 1)];
      selectQuestion(i + 1);
      return next;
    });
  };
  const moveQ = (i, dir) => {
    const target = i + dir;
    if (target < 0 || target >= questions.length) return;
    markDirty();
    setQuestions((qs) => {
      const next = [...qs];
      const [item] = next.splice(i, 1);
      next.splice(target, 0, item);
      selectQuestion(target);
      return next;
    });
  };
  const delQ = (i) => {
    markDirty();
    setQuestions((qs) => {
      const next = qs.filter((_, k) => k !== i);
      if (openQ >= next.length) selectQuestion(Math.max(0, next.length - 1));
      return next;
    });
  };

  const attachImage = async (i, file) => {
    setErr('');
    setImgBusy(i);
    try {
      const src = onUploadImage ? await onUploadImage(file) : await fileToDataUrl(file);
      patchQ(i, { image: src });
    } catch (e) {
      setErr(`Câu ${i + 1}: ${e.message || 'không thêm được ảnh.'}`);
    } finally {
      setImgBusy(-1);
    }
  };
  const imgBytes = useMemo(
    () => questions.reduce((s2, q) => s2 + (typeof q.image === 'string' && q.image.startsWith('data:') ? q.image.length : 0), 0),
    [questions],
  );

  const counts = useMemo(() => {
    const c = { single_choice: 0, true_false: 0, short_answer: 0, essay: 0 };
    questions.forEach((q) => { c[normType(q)] += 1; });
    return c;
  }, [questions]);
  const subtotal = (t) => round2(questions.reduce((s2, q) => s2 + (normType(q) === t ? rawPtsOf(q) : 0), 0));
  const applyTypePts = (map = typePts) => {
    markDirty();
    setQuestions((qs) => qs.map((q) => {
      const v = Number(String(map[normType(q)]).replace(',', '.'));
      return Number.isFinite(v) && v > 0 ? { ...q, points: v } : q;
    }));
  };
  const presetTHPT = () => {
    const isMath = /to[aá]n/i.test(subject || '');
    const m = { single_choice: '0.25', true_false: '1', short_answer: isMath ? '0.5' : '0.25', essay: '1' };
    setTypePts(m);
    applyTypePts(m);
  };
  const tNum = Number(String(targetTotal).replace(',', '.'));
  const tOk = Number.isFinite(tNum) && tNum > 0 && questions.length > 0;
  const scaleTotal = () => {
    if (!tOk) return;
    markDirty();
    const sum = questions.reduce((s2, q) => s2 + ptsOf(q), 0) || 1;
    const pts = fitTotal(questions.map((q) => (ptsOf(q) / sum) * tNum), tNum);
    setQuestions((qs) => qs.map((q, k) => ({ ...q, points: pts[k] })));
  };
  const evenTotal = () => {
    if (!tOk) return;
    markDirty();
    const pts = fitTotal(questions.map(() => tNum / questions.length), tNum);
    setQuestions((qs) => qs.map((q, k) => ({ ...q, points: pts[k] })));
  };

  const filteredIndices = useMemo(() => {
    const kw = qSearch.trim().toLowerCase();
    return questions
      .map((q, i) => ({ q, i }))
      .filter(({ q, i }) => {
        if (qFilter === 'incomplete' && issuesByQ[i].length === 0) return false;
        if (['single_choice', 'true_false', 'short_answer', 'essay'].includes(qFilter) && normType(q) !== qFilter) return false;
        if (kw) {
          const text = `${i + 1} ${q.q || ''} ${(q.options || []).join(' ')}`.toLowerCase();
          if (!text.includes(kw)) return false;
        }
        return true;
      })
      .map(({ i }) => i);
  }, [questions, issuesByQ, qFilter, qSearch]);

  const activeQIndex = openQ >= 0 && openQ < questions.length ? openQ : (questions.length > 0 ? 0 : -1);
  const activeQ = activeQIndex >= 0 ? questions[activeQIndex] : null;
  const activeIssues = activeQIndex >= 0 ? (issuesByQ[activeQIndex] || []) : [];

  const requestClose = () => {
    if (isDirty) setConfirmExit(true);
    else onClose?.();
  };

  const save = async () => {
    setErr('');
    if (!title.trim()) { setErr('Vui lòng nhập tiêu đề đề thi.'); setActiveTab('info'); return false; }
    if (!duration || Number(duration) < 1) { setErr('Thời gian làm bài tối thiểu 1 phút.'); setActiveTab('info'); return false; }
    if (questions.length === 0) { setErr('Đề thi phải có ít nhất 1 câu hỏi.'); setActiveTab('questions'); return false; }
    if (opensAt && closesAt && new Date(closesAt) <= new Date(opensAt)) {
      setErr('Thời gian đóng đề phải sau thời gian mở đề.');
      setActiveTab('info');
      return false;
    }

    const firstBadIdx = issuesByQ.findIndex((list) => list.length > 0);
    if (firstBadIdx !== -1) {
      setErr(`Câu ${firstBadIdx + 1}: ${issuesByQ[firstBadIdx][0]}.`);
      setActiveTab('questions');
      selectQuestion(firstBadIdx);
      return false;
    }
    if (imgBytes > IMG_BUDGET) {
      setErr(`Tổng dung lượng ảnh nhúng đang là ${kb(imgBytes)} (nên dưới ${kb(IMG_BUDGET)}). Hãy xoá hoặc thay bằng ảnh nhỏ hơn.`);
      return false;
    }

    setSaving(true);
    try {
      const cleaned = questions.map((q) => {
        const t = normType(q);
        const base = {
          type: t,
          q: String(q.q).trim(),
          points: round2(rawPtsOf(q)),
          ...(q.image ? { image: q.image, ...(q.imageAlt ? { imageAlt: String(q.imageAlt).trim() } : {}) } : {}),
          ...(String(q.passage || '').trim() ? { passage: String(q.passage).trim() } : {}),
          ...(String(q.instruction || '').trim() ? { instruction: String(q.instruction).trim() } : {}),
          ...(q.section ? { section: q.section } : {}),
          ...(q.bloom ? { bloom: q.bloom } : {}),
          ...(q.topic ? { topic: q.topic } : {}),
          ...(String(q.explanation || '').trim() ? { explanation: String(q.explanation).trim() } : {}),
        };
        if (t === 'true_false') {
          return {
            ...base,
            options: [],
            correct: -1,
            statements: q.statements.map((s) => ({ text: String(s.text).trim(), answer: s.answer === true })),
          };
        }
        if (t === 'essay') {
          return { ...base, options: [], correct: -1, answer: String(q.answer ?? '').trim() };
        }
        if (t === 'short_answer') {
          const vi = String(q.answer ?? q.accepted?.[0] ?? '').trim();
          const edited = vi.replace(/\./g, ',') !== (q._origAnswer || '');
          const extraAccepted = edited ? [] : (q.accepted || []);
          return {
            ...base,
            options: [],
            correct: -1,
            answer: vi,
            accepted: [...new Set([vi, vi.replace(/,/g, '.'), ...extraAccepted].map((x) => String(x ?? '').trim()))].filter(Boolean),
          };
        }
        const kept = (q.options || [])
          .map((o, idx) => ({ text: String(o).trim(), idx }))
          .filter((x) => x.text);
        const mappedCorrect = kept.findIndex((x) => x.idx === Number(q.correct));
        return {
          ...base,
          options: kept.map((x) => x.text),
          correct: mappedCorrect >= 0 ? mappedCorrect : 0,
        };
      });
      const sumPoints = round2(cleaned.reduce((s, q) => s + q.points, 0));

      await updateTeacherExam(exam.id, {
        title: title.trim(),
        description: description.trim(),
        duration: Number(duration),
        subject: subject.trim(),
        grade: grade.trim(),
        classId: classId || '',
        isDraft: !classId,
        showAnswerAfter,
        allowRetry,
        shuffle,
        displayMode,
        gradeType: ['tx', 'dgk', 'ckk'].includes(gradeType) ? gradeType : '',
        opensAt: opensAt ? new Date(opensAt) : null,
        closesAt: closesAt ? new Date(closesAt) : null,
        proctor,
        questions: cleaned,
        totalPoints: sumPoints,
      });
      setIsDirty(false);
      onSaved?.({
        ...exam,
        title: title.trim(), description: description.trim(), duration: Number(duration),
        subject: subject.trim(), grade: grade.trim(),
        classId: classId || '',
        isDraft: !classId, showAnswerAfter, allowRetry, shuffle, displayMode,
        gradeType: ['tx', 'dgk', 'ckk'].includes(gradeType) ? gradeType : '',
        proctor,
        opensAt: opensAt ? new Date(opensAt) : null,
        closesAt: closesAt ? new Date(closesAt) : null,
        questions: cleaned, totalPoints: sumPoints,
      });
      onClose?.();
      return true;
    } catch (e) {
      setErr(e.message || 'Không lưu được đề.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveRef = useRef(save);
  saveRef.current = save;
  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current?.();
      } else if (e.key === 'Escape' && dirtyRef.current) {
        e.preventDefault();
        e.stopPropagation();
        setConfirmExit(true);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const TABS = [
    { id: 'questions', label: `Câu hỏi (${questions.length})` },
    { id: 'info', label: 'Thông tin & Giao đề' },
    { id: 'proctor', label: 'Giám sát & Bảo mật' },
  ];

  const hasPassage = Boolean(activeQ?.passage || activeQ?.instruction || showPassageBox);
  const hasExplain = Boolean(activeQ?.explanation || showExplainBox);

  return (
    <div
      className="t-shell"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100000,
        background: 'var(--t-bg)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--t-font-sans, inherit)',
      }}
    >
      <style>{`
        .ee-workspace {
          flex: 1;
          min-height: 0;
          display: flex;
          overflow: hidden;
        }
        .ee-sidebar {
          width: 350px;
          flex-shrink: 0;
          background: var(--t-surface-0);
          border-right: 1px solid var(--t-border);
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .ee-main-pane {
          flex: 1;
          min-width: 0;
          overflow-y: auto;
          padding: 24px clamp(20px, 3.5vw, 44px) 48px;
        }
        .ee-main-inner {
          max-width: 980px;
          margin: 0 auto;
        }
        .ee-q-item {
          width: 100%;
          text-align: left;
          padding: 11px 13px;
          border-radius: 14px;
          border: 1px solid transparent;
          background: transparent;
          cursor: pointer;
          display: grid;
          gap: 4px;
          transition: background .12s ease, border-color .12s ease;
        }
        .ee-q-item:hover {
          background: var(--t-surface-2);
        }
        .ee-q-item.active {
          background: var(--t-accent-subtle);
          border-color: color-mix(in srgb, var(--t-accent) 38%, transparent);
        }
        .ee-q-tile {
          position: relative;
          height: 42px;
          border-radius: 12px;
          font-size: 14.5px;
          font-weight: 700;
          cursor: pointer;
          transition: transform .12s ease, border-color .12s ease;
        }
        .ee-q-tile:hover {
          transform: translateY(-1px);
          border-color: var(--t-accent) !important;
        }
        .ee-chip-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 13px;
          border-radius: 999px;
          border: 1px solid var(--t-border);
          background: var(--t-surface-2);
          color: var(--t-ink-2);
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }
        .ee-chip-btn:hover {
          border-color: var(--t-accent);
          color: var(--t-accent);
        }
        .ee-seg-group {
          display: inline-flex;
          align-items: center;
          background: var(--t-surface-2);
          border: 1px solid var(--t-border);
          border-radius: 12px;
          padding: 3px;
          gap: 2px;
        }
        .ee-seg-btn {
          border: none;
          background: transparent;
          color: var(--t-ink-2);
          font-size: 13.5px;
          font-weight: 650;
          height: 32px;
          padding: 0 11px;
          border-radius: 9px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          white-space: nowrap;
        }
        .ee-seg-btn:hover:not(:disabled) {
          background: var(--t-surface-0);
          color: var(--t-ink);
        }
        .ee-seg-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .ee-pts-box {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 8px 0 12px;
          border-radius: 12px;
          background: var(--t-surface-2);
          border: 1px solid var(--t-border);
          font-size: 13.5px;
          font-weight: 700;
          color: var(--t-ink-2);
        }
        .t-shell .ee-pts-input {
          width: 68px !important;
          min-height: 28px !important;
          height: 28px !important;
          padding: 2px 6px !important;
          border: none !important;
          background: var(--t-surface-0) !important;
          border-radius: 8px !important;
          color: var(--t-ink) !important;
          font-size: 14.5px !important;
          font-weight: 800 !important;
          text-align: center !important;
          outline: none !important;
          box-shadow: none !important;
        }
        .t-shell .ee-type-select {
          width: auto !important;
          min-height: 34px !important;
          height: 34px !important;
          padding: 4px 12px !important;
          border-radius: 999px !important;
          background: var(--t-accent-subtle) !important;
          color: var(--t-accent) !important;
          border: 1px solid color-mix(in srgb, var(--t-accent) 28%, transparent) !important;
          font-size: 13.5px !important;
          font-weight: 700 !important;
          cursor: pointer;
        }
        .ee-opt-row {
          display: flex;
          gap: 12px;
          align-items: center;
          padding: 8px 12px;
          border-radius: 16px;
          transition: border-color .15s ease, background .15s ease;
        }
        .ee-opt-del {
          opacity: 0.45;
          transition: opacity .15s ease;
        }
        .ee-opt-row:hover .ee-opt-del {
          opacity: 1;
        }
        @media (max-width: 960px) {
          .ee-workspace {
            flex-direction: column;
            overflow-y: auto;
          }
          .ee-sidebar {
            width: 100%;
            border-right: none;
            border-bottom: 1px solid var(--t-border);
            max-height: 360px;
          }
          .ee-main-pane {
            overflow-y: visible;
            padding: 16px;
          }
        }
      `}</style>

      {/* ===== HEADER STUDIO CỐ ĐỊNH ===== */}
      <header style={{
        background: 'var(--t-surface-0)',
        borderBottom: '1px solid var(--t-border)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        flexWrap: 'wrap',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 320px' }}>
          <button
            type="button"
            onClick={requestClose}
            title="Quay lại danh sách đề"
            style={{
              width: 40,
              height: 40,
              borderRadius: 999,
              border: '1px solid var(--t-border-strong)',
              background: 'var(--t-surface-0)',
              color: 'var(--t-ink)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <IcoBack />
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{
                margin: 0,
                fontSize: 'clamp(1.1rem, 1.5vw, 1.32rem)',
                fontWeight: 800,
                color: 'var(--t-ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}>
                {title.trim() || 'Chỉnh sửa đề thi'}
              </h2>
              <span style={{
                padding: '3px 11px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 700,
                background: classId ? 'var(--t-status-ok-subtle)' : 'var(--t-surface-2)',
                color: classId ? 'var(--t-status-ok)' : 'var(--t-ink-2)',
                flexShrink: 0,
              }}>
                {classId ? 'Đã gắn lớp' : 'Bản nháp'}
              </span>
              {isDirty && (
                <span style={{
                  padding: '3px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  background: 'var(--t-status-warn-subtle)',
                  color: 'var(--t-status-warn)',
                  flexShrink: 0,
                }}>
                  Chưa lưu
                </span>
              )}
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--t-ink-muted)', marginTop: 2, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {exam.token && <span>Mã đề: <b>{exam.token}</b></span>}
              <span>· <b>{questions.length}</b> câu</span>
              <span>· <b>{totalPoints}</b> điểm</span>
              <span>· <b>{duration || 0}</b> phút</span>
              {incompleteCount > 0 && (
                <button
                  type="button"
                  onClick={() => { setActiveTab('questions'); setQFilter('incomplete'); }}
                  style={{ border: 'none', background: 'none', padding: 0, color: 'var(--t-status-warn)', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  · ⚠ {incompleteCount} câu cần kiểm tra
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Segmented Tab Control */}
        <nav style={{
          display: 'inline-flex',
          gap: 4,
          padding: 4,
          borderRadius: 999,
          background: 'var(--t-surface-2)',
          border: '1px solid var(--t-border)',
          flexWrap: 'wrap',
        }}>
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  ...S.btn,
                  minHeight: 36,
                  padding: '5px 16px',
                  fontSize: 14,
                  fontWeight: active ? 750 : 600,
                  background: active ? 'var(--t-surface-0)' : 'transparent',
                  color: active ? 'var(--t-ink)' : 'var(--t-ink-muted)',
                  boxShadow: active ? '0 2px 8px rgba(15, 23, 42, 0.08)' : 'none',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          title="Lưu thay đổi (Ctrl+S)"
          style={{
            ...S.btn,
            minHeight: 40,
            padding: '7px 20px',
            fontSize: 14.5,
            fontWeight: 700,
            background: 'var(--t-accent)',
            color: 'var(--t-accent-ink)',
            boxShadow: '0 4px 14px rgba(37, 99, 235, 0.25)',
            opacity: saving ? 0.65 : 1,
          }}
        >
          <IconSave size={16} />
          <span>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</span>
        </button>
      </header>

      {/* ===== THANH XÁC NHẬN THOÁT KHI CHƯA LƯU ===== */}
      {confirmExit && (
        <div style={{
          padding: '11px 24px',
          background: 'var(--t-status-warn-subtle)',
          borderBottom: '1px solid var(--t-status-warn)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--t-status-warn)' }}>
            Bạn có thay đổi chưa lưu. Bạn muốn làm gì?
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setConfirmExit(false)} style={{ ...S.btn, minHeight: 34, background: 'var(--t-surface-0)', color: 'var(--t-ink)', border: '1px solid var(--t-border)' }}>
              Ở lại sửa tiếp
            </button>
            <button type="button" onClick={() => onClose?.()} style={{ ...S.btn, minHeight: 34, background: 'var(--t-status-err-subtle)', color: 'var(--t-status-err)' }}>
              Bỏ thay đổi &amp; thoát
            </button>
            <button type="button" onClick={save} disabled={saving} style={{ ...S.btn, minHeight: 34, background: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}>
              Lưu &amp; đóng
            </button>
          </div>
        </div>
      )}

      {/* ===== ERROR BANNER ===== */}
      {err && (
        <div style={{
          padding: '11px 24px',
          background: 'var(--t-status-err-subtle)',
          borderBottom: '1px solid var(--t-status-err)',
          color: 'var(--t-status-err)',
          fontSize: 14.5,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          <span>{err}</span>
          <button type="button" onClick={() => setErr('')} style={{ border: 'none', background: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 800, fontSize: 16 }}>✕</button>
        </div>
      )}

      {/* ==================== TAB 1: CÂU HỎI & ĐÁP ÁN (TRÀN MÀN HÌNH 2 KHUNG) ==================== */}
      {activeTab === 'questions' && (
        <div className="ee-workspace">
          {/* --- SIDEBAR TRÁI CỐ ĐỊNH SÁT LỀ --- */}
          <aside className="ee-sidebar">
            {/* Bộ lọc & Chuyển kiểu xem */}
            <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--t-border)', display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--t-ink)' }}>
                  Câu hỏi ({questions.length})
                </span>
                <div className="ee-seg-group">
                  <button
                    type="button"
                    className="ee-seg-btn"
                    onClick={() => setNavView('list')}
                    style={{
                      height: 28, fontSize: 12.5, padding: '0 10px',
                      background: navView === 'list' ? 'var(--t-surface-0)' : 'transparent',
                      color: navView === 'list' ? 'var(--t-ink)' : 'var(--t-ink-muted)',
                    }}
                  >
                    Danh sách
                  </button>
                  <button
                    type="button"
                    className="ee-seg-btn"
                    onClick={() => setNavView('grid')}
                    style={{
                      height: 28, fontSize: 12.5, padding: '0 10px',
                      background: navView === 'grid' ? 'var(--t-surface-0)' : 'transparent',
                      color: navView === 'grid' ? 'var(--t-ink)' : 'var(--t-ink-muted)',
                    }}
                  >
                    Lưới số
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Tìm câu hoặc từ khoá..."
                style={{ ...S.input, minHeight: 38, fontSize: 14, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)' }}
              />
              <select
                value={qFilter}
                onChange={(e) => setQFilter(e.target.value)}
                style={{ ...S.input, minHeight: 38, fontSize: 14, background: 'var(--t-surface-2)', border: '1px solid var(--t-border)' }}
              >
                <option value="all">Tất cả ({questions.length})</option>
                <option value="single_choice">Trắc nghiệm ({counts.single_choice})</option>
                <option value="true_false">Đúng / Sai ({counts.true_false})</option>
                <option value="short_answer">Trả lời ngắn ({counts.short_answer})</option>
                <option value="essay">Tự luận ({counts.essay})</option>
                <option value="incomplete">⚠ Cần kiểm tra ({incompleteCount})</option>
              </select>
            </div>

            {/* Danh sách / Lưới câu hỏi cuộn độc lập */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
              {filteredIndices.length === 0 ? (
                <div style={{ fontSize: 14, color: 'var(--t-ink-muted)', textAlign: 'center', padding: '20px 8px' }}>
                  Không có câu nào khớp bộ lọc.
                </div>
              ) : navView === 'list' ? (
                <div style={{ display: 'grid', gap: 6 }}>
                  {filteredIndices.map((idx) => {
                    const q = questions[idx];
                    const isActive = idx === activeQIndex;
                    const list = issuesByQ[idx] || [];
                    const warn = list.length > 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => selectQuestion(idx)}
                        className={`ee-q-item${isActive ? ' active' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 800, color: isActive ? 'var(--t-accent)' : 'var(--t-ink)' }}>
                            Câu {idx + 1}
                            <span style={{ fontWeight: 600, color: 'var(--t-ink-muted)', marginLeft: 6 }}>
                              · {TYPE_LABEL[normType(q)]}
                            </span>
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: warn ? 'var(--t-status-warn)' : 'var(--t-ink-muted)' }}>
                            {warn && '⚠'} {round2(rawPtsOf(q))}đ
                          </span>
                        </div>
                        <div style={{
                          fontSize: 13.5,
                          color: 'var(--t-ink-2)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {String(q.q || '(Chưa có nội dung)')}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
                  {filteredIndices.map((idx) => {
                    const isActive = idx === activeQIndex;
                    const list = issuesByQ[idx] || [];
                    const warn = list.length > 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className="ee-q-tile"
                        onClick={() => selectQuestion(idx)}
                        title={warn ? `Câu ${idx + 1}: ${list[0]}` : `Câu ${idx + 1}`}
                        style={{
                          border: isActive
                            ? '2px solid var(--t-accent)'
                            : `1px solid ${warn ? 'var(--t-status-warn)' : 'var(--t-border)'}`,
                          background: isActive ? 'var(--t-accent)' : 'var(--t-surface-0)',
                          color: isActive ? 'var(--t-accent-ink)' : 'var(--t-ink)',
                        }}
                      >
                        {idx + 1}
                        {warn && !isActive && (
                          <span style={{ position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 999, background: 'var(--t-status-warn)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chân Sidebar: Thêm câu + Chia điểm nhanh */}
            <div style={{ padding: 14, borderTop: '1px solid var(--t-border)', background: 'var(--t-surface-0)', display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                {['single_choice', 'true_false', 'short_answer', 'essay'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addQ(t)}
                    style={{
                      ...S.btn,
                      minHeight: 34,
                      padding: '4px 8px',
                      borderRadius: 10,
                      fontSize: 13,
                      background: 'var(--t-surface-2)',
                      color: 'var(--t-ink)',
                      border: '1px solid var(--t-border)',
                    }}
                  >
                    + {TYPE_LABEL[t]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setScoreOpen((v) => !v)}
                style={{
                  ...S.btn,
                  minHeight: 36,
                  borderRadius: 12,
                  background: scoreOpen ? 'var(--t-accent-subtle)' : 'var(--t-surface-2)',
                  color: scoreOpen ? 'var(--t-accent)' : 'var(--t-ink)',
                  border: '1px solid var(--t-border)',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><IconScale size={16} /> Chia điểm nhanh</span>
                <span style={{ fontSize: 12.5 }}>{scoreOpen ? 'Thu gọn ▴' : `${totalPoints} đ ▾`}</span>
              </button>

              {scoreOpen && (
                <div style={{ display: 'grid', gap: 8, paddingTop: 4 }}>
                  {['single_choice', 'true_false', 'short_answer', 'essay'].map((t) => (
                    <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--t-ink-2)' }}>
                        {TYPE_LABEL[t]} ({counts[t]})
                      </span>
                      <input
                        type="number" min="0.05" step="0.05" disabled={!counts[t]}
                        style={{ ...S.input, minHeight: 32, padding: '3px 8px', width: 68, fontSize: 13.5 }}
                        value={typePts[t]}
                        onChange={(e) => setTypePts((m) => ({ ...m, [t]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <button type="button" onClick={() => applyTypePts()} style={{ ...S.btn, minHeight: 32, fontSize: 12.5, borderRadius: 10, background: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}>
                      Áp dụng
                    </button>
                    <button type="button" onClick={presetTHPT} style={{ ...S.btn, minHeight: 32, fontSize: 12.5, borderRadius: 10, background: 'var(--t-surface-2)', color: 'var(--t-ink)', border: '1px solid var(--t-border)' }}>
                      THPT 2025
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 4, borderTop: '1px solid var(--t-border)' }}>
                    <input
                      type="number" min="0.5" step="0.5"
                      style={{ ...S.input, minHeight: 32, padding: '3px 8px', width: 68, fontSize: 13.5 }}
                      value={targetTotal}
                      onChange={(e) => setTargetTotal(e.target.value)}
                    />
                    <button type="button" disabled={!tOk} onClick={scaleTotal} style={{ ...S.btn, minHeight: 32, padding: '0 10px', fontSize: 12.5, borderRadius: 10, background: 'var(--t-surface-2)', color: 'var(--t-ink)', border: '1px solid var(--t-border)' }}>
                      Co giãn
                    </button>
                    <button type="button" disabled={!tOk} onClick={evenTotal} style={{ ...S.btn, minHeight: 32, padding: '0 10px', fontSize: 12.5, borderRadius: 10, background: 'var(--t-surface-2)', color: 'var(--t-ink)', border: '1px solid var(--t-border)' }}>
                      Chia đều
                    </button>
                  </div>
                </div>
              )}

              {imgBytes > 0 && (
                <div style={{ fontSize: 12.5, color: imgBytes > IMG_BUDGET ? 'var(--t-status-err)' : 'var(--t-ink-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconImage size={14} />
                  <span>Ảnh nhúng: {kb(imgBytes)} / {kb(IMG_BUDGET)}</span>
                </div>
              )}
            </div>
          </aside>

          {/* --- VÙNG SOẠN THẢO CHÍNH RỘNG RÃI --- */}
          <main ref={editorScrollRef} className="ee-main-pane">
            <div className="ee-main-inner">
              <div style={S.card}>
                {!activeQ ? (
                  <div style={{ textAlign: 'center', padding: '56px 20px' }}>
                    <p style={{ fontSize: 16.5, color: 'var(--t-ink-muted)', marginBottom: 16 }}>
                      Chưa có câu hỏi nào trong đề.
                    </p>
                    <button type="button" onClick={() => addQ('single_choice')} style={{ ...S.btn, background: 'var(--t-accent)', color: 'var(--t-accent-ink)' }}>
                      + Thêm câu trắc nghiệm đầu tiên
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 18 }}>
                    {/* Header câu hỏi */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                      paddingBottom: 14,
                      borderBottom: '1px solid var(--t-border)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--t-ink)' }}>
                          Câu {activeQIndex + 1}
                        </span>
                        <span style={{ fontSize: 14.5, color: 'var(--t-ink-faint)', fontWeight: 600 }}>
                          / {questions.length}
                        </span>
                        <select
                          className="ee-type-select"
                          value={normType(activeQ)}
                          title="Đổi dạng câu hỏi"
                          onChange={(e) => {
                            markDirty();
                            setQuestions((qs) => qs.map((qq, k) => (k === activeQIndex ? convertQuestionType(qq, e.target.value) : qq)));
                          }}
                        >
                          <option value="single_choice">Trắc nghiệm</option>
                          <option value="true_false">Đúng / Sai</option>
                          <option value="short_answer">Trả lời ngắn</option>
                          <option value="essay">Tự luận</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setPreviewMode((v) => !v)}
                          className="ee-chip-btn"
                          style={{
                            background: previewMode ? 'var(--t-accent)' : 'var(--t-surface-2)',
                            color: previewMode ? 'var(--t-accent-ink)' : 'var(--t-ink-2)',
                            borderColor: previewMode ? 'var(--t-accent)' : 'var(--t-border)',
                          }}
                        >
                          <IcoEye />
                          <span>{previewMode ? 'Đang xem trước (Sửa)' : 'Xem trước công thức'}</span>
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <div className="ee-pts-box">
                          <span>Điểm</span>
                          <input
                            type="number" min="0.05" max="100" step="0.05"
                            className="ee-pts-input"
                            value={activeQ.points ?? ''}
                            onChange={(e) => patchQ(activeQIndex, { points: e.target.value === '' ? '' : Number(e.target.value) })}
                          />
                        </div>

                        <div className="ee-seg-group">
                          <button type="button" className="ee-seg-btn" disabled={activeQIndex === 0} onClick={() => moveQ(activeQIndex, -1)} title="Đưa lên trên">
                            <IcoUp />
                          </button>
                          <button type="button" className="ee-seg-btn" disabled={activeQIndex === questions.length - 1} onClick={() => moveQ(activeQIndex, 1)} title="Đưa xuống dưới">
                            <IcoDown />
                          </button>
                          <button type="button" className="ee-seg-btn" onClick={() => duplicateQ(activeQIndex)} title="Nhân bản câu này">
                            <IcoCopy />
                            <span>Nhân bản</span>
                          </button>
                          <button type="button" className="ee-seg-btn" onClick={() => delQ(activeQIndex)} style={{ color: 'var(--t-status-err)' }}>
                            Xoá
                          </button>
                        </div>
                      </div>
                    </div>

                    {activeIssues.length > 0 && (
                      <div style={{
                        padding: '10px 14px',
                        borderRadius: 14,
                        background: 'var(--t-status-warn-subtle)',
                        border: '1px solid color-mix(in srgb, var(--t-status-warn) 40%, transparent)',
                        color: 'var(--t-status-warn)',
                        fontSize: 14,
                        fontWeight: 700,
                      }}>
                        ⚠ {activeIssues.join(' · ')}
                      </div>
                    )}

                    {previewMode ? (
                      <div style={{
                        padding: '18px 20px',
                        borderRadius: 18,
                        background: 'var(--t-surface-2)',
                        border: '1px solid var(--t-border)',
                        display: 'grid',
                        gap: 14,
                      }}>
                        {(activeQ.instruction || activeQ.passage) && (
                          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--t-surface-0)', border: '1px solid var(--t-border)' }}>
                            {activeQ.instruction && <div style={{ fontWeight: 700, marginBottom: 6 }}><MathText text={activeQ.instruction} /></div>}
                            {activeQ.passage && <div style={{ fontSize: 15.5, lineHeight: 1.65 }}><MathText text={activeQ.passage} /></div>}
                          </div>
                        )}
                        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.65, color: 'var(--t-ink)' }}>
                          <MathText text={activeQ.q || '(Chưa nhập nội dung câu hỏi)'} />
                        </div>
                        {activeQ.image && (
                          <img src={activeQ.image} alt={activeQ.imageAlt || 'Hình minh hoạ'} style={{ maxWidth: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 12, background: '#fff', justifySelf: 'start' }} />
                        )}
                        {normType(activeQ) === 'single_choice' && (
                          <div style={{ display: 'grid', gap: 8 }}>
                            {(activeQ.options || []).map((opt, oi) => {
                              const isCorrect = Number(activeQ.correct) === oi;
                              return (
                                <div key={oi} style={{
                                  padding: '10px 14px',
                                  borderRadius: 14,
                                  background: isCorrect ? 'var(--t-status-ok-subtle)' : 'var(--t-surface-0)',
                                  border: `1.5px solid ${isCorrect ? 'var(--t-status-ok)' : 'var(--t-border)'}`,
                                  display: 'flex',
                                  gap: 10,
                                  alignItems: 'center',
                                  fontSize: 15.5,
                                }}>
                                  <b style={{ color: isCorrect ? 'var(--t-status-ok)' : 'var(--t-ink-2)' }}>{String.fromCharCode(65 + oi)}.</b>
                                  <span><MathText text={opt || '(Trống)'} /></span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {normType(activeQ) === 'true_false' && (
                          <div style={{ display: 'grid', gap: 8 }}>
                            {(activeQ.statements || []).map((st, k) => (
                              <div key={k} style={{ padding: '10px 14px', borderRadius: 14, background: 'var(--t-surface-0)', border: '1px solid var(--t-border)', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                                <span><b>{String.fromCharCode(97 + k)})</b> <MathText text={st.text || '(Trống)'} /></span>
                                <b style={{ color: st.answer ? 'var(--t-status-ok)' : 'var(--t-status-err)' }}>{st.answer ? 'Đúng' : 'Sai'}</b>
                              </div>
                            ))}
                          </div>
                        )}
                        {activeQ.explanation && (
                          <div style={{ padding: '12px 14px', borderRadius: 14, background: 'var(--t-accent-subtle)', fontSize: 15 }}>
                            <b style={{ display: 'block', marginBottom: 4, color: 'var(--t-accent)' }}>Lời giải chi tiết:</b>
                            <MathText text={activeQ.explanation} />
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {hasPassage && (
                          <div style={{
                            border: '1px dashed var(--t-accent)',
                            borderRadius: 16,
                            padding: 14,
                            background: 'var(--t-accent-subtle)',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <label style={{ ...S.label, margin: 0 }}>Bài đọc / Hướng dẫn dùng chung</label>
                              <button
                                type="button"
                                onClick={() => { patchQ(activeQIndex, { instruction: '', passage: '' }); setShowPassageBox(false); }}
                                style={{ border: 'none', background: 'none', color: 'var(--t-status-err)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                              >
                                Gỡ bài đọc
                              </button>
                            </div>
                            <textarea
                              style={{ ...S.input, minHeight: 46, marginBottom: 10, resize: 'vertical' }}
                              placeholder="Hướng dẫn chung (VD: Đọc đoạn văn sau và trả lời câu hỏi...)"
                              value={activeQ.instruction || ''}
                              onChange={(e) => patchQ(activeQIndex, { instruction: e.target.value })}
                            />
                            <textarea
                              style={{ ...S.input, minHeight: 96, resize: 'vertical' }}
                              placeholder="Nội dung bài đọc / đoạn văn dùng chung..."
                              value={activeQ.passage || ''}
                              onChange={(e) => patchQ(activeQIndex, { passage: e.target.value })}
                            />
                          </div>
                        )}

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                            <label style={{ ...S.label, margin: 0 }}>Nội dung câu hỏi</label>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                              {!hasPassage && (
                                <button type="button" onClick={() => setShowPassageBox(true)} className="ee-chip-btn">
                                  <IconBook size={14} />
                                  <span>+ Bài đọc</span>
                                </button>
                              )}
                              <SymbolBar onInsert={insertSym} />
                            </div>
                          </div>
                          <textarea
                            style={{ ...S.input, minHeight: 112, resize: 'vertical', fontSize: 16.5, lineHeight: 1.6 }}
                            value={activeQ.q || ''}
                            placeholder="Nhập nội dung câu hỏi (có thể dán ảnh chụp màn hình bằng Ctrl+V)..."
                            onChange={(e) => patchQ(activeQIndex, { q: e.target.value })}
                            onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'q', i: activeQIndex }; }}
                            onPaste={(e) => {
                              const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
                              if (f) { e.preventDefault(); attachImage(activeQIndex, f); }
                            }}
                          />
                        </div>

                        <div style={{
                          border: '1.5px dashed var(--t-border-strong)',
                          borderRadius: 16,
                          padding: '12px 16px',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <label className="ee-chip-btn" style={{ height: 36, opacity: imgBusy === activeQIndex ? 0.6 : 1 }}>
                              <IconImage size={15} />
                              <span>{activeQ.image ? 'Đổi ảnh' : 'Chọn ảnh minh hoạ'}</span>
                              <input
                                type="file" accept="image/*" hidden disabled={imgBusy === activeQIndex}
                                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) attachImage(activeQIndex, f); }}
                              />
                            </label>
                            {activeQ.image && (
                              <button type="button" onClick={() => patchQ(activeQIndex, { image: '', imageAlt: '' })} className="ee-chip-btn" style={{ color: 'var(--t-status-err)', borderColor: 'var(--t-status-err)' }}>
                                Xoá ảnh
                              </button>
                            )}
                            <span style={{ fontSize: 13.5, color: 'var(--t-ink-muted)' }}>
                              {imgBusy === activeQIndex ? 'Đang xử lý ảnh…' : 'Hoặc bấm vào ô nội dung phía trên rồi nhấn Ctrl+V để dán ảnh.'}
                            </span>
                          </div>
                          {activeQ.image && (
                            <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                              <img src={activeQ.image} alt={activeQ.imageAlt || 'Hình minh hoạ'} style={{ maxWidth: '100%', maxHeight: 320, objectFit: 'contain', borderRadius: 14, border: '1px solid var(--t-border)', background: '#fff', justifySelf: 'start' }} />
                              <input
                                style={S.input}
                                value={activeQ.imageAlt || ''}
                                placeholder="Mô tả ngắn cho ảnh (không bắt buộc)"
                                onChange={(e) => patchQ(activeQIndex, { imageAlt: e.target.value })}
                              />
                            </div>
                          )}
                        </div>

                        {normType(activeQ) === 'true_false' && (
                          <div style={{ display: 'grid', gap: 10 }}>
                            <label style={S.label}>4 nhận định Đúng / Sai</label>
                            {(activeQ.statements || []).map((st, k) => (
                              <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                <span style={{
                                  width: 34, height: 34, borderRadius: 999,
                                  background: 'var(--t-surface-2)', border: '1px solid var(--t-border)',
                                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                  fontWeight: 800, fontSize: 15, flexShrink: 0,
                                }}>
                                  {String.fromCharCode(97 + k)}
                                </span>
                                <input
                                  style={S.input}
                                  value={st.text || ''}
                                  placeholder={`Nhận định ${String.fromCharCode(97 + k)}`}
                                  onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'stmt', i: activeQIndex, si: k }; }}
                                  onChange={(e) => patchQ(activeQIndex, { statements: activeQ.statements.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)) })}
                                />
                                <select
                                  style={{ ...S.input, width: 112, flexShrink: 0, fontWeight: 700 }}
                                  value={st.answer === true ? 'Đ' : 'S'}
                                  onChange={(e) => patchQ(activeQIndex, { statements: activeQ.statements.map((x, j) => (j === k ? { ...x, answer: e.target.value === 'Đ' } : x)) })}
                                >
                                  <option value="Đ">Đúng</option>
                                  <option value="S">Sai</option>
                                </select>
                              </div>
                            ))}
                          </div>
                        )}

                        {normType(activeQ) === 'short_answer' && (
                          <div>
                            <label style={S.label}>Đáp án đúng (số / chữ ngắn)</label>
                            <input
                              style={S.input}
                              value={activeQ.answer ?? ''}
                              placeholder="VD: 12,5"
                              onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'sa', i: activeQIndex }; }}
                              onChange={(e) => patchQ(activeQIndex, { answer: e.target.value })}
                            />
                            <small style={{ display: 'block', marginTop: 6, color: 'var(--t-ink-muted)', fontSize: 13.5 }}>
                              Hệ thống tự chấp nhận cả dấu phẩy và dấu chấm (12,5 = 12.5).
                            </small>
                          </div>
                        )}

                        {normType(activeQ) === 'essay' && (
                          <div>
                            <label style={S.label}>Gợi ý chấm / Đáp án mẫu tự luận (không bắt buộc)</label>
                            <textarea
                              rows={3}
                              style={{ ...S.input, resize: 'vertical' }}
                              value={activeQ.answer ?? ''}
                              placeholder="Nhập hướng dẫn chấm hoặc ý chính để đối chiếu khi chấm tay..."
                              onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'essay', i: activeQIndex }; }}
                              onChange={(e) => patchQ(activeQIndex, { answer: e.target.value })}
                            />
                          </div>
                        )}

                        {normType(activeQ) === 'single_choice' && (
                          <div style={{ display: 'grid', gap: 10 }}>
                            <label style={S.label}>Phương án trả lời (chạm vào chữ A, B, C, D để chọn đáp án đúng)</label>
                            {(activeQ.options || []).map((opt, oi) => {
                              const isCorrect = Number(activeQ.correct) === oi;
                              return (
                                <div
                                  key={oi}
                                  className="ee-opt-row"
                                  style={{
                                    background: isCorrect ? 'var(--t-status-ok-subtle)' : 'var(--t-surface-0)',
                                    border: `1.5px solid ${isCorrect ? 'var(--t-status-ok)' : 'var(--t-border)'}`,
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => patchQ(activeQIndex, { correct: oi })}
                                    title="Chọn làm đáp án đúng"
                                    style={{
                                      width: 36,
                                      height: 36,
                                      borderRadius: 999,
                                      border: `1.5px solid ${isCorrect ? 'var(--t-status-ok)' : 'var(--t-border-strong)'}`,
                                      background: isCorrect ? 'var(--t-status-ok)' : 'var(--t-surface-2)',
                                      color: isCorrect ? '#fff' : 'var(--t-ink)',
                                      fontSize: 15,
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                      flexShrink: 0,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    {String.fromCharCode(65 + oi)}
                                  </button>
                                  <input
                                    style={{
                                      flex: 1,
                                      minWidth: 0,
                                      border: 'none',
                                      background: 'transparent',
                                      color: 'var(--t-ink)',
                                      fontSize: 16,
                                      fontWeight: isCorrect ? 650 : 500,
                                      fontFamily: 'inherit',
                                      outline: 'none',
                                      padding: '6px 4px',
                                    }}
                                    value={opt}
                                    placeholder={`Nhập phương án ${String.fromCharCode(65 + oi)}...`}
                                    onChange={(e) => {
                                      const next = [...(activeQ.options || [])];
                                      next[oi] = e.target.value;
                                      patchQ(activeQIndex, { options: next });
                                    }}
                                    onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'opt', i: activeQIndex, oi }; }}
                                  />
                                  {isCorrect && (
                                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--t-status-ok)', whiteSpace: 'nowrap' }}>
                                      ✓ Đáp án đúng
                                    </span>
                                  )}
                                  {(activeQ.options || []).length > 2 && (
                                    <button
                                      type="button"
                                      className="ee-opt-del"
                                      title="Xoá phương án"
                                      onClick={() => {
                                        const next = (activeQ.options || []).filter((_, k) => k !== oi);
                                        patchQ(activeQIndex, {
                                          options: next,
                                          correct: activeQ.correct >= next.length ? next.length - 1 : (activeQ.correct > oi ? activeQ.correct - 1 : activeQ.correct),
                                        });
                                      }}
                                      style={{ border: 'none', background: 'transparent', color: 'var(--t-status-err)', cursor: 'pointer', padding: '4px 6px', display: 'inline-flex', alignItems: 'center' }}
                                    >
                                      <IconClose size={14} />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Hàng công cụ phụ gọn: + Thêm phương án & + Lời giải */}
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                          {normType(activeQ) === 'single_choice' && (activeQ.options || []).length < 6 && (
                            <button
                              type="button"
                              onClick={() => patchQ(activeQIndex, { options: [...(activeQ.options || []), ''] })}
                              className="ee-chip-btn"
                            >
                              + Thêm phương án
                            </button>
                          )}
                          {!hasExplain && (
                            <button
                              type="button"
                              onClick={() => setShowExplainBox(true)}
                              className="ee-chip-btn"
                            >
                              + Thêm lời giải chi tiết
                            </button>
                          )}
                        </div>

                        {hasExplain && (
                          <div style={{
                            borderRadius: 16,
                            padding: 14,
                            background: 'var(--t-surface-2)',
                            border: '1px solid var(--t-border)',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                              <label style={{ ...S.label, margin: 0 }}>Lời giải / Giải thích đáp án (hiện cho HS sau khi nộp)</label>
                              <button
                                type="button"
                                onClick={() => { patchQ(activeQIndex, { explanation: '' }); setShowExplainBox(false); }}
                                style={{ border: 'none', background: 'none', color: 'var(--t-ink-muted)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                              >
                                Ẩn
                              </button>
                            </div>
                            <textarea
                              rows={3}
                              style={{ ...S.input, resize: 'vertical', fontSize: 15 }}
                              value={activeQ.explanation || ''}
                              placeholder="Nhập lời giải chi tiết hoặc gợi ý cách làm..."
                              onFocus={(e) => { fieldRef.current = e.target; targetRef.current = { type: 'explanation', i: activeQIndex }; }}
                              onChange={(e) => patchQ(activeQIndex, { explanation: e.target.value })}
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* Điều hướng Câu trước / Câu tiếp theo */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 14,
                      borderTop: '1px solid var(--t-border)',
                    }}>
                      <button
                        type="button"
                        disabled={activeQIndex <= 0}
                        onClick={() => selectQuestion(activeQIndex - 1)}
                        style={{ ...S.btn, background: 'var(--t-surface-2)', color: 'var(--t-ink)', border: '1px solid var(--t-border)', opacity: activeQIndex <= 0 ? 0.45 : 1 }}
                      >
                        <IcoPrev />
                        <span>Câu trước</span>
                      </button>
                      <button
                        type="button"
                        disabled={activeQIndex >= questions.length - 1}
                        onClick={() => selectQuestion(activeQIndex + 1)}
                        style={{ ...S.btn, background: 'var(--t-surface-2)', color: 'var(--t-ink)', border: '1px solid var(--t-border)', opacity: activeQIndex >= questions.length - 1 ? 0.45 : 1 }}
                      >
                        <span>Câu tiếp theo</span>
                        <IcoNext />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      )}

      {/* ==================== TAB 2: THÔNG TIN & GIAO ĐỀ ==================== */}
      {activeTab === 'info' && (
        <div className="ee-main-pane">
          <div className="ee-main-inner" style={{ display: 'grid', gap: 20 }}>
            <section style={S.card}>
              <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Thông tin cơ bản</h3>
              <div style={{ display: 'grid', gap: 14 }}>
                <div>
                  <label style={S.label}>Tiêu đề đề thi</label>
                  <input style={S.input} value={title} onChange={(e) => { markDirty(); setTitle(e.target.value); }} />
                </div>
                <div>
                  <label style={S.label}>Mô tả / dặn dò học sinh</label>
                  <textarea style={{ ...S.input, minHeight: 82, resize: 'vertical' }} value={description} onChange={(e) => { markDirty(); setDescription(e.target.value); }} />
                </div>
                <Row>
                  <div>
                    <label style={S.label}>Môn học</label>
                    <input style={S.input} value={subject} onChange={(e) => { markDirty(); setSubject(e.target.value); }} placeholder="VD: Hóa học, Toán học..." />
                  </div>
                  <div>
                    <label style={S.label}>Khối lớp</label>
                    <input style={S.input} value={grade} onChange={(e) => { markDirty(); setGrade(e.target.value); }} placeholder="VD: 10, 11, 12" />
                  </div>
                  <div>
                    <label style={S.label}>Thời gian làm bài (phút)</label>
                    <input type="number" min="1" max="300" style={S.input} value={duration} onChange={(e) => { markDirty(); setDuration(e.target.value); }} />
                  </div>
                </Row>
              </div>
            </section>

            <section style={S.card}>
              <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Giao lớp, Lịch mở đề &amp; Trải nghiệm làm bài</h3>
              <div style={{ display: 'grid', gap: 14 }}>
                <Row>
                  <div>
                    <label style={S.label}>Lớp áp dụng</label>
                    <select style={S.input} value={classId} onChange={(e) => { markDirty(); setClassId(e.target.value); }}>
                      <option value="">— Không gắn lớp (Lưu nháp) —</option>
                      {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>Mở đề từ</label>
                    <input type="datetime-local" style={S.input} value={opensAt} onChange={(e) => { markDirty(); setOpensAt(e.target.value); }} />
                  </div>
                  <div>
                    <label style={S.label}>Đóng đề lúc</label>
                    <input type="datetime-local" style={S.input} value={closesAt} onChange={(e) => { markDirty(); setClosesAt(e.target.value); }} />
                  </div>
                </Row>
                <Row>
                  <div>
                    <label style={S.label}>Giao diện làm bài của học sinh</label>
                    <select style={S.input} value={displayMode} onChange={(e) => { markDirty(); setDisplayMode(e.target.value); }}>
                      <option value="auto">Tự động (có bài đọc → đề giấy, ngược lại → từng câu)</option>
                      <option value="single">Từng câu A, B, C, D (mỗi lần 1 câu)</option>
                      <option value="paper">Đề giấy — cuộn liên tục</option>
                    </select>
                  </div>
                  <div>
                    <label style={S.label}>Cột điểm vnEdu / SMAS (Thông tư 22)</label>
                    <select style={S.input} value={gradeType} onChange={(e) => { markDirty(); setGradeType(e.target.value); }}>
                      <option value="">Tự động nhận diện theo tiêu đề &amp; thời gian</option>
                      <option value="tx">Thường xuyên — TX (Hệ số 1)</option>
                      <option value="dgk">Đánh giá giữa kỳ — ĐGK (Hệ số 2)</option>
                      <option value="ckk">Đánh giá cuối kỳ — CKK (Hệ số 3)</option>
                    </select>
                  </div>
                </Row>
                <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', marginTop: 4 }}>
                  <Switch label="Hiện đáp án sau khi nộp" checked={showAnswerAfter} onChange={(v) => { markDirty(); setShowAnswerAfter(v); }} />
                  <Switch label="Cho phép xin thi lại" checked={allowRetry} onChange={(v) => { markDirty(); setAllowRetry(v); }} />
                  <Switch label="Xáo trộn câu hỏi" checked={shuffle} onChange={(v) => { markDirty(); setShuffle(v); }} hint="Mỗi học sinh thấy thứ tự khác nhau" />
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: GIÁM SÁT & BẢO MẬT ==================== */}
      {activeTab === 'proctor' && (
        <div className="ee-main-pane">
          <div className="ee-main-inner" style={{ display: 'grid', gap: 20 }}>
            <section style={S.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>
                    Camera AI &amp; Chế độ thi nghiêm ngặt
                    {!vipUnlocked && (
                      <span style={{ marginLeft: 10, fontSize: 12.5, fontWeight: 700, color: 'var(--t-status-warn)', background: 'var(--t-status-warn-subtle)', padding: '3px 10px', borderRadius: 999 }}>
                        Camera AI / Siêu chặt: VIP
                      </span>
                    )}
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: 14.5, color: 'var(--t-ink-muted)' }}>
                    Bật nhanh chế độ Siêu chặt để kích hoạt toàn bộ lớp bảo vệ khi thi lấy điểm.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleLockdown}
                  style={{
                    ...S.btn,
                    background: proctor.lockdown ? '#dc2626' : 'var(--t-accent-subtle)',
                    color: proctor.lockdown ? '#fff' : 'var(--t-accent)',
                    border: '1px solid ' + (proctor.lockdown ? '#dc2626' : 'color-mix(in srgb, var(--t-accent) 30%, transparent)'),
                  }}
                >
                  {proctor.lockdown ? 'Siêu chặt (Đang bật)' : 'Bật chế độ Siêu chặt'}
                </button>
              </div>

              <label style={S.label}>Camera học sinh</label>
              <select style={{ ...S.input, marginBottom: 14 }} value={proctor.camera} onChange={(e) => setP({ camera: e.target.value })}>
                <option value="off">Tắt — không dùng camera</option>
                <option value="optional">Cho phép bật (không bắt buộc)</option>
                <option value="required">BẮT BUỘC bật camera mới được vào thi</option>
              </select>

              {proctor.camera !== 'off' && (
                <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
                  <Switch label="Phát hiện không có mặt" checked={proctor.cameraChecks.noFace} onChange={(v) => setPC({ noFace: v })} hint="Rời khỏi khung hình quá lâu" />
                  <Switch label="Phát hiện nhiều người" checked={proctor.cameraChecks.multiFace} onChange={(v) => setPC({ multiFace: v })} />
                  <Switch label="Phát hiện nhìn ra ngoài" checked={proctor.cameraChecks.lookAway} onChange={(v) => setPC({ lookAway: v })} />
                  <Switch label="Phát hiện giơ tay" checked={proctor.cameraChecks.handRaise} onChange={(v) => setPC({ handRaise: v })} />
                  <Switch label="Phát hiện điện thoại" checked={proctor.cameraChecks.phoneLike} onChange={(v) => setPC({ phoneLike: v })} />
                </div>
              )}
            </section>

            <section style={S.card}>
              <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Chống gian lận trình duyệt &amp; thiết bị</h3>
              <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                <Switch label="Khoá toàn màn hình" checked={proctor.fullscreenLock} onChange={(v) => setP({ fullscreenLock: v })} />
                <Switch label="Chặn sao chép / dán" checked={proctor.blockCopyPaste} onChange={(v) => setP({ blockCopyPaste: v })} />
                <Switch label="Chặn DevTools (F12)" checked={proctor.blockDevTools} onChange={(v) => setP({ blockDevTools: v })} />
                <Switch label="Chặn PrintScreen" checked={proctor.blockPrintScreen} onChange={(v) => setP({ blockPrintScreen: v })} />
                <Switch label="Chặn màn hình mờ (che bài)" checked={proctor.blockLongBlur} onChange={(v) => setP({ blockLongBlur: v })} />
                <Switch label="Chụp ảnh khi có vi phạm" checked={proctor.snapshotOnEvent} onChange={(v) => setP({ snapshotOnEvent: v })} />
                <Switch label="Cho phép tạm dừng bởi GV" checked={proctor.allowPauseByTeacher} onChange={(v) => setP({ allowPauseByTeacher: v })} />
                <Switch label="Chế độ nghiêm ngặt" checked={proctor.strictMode} onChange={(v) => setP({ strictMode: v })} hint="Vi phạm đầu tiên hiện cảnh báo đỏ" />
                <Switch label="Làm mờ đề khi rời cửa sổ" checked={proctor.blurOnFocusLost !== false} onChange={(v) => setP({ blurOnFocusLost: v })} hint="Ẩn đề ngay khi mất focus" />
                <Switch label="Khoá 1 tab / 1 thiết bị" checked={proctor.singleDeviceLock !== false} onChange={(v) => setP({ singleDeviceLock: v })} hint="Chặn đăng nhập song song" />
                <Switch label="Chặn đa màn hình" checked={proctor.blockMultiScreen !== false} onChange={(v) => setP({ blockMultiScreen: v })} hint="Phát hiện màn hình phụ" />
                <Switch label="Thủy vân định danh đề thi" checked={proctor.watermark !== false} onChange={(v) => setP({ watermark: v })} hint="Hiện tên/ID thí sinh chìm" />
                <Switch label="Giám sát âm thanh (Micro)" checked={!!proctor.audioMonitor} onChange={(v) => setP({ audioMonitor: v })} hint="Cảnh báo tiếng nói kéo dài" />
                <Switch label="Bắt buộc tải xong AI mặt" checked={!!proctor.requireAiModel} onChange={(v) => setP({ requireAiModel: v })} />
                <Switch label="Phát hiện nhấc / lắc điện thoại" checked={proctor.motionGuard !== false} onChange={(v) => setP({ motionGuard: v })} />
              </div>
            </section>

            <section style={S.card}>
              <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 800, color: 'var(--t-ink)' }}>Giới hạn &amp; Lưu trữ vi phạm</h3>
              <Row>
                <div>
                  <label style={S.label}>Giới hạn chuyển tab (lần)</label>
                  <input type="number" min="1" max="20" style={S.input} value={proctor.tabSwitchLimit} onChange={(e) => setP({ tabSwitchLimit: Number(e.target.value) || 3 })} />
                </div>
                <div>
                  <label style={S.label}>Vi phạm nhẹ → 1 nặng (0 = tắt)</label>
                  <input type="number" min="0" max="30" style={S.input} value={proctor.softToHard ?? 8} onChange={(e) => setP({ softToHard: Math.max(0, Number(e.target.value) || 0) })} />
                </div>
                <div>
                  <label style={S.label}>Số ảnh chụp tối đa</label>
                  <input type="number" min="3" max="50" style={S.input} value={proctor.maxSnapshots} onChange={(e) => setP({ maxSnapshots: Number(e.target.value) || 10 })} />
                </div>
                <div>
                  <label style={S.label}>Giữ ảnh (ngày)</label>
                  <input type="number" min="1" max="90" style={S.input} value={proctor.retentionDays} onChange={(e) => setP({ retentionDays: Number(e.target.value) || 30 })} />
                </div>
              </Row>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

function toLocalInput(ts) {
  try {
    if (ts == null || ts === '') return '';
    let d;
    if (typeof ts?.toMillis === 'function') d = new Date(ts.toMillis());
    else if (typeof ts?.seconds === 'number') d = new Date(ts.seconds * 1000);
    else d = new Date(ts);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch { return ''; }
}
