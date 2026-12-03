/* ============================================================
   ExamCreateForm.jsx — Form tạo đề thủ công chuẩn THPT 2025 (v3)
   ------------------------------------------------------------
   Nâng cấp toàn diện:
     • FIX NGHIÊM TRỌNG: Bọc forwardRef + useImperativeHandle để expose
       replaceContent() cho CreateExamPage khi chuyển đề từ AI Studio sang.
     • Hỗ trợ đầy đủ 3 dạng câu chuẩn Bộ GD&ĐT 2025:
         1. Trắc nghiệm nhiều lựa chọn (single_choice)
         2. Trắc nghiệm Đúng / Sai 4 mệnh đề a, b, c, d (true_false)
         3. Trả lời ngắn / Điền đáp số (short_answer)
     • Tích hợp Thanh công thức LaTeX & Ký hiệu Toán - Lý - Hóa (SymbolBar).
     • Tích hợp Đính kèm ảnh minh họa cho từng câu hỏi (nén JPEG tự động).
     • Tích hợp nút "Lấy câu hỏi từ Ngân hàng" (ExamPickerFromBank).
     • Bộ chia điểm nhanh: Chuẩn THPT 2025 hoặc Chia đều tổng 10 điểm.
   ============================================================ */
import { useState, useEffect, useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useTeacherPro } from '../../hooks/useTeacherPro.js';
import { resolveEntitlements } from '../../lib/entitlements.js';
import { bumpUsage } from '../../lib/questionBank.js';
import ExamPickerFromBank from './ExamPickerFromBank.jsx';

/* ============ SVG ICONS ============ */
const IcoPlus = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IcoX = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IcoCheck = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IcoShield = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" />
  </svg>
);
const IcoCam = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" />
    <circle cx="12" cy="12.5" r="3.5" />
  </svg>
);
const IcoDoc = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
    <path d="M14 3v6h6M8 13h8M8 17h5" />
  </svg>
);
const IcoWarn = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l10 18H2z" />
    <path d="M12 10v5M12 18v.5" />
  </svg>
);
const IcoLibrary = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);
const IcoImage = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

/* ============ HELPERS & CONSTANTS ============ */
const MAX_OPTS = 6;
const ANSWERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const STMT_KEYS = ['a', 'b', 'c', 'd'];
const round2 = (n) => Math.round(n * 100) / 100;

const normType = (q) => {
  const t = q?.type;
  if (t === 'true_false' || t === 'short_answer' || t === 'essay') return t;
  return 'single_choice';
};

const emptyQuestion = (type = 'single_choice') => {
  if (type === 'true_false') {
    return {
      type: 'true_false',
      q: '',
      options: [],
      correct: -1,
      statements: [0, 1, 2, 3].map(() => ({ text: '', answer: true })),
      points: 1,
      explain: '',
      warns: [],
      topic: '',
      level: '',
    };
  }
  if (type === 'short_answer') {
    return {
      type: 'short_answer',
      q: '',
      options: [],
      correct: -1,
      answer: '',
      accepted: [],
      points: 0.25,
      explain: '',
      warns: [],
      topic: '',
      level: '',
    };
  }
  if (type === 'essay') {
    return {
      type: 'essay',
      q: '',
      options: [],
      correct: -1,
      answer: '',
      points: 1,
      explain: '',
      warns: [],
      topic: '',
      level: '',
    };
  }
  return {
    type: 'single_choice',
    q: '',
    options: ['', '', '', ''],
    correct: 0,
    points: 0.25,
    explain: '',
    warns: [],
    topic: '',
    level: '',
  };
};

const toFormQuestion = (q) => {
  const type = normType(q);
  const base = {
    ...(q.id ? { id: q.id } : {}),
    type,
    q: q.q || q.content || '',
    points: Number(q.points) > 0 ? Number(q.points) : (type === 'true_false' ? 1 : 0.25),
    explain: q.explain || q.explanation || '',
    warns: Array.isArray(q.warns) ? q.warns : [],
    topic: q.topic || q.topicId || '',
    level: q.level || '',
    ...(q._bankId ? { _bankId: q._bankId } : {}),
    ...(q.image ? { image: q.image } : {}),
    ...(Array.isArray(q.images) && q.images.length ? { images: q.images } : {}),
    ...(q.optionImages ? { optionImages: q.optionImages } : {}),
    ...(q.passage ? { passage: q.passage } : {}),
    ...(q.instruction ? { instruction: q.instruction } : {}),
    ...(q.passageId != null ? { passageId: q.passageId } : {}),
    ...((q.groupId || q.pg) ? { groupId: q.groupId || q.pg } : {}),
    ...(q.lockGroupQuestionOrder ? { lockGroupQuestionOrder: true } : {}),
  };

  if (type === 'true_false') {
    const rawStmts = Array.isArray(q.statements) && q.statements.length >= 2
      ? q.statements
      : [0, 1, 2, 3].map((i) => ({ text: q.options?.[i] || '', answer: i === 0 }));
    return {
      ...base,
      options: [],
      correct: -1,
      statements: rawStmts.map((s) => (
        typeof s === 'string'
          ? { text: s, answer: true }
          : { text: s?.text || s?.content || '', answer: s?.answer !== false }
      )),
    };
  }

  if (type === 'short_answer' || type === 'essay') {
    const ans = String(q.answer ?? (typeof q.correct === 'string' ? q.correct : '')).trim();
    return {
      ...base,
      options: [],
      correct: -1,
      answer: ans,
      accepted: type === 'short_answer' && Array.isArray(q.accepted) ? q.accepted : [],
    };
  }

  const raw = q.options || q.answers || [];
  const options = raw.length >= 2
    ? raw.map((o) => (typeof o === 'string' ? o : o.content || ''))
    : ['', '', '', ''];
  let correct = typeof q.correct === 'number' ? q.correct : -1;
  if (correct < 0 && raw.some((o) => typeof o === 'object')) {
    correct = raw.findIndex((o) => o.is_correct || (q.correctAnswer && o.label === q.correctAnswer));
  }
  return {
    ...base,
    options,
    correct,
  };
};

