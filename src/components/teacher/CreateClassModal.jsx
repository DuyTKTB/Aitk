import { useState, useMemo, useRef, useEffect } from 'react';
import {
  CLASS_GRADE_OPTIONS,
  CLASS_SUBJECT_OPTIONS,
  parseExcelClassRoster,
  buildAutoSbdText,
  buildFormattedNamesText,
  buildRosterMembers,
  downloadClassRosterTemplateExcel,
  readClassRosterExcelFile,
  getDefaultSchoolYear,
  getSchoolYearOptions,
  inferGradeFromClassName,
  normalizeSubjectOption,
  normalizeStudentNameKey,
  suggestNextClassNames,
} from '../../lib/classRosterParser.js';
import { classJoinUrl } from '../../lib/classroom.js';
import { HOMEROOM_MULTI_SUBJECT, isConcreteSubject } from '../../lib/teacherPreferences.js';
import '../../styles/create-class-modal.css';

const Svg = ({ size = 16, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IconClass = (p) => (
  <Svg {...p}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </Svg>
);
const IconClose = (p) => <Svg {...p}><path d="M18 6L6 18M6 6l12 12" /></Svg>;
const IconUpload = (p) => (
  <Svg {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </Svg>
);
const IconDownload = (p) => (
  <Svg {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </Svg>
);
const IconCheck = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.5 2.5 4.8-5.2" />
  </Svg>
);
const IconWarn = (p) => (
  <Svg {...p}>
    <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </Svg>
);
const IconCopy = (p) => (
  <Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </Svg>
);
const IconQr = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="M14 14h3v3h-3zM17 20h4v-3M20 14v1" />
  </Svg>
);
const IconLock = (p) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);
const IconBolt = (p) => <Svg {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></Svg>;
const IconTable = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18M9 4v16" />
  </Svg>
);
const IconInfo = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </Svg>
);

const PLACEHOLDER_TEXT = `260101\tNguyễn Văn An\n260102\tTrần Thị Bình\n260103\tLê Minh Châu`;

