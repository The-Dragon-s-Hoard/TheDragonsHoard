/**
 * Everything that needs Motion's full spring engine. Loaded as a separate chunk after
 * first paint (see main.ts), so the initial script stays small and the hero never waits.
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

export function initMotion(): void {
  initScrollProgress();
  initReveal();
  initPointerEffects();
  initHero();
  initDragons();
  initPipeline();
  initBoard();
  initCircuit();
  initToTop();
}
