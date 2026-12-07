/* ============================================================
   OnboardingSurveyManager.jsx — Trung tâm Quản trị Khảo sát Đầu vào & AI
   ------------------------------------------------------------
   • Đồng bộ realtime lên Firestore `siteConfig/global.onboardingSurvey`
     qua SettingsContext → cập nhật tức thì toàn bộ web & mọi AI.
   • Cho phép Admin:
     1. Bật/tắt khảo sát, yêu cầu bắt buộc, bật/tắt chọn trường ĐH,
        sửa tiêu đề/mô tả từng bước & phát hành phiên bản mới (v+1).
     2. Thêm / sửa / bật-tắt / xóa Mục tiêu & Tổ hợp khối thi.
     3. Chỉnh Rào cản học tập (+ chỉ dẫn AI) & Chuyên đề yếu bổ sung.
     4. Chỉnh Phong cách Gia sư AI (+ câu mẫu Preview & chỉ dẫn hành vi),
        mốc phút/ngày & Chỉ dẫn AI Toàn cục.
     5. Xem thống kê & sửa/đặt lại hồ sơ khảo sát từng học sinh trên Firestore.
     6. Xem trước trực tiếp (Live Preview) ngay bản nháp đang chỉnh.
   ============================================================ */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDocs, limit, query, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase.js';
import { useSettings } from '../../contexts/SettingsContext.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import { logAdminAction } from '../../lib/adminAuditService.js';
import {
  DEFAULT_ONBOARDING_CONFIG,
  normalizeOnboardingConfig,
} from '../../lib/onboardingConfig.js';
import OnboardingSurveyModal from '../OnboardingSurveyModal.jsx';
import AdminShell, { Topbar } from './AdminShell.jsx';
import { ConfirmDialog, useToast, useUnsavedWarning } from './AdminUI.jsx';
import {
  IconSparkle, IconSettings, IconSave, IconRefresh, IconPlus,
  IconTrash, IconUsers, IconCheck, IconSearch, IconBook, IconShield,
} from './AdminIcons.jsx';
import { friendlyError } from './adminUtils.js';

const SUB_TABS = [
  { key: 'general',  label: 'Chung & Nội dung',         Icon: IconSettings },
  { key: 'goals',    label: 'Mục tiêu & Khối thi',      Icon: IconSparkle },
  { key: 'blockers', label: 'Rào cản & Chuyên đề',      Icon: IconBook },
  { key: 'aistyles', label: 'Phong cách AI & Chỉ dẫn',  Icon: IconShield },
  { key: 'students', label: 'Thống kê & Hồ sơ HS',      Icon: IconUsers },
];

const CHAT_MODE_OPTIONS = [
  { id: 'auto', label: 'Tự động' },
  { id: 'detail', label: 'Giải chi tiết' },
  { id: 'steps', label: 'Socratic từng bước' },
  { id: 'check', label: 'Kiểm tra / Chấm lỗi' },
  { id: 'theory', label: 'Ôn lý thuyết' },
];

const SIDEBAR_PERSONA_OPTIONS = [
  { id: 'gentle', label: 'Dịu dàng 1-1' },
  { id: 'tactical', label: 'Chiến thần 9+' },
  { id: 'socratic', label: 'Socratic tư duy' },
  { id: 'strict', label: 'Huấn luyện viên Kỷ luật' },
  { id: 'advisor', label: 'Tư vấn Tuyển sinh' },
  { id: 'planner', label: 'Kiến trúc sư Lộ trình' },
];

const EXAM_TYPE_OPTIONS = ['THPTQG', 'HSA', 'TSA', 'V-ACT', 'SCHOOL', 'HSG'];

const cardStyle = {
  background: 'var(--ad-card, #ffffff)',
  border: '1px solid var(--ad-line, rgba(15, 23, 42, 0.1))',
  borderRadius: 16,
  padding: 18,
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
};

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 11px',
  borderRadius: 10,
  border: '1px solid var(--ad-line, rgba(15, 23, 42, 0.16))',
  background: 'var(--ad-bg, #f8fafc)',
  color: 'var(--ad-ink, #0f172a)',
  fontSize: '0.84rem',
  fontFamily: 'inherit',
};

const itemBoxStyle = {
  border: '1px solid var(--ad-line, rgba(15, 23, 42, 0.1))',
  borderRadius: 13,
  padding: 13,
  background: 'var(--ad-bg, rgba(15, 23, 42, 0.02))',
  display: 'flex',
  flexDirection: 'column',
  gap: 9,
};

const labelStyle = {
  display: 'block',
  fontSize: '0.73rem',
  fontWeight: 700,
  color: 'var(--ad-mut, #64748b)',
  marginBottom: 4,
  textTransform: 'uppercase',
  letterSpacing: '0.03em',
};

