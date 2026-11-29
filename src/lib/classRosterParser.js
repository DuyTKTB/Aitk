/* ============================================================
   classRosterParser.js — Tách danh sách học sinh dán từ Excel / .xlsx
   ------------------------------------------------------------
   Hỗ trợ mọi kiểu giáo viên copy trực tiếp từ Excel / Google Sheets / vnEdu / SMAS:
     • 2 cột:  260101 \t Nguyễn Văn An
     • 3 cột:  1 \t 260101 \t Nguyễn Văn An        (STT + SBD + Họ tên)
     • 3 cột:  260101 \t Nguyễn Văn \t An          (SBD + Họ đệm + Tên)
     • 4 cột:  1 \t 260101 \t Nguyễn Văn \t An     (STT + SBD + Họ đệm + Tên)
     • Ngược:  Nguyễn Văn An \t 260101             (Họ tên + SBD)
     • 1 cột:  Nguyễn Văn An                       (Chỉ có họ tên, có thể tự đánh SBD)
     • Tự bỏ qua dòng tiêu đề (SBD / Số báo danh / Họ và tên / STT)
     • Phát hiện SBD trùng lặp để giáo viên kiểm tra ngay trước khi tạo lớp
   ============================================================ */
import fileSaver from 'file-saver';
const saveAs = fileSaver?.saveAs || fileSaver;

const HEADER_KEYWORDS = /^(stt|tt|số\s*tt|sbd|số\s*báo\s*danh|mã\s*hs|mã\s*học\s*sinh|họ\s*(và\s*)?tên|họ\s*đệm|tên|lớp|ghi\s*chú|email|ngày\s*sinh)$/i;

function isLikelySbd(token) {
  const t = String(token || '').trim();
  if (!t) return false;
  // SBD chuẩn OMR: 1-10 chữ số, hoặc mã ngắn kiểu HS001 / 26A01 (không chứa khoảng trắng, có ít nhất 1 chữ số)
  if (/^\d{1,10}$/.test(t)) return true;
  if (/^[A-Za-z]{1,3}\d{2,8}$/.test(t)) return true;
  return false;
}

function isPureSmallIndex(token) {
  const t = String(token || '').trim();
  return /^\d{1,3}$/.test(t) && Number(t) >= 1 && Number(t) <= 200;
}

function isHeaderRow(cols) {
  if (!cols || cols.length === 0) return true;
  const nonEmpty = cols.map((c) => String(c || '').trim()).filter(Boolean);
  if (nonEmpty.length === 0) return true;
  const matched = nonEmpty.filter((c) => HEADER_KEYWORDS.test(c)).length;
  return matched >= 1 && matched >= Math.ceil(nonEmpty.length / 2);
}

