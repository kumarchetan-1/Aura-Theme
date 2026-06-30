import { chromium } from 'playwright';
import { captureBlogScreenshots } from './capture-blog-screenshots.mjs';
import sharp from 'sharp';
import { mkdir, unlink, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const templatesDir = path.join(root, 'images/aura-previews/templates');
const sectionsDir = path.join(root, 'images/aura-previews/sections');
const marketplaceDir = path.join(root, 'images/marketplace');

const DEMO_BASE = 'https://kumarchetan-23677927.hs-sites.com';
const VIEWPORT_WIDTH = 1440;
const VIEWPORT_HEIGHT = 900;
const DEVICE_SCALE = 2;
const OUTPUT_WIDTH = 2400;

/** Live demo pages — one URL per template preview file. */
const TEMPLATE_CAPTURES = [
  { slug: 'aura-home', file: 'home.png', marketplace: 'aura-home.png' },
  { slug: 'aura-about', file: 'about.png', marketplace: 'aura-about.png' },
  { slug: 'aura-pricing', file: 'pricing.png', marketplace: 'aura-pricing.png' },
  { slug: 'aura-contact', file: 'contact.png', marketplace: 'aura-contact.png' },
  { slug: 'aura-features', file: 'features.png', marketplace: 'aura-features.png' },
  { slug: 'aura-services', file: 'services.png', marketplace: 'aura-services.png' },
  { slug: 'aura-product', file: 'product.png', marketplace: 'aura-product.png' },
  { slug: 'aura-team', file: 'team.png', marketplace: 'aura-team.png' },
  { slug: 'aura-careers', file: 'careers.png', marketplace: 'aura-careers.png' },
  { slug: 'aura-faq', file: 'faq.png', marketplace: 'aura-faq.png' },
  { slug: 'aura-case-study', file: 'case-study.png', marketplace: 'aura-case-study.png' },
  { slug: 'aura-use-case', file: 'use-case.png', marketplace: 'aura-use-case.png' },
  { slug: 'aura-style-guide', file: 'style-guide.png', marketplace: 'aura-style-guide.png' },
  { slug: 'aura-documentation', file: 'documentation.png', marketplace: 'aura-documentation.png' },
  { slug: 'aura-landing', file: 'landing.png', marketplace: 'aura-landing.png' },
];

const SPECIAL_URL_CAPTURES = [
  { url: `${DEMO_BASE}/page-not-found-aura-preview`, file: 'system-404.png' },
];

const SECTION_CAPTURES = [
  { slug: 'aura-landing', file: 'hero-banner.png' },
  { slug: 'aura-features', file: 'features.png' },
  { slug: 'aura-pricing', file: 'pricing.png' },
  { slug: 'aura-contact', file: 'contact.png' },
  { slug: 'aura-team', file: 'team.png' },
  { slug: 'aura-careers', file: 'careers.png' },
  { slug: 'aura-case-study', file: 'case-study.png' },
  { slug: 'aura-case-study', file: 'case-study-intro.png' },
  { slug: 'aura-product', file: 'multi-column-content.png' },
  { slug: 'aura-style-guide', file: 'cards.png' },
];

const SECTION_ELEMENT_CAPTURES = [
  { slug: 'aura-home', selector: '.aura-testimonials', file: 'multi-row-content.png' },
  { slug: 'aura-home', selector: '.aura-cta', file: 'call-to-action.png' },
];

async function ensureDirs() {
  await mkdir(templatesDir, { recursive: true });
  await mkdir(sectionsDir, { recursive: true });
  await mkdir(marketplaceDir, { recursive: true });
}

async function normalizeFullPageImage(inputPath, outputPath) {
  await sharp(inputPath)
    .resize({
      width: OUTPUT_WIDTH,
      kernel: sharp.kernel.lanczos3,
      withoutEnlargement: false,
    })
    .sharpen({ sigma: 0.5, m1: 0.4, m2: 0.3 })
    .png({ compressionLevel: 8, effort: 10 })
    .toFile(outputPath);

  const meta = await sharp(outputPath).metadata();
  console.log(`  ✓ ${path.basename(outputPath)} (${meta.width}×${meta.height})`);
}

async function waitForPageReady(page) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });

  await page.evaluate(async () => {
    const lazyImages = Array.from(document.images).filter((img) => !img.complete);
    await Promise.race([
      Promise.all(
        lazyImages.map(
          (img) =>
            new Promise((resolve) => {
              if (img.complete) {
                resolve();
                return;
              }
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            }),
        ),
      ),
      new Promise((resolve) => setTimeout(resolve, 12000)),
    ]);
  });

  await page.evaluate(async () => {
    const height = document.documentElement.scrollHeight;
    const step = Math.max(window.innerHeight, 600);
    for (let y = 0; y < height; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    window.scrollTo(0, 0);
  });

  await page.waitForTimeout(1200);
}

