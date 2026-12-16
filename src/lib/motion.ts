/** Pure geometry helpers for pointer-driven effects. No DOM access. */

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Rotation that tilts a card toward the pointer.
 * Returns degrees; `rotateX` is positive when the pointer is near the top edge.
 */
export function tiltFromPointer(
  x: number,
  y: number,
  box: Box,
  maxDeg = 4,
): { rotateX: number; rotateY: number } {
  if (box.width <= 0 || box.height <= 0) return { rotateX: 0, rotateY: 0 };
  const nx = clamp((x - box.left) / box.width, 0, 1) * 2 - 1; // -1 … 1
  const ny = clamp((y - box.top) / box.height, 0, 1) * 2 - 1;
  return { rotateX: round(-ny * maxDeg), rotateY: round(nx * maxDeg) };
}

/** Offset that pulls an element toward the pointer, capped at `maxPx` in each axis. */
export function magneticOffset(
  x: number,
  y: number,
  box: Box,
  strength = 0.3,
  maxPx = 8,
): { x: number; y: number } {
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  return {
    x: round(clamp(dx * strength, -maxPx, maxPx)),
    y: round(clamp(dy * strength, -maxPx, maxPx)),
  };
}

/** Fraction (0–1) of the document scrolled. */
export function scrollProgress(scrollTop: number, scrollHeight: number, viewport: number): number {
  const max = scrollHeight - viewport;
  if (max <= 0) return 0;
  return clamp(scrollTop / max, 0, 1);
}

/** Delay in ms for the nth element revealed in one batch. */
export function staggerDelay(index: number, stepMs = 60, maxMs = 480): number {
  return Math.min(Math.max(0, index) * stepMs, maxMs);
}

function round(n: number): number {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

/** Limits for a perched dragon's head turn, in degrees (positive raises the snout). */
export const HEAD_UP_MAX = 24;
export const HEAD_DOWN_MAX = -30;

/**
 * Angle that turns a left-facing dragon's head toward a point (dx, dy) away from its
 * neck pivot, in screen pixels. Mirrored dragons face right, so dx is flipped. When the
 * point is behind the dragon it cranes rather than spinning its head around.
 */
export function headAngle(dx: number, dy: number, mirrored: boolean): number {
  const ahead = mirrored ? dx : -dx; // distance in the direction the snout points
  const deg = (Math.atan2(-dy, Math.max(ahead, 80)) * 180) / Math.PI;
  return round(clamp(deg, HEAD_DOWN_MAX, HEAD_UP_MAX));
}
