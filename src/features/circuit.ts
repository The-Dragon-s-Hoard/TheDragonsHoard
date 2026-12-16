import { inView } from 'motion';

const DESKTOP_QUERY = '(min-width: 768px)';
const RAIL_INSET_PX = 12; // keeps the trace inside the link's padding

/**
 * Site-wide circuit details that need script:
 *  - the seam trace across the top of an alternate section (and the footer) draws itself
 *    in the first time it scrolls into view (styles/circuit.css);
 *  - a trace with a pad slides under the primary nav, following the hovered or focused
 *    link and resting under the current section's link. Desktop only.
 */
export function initCircuit(): void {
  for (const el of document.querySelectorAll<HTMLElement>('.section--alt, .site-footer')) {
    const stop = inView(
      el,
      () => {
        stop();
        el.classList.add('is-lit');
      },
      { amount: 0.1 },
    );
  }
  initNavRail();
}

function initNavRail(): void {
  const list = document.querySelector<HTMLElement>('#primary-menu');
  const rail = document.querySelector<HTMLElement>('.site-nav__rail');
  const nav = rail?.parentElement;
  if (!list || !rail || !nav) return;

  const desktop = window.matchMedia(DESKTOP_QUERY);
  let pointed: HTMLElement | null = null;

  const place = () => {
    const target = pointed ?? list.querySelector<HTMLElement>('[aria-current="true"]');
    if (!desktop.matches || !target) {
      rail.classList.remove('is-on');
      return;
    }
    const origin = nav.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const width = Math.max(0, box.width - RAIL_INSET_PX * 2);
    rail.style.setProperty('--x', `${Math.round(box.left - origin.left + RAIL_INSET_PX)}px`);
    rail.style.setProperty('--w', String(Math.round(width)));
    // First placement jumps into position; later ones glide (see .is-on in the CSS).
    if (!rail.classList.contains('is-on')) requestAnimationFrame(() => rail.classList.add('is-on'));
  };

  const pointAt = (event: Event) => {
    pointed = (event.target as Element).closest<HTMLElement>('.site-nav__link');
    place();
  };
  list.addEventListener('pointerover', pointAt);
  list.addEventListener('focusin', pointAt);
  const release = () => {
    pointed = null;
    place();
  };
  list.addEventListener('pointerleave', release);
  list.addEventListener('focusout', release);

  new MutationObserver(place).observe(list, {
    subtree: true,
    attributeFilter: ['aria-current'],
  });
  new ResizeObserver(place).observe(nav);
  desktop.addEventListener('change', place);
  place();
}
