/* ============================================================================
   compare.js — So sánh trường đại học tương tác (Báo ELEC AI)
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const compareGrid = document.getElementById('compare-grid');
  const compareTableBody = document.getElementById('compare-table-body');
  const pickerHost = document.getElementById('compare-picker-host');
  if (!compareGrid) return;

  let universities = [];
  let selectedIds = [];
  try {
    selectedIds = JSON.parse(localStorage.getItem('compareList') || '[]');
    if (!Array.isArray(selectedIds)) selectedIds = [];
  } catch {
    selectedIds = [];
  }

  fetch('../data/universities.json')
    .then((res) => res.json())
    .then((data) => {
      universities = Array.isArray(data) ? data : [];
      if (selectedIds.length === 0 && universities.length >= 2) {
        selectedIds = [universities[0].id, universities[1].id];
      }
      renderPicker();
      renderCompare();
    })
    .catch((err) => {
      console.error('Lỗi tải dữ liệu so sánh:', err);
      compareGrid.innerHTML = '<p class="loading-text">Không thể tải dữ liệu so sánh.</p>';
    });

  function saveSelected() {
    localStorage.setItem('compareList', JSON.stringify(selectedIds));
  }

  function renderPicker() {
    if (!pickerHost) return;
    pickerHost.innerHTML = universities.map((u) => {
      const on = selectedIds.includes(u.id);
      return `<button type="button" class="filter-pill ${on ? 'is-active' : ''}" data-pick-id="${u.id}">${u.name}</button>`;
    }).join('');

    pickerHost.querySelectorAll('[data-pick-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-pick-id');
        if (selectedIds.includes(id)) {
          selectedIds = selectedIds.filter((x) => x !== id);
        } else {
          if (selectedIds.length >= 3) selectedIds.shift();
          selectedIds.push(id);
        }
        saveSelected();
        renderPicker();
        renderCompare();
      });
    });
  }

  function renderCompare() {
    const selected = universities.filter((u) => selectedIds.includes(u.id));
    if (selected.length === 0) {
      compareGrid.innerHTML = '<p class="loading-text">Hãy chọn 2–3 trường ở phía trên để bắt đầu so sánh chi tiết.</p>';
      if (compareTableBody) compareTableBody.innerHTML = '';
      return;
    }

    const resolveImg = (src) => (/^https?:\/\//i.test(src) ? src : `../${src}`);
    compareGrid.innerHTML = selected.map((uni) => `
      <article class="uni-card">
        <a href="chi-tiet/${uni.slug}.html" class="uni-media-wrap">
          <img src="${resolveImg(uni.image)}" alt="${uni.name}" class="uni-img" loading="lazy">
          <span class="uni-media-badge">${uni.tag}</span>
        </a>
        <div class="uni-content">
          <h3><a href="chi-tiet/${uni.slug}.html">${uni.name}</a></h3>
          <p><strong>Ngành nổi bật:</strong> ${uni.hotMajors}</p>
          <p><strong>Học phí:</strong> ${uni.tuition}</p>
          <p><strong>Phương thức:</strong> ${uni.methods}</p>
          <div class="uni-footer">
            <span class="score-badge">Cao nhất: ${uni.maxScore}</span>
            <a href="chi-tiet/${uni.slug}.html" class="read-more">Xem đề án →</a>
          </div>
        </div>
      </article>
    `).join('');

    if (compareTableBody) {
      compareTableBody.innerHTML = selected.map((uni) => `
        <tr>
          <td><strong>${uni.name}</strong></td>
          <td><span class="score-badge">${uni.maxScore}</span></td>
          <td>${uni.tuition}</td>
          <td>${uni.hotMajors}</td>
          <td>${uni.methods}</td>
        </tr>
      `).join('');
    }
  }
});
