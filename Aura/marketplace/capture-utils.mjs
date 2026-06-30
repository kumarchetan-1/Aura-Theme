/**
 * Shared Playwright helpers for Aura marketplace / documentation screenshots.
 */

export const CAPTURE_VIEWPORT_WIDTH = 1440;
export const CAPTURE_VIEWPORT_HEIGHT = 900;
export const CAPTURE_DEVICE_SCALE = 2;

export async function waitForPageReady(page) {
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
