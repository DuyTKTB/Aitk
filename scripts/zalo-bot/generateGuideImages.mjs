/**
 * scripts/zalo-bot/generateGuideImages.mjs
 * ---------------------------------------------------------------------------
 * Tạo tự động 18 ảnh hướng dẫn trực quan chuẩn HD (PNG) bằng Playwright
 * cho toàn bộ 18 tài liệu tri thức ELEC AI để Bot Zalo gửi kèm qua `sendPhoto`.
 *
 * Chạy: node scripts/zalo-bot/generateGuideImages.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { KNOWLEDGE_DOCS, OFFICIAL_WEBSITE_URL } from './knowledgeBase.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.join(__dirname, 'cloud', 'guides');

fs.mkdirSync(OUT_DIR, { recursive: true });

function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CATEGORY_META = {
  classroom: { label: 'QUẢN LÝ LỚP HỌC', accent: '#00f0ff', accent2: '#3b82f6' },
  gvbm: { label: 'GIÁO VIÊN BỘ MÔN', accent: '#38bdf8', accent2: '#8b5cf6' },
  exam: { label: 'SOẠN ĐỀ & TRỘN ĐỀ', accent: '#22d3ee', accent2: '#6366f1' },
  omr: { label: 'CHẤM PHIẾU OMR A4', accent: '#10f5a0', accent2: '#06b6d4' },
  proctor: { label: 'GIÁM SÁT PHÒNG THI LIVE', accent: '#f43f5e', accent2: '#8b5cf6' },
  pricing: { label: 'BẢNG GIÁ & THANH TOÁN', accent: '#fbbf24', accent2: '#f97316' },
  credit: { label: 'HỆ THỐNG CREDIT AI', accent: '#a78bfa', accent2: '#06b6d4' },
  student: { label: 'HỌC SINH & CÔNG CỤ KHTN', accent: '#34d399', accent2: '#3b82f6' },
  account: { label: 'TÀI KHOẢN & XÁC THỰC', accent: '#60a5fa', accent2: '#8b5cf6' },
  troubleshooting: { label: 'XỬ LÝ SỰ CỐ NHANH', accent: '#fb7185', accent2: '#f59e0b' },
  about: { label: 'GIỚI THIỆU ELEC AI', accent: '#00f0ff', accent2: '#8b5cf6' },
};

/**
 * Sơ đồ giao diện trực quan riêng (Custom UI Wireframe Diagram) cho từng chủ đề
 * để giáo viên / học sinh nhìn ảnh là biết chính xác bấm vào đâu!
 */
