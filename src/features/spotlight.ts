import { finePointer } from './env.ts';

/**
 * Pointer-following light. Writes the pointer position into --mx / --my on:
 *  - [data-spot] surfaces (spotlight wash + lit rim, see styles/elevation.css)
 *  - the hero's circuit backdrop, which is revealed in a pool around the pointer.
 * Mouse and trackpad only; touch keeps the resting positions set in CSS. The light only
 * tracks the pointer, so it is not motion in the reduced-motion sense and stays on.
 */
export function initSpotlight(): void {
  if (!finePointer()) return;

  for (const el of document.querySelectorAll<HTMLElement>('[data-spot]')) {
    el.addEventListener(
      'pointermove',
      (event) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${Math.round(event.clientX - box.left)}px`);
        el.style.setProperty('--my', `${Math.round(event.clientY - box.top)}px`);
      },
      { passive: true },
    );
  }

  const hero = document.querySelector<HTMLElement>('.hero');
  const circuit = hero?.querySelector<HTMLElement>('.hero__circuit');
  if (!hero || !circuit) return;
  let frame = 0;
  hero.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || frame) return;
      const { clientX, clientY } = event;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = hero.getBoundingClientRect();
        circuit.style.setProperty('--mx', `${Math.round(clientX - box.left)}px`);
        circuit.style.setProperty('--my', `${Math.round(clientY - box.top)}px`);
      });
    },
    { passive: true },
  );
}
