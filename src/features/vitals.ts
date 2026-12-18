import { vitalsEvents } from '../lib/vitals.ts';

interface GoatCounter {
  count: (event: { path: string; title: string; event: boolean }) => void;
}

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

/**
 * Real-visitor Web Vitals, sent to the site's existing cookie-free visit counter
 * (GoatCounter) as bucketed events when the visitor leaves the page. No identifiers and
 * no raw times are sent: only good / needs-improvement / poor ratings for LCP, CLS and INP.
 * All observers are buffered, so they still see entries from before this ran. The counter
 * ignores localhost, and nothing is sent when its script is blocked or has not loaded.
 */
export function initVitals(): void {
  if (typeof PerformanceObserver === 'undefined') return;

  let lcpMs: number | undefined;
  let cls = 0;
  let inpMs: number | undefined;

  const observe = (
    options: PerformanceObserverInit & { durationThreshold?: number },
    handle: (entries: PerformanceEntry[]) => void,
  ): void => {
    try {
      const observer = new PerformanceObserver((list) => handle(list.getEntries()));
      observer.observe(options);
    } catch {
      // Entry type not supported by this browser: that metric is simply left out.
    }
  };

  observe({ type: 'largest-contentful-paint', buffered: true }, (entries) => {
    for (const entry of entries) lcpMs = Math.max(lcpMs ?? 0, entry.startTime);
  });
  observe({ type: 'layout-shift', buffered: true }, (entries) => {
    for (const entry of entries) {
      const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
      if (!shift.hadRecentInput && typeof shift.value === 'number') cls += shift.value;
    }
  });
  // Interactions under 16ms are not reported; any reported one is the visitor's worst so far.
  observe({ type: 'event', buffered: true, durationThreshold: 16 }, (entries) => {
    for (const entry of entries) inpMs = Math.max(inpMs ?? 0, entry.duration);
  });

  let sent = false;
  const send = (): void => {
    if (sent) return;
    sent = true;
    const counter = window.goatcounter;
    if (!counter || typeof counter.count !== 'function') return;
    for (const event of vitalsEvents({ lcpMs, cls, inpMs })) {
      try {
        counter.count({ ...event, event: true });
      } catch {
        // The counter is optional; never break the page.
      }
    }
  };

  window.addEventListener('pagehide', send, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) send();
  });
}
