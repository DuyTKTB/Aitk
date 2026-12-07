import { useId } from 'react';

/* ============================================================
   CustomOceanGlassIcons.jsx
   Bộ icon SVG Custom 3D Thuỷ Tinh Trong Suốt (Frosted Ocean Glass)
   Đồng bộ 100% công thức Jiggicons Glass:
     • Lớp lõi Cobalt sâu:       #0284c7 → #0369a1 (opacity 1)
     • Lớp kính mờ trong suốt:   #bae6fd (0.68) → #38bdf8 (0.58)
     • Khúc xạ mờ phía sau kính: feGaussianBlur stdDeviation="1.25"
     • Viền phản quang pha lê:   #ffffff (0.92) → #ffffff (0)
   Mỗi instance dùng useId() riêng nên không bao giờ xung đột <defs> ID.
   ============================================================ */

function useGlassIds(prefix) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const base = `og-${prefix}-${raw}`;
  return {
    solid: `${base}-s`,
    glass: `${base}-g`,
    rim: `${base}-r`,
    shine: `${base}-h`,
    blur: `${base}-b`,
    maskIn: `${base}-in`,
    maskOut: `${base}-out`,
  };
}

function GlassFrame({ size = 20, className = '', style, children, ...rest }) {
  const px = Math.round(Number(size) || 20);
  return (
    <span
      className={`jigg-ocean-glass ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: px,
        height: px,
        flexShrink: 0,
        verticalAlign: 'middle',
        lineHeight: 0,
        ...style,
      }}
      aria-hidden="true"
      {...rest}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {children}
      </svg>
    </span>
  );
}

function SharedGlassDefs({ ids, glassY1 = 2, glassY2 = 22, solidY1 = 2, solidY2 = 22, rimY2 = 14 }) {
  return (
    <>
      <linearGradient id={ids.solid} gradientUnits="userSpaceOnUse" x1="4" y1={solidY1} x2="20" y2={solidY2}>
        <stop offset="0%" stopColor="#0284c7" stopOpacity="1" />
        <stop offset="100%" stopColor="#0369a1" stopOpacity="1" />
      </linearGradient>
      <linearGradient id={ids.glass} gradientUnits="userSpaceOnUse" x1="4" y1={glassY1} x2="20" y2={glassY2}>
        <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.68" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.58" />
      </linearGradient>
      <linearGradient id={ids.rim} gradientUnits="userSpaceOnUse" x1="12" y1={glassY1} x2="12" y2={rimY2}>
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={ids.shine} gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">
        <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.95" />
      </linearGradient>
      <filter id={ids.blur} x="-40%" y="-40%" width="180%" height="180%" filterUnits="objectBoundingBox">
        <feGaussianBlur stdDeviation="1.25" />
      </filter>
    </>
  );
}

/* ============================================================
   1. ICON THƯƠNG HIỆU ELEC AI (Custom từ logo bình thí nghiệm + quỹ đạo + trang sách)
   ============================================================ */
export function GlassElecAiIcon({ size = 20, className = '', style, ...rest }) {
  const ids = useGlassIds('elec-ai');
  const flaskPath =
    'M9.8 4.4H14.2V8.8L17.9 15.1C18.5 16.1 17.95 17.4 16.8 17.8L12.7 19.2C12.25 19.35 11.75 19.35 11.3 19.2L7.2 17.8C6.05 17.4 5.5 16.1 6.1 15.1L9.8 8.8V4.4Z';

  return (
    <GlassFrame size={size} className={`elec-ai-brand-glass ${className}`} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3.5} glassY2={19.5} solidY1={4} solidY2={22} rimY2={14.5} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <path d={flaskPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
          <rect x="-4" y="-4" width="32" height="32" fill="#ffffff" />
          <path d={flaskPath} fill="#000000" />
        </mask>
      </defs>

      {/* Cánh sách mở đặc trưng ở chân logo ELEC AI */}
      <path
        d="M11.3 20.6C8.6 18.9 5.5 18.1 2.6 17.9C2.2 17.88 1.9 18.25 2.05 18.62L2.75 20.3C2.88 20.6 3.16 20.8 3.48 20.84C6.45 21.18 8.95 21.85 11.15 22.85C11.45 22.98 11.75 22.72 11.68 22.4L11.3 20.6Z"
        fill={`url(#${ids.solid})`}
      />
      <path
        d="M12.7 20.6C15.4 18.9 18.5 18.1 21.4 17.9C21.8 17.88 22.1 18.25 21.95 18.62L21.25 20.3C21.12 20.6 20.84 20.8 20.52 20.84C17.55 21.18 15.05 21.85 12.85 22.85C12.55 22.98 12.25 22.72 12.32 22.4L12.7 20.6Z"
        fill={`url(#${ids.solid})`}
      />

      {/* Quỹ đạo nguyên tử (phần ngoài bình sắc nét) */}
      <g mask={`url(#${ids.maskOut})`}>
        <ellipse
          cx="12"
          cy="10.4"
          rx="9.4"
          ry="3.9"
          transform="rotate(-28 12 10.4)"
          stroke={`url(#${ids.solid})`}
          strokeWidth="1.25"
          strokeOpacity="0.92"
        />
        <ellipse
          cx="12"
          cy="10.4"
          rx="9.4"
          ry="3.9"
          transform="rotate(28 12 10.4)"
          stroke={`url(#${ids.solid})`}
          strokeWidth="1.25"
          strokeOpacity="0.82"
        />
      </g>

      {/* Khúc xạ mờ của quỹ đạo đi xuyên qua thân bình thủy tinh */}
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`} opacity="0.65">
        <ellipse
          cx="12"
          cy="10.4"
          rx="9.4"
          ry="3.9"
          transform="rotate(-28 12 10.4)"
          stroke={`url(#${ids.solid})`}
          strokeWidth="1.6"
        />
        <ellipse
          cx="12"
          cy="10.4"
          rx="9.4"
          ry="3.9"
          transform="rotate(28 12 10.4)"
          stroke={`url(#${ids.solid})`}
          strokeWidth="1.6"
        />
      </g>

      {/* Thân bình tam giác thuỷ tinh mờ trong suốt */}
      <path d={flaskPath} fill={`url(#${ids.glass})`} />

      {/* Dung dịch xanh cobalt lấp lánh bên trong bình */}
      <path
        d="M7.65 13.4C9.1 12.6 10.65 13.3 12.1 13.85C13.55 14.4 15.1 13.95 16.35 13.35L17.45 15.25C17.85 15.95 17.5 16.82 16.75 17.08L12.5 18.55C12.18 18.66 11.82 18.66 11.5 18.55L7.25 17.08C6.5 16.82 6.15 15.95 6.55 15.25L7.65 13.4Z"
        fill={`url(#${ids.solid})`}
      />

      {/* Viền phản quang sáng trên mặt kính bình */}
      <path d={flaskPath} stroke={`url(#${ids.rim})`} strokeWidth="0.85" />

      {/* Cổ bình thủy tinh */}
      <rect x="8.85" y="3.1" width="6.3" height="1.8" rx="0.9" fill={`url(#${ids.solid})`} />
      <rect x="9.35" y="3.35" width="3.2" height="0.55" rx="0.28" fill="#ffffff" fillOpacity="0.65" />

      {/* Bọt khí pha lê trong dung dịch */}
      <circle cx="10.3" cy="15.3" r="0.95" fill="#e0f2fe" />
      <circle cx="13.4" cy="16.2" r="0.72" fill="#bae6fd" />
      <circle cx="12.2" cy="11.2" r="0.65" fill={`url(#${ids.solid})`} fillOpacity="0.85" />

      {/* Hạt electron nổi khối trên quỹ đạo */}
      <circle cx="5.2" cy="6.2" r="1.65" fill={`url(#${ids.solid})`} />
      <circle cx="4.85" cy="5.85" r="0.5" fill="#e0f2fe" />
      <circle cx="19.1" cy="13.6" r="1.35" fill={`url(#${ids.solid})`} />
      <circle cx="18.8" cy="13.3" r="0.4" fill="#e0f2fe" />
    </GlassFrame>
  );
}

/* ============================================================
   2. NAVBAR FROSTED GLASS ICONS (Phòng thi ảo, Lộ trình, Lớp học, Công cụ)
   ============================================================ */

export function GlassExamClipboardIcon({ size = 18, className = '', style, ...rest }) {
  const ids = useGlassIds('exam');
  const boardPath = 'M6.4 5.2H17.6A2.6 2.6 0 0 1 20.2 7.8V18.8A2.6 2.6 0 0 1 17.6 21.4H6.4A2.6 2.6 0 0 1 3.8 18.8V7.8A2.6 2.6 0 0 1 6.4 5.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={5} glassY2={21.5} solidY1={2} solidY2={18} rimY2={14} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={boardPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={boardPath} fill="#000000" />
        </mask>
      </defs>

      {/* Kẹp đầu bảng (phần trên rõ nét, phần nằm sau tấm kính mờ khúc xạ) */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="8.2" y="2.4" width="7.6" height="4.4" rx="1.6" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="8.2" y="2.4" width="7.6" height="4.4" rx="1.6" fill={`url(#${ids.solid})`} />
      </g>

      {/* Thân bảng thi thuỷ tinh trong suốt */}
      <path d={boardPath} fill={`url(#${ids.glass})`} />
      <path d={boardPath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Dấu tích hoàn thành & dòng đề thi sắc nét */}
      <path
        d="M8.6 13.6L11 16L15.8 10.8"
        stroke={`url(#${ids.solid})`}
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="8.4" y="8" width="7.2" height="1.4" rx="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.75" />
    </GlassFrame>
  );
}

export function GlassRoadmapIcon({ size = 18, className = '', style, ...rest }) {
  const ids = useGlassIds('roadmap');
  const platePath = 'M5 3.6H19A2.6 2.6 0 0 1 21.6 6.2V17.8A2.6 2.6 0 0 1 19 20.4H5A2.6 2.6 0 0 1 2.4 17.8V6.2A2.6 2.6 0 0 1 5 3.6Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3.5} glassY2={20.5} solidY1={4} solidY2={20} rimY2={13} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={platePath} fill="#ffffff" />
        </mask>
      </defs>

      {/* Thẻ bản đồ lộ trình thuỷ tinh mờ */}
      <path d={platePath} fill={`url(#${ids.glass})`} />
      <path d={platePath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Đường cong lộ trình nối 2 cột mốc */}
      <path
        d="M7.2 15.8C11.4 15.8 10.4 8.2 14.8 8.2"
        stroke={`url(#${ids.solid})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0.1 0"
      />
      {/* Điểm xuất phát & Đích đến */}
      <circle cx="6.8" cy="15.8" r="2.35" fill={`url(#${ids.solid})`} />
      <circle cx="6.8" cy="15.8" r="0.85" fill="#e0f2fe" />
      <circle cx="17.1" cy="8.2" r="2.55" fill={`url(#${ids.solid})`} />
      <circle cx="17.1" cy="8.2" r="0.95" fill="#ffffff" />
    </GlassFrame>
  );
}

export function GlassGradCapIcon({ size = 18, className = '', style, ...rest }) {
  const ids = useGlassIds('gradcap');
  const capTopPath = 'M11.3 4.2L2.6 8.35A0.85 0.85 0 0 0 2.6 9.85L11.3 14A1.6 1.6 0 0 0 12.7 14L21.4 9.85A0.85 0.85 0 0 0 21.4 8.35L12.7 4.2A1.6 1.6 0 0 0 11.3 4.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={14.5} solidY1={9} solidY2={20} rimY2={10.5} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={capTopPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={capTopPath} fill="#000000" />
        </mask>
      </defs>

      {/* Đế mũ tốt nghiệp xanh cobalt (khúc xạ dưới mặt kính mũ) */}
      <g mask={`url(#${ids.maskOut})`}>
        <path
          d="M6.2 11.2V15.6C6.2 17.5 8.8 19 12 19C15.2 19 17.8 17.5 17.8 15.6V11.2H6.2Z"
          fill={`url(#${ids.solid})`}
        />
        <path d="M20 9.6V15.5" stroke={`url(#${ids.solid})`} strokeWidth="1.65" strokeLinecap="round" />
        <circle cx="20" cy="16.4" r="1.25" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <path
          d="M6.2 11.2V15.6C6.2 17.5 8.8 19 12 19C15.2 19 17.8 17.5 17.8 15.6V11.2H6.2Z"
          fill={`url(#${ids.solid})`}
        />
      </g>

      {/* Mặt mũ hình thoi thuỷ tinh trong suốt */}
      <path d={capTopPath} fill={`url(#${ids.glass})`} />
      <path d={capTopPath} stroke={`url(#${ids.rim})`} strokeWidth="0.85" />
      <circle cx="12" cy="9.1" r="1.15" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

export function GlassGridToolsIcon({ size = 18, className = '', style, ...rest }) {
  const ids = useGlassIds('gridtools');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3} glassY2={21} solidY1={3} solidY2={21} rimY2={15} />
      </defs>
      {/* 2 ô Cobalt đặc chéo nhau */}
      <rect x="3" y="3" width="8.1" height="8.1" rx="2.4" fill={`url(#${ids.solid})`} />
      <rect x="12.9" y="12.9" width="8.1" height="8.1" rx="2.4" fill={`url(#${ids.solid})`} />

      {/* 2 ô Thuỷ tinh mờ trong suốt có viền phản quang */}
      <rect x="12.9" y="3" width="8.1" height="8.1" rx="2.4" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />
      <rect x="3" y="12.9" width="8.1" height="8.1" rx="2.4" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />
    </GlassFrame>
  );
}

/* ============================================================
   3. TIỆN ÍCH HỌC TẬP & TAB ICONS (Frosted Ocean Glass)
   ============================================================ */

export function GlassSparklesIcon({ size = 18, className = '', style, ...rest }) {
  const ids = useGlassIds('sparkles');
  const bigStar =
    'M10.4 2.8C11 7.6 13.4 10 18.2 10.6C13.4 11.2 11 13.6 10.4 18.4C9.8 13.6 7.4 11.2 2.6 10.6C7.4 10 9.8 7.6 10.4 2.8Z';
  const smallStar =
    'M17.8 13.8C18.15 16.1 19.3 17.25 21.6 17.6C19.3 17.95 18.15 19.1 17.8 21.4C17.45 19.1 16.3 17.95 14 17.6C16.3 17.25 17.45 16.1 17.8 13.8Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={2.5} glassY2={18.5} solidY1={13} solidY2={21.5} rimY2={12} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={bigStar} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={bigStar} fill="#000000" />
        </mask>
      </defs>

      <g mask={`url(#${ids.maskOut})`}>
        <path d={smallStar} fill={`url(#${ids.solid})`} />
        <circle cx="17.8" cy="5.6" r="1.45" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <path d={smallStar} fill={`url(#${ids.solid})`} />
      </g>

      <path d={bigStar} fill={`url(#${ids.glass})`} />
      <path d={bigStar} stroke={`url(#${ids.rim})`} strokeWidth="0.9" strokeLinejoin="round" />
      <circle cx="10.4" cy="10.6" r="1.35" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Bảng phấn 3D & Voice Tutor — Bảng không gian 3D thuỷ tinh + khối lập phương + sóng giọng nói */
export function GlassChalkboard3DIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('chalk3d');
  const boardPath = 'M4.5 4H19.5A2.5 2.5 0 0 1 22 6.5V15.5A2.5 2.5 0 0 1 19.5 18H4.5A2.5 2.5 0 0 1 2 15.5V6.5A2.5 2.5 0 0 1 4.5 4Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={18} solidY1={6} solidY2={21.5} rimY2={12.5} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={boardPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={boardPath} fill="#000000" />
        </mask>
      </defs>

      {/* Chân giá đỡ bảng Cobalt */}
      <g mask={`url(#${ids.maskOut})`}>
        <path
          d="M8.5 17.5L6.8 21.2M15.5 17.5L17.2 21.2M12 17.5V20.6"
          stroke={`url(#${ids.solid})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="4" y="14.5" width="16" height="4" rx="1.5" fill={`url(#${ids.solid})`} />
      </g>

      {/* Mặt bảng không gian 3D thuỷ tinh trong suốt */}
      <path d={boardPath} fill={`url(#${ids.glass})`} />
      <path d={boardPath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Hình chóp / đa diện 3D bên trái bảng */}
      <path
        d="M9.4 7.3L5.6 13.7L9.4 15.2L13.2 13.7L9.4 7.3Z"
        fill={`url(#${ids.solid})`}
        fillOpacity="0.92"
      />
      <path d="M9.4 7.3V15.2" stroke="#e0f2fe" strokeWidth="1.05" strokeLinecap="round" />

      {/* Sóng giọng nói Voice Tutor bên phải bảng */}
      <rect x="15.1" y="9.8" width="1.4" height="3.6" rx="0.7" fill={`url(#${ids.solid})`} />
      <rect x="17.2" y="8.2" width="1.4" height="6.8" rx="0.7" fill={`url(#${ids.solid})`} />
      <rect x="19.3" y="10.4" width="1.4" height="2.4" rx="0.7" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* AI Doc Studio — Trang tài liệu thuỷ tinh + ngôi sao AI nổi bật */
export function GlassDocStudioIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('docstudio');
  const pagePath = 'M5.5 3.2H13.4L18.2 8V19A2.2 2.2 0 0 1 16 21.2H5.5A2.2 2.2 0 0 1 3.3 19V5.4A2.2 2.2 0 0 1 5.5 3.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3} glassY2={21.2} solidY1={3} solidY2={21} rimY2={13} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={pagePath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={pagePath} fill="#000000" />
        </mask>
      </defs>

      {/* Lớp giấy phụ & tia sáng AI phía sau bên phải */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="8.5" y="5.5" width="12.2" height="14.2" rx="2.4" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="8.5" y="5.5" width="12.2" height="14.2" rx="2.4" fill={`url(#${ids.solid})`} />
      </g>

      {/* Trang tài liệu thuỷ tinh mờ phía trước */}
      <path d={pagePath} fill={`url(#${ids.glass})`} />
      <path d={pagePath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Góc gấp tài liệu */}
      <path d="M13.2 3.2V6.8A1.2 1.2 0 0 0 14.4 8H18.2L13.2 3.2Z" fill={`url(#${ids.solid})`} />

      {/* Dòng văn bản + Ngôi sao AI 4 cánh */}
      <rect x="6.4" y="10.4" width="7.4" height="1.5" rx="0.75" fill={`url(#${ids.solid})`} />
      <rect x="6.4" y="13.4" width="5.2" height="1.5" rx="0.75" fill={`url(#${ids.solid})`} fillOpacity="0.82" />
      <path
        d="M15.4 13.6C15.72 15.45 16.55 16.28 18.4 16.6C16.55 16.92 15.72 17.75 15.4 19.6C15.08 17.75 14.25 16.92 12.4 16.6C14.25 16.28 15.08 15.45 15.4 13.6Z"
        fill="#ffffff"
        stroke={`url(#${ids.solid})`}
        strokeWidth="0.65"
        strokeLinejoin="round"
      />
    </GlassFrame>
  );
}

/* Sổ tay lỗi sai & Vá lỗi 5p — Sổ gáy lò xo thuỷ tinh + khiên/dấu vá xanh cobalt */
export function GlassErrorNotebookIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('errnote');
  const coverPath = 'M6.8 3.2H17.2A2.6 2.6 0 0 1 19.8 5.8V18.4A2.6 2.6 0 0 1 17.2 21H6.8A2.2 2.2 0 0 1 4.6 18.8V5.4A2.2 2.2 0 0 1 6.8 3.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3} glassY2={21} solidY1={3} solidY2={21} rimY2={13} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={coverPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={coverPath} fill="#000000" />
        </mask>
      </defs>

      {/* Gáy sổ & dải đánh dấu Cobalt */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="3" y="6.2" width="3.2" height="2" rx="1" fill={`url(#${ids.solid})`} />
        <rect x="3" y="11" width="3.2" height="2" rx="1" fill={`url(#${ids.solid})`} />
        <rect x="3" y="15.8" width="3.2" height="2" rx="1" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="4.4" y="3.2" width="3.6" height="17.8" fill={`url(#${ids.solid})`} />
      </g>

      {/* Bìa sổ thuỷ tinh mờ trong suốt */}
      <path d={coverPath} fill={`url(#${ids.glass})`} />
      <path d={coverPath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Thanh tiêu đề sổ & huy hiệu Vá lỗi (Check Badge) */}
      <rect x="8.8" y="6.8" width="7.8" height="1.6" rx="0.8" fill={`url(#${ids.solid})`} />
      <rect x="8.8" y="9.8" width="5.2" height="1.4" rx="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.7" />
      <circle cx="15.2" cy="15.8" r="3.6" fill={`url(#${ids.solid})`} />
      <path
        d="M13.6 15.85L14.75 17L16.95 14.65"
        stroke="#ffffff"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </GlassFrame>
  );
}

/* Báo Tuyển sinh (105 ĐH) — Tờ báo điện tử thuỷ tinh phân cột tin tức & biểu ngữ */
export function GlassAdmissionNewsIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('admnews');
  const sheetPath = 'M4.4 4.2H17.6A2.2 2.2 0 0 1 19.8 6.4V18.4A2.6 2.6 0 0 1 17.2 21H5.6A2.6 2.6 0 0 1 3 18.4V5.6A1.4 1.4 0 0 1 4.4 4.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={21} solidY1={4} solidY2={21} rimY2={13} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={sheetPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={sheetPath} fill="#000000" />
        </mask>
      </defs>

      {/* Trang báo gập bên phải phía sau */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="16.5" y="7.2" width="4.8" height="13.8" rx="2.2" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="16.5" y="7.2" width="4.8" height="13.8" rx="2.2" fill={`url(#${ids.solid})`} />
      </g>

      {/* Mặt báo thuỷ tinh mờ */}
      <path d={sheetPath} fill={`url(#${ids.glass})`} />
      <path d={sheetPath} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Tiêu đề báo & khối ảnh + cột tin tuyển sinh */}
      <rect x="5.8" y="6.8" width="11.2" height="2.4" rx="0.9" fill={`url(#${ids.solid})`} />
      <rect x="5.8" y="10.8" width="4.8" height="5.4" rx="1.1" fill={`url(#${ids.solid})`} fillOpacity="0.9" />
      <rect x="12" y="11" width="5" height="1.35" rx="0.68" fill={`url(#${ids.solid})`} />
      <rect x="12" y="13.6" width="4.2" height="1.35" rx="0.68" fill={`url(#${ids.solid})`} fillOpacity="0.78" />
      <rect x="5.8" y="17.6" width="11.2" height="1.35" rx="0.68" fill={`url(#${ids.solid})`} fillOpacity="0.65" />
    </GlassFrame>
  );
}

/* Hướng nghiệp AI (RIASEC) — La bàn định hướng thuỷ tinh trong suốt + kim chỉ hướng Cobalt */
export function GlassCareerCompassIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('compass');

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={2.5} glassY2={21.5} solidY1={3} solidY2={21} rimY2={14} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <circle cx="12" cy="12.5" r="9.2" fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <circle cx="12" cy="12.5" r="9.2" fill="#000000" />
        </mask>
      </defs>

      {/* Đỉnh móc la bàn */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="9.8" y="1.6" width="4.4" height="3" rx="1.2" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <circle cx="12" cy="12.5" r="4.8" fill={`url(#${ids.solid})`} fillOpacity="0.35" />
      </g>

      {/* Mặt kính la bàn tròn trong suốt */}
      <circle cx="12" cy="12.5" r="9.2" fill={`url(#${ids.glass})`} />
      <circle cx="12" cy="12.5" r="8.8" stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Kim la bàn định hướng 45 độ sắc nét */}
      <path d="M16.6 7.9L13.5 14L7.4 17.1L10.5 11L16.6 7.9Z" fill={`url(#${ids.solid})`} />
      <circle cx="12" cy="12.5" r="1.45" fill="#ffffff" />
      <circle cx="12" cy="5.6" r="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.7" />
      <circle cx="12" cy="19.4" r="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.7" />
      <circle cx="5.1" cy="12.5" r="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.7" />
      <circle cx="18.9" cy="12.5" r="0.7" fill={`url(#${ids.solid})`} fillOpacity="0.7" />
    </GlassFrame>
  );
}

