import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CREDIT_PACKAGES,
  MIN_CREDIT_TOPUP_VND,
  BANK_INFO,
  createPaymentOrder,
  resolveCreditOrderAmount,
  getCredits,
  onOrderPaid,
  checkOrderStatus,
  claimWelcomeBonus,
  checkWelcomeClaimed,
  grantActivationCredits,
} from '../lib/creditService.js';
import { activateProKey } from '../lib/proKeyApi.js';
import { getUserProfile, saveUserProfile } from '../lib/userProfileService.js';
import './CreditTopUp.css';

/* ============================================================
   SVG ICONS & COBALT CREDIT TOKENS (100% SVG thuần — Đồng bộ ELEC Cobalt)
   ============================================================ */

/* 1 Token Credit Cobalt */
function CoinSingleSvg({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="elecTok1" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60a5fa" />
          <stop offset="0.52" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="19" fill="url(#elecTok1)" stroke="#1d4ed8" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="14.5" stroke="#dbeafe" strokeWidth="1.2" strokeOpacity="0.65" />
      <text x="24" y="29.5" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="800" fontFamily="system-ui, sans-serif">C</text>
    </svg>
  );
}

/* 2 Token Credit Xếp Chồng */
function CoinDoubleSvg({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 54 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="elecTok2a" x1="4" y1="6" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#93c5fd" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="elecTok2b" x1="16" y1="10" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="0.5" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1e40af" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="23" r="15.5" fill="url(#elecTok2a)" stroke="#2563eb" strokeWidth="1.4" opacity="0.88" />
      <circle cx="34" cy="25" r="15.5" fill="url(#elecTok2b)" stroke="#1d4ed8" strokeWidth="1.5" />
      <circle cx="34" cy="25" r="11.5" stroke="#dbeafe" strokeWidth="1.1" strokeOpacity="0.7" />
      <text x="34" y="30" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">C</text>
    </svg>
  );
}

/* 3 Token Credit Xếp Chồng (PREMIUM) */
function CoinTripleSvg({ size = 42 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 58 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="elecTok3a" x1="6" y1="8" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#93c5fd" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="elecTok3b" x1="18" y1="6" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="0.52" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <path d="M9 12l1.2 2.4 2.4 1.2-2.4 1.2L9 19.2l-1.2-2.4-2.4-1.2 2.4-1.2z" fill="#38bdf8" />
      <path d="M51 9l.9 1.8 1.8.9-1.8.9-.9 1.8-.9-1.8-1.8-.9 1.8-.9z" fill="#60a5fa" />
      <circle cx="19" cy="26" r="13.5" fill="url(#elecTok3a)" stroke="#2563eb" strokeWidth="1.3" opacity="0.82" />
      <circle cx="30" cy="20" r="13.5" fill="url(#elecTok3a)" stroke="#1d4ed8" strokeWidth="1.3" opacity="0.92" />
      <circle cx="39" cy="27" r="14" fill="url(#elecTok3b)" stroke="#1d4ed8" strokeWidth="1.5" />
      <circle cx="39" cy="27" r="10.5" stroke="#dbeafe" strokeWidth="1.1" strokeOpacity="0.72" />
      <text x="39" y="31.5" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="800" fontFamily="system-ui, sans-serif">C</text>
    </svg>
  );
}

/* Linh vật ELEC AI */
function StudyMascot() {
  return (
    <img
      src="/img/elec/elec-cool.png"
      alt="ELEC AI"
      className="ns9-cr-header-img"
      draggable={false}
    />
  );
}

/* ============================================================
   MAIN COMPONENT — MUA ELEC AI CREDIT
   ============================================================ */
