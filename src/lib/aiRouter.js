/* ============================================================
   aiRouter.js — ĐỊNH TUYẾN TÁC VỤ & CHỌN MODEL CHO ELEC AI
   ------------------------------------------------------------
   Nhiệm vụ:
     1. Phân loại câu hỏi (chat / lý thuyết / bài toán / tạo đề / so sánh / ảnh)
        và ước lượng độ KHÓ → chọn cách trả lời + độ sâu suy luận phù hợp.
     2. Chọn model theo tầng (fast / smart / vision) cho từng provider,
        có thể ghi đè bằng biến môi trường.
     3. Quản lý NHIỀU API KEY (key ring): tự xoay khi key bị 429/hết quota,
        cooldown key hỏng → tăng đáng kể hạn mức miễn phí.
     4. Tự dò danh sách model Gemini thật từ Google (tránh hard-code tên model sai → 404).
   Thuần JS, test được bằng vitest (phần classify/plan).
   ============================================================ */

/* ============ 1. PHÂN LOẠI TÁC VỤ ============ */
const CHEM_CUES = /hóa|hoá|mol|nồng độ|\bph\b|dung dịch|chất|phương trình|phản ứng|oxi|axit|bazơ|este|muối|kim loại|nguyên tố|electron|liên kết|cân bằng|điện phân|hữu cơ|hidro|cacbon|%|gam|ml|lít/i;
const PHYSICS_CUES = /vật lí|vật lý|dao động|con lắc|chu kì|chu kỳ|tần số|biên độ|vận tốc|gia tốc|lực|công suất|động năng|thế năng|cơ năng|sóng cơ|bước sóng|giao thoa|nhiễu xạ|dòng điện|xoay chiều|điện áp|hiệu điện thế|tụ điện|cuộn cảm|điện trở|tổng trở|quang|khúc xạ|thấu kính|hạt nhân|phóng xạ|năng lượng liên kết|chuyển động|hệ số công suất|quang điện/i;
const BIOLOGY_CUES = /sinh học|di truyền|nhiễm sắc thể|\bnst\b|\badn\b|\bdna\b|\barn\b|\brna\b|\bmrna\b|\btrna\b|\brrna\b|gen|gene|mã di truyền|codon|axit amin|amino acid|protein|polypeptide|phiên mã|dịch mã|nhân đôi|tái bản|operon|lacz|lacy|laca|laci|promoter|operator|đột biến|alen|allele|kiểu gen|kiểu gene|kiểu hình|men-đen|menđen|mendel|morgan|lai một cặp|lai hai cặp|lai phân tích|punnett|tương tác gen|tương tác gene|hoán vị|liên kết gen|liên kết gene|phả hệ|quần thể|hardy-weinberg|tự thụ phấn|ngẫu phối|tần số tương đối|hệ sinh thái|quần xã|chuỗi thức ăn|lưới thức ăn|bậc dinh dưỡng|hiệu suất sinh thái|diễn thế|ổ sinh thái|tiến hóa|hóa thạch|chọn lọc tự nhiên|phiêu bạt di truyền|nuclêôtit|nucleotide|ribôxôm|ribosome|chromatid|crômatit|nucleosome|histone|nguyên phân|giảm phân|lệch bội|đa bội|thể ba|thể một|hội chứng down|turner|klinefelter|tế bào|ti thể|lục lạp|quang hợp|hô hấp|chu trình krebs|calvin|thylakoid|mạch gỗ|mạch rây|khí khổng|tuần hoàn|huyết áp|nút xoang nhĩ|miễn dịch|kháng thể|vaccine|nội môi|insulin|glucagon|nephron|synapse|xináp|cung phản xạ|tập tính|hormone|auxin|gibberellin|cytokinin|ethylene|abscisic|thụ tinh kép|nội nhũ|enzyme|atp|vi sinh vật|virus|capsid|phage/i;
const MATH_CUES = /toán|hình học|hình chóp|tứ diện|lăng trụ|hình hộp|hình lập phương|mặt cầu|hình nón|hình trụ|khối đa diện|thiết diện|oxyz|vectơ|vecto|đạo hàm|tích phân|nguyên hàm|hàm số|đồ thị|cực trị|cực đại|cực tiểu|tiếp tuyến|khoảng cách|góc giữa|đồng phẳng|vuông góc|song song|bất đẳng thức|hệ phương trình|bất phương trình|logarit|tổ hợp|xác suất|nhị thức|cấp số|giới hạn|số phức|lượng giác|tam giác|đường tròn|parabol|gtln|gtnn|biện luận/i;
const SCIENCE_CUES = new RegExp(`${CHEM_CUES.source}|${PHYSICS_CUES.source}|${BIOLOGY_CUES.source}|${MATH_CUES.source}`, 'i');
const HARD_CUES = /hỗn hợp|hiệu suất|dư|đồng thời|biết rằng|so sánh|điện phân|este|peptit|polymer|chuỗi|sơ đồ|đồ thị|xác định công thức|bảo toàn|tăng giảm|quy đổi|nhiều giai đoạn|mạch rlc|cộng hưởng|lệch pha|con lắc vướng đinh|va chạm|chu kỳ bán rã|hoán vị gen|hoán vị gene|liên kết gen|liên kết gene|phả hệ|di truyền liên kết giới tính|cân bằng di truyền|operon lac|tự thụ phấn|tương tác gen|tương tác gene|không phân li|hiệu suất sinh thái|đúng sai/i;