/* Thống kê năng lực & Elo — Biểu đồ cột xếp lớp thuỷ tinh + thanh đỉnh Cobalt */
export function GlassAnalyticsChartIcon({ size = 24, className = '', style, ...rest }) {
  const ids = useGlassIds('chart');
  const frontGlass = 'M9.2 8.2H14.8A1.8 1.8 0 0 1 16.6 10V19.6A1.6 1.6 0 0 1 15 21.2H9A1.6 1.6 0 0 1 7.4 19.6V10A1.8 1.8 0 0 1 9.2 8.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={8} glassY2={21.2} solidY1={3} solidY2={21.2} rimY2={16} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={frontGlass} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={frontGlass} fill="#000000" />
        </mask>
      </defs>

      {/* Cột trái & cột cao nhất bên phải (Cobalt đậm) */}
      <g mask={`url(#${ids.maskOut})`}>
        <rect x="2.6" y="13.2" width="5.8" height="8" rx="1.8" fill={`url(#${ids.solid})`} />
        <rect x="15.6" y="3.4" width="5.8" height="17.8" rx="1.8" fill={`url(#${ids.solid})`} />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <rect x="2.6" y="13.2" width="5.8" height="8" rx="1.8" fill={`url(#${ids.solid})`} />
        <rect x="15.6" y="3.4" width="5.8" height="17.8" rx="1.8" fill={`url(#${ids.solid})`} />
      </g>

      {/* Cột trung tâm thuỷ tinh mờ nổi phía trước */}
      <path d={frontGlass} fill={`url(#${ids.glass})`} />
      <path d={frontGlass} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Đường xu hướng tăng trưởng ánh sáng */}
      <path
        d="M4.5 9.2L9.4 5.2L13 7.2L17.4 3.6"
        stroke={`url(#${ids.solid})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.88"
      />
      <circle cx="17.4" cy="3.6" r="1.45" fill="#e0f2fe" stroke={`url(#${ids.solid})`} strokeWidth="0.9" />
    </GlassFrame>
  );
}

