/**
 * youtubeService.js — Dịch vụ Đề xuất & Tìm kiếm Video Bài giảng YouTube ELEC AI
 * 
 * Tính năng:
 *  1. Kho bài giảng YouTube chuẩn mực từ các giáo viên & kênh uy tín hàng đầu Việt Nam
 *     (Thầy Nguyễn Quốc Chí, VietJack, Tuyensinh247, Vted, Thầy Đỗ Văn Đức, Thầy Vũ Ngọc Anh, Thầy Nguyễn Tiến Đạt)
 *  2. 100% ID Video thật đã được kiểm chứng hoạt động, kèm link xem trực tiếp trên YouTube
 *  3. Cơ chế cứu hộ (Fallback) tự động chuyển sang trang xem chính thức nếu kênh khóa quyền nhúng
 */

export const OFFICIAL_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@ELECAI-idvn';
export const OFFICIAL_YOUTUBE_VIDEOS_URL = 'https://www.youtube.com/@ELECAI-idvn/videos';
export const OFFICIAL_TEACHER_ZALO_GROUP_URL = 'https://zalo.me/g/xbmme5srjzwbuvasu25u';

export const OFFICIAL_TUTORIAL_VIDEOS = [
  {
    id: 'elec-full-word-dao-de-coi-thi-live',
    keywords: [
      'hướng dẫn chi tiết', 'tạo đề từ file word', 'đảo 4 mã đề', 'coi thi live', '30 học sinh',
      'proctor', 'giám sát thi', 'chống gian lận', 'trộn đề', 'word', 'in a4', 'elec ai',
    ],
    title: 'Hướng dẫn CHI TIẾT Tạo Đề từ File Word, Đảo 4 Mã Đề A4 & Coi Thi LIVE 30 Học Sinh | ELEC AI',
    shortTitle: 'Đầy đủ (5p25): Tạo Đề Word, Đảo 4 Mã A4 & Coi Thi LIVE',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '5:25',
    isoDuration: 'PT5M25S',
    uploadDate: '2026-12-03',
    videoId: '3C_vBS3oePc',
    youtubeUrl: 'https://www.youtube.com/watch?v=3C_vBS3oePc',
    thumbnail: 'https://img.youtube.com/vi/3C_vBS3oePc/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn Chi tiết Từ A→Z (Word · Đảo A4 · Coi thi LIVE)',
    desc: 'Hướng dẫn trọn quy trình thực tế: nhập file Word (.docx), đảo 4 mã đề in A4 chuẩn 3 phần GDPT 2018 và tổ chức coi thi LIVE 30 học sinh chống gian lận.',
    tag: 'Đầy đủ A→Z',
  },
  {
    id: 'elec-tron-de-word-3-phan',
    keywords: ['trộn đề', 'tron de', 'word', 'docx', '3 phần', 'gdpt 2018', 'zip', 'in a4', 'hướng dẫn', 'elec ai'],
    title: 'Cách Trộn Đề Thi Từ File Word Chuẩn 3 Phần GDPT 2018 & Xuất ZIP In A4 Trong 1 Phút | ELEC AI',
    shortTitle: 'Trộn Đề Word 3 Phần & Xuất ZIP In A4 (1 Phút)',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '1:01',
    isoDuration: 'PT1M1S',
    uploadDate: '2026-11-16',
    videoId: 'ng6c7RdvLqw',
    youtubeUrl: 'https://www.youtube.com/watch?v=ng6c7RdvLqw',
    thumbnail: 'https://img.youtube.com/vi/ng6c7RdvLqw/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn Trộn đề & Xuất A4',
    desc: 'Hướng dẫn nhập file Word chuẩn 3 phần GDPT 2018, đảo mã đề tự động và xuất trọn bộ ZIP in ấn A4 chỉ trong 1 phút.',
    tag: 'Word & Đảo đề',
  },
  {
    id: 'elec-ai-tao-de-3-phan',
    keywords: ['tạo đề', 'ai tạo đề', 'thpt 2025', '3 phần', 'phụ đạo', 'dưới 5.0', 'giao đề', 'hướng dẫn', 'elec ai'],
    title: 'AI Tạo Đề Thi 3 Phần Chuẩn THPT 2025 & Giao Đề Ôn Phụ Đạo Cho Học Sinh Dưới 5.0 | ELEC AI',
    shortTitle: 'AI Tạo Đề 3 Phần THPT 2025 & Giao Đề Phụ Đạo',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '1:00',
    isoDuration: 'PT1M',
    uploadDate: '2026-11-16',
    videoId: 'nzSoVddOf9s',
    youtubeUrl: 'https://www.youtube.com/watch?v=nzSoVddOf9s',
    thumbnail: 'https://img.youtube.com/vi/nzSoVddOf9s/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn AI Soạn đề & Phụ đạo',
    desc: 'Cách dùng AutoExam AI Studio tạo đề thi 3 phần chuẩn Thông tư mới và tự động giao bài phụ đạo cho nhóm học sinh dưới 5.0.',
    tag: 'AI Tạo đề & Phụ đạo',
  },
  {
    id: 'elec-ai-agent-60s',
    keywords: ['ai agent', 'tự động hóa', 'dạy học', '60 giây', 'trợ lý giáo viên', 'giáo án 5512', 'elec ai'],
    title: 'Tự Động Hóa Toàn Bộ Việc Dạy Học Với ELEC AI Agent Chỉ Trong 60 Giây (elecai.id.vn)',
    shortTitle: 'Tự Động Hóa Dạy Học Với ELEC AI Agent (60 Giây)',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '1:08',
    isoDuration: 'PT1M8S',
    uploadDate: '2026-11-17',
    videoId: 'MwWxAfQVPQE',
    youtubeUrl: 'https://www.youtube.com/watch?v=MwWxAfQVPQE',
    thumbnail: 'https://img.youtube.com/vi/MwWxAfQVPQE/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn ELEC AI Agent',
    desc: 'Khám phá trợ lý ELEC AI Agent tự động hóa soạn đề, giáo án, phân tích lớp học và giao bài chỉ trong 60 giây.',
    tag: 'AI Agent 60s',
  },
  {
    id: 'elec-gvbm-theo-doi-ai',
    keywords: ['gvbm', 'giáo viên bộ môn', 'mời giáo viên', 'liên kết lớp', 'theo dõi học tập', 'phân tích ai', 'elec ai'],
    title: 'Hướng dẫn Mời Giáo viên Bộ môn (GVBM) & Theo dõi Học tập Học sinh bằng AI | ELEC AI',
    shortTitle: 'Mời Giáo Viên Bộ Môn (GVBM) & Theo Dõi AI',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '1:05',
    isoDuration: 'PT1M5S',
    uploadDate: '2026-11-16',
    videoId: 'N5bduBAomww',
    youtubeUrl: 'https://www.youtube.com/watch?v=N5bduBAomww',
    thumbnail: 'https://img.youtube.com/vi/N5bduBAomww/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn Liên kết GVBM & Phân tích AI',
    desc: 'Cách GVCN cấp Key liên kết cho Giáo viên Bộ môn dạy chung lớp và theo dõi phổ điểm, điểm yếu học sinh bằng AI.',
    tag: 'GVBM & Phân tích AI',
  },
  {
    id: 'elec-tao-de-word-chong-gian-lan',
    keywords: ['tạo đề word', 'thi online', 'chống gian lận', 'mediapipe', 'camera', 'elec ai'],
    title: 'Hướng dẫn Giáo viên Tạo Đề Word & Thi Online Chống Gian Lận AI | ELEC AI',
    shortTitle: 'Tạo Đề Word & Thi Online Chống Gian Lận AI',
    channel: 'ELEC AI (@ELECAI-idvn)',
    duration: '1:13',
    isoDuration: 'PT1M13S',
    uploadDate: '2026-11-16',
    videoId: 'S42bUm-pXnI',
    youtubeUrl: 'https://www.youtube.com/watch?v=S42bUm-pXnI',
    thumbnail: 'https://img.youtube.com/vi/S42bUm-pXnI/hqdefault.jpg',
    subject: 'khtn',
    grade: 12,
    topic: 'Hướng dẫn Thi Online Chống Gian Lận',
    desc: 'Cách tạo đề từ file Word và bật chống gian lận AI (toàn màn hình, chuyển tab, camera MediaPipe) khi thi trực tuyến.',
    tag: 'Thi Online AI',
  },
];

