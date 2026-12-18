import { finePointer } from './env.ts';

const FIELDS = '.hero__circuit, .circuit-field';

/**
 * Light that follows the visitor. Writes a position into --mx / --my on:
 *  - [data-spot] surfaces (spotlight wash + lit rim, see styles/elevation.css), mouse only;
 *  - circuit backdrops (the hero's, and each section's .circuit-field), revealed in a pool.
 *    With a mouse the pool follows the pointer. On touch screens, which have no pointer to
 *    follow, it follows the scroll instead: the pool rides down each section at the middle
 *    of the screen, drifting across it, so the board lights up as you read.
 * The light only tracks the visitor, so it is not motion in the reduced-motion sense and
 * stays on.
 */
export function initSpotlight(): void {
  const fields = [...document.querySelectorAll<HTMLElement>(FIELDS)];
  if (!finePointer()) {
    followScroll(fields);
    return;
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-spot]')) {
    // One write per frame at most: the wash and rim are gradients, so every write repaints.
    let frame = 0;
    let x = 0;
    let y = 0;
    el.addEventListener(
      'pointermove',
      (event) => {
        x = event.clientX;
        y = event.clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const box = el.getBoundingClientRect();
          el.style.setProperty('--mx', `${Math.round(x - box.left)}px`);
          el.style.setProperty('--my', `${Math.round(y - box.top)}px`);
        });
      },
      { passive: true },
    );
  }

  for (const field of fields) {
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

/** Touch: each visible field's pool sits at mid-screen and drifts across as you scroll. */
function followScroll(fields: HTMLElement[]): void {
  let frame = 0;
  const update = (): void => {
    frame = 0;
    const mid = window.innerHeight * 0.45;
    fields.forEach((field, i) => {
      const host = field.parentElement;
      if (!host) return;
      const box = host.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const y = mid - box.top;
      const through = Math.min(1, Math.max(0, y / (box.height || 1)));
      // Alternate sides section by section; the pool drifts from that side toward the other.
      const from = i % 2 === 0 ? 0.8 : 0.2;
      const x = from + (1 - 2 * from) * through * 0.6;
      field.style.setProperty('--mx', `${Math.round(box.width * x)}px`);
      field.style.setProperty('--my', `${Math.round(y)}px`);
    });
  };
  const queue = (): void => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  update();
}
