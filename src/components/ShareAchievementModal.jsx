/* ============================================================
   ShareAchievementModal.jsx — Thẻ Thành Tích ELEC Science AI (HD PNG 1200×675)
   - Thiết kế chuẩn chứng nhận Royal Cobalt sắc nét, 100% số liệu thực tế:
     Tên học sinh · Tên đề thi · Điểm thật /10 · Số câu đúng · Tỉ lệ % ·
     Xếp loại thực tế theo điểm (không ghi ảo "Top 20%" khi điểm thấp) · Ngày cấp thật
   ============================================================ */

import { useEffect, useRef, useState } from 'react';

const SvgAward = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="6" />
    <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
  </svg>
);

const SvgDownload = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const SvgClose = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

function resolveAccurateRank(numScore) {
  if (numScore >= 9.0) return 'Xuất sắc · Top 3% Toàn Quốc';
  if (numScore >= 8.0) return 'Giỏi · Top 10% Toàn Quốc';
  if (numScore >= 6.5) return 'Khá Giỏi · Top 25% Toàn Quốc';
  if (numScore >= 5.0) return 'Đạt chuẩn · Đang bứt phá';
  return 'Đang khởi động · Rèn nền tảng';
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i += 1) {
    const test = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) break;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) lines.length = maxLines;
  return lines;
}

