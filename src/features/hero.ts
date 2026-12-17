import { animate, inView, scroll } from 'motion';
import { EASE_OUT, reducedMotion, richPointer, SPRING_SOFT } from './env.ts';

/**
 * Hero depth and figures:
 *  - the hero panel drifts up as the hero scrolls away (scroll-linked, user-driven)
 *  - on fine pointers it leans gently toward the cursor, in 3D
 *  - numeric figures count up once when they scroll into view
 * Nothing here moves on its own indefinitely (WCAG 2.2.2); all of it is off under
 * reduced motion.
 */
export function initHero(): void {
  initDragon();
  initCounters();
}

function initDragon(): void {
  const hero = document.querySelector<HTMLElement>('.hero');
  const art = hero?.querySelector<HTMLElement>('[data-parallax]');
  const logo = hero?.querySelector<HTMLElement>('[data-lean]');
  if (!hero || !art || !logo || reducedMotion()) return;

  // Scroll parallax on the wrapper…
  // Whole transforms, so the browser can link this to scrolling without the main thread.
  scroll(
    animate(
      art,
      { transform: ['translateY(0px)', 'translateY(90px)'], opacity: [1, 0.35] },
      { ease: 'linear' },
    ),
    {
      target: hero,
      offset: ['start start', 'end start'],
    },
  );

  // …pointer lean on the image itself, so the two never fight over one transform.
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !richPointer()) return;
    const box = hero.getBoundingClientRect();
    const nx = (event.clientX - box.left) / box.width - 0.5; // -0.5 … 0.5
    const ny = (event.clientY - box.top) / box.height - 0.5;
    animate(logo, { x: nx * 18, y: ny * 12, rotateY: nx * 8, rotateX: -ny * 6 }, SPRING_SOFT);
  });
  hero.addEventListener('pointerleave', () => {
    if (richPointer()) animate(logo, { x: 0, y: 0, rotateX: 0, rotateY: 0 }, SPRING_SOFT);
  });
}

function initCounters(): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-count]')) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target) || reducedMotion()) continue;
    el.textContent = '0'; // the real value stays in the sr-only twin and in the no-JS markup
    const stop = inView(
      el,
      () => {
        stop();
        animate(0, target, {
          duration: 1.1,
          ease: EASE_OUT,
          onUpdate: (v) => (el.textContent = String(Math.round(v))),
        });
      },
      { amount: 0.6 },
    );
  }
}