async function captureFullPage(page, url, outputPath) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await waitForPageReady(page);
  const tmp = `${outputPath}.tmp.png`;
  await page.screenshot({ path: tmp, type: 'png', fullPage: true });
  await normalizeFullPageImage(tmp, outputPath);
  await unlink(tmp);
}

async function captureViewport(page, url, outputPath, scrollY = 0) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await waitForPageReady(page);
  if (scrollY > 0) {
    await page.evaluate((y) => window.scrollTo(0, y), scrollY);
    await page.waitForTimeout(600);
  }
  const tmp = `${outputPath}.tmp.png`;
  await page.screenshot({ path: tmp, type: 'png', fullPage: false });
  await normalizeFullPageImage(tmp, outputPath);
  await unlink(tmp);
}

async function captureElement(page, url, selector, outputPath) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await waitForPageReady(page);
  const locator = page.locator(selector).first();
  await locator.waitFor({ state: 'visible', timeout: 15000 });
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const tmp = `${outputPath}.tmp.png`;
  await locator.screenshot({ path: tmp, type: 'png' });
  await normalizeFullPageImage(tmp, outputPath);
  await unlink(tmp);
}

async function captureTemplates(page) {
  console.log('\nAura template previews (full page, 2× retina, wait for load)…');
  for (const { slug, file, marketplace } of TEMPLATE_CAPTURES) {
    const url = `${DEMO_BASE}/${slug}`;
    const outputPath = path.join(templatesDir, file);
    try {
      await captureFullPage(page, url, outputPath);
      if (marketplace) {
        await copyFile(outputPath, path.join(marketplaceDir, marketplace));
        console.log(`    → marketplace/${marketplace}`);
      }
    } catch (error) {
      console.warn(`  ⚠ ${slug}: ${error.message}`);
    }
  }

  for (const { url, file } of SPECIAL_URL_CAPTURES) {
    try {
      await captureFullPage(page, url, path.join(templatesDir, file));
    } catch (error) {
      console.warn(`  ⚠ ${file}: ${error.message}`);
    }
  }
}

async function captureSections(page) {
  console.log('\nAura section previews…');
  for (const { slug, file } of SECTION_CAPTURES) {
    try {
      await captureViewport(page, `${DEMO_BASE}/${slug}`, path.join(sectionsDir, file));
    } catch (error) {
      console.warn(`  ⚠ ${file}: ${error.message}`);
    }
  }

  for (const { slug, selector, file } of SECTION_ELEMENT_CAPTURES) {
    try {
      await captureElement(page, `${DEMO_BASE}/${slug}`, selector, path.join(sectionsDir, file));
    } catch (error) {
      console.warn(`  ⚠ ${file} (${selector}): ${error.message}`);
      try {
        await captureViewport(page, `${DEMO_BASE}/${slug}`, path.join(sectionsDir, file));
      } catch (fallbackError) {
        console.warn(`    fallback failed: ${fallbackError.message}`);
      }
    }
  }
}

async function copyAuraMarketplaceFallbacks() {
  console.log('\nAura blog template previews (local full-page render)…');
  try {
    await captureBlogScreenshots({ fullPage: true });
  } catch (error) {
    console.warn(`  ⚠ blog capture failed: ${error.message}`);
  }

  const blogListing = path.join(templatesDir, 'blog-listing.png');
  const blogPost = path.join(templatesDir, 'blog-post.png');
  try {
    await copyFile(blogListing, path.join(marketplaceDir, 'aura-blog-listing.png'));
    console.log('    → marketplace/aura-blog-listing.png');
  } catch { /* ignore */ }
  try {
    await copyFile(blogPost, path.join(marketplaceDir, 'aura-blog-post.png'));
    console.log('    → marketplace/aura-blog-post.png');
  } catch { /* ignore */ }

  console.log('\nAura marketplace fallbacks (system pages without live demo)…');
  const systemFallbacks = [
    ['landing.png', 'system-email-subscription.png'],
    ['landing.png', 'system-unsubscribe-confirmation.png'],
    ['contact.png', 'system-search.png'],
    ['landing.png', 'landing-demo-request.png'],
    ['landing.png', 'landing-webinar.png'],
    ['landing.png', 'landing-ebook.png'],
    ['landing.png', 'landing-product-launch.png'],
    ['landing.png', 'landing-app-waitlist.png'],
  ];

  for (const [source, dest] of systemFallbacks) {
    const srcPath = path.join(templatesDir, source);
    const destPath = path.join(templatesDir, dest);
    try {
      await copyFile(srcPath, destPath);
      console.log(`  ✓ ${dest} (from ${source})`);
    } catch (error) {
      console.warn(`  ⚠ ${dest}: ${error.message}`);
    }
  }
}

async function main() {
  await ensureDirs();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE,
  });

  await captureTemplates(page);
  await captureSections(page);
  await browser.close();
  await copyAuraMarketplaceFallbacks();
  console.log('\nDone — full-page previews in images/aura-previews/templates/');
  console.log('Marketplace copies in images/marketplace/');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
