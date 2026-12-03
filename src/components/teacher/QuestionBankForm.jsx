/* ============================================================
   QuestionBankForm.jsx — Modal thêm / sửa câu hỏi ngân hàng (v2)
   ------------------------------------------------------------
   v2: Chuyên đề đổi theo môn đã chọn
   ============================================================ */
import { useState, useEffect, useRef, useMemo } from 'react';
import MathText, { MathTextConfigContext } from '../MathText.jsx';
import { subjectUsesMath } from '../../lib/subjects.js';
import {
  TOPICS_BY_SUBJECT,
  getTopicsForSubject,
  resolveTopicsSubjectKey,
  ALL_SUBJECTS_LIST,
} from '../../data/topicsBySubject.js';
import '../../styles/question-bank.css';

const IcoX = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IcoCheck = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IcoPlus = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IcoTrash = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
);

const ANSWERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const MAX_OPTS = 6;
const Q_TYPES = [
  { id: 'single_choice', label: 'Trắc nghiệm 4 chọn 1' },
  { id: 'true_false', label: 'Đúng / Sai (4 ý)' },
  { id: 'short_answer', label: 'Trả lời ngắn / Điền số' },
  { id: 'essay', label: 'Tự luận / Đọc hiểu mở' },
];

const normalizeFormType = (item) => {
  if (item?.type === 'true_false' || (Array.isArray(item?.statements) && item.statements.length > 0)) return 'true_false';
  if (item?.type === 'essay') return 'essay';
  if (item?.type === 'short_answer' || (!item?.options?.length && (item?.answer !== undefined || item?.accepted?.length))) return 'short_answer';
  return 'single_choice';
};

const LEVELS = ['', 'nhận biết', 'thông hiểu', 'vận dụng', 'vận dụng cao'];
const GRADES_OPT = [0, 6, 7, 8, 9, 10, 11, 12];

