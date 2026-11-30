/**
 * Tạo bộ Avatar chuyên nghiệp chuẩn tròn Zalo (1024x1024 PNG) từ logo chính thức ELEC AI.
 * Xuất ra 2 phiên bản:
 *   1) bot-avatar-elec-ai-dark.png  — Navy Futuristic Pro (phát sáng công nghệ, nổi bật cả Dark & Light mode)
 *   2) bot-avatar-elec-ai-light.png — Pearl Executive Pro (nền sáng thanh lịch, sắc nét tuyệt đối trên Zalo Dark Mode)
 *
 * Chạy: node scripts/zalo-bot/generateBotAvatars.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(__dirname, 'cloud', 'guides');
const EMBLEM_PATH = path.join(REPO_ROOT, 'public', 'img', 'elec-emblem.png');

function toDataUri(filePath) {
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

function buildDarkAvatarHtml(emblemUri) {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1024px;
    height: 1024px;
    overflow: hidden;
    background: #040b1c;
    font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
  }
  .stage {
    position: relative;
    width: 1024px;
    height: 1024px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background:
      radial-gradient(circle at 50% 38%, rgba(37, 138, 255, 0.34) 0%, rgba(15, 45, 110, 0.45) 38%, #050d22 76%, #020612 100%);
  }
  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(56, 189, 248, 0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(56, 189, 248, 0.06) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(circle at 50% 50%, rgba(0,0,0,0.85) 20%, transparent 72%);
  }
  .glow-top {
    position: absolute;
    width: 640px;
    height: 640px;
    top: 120px;
    left: 192px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0, 224, 255, 0.28) 0%, rgba(59, 130, 246, 0.14) 45%, transparent 72%);
    filter: blur(22px);
  }
  .rings {
    position: absolute;
    inset: 0;
    width: 1024px;
    height: 1024px;
  }
  /* Safe zone tròn Zalo: đường kính ~880px ở tâm 512,512 */
  .content {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    margin-top: -10px;
  }
  .emblem-wrap {
    position: relative;
    width: 500px;
    height: 455px;
    display: flex;
    align-items: center;
    justify-content: center;
    filter: drop-shadow(0 18px 36px rgba(0, 180, 255, 0.42)) drop-shadow(0 0 18px rgba(147, 197, 253, 0.35));
  }
  .emblem-wrap img {
    width: 470px;
    height: auto;
    object-fit: contain;
  }
  .wordmark {
    margin-top: -12px;
    display: flex;
    align-items: baseline;
    gap: 16px;
    letter-spacing: 0.04em;
    line-height: 1;
  }
  .word-elec {
    font-size: 112px;
    font-weight: 900;
    color: #ffffff;
    text-shadow: 0 6px 26px rgba(14, 165, 233, 0.45);
  }
  .word-ai {
    font-size: 112px;
    font-weight: 900;
    background: linear-gradient(180deg, #67e8f9 0%, #38bdf8 55%, #2563eb 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 6px 22px rgba(56, 189, 248, 0.55));
  }
  .sub-pill {
    margin-top: 24px;
    padding: 10px 30px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.22), rgba(99, 102, 241, 0.24));
    border: 2px solid rgba(103, 232, 249, 0.55);
    color: #e0f2fe;
    font-size: 26px;
    font-weight: 800;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    box-shadow: 0 8px 24px rgba(2, 132, 199, 0.32);
  }
</style>
</head>
<body>
  <div class="stage">
    <div class="grid"></div>
    <div class="glow-top"></div>
    <svg class="rings" viewBox="0 0 1024 1024" fill="none">
      <defs>
        <linearGradient id="ringA" x1="120" y1="120" x2="904" y2="904" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="50%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#818cf8" />
        </linearGradient>
        <linearGradient id="ringB" x1="900" y1="140" x2="140" y2="900" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.85" />
          <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.8" />
        </linearGradient>
      </defs>
      <!-- Vòng viền ngoài chuẩn khớp khung tròn avatar Zalo -->
      <circle cx="512" cy="512" r="466" stroke="url(#ringA)" stroke-width="10" opacity="0.92" />
      <circle cx="512" cy="512" r="442" stroke="url(#ringB)" stroke-width="3" stroke-dasharray="18 14" opacity="0.7" />
      <circle cx="512" cy="512" r="416" stroke="rgba(125,211,252,0.16)" stroke-width="2" />
      <!-- Điểm sáng công nghệ 4 góc quỹ đạo -->
      <circle cx="512" cy="46" r="10" fill="#67e8f9" />
      <circle cx="978" cy="512" r="8" fill="#818cf8" />
      <circle cx="512" cy="978" r="8" fill="#38bdf8" />
      <circle cx="46" cy="512" r="8" fill="#22d3ee" />
    </svg>
    <div class="content">
      <div class="emblem-wrap">
        <img src="${emblemUri}" alt="ELEC AI Emblem" />
      </div>
      <div class="wordmark">
        <span class="word-elec">ELEC</span>
        <span class="word-ai">AI</span>
      </div>
      <div class="sub-pill">OFFICIAL BOT</div>
    </div>
  </div>
