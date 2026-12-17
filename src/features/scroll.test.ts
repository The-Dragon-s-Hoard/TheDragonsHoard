import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scrollSurely } from './scroll.ts';

/**
 * scrollSurely runs in the browser; here it gets a fake window: a scroll position the test
 * moves, a clock, and animation frames the test advances one at a time.
 */
let now = 0;
let frames: FrameRequestCallback[] = [];
let listeners: Map<string, () => void>;
const win = { scrollY: 0, addEventListener: vi.fn(), matchMedia: vi.fn() };

/** Advance one frame, `ms` after the last, with the page at scroll position `y`. */
function frame(ms: number, y = win.scrollY): void {
  now += ms;
  win.scrollY = y;
  const due = frames;
  frames = [];
  for (const cb of due) cb(now);
}

beforeEach(() => {
  now = 0;
  frames = [];
  listeners = new Map();
  win.scrollY = 0;
  win.addEventListener.mockImplementation((type: string, cb: () => void) => {
    listeners.set(type, cb);
  });
  win.matchMedia.mockReturnValue({ matches: false }); // motion welcome
  vi.stubGlobal('window', win);
  vi.stubGlobal('performance', { now: () => now });
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('scrollSurely', () => {
  it('starts smoothly and finishes instantly when the scroll stalls short', () => {
    const scroll = vi.fn();
    scrollSurely(scroll);
    expect(scroll).toHaveBeenLastCalledWith('smooth');
    frame(16, 200);
    frame(16, 400); // moving
    frame(100, 400);
    frame(100, 400); // still for 200ms: abandoned
    expect(scroll).toHaveBeenLastCalledWith('instant');
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  it('finishes the trip when the watch runs out while the page is still short', () => {
    // A busy browser: the smooth scroll creeps on, never still long enough to count as a
    // stall, and has not arrived when the watch ends. The trip must still be finished.
    const scroll = vi.fn();
    scrollSurely(scroll);
    let y = 0;
    for (let t = 0; t < 4200; t += 150) frame(150, (y += 10));
    expect(scroll).toHaveBeenLastCalledWith('instant');
    expect(scroll).toHaveBeenCalledTimes(2);
    // …and then it stops watching.
    expect(frames).toHaveLength(0);
  });

  it('never fights the visitor: a tap or key ends the watch without a jump', () => {
    const scroll = vi.fn();
    scrollSurely(scroll);
    frame(16, 100);
    listeners.get('touchstart')?.();
    for (let t = 0; t < 5000; t += 100) frame(100, 100);
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it('goes straight there under reduced motion', () => {
    win.matchMedia.mockReturnValue({ matches: true });
    const scroll = vi.fn();
    scrollSurely(scroll);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll).toHaveBeenLastCalledWith('instant');
  });
});
