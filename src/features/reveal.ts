import { animate, inView, stagger } from 'motion';
import { EASE_OUT, reducedMotion } from './env.ts';

const STAGGER_S = 0.06; // 60ms between elements that enter together

/**
 * Reveal `.reveal` elements once, as they scroll into view. Elements entering in the
 * same frame are batched and staggered 60ms apart. Reduced motion → a short fade only.
 */
export function initReveal(): void {
  const items = [...document.querySelectorAll<HTMLElement>('.reveal')];
  let batch: HTMLElement[] = [];
  let queued = false;

  const flush = () => {
    queued = false;
    const els = batch.sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    batch = [];
    // Lets CSS start effects that belong to the reveal (e.g. capability emblems drawing in).
    for (const el of els) el.classList.add('is-revealed');
    if (reducedMotion()) {
      animate(els, { opacity: [0, 1] }, { duration: 0.2, ease: 'linear' });
      return;
    }
    // A whole transform (not Motion's separate y) so the browser can run it off the main
    // thread: scrolling stays smooth on phones while cards rise in.
    animate(
      els,
      { opacity: [0, 1], transform: ['translateY(24px)', 'none'] },
      { duration: 0.7, ease: EASE_OUT, delay: stagger(STAGGER_S) },
    );
  };

  for (const el of items) {
    const stop = inView(
      el,
      () => {
        stop(); // animate once
        batch.push(el);
        if (!queued) {
          queued = true;
          requestAnimationFrame(flush);
        }
      },
      { margin: '0px 0px -8% 0px', amount: 0.08 },
    );
  }
}
