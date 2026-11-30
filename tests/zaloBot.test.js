import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  KNOWLEDGE_DOCS,
  searchKnowledgeBase,
  formatKnowledgeDocForZalo,
  getGuideImageForDoc,
  getKnowledgeDocById,
} from '../scripts/zalo-bot/knowledgeBase.mjs';
import {
  DEFAULT_FAQ_RULES,
  buildSystemPrompt,
  clearConversationHistory,
  decideBotReply,
  deliverGuidePhotos,
  detectAdminEscalation,
  extractZaloBotUpdate,
  getConversationHistory,
  sanitizeZaloReply,
  stripBotMentionPrefix,
} from '../scripts/zalo-bot/knowledge.mjs';
import webhookHandler from '../api/zalo-bot.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('ELEC AI Zalo Bot v2.0 — Grounded RAG & Core Engine', () => {
  beforeEach(() => {
    clearConversationHistory();
  });

  it('retrieves exact classroom approval guide (tab Học sinh -> Chờ duyệt vào lớp, NOT Cài đặt)', () => {
    const hits = searchKnowledgeBase('làm sao tắt tính năng duyệt thành viên khi học sinh tham gia lớp học?');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].doc.id).toBe('classroom-approval');

    const formatted = formatKnowledgeDocForZalo(hits[0].doc);
    expect(formatted).toContain('Chờ duyệt vào lớp');
    expect(formatted).toContain('Học sinh phải được duyệt mới vào lớp');
    expect(formatted).toContain('KHÔNG nằm trong tab "Cài đặt"');
  });

  it('retrieves accurate KB docs across all key ELEC AI domains', () => {
    const cases = [
      ['hướng dẫn liên kết giáo viên bộ môn gvbm', 'classroom-gvbm'],
      ['học sinh gửi đơn xin thi lại duyệt ở đâu', 'classroom-retry-request'],
      ['trộn đề từ file word xuất zip a4', 'exam-word-shuffle'],
      ['chấm phiếu trắc nghiệm giấy omr bằng camera', 'omr-paper-grading'],
      ['bật chế độ siêu chặt giám sát phòng thi live proctor', 'live-proctor-anticheat'],
      ['1 credit bằng bao nhiêu tiền nạp credit ai', 'credit-economics'],
      ['không nhận được mã otp xác thực email', 'account-login-otp'],
    ];

    for (const [query, expectedId] of cases) {
      const hits = searchKnowledgeBase(query, { limit: 3 });
      expect(hits[0]?.doc?.id, `Failed for query: ${query}`).toBe(expectedId);
    }
  });

  it('injects retrieved KB docs into system prompt with anti-hallucination rules', () => {
    const matches = searchKnowledgeBase('tắt duyệt thành viên vào lớp');
    const prompt = buildSystemPrompt(matches);
    expect(prompt).toContain('[TÀI LIỆU CHÍNH THỨC TRUY XUẤT CHO CÂU HỎI NÀY]');
    expect(prompt).toContain('Chờ duyệt vào lớp');
    expect(prompt).toContain('NGUYÊN TẮC CHỐNG ẢO GIÁC');
  });

  it('handles full upgraded command suite including !duyet, !proctor, !credit, !gvbm, !tim', async () => {
    const baseCfg = {
      replyModes: { commands: true, mentionOrCall: true, keywordSmart: true, aiFallbackOnQuestion: true },
      faqRules: DEFAULT_FAQ_RULES,
    };

    const rMenu = await decideBotReply({ text: '@Bot Elec AI !menu', isMentioned: true, botDisplayName: 'Bot Elec AI', config: baseCfg });
    expect(rMenu.shouldReply).toBe(true);
    expect(rMenu.mode).toBe('command');
    expect(rMenu.reply).toContain('!duyet');
    expect(rMenu.reply).toContain('!proctor');
    expect(rMenu.reply).toContain('!credit');

    const rDuyet = await decideBotReply({ text: '!duyet', config: baseCfg });
    expect(rDuyet.shouldReply).toBe(true);
    expect(rDuyet.reply).toContain('Chờ duyệt vào lớp');
    expect(rDuyet.reply).toContain('Duyệt tất cả');

    const rTim = await decideBotReply({ text: '!tim đơn xin thi lại', config: baseCfg });
    expect(rTim.shouldReply).toBe(true);
    expect(rTim.matchedDocs).toContain('classroom-retry-request');
    expect(rTim.reply).toContain('Đơn xin thi lại');

    const rCredit = await decideBotReply({ text: '!credit', config: baseCfg });
    expect(rCredit.shouldReply).toBe(true);
    expect(rCredit.reply).toContain('1.000 Credit');
    expect(rCredit.reply).toContain('hoàn lại 100%');
  });

  it('routes simple FAQ instantly but escalates nuanced/error questions to RAG AI instead of rigid canned reply', async () => {
    const baseCfg = {
      replyModes: { commands: true, mentionOrCall: true, keywordSmart: true, aiFallbackOnQuestion: true },
      faqRules: DEFAULT_FAQ_RULES,
    };
    const mockAi = vi.fn(async (q) => ({
      ok: true,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      reply: `Giải đáp chi tiết cho: ${q}`,
      matchedDocs: ['exam-word-shuffle'],
    }));

    // Câu hỏi đơn giản -> trả FAQ tức thì không tốn API AI
    const simpleRes = await decideBotReply({
      text: 'cách tắt duyệt thành viên vào lớp',
      config: baseCfg,
      aiClient: mockAi,
    });
    expect(simpleRes.mode).toBe('faq');
    expect(simpleRes.reply).toContain('Chờ duyệt vào lớp');
    expect(mockAi).not.toHaveBeenCalled();

    // Câu hỏi tình huống/lỗi chi tiết -> không bị FAQ cứng nuốt, chuyển sang AI có RAG
    const nuancedRes = await decideBotReply({
      text: 'tại sao khi trộn đề từ file word trên máy em lại bị lỗi công thức toán học?',
      config: baseCfg,
      aiClient: mockAi,
    });
    expect(nuancedRes.mode).toBe('ai');
    expect(nuancedRes.reason).toBe('ai-nuanced:tron-de-word');
    expect(mockAi).toHaveBeenCalledTimes(1);

    // Cảnh báo chuyển khoản luôn ưu tiên notifyAdmin = true
    const ckRes = await decideBotReply({
      text: 'em vừa chuyển khoản 999k rồi mà tại sao tài khoản vẫn chưa lên vip ạ?',
      config: baseCfg,
      aiClient: mockAi,
    });
    expect(ckRes.notifyAdmin).toBe(true);
    expect(ckRes.mode).toBe('faq');
  });

  it('maintains multi-turn conversation memory per sessionKey and resets on !reset', async () => {
    const baseCfg = {
      replyModes: { commands: true, mentionOrCall: true, keywordSmart: true, aiFallbackOnQuestion: true },
      faqRules: DEFAULT_FAQ_RULES,
    };
    const seenHistories = [];
    const mockAi = vi.fn(async (q, opts) => {
      seenHistories.push(opts.history || []);
      return {
        ok: true,
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        reply: `Trả lời cho "${q}"`,
        matchedDocs: ['classroom-create-and-join'],
      };
    });

    await decideBotReply({
      text: '!duyet',
      sessionKey: 'chat-1:user-1',
      config: baseCfg,
      aiClient: mockAi,
    });
    expect(getConversationHistory('chat-1:user-1').length).toBe(2);

    const followUp = await decideBotReply({
      text: 'còn đổi mã lớp thì vào chỗ nào?',
      sessionKey: 'chat-1:user-1',
      config: baseCfg,
      aiClient: mockAi,
    });
    expect(followUp.shouldReply).toBe(true);
    expect(followUp.mode).toBe('ai');
    expect(seenHistories[0].length).toBe(2);

    await decideBotReply({ text: '!reset', sessionKey: 'chat-1:user-1', config: baseCfg });
    expect(getConversationHistory('chat-1:user-1').length).toBe(0);
  });

  it('sanitizes accidental Markdown syntax into clean Zalo plain text while preserving URLs', () => {
    const dirty = '### **Hướng dẫn**\n- Xem tại [Video ELEC AI](https://www.youtube.com/watch?v=ng6c7RdvLqw)\n* Dùng `Ctrl+F5` để tải lại\n\n\nXong!';
    const clean = sanitizeZaloReply(dirty);
    expect(clean).not.toContain('**');
    expect(clean).not.toContain('###');
    expect(clean).not.toContain('`');
    expect(clean).toContain('Video ELEC AI (https://www.youtube.com/watch?v=ng6c7RdvLqw)');
    expect(clean).toContain('• Dùng Ctrl+F5 để tải lại');
  });

  it('extracts photo/attachment updates and triages receipts without text', async () => {
    const update = extractZaloBotUpdate({
      event_name: 'message.image.received',
      message: {
        message_id: 'img-101',
        chat: { id: 'c-99', chat_type: '1_1' },
        from: { id: 'u-1', display_name: 'Cô Lan' },
        photo: { url: 'https://example.com/receipt.jpg' },
      },
    });
    expect(update.hasAttachment).toBe(true);
    expect(update.attachmentType).toBe('photo');

    const decision = await decideBotReply({
      text: update.text,
      senderName: update.senderName,
      hasAttachment: update.hasAttachment,
      attachmentType: update.attachmentType,
      isGroup: update.isGroup,
      config: { faqRules: DEFAULT_FAQ_RULES },
    });
    expect(decision.shouldReply).toBe(true);
    expect(decision.mode).toBe('attachment');
    expect(decision.notifyAdmin).toBe(true);
    expect(decision.reply).toContain('ELECAI-XXXXXX');
  });

  it('ignores casual group chatter without spamming', async () => {
    const decision = await decideBotReply({
      text: 'Chào buổi sáng cả nhóm, chúc mọi người cuối tuần vui vẻ nhé!',
      isMentioned: false,
      config: {
        replyModes: { commands: true, mentionOrCall: true, keywordSmart: true, aiFallbackOnQuestion: true },
        faqRules: DEFAULT_FAQ_RULES,
      },
    });
    expect(decision.shouldReply).toBe(false);
    expect(decision.reason).toBe('casual-chat-ignored');
  });

  it('detects payment, account, and bug admin escalations accurately', () => {
    expect(detectAdminEscalation('em vừa ck 999k chưa lên pro')).toEqual({
      notifyAdmin: true,
      escalationType: 'payment',
    });
    expect(detectAdminEscalation('em chọn nhầm vai trò muốn đổi sang giáo viên')).toEqual({
      notifyAdmin: true,
      escalationType: 'account',
    });
    expect(detectAdminEscalation('mở web bị màn hình trắng báo lỗi 500')).toEqual({
      notifyAdmin: true,
      escalationType: 'bug',
    });
    expect(detectAdminEscalation('cách tạo lớp mới')).toEqual({
      notifyAdmin: false,
      escalationType: null,
    });
  });

  it('strips @Bot Elec AI prefix cleanly', () => {
    expect(stripBotMentionPrefix('@Bot Elec AI !duyet', 'Bot Elec AI')).toBe('!duyet');
    expect(stripBotMentionPrefix('@Trợ lý ELEC AI: làm sao trộn đề?', 'Bot Elec AI')).toBe('làm sao trộn đề?');
  });
});

