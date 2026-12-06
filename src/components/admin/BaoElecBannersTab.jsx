/* ============================================================
   BaoElecBannersTab.jsx — Quản trị 3 Banner Full-Ảnh Báo ELEC AI
   ------------------------------------------------------------
   • Chỉnh sửa realtime 3 vị trí: Trên cùng (ngang), Dọc Trái, Dọc Phải
   • Hỗ trợ dán URL ảnh hoặc Tải ảnh trực tiếp từ máy (tự nén WebP gọn nhẹ)
   • Lưu vào Firestore `siteConfig/baoelec_banners`, đồng bộ ngay lên /baoelec/
   ============================================================ */

import { useEffect, useState } from 'react';
import {
  DEFAULT_BAOELEC_BANNERS,
  formatVnDateTime,
  normalizeBaoElecBanners,
  resolveBaoElecMediaUrl,
  saveBaoElecBanners,
  subscribeBaoElecBanners,
} from '../../lib/baoelecCmsService.js';
import { friendlyError } from './adminUtils.js';

const SLOTS = [
  {
    key: 'top',
    title: 'Banner Trên cùng (Leaderboard ngang)',
    badge: 'Tỉ lệ gợi ý 1200 × 110 px',
    minH: 64,
    maxH: 220,
    maxUploadW: 1400,
    maxUploadH: 360,
    previewStyle: (h) => ({ width: '100%', height: `${Math.min(h, 160)}px`, borderRadius: 14 }),
  },
  {
    key: 'left',
    title: 'Banner Dọc Trái (Cố định màn hình ≥ 1200px)',
    badge: 'Tỉ lệ gợi ý 320 × 920 px (dọc)',
    minH: 220,
    maxH: 640,
    maxUploadW: 480,
    maxUploadH: 1200,
    previewStyle: (h) => ({ width: '164px', height: `${Math.min(h, 360)}px`, borderRadius: 16, margin: '0 auto' }),
  },
  {
    key: 'right',
    title: 'Banner Dọc Phải (Cố định màn hình ≥ 1200px)',
    badge: 'Tỉ lệ gợi ý 320 × 920 px (dọc)',
    minH: 220,
    maxH: 640,
    maxUploadW: 480,
    maxUploadH: 1200,
    previewStyle: (h) => ({ width: '164px', height: `${Math.min(h, 360)}px`, borderRadius: 16, margin: '0 auto' }),
  },
];

