/**
 * api/ai-chat.js — Vercel Serverless Proxy bảo mật khóa API AI cho ELEC Science AI
 * --------------------------------------------------------------------------------
 * • Ẩn hoàn toàn khóa GEMINI_API_KEY / GROQ_API_KEY / AGNES_API_KEY ở Server.
 * • Chống lạm dụng: kiểm tra Origin/Referer, xác thực Firebase ID Token (nếu có),
 *   giới hạn kích thước payload, allowlist model, rate-limit theo IP/UID & xoay vòng key.
 */

import fs from 'node:fs';
import path from 'node:path';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import {
  AI_PROVIDER_MODELS as PROVIDER_CONFIG,
  checkDistributedRateLimit,
  getClientIp,
  isAllowedAiModel as sharedIsAllowedAiModel,
  isAllowedOrigin,
} from './_security.js';

const MAX_PAYLOAD_BYTES = 15 * 1024 * 1024; // 15MB (hỗ trợ ảnh/PDF OCR nhưng chặn flood bộ nhớ)
const RATE_WINDOW_MS = 10 * 60 * 1000;      // 10 phút
const MAX_AUTH_REQ_PER_WINDOW = 60;         // User đã đăng nhập: 60 lượt / 10 phút
const MAX_GUEST_REQ_PER_WINDOW = 12;        // Khách chưa đăng nhập (SEO demo): 12 lượt / 10 phút
const rateStore = new Map();

function getServiceAccountFromEnv() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson) {
    try {
      const decoded = rawJson.trim().startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  if (!process.env.VERCEL) {
    const localKeyPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
    if (fs.existsSync(localKeyPath)) {
      try {
        return JSON.parse(fs.readFileSync(localKeyPath, 'utf8'));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function ensureAdmin() {
  if (getApps().length > 0) return getApp();
  const sa = getServiceAccountFromEnv();
  if (!sa) return null;
  return initializeApp({ credential: cert(sa) });
}

export function isAllowedAiOrigin(req) {
  return isAllowedOrigin(req);
}

export function isAllowedAiModel(provider, model) {
  return sharedIsAllowedAiModel(provider, model);
}

async function checkRateLimit(db, bucketKey, limit, now = Date.now()) {
  return checkDistributedRateLimit({
    db,
    bucketKey: `ai:${bucketKey}`,
    limit,
    windowMs: RATE_WINDOW_MS,
    now,
    memoryStore: rateStore,
  });
}

function collectServerKeys(provider) {
  const cfg = PROVIDER_CONFIG[provider];
  if (!cfg) return [];
  const keys = [];
  for (const [envName, rawVal] of Object.entries(process.env || {})) {
    if (!rawVal || !cfg.envRe.test(envName)) continue;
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

export default async function handler(req, res) {
  res.setHeader?.('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    if (!isAllowedAiOrigin(req)) {
      res.status(403).json({ ok: false, error: 'Origin không được cấp phép' });
      return;
    }
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  // 1. Chống payload flood
  const contentLen = Number(req.headers?.['content-length'] || 0);
  if (contentLen > MAX_PAYLOAD_BYTES) {
    res.status(413).json({ ok: false, error: 'Payload vượt quá giới hạn cho phép (15MB).' });
    return;
  }

  // 2. Xác thực Firebase ID Token nếu client gửi kèm Authorization: Bearer ...
  const authHeader = String(req.headers?.authorization || '');
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  let verifiedUid = '';
  let adminDb = null;

  const adminApp = ensureAdmin();
  if (adminApp) {
    try {
      adminDb = getFirestore(adminApp);
    } catch {
      adminDb = null;
    }
  }

  if (idToken && adminApp) {
    try {
      const decoded = await getAuth(adminApp).verifyIdToken(idToken);
      verifiedUid = decoded?.uid || '';
    } catch {
      res.status(401).json({ ok: false, error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
      return;
    }
  }

  // 3. Chống lạm dụng cross-origin / script ngoài (yêu cầu Origin hợp lệ hoặc đã xác thực Firebase token)
  const originOk = isAllowedAiOrigin(req);
  if (!originOk && !verifiedUid) {
    res.status(403).json({ ok: false, error: 'Yêu cầu từ nguồn không được cấp phép.' });
    return;
  }

  // 4. Tùy chọn bắt buộc đăng nhập nghiêm ngặt khi bật REQUIRE_AI_AUTH=1
  if (process.env.REQUIRE_AI_AUTH === '1' && !verifiedUid) {
    res.status(401).json({ ok: false, error: 'Vui lòng đăng nhập để sử dụng trợ lý AI.' });
    return;
  }

  // 5. Rate-limit phân tán (Firestore + RAM fallback) theo UID hoặc IP
  const clientIp = getClientIp(req);
  const rl = verifiedUid
    ? await checkRateLimit(adminDb, `uid:${verifiedUid}`, MAX_AUTH_REQ_PER_WINDOW)
    : await checkRateLimit(adminDb, `ip:${clientIp}`, MAX_GUEST_REQ_PER_WINDOW);
  if (!rl.allowed) {
    res.setHeader?.('Retry-After', String(rl.retryAfterSec));
    res.status(429).json({
      ok: false,
      error: `Bạn gửi quá nhiều yêu cầu AI. Vui lòng thử lại sau ${rl.retryAfterSec} giây.`,
    });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_PAYLOAD_BYTES) {
      res.status(413).json({ ok: false, error: 'Payload vượt quá giới hạn cho phép.' });
      return;
    }
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON body' });
      return;
    }
  }

  const provider = String(body?.provider || 'gemini').toLowerCase().trim();
  if (!Object.prototype.hasOwnProperty.call(PROVIDER_CONFIG, provider)) {
    res.status(400).json({ ok: false, error: 'Provider không được hỗ trợ' });
    return;
  }

  const model = String(body?.model || 'gemini-2.5-flash').trim();
  if (!isAllowedAiModel(provider, model)) {
    res.status(400).json({ ok: false, error: 'Model AI không nằm trong danh sách cho phép' });
    return;
  }

  const payload = body?.payload && typeof body.payload === 'object' ? body.payload : {};

  const keys = collectServerKeys(provider);
  if (keys.length === 0) {
    res.status(503).json({
      ok: false,
      error: `Chưa cấu hình khóa API phía máy chủ cho provider: ${provider}`,
    });
    return;
  }

  let lastStatus = 500;
  let lastErrorText = '';

  for (let i = 0; i < keys.length; i++) {
    const apiKey = keys[i];
    try {
      let targetUrl = '';
      const headers = { 'Content-Type': 'application/json' };

      if (provider === 'gemini') {
        targetUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      } else if (provider === 'groq') {
        targetUrl = 'https://api.groq.com/openai/v1/chat/completions';
        headers.Authorization = `Bearer ${apiKey}`;
      } else {
        targetUrl = 'https://apihub.agnes-ai.com/v1/chat/completions';
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const upstream = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined,
      });

      lastStatus = upstream.status;
      const text = await upstream.text();

      if (upstream.ok) {
        try {
          res.status(200).json(JSON.parse(text));
        } catch {
          res.status(200).json({ ok: true, raw: text });
        }
        return;
      }

      lastErrorText = text;
      // Nếu gặp 429 hoặc 401/403 thì xoay sang key tiếp theo
      if (upstream.status === 429 || upstream.status === 401 || upstream.status === 403) {
        continue;
      }
      break;
    } catch (err) {
      lastErrorText = err?.message || 'Upstream request failed';
    }
  }

  res.status(lastStatus || 502).json({
    ok: false,
    error: lastErrorText || 'Không thể kết nối tới máy chủ AI',
  });
}