export default function QuestionBankForm({
  initial = null,
  defaultSubject = '',
  defaultGrade = 0,
  onSave,
  onClose,
  saving = false,
}) {
  const [qType, setQType] = useState(() => normalizeFormType(initial));
  const [q, setQ] = useState(initial?.q || '');
  const [options, setOptions] = useState(initial?.options?.length ? initial.options : ['', '', '', '']);
  const [correct, setCorrect] = useState(typeof initial?.correct === 'number' && initial.correct >= 0 ? initial.correct : 0);
  const [statements, setStatements] = useState(() => (
    Array.isArray(initial?.statements) && initial.statements.length
      ? [0, 1, 2, 3].map((i) => ({ text: initial.statements[i]?.text || '', answer: initial.statements[i]?.answer === true }))
      : [0, 1, 2, 3].map(() => ({ text: '', answer: true }))
  ));
  const [shortAnswer, setShortAnswer] = useState(() => String(initial?.answer ?? (initial?.accepted?.[0] || '')));
  const [explain, setExplain] = useState(initial?.explain || '');
  const [points, setPoints] = useState(initial?.points || 1);
  const [subject, setSubject] = useState(() => resolveTopicsSubjectKey(initial?.subject || defaultSubject) || initial?.subject || defaultSubject || 'Hóa học');
  const [grade, setGrade] = useState(initial?.grade || defaultGrade || 0);
  const [topicId, setTopicId] = useState(initial?.topicId || '');
  const [level, setLevel] = useState(initial?.level || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState(initial?.tags || []);
  const [error, setError] = useState('');

  const textareaRef = useRef(null);

  /* ⭐ FIX: Chuyên đề đổi theo môn */
  const availableTopics = useMemo(() => getTopicsForSubject(subject), [subject]);

  /* Giữ nguyên mã chuyên đề cũ khi mở form sửa (chỉ xóa khi GV chủ động đổi môn) */

  useEffect(() => {
    if (!initial) textareaRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [initial, onClose, saving]);

  const updateOption = (i, val) => {
    setOptions((opts) => opts.map((o, k) => (k === i ? val : o)));
  };

  const addOption = () => {
    if (options.length >= MAX_OPTS) return;
    setOptions((opts) => [...opts, '']);
  };

  const removeOption = (i) => {
    if (options.length <= 2) return;
    setOptions((opts) => opts.filter((_, k) => k !== i));
    setCorrect((c) => (c === i ? 0 : c > i ? c - 1 : c));
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (!t || tags.includes(t) || tags.length >= 10) return;
    setTags((arr) => [...arr, t]);
    setTagInput('');
  };

  const removeTag = (t) => setTags((arr) => arr.filter((x) => x !== t));

  const handleSubmit = (another = false) => {
    if (!q.trim() && !String(initial?.passage || '').trim()) { setError('Chưa có nội dung câu hỏi.'); return; }

    const base = {
      type: qType,
      q: q.trim(),
      explain: explain.trim(),
      points: Number(points) || (qType === 'true_false' ? 1 : 0.25),
      subject: subject.trim(),
      grade: Number(grade) || 0,
      topicId: topicId.trim(),
      level: level.trim(),
      tags,
      ...(initial?.passage ? { passage: initial.passage } : {}),
      ...(initial?.instruction ? { instruction: initial.instruction } : {}),
      ...(initial?.passageId != null ? { passageId: initial.passageId } : {}),
      ...(initial?.groupId ? { groupId: initial.groupId } : {}),
    };

    if (qType === 'true_false') {
      const cleanedStmts = statements.map((s) => ({
        text: String(s?.text || '').trim(),
        answer: s?.answer === true,
      }));
      if (cleanedStmts.some((s) => !s.text)) {
        setError('Câu Đúng/Sai cần nhập đủ nội dung cả 4 ý a, b, c, d.');
        return;
      }
      setError('');
      onSave?.({ ...base, options: [], correct: -1, statements: cleanedStmts }, { another: another === true });
      return;
    }

    if (qType === 'essay') {
      setError('');
      onSave?.({ ...base, options: [], correct: -1, answer: String(shortAnswer ?? '').trim() }, { another: another === true });
      return;
    }

    if (qType === 'short_answer') {
      const vi = String(shortAnswer ?? '').trim().replace(/\./g, ',');
      if (!vi) {
        setError('Câu Trả lời ngắn cần nhập đáp án.');
        return;
      }
      const prevVi = String(initial?.answer ?? (initial?.accepted?.[0] || '')).trim().replace(/\./g, ',');
      const extraAccepted = vi === prevVi
        ? (initial?.accepted || []).map((x) => String(x ?? '').trim())
        : [];
      const accepted = [...new Set([vi, vi.replace(/,/g, '.'), ...extraAccepted])].filter(Boolean);
      setError('');
      onSave?.({ ...base, options: [], correct: -1, answer: vi, accepted }, { another: another === true });
      return;
    }

    if (options.filter((o) => o.trim()).length < 2) { setError('Cần ít nhất 2 đáp án.'); return; }
    if (!options[correct]?.trim()) { setError('Đáp án đúng chưa có nội dung.'); return; }

    const kept = [];
    let newCorrect = -1;
    options.forEach((opt, i) => {
      if (!opt.trim()) return;
      if (i === correct) newCorrect = kept.length;
      kept.push(opt.trim());
    });

    setError('');
    onSave?.({
      ...base,
      options: kept,
      correct: newCorrect >= 0 ? newCorrect : 0,
    }, { another: another === true });
  };

  return (
    <div className="vt-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose?.()}>
      <div className="qb-form-modal" role="dialog" aria-modal="true" aria-label={initial ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}>
        <header className="qb-form-head">
          <h2>{initial ? 'Sửa câu hỏi' : 'Thêm câu hỏi vào ngân hàng'}</h2>
          <button type="button" className="qb-icon-btn" onClick={onClose} disabled={saving} aria-label="Đóng">
            <IcoX size={16} />
          </button>
        </header>

        <div className="qb-form-body">
          {/* Thông tin phân loại */}
          <div className="qb-row-3">
            <label className="qb-field">
              <span>Môn</span>
              <select
                value={subject}
                onChange={(e) => {
                  const nextSubj = e.target.value;
                  setSubject(nextSubj);
                  const nextTopics = getTopicsForSubject(nextSubj);
                  if (topicId && !nextTopics.some((t) => t.id === topicId)) {
                    setTopicId('');
                  }
                }}
                disabled={saving}
              >
                <option value="">Chưa chọn</option>
                {ALL_SUBJECTS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
                {subject && !ALL_SUBJECTS_LIST.includes(subject) && <option value={subject}>{subject}</option>}
              </select>
            </label>
            <label className="qb-field">
              <span>Lớp</span>
              <select value={grade} onChange={(e) => setGrade(Number(e.target.value) || 0)} disabled={saving}>
                {GRADES_OPT.map((g) => (
                  <option key={g} value={g}>{g === 0 ? 'Mọi lớp' : `Lớp ${g}`}</option>
                ))}
              </select>
            </label>
            <label className="qb-field">
              <span>Độ khó</span>
              <select value={level} onChange={(e) => setLevel(e.target.value)} disabled={saving}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>{l || 'Chưa phân loại'}</option>
                ))}
              </select>
            </label>
          </div>

          {/* ⭐ Chuyên đề gọn: inline row */}
          <div className="qb-row-2">
            <label className="qb-field">
              <span>Chuyên đề{subject && <small style={{ color: 'var(--acc)', marginLeft: 5 }}>· {subject}</small>}</span>
              <select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={saving}>
                <option value="">Chưa phân loại</option>
                {availableTopics.map((tp) => <option key={tp.id} value={tp.id}>{tp.name}</option>)}
                {topicId && !availableTopics.some((tp) => tp.id === topicId) && (
                  <option value={topicId}>{topicId} (mã cũ)</option>
                )}
              </select>
            </label>
            <label className="qb-field">
              <span>Tags (Enter để thêm)</span>
              <div style={{ display: 'flex', gap: '.4rem' }}>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                  placeholder="este, khó..."
                  disabled={saving || tags.length >= 10}
                  style={{ flex: 1, padding: '.62rem .85rem', border: '1.5px solid var(--soft)', borderRadius: 10, background: 'var(--bg)', color: 'var(--ink)', font: '500 .9rem var(--sans)', outline: 0 }}
                />
                <button type="button" className="qb-chip" onClick={addTag}
                  disabled={saving || !tagInput.trim() || tags.length >= 10}
                  style={{ flexShrink: 0 }}>
                  <IcoPlus size={12} />
                </button>
              </div>
              {tags.length > 0 && (
                <div className="qb-tags" style={{ marginTop: '.3rem' }}>
                  {tags.map((t) => (
                    <span key={t} className="qb-tag">
                      {t}
                      <button type="button" onClick={() => removeTag(t)} disabled={saving} aria-label={`Xóa tag ${t}`}>
                        <IcoX size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </label>
          </div>

          {/* Dạng câu hỏi chuẩn GDPT 2025 */}
          <label className="qb-field">
            <span>Dạng câu hỏi</span>
            <select value={qType} onChange={(e) => setQType(e.target.value)} disabled={saving}>
              {Q_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>

          {/* Câu hỏi */}
          <label className="qb-field">
            <span>Nội dung câu hỏi</span>
            <textarea
              ref={textareaRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nhập nội dung câu hỏi. Có thể dùng LaTeX trong $...$"
              rows={3}
              disabled={saving}
            />
          </label>

          {q.trim() && (
            <div style={{ padding: '.6rem .9rem', background: 'var(--soft)', borderRadius: 10, fontSize: '.85rem' }}>
              <small style={{ color: 'var(--mut)', display: 'block', marginBottom: '.3rem' }}>Xem trước:</small>
              <MathTextConfigContext.Provider value={{ disableChemFormat: Boolean(subject) && !subjectUsesMath(subject) }}>
                <MathText>{q}</MathText>
              </MathTextConfigContext.Provider>
            </div>
          )}

          {/* Đáp án theo từng dạng câu hỏi */}
          {qType === 'true_false' ? (
            <div className="qb-field">
              <span>4 mệnh đề Đúng / Sai</span>
              {statements.map((st, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '.45rem', alignItems: 'center', marginBottom: '.35rem' }}>
                  <span className="qb-opt-key">{String.fromCharCode(97 + idx)})</span>
                  <input
                    type="text"
                    value={st.text}
                    onChange={(e) => setStatements((prev) => prev.map((x, j) => (j === idx ? { ...x, text: e.target.value } : x)))}
                    placeholder={`Mệnh đề ${String.fromCharCode(97 + idx)}`}
                    disabled={saving}
                    style={{ flex: 1 }}
                  />
                  <select
                    value={st.answer === true ? 'Đ' : 'S'}
                    onChange={(e) => setStatements((prev) => prev.map((x, j) => (j === idx ? { ...x, answer: e.target.value === 'Đ' } : x)))}
                    disabled={saving}
                    style={{ width: 88, flexShrink: 0 }}
                  >
                    <option value="Đ">Đúng</option>
                    <option value="S">Sai</option>
                  </select>
                </div>
              ))}
            </div>
          ) : qType === 'essay' ? (
            <label className="qb-field">
              <span>Gợi ý chấm / Đáp án mẫu tự luận (không bắt buộc)</span>
              <textarea
                rows={2}
                value={shortAnswer}
                onChange={(e) => setShortAnswer(e.target.value)}
                placeholder="Nhập hướng dẫn chấm hoặc ý chính..."
                disabled={saving}
              />
            </label>
          ) : qType === 'short_answer' ? (
            <label className="qb-field">
              <span>Đáp án trả lời ngắn (VD: 12,5 hoặc 4)</span>
              <input
                type="text"
                value={shortAnswer}
                onChange={(e) => setShortAnswer(e.target.value)}
                placeholder="Nhập đáp án số hoặc cụm từ ngắn..."
                disabled={saving}
              />
            </label>
          ) : (
            <div className="qb-field">
              <span>Đáp án (chọn nút tròn làm đáp án đúng)</span>
              {options.map((opt, i) => (
                <div key={i} className={'qb-opt-row' + (correct === i ? ' correct' : '')}>
                  <input
                    type="radio"
                    name="qb-correct"
                    checked={correct === i}
                    onChange={() => setCorrect(i)}
                    disabled={saving}
                    aria-label={`Đáp án ${ANSWERS[i]} là đáp án đúng`}
                  />
                  <span className="qb-opt-key">{ANSWERS[i]}</span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Đáp án ${ANSWERS[i]}`}
                    disabled={saving}
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      className="qb-icon-btn danger"
                      onClick={() => removeOption(i)}
                      disabled={saving}
                      aria-label={`Xóa đáp án ${ANSWERS[i]}`}
                    >
                      <IcoTrash size={12} />
                    </button>
                  )}
                </div>
              ))}
              {options.length < MAX_OPTS && (
                <button
                  type="button"
                  className="qb-chip"
                  onClick={addOption}
                  disabled={saving}
                  style={{ alignSelf: 'flex-start', marginTop: '.3rem' }}
                >
                  <IcoPlus size={12} /> Thêm đáp án
                </button>
              )}
            </div>
          )}

          {/* Lời giải + Điểm — gọn 2 cột */}
          <div className="qb-row-2">
            <label className="qb-field">
              <span>Lời giải (không bắt buộc)</span>
              <textarea
                value={explain}
                onChange={(e) => setExplain(e.target.value)}
                placeholder="Giải thích vì sao đáp án đúng..."
                rows={2}
                disabled={saving}
              />
            </label>
            <label className="qb-field">
              <span>Điểm câu này</span>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                disabled={saving}
                style={{ maxWidth: '100%' }}
              />
            </label>
          </div>

          {error && (
            <p role="alert" style={{
              margin: 0,
              padding: '.6rem .9rem',
              borderRadius: 10,
              background: 'color-mix(in srgb, #dc2626 10%, var(--panel))',
              border: '1px solid color-mix(in srgb, #dc2626 26%, rgba(15, 23, 42, 0.1))',
              color: '#dc2626',
              font: '600 .84rem/1.4 var(--sans)',
            }}>
              {error}
            </p>
          )}
        </div>

        <footer className="qb-form-foot">
          <button type="button" className="vt-btn" onClick={onClose} disabled={saving}>
            Hủy
          </button>
          {!initial && (
            <button type="button" className="vt-btn" onClick={() => handleSubmit(true)} disabled={saving}>
              <IcoPlus size={14} /> Lưu và thêm tiếp
            </button>
          )}
          <button type="button" className="vt-btn primary" onClick={() => handleSubmit(false)} disabled={saving}>
            {saving ? 'Đang lưu...' : (<><IcoCheck size={14} /> {initial ? 'Lưu thay đổi' : 'Thêm câu'}</>)}
          </button>
        </footer>
      </div>
    </div>
  );
}