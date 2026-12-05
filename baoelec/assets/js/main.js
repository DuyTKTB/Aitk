/* ============================================================================
   main.js — Bộ điều khiển dùng chung cho Báo ELEC AI (baoelec)
   - Hỗ trợ Light/Dark Theme đồng bộ với Landing ELEC AI
   - Thanh tiến độ cuộn, Menu Mobile Drawer, Bộ lọc Danh mục 9Study
   - Render dữ liệu cho Trang chủ, Điểm chuẩn, Đề án, Học phí, Cẩm nang
   ============================================================================ */

(function () {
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
    return /^https?:\/\//i.test(src) ? src : `${BASE}${src}`;
  }

  function createUniCard(uni, compareList) {
    const isAdded = compareList.includes(uni.id);
    const card = document.createElement('article');
    card.className = 'uni-card';
    card.dataset.tag = uni.tag || '';
    card.innerHTML = `
      <a href="${BASE}pages/chi-tiet/${uni.slug}.html" class="uni-media-wrap">
        <img src="${resolveImg(uni.image)}" alt="${uni.name}" class="uni-img" loading="lazy">
        <span class="uni-media-badge">${uni.code ? `${uni.code} · ` : ''}${uni.tag}</span>
      </a>
      <div class="uni-content">
        <h3><a href="${BASE}pages/chi-tiet/${uni.slug}.html">${uni.name}</a></h3>
        <p><strong>Ngành nổi bật:</strong> ${uni.hotMajors}. <strong>Học phí:</strong> ${uni.tuition}.</p>
        <div class="uni-footer">
          <span class="score-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            ${uni.maxScore} điểm
          </span>
          <div class="uni-actions-right">
            <button type="button" class="compare-toggle-btn ${isAdded ? 'is-added' : ''}" data-compare-id="${uni.id}" onclick="window.__baoelecToggleCompare('${uni.id}', this)">
              ${isAdded ? 'Đã chọn so sánh ✓' : '+ So sánh'}
            </button>
            <a href="${BASE}pages/chi-tiet/${uni.slug}.html" class="read-more">
              Chi tiết
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </a>
          </div>
        </div>
      </div>
    `;
    return card;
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

    /* Render dữ liệu Trường / Bảng điểm / Cẩm nang */
    const uniGrid = document.getElementById('uni-grid');
    const compactFeatured = document.getElementById('compact-featured-list');
    const scoreTableBody = document.getElementById('score-table-body');
    const tuitionTableBody = document.getElementById('tuition-table-body');
    const articlesGrid = document.getElementById('articles-grid');

    if (uniGrid || compactFeatured || scoreTableBody || tuitionTableBody) {
      fetch(`${BASE}data/universities.json`)
        .then((res) => {
          if (!res.ok) throw new Error('Network error');
          return res.json();
        })
        .then((data) => {
          const compareList = getCompareList();

          /* Render cột 5 bài ngắn nổi bật bên phải (nếu có) */
          if (compactFeatured) {
            compactFeatured.innerHTML = data.slice(1, 6).map((uni) => `
              <a href="${BASE}pages/chi-tiet/${uni.slug}.html" class="compact-story-row">
                <div class="compact-thumb">
                  <img src="${resolveImg(uni.image)}" alt="${uni.name}" loading="lazy">
                </div>
                <div class="compact-info">
                  <h4>${uni.name}: Điểm chuẩn ${uni.maxScore} · ${uni.methods.split(',')[0]}</h4>
                  <div class="compact-tag-row">
                    <span class="compact-tag">${uni.tag}</span>
                    <span class="compact-score">${uni.tuition}</span>
                  </div>
                </div>
              </a>
            `).join('');
          }

          /* Render lưới trường với bộ lọc pill + xem thêm mượt mà cho 105 trường */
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

            renderGrid('all', '');

            const filterButtons = document.querySelectorAll('[data-filter-tag]');
            filterButtons.forEach((btn) => {
              btn.addEventListener('click', () => {
                filterButtons.forEach((b) => b.classList.remove('is-active'));
                btn.classList.add('is-active');
                const tag = btn.getAttribute('data-filter-tag') || 'all';
                renderGrid(tag, document.getElementById('search-input')?.value || '');
              });
            });

            document.getElementById('search-input')?.addEventListener('input', (e) => {
              const activeTag = document.querySelector('[data-filter-tag].is-active')?.getAttribute('data-filter-tag') || 'all';
              renderGrid(activeTag, e.target.value || '');
            });
          }

          /* Bảng tổng hợp điểm chuẩn (trang diem-chuan.html) */
          if (scoreTableBody) {
            scoreTableBody.innerHTML = data.map((uni) => `
              <tr>
                <td><strong><a href="${BASE}pages/chi-tiet/${uni.slug}.html" style="color:var(--el-ink)">${uni.name}</a></strong></td>
                <td><span class="compact-tag">${uni.tag}</span></td>
                <td>${uni.hotMajors}</td>
                <td><span class="score-badge">${uni.maxScore}</span></td>
                <td><a href="${BASE}pages/chi-tiet/${uni.slug}.html" class="read-more">Xem chi tiết →</a></td>
              </tr>
            `).join('');
          }

          /* Bảng học phí (trang hoc-phi.html) */
          if (tuitionTableBody) {
            tuitionTableBody.innerHTML = data.map((uni) => `
              <tr>
                <td><strong><a href="${BASE}pages/chi-tiet/${uni.slug}.html" style="color:var(--el-ink)">${uni.name}</a></strong></td>
                <td><strong style="color:var(--el-cobalt)">${uni.tuition}</strong></td>
                <td>${uni.methods}</td>
                <td><a href="${BASE}pages/chi-tiet/${uni.slug}.html" class="read-more">Chi tiết →</a></td>
              </tr>
            `).join('');
          }
        })
        .catch((err) => {
          console.error('Lỗi tải universities.json:', err);
          if (uniGrid) {
            uniGrid.innerHTML = '<p class="loading-text">Không thể tải dữ liệu trường học. Hãy mở trang qua HTTP server (ví dụ npx serve .).</p>';
          }
        });
    }

    /* Render danh sách bài viết cẩm nang (trang cam-nang.html) */
    if (articlesGrid) {
      fetch(`${BASE}data/articles.json`)
        .then((res) => res.json())
        .then((articles) => {
          articlesGrid.innerHTML = '';
          articles.forEach((art) => {
            const el = document.createElement('article');
            el.className = 'uni-card';
            el.innerHTML = `
              <a href="${BASE}pages/chi-tiet/bach-khoa-ha-noi.html" class="uni-media-wrap">
                <img src="${art.thumbnail}" alt="${art.title}" class="uni-img" loading="lazy">
                <span class="uni-media-badge">${art.category || 'Cẩm nang'}</span>
              </a>
              <div class="uni-content">
                <h3><a href="${BASE}pages/chi-tiet/bach-khoa-ha-noi.html">${art.title}</a></h3>
                <p>${art.excerpt || ''}</p>
                <div class="uni-footer">
                  <span class="score-badge">${art.date || '2026'}</span>
                  <a href="${BASE}pages/chi-tiet/bach-khoa-ha-noi.html" class="read-more">Đọc bài →</a>
                </div>
              </div>
            `;
            articlesGrid.appendChild(el);
          });
        })
        .catch(() => {
          articlesGrid.innerHTML = '<p class="loading-text">Chưa tải được danh sách bài viết.</p>';
        });
    }
  });
})();
