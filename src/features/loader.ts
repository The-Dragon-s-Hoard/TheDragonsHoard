/**
 * Page loader (render/sections.ts → renderLoader, styles/loader.css): the hoard coin spins
 * while the page loads, then fades away to reveal it.
 *
 * It clears as soon as the window has loaded (styles, fonts, eager images), but not before
 * the coin has made one full turn (MIN_VISIBLE_MS from the start of navigation), so a fast
 * load still reads as a deliberate flip rather than a flash. It never stays longer than
 * MAX_WAIT_MS, so a slow image cannot hold the page hostage. The loader never takes
 * clicks, and the hero entrance runs underneath it, so the page is ready the moment the
 * coin fades.
 *
 * It plays once per visit: the first page of a browser session shows it, and later pages
 * skip it (index.html marks <html> with .loader-seen before first paint, so it never shows).
 */
const SEEN_KEY = 'loader-seen';

/** One full turn of the coin (coin-spin in styles/loader.css). */
const MIN_VISIBLE_MS = 700;
const MAX_WAIT_MS = 1800;
const FADE_MS = 450;

export function initLoader(): void {
  const loader = document.querySelector<HTMLElement>('[data-loader]');
  if (!loader) return;
  if (document.documentElement.classList.contains(SEEN_KEY)) {
    loader.remove();
    return;
  }
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage blocked: the coin simply plays on every page.
  }

  let cleared = false;
  const clear = (): void => {
    if (cleared) return;
    cleared = true;
    window.setTimeout(
      () => {
        loader.classList.add('is-done');
        window.setTimeout(() => {
          loader.remove();
        }, FADE_MS + 50);
      },
      Math.max(0, MIN_VISIBLE_MS - performance.now()),
    );
  };

  if (document.readyState === 'complete') clear();
  else window.addEventListener('load', clear, { once: true });
  window.setTimeout(clear, MAX_WAIT_MS);
}
