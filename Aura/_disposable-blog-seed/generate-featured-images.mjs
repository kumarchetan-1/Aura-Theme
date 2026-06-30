import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GLYPHS,
  GLYPH_W,
  GLYPH_H,
  CHAR_GAP,
  WORD_GAP,
  measureDotText,
} from './dot-matrix-glyphs.mjs';

const seedDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(seedDir);
const previewsDir = path.join(root, 'images/aura-previews/templates');
const logoPath = path.join(root, 'images/theme/aura-logo.png');
const outputDir = path.join(seedDir, 'featured-images');

const DEMO_BASE = 'https://kumarchetan-23677927.hs-sites.com';
const OUTPUT_WIDTH = 1536;
const OUTPUT_HEIGHT = 1024;

const ORANGE = '#F97316';
const CREAM = '#FFFBF5';
const SAND = '#EDE6D8';
const TEAL = '#14B8A6';

const DESKTOP_SCREEN_WIDTH = 820;
const DESKTOP_SCREEN_HEIGHT = 680;
const PHONE_SCREEN_WIDTH = 248;
const PHONE_SCREEN_HEIGHT = 660;
const DEVICES_TOP = 210;
const DESKTOP_VIEWPORT = { width: 1440, height: 900 };
const DESKTOP_DEVICE_SCALE = 2;
const MOBILE_VIEWPORT = { width: 390, height: 844 };
const MOBILE_DEVICE_SCALE = 2;

const TITLE_ORANGE = '#FF5722';
const TITLE_CANVAS_W = 1900;
const TITLE_CANVAS_H = 156;
const TITLE_PAD_COLS = 8;
const TITLE_PAD_ROWS = 6;
const TITLE_MAX_PITCH = 6;

const FEATURED_IMAGES = [
  { output: '01-home-template-featured.png', preview: 'home.png', demoSlug: 'aura-home', title: 'HOME PAGE SETUP GUIDE' },
  { output: '02-about-template-featured.png', preview: 'about.png', demoSlug: 'aura-about', title: 'ABOUT PAGE SETUP GUIDE' },
  { output: '03-pricing-template-featured.png', preview: 'pricing.png', demoSlug: 'aura-pricing', title: 'PRICING PAGE SETUP GUIDE' },
  { output: '04-contact-template-featured.png', preview: 'contact.png', demoSlug: 'aura-contact', title: 'CONTACT PAGE SETUP GUIDE' },
  { output: '05-landing-template-featured.png', preview: 'landing.png', demoSlug: 'aura-landing', title: 'LANDING PAGE SETUP GUIDE' },
  { output: '06-demo-request-landing-featured.png', preview: 'landing-demo-request.png', demoSlug: 'aura-landing', title: 'DEMO REQUEST PAGE SETUP GUIDE' },
  { output: '07-webinar-landing-featured.png', preview: 'landing-webinar.png', demoSlug: 'aura-landing', title: 'WEBINAR PAGE SETUP GUIDE' },
  { output: '08-features-template-featured.png', preview: 'features.png', demoSlug: 'aura-features', title: 'FEATURES PAGE SETUP GUIDE' },
  { output: '09-services-template-featured.png', preview: 'services.png', demoSlug: 'aura-services', title: 'SERVICES PAGE SETUP GUIDE' },
];

function computeTitleLayout(title) {
  const text = title.toUpperCase();
  const textCols = measureDotText(text);
  const totalCols = textCols + TITLE_PAD_COLS * 2;
  const totalRows = GLYPH_H + TITLE_PAD_ROWS * 2;
  const pitch = Math.min(
    Math.floor((TITLE_CANVAS_W - 24) / totalCols),
    Math.floor((TITLE_CANVAS_H - 16) / totalRows),
    TITLE_MAX_PITCH,
  );

  return { text, pitch, dotRadius: pitch * 0.4, totalCols, totalRows, textCols };
}