export default function CreditTopUp({ userId, onCreditUpdate, onClose, isOpen: propIsOpen }) {
  const [isOpen, setIsOpen] = useState(Boolean(propIsOpen ?? false));
  const [balance, setBalance] = useState(null);
  const [selectedAmount, setSelectedAmount] = useState(10000); // Mặc định từ 10.000đ trở lên
  const [customAmountInput, setCustomAmountInput] = useState('');
  const [customError, setCustomError] = useState('');
  const [step, setStep] = useState('select'); // 'select' | 'qr'
  const [orderData, setOrderData] = useState(null);
  const [creating, setCreating] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [checking, setChecking] = useState(false);
  const [countdown, setCountdown] = useState(1800); // 30 phút

  // Thông tin xuất hóa đơn
  const [buyerName, setBuyerName] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [invoiceError, setInvoiceError] = useState('');

  // Mã kích hoạt / Voucher
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [activationCode, setActivationCode] = useState('');
  const [activatingCode, setActivatingCode] = useState(false);
  const [activationMsg, setActivationMsg] = useState(null);

  const unsubOrderRef = useRef(null);

  // Lắng nghe sự kiện mở / đóng modal toàn cục
  useEffect(() => {
    const handleGlobalOpen = () => {
      setIsOpen(true);
      setStep('select');
    };
    const handleGlobalClose = () => {
      setIsOpen(false);
    };
    window.addEventListener('elec-open-credit-topup', handleGlobalOpen);
    window.addEventListener('elec-close-credit-topup', handleGlobalClose);
    return () => {
      window.removeEventListener('elec-open-credit-topup', handleGlobalOpen);
      window.removeEventListener('elec-close-credit-topup', handleGlobalClose);
    };
  }, []);

  useEffect(() => {
    if (propIsOpen !== undefined) setIsOpen(propIsOpen);
  }, [propIsOpen]);

  // Tải số dư và profile
  useEffect(() => {
    if (!userId) return;
    getCredits(userId).then((c) => {
      setBalance(c.balance);
    });

    const prof = getUserProfile(userId);
    setBuyerName(prof.invoice?.buyerName || prof.fullName || '');
    setBuyerAddress(prof.invoice?.address || '');
  }, [userId]);

  // Các gói nạp nhanh từ 10.000đ trở lên: 10k, 30k, 60k, 100k
  const displayPackages = useMemo(() => {
    return CREDIT_PACKAGES.filter((p) => [10000, 30000, 60000, 100000].includes(p.amount));
  }, []);

  const activeOrder = useMemo(() => {
    const raw = customAmountInput ? Number(customAmountInput) : selectedAmount;
    const res = resolveCreditOrderAmount(raw);
    if (!res.ok) {
      return {
        ok: false,
        amount: Number.isFinite(raw) ? raw : 0,
        credits: Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0,
        name: 'NẠP TÙY CHỌN',
        error: res.error,
      };
    }
    return {
      ok: true,
      amount: res.amount,
      credits: res.total,
      name: res.name,
    };
  }, [customAmountInput, selectedAmount]);

  // Đếm ngược QR
  useEffect(() => {
    if (step !== 'qr') return;
    setCountdown(1800);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  // Tự động Polling kiểm tra trạng thái đơn hàng khi ở màn hình QR (3 giây / lần)
  useEffect(() => {
    if (step !== 'qr' || !orderData?.order?.id) return;
    const interval = setInterval(async () => {
      try {
        const order = await checkOrderStatus(orderData.order.id);
        if (order?.status === 'paid') {
          clearInterval(interval);
          const effectiveUserId = userId || 'guest_user';
          const fresh = await getCredits(effectiveUserId);
          setBalance(fresh.balance);
          onCreditUpdate?.(fresh.balance);
          alert('Thanh toán thành công! ELEC AI Credit đã được cộng ngay vào tài khoản của em.');
          handleClose();
        }
      } catch { /* im lặng tiếp tục polling */ }
    }, 3000);

    return () => clearInterval(interval);
  }, [step, orderData?.order?.id, userId]);

  // Cleanup subscription
  useEffect(() => {
    return () => {
      if (unsubOrderRef.current) unsubOrderRef.current();
    };
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  const handleRedeemCode = async (e) => {
    e.preventDefault();
    const clean = activationCode.trim().toUpperCase();
    if (!clean) return;
    setActivatingCode(true);
    setActivationMsg(null);
    try {
      const effectiveUserId = userId || 'guest_user';
      // Thử kích hoạt qua ProKey trước
      const res = await activateProKey(effectiveUserId, clean);
      if (res.ok) {
        const fresh = await getCredits(effectiveUserId);
        setBalance(fresh.balance);
        onCreditUpdate?.(fresh.balance);
        setActivationMsg({ ok: true, text: res.message || 'Kích hoạt thành công!' });
        setActivationCode('');
      } else {
        setActivationMsg({ ok: false, text: res.error || 'Mã kích hoạt không đúng hoặc đã qua sử dụng.' });
      }
    } catch (err) {
      setActivationMsg({ ok: false, text: err?.message || 'Lỗi khi kích hoạt mã. Vui lòng thử lại.' });
    } finally {
      setActivatingCode(false);
    }
  };

  const copyToClipboard = async (text, fieldName) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      alert(`Không thể sao chép. Vui lòng chép tay: ${text}`);
    }
  };

  // Tạo đơn hàng thanh toán
  const handleProceedPayment = async () => {
    if (!activeOrder.ok) {
      setCustomError(activeOrder.error || `Số tiền nạp tối thiểu là ${MIN_CREDIT_TOPUP_VND.toLocaleString('vi-VN')}đ.`);
      return;
    }
    if (!buyerName.trim()) {
      setInvoiceError('Vui lòng nhập họ tên đầy đủ để xuất hóa đơn.');
      return;
    }
    if (!buyerAddress.trim()) {
      setInvoiceError('Vui lòng nhập địa chỉ đầy đủ (số nhà, đường, phường/xã, tỉnh/thành) để xuất hóa đơn.');
      return;
    }

    setInvoiceError('');
    const effectiveUserId = userId || 'guest_user';

    // Lưu lại thông tin hóa đơn vào profile
    saveUserProfile(effectiveUserId, {
      invoice: {
        buyerName: buyerName.trim(),
        address: buyerAddress.trim(),
      },
    });

    setCreating(true);
    try {
      const order = await createPaymentOrder(effectiveUserId, activeOrder.amount);
      setOrderData(order);
      setStep('qr');

      // Lắng nghe SePay / VietQR webhook hoàn tất đơn hàng thời gian thực
      if (order?.order?.id) {
        unsubOrderRef.current = onOrderPaid(order.order.id, async () => {
          const fresh = await getCredits(effectiveUserId);
          setBalance(fresh.balance);
          onCreditUpdate?.(fresh.balance);
          alert('Thanh toán thành công! ELEC AI Credit đã được cộng ngay vào tài khoản của em.');
          handleClose();
        });
      }
    } catch (err) {
      alert('Không thể tạo đơn hàng: ' + (err?.message || 'Vui lòng thử lại sau.'));
    } finally {
      setCreating(false);
    }
  };

  const handleCheckStatus = async () => {
    const effectiveUserId = userId || 'guest_user';
    setChecking(true);
    try {
      if (orderData?.order?.id) {
        const order = await checkOrderStatus(orderData.order.id);
        if (order?.status === 'paid') {
          const fresh = await getCredits(effectiveUserId);
          setBalance(fresh.balance);
          onCreditUpdate?.(fresh.balance);
          alert('Thanh toán thành công! ELEC AI Credit đã được cộng ngay vào tài khoản của em.');
          handleClose();
          return;
        }
      }
      const fresh = await getCredits(effectiveUserId);
      setBalance(fresh.balance);
      onCreditUpdate?.(fresh.balance);
      alert(`Đang chờ ngân hàng xác nhận giao dịch (${orderData?.transferContent || 'ELEC'}).\nSố dư hiện tại: ${fresh.balance.toLocaleString('vi-VN')} ELEC Credit.`);
    } catch {
      alert('Hệ thống đang kiểm tra, vui lòng đợi 15-30 giây.');
    } finally {
      setChecking(false);
    }
  };

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="ns9-cr-backdrop" onClick={handleClose} role="dialog" aria-modal="true">
      <div className="ns9-cr-modal" onClick={(e) => e.stopPropagation()}>
        {/* Nút đóng */}
        <button
          type="button"
          className="ns9-cr-close-btn"
          onClick={handleClose}
          aria-label="Đóng"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* ── BƯỚC 1: CHỌN GÓI & THÔNG TIN HÓA ĐƠN (Ceramic Cobalt Bento) ── */}
        {step === 'select' && (
          <div className="ns9-cr-shell">
            {/* Header Ceramic Cobalt */}
            <div className="ns9-cr-header">
              <div className="ns9-cr-header-left">
                <div className="ns9-cr-meta-row">
                  <div className="ns9-cr-logo-row">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                    <span className="ns9-cr-brand">ELEC AI</span>
                  </div>

                  <div className="ns9-cr-balance-badge">
                    <span>Số dư:</span>
                    <b>{balance != null ? balance.toLocaleString('vi-VN') : '0'} Credit</b>
                  </div>
                </div>

                <h2 className="ns9-cr-title">Mua ELEC AI Credit</h2>
                <p className="ns9-cr-subtitle">
                  Nạp linh hoạt từ 10.000đ trở lên (1đ = 1 Credit) · Dùng không giới hạn thời gian.
                </p>
              </div>

              {/* Linh vật góc phải */}
              <div className="ns9-cr-header-mascot">
                <StudyMascot />
              </div>
            </div>

            {/* Bố cục 2 cột cân đối */}
            <div className="ns9-cr-body">
              <div className="ns9-cr-grid">
                {/* CỘT TRÁI: CHỌN GÓI */}
                <div className="ns9-cr-col-left">
                  <h3 className="ns9-cr-col-heading">Chọn gói nhanh hoặc nhập số tiền</h3>

                  <div className="ns9-cr-cards-row">
                    {displayPackages.map((p) => {
                      const isSelected = !customAmountInput && selectedAmount === p.amount;
                      const isPopular = Boolean(p.popular || p.amount >= 100000);
                      const shortBadge = p.badge
                        ? p.badge.length > 14
                          ? 'Phổ biến'
                          : p.badge
                        : null;
                      return (
                        <div
                          key={p.amount}
                          className={`ns9-cr-pkg-card ${isSelected ? 'is-selected' : ''} ${isPopular ? 'is-popular' : ''}`}
                          onClick={() => {
                            setSelectedAmount(p.amount);
                            setCustomAmountInput('');
                            setCustomError('');
                          }}
                        >
                          <div className="ns9-cr-pkg-top">
                            <div className="ns9-cr-pkg-head-left">
                              <span className="ns9-cr-pkg-name">{p.name}</span>
                              {shortBadge && (
                                <span className={`ns9-cr-pkg-badge ${isPopular ? 'is-accent' : ''}`}>
                                  {shortBadge}
                                </span>
                              )}
                            </div>
                            <div className={`ns9-cr-radio-circle ${isSelected ? 'checked' : ''}`} />
                          </div>

                          <div className="ns9-cr-pkg-main">
                            <div className="ns9-cr-coin-visual">
                              {p.amount <= 30000 && <CoinSingleSvg size={36} />}
                              {p.amount === 60000 && <CoinDoubleSvg size={38} />}
                              {p.amount >= 100000 && <CoinTripleSvg size={40} />}
                            </div>
                            <div className="ns9-cr-pkg-stats">
                              <div className="ns9-cr-credits-row">
                                <b className="ns9-cr-credits-val">{p.credits.toLocaleString('vi-VN')}</b>
                                <span className="ns9-cr-credits-unit">Credit</span>
                              </div>
                              <div className="ns9-cr-price-line">
                                <b className="ns9-cr-pkg-price">{p.amount.toLocaleString('vi-VN')} đ</b>
                                <span className="ns9-cr-pkg-rate">{p.rate || '1đ/cr'}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Nhập số tiền tùy chọn từ 10.000đ trở lên */}
                  <div className="ns9-cr-custom-box">
                    <label className="ns9-cr-custom-label" htmlFor="elec-credit-custom-amount">
                      Hoặc nhập số tiền tùy chọn (tối thiểu 10.000đ)
                    </label>
                    <div className="ns9-cr-custom-row">
                      <input
                        id="elec-credit-custom-amount"
                        type="text"
                        inputMode="numeric"
                        className={`ns9-cr-input ns9-cr-custom-input ${customError ? 'ns9-cr-input-err' : ''}`}
                        placeholder="VD: 15000, 50000, 200000..."
                        value={customAmountInput}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/[^\d]/g, '');
                          setCustomAmountInput(digits);
                          if (!digits) {
                            setCustomError('');
                            return;
                          }
                          const num = Number(digits);
                          if (num < MIN_CREDIT_TOPUP_VND) {
                            setCustomError(`Số tiền nạp tối thiểu là ${MIN_CREDIT_TOPUP_VND.toLocaleString('vi-VN')}đ.`);
                          } else {
                            setCustomError('');
                            setSelectedAmount(num);
                          }
                        }}
                      />
                      <span className="ns9-cr-custom-unit">VNĐ</span>
                    </div>
                    {customError ? (
                      <span className="ns9-cr-custom-err">{customError}</span>
                    ) : customAmountInput ? (
                      <span className="ns9-cr-custom-hint">
                        Nhận <b>{activeOrder.credits.toLocaleString('vi-VN')} ELEC Credit</b>
                      </span>
                    ) : null}
                  </div>

                  {/* Nhập mã kích hoạt / Voucher */}
                  <div className="ns9-cr-voucher-box">
                    <button
                      type="button"
                      className="ns9-cr-voucher-toggle"
                      onClick={() => setShowCodeBox(!showCodeBox)}
                    >
                      <span className="ns9-cr-voucher-label">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 2l-2 2m-1.5 1.5L14 9l-1.5-1.5L10 10l1.5 1.5L9 14l-1.5-1.5L5 15l1.5 1.5L4 19l-2 3 3-2 2.5-2.5L11 19l2.5-2.5L16 19l2.5-2.5L21 19l1-1-6-6 4-4z" />
                          <circle cx="7.5" cy="7.5" r="2.5" />
                        </svg>
                        <span>Mã kích hoạt / Voucher tặng điểm</span>
                      </span>
                      <span className="ns9-cr-voucher-act">{showCodeBox ? 'Thu gọn' : 'Nhập mã'}</span>
                    </button>

                    {showCodeBox && (
                      <form onSubmit={handleRedeemCode} className="ns9-cr-voucher-form">
                        <input
                          type="text"
                          className="ns9-cr-input ns9-cr-voucher-input"
                          placeholder="Nhập mã (VD: ELEC-VIP, PRO...)"
                          value={activationCode}
                          onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                        />
                        <button
                          type="submit"
                          className="ns9-cr-voucher-btn"
                          disabled={activatingCode || !activationCode.trim()}
                        >
                          {activatingCode ? 'Đang nạp…' : 'Kích hoạt'}
                        </button>
                      </form>
                    )}

                    {activationMsg && (
                      <div className={`ns9-cr-voucher-msg ${activationMsg.ok ? 'is-ok' : 'is-err'}`}>
                        {activationMsg.text}
                      </div>
                    )}
                  </div>
                </div>

                {/* CỘT PHẢI: THÔNG TIN XUẤT HÓA ĐƠN & THANH TOÁN */}
                <div className="ns9-cr-col-right">
                  <div className="ns9-cr-invoice-box">
                    <div className="ns9-cr-invoice-top">
                      <h4 className="ns9-cr-invoice-title">Thông tin xuất hóa đơn</h4>
                      <p className="ns9-cr-invoice-sub">
                        Bắt buộc để ELEC AI xuất hóa đơn cho đơn này.
                      </p>

                      <div className="ns9-cr-field">
                        <label className="ns9-cr-label">Họ tên đầy đủ</label>
                        <input
                          type="text"
                          className={`ns9-cr-input ${invoiceError && !buyerName.trim() ? 'ns9-cr-input-err' : ''}`}
                          placeholder="Nguyễn Văn A"
                          value={buyerName}
                          onChange={(e) => {
                            setBuyerName(e.target.value);
                            if (invoiceError) setInvoiceError('');
                          }}
                        />
                      </div>

                      <div className="ns9-cr-field">
                        <label className="ns9-cr-label">Địa chỉ đầy đủ</label>
                        <input
                          type="text"
                          className={`ns9-cr-input ${invoiceError && !buyerAddress.trim() ? 'ns9-cr-input-err' : ''}`}
                          placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố"
                          value={buyerAddress}
                          onChange={(e) => {
                            setBuyerAddress(e.target.value);
                            if (invoiceError) setInvoiceError('');
                          }}
                        />
                      </div>

                      {invoiceError && (
                        <div className="ns9-cr-invoice-err">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                          </svg>
                          <span>{invoiceError}</span>
                        </div>
                      )}
                    </div>

                    <div className="ns9-cr-invoice-bottom">
                      <div className="ns9-cr-summary-row">
                        <span className="ns9-cr-summary-name">{activeOrder.name}</span>
                        <span className="ns9-cr-summary-credits">
                          {activeOrder.credits.toLocaleString('vi-VN')} ELEC Credit
                        </span>
                      </div>

                      <div className="ns9-cr-total-row">
                        <span className="ns9-cr-total-label">Tổng thanh toán</span>
                        <span className="ns9-cr-total-val">
                          {activeOrder.amount.toLocaleString('vi-VN')} đ
                        </span>
                      </div>

                      <button
                        type="button"
                        className="ns9-cr-pay-btn"
                        onClick={handleProceedPayment}
                        disabled={creating || !activeOrder.ok}
                      >
                        {creating
                          ? 'Đang tạo đơn QR…'
                          : !activeOrder.ok
                            ? 'Nhập tối thiểu 10.000 đ'
                            : `Thanh toán ${activeOrder.amount.toLocaleString('vi-VN')} đ`}
                      </button>

                      <p className="ns9-cr-caption">
                        VietQR tự động · Credit cộng ngay khi xác nhận
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── BƯỚC 2: QUÉT MÃ VIETQR CHUYỂN KHOẢN TỰ ĐỘNG ── */}
        {step === 'qr' && orderData && (
          <div className="ns9-cr-content ns9-cr-qr-view">
            <button
              type="button"
              className="ns9-cr-back-link"
              onClick={() => setStep('select')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Chọn gói khác
            </button>

            <div className="ns9-cr-qr-card">
              <div className="ns9-cr-qr-left">
                <div className="ns9-cr-qr-img-box">
                  <img
                    src={orderData.qrUrl}
                    alt="VietQR Chuyển khoản"
                    className="ns9-cr-qr-img"
                  />
                  <span className="ns9-cr-qr-timer">
                    Mã QR hết hạn sau: <b>{formatCountdown(countdown)}</b>
                  </span>
                </div>
              </div>

              <div className="ns9-cr-qr-right">
                <h3 className="ns9-cr-qr-title">Quét mã QR để cộng ELEC Credit</h3>
                <p className="ns9-cr-qr-desc">
                  Mở ứng dụng ngân hàng bất kỳ (MBBank, Vietcombank, Momo...) và quét mã bên trái.
                </p>

                <div className="ns9-cr-qr-detail-list">
                  {/* Ngân hàng */}
                  <div className="ns9-cr-qr-row">
                    <span className="ns9-cr-qr-label">Ngân hàng</span>
                    <strong className="ns9-cr-qr-val">{BANK_INFO.bankName}</strong>
                  </div>

                  {/* Số tài khoản */}
                  <div className="ns9-cr-qr-row">
                    <span className="ns9-cr-qr-label">Số tài khoản</span>
                    <div className="ns9-cr-qr-val-copy">
                      <strong>{BANK_INFO.accountNo}</strong>
                      <button
                        type="button"
                        className="ns9-cr-copy-chip"
                        onClick={() => copyToClipboard(BANK_INFO.accountNo, 'acc')}
                      >
                        {copiedField === 'acc' ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  {/* Tên chủ tài khoản */}
                  <div className="ns9-cr-qr-row">
                    <span className="ns9-cr-qr-label">Chủ tài khoản</span>
                    <strong className="ns9-cr-qr-val">{BANK_INFO.accountName}</strong>
                  </div>

                  {/* Số tiền */}
                  <div className="ns9-cr-qr-row">
                    <span className="ns9-cr-qr-label">Số tiền</span>
                    <div className="ns9-cr-qr-val-copy">
                      <strong style={{ color: '#2563eb' }}>
                        {orderData.amount.toLocaleString('vi-VN')} đ
                      </strong>
                      <button
                        type="button"
                        className="ns9-cr-copy-chip"
                        onClick={() => copyToClipboard(String(orderData.amount), 'amount')}
                      >
                        {copiedField === 'amount' ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>

                  {/* Nội dung chuyển khoản (QUAN TRỌNG) */}
                  <div className="ns9-cr-qr-row highlight">
                    <span className="ns9-cr-qr-label">Nội dung CK</span>
                    <div className="ns9-cr-qr-val-copy">
                      <strong style={{ color: '#dc2626', fontSize: '1rem' }}>
                        {orderData.transferContent}
                      </strong>
                      <button
                        type="button"
                        className="ns9-cr-copy-chip"
                        onClick={() => copyToClipboard(orderData.transferContent, 'content')}
                      >
                        {copiedField === 'content' ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="ns9-cr-qr-actions">
                  <button
                    type="button"
                    className="ns9-cr-check-btn"
                    onClick={handleCheckStatus}
                    disabled={checking}
                  >
                    {checking ? 'Đang kiểm tra…' : 'Kiểm tra trạng thái'}
                  </button>
                  <span className="ns9-cr-qr-note">
                    ELEC Credit sẽ tự động cộng sau 5–15 giây kể từ lúc giao dịch hoàn tất.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