export default function CreateClassModal({
  defaultSubject = '',
  defaultGrade = '10',
  defaultSchoolYear = '',
  defaultClassRole = 'homeroom',
  maxStudents = null,
  existingClasses = [],
  canCreateMore = true,
  onClose,
  onSubmit,
  onToast,
  onOpenQr,
  onOpenClass,
  onRequestUpgrade,
}) {
  const schoolYearOptions = useMemo(() => {
    const base = getSchoolYearOptions();
    if (defaultSchoolYear && !base.includes(defaultSchoolYear)) {
      return [defaultSchoolYear, ...base];
    }
    return base;
  }, [defaultSchoolYear]);

  const resolvedDefaultSubject = useMemo(
    () => (isConcreteSubject(defaultSubject) ? normalizeSubjectOption(defaultSubject, defaultSubject) : ''),
    [defaultSubject]
  );

  const subjectOptions = useMemo(() => {
    if (resolvedDefaultSubject && !CLASS_SUBJECT_OPTIONS.includes(resolvedDefaultSubject)) {
      return [resolvedDefaultSubject, ...CLASS_SUBJECT_OPTIONS];
    }
    return CLASS_SUBJECT_OPTIONS;
  }, [resolvedDefaultSubject]);

  const initialRole = defaultClassRole === 'subject' ? 'subject' : 'homeroom';
  const [mode, setMode] = useState('quick'); // 'quick' | 'roster'
  const [classRole, setClassRole] = useState(initialRole);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(String(defaultGrade || '10'));
  const [gradeManual, setGradeManual] = useState(false);
  const [autoDetectedGrade, setAutoDetectedGrade] = useState(false);
  const [schoolYear, setSchoolYear] = useState(() => defaultSchoolYear || getDefaultSchoolYear());
  const [subject, setSubject] = useState(() => (
    initialRole === 'homeroom'
      ? (resolvedDefaultSubject || HOMEROOM_MULTI_SUBJECT)
      : (resolvedDefaultSubject || '')
  ));
  const [subjectManual, setSubjectManual] = useState(false);
  const [customSubject, setCustomSubject] = useState('');
  const [requireApproval, setRequireApproval] = useState(true);
  const [description, setDescription] = useState('');
  const [rosterText, setRosterText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [createdClass, setCreatedClass] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const fileInputRef = useRef(null);
  const nameInputRef = useRef(null);

  const handleSelectRole = (nextRole) => {
    setClassRole(nextRole);
    if (!subjectManual) {
      if (nextRole === 'homeroom') {
        setSubject(resolvedDefaultSubject || HOMEROOM_MULTI_SUBJECT);
      } else {
        setSubject(resolvedDefaultSubject || '');
      }
    } else if (nextRole === 'subject' && subject === HOMEROOM_MULTI_SUBJECT) {
      setSubject(resolvedDefaultSubject || '');
    }
  };

  const effectiveSubject = subject === '__custom__'
    ? customSubject.trim()
    : (subject || (classRole === 'homeroom' ? HOMEROOM_MULTI_SUBJECT : ''));

  const parsed = useMemo(() => parseExcelClassRoster(rosterText), [rosterText]);
  const overFreeLimit = Boolean(maxStudents && parsed.count > maxStudents);
  const hasDuplicateSbd = parsed.duplicateSbds.length > 0;
  const hasMissingName = parsed.missingNameCount > 0;

  // Kiểm tra trùng tên lớp theo thời gian thực
  const duplicateClass = useMemo(() => {
    const key = normalizeStudentNameKey(name);
    if (!key) return null;
    return (existingClasses || []).find(
      (c) => normalizeStudentNameKey(c?.name || '') === key
    ) || null;
  }, [existingClasses, name]);

  const quickSuggestions = useMemo(
    () => suggestNextClassNames(existingClasses, grade),
    [existingClasses, grade]
  );

  // Tự suy luận khối khi người dùng gõ tên lớp (trừ khi đã tự chọn khối bằng tay)
  const handleNameChange = (val) => {
    setName(val);
    if (!gradeManual) {
      const inferred = inferGradeFromClassName(val);
      if (inferred && CLASS_GRADE_OPTIONS.includes(inferred)) {
        setGrade(inferred);
        setAutoDetectedGrade(true);
      } else {
        setAutoDetectedGrade(false);
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const handleDownloadTemplate = async () => {
    try {
      await downloadClassRosterTemplateExcel();
      onToast?.('Đã tải file Excel mẫu danh sách lớp (.xlsx)', 'success');
    } catch (err) {
      onToast?.('Không tải được file Excel mẫu: ' + (err?.message || err), 'error');
    }
  };

  const processImportedFile = async (file) => {
    if (!file) return;
    try {
      const text = await readClassRosterExcelFile(file);
      if (!text.trim()) {
        onToast?.('File không có dữ liệu học sinh.', 'warning');
        return;
      }
      setRosterText(text);
      setMode('roster');
      const result = parseExcelClassRoster(text);
      onToast?.(`Đã nạp ${result.count} học sinh từ "${file.name}"`, 'success');
    } catch (err) {
      onToast?.('Lỗi đọc file: ' + (err?.message || err), 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    await processImportedFile(file);
  };

  const handleDropFile = async (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) await processImportedFile(file);
  };

  const handleAutoFillSbd = () => {
    if (!parsed.students.length) return;
    const yearPrefix = (schoolYear.match(/\d{4}/)?.[0] || '').slice(-2);
    const nextText = buildAutoSbdText(parsed.students, {
      grade,
      yearPrefix,
      fixDuplicates: true,
    });
    setRosterText(nextText);
    onToast?.(
      hasDuplicateSbd
        ? `Đã cấp lại SBD không trùng cho ${parsed.students.length} học sinh`
        : `Đã tự động cấp SBD 6 số chuẩn OMR cho ${parsed.students.length} học sinh`,
      'success'
    );
  };

  const handleFormatNames = () => {
    if (!parsed.students.length) return;
    setRosterText(buildFormattedNamesText(parsed.students));
    onToast?.('Đã chuẩn hóa viết hoa họ và tên học sinh', 'success');
  };

  const handleTrimToFreeLimit = () => {
    if (!maxStudents || !parsed.students.length) return;
    const kept = parsed.students.slice(0, maxStudents);
    const nextText = kept
      .map((st) => [st.sbd, st.name, st.email].filter(Boolean).join('\t'))
      .join('\n');
    setRosterText(nextText);
    onToast?.(`Đã giữ ${kept.length} học sinh đầu tiên theo giới hạn gói Free`, 'info');
  };

  const handleResetForAnother = () => {
    setCreatedClass(null);
    setName('');
    setDescription('');
    setRosterText('');
    setGradeManual(false);
    setAutoDetectedGrade(false);
    setCopiedCode(false);
    setCopiedInvite(false);
    setTimeout(() => nameInputRef.current?.focus(), 40);
  };

  const canSubmit =
    Boolean(name.trim()) &&
    !duplicateClass &&
    !busy &&
    !overFreeLimit &&
    !hasDuplicateSbd &&
    (subject !== '__custom__' || Boolean(customSubject.trim())) &&
    (classRole === 'homeroom' || Boolean(effectiveSubject));

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    try {
      const initialMembers = rosterText.trim() ? buildRosterMembers(parsed.students) : [];
      const created = await onSubmit?.({
        name: name.trim(),
        subject: effectiveSubject,
        grade,
        schoolYear,
        description: description.trim(),
        requireApproval,
        initialMembers,
        classRole,
      });
      if (created && created.id) {
        setCreatedClass(created);
      } else if (created !== false) {
        onClose?.();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyKey = async () => {
    if (!createdClass?.key) return;
    try {
      await navigator.clipboard.writeText(createdClass.key);
      setCopiedCode(true);
      onToast?.('Đã sao chép mã lớp', 'success');
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onToast?.('Không sao chép được mã lớp', 'error');
    }
  };

  const handleCopyInvite = async () => {
    if (!createdClass?.key) return;
    const joinLink = classJoinUrl(createdClass.key);
    const inviteText = [
      `Mời các em học sinh tham gia lớp ${createdClass.name} (${createdClass.subject || effectiveSubject}${createdClass.grade ? ` · Khối ${createdClass.grade}` : ''}${createdClass.schoolYear ? ` · Năm học ${createdClass.schoolYear}` : ''}) trên ELEC AI:`,
      `- Mã vào lớp: ${createdClass.key}`,
      `- Link tham gia nhanh: ${joinLink}`,
      createdClass.requireApproval === false
        ? '(Nhập mã để vào lớp ngay)'
        : '(Sau khi nhập mã, chờ thầy/cô phê duyệt)',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopiedInvite(true);
      onToast?.('Đã sao chép lời mời gửi Zalo / nhóm lớp', 'success');
      setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      onToast?.('Không sao chép được lời mời', 'error');
    }
  };

  /* ==================== MÀN HÌNH THÀNH CÔNG SAU KHI TẠO LỚP ==================== */
  if (createdClass) {
    const isLocalOnly = Boolean(createdClass._localOnly || /^local-/.test(String(createdClass.id || '')));
    const memberCount = createdClass.members?.length || 0;
    return (
      <div
        className="ccm-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Tạo lớp thành công"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
      >
        <div className="ccm-dialog is-success-mode">
          <div className="ccm-header">
            <div className="ccm-header-main">
              <span className={`ccm-header-icon ${isLocalOnly ? 'is-warn' : 'is-success'}`}>
                {isLocalOnly ? <IconWarn size={20} /> : <IconCheck size={20} />}
              </span>
              <div>
                <h2 className="ccm-title">
                  {isLocalOnly
                    ? `Đã lưu tạm lớp ${createdClass.name}`
                    : `Đã tạo lớp ${createdClass.name} thành công`}
                </h2>
                <p className="ccm-subtitle">
                  {isLocalOnly
                    ? 'Chưa đồng bộ được lên đám mây — kiểm tra kết nối mạng'
                    : 'Chia sẻ mã lớp hoặc mã QR để học sinh tham gia ngay'}
                </p>
              </div>
            </div>
            <button type="button" className="ccm-close-btn" onClick={onClose} aria-label="Đóng">
              <IconClose size={16} />
            </button>
          </div>

          <div className="ccm-success-body">
            {isLocalOnly && (
              <div className="ccm-sync-warning">
                <strong>Lưu ý đồng bộ:</strong> {createdClass._syncError || 'Không thể lưu lên Firestore.'} Lớp hiện chỉ lưu tạm trên trình duyệt này, học sinh chưa thể nhập mã để tham gia cho tới khi tạo lại khi có mạng/quyền đồng bộ.
              </div>
            )}

            <div className="ccm-summary-pills">
              <span className="ccm-summary-pill">{createdClass.subject || effectiveSubject}</span>
              {createdClass.grade && <span className="ccm-summary-pill">Khối {createdClass.grade}</span>}
              {createdClass.schoolYear && <span className="ccm-summary-pill">{createdClass.schoolYear}</span>}
              <span className="ccm-summary-pill">
                {createdClass.requireApproval === false ? 'Vào thẳng bằng mã' : 'Cần GV duyệt'}
              </span>
              {memberCount > 0 && (
                <span className="ccm-summary-pill">{memberCount} HS từ danh sách Excel</span>
              )}
            </div>

            {createdClass.key && (
              <div className="ccm-key-box">
                <span className="ccm-key-label">Mã mời học sinh vào lớp</span>
                <div className="ccm-key-code">{createdClass.key}</div>
                <div className="ccm-key-actions">
                  <button type="button" className="ccm-mini-btn accent" onClick={handleCopyKey}>
                    <IconCopy size={14} />
                    {copiedCode ? 'Đã sao chép mã!' : 'Sao chép mã lớp'}
                  </button>
                  <button type="button" className="ccm-mini-btn" onClick={handleCopyInvite}>
                    <IconCopy size={14} />
                    {copiedInvite ? 'Đã chép lời mời!' : 'Chép tin nhắn mời Zalo'}
                  </button>
                </div>
              </div>
            )}

            <div className="ccm-success-grid">
              {onOpenQr && (
                <button
                  type="button"
                  className="ccm-next-btn"
                  onClick={() => {
                    onClose?.();
                    onOpenQr(createdClass);
                  }}
                >
                  <IconQr size={16} /> Mở mã QR lớn
                </button>
              )}
              {onOpenClass && (
                <button
                  type="button"
                  className="ccm-next-btn primary"
                  onClick={() => {
                    onClose?.();
                    onOpenClass(createdClass);
                  }}
                >
                  Vào lớp ngay →
                </button>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              {canCreateMore ? (
                <button type="button" className="ccm-link-btn" onClick={handleResetForAnother}>
                  + Tạo thêm lớp khác
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="ccm-cancel-btn" onClick={onClose}>
                Hoàn tất
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==================== FORM TẠO LỚP ==================== */
  return (
    <div
      className="ccm-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo lớp học mới"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose?.();
      }}
    >
      <div className={`ccm-dialog${mode === 'roster' ? ' is-roster-mode' : ''}`}>
        <div className="ccm-header">
          <div className="ccm-header-main">
            <span className="ccm-header-icon">
              <IconClass size={20} />
            </span>
            <div>
              <h2 className="ccm-title">Tạo lớp học mới</h2>
              <p className="ccm-subtitle">
                Chỉ cần nhập tên lớp — bấm tạo là có ngay mã lớp &amp; mã QR cho học sinh
              </p>
            </div>
          </div>
          <button
            type="button"
            className="ccm-close-btn"
            onClick={onClose}
            disabled={busy}
            aria-label="Đóng"
          >
            <IconClose size={16} />
          </button>
        </div>

        <div className="ccm-body">
          {/* VAI TRÒ LỚP HỌC: CHỦ NHIỆM (GVCN) vs DẠY BỘ MÔN (GVBM) */}
          <div className="ccm-mode-tabs" role="tablist" aria-label="Vai trò giáo viên tại lớp">
            <button
              type="button"
              role="tab"
              aria-selected={classRole === 'homeroom'}
              className={`ccm-mode-tab${classRole === 'homeroom' ? ' active' : ''}`}
              onClick={() => handleSelectRole('homeroom')}
            >
              <span>Lớp Chủ nhiệm (GVCN)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={classRole === 'subject'}
              className={`ccm-mode-tab${classRole === 'subject' ? ' active' : ''}`}
              onClick={() => handleSelectRole('subject')}
            >
              <span>Lớp Dạy bộ môn (GVBM)</span>
            </button>
          </div>

          <div
            style={{
              fontSize: '0.82rem',
              lineHeight: 1.45,
              padding: '9px 12px',
              borderRadius: 11,
              background: 'var(--t-surface-1, #f8fafc)',
              border: '1px solid var(--t-border, rgba(15,23,42,0.09))',
              color: 'var(--t-ink-muted, #475569)',
            }}
          >
            {classRole === 'homeroom' ? (
              <>
                <b>Lớp Chủ nhiệm (đa môn):</b> quản lý danh sách học sinh, mở <b>Sổ GVCN</b> (điểm danh, nề nếp, quỹ lớp, TT22) và cấp Key mời giáo viên các môn khác vào dạy chung.
              </>
            ) : (
              <>
                <b>Lớp Dạy bộ môn riêng:</b> dành cho nhóm học sinh của riêng môn bạn dạy. Nếu GV Chủ nhiệm đã tạo lớp trên ELEC AI, hãy dùng <b>Key GV-XXXXXX</b> ở mục <i>Lớp dạy bộ môn</i> để liên kết thay vì tạo lớp trùng.
              </>
            )}
          </div>

          {/* CHUYỂN CHẾ ĐỘ: TẠO NHANH vs NHẬP DANH SÁCH EXCEL */}
          <div className="ccm-mode-tabs" role="tablist" aria-label="Chế độ tạo lớp">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'quick'}
              className={`ccm-mode-tab${mode === 'quick' ? ' active' : ''}`}
              onClick={() => setMode('quick')}
            >
              <IconBolt size={15} />
              <span>Tạo nhanh (dùng mã / QR)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'roster'}
              className={`ccm-mode-tab${mode === 'roster' ? ' active' : ''}`}
              onClick={() => setMode('roster')}
            >
              <IconTable size={15} />
              <span>Nhập sẵn danh sách Excel / OMR</span>
              {parsed.count > 0 && <span className="ccm-tab-badge">{parsed.count} HS</span>}
            </button>
          </div>

          {/* THÔNG TIN LỚP HỌC (3 Ô THIẾT YẾU + TÙY CHỌN THÊM THU GỌN) */}
          <div className="ccm-card">
            <label className="ccm-field">
              <span className="ccm-field-label-row">
                <span className="ccm-field-label">Tên lớp *</span>
              </span>
              <input
                ref={nameInputRef}
                autoFocus
                className={duplicateClass ? 'is-error' : ''}
                placeholder={classRole === 'homeroom' ? 'VD: 10A1, 11A5, 12A2' : 'VD: 11A5 - Toán, 12A1 - Tiếng Anh, Đội tuyển HSG'}
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canSubmit && mode === 'quick') handleSubmit();
                }}
                maxLength={48}
              />
              {duplicateClass && (
                <span className="ccm-field-error">
                  Lớp “{duplicateClass.name}” đã tồn tại trong danh sách của bạn.
                </span>
              )}
            </label>

            {quickSuggestions.length > 0 && !name.trim() && (
              <div className="ccm-chips-row">
                <span className="ccm-chips-label">Gợi ý nhanh:</span>
                {quickSuggestions.map((sg) => (
                  <button
                    key={sg}
                    type="button"
                    className="ccm-chip"
                    onClick={() => handleNameChange(sg)}
                  >
                    {sg}
                  </button>
                ))}
              </div>
            )}

            <div className="ccm-fields-grid">
              <label className="ccm-field">
                <span className="ccm-field-label-row">
                  <span className="ccm-field-label">Khối</span>
                  {autoDetectedGrade && <span className="ccm-auto-tag">Tự nhận</span>}
                </span>
                <select
                  value={grade}
                  onChange={(e) => {
                    setGrade(e.target.value);
                    setGradeManual(true);
                    setAutoDetectedGrade(false);
                  }}
                >
                  {CLASS_GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
              </label>

              <label className="ccm-field">
                <span className="ccm-field-label-row">
                  <span className="ccm-field-label">
                    {classRole === 'homeroom' ? 'Môn bạn dạy tại lớp (tuỳ chọn)' : 'Môn học phụ trách *'}
                  </span>
                </span>
                <select
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setSubjectManual(true);
                  }}
                >
                  {classRole === 'homeroom' ? (
                    <option value={HOMEROOM_MULTI_SUBJECT}>{HOMEROOM_MULTI_SUBJECT}</option>
                  ) : (
                    !subject && <option value="">-- Chọn môn học --</option>
                  )}
                  {subjectOptions.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                  <option value="__custom__">Môn khác (tự nhập)...</option>
                </select>
              </label>
            </div>

            {subject === '__custom__' && (
              <label className="ccm-field">
                <span className="ccm-field-label">Tên môn học tự nhập *</span>
                <input
                  placeholder="VD: Khoa học tự nhiên (Hóa - Sinh), Bồi dưỡng HSG..."
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  maxLength={40}
                />
              </label>
            )}

            {/* TÙY CHỌN THÊM (THU GỌN MẶC ĐỊNH ĐỂ GV MỚI KHÔNG BỊ RỐI) */}
            <button
              type="button"
              className="ccm-adv-toggle"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <span>Tùy chọn thêm (Năm học · Duyệt học sinh · Ghi chú)</span>
              <span className="ccm-adv-summary">
                {schoolYear} · {requireApproval ? 'Cần duyệt' : 'Vào thẳng'} {showAdvanced ? '▴' : '▾'}
              </span>
            </button>

            {showAdvanced && (
              <div className="ccm-adv-panel">
                <div className="ccm-fields-grid">
                  <label className="ccm-field">
                    <span className="ccm-field-label">Năm học</span>
                    <select value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
                      {schoolYearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </label>

                  <label className="ccm-field">
                    <span className="ccm-field-label">Ghi chú / Phòng học</span>
                    <input
                      placeholder="VD: Phòng 204 · Chiều thứ 3 & 5"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      maxLength={120}
                    />
                  </label>
                </div>

                <div className="ccm-field">
                  <span className="ccm-field-label">Chế độ học sinh vào lớp</span>
                  <div className="ccm-approval-group" role="group" aria-label="Chế độ duyệt học sinh">
                    <button
                      type="button"
                      className={`ccm-approval-opt${requireApproval ? ' active' : ''}`}
                      onClick={() => setRequireApproval(true)}
                    >
                      <IconLock size={13} /> Cần GV duyệt
                    </button>
                    <button
                      type="button"
                      className={`ccm-approval-opt${!requireApproval ? ' active' : ''}`}
                      onClick={() => setRequireApproval(false)}
                    >
                      <IconBolt size={13} /> Vào thẳng bằng mã
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* NỘI DUNG THEO TAB */}
          {mode === 'quick' ? (
            <div className="ccm-quick-tip">
              <span>
                Hệ thống sẽ cấp ngay <strong>Mã lớp bảo mật &amp; Mã QR</strong> sau khi tạo.
                {parsed.count > 0
                  ? ` Bạn đang có sẵn ${parsed.count} học sinh trong tab Excel sẽ được nạp kèm.`
                  : ' Cần chấm phiếu OMR hoặc chia mã đề ngay? Chuyển sang tab Nhập danh sách Excel.'}
              </span>
              <button
                type="button"
                className="ccm-mini-btn accent"
                onClick={() => setMode('roster')}
              >
                <IconTable size={14} /> {parsed.count > 0 ? `Xem ${parsed.count} HS đã nạp` : 'Nhập từ Excel'}
              </button>
            </div>
          ) : (
            <div
              className={`ccm-roster-card${dragOver ? ' is-dragover' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDropFile}
            >
              <div className="ccm-roster-top">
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
                    <IconUpload size={15} /> Chọn hoặc kéo thả file (.xlsx / .csv)
                  </button>
                  <button type="button" className="ccm-link-btn" onClick={handleDownloadTemplate}>
                    <IconDownload size={14} /> Tải file Excel mẫu
                  </button>
                </div>
              </div>

              <div className="ccm-count-bar">
                <div className="ccm-count-left">
                  <span className={`ccm-count-pill${parsed.count > 0 ? ' has-rows' : ''}`}>
                    {parsed.count} học sinh
                  </span>
                  {parsed.skippedHeaders > 0 && (
                    <span className="ccm-info-badge">
                      Đã bỏ {parsed.skippedHeaders} dòng tiêu đề
                    </span>
                  )}
                  {parsed.detectedSttAsFirstCol && (
                    <span className="ccm-info-badge">
                      Đã tự tách bỏ cột STT
                    </span>
                  )}
                  {hasDuplicateSbd && (
                    <span className="ccm-err-badge">
                      Trùng SBD: {parsed.duplicateSbds.slice(0, 4).join(', ')}
                      {parsed.duplicateSbds.length > 4 ? '…' : ''}
                    </span>
                  )}
                  {hasMissingName && (
                    <span className="ccm-warn-badge">
                      Thiếu họ tên: {parsed.missingNameCount} dòng
                    </span>
                  )}
                </div>

                <div className="ccm-count-actions">
                  {parsed.count > 0 && (parsed.missingSbdCount > 0 || hasDuplicateSbd) && (
                    <button
                      type="button"
                      className={`ccm-mini-btn ${hasDuplicateSbd ? 'warn' : 'accent'}`}
                      onClick={handleAutoFillSbd}
                    >
                      {hasDuplicateSbd
                        ? `Sửa trùng SBD (${parsed.duplicateSbds.length})`
                        : `Tự đánh SBD (${parsed.missingSbdCount})`}
                    </button>
                  )}
                  {parsed.count > 0 && (
                    <button
                      type="button"
                      className="ccm-mini-btn"
                      onClick={handleFormatNames}
                      title="Chuyển chữ HOA/thường thành chuẩn Nguyễn Văn An"
                    >
                      Chuẩn hóa tên
                    </button>
                  )}
                  {rosterText.trim() && (
                    <button
                      type="button"
                      className="ccm-mini-btn"
                      onClick={() => setRosterText('')}
                    >
                      Xóa DS
                    </button>
                  )}
                </div>
              </div>

              {overFreeLimit && (
                <div className="ccm-limit-banner">
                  <span>
                    <strong>Vượt giới hạn gói Free:</strong> Danh sách có <b>{parsed.count}</b> học sinh nhưng gói Free lưu tối đa <b>{maxStudents} HS/lớp</b>. Hãy rút gọn danh sách hoặc nâng cấp VIP để lưu toàn bộ.
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" className="ccm-mini-btn warn" onClick={handleTrimToFreeLimit}>
                      Giữ {maxStudents} HS đầu
                    </button>
                    {onRequestUpgrade && (
                      <button
                        type="button"
                        className="ccm-mini-btn accent"
                        onClick={() => {
                          onClose?.();
                          onRequestUpgrade('Nâng cấp Giáo viên VIP để lưu không giới hạn sĩ số lớp học.');
                        }}
                      >
                        Nâng cấp VIP
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="ccm-roster-split">
                <div className="ccm-col">
                  <div className="ccm-col-label">
                    <span>Dán từ Excel / vnEdu / SMAS</span>
                    <small>SBD + Họ tên, STT + Họ tên, hoặc chỉ Họ tên</small>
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
                    <span>Xem trước danh sách đã tách</span>
                    <small>{parsed.count > 0 ? `${parsed.count} dòng hợp lệ` : 'Tự động cập nhật'}</small>
                  </div>
                  <div className="ccm-preview-wrap">
                    {parsed.students.length === 0 ? (
                      <div className="ccm-preview-empty">
                        <IconTable size={24} />
                        <div>Dán dữ liệu bên trái hoặc tải file Excel lên để xem trước</div>
                      </div>
                    ) : (
                      <table className="ccm-preview-table">
                        <thead>
                          <tr>
                            <th style={{ width: 38 }}>#</th>
                            <th style={{ width: 104 }}>SBD</th>
                            <th>Họ và tên</th>
                            <th style={{ width: 82, textAlign: 'right' }}>Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {parsed.students.map((st, idx) => (
                            <tr
                              key={`${st.lineNo}-${idx}`}
                              className={
                                st.duplicateSbd ? 'is-dup' : st.missingName ? 'is-missing' : ''
                              }
                            >
                              <td className="ccm-td-idx">{idx + 1}</td>
                              <td
                                className={`ccm-td-sbd ${
                                  st.duplicateSbd ? 'dup' : st.sbd ? '' : 'muted'
                                }`}
                                title={st.duplicateSbd ? `SBD ${st.sbd} bị trùng` : st.sbd || 'Chưa có SBD'}
                              >
                                {st.sbd || '—'}
                              </td>
                              <td
                                className={`ccm-td-name${st.missingName ? ' missing' : ''}`}
                                title={st.name || 'Thiếu họ tên'}
                              >
                                {st.name || '(Thiếu họ tên)'}
                              </td>
                              <td className="ccm-td-state">
                                {st.duplicateSbd ? (
                                  <span className="ccm-row-tag warn">Trùng SBD</span>
                                ) : st.missingName ? (
                                  <span className="ccm-row-tag err">Thiếu tên</span>
                                ) : st.sbd ? (
                                  <span className="ccm-row-tag ok">Đủ SBD</span>
                                ) : (
                                  <span className="ccm-row-tag">Chưa SBD</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              <p className="ccm-roster-note">
                <IconInfo size={15} />
                <span>
                  Danh sách Excel sẵn sàng dùng ngay cho chấm phiếu OMR &amp; phân mã đề. Khi học sinh thật đăng nhập và được duyệt vào lớp, hệ thống sẽ <strong>tự động ghép tài khoản &amp; kế thừa SBD</strong> mà không làm nhân đôi sĩ số.
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="ccm-footer">
          <span className="ccm-footer-meta">
            {hasDuplicateSbd
              ? 'Vui lòng bấm “Sửa trùng SBD” trước khi tạo lớp.'
              : overFreeLimit
                ? `Vượt giới hạn ${maxStudents} HS/lớp của gói Free.`
                : duplicateClass
                  ? 'Tên lớp bị trùng — hãy đặt tên khác.'
                  : `${effectiveSubject} · Khối ${grade} · ${schoolYear}`}
          </span>

          <div className="ccm-footer-actions">
            <button
              type="button"
              className="ccm-cancel-btn"
              onClick={onClose}
              disabled={busy}
            >
              Hủy
            </button>
            <button
              type="button"
              className="ccm-submit-btn"
              onClick={handleSubmit}
              disabled={!canSubmit}
            >
              {busy
                ? 'Đang tạo lớp...'
                : parsed.count > 0
                  ? `Tạo lớp (${parsed.count} HS)`
                  : 'Tạo lớp học'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
