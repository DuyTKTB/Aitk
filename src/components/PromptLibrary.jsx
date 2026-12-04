import { useEffect, useMemo, useRef, useState } from 'react';
import { PROMPTS, PROMPT_CATS, GUIDE_STEPS } from '../prompts/index.js';
import {
  IcoCheck, IcoClose, IcoCopy, IcoSpark, IcoStar,
  copyText, norm, useStored, useToast,
} from './ToolsKit.jsx';
import { IconArrowUpRight } from './AIIcons.jsx';
import './prompt-library.css';

const VAR_RE = /\{\{([^}]+)\}\}/g;
const LONG_VAR = /code|css|văn bản|van ban|đoạn|doan|đề bài|de bai|nội dung|noi dung|ghi chú|ghi chu|tin nhắn|tin nhan|bài làm|bai lam|bối cảnh|boi canh|thông báo lỗi|thong bao loi|transcript|dữ liệu|du lieu/i;
const CATS = Object.fromEntries(PROMPT_CATS.map((c) => [c.id, c]));
const PAGE_SIZE = 24;

const varsOf = (text) => [...new Set([...text.matchAll(VAR_RE)].map((m) => m[1].trim()))];
const fill = (text, vals) =>
  text.replace(VAR_RE, (_, n) => (vals[n.trim()] || '').trim() || `[${n.trim()}]`);

const statsOf = (text) => {
  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return { chars, words };
};

/* ============================================================
   HÌNH ẢNH MẪU & MINH HỌA CHO TỪNG NHÓM / LOẠI PROMPT
   ============================================================ */
const IMG_POOL = {
  hoc: '/img/prompts/cat-hoc.webp',
  toan: '/img/prompts/cat-toan.webp',
  sinh: '/img/prompts/cat-sinh.webp',
  van: '/img/prompts/cat-van.webp',
  code: '/img/prompts/cat-code.webp',
  lab: '/img/prompts/anh-poster-hoa.webp',
  drink: '/img/prompts/anh-san-pham.webp',
  logo: '/img/prompts/anh-logo.webp',
  cafe: '/img/prompts/anh-bia.webp',
  char: '/img/prompts/anh-nhan-vat.webp',
  cinema: '/img/prompts/anh-phong-canh.webp',
};

