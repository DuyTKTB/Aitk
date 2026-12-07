import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLiveStreak, getStreakData, dayKey } from '../hooks.js';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  getCredits,
  spendCredit,
  grantActivationCredits,
  CREDIT_TARIFF,
  formatCredits,
} from '../lib/creditService.js';
import '../styles/streak-modal.css';

/* ============================================================
   StreakModal.jsx — BẢO VỆ CHUỖI STREAK & THƯỞNG MỐC NGÀY (VIP MASCOT)
   100% Thuần SVG + Linh vật ELEC AI — Chuẩn Credit 2.0 (1 VNĐ = 1 Credit)
   ============================================================ */

export const FREEZE_KEY = 'cs-streak-freeze-count';
export const CLAIMED_KEY = 'cs-streak-claimed-milestones';

export const STREAK_MILESTONES = [
  { days: 3,  label: '+300 ELEC Credit thưởng kiên trì',            reward: '300 ELEC Credit',             credits: 300 },
  { days: 7,  label: '+700 ELEC Credit & Huy hiệu Lửa Kiên Trì',    reward: '700 Credit & Huy hiệu',       credits: 700 },
  { days: 14, label: '+1.000 Credit & mở khóa 1 đề thi PRO miễn phí', reward: '1.000 Credit + 1 Đề PRO',  credits: 1000, passTier: 'PRO' },
  { days: 30, label: '+2.000 Credit & mở khóa 1 đề thi VIP Độc Quyền', reward: '2.000 Credit + 1 Đề VIP', credits: 2000, passTier: 'VIP' },
];

export function readFreezeCount() {
  try {
    const saved = localStorage.getItem(FREEZE_KEY);
    if (saved !== null) return Math.max(0, Number(saved));
    return 1;
  } catch {
    return 1;
  }
}

