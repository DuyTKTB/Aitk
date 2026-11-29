/**
 * scripts/ingest-biology-library.mjs
 * ------------------------------------------------------------------
 * Đọc siêu tốc toàn bộ thư mục gốc "Tài liệu Sinh học Elec AI" bằng cách
 * chỉ giải nén `word/document.xml` (bỏ qua hàng trăm MB ảnh EMF/PNG trong
 * `word/media/`), khử trùng lặp và xuất thành:
 *   1. public/docs/sinh-hoc/<slug>.json   (tải lười khi mở đọc — siêu nhẹ)
 *   2. src/data/biologyDocsCatalog.js     (danh mục nạp vào DocsLibrary)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import JSZip from 'jszip';

const SOURCE_DIR = path.resolve(process.cwd(), 'Tài liệu Sinh học Elec AI');
const OUT_JSON_DIR = path.resolve(process.cwd(), 'public/docs/sinh-hoc');
const OUT_CATALOG = path.resolve(process.cwd(), 'src/data/biologyDocsCatalog.js');

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function decodeXmlEntities(s) {
  return String(s || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

/**
 * Chuyển 1 đoạn OOXML (<w:p>...</w:p>) thành HTML sạch + plain text,
 * giữ in đậm, in nghiêng, gạch chân, chỉ số trên/dưới (sup/sub), công thức OMML text.
 */
function parseParagraphXml(pXml) {
  let htmlParts = [];
  let textParts = [];

  // Phát hiện heading hoặc tiêu đề câu hỏi
  const isHeading = /<w:pStyle\s+w:val="Heading[1-4]"/i.test(pXml);
  const hasDrawing = /<w:drawing\b|<w:pict\b|<v:imagedata\b/i.test(pXml);

  // Tách lần lượt các run <w:r> hoặc OMML <m:oMath>
  const tokenRe = /<w:r\b[^>]*>[\s\S]*?<\/w:r>|<m:oMath\b[^>]*>[\s\S]*?<\/m:oMath>/g;
  let m;
  while ((m = tokenRe.exec(pXml)) !== null) {
    const chunk = m[0];
    if (chunk.startsWith('<m:oMath')) {
      // Trích text công thức OMML gọn gàng
      const mathTexts = [...chunk.matchAll(/<m:t\b[^>]*>([\s\S]*?)<\/m:t>/g)]
        .map((x) => decodeXmlEntities(x[1]))
        .join('');
      if (mathTexts.trim()) {
        htmlParts.push(`<code class="edr-math">${escapeHtml(mathTexts)}</code>`);
        textParts.push(mathTexts);
      }
      continue;
    }

    const rPrMatch = chunk.match(/<w:rPr>[\s\S]*?<\/w:rPr>/);
    const rPr = rPrMatch ? rPrMatch[0] : '';
    const isBold = /<w:b(?:\s*\/|\s+w:val="(?!false|0)[^"]*")>/i.test(rPr);
    const isItalic = /<w:i(?:\s*\/|\s+w:val="(?!false|0)[^"]*")>/i.test(rPr);
    const isUnderline = /<w:u\s+w:val="(?!none)[^"]*"/i.test(rPr);
    const isSup = /<w:vertAlign\s+w:val="superscript"/i.test(rPr);
    const isSub = /<w:vertAlign\s+w:val="subscript"/i.test(rPr);

    // Lấy tất cả <w:t>, <w:tab/>, <w:br/> bên trong run
    let runText = '';
    const innerRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>/g;
    let im;
    while ((im = innerRe.exec(chunk)) !== null) {
      if (im[0].startsWith('<w:tab')) runText += '  ';
      else if (im[0].startsWith('<w:br')) runText += '\n';
      else runText += decodeXmlEntities(im[1]);
    }

    if (!runText) continue;
    textParts.push(runText);

    let out = escapeHtml(runText).replace(/\n/g, '<br/>');
    if (isSup) out = `<sup>${out}</sup>`;
    else if (isSub) out = `<sub>${out}</sub>`;
    if (isUnderline) out = `<u>${out}</u>`;
    if (isItalic) out = `<em>${out}</em>`;
    if (isBold) out = `<strong>${out}</strong>`;
    htmlParts.push(out);
  }

  const plain = textParts.join('').replace(/\u00a0/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
  const innerHtml = htmlParts.join('').replace(/\u00a0/g, ' ').trim();

  if (!plain && !hasDrawing) return { html: '', text: '' };
  if (!plain && hasDrawing) {
    return { html: '<p class="edr-img-note">[Hình minh họa trong bản Word gốc]</p>', text: '' };
  }

  // Gắn class ngữ nghĩa để Reader hỗ trợ ẩn/hiện đáp án & highlight Câu hỏi
  let cls = '';
  if (/^(?:PHẦN\s+[I|V|X]+|CHỦ ĐỀ|CHƯƠNG|BÀI\s+\d+|A\.|B\.|I\.|II\.|III\.)\b/i.test(plain) && plain.length < 160) {
    return { html: `<h3 class="edr-sec">${innerHtml}</h3>`, text: plain };
  }
  if (/^Câu\s+\d+\s*[.:]/i.test(plain)) {
    cls = ' class="edr-q"';
  } else if (/^(?:Hướng dẫn giải|Lời giải|Đáp án|ĐÁP ÁN|Giải thích|Chọn\s+[A-D]\b)/i.test(plain)) {
    cls = ' class="edr-ans"';
  }

  const tag = isHeading ? 'h3' : 'p';
  const imgBadge = hasDrawing ? ' <span class="edr-img-note">[Có hình minh họa]</span>' : '';
  return { html: `<${tag}${cls}>${innerHtml}${imgBadge}</${tag}>`, text: plain };
}

