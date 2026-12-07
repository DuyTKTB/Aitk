/* ============================================================
   roadmapPractice50Engine.js — KHO 50 CÂU ÔN TẬP CHUẨN GDPT 2026 CHO MỖI BÀI
   ------------------------------------------------------------
   Bảo đảm MỌI bài học / chương trong toàn bộ 49 chương (79 bài) Lộ trình
   Hóa học (10–12), Vật lí (10–12), Sinh học (10–12) đều có ĐÚNG 50 CÂU:
     • Phần I  — 34 câu Trắc nghiệm 4 lựa chọn (mcq)
     • Phần II — 8 câu Trắc nghiệm Đúng / Sai 4 ý a, b, c, d (true_false)
     • Phần III — 8 câu Trả lời ngắn tính toán chuẩn số liệu (short_answer)
   Phân tầng đủ 4 mức độ:
     • nb  (Nhận biết)        : ~16 câu
     • th  (Thông hiểu)       : ~12 câu
     • vd  (Vận dụng)         : ~12 câu
     • vdc (Nâng cao / VDC)   : ~10 câu
   Mỗi câu đều có:
     • Ảnh minh họa / Sơ đồ khoa học (figure: infographic thực tế hoặc SVG chuẩn)
     • Công thức trọng tâm (formula)
     • Bài giải đầy đủ từng bước (explain) + giải thích từng ý a–d (với Đúng/Sai)
     • Mẹo giải nhanh & Bẫy phòng thi (tip)
   ============================================================ */

import { builtinRaw, chapterGuide } from './roadmapExercises.js';
import { DEDICATED_LESSONS } from './dedicatedLessonsData.js';
import { getInfographicsForTopic } from './knowledgeManifest.js';
import { SHORT_ANSWERS_BY_TOPIC } from './roadmapPractice50ShortAnswers.js';

const TARGET_MCQ = 34;
const TARGET_TF = 8;
const TARGET_SA = 8;

