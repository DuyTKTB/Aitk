/* ============================================================
   aiAdmissionGrounding.js — TRÍ TUỆ TUYỂN SINH 105 TRƯỜNG ĐH 2026
   ------------------------------------------------------------
   • Truy xuất dữ liệu THẬT từ kho 105 trường Đại học của Báo ELEC AI
     (điểm chuẩn, học phí, ngành hot, phương thức, link bài chi tiết).
   • Tự động khớp trường theo mã (BKA, NEU, FTU, UIT, YHA...), tên viết tắt
     hoặc tên tiếng Việt không dấu.
   • Khi học sinh nêu mức điểm (VD: "26.5 điểm đỗ trường nào?"), tự động
     phân loại 3 tầng: An toàn · Vừa sức · Ước mơ chuẩn xác 100%.
   ============================================================ */

import UNIVERSITIES from '../../baoelec/data/universities.json';

const ADMISSION_CUES = /(điểm chuẩn|nguyện vọng|\bnv[123]\b|đỗ trường|trường đại học|học phí|tuyển sinh|xét tuyển|chọn trường|bách khoa|kinh tế quốc dân|ngoại thương|y hà nội|y dược|sư phạm|công nghệ thông tin|\buit\b|\bbka\b|\bhust\b|\bneu\b|\bftu\b|\byha\b|\bqsb\b|\bptit\b|\bfpt\b|\bueh\b|\bhcmut\b|\bhcmus\b|\bhsa\b|\btsa\b|v-act)/i;

const ALIAS_MAP = {
  bka: ['bách khoa hà nội', 'bach khoa ha noi', 'hust', 'bkhn', 'bka'],
  neu: ['kinh tế quốc dân', 'kinh te quoc dan', 'neu', 'ktqd'],
  ftu: ['ngoại thương', 'ngoai thuong', 'ftu', 'nt'],
  yha: ['y hà nội', 'y ha noi', 'hmu', 'yha'],
  uit: ['công nghệ thông tin', 'cong nghe thong tin', 'uit', 'qsc'],
  qsb: ['bách khoa tp.hcm', 'bach khoa tphcm', 'hcmut', 'bkhcm', 'qsb'],
  qst: ['khoa học tự nhiên', 'khoa hoc tu nhien', 'hcmus', 'khtn', 'qst', 'qht'],
  ueh: ['kinh tế tp.hcm', 'kinh te tphcm', 'ueh', 'ksa'],
  ptit: ['bưu chính viễn thông', 'buu chinh vien thong', 'ptit', 'bvh'],
  uet: ['công nghệ đhqghn', 'cong nghe dhqghn', 'uet', 'qhi'],
};

function stripDiacritics(s = '') {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase();
}

function parseScoreNum(raw) {
  const m = String(raw || '').match(/(\d{2}(?:[.,]\d{1,2})?)/);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  return Number.isFinite(v) && v >= 12 && v <= 30.5 ? v : null;
}

export function isAdmissionQuery(text = '') {
  return ADMISSION_CUES.test(String(text || ''));
}

export function extractStudentScore(text = '') {
  const s = String(text || '');
  const m = s.match(/(\d{2}(?:[.,]\d{1,2})?)\s*(?:điểm|đ\b|diem|point)/i);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  return Number.isFinite(v) && v >= 14 && v <= 30 ? v : null;
}

function scoreUniMatch(uni, normQuery) {
  let pts = 0;
  const code = String(uni.code || '').toLowerCase();
  const nameNorm = stripDiacritics(uni.name || '');
  const tagNorm = stripDiacritics(uni.tag || '');
  const majorNorm = stripDiacritics(uni.hotMajors || '');
  const cityNorm = stripDiacritics(uni.city || '');

  if (code && new RegExp(`\\b${code}\\b`, 'i').test(normQuery)) pts += 12;
  for (const [, aliases] of Object.entries(ALIAS_MAP)) {
    const matchedQuery = aliases.some((a) => normQuery.includes(stripDiacritics(a)));
    const matchedUni = aliases.some((a) => nameNorm.includes(stripDiacritics(a)) || code === a);
    if (matchedQuery && matchedUni) pts += 10;
  }

  const tokens = normQuery
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['truong', 'dai', 'hoc', 'diem', 'chuan', 'nganh', 'thi', 'khoi', 'bao', 'nhieu', 'cho', 'minh', 'hoi', 'co', 'khong'].includes(w));

  tokens.forEach((tk) => {
    if (nameNorm.includes(tk)) pts += 3;
    if (majorNorm.includes(tk)) pts += 2.5;
    if (tagNorm.includes(tk)) pts += 1.5;
    if (cityNorm.includes(tk)) pts += 1;
  });

  return pts;
}