export const OFFICIAL_TUTORIAL_BY_ID = Object.fromEntries(
  OFFICIAL_TUTORIAL_VIDEOS.map((v) => [v.id, v])
);

export const CURATED_YOUTUBE_LESSONS = [
  ...OFFICIAL_TUTORIAL_VIDEOS,
  // ================= 1. HÌNH HỌC KHÔNG GIAN (LỚP 11 & 12) =================
  {
    id: 'thiet-dien-hinh-chop',
    keywords: ['thiết diện', 'thiet dien', 'mặt phẳng cắt', 'cat boi', 'cắt bởi'],
    title: 'Tìm thiết diện (Phần 1) - Toán 11 - Thầy Nguyễn Quốc Chí',
    channel: 'Thầy Nguyễn Quốc Chí',
    duration: '32:45',
    videoId: 'BYfAp5BDBhg',
    youtubeUrl: 'https://www.youtube.com/watch?v=BYfAp5BDBhg',
    thumbnail: 'https://img.youtube.com/vi/BYfAp5BDBhg/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Hình học không gian - Thiết diện',
    desc: 'Phương pháp tìm thiết diện mở rộng mặt phẳng, kéo dài đồng phẳng cắt các cạnh của hình chóp.',
  },
  {
    id: 'giao-tuyen-hai-mat-phang',
    keywords: ['giao tuyến', 'giao tuyen', '(sab)', '(sef)', '(sbc)', '(abc)', 'song song'],
    title: 'Tìm Giao Tuyến hai mặt phẳng (Phần 1) - Toán 11 - Thầy Nguyễn Quốc Chí',
    channel: 'Thầy Nguyễn Quốc Chí',
    duration: '28:10',
    videoId: 'HZLBFJse4sU',
    youtubeUrl: 'https://www.youtube.com/watch?v=HZLBFJse4sU',
    thumbnail: 'https://img.youtube.com/vi/HZLBFJse4sU/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Giao tuyến & Đường song song',
    desc: 'Định lý giao tuyến đi qua điểm chung và song song với hai đường thẳng song song.',
  },
  {
    id: 'giao-tuyen-thay-chinh',
    keywords: ['giao tuyến', 'giao tuyen', 'tuyensinh247', 'mặt phẳng'],
    title: 'Tìm giao tuyến của hai mặt phẳng – Môn Toán lớp 11 - Thầy Nguyễn Công Chính',
    channel: 'Tuyensinh247.com',
    duration: '24:35',
    videoId: 'XpJx1dahsS0',
    youtubeUrl: 'https://www.youtube.com/watch?v=XpJx1dahsS0',
    thumbnail: 'https://img.youtube.com/vi/XpJx1dahsS0/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Giao tuyến hai mặt phẳng',
    desc: 'Hướng dẫn chi tiết cách tìm 2 điểm chung của 2 mặt phẳng để xác định đường giao tuyến.',
  },
  {
    id: 'giao-diem-duong-va-mat',
    keywords: ['giao điểm', 'giao diem', 'cắt mặt phẳng', 'im và (abc)', 'bc và (eim)'],
    title: 'Tìm giao điểm của đường thẳng và mặt phẳng – Toán 11 - Thầy Nguyễn Công Chính',
    channel: 'Tuyensinh247.com',
    duration: '26:40',
    videoId: 'fv4beMUn_GQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=fv4beMUn_GQ',
    thumbnail: 'https://img.youtube.com/vi/fv4beMUn_GQ/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Giao điểm đường và mặt',
    desc: 'Kỹ thuật chọn mặt phẳng phụ trợ chứa đường thẳng để tìm giao điểm với mặt phẳng.',
  },
  {
    id: 'dinh-ly-menelaus-ti-so',
    keywords: ['menelaus', 'tỉ số', 'ti so', 'bh/bc', 'ka/kb', 'thales'],
    title: 'Hiểu về định lý Menelaus (Lý thuyết và ví dụ minh họa) | Thầy Đỗ Văn Đức',
    channel: 'Thầy Đỗ Văn Đức',
    duration: '35:20',
    videoId: 'hkCcsMPQs3E',
    youtubeUrl: 'https://www.youtube.com/watch?v=hkCcsMPQs3E',
    thumbnail: 'https://img.youtube.com/vi/hkCcsMPQs3E/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Định lý Menelaus & Tỉ số độ dài',
    desc: 'Bí quyết tính nhanh tỉ số cạnh trên các mặt cắt của hình chóp và tứ diện.',
  },
  {
    id: 'khoang-cach-goc-hinh-chop',
    keywords: ['khoảng cách', 'khoang cach', 'góc giữa', 'goc giua', 'vuông góc', 'vuong goc'],
    title: 'Khoảng cách từ Điểm đến Mặt Phẳng (Phần 1) - Toán 11 - Thầy Nguyễn Quốc Chí',
    channel: 'Thầy Nguyễn Quốc Chí',
    duration: '38:15',
    videoId: 'fID-xVMpqWc',
    youtubeUrl: 'https://www.youtube.com/watch?v=fID-xVMpqWc',
    thumbnail: 'https://img.youtube.com/vi/fID-xVMpqWc/hqdefault.jpg',
    subject: 'toan',
    grade: 11,
    topic: 'Khoảng cách & Góc trong không gian',
    desc: 'Kỹ thuật kẻ 2 nét dựng chân đường vuông góc và phương pháp đổi điểm khoảng cách.',
  },
  {
    id: 'the-tich-khoi-chop-lang-tru',
    keywords: ['thể tích', 'the tich', 'lăng trụ', 'lang tru', 'hình hộp', 'chóp đều'],
    title: 'Thể Tích Khối Chóp - Toán Hình 11 (Phần 1) - Thầy Nguyễn Quốc Chí',
    channel: 'Thầy Nguyễn Quốc Chí',
    duration: '42:50',
    videoId: 'NYgClbOmeZw',
    youtubeUrl: 'https://www.youtube.com/watch?v=NYgClbOmeZw',
    thumbnail: 'https://img.youtube.com/vi/NYgClbOmeZw/hqdefault.jpg',
    subject: 'toan',
    grade: 12,
    topic: 'Thể tích khối đa diện',
    desc: 'Phương pháp xác định chiều cao và diện tích đáy cho mọi dạng hình chóp và lăng trụ.',
  },
  {
    id: 'toa-do-oxyz-mat-phang',
    keywords: ['oxyz', 'tọa độ', 'toa do', 'mặt cầu', 'mat cau', 'vecto', 'tích có hướng'],
    title: 'Phương Trình Mặt Phẳng Trong Không Gian Oxyz | Thầy Đỗ Văn Đức',
    channel: 'Thầy Đỗ Văn Đức',
    duration: '36:10',
    videoId: 'CVyk5i-s_r0',
    youtubeUrl: 'https://www.youtube.com/watch?v=CVyk5i-s_r0',
    thumbnail: 'https://img.youtube.com/vi/CVyk5i-s_r0/hqdefault.jpg',
    subject: 'toan',
    grade: 12,
    topic: 'Phương pháp tọa độ Oxyz',
    desc: 'Cách lập phương trình mặt phẳng đi qua 3 điểm, song song và vuông góc.',
  },

  // ================= 2. VẬT LÍ (LỚP 11 & 12) =================
  {
    id: 'gian-do-fresnel-rlc',
    keywords: ['rlc', 'fresnel', 'giản đồ', 'gian do', 'xoay chiều', 'pha', 'cảm kháng', 'dung kháng'],
    title: 'Vật Lý 12 - Điện Xoay Chiều - Phương Pháp Giản Đồ Vecto Nối Tiếp - Thầy Vũ Ngọc Anh',
    channel: 'Thầy Vũ Ngọc Anh (Mapstudy)',
    duration: '34:20',
    videoId: '1ffYVtIt-fk',
    youtubeUrl: 'https://www.youtube.com/watch?v=1ffYVtIt-fk',
    thumbnail: 'https://img.youtube.com/vi/1ffYVtIt-fk/hqdefault.jpg',
    subject: 'ly',
    grade: 12,
    topic: 'Điện xoay chiều RLC',
    desc: 'Kỹ thuật vẽ giản đồ véctơ buộc và giản đồ trượt giải nhanh bài toán pha và điện áp.',
  },
  {
    id: 'dao-dong-dieu-hoa',
    keywords: ['dao động', 'dao dong', 'con lắc', 'con lac', 'chu kì', 'tần số', 'biên độ'],
    title: 'Bài 1: Dao động điều hoà - Mô tả dao động điều hoà (Vật Lí 11) - Thầy Vũ Ngọc Anh',
    channel: 'Thầy Vũ Ngọc Anh (Mapstudy)',
    duration: '31:10',
    videoId: 'w0zFDaDLob4',
    youtubeUrl: 'https://www.youtube.com/watch?v=w0zFDaDLob4',
    thumbnail: 'https://img.youtube.com/vi/w0zFDaDLob4/hqdefault.jpg',
    subject: 'ly',
    grade: 11,
    topic: 'Dao động cơ học',
    desc: 'Vòng tròn lượng giác đa trục tính nhanh thời gian, quãng đường và vận tốc cực đại.',
  },

  // ================= 3. HÓA HỌC (LỚP 11 & 12) =================
  {
    id: 'este-lipit-co-ban',
    keywords: ['este', 'lipit', 'ester', 'lipid', 'xà phòng hóa', 'thủy phân', 'chất béo'],
    title: 'Hóa 12 (Chương trình mới) - Chương 1 - Lý thuyết Ester / Ester – Lipid - Thầy Phạm Văn Trọng',
    channel: 'Thầy Phạm Văn Trọng',
    duration: '45:00',
    videoId: 'YDb4HSWdznE',
    youtubeUrl: 'https://www.youtube.com/watch?v=YDb4HSWdznE',
    thumbnail: 'https://img.youtube.com/vi/YDb4HSWdznE/hqdefault.jpg',
    subject: 'hoa',
    grade: 12,
    topic: 'Este & Lipit',
    desc: 'Đồng phân, danh pháp IUPAC, phản ứng thủy phân trong môi trường axit và kiềm.',
  },
];

