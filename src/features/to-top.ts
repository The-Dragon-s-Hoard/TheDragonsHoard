import { scroll } from 'motion';
import { reducedMotion } from './env.ts';

/**
 * The back-to-top coin. A coin from the hoard turns over as you read: three full turns
 * from the top of the page to the bottom, with a thin ring filling around it. At the end
 * it lands face up and catches the light. The coin only moves when the page scrolls, so
 * nothing loops on its own (WCAG 2.2.2); under reduced motion it stays face up and only
 * the ring tracks.
 */
export function initToTop(): void {
  const link = document.querySelector<HTMLAnchorElement>('[data-to-top]');
  const hero = document.querySelector<HTMLElement>('#top');
  if (!link) return;

  // Appears once most of the hero has scrolled away. A plain observer reports the initial
  // state too, so a page that loads already scrolled down shows the coin straight away.
  if (hero) {
    new IntersectionObserver(
      ([entry]) => {
        link.classList.toggle('is-visible', entry ? entry.intersectionRatio < 0.4 : true);
      },
      { threshold: [0, 0.4, 1] },
    ).observe(hero);
  } else {
    link.classList.add('is-visible');
  }

  scroll((progress: number) => {
    link.style.setProperty('--p', progress.toFixed(4));
    link.classList.toggle('is-complete', progress > 0.995);
  });

  link.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' });
    finishScrollToTop();
    history.replaceState(null, '', location.pathname + location.search);
    // Put keyboard focus back at the start of the page without a second jump.
    document.querySelector<HTMLElement>('#main')?.focus({ preventScroll: true });
  });
}

/**
 * A busy browser can abandon a smooth scroll partway. Watch the position each frame:
 * if it stops moving short of the top, finish the trip instantly. Stops watching as soon
 * as the visitor scrolls, taps or presses a key themselves, and after a few seconds.
 */
function finishScrollToTop(): void {
  const done = new AbortController();
  const stop = (): void => {
    done.abort();
  };
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) {
    window.addEventListener(type, stop, { once: true, signal: done.signal });
  }
  const started = performance.now();
  let last = window.scrollY;
  let stillSince = started;

  const check = (now: number): void => {
    if (done.signal.aborted) return;
    const y = window.scrollY;
    if (y <= 0) return stop();
    if (y !== last) {
      last = y;
      stillSince = now;
    } else if (now - stillSince > 180) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return stop();
    }
    if (now - started > 4000) return stop();
    requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}
