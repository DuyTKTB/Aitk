/**
 * src/data/seoPillarDeepContent.js
 * -------------------------------------------------------------------
 * Lớp nâng cấp nội dung chiều sâu (Information Gain, Comparison Tables,
 * Quick Reference Cheat-Sheets, Deep Editorial Sections, CTR Titles &
 * pSEO Cluster Links) cho các từ khóa cạnh tranh cao nhất của ELEC Science AI.
 *
 * Thuần ESM (không phụ thuộc DOM/React) — dùng chung giữa:
 *   - src/data/seoPillarRoutes.js (Single Source of Truth)
 *   - scripts/prerender-seo-routes.mjs (Static HTML + Schema JSON-LD)
 *   - src/components/SeoPillarLanding.jsx (Rendered React DOM 100% đồng bộ)
 */

export const SEO_PILLAR_DEEP_OVERRIDES = {
  /* -------------------------------------------------------------------
     1. TRỢ LÝ AI GIẢI HÓA (GSC: 53 imp, Pos 1.4, CTR 0% → Tối ưu mạnh CTR)
     ------------------------------------------------------------------- */
  'tro-ly-ai-giai-hoa': {
    title: 'AI Giải Hóa Học Từ Ảnh Miễn Phí 2026 — Giải Từng Bước Chuẩn SGK · ELEC AI',
    description:
      'Chụp ảnh giải bài tập Hóa học 10, 11, 12 bằng AI miễn phí trong 3 giây: tự động cân bằng PTHH, tính mol, pH, hữu cơ Ester–Peptide, hiện công thức KaTeX và giải thích bản chất từng bước.',
    quickRefTable: {
      title: 'Các dạng bài tập Hóa học & KHTN mà Trợ lý AI ELEC giải chuẩn xác nhất',
      caption: 'Kết hợp AI thị giác đa phương thức với thuật toán tính toán xác định (BigInt + IUPAC 2026)',
      headers: ['Dạng bài tập', 'Lớp / Kỳ thi', 'Cách Trợ lý AI xử lý & kiểm chứng'],
      rows: [
        ['Cân bằng PTHH oxi hóa – khử phức tạp', 'Lớp 10, 11, 12', 'Tự xác định số oxi hóa, chất khử/oxi hóa và kiểm chứng bằng khử Gauss BigInt'],
        ['Tính mol, nồng độ, pH, chuẩn độ acid–base', 'Lớp 10, 11', 'Áp dụng chuẩn ĐKC 2026 (24,79 L/mol), bảo toàn khối lượng và bảo toàn điện tích'],
        ['Hóa hữu cơ: Ester, Carbohydrate, Amine, Peptide', 'Lớp 12 / THPTQG', 'Quy đổi công thức, biện luận đồng phân IUPAC, giải chi tiết Phần II Đúng/Sai & Phần III'],
        ['Pin điện hóa, Thế điện cực chuẩn & Điện phân', 'Lớp 12 GDPT 2018', 'Tra bảng thế điện cực chuẩn $E^0$, tính sức điện động $E^0_{pin}$ và định luật Faraday'],
        ['Bài tập Vật lí & Sinh học từ ảnh chụp đề', 'Lớp 10–12 / ĐGNL', 'Nhận diện tối đa 10 ảnh đề/lần, xuất công thức KaTeX sắc nét và chỉ rõ bẫy sai thường gặp'],
      ],
    },
    deepSections: [
      {
        heading: 'Vì sao Trợ lý AI Giải Hóa ELEC hạn chế sai số tính toán so với chatbot tổng quát?',
        body: 'Chatbot tổng quát thường bị lỗi cộng sai nguyên tử khối, cân bằng sai hệ số hoặc dùng nhầm điều kiện tiêu chuẩn cũ (22,4 L/mol thay vì 24,79 L/mol theo chương trình GDPT 2018). ELEC Science AI được huấn luyện hệ thống prompt chuyên sâu theo SGK Kết nối tri thức – Chân trời sáng tạo – Cánh diều, gắn trực tiếp dữ liệu nguyên tử khối IUPAC và kiểm chứng hệ số PTHH bằng đại số tuyến tính.',
        bullets: [
          'Chuẩn danh pháp quốc tế IUPAC mới (Iron, Copper, Sulfuric acid, Ester, Alkane...) song song chú thích tiếng Việt dễ hiểu.',
          '6 chế độ sư phạm linh hoạt: Tự động, Giải chi tiết, Gợi ý từng bước (Socratic), Kiểm tra vở bài làm, Ôn lý thuyết và Tạo bài tập tương tự.',
          'Tự động lưu câu hỏi khó vào Ghi chú và đẩy câu làm sai sang Sổ tay lỗi sai SRS để ôn lại trước kỳ thi.',
        ],
      },
    ],
    clusterLinks: [
      { href: '/can-bang-phuong-trinh-hoa-hoc', label: 'Máy cân bằng PTHH tự động' },
      { href: '/bang-tuan-hoan', label: 'Bảng tuần hoàn 118 nguyên tố IUPAC' },
      { href: '/bang-hoa-tri-nguyen-tu-khoi', label: 'Bảng hóa trị & Nguyên tử khối' },
      { href: '/cong-thuc/hoa-dkc-2026', label: 'Công thức Mol ĐKC 24,79 L/mol' },
      { href: '/cong-thuc/hoa-pin-2026', label: 'Công thức Pin điện hóa lớp 12' },
      { href: '/phuong-trinh/fe-hno3-loang', label: 'Cân bằng Fe + HNO₃ loãng' },
    ],
  },

  /* -------------------------------------------------------------------
     2. TRỘN ĐỀ TRẮC NGHIỆM ONLINE (Từ khóa thương mại cực nóng cho GV)
     ------------------------------------------------------------------- */
  'tron-de-trac-nghiem': {
    title: 'Trộn Đề Trắc Nghiệm Online Miễn Phí 2026 — Xuất Word A4 & Excel QM 2025 · ELEC AI',
    description:
      'Phần mềm trộn đề trắc nghiệm online miễn phí chuẩn Bộ GD 2025–2026 (Phần I, II Đúng/Sai, III Trả lời ngắn): giữ nguyên công thức MathType/OMML, xuất trọn bộ Word A4 đẹp + Excel chấm QM 2025 81 cột.',
    comparisonTable: {
      title: 'So sánh Trộn đề trên ELEC Science AI với phần mềm trộn đề cài đặt truyền thống',
      headers: ['Tiêu chí quan trọng', 'Trộn đề thủ công / App cài đặt cũ', 'ELEC Science AI (Web 100% Online)'],
      rows: [
        ['Cấu trúc 3 phần chuẩn Bộ GD&ĐT 2025–2026', 'Thường chỉ trộn tốt trắc nghiệm 4 lựa chọn A/B/C/D', 'Trộn chuẩn cả Phần I (TN), Phần II (Đúng/Sai a–d) và Phần III (Trả lời ngắn)'],
        ['Giữ nguyên công thức Toán/Lý/Hóa & Hình ảnh', 'Hay bị vỡ công thức, lệch khung hoặc mất ảnh', 'Giữ nguyên OMML/LaTeX, bảng biểu Markdown và tỷ lệ ảnh gốc chuẩn A4'],
        ['Cài đặt phần mềm trên máy tính', 'Phải tải file .exe, dễ xung đột phiên bản Word', 'Chạy trực tiếp trên trình duyệt Chrome/Edge/Safari, không cần cài đặt'],
        ['Xuất bộ file in ấn & chấm thi', 'Chỉ xuất rời rạc từng file đề', 'Xuất 1 file ZIP trọn bộ: Đề gốc, các Mã đề A4, Lời giải, Ma trận & Excel QM 2025 81 cột'],
        ['Chấm bài & Giao đề online', 'Phải dùng thêm nền tảng thứ hai', 'Tích hợp sẵn giao đề chống gian lận MediaPipe và chấm phiếu OMR bằng camera điện thoại'],
      ],
    },
    deepSections: [
      {
        heading: 'Bộ file ZIP chuẩn in ấn giáo viên nhận được sau khi trộn đề trên ELEC AI',
        body: 'Chỉ với 1 lần tải file Word (.docx) hoặc PDF đề gốc, hệ thống tự động nhận diện câu hỏi, tách Phần I/II/III, trộn nhiều mã đề (101, 102, 103, 104 hoặc 1101–1104) và đóng gói đầy đủ hồ sơ kiểm tra:',
        bullets: [
          'De_goc.docx & Ma_de_XXX.docx: Định dạng khổ giấy A4 chuẩn (Times New Roman 12pt, lề đóng gáy trái 2cm, bảng tiêu đề Sở/Trường – Mã đề – Số trang tự động, tự chia 4 cột/2 cột/1 cột theo độ dài đáp án).',
          'Dap_an_va_Loi_giai_Chi_tiet.docx: Bảng đáp án tổng hợp tất cả mã đề kèm hướng dẫn giải chi tiết từng câu.',
          'Dap_an_excel_app_QM_2025.xlsx: File Excel 81 cột chuẩn định dạng app chấm phiếu QM 2025 (40 câu TN + 8 câu Đúng/Sai a–d + 6 câu Trả lời ngắn) sẵn sàng nạp vào máy chấm ngay.',
          'Phieu_Tra_Loi_OMR_A4_ELEC.html & Khung-Ma-Tran-Dac-Ta.docx: Phiếu tô trắc nghiệm A4 sẵn in và khung ma trận đặc tả GDPT 2025.',
        ],
      },
    ],
    clusterLinks: [
      { href: '/so-sanh-phan-mem-tron-de-cham-thi', label: 'So sánh phần mềm trộn đề & chấm thi' },
      { href: '/phan-mem-tao-de-thi', label: 'Phần mềm tạo đề thi AI từ Word/PDF' },
      { href: '/cham-bai-trac-nghiem-tu-dong', label: 'Chấm phiếu trắc nghiệm OMR bằng điện thoại' },
      { href: '/cho-giao-vien', label: 'Hệ thống quản lý lớp học LMS cho giáo viên' },
      { href: '/de-thi-thpt-quoc-gia-2026', label: 'Cấu trúc đề thi THPT Quốc gia 2026' },
    ],
  },

  /* -------------------------------------------------------------------
     3. CÂN BẰNG PHƯƠNG TRÌNH HÓA HỌC (Từ khóa cực khó, volume khổng lồ)
     ------------------------------------------------------------------- */
  'can-bang-phuong-trinh-hoa-hoc': {
    title: 'Cân Bằng Phương Trình Hóa Học Online Tự Động (100% Chính Xác) · ELEC AI',
    description:
      'Công cụ cân bằng phương trình hóa học online miễn phí siêu nhanh bằng thuật toán khử Gauss BigInt: cân bằng chuẩn PTHH lớp 8–12, oxi hóa – khử, phương trình ion, chỉ rõ chất khử/oxi hóa và bảng kiểm tra nguyên tử.',
    quickRefTable: {
      title: 'Top 8 phương trình oxi hóa – khử kinh điển hay thi THPT 2026',
      caption: 'Bấm trực tiếp vào từng phương trình để xem chi tiết số oxi hóa, hiện tượng phản ứng và bài tập vận dụng',
      headers: ['Phản ứng hóa học', 'Hệ số cân bằng chuẩn', 'Chất khử / Chất oxi hóa'],
      rows: [
        ['Fe + HNO₃ (loãng) → Fe(NO₃)₃ + NO + H₂O', 'Fe + 4HNO₃ → Fe(NO₃)₃ + NO↑ + 2H₂O', 'Fe (khử) · HNO₃ (oxi hóa)'],
        ['Cu + HNO₃ (loãng) → Cu(NO₃)₂ + NO + H₂O', '3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO↑ + 4H₂O', 'Cu (khử) · HNO₃ (oxi hóa)'],
        ['Cu + H₂SO₄ (đặc, nóng) → CuSO₄ + SO₂ + H₂O', 'Cu + 2H₂SO₄ → CuSO₄ + SO₂↑ + 2H₂O', 'Cu (khử) · H₂SO₄ (oxi hóa)'],
        ['Fe + H₂SO₄ (đặc, nóng) → Fe₂(SO₄)₃ + SO₂ + H₂O', '2Fe + 6H₂SO₄ → Fe₂(SO₄)₃ + 3SO₂↑ + 6H₂O', 'Fe (khử) · H₂SO₄ (oxi hóa)'],
        ['Fe₂O₃ + CO → Fe + CO₂', 'Fe₂O₃ + 3CO → 2Fe + 3CO₂', 'CO (khử) · Fe₂O₃ (oxi hóa)'],
        ['Al + HCl → AlCl₃ + H₂', '2Al + 6HCl → 2AlCl₃ + 3H₂↑', 'Al (khử) · HCl (oxi hóa)'],
        ['Cu + HNO₃ (đặc) → Cu(NO₃)₂ + NO₂ + H₂O', 'Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O', 'Cu (khử) · HNO₃ (oxi hóa)'],
        ['Fe + HCl → FeCl₂ + H₂', 'Fe + 2HCl → FeCl₂ + H₂↑', 'Fe (khử) · HCl (oxi hóa)'],
      ],
    },
    deepSections: [
      {
        heading: 'Cơ chế cân bằng PTHH bằng Khử Gauss số nguyên lớn (BigInt) chính xác tuyệt đối',
        body: 'Khác với cách cân bằng nhẩm dễ sai với phương trình nhiều ẩn hoặc phương trình oxi hóa – khử hữu cơ, máy cân bằng PTHH của ELEC Science AI chuyển mỗi nguyên tố thành một phương trình bảo toàn nguyên tử tuyến tính và giải hệ ma trận bằng số nguyên lớn (BigInt). Nhờ vậy kết quả luôn là bộ hệ số nguyên dương tối giản 100%, không bị sai số dấu phẩy động và hỗ trợ cả phương trình ion có điện tích.',
      },
    ],
    clusterLinks: [
      { href: '/phuong-trinh', label: 'Kho 65+ Phương trình Hóa học THPT' },
      { href: '/phuong-trinh/fe-hno3-loang', label: 'Fe + HNO₃ loãng' },
      { href: '/phuong-trinh/cu-hno3-loang', label: 'Cu + HNO₃ loãng' },
      { href: '/phuong-trinh/cu-h2so4-dac-nong', label: 'Cu + H₂SO₄ đặc nóng' },
      { href: '/phuong-trinh/fe-h2so4-dac-nong', label: 'Fe + H₂SO₄ đặc nóng' },
      { href: '/phuong-trinh/al-hcl', label: 'Al + HCl' },
      { href: '/bang-hoa-tri-nguyen-tu-khoi', label: 'Bảng hóa trị & Nguyên tử khối' },
    ],
  },

  /* -------------------------------------------------------------------
     4. BẢNG TUẦN HOÀN HÓA HỌC (Từ khóa cực khó, 200k+ search/tháng)
     ------------------------------------------------------------------- */
  'bang-tuan-hoan': {
    title: 'Bảng Tuần Hoàn Hóa Học 118 Nguyên Tố IUPAC (Có Đọc Tên & Lớp Vỏ) · ELEC AI',
    description:
      'Tra cứu Bảng tuần hoàn các nguyên tố hóa học chuẩn IUPAC GDPT 2018 miễn phí: đầy đủ 118 nguyên tố, nguyên tử khối, cấu hình electron, độ âm điện, hóa trị, số oxi hóa và mô phỏng lớp vỏ 3D tương tác.',
    quickRefTable: {
      title: 'Tra cứu nhanh 12 nguyên tố quan trọng nhất trong đề thi Hóa học THPT',
      headers: ['Ký hiệu (Z)', 'Tên IUPAC (Tên Việt)', 'Nguyên tử khối', 'Cấu hình electron', 'Độ âm điện'],
      rows: [
        ['H (Z=1)', 'Hydrogen (Hiđro)', '1,008 (≈ 1)', '1s¹', '2,20'],
        ['C (Z=6)', 'Carbon (Cacbon)', '12,011 (≈ 12)', '[He] 2s² 2p²', '2,55'],
        ['N (Z=7)', 'Nitrogen (Nitơ)', '14,007 (≈ 14)', '[He] 2s² 2p³', '3,04'],
        ['O (Z=8)', 'Oxygen (Oxi)', '15,999 (≈ 16)', '[He] 2s² 2p⁴', '3,44'],
        ['Na (Z=11)', 'Sodium (Natri)', '22,990 (≈ 23)', '[Ne] 3s¹', '0,93'],
        ['Mg (Z=12)', 'Magnesium (Magiê)', '24,305 (≈ 24)', '[Ne] 3s²', '1,31'],
        ['Al (Z=13)', 'Aluminium (Nhôm)', '26,982 (≈ 27)', '[Ne] 3s² 3p¹', '1,61'],
        ['S (Z=16)', 'Sulfur (Lưu huỳnh)', '32,06 (≈ 32)', '[Ne] 3s² 3p⁴', '2,58'],
        ['Cl (Z=17)', 'Chlorine (Clo)', '35,45 (≈ 35,5)', '[Ne] 3s² 3p⁵', '3,16'],
        ['K (Z=19)', 'Potassium (Kali)', '39,098 (≈ 39)', '[Ar] 4s¹', '0,82'],
        ['Fe (Z=26)', 'Iron (Sắt)', '55,845 (≈ 56)', '[Ar] 3d⁶ 4s²', '1,83'],
        ['Cu (Z=29)', 'Copper (Đồng)', '63,546 (≈ 64)', '[Ar] 3d¹⁰ 4s¹', '1,90'],
      ],
    },
    clusterLinks: [
      { href: '/nguyen-to', label: 'Thư viện chi tiết 118 nguyên tố IUPAC' },
      { href: '/bang-hoa-tri-nguyen-tu-khoi', label: 'Bảng hóa trị & Nguyên tử khối đầy đủ' },
      { href: '/nguyen-to/fe', label: 'Nguyên tố Sắt (Fe, Z=26)' },
      { href: '/nguyen-to/cu', label: 'Nguyên tố Đồng (Cu, Z=29)' },
      { href: '/nguyen-to/na', label: 'Nguyên tố Natri (Na, Z=11)' },
      { href: '/nguyen-to/cl', label: 'Nguyên tố Clo (Cl, Z=17)' },
      { href: '/kien-thuc/hoa-hoc/bang-tuan-hoan', label: 'Lý thuyết Bảng tuần hoàn lớp 10' },
    ],
  },

  /* -------------------------------------------------------------------
     5. GIẢI BÀI TẬP BẰNG AI (Từ khóa cực khó)
     ------------------------------------------------------------------- */
  'giai-bai-tap-bang-ai': {
    title: 'Giải Bài Tập Bằng AI Miễn Phí 2026 — Chụp Ảnh Giải Toán Lý Hóa Sinh · ELEC AI',
    description:
      'Web & App giải bài tập bằng AI miễn phí không cần cài đặt: chụp tối đa 10 ảnh đề Toán, Vật lí, Hóa học, Sinh học lớp 6–12, nhận lời giải từng bước chuẩn SGK GDPT 2018 & công thức KaTeX rõ nét.',
    comparisonTable: {
      title: 'So sánh cách giải bài tập trên ELEC AI với cách tra mạng truyền thống',
      headers: ['Tiêu chí', 'Tìm lời giải tĩnh trên mạng', 'Giải bài tập bằng AI trên ELEC AI'],
      rows: [
        ['Bài tập biến đổi số liệu / đề mới của cô', 'Không có sẵn đáp án trùng khớp', 'Giải mới trực tiếp theo đúng số liệu trong ảnh chụp của bạn'],
        ['Tốc độ & số lượng ảnh tải lên', 'Phải gõ từng chữ đề bài rất lâu', 'Chụp/tải lên tối đa 10 ảnh đề cùng lúc, trả lời trong vài giây'],
        ['Học hiểu bản chất hay chỉ chép đáp án', 'Chỉ hiện bài giải cứng, không hỏi lại được', 'Có chế độ Socratic (gợi ý từng bước) và cho hỏi tiếp mọi dòng chưa hiểu'],
        ['Kiểm chứng tính toán khoa học', 'Dễ dính lời giải sai do người dùng đăng', 'Tích hợp máy cân bằng PTHH BigInt, Bảng tuần hoàn IUPAC & Casio 580'],
      ],
    },
    clusterLinks: [
      { href: '/app-giai-bai-tap-bang-camera', label: 'App chụp ảnh giải bài tập bằng camera' },
      { href: '/tro-ly-ai-giai-hoa', label: 'Trợ lý AI giải Hóa học từng bước' },
      { href: '/gia-su-ai', label: 'Gia sư AI kèm học 1-1 online 24/7' },
      { href: '/can-bang-phuong-trinh-hoa-hoc', label: 'Cân bằng PTHH tự động' },
      { href: '/cong-thuc', label: 'Sổ tay 25+ Công thức GDPT 2026' },
    ],
  },

  /* -------------------------------------------------------------------
     6. PHÒNG THI ẢO & LUYỆN THI THPT QUỐC GIA (GSC: 25 imp, Pos 5.7)
     ------------------------------------------------------------------- */
  'phong-thi-ao': {
    title: 'Phòng Thi Ảo THPT Quốc Gia 2026 & ĐGNL Miễn Phí — 66+ Đề 3 Phần · ELEC AI',
    description:
      'Thi thử THPT Quốc gia 2026 & ĐGNL (HSA, TSA, V-ACT) miễn phí chuẩn 3 phần Bộ GD&ĐT: bấm giờ 50 phút, chấm điểm lũy tiến Đúng/Sai (0,1–0,25–0,5–1,0đ), lời giải chi tiết và tự lưu câu sai SRS.',
    clusterLinks: [
      { href: '/de-thi-thpt-quoc-gia-2026', label: 'Đề thi THPT Quốc gia 2026 mới nhất' },
      { href: '/de-thi', label: 'Kho 66+ Đề thi thử THPT & ĐGNL' },
      { href: '/de-thi/official-sinh-thpt-2026-0435', label: 'Đề thi Sinh học THPT 2026 mã 0435' },
      { href: '/de-thi/free-2026-thanhhoa-01', label: 'Đề thi thử Hóa học Thanh Hóa 2026' },
      { href: '/tinh-diem-tot-nghiep-thpt-2026', label: 'Tính điểm tốt nghiệp THPT 2026 (50-50)' },
    ],
  },

  'luyen-thi-thpt-quoc-gia': {
    title: 'Luyện Thi THPT Quốc Gia 2026 Miễn Phí — Đề Thi Thử 3 Phần & Lộ Trình · ELEC AI',
    description:
      'Ôn thi THPT Quốc gia 2026 chuẩn Bộ GD&ĐT miễn phí trên ELEC AI: 66+ đề thi thử Lý–Hóa–Sinh–ĐGNL có đáp án chi tiết, 125 chuyên đề GDPT 2018, công cụ tính điểm tốt nghiệp 50-50 & tra điểm chuẩn 105 trường ĐH.',
    clusterLinks: [
      { href: '/de-thi-thpt-quoc-gia-2026', label: 'Tổng hợp Đề thi THPT Quốc gia 2026' },
      { href: '/tinh-diem-tot-nghiep-thpt-2026', label: 'Cách tính điểm tốt nghiệp THPT 2026' },
      { href: '/diem-chuan', label: 'Tra cứu điểm chuẩn 105 Trường ĐH 2025–2026' },
      { href: '/cong-thuc', label: 'Sổ tay công thức Lý Hóa Sinh 2026' },
      { href: '/kien-thuc', label: '125 Chuyên đề kiến thức THPT' },
    ],
  },

  /* -------------------------------------------------------------------
     7. TRA CỨU ĐIỂM CHUẨN & TÍNH ĐIỂM XÉT TUYỂN (Từ khóa mùa thi cực nóng)
     ------------------------------------------------------------------- */
  'tra-cuu-diem-chuan': {
    title: 'Tra Cứu Điểm Chuẩn Đại Học 2025 – 2026 (105 Trường ĐH & ĐGNL) · ELEC AI',
    description:
      'Tra cứu điểm chuẩn đại học 2025–2026 chính xác cho 105 trường top đầu (Bách khoa, Kinh tế Quốc dân, Ngoại thương, Y Hà Nội, ĐHQG...) theo tổ hợp A00, A01, B00, D01, D07 và ĐGNL HSA/TSA/V-ACT.',
    quickRefTable: {
      title: 'Truy cập nhanh điểm chuẩn nhóm trường Đại học Top đầu 2025–2026',
      headers: ['Trường Đại học', 'Mã trường', 'Nhóm ngành tiêu biểu', 'Khối xét tuyển chính'],
      rows: [
        ['Đại học Bách khoa Hà Nội (HUST)', 'BKA', 'KHMT, CNTT, Bán dẫn, Tự động hóa, Kỹ thuật Hóa', 'A00, A01, K00, TSA'],
        ['Đại học Kinh tế Quốc dân (NEU)', 'KHA / NEU', 'Kinh tế, Tài chính, Marketing, Khoa học dữ liệu', 'A00, A01, D01, D07'],
        ['Trường ĐH Ngoại thương (FTU)', 'NTH / FTU', 'Kinh tế đối ngoại, Logistics, Tài chính quốc tế', 'A00, A01, D01, D07'],
        ['Trường ĐH Công nghệ – ĐHQGHN (UET)', 'QHI', 'Khoa học máy tính, Trí tuệ nhân tạo, Vi mạch', 'A00, A01, HSA'],
        ['Trường ĐH Y Hà Nội (HMU)', 'YHB / YHA', 'Y khoa, Răng Hàm Mặt, Dược, Y học dự phòng', 'B00, B08'],
        ['Trường ĐH Sư phạm Hà Nội (HNUE)', 'SPH / HNUE', 'Sư phạm Toán, Lý, Hóa, Sinh, Tin học, Tiếng Anh', 'A00, A01, B00, D01'],
      ],
    },
    clusterLinks: [
      { href: '/diem-chuan', label: 'Danh bạ Điểm chuẩn 105 Trường Đại học' },
      { href: '/diem-chuan/bka', label: 'Điểm chuẩn ĐH Bách khoa Hà Nội (BKA)' },
      { href: '/diem-chuan/neu', label: 'Điểm chuẩn ĐH Kinh tế Quốc dân (NEU)' },
      { href: '/diem-chuan/ftu', label: 'Điểm chuẩn ĐH Ngoại thương (FTU)' },
      { href: '/diem-chuan/qhi', label: 'Điểm chuẩn ĐH Công nghệ – ĐHQGHN (QHI)' },
      { href: '/diem-chuan/yha', label: 'Điểm chuẩn ĐH Y Hà Nội (YHA)' },
      { href: '/diem-chuan/hnue', label: 'Điểm chuẩn ĐH Sư phạm Hà Nội (HNUE)' },
      { href: '/tinh-diem-tot-nghiep-thpt-2026', label: 'Tính điểm tốt nghiệp THPT 2026 (50-50)' },
    ],
  },

  'tinh-diem-xet-tuyen-dai-hoc': {
    title: 'Tính Điểm Xét Tuyển Đại Học 2026 & Điểm Ưu Tiên Tự Động (Chuẩn Bộ GD) · ELEC AI',
    description:
      'Công cụ tính điểm xét tuyển Đại học 2026 & tính điểm ưu tiên giảm trừ từ mốc 22,5 chuẩn Thông tư Bộ GD&ĐT cho tổ hợp A00, A01, B00, D01, D07, kèm gợi ý trường vừa tầm từ dữ liệu 105 trường ĐH.',
    quickRefTable: {
      title: 'Công thức tính Điểm ưu tiên xét tuyển Đại học từ mốc 22,5 điểm',
      headers: ['Mức tổng điểm 3 môn', 'Công thức tính điểm ưu tiên thực tế', 'Ví dụ (Mức ưu tiên gốc = 0,75đ)'],
      rows: [
        ['Dưới 22,50 điểm', 'Điểm ưu tiên = Mức ưu tiên gốc (KV + ĐT)', 'Đạt 21,0đ → Cộng nguyên +0,75đ = 21,75đ'],
        ['Từ 22,50 điểm trở lên', 'Điểm ƯT = [(30 − Tổng 3 môn) / 7,5] × Mức ƯT gốc', 'Đạt 26,25đ → [(30 − 26,25)/7,5] × 0,75 = +0,375đ'],
        ['Đạt 30,00 điểm', 'Điểm ưu tiên thực tế = 0,00 điểm', 'Không vượt trần thang điểm 30'],
      ],
    },
    clusterLinks: [
      { href: '/tinh-diem-tot-nghiep-thpt-2026', label: 'Tính điểm tốt nghiệp THPT 2026 (50% thi + 50% học bạ)' },
      { href: '/diem-chuan', label: 'Tra cứu điểm chuẩn 105 Trường Đại học' },
      { href: '/dinh-huong-nghe-nghiep', label: 'Trắc nghiệm hướng nghiệp RIASEC AI' },
    ],
  },

  /* -------------------------------------------------------------------
     8. BẢNG PHẤN TƯƠNG TÁC (GSC: 40 imp, Pos 3.1, CTR 0% → Tối ưu CTR!)
     ------------------------------------------------------------------- */
  'bang-phan-tuong-tac': {
    title: 'Bảng Phấn Online Miễn Phí — Bảng Trắng Dạy Học & Vẽ Công Thức AI · ELEC AI',
    description:
      'Bảng phấn & bảng trắng tương tác online miễn phí cho giáo viên, học sinh: viết vẽ mượt trên laptop/iPad, chèn công thức Toán Lý Hóa LaTeX, lưới đồ thị, lưu ảnh PNG bài giảng chỉ 1 chạm.',
  },

  /* -------------------------------------------------------------------
     9. PHẦN MỀM TẠO ĐỀ THI & CHẤM BÀI OMR (Từ khóa giáo viên cực nóng)
     ------------------------------------------------------------------- */
  'phan-mem-tao-de-thi': {
    title: 'Phần Mềm Tạo Đề Thi Trắc Nghiệm Online Miễn Phí Bằng AI (Chuẩn 2026) · ELEC AI',
    description:
      'Tạo đề thi trắc nghiệm online bằng AI trong 60 giây: nhập từ Word/PDF/Ảnh, sinh đề theo ma trận 3 phần GDPT 2025–2026, trộn nhiều mã đề Word A4, giao bài lớp học & chống gian lận MediaPipe.',
    clusterLinks: [
      { href: '/tron-de-trac-nghiem', label: 'Trộn đề trắc nghiệm Word A4 & Excel QM 2025' },
      { href: '/so-sanh-phan-mem-tron-de-cham-thi', label: 'So sánh phần mềm trộn đề & chấm thi' },
      { href: '/cham-bai-trac-nghiem-tu-dong', label: 'Chấm phiếu OMR tự động bằng điện thoại' },
      { href: '/cho-giao-vien', label: 'Quản lý lớp học & bảng điểm LMS' },
    ],
  },

  'cham-bai-trac-nghiem-tu-dong': {
    title: 'Chấm Bài Trắc Nghiệm Bằng Điện Thoại Miễn Phí 2026 (OMR 3 Phần) · ELEC AI',
    description:
      'Phần mềm chấm bài trắc nghiệm tự động bằng camera điện thoại chuẩn phiếu mới Bộ GD&ĐT 2025–2026: quét chấm Phần I, II Đúng/Sai, III Trả lời ngắn trong 2 giây/bài, thống kê phổ điểm & xuất Excel.',
    clusterLinks: [
      { href: '/tron-de-trac-nghiem', label: 'Trộn đề & in phiếu OMR A4 ELEC' },
      { href: '/so-sanh-phan-mem-tron-de-cham-thi', label: 'So sánh phần mềm trộn đề & chấm OMR' },
      { href: '/phan-mem-tao-de-thi', label: 'Tạo đề thi trắc nghiệm từ Word/PDF' },
    ],
  },
};