const countNumbers = (s) => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).length;

/** Rút nội dung text của message cuối (hỗ trợ cả parts lẫn text). */
export function lastUserText(history) {
  const last = [...(history || [])].reverse().find((m) => m.role === 'user');
  if (!last) return '';
  if (Array.isArray(last.parts)) {
    return last.parts.filter((p) => p && p.text).map((p) => p.text).join(' ');
  }
  return String(last.text || last.content || '');
}

export function hasImage(history) {
  const last = [...(history || [])].reverse().find((m) => m.role === 'user');
  return Boolean(last?.parts?.some((p) => p && p.inlineData));
}

/**
 * coreText(text) — bỏ phần "đuôi boilerplate" mà app tự nối vào mỗi câu hỏi
 * ("Trình độ: Lớp 11. KHÔNG dùng LaTeX.") và các câu yêu cầu chung kiểu
 * "Phân tích ảnh này.". Nhờ đó việc phân loại + truy xuất tri thức không bị nhiễu
 * (trước đây "độ" trong "Trình độ" từng khớp nhầm công thức "Độ rượu").
 */
export function coreText(text) {
  let s = String(text || '');
  s = s.replace(/Trình độ:[^.\n]*\.?/gi, ' ');
  s = s.replace(/KHÔNG dùng LaTeX\.?/gi, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  s = s.replace(/^(phân tích|đọc|giải|giúp mình|xem|xử lý)\s+(các\s+)?(ảnh|hình|file|đề)(\s+(này|trên|dưới|sau))?\.?$/gi, '');
  s = s.replace(/^(ảnh|hình)(\s+(này|trên|dưới))?\.?$/gi, '');
  // Bỏ các nhãn thay thế ảnh do app/động cơ chèn vào
  s = s.replace(/\[ảnh[^\]]*\]/gi, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

/** Nội dung có thật sự đủ để truy xuất tri thức / chạy công cụ hay không. */
export const isSubstantive = (text) => coreText(text).length >= 12;

/**
 * reasoningParamFor(model, effort) — tham số độ sâu suy luận theo model.
 * Groq/gpt-oss và các model họ Qwen/DeepSeek nhận `reasoning_effort`;
 * provider khác (vd Agnes) không hỗ trợ nên trả null.
 */
export function reasoningParamFor(model, effort) {
  if (!effort) return null;
  if (/gpt-oss|qwen|deepseek|glm|reasoning/i.test(String(model || ''))) {
    return { reasoning_effort: effort };
  }
  return null;
}

/**
 * classifyTask(history) → {
 *   kind, hard, hardScore, temperature, maxTokens, reasoningEffort,
 *   thinkingBudget, needTools, needKnowledge, label
 * }
 */
export function classifyTask(history, opts = {}) {
  const rawText = lastUserText(history);
  const hasDoc = Boolean(opts.hasDoc) || /TÀI LIỆU ĐÍNH KÈM CỦA NGƯỜI HỌC|---\s*TÀI LIỆU\s*#\d+/i.test(rawText);
  const text = coreText(rawText) || rawText;
  const v = text.toLowerCase();
  const image = hasImage(history);

  if (image) {
    return {
      kind: 'vision',
      hard: true,
      hardScore: 3,
      temperature: 0.1,
      maxTokens: 8192,
      reasoningEffort: 'high',
      thinkingBudget: 8192,
      needTools: true,
      needKnowledge: true,
      label: 'Đọc ảnh đề bài',
    };
  }

  const nums = countNumbers(text);
  const multiQuestion = /(câu\s*\d|^|\s)(\d\s*[).]|[a-d]\s*[).])/i.test(text) || (text.match(/\?/g) || []).length >= 2;
  const long = text.length > 220;

  let hardScore = 0;
  if (HARD_CUES.test(v)) hardScore += 1;
  if (nums >= 3) hardScore += 1;
  if (nums >= 6) hardScore += 1;
  if (multiQuestion) hardScore += 1;
  if (long) hardScore += 1;
  if (/lớp 12|đại học|chuyên đề|vận dụng cao|học sinh giỏi/i.test(v)) hardScore += 1;

  const isQuizGen = /tạo\s*(đề|câu hỏi|bài tập|quiz|trắc nghiệm)|sinh\s*(đề|câu hỏi|bài tập)|ra đề|ma trận đề/i.test(v);
  const isCompare = /so sánh|nên dùng|chọn cái nào/i.test(v) && /ai|app|tool|công cụ|model|chatgpt|gemini/i.test(v);
  // "giải thích / tại sao" là LÝ THUYẾT, không phải bài toán — tách khỏi MATH_CUES ("giải")
  const isTheory = /giải thích|lý thuyết|lí thuyết|bản chất|tại sao|vì sao|cơ chế|phân biệt|nhận biết|trình bày|khái niệm|định nghĩa/i.test(v);
  const wantsSolve = /tính|tìm|xác định|chứng minh|giải bài|giải giúp|bao nhiêu|hãy giải|làm bài/i.test(v);
  const isScience = SCIENCE_CUES.test(v);
  const isProblem = image
    ? true
    : (wantsSolve && !isTheory && (isScience || nums >= 2)) || (isScience && nums >= 3);

  let kind = 'chat';
  if (isCompare && !hasDoc) kind = 'compare';
  else if (isQuizGen) kind = 'generate';
  else if (isProblem) kind = 'problem';
  else if (isTheory || hasDoc) kind = 'theory';

  const hard = (kind === 'problem' && hardScore >= 2) || (hasDoc && hardScore >= 3);

  const temperature = hard ? 0.08 : kind === 'problem' ? 0.12 : kind === 'compare' ? 0.4 : kind === 'generate' ? 0.35 : kind === 'theory' ? 0.2 : 0.35;
  const maxTokens = hasDoc ? 8192
    : kind === 'problem' ? 8192
      : kind === 'generate' ? 8192
        : kind === 'theory' ? 6144
          : kind === 'compare' ? 4096 : 4096;

  const isTrivialChat = kind === 'chat' && !hasDoc && text.length < 40 && !isScience && nums === 0;
  const reasoningEffort = hard ? 'high' : kind === 'problem' ? 'medium' : kind === 'theory' ? 'low' : null;
  const thinkingBudget = hard ? 8192 : kind === 'problem' ? 2048 : kind === 'theory' ? 1024 : 0;

  const needTools = !hasDoc && (kind === 'problem' || kind === 'theory' || image) && (isScience || nums >= 1);
  /* Chat thường và so sánh công cụ không cần dữ liệu KHTN của app */
  const needKnowledge = kind !== 'chat' && kind !== 'compare';

  /* Phân tích ngữ cảnh, ý định khách hàng & tâm lý người dùng để AI hiểu sâu hơn */
  const hasPrevTurns = Array.isArray(history) && history.length > 1;
  const isFollowUp = hasPrevTurns && /^(tại sao|vì sao|sao lại|chỗ|bước|cách khác|cụ thể hơn|ngắn hơn|dễ hiểu hơn|giải thích lại|chưa hiểu|ý là|vậy|thế còn|tiếp đi|làm tiếp|ra thêm|cho thêm)/i.test(v);
  const needsEmpathy = /(mất gốc|không hiểu gì|chả hiểu|lo quá|sắp thi|áp lực|nản|chán|sợ thi|kém môn|yếu môn|chậm hiểu|bối rối|cứu với|toang rồi|học mãi không vào)/i.test(v);
  const wantsConcise = /(ngắn gọn|tóm tắt|chốt đáp án|chỉ cần đáp án|nói ngắn|cô đọng|1 dòng|nhanh gọn)/i.test(v);
  const isCorrection = hasPrevTurns && /(sai rồi|nhầm|lộn|không đúng|kiểm tra lại|xem lại|đáp án là\s*[a-d])/i.test(v);

  let customerIntent = 'general';
  if (/(điểm chuẩn|nguyện vọng|\bnv1\b|chọn trường|bách khoa|kinh tế quốc dân|ngoại thương|y hà nội|đại học|xét tuyển|học phí|\bhsa\b|\btsa\b|v-act)/i.test(v)) {
    customerIntent = 'admission_advice';
  } else if (/(kế hoạch|lộ trình|lịch học|thời khóa biểu|ôn thế nào|bắt đầu từ đâu|mấy tiếng|tăng điểm)/i.test(v)) {
    customerIntent = 'study_plan';
  } else if (/(chiến thuật|phân bổ thời gian|mẹo làm bài|casio|bẫy đề|đúng sai|trả lời ngắn|50 phút)/i.test(v)) {
    customerIntent = 'exam_tactics';
  } else if (needsEmpathy) {
    customerIntent = 'emotional_support';
  } else if (isQuizGen) {
    customerIntent = 'generate_quiz';
  } else if (kind === 'problem' || kind === 'vision') {
    customerIntent = 'problem_solve';
  } else if (kind === 'theory') {
    customerIntent = 'theory_deep';
  } else if (/(hướng dẫn|cách dùng|tính năng|credit|gói vip|gói pro|tài khoản)/i.test(v)) {
    customerIntent = 'website_help';
  }

  return {
    kind,
    hard,
    hardScore,
    temperature,
    maxTokens,
    reasoningEffort,
    thinkingBudget,
    needTools,
    needKnowledge,
    isScience,
    isTrivialChat,
    customerIntent,
    userSignals: {
      isFollowUp,
      needsEmpathy,
      wantsConcise,
      isCorrection,
      customerIntent,
    },
    label: hard ? 'Bài toán khó (suy luận sâu)' : kind,
  };
}

