/* ============================================================
   QuestionIllustration.jsx — Ảnh & Sơ đồ Minh họa Khoa học KHTN
   ------------------------------------------------------------
   Hiển thị minh họa trực quan chuẩn đề thi GDPT 2026 cho mỗi câu hỏi:
   • Ảnh Infographic / Sơ đồ thực tế từ /img/knowledge/ (có phóng to)
   • 16 sơ đồ vector SVG sắc nét theo chuyên đề Hóa – Lý – Sinh
   • Tự động thích ứng Light / Dark Mode & Mobile
   ============================================================ */

import { useState } from 'react';

function renderScienceSvg(svgKey, label = '') {
  switch (svgKey) {
    /* ── HÓA HỌC ── */
    case 'chem-atom':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Mô hình cấu tạo nguyên tử'}>
          <defs>
            <radialGradient id="nucG" cx="40%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#be123c" />
            </radialGradient>
          </defs>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(110,85)">
            <circle r="68" fill="none" stroke="#93c5fd" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle r="46" fill="none" stroke="#3b82f6" strokeWidth="1.8" />
            <circle r="26" fill="none" stroke="#1d4ed8" strokeWidth="1.8" />
            <circle r="13" fill="url(#nucG)" />
            <text y="4" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="800">+Z</text>
            <circle cx="26" cy="0" r="4.5" fill="#0284c7" />
            <circle cx="-26" cy="0" r="4.5" fill="#0284c7" />
            <circle cx="0" cy="-46" r="4.5" fill="#2563eb" />
            <circle cx="46" cy="0" r="4.5" fill="#2563eb" />
            <circle cx="-46" cy="0" r="4.5" fill="#2563eb" />
            <circle cx="0" cy="46" r="4.5" fill="#2563eb" />
            <circle cx="54" cy="-42" r="4.5" fill="#6366f1" />
          </g>
          <g transform="translate(208,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12.5" fontWeight="800">Mô hình lớp vỏ &amp; Hạt nhân</text>
            <text y="34" fill="#be123c" fontSize="11.5" fontWeight="700">• Hạt nhân: Z proton (+) &amp; N neutron</text>
            <text y="54" fill="#1d4ed8" fontSize="11.5" fontWeight="700">• Lớp vỏ: Z electron (−) xếp theo lớp K, L, M</text>
            <rect y="68" width="194" height="44" rx="10" fill="rgba(37,99,235,0.08)" stroke="#93c5fd" />
            <text x="12" y="86" fill="#1e3a8a" fontSize="11.5" fontWeight="800">Số khối: A = Z + N</text>
            <text x="12" y="103" fill="#334155" fontSize="11" fontWeight="600">Tổng hạt = 2Z + N (Hạt mang điện = 2Z)</text>
          </g>
        </svg>
      );

    case 'chem-periodic':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Quy luật biến đổi bảng tuần hoàn'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(22,22)" fontFamily="system-ui, sans-serif">
            <rect x="0" y="24" width="176" height="96" rx="12" fill="#eff6ff" stroke="#60a5fa" strokeWidth="1.5" />
            <line x1="20" y1="14" x2="160" y2="14" stroke="#2563eb" strokeWidth="2.5" />
            <polygon points="160,9 170,14 160,19" fill="#2563eb" />
            <text x="90" y="9" textAnchor="middle" fill="#1d4ed8" fontSize="10" fontWeight="800">Chu kì: r giảm · χ tăng · Phi kim tăng</text>
            <line x1="188" y1="30" x2="188" y2="112" stroke="#059669" strokeWidth="2.5" />
            <polygon points="183,112 188,122 193,112" fill="#059669" />
            <text x="20" y="52" fill="#1e40af" fontSize="11" fontWeight="800">IA · IIA</text>
            <text x="20" y="70" fill="#475569" fontSize="10.5">Kim loại mạnh</text>
            <text x="112" y="52" fill="#dc2626" fontSize="11" fontWeight="800">VIA · VIIA</text>
            <text x="108" y="70" fill="#475569" fontSize="10.5">Phi kim mạnh (F)</text>
            <rect x="16" y="84" width="144" height="24" rx="7" fill="#ffffff" stroke="#bfdbfe" />
            <text x="88" y="100" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700">Oxide: R₂Oₙ · Khí H: RH₈₋ₙ</text>
          </g>
          <g transform="translate(228,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12.5" fontWeight="800">Biến đổi theo Nhóm A (↓)</text>
            <text y="34" fill="#047857" fontSize="11.5" fontWeight="700">• Bán kính nguyên tử r tăng</text>
            <text y="54" fill="#047857" fontSize="11.5" fontWeight="700">• Tính kim loại &amp; base tăng</text>
            <text y="74" fill="#dc2626" fontSize="11.5" fontWeight="700">• Độ âm điện χ &amp; phi kim giảm</text>
            <text y="98" fill="#475569" fontSize="10.5">Số STT chu kì = số lớp e</text>
            <text y="114" fill="#475569" fontSize="10.5">STT nhóm A = số e lớp ngoài cùng</text>
          </g>
        </svg>
      );

    case 'chem-enthalpy':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Biểu đồ biến thiên Enthalpy'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          {/* Tỏa nhiệt */}
          <g transform="translate(22,20)" fontFamily="system-ui, sans-serif">
            <text x="82" y="12" textAnchor="middle" fill="#dc2626" fontSize="11.5" fontWeight="800">Phản ứng tỏa nhiệt (ΔrH &lt; 0)</text>
            <line x1="18" y1="24" x2="18" y2="122" stroke="#64748b" strokeWidth="1.5" />
            <line x1="18" y1="122" x2="170" y2="122" stroke="#64748b" strokeWidth="1.5" />
            <line x1="28" y1="48" x2="76" y2="48" stroke="#2563eb" strokeWidth="3" />
            <line x1="108" y1="98" x2="160" y2="98" stroke="#dc2626" strokeWidth="3" />
            <path d="M 76 48 Q 92 26 108 98" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="3 3" />
            <line x1="92" y1="50" x2="92" y2="94" stroke="#dc2626" strokeWidth="2" />
            <polygon points="88,92 92,99 96,92" fill="#dc2626" />
            <text x="52" y="42" textAnchor="middle" fill="#1d4ed8" fontSize="9.5" fontWeight="700">Chất đầu</text>
            <text x="134" y="112" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="700">Sản phẩm</text>
            <text x="108" y="76" fill="#dc2626" fontSize="10" fontWeight="800">ΔrH &lt; 0</text>
          </g>
          {/* Thu nhiệt */}
          <g transform="translate(220,20)" fontFamily="system-ui, sans-serif">
            <text x="82" y="12" textAnchor="middle" fill="#0284c7" fontSize="11.5" fontWeight="800">Phản ứng thu nhiệt (ΔrH &gt; 0)</text>
            <line x1="18" y1="24" x2="18" y2="122" stroke="#64748b" strokeWidth="1.5" />
            <line x1="18" y1="122" x2="170" y2="122" stroke="#64748b" strokeWidth="1.5" />
            <line x1="28" y1="98" x2="76" y2="98" stroke="#2563eb" strokeWidth="3" />
            <line x1="108" y1="48" x2="160" y2="48" stroke="#0284c7" strokeWidth="3" />
            <path d="M 76 98 Q 92 34 108 48" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="3 3" />
            <line x1="92" y1="96" x2="92" y2="52" stroke="#0284c7" strokeWidth="2" />
            <polygon points="88,54 92,47 96,54" fill="#0284c7" />
            <text x="52" y="112" textAnchor="middle" fill="#1d4ed8" fontSize="9.5" fontWeight="700">Chất đầu</text>
            <text x="134" y="42" textAnchor="middle" fill="#0284c7" fontSize="9.5" fontWeight="700">Sản phẩm</text>
            <text x="108" y="78" fill="#0284c7" fontSize="10" fontWeight="800">ΔrH &gt; 0</text>
          </g>
        </svg>
      );

    case 'chem-ester':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ phản ứng Ester - Lipid'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(18,22)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Cơ chế Ester hóa &amp; Xà phòng hóa (RCOOR&apos;)</text>
            <rect x="0" y="24" width="112" height="44" rx="10" fill="#dbeafe" stroke="#3b82f6" />
            <text x="56" y="44" textAnchor="middle" fill="#1e3a8a" fontSize="12" fontWeight="800">R–COO–R&apos;</text>
            <text x="56" y="59" textAnchor="middle" fill="#3b82f6" fontSize="9.5" fontWeight="700">Ester mạch hở</text>

            <line x1="118" y1="46" x2="188" y2="46" stroke="#2563eb" strokeWidth="2.2" />
            <polygon points="188,41 198,46 188,51" fill="#2563eb" />
            <text x="155" y="38" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="800">+ NaOH, t°</text>
            <text x="155" y="61" textAnchor="middle" fill="#475569" fontSize="9.5">(1 chiều)</text>

            <rect x="204" y="24" width="180" height="44" rx="10" fill="#dcfce7" stroke="#10b981" />
            <text x="294" y="44" textAnchor="middle" fill="#065f46" fontSize="12" fontWeight="800">RCOONa + R&apos;OH</text>
            <text x="294" y="59" textAnchor="middle" fill="#047857" fontSize="9.5" fontWeight="700">Muối + Alcohol (BTKL)</text>

            <rect x="0" y="82" width="384" height="48" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <text x="14" y="101" fill="#1e293b" fontSize="11" fontWeight="800">Định luật BTKL: m(ester) + m(NaOH) = m(muối) + m(alcohol)</text>
            <text x="14" y="119" fill="#b45309" fontSize="10.5" fontWeight="700">Chú ý VDC: Ester của phenol (RCOOC₆H₅) tác dụng NaOH tỉ lệ 1 : 2 tạo H₂O!</text>
          </g>
        </svg>
      );

    case 'chem-electro':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Pin điện hóa & Điện phân'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(22,22)" fontFamily="system-ui, sans-serif">
            {/* Anode */}
            <rect x="12" y="42" width="76" height="76" rx="8" fill="#dbeafe" stroke="#3b82f6" strokeWidth="1.5" />
            <rect x="38" y="24" width="20" height="68" rx="4" fill="#64748b" />
            <text x="48" y="106" textAnchor="middle" fill="#1e3a8a" fontSize="10.5" fontWeight="800">Anode (−)</text>
            <text x="48" y="132" textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="700">Zn → Zn²⁺ + 2e</text>
            {/* Cathode */}
            <rect x="148" y="42" width="76" height="76" rx="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.5" />
            <rect x="178" y="24" width="20" height="68" rx="4" fill="#d97706" />
            <text x="186" y="106" textAnchor="middle" fill="#92400e" fontSize="10.5" fontWeight="800">Cathode (+)</text>
            <text x="186" y="132" textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="700">Cu²⁺ + 2e → Cu</text>
            {/* Wire & salt bridge */}
            <path d="M 48 24 V 10 H 188 V 24" fill="none" stroke="#1d4ed8" strokeWidth="2" />
            <circle cx="118" cy="10" r="10" fill="#2563eb" />
            <text x="118" y="14" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="800">V</text>
            <path d="M 74 56 V 38 H 162 V 56" fill="none" stroke="#94a3b8" strokeWidth="7" strokeLinecap="round" />
            <text x="118" y="34" textAnchor="middle" fill="#475569" fontSize="9" fontWeight="700">Cầu muối</text>
          </g>
          <g transform="translate(262,36)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Pin Galvani Zn–Cu</text>
            <text y="34" fill="#1d4ed8" fontSize="11" fontWeight="700">e⁻ đi từ Anode (−) → (+)</text>
            <rect y="48" width="142" height="58" rx="10" fill="rgba(37,99,235,0.08)" stroke="#93c5fd" />
            <text x="10" y="68" fill="#1e3a8a" fontSize="11" fontWeight="800">E°pin = E°(+) − E°(−)</text>
            <text x="10" y="88" fill="#047857" fontSize="10.5" fontWeight="700">= 0,34 − (−0,76) = 1,10 V</text>
          </g>
        </svg>
      );

    case 'chem-organic':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ chuyển hóa & Cân bằng hóa học'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(22,28)" fontFamily="system-ui, sans-serif">
            <text y="10" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Sơ đồ định lượng &amp; Chuyển hóa trọng tâm</text>
            <rect x="0" y="26" width="98" height="44" rx="10" fill="#e0f2fe" stroke="#0284c7" />
            <text x="49" y="52" textAnchor="middle" fill="#0369a1" fontSize="11.5" fontWeight="800">Chất đầu (A)</text>
            <line x1="104" y1="48" x2="146" y2="48" stroke="#0284c7" strokeWidth="2" />
            <polygon points="146,43 154,48 146,53" fill="#0284c7" />
            <rect x="158" y="26" width="98" height="44" rx="10" fill="#ede9fe" stroke="#7c3aed" />
            <text x="207" y="52" textAnchor="middle" fill="#5b21b6" fontSize="11.5" fontWeight="800">Trung gian (B)</text>
            <line x1="262" y1="48" x2="304" y2="48" stroke="#7c3aed" strokeWidth="2" />
            <polygon points="304,43 312,48 304,53" fill="#7c3aed" />
            <rect x="316" y="26" width="60" height="44" rx="10" fill="#dcfce7" stroke="#059669" />
            <text x="346" y="52" textAnchor="middle" fill="#065f46" fontSize="11.5" fontWeight="800">SP (C)</text>

            <rect x="0" y="84" width="376" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <text x="14" y="108" fill="#334155" fontSize="11" fontWeight="700">Bảo toàn nguyên tố · Bảo toàn khối lượng · Bảo toàn electron · V(đkc) = 24,79·n</text>
          </g>
        </svg>
      );

    /* ── VẬT LÍ ── */
    case 'phys-oscillation':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Đồ thị Dao động điều hòa x(t)'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(24,20)" fontFamily="system-ui, sans-serif">
            <line x1="16" y1="68" x2="246" y2="68" stroke="#64748b" strokeWidth="1.5" />
            <line x1="28" y1="12" x2="28" y2="128" stroke="#64748b" strokeWidth="1.5" />
            <text x="12" y="22" fill="#2563eb" fontSize="10" fontWeight="800">+A</text>
            <text x="12" y="122" fill="#2563eb" fontSize="10" fontWeight="800">−A</text>
            <text x="236" y="62" fill="#475569" fontSize="10" fontWeight="700">t (s)</text>
            <path d="M 28 24 C 54 24, 62 112, 88 112 C 114 112, 122 24, 148 24 C 174 24, 182 112, 208 112 C 224 112, 232 68, 240 68"
              fill="none" stroke="#2563eb" strokeWidth="2.8" />
            <line x1="28" y1="24" x2="148" y2="24" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="3 3" />
            <text x="88" y="18" textAnchor="middle" fill="#dc2626" fontSize="10" fontWeight="800">Chu kì T</text>
          </g>
          <g transform="translate(278,30)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Dao động điều hòa</text>
            <text y="34" fill="#1d4ed8" fontSize="11" fontWeight="700">x = A·cos(ωt + φ)</text>
            <text y="54" fill="#047857" fontSize="11" fontWeight="700">v_max = ωA</text>
            <text y="74" fill="#dc2626" fontSize="11" fontWeight="700">a_max = ω²A</text>
            <text y="96" fill="#334155" fontSize="10.5" fontWeight="700">A² = x² + (v/ω)²</text>
            <text y="114" fill="#475569" fontSize="10.5">W = ½ kA² = ½ mω²A²</text>
          </g>
        </svg>
      );

    case 'phys-wave':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sóng cơ và Giao thoa sóng'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(22,22)" fontFamily="system-ui, sans-serif">
            <line x1="10" y1="68" x2="236" y2="68" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
            <path d="M 10 68 Q 38 14, 66 68 T 122 68 T 178 68 T 234 68" fill="none" stroke="#0284c7" strokeWidth="3" />
            <line x1="38" y1="30" x2="150" y2="30" stroke="#f59e0b" strokeWidth="2" />
            <text x="94" y="23" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="800">Bước sóng λ = v·T = v/f</text>
            <line x1="66" y1="68" x2="66" y2="96" stroke="#10b981" strokeWidth="1.5" />
            <line x1="122" y1="68" x2="122" y2="96" stroke="#10b981" strokeWidth="1.5" />
            <text x="94" y="110" textAnchor="middle" fill="#047857" fontSize="10" fontWeight="700">λ/2 (2 nút liên tiếp)</text>
          </g>
          <g transform="translate(268,34)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Sóng &amp; Giao thoa</text>
            <text y="36" fill="#0284c7" fontSize="11" fontWeight="700">• Δφ = 2πd / λ</text>
            <text y="58" fill="#047857" fontSize="11" fontWeight="700">• Cực đại: d₂ − d₁ = kλ</text>
            <text y="80" fill="#dc2626" fontSize="11" fontWeight="700">• Cực tiểu: (k + 0,5)λ</text>
            <text y="102" fill="#475569" fontSize="10.5">• Sóng dừng: l = k·(λ/2)</text>
          </g>
        </svg>
      );

    case 'phys-dynamics':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ phân tích lực Cơ học'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(28,24)" fontFamily="system-ui, sans-serif">
            <line x1="10" y1="112" x2="215" y2="112" stroke="#475569" strokeWidth="2.5" />
            <rect x="74" y="66" width="64" height="46" rx="8" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
            <text x="106" y="94" textAnchor="middle" fill="#1e3a8a" fontSize="13" fontWeight="800">m</text>
            {/* Vectors */}
            <line x1="106" y1="66" x2="106" y2="26" stroke="#059669" strokeWidth="2.4" />
            <polygon points="101,28 106,18 111,28" fill="#059669" />
            <text x="116" y="30" fill="#059669" fontSize="11" fontWeight="800">N</text>
            <line x1="106" y1="112" x2="106" y2="140" stroke="#dc2626" strokeWidth="2.4" />
            <text x="116" y="138" fill="#dc2626" fontSize="11" fontWeight="800">P = mg</text>
            <line x1="138" y1="88" x2="196" y2="88" stroke="#2563eb" strokeWidth="2.6" />
            <polygon points="194,83 204,88 194,93" fill="#2563eb" />
            <text x="178" y="80" fill="#2563eb" fontSize="11" fontWeight="800">F kéo</text>
            <line x1="74" y1="96" x2="32" y2="96" stroke="#d97706" strokeWidth="2.2" />
            <polygon points="34,91 24,96 34,101" fill="#d97706" />
            <text x="26" y="86" fill="#d97706" fontSize="10.5" fontWeight="800">F_ms</text>
          </g>
          <g transform="translate(256,34)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Động học &amp; Động lực học</text>
            <text y="36" fill="#1d4ed8" fontSize="11" fontWeight="700">• F_hl = m·a (Newton II)</text>
            <text y="58" fill="#047857" fontSize="11" fontWeight="700">• v² − v₀² = 2as</text>
            <text y="80" fill="#d97706" fontSize="11" fontWeight="700">• F_ms = μ·N = μmg</text>
            <text y="102" fill="#475569" fontSize="10.5">• A = F·s·cosα · p = mv</text>
          </g>
        </svg>
      );

    case 'phys-circuit':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ mạch điện kín & Điện trường'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(26,24)" fontFamily="system-ui, sans-serif">
            <rect x="20" y="24" width="184" height="86" rx="6" fill="none" stroke="#1e293b" strokeWidth="2" />
            {/* Battery */}
            <rect x="92" y="14" width="40" height="20" fill="var(--qfig-bg, #f8fafc)" />
            <line x1="104" y1="12" x2="104" y2="36" stroke="#dc2626" strokeWidth="3" />
            <line x1="118" y1="18" x2="118" y2="30" stroke="#1e293b" strokeWidth="3" />
            <text x="112" y="9" textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="800">Nguồn (E, r)</text>
            {/* Resistor */}
            <rect x="80" y="98" width="64" height="24" rx="5" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
            <text x="112" y="114" textAnchor="middle" fill="#1e3a8a" fontSize="11" fontWeight="800">R ngoài</text>
            <text x="8" y="70" fill="#2563eb" fontSize="11" fontWeight="800">I</text>
          </g>
          <g transform="translate(254,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Điện trường &amp; Mạch điện</text>
            <text y="36" fill="#1d4ed8" fontSize="11" fontWeight="700">• I = E / (R + r)</text>
            <text y="58" fill="#047857" fontSize="11" fontWeight="700">• U = E − I·r = I·R</text>
            <text y="80" fill="#dc2626" fontSize="11" fontWeight="700">• P = U·I = I²R</text>
            <text y="102" fill="#475569" fontSize="10.5">• E = k|Q|/r² · U = E·d</text>
          </g>
        </svg>
      );

    case 'phys-thermo':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Đồ thị p-V Khí lí tưởng & Nhiệt học'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(26,20)" fontFamily="system-ui, sans-serif">
            <line x1="22" y1="14" x2="22" y2="124" stroke="#475569" strokeWidth="2" />
            <line x1="22" y1="124" x2="210" y2="124" stroke="#475569" strokeWidth="2" />
            <text x="12" y="20" fill="#0f172a" fontSize="11" fontWeight="800">p</text>
            <text x="202" y="138" fill="#0f172a" fontSize="11" fontWeight="800">V</text>
            <path d="M 46 28 Q 76 86 190 108" fill="none" stroke="#2563eb" strokeWidth="2.6" />
            <path d="M 68 24 Q 104 66 196 86" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="5 3" />
            <text x="148" y="64" fill="#dc2626" fontSize="10" fontWeight="800">T₂ &gt; T₁</text>
            <text x="128" y="108" fill="#2563eb" fontSize="10" fontWeight="800">Đẳng nhiệt T₁</text>
          </g>
          <g transform="translate(254,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Nhiệt học &amp; Khí lí tưởng</text>
            <text y="36" fill="#dc2626" fontSize="11" fontWeight="700">• ΔU = A + Q</text>
            <text y="58" fill="#1d4ed8" fontSize="11" fontWeight="700">• pV = nRT (p₁V₁/T₁ = const)</text>
            <text y="80" fill="#047857" fontSize="11" fontWeight="700">• Q = m·c·ΔT · Q = λm</text>
            <text y="102" fill="#475569" fontSize="10.5">• T(K) = t(°C) + 273</text>
          </g>
        </svg>
      );

    case 'phys-nuclear':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Đường cong phóng xạ & Từ trường'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(26,20)" fontFamily="system-ui, sans-serif">
            <line x1="24" y1="14" x2="24" y2="122" stroke="#475569" strokeWidth="2" />
            <line x1="24" y1="122" x2="210" y2="122" stroke="#475569" strokeWidth="2" />
            <path d="M 24 24 C 52 56, 86 92, 198 116" fill="none" stroke="#7c3aed" strokeWidth="2.8" />
            <circle cx="24" cy="24" r="4" fill="#7c3aed" />
            <circle cx="72" cy="73" r="4" fill="#2563eb" />
            <circle cx="120" cy="98" r="4" fill="#0284c7" />
            <text x="6" y="28" fill="#7c3aed" fontSize="9.5" fontWeight="800">N₀</text>
            <text x="68" y="136" textAnchor="middle" fill="#2563eb" fontSize="9.5" fontWeight="800">T</text>
            <text x="120" y="136" textAnchor="middle" fill="#0284c7" fontSize="9.5" fontWeight="800">2T</text>
            <text x="170" y="136" textAnchor="middle" fill="#475569" fontSize="9.5" fontWeight="800">3T</text>
          </g>
          <g transform="translate(254,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Hạt nhân &amp; Cảm ứng từ</text>
            <text y="36" fill="#7c3aed" fontSize="11" fontWeight="700">• N(t) = N₀ · 2^(−t/T)</text>
            <text y="58" fill="#1d4ed8" fontSize="11" fontWeight="700">• W_lk = Δm·c²</text>
            <text y="80" fill="#047857" fontSize="11" fontWeight="700">• Φ = N·B·S·cosα</text>
            <text y="102" fill="#475569" fontSize="10.5">• e_c = −ΔΦ/Δt · F = BILsinα</text>
          </g>
        </svg>
      );

    /* ── SINH HỌC ── */
    case 'bio-dna':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Cơ chế di truyền phân tử DNA - mRNA - Protein'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(18,22)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Cơ chế di truyền phân tử (Nguyên tắc bổ sung)</text>
            <rect x="0" y="28" width="96" height="46" rx="12" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.6" />
            <text x="48" y="48" textAnchor="middle" fill="#1e3a8a" fontSize="12" fontWeight="800">DNA (Gen)</text>
            <text x="48" y="64" textAnchor="middle" fill="#3b82f6" fontSize="9.5" fontWeight="700">A=T, G=C</text>

            <line x1="100" y1="51" x2="144" y2="51" stroke="#2563eb" strokeWidth="2.2" />
            <polygon points="142,46 150,51 142,56" fill="#2563eb" />
            <text x="124" y="43" textAnchor="middle" fill="#2563eb" fontSize="9" fontWeight="800">Phiên mã</text>

            <rect x="154" y="28" width="96" height="46" rx="12" fill="#dcfce7" stroke="#10b981" strokeWidth="1.6" />
            <text x="202" y="48" textAnchor="middle" fill="#065f46" fontSize="12" fontWeight="800">mRNA</text>
            <text x="202" y="64" textAnchor="middle" fill="#059669" fontSize="9.5" fontWeight="700">A, U, G, C</text>

            <line x1="254" y1="51" x2="298" y2="51" stroke="#10b981" strokeWidth="2.2" />
            <polygon points="296,46 304,51 296,56" fill="#10b981" />
            <text x="278" y="43" textAnchor="middle" fill="#047857" fontSize="9" fontWeight="800">Dịch mã</text>

            <rect x="308" y="28" width="76" height="46" rx="12" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.6" />
            <text x="346" y="48" textAnchor="middle" fill="#92400e" fontSize="11.5" fontWeight="800">Protein</text>
            <text x="346" y="64" textAnchor="middle" fill="#b45309" fontSize="9.5" fontWeight="700">Tính trạng</text>

            <rect x="0" y="88" width="384" height="40" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <text x="14" y="112" fill="#334155" fontSize="11" fontWeight="700">L = (N/2)·3,4 Å · H = 2A + 3G · Nhân đôi k lần tạo 2ᵏ DNA con</text>
          </g>
        </svg>
      );

    case 'bio-genetics':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ lai & Quy luật di truyền'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(22,22)" fontFamily="system-ui, sans-serif">
            <text x="72" y="10" textAnchor="middle" fill="#1d4ed8" fontSize="11" fontWeight="800">Bảng Punnett (Aa × Aa)</text>
            <rect x="18" y="22" width="54" height="44" fill="#dbeafe" stroke="#60a5fa" />
            <rect x="72" y="22" width="54" height="44" fill="#eff6ff" stroke="#60a5fa" />
            <rect x="18" y="66" width="54" height="44" fill="#eff6ff" stroke="#60a5fa" />
            <rect x="72" y="66" width="54" height="44" fill="#fef2f2" stroke="#fca5a5" />
            <text x="45" y="49" textAnchor="middle" fill="#1e3a8a" fontSize="13" fontWeight="800">AA</text>
            <text x="99" y="49" textAnchor="middle" fill="#1d4ed8" fontSize="13" fontWeight="800">Aa</text>
            <text x="45" y="93" textAnchor="middle" fill="#1d4ed8" fontSize="13" fontWeight="800">Aa</text>
            <text x="99" y="93" textAnchor="middle" fill="#dc2626" fontSize="13" fontWeight="800">aa</text>
            <text x="72" y="128" textAnchor="middle" fill="#334155" fontSize="10.5" fontWeight="700">KG: 1:2:1 · KH: 3 trội : 1 lặn</text>
          </g>
          <g transform="translate(178,30)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Di truyền học &amp; Quần thể</text>
            <text y="36" fill="#047857" fontSize="11" fontWeight="700">• Phân li độc lập: (3:1)ⁿ</text>
            <text y="58" fill="#1d4ed8" fontSize="11" fontWeight="700">• Hoán vị gen: f ≤ 50% (giao tử HV = f/2)</text>
            <text y="80" fill="#7c3aed" fontSize="11" fontWeight="700">• Hardy–Weinberg: p²AA + 2pqAa + q²aa = 1</text>
            <text y="102" fill="#475569" fontSize="10.5">• Tự thụ phấn n đời: Aa = (1/2)ⁿ</text>
          </g>
        </svg>
      );

    case 'bio-ecology':
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Tháp năng lượng & Sinh thái học'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(20,20)" fontFamily="system-ui, sans-serif">
            <polygon points="96,12 124,42 68,42" fill="#f59e0b" />
            <polygon points="64,46 128,46 144,78 48,78" fill="#3b82f6" />
            <polygon points="44,82 148,82 172,118 20,118" fill="#10b981" />
            <text x="96" y="36" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="800">1%</text>
            <text x="96" y="66" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="800">Bậc 2 (10%)</text>
            <text x="96" y="105" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="800">Sinh vật sản xuất (100%)</text>
          </g>
          <g transform="translate(216,32)" fontFamily="system-ui, sans-serif">
            <text y="12" fill="var(--qfig-ink, #0f172a)" fontSize="12" fontWeight="800">Sinh thái &amp; Tiến hóa</text>
            <text y="36" fill="#047857" fontSize="11" fontWeight="700">• Hiệu suất sinh thái ≈ 10% / bậc</text>
            <text y="58" fill="#1d4ed8" fontSize="11" fontWeight="700">• 90% thất thoát qua hô hấp &amp; nhiệt</text>
            <text y="80" fill="#b45309" fontSize="11" fontWeight="700">• CLTN định hướng quá trình tiến hóa</text>
            <text y="102" fill="#475569" fontSize="10.5">• Chuỗi &amp; lưới thức ăn cân bằng hệ</text>
          </g>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 420 170" className="qfig-svg" role="img" aria-label={label || 'Sơ đồ minh họa khoa học tự nhiên'}>
          <rect width="420" height="170" rx="14" fill="var(--qfig-bg, #f8fafc)" />
          <g transform="translate(24,26)" fontFamily="system-ui, sans-serif">
            <rect x="0" y="0" width="372" height="118" rx="14" fill="#eff6ff" stroke="#93c5fd" />
            <text x="186" y="42" textAnchor="middle" fill="#1e3a8a" fontSize="13.5" fontWeight="800">{label || 'Sơ đồ trọng tâm kiến thức KHTN 2026'}</text>
            <text x="186" y="70" textAnchor="middle" fill="#334155" fontSize="11.5" fontWeight="600">Đọc kỹ dữ kiện đề bài · Xác định công thức chuẩn · Kiểm tra đơn vị</text>
            <text x="186" y="96" textAnchor="middle" fill="#2563eb" fontSize="11" fontWeight="800">ELEC Science AI · Ma trận GDPT 2018 (Nhận biết → Nâng cao)</text>
          </g>
        </svg>
      );
  }
}

