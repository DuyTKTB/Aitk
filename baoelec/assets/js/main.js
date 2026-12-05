/* ============================================================================
   main.js — Bộ điều khiển dùng chung & Đồng bộ Thời gian thực cho Báo ELEC AI
   - Hỗ trợ Light/Dark Theme đồng bộ với Landing ELEC AI
   - Thanh tiến độ cuộn, Menu Mobile Drawer, Bộ lọc Danh mục 9Study
   - Đồng bộ realtime bài viết, dữ liệu 105 trường & trang chi tiết từ Firestore
   ============================================================================ */

(function () {
  const FIREBASE_PROJECT_ID = 'duyheheh-2a269';

  function getBasePath() {
    if (document.documentElement.dataset.basePath !== undefined) {
      return document.documentElement.dataset.basePath;
    }
    const path = window.location.pathname.replace(/\\/g, '/');
    if (/\/pages\/chi-tiet\//.test(path)) return '../../';
    if (/\/(pages|admin)\//.test(path)) return '../';
    return '';
  }

  const BASE = getBasePath();

  /* ── Helpers bảo mật & giải mã Firestore REST ── */
  function escapeHtml(raw) {
    return String(raw == null ? '' : raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeArticleHtml(input) {
    let html = String(input || '');
    html = html.replace(/<!--[\s\S]*?-->/g, '');
    html = html.replace(/<\s*(script|iframe|object|embed|applet|style|form|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    html = html.replace(/<\s*\/?\s*(script|iframe|object|embed|applet|style|base|meta|link|form|template)\b[^>]*>/gi, '');
    html = html.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    html = html.replace(/(\s+(?:href|src)\s*=\s*)(?:"javascript:[^"]*"|'javascript:[^']*')/gi, '$1"#"');
    return html;
  }

  function decodeFsVal(v) {
    if (!v || typeof v !== 'object') return v;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('nullValue' in v) return null;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) {
      const vals = v.arrayValue && Array.isArray(v.arrayValue.values) ? v.arrayValue.values : [];
      return vals.map(decodeFsVal);
    }
    if ('mapValue' in v) {
      const fields = (v.mapValue && v.mapValue.fields) || {};
      const out = {};
      Object.keys(fields).forEach((k) => {
        out[k] = decodeFsVal(fields[k]);
      });
      return out;
    }
    return null;
  }

  async function fetchSiteConfigDoc(docId) {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/siteConfig/${encodeURIComponent(docId)}?t=${Date.now()}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json || !json.fields) return null;
    return decodeFsVal({ mapValue: { fields: json.fields } });
  }

  function formatDateTimeVn(msOrStr) {
    if (!msOrStr) return '2026';
    const d = typeof msOrStr === 'number' ? new Date(msOrStr) : new Date(msOrStr);
    if (Number.isNaN(d.getTime())) return String(msOrStr);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  /* 1. THEME SÁNG / TỐI */
  const THEME_KEY = 'elec-baoelec-theme';
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  function syncThemeIcons(theme) {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối');
      btn.title = theme === 'dark' ? 'Giao diện Sáng' : 'Giao diện Tối';
      btn.innerHTML = theme === 'dark'
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    });
  }

  /* 2. SO SÁNH TRƯỜNG (LOCALSTORAGE) */
  function getCompareList() {
    try {
      const list = JSON.parse(localStorage.getItem('compareList') || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function toggleCompare(id, btnEl) {
    let list = getCompareList();
    if (list.includes(id)) {
      list = list.filter((x) => x !== id);
    } else {
      if (list.length >= 3) list.shift();
      list.push(id);
    }
    localStorage.setItem('compareList', JSON.stringify(list));
    document.querySelectorAll(`[data-compare-id="${id}"]`).forEach((btn) => {
      const active = list.includes(id);
      btn.classList.toggle('is-added', active);
      btn.textContent = active ? 'Đã chọn so sánh ✓' : '+ So sánh';
    });
    if (btnEl) {
      btnEl.blur();
    }
  }
  window.__baoelecToggleCompare = toggleCompare;

  /* 3. TẠO THẺ TRƯỜNG CHUẨN BORDERLESS 9STUDY × ELEC AI */
  function resolveImg(src) {
    if (!src) return `${BASE}assets/images/universities/hust-library.jpg`;
    const s = String(src).trim();
    if (/^(https?:\/\/|data:image\/|\/)/i.test(s)) return s;
    return `${BASE}${s}`;
  }

  function createUniCard(uni, compareList) {
    const isAdded = compareList.includes(uni.id);
    const card = document.createElement('article');
    card.className = 'uni-card';
    card.dataset.tag = uni.tag || '';
    card.innerHTML = `
      <a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" class="uni-media-wrap">
        <img src="${resolveImg(uni.image)}" alt="${escapeHtml(uni.name)}" class="uni-img" loading="lazy">
        <span class="uni-media-badge">${uni.code ? `${escapeHtml(uni.code)} · ` : ''}${escapeHtml(uni.tag)}</span>
      </a>
      <div class="uni-content">
        <h3><a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html">${escapeHtml(uni.name)}</a></h3>
        <p><strong>Ngành nổi bật:</strong> ${escapeHtml(uni.hotMajors)}. <strong>Học phí:</strong> ${escapeHtml(uni.tuition)}.</p>
        <div class="uni-footer">
          <span class="score-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            ${escapeHtml(uni.maxScore)} điểm
          </span>
          <div class="uni-actions-right">
            <button type="button" class="compare-toggle-btn ${isAdded ? 'is-added' : ''}" data-compare-id="${escapeHtml(uni.id)}" onclick="window.__baoelecToggleCompare('${escapeHtml(uni.id)}', this)">
              ${isAdded ? 'Đã chọn so sánh ✓' : '+ So sánh'}
            </button>
            <a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" class="read-more">
              Chi tiết
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </a>
          </div>
        </div>
      </div>
    `;
    return card;
  }

  function rebuildTocFromBody(bodyEl, tocListEl) {
    if (!bodyEl || !tocListEl) return;
    const headings = Array.from(bodyEl.querySelectorAll('h2, h3'));
    if (!headings.length) return;
    tocListEl.innerHTML = headings.map((h, i) => {
      if (!h.id) h.id = `sec-${i + 1}`;
      const indent = h.tagName === 'H3' ? ' style="padding-left:14px;font-size:0.82rem;"' : '';
      return `<li class="${i === 0 ? 'active' : ''}"${indent}><a href="#${escapeHtml(h.id)}">${escapeHtml(h.textContent.trim())}</a></li>`;
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncThemeIcons(document.documentElement.getAttribute('data-theme') || 'light');

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(THEME_KEY, next);
        syncThemeIcons(next);
      });
    });

    /* Menu Mobile Drawer */
    const menuToggle = document.getElementById('menu-toggle');
    const mobileDrawer = document.getElementById('el-mobile-drawer');
    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener('click', () => {
        const open = mobileDrawer.classList.toggle('is-open');
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#el-mobile-drawer') && !e.target.closest('#menu-toggle')) {
          mobileDrawer.classList.remove('is-open');
          menuToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    /* Thanh tiến độ cuộn */
    const progressEl = document.querySelector('.el-progress-bar > i');
    if (progressEl) {
      const onScroll = () => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        const sp = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        progressEl.style.transform = `scaleX(${sp})`;
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    /* ── 4. RENDER DỮ LIỆU TRƯỜNG ĐH + ĐỒNG BỘ OVERRIDES FIRESTORE ── */
    const uniGrid = document.getElementById('uni-grid');
    const compactFeatured = document.getElementById('compact-featured-list');
    const scoreTableBody = document.getElementById('score-table-body');
    const tuitionTableBody = document.getElementById('tuition-table-body');
    const articlesGrid = document.getElementById('articles-grid');

    if (uniGrid || compactFeatured || scoreTableBody || tuitionTableBody) {
      const renderUniversities = async () => {
        try {
          const [baseRes, cloudDoc] = await Promise.all([
            fetch(`${BASE}data/universities.json`),
            fetchSiteConfigDoc('baoelec_universities').catch(() => null),
          ]);
          if (!baseRes.ok) throw new Error('Network error');
          const rawData = await baseRes.json();
          const overrides = (cloudDoc && cloudDoc.overrides && typeof cloudDoc.overrides === 'object')
            ? cloudDoc.overrides
            : {};
          const data = rawData.map((u) => (overrides[u.slug] ? { ...u, ...overrides[u.slug], slug: u.slug } : u));
          const compareList = getCompareList();

          if (compactFeatured) {
            compactFeatured.innerHTML = data.slice(1, 6).map((uni) => `
              <a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" class="compact-story-row">
                <div class="compact-thumb">
                  <img src="${resolveImg(uni.image)}" alt="${escapeHtml(uni.name)}" loading="lazy">
                </div>
                <div class="compact-info">
                  <h4>${escapeHtml(uni.name)}: Điểm chuẩn ${escapeHtml(uni.maxScore)} · ${escapeHtml((uni.methods || '').split(',')[0])}</h4>
                  <div class="compact-tag-row">
                    <span class="compact-tag">${escapeHtml(uni.tag)}</span>
                    <span class="compact-score">${escapeHtml(uni.tuition)}</span>
                  </div>
                </div>
              </a>
            `).join('');
          }

          if (uniGrid) {
            let showAll = !document.getElementById('compact-featured-list');
            const isHome = Boolean(document.getElementById('compact-featured-list'));
            let loadMoreWrap = document.getElementById('uni-load-more-wrap');
            if (!loadMoreWrap && isHome) {
              loadMoreWrap = document.createElement('div');
              loadMoreWrap.id = 'uni-load-more-wrap';
              loadMoreWrap.style.cssText = 'display:flex;justify-content:center;margin-top:28px;';
              uniGrid.insertAdjacentElement('afterend', loadMoreWrap);
            }

            const renderGrid = (tagFilter = 'all', qFilter = '') => {
              const q = qFilter.trim().toLowerCase();
              const filtered = data.filter((u) => {
                const tagStr = `${u.tag || ''} ${u.name || ''}`.toLowerCase();
                const okTag = tagFilter === 'all' || tagStr.includes(tagFilter.toLowerCase());
                const okQ = !q
                  || u.name.toLowerCase().includes(q)
                  || (u.code || '').toLowerCase().includes(q)
                  || (u.city || '').toLowerCase().includes(q)
                  || (u.hotMajors || '').toLowerCase().includes(q)
                  || (u.tag || '').toLowerCase().includes(q)
                  || (u.methods || '').toLowerCase().includes(q);
                return okTag && okQ;
              });
              uniGrid.innerHTML = '';
              if (filtered.length === 0) {
                uniGrid.innerHTML = '<p class="loading-text">Chưa tìm thấy trường phù hợp với bộ lọc hiện tại.</p>';
                if (loadMoreWrap) loadMoreWrap.innerHTML = '';
                return;
              }

              const shouldCap = isHome && !showAll && tagFilter === 'all' && !q;
              const visible = shouldCap ? filtered.slice(0, 12) : filtered;
              visible.forEach((uni) => uniGrid.appendChild(createUniCard(uni, getCompareList())));

              if (loadMoreWrap) {
                if (shouldCap && filtered.length > 12) {
                  loadMoreWrap.innerHTML = `<button type="button" class="el-btn-pri" id="uni-show-all-btn" style="padding:12px 26px;font-size:0.92rem;">Xem tất cả ${filtered.length} trường Đại học →</button>`;
                  document.getElementById('uni-show-all-btn')?.addEventListener('click', () => {
                    showAll = true;
                    renderGrid(tagFilter, qFilter);
                  });
                } else if (isHome && showAll && filtered.length > 12 && tagFilter === 'all' && !q) {
                  loadMoreWrap.innerHTML = '<button type="button" class="el-h-link" id="uni-collapse-btn">Thu gọn danh sách ↑</button>';
                  document.getElementById('uni-collapse-btn')?.addEventListener('click', () => {
                    showAll = false;
                    renderGrid(tagFilter, qFilter);
                  });
                } else {
                  loadMoreWrap.innerHTML = '';
                }
              }
            };

            const currentTag = document.querySelector('[data-filter-tag].is-active')?.getAttribute('data-filter-tag') || 'all';
            const currentQ = document.getElementById('search-input')?.value || '';
            renderGrid(currentTag, currentQ);

            const filterButtons = document.querySelectorAll('[data-filter-tag]');
            filterButtons.forEach((btn) => {
              btn.onclick = () => {
                filterButtons.forEach((b) => b.classList.remove('is-active'));
                btn.classList.add('is-active');
                const tag = btn.getAttribute('data-filter-tag') || 'all';
                renderGrid(tag, document.getElementById('search-input')?.value || '');
              };
            });

            const searchInput = document.getElementById('search-input');
            if (searchInput) {
              searchInput.oninput = (e) => {
                const activeTag = document.querySelector('[data-filter-tag].is-active')?.getAttribute('data-filter-tag') || 'all';
                renderGrid(activeTag, e.target.value || '');
              };
            }
          }

          if (scoreTableBody) {
            scoreTableBody.innerHTML = data.map((uni) => `
              <tr>
                <td><strong><a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" style="color:var(--el-ink)">${escapeHtml(uni.name)}</a></strong></td>
                <td><span class="compact-tag">${escapeHtml(uni.tag)}</span></td>
                <td>${escapeHtml(uni.hotMajors)}</td>
                <td><span class="score-badge">${escapeHtml(uni.maxScore)}</span></td>
                <td><a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" class="read-more">Xem chi tiết →</a></td>
              </tr>
            `).join('');
          }

          if (tuitionTableBody) {
            tuitionTableBody.innerHTML = data.map((uni) => `
              <tr>
                <td><strong><a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" style="color:var(--el-ink)">${escapeHtml(uni.name)}</a></strong></td>
                <td><strong style="color:var(--el-cobalt)">${escapeHtml(uni.tuition)}</strong></td>
                <td>${escapeHtml(uni.methods)}</td>
                <td><a href="${BASE}pages/chi-tiet/${encodeURIComponent(uni.slug)}.html" class="read-more">Chi tiết →</a></td>
              </tr>
            `).join('');
          }
        } catch (err) {
          console.error('Lỗi tải universities:', err);
          if (uniGrid) {
            uniGrid.innerHTML = '<p class="loading-text">Không thể tải dữ liệu trường học.</p>';
          }
        }
      };

      renderUniversities();
    }

    /* ── 5. RENDER DANH SÁCH BÀI VIẾT THỜI GIAN THỰC (TRANG CHỦ & CẨM NANG) ── */
    const renderLiveArticles = async () => {
      if (!articlesGrid) return;
      try {
        const [baseRes, cloudDoc] = await Promise.all([
          fetch(`${BASE}data/articles.json`).catch(() => null),
          fetchSiteConfigDoc('baoelec_articles').catch(() => null),
        ]);
        const seedList = baseRes && baseRes.ok ? await baseRes.json() : [];
        const deleted = new Set(Array.isArray(cloudDoc?.deletedSlugs) ? cloudDoc.deletedSlugs : []);
        const map = new Map();
        (Array.isArray(seedList) ? seedList : []).forEach((a) => {
          if (a && a.slug && !deleted.has(a.slug)) {
            map.set(a.slug, {
              ...a,
              status: a.status || 'published',
              publishedAtMs: Number(a.publishedAtMs) || Date.parse(a.date || '') || 0,
            });
          }
        });
        (Array.isArray(cloudDoc?.articles) ? cloudDoc.articles : []).forEach((a) => {
          if (a && a.slug) map.set(a.slug, a);
        });

        const nowMs = Date.now();
        const visible = Array.from(map.values())
          .filter((a) => (a.status === 'published' || a.status === 'scheduled') && (Number(a.publishedAtMs) || 0) <= nowMs)
          .sort((a, b) => {
            if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
            return (Number(b.publishedAtMs) || 0) - (Number(a.publishedAtMs) || 0);
          });

        articlesGrid.innerHTML = '';
        if (visible.length === 0) {
          articlesGrid.innerHTML = '<p class="loading-text">Chưa có bài viết nào được xuất bản.</p>';
          return;
        }
        visible.forEach((art) => {
          const href = `${BASE}pages/bai-viet.html?slug=${encodeURIComponent(art.slug)}`;
          const el = document.createElement('article');
          el.className = 'uni-card';
          el.innerHTML = `
            <a href="${href}" class="uni-media-wrap">
              <img src="${resolveImg(art.thumbnail || art.coverImage)}" alt="${escapeHtml(art.title)}" class="uni-img" loading="lazy">
              <span class="uni-media-badge">${escapeHtml(art.category || 'Cẩm nang')}${art.featured ? ' ★' : ''}</span>
            </a>
            <div class="uni-content">
              <h3><a href="${href}">${escapeHtml(art.title)}</a></h3>
              <p>${escapeHtml(art.excerpt || '')}</p>
              <div class="uni-footer">
                <span class="score-badge">${escapeHtml(formatDateTimeVn(art.publishedAtMs || art.date))}</span>
                <a href="${href}" class="read-more">Đọc bài →</a>
              </div>
            </div>
          `;
          articlesGrid.appendChild(el);
        });
      } catch {
        articlesGrid.innerHTML = '<p class="loading-text">Chưa tải được danh sách bài viết.</p>';
      }
    };
    if (articlesGrid) renderLiveArticles();

    /* ── 6. TRANG ĐỌC BÀI VIẾT ĐỘNG (pages/bai-viet.html?slug=...) ── */
    const dynamicArticleRoot = document.querySelector('[data-dynamic-article="1"]');
    if (dynamicArticleRoot) {
      const params = new URLSearchParams(window.location.search || '');
      const slug = params.get('slug') || '';
      const loadDynamicArticle = async () => {
        if (!slug) return;
        const pageDoc = await fetchSiteConfigDoc(`baoelec_page_${slug}`).catch(() => null);
        let art = pageDoc;
        if (!art) {
          const seedRes = await fetch(`${BASE}data/articles.json`).catch(() => null);
          const seedList = seedRes && seedRes.ok ? await seedRes.json() : [];
          art = (Array.isArray(seedList) ? seedList : []).find((x) => x.slug === slug) || null;
        }
        const titleEl = document.getElementById('article-title');
        const bodyEl = document.getElementById('article-body');
        const coverEl = document.getElementById('article-cover');
        const metaEl = document.getElementById('article-meta');
        const crumbEl = document.getElementById('article-crumb-title');
        const kpiEl = document.getElementById('article-kpis');
        const sideInfo = document.getElementById('article-side-info');

        if (!art) {
          if (titleEl) titleEl.textContent = 'Không tìm thấy bài viết';
          if (bodyEl) bodyEl.innerHTML = '<p>Bài viết có thể đã bị gỡ hoặc chưa đến giờ xuất bản.</p>';
          return;
        }
        document.title = `${art.seoTitle || art.title} | Báo ELEC AI`;
        if (titleEl) titleEl.textContent = art.title;
        if (crumbEl) crumbEl.textContent = art.title;
        if (coverEl) {
          coverEl.src = resolveImg(art.coverImage || art.thumbnail);
          coverEl.alt = art.title;
        }
        if (metaEl) {
          metaEl.innerHTML = `
            <span class="post-badge-verified">${escapeHtml(art.category || 'Báo ELEC AI')}</span>
            <span>Tác giả: <strong>${escapeHtml(art.author || 'Ban biên tập ELEC AI')}</strong></span>
            <span>Xuất bản: ${escapeHtml(formatDateTimeVn(art.publishedAtMs || art.date))}</span>
            ${art.schoolCode ? `<span>Mã trường: <strong>${escapeHtml(art.schoolCode)}</strong></span>` : ''}
          `;
        }
        if (kpiEl && Array.isArray(art.kpis) && art.kpis.length > 0) {
          kpiEl.style.display = '';
          kpiEl.innerHTML = art.kpis.map((k) => `
            <div class="uni-kpi-box">
              <span>${escapeHtml(k.label)}</span>
              <strong>${escapeHtml(k.value)}</strong>
              <small>${escapeHtml(k.note)}</small>
            </div>
          `).join('');
        }
        if (bodyEl) {
          bodyEl.innerHTML = sanitizeArticleHtml(art.contentHtml || art.content || `<p>${escapeHtml(art.excerpt || '')}</p>`);
          rebuildTocFromBody(bodyEl, document.getElementById('article-toc-list'));
        }
        if (sideInfo) {
          const customItems = (art.sidebarCard && Array.isArray(art.sidebarCard.items))
            ? art.sidebarCard.items
              .filter((it) => it && (it.label || it.value))
              .map((it) => `<li><strong>${escapeHtml(it.label)}:</strong> ${escapeHtml(it.value)}</li>`)
              .join('')
            : '';
          sideInfo.innerHTML = `
            <li><strong>Chuyên mục:</strong> ${escapeHtml(art.category || 'Tuyển sinh')}</li>
            <li><strong>Tác giả:</strong> ${escapeHtml(art.author || 'ELEC AI')}</li>
            <li><strong>Cập nhật:</strong> ${escapeHtml(formatDateTimeVn(art.updatedAtMs || art.publishedAtMs))}</li>
            ${art.schoolCode ? `<li><strong>Mã ĐH:</strong> ${escapeHtml(art.schoolCode)}</li>` : ''}
            ${customItems}
          `;
        }
      };
      loadDynamicArticle();
    }

    /* ── 7. LIVE OVERRIDE TRÊN 105 TRANG CHI TIẾT TRƯỜNG ĐH (/pages/chi-tiet/<slug>.html) ── */
    const pathNorm = window.location.pathname.replace(/\\/g, '/');
    const detailMatch = pathNorm.match(/\/pages\/chi-tiet\/([^/]+)\.html$/i);
    if (detailMatch) {
      const uniSlug = decodeURIComponent(detailMatch[1]);
      fetchSiteConfigDoc(`baoelec_page_${uniSlug}`)
        .then((remote) => {
          if (!remote) return;
          if (remote.status === 'draft') return;
          if (remote.status === 'scheduled' && Number(remote.publishedAtMs) > Date.now()) return;

          const h1 = document.querySelector('.post-header h1');
          if (h1 && remote.title) h1.textContent = remote.title;
          if (remote.seoTitle || remote.title) {
            document.title = `${remote.seoTitle || remote.title} | Báo ELEC AI`;
          }
          const cover = document.querySelector('img.post-cover');
          if (cover && remote.coverImage) {
            cover.src = resolveImg(remote.coverImage);
            if (remote.coverCaption) cover.alt = remote.coverCaption;
          }
          const metaEl = document.querySelector('.post-meta');
          if (metaEl) {
            if (remote.updatedAtMs) {
              const existingLive = metaEl.querySelector('[data-live-updated]');
              const txt = `Cập nhật: ${formatDateTimeVn(remote.updatedAtMs)}`;
              if (existingLive) existingLive.textContent = txt;
              else metaEl.insertAdjacentHTML('beforeend', `<span data-live-updated="1" style="color:var(--el-cobalt);font-weight:700;">${escapeHtml(txt)}</span>`);
            }
          }
          if (remote.sidebarCard && Array.isArray(remote.sidebarCard.items) && remote.sidebarCard.items.length > 0) {
            const sideCard = document.querySelector('.post-sidebar .post-info-card');
            if (sideCard) {
              const itemsHtml = remote.sidebarCard.items
                .filter((it) => it && (it.label || it.value))
                .map((it) => `<li><strong>${escapeHtml(it.label)}:</strong> ${escapeHtml(it.value)}</li>`)
                .join('');
              sideCard.innerHTML = `<h4>${escapeHtml(remote.sidebarCard.title || 'Hồ sơ ngắn')}</h4><ul class="post-info-list">${itemsHtml}</ul>`;
            }
          }
          const kpiStrip = document.querySelector('.uni-kpi-strip');
          if (kpiStrip && Array.isArray(remote.kpis) && remote.kpis.length > 0) {
            kpiStrip.innerHTML = remote.kpis.map((k) => `
              <div class="uni-kpi-box">
                <span>${escapeHtml(k.label)}</span>
                <strong>${escapeHtml(k.value)}</strong>
                <small>${escapeHtml(k.note)}</small>
              </div>
            `).join('');
          }
          const bodyEl = document.querySelector('.post-body');
          if (bodyEl && remote.contentHtml) {
            bodyEl.innerHTML = sanitizeArticleHtml(remote.contentHtml);
            rebuildTocFromBody(bodyEl, document.querySelector('.post-toc-list'));
          }
        })
        .catch(() => {});
    }

    /* Tự động làm mới danh sách bài viết theo thời gian thực khi quay lại tab hoặc mỗi 25s */
    if (articlesGrid) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) renderLiveArticles();
      });
      setInterval(() => {
        if (!document.hidden) renderLiveArticles();
      }, 25000);
    }
  });
})();