/* ============================================================
   4. KHOA HỌC TỰ NHIÊN: HÓA HỌC · VẬT LÍ · SINH HỌC (Frosted Ocean Glass)
   ============================================================ */

/* Môn Hóa học — Bình tam giác thuỷ tinh trong suốt + dung dịch Cobalt */
export function GlassFlaskIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('flask');
  const flaskBody =
    'M9.4 4.2H14.6V9.2L19.4 17.6C20.1 18.85 19.2 20.4 17.75 20.4H6.25C4.8 20.4 3.9 18.85 4.6 17.6L9.4 9.2V4.2Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={20.5} solidY1={3} solidY2={20.5} rimY2={14.5} />
      </defs>

      {/* Thân bình thuỷ tinh mờ */}
      <path d={flaskBody} fill={`url(#${ids.glass})`} />

      {/* Dung dịch phản ứng xanh Cobalt */}
      <path
        d="M7.3 13.8C9.2 12.9 11.2 13.7 13 14.2C14.7 14.65 16 14.1 16.9 13.6L19 17.4C19.5 18.35 18.8 19.6 17.7 19.6H6.3C5.2 19.6 4.5 18.35 5 17.4L7.3 13.8Z"
        fill={`url(#${ids.solid})`}
      />

      {/* Viền phản quang sáng */}
      <path d={flaskBody} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Nắp cổ bình */}
      <rect x="8.2" y="2.6" width="7.6" height="2" rx="1" fill={`url(#${ids.solid})`} />
      <circle cx="10.2" cy="16.4" r="1.15" fill="#e0f2fe" />
      <circle cx="14.2" cy="17.2" r="0.85" fill="#bae6fd" />
      <circle cx="12.2" cy="11.2" r="0.85" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Nguyên tử / Bảng tuần hoàn IUPAC — Lõi Cobalt + 3 vòng quỹ đạo thuỷ tinh */
