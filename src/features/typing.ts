import { reducedMotion } from './env.ts';

const TYPE_MS = 42;
const DELETE_MS = 22;
const HOLD_MS = 2000;
const SWAP_MS = 3200; // reduced motion: whole-phrase swap interval

/**
 * Types the hero "I build …" phrases. The live text is aria-hidden (screen
 * readers get the full list once), the box is pre-sized so nothing shifts,
 * and a pause button satisfies WCAG 2.2.2 for content that keeps moving.
 */
export function initTyping(): void {
  const live = document.querySelector<HTMLElement>('.builds__live');
  const text = live?.querySelector<HTMLElement>('.builds__text');
  const container = document.querySelector<HTMLElement>('.builds');
  const pause = document.querySelector<HTMLButtonElement>('.builds__pause');
  if (!live || !text || !container || !pause) return;

  let phrases: string[] = [];
  try {
    const parsed: unknown = JSON.parse(live.dataset.builds ?? '[]');
    if (Array.isArray(parsed)) phrases = parsed.filter((p): p is string => typeof p === 'string');
  } catch {
    return;
  }
  if (phrases.length < 2) return;

  let index = 0;
  let chars = phrases[0]?.length ?? 0;
  let deleting = false;
  let paused = false;
  let timer: number | undefined;

  const schedule = (ms: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(step, ms);
  };

  function step(): void {
    if (paused || document.hidden) return;

    if (reducedMotion()) {
      index = (index + 1) % phrases.length;
      text!.style.opacity = '0';
      window.setTimeout(() => {
        text!.textContent = phrases[index] ?? '';
        chars = text!.textContent.length;
        text!.style.opacity = '1';
      }, 160);
      schedule(SWAP_MS);
      return;
    }

    const phrase = phrases[index] ?? '';
    if (!deleting && chars >= phrase.length) {
      deleting = true;
      schedule(HOLD_MS);
      return;
    }
    if (deleting && chars <= 0) {
      deleting = false;
      index = (index + 1) % phrases.length;
      schedule(TYPE_MS * 6);
      return;
    }
    chars += deleting ? -1 : 1;
    text!.textContent = phrase.slice(0, chars);
    schedule(deleting ? DELETE_MS : TYPE_MS);
  }

  const setPaused = (value: boolean) => {
    paused = value;
    pause.setAttribute('aria-pressed', String(paused));
    const label = pause.querySelector('.sr-only');
    if (label) label.textContent = paused ? 'Resume animation' : 'Pause animation';
    container.classList.toggle('is-paused', paused);
  };

  text.style.transition = 'opacity 160ms linear';
  pause.hidden = false;
  // Reduced motion: the first phrase rests until the visitor asks for the rotation.
  setPaused(reducedMotion());
  pause.addEventListener('click', () => {
    setPaused(!paused);
    if (!paused) schedule(TYPE_MS);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !paused) schedule(TYPE_MS);
  });

  if (!paused) schedule(HOLD_MS);
}
