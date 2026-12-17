import { reducedMotion } from './env.ts';

/** How long the page may sit still mid-scroll before the trip is finished instantly. */
const STALL_MS = 180;
/** Watch for at most this long; then finish the trip instantly and stop. */
const WATCH_MS = 4000;

/**
 * Scroll somewhere smoothly, and make sure it gets there.
 *
 * A busy browser can abandon a smooth scroll partway, leaving the visitor short of where
 * they asked to go. `scroll` is called once with 'smooth' (or 'instant' under reduced
 * motion); the position is then watched each frame, and if it stops moving for STALL_MS,
 * `scroll` is called again with 'instant' to finish the trip. Arriving normally also counts
 * as stopping, and the instant call is then a no-op. A browser busy enough that the scroll
 * is still creeping along (or was dropped) after WATCH_MS gets the same instant finish, so
 * the visitor is never left short. Watching ends, with no jump, as soon as the visitor
 * scrolls, taps or presses a key themselves.
 */
export function scrollSurely(scroll: (behavior: ScrollBehavior) => void): void {
  if (reducedMotion()) {
    scroll('instant');
    return;
  }
  scroll('smooth');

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
    if (y !== last) {
      last = y;
      stillSince = now;
    } else if (now - stillSince > STALL_MS) {
      scroll('instant');
      return stop();
    }
    if (now - started > WATCH_MS) {
      scroll('instant');
      return stop();
    }
    requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}
