/* ============================================================
   aiVisualSearch.js — GỢI Ý HÌNH ẢNH MINH HỌA TỪ MẠNG & KHO HỌC LIỆU
   ------------------------------------------------------------
   • Tầng 1 (0ms): Ảnh Infographic khoa học (/img/knowledge/) & 105 Trường ĐH (/baoelec/)
   • Tầng 2 (Live Web): Truy vấn trực tiếp Wikipedia / Wikimedia Commons REST API
     (miễn phí, CORS hợp lệ, ảnh khoa học/thực tế độ phân giải cao, không bao giờ gãy)
   • Có cache RAM + timeout 2.8s để KHÔNG BAO GIỜ làm chậm tốc độ trả lời AI.
   ============================================================ */

import { KNOWLEDGE_INFOGRAPHICS } from '../data/knowledgeManifest.js';
import { buildAdmissionGrounding } from './aiAdmissionGrounding.js';

const VISUAL_CACHE = new Map();

const TOPIC_KEYWORDS_TO_WIKI = [
  { re: /ester|este|xà phòng|lipid|chất béo/i, topicId: 'c12-ester', vi: 'Ester', en: 'Ester' },
  { re: /nguyên tử|orbital|proton|neutron|electron/i, topicId: 'c10-atom', vi: 'Nguyên tử', en: 'Atomic orbital' },
  { re: /bảng tuần hoàn|chu kì|độ âm điện/i, topicId: 'c10-periodic', vi: 'Bảng tuần hoàn', en: 'Periodic table' },
  { re: /liên kết ion|cộng hóa trị|liên kết hydrogen/i, topicId: 'c10-bonding', vi: 'Liên kết hóa học', en: 'Chemical bond' },
  { re: /oxi hóa|khử|thăng bằng electron/i, topicId: 'c10-redox', vi: 'Phản ứng oxi hóa khử', en: 'Redox' },
  { re: /enthalpy|tỏa nhiệt|thu nhiệt/i, topicId: 'c10-energy', vi: 'Enthalpy', en: 'Exothermic reaction' },
  { re: /tốc độ phản ứng|xúc tác/i, topicId: 'c10-rate', vi: 'Tốc độ phản ứng', en: 'Reaction rate' },
  { re: /halogen|clo|flor|brom|iot|cl2/i, topicId: 'c10-halogen', vi: 'Halogen', en: 'Halogen' },
  { re: /carbohydrate|glucose|saccharose|tinh bột|cellulose/i, topicId: 'c12-carbohydrate', vi: 'Glucose', en: 'Carbohydrate' },
  { re: /amine|amino acid|peptit|protein/i, topicId: 'c12-amine', vi: 'Amino acid', en: 'Amino acid' },
  { re: /polymer|polime|nhựa|tơ|cao su/i, topicId: 'c12-polymer', vi: 'Polymer', en: 'Polymer' },
  { re: /pin điện|điện phân|galvani|thế điện cực/i, topicId: 'c12-electro', vi: 'Pin Galvani', en: 'Galvanic cell' },
  { re: /kim loại|đại cương kim loại|ăn mòn/i, topicId: 'c12-metal', vi: 'Kim loại', en: 'Metal' },
  { re: /dao động điều hòa|con lắc lò xo|con lắc đơn/i, topicId: 'ly-c1-daodong', vi: 'Dao động điều hòa', en: 'Simple harmonic motion' },
  { re: /sóng cơ|giao thoa|sóng dừng|bước sóng/i, topicId: 'ly-c2-song', vi: 'Giao thoa sóng', en: 'Wave interference' },
  { re: /điện trường|tụ điện|coulomb|mạch điện|định luật ohm/i, topicId: 'ly-c3-dientruong', vi: 'Điện trường', en: 'Electric field' },
  { re: /nhiệt học|khí lí tưởng|đẳng nhiệt|nhiệt dung/i, topicId: 'ly-c1-nhiet', vi: 'Khí lý tưởng', en: 'Ideal gas law' },
  { re: /từ trường|cảm ứng điện từ|lực từ/i, topicId: null, vi: 'Từ trường', en: 'Magnetic field' },
  { re: /hạt nhân|phóng xạ|phân hạch|nhiệt hạch/i, topicId: null, vi: 'Phóng xạ', en: 'Radioactive decay' },
  { re: /\bdna\b|\badn\b|phiên mã|dịch mã|nhân đôi/i, topicId: null, vi: 'DNA', en: 'DNA replication' },
  { re: /tế bào|ti thể|lục lạp|quang hợp|hô hấp tế bào/i, topicId: null, vi: 'Tế bào nhân thực', en: 'Eukaryotic cell' },
  { re: /nguyên phân|giảm phân|nhiễm sắc thể/i, topicId: null, vi: 'Nguyên phân', en: 'Mitosis' },
  { re: /di truyền|mendel|punnett|quần thể/i, topicId: null, vi: 'Di truyền học Mendel', en: 'Punnett square' },
  { re: /hệ sinh thái|chuỗi thức ăn|lưới thức ăn|tiến hóa/i, topicId: null, vi: 'Hệ sinh thái', en: 'Ecological pyramid' },
  { re: /benzene|benzen|hydrocarbon|alkane|alkene/i, topicId: null, vi: 'Benzen', en: 'Benzene' },
];