function buildVisualDiagram(doc) {
  switch (doc.id) {
    case 'classroom-approval':
      return `
        <div class="wireframe">
          <div class="wf-bar">
            <span class="wf-crumb">Bảng điều khiển GV</span>
            <span class="wf-arrow">→</span>
            <span class="wf-crumb">Quản lý Lớp học</span>
            <span class="wf-arrow">→</span>
            <span class="wf-crumb active">Mở Chi tiết lớp</span>
          </div>
          <div class="wf-tabs">
            <span class="wf-tab">Tổng quan</span>
            <span class="wf-tab active">Học sinh <i class="wf-dot"></i></span>
            <span class="wf-tab">Đề thi</span>
            <span class="wf-tab">Bảng điểm &amp; AI</span>
            <span class="wf-tab">GV bộ môn</span>
            <span class="wf-tab wrong">Cài đặt ✕ Không ở đây</span>
          </div>
          <div class="wf-subtabs">
            <span class="wf-sub">Danh sách lớp</span>
            <span class="wf-sub active">Chờ duyệt vào lớp (Bấm vào đây)</span>
            <span class="wf-sub">Đơn xin thi lại</span>
          </div>
          <div class="wf-control-row">
            <div class="wf-checkbox-focus">
              <span class="wf-box unchecked"></span>
              <div>
                <div class="wf-check-label">Học sinh phải được duyệt mới vào lớp</div>
                <div class="wf-check-hint">BỎ TÍCH ô này để học sinh nhập Mã lớp / QR vào thẳng không cần duyệt</div>
              </div>
              <span class="wf-badge-cyan">BỎ TÍCH TẠI ĐÂY</span>
            </div>
            <div class="wf-btn-emerald">Duyệt tất cả (1 chạm)</div>
          </div>
        </div>`;

    case 'classroom-gvbm':
      return `
        <div class="wireframe">
          <div class="wf-flow-2">
            <div class="wf-flow-box">
              <div class="wf-flow-tag">PHÍA GV CHỦ NHIỆM (CHỦ LỚP)</div>
              <div class="wf-flow-path">Chi tiết lớp → Tab <b>GV bộ môn</b> → Chọn <b>Môn học (bắt buộc)</b> → Bấm <b>Tạo Key liên kết</b></div>
              <div class="wf-code-pill">KEY GVBM: GVBM-XXXX-XXXX</div>
            </div>
            <div class="wf-flow-sep">→</div>
            <div class="wf-flow-box highlight">
              <div class="wf-flow-tag cyan">PHÍA GIÁO VIÊN BỘ MÔN</div>
              <div class="wf-flow-path">Vào <b>Quản lý Lớp học</b> → Khu vực <b>Liên kết lớp GVBM</b> → Dán Key để dạy chung lớp</div>
              <div class="wf-warn-pill">KHÔNG dùng Mã lớp của học sinh</div>
            </div>
          </div>
        </div>`;

    case 'classroom-create-and-join':
      return `
        <div class="wireframe">
          <div class="wf-steps-strip">
            <div class="wf-mini-node active"><b>1. Tạo lớp mới</b><span>Tên lớp · Khối · Môn</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node"><b>2. Nạp danh sách</b><span>Excel / vnEdu / SMAS · Tự cấp SBD</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node active"><b>3. Chia sẻ lớp</b><span>Sao chép Mã lớp hoặc Mã QR</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node"><b>4. Tab Cài đặt</b><span>Đổi tên · Đổi mã · Xóa lớp</span></div>
          </div>
        </div>`;

    case 'classroom-retry-request':
      return `
        <div class="wireframe">
          <div class="wf-tabs">
            <span class="wf-tab">Tổng quan (Cảnh báo đỏ)</span>
            <span class="wf-tab active">Học sinh → Đơn xin thi lại</span>
            <span class="wf-tab">Lịch sử duyệt</span>
          </div>
          <div class="wf-control-row" style="margin-top:12px;">
            <div class="wf-checkbox-focus" style="flex:1;">
              <div>
                <div class="wf-check-label">Nguyễn Văn A · Đề kiểm tra 45 phút</div>
                <div class="wf-check-hint">Lý do: Mất kết nối mạng · Kèm ô nhập ghi chú của Thầy/Cô</div>
              </div>
            </div>
            <div class="wf-btn-emerald">Duyệt cho thi lại</div>
            <div class="wf-btn-rose">Từ chối</div>
          </div>
        </div>`;

    case 'exam-word-shuffle':
      return `
        <div class="wireframe">
          <div class="wf-steps-strip">
            <div class="wf-mini-node active"><b>File Word (.docx)</b><span>3 phần chuẩn GDPT 2018</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node"><b>Bóc tách tự động</b><span>Giữ OMML/LaTeX &amp; Ảnh</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node active"><b>Mô phỏng &amp; Đảo đề</b><span>Sinh mã đề 101, 102, 103, 104</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node emerald"><b>Xuất ZIP in A4</b><span>Đề + Đáp án + Phiếu soi</span></div>
          </div>
        </div>`;

    case 'exam-ai-autoexam':
      return `
        <div class="wireframe">
          <div class="wf-3col">
            <div class="wf-stat-box"><b>PHẦN I · 4,5 ĐIỂM</b><span>18 câu TN 4 lựa chọn (0,25đ/câu)</span></div>
            <div class="wf-stat-box cyan"><b>PHẦN II · 4,0 ĐIỂM</b><span>4 câu Đúng/Sai (0,1 / 0,25 / 0,5 / 1,0đ)</span></div>
            <div class="wf-stat-box violet"><b>PHẦN III · 1,5 ĐIỂM</b><span>6 câu Trả lời ngắn (0,25đ/câu)</span></div>
          </div>
          <div class="wf-bar" style="margin-top:10px;">
            <span class="wf-crumb active">AutoExam AI Studio</span>
            <span class="wf-crumb">Tách đề PDF/Ảnh OCR</span>
            <span class="wf-crumb">Lọc HS &lt; 5.0 giao phụ đạo</span>
            <span class="wf-crumb">Chat GV: Giáo án 5512 (.docx)</span>
          </div>
        </div>`;

    case 'omr-paper-grading':
      return `
        <div class="wireframe">
          <div class="wf-steps-strip">
            <div class="wf-mini-node active"><b>1. In phiếu A4 chuẩn</b><span>Có 4 dấu vuông định vị góc</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node"><b>2. Nhập đáp án mã đề</b><span>Hoặc lấy từ đề đã tạo</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node active"><b>3. Quét Camera / Ảnh</b><span>Đủ sáng · Thẳng giấy · Rõ 4 góc</span></div>
            <span class="wf-arrow">→</span>
            <div class="wf-mini-node emerald"><b>4. Chấm &amp; Xuất Excel</b><span>Tự khớp SBD + Bảng điểm</span></div>
          </div>
        </div>`;

    case 'live-proctor-anticheat':
      return `
        <div class="wireframe">
          <div class="wf-3col">
            <div class="wf-stat-box"><b>CHẾ ĐỘ CƠ BẢN</b><span>Toàn màn hình · Chặn Copy/Paste · Làm mờ khi rời tab</span></div>
            <div class="wf-stat-box cyan"><b>SIÊU CHẶT (LOCKDOWN)</b><span>Camera AI MediaPipe cục bộ + Giám sát Micro</span></div>
            <div class="wf-stat-box violet"><b>PHÒNG THI LIVE</b><span>Cảnh báo nhanh · Tạm dừng HS · Buộc nộp bài · CSV</span></div>
          </div>
        </div>`;

    case 'pricing-vip-free':
      return `
        <div class="wireframe">
          <div class="wf-3col">
            <div class="wf-stat-box"><b>GIÁO VIÊN FREE · 0Đ</b><span>1 lớp · 40 HS · 30 đề · 10 lần Word · 5 tờ OMR · 50 câu NH</span></div>
            <div class="wf-stat-box cyan"><b>GIÁO VIÊN VIP · 999.000Đ/NĂM</b><span>Không giới hạn lớp/Word/OMR · AI Tạo đề · LIVE Proctor · +800 Credit</span></div>
            <div class="wf-stat-box violet"><b>HỌC SINH VIP · 299.000Đ/NĂM</b><span>100% kho đề PRO/VIP · 99 tim/ngày · AI Doc Studio · +700 Credit</span></div>
          </div>
        </div>`;

    case 'payment-vietqr-key':
      return `
        <div class="wireframe">
          <div class="wf-flow-2">
            <div class="wf-flow-box highlight">
              <div class="wf-flow-tag cyan">CHUYỂN KHOẢN VIETQR TỰ ĐỘNG (15–30 GIÂY)</div>
              <div class="wf-flow-path">Ngân hàng: <b>MBBANK</b> · Chủ TK: <b>NGUYEN THE DUY</b></div>
              <div class="wf-code-pill">STK: 999988882010 · ND: ELECAI PRO &lt;Mã TK&gt;</div>
            </div>
            <div class="wf-flow-sep">HOẶC</div>
            <div class="wf-flow-box">
              <div class="wf-flow-tag">KÍCH HOẠT KEY PRO</div>
              <div class="wf-flow-path">Mục <b>Nâng cấp / Giáo viên PRO</b> → Dán Key → <b>Kích hoạt</b></div>
              <div class="wf-code-pill">KEY: PRO-XXXX-XXXX</div>
            </div>
          </div>
        </div>`;

    case 'credit-economics':
      return `
        <div class="wireframe">
          <div class="wf-3col">
            <div class="wf-stat-box cyan"><b>QUY ĐỔI MINH BẠCH</b><span>1 VNĐ = 1 Credit · Quà đăng ký +1.000 Credit (xác thực email)</span></div>
            <div class="wf-stat-box"><b>MỨC TRỪ TÁC VỤ AI</b><span>Chat: 100 · +Ảnh: 200 · DeepThink: 500 · Tạo đề: 1.000–3.000</span></div>
            <div class="wf-stat-box violet"><b>BẢO VỆ &amp; THƯỞNG NẠP</b><span>Tự hoàn 100% khi AI lỗi · Nạp 200k (+10%) · 500k (+20%)</span></div>
          </div>
        </div>`;

    default:
      return `
        <div class="wireframe">
          <div class="wf-bar">
            <span class="wf-crumb">ELEC Science AI</span>
            <span class="wf-arrow">→</span>
            <span class="wf-crumb active">${esc(doc.title)}</span>
            ${doc.command ? `<span class="wf-code-pill" style="margin-left:auto;">Lệnh nhanh: ${esc(doc.command)}</span>` : ''}
          </div>
        </div>`;
  }
}

