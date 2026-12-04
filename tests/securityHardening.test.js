import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import {
  sanitizeSiteOrigin,
  buildCustomActionLink,
  getClientIp,
} from '../api/email-otp.js';
import {
  isAllowedAiOrigin,
  isAllowedAiModel,
  default as aiChatHandler,
} from '../api/ai-chat.js';
import zaloBotHandler from '../api/zalo-bot.js';
import youtubeSearchHandler from '../api/youtube-search.js';
import submitExamHandler from '../api/submit-exam.js';
import {
  checkDistributedRateLimit,
  timingSafeEqualStr,
} from '../api/_security.js';
import { sanitizeHtml } from '../src/lib/htmlSanitizer.js';
import { validateAvatarFile } from '../src/lib/firebase.js';

function makeMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

describe('ELEC AI Whole-Web Security Hardening Regression Suite', () => {
  const origVercel = process.env.VERCEL;
  const origZaloSecret = process.env.ZALO_WEBHOOK_SECRET;

  afterEach(() => {
    if (origVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = origVercel;
    if (origZaloSecret === undefined) delete process.env.ZALO_WEBHOOK_SECRET;
    else process.env.ZALO_WEBHOOK_SECRET = origZaloSecret;
  });

  it('1. email-otp chống Open Redirect / Phishing Link Injection qua body.origin', () => {
    expect(sanitizeSiteOrigin('https://evil-phishing.com')).toBe('https://www.elecai.id.vn');
    expect(sanitizeSiteOrigin('https://elecai.id.vn.evil.com')).toBe('https://www.elecai.id.vn');
    expect(sanitizeSiteOrigin('javascript:alert(1)')).toBe('https://www.elecai.id.vn');
    expect(sanitizeSiteOrigin('https://www.elecai.id.vn')).toBe('https://www.elecai.id.vn');
    expect(sanitizeSiteOrigin('https://elecai.id.vn')).toBe('https://elecai.id.vn');

    const link = buildCustomActionLink(
      'https://duyheheh-2a269.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=SECRET123',
      'https://evil.example.org'
    );
    expect(link).toBe('https://www.elecai.id.vn/#auth-action?mode=resetPassword&oobCode=SECRET123');
  });

  it('2. email-otp ưu tiên x-vercel-forwarded-for trước x-forwarded-for để chống giả mạo IP', () => {
    const req = {
      headers: {
        'x-vercel-forwarded-for': '203.113.10.5',
        'x-forwarded-for': '1.2.3.4, 5.6.7.8',
      },
    };
    expect(getClientIp(req)).toBe('203.113.10.5');
  });

  it('3. /api/ai-chat chặn Origin lạ, model ngoài allowlist và payload quá lớn', async () => {
    process.env.VERCEL = '1';
    expect(isAllowedAiOrigin({ headers: { origin: 'https://www.elecai.id.vn' } })).toBe(true);
    expect(isAllowedAiOrigin({ headers: { origin: 'https://attacker.com' } })).toBe(false);
    expect(isAllowedAiOrigin({ headers: {} })).toBe(false);

    expect(isAllowedAiModel('gemini', 'gemini-2.5-flash')).toBe(true);
    expect(isAllowedAiModel('gemini', '../v1/other-endpoint')).toBe(false);
    expect(isAllowedAiModel('groq', 'openai/gpt-oss-120b')).toBe(true);
    expect(isAllowedAiModel('groq', 'unknown-evil-model')).toBe(false);

    // Chặn request từ origin lạ không có Bearer token
    const resForeign = makeMockRes();
    await aiChatHandler(
      {
        method: 'POST',
        headers: { origin: 'https://attacker.com' },
        body: { provider: 'gemini', model: 'gemini-2.5-flash', payload: {} },
      },
      resForeign,
    );
    expect(resForeign.statusCode).toBe(403);

    // Chặn payload vượt 15MB
    const resBig = makeMockRes();
    await aiChatHandler(
      {
        method: 'POST',
        headers: { origin: 'https://www.elecai.id.vn', 'content-length': String(20 * 1024 * 1024) },
        body: {},
      },
      resBig,
    );
    expect(resBig.statusCode).toBe(413);
  });

  it('4. /api/zalo-bot không lộ trạng thái token/API keys ở GET và khóa simulate khi bật secret/production', async () => {
    const resGet = makeMockRes();
    await zaloBotHandler({ method: 'GET', headers: {} }, resGet);
    expect(resGet.statusCode).toBe(200);
    expect(resGet.body).not.toHaveProperty('hasBotToken');
    expect(resGet.body).not.toHaveProperty('hasWebhookSecret');
    expect(resGet.body).not.toHaveProperty('aiKeys');

    process.env.VERCEL = '1';
    process.env.ZALO_WEBHOOK_SECRET = 'super-secret-zalo-token';

    const resUnauthSim = makeMockRes();
    await zaloBotHandler(
      {
        method: 'POST',
        headers: {},
        body: { action: 'simulate', text: 'test đốt AI' },
      },
      resUnauthSim,
    );
    expect(resUnauthSim.statusCode).toBe(403);

    const resAuthSim = makeMockRes();
    await zaloBotHandler(
      {
        method: 'POST',
        headers: { 'x-bot-api-secret-token': 'super-secret-zalo-token' },
        body: { action: 'simulate', text: '!menu' },
      },
      resAuthSim,
    );
    expect(resAuthSim.statusCode).toBe(200);
    expect(resAuthSim.body.ok).toBe(true);
  });

  it('5. firestore.rules khóa chặt users create, class_teacher_keys list, dms/messages, class chat, friends và duels', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

    // (a) Cấm chèn trường VIP/PRO/Credit khi create /users/{uid}
    const usersSection = rules.slice(rules.indexOf('match /users/{uid}'), rules.indexOf('// 2. CLASSES'));
    expect(usersSection).toContain("!request.resource.data.keys().hasAny([");
    expect(usersSection).toContain("'vipUntil'");
    expect(usersSection).toContain("'credits'");

    // (b) class_teacher_keys tách get và list (cấm học sinh list toàn bộ key)
    const keysSection = rules.slice(rules.indexOf('match /class_teacher_keys/{key}'), rules.indexOf('match /class_teachers/{linkId}'));
    expect(keysSection).toContain('allow get: if signedIn();');
    expect(keysSection).toContain('allow list: if signedIn() && (');

    // (c) friends create yêu cầu có friendRequest hợp lệ
    const friendsSection = rules.slice(rules.indexOf('match /users/{uid}/friends/{friendId}'), rules.indexOf('match /users/{uid}/friendRequests/{fromUid}'));
    expect(friendsSection).toContain('friendRequests/$(uid)');

    // (d) dms/messages create yêu cầu thuộc members
    const dmSection = rules.slice(rules.indexOf('match /dms/{dmId}'), rules.indexOf('match /classes/{classId}/chat/{msgId}'));
    expect(dmSection).toMatch(/allow create:[\s\S]*?in get\(\/databases\/\$\(database\)\/documents\/dms\/\$\(dmId\)\)\.data\.members/);

    // (e) classes/chat kiểm tra isClassParticipant
    const classChatSection = rules.slice(rules.indexOf('match /classes/{classId}/chat/{msgId}'), rules.indexOf('// 13. DUELS'));
    expect(classChatSection).toContain('isClassParticipant(classId)');

    // (f) duels khóa quyền tạo/sửa/xóa theo host & guest
    const duelsSection = rules.slice(rules.indexOf('match /duels/{duelId}'), rules.indexOf('// 14. LAB 3D'));
    expect(duelsSection).not.toContain('allow read, create, update, delete: if signedIn();');
    expect(duelsSection).toContain('resource.data.host.uid == request.auth.uid');
  });

  it('6. Payment Webhooks (SePay + Firebase Functions) fail-closed & chống tin client order.credits', () => {
    const sepay = fs.readFileSync(path.resolve(process.cwd(), 'supabase/functions/sepay-webhook/index.ts'), 'utf8');
    expect(sepay).toContain('if (!SEPAY_API_KEY)');
    expect(sepay).toContain('constantTimeEqual');
    expect(sepay).not.toContain('order.credits ||');
    expect(sepay).toContain(".eq('status', 'pending')");

    const fnIdx = fs.readFileSync(path.resolve(process.cwd(), 'functions/index.js'), 'utf8');
    expect(fnIdx).not.toContain('CHANGE_ME_SECRET');
    expect(fnIdx).not.toContain('req.query.secret');
    expect(fnIdx).toContain('timingSafeEqualStr');
    expect(fnIdx).toContain("where('tier', 'in', ['vip', 'pro'])");

    const sql009 = fs.readFileSync(path.resolve(process.cwd(), 'supabase/migrations/009_security_hardening.sql'), 'utf8');
    expect(sql009).toContain('enforce_payment_order_integrity');
    expect(sql009).toContain("IF p_type = 'purchase' AND v_jwt_role <> 'service_role'");
    expect(sql009).toContain('SET search_path = public');
  });

  it('7. LoginPage chống dò tài khoản & RegisterFlow dùng Fisher-Yates cho suggestPassword', () => {
    const loginSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LoginPage.jsx'), 'utf8');
    expect(loginSrc).not.toContain('Tài khoản không tồn tại.');
    expect(loginSrc).toContain('LOGIN_LOCK_KEY');

    const regSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/RegisterFlow.jsx'), 'utf8');
    expect(regSrc).toContain('Fisher-Yates');
    expect(regSrc).not.toContain('0.5 - ((rnd[0]');
  });

  it('8. sanitizeHtml loại bỏ triệt để XSS nhưng giữ nguyên HTML học liệu an toàn', () => {
    const dirty = [
      '<p class="edr-q">H<sub>2</sub>SO<sub>4</sub> + <mark class="edr-mark">NaOH</mark></p>',
      '<script>alert(1)</script>',
      '<scr<script>ipt>alert(2)</script>',
      '<img src="x" onerror="alert(3)">',
      '<a href="javascript:alert(4)">click</a>',
      '<a href="java\tscript:alert(5)">obfuscated</a>',
      '<img src="data:image/svg+xml;base64,PHN2Zz4=">',
      '<img src="data:image/png;base64,iVBORw0KGgo=">',
      '<iframe src="https://evil.example"></iframe>',
      '<div style="width:expression(alert(6))">bad</div>',
      '<table class="edr-tbl"><tr><td>A<sup>+</sup></td></tr></table>',
    ].join('');

    const clean = sanitizeHtml(dirty);
    expect(clean).not.toMatch(/<script/i);
    expect(clean).not.toMatch(/<iframe/i);
    expect(clean).not.toMatch(/onerror\s*=/i);
    expect(clean).not.toMatch(/javascript:/i);
    expect(clean).not.toContain('data:image/svg+xml');
    expect(clean).not.toContain('expression(');
    expect(clean).toContain('H<sub>2</sub>SO<sub>4</sub>');
    expect(clean).toContain('<mark class="edr-mark">NaOH</mark>');
    expect(clean).toContain('data:image/png;base64,iVBORw0KGgo=');
    expect(clean).toContain('<table class="edr-tbl">');
  });

  it('9. Distributed rate limiter hỗ trợ Firestore transaction và tự fallback RAM an toàn', async () => {
    const mem = new Map();
    const r1 = await checkDistributedRateLimit({
      db: null,
      bucketKey: 'test-mem',
      limit: 2,
      windowMs: 60000,
      now: 1000,
      memoryStore: mem,
    });
    const r2 = await checkDistributedRateLimit({
      db: null,
      bucketKey: 'test-mem',
      limit: 2,
      windowMs: 60000,
      now: 2000,
      memoryStore: mem,
    });
    const r3 = await checkDistributedRateLimit({
      db: null,
      bucketKey: 'test-mem',
      limit: 2,
      windowMs: 60000,
      now: 3000,
      memoryStore: mem,
    });
    expect(r1).toMatchObject({ allowed: true, backend: 'memory' });
    expect(r2).toMatchObject({ allowed: true, backend: 'memory' });
    expect(r3).toMatchObject({ allowed: false, backend: 'memory' });
    expect(r3.retryAfterSec).toBeGreaterThan(0);

    // Mock Firestore transaction backend
    const store = new Map();
    const fakeDb = {
      collection: () => ({ doc: (id) => ({ id }) }),
      runTransaction: async (fn) => {
        const tx = {
          get: async (ref) => ({
            exists: store.has(ref.id),
            data: () => store.get(ref.id),
          }),
          set: (ref, val) => store.set(ref.id, { ...val }),
          update: (ref, patch) => store.set(ref.id, { ...(store.get(ref.id) || {}), ...patch }),
        };
        return fn(tx);
      },
    };
    const f1 = await checkDistributedRateLimit({ db: fakeDb, bucketKey: 'test-fs', limit: 1, windowMs: 60000, now: 5000 });
    const f2 = await checkDistributedRateLimit({ db: fakeDb, bucketKey: 'test-fs', limit: 1, windowMs: 60000, now: 6000 });
    expect(f1).toMatchObject({ allowed: true, backend: 'firestore' });
    expect(f2).toMatchObject({ allowed: false, backend: 'firestore' });

    expect(timingSafeEqualStr('secret-abc', 'secret-abc')).toBe(true);
    expect(timingSafeEqualStr('secret-abc', 'secret-xyz')).toBe(false);
    expect(timingSafeEqualStr('short', 'much-longer-string')).toBe(false);
  });

  it('10. /api/youtube-search và /api/submit-exam chặn Origin lạ, query/payload quá lớn và bỏ CORS wildcard', async () => {
    process.env.VERCEL = '1';

    const ytForeign = makeMockRes();
    await youtubeSearchHandler(
      { method: 'GET', headers: { origin: 'https://evil.example' }, query: { q: 'hoa hoc 12' } },
      ytForeign,
    );
    expect(ytForeign.statusCode).toBe(403);
    expect(ytForeign.headers['Access-Control-Allow-Origin']).not.toBe('*');

    const ytLong = makeMockRes();
    await youtubeSearchHandler(
      { method: 'GET', headers: { origin: 'https://www.elecai.id.vn' }, query: { q: 'a'.repeat(250) } },
      ytLong,
    );
    expect(ytLong.statusCode).toBe(400);

    const ytPost = makeMockRes();
    await youtubeSearchHandler(
      { method: 'POST', headers: { origin: 'https://www.elecai.id.vn' }, query: { q: 'test' } },
      ytPost,
    );
    expect(ytPost.statusCode).toBe(405);

    const subForeign = makeMockRes();
    await submitExamHandler(
      { method: 'POST', headers: { origin: 'https://evil.example' }, body: {} },
      subForeign,
    );
    expect(subForeign.statusCode).toBe(403);

    const subBig = makeMockRes();
    await submitExamHandler(
      {
        method: 'POST',
        headers: { origin: 'https://www.elecai.id.vn', 'content-length': String(5 * 1024 * 1024) },
        body: {},
      },
      subBig,
    );
    expect(subBig.statusCode).toBe(413);
  });

  it('11. functions/aiProxy.js chống model path-traversal, bỏ CORS wildcard và giới hạn batch/tokens', () => {
    const proxySrc = fs.readFileSync(path.resolve(process.cwd(), 'functions/aiProxy.js'), 'utf8');
    expect(proxySrc).not.toContain("res.set('Access-Control-Allow-Origin', '*')");
    expect(proxySrc).toContain('isAllowedModel');
    expect(proxySrc).toContain('validateMessagesAndParams');
    expect(proxySrc).toContain('MAX_BATCH_REQUESTS = 5');
    expect(proxySrc).toContain('MAX_TOKENS_CAP = 8192');
    expect(proxySrc).toContain('AbortSignal.timeout');
  });

  it('12. firestore.rules & vercel.json đạt chuẩn hardening Pass 2', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    expect(rules).toContain('match /proUsers/{uid}');
    const proUsersSection = rules.slice(rules.indexOf('match /proUsers/{uid}'), rules.indexOf('// 9. AI CHATS'));
    expect(proUsersSection).toContain('allow read: if isOwner(uid) || isAdmin();');
    expect(rules).toContain('match /server_rate_limits/{bucketId}');
    expect(rules).toContain('match /{document=**}');
    expect(rules).toContain('request.resource.data.text.size() <= 4000');
    expect(rules).toContain('request.resource.data.text.size() <= 15000');
    expect(rules).toContain('request.resource.data.email == resource.data.email');

    const vercelCfg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'));
    const globalHeaders = vercelCfg.headers.find((h) => h.source === '/(.*)')?.headers || [];
    const headerMap = Object.fromEntries(globalHeaders.map((h) => [h.key, h.value]));
    expect(headerMap['X-XSS-Protection']).toBe('0');
    expect(headerMap['Cross-Origin-Opener-Policy']).toBe('same-origin-allow-popups');
    expect(headerMap['X-Permitted-Cross-Domain-Policies']).toBe('none');
    expect(headerMap['Content-Security-Policy']).toContain("frame-ancestors 'self'");
    expect(headerMap['Content-Security-Policy']).toContain("form-action 'self'");
    expect(headerMap['Content-Security-Policy']).toContain('upgrade-insecure-requests');
  });

  it('13. validateAvatarFile chặn SVG/file quá lớn và changePassword ép chính sách mật khẩu mạnh', () => {
    expect(validateAvatarFile({ type: 'image/svg+xml', size: 1024 }).ok).toBe(false);
    expect(validateAvatarFile({ type: 'text/html', size: 1024 }).ok).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 3 * 1024 * 1024 }).ok).toBe(false);
    expect(validateAvatarFile({ type: 'image/png', size: 0 }).ok).toBe(false);
    expect(validateAvatarFile({ type: 'image/webp', size: 120 * 1024 })).toMatchObject({ ok: true, ext: 'webp' });
    expect(validateAvatarFile({ type: 'image/jpeg', size: 120 * 1024 })).toMatchObject({ ok: true, ext: 'jpg' });

    const useAuthSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/hooks/useAuth.jsx'), 'utf8');
    expect(useAuthSrc).toContain('validatePassword(newPassword');

    const fbSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/firebase.js'), 'utf8');
    expect(fbSrc).toContain('validatePassword(newPassword');

    const supaSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/supabase.js'), 'utf8');
    expect(supaSrc).toContain('VITE_SUPABASE_FIREBASE_AUTH');
    expect(supaSrc).toContain('clientOptions.accessToken');
  });
});
