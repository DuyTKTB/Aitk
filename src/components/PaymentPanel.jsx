import { useState, useMemo, useEffect } from 'react';
import '../styles/payment-apple.css';
import { verifyDiscountCode, recordDiscountUsage } from '../lib/discountService.js';
import {
  SUBSCRIPTION_CATALOG,
  getTeacherVipPriceText,
  getStudentVipPriceText,
  formatVnd,
} from '../lib/entitlements.js';
import { BANK_INFO } from '../lib/creditService.js';
import { useSettings } from '../contexts/SettingsContext.jsx';
import { OFFICIAL_YOUTUBE_CHANNEL_URL, OFFICIAL_TEACHER_ZALO_GROUP_URL } from '../lib/youtubeService.js';

/* ============================================================
   SVG ICONS THUẦN — ZERO EMOJIS, ZERO ICON FONTS
   ============================================================ */
function SvgCheck({ size = 16, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function SvgAlert({ size = 16, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function SvgSpinner({ size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
    </svg>
  );
}

function SvgCopy({ size = 13, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function SvgCrown({ size = 16, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
    </svg>
  );
}

/* ============================================================
   CẤU HÌNH NGÂN HÀNG & BẢNG GIÁ ĐỘNG TỪ ADMIN (siteConfig/global)
   ============================================================ */
const ALL_PACKAGES = SUBSCRIPTION_CATALOG;

export default function PaymentPanel({ identCode, userId, onPaymentSuccess, onCheckStatus, onClose, customPackage, lockedRole = null }) {
  // Đọc settings để tự động re-render ngay khi Admin đổi giá hoặc tài khoản VietQR
  useSettings();
  const TEACHER_VIP_PRICE_TEXT = getTeacherVipPriceText();
  const STUDENT_VIP_PRICE_TEXT = getStudentVipPriceText();
  const enforcedRole = lockedRole === 'teacher' || lockedRole === 'student'
    ? lockedRole
    : (customPackage?.lockedRole === 'teacher' || customPackage?.lockedRole === 'student' ? customPackage.lockedRole : null);
  const initialRole = enforcedRole || customPackage?.role || 'student';
  const [panelRole, setPanelRole] = useState(initialRole);
  const [selected, setSelected] = useState(() => {
    const candidateKey = customPackage?.key || customPackage?.id;
    const candidate = candidateKey ? ALL_PACKAGES[candidateKey] : null;
    if (candidate && candidate.role === initialRole) return candidate.id;
    return initialRole === 'teacher' ? 'gv-12m' : 'hs-12m';
  });
  const [step, setStep] = useState(() => (customPackage ? 'qr' : 'select'));
  const [checking, setChecking] = useState(false);
  const [countdown, setCountdown] = useState(300);
  const [copiedField, setCopiedField] = useState(null);

  // Quản lý mã giảm giá / Voucher
  const [couponInput, setCouponInput] = useState(() => customPackage?.initialDiscountCode || '');
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountMsg, setDiscountMsg] = useState(null);
  const [activatingFree, setActivatingFree] = useState(false);

  const rawPkg = customPackage || ALL_PACKAGES[selected] || ALL_PACKAGES['hs-12m'];
  const finalAmount = appliedDiscount ? appliedDiscount.finalPrice : rawPkg.amount;
  const isFree = Boolean(appliedDiscount?.isFree);
  const discountUserId = userId || identCode;

  const pkg = useMemo(() => ({
    ...rawPkg,
    amount: finalAmount,
    originalAmount: rawPkg.amount,
    discountAmount: appliedDiscount?.discountAmount || 0,
    appliedDiscountCode: appliedDiscount?.code || null,
  }), [rawPkg, finalAmount, appliedDiscount]);

  const transferContent = useMemo(() => {
    const cleanId = String(identCode || '').replace(/^ELECAI-?/i, '');
    const prefix = panelRole === 'teacher' ? 'ELECAI PRO' : 'ELECAI VIP';
    return `${prefix} ${cleanId || 'VIP2026'}`;
  }, [identCode, panelRole]);

  const qrUrl = useMemo(() => {
    const params = new URLSearchParams({
      amount: String(finalAmount),
      addInfo: transferContent,
      accountName: BANK_INFO.accountName,
    });
    return `https://img.vietqr.io/image/${BANK_INFO.bankId}-${BANK_INFO.accountNo}-${BANK_INFO.template}.png?${params.toString()}`;
  }, [finalAmount, transferContent]);

  const handleApplyDiscount = async (codeToTry) => {
    const code = String(codeToTry || couponInput).trim();
    if (!code) return;
    setDiscountLoading(true);
    setDiscountMsg(null);
    try {
      const res = await verifyDiscountCode({ code, originalPrice: rawPkg.amount, userId: discountUserId });
      if (res.ok) {
        setAppliedDiscount(res);
        setDiscountMsg({ ok: true, text: res.message });
      } else {
        setAppliedDiscount(null);
        setDiscountMsg({ ok: false, text: res.error });
      }
    } catch (e) {
      setAppliedDiscount(null);
      setDiscountMsg({ ok: false, text: e?.message || 'Lỗi kiểm tra mã giảm giá' });
    } finally {
      setDiscountLoading(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setCouponInput('');
    setDiscountMsg(null);
  };

  useEffect(() => {
    if (customPackage?.initialDiscountCode) {
      handleApplyDiscount(customPackage.initialDiscountCode);
    }
  }, [customPackage?.initialDiscountCode]);

  const handleFreeActivation = async () => {
    if (!appliedDiscount?.code) return;
    setActivatingFree(true);
    try {
      // Re-verify discount server-side right before granting free access
      const verified = await verifyDiscountCode({
        code: appliedDiscount.code,
        originalPrice: rawPkg.amount,
        userId: discountUserId,
      });
      if (!verified?.ok || !verified?.isFree) {
        setAppliedDiscount(null);
        setDiscountMsg({ ok: false, text: verified?.error || 'Mã ưu đãi không còn hợp lệ hoặc không giảm 100%.' });
        return;
      }
      if (verified.keyId) {
        await recordDiscountUsage({ keyId: verified.keyId, userId: discountUserId });
      }
      await onPaymentSuccess?.({
        ...pkg,
        amount: 0,
        discountCode: verified.code,
        isFree: true,
      });
      alert('Chúc mừng! Gói tài khoản đã được kích hoạt thành công với mã ưu đãi.');
      onClose?.();
    } catch (e) {
      alert('Không thể kích hoạt: ' + (e?.message || 'Vui lòng thử lại'));
    } finally {
      setActivatingFree(false);
    }
  };

  /* Đếm ngược 5 phút khi ở bước waiting */
  useEffect(() => {
    if (step !== 'waiting') return undefined;
    setCountdown(300);
    const t = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(t);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [step]);

  /* Tự động kiểm tra mỗi 15 giây khi đang chờ */
  useEffect(() => {
    if (step !== 'waiting') return undefined;
    const t = setInterval(() => {
      checkStatus(true);
    }, 15000);
    return () => clearInterval(t);
  }, [step]);

  const copyToClipboard = async (text, fieldName) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      alert(`Sao chép: ${text}`);
    }
  };

  const checkStatus = async (silent = false) => {
    if (!silent) setChecking(true);
    try {
      if (typeof onCheckStatus === 'function') {
        const result = await onCheckStatus(pkg);
        if (result?.isVip || result?.isPro || result?.ok) {
          alert('Chúc mừng! Tài khoản của bạn đã được nâng cấp thành công.');
          onClose?.();
          return;
        }
      }
      if (!silent) {
        alert('Hệ thống chưa ghi nhận giao dịch.\nVui lòng đợi thêm 15-30 giây và bấm lại.');
      }
    } catch (e) {
      if (!silent) alert('Lỗi kiểm tra: ' + (e?.message || 'Không xác định'));
    } finally {
      if (!silent) setChecking(false);
    }
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const renderDiscountSection = () => (
    <div className="apl-pay-discount-section">
      {!appliedDiscount ? (
        <div className="apl-pay-discount-form">
          <input
            type="text"
            placeholder="Mã giảm giá / Voucher (nếu có)"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            className="apl-pay-discount-input"
          />
          <button
            type="button"
            className="apl-pay-discount-btn"
            onClick={() => handleApplyDiscount()}
            disabled={discountLoading || !couponInput.trim()}
          >
            {discountLoading ? 'Kiểm tra…' : 'Áp dụng'}
          </button>
        </div>
      ) : (
        <div className="apl-pay-discount-applied">
          <span>✓ {appliedDiscount.message}</span>
          <button type="button" className="apl-pay-discount-remove" onClick={handleRemoveDiscount}>
            Gỡ bỏ
          </button>
        </div>
      )}
      {discountMsg && !discountMsg.ok && (
        <small style={{ color: '#ef4444', fontSize: '0.78rem' }}>{discountMsg.text}</small>
      )}
    </div>
  );

  const filteredPackages = Object.entries(ALL_PACKAGES).filter(
    ([, p]) => p.role === panelRole
  );

  return (
    <div className="apl-pay-wrap">
      {/* ============================================================
         BƯỚC 1: CHỌN GÓI (Chuẩn Apple HIG — Progressive Disclosure)
         ============================================================ */}
      {step === 'select' && (
        <>
          <div className="apl-pay-head-select">
            <h3 className="apl-pay-title">
              {panelRole === 'teacher' ? 'Nâng cấp Giáo viên VIP' : 'Nâng cấp Học sinh VIP'}
            </h3>
            <p className="apl-pay-sub">
              {panelRole === 'teacher'
                ? `Mở khóa toàn bộ Lớp học, AI soạn đề, OMR & Giám sát thi (${TEACHER_VIP_PRICE_TEXT}/năm).`
                : `Mở khóa toàn bộ Đề thi PRO/VIP, Gia sư AI & Phân tích chuyên sâu (${STUDENT_VIP_PRICE_TEXT}/năm).`}
            </p>
          </div>

          {/* Toggle Học Sinh / Giáo Viên (ẩn/khóa khi tài khoản đã xác định vai trò) */}
          {!enforcedRole ? (
            <div style={{ display: 'inline-flex', background: 'rgba(0,0,0,0.05)', padding: 3, borderRadius: 980, gap: 4, width: 'fit-content' }}>
              <button
                type="button"
                className={`ns9-seg-btn ${panelRole === 'student' ? 'is-active' : ''}`}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                onClick={() => {
                  setPanelRole('student');
                  setSelected('hs-12m');
                }}
              >
                1. Học Sinh VIP ({STUDENT_VIP_PRICE_TEXT}/năm)
              </button>
              <button
                type="button"
                className={`ns9-seg-btn ${panelRole === 'teacher' ? 'is-active' : ''}`}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
                onClick={() => {
                  setPanelRole('teacher');
                  setSelected('gv-12m');
                }}
              >
                2. Giáo Viên VIP ({TEACHER_VIP_PRICE_TEXT}/năm)
              </button>
            </div>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 980, background: panelRole === 'teacher' ? 'rgba(245,158,11,0.14)' : 'rgba(59,130,246,0.12)', color: panelRole === 'teacher' ? '#b45309' : '#1d4ed8', fontSize: '0.8rem', fontWeight: 700, width: 'fit-content' }}>
              {panelRole === 'teacher'
                ? `Gói dành riêng cho Giáo viên · Chuẩn ${TEACHER_VIP_PRICE_TEXT}/năm`
                : `Gói dành riêng cho Học sinh · Chuẩn ${STUDENT_VIP_PRICE_TEXT}/năm`}
            </div>
          )}

          <div className={`apl-pay-options ${panelRole === 'student' ? 'is-student' : 'is-teacher'} ${filteredPackages.length === 1 ? 'is-single' : ''}`}>
            {filteredPackages.map(([key, p]) => (
              <button
                key={key}
                type="button"
                className={`apl-pay-opt-card ${selected === key ? 'is-active' : ''}`}
                onClick={() => setSelected(key)}
              >
                {p.badge && <span className="apl-pay-badge">{p.badge}</span>}
                <span className="apl-pay-opt-name">{p.label.split('—')[1]?.trim() || p.label}</span>
                <span className="apl-pay-opt-price">{formatVnd(p.amount)}</span>
              </button>
            ))}
          </div>

          <ul className="apl-pay-features">
            {panelRole === 'student' ? (
              <>
                <li><SvgCheck size={14} /> Toàn bộ đề thi FREE, PRO, VIP (THPTQG, ĐGNL, TSA) &amp; 99 tim/ngày</li>
                <li><SvgCheck size={14} /> AI Chẩn đoán lỗ hổng sau thi &amp; Studio Soạn Tài Liệu thông minh</li>
                <li><SvgCheck size={14} /> Gia sư Giọng nói AI trong Bài giảng 3D &amp; Hướng nghiệp AI</li>
                <li><SvgCheck size={14} /> Tặng kèm Credit AI hỏi bài &amp; phân tích nguyên tố không giới hạn</li>
              </>
            ) : (
              <>
                <li><SvgCheck size={14} /> Không giới hạn số lớp học, sĩ số HS, đề thi &amp; Ngân hàng câu hỏi AI</li>
                <li><SvgCheck size={14} /> AI Tạo Đề theo ma trận chuẩn Bộ GD&amp;ĐT &amp; tách đề từ Word/PDF/Ảnh</li>
                <li><SvgCheck size={14} /> Chấm phiếu OMR A4 không giới hạn số tờ &amp; đồng bộ Excel tức thời</li>
                <li><SvgCheck size={14} /> Giám sát thi LIVE, Camera/Audio AI, Chế độ Siêu chặt &amp; Trợ lý AI Copilot</li>
              </>
            )}
          </ul>

          {/* Ô nhập mã giảm giá / Voucher */}
          {renderDiscountSection()}

          <button
            type="button"
            className="apl-pay-btn-primary"
            onClick={() => setStep('qr')}
          >
            <SvgCrown size={16} />
            {appliedDiscount ? (
              <>
                Mở khoá — <s style={{ opacity: 0.6, marginRight: 6 }}>{rawPkg.amount.toLocaleString('vi-VN')}đ</s>
                <b>{finalAmount.toLocaleString('vi-VN')}đ</b>
              </>
            ) : (
              <>Mở khoá — {pkg.amount.toLocaleString('vi-VN')}đ</>
            )}
          </button>
        </>
      )}

      {/* ============================================================
         BƯỚC 2: THANH TOÁN QR (Chuẩn Apple Pay Sheet)
         ============================================================ */}
      {step === 'qr' && (
        <>
          <div className="apl-pay-qr-header">
            {!customPackage && (
              <button
                type="button"
                className="apl-pay-back-btn"
                onClick={() => setStep('select')}
              >
                ← Chọn gói khác
              </button>
            )}
            <span className="apl-pay-qr-title">
              {pkg.label}
            </span>
          </div>

          {/* Nếu được miễn phí 100% qua mã ưu đãi */}
          {isFree ? (
            <>
              {renderDiscountSection()}
              <div className="apl-pay-qr-card" style={{ padding: '28px 16px', textAlign: 'center' }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: 'rgba(37, 99, 235, 0.12)',
                  color: '#2563eb',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}>
                  <SvgCrown size={32} />
                </div>
                <h4 style={{ margin: '0 0 6px', fontSize: '1.1rem' }}>Mã đặc quyền miễn phí 100%</h4>
                <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: 'var(--mut)' }}>
                  {appliedDiscount?.message || 'Bạn được kích hoạt miễn phí gói này.'}
                </p>
                <button
                  type="button"
                  className="apl-pay-btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleFreeActivation}
                  disabled={activatingFree}
                >
                  {activatingFree ? <SvgSpinner size={16} /> : <SvgCheck size={16} />}
                  {activatingFree ? 'Đang kích hoạt...' : 'Kích hoạt ngay không cần chuyển khoản'}
                </button>
              </div>
            </>
          ) : (
            <div className="apl-pay-qr-split">
              {/* CỘT TRÁI: MÃ VIETQR NỔI BẬT */}
              <div className="apl-pay-qr-card">
                <span className="apl-pay-qr-kicker">QUÉT MÃ VIETQR · TỰ ĐỘNG 24/7</span>
                <div className="apl-pay-qr-frame">
                  <img src={qrUrl} alt={`QR ${pkg.label}`} width={232} height={232} />
                </div>
                <p className="apl-pay-qr-price">
                  Số tiền cần chuyển:{' '}
                  {appliedDiscount ? (
                    <>
                      <s style={{ opacity: 0.55, fontSize: '0.88em', marginRight: 6 }}>{rawPkg.amount.toLocaleString('vi-VN')}đ</s>
                      <b>{finalAmount.toLocaleString('vi-VN')}đ</b>
                    </>
                  ) : (
                    <b>{pkg.amount.toLocaleString('vi-VN')}đ</b>
                  )}
                </p>
                {appliedDiscount && (
                  <span className="apl-pay-qr-saved">
                    Tiết kiệm {appliedDiscount.discountAmount?.toLocaleString('vi-VN')}đ ({appliedDiscount.code})
                  </span>
                )}
                <span className="apl-pay-qr-hint">Mở app Ngân hàng hoặc MoMo để quét mã</span>
              </div>

              {/* CỘT PHẢI: VOUCHER + THÔNG TIN CHUYỂN KHOẢN + NÚT XÁC NHẬN */}
              <div className="apl-pay-qr-info-col">
                {renderDiscountSection()}

                <div className="apl-pay-inset-group">
                  <div className="apl-pay-row">
                    <span className="apl-pay-label">Ngân hàng</span>
                    <span className="apl-pay-val">{BANK_INFO.bankName}</span>
                  </div>

                  <div className="apl-pay-row">
                    <span className="apl-pay-label">Số tài khoản</span>
                    <div className="apl-pay-val-wrap">
                      <span className="apl-pay-val">{BANK_INFO.accountNo}</span>
                      <button
                        type="button"
                        className="apl-pay-copy-btn"
                        onClick={() => copyToClipboard(BANK_INFO.accountNo, 'stk')}
                      >
                        <SvgCopy size={11} />
                        {copiedField === 'stk' ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  <div className="apl-pay-row">
                    <span className="apl-pay-label">Chủ tài khoản</span>
                    <span className="apl-pay-val">{BANK_INFO.accountName}</span>
                  </div>

                  <div className="apl-pay-row">
                    <span className="apl-pay-label">Nội dung chuyển khoản</span>
                    <div className="apl-pay-val-wrap">
                      <span className="apl-pay-val apl-pay-code">
                        {transferContent}
                      </span>
                      <button
                        type="button"
                        className="apl-pay-copy-btn"
                        onClick={() => copyToClipboard(transferContent, 'content')}
                      >
                        <SvgCopy size={11} />
                        {copiedField === 'content' ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  <div className="apl-pay-row">
                    <span className="apl-pay-label">Số tiền chính xác</span>
                    <div className="apl-pay-val-wrap">
                      <span className="apl-pay-val apl-pay-amount">
                        {finalAmount.toLocaleString('vi-VN')}đ
                      </span>
                      <button
                        type="button"
                        className="apl-pay-copy-btn"
                        onClick={() => copyToClipboard(String(finalAmount), 'amount')}
                      >
                        <SvgCopy size={11} />
                        {copiedField === 'amount' ? 'Đã chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="apl-pay-alert">
                  <SvgAlert size={16} />
                  <span>
                    Ghi <b>chính xác nội dung chuyển khoản</b> để hệ thống tự động kích hoạt sau 30–60 giây.
                  </span>
                </div>

                <button
                  type="button"
                  className="apl-pay-btn-primary"
                  onClick={() => setStep('waiting')}
                >
                  <SvgCheck size={16} />
                  Tôi đã chuyển khoản
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ============================================================
         BƯỚC 3: CHỜ XÁC THỰC GIAO DỊCH
         ============================================================ */}
      {step === 'waiting' && (
        <div className="apl-pay-waiting-card">
          <SvgSpinner size={36} className="apl-pay-spinner-svg" />
          <h3 className="apl-pay-wait-title">Đang xác nhận giao dịch</h3>
          <p className="apl-pay-wait-sub">
            Hệ thống đang kiểm tra giao dịch tự động.<br />
            Thời gian tự động kiểm tra sau: <b>{formatTime(countdown)}</b>
          </p>

          <div className="apl-pay-steps">
            <div className="apl-pay-step-item is-done">
              <SvgCheck size={14} /> 1. Đã nhận lệnh chuyển khoản
            </div>
            <div className="apl-pay-step-item is-active">
              <SvgSpinner size={14} className="apl-pay-spinner-svg" /> 2. Đang đối soát với ngân hàng
            </div>
            <div className="apl-pay-step-item">
              <SvgCheck size={14} /> 3. Kích hoạt tài khoản VIP & Lộ trình
            </div>
          </div>

          <button
            type="button"
            className="apl-pay-btn-primary"
            onClick={() => checkStatus(false)}
            disabled={checking}
          >
            {checking ? <SvgSpinner size={16} className="apl-pay-spinner-svg" /> : <SvgCheck size={16} />}
            {checking ? 'Đang kiểm tra...' : 'Kiểm tra ngay'}
          </button>

          <button
            type="button"
            className="apl-pay-btn-subtle"
            onClick={() => setStep('qr')}
          >
            ← Quay lại mã QR
          </button>
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          padding: '10px 12px',
          borderRadius: 12,
          border: '1px solid rgba(148, 163, 184, 0.22)',
          background: 'rgba(148, 163, 184, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          fontSize: '0.78rem',
        }}
      >
        <span style={{ color: 'var(--mut)' }}>
          Cần hỗ trợ kích hoạt gói Giáo viên hoặc xem hướng dẫn?
        </span>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontWeight: 700 }}>
          <a
            href={OFFICIAL_TEACHER_ZALO_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#0284c7', textDecoration: 'none' }}
          >
            💬 Nhóm Zalo Giáo viên ↗
          </a>
          <a
            href={OFFICIAL_YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#ef4444', textDecoration: 'none' }}
          >
            📺 Kênh YouTube ↗
          </a>
        </div>
      </div>
    </div>
  );
}
