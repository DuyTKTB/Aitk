/* ============================================================
   classRosterParser.js — Tách danh sách học sinh dán từ Excel / .xlsx (v2)
   ------------------------------------------------------------
   Hỗ trợ mọi kiểu giáo viên copy trực tiếp từ Excel / Google Sheets / vnEdu / SMAS:
     • 2 cột:  260101 \t Nguyễn Văn An
     • 2 cột:  1 \t Nguyễn Văn An                  (Tự nhận diện cột STT, KHÔNG nhầm làm SBD!)
     • 3 cột:  1 \t 260101 \t Nguyễn Văn An        (STT + SBD + Họ tên)
     • 3 cột:  260101 \t Nguyễn Văn \t An          (SBD + Họ đệm + Tên)
     • 4 cột:  1 \t 260101 \t Nguyễn Văn \t An     (STT + SBD + Họ đệm + Tên)
     • Ngược:  Nguyễn Văn An \t 260101             (Họ tên + SBD)
     • 1 cột:  Nguyễn Văn An                       (Chỉ có họ tên, có thể tự đánh SBD)
     • Tự bỏ qua nhiều dòng tiêu đề / tiêu ngữ đầu bảng vnEdu / SMAS
     • Phát hiện SBD trùng lặp, dòng thiếu họ tên, chuẩn hóa viết hoa tiếng Việt
     • Tiện ích suy luận khối từ tên lớp, năm học hiện hành & chuẩn hóa tên môn học
   ============================================================ */
import fileSaver from 'file-saver';
import { SUBJECTS } from './subjects.js';

const saveAs = fileSaver?.saveAs || fileSaver;

const HEADER_KEYWORDS = /^(stt|tt|số\s*tt|sbd|số\s*báo\s*danh|mã\s*hs|mã\s*học\s*sinh|mã\s*định\s*danh|họ\s*(và\s*)?tên|họ\s*đệm|họ\s*lót|tên|lớp|ghi\s*chú|email|ngày\s*sinh|giới\s*tính|phái|nơi\s*sinh|điện\s*thoại|sđt)$/i;

const BANNER_LINE_PATTERN = /^(sở\s*(gd|giáo\s*dục)|phòng\s*(gd|giáo\s*dục)|trường\s*(thpt|thcs|tiểu\s*học|pt|liên\s*cấp)|ubnd\s+|cộng\s*hòa\s*xã\s*hội|độc\s*lập\s*[-–]\s*tự\s*do|danh\s*sách\s*(học\s*sinh|lớp|thí\s*sinh)|năm\s*học\s*:?|học\s*k[ỳì]\s*|lớp\s*:\s*|giáo\s*viên\s*(chủ\s*nhiệm|bộ\s*môn))/i;

const GRADE_OPTIONS_LIST = ['12', '11', '10', '9', '8', '7', '6'];

export const CLASS_SUBJECT_OPTIONS = SUBJECTS.map((s) => s.label);
export const CLASS_GRADE_OPTIONS = GRADE_OPTIONS_LIST;

/**
 * Tự động tính năm học mặc định dựa trên thời điểm hiện tại.
 * Từ tháng 7 trở đi là năm học mới (VD: tháng 8/2026 -> "2026 - 2027").
 */
export function getDefaultSchoolYear(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const startYear = month >= 7 ? year : year - 1;
  return `${startYear} - ${startYear + 1}`;
}

/**
 * Sinh danh sách 4 năm học liên tiếp quanh năm học hiện tại.
 */
export function getSchoolYearOptions(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const currentStart = month >= 7 ? year : year - 1;
  return [currentStart - 1, currentStart, currentStart + 1, currentStart + 2].map(
    (y) => `${y} - ${y + 1}`
  );
}

/**
 * Suy luận khối lớp (6–12) từ tên lớp học (VD: "11A5" -> "11", "Lớp 9/2" -> "9", "12 Chuyên Hóa" -> "12").
 */
export function inferGradeFromClassName(className = '') {
  const raw = String(className || '').trim();
  if (!raw) return null;
  // Loại bỏ tiền tố "Lớp " nếu có
  const stripped = raw.replace(/^l[ơớo]p\s+/i, '').trim();
  // Khớp khối 10, 11, 12 ở đầu tên lớp
  const mHigh = stripped.match(/^(1[0-2])(?=\D|$)/);
  if (mHigh) return mHigh[1];
  // Khớp khối 6, 7, 8, 9 ở đầu tên lớp
  const mMid = stripped.match(/^([6-9])(?=\D|$)/);
  if (mMid) return mMid[1];
  // Khớp dạng "Khối 11" ở bất kỳ đâu
  const mWord = raw.match(/kh[ốo]i\s*(1[0-2]|[6-9])(?=\D|$)/i);
  if (mWord) return mWord[1];
  return null;
}