function buildCardHtml(doc) {
  const cat = CATEGORY_META[doc.category] || CATEGORY_META.about;
  const stepsHtml = (doc.steps || [])
    .slice(0, 6)
    .map((step, i) => {
      const cleaned = step.replace(/^\s*(?:Bước\s+\d+:|•|\d+\.)\s*/i, '').trim();
      return `
        <div class="step-row">
          <div class="step-num">${String(i + 1).padStart(2, '0')}</div>
          <div class="step-text">${esc(cleaned)}</div>
        </div>`;
    })
    .join('');

  const notesHtml = (doc.notes || [])
    .slice(0, 3)
    .map(
      (n) => `
      <div class="note-row">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>${esc(n)}</span>
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 1200px;
      background: #030712;
      color: #eef6ff;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      position: relative;
      width: 1200px;
      padding: 36px 40px 32px;
      background:
        radial-gradient(640px circle at 10% 0%, ${cat.accent}24, transparent 60%),
        radial-gradient(640px circle at 92% 100%, ${cat.accent2}28, transparent 62%),
        linear-gradient(180deg, #060d1f 0%, #030712 100%);
      overflow: hidden;
    }
    .grid-bg {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(0,240,255,0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0,240,255,0.045) 1px, transparent 1px);
      background-size: 40px 40px;
      pointer-events: none;
    }
    .frame {
      position: relative;
      z-index: 2;
      border-radius: 26px;
      padding: 32px 34px 28px;
      background: rgba(10, 17, 36, 0.88);
      border: 1.5px solid ${cat.accent}55;
      box-shadow: 0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.09);
    }
    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 18px;
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 7px 14px;
      border-radius: 999px;
      background: ${cat.accent}18;
      border: 1px solid ${cat.accent}55;
      color: ${cat.accent};
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.1em;
    }
    .brand-pill svg { width: 18px; height: 18px; }
    .cmd-pill {
      padding: 7px 15px;
      border-radius: 10px;
      background: rgba(139, 92, 246, 0.16);
      border: 1px solid rgba(139, 92, 246, 0.45);
      color: #ddd6fe;
      font-family: Consolas, monospace;
      font-size: 14px;
      font-weight: 700;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 31px;
      line-height: 1.25;
      font-weight: 800;
      letter-spacing: -0.02em;
      background: linear-gradient(120deg, #ffffff 25%, #b2f5ff 70%, #c4b5fd 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .summary {
      margin: 0 0 20px;
      font-size: 16.5px;
      line-height: 1.5;
      color: #a4b8d8;
    }

    /* Wireframe box */
    .wireframe {
      padding: 18px 20px;
      border-radius: 18px;
      background: rgba(3, 8, 22, 0.9);
      border: 1px solid rgba(56, 189, 248, 0.28);
      margin-bottom: 22px;
    }
    .wf-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .wf-crumb {
      padding: 6px 12px; border-radius: 8px;
      background: rgba(30, 41, 70, 0.8); border: 1px solid rgba(148,163,184,0.22);
      font-size: 13.5px; font-weight: 600; color: #cbd5e1;
    }
    .wf-crumb.active {
      background: ${cat.accent}22; border-color: ${cat.accent}; color: #ffffff;
    }
    .wf-arrow { color: ${cat.accent}; font-weight: 900; font-size: 18px; }
    .wf-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; padding-bottom: 10px; border-bottom: 1px solid rgba(148,163,184,0.16); }
    .wf-tab {
      padding: 7px 13px; border-radius: 9px; font-size: 13.5px; font-weight: 600;
      background: rgba(15, 23, 46, 0.85); color: #94a3b8; border: 1px solid rgba(148,163,184,0.15);
      display: inline-flex; align-items: center; gap: 7px;
    }
    .wf-tab.active {
      background: linear-gradient(135deg, rgba(0,240,255,0.22), rgba(59,130,246,0.26));
      color: #ffffff; border-color: #00f0ff; box-shadow: 0 0 18px rgba(0,240,255,0.28);
    }
    .wf-tab.wrong {
      background: rgba(244, 63, 94, 0.14); color: #fda4af; border-color: rgba(244, 63, 94, 0.5);
    }
    .wf-dot { width: 8px; height: 8px; border-radius: 50%; background: #10f5a0; display: inline-block; }
    .wf-subtabs { display: flex; gap: 8px; margin-top: 12px; }
    .wf-sub {
      padding: 6px 13px; border-radius: 999px; font-size: 13px; font-weight: 600;
      background: rgba(15,23,46,0.8); color: #94a3b8; border: 1px solid rgba(148,163,184,0.18);
    }
    .wf-sub.active {
      background: rgba(16, 245, 160, 0.16); color: #bbf7d0; border-color: #10f5a0;
    }
    .wf-control-row {
      display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-top: 14px;
    }
    .wf-checkbox-focus {
      flex: 1; display: flex; align-items: center; gap: 14px; padding: 13px 16px; border-radius: 13px;
      background: rgba(0, 240, 255, 0.1); border: 1.5px solid #00f0ff;
    }
    .wf-box.unchecked {
      width: 24px; height: 24px; border-radius: 6px; flex-shrink: 0;
      border: 2.5px solid #00f0ff; background: rgba(3, 8, 22, 0.9);
    }
    .wf-check-label { font-size: 15.5px; font-weight: 800; color: #ffffff; }
    .wf-check-hint { font-size: 13px; color: #bae6fd; margin-top: 2px; }
    .wf-badge-cyan {
      padding: 5px 11px; border-radius: 8px; background: #00f0ff; color: #030712;
      font-size: 12px; font-weight: 900; letter-spacing: 0.05em; white-space: nowrap;
    }
    .wf-btn-emerald {
      padding: 11px 16px; border-radius: 11px; font-size: 13.5px; font-weight: 800; white-space: nowrap;
      background: linear-gradient(135deg, #10b981, #06b6d4); color: #030712;
    }
    .wf-btn-rose {
      padding: 11px 16px; border-radius: 11px; font-size: 13.5px; font-weight: 800; white-space: nowrap;
      background: rgba(244,63,94,0.2); border: 1px solid rgba(244,63,94,0.6); color: #fecdd3;
    }
    .wf-flow-2 { display: flex; align-items: stretch; gap: 14px; }
    .wf-flow-box {
      flex: 1; padding: 14px 16px; border-radius: 14px;
      background: rgba(15,23,46,0.85); border: 1px solid rgba(148,163,184,0.22);
    }
    .wf-flow-box.highlight { border-color: #00f0ff; background: rgba(0,240,255,0.08); }
    .wf-flow-tag { font-size: 11.5px; font-weight: 800; letter-spacing: 0.08em; color: #94a3b8; margin-bottom: 6px; }
    .wf-flow-tag.cyan { color: #00f0ff; }
    .wf-flow-path { font-size: 14.5px; line-height: 1.45; color: #e2e8f0; }
    .wf-flow-sep { display: flex; align-items: center; font-weight: 900; color: #00f0ff; font-size: 18px; }
    .wf-code-pill {
      display: inline-block; margin-top: 8px; padding: 5px 11px; border-radius: 8px;
      background: rgba(3,8,22,0.9); border: 1px solid rgba(0,240,255,0.4);
      font-family: Consolas, monospace; font-size: 13px; font-weight: 700; color: #a5f3fc;
    }
    .wf-warn-pill {
      display: inline-block; margin-top: 8px; padding: 5px 11px; border-radius: 8px;
      background: rgba(244,63,94,0.16); border: 1px solid rgba(244,63,94,0.55);
      font-size: 13px; font-weight: 800; color: #fda4af;
    }
    .wf-steps-strip { display: flex; align-items: stretch; gap: 10px; }
    .wf-mini-node {
      flex: 1; padding: 12px 13px; border-radius: 12px;
      background: rgba(15,23,46,0.85); border: 1px solid rgba(148,163,184,0.22);
      display: flex; flex-direction: column; gap: 4px;
    }
    .wf-mini-node.active { border-color: #00f0ff; background: rgba(0,240,255,0.09); }
    .wf-mini-node.emerald { border-color: #10f5a0; background: rgba(16,245,160,0.09); }
    .wf-mini-node b { font-size: 14px; color: #ffffff; }
    .wf-mini-node span { font-size: 12.5px; color: #94a3b8; }
    .wf-3col { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .wf-stat-box {
      padding: 13px 14px; border-radius: 13px;
      background: rgba(15,23,46,0.85); border: 1px solid rgba(148,163,184,0.22);
      display: flex; flex-direction: column; gap: 5px;
    }
    .wf-stat-box.cyan { border-color: #00f0ff; background: rgba(0,240,255,0.09); }
    .wf-stat-box.violet { border-color: #a78bfa; background: rgba(139,92,246,0.1); }
    .wf-stat-box b { font-size: 13.5px; color: #ffffff; letter-spacing: 0.03em; }
    .wf-stat-box span { font-size: 13px; color: #cbd5e1; line-height: 1.4; }

    /* Step list */
    .steps-grid { display: flex; flex-direction: column; gap: 11px; margin-bottom: 18px; }
    .step-row {
      display: flex; align-items: flex-start; gap: 14px;
      padding: 13px 16px; border-radius: 14px;
      background: rgba(15, 24, 48, 0.78);
      border: 1px solid rgba(56, 189, 248, 0.16);
    }
    .step-num {
      width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
      display: grid; place-items: center;
      background: linear-gradient(135deg, ${cat.accent}, ${cat.accent2});
      color: #030712; font-family: Consolas, monospace; font-size: 14px; font-weight: 900;
    }
    .step-text { font-size: 16px; line-height: 1.48; color: #f1f7ff; font-weight: 500; }

    /* Notes */
    .notes-box {
      display: flex; flex-direction: column; gap: 8px;
      padding: 14px 16px; border-radius: 14px;
      background: rgba(251, 191, 36, 0.08);
      border: 1px solid rgba(251, 191, 36, 0.34);
      margin-bottom: 18px;
    }
    .note-row {
      display: flex; align-items: flex-start; gap: 10px;
      font-size: 14.5px; line-height: 1.45; color: #fde68a;
    }
    .note-row svg { width: 18px; height: 18px; flex-shrink: 0; margin-top: 2px; color: #fbbf24; }

    /* Footer */
    .footer {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 14px; border-top: 1px solid rgba(148,163,184,0.16);
      font-size: 13.5px; color: #8ea4c8;
    }
    .footer strong { color: #eef6ff; }
    .footer-right { font-family: Consolas, monospace; color: ${cat.accent}; font-weight: 700; }
  </style>
</head>
<body>
  <div class="canvas" id="cardRoot">
    <div class="grid-bg"></div>
    <div class="frame">
      <div class="top-bar">
        <div class="brand-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
          <span>ELEC AI GUIDE · ${esc(cat.label)}</span>
        </div>
        <div class="cmd-pill">${esc(doc.command ? `Lệnh Zalo: ${doc.command}` : 'HƯỚNG DẪN CHÍNH THỨC')}</div>
      </div>

      <h1>${esc(doc.title)}</h1>
      <p class="summary">${esc(doc.summary)}</p>

      ${buildVisualDiagram(doc)}

      <div class="steps-grid">${stepsHtml}</div>

      ${notesHtml ? `<div class="notes-box">${notesHtml}</div>` : ''}

      <div class="footer">
        <div><strong>Bot Elec AI v2.0</strong> · Hướng dẫn trực quan chuẩn mã nguồn ELEC Science AI</div>
        <div class="footer-right">${esc(OFFICIAL_WEBSITE_URL)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1.5 });
  const page = await context.newPage();

  let generated = 0;
  for (const doc of KNOWLEDGE_DOCS) {
    const html = buildCardHtml(doc);
    await page.setContent(html, { waitUntil: 'load' });
    const root = page.locator('#cardRoot');
    const outPath = path.join(OUT_DIR, `${doc.id}.png`);
    await root.screenshot({ path: outPath, type: 'png' });
    const stat = fs.statSync(outPath);
    generated += 1;
    console.log(`[${String(generated).padStart(2, '0')}/${KNOWLEDGE_DOCS.length}] ${doc.id}.png (${Math.round(stat.size / 1024)} KB)`);
  }

  await browser.close();
  console.log(`\nDone! Generated ${generated} visual guide PNGs in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
