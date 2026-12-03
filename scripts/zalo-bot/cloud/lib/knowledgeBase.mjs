/**
 * scripts/zalo-bot/knowledgeBase.mjs
 * ---------------------------------------------------------------------------
 * Cơ sở tri thức chuẩn xác (Grounded Knowledge Base) cho Bot Zalo ELEC AI.
 * Toàn bộ đường dẫn UI, tên tab, nút bấm, hạn mức và bảng giá được đối chiếu
 * trực tiếp từ mã nguồn sản phẩm ELEC Science AI (https://www.elecai.id.vn).
 */

export const TARGET_ZALO_GROUP_URL = 'https://zalo.me/g/xbmme5srjzwbuvasu25u';
export const OFFICIAL_WEBSITE_URL = 'https://www.elecai.id.vn';
export const OFFICIAL_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@ELECAI-idvn/videos';
export const ADMIN_FACEBOOK_URL = 'https://www.facebook.com/nguyentheduytk';
export const DEFAULT_CLOUD_BASE_URL = 'https://nguyenduytktk-g19y.vercel.app';

export const OFFICIAL_VIDEOS = {
  fullWordLiveProctor: {
    title: 'Hướng dẫn CHI TIẾT Tạo Đề từ File Word, Đảo 4 Mã Đề A4 & Coi Thi LIVE 30 Học Sinh (5p25)',
    url: 'https://www.youtube.com/watch?v=3C_vBS3oePc',
  },
  tronDeWord: {
    title: 'Cách Trộn Đề Thi Từ File Word Chuẩn 3 Phần GDPT 2018 & Xuất ZIP In A4 Trong 1 Phút',
    url: 'https://www.youtube.com/watch?v=ng6c7RdvLqw',
  },
  aiTaoDe: {
    title: 'AI Tạo Đề Thi 3 Phần Chuẩn THPT 2025 & Giao Đề Ôn Phụ Đạo Cho Học Sinh Dưới 5.0',
    url: 'https://www.youtube.com/watch?v=nzSoVddOf9s',
  },
  aiAgent60s: {
    title: 'Tự Động Hóa Toàn Bộ Việc Dạy Học Với ELEC AI Agent Chỉ Trong 60 Giây',
    url: 'https://www.youtube.com/watch?v=MwWxAfQVPQE',
  },
  gvbmAi: {
    title: 'Hướng dẫn Mời Giáo viên Bộ môn (GVBM) & Theo dõi Học tập Học sinh bằng AI',
    url: 'https://www.youtube.com/watch?v=N5bduBAomww',
  },
  wordAntiCheat: {
    title: 'Hướng dẫn Giáo viên Tạo Đề Word & Thi Online Chống Gian Lận AI',
    url: 'https://www.youtube.com/watch?v=S42bUm-pXnI',
  },
};

export const BANK_INFO = {
  bankName: 'MBBANK (Ngân hàng Quân Đội)',
  accountNo: '999988882010',
  accountName: 'NGUYEN THE DUY',
  teacherPrefix: 'ELECAI PRO',
  studentPrefix: 'ELECAI VIP',
};

export const PRICING_CATALOG = {
  teacher: [
    {
      id: 'gv-12m',
      label: '1 năm',
      price: '999.000đ',
      monthlyApprox: '≈83.250đ/tháng',
      bonusCredits: 800,
      note: 'Trọn năm học, tặng 800 Credit AI',
    },
  ],
  student: [
    {
      id: 'hs-12m',
      label: '1 năm',
      price: '299.000đ',
      monthlyApprox: '≈24.900đ/tháng',
      bonusCredits: 700,
      note: 'Trọn năm học, tặng 700 Credit AI',
    },
  ],
  creditTopUpMinVnd: 10000,
  freeTeacherLimits: {
    maxClasses: 1,
    maxStudentsPerClass: 40,
    maxExams: 30,
    maxOmrTrialSheets: 5,
    maxBankQuestions: 50,
    maxWordImports: 10,
    maxManualEntries: 30,
  },
};