export function GlassAtomIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('atom');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3} glassY2={21} solidY1={4} solidY2={20} rimY2={15} />
      </defs>

      {/* Vòng hào quang kính mờ trung tâm */}
      <circle cx="12" cy="12" r="8.2" fill={`url(#${ids.glass})`} fillOpacity="0.48" stroke={`url(#${ids.rim})`} strokeWidth="0.85" />

      {/* 3 quỹ đạo elip đan xen */}
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke={`url(#${ids.solid})`} strokeWidth="1.45" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" stroke={`url(#${ids.solid})`} strokeWidth="1.45" strokeOpacity="0.88" />
      <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" stroke={`url(#${ids.solid})`} strokeWidth="1.45" strokeOpacity="0.78" />

      {/* Hạt nhân & Electron */}
      <circle cx="12" cy="12" r="2.7" fill={`url(#${ids.solid})`} />
      <circle cx="11.3" cy="11.3" r="0.8" fill="#e0f2fe" />
      <circle cx="19.6" cy="8.2" r="1.35" fill={`url(#${ids.solid})`} />
      <circle cx="4.8" cy="15.8" r="1.25" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Cân bằng PTHH — Cán cân Cobalt + 2 đĩa cân thuỷ tinh trong suốt */
export function GlassScaleIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('scale');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={6} glassY2={17} solidY1={3} solidY2={21} rimY2={15} />
      </defs>

      {/* Trụ cân & thanh ngang Cobalt */}
      <rect x="11.15" y="3.5" width="1.7" height="16.2" rx="0.85" fill={`url(#${ids.solid})`} />
      <rect x="6.8" y="19" width="10.4" height="2.1" rx="1.05" fill={`url(#${ids.solid})`} />
      <rect x="4.2" y="5.8" width="15.6" height="1.8" rx="0.9" fill={`url(#${ids.solid})`} />
      <circle cx="12" cy="4.2" r="1.5" fill={`url(#${ids.solid})`} />

      {/* Dây treo */}
      <path d="M5.8 7.5L3.4 13.4M5.8 7.5L8.2 13.4M18.2 7.5L15.8 13.4M18.2 7.5L20.6 13.4" stroke={`url(#${ids.solid})`} strokeWidth="1.15" strokeLinecap="round" />

      {/* 2 đĩa cân bán cầu thuỷ tinh trong suốt */}
      <path d="M2.5 13.4H9.1C8.85 15.6 7.45 16.9 5.8 16.9C4.15 16.9 2.75 15.6 2.5 13.4Z" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.85" />
      <path d="M14.9 13.4H21.5C21.25 15.6 19.85 16.9 18.2 16.9C16.55 16.9 15.15 15.6 14.9 13.4Z" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.85" />
    </GlassFrame>
  );
}