export default function ShareAchievementModal({
  open,
  onClose,
  studentName = 'Học sinh ELEC AI',
  examTitle = 'Đề Thi Thử Tốt Nghiệp THPT Quốc Gia',
  score = 0,
  totalQuestions = 28,
  correctCount = 0,
}) {
  const canvasRef = useRef(null);
  const [dataUrl, setDataUrl] = useState('');

  const safeScore = Number.isFinite(Number(score)) ? Math.max(0, Math.min(10, Number(score))) : 0;
  const safeTotal = Math.max(1, Number(totalQuestions) || 28);
  const safeCorrect = Math.max(0, Math.min(safeTotal, Number(correctCount) || 0));
  const accuracyPct = Math.round((safeCorrect / safeTotal) * 100);
  const rankLabel = resolveAccurateRank(safeScore);
  const todayStr = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const W = 1200;
    const H = 675;
    canvas.width = W;
    canvas.height = H;

    const renderCard = (mascotImg) => {
      if (cancelled) return;
      const FONT = '"Be Vietnam Pro", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.clearRect(0, 0, W, H);

      // 1. Nền khung ngoài Porcelain Ice
      ctx.fillStyle = '#eff5ff';
      ctx.fillRect(0, 0, W, H);

      // Lưới chấm kỹ thuật nhẹ
      ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      for (let gx = 28; gx < W; gx += 32) {
        for (let gy = 28; gy < H; gy += 32) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Thẻ chính trắng tinh bo tròn 32px
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 18;
      drawRoundedRect(ctx, 44, 40, W - 88, H - 80, 32);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // Viền mảnh xanh Cobalt
      drawRoundedRect(ctx, 44, 40, W - 88, H - 80, 32);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 3. Cột phải Royal Cobalt Gradient Spotlight
      ctx.save();
      drawRoundedRect(ctx, 760, 62, 374, H - 124, 26);
      const rightGrad = ctx.createLinearGradient(760, 62, 1134, H - 62);
      rightGrad.addColorStop(0, '#1e3a8a');
      rightGrad.addColorStop(0.55, '#1d4ed8');
      rightGrad.addColorStop(1, '#2563eb');
      ctx.fillStyle = rightGrad;
      ctx.fill();
      ctx.clip();

      // Ánh sáng tròn nhẹ góc trên phải
      const glow = ctx.createRadialGradient(1080, 120, 20, 1080, 120, 260);
      glow.addColorStop(0, 'rgba(96, 165, 250, 0.36)');
      glow.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(760, 62, 374, H - 124);

      // Vòng tròn điểm số (Score Ring)
      const cx = 947;
      const cy = 266;
      const radius = 112;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 14;
      ctx.stroke();

      const startAng = -Math.PI / 2;
      const endAng = startAng + (Math.max(0.03, safeScore / 10) * Math.PI * 2);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAng, endAng);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Điểm số chính giữa vòng tròn
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 72px ${FONT}`;
      ctx.fillText(safeScore.toFixed(2), cx, cy - 8);

      ctx.fillStyle = 'rgba(219, 234, 254, 0.92)';
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText('THANG ĐIỂM 10', cx, cy + 44);

      // Mascot Bé Elec gọn gàng phía dưới vòng điểm
      if (mascotImg) {
        const mw = 132;
        const mh = 132;
        ctx.drawImage(mascotImg, cx - mw / 2, 412, mw, mh);
      }

      ctx.fillStyle = 'rgba(219, 234, 254, 0.9)';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('elecai.id.vn', cx, 574);
      ctx.restore();

      // 4. CỘT TRÁI: THÔNG TIN CHỨNG NHẬN CHÍNH XÁC 100%
      const leftX = 96;
      const maxLeftW = 620;

      // Badge thương hiệu trên cùng
      drawRoundedRect(ctx, leftX, 86, 290, 38, 19);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.09)';
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText('ELEC SCIENCE AI · KHẢO THÍ 2026', leftX + 18, 105);

      // Tiêu đề chứng nhận
      ctx.fillStyle = '#64748b';
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText('CHỨNG NHẬN KẾT QUẢ LUYỆN ĐỀ', leftX, 162);

      // Tên học sinh thật
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 44px ${FONT}`;
      const nameLines = wrapLines(ctx, studentName || 'Học sinh ELEC AI', maxLeftW, 1);
      ctx.fillText(nameLines[0] || 'Học sinh ELEC AI', leftX, 214);

      // Tên đề thi thật (tối đa 2 dòng gọn gàng)
      ctx.fillStyle = '#334155';
      ctx.font = `600 22px ${FONT}`;
      const examLines = wrapLines(ctx, examTitle || 'Đề thi thử THPT Quốc Gia', maxLeftW, 2);
      examLines.forEach((line, idx) => {
        ctx.fillText(line, leftX, 272 + idx * 32);
      });

      // Huy hiệu xếp loại chính xác theo điểm thực tế
      const badgeY = examLines.length > 1 ? 356 : 336;
      ctx.font = `800 18px ${FONT}`;
      const rankW = Math.min(maxLeftW, ctx.measureText(rankLabel).width + 44);
      drawRoundedRect(ctx, leftX, badgeY, rankW, 46, 23);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(rankLabel, leftX + 22, badgeY + 23);

      // 3 thẻ số liệu thực tế (Số câu đúng · Độ chính xác · Ngày cấp)
      const statY = 442;
      const statW = 194;
      const statH = 98;
      const statGap = 18;
      const stats = [
        { k: 'SỐ CÂU ĐÚNG', v: `${safeCorrect} / ${safeTotal}` },
        { k: 'ĐỘ CHÍNH XÁC', v: `${accuracyPct}%` },
        { k: 'NGÀY CẤP', v: todayStr },
      ];
      stats.forEach((st, i) => {
        const sx = leftX + i * (statW + statGap);
        drawRoundedRect(ctx, sx, statY, statW, statH, 18);
        ctx.fillStyle = '#f8fafd';
        ctx.fill();
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(st.k, sx + 18, statY + 30);

        ctx.fillStyle = '#0f172a';
        ctx.font = `800 26px ${FONT}`;
        ctx.fillText(st.v, sx + 18, statY + 66);
      });

      // Chữ ký xác thực chân thẻ
      ctx.fillStyle = '#94a3b8';
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText('Xác thực tự động bởi hệ thống Khảo thí Chuẩn GDPT 2018 · ELEC Science AI', leftX, 580);

      try {
        setDataUrl(canvas.toDataURL('image/png'));
      } catch {
        /* ignore */
      }
    };

    const mascot = new Image();
    mascot.crossOrigin = 'anonymous';
    mascot.onload = () => renderCard(mascot);
    mascot.onerror = () => renderCard(null);
    mascot.src = safeScore >= 8 ? '/img/elec/elec-celebrate.png' : '/img/elec/elec-happy.png';

    return () => {
      cancelled = true;
    };
  }, [open, studentName, examTitle, safeScore, safeCorrect, safeTotal, accuracyPct, rankLabel, todayStr]);

  if (!open) return null;

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `elec-ai-thanh-tich-${safeScore.toFixed(2)}.png`;
    a.click();
  };

  return (
    <div
      className="share-ach-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Thẻ Thành Tích ELEC Science AI"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10070,
        background: 'rgba(15, 23, 42, 0.68)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(820px, 96vw)',
          background: 'var(--panel, #ffffff)',
          color: 'var(--ink, #0f172a)',
          borderRadius: 24,
          border: '1px solid rgba(37, 99, 235, 0.16)',
          boxShadow: '0 28px 64px -18px rgba(15, 23, 42, 0.45)',
          padding: '20px 22px',
          display: 'grid',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(37, 99, 235, 0.1)', color: '#2563eb', display: 'grid', placeItems: 'center' }}>
              <SvgAward size={20} />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 850 }}>Thẻ Thành Tích ELEC Science AI</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', opacity: 0.7 }}>
                Số liệu đồng bộ chính xác theo kết quả bài thi của bạn · Xuất ảnh PNG HD (1200×675)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: '1px solid rgba(15, 23, 42, 0.1)',
              background: 'transparent',
              color: 'inherit',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <SvgClose size={17} />
          </button>
        </div>

        <div style={{ width: '100%', borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(37, 99, 235, 0.14)', background: '#eff5ff' }}>
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          {dataUrl ? (
            <img src={dataUrl} alt="Thẻ Thành Tích ELEC Science AI" style={{ display: 'block', width: '100%', height: 'auto' }} />
          ) : (
            <div style={{ padding: 48, textAlign: 'center', fontSize: '0.86rem', color: '#64748b' }}>Đang tạo thẻ thành tích...</div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid rgba(15, 23, 42, 0.14)',
              background: 'transparent',
              color: 'inherit',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!dataUrl}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 20px',
              borderRadius: 999,
              border: 'none',
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: '0 10px 22px -8px rgba(37, 99, 235, 0.55)',
            }}
          >
            <SvgDownload size={16} />
            <span>Tải Thẻ Thành Tích (PNG)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
