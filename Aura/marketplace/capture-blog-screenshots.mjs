import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalizeDocPng, DOC_IMAGE_WIDTH } from './doc-image-utils.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const previewsDir = path.join(root, 'marketplace/_previews');
const blogImagesDir = path.join(root, 'images/blog');
const templatesDir = path.join(root, 'images/aura-previews/templates');
const docsHdDir = path.join(root, 'images/docs-hd');
const marketplaceDir = path.join(root, 'images/marketplace');

const VIEWPORT_WIDTH = 1440;
const VIEWPORT_HEIGHT = 900;
const DEVICE_SCALE = 2;
const OUTPUT_WIDTH = DOC_IMAGE_WIDTH;

const BLOG_IMAGES = [
  'post-featured.jpg',
  'post-design.jpg',
  'post-marketing.jpg',
  'post-development.jpg',
];

function imageUrl(filename) {
  return pathToFileURL(path.join(blogImagesDir, filename)).href;
}

function sharedHead() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${pathToFileURL(path.join(root, 'css/aura-tokens.css')).href}" />
  <link rel="stylesheet" href="${pathToFileURL(path.join(root, 'css/aura-base.css')).href}" />
  <link rel="stylesheet" href="${pathToFileURL(path.join(root, 'css/aura-theme-overrides.css')).href}" />
  <link rel="stylesheet" href="${pathToFileURL(path.join(root, 'css/aura-blog.css')).href}" />
  <style>
    body { margin: 0; background: var(--aura-color-bg); }
  </style>
</head>`;
}

function blogListingHtml() {
  const posts = [
    {
      image: BLOG_IMAGES[0],
      tag: 'Featured',
      title: 'How to Build a High-Converting Landing Page',
      summary: 'Learn the essential elements of landing pages that turn visitors into customers — from hero copy to social proof.',
      date: 'Jun 12, 2026',
      mins: '8',
      featured: true,
    },
    {
      image: BLOG_IMAGES[1],
      tag: 'Design',
      title: 'Design Systems That Scale With Your Brand',
      summary: 'A practical guide to tokens, components, and documentation for growing teams.',
      date: 'Jun 8, 2026',
      mins: '6',
    },
    {
      image: BLOG_IMAGES[2],
      tag: 'Marketing',
      title: 'Content Marketing Strategies for B2B SaaS',
      summary: 'Build authority and pipeline with blogs, case studies, and gated resources.',
      date: 'Jun 3, 2026',
      mins: '5',
    },
    {
      image: BLOG_IMAGES[3],
      tag: 'Development',
      title: 'HubSpot CMS Development Best Practices',
      summary: 'Modules, themes, and performance tips for maintainable HubSpot sites.',
      date: 'May 28, 2026',
      mins: '7',
    },
    {
      image: BLOG_IMAGES[1],
      tag: 'Design',
      title: 'Typography Choices for Modern Web Apps',
      summary: 'Pairing heading and body fonts for clarity, hierarchy, and brand personality.',
      date: 'May 20, 2026',
      mins: '4',
    },
    {
      image: BLOG_IMAGES[2],
      tag: 'Marketing',
      title: 'Measuring ROI on Your Website Redesign',
      summary: 'KPIs and dashboards to prove the business impact of a new site launch.',
      date: 'May 14, 2026',
      mins: '6',
    },
    {
      image: BLOG_IMAGES[3],
      tag: 'Development',
      title: 'Accessible Components in HubSpot Themes',
      summary: 'Keyboard navigation, contrast, and ARIA patterns for inclusive experiences.',
      date: 'May 6, 2026',
      mins: '5',
    },
  ];

  const featured = posts[0];
  const cards = posts.slice(1);

  const cardHtml = cards.map((post) => `
    <article class="aura-blog-listing__card aura-card-preset aura-card-preset--hover">
      <a href="#" class="aura-blog-listing__card-link">
        <div class="aura-blog-listing__card-media">
          <img src="${imageUrl(post.image)}" alt="" loading="lazy" class="aura-blog-listing__media-img" />
        </div>
        <div class="aura-blog-listing__card-body">
          <span class="aura-badge aura-blog-tag aura-blog-tag--default">${post.tag}</span>
          <h3>${post.title}</h3>
          <p>${post.summary}</p>
          <div class="aura-blog-listing__meta aura-blog-listing__meta--card">
            <span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              ${post.date}
            </span>
            <span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              ${post.mins} min read
            </span>
          </div>
        </div>
      </a>
    </article>`).join('');

  return `${sharedHead()}
<body>
  <div id="capture-root">
    <section class="aura-blog-listing">
      <div class="aura-blog-listing__inner">
        <header class="aura-blog-listing__header">
          <span class="aura-badge aura-badge--gradient">📝 Blog</span>
          <h1>Insights &amp; <span class="aura-gradient-text">Resources</span></h1>
          <p>Tips, guides, and updates from the Aura team.</p>
        </header>
        <nav class="aura-blog-listing__filters" aria-label="Filter blog posts by tag">
          <a href="#" class="aura-blog-listing__filter is-active" aria-current="page">All</a>
          <a href="#" class="aura-blog-listing__filter">Design</a>
          <a href="#" class="aura-blog-listing__filter">Marketing</a>
          <a href="#" class="aura-blog-listing__filter">Development</a>
        </nav>
        <article class="aura-blog-listing__featured aura-card-preset aura-card-preset--hover">
          <a href="#" class="aura-blog-listing__featured-link">
            <div class="aura-blog-listing__featured-media">
              <img src="${imageUrl(featured.image)}" alt="" loading="lazy" class="aura-blog-listing__media-img" />
            </div>
            <div class="aura-blog-listing__featured-content">
              <span class="aura-badge aura-badge--gradient">Featured</span>
              <h2>${featured.title}</h2>
              <p>${featured.summary}</p>
              <div class="aura-blog-listing__meta">
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  ${featured.date}
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  ${featured.mins} min read
                </span>
              </div>
            </div>
          </a>
        </article>
        <div class="aura-blog-listing__grid">${cardHtml}</div>
      </div>
    </section>
  </div>