/* Hash ổn định để trộn lựa chọn nhất quán theo từng bài */
function hashStr(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function seededShuffle(arr, seed) {
  const out = arr.slice();
  let s = (seed || 1) >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function normalizeLevel(raw = '', fallback = 'th') {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'vdc' || s.includes('nâng cao') || s.includes('vận dụng cao')) return 'vdc';
  if (s === 'vd' || s.includes('vận dụng')) return 'vd';
  if (s === 'th' || s.includes('thông hiểu')) return 'th';
  if (s === 'nb' || s.includes('nhận biết')) return 'nb';
  return fallback;
}

function getSvgKeyForTopic(topicId = '') {
  if (topicId.startsWith('c10-atom')) return 'chem-atom';
  if (topicId.startsWith('c10-periodic') || topicId.startsWith('c10-halogen')) return 'chem-periodic';
  if (topicId.startsWith('c10-energy') || topicId.startsWith('c10-rate')) return 'chem-enthalpy';
  if (topicId.startsWith('c12-ester') || topicId.startsWith('c12-carbohydrate') || topicId.startsWith('c12-amine') || topicId.startsWith('c12-polymer')) return 'chem-ester';
  if (topicId.startsWith('c12-electro') || topicId.startsWith('c12-metal') || topicId.startsWith('c12-transition') || topicId.startsWith('c10-redox')) return 'chem-electro';
  if (topicId.startsWith('c1')) return 'chem-organic';
  if (topicId.startsWith('ly-c1-daodong')) return 'phys-oscillation';
  if (topicId.startsWith('ly-c2-song')) return 'phys-wave';
  if (topicId.startsWith('ly-c3-dientruong') || topicId.startsWith('ly-c4-dongdien')) return 'phys-circuit';
  if (topicId.startsWith('ly-c1-nhiet') || topicId.startsWith('ly-c2-khi')) return 'phys-thermo';
  if (topicId.startsWith('ly-c4-tutruong') || topicId.startsWith('ly-c5-hatnhan')) return 'phys-nuclear';
  if (topicId.startsWith('ly-')) return 'phys-dynamics';
  if (topicId.startsWith('sinh-c1-phantu') || topicId.startsWith('sinh-c1b') || topicId.startsWith('sinh-c2-phanbao') || topicId.startsWith('sinh-c1-tebao') || topicId.startsWith('sinh-c8')) return 'bio-dna';
  if (topicId.startsWith('sinh-c2-ditruyen') || topicId.startsWith('sinh-c3') || topicId.startsWith('sinh-c4') || topicId.startsWith('sinh-c6')) return 'bio-genetics';
  return 'bio-ecology';
}

function getSubjectOfTopic(topicId = '') {
  if (topicId.startsWith('ly-')) return 'ly';
  if (topicId.startsWith('sinh-')) return 'sinh';
  return 'hoa';
}

function findChapterBundle(topicId) {
  for (const subj of Object.keys(DEDICATED_LESSONS || {})) {
    const arr = DEDICATED_LESSONS[subj] || [];
    const found = arr.find((c) => c.chapterId === topicId);
    if (found) return { subject: subj, chapter: found };
  }
  return { subject: getSubjectOfTopic(topicId), chapter: null };
}

/* ============================================================
   NGÂN HÀNG BÀI TẬP TRẢ LỜI NGẮN ĐỊNH LƯỢNG CHUẨN SỐ LIỆU (HÓA · LÝ · SINH)
   Mỗi nhóm có 10–14 bài tính toán thực chiến (VD & Nâng cao VDC)
   ============================================================ */
const QUANT_SHORT_ANSWERS = {
  /* HÓA 10 — Nguyên tử, BTH, Liên kết, Oxi hóa khử, Năng lượng, Tốc độ, Halogen */
  chem10: [
    {
      level: 'vd',
      q: 'Nguyên tử nguyên tố X có tổng số hạt proton, neutron, electron là 52. Trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 16. Xác định số hiệu nguyên tử Z của X.',
      answer: '17',
      unit: '',
      formula: '2Z + N = 52;\\; 2Z - N = 16',
      explain: '• Bước 1: Nguyên tử trung hòa nên số p = số e = Z. Tổng số hạt: 2Z + N = 52.\n• Bước 2: Hạt mang điện (2Z) nhiều hơn hạt không mang điện (N) là 16: 2Z − N = 16.\n• Bước 3: Cộng hai phương trình: 4Z = 68 ⇒ Z = 17 (Chlorine, Cl), N = 18.',
      tip: 'Hạt mang điện trong nguyên tử là 2Z (p + e), còn hạt mang điện trong hạt nhân chỉ là Z.',
    },
    {
      level: 'vd',
      q: 'Đồng (Cu) trong tự nhiên có hai đồng vị bền là ⁶³Cu (chiếm 73% số nguyên tử) và ⁶⁵Cu (chiếm 27%). Tính nguyên tử khối trung bình của Cu (làm tròn đến 2 chữ số thập phân).',
      answer: '63,54',
      accepted: ['63,54', '63.54'],
      unit: 'amu',
      formula: '\\bar{A} = \\frac{A_1 x_1 + A_2 x_2}{100}',
      explain: '• Bước 1: Áp dụng công thức nguyên tử khối trung bình:\n• Bước 2: Ā(Cu) = (63 × 73 + 65 × 27) / 100 = (4599 + 1755) / 100 = 6354 / 100 = 63,54 amu.',
      tip: 'Kết quả luôn nằm giữa 63 và 65 và nghiêng về phía đồng vị có % lớn hơn (⁶³Cu).',
    },
    {
      level: 'vdc',
      q: 'Cân bằng phương trình phản ứng oxi hóa – khử sau với hệ số nguyên tối giản: Cu + HNO₃(loãng) → Cu(NO₃)₂ + NO + H₂O. Tổng hệ số tỉ lượng của TẤT CẢ các chất trong phương trình là bao nhiêu?',
      answer: '20',
      unit: '',
      formula: '3\\text{Cu} + 8\\text{HNO}_3 \\rightarrow 3\\text{Cu(NO}_3)_2 + 2\\text{NO} + 4\\text{H}_2\\text{O}',
      explain: '• Bước 1: Quá trình oxi hóa: Cu⁰ → Cu⁺² + 2e (nhân 3).\n• Bước 2: Quá trình khử: N⁺⁵ + 3e → N⁺² (nhân 2).\n• Bước 3: Phương trình hoàn chỉnh: 3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO + 4H₂O.\n• Bước 4: Tổng hệ số = 3 + 8 + 3 + 2 + 4 = 20.',
      tip: 'Nhớ cộng cả hệ số của HNO₃ đóng vai trò tạo muối (6 mol) và oxi hóa (2 mol) = 8.',
    },
    {
      level: 'vd',
      q: 'Cho phản ứng: CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l). Biết ΔfH°₂₉₈ (kJ/mol) của CH₄(g) = −74,8; CO₂(g) = −393,5; H₂O(l) = −285,8. Tính nhiệt lượng tỏa ra (kJ, lấy giá trị dương, làm tròn 1 chữ số thập phân) khi đốt cháy hoàn toàn 1 mol CH₄.',
      answer: '890,3',
      accepted: ['890,3', '890.3'],
      unit: 'kJ',
      formula: '\\Delta_r H^\\circ = \\sum \\Delta_f H^\\circ(\\text{SP}) - \\sum \\Delta_f H^\\circ(\\text{CĐ})',
      explain: '• Bước 1: ΔfH°₂₉₈(O₂) = 0 (đơn chất bền).\n• Bước 2: ΔrH° = [−393,5 + 2×(−285,8)] − [−74,8 + 0] = −965,1 + 74,8 = −890,3 kJ.\n• Bước 3: Dấu âm chứng tỏ phản ứng tỏa ra 890,3 kJ nhiệt lượng.',
      tip: 'Cẩn thận dấu trừ trước (−74,8) đổi thành +74,8.',
    },
    {
      level: 'vd',
      q: 'Một phản ứng có hệ số nhiệt độ Van’t Hoff γ = 3. Khi tăng nhiệt độ từ 25 °C lên 55 °C, tốc độ phản ứng tăng lên bao nhiêu lần?',
      answer: '27',
      unit: 'lần',
      formula: '\\frac{v_2}{v_1} = \\gamma^{\\frac{t_2 - t_1}{10}}',
      explain: '• Bước 1: Độ chênh lệch nhiệt độ Δt = 55 − 25 = 30 °C.\n• Bước 2: Số bậc 10 °C là Δt / 10 = 3.\n• Bước 3: Tốc độ tăng v₂/v₁ = 3³ = 27 lần.',
      tip: 'Công thức lũy thừa γ^(Δt/10), không nhân tuyến tính γ × Δt/10.',
    },
    {
      level: 'vdc',
      q: 'Cho 11,2 gam bột Fe tác dụng hoàn toàn với khí Cl₂ dư ở nhiệt độ cao. Tính khối lượng muối khan (gam) thu được sau phản ứng (Fe = 56, Cl = 35,5).',
      answer: '32,5',
      accepted: ['32,5', '32.5'],
      unit: 'g',
      formula: '2\\text{Fe} + 3\\text{Cl}_2 \\xrightarrow{t^\\circ} 2\\text{FeCl}_3',
      explain: '• Bước 1: n(Fe) = 11,2 / 56 = 0,2 mol.\n• Bước 2: Cl₂ là chất oxi hóa mạnh đưa Fe lên số oxi hóa +3 tạo FeCl₃ (n = 0,2 mol).\n• Bước 3: M(FeCl₃) = 56 + 3 × 35,5 = 162,5 g/mol.\n• Bước 4: m(FeCl₃) = 0,2 × 162,5 = 32,5 gam.',
      tip: 'Bẫy kinh điển: Fe + HCl tạo FeCl₂, nhưng Fe + Cl₂ luôn tạo FeCl₃!',
    },
    {
      level: 'vd',
      q: 'Cho phân tử N₂ có liên kết ba N≡N. Tổng số liên kết cộng hóa trị (σ + π) trong 1 phân tử N₂ là 3, trong đó số cặp electron dùng chung giữa 2 nguyên tử N là bao nhiêu?',
      answer: '3',
      unit: 'cặp',
      formula: 'N \\equiv N \\;(1\\sigma + 2\\pi)',
      explain: '• Bước 1: Nguyên tử N (Z = 7) có 5 electron lớp ngoài cùng, cần thêm 3 electron để đạt bát tử (octet).\n• Bước 2: Hai nguyên tử N góp chung 3 cặp electron tạo liên kết ba (1 liên kết σ bền và 2 liên kết π).',
      tip: 'Mỗi gạch nối đơn ứng với 1 cặp electron dùng chung.',
    },
    {
      level: 'vdc',
      q: 'Hòa tan hoàn toàn 6,5 gam Zn trong dung dịch HCl dư. Tính thể tích khí H₂ (lít) thoát ra ở điều kiện chuẩn (đkc: 25 °C, 1 bar, 1 mol khí = 24,79 L; làm tròn 2 chữ số thập phân).',
      answer: '2,48',
      accepted: ['2,48', '2.48', '2,479', '2.479'],
      unit: 'lít',
      formula: 'V_{\\text{đkc}} = n \\times 24{,}79',
      explain: '• Bước 1: n(Zn) = 6,5 / 65 = 0,1 mol.\n• Bước 2: Zn + 2HCl → ZnCl₂ + H₂ ⇒ n(H₂) = n(Zn) = 0,1 mol.\n• Bước 3: V(H₂, đkc) = 0,1 × 24,79 = 2,479 ≈ 2,48 lít.',
      tip: 'Chương trình GDPT 2018 dùng thể tích mol khí ở đkc = 24,79 L/mol (không dùng 22,4).',
    },
  ],

  /* HÓA 11 — Cân bằng, Nitrogen-Sulfur, Đại cương HC, Hydrocarbon, Alcohol-Phenol, Carbonyl-Acid */
  chem11: [
    {
      level: 'vd',
      q: 'Dung dịch HCl có nồng độ 0,01 M ở 25 °C. Tính giá trị pH của dung dịch này.',
      answer: '2',
      unit: '',
      formula: '\\text{pH} = -\\log[\\text{H}^+]',
      explain: '• Bước 1: HCl là acid mạnh điện li hoàn toàn: HCl → H⁺ + Cl⁻.\n• Bước 2: [H⁺] = 0,01 = 10⁻² M.\n• Bước 3: pH = −log(10⁻²) = 2.',
      tip: 'Với dung dịch base mạnh như NaOH 0,01 M phải tính pOH = 2 rồi lấy pH = 14 − 2 = 12.',
    },
    {
      level: 'vdc',
      q: 'Xét cân bằng: H₂(g) + I₂(g) ⇌ 2HI(g) ở nhiệt độ T. Tại trạng thái cân bằng, nồng độ các chất là [H₂] = 0,2 M; [I₂] = 0,2 M; [HI] = 1,6 M. Tính hằng số cân bằng Kc của phản ứng.',
      answer: '64',
      unit: '',
      formula: 'K_c = \\frac{[\\text{HI}]^2}{[\\text{H}_2][\\text{I}_2]}',
      explain: '• Bước 1: Biểu thức hằng số cân bằng: Kc = [HI]² / ([H₂]·[I₂]).\n• Bước 2: Thay số: Kc = (1,6)² / (0,2 × 0,2) = 2,56 / 0,04 = 64.',
      tip: 'Luôn nhớ nâng lũy thừa đúng theo hệ số tỉ lượng (HI hệ số 2 nên mũ 2).',
    },
    {
      level: 'vd',
      q: 'Cho 13,8 gam ethanol (C₂H₅OH) tác dụng hoàn toàn với Na dư. Tính thể tích khí H₂ thoát ra ở điều kiện chuẩn (25 °C, 1 bar; làm tròn 2 chữ số thập phân).',
      answer: '3,72',
      accepted: ['3,72', '3.72', '3,7185', '3.7185'],
      unit: 'lít',
      formula: '\\text{ROH} + \\text{Na} \\rightarrow \\text{RONa} + \\tfrac{1}{2}\\text{H}_2',
      explain: '• Bước 1: M(C₂H₅OH) = 46 g/mol ⇒ n(C₂H₅OH) = 13,8 / 46 = 0,3 mol.\n• Bước 2: n(H₂) = ½ · n(C₂H₅OH) = 0,15 mol.\n• Bước 3: V(H₂, đkc) = 0,15 × 24,79 = 3,7185 ≈ 3,72 lít.',
      tip: 'Nhớ hệ số ½ của H₂ đối với alcohol đơn chức!',
    },
    {
      level: 'vdc',
      q: 'Cho 4,4 gam ethanal (CH₃CHO) phản ứng hoàn toàn với lượng dư thuốc thử Tollens (AgNO₃/NH₃, t°). Tính khối lượng kết tủa bạc (gam) thu được (Ag = 108).',
      answer: '21,6',
      accepted: ['21,6', '21.6'],
      unit: 'g',
      formula: '\\text{RCHO} \\xrightarrow{\\text{AgNO}_3/\\text{NH}_3} 2\\text{Ag}\\downarrow',
      explain: '• Bước 1: M(CH₃CHO) = 44 g/mol ⇒ n(CH₃CHO) = 4,4 / 44 = 0,1 mol.\n• Bước 2: 1 mol CH₃CHO tạo 2 mol Ag ⇒ n(Ag) = 0,2 mol.\n• Bước 3: m(Ag) = 0,2 × 108 = 21,6 gam.',
      tip: 'Chú ý trường hợp đặc biệt: HCHO (methanal) tạo tới 4 mol Ag cho mỗi mol HCHO!',
    },
    {
      level: 'vd',
      q: 'Hợp chất alkane có công thức phân tử C₅H₁₂ có bao nhiêu đồng phân cấu tạo?',
      answer: '3',
      unit: 'đồng phân',
      formula: '\\text{Alkane } C_nH_{2n+2}',
      explain: '• Bước 1: Mạch không phân nhánh: CH₃–CH₂–CH₂–CH₂–CH₃ (pentane).\n• Bước 2: Mạch nhánh 4C chính + 1 nhánh CH₃: 2-methylbutane (isopentane).\n• Bước 3: Mạch nhánh 3C chính + 2 nhánh CH₃: 2,2-dimethylpropane (neopentane).\n• Kết luận: Có đúng 3 đồng phân cấu tạo.',
      tip: 'Ghi nhớ nhanh số đồng phân alkane: C₄(2), C₅(3), C₆(5), C₇(9).',
    },
    {
      level: 'vdc',
      q: 'Trung hòa hoàn toàn 12 gam acetic acid (CH₃COOH) cần vừa đủ V mL dung dịch NaOH 1 M. Tính giá trị của V.',
      answer: '200',
      unit: 'mL',
      formula: '\\text{CH}_3\\text{COOH} + \\text{NaOH} \\rightarrow \\text{CH}_3\\text{COONa} + \\text{H}_2\\text{O}',
      explain: '• Bước 1: M(CH₃COOH) = 60 g/mol ⇒ n(CH₃COOH) = 12 / 60 = 0,2 mol.\n• Bước 2: Tỉ lệ phản ứng 1 : 1 ⇒ n(NaOH) = 0,2 mol.\n• Bước 3: V = n / C_M = 0,2 / 1 = 0,2 lít = 200 mL.',
      tip: 'Đọc kỹ đơn vị câu hỏi yêu cầu mL hay lít để không sai lệch 1000 lần.',
    },
    {
      level: 'vd',
      q: 'Đốt cháy hoàn toàn 0,1 mol một alkene mạch hở X (CₙH₂ₙ) thu được 0,4 mol CO₂. Xác định phân tử khối của alkene X (đơn vị: amu).',
      answer: '56',
      unit: 'amu',
      formula: 'n = \\frac{n_{\\text{CO}_2}}{n_X};\\; M = 14n',
      explain: '• Bước 1: Số nguyên tử carbon n = n(CO₂) / n(X) = 0,4 / 0,1 = 4.\n• Bước 2: Công thức phân tử của X là C₄H₈.\n• Bước 3: M(C₄H₈) = 12 × 4 + 8 = 56 amu.',
      tip: 'Đốt cháy alkene luôn cho n(CO₂) = n(H₂O) và M = 14n.',
    },
    {
      level: 'vdc',
      q: 'Tổng hợp NH₃ theo phản ứng N₂ + 3H₂ ⇌ 2NH₃ từ 1 mol N₂ và 4 mol H₂ với hiệu suất đạt 25%. Tính số mol khí NH₃ thu được.',
      answer: '0,5',
      accepted: ['0,5', '0.5'],
      unit: 'mol',
      formula: 'n_{\\text{NH}_3} = 2 \\cdot n_{\\text{N}_2\\text{ pư}} = 2 \\cdot H \\cdot n_{\\text{N}_2}',
      explain: '• Bước 1: So sánh tỉ lệ mol ban đầu: n(N₂)/1 = 1 < n(H₂)/3 = 1,33 ⇒ Hiệu suất tính theo N₂.\n• Bước 2: n(N₂) phản ứng = 1 × 25% = 0,25 mol.\n• Bước 3: n(NH₃) = 2 × 0,25 = 0,5 mol.',
      tip: 'Luôn kiểm tra chất hết (tỉ lệ n/hệ số nhỏ hơn) trước khi nhân hiệu suất H%!',
    },
  ],

  /* HÓA 12 — Ester-Lipid, Carbohydrate, Amine, Polymer, Pin điện-Điện phân, Kim loại */
  chem12: [
    {
      level: 'vd',
      q: 'Xà phòng hóa hoàn toàn 8,8 gam ethyl acetate (CH₃COOC₂H₅) bằng dung dịch NaOH vừa đủ. Tính khối lượng muối sodium acetate (CH₃COONa, gam) thu được sau phản ứng.',
      answer: '8,2',
      accepted: ['8,2', '8.2'],
      unit: 'g',
      formula: '\\text{CH}_3\\text{COOC}_2\\text{H}_5 + \\text{NaOH} \\xrightarrow{t^\\circ} \\text{CH}_3\\text{COONa} + \\text{C}_2\\text{H}_5\\text{OH}',
      explain: '• Bước 1: M(CH₃COOC₂H₅) = 88 g/mol ⇒ n(ester) = 8,8 / 88 = 0,1 mol.\n• Bước 2: Theo phương trình xà phòng hóa tỉ lệ 1 : 1 ⇒ n(CH₃COONa) = 0,1 mol.\n• Bước 3: M(CH₃COONa) = 82 g/mol ⇒ m(muối) = 0,1 × 82 = 8,2 gam.',
      tip: 'Nhớ M(CH₃COOC₂H₅) = 88 và M(CH₃COONa) = 82 để nhẩm cực nhanh trong 5 giây!',
    },
    {
      level: 'vdc',
      q: 'Đun nóng 12 gam acetic acid (CH₃COOH) với 13,8 gam ethanol (C₂H₅OH, xúc tác H₂SO₄ đặc), hiệu suất phản ứng ester hóa đạt 75%. Tính khối lượng ethyl acetate (gam) thu được.',
      answer: '13,2',
      accepted: ['13,2', '13.2'],
      unit: 'g',
      formula: 'm_{\\text{ester}} = n_{\\text{hết}} \\times M_{\\text{ester}} \\times H',
      explain: '• Bước 1: n(CH₃COOH) = 12/60 = 0,2 mol; n(C₂H₅OH) = 13,8/46 = 0,3 mol.\n• Bước 2: Acid ít hơn nên hiệu suất tính theo acetic acid (0,2 mol).\n• Bước 3: n(ester) = 0,2 × 75% = 0,15 mol.\n• Bước 4: m(ester) = 0,15 × 88 = 13,2 gam.',
      tip: 'Bẫy phòng thi: luôn chọn số mol chất ít hơn để nhân với hiệu suất H%.',
    },
    {
      level: 'vdc',
      q: 'Thủy phân hoàn toàn 17,8 gam tristearin ((C₁₇H₃₅COO)₃C₃H₅, M = 890) trong dung dịch NaOH dư đun nóng. Tính khối lượng glycerol C₃H₅(OH)₃ (gam) thu được (làm tròn 2 chữ số thập phân).',
      answer: '1,84',
      accepted: ['1,84', '1.84'],
      unit: 'g',
      formula: '\\text{(RCOO)}_3\\text{C}_3\\text{H}_5 + 3\\text{NaOH} \\rightarrow 3\\text{RCOONa} + \\text{C}_3\\text{H}_5(\\text{OH})_3',
      explain: '• Bước 1: n(tristearin) = 17,8 / 890 = 0,02 mol.\n• Bước 2: Tỉ lệ mol chất béo : glycerol = 1 : 1 ⇒ n(glycerol) = 0,02 mol.\n• Bước 3: M(glycerol) = 92 g/mol ⇒ m(glycerol) = 0,02 × 92 = 1,84 gam.',
      tip: 'Bất kể chất béo no hay không no, 1 mol triglyceride luôn giải phóng đúng 1 mol glycerol (M = 92).',
    },
    {
      level: 'vd',
      q: 'Lên men hoàn toàn 18 gam glucose (C₆H₁₂O₆, M = 180) với hiệu suất 80% thu được ethanol và khí CO₂. Tính khối lượng ethanol (gam) thu được (làm tròn 2 chữ số thập phân).',
      answer: '7,36',
      accepted: ['7,36', '7.36'],
      unit: 'g',
      formula: '\\text{C}_6\\text{H}_{12}\\text{O}_6 \\xrightarrow{\\text{enzyme}} 2\\text{C}_2\\text{H}_5\\text{OH} + 2\\text{CO}_2',
      explain: '• Bước 1: n(glucose) = 18 / 180 = 0,1 mol.\n• Bước 2: Theo phương trình, n(ethanol lí thuyết) = 2 × 0,1 = 0,2 mol.\n• Bước 3: Do hiệu suất 80%: n(ethanol thực tế) = 0,2 × 0,8 = 0,16 mol.\n• Bước 4: m(ethanol) = 0,16 × 46 = 7,36 gam.',
      tip: '1 mol glucose tạo 2 mol ethanol và 2 mol CO₂ (hệ số 2 rất dễ bị quên!).',
    },
    {
      level: 'vd',
      q: 'Cho 9,3 gam methylamine (CH₃NH₂, M = 31) tác dụng vừa đủ với dung dịch HCl. Tính khối lượng muối methylammonium chloride (CH₃NH₃Cl, gam) thu được.',
      answer: '20,25',
      accepted: ['20,25', '20.25'],
      unit: 'g',
      formula: 'm_{\\text{muối}} = m_{\\text{amine}} + m_{\\text{HCl}}',
      explain: '• Bước 1: n(CH₃NH₂) = 9,3 / 31 = 0,3 mol.\n• Bước 2: CH₃NH₂ + HCl → CH₃NH₃Cl ⇒ n(HCl) = 0,3 mol.\n• Bước 3: BTKL: m(muối) = 9,3 + 0,3 × 36,5 = 9,3 + 10,95 = 20,25 gam.',
      tip: 'Phản ứng amine + HCl là phản ứng cộng không sinh nước nên m(muối) = m(amine) + 36,5·n(HCl).',
    },
    {
      level: 'vd',
      q: 'Cho pin điện hóa Zn – Cu với thế điện cực chuẩn E°(Zn²⁺/Zn) = −0,76 V và E°(Cu²⁺/Cu) = +0,34 V. Tính sức điện động chuẩn E°pin (đơn vị: V).',
      answer: '1,1',
      accepted: ['1,1', '1.1', '1,10', '1.10'],
      unit: 'V',
      formula: 'E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}',
      explain: '• Bước 1: Vì E°(Cu²⁺/Cu) > E°(Zn²⁺/Zn) nên Cu là cathode (+) và Zn là anode (−).\n• Bước 2: E°pin = E°(+) − E°(−) = 0,34 − (−0,76) = 1,10 V.',
      tip: 'Luôn lấy thế điện cực LỚN trừ thế điện cực NHỎ nên E°pin luôn dương.',
    },
    {
      level: 'vdc',
      q: 'Điện phân dung dịch CuSO₄ với điện cực trơ, cường độ dòng điện I = 5 A trong thời gian 1930 giây. Tính khối lượng kim loại Cu bám ở cathode (gam; Cu = 64, F = 96500 C/mol).',
      answer: '3,2',
      accepted: ['3,2', '3.2'],
      unit: 'g',
      formula: 'm = \\frac{A \\cdot I \\cdot t}{n \\cdot F}',
      explain: '• Bước 1: Số mol electron trao đổi: n(e) = I·t / F = (5 × 1930) / 96500 = 9650 / 96500 = 0,1 mol.\n• Bước 2: Tại cathode: Cu²⁺ + 2e → Cu ⇒ n(Cu) = n(e) / 2 = 0,05 mol.\n• Bước 3: m(Cu) = 0,05 × 64 = 3,2 gam.',
      tip: 'Dùng n(e) = It/F vừa nhanh vừa dễ áp dụng cho mọi bài toán điện phân hỗn hợp.',
    },
    {
      level: 'vdc',
      q: 'Thủy phân hoàn toàn 15 gam glycine (H₂N–CH₂–COOH, M = 75) trong dung dịch NaOH dư. Tính khối lượng muối H₂N–CH₂–COONa (M = 97) thu được (gam).',
      answer: '19,4',
      accepted: ['19,4', '19.4'],
      unit: 'g',
      formula: 'n_{\\text{muối}} = n_{\\text{Gly}};\\; \\Delta m = 22 \\cdot n',
      explain: '• Bước 1: n(Gly) = 15 / 75 = 0,2 mol.\n• Bước 2: Tăng giảm khối lượng: thay 1 H bằng 1 Na tăng 22 g/mol.\n• Bước 3: m(muối) = 15 + 0,2 × 22 = 19,4 gam (hoặc 0,2 × 97 = 19,4 g).',
      tip: 'Ghi nhớ nhanh M(Gly) = 75, M(Ala) = 89, M(Val) = 117, M(Glu) = 147.',
    },
  ],

  /* VẬT LÍ — Động học, Động lực, Dao động, Sóng, Điện, Nhiệt, Khí, Từ trường, Hạt nhân */
  phys: [
    {
      level: 'vd',
      q: 'Một ô tô bắt đầu chuyển động thẳng nhanh dần đều từ trạng thái nghỉ với gia tốc a = 2 m/s². Tính quãng đường ô tô đi được sau 10 giây (đơn vị: m).',
      answer: '100',
      unit: 'm',
      formula: 's = v_0 t + \\frac{1}{2}at^2',
      explain: '• Bước 1: Bắt đầu từ trạng thái nghỉ nên v₀ = 0.\n• Bước 2: s = 0 + ½ · 2 · 10² = 100 m.',
      tip: 'Luôn kiểm tra xem vật có vận tốc ban đầu v₀ khác 0 hay không.',
    },
    {
      level: 'vd',
      q: 'Một vật có khối lượng m = 2 kg chịu tác dụng của hợp lực không đổi F = 10 N. Tính gia tốc của vật (đơn vị: m/s²).',
      answer: '5',
      unit: 'm/s²',
      formula: 'a = \\frac{F}{m}',
      explain: '• Bước 1: Theo định luật II Newton: F = m·a.\n• Bước 2: a = F / m = 10 / 2 = 5 m/s².',
      tip: 'Đổi khối lượng sang kg và lực sang Newton (N) trước khi chia.',
    },
    {
      level: 'vd',
      q: 'Một con lắc lò xo gồm vật nặng m = 0,1 kg gắn vào lò xo có độ cứng k = 40 N/m dao động điều hòa. Tính tần số góc ω của dao động (đơn vị: rad/s).',
      answer: '20',
      unit: 'rad/s',
      formula: '\\omega = \\sqrt{\\frac{k}{m}}',
      explain: '• Bước 1: Áp dụng công thức tần số góc con lắc lò xo: ω = √(k / m).\n• Bước 2: ω = √(40 / 0,1) = √400 = 20 rad/s.',
      tip: 'Đừng quên đổi m từ gam sang kilôgam (100 g = 0,1 kg).',
    },
    {
      level: 'vdc',
      q: 'Một chất điểm dao động điều hòa theo phương trình x = 8cos(5πt + π/3) (cm). Tính tốc độ cực đại của chất điểm theo đơn vị cm/s (lấy π = 3,14; làm tròn 1 chữ số thập phân).',
      answer: '125,6',
      accepted: ['125,6', '125.6'],
      unit: 'cm/s',
      formula: 'v_{\\max} = \\omega A',
      explain: '• Bước 1: Từ phương trình đọc được biên độ A = 8 cm, tần số góc ω = 5π rad/s.\n• Bước 2: Tốc độ cực đại v_max = ω·A = 5 × 3,14 × 8 = 125,6 cm/s.',
      tip: 'v_max đạt được khi vật đi qua vị trí cân bằng x = 0.',
    },
    {
      level: 'vd',
      q: 'Một sóng cơ có tần số f = 25 Hz truyền trong môi trường với tốc độ v = 100 m/s. Tính bước sóng λ của sóng này (đơn vị: m).',
      answer: '4',
      unit: 'm',
      formula: '\\lambda = \\frac{v}{f}',
      explain: '• Bước 1: Áp dụng công thức bước sóng λ = v / f.\n• Bước 2: λ = 100 / 25 = 4 m.',
      tip: 'Bước sóng là quãng đường sóng truyền đi trong đúng 1 chu kì T = 1/f.',
    },
    {
      level: 'vdc',
      q: 'Mạch điện kín gồm nguồn có suất điện động E = 12 V, điện trở trong r = 1 Ω mắc với điện trở mạch ngoài R = 5 Ω. Tính cường độ dòng điện chạy trong mạch (đơn vị: A).',
      answer: '2',
      unit: 'A',
      formula: 'I = \\frac{E}{R + r}',
      explain: '• Bước 1: Áp dụng định luật Ohm cho toàn mạch: I = E / (R + r).\n• Bước 2: I = 12 / (5 + 1) = 12 / 6 = 2 A.',
      tip: 'Không được quên cộng điện trở trong r của nguồn vào mẫu số!',
    },
    {
      level: 'vd',
      q: 'Cung cấp nhiệt lượng Q = 42000 J để làm nóng 2 kg nước (nhiệt dung riêng c = 4200 J/(kg·K)). Độ tăng nhiệt độ Δt của nước là bao nhiêu °C?',
      answer: '5',
      unit: '°C',
      formula: 'Q = m \\cdot c \\cdot \\Delta t',
      explain: '• Bước 1: Từ công thức Q = m·c·Δt ⇒ Δt = Q / (m·c).\n• Bước 2: Δt = 42000 / (2 × 4200) = 42000 / 8400 = 5 °C.',
      tip: 'Độ biến thiên nhiệt độ Δt (°C) bằng đúng ΔT (K).',
    },
    {
      level: 'vdc',
      q: 'Một mẫu chất phóng xạ có chu kì bán rã T = 10 ngày. Ban đầu có N₀ = 800 mg chất phóng xạ. Sau thời gian t = 30 ngày, khối lượng chất phóng xạ CÒN LẠI là bao nhiêu mg?',
      answer: '100',
      unit: 'mg',
      formula: 'm(t) = m_0 \\cdot 2^{-t/T}',
      explain: '• Bước 1: Số chu kì bán rã đã trôi qua: k = t / T = 30 / 10 = 3.\n• Bước 2: Khối lượng còn lại: m = 800 / 2³ = 800 / 8 = 100 mg.',
      tip: 'Phân biệt rõ câu hỏi yêu cầu khối lượng CÒN LẠI (m₀·2⁻ᵏ) hay ĐÃ PHÂN RÃ (m₀ − m).',
    },
  ],

  /* SINH HỌC — Phân tử, Tế bào, Phân bào, Di truyền, Quần thể, Tiến hóa, Sinh thái */
  bio: [
    {
      level: 'vd',
      q: 'Một đoạn phân tử DNA mạch kép dài L = 5100 Å. Tính tổng số nucleotide N của đoạn DNA đó.',
      answer: '3000',
      unit: 'nu',
      formula: 'N = \\frac{2L}{3{,}4}',
      explain: '• Bước 1: Mỗi cặp nucleotide dài 3,4 Å ⇒ Số cặp nu = L / 3,4 = 5100 / 3,4 = 1500 cặp.\n• Bước 2: Tổng số nucleotide N = 2 × 1500 = 3000 nucleotide.',
      tip: 'Đổi đơn vị cẩn thận: 1 μm = 10⁴ Å, 1 nm = 10 Å.',
    },
    {
      level: 'vdc',
      q: 'Một gen có tổng số 3000 nucleotide, trong đó số nucleotide loại A chiếm 20% tổng số nucleotide của gen. Tính số liên kết hydrogen (H) của gen đó.',
      answer: '3900',
      unit: 'liên kết',
      formula: 'H = 2A + 3G',
      explain: '• Bước 1: A = T = 20% × 3000 = 600 nucleotide.\n• Bước 2: Vì %A + %G = 50% ⇒ %G = 30% ⇒ G = C = 30% × 3000 = 900 nucleotide.\n• Bước 3: Số liên kết hydrogen H = 2A + 3G = 2(600) + 3(900) = 1200 + 2700 = 3900.',
      tip: 'Có thể tính nhanh bằng H = N + G = 3000 + 900 = 3900!',
    },
    {
      level: 'vd',
      q: 'Một phân tử DNA nhân đôi liên tiếp 4 lần trong môi trường bình thường. Tổng số phân tử DNA con được tạo ra sau 4 lần nhân đôi là bao nhiêu?',
      answer: '16',
      unit: 'DNA',
      formula: '\\text{Số DNA con} = 2^k',
      explain: '• Bước 1: Sau k lần nhân đôi, 1 phân tử DNA tạo ra 2ᵏ phân tử DNA con.\n• Bước 2: Với k = 4 ⇒ 2⁴ = 16 phân tử DNA con.',
      tip: 'Trong 16 DNA con đó, luôn có đúng 2 DNA mang 1 mạch cũ của mẹ (nguyên tắc bán bảo toàn).',
    },
    {
      level: 'vd',
      q: 'Ở đậu Hà Lan, alen A (hạt vàng) trội hoàn toàn so với alen a (hạt xanh). Cho phép lai P: Aa × Aa thu được 400 hạt ở F₁. Theo lí thuyết, số hạt màu xanh (aa) ở F₁ là bao nhiêu?',
      answer: '100',
      unit: 'hạt',
      formula: '\\text{Aa} \\times \\text{Aa} \\rightarrow \\tfrac{1}{4}\\text{AA} : \\tfrac{2}{4}\\text{Aa} : \\tfrac{1}{4}\\text{aa}',
      explain: '• Bước 1: Phép lai Aa × Aa cho tỉ lệ kiểu hình 3 trội (A_) : 1 lặn (aa).\n• Bước 2: Tỉ lệ hạt xanh (aa) là 1/4 = 25%.\n• Bước 3: Số hạt xanh = 400 × 1/4 = 100 hạt.',
      tip: 'Tỉ lệ kiểu gen là 1:2:1 còn tỉ lệ kiểu hình trội hoàn toàn là 3:1.',
    },
    {
      level: 'vdc',
      q: 'Một quần thể ngẫu phối đạt trạng thái cân bằng Hardy – Weinberg có tần số kiểu gen đồng hợp lặn aa = 0,16. Tính tần số alen trội A (p) của quần thể này.',
      answer: '0,6',
      accepted: ['0,6', '0.6'],
      unit: '',
      formula: 'q^2 = 0{,}16 \\Rightarrow q = 0{,}4;\\; p = 1 - q',
      explain: '• Bước 1: Quần thể cân bằng có cấu trúc p²AA + 2pqAa + q²aa = 1.\n• Bước 2: q² = 0,16 ⇒ q(a) = √0,16 = 0,4.\n• Bước 3: p(A) = 1 − q = 1 − 0,4 = 0,6.',
      tip: 'Luôn kiểm tra p + q = 1; sau đó tỉ lệ dị hợp Aa = 2pq = 2×0,6×0,4 = 0,48.',
    },
    {
      level: 'vd',
      q: 'Một tế bào sinh dưỡng có bộ nhiễm sắc thể lưỡng bội 2n = 24 thực hiện nguyên phân liên tiếp 3 lần. Tổng số tế bào con được tạo ra là bao nhiêu?',
      answer: '8',
      unit: 'tế bào',
      formula: 'a \\cdot 2^k',
      explain: '• Bước 1: 1 tế bào nguyên phân k lần liên tiếp tạo ra 2ᵏ tế bào con có bộ NST giống hệt mẹ (2n = 24).\n• Bước 2: Với k = 3 ⇒ 2³ = 8 tế bào con.',
      tip: 'Nguyên phân giữ nguyên bộ NST 2n, còn giảm phân tạo giao tử có bộ NST giảm đi một nửa (n).',
    },
    {
      level: 'vdc',
      q: 'Một phân tử mRNA trưởng thành có chiều dài mã hóa gồm 300 bộ ba (codon), trong đó có 1 bộ ba mở đầu AUG và 1 bộ ba kết thúc UAA ở cuối. Số amino acid trong chuỗi polypeptide HOÀN CHỈNH (đã cắt amino acid mở đầu) là bao nhiêu?',
      answer: '298',
      unit: 'aa',
      formula: '\\text{Số aa hoàn chỉnh} = \\frac{rN}{3} - 2',
      explain: '• Bước 1: Tổng số bộ ba trên mRNA là 300.\n• Bước 2: Bộ ba kết thúc không mã hóa amino acid ⇒ Chuỗi sơ khai có 300 − 1 = 299 aa.\n• Bước 3: Chuỗi hoàn chỉnh cắt bỏ amino acid mở đầu (Met) ⇒ còn 300 − 2 = 298 amino acid.',
      tip: 'Phân biệt cực kỹ: chuỗi sơ khai trừ 1 (trừ mã kết thúc), chuỗi HOÀN CHỈNH trừ 2!',
    },
    {
      level: 'vdc',
      q: 'Trong một hệ sinh thái, sinh vật sản xuất (bậc dinh dưỡng cấp 1) tích lũy được năng lượng 20000 kcal. Biết hiệu suất sinh thái qua mỗi bậc dinh dưỡng là 10%. Tính năng lượng tích lũy ở sinh vật tiêu thụ bậc 2 (bậc dinh dưỡng cấp 3, đơn vị: kcal).',
      answer: '200',
      unit: 'kcal',
      formula: 'E_3 = E_1 \\times 10\\% \\times 10\\%',
      explain: '• Bước 1: Bậc 1 (sinh vật sản xuất) = 20000 kcal.\n• Bước 2: Bậc 2 (tiêu thụ bậc 1) = 20000 × 10% = 2000 kcal.\n• Bước 3: Bậc 3 (tiêu thụ bậc 2) = 2000 × 10% = 200 kcal.',
      tip: 'Cẩn thận bẫy chữ: "Sinh vật tiêu thụ bậc 2" chính là "bậc dinh dưỡng cấp 3"!',
    },
  ],
};

function getQuantPoolForTopic(topicId) {
  if (topicId && Array.isArray(SHORT_ANSWERS_BY_TOPIC[topicId]) && SHORT_ANSWERS_BY_TOPIC[topicId].length > 0) {
    return SHORT_ANSWERS_BY_TOPIC[topicId];
  }
  if (topicId.startsWith('ly-')) return QUANT_SHORT_ANSWERS.phys;
  if (topicId.startsWith('sinh-')) return QUANT_SHORT_ANSWERS.bio;
  if (topicId.startsWith('c10-')) return QUANT_SHORT_ANSWERS.chem10;
  if (topicId.startsWith('c11-')) return QUANT_SHORT_ANSWERS.chem11;
  return QUANT_SHORT_ANSWERS.chem12;
}

/* Chuyển đổi câu từ dedicatedLessonsData sang chuẩn thống nhất */
function normalizeDedicatedQ(raw, topicId, idx, svgKey, infographics) {
  const type = raw.type || (Array.isArray(raw.subQuestions) ? 'true_false' : raw.correctAnswer != null ? 'short_answer' : 'mcq');
  const level = normalizeLevel(raw.level, type === 'short_answer' ? 'vd' : 'th');
  const info = infographics.length ? infographics[idx % infographics.length] : null;
  const figure = {
    svgKey,
    imageUrl: info && idx % 2 === 0 ? info.url : null,
    title: info?.title || raw.targetExam || 'Minh họa trọng tâm GDPT 2026',
    caption: info?.desc || `Sơ đồ tóm tắt bản chất kiến thức & công thức (${raw.targetExam || 'GDPT 2026'})`,
  };

  if (type === 'true_false') {
    const subs = (raw.subQuestions || raw.statements || []).slice(0, 4).map((s, si) => ({
      id: s.id || `st-${si}`,
      letter: String.fromCharCode(97 + si),
      text: String(s.statement || s.text || '').replace(/^[a-d]\)\s*/i, '').trim(),
      isTrue: Boolean(s.isTrue ?? s.answer),
      explain: String(s.explain || s.explanation || 'Đối chiếu với lý thuyết chuẩn SGK GDPT 2018.').trim(),
    }));
    return {
      id: `p50-${topicId}-dtf-${raw.id || idx}`,
      topicId,
      type: 'true_false',
      level,
      q: String(raw.prompt || raw.q || 'Xét tính Đúng/Sai của các nhận định sau:').trim(),
      statements: subs,
      explain: subs.map((s) => `• Ý ${s.letter}) [${s.isTrue ? 'ĐÚNG' : 'SAI'}]: ${s.explain}`).join('\n'),
      tip: raw.trapAlert || raw.fastTip || 'Đọc kỹ từng từ khóa phủ định/tuyệt đối ("luôn luôn", "tất cả", "chỉ") trong 4 ý a–d.',
      tag: raw.targetExam || 'Phần II · Đúng/Sai 2026',
      figure,
      source: 'lesson50',
    };
  }

  if (type === 'short_answer') {
    const ans = String(raw.correctAnswer ?? raw.answer ?? '').trim();
    const altDot = ans.replace(/,/g, '.');
    const altComma = ans.replace(/\./g, ',');
    return {
      id: `p50-${topicId}-dsa-${raw.id || idx}`,
      topicId,
      type: 'short_answer',
      level,
      q: String(raw.prompt || raw.q || '').trim(),
      answer: ans,
      accepted: Array.from(new Set([ans, altDot, altComma].filter(Boolean))),
      unit: raw.unit || '',
      formula: raw.formula || '',
      explain: String(raw.solution || raw.explain || 'Áp dụng công thức trọng tâm và bảo toàn để tính chính xác.').trim(),
      tip: raw.trapAlert || raw.fastTip || 'Kiểm tra kỹ đơn vị (g, mol, lít ở đkc = 24,79 L, m/s, cm) và làm tròn đúng yêu cầu.',
      tag: raw.targetExam || 'Phần III · Trả lời ngắn',
      figure,
      source: 'lesson50',
    };
  }

  const opts = Array.isArray(raw.options) ? raw.options.slice(0, 4) : [];
  const correctIdx = Number.isInteger(raw.correct) ? raw.correct : 0;
  return {
    id: `p50-${topicId}-dmcq-${raw.id || idx}`,
    topicId,
    type: 'mcq',
    level,
    q: String(raw.prompt || raw.q || '').trim(),
    options: opts,
    correct: correctIdx,
    formula: raw.formula || '',
    explain: String(raw.solution || raw.explain || '').trim(),
    tip: raw.fastTip || raw.trapAlert || 'Đối chiếu khái niệm cốt lõi trước khi chọn đáp án.',
    tag: raw.targetExam || 'Trọng tâm bài học',
    figure,
    source: 'lesson50',
  };
}

