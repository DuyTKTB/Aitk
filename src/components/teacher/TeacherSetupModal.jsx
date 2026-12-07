/* ============================================================
   TeacherSetupModal.jsx — Thiết lập nhanh Môn dạy mặc định
   & Vai trò công tác (Chủ nhiệm / Giáo viên bộ môn)
   ------------------------------------------------------------
   • Mở 1 lần với giáo viên mới chưa chọn môn/vai trò (có thể bấm "Để sau").
   • Mở lại bất kỳ lúc nào từ nút nhanh trên thanh Topbar để đổi môn
     hoặc đổi vai trò công tác trong 1 giây.
   • Đồng bộ toàn hệ thống: Tạo lớp, AutoExam AI, Nhập Word, Hồ sơ, Mẫu đề A4.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { SUBJECTS } from '../../lib/subjects.js';
import {
  TEACHING_ROLES,
  normalizeTeachingRole,
  isConcreteSubject,
} from '../../lib/teacherPreferences.js';
import '../../styles/teacher-setup-modal.css';

const Svg = ({ size = 16, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IconClose = (p) => <Svg {...p}><path d="M18 6L6 18M6 6l12 12" /></Svg>;
const IconCheck = (p) => <Svg {...p}><polyline points="20 6 9 17 4 12" /></Svg>;
const IconSchool = (p) => (
  <Svg {...p}>
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </Svg>
);
const IconBook = (p) => (
  <Svg {...p}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </Svg>
);
const IconLayers = (p) => (
  <Svg {...p}>
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </Svg>
);

const ROLE_ICONS = {
  both: IconLayers,
  subject: IconBook,
  homeroom: IconSchool,
};

export default function TeacherSetupModal({
  open = false,
  isFirstTime = false,
  initialSubject = '',
  initialRole = 'both',
  initialSubSubjects = [],
  onSave,
  onDismiss,
  onClose,
}) {
  const knownSubjects = useMemo(() => SUBJECTS.map((s) => s.label), []);

  const resolveInitialState = () => {
    const clean = isConcreteSubject(initialSubject) ? String(initialSubject).trim() : '';
    const isCustom = Boolean(clean && !knownSubjects.includes(clean));
    return {
      role: normalizeTeachingRole(initialRole),
      selectedSubject: isCustom ? '__custom__' : clean,
      customSubject: isCustom ? clean : '',
      subSubjects: Array.isArray(initialSubSubjects) ? initialSubSubjects : [],
    };
  };

  const [role, setRole] = useState(() => resolveInitialState().role);
  const [selectedSubject, setSelectedSubject] = useState(() => resolveInitialState().selectedSubject);
  const [customSubject, setCustomSubject] = useState(() => resolveInitialState().customSubject);
  const [subSubjects, setSubSubjects] = useState(() => resolveInitialState().subSubjects);
  const [showSubSubjects, setShowSubSubjects] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const init = resolveInitialState();
    setRole(init.role);
    setSelectedSubject(init.selectedSubject);
    setCustomSubject(init.customSubject);
    setSubSubjects(init.subSubjects);
    setShowSubSubjects(init.subSubjects.length > 0);
  }, [open, initialSubject, initialRole]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) {
        if (isFirstTime && onDismiss) onDismiss();
        else onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, isFirstTime, onDismiss, onClose]);

  if (!open) return null;

  const effectiveSubject = selectedSubject === '__custom__'
    ? customSubject.trim()
    : selectedSubject;

  const canSave = !saving && (role === 'homeroom' || Boolean(effectiveSubject));

  const toggleSub = (subj) => {
    setSubSubjects((prev) => (
      prev.includes(subj) ? prev.filter((x) => x !== subj) : [...prev, subj]
    ));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const cleanedSubs = subSubjects.filter((s) => s !== effectiveSubject);
      await onSave?.({
        teachingRole: role,
        mainSubject: effectiveSubject,
        subSubjects: cleanedSubs,
        setupCompleted: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    if (isFirstTime && onDismiss) onDismiss();
    else onClose?.();
  };

  return (
    <div
      className="tsm-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Thiết lập vai trò và môn dạy mặc định"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <form className="tsm-dialog" onSubmit={handleSubmit}>
        <header className="tsm-head">
          <div className="tsm-head-main">
            <span className="tsm-head-icon">
              <IconSchool size={20} />
            </span>
            <div>
              <h2>{isFirstTime ? 'Thiết lập nhanh không gian giảng dạy' : 'Đổi vai trò & môn dạy mặc định'}</h2>
              <p>
                {isFirstTime
                  ? 'Chọn 1 lần để hệ thống tự áp dụng đúng môn và tách gọn Chủ nhiệm – Bộ môn cho thầy/cô.'
                  : 'Mọi màn hình Tạo lớp, AutoExam AI, Nhập Word và Mẫu đề A4 sẽ tự đồng bộ theo lựa chọn này.'}
              </p>
            </div>
          </div>
          <button type="button" className="tsm-close" onClick={handleClose} aria-label="Đóng">
            <IconClose size={16} />
          </button>
        </header>

        <div className="tsm-body">
          {/* BƯỚC 1: VAI TRÒ CÔNG TÁC */}
          <section className="tsm-section">
            <div className="tsm-sec-head">
              <span className="tsm-step-num">1</span>
              <div>
                <h3>Vai trò công tác của thầy/cô</h3>
                <p>Hệ thống tự sắp xếp ưu tiên giữa Sổ Chủ nhiệm và Lớp dạy bộ môn (vẫn đổi lại được bất cứ lúc nào).</p>
              </div>
            </div>

            <div className="tsm-role-grid" role="radiogroup" aria-label="Vai trò công tác">
              {TEACHING_ROLES.map((item) => {
                const Icon = ROLE_ICONS[item.key] || IconLayers;
                const active = role === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`tsm-role-card${active ? ' is-active' : ''}`}
                    onClick={() => setRole(item.key)}
                  >
                    <div className="tsm-role-top">
                      <span className="tsm-role-ico"><Icon size={16} /></span>
                      <span className="tsm-role-check">{active ? <IconCheck size={13} /> : null}</span>
                    </div>
                    <strong>{item.label}</strong>
                    <small>{item.desc}</small>
                  </button>
                );
              })}
            </div>
          </section>

          {/* BƯỚC 2: MÔN DẠY MẶC ĐỊNH */}
          <section className="tsm-section">
            <div className="tsm-sec-head">
              <span className="tsm-step-num">2</span>
              <div>
                <h3>
                  Môn giảng dạy chính
                  {role !== 'homeroom' && <span className="tsm-req"> *</span>}
                </h3>
                <p>
                  {role === 'homeroom'
                    ? 'Không bắt buộc nếu thầy/cô chỉ quản lý chủ nhiệm. Nếu có dạy thêm 1 môn, hãy chọn để soạn đề nhanh.'
                    : 'Bấm chọn môn thầy/cô trực tiếp giảng dạy để không còn bị mặc định sang môn khác.'}
                </p>
              </div>
            </div>

            <div className="tsm-subject-grid" role="radiogroup" aria-label="Môn giảng dạy chính">
              {knownSubjects.map((subj) => {
                const active = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`tsm-subject-pill${active ? ' is-active' : ''}`}
                    onClick={() => setSelectedSubject(subj)}
                  >
                    {active && <IconCheck size={13} />}
                    <span>{subj}</span>
                  </button>
                );
              })}
              <button
                type="button"
                role="radio"
                aria-checked={selectedSubject === '__custom__'}
                className={`tsm-subject-pill is-custom${selectedSubject === '__custom__' ? ' is-active' : ''}`}
                onClick={() => setSelectedSubject('__custom__')}
              >
                {selectedSubject === '__custom__' && <IconCheck size={13} />}
                <span>+ Môn khác</span>
              </button>
            </div>

            {selectedSubject === '__custom__' && (
              <div className="tsm-custom-wrap">
                <input
                  type="text"
                  className="tsm-input"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Nhập tên môn học (VD: Âm nhạc, Mỹ thuật, Giáo dục địa phương…)"
                  maxLength={40}
                  autoFocus
                />
              </div>
            )}

            <div className="tsm-sub-toggle-row">
              <button
                type="button"
                className="tsm-link-btn"
                onClick={() => setShowSubSubjects((v) => !v)}
              >
                {showSubSubjects
                  ? 'Ẩn môn dạy kiêm nhiệm'
                  : `+ Thêm môn dạy phụ / kiêm nhiệm${subSubjects.length ? ` (${subSubjects.length})` : ''}`}
              </button>
            </div>

            {showSubSubjects && (
              <div className="tsm-sub-box">
                <span className="tsm-sub-label">Chọn thêm môn kiêm nhiệm (nếu dạy từ 2 môn trở lên):</span>
                <div className="tsm-subject-grid is-compact">
                  {knownSubjects
                    .filter((s) => s !== effectiveSubject)
                    .map((subj) => {
                      const active = subSubjects.includes(subj);
                      return (
                        <button
                          key={subj}
                          type="button"
                          className={`tsm-subject-pill is-sm${active ? ' is-active' : ''}`}
                          onClick={() => toggleSub(subj)}
                        >
                          {active && <IconCheck size={12} />}
                          <span>{subj}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </section>
        </div>

        <footer className="tsm-foot">
          <div className="tsm-foot-note">
            {effectiveSubject
              ? <>Mặc định toàn hệ thống: <b>{effectiveSubject}</b></>
              : role === 'homeroom'
                ? 'Chế độ Chủ nhiệm đa môn (có thể chọn môn sau).'
                : 'Chọn 1 môn dạy chính để tiếp tục.'}
          </div>
          <div className="tsm-foot-actions">
            <button type="button" className="tsm-btn ghost" onClick={handleClose} disabled={saving}>
              {isFirstTime ? 'Để sau' : 'Hủy'}
            </button>
            <button type="submit" className="tsm-btn primary" disabled={!canSave}>
              <IconCheck size={15} />
              <span>{saving ? 'Đang lưu…' : 'Lưu cài đặt'}</span>
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
