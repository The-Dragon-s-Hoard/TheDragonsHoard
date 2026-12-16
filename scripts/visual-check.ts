/**
 * Visual QA against a running preview server (default http://localhost:4173 + the site base).
 *
 *   npm run build && npm run preview      # terminal 1
 *   npm run qa:visual                     # terminal 2
 *
 * At each target width it checks horizontal overflow, touch-target sizes,
 * layout shift (CLS) and LCP, and saves screenshots to test-results/screens/.
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { SITE_BASE } from '../plugins/site.ts';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL ?? `http://localhost:4173${SITE_BASE}`;
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const SHOT_WIDTHS = new Set([390, 1440]);
const outDir = fileURLToPath(new URL('../test-results/screens/', import.meta.url));
mkdirSync(outDir, { recursive: true });

interface Report {
  width: number;
  theme: string;
  overflowX: number;
  wideElements: string[];
  smallTargets: string[];
  cls: number;
  lcpMs: number;
  shifts: string[];
}

async function revealAll(page: Page) {
  // Scroll through the page so every IntersectionObserver reveal fires, then return to top.
  await page.evaluate(async () => {
    // behavior: 'instant' overrides the page's CSS smooth scrolling.
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(900);
}

async function audit(page: Page, width: number, theme: string): Promise<Report> {
  return page.evaluate(
    ({ width, theme }) => {
      const doc = document.documentElement;
      const wide = [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > doc.clientWidth + 1 || r.left < -1);
        })
        .filter((el) => !el.closest('dialog, .hp, .sr-only, .skip-link, .builds__sizer'))
        .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`)
        .slice(0, 8);

      const small = [
        ...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea'),
      ]
        .filter((el) => !el.closest('dialog, .hp') && !el.classList.contains('skip-link'))
        .filter((el) => el.offsetParent !== null)
        .filter((el) => !(el.closest('p') && el.tagName === 'A' && !el.className)) // inline text links
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width < 44 || r.height < 44;
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return `${el.tagName.toLowerCase()}.${el.className} ${Math.round(r.width)}×${Math.round(r.height)}`;
        });

      const w = window as unknown as { __cls: number; __lcp: number; __shifts: string[] };
      return {
        shifts: w.__shifts,
        width,
        theme,
        overflowX: doc.scrollWidth - doc.clientWidth,
        wideElements: wide,
        smallTargets: small,
        cls: Number(w.__cls.toFixed(4)),
        lcpMs: Math.round(w.__lcp),
      };
    },
    { width, theme },
  );
}

const browser = await chromium.launch();
const reports: Report[] = [];
try {
  for (const theme of ['dark', 'light'] as const) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: width < 768 ? 844 : 900 },
        colorScheme: theme,
        deviceScaleFactor: 1,
        hasTouch: width < 768,
      });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number; __lcp: number; __shifts: string[] };
        w.__cls = 0;
        w.__shifts = [];
        w.__lcp = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
            sources?: {
              node?: Node;
              previousRect: DOMRectReadOnly;
              currentRect: DOMRectReadOnly;
            }[];
          })[]) {
            if (e.hadRecentInput) continue;
            w.__cls += e.value;
            for (const src of e.sources ?? []) {
              const el = src.node instanceof Element ? src.node : src.node?.parentElement;
              const name = el ? `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}` : '?';
              w.__shifts.push(
                `${e.value.toFixed(3)} ${name} y ${Math.round(src.previousRect.y)}→${Math.round(src.currentRect.y)} h ${Math.round(src.previousRect.height)}→${Math.round(src.currentRect.height)}`,
              );
            }
          }
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) w.__lcp = e.startTime;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });
      await page.goto(BASE, { waitUntil: 'networkidle' });
      // The page loader clears itself, then the hero entrance (≈1.4s) plays.
      await page.waitForSelector('[data-loader]', { state: 'detached', timeout: 6000 });
      await page.waitForTimeout(1500);
      if (SHOT_WIDTHS.has(width)) {
        await page.screenshot({ path: `${outDir}hero-${width}-${theme}.png` });
      }
      await revealAll(page);
      reports.push(await audit(page, width, theme));
      if (SHOT_WIDTHS.has(width)) {
        // Hide fixed chrome so it does not overlay the section capture.
        const style =
          '.site-header, .scroll-progress, .skip-link { visibility: hidden !important; }';
        await page
          .locator('#work')
          .screenshot({ path: `${outDir}work-${width}-${theme}.png`, style });
        if (theme === 'dark') {
          await page.screenshot({
            path: `${outDir}full-${width}-${theme}.png`,
            fullPage: true,
            style,
          });
        }
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}

let failed = false;
for (const r of reports) {
  const problems = [
    r.overflowX > 0 ? `horizontal overflow ${r.overflowX}px` : '',
    r.wideElements.length ? `elements past the viewport: ${r.wideElements.join(', ')}` : '',
    r.smallTargets.length ? `touch targets < 44px: ${r.smallTargets.join('; ')}` : '',
    r.cls > 0.05 ? `CLS ${r.cls}` : '',
    r.cls > 0.01 ? `shift sources: ${r.shifts.join('; ')}` : '',
  ].filter(Boolean);
  if (problems.length) failed = true;
  console.log(
    `${String(r.width).padStart(4)}px ${r.theme.padEnd(5)} CLS ${r.cls.toFixed(3)}  LCP ${r.lcpMs}ms  ` +
      (problems.length ? `✗ ${problems.join(' | ')}` : '✓'),
  );
}
console.log(`\nScreenshots: ${outDir}`);
process.exitCode = failed ? 1 : 0;
