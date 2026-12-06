/* ============================================================
   baoelecCmsService.js — Dịch vụ CMS & Đồng bộ Thời gian thực Báo ELEC AI
   ------------------------------------------------------------
   • Lưu trữ & đồng bộ realtime qua Firebase Firestore `siteConfig/*`:
     - `siteConfig/baoelec_articles`     : Danh sách bài viết / tin tức / cẩm nang
     - `siteConfig/baoelec_universities` : Bản ghi đè nhanh dữ liệu 105 trường ĐH
     - `siteConfig/baoelec_page_<slug>`  : Nội dung chi tiết đầy đủ từng bài / từng trường
   • Bảo mật nhiều lớp: Giao diện Admin Gate + Firestore Rules (`allow write: if isAdmin()`).
   • Hỗ trợ nạp nội dung thật từ `/baoelec/pages/chi-tiet/<slug>.html` khi Admin mở sửa lần đầu.
   ============================================================ */

import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { supabase } from './supabase.js';
import { isAdmin } from './isAdmin.js';
import { sanitizeHtml } from './htmlSanitizer.js';
import { logAdminAction } from './adminAuditService.js';
import baseUniversities from '../../baoelec/data/universities.json';
import baseArticles from '../../baoelec/data/articles.json';

export const BAOELEC_CATEGORIES = [
  'Điểm chuẩn',
  'Đề án tuyển sinh',
  'Học phí',
  'Cẩm nang',
  'ĐGNL / TSA',
  'Tin nóng THPTQG',
  'Hướng nghiệp AI',
];

export const BAOELEC_STATUS_META = {
  published: { label: 'Đã xuất bản', tone: 'green' },
  scheduled: { label: 'Hẹn giờ đăng', tone: 'blue' },
  draft: { label: 'Bản nháp', tone: 'amber' },
};

const DOC_ARTICLES = 'baoelec_articles';
const DOC_UNIVERSITIES = 'baoelec_universities';
const DOC_BANNERS = 'baoelec_banners';
const DOC_PAGE_PREFIX = 'baoelec_page_';

export const DEFAULT_BAOELEC_BANNERS = {
  top: {
    enabled: true,
    imageUrl: '/baoelec/assets/images/banners/top-leaderboard.svg',
    href: 'https://www.elecai.id.vn/#virtual-exams',
    alt: 'Phòng Thi Ảo THPTQG & ĐGNL 2026 — ELEC Science AI',
    height: 108,
    openInNewTab: false,
  },
  left: {
    enabled: true,
    imageUrl: '/baoelec/assets/images/banners/side-left.svg',
    href: 'https://www.elecai.id.vn/#virtual-exams',
    alt: 'Luyện đề THPTQG 2026 chuẩn ma trận — ELEC AI',
    height: 460,
    openInNewTab: false,
  },
  right: {
    enabled: true,
    imageUrl: '/baoelec/assets/images/banners/side-right.svg',
    href: 'https://www.elecai.id.vn/#admission',
    alt: 'Đo độ vừa sức 105 Trường Đại học 2026 — ELEC AI',
    height: 460,
    openInNewTab: false,
  },
};