/* Nén ảnh minh hoạ về JPEG ≤ 1000px để nhẹ bộ nhớ Firestore */
const fileToDataUrl = (file, maxW = 1000, quality = 0.76) => new Promise((resolve, reject) => {
  if (!file || !/^image\//.test(file.type)) { reject(new Error('File không phải là ảnh hợp lệ.')); return; }
  if (file.size > 10 * 1024 * 1024) { reject(new Error('Ảnh quá lớn (tối đa 10MB).')); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, maxW / img.width);
    const w = Math.max(1, Math.round(img.width * r));
    const h = Math.max(1, Math.round(img.height * r));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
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

const SYM_GROUPS = [
  {
    name: 'Công thức (LaTeX $…$)',
    items: [
      { l: 'a/b', t: '$\\frac{a}{b}$', a: 7, b: 8, title: 'Phân số' },
      { l: '√x', t: '$\\sqrt{x}$', a: 7, b: 8, title: 'Căn bậc hai' },
      { l: 'x²', t: '$x^{2}$', a: 4, b: 5, title: 'Bình phương' },
      { l: 'xⁿ', t: '$x^{}$', a: 4, b: 4, title: 'Lũy thừa' },
      { l: 'x₁', t: '$x_{}$', a: 4, b: 4, title: 'Chỉ số dưới' },
      { l: '∫', t: '$\\int_{a}^{b}$', a: 6, b: 7, title: 'Tích phân' },
      { l: 'lim', t: '$\\lim_{x\\to 0}$', a: 6, b: 6, title: 'Giới hạn' },
    ],
  },
  {
    name: 'Hóa học & Vật lý',
    items: [
      { l: '→', t: '→' }, { l: '⇌', t: '⇌' }, { l: '↑', t: '↑' }, { l: '↓', t: '↓' },
      { l: '₂', t: '₂' }, { l: '₃', t: '₃' }, { l: '₄', t: '₄' },
      { l: '⁺', t: '⁺' }, { l: '⁻', t: '⁻' }, { l: '²⁺', t: '²⁺' }, { l: '³⁺', t: '³⁺' },
      { l: 'Δ', t: 'Δ' }, { l: 'λ', t: 'λ' }, { l: 'Ω', t: 'Ω' }, { l: '°C', t: '°C' },
    ],
  },
  {
    name: 'Toán & Tập hợp',
    items: [
      { l: '≠', t: '≠' }, { l: '≈', t: '≈' }, { l: '≤', t: '≤' }, { l: '≥', t: '≥' },
      { l: '±', t: '±' }, { l: '×', t: '×' }, { l: '÷', t: '÷' }, { l: '∞', t: '∞' },
      { l: '∈', t: '∈' }, { l: '⊂', t: '⊂' }, { l: '∪', t: '∪' }, { l: '∩', t: '∩' },
      { l: '⇒', t: '⇒' }, { l: '⇔', t: '⇔' }, { l: 'π', t: 'π' }, { l: 'α', t: 'α' },
    ],
  },
];

const toDatetimeLocal = (v) => {
  if (!v) return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return v;
  const ms = typeof v === 'number'
    ? v
    : typeof v?.toMillis === 'function'
      ? v.toMillis()
      : typeof v?.seconds === 'number'
        ? v.seconds * 1000
        : Date.parse(v);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const localToIso = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
};

/* ============================================================
   MAIN COMPONENT
   ============================================================ */
const ExamCreateForm = forwardRef(function ExamCreateForm({
  initial = null,
  onDirty,
  onSnapshot,
  classInfo,
  classes = [],
  isTeacherVip = undefined,
  onRequestUpgrade = null,
  onSave,
  onCancel,
  saving = false,
}, ref) {
  const { user, tier } = useAuth();
  const pro = useTeacherPro();
  const vipUnlocked = typeof isTeacherVip === 'boolean'
    ? isTeacherVip
    : resolveEntitlements({ user, pro, tier, userRole: 'teacher' }).isTeacherVip;
  const [title, setTitle] = useState(initial?.title || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [duration, setDuration] = useState(initial?.duration || 45);
  const [classId, setClassId] = useState(() => (
    initial?.classId !== undefined ? initial.classId : (classInfo?.id || classes[0]?.id || '')
  ));
  const [extraClassIds, setExtraClassIds] = useState([]);
  const [questions, setQuestions] = useState(
    initial?.questions?.length
      ? initial.questions.map(toFormQuestion)
      : [emptyQuestion('single_choice')]
  );
  const [showAnswerAfter, setShowAnswerAfter] = useState(initial?.showAnswerAfter ?? true);
  const [allowRetry, setAllowRetry] = useState(initial?.allowRetry ?? false);
  const [shuffle, setShuffle] = useState(initial?.shuffle ?? true);
  const [gradeType, setGradeType] = useState(initial?.gradeType || '');
  const [opensAt, setOpensAt] = useState(() => toDatetimeLocal(initial?.opensAt));
  const [closesAt, setClosesAt] = useState(() => toDatetimeLocal(initial?.closesAt));
  const [error, setError] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [showSymBar, setShowSymBar] = useState(false);
  const [showAdvancedInfo, setShowAdvancedInfo] = useState(() => Boolean(initial?.opensAt || initial?.closesAt || initial?.gradeType || initial?.description));
  const [showProctorDetail, setShowProctorDetail] = useState(false);
  const [expandedExplain, setExpandedExplain] = useState({});
  const [imgBusyIdx, setImgBusyIdx] = useState(-1);

  /* Con trỏ ô đang nhập để chèn công thức LaTeX / ký hiệu */
  const activeInputRef = useRef(null);
  const activeTargetRef = useRef({ qi: 0, field: 'q', subIdx: -1 });

  /* Proctor config */
  const [proctor, setProctor] = useState(initial?.proctor || {
    fullscreenLock: true,
    tabSwitchLimit: 3,
    blockCopyPaste: true,
    strictMode: true,
    blockDevTools: true,
    blockPrintScreen: true,
    blockLongBlur: true,
    blurOnFocusLost: true,
    singleDeviceLock: true,
    blockMultiScreen: true,
    watermark: true,
    audioMonitor: false,
    requireAiModel: false,
    softToHard: 5,
    motionGuard: true,
    lockdown: false,
    allowPauseByTeacher: true,
    camera: 'off',
    cameraChecks: {
      noFace: true,
      multiFace: true,
      lookAway: true,
      handRaise: true,
      phoneLike: true,
    },
    snapshotOnEvent: true,
    maxSnapshots: 15,
    retentionDays: 30,
  });

  useEffect(() => {
    if (!classId && !initial?.classId && (classInfo?.id || classes[0]?.id)) {
      setClassId(classInfo?.id || classes[0]?.id);
    }
  }, [classInfo?.id, classes, classId, initial?.classId]);

  const applyExternalData = useCallback((data = {}) => {
    if (!data || typeof data !== 'object') return;
    if (data.title !== undefined) setTitle(data.title || '');
    if (data.description !== undefined) setDescription(data.description || '');
    if (data.duration !== undefined) setDuration(data.duration || 45);
    if (data.gradeType !== undefined) setGradeType(data.gradeType || '');
    if (data.classId !== undefined) setClassId(data.classId || '');
    if (data.showAnswerAfter !== undefined) setShowAnswerAfter(Boolean(data.showAnswerAfter));
    if (data.allowRetry !== undefined) setAllowRetry(Boolean(data.allowRetry));
    if (data.shuffle !== undefined) setShuffle(Boolean(data.shuffle));
    if (data.opensAt !== undefined) setOpensAt(toDatetimeLocal(data.opensAt));
    if (data.closesAt !== undefined) setClosesAt(toDatetimeLocal(data.closesAt));
    if (data.proctor && typeof data.proctor === 'object') {
      setProctor((prev) => ({
        ...prev,
        ...data.proctor,
        cameraChecks: {
          ...(prev.cameraChecks || {}),
          ...(data.proctor.cameraChecks || {}),
        },
      }));
    }
    if (Array.isArray(data.questions) && data.questions.length > 0) {
      setQuestions(data.questions.map(toFormQuestion));
    }
  }, []);

  /* Expose replaceContent() cho CreateExamPage (khi nhận đề từ AI Studio hoặc khôi phục nháp) */
  useImperativeHandle(ref, () => ({
    replaceContent(data = {}) {
      applyExternalData(data);
      setError('');
    },
  }), [applyExternalData]);

  /* Đồng bộ lại khi initial thay đổi (VD bấm Khôi phục bản nháp) */
  useEffect(() => {
    if (!initial) return;
    applyExternalData(initial);
  }, [initial, applyExternalData]);

  /* Báo cho trang cha biết form đang có nội dung */
  useEffect(() => {
    onDirty?.(
      !!title.trim() ||
      questions.some((q) => q.q.trim() || String(q.passage || '').trim() || (q.options || []).some((o) => o.trim()) || String(q.answer || '').trim())
    );
  }, [title, questions]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Autosave sau 800ms */
  useEffect(() => {
    if (!onSnapshot) return undefined;
    const t = setTimeout(() => {
      onSnapshot({
        title, description, duration, classId, questions, showAnswerAfter, allowRetry, shuffle, gradeType, opensAt, closesAt, proctor,
      });
    }, 800);
    return () => clearTimeout(t);
  }, [title, description, duration, classId, questions, showAnswerAfter, allowRetry, shuffle, gradeType, opensAt, closesAt, proctor]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalPoints = useMemo(
    () => round2(questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0)),
    [questions]
  );

  const typeCounts = useMemo(() => {
    const c = { single_choice: 0, true_false: 0, short_answer: 0, essay: 0 };
    questions.forEach((q) => { c[normType(q)] += 1; });
    return c;
  }, [questions]);

  /* ============ QUESTION ACTIONS ============ */
  const updateQ = (i, patch) => {
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  };

  const changeQuestionType = (qi, nextType) => {
    setQuestions((qs) => qs.map((q, idx) => {
      if (idx !== qi) return q;
      const template = emptyQuestion(nextType);
      return {
        ...template,
        q: q.q,
        explain: q.explain,
        topic: q.topic,
        level: q.level,
        image: q.image,
      };
    }));
  };

  const chooseCorrect = (qi, oi) => {
    setQuestions((qs) =>
      qs.map((q, idx) =>
        idx === qi
          ? { ...q, correct: oi, warns: (q.warns || []).filter((w) => !/đáp án/i.test(w)) }
          : q
      )
    );
  };

  const addOption = (qi) => {
    setQuestions((qs) =>
      qs.map((q, idx) =>
        idx === qi && q.options.length < MAX_OPTS ? { ...q, options: [...q.options, ''] } : q
      )
    );
  };

  const removeOption = (qi, oi) => {
    setQuestions((qs) =>
      qs.map((q, idx) => {
        if (idx !== qi || q.options.length <= 2) return q;
        const options = q.options.filter((_, k) => k !== oi);
        let correct = q.correct;
        if (correct === oi) correct = -1;
        else if (correct > oi) correct -= 1;
        return { ...q, options, correct };
      })
    );
  };

  const updateOption = (qi, oi, val) => {
    setQuestions((qs) =>
      qs.map((q, idx) => {
        if (idx !== qi) return q;
        const opts = [...q.options];
        opts[oi] = val;
        return { ...q, options: opts };
      })
    );
  };

  const updateStatement = (qi, si, patch) => {
    setQuestions((qs) =>
      qs.map((q, idx) => {
        if (idx !== qi) return q;
        const stmts = [...(q.statements || [])];
        stmts[si] = { ...stmts[si], ...patch };
        return { ...q, statements: stmts };
      })
    );
  };

  const addQuestion = (type = 'single_choice') => {
    setQuestions((qs) => {
      const nextIdx = qs.length;
      setTimeout(() => {
        const el = document.getElementById(`ecf-qcard-${nextIdx}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
      return [...qs, emptyQuestion(type)];
    });
  };

  const duplicateQuestion = (qi) => {
    setQuestions((qs) => {
      const src = qs[qi];
      if (!src) return qs;
      const cloned = {
        ...src,
        id: undefined,
        _bankId: undefined,
        options: Array.isArray(src.options) ? [...src.options] : [],
        statements: Array.isArray(src.statements) ? src.statements.map((s) => ({ ...s })) : undefined,
        accepted: Array.isArray(src.accepted) ? [...src.accepted] : undefined,
        warns: [],
      };
      const next = [...qs];
      next.splice(qi + 1, 0, cloned);
      return next;
    });
  };

  const scrollToQuestion = (qi) => {
    const el = document.getElementById(`ecf-qcard-${qi}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const removeQuestion = (i) => setQuestions((qs) => qs.filter((_, idx) => idx !== i));

  /* Đính kèm ảnh vào câu hỏi */
  const handleAttachImage = async (qi, file) => {
    if (!file) return;
    setImgBusyIdx(qi);
    setError('');
    try {
      const dataUrl = await fileToDataUrl(file);
      updateQ(qi, { image: dataUrl });
    } catch (e) {
      setError(`Câu ${qi + 1}: ${e.message || 'Không tải được ảnh'}`);
    } finally {
      setImgBusyIdx(-1);
    }
  };

  /* Chèn ký hiệu / LaTeX vào ô đang đặt con trỏ */
  const handleInsertSymbol = (sym) => {
    const el = activeInputRef.current;
    const { qi, field, subIdx } = activeTargetRef.current;
    if (!el || qi < 0 || qi >= questions.length) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const nextVal = el.value.slice(0, start) + sym.t + el.value.slice(end);
    const selStart = start + (sym.a ?? sym.t.length);
    const selEnd = start + (sym.b ?? sym.a ?? sym.t.length);

    if (field === 'q') updateQ(qi, { q: nextVal });
    else if (field === 'explain') updateQ(qi, { explain: nextVal });
    else if (field === 'answer') updateQ(qi, { answer: nextVal });
    else if (field === 'opt' && subIdx >= 0) updateOption(qi, subIdx, nextVal);
    else if (field === 'stmt' && subIdx >= 0) updateStatement(qi, subIdx, { text: nextVal });

    requestAnimationFrame(() => {
      try {
        el.focus();
        el.setSelectionRange(selStart, selEnd);
      } catch { /* ignore */ }
    });
  };

  /* Chia điểm nhanh chuẩn THPT 2025 hoặc Chia đều tổng 10 điểm */
  const applyThpt2025Points = () => {
    const curSubj = initial?.subject || classInfo?.subject || classes.find((c) => c.id === classId)?.subject || '';
    const isMath = /to[aá]n/i.test(curSubj);
    setQuestions((qs) => qs.map((q) => {
      const t = normType(q);
      if (t === 'true_false') return { ...q, points: 1 };
      if (t === 'essay') return { ...q, points: Number(q.points) >= 0.5 ? Number(q.points) : 1 };
      if (t === 'short_answer') return { ...q, points: isMath ? 0.5 : 0.25 };
      return { ...q, points: 0.25 };
    }));
  };

  const applyEvenTenPoints = () => {
    if (!questions.length) return;
    const each = round2(10 / questions.length);
    setQuestions((qs) => qs.map((q, idx) => ({
      ...q,
      points: idx === qs.length - 1 ? round2(Math.max(0.05, 10 - each * (qs.length - 1))) : each,
    })));
  };

  const promptVipProctor = () => {
    if (typeof onRequestUpgrade === 'function') onRequestUpgrade('Giám sát Camera AI & Chế độ Siêu chặt thuộc gói Giáo viên VIP (999.000đ/năm).');
    else if (typeof window !== 'undefined') window.location.hash = 'profile?tab=vip';
  };
  const VIP_PROCTOR_KEYS = new Set(['camera', 'audioMonitor', 'requireAiModel', 'singleDeviceLock', 'blockMultiScreen', 'lockdown']);
  const setProctorField = (k, v) => {
    if (!vipUnlocked && VIP_PROCTOR_KEYS.has(k) && v && v !== 'off') {
      promptVipProctor();
      return;
    }
    setProctor((p) => ({ ...p, [k]: v }));
  };
  const setCameraCheck = (k, v) => {
    if (!vipUnlocked) { promptVipProctor(); return; }
    setProctor((p) => ({ ...p, cameraChecks: { ...p.cameraChecks, [k]: v } }));
  };
  const applyLockdownPreset = (on) => {
    if (!vipUnlocked) {
      promptVipProctor();
      return;
    }
    setProctor((p) => ({
      ...p,
      lockdown: on,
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
      ...(on ? {
        tabSwitchLimit: Math.min(p.tabSwitchLimit || 3, 2),
        softToHard: 3,
        camera: p.camera === 'off' ? 'required' : p.camera,
        requireAiModel: true,
        audioMonitor: true,
        snapshotOnEvent: true,
        cameraChecks: { noFace: true, multiFace: true, lookAway: true, handRaise: true, phoneLike: true },
      } : {
        camera: 'off',
        requireAiModel: false,
        audioMonitor: false,
        tabSwitchLimit: 3,
        softToHard: 5,
      }),
    }));
  };

  const applyProctorPreset = (mode) => {
    if (mode === 'lockdown') {
      applyLockdownPreset(true);
      return;
    }
    if (mode === 'basic') {
      setProctor((p) => ({
        ...p,
        lockdown: false,
        fullscreenLock: false,
        blockCopyPaste: true,
        blurOnFocusLost: false,
        singleDeviceLock: false,
        blockMultiScreen: false,
        watermark: true,
        audioMonitor: false,
        requireAiModel: false,
        camera: 'off',
        tabSwitchLimit: 5,
        softToHard: 0,
      }));
      return;
    }
    /* standard */
    setProctor((p) => ({
      ...p,
      lockdown: false,
      fullscreenLock: true,
      blockCopyPaste: true,
      blurOnFocusLost: true,
      singleDeviceLock: vipUnlocked ? true : false,
      blockMultiScreen: vipUnlocked ? true : false,
      watermark: true,
      audioMonitor: false,
      requireAiModel: false,
      camera: 'off',
      tabSwitchLimit: 3,
      softToHard: 5,
    }));
  };

  const proctorPresetKey = proctor.lockdown
    ? 'lockdown'
    : (proctor.fullscreenLock || proctor.blurOnFocusLost)
      ? 'standard'
      : 'basic';

  const questionIssuesList = useMemo(() => questions.map((q) => {
    const qType = normType(q);
    if (!String(q.q || '').trim() && !String(q.passage || '').trim() && !q.image) return 'Thiếu đề bài';
    if (qType === 'single_choice') {
      const filled = (q.options || []).filter((o) => String(o).trim()).length;
      if (filled < 2) return 'Thiếu phương án';
      if (q.correct < 0 || !String(q.options?.[q.correct] || '').trim()) return 'Chưa chọn đáp án đúng';
    } else if (qType === 'true_false') {
      if ((q.statements || []).some((s) => !String(s.text || '').trim())) return 'Thiếu mệnh đề a–d';
    } else if (qType === 'short_answer') {
      if (!String(q.answer ?? '').trim()) return 'Chưa nhập đáp số';
    }
    if (q.warns && q.warns.length > 0) return q.warns[0];
    return '';
  }), [questions]);

  const invalidCount = useMemo(
    () => questionIssuesList.filter(Boolean).length,
    [questionIssuesList]
  );

  const selectedClassName = useMemo(() => {
    if (!classId) return 'Lưu nháp cá nhân';
    const list = classes.length ? classes : (classInfo ? [classInfo] : []);
    const found = list.find((c) => c.id === classId);
    const base = found ? (found.name || found.title || classId) : classId;
    return extraClassIds.length > 0 ? `${base} (+${extraClassIds.length} lớp)` : base;
  }, [classId, classes, classInfo, extraClassIds.length]);

  /* ============ VALIDATE & SUBMIT ============ */
  const validate = () => {
    if (!title.trim()) return 'Vui lòng nhập tên đề thi.';
    if (!questions.length) return 'Đề thi cần ít nhất 1 câu hỏi.';
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!String(q.q || '').trim() && !String(q.passage || '').trim() && !q.image) {
        return `Câu ${i + 1}: chưa có nội dung câu hỏi.`;
      }
      const t = normType(q);
      if (t === 'true_false') {
        const st = q.statements || [];
        if (st.length < 2) return `Câu ${i + 1} (Đúng/Sai): cần ít nhất 2 mệnh đề.`;
        if (st.some((x) => !String(x.text || '').trim())) return `Câu ${i + 1} (Đúng/Sai): có mệnh đề chưa nhập nội dung.`;
        continue;
      }
      if (t === 'short_answer') {
        if (!String(q.answer ?? '').trim()) return `Câu ${i + 1} (Trả lời ngắn): chưa nhập đáp án đúng.`;
        continue;
      }
      if (t === 'essay') {
        continue;
      }
      const filled = (q.options || []).filter((o) => String(o).trim()).length;
      if (filled < 2) return `Câu ${i + 1}: cần ít nhất 2 phương án trả lời.`;
      if (q.correct < 0) return `Câu ${i + 1}: chưa chọn đáp án đúng (A/B/C/D).`;
      if (!q.options[q.correct]?.trim()) return `Câu ${i + 1}: đáp án đang chọn làm đáp án đúng chưa có nội dung.`;
    }
    if (opensAt && closesAt && new Date(opensAt) >= new Date(closesAt)) {
      return 'Thời điểm đóng đề phải sau thời điểm mở đề.';
    }
    return '';
  };

  const cleanQuestions = () =>
    questions.map((q) => {
      const t = normType(q);
      const base = {
        ...(q.id ? { id: q.id } : {}),
        type: t,
        q: String(q.q || '').trim(),
        points: Number(q.points) || (t === 'true_false' ? 1 : 0.25),
        ...(q.explain?.trim() ? { explain: q.explain.trim() } : {}),
        ...(q.topic ? { topic: q.topic } : {}),
        ...(q.level ? { level: q.level } : {}),
        ...(q.image ? { image: q.image } : {}),
        ...(Array.isArray(q.images) && q.images.length ? { images: q.images } : {}),
        ...(q.optionImages ? { optionImages: q.optionImages } : {}),
        ...(q.passage ? { passage: q.passage } : {}),
        ...(q.instruction ? { instruction: q.instruction } : {}),
        ...(q.passageId != null ? { passageId: q.passageId } : {}),
        ...((q.groupId || q.pg) ? { groupId: q.groupId || q.pg } : {}),
        ...(q.lockGroupQuestionOrder ? { lockGroupQuestionOrder: true } : {}),
      };

      if (t === 'true_false') {
        return {
          ...base,
          options: [],
          correct: -1,
          statements: (q.statements || []).map((s) => ({
            text: String(s.text || '').trim(),
            answer: s.answer === true,
          })),
        };
      }

      if (t === 'short_answer') {
        const vi = String(q.answer ?? '').trim().replace('.', ',');
        return {
          ...base,
          options: [],
          correct: -1,
          answer: vi,
          accepted: [...new Set([vi, vi.replace(',', '.'), ...(q.accepted || [])])].filter(Boolean),
        };
      }

      if (t === 'essay') {
        return {
          ...base,
          options: [],
          correct: -1,
          ...(String(q.answer ?? '').trim() ? { answer: String(q.answer).trim() } : {}),
        };
      }

      const kept = [];
      let newCorrect = -1;
      (q.options || []).forEach((opt, idx) => {
        const val = String(opt || '').trim();
        if (!val) return;
        if (idx === q.correct) newCorrect = kept.length;
        kept.push(val);
      });
      return {
        ...base,
        options: kept,
        correct: newCorrect >= 0 ? newCorrect : 0,
      };
    });

  const handleSubmit = () => {
    const err = validate();
    if (err) return setError(err);
    setError('');
    const usedBankIds = questions.map((q) => q._bankId).filter(Boolean);
    if (usedBankIds.length) {
      bumpUsage(usedBankIds).catch(() => {});
    }
    onSave?.({
      title: title.trim(),
      description: description.trim(),
      duration: Number(duration) || 45,
      classId,
      classIds: classId
        ? [classId, ...extraClassIds.filter((id) => id && id !== classId)]
        : [],
      isDraft: !classId,
      questions: cleanQuestions(),
      showAnswerAfter,
      allowRetry,
      shuffle,
      gradeType,
      opensAt: localToIso(opensAt),
      closesAt: localToIso(closesAt),
      proctor,
    });
  };

  /* ============ RENDER ============ */
  const hasAdvancedSet = Boolean(description.trim() || opensAt || closesAt || gradeType);
  const proctorSummaryBits = [
    proctor.fullscreenLock && 'Toàn màn hình',
    proctor.blockCopyPaste && 'Chặn Copy',
    proctor.blurOnFocusLost !== false && 'Làm mờ khi rời tab',
    proctor.watermark !== false && 'Thủy vân',
    proctor.camera !== 'off' && `Camera AI (${proctor.camera === 'required' ? 'Bắt buộc' : 'Khuyến khích'})`,
    `Tối đa ${proctor.tabSwitchLimit || 3} vi phạm`,
  ].filter(Boolean);

  return (
    <div className="cep ecf-studio">
      <div className="ecf-grid">
        {/* ==================== CỘT TRÁI: CẤU HÌNH & BẢN ĐỒ CÂU HỎI ==================== */}
        <aside className="ecf-sidebar">
          {/* 1. THÔNG TIN CỐT LÕI & GIAO LỚP */}
          <section className="ecf-panel">
            <div className="ecf-panel-head">
              <span className="ecf-step-badge">1</span>
              <h3 className="ecf-panel-title">Thông tin đề &amp; Giao lớp</h3>
            </div>

            <div className="ecf-stack">
              <label className="ecf-field">
                <span>Tên đề thi *</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Kiểm tra 45 phút Chương Este - Lipit"
                  maxLength={100}
                />
              </label>

              <div className="ecf-row-2">
                <label className="ecf-field" style={{ flex: '0 0 110px' }}>
                  <span>Thời gian (phút)</span>
                  <input
                    type="number"
                    min="1"
                    max="300"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </label>

                <label className="ecf-field" style={{ flex: 1, minWidth: 0 }}>
                  <span>Giao cho lớp chính</span>
                  <select value={classId} onChange={(e) => setClassId(e.target.value)}>
                    {(classes.length ? classes : (classInfo ? [classInfo] : [])).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || c.title || c.id}{c.grade ? ` (Khối ${c.grade})` : ''}{c.subject ? ` · ${c.subject}` : ''}
                      </option>
                    ))}
                    <option value="">Lưu nháp cá nhân (chưa gắn lớp)</option>
                  </select>
                </label>
              </div>

              {classId && classes.length > 1 && (
                <div className="ecf-field">
                  <span>Giao thêm cùng lúc (GVBM nhiều lớp)</span>
                  <div className="ecf-mini-checks">
                    {classes.filter((c) => c.id !== classId).map((c) => {
                      const checked = extraClassIds.includes(c.id);
                      return (
                        <label key={c.id} className={'ecf-pill-check' + (checked ? ' on' : '')}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setExtraClassIds((prev) => (
                                e.target.checked
                                  ? [...prev, c.id]
                                  : prev.filter((id) => id !== c.id)
                              ));
                            }}
                          />
                          <span>{c.name}{c.grade ? ` (K${c.grade})` : ''}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="ecf-mini-checks">
                <label className={'ecf-pill-check' + (showAnswerAfter ? ' on' : '')}>
                  <input type="checkbox" checked={showAnswerAfter} onChange={(e) => setShowAnswerAfter(e.target.checked)} />
                  <span>Hiện đáp án sau nộp</span>
                </label>
                <label className={'ecf-pill-check' + (shuffle ? ' on' : '')}>
                  <input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} />
                  <span>Xáo trộn câu hỏi</span>
                </label>
                <label className={'ecf-pill-check' + (allowRetry ? ' on' : '')}>
                  <input type="checkbox" checked={allowRetry} onChange={(e) => setAllowRetry(e.target.checked)} />
                  <span>Cho làm lại</span>
                </label>
              </div>

              <button
                type="button"
                className={'ecf-accordion-btn' + (showAdvancedInfo ? ' open' : '')}
                onClick={() => setShowAdvancedInfo((v) => !v)}
              >
                <span>
                  Lịch mở/đóng · Cột điểm vnEdu · Ghi chú
                  {hasAdvancedSet && <em className="ecf-dot-set">Đã cài</em>}
                </span>
                <span>{showAdvancedInfo ? 'Thu gọn ▴' : 'Mở rộng ▾'}</span>
              </button>

              {showAdvancedInfo && (
                <div className="ecf-subbox">
                  <label className="ecf-field">
                    <span>Mô tả / Ghi chú cho học sinh</span>
                    <input
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="VD: Đề chuẩn cấu trúc THPT 2025 — Không dùng tài liệu"
                      maxLength={160}
                    />
                  </label>
                  <label className="ecf-field">
                    <span>Cột điểm vnEdu / SMAS (Thông tư 22)</span>
                    <select value={gradeType} onChange={(e) => setGradeType(e.target.value)}>
                      <option value="">Tự động nhận diện theo tên đề &amp; thời gian</option>
                      <option value="tx">Kiểm tra thường xuyên — TX (Hệ số 1)</option>
                      <option value="dgk">Đánh giá giữa kỳ — ĐGK (Hệ số 2)</option>
                      <option value="ckk">Đánh giá cuối kỳ — CKK (Hệ số 3)</option>
                    </select>
                  </label>
                  <div className="ecf-row-2">
                    <label className="ecf-field">
                      <span>Mở lúc</span>
                      <input type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />
                    </label>
                    <label className="ecf-field">
                      <span>Đóng lúc</span>
                      <input type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. GIÁM SÁT & CHỐNG GIAN LẬN (3 MỨC ĐỘ GỌN) */}
          <section className="ecf-panel">
            <div className="ecf-panel-head">
              <span className="ecf-step-badge is-shield">2</span>
              <h3 className="ecf-panel-title">Giám sát &amp; Chống gian lận</h3>
              {!vipUnlocked && <span className="ecf-vip-tag">AI: VIP</span>}
            </div>

            <div className="ecf-preset-row">
              {[
                { id: 'basic', label: 'Cơ bản', sub: 'Luyện tập nhẹ' },
                { id: 'standard', label: 'Tiêu chuẩn', sub: 'Khuyên dùng' },
                { id: 'lockdown', label: 'Siêu chặt', sub: vipUnlocked ? 'Camera AI + Mic' : 'VIP · Lockdown' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={'ecf-preset-btn' + (proctorPresetKey === p.id ? ' on' : '') + (p.id === 'lockdown' && proctorPresetKey === 'lockdown' ? ' danger' : '')}
                  onClick={() => applyProctorPreset(p.id)}
                >
                  <strong>{p.label}</strong>
                  <small>{p.sub}</small>
                </button>
              ))}
            </div>

            <div className="ecf-proctor-summary">
              {proctorSummaryBits.join(' · ')}
            </div>

            <button
              type="button"
              className={'ecf-accordion-btn' + (showProctorDetail ? ' open' : '')}
              onClick={() => setShowProctorDetail((v) => !v)}
            >
              <span>Tùy chỉnh chi tiết giám sát &amp; Camera AI</span>
              <span>{showProctorDetail ? 'Thu gọn ▴' : 'Chỉnh sửa ▾'}</span>
            </button>

            {showProctorDetail && (
              <div className="ecf-subbox">
                <div className="ecf-mini-checks">
                  <label className={'ecf-pill-check' + (proctor.fullscreenLock ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.fullscreenLock} onChange={(e) => setProctorField('fullscreenLock', e.target.checked)} />
                    <span>Toàn màn hình</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.blockCopyPaste ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.blockCopyPaste} onChange={(e) => setProctorField('blockCopyPaste', e.target.checked)} />
                    <span>Chặn Copy/Dán</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.blurOnFocusLost !== false ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.blurOnFocusLost !== false} onChange={(e) => setProctorField('blurOnFocusLost', e.target.checked)} />
                    <span>Mờ đề khi rời tab</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.singleDeviceLock !== false ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.singleDeviceLock !== false} onChange={(e) => setProctorField('singleDeviceLock', e.target.checked)} />
                    <span>Khóa 1 thiết bị</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.blockMultiScreen !== false ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.blockMultiScreen !== false} onChange={(e) => setProctorField('blockMultiScreen', e.target.checked)} />
                    <span>Chặn đa màn hình</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.watermark !== false ? ' on' : '')}>
                    <input type="checkbox" checked={proctor.watermark !== false} onChange={(e) => setProctorField('watermark', e.target.checked)} />
                    <span>Thủy vân định danh</span>
                  </label>
                  <label className={'ecf-pill-check' + (proctor.audioMonitor ? ' on' : '')}>
                    <input type="checkbox" checked={!!proctor.audioMonitor} onChange={(e) => setProctorField('audioMonitor', e.target.checked)} />
                    <span>Giám sát Micro</span>
                  </label>
                </div>

                <div className="ecf-row-2">
                  <label className="ecf-field">
                    <span>Tự nộp sau (vi phạm nặng)</span>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={proctor.tabSwitchLimit}
                      onChange={(e) => setProctorField('tabSwitchLimit', Math.max(1, Math.min(10, Number(e.target.value) || 3)))}
                    />
                  </label>
                  <label className="ecf-field">
                    <span>Vi phạm nhẹ → 1 nặng</span>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={proctor.softToHard ?? 5}
                      onChange={(e) => setProctorField('softToHard', Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    />
                  </label>
                </div>

                <div className="ecf-field">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IcoCam size={13} /> Camera giám sát AI
                  </span>
                  <div className="ecf-cam-seg">
                    {[
                      ['off', 'Tắt'],
                      ['optional', 'Khuyến khích'],
                      ['required', 'Bắt buộc'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={'ecf-cam-btn' + (proctor.camera === val ? ' on' : '')}
                        onClick={() => setProctorField('camera', val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {proctor.camera !== 'off' && (
                  <div className="ecf-mini-checks">
                    <label className={'ecf-pill-check' + (proctor.requireAiModel ? ' on' : '')}>
                      <input type="checkbox" checked={!!proctor.requireAiModel} onChange={(e) => setProctorField('requireAiModel', e.target.checked)} />
                      <span>Bắt buộc tải AI</span>
                    </label>
                    <label className={'ecf-pill-check' + (proctor.cameraChecks.noFace ? ' on' : '')}>
                      <input type="checkbox" checked={proctor.cameraChecks.noFace} onChange={(e) => setCameraCheck('noFace', e.target.checked)} />
                      <span>Không thấy mặt</span>
                    </label>
                    <label className={'ecf-pill-check' + (proctor.cameraChecks.multiFace ? ' on' : '')}>
                      <input type="checkbox" checked={proctor.cameraChecks.multiFace} onChange={(e) => setCameraCheck('multiFace', e.target.checked)} />
                      <span>Nhiều mặt</span>
                    </label>
                    <label className={'ecf-pill-check' + (proctor.cameraChecks.lookAway ? ' on' : '')}>
                      <input type="checkbox" checked={proctor.cameraChecks.lookAway} onChange={(e) => setCameraCheck('lookAway', e.target.checked)} />
                      <span>Nhìn ra ngoài</span>
                    </label>
                    <label className={'ecf-pill-check' + (proctor.cameraChecks.handRaise ? ' on' : '')}>
                      <input type="checkbox" checked={proctor.cameraChecks.handRaise} onChange={(e) => setCameraCheck('handRaise', e.target.checked)} />
                      <span>Cử chỉ tay</span>
                    </label>
                    <label className={'ecf-pill-check' + (proctor.cameraChecks.phoneLike ? ' on' : '')}>
                      <input type="checkbox" checked={proctor.cameraChecks.phoneLike} onChange={(e) => setCameraCheck('phoneLike', e.target.checked)} />
                      <span>Điện thoại</span>
                    </label>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 3. BẢN ĐỒ CÂU HỎI & CHIA ĐIỂM NHANH */}
          <section className="ecf-panel">
            <div className="ecf-panel-head" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="ecf-step-badge is-map">3</span>
                <h3 className="ecf-panel-title">Bản đồ câu hỏi</h3>
              </div>
              <span className="ecf-total-pill">{questions.length} câu · {totalPoints}đ</span>
            </div>

            <div className="ecf-part-stats">
              <span>P.I: <b>{typeCounts.single_choice}</b></span>
              <span>P.II: <b>{typeCounts.true_false}</b></span>
              <span>P.III: <b>{typeCounts.short_answer}</b></span>
              {typeCounts.essay > 0 && <span>TL: <b>{typeCounts.essay}</b></span>}
            </div>

            <div className="ecf-qmap">
              {questions.map((_, qi) => {
                const issue = questionIssuesList[qi];
                return (
                  <button
                    key={qi}
                    type="button"
                    className={'ecf-qmap-btn' + (issue ? ' warn' : ' ok')}
                    onClick={() => scrollToQuestion(qi)}
                    title={issue ? `Câu ${qi + 1}: ${issue}` : `Câu ${qi + 1}: Đã hoàn thiện`}
                  >
                    {qi + 1}
                  </button>
                );
              })}
              <button
                type="button"
                className="ecf-qmap-btn add"
                onClick={() => addQuestion('single_choice')}
                title="Thêm câu mới"
              >
                +
              </button>
            </div>

            <div className="ecf-score-actions">
              <button type="button" className="ecf-score-btn" onClick={applyThpt2025Points} title="Trắc nghiệm & Trả lời ngắn: 0.25đ · Đúng/Sai: 1.0đ">
                Chuẩn THPT 2025
              </button>
              <button type="button" className="ecf-score-btn" onClick={applyEvenTenPoints} title="Chia đều để tổng đúng bằng 10 điểm">
                Chia đều 10đ
              </button>
            </div>
          </section>
        </aside>

        {/* ==================== CỘT PHẢI: SOẠN THẢO CÂU HỎI ==================== */}
        <main className="ecf-main">
          <div className="ecf-main-head">
            <div>
              <h3 className="ecf-main-title">
                <IcoDoc size={18} /> Soạn thảo nội dung câu hỏi
              </h3>
              <p className="ecf-main-sub">
                {invalidCount === 0
                  ? `Tất cả ${questions.length} câu đã đủ thông tin & đáp án — sẵn sàng lưu.`
                  : `Còn ${invalidCount}/${questions.length} câu chưa đủ nội dung hoặc đáp án đúng.`}
              </p>
            </div>
            <div className="ecf-main-tools">
              <button
                type="button"
                className={'ecf-tool-btn' + (showSymBar ? ' active' : '')}
                onClick={() => setShowSymBar((v) => !v)}
              >
                ∑ Công thức &amp; Ký hiệu {showSymBar ? '▴' : '▾'}
              </button>
              <button
                type="button"
                className="ecf-tool-btn primary"
                onClick={() => setShowBankPicker(true)}
              >
                <IcoLibrary size={14} /> Lấy câu từ Ngân hàng
              </button>
            </div>
          </div>

          {showSymBar && (
            <div className="ecf-symbar">
              <div className="ecf-symbar-note">
                Đặt con trỏ vào ô câu hỏi / đáp án bên dưới rồi bấm ký hiệu để chèn nhanh:
              </div>
              {SYM_GROUPS.map((g) => (
                <div key={g.name} className="ecf-sym-row">
                  <small>{g.name}:</small>
                  <div className="ecf-sym-items">
                    {g.items.map((it) => (
                      <button
                        key={it.l}
                        type="button"
                        title={it.title || `Chèn ${it.l}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleInsertSymbol(it);
                        }}
                      >
                        {it.l}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="ecf-qlist">
            {questions.map((q, qi) => {
              const qType = normType(q);
              const issueText = questionIssuesList[qi];
              const isExplainOpen = Boolean(expandedExplain[qi] || String(q.explain || '').trim());

              return (
                <article
                  key={qi}
                  id={`ecf-qcard-${qi}`}
                  className={'ecf-qcard' + (issueText ? ' has-issue' : ' is-ready')}
                >
                  <header className="ecf-qcard-head">
                    <span className="ecf-qbadge-num">Câu {qi + 1}</span>

                    <select
                      className="ecf-type-select"
                      aria-label={`Loại câu hỏi ${qi + 1}`}
                      value={qType}
                      onChange={(e) => changeQuestionType(qi, e.target.value)}
                    >
                      <option value="single_choice">Phần I · Trắc nghiệm 4 lựa chọn</option>
                      <option value="true_false">Phần II · Đúng / Sai (a, b, c, d)</option>
                      <option value="short_answer">Phần III · Trả lời ngắn</option>
                      <option value="essay">Tự luận / Đọc hiểu mở</option>
                    </select>

                    {q.topic && <span className="ecf-tag-meta">{q.topic}</span>}
                    {q.level && <span className="ecf-tag-meta is-lv">{q.level}</span>}
                    {issueText && (
                      <span className="ecf-tag-warn" title={issueText}>
                        <IcoWarn size={12} /> {issueText.length > 36 ? issueText.slice(0, 34) + '…' : issueText}
                      </span>
                    )}

                    <div className="ecf-qcard-actions">
                      <div className="ecf-pts-box" title="Điểm cho câu hỏi này">
                        <span>Điểm</span>
                        <input
                          className="ecf-pts-input"
                          type="number"
                          min="0.05"
                          step="0.25"
                          value={q.points}
                          onChange={(e) => updateQ(qi, { points: Number(e.target.value) || 0.25 })}
                        />
                      </div>

                      <label
                        className="ecf-qact-btn"
                        title="Đính kèm hình ảnh minh họa cho câu hỏi này"
                      >
                        <IcoImage size={14} />
                        <span>{imgBusyIdx === qi ? 'Đang nén…' : q.image ? 'Đổi ảnh' : 'Ảnh'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAttachImage(qi, file);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        className="ecf-qact-btn"
                        onClick={() => duplicateQuestion(qi)}
                        title="Nhân bản câu này"
                      >
                        Nhân bản
                      </button>

                      {questions.length > 1 && (
                        <button
                          type="button"
                          className="ecf-qact-btn danger"
                          onClick={() => removeQuestion(qi)}
                          title="Xóa câu"
                          aria-label={`Xóa câu ${qi + 1}`}
                        >
                          <IcoX size={14} />
                        </button>
                      )}
                    </div>
                  </header>

                  {(q.instruction || q.passage) && (
                    <div className="ecf-passage-box">
                      {q.instruction && <div className="ecf-passage-inst">{q.instruction}</div>}
                      {q.passage && <div className="ecf-passage-text">{q.passage}</div>}
                    </div>
                  )}

                  <div className="ecf-qbody">
                    <textarea
                      className="ecf-q-textarea"
                      placeholder={q.passage ? 'Câu hỏi điền khuyết (có thể để trống nếu chỉ chọn đáp án cho đoạn văn)...' : 'Nhập nội dung câu hỏi (hỗ trợ công thức LaTeX $...$)...'}
                      value={q.q}
                      onFocus={(e) => {
                        activeInputRef.current = e.target;
                        activeTargetRef.current = { qi, field: 'q', subIdx: -1 };
                      }}
                      onChange={(e) => updateQ(qi, { q: e.target.value })}
                      rows={2}
                    />

                    {q.image && (
                      <div className="ecf-img-preview">
                        <img src={q.image} alt={`Hình minh họa câu ${qi + 1}`} />
                        <button
                          type="button"
                          className="ecf-qact-btn danger"
                          onClick={() => updateQ(qi, { image: undefined })}
                          title="Gỡ ảnh minh họa"
                        >
                          <IcoX size={13} /> Gỡ ảnh
                        </button>
                      </div>
                    )}

                    {/* DẠNG 1: TRẮC NGHIỆM 4 LỰA CHỌN */}
                    {qType === 'single_choice' && (
                      <div className="ecf-opts-wrap">
                        <div className="ecf-sub-label">Phương án trả lời — chạm vào chữ cái A, B, C, D để chọn đáp án đúng</div>
                        <div className="ecf-opts-grid">
                          {(q.options || []).map((opt, oi) => {
                            const isCorrect = q.correct === oi;
                            return (
                              <div key={oi} className={'ecf-opt-row' + (isCorrect ? ' correct' : '')}>
                                <button
                                  type="button"
                                  className={'ecf-opt-pick' + (isCorrect ? ' on' : '')}
                                  onClick={() => chooseCorrect(qi, oi)}
                                  title={`Chọn ${ANSWERS[oi]} làm đáp án đúng`}
                                >
                                  {ANSWERS[oi]}
                                </button>
                                <input
                                  className="ecf-opt-input"
                                  placeholder={`Nhập phương án ${ANSWERS[oi]}...`}
                                  value={opt}
                                  onFocus={(e) => {
                                    activeInputRef.current = e.target;
                                    activeTargetRef.current = { qi, field: 'opt', subIdx: oi };
                                  }}
                                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                                />
                                {isCorrect && <span className="ecf-correct-tag"><IcoCheck size={12} /> Đúng</span>}
                                {q.options.length > 2 && (
                                  <button
                                    type="button"
                                    className="ecf-opt-del"
                                    onClick={() => removeOption(qi, oi)}
                                    title={`Xóa phương án ${ANSWERS[oi]}`}
                                  >
                                    <IcoX size={12} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {q.options.length < MAX_OPTS && (
                          <button type="button" className="ecf-inline-add" onClick={() => addOption(qi)}>
                            <IcoPlus size={13} /> Thêm phương án
                          </button>
                        )}
                      </div>
                    )}

                    {/* DẠNG 2: ĐÚNG / SAI 4 Ý */}
                    {qType === 'true_false' && (
                      <div className="ecf-opts-wrap">
                        <div className="ecf-sub-label">4 mệnh đề Đúng / Sai (a, b, c, d)</div>
                        <div className="ecf-tf-list">
                          {(q.statements || []).map((stmt, si) => (
                            <div key={si} className="ecf-tf-row">
                              <span className="ecf-tf-key">{STMT_KEYS[si] || si + 1})</span>
                              <input
                                className="ecf-opt-input"
                                placeholder={`Nhập nội dung mệnh đề ${STMT_KEYS[si] || si + 1})...`}
                                value={stmt.text || ''}
                                onFocus={(e) => {
                                  activeInputRef.current = e.target;
                                  activeTargetRef.current = { qi, field: 'stmt', subIdx: si };
                                }}
                                onChange={(e) => updateStatement(qi, si, { text: e.target.value })}
                              />
                              <div className="ecf-tf-toggle">
                                <button
                                  type="button"
                                  className={stmt.answer === true ? 'on-true' : ''}
                                  onClick={() => updateStatement(qi, si, { answer: true })}
                                >
                                  Đúng
                                </button>
                                <button
                                  type="button"
                                  className={stmt.answer === false ? 'on-false' : ''}
                                  onClick={() => updateStatement(qi, si, { answer: false })}
                                >
                                  Sai
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* DẠNG 3: TRẢ LỜI NGẮN */}
                    {qType === 'short_answer' && (
                      <div className="ecf-opts-wrap">
                        <label className="ecf-field" style={{ maxWidth: 360 }}>
                          <span>Đáp số đúng (chấp nhận cả 12,5 và 12.5)</span>
                          <input
                            placeholder="VD: 24,5"
                            value={q.answer ?? ''}
                            onFocus={(e) => {
                              activeInputRef.current = e.target;
                              activeTargetRef.current = { qi, field: 'answer', subIdx: -1 };
                            }}
                            onChange={(e) => updateQ(qi, { answer: e.target.value })}
                          />
                        </label>
                      </div>
                    )}

                    {/* DẠNG 4: TỰ LUẬN */}
                    {qType === 'essay' && (
                      <div className="ecf-opts-wrap">
                        <label className="ecf-field">
                          <span>Gợi ý trả lời / Biểu điểm hướng dẫn chấm (tùy chọn)</span>
                          <textarea
                            rows={2}
                            placeholder="Nhập ý chính hoặc biểu điểm hướng dẫn chấm..."
                            value={q.answer ?? ''}
                            onFocus={(e) => {
                              activeInputRef.current = e.target;
                              activeTargetRef.current = { qi, field: 'answer', subIdx: -1 };
                            }}
                            onChange={(e) => updateQ(qi, { answer: e.target.value })}
                          />
                        </label>
                      </div>
                    )}

                    {/* LỜI GIẢI CHI TIẾT (GỌN GÀNG, CHỈ MỞ KHI CẦN) */}
                    {isExplainOpen ? (
                      <label className="ecf-field" style={{ marginTop: 4 }}>
                        <span>Lời giải chi tiết (hiện sau khi học sinh nộp bài)</span>
                        <textarea
                          placeholder="Giải thích ngắn gọn vì sao chọn đáp án đó..."
                          value={q.explain || ''}
                          onFocus={(e) => {
                            activeInputRef.current = e.target;
                            activeTargetRef.current = { qi, field: 'explain', subIdx: -1 };
                          }}
                          onChange={(e) => updateQ(qi, { explain: e.target.value })}
                          rows={2}
                        />
                      </label>
                    ) : (
                      <button
                        type="button"
                        className="ecf-inline-add"
                        onClick={() => setExpandedExplain((prev) => ({ ...prev, [qi]: true }))}
                      >
                        + Thêm lời giải / giải thích đáp án
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* THANH THÊM NHANH CÂU HỎI */}
          <div className="ecf-addbar">
            <span className="ecf-addbar-label">Thêm câu hỏi mới:</span>
            <button type="button" className="ecf-add-pill" onClick={() => addQuestion('single_choice')}>
              <IcoPlus size={14} /> Trắc nghiệm (P.I)
            </button>
            <button type="button" className="ecf-add-pill" onClick={() => addQuestion('true_false')}>
              <IcoPlus size={14} /> Đúng/Sai 4 ý (P.II)
            </button>
            <button type="button" className="ecf-add-pill" onClick={() => addQuestion('short_answer')}>
              <IcoPlus size={14} /> Trả lời ngắn (P.III)
            </button>
            <button type="button" className="ecf-add-pill" onClick={() => addQuestion('essay')}>
              <IcoPlus size={14} /> Tự luận
            </button>
            <button type="button" className="ecf-add-pill is-bank" onClick={() => setShowBankPicker(true)}>
              <IcoLibrary size={14} /> Chọn từ Ngân hàng
            </button>
          </div>
        </main>
      </div>

      {error && (
        <div className="cep-alert error">
          <IcoX size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* ===== THANH LƯU ĐỀ CỐ ĐỊNH DƯỚI ĐÁY (CÓ KHOẢNG TRỐNG TRÁNH CHATBOT AI) ===== */}
      <div className="ecf-footer">
        <div className="ecf-footer-left">
          <button type="button" className="vt-btn" onClick={onCancel} disabled={saving}>
            Hủy
          </button>
          <span className="ecf-footer-meta">
            <b>{selectedClassName}</b> · {questions.length} câu · {totalPoints} điểm
            {invalidCount > 0 && <em className="ecf-footer-warn"> · Còn {invalidCount} câu chưa hoàn thiện</em>}
          </span>
        </div>
        <button type="button" className="vt-btn primary ecf-save-btn" onClick={handleSubmit} disabled={saving}>
          {saving
            ? 'Đang lưu…'
            : (<><IcoCheck size={15} /> {classId ? 'Lưu & giao đề' : 'Lưu bản nháp'} ({questions.length} câu · {totalPoints}đ)</>)}
        </button>
      </div>

      {/* Modal chọn câu hỏi từ Ngân hàng */}
      {showBankPicker && (
        <ExamPickerFromBank
          teacherId={user?.uid}
          defaultSubject={classInfo?.subject || ''}
          excludeIds={questions.map((q) => q.id).filter(Boolean)}
          onClose={() => setShowBankPicker(false)}
          onPick={(pickedList) => {
            setShowBankPicker(false);
            if (!pickedList?.length) return;
            const mapped = pickedList.map((q) => toFormQuestion({ ...q, _bankId: q.id || undefined }));
            setQuestions((prev) => {
              // Chỉ thay thế câu đầu nếu câu đó hoàn toàn rỗng (không có ngữ liệu, ảnh, đáp án hay mệnh đề)
              const first = prev[0];
              const isBlankFirst = prev.length === 1 && first
                && !String(first.q || '').trim()
                && !String(first.passage || '').trim()
                && !first.image
                && !String(first.answer || '').trim()
                && (first.options || []).every((o) => !String(o || '').trim())
                && (first.statements || []).every((s) => !String(s?.text || '').trim());
              if (isBlankFirst) {
                return mapped;
              }
              return [...prev, ...mapped];
            });
          }}
        />
      )}
    </div>
  );
});

export default ExamCreateForm;
