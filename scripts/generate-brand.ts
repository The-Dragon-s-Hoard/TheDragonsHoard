/**
 * Builds every brand asset from the source logo in /brand, using Playwright's Chromium:
 *
 *   public/brand/dragon-{96,192,256,480,720,1040}.webp   responsive logo (header + hero)
 *   public/apple-touch-icon.png                      180×180 home-screen icon
 *   public/og-image.png                              1200×630 social preview
 *
 *   npm run brand
 *
 * Re-run after replacing brand/logo.png or changing your name, title, location or domain.
 * The source PNGs live outside /public so they are never deployed.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { profile } from '../src/content/profile.ts';
import { escapeHtml as esc } from '../src/lib/html.ts';

export const LOGO_WIDTHS = [96, 192, 256, 480, 720, 1040] as const;

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const dataUrl = (path: string, mime: string) =>
  `data:${mime};base64,${readFileSync(root(path)).toString('base64')}`;

const logo = dataUrl('brand/logo.png', 'image/png');
// Fonts are inlined: Chromium will not load file:// fonts into an about:blank page.
const fonts = `
  @font-face { font-family: 'Display'; font-weight: 300 700; src: url('${dataUrl(
    'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
    'font/woff2',
  )}') format('woff2'); }
  @font-face { font-family: 'Body'; font-weight: 100 900; src: url('${dataUrl(
    'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
    'font/woff2',
  )}') format('woff2'); }
`;

const { person, availability } = profile;
const domain = new URL(profile.site.url).host;

const ogHtml = `<!doctype html><html><head><style>
  ${fonts}
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; background: #0a0e0c; color: #e6ebe6;
    font-family: 'Body'; position: relative;
    background-image:
      radial-gradient(560px 460px at 940px 320px, rgb(111 224 122 / 0.20), transparent 70%),
      linear-gradient(#141b16 1px, transparent 1px), linear-gradient(90deg, #141b16 1px, transparent 1px);
    background-size: auto, 40px 40px, 40px 40px; }
  .copy { position: absolute; left: 80px; top: 72px; bottom: 72px; width: 620px;
    display: flex; flex-direction: column; justify-content: space-between; }
  h1 span { display: block; white-space: nowrap; }
  .status { align-self: flex-start; display: flex; align-items: center; gap: 12px; font-size: 22px;
    font-weight: 600; padding: 10px 20px; border: 1.5px solid #27302a; border-radius: 999px; }
  .dot { width: 12px; height: 12px; border-radius: 50%; background: #5fd39a; }
  h1 { font: 700 66px/1.04 'Display'; letter-spacing: -2px; }
  h2 { font: 700 66px/1.04 'Display'; letter-spacing: -2px; color: #6fe07a; margin-top: 4px; }
  .foot { font-size: 23px; color: #9daba1; display: flex; flex-direction: column; gap: 6px; white-space: nowrap; }
  img { position: absolute; right: 56px; top: 50%; width: 430px; transform: translateY(-50%);
    filter: drop-shadow(0 0 36px rgb(111 224 122 / 0.28)); }
</style></head><body>
  <img src="${logo}" alt="">
  <div class="copy">
    ${availability.open ? `<div class="status"><span class="dot"></span>${esc(availability.openLabel)}</div>` : '<div></div>'}
    <div><h1>${person.name
      .split(/(?<=\.)\s+/)
      .map((part) => `<span>${esc(part)}</span>`)
      .join('')}</h1><h2>${esc(person.title)}</h2></div>
    <div class="foot"><span>Full-stack · ${esc(person.location)}</span><span>${esc(domain)}</span></div>
  </div>
</body></html>`;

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

  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(ogHtml, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: root('public/og-image.png') });
  console.log('public/og-image.png  1200×630');

  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(iconHtml, { waitUntil: 'load' });
  await page.screenshot({ path: root('public/apple-touch-icon.png') });
  console.log('public/apple-touch-icon.png  180×180');
} finally {
  await browser.close();
}
