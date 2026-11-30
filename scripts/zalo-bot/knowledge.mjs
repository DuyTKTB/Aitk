import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ADMIN_FACEBOOK_URL,
  BANK_INFO,
  DEFAULT_CLOUD_BASE_URL,
  KNOWLEDGE_DOCS,
  OFFICIAL_VIDEOS,
  OFFICIAL_WEBSITE_URL,
  OFFICIAL_YOUTUBE_CHANNEL_URL,
  PRICING_CATALOG,
  TARGET_ZALO_GROUP_URL,
  formatKnowledgeDocForZalo,
  formatRetrievedContextForPrompt,
  getGuideImageForDoc,
  getGuideImagesForDoc,
  getKnowledgeDocById,
  normalizeForSearch,
  searchKnowledgeBase,
} from './knowledgeBase.mjs';

export {
  ADMIN_FACEBOOK_URL,
  BANK_INFO,
  DEFAULT_CLOUD_BASE_URL,
  KNOWLEDGE_DOCS,
  OFFICIAL_VIDEOS,
  OFFICIAL_WEBSITE_URL,
  OFFICIAL_YOUTUBE_CHANNEL_URL,
  PRICING_CATALOG,
  TARGET_ZALO_GROUP_URL,
  formatKnowledgeDocForZalo,
  formatRetrievedContextForPrompt,
  getGuideImageForDoc,
  getGuideImagesForDoc,
  getKnowledgeDocById,
  searchKnowledgeBase,
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const DEFAULT_WELCOME_TEMPLATE = [
  'Kính chào Thầy/Cô {name} đến với Cộng đồng Giáo viên ELEC AI.',
  '────────────────────────',
  'Em là Trợ lý Kỹ thuật chính thức của nền tảng ELEC Science AI (https://www.elecai.id.vn), hoạt động 24/7. Thầy/Cô có thể gõ !menu hoặc @Bot Elec AI kèm câu hỏi để nhận hướng dẫn chi tiết cùng ảnh chụp màn hình web có khoanh đỏ từng bước:',
  '',
  '• Lớp học & Duyệt thành viên (!duyet, !lop, !gvbm, !thilai)',
  '• Trộn đề Word 3 phần GDPT 2018 & Xuất ZIP A4 (!tronde): ' + OFFICIAL_VIDEOS.tronDeWord.url,
  '• AI Tạo đề THPT 2025/2026 & Giao đề phụ đạo (!taode): ' + OFFICIAL_VIDEOS.aiTaoDe.url,
  '• Chấm phiếu OMR A4 (!omr), Giám sát thi LIVE Proctor (!proctor), Gói VIP (!gia) & Credit (!credit)',
  '────────────────────────',
  'Kính chúc Thầy/Cô giảng dạy hiệu quả cùng ELEC AI.',
].join('\n');

export const MENU_TEXT = [
  'ELEC AI · TRUNG TÂM HỖ TRỢ NHANH 24/7',
  '────────────────────────',
  'Thầy/Cô chọn lệnh nhanh bên dưới hoặc @Bot Elec AI đặt câu hỏi trực tiếp (Bot tự động gửi kèm ảnh chụp web có khoanh đỏ từng bước vào tin nhắn riêng):',
  '',
  '[01] QUẢN LÝ LỚP HỌC & KHẢO THÍ',
  '• !lop — Tạo lớp, nhập Excel/vnEdu/SMAS, Mã lớp & QR',
  '• !duyet — Tắt/Bật duyệt thành viên vào lớp & Duyệt tất cả',
  '• !thilai — Duyệt đơn xin thi lại của học sinh',
  '• !gvbm — Tạo Key & liên kết Giáo viên Bộ môn (GVBM)',
  '• !diem — Bảng điểm ma trận, Phổ điểm, Phân tích AI & Xuất Excel',
  '',
  '[02] BIÊN SOẠN, TRỘN ĐỀ & CHẤM THI',
  '• !tronde — Trộn đề Word (.docx) 3 phần & Xuất ZIP in A4',
  '• !taode — AI Tạo đề THPT 2025/2026, Giao phụ đạo & Giáo án 5512',
  '• !nganhang — Ngân hàng câu hỏi & Nhập/Xuất Moodle/Anki/Kahoot',
  '• !omr — Chấm phiếu trắc nghiệm giấy A4 (OMR) bằng Camera/Ảnh',
  '• !proctor — Giám sát phòng thi LIVE & Chế độ Siêu chặt',
  '',
  '[03] GÓI VIP, CREDIT & TRA CỨU',
  '• !gia — Bảng giá Free, Giáo Viên VIP (999k) & Học Sinh VIP (299k)',
  '• !credit — Quy đổi 1đ = 1 Credit & bảng mức trừ từng tác vụ AI',
  '• !stk — Thông tin chuyển khoản VietQR & kích hoạt Key PRO',
  '• !hs — Hệ sinh thái công cụ cho Học sinh (Lý–Hóa–Sinh)',
  '• !taikhoan — Đăng nhập, lỗi OTP & xem Mã định danh ELECAI',
  '• !loi — Checklist tự xử lý nhanh các lỗi thường gặp',
  '• !video — Video hướng dẫn chính thức trên YouTube',
  '• !tim <từ khóa> — Tra cứu nhanh hướng dẫn (VD: !tim duyệt lớp)',
  '• !anh <chủ đề> — Nhận ngay ảnh hướng dẫn khoanh đỏ (VD: !anh gvbm)',
  '• /ai <câu hỏi> — Hỏi trực tiếp Trợ lý AI ELEC chuyên sâu',
  '────────────────────────',
  `Website: ${OFFICIAL_WEBSITE_URL}`,
  `YouTube: ${OFFICIAL_YOUTUBE_CHANNEL_URL}`,
].join('\n');

export const VIDEOS_TEXT = [
  'ELEC AI · VIDEO HƯỚNG DẪN CHÍNH THỨC',
  '────────────────────────',
  `1. ${OFFICIAL_VIDEOS.tronDeWord.title}`,
  `   Link: ${OFFICIAL_VIDEOS.tronDeWord.url}`,
  '',
  `2. ${OFFICIAL_VIDEOS.aiTaoDe.title}`,
  `   Link: ${OFFICIAL_VIDEOS.aiTaoDe.url}`,
  '────────────────────────',
  `Kênh YouTube chính thức: ${OFFICIAL_YOUTUBE_CHANNEL_URL}`,
].join('\n');

export const DEFAULT_FAQ_RULES = [
  {
    id: 'cho-duyet-vip',
    title: 'Xác nhận chuyển khoản / Chờ duyệt VIP',
    enabled: true,
    notifyAdmin: true,
    alwaysUseFaq: true,
    keywords: [
      'đã chuyển khoản',
      'vừa chuyển khoản',
      'mới chuyển khoản',
      'đã ck',
      'vừa ck',
      'chưa lên vip',
      'chưa lên pro',
      'kích hoạt giúp',
      'duyệt giúp',
      'chưa được nâng cấp',
      'lỗi thanh toán',
      'quên ghi nội dung',
      'ck nhầm nội dung',
    ],
    reply: [
      'Dạ em đã ghi nhận thông tin và chuyển ngay cảnh báo tới Admin để kiểm tra kích hoạt cho Thầy/Cô ạ!',
      'Để Admin duyệt nhanh nhất trong vài phút, Thầy/Cô vui lòng nhắn kèm trong nhóm:',
      '1. Ảnh biên lai chuyển khoản (nếu chưa gửi)',
      '2. Email đăng nhập hoặc Mã định danh tài khoản (dạng ELECAI-XXXXXX)',
      '3. Gói đăng ký (Giáo viên VIP 999k / Học sinh VIP 299k / Nạp Credit)',
      'Admin sẽ kiểm tra và nâng cấp ngay cho Thầy/Cô ạ!',
    ].join('\n'),
  },
  {
    id: 'duyet-thanh-vien',
    title: 'Tắt/Bật duyệt thành viên vào lớp',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'tắt duyệt thành viên',
      'tắt tính năng duyệt',
      'bật duyệt thành viên',
      'duyệt thành viên vào lớp',
      'duyệt học sinh vào lớp',
      'học sinh vào thẳng lớp',
      'không cần duyệt vào lớp',
      'chờ duyệt vào lớp',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('classroom-approval')),
  },
  {
    id: 'tron-de-word',
    title: 'Trộn đề Word 3 phần & Xuất ZIP A4',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'trộn đề',
      'file word',
      'nhập word',
      'docx',
      'xuất zip',
      'in a4',
      'đảo đề',
      'đảo mã đề',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('exam-word-shuffle')),
  },
  {
    id: 'ai-tao-de',
    title: 'AI Tạo đề THPT 2025/2026 & Giao bài phụ đạo',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'ai tạo đề',
      'tạo đề',
      'soạn đề',
      'ma trận đề',
      'phụ đạo',
      'dưới 5.0',
      'autoexam',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('exam-ai-autoexam')),
  },
  {
    id: 'cham-omr',
    title: 'Chấm phiếu trắc nghiệm OMR A4',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'chấm phiếu',
      'omr',
      'phiếu trả lời',
      'chấm a4',
      'quét phiếu',
      'mẫu phiếu tô',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('omr-paper-grading')),
  },
  {
    id: 'giam-sat-proctor',
    title: 'Giám sát phòng thi LIVE & Chống gian lận',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'proctor',
      'phòng thi live',
      'chống gian lận',
      'chế độ siêu chặt',
      'giám sát phòng thi',
      'camera giám sát',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('live-proctor-anticheat')),
  },
  {
    id: 'bang-gia-vip',
    title: 'Bảng giá Gói Free, Giáo Viên VIP & Học Sinh VIP',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'bảng giá',
      'giá gói',
      'mua gói',
      'gói vip',
      'gói giáo viên',
      'gói pro',
      'bao nhiêu tiền',
      'nâng cấp vip',
      'gia hạn',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('pricing-vip-free')),
  },
  {
    id: 'thanh-toan-ck',
    title: 'Hướng dẫn chuyển khoản VietQR & kích hoạt VIP',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'chuyển khoản',
      'thanh toán',
      'số tài khoản',
      'stk',
      'mbbank',
      'vietqr',
      'tài khoản ngân hàng',
      'kích hoạt key',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('payment-vietqr-key')),
  },
  {
    id: 'credit-ai',
    title: 'Bảng quy đổi & mức trừ ELEC AI Credit',
    enabled: true,
    notifyAdmin: false,
    keywords: [
      'nạp credit',
      'bảng giá credit',
      'trừ credit',
      'hết credit',
      'credit là gì',
      '1000 credit',
    ],
    reply: formatKnowledgeDocForZalo(getKnowledgeDocById('credit-economics')),
  },
];