/* Kính hiển vi / Phân tích — Chân đế & thân cong Cobalt + ống kính thuỷ tinh trong suốt */
export function GlassMicroscopeIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('micro');
  const tubePath = 'M8.5 3.6H12.7A1.2 1.2 0 0 1 13.9 4.8V12.2A1.8 1.8 0 0 1 12.1 14H9.1A1.8 1.8 0 0 1 7.3 12.2V4.8A1.2 1.2 0 0 1 8.5 3.6Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={3} glassY2={15} solidY1={4} solidY2={21.5} rimY2={12} />
      </defs>

      {/* Thân cong & chân đế kính hiển vi Cobalt */}
      <path
        d="M12.8 8.2C16.8 8.2 19.2 10.9 19.2 14.6C19.2 17.7 17.2 19.8 14.2 20.2"
        stroke={`url(#${ids.solid})`}
        strokeWidth="2.35"
        strokeLinecap="round"
      />
      <rect x="4" y="19.2" width="16" height="2.2" rx="1.1" fill={`url(#${ids.solid})`} />
      <rect x="5.4" y="15.8" width="8.6" height="1.7" rx="0.85" fill={`url(#${ids.solid})`} />

      {/* Ống kính quang học thuỷ tinh nghiêng nhẹ */}
      <g transform="rotate(-14 10.6 8.8)">
        <path d={tubePath} fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />
        <rect x="8.8" y="2.2" width="3.6" height="1.7" rx="0.8" fill={`url(#${ids.solid})`} />
        <rect x="9.1" y="13.4" width="3" height="1.6" rx="0.7" fill={`url(#${ids.solid})`} />
      </g>

      {/* Khớp xoay nổi bật */}
      <circle cx="14.5" cy="9.4" r="1.8" fill={`url(#${ids.solid})`} />
      <circle cx="14.5" cy="9.4" r="0.65" fill="#e0f2fe" />
    </GlassFrame>
  );
}

