/**
 * scripts/zalo-bot/captureRealWebGuides.mjs
 * ---------------------------------------------------------------------------
 * Mở trực tiếp web ELEC AI (http://127.0.0.1:5179) bằng Playwright,
 * điều hướng đến từng màn hình Giáo viên & Học sinh thực tế,
 * khoanh tròn đỏ + đánh số mũi tên trực tiếp vào đúng nút/tab/ô tích thật trên web,
 * rồi xuất thành bộ ảnh PNG từng bước lưu tại `scripts/zalo-bot/cloud/guides/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.join(__dirname, 'cloud', 'guides');
const BASE_URL = process.env.ELEC_CAPTURE_URL || 'http://127.0.0.1:5179';

fs.mkdirSync(OUT_DIR, { recursive: true });

const MOCK_TEACHER_UID = 'mock-teacher-guide-1';
const MOCK_STUDENT_UID = 'mock-student-guide-1';

const DEMO_CLASSES = [
  {
    id: 'demo-class-12a1',
    name: '12A1 — Hóa học',
    subject: 'Hóa học',
    grade: 12,
    schoolYear: '2026 - 2027',
    teacherId: MOCK_TEACHER_UID,
    teacherName: 'Thầy Nguyễn Thế Duy',
    key: '12A1-K9M2P4Q8',
    requireApproval: true,
    members: [
      { id: 'stu-1', name: 'Nguyễn Minh Anh', email: 'minhanh@elecai.id.vn', sbd: '261201', joinedAt: Date.now() - 86400000 * 5 },
      { id: 'stu-2', name: 'Trần Hoàng Nam', email: 'hoangnam@elecai.id.vn', sbd: '261202', joinedAt: Date.now() - 86400000 * 4 },
      { id: 'stu-3', name: 'Lê Thảo Vy', email: 'thaovy@elecai.id.vn', sbd: '261203', joinedAt: Date.now() - 86400000 * 3 },
      { id: 'stu-4', name: 'Phạm Quốc Bảo', email: 'quocbao@elecai.id.vn', sbd: '261204', joinedAt: Date.now() - 86400000 * 2 },
    ],
    pendingMembers: [
      { id: 'pend-1', name: 'Vũ Gia Huy', email: 'giahuy@elecai.id.vn', requestedAt: Date.now() - 600000 },
      { id: 'pend-2', name: 'Đỗ Ngọc Hà', email: 'ngocha@elecai.id.vn', requestedAt: Date.now() - 180000 },
    ],
    createdAt: Date.now() - 86400000 * 10,
  },
  {
    id: 'demo-class-11a3',
    name: '11A3 — Vật lí',
    subject: 'Vật lí',
    grade: 11,
    schoolYear: '2026 - 2027',
    teacherId: MOCK_TEACHER_UID,
    teacherName: 'Thầy Nguyễn Thế Duy',
    key: '11A3-R7T5X2N9',
    requireApproval: false,
    members: [
      { id: 'stu-5', name: 'Hoàng Gia Linh', email: 'gialinh@elecai.id.vn', sbd: '261101', joinedAt: Date.now() - 86400000 * 2 },
    ],
    pendingMembers: [],
    createdAt: Date.now() - 86400000 * 6,
  },
];

const DEMO_EXAMS = [
  {
    id: 'demo-exam-1',
    title: 'Đề kiểm tra giữa kì I — Ester & Lipid (Chuẩn 3 phần GDPT 2018)',
    subject: 'Hóa học',
    grade: 12,
    classId: 'demo-class-12a1',
    teacherId: MOCK_TEACHER_UID,
    duration: 50,
    status: 'ready',
    questions: [
      { id: 'q1', type: 'single_choice', q: 'Công thức tổng quát của ester no, đơn chức, mạch hở là?', options: ['CnH2nO2', 'CnH2n-2O2', 'CnH2n+2O2', 'CnH2nO'], answer: 0 },
    ],
    createdAt: Date.now() - 86400000 * 2,
  },
];

async function clearAnnotations(page) {
  await page.evaluate(() => {
    document.querySelectorAll('.elec-bot-anno-layer').forEach((el) => el.remove());
  });
}

/**
 * Vẽ vòng khoanh tròn đỏ + huy hiệu số bước + mũi tên trực tiếp lên phần tử DOM thật.
 * @param {import('@playwright/test').Page} page
 * @param {Array<{box: {x:number,y:number,width:number,height:number}, num: number, label: string, pos?: 'top'|'bottom'|'left'|'right', shape?: 'pill'|'circle'}>} items
 * @param {{stepBadge: string, title: string, note?: string}} banner
 */