/**
 * Chuẩn hóa tên môn học về đúng nhãn chuẩn trong SUBJECTS (tránh lệch "Toán" vs "Toán học", "Vật lí" vs "Vật lý").
 */
export function normalizeSubjectOption(rawSubject = '', fallback = 'Hóa học') {
  const raw = String(rawSubject || '').trim();
  if (!raw) return fallback;
  const exact = SUBJECTS.find((s) => s.label.toLowerCase() === raw.toLowerCase());
  if (exact) return exact.label;

  const norm = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9& ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const byAlias = SUBJECTS.find(
    (s) =>
      s.id === norm ||
      s.aliases.some((a) => a === norm) ||
      s.label
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd') === norm
  );
  return byAlias ? byAlias.label : raw;
}

/**
 * Chuẩn hóa chuỗi tên tiếng Việt để so sánh ghép tài khoản (bỏ dấu, thường, gom khoảng trắng).
 */
export function normalizeStudentNameKey(name = '') {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Chuẩn hóa viết hoa chữ cái đầu mỗi từ cho Họ và tên tiếng Việt
 * (VD: "NGUYỄN VĂN AN" hoặc "nguyễn văn an" -> "Nguyễn Văn An").
 */
export function formatProperVietnameseName(raw = '') {
  const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((word) => {
      if (!word) return '';
      const lower = word.toLocaleLowerCase('vi-VN');
      return lower.charAt(0).toLocaleUpperCase('vi-VN') + lower.slice(1);
    })
    .join(' ');
}

/**
 * Gợi ý tên lớp tiếp theo thông minh từ các lớp giáo viên đang có (VD có 10A1 -> gợi ý 10A2, 10A3).
 */
export function suggestNextClassNames(existingClasses = [], grade = '10') {
  const existingSet = new Set(
    (existingClasses || []).map((c) => normalizeStudentNameKey(c?.name || ''))
  );
  const suggestions = [];
  const pushUnique = (label) => {
    const k = normalizeStudentNameKey(label);
    if (k && !existingSet.has(k) && !suggestions.includes(label)) {
      suggestions.push(label);
    }
  };

  // Thử tăng số đuôi từ lớp gần nhất cùng khối (VD 10A1 -> 10A2)
  for (const cls of existingClasses || []) {
    const nm = String(cls?.name || '').trim();
    const m = nm.match(/^(\d{1,2}\s*[A-Za-zÀ-ỹ]+)(\d+)$/);
    if (m) {
      const nextNum = Number(m[2]) + 1;
      if (nextNum <= 30) pushUnique(`${m[1]}${nextNum}`);
    }
  }

  const g = String(grade || '10').replace(/\D/g, '') || '10';
  [`${g}A1`, `${g}A2`, `${g}A3`, `${g}B1`, `${g}C1`].forEach(pushUnique);
  return suggestions.slice(0, 5);
}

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
  // STT thường là số nguyên 1..200 không có số 0 dẫn đầu (tránh nhầm "001" hay "01" là STT)
  return /^[1-9]\d{0,2}$/.test(t) && Number(t) >= 1 && Number(t) <= 200;
}

function isHeaderRow(cols) {
  if (!cols || cols.length === 0) return true;
  const nonEmpty = cols.map((c) => String(c || '').trim()).filter(Boolean);
  if (nonEmpty.length === 0) return true;
  const joined = nonEmpty.join(' ').trim();
  if (BANNER_LINE_PATTERN.test(joined)) return true;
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
  // Ưu tiên 5: "260101 Nguyễn Văn An" hoặc "1. Nguyễn Văn An" hoặc "260101 - Nguyễn Văn An"
  const leadingCode = trimmed.match(/^([A-Za-z]{0,3}\d{1,10})\s*[-–.):]?\s+(.+)$/);
  if (leadingCode) {
    return [leadingCode[1].trim(), leadingCode[2].trim()];
  }
  // Ưu tiên 6: "Nguyễn Văn An 260101" hoặc "Nguyễn Văn An HS01"
  // Chỉ tách khi mã cuối có >= 4 chữ số hoặc có tiền tố chữ cái (tránh cắt nhầm số cuối kiểu "Học sinh 10")
  const trailingCode = trimmed.match(/^(.+?)\s+([A-Za-z]{1,3}\d{2,8}|\d{4,10})$/);
  if (trailingCode && /[a-zA-Z\u00C0-\u1EF9]/.test(trailingCode[1])) {
    return [trailingCode[1].trim(), trailingCode[2].trim()];
  }

  return [trimmed];
}

