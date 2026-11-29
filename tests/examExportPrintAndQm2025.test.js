import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import {
  chooseOptionLayout,
  splitTextAndMarkdownTables,
  formatShortAnswerVn,
  buildQm2025AnswerRows,
  buildQm2025AnswerWorkbookBlob,
  buildExamDocBlob,
  buildAnswerKeyBundleDocBlob,
  buildBundleZipBlob,
} from '../src/lib/examExport.js';

const SAMPLE_QUESTIONS = [
  {
    type: 'single_choice',
    level: 'NB',
    q: 'Bốn nguyên tố chính chiếm khoảng 96,3% khối lượng chất khô là',
    options: ['C, H, O, N.', 'C, H, O, P.', 'C, H, O, Ca.', 'C, N, P, K.'],
    correct: 0,
    explain: 'C, H, O, N là 4 nguyên tố đại lượng chính cấu tạo nên các đại phân tử hữu cơ.',
  },
  {
    type: 'single_choice',
    level: 'NB',
    q: 'Liên kết hóa học nối giữa các amino acid trong chuỗi polypeptide là',
    options: [
      'liên kết glycosidic.',
      'liên kết peptide.',
      'liên kết phosphodiester.',
      'liên kết hydrogen.',
    ],
    correct: 1,
    explain: 'Các amino acid nối với nhau bằng liên kết peptide.',
  },
  {
    type: 'single_choice',
    level: 'TH',
    q: 'Đặc điểm chung nổi bật nhất của tất cả các phân tử lipid là',
    options: [
      'được cấu tạo theo nguyên tắc đa phân từ các nucleotide.',
      'có tính kị nước, không tan trong nước nhưng tan trong dung môi hữu cơ.',
      'luôn chứa liên kết peptide phân cực ở mạch chính.',
      'chỉ có ở tế bào động vật, hoàn toàn không có ở tế bào thực vật.',
    ],
    correct: 1,
    explain: 'Lipid có đặc trưng chung là tính kị nước.',
  },
  {
    type: 'true_false',
    level: 'TH',
    q: 'Nghiên cứu về cấu trúc và nguyên tắc ghép cặp của DNA:',
    statements: [
      { text: 'Hai chuỗi polynucleotide của phân tử DNA xoắn kép chạy ngược chiều nhau.', answer: true },
      { text: 'Liên kết nối giữa các nucleotide trên cùng một mạch đơn là liên kết hydrogen.', answer: false },
      { text: 'Một phân tử DNA sợi kép có tỉ lệ nucleotide (A+G)/(T+C) = 1.', answer: true },
      { text: 'Phân tử DNA có tỉ lệ (G+C)/(A+T) càng cao thì nhiệt độ nóng chảy càng thấp.', answer: false },
    ],
    explain: 'Ý a, c đúng; ý b sai (liên kết phosphodiester); ý d sai (nhiệt độ nóng chảy càng cao).',
  },
  {
    type: 'short_answer',
    level: 'VD',
    q:
      'Một phân tử nucleic acid mạch kép có tỉ lệ từng loại base:\n' +
      '|  | A | T | G | C |\n' +
      '| Mạch 1 | 0,28 | 0,12 | - | - |\n' +
      '| Mạch 2 | - | - | 0,38 | - |\n' +
      'Theo lí thuyết, cytosine (C) ở mạch 2 chiếm tỉ lệ bao nhiêu?',
    answer: '0.22',
    explain: 'Trên mạch 2: A2 = T1 = 0,12; T2 = A1 = 0,28; G2 = 0,38 => C2 = 1 - 0,78 = 0,22.',
  },
  {
    type: 'short_answer',
    level: 'VD',
    q: 'Một phân tử DNA sợi kép dài 5100Ao có 600 nucleotide loại A. Tổng số liên kết hydrogen là bao nhiêu?',
    answer: '3900',
  },
];