async function drawAnnotations(page, items, banner) {
  await clearAnnotations(page);
  await page.evaluate(({ items, banner }) => {
    const layer = document.createElement('div');
    layer.className = 'elec-bot-anno-layer';
    Object.assign(layer.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483647',
      pointerEvents: 'none',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    });

    // Banner tiêu đề bước ở góc dưới trái (không che thanh điều hướng trên cùng)
    if (banner) {
      const bar = document.createElement('div');
      Object.assign(bar.style, {
        position: 'fixed',
        left: '24px',
        bottom: '22px',
        maxWidth: '920px',
        padding: '12px 18px',
        borderRadius: '14px',
        background: 'rgba(15, 23, 42, 0.94)',
        border: '2px solid #ef4444',
        boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
      });
      bar.innerHTML = `
        <span style="padding:5px 11px;border-radius:8px;background:#ef4444;color:#fff;font-weight:900;font-size:13px;letter-spacing:0.05em;white-space:nowrap;">${banner.stepBadge}</span>
        <div>
          <div style="font-size:16px;font-weight:800;line-height:1.3;">${banner.title}</div>
          ${banner.note ? `<div style="font-size:13px;color:#fecaca;margin-top:2px;">${banner.note}</div>` : ''}
        </div>
        <span style="margin-left:auto;padding-left:12px;font-size:12px;color:#93c5fd;font-weight:700;white-space:nowrap;">elecai.id.vn</span>
      `;
      layer.appendChild(bar);
    }

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', String(window.innerWidth));
    svg.setAttribute('height', String(window.innerHeight));
    Object.assign(svg.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', overflow: 'visible' });

    const defs = document.createElementNS(svgNS, 'defs');
    defs.innerHTML = `
      <filter id="redGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#ef4444" flood-opacity="0.85"/>
      </filter>
    `;
    svg.appendChild(defs);
    layer.appendChild(svg);

    for (const item of items) {
      if (!item?.box) continue;
      const pad = 8;
      const x = Math.max(4, item.box.x - pad);
      const y = Math.max(4, item.box.y - pad);
      const w = item.box.width + pad * 2;
      const h = item.box.height + pad * 2;

      if (item.shape === 'circle') {
        const cx = x + w / 2;
        const cy = y + h / 2;
        const rx = Math.max(w / 2 + 8, 28);
        const ry = Math.max(h / 2 + 6, 24);
        const ell = document.createElementNS(svgNS, 'ellipse');
        ell.setAttribute('cx', String(cx));
        ell.setAttribute('cy', String(cy));
        ell.setAttribute('rx', String(rx));
        ell.setAttribute('ry', String(ry));
        ell.setAttribute('fill', 'rgba(239, 68, 68, 0.12)');
        ell.setAttribute('stroke', '#ef4444');
        ell.setAttribute('stroke-width', '4.5');
        ell.setAttribute('filter', 'url(#redGlow)');
        svg.appendChild(ell);
      } else {
        const rect = document.createElementNS(svgNS, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(w));
        rect.setAttribute('height', String(h));
        rect.setAttribute('rx', String(Math.min(24, Math.max(12, h / 3))));
        rect.setAttribute('fill', 'rgba(239, 68, 68, 0.11)');
        rect.setAttribute('stroke', '#ef4444');
        rect.setAttribute('stroke-width', '4.5');
        rect.setAttribute('filter', 'url(#redGlow)');
        svg.appendChild(rect);
      }

      // Nhãn đánh số đỏ nổi bật ngay sát vùng khoanh
      const badge = document.createElement('div');
      const pos = item.pos || (y > 95 ? 'top' : 'bottom');
      let left = Math.min(window.innerWidth - 360, Math.max(12, x));
      let top = pos === 'top' ? Math.max(10, y - 46) : Math.min(window.innerHeight - 105, y + h + 10);
      if (pos === 'right') {
        left = Math.min(window.innerWidth - 350, x + w + 14);
        top = Math.max(10, y + h / 2 - 20);
      } else if (pos === 'left') {
        left = Math.max(12, x - 290);
        top = Math.max(10, y + h / 2 - 20);
      }

      Object.assign(badge.style, {
        position: 'fixed',
        left: `${Math.round(left)}px`,
        top: `${Math.round(top)}px`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 13px 6px 7px',
        borderRadius: '999px',
        background: '#dc2626',
        border: '2px solid #ffffff',
        color: '#ffffff',
        fontSize: '14px',
        fontWeight: '800',
        boxShadow: '0 8px 24px rgba(220, 38, 38, 0.55)',
        whiteSpace: 'nowrap',
      });
      badge.innerHTML = `
        <span style="width:24px;height:24px;border-radius:50%;background:#ffffff;color:#dc2626;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;">${item.num}</span>
        <span>${item.label}</span>
      `;
      layer.appendChild(badge);
    }

    document.body.appendChild(layer);
  }, { items, banner });
}

async function getBox(locator) {
  try {
    const count = await locator.count();
    for (let i = 0; i < count; i++) {
      const el = locator.nth(i);
      if (await el.isVisible()) {
        const box = await el.evaluate((node) => {
          const r = node.getBoundingClientRect();
          return { x: r.left, y: r.top, width: r.width, height: r.height };
        });
        if (box && box.width > 8 && box.height > 8) return box;
      }
    }
  } catch { /* ignore */ }
  return null;
}

