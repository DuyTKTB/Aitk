/* ============================================================
   api/_security.js — Shared Server Security Utilities
   ------------------------------------------------------------
   Prefix `_` giúp Vercel không xuất file này thành public route.
   Cung cấp:
   • Trích xuất Client IP chuẩn (ưu tiên x-vercel-forwarded-for).
   • Kiểm tra Origin/Referer allowlist & reflected CORS an toàn.
   • Chống phishing origin (sanitizeSiteOrigin).
   • So sánh bí mật constant-time (timingSafeEqualStr).
   • Model allowlist theo từng AI provider (chống path traversal / abuse).
   • Rate-limit phân tán lưu trên Firestore (`server_rate_limits`),
     tự fallback sang in-memory Map khi chạy test hoặc DB chưa sẵn sàng.
   ============================================================ */

import crypto from 'node:crypto';

export const BRAND_SITE_DEFAULT = 'https://www.elecai.id.vn';

export const AI_PROVIDER_MODELS = {
  gemini: {
    envRe: /^(?:VITE_)?GEMINI(?:_API)?_KEY/i,
    modelRe: /^(?:gemini|gemma|learnlm)[a-zA-Z0-9._-]{1,80}$/,
  },
  groq: {
    envRe: /^(?:VITE_)?GROQ(?:_API)?_KEY/i,
    modelRe: /^(?:llama|meta-llama\/|qwen|openai\/gpt-oss|deepseek|mixtral|gemma|moonshotai\/)[a-zA-Z0-9._:/-]{1,90}$/,
  },
  agnes: {
    envRe: /^(?:VITE_)?AGNES(?:_API)?_KEY/i,
    modelRe: /^(?:agnes|gemini|gpt|claude|qwen|llama)[a-zA-Z0-9._:/-]{1,90}$/,
  },
};

export function getClientIp(req) {
  const vercelFwd = req?.headers?.['x-vercel-forwarded-for'];
  if (vercelFwd) return String(vercelFwd).split(',')[0].trim();
  const xff = req?.headers?.['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req?.headers?.['x-real-ip'] || req?.socket?.remoteAddress || '127.0.0.1';
}

export function isAllowedOriginHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (!host) return false;
  if (
    host === 'elecai.id.vn' ||
    host === 'www.elecai.id.vn' ||
    host.endsWith('.elecai.id.vn') ||
    host.endsWith('.vercel.app')
  ) {
    return true;
  }
  if (!process.env.VERCEL && (host === 'localhost' || host === '127.0.0.1')) {
    return true;
  }
  return false;
}

export function isAllowedOrigin(req, { allowMissingInProd = false } = {}) {
  const origin = req?.headers?.origin || req?.headers?.referer;
  if (!origin) {
    return allowMissingInProd || !process.env.VERCEL;
  }
  try {
    const url = new URL(String(origin));
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && !process.env.VERCEL)) {
      return false;
    }
    return isAllowedOriginHost(url.hostname);
  } catch {
    return false;
  }
}

export function applyCors(req, res, { methods = 'POST, OPTIONS', headers = 'Content-Type, Authorization' } = {}) {
  if (typeof res?.setHeader !== 'function') return;
  const origin = req?.headers?.origin;
  if (origin && isAllowedOrigin({ headers: { origin } })) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!process.env.VERCEL && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);
}

export function sanitizeSiteOrigin(rawOrigin, fallback = BRAND_SITE_DEFAULT) {
  if (!rawOrigin) return fallback;
  try {
    const u = new URL(String(rawOrigin).trim());
    const host = u.hostname.toLowerCase();
    const isHttpsElec = u.protocol === 'https:' && (
      host === 'elecai.id.vn' ||
      host === 'www.elecai.id.vn' ||
      host.endsWith('.elecai.id.vn')
    );
    const isLocalDev = !process.env.VERCEL && (u.protocol === 'http:' || u.protocol === 'https:') && (
      host === 'localhost' || host === '127.0.0.1'
    );
    if (isHttpsElec || isLocalDev) {
      return `${u.protocol}//${u.host}`;
    }
  } catch { /* fallback */ }
  return fallback;
}

export function timingSafeEqualStr(a, b) {
  const ha = crypto.createHash('sha256').update(String(a || '')).digest();
  const hb = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function isAllowedAiModel(provider, model) {
  const cfg = AI_PROVIDER_MODELS[provider];
  if (!cfg) return false;
  const clean = String(model || '').trim();
  if (!clean || clean.includes('..') || clean.includes('?') || clean.includes('#')) {
    return false;
  }
  return cfg.modelRe.test(clean);
}

const DEFAULT_MEM_STORE = new Map();

export function checkMemoryRateLimit(store, bucketKey, limit, windowMs, now = Date.now()) {
  const map = store || DEFAULT_MEM_STORE;
  if (map.size > 4000) {
    for (const [k, v] of map.entries()) {
      if (now > v.resetAt) map.delete(k);
    }
  }
  const rec = map.get(bucketKey);
  if (!rec || now > rec.resetAt) {
    map.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, limit - 1), backend: 'memory' };
  }
  if (rec.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
      backend: 'memory',
    };
  }
  rec.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - rec.count), backend: 'memory' };
}

/**
 * Rate-limit phân tán dùng Firestore `server_rate_limits/{sha256(bucketKey)}`.
 * Chịu được cold-start & đa container trên Vercel; tự động fallback về RAM nếu
 * không có Admin DB hoặc Firestore gặp lỗi tạm thời.
 */
export async function checkDistributedRateLimit({
  db = null,
  bucketKey,
  limit,
  windowMs,
  now = Date.now(),
  memoryStore = DEFAULT_MEM_STORE,
}) {
  if (!db || typeof db.collection !== 'function' || typeof db.runTransaction !== 'function') {
    return checkMemoryRateLimit(memoryStore, bucketKey, limit, windowMs, now);
  }

  try {
    const docId = crypto.createHash('sha256').update(String(bucketKey)).digest('hex');
    const ref = db.collection('server_rate_limits').doc(docId);

    const outcome = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() || {} : null;
      const resetAt = Number(data?.resetAt || 0);
      const count = Number(data?.count || 0);

      if (!data || now > resetAt) {
        tx.set(ref, {
          count: 1,
          resetAt: now + windowMs,
          updatedAt: now,
        });
        return { allowed: true, remaining: Math.max(0, limit - 1), backend: 'firestore' };
      }

      if (count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)),
          backend: 'firestore',
        };
      }

      tx.update(ref, {
        count: count + 1,
        updatedAt: now,
      });
      return { allowed: true, remaining: Math.max(0, limit - (count + 1)), backend: 'firestore' };
    });

    return outcome;
  } catch {
    return checkMemoryRateLimit(memoryStore, bucketKey, limit, windowMs, now);
  }
}