/** Chuyển chuỗi tiếng Việt thành URL slug sạch. */
export function slugifyVietnamese(raw = '') {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

/** Chuẩn hóa đường dẫn ảnh của baoelec để dùng được ở cả `/baoelec/` lẫn app chính (`/`). */
export function resolveBaoElecMediaUrl(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '/baoelec/assets/images/universities/hust-library.jpg';
  if (/^(https?:|data:image\/|\/)/i.test(s)) return s;
  const cleaned = s.replace(/^\.\.\//g, '').replace(/^\.\.\//g, '').replace(/^\.\//g, '');
  return `/baoelec/${cleaned}`;
}

/** Rút gọn ảnh về dạng lưu chung (ưu tiên `/baoelec/...` hoặc URL/dataURI hợp lệ). */
export function normalizeMediaForStorage(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '/baoelec/assets/images/universities/hust-library.jpg';
  if (s.startsWith('assets/')) return `/baoelec/${s}`;
  if (s.startsWith('../../assets/')) return `/baoelec/${s.slice(6)}`;
  return s;
}

/** Đếm số từ & ước tính phút đọc từ HTML. */
export function measureArticleStats(html = '') {
  const plain = String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = plain ? plain.split(' ').length : 0;
  const readMinutes = Math.max(1, Math.ceil(words / 210));
  return { words, readMinutes, plain };
}

/** Format thời gian theo múi giờ Việt Nam (HH:mm · DD/MM/YYYY). */
export function formatVnDateTime(input) {
  if (!input) return '—';
  const d = typeof input === 'number' ? new Date(input) : new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Chuyển timestamp ms/ISO sang giá trị `datetime-local` (`YYYY-MM-DDTHH:mm`). */
export function toDatetimeLocalValue(msOrIso) {
  const d = msOrIso ? new Date(msOrIso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Kiểm tra quyền Admin thực sự cho cổng CMS Báo ELEC AI.
 * Chấp nhận: Firebase Custom Claim `admin === true`, Firestore `users/{uid}.role === 'admin'`,
 * hoặc Supabase `profiles.role === 'admin'`.
 */
export async function verifyBaoElecAdminAccess(user) {
  if (!user) return { ok: false, reason: 'unauthenticated' };
  if (isAdmin(user)) return { ok: true, via: 'custom_claim' };

  const uid = user.uid || user.id;
  if (!uid) return { ok: false, reason: 'denied' };

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists() && snap.data()?.role === 'admin') {
      return { ok: true, via: 'firestore_role' };
    }
  } catch { /* check supabase next */ }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', uid)
      .maybeSingle();
    if (!error && data?.role === 'admin') {
      return { ok: true, via: 'supabase_role' };
    }
  } catch { /* fallback below */ }

  return { ok: false, reason: 'denied' };
}

/** Lấy danh sách gốc 105 trường ĐH + ảnh bìa có sẵn để chọn nhanh. */
export function getBaseUniversities() {
  return Array.isArray(baseUniversities) ? baseUniversities : [];
}

/** Danh sách các ảnh bìa trường có sẵn trong thư viện Báo ELEC AI. */
export function getAvailableCampusCovers() {
  const seen = new Set();
  const out = [];
  for (const u of getBaseUniversities()) {
    const src = resolveBaoElecMediaUrl(u.image);
    if (!src || seen.has(src)) continue;
    seen.add(src);
    out.push({ code: u.code, name: u.name, src });
  }
  return out;
}

function normalizeArticleRecord(art = {}, idx = 0) {
  const slug = slugifyVietnamese(art.slug || art.title || `bai-viet-${idx + 1}`) || `bai-viet-${idx + 1}`;
  const publishedAtMs = Number(art.publishedAtMs) || (art.date ? Date.parse(art.date) : Date.now()) || Date.now();
  const updatedAtMs = Number(art.updatedAtMs) || publishedAtMs;
  return {
    id: String(art.id || slug),
    slug,
    title: String(art.title || 'Bài viết tuyển sinh').trim(),
    subtitle: String(art.subtitle || '').trim(),
    category: String(art.category || 'Cẩm nang').trim(),
    schoolCode: String(art.schoolCode || '').trim().toUpperCase(),
    thumbnail: normalizeMediaForStorage(art.thumbnail || art.coverImage),
    excerpt: String(art.excerpt || '').trim(),
    content: sanitizeHtml(art.content || art.contentHtml || ''),
    author: String(art.author || 'Ban biên tập ELEC AI').trim(),
    authorEmail: String(art.authorEmail || '').trim(),
    tags: Array.isArray(art.tags) ? art.tags.map((t) => String(t).trim()).filter(Boolean) : [],
    status: ['published', 'draft', 'scheduled'].includes(art.status) ? art.status : 'published',
    featured: Boolean(art.featured),
    publishedAtMs,
    publishedAt: art.publishedAt || new Date(publishedAtMs).toISOString(),
    updatedAtMs,
    updatedAt: art.updatedAt || new Date(updatedAtMs).toISOString(),
    seoTitle: String(art.seoTitle || '').trim(),
    seoDesc: String(art.seoDesc || '').trim(),
    kpis: Array.isArray(art.kpis) ? art.kpis.slice(0, 4) : [],
    date: new Date(publishedAtMs).toISOString().slice(0, 10),
  };
}

/** Hợp nhất bài viết mặc định (`articles.json`) với dữ liệu realtime từ Firestore. */
export function mergeArticlesList(remoteDoc) {
  const map = new Map();
  const deleted = new Set(Array.isArray(remoteDoc?.deletedSlugs) ? remoteDoc.deletedSlugs : []);
  (Array.isArray(baseArticles) ? baseArticles : []).forEach((item, idx) => {
    const norm = normalizeArticleRecord(item, idx);
    if (!deleted.has(norm.slug)) map.set(norm.slug, { ...norm, isSeed: true });
  });
  (Array.isArray(remoteDoc?.articles) ? remoteDoc.articles : []).forEach((item, idx) => {
    const norm = normalizeArticleRecord(item, idx);
    map.set(norm.slug, { ...norm, isSeed: false });
  });
  return Array.from(map.values()).sort((a, b) => (b.publishedAtMs || 0) - (a.publishedAtMs || 0));
}

/** Hợp nhất danh sách 105 trường ĐH với bản ghi đè realtime từ Firestore. */
export function mergeUniversitiesList(remoteDoc) {
  const overrides = (remoteDoc && typeof remoteDoc.overrides === 'object' && remoteDoc.overrides) || {};
  return getBaseUniversities().map((u) => {
    const ov = overrides[u.slug];
    if (!ov) return { ...u, isEdited: false };
    return {
      ...u,
      ...ov,
      slug: u.slug,
      isEdited: true,
    };
  });
}

/** Đăng ký lắng nghe realtime danh sách bài viết. */
export function subscribeBaoElecArticles(onData, onError) {
  if (!db) {
    onData?.(mergeArticlesList(null), null);
    return () => {};
  }
  const ref = doc(db, 'siteConfig', DOC_ARTICLES);
  return onSnapshot(
    ref,
    (snap) => {
      const data = snap.exists() ? snap.data() : null;
      onData?.(mergeArticlesList(data), data);
    },
    (err) => {
      onData?.(mergeArticlesList(null), null);
      onError?.(err);
    }
  );
}

/** Đăng ký lắng nghe realtime danh sách 105 trường ĐH. */
export function subscribeBaoElecUniversities(onData, onError) {
  if (!db) {
    onData?.(mergeUniversitiesList(null), {});
    return () => {};
  }
  const ref = doc(db, 'siteConfig', DOC_UNIVERSITIES);
  return onSnapshot(
    ref,
    (snap) => {
      const data = snap.exists() ? snap.data() : null;
      onData?.(mergeUniversitiesList(data), data?.overrides || {});
    },
    (err) => {
      onData?.(mergeUniversitiesList(null), {});
      onError?.(err);
    }
  );
}

/** Chuyển HTML bảng điểm chuẩn thành HTML chuẩn Báo ELEC AI. */
export function buildScoreTableHtml(rows = []) {
  const safeRows = (Array.isArray(rows) ? rows : []).filter(
    (r) => r && (r.majorCode || r.majorName || r.blocks || r.score)
  );
  if (!safeRows.length) return '';
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const trs = safeRows
    .map(
      (r) =>
        `<tr><td>${esc(r.majorCode || '—')}</td><td><strong>${esc(r.majorName || '')}</strong>${r.note ? `<br><small style="color:#64748b;">${esc(r.note)}</small>` : ''}</td><td>${esc(r.blocks || '—')}</td><td class="post-highlight">${esc(r.score || '—')}</td></tr>`
    )
    .join('');
  return `<div class="post-table-wrapper"><table><thead><tr><th>Mã ngành</th><th>Tên ngành / Chương trình</th><th>Tổ hợp</th><th>Điểm chuẩn</th></tr></thead><tbody>${trs}</tbody></table></div>`;
}

/** Chuyển danh sách FAQ sang HTML chuẩn Báo ELEC AI. */
export function buildFaqSectionHtml(faqs = []) {
  const safeFaqs = (Array.isArray(faqs) ? faqs : []).filter(
    (f) => f && (f.question || f.answer)
  );
  if (!safeFaqs.length) return '';
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const items = safeFaqs
    .map(
      (f, i) =>
        `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.question || '')}</summary><div class="faq-ans">${esc(f.answer || '')}</div></details>`
    )
    .join('');
  return `<h2 id="faq">Câu hỏi thường gặp (FAQ)</h2><div class="faq-list">${items}</div>`;
}

const LOCAL_DRAFT_PREFIX = 'baoelec_cms_draft_v2:';

export function saveLocalCmsDraft(key, draftObj) {
  if (!key || typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_DRAFT_PREFIX}${key}`, JSON.stringify({
      savedAtMs: Date.now(),
      draft: draftObj,
    }));
  } catch { /* ignore quota */ }
}

export function loadLocalCmsDraft(key) {
  if (!key || typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_DRAFT_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalCmsDraft(key) {
  if (!key || typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${LOCAL_DRAFT_PREFIX}${key}`);
  } catch { /* ignore */ }
}