/* ============ 2. KHO MODEL + GHI ĐÈ BẰNG ENV ============ */
const envList = (v) => String(v || '').split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);

const DEFAULTS = {
  gemini: {
    // Tầng fast ưu tiên model phản hồi nhanh (<1.5s), tầng smart/vision ưu tiên model suy luận sâu
    fast: ['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-lite-latest'],
    smart: ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'],
    vision: ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'],
  },
  groq: {
    // Tầng fast ưu tiên Llama 3.3 / gpt-oss-20b tốc độ cực nhanh (<0.5s), tầng smart ưu tiên gpt-oss-120b & qwen3.8-27b
    fast: ['llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-120b'],
    smart: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b'],
    vision: [],
  },
  agnes: {
    // Model Agnes miễn phí hoạt động ổn định
    fast: ['agnes-3.0-flash', 'agnes-2.5-flash'],
    smart: ['agnes-3.0-flash', 'agnes-2.5-flash'],
    vision: [],
  },
};

const ENV = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

/** Danh sách model cho provider/tầng, có thể ghi đè bằng VITE_AI_MODEL_FAST|SMART|VISION. */
export function modelsFor(provider, tier = 'smart') {
  const override = envList(ENV[
    tier === 'vision' ? 'VITE_AI_MODEL_VISION' : tier === 'fast' ? 'VITE_AI_MODEL_FAST' : 'VITE_AI_MODEL_SMART'
  ]);
  const base = DEFAULTS[provider]?.[tier] || [];
  const list = override.length ? override : base;
  // Với tier smart, cho phép ghép thêm model fast làm phương án dự phòng
  if (tier === 'smart' && override.length === 0) {
    return [...list, ...(DEFAULTS[provider]?.fast || []).filter((m) => !list.includes(m))];
  }
  return list;
}