function parseTableXml(tblXml) {
  const rows = [];
  const textRows = [];
  const trRe = /<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g;
  let trM;
  while ((trM = trRe.exec(tblXml)) !== null) {
    const cells = [];
    const textCells = [];
    const tcRe = /<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g;
    let tcM;
    while ((tcM = tcRe.exec(trM[0])) !== null) {
      const pRe = /<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;
      const cellHtml = [];
      const cellTxt = [];
      let pM;
      while ((pM = pRe.exec(tcM[0])) !== null) {
        const parsed = parseParagraphXml(pM[0]);
        if (parsed.text) {
          cellTxt.push(parsed.text);
          cellHtml.push(parsed.html.replace(/^<\/?(?:p|h3)[^>]*>|<\/(?:p|h3)>$/g, ''));
        }
      }
      cells.push(`<td>${cellHtml.join('<br/>')}</td>`);
      textCells.push(cellTxt.join(' '));
    }
    if (cells.length > 0 && textCells.some((x) => x.trim())) {
      rows.push(`<tr>${cells.join('')}</tr>`);
      textRows.push(textCells.join(' | '));
    }
  }
  if (rows.length === 0) return { html: '', text: '' };
  return {
    html: `<div class="edr-tbl-wrap"><table class="edr-tbl"><tbody>${rows.join('')}</tbody></table></div>`,
    text: textRows.join('\n'),
  };
}

function parseDocumentXml(xml) {
  const bodyMatch = xml.match(/<w:body>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : xml;

  const htmlBlocks = [];
  const textLines = [];

  // Duyệt tuần tự cấp 1 bên trong <w:body>: <w:p> hoặc <w:tbl>
  let idx = 0;
  const len = body.length;
  while (idx < len) {
    const nextP = body.indexOf('<w:p', idx);
    const nextTbl = body.indexOf('<w:tbl', idx);
    if (nextP === -1 && nextTbl === -1) break;

    const isTbl = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);
    if (isTbl) {
      // Tìm </w:tbl> tương ứng (hỗ trợ bảng lồng nhau)
      let depth = 0;
      let pos = nextTbl;
      let endPos = -1;
      const tagRe = /<(\/?)w:tbl\b[^>]*>/g;
      tagRe.lastIndex = nextTbl;
      let tm;
      while ((tm = tagRe.exec(body)) !== null) {
        if (tm[1] === '/') depth--;
        else depth++;
        if (depth === 0) {
          endPos = tm.index + tm[0].length;
          break;
        }
      }
      if (endPos === -1) break;
      const tblParsed = parseTableXml(body.slice(nextTbl, endPos));
      if (tblParsed.html) {
        htmlBlocks.push(tblParsed.html);
        textLines.push(tblParsed.text);
      }
      idx = endPos;
    } else {
      // Kiểm tra đúng thẻ <w:p> hoặc <w:p ...> (không phải <w:pPr>, <w:pStyle>)
      const ch = body[nextP + 4];
      if (ch !== '>' && ch !== ' ' && ch !== '/') {
        idx = nextP + 4;
        continue;
      }
      const endP = body.indexOf('</w:p>', nextP);
      const selfEnd = body.indexOf('/>', nextP);
      const openEnd = body.indexOf('>', nextP);
      if (selfEnd !== -1 && selfEnd < openEnd + 2 && (endP === -1 || selfEnd < endP)) {
        idx = selfEnd + 2;
        continue;
      }
      if (endP === -1) break;
      const pParsed = parseParagraphXml(body.slice(nextP, endP + 6));
      if (pParsed.html) htmlBlocks.push(pParsed.html);
      if (pParsed.text) textLines.push(pParsed.text);
      idx = endP + 6;
    }
  }

  return {
    html: htmlBlocks.join('\n'),
    text: textLines.join('\n'),
  };
}