/* Môn Vật lí — Quỹ đạo vật lí 3D thuỷ tinh */
export function GlassPhysicsIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('physics');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={20} solidY1={4} solidY2={20} rimY2={14} />
      </defs>

      {/* Đĩa năng lượng kính mờ */}
      <ellipse cx="12" cy="12" rx="9.4" ry="4.4" transform="rotate(-28 12 12)" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />
      <ellipse cx="12" cy="12" rx="9.4" ry="4.4" transform="rotate(28 12 12)" stroke={`url(#${ids.solid})`} strokeWidth="1.6" />

      {/* Tâm hạt nhân Cobalt */}
      <circle cx="12" cy="12" r="2.8" fill={`url(#${ids.solid})`} />
      <circle cx="11.2" cy="11.2" r="0.85" fill="#ffffff" fillOpacity="0.85" />
      <circle cx="18.6" cy="7.5" r="1.45" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Môn Sinh học — Chuỗi xoắn kép DNA thuỷ tinh trong suốt + bậc bazơ Cobalt */
export function GlassDnaIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('dna');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={2.5} glassY2={21.5} solidY1={2.5} solidY2={21.5} rimY2={15} />
      </defs>

      {/* Bậc liên kết hiđrô giữa 2 mạch */}
      <path
        d="M7.5 6.8H16.5M8.8 10.2H15.2M8.8 13.8H15.2M7.5 17.2H16.5"
        stroke={`url(#${ids.solid})`}
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Mạch xoắn 1 (Cobalt đặc) */}
      <path
        d="M17.2 3.2C17.2 8.4 6.8 10.2 6.8 16C6.8 18.2 7.4 19.6 8.2 20.8"
        stroke={`url(#${ids.solid})`}
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Mạch xoắn 2 (Dải kính mờ thuỷ tinh trong suốt nổi phía trước) */}
      <path
        d="M6.8 3.2C6.8 8.4 17.2 10.2 17.2 16C17.2 18.2 16.6 19.6 15.8 20.8"
        stroke={`url(#${ids.glass})`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M6.8 3.2C6.8 8.4 17.2 10.2 17.2 16"
        stroke={`url(#${ids.rim})`}
        strokeWidth="1.05"
        strokeLinecap="round"
      />

      {/* Điểm chốt nu */}
      <circle cx="6.8" cy="3.5" r="1.35" fill={`url(#${ids.solid})`} />
      <circle cx="17.2" cy="20.2" r="1.35" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Chuyển động Ném xiên — Mái vòm parabol thuỷ tinh + quả cầu Cobalt */
export function GlassProjectileIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('proj');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={5} glassY2={19.5} solidY1={5} solidY2={20} rimY2={14} />
      </defs>

      {/* Vùng quỹ đạo parabol thuỷ tinh mờ */}
      <path
        d="M3.5 18.8C6.6 6.2 15.2 6.2 19.2 18.8H3.5Z"
        fill={`url(#${ids.glass})`}
        stroke={`url(#${ids.rim})`}
        strokeWidth="0.9"
      />

      {/* Đường cong quỹ đạo & mặt đất Cobalt */}
      <path d="M3.5 18.8C6.6 6.6 15.2 6.6 19.2 18.8" stroke={`url(#${ids.solid})`} strokeWidth="1.75" strokeLinecap="round" />
      <rect x="2.6" y="18.2" width="18.8" height="1.8" rx="0.9" fill={`url(#${ids.solid})`} />

      {/* Quả cầu tại đỉnh và đích */}
      <circle cx="11.4" cy="9.2" r="2.2" fill={`url(#${ids.solid})`} />
      <circle cx="10.8" cy="8.6" r="0.65" fill="#e0f2fe" />
      <circle cx="19.2" cy="18.8" r="2" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Mạch điện DC — Nguồn pin thuỷ tinh + xung điện trở Cobalt */
export function GlassCircuitIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('circuit');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={4} glassY2={20} solidY1={5} solidY2={19} rimY2={13} />
      </defs>

      {/* Bo mạch thuỷ tinh mờ */}
      <rect x="3" y="5" width="18" height="14" rx="3.2" fill={`url(#${ids.glass})`} stroke={`url(#${ids.rim})`} strokeWidth="0.9" />

      {/* Khối nguồn & mạch xung zic-zac Cobalt */}
      <rect x="5" y="8.2" width="3.8" height="7.6" rx="1.2" fill={`url(#${ids.solid})`} />
      <path
        d="M8.8 12H11.2L12.6 8.8L14.8 15.2L16.3 12H19"
        stroke={`url(#${ids.solid})`}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="12" r="1.45" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Quang hình: Thấu kính hội tụ thuỷ tinh thật + tia sáng khúc xạ */
export function GlassOpticsIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('optics');
  const lensPath = 'M12 2.8C15.5 6.8 15.5 17.2 12 21.2C8.5 17.2 8.5 6.8 12 2.8Z';

  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={2.8} glassY2={21.2} solidY1={6} solidY2={18} rimY2={13} />
        <mask id={ids.maskIn} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <path d={lensPath} fill="#ffffff" />
        </mask>
        <mask id={ids.maskOut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
          <path d={lensPath} fill="#000000" />
        </mask>
      </defs>

      {/* Tia sáng hội tụ sắc nét ngoài thấu kính & mờ khúc xạ trong thấu kính */}
      <g mask={`url(#${ids.maskOut})`}>
        <path d="M2.5 8H11.5L21 15.5" stroke={`url(#${ids.solid})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2.5 16H11.5L21 8.5" stroke={`url(#${ids.solid})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.72" />
      </g>
      <g mask={`url(#${ids.maskIn})`} filter={`url(#${ids.blur})`}>
        <path d="M2.5 8H11.5L21 15.5M2.5 16H11.5L21 8.5" stroke={`url(#${ids.solid})`} strokeWidth="2.2" />
      </g>

      {/* Thấu kính hội tụ thuỷ tinh trong suốt */}
      <path d={lensPath} fill={`url(#${ids.glass})`} />
      <path d={lensPath} stroke={`url(#${ids.rim})`} strokeWidth="1" />
    </GlassFrame>
  );
}

/* Sóng 2D & Giao thoa — Hai lớp sóng thuỷ tinh giao nhau */
export function GlassWaveSimIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('wavesim');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={5} glassY2={20} solidY1={6} solidY2={19} rimY2={15} />
      </defs>

      {/* Dải sóng nền Cobalt */}
      <path
        d="M2.5 10.6C5 5.4 8 5.4 10.5 10.6C13 15.8 16 15.8 18.5 10.6C19.8 7.9 20.8 7.9 21.5 9.2"
        stroke={`url(#${ids.solid})`}
        strokeWidth="2.3"
        strokeLinecap="round"
      />

      {/* Dải sóng thuỷ tinh mờ nổi phía trước */}
      <path
        d="M2.5 15.2C5.2 10 8.2 10 10.8 15.2C13.4 20.4 16.4 20.4 19 15.2C20.2 12.8 21 12.8 21.5 14V18.8A2 2 0 0 1 19.5 20.8H4.5A2 2 0 0 1 2.5 18.8V15.2Z"
        fill={`url(#${ids.glass})`}
        stroke={`url(#${ids.rim})`}
        strokeWidth="0.9"
      />
      <circle cx="6.5" cy="7.5" r="1.25" fill={`url(#${ids.solid})`} />
      <circle cx="15.8" cy="14.2" r="1.25" fill={`url(#${ids.solid})`} />
    </GlassFrame>
  );
}