</body>
</html>`;
}

function blogPostHtml() {
  return `${sharedHead()}
<body>
  <div id="capture-root">
    <main id="main-content">
      <article class="aura-blog-post">
        <div class="aura-blog-post__inner">
          <header class="aura-blog-post__header">
            <a href="#" class="aura-blog-post__back">← Back to Blog</a>
            <span class="aura-badge aura-badge--gradient aura-blog-tag aura-blog-tag--marketing">Marketing</span>
            <h1 class="aura-blog-post__title">How to Build a High-Converting Landing Page</h1>
            <div class="aura-blog-post__meta">
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Jun 12, 2026
              </span>
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                8 min read
              </span>
            </div>
            <div class="aura-blog-post__actions">
              <button type="button" class="aura-blog-post__action" aria-label="Share"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg><span>Share</span></button>
              <button type="button" class="aura-blog-post__action" aria-label="Save"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>Save</button>
            </div>
          </header>
          <figure class="aura-blog-post__figure">
            <img src="${imageUrl('post-featured.jpg')}" alt="Landing page design on laptop" class="aura-blog-post__media-img" />
          </figure>
          <div class="aura-blog-post__body">
            <p>A great landing page focuses on one goal: turning visitors into leads or customers. Start with a clear headline that states the outcome, support it with concise subcopy, and place your primary CTA above the fold.</p>
            <h2>Hero section essentials</h2>
            <p>Use a single dominant CTA, social proof near the form, and imagery that reinforces the offer — not generic stock that distracts from the message.</p>
            <h2>Trust and conversion</h2>
            <p>Logos, testimonials, and specific metrics reduce friction. Pair them with scannable benefit bullets and a form that asks only for what you truly need at this stage.</p>
          </div>
        </div>
      </article>
    </main>
  </div>
</body>
</html>`;
}

async function normalizePng(inputPath, outputPath, options = {}) {
  const outMeta = await normalizeDocPng(inputPath, outputPath, options);
  console.log(`  ✓ ${path.basename(outputPath)} (${outMeta.width}×${outMeta.height})`);
}

async function capturePage(page, htmlPath, outputPath, selector, options = {}) {
  const { fullPage = false } = options;
  const url = pathToFileURL(htmlPath).href;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForFunction(() => {
    const imgs = document.querySelectorAll('img');
    const imagesReady = Array.from(imgs).every((img) => img.complete && img.naturalWidth > 0);
    const fontsReady = !document.fonts || document.fonts.status === 'loaded';
    return document.readyState === 'complete' && imagesReady && fontsReady;
  }, { timeout: 30000 });
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  });
  await page.waitForTimeout(800);

  const tmp = `${outputPath}.tmp.png`;
  if (fullPage) {
    await page.screenshot({ path: tmp, type: 'png', fullPage: true });
    await normalizePng(tmp, outputPath, { trim: false });
  } else {
    await page.locator(selector).screenshot({ path: tmp, type: 'png', animations: 'disabled' });
    await normalizePng(tmp, outputPath, { trim: false });
  }
  await import('node:fs/promises').then(({ unlink }) => unlink(tmp).catch(() => {}));
}

export async function captureBlogScreenshots(options = {}) {
  await mkdir(previewsDir, { recursive: true });
  await mkdir(templatesDir, { recursive: true });
  await mkdir(docsHdDir, { recursive: true });
  await mkdir(marketplaceDir, { recursive: true });

  const listingHtmlPath = path.join(previewsDir, 'blog-listing.html');
  const postHtmlPath = path.join(previewsDir, 'blog-post.html');
  await writeFile(listingHtmlPath, blogListingHtml(), 'utf8');
  await writeFile(postHtmlPath, blogPostHtml(), 'utf8');

  console.log('\nCapturing blog screenshots with featured images…');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE,
  });

  const listingOut = path.join(templatesDir, 'blog-listing.png');
  const postOut = path.join(templatesDir, 'blog-post.png');

  try {
    await capturePage(page, listingHtmlPath, listingOut, '.aura-blog-listing', options);
    await capturePage(page, postHtmlPath, postOut, '.aura-blog-post', options);
  } finally {
    await browser.close();
  }

  const copies = [
    [listingOut, path.join(docsHdDir, 'aura-blog-listing.png')],
    [postOut, path.join(docsHdDir, 'theme-detail-05-blog.png')],
    [listingOut, path.join(marketplaceDir, 'aura-blog-listing.png')],
  ];

  for (const [src, dest] of copies) {
    await normalizePng(src, dest, { trim: false });
  }

  console.log('Done — blog screenshots updated.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  captureBlogScreenshots().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