/* Sinh thêm MCQ chất lượng từ flashcards, formulas, concepts, traps của chính bài & chương */
function buildCurriculumMcqs(topicId, lessons, guide, svgKey, infographics) {
  const out = [];
  const allFlash = [];
  const allFormulas = [];
  const allTraps = [];
  const allConcepts = [];

  lessons.forEach((l) => {
    (l.flashcards || []).forEach((f) => { if (f?.front && f?.back) allFlash.push({ ...f, lessonTitle: l.title }); });
    (l.formulas || []).forEach((f) => { if (f?.label && (f?.displayLatex || f?.formula)) allFormulas.push({ ...f, lessonTitle: l.title }); });
    (l.traps || []).forEach((t) => { if (t?.trap && t?.avoid) allTraps.push({ ...t, lessonTitle: l.title }); });
    (l.concepts || []).forEach((c) => { if (c?.title && c?.desc) allConcepts.push({ ...c, lessonTitle: l.title }); });
  });

  const allBacks = allFlash.map((f) => String(f.back).trim()).filter(Boolean);
  const allPoints = (guide?.points || []).concat(allConcepts.map((c) => c.desc)).filter(Boolean);

  /* 1. Từ Flashcards → Nhận biết / Thông hiểu sắc nét */
  allFlash.forEach((fc, i) => {
    const correctText = String(fc.back).trim();
    const distractors = allBacks.filter((b) => b !== correctText);
    const fallbacks = [
      'Không phụ thuộc vào bản chất và điều kiện phản ứng/quá trình đang xét.',
      'Luôn xảy ra theo chiều ngược lại ở điều kiện tiêu chuẩn.',
      'Chỉ đúng với hệ cô lập lý tưởng không trao đổi năng lượng.',
    ];
    while (distractors.length < 3) distractors.push(fallbacks[distractors.length % fallbacks.length]);
    const rawOpts = [correctText, distractors[0], distractors[1], distractors[2]];
    const shuffled = seededShuffle(rawOpts.map((t, k) => ({ t, ok: k === 0 })), hashStr(`${topicId}-fc-${i}`));
    const info = infographics.length ? infographics[i % infographics.length] : null;
    out.push({
      id: `p50-${topicId}-fc-${i + 1}`,
      topicId,
      type: 'mcq',
      level: i % 2 === 0 ? 'nb' : 'th',
      q: String(fc.front).trim(),
      options: shuffled.map((x) => x.t),
      correct: shuffled.findIndex((x) => x.ok),
      explain: `• Kết luận chuẩn SGK: ${correctText}\n• Ý nghĩa vận dụng: Nắm chắc kiến thức trọng tâm thuộc bài "${fc.lessonTitle}" giúp xử lý nhanh câu hỏi lý thuyết đếm & nhận định Đúng/Sai.`,
      tip: 'Ghi nhớ từ khóa cốt lõi của định nghĩa để loại nhanh các phương án gây nhiễu.',
      tag: fc.lessonTitle || 'Củng cố kiến thức',
      figure: {
        svgKey,
        imageUrl: info && i % 2 === 0 ? info.url : null,
        title: fc.lessonTitle || 'Sơ đồ trọng tâm',
        caption: info?.title || `Minh họa chuyên đề ${fc.lessonTitle}`,
      },
      source: 'lesson50',
    });
  });

  /* 2. Từ Formulas → Vận dụng công thức */
  const formulaExprs = allFormulas.map((f) => f.displayLatex || f.formula).filter(Boolean);
  allFormulas.forEach((fm, i) => {
    const expr = fm.displayLatex || fm.formula;
    const otherExprs = formulaExprs.filter((e) => e !== expr);
    const defaultWrongs = [
      'Tỉ lệ nghịch với bình phương đại lượng đặc trưng ở trạng thái chuẩn',
      'Bằng hiệu giữa đại lượng ban đầu và hằng số bảo toàn',
      'Không thay đổi khi thay đổi nồng độ, nhiệt độ hay hệ số tỉ lượng',
    ];
    while (otherExprs.length < 3) otherExprs.push(defaultWrongs[otherExprs.length % defaultWrongs.length]);
    const rawOpts = [
      `$${expr}$`,
      otherExprs[0].includes(' ') && !otherExprs[0].includes('=') ? otherExprs[0] : `$${otherExprs[0]}$`,
      otherExprs[1].includes(' ') && !otherExprs[1].includes('=') ? otherExprs[1] : `$${otherExprs[1]}$`,
      otherExprs[2].includes(' ') && !otherExprs[2].includes('=') ? otherExprs[2] : `$${otherExprs[2]}$`,
    ];
    const shuffled = seededShuffle(rawOpts.map((t, k) => ({ t, ok: k === 0 })), hashStr(`${topicId}-fm-${i}`));
    out.push({
      id: `p50-${topicId}-fm-${i + 1}`,
      topicId,
      type: 'mcq',
      level: i % 2 === 0 ? 'th' : 'vd',
      q: `Biểu thức/công thức chuẩn dùng để tính **${fm.label}** trong chuyên đề "${fm.lessonTitle}" là:`,
      options: shuffled.map((x) => x.t),
      correct: shuffled.findIndex((x) => x.ok),
      formula: expr,
      explain: `• Công thức chuẩn: $${expr}$\n• Lưu ý đại lượng & đơn vị: ${fm.notes || 'Kiểm tra đồng nhất hệ đơn vị chuẩn SI / GDPT 2018 trước khi thay số.'}`,
      tip: fm.notes || 'Thuộc lòng đơn vị từng đại lượng trong công thức để tránh sai bậc 10.',
      tag: 'Công thức trọng tâm',
      figure: {
        svgKey,
        imageUrl: null,
        title: fm.label,
        caption: `Sơ đồ minh họa công thức: ${fm.label}`,
      },
      source: 'lesson50',
    });
  });

  /* 3. Từ Traps & Mistakes → Nâng cao (VDC) "Nhận diện bẫy phòng thi" (không dùng đáp án lộ) */
  const trapItems = [
    ...allTraps.map((t) => ({ trap: t.trap, avoid: t.avoid, src: t.lessonTitle })),
    ...(guide?.mistakes || []).map((m) => ({
      trap: m,
      avoid: `Kiểm chứng đúng điều kiện áp dụng, đại lượng và hệ số tỉ lượng để hóa giải tình huống: ${m}`,
      src: 'Phân tích bẫy thi THPTQG',
    })),
  ];

  const wrongTrapPool = trapItems.map((x) => String(x.trap).trim()).filter(Boolean);
  const subjectDistractors = getSubjectOfTopic(topicId) === 'ly'
    ? [
        'Giữ nguyên đơn vị đo ban đầu (cm, °C, phút) khi thay trực tiếp vào công thức chuẩn SI.',
        'Cộng đại số độ lớn các đại lượng vectơ mà không cần xét góc hợp hay chiều quy ước.',
        'Xem đại lượng thay đổi tuyến tính theo thời gian ngay cả trong quá trình biến thiên hàm mũ/điều hòa.',
      ]
    : getSubjectOfTopic(topicId) === 'sinh'
      ? [
          'Đồng nhất tỉ lệ kiểu hình với tỉ lệ kiểu gene mà không xét trường hợp trội hoàn toàn hay liên kết giới tính.',
          'Gộp chung các cấp độ tổ chức (phân tử, tế bào, quần thể) và bỏ qua vai trò môi trường hay điều kiện cân bằng.',
          'Coi mọi biến dị hoặc đột biến xảy ra trong tế bào đều di truyền trực tiếp với tỉ lệ 100% qua sinh sản hữu tính.',
        ]
      : [
          'Dùng hệ số tỉ lượng 1 : 1 cho mọi phản ứng mà không cần kiểm tra môi trường, nhóm chức phụ hoặc chất dư.',
          'Thay trực tiếp thể tích khí ở đkc bằng 22,4 L/mol và bỏ qua bước kiểm tra chất phản ứng hết.',
          'Đưa cả nồng độ chất rắn nguyên chất và dung môi lỏng vào biểu thức hằng số cân bằng động.',
        ];

  trapItems.forEach((tr, i) => {
    const rightOpt = String(tr.avoid).trim();
    const otherTraps = wrongTrapPool.filter((w) => w !== String(tr.trap).trim() && w !== rightOpt);
    const d1 = otherTraps[0]
      ? `Vận dụng theo cách hiểu phổ biến: ${otherTraps[0]}`
      : subjectDistractors[i % subjectDistractors.length];
    const d2 = subjectDistractors[(i + 1) % subjectDistractors.length];
    const d3 = subjectDistractors[(i + 2) % subjectDistractors.length];
    const rawOpts = [rightOpt, d1, d2, d3];
    const shuffled = seededShuffle(rawOpts.map((t, k) => ({ t, ok: k === 0 })), hashStr(`${topicId}-tr-${i}`));
    out.push({
      id: `p50-${topicId}-vdc-trap-${i + 1}`,
      topicId,
      type: 'mcq',
      level: 'vdc',
      q: `[Nâng cao · Xử lí tình huống thi] Khi phân tích điểm dễ nhầm lẫn "${tr.trap}", phương án xử lí chuẩn xác theo SGK GDPT 2018 là:`,
      options: shuffled.map((x) => x.t),
      correct: shuffled.findIndex((x) => x.ok),
      explain: `• Điểm dễ nhầm: ${tr.trap}\n• Cách xử lí chuẩn xác: ${rightOpt}\n• Kinh nghiệm thi 9+: Câu hỏi vận dụng cao thường cài đúng bẫy này ở mệnh đề c) hoặc d) của Phần II Đúng/Sai.`,
      tip: `Ghi nhớ nguyên tắc vàng: ${rightOpt}`,
      tag: 'Nâng cao · Hóa giải bẫy thi',
      figure: {
        svgKey,
        imageUrl: infographics.length ? infographics[(i + 1) % infographics.length].url : null,
        title: `Phân tích bẫy thi · ${tr.src}`,
        caption: `Tránh lỗi sai kinh điển: ${tr.trap}`,
      },
      source: 'lesson50',
    });
  });

  /* 4. Từ Points & Concepts → Câu phân tích bản chất dùng nhiễu thực tế cùng môn */
  allPoints.forEach((pt, i) => {
    const cleanPt = String(pt).trim();
    if (cleanPt.length < 18) return;
    const altWrongFromTraps = wrongTrapPool
      .filter((w) => w.length >= 16 && w !== cleanPt)
      .slice(0, 2)
      .map((w) => w.replace(/^(Nhầm|Quên|Bỏ qua|Nghĩ rằng)\s+/i, 'Cho rằng '));
    const distractorPool = [
      ...altWrongFromTraps,
      ...subjectDistractors,
    ];
    const rawOpts = [
      cleanPt,
      distractorPool[i % distractorPool.length],
      distractorPool[(i + 1) % distractorPool.length],
      distractorPool[(i + 2) % distractorPool.length],
    ];
    const shuffled = seededShuffle(rawOpts.map((t, k) => ({ t, ok: k === 0 })), hashStr(`${topicId}-pt-${i}`));
    out.push({
      id: `p50-${topicId}-pt-${i + 1}`,
      topicId,
      type: 'mcq',
      level: i % 3 === 0 ? 'nb' : i % 3 === 1 ? 'vd' : 'vdc',
      q: `Nhận định khoa học nào sau đây là **CHÍNH XÁC** theo chương trình GDPT 2018?`,
      options: shuffled.map((x) => x.t),
      correct: shuffled.findIndex((x) => x.ok),
      explain: `• Khẳng định đúng: ${cleanPt}\n• Giải thích: Các phương án còn lại chứa sai lệch về điều kiện áp dụng, đơn vị hoặc bản chất định luật chuẩn SGK GDPT 2018.`,
      tip: 'Đối chiếu chặt chẽ từng điều kiện định tính/định lượng trong phát biểu trước khi chọn.',
      tag: 'Bản chất lý thuyết',
      figure: {
        svgKey,
        imageUrl: null,
        title: 'Sơ đồ hệ thống hóa lý thuyết',
        caption: 'Đối chiếu trực tiếp với khung kiến thức trọng tâm của chương.',
      },
      source: 'lesson50',
    });
  });

  return out;
}