/* Con lắc kép & Hỗn loạn — Thanh treo Cobalt + cung dao động thuỷ tinh + 2 quả nặng */
export function GlassPendulumIcon({ size = 22, className = '', style, ...rest }) {
  const ids = useGlassIds('pendulum');
  return (
    <GlassFrame size={size} className={className} style={style} {...rest}>
      <defs>
        <SharedGlassDefs ids={ids} glassY1={6} glassY2={21} solidY1={3} solidY2={21} rimY2={16} />
      </defs>

      {/* Miền quét dao động thuỷ tinh mờ */}
      <path
        d="M12 4.8L5.2 16.2C8.4 19.6 15.6 19.6 18.8 16.2L12 4.8Z"
        fill={`url(#${ids.glass})`}
        stroke={`url(#${ids.rim})`}
        strokeWidth="0.85"
      />

      {/* Thanh giá treo & dây con lắc kép Cobalt */}
      <rect x="5" y="3.2" width="14" height="2.2" rx="1.1" fill={`url(#${ids.solid})`} />
      <path d="M12 4.8L16.2 11.4L10.6 18" stroke={`url(#${ids.solid})`} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

      {/* 2 quả cầu con lắc kép */}
      <circle cx="16.2" cy="11.4" r="2.25" fill={`url(#${ids.solid})`} />
      <circle cx="15.6" cy="10.8" r="0.65" fill="#e0f2fe" />
      <circle cx="10.6" cy="18" r="2.65" fill={`url(#${ids.solid})`} />
      <circle cx="9.9" cy="17.3" r="0.8" fill="#ffffff" fillOpacity="0.85" />
    </GlassFrame>
  );
}
