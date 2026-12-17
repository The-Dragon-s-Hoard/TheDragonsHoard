import { stagger } from 'motion';
import { animate } from 'motion/mini';
import { EASE_OUT, reducedMotion } from './env.ts';
import { scrollSurely } from './scroll.ts';

const MOBILE_QUERY = '(max-width: 767.98px)';
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Accessible disclosure menu below 768px: focus trap, Escape to close, focus return. */
export function initNav(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.nav-toggle');
  const menu = document.querySelector<HTMLElement>('#primary-menu');
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!toggle || !menu || !header) return;

  const label = toggle.querySelector('.sr-only');
  const mobile = window.matchMedia(MOBILE_QUERY);
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setOpen = (open: boolean, restoreFocus = true) => {
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close menu' : 'Menu';
    menu.classList.toggle('is-open', open);
    if (open) {
      if (!reducedMotion()) {
        animate(
          menu.querySelectorAll('li'),
          { opacity: [0, 1], transform: ['translateX(-12px)', 'none'] },
          { duration: 0.42, ease: EASE_OUT, delay: stagger(0.05) },
        );
      }
      menu.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    } else if (restoreFocus) {
      toggle.focus();
    }
  };

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  // While open: Escape closes; Tab cycles between the toggle and the menu links.
  header.addEventListener('keydown', (event) => {
    if (!isOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [toggle, ...menu.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (!items.includes(active as HTMLElement)) {
      event.preventDefault();
      first.focus();
    }
  });

  // Navigate explicitly rather than leave it to the browser's smooth anchor scroll: a busy
  // browser can abandon that partway, and hiding the open mobile menu mid-click can cancel
  // it outright. scrollSurely finishes any trip that stalls. Focus moves to the section so
  // keyboard users continue from there. Without JS, the links are plain anchors.
  menu.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    if (isOpen()) setOpen(false, false);
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    history.pushState(null, '', link.hash);
    scrollSurely((behavior) => {
      section.scrollIntoView({ behavior, block: 'start' });
    });
    section.focus({ preventScroll: true });
  });

  document.addEventListener('pointerdown', (event) => {
    if (isOpen() && !header.contains(event.target as Node)) setOpen(false, false);
  });

  mobile.addEventListener('change', () => {
    if (!mobile.matches && isOpen()) setOpen(false, false);
  });

  // Border under the header once the page scrolls more than 8px. An observer on a marker
  // at the top of the page says when, so nothing reads the scroll position (which forces
  // a layout) on every scroll frame.
  const marker = document.createElement('div');
  marker.setAttribute('aria-hidden', 'true');
  marker.style.cssText =
    'position:absolute;top:0;left:0;width:1px;height:9px;pointer-events:none;visibility:hidden';
  document.body.prepend(marker);
  new IntersectionObserver(([entry]) => {
    header.classList.toggle('is-scrolled', !entry?.isIntersecting);
  }).observe(marker);

  // Mark the nav link for the section currently in the middle of the viewport.
  const links = new Map<string, HTMLAnchorElement>();
  menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    links.set(a.hash.slice(1), a);
  });
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const link = links.get(entry.target.id);
        if (!link) continue;
        if (entry.isIntersecting) {
          links.forEach((l) => l.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  links.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}
