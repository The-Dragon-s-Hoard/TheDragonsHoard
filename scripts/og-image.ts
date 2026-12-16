/**
 * Builds the home page's link preview, public/og-image.png (1200×630), using Playwright's
 * Chromium: name, title and availability over the site's circuit board, with the current
 * project's screenshot and its measured figures.
 *
 *   npm run og
 *
 * Re-run after changing your name, title, location, domain, availability or the current
 * project. Case-study pages use their project's own screenshot instead (render/seo.ts).
 */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { floorTo, veldrune } from '../src/content/figures.ts';
import { profile } from '../src/content/profile.ts';
import { escapeHtml as esc } from '../src/lib/html.ts';

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const dataUrl = (path: string, mime: string) =>
  `data:${mime};base64,${readFileSync(root(path)).toString('base64')}`;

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

// The site's own circuit pattern, so the preview matches the page.
const circuit = /--circuit:\s*(url\("[^"]+"\))/.exec(
  readFileSync(root('src/styles/elevation.css'), 'utf8'),
)?.[1];
if (!circuit) throw new Error('og-image: --circuit not found in src/styles/elevation.css');

const { person, availability } = profile;
const domain = new URL(profile.site.url).host;
const project = profile.work.projects.find((p) => p.id === 'veldrune');
const shot = project?.image;
if (!project || !shot) throw new Error('og-image: the Veldrune project needs an image');
const logo = dataUrl('public/brand/dragon-256.webp', 'image/webp');
const screenshot = dataUrl(`public${shot.srcset[1280] ?? shot.src}`, 'image/webp');
const figures = `${floorTo(veldrune.commits, 50)}+ commits · ${floorTo(veldrune.tests, 50)}+ tests`;

const html = `<!doctype html><html><head><style>
  ${fonts}
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; position: relative;
    background: #0a0e0c; color: #e6ebe6; font-family: 'Body'; }
  .board { position: absolute; inset: 0; background: rgb(111 224 122 / 0.16);
    mask: ${circuit} 0 0 / 160px 160px repeat,
      linear-gradient(90deg, rgb(0 0 0 / 0.35), #000 70%);
    mask-composite: intersect; }
  .glow { position: absolute; inset: 0;
    background: radial-gradient(620px 420px at 900px 300px, rgb(111 224 122 / 0.18), transparent 70%); }

  .copy { position: absolute; left: 72px; top: 64px; bottom: 60px; width: 600px;
    display: flex; flex-direction: column; justify-content: space-between; }
  .top { display: flex; align-items: center; gap: 18px; }
  .medal { width: 64px; height: 64px; border-radius: 50%; border: 1.5px solid #2c3a30;
    background: #0f1511; display: grid; place-items: center; box-shadow: 0 0 24px rgb(111 224 122 / 0.25); }
  .medal img { width: 54px; }
  .status { display: flex; align-items: center; gap: 12px; font-size: 21px; font-weight: 600;
    padding: 9px 18px; border: 1.5px solid #27302a; border-radius: 999px; background: #0f1511; }
  .dot { width: 11px; height: 11px; border-radius: 50%; background: #6fe07a;
    box-shadow: 0 0 10px #6fe07a; }

  .eyebrow { display: flex; align-items: center; gap: 12px; font: 600 17px 'Body';
    letter-spacing: 3px; text-transform: uppercase; color: #9daba1; margin-bottom: 18px; }
  .eyebrow i { width: 40px; height: 7px; background:
    radial-gradient(circle at 36.5px 50%, #6fe07a 2.5px, transparent 3px),
    linear-gradient(90deg, transparent, #6fe07a 40%) 0 50% / 36px 1px no-repeat; }
  h1 { font: 700 62px/1.04 'Display'; letter-spacing: -2px; }
  h1 span { display: block; white-space: nowrap; }
  h2 { font: 700 62px/1.04 'Display'; letter-spacing: -2px; color: #6fe07a; margin-top: 4px;
    text-shadow: 0 0 40px rgb(111 224 122 / 0.3); }

  .foot { display: flex; flex-direction: column; gap: 6px; font-size: 22px; color: #9daba1; }
  .foot b { color: #e6ebe6; font-weight: 600; }

  /* The current project: its screenshot on a lit trace, bleeding off the right edge. */
  .project { position: absolute; left: 700px; top: 118px; width: 640px; }
  .frame { border: 1.5px solid rgb(111 224 122 / 0.45); border-radius: 18px; overflow: hidden;
    box-shadow: 0 30px 60px rgb(0 0 0 / 0.55), 0 0 40px rgb(111 224 122 / 0.18); }
  .frame img { display: block; width: 100%; }
  .tag { position: absolute; left: 24px; bottom: -22px; display: flex; align-items: center; gap: 10px;
    padding: 10px 18px; border: 1.5px solid #2c3a30; border-radius: 999px; background: #0f1511;
    font-size: 19px; font-weight: 600; white-space: nowrap; }
  .live { padding: 3px 10px; border-radius: 999px; background: #6fe07a; color: #08210f;
    font-size: 15px; font-weight: 700; }
  .trace { position: absolute; left: 640px; top: 300px; width: 60px; height: 1.5px;
    background: linear-gradient(90deg, transparent, #6fe07a); }
  .trace::after { content: ''; position: absolute; right: -5px; top: -4px; width: 9px; height: 9px;
    border-radius: 50%; background: #6fe07a; box-shadow: 0 0 10px #6fe07a; }
</style></head><body>
  <div class="board"></div><div class="glow"></div>
  <div class="trace"></div>
  <div class="project">
    <div class="frame"><img src="${screenshot}" alt=""></div>
    <div class="tag"><span class="live">LIVE</span>${esc(project.title)} · ${esc(figures)}</div>
  </div>
  <div class="copy">
    <div class="top">
      <span class="medal"><img src="${logo}" alt=""></span>
      ${availability.open ? `<span class="status"><span class="dot"></span>${esc(availability.openLabel)}</span>` : ''}
    </div>
    <div>
      <p class="eyebrow"><i></i>Full-stack · ${esc(person.location)}</p>
      <h1>${person.name
        .split(/(?<=\.)\s+/)
        .map((part) => `<span>${esc(part)}</span>`)
        .join('')}</h1>
      <h2>${esc(person.title)}</h2>
    </div>
    <div class="foot"><b>${esc(domain)}</b></div>
  </div>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: root('public/og-image.png') });
  console.log('public/og-image.png  1200×630');
} finally {
  await browser.close();
}