async function toDataUrl(bufferOrPipeline, pipeline) {
  const buffer = pipeline ? await pipeline.toBuffer() : bufferOrPipeline;
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

async function fitPreviewToFrame(screenshotBuffer, frameWidth, frameHeight) {
  const meta = await sharp(screenshotBuffer).metadata();
  const srcW = meta.width ?? frameWidth;
  const srcH = meta.height ?? frameHeight;
  const cropHeight = Math.min(srcH, Math.ceil((frameHeight * srcW) / frameWidth));

  return sharp(screenshotBuffer)
    .extract({ left: 0, top: 0, width: srcW, height: cropHeight })
    .resize(frameWidth, frameHeight, {
      kernel: sharp.kernel.lanczos3,
      fit: 'fill',
    })
    .sharpen({ sigma: 0.35, m1: 0.3, m2: 0.2 });
}

async function captureDemoPreviews(browser, label, viewport, deviceScaleFactor, fullPage) {
  const slugs = [...new Set(FEATURED_IMAGES.map((item) => item.demoSlug))];
  const cache = new Map();

  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
  });

  console.log(`Capturing live ${label} previews (full page)…`);
  for (const slug of slugs) {
    const url = `${DEMO_BASE}/${slug}`;
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1200);
      const screenshot = await page.screenshot({ type: 'png', fullPage });
      cache.set(slug, screenshot);
      console.log(`  ✓ ${label} ${slug}`);
    } catch (error) {
      console.warn(`  ⚠ ${label} ${slug}: ${error.message}`);
    }
  }

  await page.close();
  return cache;
}

async function prepareAssets(previewPath, desktopScreenshot, mobileScreenshot) {
  const desktopPipeline = await (desktopScreenshot
    ? fitPreviewToFrame(desktopScreenshot, DESKTOP_SCREEN_WIDTH, DESKTOP_SCREEN_HEIGHT)
    : fitPreviewToFrame(await readFile(previewPath), DESKTOP_SCREEN_WIDTH, DESKTOP_SCREEN_HEIGHT));

  const desktopDataUrl = await toDataUrl(null, desktopPipeline);

  let mobileDataUrl;
  if (mobileScreenshot) {
    mobileDataUrl = await toDataUrl(
      null,
      await fitPreviewToFrame(mobileScreenshot, PHONE_SCREEN_WIDTH, PHONE_SCREEN_HEIGHT),
    );
  } else {
    mobileDataUrl = desktopDataUrl;
  }

  const logoDataUrl = await toDataUrl(
    null,
    sharp(await readFile(logoPath)).resize({ height: 52, kernel: sharp.kernel.lanczos3 }),
  );

  return { desktopDataUrl, mobileDataUrl, logoDataUrl };
}

