import { useState, useMemo, useRef } from 'react';
import {
  parseExcelClassRoster,
  buildAutoSbdText,
  buildRosterMembers,
  downloadClassRosterTemplateExcel,
  readClassRosterExcelFile,
} from '../../lib/classRosterParser.js';
import '../../styles/create-class-modal.css';

const SUBJECT_OPTIONS = [
  'Hóa học',
  'Toán',
  'Vật lý',
  'Sinh học',
  'Tiếng Anh',
  'Ngữ văn',
  'Lịch sử',
  'Địa lí',
  'Tin học',
  'Công nghệ',
  'GDKT&PL',
  'Khoa học tự nhiên',
];

const GRADE_OPTIONS = ['12', '11', '10', '9', '8', '7', '6'];

const SCHOOL_YEAR_OPTIONS = [
  '2025 - 2026',
  '2026 - 2027',
  '2027 - 2028',
  '2028 - 2029',
];

const PLACEHOLDER_TEXT = `260101\tNguyễn Văn An\n260102\tTrần Thị Bình\n260103\tLê Minh Châu`;

export default function CreateClassModal({
  defaultSubject = 'Hóa học',
  defaultGrade = '10',
  defaultSchoolYear = '2026 - 2027',
  maxStudents = null,
  onClose,
  onSubmit,
  onToast,
}) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(String(defaultGrade || '10'));
  const [schoolYear, setSchoolYear] = useState(defaultSchoolYear);
  const [subject, setSubject] = useState(defaultSubject || 'Hóa học');
  const [rosterText, setRosterText] = useState('');
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef(null);
  const sbdBoxRef = useRef(null);
  const nameBoxRef = useRef(null);
  const syncingScrollRef = useRef(false);

  const parsed = useMemo(() => parseExcelClassRoster(rosterText), [rosterText]);

  const overFreeLimit = Boolean(maxStudents && parsed.count > maxStudents);

  const handleSyncScroll = (source) => {
    if (syncingScrollRef.current) return;
    syncingScrollRef.current = true;
    const target = source === 'sbd' ? nameBoxRef.current : sbdBoxRef.current;
    const from = source === 'sbd' ? sbdBoxRef.current : nameBoxRef.current;
    if (target && from) {
      target.scrollTop = from.scrollTop;
    }
    requestAnimationFrame(() => {
      syncingScrollRef.current = false;
    });
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadClassRosterTemplateExcel();
      onToast?.('Đã tải file Excel mẫu danh sách lớp (.xlsx)', 'success');
    } catch (err) {
      onToast?.('Không tải được file Excel mẫu: ' + (err?.message || err), 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await readClassRosterExcelFile(file);
      if (!text.trim()) {
        onToast?.('File Excel không có dữ liệu học sinh.', 'warning');
        return;
      }
      setRosterText(text);
      const result = parseExcelClassRoster(text);
      onToast?.(`Đã nạp ${result.count} học sinh từ file "${file.name}"`, 'success');
    } catch (err) {
      onToast?.('Lỗi đọc file Excel: ' + (err?.message || err), 'error');
    }
  };

  const handleAutoFillSbd = () => {
    if (!parsed.students.length) return;
    const yearPrefix = (schoolYear.match(/\d{4}/)?.[0] || '').slice(-2);
    const nextText = buildAutoSbdText(parsed.students, { grade, yearPrefix });
    setRosterText(nextText);
    onToast?.(`Đã tự động cấp SBD cho ${parsed.students.length} học sinh`, 'success');
  };

  const handleSubmit = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const initialMembers = buildRosterMembers(parsed.students);
      await onSubmit?.({
        name: name.trim(),
        subject,
        grade,
        schoolYear,
        initialMembers,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="ccm-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo mới lớp học"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose?.();
      }}
    >
      <div className="ccm-dialog">
        <div className="ccm-header">
          <h2 className="ccm-title">Tạo mới lớp học</h2>
          <button
            type="button"
            className="ccm-back-btn"
            onClick={onClose}
            disabled={busy}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="ccm-subbar">
          <button type="button" className="ccm-back-btn" onClick={onClose} disabled={busy}>
            ‹ Quay lại
          </button>

          <div className="ccm-excel-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv,.txt"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button
              type="button"
              className="ccm-upload-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              Nhập file Excel (.xlsx / .csv)
            </button>
            <span>
              Tải Excel mẫu{' '}
              <button type="button" className="ccm-link-btn" onClick={handleDownloadTemplate}>
                tại đây
              </button>
            </span>
          </div>
        </div>

        <div className="ccm-card">
          <div className="ccm-fields-grid">
            <label className="ccm-field">
              <span>Tên Lớp:</span>
              <input
                autoFocus
                placeholder="VD: 10A1"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && name.trim()) handleSubmit();
                }}
                maxLength={40}
              />
            </label>

            <label className="ccm-field">
              <span>Khối:</span>
              <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>Khối {g}</option>
                ))}
              </select>
            </label>

            <label className="ccm-field">
              <span>Năm học:</span>
              <select value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
                {SCHOOL_YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>

            <label className="ccm-field">
              <span>Môn học chính:</span>
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                {SUBJECT_OPTIONS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="ccm-count-bar">
            <div className="ccm-count-left">
              <span className={`ccm-count-pill${parsed.count > 0 ? ' has-rows' : ''}`}>
                {parsed.count} học sinh
              </span>
              {parsed.skippedHeaders > 0 && (
                <span style={{ fontSize: '0.78rem', color: 'var(--muted, #64748b)' }}>
                  (Đã tự bỏ qua dòng tiêu đề)
                </span>
              )}
              {parsed.duplicateSbds.length > 0 && (
                <span className="ccm-warn-badge">
                  Trùng SBD: {parsed.duplicateSbds.slice(0, 4).join(', ')}
                  {parsed.duplicateSbds.length > 4 ? '…' : ''}
                </span>
              )}
              {overFreeLimit && (
                <span className="ccm-warn-badge">
                  Gói Free lưu tối đa {maxStudents} HS/lớp
                </span>
              )}
            </div>

            <div className="ccm-count-actions">
              {parsed.count > 0 && parsed.missingSbdCount > 0 && (
                <button
                  type="button"
                  className="ccm-mini-btn accent"
                  onClick={handleAutoFillSbd}
                >
                  Tự đánh SBD ({parsed.missingSbdCount})
                </button>
              )}
              {rosterText.trim() && (
                <button
                  type="button"
                  className="ccm-mini-btn"
                  onClick={() => setRosterText('')}
                >
                  Xóa danh sách
                </button>
              )}
            </div>
          </div>

          <div className="ccm-roster-grid">
            <div className="ccm-col">
              <div className="ccm-col-label">
                <span>Copy từ Excel dán vào</span>
                <small>SBD + Họ tên (hoặc chỉ Họ tên)</small>
              </div>
              <textarea
                className="ccm-textarea"
                placeholder={PLACEHOLDER_TEXT}
                value={rosterText}
                onChange={(e) => setRosterText(e.target.value)}
                spellCheck={false}
              />
            </div>

            <div className="ccm-col">
              <div className="ccm-col-label">
                <span>Số báo danh</span>
              </div>
              <div
                ref={sbdBoxRef}
                className="ccm-preview-box"
                onScroll={() => handleSyncScroll('sbd')}
              >
                {parsed.students.length === 0 ? (
                  <div className="ccm-preview-empty">Tự tách SBD khi bạn dán</div>
                ) : (
                  parsed.students.map((st, idx) => (
                    <div
                      key={`${st.lineNo}-${idx}`}
                      className={`ccm-preview-row ${
                        st.duplicateSbd ? 'dup' : st.sbd ? 'sbd' : 'muted'
                      }`}
                      title={st.duplicateSbd ? `SBD ${st.sbd} bị trùng` : st.sbd || 'Chưa có SBD'}
                    >
                      <span className="ccm-row-idx">{idx + 1}.</span>
                      <span>{st.sbd || '—'}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="ccm-col">
              <div className="ccm-col-label">
                <span>Họ và tên</span>
              </div>
              <div
                ref={nameBoxRef}
                className="ccm-preview-box"
                onScroll={() => handleSyncScroll('name')}
              >
                {parsed.students.length === 0 ? (
                  <div className="ccm-preview-empty">Tự tách Họ tên khi bạn dán</div>
                ) : (
                  parsed.students.map((st, idx) => (
                    <div
                      key={`${st.lineNo}-${idx}`}
                      className={`ccm-preview-row ${st.duplicateSbd ? 'dup' : st.name ? '' : 'muted'}`}
                      title={st.name || 'Thiếu họ tên'}
                    >
                      <span>{st.name || '(Chưa có họ tên)'}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="ccm-footer">
          <button
            type="button"
            className="ccm-submit-btn"
            onClick={handleSubmit}
            disabled={!name.trim() || busy}
          >
            {busy
              ? 'Đang tạo lớp...'
              : parsed.count > 0
                ? `Tạo lớp học (${parsed.count} học sinh)`
                : 'Tạo lớp học'}
          </button>
          <p className="ccm-hint">
            Bạn có thể dán nhanh danh sách từ Excel/vnEdu/SMAS (dùng ngay cho chấm phiếu OMR &amp; phân mã đề) hoặc để trống để học sinh tự tham gia bằng mã lớp / mã QR sau khi tạo.
          </p>
        </div>
      </div>
    </div>
  );
}
