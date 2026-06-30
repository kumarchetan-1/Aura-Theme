import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sourcePath = process.argv[2] ?? path.join(root, 'images/marketplace/thumbnail-source.png');
const logoPath = path.join(root, 'images/theme/aura-logo.png');
const outputHdPath = path.join(root, 'images/marketplace/thumbnail-hd.png');
const outputPath = path.join(root, 'images/marketplace/thumbnail.png');

const BG = { r: 249, g: 249, b: 248 };
const CLEAR = { left: 68, top: 78, width: 560, height: 240 };
const LOGO_HEIGHT = 118;
const LOGO_LEFT = 82;
const LOGO_TOP = 92;
const CAPTION = 'Premium HubSpot CMS Theme';
const CAPTION_COLOR = '#74675F';
const CAPTION_FONT_SIZE = 36;
const CAPTION_GAP = 12;
const HD_WIDTH = 3840;
const HD_HEIGHT = 2880;

function captionSvg(scale) {
  const fontSize = Math.round(CAPTION_FONT_SIZE * scale);
  const width = Math.round(560 * scale);
  const height = Math.round(52 * scale);

  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <text x="0" y="${Math.round(fontSize * 1.15)}" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="${fontSize}" font-weight="500" fill="${CAPTION_COLOR}">${CAPTION}</text>
</svg>`);
}

async function buildThumbnail(sourceWidth, sourceHeight) {
  const scale = sourceWidth / 1920;
  const clear = {
    left: Math.round(CLEAR.left * scale),
    top: Math.round(CLEAR.top * scale),
    width: Math.round(CLEAR.width * scale),
    height: Math.round(CLEAR.height * scale),
  };
  const logoHeight = Math.round(LOGO_HEIGHT * scale);
  const logoLeft = Math.round(LOGO_LEFT * scale);
  const logoTop = Math.round(LOGO_TOP * scale);
  const captionTop = Math.round((LOGO_TOP + LOGO_HEIGHT + CAPTION_GAP) * scale);
  const captionLeft = logoLeft;

  const base = await sharp(sourcePath)
    .resize(sourceWidth, sourceHeight, { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = base;
  const { width, height, channels } = info;

  for (let y = clear.top; y < clear.top + clear.height; y++) {
    for (let x = clear.left; x < clear.left + clear.width; x++) {
      const i = (y * width + x) * channels;
      data[i] = BG.r;
      data[i + 1] = BG.g;
      data[i + 2] = BG.b;
      if (channels === 4) data[i + 3] = 255;
    }
  }

  const patched = await sharp(data, {
    raw: { width, height, channels },
  })
    .png()
    .toBuffer();

  const logo = await sharp(logoPath)
    .resize({
      height: logoHeight,
      kernel: sharp.kernel.lanczos3,
    })
    .png()
    .toBuffer();

  return sharp(patched)
    .composite([
      { input: logo, left: logoLeft, top: logoTop },
      { input: captionSvg(scale), left: captionLeft, top: captionTop },
    ])
    .png({ compressionLevel: 6, adaptiveFiltering: true })
    .toBuffer();
}

const hdBuffer = await buildThumbnail(HD_WIDTH, HD_HEIGHT);
const standardBuffer = await sharp(hdBuffer)
  .resize(1920, 1440, { kernel: sharp.kernel.lanczos3 })
  .png({ compressionLevel: 6, adaptiveFiltering: true })
  .toBuffer();

await sharp(hdBuffer).toFile(outputHdPath);
await sharp(standardBuffer).toFile(outputPath);

console.log(`Source: ${sourcePath}`);
console.log(`Updated ${outputHdPath} (${HD_WIDTH}x${HD_HEIGHT})`);
console.log(`Updated ${outputPath} (1920x1440)`);
