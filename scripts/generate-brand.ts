/**
 * Builds every brand asset from the source logo in /brand, using Playwright's Chromium:
 *
 *   public/brand/dragon-{96,192,256,480,720,1040}.webp   responsive logo (header + hero)
 *   public/apple-touch-icon.png                      180×180 home-screen icon
 *
 *   npm run brand
 *
 * Re-run after replacing brand/logo.png. The link preview has its own script (og-image.ts).
 * The source PNGs live outside /public so they are never deployed.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LOGO_WIDTHS = [96, 192, 256, 480, 720, 1040] as const;

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const dataUrl = (path: string, mime: string) =>
  `data:${mime};base64,${readFileSync(root(path)).toString('base64')}`;

const logo = dataUrl('brand/logo.png', 'image/png');
const iconHtml = `<!doctype html><html><head><style>
  * { margin: 0; } body { width: 180px; height: 180px; display: grid; place-items: center;
    background: radial-gradient(circle at 50% 45%, #18201b, #0a0e0c 75%); }
  img { width: 160px; }
</style></head><body><img src="${logo}" alt=""></body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  mkdirSync(root('public/brand'), { recursive: true });

  // Responsive WebP logos, resampled by the browser's canvas.
  await page.setContent('<!doctype html><body></body>');
  const encoded = await page.evaluate(
    async ({ src, widths }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return widths.map((w) => {
        const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        return { w, h, data: canvas.toDataURL('image/webp', 0.86).split(',')[1] ?? '' };
      });
    },
    { src: logo, widths: [...LOGO_WIDTHS] },
  );
  for (const { w, h, data } of encoded) {
    writeFileSync(root(`public/brand/dragon-${w}.webp`), Buffer.from(data, 'base64'));
    console.log(`public/brand/dragon-${w}.webp  ${w}×${h}`);
  }

  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(iconHtml, { waitUntil: 'load' });
  await page.screenshot({ path: root('public/apple-touch-icon.png') });
  console.log('public/apple-touch-icon.png  180×180');
} finally {
  await browser.close();
}
