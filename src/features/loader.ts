/**
 * Page loader (render/sections.ts → renderLoader, styles/loader.css): the hoard coin spins
 * while the page loads, then fades away to reveal it.
 *
 * It stays on display for MIN_VISIBLE_MS from the start of navigation, so every visit sees
 * the coin spin for a few turns, then clears once the window has loaded (styles, fonts,
 * eager images). It never stays longer than MAX_WAIT_MS, so a slow image cannot hold the
 * page hostage. The loader never takes clicks, so the page underneath is usable throughout.
 */
const MIN_VISIBLE_MS = 3500;
const MAX_WAIT_MS = 5000;
const FADE_MS = 450;

export function initLoader(): void {
  const loader = document.querySelector<HTMLElement>('[data-loader]');
  if (!loader) return;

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