describe('examExport — Word A4 print layout, QM 2025 Excel & ELEC AI ZIP bundle', () => {
  it('chooseOptionLayout chọn đúng 4 cột / 2 cột / 1 cột theo độ dài phương án', () => {
    expect(chooseOptionLayout(['C, H, O, N.', 'C, H, O, P.', 'C, H, O, Ca.', 'C, N, P, K.'])).toBe(4);
    expect(
      chooseOptionLayout([
        'liên kết glycosidic.',
        'liên kết peptide.',
        'liên kết phosphodiester.',
        'liên kết hydrogen.',
      ]),
    ).toBe(2);
    expect(
      chooseOptionLayout([
        'được cấu tạo theo nguyên tắc đa phân từ các nucleotide.',
        'có tính kị nước, không tan trong nước nhưng tan trong dung môi hữu cơ.',
        'luôn chứa liên kết peptide phân cực.',
        'chỉ có ở tế bào động vật.',
      ]),
    ).toBe(1);
    // Có ảnh phương án hoặc xuống dòng -> luôn 1 cột
    expect(chooseOptionLayout(['A1', 'B1', 'C1', 'D1'], ['data:image/png;base64,xxx', null, null, null])).toBe(1);
    expect(chooseOptionLayout(['Dòng 1\nDòng 2', 'B', 'C', 'D'])).toBe(1);
  });

  it('splitTextAndMarkdownTables tách bảng Markdown trong câu hỏi thành block table chuẩn', () => {
    const blocks = splitTextAndMarkdownTables(SAMPLE_QUESTIONS[4].q);
    expect(blocks.map((b) => b.type)).toEqual(['text', 'table', 'text']);
    expect(blocks[1].rows).toHaveLength(3);
    expect(blocks[1].rows[0]).toEqual(['', 'A', 'T', 'G', 'C']);
    expect(blocks[1].rows[1]).toEqual(['Mạch 1', '0,28', '0,12', '-', '-']);
  });

  it('formatShortAnswerVn chuẩn hóa dấu phẩy thập phân kiểu Việt Nam', () => {
    expect(formatShortAnswerVn('0.22')).toBe('0,22');
    expect(formatShortAnswerVn('-12.5')).toBe('-12,5');
    expect(formatShortAnswerVn('3900')).toBe('3900');
    expect(formatShortAnswerVn('0,22')).toBe('0,22');
  });

  it('buildExamDocBlob xuất Word chuẩn Times New Roman 12pt, khổ A4, Tab Stops 4/2/1 cột, bảng thật & Footer Trang X/Y', async () => {
    const blob = await buildExamDocBlob({
      examTitle: 'Giữa Kì I',
      subject: 'Sinh học',
      grade: '10',
      duration: 45,
      code: '1101',
      questions: SAMPLE_QUESTIONS,
      includeAnswers: false,
      headerInfo: {
        deptName: 'Sở GDĐT Hưng Yên',
        schoolName: 'THPT Đông Thụy Anh',
        examName: 'Giữa Kì I',
        subject: 'Sinh học',
        grade: '10',
        schoolYear: '2026 - 2027',
        duration: 45,
      },
    });

    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const docXml = await zip.file('word/document.xml').async('string');
    const stylesXml = await zip.file('word/styles.xml').async('string');
    const footerFile = Object.keys(zip.files).find((k) => /^word\/footer\d+\.xml$/.test(k));
    expect(footerFile).toBeTruthy();
    const footerXml = await zip.file(footerFile).async('string');

    // Font Times New Roman & A4 size + left binding margin 1134
    expect(stylesXml).toContain('Times New Roman');
    expect(docXml).toContain('w:w="11906"');
    expect(docXml).toContain('w:h="16838"');
    expect(docXml).toContain('w:left="1134"');

    // Header 2 bảng + Mã đề + tự động đếm trang
    expect(docXml).toContain('SỞ GDĐT HƯNG YÊN');
    expect(docXml).toContain('THPT ĐÔNG THỤY ANH');
    expect(docXml).toContain('MÃ ĐỀ THI: 1101');
    expect(docXml).toContain('NUMPAGES');

    // Footer có Mã đề + PAGE / NUMPAGES
    expect(footerXml).toContain('Mã đề 1101');
    expect(footerXml).toContain('PAGE');
    expect(footerXml).toContain('NUMPAGES');

    // Tab Stops cho cả 4 cột (2735, 7639) và 2 cột (5187)
    expect(docXml).toContain('w:pos="2735"');
    expect(docXml).toContain('w:pos="7639"');
    expect(docXml).toContain('w:pos="5187"');

    // Bảng câu hỏi Phần III render thành Word table thật (không bị in ký tự | thô)
    expect(docXml).toContain('Mạch 1');
    expect(docXml).toContain('0,28');
    expect(docXml).not.toContain('| Mạch 1 |');

    // Bản in sạch cho học sinh: có ------ HẾT ------ và không lộ hướng dẫn chấm
    expect(docXml).toContain('------ HẾT ------');
    expect(docXml).not.toContain('HƯỚNG DẪN CHẤM CHI TIẾT');
  });

  it('buildQm2025AnswerWorkbookBlob tạo file Excel 81 cột chuẩn app QM 2025 (Đề\\câu, 1..40, 1a..8d, 1..8)', async () => {
    const versions = [
      { code: '1101', questions: SAMPLE_QUESTIONS },
      { code: '1102', questions: [...SAMPLE_QUESTIONS].reverse() },
    ];

    const { headers, rows } = buildQm2025AnswerRows(versions, SAMPLE_QUESTIONS);
    expect(headers).toHaveLength(81);
    expect(headers[0]).toBe('Đề\\câu');
    expect(headers[1]).toBe('1');
    expect(headers[40]).toBe('40');
    expect(headers[41]).toBe('1a');
    expect(headers[72]).toBe('8d');
    expect(headers[73]).toBe('1');
    expect(headers[80]).toBe('8');

    // Dòng 0 = đề gốc 0000, tiếp theo 1101, 1102
    expect(rows).toHaveLength(3);
    expect(rows[0][0]).toBe('0000');
    expect(rows[0][1]).toBe('A');
    expect(rows[0][2]).toBe('B');
    expect(rows[0][3]).toBe('B');
    expect(rows[0][41]).toBe('D');
    expect(rows[0][42]).toBe('S');
    expect(rows[0][43]).toBe('D');
    expect(rows[0][44]).toBe('S');
    expect(rows[0][73]).toBe('0,22');
    expect(rows[0][74]).toBe('3900');

    const blob = await buildQm2025AnswerWorkbookBlob({
      versions,
      originalQuestions: SAMPLE_QUESTIONS,
      examTitle: 'Giữa Kì I Sinh học 10',
      subject: 'Sinh học',
      grade: '10',
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    expect(wb.worksheets[0].name).toBe('Sheet1');
    expect(wb.worksheets[0].columnCount).toBe(81);
    expect(wb.worksheets[0].getCell('A1').value).toBe('Đề\\câu');
    expect(wb.worksheets[0].getCell('A2').value).toBe('0000');
    expect(wb.worksheets[0].getCell('B2').value).toBe('A');
    expect(wb.worksheets[0].getCell('AP2').value).toBe('D');
    expect(wb.worksheets[0].getCell('AQ2').value).toBe('S');
    expect(wb.worksheets[0].getCell('BV2').value).toBe('0,22');
    expect(wb.worksheets[0].getCell('BW2').value).toBe('3900');
  });

  it('buildBundleZipBlob đóng gói trọn bộ ELEC AI (De_goc, Ma_de sạch, Đáp án riêng, Excel QM 2025, Ma trận, OMR A4) không lẫn file YoungMix', async () => {
    const versions = [
      { code: '1101', questions: SAMPLE_QUESTIONS },
      { code: '1102', questions: SAMPLE_QUESTIONS },
    ];

    const { zipBlob, filename } = await buildBundleZipBlob({
      examTitle: 'Giữa Kì I Sinh học 10',
      subject: 'Sinh học',
      grade: '10',
      schoolName: 'THPT Đông Thụy Anh',
      deptName: 'Sở GDĐT Hưng Yên',
      schoolYear: '2026 - 2027',
      duration: 45,
      versions,
      originalQuestions: SAMPLE_QUESTIONS,
    });

    expect(filename).toContain('Goi-Ky-Thi-ELEC-AI');
    const zip = await JSZip.loadAsync(await zipBlob.arrayBuffer());
    const entries = Object.keys(zip.files);

    expect(entries).toContain('De_goc.docx');
    expect(entries).toContain('Ma_de_1101.docx');
    expect(entries).toContain('Ma_de_1102.docx');
    expect(entries).toContain('Dap_an_va_Loi_giai_Chi_tiet.docx');
    expect(entries).toContain('Dap_an_excel_app_QM_2025.xlsx');
    expect(entries).toContain('Khung-Ma-Tran-Dac-Ta.docx');
    expect(entries).toContain('Phieu_Tra_Loi_OMR_A4_ELEC.html');

    // Không chứa file HTML quảng cáo YoungTest / YoungMix
    expect(entries.some((f) => /youngtest|youngmix|qrcode/i.test(f))).toBe(false);

    // Ma_de_1101.docx là đề sạch để phát cho học sinh
    const ma1101Zip = await JSZip.loadAsync(await zip.file('Ma_de_1101.docx').async('arraybuffer'));
    const ma1101Xml = await ma1101Zip.file('word/document.xml').async('string');
    expect(ma1101Xml).toContain('MÃ ĐỀ THI: 1101');
    expect(ma1101Xml).not.toContain('HƯỚNG DẪN CHẤM CHI TIẾT');

    // File đáp án tách riêng chứa đủ bảng đáp án tất cả mã đề & lời giải chi tiết
    const ansZip = await JSZip.loadAsync(await zip.file('Dap_an_va_Loi_giai_Chi_tiet.docx').async('arraybuffer'));
    const ansXml = await ansZip.file('word/document.xml').async('string');
    expect(ansXml).toContain('MÃ ĐỀ 0000');
    expect(ansXml).toContain('MÃ ĐỀ 1101');
    expect(ansXml).toContain('MÃ ĐỀ 1102');
    expect(ansXml).toContain('Lời giải chi tiết');

    // BuildAnswerKeyBundleDocBlob độc lập hoạt động chuẩn
    const standaloneAns = await buildAnswerKeyBundleDocBlob({
      examTitle: 'Giữa Kì I',
      subject: 'Sinh học',
      grade: '10',
      versions,
      originalQuestions: SAMPLE_QUESTIONS,
    });
    expect(standaloneAns.size).toBeGreaterThan(2000);
  });
});