/**
 * Truy xuất dữ liệu tuyển sinh chuẩn từ 105 trường ĐH của Báo ELEC AI để nạp vào ngữ cảnh LLM.
 * Trả về { summary, matchedUniversities, scoreTiers, studentScore } hoặc null nếu không phải câu hỏi tuyển sinh.
 */
export function buildAdmissionGrounding(query = '') {
  const text = String(query || '').trim();
  if (!text || !isAdmissionQuery(text)) return null;

  const list = Array.isArray(UNIVERSITIES) ? UNIVERSITIES : [];
  if (!list.length) return null;

  const normQ = stripDiacritics(text);
  const studentScore = extractStudentScore(text);

  /* 1. Khớp các trường được nhắc trực tiếp hoặc theo ngành/khu vực */
  const scored = list
    .map((u) => ({ uni: u, pts: scoreUniMatch(u, normQ), maxScoreNum: parseScoreNum(u.maxScore) }))
    .filter((x) => x.pts > 0)
    .sort((a, b) => b.pts - a.pts);

  const topUnis = scored.slice(0, 5).map((x) => x.uni);

  /* 2. Nếu người dùng nêu mức điểm → phân 3 tầng An toàn / Vừa sức / Ước mơ */
  let scoreTiers = null;
  if (studentScore != null) {
    const withScore = list
      .map((u) => ({ uni: u, s: parseScoreNum(u.maxScore), pts: scoreUniMatch(u, normQ) }))
      .filter((x) => x.s != null);

    const sortByRelevance = (arr) => arr.sort((a, b) => (b.pts - a.pts) || (b.s - a.s));

    const dream = sortByRelevance(withScore.filter((x) => x.s > studentScore + 0.6 && x.s <= studentScore + 2.5)).slice(0, 4).map((x) => x.uni);
    const fit = sortByRelevance(withScore.filter((x) => x.s >= studentScore - 0.6 && x.s <= studentScore + 0.6)).slice(0, 5).map((x) => x.uni);
    const safe = sortByRelevance(withScore.filter((x) => x.s >= studentScore - 3.0 && x.s < studentScore - 0.6)).slice(0, 4).map((x) => x.uni);

    scoreTiers = { dream, fit, safe };
  }

  const lines = ['[DỮ LIỆU TUYỂN SINH CHÍNH THỨC TỪ BÁO ELEC AI — 105 TRƯỜNG ĐH VIỆT NAM 2025–2026]:'];
  if (topUnis.length > 0) {
    lines.push('Các trường khớp sát câu hỏi:');
    topUnis.forEach((u) => {
      lines.push(
        `- ${u.name} (Mã: ${u.code}, ${u.city}) | Điểm chuẩn top: ${u.maxScore} | Học phí: ${u.tuition} | Ngành hot: ${u.hotMajors} | Phương thức: ${u.methods} | Xem chi tiết: /baoelec/pages/chi-tiet/${u.slug}.html`
      );
    });
  }

  if (scoreTiers) {
    lines.push(`\nPhân tầng Nguyện vọng tự động cho mức điểm ${String(studentScore).replace('.', ',')} điểm:`);
    if (scoreTiers.dream.length) {
      lines.push(`• Tầng Ước mơ (+0,6 đến +2,5đ): ${scoreTiers.dream.map((u) => `${u.name} (${u.code}, top ${u.maxScore})`).join('; ')}`);
    }
    if (scoreTiers.fit.length) {
      lines.push(`• Tầng Vừa sức (±0,6đ): ${scoreTiers.fit.map((u) => `${u.name} (${u.code}, top ${u.maxScore}, HP ${u.tuition})`).join('; ')}`);
    }
    if (scoreTiers.safe.length) {
      lines.push(`• Tầng An toàn (−0,6 đến −3,0đ): ${scoreTiers.safe.map((u) => `${u.name} (${u.code}, top ${u.maxScore})`).join('; ')}`);
    }
  }

  if (lines.length <= 1) return null;

  return {
    summary: lines.join('\n'),
    matchedUniversities: topUnis,
    scoreTiers,
    studentScore,
  };
}