// Ánh xạ nhanh các lệnh ! / sang tài liệu KB chuẩn
const COMMAND_TO_KB_ID = {
  '!lop': 'classroom-create-and-join',
  '/lop': 'classroom-create-and-join',
  '!duyet': 'classroom-approval',
  '/duyet': 'classroom-approval',
  '!thilai': 'classroom-retry-request',
  '/thilai': 'classroom-retry-request',
  '!gvbm': 'classroom-gvbm',
  '/gvbm': 'classroom-gvbm',
  '!tronde': 'exam-word-shuffle',
  '/tronde': 'exam-word-shuffle',
  '!taode': 'exam-ai-autoexam',
  '/taode': 'exam-ai-autoexam',
  '!nganhang': 'exam-question-bank',
  '/nganhang': 'exam-question-bank',
  '!omr': 'omr-paper-grading',
  '/omr': 'omr-paper-grading',
  '!proctor': 'live-proctor-anticheat',
  '/proctor': 'live-proctor-anticheat',
  '!giamsat': 'live-proctor-anticheat',
  '/giamsat': 'live-proctor-anticheat',
  '!diem': 'scores-analytics-excel',
  '/diem': 'scores-analytics-excel',
  '!gia': 'pricing-vip-free',
  '/gia': 'pricing-vip-free',
  '!vip': 'pricing-vip-free',
  '/vip': 'pricing-vip-free',
  '!stk': 'payment-vietqr-key',
  '/stk': 'payment-vietqr-key',
  '!thanhtoan': 'payment-vietqr-key',
  '/thanhtoan': 'payment-vietqr-key',
  '!credit': 'credit-economics',
  '/credit': 'credit-economics',
  '!vaolop': 'student-join-class',
  '/vaolop': 'student-join-class',
  '!hs': 'student-features',
  '/hs': 'student-features',
  '!hocsinh': 'student-features',
  '/hocsinh': 'student-features',
  '!taikhoan': 'account-login-otp',
  '/taikhoan': 'account-login-otp',
  '!otp': 'account-login-otp',
  '/otp': 'account-login-otp',
  '!loi': 'troubleshooting-common',
  '/loi': 'troubleshooting-common',
  '!gioithieu': 'about-elec-ai',
  '/gioithieu': 'about-elec-ai',
};