function cleanName(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitRowColumns(line) {
  const trimmed = String(line || '').replace(/\uFEFF/g, '').trim();
  if (!trimmed) return [];

  // Ưu tiên 1: Tab (copy trực tiếp từ Excel / Google Sheets)
  if (trimmed.includes('\t')) {
    return trimmed.split('\t').map((c) => c.trim()).filter((c) => c !== '');
  }
  // Ưu tiên 2: Dấu chấm phẩy hoặc gạch đứng
  if (trimmed.includes(';') || trimmed.includes('|')) {
    return trimmed.split(/[;|]/).map((c) => c.trim()).filter((c) => c !== '');
  }
  // Ưu tiên 3: Dấu phẩy (CSV)
  if (trimmed.includes(',')) {
    return trimmed.split(',').map((c) => c.trim()).filter((c) => c !== '');
  }
  // Ưu tiên 4: 2+ dấu cách
  if (/\s{2,}/.test(trimmed)) {
    return trimmed.split(/\s{2,}/).map((c) => c.trim()).filter((c) => c !== '');
  }
  // Ưu tiên 5: "260101 Nguyễn Văn An" hoặc "260101 - Nguyễn Văn An"
  const leadingCode = trimmed.match(/^([A-Za-z]{0,3}\d{1,10})\s*[-–.]?\s+(.+)$/);
  if (leadingCode) {
    return [leadingCode[1].trim(), leadingCode[2].trim()];
  }
  // Ưu tiên 6: "Nguyễn Văn An 260101"
  const trailingCode = trimmed.match(/^(.+?)\s+([A-Za-z]{0,3}\d{2,10})$/);
  if (trailingCode && /[a-zA-Z\u00C0-\u1EF9]/.test(trailingCode[1])) {
    return [trailingCode[1].trim(), trailingCode[2].trim()];
  }

  return [trimmed];
}

/**
 * Phân tích văn bản giáo viên dán từ Excel thành danh sách `{ lineNo, sbd, name, duplicateSbd, missingSbd }`.
 */
export function parseExcelClassRoster(rawText = '') {
  const lines = String(rawText || '').split(/\r?\n/);
  const students = [];
  let skippedHeaders = 0;

  lines.forEach((rawLine, idx) => {
    const cols = splitRowColumns(rawLine);
    if (cols.length === 0) return;

    if (idx <= 2 && isHeaderRow(cols)) {
      skippedHeaders += 1;
      return;
    }

    let sbd = '';
    let name = '';

    if (cols.length === 1) {
      if (isLikelySbd(cols[0])) {
        sbd = cols[0];
      } else {
        name = cleanName(cols[0]);
      }
    } else if (cols.length === 2) {
      const [c0, c1] = cols;
      if (isLikelySbd(c0) && !isLikelySbd(c1)) {
        sbd = c0;
        name = cleanName(c1);
      } else if (!isLikelySbd(c0) && isLikelySbd(c1)) {
        name = cleanName(c0);
        sbd = c1;
      } else if (isLikelySbd(c0)) {
        sbd = c0;
        name = cleanName(c1);
      } else {
        // 2 cột đều là chữ (VD: "Nguyễn Văn" | "An")
        name = cleanName(`${c0} ${c1}`);
      }
    } else {
      // 3+ cột: xử lý các mẫu phổ biến (STT + SBD + Họ tên, SBD + Họ đệm + Tên, STT + SBD + Họ đệm + Tên)
      let start = 0;
      if (isPureSmallIndex(cols[0]) && isLikelySbd(cols[1])) {
        // Cột 0 là STT, cột 1 là SBD
        sbd = cols[1];
        start = 2;
      } else if (isLikelySbd(cols[0])) {
        sbd = cols[0];
        start = 1;
      } else if (isPureSmallIndex(cols[0])) {
        // Cột 0 là STT, các cột sau là tên
        start = 1;
      }

      const remaining = cols.slice(start);
      // Nếu chưa có SBD mà có cột cuối là SBD
      if (!sbd && remaining.length >= 2 && isLikelySbd(remaining[remaining.length - 1])) {
        sbd = remaining.pop();
      }
      // Bỏ qua cột ngày sinh / giới tính / email nếu lỡ copy thừa (chỉ giữ phần tên)
      const nameParts = [];
      for (const part of remaining) {
        if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(part)) break;
        if (/^(nam|nữ|nu|male|female)$/i.test(part)) break;
        if (/@/.test(part)) break;
        nameParts.push(part);
      }
      name = cleanName(nameParts.join(' '));
    }

    if (!sbd && !name) return;

    students.push({
      lineNo: idx + 1,
      sbd: sbd.trim(),
      name,
      duplicateSbd: false,
      missingSbd: !sbd.trim(),
    });
  });

  // Đánh dấu SBD trùng lặp
  const sbdCounts = new Map();
  students.forEach((st) => {
    if (!st.sbd) return;
    sbdCounts.set(st.sbd, (sbdCounts.get(st.sbd) || 0) + 1);
  });

  const duplicateSbds = [];
  students.forEach((st) => {
    if (st.sbd && sbdCounts.get(st.sbd) > 1) {
      st.duplicateSbd = true;
      if (!duplicateSbds.includes(st.sbd)) duplicateSbds.push(st.sbd);
    }
  });

  return {
    students,
    count: students.length,
    skippedHeaders,
    duplicateSbds,
    missingSbdCount: students.filter((s) => s.missingSbd).length,
    missingNameCount: students.filter((s) => !s.name).length,
  };
}

/**
 * Tự động đánh SBD 6 chữ số (vd 260101, 260102...) cho danh sách học sinh hiện tại.
 */
