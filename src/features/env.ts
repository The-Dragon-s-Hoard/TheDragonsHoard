/** Live media-query helpers and shared Motion presets. */
export const reducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const finePointer = (): boolean =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Pointer-driven effects only for a mouse/trackpad and only when motion is welcome. */
export const richPointer = (): boolean => finePointer() && !reducedMotion();

/** Matches --ease-out in tokens.css. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Springs: snappy for direct manipulation, soft for things that follow the pointer. */
export const SPRING_SNAPPY = { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 } as const;
export const SPRING_SOFT = { type: 'spring', stiffness: 170, damping: 22, mass: 0.8 } as const;