function sceneHtml({ title, desktopDataUrl, mobileDataUrl, logoDataUrl }) {
  const layout = computeTitleLayout(title);
  const glyphsJson = JSON.stringify(GLYPHS);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      width: ${OUTPUT_WIDTH}px;
      height: ${OUTPUT_HEIGHT}px;
      overflow: hidden;
      font-family: Inter, system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .scene {
      position: relative;
      width: ${OUTPUT_WIDTH}px;
      height: ${OUTPUT_HEIGHT}px;
      background:
        radial-gradient(ellipse 900px 700px at 12% 88%, rgba(20, 184, 166, 0.14) 0%, transparent 70%),
        radial-gradient(ellipse 800px 600px at 92% 18%, rgba(249, 115, 22, 0.16) 0%, transparent 68%),
        linear-gradient(145deg, ${CREAM} 0%, ${SAND} 52%, #F5EFE6 100%);
    }

    .scene::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(41, 37, 36, 0.045) 1px, transparent 1px);
      background-size: 28px 28px;
      opacity: 0.55;
      pointer-events: none;
    }

    .title-wrap {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding-top: 22px;
      gap: 12px;
    }

    .title-canvas {
      display: block;
    }

    .title-sub {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: rgba(41, 37, 36, 0.45);
    }

    .devices-row {
      position: absolute;
      left: 50%;
      top: ${DEVICES_TOP}px;
      transform: translateX(-50%);
      display: flex;
      align-items: stretch;
      gap: 26px;
      z-index: 5;
    }

    .desktop {
      width: ${DESKTOP_SCREEN_WIDTH}px;
      flex-shrink: 0;
      border-radius: 16px;
      background: #fff;
      box-shadow:
        0 2px 4px rgba(41, 37, 36, 0.04),
        0 16px 40px rgba(41, 37, 36, 0.11),
        0 40px 80px rgba(41, 37, 36, 0.07);
      overflow: hidden;
      border: 1px solid rgba(231, 229, 228, 0.9);
    }

    .browser-bar {
      height: 42px;
      background: linear-gradient(180deg, #FAFAF9 0%, #F5F5F4 100%);
      border-bottom: 1px solid #E7E5E4;
      display: flex;
      align-items: center;
      padding: 0 14px;
      gap: 12px;
    }

    .traffic { display: flex; gap: 7px; }
    .traffic span { width: 11px; height: 11px; border-radius: 50%; }
    .traffic span:nth-child(1) { background: #FF5F57; }
    .traffic span:nth-child(2) { background: #FEBC2E; }
    .traffic span:nth-child(3) { background: #28C840; }

    .url-bar {
      flex: 1;
      max-width: 340px;
      margin: 0 auto;
      height: 26px;
      border-radius: 7px;
      background: #fff;
      border: 1px solid #E7E5E4;
      display: flex;
      align-items: center;
      padding: 0 10px;
      font-size: 11px;
      color: #78716C;
      gap: 7px;
    }

    .url-bar svg { flex-shrink: 0; opacity: 0.55; }

    .browser-screen {
      height: ${DESKTOP_SCREEN_HEIGHT}px;
      overflow: hidden;
      background: ${CREAM};
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    .browser-screen img {
      width: 100%;
      height: 100%;
      display: block;
    }

    .phone {
      width: 268px;
      flex-shrink: 0;
      display: flex;
      filter: drop-shadow(0 14px 32px rgba(41, 37, 36, 0.14));
    }

    .phone-shell {
      flex: 1;
      display: flex;
      flex-direction: column;
      border-radius: 30px;
      padding: 10px;
      background: linear-gradient(180deg, #FFFFFF 0%, #FAFAF9 100%);
      border: 2px solid #E7E5E4;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.95),
        0 0 0 1px rgba(255, 255, 255, 0.65);
    }

    .phone-screen-wrap {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      border-radius: 22px;
      overflow: hidden;
      background: ${CREAM};
      border: 1px solid #D6D3D1;
    }

    .phone-notch {
      position: absolute;
      top: 8px;
      left: 50%;
      transform: translateX(-50%);
      width: 78px;
      height: 20px;
      background: #F5F5F4;
      border: 1px solid #E7E5E4;
      border-radius: 12px;
      z-index: 2;
    }

    .phone-screen {
      width: 100%;
      flex: 1;
      min-height: ${PHONE_SCREEN_HEIGHT}px;
      overflow: hidden;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      background: ${CREAM};
    }

    .phone-screen img {
      width: 100%;
      height: 100%;
      display: block;
    }

    .phone-home {
      position: absolute;
      bottom: 7px;
      left: 50%;
      transform: translateX(-50%);
      width: 84px;
      height: 4px;
      border-radius: 999px;
      background: rgba(168, 162, 158, 0.55);
      z-index: 2;
    }

    .logo-badge {
      position: absolute;
      left: 48px;
      bottom: 44px;
      z-index: 30;
      display: flex;
      align-items: center;
      padding: 14px 22px;
      background: rgba(255, 255, 255, 0.96);
      border: 1px solid rgba(231, 229, 228, 0.95);
      border-radius: 16px;
      box-shadow:
        0 1px 2px rgba(41, 37, 36, 0.06),
        0 12px 32px rgba(41, 37, 36, 0.14);
      backdrop-filter: blur(8px);
    }

    .logo-badge img {
      height: 52px;
      width: auto;
      display: block;
    }

    .accent-line {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, ${TEAL} 0%, ${ORANGE} 50%, #EF4444 100%);
      z-index: 25;
    }
  </style>
</head>
<body>
  <div class="scene">
    <div class="title-wrap">
      <canvas id="titleCanvas" class="title-canvas" width="${TITLE_CANVAS_W}" height="${TITLE_CANVAS_H}"></canvas>
      <div class="title-sub">Aura Theme · Page Template</div>
    </div>

    <div class="devices-row">
      <div class="desktop">
        <div class="browser-bar">
          <div class="traffic"><span></span><span></span><span></span></div>
          <div class="url-bar">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            aura-theme.hubspot.com
          </div>
        </div>
        <div class="browser-screen">
          <img src="${desktopDataUrl}" alt="Desktop preview" />
        </div>
      </div>

      <div class="phone">
        <div class="phone-shell">
          <div class="phone-screen-wrap">
            <div class="phone-notch"></div>
            <div class="phone-screen">
              <img src="${mobileDataUrl}" alt="Mobile preview" />
            </div>
            <div class="phone-home"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="logo-badge">
      <img src="${logoDataUrl}" alt="Aura" />
    </div>

    <div class="accent-line"></div>
  </div>

  <script>
    (function () {
      const GLYPHS = ${glyphsJson};
      const GLYPH_W = ${GLYPH_W};
      const GLYPH_H = ${GLYPH_H};
      const CHAR_GAP = ${CHAR_GAP};
      const WORD_GAP = ${WORD_GAP};
      const PAD_COLS = ${TITLE_PAD_COLS};
      const PAD_ROWS = ${TITLE_PAD_ROWS};
      const text = ${JSON.stringify(layout.text)};
      const pitch = ${layout.pitch};
      const dotRadius = ${layout.dotRadius};
      const totalCols = ${layout.totalCols};
      const totalRows = ${layout.totalRows};

      const canvas = document.getElementById('titleCanvas');
      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;

      const gridW = totalCols * pitch;
      const gridH = totalRows * pitch;
      const originX = (width - gridW) / 2;
      const originY = (height - gridH) / 2;

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '${TITLE_ORANGE}';
      ctx.beginPath();
      ctx.roundRect(originX, originY, gridW, gridH, Math.max(4, Math.round(pitch * 0.75)));
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      let col = 0;

      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ') {
          col += WORD_GAP;
          continue;
        }
        if (col > 0) col += CHAR_GAP;

        const glyph = GLYPHS[ch];
        if (glyph) {
          for (let row = 0; row < GLYPH_H; row++) {
            for (let c = 0; c < GLYPH_W; c++) {
              if (glyph[row][c] === '1') {
                const cx = originX + (PAD_COLS + col + c) * pitch + pitch / 2;
                const cy = originY + (PAD_ROWS + row) * pitch + pitch / 2;
                ctx.beginPath();
                ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
        col += GLYPH_W;
      }

      window.titleReady = true;
    })();
  </script>
</body>
</html>`;
}

async function buildFeaturedImage(page, item, desktopCache, mobileCache) {
  const previewPath = path.join(previewsDir, item.preview);
  const outputPath = path.join(outputDir, item.output);
  const desktopScreenshot = desktopCache.get(item.demoSlug);
  const mobileScreenshot = mobileCache.get(item.demoSlug);
  const assets = await prepareAssets(previewPath, desktopScreenshot, mobileScreenshot);

  await page.setContent(sceneHtml({ title: item.title, ...assets }), {
    waitUntil: 'networkidle',
    timeout: 30000,
  });
  await page.waitForFunction(() => window.titleReady === true, { timeout: 10000 });
  await page.waitForTimeout(80);

  await page.screenshot({
    path: outputPath,
    type: 'png',
    clip: { x: 0, y: 0, width: OUTPUT_WIDTH, height: OUTPUT_HEIGHT },
  });

  const meta = await sharp(outputPath).metadata();
  console.log(`  ✓ ${item.output} (${meta.width}×${meta.height}) — ${item.title}`);
}

async function main() {
  await mkdir(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const desktopCache = await captureDemoPreviews(
    browser,
    'desktop',
    DESKTOP_VIEWPORT,
    DESKTOP_DEVICE_SCALE,
    true,
  );
  const mobileCache = await captureDemoPreviews(
    browser,
    'mobile',
    MOBILE_VIEWPORT,
    MOBILE_DEVICE_SCALE,
    true,
  );

  const page = await browser.newPage({
    viewport: { width: OUTPUT_WIDTH, height: OUTPUT_HEIGHT },
    deviceScaleFactor: 1,
  });

  console.log('\nCompositing featured images…');
  for (const item of FEATURED_IMAGES) {
    await buildFeaturedImage(page, item, desktopCache, mobileCache);
  }

  await browser.close();
  console.log(`\nDone — ${FEATURED_IMAGES.length} images → ${outputDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
