/* ============================================================
   BaoElecManager.jsx — Cổng Quản Trị Xuất Bản & 105 Trường ĐH Báo ELEC AI
   ------------------------------------------------------------
   • Đồng bộ thời gian thực (onSnapshot) qua Firestore `siteConfig/*`
   • Điều hướng 3 phân hệ gọn gàng: Tổng quan, Bài viết & Đề án, 105 Trường ĐH
   • Gắn trực tiếp Pro Studio Editor (BaoElecArticleEditor) cho sửa chi tiết
   ============================================================ */

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import {
  BAOELEC_STATUS_META,
  deleteBaoElecArticle,
  formatVnDateTime,
  getAvailableCampusCovers,
  loadBaoElecPageDetail,
  resolveBaoElecMediaUrl,
  saveBaoElecArticle,
  saveBaoElecUniversityPage,
  slugifyVietnamese,
  subscribeBaoElecArticles,
  subscribeBaoElecUniversities,
} from '../../lib/baoelecCmsService.js';
import AdminShell, { Topbar } from './AdminShell.jsx';
import { ConfirmDialog, Modal, useToast } from './AdminUI.jsx';
import { friendlyError } from './adminUtils.js';
import BaoElecArticleEditor from './BaoElecArticleEditor.jsx';
import BaoElecBannersTab from './BaoElecBannersTab.jsx';
import '../../styles/baoelec-admin.css';