describe('Vercel Webhook /api/zalo-bot', () => {
  it('returns v2.0 status metadata on GET and searches KB on POST search-kb', async () => {
    const resGet = createMockRes();
    await webhookHandler({ method: 'GET', headers: {} }, resGet);
    expect(resGet.statusCode).toBe(200);
    expect(resGet.body.ok).toBe(true);
    expect(resGet.body.version).toBe('2.0');
    expect(resGet.body.knowledgeDocsCount).toBe(KNOWLEDGE_DOCS.length);

    const resKb = createMockRes();
    await webhookHandler(
      { method: 'POST', headers: {}, body: { action: 'search-kb', query: 'tắt duyệt thành viên' } },
      resKb,
    );
    expect(resKb.statusCode).toBe(200);
    expect(resKb.body.results[0].id).toBe('classroom-approval');
  });

  it('simulates exact classroom approval question accurately via POST simulate', async () => {
    const res = createMockRes();
    await webhookHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          action: 'simulate',
          text: '@Bot Elec AI làm sao tắt tính năng duyệt thành viên vào lớp?',
          senderName: 'Thầy Hùng',
          resetHistory: true,
        },
      },
      res,
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.decision.shouldReply).toBe(true);
    expect(res.body.decision.reply).toContain('Chờ duyệt vào lớp');
    expect(res.body.decision.reply).toContain('Học sinh phải được duyệt mới vào lớp');
  });

  it('has valid non-empty steps and a generated PNG visual guide for every knowledge doc', () => {
    expect(KNOWLEDGE_DOCS.length).toBeGreaterThanOrEqual(16);
    for (const doc of KNOWLEDGE_DOCS) {
      expect(doc.id).toBeTruthy();
      expect(doc.title).toBeTruthy();
      expect(doc.steps.length).toBeGreaterThan(0);
      expect(getKnowledgeDocById(doc.id)).toBe(doc);

      const imgMeta = getGuideImageForDoc(doc.id);
      expect(imgMeta.url).toMatch(/\/guides\/[a-z0-9-]+\.png$/);

      const fileName = decodeURIComponent(imgMeta.url.split('/guides/')[1]);
      const pngPath = path.resolve(process.cwd(), 'scripts', 'zalo-bot', 'cloud', 'guides', fileName);
      expect(fs.existsSync(pngPath), `Missing guide PNG: ${pngPath}`).toBe(true);
      expect(fs.statSync(pngPath).size).toBeGreaterThan(20_000);
    }
  });

  it('auto-attaches multi-step real web screenshots and delivers privately to asker DM with group fallback', async () => {
    const baseCfg = {
      autoSendGuideImage: true,
      replyModes: { commands: true, mentionOrCall: true, keywordSmart: true, aiFallbackOnQuestion: true },
      faqRules: DEFAULT_FAQ_RULES,
    };

    const rDuyet = await decideBotReply({
      text: '@Bot Elec AI làm sao tắt duyệt thành viên vào lớp?',
      isMentioned: true,
      config: baseCfg,
    });
    expect(rDuyet.guideImages.length).toBe(2);
    expect(rDuyet.guideImages[0].isRealWebCapture).toBe(true);
    expect(rDuyet.guideImages[0].url).toContain('/guides/classroom-approval-step1.png');
    expect(rDuyet.guideImages[1].url).toContain('/guides/classroom-approval-step2.png');

    // Test gửi riêng vào DM (senderId) thành công -> không spam ảnh vào nhóm
    const dmCalls = [];
    const dmRes = await deliverGuidePhotos({
      token: 'tok',
      chatId: 'group-999',
      senderId: 'user-123',
      senderName: 'Cô Lan',
      isGroup: true,
      guideImages: rDuyet.guideImages,
      photoSender: async (t, targetId, url, cap) => {
        dmCalls.push({ targetId, url, cap });
      },
    });
    expect(dmRes.deliveredTo).toBe('dm');
    expect(dmRes.sentCount).toBe(2);
    expect(dmCalls.every((c) => c.targetId === 'user-123')).toBe(true);

    // Test nếu Zalo chặn DM -> tự fallback gửi vào nhóm để người hỏi vẫn có ảnh
    const fbCalls = [];
    const fbRes = await deliverGuidePhotos({
      token: 'tok',
      chatId: 'group-999',
      senderId: 'user-456',
      senderName: 'Thầy Nam',
      isGroup: true,
      guideImages: rDuyet.guideImages,
      photoSender: async (t, targetId, url) => {
        if (targetId === 'user-456') throw new Error('User has not started DM with bot');
        fbCalls.push({ targetId, url });
      },
    });
    expect(fbRes.deliveredTo).toBe('group_fallback');
    expect(fbRes.sentCount).toBe(2);
    expect(fbCalls.every((c) => c.targetId === 'group-999')).toBe(true);

    const rAnh = await decideBotReply({
      text: '@Bot Elec AI !anh giáo viên bộ môn',
      isMentioned: true,
      config: baseCfg,
    });
    expect(rAnh.shouldReply).toBe(true);
    expect(rAnh.guideImages.length).toBe(2);
    expect(rAnh.guideImages[0].url).toContain('/guides/classroom-gvbm-step1.png');

    const rMenu = await decideBotReply({ text: '!menu', config: baseCfg });
    expect(rMenu.guideImage).toBeNull();

    const rCk = await decideBotReply({ text: 'em vừa chuyển khoản 999k duyệt giúp', config: baseCfg });
    expect(rCk.notifyAdmin).toBe(true);
    expect(rCk.guideImage).toBeNull();
  });
});