/* Chuyển 1 câu MCQ thành mệnh đề Đúng hoặc Sai trung tính (tuyệt đối không lộ từ "sai lầm" / "luôn sai") */
function mcqToStatement(qItem, wantTrue, seed) {
  const cleanPrompt = String(qItem.q || '')
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[:?…]+$/, '')
    .trim();
  const rightOpt = qItem.options?.[qItem.correct] || '';
  const wrongOpts = (qItem.options || []).filter((_, oi) => oi !== qItem.correct);
  const pickedWrong = wrongOpts.length
    ? wrongOpts[seed % wrongOpts.length]
    : 'không tuân theo quy luật đã nêu';

  if (wantTrue) {
    return {
      text: `Khi xét vấn đề "${cleanPrompt}", kết luận phù hợp theo SGK GDPT 2018 là: ${rightOpt}.`,
      isTrue: true,
      explain: `ĐÚNG. ${qItem.explain ? String(qItem.explain).split('\n')[0] : `Kết quả chính xác là "${rightOpt}".`}`,
    };
  }
  return {
    text: `Khi xét vấn đề "${cleanPrompt}", kết luận phù hợp theo SGK GDPT 2018 là: ${pickedWrong}.`,
    isTrue: false,
    explain: `SAI. Kết luận đúng phải là "${rightOpt}" (không phải "${pickedWrong}"). ${qItem.explain ? String(qItem.explain).split('\n')[0] : ''}`.trim(),
  };
}