async function saveShot(page, fileName, items, banner) {
  // Ẩn các toast lỗi mạng cục bộ khi chụp ảnh hướng dẫn
  await page.evaluate(() => {
    document.querySelectorAll('.vt-toast, .toast, .pg-toast, [role="alert"]').forEach((el) => {
      if (!el.closest('.elec-bot-anno-layer')) el.style.display = 'none';
    });
  });
  await drawAnnotations(page, items.filter((x) => x.box), banner);
  await page.waitForTimeout(180);
  const outPath = path.join(OUT_DIR, fileName);
  const buf = await page.screenshot({ type: 'png' });
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      fs.writeFileSync(outPath, buf);
      break;
    } catch (err) {
      if (attempt === 2) throw err;
      await page.waitForTimeout(300);
    }
  }
  await clearAnnotations(page);
  const sizeKb = Math.round(fs.statSync(outPath).size / 1024);
  console.log(`  ✓ ${fileName} (${sizeKb} KB) · circled=${items.filter((x) => x.box).length}`);
  return outPath;
}

async function dismissPopups(page) {
  // Ẩn tuyệt đối popup poster quảng bá (SystemAnnouncementBanner: .sys-ann-*) & toast mạng cục bộ
  await page.addStyleTag({
    content: `
      .sys-ann-bar, .sys-ann-backdrop, .sys-ann-poster-backdrop, .sys-ann-modal-backdrop, .sys-ann-floating,
      [class*="sys-ann"],
      .vt-toast, .toast, .pg-toast {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      body.has-sys-ann { padding-top: 0 !important; }
    `,
  }).catch(() => {});
  // Đóng modal "CÁ NHÂN HÓA ELEC AI" (nút "Để sau") nếu xuất hiện
  const laterBtn = page.locator('button:has-text("Để sau")').first();
  if (await laterBtn.isVisible().catch(() => false)) {
    await laterBtn.click().catch(() => {});
    await page.waitForTimeout(450);
  }
  await page.waitForTimeout(250);
}

async function setupTeacherPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
  const page = await context.newPage();

  await page.addInitScript(({ uid, classes, exams }) => {
    localStorage.setItem('cs-dev-mock-user', JSON.stringify({
      uid,
      displayName: 'Thầy Nguyễn Thế Duy',
      email: 'duyfamabo@gmail.com',
      emailVerified: true,
      role: 'teacher',
      isAdmin: true,
    }));
    localStorage.setItem('cs-user-role:' + uid, 'teacher');
    localStorage.setItem('cs-user-meta', JSON.stringify({ [uid]: { role: 'teacher', email: 'duyfamabo@gmail.com' } }));
    localStorage.setItem(`cs-local-classes:${uid}`, JSON.stringify(classes));
    localStorage.setItem(`cs-local-exams:${uid}`, JSON.stringify(exams));
    localStorage.setItem('elec_onboarding_done', '1');
    localStorage.setItem('elec_onboarding_done_' + uid, '1');
    localStorage.setItem('elec_welcome_banner_seen', '1');
    localStorage.setItem('elec_promo_dismissed', '1');
    sessionStorage.setItem('elec_promo_dismissed', '1');
  }, { uid: MOCK_TEACHER_UID, classes: DEMO_CLASSES, exams: DEMO_EXAMS });

  return { context, page };
}