function cleanTitle(rawName, grade, chapter) {
  let t = rawName.replace(/\.(docx|doc)$/i, '').trim();
  if (/^ma_de_0501$/i.test(t)) {
    return 'Đề thi thử Tốt nghiệp THPT 2026 Hà Tĩnh Lần 2 — Sinh học (Mã đề 0501)';
  }
  if (/ĐÁP ÁN THI THỬ TN THPT 2026 - HÀ TĨNH/i.test(t)) {
    return 'Đáp án & Lời giải chi tiết Đề thi thử TN THPT 2026 Hà Tĩnh Lần 2 (Sinh học)';
  }
  if (/^04_QLDT/i.test(t)) {
    return 'Chuyên đề 4: Các quy luật di truyền (Lý thuyết & Bài tập trọng tâm)';
  }
  if (/^06_DT QUẦN THỂ/i.test(t)) {
    return 'Chuyên đề 6: Di truyền quần thể — Định luật Hardy–Weinberg';
  }
  if (/^01_DI TRUYỀN PHÂN TỬ/i.test(t)) {
    return 'Chuyên đề 1: Di truyền phân tử & Điều hòa biểu hiện gene';
  }
  if (/^02_ĐB GENE/i.test(t)) {
    return 'Chuyên đề 2: Đột biến gene & Công nghệ gene';
  }
  if (/^03_NST/i.test(t)) {
    return 'Chuyên đề 3: Nhiễm sắc thể, Phân bào & Đột biến NST';
  }
  if (/^07_TIẾN HÓA/i.test(t)) {
    return 'Chuyên đề 7: Tiến hóa (Lý thuyết & Bộ câu hỏi trọng tâm)';
  }
  if (/^08_SINH THÁI/i.test(t)) {
    return 'Chuyên đề 8: Sinh thái học (Lý thuyết & Bài tập trọng tâm)';
  }

  t = t
    .replace(/^(Bản sao của\s+)+/gi, '')
    .replace(/\s*-\s*Copy$/i, '')
    .replace(/\s*\(1\)$/i, '')
    .replace(/^\d+\s*[-_.]+\s*NHCH\s*[-_.]*\s*(Sinh\s*1[012])?\s*[-_.]*\s*(CĐ\s*\d+|CD\s*\d+)?\s*[-_.]*/i, '')
    .replace(/^NHCH\s*[-_.]*\s*(Sinh\s*1[012])?\s*[-_.]*/i, '')
    .replace(/\(v[oò]ng\s*\d+\)\s*[-_.]*/gi, '')
    .replace(/V[ÒO]NG\s*\d+\s*[-_.]*/gi, '')
    .replace(/^CĐ\s*\d+\s*[-_.]*/i, '')
    .replace(/^\d+\.\s*/i, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.+$/g, '')
    .trim();

  const letters = t.replace(/[^A-Za-zÀ-ỹ]/g, '');
  const upperLetters = letters.replace(/[^A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝĂĐĨŨƠƯẠ-Ỹ]/g, '');
  if (letters.length > 12 && upperLetters.length / letters.length > 0.8) {
    t = t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  }

  const fixes = [
    [/\bdna\b/gi, 'DNA'], [/\badn\b/gi, 'ADN'], [/\brna\b/gi, 'RNA'],
    [/\bnst\b/gi, 'NST'], [/\batp\b/gi, 'ATP'], [/\bthpt\b/gi, 'THPT'],
    [/tến hóa/gi, 'Tiến hóa'], [/biểu gen gene/gi, 'biểu hiện gene'],
    [/tông hợp/gi, 'tổng hợp'], [/synape/gi, 'Synapse'],
    [/\bchvc\b/gi, 'Chuyển hóa vật chất'], [/\bđv\b/gi, 'động vật'],
    [/\btv\b/gi, 'thực vật'], [/hormone tv/gi, 'Hormone thực vật'],
    [/thuc hanh bam ngon, tia canh tinh tuoi cay/gi, 'Thực hành bấm ngọn, tỉa cành, tính tuổi cây'],
    [/DI TRUYEN TE BAO_tong hop/gi, 'Tổng hợp câu hỏi Di truyền tế bào'],
    [/Trac-nghiem-Sinh-11-Co-Dap-An/gi, 'Trắc nghiệm Sinh học 11 — Chuyển hóa vật chất & Năng lượng (Có đáp án)'],
  ];
  for (const [re, rep] of fixes) t = t.replace(re, rep);
  t = t.replace(/\s{2,}/g, ' ').trim();
  if (t) t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length < 10 && chapter) return `${chapter} — Sinh học ${grade}`;
  return t;
}

