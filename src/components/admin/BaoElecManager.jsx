/* ============================================================
   BaoElecManager.jsx — Cổng Quản Trị Xuất Bản & 105 Trường ĐH Báo ELEC AI
   ------------------------------------------------------------
   • Đồng bộ thời gian thực (onSnapshot) qua Firestore `siteConfig/*`
   • Trình soạn thảo chuyên nghiệp (WYSIWYG + Mã HTML + Live Preview chia đôi)
   • Hiển thị & cho phép SỬA CHI TIẾT cả bài viết tin tức lẫn 105 bài trường ĐH
   • Đồng hồ thời gian thực, hẹn giờ đăng bài, thư viện 105 ảnh khuôn viên trường
   ============================================================ */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import {
  BAOELEC_CATEGORIES,
  BAOELEC_STATUS_META,
  deleteBaoElecArticle,
  formatVnDateTime,
  getAvailableCampusCovers,
  loadBaoElecPageDetail,
  measureArticleStats,
  resolveBaoElecMediaUrl,
  saveBaoElecArticle,
  saveBaoElecUniversityPage,
  slugifyVietnamese,
  subscribeBaoElecArticles,
  subscribeBaoElecUniversities,
  toDatetimeLocalValue,
} from '../../lib/baoelecCmsService.js';
import { sanitizeHtml } from '../../lib/htmlSanitizer.js';
import { fileToCompressedDataUrl } from '../../lib/imageUtils.js';
import AdminShell, { Topbar } from './AdminShell.jsx';
import { ConfirmDialog, Modal, useToast } from './AdminUI.jsx';
import { friendlyError } from './adminUtils.js';
import '../../styles/baoelec-admin.css';

const QUICK_HTML_BLOCKS = {
  tldr: `<div class="post-tldr"><h3>Tóm tắt nhanh cho sĩ tử 2026</h3><ul><li><strong>Điểm nhấn chính:</strong> Ghi chú thông tin quan trọng nhất tại đây.</li><li><strong>Tổ hợp trọng tâm:</strong> A00, A01, B00, D07.</li><li><strong>Lưu ý đăng ký:</strong> Theo dõi mốc thời gian Bộ GD&ĐT.</li></ul></div><p></p>`,
  table: `<div class="post-table-wrapper"><table><thead><tr><th>Mã ngành</th><th>Tên ngành / Chương trình</th><th>Tổ hợp</th><th>Điểm chuẩn</th></tr></thead><tbody><tr><td>7480201</td><td>Công nghệ thông tin</td><td>A00, A01</td><td class="post-highlight">27,50</td></tr><tr><td>7340101</td><td>Quản trị kinh doanh</td><td>A00, D01</td><td class="post-highlight">26,20</td></tr></tbody></table></div><p></p>`,
  cta: `<div class="post-cta"><div class="post-cta-content"><h3>Đo độ vừa sức cùng ELEC AI</h3><p>Đối chiếu điểm thi thử THPTQG, HSA, TSA với mục tiêu ngành học mơ ước.</p></div><a href="https://www.elecai.id.vn/#admission" class="post-cta-btn">Kiểm tra ngay →</a></div><p></p>`,
  faq: `<h2>Câu hỏi thường gặp (FAQ)</h2><div class="faq-list"><details class="faq-item" open><summary>1. Học sinh cần đạt mức điểm nào để an toàn?</summary><div class="faq-ans">Nên đặt mục tiêu cao hơn điểm chuẩn năm trước từ 0,5 – 1,0 điểm để giữ vùng an toàn.</div></details></div><p></p>`,
};

function createBlankArticleDraft(adminUser) {
  const nowMs = Date.now();
  return {
    mode: 'new-article',
    kind: 'article',
    previousSlug: '',
    id: `art-${nowMs}`,
    title: '',
    slug: '',
    subtitle: '',
    category: 'Điểm chuẩn',
    schoolCode: '',
    coverImage: '/baoelec/assets/images/universities/hust-library.jpg',
    excerpt: '',
    contentHtml: '<h2>1. Điểm nhấn quan trọng</h2><p>Nhập nội dung phân tích chi tiết cho học sinh 2026 tại đây...</p>',
    status: 'published',
    featured: false,
    publishedAtMs: nowMs,
    author: adminUser?.displayName || adminUser?.email?.split('@')[0] || 'Ban biên tập ELEC AI',
    tagsText: 'tuyen-sinh-2026, thptqg',
    seoTitle: '',
    seoDesc: '',
    kpis: [],
    city: '',
    hotMajors: '',
    maxScore: '',
    tuition: '',
    methods: '',
    uniName: '',
  };
}

