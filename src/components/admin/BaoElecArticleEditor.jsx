/* ============================================================
   BaoElecArticleEditor.jsx — Trình Soạn Thảo Báo Chí & Đề Án ĐH Chuyên Nghiệp
   ------------------------------------------------------------
   • 5 phân khu chỉnh sửa toàn diện:
     1) Soạn thảo trực quan (WYSIWYG nâng cao + màu chữ + YouTube + Ảnh + Callout)
     2) 4 Ô KPI & Bảng Điểm Chuẩn Ngành (Table Builder + Paste từ Excel/Sheets)
     3) FAQ Hỏi-Đáp & Hồ sơ Sidebar bên phải bài viết
     4) Tối ưu SEO, URL Slug & Bảng kiểm chất lượng 6 tiêu chí
     5) Mã HTML gốc đồng bộ 2 chiều
   • Tích hợp Trợ lý AI ELEC AI (viết đề án, tóm tắt TL;DR, sinh SEO, tạo FAQ)
   • Tự động lưu bản nháp cục bộ (Autosave) & Live Preview 3 cột Desktop/Tablet/Mobile
   ============================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BAOELEC_CATEGORIES,
  buildFaqSectionHtml,
  buildScoreTableHtml,
  clearLocalCmsDraft,
  formatVnDateTime,
  loadLocalCmsDraft,
  measureArticleStats,
  resolveBaoElecMediaUrl,
  saveLocalCmsDraft,
  slugifyVietnamese,
  toDatetimeLocalValue,
} from '../../lib/baoelecCmsService.js';
import { sanitizeHtml } from '../../lib/htmlSanitizer.js';
import { fileToCompressedDataUrl } from '../../lib/imageUtils.js';
import { Modal, useToast } from './AdminUI.jsx';

const QUICK_BLOCKS = {
  tldr: `<div class="post-tldr"><h3>Tóm tắt nhanh cho sĩ tử 2026</h3><ul><li><strong>Điểm nhấn chính:</strong> Ghi chú thông tin quan trọng nhất tại đây.</li><li><strong>Tổ hợp trọng tâm:</strong> A00, A01, B00, D07.</li><li><strong>Lưu ý xét tuyển:</strong> Theo dõi mốc thời gian chính thức.</li></ul></div><p></p>`,
  calloutInfo: `<div style="margin:14px 0;padding:14px 16px;border-radius:14px;background:rgba(37,99,235,0.08);border:1px solid rgba(37,99,235,0.24);"><strong>💡 Lưu ý quan trọng từ Ban biên tập:</strong><p style="margin:6px 0 0;">Nhập kinh nghiệm thực chiến hoặc quy định quy đổi chứng chỉ ngoại ngữ tại đây.</p></div><p></p>`,
  calloutWarn: `<div style="margin:14px 0;padding:14px 16px;border-radius:14px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);"><strong>⚠️ Sai lầm thí sinh hay gặp:</strong><p style="margin:6px 0 0;">Kiểm tra kỹ điều kiện sơ tuyển, ngưỡng đảm bảo chất lượng đầu vào và thứ tự nguyện vọng.</p></div><p></p>`,
  compare2Col: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:14px 0;"><div style="padding:14px;border-radius:14px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.22);"><strong>✅ Điểm mạnh nổi bật</strong><ul style="margin:8px 0 0;padding-left:18px;"><li>Chất lượng đào tạo top đầu</li><li>Cơ hội học bổng &amp; việc làm cao</li></ul></div><div style="padding:14px;border-radius:14px;background:rgba(37,99,235,0.07);border:1px solid rgba(37,99,235,0.2);"><strong>📌 Điều cần lưu ý</strong><ul style="margin:8px 0 0;padding-left:18px;"><li>Mức độ cạnh tranh cao nhóm ngành hot</li><li>Cần ôn chắc nền tảng THPTQG / ĐGNL</li></ul></div></div><p></p>`,
  cta: `<div class="post-cta"><div class="post-cta-content"><h3>Đo độ vừa sức vào trường cùng ELEC AI</h3><p>Đối chiếu điểm thi thử THPTQG, HSA, TSA, V-ACT với mục tiêu nguyện vọng 2026.</p></div><a href="https://www.elecai.id.vn/#admission" class="post-cta-btn">Kiểm tra ngay →</a></div><p></p>`,
};

function parseYoutubeEmbedUrl(rawUrl = '') {
  const s = String(rawUrl || '').trim();
  const m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : '';
}

function parseExcelPasteText(text = '') {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cols = line.includes('\t') ? line.split('\t') : line.split(',');
      if (cols.length >= 4) {
        return {
          majorCode: cols[0]?.trim() || '—',
          majorName: cols[1]?.trim() || '',
          blocks: cols[2]?.trim() || '',
          score: cols[3]?.trim() || '',
          note: cols[4]?.trim() || '',
        };
      }
      if (cols.length === 3) {
        return {
          majorCode: '—',
          majorName: cols[0]?.trim() || '',
          blocks: cols[1]?.trim() || '',
          score: cols[2]?.trim() || '',
          note: '',
        };
      }
      return {
        majorCode: '—',
        majorName: cols[0]?.trim() || '',
        blocks: 'A00, A01',
        score: cols[1]?.trim() || '',
        note: '',
      };
    });
}

export default function BaoElecArticleEditor({
  draft,
  setDraft,
  universities = [],
  campusCovers = [],
  saving = false,
  onSave,
  onBack,
}) {
  const toast = useToast();
  const [studioTab, setStudioTab] = useState('prose'); // prose | kpi-table | faq-sidebar | seo | html
  const [viewLayout, setViewLayout] = useState('split'); // editor | split | preview
  const [previewDevice, setPreviewDevice] = useState('desktop'); // desktop | tablet | mobile
  const [slugLocked, setSlugLocked] = useState(() => Boolean(draft?.previousSlug || draft?.kind === 'university'));
  const [tagDraft, setTagDraft] = useState('');
  const [textColor, setTextColor] = useState('#1d4ed8');
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryQuery, setGalleryQuery] = useState('');
  const [excelPasteOpen, setExcelPasteOpen] = useState(false);
  const [excelPasteText, setExcelPasteText] = useState('');
  const [autosaveTime, setAutosaveTime] = useState(null);
  const [restorableDraft, setRestorableDraft] = useState(null);

  const rteRef = useRef(null);
  const bodyImgInputRef = useRef(null);
  const coverImgInputRef = useRef(null);

  const draftStorageKey = useMemo(
    () => (draft ? `${draft.kind}:${draft.previousSlug || draft.id || 'new'}` : ''),
    [draft?.kind, draft?.previousSlug, draft?.id] // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* Kiểm tra xem có bản nháp cục bộ chưa lưu mới hơn hay không */
  useEffect(() => {
    if (!draftStorageKey) return;
    const saved = loadLocalCmsDraft(draftStorageKey);
    if (saved?.draft && saved.savedAtMs) {
      setRestorableDraft(saved);
    } else {
      setRestorableDraft(null);
    }
  }, [draftStorageKey]);

  /* Tự động lưu nháp cục bộ sau mỗi 1.2 giây */
  useEffect(() => {
    if (!draft || !draftStorageKey) return undefined;
    const t = setTimeout(() => {
      saveLocalCmsDraft(draftStorageKey, draft);
      setAutosaveTime(Date.now());
    }, 1200);
    return () => clearTimeout(t);
  }, [draft, draftStorageKey]);

  /* Đồng bộ nội dung vào khung WYSIWYG khi chuyển tab hoặc nạp bài mới */
  useEffect(() => {
    if (studioTab === 'prose' && rteRef.current) {
      if (rteRef.current.innerHTML !== (draft?.contentHtml || '')) {
        rteRef.current.innerHTML = draft?.contentHtml || '';
      }
    }
  }, [draft?.key, studioTab]); // eslint-disable-line react-hooks/exhaustive-deps

  const syncProseToDraft = useCallback(() => {
    if (rteRef.current) {
      const html = rteRef.current.innerHTML;
      setDraft((d) => (d ? { ...d, contentHtml: html } : d));
      return html;
    }
    return draft?.contentHtml || '';
  }, [setDraft, draft?.contentHtml]);

  const execRte = (cmd, val = null) => {
    if (studioTab !== 'prose' || !rteRef.current) return;
    rteRef.current.focus();
    document.execCommand(cmd, false, val);
    syncProseToDraft();
  };

  const insertHtmlIntoBody = (htmlBlock) => {
    if (studioTab === 'prose' && rteRef.current) {
      rteRef.current.focus();
      document.execCommand('insertHTML', false, htmlBlock);
      syncProseToDraft();
    } else {
      setDraft((d) => (d ? { ...d, contentHtml: `${d.contentHtml || ''}\n${htmlBlock}` } : d));
    }
  };

  /* Phím tắt Ctrl+S lưu nhanh */
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const latest = studioTab === 'prose' && rteRef.current ? rteRef.current.innerHTML : draft?.contentHtml;
        onSave?.(draft?.status || 'published', latest, () => clearLocalCmsDraft(draftStorageKey));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, studioTab, onSave, draftStorageKey]);

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, { maxW: 1280, quality: 0.8 });
      setDraft((d) => (d ? { ...d, coverImage: dataUrl } : d));
      toast.success('Đã tải & tối ưu ảnh bìa.');
    } catch (err) {
      toast.error(err?.message || 'Không đọc được ảnh.');
    }
  };

  const handleUploadBodyImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const caption = window.prompt('Nhập chú thích dưới ảnh (có thể để trống):', '') || '';
    try {
      const dataUrl = await fileToCompressedDataUrl(file, { maxW: 1100, quality: 0.8 });
      const fig = `<figure style="margin:18px 0;text-align:center;"><img src="${dataUrl}" alt="${caption || 'Ảnh minh họa'}" style="width:100%;border-radius:14px;display:block;" />${caption ? `<figcaption style="margin-top:8px;font-size:0.82rem;color:#64748b;font-style:italic;">${caption}</figcaption>` : ''}</figure><p></p>`;
      insertHtmlIntoBody(fig);
      toast.success('Đã chèn ảnh vào bài viết.');
    } catch (err) {
      toast.error(err?.message || 'Không tải được ảnh.');
    }
  };

  const handleInsertBodyImageUrl = () => {
    const url = window.prompt('Dán đường dẫn ảnh (URL):', 'https://');
    if (!url || url === 'https://') return;
    const caption = window.prompt('Nhập chú thích ảnh (tùy chọn):', '') || '';
    const safeUrl = url.trim().replace(/"/g, '&quot;');
    insertHtmlIntoBody(`<figure style="margin:18px 0;text-align:center;"><img src="${safeUrl}" alt="${caption || 'Minh họa'}" style="width:100%;border-radius:14px;display:block;" />${caption ? `<figcaption style="margin-top:8px;font-size:0.82rem;color:#64748b;font-style:italic;">${caption}</figcaption>` : ''}</figure><p></p>`);
  };

  const handleInsertYoutube = () => {
    const raw = window.prompt('Dán link video YouTube (watch?v=... hoặc youtu.be/...):', '');
    if (!raw) return;
    const embed = parseYoutubeEmbedUrl(raw);
    const vidMatch = embed.match(/\/embed\/([A-Za-z0-9_-]+)/);
    if (!embed || !vidMatch) {
      toast.error('Link YouTube chưa hợp lệ.');
      return;
    }
    const vid = vidMatch[1];
    insertHtmlIntoBody(`<div style="margin:18px 0;border-radius:16px;overflow:hidden;border:1px solid rgba(37,99,235,0.2);background:#0f172a;"><a href="https://www.youtube.com/watch?v=${vid}" target="_blank" rel="noopener noreferrer" style="display:block;position:relative;text-decoration:none;color:#ffffff;"><img src="https://img.youtube.com/vi/${vid}/hqdefault.jpg" alt="Video YouTube" style="width:100%;max-height:360px;object-fit:cover;display:block;opacity:0.88;" /><div style="padding:12px 16px;font-weight:700;font-size:0.9rem;">▶ Xem video hướng dẫn trên YouTube</div></a></div><p></p>`);
    toast.success('Đã chèn thẻ Video YouTube vào bài viết.');
  };

  const handleInsertLink = () => {
    const url = window.prompt('Nhập liên kết (URL):', 'https://www.elecai.id.vn/');
    if (!url) return;
    execRte('createLink', url.trim());
  };

  /* ── Đồng bộ Bảng điểm chuẩn từ Table Builder vào bài viết ── */
  const applyScoreTableToArticle = () => {
    const tableHtml = buildScoreTableHtml(draft.scoreTableRows || []);
    if (!tableHtml) {
      toast.error('Bảng điểm chuẩn đang trống, hãy thêm ít nhất 1 ngành.');
      return;
    }
    const wrapper = document.createElement('div');
    wrapper.innerHTML = draft.contentHtml || '';
    const existingTableWrap = wrapper.querySelector('.post-table-wrapper');
    if (existingTableWrap) {
      existingTableWrap.outerHTML = tableHtml;
    } else {
      wrapper.insertAdjacentHTML('beforeend', `<h2>Bảng ngành đào tạo &amp; Điểm chuẩn tham khảo</h2>${tableHtml}<p></p>`);
    }
    const nextHtml = wrapper.innerHTML;
    setDraft((d) => ({ ...d, contentHtml: nextHtml }));
    if (rteRef.current) rteRef.current.innerHTML = nextHtml;
    toast.success('Đã đồng bộ Bảng điểm chuẩn vào bài viết!');
  };

  /* ── Đồng bộ FAQ Accordion từ FAQ Builder vào bài viết ── */
  const applyFaqsToArticle = () => {
    const faqHtml = buildFaqSectionHtml(draft.faqs || []);
    if (!faqHtml) {
      toast.error('Chưa có câu hỏi FAQ nào.');
      return;
    }
    const wrapper = document.createElement('div');
    wrapper.innerHTML = draft.contentHtml || '';
    const existingList = wrapper.querySelector('.faq-list');
    const existingHeading = wrapper.querySelector('#faq');
    if (existingList) {
      if (existingHeading) existingHeading.remove();
      existingList.outerHTML = faqHtml;
    } else {
      wrapper.insertAdjacentHTML('beforeend', `${faqHtml}<p></p>`);
    }
    const nextHtml = wrapper.innerHTML;
    setDraft((d) => ({ ...d, contentHtml: nextHtml }));
    if (rteRef.current) rteRef.current.innerHTML = nextHtml;
    toast.success('Đã cập nhật khối Câu hỏi thường gặp (FAQ) vào cuối bài!');
  };

  /* ── Trợ lý AI Biên tập Báo ELEC AI ── */
  const runAiEditorialTask = async (task) => {
    setAiMenuOpen(false);
    setAiBusy(task);
    try {
      const { askAI } = await import('../../lib/ai.js');
      const curTitle = draft.title || draft.uniName || 'Tuyển sinh Đại học 2026';
      const curSchool = draft.schoolCode ? `${draft.schoolCode} (${draft.uniName || curTitle})` : '';
      let prompt = '';
      if (task === 'outline') {
        prompt = `Bạn là Tổng biên tập Báo ELEC AI (elecai.id.vn). Hãy viết bài báo phân tích chuyên sâu, chuẩn SEO cho chủ đề: "${curTitle}" ${curSchool ? `liên quan trường ${curSchool}` : ''}. Trả về ĐÚNG HTML sạch (chỉ dùng <h2>, <h3>, <p>, <ul><li>, <strong>, <div class="post-tldr">...</div>), KHÔNG bọc trong markdown \`\`\`html.`;
      } else if (task === 'tldr') {
        prompt = `Dựa vào tiêu đề "${curTitle}" và nội dung sau, hãy tóm tắt đúng 4 ý cốt lõi cho học sinh ôn thi 2026 dưới dạng HTML: <div class="post-tldr"><h3>Tóm tắt nhanh cho sĩ tử 2026</h3><ul><li>...</li></ul></div>. Không dùng markdown.\n\nNội dung: ${(draft.contentHtml || '').replace(/<[^>]+>/g, ' ').slice(0, 2500)}`;
      } else if (task === 'seo') {
        prompt = `Hãy tạo JSON (không markdown) gồm {"seoTitle":"<=60 ký tự","seoDesc":"140-158 ký tự","excerpt":"2 câu Sapo lôi cuốn","tags":["tag1","tag2","tag3","tag4"]} cho bài viết: "${curTitle}".`;
      } else if (task === 'faq') {
        prompt = `Tạo JSON array (không markdown) gồm 4 object {"question":"...","answer":"..."} cho thí sinh tìm hiểu về "${curTitle}" ${curSchool}.`;
      }
      let collected = '';
      await askAI([{ role: 'user', text: prompt }], (chunk) => {
        if (typeof chunk === 'string') collected = chunk;
      }, undefined, { skipTools: true });

      const cleanOut = String(collected || '')
        .replace(/^```(?:html|json)?/i, '')
        .replace(/```$/i, '')
        .trim();

      if (!cleanOut) throw new Error('AI không trả về nội dung.');

      if (task === 'outline') {
        const safe = sanitizeHtml(cleanOut);
        setDraft((d) => ({ ...d, contentHtml: safe }));
        if (rteRef.current) rteRef.current.innerHTML = safe;
        toast.success('AI đã viết xong dàn bài chi tiết!');
      } else if (task === 'tldr') {
        const safe = sanitizeHtml(cleanOut);
        const nextHtml = `${safe}\n${draft.contentHtml || ''}`;
        setDraft((d) => ({ ...d, contentHtml: nextHtml }));
        if (rteRef.current) rteRef.current.innerHTML = nextHtml;
        toast.success('AI đã chèn hộp Tóm tắt TL;DR lên đầu bài!');
      } else if (task === 'seo') {
        const jsonMatch = cleanOut.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleanOut);
        setDraft((d) => ({
          ...d,
          seoTitle: parsed.seoTitle || d.seoTitle,
          seoDesc: parsed.seoDesc || d.seoDesc,
          excerpt: parsed.excerpt || d.excerpt,
          tagsText: Array.isArray(parsed.tags) ? parsed.tags.join(', ') : d.tagsText,
        }));
        toast.success('AI đã tối ưu SEO Title, Meta Description & Tags!');
      } else if (task === 'faq') {
        const arrMatch = cleanOut.match(/\[[\s\S]*\]/);
        const parsed = JSON.parse(arrMatch ? arrMatch[0] : cleanOut);
        if (Array.isArray(parsed)) {
          setDraft((d) => ({ ...d, faqs: [...(d.faqs || []), ...parsed] }));
          setStudioTab('faq-sidebar');
          toast.success(`AI đã sinh ${parsed.length} câu hỏi FAQ mới!`);
        }
      }
    } catch (err) {
      toast.error(`Trợ lý AI: ${err?.message || 'Không thể tạo nội dung lúc này.'}`);
    } finally {
      setAiBusy('');
    }
  };

  /* ── Phân tích thống kê & Checklist SEO ── */
  const stats = useMemo(() => measureArticleStats(draft?.contentHtml || ''), [draft?.contentHtml]);
  const h2Count = useMemo(() => (draft?.contentHtml || '').match(/<h2\b/gi)?.length || 0, [draft?.contentHtml]);
  const tagChips = useMemo(
    () => String(draft?.tagsText || '').split(',').map((t) => t.trim()).filter(Boolean),
    [draft?.tagsText]
  );

  const previewHeadings = useMemo(() => {
    const out = [];
    const regex = /<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi;
    let m;
    let i = 0;
    const html = draft?.contentHtml || '';
    while ((m = regex.exec(html)) !== null && i < 20) {
      const txt = m[2].replace(/<[^>]+>/g, '').trim();
      if (txt) out.push({ level: Number(m[1]), text: txt });
      i += 1;
    }
    return out;
  }, [draft?.contentHtml]);

  const seoChecks = [
    { ok: (draft?.title || '').trim().length >= 20, label: 'Tiêu đề đủ độ dài (≥ 20 ký tự)' },
    { ok: Boolean(draft?.coverImage), label: 'Đã có ảnh bìa rõ nét' },
    { ok: (draft?.excerpt || '').trim().length >= 30, label: 'Có đoạn tóm tắt Sapo lôi cuốn' },
    { ok: h2Count >= 2, label: `Có từ 2 mục H2 trở lên (${h2Count} mục)` },
    { ok: stats.words >= 250, label: `Độ dài bài tốt (${stats.words}/250+ từ)` },
    { ok: (draft?.seoDesc || '').trim().length >= 80, label: 'Meta Description chuẩn SEO' },
  ];

  const handleTriggerSave = (targetStatus) => {
    const latestHtml = studioTab === 'prose' && rteRef.current ? rteRef.current.innerHTML : draft.contentHtml;
    onSave?.(targetStatus, latestHtml, () => clearLocalCmsDraft(draftStorageKey));
  };

  const sidebarItems = Array.isArray(draft?.sidebarCard?.items) ? draft.sidebarCard.items : [];
  const scoreRows = Array.isArray(draft?.scoreTableRows) ? draft.scoreTableRows : [];
  const faqs = Array.isArray(draft?.faqs) ? draft.faqs : [];

  return (
    <div className="becms-studio">
      {/* Banner khôi phục nháp cục bộ nếu có */}
      {restorableDraft && (
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          padding: '10px 14px', borderRadius: 12, background: 'rgba(245, 158, 11, 0.12)',
          border: '1px solid rgba(245, 158, 11, 0.3)', fontSize: '0.82rem',
        }}>
          <span>
            Tìm thấy bản nháp cục bộ tự lưu lúc <b>{formatVnDateTime(restorableDraft.savedAtMs)}</b> cho bài này.
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="becms-btn sm pri"
              onClick={() => {
                setDraft((d) => ({ ...d, ...restorableDraft.draft, key: `${d.key}:restored` }));
                if (rteRef.current) rteRef.current.innerHTML = restorableDraft.draft.contentHtml || '';
                setRestorableDraft(null);
                toast.success('Đã khôi phục bản nháp chưa lưu.');
              }}
            >
              Khôi phục ngay
            </button>
            <button
              type="button"
              className="becms-btn sm"
              onClick={() => {
                clearLocalCmsDraft(draftStorageKey);
                setRestorableDraft(null);
              }}
            >
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      {/* Thanh điều khiển Sticky Studio */}
      <div className="becms-studio-head">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <button type="button" className="becms-btn" onClick={onBack}>
            ← Danh sách bài
          </button>
          <span className={`becms-badge ${draft.kind === 'university' ? 'blue' : 'purple'}`}>
            {draft.kind === 'university' ? `Đề án ĐH: ${draft.schoolCode || draft.slug}` : 'Bài viết Báo ELEC AI'}
          </span>
          <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
            {stats.words} từ · ~{stats.readMinutes} phút đọc
          </span>
          {autosaveTime && (
            <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>
              ✓ Đã tự lưu nháp {new Date(autosaveTime).toLocaleTimeString('vi-VN')}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div className="becms-ai-menu-wrap">
            <button
              type="button"
              className="becms-btn"
              disabled={Boolean(aiBusy)}
              onClick={() => setAiMenuOpen((v) => !v)}
              style={{ borderColor: 'rgba(124,58,237,0.35)', color: '#6d28d9' }}
            >
              {aiBusy ? '✨ AI đang viết...' : '✨ Trợ lý AI Biên tập ▾'}
            </button>
            {aiMenuOpen && (
              <div className="becms-ai-menu">
                <button type="button" onClick={() => runAiEditorialTask('outline')}>
                  ✨ Viết toàn bộ bài chuẩn báo chí (H2, TL;DR)
                </button>
                <button type="button" onClick={() => runAiEditorialTask('tldr')}>
                  📌 Tóm tắt nội dung thành Hộp TL;DR 4 ý
                </button>
                <button type="button" onClick={() => runAiEditorialTask('seo')}>
                  🔍 Tự tạo SEO Title, Meta Description &amp; Tags
                </button>
                <button type="button" onClick={() => runAiEditorialTask('faq')}>
                  ❓ Tự sinh 4 câu hỏi FAQ cho sĩ tử 2026
                </button>
              </div>
            )}
          </div>

          <div className="becms-tabs" style={{ padding: 3 }}>
            {[
              { id: 'editor', label: 'Soạn thảo' },
              { id: 'split', label: 'Song song Live' },
              { id: 'preview', label: 'Xem trước 100%' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={`becms-tab ${viewLayout === m.id ? 'is-active' : ''}`}
                style={{ padding: '6px 11px', fontSize: '0.77rem' }}
                onClick={() => {
                  if (studioTab === 'prose') syncProseToDraft();
                  setViewLayout(m.id);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="becms-btn"
            disabled={saving}
            onClick={() => handleTriggerSave('draft')}
          >
            Lưu nháp
          </button>
          <button
            type="button"
            className="becms-btn pri"
            disabled={saving}
            onClick={() => handleTriggerSave('published')}
          >
            {saving ? 'Đang xuất bản...' : 'Xuất bản Live'}
          </button>
        </div>
      </div>

      {/* Bố cục chính Studio */}
      <div className={`becms-studio-grid ${viewLayout === 'split' ? 'is-split' : ''}`}>
        {viewLayout !== 'preview' && (
          <div className="becms-editor-card">
            {/* 5 Sub-tabs Chuyên sâu */}
            <div className="becms-subtabs">
              {[
                { id: 'prose', label: '1. Nội dung bài báo' },
                { id: 'kpi-table', label: `2. 4 Ô KPI & Bảng Điểm (${scoreRows.length})` },
                { id: 'faq-sidebar', label: `3. FAQ (${faqs.length}) & Hồ sơ Sidebar` },
                { id: 'seo', label: `4. SEO & Chất lượng (${seoChecks.filter((c) => c.ok).length}/6)` },
                { id: 'html', label: '5. Mã HTML gốc' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`becms-subtab ${studioTab === t.id ? 'is-active' : ''}`}
                  onClick={() => {
                    if (studioTab === 'prose') syncProseToDraft();
                    setStudioTab(t.id);
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tiêu đề & Sapo luôn hiện ở đầu để sửa tức thì */}
            <input
              type="text"
              className="becms-title-input"
              placeholder="Nhập tiêu đề bài báo / tiêu đề Đề án tuyển sinh..."
              value={draft.title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setDraft((d) => ({
                  ...d,
                  title: nextTitle,
                  slug: slugLocked ? d.slug : slugifyVietnamese(nextTitle),
                  seoTitle: d.seoTitle || nextTitle,
                }));
              }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <div>
                <div className="becms-field-label"><span>Sapo / Tóm tắt ngắn (hiện trên card)</span></div>
                <input
                  type="text"
                  className="becms-input"
                  placeholder="1–2 câu mô tả điểm nổi bật nhất..."
                  value={draft.excerpt}
                  onChange={(e) => setDraft((d) => ({ ...d, excerpt: e.target.value }))}
                />
              </div>
              <div>
                <div className="becms-field-label"><span>Chú thích dưới ảnh bìa</span></div>
                <input
                  type="text"
                  className="becms-input"
                  placeholder="VD: Khuôn viên Đại học Bách Khoa Hà Nội"
                  value={draft.coverCaption || ''}
                  onChange={(e) => setDraft((d) => ({ ...d, coverCaption: e.target.value }))}
                />
              </div>
            </div>

            {/* TAB 1: PRO WYSIWYG */}
            {studioTab === 'prose' && (
              <div>
                <div className="becms-rte-toolbar">
                  <button type="button" className="becms-rte-btn" title="Hoàn tác" onClick={() => execRte('undo')}>↶</button>
                  <button type="button" className="becms-rte-btn" title="Làm lại" onClick={() => execRte('redo')}>↷</button>
                  <span className="becms-rte-sep" />
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<p>')}>Đoạn</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<h2>')}>H2</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<h3>')}>H3</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<h4>')}>H4</button>
                  <span className="becms-rte-sep" />
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('bold')}><b>B</b></button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('italic')}><i>I</i></button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('underline')}><u>U</u></button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('strikeThrough')}><s>S</s></button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('hiliteColor', '#fef08a')}>Highlight</button>
                  <input
                    type="color"
                    value={textColor}
                    title="Chọn màu chữ"
                    onChange={(e) => {
                      setTextColor(e.target.value);
                      execRte('foreColor', e.target.value);
                    }}
                    style={{ width: 26, height: 24, border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
                  />
                  <button type="button" className="becms-rte-btn" title="Xóa định dạng" onClick={() => execRte('removeFormat')}>🧹</button>
                  <span className="becms-rte-sep" />
                  <button type="button" className="becms-rte-btn" title="Căn trái" onClick={() => execRte('justifyLeft')}>Trái</button>
                  <button type="button" className="becms-rte-btn" title="Căn giữa" onClick={() => execRte('justifyCenter')}>Giữa</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('insertUnorderedList')}>• List</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('insertOrderedList')}>1. List</button>
                  <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<blockquote>')}>Trích dẫn</button>
                  <span className="becms-rte-sep" />
                  <button type="button" className="becms-rte-btn" onClick={handleInsertLink}>+ Link</button>
                  <button type="button" className="becms-rte-btn" onClick={() => bodyImgInputRef.current?.click()}>+ Ảnh máy</button>
                  <button type="button" className="becms-rte-btn" onClick={handleInsertBodyImageUrl}>+ URL Ảnh</button>
                  <button type="button" className="becms-rte-btn" onClick={handleInsertYoutube}>+ YouTube</button>
                  <button type="button" className="becms-rte-btn" onClick={() => insertHtmlIntoBody(QUICK_BLOCKS.tldr)}>+ TL;DR</button>
                  <button type="button" className="becms-rte-btn" onClick={() => insertHtmlIntoBody(QUICK_BLOCKS.calloutInfo)}>+ Lưu ý</button>
                  <button type="button" className="becms-rte-btn" onClick={() => insertHtmlIntoBody(QUICK_BLOCKS.calloutWarn)}>+ Cảnh báo</button>
                  <button type="button" className="becms-rte-btn" onClick={() => insertHtmlIntoBody(QUICK_BLOCKS.compare2Col)}>+ So sánh 2 cột</button>
                  <button type="button" className="becms-rte-btn" onClick={() => insertHtmlIntoBody(QUICK_BLOCKS.cta)}>+ CTA ELEC</button>
                </div>

                <div
                  ref={rteRef}
                  className="becms-rte-canvas"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={syncProseToDraft}
                  onBlur={syncProseToDraft}
                />

                <input
                  ref={bodyImgInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleUploadBodyImage}
                />
              </div>
            )}

            {/* TAB 2: 4 Ô KPI & BẢNG ĐIỂM CHUẨN NGÀNH */}
            {studioTab === 'kpi-table' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="becms-builder-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <strong style={{ fontSize: '0.92rem' }}>4 Ô Chỉ số KPI nổi bật đầu trang</strong>
                    <button
                      type="button"
                      className="becms-btn sm"
                      onClick={() => setDraft((d) => ({
                        ...d,
                        kpis: [
                          { label: 'Chỉ tiêu toàn khóa', value: '5.500 SV', note: 'Đa dạng phương thức' },
                          { label: 'Điểm THPT cao nhất', value: '28,50 đ', note: 'Thang 30 điểm' },
                          { label: 'Học phí tham khảo', value: '20–38 tr', note: 'Mỗi năm học' },
                          { label: 'Việc làm sau tốt nghiệp', value: '96,5%', note: 'Thống kê mới nhất' },
                        ],
                      }))}
                    >
                      Tạo / Khôi phục mẫu 4 KPI
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
                    {(draft.kpis?.length ? draft.kpis : [{}, {}, {}, {}]).slice(0, 4).map((kpi, idx) => (
                      <div key={idx} style={{ padding: 10, borderRadius: 12, background: '#ffffff', border: '1px solid rgba(15,23,42,0.1)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#2563eb' }}>Ô KPI #{idx + 1}</span>
                        <input
                          className="becms-input"
                          placeholder="Nhãn (VD: Chỉ tiêu)"
                          value={kpi.label || ''}
                          onChange={(e) => setDraft((d) => {
                            const next = [...(d.kpis?.length ? d.kpis : [{}, {}, {}, {}])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            return { ...d, kpis: next };
                          })}
                        />
                        <input
                          className="becms-input"
                          style={{ fontWeight: 800 }}
                          placeholder="Giá trị lớn (VD: 29,54 đ)"
                          value={kpi.value || ''}
                          onChange={(e) => setDraft((d) => {
                            const next = [...(d.kpis?.length ? d.kpis : [{}, {}, {}, {}])];
                            next[idx] = { ...next[idx], value: e.target.value };
                            return { ...d, kpis: next };
                          })}
                        />
                        <input
                          className="becms-input"
                          placeholder="Ghi chú nhỏ"
                          value={kpi.note || ''}
                          onChange={(e) => setDraft((d) => {
                            const next = [...(d.kpis?.length ? d.kpis : [{}, {}, {}, {}])];
                            next[idx] = { ...next[idx], note: e.target.value };
                            return { ...d, kpis: next };
                          })}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="becms-builder-box">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem' }}>Bảng Điểm Chuẩn Ngành ({scoreRows.length} ngành)</strong>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        Chỉnh từng ngành nhanh chóng rồi bấm “Đồng bộ Bảng vào bài viết”.
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button
                        type="button"
                        className="becms-btn sm"
                        onClick={() => setExcelPasteOpen(true)}
                      >
                        📋 Dán từ Excel / Sheets
                      </button>
                      <button
                        type="button"
                        className="becms-btn sm"
                        onClick={() => setDraft((d) => ({
                          ...d,
                          scoreTableRows: [...(d.scoreTableRows || []), { majorCode: '', majorName: '', blocks: 'A00, A01', score: '', note: '' }],
                        }))}
                      >
                        + Thêm ngành
                      </button>
                      <button type="button" className="becms-btn sm pri" onClick={applyScoreTableToArticle}>
                        ✓ Đồng bộ Bảng vào bài viết
                      </button>
                    </div>
                  </div>

                  {scoreRows.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '8px 0' }}>
                      Chưa có dòng ngành nào. Bấm <b>+ Thêm ngành</b> hoặc <b>Dán từ Excel</b> để tạo bảng điểm chuẩn đẹp ngay.
                    </p>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="becms-mini-table">
                        <thead>
                          <tr>
                            <th>Mã ngành</th>
                            <th>Tên ngành</th>
                            <th>Tổ hợp</th>
                            <th>Điểm chuẩn</th>
                            <th>Ghi chú</th>
                            <th></th>
                          </tr>
                        </thead>
                        <tbody>
                          {scoreRows.map((row, idx) => (
                            <tr key={idx}>
                              <td style={{ width: 92 }}>
                                <input
                                  className="becms-input"
                                  value={row.majorCode || ''}
                                  placeholder="7480201"
                                  onChange={(e) => setDraft((d) => {
                                    const next = [...(d.scoreTableRows || [])];
                                    next[idx] = { ...next[idx], majorCode: e.target.value };
                                    return { ...d, scoreTableRows: next };
                                  })}
                                />
                              </td>
                              <td>
                                <input
                                  className="becms-input"
                                  value={row.majorName || ''}
                                  placeholder="Khoa học máy tính"
                                  onChange={(e) => setDraft((d) => {
                                    const next = [...(d.scoreTableRows || [])];
                                    next[idx] = { ...next[idx], majorName: e.target.value };
                                    return { ...d, scoreTableRows: next };
                                  })}
                                />
                              </td>
                              <td style={{ width: 120 }}>
                                <input
                                  className="becms-input"
                                  value={row.blocks || ''}
                                  placeholder="A00, A01"
                                  onChange={(e) => setDraft((d) => {
                                    const next = [...(d.scoreTableRows || [])];
                                    next[idx] = { ...next[idx], blocks: e.target.value };
                                    return { ...d, scoreTableRows: next };
                                  })}
                                />
                              </td>
                              <td style={{ width: 96 }}>
                                <input
                                  className="becms-input"
                                  style={{ fontWeight: 700, color: '#1d4ed8' }}
                                  value={row.score || ''}
                                  placeholder="28,25"
                                  onChange={(e) => setDraft((d) => {
                                    const next = [...(d.scoreTableRows || [])];
                                    next[idx] = { ...next[idx], score: e.target.value };
                                    return { ...d, scoreTableRows: next };
                                  })}
                                />
                              </td>
                              <td style={{ width: 140 }}>
                                <input
                                  className="becms-input"
                                  value={row.note || ''}
                                  placeholder="Hệ chuẩn..."
                                  onChange={(e) => setDraft((d) => {
                                    const next = [...(d.scoreTableRows || [])];
                                    next[idx] = { ...next[idx], note: e.target.value };
                                    return { ...d, scoreTableRows: next };
                                  })}
                                />
                              </td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  className="becms-btn sm danger"
                                  onClick={() => setDraft((d) => ({
                                    ...d,
                                    scoreTableRows: (d.scoreTableRows || []).filter((_, i) => i !== idx),
                                  }))}
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: FAQ HỎI-ĐÁP & HỒ SƠ SIDEBAR BÊN PHẢI */}
            {studioTab === 'faq-sidebar' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="becms-builder-box">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem' }}>Câu hỏi thường gặp (FAQ Accordion)</strong>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        Hiển thị dạng hộp đóng/mở cuối bài viết chuẩn SEO.
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="becms-btn sm"
                        onClick={() => setDraft((d) => ({
                          ...d,
                          faqs: [...(d.faqs || []), { question: `${(d.faqs?.length || 0) + 1}. Câu hỏi mới?`, answer: '' }],
                        }))}
                      >
                        + Thêm FAQ
                      </button>
                      <button type="button" className="becms-btn sm pri" onClick={applyFaqsToArticle}>
                        ✓ Đồng bộ FAQ vào cuối bài
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {faqs.map((faq, idx) => (
                      <div key={idx} className="becms-faq-editor-item">
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <input
                            className="becms-input"
                            style={{ fontWeight: 700 }}
                            placeholder="Câu hỏi..."
                            value={faq.question || ''}
                            onChange={(e) => setDraft((d) => {
                              const next = [...(d.faqs || [])];
                              next[idx] = { ...next[idx], question: e.target.value };
                              return { ...d, faqs: next };
                            })}
                          />
                          <button
                            type="button"
                            className="becms-btn sm danger"
                            onClick={() => setDraft((d) => ({
                              ...d,
                              faqs: (d.faqs || []).filter((_, i) => i !== idx),
                            }))}
                          >
                            Xóa
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          className="becms-textarea"
                          placeholder="Câu trả lời chi tiết cho thí sinh..."
                          value={faq.answer || ''}
                          onChange={(e) => setDraft((d) => {
                            const next = [...(d.faqs || [])];
                            next[idx] = { ...next[idx], answer: e.target.value };
                            return { ...d, faqs: next };
                          })}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="becms-builder-box">
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <strong style={{ fontSize: '0.92rem' }}>Thẻ Hồ sơ ngắn bên phải trang chi tiết</strong>
                    <button
                      type="button"
                      className="becms-btn sm"
                      onClick={() => setDraft((d) => ({
                        ...d,
                        sidebarCard: {
                          title: d.sidebarCard?.title || `Hồ sơ ngắn ${d.schoolCode || 'ELEC AI'}`,
                          items: [...(d.sidebarCard?.items || []), { label: 'Thông tin mới', value: '' }],
                        },
                      }))}
                    >
                      + Thêm dòng hồ sơ
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, marginBottom: 10 }}>
                    <div>
                      <div className="becms-field-label"><span>Tiêu đề thẻ Sidebar</span></div>
                      <input
                        className="becms-input"
                        value={draft.sidebarCard?.title || ''}
                        placeholder={`Hồ sơ ngắn ${draft.schoolCode || ''}`}
                        onChange={(e) => setDraft((d) => ({
                          ...d,
                          sidebarCard: { ...(d.sidebarCard || { items: [] }), title: e.target.value },
                        }))}
                      />
                    </div>
                    <div>
                      <div className="becms-field-label"><span>Năm thành lập (hiện ở Meta Header)</span></div>
                      <input
                        className="becms-input"
                        value={draft.established || ''}
                        placeholder="VD: 1956"
                        onChange={(e) => setDraft((d) => ({ ...d, established: e.target.value }))}
                      />
                    </div>
                    <div>
                      <div className="becms-field-label"><span>Địa chỉ trụ sở</span></div>
                      <input
                        className="becms-input"
                        value={draft.address || ''}
                        placeholder="VD: 207 Giải Phóng, Hà Nội"
                        onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {sidebarItems.map((it, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '150px 1fr auto', gap: 6 }}>
                        <input
                          className="becms-input"
                          placeholder="Nhãn (VD: Hotline)"
                          value={it.label || ''}
                          onChange={(e) => setDraft((d) => {
                            const items = [...sidebarItems];
                            items[idx] = { ...items[idx], label: e.target.value };
                            return { ...d, sidebarCard: { ...(d.sidebarCard || {}), items } };
                          })}
                        />
                        <input
                          className="becms-input"
                          placeholder="Giá trị..."
                          value={it.value || ''}
                          onChange={(e) => setDraft((d) => {
                            const items = [...sidebarItems];
                            items[idx] = { ...items[idx], value: e.target.value };
                            return { ...d, sidebarCard: { ...(d.sidebarCard || {}), items } };
                          })}
                        />
                        <button
                          type="button"
                          className="becms-btn sm danger"
                          onClick={() => setDraft((d) => ({
                            ...d,
                            sidebarCard: {
                              ...(d.sidebarCard || {}),
                              items: sidebarItems.filter((_, i) => i !== idx),
                            },
                          }))}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SEO & KIỂM TRA CHẤT LƯỢNG */}
            {studioTab === 'seo' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="becms-field-label">
                    <span>Đường dẫn tĩnh (Slug URL)</span>
                    {draft.kind !== 'university' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlugLocked(false);
                          setDraft((d) => ({ ...d, slug: slugifyVietnamese(d.title) }));
                        }}
                        style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Tạo lại từ tiêu đề
                      </button>
                    )}
                  </div>
                  <input
                    className="becms-input"
                    value={draft.slug}
                    disabled={draft.kind === 'university'}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setDraft((d) => ({ ...d, slug: slugifyVietnamese(e.target.value) }));
                    }}
                  />
                </div>

                <div>
                  <div className="becms-field-label">
                    <span>SEO Title (khuyến nghị 45–60 ký tự)</span>
                    <span>{(draft.seoTitle || '').length}/60</span>
                  </div>
                  <input
                    className="becms-input"
                    value={draft.seoTitle}
                    onChange={(e) => setDraft((d) => ({ ...d, seoTitle: e.target.value }))}
                  />
                </div>

                <div>
                  <div className="becms-field-label">
                    <span>Meta Description (khuyến nghị 120–160 ký tự)</span>
                    <span>{(draft.seoDesc || '').length}/160</span>
                  </div>
                  <textarea
                    rows={3}
                    className="becms-textarea"
                    value={draft.seoDesc}
                    onChange={(e) => setDraft((d) => ({ ...d, seoDesc: e.target.value }))}
                  />
                </div>

                <div className="becms-seo-box">
                  <div className="becms-seo-url">
                    https://www.elecai.id.vn/baoelec/{draft.kind === 'university' ? `pages/chi-tiet/${draft.slug}.html` : `pages/bai-viet.html?slug=${draft.slug || '...'}`}
                  </div>
                  <div className="becms-seo-title">{draft.seoTitle || draft.title || 'Tiêu đề SEO'}</div>
                  <div className="becms-seo-desc">{draft.seoDesc || draft.excerpt || 'Mô tả sẽ hiển thị trên kết quả tìm kiếm Google.'}</div>
                </div>

                <div>
                  <div className="becms-field-label"><span>Kiểm tra chất lượng bài báo chuẩn Báo ELEC AI</span></div>
                  <div className="becms-seo-checklist">
                    {seoChecks.map((chk, i) => (
                      <div key={i} className={`becms-seo-check-item ${chk.ok ? 'is-ok' : 'is-warn'}`}>
                        <span>{chk.ok ? '✓' : '•'}</span>
                        <span>{chk.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: MÃ HTML GỐC */}
            {studioTab === 'html' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    Chỉnh sửa trực tiếp HTML nội dung (đã tự động lọc bỏ mã script không an toàn khi lưu).
                  </span>
                  <button
                    type="button"
                    className="becms-btn sm"
                    onClick={() => {
                      setDraft((d) => ({ ...d, contentHtml: sanitizeHtml(d.contentHtml) }));
                      toast.info('Đã chuẩn hóa & làm sạch HTML.');
                    }}
                  >
                    Làm sạch HTML
                  </button>
                </div>
                <textarea
                  className="becms-html-source"
                  value={draft.contentHtml}
                  onChange={(e) => setDraft((d) => ({ ...d, contentHtml: e.target.value }))}
                />
              </div>
            )}
          </div>
        )}

        {/* LIVE PREVIEW BÁO ELEC AI CHÍNH XÁC 1:1 */}
        {(viewLayout === 'split' || viewLayout === 'preview') && (
          <div className="becms-preview-real">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span className="becms-badge blue">LIVE PREVIEW BÁO ELEC AI</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className={`becms-btn sm ${previewDevice === 'desktop' ? 'pri' : ''}`} onClick={() => setPreviewDevice('desktop')}>Desktop</button>
                <button type="button" className={`becms-btn sm ${previewDevice === 'tablet' ? 'pri' : ''}`} onClick={() => setPreviewDevice('tablet')}>Tablet</button>
                <button type="button" className={`becms-btn sm ${previewDevice === 'mobile' ? 'pri' : ''}`} onClick={() => setPreviewDevice('mobile')}>Mobile</button>
              </div>
            </div>

            <div className={`becms-preview-shell is-${previewDevice}`}>
              <article className="becms-prev-main">
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#2563eb', marginBottom: 8 }}>
                  Trang chủ / {draft.category} / {draft.schoolCode || draft.slug || 'bai-viet'}
                </div>
                <h1 style={{ fontSize: '1.52rem', fontWeight: 900, margin: '0 0 10px', lineHeight: 1.24 }}>
                  {draft.title || 'Tiêu đề bài viết sẽ hiển thị tại đây'}
                </h1>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.78rem', color: '#64748b', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid rgba(15,23,42,0.08)' }}>
                  <span className="becms-badge blue">{draft.category}</span>
                  {draft.schoolCode && <span>Mã: <b>{draft.schoolCode}</b></span>}
                  {draft.established && <span>Thành lập: <b>{draft.established}</b></span>}
                  <span>Tác giả: <b>{draft.author}</b></span>
                  <span>{formatVnDateTime(draft.publishedAtMs)}</span>
                </div>

                {draft.coverImage && (
                  <figure style={{ margin: '0 0 16px' }}>
                    <img src={resolveBaoElecMediaUrl(draft.coverImage)} alt="" className="becms-preview-cover" style={{ margin: 0 }} />
                    {draft.coverCaption && (
                      <figcaption style={{ marginTop: 6, fontSize: '0.76rem', color: '#64748b', textAlign: 'center', fontStyle: 'italic' }}>
                        {draft.coverCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                {Array.isArray(draft.kpis) && draft.kpis.some((k) => k?.label || k?.value) && (
                  <div className="becms-kpi-grid" style={{ gridTemplateColumns: previewDevice === 'mobile' ? '1fr 1fr' : 'repeat(4, minmax(0, 1fr))', marginBottom: 16 }}>
                    {draft.kpis.slice(0, 4).map((k, idx) => (
                      <div key={idx} className="becms-kpi-card" style={{ padding: '10px 12px' }}>
                        <span style={{ fontSize: '0.68rem' }}>{k.label}</span>
                        <strong style={{ fontSize: '1.08rem' }}>{k.value}</strong>
                        <small style={{ fontSize: '0.7rem' }}>{k.note}</small>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="becms-prev-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(draft.contentHtml || '') }}
                />
              </article>

              <aside className="becms-prev-side">
                <div className="becms-prev-sidecard">
                  <h4>Mục lục tự động ({previewHeadings.length})</h4>
                  <ul>
                    {previewHeadings.length === 0 ? (
                      <li style={{ color: '#94a3b8' }}>Thêm thẻ H2/H3 để tự sinh mục lục.</li>
                    ) : (
                      previewHeadings.map((h, i) => (
                        <li key={i} style={{ paddingLeft: h.level === 3 ? 10 : 0, fontWeight: h.level === 2 ? 700 : 500 }}>
                          • {h.text}
                        </li>
                      ))
                    )}
                  </ul>
                </div>

                {(sidebarItems.length > 0 || draft.address) && (
                  <div className="becms-prev-sidecard">
                    <h4>{draft.sidebarCard?.title || `Hồ sơ ngắn ${draft.schoolCode || ''}`}</h4>
                    <ul>
                      {sidebarItems.map((it, i) => (
                        <li key={i}><strong>{it.label}:</strong> {it.value}</li>
                      ))}
                      {draft.address && <li><strong>Địa chỉ:</strong> {draft.address}</li>}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* INSPECTOR XUẤT BẢN */}
        {viewLayout !== 'preview' && (
          <aside className="becms-editor-card" style={viewLayout === 'split' ? { gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 } : undefined}>
            <div>
              <div className="becms-field-label">
                <span>Trạng thái &amp; Thời gian thực (GMT+7)</span>
                <button
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, publishedAtMs: Date.now() }))}
                  style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Lấy giờ ngay
                </button>
              </div>
              <select
                className="becms-select"
                value={draft.status}
                onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
              >
                <option value="published">Đã xuất bản (Hiển thị ngay)</option>
                <option value="scheduled">Hẹn giờ đăng tự động</option>
                <option value="draft">Bản nháp (Chỉ Admin xem)</option>
              </select>
              <div style={{ marginTop: 8 }}>
                <div className="becms-field-label"><span>Ngày giờ xuất bản</span></div>
                <input
                  type="datetime-local"
                  className="becms-input"
                  value={toDatetimeLocalValue(draft.publishedAtMs)}
                  onChange={(e) => {
                    const ms = Date.parse(e.target.value);
                    if (!Number.isNaN(ms)) setDraft((d) => ({ ...d, publishedAtMs: ms }));
                  }}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(draft.featured)}
                  onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
                />
                <span>Ghim bài viết nổi bật trên trang chủ Báo ELEC AI</span>
              </label>
            </div>

            <div>
              <div className="becms-field-label"><span>Chuyên mục</span></div>
              <select
                className="becms-select"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
              >
                {BAOELEC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                {!BAOELEC_CATEGORIES.includes(draft.category) && (
                  <option value={draft.category}>{draft.category}</option>
                )}
              </select>

              <div style={{ marginTop: 8 }}>
                <div className="becms-field-label"><span>Liên kết trường ĐH</span></div>
                <select
                  className="becms-select"
                  value={draft.schoolCode}
                  onChange={(e) => setDraft((d) => ({ ...d, schoolCode: e.target.value }))}
                >
                  <option value="">-- Không gắn riêng 1 trường --</option>
                  {universities.map((u) => (
                    <option key={u.slug} value={u.code}>{u.code} — {u.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: 8 }}>
                <div className="becms-field-label"><span>Tác giả</span></div>
                <input
                  className="becms-input"
                  value={draft.author}
                  onChange={(e) => setDraft((d) => ({ ...d, author: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <div className="becms-field-label"><span>Tags bài viết (nhấn Enter để thêm)</span></div>
              <input
                className="becms-input"
                placeholder="VD: bach-khoa, diem-chuan-2026..."
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tagDraft.trim()) {
                    e.preventDefault();
                    const next = Array.from(new Set([...tagChips, tagDraft.trim()]));
                    setDraft((d) => ({ ...d, tagsText: next.join(', ') }));
                    setTagDraft('');
                  }
                }}
              />
              <div className="becms-chip-list">
                {tagChips.map((tag) => (
                  <span key={tag} className="becms-chip">
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => setDraft((d) => ({
                        ...d,
                        tagsText: tagChips.filter((t) => t !== tag).join(', '),
                      }))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="becms-field-label"><span>Ảnh bìa bài viết</span></div>
              {draft.coverImage && (
                <img
                  src={resolveBaoElecMediaUrl(draft.coverImage)}
                  alt=""
                  style={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: 12, marginBottom: 8, border: '1px solid rgba(15,23,42,0.1)' }}
                />
              )}
              <input
                className="becms-input"
                placeholder="Dán URL ảnh hoặc chọn bên dưới..."
                value={draft.coverImage}
                onChange={(e) => setDraft((d) => ({ ...d, coverImage: e.target.value }))}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button type="button" className="becms-btn sm" onClick={() => coverImgInputRef.current?.click()}>
                  Tải ảnh máy
                </button>
                <button type="button" className="becms-btn sm pri" onClick={() => setGalleryOpen(true)}>
                  Chọn từ 105 ảnh trường
                </button>
              </div>
              <input
                ref={coverImgInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleUploadCover}
              />
            </div>
          </aside>
        )}
      </div>

      {/* Modal chọn ảnh bìa từ thư viện 105 trường */}
      {galleryOpen && (
        <Modal
          onClose={() => setGalleryOpen(false)}
          title="Thư viện ảnh khuôn viên 105 trường Đại học"
          subtitle="Chọn ảnh khuôn viên chính thức có sẵn trong Báo ELEC AI"
          size="lg"
        >
          <input
            type="search"
            className="becms-input"
            placeholder="Tìm theo tên hoặc mã trường (VD: BKA, NEU, YHA...)"
            value={galleryQuery}
            onChange={(e) => setGalleryQuery(e.target.value)}
            style={{ marginBottom: 12 }}
          />
          <div className="becms-gallery-grid">
            {campusCovers
              .filter((c) => {
                const q = galleryQuery.trim().toLowerCase();
                if (!q) return true;
                return c.name.toLowerCase().includes(q) || (c.code || '').toLowerCase().includes(q);
              })
              .slice(0, 60)
              .map((c) => (
                <button
                  key={c.src}
                  type="button"
                  className="becms-gallery-item"
                  onClick={() => {
                    setDraft((d) => (d ? { ...d, coverImage: c.src } : d));
                    setGalleryOpen(false);
                  }}
                >
                  <img src={c.src} alt={c.name} loading="lazy" />
                  <span>{c.code} · {c.name}</span>
                </button>
              ))}
          </div>
        </Modal>
      )}

      {/* Modal Dán nhanh từ Excel / Google Sheets */}
      {excelPasteOpen && (
        <Modal
          onClose={() => setExcelPasteOpen(false)}
          title="Dán nhanh bảng điểm chuẩn từ Excel / Google Sheets"
          subtitle="Mỗi dòng gồm 4 cột cách nhau bằng Tab hoặc dấu phẩy: Mã ngành | Tên ngành | Tổ hợp | Điểm chuẩn"
          foot={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="becms-btn" onClick={() => setExcelPasteOpen(false)}>Đóng</button>
              <button
                type="button"
                className="becms-btn pri"
                onClick={() => {
                  const parsed = parseExcelPasteText(excelPasteText);
                  if (!parsed.length) {
                    toast.error('Chưa phát hiện dòng dữ liệu hợp lệ.');
                    return;
                  }
                  setDraft((d) => ({
                    ...d,
                    scoreTableRows: [...(d.scoreTableRows || []), ...parsed],
                  }));
                  setExcelPasteText('');
                  setExcelPasteOpen(false);
                  toast.success(`Đã thêm ${parsed.length} ngành vào Bảng điểm chuẩn!`);
                }}
              >
                Nhập vào bảng
              </button>
            </div>
          }
        >
          <textarea
            rows={8}
            className="becms-textarea"
            placeholder={'7480201\tKhoa học máy tính\tA00, A01\t28,53\n7340101\tQuản trị kinh doanh\tA00, D01\t26,90'}
            value={excelPasteText}
            onChange={(e) => setExcelPasteText(e.target.value)}
          />
        </Modal>
      )}
    </div>
  );
}