async function setupStudentPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
  const page = await context.newPage();

  await page.addInitScript(({ uid }) => {
    localStorage.setItem('cs-dev-mock-user', JSON.stringify({
      uid,
      displayName: 'Nguyễn Minh Anh',
      email: 'minhanh@elecai.id.vn',
      emailVerified: true,
      role: 'student',
    }));
    localStorage.setItem('cs-user-role:' + uid, 'student');
    localStorage.setItem('cs-user-meta', JSON.stringify({ [uid]: { role: 'student', email: 'minhanh@elecai.id.vn' } }));
    localStorage.setItem('theme', 'light');
    localStorage.setItem('elec_onboarding_done', '1');
    localStorage.setItem('elec_onboarding_done_' + uid, '1');
  }, { uid: MOCK_STUDENT_UID });

  return { context, page };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const manifest = {};
  const recordStep = (docId, file, caption) => {
    if (!manifest[docId]) manifest[docId] = [];
    manifest[docId].push({ file, caption });
  };

  try {
    /* ============================================================
       PHẦN 1: GIAO DIỆN GIÁO VIÊN (TEACHER DASHBOARD)
       ============================================================ */
    console.log('\n[1/2] Mở Teacher Dashboard thật trên', BASE_URL);
    const { context: tCtx, page } = await setupTeacherPage(browser);
    page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
    await page.goto(`${BASE_URL}/#classroom`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('button:has-text("Kho đề"), button:has-text("Quản lý Lớp học"), button:has-text("Tạo lớp")', { timeout: 20000 }).catch(() => {
      console.log('  [warn] TeacherDashboard selector wait timeout');
    });
    await page.waitForTimeout(1200);
    await dismissPopups(page);
    await page.waitForTimeout(400);
    console.log('  [debug] Teacher body preview:', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 260));

    // 1. Điều hướng sang mục "Lớp học" / "Quản lý Lớp học"
    const navClasses = page.locator('button:has-text("Lớp học"), a:has-text("Lớp học")').first();
    if (await navClasses.isVisible()) {
      await navClasses.click().catch(() => {});
      await page.waitForTimeout(900);
    }

    // --- GUIDE: classroom-create-and-join (Step 1: nút Tạo lớp mới) ---
    const btnCreateClass = page.locator('button:has-text("Tạo lớp mới"), button:has-text("Tạo lớp")').first();
    const boxNavClasses = await getBox(navClasses);
    const boxCreateClass = await getBox(btnCreateClass);
    const boxClassCard = await getBox(page.locator('text=12A1 — Hóa học').first());

    if (boxCreateClass) {
      await saveShot(
        page,
        'classroom-create-and-join-step1.png',
        [
          { box: boxNavClasses, num: 1, label: 'Vào mục Lớp học', pos: 'right' },
          { box: boxCreateClass, num: 2, label: 'Bấm "Tạo lớp mới"', pos: 'bottom', shape: 'circle' },
        ],
        {
          stepBadge: 'BƯỚC 1/2',
          title: 'Tạo lớp học mới trên Bảng điều khiển Giáo viên',
          note: 'Vào Quản lý Lớp học -> bấm nút "Tạo lớp mới"',
        },
      );
      recordStep('classroom-create-and-join', 'classroom-create-and-join-step1.png', 'Bước 1/2: Vào mục Lớp học và bấm nút "Tạo lớp mới"');

      // Mở CreateClassModal -> Step 2
      await btnCreateClass.click().catch(() => {});
      await page.waitForTimeout(800);
      const boxNameInput = await getBox(page.locator('input[placeholder*="10A1"], input[placeholder*="VD:"], input[placeholder*="12A"]').first());
      const boxExcelArea = await getBox(page.locator('textarea, button:has-text("Nhập file Excel"), button:has-text("Excel")').first());
      await saveShot(
        page,
        'classroom-create-and-join-step2.png',
        [
          { box: boxNameInput, num: 1, label: 'Nhập Tên lớp, Khối, Môn', pos: 'top' },
          { box: boxExcelArea, num: 2, label: 'Dán danh sách Excel/vnEdu & Cấp SBD', pos: 'bottom' },
        ],
        {
          stepBadge: 'BƯỚC 2/2',
          title: 'Điền thông tin lớp & nhập nhanh danh sách Excel/vnEdu/SMAS',
          note: 'Có thể tải Excel mẫu, dán trực tiếp danh sách và tự động cấp SBD',
        },
      );
      recordStep('classroom-create-and-join', 'classroom-create-and-join-step2.png', 'Bước 2/2: Nhập tên lớp, chọn khối/môn và dán danh sách từ Excel/vnEdu/SMAS');

      // Đóng modal tạo lớp
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // --- GUIDE: classroom-approval (Step 1: Mở lớp 12A1) ---
    const classCardTrigger = page.locator('text=12A1 — Hóa học').first();
    const boxClass12A1 = await getBox(classCardTrigger);
    if (boxClass12A1) {
      await saveShot(
        page,
        'classroom-approval-step1.png',
        [
          { box: boxNavClasses, num: 1, label: 'Vào Quản lý Lớp học', pos: 'right' },
          { box: boxClass12A1, num: 2, label: 'Bấm mở lớp cần tắt duyệt', pos: 'bottom', shape: 'pill' },
        ],
        {
          stepBadge: 'BƯỚC 1/2',
          title: 'Mở chi tiết lớp học cần tắt/bật duyệt thành viên',
          note: 'Bấm trực tiếp vào tên lớp học trong mục Quản lý Lớp học',
        },
      );
      recordStep('classroom-approval', 'classroom-approval-step1.png', 'Bước 1/2: Vào Quản lý Lớp học -> bấm mở lớp cần cấu hình duyệt thành viên');

      // Click mở ClassDetailModal!
      await classCardTrigger.click().catch(() => {});
      await page.waitForTimeout(900);

      // Click tab "Học sinh"
      const tabMembers = page.locator('.cd-tab:has-text("Học sinh"), button[role="tab"]:has-text("Học sinh")').first();
      if (await tabMembers.isVisible()) {
        await tabMembers.click();
        await page.waitForTimeout(500);
      }
      // Click sub-tab "Chờ duyệt vào lớp"
      const subPending = page.locator('button:has-text("Chờ duyệt vào lớp")').first();
      if (await subPending.isVisible()) {
        await subPending.click();
        await page.waitForTimeout(500);
      }

      const boxTabMembers = await getBox(tabMembers);
      const boxSubPending = await getBox(subPending);
      const boxApprovalCheck = await getBox(page.locator('label.cd-check, label:has-text("Học sinh phải được duyệt mới vào lớp")').first());
      const boxApproveAll = await getBox(page.locator('.cd-toolbar button:has-text("Duyệt tất cả")').first());

      await saveShot(
        page,
        'classroom-approval-step2.png',
        [
          { box: boxTabMembers, num: 1, label: 'Chọn tab "Học sinh"', pos: 'top' },
          { box: boxSubPending, num: 2, label: 'Chọn "Chờ duyệt vào lớp"', pos: 'right' },
          { box: boxApprovalCheck, num: 3, label: 'BỎ TÍCH ô này để tắt duyệt!', pos: 'bottom', shape: 'pill' },
          ...(boxApproveAll ? [{ box: boxApproveAll, num: 4, label: 'Hoặc bấm "Duyệt tất cả"', pos: 'right' }] : []),
        ],
        {
          stepBadge: 'BƯỚC 2/2',
          title: 'Tắt chế độ duyệt thành viên tại Tab Học sinh -> Chờ duyệt vào lớp',
          note: 'LƯU Ý: Ô tích này nằm ở tab "Học sinh" -> "Chờ duyệt vào lớp", KHÔNG nằm trong tab "Cài đặt"!',
        },
      );
      recordStep('classroom-approval', 'classroom-approval-step2.png', 'Bước 2/2: Chọn tab "Học sinh" -> "Chờ duyệt vào lớp" -> bỏ tích "Học sinh phải được duyệt mới vào lớp"');

      // --- GUIDE: classroom-retry-request ---
      const subRetry = page.locator('button:has-text("Đơn xin thi lại")').first();
      if (await subRetry.isVisible()) {
        await subRetry.click();
        await page.waitForTimeout(550);
        // Đo lại vị trí tabMembers sau khi modal đổi chiều cao
        const boxTabMembersRetry = await getBox(tabMembers);
        const boxSubRetry = await getBox(subRetry);
        await saveShot(
          page,
          'classroom-retry-request-step1.png',
          [
            { box: boxTabMembersRetry, num: 1, label: 'Tab "Học sinh"', pos: 'top' },
            { box: boxSubRetry, num: 2, label: 'Chọn "Đơn xin thi lại" để duyệt/từ chối', pos: 'bottom' },
          ],
          {
            stepBadge: 'HƯỚNG DẪN',
            title: 'Xem & Duyệt đơn xin thi lại của học sinh',
            note: 'Trong chi tiết lớp -> tab Học sinh -> mục con Đơn xin thi lại',
          },
        );
        recordStep('classroom-retry-request', 'classroom-retry-request-step1.png', 'Mở lớp -> tab "Học sinh" -> mục con "Đơn xin thi lại" để duyệt hoặc từ chối');
      }

      // --- GUIDE: scores-analytics-excel ---
      const tabScores = page.locator('.cd-tab:has-text("Bảng điểm"), button[role="tab"]:has-text("Bảng điểm")').first();
      if (await tabScores.isVisible()) {
        await tabScores.click();
        await page.waitForTimeout(600);
        const boxTabScores = await getBox(tabScores);
        const boxExportExcel = await getBox(page.locator('button:has-text("Xuất Excel")').first());
        const boxAiAnalytics = await getBox(page.locator('button:has-text("Phân tích AI")').first());
        await saveShot(
          page,
          'scores-analytics-excel-step1.png',
          [
            { box: boxTabScores, num: 1, label: 'Chọn tab "Bảng điểm & AI"', pos: 'top' },
            ...(boxAiAnalytics ? [{ box: boxAiAnalytics, num: 2, label: 'Phân tích AI chuyên sâu', pos: 'bottom' }] : []),
            ...(boxExportExcel ? [{ box: boxExportExcel, num: 3, label: 'Bấm "Xuất Excel (.xlsx)"', pos: 'bottom' }] : []),
          ],
          {
            stepBadge: 'HƯỚNG DẪN',
            title: 'Xem Bảng điểm ma trận, Phân tích AI & Xuất Excel',
            note: 'Mở chi tiết lớp -> tab Bảng điểm & AI -> xuất file Excel (.xlsx) chuẩn định dạng',
          },
        );
        recordStep('scores-analytics-excel', 'scores-analytics-excel-step1.png', 'Mở lớp -> tab "Bảng điểm & AI" để xem bảng điểm ma trận, phân tích AI và bấm "Xuất Excel"');
      }

      // --- GUIDE: classroom-gvbm (Step 1: Tab GV bộ môn trong ClassDetailModal) ---
      const tabGvbm = page.locator('.cd-tab:has-text("GV bộ môn"), button[role="tab"]:has-text("GV bộ môn")').first();
      if (await tabGvbm.isVisible()) {
        await tabGvbm.click();
        await page.waitForTimeout(1800);
        // Ẩn toast lỗi mạng cục bộ TRƯỚC khi đo getBoundingClientRect để tọa độ không bị dịch chuyển!
        await page.evaluate(() => {
          document.querySelectorAll('.vt-toast, .toast, .pg-toast, [role="alert"], [class*="sys-ann"]').forEach((el) => {
            if (!el.closest('.elec-bot-anno-layer')) el.style.display = 'none';
          });
        });
        await page.waitForTimeout(200);
        const selSubj = page.locator('.cd-body select').first();
        const btnMakeKey = page.locator('.cd-body button:has-text("Tạo key mới"), .cd-body button:has-text("Tạo key")').first();
        const boxTabGvbm = await getBox(tabGvbm);
        const boxSelectSubj = await getBox(selSubj);
        const boxBtnMakeKey = await getBox(btnMakeKey);
        await saveShot(
          page,
          'classroom-gvbm-step1.png',
          [
            { box: boxTabGvbm, num: 1, label: 'Chọn tab "GV bộ môn"', pos: 'top' },
            ...(boxSelectSubj ? [{ box: boxSelectSubj, num: 2, label: 'Chọn Môn học (bắt buộc)', pos: 'bottom' }] : []),
            ...(boxBtnMakeKey ? [{ box: boxBtnMakeKey, num: 3, label: 'Bấm "Tạo key mới" gửi GVBM', pos: 'bottom', shape: 'pill' }] : []),
          ],
          {
            stepBadge: 'BƯỚC 1/2 · GVCN',
            title: 'Giáo viên Chủ nhiệm tạo Key liên kết theo môn cho GVBM',
            note: 'LƯU Ý: Gửi KEY LIÊN KẾT GVBM tạo tại đây — KHÔNG dùng Mã lớp của học sinh!',
          },
        );
        recordStep('classroom-gvbm', 'classroom-gvbm-step1.png', 'Bước 1/2 (GV chủ nhiệm): Mở chi tiết lớp -> tab "GV bộ môn" -> chọn Môn học và bấm Tạo Key liên kết');
      }

      // Đóng ClassDetailModal
      const cdClose = page.locator('.cd-close, button[aria-label="Đóng"]').first();
      if (await cdClose.isVisible()) {
        await cdClose.click().catch(() => {});
        await page.waitForTimeout(500);
      } else {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    }

    // --- GUIDE: classroom-gvbm (Step 2: Khu vực Liên kết lớp GVBM ngoài màn hình Lớp học) ---
    const btnLinkGvbm = page.locator('button:has-text("Liên kết"), button:has-text("GVBM"), button:has-text("Nhập key")').first();
    const boxLinkGvbm = await getBox(btnLinkGvbm);
    if (boxLinkGvbm) {
      await saveShot(
        page,
        'classroom-gvbm-step2.png',
        [{ box: boxLinkGvbm, num: 1, label: 'GVBM bấm vào đây để dán Key liên kết', pos: 'bottom', shape: 'pill' }],
        {
          stepBadge: 'BƯỚC 2/2 · GVBM',
          title: 'Giáo viên Bộ môn nhập Key liên kết để tham gia lớp',
          note: 'Vào Quản lý Lớp học -> khu vực Liên kết lớp GVBM -> dán Key GVCN vừa cấp',
        },
      );
      recordStep('classroom-gvbm', 'classroom-gvbm-step2.png', 'Bước 2/2 (GV bộ môn): Vào Quản lý Lớp học -> bấm khu vực Liên kết lớp GVBM và dán Key do GVCN gửi');
    }

    // --- GUIDE: exam-word-shuffle & exam-ai-autoexam & live-proctor-anticheat ---
    const navExams = page.locator('button:has-text("Biên soạn"), button:has-text("Kho đề"), a:has-text("Kho đề")').first();
    if (await navExams.isVisible()) {
      await navExams.click().catch(() => {});
      await page.waitForTimeout(1000);
      const boxNavExams = await getBox(navExams);
      const tabAiWord = page.locator('button:has-text("AI Tạo đề & Word"), button:has-text("Mô phỏng & Đảo đề")').first();
      const boxTabAiWord = await getBox(tabAiWord);

      if (boxTabAiWord) {
        await saveShot(
          page,
          'exam-word-shuffle-step1.png',
          [
            { box: boxNavExams, num: 1, label: 'Vào mục "Biên soạn & Kho đề"', pos: 'right' },
            { box: boxTabAiWord, num: 2, label: 'Chọn "AI Tạo đề & Word"', pos: 'bottom', shape: 'pill' },
          ],
          {
            stepBadge: 'BƯỚC 1/2',
            title: 'Mở khu vực Biên soạn & Nhập đề từ file Word (.docx)',
            note: 'Vào Biên soạn & Kho đề -> bấm tab "AI Tạo đề & Word"',
          },
        );
        recordStep('exam-word-shuffle', 'exam-word-shuffle-step1.png', 'Bước 1/2: Vào mục "Biên soạn & Kho đề" -> bấm tab "AI Tạo đề & Word"');

        await tabAiWord.click().catch(() => {});
        await page.waitForTimeout(1000);

        // Nếu hiện modal "Tạo đề cho lớp nào?", chọn 12A1 — Hóa học
        const pick12A1 = page.locator('button:has-text("12A1"), div[role="button"]:has-text("12A1")').first();
        if (await page.locator('text=Tạo đề cho lớp nào?').isVisible().catch(() => false) && await pick12A1.isVisible().catch(() => false)) {
          await pick12A1.click().catch(() => {});
          await page.waitForTimeout(900);
        }

        // Tab Nhập Word (.docx)
        const tabWord = page.locator('button:has-text("Nhập từ Word"), button:has-text("Nhập Word"), button:has-text(".docx"), button:has-text("Đảo đề")').first();
        if (await tabWord.isVisible().catch(() => false)) {
          await tabWord.click().catch(() => {});
          await page.waitForTimeout(800);
          const boxTabWord = await getBox(tabWord);
          const boxUploadZone = await getBox(page.locator('label:has-text("Chọn file"), button:has-text("Tải file"), button:has-text("Chọn file"), .ei-drop, .wi-drop').first());
          await saveShot(
            page,
            'exam-word-shuffle-step2.png',
            [
              { box: boxTabWord, num: 1, label: 'Chọn chế độ Nhập Word (.docx)', pos: 'bottom' },
              ...(boxUploadZone ? [{ box: boxUploadZone, num: 2, label: 'Tải file Word 3 phần lên để đảo mã đề & xuất ZIP A4', pos: 'top' }] : []),
            ],
            {
              stepBadge: 'BƯỚC 2/2',
              title: 'Tải file Word (.docx) 3 phần GDPT 2018 -> Đảo đề & Xuất ZIP A4',
              note: 'Hệ thống tự bóc tách 3 phần, giữ công thức OMML/LaTeX và xuất trọn bộ ZIP in A4',
            },
          );
          recordStep('exam-word-shuffle', 'exam-word-shuffle-step2.png', 'Bước 2/2: Chọn tab Nhập Word (.docx) -> tải đề lên -> đảo mã đề và xuất ZIP in A4');
        }

        // Tab AI Tạo đề (AutoExam)
        const tabAi = page.locator('button:has-text("AI Tạo đề"), button:has-text("AutoExam"), button:has-text("Tạo bằng AI")').first();
        if (await tabAi.isVisible().catch(() => false)) {
          await tabAi.click().catch(() => {});
          await page.waitForTimeout(900);
          const boxTabAi = await getBox(tabAi);
          const boxAiInput = await getBox(page.locator('textarea, input[placeholder*="chủ đề"], input[placeholder*="Chủ đề"], input[placeholder*="môn"]').first());
          await saveShot(
            page,
            'exam-ai-autoexam-step1.png',
            [
              { box: boxTabAi, num: 1, label: 'Mở AutoExam AI Studio', pos: 'bottom' },
              ...(boxAiInput ? [{ box: boxAiInput, num: 2, label: 'Nhập chủ đề / cấu hình ma trận 3 phần THPT 2025', pos: 'top' }] : []),
            ],
            {
              stepBadge: 'HƯỚNG DẪN',
              title: 'AI Tạo đề 3 phần chuẩn THPT 2025/2026 & Giao đề phụ đạo',
              note: 'Chọn môn/khối/ma trận -> AI tự sinh đề kèm lời giải & lọc HS dưới 5.0 để giao phụ đạo',
            },
          );
          recordStep('exam-ai-autoexam', 'exam-ai-autoexam-step1.png', 'Vào "Biên soạn & Kho đề" -> mở tab AutoExam AI Studio để sinh đề 3 phần chuẩn THPT 2025');
        }

        // Đóng mọi modal đang mở trước khi sang Khảo thí & Chấm thi
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(400);
        const anyCloseBtn = page.locator('button[aria-label="Đóng"], button:has-text("✕"), button:has-text("×")').first();
        if (await anyCloseBtn.isVisible().catch(() => false)) {
          await anyCloseBtn.click().catch(() => {});
          await page.waitForTimeout(400);
        }
      }
    }

    // --- GUIDE: omr-paper-grading (Mục Khảo thí & Chấm thi -> Chấm phiếu A4 OMR) ---
    const navExamOps = page.locator('button:has-text("Khảo thí"), a:has-text("Khảo thí")').first();
    if (await navExamOps.isVisible()) {
      await navExamOps.click().catch(() => {});
      await page.waitForTimeout(1000);
      const btnOmrTab = page.locator('button:has-text("Chấm phiếu"), button:has-text("OMR"), button:has-text("Phiếu A4")').first();
      if (await btnOmrTab.isVisible()) {
        await btnOmrTab.click().catch(() => {});
        await page.waitForTimeout(900);
      }
      const boxNavExamOps = await getBox(navExamOps);
      const boxOmrAction = await getBox(page.locator('button:has-text("Tạo kỳ chấm"), button:has-text("In phiếu"), button:has-text("Quét"), button:has-text("Chấm phiếu")').first());
      await saveShot(
        page,
        'omr-paper-grading-step1.png',
        [
          { box: boxNavExamOps, num: 1, label: 'Vào mục "Khảo thí"', pos: 'right' },
          ...(boxOmrAction ? [{ box: boxOmrAction, num: 2, label: 'Tạo kỳ chấm / In phiếu A4 / Quét OMR', pos: 'bottom', shape: 'pill' }] : []),
        ],
        {
          stepBadge: 'HƯỚNG DẪN',
          title: 'Chấm phiếu trắc nghiệm giấy A4 (OMR) bằng Camera / Ảnh',
          note: 'Tải mẫu phiếu tô A4 chuẩn 3 phần -> chụp/quét bằng điện thoại -> xuất bảng điểm Excel',
        },
      );
      recordStep('omr-paper-grading', 'omr-paper-grading-step1.png', 'Vào mục "Khảo thí & Chấm thi" -> chọn Chấm phiếu A4 (OMR) để in phiếu, quét camera và xuất Excel');
    }

    await tCtx.close();

    /* ============================================================
       PHẦN 2: GIAO DIỆN HỌC SINH, BẢNG GIÁ VIP & HỒ SƠ
       ============================================================ */
    console.log('\n[2/2] Mở giao diện Học sinh, Bảng giá & Hồ sơ trên', BASE_URL);
    const { context: sCtx, page: sPage } = await setupStudentPage(browser);

    // --- GUIDE: student-join-class ---
    await sPage.goto(`${BASE_URL}/#classroom`, { waitUntil: 'domcontentloaded' });
    await sPage.waitForTimeout(2200);
    await dismissPopups(sPage);
    await sPage.waitForTimeout(400);
    const boxJoinBtn = await getBox(sPage.locator('button:has-text("Tham gia lớp mới"), button:has-text("Nhập mã lớp ngay"), input[placeholder*="mã lớp"]').first());
    if (boxJoinBtn) {
      await saveShot(
        sPage,
        'student-join-class-step1.png',
        [{ box: boxJoinBtn, num: 1, label: 'Học sinh bấm vào đây để nhập Mã lớp', pos: 'bottom', shape: 'pill' }],
        {
          stepBadge: 'HƯỚNG DẪN · HỌC SINH',
          title: 'Học sinh tham gia lớp học bằng Mã lớp / Mã QR',
          note: 'Đăng nhập vai trò Học sinh -> Lớp học của tôi -> bấm "Tham gia lớp mới" hoặc "Nhập mã lớp ngay"',
        },
      );
      recordStep('student-join-class', 'student-join-class-step1.png', 'Học sinh vào "Lớp học của tôi" -> bấm "Tham gia lớp mới" và nhập Mã lớp Thầy/Cô gửi');
    }

    // --- GUIDE: pricing-vip-free & payment-vietqr-key ---
    await sPage.goto(`${BASE_URL}/#pricing`, { waitUntil: 'domcontentloaded' });
    await sPage.waitForTimeout(2000);
    await dismissPopups(sPage);
    const boxPricingCard = await getBox(sPage.locator('text=999.000đ, text=299.000đ, .ns9-tier-card').first());
    const boxRoleSwitch = await getBox(sPage.locator('button:has-text("Giáo viên"), button:has-text("Học sinh")').first());
    if (boxPricingCard || boxRoleSwitch) {
      await saveShot(
        sPage,
        'pricing-vip-free-step1.png',
        [
          ...(boxRoleSwitch ? [{ box: boxRoleSwitch, num: 1, label: 'Chọn vai trò Giáo viên / Học sinh', pos: 'top' }] : []),
          ...(boxPricingCard ? [{ box: boxPricingCard, num: 2, label: 'Chọn gói VIP để quét VietQR kích hoạt tự động', pos: 'bottom' }] : []),
        ],
        {
          stepBadge: 'BẢNG GIÁ CHÍNH THỨC',
          title: 'Nâng cấp Giáo viên VIP (999k/năm) & Học sinh VIP (299k/năm)',
          note: 'Quét mã VietQR trên web tự động kích hoạt sau 15-30 giây (MBBANK 999988882010)',
        },
      );
      recordStep('pricing-vip-free', 'pricing-vip-free-step1.png', 'Vào mục Nâng cấp VIP trên web elecai.id.vn -> chọn gói Giáo viên VIP (999k) hoặc Học sinh VIP (299k)');
    }

    // --- GUIDE: account-login-otp (Hồ sơ & Mã định danh ELECAI-XXXXXX) ---
    await sPage.goto(`${BASE_URL}/#profile`, { waitUntil: 'domcontentloaded' });
    await sPage.waitForTimeout(2000);
    await dismissPopups(sPage);
    const boxElecId = await getBox(sPage.locator('text=/ELECAI-[A-Z0-9]+/i').first());
    if (boxElecId) {
      await saveShot(
        sPage,
        'account-login-otp-step1.png',
        [{ box: boxElecId, num: 1, label: 'Mã định danh ELECAI-XXXXXX của bạn ở đây!', pos: 'bottom', shape: 'circle' }],
        {
          stepBadge: 'HƯỚNG DẪN TÀI KHOẢN',
          title: 'Cách xem Mã định danh tài khoản (ELECAI-XXXXXX)',
          note: 'Mở trang Hồ sơ để lấy mã ELECAI-XXXXXX khi cần Admin hỗ trợ hoặc chuyển khoản VIP',
        },
      );
      recordStep('account-login-otp', 'account-login-otp-step1.png', 'Mở trang Hồ sơ cá nhân để xem Mã định danh tài khoản (ELECAI-XXXXXX)');
    }

    await sCtx.close();

    // Lưu manifest ánh xạ docId -> danh sách ảnh chụp màn hình web thật
    const manifestPath = path.join(OUT_DIR, 'real-steps-manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    console.log('\n✅ Hoàn tất chụp ảnh web thật có khoanh tròn đỏ!');
    console.log('Manifest:', manifestPath);
    console.log(JSON.stringify(manifest, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