export function readClaimedMilestones() {
  try {
    const arr = JSON.parse(localStorage.getItem(CLAIMED_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function getWeekStreakCells(streakDays) {
  const daysOfWeek = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const VN_OFFSET_MS = 7 * 3600 * 1000;
  const nowMs = Date.now();
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const todayIndex = (vnNow.getUTCDay() + 6) % 7; // 0 = T2 ... 6 = CN theo giờ VN (UTC+7)
  const todayUtcMidnight = Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate());

  const streakInfo = getStreakData();
  const historySet = new Set(Array.isArray(streakInfo?.history) ? streakInfo.history : []);

  // Bổ sung các ngày đã học thật trong tuần từ nhật ký tiến độ cs-progress-v1
  try {
    const prog = JSON.parse(localStorage.getItem('cs-progress-v1') || '{}');
    if (prog?.days && typeof prog.days === 'object') {
      Object.entries(prog.days).forEach(([dk, cnt]) => {
        if (Number(cnt) > 0) historySet.add(dk);
      });
    }
  } catch { /* ignore */ }

  const lastParts = String(streakInfo?.last || '').split('-').map(Number);
  const lastStudyUtcMs = lastParts.length === 3 && lastParts.every(Number.isFinite)
    ? Date.UTC(lastParts[0], lastParts[1] - 1, lastParts[2])
    : NaN;

  return daysOfWeek.map((dayLabel, idx) => {
    const isToday = idx === todayIndex;
    const cellUtcMs = todayUtcMidnight + (idx - todayIndex) * 864e5;
    // Khóa YYYY-MM-DD chuẩn UTC+7 cho ô ngày này
    const cellKey = dayKey(cellUtcMs - VN_OFFSET_MS);
    const diffFromLast = Number.isFinite(lastStudyUtcMs)
      ? Math.round((lastStudyUtcMs - cellUtcMs) / 864e5)
      : -1;
    const inContiguousStreak = streakDays > 0 && diffFromLast >= 0 && diffFromLast < streakDays;
    const isFuture = idx > todayIndex;
    const isDone = !isFuture && (historySet.has(cellKey) || inContiguousStreak);
    return { dayLabel, isToday, isDone };
  });
}

export function getStreakMascot(streakDays, hasStreakToday) {
  if (hasStreakToday && streakDays >= 7) {
    return {
      src: '/img/elec/elec-super-saiyan.png',
      alt: 'Linh vật ELEC siêu năng lượng',
      badge: 'SIÊU CHUỖI ĐANG CHÁY',
    };
  }
  if (hasStreakToday) {
    return {
      src: '/img/elec/elec-fighting.png',
      alt: 'Linh vật ELEC giữ vững chuỗi học',
      badge: 'ĐÃ GIỮ CHUỖI HÔM NAY',
    };
  }
  return {
    src: '/img/elec/elec-plead.png',
    alt: 'Linh vật ELEC nhắc học giữ chuỗi',
    badge: 'CHƯA HỌC HÔM NAY',
  };
}

/* ── Icon SVG sắc nét (2-tone Solar Flame) ── */
export const SvgFlame = ({ size = 24, active = true, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.2C14.8 5.4 18.5 8.7 18.5 14A6.5 6.5 0 0 1 5.5 14C5.5 11.4 6.8 9.2 8.2 7.8C8.2 9.5 9.1 10.6 10.2 11.1C9.7 8.2 10.4 4.9 12 2.2Z"
      fill={active ? '#f97316' : '#94a3b8'}
    />
    <path
      d="M12.2 11.2C13.6 12.6 14.6 13.9 14.6 15.6A2.6 2.6 0 0 1 9.4 15.6C9.4 14.2 10.3 12.7 12.2 11.2Z"
      fill={active ? '#fde047' : '#cbd5e1'}
    />
  </svg>
);

const SvgShield = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const SvgCheck = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const SvgClose = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const SvgGift = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 12 20 22 4 22 4 12" />
    <rect x="2" y="7" width="20" height="5" />
    <line x1="12" y1="22" x2="12" y2="7" />
    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
  </svg>
);

const SvgTrophy = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.45 1-1 1H7" />
    <path d="M14 14.66V17c0 .55.45 1 1 1h2" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

export default function StreakModal({ isOpen: propIsOpen, onClose: propOnClose }) {
  const [isOpen, setIsOpen] = useState(Boolean(propIsOpen ?? false));
  const { user } = useAuth();
  const uid = user?.uid || user?.id || 'guest';
  const { count: streakDays, isToday: hasStreakToday } = useLiveStreak();

  const [freezeCount, setFreezeCount] = useState(readFreezeCount);
  const [claimedList, setClaimedList] = useState(readClaimedMilestones);
  const [noticeMsg, setNoticeMsg] = useState(null);
  const [buyingFreeze, setBuyingFreeze] = useState(false);
  const [claimingDay, setClaimingDay] = useState(null);

  const freezeCost = CREDIT_TARIFF.STREAK_FREEZE;

  useEffect(() => {
    if (propIsOpen !== undefined) setIsOpen(Boolean(propIsOpen));
  }, [propIsOpen]);

  useEffect(() => {
    const handleOpen = () => {
      setFreezeCount(readFreezeCount());
      setClaimedList(readClaimedMilestones());
      setNoticeMsg(null);
      setIsOpen(true);
    };
    const handleClose = () => {
      setIsOpen(false);
      propOnClose?.();
    };
    const handleSync = () => {
      setFreezeCount(readFreezeCount());
      setClaimedList(readClaimedMilestones());
    };
    window.addEventListener('elec-open-streak-modal', handleOpen);
    window.addEventListener('elec-close-streak-modal', handleClose);
    window.addEventListener('cs-streak-ui-sync', handleSync);
    window.addEventListener('cs-cloud-sync-update', handleSync);
    return () => {
      window.removeEventListener('elec-open-streak-modal', handleOpen);
      window.removeEventListener('elec-close-streak-modal', handleClose);
      window.removeEventListener('cs-streak-ui-sync', handleSync);
      window.removeEventListener('cs-cloud-sync-update', handleSync);
    };
  }, [propOnClose, uid]);

  useEffect(() => {
    setFreezeCount(readFreezeCount());
    setClaimedList(readClaimedMilestones());
  }, [uid]);

  const handleCloseModal = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setIsOpen(false);
    propOnClose?.();
    window.dispatchEvent(new CustomEvent('elec-close-streak-modal'));
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleCloseModal(e);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleBuyFreeze = async () => {
    if (buyingFreeze) return;
    if (!uid || uid === 'guest') {
      setNoticeMsg({ ok: false, text: `Vui lòng đăng nhập để dùng ${formatCredits(freezeCost)} Credit mua Khiên Đóng Băng.` });
      return;
    }
    setBuyingFreeze(true);
    try {
      const cr = await getCredits(uid);
      if ((Number(cr?.balance) || 0) < freezeCost) {
        setNoticeMsg({ ok: false, text: `Bạn cần tối thiểu ${formatCredits(freezeCost)} ELEC Credit để trang bị thêm Khiên Đóng Băng.` });
        return;
      }
      const spent = await spendCredit(uid, 0, freezeCost, { actionType: 'streak_freeze', reason: 'Mua Khiên giữ chuỗi' });
      if (!spent?.ok) {
        setNoticeMsg({
          ok: false,
          text: spent?.isSystemError
            ? `Lỗi kết nối ví Credit tạm thời: ${spent.error || 'vui lòng thử lại'}`
            : `Không đủ ${formatCredits(freezeCost)} ELEC Credit để trang bị Khiên Đóng Băng.`,
        });
        return;
      }
      const nextCount = freezeCount + 1;
      setFreezeCount(nextCount);
      localStorage.setItem(FREEZE_KEY, String(nextCount));
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: FREEZE_KEY }));
      window.dispatchEvent(new CustomEvent('cs-streak-ui-sync'));
      setNoticeMsg({
        ok: true,
        text: `Trang bị Khiên Đóng Băng thành công (-${formatCredits(freezeCost)} Credit)! Chuỗi học của bạn đã được bảo vệ.`,
      });
    } catch {
      setNoticeMsg({ ok: false, text: 'Không thể kết nối ví Credit lúc này. Vui lòng thử lại sau.' });
    } finally {
      setBuyingFreeze(false);
    }
  };

  const handleClaimMilestone = async (milestoneDays, rewardLabel, rewardCredits = 0, passTier = null) => {
    if (claimingDay !== null || streakDays < milestoneDays || claimedList.includes(milestoneDays)) return;
    if (!uid || uid === 'guest') {
      setNoticeMsg({ ok: false, text: 'Vui lòng đăng nhập để nhận thưởng cột mốc vào tài khoản.' });
      return;
    }

    setClaimingDay(milestoneDays);
    try {
      if (rewardCredits > 0) {
        await grantActivationCredits(uid, rewardCredits, `STREAK_${milestoneDays}`).catch(() => {});
      }
      if (passTier) {
        try {
          const passes = JSON.parse(localStorage.getItem('cs-streak-passes') || '{}');
          passes[passTier] = (Number(passes[passTier]) || 0) + 1;
          localStorage.setItem('cs-streak-passes', JSON.stringify(passes));
          window.dispatchEvent(new CustomEvent('cs-ls', { detail: 'cs-streak-passes' }));
        } catch { /* ignore */ }
      }

      const next = Array.from(new Set([...claimedList, milestoneDays]));
      setClaimedList(next);
      try {
        localStorage.setItem(CLAIMED_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent('cs-ls', { detail: CLAIMED_KEY }));
        window.dispatchEvent(new CustomEvent('cs-streak-ui-sync'));
      } catch { /* ignore */ }
      setNoticeMsg({ ok: true, text: `Chúc mừng bạn đã nhận thưởng cột mốc ${milestoneDays} ngày: ${rewardLabel}!` });
    } finally {
      setClaimingDay(null);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const weekCells = getWeekStreakCells(streakDays);
  const mascot = getStreakMascot(streakDays, hasStreakToday);

  const modalNode = (
    <div
      className="sm-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal(e);
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sm-modal-title"
    >
      <div className="sm-card" onClick={(e) => e.stopPropagation()}>
        {/* HEADER CERAMIC COBALT GLASS */}
        <div className="sm-hero">
          <button
            type="button"
            className="sm-close"
            onClick={handleCloseModal}
            aria-label="Đóng bảng chuỗi học tập"
          >
            <SvgClose size={15} />
          </button>

          <div className="sm-hero-top">
            <div className="sm-mascot-stage">
              <img
                src={mascot.src}
                alt={mascot.alt}
                className="sm-mascot-img"
                width="54"
                height="54"
              />
            </div>

            <div className="sm-hero-copy">
              <span className={`sm-kicker ${hasStreakToday ? 'is-done' : 'is-todo'}`}>
                <i className="sm-kicker-dot" aria-hidden="true" />
                {mascot.badge}
              </span>
              <h2 id="sm-modal-title" className="sm-title">
                Chuỗi {streakDays} Ngày Liên Tiếp
              </h2>
              <p className="sm-desc">
                {hasStreakToday
                  ? 'Tuyệt vời! Bạn đã giữ vững chuỗi học hôm nay. Hẹn gặp lại ngày mai nhé!'
                  : 'Hoàn thành 1 bài luyện hoặc 5 câu hỏi hôm nay để giữ chuỗi không bị tắt.'}
              </p>
            </div>
          </div>
        </div>

        {/* BODY */}
        <div className="sm-body">
          {noticeMsg && (
            <div className={`sm-notice ${noticeMsg.ok ? 'is-ok' : 'is-err'}`}>
              {noticeMsg.text}
            </div>
          )}

          {/* Lịch 7 ngày trong tuần */}
          <div className="sm-week">
            {weekCells.map(({ dayLabel, isToday, isDone }) => (
              <div
                key={dayLabel}
                className={`sm-day ${isToday ? 'is-today' : ''} ${isDone ? 'is-done' : ''}`}
              >
                <span className="sm-day-lbl">{dayLabel}</span>
                <div className="sm-day-circle">
                  <SvgFlame size={17} active={isDone} />
                </div>
              </div>
            ))}
          </div>

          {/* Khiên Đóng Băng Bảo Vệ Chuỗi */}
          <div className="sm-freeze-card">
            <div className="sm-freeze-left">
              <div className="sm-freeze-ico">
                <SvgShield size={18} color="#ffffff" />
              </div>
              <div className="sm-freeze-copy">
                <strong>Khiên Đóng Băng Chuỗi · {freezeCount} khiên</strong>
                <span>Tự động bảo vệ chuỗi khi bạn bận quên học 1 ngày</span>
              </div>
            </div>
            <button
              type="button"
              className="sm-freeze-btn"
              onClick={handleBuyFreeze}
              disabled={buyingFreeze}
            >
              {buyingFreeze ? 'Đang mua…' : `+ Mua (${formatCredits(freezeCost)})`}
            </button>
          </div>

          {/* Cột mốc nhận thưởng */}
          <div className="sm-ms-section">
            <div className="sm-section-head">
              <div className="sm-section-title">
                <SvgTrophy size={14} />
                <span>Cột mốc nhận thưởng chuỗi ngày</span>
              </div>
              <span className="sm-section-meta">{claimedList.length}/{STREAK_MILESTONES.length} mốc</span>
            </div>

            <div className="sm-milestones">
              {STREAK_MILESTONES.map((m) => {
                const canClaim = streakDays >= m.days;
                const isClaimed = claimedList.includes(m.days);
                return (
                  <div
                    key={m.days}
                    className={`sm-ms-row ${isClaimed ? 'is-claimed' : canClaim ? 'is-ready' : ''}`}
                  >
                    <div className="sm-ms-left">
                      <span className="sm-ms-badge">{m.days}N</span>
                      <div className="sm-ms-info">
                        <b>Chuỗi {m.days} ngày liên tiếp</b>
                        <small>{m.label}</small>
                      </div>
                    </div>

                    {isClaimed ? (
                      <span className="sm-claimed-pill">
                        <SvgCheck size={12} /> Đã nhận
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        className="sm-claim-btn"
                        disabled={claimingDay === m.days}
                        onClick={() => handleClaimMilestone(m.days, m.reward, m.credits, m.passTier)}
                      >
                        <SvgGift size={12} /> {claimingDay === m.days ? 'Đang nhận…' : 'Nhận thưởng'}
                      </button>
                    ) : (
                      <span className="sm-remain-pill">Còn {m.days - streakDays} ngày</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="sm-footer">
            <div className="sm-footer-tip">
              <img src="/img/elec/elec-wink.png" alt="" aria-hidden="true" width="22" height="22" />
              <span>Học đều 10 phút/ngày để giữ chuỗi &amp; tích thưởng Credit!</span>
            </div>
            <button type="button" className="sm-close-btn" onClick={handleCloseModal}>
              Đóng lại
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}
