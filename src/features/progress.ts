import { animate, scroll } from 'motion';
import { finePointer, reducedMotion } from './env.ts';

const SPARK_PX = 8;
const SPRING = { type: 'spring', stiffness: 400, damping: 40, restDelta: 0.001 } as const;

/**
 * Top-of-viewport bar tracking scroll position, with a spark riding its leading edge.
 * With a mouse, a stiff spring smooths jumpy wheel input. Touch scrolling is already
 * smooth, so phones (and reduced motion) set the values directly: no new animation on
 * every scroll frame. Transform and opacity only.
 */
export function initScrollProgress(): void {
  const bar = document.querySelector<HTMLElement>('.scroll-progress__bar');
  const spark = document.querySelector<HTMLElement>('.scroll-progress__spark');
  if (!bar) return;
  scroll((progress: number) => {
    // The spark shows only while there is a bar to lead, and not once it is full.
    spark?.classList.toggle('is-on', progress > 0.005 && progress < 0.995);
    // Travel stays inside the viewport: the spark is 8px wide and starts at the left edge.
    const x = progress * (document.documentElement.clientWidth - SPARK_PX);
    if (reducedMotion() || !finePointer()) {
      bar.style.transform = `scaleX(${progress})`;
      if (spark) spark.style.transform = `translateX(${x}px)`;
      return;
    }
    animate(bar, { scaleX: progress }, SPRING);
    if (spark) animate(spark, { x }, SPRING);
  });
}
