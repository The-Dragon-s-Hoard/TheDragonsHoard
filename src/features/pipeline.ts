import { scroll } from 'motion';

/**
 * The Approach pipeline (render/sections.ts → renderApproach, styles in sections.css).
 *
 * As the section scrolls through the viewport, a current runs down the bus trace (--p,
 * 0 → 1) and each step lights up (.is-lit) once the current reaches its node. The bus is
 * placed to run exactly from the first node to the last. Positions come from offsetTop,
 * so the reveal and tilt transforms never skew them. Scrolling drives everything, so
 * nothing moves on its own; under reduced motion the steps light without transitions.
 */
export function initPipeline(): void {
  const pipe = document.querySelector<HTMLElement>('[data-pipeline]');
  if (!pipe) return;
  const steps = [...pipe.querySelectorAll<HTMLElement>('[data-step]')];
  const nodes = steps.map((s) => s.querySelector<HTMLElement>('.step__node'));
  // The current and its spark read --p; setting it on the bus alone keeps each scroll
  // frame from restyling every card in the section.
  const bus = pipe.querySelector<HTMLElement>('.pipeline__bus') ?? pipe;
  if (steps.length === 0 || nodes.some((n) => !n)) return;

  /** Where each node sits along the bus, 0 (first) → 1 (last). */
  let stops: number[] = [];
  let progress = 0;

  const light = (): void => {
    if (stops.length === 0) return; // not measured yet
    steps.forEach((step, i) => {
      step.classList.toggle('is-lit', progress >= (stops[i] ?? 0) - 0.002);
    });
  };

  const measure = (): void => {
    // A node is centred on its own top offset (it is translated up by half its height).
    const ys = steps.map((step, i) => step.offsetTop + (nodes[i]?.offsetTop ?? 0));
    const first = ys[0] ?? 0;
    const span = (ys[ys.length - 1] ?? first) - first || 1;
    pipe.style.setProperty('--bus-top', `${first}px`);
    pipe.style.setProperty('--bus-height', `${span}px`);
    stops = ys.map((y) => (y - first) / span);
    light();
  };

  // The observer's first call measures, once the browser has laid the page out anyway:
  // measuring here would force an extra full layout while the page is still starting up.
  new ResizeObserver(measure).observe(pipe);

  // The current enters as the pipeline's top passes 70% down the viewport and reaches the
  // last step as the pipeline's bottom passes 55%.
  scroll(
    (p: number) => {
      progress = p;
      bus.style.setProperty('--p', p.toFixed(4));
      light();
    },
    { target: pipe, offset: ['start 0.7', 'end 0.55'] },
  );
}