/** Tầng model phù hợp với tác vụ (hard → smart, preferFast → fast). */
export function tierFor(task) {
  if (!task) return 'smart';
  if (task.kind === 'vision') return 'vision';
  if (task.preferFast || task.kind === 'chat') return 'fast';
  return 'smart';
}

/* ============ 3. DÒ MODEL GEMINI THẬT (tránh 404 do tên model sai) ============ */
const DISCO_CACHE_KEY = 'cs-ai-gemini-models-v2';
const DISCO_TTL_MS = 12 * 60 * 60 * 1000;
const discovered = { gemini: null, at: 0 };

const readDiscoCache = () => {
  try {
    const raw = sessionStorage.getItem(DISCO_CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.models?.length || Date.now() - (data.at || 0) > DISCO_TTL_MS) return null;
    return data;
  } catch { return null; }
};

function rankGemini(names) {
  const score = (n) => {
    let s = 0;
    if (/gemini-3-flash-preview/i.test(n)) s += 60;
    if (/flash/.test(n)) s += 25;
    if (/lite/.test(n)) s += 10;
    if (/pro/.test(n)) s += 5;
    if (/embedding|aqa|tts|image|veo|imagen|learnlm|lyria|banana|transcribe|omni|deep-research|antigravity|gemma|gemini-2\.|gemini-4-/i.test(n)) s -= 200;
    const ver = /(\d+)\.(\d+)/.exec(n);
    if (ver) s += (Number(ver[1]) * 10 + Number(ver[2]));
    return s;
  };
  return [...names]
    .filter((n) => !/embedding|aqa|tts|image|veo|imagen|learnlm|lyria|banana|transcribe|omni|deep-research|antigravity|gemma|gemini-2\.|gemini-4-/i.test(n))
    .sort((a, b) => score(b) - score(a));
}

