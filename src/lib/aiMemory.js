/* ============================================================
   aiMemory.js — BỘ NHỚ DÀI HẠN CHO ELEC AI
   ------------------------------------------------------------
   Trước đây ai.js chỉ gửi 12 tin nhắn gần nhất → mất ngữ cảnh dài
   (bài tập ở đầu cuộc trò chuyện bị quên). Module này:
     1. Nén các tin nhắn CŨ thành một bản tóm tắt cục bộ (không tốn lượt AI).
     2. Lưu HỒ SƠ HỌC TẬP theo uid: khối lớp, chủ đề yếu, sở thích giải thích.
   Thuần JS, test được bằng vitest.
   ============================================================ */
import { extractFormulas } from './aiTools.js';

const PROFILE_PREFIX = 'cs-ai-memory:';
const MAX_WEAK_TOPICS = 8;
const MAX_MEMORIES = 15;
const MAX_RECENT_TOPICS = 4;

/* ============ HỒ SƠ HỌC TẬP ============ */
const safeParse = (raw, fallback) => {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

const hasStorage = () => {
  try { return typeof localStorage !== 'undefined' && localStorage != null; } catch { return false; }
};

export function loadProfile(uid) {
  if (!uid || !hasStorage()) {
    return {
      displayName: '',
      memories: [],
      recentTopics: [],
      grade: '',
      weakTopics: [],
      lastSeen: 0,
      notes: '',
      role: '',
      goal: '',
      examType: '',
      examDate: '',
      subjects: [],
      primarySubject: '',
      examBlock: '',
      currentLevel: '',
      currentScore10: 0,
      targetScore10: 0,
      targetScore30: 0,
      targetSchoolName: '',
      targetMajorName: '',
      aiStyle: '',
      studyBlockers: [],
      learningMethod: '',
      studyWindow: '',
      dailyMinutes: 0,
    };
  }
  const p = safeParse(localStorage.getItem(PROFILE_PREFIX + uid), null);
  return {
    displayName: p?.displayName || '',
    memories: Array.isArray(p?.memories) ? p.memories : [],
    recentTopics: Array.isArray(p?.recentTopics) ? p.recentTopics : [],
    grade: p?.grade || '',
    weakTopics: Array.isArray(p?.weakTopics) ? p.weakTopics : [],
    notes: p?.notes || '',
    lastSeen: p?.lastSeen || 0,
    role: p?.role || '',
    goal: p?.goal || '',
    examType: p?.examType || '',
    examDate: p?.examDate || '',
    subjects: Array.isArray(p?.subjects) ? p.subjects : [],
    primarySubject: p?.primarySubject || '',
    examBlock: p?.examBlock || '',
    currentLevel: p?.currentLevel || '',
    currentScore10: Number(p?.currentScore10) || 0,
    targetScore10: Number(p?.targetScore10) || 0,
    targetScore30: Number(p?.targetScore30) || 0,
    targetSchoolName: p?.targetSchoolName || '',
    targetMajorName: p?.targetMajorName || '',
    aiStyle: p?.aiStyle || '',
    studyBlockers: Array.isArray(p?.studyBlockers) ? p.studyBlockers : [],
    learningMethod: p?.learningMethod || '',
    studyWindow: p?.studyWindow || '',
    dailyMinutes: Number(p?.dailyMinutes) || 0,
  };
}

export function saveProfile(uid, patch) {
  if (!uid || !hasStorage()) return null;
  const next = { ...loadProfile(uid), ...patch, lastSeen: Date.now() };
  try {
    const key = PROFILE_PREFIX + uid;
    localStorage.setItem(key, JSON.stringify(next));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cs-ls', { detail: key }));
    }
  } catch { /* quota */ }
  return next;
}

/** Ghi nhận một chủ đề người học còn yếu (gọi khi quiz sai / AI phát hiện lỗi hổng). */
export function noteWeakTopic(uid, topic) {
  const name = String(topic || '').trim();
  if (!uid || name.length < 3) return null;
  const p = loadProfile(uid);
  const list = p.weakTopics.filter((t) => t.topic !== name);
  list.unshift({ topic: name, count: (p.weakTopics.find((t) => t.topic === name)?.count || 0) + 1, at: Date.now() });
  return saveProfile(uid, { weakTopics: list.slice(0, MAX_WEAK_TOPICS) });
}