export function normalizeText(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Chuẩn hóa văn bản đầu ra cho Zalo: loại bỏ cú pháp Markdown thừa (**, ##, ```, [text](url)),
 * giữ nguyên URL sạch và ngắt dòng thoáng dễ đọc trên điện thoại.
 */
export function sanitizeZaloReply(text = '') {
  let out = String(text || '').trim();
  if (!out) return '';

  // Chuyển [Nhãn](https://...) -> Nhãn (https://...)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1 ($2)');
  // Bỏ code block ```...```
  out = out.replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, '$1');
  // Bỏ inline code `...`
  out = out.replace(/`([^`\n]+)`/g, '$1');
  // Bỏ heading markdown ### Title -> Title
  out = out.replace(/^\s{0,3}#{1,6}\s+/gm, '');
  // Bỏ bold/italic **text**, __text__
  out = out.replace(/\*\*([^*\n]+)\*\*/g, '$1');
  out = out.replace(/__([^_\n]+)__/g, '$1');
  // Chuyển bullet "* " ở đầu dòng sang "• "
  out = out.replace(/^\s*\*\s+/gm, '• ');
  // Gộp nhiều dòng trống liên tiếp (tối đa 1 dòng trống)
  out = out.replace(/\n{3,}/g, '\n\n');
  // Dọn khoảng trắng cuối dòng
  out = out.replace(/[ \t]+$/gm, '').trim();

  return out;
}

/* ============================================================
   BỘ NHỚ HỘI THOẠI ĐA LƯỢT (CONVERSATION MEMORY · TTL 15 PHÚT)
   ============================================================ */
const MEMORY_TTL_MS = 15 * 60 * 1000;
const MEMORY_MAX_TURNS = 6; // 3 cặp hỏi - đáp gần nhất
const MEMORY_MAX_SESSIONS = 300;
const conversationStore = new Map();

function pruneConversationStore(now = Date.now()) {
  for (const [k, entry] of conversationStore.entries()) {
    if (!entry || now - entry.updatedAt > MEMORY_TTL_MS) {
      conversationStore.delete(k);
    }
  }
  while (conversationStore.size > MEMORY_MAX_SESSIONS) {
    const oldestKey = conversationStore.keys().next().value;
    if (!oldestKey) break;
    conversationStore.delete(oldestKey);
  }
}

export function getConversationHistory(sessionKey) {
  if (!sessionKey) return [];
  pruneConversationStore();
  const entry = conversationStore.get(sessionKey);
  if (!entry) return [];
  return entry.turns.map((t) => ({ ...t }));
}

export function appendConversationTurn(sessionKey, userText, assistantText) {
  if (!sessionKey) return;
  const now = Date.now();
  pruneConversationStore(now);
  const entry = conversationStore.get(sessionKey) || { updatedAt: now, turns: [] };
  if (userText) entry.turns.push({ role: 'user', text: String(userText).slice(0, 600) });
  if (assistantText) entry.turns.push({ role: 'assistant', text: String(assistantText).slice(0, 900) });
  if (entry.turns.length > MEMORY_MAX_TURNS) {
    entry.turns = entry.turns.slice(-MEMORY_MAX_TURNS);
  }
  entry.updatedAt = now;
  conversationStore.delete(sessionKey);
  conversationStore.set(sessionKey, entry);
}

export function clearConversationHistory(sessionKey) {
  if (!sessionKey) {
    conversationStore.clear();
    return;
  }
  conversationStore.delete(sessionKey);
}

const ELEC_CONTEXT_HINTS = [
  'elec',
  'tron de',
  'tao de',
  'soan de',
  'word',
  'docx',
  'omr',
  'cham phieu',
  'cham bai',
  'cham diem',
  'giao bai',
  'giao de',
  'phu dao',
  'lop hoc',
  'duyet thanh vien',
  'duyet hoc sinh',
  'cho duyet',
  'thi lai',
  'gvbm',
  'giao vien bo mon',
  'hoc sinh',
  'giao vien',
  'tai khoan',
  'dang nhap',
  'otp',
  'vip',
  'pro',
  'credit',
  'nang cap',
  'thanh toan',
  'chuyen khoan',
  'gia han',
  'ma de',
  'ma lop',
  'xuat zip',
  'xuat excel',
  'bang diem',
  'in a4',
  'pdf',
  'ocr',
  'proctor',
  'giam sat',
  'chong gian lan',
  'sieu chat',
  'ngan hang cau hoi',
  'giao an',
  '5512',
  'voucher',
  'ma giam gia',
  'bang tuan hoan',
  'can bang phuong trinh',
  'phong thi ao',
  'link',
  'web',
  'app',
  'loi',
  'khong vao duoc',
  'huong dan',
  'cach dung',
  'lam sao',
  'the nao',
];

export function looksLikeQuestionForSupport(rawText = '') {
  const raw = String(rawText || '').trim();
  const norm = normalizeText(raw);
  if (norm.length < 6) return false;

  const hasElecCue = ELEC_CONTEXT_HINTS.some((kw) => norm.includes(kw));
  const hasQuestionCue =
    raw.includes('?') ||
    /\b(hoi|cho hoi|lam sao|cach|the nao|huong dan|bao nhieu|khong duoc|bi loi|tai sao|giup|ho tro|tu van|o dau|tat|bat|chinh)\b/.test(
      norm,
    );

  return hasElecCue && (hasQuestionCue || norm.length >= 16);
}

/**
 * Phát hiện các tình huống cần chuyển cảnh báo cho Admin (thanh toán, tài khoản lỗi, bug nghiêm trọng)
 * ngay cả khi câu hỏi được xử lý bởi AI.
 */
export function detectAdminEscalation(rawText = '') {
  const norm = normalizeText(rawText);
  if (!norm) return { notifyAdmin: false, escalationType: null };

  if (
    /\b(da chuyen khoan|vua chuyen khoan|moi chuyen khoan|da ck|vua ck|chua len vip|chua len pro|loi thanh toan|chuyen nham|quen noi dung|kich hoat giup|duyet vip giup)\b/.test(
      norm,
    )
  ) {
    return { notifyAdmin: true, escalationType: 'payment' };
  }

  if (
    /\b(mat tai khoan|khong dang nhap duoc|chon nham vai tro|doi sang giao vien|khong nhan duoc otp|bi khoa tai khoan|bi tru oan credit)\b/.test(
      norm,
    )
  ) {
    return { notifyAdmin: true, escalationType: 'account' };
  }

  if (
    /\b(loi he thong|sap web|man hinh trang|khong luu duoc bai|mat du lieu|bao loi 500|bao loi 403)\b/.test(norm)
  ) {
    return { notifyAdmin: true, escalationType: 'bug' };
  }

  return { notifyAdmin: false, escalationType: null };
}

/**
 * Nhận diện câu hỏi mang tính tình huống cụ thể / xử lý lỗi / so sánh / hỏi sâu
 * để tránh việc rule FAQ cứng nuốt mất câu hỏi chi tiết của giáo viên.
 */
function isNuancedOrTroubleshootingQuestion(rawText = '') {
  const norm = normalizeText(rawText);
  const words = norm.split(' ').filter(Boolean);
  if (words.length >= 14) return true;
  if (
    /\b(tai sao|vi sao|bi loi|khong duoc|bi mat|khong thay|khong hien|bi lech|bi dinh|so sanh|khac nhau|neu nhu|truong hop|chi co|co duoc khong|co bi|bao lau|het han thi|co tu dong|tu dong vao khong|da gui truoc do|khong nhan|bi treo|khong quet duoc)\b/.test(
      norm,
    )
  ) {
    return true;
  }
  return false;
}

/* ============================================================
   NẠP KHÓA AI TỪ .env & XOAY VÒNG KEY (KHỚP api/ai-chat.js)
   ============================================================ */
let cachedEnvMap = null;

export function loadDotEnv(force = false) {
  if (cachedEnvMap && !force) return cachedEnvMap;
  const envMap = {};
  for (const [k, v] of Object.entries(process.env || {})) {
    if (v !== undefined) envMap[k] = String(v);
  }
  const envPath = path.join(REPO_ROOT, '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!envMap[key]) envMap[key] = val;
    }
  }
  cachedEnvMap = envMap;
  return envMap;
}

// Không chốt $ ở cuối để nạp được cả các key đánh số như GEMINI_API_KEY_1, GEMINI_API_KEY_2...
const PROVIDER_ENV_RE = {
  gemini: /^(?:VITE_)?GEMINI(?:_API)?_KEY/i,
  groq: /^(?:VITE_)?GROQ(?:_API)?_KEY/i,
  agnes: /^(?:VITE_)?AGNES(?:_API)?_KEY/i,
};

export function collectProviderKeys(provider) {
  const re = PROVIDER_ENV_RE[provider];
  if (!re) return [];
  const envMap = loadDotEnv();
  const keys = [];
  for (const [envName, rawVal] of Object.entries(envMap)) {
    if (!rawVal || !re.test(envName)) continue;
    String(rawVal)
      .split(/[\s,;|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((k) => {
        if (!keys.includes(k)) keys.push(k);
      });
  }
  return keys;
}

export function getAiKeyStats() {
  return {
    gemini: collectProviderKeys('gemini').length,
    groq: collectProviderKeys('groq').length,
    agnes: collectProviderKeys('agnes').length,
  };
}

export function getZaloBotEnvConfig() {
  const envMap = loadDotEnv();
  return {
    botToken: String(envMap.ZALO_BOT_TOKEN || '').trim(),
    webhookSecret: String(envMap.ZALO_WEBHOOK_SECRET || '').trim(),
  };
}

export function buildSystemPrompt(retrievedMatches = []) {
  const retrievedBlock = formatRetrievedContextForPrompt(retrievedMatches);

  const lines = [
    `Bạn là Trợ lý Hỗ trợ Khách hàng chính thức của nền tảng ELEC Science AI (${OFFICIAL_WEBSITE_URL}) hoạt động trên Zalo.`,
    '',
    'QUY TẮC ỨNG XỬ & ĐỊNH DẠNG ZALO CHUYÊN NGHIỆP:',
    '1. Xưng "em" (Trợ lý ELEC AI), gọi người hỏi là "Thầy/Cô" (hoặc "em/bạn" nếu người hỏi tự nhận là học sinh) với văn phong chuẩn mực sư phạm, chuyên nghiệp, tôn trọng và dứt khoát.',
    '2. Trình bày bằng văn bản thuần (KHÔNG dùng cú pháp Markdown như **, ##, ```, [link](url) và KHÔNG lạm dụng emoji lòe loẹt). Dùng gạch đầu dòng "• " hoặc "Bước 1:", "Bước 2:" mạch lạc, có cấu trúc rõ ràng, cực dễ đọc trên điện thoại Zalo.',
    '3. Trả lời CHI TIẾT, ĐÚNG TRỌNG TÂM và ĐÚNG TÊN TAB/NÚT BẤM THỰC TẾ trên web (tối đa khoảng 220-260 từ, đủ từng bước thao tác + lưu ý quan trọng).',
    '4. NGUYÊN TẮC CHỐNG ẢO GIÁC (CỰC KỲ QUAN TRỌNG):',
    '   - BẮT BUỘC bám sát 100% đường dẫn giao diện, tên tab, tên nút bấm, hạn mức, giá tiền và thông tin trong phần [TÀI LIỆU CHÍNH THỨC TRUY XUẤT] bên dưới.',
    '   - TUYỆT ĐỐI KHÔNG tự đoán tên mục hay tự bịa nút bấm không có trong tài liệu (ví dụ: tắt/bật duyệt học sinh vào lớp nằm ở tab "Học sinh" -> mục con "Chờ duyệt vào lớp" -> bỏ tích "Học sinh phải được duyệt mới vào lớp", KHÔNG nằm trong tab "Cài đặt").',
    '   - Nếu câu hỏi vượt ngoài dữ liệu hiện có hoặc cần kiểm tra tài khoản/lỗi cụ thể, nói thẳng phần nào cần Admin kiểm tra và mời Thầy/Cô nhắn Email đăng nhập hoặc Mã định danh ELECAI-XXXXXX kèm ảnh màn hình để Admin hỗ trợ ngay.',
    '5. Khi phù hợp, nhắc kèm 1 lệnh nhanh tương ứng (như !duyet, !lop, !tronde, !taode, !omr, !proctor, !gia, !credit, !stk, !menu) hoặc link YouTube hướng dẫn chính thức.',
    '',
    'TÓM TẮT DỮ LIỆU NỀN TẢNG ELEC AI (LUÔN ĐÚNG):',
    `• Website: ${OFFICIAL_WEBSITE_URL} | YouTube: ${OFFICIAL_YOUTUBE_CHANNEL_URL} | Nhóm Zalo GV: ${TARGET_ZALO_GROUP_URL}`,
    `• Video Trộn đề Word 3 phần & Xuất ZIP A4: ${OFFICIAL_VIDEOS.tronDeWord.url}`,
    `• Video AI Tạo đề 3 phần THPT 2025 & Giao phụ đạo dưới 5.0: ${OFFICIAL_VIDEOS.aiTaoDe.url}`,
    '• Bảng điều khiển Giáo viên gồm các mục chính: Tổng quan | Quản lý Lớp học | Biên soạn & Kho đề | Khảo thí & Chấm thi | Số liệu & Phổ điểm | Công cụ dạy học | Hồ sơ giáo viên.',
    '• Trong cửa sổ Chi tiết Lớp học (GV chủ nhiệm) gồm 6 tab: Tổng quan | Học sinh (gồm 3 mục con: Danh sách lớp, Chờ duyệt vào lớp, Đơn xin thi lại) | Đề thi | Bảng điểm & AI (Bảng điểm ma trận & Phân tích AI chuyên sâu) | GV bộ môn | Cài đặt (đổi tên lớp, mã lớp/QR, xóa lớp).',
    '• Hạn mức Giáo viên Free (0đ): 1 lớp, 40 HS/lớp, 30 đề, 10 lần nhập Word (.docx), 30 lần tạo thủ công, 5 tờ chấm OMR, 50 câu Ngân hàng.',
    '• Gói Giáo viên VIP (PRO): 999.000đ / 1 năm (tặng 800 Credit AI) — Không giới hạn lớp/sĩ số, trộn đề Word, OMR, AI Tạo đề, PDF/Ảnh OCR, LIVE Proctor Siêu chặt, Phân tích AI, GVBM.',
    '• Gói Học sinh VIP: 299.000đ / 1 năm (tặng 700 Credit AI) — 100% kho đề PRO/VIP, 99 tim/ngày, Gia sư AI chẩn đoán & AI Doc Studio.',
    `• Credit AI: 1 VNĐ = 1 Credit (quà đăng ký xác thực email 1.000 Credit; nạp từ 10.000đ; tự hoàn 100% nếu AI lỗi).`,
    `• Thanh toán: ${BANK_INFO.bankName} | STK: ${BANK_INFO.accountNo} | Chủ TK: ${BANK_INFO.accountName} | Nội dung: ELECAI PRO <Mã TK> (GV) hoặc ELECAI VIP <Mã TK> (HS).`,
  ];

  if (retrievedBlock) {
    lines.push(
      '',
      '================ [TÀI LIỆU CHÍNH THỨC TRUY XUẤT CHO CÂU HỎI NÀY] ================',
      retrievedBlock,
      '=================================================================================',
    );
  }

  return lines.join('\n');
}