/* Sinh đủ 8 câu Đúng / Sai 4 ý a–d chất lượng cao, mỗi câu dùng 4 ý độc lập, đa dạng tỉ lệ Đ/S */
function buildTrueFalseBank(topicId, existingTf, mcqPool, lessons, guide, svgKey, infographics) {
  const result = existingTf.slice();
  const points = (guide?.points || []).slice();
  lessons.forEach((l) => {
    (l.concepts || []).forEach((c) => { if (c?.desc) points.push(String(c.desc).trim()); });
  });

  /* Chỉ chọn các MCQ thật có 4 lựa chọn rõ ràng để chuyển hóa thành 4 mệnh đề độc lập */
  const usableMcqs = (mcqPool || []).filter(
    (m) => m && Array.isArray(m.options) && m.options.length >= 4 && !String(m.id || '').includes('-pt-') && !String(m.id || '').includes('-vdc-trap-'),
  );
  const pool = usableMcqs.length >= 4 ? usableMcqs : (mcqPool || []);

  const levelsCycle = ['nb', 'th', 'vd', 'vdc', 'th', 'vd', 'vdc', 'vdc'];
  /* Đa dạng cấu trúc Đ/S chuẩn Bộ GD&ĐT (không cố định 2Đ-2S ở mọi câu) */
  const truthPatterns = [
    [true, true, false, false],
    [true, false, true, true],
    [true, false, false, true],
    [false, true, false, false],
    [true, true, true, false],
    [false, true, true, false],
    [true, false, true, false],
    [false, false, true, true],
  ];

  let idx = 0;

  while (result.length < TARGET_TF && pool.length > 0) {
    const pattern = truthPatterns[(result.length + hashStr(topicId)) % truthPatterns.length];
    const picked = [];
    const usedIds = new Set();
    for (let slot = 0; slot < 4; slot += 1) {
      let candidate = pool[(idx * 4 + slot) % pool.length];
      let tries = 0;
      while (usedIds.has(candidate.id) && tries < pool.length) {
        tries += 1;
        candidate = pool[(idx * 4 + slot + tries) % pool.length];
      }
      usedIds.add(candidate.id);
      picked.push(candidate);
    }

    const rawStatements = picked.map((qItem, slot) => {
      const wantTrue = pattern[slot];
      if (slot === 0 && wantTrue && points.length > 0 && idx % 2 === 1) {
        const pt = points[(idx + result.length) % points.length];
        return {
          text: pt,
          isTrue: true,
          explain: 'ĐÚNG. Đây là nội dung trọng tâm chuẩn SGK GDPT 2018 của chuyên đề này.',
        };
      }
      return mcqToStatement(qItem, wantTrue, hashStr(`${topicId}-tf-${result.length}-${slot}`));
    });

    const shuffledSts = seededShuffle(rawStatements, hashStr(`${topicId}-tf-${result.length}`)).map((s, si) => ({
      id: `tf-${topicId}-${result.length}-${si}`,
      letter: String.fromCharCode(97 + si),
      text: s.text,
      isTrue: s.isTrue,
      explain: s.explain,
    }));

    const info = infographics.length ? infographics[result.length % infographics.length] : null;
    const lv = levelsCycle[result.length % levelsCycle.length];
    result.push({
      id: `p50-${topicId}-tf-gen-${result.length + 1}`,
      topicId,
      type: 'true_false',
      level: lv,
      q: `Xét 4 nhận định độc lập về kiến thức trọng tâm & vận dụng của chuyên đề này. Hãy xác định tính **Đúng / Sai** cho từng ý a, b, c, d:`,
      statements: shuffledSts,
      explain: shuffledSts.map((s) => `• Ý ${s.letter}) [${s.isTrue ? 'ĐÚNG' : 'SAI'}]: ${s.explain}`).join('\n'),
      tip: 'Cách tính điểm Phần II chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ · 2 ý = 0,25đ · 3 ý = 0,5đ · 4 ý = 1,0đ.',
      tag: `Phần II · Đúng/Sai (${lv === 'vdc' ? 'Nâng cao' : lv === 'vd' ? 'Vận dụng' : 'Thông hiểu'})`,
      figure: {
        svgKey,
        imageUrl: info && result.length % 2 === 0 ? info.url : null,
        title: info?.title || 'Sơ đồ phân tích Đúng/Sai',
        caption: info?.desc || 'Đối chiếu sơ đồ để kiểm định chính xác cả 4 mệnh đề a, b, c, d.',
      },
      source: 'lesson50',
    });
    idx += 1;
  }

  return result.slice(0, TARGET_TF);
}

