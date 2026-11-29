/* ============================================================
   examExport.js — Xuất đề thi ra Word (.docx), PDF, Excel QM 2025, ZIP
   ------------------------------------------------------------
   Hỗ trợ:
     • buildExamDocBlob()            — Tạo file .docx chuẩn in ấn A4 GDPT 2025:
         - Font Times New Roman 12pt toàn tài liệu, lề A4 đóng ghim (trái 2cm)
         - Header 2 bảng chuẩn THPT + ô Mã đề nổi bật + tổng số trang tự động
         - Footer đường kẻ mảnh: Mã đề (trái) + Trang X/Y tự động (phải)
         - Tự động chia cột phương án A/B/C/D (4 cột / 2 cột / 1 cột) bằng Tab Stops
         - Hỗ trợ bảng Markdown trong câu hỏi, công thức hóa/toán, ảnh giữ tỉ lệ gốc
         - Chống mồ côi câu hỏi cuối trang (keepNext)
     • buildAnswerKeyBundleDocBlob() — Tạo file Word Đáp án tổng hợp & Lời giải chi tiết
     • buildQm2025AnswerWorkbookBlob() — Tạo file Excel đáp án chuẩn app chấm phiếu QM 2025
     • exportToWord()                — Tải file .docx đơn lẻ
     • exportQm2025AnswerExcel()     — Tải file Excel đáp án chuẩn QM 2025
     • exportToPDF()                 — Tạo file PDF (qua html2canvas + jsPDF)
     • exportBundleZip()             — Đóng gói trọn bộ trộn đề chuẩn ELEC AI (.zip)
   ============================================================ */
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Footer,
  PageNumber,
  TabStopType,
  VerticalAlign,
  LineRuleType,
  ShadingType,
  TableLayoutType,
  Tab,
} from 'docx';
import fileSaver from 'file-saver';
const saveAs = fileSaver?.saveAs || fileSaver;
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { formatMathAndChemSymbols } from './chemFormulaFormatter.js';
import { subjectUsesMath, getSubjectExamProfile } from './subjects.js';
import { buildOmrPrintDocumentHtml } from './omrSheetGenerator.js';

const FONT_FAMILY = 'Times New Roman';
const A4_WIDTH_TWIPS = 11906;   // 210 mm
const A4_HEIGHT_TWIPS = 16838;  // 297 mm
const PAGE_MARGIN_TOP = 720;    // ~1.27 cm
const PAGE_MARGIN_BOTTOM = 720; // ~1.27 cm
const PAGE_MARGIN_LEFT = 1134;  // 2.0 cm (chuẩn đóng ghim)
const PAGE_MARGIN_RIGHT = 680;  // ~1.2 cm
const CONTENT_WIDTH_TWIPS = A4_WIDTH_TWIPS - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT; // 10092 twips

const TAB_COL_1 = 283; // ~0.5 cm
const TAB_4_COLS = [
  { type: TabStopType.LEFT, position: 283 },
  { type: TabStopType.LEFT, position: 2735 },
  { type: TabStopType.LEFT, position: 5187 },
  { type: TabStopType.LEFT, position: 7639 },
];
const TAB_2_COLS = [
  { type: TabStopType.LEFT, position: 283 },
  { type: TabStopType.LEFT, position: 5187 },
];

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

const THIN_TABLE_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '475569' },
};

const CELL_MARGIN_TIGHT = { top: 40, bottom: 40, left: 80, right: 80 };
const CELL_MARGIN_NONE = { top: 0, bottom: 0, left: 40, right: 40 };

const fmt = (s) => formatMathAndChemSymbols(String(s ?? ''));
const isNonScienceSubject = (subj) => Boolean(String(subj || '').trim()) && !subjectUsesMath(subj);

function makeRun(text, opts = {}) {
  return new TextRun({
    text: String(text ?? ''),
    font: FONT_FAMILY,
    size: 24,
    color: '000000',
    ...opts,
  });
}

function makeTabRun(opts = {}) {
  return new TextRun({
    children: [new Tab()],
    font: FONT_FAMILY,
    size: 24,
    color: '000000',
    ...opts,
  });
}

/**
 * Chuyển chuỗi có xuống dòng và đánh dấu **in đậm** inline thành mảng TextRun chuẩn Times New Roman.
 */
function textRunsWithBreaks(str, extraOpts = {}) {
  const lines = String(str ?? '').split(/\r?\n/);
  const runs = [];
  lines.forEach((line, lineIdx) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g).filter((seg) => seg !== '');
    if (segments.length === 0) {
      if (lineIdx > 0) {
        runs.push(makeRun('', { ...extraOpts, break: 1 }));
      }
      return;
    }
    segments.forEach((seg, segIdx) => {
      const isBoldToken = seg.startsWith('**') && seg.endsWith('**') && seg.length > 4;
      const content = isBoldToken ? seg.slice(2, -2) : seg;
      runs.push(
        makeRun(content, {
          ...extraOpts,
          ...(isBoldToken ? { bold: true } : {}),
          ...(lineIdx > 0 && segIdx === 0 ? { break: 1 } : {}),
        }),
      );
    });
  });
  if (runs.length === 0) {
    runs.push(makeRun('', extraOpts));
  }
  return runs;
}

/**
 * Tách nội dung câu hỏi thành các khối văn bản & bảng Markdown (nếu có).
 * Hỗ trợ cả bảng chuẩn có dòng phân cách |---|---| lẫn bảng dạng 2+ dòng |...|...|.
 */
export function splitTextAndMarkdownTables(rawText) {
  const text = String(rawText ?? '');
  if (!text.includes('|')) {
    return [{ type: 'text', text }];
  }

  const lines = text.split(/\r?\n/);
  const isPipeRow = (line) => {
    const t = line.trim();
    if (!t || !t.includes('|')) return false;
    const pipeCount = (t.match(/\|/g) || []).length;
    return (t.startsWith('|') && t.endsWith('|') && pipeCount >= 2) || pipeCount >= 2;
  };
  const isDividerRow = (line) => /^[\s|:=-]+$/.test(line.trim()) && line.includes('-');
  const parseCells = (line) => {
    let t = line.trim();
    if (t.startsWith('|')) t = t.slice(1);
    if (t.endsWith('|')) t = t.slice(0, -1);
    return t.split('|').map((c) => c.trim());
  };

  const blocks = [];
  let textBuf = [];
  let i = 0;

  const flushText = () => {
    if (textBuf.length > 0) {
      const joined = textBuf.join('\n').trim();
      if (joined) blocks.push({ type: 'text', text: joined });
      textBuf = [];
    }
  };

  while (i < lines.length) {
    if (isPipeRow(lines[i])) {
      let j = i;
      const rawTableLines = [];
      while (j < lines.length && isPipeRow(lines[j])) {
        rawTableLines.push(lines[j]);
        j += 1;
      }
      const dataRows = rawTableLines.filter((l) => !isDividerRow(l)).map(parseCells);
      const maxCols = dataRows.reduce((m, r) => Math.max(m, r.length), 0);
      if (dataRows.length >= 2 && maxCols >= 2) {
        flushText();
        const normalizedRows = dataRows.map((r) => {
          const copy = [...r];
          while (copy.length < maxCols) copy.push('');
          return copy;
        });
        blocks.push({ type: 'table', rows: normalizedRows });
        i = j;
        continue;
      }
    }
    textBuf.push(lines[i]);
    i += 1;
  }

  flushText();
  return blocks.length > 0 ? blocks : [{ type: 'text', text }];
}

/**
 * Quyết định số cột hiển thị phương án A, B, C, D tối ưu theo độ dài nội dung:
 *   • 4 cột (1 dòng): ngắn (≤ 16 ký tự ước lượng)
 *   • 2 cột (2 dòng): trung bình (≤ 38 ký tự ước lượng)
 *   • 1 cột (4 dòng): dài (> 38 ký tự), có xuống dòng, có ảnh phương án, hoặc khác 4 đáp án
 */
