/**
 * Prints the built résumé page (dist/resume/) to dist/resume.pdf with Playwright's
 * Chromium, so the PDF is always the page itself: same facts, same figures, never stale.
 * Runs as the last step of `npm run build`; the print styles are in styles/resume.css.
 *
 * Needs Playwright's Chromium (`npx playwright install chromium`; the deploy workflow
 * installs it). A missing PDF would be a broken Download link, so failure fails the build.
 */
import { chromium } from '@playwright/test';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { profile } from '../src/content/profile.ts';
import { RESUME_PATH, RESUME_PDF_PATH } from '../src/render/resume.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'dist', RESUME_PDF_PATH);

const server = await preview({ root, preview: { port: 0, strictPort: false, open: false } });
const origin = server.resolvedUrls?.local[0]?.replace(/\/$/, '');
if (!origin) throw new Error('resume-pdf: the preview server did not start');

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print', colorScheme: 'light' });
  await page.goto(`${origin}${RESUME_PATH}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: out,
    format: 'Letter',
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  });
  console.log(
    `resume-pdf: ${RESUME_PDF_PATH} (${Math.round(statSync(out).size / 1024)} KB) for ${profile.person.name}`,
  );
} finally {
  await browser.close();
  await new Promise<void>((done) => server.httpServer.close(() => done()));
}
