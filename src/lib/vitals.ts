/**
 * Web Vitals ratings and the bucketed event paths sent to the visit counter
 * (features/vitals.ts). Pure functions, so they can be unit-tested without a browser.
 *
 * Thresholds are the official Core Web Vitals ones: good / needs improvement / poor.
 * Buckets are used instead of raw numbers so the counter only ever sees a few fixed paths.
 */
export type Rating = 'good' | 'needs-improvement' | 'poor';

export interface Vitals {
  /** Largest Contentful Paint in milliseconds; omitted when the browser does not report it. */
  lcpMs?: number | undefined;
  /** Cumulative Layout Shift, unitless. */
  cls: number;
  /** Longest interaction duration in milliseconds; omitted when there was no interaction. */
  inpMs?: number | undefined;
}

export interface VitalsEvent {
  path: string;
  title: string;
}

export function rateLcp(ms: number): Rating {
  return ms <= 2500 ? 'good' : ms <= 4000 ? 'needs-improvement' : 'poor';
}

export function rateCls(value: number): Rating {
  return value <= 0.1 ? 'good' : value <= 0.25 ? 'needs-improvement' : 'poor';
}

export function rateInp(ms: number): Rating {
  return ms <= 200 ? 'good' : ms <= 500 ? 'needs-improvement' : 'poor';
}

/** One counter event per measured vitals rating, e.g. { path: 'perf/lcp/good', title: 'LCP: good' }. */
export function vitalsEvents(vitals: Vitals): VitalsEvent[] {
  const events: VitalsEvent[] = [];
  if (vitals.lcpMs !== undefined) {
    const rating = rateLcp(vitals.lcpMs);
    events.push({ path: `perf/lcp/${rating}`, title: `LCP: ${rating}` });
  }
  const clsRating = rateCls(vitals.cls);
  events.push({ path: `perf/cls/${clsRating}`, title: `CLS: ${clsRating}` });
  if (vitals.inpMs !== undefined) {
    const rating = rateInp(vitals.inpMs);
    events.push({ path: `perf/inp/${rating}`, title: `INP: ${rating}` });
  }
  return events;
}