/**
 * Tách nội dung HTML thật của `/baoelec/pages/chi-tiet/<slug>.html` để Admin sửa trực tiếp
 * mọi bài viết chi tiết đã có trên web.
 */
async function parseStaticUniversityPageHtml(slug, fallbackUni = null) {
  try {
    const res = await fetch(`/baoelec/pages/chi-tiet/${encodeURIComponent(slug)}.html`, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Không tải được HTML tĩnh');
    const htmlText = await res.text();
    const parser = new DOMParser();
    const docEl = parser.parseFromString(htmlText, 'text/html');

    const h1 = docEl.querySelector('.post-header h1')?.textContent?.trim()
      || fallbackUni?.name
      || slug;
    const coverEl = docEl.querySelector('img.post-cover');
    const coverSrc = coverEl?.getAttribute('src')
      || fallbackUni?.image
      || '';
    const coverCaption = docEl.querySelector('.post-cover-caption')?.textContent?.trim()
      || coverEl?.getAttribute('alt')
      || '';
    const metaDesc = docEl.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    const metaTexts = Array.from(docEl.querySelectorAll('.post-header .post-meta span'))
      .map((s) => s.textContent?.trim() || '')
      .filter(Boolean);
    const establishedMeta = metaTexts.find((t) => /thành lập/i.test(t)) || '';
    const addressMeta = metaTexts.find((t) => !/mã trường|hồ sơ|thành lập/i.test(t)) || fallbackUni?.city || '';

    const kpiNodes = Array.from(docEl.querySelectorAll('.uni-kpi-strip .uni-kpi-box'));
    const kpis = kpiNodes.slice(0, 4).map((box) => ({
      label: box.querySelector('span')?.textContent?.trim() || '',
      value: box.querySelector('strong')?.textContent?.trim() || '',
      note: box.querySelector('small')?.textContent?.trim() || '',
    }));

    const sideCardEl = docEl.querySelector('.post-sidebar .post-info-card');
    const sideTitle = sideCardEl?.querySelector('h4')?.textContent?.trim()
      || `Hồ sơ ngắn ${fallbackUni?.code || ''}`.trim();
    const sideItems = Array.from(sideCardEl?.querySelectorAll('.post-info-list li') || []).map((li) => {
      const strong = li.querySelector('strong')?.textContent?.trim() || '';
      const rawText = li.textContent?.trim() || '';
      const val = strong ? rawText.replace(strong, '').trim() : rawText;
      return {
        label: strong.replace(/:$/, '') || 'Thông tin',
        value: val.replace(/^:\s*/, ''),
      };
    });

    const bodyEl = docEl.querySelector('.post-body');
    const scoreRows = Array.from(bodyEl?.querySelectorAll('.post-table-wrapper tbody tr') || []).map((tr) => {
      const tds = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim() || '');
      return {
        majorCode: tds[0] || '',
        majorName: tds[1] || '',
        blocks: tds[2] || '',
        score: tds[3] || '',
        note: tds[4] || '',
      };
    });

    const faqs = Array.from(bodyEl?.querySelectorAll('.faq-item') || []).map((det) => ({
      question: det.querySelector('summary')?.textContent?.trim() || '',
      answer: det.querySelector('.faq-ans')?.textContent?.trim() || '',
    }));

    let contentHtml = bodyEl ? bodyEl.innerHTML.trim() : '';
    contentHtml = sanitizeHtml(contentHtml);

    return {
      slug,
      kind: 'university',
      title: h1,
      subtitle: metaDesc,
      category: fallbackUni?.tag || 'Đề án tuyển sinh',
      schoolCode: fallbackUni?.code || '',
      established: establishedMeta.replace(/^Thành lập:\s*/i, ''),
      address: addressMeta,
      coverImage: normalizeMediaForStorage(coverSrc),
      coverCaption,
      excerpt: metaDesc || `${fallbackUni?.hotMajors || ''} · ${fallbackUni?.tuition || ''}`.trim(),
      kpis: kpis.length ? kpis : [
        { label: 'Mã xét tuyển', value: fallbackUni?.code || 'ĐH', note: fallbackUni?.city || 'Việt Nam' },
        { label: 'Điểm cao nhất', value: fallbackUni?.maxScore ? `${fallbackUni.maxScore} đ` : 'Đang cập nhật', note: 'Tham khảo mới nhất' },
        { label: 'Học phí', value: fallbackUni?.tuition || 'Theo đề án', note: 'Mỗi năm' },
        { label: 'Nhóm ngành', value: fallbackUni?.tag || 'Đa ngành', note: fallbackUni?.methods || 'THPTQG / ĐGNL' },
      ],
      sidebarCard: {
        title: sideTitle,
        items: sideItems.length ? sideItems : [
          { label: 'Trường', value: fallbackUni?.name || h1 },
          { label: 'Khu vực', value: fallbackUni?.city || 'Việt Nam' },
          { label: 'Nhóm ngành', value: fallbackUni?.tag || 'Đa ngành' },
          { label: 'Học phí', value: fallbackUni?.tuition || 'Theo đề án' },
        ],
      },
      scoreTableRows: scoreRows,
      faqs,
      contentHtml,
      status: 'published',
      author: 'Ban biên tập ELEC AI',
      tags: [fallbackUni?.code, fallbackUni?.tag, fallbackUni?.city].filter(Boolean),
      seoTitle: docEl.querySelector('title')?.textContent?.trim() || h1,
      seoDesc: metaDesc,
      fromStaticFallback: true,
    };
  } catch {
    return {
      slug,
      kind: 'university',
      title: fallbackUni?.name || slug,
      subtitle: fallbackUni?.methods || '',
      category: fallbackUni?.tag || 'Đề án tuyển sinh',
      schoolCode: fallbackUni?.code || '',
      coverImage: normalizeMediaForStorage(fallbackUni?.image || ''),
      excerpt: `${fallbackUni?.hotMajors || ''} · ${fallbackUni?.tuition || ''}`,
      kpis: [
        { label: 'Mã trường', value: fallbackUni?.code || 'ĐH', note: fallbackUni?.city || '' },
        { label: 'Điểm chuẩn', value: fallbackUni?.maxScore || '—', note: 'Tham khảo' },
        { label: 'Học phí', value: fallbackUni?.tuition || '—', note: 'Tham khảo' },
        { label: 'Phương thức', value: fallbackUni?.methods?.split(',')[0] || 'THPTQG', note: '2026' },
      ],
      contentHtml: `<h2>Tổng quan ${fallbackUni?.name || slug}</h2><p><strong>Ngành nổi bật:</strong> ${fallbackUni?.hotMajors || 'Đa ngành'}</p>`,
      status: 'published',
      author: 'Ban biên tập ELEC AI',
      tags: [fallbackUni?.code, fallbackUni?.tag].filter(Boolean),
      seoTitle: fallbackUni?.name || slug,
      seoDesc: '',
      fromStaticFallback: true,
    };
  }
}