function compressImageToDataUrl(file, maxW, maxH) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Chưa chọn tệp ảnh.'));
    if (file.type === 'image/svg+xml' && file.size <= 180 * 1024) {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Không đọc được ảnh SVG.'));
      reader.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxW / w, maxH / h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL('image/webp', 0.86);
        if (!out.startsWith('data:image/webp')) {
          out = canvas.toDataURL('image/jpeg', 0.85);
        }
        if (out.length > 340 * 1024) {
          out = canvas.toDataURL('image/jpeg', 0.72);
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function BaoElecBannersTab({ adminUser, toast }) {
  const [form, setForm] = useState(() => normalizeBaoElecBanners({}));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');

  useEffect(() => {
    const unsub = subscribeBaoElecBanners(
      (cfg) => {
        setForm((prev) => (dirty ? prev : cfg));
      },
      (err) => {
        toast?.error(`Không tải được cấu hình banner: ${friendlyError(err)}`);
      }
    );
    return () => unsub?.();
  }, [dirty, toast]);

  const updateSlot = (slotKey, patch) => {
    setDirty(true);
    setForm((prev) => ({
      ...prev,
      [slotKey]: {
        ...(prev[slotKey] || DEFAULT_BAOELEC_BANNERS[slotKey]),
        ...patch,
      },
    }));
  };

  const handleUploadFile = async (slot, file) => {
    if (!file) return;
    setUploadingKey(slot.key);
    try {
      const dataUrl = await compressImageToDataUrl(file, slot.maxUploadW, slot.maxUploadH);
      updateSlot(slot.key, { imageUrl: dataUrl });
      toast?.success(`Đã nạp ảnh cho ${slot.title}. Bấm "Lưu & Xuất bản" để áp dụng.`);
    } catch (err) {
      toast?.error(friendlyError(err));
    } finally {
      setUploadingKey('');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveBaoElecBanners(form, adminUser);
      setForm(normalizeBaoElecBanners(saved));
      setDirty(false);
      toast?.success('Đã lưu & xuất bản Banner Full-Ảnh realtime lên Báo ELEC AI!');
    } catch (err) {
      toast?.error(`Lưu banner thất bại: ${friendlyError(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDirty(true);
    setForm(normalizeBaoElecBanners(DEFAULT_BAOELEC_BANNERS));
    toast?.info('Đã khôi phục bộ ảnh mặc định — bấm "Lưu & Xuất bản" để cập nhật lên Cloud.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Thanh hành động trên cùng */}
      <div className="becms-card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
            Quản lý Banner Quảng Cáo Full-Ảnh (Trên cùng · Trái · Phải)
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
            Hiển thị hoàn toàn bằng ảnh tràn viền (không chữ thừa bên dưới). Mọi thay đổi đồng bộ ngay lên <code>/baoelec/</code>.
            {form.updatedAtMs ? ` · Cập nhật gần nhất: ${formatVnDateTime(form.updatedAtMs)}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="becms-btn" onClick={handleResetDefaults} disabled={saving}>
            Khôi phục mặc định
          </button>
          <a href="/baoelec/" target="_blank" rel="noopener noreferrer" className="becms-btn">
            Xem trực tiếp ↗
          </a>
          <button type="button" className="becms-btn pri" onClick={handleSave} disabled={saving}>
            {saving ? 'Đang lưu...' : dirty ? 'Lưu & Xuất bản Banner *' : 'Lưu & Xuất bản Banner'}
          </button>
        </div>
      </div>

      {/* 3 thẻ cấu hình banner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        {SLOTS.map((slot) => {
          const data = form[slot.key] || DEFAULT_BAOELEC_BANNERS[slot.key];
          const previewSrc = resolveBaoElecMediaUrl(data.imageUrl);
          return (
            <div
              key={slot.key}
              className="becms-card"
              style={{
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                gridColumn: slot.key === 'top' ? '1 / -1' : undefined,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{slot.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: 2 }}>{slot.badge}</div>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.enabled)}
                    onChange={(e) => updateSlot(slot.key, { enabled: e.target.checked })}
                  />
                  <span>{data.enabled ? 'Đang bật hiển thị' : 'Đang ẩn'}</span>
                </label>
              </div>

              {/* Xem trước ảnh full-bleed */}
              <div style={{ background: '#f1f5f9', borderRadius: 14, padding: 12, border: '1px dashed #cbd5e1' }}>
                <div
                  style={{
                    ...slot.previewStyle(data.height),
                    overflow: 'hidden',
                    background: '#0f172a',
                    boxShadow: '0 12px 26px -14px rgba(15,23,42,0.45)',
                    opacity: data.enabled ? 1 : 0.4,
                    position: 'relative',
                  }}
                >
                  <img
                    src={previewSrc}
                    alt={data.alt || slot.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_BAOELEC_BANNERS[slot.key].imageUrl;
                    }}
                  />
                </div>
              </div>

              {/* Upload ảnh từ máy hoặc dán URL */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <div className="becms-field-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>URL ảnh Banner (hoặc tải ảnh từ máy)</span>
                    <label className="becms-btn sm" style={{ cursor: 'pointer', margin: 0 }}>
                      {uploadingKey === slot.key ? 'Đang nén ảnh...' : '📁 Tải ảnh từ máy'}
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadFile(slot, file);
                        }}
                      />
                    </label>
                  </div>
                  <input
                    className="becms-input"
                    placeholder="https://... hoặc /baoelec/assets/images/..."
                    value={data.imageUrl || ''}
                    onChange={(e) => updateSlot(slot.key, { imageUrl: e.target.value })}
                  />
                </div>

                <div>
                  <div className="becms-field-label"><span>Link đích khi người đọc bấm vào banner</span></div>
                  <input
                    className="becms-input"
                    placeholder="https://www.elecai.id.vn/#virtual-exams"
                    value={data.href || ''}
                    onChange={(e) => updateSlot(slot.key, { href: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div className="becms-field-label"><span>Chiều cao hiển thị ({data.height}px)</span></div>
                    <input
                      type="range"
                      min={slot.minH}
                      max={slot.maxH}
                      step={4}
                      value={data.height}
                      onChange={(e) => updateSlot(slot.key, { height: Number(e.target.value) })}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <div className="becms-field-label"><span>Mô tả ảnh (Alt SEO)</span></div>
                    <input
                      className="becms-input"
                      placeholder="Mô tả ngắn nội dung banner"
                      value={data.alt || ''}
                      onChange={(e) => updateSlot(slot.key, { alt: e.target.value })}
                    />
                  </div>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: '#475569', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.openInNewTab)}
                    onChange={(e) => updateSlot(slot.key, { openInNewTab: e.target.checked })}
                  />
                  <span>Mở liên kết trong tab mới (<code>target="_blank"</code>)</span>
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