export function buildAutoSbdText(students = [], { grade = '10', yearPrefix = '' } = {}) {
  const yr = yearPrefix || String(new Date().getFullYear()).slice(-2);
  const gDigits = String(grade || '10').replace(/\D/g, '').padStart(2, '0').slice(-2);
  const used = new Set();
  let seq = 1;

  return students
    .map((st) => {
      let sbd = st.sbd && !used.has(st.sbd) ? st.sbd : '';
      while (!sbd || used.has(sbd)) {
        sbd = `${yr}${gDigits}${String(seq).padStart(2, '0')}`;
        seq += 1;
      }
      used.add(sbd);
      return `${sbd}\t${st.name || ''}`.trimEnd();
    })
    .join('\n');
}

/**
 * Chuyển danh sách học sinh đã parse thành mảng `members` chuẩn của `classroom.js`,
 * tương thích trực tiếp với ClassDetailModal, ExamPreviewSimulator và PaperGrading OMR.
 */
export function buildRosterMembers(students = []) {
  const now = Date.now();
  return (students || [])
    .filter((st) => st && (st.name || st.sbd))
    .map((st, idx) => {
      const sbd = String(st.sbd || '').trim();
      const name = cleanName(st.name) || (sbd ? `Học sinh ${sbd}` : `Học sinh ${idx + 1}`);
      const slug = (sbd || `hs${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '');
      return {
        id: `roster-${slug}-${idx + 1}`,
        name,
        sbd,
        studentCode: sbd,
        code: sbd,
        email: sbd ? `SBD: ${sbd}` : '',
        source: 'excel_roster',
        joinedAt: now,
      };
    });
}

/**
 * Đọc trực tiếp file Excel (.xlsx/.xls) hoặc CSV (.csv) thành văn bản `SBD\tHọ và tên`
 * để đổ vào khung "Copy từ Excel dán vào".
 */
export async function readClassRosterExcelFile(file) {
  if (!file) throw new Error('Vui lòng chọn file Excel (.xlsx hoặc .csv).');
  const fileName = String(file.name || '').toLowerCase();

  if (fileName.endsWith('.csv') || fileName.endsWith('.txt')) {
    return await file.text();
  }

  const ExcelJSMod = await import('exceljs');
  const ExcelJS = ExcelJSMod.default || ExcelJSMod;
  const wb = new ExcelJS.Workbook();
  const buf = await file.arrayBuffer();
  await wb.xlsx.load(buf);

  const ws = wb.worksheets[0];
  if (!ws) throw new Error('File Excel không có trang tính (sheet) nào.');

  const outLines = [];
  ws.eachRow((row) => {
    const vals = [];
    row.eachCell({ includeEmpty: false }, (cell) => {
      const raw = cell.value;
      let text = '';
      if (raw && typeof raw === 'object') {
        if ('richText' in raw && Array.isArray(raw.richText)) {
          text = raw.richText.map((r) => r.text || '').join('');
        } else if ('result' in raw) {
          text = String(raw.result ?? '');
        } else if ('text' in raw) {
          text = String(raw.text ?? '');
        }
      } else if (raw !== null && raw !== undefined) {
        text = String(raw);
      }
      text = text.trim();
      if (text) vals.push(text);
    });
    if (vals.length > 0) outLines.push(vals.join('\t'));
  });

  return outLines.join('\n');
}

/**
 * Tạo và tải file Excel mẫu (.xlsx) đúng chuẩn 2 cột Số báo danh | Họ và tên.
 */
export async function downloadClassRosterTemplateExcel(filename = 'Mau_Danh_Sach_Lop_ELEC_AI.xlsx') {
  const ExcelJSMod = await import('exceljs');
  const ExcelJS = ExcelJSMod.default || ExcelJSMod;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ELEC AI Science Studio';
  const ws = wb.addWorksheet('Danh_sach_lop');

  const header = ws.addRow(['Số báo danh', 'Họ và tên']);
  header.height = 24;
  header.eachCell((cell) => {
    cell.font = { name: 'Times New Roman', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const sampleRows = [
    ['260101', 'Nguyễn Văn An'],
    ['260102', 'Trần Thị Bình'],
    ['260103', 'Lê Minh Châu'],
  ];
  sampleRows.forEach((r) => {
    const row = ws.addRow(r);
    row.height = 21;
    row.getCell(1).numFmt = '@';
    row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    row.getCell(2).alignment = { horizontal: 'left', vertical: 'middle' };
    row.eachCell((cell) => {
      cell.font = { name: 'Times New Roman', size: 12 };
    });
  });

  ws.getColumn(1).width = 18;
  ws.getColumn(2).width = 34;

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  saveAs(blob, filename);
  return filename;
}