/** Tải chi tiết bài viết hoặc hồ sơ trường từ Firestore (`siteConfig/baoelec_page_<slug>`), fallback HTML tĩnh. */
export async function loadBaoElecPageDetail(slug, { kind = 'article', baseEntry = null } = {}) {
  const cleanSlug = slugifyVietnamese(slug);
  if (db && cleanSlug) {
    try {
      const snap = await getDoc(doc(db, 'siteConfig', `${DOC_PAGE_PREFIX}${cleanSlug}`));
      if (snap.exists()) {
        const remote = snap.data() || {};
        return {
          ...remote,
          slug: cleanSlug,
          kind: remote.kind || kind,
          coverImage: normalizeMediaForStorage(remote.coverImage || baseEntry?.thumbnail || baseEntry?.image),
          contentHtml: sanitizeHtml(remote.contentHtml || remote.content || ''),
          fromStaticFallback: false,
        };
      }
    } catch { /* fallback below */ }
  }

  if (kind === 'university') {
    return parseStaticUniversityPageHtml(cleanSlug, baseEntry);
  }

  const art = baseEntry ? normalizeArticleRecord(baseEntry) : normalizeArticleRecord({ slug: cleanSlug });
  return {
    slug: cleanSlug,
    kind: 'article',
    title: art.title,
    subtitle: art.subtitle,
    category: art.category,
    schoolCode: art.schoolCode,
    coverImage: art.thumbnail,
    excerpt: art.excerpt,
    kpis: art.kpis || [],
    contentHtml: art.content || `<p>${art.excerpt || 'Nội dung chi tiết bài viết...'}</p>`,
    status: art.status,
    publishedAt: art.publishedAt,
    publishedAtMs: art.publishedAtMs,
    updatedAt: art.updatedAt,
    updatedAtMs: art.updatedAtMs,
    author: art.author,
    tags: art.tags,
    seoTitle: art.seoTitle || art.title,
    seoDesc: art.seoDesc || art.excerpt,
    featured: art.featured,
    fromStaticFallback: true,
  };
}