export default function QuestionIllustration({ figure }) {
  const [zoomed, setZoomed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  if (!figure) return null;
  const hasImg = Boolean(figure.imageUrl) && !imgFailed;

  return (
    <>
      <figure className="qfig-box">
        {hasImg ? (
          <div className="qfig-img-wrap" onClick={() => setZoomed(true)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setZoomed(true); }}>
            <img
              src={figure.imageUrl}
              alt={figure.caption || figure.title || 'Hình minh họa câu hỏi'}
              className="qfig-img"
              loading="lazy"
              onError={() => setImgFailed(true)}
            />
            <span className="qfig-zoom-hint">🔍 Phóng to sơ đồ</span>
          </div>
        ) : (
          <div className="qfig-svg-wrap">
            {renderScienceSvg(figure.svgKey, figure.title || figure.caption)}
          </div>
        )}
        {(figure.title || figure.caption) && (
          <figcaption className="qfig-caption">
            <b>Hình minh họa:</b> {figure.caption || figure.title}
          </figcaption>
        )}
      </figure>

      {zoomed && hasImg && (
        <div className="qfig-lightbox" role="dialog" aria-modal="true" onClick={() => setZoomed(false)}>
          <div className="qfig-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="qfig-lightbox-close" onClick={() => setZoomed(false)} aria-label="Đóng ảnh">✕</button>
            <img src={figure.imageUrl} alt={figure.caption || figure.title || 'Ảnh phóng to'} />
            {(figure.title || figure.caption) && <p>{figure.caption || figure.title}</p>}
          </div>
        </div>
      )}
    </>
  );
}
