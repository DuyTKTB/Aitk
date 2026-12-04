/**
 * api/zalo-bot.js — Vercel Serverless Webhook v2.0 cho Bot Zalo Độc Lập (Zalo Bot Platform)
 * -----------------------------------------------------------------------------------------
 * Cho phép Bot Zalo độc lập (tạo từ https://bot.zaloplatforms.com) chạy tự động 24/7
 * kể cả khi tắt máy tính cá nhân, trang bị:
 *  - RAG truy xuất tri thức ELEC AI chuẩn xác từ mã nguồn (18 tài liệu chuyên sâu)
 *  - Bộ nhớ hội thoại đa lượt theo phiên chat (Multi-turn Memory)
 *  - Chống trả lời trùng khi Zalo retry webhook (Message Deduplication) + Cooldown chống spam
 *  - Hiệu ứng "đang nhập..." (sendChatAction: typing) trước khi AI phản hồi
 *  - Xử lý cả tin nhắn kèm ảnh biên lai / ảnh lỗi
 *  - Custom Metrics (@vercel/functions) theo dõi hiệu năng & tỷ lệ phản hồi
 *
 * Biến môi trường trên Vercel:
 *  - ZALO_BOT_TOKEN      : Token Bot từ Zalo Bot Creator (dạng 123456789:secret)
 *  - ZALO_WEBHOOK_SECRET : (Tùy chọn) Chuỗi bí mật khớp với secret_token khi gọi setWebhook
 */

import crypto from 'node:crypto';
import { metric } from '@vercel/functions';
import {
  DEFAULT_CLOUD_BASE_URL,
  DEFAULT_FAQ_RULES,
  KNOWLEDGE_DOCS,
  TARGET_ZALO_GROUP_URL,
  clearConversationHistory,
  decideBotReply,
  deliverGuidePhotos,
  extractZaloBotUpdate,
  getGuideImageForDoc,
  getZaloBotEnvConfig,
  searchKnowledgeBase,
  sendZaloBotMessage,
  sendZaloTypingAction,
} from '../scripts/zalo-bot/knowledge.mjs';