/**
 * Lưu / Xuất bản bài viết tin tức hoặc cẩm nang lên Firestore (`baoelec_articles` + `baoelec_page_<slug>`).
 */
export async function saveBaoElecArticle(payload, adminUser) {
  if (!db) throw new Error('Chưa kết nối được Firebase Firestore.');
  const nowMs = Date.now();
  const slug = slugifyVietnamese(payload.slug || payload.title) || `bai-viet-${nowMs}`;
  const cleanHtml = sanitizeHtml(payload.contentHtml || payload.content || '');
  const publishedAtMs = Number(payload.publishedAtMs) || nowMs;
  const coverImage = normalizeMediaForStorage(payload.coverImage || payload.thumbnail);

  const summaryRecord = normalizeArticleRecord({
    id: payload.id || slug,
    slug,
    title: payload.title,
    subtitle: payload.subtitle || '',
    category: payload.category || 'Cẩm nang',
    schoolCode: payload.schoolCode || '',
    thumbnail: coverImage,
    excerpt: payload.excerpt || measureArticleStats(cleanHtml).plain.slice(0, 180),
    content: '',
    author: payload.author || adminUser?.displayName || adminUser?.email?.split('@')[0] || 'Admin ELEC AI',
    authorEmail: adminUser?.email || '',
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    status: payload.status || 'published',
    featured: Boolean(payload.featured),
    publishedAtMs,
    publishedAt: new Date(publishedAtMs).toISOString(),
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
    seoTitle: payload.seoTitle || payload.title,
    seoDesc: payload.seoDesc || payload.excerpt || '',
    kpis: Array.isArray(payload.kpis) ? payload.kpis.slice(0, 4) : [],
  });

  const articlesRef = doc(db, 'siteConfig', DOC_ARTICLES);
  const existingSnap = await getDoc(articlesRef);
  const existingData = existingSnap.exists() ? (existingSnap.data() || {}) : {};
  const prevList = Array.isArray(existingData.articles) ? existingData.articles : [];
  const nextList = [
    summaryRecord,
    ...prevList.filter((item) => item && item.slug !== slug && (!payload.previousSlug || item.slug !== payload.previousSlug)),
  ].sort((a, b) => (Number(b.publishedAtMs) || 0) - (Number(a.publishedAtMs) || 0));

  const deletedSlugs = Array.isArray(existingData.deletedSlugs)
    ? existingData.deletedSlugs.filter((s) => s !== slug)
    : [];

  await setDoc(articlesRef, {
    articles: nextList,
    deletedSlugs,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
    updatedBy: adminUser?.email || adminUser?.uid || 'admin',
  });

  await setDoc(doc(db, 'siteConfig', `${DOC_PAGE_PREFIX}${slug}`), {
    ...summaryRecord,
    kind: 'article',
    coverImage,
    coverCaption: String(payload.coverCaption || '').trim(),
    sidebarCard: payload.sidebarCard || null,
    scoreTableRows: Array.isArray(payload.scoreTableRows) ? payload.scoreTableRows : [],
    faqs: Array.isArray(payload.faqs) ? payload.faqs : [],
    contentHtml: cleanHtml,
  });

  logAdminAction({
    actor: adminUser,
    action: payload.previousSlug ? 'baoelec_update_article' : 'baoelec_publish_article',
    target: `siteConfig/${DOC_PAGE_PREFIX}${slug}`,
    targetLabel: summaryRecord.title,
    summary: `[${summaryRecord.status}] ${summaryRecord.title} (${summaryRecord.category})`,
  });

  return summaryRecord;
}

