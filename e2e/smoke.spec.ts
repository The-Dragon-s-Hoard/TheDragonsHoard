import { expect, test, type Page } from '@playwright/test';

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 768;

test.beforeEach(async ({ page }) => {
  // Relative to baseURL, which includes the site's base path.
  await page.goto('./');
});

test('has one h1 naming the engineer and their role', async ({ page }) => {
  const h1 = page.locator('h1');
  await expect(h1).toHaveCount(1);
  await expect(h1).toContainText('Philip R. McDavid-Hodder');
  await expect(h1).toContainText('Software Engineer');
});

test('nav links scroll to their sections', async ({ page }) => {
  for (const id of ['work', 'capabilities', 'approach', 'contact']) {
    if (isMobile(page)) await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('navigation', { name: 'Primary' }).locator(`a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    // The section lands just below the sticky header *and* the hanging medallion.
    const padding = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
    );
    await expect
      .poll(async () => page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThanOrEqual(padding + 2);
    const clear = await page.evaluate((sectionId) => {
      const medal = document.querySelector('.brand__medallion')!.getBoundingClientRect();
      const heading = document.getElementById(`${sectionId}-title`)!.getBoundingClientRect();
      return heading.top - medal.bottom;
    }, id);
    expect(clear).toBeGreaterThan(0);
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
    // Mobile menu navigation also moves focus to the section for keyboard users.
    if (isMobile(page)) await expect(page.locator(`#${id}`)).toBeFocused();
  }
});

test('contact form validates and builds a prefilled mailto link', async ({ page }) => {
  const form = page.locator('form[data-contact]');
  await form.getByRole('button', { name: /open email draft/i }).click();

  // Empty submit: accessible errors, focus moves to the first invalid field.
  await expect(page.locator('#cf-name')).toBeFocused();
  await expect(page.locator('#cf-name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#cf-name-error')).toBeVisible();
  await expect(page.locator('#cf-email-error')).toBeVisible();
  await expect(page.locator('#cf-message-error')).toBeVisible();
  await expect(form).not.toHaveAttribute('data-mailto', /.*/);

  // Errors clear as fields are fixed.
  await page.locator('#cf-name').fill('Ada Lovelace');
  await expect(page.locator('#cf-name-error')).toBeHidden();

  await page.locator('#cf-email').fill('ada@example.com');
  await page.locator('#cf-type').selectOption('Frontend rebuild');
  await page.locator('#cf-message').fill('We need our booking flow rebuilt before spring.');
  await form.getByRole('button', { name: /open email draft/i }).click();

  const href = await form.getAttribute('data-mailto');
  expect(href).toBeTruthy();
  const url = new URL(href!);
  expect(url.protocol).toBe('mailto:');
  expect(url.pathname).toBe('philiprmcdavid@gmail.com');
  expect(url.searchParams.get('subject')).toBe('Project inquiry — Frontend rebuild — Ada Lovelace');
  expect(url.searchParams.get('body')).toContain('We need our booking flow rebuilt before spring.');
  expect(url.searchParams.get('body')).toContain('Email: ada@example.com');
  await expect(form.locator('.form-status a')).toHaveAttribute('href', href!);
  await expect(form.locator('.form-status__copy')).toHaveText('copy the message');
});

test('honeypot submissions never produce a draft', async ({ page }) => {
  const form = page.locator('form[data-contact]');
  await page.locator('#cf-name').fill('Bot');
  await page.locator('#cf-email').fill('bot@example.com');
  await page.locator('#cf-message').fill('Buy followers now, best prices, limited offer!!');
  // The field is inert (out of focus and the accessibility tree), so a script sets its value,
  // as a bot that writes to the DOM directly would.
  await page.locator('#cf-website').evaluate((el: HTMLInputElement) => {
    el.value = 'http://spam.example';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await form.getByRole('button', { name: /open email draft/i }).click();
  await expect(form.locator('.form-status')).toContainText('Thanks');
  await expect(form).not.toHaveAttribute('data-mailto', /.*/);
});

test('theme toggle switches and persists across reloads', async ({ page }) => {
  const html = page.locator('html');
  const initial = await html.getAttribute('data-theme');
  expect(initial === 'dark' || initial === 'light').toBe(true);
  const next = initial === 'dark' ? 'light' : 'dark';

  const toggle = page.locator('.theme-toggle');
  await expect(toggle).toHaveAttribute('aria-label', `Switch to ${next} theme`);
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', next);

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', next);
  await expect(page.locator('.theme-toggle')).toHaveAttribute(
    'aria-label',
    `Switch to ${initial} theme`,
  );
});

test('mobile menu opens, traps focus, and closes with Escape', async ({ page }) => {
  test.skip(!isMobile(page), 'mobile-only behaviour');
  const toggle = page.locator('.nav-toggle');
  const menu = page.locator('#primary-menu');
  await expect(menu).toBeHidden();

  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Work' })).toBeFocused();

  // Tab past the last link wraps to the toggle; Shift+Tab wraps back to the last link.
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: 'Contact' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(menu.getByRole('link', { name: 'Contact' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('case study dialog opens from a card and returns focus on Escape', async ({ page }) => {
  const opener = page.getByRole('button', { name: /case study: veldrune/i });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Veldrune' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Problem' })).toBeVisible();
  await expect(dialog).not.toContainText('TODO');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('copy button copies the email and confirms', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-specific');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const button = page.locator('.copy-btn');
  await button.click();
  await expect(button).toHaveClass(/is-copied/);
  await expect(page.locator('.copy-status')).toHaveText('Email address copied to clipboard.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'philiprmcdavid@gmail.com',
  );
});

test('no horizontal scroll and no TODO text in production', async ({ page }) => {
  // Negative values just mean the reserved scrollbar gutter is wider than the content.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.locator('body')).not.toContainText('TODO');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('cards stay static and content is visible', async ({ page }) => {
    await expect(page.locator('.card.is-tiltable')).toHaveCount(0);
    await page.locator('#approach').scrollIntoViewIfNeeded();
    await expect(page.locator('.step').first()).toHaveCSS('transform', 'none');
  });
});

test('logo medallion hangs below the navbar with its pin ring on screen', async ({ page }) => {
  const m = await page.evaluate(() => {
    const header = document.querySelector('.site-header')!.getBoundingClientRect();
    const inner = document.querySelector('.site-header__inner')!.getBoundingClientRect();
    const medal = document.querySelector('.brand__medallion')!.getBoundingClientRect();
    const eyebrow = document.querySelector('.hero .eyebrow')!.getBoundingClientRect();
    const ring = getComputedStyle(document.querySelector('.brand__medallion')!, '::before');
    const drop = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--logo-drop'),
    );
    return {
      ringOut: -parseFloat(ring.top), // how far the pin ring reaches past the medallion
      dropPx: drop * parseFloat(getComputedStyle(document.documentElement).fontSize),
      navTop: header.top,
      navBottom: inner.bottom, // bottom edge of the bar (the 1px rule sits on it)
      navHeight: inner.height,
      top: medal.top,
      size: medal.height,
      centreY: medal.top + medal.height / 2,
      medalBottom: medal.bottom,
      eyebrowTop: eyebrow.top,
    };
  });
  expect(m.size).toBeGreaterThan(m.navHeight);
  // Centred just below the bar's bottom edge, lowered by --logo-drop.
  expect(Math.abs(m.centreY - m.navBottom - m.dropPx)).toBeLessThanOrEqual(1);
  expect(m.top - m.ringOut - m.navTop).toBeGreaterThanOrEqual(2); // the whole ring shows
  expect(m.medalBottom).toBeLessThan(m.eyebrowTop); // never covers the hero text
});

test('back-to-top chip appears after the hero and returns to the top', async ({ page }) => {
  const toTop = page.getByRole('link', { name: 'Back to top' }).and(page.locator('.to-top'));
  await page.waitForFunction('window.__siteReady === true');
  // Under heavy load the head safety net can drop .js (no-JS layout: chip always shown).
  const enhanced = await page.evaluate(() => document.documentElement.classList.contains('js'));
  test.skip(!enhanced, 'Page fell back to its no-JS layout; hiding is a JS enhancement');
  await expect(toTop).toBeHidden();
  await page.evaluate(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
  });
  await expect(toTop).toBeVisible();
  await expect(toTop).toHaveClass(/is-complete/);
  await toTop.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
  await expect(page.locator('#main')).toBeFocused();
});

test('perched dragons are decorative and never block clicks', async ({ page }) => {
  const perch = page.locator('.card svg.perch').first();
  await expect(perch).toHaveAttribute('aria-hidden', 'true');
  expect(await perch.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
});

test.describe('case-study page', () => {
  test('is reachable from the case study and leads back home', async ({ page }) => {
    await page.locator('.card__open').first().click();
    await page
      .locator('#project-veldrune')
      .getByRole('link', { name: /full case study/ })
      .click();
    await expect(page).toHaveURL(/\/work\/veldrune\/$/);
    await expect(page.locator('h1')).toHaveText('Veldrune');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/work\/veldrune\/$/,
    );
    // No loader on this page, and no horizontal scroll.
    await expect(page.locator('[data-loader]')).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page
      .getByRole('navigation', { name: 'Breadcrumb' })
      .getByRole('link', { name: 'Work' })
      .click();
    await expect(page).toHaveURL(/\/#work$/);
    await expect(page.locator('#work-title')).toBeInViewport();
  });

  test('screenshot viewer closes with Escape and with Back, staying on the page', async ({
    page,
  }) => {
    await page.goto('./work/veldrune/');
    const viewer = page.locator('#project-veldrune-viewer');
    const shots = page.locator('#screens .shot__frame');
    await shots.first().click();
    await expect(viewer).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(viewer.locator('[data-viewer-index]')).toHaveText('2');
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(shots.nth(1)).toBeFocused();
    await shots.nth(2).click();
    await expect(viewer).toBeVisible();
    await page.goBack();
    await expect(viewer).toBeHidden();
    await expect(page).toHaveURL(/\/work\/veldrune\/$/);
  });
});

test('cards tilt on a fixed 3D stage from the very first hover', async ({ page }) => {
  test.skip(isMobile(page), 'tilt is for fine pointers only');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const sel of ['#work .card', '#capabilities .pillar', '#approach .step__card']) {
    const card = page.locator(sel).first();
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await page.waitForTimeout(1200); // let the scroll reveal finish
    const box = await card.boundingBox();
    if (!box) throw new Error(`${sel} has no box`);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
    // The perspective never animates: a short one mid-spring swoops the card in.
    await expect
      .poll(() => card.evaluate((el) => (el as HTMLElement).style.transform))
      .toContain('perspective(1100px)');
    await page.mouse.move(2, 2);
  }
});

test('the pipeline and the board light up as they scroll past, not before', async ({ page }) => {
  const steps = page.locator('[data-pipeline] [data-step]');
  const cards = page.locator('[data-board] .pillar');
  // At the top of the page nothing has lit yet, and both have been measured (no forced layout
  // at start-up: the first measurement comes from their ResizeObservers).
  await expect(page.locator('[data-board] .board__trace')).toHaveCount(1);
  await expect
    .poll(() =>
      page
        .locator('[data-pipeline]')
        .evaluate((el) => (el as HTMLElement).style.getPropertyValue('--bus-height')),
    )
    .toMatch(/px$/);
  // The first step and the first card sit where the current starts, so they are lit from
  // the outset; nothing else is.
  await expect(page.locator('[data-pipeline] [data-step].is-lit')).toHaveCount(1);
  await expect(steps.first()).toHaveClass(/is-lit/);
  await expect(page.locator('[data-board] .pillar.is-lit')).toHaveCount(1);
  await expect(cards.first()).toHaveClass(/is-lit/);
  // Scrolled well past both, every step and card is lit.
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-pipeline] [data-step].is-lit')).toHaveCount(await steps.count());
  await expect(page.locator('[data-board] .pillar.is-lit')).toHaveCount(await cards.count());
});

test('the loading coin plays once per visit', async ({ page }) => {
  // First page of the visit: the coin played (it marks the visit), and it lifts soon
  // after the page has loaded rather than holding it for a fixed few seconds.
  expect(await page.evaluate(() => sessionStorage.getItem('loader-seen'))).toBe('1');
  await expect(page.locator('[data-loader]')).toHaveCount(0, { timeout: 3000 });
  // Any later page in the same visit skips it, and the hero is not held back.
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/loader-seen/);
  await expect(page.locator('[data-loader]')).toHaveCount(0);
  await expect(page.locator('.hero__name')).toHaveCSS('opacity', '1');
});