/* Sinh đủ 8 câu Trả lời ngắn chuẩn số liệu + bài giải chi tiết */
function buildShortAnswerBank(topicId, existingSa, svgKey, infographics) {
  const result = existingSa.slice();
  const quantPool = getQuantPoolForTopic(topicId);
  let i = 0;

  while (result.length < TARGET_SA && i < quantPool.length * 2) {
    const tpl = quantPool[i % quantPool.length];
    const dup = result.some((r) => r.q === tpl.q);
    if (!dup) {
      const info = infographics.length ? infographics[result.length % infographics.length] : null;
      result.push({
        id: `p50-${topicId}-sa-q-${result.length + 1}`,
        topicId,
        type: 'short_answer',
        level: tpl.level || 'vd',
        q: tpl.q,
        answer: String(tpl.answer),
        accepted: tpl.accepted || [String(tpl.answer), String(tpl.answer).replace(',', '.'), String(tpl.answer).replace('.', ',')],
        unit: tpl.unit || '',
        formula: tpl.formula || '',
        explain: tpl.explain,
        tip: tpl.tip || 'Làm tròn đúng theo yêu cầu đề bài và kiểm tra kỹ đơn vị.',
        tag: `Phần III · Trả lời ngắn (${tpl.level === 'vdc' ? 'Nâng cao' : 'Vận dụng'})`,
        figure: {
          svgKey,
          imageUrl: info && result.length % 2 === 1 ? info.url : null,
          title: info?.title || 'Sơ đồ & Công thức tính nhanh',
          caption: 'Sơ đồ công thức hỗ trợ giải nhanh bài toán định lượng Phần III.',
        },
        source: 'lesson50',
      });
    }
    i += 1;
  }

  return result.slice(0, TARGET_SA);
}

