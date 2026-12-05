/* ============================================================
   PromoImageBanner.jsx — Bìa quảng cáo bằng ảnh toàn chiều ngang
   - Quản trị tự do trong Admin -> Cài đặt hệ thống (tải ảnh / dán URL / đổi link / chiều cao / phạm vi)
   - Hiển thị ngay dưới thanh điều hướng, tự co giãn cùng thanh ELEC AI Agent
   ============================================================ */

import { useState } from 'react';
import { useSettings } from '../contexts/SettingsContext.jsx';

export default function PromoImageBanner({ page = 'home', previewOverride = null }) {
  const { settings } = useSettings();
  const cfg = previewOverride || settings || {};
  const [dismissed, setDismissed] = useState(false);

  const enabled = cfg.promoBannerEnabled !== false;
  const imgSrc = String(cfg.promoBannerImage || '').trim();
  const scope = cfg.promoBannerScope || 'all';
  const link = String(cfg.promoBannerLink || '').trim();
  const alt = String(cfg.promoBannerAlt || 'Bìa quảng cáo ELEC AI').trim();
  const heightPx = Math.min(320, Math.max(64, Number(cfg.promoBannerHeight) || 126));
  const fit = cfg.promoBannerFit === 'contain' ? 'contain' : 'cover';
  const dismissible = cfg.promoBannerDismissible !== false;

  if (!enabled || !imgSrc) return null;
  if (!previewOverride && dismissed) return null;
  if (!previewOverride && scope === 'home' && page !== 'home') return null;

  const isExternal = /^https?:\/\//i.test(link);
  const href = link
    ? (isExternal ? link : (link.startsWith('#') || link.startsWith('/') ? link : `#${link}`))
    : null;

  const imgEl = (
    <img
      src={imgSrc}
      alt={alt}
      loading="eager"
      draggable={false}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: fit,
        objectPosition: 'center',
      }}
    />
  );

  return (
    <div
      className="elec-promo-banner-wrap"
      style={{
        width: '100%',
        padding: previewOverride ? '0' : '12px clamp(14px, 2.2vw, 34px) 0',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="elec-promo-banner-card"
        style={{
          position: 'relative',
          width: '100%',
          height: `clamp(76px, 14vw, ${heightPx}px)`,
          borderRadius: 18,
          overflow: 'hidden',
          border: '1px solid rgba(37, 99, 235, 0.16)',
          background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 55%, #0ea5e9 100%)',
          boxShadow: '0 14px 32px -18px rgba(15, 23, 42, 0.28)',
        }}
      >
        {href ? (
          <a
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            title={alt}
            style={{ display: 'block', width: '100%', height: '100%' }}
          >
            {imgEl}
          </a>
        ) : (
          imgEl
        )}

        {dismissible && !previewOverride && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDismissed(true);
            }}
            aria-label="Đóng bìa quảng cáo"
            title="Ẩn bìa quảng cáo"
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 3,
              width: 26,
              height: 26,
              borderRadius: 999,
              border: '1px solid rgba(255, 255, 255, 0.35)',
              background: 'rgba(15, 23, 42, 0.56)',
              color: '#ffffff',
              backdropFilter: 'blur(6px)',
              display: 'grid',
              placeItems: 'center',
              fontSize: 15,
              fontWeight: 700,
              lineHeight: 1,
              cursor: 'pointer',
            }}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