/**
 * Phát hiện xem danh sách 2 cột (cột 0 là số nhỏ, cột 1 là tên) có phải là cặp `STT + Họ tên` hay không,
 * để tránh nhận nhầm STT 1, 2, 3... thành Số báo danh.
 */
function detectSequentialSttColumn(candidateRows) {
  const twoColNumericLeading = candidateRows.filter(
    (r) => r.cols.length === 2 && isPureSmallIndex(r.cols[0]) && !isLikelySbd(r.cols[1])
  );
  if (twoColNumericLeading.length < 2) return false;
  // Nếu đa số các dòng đều có dạng 2 cột [số nhỏ 1..200, chữ]
  if (twoColNumericLeading.length < Math.ceil(candidateRows.length * 0.7)) return false;

  const nums = twoColNumericLeading.map((r) => Number(r.cols[0]));
  // Kiểm tra bắt đầu từ 1 (hoặc 2) và tăng dần đều
  if (nums[0] > 3) return false;
  let consecutiveSteps = 0;
  for (let i = 1; i < nums.length; i += 1) {
    if (nums[i] === nums[i - 1] + 1) consecutiveSteps += 1;
    else if (nums[i] <= nums[i - 1]) return false;
  }
  return consecutiveSteps >= Math.max(1, Math.floor((nums.length - 1) * 0.7));
}

/**
 * Phân tích văn bản giáo viên dán từ Excel thành danh sách
 * `{ students, count, skippedHeaders, detectedSttAsFirstCol, duplicateSbds, missingSbdCount, missingNameCount }`.
 */
