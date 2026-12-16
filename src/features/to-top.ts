import { scroll } from 'motion';
import { scrollSurely } from './scroll.ts';

/**
 * The back-to-top chip. As you read, a trace runs round it and a current climbs its
 * arrow (--p, 0 → 1); at the end of the page it powers up (.is-complete). It only changes
 * when the page scrolls, so nothing loops on its own (WCAG 2.2.2).
 */
export function initToTop(): void {
  const link = document.querySelector<HTMLAnchorElement>('[data-to-top]');
  const hero = document.querySelector<HTMLElement>('#top');
  if (!link) return;

  // Appears once most of the hero has scrolled away. A plain observer reports the initial
  // state too, so a page that loads already scrolled down shows the chip straight away.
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
    scrollSurely((behavior) => {
      window.scrollTo({ top: 0, behavior });
    });
    history.replaceState(null, '', location.pathname + location.search);
    // Put keyboard focus back at the start of the page without a second jump.
    document.querySelector<HTMLElement>('#main')?.focus({ preventScroll: true });
  });
}
