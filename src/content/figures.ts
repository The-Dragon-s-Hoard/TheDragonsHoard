import recorded from './veldrune-figures.json' with { type: 'json' };

/**
 * Figures measured from the Veldrune repository by scripts/veldrune-figures.ts, which
 * runs before every build. Copy quotes them through the helpers below, so the site's
 * numbers follow the repository instead of being typed in by hand.
 */
export interface VeldruneFigures {
  /** Date (YYYY-MM-DD) the figures last changed. */
  measuredAt: string;
  commits: number;
  /** Date (YYYY-MM-DD) of the first commit. */
  firstCommit: string;
  /** `it(` / `test(` calls in the unit-test files. */
  tests: number;
  testFiles: number;
  migrations: number;
  edgeFunctions: number;
  featureAreas: number;
}

export const veldrune: VeldruneFigures = recorded;

/** Round down to a step, for "more than N" copy that never overstates: 366 → 350. */
export function floorTo(value: number, step: number): number {
  return Math.floor(value / step) * step;
}

/** The largest step multiple strictly below a value, for "more than N": 366 → 350, 350 → 300. */
export function moreThan(value: number, step: number): number {
  return floorTo(value - 1, step);
}

/** "November 2026" from a YYYY-MM-DD date. */
export function monthYear(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