function createBlankArticleDraft(adminUser) {
  const nowMs = Date.now();
  return {
    key: `new:${nowMs}`,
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
    coverCaption: '',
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
    scoreTableRows: [],
    faqs: [],
    sidebarCard: {
      title: 'Thông tin nhanh',
      items: [
        { label: 'Chuyên mục', value: 'Tuyển sinh 2026' },
        { label: 'Nguồn', value: 'Ban biên tập ELEC AI' },
      ],
    },
    established: '',
    address: '',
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

  /* ── Bộ lọc & Danh sách hợp nhất (Tin tức + 105 Trường ĐH) ── */
  const [articleFilter, setArticleFilter] = useState('all');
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

  /* ── Editor & Modals State ── */
  const [draft, setDraft] = useState(null);
  const [loadingEditor, setLoadingEditor] = useState(false);
  const [savingEditor, setSavingEditor] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [quickUniModal, setQuickUniModal] = useState(null);
  const [savingQuickUni, setSavingQuickUni] = useState(false);

  const openNewArticle = () => {
    setDraft(createBlankArticleDraft(adminUser));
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
        coverCaption: detail.coverCaption || '',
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
        scoreTableRows: Array.isArray(detail.scoreTableRows) ? detail.scoreTableRows : [],
        faqs: Array.isArray(detail.faqs) ? detail.faqs : [],
        sidebarCard: detail.sidebarCard || {
          title: `Hồ sơ ngắn ${detail.schoolCode || entry.schoolCode || ''}`.trim(),
          items: baseUni
            ? [
                { label: 'Trường', value: baseUni.name },
                { label: 'Khu vực', value: baseUni.city },
                { label: 'Nhóm ngành', value: baseUni.tag },
                { label: 'Học phí', value: baseUni.tuition },
              ]
            : [],
        },
        established: detail.established || '',
        address: detail.address || baseUni?.city || '',
        uniName: baseUni?.name || '',
        city: baseUni?.city || '',
        hotMajors: baseUni?.hotMajors || '',
        maxScore: baseUni?.maxScore || '',
        tuition: baseUni?.tuition || '',
        methods: baseUni?.methods || '',
        fromStaticFallback: Boolean(detail.fromStaticFallback),
      });
      setSection('articles');
    } catch (err) {
      toast.error(`Không tải được chi tiết bài viết: ${friendlyError(err)}`);
    } finally {
      setLoadingEditor(false);
    }
  };

  const handleSaveFromStudio = async (overrideStatus, latestHtml, onDoneClearLocal) => {
    if (!draft) return;
    const title = String(draft.title || '').trim();
    if (!title) {
      toast.error('Vui lòng nhập tiêu đề bài viết.');
      return;
    }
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
        contentHtml: latestHtml ?? draft.contentHtml ?? '',
        tags,
      };
      if (draft.kind === 'university') {
        await saveBaoElecUniversityPage(payload, adminUser);
        toast.success(`Đã xuất bản cập nhật trường ${payload.schoolCode || payload.slug} lên Báo ELEC AI!`);
      } else {
        const saved = await saveBaoElecArticle(payload, adminUser);
        setDraft((d) => (d ? { ...d, slug: saved.slug, previousSlug: saved.slug, status: saved.status } : d));
        toast.success(
          nextStatus === 'published'
            ? `Đã xuất bản "${saved.title}" lên Báo ELEC AI thời gian thực!`
            : `Đã lưu trạng thái (${BAOELEC_STATUS_META[nextStatus]?.label || nextStatus}).`
        );
      }
      setDraft((d) => (d ? { ...d, status: nextStatus, contentHtml: payload.contentHtml } : d));
      onDoneClearLocal?.();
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
      toast.success(`Đã lưu thông số trường ${quickUniModal.code || quickUniModal.name} lên Cloud!`);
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

  const body = (
    <div className="becms-wrap">
      {/* Khi đang mở Studio Soạn thảo thì dành toàn bộ không gian cho Studio */}
      {draft ? (
        <BaoElecArticleEditor
          draft={draft}
          setDraft={setDraft}
          universities={universities}
          campusCovers={campusCovers}
          saving={savingEditor}
          onSave={handleSaveFromStudio}
          onBack={() => setDraft(null)}
        />
      ) : (
        <>
          {/* Thanh điều khiển Thời gian thực + Sub-tabs gọn trên 1 hàng */}
          <div className="becms-livebar">
            <div className="becms-live-left">
              <div className="becms-tabs" role="tablist" style={{ border: 'none', padding: 3 }}>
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
                  <span>Bài viết &amp; Đề án</span>
                  <span className="becms-tab-count">{unifiedEntries.length}</span>
                </button>
                <button
                  type="button"
                  className={`becms-tab ${section === 'universities' ? 'is-active' : ''}`}
                  onClick={() => setSection('universities')}
                >
                  <span>105 Trường ĐH</span>
                  <span className="becms-tab-count">{universities.length}</span>
                </button>
                <button
                  type="button"
                  className={`becms-tab ${section === 'banners' ? 'is-active' : ''}`}
                  onClick={() => setSection('banners')}
                >
                  <span>Banner quảng cáo</span>
                  <span className="becms-tab-count">3</span>
                </button>
              </div>

              <span className="becms-live-pill">
                <span className="becms-live-dot" />
                <span>{nowClock.toLocaleTimeString('vi-VN', { hour12: false })} · {nowClock.toLocaleDateString('vi-VN')}</span>
              </span>
              {loadingCloud && (
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>Đang đồng bộ...</span>
              )}
            </div>

            <div className="becms-live-actions">
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Sync: {new Date(lastSyncMs).toLocaleTimeString('vi-VN')}
              </span>
              <a href="/baoelec/" target="_blank" rel="noopener noreferrer" className="becms-btn">
                Mở Báo ELEC AI ↗
              </a>
              <button type="button" className="becms-btn pri" onClick={openNewArticle}>
                + Đăng bài mới
              </button>
            </div>
          </div>

          {/* VIEW 1: TỔNG QUAN */}
          {section === 'overview' && (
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
                      Bấm “Sửa chi tiết” để mở Studio chỉnh nội dung, bảng điểm chuẩn, 4 KPI, FAQ &amp; Sidebar.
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
                                <img
                                  src={item.coverImage}
                                  alt=""
                                  className="becms-row-thumb"
                                  onError={(e) => { e.currentTarget.src = '/baoelec/assets/images/universities/hust-library.jpg'; }}
                                />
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

          {/* VIEW 2: TOÀN BỘ BÀI VIẾT & ĐỀ ÁN */}
          {section === 'articles' && (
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
                                  <img
                                    src={item.coverImage}
                                    alt=""
                                    className="becms-row-thumb"
                                    loading="lazy"
                                    onError={(e) => { e.currentTarget.src = '/baoelec/assets/images/universities/hust-library.jpg'; }}
                                  />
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

          {/* VIEW 3: 105 TRƯỜNG ĐẠI HỌC */}
          {section === 'universities' && (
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
                              <img
                                src={resolveBaoElecMediaUrl(u.image)}
                                alt=""
                                className="becms-row-thumb"
                                loading="lazy"
                                onError={(e) => { e.currentTarget.src = '/baoelec/assets/images/universities/hust-library.jpg'; }}
                              />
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
                              <button type="button" className="becms-btn sm" onClick={() => setQuickUniModal({ ...u })}>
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
          {/* VIEW 4: BANNER QUẢNG CÁO FULL-ẢNH */}
          {section === 'banners' && (
            <BaoElecBannersTab adminUser={adminUser} toast={toast} />
          )}
        </>
      )}

      {/* Modal sửa nhanh thông số 1 trường ĐH */}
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

      {/* Xác nhận xóa bài viết */}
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
