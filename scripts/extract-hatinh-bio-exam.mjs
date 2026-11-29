/**
 * scripts/extract-hatinh-bio-exam.mjs
 * ------------------------------------------------------------------
 * Trích xuất chính xác 100% Đề thi thử TN THPT 2026 Lần 2 — Sở GD&ĐT Hà Tĩnh
 * (Mã đề 0501) kèm hình minh họa PNG vào public/img/exams/hatinh-sinh-2026/
 * và đáp án + lời giải chi tiết thành module src/data/haTinhBio2026Exam.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const DIR = path.resolve(process.cwd(), 'Tài liệu Sinh học Elec AI/Đề thi Tốt nghiệp/Hà Tĩnh thi thử tn 2026 Lần 2');
const EXAM_DOCX = path.join(DIR, 'Ma_de_0501.docx');
const ANS_DOCX = path.join(DIR, 'ĐÁP ÁN THI THỬ TN THPT 2026 - HÀ TĨNH - SINH HỌC- LẦN 2.docx');
const IMG_OUT = path.resolve(process.cwd(), 'public/img/exams/hatinh-sinh-2026');
const JS_OUT = path.resolve(process.cwd(), 'src/data/haTinhBio2026Exam.js');

function decodeXml(s) {
  return String(s || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

function paragraphTextAndRids(pXml) {
  const rids = [];
  for (const m of pXml.matchAll(/(?:r:embed|r:id)="(rId\d+)"/g)) {
    rids.push(m[1]);
  }
  let text = '';
  const tokenRe = /<w:r\b[^>]*>[\s\S]*?<\/w:r>|<m:oMath\b[^>]*>[\s\S]*?<\/m:oMath>/g;
  let m;
  while ((m = tokenRe.exec(pXml)) !== null) {
    const chunk = m[0];
    if (chunk.startsWith('<m:oMath')) {
      text += [...chunk.matchAll(/<m:t\b[^>]*>([\s\S]*?)<\/m:t>/g)].map((x) => decodeXml(x[1])).join('');
      continue;
    }
    const rPr = (chunk.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0];
    const isSup = /<w:vertAlign\s+w:val="superscript"/i.test(rPr);
    const isSub = /<w:vertAlign\s+w:val="subscript"/i.test(rPr);
    let runText = '';
    const innerRe = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>/g;
    let im;
    while ((im = innerRe.exec(chunk)) !== null) {
      if (im[0].startsWith('<w:tab')) runText += '\t';
      else if (im[0].startsWith('<w:br')) runText += '\n';
      else runText += decodeXml(im[1]);
    }
    if (isSup && /^[0-9+\-a-zA-Z]+$/.test(runText.trim())) {
      const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
      const mapped = runText.split('').map((c) => supMap[c] || c).join('');
      text += mapped === runText && /^[A-Za-z]+$/.test(runText.trim()) ? `^${runText}` : mapped;
    } else if (isSub && /^[0-9]+$/.test(runText.trim())) {
      const subMap = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
      text += runText.split('').map((c) => subMap[c] || c).join('');
    } else {
      text += runText;
    }
  }
  return { text: text.replace(/\u00a0/g, ' ').trim(), rids };
}

async function readDocxLines(docxPath, extractImages = false) {
  const zip = await JSZip.loadAsync(fs.readFileSync(docxPath));
  const xml = await zip.file('word/document.xml').async('string');
  const relsXml = zip.file('word/_rels/document.xml.rels')
    ? await zip.file('word/_rels/document.xml.rels').async('string')
    : '';
  const relMap = {};
  for (const m of relsXml.matchAll(/Id="(rId\d+)"[^>]*Target="([^"]+)"/g)) {
    relMap[m[1]] = m[2];
  }

  const savedImages = {};
  if (extractImages) {
    fs.mkdirSync(IMG_OUT, { recursive: true });
    for (const [rid, target] of Object.entries(relMap)) {
      if (!target.startsWith('media/')) continue;
      const ext = path.extname(target).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue;
      const entry = zip.file(`word/${target}`);
      if (!entry) continue;
      const imgBuf = await entry.async('nodebuffer');
      const fileName = path.basename(target);
      fs.writeFileSync(path.join(IMG_OUT, fileName), imgBuf);
      savedImages[rid] = `/img/exams/hatinh-sinh-2026/${fileName}`;
    }
  }

  // Lấy toàn bộ đoạn <w:p> và bảng <w:tbl> theo thứ tự xuất hiện
  const body = (xml.match(/<w:body>([\s\S]*?)<\/w:body>/) || ['', xml])[1];
  const items = [];
  let idx = 0;
  while (idx < body.length) {
    const nextP = body.indexOf('<w:p', idx);
    const nextTbl = body.indexOf('<w:tbl', idx);
    if (nextP === -1 && nextTbl === -1) break;
    const isTbl = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);
    if (isTbl) {
      let depth = 0, endPos = -1;
      const tagRe = /<(\/?)w:tbl\b[^>]*>/g;
      tagRe.lastIndex = nextTbl;
      let tm;
      while ((tm = tagRe.exec(body)) !== null) {
        depth += tm[1] === '/' ? -1 : 1;
        if (depth === 0) { endPos = tm.index + tm[0].length; break; }
      }
      if (endPos === -1) break;
      const tblXml = body.slice(nextTbl, endPos);
      const rows = [];
      const tblImgs = [];
      for (const tr of tblXml.matchAll(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g)) {
        const cells = [];
        for (const tc of tr[0].matchAll(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g)) {
          const ps = [];
          for (const p of tc[0].matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)) {
            const parsed = paragraphTextAndRids(p[0]);
            if (parsed.text) ps.push(parsed.text);
            for (const rid of parsed.rids) if (savedImages[rid]) tblImgs.push(savedImages[rid]);
          }
          cells.push(ps.join('\n'));
        }
        if (cells.some((c) => c.trim())) rows.push(cells);
      }
      items.push({ kind: 'table', rows, images: [...new Set(tblImgs)] });
      idx = endPos;
    } else {
      const ch = body[nextP + 4];
      if (ch !== '>' && ch !== ' ' && ch !== '/') { idx = nextP + 4; continue; }
      const endP = body.indexOf('</w:p>', nextP);
      const openEnd = body.indexOf('>', nextP);
      const selfEnd = body.indexOf('/>', nextP);
      if (selfEnd !== -1 && selfEnd < openEnd + 2 && (endP === -1 || selfEnd < endP)) { idx = selfEnd + 2; continue; }
      if (endP === -1) break;
      const parsed = paragraphTextAndRids(body.slice(nextP, endP + 6));
      const imgs = [...new Set(parsed.rids.map((r) => savedImages[r]).filter(Boolean))];
      if (parsed.text || imgs.length) items.push({ kind: 'p', text: parsed.text, images: imgs });
      idx = endP + 6;
    }
  }
  return { items, savedImages };
}

function splitInlineOptions(line) {
  // Tách A. ... B. ... C. ... D. ... trên cùng 1 dòng
  const matches = [...line.matchAll(/(?:^|[\t ]{2,}|(?<=\s))([A-D])\.\s*/g)];
  if (matches.length <= 1) return null;
  const out = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : line.length;
    out.push({ letter: matches[i][1], text: line.slice(start, end).trim() });
  }
  return out;
}