/** Xóa bài viết khỏi danh sách công khai. */
export async function deleteBaoElecArticle(slug, adminUser) {
  if (!db) throw new Error('Chưa kết nối được Firebase Firestore.');
  const cleanSlug = slugifyVietnamese(slug);
  const nowMs = Date.now();
  const articlesRef = doc(db, 'siteConfig', DOC_ARTICLES);
  const snap = await getDoc(articlesRef);
  const data = snap.exists() ? (snap.data() || {}) : {};
  const prevList = Array.isArray(data.articles) ? data.articles : [];
  const nextList = prevList.filter((a) => a && a.slug !== cleanSlug);
  const deletedSlugs = Array.from(new Set([...(Array.isArray(data.deletedSlugs) ? data.deletedSlugs : []), cleanSlug]));

  await setDoc(articlesRef, {
    articles: nextList,
    deletedSlugs,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
    updatedBy: adminUser?.email || adminUser?.uid || 'admin',
  });

  logAdminAction({
    actor: adminUser,
    action: 'baoelec_delete_article',
    target: `siteConfig/${DOC_PAGE_PREFIX}${cleanSlug}`,
    targetLabel: cleanSlug,
    summary: `Xóa bài viết Báo ELEC AI (${cleanSlug})`,
  });
}

/**
 * Lưu chỉnh sửa hồ sơ & bài viết chi tiết của 1 trong 105 Trường Đại học.
 * Tự động đồng bộ cả bảng tóm tắt (`baoelec_universities`) và nội dung bài chi tiết (`baoelec_page_<slug>`).
 */