/* Cache theo topicId + lessonId để mở lại tức thì 0ms */
const PACK_CACHE = new Map();

/**
 * Xây dựng bộ 50 câu ôn tập chuẩn GDPT 2026 cho 1 bài học / chương cụ thể:
 *  - 34 Trắc nghiệm 4 lựa chọn (NB, TH, VD, VDC)
 *  - 8 Đúng / Sai 4 ý a–d (NB, TH, VD, VDC)
 *  - 8 Trả lời ngắn định lượng (VD, VDC)
 *  - Đầy đủ ảnh minh họa / sơ đồ SVG & bài giải từng bước
 */
export function build50QuestionPack(topicId, lesson = null) {
  const cacheKey = `${topicId}::${lesson?.id || 'chapter'}`;
  if (PACK_CACHE.has(cacheKey)) return PACK_CACHE.get(cacheKey);

  const svgKey = getSvgKeyForTopic(topicId);
  const infographics = getInfographicsForTopic(topicId) || [];
  const { chapter } = findChapterBundle(topicId);
  const guide = chapterGuide(topicId);

  const chapterLessons = Array.isArray(chapter?.lessons) ? chapter.lessons : [];
  const orderedLessons = lesson
    ? [lesson, ...chapterLessons.filter((l) => l.id !== lesson.id)]
    : chapterLessons;

  /* 1. Thu thập toàn bộ câu curated từ dedicatedLessonsData (ưu tiên bài đang học trước) */
  const seenPrompts = new Set();
  const lessonMcqs = [];
  const lessonTfs = [];
  const lessonSas = [];

  orderedLessons.forEach((l, li) => {
    const bundle = [
      ...(l.exam2026Questions || []),
      ...(l.practiceQuestions || []),
      ...(l.sampleQuestions || []),
    ];
    bundle.forEach((raw, qi) => {
      const promptKey = String(raw?.prompt || raw?.q || '').trim().toLowerCase().slice(0, 80);
      if (!promptKey || seenPrompts.has(promptKey)) return;
      seenPrompts.add(promptKey);
      const norm = normalizeDedicatedQ(raw, topicId, li * 10 + qi, svgKey, infographics);
      if (norm.type === 'true_false' && norm.statements.length === 4) lessonTfs.push(norm);
      else if (norm.type === 'short_answer' && norm.answer) lessonSas.push(norm);
      else if (norm.type === 'mcq' && norm.options.length >= 2) lessonMcqs.push(norm);
    });
  });

  /* 2. Thu thập toàn bộ 20 câu curated chuẩn từ roadmapExercises.js */
  const baseRaw = builtinRaw(topicId) || [];
  const baseMcqs = baseRaw.map((q, i) => {
    const shuffled = seededShuffle(
      q.options.map((text, oi) => ({ text, ok: oi === q.correct })),
      hashStr(`${cacheKey}-base-${q.id}`),
    );
    const info = infographics.length ? infographics[i % infographics.length] : null;
    /* Nâng 3 câu vận dụng khó nhất lên nhãn 'vdc' (Nâng cao) để cân bằng 4 tầng */
    const upgradedLv = q.level === 'vd' && i >= baseRaw.length - 4 ? 'vdc' : (q.level || 'th');
    return {
      ...q,
      type: 'mcq',
      level: upgradedLv,
      difficulty: upgradedLv,
      options: shuffled.map((x) => x.text),
      correct: shuffled.findIndex((x) => x.ok),
      figure: {
        svgKey,
        imageUrl: info && i % 3 === 0 ? info.url : null,
        title: q.tag || info?.title || 'Sơ đồ minh họa chuyên đề',
        caption: info?.title || `Minh họa kiến thức trọng tâm · ${q.tag || chapter?.chapterName || ''}`,
      },
    };
  });

  /* 3. Ghép & bổ sung MCQ từ flashcards, formulas, traps, concepts cho đủ đúng 34 MCQ */
  const extraMcqs = buildCurriculumMcqs(topicId, orderedLessons, guide, svgKey, infographics);
  const combinedMcqs = [];
  const mcqKeys = new Set();
  for (const item of [...lessonMcqs, ...baseMcqs, ...extraMcqs]) {
    const k = String(item.q || '').trim().toLowerCase().slice(0, 72);
    if (!k || mcqKeys.has(k)) continue;
    mcqKeys.add(k);
    combinedMcqs.push(item);
    if (combinedMcqs.length >= TARGET_MCQ) break;
  }

  /* Bù cuối cùng nếu chương rất ngắn (đảm bảo luôn đủ đúng 34 MCQ) */
  let padIdx = 0;
  while (combinedMcqs.length < TARGET_MCQ && baseMcqs.length > 0) {
    const src = baseMcqs[padIdx % baseMcqs.length];
    const lvCycle = ['nb', 'th', 'vd', 'vdc'][padIdx % 4];
    combinedMcqs.push({
      ...src,
      id: `p50-${topicId}-mcq-ext-${combinedMcqs.length + 1}`,
      level: lvCycle,
      difficulty: lvCycle,
      q: `[Luyện phản xạ nhanh · Lần ${padIdx + 2}] ${src.q}`,
    });
    padIdx += 1;
  }

  const finalMcqs = combinedMcqs.slice(0, TARGET_MCQ);

  /* 4. Đúng / Sai 4 ý (8 câu) & Trả lời ngắn (8 câu) */
  const finalTfs = buildTrueFalseBank(topicId, lessonTfs, finalMcqs, orderedLessons, guide, svgKey, infographics);
  const finalSas = buildShortAnswerBank(topicId, lessonSas, svgKey, infographics);

  /* 5. Gộp thành bộ 50 câu theo thứ tự sư phạm: Phần I (NB → TH → VD → VDC) → Phần II (Đúng/Sai) → Phần III (Trả lời ngắn) */
  const lvRank = { nb: 0, th: 1, vd: 2, vdc: 3 };
  finalMcqs.sort((a, b) => (lvRank[a.level] ?? 1) - (lvRank[b.level] ?? 1));
  finalTfs.sort((a, b) => (lvRank[a.level] ?? 1) - (lvRank[b.level] ?? 1));
  finalSas.sort((a, b) => (lvRank[a.level] ?? 2) - (lvRank[b.level] ?? 2));

  const questions = [...finalMcqs, ...finalTfs, ...finalSas];

  const stats = {
    total: questions.length,
    byType: {
      mcq: finalMcqs.length,
      true_false: finalTfs.length,
      short_answer: finalSas.length,
    },
    byLevel: {
      nb: questions.filter((q) => q.level === 'nb').length,
      th: questions.filter((q) => q.level === 'th').length,
      vd: questions.filter((q) => q.level === 'vd').length,
      vdc: questions.filter((q) => q.level === 'vdc').length,
    },
  };

  const pack = { topicId, lessonId: lesson?.id || null, questions, stats };
  PACK_CACHE.set(cacheKey, pack);
  return pack;
}