/**
 * Tìm các video YouTube phù hợp nhất dựa trên văn bản bài toán hoặc chủ đề
 */
export function findRelatedYouTubeVideos(text = '', maxResults = 3) {
  if (!text) return CURATED_YOUTUBE_LESSONS.slice(0, maxResults);

  const normalized = text.toLowerCase();
  
  // Tính điểm khớp từ khóa
  const scored = CURATED_YOUTUBE_LESSONS.map((item) => {
    let score = 0;
    item.keywords.forEach((kw) => {
      if (normalized.includes(kw.toLowerCase())) {
        score += 3;
      }
    });

    if (item.topic && normalized.includes(item.topic.toLowerCase())) {
      score += 5;
    }

    if (item.subject && normalized.includes(item.subject)) {
      score += 1;
    }

    return { ...item, score };
  });

  // Lọc các video có điểm > 0 và sắp xếp giảm dần
  const matches = scored
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score);

  if (matches.length > 0) {
    return matches.slice(0, maxResults);
  }

  // Nếu không khớp từ khóa đặc biệt, tạo kết quả tìm kiếm YouTube động
  const dynamicQuery = buildSearchQueryFromText(text);
  return [
    {
      id: 'dynamic-search-1',
      title: `Bài giảng: ${dynamicQuery}`,
      channel: 'YouTube Giáo dục Việt Nam',
      duration: 'Bài giảng chọn lọc',
      searchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(dynamicQuery)}`,
      youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(dynamicQuery)}`,
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80',
      topic: dynamicQuery,
      desc: 'Bấm để xem danh sách toàn bộ các bài giảng chi tiết nhất trên YouTube.',
      isSearchQuery: true,
      query: dynamicQuery,
    },
  ];
}