</body>
</html>`;
}

function buildLightAvatarHtml(emblemUri) {
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1024px;
    height: 1024px;
    overflow: hidden;
    background: #ffffff;
    font-family: 'Segoe UI', 'Inter', system-ui, -apple-system, sans-serif;
  }
  .stage {
    position: relative;
    width: 1024px;
    height: 1024px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background:
      radial-gradient(circle at 50% 32%, #ffffff 0%, #f4f9ff 58%, #e2effe 100%);
  }
  .rings {
    position: absolute;
    inset: 0;
    width: 1024px;
    height: 1024px;
  }
  .content {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    margin-top: -6px;
  }
  .emblem-wrap {
    width: 500px;
    height: 455px;
    display: flex;
    align-items: center;
    justify-content: center;
    filter: drop-shadow(0 14px 26px rgba(37, 99, 235, 0.22));
  }
  .emblem-wrap img {
    width: 472px;
    height: auto;
    object-fit: contain;
  }
  .wordmark {
    margin-top: -12px;
    display: flex;
    align-items: baseline;
    gap: 16px;
    letter-spacing: 0.04em;
    line-height: 1;
  }
  .word-elec {
    font-size: 112px;
    font-weight: 900;
    color: #163a7a;
  }
  .word-ai {
    font-size: 112px;
    font-weight: 900;
    background: linear-gradient(180deg, #38bdf8 0%, #2563eb 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .sub-pill {
    margin-top: 24px;
    padding: 10px 30px;
    border-radius: 999px;
    background: linear-gradient(90deg, #1d4ed8, #0284c7);
    color: #ffffff;
    font-size: 25px;
    font-weight: 800;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    box-shadow: 0 10px 24px rgba(37, 99, 235, 0.28);
  }
</style>
</head>
<body>
  <div class="stage">
    <svg class="rings" viewBox="0 0 1024 1024" fill="none">
      <defs>
        <linearGradient id="ringL" x1="100" y1="100" x2="924" y2="924" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0284c7" />
          <stop offset="50%" stop-color="#2563eb" />
          <stop offset="100%" stop-color="#4f46e5" />
        </linearGradient>
      </defs>
      <circle cx="512" cy="512" r="466" stroke="url(#ringL)" stroke-width="14" />
      <circle cx="512" cy="512" r="438" stroke="#60a5fa" stroke-width="3" stroke-dasharray="16 12" opacity="0.55" />
    </svg>
    <div class="content">
      <div class="emblem-wrap">
        <img src="${emblemUri}" alt="ELEC AI Emblem" />
      </div>
      <div class="wordmark">
        <span class="word-elec">ELEC</span>
        <span class="word-ai">AI</span>
      </div>
      <div class="sub-pill">OFFICIAL BOT</div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const emblemUri = toDataUri(EMBLEM_PATH);
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });

    // 1. Dark Pro Avatar
    await page.setContent(buildDarkAvatarHtml(emblemUri), { waitUntil: 'load' });
    await page.waitForTimeout(200);
    const darkOut = path.join(OUT_DIR, 'bot-avatar-elec-ai-dark.png');
    await page.screenshot({ path: darkOut, type: 'png' });
    console.log(`✓ ${darkOut} (${Math.round(fs.statSync(darkOut).size / 1024)} KB)`);

    // 2. Light Executive Avatar
    await page.setContent(buildLightAvatarHtml(emblemUri), { waitUntil: 'load' });
    await page.waitForTimeout(200);
    const lightOut = path.join(OUT_DIR, 'bot-avatar-elec-ai-light.png');
    await page.screenshot({ path: lightOut, type: 'png' });
    console.log(`✓ ${lightOut} (${Math.round(fs.statSync(lightOut).size / 1024)} KB)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