function classifyFile(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  let grade = 12;
  let chapter = 'Sinh học THPT';
  let kind = 'cd';

  if (norm.startsWith('SINH HỌC 10')) {
    grade = 10;
    const base = path.basename(norm).toLowerCase();
    if (/bài\s*1|bài\s*2|bài\s*3|cấp độ|giới thiệu/.test(base)) chapter = 'Khái quát Sinh học & Cấp độ tổ chức';
    else if (/bài\s*4|bài\s*5|bài\s*6|nguyên tố|nước|phân tử/.test(base)) chapter = 'Thành phần hóa học của tế bào';
    else if (/bài\s*7|bài\s*8|bài\s*9|bài\s*10|nhân sơ|nhân thực|cấu trúc/.test(base)) chapter = 'Cấu trúc tế bào';
    else if (/bài\s*11|bài\s*12|bài\s*13|bài\s*14|bài\s*15|bài\s*16|vận chuyển|enzyme|tổng hợp|phân giải/.test(base)) chapter = 'Trao đổi chất & Chuyển hóa năng lượng tế bào';
    else if (/bài\s*17|bài\s*18|bài\s*19|bài\s*20|bài\s*21|chu kỳ|phân bào|thông tin|công nghệ tế bào/.test(base)) chapter = 'Chu kì tế bào, Phân bào & Công nghệ tế bào';
    else chapter = 'Vi sinh vật & Virus';
    kind = 'cd';
  } else if (norm.startsWith('Sinh học 11')) {
    grade = 11;
    if (/Trao đổi chất/i.test(norm)) {
      chapter = /thực vật/i.test(norm) ? 'Trao đổi chất & Năng lượng ở Thực vật' : 'Trao đổi chất & Năng lượng ở Động vật';
    } else if (/Cảm ứng/i.test(norm)) chapter = 'Cảm ứng ở sinh vật';
    else if (/Sinh trưởng/i.test(norm)) chapter = 'Sinh trưởng và phát triển';
    else if (/Sinh sản/i.test(norm)) chapter = 'Sinh sản ở sinh vật';
    else chapter = 'Sinh học cơ thể lớp 11';
    kind = 'cd';
  } else if (norm.startsWith('Elec AI Sinh học 12')) {
    grade = 12;
    if (/Di truyền phân tử/i.test(norm)) chapter = 'Di truyền phân tử & Công nghệ gene';
    else if (/NST/i.test(norm)) chapter = 'NST, Phân bào & Đột biến NST';
    else if (/quy luật di truyền/i.test(norm)) chapter = 'Các quy luật di truyền';
    else if (/Di truyền học người/i.test(norm)) chapter = 'Di truyền học người & Phả hệ';
    else if (/Di truyền quần thể/i.test(norm)) chapter = 'Di truyền quần thể';
    else if (/Tiến hóa/i.test(norm)) chapter = 'Tiến hóa';
    else if (/Sinh thái/i.test(norm)) chapter = 'Sinh thái học';
    const base = path.basename(norm);
    kind = /^0\d_/.test(base) ? 'lt' : 'cd';
  } else if (norm.startsWith('Đề thi Tốt nghiệp')) {
    grade = 12;
    chapter = 'Đề thi thử Tốt nghiệp THPT 2026';
    kind = 'de';
  }
  return { grade, chapter, kind };
}

function walkDocx(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDocx(full, out);
    else if (path.extname(entry.name).toLowerCase() === '.docx') out.push(full);
  }
  return out;
}