const WANTS_VISUAL_RE = /(hình ảnh|ảnh minh họa|cho xem ảnh|tìm ảnh|minh họa|sơ đồ|cấu tạo|mô hình|đồ thị|hình vẽ|ester|nguyên tử|bảng tuần hoàn|dna|adn|tế bào|dao động|sóng|mạch điện|pin điện|phóng xạ|quang hợp|bách khoa|kinh tế quốc dân|ngoại thương|y hà nội|uit|đại học)/i;

function extractSearchTerms(query = '') {
  const clean = String(query || '')
    .replace(/^(cho mình|hãy|giúp mình|tìm|gợi ý|vẽ|lập|giải thích|xem)\s+/gi, '')
    .replace(/(hình ảnh|ảnh minh họa|trên mạng|sơ đồ tư duy|chi tiết|ngắn gọn|là gì|như thế nào)/gi, ' ')
    .replace(/[?!.,:;()"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.slice(0, 64);
}

async function fetchWikiImages(lang, term, limit = 3) {
  if (!term || term.length < 2 || typeof fetch !== 'function') return [];
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(term)}&gsrlimit=${limit + 2}&prop=pageimages|info&inprop=url&pithumbsize=540&format=json&origin=*`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2800);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    return pages
      .filter((p) => p?.thumbnail?.source && !/\.svg\.png$/i.test(p.thumbnail.source) || (p?.thumbnail?.source && p.thumbnail.width >= 180))
      .filter((p) => !/Flag_of|Disambig|Commons-logo|Wiki_letter|Question_book/i.test(p.thumbnail.source))
      .slice(0, limit)
      .map((p) => ({
        id: `wiki-${lang}-${p.pageid}`,
        title: p.title,
        thumbUrl: p.thumbnail.source,
        pageUrl: p.fullurl || `https://${lang}.wikipedia.org/?curid=${p.pageid}`,
        source: lang === 'vi' ? 'Wikipedia VN' : 'Wikimedia',
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tìm gợi ý hình ảnh minh họa chất lượng cao (Kho Infographic ELEC AI + Ảnh trường ĐH + Live Wikipedia/Wikimedia).
 * Luôn nhanh, an toàn, không bao giờ ném lỗi.
 */
export async function searchEducationalVisuals(query = '', { force = false } = {}) {
  const raw = String(query || '').trim();
  if (!raw) return [];
  if (!force && !WANTS_VISUAL_RE.test(raw)) return [];

  const cacheKey = raw.toLowerCase().slice(0, 80);
  if (VISUAL_CACHE.has(cacheKey)) return VISUAL_CACHE.get(cacheKey);

  const out = [];
  const seenUrls = new Set();
  const pushImg = (item) => {
    if (!item?.thumbUrl || seenUrls.has(item.thumbUrl)) return;
    seenUrls.add(item.thumbUrl);
    out.push(item);
  };

  /* 1. Ảnh trường ĐH thật từ Báo ELEC AI nếu hỏi về tuyển sinh */
  try {
    const adm = buildAdmissionGrounding(raw);
    if (adm?.matchedUniversities?.length) {
      adm.matchedUniversities.slice(0, 2).forEach((u) => {
        if (!u.image) return;
        const imgUrl = u.image.startsWith('/') || u.image.startsWith('http')
          ? u.image
          : `/baoelec/${u.image.replace(/^\.\//, '')}`;
        pushImg({
          id: `uni-${u.code}`,
          title: `${u.name} (${u.code})`,
          thumbUrl: imgUrl,
          pageUrl: `/baoelec/pages/chi-tiet/${u.slug}.html`,
          source: 'Báo ELEC AI',
        });
      });
    }
  } catch { /* ignore */ }

  /* 2. Ảnh Infographic chuẩn GDPT 2018 từ kho tri thức ELEC AI */
  const matchedTopic = TOPIC_KEYWORDS_TO_WIKI.find((t) => t.re.test(raw));
  if (matchedTopic?.topicId && KNOWLEDGE_INFOGRAPHICS[matchedTopic.topicId]) {
    KNOWLEDGE_INFOGRAPHICS[matchedTopic.topicId].slice(0, 2).forEach((inf) => {
      pushImg({
        id: inf.id,
        title: inf.title,
        thumbUrl: inf.url,
        pageUrl: null,
        source: 'Infographic ELEC AI',
      });
    });
  }

  /* 3. Truy vấn song song hình ảnh khoa học/thực tế trực tiếp từ Wikipedia VN & Wikimedia */
  const viTerm = matchedTopic?.vi || extractSearchTerms(raw);
  const enTerm = matchedTopic?.en || '';
  const [viImgs, enImgs] = await Promise.all([
    fetchWikiImages('vi', viTerm, 3),
    enTerm ? fetchWikiImages('en', enTerm, 2) : Promise.resolve([]),
  ]);

  [...viImgs, ...enImgs].forEach((img) => {
    if (out.length < 4) pushImg(img);
  });

  const final = out.slice(0, 4);
  if (VISUAL_CACHE.size > 60) VISUAL_CACHE.clear();
  VISUAL_CACHE.set(cacheKey, final);
  return final;
}
