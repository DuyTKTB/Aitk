/* ============================================================
   AiMindmapCard.jsx — Sơ đồ tư duy tương tác ngay trong khung chat AI
   ------------------------------------------------------------
   • Parse thông minh cả JSON lẫn dạng gạch đầu dòng trong khối ```mindmap
   • Hiển thị trực quan gọn gàng trong Sidebar & phóng to toàn màn hình (SVG ngang)
   • Hỗ trợ xuất file SVG chất lượng cao để học sinh lưu ôn thi
   ============================================================ */

import { useMemo, useState } from 'react';
import MathText from './MathText.jsx';

const BRANCH_PALETTE = [
  '#2563eb',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#dc2626',
  '#0284c7',
];

function parseMindmapCode(raw = '') {
  const txt = String(raw || '').trim();
  if (!txt) return null;

  /* 1. Ưu tiên JSON chuẩn */
  try {
    const start = txt.indexOf('{');
    const end = txt.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const parsed = JSON.parse(txt.slice(start, end + 1));
      if (parsed && Array.isArray(parsed.branches) && parsed.branches.length > 0) {
        return {
          title: String(parsed.title || 'Sơ đồ tư duy').trim(),
          branches: parsed.branches
            .filter((b) => b && (b.label || b.title))
            .map((b, i) => ({
              label: String(b.label || b.title).trim(),
              color: b.color || BRANCH_PALETTE[i % BRANCH_PALETTE.length],
              items: Array.isArray(b.items)
                ? b.items.map((x) => String(x || '').trim()).filter(Boolean)
                : Array.isArray(b.children)
                  ? b.children.map((x) => String(x || '').trim()).filter(Boolean)
                  : [],
            })),
        };
      }
    }
  } catch { /* fallback to outline parser */ }

  /* 2. Dự phòng: parse dạng danh sách thụt lề (# Tiêu đề, - Nhánh, -- Ý con) */
  const lines = txt.split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.trim());
  let title = 'Sơ đồ tư duy';
  const branches = [];
  let curBranch = null;

  for (const line of lines) {
    const t = line.trim();
    if (/^#\s+/.test(t)) {
      title = t.replace(/^#+\s+/, '').trim();
    } else if (/^##\s+/.test(t) || (!/^\s{2,}/.test(line) && /^[-*•\d.]+\s+/.test(t) && !curBranch)) {
      curBranch = {
        label: t.replace(/^(?:##+|[-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '').trim(),
        color: BRANCH_PALETTE[branches.length % BRANCH_PALETTE.length],
        items: [],
      };
      branches.push(curBranch);
    } else if (/^\s{2,}[-*•]/.test(line) || (curBranch && /^[-*•]\s+/.test(t))) {
      const item = t.replace(/^[-*•]\s+/, '').trim();
      if (item && curBranch) curBranch.items.push(item);
    } else if (/^\d+[.)]\s+/.test(t)) {
      curBranch = {
        label: t.replace(/^\d+[.)]\s+/, '').replace(/\*\*/g, '').trim(),
        color: BRANCH_PALETTE[branches.length % BRANCH_PALETTE.length],
        items: [],
      };
      branches.push(curBranch);
    }
  }

  if (!branches.length) return null;
  return { title, branches };
}

