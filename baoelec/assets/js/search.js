/* ============================================================================
   search.js — Tìm kiếm tức thì trường đại học & ngành học (Báo ELEC AI)
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const searchResults = document.getElementById('search-results');
  if (!searchInput || !searchResults) return;

  const path = window.location.pathname.replace(/\\/g, '/');
  const BASE = /\/pages\/chi-tiet\//.test(path) ? '../../' : (/\/(pages|admin)\//.test(path) ? '../' : '');
  let universities = [];

  fetch(`${BASE}data/universities.json`)
    .then((res) => res.json())
    .then((data) => { universities = Array.isArray(data) ? data : []; })
    .catch((err) => console.error('Lỗi tải dữ liệu tìm kiếm:', err));

  function renderResults(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      searchResults.classList.remove('active');
      searchResults.innerHTML = '';
      return;
    }

    const filtered = universities.filter((uni) =>
      uni.name.toLowerCase().includes(q)
      || (uni.code || '').toLowerCase().includes(q)
      || (uni.city || '').toLowerCase().includes(q)
      || uni.slug.toLowerCase().includes(q)
      || (uni.hotMajors || '').toLowerCase().includes(q)
      || (uni.tag || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      searchResults.innerHTML = '<div class="search-item"><p>Không tìm thấy trường hoặc ngành nào phù hợp.</p></div>';
      searchResults.classList.add('active');
      return;
    }

    searchResults.innerHTML = filtered.slice(0, 12).map((uni) => `
      <div class="search-item" onclick="window.location.href='${BASE}pages/chi-tiet/${uni.slug}.html'">
        <h4>${uni.name}${uni.code ? ` (${uni.code})` : ''}</h4>
        <p>Điểm cao nhất: <strong>${uni.maxScore}</strong> · ${uni.tag} · ${uni.tuition}</p>
      </div>
    `).join('');
    searchResults.classList.add('active');
  }

  searchInput.addEventListener('input', (e) => renderResults(e.target.value));
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      renderResults(searchInput.value);
    }
  });
  if (searchBtn) {
    searchBtn.addEventListener('click', (e) => {
      e.preventDefault();
      renderResults(searchInput.value);
      searchInput.focus();
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      searchResults.classList.remove('active');
    }
  });
});