/**
 * 5 Trang Pillar MỚI nhắm thẳng các từ khóa KHÓ có lượng tìm kiếm cực lớn
 * tại Việt Nam năm 2026 (được gộp thẳng vào SEO_PILLAR_ROUTES).
 */
export const NEW_HARD_KEYWORD_PILLAR_ROUTES = [
  {
    slug: 'tinh-diem-tot-nghiep-thpt-2026',
    appPage: 'pillar-tinh-diem-tot-nghiep-2026',
    targetAppHash: '#admission',
    kind: 'pillar',
    group: 3,
    label: 'Tính Điểm Tốt Nghiệp THPT 2026 (Tỷ Lệ 50-50)',
    title: 'Cách Tính Điểm Tốt Nghiệp THPT 2026 Chuẩn Bộ GD (Tỷ Lệ 50% Thi – 50% Học Bạ) · ELEC AI',
    description:
      'Công cụ tính điểm xét tốt nghiệp THPT 2026 tự động chuẩn Thông tư mới Bộ GD&ĐT: áp dụng công thức 50% điểm thi 4 môn + 50% ĐTB học bạ lớp 10 (×1), lớp 11 (×2), lớp 12 (×3), tự kiểm tra điểm liệt và đậu/trượt.',
    keywords:
      'cách tính điểm tốt nghiệp THPT 2026, tính điểm tốt nghiệp THPT 2026, công thức tính điểm xét tốt nghiệp THPT 2026, tính điểm tốt nghiệp 50 50, cách tính điểm học bạ lớp 10 11 12, điểm liệt tốt nghiệp THPT 2026, tính điểm xét tốt nghiệp online',
    h1: 'Cách Tính Điểm Tốt Nghiệp THPT 2026 Online (Chuẩn Công Thức 50% Thi – 50% Học Bạ)',
    intro:
      'Từ kỳ thi Tốt nghiệp THPT theo chương trình GDPT 2018 (áp dụng năm 2025–2026), tỷ lệ tính điểm xét tốt nghiệp chính thức đổi từ 70/30 sang 50% điểm 4 môn thi tốt nghiệp và 50% điểm trung bình các năm học THPT (có trọng số lớp 10 ×1, lớp 11 ×2, lớp 12 ×3). Công cụ miễn phí trên ELEC Science AI giúp học sinh lớp 12 tính chính xác điểm xét tốt nghiệp (ĐXTN) và đối chiếu ngay với 105 trường Đại học.',
    ctaLabel: 'Mở máy tính điểm tốt nghiệp 2026 ngay',
    specs: {
      subject: 'Xét tốt nghiệp THPT 2026 (2 môn bắt buộc Toán, Văn + 2 môn tự chọn) & Học bạ lớp 10–12',
      method: 'ĐXTN = [(Tổng 4 môn thi + Điểm KK)/4 + ĐTB các năm học]/2 + Điểm ưu tiên',
      audience: 'Học sinh lớp 12, thí sinh tự do, phụ huynh và giáo viên chủ nhiệm THPT',
    },
    quickRefTable: {
      title: 'Công thức chính thức tính Điểm xét tốt nghiệp THPT 2026 (Thông tư mới Bộ GD&ĐT)',
      caption: 'Thí sinh đỗ tốt nghiệp khi không có môn thi nào bị điểm liệt (≤ 1,0 điểm) và ĐXTN ≥ 5,00 điểm',
      headers: ['Thành phần điểm', 'Công thức chuẩn 2026', 'Lưu ý quan trọng'],
      rows: [
        ['1. ĐTB các năm học THPT', 'ĐTB = (ĐTB lớp 10 × 1 + ĐTB lớp 11 × 2 + ĐTB lớp 12 × 3) / 6', 'Tính đủ cả 3 năm cấp 3; lớp 12 chiếm hệ số 3 (50% học bạ)'],
        ['2. Điểm trung bình 4 môn thi', '(Điểm Toán + Điểm Văn + Môn tự chọn 1 + Môn tự chọn 2 + Tổng Điểm KK) / 4', 'Chỉ thi 4 môn (bỏ bài thi tổ hợp 6 môn cũ); mỗi môn > 1,0đ'],
        ['3. Điểm xét tốt nghiệp (ĐXTN)', 'ĐXTN = (Điểm TB 4 môn thi + ĐTB các năm học THPT) / 2 + Điểm ưu tiên', 'Làm tròn đến 2 chữ số thập phân; đạt ≥ 5,00 điểm là Đậu'],
        ['4. Điểm khuyến khích (KK)', 'Giải HSG Quốc gia/Tỉnh, Nghề, KHKT theo quy định Bộ GD&ĐT', 'Lưu ý: Chứng chỉ Ngoại ngữ (IELTS...) chỉ miễn thi môn Ngoại ngữ, KHÔNG còn cộng điểm 10 quy đổi vào ĐXTN'],
      ],
    },
    deepSections: [
      {
        heading: 'Ví dụ minh họa cách tính điểm xét tốt nghiệp THPT 2026 chi tiết',
        body: 'Giả sử học sinh lớp 12 có điểm tổng kết cả năm: Lớp 10 = 7,8; Lớp 11 = 8,0; Lớp 12 = 8,4. Điểm thi tốt nghiệp 4 môn: Toán = 7,6; Ngữ văn = 7,25; Hóa học = 8,25; Vật lí = 7,5. Không có điểm khuyến khích, thuộc Khu vực 2 nông thôn (ưu tiên 0,25 điểm):',
        bullets: [
          'Bước 1 — Tính ĐTB 3 năm học bạ: (7,8 × 1 + 8,0 × 2 + 8,4 × 3) / 6 = (7,8 + 16,0 + 25,2) / 6 = 49,0 / 6 ≈ 8,17.',
          'Bước 2 — Tính Điểm trung bình 4 môn thi: (7,6 + 7,25 + 8,25 + 7,5) / 4 = 30,6 / 4 = 7,65.',
          'Bước 3 — Tính ĐXTN cuối cùng: (7,65 + 8,17) / 2 + 0,25 = 7,91 + 0,25 = 8,16 điểm (Đạt tốt nghiệp loại Khá/Giỏi, không môn nào dưới 1,0).',
        ],
      },
    ],
    highlights: [
      'Cập nhật 100% quy chế thi Tốt nghiệp THPT 2025–2026 tỷ lệ 50% điểm thi – 50% học bạ 3 năm (hệ số 1–2–3).',
      'Tự động cảnh báo nếu có môn thi ≤ 1,0 điểm (điểm liệt) và chỉ rõ số điểm tối thiểu cần đạt ở các môn còn lại.',
      'Tính song song Điểm xét tuyển Đại học (A00, A01, B00, D01, D07) có áp dụng công thức giảm trừ điểm ưu tiên từ mốc 22,5.',
      'Kết nối trực tiếp dữ liệu điểm chuẩn 105 trường Đại học để gợi ý danh sách ngành An toàn – Vừa sức – Mục tiêu.',
    ],
    steps: [
      'Nhập điểm trung bình cả năm lớp 10, lớp 11, lớp 12 (học bạ) và điểm dự kiến 4 môn thi tốt nghiệp.',
      'Chọn diện ưu tiên (nếu có) và điểm khuyến khích để hệ thống tự áp dụng công thức 50-50 của Bộ GD&ĐT.',
      'Xem ngay kết quả Đậu/Trượt tốt nghiệp và chuyển sang tab Tra cứu điểm chuẩn để so sánh với 105 trường Đại học.',
    ],
    faqs: [
      {
        q: 'Năm 2026 điểm tốt nghiệp THPT tính theo tỷ lệ bao nhiêu?',
        a: 'Theo quy chế thi tốt nghiệp THPT mới của Bộ GD&ĐT áp dụng từ 2025–2026, điểm xét tốt nghiệp tính theo tỷ lệ 50% điểm 4 môn thi tốt nghiệp và 50% điểm trung bình 3 năm học THPT (lớp 10 hệ số 1, lớp 11 hệ số 2, lớp 12 hệ số 3).',
      },
      {
        q: 'Điểm liệt thi tốt nghiệp THPT 2026 là bao nhiêu?',
        a: 'Mức điểm liệt vẫn là từ 1,0 điểm trở xuống (≤ 1,0 điểm) ở bất kỳ môn thi nào trong 4 môn xét tốt nghiệp.',
      },
      {
        q: 'Có chứng chỉ IELTS 4.0 trở lên năm 2026 có được quy đổi thành 10 điểm xét tốt nghiệp không?',
        a: 'Không. Từ năm 2025–2026, chứng chỉ Ngoại ngữ hợp lệ vẫn được miễn thi môn Ngoại ngữ để xét công nhận tốt nghiệp, nhưng không còn được quy đổi thành điểm 10 để cộng vào công thức tính ĐXTN.',
      },
      {
        q: 'ĐXTN đạt bao nhiêu điểm thì đỗ tốt nghiệp THPT 2026?',
        a: 'Thí sinh đủ điều kiện dự thi, không bị kỷ luật hủy kết quả, tất cả các môn thi đều đạt trên 1,0 điểm và có ĐXTN từ 5,00 điểm trở lên sẽ được công nhận tốt nghiệp THPT.',
      },
    ],
    relatedSlugs: ['tinh-diem-xet-tuyen-dai-hoc', 'tra-cuu-diem-chuan', 'de-thi-thpt-quoc-gia-2026', 'luyen-thi-thpt-quoc-gia', 'hoc-tap-lop-12'],
    clusterLinks: [
      { href: '/diem-chuan', label: 'Tra cứu Điểm chuẩn 105 Trường ĐH 2025–2026' },
      { href: '/diem-chuan/bka', label: 'Điểm chuẩn ĐH Bách khoa Hà Nội' },
      { href: '/diem-chuan/neu', label: 'Điểm chuẩn ĐH Kinh tế Quốc dân' },
      { href: '/diem-chuan/ftu', label: 'Điểm chuẩn ĐH Ngoại thương' },
      { href: '/de-thi', label: 'Kho 66+ Đề thi thử THPT Quốc gia' },
    ],
  },

  {
    slug: 'bang-hoa-tri-nguyen-tu-khoi',
    appPage: 'pillar-bang-hoa-tri',
    targetAppHash: '#periodic',
    kind: 'pillar',
    group: 5,
    label: 'Bảng Hóa Trị, Nguyên Tử Khối & Bảng Tính Tan',
    title: 'Bảng Hóa Trị, Nguyên Tử Khối & Bài Ca Hóa Trị Đầy Đủ Nhất (Chuẩn IUPAC 2026) · ELEC AI',
    description:
      'Tra cứu nhanh Bảng hóa trị các nguyên tố hóa học lớp 8–12, Bảng nguyên tử khối chuẩn IUPAC (GDPT 2018), hóa trị nhóm nguyên tử (OH, NO₃, SO₄, CO₃, PO₄), bảng tính tan và Bài ca hóa trị siêu dễ thuộc.',
    keywords:
      'bảng hóa trị, bảng hóa trị lớp 8, bảng hóa trị các nguyên tố hóa học, bảng nguyên tử khối, nguyên tử khối các nguyên tố, bảng tính tan hóa học, bài ca hóa trị dễ nhớ, hóa trị nhóm nguyên tử',
    h1: 'Bảng Hóa Trị, Nguyên Tử Khối & Bảng Tính Tan Hóa Học (Chuẩn IUPAC 2026)',
    intro:
      'Bảng hóa trị và nguyên tử khối là nền tảng bắt buộc để lập công thức hóa học, cân bằng phương trình và tính số mol từ lớp 8 đến luyện thi THPT Quốc gia. ELEC Science AI tổng hợp trọn bộ Bảng hóa trị chuẩn danh pháp IUPAC GDPT 2018, bảng hóa trị 7 nhóm nguyên tử phổ biến, quy tắc tính tan nhanh và Bài ca hóa trị dễ nhớ nhất.',
    ctaLabel: 'Mở Bảng Tuần Hoàn Tương Tác 118 Nguyên Tố',
    specs: {
      subject: 'Hóa học THCS (Lớp 8, 9) & THPT (Lớp 10, 11, 12 — Chương trình GDPT 2018)',
      method: 'Chuẩn danh pháp IUPAC kèm tên tiếng Việt truyền thống, kết nối trực tiếp 118 trang nguyên tố chi tiết',
      audience: 'Học sinh mất gốc Hóa, học sinh lớp 8–12 cần tra cứu nhanh hóa trị & nguyên tử khối',
    },
    quickRefTable: {
      title: 'Bảng Hóa Trị & Nguyên Tử Khối 20 Nguyên Tố + 7 Nhóm Nguyên Tử Hay Thi Nhất',
      caption: 'Giá trị nguyên tử khối làm tròn theo chuẩn bài tập phổ thông Việt Nam',
      headers: ['Ký hiệu / Nhóm', 'Tên IUPAC (Tên Việt)', 'Nguyên tử khối (M)', 'Hóa trị thường gặp'],
      rows: [
        ['H', 'Hydrogen (Hiđro)', '1', 'I'],
        ['O', 'Oxygen (Oxi)', '16', 'II'],
        ['C', 'Carbon (Cacbon)', '12', 'IV, II'],
        ['N', 'Nitrogen (Nitơ)', '14', 'III, II, IV (V trong HNO₃)'],
        ['Na', 'Sodium (Natri)', '23', 'I'],
        ['K', 'Potassium (Kali)', '39', 'I'],
        ['Ag', 'Silver (Bạc)', '108', 'I'],
        ['Mg', 'Magnesium (Magiê)', '24', 'II'],
        ['Ca', 'Calcium (Canxi)', '40', 'II'],
        ['Ba', 'Barium (Bari)', '137', 'II'],
        ['Zn', 'Zinc (Kẽm)', '65', 'II'],
        ['Cu', 'Copper (Đồng)', '64', 'II, I'],
        ['Al', 'Aluminium (Nhôm)', '27', 'III'],
        ['Fe', 'Iron (Sắt)', '56', 'II, III'],
        ['Cl', 'Chlorine (Clo)', '35,5', 'I (trong muối chloride)'],
        ['S', 'Sulfur (Lưu huỳnh)', '32', 'II, IV, VI'],
        ['P', 'Phosphorus (Photpho)', '31', 'III, V'],
        ['–OH (Hydroxide)', 'Nhóm hiđroxit', '17', 'I'],
        ['–NO₃ (Nitrate)', 'Gốc nitrat', '62', 'I'],
        ['=SO₄ (Sulfate)', 'Gốc sunfat', '96', 'II'],
        ['=CO₃ (Carbonate)', 'Gốc cacbonat', '60', 'II'],
        ['≡PO₄ (Phosphate)', 'Gốc photphat', '95', 'III'],
      ],
    },
    deepSections: [
      {
        heading: 'Bài ca hóa trị siêu dễ thuộc cho học sinh THCS & THPT',
        body: 'Học thuộc nhanh hóa trị các nguyên tố thường gặp qua 4 khổ thơ quen thuộc: "Kali (K), Iot (I), Hiđro (H) / Natri (Na) với Bạc (Ag), Clo (Cl) một loài / Là hóa trị I em ơi / Nhớ ghi cho kỹ khỏi hoài phân vân. Magiê (Mg), Kẽm (Zn) với Thủy ngân (Hg) / Oxi (O), Đồng (Cu), Thiếc (Sn) thêm phần Bari (Ba) / Cuối cùng thêm chú Canxi (Ca) / Hóa trị II đó có gì khó khăn! Bác Nhôm (Al) hóa trị III lần / Ghi sâu trí nhớ khi cần có ngay. Cacbon (C), Silic (Si) này đây / Có hóa trị IV không ngày nào quên. Sắt (Fe) kia kể cũng lắm phiền / II, III lên xuống nhớ liền ngay thôi!"',
      },
      {
        heading: 'Mẹo nhớ Bảng tính tan trong 30 giây không cần học vẹt',
        body: 'Quy tắc vàng giải nhanh phương trình trao đổi ion và nhận biết kết tủa:',
        bullets: [
          'Tất cả muối của Na⁺, K⁺, NH₄⁺ và tất cả muối Nitrate (–NO₃) đều TAN trong nước.',
          'Muối Chloride (–Cl) hầu hết tan, TRỪ AgCl (kết tủa trắng) và PbCl₂ (ít tan).',
          'Muối Sulfate (=SO₄) hầu hết tan, TRỪ BaSO₄ (trắng, không tan trong acid), PbSO₄ và CaSO₄ (ít tan).',
          'Muối Carbonate (=CO₃), Phosphate (≡PO₄) và Base (–OH) hầu hết KHÔNG TAN, trừ nhóm kiềm (Na, K, Ba, Ca, NH₄⁺).',
        ],
      },
    ],
    highlights: [
      'Đầy đủ nguyên tử khối, hóa trị và số oxi hóa của 20+ nguyên tố trọng tâm và 7 gốc acid/base thường gặp.',
      'Song ngữ tên quốc tế IUPAC chuẩn GDPT 2018 và tên tiếng Việt truyền thống giúp học sinh lớp 8–12 dễ tra cứu.',
      'Liên kết trực tiếp từng nguyên tố tới 118 trang phân tích cấu hình electron, tính chất hóa học và phản ứng minh họa.',
      'Tích hợp ngay Máy cân bằng PTHH tự động và Trợ lý AI giải Hóa học miễn phí.',
    ],
    steps: [
      'Tra cứu nhanh ký hiệu, nguyên tử khối và hóa trị trong bảng tổng hợp phía trên.',
      'Áp dụng quy tắc hóa trị (a × x = b × y) để lập công thức phân tử chính xác.',
      'Mở Bảng tuần hoàn tương tác hoặc Máy cân bằng PTHH trên ELEC AI để kiểm chứng phản ứng và làm quiz ghi nhớ.',
    ],
    faqs: [
      {
        q: 'Quy tắc hóa trị trong Hóa học là gì?',
        a: 'Trong công thức hóa học dạng AₓBᵧ (với hóa trị tương ứng là a và b), tích của chỉ số và hóa trị nguyên tố này bằng tích của chỉ số và hóa trị nguyên tố kia: x × a = y × b.',
      },
      {
        q: 'Sắt (Fe) có những hóa trị nào?',
        a: 'Sắt (Iron — Fe, M = 56) có hai hóa trị phổ biến là II (như FeO, FeCl₂, FeSO₄) và III (như Fe₂O₃, FeCl₃, Fe₂(SO₄)₃). Khi tác dụng HCl/H₂SO₄ loãng tạo muối Fe(II), còn tác dụng Cl₂ hoặc HNO₃/H₂SO₄ đặc nóng dư tạo muối Fe(III).',
      },
      {
        q: 'Nguyên tử khối của Cl, Cu, Fe, Al, Ca, Na trong bài tập THPT là bao nhiêu?',
        a: 'Theo quy ước bài tập phổ thông: Cl = 35,5; Cu = 64; Fe = 56; Al = 27; Ca = 40; Na = 23; K = 39; Mg = 24; Zn = 65; Ag = 108; Ba = 137.',
      },
    ],
    relatedSlugs: ['bang-tuan-hoan', 'can-bang-phuong-trinh-hoa-hoc', 'cong-thuc-hoa-hoc', 'hoc-hoa-hoc-online', 'tro-ly-ai-giai-hoa'],
    clusterLinks: [
      { href: '/nguyen-to/h', label: 'Hydrogen (H)' },
      { href: '/nguyen-to/o', label: 'Oxygen (O)' },
      { href: '/nguyen-to/na', label: 'Sodium (Na)' },
      { href: '/nguyen-to/al', label: 'Aluminium (Al)' },
      { href: '/nguyen-to/cl', label: 'Chlorine (Cl)' },
      { href: '/nguyen-to/fe', label: 'Iron (Fe)' },
      { href: '/nguyen-to/cu', label: 'Copper (Cu)' },
      { href: '/nguyen-to', label: 'Xem đủ 118 Nguyên tố IUPAC' },
    ],
  },

  {
    slug: 'de-thi-thpt-quoc-gia-2026',
    appPage: 'pillar-de-thi-thpt-2026',
    targetAppHash: '#virtual-exams',
    kind: 'pillar',
    group: 3,
    label: 'Đề Thi THPT Quốc Gia 2026 & Đề Minh Họa Bộ GD',
    title: 'Đề Thi THPT Quốc Gia 2026 & Đề Thi Thử 3 Phần Có Đáp Án Chi Tiết · ELEC AI',
    description:
      'Tuyển tập 66+ Đề thi THPT Quốc gia 2026, đề minh họa chuẩn Bộ GD&ĐT và đề thi thử các trường chuyên môn Vật lí, Hóa học, Sinh học, ĐGNL (HSA, TSA, V-ACT) — thi online bấm giờ 50 phút, chấm điểm lũy tiến & giải chi tiết.',
    keywords:
      'đề thi THPT Quốc gia 2026, đề thi minh họa 2026 bộ gd, đề thi thử THPT Quốc gia 2026 có đáp án, đề thi tốt nghiệp THPT 2026, cấu trúc đề thi THPT 2026, đề thi thử Hóa học 2026, đề thi thử Vật lí 2026, đề thi thử Sinh học 2026',
    h1: 'Đề Thi THPT Quốc Gia 2026 & Kho 66+ Đề Thi Thử Chuẩn Bộ GD&ĐT Có Đáp Án',
    intro:
      'Cập nhật trọn bộ cấu trúc đề thi Tốt nghiệp THPT 2026 chính thức của Bộ GD&ĐT cùng ngân hàng 66+ đề thi thử online các môn Vật lí, Hóa học, Sinh học và Đánh giá năng lực (HSA, TSA, V-ACT). Làm bài trực tiếp trên Phòng thi ảo ELEC AI có bấm giờ thật, chấm điểm tự động 3 phần và giải chi tiết từng câu hỏi.',
    ctaLabel: 'Vào kho 66+ Đề thi thử THPT 2026 ngay',
    specs: {
      subject: 'Đề thi Tốt nghiệp THPT 2026 (Vật lí, Hóa học, Sinh học, KHTN) & ĐGNL (HSA, TSA, V-ACT)',
      method: 'Thi thử trực tuyến bấm giờ 50 phút · Chấm tự động 3 phần (Phần I, II Đúng/Sai lũy tiến, III Trả lời ngắn)',
      audience: 'Thí sinh 2k8 / lớp 12 luyện đề thi tốt nghiệp THPT 2026 và xét tuyển Đại học',
    },
    quickRefTable: {
      title: 'Cấu trúc chính thức Đề thi Tốt nghiệp THPT 2026 các môn trắc nghiệm (Bộ GD&ĐT)',
      caption: 'Phần II Đúng/Sai tính điểm lũy tiến cực gắt: Đúng 1 ý = 0,1đ · 2 ý = 0,25đ · 3 ý = 0,5đ · 4 ý = 1,0đ',
      headers: ['Môn thi', 'Thời gian', 'Phần I (TN 4 chọn 1)', 'Phần II (Đúng/Sai)', 'Phần III (Trả lời ngắn)'],
      rows: [
        ['Toán học', '90 phút', '12 câu (3,0 điểm)', '4 câu / 16 ý (4,0 điểm)', '6 câu (3,0 điểm)'],
        ['Vật lí', '50 phút', '18 câu (4,5 điểm)', '4 câu / 16 ý (4,0 điểm)', '6 câu (1,5 điểm)'],
        ['Hóa học', '50 phút', '18 câu (4,5 điểm)', '4 câu / 16 ý (4,0 điểm)', '6 câu (1,5 điểm)'],
        ['Sinh học', '50 phút', '18 câu (4,5 điểm)', '4 câu / 16 ý (4,0 điểm)', '6 câu (1,5 điểm)'],
        ['Tiếng Anh', '50 phút', '40 câu trắc nghiệm đọc hiểu & sắp xếp (10,0 điểm)', 'Không có', 'Không có'],
      ],
    },
    deepSections: [
      {
        heading: 'Chiến thuật làm đề thi THPT 2026 đạt 8,5+ điểm không mất điểm oan ở Phần II & Phần III',
        body: 'Điểm khác biệt lớn nhất của đề thi THPT 2025–2026 là 4 câu Đúng/Sai chiếm tới 4,0 điểm nhưng nếu sai chỉ 1 ý trong 4 ý a–b–c–d, thí sinh mất ngay 0,5 điểm (từ 1,0 xuống 0,5 điểm). Ngoài ra 6 câu Trả lời ngắn yêu cầu làm tròn đúng chữ số thập phân theo yêu cầu đề bài.',
        bullets: [
          'Phân bổ thời gian chuẩn cho bài 50 phút: 15 phút hoàn thành 18 câu Phần I → 20 phút xử lý chắc 16 ý Phần II → 12 phút giải 6 câu Phần III → 3 phút soát lỗi làm tròn số.',
          'Luyện trực tiếp trên Phòng thi ảo ELEC AI để làm quen áp lực đồng hồ và kiểm tra ngay từng ý sai a/b/c/d.',
          'Sau khi nộp bài, mở tab Sổ tay lỗi sai SRS để hệ thống nhắc ôn lại đúng những câu bạn hay dính bẫy lý thuyết.',
        ],
      },
    ],
    highlights: [
      '66+ đề thi thử THPT Quốc gia 2026 và ĐGNL (HSA, TSA, V-ACT) chọn lọc từ Sở GD&ĐT, trường chuyên và đội ngũ biên soạn.',
      'Chấm điểm lũy tiến Phần II và kiểm tra sai số làm tròn Phần III chuẩn 100% quy chế Bộ GD&ĐT.',
      'Xem lời giải chi tiết từng câu, thống kê điểm mạnh/yếu theo chương và xuất phiếu phân tích năng lực AI.',
      'Hoàn toàn miễn phí không giới hạn lượt luyện đề trên điện thoại và máy tính.',
    ],
    steps: [
      'Chọn môn thi (Vật lí, Hóa học, Sinh học hoặc ĐGNL) trong Kho đề thi THPT 2026.',
      'Bấm Bắt đầu làm bài trong 50 phút với giao diện thi chuẩn 3 phần (A/B/C/D, Đúng/Sai, Điền số).',
      'Nộp bài để xem điểm chính thức, đọc lời giải chi tiết và lưu câu sai vào lộ trình ôn SRS.',
    ],
    faqs: [
      {
        q: 'Đề thi tốt nghiệp THPT 2026 có thay đổi gì so với năm 2024 trở về trước?',
        a: 'Đề thi từ năm 2025–2026 theo chương trình GDPT 2018 bỏ kiểu 40 câu trắc nghiệm thuần túy, chuyển sang 3 dạng thức: Trắc nghiệm 4 lựa chọn, Trắc nghiệm Đúng/Sai tính điểm lũy tiến (tối đa 4,0đ) và Trả lời ngắn điền số (tối đa 1,5–3,0đ), tập trung đánh giá năng lực vận dụng thực tiễn.',
      },
      {
        q: 'Có thể tải hoặc làm đề thi thử THPT 2026 miễn phí trên ELEC AI không?',
        a: 'Có. Toàn bộ 66+ đề thi thử trong kho /de-thi và Phòng thi ảo ELEC Science AI đều mở miễn phí cho học sinh luyện tập bấm giờ và xem lời giải chi tiết.',
      },
      {
        q: 'Cách chấm điểm Phần II Đúng/Sai trong đề thi THPT 2026 như thế nào?',
        a: 'Mỗi câu Phần II có 4 ý a, b, c, d: trả lời đúng 1 ý được 0,1 điểm; đúng 2 ý được 0,25 điểm; đúng 3 ý được 0,5 điểm; đúng cả 4 ý được trọn 1,0 điểm.',
      },
    ],
    relatedSlugs: ['luyen-thi-thpt-quoc-gia', 'phong-thi-ao', 'tinh-diem-tot-nghiep-thpt-2026', 'tra-cuu-diem-chuan', 'cong-thuc-hoa-hoc'],
    clusterLinks: [
      { href: '/de-thi', label: 'Tất cả 66+ Đề thi thử THPT & ĐGNL' },
      { href: '/de-thi/official-sinh-thpt-2026-0435', label: 'Đề thi Sinh học THPT 2026 (Mã 0435)' },
      { href: '/de-thi/free-2026-thanhhoa-01', label: 'Đề thi thử Hóa học Thanh Hóa 2026' },
      { href: '/de-thi/hiephoa1-2026-24md', label: 'Đề thi thử Hóa THPT Hiệp Hòa 1 (2026)' },
      { href: '/de-thi/vip-ly-2027-01', label: 'Đề thi thử Vật lí chuẩn mới' },
      { href: '/cong-thuc', label: 'Sổ tay Công thức GDPT 2026' },
    ],
  },

  {
    slug: 'app-giai-bai-tap-bang-camera',
    appPage: 'pillar-app-giai-bai-camera',
    targetAppHash: '#ai',
    kind: 'pillar',
    group: 4,
    label: 'App Giải Bài Tập Bằng Camera Miễn Phí',
    title: 'App Giải Bài Tập Bằng Camera Miễn Phí 2026 (Không Cần Tải App) · ELEC AI',
    description:
      'Chụp ảnh giải bài tập bằng camera trực tiếp trên điện thoại & máy tính hoàn toàn miễn phí: đọc chuẩn đề Toán, Vật lí, Hóa học, Sinh học (kể cả chữ viết tay), tải tới 10 ảnh/lần và giải từng bước dễ hiểu.',
    keywords:
      'app giải bài tập bằng camera, ứng dụng chụp ảnh giải bài tập miễn phí, app giải hóa bằng camera, chụp ảnh giải bài tập online, web chụp ảnh giải toán lý hóa, phần mềm giải bài tập qua ảnh',
    h1: 'App Giải Bài Tập Bằng Camera Miễn Phí — Chụp Ảnh Giải Toán, Lý, Hóa, Sinh Từng Bước',
    intro:
      'Thay vì cài các app giải bài tập nặng máy, nhiều quảng cáo và khóa tính năng sau 3 lượt chụp, ELEC Science AI cho phép chụp ảnh giải bài tập trực tiếp trên trình duyệt điện thoại (Android/iOS) và cài gọn như ứng dụng PWA. Hệ thống hỗ trợ nhận diện tối đa 10 ảnh đề cùng lúc và giải chi tiết từng bước chuẩn GDPT 2018.',
    ctaLabel: 'Mở Camera Chụp Ảnh Giải Bài Ngay',
    specs: {
      subject: 'Chụp ảnh giải bài tập Hóa học, Vật lí, Sinh học, Toán học (THCS & THPT lớp 6–12)',
      method: 'Vision AI OCR đa ảnh (tối đa 10 ảnh/lần) + Hiển thị công thức KaTeX + 6 chế độ sư phạm',
      audience: 'Học sinh dùng điện thoại/tablet cần chụp ảnh giải bài tập nhanh, sạch quảng cáo và hiểu bản chất',
    },
    comparisonTable: {
      title: 'So sánh Web/App chụp ảnh giải bài tập ELEC AI với các app giải bài phổ biến',
      headers: ['Tính năng', 'App giải bài truyền thống', 'ELEC Science AI (Web & PWA)'],
      rows: [
        ['Dung lượng & cài đặt', '100–300MB, nặng máy, nhiều quảng cáo', 'Chạy thẳng trên trình duyệt hoặc cài PWA siêu nhẹ (<2MB), không quảng cáo che màn hình'],
        ['Số ảnh gửi trong 1 câu hỏi', 'Thường giới hạn 1 ảnh nhỏ/lượt', 'Hỗ trợ tải cùng lúc tối đa 10 ảnh (đề dài nhiều trang, hình vẽ, bảng số liệu)'],
        ['Chất lượng giải Hóa – Lý – Sinh 2026', 'Hay dùng dữ liệu cũ (22,4 L/mol), không theo cấu trúc 3 phần', 'Chuẩn SGK GDPT 2018 (24,79 L/mol, IUPAC), giải tốt cả câu Đúng/Sai 4 ý & Trả lời ngắn'],
        ['Chế độ học hiểu (không phụ thuộc)', 'Chỉ trả đáp án cuối cùng', 'Có chế độ Socratic (gợi ý từng bước) và Chấm chữa bài tự làm từ ảnh chụp vở'],
      ],
    },
    highlights: [
      'Chụp ảnh trực tiếp từ camera điện thoại hoặc dán ảnh chụp màn hình (Ctrl+V) ngay trên máy tính.',
      'Đọc chính xác công thức phân số, căn bậc, phương trình hóa học, hình vẽ mạch điện/thấu kính và chữ viết tay rõ nét.',
      'Hỗ trợ chế độ "Chấm vở tự làm": chụp bài bạn tự giải để AI soi ra đúng bước tính sai thay vì chỉ chép đáp án.',
      'Tích hợp sẵn Máy tính Casio fx-580VN X ảo, Cân bằng PTHH và Bảng tuần hoàn ngay bên cạnh khung chat.',
    ],
    steps: [
      'Mở Trợ lý AI trên ELEC Science AI bằng trình duyệt điện thoại hoặc máy tính.',
      'Bấm biểu tượng Camera/Ảnh để chụp trực tiếp trang sách giáo khoa, tờ đề kiểm tra hoặc chọn ảnh từ thư viện.',
      'Chọn chế độ "Giải chi tiết" hoặc "Gợi ý từng bước" và nhận lời giải chuẩn KaTeX trong vài giây.',
    ],
    faqs: [
      {
        q: 'App chụp ảnh giải bài tập ELEC AI có chạy trên iPhone và Android không?',
        a: 'Có. Bạn mở trực tiếp https://www.elecai.id.vn/ trên Safari (iPhone/iPad) hoặc Chrome (Android), bấm "Thêm vào màn hình chính" để dùng như ứng dụng gốc mà không tốn dung lượng tải từ kho app.',
      },
      {
        q: 'Làm sao để chụp ảnh bài tập cho AI nhận diện chính xác 100%?',
        a: 'Hãy đặt điện thoại song song với trang giấy ở nơi đủ sáng, lấy nét rõ các chỉ số mũ/chỉ số dưới hóa học và cắt gọn đúng câu hỏi cần giải (nếu đề nhiều trang có thể chụp nhiều ảnh gửi cùng 1 lượt).',
      },
      {
        q: 'Chụp ảnh giải bài tập trên ELEC AI có bị giới hạn môn học không?',
        a: 'Không. AI nhận diện và giải được bài tập Hóa học, Vật lí, Sinh học, Toán học và các môn phổ thông từ lớp 6 đến lớp 12, trong đó tối ưu chuyên sâu nhất cho nhóm Khoa học Tự nhiên và Toán THPT.',
      },
    ],
    relatedSlugs: ['giai-bai-tap-bang-ai', 'tro-ly-ai-giai-hoa', 'gia-su-ai', 'ai-giao-duc', 'hoc-online-mien-phi'],
    clusterLinks: [
      { href: '/tro-ly-ai-giai-hoa', label: 'Trợ lý AI giải Hóa học từ ảnh' },
      { href: '/giai-bai-tap-bang-ai', label: 'Website giải bài tập bằng AI các môn' },
      { href: '/can-bang-phuong-trinh-hoa-hoc', label: 'Cân bằng phương trình hóa học tự động' },
      { href: '/bang-hoa-tri-nguyen-tu-khoi', label: 'Bảng hóa trị & Nguyên tử khối' },
    ],
  },

  {
    slug: 'so-sanh-phan-mem-tron-de-cham-thi',
    appPage: 'pillar-so-sanh-tron-de',
    targetAppHash: '#classroom',
    kind: 'pillar',
    group: 6,
    label: 'So Sánh Phần Mềm Trộn Đề & Chấm Thi OMR 2026',
    title: 'Top Phần Mềm Trộn Đề Trắc Nghiệm & Chấm Phiếu OMR Tốt Nhất 2026 · ELEC AI',
    description:
      'So sánh chi tiết phần mềm trộn đề trắc nghiệm chuẩn Bộ GD 2025–2026 (Phần I, II Đúng/Sai, III Trả lời ngắn), xuất Word A4 + Excel QM 2025 81 cột và chấm phiếu OMR bằng điện thoại cho giáo viên THPT.',
    keywords:
      'phần mềm trộn đề trắc nghiệm tốt nhất, so sánh phần mềm trộn đề, phần mềm trộn đề chuẩn bộ gd 2025 2026, trộn đề word online miễn phí, phần mềm chấm trắc nghiệm bằng điện thoại, xuất đáp án QM 2025',
    h1: 'So Sánh Phần Mềm Trộn Đề Trắc Nghiệm & Chấm Bài OMR Chuẩn Bộ GD 2026 Cho Giáo Viên',
    intro:
      'Từ năm học 2025–2026, đề kiểm tra THPT bắt buộc có 3 phần (Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý a–d và Trả lời ngắn) khiến nhiều công cụ trộn đề desktop đời cũ dễ bị lỗi tách ý, vỡ công thức hoặc phải chuyển qua lại 3–4 phần mềm khác nhau. Bảng so sánh dưới đây giúp thầy cô chọn giải pháp soạn – trộn – in – chấm thi trọn gói nhanh nhất.',
    ctaLabel: 'Dùng thử Trộn Đề & Chấm OMR Miễn Phí',
    tutorialVideo: {
      videoId: '3C_vBS3oePc',
      title: 'Hướng dẫn CHI TIẾT Tạo Đề từ File Word, Đảo 4 Mã Đề A4 & Coi Thi LIVE 30 Học Sinh | ELEC AI',
      description:
        'Video hướng dẫn thao tác thực tế từ A đến Z cho giáo viên: nhập file Word (.docx) chuẩn 3 phần GDPT 2018, đảo 4 mã đề in A4, xuất gói ZIP đáp án và tổ chức coi thi LIVE 30 học sinh chống gian lận trên ELEC AI.',
      duration: '5:25',
      isoDuration: 'PT5M25S',
      uploadDate: '2026-12-03T13:21:20+07:00',
      thumbnailUrl: 'https://img.youtube.com/vi/3C_vBS3oePc/hqdefault.jpg',
      contentUrl: 'https://www.youtube.com/watch?v=3C_vBS3oePc',
      embedUrl: 'https://www.youtube.com/embed/3C_vBS3oePc',
      channelUrl: 'https://www.youtube.com/@ELECAI-idvn/videos',
    },
    specs: {
      subject: 'Hỗ trợ mọi môn học THPT & THCS (Toán, Vật lí, Hóa học, Sinh học, Tiếng Anh, Sử, Địa...)',
      method: 'Soạn đề AI/Word → Trộn đa mã đề A4 + Excel QM 2025 → Giao online MediaPipe / Chấm giấy OMR',
      audience: 'Giáo viên bộ môn, Tổ trưởng chuyên môn, Trường THPT cần quy trình khảo thí chuẩn 2026',
    },
    comparisonTable: {
      title: 'Bảng đối chiếu tính năng quy trình Khảo thí 2026: Desktop cũ vs Web LMS vs ELEC AI',
      headers: ['Tiêu chí đánh giá', 'App trộn đề cài máy (Desktop)', 'Nền tảng giao bài đơn lẻ', 'ELEC Science AI (All-in-One)'],
      rows: [
        ['Trộn đủ 3 phần GDPT 2025–2026 (I, II Đ/S, III Ngắn)', 'Nhiều bản cũ chưa hỗ trợ hoặc lỗi ý a–d', 'Thường không hỗ trợ xuất Word in giấy', 'Hỗ trợ trọn vẹn 3 phần + Tự luận, giữ nguyên câu chùm'],
        ['Định dạng Word A4 in ấn (Times New Roman 12pt)', 'Cần chỉnh tay lại cột A/B/C/D & khung tiêu đề', 'Không xuất Word chuẩn in ấn', 'Tự chia 4/2/1 cột bằng Tab Stop, Header 2 bảng THPT & Footer số trang'],
        ['Xuất Excel đáp án QM 2025 (81 cột)', 'Một số tool có, yêu cầu cài Windows', 'Không hỗ trợ', 'Xuất trực tiếp Dap_an_excel_app_QM_2025.xlsx chuẩn từng ô'],
        ['Quản lý lớp học (Copy dán từ Excel 3 cột)', 'Không có', 'Nhập tay hoặc tải mẫu phức tạp', 'Copy-paste thẳng từ Excel (SBD + Họ tên) xem trước live tức thì'],
        ['Chấm phiếu giấy OMR & Thi online chống gian lận', 'Phải mua/dùng app khác riêng biệt', 'Chỉ thi online, ít có OMR giấy 3 phần', 'Tích hợp cả OMR camera điện thoại + Phòng thi online MediaPipe'],
      ],
    },
    deepSections: [
      {
        heading: 'Quy trình 5 phút hoàn tất 1 kỳ kiểm tra 4 mã đề trên ELEC Science AI',
        body: 'Thay vì mất 1–2 giờ căn lề Word, trộn đề, lập bảng đáp án Excel và nhập danh sách học sinh, giáo viên hoàn tất toàn bộ chu trình trong 4 thao tác liền mạch trên một tab trình duyệt duy nhất:',
        bullets: [
          'Bước 1: Tạo lớp nhanh bằng cách copy thẳng cột Số báo danh & Họ tên từ Excel dán vào cửa sổ Tạo lớp học.',
          'Bước 2: Kéo thả file đề gốc Word (.docx) hoặc PDF vào Studio Nhập Đề — hệ thống tự tách Phần I/II/III, kiểm tra lỗi thiếu đáp án và giữ nguyên công thức/hình vẽ.',
          'Bước 3: Chọn số mã đề (4, 6, 8 mã) và bấm Xuất gói ZIP trọn bộ (Word A4 in ngay + Excel QM 2025 + Phiếu OMR A4 + Ma trận đặc tả).',
          'Bước 4: Giao thi online ngay cho lớp hoặc dùng camera điện thoại chấm phiếu giấy OMR và xuất bảng điểm thống kê phổ điểm tự động.',
        ],
      },
    ],
    highlights: [
      'Một nền tảng web duy nhất thay thế cả phần mềm trộn đề Word, tool xuất Excel chấm phiếu, app quét OMR và phòng thi online.',
      'Tương thích hoàn hảo với file Word đề thi Toán, Lý, Hóa, Sinh chứa công thức MathType/OMML, bảng biểu và hình vẽ.',
      'Hỗ trợ copy-paste danh sách học sinh từ Excel kèm Số báo danh tự động để đồng bộ điểm thi giấy và thi online.',
      'Chạy mọi máy tính (Windows, macOS, Chromebook) và điện thoại mà không cần cài đặt phần mềm.',
    ],
    steps: [
      'Đăng nhập tài khoản Giáo viên trên ELEC Science AI và mở mục Biên soạn & Kho đề.',
      'Tải lên file Word (.docx) đề gốc hoặc tạo đề mới bằng AI theo ma trận chuẩn Bộ GD&ĐT.',
      'Trộn nhiều mã đề, tải bộ ZIP (Word A4 + Excel QM 2025 + Phiếu OMR) hoặc giao thi trực tuyến cho lớp.',
    ],
    faqs: [
      {
        q: 'Giáo viên không rành tin học có dùng được phần mềm trộn đề ELEC AI không?',
        a: 'Rất dễ dùng. Thầy cô chỉ cần kéo thả file Word đề gốc đang có sẵn, hệ thống tự động nhận diện Phần I/II/III, báo rõ câu nào còn thiếu đáp án và xuất sẵn file Word A4 căn lề chuẩn để mang đi in ngay.',
      },
      {
        q: 'File Excel đáp án xuất từ ELEC AI có nạp được vào app chấm phiếu QM 2025 không?',
        a: 'Có. Hệ thống xuất đúng chuẩn 81 cột của file Dap_an_excel_app_QM_2025.xlsx (Mã đề, 40 câu Phần I, 8 câu Phần II a–d, 6 câu Phần III) dưới dạng chuỗi sạch sẵn sàng nhập vào app chấm phiếu.',
      },
      {
        q: 'Có thể vừa trộn đề in giấy vừa giao cùng đề đó cho học sinh thi online không?',
        a: 'Có. Đề sau khi nạp vào Kho đề của ELEC AI có thể đồng thời xuất gói Word A4 để thi giấy (chấm OMR) và bấm 1 nút giao thi trực tuyến chống gian lận cho học sinh làm tại nhà.',
      },
    ],
    relatedSlugs: ['tron-de-trac-nghiem', 'phan-mem-tao-de-thi', 'cham-bai-trac-nghiem-tu-dong', 'cho-giao-vien', 'de-thi-thpt-quoc-gia-2026'],
    clusterLinks: [
      { href: '/tron-de-trac-nghiem', label: 'Công cụ Trộn đề trắc nghiệm Online' },
      { href: '/phan-mem-tao-de-thi', label: 'Phần mềm Tạo đề thi AI từ Word/PDF' },
      { href: '/cham-bai-trac-nghiem-tu-dong', label: 'Chấm phiếu trắc nghiệm OMR 3 phần' },
      { href: '/cho-giao-vien', label: 'Hệ thống Quản lý Lớp học LMS Giáo viên' },
    ],
  },
];