async function main() {
  const { items: examItems } = await readDocxLines(EXAM_DOCX, true);
  const { items: ansItems } = await readDocxLines(ANS_DOCX, false);

  // 1. Parse bảng đáp án mã 0501 (cột index 2: [Phần, Câu/mã đề, 0501, 0502...])
  const keyP1 = {};
  const keyP2 = {};
  const keyP3 = {};
  let ansPart = 0;
  for (const it of ansItems) {
    if (it.kind === 'table') {
      for (const row of it.rows) {
        const colPart = (row[0] || '').trim();
        const colQ = (row[1] || '').trim();
        const col0501 = (row[2] || '').trim();
        if (/PHẦN\s*III/i.test(colPart)) ansPart = 3;
        else if (/PHẦN\s*II/i.test(colPart)) ansPart = 2;
        else if (/PHẦN\s*I\b/i.test(colPart)) ansPart = 1;

        if (ansPart === 1 && /^\d+$/.test(colQ) && /^[A-D]$/i.test(col0501)) {
          keyP1[Number(colQ)] = col0501.toUpperCase();
        } else if (ansPart === 2 && /^(\d+)([a-d])$/i.test(colQ)) {
          const [, num, sub] = colQ.match(/^(\d+)([a-d])$/i);
          keyP2[Number(num)] = keyP2[Number(num)] || {};
          keyP2[Number(num)][sub.toLowerCase()] = /^Đ/i.test(col0501);
        } else if (ansPart === 3 && /^\d+$/.test(colQ) && col0501) {
          keyP3[Number(colQ)] = col0501;
        }
      }
    }
  }

  // Trích lời giải chi tiết cho mã đề 0501 trong bảng lời giải
  const explainP2 = {};
  const explainP3 = {};
  let expPart = 0;
  for (const it of ansItems) {
    if (it.kind === 'table') {
      for (const row of it.rows) {
        const colPart = (row[0] || '').trim();
        if (/PHẦN\s*III/i.test(colPart)) expPart = 3;
        else if (/PHẦN\s*II/i.test(colPart)) expPart = 2;
        const bodyCell = (row[1] || '').trim();
        if (/Mã đề\s*0501/i.test(bodyCell)) {
          const qm = bodyCell.match(/Câu\s*(\d+)/i);
          if (qm) {
            const qNum = Number(qm[1]);
            const cleanExp = bodyCell
              .replace(/^Mã đề\s*0501\s*/i, '')
              .replace(/Mã đề\s*050[2-8][\s\S]*$/i, '')
              .replace(/\n{3,}/g, '\n\n')
              .trim();
            if (expPart === 2) explainP2[qNum] = cleanExp;
            else if (expPart === 3) explainP3[qNum] = cleanExp;
          }
        }
      }
    }
  }

  // 2. Parse 28 câu hỏi của Mã đề 0501
  let part = 0;
  let curQ = null;
  const parsed = [];
  const flushQ = () => {
    if (curQ) parsed.push(curQ);
    curQ = null;
  };

  for (const it of examItems) {
    if (it.kind === 'table') {
      if (!curQ) continue;
      if (part === 1) {
        // Kiểm tra bảng chia cột đáp án A./B./C./D.
        const flatCells = it.rows.flat().map((c) => c.trim()).filter(Boolean);
        const optCells = flatCells.filter((c) => /^[A-D]\.\s*/.test(c));
        if (optCells.length >= 2) {
          for (const c of flatCells) {
            const om = c.match(/^([A-D])\.\s*([\s\S]+)$/);
            if (om) curQ.options[om[1]] = om[2].trim();
          }
          if (it.images?.length && !curQ.image) curQ.image = it.images[0];
          continue;
        }
      }
      const tblLines = it.rows.map((r) => r.map((c) => c.replace(/\n+/g, ' ')).join(' | ')).join('\n');
      if (tblLines.trim()) curQ.bodyLines.push(tblLines);
      if (it.images?.length && !curQ.image) curQ.image = it.images[0];
      continue;
    }

    const line = it.text || '';
    if (/^PHẦN\s+I\./i.test(line)) { flushQ(); part = 1; continue; }
    if (/^PHẦN\s+II\./i.test(line)) { flushQ(); part = 2; continue; }
    if (/^PHẦN\s+III\./i.test(line)) { flushQ(); part = 3; continue; }
    if (/^-+\s*HẾT\s*-+/i.test(line) || /^-\s*Thí sinh không được/i.test(line) || /^-\s*Giám thị không/i.test(line)) {
      flushQ();
      break;
    }
    if (part === 0) continue;

    const qMatch = line.match(/^Câu\s+(\d+)\s*[.:]\s*([\s\S]*)$/);
    if (qMatch) {
      flushQ();
      curQ = {
        part,
        num: Number(qMatch[1]),
        bodyLines: qMatch[2] ? [qMatch[2].trim()] : [],
        options: {},
        statements: {},
        image: it.images?.[0] || null,
      };
      continue;
    }

    if (!curQ) continue;
    if (it.images?.length && !curQ.image) curQ.image = it.images[0];

    if (part === 1) {
      const inlineOpts = splitInlineOptions(line);
      if (inlineOpts) {
        for (const o of inlineOpts) curQ.options[o.letter] = o.text;
        continue;
      }
      const singleOpt = line.match(/^([A-D])\.\s*([\s\S]+)$/);
      if (singleOpt) {
        curQ.options[singleOpt[1]] = singleOpt[2].trim();
        continue;
      }
      if (line) curQ.bodyLines.push(line);
    } else if (part === 2) {
      const stmtMatch = line.match(/^([a-d])\)\s*([\s\S]+)$/i);
      if (stmtMatch) {
        curQ.statements[stmtMatch[1].toLowerCase()] = stmtMatch[2].trim();
        continue;
      }
      if (line) curQ.bodyLines.push(line);
    } else if (part === 3) {
      if (line) curQ.bodyLines.push(line);
    }
  }
  flushQ();

  // 3. Chuẩn hóa sang mảng câu hỏi VirtualExamRoom chuẩn 3 phần
  const questions = parsed.map((q) => {
    const prompt = q.bodyLines.join('\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (q.part === 1) {
      const opts = ['A', 'B', 'C', 'D'].map((L) => q.options[L] || '');
      const letter = keyP1[q.num] || 'A';
      const correctIdx = Math.max(0, ['A', 'B', 'C', 'D'].indexOf(letter));
      return {
        id: `hatinh26-p1-q${String(q.num).padStart(2, '0')}`,
        part: 1,
        type: 'choice',
        question: prompt,
        options: opts,
        correct: correctIdx,
        ...(q.image ? { image: q.image, imageAlt: `Hình minh họa Câu ${q.num} Phần I — Đề Hà Tĩnh 2026` } : {}),
        explanation: `Đáp án chính thức Sở GD&ĐT Hà Tĩnh (Mã đề 0501): ${letter}. ${opts[correctIdx]}`,
        difficulty: q.num <= 10 ? 'easy' : 'medium',
        points: 0.25,
      };
    }
    if (q.part === 2) {
      const ansMap = keyP2[q.num] || {};
      const stmts = ['a', 'b', 'c', 'd'].map((k) => ({
        id: k,
        text: q.statements[k] || '',
        answer: Boolean(ansMap[k]),
      }));
      const keyStr = ['a', 'b', 'c', 'd'].map((k) => `${k}) ${ansMap[k] ? 'Đúng' : 'Sai'}`).join(' · ');
      return {
        id: `hatinh26-p2-q${String(q.num).padStart(2, '0')}`,
        part: 2,
        type: 'true_false',
        question: prompt,
        statements: stmts,
        ...(q.image ? { image: q.image, imageAlt: `Hình minh họa Câu ${q.num} Phần II — Đề Hà Tĩnh 2026` } : {}),
        explanation: explainP2[q.num] || `Đáp án chính thức Sở GD&ĐT Hà Tĩnh (Mã đề 0501): ${keyStr}`,
        difficulty: 'hard',
        points: 1,
      };
    }
    const ansRaw = String(keyP3[q.num] || '').trim();
    const accepted = [ansRaw];
    if (ansRaw.includes(',')) accepted.push(ansRaw.replace(',', '.'));
    else if (ansRaw.includes('.')) accepted.push(ansRaw.replace('.', ','));
    return {
      id: `hatinh26-p3-q${String(q.num).padStart(2, '0')}`,
      part: 3,
      type: 'short_answer',
      question: prompt,
      answer: ansRaw,
      accepted,
      ...(q.image ? { image: q.image, imageAlt: `Hình minh họa Câu ${q.num} Phần III — Đề Hà Tĩnh 2026` } : {}),
      explanation: explainP3[q.num] || `Đáp án chính thức Sở GD&ĐT Hà Tĩnh (Mã đề 0501): ${ansRaw}`,
      difficulty: 'hard',
      points: 0.25,
    };
  });

  const outJs = `/* ============================================================
   haTinhBio2026Exam.js — ĐỀ THI THỬ TỐT NGHIỆP THPT 2026 LẦN 2
   SỞ GD&ĐT HÀ TĨNH — MÔN SINH HỌC (MÃ ĐỀ 0501 — 28 CÂU 3 PHẦN)
   Trích xuất nguyên bản từ bộ Tài liệu Sinh học ELEC AI kèm hình
   minh họa PNG và đáp án + lời giải chi tiết chính thức.
   ============================================================ */

export const BIOLOGY_EXAM_2026_HATINH_LAN2 = ${JSON.stringify(questions, null, 2)};
`;
  fs.writeFileSync(JS_OUT, outJs, 'utf8');

  const counts = {
    p1: questions.filter((q) => q.part === 1).length,
    p2: questions.filter((q) => q.part === 2).length,
    p3: questions.filter((q) => q.part === 3).length,
    withImg: questions.filter((q) => q.image).length,
    withExplain: questions.filter((q) => q.explanation && q.explanation.length > 60).length,
  };
  console.log('[extract-hatinh-bio-exam] DONE:', counts, 'total=' + questions.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