async function main() {
  const t0 = Date.now();
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`Không tìm thấy thư mục nguồn: ${SOURCE_DIR}`);
  }
  fs.rmSync(OUT_JSON_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_JSON_DIR, { recursive: true });

  const allFiles = walkDocx(SOURCE_DIR);
  const seenHash = new Set();
  const seenNormalizedKey = new Set();
  const catalog = [];
  let totalJsonBytes = 0;
  let skippedDupes = 0;

  allFiles.sort((a, b) => a.length - b.length || a.localeCompare(b, 'vi'));

  for (const full of allFiles) {
    const rel = path.relative(SOURCE_DIR, full);
    const baseName = path.basename(full);

    if (/^De-Word-Mau-Chuan-3-Phan-GDPT2025\.docx$/i.test(baseName)) { skippedDupes++; continue; }
    if (/^Ma_de_050[2-8]\.docx$/i.test(baseName)) { skippedDupes++; continue; }

    const buf = fs.readFileSync(full);
    const hash = crypto.createHash('md5').update(buf).digest('hex');
    if (seenHash.has(hash)) { skippedDupes++; continue; }
    seenHash.add(hash);

    const { grade, chapter, kind } = classifyFile(rel);
    const title = cleanTitle(baseName, grade, chapter);
    const normKey = `${grade}|${slugify(title)}`;
    if (seenNormalizedKey.has(normKey)) { skippedDupes++; continue; }
    seenNormalizedKey.add(normKey);

    try {
      const zip = await JSZip.loadAsync(buf);
      const docXmlFile = zip.file('word/document.xml');
      if (!docXmlFile) { skippedDupes++; continue; }
      const docXml = await docXmlFile.async('string');

      const { html, text } = parseDocumentXml(docXml);
      if (text.length < 150) { skippedDupes++; continue; }

      const qMatches = text.match(/(?:^|\n)\s*Câu\s+\d+\s*[.:]/gi) || [];
      const questionCount = qMatches.length;
      const hasAnswers = /(?:Hướng dẫn giải|Lời giải|ĐÁP ÁN|Đáp án\s*:|Chọn\s+[A-D]\b)/i.test(text);

      const slug = `sinh-${grade}-${slugify(title)}`.slice(0, 88);
      const docId = `elec-${slug}`;

      const subParts = [chapter];
      if (questionCount > 0) subParts.push(`${questionCount} câu hỏi`);
      if (hasAnswers) subParts.push('Có đáp án');

      const docPayload = {
        id: docId,
        slug,
        title,
        grade,
        subject: 'sinh',
        kind,
        chapter,
        source: 'Tài liệu Sinh học ELEC AI',
        questionCount,
        hasAnswers,
        charCount: text.length,
        html,
      };

      const jsonStr = JSON.stringify(docPayload);
      fs.writeFileSync(path.join(OUT_JSON_DIR, `${slug}.json`), jsonStr, 'utf8');
      totalJsonBytes += Buffer.byteLength(jsonStr, 'utf8');

      catalog.push({
        id: docId,
        grade,
        subject: 'sinh',
        kind,
        chapter,
        title,
        sub: subParts.join(' · '),
        questionCount,
        hasAnswers,
        readerUrl: `/docs/sinh-hoc/${slug}.json`,
        source: 'Tài liệu Sinh học ELEC AI',
        hot: kind === 'de' || (grade === 12 && kind === 'lt'),
      });
    } catch (err) {
      console.warn('[ingest-biology] Skip error:', rel, err.message);
    }
  }

  const kindOrder = { de: 0, lt: 1, cd: 2 };
  catalog.sort((a, b) => {
    if (b.grade !== a.grade) return b.grade - a.grade;
    if ((kindOrder[a.kind] ?? 9) !== (kindOrder[b.kind] ?? 9)) return (kindOrder[a.kind] ?? 9) - (kindOrder[b.kind] ?? 9);
    return a.chapter.localeCompare(b.chapter, 'vi') || a.title.localeCompare(b.title, 'vi');
  });

  const fileContent = `/* ============================================================
   biologyDocsCatalog.js — DANH MỤC TÀI LIỆU SINH HỌC ELEC AI
   ------------------------------------------------------------
   Tự động sinh từ bộ học liệu gốc chuẩn GDPT 2018 (Lớp 10, 11, 12
   & Đề thi thử Tốt nghiệp THPT 2026). Nội dung chi tiết tải lười
   từ /docs/sinh-hoc/<slug>.json để giữ bundle JS siêu nhẹ.
   ============================================================ */

export const BIOLOGY_ELEC_DOCS = ${JSON.stringify(catalog, null, 2)};
`;
  fs.writeFileSync(OUT_CATALOG, fileContent, 'utf8');

  const byGrade = catalog.reduce((m, d) => { m[d.grade] = (m[d.grade] || 0) + 1; return m; }, {});
  const totalQ = catalog.reduce((s, d) => s + (d.questionCount || 0), 0);
  console.log(
    `[ingest-biology] DONE in ${((Date.now() - t0) / 1000).toFixed(1)}s! Unique docs=${catalog.length} (skipped=${skippedDupes}) | Total Qs=${totalQ} | Grades=${JSON.stringify(byGrade)} | Total JSON=${(totalJsonBytes / 1048576).toFixed(2)} MB`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