async function callGemini(apiKey, model, systemPrompt, history, userPrompt, timeoutMs = 4500) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = [];
  for (const turn of history || []) {
    if (!turn?.text) continue;
    contents.push({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(turn.text) }],
    });
  }
  contents.push({ role: 'user', parts: [{ text: userPrompt }] });

  const generationConfig = {
    temperature: 0.25,
    maxOutputTokens: 900,
  };
  if (/2\.5/.test(model)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`Gemini HTTP ${res.status}: ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = JSON.parse(text);
  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();
  if (!reply) throw new Error('Gemini returned empty response');
  return reply;
}

async function callOpenAICompat(endpoint, apiKey, model, systemPrompt, history, userPrompt, timeoutMs = 4500) {
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const turn of history || []) {
    if (!turn?.text) continue;
    messages.push({
      role: turn.role === 'assistant' ? 'assistant' : 'user',
      content: String(turn.text),
    });
  }
  messages.push({ role: 'user', content: userPrompt });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      max_tokens: 900,
      messages,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = JSON.parse(text);
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('OpenAI-compatible endpoint returned empty response');
  return reply;
}

export async function askElecSupportAI(
  question,
  { senderName = 'Thầy/Cô', history = [], retrievedMatches = null, totalBudgetMs = 7500 } = {},
) {
  const startedAt = Date.now();
  // Nếu câu hỏi nối tiếp ngắn, gộp thêm ngữ cảnh câu hỏi trước đó để RAG truy xuất trúng chủ đề
  const lastUserTurn = [...(history || [])].reverse().find((t) => t.role === 'user');
  const ragQuery =
    String(question || '').trim().length < 28 && lastUserTurn?.text
      ? `${lastUserTurn.text} ${question}`
      : question;

  const matches = Array.isArray(retrievedMatches)
    ? retrievedMatches
    : searchKnowledgeBase(ragQuery, { limit: 3, minScore: 2 });

  const systemPrompt = buildSystemPrompt(matches);
  const userPrompt = `Thành viên "${senderName}" hỏi trên Zalo: ${question}`;
  const matchedDocIds = matches.map((m) => m.doc.id);

  // Ưu tiên model tốc độ cao để phản hồi Zalo trong 1-3 giây, tránh timeout Serverless
  const plans = [
    {
      provider: 'gemini',
      models: ['gemini-flash-lite-latest', 'gemini-2.5-flash'],
      perCallMs: 4200,
      maxKeysPerModel: 2,
      call: callGemini,
    },
    {
      provider: 'groq',
      models: ['llama-3.3-70b-versatile', 'openai/gpt-oss-20b'],
      perCallMs: 3800,
      maxKeysPerModel: 2,
      call: (key, model, sys, hist, usr, tMs) =>
        callOpenAICompat('https://api.groq.com/openai/v1/chat/completions', key, model, sys, hist, usr, tMs),
    },
    {
      provider: 'agnes',
      models: ['agnes-3.0-flash'],
      perCallMs: 3200,
      maxKeysPerModel: 1,
      call: (key, model, sys, hist, usr, tMs) =>
        callOpenAICompat('https://apihub.agnes-ai.com/v1/chat/completions', key, model, sys, hist, usr, tMs),
    },
  ];

  let lastError = null;

  outer: for (const plan of plans) {
    const keys = collectProviderKeys(plan.provider).slice(0, plan.maxKeysPerModel || 2);
    if (!keys.length) continue;

    for (const model of plan.models) {
      for (const key of keys) {
        const remaining = totalBudgetMs - (Date.now() - startedAt);
        if (remaining < 1200) break outer;
        const callTimeout = Math.min(plan.perCallMs || 4000, remaining);
        try {
          const rawReply = await plan.call(key, model, systemPrompt, history, userPrompt, callTimeout);
          return {
            ok: true,
            provider: plan.provider,
            model,
            reply: sanitizeZaloReply(rawReply),
            matchedDocs: matchedDocIds,
          };
        } catch (err) {
          lastError = err;
          if (err?.status === 429 || err?.status === 401 || err?.status === 403) {
            continue;
          }
          break;
        }
      }
    }
  }

  // Fallback thông minh: nếu tất cả AI provider đang bận/chưa có key nhưng RAG đã tìm trúng tài liệu chuẩn -> trả thẳng hướng dẫn chuẩn!
  if (matches.length > 0 && matches[0].score >= 5) {
    const bestDoc = matches[0].doc;
    return {
      ok: true,
      provider: 'kb-fallback',
      model: bestDoc.id,
      reply: sanitizeZaloReply(
        [
          `Dạ em chào ${senderName}, em gửi Thầy/Cô hướng dẫn chi tiết từ kho tri thức chính thức ELEC AI ạ:`,
          '',
          formatKnowledgeDocForZalo(bestDoc),
          '',
          'Nếu Thầy/Cô cần hỏi sâu thêm hoặc kiểm tra tài khoản, cứ nhắn thêm chi tiết (hoặc gửi Email / Mã ELECAI-XXXXXX) để Admin hỗ trợ ngay nhé!',
        ].join('\n'),
      ),
      matchedDocs: matchedDocIds,
    };
  }

  return {
    ok: false,
    error: lastError?.message || 'Chưa cấu hình khóa API AI hợp lệ trong .env',
    matchedDocs: matchedDocIds,
    reply: [
      'Dạ hiện Trợ lý AI đang bận nhẹ, Thầy/Cô có thể gõ !menu để xem nhanh danh sách lệnh hướng dẫn (!duyet, !lop, !tronde, !taode, !omr, !proctor, !gia, !credit, !stk) hoặc gõ !tim <từ khóa> để tra cứu ngay, hay nhắn rõ vấn đề kèm Email/Mã ELECAI-XXXXXX để Admin hỗ trợ trực tiếp ạ!',
    ].join('\n'),
  };
}

function findFaqMatch(faqRules, normText) {
  const enabledRules = (faqRules || []).filter((r) => r && r.enabled !== false);
  let bestMatch = null;
  let bestScore = -1;

  for (const rule of enabledRules) {
    const keywords = Array.isArray(rule.keywords) ? rule.keywords : [];
    for (const rawKw of keywords) {
      const kwNorm = normalizeText(rawKw);
      if (!kwNorm) continue;
      if (normText.includes(kwNorm)) {
        const score = kwNorm.length + (rule.notifyAdmin ? 120 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = { rule, matchedKeyword: rawKw, score };
        }
      }
    }
  }
  return bestMatch;
}

export function stripBotMentionPrefix(text = '', botDisplayName = '', botAliases = []) {
  let s = String(text || '').trim();
  if (!s) return '';

  const candidates = [
    botDisplayName,
    'Bot Elec AI',
    'Trợ lý ELEC AI',
    'Tro ly ELEC AI',
    'ELEC AI Bot',
    'ELEC AI',
    'Trợ lý',
    'Bot',
    ...(Array.isArray(botAliases) ? botAliases : []),
  ]
    .map((c) => String(c || '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (s.startsWith('@')) {
    const afterAt = s.slice(1).trimStart();
    let matched = false;
    for (const candidate of candidates) {
      const candWords = candidate.split(/\s+/).filter(Boolean);
      const tokenParts = afterAt.split(/\s+/);
      if (tokenParts.length >= candWords.length) {
        const leading = tokenParts
          .slice(0, candWords.length)
          .join(' ')
          .replace(/[:,.;!?]+$/, '');
        if (normalizeText(leading) === normalizeText(candidate)) {
          s = tokenParts
            .slice(candWords.length)
            .join(' ')
            .replace(/^[:,.\-\s]+/, '')
            .trim();
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      const cmdAfterMention = /^@[^!/\n]{1,45}\s+([!/].+)$/.exec(s);
      if (cmdAfterMention) {
        s = cmdAfterMention[1].trim();
      }
    }
  }

  return s;
}

function buildSearchCommandReply(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    return 'Thầy/Cô nhập từ khóa sau lệnh nhé, ví dụ: !tim duyệt thành viên, !tim trộn đề, !tim chấm OMR, !tim credit';
  }
  const hits = searchKnowledgeBase(cleanQuery, { limit: 3, minScore: 2 });
  if (!hits.length) {
    return `Em chưa tìm thấy tài liệu khớp trực tiếp với "${cleanQuery}". Thầy/Cô thử gõ /ai ${cleanQuery} để Trợ lý AI phân tích chi tiết hoặc gõ !menu để xem danh mục hỗ trợ ạ!`;
  }
  const primary = formatKnowledgeDocForZalo(hits[0].doc);
  if (hits.length === 1) return primary;

  const related = hits
    .slice(1)
    .map((h) => `• ${h.doc.title}${h.doc.command ? ` (gõ ${h.doc.command})` : ''}`)
    .join('\n');
  return `${primary}\n\nCHỦ ĐỀ LIÊN QUAN:\n${related}`;
}

/**
 * Quyết định phản hồi cho tin nhắn đính kèm ảnh/tệp không có văn bản (ví dụ ảnh biên lai CK hoặc ảnh chụp lỗi).
 */
export function decideAttachmentReply({ senderName = 'Thầy/Cô', attachmentType = 'photo', isGroup = false } = {}) {
  if (attachmentType === 'sticker') {
    return { shouldReply: false, reason: 'sticker-ignored', mode: 'none', reply: '', notifyAdmin: false };
  }
  const label = attachmentType === 'photo' ? 'hình ảnh' : 'tệp đính kèm';
  return {
    shouldReply: true,
    reason: `attachment:${attachmentType}`,
    mode: 'attachment',
    reply: [
      `Dạ em đã nhận được ${label} của ${senderName} ạ!`,
      '• Nếu đây là ảnh biên lai chuyển khoản nâng cấp VIP / nạp Credit: Thầy/Cô vui lòng nhắn kèm Email đăng nhập hoặc Mã định danh (ELECAI-XXXXXX) để Admin duyệt ngay trong vài phút ạ.',
      '• Nếu đây là ảnh chụp lỗi hoặc cần hướng dẫn thao tác trên ELEC AI: Thầy/Cô nhắn thêm 1 dòng mô tả vấn đề (hoặc gõ !menu / !loi) để em hỗ trợ chính xác nhất nhé!',
    ].join('\n'),
    notifyAdmin: true,
    escalationType: isGroup ? 'group-attachment' : 'attachment',
  };
}

const FAQ_RULE_TO_KB_ID = {
  'duyet-thanh-vien': 'classroom-approval',
  'tron-de-word': 'exam-word-shuffle',
  'ai-tao-de': 'exam-ai-autoexam',
  'cham-omr': 'omr-paper-grading',
  'giam-sat-proctor': 'live-proctor-anticheat',
  'bang-gia-vip': 'pricing-vip-free',
  'thanh-toan-ck': 'payment-vietqr-key',
  'credit-ai': 'credit-economics',
};

const SKIP_GUIDE_IMAGE_REASONS = new Set([
  'empty',
  'mention',
  'dm-welcome',
  'alias',
  'casual-chat-ignored',
  'sticker-ignored',
  'command:!menu',
  'command:/menu',
  'command:!hotro',
  'command:/hotro',
  'command:!help',
  'command:/help',
  'command:!video',
  'command:/video',
  'command:!reset',
  'command:/reset',
  'command:!xoanho',
  'command:/xoanho',
]);

export function resolveGuideImagesForDecision(decision, rawQuery = '', baseUrl = DEFAULT_CLOUD_BASE_URL) {
  if (!decision || !decision.shouldReply) return [];
  if (Array.isArray(decision.guideImages) && decision.guideImages.length > 0) return decision.guideImages;
  if (decision.guideImage?.url) return [decision.guideImage];
  if (decision.mode === 'attachment' || decision.mode === 'mention' || decision.mode === 'none') return [];
  if (SKIP_GUIDE_IMAGE_REASONS.has(decision.reason)) return [];
  if (decision.matchedRuleId === 'cho-duyet-vip') return [];

  // 1. Ưu tiên tài liệu RAG khớp đầu tiên
  if (Array.isArray(decision.matchedDocs) && decision.matchedDocs.length > 0) {
    const imgs = getGuideImagesForDoc(decision.matchedDocs[0], baseUrl);
    if (imgs.length) return imgs;
  }

  // 2. Ánh xạ từ rule FAQ / command
  if (decision.matchedRuleId) {
    const mappedId = FAQ_RULE_TO_KB_ID[decision.matchedRuleId] || decision.matchedRuleId;
    const imgs = getGuideImagesForDoc(mappedId, baseUrl);
    if (imgs.length) return imgs;
  }

  // 3. Fallback: truy xuất nhanh từ câu hỏi gốc nếu độ khớp cao (>= 6)
  if (rawQuery) {
    const hits = searchKnowledgeBase(rawQuery, { limit: 1, minScore: 6 });
    if (hits.length > 0) {
      return getGuideImagesForDoc(hits[0].doc.id, baseUrl);
    }
  }

  return [];
}

export function resolveGuideImageForDecision(decision, rawQuery = '', baseUrl = DEFAULT_CLOUD_BASE_URL) {
  return resolveGuideImagesForDecision(decision, rawQuery, baseUrl)[0] || null;
}

/**
 * Quyết định Bot có trả lời tin nhắn này không và trả lời nội dung gì.
 */
export async function decideBotReply({
  text,
  senderName = 'Thầy/Cô',
  isMentioned = false,
  botDisplayName = '',
  sessionKey = '',
  history = null,
  hasAttachment = false,
  attachmentType = '',
  isGroup = false,
  publicBaseUrl = '',
  config,
  aiClient = null,
}) {
  const rawInput = String(text || '').trim();
  const hadAtPrefix = rawInput.startsWith('@');
  const raw = stripBotMentionPrefix(rawInput, botDisplayName, config?.botAliases);
  const norm = normalizeText(raw);
  const effectiveMention = Boolean(isMentioned || (hadAtPrefix && raw.length !== rawInput.length));
  const imageBaseUrl = String(publicBaseUrl || loadDotEnv().ZALO_BOT_PUBLIC_BASE_URL || DEFAULT_CLOUD_BASE_URL).trim();

  if (!rawInput) {
    if (hasAttachment && (effectiveMention || !isGroup)) {
      return decideAttachmentReply({ senderName, attachmentType: attachmentType || 'photo', isGroup });
    }
    return { shouldReply: false, reason: 'empty', mode: 'none', reply: '', notifyAdmin: false, guideImage: null };
  }

  if (!raw && effectiveMention) {
    return {
      shouldReply: true,
      reason: 'mention',
      mode: 'mention',
      reply: [
        'ELEC AI · TRỢ LÝ HỖ TRỢ 24/7',
        '────────────────────────',
        `Kính chào ${senderName}, em là Trợ lý Kỹ thuật chính thức của ELEC AI.`,
        'Thầy/Cô vui lòng nhắn kèm nội dung cần hỗ trợ (VD: cách tắt duyệt thành viên, tạo lớp, liên kết GVBM, trộn đề Word, chấm OMR...) để em trả lời chi tiết và gửi riêng bộ ảnh chụp màn hình web có khoanh đỏ từng bước.',
        '',
        'Gõ !menu để xem toàn bộ danh mục hỗ trợ nhanh.',
      ].join('\n'),
      notifyAdmin: false,
      guideImage: null,
    };
  }

  // Lời chào mở đầu trong tin nhắn riêng 1-1 (DM) -> gửi Thẻ Chào Mừng chuyên nghiệp
  if (
    !isGroup &&
    /^(\/start|!start|hi|hello|hey|alo|chao|xin chao|chao bot|chao em|chao tro ly)[!.,?\s]*$/i.test(norm)
  ) {
    return {
      shouldReply: true,
      reason: 'dm-welcome',
      mode: 'command',
      reply: [
        'ELEC AI · TRỢ LÝ GIÁO VIÊN 24/7',
        '────────────────────────',
        `Kính chào ${senderName}, cảm ơn Thầy/Cô đã kết nối riêng với Trợ lý chính thức của nền tảng ELEC Science AI (${OFFICIAL_WEBSITE_URL}).`,
        '',
        'Tại đây em có thể hỗ trợ ngay:',
        '• Hướng dẫn từng bước kèm ảnh chụp web có khoanh đỏ vị trí thao tác',
        '• Tra cứu nhanh bằng lệnh: !duyet | !lop | !gvbm | !tronde | !taode | !omr | !proctor | !gia',
        '• Giải đáp trực tiếp mọi thắc mắc kỹ thuật khi Thầy/Cô đặt câu hỏi tự nhiên',
        '',
        'Gõ !menu để mở toàn bộ danh mục lệnh hỗ trợ.',
      ].join('\n'),
      notifyAdmin: false,
      guideImage: null,
      guideImages: [],
    };
  }

  const modes = config?.replyModes || {};
  const faqRules = config?.faqRules || DEFAULT_FAQ_RULES;
  const aliases = (config?.botAliases || ['bot', 'trợ lý', 'tro ly', 'elec ai', 'elec'])
    .map(normalizeText)
    .filter(Boolean);
  const activeHistory = Array.isArray(history) ? history : sessionKey ? getConversationHistory(sessionKey) : [];
  const runAi = aiClient || askElecSupportAI;
  const autoSendGuideImage = config?.autoSendGuideImage !== false;

  const finalize = (result, rememberUserText = raw) => {
    if (result.shouldReply && result.reply) {
      result.reply = sanitizeZaloReply(result.reply);
      if (autoSendGuideImage) {
        const imgs = resolveGuideImagesForDecision(result, rememberUserText, imageBaseUrl);
        result.guideImages = imgs;
        result.guideImage = imgs[0] || null;
      } else {
        result.guideImages = [];
        result.guideImage = null;
      }
      if (sessionKey) {
        appendConversationTurn(sessionKey, rememberUserText, result.reply);
      }
    }
    return result;
  };

  // 1. Lệnh nhanh bắt đầu bằng ! hoặc /
  if (modes.commands !== false && /^[!/]/.test(raw)) {
    const firstSpace = raw.search(/\s/);
    const cmd = (firstSpace === -1 ? raw : raw.slice(0, firstSpace)).toLowerCase();
    const rest = firstSpace === -1 ? '' : raw.slice(firstSpace + 1).trim();

    if (cmd === '!menu' || cmd === '/menu' || cmd === '!hotro' || cmd === '/hotro' || cmd === '!help' || cmd === '/help') {
      return finalize({ shouldReply: true, reason: `command:${cmd}`, mode: 'command', reply: MENU_TEXT, notifyAdmin: false });
    }
    if (cmd === '!video' || cmd === '/video') {
      return finalize({ shouldReply: true, reason: `command:${cmd}`, mode: 'command', reply: VIDEOS_TEXT, notifyAdmin: false });
    }
    if (cmd === '!reset' || cmd === '/reset' || cmd === '!xoanho' || cmd === '/xoanho') {
      if (sessionKey) clearConversationHistory(sessionKey);
      return {
        shouldReply: true,
        reason: `command:${cmd}`,
        mode: 'command',
        reply: 'Dạ em đã làm mới ngữ cảnh hội thoại rồi ạ. Thầy/Cô có thể đặt câu hỏi mới bất cứ lúc nào nhé!',
        notifyAdmin: false,
      };
    }
    if (cmd === '!tim' || cmd === '/tim' || cmd === '!search' || cmd === '/search') {
      const hits = searchKnowledgeBase(rest, { limit: 3, minScore: 2 });
      return finalize({
        shouldReply: true,
        reason: `command:${cmd}`,
        mode: 'command',
        reply: buildSearchCommandReply(rest),
        notifyAdmin: false,
        matchedDocs: hits.map((h) => h.doc.id),
      });
    }
    if (cmd === '!anh' || cmd === '/anh' || cmd === '!hinh' || cmd === '/hinh') {
      if (!rest) {
        return {
          shouldReply: true,
          reason: `command:${cmd}:empty`,
          mode: 'command',
          reply:
            'Thầy/Cô nhập chủ đề cần xem ảnh hướng dẫn sau lệnh nhé, ví dụ: !anh duyệt lớp, !anh gvbm, !anh trộn đề, !anh omr, !anh proctor, !anh bảng giá',
          notifyAdmin: false,
          guideImage: null,
        };
      }
      const hits = searchKnowledgeBase(rest, { limit: 1, minScore: 2 });
      if (!hits.length) {
        return {
          shouldReply: true,
          reason: `command:${cmd}:not-found`,
          mode: 'command',
          reply: `Em chưa tìm thấy ảnh hướng dẫn khớp với "${rest}". Thầy/Cô gõ !menu để xem danh mục chủ đề hỗ trợ nhé!`,
          notifyAdmin: false,
          guideImage: null,
        };
      }
      const doc = hits[0].doc;
      const imgs = getGuideImagesForDoc(doc.id, imageBaseUrl);
      return finalize(
        {
          shouldReply: true,
          reason: `command:${cmd}`,
          mode: 'command',
          reply: `Dạ em gửi Thầy/Cô bộ ${imgs.length} ảnh chụp màn hình web ELEC AI (đã khoanh tròn đỏ từng bước) về "${doc.title}" ạ!\n${doc.summary}`,
          notifyAdmin: false,
          matchedDocs: [doc.id],
          guideImages: imgs,
          guideImage: imgs[0] || null,
        },
        rest,
      );
    }

    // Lệnh ánh xạ trực tiếp sang tài liệu KB chuẩn (ưu tiên custom FAQ rule nếu Admin đã tùy chỉnh cùng id)
    const kbId = COMMAND_TO_KB_ID[cmd];
    if (kbId) {
      const legacyFaqIdMap = {
        'exam-word-shuffle': 'tron-de-word',
        'exam-ai-autoexam': 'ai-tao-de',
        'omr-paper-grading': 'cham-omr',
        'pricing-vip-free': 'bang-gia-vip',
        'payment-vietqr-key': 'thanh-toan-ck',
        'classroom-approval': 'duyet-thanh-vien',
        'live-proctor-anticheat': 'giam-sat-proctor',
        'credit-economics': 'credit-ai',
      };
      const customRule = faqRules.find((r) => r.enabled !== false && r.id === legacyFaqIdMap[kbId]);
      const doc = getKnowledgeDocById(kbId);
      const replyText = customRule?.reply || formatKnowledgeDocForZalo(doc);
      if (replyText) {
        return finalize({
          shouldReply: true,
          reason: `command:${cmd}`,
          mode: 'command',
          reply: replyText,
          notifyAdmin: Boolean(customRule?.notifyAdmin),
          matchedRuleId: customRule?.id || kbId,
          matchedDocs: [kbId],
        });
      }
    }

    if (cmd === '/ai' || cmd === '!ai') {
      if (!rest) {
        return {
          shouldReply: true,
          reason: `command:${cmd}:empty`,
          mode: 'command',
          reply: 'Thầy/Cô vui lòng nhập câu hỏi sau lệnh, ví dụ: /ai cách tắt duyệt thành viên vào lớp trên ELEC AI',
          notifyAdmin: false,
        };
      }
      const faqHit = findFaqMatch(faqRules, normalizeText(rest));
      if (faqHit && faqHit.rule.notifyAdmin) {
        return finalize(
          {
            shouldReply: true,
            reason: `command:${cmd}->faq:${faqHit.rule.id}`,
            mode: 'faq',
            reply: faqHit.rule.reply,
            notifyAdmin: true,
            matchedRuleId: faqHit.rule.id,
          },
          rest,
        );
      }
      const esc = detectAdminEscalation(rest);
      const aiRes = await runAi(rest, { senderName, history: activeHistory });
      return finalize(
        {
          shouldReply: true,
          reason: `command:${cmd}`,
          mode: 'ai',
          reply: aiRes.reply,
          notifyAdmin: esc.notifyAdmin,
          escalationType: esc.escalationType,
          provider: aiRes.provider,
          model: aiRes.model,
          matchedDocs: aiRes.matchedDocs || [],
        },
        rest,
      );
    }
  }

  // 2. Bắt từ khóa FAQ thông minh (nhưng không nuốt câu hỏi phức tạp/sửa lỗi chuyên sâu — trừ cảnh báo Admin VIP)
  if (modes.keywordSmart !== false) {
    const faqHit = findFaqMatch(faqRules, norm);
    if (faqHit) {
      const mustReturnFaq =
        Boolean(faqHit.rule.notifyAdmin) ||
        Boolean(faqHit.rule.alwaysUseFaq) ||
        !isNuancedOrTroubleshootingQuestion(raw);

      if (mustReturnFaq) {
        return finalize({
          shouldReply: true,
          reason: `faq:${faqHit.rule.id} (${faqHit.matchedKeyword})`,
          mode: 'faq',
          reply: faqHit.rule.reply,
          notifyAdmin: Boolean(faqHit.rule.notifyAdmin),
          matchedRuleId: faqHit.rule.id,
        });
      }
      // Nếu là câu hỏi sâu/tình huống cụ thể có dính từ khóa FAQ -> giao cho RAG AI trả lời chi tiết đúng tình huống!
      const esc = detectAdminEscalation(raw);
      const aiRes = await runAi(raw, { senderName, history: activeHistory });
      return finalize({
        shouldReply: true,
        reason: `ai-nuanced:${faqHit.rule.id}`,
        mode: 'ai',
        reply: aiRes.reply,
        notifyAdmin: esc.notifyAdmin || Boolean(faqHit.rule.notifyAdmin),
        escalationType: esc.escalationType,
        provider: aiRes.provider,
        model: aiRes.model,
        matchedDocs: aiRes.matchedDocs || [],
      });
    }
  }

  // 3. Được @tag hoặc gọi tên Bot/Trợ lý/Admin
  const calledByAlias =
    effectiveMention ||
    aliases.some((alias) => norm.includes(alias)) ||
    /\b(admin oi|ad oi|tro ly oi|bot oi)\b/.test(norm);

  if (modes.mentionOrCall !== false && calledByAlias) {
    const cleanForAi = raw.replace(/^@\S+\s*/, '').trim();
    if (cleanForAi.length >= 4) {
      const esc = detectAdminEscalation(cleanForAi);
      const aiRes = await runAi(cleanForAi, { senderName, history: activeHistory });
      return finalize(
        {
          shouldReply: true,
          reason: effectiveMention ? 'mention+ai' : 'alias+ai',
          mode: 'ai',
          reply: aiRes.reply,
          notifyAdmin: esc.notifyAdmin,
          escalationType: esc.escalationType,
          provider: aiRes.provider,
          model: aiRes.model,
          matchedDocs: aiRes.matchedDocs || [],
        },
        cleanForAi,
      );
    }
    return {
      shouldReply: true,
      reason: effectiveMention ? 'mention' : 'alias',
      mode: 'mention',
      reply:
        'Dạ em (Trợ lý ELEC AI) có mặt ạ! Thầy/Cô cần hỗ trợ nội dung nào cứ nhắn câu hỏi hoặc gõ !menu để xem nhanh danh mục hướng dẫn nhé.',
      notifyAdmin: false,
    };
  }

  // 4. Câu hỏi mở liên quan đến ELEC AI (hoặc câu hỏi nối tiếp trong cùng phiên chat còn nhớ ngữ cảnh)
  const hasRecentContext = activeHistory.length > 0 && raw.length >= 6 && (raw.includes('?') || /\b(con|vay|the|nhung|sao|o dau|nhu nao|them|nua)\b/.test(norm));
  if (modes.aiFallbackOnQuestion !== false && (looksLikeQuestionForSupport(raw) || hasRecentContext)) {
    const esc = detectAdminEscalation(raw);
    const aiRes = await runAi(raw, { senderName, history: activeHistory });
    return finalize({
      shouldReply: true,
      reason: hasRecentContext && !looksLikeQuestionForSupport(raw) ? 'ai-followup' : 'ai-question',
      mode: 'ai',
      reply: aiRes.reply,
      notifyAdmin: esc.notifyAdmin,
      escalationType: esc.escalationType,
      provider: aiRes.provider,
      model: aiRes.model,
      matchedDocs: aiRes.matchedDocs || [],
    });
  }

  // 5. Tin nhắn trò chuyện bình thường -> Không spam
  return {
    shouldReply: false,
    reason: 'casual-chat-ignored',
    mode: 'none',
    reply: '',
    notifyAdmin: false,
  };
}

/* ============================================================
   ZALO BOT PLATFORM API (https://bot-api.zaloplatforms.com)
   Dùng chung cho Local Polling Server & Vercel Webhook Serverless
   ============================================================ */
export const ZALO_BOT_API_BASE = 'https://bot-api.zaloplatforms.com';

export async function callZaloBotApi(token, method, body = undefined, timeoutMs = 15000) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) throw new Error('Chưa cung cấp Zalo Bot Token.');
  if (/[\s/?#]/.test(cleanToken)) {
    throw new Error('Zalo Bot Token chứa ký tự không hợp lệ.');
  }

  const url = `${ZALO_BOT_API_BASE}/bot${cleanToken}/${method}`;
  const isGetMe = method === 'getMe' && body === undefined;
  const res = await fetch(url, {
    method: isGetMe ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: isGetMe ? undefined : JSON.stringify(body || {}),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const rawText = await res.text();
  let data = null;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`Zalo Bot API (${method}) trả về phản hồi không phải JSON: ${rawText.slice(0, 180)}`);
  }

  if (!res.ok || data?.ok === false) {
    const code = data?.error_code ?? res.status;
    const desc = data?.description || data?.message || rawText.slice(0, 180) || 'Lỗi không xác định';
    const err = new Error(`Zalo Bot API [${code}]: ${desc}`);
    err.code = code;
    throw err;
  }

  return data;
}

/**
 * Gửi trạng thái "đang nhập..." (typing) để người dùng biết Bot đang xử lý AI.
 * Chạy best-effort (không làm gián đoạn luồng trả lời nếu endpoint chưa bật).
 */
export async function sendZaloTypingAction(token, chatId) {
  const targetId = String(chatId || '').trim();
  if (!token || !targetId) return false;
  try {
    await callZaloBotApi(token, 'sendChatAction', { chat_id: targetId, action: 'typing' }, 4000);
    return true;
  } catch {
    return false;
  }
}

export function splitZaloText(text, maxLen = 1900) {
  const str = String(text || '').trim();
  if (!str) return [];
  if (str.length <= maxLen) return [str];

  const chunks = [];
  let remaining = str;
  while (remaining.length > maxLen) {
    let splitAt = remaining.lastIndexOf('\n', maxLen);
    if (splitAt < Math.floor(maxLen * 0.5)) {
      splitAt = remaining.lastIndexOf(' ', maxLen);
    }
    if (splitAt < Math.floor(maxLen * 0.4)) {
      splitAt = maxLen;
    }
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

export async function sendZaloBotMessage(token, chatId, text) {
  const targetId = String(chatId || '').trim();
  if (!targetId) throw new Error('Thiếu chat_id nhận tin.');
  const parts = splitZaloText(sanitizeZaloReply(text), 1900);
  const results = [];
  for (const part of parts) {
    const res = await callZaloBotApi(token, 'sendMessage', {
      chat_id: targetId,
      text: part,
    });
    results.push(res);
  }
  return results;
}

/**
 * Gửi ảnh hướng dẫn trực quan qua Zalo Bot Platform (`sendPhoto`).
 * API chuẩn: POST /bot<TOKEN>/sendPhoto với { chat_id, photo, caption }.
 */
export async function sendZaloBotPhoto(token, chatId, photoUrl, caption = '') {
  const targetId = String(chatId || '').trim();
  const cleanPhoto = String(photoUrl || '').trim();
  if (!targetId) throw new Error('Thiếu chat_id nhận ảnh.');
  if (!/^https:\/\/.+/i.test(cleanPhoto)) throw new Error('URL ảnh hướng dẫn phải dùng HTTPS.');
  const payload = {
    chat_id: targetId,
    photo: cleanPhoto,
  };
  const cleanCaption = sanitizeZaloReply(caption).slice(0, 1900);
  if (cleanCaption) payload.caption = cleanCaption;
  return callZaloBotApi(token, 'sendPhoto', payload, 15000);
}

/**
 * Gửi bộ ảnh hướng dẫn (ảnh chụp web thật đã khoanh tròn đỏ từng bước) ưu tiên GỬI RIÊNG
 * vào tin nhắn cá nhân (DM) của người hỏi (`senderId`). Nếu Zalo chặn DM (người hỏi chưa từng
 * nhắn 1-1 với Bot), tự động fallback gửi vào `chatId` để người hỏi vẫn nhận đủ ảnh.
 */
export async function deliverGuidePhotos({
  token,
  chatId,
  senderId = '',
  senderName = 'Thầy/Cô',
  isGroup = false,
  guideImages = [],
  photoSender = sendZaloBotPhoto,
} = {}) {
  const list = Array.isArray(guideImages) ? guideImages.filter((x) => x?.url) : [];
  if (!list.length || !token) {
    return { deliveredTo: 'none', sentCount: 0, dmError: null };
  }

  const cleanSenderId = String(senderId || '').trim();
  const cleanChatId = String(chatId || '').trim();
  const canTryDm = Boolean(isGroup && cleanSenderId && cleanSenderId !== cleanChatId);

  if (canTryDm) {
    let dmSent = 0;
    let dmError = null;
    for (let i = 0; i < list.length; i++) {
      const img = list[i];
      const prefix =
        i === 0
          ? `[ELEC AI · HƯỚNG DẪN TRỰC QUAN]\nKính chào ${senderName}, em gửi riêng bộ ảnh chụp trực tiếp trên web ELEC AI (đã khoanh đỏ từng vị trí thao tác):\n`
          : '';
      try {
        await photoSender(token, cleanSenderId, img.url, `${prefix}${img.caption || ''}`.trim());
        dmSent += 1;
      } catch (err) {
        dmError = err?.message || String(err);
        break;
      }
    }
    if (dmSent > 0) {
      return { deliveredTo: 'dm', sentCount: dmSent, targetId: cleanSenderId, dmError };
    }
    // Fallback sang nhóm nếu Zalo chưa cho phép Bot nhắn riêng tới tài khoản này
    let grpSent = 0;
    let grpError = null;
    for (const img of list) {
      try {
        await photoSender(token, cleanChatId, img.url, img.caption || '');
        grpSent += 1;
      } catch (err) {
        grpError = err?.message || String(err);
      }
    }
    return {
      deliveredTo: grpSent > 0 ? 'group_fallback' : 'failed',
      sentCount: grpSent,
      targetId: cleanChatId,
      dmError,
      groupError: grpError,
    };
  }

  // Đang chat riêng 1-1 hoặc không có senderId riêng -> gửi trực tiếp vào chatId
  let directSent = 0;
  let directError = null;
  for (const img of list) {
    try {
      await photoSender(token, cleanChatId, img.url, img.caption || '');
      directSent += 1;
    } catch (err) {
      directError = err?.message || String(err);
    }
  }
  return {
    deliveredTo: directSent > 0 ? (isGroup ? 'group' : 'dm') : 'failed',
    sentCount: directSent,
    targetId: cleanChatId,
    dmError: directError,
  };
}

export function extractZaloBotUpdate(rawEnvelope) {
  if (!rawEnvelope || typeof rawEnvelope !== 'object') return null;
  const envelope =
    rawEnvelope.result && typeof rawEnvelope.result === 'object' ? rawEnvelope.result : rawEnvelope;
  const eventName = String(envelope.event_name || envelope.event || '').trim();
  const msg = envelope.message && typeof envelope.message === 'object' ? envelope.message : envelope;
  const chat = msg.chat && typeof msg.chat === 'object' ? msg.chat : envelope.chat || {};
  const from = msg.from && typeof msg.from === 'object' ? msg.from : envelope.from || {};

  const chatId = String(chat.id || '').trim();
  const rawText =
    typeof msg.text === 'string'
      ? msg.text
      : typeof msg.caption === 'string'
        ? msg.caption
        : typeof msg.content === 'string'
          ? msg.content
          : '';
  const chatType = String(chat.chat_type || chat.type || '').trim();
  const isGroup = /group/i.test(chatType);

  let attachmentType = '';
  if (msg.photo || msg.image || /image|photo/i.test(eventName)) attachmentType = 'photo';
  else if (msg.sticker || /sticker/i.test(eventName)) attachmentType = 'sticker';
  else if (msg.document || msg.file || /file|document/i.test(eventName)) attachmentType = 'file';
  else if (Array.isArray(msg.attachments) && msg.attachments.length > 0) {
    attachmentType = String(msg.attachments[0]?.type || 'file').toLowerCase();
  }
  const hasAttachment = Boolean(attachmentType);

  if (!chatId && !rawText && !hasAttachment) return null;

  return {
    eventName,
    messageId: String(
      msg.message_id || msg.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ),
    chatId,
    chatType: chatType || (isGroup ? 'group' : '1_1'),
    chatTitle: String(
      chat.title || chat.name || (isGroup ? `Nhóm ${chatId}` : from.display_name || `Chat ${chatId}`),
    ).trim(),
    isGroup,
    senderId: String(from.id || '').trim(),
    senderName: String(from.display_name || from.name || 'Thầy/Cô').trim(),
    text: String(rawText || '').trim(),
    hasAttachment,
    attachmentType,
    isBotSender: Boolean(from.is_bot),
  };
}