export function chooseOptionLayout(options = [], optionImages = null) {
  if (!Array.isArray(options) || options.length !== 4) return 1;

  const hasAnyOptImg = (() => {
    if (!optionImages) return false;
    if (Array.isArray(optionImages)) return optionImages.some(Boolean);
    if (typeof optionImages === 'object') return Object.values(optionImages).some(Boolean);
    return false;
  })();
  if (hasAnyOptImg) return 1;

  let maxWeight = 0;
  for (const rawOpt of options) {
    const clean = String(rawOpt ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
    if (clean.includes('\n') || clean.includes('|')) return 1;
    // Tính chiều rộng tương đối (chữ hoa & ký tự rộng nhỉnh hơn chữ thường một chút)
    let weight = 0;
    for (const ch of clean) {
      if (/[A-ZĐÂĂÊÔƠƯMW@]/.test(ch)) weight += 1.18;
      else if (/[il1.,;:'"!| ]/.test(ch)) weight += 0.55;
      else weight += 1.0;
    }
    if (weight > maxWeight) maxWeight = weight;
  }

  if (maxWeight <= 16) return 4;
  if (maxWeight <= 38) return 2;
  return 1;
}

/* ============================================================
   HELPER: Tạo filename an toàn, chuyển DataURL & giữ tỉ lệ ảnh
   ============================================================ */
function safeFilename(name) {
  return String(name || 'de-thi')
    .replace(/[^\w\s\u00C0-\u024F\u1EA0-\u1EF9-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

function readImageDimensions(bytes, type) {
  try {
    if (!bytes || bytes.length < 24) return null;
    // PNG: signature 89 50 4E 47, IHDR width@16..19, height@20..23
    if (
      type === 'png' &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      const w = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
      const h = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
      if (w > 0 && h > 0 && w < 20000 && h < 20000) return { width: w, height: h };
    }
    // JPEG: scan SOF0/SOF1/SOF2 markers
    if (type === 'jpg' && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = bytes[offset + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const h = (bytes[offset + 5] << 8) | bytes[offset + 6];
          const w = (bytes[offset + 7] << 8) | bytes[offset + 8];
          if (w > 0 && h > 0 && w < 20000 && h < 20000) return { width: w, height: h };
          break;
        }
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
        } else {
          const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
          if (segLen < 2) break;
          offset += 2 + segLen;
        }
      }
    }
    // GIF: width@6..7, height@8..9 (little-endian)
    if (type === 'gif' && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
      const w = bytes[6] | (bytes[7] << 8);
      const h = bytes[8] | (bytes[9] << 8);
      if (w > 0 && h > 0) return { width: w, height: h };
    }
  } catch {
    // ignore malformed headers
  }
  return null;
}

function fitImageBox(natural, maxWidth = 340, maxHeight = 200) {
  if (!natural || !natural.width || !natural.height) {
    return { width: Math.min(300, maxWidth), height: Math.min(180, maxHeight) };
  }
  const ratio = Math.min(maxWidth / natural.width, maxHeight / natural.height, 1);
  return {
    width: Math.max(40, Math.round(natural.width * ratio)),
    height: Math.max(30, Math.round(natural.height * ratio)),
  };
}

function dataUrlToImagePayload(dataUrl) {
  try {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
    const [meta, base64] = dataUrl.split(',');
    if (!base64) return null;
    const lowerMeta = meta.toLowerCase();
    // docx@9 ImageRun bắt buộc truyền `type` ('png' | 'jpg' | 'gif' | 'bmp')
    if (lowerMeta.includes('svg') || lowerMeta.includes('webp')) return null;
    let type = 'png';
    if (lowerMeta.includes('jpeg') || lowerMeta.includes('jpg')) type = 'jpg';
    else if (lowerMeta.includes('gif')) type = 'gif';
    else if (lowerMeta.includes('bmp')) type = 'bmp';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const natural = readImageDimensions(bytes, type);
    return { data: bytes, type, natural };
  } catch {
    return null;
  }
}

function buildDocDefaults() {
  return {
    default: {
      document: {
        run: {
          font: FONT_FAMILY,
          size: 24,
          color: '000000',
        },
        paragraph: {
          spacing: {
            before: 0,
            after: 40,
            line: 264,
            lineRule: LineRuleType.AUTO,
          },
        },
      },
    },
  };
}

function buildA4PageProperties(marginOverrides = {}) {
  return {
    page: {
      size: {
        width: A4_WIDTH_TWIPS,
        height: A4_HEIGHT_TWIPS,
      },
      margin: {
        top: PAGE_MARGIN_TOP,
        right: PAGE_MARGIN_RIGHT,
        bottom: PAGE_MARGIN_BOTTOM,
        left: PAGE_MARGIN_LEFT,
        header: 360,
        footer: 420,
        gutter: 0,
        ...marginOverrides,
      },
    },
  };
}

function buildExamFooter(leftLabel) {
  return new Footer({
    children: [
      new Paragraph({
        border: {
          top: { style: BorderStyle.SINGLE, size: 6, space: 3, color: '334155' },
        },
        tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_WIDTH_TWIPS }],
        spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
        children: [
          makeRun(leftLabel, { size: 22, italics: true }),
          new TextRun({
            children: [new Tab(), 'Trang ', PageNumber.CURRENT, '/', PageNumber.TOTAL_PAGES],
            font: FONT_FAMILY,
            size: 22,
            color: '000000',
          }),
        ],
      }),
    ],
  });
}

function buildMarkdownWordTable(rows, fmtLocal) {
  const colCount = rows[0]?.length || 1;
  const tableWidth = Math.min(CONTENT_WIDTH_TWIPS - 567, Math.max(4800, colCount * 1450));
  const colW = Math.floor(tableWidth / colCount);

  return new Table({
    alignment: AlignmentType.CENTER,
    width: { size: tableWidth, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: rows.map((row, rIdx) =>
      new TableRow({
        tableHeader: rIdx === 0,
        children: row.map((cellText) =>
          new TableCell({
            width: { size: colW, type: WidthType.DXA },
            borders: THIN_TABLE_BORDER,
            margins: CELL_MARGIN_TIGHT,
            verticalAlign: VerticalAlign.CENTER,
            ...(rIdx === 0
              ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' } }
              : {}),
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 20, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                children: textRunsWithBreaks(fmtLocal(cellText), {
                  size: 22,
                  bold: rIdx === 0,
                }),
              }),
            ],
          }),
        ),
      }),
    ),
  });
}

function classifyParts(questions = []) {
  const list = Array.isArray(questions) ? questions : [];
  const part1 = [];
  const part2 = [];
  const part3 = [];
  const part4 = [];

  list.forEach((q) => {
    const type =
      q?.type ||
      (Array.isArray(q?.statements) && q.statements.length > 0
        ? 'true_false'
        : !Array.isArray(q?.options) && q?.answer !== undefined && q?.answer !== ''
          ? 'short_answer'
          : 'single_choice');
    if (type === 'true_false') part2.push(q);
    else if (type === 'short_answer') part3.push(q);
    else if (type === 'essay') part4.push(q);
    else part1.push(q);
  });

  return { part1, part2, part3, part4 };
}

function appendAnswerTablesForCode(children, { code, part1, part2, part3, showCodeHeading = false }) {
  if (showCodeHeading) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 140, after: 60 },
        children: [makeRun(`MÃ ĐỀ ${code}`, { bold: true, size: 24, color: '1E3A8A' })],
      }),
    );
  }

  if (part1.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 60, after: 40 },
        children: [makeRun('1. Phần I — Trắc nghiệm nhiều phương án lựa chọn:', { bold: true, size: 22 })],
      }),
    );
    const p1Rows = [];
    for (let i = 0; i < part1.length; i += 10) {
      const slice = part1.slice(i, i + 10);
      p1Rows.push(
        new TableRow({
          children: [
            new TableCell({
              borders: THIN_TABLE_BORDER,
              margins: CELL_MARGIN_TIGHT,
              shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun('Câu', { bold: true, size: 20 })] })],
            }),
            ...slice.map((_, sIdx) =>
              new TableCell({
                borders: THIN_TABLE_BORDER,
                margins: CELL_MARGIN_TIGHT,
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(String(i + sIdx + 1), { bold: true, size: 20 })] })],
              }),
            ),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              borders: THIN_TABLE_BORDER,
              margins: CELL_MARGIN_TIGHT,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun('Đ/A', { bold: true, size: 20, color: '047857' })] })],
            }),
            ...slice.map((q) => {
              const ansText =
                Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 26
                  ? String.fromCharCode(65 + q.correct)
                  : '—';
              return new TableCell({
                borders: THIN_TABLE_BORDER,
                margins: CELL_MARGIN_TIGHT,
                children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(ansText, { bold: true, size: 20, color: '047857' })] })],
              });
            }),
          ],
        }),
      );
    }
    children.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: p1Rows }),
      new Paragraph({ spacing: { before: 0, after: 60 }, children: [] }),
    );
  }

  if (part2.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 60, after: 40 },
        children: [makeRun('2. Phần II — Trắc nghiệm đúng sai:', { bold: true, size: 22 })],
      }),
    );
    const p2Rows = [
      new TableRow({
        tableHeader: true,
        children: ['Câu', 'Ý a)', 'Ý b)', 'Ý c)', 'Ý d)'].map((label) =>
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            borders: THIN_TABLE_BORDER,
            margins: CELL_MARGIN_TIGHT,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(label, { bold: true, size: 20 })] })],
          }),
        ),
      }),
    ];
    part2.forEach((q, i) => {
      const sts = q.statements || [];
      p2Rows.push(
        new TableRow({
          children: [
            new TableCell({
              borders: THIN_TABLE_BORDER,
              margins: CELL_MARGIN_TIGHT,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(`Câu ${i + 1}`, { bold: true, size: 20 })] })],
            }),
            ...[0, 1, 2, 3].map((sIdx) => {
              const ans = sts[sIdx]?.answer;
              return new TableCell({
                borders: THIN_TABLE_BORDER,
                margins: CELL_MARGIN_TIGHT,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 10, after: 10 },
                    children: [
                      makeRun(ans === true ? 'Đ' : ans === false ? 'S' : '—', {
                        bold: true,
                        size: 20,
                        color: ans === true ? '047857' : ans === false ? 'DC2626' : '64748B',
                      }),
                    ],
                  }),
                ],
              });
            }),
          ],
        }),
      );
    });
    children.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: p2Rows }),
      new Paragraph({ spacing: { before: 0, after: 60 }, children: [] }),
    );
  }

  if (part3.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 60, after: 40 },
        children: [makeRun('3. Phần III — Trắc nghiệm trả lời ngắn:', { bold: true, size: 22 })],
      }),
    );
    const p3Rows = [
      new TableRow({
        children: [
          new TableCell({
            borders: THIN_TABLE_BORDER,
            margins: CELL_MARGIN_TIGHT,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
            children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun('Câu', { bold: true, size: 20 })] })],
          }),
          ...part3.map((_, i) =>
            new TableCell({
              borders: THIN_TABLE_BORDER,
              margins: CELL_MARGIN_TIGHT,
              shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(String(i + 1), { bold: true, size: 20 })] })],
            }),
          ),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            borders: THIN_TABLE_BORDER,
            margins: CELL_MARGIN_TIGHT,
            children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun('Đáp số', { bold: true, size: 20, color: '047857' })] })],
          }),
          ...part3.map((q) =>
            new TableCell({
              borders: THIN_TABLE_BORDER,
              margins: CELL_MARGIN_TIGHT,
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 10, after: 10 }, children: [makeRun(formatShortAnswerVn(q.answer) || '—', { bold: true, size: 20, color: '047857' })] })],
            }),
          ),
        ],
      }),
    ];
    children.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: p3Rows }),
      new Paragraph({ spacing: { before: 0, after: 60 }, children: [] }),
    );
  }
}

