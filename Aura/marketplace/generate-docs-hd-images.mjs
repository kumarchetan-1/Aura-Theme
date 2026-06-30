import { chromium } from 'playwright';
import { mkdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeDocPng, DOC_IMAGE_WIDTH } from './doc-image-utils.mjs';
import {
  waitForPageReady,
  CAPTURE_VIEWPORT_WIDTH,
  CAPTURE_VIEWPORT_HEIGHT,
  CAPTURE_DEVICE_SCALE,
} from './capture-utils.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, 'images/docs-hd');
const templatesDir = path.join(root, 'images/aura-previews/templates');

const DEMO_BASE = 'https://kumarchetan-23677927.hs-sites.com';

/** Full-page template screenshots (no height crop). */
const FULL_PAGE_CAPTURES = [
  { slug: 'aura-home', outputs: ['theme-detail-01-home.png', 'aura-home.png', 'feature-01-page-templates.png'] },
  { slug: 'aura-about', outputs: ['theme-detail-02-about.png'] },
  { slug: 'aura-contact', outputs: ['theme-detail-03-contact.png'] },
  { slug: 'aura-pricing', outputs: ['aura-pricing.png'] },
  { slug: 'aura-style-guide', outputs: ['theme-detail-06-style-guide.png', 'aura-style-guide.png'] },
  { slug: 'aura-documentation', outputs: ['documentation-template.png'] },
];

/** Full module / section element screenshots (includes section headings — no crop). */
const SECTION_CAPTURES = [
  {
    slug: 'aura-features',
    selector: '.aura-comp-lib',
    output: 'feature-02-dnd-modules.png',
    label: 'Component library (Features page)',
  },
  {
    slug: 'aura-style-guide',
    selector: '.aura-colors',
    output: 'feature-03-design-system.png',
    label: 'Style Guide — Color System',
  },
  {
    slug: 'aura-contact',
    selector: '.aura-contact',
    output: 'feature-04-blog-content.png',
    label: 'Contact — form section',
  },
  {
    slug: 'aura-style-guide',
    selector: '.aura-buttons-wrap',
    output: 'feature-05-global-settings.png',
    label: 'Style Guide — Buttons (theme button tokens)',
  },
  {
    slug: 'aura-landing',
    selector: '#main-content',
    output: 'feature-dnd-sections.png',
    label: 'Landing page — full main content',
  },
];

async function ensureOutDir() {
  await mkdir(outDir, { recursive: true });
  await mkdir(templatesDir, { recursive: true });
}

async function writeNormalized(tmpPath, outputPath) {
  const meta = await normalizeDocPng(tmpPath, outputPath, { width: DOC_IMAGE_WIDTH });
  console.log(`  ✓ ${path.basename(outputPath)} (${meta.width}×${meta.height})`);
}

async function captureFullPages(page) {
  console.log('\nCapturing full-page documentation screenshots (2× retina, no crop)…');

  for (const { slug, outputs } of FULL_PAGE_CAPTURES) {
    const url = `${DEMO_BASE}/${slug}`;
    const tmpPath = path.join(outDir, `_tmp-${slug}-full.png`);

    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
      await waitForPageReady(page);
      await page.screenshot({ path: tmpPath, type: 'png', fullPage: true });

      for (const output of outputs) {
        await writeNormalized(tmpPath, path.join(outDir, output));
        if (output === 'documentation-template.png') {
          await writeNormalized(tmpPath, path.join(templatesDir, 'documentation.png'));
        }
      }

      console.log(`  ✓ ${slug} → ${outputs.join(', ')}`);
    } catch (error) {
      console.warn(`  ⚠ ${slug} failed: ${error.message}`);
    } finally {
      try {
        await unlink(tmpPath);
      } catch {
        /* ignore */
      }
    }
  }
}

async function captureSections(page) {
  console.log('\nCapturing full section blocks (2× retina, no crop)…');

  for (const item of SECTION_CAPTURES) {
    const url = `${DEMO_BASE}/${item.slug}`;
    const tmpPath = path.join(outDir, `_tmp-${item.output}`);
    const outPath = path.join(outDir, item.output);

    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
      await waitForPageReady(page);

      const locator = page.locator(item.selector).first();
      await locator.waitFor({ state: 'visible', timeout: 20000 });
      await locator.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await locator.screenshot({ path: tmpPath, type: 'png', animations: 'disabled' });

      await writeNormalized(tmpPath, outPath);
      console.log(`  ✓ ${item.output} ← ${item.label}`);
    } catch (error) {
      console.warn(`  ⚠ ${item.output}: ${error.message}`);
    } finally {
      try {
        await unlink(tmpPath);
      } catch {
        /* ignore */
      }
    }
  }
}

async function main() {
  await ensureOutDir();

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: CAPTURE_VIEWPORT_WIDTH, height: CAPTURE_VIEWPORT_HEIGHT },
    deviceScaleFactor: CAPTURE_DEVICE_SCALE,
  });

  await captureFullPages(page);
  await captureSections(page);
  await browser.close();

  console.log(`\nDone — ${SECTION_CAPTURES.length + FULL_PAGE_CAPTURES.length} capture groups → images/docs-hd/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