export async function saveBaoElecUniversityPage(payload, adminUser) {
  if (!db) throw new Error('Chưa kết nối được Firebase Firestore.');
  const cleanSlug = slugifyVietnamese(payload.slug);
  if (!cleanSlug) throw new Error('Thiếu slug trường đại học.');
  const nowMs = Date.now();
  const publishedAtMs = Number(payload.publishedAtMs) || nowMs;
  const cleanHtml = sanitizeHtml(payload.contentHtml || '');
  const coverImage = normalizeMediaForStorage(payload.coverImage || payload.image);

  const baseUni = getBaseUniversities().find((u) => u.slug === cleanSlug) || {};
  const summaryPatch = {
    name: String(payload.uniName || baseUni.name || payload.title || '').trim(),
    code: String(payload.schoolCode || baseUni.code || '').trim().toUpperCase(),
    city: String(payload.city || baseUni.city || '').trim(),
    tag: String(payload.category || baseUni.tag || '').trim(),
    hotMajors: String(payload.hotMajors || baseUni.hotMajors || '').trim(),
    maxScore: String(payload.maxScore || baseUni.maxScore || '').trim(),
    tuition: String(payload.tuition || baseUni.tuition || '').trim(),
    methods: String(payload.methods || baseUni.methods || '').trim(),
    image: coverImage,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };

  const uniRef = doc(db, 'siteConfig', DOC_UNIVERSITIES);
  const uniSnap = await getDoc(uniRef);
  const prevDoc = uniSnap.exists() ? (uniSnap.data() || {}) : {};
  const prevOverrides = (typeof prevDoc.overrides === 'object' && prevDoc.overrides) || {};

  await setDoc(uniRef, {
    overrides: {
      ...prevOverrides,
      [cleanSlug]: summaryPatch,
    },
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
    updatedBy: adminUser?.email || adminUser?.uid || 'admin',
  });

  if (cleanHtml || payload.title) {
    await setDoc(doc(db, 'siteConfig', `${DOC_PAGE_PREFIX}${cleanSlug}`), {
      slug: cleanSlug,
      kind: 'university',
      title: String(payload.title || summaryPatch.name).trim(),
      subtitle: String(payload.subtitle || payload.seoDesc || '').trim(),
      category: summaryPatch.tag,
      schoolCode: summaryPatch.code,
      established: String(payload.established || '').trim(),
      address: String(payload.address || summaryPatch.city || '').trim(),
      coverImage,
      coverCaption: String(payload.coverCaption || '').trim(),
      excerpt: String(payload.excerpt || payload.seoDesc || '').trim(),
      kpis: Array.isArray(payload.kpis) ? payload.kpis.slice(0, 4) : [],
      sidebarCard: payload.sidebarCard || null,
      scoreTableRows: Array.isArray(payload.scoreTableRows) ? payload.scoreTableRows : [],
      faqs: Array.isArray(payload.faqs) ? payload.faqs : [],
      contentHtml: cleanHtml,
      status: payload.status || 'published',
      publishedAtMs,
      publishedAt: new Date(publishedAtMs).toISOString(),
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
      author: String(payload.author || adminUser?.displayName || 'Ban biên tập ELEC AI').trim(),
      authorEmail: adminUser?.email || '',
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      seoTitle: String(payload.seoTitle || payload.title || summaryPatch.name).trim(),
      seoDesc: String(payload.seoDesc || payload.excerpt || '').trim(),
      summary: summaryPatch,
    });
  }

  logAdminAction({
    actor: adminUser,
    action: 'baoelec_update_university',
    target: `siteConfig/${DOC_PAGE_PREFIX}${cleanSlug}`,
    targetLabel: summaryPatch.name,
    summary: `Cập nhật hồ sơ & bài viết trường ${summaryPatch.code || cleanSlug}: ${summaryPatch.name}`,
  });

  return summaryPatch;
}

