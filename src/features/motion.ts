/**
 * Everything that needs Motion's full spring engine. Loaded as a separate chunk after
 * first paint (see main.ts), so the initial script stays small and the hero never waits.
 *
 * Each feature starts in a task of its own, yielding to the browser in between, so a slow
 * phone can still answer a tap while they set up (one long task would block it).
 */
import { initDragons } from './dragons.ts';
import { initHero } from './hero.ts';
import { initBoard } from './board.ts';
import { initCircuit } from './circuit.ts';
import { initPipeline } from './pipeline.ts';
import { initPointerEffects } from './pointer.ts';
import { initScrollProgress } from './progress.ts';
import { initReveal } from './reveal.ts';
import { initToTop } from './to-top.ts';

const FEATURES: (() => void)[] = [
  initReveal,
  initHero,
  initScrollProgress,
  initPointerEffects,
  initDragons,
  initPipeline,
  initBoard,
  initCircuit,
  initToTop,
];

/** Let the browser handle input and render before the next piece of work. */
function yieldToBrowser(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0));
}

export async function initMotion(): Promise<void> {
  for (const init of FEATURES) {
    init();
    await yieldToBrowser();
  }
}
