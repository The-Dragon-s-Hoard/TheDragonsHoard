import { animate, hover, press } from 'motion';
import { magneticOffset, tiltFromPointer } from '../lib/motion.ts';
import { richPointer, SPRING_SNAPPY, SPRING_SOFT } from './env.ts';

const TILT_MAX_DEG = 4;
/** Each tilting element carries its own 3D stage, so it works in any layout. */
const TILT_PERSPECTIVE = 1100;
const MAGNET_MAX_PX = 6;

/**
 * Tactile pointer effects, all spring-driven with Motion:
 *  - project and capability cards ([data-tilt]) tilt toward the pointer (max 4°) and lift
 *  - primary CTAs are magnetic (max 6px) and compress when pressed
 *  - the header medallion lifts on hover and presses in
 * Fine pointers only; fully static on touch and under reduced motion.
 */
export function initPointerEffects(): void {
  initCards();
  initMagnets();
  initMedallion();
}

function initCards(): void {
  for (const card of document.querySelectorAll<HTMLElement>('[data-tilt]')) {
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !richPointer()) return;
      const { rotateX, rotateY } = tiltFromPointer(
        event.clientX,
        event.clientY,
        card.getBoundingClientRect(),
        TILT_MAX_DEG,
      );
      animate(
        card,
        { rotateX, rotateY, y: -4, transformPerspective: TILT_PERSPECTIVE },
        // The perspective is a fixed stage, not part of the motion: springing it up from 0
        // made the first hover swoop the card in from an extreme 3D angle.
        { ...SPRING_SOFT, transformPerspective: { duration: 0 } },
      );
    });
    card.addEventListener('pointerleave', () => {
      if (!richPointer()) return;
      animate(card, { rotateX: 0, rotateY: 0, y: 0 }, SPRING_SOFT);
    });
  }
}

function initMagnets(): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
    el.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !richPointer()) return;
      const { x, y } = magneticOffset(
        event.clientX,
        event.clientY,
        el.getBoundingClientRect(),
        0.25,
        MAGNET_MAX_PX,
      );
      animate(el, { x, y }, SPRING_SOFT);
    });
    el.addEventListener('pointerleave', () => {
      if (richPointer()) animate(el, { x: 0, y: 0 }, SPRING_SOFT);
    });
  }

  // Press works for every input type (touch included) — it is feedback, not decoration.
  press('[data-magnetic]', (el) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(el, { scale: 0.96 }, SPRING_SNAPPY);
    return () => {
      animate(el, { scale: 1 }, SPRING_SNAPPY);
    };
  });
}

function initMedallion(): void {
  const brand = document.querySelector<HTMLElement>('.brand');
  const medallion = brand?.querySelector<HTMLElement>('.brand__medallion');
  if (!brand || !medallion) return;

  hover(brand, () => {
    if (!richPointer()) return;
    animate(medallion, { scale: 1.05, rotate: -4, y: -1 }, SPRING_SOFT);
    return () => {
      animate(medallion, { scale: 1, rotate: 0, y: 0 }, SPRING_SOFT);
    };
  });

  press(brand, () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(medallion, { scale: 0.95 }, SPRING_SNAPPY);
    return () => {
      animate(medallion, { scale: 1 }, SPRING_SNAPPY);
    };
  });
}