function escapeXml(s = '') {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildExportSvg(data) {
  const branches = data.branches || [];
  const rowH = 128;
  const H = Math.max(360, branches.length * rowH + 60);
  const W = 1040;
  const cx = 175;
  const cy = H / 2;

  const nodesSvg = branches.map((b, i) => {
    const by = 60 + i * rowH + 36;
    const itemsSvg = (b.items || []).slice(0, 4).map((it, k) => {
      const clean = it.replace(/\$/g, '').slice(0, 62);
      return `<text x="580" y="${by - 20 + k * 21}" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#334155">• ${escapeXml(clean)}</text>`;
    }).join('');
    return `
      <path d="M ${cx + 120} ${cy} C ${cx + 210} ${cy}, 320 ${by}, 360 ${by}" fill="none" stroke="${b.color}" stroke-width="3" opacity="0.85"/>
      <rect x="360" y="${by - 24}" width="200" height="48" rx="14" fill="${b.color}" />
      <text x="460" y="${by + 5}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13.5" font-weight="800" fill="#ffffff">${escapeXml(b.label.slice(0, 26))}</text>
      <rect x="568" y="${by - 40}" width="444" height="92" rx="14" fill="#ffffff" stroke="${b.color}" stroke-opacity="0.35" stroke-width="1.5"/>
      ${itemsSvg}
    `;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" rx="20" fill="#f8fafc"/>
    ${nodesSvg}
    <rect x="28" y="${cy - 36}" width="268" height="72" rx="20" fill="#1d4ed8"/>
    <text x="162" y="${cy + 5}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="900" fill="#ffffff">${escapeXml(data.title.slice(0, 32))}</text>
  </svg>`;
}

export default function AiMindmapCard({ code }) {
  const data = useMemo(() => parseMindmapCode(code), [code]);
  const [collapsed, setCollapsed] = useState({});
  const [expandedModal, setExpandedModal] = useState(false);

  if (!data) {
    return (
      <pre className="ds-code-block" data-lang="mindmap">
        <code>{code}</code>
      </pre>
    );
  }

  const toggleBranch = (i) => {
    setCollapsed((prev) => ({ ...prev, [i]: !prev[i] }));
  };

  const handleDownloadSvg = () => {
    try {
      const svgStr = buildExportSvg(data);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `so-do-tu-duy-elec-ai.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { /* ignore */ }
  };

  const renderTree = (isWide = false) => (
    <div className={`amm-canvas ${isWide ? 'is-wide' : ''}`}>
      <div className="amm-root-node">
        <span className="amm-root-kicker">SƠ ĐỒ TƯ DUY ELEC AI</span>
        <strong><MathText as="span">{data.title}</MathText></strong>
      </div>

      <div className={`amm-branches ${isWide ? 'is-grid' : ''}`}>
        {data.branches.map((br, i) => {
          const isClosed = Boolean(collapsed[i]) && !isWide;
          return (
            <div key={i} className="amm-branch" style={{ '--amm-c': br.color }}>
              <button
                type="button"
                className="amm-branch-head"
                onClick={() => !isWide && toggleBranch(i)}
              >
                <span className="amm-branch-dot" />
                <span className="amm-branch-title">
                  <MathText as="span">{br.label}</MathText>
                </span>
                {!isWide && (
                  <span className="amm-branch-toggle">{isClosed ? '+' : '−'}</span>
                )}
              </button>
              {!isClosed && br.items.length > 0 && (
                <ul className="amm-leaf-list">
                  {br.items.map((it, k) => (
                    <li key={k} className="amm-leaf-item">
                      <MathText as="span">{it}</MathText>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <div className="amm-card">
        <div className="amm-toolbar">
          <span className="amm-toolbar-title">Sơ đồ tư duy trực quan ({data.branches.length} nhánh)</span>
          <div className="amm-toolbar-acts">
            <button type="button" className="amm-tb-btn" onClick={handleDownloadSvg} title="Tải sơ đồ dạng SVG sắc nét">
              ⬇ Tải SVG
            </button>
            <button type="button" className="amm-tb-btn is-pri" onClick={() => setExpandedModal(true)} title="Phóng to toàn màn hình">
              🔍 Phóng to
            </button>
          </div>
        </div>
        {renderTree(false)}
      </div>

      {expandedModal && (
        <div className="amm-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setExpandedModal(false)}>
          <div className="amm-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="amm-modal-head">
              <strong>Sơ đồ tư duy: {data.title}</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="amm-tb-btn" onClick={handleDownloadSvg}>⬇ Tải SVG</button>
                <button type="button" className="amm-tb-btn" onClick={() => setExpandedModal(false)}>✕ Đóng</button>
              </div>
            </div>
            <div className="amm-modal-body">
              {renderTree(true)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
