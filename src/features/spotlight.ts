import { finePointer } from './env.ts';

/**
 * Pointer-following light. Writes the pointer position into --mx / --my on:
 *  - [data-spot] surfaces (spotlight wash + lit rim, see styles/elevation.css)
 *  - circuit backdrops (the hero's, and each section's .circuit-field), revealed in a pool
 *    around the pointer.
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

  // Circuit backdrops (the hero's, and the faint field behind each section and the
  // footer) are lit in a pool that follows the pointer across their host.
  for (const field of document.querySelectorAll<HTMLElement>('.hero__circuit, .circuit-field')) {
    const host = field.parentElement;
    if (!host) continue;
    let frame = 0;
    host.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || frame) return;
        const { clientX, clientY } = event;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const box = host.getBoundingClientRect();
          field.style.setProperty('--mx', `${Math.round(clientX - box.left)}px`);
          field.style.setProperty('--my', `${Math.round(clientY - box.top)}px`);
        });
      },
      { passive: true },
    );
  }
}