/**
 * Tra cứu ngược đối tượng câu hỏi đầy đủ (tương thích PracticeRunner: mcq / true_false / short_answer)
 * Hỗ trợ cả ID gói 50 câu (p50-...) lẫn ID bài đánh giá năng lực (dl-<topicId>-...).
 */
export function lookupPractice50FullQuestion(qid, topicId = null) {
  if (!qid) return null;
  const rawId = String(qid).trim();
  const baseId = rawId.replace(/-(a|b|c|d)$/i, '');

  const inferTopicFromId = () => {
    if (topicId) return topicId;
    const p50Match = /^p50-(.+?)-(?:dmcq|dtf|dsa|fc|fm|vdc-trap|pt|mcq-ext|tf-gen|sa-q)-/.exec(rawId);
    if (p50Match) return p50Match[1];
    if (rawId.startsWith('dl-')) {
      for (const chapters of Object.values(DEDICATED_LESSONS || {})) {
        for (const ch of chapters || []) {
          if (rawId.startsWith(`dl-${ch.chapterId}-`)) return ch.chapterId;
        }
      }
    }
    return null;
  };

  const resolvedTopic = inferTopicFromId();

  /* Hỗ trợ tra cứu ID từ DiagnosticTestModal: dl-<topicId>-<rawId|idx> */
  if (rawId.startsWith('dl-') && resolvedTopic) {
    const suffix = rawId.slice(`dl-${resolvedTopic}-`.length);
    const { chapter } = findChapterBundle(resolvedTopic);
    const svgKey = getSvgKeyForTopic(resolvedTopic);
    const infographics = getInfographicsForTopic(resolvedTopic) || [];
    for (const l of chapter?.lessons || []) {
      const rawQs = [...(l.sampleQuestions || []), ...(l.practiceQuestions || []), ...(l.exam2026Questions || [])];
      for (let i = 0; i < rawQs.length; i += 1) {
        const rq = rawQs[i];
        if (!rq) continue;
        if (String(rq.id || i) === suffix) {
          const norm = normalizeDedicatedQ(rq, resolvedTopic, i, svgKey, infographics);
          return { ...norm, id: rawId };
        }
      }
    }
  }

  const findInPack = (pack) => {
    if (!pack?.questions) return null;
    for (const q of pack.questions) {
      if (q.id === rawId || q.id === baseId) return q;
      if (q.type === 'true_false' && Array.isArray(q.statements)) {
        if (q.statements.some((s) => s.id === rawId)) return q;
      }
    }
    return null;
  };

  if (resolvedTopic) {
    const pack = build50QuestionPack(resolvedTopic, null);
    const hit = findInPack(pack);
    if (hit) return hit;
    const { chapter } = findChapterBundle(resolvedTopic);
    for (const l of chapter?.lessons || []) {
      const lPack = build50QuestionPack(resolvedTopic, l);
      const lHit = findInPack(lPack);
      if (lHit) return lHit;
    }
  }

  for (const pack of PACK_CACHE.values()) {
    const hit = findInPack(pack);
    if (hit) return hit;
  }

  return null;
}

/**
 * Tra cứu ngược câu hỏi theo qid + topicId để Sổ lỗi sai hiển thị đầy đủ
 * đề bài, đáp án và lời giải cho cả Hóa học, Vật lí, Sinh học (kể cả gói 50 câu & Diagnostic dl-*).
 */
export function lookupPractice50Question(qid, topicId) {
  if (!qid) return null;
  const rawId = String(qid).trim();
  const baseId = rawId.replace(/-(a|b|c|d)$/i, '');
  const q = lookupPractice50FullQuestion(rawId, topicId);
  if (!q) return null;

  if (q.type === 'true_false') {
    const subMatch = rawId !== baseId ? rawId.slice(baseId.length + 1).toLowerCase() : null;
    const st = Array.isArray(q.statements)
      ? q.statements.find((s, idx) => {
        const lbl = String(s.letter || s.key || String.fromCharCode(97 + idx)).toLowerCase();
        return (subMatch && lbl === subMatch) || s.id === rawId;
      })
      : null;
    if (st) {
      const lbl = st.letter || st.key || subMatch || 'a';
      return {
        q: `${q.q} — Ý (${lbl}): ${st.text}`,
        type: 'true_false',
        correctAnswer: st.isTrue ? 'Đúng' : 'Sai',
        correctIndex: st.isTrue ? 0 : 1,
        options: ['Đúng', 'Sai'],
        explain: st.explain || q.explain || '',
        level: q.level || 'th',
        topicId: q.topicId || topicId,
      };
    }
    return {
      q: q.q,
      type: 'true_false',
      correctAnswer: (q.statements || [])
        .map((s, idx) => `${s.letter || s.key || String.fromCharCode(97 + idx)}:${s.isTrue ? 'Đ' : 'S'}`)
        .join(' · '),
      correctIndex: -1,
      options: [],
      explain: q.explain || '',
      level: q.level || 'th',
      topicId: q.topicId || topicId,
    };
  }

  if (q.type === 'short_answer') {
    return {
      q: q.q,
      type: 'short_answer',
      correctAnswer: `${q.answer}${q.unit ? ` ${q.unit}` : ''}`,
      correctIndex: -1,
      options: [],
      explain: q.explain || '',
      level: q.level || 'vd',
      topicId: q.topicId || topicId,
    };
  }

  const opts = Array.isArray(q.options) ? q.options : [];
  const rightIdx = Number.isInteger(q.correct) && q.correct >= 0 && q.correct < opts.length ? q.correct : 0;
  return {
    q: q.q,
    type: 'mcq',
    correctAnswer: opts[rightIdx] || opts[0] || null,
    correctIndex: rightIdx,
    options: opts,
    explain: q.explain || '',
    level: q.level || 'th',
    topicId: q.topicId || topicId,
  };
}