export function parseExcelClassRoster(rawText = '') {
  const lines = String(rawText || '').split(/\r?\n/);
  const candidateRows = [];
  let skippedHeaders = 0;
  let seenFirstStudent = false;

  lines.forEach((rawLine, idx) => {
    const cols = splitRowColumns(rawLine);
    if (cols.length === 0) return;

    // Bỏ qua tiêu ngữ / tiêu đề bảng ở đầu file (tối đa 8 dòng đầu trước khi gặp dòng HS đầu tiên)
    if ((!seenFirstStudent && idx <= 8 && isHeaderRow(cols)) || (idx <= 2 && isHeaderRow(cols))) {
      skippedHeaders += 1;
      return;
    }

    seenFirstStudent = true;
    candidateRows.push({ idx, cols });
  });

  const detectedSttAsFirstCol = detectSequentialSttColumn(candidateRows);
  const students = [];

  candidateRows.forEach(({ idx, cols }) => {
    let sbd = '';
    let name = '';
    let email = '';

    if (cols.length === 1) {
      if (isLikelySbd(cols[0])) {
        sbd = cols[0];
      } else {
        name = cleanName(cols[0]);
      }
    } else if (cols.length === 2) {
      const [c0, c1] = cols;
      if (detectedSttAsFirstCol && isPureSmallIndex(c0) && !isLikelySbd(c1)) {
        // Cột 0 là STT (1, 2, 3...) -> bỏ qua STT, chỉ giữ Họ tên
        name = cleanName(c1);
      } else if (isLikelySbd(c0) && !isLikelySbd(c1)) {
        sbd = c0;
        name = cleanName(c1);
      } else if (!isLikelySbd(c0) && isLikelySbd(c1)) {
        name = cleanName(c0);
        sbd = c1;
      } else if (isLikelySbd(c0)) {
        sbd = c0;
        name = cleanName(c1);
      } else if (/@/.test(c1)) {
        name = cleanName(c0);
        email = c1.trim();
      } else {
        // 2 cột đều là chữ (VD: "Nguyễn Văn" | "An")
        name = cleanName(`${c0} ${c1}`);
      }
    } else {
      // 3+ cột: STT + SBD + Họ tên, SBD + Họ đệm + Tên, STT + SBD + Họ đệm + Tên, STT + Họ đệm + Tên...
      let start = 0;
      if (isPureSmallIndex(cols[0]) && isLikelySbd(cols[1])) {
        // Cột 0 là STT, cột 1 là SBD
        sbd = cols[1];
        start = 2;
      } else if (isPureSmallIndex(cols[0]) && !isLikelySbd(cols[1])) {
        // Cột 0 là STT, cột 1 trở đi là họ tên
        start = 1;
      } else if (isLikelySbd(cols[0])) {
        sbd = cols[0];
        start = 1;
      }

      const remaining = cols.slice(start);
      // Nếu có email ở cuối, tách riêng để giữ lại
      const emailIdx = remaining.findIndex((part) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part));
      if (emailIdx >= 0) {
        email = remaining[emailIdx].trim();
      }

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
      email,
      duplicateSbd: false,
      missingSbd: !sbd.trim(),
      missingName: !name,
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
    detectedSttAsFirstCol,
    duplicateSbds,
    missingSbdCount: students.filter((s) => s.missingSbd).length,
    missingNameCount: students.filter((s) => s.missingName).length,
  };
}

/**
 * Tự động đánh SBD 6 chữ số chuẩn phiếu OMR cho danh sách học sinh hiện tại.
 * - <= 99 học sinh: YY + GG + NN (VD: 261001..261045)
 * - >= 100 học sinh: YY + G(1 số) + NNN (VD: 260001..260150) để luôn giữ đúng 6 chữ số OMR.
 * - Khi `fixDuplicates = true`: tự cấp lại SBD mới cho các dòng bị trùng SBD.
 */
export function buildAutoSbdText(
  students = [],
  { grade = '10', yearPrefix = '', fixDuplicates = true } = {}
) {
  const yr = (yearPrefix || String(new Date().getFullYear()).slice(-2)).replace(/\D/g, '').padStart(2, '0').slice(-2);
  const gDigits = String(grade || '10').replace(/\D/g, '').padStart(2, '0').slice(-2);
  const need3Seq = students.length >= 100;
  const used = new Set();
  let seq = 1;

  const makeNextSbd = () => {
    while (true) {
      const candidate = need3Seq
        ? `${yr}${gDigits.slice(-1)}${String(seq).padStart(3, '0')}`
        : `${yr}${gDigits}${String(seq).padStart(2, '0')}`;
      seq += 1;
      if (!used.has(candidate)) return candidate;
    }
  };

  return students
    .map((st) => {
      let sbd = st.sbd && (!fixDuplicates || !used.has(st.sbd)) ? st.sbd : '';
      if (!sbd || used.has(sbd)) {
        sbd = makeNextSbd();
      }
      used.add(sbd);
      const parts = [sbd, st.name || ''];
      if (st.email) parts.push(st.email);
      return parts.join('\t').trimEnd();
    })
    .join('\n');
}

/**
 * Chuẩn hóa viết hoa Họ và tên cho toàn bộ danh sách hiện tại mà vẫn giữ nguyên SBD & email.
 */
export function buildFormattedNamesText(students = []) {
  return (students || [])
    .map((st) => {
      const formatted = formatProperVietnameseName(st.name || '');
      const parts = [];
      if (st.sbd) parts.push(st.sbd);
      parts.push(formatted);
      if (st.email) parts.push(st.email);
      return parts.join('\t').trimEnd();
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
        email: st.email ? String(st.email).trim() : (sbd ? `SBD: ${sbd}` : ''),
        source: 'excel_roster',
        joinedAt: now,
      };
    });
}

/**
 * Đọc trực tiếp file Excel (.xlsx) hoặc CSV/TXT (.csv/.txt) thành văn bản `SBD\tHọ và tên`
 * để đổ vào khung "Copy từ Excel dán vào".
 */
export async function readClassRosterExcelFile(file) {
  if (!file) throw new Error('Vui lòng chọn file Excel (.xlsx hoặc .csv).');
  const fileName = String(file.name || '').toLowerCase();

  if (fileName.endsWith('.xls') && !fileName.endsWith('.xlsx')) {
    throw new Error('File định dạng .xls cũ chưa được hỗ trợ. Vui lòng mở bằng Excel và chọn "Save As (.xlsx)" hoặc copy-paste trực tiếp.');
  }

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
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const yr = String(new Date().getFullYear()).slice(-2);
  const sampleRows = [
    [`${yr}0101`, 'Nguyễn Văn An'],
    [`${yr}0102`, 'Trần Thị Bình'],
    [`${yr}0103`, 'Lê Minh Châu'],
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
