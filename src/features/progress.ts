import { animate, scroll } from 'motion';
import { reducedMotion } from './env.ts';

/**
 * Top-of-viewport bar tracking scroll position. A stiff spring smooths jumpy
 * wheel input; reduced motion sets the value directly. Transform-only.
 */
export function initScrollProgress(): void {
  const bar = document.querySelector<HTMLElement>('.scroll-progress__bar');
  if (!bar) return;
  scroll((progress: number) => {
    if (reducedMotion()) {
      bar.style.transform = `scaleX(${progress})`;
      return;
    }
    animate(
      bar,
      { scaleX: progress },
      { type: 'spring', stiffness: 400, damping: 40, restDelta: 0.001 },
    );
  });
}
