/* ============================================================
   MonetizationControlPage.jsx — Trung tâm Tiền nong, Giá VIP,
   Bật/Tắt quyền VIP từng chức năng, Số lượt Free & Quản lý Ví
   ------------------------------------------------------------
   Đồng bộ realtime lên Firestore `siteConfig/global.monetization`
   và cập nhật tức thì toàn bộ web (PaymentPanel, CreditTopUp,
   TeacherDashboard, Entitlements, CreditService, FinanceHealthPage).
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSettings } from '../../contexts/SettingsContext.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import { logAdminAction } from '../../lib/adminAuditService.js';
import {
  DEFAULT_MONETIZATION_CONFIG,
  FEATURE_GATE_CATALOG,
  CREDIT_TARIFF_META,
  LIMIT_FIELDS_META,
  VIETNAM_BANK_PRESETS,
  normalizeMonetizationConfig,
  formatShortK,
} from '../../lib/monetizationConfig.js';
import { formatVnd } from '../../lib/entitlements.js';
import { adminAdjustCredits, formatCredits } from '../../lib/creditService.js';
import {
  adminFetchMergedUsers,
  adminGrantProDirect,
  adminGrantVipDirect,
  adminRevokeProUser,
  adminRevokeVipDirect,
  adminResetTeacherTrialQuota,
  isProActive,
  daysLeft,
  isStudentVipRecord,
} from '../../lib/proKeyApi.js';
import AdminShell, { Topbar } from './AdminShell.jsx';
import { ConfirmDialog } from './AdminUI.jsx';
import {
  IconCrown, IconBolt, IconShield, IconSave, IconRefresh, IconKey,
  IconChart, IconUsers, IconCheck, IconWarning, IconSearch, IconPlus,
  IconTrash, IconDownload, IconUpload, IconLock,
} from './AdminIcons.jsx';
import { downloadFile, friendlyError } from './adminUtils.js';

const SUB_TABS = [
  { key: 'pricing', label: 'Gói VIP & Giá tiền',          Icon: IconCrown },
  { key: 'gates',   label: 'Bật/Tắt VIP & Số lượt Free',  Icon: IconLock },
  { key: 'credits', label: 'Biểu giá Credit & Gói nạp',   Icon: IconBolt },
  { key: 'wallet',  label: 'VietQR & Ví / VIP User',      Icon: IconUsers },
  { key: 'summary', label: 'Tóm tắt & Sao lưu',           Icon: IconShield },
];

export default function MonetizationControlPage({ onNavigate }) {
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();

  const initial = useMemo(
    () => normalizeMonetizationConfig(settings?.monetization),
    [settings?.monetization]
  );

  const [draft, setDraft] = useState(initial);
  useEffect(() => { setDraft(initial); }, [initial]);

  const [subTab, setSubTab] = useState('pricing');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const importRef = useRef(null);

  const say = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(initial),
    [draft, initial]
  );

  /* ================= STATE MUTATION HELPERS ================= */
  const setPkg = (pkgKey, field, value) => {
    setDraft((prev) => {
      const nextPkg = { ...prev.packages[pkgKey], [field]: value };
      if (field === 'months') {
        const m = Math.max(1, Math.min(60, Math.round(Number(value) || 12)));
        nextPkg.months = m;
        nextPkg.days = m === 12 ? 365 : m * 30;
      }
      if (field === 'price' || field === 'months') {
        const p = Math.max(0, Math.round(Number(nextPkg.price) || 0));
        const m = Math.max(1, Math.round(Number(nextPkg.months) || 12));
        nextPkg.badge = `${formatShortK(p)} / ${m === 12 ? '1 năm' : `${m} tháng`}`;
      }
      return {
        ...prev,
        packages: { ...prev.packages, [pkgKey]: nextPkg },
      };
    });
  };

  const applyQuickDiscount = (pct) => {
    setDraft((prev) => {
      const sBase = DEFAULT_MONETIZATION_CONFIG.packages.studentVip.price;
      const tBase = DEFAULT_MONETIZATION_CONFIG.packages.teacherVip.price;
      const factor = Math.max(0, 1 - pct / 100);
      const sPrice = Math.round((sBase * factor) / 1000) * 1000;
      const tPrice = Math.round((tBase * factor) / 1000) * 1000;
      return {
        ...prev,
        packages: {
          studentVip: {
            ...prev.packages.studentVip,
            price: sPrice,
            originalPrice: pct > 0 ? sBase : DEFAULT_MONETIZATION_CONFIG.packages.studentVip.originalPrice,
            badge: pct > 0 ? `Giảm ${pct}% · ${formatShortK(sPrice)}` : `${formatShortK(sPrice)} / 1 năm`,
          },
          teacherVip: {
            ...prev.packages.teacherVip,
            price: tPrice,
            originalPrice: pct > 0 ? tBase : DEFAULT_MONETIZATION_CONFIG.packages.teacherVip.originalPrice,
            badge: pct > 0 ? `Giảm ${pct}% · ${formatShortK(tPrice)}` : `${formatShortK(tPrice)} / 1 năm`,
          },
        },
      };
    });
    say(pct > 0 ? `Đã áp mức giảm ${pct}% vào bản nháp (nhớ bấm Lưu lên Cloud).` : 'Đã đưa giá gói về mức chuẩn mặc định.');
  };

  const setGate = (gateKey, requiresVip) => {
    setDraft((prev) => ({
      ...prev,
      featureGates: { ...prev.featureGates, [gateKey]: Boolean(requiresVip) },
    }));
  };

  const setAllGates = (requiresVip) => {
    setDraft((prev) => {
      const next = {};
      FEATURE_GATE_CATALOG.forEach((f) => {
        next[f.key] = requiresVip === 'default' ? f.defaultRequiresVip : Boolean(requiresVip);
      });
      return { ...prev, featureGates: next };
    });
  };

  const setLimit = (limitKey, value) => {
    setDraft((prev) => ({
      ...prev,
      limits: { ...prev.limits, [limitKey]: Math.max(0, Math.round(Number(value) || 0)) },
    }));
  };

  const setTariff = (tariffKey, value) => {
    setDraft((prev) => ({
      ...prev,
      creditTariff: { ...prev.creditTariff, [tariffKey]: Math.max(0, Math.round(Number(value) || 0)) },
    }));
  };

  const setBankField = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      bank: { ...prev.bank, [field]: value },
    }));
  };

  const updateCreditPkg = (idx, field, value) => {
    setDraft((prev) => {
      const list = prev.creditPackages.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, [field]: value };
        if (field === 'amount') {
          const amt = Math.max(1000, Math.round(Number(value) || 10000));
          next.amount = amt;
          next.credits = amt;
          next.label = `${amt.toLocaleString('vi-VN')} đ`;
        }
        if (field === 'credits' || field === 'bonus' || field === 'amount') {
          next.total = (Number(next.credits) || 0) + (Number(next.bonus) || 0);
        }
        return next;
      });
      return { ...prev, creditPackages: list };
    });
  };

  const addCreditPkg = () => {
    setDraft((prev) => {
      if (prev.creditPackages.length >= 10) return prev;
      return {
        ...prev,
        creditPackages: [
          ...prev.creditPackages,
          {
            amount: 150000,
            credits: 150000,
            bonus: 15000,
            total: 165000,
            name: `GÓI ${prev.creditPackages.length + 1}`,
            label: '150.000 đ',
            badge: '+10% Thưởng',
            popular: false,
            coins: 3,
          },
        ],
      };
    });
  };

  const removeCreditPkg = (idx) => {
    setDraft((prev) => {
      if (prev.creditPackages.length <= 1) return prev;
      return {
        ...prev,
        creditPackages: prev.creditPackages.filter((_, i) => i !== idx),
      };
    });
  };

  /* ================= SAVE / RESET CLOUD CONFIG ================= */
  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized = normalizeMonetizationConfig(draft);
      await updateSettings({ monetization: normalized });
      setDraft(normalized);
      logAdminAction({
        actor: user,
        action: 'update_settings',
        target: 'siteConfig/global.monetization',
        targetLabel: 'Giá VIP, Credit & Quyền tính năng',
        summary: `Cập nhật bảng giá (HS VIP ${formatVnd(normalized.packages.studentVip.price)}, GV PRO ${formatVnd(normalized.packages.teacherVip.price)}), FreePass=${normalized.globalFreePass ? 'BẬT' : 'TẮT'}, FreeCredit=${normalized.freeCreditMode ? 'BẬT' : 'TẮT'}`,
      });
      say('Đã lưu cấu hình lên Cloud và áp dụng tức thì cho toàn hệ thống!');
    } catch (e) {
      say('Không lưu được lên Cloud: ' + friendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setConfirm({
      title: 'Khôi phục toàn bộ Giá VIP, Credit & Quyền về mặc định?',
      body: 'Giá gói (299k HS / 999k GV), toàn bộ công tắc VIP, 12 hạn mức số lượt Free, 15 biểu giá Credit và thông tin ngân hàng sẽ quay về giá trị chuẩn ban đầu.',
      okLabel: 'Khôi phục mặc định',
      danger: true,
      onOk: async () => {
        setSaving(true);
        try {
          const def = normalizeMonetizationConfig(DEFAULT_MONETIZATION_CONFIG);
          await updateSettings({ monetization: def });
          setDraft(def);
          logAdminAction({
            actor: user,
            action: 'update_settings',
            target: 'siteConfig/global.monetization',
            targetLabel: 'Khôi phục mặc định cấu hình tiền & VIP',
            summary: 'Đặt lại toàn bộ bảng giá, quyền VIP và biểu giá Credit về mặc định',
          });
          say('Đã khôi phục toàn bộ cấu hình về mặc định chuẩn!');
        } catch (e) {
          say('Lỗi khôi phục: ' + friendlyError(e));
        } finally {
          setSaving(false);
        }
      },
    });
  };

  /* ================= TAB 4: QUICK WALLET & VIP USER OPS ================= */
  const [usersList, setUsersList] = useState([]);
  const [walletMap, setWalletMap] = useState({});
  const [proMap, setProMap] = useState({});
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [creditDelta, setCreditDelta] = useState(1000);
  const [creditReason, setCreditReason] = useState('Admin thưởng / hỗ trợ trực tiếp');
  const [vipGrantType, setVipGrantType] = useState('teacher_pro'); // 'teacher_pro' | 'student_vip'
  const [vipGrantDays, setVipGrantDays] = useState(365);
  const [vipGrantBonus, setVipGrantBonus] = useState(0);
  const [vipGrantNote, setVipGrantNote] = useState('Admin kích hoạt trực tiếp');
  const [opBusy, setOpBusy] = useState(false);

  const loadWalletUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const [merged, walletsRes, prosRes] = await Promise.all([
        adminFetchMergedUsers({ limit: 400 }).catch(() => []),
        supabase.from('user_credits').select('user_id, balance, total_earned, total_spent'),
        supabase.from('pro_users').select('user_id, key_code, expiry, duration_days, note'),
      ]);
      setUsersList(merged || []);
      const wMap = {};
      (walletsRes.data || []).forEach((w) => { if (w?.user_id) wMap[w.user_id] = w; });
      setWalletMap(wMap);
      const pMap = {};
      (prosRes.data || []).forEach((p) => { if (p?.user_id) pMap[p.user_id] = p; });
      setProMap(pMap);
    } catch (e) {
      say('Không tải được danh sách người dùng: ' + friendlyError(e));
    } finally {
      setUsersLoading(false);
    }
  }, [say]);

  useEffect(() => {
    if (subTab === 'wallet' && usersList.length === 0) {
      loadWalletUsers();
    }
  }, [subTab, usersList.length, loadWalletUsers]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = usersList;
    if (!q) return list.slice(0, 30);
    return list
      .filter((u) => [u.id, u.email, u.display_name, u.role].some((v) => String(v || '').toLowerCase().includes(q)))
      .slice(0, 40);
  }, [usersList, userSearch]);

  const selectedUser = useMemo(
    () => usersList.find((u) => u.id === selectedUserId) || null,
    [usersList, selectedUserId]
  );

  const handleAdjustCredit = async (sign) => {
    if (!selectedUser) return say('Hãy chọn một tài khoản trước.');
    const absVal = Math.max(1, Math.round(Math.abs(Number(creditDelta) || 0)));
    const delta = sign * absVal;
    setOpBusy(true);
    try {
      const res = await adminAdjustCredits(selectedUser.id, delta, creditReason.trim() || 'Admin điều chỉnh Credit');
      if (!res?.ok) throw new Error(res?.error || 'Không thể điều chỉnh Credit');
      setWalletMap((prev) => ({
        ...prev,
        [selectedUser.id]: {
          ...(prev[selectedUser.id] || {}),
          user_id: selectedUser.id,
          balance: res.balance,
        },
      }));
      logAdminAction({
        actor: user,
        action: delta >= 0 ? 'grant_credit' : 'deduct_credit',
        target: selectedUser.id,
        targetLabel: selectedUser.email || selectedUser.display_name || selectedUser.id,
        summary: `${delta >= 0 ? 'Cộng' : 'Trừ'} ${formatCredits(absVal)} Credit (${creditReason.trim() || 'Admin'}) → Số dư mới: ${formatCredits(res.balance)}`,
      });
      say(`Đã ${delta >= 0 ? 'cộng' : 'trừ'} ${formatCredits(absVal)} Credit · Số dư mới: ${formatCredits(res.balance)} Credit.`);
    } catch (e) {
      say('Lỗi điều chỉnh Credit: ' + friendlyError(e));
    } finally {
      setOpBusy(false);
    }
  };

  const handleGrantVipOrPro = async () => {
    if (!selectedUser) return say('Hãy chọn một tài khoản trước.');
    const days = Math.max(1, Math.min(3650, Math.round(Number(vipGrantDays) || 365)));
    const bonus = Math.max(0, Math.round(Number(vipGrantBonus) || 0));
    setOpBusy(true);
    try {
      if (vipGrantType === 'teacher_pro') {
        const res = await adminGrantProDirect({
          userId: selectedUser.id,
          durationDays: days,
          note: vipGrantNote.trim() || 'Cấp Giáo viên PRO bởi Admin',
        });
        if (res?.ok === false) throw new Error(res?.error || 'Cấp Giáo viên PRO thất bại');
      } else {
        const res = await adminGrantVipDirect({
          userId: selectedUser.id,
          durationDays: days,
          note: vipGrantNote.trim() || 'Cấp Học sinh VIP bởi Admin',
          allowDowngradeFromTeacherPro: true,
        });
        if (res?.ok === false) throw new Error(res?.error || 'Cấp Học sinh VIP thất bại');
      }
      if (bonus > 0) {
        await adminAdjustCredits(selectedUser.id, bonus, `Thưởng kèm kích hoạt ${vipGrantType === 'teacher_pro' ? 'GV PRO' : 'HS VIP'}`);
      }
      logAdminAction({
        actor: user,
        action: vipGrantType === 'teacher_pro' ? 'grant_pro' : 'grant_vip',
        target: selectedUser.id,
        targetLabel: selectedUser.email || selectedUser.display_name || selectedUser.id,
        summary: `Cấp ${vipGrantType === 'teacher_pro' ? 'Giáo viên PRO' : 'Học sinh VIP'} ${days} ngày${bonus > 0 ? ` + ${formatCredits(bonus)} Credit` : ''}`,
      });
      await loadWalletUsers();
      say(`Đã kích hoạt ${vipGrantType === 'teacher_pro' ? 'Giáo viên PRO' : 'Học sinh VIP'} (${days} ngày)${bonus > 0 ? ` và cộng ${formatCredits(bonus)} Credit` : ''}!`);
    } catch (e) {
      say('Lỗi cấp gói VIP/PRO: ' + friendlyError(e));
    } finally {
      setOpBusy(false);
    }
  };

  const handleRevokeVip = async () => {
    if (!selectedUser) return;
    setConfirm({
      title: `Hạ gói VIP/PRO của ${selectedUser.email || selectedUser.display_name}?`,
      body: 'Tài khoản này sẽ chuyển về gói Free ngay lập tức trên cả Supabase và Firestore.',
      okLabel: 'Thu hồi về Free',
      danger: true,
      onOk: async () => {
        setOpBusy(true);
        try {
          await Promise.allSettled([
            adminRevokeProUser(selectedUser.id),
            adminRevokeVipDirect(selectedUser.id),
          ]);
          logAdminAction({
            actor: user,
            action: 'revoke_pro',
            target: selectedUser.id,
            targetLabel: selectedUser.email || selectedUser.display_name || selectedUser.id,
            summary: 'Thu hồi gói VIP/PRO về Free từ Trung tâm Tiền nong & VIP',
          });
          await loadWalletUsers();
          say('Đã thu hồi gói VIP/PRO về Free.');
        } catch (e) {
          say('Lỗi thu hồi: ' + friendlyError(e));
        } finally {
          setOpBusy(false);
        }
      },
    });
  };

  /* ================= DIFF SUMMARY FOR TAB 5 ================= */
  const diffItems = useMemo(() => {
    const diffs = [];
    const def = DEFAULT_MONETIZATION_CONFIG;
    if (draft.globalFreePass !== def.globalFreePass) {
      diffs.push(`Chế độ Mở Free toàn web: ${draft.globalFreePass ? 'ĐANG BẬT' : 'Tắt'}`);
    }
    if (draft.freeCreditMode !== def.freeCreditMode) {
      diffs.push(`Chế độ 0 Credit toàn bộ AI: ${draft.freeCreditMode ? 'ĐANG BẬT' : 'Tắt'}`);
    }
    if (draft.packages.studentVip.price !== def.packages.studentVip.price) {
      diffs.push(`Giá Học sinh VIP: ${formatVnd(def.packages.studentVip.price)} → ${formatVnd(draft.packages.studentVip.price)}`);
    }
    if (draft.packages.teacherVip.price !== def.packages.teacherVip.price) {
      diffs.push(`Giá Giáo viên PRO: ${formatVnd(def.packages.teacherVip.price)} → ${formatVnd(draft.packages.teacherVip.price)}`);
    }
    FEATURE_GATE_CATALOG.forEach((f) => {
      if (draft.featureGates[f.key] !== f.defaultRequiresVip) {
        diffs.push(`Quyền "${f.label}": ${draft.featureGates[f.key] ? 'Cần VIP' : 'Mở Miễn phí'}`);
      }
    });
    LIMIT_FIELDS_META.forEach((l) => {
      if (draft.limits[l.key] !== def.limits[l.key]) {
        diffs.push(`${l.label}: ${def.limits[l.key]} → ${draft.limits[l.key]} ${l.unit}`);
      }
    });
    CREDIT_TARIFF_META.forEach((c) => {
      if (draft.creditTariff[c.key] !== def.creditTariff[c.key]) {
        diffs.push(`Credit "${c.label}": ${def.creditTariff[c.key]} → ${draft.creditTariff[c.key]}`);
      }
    });
    if (draft.bank.accountNo !== def.bank.accountNo || draft.bank.bankId !== def.bank.bankId) {
      diffs.push(`Ngân hàng VietQR: ${draft.bank.bankName} · ${draft.bank.accountNo} (${draft.bank.accountName})`);
    }
    return diffs;
  }, [draft]);

  const previewQrUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(draft.packages.teacherVip.price || 999000),
      addInfo: 'ELECAI PRO DEMO2026',
      accountName: draft.bank.accountName || 'NGUYEN THE DUY',
    });
    return `https://img.vietqr.io/image/${draft.bank.bankId}-${draft.bank.accountNo}-${draft.bank.template || 'compact2'}.png?${params.toString()}`;
  }, [draft.bank, draft.packages.teacherVip.price]);

  const teacherGates = FEATURE_GATE_CATALOG.filter((f) => f.role === 'teacher');
  const studentGates = FEATURE_GATE_CATALOG.filter((f) => f.role === 'student');
  const gatedCount = FEATURE_GATE_CATALOG.filter((f) => draft.featureGates[f.key]).length;
  const freeCount = FEATURE_GATE_CATALOG.length - gatedCount;

  const handleExportJson = () => {
    downloadFile(
      `elec-ai-monetization-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(draft, null, 2)
    );
    say('Đã tải tệp sao lưu cấu hình JSON.');
  };

  const handleImportJson = async (file) => {
    if (importRef.current) importRef.current.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      setDraft(normalizeMonetizationConfig(parsed));
      say('Đã nạp cấu hình từ tệp JSON vào bản nháp — bấm "Lưu lên Cloud" để áp dụng!');
    } catch {
      say('Tệp JSON không hợp lệ.');
    }
  };

  return (
    <AdminShell
      active="monetization"
      onChange={(k) => (onNavigate ? onNavigate(k) : (window.location.hash = k === 'dashboard' ? 'admin' : `admin/${k}`))}
    >
      <Topbar
        title="Tiền nong, Giá VIP & Quyền Tính Năng"
        subtitle="Chỉnh giá gói VIP/PRO, bật/tắt yêu cầu VIP từng tính năng, số lượt dùng thử Free, biểu giá Credit AI, VietQR và thao tác ví người dùng"
        right={(
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {dirty && (
              <button type="button" className="vt-btn" onClick={() => setDraft(initial)} disabled={saving}>
                Hoàn tác
              </button>
            )}
            <button
              type="button"
              className="vt-btn primary"
              onClick={handleSave}
              disabled={saving || !dirty}
              title={dirty ? 'Lưu cấu hình lên Firestore để áp dụng ngay cho toàn web' : 'Không có thay đổi mới'}
            >
              <IconSave size={14} /> {saving ? 'Đang lưu…' : dirty ? 'Lưu lên Cloud (Áp dụng ngay)' : 'Đã đồng bộ Cloud'}
            </button>
          </div>
        )}
      />

      {/* Dải KPI tóm tắt trạng thái trực tiếp */}
      <div className="ad-kpi-strip" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', marginBottom: 16 }}>
        <div className="vt-card ad-mini-kpi">
          <span>Học sinh VIP</span>
          <b style={{ color: '#7c3aed' }}>{formatVnd(draft.packages.studentVip.price)}</b>
          <small>{draft.packages.studentVip.days} ngày · +{formatCredits(draft.packages.studentVip.bonusCredits)} Credit</small>
        </div>
        <div className="vt-card ad-mini-kpi">
          <span>Giáo viên PRO</span>
          <b style={{ color: '#d97706' }}>{formatVnd(draft.packages.teacherVip.price)}</b>
          <small>{draft.packages.teacherVip.days} ngày · +{formatCredits(draft.packages.teacherVip.bonusCredits)} Credit</small>
        </div>
        <div className="vt-card ad-mini-kpi">
          <span>Phân quyền Tính năng</span>
          <b style={{ color: draft.globalFreePass ? '#16a34a' : '#2563eb' }}>
            {draft.globalFreePass ? 'MỞ FREE TOÀN WEB' : `${gatedCount} VIP · ${freeCount} Free`}
          </b>
          <small>{draft.freeCreditMode ? 'Đang bật 0 Credit toàn AI' : `Chat nhanh: ${draft.creditTariff.CHAT_FAST} Credit`}</small>
        </div>
        <div className="vt-card ad-mini-kpi">
          <span>Hạn mức GV Free</span>
          <b>{draft.limits.maxWordImports} Word · {draft.limits.maxOmrTrialSheets} OMR</b>
          <small>{draft.limits.maxClasses} lớp · {draft.limits.maxAiExamTrials} AI đề · {draft.limits.studentFreeMaxHearts} tim HS</small>
        </div>
      </div>

      {/* Cảnh báo thay đổi chưa lưu */}
      {dirty && (
        <div
          className="vt-card"
          style={{
            padding: '10px 16px',
            marginBottom: 14,
            border: '1.5px solid #2563eb',
            background: 'color-mix(in srgb, #2563eb 7%, var(--vt-card-bg, #fff))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: '.88rem' }}>
            Bạn có thay đổi chưa lưu lên Cloud. Bấm Lưu để áp dụng ngay cho mọi tài khoản đang truy cập.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="vt-btn sm" onClick={() => setDraft(initial)} disabled={saving}>Hủy nháp</button>
            <button type="button" className="vt-btn sm primary" onClick={handleSave} disabled={saving}>
              <IconSave size={13} /> Lưu ngay
            </button>
          </div>
        </div>
      )}

      {/* Thanh điều hướng 5 tab con */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {SUB_TABS.map((t) => {
          const TabIcon = t.Icon;
          const active = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              className={`vt-btn ${active ? 'primary' : ''}`}
              onClick={() => setSubTab(t.key)}
            >
              <TabIcon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: GÓI VIP & GIÁ TIỀN ================= */}
      {subTab === 'pricing' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconCrown size={16} className="vt-title-ico" />
                Khuyến mãi nhanh toàn bộ gói VIP / PRO
              </h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="vt-btn sm" onClick={() => applyQuickDiscount(0)}>Giá gốc chuẩn</button>
                <button type="button" className="vt-btn sm" onClick={() => applyQuickDiscount(20)}>Giảm 20%</button>
                <button type="button" className="vt-btn sm" onClick={() => applyQuickDiscount(30)}>Giảm 30%</button>
                <button type="button" className="vt-btn sm" onClick={() => applyQuickDiscount(50)}>Flash Sale -50%</button>
              </div>
            </header>
            <p className="vt-muted" style={{ margin: 0, fontSize: '.85rem' }}>
              Thay đổi tại đây sẽ cập nhật đồng bộ trên <b>Bảng giá thanh toán VietQR</b>, <b>Màn hình khóa tính năng VIP</b> và <b>Báo cáo doanh thu MRR/ARR</b> ngay sau khi bạn bấm Lưu lên Cloud.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
            {[
              { key: 'studentVip', title: 'Gói Học Sinh VIP (hs-12m)', accent: '#7c3aed', roleText: 'Học sinh' },
              { key: 'teacherVip', title: 'Gói Giáo Viên PRO / VIP (gv-12m)', accent: '#d97706', roleText: 'Giáo viên' },
            ].map(({ key, title, accent, roleText }) => {
              const p = draft.packages[key];
              const savePct = p.originalPrice > p.price && p.originalPrice > 0
                ? Math.round((1 - p.price / p.originalPrice) * 100)
                : 0;
              const perMonth = p.months > 0 ? Math.round(p.price / p.months) : p.price;
              return (
                <div key={key} className="vt-card" style={{ borderTop: `3px solid ${accent}` }}>
                  <header className="vt-card-head">
                    <h3 className="vt-card-title">{title}</h3>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '.82rem', fontWeight: 700, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={p.enabled !== false}
                        onChange={(e) => setPkg(key, 'enabled', e.target.checked)}
                      />
                      {p.enabled !== false ? 'Đang mở bán' : 'Đang ẩn'}
                    </label>
                  </header>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <FieldNum label="Giá bán thực tế (VNĐ)" value={p.price} step={10000} onChange={(v) => setPkg(key, 'price', v)} />
                    <FieldNum label="Giá gốc gạch ngang (VNĐ)" value={p.originalPrice} step={10000} onChange={(v) => setPkg(key, 'originalPrice', v)} />
                    <FieldNum label="Số tháng sử dụng" value={p.months} min={1} max={60} onChange={(v) => setPkg(key, 'months', v)} />
                    <FieldNum label="Số ngày kích hoạt" value={p.days} min={1} max={3650} onChange={(v) => setPkg(key, 'days', v)} />
                    <FieldNum label="Credit AI tặng kèm" value={p.bonusCredits} step={100} onChange={(v) => setPkg(key, 'bonusCredits', v)} />
                    <FieldText label="Nhãn Badge hiển thị" value={p.badge} onChange={(v) => setPkg(key, 'badge', v)} />
                  </div>

                  <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                    <FieldText label="Tên gói đầy đủ" value={p.label} onChange={(v) => setPkg(key, 'label', v)} />
                  </div>

                  {/* Xem trước trực tiếp */}
                  <div
                    style={{
                      marginTop: 14,
                      padding: '12px 14px',
                      borderRadius: 12,
                      background: 'var(--vt-tint)',
                      border: `1px solid color-mix(in srgb, ${accent} 30%, transparent)`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '.9rem' }}>{p.label}</strong>
                      <span style={{ fontSize: '.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: accent, color: '#fff' }}>
                        {p.badge}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
                      <span style={{ fontSize: '1.35rem', fontWeight: 900, color: accent }}>{formatVnd(p.price)}</span>
                      {p.originalPrice > p.price && (
                        <span style={{ textDecoration: 'line-through', opacity: 0.55, fontSize: '.86rem' }}>
                          {formatVnd(p.originalPrice)}
                        </span>
                      )}
                      {savePct > 0 && (
                        <span style={{ fontSize: '.76rem', fontWeight: 800, color: '#16a34a' }}>Tiết kiệm {savePct}%</span>
                      )}
                    </div>
                    <div className="vt-muted" style={{ fontSize: '.78rem', marginTop: 4 }}>
                      {roleText} · ≈ {formatVnd(perMonth)}/tháng · {p.days} ngày · Tặng +{formatCredits(p.bonusCredits)} Credit AI
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: BẬT/TẮT VIP & SỐ LƯỢT FREE ================= */}
      {subTab === 'gates' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {/* 2 công tắc tổng */}
          <div className="vt-card" style={{ border: '1.5px solid color-mix(in srgb, #2563eb 28%, transparent)' }}>
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconShield size={16} className="vt-title-ico" />
                Công tắc quyền lực toàn hệ thống
              </h3>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10 }}>
              <SwitchBox
                label="Mở Miễn phí toàn bộ tính năng VIP toàn web (Free Pass)"
                desc="Khi BẬT: mọi Học sinh & Giáo viên đều được dùng tất cả chức năng VIP không bị khóa (phù hợp mở sự kiện / tuần lễ thi thử)."
                checked={draft.globalFreePass}
                onChange={(v) => setDraft((p) => ({ ...p, globalFreePass: v }))}
                activeColor="#16a34a"
              />
              <SwitchBox
                label="Chế độ 0 Credit AI (Không trừ Credit khi dùng AI)"
                desc="Khi BẬT: toàn bộ thao tác Chat AI, Tạo đề AI, Quét PDF/Ảnh đều không trừ Credit của người dùng."
                checked={draft.freeCreditMode}
                onChange={(v) => setDraft((p) => ({ ...p, freeCreditMode: v }))}
                activeColor="#0ea5e9"
              />
            </div>
          </div>

          {/* Bật/Tắt từng chức năng cần VIP hay không */}
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconLock size={16} className="vt-title-ico" />
                Chọn chức năng nào CẦN VIP hay MỞ MIỄN PHÍ (18 tính năng)
              </h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="vt-btn sm" onClick={() => setAllGates(false)}>Mở Free tất cả</button>
                <button type="button" className="vt-btn sm" onClick={() => setAllGates(true)}>Khóa VIP tất cả</button>
                <button type="button" className="vt-btn sm primary" onClick={() => setAllGates('default')}>Chuẩn mặc định</button>
              </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: '.9rem', color: '#d97706' }}>
                  Phân hệ Giáo viên ({teacherGates.length} chức năng)
                </h4>
                <div style={{ display: 'grid', gap: 8 }}>
                  {teacherGates.map((item) => (
                    <FeatureGateRow
                      key={item.key}
                      item={item}
                      requiresVip={Boolean(draft.featureGates[item.key])}
                      globalFreePass={draft.globalFreePass}
                      limitValue={item.limitKey ? draft.limits[item.limitKey] : null}
                      onToggle={(v) => setGate(item.key, v)}
                      onLimitChange={(v) => item.limitKey && setLimit(item.limitKey, v)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: '.9rem', color: '#7c3aed' }}>
                  Phân hệ Học sinh ({studentGates.length} chức năng)
                </h4>
                <div style={{ display: 'grid', gap: 8 }}>
                  {studentGates.map((item) => (
                    <FeatureGateRow
                      key={item.key}
                      item={item}
                      requiresVip={Boolean(draft.featureGates[item.key])}
                      globalFreePass={draft.globalFreePass}
                      limitValue={item.limitKey ? draft.limits[item.limitKey] : null}
                      onToggle={(v) => setGate(item.key, v)}
                      onLimitChange={(v) => item.limitKey && setLimit(item.limitKey, v)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bảng chỉnh toàn bộ 12 số lượt Free / VIP */}
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconChart size={16} className="vt-title-ico" />
                Chỉnh chi tiết toàn bộ Số lượt dùng thử &amp; Hạn mức (12 chỉ số)
              </h3>
              <button
                type="button"
                className="vt-btn sm"
                onClick={() => setDraft((p) => ({ ...p, limits: { ...DEFAULT_MONETIZATION_CONFIG.limits } }))}
              >
                <IconRefresh size={13} /> Đặt lại số lượt mặc định
              </button>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 10 }}>
              {LIMIT_FIELDS_META.map((field) => (
                <FieldNum
                  key={field.key}
                  label={`${field.label} (${field.unit})`}
                  value={draft.limits[field.key]}
                  min={field.min}
                  max={field.max}
                  onChange={(v) => setLimit(field.key, v)}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: BIỂU GIÁ CREDIT AI & GÓI NẠP ================= */}
      {subTab === 'credits' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconBolt size={16} className="vt-title-ico" />
                Biểu giá trừ Credit AI &amp; Quà tặng (1 VNĐ = 1 Credit)
              </h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="vt-btn sm"
                  onClick={() => {
                    const halved = {};
                    Object.entries(DEFAULT_MONETIZATION_CONFIG.creditTariff).forEach(([k, v]) => {
                      halved[k] = k.includes('BONUS') ? v : Math.round(v / 2);
                    });
                    setDraft((p) => ({ ...p, creditTariff: halved }));
                    say('Đã giảm 50% biểu giá trừ Credit AI trong bản nháp.');
                  }}
                >
                  Giảm 50% phí AI
                </button>
                <button
                  type="button"
                  className="vt-btn sm"
                  onClick={() => setDraft((p) => ({ ...p, creditTariff: { ...DEFAULT_MONETIZATION_CONFIG.creditTariff } }))}
                >
                  Mặc định
                </button>
              </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
              {CREDIT_TARIFF_META.map((item) => (
                <FieldNum
                  key={item.key}
                  label={`${item.label} (${item.unit})`}
                  value={draft.creditTariff[item.key]}
                  min={0}
                  max={1000000}
                  step={50}
                  onChange={(v) => setTariff(item.key, v)}
                />
              ))}
            </div>
          </div>

          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconCrown size={16} className="vt-title-ico" />
                Các gói nạp tiền ELEC Credit ({draft.creditPackages.length} gói)
              </h3>
              <button type="button" className="vt-btn sm primary" onClick={addCreditPkg} disabled={draft.creditPackages.length >= 10}>
                <IconPlus size={13} /> Thêm gói nạp
              </button>
            </header>

            <div style={{ overflowX: 'auto' }}>
              <table className="vt-table" style={{ width: '100%', minWidth: 680 }}>
                <thead>
                  <tr>
                    <th>Tên gói</th>
                    <th>Số tiền (VNĐ)</th>
                    <th>Credit gốc</th>
                    <th>Thưởng (+Bonus)</th>
                    <th>Tổng nhận</th>
                    <th>Nhãn Badge</th>
                    <th>Phổ biến</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {draft.creditPackages.map((pkg, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          className="vt-in"
                          style={{ width: 105 }}
                          value={pkg.name}
                          onChange={(e) => updateCreditPkg(idx, 'name', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="vt-in"
                          style={{ width: 110 }}
                          min={1000}
                          step={5000}
                          value={pkg.amount}
                          onChange={(e) => updateCreditPkg(idx, 'amount', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="vt-in"
                          style={{ width: 110 }}
                          min={0}
                          step={5000}
                          value={pkg.credits}
                          onChange={(e) => updateCreditPkg(idx, 'credits', e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="vt-in"
                          style={{ width: 100 }}
                          min={0}
                          step={1000}
                          value={pkg.bonus}
                          onChange={(e) => updateCreditPkg(idx, 'bonus', e.target.value)}
                        />
                      </td>
                      <td>
                        <strong style={{ color: '#2563eb' }}>{formatCredits((Number(pkg.credits) || 0) + (Number(pkg.bonus) || 0))}</strong>
                      </td>
                      <td>
                        <input
                          className="vt-in"
                          style={{ width: 140 }}
                          value={pkg.badge || ''}
                          placeholder="+10% Thưởng"
                          onChange={(e) => updateCreditPkg(idx, 'badge', e.target.value)}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(pkg.popular)}
                          onChange={(e) => updateCreditPkg(idx, 'popular', e.target.checked)}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="vt-btn sm danger"
                          onClick={() => removeCreditPkg(idx)}
                          disabled={draft.creditPackages.length <= 1}
                          title="Xóa gói"
                        >
                          <IconTrash size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: NGÂN HÀNG VIETQR & VÍ / VIP USER ================= */}
      {subTab === 'wallet' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Thông tin tài khoản ngân hàng VietQR */}
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconKey size={16} className="vt-title-ico" />
                Thông tin Ngân hàng nhận tiền VietQR
              </h3>
            </header>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(220px, 280px)', gap: 18, alignItems: 'start' }}>
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {VIETNAM_BANK_PRESETS.map((b) => (
                    <button
                      key={b.bankId}
                      type="button"
                      className={`vt-btn sm ${draft.bank.bankId === b.bankId ? 'primary' : ''}`}
                      onClick={() => {
                        setBankField('bankId', b.bankId);
                        setBankField('bankName', b.bankName);
                      }}
                    >
                      {b.bankName}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                  <FieldText label="Mã BIN Ngân hàng (VietQR)" value={draft.bank.bankId} onChange={(v) => setBankField('bankId', v)} />
                  <FieldText label="Tên Ngân hàng hiển thị" value={draft.bank.bankName} onChange={(v) => setBankField('bankName', v)} />
                  <FieldText label="Số tài khoản nhận tiền" value={draft.bank.accountNo} onChange={(v) => setBankField('accountNo', v)} />
                  <FieldText label="Tên chủ tài khoản (Không dấu)" value={draft.bank.accountName} onChange={(v) => setBankField('accountName', v.toUpperCase())} />
                  <FieldNum label="Nạp tối thiểu (VNĐ)" value={draft.bank.minCreditTopupVnd} min={1000} step={1000} onChange={(v) => setBankField('minCreditTopupVnd', v)} />
                  <FieldNum label="Nạp tối đa / lần (VNĐ)" value={draft.bank.maxCreditTopupVnd} min={10000} step={100000} onChange={(v) => setBankField('maxCreditTopupVnd', v)} />
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 14, background: 'var(--vt-tint)', textAlign: 'center' }}>
                <div style={{ fontSize: '.78rem', fontWeight: 700, marginBottom: 8 }}>Xem trước mã VietQR</div>
                <img
                  src={previewQrUrl}
                  alt="Xem trước VietQR"
                  style={{ width: '100%', maxWidth: 210, borderRadius: 10, background: '#fff', padding: 6 }}
                />
                <div className="vt-muted" style={{ fontSize: '.74rem', marginTop: 6 }}>
                  {draft.bank.bankName} · {draft.bank.accountNo}
                </div>
              </div>
            </div>
          </div>

          {/* Công cụ Cộng/Trừ Credit & Cấp VIP trực tiếp */}
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconUsers size={16} className="vt-title-ico" />
                Thao tác nhanh Tiền (Credit) &amp; Tài khoản VIP / PRO
              </h3>
              <button type="button" className="vt-btn sm" onClick={loadWalletUsers} disabled={usersLoading}>
                <IconRefresh size={13} /> {usersLoading ? 'Đang tải…' : 'Tải lại danh sách'}
              </button>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) minmax(300px, 1.35fr)', gap: 16 }}>
              {/* Danh sách chọn tài khoản */}
              <div>
                <div style={{ position: 'relative', marginBottom: 8 }}>
                  <IconSearch size={14} style={{ position: 'absolute', left: 10, top: 11, opacity: 0.5 }} />
                  <input
                    className="vt-in"
                    style={{ width: '100%', paddingLeft: 32 }}
                    placeholder="Tìm Email, Tên hoặc UID tài khoản…"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
                <div style={{ maxHeight: 360, overflowY: 'auto', display: 'grid', gap: 6 }}>
                  {filteredUsers.map((u) => {
                    const active = selectedUserId === u.id;
                    const bal = Number(walletMap[u.id]?.balance) || 0;
                    const proRow = proMap[u.id];
                    const hasActive = proRow && isProActive(proRow.expiry);
                    const planTag = hasActive ? (isStudentVipRecord(proRow) ? 'HS VIP' : 'GV PRO') : 'FREE';
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        style={{
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: 12,
                          cursor: 'pointer',
                          border: active ? '2px solid #2563eb' : '1px solid var(--ad-line, rgba(15,23,42,0.1))',
                          background: active ? 'color-mix(in srgb, #2563eb 10%, var(--vt-tint))' : 'var(--vt-tint)',
                          color: 'inherit',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <b style={{ fontSize: '.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {u.display_name || u.email || u.id}
                          </b>
                          <span
                            style={{
                              fontSize: '.7rem',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: 999,
                              background: hasActive ? (planTag === 'GV PRO' ? '#d97706' : '#7c3aed') : 'rgba(148,163,184,0.25)',
                              color: hasActive ? '#fff' : 'inherit',
                            }}
                          >
                            {planTag}
                          </span>
                        </div>
                        <div className="vt-muted" style={{ fontSize: '.75rem', marginTop: 2, display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>
                            {u.email || u.id}
                          </span>
                          <strong style={{ color: '#2563eb' }}>{formatCredits(bal)} Cr</strong>
                        </div>
                      </button>
                    );
                  })}
                  {!usersLoading && filteredUsers.length === 0 && (
                    <p className="vt-muted" style={{ fontSize: '.84rem', padding: 12 }}>Không tìm thấy tài khoản phù hợp.</p>
                  )}
                </div>
              </div>

              {/* Bảng điều khiển tài khoản đang chọn */}
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--vt-tint)', display: 'grid', gap: 14, alignContent: 'start' }}>
                {!selectedUser ? (
                  <p className="vt-muted" style={{ margin: 0, fontSize: '.88rem' }}>
                    Chọn một tài khoản ở danh sách bên trái để cộng/trừ Credit hoặc cấp/gia hạn/thu hồi gói VIP/PRO trực tiếp.
                  </p>
                ) : (
                  <>
                    <div style={{ borderBottom: '1px solid var(--ad-line, rgba(15,23,42,0.1))', paddingBottom: 10 }}>
                      <div style={{ fontWeight: 800, fontSize: '.96rem' }}>{selectedUser.display_name || selectedUser.email}</div>
                      <div className="vt-muted" style={{ fontSize: '.78rem' }}>
                        {selectedUser.email} · UID: <code>{selectedUser.id}</code>
                      </div>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8, fontSize: '.82rem' }}>
                        <span>
                          Số dư ví: <strong style={{ color: '#2563eb' }}>{formatCredits(walletMap[selectedUser.id]?.balance || 0)} Credit</strong>
                        </span>
                        <span>
                          Gói hiện tại:{' '}
                          <strong>
                            {proMap[selectedUser.id] && isProActive(proMap[selectedUser.id].expiry)
                              ? `${isStudentVipRecord(proMap[selectedUser.id]) ? 'Học sinh VIP' : 'Giáo viên PRO'} (còn ${daysLeft(proMap[selectedUser.id].expiry)} ngày)`
                              : 'FREE'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* Khối 1: Cộng / Trừ Credit */}
                    <div style={{ display: 'grid', gap: 8 }}>
                      <strong style={{ fontSize: '.86rem' }}>1. Cộng / Trừ Credit trực tiếp (ghi Sổ cái)</strong>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[500, 1000, 5000, 10000, 50000].map((v) => (
                          <button key={v} type="button" className="vt-btn sm" onClick={() => setCreditDelta(v)}>
                            {formatCredits(v)}
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 8 }}>
                        <input
                          type="number"
                          className="vt-in"
                          min={1}
                          value={creditDelta}
                          onChange={(e) => setCreditDelta(e.target.value)}
                          placeholder="Số Credit"
                        />
                        <input
                          className="vt-in"
                          value={creditReason}
                          onChange={(e) => setCreditReason(e.target.value)}
                          placeholder="Lý do cộng/trừ…"
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="vt-btn sm primary" onClick={() => handleAdjustCredit(1)} disabled={opBusy}>
                          <IconPlus size={13} /> Cộng +{formatCredits(creditDelta)} Credit
                        </button>
                        <button type="button" className="vt-btn sm danger" onClick={() => handleAdjustCredit(-1)} disabled={opBusy}>
                          Trừ -{formatCredits(creditDelta)} Credit
                        </button>
                      </div>
                    </div>

                    {/* Khối 2: Cấp / Gia hạn / Thu hồi VIP */}
                    <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--ad-line, rgba(15,23,42,0.1))', paddingTop: 12 }}>
                      <strong style={{ fontSize: '.86rem' }}>2. Cấp / Gia hạn / Thu hồi Tài khoản VIP &amp; PRO</strong>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                        <select className="vt-in" value={vipGrantType} onChange={(e) => setVipGrantType(e.target.value)}>
                          <option value="teacher_pro">Giáo viên PRO</option>
                          <option value="student_vip">Học sinh VIP</option>
                        </select>
                        <input
                          type="number"
                          className="vt-in"
                          min={1}
                          max={3650}
                          value={vipGrantDays}
                          onChange={(e) => setVipGrantDays(e.target.value)}
                          placeholder="Số ngày"
                        />
                        <input
                          type="number"
                          className="vt-in"
                          min={0}
                          step={100}
                          value={vipGrantBonus}
                          onChange={(e) => setVipGrantBonus(e.target.value)}
                          placeholder="+Credit tặng"
                        />
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[7, 30, 90, 180, 365].map((d) => (
                          <button key={d} type="button" className="vt-btn sm" onClick={() => setVipGrantDays(d)}>
                            {d} ngày
                          </button>
                        ))}
                      </div>
                      <input
                        className="vt-in"
                        value={vipGrantNote}
                        onChange={(e) => setVipGrantNote(e.target.value)}
                        placeholder="Ghi chú cấp gói…"
                      />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="vt-btn sm primary" onClick={handleGrantVipOrPro} disabled={opBusy}>
                          <IconCrown size={13} /> Cấp / Gia hạn ngay
                        </button>
                        <button
                          type="button"
                          className="vt-btn sm"
                          onClick={async () => {
                            await adminResetTeacherTrialQuota(selectedUser.id);
                            say('Đã reset toàn bộ lượt dùng thử của tài khoản này!');
                          }}
                          disabled={opBusy}
                        >
                          <IconRefresh size={13} /> Reset lượt thử
                        </button>
                        <button type="button" className="vt-btn sm danger" onClick={handleRevokeVip} disabled={opBusy}>
                          Hạ về Free
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: TÓM TẮT & SAO LƯU ================= */}
      {subTab === 'summary' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="vt-card">
            <header className="vt-card-head">
              <h3 className="vt-card-title">
                <IconCheck size={16} className="vt-title-ico" />
                Các mục đang tùy chỉnh khác mặc định ({diffItems.length})
              </h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="vt-btn sm" onClick={handleExportJson}>
                  <IconDownload size={13} /> Xuất JSON cấu hình
                </button>
                <button type="button" className="vt-btn sm" onClick={() => importRef.current?.click()}>
                  <IconUpload size={13} /> Nhập JSON cấu hình
                </button>
                <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={(e) => handleImportJson(e.target.files?.[0])} />
                <button type="button" className="vt-btn sm danger" onClick={handleResetDefault} disabled={saving}>
                  <IconWarning size={13} /> Khôi phục mặc định
                </button>
              </div>
            </header>
            {diffItems.length === 0 ? (
              <p className="vt-muted" style={{ margin: 0 }}>
                Toàn bộ bảng giá VIP/PRO, quyền tính năng, hạn mức Free, biểu giá Credit và VietQR đang ở cấu hình mặc định chuẩn.
              </p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.75, fontSize: '.88rem' }}>
                {diffItems.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        body={confirm?.body}
        okLabel={confirm?.okLabel}
        danger={confirm?.danger}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const fn = confirm?.onOk;
          setConfirm(null);
          fn?.();
        }}
      />

      {toast && <div className="vt-toast" role="status">{toast}</div>}
    </AdminShell>
  );
}

/* ============================================================
   SUB-COMPONENTS
   ============================================================ */
function FieldNum({ label, value, onChange, min = 0, max = 100000000, step = 1 }) {
  return (
    <label style={{ display: 'grid', gap: 4, fontSize: '.78rem', fontWeight: 700, color: 'var(--mut)' }}>
      <span>{label}</span>
      <input
        type="number"
        className="vt-in"
        min={min}
        max={max}
        step={step}
        value={value ?? 0}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function FieldText({ label, value, onChange }) {
  return (
    <label style={{ display: 'grid', gap: 4, fontSize: '.78rem', fontWeight: 700, color: 'var(--mut)' }}>
      <span>{label}</span>
      <input
        type="text"
        className="vt-in"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function SwitchBox({ label, desc, checked, onChange, activeColor = '#2563eb' }) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        borderRadius: 12,
        cursor: 'pointer',
        background: checked ? `color-mix(in srgb, ${activeColor} 10%, var(--vt-tint))` : 'var(--vt-tint)',
        border: checked ? `1.5px solid ${activeColor}` : '1.5px solid transparent',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: 'block', fontSize: '.86rem' }}>{label}</b>
        <small className="vt-muted" style={{ fontSize: '.76rem', lineHeight: 1.4 }}>{desc}</small>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 18, height: 18, accentColor: activeColor, flexShrink: 0 }}
      />
    </label>
  );
}

function FeatureGateRow({ item, requiresVip, globalFreePass, limitValue, onToggle, onLimitChange }) {
  const effectiveFree = globalFreePass || !requiresVip;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: '9px 11px',
        borderRadius: 12,
        background: 'var(--vt-tint)',
        border: effectiveFree
          ? '1px solid color-mix(in srgb, #16a34a 35%, transparent)'
          : '1px solid color-mix(in srgb, #d97706 28%, transparent)',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <b style={{ fontSize: '.84rem' }}>{item.label}</b>
          <span
            style={{
              fontSize: '.68rem',
              fontWeight: 800,
              padding: '1px 7px',
              borderRadius: 999,
              background: effectiveFree ? 'rgba(22,163,74,0.14)' : 'rgba(217,119,6,0.16)',
              color: effectiveFree ? '#15803d' : '#b45309',
            }}
          >
            {effectiveFree ? 'Mở Miễn phí' : 'Cần VIP'}
          </span>
        </div>
        <small className="vt-muted" style={{ display: 'block', fontSize: '.74rem', marginTop: 2 }}>{item.desc}</small>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {item.limitKey && !effectiveFree && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} title={item.limitUnit}>
            <input
              type="number"
              className="vt-in"
              min={0}
              max={5000}
              value={limitValue ?? 0}
              onChange={(e) => onLimitChange(e.target.value)}
              style={{ width: 64, padding: '4px 6px', fontSize: '.8rem', textAlign: 'center' }}
            />
            <span className="vt-muted" style={{ fontSize: '.7rem', whiteSpace: 'nowrap' }}>
              {item.limitUnit.split(' ')[0]}
            </span>
          </div>
        )}
        <button
          type="button"
          className={`vt-btn sm ${requiresVip ? '' : 'primary'}`}
          onClick={() => onToggle(!requiresVip)}
          disabled={globalFreePass}
          style={{ minWidth: 82 }}
        >
          {requiresVip ? 'Đang VIP' : 'Đang Free'}
        </button>
      </div>
    </div>
  );
}