function appendDetailedSolutions(children, { part1, part2, part3, part4, fmtLocal }) {
  const orderedSolutionGroups = [
    { label: 'PHẦN I — Trắc nghiệm 4 lựa chọn', items: part1 },
    { label: 'PHẦN II — Trắc nghiệm Đúng/Sai', items: part2 },
    { label: 'PHẦN III — Trả lời ngắn', items: part3 },
    { label: 'PHẦN IV — Tự luận', items: part4 },
  ].filter((g) => g.items.length > 0);

  orderedSolutionGroups.forEach((group) => {
    if (orderedSolutionGroups.length > 1) {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 120, after: 40 },
          children: [makeRun(group.label, { bold: true, size: 22, color: '1E3A8A' })],
        }),
      );
    }
    group.items.forEach((q, idx) => {
      const typeLabel =
        q.type === 'true_false'
          ? 'Đúng/Sai'
          : q.type === 'short_answer'
            ? 'Trả lời ngắn'
            : q.type === 'essay'
              ? 'Tự luận'
              : 'Trắc nghiệm 4 lựa chọn';
      const levelLabel = q.level || 'Thông hiểu';
      const previewStem = String(q.q || (q.passage ? '(Điền vào chỗ trống theo đoạn văn)' : '')).replace(/\s+/g, ' ').trim();
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 60, after: 20 },
          children: [
            makeRun(`Câu ${idx + 1} (${typeLabel} — ${levelLabel}${q.points ? ` — ${q.points}đ` : ''}): `, { bold: true, size: 22, color: '0F172A' }),
            makeRun(fmtLocal(previewStem.slice(0, 150) + (previewStem.length > 150 ? '...' : '')), { italics: true, size: 20, color: '475569' }),
          ],
        }),
      );

      if (q.type === 'single_choice' || !q.type) {
        const hasValidCorrect = Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 26;
        const correctLetter = hasValidCorrect ? String.fromCharCode(65 + q.correct) : 'Chưa gán';
        const correctOptText = hasValidCorrect && q.options?.[q.correct] ? `. ${fmtLocal(q.options[q.correct])}` : '';
        children.push(
          new Paragraph({
            indent: { left: 283 },
            spacing: { before: 10, after: 20 },
            children: [
              makeRun('• Đáp án đúng: ', { bold: true, size: 22, color: '047857' }),
              makeRun(`${correctLetter}${correctOptText}`, { bold: true, size: 22, color: '047857' }),
            ],
          }),
        );
      } else if (q.type === 'true_false') {
        const tfText = (q.statements || [])
          .map((st, si) => `${'abcd'[si]}) ${st.answer ? 'Đúng' : 'Sai'}`)
          .join('   |   ');
        children.push(
          new Paragraph({
            indent: { left: 283 },
            spacing: { before: 10, after: 20 },
            children: [
              makeRun('• Đáp án: ', { bold: true, size: 22, color: '047857' }),
              makeRun(tfText, { bold: true, size: 22, color: '047857' }),
            ],
          }),
        );
      } else if (q.type === 'short_answer') {
        children.push(
          new Paragraph({
            indent: { left: 283 },
            spacing: { before: 10, after: 20 },
            children: [
              makeRun('• Đáp số: ', { bold: true, size: 22, color: '047857' }),
              makeRun(fmtLocal(formatShortAnswerVn(q.answer) || '—'), { bold: true, size: 22, color: '047857' }),
            ],
          }),
        );
      } else if (q.type === 'essay' && q.answer) {
        children.push(
          new Paragraph({
            indent: { left: 283 },
            spacing: { before: 10, after: 20 },
            children: [
              makeRun('• Gợi ý trả lời: ', { bold: true, size: 22, color: '047857' }),
              ...textRunsWithBreaks(fmtLocal(q.answer), { size: 22, color: '047857' }),
            ],
          }),
        );
      }

      if (q.explain) {
        children.push(
          new Paragraph({
            indent: { left: 283 },
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 10, after: 20 },
            children: [
              makeRun('• Lời giải chi tiết: ', { bold: true, size: 22 }),
              ...textRunsWithBreaks(fmtLocal(q.explain), { size: 22 }),
            ],
          }),
        );
      }

      if (q.work) {
        children.push(
          new Paragraph({
            indent: { left: 283 },
            spacing: { before: 10, after: 30 },
            children: [
              makeRun('• Bản giải / Các bước tính toán: ', { bold: true, size: 20, color: '0369A1' }),
              ...textRunsWithBreaks(fmtLocal(q.work), { size: 20, color: '334155' }),
            ],
          }),
        );
      }
    });
  });
}

/* ============================================================
   HELPER: Dựng nội dung Word (.docx) chuẩn in ấn A4 GDPT 2025
   ============================================================ */
