import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sourcePath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(root, 'images/marketplace/thumbnail-source.png');
const logoPath = path.join(root, 'images/theme/aura-logo.png');

const W = 1536;
const H = 1024;

const ORANGE = '#F97316';
const DARK = '#1C1917';
const GRAY = '#78716C';
const LIST = '#3D3835';

const GLASS_PANEL = { left: 8, top: 92, width: 516, height: 688 };
const BANNER_ZONE = { left: 56, top: 772, width: 448, height: 98 };
const BELOW_PANEL = { left: 8, top: 872, width: 516, height: 120 };
const LEFT_BLEED = { left: 0, top: 300, width: 20, height: 580 };

const LOGO_ICON = { left: 68, top: 118, height: 74 };
const LOGO_TEXT = { left: 158, top: 162, fontSize: 44 };

const FEATURES = [
  '50 Advanced Custom Modules',
  '14 Page Templates',
  '2 Beautiful Blog Templates',
  '6 Landing Page Templates',
  '100% Responsive',
  '100% Drag &amp; Drop',
];

function glassPanelSvg() {
  const { left, top, width, height } = GLASS_PANEL;
  const r = 22;
  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="glassFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgba(255,255,255,0.58)"/>
      <stop offset="100%" stop-color="rgba(255,248,240,0.42)"/>
    </linearGradient>
  </defs>
  <rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${r}" ry="${r}" fill="url(#glassFill)"/>
  <rect x="${left + 1}" y="${top + 1}" width="${width - 2}" height="${height - 2}" rx="${r - 1}" ry="${r - 1}" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="1.5"/>
</svg>`);
}

function panelTextSvg() {
  const bullets = FEATURES.map((line, i) => {
    const y = 448 + i * 42;
    return `
    <circle cx="78" cy="${y}" r="4.5" fill="${ORANGE}"/>
    <text x="94" y="${y + 5}" font-family="Inter, Helvetica Neue, Arial, sans-serif" font-size="22" font-weight="500" fill="${LIST}">${line}</text>`;
  }).join('');

  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <text x="68" y="278" font-family="Inter, Helvetica Neue, Arial, sans-serif" font-size="25" font-weight="500" fill="${GRAY}">Launch in Days, not Months</text>
  <text x="68" y="338" font-family="Sora, Helvetica Neue, Arial, sans-serif" font-size="56" font-weight="800" fill="${ORANGE}">20+</text>
  <text x="68" y="392" font-family="Sora, Helvetica Neue, Arial, sans-serif" font-size="36" font-weight="800" fill="${DARK}">Ready-to-Use Templates</text>
  ${bullets}
  <text x="${LOGO_TEXT.left}" y="${LOGO_TEXT.top}" font-family="Sora, Helvetica Neue, Arial, sans-serif" font-size="${LOGO_TEXT.fontSize}" font-weight="800" fill="${DARK}">AURA</text>
</svg>`);
}

function supportPillSvg() {
  const text = '4 Hrs OF FREE SUPPORT INCLUDED';
  const fontSize = 20;
  const padX = 24;
  const height = 46;
  const top = 22;
  const radius = 23;
  const width = text.length * (fontSize * 0.56) + padX * 2;
  const left = Math.round((W - width) / 2);

  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="${ORANGE}"/>
  <rect x="${left}" y="${top}" width="${width}" height="${height}" rx="${radius}" ry="${radius}" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>
  <text x="${W / 2}" y="${top + height * 0.67}" text-anchor="middle" font-family="Inter, Helvetica Neue, Arial, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="0.5" fill="#FFFFFF">${text}</text>
</svg>`);
}

function pasteBuffer(target, targetWidth, targetHeight, channels, buffer, rect) {
  const src = buffer.data;
  const sw = buffer.info.width;
  const sh = buffer.info.height;
  const sc = buffer.info.channels;

  for (let y = 0; y < sh; y++) {
    const dy = rect.top + y;
    if (dy < 0 || dy >= targetHeight) continue;
    for (let x = 0; x < sw; x++) {
      const dx = rect.left + x;
      if (dx < 0 || dx >= targetWidth) continue;
      const si = (y * sw + x) * sc;
      const di = (dy * targetWidth + dx) * channels;
      target[di] = src[si];
      target[di + 1] = src[si + 1];
      target[di + 2] = src[si + 2];
      if (channels === 4) target[di + 3] = 255;
    }
  }
}

const panelFill = await sharp(sourcePath)
  .extract({ left: 0, top: 300, width: 36, height: GLASS_PANEL.height })
  .resize(GLASS_PANEL.width, GLASS_PANEL.height, { fit: 'fill' })
  .blur(16)
  .modulate({ brightness: 1.05, saturation: 1.08 })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const base = await sharp(sourcePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { data, info } = base;
pasteBuffer(data, info.width, info.height, info.channels, panelFill, GLASS_PANEL);

const cleared = await sharp(data, {
  raw: { width: info.width, height: info.height, channels: info.channels },
})
  .png()
  .toBuffer();

const bannerLayer = await sharp(sourcePath).extract(BANNER_ZONE).png().toBuffer();

const logoIcon = await sharp(logoPath)
  .extract({ left: 0, top: 0, width: 290, height: 295 })
  .resize({ height: LOGO_ICON.height, kernel: sharp.kernel.lanczos3 })
  .png()
  .toBuffer();

const composed = await sharp(cleared)
  .composite([
    { input: glassPanelSvg(), left: 0, top: 0 },
    { input: panelTextSvg(), left: 0, top: 0 },
    { input: logoIcon, left: LOGO_ICON.left, top: LOGO_ICON.top },
    { input: supportPillSvg(), left: 0, top: 0 },
  ])
  .png()
  .toBuffer();

const belowFill = await sharp(sourcePath)
  .extract({ left: 0, top: 880, width: 36, height: 100 })
  .resize(BELOW_PANEL.width, BELOW_PANEL.height, { fit: 'fill' })
  .blur(5)
  .png()
  .toBuffer();

const leftFill = await sharp(sourcePath)
  .extract({ left: 0, top: 340, width: 20, height: 580 })
  .resize(LEFT_BLEED.width, LEFT_BLEED.height, { fit: 'fill' })
  .blur(4)
  .png()
  .toBuffer();

await sharp(composed)
  .composite([
    { input: leftFill, left: LEFT_BLEED.left, top: LEFT_BLEED.top },
    { input: belowFill, left: BELOW_PANEL.left, top: BELOW_PANEL.top },
    { input: bannerLayer, left: BANNER_ZONE.left, top: BANNER_ZONE.top },
  ])
  .png({ compressionLevel: 6, adaptiveFiltering: true })
  .toFile(sourcePath);

console.log(`Updated ${sourcePath}`);