test('reports bucketed Web Vitals to the existing visit counter on page leave', async ({
  page,
}) => {
  // Block the real counter and stand in for it, so no test traffic is counted.
  await page.route('https://gc.zgo.at/count.js', (route) => route.abort());
  await page.addInitScript(() => {
    const events: { path: string; title: string; event?: boolean }[] = [];
    (window as unknown as { __gcEvents: typeof events }).__gcEvents = events;
    (window as unknown as { goatcounter: object }).goatcounter = {
      count: (event: { path: string; title: string; event?: boolean }) => events.push(event),
    };
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page
    .waitForSelector('[data-loader]', { state: 'detached', timeout: 9000 })
    .catch(() => undefined);
  await page.waitForTimeout(1200);
  const events = await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    return (window as unknown as { __gcEvents: { path: string }[] }).__gcEvents.map((e) => e.path);
  });
  expect(events).toContain('perf/lcp/good');
  expect(events.some((p) => /^perf\/cls\/(good|needs-improvement|poor)$/.test(p))).toBe(true);
});

test('every page carries the GoatCounter visit counter', async ({ page }) => {
  for (const path of ['./', './resume/', './work/veldrune/', './404.html']) {
    await page.goto(path);
    await expect(page.locator('script[data-goatcounter]'), path).toHaveAttribute(
      'data-goatcounter',
      'https://thedragonshoard.goatcounter.com/count',
    );
  }
});

test('the 404 page leads back into the site', async ({ page }) => {
  await page.goto('./404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('[data-loader]')).toHaveCount(0);
  const routes = page.getByRole('navigation', { name: 'Pages on this site' });
  await routes.getByRole('link', { name: /Résumé/ }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/McDavid-Hodder/);
});

test('résumé page loads from the home page and its PDF downloads', async ({ page }) => {
  await page.getByRole('link', { name: 'Résumé' }).first().click();
  await expect(page).toHaveURL(/\/resume\/$/);
  await expect(page.locator('h1')).toHaveText('Philip R. McDavid-Hodder');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download PDF' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('Philip-R-McDavid-Hodder-Resume.pdf');
  const response = await page.request.get('./resume.pdf');
  expect(response.headers()['content-type']).toContain('application/pdf');
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
});