export function normalizeForSearch(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s./_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const KNOWLEDGE_DOCS = [
  {
    id: 'classroom-approval',
    category: 'classroom',
    title: 'Tắt/Bật duyệt thành viên vào lớp & Duyệt học sinh chờ',
    command: '!duyet',
    triggers: [
      'duyet thanh vien',
      'tat duyet',
      'bat duyet',
      'phe duyet thanh vien',
      'duyet hoc sinh',
      'cho duyet vao lop',
      'tu dong vao lop',
      'vao thang lop',
      'hoc sinh vao lop khong can duyet',
      'duyet tat ca',
      'tu choi hoc sinh',
      'hoc sinh phai duoc duyet',
      'requireapproval',
    ],
    summary:
      'Tắt/bật yêu cầu duyệt học sinh vào lớp nằm ở tab Học sinh -> mục con Chờ duyệt vào lớp (trong cửa sổ chi tiết lớp), KHÔNG nằm trong tab Cài đặt.',
    steps: [
      'Bước 1: Vào Bảng điều khiển Giáo viên -> chọn mục "Quản lý Lớp học" (Lớp học).',
      'Bước 2: Bấm mở lớp học Thầy/Cô muốn cấu hình.',
      'Bước 3: Chọn tab "Học sinh" (trên thanh tab của cửa sổ chi tiết lớp) -> chọn mục con "Chờ duyệt vào lớp".',
      'Bước 4: Bỏ tích ô "Học sinh phải được duyệt mới vào lớp" để tắt duyệt (học sinh nhập Mã lớp hoặc quét Mã QR sẽ vào thẳng lớp). Tích lại ô này nếu muốn bật lại chế độ duyệt.',
      'Mẹo nhanh: Nếu đang có học sinh ở danh sách chờ, Thầy/Cô có thể bấm nút "Duyệt tất cả" ngay cạnh ô tích đó để duyệt hàng loạt trong 1 chạm.',
    ],
    notes: [
      'Lưu ý quan trọng: Ô tích bật/tắt duyệt học sinh nằm ở tab "Học sinh" -> "Chờ duyệt vào lớp", KHÔNG nằm trong tab "Cài đặt" (tab "Cài đặt" chỉ dùng để đổi tên lớp, đổi mã lớp và xóa lớp).',
      'Chỉ Giáo viên chủ nhiệm (chủ lớp) mới thấy mục "Chờ duyệt vào lớp" và quyền bật/tắt duyệt. Giáo viên bộ môn (GVBM) liên kết sẽ không thấy mục này.',
      'Tài khoản Giáo viên Free giới hạn tối đa 40 học sinh/lớp; nếu lớp đủ 40 HS sẽ không duyệt thêm được trừ khi nâng cấp Giáo viên VIP.',
    ],
  },
  {
    id: 'classroom-create-and-join',
    category: 'classroom',
    title: 'Tạo lớp học mới, nhập danh sách Excel/vnEdu/SMAS, Mã lớp & QR',
    command: '!lop',
    triggers: [
      'tao lop',
      'quan ly lop',
      'ma lop',
      'ma qr lop',
      'doi ma lop',
      'doi ten lop',
      'xoa lop',
      'nhap danh sach lop',
      'excel danh sach',
      'vnedu',
      'smas',
      'cap sbd',
      'so bao danh',
      'xoa hoc sinh khoi lop',
      'them hoc sinh',
    ],
    summary:
      'Tạo lớp mới, dán/nhập danh sách học sinh từ Excel/vnEdu/SMAS, tự động cấp SBD, lấy Mã lớp / Mã QR, đổi tên hoặc đổi mã lớp.',
    steps: [
      'Tạo lớp mới: Vào "Quản lý Lớp học" -> bấm nút "Tạo lớp mới" -> nhập Tên lớp, chọn Khối (6–12), Năm học, Môn học.',
      'Nhập nhanh danh sách lớp: Có thể bấm tải file Excel mẫu (.xlsx), tải file danh sách có sẵn hoặc copy-paste thẳng từ Excel/vnEdu/SMAS, sau đó bấm tự động cấp SBD cho học sinh.',
      'Chia sẻ cho học sinh vào lớp: Mở chi tiết lớp -> bấm "Sao chép" ở dòng Mã lớp hoặc bấm nút "Mã QR" ở góc trên để chiếu/gửi cho học sinh.',
      'Đổi tên lớp / Đổi mã lớp / Xóa lớp: Mở chi tiết lớp -> chọn tab "Cài đặt" -> sửa tên bấm "Lưu tên", bấm "Đổi mã lớp" (nếu sợ lộ mã cũ), hoặc bấm "Xóa lớp".',
      'Xóa 1 học sinh khỏi lớp: Mở chi tiết lớp -> tab "Học sinh" -> mục con "Danh sách lớp" -> bấm biểu tượng thùng rác ở dòng học sinh cần gỡ.',
    ],
    notes: [
      'Gói Giáo viên Free tạo tối đa 1 lớp và 40 học sinh/lớp. Gói Giáo viên VIP không giới hạn số lớp và sĩ số.',
      'Có thể bấm "Xuất DS lớp (.xlsx)" ngay trong tab Học sinh -> Danh sách lớp.',
    ],
  },
  {
    id: 'classroom-retry-request',
    category: 'classroom',
    title: 'Xử lý đơn xin thi lại của học sinh',
    command: '!thilai',
    triggers: [
      'xin thi lai',
      'duyet thi lai',
      'cho thi lai',
      'lam lai bai',
      'don xin thi lai',
      'mat mang khi thi',
      'out phong thi',
      'mo lai bai thi',
    ],
    summary:
      'Tiếp nhận, phê duyệt hoặc từ chối yêu cầu xin thi lại kèm ghi chú cho học sinh gặp sự cố khi làm bài.',
    steps: [
      'Bước 1: Vào "Quản lý Lớp học" -> bấm mở lớp có học sinh gửi đơn (nếu có đơn mới sẽ hiện cảnh báo đỏ ở tab "Tổng quan" -> bấm "Xử lý đơn").',
      'Bước 2: Hoặc vào tab "Học sinh" -> chọn mục con "Đơn xin thi lại".',
      'Bước 3: Xem tên học sinh, đề thi, lý do xin thi lại -> nhập ghi chú (nếu cần) -> bấm "Duyệt" hoặc "Từ chối".',
      'Khi duyệt xong, học sinh có thể vào làm lại bài thi đó; lịch sử duyệt/từ chối được lưu ngay bên dưới.',
    ],
    notes: [
      'Thầy/Cô cũng có thể cấu hình cho phép làm lại bài trực tiếp trong cài đặt từng đề thi.',
    ],
  },
  {
    id: 'classroom-gvbm',
    category: 'gvbm',
    title: 'Mời & Liên kết Giáo viên Bộ môn (GVBM) dạy chung lớp',
    command: '!gvbm',
    triggers: [
      'gvbm',
      'giao vien bo mon',
      'lien ket lop',
      'moi giao vien',
      'cap key giao vien',
      'gvcn',
      'giao vien chu nhiem',
      'thu hoi key gvbm',
      'day chung lop',
    ],
    summary:
      'GVCN tạo Key liên kết theo môn cho GVBM cùng quản lý, giao đề và chấm điểm trên chung một lớp học (tính năng Giáo viên VIP).',
    steps: [
      'Phía GV chủ nhiệm (chủ lớp): Mở chi tiết lớp -> chọn tab "GV bộ môn" -> chọn đúng Môn học (bắt buộc) -> bấm tạo Key liên kết -> gửi Key đó cho GVBM.',
      'Phía GV bộ môn: Vào mục "Quản lý Lớp học" -> khu vực Liên kết lớp GVBM -> dán Key liên kết do GVCN cấp để tham gia giảng dạy lớp đó.',
      'Quản lý & Thu hồi: GVCN có thể xem nhật ký thao tác, phát hiện trùng môn, thu hồi Key hoặc gỡ liên kết GVBM bất cứ lúc nào (có nút Hoàn tác).',
    ],
    notes: [
      `Video hướng dẫn mời GVBM & theo dõi AI (1p05): ${OFFICIAL_VIDEOS.gvbmAi.url}`,
      'Lưu ý hay nhầm: GVBM phải nhập KEY LIÊN KẾT GVBM do GVCN tạo trong tab "GV bộ môn", KHÔNG dùng Mã lớp của học sinh.',
      'Tính năng quản lý & liên kết GVBM thuộc gói Giáo viên VIP (999.000đ/năm).',
    ],
  },
  {
    id: 'exam-word-shuffle',
    category: 'exam',
    title: 'Trộn đề từ file Word (.docx) chuẩn 3 phần GDPT 2018 & Xuất ZIP in A4',
    command: '!tronde',
    triggers: [
      'tron de',
      'file word',
      'nhap word',
      'docx',
      'xuat zip',
      'in a4',
      'dao de',
      'dao ma de',
      'ma de 101',
      'tron trac nghiem',
      'loi cong thuc word',
      'nhap de tu word',
      'bac si word',
      'sua file word',
    ],
    summary:
      'Nhập file Word (.docx) chuẩn 3 phần GDPT 2018 (TN 4 lựa chọn, Đúng/Sai, Trả lời ngắn), giữ công thức OMML/LaTeX & hình ảnh, đảo nhiều mã đề và xuất trọn bộ ZIP in A4.',
    steps: [
      'Bước 1: Vào Bảng điều khiển Giáo viên -> chọn mục "Biên soạn & Kho đề" -> chọn "Nhập đề từ Word (.docx) / PDF / Text".',
      'Bước 2: Tải file .docx lên. Hệ thống tự bóc tách 3 phần chuẩn GDPT 2018 (Phần I: Trắc nghiệm nhiều lựa chọn, Phần II: Đúng/Sai, Phần III: Trả lời ngắn), giữ nguyên công thức Toán/Hóa (OMML/LaTeX) và hình ảnh.',
      'Bước 3: Rà soát, chỉnh sửa nhanh từng câu (có thanh ký hiệu Toán/Hóa, đổi dạng câu, gắn mức độ NB/TH/VD/VDC, hoặc mở Bác sĩ AI Sửa file Word A4).',
      'Bước 4: Vào "Mô phỏng & Đảo đề" -> chọn số lượng mã đề cần đảo (ví dụ 101–104) -> bấm Xuất trọn bộ file nén ZIP in A4 kèm bảng đáp án & phiếu soi đáp án.',
    ],
    notes: [
      `Video hướng dẫn ĐẦY ĐỦ (5p25 — Tạo đề Word, Đảo 4 mã A4 & Coi thi LIVE 30 HS): ${OFFICIAL_VIDEOS.fullWordLiveProctor.url}`,
      `Video hướng dẫn nhanh (1 phút): ${OFFICIAL_VIDEOS.tronDeWord.url}`,
      'Gói Giáo viên Free được dùng thử 10 lần nhập Word (.docx) & 30 lần tạo thủ công; Giáo viên VIP không giới hạn.',
      'Mẹo tránh lỗi định dạng: Hãy lưu file ở định dạng .docx (Word 2007 trở lên, không dùng .doc cũ), đánh số rõ "Câu 1.", "Câu 2." và đánh dấu đáp án chuẩn.',
    ],
  },
  {
    id: 'exam-ai-autoexam',
    category: 'exam',
    title: 'AI Tạo đề 3 phần chuẩn THPT 2025/2026 & Giao đề phụ đạo học sinh dưới 5.0',
    command: '!taode',
    triggers: [
      'ai tao de',
      'tao de thi',
      'soan de',
      'ma tran de',
      'ban dac ta',
      'phu dao',
      'duoi 5.0',
      'duoi 5 diem',
      'autoexam',
      'tach de pdf',
      'ocr de thi',
      'tao de bang anh',
      'giao an 5512',
      'soan giao an',
      'cong van 5512',
    ],
    summary:
      'AutoExam AI Studio sinh đề thi 3 phần theo ma trận chuẩn THPT 2025/2026 kèm lời giải chi tiết, tách đề từ PDF/Ảnh OCR, và tự động lọc nhóm HS dưới 5.0 giao đề ôn phụ đạo.',
    steps: [
      'Bước 1: Vào "Biên soạn & Kho đề" -> mở "AutoExam AI Studio" (AI Tạo đề).',
      'Bước 2: Chọn Môn học, Khối lớp, Chủ đề và cấu hình Ma trận chuẩn THPT 2025/2026 (Phần I: 18 câu 4 lựa chọn - 4,5đ; Phần II: 4 câu Đúng/Sai tính điểm lũy tiến 0,1/0,25/0,5/1,0đ - 4,0đ; Phần III: 6 câu trả lời ngắn - 1,5đ) hoặc tùy chỉnh số câu theo ý muốn.',
      'Bước 3: AI tự động sinh đề kèm lời giải chi tiết. Thầy/Cô có thể sửa trực tiếp, thẩm định bằng AI, hoặc tách đề từ file PDF/Ảnh chụp bằng OCR.',
      'Bước 4: Giao đề cho cả lớp, hoặc chọn lọc nhanh nhóm học sinh dưới 5.0 từ kết quả bài trước để giao đề ôn phụ đạo riêng.',
      'Soạn Giáo án Công văn 5512: Trong khung Chat Trợ lý Giáo viên, gõ "Soạn giáo án [Tên bài]" để AI tạo đủ 4 hoạt động chuẩn 5512 kèm nút xuất file Word (.docx).',
    ],
    notes: [
      `Video hướng dẫn AI Tạo đề & Giao phụ đạo (1p30): ${OFFICIAL_VIDEOS.aiTaoDe.url}`,
      'AI Tạo đề theo ma trận và tách đề PDF/Ảnh OCR mở khóa trong gói Giáo viên VIP và tiêu hao Credit theo quy mô đề (≤10 câu: 1.000 Credit; 11–20 câu: 1.500; 21–40 câu: 2.500; >40 câu: 3.000). Nếu AI lỗi, hệ thống hoàn 100% Credit.',
    ],
  },
  {
    id: 'exam-question-bank',
    category: 'exam',
    title: 'Ngân hàng câu hỏi & Nhập/Xuất định dạng LMS (Moodle, Aiken, GIFT, Excel, Anki, Kahoot)',
    command: '!nganhang',
    triggers: [
      'ngan hang cau hoi',
      'kho cau hoi',
      'moodle',
      'aiken',
      'gift',
      'anki',
      'kahoot',
      'gan tag',
      'kiem dinh cau hoi',
      'bloom',
    ],
    summary:
      'Quản lý Ngân hàng câu hỏi theo môn/chương/mức độ Bloom kèm 4 công cụ AI (Giải, Gắn tag, Kiểm định, Sinh đề) và hỗ trợ nhập/xuất đa định dạng.',
    steps: [
      'Bước 1: Vào "Biên soạn & Kho đề" -> mở "Ngân hàng câu hỏi".',
      'Bước 2: Thêm câu hỏi thủ công, nhập từ file Word/Excel/Moodle XML/Aiken/GIFT, hoặc trích xuất từ đề thi có sẵn.',
      'Bước 3: Dùng 4 công cụ AI hỗ trợ (Giải chi tiết, Tự gắn tag chủ đề & mức độ NB/TH/VD/VDC, Kiểm định chất lượng, Sinh đề từ ngân hàng).',
      'Bước 4: Xuất câu hỏi sang Word, Moodle XML, Anki Deck hoặc bảng tính Kahoot khi cần.',
    ],
    notes: [
      'Gói Giáo viên Free lưu tối đa 50 câu hỏi trong Ngân hàng cá nhân; gói Giáo viên VIP không giới hạn và mở khóa 4 công cụ AI.',
    ],
  },
  {
    id: 'omr-paper-grading',
    category: 'omr',
    title: 'Chấm phiếu trắc nghiệm giấy A4 (OMR) bằng Camera / Ảnh chụp',
    command: '!omr',
    triggers: [
      'omr',
      'cham phieu',
      'phieu tra loi',
      'cham a4',
      'quet phieu',
      'in phieu omr',
      'mau phieu to',
      'cham bai giay',
      'cham trac nghiem bang dien thoai',
      'khong nhan dien phieu',
    ],
    summary:
      'Tải mẫu phiếu tô đáp án A4 chuẩn 3 phần, quét bằng camera điện thoại/máy tính hoặc ảnh chụp để chấm tự động hàng loạt và xuất bảng điểm Excel.',
    steps: [
      'Bước 1: Vào Bảng điều khiển Giáo viên -> mục "Khảo thí & Chấm thi" -> chọn "Chấm phiếu A4 (OMR)".',
      'Bước 2: Tạo kỳ chấm giấy mới (chọn lớp, cấu trúc 3 phần hoặc preset chuẩn Bộ GD&ĐT), nhập/nạp đáp án các mã đề và bấm "In phiếu OMR" để tải mẫu phiếu A4 chuẩn có 4 dấu định vị góc.',
      'Bước 3: Sau khi học sinh tô bài, bấm "Quét Camera" (trên điện thoại/webcam) hoặc "Tải ảnh phiếu" hàng loạt.',
      'Bước 4: Hệ thống tự nhận diện SBD, Mã đề, chấm điểm tức thì, hiển thị ảnh soi từng ô tô đúng/sai để kiểm tra lại, đồng bộ vào bảng điểm lớp và xuất file Excel (.xlsx).',
    ],
    notes: [
      'Bản Giáo viên Free được dùng thử 5 tờ OMR; gói Giáo viên VIP chấm KHÔNG GIỚI HẠN số tờ.',
      'Mẹo quét chuẩn 99%: Đặt phiếu phẳng trên nền tối, đủ ánh sáng đều (tránh bóng tay đè lên phiếu), chụp thẳng từ trên xuống thấy đủ cả 4 ô vuông định vị ở 4 góc.',
    ],
  },
  {
    id: 'live-proctor-anticheat',
    category: 'proctor',
    title: 'Giám sát phòng thi trực tiếp (LIVE Proctor) & Chống gian lận khi thi Online',
    command: '!proctor',
    triggers: [
      'proctor',
      'giam sat',
      'chong gian lan',
      'phong thi live',
      'sieu chat',
      'lockdown',
      'chuyen tab',
      'toan man hinh',
      'camera giam sat',
      'mediapipe',
      'tam dung hoc sinh',
      'buoc nop bai',
      'canh bao gian lan',
    ],
    summary:
      'Cấu hình chống gian lận khi giao đề (chặn chuyển tab, toàn màn hình, Camera/Audio AI MediaPipe, Chế độ Siêu chặt) và theo dõi trực tiếp tại Phòng thi LIVE.',
    steps: [
      'Bước 1 (Khi tạo/sửa đề): Kéo xuống mục "Giám sát & Chống gian lận khi thi".',
      'Bước 2 (Chọn mức bảo vệ): Bật các tùy chọn cơ bản (Bắt buộc toàn màn hình, Chặn Copy/Paste, Làm mờ khi rời tab) hoặc bật "Chế độ Siêu chặt (Lockdown)" để kích hoạt Camera AI + Micro chống trao đổi.',
      'Bước 3 (Theo dõi trực tiếp): Khi học sinh đang thi, vào mục "Khảo thí & Chấm thi" -> mở "Phòng thi LIVE" để xem lưới Camera, lọc học sinh Vi phạm / Mất hình / Online / Đã nộp.',
      'Bước 4 (Xử lý ngay trong phòng thi): Gửi lời nhắc nhanh cho 1 học sinh hoặc cả phòng, bấm "Tạm dừng HS" / "Cho làm tiếp", "Gia hạn giờ", "Buộc nộp bài" và xuất báo cáo vi phạm CSV/Excel.',
    ],
    notes: [
      `Video hướng dẫn chi tiết Coi thi LIVE 30 HS & Tạo đề Word (5p25): ${OFFICIAL_VIDEOS.fullWordLiveProctor.url}`,
      `Video nhanh Thi Online Chống gian lận AI (1p13): ${OFFICIAL_VIDEOS.wordAntiCheat.url}`,
      'Riêng tư & Bảo mật: AI Camera MediaPipe (phát hiện không có mặt, nhiều người, quay đầu) chạy cục bộ ngay trên trình duyệt học sinh, không tải video lên máy chủ.',
      'Giám sát Camera/Audio AI, Phòng thi LIVE nâng cao và Chế độ Siêu chặt thuộc gói Giáo viên VIP.',
    ],
  },
  {
    id: 'scores-analytics-excel',
    category: 'classroom',
    title: 'Xem Bảng điểm ma trận, Phổ điểm, Phân tích AI & Xuất Excel',
    command: '!diem',
    triggers: [
      'bang diem',
      'xuat excel',
      'pho diem',
      'phan tich ai',
      'thong ke lop',
      'so lieu lop',
      'xep loai',
      'bao cao diem',
      'hoc sinh yeu',
    ],
    summary:
      'Xem bảng điểm ma trận toàn lớp theo từng đề, phổ điểm, phân tích điểm yếu theo chuyên đề bằng AI và xuất file Excel (.xlsx) chuẩn định dạng.',
    steps: [
      'Cách 1 (Toàn bộ các lớp): Vào Bảng điều khiển Giáo viên -> mục "Số liệu & Phổ điểm" để xem phổ điểm, tỷ lệ đạt/khá/giỏi và so sánh giữa các bài thi.',
      'Cách 2 (Từng lớp cụ thể): Mở chi tiết lớp -> chọn tab "Bảng điểm & AI" -> xem "Bảng điểm ma trận" (có tô màu theo mức điểm) và bấm "Xuất Excel (.xlsx)".',
      'Phân tích AI chuyên sâu (GV VIP): Chuyển sang mục "Phân tích AI chuyên sâu" trong tab Bảng điểm & AI để hệ thống chỉ ra chuyên đề yếu của lớp, học sinh tụt phong độ và gợi ý giao đề ôn bù.',
    ],
    notes: [
      'Ngoài ra, Thầy/Cô có thể bấm trực tiếp vào tên từng học sinh trong bảng điểm để xem hồ sơ chi tiết, lịch sử làm bài và số lần vi phạm của em đó.',
    ],
  },
  {
    id: 'pricing-vip-free',
    category: 'pricing',
    title: 'Bảng giá chính thức Gói Free, Giáo Viên VIP & Học Sinh VIP',
    command: '!gia',
    triggers: [
      'bang gia',
      'gia goi',
      'mua goi',
      'goi vip',
      'goi giao vien',
      'goi pro',
      'goi hoc sinh',
      'bao nhieu tien',
      'nang cap',
      'gia han',
      'mien phi',
      'ban free',
      'gioi han free',
      'quyen loi vip',
    ],
    summary:
      'Gói Free 0đ trọn đời; Giáo Viên VIP 999.000đ/năm (+800 Credit AI); Học Sinh VIP 299.000đ/năm (+700 Credit AI); nạp Credit AI từ 10.000đ (1đ = 1 Credit).',
    steps: [
      'Gói Giáo Viên Free (0đ trọn đời): Tối đa 1 lớp / 40 HS, 30 đề, dùng thử 10 lần nhập Word (.docx), 30 lần tạo thủ công, 5 tờ chấm OMR A4, 50 câu Ngân hàng.',
      'Gói Giáo Viên VIP / PRO: 999.000đ / 1 năm (≈83.250đ/tháng, tặng 800 Credit AI) — Không giới hạn lớp/sĩ số, không giới hạn trộn đề Word & tạo thủ công, mở khóa AI Tạo đề theo ma trận, tách đề PDF/Ảnh OCR, chấm OMR A4 không giới hạn, giám sát thi LIVE Proctor + Siêu chặt, Phân tích AI & Liên kết GVBM.',
      'Gói Học Sinh Free (0đ trọn đời): Miễn phí Bảng tuần hoàn 118 nguyên tố IUPAC, Máy cân bằng PTHH, Sổ tay công thức, Casio fx-580VN X, Sổ tay lỗi sai SRS, Lộ trình học, 5 tim/ngày kho đề FREE, tặng 1.000 Credit khi xác thực email.',
      'Gói Học Sinh VIP: 299.000đ / 1 năm (≈24.900đ/tháng, tặng 700 Credit AI) — Mở khóa 100% kho đề PRO/VIP (THPT QG, ĐGNL HSA/V-ACT, TSA), 99 tim/ngày, Gia sư AI chẩn đoán lỗ hổng & AI Doc Studio.',
      'Nạp thêm ELEC AI Credit: Từ 10.000đ trở lên (1 VNĐ = 1 Credit; gói 200k thưởng +10%, 500k thưởng +20%).',
    ],
    notes: [
      'Hạn dùng tính từ lúc kích hoạt, cộng dồn nếu gia hạn sớm, không tự động trừ tiền.',
      'Gõ !stk để xem thông tin chuyển khoản VietQR kích hoạt tự động.',
    ],
  },
  {
    id: 'payment-vietqr-key',
    category: 'pricing',
    title: 'Hướng dẫn chuyển khoản VietQR, Kích hoạt Key PRO & Xử lý chờ duyệt VIP',
    command: '!stk',
    triggers: [
      'chuyen khoan',
      'thanh toan',
      'so tai khoan',
      'stk',
      'mbbank',
      'vietqr',
      'qr thanh toan',
      'tai khoan ngan hang',
      'kich hoat key',
      'nhap key pro',
      'pro-xxxx',
    ],
    summary:
      'Thanh toán tự động qua VietQR trên web (kích hoạt sau 15–30 giây) hoặc chuyển khoản MBBANK STK 999988882010 chủ TK NGUYEN THE DUY, hoặc nhập Key PRO-XXXX-XXXX.',
    steps: [
      `Ngân hàng: ${BANK_INFO.bankName}`,
      `Số tài khoản: ${BANK_INFO.accountNo}`,
      `Chủ tài khoản: ${BANK_INFO.accountName}`,
      'Nội dung chuyển khoản: ELECAI PRO <Mã tài khoản> (Giáo viên) hoặc ELECAI VIP <Mã tài khoản> (Học sinh).',
      'Cách nhanh nhất: Vào mục "Nâng cấp VIP" trên web https://www.elecai.id.vn để quét mã VietQR — hệ thống tự động điền đúng nội dung và kích hoạt sau 15–30 giây.',
      'Nếu có Key kích hoạt (dạng PRO-XXXX-XXXX): Vào mục Nâng cấp / Giáo viên PRO trên web -> dán Key vào ô kích hoạt -> bấm "Kích hoạt" để mở khóa ngay.',
    ],
    notes: [
      'Nếu đã chuyển khoản quá 2 phút chưa thấy lên VIP (hoặc quên ghi nội dung CK), vui lòng gửi ảnh biên lai + Email hoặc Mã định danh ELECAI-XXXXXX ngay trong nhóm để Admin duyệt thủ công trong vài phút ạ.',
    ],
  },
  {
    id: 'credit-economics',
    category: 'credit',
    title: 'Hệ thống ELEC AI Credit (1 VNĐ = 1 Credit) & Bảng mức trừ từng tác vụ AI',
    command: '!credit',
    triggers: [
      'credit',
      'het credit',
      'nap credit',
      'tru credit',
      'gia ai',
      'chi phi ai',
      'hoan credit',
      'qua dang ky',
      '1000 credit',
      'deepthink',
    ],
    summary:
      'Quy đổi minh bạch 1 VNĐ = 1 Credit, tặng 1.000 Credit khi đăng ký & xác thực email, nạp từ 10.000đ và tự động hoàn 100% Credit nếu AI gặp sự cố.',
    steps: [
      'Quà khởi đầu: Tặng 1.000 Credit miễn phí khi đăng ký mới và xác thực email (đăng nhập Google được xác thực ngay).',
      'Mức trừ Credit theo từng tác vụ AI:',
      '  • Chat nhanh ELEC AI: 100 Credit/lượt (+200 Credit/ảnh OCR đính kèm, +100 Credit/tài liệu).',
      '  • Gia sư ngữ cảnh / Word Copilot: 300 Credit/lượt.',
      '  • Suy luận sâu (DeepThink): 500 Credit/lượt.',
      '  • Phân tích lỗi sai / Lộ trình AI / Quét chuẩn PDF-Word: 1.000 Credit/lượt.',
      '  • AI Tạo đề chuẩn GDPT 2018: ≤10 câu = 1.000 | 11–20 câu = 1.500 | 21–40 câu = 2.500 | >40 câu = 3.000 Credit.',
      '  • Báo cáo định hướng ngành nghề & tuyển sinh AI: 2.000 Credit/báo cáo.',
      'Nạp Credit: Từ 10.000đ trở lên (gói 200.000đ thưởng +10% = 220.000 Credit; gói 500.000đ thưởng +20% = 600.000 Credit).',
    ],
    notes: [
      'Cam kết hoàn tiền tự động: Nếu tác vụ AI gặp lỗi hệ thống, ELEC AI tự động hoàn lại 100% số Credit đã trừ.',
      'Các công cụ không dùng LLM (Trộn đề Word, Chấm OMR, Phòng thi, Bảng tuần hoàn, Cân bằng PTHH, Công thức, Casio 580) KHÔNG trừ Credit AI.',
    ],
  },
  {
    id: 'student-join-class',
    category: 'student',
    title: 'Hướng dẫn Học sinh tham gia lớp học & làm bài kiểm tra',
    command: '!vaolop',
    triggers: [
      'hoc sinh vao lop',
      'tham gia lop',
      'nhap ma lop',
      'khong vao duoc lop',
      'hs lam bai',
      'nop bai thi',
      'lop hoc cua toi',
    ],
    summary:
      'Học sinh đăng nhập bằng vai trò Học sinh -> vào Lớp học của tôi -> nhập Mã lớp hoặc quét Mã QR của Thầy/Cô để vào lớp và làm đề được giao.',
    steps: [
      'Bước 1: Học sinh truy cập https://www.elecai.id.vn và đăng nhập (chọn vai trò Học sinh).',
      'Bước 2: Mở mục "Lớp học của tôi" -> bấm "Tham gia lớp" -> nhập đúng Mã lớp (dạng TENLOP-XXXXXXXX) hoặc quét Mã QR Thầy/Cô gửi.',
      'Bước 3: Nếu lớp đang bật duyệt thành viên, học sinh chờ Thầy/Cô duyệt trong mục "Chờ duyệt vào lớp"; nếu đã tắt duyệt thì vào thẳng lớp ngay.',
      'Bước 4: Vào tên lớp -> chọn đề kiểm tra đang mở -> bấm "Bắt đầu làm bài" và nộp bài trước khi hết giờ.',
    ],
    notes: [
      'Học sinh nhập sai mã lớp quá 5 lần trong 10 phút sẽ bị tạm khóa chống dò mã trong vài phút. Hãy copy dán đúng mã hoặc dùng Mã QR.',
    ],
  },
  {
    id: 'student-features',
    category: 'student',
    title: 'Hệ sinh thái công cụ Học sinh KHTN (Lý – Hóa – Sinh) trên ELEC AI',
    command: '!hs',
    triggers: [
      'hoc sinh',
      'tinh nang hoc sinh',
      'bang tuan hoan',
      'can bang phuong trinh',
      'phong thi ao',
      'phong thi nghiem',
      'lab 3d',
      'so tay loi sai',
      'srs',
      'lo trinh elo',
      'ai doc studio',
      'tinh diem xet tuyen',
      'diem chuan',
      'riasec',
      'huong nghiep',
      'casio',
      'tro choi khoa hoc',
    ],
    summary:
      '18+ công cụ chuyên sâu cho học sinh THCS & THPT ôn thi Lý – Hóa – Sinh GDPT 2018 & THPT QG / ĐGNL.',
    steps: [
      'Trợ lý AI giải bài tập KHTN (/tro-ly-ai-giai-hoa): Hỗ trợ 6 chế độ sư phạm (Tự động, Giải chi tiết, Gợi ý Socratic, Kiểm tra bài làm, Ôn lý thuyết, Tạo bài tương tự), tải tới 10 ảnh đề bài.',
      'Phòng thi ảo THPT QG & ĐGNL (/phong-thi-ao): Đề chuẩn 3 phần 50 phút, phiếu OMR điện tử, chấm điểm lũy tiến chuẩn Bộ GD&ĐT và phân tích bẫy đề.',
      'Công cụ Khoa học tất định miễn phí: Bảng tuần hoàn 118 nguyên tố IUPAC (/bang-tuan-hoan), Máy cân bằng PTHH (/can-bang-phuong-trinh-hoa-hoc), Sổ tay công thức Lý–Hóa–Sinh, Máy tính Casio fx-580VN X.',
      'Phòng thí nghiệm ảo 3D & Trò chơi khoa học: Lab Hóa 3D, 7 mô phỏng Vật lí thực tế (/phong-thi-nghiem-vat-li), Lab Sinh học & mini-game ôn bài.',
      'Cá nhân hóa & Tuyển sinh: Lộ trình điểm Elo, Sổ tay lỗi sai SRS SM-2, AI Doc Studio (tóm tắt PDF -> Flashcard/Quiz), Tính điểm xét tuyển, Tra cứu điểm chuẩn ĐH & Test hướng nghiệp RIASEC.',
    ],
    notes: [
      'Đa số công cụ cốt lõi hoàn toàn miễn phí cho học sinh. Gói Học Sinh VIP chỉ 299.000đ/năm mở khóa 100% kho đề PRO/VIP và 99 tim/ngày.',
    ],
  },
  {
    id: 'account-login-otp',
    category: 'account',
    title: 'Đăng nhập, Xác thực Email OTP, Đổi vai trò GV/HS & Xem Mã định danh ELECAI',
    command: '!taikhoan',
    triggers: [
      'dang nhap',
      'dang ky',
      'otp',
      'khong nhan duoc otp',
      'xac thuc email',
      'quen mat khau',
      'ma dinh danh',
      'elecai-',
      'chon nham vai tro',
      'doi vai tro',
      'tai khoan giao vien',
      'khong thay giao dien giao vien',
    ],
    summary:
      'Hướng dẫn đăng nhập Google/Email, xử lý lỗi không nhận OTP, tìm Mã định danh ELECAI-XXXXXX và chuyển đúng vai trò Giáo viên.',
    steps: [
      'Đăng nhập nhanh nhất: Nên chọn "Đăng nhập bằng Google" để tự động xác thực email ngay lập tức và nhận sẵn 1.000 Credit khởi đầu.',
      'Không nhận được mã OTP qua Email: Kiểm tra thư mục Spam / Thư rác / Quảng cáo; chờ 60 giây rồi bấm gửi lại; kiểm tra gõ đúng địa chỉ email (không thừa dấu cách).',
      'Xem Mã định danh (ELECAI-XXXXXX): Mở mục "Hồ sơ" / "Nâng cấp VIP" trên góc trên bên phải web — mã dạng ELECAI-XXXXXX hiển thị ngay trong thẻ tài khoản.',
      'Chọn nhầm vai trò Học sinh thay vì Giáo viên: Vào mục Hồ sơ cá nhân để kiểm tra vai trò, hoặc nhắn Email đăng nhập vào nhóm để Admin hỗ trợ chuyển đổi/đồng bộ ngay.',
    ],
    notes: [
      'Khi cần Admin kiểm tra tài khoản, Thầy/Cô chỉ cần gửi Email đăng nhập hoặc Mã định danh ELECAI-XXXXXX (tuyệt đối không gửi mật khẩu trong nhóm).',
    ],
  },
  {
    id: 'troubleshooting-common',
    category: 'troubleshooting',
    title: 'Khắc phục lỗi thường gặp (Web, Cache, Camera OMR/Proctor, File Word, Đồng bộ)',
    command: '!loi',
    triggers: [
      'bi loi',
      'khong vao duoc',
      'man hinh trang',
      'khong tai duoc',
      'khong mo duoc',
      'loi camera',
      'khong bat duoc camera',
      'loi luu de',
      'khong dong bo',
      'lag',
      'cham',
      'loi hien thi',
      'bao loi',
    ],
    summary:
      'Checklist 5 bước tự xử lý nhanh các lỗi phổ biến trên ELEC AI và thông tin cần gửi Admin nếu cần kiểm tra sâu.',
    steps: [
      '1. Kiểm tra đúng đường dẫn chính thức: https://www.elecai.id.vn (khuyến nghị dùng Google Chrome hoặc Edge bản mới nhất).',
      '2. Lỗi giao diện cũ / trắng trang sau bản cập nhật: Nhấn Ctrl + F5 (máy tính) hoặc kéo tải lại / mở thử bằng tab Ẩn danh để làm mới bộ nhớ đệm (Cache).',
      '3. Lỗi không mở được Camera (Chấm OMR / Phòng thi LIVE): Bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt -> bật quyền "Cho phép" cho Máy ảnh (Camera) & Micro rồi tải lại trang.',
      '4. Lỗi nhập file Word: Đảm bảo file có đuôi .docx (mở bằng Word chọn Save As -> .docx nếu đang là .doc cũ), tránh ảnh quá nặng >10MB.',
      '5. Nếu vẫn gặp lỗi: Chụp ảnh màn hình lỗi + nhắn kèm Email/Mã định danh ELECAI-XXXXXX và thao tác vừa thực hiện để Admin kiểm tra ngay.',
    ],
    notes: [
      'Nếu báo lỗi tài khoản hoặc giao dịch, Admin sẽ trực tiếp vào hỗ trợ trong nhóm.',
    ],
  },
  {
    id: 'about-elec-ai',
    category: 'about',
    title: 'Giới thiệu ELEC Science AI, Nhà sáng lập & Kênh chính thức',
    command: '!gioithieu',
    triggers: [
      'elec ai la gi',
      'gioi thieu elec',
      'ai tao ra elec',
      'nha sang lap',
      'nguyen the duy',
      'tac gia',
      'lien he admin',
      'facebook admin',
      'kenh youtube',
      'link web',
      'trang chu',
    ],
    summary:
      'ELEC Science AI (https://www.elecai.id.vn) là nền tảng EdTech AI học tập & khảo thí trực tuyến chuẩn GDPT 2018 do Nguyễn Thế Duy sáng lập.',
    steps: [
      `Website chính thức: ${OFFICIAL_WEBSITE_URL}`,
      'Nhà sáng lập & Phát triển chính: Nguyễn Thế Duy (Duy TK / Tk Media) — Giải Ba cuộc thi Học sinh phổ thông với ý tưởng khởi nghiệp tỉnh Hưng Yên 2026.',
      `Kênh YouTube hướng dẫn: ${OFFICIAL_YOUTUBE_CHANNEL_URL}`,
      `Nhóm Zalo Giáo viên: ${TARGET_ZALO_GROUP_URL}`,
      `Facebook Admin hỗ trợ: ${ADMIN_FACEBOOK_URL}`,
    ],
    notes: [
      'Nền tảng trọng tâm 3 môn KHTN (Vật lí, Hóa học, Sinh học) chuẩn GDPT 2018 & mở rộng công cụ tạo đề, trộn đề, OMR, giám sát thi cho mọi môn học THPT/THCS.',
    ],
  },
];

// Từ đồng nghĩa/biến thể thường gặp giúp tăng độ chính xác khi tìm kiếm ngữ nghĩa nhẹ (lightweight RAG)
const SYNONYM_EXPANSIONS = [
  ['duyet', ['phe duyet', 'chap nhan', 'tu dong vao', 'vao thang', 'cho duyet']],
  ['thanh vien', ['hoc sinh', 'hs', 'em', 'lop']],
  ['tron de', ['dao de', 'dao ma de', 'xuat zip', 'file word', 'docx']],
  ['tao de', ['soan de', 'sinh de', 'autoexam', 'ma tran']],
  ['omr', ['cham phieu', 'quet phieu', 'phieu to', 'cham a4', 'cham giay']],
  ['proctor', ['giam sat', 'chong gian lan', 'camera', 'lockdown', 'sieu chat', 'chuyen tab']],
  ['gia', ['bao nhieu', 'phi', 'tien', 'goi vip', 'goi pro', 'nang cap', 'gia han']],
  ['chuyen khoan', ['ck', 'stk', 'thanh toan', 'vietqr', 'mbbank']],
  ['gvbm', ['giao vien bo mon', 'lien ket lop', 'gvcn']],
  ['thi lai', ['lam lai', 'xin thi lai', 'mo lai bai']],
  ['credit', ['tin dung', 'diem ai', 'het luot', 'nap them']],
];

function expandQueryTokens(normQuery) {
  const tokens = new Set(normQuery.split(' ').filter((t) => t.length >= 2));
  for (const [root, syns] of SYNONYM_EXPANSIONS) {
    if (normQuery.includes(root) || syns.some((s) => normQuery.includes(s))) {
      tokens.add(root);
      syns.forEach((s) => {
        s.split(' ').forEach((w) => {
          if (w.length >= 2) tokens.add(w);
        });
      });
    }
  }
  return [...tokens];
}

/**
 * Truy xuất top-K tài liệu kiến thức liên quan nhất cho câu hỏi của người dùng.
 * Kết hợp khớp cụm từ (phrase match) + khớp tiêu đề + mở rộng từ đồng nghĩa.
 */
export function searchKnowledgeBase(query, { limit = 3, minScore = 2 } = {}) {
  const normQuery = normalizeForSearch(query);
  if (!normQuery) return [];

  const queryTokens = expandQueryTokens(normQuery);
  const scored = [];

  for (const doc of KNOWLEDGE_DOCS) {
    let score = 0;
    const matchedTriggers = [];
    const titleNorm = normalizeForSearch(doc.title);
    const summaryNorm = normalizeForSearch(doc.summary);
    const bodyNorm = normalizeForSearch([...doc.steps, ...(doc.notes || [])].join(' '));

    // 1. Phrase trigger matching (trọng số cao nhất)
    for (const trig of doc.triggers) {
      const trigNorm = normalizeForSearch(trig);
      if (!trigNorm) continue;
      if (normQuery.includes(trigNorm)) {
        // Cụm từ dài & cụ thể được cộng điểm cao hơn nhiều
        score += 6 + Math.min(10, trigNorm.length * 0.45);
        matchedTriggers.push(trig);
      } else {
        // Kiểm tra khớp từng từ trong cụm trigger (nếu cụm >= 2 từ)
        const trigWords = trigNorm.split(' ').filter((w) => w.length >= 2);
        if (trigWords.length >= 2) {
          const hitWords = trigWords.filter((w) => normQuery.includes(w));
          if (hitWords.length === trigWords.length) {
            score += 5 + trigWords.length;
            matchedTriggers.push(trig);
          } else if (hitWords.length >= Math.ceil(trigWords.length * 0.67)) {
            score += 2.2;
          }
        }
      }
    }

    // 2. Token overlap với title / summary / body
    for (const tok of queryTokens) {
      if (tok.length < 2) continue;
      if (titleNorm.includes(tok)) score += 2.0;
      else if (summaryNorm.includes(tok)) score += 1.1;
      else if (bodyNorm.includes(tok)) score += 0.45;
    }

    if (score >= minScore) {
      scored.push({
        doc,
        score: Math.round(score * 100) / 100,
        matchedTriggers: [...new Set(matchedTriggers)].slice(0, 4),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, limit));
}

export function getKnowledgeDocById(id) {
  return KNOWLEDGE_DOCS.find((d) => d.id === id) || null;
}

/**
 * Danh sách ảnh chụp màn hình WEB THẬT ELEC AI đã khoanh tròn đỏ từng bước thao tác.
 * Khi người dùng hỏi, Bot ưu tiên gửi bộ ảnh từng bước thật này (gửi riêng qua DM của người hỏi).
 */
export const REAL_STEP_GUIDES = {
  'classroom-approval': [
    {
      file: 'classroom-approval-step1.png',
      caption: 'Bước 1/2: Vào "Quản lý Lớp học" -> bấm mở lớp cần tắt/bật duyệt thành viên',
    },
    {
      file: 'classroom-approval-step2.png',
      caption: 'Bước 2/2: Chọn tab "Học sinh" -> "Chờ duyệt vào lớp" -> bỏ tích "Học sinh phải được duyệt mới vào lớp" (KHÔNG nằm ở tab Cài đặt!)',
    },
  ],
  'classroom-gvbm': [
    {
      file: 'classroom-gvbm-step1.png',
      caption: 'Bước 1/2 (GV chủ nhiệm): Mở chi tiết lớp -> tab "GV bộ môn" -> chọn Môn học và bấm "Tạo key mới" để gửi GVBM',
    },
    {
      file: 'classroom-gvbm-step2.png',
      caption: 'Bước 2/2 (GV bộ môn): Vào "Quản lý Lớp học" -> khu vực Liên kết lớp GVBM -> dán Key GVCN gửi (KHÔNG dùng Mã lớp học sinh)',
    },
  ],
  'classroom-create-and-join': [
    {
      file: 'classroom-create-and-join-step1.png',
      caption: 'Bước 1/2: Vào mục "Quản lý Lớp học" -> bấm nút "Tạo lớp mới"',
    },
    {
      file: 'classroom-create-and-join-step2.png',
      caption: 'Bước 2/2: Nhập tên lớp, chọn khối/môn và dán danh sách từ Excel/vnEdu/SMAS (có nút tự cấp SBD)',
    },
  ],
  'classroom-retry-request': [
    {
      file: 'classroom-retry-request-step1.png',
      caption: 'Mở chi tiết lớp -> chọn tab "Học sinh" -> mục con "Đơn xin thi lại" để Duyệt hoặc Từ chối',
    },
  ],
  'scores-analytics-excel': [
    {
      file: 'scores-analytics-excel-step1.png',
      caption: 'Mở chi tiết lớp -> chọn tab "Bảng điểm & AI" -> xem bảng điểm ma trận, Phân tích AI và bấm "Xuất Excel (.xlsx)"',
    },
  ],
  'exam-word-shuffle': [
    {
      file: 'exam-word-shuffle-step1.png',
      caption: 'Bước 1/2: Vào mục "Biên soạn & Kho đề" -> bấm nút Tạo đề / Nhập Word (.docx)',
    },
    {
      file: 'exam-word-shuffle-step2.png',
      caption: 'Bước 2/2: Chọn tab Nhập Word (.docx) -> tải file đề 3 phần lên để đảo nhiều mã đề và xuất ZIP in A4',
    },
  ],
  'exam-ai-autoexam': [
    {
      file: 'exam-ai-autoexam-step1.png',
      caption: 'Vào "Biên soạn & Kho đề" -> mở tab AutoExam AI Studio để AI tạo đề 3 phần chuẩn THPT 2025/2026',
    },
  ],
  'omr-paper-grading': [
    {
      file: 'omr-paper-grading-step1.png',
      caption: 'Vào mục "Khảo thí & Chấm thi" -> chọn "Chấm phiếu trắc nghiệm A4" để in phiếu A4, tạo bài chấm và quét Camera OMR',
    },
  ],
  'student-join-class': [
    {
      file: 'student-join-class-step1.png',
      caption: 'Học sinh đăng nhập -> mục "Lớp học của tôi" -> bấm "Tham gia lớp mới" và nhập Mã lớp Thầy/Cô gửi',
    },
  ],
  'pricing-vip-free': [
    {
      file: 'pricing-vip-free-step1.png',
      caption: 'Vào mục Nâng cấp VIP trên web elecai.id.vn -> chọn gói Giáo viên VIP (999k/năm) hoặc Học sinh VIP (299k/năm)',
    },
  ],
  'account-login-otp': [
    {
      file: 'account-login-otp-step1.png',
      caption: 'Mở trang Hồ sơ cá nhân để xem Mã định danh tài khoản (ELECAI-XXXXXX) khi cần Admin hỗ trợ hoặc chuyển khoản',
    },
  ],
};

/**
 * Lấy danh sách ảnh hướng dẫn trực quan (ưu tiên bộ ảnh chụp màn hình web thật khoanh tròn đỏ từng bước,
 * nếu chủ đề chưa có ảnh chụp bước riêng thì fallback về ảnh sơ đồ HD).
 */
export function getGuideImagesForDoc(docId, baseUrl = DEFAULT_CLOUD_BASE_URL) {
  const doc = getKnowledgeDocById(docId);
  if (!doc) return [];
  const cleanBase = String(baseUrl || DEFAULT_CLOUD_BASE_URL).replace(/\/+$/, '');
  const realSteps = REAL_STEP_GUIDES[doc.id];
  if (Array.isArray(realSteps) && realSteps.length > 0) {
    return realSteps.map((step, idx) => ({
      docId: doc.id,
      step: idx + 1,
      totalSteps: realSteps.length,
      isRealWebCapture: true,
      title: `${doc.title}${realSteps.length > 1 ? ` (Bước ${idx + 1}/${realSteps.length})` : ''}`,
      url: `${cleanBase}/guides/${encodeURIComponent(step.file)}`,
      caption: step.caption,
    }));
  }
  return [
    {
      docId: doc.id,
      step: 1,
      totalSteps: 1,
      isRealWebCapture: false,
      title: doc.title,
      url: `${cleanBase}/guides/${encodeURIComponent(doc.id)}.png`,
      caption: `Ảnh hướng dẫn trực quan: ${doc.title}${doc.command ? ` (Lệnh nhanh: ${doc.command})` : ''} — ELEC AI`,
    },
  ];
}

export function getGuideImageForDoc(docId, baseUrl = DEFAULT_CLOUD_BASE_URL) {
  return getGuideImagesForDoc(docId, baseUrl)[0] || null;
}

export function formatKnowledgeDocForZalo(doc) {
  if (!doc) return '';
  const lines = [
    `[ELEC AI · HƯỚNG DẪN] ${doc.title.toUpperCase()}`,
    '────────────────────────',
    '',
  ];
  for (const step of doc.steps || []) {
    lines.push(step.startsWith('  •') || step.startsWith('•') || /^\d+\./.test(step) || /^Bước\s+\d+/i.test(step) ? step : `• ${step}`);
  }
  if (Array.isArray(doc.notes) && doc.notes.length > 0) {
    lines.push('', 'LƯU Ý QUAN TRỌNG:');
    for (const note of doc.notes) {
      lines.push(`• ${note}`);
    }
  }
  lines.push('', '────────────────────────', `ELEC AI · Trợ lý Giáo viên 24/7 | ${OFFICIAL_WEBSITE_URL}`);
  return lines.join('\n');
}

export function formatRetrievedContextForPrompt(matches = []) {
  if (!Array.isArray(matches) || matches.length === 0) return '';
  return matches
    .map((m, idx) => {
      const d = m.doc;
      const lines = [
        `[Tài liệu #${idx + 1} | ${d.id} | Độ khớp: ${m.score}] ${d.title}`,
        `Tóm tắt: ${d.summary}`,
        'Thao tác/Thông tin chuẩn xác:',
        ...(d.steps || []).map((s) => `  - ${s}`),
      ];
      if (d.notes?.length) {
        lines.push('Lưu ý quan trọng:');
        d.notes.forEach((n) => lines.push(`  * ${n}`));
      }
      return lines.join('\n');
    })
    .join('\n\n');
}