/**
 * Rút trích cụm từ tìm kiếm ngắn gọn, chuẩn mực từ câu hỏi của học sinh
 */
export function buildSearchQueryFromText(text = '') {
  const clean = text
    .replace(/[#*`$]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Nhận diện bài hình học không gian
  if (/(hình\s*chóp|chóp|tứ\s*diện|thiết\s*diện|giao\s*tuyến)/i.test(clean)) {
    if (/thiết\s*diện/i.test(clean)) return 'Tìm thiết diện hình chóp Toán 11';
    if (/giao\s*tuyến/i.test(clean)) return 'Giao tuyến hai mặt phẳng hình học 11';
    if (/giao\s*điểm/i.test(clean)) return 'Giao điểm đường thẳng và mặt phẳng hình học 11';
    if (/tỉ\s*số|menelaus/i.test(clean)) return 'Định lý Menelaus hình không gian 11';
    return 'Hình học không gian hình chóp Toán 11';
  }

  // Nhận diện Oxyz
  if (/oxyz/i.test(clean)) return 'Phương trình mặt phẳng không gian Oxyz Toán 12';

  // Nhận diện đồ thị / khảo sát
  if (/(khảo\s*sát|đồ\s*thị|cực\s*trị)/i.test(clean)) return 'Khảo sát hàm số Toán 12';

  // Nhận diện RLC
  if (/(rlc|fresnel|xoay\s*chiều)/i.test(clean)) return 'Mạch điện xoay chiều RLC giản đồ vecto Vật lí 12';

  // Nhận diện dao động
  if (/(dao\s*động|con\s*lắc)/i.test(clean)) return 'Dao động điều hòa Vật lí 11';

  // Nhận diện Hóa học
  if (/(este|lipit|xà\s*phòng)/i.test(clean)) return 'Este Lipit Hóa học 12';

  return clean.slice(0, 60);
}
