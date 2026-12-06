/* ============================================================================
   compare.js — So sánh thông minh 2–3 trường Đại học (3-Slot Picker + Visual Bars)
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

  const PRESETS = [
    { label: 'BKA · NEU · FTU (Top Miền Bắc)', codes: ['BKA', 'NEU', 'FTU'] },
    { label: 'HCMUT · UIT · HCMUS (ĐHQG TP.HCM)', codes: ['HCMUT', 'UIT', 'HCMUS'] },
    { label: 'YHA · YDS · PNTU (Khối Y Dược)', codes: ['YHA', 'YDS', 'PNTU'] },
    { label: 'HNUE · HCMUE · TNU (Khối Sư phạm)', codes: ['HNUE', 'HCMUE', 'TNU'] },
  ];

  function parseMaxScore(str) {
    const nums = String(str || '').match(/\d+(?:[.,]\d+)?/g);
    if (!nums) return 0;
    const valid = nums.map((n) => parseFloat(n.replace(',', '.'))).filter((n) => n >= 14 && n <= 30);
    return valid.length ? Math.max(...valid) : 0;
  }

  fetch('../data/universities.json')
    .then((res) => res.json())
    .then((data) => {
      universities = Array.isArray(data) ? data : [];
      selectedIds = selectedIds.filter((id) => universities.some((u) => u.id === id));
      if (selectedIds.length < 2 && universities.length >= 3) {
        selectedIds = [universities[0].id, universities[1].id, universities[2].id];
      }
      renderPicker();
      renderCompare();
    })
    .catch((err) => {
      console.error('Lỗi tải dữ liệu so sánh:', err);
      compareGrid.innerHTML = '<p class="loading-text">Không thể tải dữ liệu so sánh.</p>';
    });

  function saveSelected() {
    localStorage.setItem('compareList', JSON.stringify(selectedIds.filter(Boolean)));
  }

  function renderPicker() {
    if (!pickerHost) return;
    const optionsHtml = universities
      .map((u) => `<option value="${u.id}">${u.code ? `${u.code} — ` : ''}${u.name} (${u.city || ''})</option>`)
      .join('');

    pickerHost.style.display = 'block';
    pickerHost.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        ${PRESETS.map((p, i) => `<button type="button" class="filter-pill" data-preset-idx="${i}">${p.label}</button>`).join('')}
      </div>
      <div class="compare-slots-grid">
        ${[0, 1, 2].map((slot) => `
          <div class="compare-slot-box">
            <label for="compare-slot-${slot}">Trường so sánh #${slot + 1}</label>
            <select id="compare-slot-${slot}" data-slot="${slot}">
              <option value="">-- Không chọn --</option>
              ${optionsHtml}
            </select>
          </div>
        `).join('')}
      </div>
    `;

    [0, 1, 2].forEach((slot) => {
      const sel = document.getElementById(`compare-slot-${slot}`);
      if (!sel) return;
      sel.value = selectedIds[slot] || '';
      sel.addEventListener('change', () => {
        selectedIds[slot] = sel.value;
        saveSelected();
        renderCompare();
      });
    });

    pickerHost.querySelectorAll('[data-preset-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = PRESETS[Number(btn.getAttribute('data-preset-idx'))];
        if (!preset) return;
        const found = preset.codes
          .map((c) => universities.find((u) => String(u.code || '').toUpperCase() === c))
          .filter(Boolean)
          .map((u) => u.id);
        if (found.length) {
          selectedIds = found;
          saveSelected();
          renderPicker();
          renderCompare();
        }
      });
    });
  }

  function renderCompare() {
    const cleanIds = Array.from(new Set(selectedIds.filter(Boolean)));
    const selected = cleanIds.map((id) => universities.find((u) => u.id === id)).filter(Boolean);
    if (selected.length === 0) {
      compareGrid.innerHTML = '<p class="loading-text">Hãy chọn 2–3 trường ở phía trên để bắt đầu so sánh chi tiết.</p>';
      if (compareTableBody) compareTableBody.innerHTML = '';
      return;
    }

    const resolveImg = (src) => (/^(https?:\/\/|\/)/i.test(src) ? src : `../${src}`);
    compareGrid.innerHTML = selected.map((uni) => {
      const scoreVal = parseMaxScore(uni.maxScore);
      const pct = scoreVal ? Math.min(100, Math.round((scoreVal / 30) * 100)) : 75;
      return `
      <article class="uni-card">
        <a href="chi-tiet/${uni.slug}.html" class="uni-media-wrap">
          <img src="${resolveImg(uni.image)}" alt="${uni.name}" class="uni-img" loading="lazy">
          <span class="uni-media-badge">${uni.code ? `${uni.code} · ` : ''}${uni.tag}</span>
        </a>
        <div class="uni-content">
          <h3><a href="chi-tiet/${uni.slug}.html">${uni.name}</a></h3>
          <p><strong>Ngành nổi bật:</strong> ${uni.hotMajors}</p>
          <p><strong>Học phí:</strong> <span style="color:var(--el-cobalt);font-weight:700;">${uni.tuition}</span></p>
          <p><strong>Phương thức:</strong> ${uni.methods}</p>
          <div style="margin:6px 0 10px;">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;font-weight:700;">
              <span>Mức điểm chuẩn cao nhất</span>
              <span style="color:var(--el-cobalt);">${uni.maxScore}</span>
            </div>
            <div class="compare-bar-track"><div class="compare-bar-fill" style="width:${pct}%;"></div></div>
          </div>
          <div class="uni-footer">
            <span class="score-badge">${uni.city || 'Việt Nam'}</span>
            <a href="chi-tiet/${uni.slug}.html" class="read-more">Xem hồ sơ chi tiết →</a>
          </div>
        </div>
      </article>
    `;
    }).join('');

    if (compareTableBody) {
      compareTableBody.innerHTML = selected.map((uni) => `
        <tr>
          <td><strong><a href="chi-tiet/${uni.slug}.html" style="color:var(--el-ink)">${uni.code ? `${uni.code} · ` : ''}${uni.name}</a></strong></td>
          <td><span class="score-badge">${uni.maxScore}</span></td>
          <td><strong style="color:var(--el-cobalt)">${uni.tuition}</strong></td>
          <td>${uni.hotMajors}</td>
          <td>${uni.methods}</td>
        </tr>
      `).join('');
    }
  }
});
