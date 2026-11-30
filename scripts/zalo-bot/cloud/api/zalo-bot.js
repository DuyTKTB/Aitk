/**
 * api/zalo-bot.js â€” Vercel Serverless Webhook v2.0 cho Bot Zalo Äá»™c Láº­p (Zalo Bot Platform)
 * -----------------------------------------------------------------------------------------
 * Cho phÃ©p Bot Zalo Ä‘á»™c láº­p (táº¡o tá»« https://bot.zaloplatforms.com) cháº¡y tá»± Ä‘á»™ng 24/7
 * ká»ƒ cáº£ khi táº¯t mÃ¡y tÃ­nh cÃ¡ nhÃ¢n, trang bá»‹:
 *  - RAG truy xuáº¥t tri thá»©c ELEC AI chuáº©n xÃ¡c tá»« mÃ£ nguá»“n (18 tÃ i liá»‡u chuyÃªn sÃ¢u)
 *  - Bá»™ nhá»› há»™i thoáº¡i Ä‘a lÆ°á»£t theo phiÃªn chat (Multi-turn Memory)
 *  - Chá»‘ng tráº£ lá»i trÃ¹ng khi Zalo retry webhook (Message Deduplication) + Cooldown chá»‘ng spam
 *  - Hiá»‡u á»©ng "Ä‘ang nháº­p..." (sendChatAction: typing) trÆ°á»›c khi AI pháº£n há»“i
 *  - Xá»­ lÃ½ cáº£ tin nháº¯n kÃ¨m áº£nh biÃªn lai / áº£nh lá»—i
 *  - Custom Metrics (@vercel/functions) theo dÃµi hiá»‡u nÄƒng & tá»· lá»‡ pháº£n há»“i
 *
 * Biáº¿n mÃ´i trÆ°á»ng trÃªn Vercel:
 *  - ZALO_BOT_TOKEN      : Token Bot tá»« Zalo Bot Creator (dáº¡ng 123456789:secret)
 *  - ZALO_WEBHOOK_SECRET : (TÃ¹y chá»n) Chuá»—i bÃ­ máº­t khá»›p vá»›i secret_token khi gá»i setWebhook
 */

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
  getAiKeyStats,
  getGuideImageForDoc,
  getZaloBotEnvConfig,
  searchKnowledgeBase,
  sendZaloBotMessage,
  sendZaloTypingAction,
} from '../lib/knowledge.mjs';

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

  const { botToken, webhookSecret } = getZaloBotEnvConfig();

  if (req.method === 'GET') {
    res.status(200).json({
      ok: true,
      version: '2.0',
      service: 'ELEC AI Zalo Bot Webhook',
      hasBotToken: Boolean(botToken),
      hasWebhookSecret: Boolean(webhookSecret),
      targetGroupUrl: TARGET_ZALO_GROUP_URL,
      knowledgeDocsCount: KNOWLEDGE_DOCS.length,
      faqRulesCount: DEFAULT_FAQ_RULES.length,
      aiKeys: getAiKeyStats(),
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
    const startedAt = performance.now();
    const baseUrl = resolvePublicBaseUrl(req);
    const text = String(body.text || '').trim();
    const senderName = String(body.senderName || 'Tháº§y/CÃ´ Demo').trim();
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
      res.status(500).json({ ok: false, error: err?.message || 'Lá»—i giáº£ láº­p pháº£n há»“i' });
    }
    return;
  }

  if (webhookSecret) {
    const incomingSecret = String(
      req.headers?.['x-bot-api-secret-token'] || req.headers?.['X-Bot-Api-Secret-Token'] || '',
    ).trim();
    if (incomingSecret !== webhookSecret) {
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
      error: 'ChÆ°a cáº¥u hÃ¬nh ZALO_BOT_TOKEN trong biáº¿n mÃ´i trÆ°á»ng mÃ¡y chá»§',
    });
    return;
  }

  const trimmedCmd = update.text.trim().toLowerCase();
  if (trimmedCmd === '!idnhom' || trimmedCmd === '/idnhom') {
    await sendZaloBotMessage(
      botToken,
      update.chatId,
      `ðŸ†” Chat ID hiá»‡n táº¡i: ${update.chatId}\nðŸ“Œ Loáº¡i há»™i thoáº¡i: ${update.isGroup ? 'NhÃ³m chat' : 'Nháº¯n riÃªng 1-1'}\nâ˜ï¸ Cháº¿ Ä‘á»™ cháº¡y: Webhook 24/7 (Vercel Â· v2.0 RAG)`,
    );
    metric('zalo_bot.webhook.handled', 1, { outcome: 'replied', mode: 'command' });
    metric('zalo_bot.webhook.duration_ms', Math.round(performance.now() - startedAt), { outcome: 'replied' });
    res.status(200).json({ ok: true, replied: true, mode: 'command', reason: 'command:!idnhom', chatId: update.chatId });
    return;
  }

  const sessionKey = `${update.chatId}:${update.senderId || update.senderName}`;
  const isCommand = /^[!/]/.test(update.text.trim());

  try {
    // Gá»­i hiá»‡u á»©ng "Ä‘ang nháº­p..." trÆ°á»›c khi cháº¡y RAG/AI
    void sendZaloTypingAction(botToken, update.chatId);

    const publicBaseUrl = resolvePublicBaseUrl(req);
    const decision = await decideBotReply({
      text: update.text,
      senderName: update.senderName,
      // TrÃªn Zalo Bot Platform, trong nhÃ³m Bot chá»‰ nháº­n tin khi Ä‘Æ°á»£c @tag hoáº·c Reply nÃªn isMentioned = true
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

      // Æ¯u tiÃªn gá»­i bá»™ áº£nh chá»¥p web khoanh trÃ²n Ä‘á» RIÃŠNG qua tÃ i khoáº£n (DM) ngÆ°á»i há»i trÆ°á»›c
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
        groupReplyText += `\n\n[Em Ä‘Ã£ gá»­i riÃªng bá»™ ${photoDelivery.sentCount} áº£nh chá»¥p mÃ n hÃ¬nh web ELEC AI (khoanh trÃ²n Ä‘á» tá»«ng bÆ°á»›c) vÃ o tin nháº¯n cÃ¡ nhÃ¢n cá»§a ${update.senderName} Ä‘á»ƒ trÃ¡nh lÃ m trÃ´i nhÃ³m áº¡!]`;
      } else if (update.isGroup && photoDelivery.deliveredTo === 'group_fallback' && photoDelivery.sentCount > 0) {
        groupReplyText += `\n\n(Do Zalo chÆ°a má»Ÿ quyá»n Bot nháº¯n riÃªng tá»›i tÃ i khoáº£n cá»§a ${update.senderName}, em gá»­i táº¡m bá»™ ${photoDelivery.sentCount} áº£nh khoanh trÃ²n ngay táº¡i nhÃ³m áº¡ â€” Tháº§y/CÃ´ báº¥m vÃ o tÃªn Bot Elec AI nháº¯n 1 chá»¯ Ä‘á»ƒ cÃ¡c láº§n sau em gá»­i áº£nh riÃªng vÃ o tin nháº¯n cÃ¡ nhÃ¢n nhÃ©!)`;
      }

      await sendZaloBotMessage(botToken, update.chatId, groupReplyText);

      // Náº¿u Ä‘ang chat riÃªng 1-1 (hoáº·c nhÃ³m chÆ°a cÃ³ senderId), gá»­i tiáº¿p áº£nh ngay sau tin nháº¯n chá»¯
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
      error: err?.message || 'Lá»—i xá»­ lÃ½ webhook Zalo Bot',
    });
  }
}

