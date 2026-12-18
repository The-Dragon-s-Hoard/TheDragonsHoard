import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Wait until every matching element has finished its entrance or reveal animation. */
async function animationsDone(page: Page, selector: string): Promise<void> {
  await page
    .waitForFunction(
      (sel) =>
        [...document.querySelectorAll(sel)].every((el) =>
          el.getAnimations().every((a) => a.playState !== 'running'),
        ),
      selector,
      { timeout: 6000 },
    )
    .catch(() => undefined);
}

/** Scroll through the page so scroll reveals fire and every element is visible to the scan. */
async function settle(page: Page): Promise<void> {
  // Do not hang if the main script is slow: index.html drops .js after 4s and shows the page
  // statically, which is still a valid page to scan.
  await page
    .waitForFunction(() => window.__siteReady === true, undefined, { timeout: 4000 })
    .catch(() => undefined);
  await page
    .waitForSelector('[data-loader]', { state: 'detached', timeout: 9000 })
    .catch(() => undefined);
  await animationsDone(page, '.hero [data-enter]');
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page
    .waitForFunction(
      () => document.querySelectorAll('.reveal:not(.is-revealed)').length === 0,
      undefined,
      { timeout: 6000 },
    )
    .catch(() => undefined);
  await animationsDone(page, '.reveal');
  await page.waitForTimeout(300);
}

async function violations(page: Page) {
  const results = await test.step('axe scan', () =>
    new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze());
  return results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }));
}

const PAGES = [
  ['home', './'],
  ['case study', './work/veldrune/'],
  ['résumé', './resume/'],
  ['404', './404.html'],
] as const;

test.describe('accessibility (axe-core, WCAG 2.2 A/AA)', () => {
  // axe is CPU-heavy on these pages (masks, gradients, many nodes). Run the scans one page at
  // a time in a single worker per browser type, not across every worker at once.
  test.describe.configure({ mode: 'default', timeout: 120_000 });

  test.beforeEach(async ({ page }) => {
    // The visit counter is not part of what is being scanned; blocking it keeps runs stable.
    await page.route('https://gc.zgo.at/**', (route) => route.abort());
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`every page, ${theme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((value) => {
        try {
          localStorage.setItem('theme', value);
        } catch {
          /* storage blocked: the color-scheme emulation still applies */
        }
      }, theme);

      for (const [name, path] of PAGES) {
        const found = await test.step(`${name} page`, async () => {
          await page.goto(path, { waitUntil: 'domcontentloaded', timeout: 30_000 });
          await settle(page);
          return violations(page);
        });
        expect(found, `${name} page, ${theme} theme`).toEqual([]);
      }
    });
  }

  test('open case-study dialog', async ({ page }) => {
    await test.step('open page and dialog', async () => {
      await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await settle(page);
      await page.locator('.card__open').first().click();
      await page.waitForTimeout(700);
      await animationsDone(page, '.dialog__panel');
      const dialog = page.locator('dialog.dialog[open]');
      await expect(dialog).toBeVisible();
    });
    expect(await violations(page)).toEqual([]);
  });

  test('open screenshot viewer', async ({ page }) => {
    await test.step('open case study and viewer', async () => {
      await page.goto('./work/veldrune/', { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await settle(page);
      await page.locator('[data-viewer-open]').first().click();
      await expect(page.locator('dialog.viewer[open]')).toBeVisible();
      await page.waitForTimeout(400);
    });
    expect(await violations(page)).toEqual([]);
  });

  test('contact form with validation errors', async ({ page }) => {
    await test.step('open page and submit empty form', async () => {
      await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await settle(page);
      const submit = page.locator('.contact-form button[type="submit"]');
      await submit.scrollIntoViewIfNeeded();
      await submit.click();
      await expect(page.locator('.contact-form .field__error:not([hidden])').first()).toBeVisible();
    });
    expect(await violations(page)).toEqual([]);
  });

  test('mobile menu open', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, 'menu toggle is hidden on desktop');
    await test.step('open page and menu', async () => {
      await page.goto('./', { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await settle(page);
      await page.locator('.nav-toggle').click();
      await expect(page.locator('#primary-menu.is-open')).toBeVisible();
      await animationsDone(page, '#primary-menu li');
      await page.waitForTimeout(200);
    });
    expect(await violations(page)).toEqual([]);
  });
});