function hashText(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function resolvePromptVisual(prompt, cat) {
  if (prompt.img) {
    return {
      src: prompt.img,
      isRealSample: true,
      badge: 'Ảnh mẫu AI',
      caption: prompt.imgCaption || 'Ảnh mẫu được tạo trực tiếp từ cấu trúc prompt này',
    };
  }

  const hay = norm(`${prompt.title} ${(prompt.tags || []).join(' ')} ${prompt.desc || ''}`);
  const h = hashText(prompt.id || prompt.title);

  // Ưu tiên chọn ảnh phù hợp ngữ nghĩa của từng prompt để lưới thẻ sinh động, không trùng lặp đơn điệu
  if (prompt.cat === 'hoc') {
    if (/thi nghiem|lab|hoa chat|hien tuong|an toan/.test(hay)) return { src: IMG_POOL.lab, isRealSample: false, badge: 'Minh họa Lab 3D', caption: 'Minh họa trực quan cho bài thực hành & thí nghiệm Hóa học' };
    if (/trac nghiem|quiz|de thi|tinh toan|bai tap|so sanh/.test(hay)) return { src: IMG_POOL.toan, isRealSample: false, badge: 'Minh họa tư duy', caption: 'Minh họa dạng đề trắc nghiệm & tính toán từng bước' };
    if (/so do|tom tat|bang tuan hoan|nhom nguyen to|tu duy/.test(hay)) return { src: IMG_POOL.code, isRealSample: false, badge: 'Minh họa sơ đồ', caption: 'Minh họa hệ thống hóa kiến thức dạng sơ đồ cấu trúc' };
    if (/loi sai|sua bai|flashcard|ghi chu/.test(hay)) return { src: IMG_POOL.van, isRealSample: false, badge: 'Minh họa ghi chép', caption: 'Minh họa sửa bài, ghi chú & thẻ ôn tập thông minh' };
    if (/lich on|ke hoach|tuan|lo trinh/.test(hay)) return { src: IMG_POOL.cafe, isRealSample: false, badge: 'Minh họa lộ trình', caption: 'Minh họa lập kế hoạch và không gian tự học tập trung' };
    if (/gia su|de hieu|truc quan|minh hoa/.test(hay) && h % 2 === 1) return { src: IMG_POOL.char, isRealSample: false, badge: 'Gia sư AI', caption: 'Minh họa gia sư AI giải thích trực quan, dễ hiểu' };
    return { src: IMG_POOL.hoc, isRealSample: false, badge: 'Hóa học', caption: 'Minh họa học liệu Hóa học chuẩn GDPT 2018' };
  }

  const categoryPools = {
    toan: [IMG_POOL.toan, IMG_POOL.code, IMG_POOL.van, IMG_POOL.cafe],
    ly: [IMG_POOL.lab, IMG_POOL.toan, IMG_POOL.hoc, IMG_POOL.char],
    sinh: [IMG_POOL.sinh, IMG_POOL.lab, IMG_POOL.hoc, IMG_POOL.char],
    van: [IMG_POOL.van, IMG_POOL.cafe, IMG_POOL.cinema],
    viet: [IMG_POOL.van, IMG_POOL.cafe, IMG_POOL.code],
    anh: [IMG_POOL.cafe, IMG_POOL.van, IMG_POOL.char],
    dich: [IMG_POOL.van, IMG_POOL.cafe, IMG_POOL.logo],
    video: [IMG_POOL.cinema, IMG_POOL.char, IMG_POOL.cafe, IMG_POOL.drink],
    sangtao: [IMG_POOL.char, IMG_POOL.logo, IMG_POOL.cinema, IMG_POOL.drink],
    code: [IMG_POOL.code, IMG_POOL.toan, IMG_POOL.lab],
    mkt: [IMG_POOL.logo, IMG_POOL.drink, IMG_POOL.cafe, IMG_POOL.code],
    doisong: [IMG_POOL.cafe, IMG_POOL.drink, IMG_POOL.van, IMG_POOL.cinema],
  };

  const pool = categoryPools[prompt.cat] || [IMG_POOL.hoc, IMG_POOL.toan, IMG_POOL.code];
  const src = pool[h % pool.length];
  return {
    src,
    isRealSample: false,
    badge: cat?.name || 'Prompt mẫu',
    caption: `Ảnh minh họa chủ đề ${cat?.name || prompt.cat} · Điền biến bên phải để tạo prompt hoàn chỉnh`,
  };
}

/* ============================================================
   TRÍCH XUẤT CẤU TRÚC ĐẦU RA CỦA PROMPT (CHO CỘT TRÁI)
   ============================================================ */
function extractPromptOutline(promptText = '') {
  const lines = promptText.split(/\r?\n/);
  const items = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    // Dạng "1. ĐỊNH NGHĨA NGẮN", "BƯỚC 1 — PHÂN TÍCH ĐỀ", "LIGHTING: ..."
    const mNum = line.match(/^(?:BƯỚC\s*\d+\s*[—–\-:]\s*|\d+\.\s*)([^\n:()]{3,46})/i);
    if (mNum) {
      const clean = mNum[1].replace(/[*#`]/g, '').trim();
      if (clean && !items.includes(clean)) items.push(clean);
      if (items.length >= 5) break;
      continue;
    }
    const mKey = line.match(/^([A-ZÀ-Ỵ][A-ZÀ-Ỵ0-9\s/&]{2,22}):\s*(.+)/);
    if (mKey && !/^NEGATIVE$/i.test(mKey[1].trim())) {
      const label = mKey[1].trim();
      if (!items.includes(label)) items.push(label);
      if (items.length >= 5) break;
    }
  }
  return items;
}

/* ============================================================
   GỢI Ý ĐIỀN NHANH VÍ DỤ MẪU CHO CÁC BIẾN {{...}}
   ============================================================ */
function suggestSampleValue(varName, catId) {
  const k = norm(varName);
  if (/^lop|khoi/.test(k)) return 'Lớp 12';
  if (/trinh do|level/.test(k)) return 'THPT (trình độ B1 – IELTS 6.0)';
  if (/so cau|so luong/.test(k)) return '15';
  if (/thoi gian|so ngay|so tuan/.test(k)) return '7 ngày';
  if (/khai niem|dinh luat/.test(k)) {
    if (catId === 'toan') return 'Đạo hàm và cực trị hàm số';
    if (catId === 'ly') return 'Dao động điều hòa';
    if (catId === 'sinh') return 'Cơ chế nhân đôi ADN';
    return 'Mol và nồng độ dung dịch';
  }
  if (/chuyen de|chu de|bai hoc|chuong/.test(k)) {
    if (catId === 'toan') return 'Ứng dụng tích phân tính diện tích';
    if (catId === 'ly') return 'Dòng điện xoay chiều RLC';
    if (catId === 'sinh') return 'Quy luật di truyền Menđen';
    if (catId === 'van') return 'Phân tích bài thơ Việt Bắc';
    if (catId === 'anh') return 'Artificial Intelligence in Education';
    return 'Este – Lipit (Hóa hữu cơ 12)';
  }
  if (/cau truc|ngu phap/.test(k)) return 'Thì Hiện tại hoàn thành (Present Perfect)';
  if (/de bai|bai tap/.test(k)) return 'Hòa tan hoàn toàn 5,6 gam Fe bằng dung dịch HCl dư, tính thể tích khí H₂ thu được ở đkc.';
  if (/product/.test(k)) return 'a tall glass of layered iced matcha latte with milk foam';
  if (/surface/.test(k)) return 'warm minimalist travertine stone table';
  if (/science topic/.test(k)) return 'organic chemistry';
  if (/brand name/.test(k)) return 'ELEC Studio';
  if (/business type/.test(k)) return 'modern specialty coffee and study lounge';
  if (/color|mau/.test(k)) return 'cobalt blue';
  if (/theme/.test(k)) return 'warm golden hour pastel';
  if (/object/.test(k)) return 'glowing cobalt-blue chemistry flask';
  if (/place|dia diem/.test(k)) return 'misty Ha Giang highland mountains in Vietnam';
  if (/time of day/.test(k)) return 'golden hour sunrise';
  if (/ngon ngu|language/.test(k)) return 'JavaScript / React';
  if (/muc tieu/.test(k)) return 'Đạt 8.5+ kỳ thi Tốt nghiệp THPT 2026';
  if (/doi tuong|nguoi doc/.test(k)) return 'Học sinh THPT ôn thi Đại học';
  if (/san pham|dich vu/.test(k)) return 'Quán cà phê học bài không gian yên tĩnh';
  return `Ví dụ ${varName}`;
}

/* ============================================================
   CARD COVER — Ảnh mẫu / minh họa sắc nét theo từng nhóm prompt
   ============================================================ */
function CardCover({ prompt, cat }) {
  const visual = resolvePromptVisual(prompt, cat);
  const varCount = varsOf(prompt.prompt).length;
  const isDetailed = statsOf(prompt.prompt).chars > 750;

  return (
    <div className="pl-cover">
      <img
        src={visual.src}
        alt={prompt.title}
        className="pl-cover-img"
        loading="lazy"
        decoding="async"
      />
      <div className="pl-cover-top">
        <span className="pl-chip">{cat.name}</span>
        {visual.isRealSample ? (
          <span className="pl-badge-sample">✦ Ảnh mẫu AI</span>
        ) : (
          isDetailed && <span className="pl-long">Chi tiết</span>
        )}
      </div>
      <div className="pl-cover-bottom">
        {varCount > 0 && (
          <span className="pl-var-pill">{varCount} biến tùy chỉnh</span>
        )}
        <span className="pl-go">Xem &amp; dùng →</span>
      </div>
    </div>
  );
}

/* ============================================================
   TAB HƯỚNG DẪN SỬ DỤNG
   ============================================================ */
function GuideTab() {
  return (
    <div className="pl-guide">
      <header className="pl-guide-head">
        <h2>Cách dùng Thư viện Prompt ELEC AI</h2>
        <p>
          Thư viện gồm <b>{PROMPTS.length}</b> mẫu prompt chuẩn cấu trúc chia theo <b>{PROMPT_CATS.filter((c) => !c.guide && c.id !== 'prompt-free').length}</b> lĩnh vực.
          Mỗi prompt là một công thức tối ưu sẵn — bạn chỉ cần điền vài ô biến hoặc bấm <b>Điền thử ví dụ</b> rồi gửi cho AI.
        </p>
      </header>

      <ol className="pl-guide-steps">
        {GUIDE_STEPS.map((s) => (
          <li key={s.num} className="pl-guide-step">
            <div className="pl-guide-num">{s.num}</div>
            <div className="pl-guide-body">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
              {s.tips?.length > 0 && (
                <ul className="pl-guide-tips">
                  {s.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className="pl-guide-example">
        <h3>Ví dụ minh họa trước &amp; sau khi điền biến</h3>
        <div className="pl-guide-example-grid">
          <div>
            <b>Prompt gốc</b>
            <pre>{`Bạn là gia sư Hóa học kiên nhẫn, đang dạy học sinh {{lớp}}.
Hãy giải thích khái niệm: {{khái niệm}}.`}</pre>
          </div>
          <div>
            <b>Sau khi điền biến</b>
            <pre>{`Bạn là gia sư Hóa học kiên nhẫn, đang dạy học sinh Lớp 11.
Hãy giải thích khái niệm: Ancol – Phenol.`}</pre>
          </div>
        </div>
      </section>

      <section className="pl-guide-faq">
        <h3>Câu hỏi thường gặp</h3>
        <details>
          <summary>Prompt dài có làm AI trả lời chậm không?</summary>
          <p>
            Không đáng kể. Prompt càng rõ vai trò, ràng buộc và định dạng thì AI càng hiểu sát yêu cầu.
            Với Gemini, Claude hay ChatGPT, prompt 1.500–3.000 ký tự vẫn phản hồi rất nhanh.
          </p>
        </details>
        <details>
          <summary>Tôi có thể chỉnh sửa trực tiếp nội dung prompt không?</summary>
          <p>
            Có. Sau khi điền biến, bạn có thể chuyển sang chế độ <b>Chỉnh sửa tự do</b> ngay trong khung
            Prompt hoàn chỉnh để thêm yêu cầu riêng, hoặc bấm <b>Đặt lại</b> để quay về bản gốc.
          </p>
        </details>
        <details>
          <summary>Nếu để trống một vài ô biến thì sao?</summary>
          <p>
            Ô chưa điền sẽ được giữ dạng <code>[tên biến]</code> nổi bật bằng màu vàng cam để nhắc bạn.
            Bạn cũng có thể bấm <b>Điền thử ví dụ</b> để xem kết quả đầy đủ chỉ với 1 cú nhấp.
          </p>
        </details>
        <details>
          <summary>Prompt đã lưu được giữ ở đâu?</summary>
          <p>
            Danh sách prompt bạn đánh dấu sao được lưu ngay trong trình duyệt (localStorage) trên thiết bị của bạn
            để mở lại nhanh ở mục <b>Đã lưu</b>.
          </p>
        </details>
      </section>

      <section className="pl-guide-tips-final">
        <h3>5 mẹo dùng prompt đạt kết quả xuất sắc</h3>
        <ul>
          <li><b>Càng cụ thể càng tốt:</b> “viết 200 từ, chia 3 ý” luôn hiệu quả hơn “viết ngắn”.</li>
          <li><b>Đưa ví dụ mẫu:</b> AI sẽ học theo giọng văn và cách trình bày của ví dụ bạn đưa.</li>
          <li><b>Yêu cầu tự kiểm tra:</b> thêm “kiểm tra lại phép tính và đơn vị trước khi kết luận”.</li>
          <li><b>Chia nhỏ tác vụ lớn:</b> lập dàn ý trước rồi yêu cầu AI triển khai từng phần.</li>
          <li><b>Dùng đúng công cụ:</b> prompt tạo ảnh tiếng Anh dùng tốt nhất với ImageFX, Bing Image Creator, Midjourney.</li>
        </ul>
      </section>
    </div>
  );
}

/* ============================================================
   HIGHLIGHT LIVE PROMPT PREVIEW (Tô nổi bật biến đã điền / chưa điền)
   ============================================================ */
function HighlightedPrompt({ template, vals, onSelectVar }) {
  const parts = useMemo(() => {
    const out = [];
    let last = 0;
    const re = new RegExp(VAR_RE.source, 'g');
    let m;
    while ((m = re.exec(template)) !== null) {
      if (m.index > last) {
        out.push({ type: 'text', value: template.slice(last, m.index) });
      }
      const name = m[1].trim();
      const val = (vals[name] || '').trim();
      out.push({ type: val ? 'filled' : 'missing', name, value: val || `[${name}]` });
      last = m.index + m[0].length;
    }
    if (last < template.length) {
      out.push({ type: 'text', value: template.slice(last) });
    }
    return out;
  }, [template, vals]);

  return (
    <div className="pl-rich-preview" aria-label="Xem trước prompt hoàn chỉnh">
      {parts.map((part, idx) => {
        if (part.type === 'text') return <span key={idx}>{part.value}</span>;
        if (part.type === 'filled') {
          return (
            <button
              key={idx}
              type="button"
              className="pl-tok is-filled"
              onClick={() => onSelectVar?.(part.name)}
              title={`Biến "${part.name}" đã điền — bấm để sửa`}
            >
              {part.value}
            </button>
          );
        }
        return (
          <button
            key={idx}
            type="button"
            className="pl-tok is-missing"
            onClick={() => onSelectVar?.(part.name)}
            title={`Bấm để điền ô "${part.name}"`}
          >
            {part.value}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   CỬA SỔ CHI TIẾT PROMPT STUDIO (CÓ ẢNH MẪU + LIGHTBOX + AUTO-FILL)
   ============================================================ */
function PromptModal({ p, fav, onFav, onClose }) {
  const ref = useRef(null);
  const fieldRefs = useRef({});
  const [toast, toastNode] = useToast();
  const cat = CATS[p.cat] || { name: p.cat, hue: 215, kind: 'blobs' };
  const visual = useMemo(() => resolvePromptVisual(p, cat), [p, cat]);
  const vars = useMemo(() => varsOf(p.prompt), [p]);
  const outline = useMemo(() => extractPromptOutline(p.prompt), [p.prompt]);
  const [vals, setVals] = useState({});
  const [edited, setEdited] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const filled = useMemo(() => fill(p.prompt, vals), [p, vals]);
  const text = edited ?? filled;
  const missing = vars.filter((v) => !(vals[v] || '').trim()).length;
  const filledCount = vars.length - missing;
  const { chars, words } = statsOf(text);

  const setVar = (name, value) => {
    setVals((o) => ({ ...o, [name]: value }));
    setEdited(null);
  };

  const focusVar = (name) => {
    const el = fieldRefs.current[name];
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const fillExamples = () => {
    const next = {};
    vars.forEach((v) => {
      next[v] = suggestSampleValue(v, p.cat);
    });
    setVals(next);
    setEdited(null);
    toast('Đã điền nhanh dữ liệu ví dụ mẫu!');
  };

  const clearVars = () => {
    setVals({});
    setEdited(null);
  };

  const copy = async () => {
    const ok = await copyText(text);
    setCopied(ok);
    toast(ok ? 'Đã sao chép prompt hoàn chỉnh!' : 'Không sao chép được, hãy bôi đen và sao chép thủ công');
    if (ok) setTimeout(() => setCopied(false), 1800);
  };

  const needFilled = () => {
    if (missing === 0 || edited !== null) return true;
    toast(`Còn ${missing} ô chưa điền — bạn có thể bấm "Điền thử ví dụ" hoặc tự nhập`);
    return false;
  };

  const askHere = () => {
    if (!needFilled()) return;
    try {
      localStorage.setItem('cs-ai-pending', JSON.stringify({ text, grade: 'Lớp 12', t: Date.now() }));
    } catch { /* localStorage bị chặn */ }
    ref.current?.close();
    location.hash = 'ai';
  };

  const openExternal = (base) => {
    if (!needFilled()) return;
    const url = base + encodeURIComponent(text);
    if (url.length > 7000) {
      toast('Prompt hơi dài để gửi qua URL — đã hỗ trợ nút Sao chép để dán trực tiếp!');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const shortVars = vars.filter((v) => !LONG_VAR.test(v));
  const longVars = vars.filter((v) => LONG_VAR.test(v));

  return (
    <dialog
      ref={ref}
      className="pl-dialog"
      style={{ '--h': cat.hue ?? 220 }}
      aria-label={p.title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="pl-modal">
        {/* Thanh header cố định tinh gọn */}
        <header className="pl-modal-head">
          <div className="pl-modal-head-left">
            <span className="pl-head-cat">{cat.name}</span>
            {visual.isRealSample && <span className="pl-head-sample-tag">✦ Có ảnh kết quả mẫu</span>}
            {statsOf(p.prompt).chars > 750 && <span className="pl-head-pro-tag">Chuẩn cấu trúc</span>}
          </div>
          <button type="button" className="pl-x" onClick={() => ref.current?.close()} aria-label="Đóng cửa sổ">
            <IcoClose size={16} />
          </button>
        </header>

        <div className="pl-modal-grid">
          {/* CỘT TRÁI: ẢNH MẪU + KẾT QUẢ MẪU + THÔNG SỐ */}
          <aside className="pl-side">
            <div className="pl-stage-card">
              <button
                type="button"
                className="pl-stage-btn"
                onClick={() => setLightboxOpen(true)}
                title="Bấm để phóng to xem ảnh mẫu rõ nét"
              >
                <img src={visual.src} alt={p.title} className="pl-stage-img" />
                <span className="pl-stage-badge">
                  {visual.isRealSample ? '✦ Ảnh kết quả mẫu AI' : `✦ Minh họa · ${cat.name}`}
                </span>
                <span className="pl-stage-zoom" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    <line x1="11" y1="8" x2="11" y2="14" />
                    <line x1="8" y1="11" x2="14" y2="11" />
                  </svg>
                  <span>Phóng to</span>
                </span>
              </button>
              <p className="pl-stage-caption">{visual.caption}</p>
            </div>

            {p.sample && (
              <figure className="pl-sample-card">
                <figcaption>
                  <IcoSpark size={13} />
                  <span>Ví dụ kết quả AI trả về</span>
                </figcaption>
                <blockquote>{p.sample}</blockquote>
              </figure>
            )}

            {outline.length > 0 && (
              <div className="pl-outline-card">
                <div className="pl-outline-title">
                  <span>Cấu trúc đầu ra AI ({outline.length} phần)</span>
                </div>
                <ol className="pl-outline-list">
                  {outline.map((step, i) => (
                    <li key={i}>
                      <span className="pl-outline-idx">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="pl-stats-grid">
              <div className="pl-stat-box">
                <strong>{words.toLocaleString('vi-VN')}</strong>
                <span>Từ</span>
              </div>
              <div className="pl-stat-box">
                <strong>{chars.toLocaleString('vi-VN')}</strong>
                <span>Ký tự</span>
              </div>
              <div className="pl-stat-box">
                <strong>{vars.length}</strong>
                <span>Ô cần điền</span>
              </div>
            </div>

            {p.tags?.length > 0 && (
              <div className="pl-tags">
                {p.tags.map((t) => <span key={t}>#{t}</span>)}
              </div>
            )}
          </aside>

          {/* CỘT PHẢI: TIÊU ĐỀ + BỘ ĐIỀN BIẾN THÔNG MINH + PREVIEW + HÀNH ĐỘNG */}
          <div className="pl-main">
            <div className="pl-title-block">
              <h2>{p.title}</h2>
              <p className="pl-lead">{p.desc}</p>
            </div>

            {vars.length > 0 && (
              <section className="pl-vars-panel">
                <div className="pl-vars-head">
                  <div className="pl-vars-head-title">
                    <b>Điền biến tùy chỉnh</b>
                    <span className="pl-vars-progress">{filledCount}/{vars.length} đã điền</span>
                  </div>
                  <div className="pl-vars-tools">
                    <button type="button" className="pl-mini-action is-accent" onClick={fillExamples}>
                      <IcoSpark size={13} />
                      <span>Điền thử ví dụ</span>
                    </button>
                    {filledCount > 0 && (
                      <button type="button" className="pl-mini-action" onClick={clearVars}>
                        Xóa trắng
                      </button>
                    )}
                  </div>
                </div>

                {shortVars.length > 0 && (
                  <div className={`pl-fields-grid ${shortVars.length === 1 ? 'is-single' : ''}`}>
                    {shortVars.map((v) => {
                      const isDone = Boolean((vals[v] || '').trim());
                      return (
                        <label key={v} className={`pl-field ${isDone ? 'is-done' : ''}`}>
                          <span className="pl-field-lbl">
                            <span>{v}</span>
                            {isDone && <IcoCheck size={13} />}
                          </span>
                          <input
                            ref={(el) => { fieldRefs.current[v] = el; }}
                            value={vals[v] || ''}
                            onChange={(e) => setVar(v, e.target.value)}
                            placeholder={`VD: ${suggestSampleValue(v, p.cat)}`}
                          />
                        </label>
                      );
                    })}
                  </div>
                )}

                {longVars.length > 0 && (
                  <div className="pl-fields-stack">
                    {longVars.map((v) => {
                      const isDone = Boolean((vals[v] || '').trim());
                      return (
                        <label key={v} className={`pl-field ${isDone ? 'is-done' : ''}`}>
                          <span className="pl-field-lbl">
                            <span>{v}</span>
                            {isDone && <IcoCheck size={13} />}
                          </span>
                          <textarea
                            ref={(el) => { fieldRefs.current[v] = el; }}
                            rows={3}
                            value={vals[v] || ''}
                            onChange={(e) => setVar(v, e.target.value)}
                            placeholder={`Nhập ${v}...`}
                          />
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <section className="pl-preview-section">
              <div className="pl-preview-head">
                <div className="pl-preview-head-left">
                  <b>Prompt hoàn chỉnh</b>
                  <span className={'pl-miss' + (missing && edited === null ? ' warn' : '')}>
                    {vars.length === 0
                      ? 'Sẵn sàng sử dụng'
                      : missing && edited === null
                      ? `Còn ${missing} ô chưa điền`
                      : 'Sẵn sàng sử dụng ✓'}
                  </span>
                </div>

                <div className="pl-mode-switch" role="tablist" aria-label="Chế độ xem prompt">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!editMode}
                    className={!editMode ? 'is-on' : ''}
                    onClick={() => setEditMode(false)}
                  >
                    Xem nổi bật
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editMode}
                    className={editMode ? 'is-on' : ''}
                    onClick={() => setEditMode(true)}
                  >
                    Sửa trực tiếp
                  </button>
                </div>
              </div>

              {editMode || edited !== null ? (
                <textarea
                  className="pl-preview"
                  rows={11}
                  value={text}
                  onChange={(e) => setEdited(e.target.value)}
                  aria-label="Prompt hoàn chỉnh, có thể chỉnh sửa trực tiếp"
                />
              ) : (
                <HighlightedPrompt
                  template={p.prompt}
                  vals={vals}
                  onSelectVar={focusVar}
                />
              )}

              {edited !== null && (
                <button
                  type="button"
                  className="pl-link"
                  onClick={() => {
                    setEdited(null);
                    setEditMode(false);
                  }}
                >
                  ↺ Đặt lại theo các ô biến đã điền
                </button>
              )}
            </section>

            <div className="pl-actions">
              <button type="button" className="pl-btn primary" onClick={copy}>
                {copied ? <IcoCheck size={16} /> : <IcoCopy size={16} />}
                <span>{copied ? 'Đã sao chép!' : 'Sao chép Prompt'}</span>
              </button>

              {cat.chat && (
                <>
                  <button type="button" className="pl-btn is-elec" onClick={askHere}>
                    <IcoSpark size={15} />
                    <span>Hỏi ELEC AI</span>
                  </button>
                  <button type="button" className="pl-btn" onClick={() => openExternal('https://chatgpt.com/?q=')}>
                    <span>ChatGPT</span>
                    <IconArrowUpRight size={13} />
                  </button>
                  <button type="button" className="pl-btn" onClick={() => openExternal('https://claude.ai/new?q=')}>
                    <span>Claude</span>
                    <IconArrowUpRight size={13} />
                  </button>
                </>
              )}

              {cat.open && cat.open.map(([name, url]) => (
                <a key={name} className="pl-btn" href={url} target="_blank" rel="noopener noreferrer">
                  <span>Mở {name}</span>
                  <IconArrowUpRight size={13} />
                </a>
              ))}

              <button
                type="button"
                className={'pl-btn ghost pl-btn-save' + (fav ? ' on' : '')}
                onClick={onFav}
                aria-pressed={fav}
                title={fav ? 'Bỏ lưu prompt này' : 'Lưu vào mục Đã lưu'}
              >
                <IcoStar size={15} on={fav} />
                <span>{fav ? 'Đã lưu' : 'Lưu'}</span>
              </button>
            </div>

            {cat.open && (
              <p className="pl-note">
                Mẹo: Bấm <b>Sao chép Prompt</b> rồi dán trực tiếp vào công cụ tạo ảnh / video vừa mở để đạt chất lượng tốt nhất.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* LIGHTBOX PHÓNG TO ẢNH MẪU */}
      {lightboxOpen && (
        <div
          className="pl-lightbox"
          role="dialog"
          aria-label="Xem ảnh mẫu phóng to"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="pl-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="pl-lightbox-close"
              onClick={() => setLightboxOpen(false)}
              aria-label="Đóng ảnh phóng to"
            >
              <IcoClose size={18} />
            </button>
            <img src={visual.src} alt={p.title} />
            <div className="pl-lightbox-bar">
              <b>{p.title}</b>
              <span>{visual.caption}</span>
            </div>
          </div>
        </div>
      )}

      {toastNode}
    </dialog>
  );
}

/* ============================================================
   DANH SÁCH PROMPT — CÓ PHÂN TRANG & BỘ LỌC NHÓM
   ============================================================ */
export default function PromptLibrary({ query = '' }) {
  const [cat, setCat] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [favs, setFavs] = useStored('tools-prompt-fav', []);
  const [copiedId, setCopiedId] = useState(null);
  const [toast, toastNode] = useToast();
  const [page, setPage] = useState(1);

  const toggleFav = (id) =>
    setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  useEffect(() => { setPage(1); }, [query, cat]);

  const counts = useMemo(() => {
    const m = {};
    PROMPTS.forEach((p) => { m[p.cat] = (m[p.cat] || 0) + 1; });
    return m;
  }, []);

  const visibleCats = useMemo(
    () => PROMPT_CATS.filter((c) => c.id !== 'huong-dan' && (counts[c.id] || 0) > 0),
    [counts]
  );

  const list = useMemo(() => {
    const q = norm(query.trim());
    return PROMPTS.filter((p) => {
      if (cat === 'fav') return favs.includes(p.id) && (!q || norm(`${p.title} ${p.desc} ${p.tags.join(' ')} ${p.prompt}`).includes(q));
      if (cat === 'all') return !q || norm(`${p.title} ${p.desc} ${p.tags.join(' ')} ${p.prompt}`).includes(q);
      return p.cat === cat && (!q || norm(`${p.title} ${p.desc} ${p.tags.join(' ')} ${p.prompt}`).includes(q));
    });
  }, [query, cat, favs]);

  const visible = useMemo(() => list.slice(0, page * PAGE_SIZE), [list, page]);
  const hasMore = visible.length < list.length;

  const quickCopy = async (p) => {
    const ok = await copyText(p.prompt);
    toast(ok ? 'Đã sao chép prompt gốc (chứa các biến {{...}} để tùy chỉnh)' : 'Không sao chép được');
    if (ok) { setCopiedId(p.id); setTimeout(() => setCopiedId(null), 1500); }
  };

  const open = PROMPTS.find((p) => p.id === openId);
  const isGuide = cat === 'huong-dan';

  return (
    <>
      <div className="tools-cats pl-cats" role="group" aria-label="Nhóm prompt">
        <button type="button" className={'tools-cat' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>
          Tất cả ({PROMPTS.length})
        </button>
        <button type="button" className={'tools-cat' + (cat === 'fav' ? ' on' : '')} onClick={() => setCat('fav')}>
          <IcoStar size={13} on={cat === 'fav'} />
          <span>Đã lưu ({favs.length})</span>
        </button>
        <button type="button" className={'tools-cat' + (isGuide ? ' on' : '')} onClick={() => setCat('huong-dan')}>
          Hướng dẫn dùng
        </button>
        {visibleCats.map((c) => (
          <button
            key={c.id}
            type="button"
            className={'tools-cat' + (cat === c.id ? ' on' : '') + (c.id === 'anh-ao' ? ' is-featured' : '')}
            onClick={() => setCat(c.id)}
          >
            {c.id === 'anh-ao' && <span className="pl-cat-dot" aria-hidden="true">✦</span>}
            <span>{c.name} ({counts[c.id] || 0})</span>
          </button>
        ))}
      </div>

      {isGuide ? (
        <GuideTab />
      ) : (
        <>
          <div className="pl-status-bar">
            <p className="tools-count">
              Hiển thị <b>{visible.length}</b> / <b>{list.length}</b> prompt · Bấm vào thẻ để xem ảnh mẫu, điền biến và dùng ngay
            </p>
            {cat !== 'anh-ao' && (
              <button type="button" className="pl-sample-shortcut" onClick={() => setCat('anh-ao')}>
                ✦ Xem bộ Prompt Tạo ảnh có ảnh kết quả mẫu ({counts['anh-ao'] || 0})
              </button>
            )}
          </div>

          <div className="tk-grid pl-grid">
            {visible.map((p) => {
              const c = CATS[p.cat] || { name: p.cat, hue: 215, kind: 'blobs' };
              const isFav = favs.includes(p.id);
              return (
                <article key={p.id} className="tk-card pl-card" style={{ '--h': c.hue ?? 215 }}>
                  <button
                    type="button"
                    className="pl-open"
                    onClick={() => setOpenId(p.id)}
                    aria-label={`Mở prompt ${p.title}`}
                  >
                    <CardCover prompt={p} cat={c} />
                    <span className="tk-body">
                      <h3>{p.title}</h3>
                      <span className="tk-desc">{p.desc}</span>
                    </span>
                  </button>
                  <div className="tk-foot">
                    <span className="pl-tagline">
                      {(p.tags || []).slice(0, 3).map((tag) => (
                        <em key={tag}>{tag}</em>
                      ))}
                    </span>
                    <span className="pl-mini">
                      <button
                        type="button"
                        className={'tk-ib' + (isFav ? ' on' : '')}
                        onClick={() => toggleFav(p.id)}
                        aria-pressed={isFav}
                        aria-label={isFav ? 'Bỏ lưu' : 'Lưu prompt'}
                        title={isFav ? 'Bỏ lưu' : 'Lưu prompt'}
                      >
                        <IcoStar size={15} on={isFav} />
                      </button>
                      <button
                        type="button"
                        className={'tk-ib' + (copiedId === p.id ? ' is-copied' : '')}
                        onClick={() => quickCopy(p)}
                        aria-label="Sao chép nhanh"
                        title="Sao chép nhanh"
                      >
                        {copiedId === p.id ? <IcoCheck size={15} /> : <IcoCopy size={15} />}
                      </button>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore && (
            <div className="tc-more">
              <button
                type="button"
                className="tc-btn"
                onClick={() => setPage((pg) => pg + 1)}
              >
                Xem thêm {Math.min(PAGE_SIZE, list.length - visible.length)} prompt ({visible.length}/{list.length})
              </button>
            </div>
          )}

          {list.length === 0 && (
            <div className="tools-empty">
              <p>
                {cat === 'fav' && !query.trim()
                  ? 'Bạn chưa lưu prompt nào. Bấm biểu tượng ngôi sao trên thẻ để lưu lại.'
                  : 'Không tìm thấy prompt phù hợp với bộ lọc hiện tại.'}
              </p>
              {cat !== 'all' && (
                <button type="button" onClick={() => setCat('all')}>
                  Xem tất cả prompt
                </button>
              )}
            </div>
          )}
        </>
      )}

      {open && (
        <PromptModal
          key={open.id}
          p={open}
          fav={favs.includes(open.id)}
          onFav={() => toggleFav(open.id)}
          onClose={() => setOpenId(null)}
        />
      )}
      {toastNode}
    </>
  );
}