export default function OnboardingSurveyManager({ onNavigate }) {
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();

  const initial = useMemo(
    () => normalizeOnboardingConfig(settings?.onboardingSurvey),
    [settings?.onboardingSurvey]
  );

  const [draft, setDraft] = useState(initial);
  useEffect(() => { setDraft(initial); }, [initial]);

  const toast = useToast();
  const [subTab, setSubTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);

  // Tab 5: Thống kê & Hồ sơ học sinh từ Firestore
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [savingStudent, setSavingStudent] = useState(false);

  const say = useCallback((msg) => toast.info(msg), [toast]);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(initial),
    [draft, initial]
  );
  useUnsavedWarning(dirty);

  const setField = (key, val) => setDraft((prev) => ({ ...prev, [key]: val }));

  const updateArrayItem = (arrKey, idx, patch) => {
    setDraft((prev) => ({
      ...prev,
      [arrKey]: (prev[arrKey] || []).map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const removeArrayItem = (arrKey, idx) => {
    setDraft((prev) => ({
      ...prev,
      [arrKey]: (prev[arrKey] || []).filter((_, i) => i !== idx),
    }));
  };

  const addArrayItem = (arrKey, newItem) => {
    setDraft((prev) => ({
      ...prev,
      [arrKey]: [...(prev[arrKey] || []), newItem],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized = normalizeOnboardingConfig(draft);
      await updateSettings({ onboardingSurvey: normalized });
      setDraft(normalized);
      logAdminAction({
        actor: user,
        action: 'update_onboarding_survey_config',
        target: 'siteConfig/global.onboardingSurvey',
        targetLabel: 'Cấu hình Khảo sát đầu vào & AI',
        summary: `Cập nhật khảo sát đầu vào v${normalized.surveyVersion} (${normalized.goals.filter((g) => g.enabled !== false).length} mục tiêu, ${normalized.aiStyles.filter((s) => s.enabled !== false).length} phong cách AI, tự mở: ${normalized.enabled ? 'BẬT' : 'TẮT'})`,
      });
      say('Đã lưu cấu hình Khảo sát lên Cloud và đồng bộ tức thì toàn website!');
    } catch (e) {
      say('Không lưu được lên Cloud: ' + friendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setConfirm({
      title: 'Khôi phục khảo sát mặc định',
      body: 'Đặt lại toàn bộ câu hỏi, mục tiêu, rào cản và chỉ dẫn AI về cấu hình chuẩn mặc định của ELEC AI?',
      okLabel: 'Khôi phục mặc định',
      danger: true,
      onOk: async () => {
        setDraft(normalizeOnboardingConfig(DEFAULT_ONBOARDING_CONFIG));
        say('Đã đưa bản nháp về mặc định — bấm "Lưu lên Cloud" để áp dụng.');
      },
    });
  };

  const handleBumpVersion = () => {
    const nextVer = (Number(draft.surveyVersion) || 3) + 1;
    setConfirm({
      title: `Yêu cầu toàn bộ học sinh cũ & mới khảo sát lại (v${nextVer})?`,
      body: `Hệ thống sẽ lưu phiên bản v${nextVer} lên Cloud ngay lập tức. Toàn bộ học sinh cũ (kể cả đã làm hoặc từng bỏ qua bản cũ) và học sinh mới sẽ được mời làm lại khảo sát mới nhất 1 lần.`,
      okLabel: `Phát hành & Lưu v${nextVer}`,
      onOk: async () => {
        setSaving(true);
        try {
          const normalized = normalizeOnboardingConfig({ ...draft, surveyVersion: nextVer });
          await updateSettings({ onboardingSurvey: normalized });
          setDraft(normalized);
          logAdminAction({
            actor: user,
            action: 'trigger_global_resurvey',
            target: 'siteConfig/global.onboardingSurvey',
            targetLabel: `Khảo sát toàn hệ thống v${nextVer}`,
            summary: `Phát hành đợt khảo sát lại cho toàn bộ học sinh cũ & mới (v${nextVer})`,
          });
          say(`Đã phát hành đợt khảo sát v${nextVer} lên Cloud cho toàn bộ học sinh cũ & mới!`);
        } catch (e) {
          say('Không lưu được phiên bản mới lên Cloud: ' + friendlyError(e));
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const loadStudentSurveys = useCallback(async () => {
    if (!db) return;
    setLoadingStudents(true);
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(200)));
      const list = [];
      snap.forEach((d) => {
        const data = d.data() || {};
        if (data.role === 'admin') return;
        const prof = data.profile || {};
        const srv = prof.survey || {};
        list.push({
          uid: d.id,
          displayName: prof.fullName || data.displayName || data.email?.split('@')[0] || d.id.slice(0, 8),
          email: data.email || '',
          role: data.role || 'student',
          grade: prof.grade || '',
          highSchool: prof.highSchool || data.school || '',
          survey: srv,
          profile: prof,
        });
      });
      list.sort((a, b) => (Number(b.survey?.completedAt) || 0) - (Number(a.survey?.completedAt) || 0));
      setStudents(list);
    } catch (e) {
      say('Không tải được danh sách hồ sơ khảo sát: ' + friendlyError(e));
    } finally {
      setLoadingStudents(false);
    }
  }, [say]);

  useEffect(() => {
    if (subTab === 'students' && students.length === 0 && !loadingStudents) {
      loadStudentSurveys();
    }
  }, [subTab, students.length, loadingStudents, loadStudentSurveys]);

  const studentStats = useMemo(() => {
    const total = students.length;
    const completed = students.filter((s) => s.survey?.completed);
    const goalCounts = {};
    const styleCounts = {};
    const blockCounts = {};
    completed.forEach((s) => {
      const g = s.survey.goal || 'thptqg';
      const st = s.survey.aiStyle || 'step_by_step';
      const bl = s.survey.examBlock || 'other';
      goalCounts[g] = (goalCounts[g] || 0) + 1;
      styleCounts[st] = (styleCounts[st] || 0) + 1;
      blockCounts[bl] = (blockCounts[bl] || 0) + 1;
    });
    const topOf = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0] || null;
    return {
      total,
      completedCount: completed.length,
      ratePct: total ? Math.round((completed.length / total) * 100) : 0,
      topGoal: topOf(goalCounts),
      topStyle: topOf(styleCounts),
      topBlock: topOf(blockCounts),
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      `${s.displayName} ${s.email} ${s.grade} ${s.highSchool} ${s.survey?.goal || ''} ${s.survey?.examBlock || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [students, studentQuery]);

  const handleSaveStudentSurvey = async () => {
    if (!editingStudent || !db) return;
    setSavingStudent(true);
    try {
      const nextSurvey = {
        ...(editingStudent.survey || {}),
        completed: Boolean(editingStudent.survey?.completed),
        completedAt: editingStudent.survey?.completed ? (editingStudent.survey?.completedAt || Date.now()) : 0,
        goal: editingStudent.survey?.goal || 'thptqg',
        examBlock: editingStudent.survey?.examBlock || 'A00',
        currentScore10: Number(editingStudent.survey?.currentScore10) || 6.5,
        targetScore10: Number(editingStudent.survey?.targetScore10) || 8.5,
        aiStyle: editingStudent.survey?.aiStyle || 'step_by_step',
        dailyMinutes: Number(editingStudent.survey?.dailyMinutes) || 30,
        customNote: String(editingStudent.survey?.customNote || '').trim(),
      };
      const nextProfile = {
        ...(editingStudent.profile || {}),
        grade: editingStudent.grade || '',
        survey: nextSurvey,
        updatedAt: Date.now(),
      };
      await setDoc(
        doc(db, 'users', editingStudent.uid),
        { profile: nextProfile, profileUpdatedAt: Date.now() },
        { merge: true }
      );
      logAdminAction({
        actor: user,
        action: 'admin_edit_student_survey',
        target: `users/${editingStudent.uid}`,
        targetLabel: editingStudent.displayName,
        summary: `Admin chỉnh hồ sơ khảo sát của ${editingStudent.displayName} (${editingStudent.grade || '—'}, mục tiêu ${nextSurvey.targetScore10}đ, phong cách ${nextSurvey.aiStyle})`,
      });
      setStudents((prev) =>
        prev.map((s) => (s.uid === editingStudent.uid ? { ...editingStudent, profile: nextProfile, survey: nextSurvey } : s))
      );
      setEditingStudent(null);
      say(`Đã cập nhật hồ sơ khảo sát của ${editingStudent.displayName}!`);
    } catch (e) {
      say('Không lưu được hồ sơ học sinh: ' + friendlyError(e));
    } finally {
      setSavingStudent(false);
    }
  };

  const handleResetStudentSurvey = (st) => {
    setConfirm({
      title: `Yêu cầu ${st.displayName} làm lại khảo sát?`,
      body: 'Khi đăng nhập lại hoặc tải lại trang, modal khảo sát mới sẽ tự động hiện lên để học sinh điền lại.',
      okLabel: 'Đặt lại khảo sát',
      onOk: async () => {
        try {
          const nextSurvey = {
            ...(st.survey || {}),
            completed: false,
            skippedAt: 0,
            configVersion: 0,
            skippedConfigVersion: 0,
          };
          const nextProfile = { ...(st.profile || {}), survey: nextSurvey, updatedAt: Date.now() };
          await setDoc(doc(db, 'users', st.uid), { profile: nextProfile, profileUpdatedAt: Date.now() }, { merge: true });
          setStudents((prev) => prev.map((x) => (x.uid === st.uid ? { ...x, survey: nextSurvey, profile: nextProfile } : x)));
          say(`Đã đặt lại khảo sát cho ${st.displayName}.`);
        } catch (e) {
          say('Lỗi đặt lại: ' + friendlyError(e));
        }
      },
    });
  };

  return (
    <AdminShell active="onboarding" onChange={onNavigate}>
      <Topbar
        title="Khảo sát đầu vào & Hồ sơ AI"
        subtitle={`Chỉnh toàn bộ câu hỏi khảo sát, mục tiêu, rào cản, phong cách AI & chỉ dẫn toàn cục (Đang ở v${draft.surveyVersion})`}
        actions={(
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="adl-btn"
              onClick={() => setPreviewOpen(true)}
            >
              <IconSparkle size={14} /> Xem trước trực tiếp
            </button>
            <button
              type="button"
              className="adl-btn"
              onClick={handleResetDefault}
            >
              <IconRefresh size={14} /> Mặc định
            </button>
            <button
              type="button"
              className="adl-btn-primary"
              onClick={handleSave}
              disabled={saving || !dirty}
            >
              <IconSave size={14} /> {saving ? 'Đang lưu…' : (dirty ? 'Lưu lên Cloud' : 'Đã đồng bộ')}
            </button>
          </div>
        )}
      />

      <div style={{ padding: '0 22px 36px', maxWidth: 1200, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Sub-navigation Tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SUB_TABS.map((t) => {
            const TabIcon = t.Icon;
            const active = subTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '9px 14px',
                  borderRadius: 12,
                  border: active ? '1.5px solid #2563eb' : '1px solid var(--ad-line, rgba(15,23,42,0.12))',
                  background: active ? 'rgba(37,99,235,0.1)' : 'var(--ad-card, #fff)',
                  color: active ? '#2563eb' : 'var(--ad-ink, #0f172a)',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                <TabIcon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ═════════ TAB 1: CẤU HÌNH CHUNG & NỘI DUNG CÁC BƯỚC ═════════ */}
        {subTab === 'general' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Điều khiển hiển thị & Phiên bản</h3>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 9px', borderRadius: 999, background: 'rgba(37,99,235,0.12)', color: '#2563eb' }}>
                  Phiên bản v{draft.surveyVersion}
                </span>
              </div>

              {[
                { key: 'enabled', label: 'Tự động hiện khảo sát khi người mới vào web', desc: 'Tắt nếu bạn chỉ muốn người dùng tự bấm mở trong Trang chủ / Hồ sơ' },
                { key: 'allowSkip', label: 'Cho phép bấm "Để sau / Bỏ qua"', desc: 'Nếu tắt, học sinh mới phải hoàn tất 4 bước mới vào được trang chính' },
                { key: 'showSchoolPicker', label: 'Hiện ô tìm 105+ Trường ĐH mơ ước (Bước 2)', desc: 'Cho phép ghim thẳng Nguyện vọng 1 ngay trong khảo sát đầu vào' },
                { key: 'showCustomNote', label: 'Hiện ô chia sẻ tự do cho Gia sư AI (Bước 3)', desc: 'Học sinh gõ nỗi lo cụ thể để mọi AI trên web đọc và giải đáp trúng ý' },
                { key: 'showLocationFields', label: 'Hiện mục bổ sung Tỉnh/Thành & Tên trường (Bước 1)', desc: 'Thu thập thông tin địa phương & trường THPT (thu gọn tùy chọn)' },
                { key: 'autoGenerateWeeklyPlan', label: 'Tự động tạo Kế hoạch 7 ngày sau khi hoàn tất', desc: 'Tự sinh 7 nhiệm vụ đầu tiên khớp chuyên đề yếu & thời lượng mỗi ngày' },
              ].map((t) => (
                <label
                  key={t.key}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--ad-line, rgba(15,23,42,0.09))',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <b style={{ display: 'block', fontSize: '0.86rem' }}>{t.label}</b>
                    <small style={{ color: 'var(--ad-mut, #64748b)', fontSize: '0.76rem' }}>{t.desc}</small>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft[t.key] !== false}
                    onChange={(e) => setField(t.key, e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: '#2563eb', marginTop: 2, flexShrink: 0 }}
                  />
                </label>
              ))}

              <div style={{ ...itemBoxStyle, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <div>
                  <b style={{ fontSize: '0.85rem', display: 'block' }}>Mời học sinh cập nhật lại khảo sát mới</b>
                  <small style={{ color: 'var(--ad-mut, #64748b)', fontSize: '0.76rem' }}>
                    Tăng phiên bản khảo sát từ v{draft.surveyVersion} → v{draft.surveyVersion + 1} để hệ thống tự mở lại cho người đã làm bản cũ.
                  </small>
                </div>
                <button type="button" className="adl-btn" onClick={handleBumpVersion}>
                  Phát hành v{draft.surveyVersion + 1}
                </button>
              </div>
            </section>

            <section style={cardStyle}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Tiêu đề & Lời dẫn các bước (hỗ trợ <code>{'{name}'}</code>)</h3>
              <div>
                <label style={labelStyle}>Nhãn góc trên (Badge)</label>
                <input style={inputStyle} value={draft.badgeText} onChange={(e) => setField('badgeText', e.target.value)} />
              </div>
              {[
                { num: 1, tk: 'step1Title', dk: 'step1Desc', name: 'Bước 1 (Chân dung & Mục tiêu)' },
                { num: 2, tk: 'step2Title', dk: 'step2Desc', name: 'Bước 2 (Môn, Thực lực & Đích)' },
                { num: 3, tk: 'step3Title', dk: 'step3Desc', name: 'Bước 3 (Chẩn đoán điểm yếu)' },
                { num: 4, tk: 'step4Title', dk: 'step4Desc', name: 'Bước 4 (Gia sư AI & Nhịp học)' },
                { num: 5, tk: 'blueprintTitle', dk: 'blueprintDesc', name: 'Bước 5 (Màn hình Bản thiết kế)' },
              ].map((s) => (
                <div key={s.num} style={itemBoxStyle}>
                  <b style={{ fontSize: '0.82rem', color: '#2563eb' }}>{s.name}</b>
                  <input
                    style={inputStyle}
                    value={draft[s.tk] || ''}
                    onChange={(e) => setField(s.tk, e.target.value)}
                    placeholder="Tiêu đề bước…"
                  />
                  <textarea
                    rows={2}
                    style={{ ...inputStyle, resize: 'vertical' }}
                    value={draft[s.dk] || ''}
                    onChange={(e) => setField(s.dk, e.target.value)}
                    placeholder="Mô tả ngắn dưới tiêu đề…"
                  />
                </div>
              ))}
            </section>
          </div>
        )}

        {/* ═════════ TAB 2: MỤC TIÊU & TỔ HỢP KHỐI THI ═════════ */}
        {subTab === 'goals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Danh sách Mục tiêu chính (Bước 1)</h3>
                  <small style={{ color: 'var(--ad-mut, #64748b)' }}>Bật/tắt, chỉnh mô tả hoặc thêm mục tiêu mới cho học sinh.</small>
                </div>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('goals', {
                    id: `goal_${Date.now().toString(36)}`,
                    title: 'Mục tiêu mới',
                    short: 'Mục tiêu mới',
                    desc: 'Mô tả ngắn gọn mục tiêu học tập',
                    defaultExamType: 'THPTQG',
                    defaultTarget10: 8.5,
                    enabled: true,
                  })}
                >
                  <IconPlus size={14} /> Thêm mục tiêu
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
                {(draft.goals || []).map((g, idx) => (
                  <div key={g.id + idx} style={{ ...itemBoxStyle, opacity: g.enabled === false ? 0.58 : 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={g.enabled !== false}
                          onChange={(e) => updateArrayItem('goals', idx, { enabled: e.target.checked })}
                        />
                        <span>Mã: <code>{g.id}</code></span>
                      </label>
                      {(draft.goals || []).length > 1 && (
                        <button
                          type="button"
                          className="adl-btn"
                          style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#dc2626' }}
                          onClick={() => removeArrayItem('goals', idx)}
                        >
                          <IconTrash size={13} /> Xóa
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 8 }}>
                      <div>
                        <label style={labelStyle}>Tên hiển thị</label>
                        <input style={inputStyle} value={g.title} onChange={(e) => updateArrayItem('goals', idx, { title: e.target.value })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Nhãn ngắn (Pill)</label>
                        <input style={inputStyle} value={g.short} onChange={(e) => updateArrayItem('goals', idx, { short: e.target.value })} />
                      </div>
                    </div>
                    <div>
                      <label style={labelStyle}>Mô tả chi tiết</label>
                      <input style={inputStyle} value={g.desc} onChange={(e) => updateArrayItem('goals', idx, { desc: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <label style={labelStyle}>Kỳ thi mặc định</label>
                        <select style={inputStyle} value={g.defaultExamType || 'THPTQG'} onChange={(e) => updateArrayItem('goals', idx, { defaultExamType: e.target.value })}>
                          {EXAM_TYPE_OPTIONS.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Đích điểm mặc định (/10)</label>
                        <input
                          type="number"
                          min={4}
                          max={10}
                          step={0.25}
                          style={inputStyle}
                          value={g.defaultTarget10}
                          onChange={(e) => updateArrayItem('goals', idx, { defaultTarget10: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Danh sách Tổ hợp / Khối thi (Bước 2)</h3>
                  <small style={{ color: 'var(--ad-mut, #64748b)' }}>Chọn khối sẽ tự bật các môn tương ứng (<code>toan</code>, <code>hoa_hoc</code>, <code>vat_ly</code>, <code>sinh_hoc</code>).</small>
                </div>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('blocks', {
                    id: `B0${(draft.blocks?.length || 1) + 1}`,
                    label: 'Khối mới',
                    sub: 'Toán · Hóa học · Sinh học',
                    subjects: ['toan', 'hoa_hoc', 'sinh_hoc'],
                    enabled: true,
                  })}
                >
                  <IconPlus size={14} /> Thêm tổ hợp
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 10 }}>
                {(draft.blocks || []).map((b, idx) => (
                  <div key={b.id + idx} style={{ ...itemBoxStyle, opacity: b.enabled === false ? 0.58 : 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={b.enabled !== false}
                          onChange={(e) => updateArrayItem('blocks', idx, { enabled: e.target.checked })}
                        />
                        <span>Hiển thị</span>
                      </label>
                      {(draft.blocks || []).length > 1 && (
                        <button
                          type="button"
                          className="adl-btn"
                          style={{ padding: '4px 8px', fontSize: '0.73rem', color: '#dc2626' }}
                          onClick={() => removeArrayItem('blocks', idx)}
                        >
                          <IconTrash size={12} /> Xóa
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 8 }}>
                      <div>
                        <label style={labelStyle}>Mã khối</label>
                        <input style={inputStyle} value={b.id} onChange={(e) => updateArrayItem('blocks', idx, { id: e.target.value.toUpperCase() })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Tên hiển thị</label>
                        <input style={inputStyle} value={b.label} onChange={(e) => updateArrayItem('blocks', idx, { label: e.target.value })} />
                      </div>
                    </div>
                    <div>
                      <label style={labelStyle}>Mô tả tổ hợp</label>
                      <input style={inputStyle} value={b.sub} onChange={(e) => updateArrayItem('blocks', idx, { sub: e.target.value })} />
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { id: 'hoa_hoc', label: 'Hóa' },
                        { id: 'vat_ly', label: 'Lý' },
                        { id: 'sinh_hoc', label: 'Sinh' },
                        { id: 'toan', label: 'Toán' },
                      ].map((sub) => {
                        const on = Array.isArray(b.subjects) && b.subjects.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              const cur = Array.isArray(b.subjects) ? b.subjects : [];
                              const next = on ? cur.filter((x) => x !== sub.id) : [...cur, sub.id];
                              updateArrayItem('blocks', idx, { subjects: next.length ? next : null });
                            }}
                            style={{
                              padding: '3px 9px',
                              borderRadius: 999,
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              border: on ? '1px solid #2563eb' : '1px solid var(--ad-line, rgba(15,23,42,0.14))',
                              background: on ? 'rgba(37,99,235,0.12)' : 'transparent',
                              color: on ? '#2563eb' : 'var(--ad-mut, #64748b)',
                              cursor: 'pointer',
                            }}
                          >
                            {sub.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ═════════ TAB 3: RÀO CẢN HỌC TẬP (+ CHỈ DẪN AI) & CHUYÊN ĐỀ BỔ SUNG ═════════ */}
        {subTab === 'blockers' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Rào cản học tập & Chỉ dẫn sư phạm AI (Bước 3)</h3>
                  <small style={{ color: 'var(--ad-mut, #64748b)' }}>
                    Khi học sinh chọn một rào cản, <b>Chỉ dẫn AI</b> bên dưới sẽ tự động được tiêm vào mọi AI trên web để hỗ trợ trúng điểm yếu.
                  </small>
                </div>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('studyBlockers', {
                    id: `blk_${Date.now().toString(36)}`,
                    label: 'Rào cản mới',
                    hint: 'Mô tả ngắn cách ELEC AI sẽ giúp khắc phục',
                    aiDirective: 'Chỉ dẫn hành vi cụ thể cho AI khi học sinh chọn rào cản này.',
                    enabled: true,
                  })}
                >
                  <IconPlus size={14} /> Thêm rào cản
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12 }}>
                {(draft.studyBlockers || []).map((blk, idx) => (
                  <div key={blk.id + idx} style={{ ...itemBoxStyle, opacity: blk.enabled === false ? 0.58 : 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={blk.enabled !== false}
                          onChange={(e) => updateArrayItem('studyBlockers', idx, { enabled: e.target.checked })}
                        />
                        <span>Mã: <code>{blk.id}</code></span>
                      </label>
                      {(draft.studyBlockers || []).length > 1 && (
                        <button
                          type="button"
                          className="adl-btn"
                          style={{ padding: '4px 8px', fontSize: '0.73rem', color: '#dc2626' }}
                          onClick={() => removeArrayItem('studyBlockers', idx)}
                        >
                          <IconTrash size={12} /> Xóa
                        </button>
                      )}
                    </div>
                    <div>
                      <label style={labelStyle}>Tên rào cản hiển thị cho HS</label>
                      <input style={inputStyle} value={blk.label} onChange={(e) => updateArrayItem('studyBlockers', idx, { label: e.target.value })} />
                    </div>
                    <div>
                      <label style={labelStyle}>Gợi ý ngắn dưới thẻ</label>
                      <input style={inputStyle} value={blk.hint} onChange={(e) => updateArrayItem('studyBlockers', idx, { hint: e.target.value })} />
                    </div>
                    <div>
                      <label style={labelStyle}>Chỉ dẫn sư phạm tiêm vào System Prompt AI</label>
                      <textarea
                        rows={2}
                        style={{ ...inputStyle, resize: 'vertical' }}
                        value={blk.aiDirective || ''}
                        onChange={(e) => updateArrayItem('studyBlockers', idx, { aiDirective: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Chuyên đề yếu bổ sung (ngoài đồ thị mặc định)</h3>
                  <small style={{ color: 'var(--ad-mut, #64748b)' }}>
                    Mặc định Bước 3 đã tự lấy 49 chuyên đề chuẩn GDPT 2018 từ <code>CURRICULUM_NODES</code>. Bạn có thể thêm chuyên đề đặc thù (vd: ĐGNL, thi chuyên, thực nghiệm...) tại đây.
                  </small>
                </div>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('customExtraTopics', {
                    id: `custom-${Date.now().toString(36)}`,
                    name: 'Chuyên đề mới',
                    subjectKey: 'hoa',
                    grade: 12,
                    questionsInExam: 'Chuyên đề mở rộng',
                    enabled: true,
                  })}
                >
                  <IconPlus size={14} /> Thêm chuyên đề
                </button>
              </div>

              {(!draft.customExtraTopics || draft.customExtraTopics.length === 0) ? (
                <div style={{ padding: 14, borderRadius: 12, border: '1px dashed var(--ad-line, rgba(15,23,42,0.16))', color: 'var(--ad-mut, #64748b)', fontSize: '0.83rem' }}>
                  Chưa có chuyên đề bổ sung nào. Hệ thống đang tự động dùng danh sách chuyên đề chuẩn GDPT 2018 theo đúng môn & lớp học sinh chọn.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {draft.customExtraTopics.map((tp, idx) => (
                    <div
                      key={tp.id + idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '110px 85px 1.6fr 1fr auto',
                        gap: 8,
                        alignItems: 'center',
                        ...itemBoxStyle,
                        flexDirection: 'unset',
                      }}
                    >
                      <select style={inputStyle} value={tp.subjectKey} onChange={(e) => updateArrayItem('customExtraTopics', idx, { subjectKey: e.target.value })}>
                        <option value="hoa">Hóa học</option>
                        <option value="ly">Vật lí</option>
                        <option value="sinh">Sinh học</option>
                      </select>
                      <select style={inputStyle} value={tp.grade} onChange={(e) => updateArrayItem('customExtraTopics', idx, { grade: Number(e.target.value) })}>
                        <option value={10}>Lớp 10</option>
                        <option value={11}>Lớp 11</option>
                        <option value={12}>Lớp 12</option>
                      </select>
                      <input style={inputStyle} value={tp.name} onChange={(e) => updateArrayItem('customExtraTopics', idx, { name: e.target.value })} placeholder="Tên chuyên đề…" />
                      <input style={inputStyle} value={tp.questionsInExam} onChange={(e) => updateArrayItem('customExtraTopics', idx, { questionsInExam: e.target.value })} placeholder="VD: 2–3 câu ĐGNL" />
                      <button
                        type="button"
                        className="adl-btn"
                        style={{ padding: '7px 10px', color: '#dc2626' }}
                        onClick={() => removeArrayItem('customExtraTopics', idx)}
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ═════════ TAB 4: PHONG CÁCH GIA SƯ AI, NHỊP HỌC & CHỈ DẪN TOÀN CỤC ═════════ */}
        {subTab === 'aistyles' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section style={cardStyle}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Chỉ dẫn AI Toàn cục (Global Pedagogical Directive)</h3>
              <small style={{ color: 'var(--ad-mut, #64748b)' }}>
                Đoạn chỉ dẫn này sẽ được tự động gắn vào Hồ sơ Người học của <b>tất cả AI trên website</b> (AI Chat, AI Sidebar, Doc Studio, Chẩn đoán bài thi, AI Tutor…).
              </small>
              <textarea
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                value={draft.globalAiDirective || ''}
                onChange={(e) => setField('globalAiDirective', e.target.value)}
                placeholder="VD: Luôn dùng chuẩn đkc 24,79 L/mol theo GDPT 2018, ưu tiên chỉ rõ 1 bẫy Đúng/Sai Phần II và gợi ý luyện tiếp 1 chương trên Lộ trình ELEC AI..."
              />
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Phong cách Gia sư AI (Bước 4)</h3>
                  <small style={{ color: 'var(--ad-mut, #64748b)' }}>Chỉnh câu mẫu xem trước, chế độ AI tương ứng và chỉ dẫn hành vi của từng phong cách.</small>
                </div>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('aiStyles', {
                    id: `style_${Date.now().toString(36)}`,
                    title: 'Phong cách AI mới',
                    badge: 'Tùy chỉnh',
                    desc: 'Mô tả ngắn phong cách giảng dạy',
                    chatMode: 'auto',
                    sidebarPersona: 'gentle',
                    dockPersona: 'fast',
                    aiDirective: 'Chỉ dẫn hành vi AI cho phong cách này.',
                    sampleReply: 'Ví dụ mẫu câu trả lời của AI khi học sinh chọn phong cách này.',
                    enabled: true,
                  })}
                >
                  <IconPlus size={14} /> Thêm phong cách
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 12 }}>
                {(draft.aiStyles || []).map((st, idx) => (
                  <div key={st.id + idx} style={{ ...itemBoxStyle, opacity: st.enabled === false ? 0.58 : 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={st.enabled !== false}
                          onChange={(e) => updateArrayItem('aiStyles', idx, { enabled: e.target.checked })}
                        />
                        <span>Mã: <code>{st.id}</code></span>
                      </label>
                      {(draft.aiStyles || []).length > 1 && (
                        <button
                          type="button"
                          className="adl-btn"
                          style={{ padding: '4px 8px', fontSize: '0.73rem', color: '#dc2626' }}
                          onClick={() => removeArrayItem('aiStyles', idx)}
                        >
                          <IconTrash size={12} /> Xóa
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 8 }}>
                      <div>
                        <label style={labelStyle}>Tên phong cách</label>
                        <input style={inputStyle} value={st.title} onChange={(e) => updateArrayItem('aiStyles', idx, { title: e.target.value })} />
                      </div>
                      <div>
                        <label style={labelStyle}>Huy hiệu (Badge)</label>
                        <input style={inputStyle} value={st.badge} onChange={(e) => updateArrayItem('aiStyles', idx, { badge: e.target.value })} />
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Mô tả ngắn</label>
                      <input style={inputStyle} value={st.desc} onChange={(e) => updateArrayItem('aiStyles', idx, { desc: e.target.value })} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div>
                        <label style={labelStyle}>Chế độ AI Chat mặc định</label>
                        <select style={inputStyle} value={st.chatMode || 'auto'} onChange={(e) => updateArrayItem('aiStyles', idx, { chatMode: e.target.value })}>
                          {CHAT_MODE_OPTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Chuyên gia AI Sidebar</label>
                        <select style={inputStyle} value={st.sidebarPersona || 'gentle'} onChange={(e) => updateArrayItem('aiStyles', idx, { sidebarPersona: e.target.value })}>
                          {SIDEBAR_PERSONA_OPTIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Chỉ dẫn hành vi AI (System Prompt)</label>
                      <textarea
                        rows={2}
                        style={{ ...inputStyle, resize: 'vertical' }}
                        value={st.aiDirective || ''}
                        onChange={(e) => updateArrayItem('aiStyles', idx, { aiDirective: e.target.value })}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Câu trả lời mẫu (Live Preview ở Bước 4)</label>
                      <textarea
                        rows={2}
                        style={{ ...inputStyle, resize: 'vertical' }}
                        value={st.sampleReply || ''}
                        onChange={(e) => updateArrayItem('aiStyles', idx, { sampleReply: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Các mốc thời gian học mỗi ngày</h3>
                <button
                  type="button"
                  className="adl-btn"
                  onClick={() => addArrayItem('dailyMinutes', { value: 120, label: '120 phút / ngày', hint: 'Ôn thi nước rút cường độ cao' })}
                >
                  <IconPlus size={14} /> Thêm mốc phút
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {(draft.dailyMinutes || []).map((dm, idx) => (
                  <div key={idx} style={itemBoxStyle}>
                    <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: 6, alignItems: 'center' }}>
                      <input
                        type="number"
                        min={10}
                        max={240}
                        style={inputStyle}
                        value={dm.value}
                        onChange={(e) => updateArrayItem('dailyMinutes', idx, { value: Number(e.target.value) })}
                      />
                      <input
                        style={inputStyle}
                        value={dm.label}
                        onChange={(e) => updateArrayItem('dailyMinutes', idx, { label: e.target.value })}
                      />
                      {(draft.dailyMinutes || []).length > 1 && (
                        <button
                          type="button"
                          className="adl-btn"
                          style={{ padding: '6px 8px', color: '#dc2626' }}
                          onClick={() => removeArrayItem('dailyMinutes', idx)}
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                    <input
                      style={inputStyle}
                      value={dm.hint || ''}
                      onChange={(e) => updateArrayItem('dailyMinutes', idx, { hint: e.target.value })}
                      placeholder="Gợi ý ngắn…"
                    />
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ═════════ TAB 5: THỐNG KÊ & SỬA HỒ SƠ KHẢO SÁT TỪNG HỌC SINH ═════════ */}
        {subTab === 'students' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
              <div style={cardStyle}>
                <small style={{ color: 'var(--ad-mut, #64748b)', fontWeight: 700 }}>ĐÃ HOÀN THÀNH KHẢO SÁT</small>
                <strong style={{ fontSize: '1.5rem', color: '#2563eb' }}>{studentStats.completedCount} / {studentStats.total}</strong>
                <small style={{ color: '#059669', fontWeight: 700 }}>Tỷ lệ hoàn tất: {studentStats.ratePct}%</small>
              </div>
              <div style={cardStyle}>
                <small style={{ color: 'var(--ad-mut, #64748b)', fontWeight: 700 }}>MỤC TIÊU PHỔ BIẾN NHẤT</small>
                <strong style={{ fontSize: '1.1rem' }}>
                  {studentStats.topGoal
                    ? ((draft.goals || []).find((g) => g.id === studentStats.topGoal[0])?.short || studentStats.topGoal[0])
                    : 'Chưa có dữ liệu'}
                </strong>
                <small style={{ color: 'var(--ad-mut, #64748b)' }}>{studentStats.topGoal ? `${studentStats.topGoal[1]} học sinh` : '—'}</small>
              </div>
              <div style={cardStyle}>
                <small style={{ color: 'var(--ad-mut, #64748b)', fontWeight: 700 }}>KHỐI THI NHIỀU NHẤT</small>
                <strong style={{ fontSize: '1.1rem' }}>{studentStats.topBlock ? studentStats.topBlock[0] : '—'}</strong>
                <small style={{ color: 'var(--ad-mut, #64748b)' }}>{studentStats.topBlock ? `${studentStats.topBlock[1]} học sinh` : '—'}</small>
              </div>
              <div style={cardStyle}>
                <small style={{ color: 'var(--ad-mut, #64748b)', fontWeight: 700 }}>PHONG CÁCH AI ƯA CHUỘNG</small>
                <strong style={{ fontSize: '1.1rem' }}>
                  {studentStats.topStyle
                    ? ((draft.aiStyles || []).find((s) => s.id === studentStats.topStyle[0])?.title || studentStats.topStyle[0])
                    : '—'}
                </strong>
                <small style={{ color: 'var(--ad-mut, #64748b)' }}>{studentStats.topStyle ? `${studentStats.topStyle[1]} học sinh` : '—'}</small>
              </div>
            </div>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 260px', maxWidth: 420 }}>
                  <IconSearch size={15} />
                  <input
                    style={inputStyle}
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Tìm học sinh theo tên, email, lớp, khối thi…"
                  />
                </div>
                <button type="button" className="adl-btn" onClick={loadStudentSurveys} disabled={loadingStudents}>
                  <IconRefresh size={14} /> {loadingStudents ? 'Đang tải…' : 'Làm mới danh sách'}
                </button>
              </div>

              {editingStudent && (
                <div style={{ ...itemBoxStyle, borderColor: '#2563eb', background: 'rgba(37,99,235,0.05)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: '0.92rem' }}>Đang sửa hồ sơ khảo sát: {editingStudent.displayName} ({editingStudent.email})</b>
                    <button type="button" className="adl-btn" onClick={() => setEditingStudent(null)}>Hủy</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Lớp</label>
                      <input
                        style={inputStyle}
                        value={editingStudent.grade || ''}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, grade: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Mục tiêu</label>
                      <select
                        style={inputStyle}
                        value={editingStudent.survey?.goal || 'thptqg'}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, goal: e.target.value, completed: true } }))}
                      >
                        {(draft.goals || []).map((g) => <option key={g.id} value={g.id}>{g.short}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Khối thi</label>
                      <select
                        style={inputStyle}
                        value={editingStudent.survey?.examBlock || 'A00'}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, examBlock: e.target.value } }))}
                      >
                        {(draft.blocks || []).map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Điểm mục tiêu (/10)</label>
                      <input
                        type="number"
                        min={4}
                        max={10}
                        step={0.25}
                        style={inputStyle}
                        value={editingStudent.survey?.targetScore10 || 8.5}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, targetScore10: Number(e.target.value) } }))}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Phong cách AI</label>
                      <select
                        style={inputStyle}
                        value={editingStudent.survey?.aiStyle || 'step_by_step'}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, aiStyle: e.target.value } }))}
                      >
                        {(draft.aiStyles || []).map((st) => <option key={st.id} value={st.id}>{st.title}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Phút/ngày</label>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        style={inputStyle}
                        value={editingStudent.survey?.dailyMinutes || 30}
                        onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, dailyMinutes: Number(e.target.value) } }))}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Ghi chú riêng cho AI về học sinh này</label>
                    <input
                      style={inputStyle}
                      value={editingStudent.survey?.customNote || ''}
                      onChange={(e) => setEditingStudent((p) => ({ ...p, survey: { ...p.survey, customNote: e.target.value } }))}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button type="button" className="adl-btn-primary" onClick={handleSaveStudentSurvey} disabled={savingStudent}>
                      <IconCheck size={14} /> {savingStudent ? 'Đang lưu…' : 'Lưu hồ sơ học sinh'}
                    </button>
                  </div>
                </div>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--ad-line, rgba(15,23,42,0.12))', color: 'var(--ad-mut, #64748b)' }}>
                      <th style={{ padding: '8px 6px' }}>Học sinh</th>
                      <th style={{ padding: '8px 6px' }}>Lớp / Mục tiêu</th>
                      <th style={{ padding: '8px 6px' }}>Khối & Điểm đích</th>
                      <th style={{ padding: '8px 6px' }}>Gia sư AI & Nhịp</th>
                      <th style={{ padding: '8px 6px' }}>Trạng thái</th>
                      <th style={{ padding: '8px 6px', textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.slice(0, 60).map((st) => {
                      const done = Boolean(st.survey?.completed);
                      return (
                        <tr key={st.uid} style={{ borderBottom: '1px solid var(--ad-line, rgba(15,23,42,0.07))' }}>
                          <td style={{ padding: '9px 6px' }}>
                            <b style={{ display: 'block' }}>{st.displayName}</b>
                            <small style={{ color: 'var(--ad-mut, #64748b)' }}>{st.email}</small>
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            <span>{st.grade || '—'}</span>
                            <small style={{ display: 'block', color: 'var(--ad-mut, #64748b)' }}>
                              {st.survey?.goal
                                ? ((draft.goals || []).find((g) => g.id === st.survey.goal)?.short || st.survey.goal)
                                : 'Chưa làm'}
                            </small>
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            <b>{st.survey?.examBlock || '—'}</b>
                            {st.survey?.targetScore10 ? ` · Đích ${st.survey.targetScore10}đ` : ''}
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            <span>{st.survey?.aiStyle || '—'}</span>
                            {st.survey?.dailyMinutes ? <small style={{ display: 'block', color: 'var(--ad-mut, #64748b)' }}>{st.survey.dailyMinutes}p/ngày</small> : null}
                          </td>
                          <td style={{ padding: '9px 6px' }}>
                            <span
                              style={{
                                fontSize: '0.73rem',
                                fontWeight: 700,
                                padding: '3px 8px',
                                borderRadius: 999,
                                background: done ? 'rgba(5,150,105,0.12)' : 'rgba(148,163,184,0.18)',
                                color: done ? '#059669' : '#64748b',
                              }}
                            >
                              {done ? `Đã xong (v${st.survey.configVersion || 2})` : 'Chưa làm'}
                            </span>
                          </td>
                          <td style={{ padding: '9px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="adl-btn"
                              style={{ padding: '5px 10px', fontSize: '0.75rem', marginRight: 6 }}
                              onClick={() => setEditingStudent(JSON.parse(JSON.stringify(st)))}
                            >
                              Sửa
                            </button>
                            {done && (
                              <button
                                type="button"
                                className="adl-btn"
                                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                                onClick={() => handleResetStudentSurvey(st)}
                              >
                                Cho làm lại
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!loadingStudents && filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ padding: 18, textAlign: 'center', color: 'var(--ad-mut, #64748b)' }}>
                          Không tìm thấy học sinh phù hợp.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Xem trước trực tiếp Modal Khảo sát với chính bản nháp Admin đang sửa */}
      <OnboardingSurveyModal
        open={previewOpen}
        previewMode
        configOverride={draft}
        onClose={() => setPreviewOpen(false)}
      />

      {confirm && (
        <ConfirmDialog
          open
          title={confirm.title}
          body={confirm.body}
          okLabel={confirm.okLabel}
          danger={confirm.danger}
          onCancel={() => setConfirm(null)}
          onConfirm={async () => {
            const fn = confirm.onOk;
            setConfirm(null);
            await fn?.();
          }}
        />
      )}
    </AdminShell>
  );
}