/**
 * discoverGeminiModels(key) — gọi models.list, lọc model dùng được cho generateContent.
 * Trả về { vision: [...], text: [...] } hoặc null nếu lỗi.
 */
export async function discoverGeminiModels(key, { timeoutMs = 6000 } = {}) {
  if (!key || ENV.VITE_AI_DISCOVER_MODELS === '0') return null;
  const cached = readDiscoCache();
  if (cached) return cached.models;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const usable = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter(Boolean);
    if (!usable.length) return null;

    const ranked = rankGemini(usable);
    const models = {
      text: ranked.filter((n) => !/embedding|aqa|tts|imagen|veo/i.test(n)).slice(0, 6),
      vision: ranked.filter((n) => /flash|pro/i.test(n) && !/embedding|aqa|tts|imagen|veo/i.test(n)).slice(0, 4),
    };
    try { sessionStorage.setItem(DISCO_CACHE_KEY, JSON.stringify({ at: Date.now(), models })); } catch { /* */ }
    return models;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Trả về danh sách model đã dò được (nếu đã dò) — dùng để nối thêm vào chuỗi dự phòng. */
export function discoveredGemini(which = 'text') {
  return readDiscoCache()?.models?.[which] || [];
}

/** Kích hoạt dò model trong nền (không chặn luồng chat). */
export function warmUpGemini(key) {
  if (discovered.at && Date.now() - discovered.at < DISCO_TTL_MS) return;
  discovered.at = Date.now();
  discoverGeminiModels(key).catch(() => {});
}

/* ============ 4. KEY RING — XOAY NHIỀU API KEY ============ */
/**
 * parseKeys('k1,k2;k3\naa') → ['k1','k2','k3','aa']
 * Hỗ trợ string, array, tách theo dấu phẩy, chấm phẩy, khoảng trắng, xuống dòng, bỏ trùng.
 */
export function parseKeys(raw) {
  const str = Array.isArray(raw) ? raw.join(',') : String(raw || '');
  const items = str
    .split(/[\s,;|]+/)
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter((s) => s.length > 8);
  return Array.from(new Set(items));
}

/**
 * Thu thập tất cả API key từ object env cho một provider cụ thể.
 * Hỗ trợ các biến như: VITE_GEMINI_KEY, VITE_GEMINI_KEYS, VITE_GEMINI_API_KEY, VITE_GEMINI_KEY_1, ...
 */
export function collectEnvKeys(env, provider) {
  const p = String(provider || '').toLowerCase();
  const gathered = [];
  const source = env || {};
  for (const [name, val] of Object.entries(source)) {
    if (typeof val !== 'string' || !val.trim()) continue;
    const lowerName = name.toLowerCase();
    if (lowerName.includes(p) && (lowerName.includes('key') || lowerName.includes('token') || lowerName.includes('api'))) {
      gathered.push(val);
    }
  }
  return parseKeys(gathered.join(','));
}

/**
 * createKeyRing('k1,k2') → ring
 * ring.get()             → key đang dùng được (bỏ qua key đang cooldown)
 * ring.reportBad(key)    → đưa key vào cooldown, xoay sang key khác
 * ring.reportGood(key)   → xóa cooldown
 */
export function createKeyRing(raw, { cooldownMs = 10 * 60 * 1000 } = {}) {
  const keys = parseKeys(raw);
  const bad = new Map();          // key → { until, fails, reason }
  let cursor = 0;

  const usable = () => keys.filter((k) => {
    const b = bad.get(k);
    return !b || Date.now() > b.until;
  });

  return {
    size: keys.length,
    all: () => [...keys],
    get() {
      const list = usable();
      if (!list.length) return null;              // tất cả đang cooldown
      const key = list[cursor % list.length];
      cursor = (cursor + 1) % Math.max(1, list.length);
      return key;
    },
    reportBad(key, ms = cooldownMs, reason = '') {
      if (!key) return;
      const prev = bad.get(key);
      const fails = (prev?.fails || 0) + 1;
      bad.set(key, { until: Date.now() + ms, fails, reason });
      const masked = key.length > 10 ? `${key.slice(0, 4)}...${key.slice(-4)}` : '***';
      console.warn(`[KeyRing] ⚠️ Key ${masked} đưa vào cooldown ${Math.round(ms / 1000)}s${reason ? ` (${reason})` : ''}. Thất bại: ${fails} lần.`);
    },
    reportGood(key) { if (key) bad.delete(key); },
    hasUsable() { return usable().length > 0; },
    badCount: () => [...bad.values()].filter((b) => Date.now() <= b.until).length,
    stats: () => ({ total: keys.length, cooling: [...bad.entries()].map(([k, v]) => ({ key: k.slice(-4), until: v.until, fails: v.fails, reason: v.reason })) }),
  };
}

/** Chuỗi provider ưu tiên theo tác vụ + tầng model (hỗ trợ chọn provider ưu tiên, vẫn giữ toàn bộ provider còn lại làm dự phòng). */
export function buildProviderChain({ task, rings, preferredProvider = 'auto' }) {
  const tier = tierFor(task);
  const vision = task?.kind === 'vision';
  const chain = [];

  const push = (id, models) => {
    const ring = rings[id];
    const available = Boolean(ring && ring.size > 0 && ring.hasUsable());
    const list = (models || []).filter(Boolean);
    if (!available || !list.length) return;
    if (chain.some((c) => c.id === id)) return;
    chain.push({ id, models: list, type: vision ? 'vision' : 'text' });
  };

  // Ảnh: Gemini có vision. Nếu không có Gemini → OCR fallback do tầng gọi xử lý.
  if (vision) {
    push('gemini', [...modelsFor('gemini', 'vision'), ...discoveredGemini('vision')]);
    return chain;
  }

  const pushById = (id) => {
    if (id === 'gemini') push('gemini', [...modelsFor('gemini', tier === 'fast' ? 'fast' : 'smart'), ...discoveredGemini('text')]);
    else if (id === 'groq') push('groq', modelsFor('groq', tier === 'fast' ? 'fast' : 'smart'));
    else if (id === 'agnes') push('agnes', modelsFor('agnes', tier === 'fast' ? 'fast' : 'smart'));
  };

  // Nếu người dùng chọn 1 AI cụ thể → đẩy AI đó lên đầu, giữ nguyên 2 AI còn lại phía sau để tự động dự phòng
  if (preferredProvider && preferredProvider !== 'auto') {
    pushById(preferredProvider);
    for (const other of ['groq', 'gemini', 'agnes']) {
      if (other !== preferredProvider) pushById(other);
    }
    return chain;
  }

  // Chat thường: ưu tiên model nhanh để giảm độ trễ.
  if (task?.kind === 'chat') {
    pushById('groq');
    pushById('gemini');
    pushById('agnes');
    return chain;
  }

  // Bài toán/lý thuyết/tạo đề/DeepThink: Gemini → Groq → Agnes tự động dự phòng đa tầng
  pushById('gemini');
  pushById('groq');
  pushById('agnes');
  return chain;
}

export const ROUTER_DEFAULTS = DEFAULTS;