export default function BaoElecManager({
  initialSection = 'articles',
  onNavigate,
  embedded = false,
}) {
  const { user: adminUser } = useAuth();
  const toast = useToast();

  const [section, setSection] = useState(initialSection);
  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);

  /* ── Đồng hồ thời gian thực GMT+7 ── */
  const [nowClock, setNowClock] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  /* ── Dữ liệu đồng bộ realtime Firestore ── */
  const [articles, setArticles] = useState([]);
  const [universities, setUniversities] = useState([]);
  const [loadingCloud, setLoadingCloud] = useState(true);
  const [lastSyncMs, setLastSyncMs] = useState(() => Date.now());

  useEffect(() => {
    let gotA = false;
    let gotU = false;
    const done = () => {
      if (gotA && gotU) setLoadingCloud(false);
    };
    const unsubA = subscribeBaoElecArticles(
      (list) => {
        setArticles(list);
        setLastSyncMs(Date.now());
        gotA = true;
        done();
      },
      (err) => {
        toast.error(`Không đồng bộ được bài viết: ${friendlyError(err)}`);
        gotA = true;
        done();
      }
    );
    const unsubU = subscribeBaoElecUniversities(
      (list) => {
        setUniversities(list);
        setLastSyncMs(Date.now());
        gotU = true;
        done();
      },
      (err) => {
        toast.error(`Không đồng bộ được danh sách trường: ${friendlyError(err)}`);
        gotU = true;
        done();
      }
    );
    return () => {
      unsubA?.();
      unsubU?.();
    };
  }, [toast]);

  const campusCovers = useMemo(() => getAvailableCampusCovers(), []);

  /* ── Danh sách hợp nhất: CẢ bài viết tin tức LẪN 105 bài hồ sơ trường ĐH ── */
  const [articleFilter, setArticleFilter] = useState('all'); // all | editorial | university | published | scheduled | draft | featured
  const [searchQuery, setSearchQuery] = useState('');
  const [uniGroupFilter, setUniGroupFilter] = useState('all');

  const unifiedEntries = useMemo(() => {
    const artEntries = articles.map((a) => ({
      key: `art:${a.slug}`,
      kind: 'article',
      slug: a.slug,
      title: a.title,
      category: a.category || 'Cẩm nang',
      schoolCode: a.schoolCode || '',
      coverImage: resolveBaoElecMediaUrl(a.thumbnail),
      excerpt: a.excerpt || '',
      status: a.status || 'published',
      featured: Boolean(a.featured),
      author: a.author || 'Ban biên tập ELEC AI',
      publishedAtMs: a.publishedAtMs || Date.now(),
      updatedAtMs: a.updatedAtMs || a.publishedAtMs || Date.now(),
      liveUrl: `/baoelec/pages/bai-viet.html?slug=${encodeURIComponent(a.slug)}`,
      isCustomCloud: !a.isSeed,
      raw: a,
    }));

    const uniEntries = universities.map((u) => ({
      key: `uni:${u.slug}`,
      kind: 'university',
      slug: u.slug,
      title: `${u.name}${u.code ? ` (${u.code})` : ''}`,
      category: u.tag || 'Đề án ĐH',
      schoolCode: u.code || '',
      coverImage: resolveBaoElecMediaUrl(u.image),
      excerpt: `Ngành hot: ${u.hotMajors || '—'} · Điểm cao nhất: ${u.maxScore || '—'} · Học phí: ${u.tuition || '—'}`,
      status: 'published',
      featured: false,
      author: u.isEdited ? 'Đã sửa trên Cloud' : 'Hồ sơ chuẩn 2026',
      publishedAtMs: Number(u.updatedAtMs) || 0,
      updatedAtMs: Number(u.updatedAtMs) || 0,
      liveUrl: `/baoelec/pages/chi-tiet/${encodeURIComponent(u.slug)}.html`,
      isCustomCloud: Boolean(u.isEdited),
      raw: u,
    }));

    return [...artEntries, ...uniEntries];
  }, [articles, universities]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedEntries.filter((item) => {
      if (articleFilter === 'editorial' && item.kind !== 'article') return false;
      if (articleFilter === 'university' && item.kind !== 'university') return false;
      if (articleFilter === 'published' && item.status !== 'published') return false;
      if (articleFilter === 'scheduled' && item.status !== 'scheduled') return false;
      if (articleFilter === 'draft' && item.status !== 'draft') return false;
      if (articleFilter === 'featured' && !item.featured) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.schoolCode.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q)
      );
    });
  }, [unifiedEntries, articleFilter, searchQuery]);

  const uniTags = useMemo(() => {
    const set = new Set();
    universities.forEach((u) => {
      if (u.tag) set.add(u.tag);
    });
    return ['all', ...Array.from(set)];
  }, [universities]);

  const filteredUniversities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return universities.filter((u) => {
      if (uniGroupFilter !== 'all' && u.tag !== uniGroupFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.code || '').toLowerCase().includes(q) ||
        (u.city || '').toLowerCase().includes(q) ||
        (u.hotMajors || '').toLowerCase().includes(q) ||
        u.slug.toLowerCase().includes(q)
      );
    });
  }, [universities, uniGroupFilter, searchQuery]);

  /* ── Trạng thái Studio Editor & Modal sửa nhanh trường ĐH ── */
  const [draft, setDraft] = useState(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [loadingEditor, setLoadingEditor] = useState(false);
  const [savingEditor, setSavingEditor] = useState(false);
  const [editorMode, setEditorMode] = useState('visual'); // visual | html
  const [viewLayout, setViewLayout] = useState('editor'); // editor | split | preview
  const [previewDevice, setPreviewDevice] = useState('desktop'); // desktop | mobile
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryQuery, setGalleryQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [quickUniModal, setQuickUniModal] = useState(null);
  const [savingQuickUni, setSavingQuickUni] = useState(false);

  const rteRef = useRef(null);
  const bodyImgInputRef = useRef(null);
  const coverImgInputRef = useRef(null);

  /* Đồng bộ nội dung HTML khi mở draft mới hoặc chuyển từ HTML sang Visual */
  useEffect(() => {
    if (draft && editorMode === 'visual' && rteRef.current) {
      if (rteRef.current.innerHTML !== draft.contentHtml) {
        rteRef.current.innerHTML = draft.contentHtml || '';
      }
    }
  }, [draft?.key, draft?.slug, editorMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const openNewArticle = () => {
    setDraft(createBlankArticleDraft(adminUser));
    setSlugLocked(false);
    setEditorMode('visual');
    setViewLayout('split');
    setSection('articles');
  };

  const openEditEntry = async (entry) => {
    setLoadingEditor(true);
    try {
      const detail = await loadBaoElecPageDetail(entry.slug, {
        kind: entry.kind,
        baseEntry: entry.raw,
      });
      const nowMs = Date.now();
      const baseUni = entry.kind === 'university' ? entry.raw : null;
      setDraft({
        key: `${entry.kind}:${entry.slug}:${nowMs}`,
        mode: entry.kind === 'university' ? 'edit-university' : 'edit-article',
        kind: entry.kind,
        previousSlug: entry.slug,
        id: detail.id || entry.slug,
        title: detail.title || entry.title,
        slug: detail.slug || entry.slug,
        subtitle: detail.subtitle || '',
        category: detail.category || entry.category || 'Cẩm nang',
        schoolCode: detail.schoolCode || entry.schoolCode || '',
        coverImage: resolveBaoElecMediaUrl(detail.coverImage || entry.coverImage),
        excerpt: detail.excerpt || entry.excerpt || '',
        contentHtml: detail.contentHtml || '',
        status: detail.status || 'published',
        featured: Boolean(detail.featured ?? entry.featured),
        publishedAtMs: Number(detail.publishedAtMs) || entry.publishedAtMs || nowMs,
        author: detail.author || adminUser?.displayName || 'Ban biên tập ELEC AI',
        tagsText: Array.isArray(detail.tags) ? detail.tags.join(', ') : '',
        seoTitle: detail.seoTitle || detail.title || '',
        seoDesc: detail.seoDesc || detail.excerpt || '',
        kpis: Array.isArray(detail.kpis) ? detail.kpis : [],
        uniName: baseUni?.name || '',
        city: baseUni?.city || '',
        hotMajors: baseUni?.hotMajors || '',
        maxScore: baseUni?.maxScore || '',
        tuition: baseUni?.tuition || '',
        methods: baseUni?.methods || '',
        fromStaticFallback: Boolean(detail.fromStaticFallback),
      });
      setSlugLocked(true);
      setEditorMode('visual');
      setViewLayout('split');
      setSection('articles');
      setTimeout(() => {
        if (rteRef.current) rteRef.current.innerHTML = detail.contentHtml || '';
      }, 30);
    } catch (err) {
      toast.error(`Không tải được chi tiết bài viết: ${friendlyError(err)}`);
    } finally {
      setLoadingEditor(false);
    }
  };

  const syncVisualToDraft = useCallback(() => {
    if (editorMode === 'visual' && rteRef.current) {
      const html = rteRef.current.innerHTML;
      setDraft((d) => (d ? { ...d, contentHtml: html } : d));
      return html;
    }
    return draft?.contentHtml || '';
  }, [editorMode, draft?.contentHtml]);

  const execRte = (cmd, val = null) => {
    if (editorMode !== 'visual' || !rteRef.current) return;
    rteRef.current.focus();
    document.execCommand(cmd, false, val);
    syncVisualToDraft();
  };

  const insertHtmlBlock = (htmlBlock) => {
    if (editorMode === 'visual' && rteRef.current) {
      rteRef.current.focus();
      document.execCommand('insertHTML', false, htmlBlock);
      syncVisualToDraft();
    } else {
      setDraft((d) => (d ? { ...d, contentHtml: `${d.contentHtml || ''}\n${htmlBlock}` } : d));
    }
  };

  const handleInsertLink = () => {
    const url = window.prompt('Nhập đường dẫn liên kết (URL):', 'https://www.elecai.id.vn/');
    if (!url) return;
    execRte('createLink', url.trim());
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, { maxW: 1200, quality: 0.78 });
      setDraft((d) => (d ? { ...d, coverImage: dataUrl } : d));
      toast.success('Đã tải & tối ưu ảnh bìa.');
    } catch (err) {
      toast.error(err?.message || 'Không tải được ảnh.');
    }
  };

  const handleUploadBodyImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file, { maxW: 1100, quality: 0.78 });
      insertHtmlBlock(`<figure style="margin:16px 0;"><img src="${dataUrl}" alt="Hình minh họa" style="width:100%;border-radius:14px;display:block;" /></figure><p></p>`);
      toast.success('Đã chèn ảnh vào nội dung bài viết.');
    } catch (err) {
      toast.error(err?.message || 'Không tải được ảnh.');
    }
  };

  const handleSaveDraft = async (overrideStatus = null) => {
    if (!draft) return;
    const title = String(draft.title || '').trim();
    if (!title) {
      toast.error('Vui lòng nhập tiêu đề bài viết.');
      return;
    }
    const latestHtml = editorMode === 'visual' && rteRef.current
      ? rteRef.current.innerHTML
      : (draft.contentHtml || '');
    const nextStatus = overrideStatus || draft.status || 'published';
    const tags = String(draft.tagsText || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingEditor(true);
    try {
      const payload = {
        ...draft,
        title,
        slug: draft.slug || slugifyVietnamese(title),
        status: nextStatus,
        contentHtml: latestHtml,
        tags,
      };
      if (draft.kind === 'university') {
        await saveBaoElecUniversityPage(payload, adminUser);
        toast.success(`Đã cập nhật trực tiếp hồ sơ trường ${payload.schoolCode || payload.slug} lên Báo ELEC AI!`);
      } else {
        const saved = await saveBaoElecArticle(payload, adminUser);
        setDraft((d) => (d ? { ...d, slug: saved.slug, previousSlug: saved.slug, status: saved.status } : d));
        toast.success(
          nextStatus === 'published'
            ? `Đã xuất bản "${saved.title}" lên Báo ELEC AI thời gian thực!`
            : `Đã lưu trạng thái (${BAOELEC_STATUS_META[nextStatus]?.label || nextStatus}).`
        );
      }
      setDraft((d) => (d ? { ...d, status: nextStatus, contentHtml: latestHtml } : d));
    } catch (err) {
      toast.error(`Lưu thất bại: ${friendlyError(err)}`);
    } finally {
      setSavingEditor(false);
    }
  };

  const handleQuickToggleArticle = async (entry, patch) => {
    if (entry.kind !== 'article') return;
    try {
      const detail = await loadBaoElecPageDetail(entry.slug, { kind: 'article', baseEntry: entry.raw });
      await saveBaoElecArticle({
        ...entry.raw,
        ...detail,
        previousSlug: entry.slug,
        ...patch,
      }, adminUser);
      toast.success('Đã cập nhật trạng thái bài viết realtime.');
    } catch (err) {
      toast.error(friendlyError(err));
    }
  };

  const handleSaveQuickUni = async () => {
    if (!quickUniModal) return;
    setSavingQuickUni(true);
    try {
      const existing = await loadBaoElecPageDetail(quickUniModal.slug, {
        kind: 'university',
        baseEntry: quickUniModal,
      });
      await saveBaoElecUniversityPage({
        ...existing,
        slug: quickUniModal.slug,
        uniName: quickUniModal.name,
        schoolCode: quickUniModal.code,
        category: quickUniModal.tag,
        city: quickUniModal.city,
        hotMajors: quickUniModal.hotMajors,
        maxScore: quickUniModal.maxScore,
        tuition: quickUniModal.tuition,
        methods: quickUniModal.methods,
        coverImage: quickUniModal.image,
      }, adminUser);
      toast.success(`Đã lưu dữ liệu trường ${quickUniModal.code || quickUniModal.name} lên Cloud!`);
      setQuickUniModal(null);
    } catch (err) {
      toast.error(`Không lưu được: ${friendlyError(err)}`);
    } finally {
      setSavingQuickUni(false);
    }
  };

  const statsSummary = useMemo(() => {
    const totalArticles = articles.length;
    const publishedCount = articles.filter((a) => a.status === 'published' && (a.publishedAtMs || 0) <= nowClock.getTime()).length;
    const pendingCount = articles.filter((a) => a.status !== 'published' || (a.publishedAtMs || 0) > nowClock.getTime()).length;
    const editedUnis = universities.filter((u) => u.isEdited).length;
    return { totalArticles, publishedCount, pendingCount, editedUnis };
  }, [articles, universities, nowClock]);

  const draftStats = useMemo(() => measureArticleStats(draft?.contentHtml || ''), [draft?.contentHtml]);

  const body = (
    <div className="becms-wrap">
      {/* ── Thanh trạng thái Thời gian thực & Điều hướng nhanh ── */}
      <div className="becms-livebar">
        <div className="becms-live-left">
          <span className="becms-live-pill">
            <span className="becms-live-dot" />
            <span>Đồng bộ Thời gian thực</span>
          </span>
          <span className="becms-clock">
            {nowClock.toLocaleTimeString('vi-VN', { hour12: false })} · {nowClock.toLocaleDateString('vi-VN')}
          </span>
          <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
            Đồng bộ gần nhất: {new Date(lastSyncMs).toLocaleTimeString('vi-VN')}
          </span>
        </div>

        <div className="becms-live-actions">
          <a href="/baoelec/" target="_blank" rel="noopener noreferrer" className="becms-btn">
            Mở Báo ELEC AI ↗
          </a>
          <button type="button" className="becms-btn pri" onClick={openNewArticle}>
            + Đăng bài mới
          </button>
        </div>
      </div>

      {/* ── Điều hướng 3 phân hệ CMS (khi chưa ở màn Editor chi tiết) ── */}
      {!draft && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div className="becms-tabs" role="tablist">
            <button
              type="button"
              className={`becms-tab ${section === 'overview' ? 'is-active' : ''}`}
              onClick={() => setSection('overview')}
            >
              <span>Tổng quan</span>
            </button>
            <button
              type="button"
              className={`becms-tab ${section === 'articles' ? 'is-active' : ''}`}
              onClick={() => setSection('articles')}
            >
              <span>Tất cả bài viết &amp; Đề án</span>
              <span className="becms-tab-count">{unifiedEntries.length}</span>
            </button>
            <button
              type="button"
              className={`becms-tab ${section === 'universities' ? 'is-active' : ''}`}
              onClick={() => setSection('universities')}
            >
              <span>Dữ liệu 105 Trường ĐH</span>
              <span className="becms-tab-count">{universities.length}</span>
            </button>
          </div>
          {loadingCloud && (
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Đang đồng bộ dữ liệu Firestore...</span>
          )}
        </div>
      )}

      {/* ============================================================
          VIEW 1: TỔNG QUAN CMS
         ============================================================ */}
      {!draft && section === 'overview' && (
        <>
          <div className="becms-kpi-grid">
            <div className="becms-kpi-card">
              <span>Tổng nội dung công khai</span>
              <strong>{statsSummary.totalArticles + universities.length}</strong>
              <small>{statsSummary.totalArticles} bài báo + {universities.length} hồ sơ trường</small>
            </div>
            <div className="becms-kpi-card">
              <span>Bài viết đã xuất bản</span>
              <strong>{statsSummary.publishedCount}</strong>
              <small>Đang hiển thị live trên /baoelec/</small>
            </div>
            <div className="becms-kpi-card">
              <span>Hẹn giờ / Bản nháp</span>
              <strong>{statsSummary.pendingCount}</strong>
              <small>Tự mở khi tới giờ hẹn</small>
            </div>
            <div className="becms-kpi-card">
              <span>Trường đã sửa trên Cloud</span>
              <strong>{statsSummary.editedUnis}/{universities.length}</strong>
              <small>Đồng bộ realtime qua siteConfig</small>
            </div>
          </div>

          <div className="becms-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Bài viết &amp; Hồ sơ mới cập nhật</h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Bấm “Sửa chi tiết” để chỉnh sửa trực tiếp nội dung, ảnh bìa, bảng điểm chuẩn hoặc hẹn giờ xuất bản.
                </p>
              </div>
              <button type="button" className="becms-btn" onClick={() => setSection('articles')}>
                Xem toàn bộ {unifiedEntries.length} bài →
              </button>
            </div>

            <div className="becms-table-wrap">
              <table className="becms-table">
                <thead>
                  <tr>
                    <th>Tiêu đề &amp; Ảnh bìa</th>
                    <th>Loại / Chuyên mục</th>
                    <th>Trạng thái</th>
                    <th>Thời gian đăng / Cập nhật</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {unifiedEntries.slice(0, 10).map((item) => {
                    const stMeta = BAOELEC_STATUS_META[item.status] || BAOELEC_STATUS_META.published;
                    return (
                      <tr key={item.key}>
                        <td>
                          <div className="becms-row-media">
                            <img src={item.coverImage} alt="" className="becms-row-thumb" onError={(e) => { e.currentTarget.src = '/baoelec/assets/images/universities/hust-library.jpg'; }} />
                            <div>
                              <div className="becms-row-title">{item.title}</div>
                              <div className="becms-row-sub">
                                <span>/{item.slug}</span>
                                {item.featured && <span className="becms-badge purple">Nổi bật</span>}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`becms-badge ${item.kind === 'university' ? 'blue' : 'purple'}`}>
                            {item.kind === 'university' ? `ĐH ${item.schoolCode || ''}` : item.category}
                          </span>
                        </td>
                        <td>
                          <span className={`becms-badge ${stMeta.tone}`}>{stMeta.label}</span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                          {item.publishedAtMs ? formatVnDateTime(item.publishedAtMs) : 'Hồ sơ gốc 2026'}
                        </td>
                        <td>
                          <div className="becms-row-acts">
                            <button type="button" className="becms-btn sm pri" onClick={() => openEditEntry(item)} disabled={loadingEditor}>
                              Sửa chi tiết
                            </button>
                            <a href={item.liveUrl} target="_blank" rel="noopener noreferrer" className="becms-btn sm">
                              Xem ↗
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================================================
          VIEW 2: DANH SÁCH TOÀN BỘ BÀI VIẾT (TIN TỨC + 105 HỒ SƠ ĐH)
         ============================================================ */}
      {!draft && section === 'articles' && (
        <>
          <div className="becms-toolbar">
            <div className="becms-filter-pills">
              {[
                { id: 'all', label: `Tất cả (${unifiedEntries.length})` },
                { id: 'editorial', label: `Tin tức & Cẩm nang (${articles.length})` },
                { id: 'university', label: `Hồ sơ 105 Trường (${universities.length})` },
                { id: 'published', label: 'Đã xuất bản' },
                { id: 'scheduled', label: 'Hẹn giờ' },
                { id: 'draft', label: 'Bản nháp' },
                { id: 'featured', label: 'Nổi bật' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`becms-pill-btn ${articleFilter === f.id ? 'is-on' : ''}`}
                  onClick={() => setArticleFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <input
              type="search"
              className="becms-search-input"
              placeholder="Tìm bài viết, mã trường (NEU, BKA...), slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="becms-card">
            <div className="becms-table-wrap">
              <table className="becms-table">
                <thead>
                  <tr>
                    <th>Bài viết / Trường ĐH</th>
                    <th>Chuyên mục</th>
                    <th>Trạng thái &amp; Giờ đăng</th>
                    <th>Tác giả / Nguồn</th>
                    <th style={{ textAlign: 'right' }}>Chỉnh sửa chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
                        Không tìm thấy bài viết phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((item) => {
                      const stMeta = BAOELEC_STATUS_META[item.status] || BAOELEC_STATUS_META.published;
                      const isScheduledFuture = item.status === 'scheduled' && item.publishedAtMs > nowClock.getTime();
                      return (
                        <tr key={item.key}>
                          <td>
                            <div className="becms-row-media">
                              <img src={item.coverImage} alt="" className="becms-row-thumb" loading="lazy" />
                              <div>
                                <div className="becms-row-title">{item.title}</div>
                                <div className="becms-row-sub">
                                  <span>{item.slug}</span>
                                  {item.featured && <span className="becms-badge purple">Ghim trang chủ</span>}
                                  {item.isCustomCloud && <span className="becms-badge green">Cloud Live</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`becms-badge ${item.kind === 'university' ? 'blue' : 'purple'}`}>
                              {item.kind === 'university' ? `ĐH · ${item.category}` : item.category}
                            </span>
                          </td>
                          <td>
                            <span className={`becms-badge ${stMeta.tone}`}>
                              {isScheduledFuture ? 'Chờ giờ đăng' : stMeta.label}
                            </span>
                            <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 3 }}>
                              {item.publishedAtMs ? formatVnDateTime(item.publishedAtMs) : 'Bản tĩnh 2026'}
                            </div>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                            {item.author}
                          </td>
                          <td>
                            <div className="becms-row-acts">
                              <button
                                type="button"
                                className="becms-btn sm pri"
                                disabled={loadingEditor}
                                onClick={() => openEditEntry(item)}
                              >
                                Sửa chi tiết
                              </button>
                              <a href={item.liveUrl} target="_blank" rel="noopener noreferrer" className="becms-btn sm">
                                Xem ↗
                              </a>
                              {item.kind === 'article' && (
                                <>
                                  <button
                                    type="button"
                                    className="becms-btn sm"
                                    onClick={() => handleQuickToggleArticle(item, { featured: !item.featured })}
                                  >
                                    {item.featured ? 'Bỏ ghim' : 'Ghim'}
                                  </button>
                                  <button
                                    type="button"
                                    className="becms-btn sm"
                                    onClick={() => handleQuickToggleArticle(item, {
                                      status: item.status === 'published' ? 'draft' : 'published',
                                      publishedAtMs: Date.now(),
                                    })}
                                  >
                                    {item.status === 'published' ? 'Ẩn' : 'Đăng'}
                                  </button>
                                  <button
                                    type="button"
                                    className="becms-btn sm danger"
                                    onClick={() => setConfirmDelete(item)}
                                  >
                                    Xóa
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================================================
          VIEW 3: QUẢN LÝ DỮ LIỆU 105 TRƯỜNG ĐẠI HỌC
         ============================================================ */}
      {!draft && section === 'universities' && (
        <>
          <div className="becms-toolbar">
            <div className="becms-filter-pills">
              {uniTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`becms-pill-btn ${uniGroupFilter === t ? 'is-on' : ''}`}
                  onClick={() => setUniGroupFilter(t)}
                >
                  {t === 'all' ? `Tất cả (${universities.length})` : t}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="becms-search-input"
              placeholder="Tìm tên trường, mã trường, ngành, tỉnh thành..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="becms-card">
            <div className="becms-table-wrap">
              <table className="becms-table">
                <thead>
                  <tr>
                    <th>Trường Đại học</th>
                    <th>Mã · Nhóm</th>
                    <th>Điểm cao nhất</th>
                    <th>Học phí</th>
                    <th>Ngành nổi bật</th>
                    <th style={{ textAlign: 'right' }}>Sửa nhanh / Sửa bài</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUniversities.map((u) => (
                    <tr key={u.slug}>
                      <td>
                        <div className="becms-row-media">
                          <img src={resolveBaoElecMediaUrl(u.image)} alt="" className="becms-row-thumb" loading="lazy" />
                          <div>
                            <div className="becms-row-title">{u.name}</div>
                            <div className="becms-row-sub">
                              <span>{u.city || 'Việt Nam'}</span>
                              {u.isEdited && <span className="becms-badge green">Đã sửa Cloud</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="becms-badge blue">{u.code || 'ĐH'}</span>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 3 }}>{u.tag}</div>
                      </td>
                      <td>
                        <strong style={{ color: '#1d4ed8' }}>{u.maxScore}</strong>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>{u.tuition}</td>
                      <td style={{ fontSize: '0.8rem', maxWidth: 260, color: '#475569' }}>{u.hotMajors}</td>
                      <td>
                        <div className="becms-row-acts">
                          <button
                            type="button"
                            className="becms-btn sm"
                            onClick={() => setQuickUniModal({ ...u })}
                          >
                            Sửa thông số
                          </button>
                          <button
                            type="button"
                            className="becms-btn sm pri"
                            disabled={loadingEditor}
                            onClick={() =>
                              openEditEntry({
                                kind: 'university',
                                slug: u.slug,
                                title: u.name,
                                category: u.tag,
                                schoolCode: u.code,
                                coverImage: resolveBaoElecMediaUrl(u.image),
                                raw: u,
                              })
                            }
                          >
                            Sửa bài chi tiết
                          </button>
                          <a
                            href={`/baoelec/pages/chi-tiet/${encodeURIComponent(u.slug)}.html`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="becms-btn sm"
                          >
                            Xem ↗
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================================================
          STUDIO SOẠN THẢO CHUYÊN NGHIỆP (RICH EDITOR + LIVE PREVIEW)
         ============================================================ */}
      {draft && (
        <div className="becms-studio">
          <div className="becms-studio-head">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                className="becms-btn"
                onClick={() => setDraft(null)}
              >
                ← Quay lại danh sách
              </button>
              <span className={`becms-badge ${draft.kind === 'university' ? 'blue' : 'purple'}`}>
                {draft.kind === 'university' ? `Đề án Trường: ${draft.schoolCode || draft.slug}` : 'Bài viết Báo ELEC AI'}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                {draftStats.words} từ · ~{draftStats.readMinutes} phút đọc
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <div className="becms-tabs" style={{ padding: 3 }}>
                {[
                  { id: 'editor', label: 'Soạn thảo' },
                  { id: 'split', label: 'Chia đôi Live' },
                  { id: 'preview', label: 'Xem trước' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`becms-tab ${viewLayout === m.id ? 'is-active' : ''}`}
                    style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                    onClick={() => {
                      syncVisualToDraft();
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
                disabled={savingEditor}
                onClick={() => handleSaveDraft('draft')}
              >
                Lưu nháp
              </button>
              <button
                type="button"
                className="becms-btn pri"
                disabled={savingEditor}
                onClick={() => handleSaveDraft('published')}
              >
                {savingEditor ? 'Đang xuất bản...' : 'Xuất bản trực tiếp'}
              </button>
            </div>
          </div>

          <div className={`becms-studio-grid ${viewLayout === 'split' ? 'is-split' : ''}`}>
            {/* ── Cột soạn thảo chính ── */}
            {viewLayout !== 'preview' && (
              <div className="becms-editor-card">
                <input
                  type="text"
                  className="becms-title-input"
                  placeholder="Nhập tiêu đề bài viết thật thu hút..."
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

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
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
                          style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.74rem', cursor: 'pointer', fontWeight: 700 }}
                        >
                          Tạo lại theo tiêu đề
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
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
                    <div className="becms-field-label"><span>Tóm tắt ngắn (Sapo / Excerpt)</span></div>
                    <input
                      type="text"
                      className="becms-input"
                      placeholder="1–2 câu mô tả trọng tâm hiển thị trên thẻ bài viết..."
                      value={draft.excerpt}
                      onChange={(e) => setDraft((d) => ({ ...d, excerpt: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Rich Editor Toolbar */}
                <div>
                  <div className="becms-rte-toolbar">
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<h2>')}>H2</button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<h3>')}>H3</button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<p>')}>Đoạn</button>
                    <span className="becms-rte-sep" />
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('bold')}><b>B</b></button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('italic')}><i>I</i></button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('underline')}><u>U</u></button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('insertUnorderedList')}>• Danh sách</button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('insertOrderedList')}>1. Số</button>
                    <button type="button" className="becms-rte-btn" onClick={() => execRte('formatBlock', '<blockquote>')}>Trích dẫn</button>
                    <span className="becms-rte-sep" />
                    <button type="button" className="becms-rte-btn" onClick={handleInsertLink}>+ Link</button>
                    <button type="button" className="becms-rte-btn" onClick={() => bodyImgInputRef.current?.click()}>+ Ảnh máy</button>
                    <button type="button" className="becms-rte-btn" onClick={() => insertHtmlBlock(QUICK_HTML_BLOCKS.tldr)}>+ Hộp TL;DR</button>
                    <button type="button" className="becms-rte-btn" onClick={() => insertHtmlBlock(QUICK_HTML_BLOCKS.table)}>+ Bảng điểm</button>
                    <button type="button" className="becms-rte-btn" onClick={() => insertHtmlBlock(QUICK_HTML_BLOCKS.cta)}>+ CTA ELEC</button>
                    <button type="button" className="becms-rte-btn" onClick={() => insertHtmlBlock(QUICK_HTML_BLOCKS.faq)}>+ FAQ</button>
                    <span className="becms-rte-sep" />
                    <button
                      type="button"
                      className="becms-rte-btn"
                      onClick={() => {
                        syncVisualToDraft();
                        setEditorMode((m) => (m === 'visual' ? 'html' : 'visual'));
                      }}
                    >
                      {editorMode === 'visual' ? '</> Mã HTML' : 'Trực quan'}
                    </button>
                  </div>

                  {editorMode === 'visual' ? (
                    <div
                      ref={rteRef}
                      className="becms-rte-canvas"
                      contentEditable
                      suppressContentEditableWarning
                      onInput={syncVisualToDraft}
                      onBlur={syncVisualToDraft}
                    />
                  ) : (
                    <textarea
                      className="becms-html-source"
                      value={draft.contentHtml}
                      onChange={(e) => setDraft((d) => ({ ...d, contentHtml: e.target.value }))}
                    />
                  )}

                  <input
                    ref={bodyImgInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleUploadBodyImage}
                  />
                </div>
              </div>
            )}

            {/* ── Cột Preview trực tiếp HOẶC Thanh Inspector xuất bản ── */}
            {viewLayout === 'split' || viewLayout === 'preview' ? (
              <div className="becms-preview-pane">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className="becms-badge blue">LIVE PREVIEW · {previewDevice === 'mobile' ? 'Di động (390px)' : 'Máy tính'}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="becms-btn sm" onClick={() => setPreviewDevice('desktop')}>Desktop</button>
                    <button type="button" className="becms-btn sm" onClick={() => setPreviewDevice('mobile')}>Mobile</button>
                  </div>
                </div>
                <div style={{ maxWidth: previewDevice === 'mobile' ? 390 : '100%', margin: '0 auto' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#2563eb' }}>
                    {draft.category} {draft.schoolCode ? `· ${draft.schoolCode}` : ''}
                  </div>
                  <h1 style={{ fontSize: '1.55rem', fontWeight: 900, margin: '6px 0 8px', lineHeight: 1.25 }}>
                    {draft.title || 'Tiêu đề bài viết sẽ hiển thị tại đây'}
                  </h1>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: 10 }}>
                    Tác giả: <b>{draft.author}</b> · {formatVnDateTime(draft.publishedAtMs)} · ~{draftStats.readMinutes} phút đọc
                  </div>
                  {draft.coverImage && (
                    <img src={resolveBaoElecMediaUrl(draft.coverImage)} alt="" className="becms-preview-cover" />
                  )}
                  {Array.isArray(draft.kpis) && draft.kpis.length > 0 && (
                    <div className="becms-kpi-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginBottom: 12 }}>
                      {draft.kpis.map((k, idx) => (
                        <div key={idx} className="becms-kpi-card" style={{ padding: '10px 12px' }}>
                          <span>{k.label}</span>
                          <strong style={{ fontSize: '1.1rem' }}>{k.value}</strong>
                          <small>{k.note}</small>
                        </div>
                      ))}
                    </div>
                  )}
                  <div
                    className="becms-rte-canvas"
                    style={{ border: 'none', padding: 0, maxHeight: 'none', background: 'transparent' }}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(draft.contentHtml || '') }}
                  />
                </div>
              </div>
            ) : null}

            {/* Thanh Inspector xuất bản (luôn hiện ở chế độ Soạn thảo, hoặc ngay dưới ở chế độ Chia đôi) */}
            {viewLayout !== 'preview' && (
              <aside className="becms-editor-card" style={viewLayout === 'split' ? { gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 } : undefined}>
                {/* 1. Thời gian thực & Lịch đăng */}
                <div>
                  <div className="becms-field-label">
                    <span>Trạng thái &amp; Thời gian thực</span>
                    <button
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, publishedAtMs: Date.now() }))}
                      style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Lấy giờ hiện tại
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
                    <div className="becms-field-label"><span>Ngày giờ xuất bản (GMT+7)</span></div>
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

                {/* 2. Phân loại, Trường ĐH, Tác giả & Tags */}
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
                    <div className="becms-field-label"><span>Liên kết trường ĐH (tùy chọn)</span></div>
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

                  <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <div className="becms-field-label"><span>Tác giả</span></div>
                      <input
                        type="text"
                        className="becms-input"
                        value={draft.author}
                        onChange={(e) => setDraft((d) => ({ ...d, author: e.target.value }))}
                      />
                    </div>
                    <div>
                      <div className="becms-field-label"><span>Tags (phân cách dấu phẩy)</span></div>
                      <input
                        type="text"
                        className="becms-input"
                        value={draft.tagsText}
                        onChange={(e) => setDraft((d) => ({ ...d, tagsText: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Ảnh bìa & Thư viện 105 ảnh trường */}
                <div>
                  <div className="becms-field-label"><span>Ảnh bìa bài viết</span></div>
                  {draft.coverImage && (
                    <img
                      src={resolveBaoElecMediaUrl(draft.coverImage)}
                      alt=""
                      style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 12, marginBottom: 8, border: '1px solid rgba(15,23,42,0.1)' }}
                    />
                  )}
                  <input
                    type="text"
                    className="becms-input"
                    placeholder="Dán URL ảnh hoặc chọn bên dưới..."
                    value={draft.coverImage}
                    onChange={(e) => setDraft((d) => ({ ...d, coverImage: e.target.value }))}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="becms-btn sm" onClick={() => coverImgInputRef.current?.click()}>
                      Tải ảnh từ máy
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

                {/* 4. SEO & Khối chỉ số KPI */}
                <div>
                  <div className="becms-field-label"><span>Tối ưu SEO &amp; Google Preview</span></div>
                  <div className="becms-seo-box">
                    <div className="becms-seo-url">
                      https://www.elecai.id.vn/baoelec/{draft.kind === 'university' ? `pages/chi-tiet/${draft.slug}.html` : `pages/bai-viet.html?slug=${draft.slug || '...'}`}
                    </div>
                    <div className="becms-seo-title">{draft.seoTitle || draft.title || 'Tiêu đề SEO'}</div>
                    <div className="becms-seo-desc">{draft.seoDesc || draft.excerpt || 'Mô tả hiển thị trên kết quả tìm kiếm Google.'}</div>
                  </div>
                  <input
                    type="text"
                    className="becms-input"
                    style={{ marginTop: 8 }}
                    placeholder="SEO Title tùy chỉnh"
                    value={draft.seoTitle}
                    onChange={(e) => setDraft((d) => ({ ...d, seoTitle: e.target.value }))}
                  />
                  <textarea
                    rows={2}
                    className="becms-textarea"
                    style={{ marginTop: 8 }}
                    placeholder="Meta Description (khoảng 140–160 ký tự)"
                    value={draft.seoDesc}
                    onChange={(e) => setDraft((d) => ({ ...d, seoDesc: e.target.value }))}
                  />

                  <div style={{ marginTop: 12 }}>
                    <div className="becms-field-label">
                      <span>4 Chỉ số KPI nổi bật đầu bài</span>
                      <button
                        type="button"
                        onClick={() => setDraft((d) => ({
                          ...d,
                          kpis: d.kpis?.length ? d.kpis : [
                            { label: 'Chỉ tiêu', value: '2026', note: 'Toàn khóa' },
                            { label: 'Điểm chuẩn', value: '27.5 đ', note: 'THPTQG' },
                            { label: 'Học phí', value: '25–40 tr', note: 'Mỗi năm' },
                            { label: 'Tổ hợp', value: 'A00, A01', note: 'Chủ lực' },
                          ],
                        }))}
                        style={{ border: 'none', background: 'none', color: '#2563eb', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {draft.kpis?.length ? 'Đang bật KPI' : '+ Tạo 4 ô KPI'}
                      </button>
                    </div>
                    {Array.isArray(draft.kpis) && draft.kpis.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {draft.kpis.slice(0, 4).map((kpi, idx) => (
                          <div key={idx} style={{ padding: 7, borderRadius: 10, background: 'rgba(148,163,184,0.08)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <input
                              className="becms-input"
                              style={{ padding: '4px 7px', fontSize: '0.74rem' }}
                              placeholder="Nhãn"
                              value={kpi.label || ''}
                              onChange={(e) => setDraft((d) => {
                                const next = [...(d.kpis || [])];
                                next[idx] = { ...next[idx], label: e.target.value };
                                return { ...d, kpis: next };
                              })}
                            />
                            <input
                              className="becms-input"
                              style={{ padding: '4px 7px', fontSize: '0.78rem', fontWeight: 700 }}
                              placeholder="Giá trị"
                              value={kpi.value || ''}
                              onChange={(e) => setDraft((d) => {
                                const next = [...(d.kpis || [])];
                                next[idx] = { ...next[idx], value: e.target.value };
                                return { ...d, kpis: next };
                              })}
                            />
                            <input
                              className="becms-input"
                              style={{ padding: '4px 7px', fontSize: '0.72rem' }}
                              placeholder="Ghi chú"
                              value={kpi.note || ''}
                              onChange={(e) => setDraft((d) => {
                                const next = [...(d.kpis || [])];
                                next[idx] = { ...next[idx], note: e.target.value };
                                return { ...d, kpis: next };
                              })}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      )}

      {/* ── Modal chọn nhanh ảnh bìa từ 105 ảnh khuôn viên trường ── */}
      {galleryOpen && (
        <Modal
          onClose={() => setGalleryOpen(false)}
          title="Thư viện ảnh khuôn viên 105 trường Đại học"
          subtitle="Chọn trực tiếp ảnh thật đang có sẵn trong hệ thống Báo ELEC AI"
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
              .slice(0, 48)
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

      {/* ── Modal sửa nhanh thông số 1 trường ĐH ── */}
      {quickUniModal && (
        <Modal
          onClose={() => setQuickUniModal(null)}
          title={`Sửa thông số: ${quickUniModal.name}`}
          subtitle="Thay đổi sẽ cập nhật realtime bảng Điểm chuẩn, Học phí & So sánh trên Báo ELEC AI"
          foot={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="becms-btn" onClick={() => setQuickUniModal(null)}>Đóng</button>
              <button type="button" className="becms-btn pri" disabled={savingQuickUni} onClick={handleSaveQuickUni}>
                {savingQuickUni ? 'Đang lưu...' : 'Lưu lên Cloud'}
              </button>
            </div>
          }
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <div className="becms-field-label"><span>Tên trường</span></div>
              <input className="becms-input" value={quickUniModal.name || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, name: e.target.value }))} />
            </div>
            <div>
              <div className="becms-field-label"><span>Mã xét tuyển</span></div>
              <input className="becms-input" value={quickUniModal.code || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, code: e.target.value }))} />
            </div>
            <div>
              <div className="becms-field-label"><span>Nhóm ngành</span></div>
              <input className="becms-input" value={quickUniModal.tag || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, tag: e.target.value }))} />
            </div>
            <div>
              <div className="becms-field-label"><span>Điểm chuẩn cao nhất</span></div>
              <input className="becms-input" value={quickUniModal.maxScore || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, maxScore: e.target.value }))} />
            </div>
            <div>
              <div className="becms-field-label"><span>Học phí tham khảo</span></div>
              <input className="becms-input" value={quickUniModal.tuition || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, tuition: e.target.value }))} />
            </div>
            <div>
              <div className="becms-field-label"><span>Tỉnh / Thành phố</span></div>
              <input className="becms-input" value={quickUniModal.city || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, city: e.target.value }))} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="becms-field-label"><span>Ngành nổi bật</span></div>
              <input className="becms-input" value={quickUniModal.hotMajors || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, hotMajors: e.target.value }))} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="becms-field-label"><span>Phương thức xét tuyển</span></div>
              <input className="becms-input" value={quickUniModal.methods || ''} onChange={(e) => setQuickUniModal((q) => ({ ...q, methods: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}

      {/* ── Xác nhận xóa bài viết ── */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
        title="Xóa bài viết khỏi Báo ELEC AI?"
        body={confirmDelete ? `Bài viết "${confirmDelete.title}" sẽ bị gỡ khỏi danh sách công khai ngay lập tức.` : ''}
        okLabel="Xóa bài viết"
        danger
        onConfirm={async () => {
          const target = confirmDelete;
          setConfirmDelete(null);
          if (!target) return;
          try {
            await deleteBaoElecArticle(target.slug, adminUser);
            toast.success(`Đã xóa bài viết "${target.title}".`);
          } catch (err) {
            toast.error(friendlyError(err));
          }
        }}
      />
    </div>
  );

  if (embedded) return body;

  return (
    <AdminShell
      active="baoelec"
      onChange={(k) => (onNavigate ? onNavigate(k) : (window.location.hash = k === 'dashboard' ? 'admin' : `admin/${k}`))}
    >
      <Topbar
        title="Báo ELEC AI · Quản trị Tuyển sinh"
        subtitle="Đăng bài thời gian thực, sửa chi tiết 105 trường đại học & đồng bộ công khai"
      />
      {body}
    </AdminShell>
  );
}