function cleanCapturedName(raw = '') {
  let s = String(raw)
    .replace(/^(?:là|tên\s+là|bằng)\s+/i, '')
    .replace(/\s+(?:nhé|nha|nhá|nhe|ạ|ơi|đấy|nhỉ|đi|nào|ok|được\s+không|hộ\s+(?:tôi|mình|em)|giúp\s+(?:tôi|mình|em))+$/gi, '')
    .replace(/["'`.!?]+$/g, '')
    .trim();
  if (!s || s.length > 28) return '';
  if (/^(?:gì|nào|ai|sao|đâu|như\s+thế\s+nào|bao\s+nhiêu)$/i.test(s)) return '';
  if (/(?:gì\b|nào\b|chất|nguyên\s*tố|công\s*thức|phương\s*trình|bài\s*tập)/i.test(s)) return '';
  return s;
}

/**
 * extractAndRememberFromText(uid, rawText)
 * Tự động trích xuất và lưu bền vững (cross-chat):
 *   - Tên / biệt danh người dùng ("nhớ là tôi tên là vịt nhé", "gọi mình là...")
 *   - Thông tin/sở thích người dùng dặn nhớ ("nhớ rằng...", "từ giờ hãy...", "mình thích...")
 *   - Chủ đề học tập gần đây để giữ mạch giữa các cuộc trò chuyện mới
 *   - Lệnh quên/xóa ký ức ("quên tên tôi đi", "xóa bộ nhớ")
 */
export function extractAndRememberFromText(uid, rawText) {
  if (!uid || !hasStorage()) return null;
  const text = String(rawText || '')
    .replace(/Trình độ:[^.\n]*\.?/gi, ' ')
    .replace(/KHÔNG dùng LaTeX\.?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text || text.length < 3) return null;

  const p = loadProfile(uid);
  const patch = {};
  let changed = false;

  // 1. Lệnh xóa ký ức
  if (/(?:quên|xóa|xoá|đừng\s+nhớ)\s+(?:hết\s+)?(?:tên|thông\s+tin|bộ\s+nhớ|những\s+gì\s+đã\s+nhớ)/i.test(text)) {
    if (/bộ\s+nhớ|hết|tất\s+cả/i.test(text)) {
      patch.displayName = '';
      patch.memories = [];
      patch.recentTopics = [];
    } else {
      patch.displayName = '';
    }
    return saveProfile(uid, patch);
  }

  // 2. Bắt tên / biệt danh người dùng
  const namePatterns = [
    /(?:nhớ(?:\s+rằng|\s+là)?\s+)?(?:tôi|mình|em|tớ|anh|chị)\s+(?:tên\s+là|tên|là)\s+([^\n,.!?]{1,36})/i,
    /tên\s+(?:của\s+)?(?:tôi|mình|em|tớ)\s+là\s+([^\n,.!?]{1,36})/i,
    /(?:hãy\s+)?gọi\s+(?:tôi|mình|em|tớ)\s+(?:là|bằng)\s+([^\n,.!?]{1,36})/i,
    /(?:my\s+name\s+is|call\s+me)\s+([a-zA-ZÀ-ỹ0-9 _-]{1,30})/i,
  ];
  for (const re of namePatterns) {
    const m = re.exec(text);
    if (m) {
      const candidate = cleanCapturedName(m[1]);
      if (candidate && candidate !== p.displayName) {
        patch.displayName = candidate;
        changed = true;
      }
      if (candidate) break;
    }
  }

  // 3. Bắt thông tin người dùng chủ động dặn nhớ hoặc chia sẻ sở thích / mục tiêu
  const memories = [...(p.memories || [])];
  const pushMemory = (item) => {
    const clean = String(item || '')
      .replace(/\s+(?:nhé|nha|nhá|nhe|ạ)$/gi, '')
      .trim();
    if (clean.length < 5 || clean.length > 160) return;
    if (/\?$/.test(clean)) return; // Không lưu câu hỏi thành ký ức
    const normNew = clean.toLowerCase();
    const filtered = memories.filter((x) => String(x?.text || '').toLowerCase() !== normNew);
    filtered.unshift({ text: clean, at: Date.now() });
    memories.length = 0;
    memories.push(...filtered.slice(0, MAX_MEMORIES));
    patch.memories = memories;
    changed = true;
  };

  const explicitMem = /(?:hãy\s+)?nhớ(?:\s+giúp\s+(?:tôi|mình|em))?(?:\s+rằng|\s+là)?\s+([^\n.!?]{5,140})/i.exec(text);
  if (explicitMem && !/tên\s+(?:của\s+)?(?:tôi|mình|em|tớ)\s+là\s+gì/i.test(text)) {
    const fact = explicitMem[1].trim();
    if (!patch.displayName || !/(?:tên\s+là|gọi\s+là)/i.test(fact)) {
      pushMemory(fact);
    }
  }

  const prefMem = /(?:từ\s+giờ|lần\s+sau|mỗi\s+khi\s+(?:trả\s+lời|giải)|(?:tôi|mình|em)\s+(?:thích|muốn\s+bạn|đang\s+ôn|mục\s+tiêu|yếu\s+phần|bị\s+mất\s+gốc))\s+([^\n.!?]{4,120})/i.exec(text);
  if (prefMem) {
    pushMemory(prefMem[0].trim());
  }

  // 4. Lưu chủ đề vừa hỏi (nếu mang tính học tập/nội dung dài >= 18 ký tự và không phải câu hỏi về tên)
  const isMemoryQuery = /(tên\s+(?:tôi|mình|em)\s+là\s+gì|nhớ\s+gì\s+về|bạn\s+biết\s+gì\s+về\s+(?:tôi|mình))/i.test(text);
  if (!isMemoryQuery && text.length >= 18 && !patch.displayName) {
    const snippet = text.length > 90 ? `${text.slice(0, 87).trimEnd()}…` : text;
    const prevTopics = Array.isArray(p.recentTopics) ? p.recentTopics : [];
    const nextTopics = [
      { text: snippet, at: Date.now() },
      ...prevTopics.filter((t) => t?.text !== snippet),
    ].slice(0, MAX_RECENT_TOPICS);
    patch.recentTopics = nextTopics;
    changed = true;
  }

  return changed ? saveProfile(uid, patch) : p;
}

/* ============ NÉN NGỮ CẢNH HỘI THOẠI ============ */
const textOf = (m) => {
  if (!m) return '';
  if (Array.isArray(m.parts)) return m.parts.filter((p) => p && p.text).map((p) => p.text).join(' ');
  return String(m.text || m.content || '');
};

const clip = (s, n) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

/**
 * summarizeMessages(messages) → chuỗi tóm tắt ngắn (tiếng Việt).
 * Trích: câu hỏi chính, công thức/khái niệm đã bàn, kết luận cuối của AI.
 */
export function summarizeMessages(messages) {
  const list = Array.isArray(messages) ? messages : [];
  if (!list.length) return '';

  const questions = [];
  const formulas = new Set();
  const keywords = new Set();
  const KEY_RE = /(nguyên tử|bảng tuần hoàn|liên kết|oxi hóa|oxi hoá|redox|cân bằng|tốc độ|halogen|kim loại|phi kim|nitrogen|sulfur|hữu cơ|hydrocarbon|alcohol|phenol|carbonyl|carboxylic|este|lipid|cacbohidrat|amin|amino axit|peptit|protein|polymer|điện phân|pin|pH|dung dịch|nồng độ|mol|hiệu suất|đồng phân|danh pháp|nhận biết)/gi;

  for (const m of list) {
    const t = textOf(m);
    if (!t) continue;
    if (m.role === 'user') {
      const q = clip(t, 90);
      if (q && !/^\[.*\]$/.test(q)) questions.push(q);
      for (const f of extractFormulas(t)) formulas.add(f.formula);
      for (const k of t.match(KEY_RE) || []) keywords.add(k.toLowerCase());
    }
  }

  const parts = [];
  if (questions.length) {
    parts.push(`Các câu hỏi/ý chính đã trao đổi: ${questions.slice(-6).map((q) => `"${q}"`).join('; ')}.`);
  }
  const lastModel = [...list].reverse().find((m) => m.role !== 'user' && textOf(m));
  if (lastModel) parts.push(`Kết luận gần nhất của trợ lý: ${clip(textOf(lastModel), 200)}`);
  if (formulas.size) parts.push(`Chất/công thức đã nhắc: ${[...formulas].slice(0, 12).join(', ')}.`);
  if (keywords.size) parts.push(`Chủ đề liên quan: ${[...keywords].slice(0, 8).join(', ')}.`);

  return parts.join(' ');
}

/**
 * compressHistory(history, { keep = 8 })
 * → { recent, olderSummary }
 * `recent` giữ nguyên các message cuối; các message cũ được nén thành `olderSummary`
 * (nhét vào system prompt, không tốn token cho từng message).
 */
export function compressHistory(history, { keep = 8 } = {}) {
  const list = Array.isArray(history) ? history : [];
  if (list.length <= keep + 2) return { recent: list, olderSummary: '' };
  const cut = list.length - keep;
  const older = list.slice(0, cut);
  return { recent: list.slice(cut), olderSummary: summarizeMessages(older) };
}

const GOAL_LABELS = {
  thptqg: 'Ôn thi THPT Quốc gia',
  dgnl: 'Ôn thi ĐGNL / ĐGTD',
  hoc_tot: 'Củng cố kiến thức trên lớp & nâng GPA',
  hsg: 'Ôn thi Học sinh giỏi / chuyên sâu',
  giang_day: 'Giảng dạy, soạn đề & hỗ trợ lớp học',
};

const LEVEL_LABELS = {
  mat_goc: 'Cần lấy lại nền tảng cơ bản (hãy giải thích chậm, rõ từng khái niệm)',
  trung_binh: 'Trung bình – khá (mục tiêu 6.5–7.5đ, ưu tiên chắc câu nhận biết & thông hiểu)',
  kha_gioi: 'Khá – giỏi (mục tiêu 8.0–8.75đ, chú trọng vận dụng & tránh bẫy)',
  thu_khoa: 'Mục tiêu 9+ / Thủ khoa (ưu tiên bài vận dụng cao, giải nhanh & tối ưu)',
};

const AI_STYLE_LABELS = {
  step_by_step: 'Giải chi tiết từng bước từ công thức đến đáp số',
  socratic: 'Gợi mở tư duy Socratic (hướng dẫn từng gợi ý để người học tự tìm ra bước tiếp theo trước khi chốt)',
  concise: 'Ngắn gọn, súc tích, tập trung công thức cốt lõi và mẹo giải nhanh 30 giây + bấm máy Casio',
  friendly: 'Thân thiện, gần gũi, khích lệ tinh thần học tập',
  strict_coach: 'Huấn luyện viên kỷ luật thép (chỉ thẳng lỗ hổng, chốt KPI rõ ràng, không vòng vo)',
};

const BLOCKER_LABELS = {
  sai_bay_ds: 'Hay mất điểm câu Đúng/Sai Phần II và bẫy lý thuyết',
  mat_goc: 'Mất gốc kiến thức nền từ lớp dưới',
  cham_tinh_toan: 'Tính toán chậm, hay bấm nhầm đơn vị/Casio',
  chua_co_lo_trinh: 'Chưa có lộ trình rõ ràng, hay học lan man',
  hoc_truoc_quen_sau: 'Học trước quên sau, nhanh quên công thức',
  ap_luc_thoi_gian: 'Áp lực thời gian phòng thi 50 phút, không kịp làm hết đề',
};

const LEARNING_METHOD_LABELS = {
  practice_first: 'Luyện đề & giải bài tập thực chiến là chính',
  theory_first: 'Học chắc bản chất lý thuyết trước rồi mới làm bài',
  flashcard_srs: 'Ôn lặp lại ngắt quãng (Flashcard SRS) & công thức ngắn',
  mixed: 'Cân bằng 50% lý thuyết trọng tâm + 50% luyện đề bấm giờ',
};

const STUDY_WINDOW_LABELS = {
  morning: 'Sáng sớm (5h–8h)',
  afternoon: 'Buổi chiều sau giờ học (14h–18h)',
  evening: 'Buổi tối (19h–22h)',
  night: 'Cú đêm (sau 22h)',
};

const SUBJECT_LABELS = {
  vat_ly: 'Vật lí',
  hoa_hoc: 'Hóa học',
  sinh_hoc: 'Sinh học',
  toan: 'Toán học',
  ly: 'Vật lí',
  hoa: 'Hóa học',
  sinh: 'Sinh học',
};

/* ============ KHỐI NGỮ CẢNH CHO PROMPT ============ */
export function buildMemoryBlock({ profile, olderSummary } = {}) {
  const parts = [];
  if (profile?.displayName) {
    parts.push(`Tên / biệt danh của người dùng: "${profile.displayName}" (hãy xưng hô thân thiện bằng tên này và trả lời chính xác khi người dùng hỏi tên của họ).`);
  }
  if (profile?.role === 'teacher') parts.push('Vai trò người dùng: Giáo viên.');
  if (profile?.grade) parts.push(`Người học đang ở ${profile.grade}.`);
  if (profile?.goal) {
    const examTag = profile.examType ? ` (Kỳ thi: ${profile.examType})` : '';
    parts.push(`Mục tiêu chính: ${GOAL_LABELS[profile.goal] || profile.goal}${examTag}.`);
  }
  if (profile?.targetSchoolName) {
    const majorTxt = profile.targetMajorName ? ` — Ngành ${profile.targetMajorName}` : '';
    parts.push(`Trường / Ngành mục tiêu: ${profile.targetSchoolName}${majorTxt}.`);
  }
  if (profile?.currentScore10 || profile?.targetScore10) {
    const curTxt = profile.currentScore10 ? `${profile.currentScore10}/10đ` : 'chưa đo';
    const tgtTxt = profile.targetScore10 ? `${profile.targetScore10}/10đ` : 'chưa đặt';
    const total30 = profile.targetScore30 ? ` (tổng tổ hợp mục tiêu ${profile.targetScore30}/30đ)` : '';
    parts.push(`Mức điểm hiện tại vs mục tiêu: Hiện tại ~${curTxt} → Mục tiêu ${tgtTxt}${total30}.`);
  }
  if (Array.isArray(profile?.subjects) && profile.subjects.length) {
    const subjText = profile.subjects.map((s) => SUBJECT_LABELS[s] || s).join(', ');
    const blockText = profile.examBlock && profile.examBlock !== 'other' ? ` (Khối ${profile.examBlock})` : '';
    parts.push(`Môn quan tâm: ${subjText}${blockText}.`);
  }
  if (profile?.currentLevel) {
    parts.push(`Trình độ hiện tại: ${LEVEL_LABELS[profile.currentLevel] || profile.currentLevel}.`);
  }
  if (profile?.aiStyle) {
    parts.push(`Phong cách hướng dẫn mong muốn: ${AI_STYLE_LABELS[profile.aiStyle] || profile.aiStyle}.`);
  }
  if (Array.isArray(profile?.studyBlockers) && profile.studyBlockers.length) {
    const blk = profile.studyBlockers.map((b) => BLOCKER_LABELS[b] || b).join('; ');
    parts.push(`Rào cản lớn nhất khi học (AI phải chủ động hỗ trợ khắc phục): ${blk}.`);
  }
  if (profile?.learningMethod) {
    parts.push(`Phương pháp học ưu tiên: ${LEARNING_METHOD_LABELS[profile.learningMethod] || profile.learningMethod}.`);
  }
  if (profile?.dailyMinutes) {
    const winTxt = profile.studyWindow ? `, khung giờ hay học: ${STUDY_WINDOW_LABELS[profile.studyWindow] || profile.studyWindow}` : '';
    parts.push(`Nhịp học mục tiêu: ${profile.dailyMinutes} phút/ngày${winTxt}.`);
  }
  if (profile?.examDate) {
    parts.push(`Mốc ngày thi dự kiến: ${profile.examDate}.`);
  }
  if (profile?.memories?.length) {
    const memList = profile.memories.slice(0, 8).map((m) => m.text || m).filter(Boolean).join('; ');
    if (memList) parts.push(`Những điều người dùng đã dặn ghi nhớ lâu dài: ${memList}.`);
  }
  if (profile?.weakTopics?.length) {
    parts.push(
      `Chủ đề người học còn yếu (cần chú ý, giải thích kỹ hơn): ${profile.weakTopics
        .slice(0, 6).map((t) => t.topic).join('; ')}.`
    );
  }
  if (profile?.notes) parts.push(`Ghi chú riêng từ người học: ${clip(profile.notes, 240)}`);
  if (profile?.recentTopics?.length) {
    const topicText = profile.recentTopics.slice(0, 3).map((t) => `"${t.text || t}"`).join(', ');
    if (topicText) parts.push(`Chủ đề người dùng vừa hỏi ở các phiên trước: ${topicText}.`);
  }
  if (olderSummary) parts.push(`Ngữ cảnh cuộc trò chuyện trước đó: ${olderSummary}`);
  if (!parts.length) return '';
  return `HỒ SƠ & BỘ NHỚ DÀI HẠN CỦA NGƯỜI DÙNG (dùng tự nhiên như ChatGPT/Claude/Gemini để hiểu và nhớ người dùng xuyên suốt các cuộc trò chuyện)\n- ${parts.join('\n- ')}`;
}