function timingSafeMatch(a, b) {
  const ab = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ab.length === 0 || ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function resolvePublicBaseUrl(req) {
  const fromEnv = String(process.env.ZALO_BOT_PUBLIC_BASE_URL || '').trim();
  if (/^https:\/\/.+/i.test(fromEnv)) return fromEnv.replace(/\/+$/, '');
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').trim();
  if (host && !/^(localhost|127\.0\.0\.1)/i.test(host)) {
    return `https://${host}`;
  }
  return DEFAULT_CLOUD_BASE_URL;
}

const DEDUP_TTL_MS = 5 * 60 * 1000;
const DEDUP_MAX_SIZE = 400;
const processedWebhookMsgs = new Map();
const userBurstCooldown = new Map();
const WEBHOOK_COOLDOWN_MS = 3500;

function markWebhookMessageOnce(messageId) {
  if (!messageId) return true;
  const now = Date.now();
  for (const [id, ts] of processedWebhookMsgs.entries()) {
    if (now - ts > DEDUP_TTL_MS) processedWebhookMsgs.delete(id);
  }
  if (processedWebhookMsgs.has(messageId)) return false;
  processedWebhookMsgs.set(messageId, now);
  while (processedWebhookMsgs.size > DEDUP_MAX_SIZE) {
    const oldest = processedWebhookMsgs.keys().next().value;
    if (!oldest) break;
    processedWebhookMsgs.delete(oldest);
  }
  return true;
}

function isWithinBurstCooldown(key) {
  if (!key) return false;
  const now = Date.now();
  const prev = userBurstCooldown.get(key) || 0;
  if (now - prev < WEBHOOK_COOLDOWN_MS) return true;
  userBurstCooldown.set(key, now);
  if (userBurstCooldown.size > 400) {
    const oldest = userBurstCooldown.keys().next().value;
    if (oldest) userBurstCooldown.delete(oldest);
  }
  return false;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.status(200).json({ ok: true });
    return;
  }

  const envCfg = getZaloBotEnvConfig();
  const botToken = String(process.env.ZALO_BOT_TOKEN || envCfg.botToken || '').trim();
  const webhookSecret = String(process.env.ZALO_WEBHOOK_SECRET || envCfg.webhookSecret || '').trim();

  if (req.method === 'GET') {
    res.status(200).json({
      ok: true,
      version: '2.0',
      service: 'ELEC AI Zalo Bot Webhook',
      targetGroupUrl: TARGET_ZALO_GROUP_URL,
      knowledgeDocsCount: KNOWLEDGE_DOCS.length,
      faqRulesCount: DEFAULT_FAQ_RULES.length,
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON body' });
      return;
    }
  }

  if (body?.action === 'search-kb' || body?.action === 'list-kb') {
    const baseUrl = resolvePublicBaseUrl(req);
    const q = String(body.query || body.q || '').trim();
    if (!q || body?.action === 'list-kb') {
      res.status(200).json({
        ok: true,
        query: '',
        totalDocs: KNOWLEDGE_DOCS.length,
        results: KNOWLEDGE_DOCS.map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          command: d.command || '',
          score: null,
          matchedTriggers: [],
          summary: d.summary,
          guideImageUrl: getGuideImageForDoc(d.id, baseUrl)?.url || null,
        })),
      });
      return;
    }
    const hits = searchKnowledgeBase(q, { limit: Number(body.limit) || 6, minScore: 1.5 });
    res.status(200).json({
      ok: true,
      query: q,
      totalDocs: KNOWLEDGE_DOCS.length,
      results: hits.map((h) => ({
        id: h.doc.id,
        title: h.doc.title,
        category: h.doc.category,
        command: h.doc.command || '',
        score: h.score,
        matchedTriggers: h.matchedTriggers,
        summary: h.doc.summary,
        guideImageUrl: getGuideImageForDoc(h.doc.id, baseUrl)?.url || null,
      })),
    });
    return;
  }

  if (body?.action === 'simulate') {
    // Trên Vercel production: bắt buộc kiểm tra secret để tránh bị lợi dụng đốt quota AI
    if (process.env.VERCEL) {
      const incomingSecret = String(
        req.headers?.['x-bot-api-secret-token'] || req.headers?.['X-Bot-Api-Secret-Token'] || '',
      ).trim();
      if (!webhookSecret || !timingSafeMatch(incomingSecret, webhookSecret)) {
        res.status(403).json({ ok: false, error: 'Forbidden: simulate requires valid webhook secret token' });
        return;
      }
    }
    const startedAt = performance.now();
    const baseUrl = resolvePublicBaseUrl(req);
    const text = String(body.text || '').trim();
    const senderName = String(body.senderName || 'Thầy/Cô Demo').trim();
    const sessionKey = String(body.sessionKey || 'webhook-sim').trim();
    if (body.resetHistory) {
      clearConversationHistory(sessionKey);
    }
    try {
      const decision = await decideBotReply({
        text,
        senderName,
        isMentioned: body.isMentioned !== false,
        botDisplayName: 'Bot Elec AI',
        sessionKey,
        hasAttachment: Boolean(body.hasAttachment),
        attachmentType: String(body.attachmentType || ''),
        isGroup: Boolean(body.isGroup),
        publicBaseUrl: baseUrl,
        config: {
          autoSendGuideImage: true,
          replyModes: {
            commands: true,
            mentionOrCall: true,
            keywordSmart: true,
            aiFallbackOnQuestion: true,
          },
          faqRules: DEFAULT_FAQ_RULES,
        },
      });
      res.status(200).json({
        ok: true,
        latencyMs: Math.round(performance.now() - startedAt),
        decision,
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || 'Lỗi giả lập phản hồi' });
    }
    return;
  }

  if (webhookSecret || process.env.VERCEL) {
    const incomingSecret = String(
      req.headers?.['x-bot-api-secret-token'] || req.headers?.['X-Bot-Api-Secret-Token'] || '',
    ).trim();
    if (!webhookSecret || !timingSafeMatch(incomingSecret, webhookSecret)) {
      metric('zalo_bot.webhook.handled', 1, { outcome: 'forbidden', mode: 'none' });
      res.status(403).json({ ok: false, error: 'Invalid webhook secret token' });
      return;
    }
  }

  const startedAt = performance.now();
  const update = extractZaloBotUpdate(body);
  if (!update || !update.chatId || (!update.text && !update.hasAttachment) || update.isBotSender) {
    res.status(200).json({ ok: true, ignored: true, reason: 'non-text-or-empty-update' });
    return;
  }

  if (update.eventName && !/message/i.test(update.eventName)) {
    res.status(200).json({ ok: true, ignored: true, reason: `event:${update.eventName}` });
    return;
  }

  if (!markWebhookMessageOnce(update.messageId)) {
    metric('zalo_bot.webhook.handled', 1, { outcome: 'duplicate', mode: 'none' });
    res.status(200).json({ ok: true, ignored: true, reason: 'duplicate-message-id' });
    return;
  }

  if (!botToken) {
    metric('zalo_bot.webhook.handled', 1, { outcome: 'misconfigured', mode: 'none' });
    res.status(503).json({
      ok: false,
      error: 'Chưa cấu hình ZALO_BOT_TOKEN trong biến môi trường máy chủ',
    });
    return;
  }

  const trimmedCmd = update.text.trim().toLowerCase();
  if (trimmedCmd === '!idnhom' || trimmedCmd === '/idnhom') {
    await sendZaloBotMessage(
      botToken,
      update.chatId,
      [
        'ELEC AI · THÔNG TIN KÊNH KẾT NỐI',
        '────────────────────────',
        `• Chat ID: ${update.chatId}`,
        `• Loại hội thoại: ${update.isGroup ? 'Nhóm chat' : 'Tin nhắn riêng 1-1'}`,
        '• Chế độ vận hành: Webhook Cloud 24/7 (Vercel · v2.0 RAG)',
      ].join('\n'),
    );
    metric('zalo_bot.webhook.handled', 1, { outcome: 'replied', mode: 'command' });
    metric('zalo_bot.webhook.duration_ms', Math.round(performance.now() - startedAt), { outcome: 'replied' });
    res.status(200).json({ ok: true, replied: true, mode: 'command', reason: 'command:!idnhom', chatId: update.chatId });
    return;
  }

  const sessionKey = `${update.chatId}:${update.senderId || update.senderName}`;
  const isCommand = /^[!/]/.test(update.text.trim());

  try {
    // Gửi hiệu ứng "đang nhập..." trước khi chạy RAG/AI
    void sendZaloTypingAction(botToken, update.chatId);

    const publicBaseUrl = resolvePublicBaseUrl(req);
    const decision = await decideBotReply({
      text: update.text,
      senderName: update.senderName,
      // Trên Zalo Bot Platform, trong nhóm Bot chỉ nhận tin khi được @tag hoặc Reply nên isMentioned = true
      isMentioned: true,
      botDisplayName: 'Bot Elec AI',
      sessionKey,
      hasAttachment: update.hasAttachment,
      attachmentType: update.attachmentType,
      isGroup: update.isGroup,
      publicBaseUrl,
      config: {
        autoSendGuideImage: true,
        replyModes: {
          commands: true,
          mentionOrCall: true,
          keywordSmart: true,
          aiFallbackOnQuestion: true,
        },
        faqRules: DEFAULT_FAQ_RULES,
      },
    });

    let photoDelivery = { deliveredTo: 'none', sentCount: 0, dmError: null };

    if (decision.shouldReply && decision.reply) {
      if (!isCommand && !decision.notifyAdmin && isWithinBurstCooldown(sessionKey)) {
        metric('zalo_bot.webhook.handled', 1, { outcome: 'cooldown', mode: decision.mode || 'none' });
        res.status(200).json({
          ok: true,
          replied: false,
          ignored: true,
          reason: 'burst-cooldown',
          chatId: update.chatId,
        });
        return;
      }

      const imgs = Array.isArray(decision.guideImages) && decision.guideImages.length
        ? decision.guideImages
        : decision.guideImage?.url
          ? [decision.guideImage]
          : [];

      // Ưu tiên gửi bộ ảnh chụp web khoanh tròn đỏ RIÊNG qua tài khoản (DM) người hỏi trước
      if (imgs.length > 0 && update.isGroup && update.senderId) {
        photoDelivery = await deliverGuidePhotos({
          token: botToken,
          chatId: update.chatId,
          senderId: update.senderId,
          senderName: update.senderName,
          isGroup: true,
          guideImages: imgs,
        });
      }

      let groupReplyText = decision.reply;
      if (update.isGroup && photoDelivery.deliveredTo === 'dm' && photoDelivery.sentCount > 0) {
        groupReplyText += `\n\n[Đã gửi riêng bộ ${photoDelivery.sentCount} ảnh hướng dẫn khoanh đỏ từng bước vào tin nhắn cá nhân của ${update.senderName} để giữ nhóm gọn gàng.]`;
      } else if (update.isGroup && photoDelivery.deliveredTo === 'group_fallback' && photoDelivery.sentCount > 0) {
        groupReplyText += `\n\n[Do Zalo chưa mở quyền nhắn riêng tới tài khoản của ${update.senderName}, Bot gửi tạm bộ ${photoDelivery.sentCount} ảnh khoanh đỏ ngay tại nhóm. Thầy/Cô bấm vào Bot Elec AI nhắn "hi" để các lần sau nhận ảnh trực tiếp trong hộp thư riêng.]`;
      }

      await sendZaloBotMessage(botToken, update.chatId, groupReplyText);

      // Nếu đang chat riêng 1-1 (hoặc nhóm chưa có senderId), gửi tiếp ảnh ngay sau tin nhắn chữ
      if (imgs.length > 0 && (!update.isGroup || !update.senderId)) {
        photoDelivery = await deliverGuidePhotos({
          token: botToken,
          chatId: update.chatId,
          senderId: update.senderId,
          senderName: update.senderName,
          isGroup: update.isGroup,
          guideImages: imgs,
        });
      }

      metric('zalo_bot.webhook.handled', 1, {
        outcome: 'replied',
        mode: decision.mode || 'unknown',
        provider: decision.provider || 'local',
        photo: photoDelivery.deliveredTo || 'none',
      });
    } else {
      metric('zalo_bot.webhook.handled', 1, { outcome: 'ignored', mode: 'none' });
    }

    metric('zalo_bot.webhook.duration_ms', Math.round(performance.now() - startedAt), {
      outcome: decision.shouldReply ? 'replied' : 'ignored',
    });

    res.status(200).json({
      ok: true,
      replied: Boolean(decision.shouldReply && decision.reply),
      photoSent: photoDelivery.sentCount > 0,
      photoSentCount: photoDelivery.sentCount,
      photoDeliveredTo: photoDelivery.deliveredTo,
      guideImages: (decision.guideImages || []).map((x) => x.url),
      guideImageUrl: decision.guideImage?.url || null,
      photoError: photoDelivery.dmError || photoDelivery.groupError || null,
      mode: decision.mode,
      reason: decision.reason,
      provider: decision.provider || null,
      model: decision.model || null,
      matchedDocs: decision.matchedDocs || [],
      notifyAdmin: Boolean(decision.notifyAdmin),
      escalationType: decision.escalationType || null,
      chatId: update.chatId,
      chatType: update.chatType,
    });
  } catch (err) {
    metric('zalo_bot.webhook.handled', 1, { outcome: 'error', mode: 'none' });
    metric('zalo_bot.webhook.duration_ms', Math.round(performance.now() - startedAt), { outcome: 'error' });
    res.status(500).json({
      ok: false,
      error: err?.message || 'Lỗi xử lý webhook Zalo Bot',
    });
  }
}