/* ============================================================
   BANNER QUẢNG CÁO FULL-ẢNH (TRÊN CÙNG + TRÁI + PHẢI)
   ============================================================ */

function normalizeSingleBannerSlot(raw = {}, fallback = {}, minH = 60, maxH = 680) {
  const numH = Number(raw.height);
  const height = Number.isFinite(numH) ? Math.min(maxH, Math.max(minH, Math.round(numH))) : fallback.height;
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    imageUrl: String(raw.imageUrl || '').trim() || fallback.imageUrl,
    href: String(raw.href || '').trim() || fallback.href,
    alt: String(raw.alt || '').trim() || fallback.alt,
    height,
    openInNewTab: typeof raw.openInNewTab === 'boolean' ? raw.openInNewTab : Boolean(fallback.openInNewTab),
  };
}

export function normalizeBaoElecBanners(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    top: normalizeSingleBannerSlot(src.top, DEFAULT_BAOELEC_BANNERS.top, 64, 240),
    left: normalizeSingleBannerSlot(src.left, DEFAULT_BAOELEC_BANNERS.left, 220, 680),
    right: normalizeSingleBannerSlot(src.right, DEFAULT_BAOELEC_BANNERS.right, 220, 680),
    updatedAtMs: Number(src.updatedAtMs) || 0,
    updatedBy: String(src.updatedBy || ''),
  };
}

export function subscribeBaoElecBanners(onData, onError) {
  const ref = doc(db, 'siteConfig', DOC_BANNERS);
  return onSnapshot(
    ref,
    (snap) => {
      const data = snap.exists() ? (snap.data() || {}) : {};
      onData?.(normalizeBaoElecBanners(data));
    },
    (err) => {
      onError?.(err);
      onData?.(normalizeBaoElecBanners({}));
    }
  );
}

export async function saveBaoElecBanners(config, adminUser) {
  const clean = normalizeBaoElecBanners(config);
  const nowMs = Date.now();
  const payload = {
    top: clean.top,
    left: clean.left,
    right: clean.right,
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
    updatedBy: adminUser?.email || adminUser?.uid || 'admin',
  };

  await setDoc(doc(db, 'siteConfig', DOC_BANNERS), payload);

  logAdminAction({
    actor: adminUser,
    action: 'baoelec_update_banners',
    target: `siteConfig/${DOC_BANNERS}`,
    targetLabel: 'Banner Quảng Cáo Báo ELEC AI',
    summary: `Cập nhật banner full-ảnh (Trên: ${payload.top.enabled ? 'Bật' : 'Tắt'}, Trái: ${payload.left.enabled ? 'Bật' : 'Tắt'}, Phải: ${payload.right.enabled ? 'Bật' : 'Tắt'})`,
  });

  return payload;
}
