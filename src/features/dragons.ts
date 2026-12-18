import { inView } from 'motion';
import { headAngle } from '../lib/motion.ts';
import { reducedMotion, richPointer } from './env.ts';

/** Neck pivot of the perched dragon, in its 164 × 162 viewBox (see render/dragons.ts). */
const PIVOT_X = 60 / 164;
const PIVOT_Y = 50 / 162;
/** Beyond this distance the dragon loses interest and settles. */
const ATTENTION_PX = 640;

/**
 * Perched dragons.
 *
 * The SVG parts read CSS custom properties (--head, --blink, --hop, --wing, --tail) and
 * spring into place with CSS transitions, so this file only sets numbers. Nothing here
 * loops on its own: every movement answers the pointer, a hover, a tap, or scrolling
 * (WCAG 2.2.2). Under reduced motion the dragons sit still.
 */
export function initDragons(): void {
  initPerches([...document.querySelectorAll<SVGSVGElement>('.perch')]);
}

function initPerches(perches: SVGSVGElement[]): void {
  if (perches.length === 0) return;

  // Only dragons on screen follow the pointer.
  const watching = new Set<SVGSVGElement>();
  // Mirroring is read once per visibility change or resize, not every pointer frame.
  const mirrored = new WeakMap<SVGSVGElement, boolean>();
  const measure = (perch: SVGSVGElement): void => {
    const transform = getComputedStyle(perch).transform;
    mirrored.set(perch, transform !== 'none' && new DOMMatrixReadOnly(transform).a < 0);
  };
  for (const perch of perches) {
    inView(
      perch,
      () => {
        watching.add(perch);
        measure(perch);
        greet(perch);
        return () => {
          watching.delete(perch);
          settle(perch);
        };
      },
      { margin: '0px 0px -10% 0px' },
    );

    const host = perch.closest<HTMLElement>('[data-perch]');
    if (!host) continue;
    host.addEventListener('pointerenter', () => {
      blink(perch);
    });
    // Touch and pen: a tap makes the dragon hop and flap.
    host.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') hop(perch);
    });
  }

  let frame = 0;
  let px = 0;
  let py = 0;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || !richPointer()) return;
      px = event.clientX;
      py = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        for (const perch of watching) look(perch, mirrored.get(perch) ?? false, px, py);
      });
    },
    { passive: true },
  );
  window.addEventListener(
    'resize',
    () => {
      for (const perch of watching) measure(perch);
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    for (const perch of watching) settle(perch);
  });
}

function look(perch: SVGSVGElement, mirrored: boolean, x: number, y: number): void {
  const box = perch.getBoundingClientRect();
  // Mirroring was read from the rendered layout, not the class: small screens move some
  // left perches right.
  const pivotX = box.left + box.width * (mirrored ? 1 - PIVOT_X : PIVOT_X);
  const pivotY = box.top + box.height * PIVOT_Y;
  const dx = x - pivotX;
  const dy = y - pivotY;
  if (Math.hypot(dx, dy) > ATTENTION_PX) {
    settle(perch);
    return;
  }
  perch.style.setProperty('--head', `${headAngle(dx, dy, mirrored)}deg`);
  // The tail answers lazily: a small swish toward the side the pointer is on.
  const side = (mirrored ? -dx : dx) / ATTENTION_PX;
  perch.style.setProperty('--tail', `${(side * 6).toFixed(1)}deg`);
}

function settle(perch: SVGSVGElement): void {
  perch.style.setProperty('--head', '0deg');
  perch.style.setProperty('--tail', '0deg');
}

/** Set a custom property, then put it back after `ms`. */
function pulse(perch: SVGSVGElement, prop: string, value: string, ms: number): void {
  perch.style.setProperty(prop, value);
  window.setTimeout(() => {
    perch.style.removeProperty(prop);
  }, ms);
}

function blink(perch: SVGSVGElement): void {
  if (reducedMotion()) return;
  pulse(perch, '--blink', '1', 130);
}

function hop(perch: SVGSVGElement): void {
  if (reducedMotion()) return;
  pulse(perch, '--hop', '-7px', 180);
  pulse(perch, '--wing', '1', 420);
  blink(perch);
}

/** The first time a dragon scrolls into view it stretches its wing once and blinks. */
function greet(perch: SVGSVGElement): void {
  if (reducedMotion() || perch.dataset.greeted) return;
  perch.dataset.greeted = 'true';
  window.setTimeout(() => {
    pulse(perch, '--wing', '0.7', 520);
    window.setTimeout(() => {
      blink(perch);
    }, 380);
  }, 260);
}