export async function buildExamDocBlob({
  examTitle = 'ĐỀ KIỂM TRA ĐÁNH GIÁ ĐỊNH KỲ',
  subject = 'Hóa học',
  grade = '12',
  duration = 45,
  code = '101',
  questions = [],
  includeAnswers = true,
  headerInfo = null,
  showShortAnswerBlank = false,
}) {
  const deptName = headerInfo?.deptName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO';
  const schoolName = headerInfo?.schoolName || 'TRƯỜNG THPT';
  const examName = headerInfo?.examName || examTitle || 'ĐỀ KIỂM TRA ĐỊNH KỲ';
  const subj = headerInfo?.subject || subject || 'Hóa học';
  const finalGrade = headerInfo?.grade || grade || '';
  const schoolYear = headerInfo?.schoolYear || '2026 - 2027';
  const dur = headerInfo?.duration || duration || 45;

  const skipChemFmt = isNonScienceSubject(subj);
  const fmtLocal = (s) => (skipChemFmt ? String(s ?? '') : fmt(s));
  const isPureEssay =
    Array.isArray(questions) &&
    questions.length > 0 &&
    questions.every((q) => (q?.type || 'single_choice') === 'essay');

  const children = [];

  const appendPassageIfChanged = (prevQ, q) => {
    if (!q?.instruction && !q?.passage) return;
    const sameGroup = q.groupId && prevQ?.groupId ? q.groupId === prevQ.groupId : false;
    const sameText = prevQ && prevQ.passage === q.passage && prevQ.instruction === q.instruction;
    if (sameGroup || sameText) return;
    if (q.instruction) {
      children.push(
        new Paragraph({
          keepNext: true,
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 80, after: 30, line: 264, lineRule: LineRuleType.AUTO },
          children: textRunsWithBreaks(fmtLocal(q.instruction), { italics: true, bold: true }),
        }),
      );
    }
    if (q.passage) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { before: 20, after: 60, line: 264, lineRule: LineRuleType.AUTO },
          children: textRunsWithBreaks(fmtLocal(q.passage)),
        }),
      );
    }
  };

  const appendImageDataUrl = (url, maxWidth = 340, maxHeight = 190) => {
    const img = dataUrlToImagePayload(url);
    if (img) {
      const dims = fitImageBox(img.natural, maxWidth, maxHeight);
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 40, after: 40, line: 240, lineRule: LineRuleType.AUTO },
          children: [
            new ImageRun({
              data: img.data,
              type: img.type,
              transformation: dims,
            }),
          ],
        }),
      );
    }
  };

  const appendQuestionImage = (q) => {
    const urls = [];
    if (q.image) urls.push(q.image);
    if (Array.isArray(q.images)) {
      q.images.forEach((u) => {
        if (u && !urls.includes(u)) urls.push(u);
      });
    }
    urls.forEach((u) => appendImageDataUrl(u, 340, 190));
  };

  const appendQuestionStem = (label, rawText, { keepNext = true } = {}) => {
    const blocks = splitTextAndMarkdownTables(rawText);
    const firstBlock = blocks[0];

    if (firstBlock && firstBlock.type === 'text') {
      const formatted = fmtLocal(firstBlock.text);
      children.push(
        new Paragraph({
          keepNext,
          alignment: formatted.length > 75 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
          spacing: { before: 80, after: 30, line: 264, lineRule: LineRuleType.AUTO },
          children: [makeRun(label, { bold: true }), ...textRunsWithBreaks(formatted)],
        }),
      );
      for (let bIdx = 1; bIdx < blocks.length; bIdx += 1) {
        const blk = blocks[bIdx];
        if (blk.type === 'table') {
          children.push(buildMarkdownWordTable(blk.rows, fmtLocal));
        } else {
          const t = fmtLocal(blk.text);
          children.push(
            new Paragraph({
              keepNext: bIdx < blocks.length - 1 ? true : keepNext,
              alignment: t.length > 75 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
              spacing: { before: 40, after: 30, line: 264, lineRule: LineRuleType.AUTO },
              children: textRunsWithBreaks(t),
            }),
          );
        }
      }
    } else {
      children.push(
        new Paragraph({
          keepNext: true,
          spacing: { before: 80, after: 30, line: 264, lineRule: LineRuleType.AUTO },
          children: [makeRun(label, { bold: true })],
        }),
      );
      blocks.forEach((blk, bIdx) => {
        if (blk.type === 'table') {
          children.push(buildMarkdownWordTable(blk.rows, fmtLocal));
        } else {
          const t = fmtLocal(blk.text);
          children.push(
            new Paragraph({
              keepNext: bIdx < blocks.length - 1 ? true : keepNext,
              alignment: t.length > 75 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
              spacing: { before: 40, after: 30, line: 264, lineRule: LineRuleType.AUTO },
              children: textRunsWithBreaks(t),
            }),
          );
        }
      });
    }
  };

  // --- HEADER BẢNG 1: SỞ / TRƯỜNG & KỲ THI (2 CỘT CHUẨN THPT) ---
  const leftColW = Math.round(CONTENT_WIDTH_TWIPS * 0.44);
  const rightColW = CONTENT_WIDTH_TWIPS - leftColW;

  const subjectLine = finalGrade && !String(subj).includes(String(finalGrade))
    ? `MÔN: ${subj.toUpperCase()} — LỚP ${finalGrade}`
    : `MÔN: ${subj.toUpperCase()}`;

  children.push(
    new Table({
      width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: leftColW, type: WidthType.DXA },
              borders: NO_BORDER,
              margins: CELL_MARGIN_NONE,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(deptName.toUpperCase(), { size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(schoolName.toUpperCase(), { bold: true, size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun('--------------------', { size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [
                    new TextRun({
                      children: ['(Đề thi có ', PageNumber.TOTAL_PAGES, ' trang)'],
                      font: FONT_FAMILY,
                      italics: true,
                      size: 21,
                      color: '000000',
                    }),
                  ],
                }),
                ...(includeAnswers
                  ? [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                        children: [makeRun('(Đề thi có hướng dẫn giải chi tiết)', { italics: true, size: 20 })],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: rightColW, type: WidthType.DXA },
              borders: NO_BORDER,
              margins: CELL_MARGIN_NONE,
              verticalAlign: VerticalAlign.TOP,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(examName.toUpperCase(), { bold: true, size: 24 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(`NĂM HỌC ${schoolYear}`, { bold: true, size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(subjectLine, { bold: true, size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 10, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun(`Thời gian làm bài: ${dur} phút`, { italics: true, size: 22 })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20, line: 240, lineRule: LineRuleType.AUTO },
                  children: [makeRun('(không kể thời gian phát đề)', { italics: true, size: 21 })],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  );

  // --- HEADER BẢNG 2: HỌ TÊN | SỐ BÁO DANH | KHUNG MÃ ĐỀ (CHUẨN IN ẤN) ---
  const bottomRuleBorder = {
    top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    bottom: { style: BorderStyle.SINGLE, size: 10, color: '000000' },
  };
  const codeBoxBorder = {
    top: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
    left: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
    right: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
    bottom: { style: BorderStyle.SINGLE, size: 10, color: '000000' },
  };

  if (!isPureEssay) {
    const nameW = Math.round(CONTENT_WIDTH_TWIPS * 0.54);
    const sbdW = Math.round(CONTENT_WIDTH_TWIPS * 0.23);
    const codeW = CONTENT_WIDTH_TWIPS - nameW - sbdW;

    children.push(
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: nameW, type: WidthType.DXA },
                borders: bottomRuleBorder,
                margins: { top: 80, bottom: 70, left: 40, right: 60 },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
                    children: [
                      makeRun('Họ và tên: ', { bold: true, size: 22 }),
                      makeRun('......................................................................', { size: 22 }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: sbdW, type: WidthType.DXA },
                borders: bottomRuleBorder,
                margins: { top: 80, bottom: 70, left: 40, right: 60 },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
                    children: [
                      makeRun('Số báo danh: ', { bold: true, size: 22 }),
                      makeRun('..............', { size: 22 }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: codeW, type: WidthType.DXA },
                borders: codeBoxBorder,
                margins: { top: 60, bottom: 60, left: 60, right: 60 },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
                    children: [makeRun(`MÃ ĐỀ THI: ${code}`, { bold: true, size: 22 })],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  } else {
    const nameW = Math.round(CONTENT_WIDTH_TWIPS * 0.68);
    const sbdW = CONTENT_WIDTH_TWIPS - nameW;
    children.push(
      new Table({
        width: { size: CONTENT_WIDTH_TWIPS, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: nameW, type: WidthType.DXA },
                borders: bottomRuleBorder,
                margins: { top: 80, bottom: 70, left: 40, right: 60 },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
                    children: [
                      makeRun('Họ và tên thí sinh: ', { bold: true, size: 22 }),
                      makeRun('..................................................................................', { size: 22 }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: sbdW, type: WidthType.DXA },
                borders: bottomRuleBorder,
                margins: { top: 80, bottom: 70, left: 40, right: 40 },
                verticalAlign: VerticalAlign.CENTER,
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
                    children: [
                      makeRun('Số báo danh: ', { bold: true, size: 22 }),
                      makeRun('........................', { size: 22 }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  }

  const { part1, part2, part3, part4 } = classifyParts(questions);

  // --- PHẦN I: TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN ---
  if (part1.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 140, after: 60, line: 264, lineRule: LineRuleType.AUTO },
        children: [
          makeRun('PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. ', { bold: true }),
          makeRun(`Thí sinh trả lời từ câu 1 đến câu ${part1.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`),
        ],
      }),
    );

    part1.forEach((q, idx) => {
      appendPassageIfChanged(idx > 0 ? part1[idx - 1] : null, q);
      const stemText = q.q ? q.q : q.passage ? '(Điền vào chỗ trống tương ứng trong đoạn văn trên)' : '';
      appendQuestionStem(`Câu ${idx + 1}. `, stemText, { keepNext: true });
      appendQuestionImage(q);

      if (Array.isArray(q.options) && q.options.length > 0) {
        const formattedOpts = q.options.map((o) => fmtLocal(o || ''));
        const cols = chooseOptionLayout(formattedOpts, q.optionImages);

        if (cols === 4) {
          children.push(
            new Paragraph({
              tabStops: TAB_4_COLS,
              indent: { left: 0, firstLine: 0 },
              spacing: { before: 15, after: 55, line: 264, lineRule: LineRuleType.AUTO },
              children: [
                makeTabRun(),
                makeRun('A. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[0]),
                makeTabRun(),
                makeRun('B. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[1]),
                makeTabRun(),
                makeRun('C. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[2]),
                makeTabRun(),
                makeRun('D. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[3]),
              ],
            }),
          );
        } else if (cols === 2) {
          children.push(
            new Paragraph({
              keepNext: true,
              tabStops: TAB_2_COLS,
              indent: { left: 0, firstLine: 0 },
              spacing: { before: 15, after: 20, line: 264, lineRule: LineRuleType.AUTO },
              children: [
                makeTabRun(),
                makeRun('A. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[0]),
                makeTabRun(),
                makeRun('B. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[1]),
              ],
            }),
            new Paragraph({
              tabStops: TAB_2_COLS,
              indent: { left: 0, firstLine: 0 },
              spacing: { before: 10, after: 55, line: 264, lineRule: LineRuleType.AUTO },
              children: [
                makeTabRun(),
                makeRun('C. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[2]),
                makeTabRun(),
                makeRun('D. ', { bold: true }),
                ...textRunsWithBreaks(formattedOpts[3]),
              ],
            }),
          );
        } else {
          formattedOpts.forEach((optText, oIdx) => {
            const letter = String.fromCharCode(65 + oIdx);
            const isLast = oIdx === formattedOpts.length - 1;
            children.push(
              new Paragraph({
                keepNext: !isLast,
                alignment: optText.length > 75 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
                indent: { left: 567, hanging: 284 },
                spacing: {
                  before: 10,
                  after: isLast ? 55 : 20,
                  line: 264,
                  lineRule: LineRuleType.AUTO,
                },
                children: [makeRun(`${letter}. `, { bold: true }), ...textRunsWithBreaks(optText)],
              }),
            );
            const optImg = Array.isArray(q.optionImages)
              ? q.optionImages[oIdx]
              : q.optionImages && typeof q.optionImages === 'object'
                ? q.optionImages[oIdx] ?? q.optionImages[String(oIdx)]
                : null;
            if (optImg) appendImageDataUrl(optImg, 220, 140);
          });
        }
      }
    });
  }

  // --- PHẦN II: TRẮC NGHIỆM ĐÚNG SAI ---
  if (part2.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 140, after: 60, line: 264, lineRule: LineRuleType.AUTO },
        children: [
          makeRun('PHẦN II. Câu trắc nghiệm đúng sai. ', { bold: true }),
          makeRun(`Thí sinh trả lời từ câu 1 đến câu ${part2.length}. Trong mỗi ý `),
          makeRun('a)', { bold: true }),
          makeRun(', '),
          makeRun('b)', { bold: true }),
          makeRun(', '),
          makeRun('c)', { bold: true }),
          makeRun(', '),
          makeRun('d)', { bold: true }),
          makeRun(' ở mỗi câu, thí sinh chọn đúng hoặc sai.'),
        ],
      }),
    );

    part2.forEach((q, idx) => {
      appendPassageIfChanged(idx > 0 ? part2[idx - 1] : null, q);
      appendQuestionStem(`Câu ${idx + 1}. `, q.q || '', { keepNext: true });
      appendQuestionImage(q);
      if (Array.isArray(q.statements)) {
        q.statements.forEach((st, sIdx) => {
          const letter = 'abcd'[sIdx] || String(sIdx + 1);
          const isLast = sIdx === q.statements.length - 1;
          const stText = fmtLocal(st?.text || '');
          children.push(
            new Paragraph({
              keepNext: !isLast,
              alignment: stText.length > 70 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
              indent: { left: 567, hanging: 284 },
              spacing: {
                before: 15,
                after: isLast ? 60 : 22,
                line: 264,
                lineRule: LineRuleType.AUTO,
              },
              children: [makeRun(`${letter}) `, { bold: true }), ...textRunsWithBreaks(stText)],
            }),
          );
        });
      }
    });
  }

  // --- PHẦN III: TRẮC NGHIỆM TRẢ LỜI NGẮN ---
  if (part3.length > 0) {
    children.push(
      new Paragraph({
        keepNext: true,
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 140, after: 60, line: 264, lineRule: LineRuleType.AUTO },
        children: [
          makeRun('PHẦN III. Câu trắc nghiệm trả lời ngắn. ', { bold: true }),
          makeRun(`Thí sinh trả lời từ câu 1 đến câu ${part3.length}.`),
        ],
      }),
    );

    part3.forEach((q, idx) => {
      appendPassageIfChanged(idx > 0 ? part3[idx - 1] : null, q);
      appendQuestionStem(`Câu ${idx + 1}. `, q.q || '', { keepNext: Boolean(q.image || q.images?.length || showShortAnswerBlank) });
      appendQuestionImage(q);
      if (showShortAnswerBlank) {
        children.push(
          new Paragraph({
            indent: { left: TAB_COL_1 },
            spacing: { before: 20, after: 60, line: 264, lineRule: LineRuleType.AUTO },
            children: [makeRun('Đáp số: ............................................................', { italics: true })],
          }),
        );
      }
    });
  }

  // --- PHẦN TỰ LUẬN ---
  if (part4.length > 0) {
    const partLabel =
      part1.length === 0 && part2.length === 0 && part3.length === 0
        ? 'PHẦN ĐỌC HIỂU VÀ TỰ LUẬN'
        : 'PHẦN IV. TỰ LUẬN';
    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 140, after: 60, line: 264, lineRule: LineRuleType.AUTO },
        children: [makeRun(`${partLabel} (${part4.length} câu).`, { bold: true })],
      }),
    );

    part4.forEach((q, idx) => {
      appendPassageIfChanged(idx > 0 ? part4[idx - 1] : null, q);
      const ptsSuffix = q.points ? ` (${q.points} điểm)` : '';
      appendQuestionStem(`Câu ${idx + 1}${ptsSuffix}. `, q.q || '', { keepNext: Boolean(q.image || q.images?.length) });
      appendQuestionImage(q);
    });
  }

  // --- DÒNG KẾT THÚC ĐỀ THI ---
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 180, after: 40, line: 240, lineRule: LineRuleType.AUTO },
      children: [makeRun('------ HẾT ------', { bold: true, italics: true, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 40, line: 240, lineRule: LineRuleType.AUTO },
      children: [
        makeRun('(Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích gì thêm)', {
          italics: true,
          size: 20,
        }),
      ],
    }),
  );

  // --- ĐÁP ÁN & HƯỚNG DẪN GIẢI CHI TIẾT (KHI includeAnswers = true) ---
  if (includeAnswers) {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 40 },
        children: [makeRun(`ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM CHI TIẾT — MÃ ĐỀ ${code}`, { bold: true, size: 26, color: '0F172A' })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 120 },
        children: [makeRun(`(Môn: ${subj}${finalGrade ? ` — Lớp ${finalGrade}` : ''} | Thời gian: ${dur} phút)`, { italics: true, size: 21 })],
      }),
      new Paragraph({
        keepNext: true,
        spacing: { before: 60, after: 40 },
        children: [makeRun('I. BẢNG ĐÁP ÁN TỔNG HỢP', { bold: true, size: 24, color: '1D4ED8' })],
      }),
    );

    appendAnswerTablesForCode(children, { code, part1, part2, part3, showCodeHeading: false });

    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 100, after: 40 },
        children: [makeRun('II. HƯỚNG DẪN GIẢI CHI TIẾT & BIỂU ĐIỂM TỪNG CÂU', { bold: true, size: 24, color: '1D4ED8' })],
      }),
    );

    appendDetailedSolutions(children, { part1, part2, part3, part4, fmtLocal });
  }

  const footerLabel = !isPureEssay ? `Mã đề ${code}` : examName;

  const doc = new Document({
    styles: buildDocDefaults(),
    sections: [
      {
        properties: buildA4PageProperties(),
        footers: {
          default: buildExamFooter(footerLabel),
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

/* ============================================================
   HELPER: File Word Đáp án tổng hợp & Lời giải chi tiết (tách riêng)
   ============================================================ */
export async function buildAnswerKeyBundleDocBlob({
  examTitle = 'ĐỀ KIỂM TRA ĐỊNH KỲ',
  subject = 'Hóa học',
  grade = '12',
  duration = 45,
  versions = [],
  originalQuestions = [],
  headerInfo = null,
}) {
  const deptName = headerInfo?.deptName || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO';
  const schoolName = headerInfo?.schoolName || 'TRƯỜNG THPT';
  const examName = headerInfo?.examName || examTitle || 'ĐỀ KIỂM TRA ĐỊNH KỲ';
  const subj = headerInfo?.subject || subject || 'Hóa học';
  const finalGrade = headerInfo?.grade || grade || '';
  const schoolYear = headerInfo?.schoolYear || '2026 - 2027';
  const dur = headerInfo?.duration || duration || 45;

  const skipChemFmt = isNonScienceSubject(subj);
  const fmtLocal = (s) => (skipChemFmt ? String(s ?? '') : fmt(s));

  const allEntries = [];
  const hasOriginInVersions = (versions || []).some((v) => String(v?.code) === '0000');
  if (Array.isArray(originalQuestions) && originalQuestions.length > 0 && !hasOriginInVersions) {
    allEntries.push({ code: '0000 (Đề gốc)', rawCode: '0000', questions: originalQuestions });
  }
  (versions || []).forEach((v) => {
    if (Array.isArray(v?.questions) && v.questions.length > 0) {
      allEntries.push({ code: String(v.code), rawCode: String(v.code), questions: v.questions });
    }
  });

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 20 },
      children: [makeRun(`${deptName.toUpperCase()} — ${schoolName.toUpperCase()}`, { bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 30 },
      children: [makeRun(`BẢNG ĐÁP ÁN & HƯỚNG DẪN CHẤM CHI TIẾT`, { bold: true, size: 28, color: '0F172A' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 30 },
      children: [makeRun(`${examName.toUpperCase()} — NĂM HỌC ${schoolYear}`, { bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 120 },
      children: [
        makeRun(
          `Môn: ${subj}${finalGrade ? ` · Lớp ${finalGrade}` : ''} · Thời gian: ${dur} phút · Tổng cộng ${allEntries.length} mã đề`,
          { italics: true, size: 21 },
        ),
      ],
    }),
    new Paragraph({
      keepNext: true,
      spacing: { before: 60, after: 40 },
      children: [makeRun('I. BẢNG ĐÁP ÁN TỔNG HỢP TẤT CẢ CÁC MÃ ĐỀ', { bold: true, size: 24, color: '1D4ED8' })],
    }),
  ];

  allEntries.forEach((entry) => {
    const parts = classifyParts(entry.questions);
    appendAnswerTablesForCode(children, {
      code: entry.code,
      ...parts,
      showCodeHeading: true,
    });
  });

  // Phần II: Lời giải chi tiết theo Đề gốc (tránh lặp lại N lần gây phình trang in)
  const solutionSource =
    Array.isArray(originalQuestions) && originalQuestions.length > 0
      ? { label: '0000 (Đề gốc)', questions: originalQuestions }
      : allEntries[0]
        ? { label: allEntries[0].code, questions: allEntries[0].questions }
        : null;

  if (solutionSource) {
    const parts = classifyParts(solutionSource.questions);
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        keepNext: true,
        spacing: { before: 0, after: 60 },
        children: [
          makeRun(`II. HƯỚNG DẪN GIẢI CHI TIẾT THEO MÃ ĐỀ ${solutionSource.label}`, {
            bold: true,
            size: 24,
            color: '1D4ED8',
          }),
        ],
      }),
    );
    appendDetailedSolutions(children, { ...parts, fmtLocal });
  }

  const doc = new Document({
    styles: buildDocDefaults(),
    sections: [
      {
        properties: buildA4PageProperties(),
        footers: {
          default: buildExamFooter(`Đáp án & Hướng dẫn chấm — ${examName}`),
        },
        children,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

/* ============================================================
   HELPER: Chuẩn hóa Excel Đáp án chuẩn app chấm phiếu QM 2025
   ------------------------------------------------------------
   Định dạng Sheet1 tương thích 100% app QM 2025 / TNMaker / ELEC OMR:
     • Dòng 1 (81 cột):
         Đề\câu | 1..40 | 1a..8d (32 cột) | 1..8 (8 cột)
     • Dòng 2+:
         Mã đề (chuỗi, vd '0000', '101', '1101')
         Phần I: 'A' | 'B' | 'C' | 'D'
         Phần II: 'D' (Đúng) | 'S' (Sai)
         Phần III: chuỗi số chuẩn VN (dấu phẩy thập phân, vd '0,22', '3900')
   ============================================================ */
export function formatShortAnswerVn(rawAnswer) {
  if (rawAnswer === null || rawAnswer === undefined) return '';
  const trimmed = String(rawAnswer).trim();
  if (!trimmed) return '';
  // Chuyển số thập phân dấu chấm thành dấu phẩy chuẩn OMR VN (vd "-0.22" -> "-0,22")
  if (/^-?\d+\.\d+$/.test(trimmed)) {
    return trimmed.replace('.', ',');
  }
  return trimmed;
}

export function buildQm2025AnswerRows(versions = [], originalQuestions = []) {
  const headers = ['Đề\\câu'];
  for (let i = 1; i <= 40; i += 1) headers.push(String(i));
  for (let q = 1; q <= 8; q += 1) {
    for (const ch of ['a', 'b', 'c', 'd']) {
      headers.push(`${q}${ch}`);
    }
  }
  for (let i = 1; i <= 8; i += 1) headers.push(String(i));

  const entries = [];
  const hasOrigin = (versions || []).some((v) => String(v?.code) === '0000');
  if (Array.isArray(originalQuestions) && originalQuestions.length > 0 && !hasOrigin) {
    entries.push({ code: '0000', questions: originalQuestions });
  }
  (versions || []).forEach((v) => {
    if (Array.isArray(v?.questions) && v.questions.length > 0) {
      entries.push({ code: String(v.code ?? ''), questions: v.questions });
    }
  });

  const rows = entries.map((entry) => {
    const { part1, part2, part3 } = classifyParts(entry.questions);
    const row = [String(entry.code)];

    // 40 cột Phần I
    for (let i = 0; i < 40; i += 1) {
      const q = part1[i];
      if (q && Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 26) {
        row.push(String.fromCharCode(65 + q.correct));
      } else {
        row.push('');
      }
    }

    // 32 cột Phần II (1a..8d)
    for (let i = 0; i < 8; i += 1) {
      const sts = part2[i]?.statements || [];
      for (let s = 0; s < 4; s += 1) {
        const ans = sts[s]?.answer;
        row.push(ans === true ? 'D' : ans === false ? 'S' : '');
      }
    }

    // 8 cột Phần III (1..8)
    for (let i = 0; i < 8; i += 1) {
      const q = part3[i];
      row.push(q ? formatShortAnswerVn(q.answer) : '');
    }

    return row;
  });

  return { headers, rows };
}

export async function buildQm2025AnswerWorkbookBlob({
  versions = [],
  originalQuestions = [],
  examTitle = 'Đề kiểm tra',
  subject = '',
  grade = '',
}) {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = ExcelJSMod.default || ExcelJSMod;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ELEC AI Science Studio';
  wb.company = 'ELEC AI Science Studio';
  wb.created = new Date();

  const { headers, rows } = buildQm2025AnswerRows(versions, originalQuestions);

  // Sheet1: Đúng chuẩn raw A1 = 'Đề\câu' (81 cột) cho app chấm phiếu QM 2025 / OMR
  const ws = wb.addWorksheet('Sheet1', {
    views: [{ state: 'frozen', xSplit: 1, ySplit: 1, showGridLines: true }],
  });

  const headerRow = ws.addRow(headers);
  headerRow.height = 22;
  headerRow.eachCell({ includeEmpty: true }, (cell, colIdx) => {
    cell.value = String(headers[colIdx - 1] ?? '');
    cell.numFmt = '@';
    cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    const fillArgb =
      colIdx === 1
        ? 'FFE2E8F0'
        : colIdx <= 41
          ? 'FFDBEAFE'
          : colIdx <= 73
            ? 'FFDCFCE7'
            : 'FFFEF3C7';
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'medium', color: { argb: 'FF64748B' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  rows.forEach((r) => {
    const excelRow = ws.addRow(r);
    excelRow.height = 20;
    excelRow.eachCell({ includeEmpty: true }, (cell, colIdx) => {
      const val = r[colIdx - 1] ?? '';
      cell.value = val === '' ? null : String(val);
      cell.numFmt = '@';
      cell.font = {
        name: 'Times New Roman',
        size: 11,
        bold: colIdx === 1,
        color: { argb: val === 'S' ? 'FFDC2626' : val === 'D' ? 'FF047857' : 'FF0F172A' },
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  ws.getColumn(1).width = 11;
  for (let c = 2; c <= 41; c += 1) ws.getColumn(c).width = 4.6;
  for (let c = 42; c <= 73; c += 1) ws.getColumn(c).width = 4.8;
  for (let c = 74; c <= 81; c += 1) ws.getColumn(c).width = 8.5;

  // Sheet2: Bản tóm tắt dễ đọc cho giáo viên đối chiếu nhanh
  const wsSummary = wb.addWorksheet('Tom_tat_ELEC_AI');
  wsSummary.addRow([`BẢNG ĐÁP ÁN TỔNG HỢP — ${String(examTitle || 'ĐỀ KIỂM TRA').toUpperCase()}`]).font = {
    name: 'Times New Roman',
    size: 13,
    bold: true,
    color: { argb: 'FF1E3A8A' },
  };
  wsSummary.addRow([
    `${subject ? `Môn: ${subject} · ` : ''}${grade ? `Lớp: ${grade} · ` : ''}Số mã đề: ${rows.length} · Chuẩn OMR GDPT 2025 (Sheet1 nhập trực tiếp vào app QM 2025 / ELEC OMR)`,
  ]).font = { name: 'Times New Roman', size: 10, italic: true, color: { argb: 'FF475569' } };
  wsSummary.addRow([]);

  const summaryHeader = wsSummary.addRow(['Mã đề', 'Số câu Phần I', 'Số câu Phần II', 'Số câu Phần III', 'Ghi chú']);
  summaryHeader.eachCell((cell) => {
    cell.font = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  rows.forEach((r) => {
    const p1Count = r.slice(1, 41).filter(Boolean).length;
    const p2Count = Math.ceil(r.slice(41, 73).filter(Boolean).length / 4);
    const p3Count = r.slice(73, 81).filter(Boolean).length;
    const sRow = wsSummary.addRow([
      r[0],
      p1Count,
      p2Count,
      p3Count,
      r[0] === '0000' ? 'Đề gốc' : `Mã đề trộn ${r[0]}`,
    ]);
    sRow.eachCell((cell, colIdx) => {
      cell.font = { name: 'Times New Roman', size: 11, bold: colIdx === 1 };
      cell.alignment = { horizontal: colIdx === 5 ? 'left' : 'center', vertical: 'middle' };
    });
  });

  wsSummary.getColumn(1).width = 14;
  wsSummary.getColumn(2).width = 16;
  wsSummary.getColumn(3).width = 16;
  wsSummary.getColumn(4).width = 16;
  wsSummary.getColumn(5).width = 28;

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function exportQm2025AnswerExcel({
  versions = [],
  originalQuestions = [],
  examTitle = 'Đề kiểm tra',
  subject = '',
  grade = '',
  filename = 'Dap_an_excel_app_QM_2025.xlsx',
}) {
  const blob = await buildQm2025AnswerWorkbookBlob({
    versions,
    originalQuestions,
    examTitle,
    subject,
    grade,
  });
  saveAs(blob, filename);
  return filename;
}

/* ============================================================
   1. EXPORT WORD (.docx)
   ============================================================ */
export async function exportToWord({
  examTitle = 'Đề kiểm tra',
  subject = 'Hóa học',
  grade = '12',
  duration = 45,
  code = '101',
  questions = [],
  includeAnswers = true,
  headerInfo = null,
  showShortAnswerBlank = false,
}) {
  const blob = await buildExamDocBlob({
    examTitle,
    subject,
    grade: headerInfo?.grade || grade || '12',
    duration,
    code,
    questions,
    includeAnswers,
    headerInfo,
    showShortAnswerBlank,
  });
  const filename = `${safeFilename(headerInfo?.examName || examTitle)}-Ma${code}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ============================================================
   2. EXPORT PDF (từ DOM element)
   ============================================================ */
export function findSafeCanvasCutY(ctx, width, idealEndY, minY) {
  const topY = Math.max(0, Math.floor(minY));
  const botY = Math.max(topY + 1, Math.floor(idealEndY));
  if (!ctx || width <= 0 || botY <= topY) return botY;

  const bandH = botY - topY + 1;
  const imgData = ctx.getImageData(0, topY, width, bandH);
  const data = imgData?.data;
  if (!data) return botY;

  const stepX = width > 900 ? 2 : 1;
  const isRowBlank = (rowIdx) => {
    const rowOff = rowIdx * width * 4;
    for (let x = 0; x < width; x += stepX) {
      const i = rowOff + x * 4;
      if (data[i + 3] > 20 && (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245)) {
        return false;
      }
    }
    return true;
  };

  const gaps = [];
  let gapStart = -1;
  for (let r = bandH - 1; r >= 0; r--) {
    if (isRowBlank(r)) {
      if (gapStart === -1) gapStart = r;
    } else if (gapStart !== -1) {
      const h = gapStart - r;
      if (h >= 3) gaps.push({ centerY: topY + Math.floor((gapStart + r + 1) / 2), h });
      gapStart = -1;
    }
  }
  if (gapStart !== -1) {
    const h = gapStart + 1;
    if (h >= 3) gaps.push({ centerY: topY + Math.floor(gapStart / 2), h });
  }

  if (!gaps.length) return botY;
  const wideGap = gaps.find((g) => g.h >= 10);
  if (wideGap) return wideGap.centerY;
  gaps.sort((a, b) => b.h - a.h || b.centerY - a.centerY);
  return gaps[0].centerY;
}

export async function exportToPDF({
  element,
  examTitle = 'Đề kiểm tra',
  code = '101',
}) {
  if (!element) throw new Error('Cần truyền element DOM để chụp');

  try {
    await document.fonts?.ready;
  } catch { /* ignore */ }

  // Đảm bảo ảnh bên trong DOM tải xong trước khi chụp canvas
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 2500);
      });
    }),
  );

  const elHeight = Math.max(1, element.scrollHeight || element.offsetHeight || 1000);
  // Giới hạn chiều cao canvas < 14500px để không bị trắng trang trên đề dài
  const renderScale = elHeight * 2 > 14000 ? Math.max(1.2, Math.floor((14000 / elHeight) * 100) / 100) : 2;

  const canvas = await html2canvas(element, {
    scale: renderScale,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    onclone: (clonedDoc, clonedEl) => {
      if (clonedDoc?.documentElement) clonedDoc.documentElement.style.colorScheme = 'light';
      if (clonedEl) {
        clonedEl.style.position = 'relative';
        clonedEl.style.left = '0';
        clonedEl.style.top = '0';
        clonedEl.style.visibility = 'visible';
        clonedEl.style.opacity = '1';
        clonedEl.style.boxShadow = 'none';
        clonedEl.style.borderRadius = '0';
        clonedEl.style.background = '#ffffff';
        clonedEl.style.color = '#0f172a';
        if (clonedEl.classList?.contains('a4-printable-paper') || clonedEl.classList?.contains('qb-pdf-print-sheet')) {
          clonedEl.style.padding = '12px 16px';
        }
      }
    },
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 11;
  const marginTop = 11;
  const marginBottom = 13;
  const usableW = pageWidth - marginX * 2;
  const usableH = pageHeight - marginTop - marginBottom;

  const pxPerMm = canvas.width / usableW;
  const maxSlicePx = Math.max(100, Math.floor(usableH * pxPerMm));
  const fullCtx = canvas.getContext('2d', { willReadFrequently: true });

  const slices = [];
  let startY = 0;
  while (startY < canvas.height) {
    const remaining = canvas.height - startY;
    if (remaining <= maxSlicePx) {
      slices.push({ startY, heightPx: remaining });
      break;
    }
    const idealEndY = startY + maxSlicePx;
    const minSearchY = startY + Math.floor(maxSlicePx * 0.72);
    let cutY = findSafeCanvasCutY(fullCtx, canvas.width, idealEndY, minSearchY);
    if (cutY <= startY + 40) cutY = idealEndY;
    slices.push({ startY, heightPx: cutY - startY });
    startY = cutY;
  }

  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.width = canvas.width;
  const sliceCtx = sliceCanvas.getContext('2d');

  slices.forEach((sl, idx) => {
    if (idx > 0) pdf.addPage();
    sliceCanvas.height = sl.heightPx;
    sliceCtx.fillStyle = '#ffffff';
    sliceCtx.fillRect(0, 0, sliceCanvas.width, sl.heightPx);
    sliceCtx.drawImage(canvas, 0, sl.startY, canvas.width, sl.heightPx, 0, 0, canvas.width, sl.heightPx);

    const sliceImg = sliceCanvas.toDataURL('image/png');
    const sliceH = sl.heightPx / pxPerMm;
    pdf.addImage(sliceImg, 'PNG', marginX, marginTop, usableW, sliceH, undefined, 'FAST');

    if (slices.length > 1) {
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`Trang ${idx + 1}/${slices.length}`, pageWidth - marginX, pageHeight - 5.5, { align: 'right' });
    }
  });

  const filename = `${safeFilename(examTitle)}-Ma${code}.pdf`;
  pdf.save(filename);
  return filename;
}

/* ============================================================
   3. EXPORT ZIP (trọn bộ trộn đề chuẩn in ấn + Excel QM 2025)
   ============================================================ */
export function computeExportMatrixStats(questions = [], subject = 'Hóa học') {
  const list = Array.isArray(questions) ? questions : [];
  let p1 = 0;
  let p2 = 0;
  let p3 = 0;
  let p4 = 0;
  let nb = 0;
  let th = 0;
  let vd = 0;
  let vdc = 0;

  for (const q of list) {
    const type =
      q?.type ||
      (Array.isArray(q?.statements) && q.statements.length > 0
        ? 'true_false'
        : !Array.isArray(q?.options) && q?.answer !== undefined && q?.answer !== ''
          ? 'short_answer'
          : 'single_choice');
    if (type === 'true_false') p2 += 1;
    else if (type === 'short_answer') p3 += 1;
    else if (type === 'essay') p4 += 1;
    else p1 += 1;

    const lvl = String(q?.level || 'TH').trim().toUpperCase();
    if (lvl === 'NB' || lvl.includes('NHẬN BIẾT')) nb += 1;
    else if (lvl === 'VDC' || lvl.includes('VẬN DỤNG CAO')) vdc += 1;
    else if (lvl === 'VD' || lvl.includes('VẬN DỤNG')) vd += 1;
    else th += 1;
  }

  const total = list.length || 1;
  const subjProfile = getSubjectExamProfile(subject);
  const part1Unit = subjProfile?.pointPerQuestion?.single_choice || 0.25;
  const part2Unit = subjProfile?.pointPerQuestion?.true_false || 1.0;
  const part3Unit = subjProfile?.pointPerQuestion?.short_answer || 0.25;
  const explicitPointsSum = list.reduce((acc, q) => acc + (Number(q?.points) > 0 ? Number(q.points) : 0), 0);
  const p4Score = list.filter((q) => q?.type === 'essay').reduce((acc, q) => acc + (Number(q?.points) > 0 ? Number(q.points) : 1), 0);
  const gdptScore = p1 * part1Unit + p2 * part2Unit + p3 * part3Unit + p4Score;
  const totalScore = explicitPointsSum > 0 && p4 > 0 ? explicitPointsSum : gdptScore > 0 ? gdptScore : explicitPointsSum;

  return {
    p1,
    p2,
    p3,
    p4,
    p4Score,
    part1Unit,
    part3Unit,
    totalScore,
    nb,
    th,
    vd,
    vdc,
    nbPct: Math.round((nb / total) * 100),
    thPct: Math.round((th / total) * 100),
    vdPct: Math.round((vd / total) * 100),
    vdcPct: Math.round((vdc / total) * 100),
  };
}

export async function buildBundleZipBlob({
  examTitle = 'Đề kiểm tra',
  subject = 'Hóa học',
  grade = '12',
  schoolName = 'TRƯỜNG THPT',
  deptName = 'SỞ GIÁO DỤC VÀ ĐÀO TẠO',
  schoolYear = '2026 - 2027',
  duration = 45,
  versions = [],
  headerInfo = null,
  originalQuestions = [],
  matrixStats = null,
}) {
  if (!Array.isArray(versions) || versions.length === 0) {
    throw new Error('Chưa có mã đề để đóng gói ZIP.');
  }
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  const finalHeader = {
    deptName: headerInfo?.deptName || deptName,
    schoolName: headerInfo?.schoolName || schoolName,
    examName: headerInfo?.examName || examTitle,
    subject: headerInfo?.subject || subject,
    grade: headerInfo?.grade || grade,
    schoolYear: headerInfo?.schoolYear || schoolYear,
    duration: headerInfo?.duration || duration,
  };

  const sourceQuestions =
    Array.isArray(originalQuestions) && originalQuestions.length > 0
      ? originalQuestions
      : Array.isArray(versions[0]?.questions)
        ? versions[0].questions
        : [];

  // 1. De_goc.docx (mã 0000 — đề sạch chuẩn in ấn)
  const hasOriginInVersions = versions.some((v) => String(v?.code) === '0000');
  if (sourceQuestions.length > 0 && !hasOriginInVersions) {
    const originBlob = await buildExamDocBlob({
      examTitle: finalHeader.examName,
      subject: finalHeader.subject,
      grade: finalHeader.grade,
      duration: finalHeader.duration,
      code: '0000',
      questions: sourceQuestions,
      includeAnswers: false,
      headerInfo: finalHeader,
    });
    zip.file('De_goc.docx', originBlob);
  }

  // 2. Các file Ma_de_XXX.docx (đề sạch để in phát trực tiếp cho học sinh)
  for (const version of versions) {
    const blob = await buildExamDocBlob({
      examTitle: finalHeader.examName,
      subject: finalHeader.subject,
      grade: finalHeader.grade,
      duration: finalHeader.duration,
      code: version.code,
      questions: version.questions,
      includeAnswers: false,
      headerInfo: finalHeader,
    });
    const fileLabel = String(version.code) === '0000' ? 'De_goc.docx' : `Ma_de_${version.code}.docx`;
    zip.file(fileLabel, blob);
  }

  // 3. File Word Đáp án tổng hợp & Hướng dẫn chấm chi tiết tách riêng
  const answerDocBlob = await buildAnswerKeyBundleDocBlob({
    examTitle: finalHeader.examName,
    subject: finalHeader.subject,
    grade: finalHeader.grade,
    duration: finalHeader.duration,
    versions,
    originalQuestions: sourceQuestions,
    headerInfo: finalHeader,
  });
  zip.file('Dap_an_va_Loi_giai_Chi_tiet.docx', answerDocBlob);

  // 4. File Excel Đáp án chuẩn app chấm phiếu QM 2025 / ELEC OMR
  try {
    const qmExcelBlob = await buildQm2025AnswerWorkbookBlob({
      versions,
      originalQuestions: sourceQuestions,
      examTitle: finalHeader.examName,
      subject: finalHeader.subject,
      grade: finalHeader.grade,
    });
    zip.file('Dap_an_excel_app_QM_2025.xlsx', qmExcelBlob);
  } catch (err) {
    console.warn('Lỗi tạo file Excel đáp án QM 2025 trong ZIP:', err);
  }

  // 5. Khung Ma Trận & Bản Đặc Tả (.docx)
  const resolvedMatrix = {
    ...computeExportMatrixStats(sourceQuestions, subject),
    ...(matrixStats && typeof matrixStats === 'object' ? matrixStats : {}),
  };
  const part1Unit = resolvedMatrix.part1Unit ?? 0.25;
  const part3Unit = resolvedMatrix.part3Unit ?? (getSubjectExamProfile(subject)?.pointPerQuestion?.short_answer || 0.25);

  const matrixContent = `
# KHUNG MA TRẬN ĐỀ THI ĐỊNH KỲ
- Môn: ${finalHeader.subject} - Khối: ${finalHeader.grade}
${resolvedMatrix.p1 > 0 ? `- Phần I (Trắc nghiệm 4 lựa chọn): ${resolvedMatrix.p1} câu (${(resolvedMatrix.p1 * part1Unit).toFixed(2)} điểm)\n` : ''}${resolvedMatrix.p2 > 0 ? `- Phần II (Đúng/Sai 4 ý): ${resolvedMatrix.p2} câu (${(resolvedMatrix.p2 * 1.0).toFixed(2)} điểm)\n` : ''}${resolvedMatrix.p3 > 0 ? `- Phần III (Trả lời ngắn): ${resolvedMatrix.p3} câu (${(resolvedMatrix.p3 * part3Unit).toFixed(2)} điểm)\n` : ''}${(resolvedMatrix.p4 || 0) > 0 ? `- Phần Tự luận / Đọc hiểu mở: ${resolvedMatrix.p4} câu (${Number(resolvedMatrix.p4Score || 0).toFixed(2)} điểm)\n` : ''}- Tổng điểm: ${Number(resolvedMatrix.totalScore ?? 0).toFixed(2)} điểm

### Phân bố mức độ Bloom:
- Nhận biết: ${resolvedMatrix.nb} câu (${resolvedMatrix.nbPct}%)
- Thông hiểu: ${resolvedMatrix.th} câu (${resolvedMatrix.thPct}%)
- Vận dụng: ${resolvedMatrix.vd} câu (${resolvedMatrix.vdPct}%)
- Vận dụng cao: ${resolvedMatrix.vdc} câu (${resolvedMatrix.vdcPct}%)

# BẢN ĐẶC TẢ CHI TIẾT CÂU HỎI
${sourceQuestions
  .map((q, idx) => {
    const preview = (q.q || q.passage || '(Điền vào chỗ trống theo ngữ liệu)').slice(0, 90);
    return `Câu ${idx + 1} [${(q.level || 'TH').toUpperCase()}]: ${preview}...`;
  })
  .join('\n')}
  `.trim();

  try {
    const matrixBlob = await buildMatrixDocBlob({
      title: `Khung-Ma-Tran-Dac-Ta-${safeFilename(finalHeader.examName)}`,
      content: matrixContent,
      subject: finalHeader.subject,
      grade: finalHeader.grade,
      schoolName: finalHeader.schoolName,
    });
    zip.file('Khung-Ma-Tran-Dac-Ta.docx', matrixBlob);
  } catch (err) {
    console.warn('Lỗi thêm ma trận vào ZIP:', err);
  }

  // 6. Phiếu trả lời trắc nghiệm A4 chuẩn GDPT 2025 (thương hiệu ELEC AI)
  const omrHtml = buildOmrPrintDocumentHtml(
    [
      {
        questions: sourceQuestions,
        examTitle: finalHeader.examName,
        subject: finalHeader.subject,
        grade: finalHeader.grade,
        schoolName: finalHeader.schoolName,
        year: finalHeader.schoolYear,
        duration: finalHeader.duration,
        code: versions?.[0]?.code || '101',
      },
    ],
    { autoPrint: false },
  );
  zip.file('Phieu_Tra_Loi_OMR_A4_ELEC.html', omrHtml);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = `Goi-Ky-Thi-ELEC-AI-${safeFilename(finalHeader.examName)}.zip`;
  return { zipBlob, filename };
}

export async function exportBundleZip(options = {}) {
  const { zipBlob, filename } = await buildBundleZipBlob(options);
  saveAs(zipBlob, filename);
  return filename;
}

/* ============================================================
   4. EXPORT KẾ HOẠCH BÀI DẠY (CÔNG VĂN 5512/BGDĐT) RA WORD
   ============================================================ */
function markdownToDocxParagraphs(text) {
  const lines = String(text || '').split('\n');
  const paragraphs = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      paragraphs.push(new Paragraph({ spacing: { before: 0, after: 40 }, children: [] }));
      continue;
    }

    if (line.startsWith('### ')) {
      paragraphs.push(
        new Paragraph({
          keepNext: true,
          children: [makeRun(line.replace('### ', ''), { bold: true, size: 24, color: '1E293B' })],
          spacing: { before: 120, after: 50 },
        }),
      );
    } else if (line.startsWith('## ')) {
      paragraphs.push(
        new Paragraph({
          keepNext: true,
          children: [makeRun(line.replace('## ', ''), { bold: true, size: 26, color: '0F172A' })],
          spacing: { before: 150, after: 60 },
        }),
      );
    } else if (line.startsWith('# ')) {
      paragraphs.push(
        new Paragraph({
          keepNext: true,
          alignment: AlignmentType.CENTER,
          children: [makeRun(line.replace('# ', '').toUpperCase(), { bold: true, size: 28 })],
          spacing: { before: 180, after: 100 },
        }),
      );
    } else if (/^[I|V|X]+\.\s+/.test(line)) {
      paragraphs.push(
        new Paragraph({
          keepNext: true,
          children: [makeRun(line, { bold: true, size: 25, color: '003366' })],
          spacing: { before: 130, after: 50 },
        }),
      );
    } else if (/^\d+\.\s+/.test(line) || /^[a-d]\)\s+/.test(line)) {
      paragraphs.push(
        new Paragraph({
          children: [makeRun(line, { bold: true, size: 24 })],
          spacing: { before: 50, after: 35 },
        }),
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      const bulletText = line.slice(2);
      paragraphs.push(
        new Paragraph({
          bullet: { level: 0 },
          children: textRunsWithBreaks(bulletText),
          spacing: { before: 30, after: 30 },
        }),
      );
    } else {
      paragraphs.push(
        new Paragraph({
          alignment: line.length > 80 ? AlignmentType.JUSTIFIED : AlignmentType.LEFT,
          children: textRunsWithBreaks(line),
          spacing: { before: 30, after: 35 },
        }),
      );
    }
  }

  return paragraphs;
}

export async function exportLessonPlanDocx({
  title = 'KẾ HOẠCH BÀI DẠY (CÔNG VĂN 5512/BGDĐT)',
  content = '',
  teacherName = 'Giáo viên bộ môn',
  schoolName = 'TRƯỜNG THPT',
  subject = '',
  grade = '',
}) {
  const headerPars = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun(schoolName.toUpperCase(), { bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun('TỔ BỘ MÔN CHUYÊN MÔN', { italics: true, size: 20 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 40 },
      children: [makeRun('KẾ HOẠCH BÀI DẠY (GIÁO ÁN)', { bold: true, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun('(Chuẩn hóa theo Công văn 5512/BGDĐT-GDTrH - Chương trình GDPT 2025)', { italics: true, size: 20 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 30 },
      children: [makeRun(`Tên bài dạy: ${title}`, { bold: true, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 100 },
      children: [makeRun(`Môn: ${subject || 'Khoa học'} | Khối lớp: ${grade || '12'} | Giáo viên thực hiện: ${teacherName}`, { italics: true, size: 22 })],
    }),
  ];

  const bodyPars = markdownToDocxParagraphs(content);

  const doc = new Document({
    styles: buildDocDefaults(),
    sections: [
      {
        properties: buildA4PageProperties({ top: 1134, right: 1134, bottom: 1134, left: 1417 }),
        children: [...headerPars, ...bodyPars],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `${safeFilename(title || 'Giao-An-5512')}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ============================================================
   4B. EXPORT TÀI LIỆU / BÁO CÁO / LỜI GIẢI TỪ ELEC AI RA WORD
   ============================================================ */
export async function exportAiNoteDocx({
  title = 'TÀI LIỆU SƯ PHẠM ELEC AI',
  content = '',
  teacherName = 'Giáo viên bộ môn',
  schoolName = 'TRƯỜNG THPT',
  subject = '',
}) {
  const today = new Date().toLocaleDateString('vi-VN');
  const headerPars = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun(schoolName.toUpperCase(), { bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 40 },
      children: [makeRun(String(title || 'TÀI LIỆU SƯ PHẠM ELEC AI').toUpperCase(), { bold: true, size: 28 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 100 },
      children: [makeRun(`${subject ? `Môn: ${subject} | ` : ''}Giáo viên: ${teacherName} | Ngày xuất: ${today}`, { italics: true, size: 20 })],
    }),
  ];

  const bodyPars = markdownToDocxParagraphs(content);
  const doc = new Document({
    styles: buildDocDefaults(),
    sections: [
      {
        properties: buildA4PageProperties({ top: 1134, right: 1134, bottom: 1134, left: 1417 }),
        children: [...headerPars, ...bodyPars],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `${safeFilename(title || 'Tai-Lieu-ELEC-AI')}.docx`;
  saveAs(blob, filename);
  return filename;
}

/* ============================================================
   5. EXPORT KHUNG MA TRẬN & BẢN ĐẶC TẢ ĐỀ THI RA WORD
   ============================================================ */
export async function buildMatrixDocBlob({
  content = '',
  subject = '',
  grade = '',
  schoolName = 'TRƯỜNG THPT',
}) {
  const headerPars = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun(schoolName.toUpperCase(), { bold: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 30 },
      children: [makeRun('KHUNG MA TRẬN VÀ BẢN ĐẶC TẢ ĐỀ KIỂM TRA ĐỊNH KỲ', { bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [makeRun('(Định dạng chuẩn 3 phần GDPT 2025: Trắc nghiệm 4 lựa chọn, Đúng/Sai, Trả lời ngắn)', { italics: true, size: 20 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 30, after: 100 },
      children: [makeRun(`Môn: ${subject || 'Bộ môn'} | Khối: ${grade || '12'}`, { bold: true, size: 22 })],
    }),
  ];

  const bodyPars = markdownToDocxParagraphs(content);

  const doc = new Document({
    styles: buildDocDefaults(),
    sections: [
      {
        properties: buildA4PageProperties({ top: 1134, right: 1134, bottom: 1134, left: 1417 }),
        children: [...headerPars, ...bodyPars],
      },
    ],
  });

  return await Packer.toBlob(doc);
}

export async function exportMatrixDocx({
  title = 'KHUNG MA TRẬN VÀ BẢN ĐẶC TẢ ĐỀ KIỂM TRA',
  content = '',
  subject = '',
  grade = '',
  schoolName = 'TRƯỜNG THPT',
}) {
  const blob = await buildMatrixDocBlob({ content, subject, grade, schoolName });
  const filename = `${safeFilename(title || 'Ma-Tran-Dac-Ta-2025')}.docx`;
  saveAs(blob, filename);
  return filename;
}
