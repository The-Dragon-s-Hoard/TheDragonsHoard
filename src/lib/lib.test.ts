import { describe, expect, it } from 'vitest';
import { escapeHtml, html, raw } from './html.ts';
import {
  buildMailto,
  isSpam,
  MESSAGE_MIN,
  plainMessage,
  validateContact,
  type ContactFields,
} from './contact.ts';
import {
  clamp,
  HEAD_DOWN_MAX,
  HEAD_UP_MAX,
  headAngle,
  magneticOffset,
  scrollProgress,
  staggerDelay,
  tiltFromPointer,
} from './motion.ts';
import { nextTheme, parseTheme, resolveTheme } from './theme.ts';
import { rateCls, rateInp, rateLcp, vitalsEvents } from './vitals.ts';

describe('html', () => {
  it('escapes interpolated strings', () => {
    expect(html`<p>${'<script>"x" & \'y\'</script>'}</p>`.value).toBe(
      '<p>&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;</p>',
    );
  });

  it('nests SafeHtml and arrays without double-escaping', () => {
    const items = ['a&b', 'c'].map((t) => html`<li>${t}</li>`);
    expect(html`<ul>${items}</ul>`.value).toBe('<ul><li>a&amp;b</li><li>c</li></ul>');
  });

  it('drops null, undefined and false; prints numbers', () => {
    expect(html`${null}${undefined}${false}${0}${'x'}`.value).toBe('0x');
  });

  it('passes raw() through untouched', () => {
    expect(html`${raw('<b>ok</b>')}`.value).toBe('<b>ok</b>');
  });

  it('refuses to stringify objects silently', () => {
    expect(() => html`${{}}`).toThrow(TypeError);
  });

  it('escapeHtml handles all five special characters', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
  });
});

const valid: ContactFields = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  projectType: 'New product or MVP',
  message: 'I need a scheduling tool for a small clinic.',
  website: '',
};

describe('validateContact', () => {
  it('accepts a complete message', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it('reports each missing field with a specific message', () => {
    const errors = validateContact({ ...valid, name: ' ', email: '', message: '' });
    expect(errors.name).toMatch(/name/i);
    expect(errors.email).toMatch(/email/i);
    expect(errors.message).toBeTruthy();
  });

  it('rejects malformed email and too-short messages', () => {
    const errors = validateContact({ ...valid, email: 'ada@', message: 'hi' });
    expect(errors.email).toMatch(/name@example\.com/);
    expect(errors.message).toContain(String(MESSAGE_MIN));
  });

  it('treats a filled honeypot as spam', () => {
    expect(isSpam({ website: '' })).toBe(false);
    expect(isSpam({ website: 'http://spam.example' })).toBe(true);
  });
});

describe('buildMailto', () => {
  it('builds an encoded mailto URL with subject and body', () => {
    const url = buildMailto('me@example.com', valid, 'Project inquiry');
    expect(url.startsWith('mailto:me@example.com?subject=')).toBe(true);
    const params = new URLSearchParams(url.slice(url.indexOf('?') + 1));
    expect(params.get('subject')).toBe('Project inquiry — New product or MVP — Ada Lovelace');
    const body = params.get('body') ?? '';
    expect(body).toContain('I need a scheduling tool for a small clinic.');
    expect(body).toContain('Email: ada@example.com');
    expect(body).toContain('Project type: New product or MVP');
  });

  it('omits the project type when none is chosen', () => {
    const url = buildMailto('me@example.com', { ...valid, projectType: '' }, 'Hello');
    const params = new URLSearchParams(url.slice(url.indexOf('?') + 1));
    expect(params.get('subject')).toBe('Hello — Ada Lovelace');
    expect(params.get('body')).not.toContain('Project type');
  });

  it('encodes characters that would break the URL', () => {
    const url = buildMailto('me@example.com', { ...valid, message: 'a&b=c?d #e\nnew line' }, 'X');
    expect(url).not.toMatch(/[ \n#]/);
    expect(url.split('&')).toHaveLength(2); // only the subject/body separator
  });

  it('builds a plain-text draft with the same subject and body', () => {
    const text = plainMessage(valid, 'Project inquiry');
    const [subject, ...rest] = text.split('\r\n\r\n');
    const body = rest.join('\r\n\r\n');
    expect(subject).toBe('Subject: Project inquiry — New product or MVP — Ada Lovelace');
    expect(body).toContain('I need a scheduling tool for a small clinic.');
    expect(body).toContain('Name: Ada Lovelace');
    expect(body).toContain('Email: ada@example.com');
    expect(body).toContain('Project type: New product or MVP');
  });
});

describe('motion helpers', () => {
  const box = { left: 100, top: 100, width: 200, height: 100 };

  it('clamps', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
  });

  it('tilts toward the pointer and never exceeds the max', () => {
    expect(tiltFromPointer(200, 150, box)).toEqual({ rotateX: 0, rotateY: 0 });
    expect(tiltFromPointer(300, 100, box, 4)).toEqual({ rotateX: 4, rotateY: 4 });
    expect(tiltFromPointer(100, 200, box, 4)).toEqual({ rotateX: -4, rotateY: -4 });
    const far = tiltFromPointer(9999, -9999, box, 4);
    expect(Math.abs(far.rotateX)).toBeLessThanOrEqual(4);
    expect(Math.abs(far.rotateY)).toBeLessThanOrEqual(4);
  });

  it('returns no tilt for an empty box', () => {
    expect(tiltFromPointer(1, 1, { left: 0, top: 0, width: 0, height: 0 })).toEqual({
      rotateX: 0,
      rotateY: 0,
    });
  });

  it('caps magnetic displacement', () => {
    expect(magneticOffset(200, 150, box)).toEqual({ x: 0, y: 0 });
    expect(magneticOffset(210, 150, box, 0.3, 8)).toEqual({ x: 3, y: 0 });
    expect(magneticOffset(10_000, -10_000, box, 0.3, 8)).toEqual({ x: 8, y: -8 });
  });

  it('computes scroll progress safely', () => {
    expect(scrollProgress(0, 2000, 1000)).toBe(0);
    expect(scrollProgress(500, 2000, 1000)).toBe(0.5);
    expect(scrollProgress(5000, 2000, 1000)).toBe(1);
    expect(scrollProgress(0, 800, 1000)).toBe(0);
  });

  it('staggers reveals by 60ms with a ceiling', () => {
    expect([0, 1, 2].map((i) => staggerDelay(i))).toEqual([0, 60, 120]);
    expect(staggerDelay(100)).toBe(480);
    expect(staggerDelay(-3)).toBe(0);
  });
});

describe('theme', () => {
  it('prefers a stored choice, then the OS, then dark', () => {
    expect(resolveTheme('light', false)).toBe('light');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme(null, true)).toBe('light');
    expect(resolveTheme('garbage', false)).toBe('dark');
  });

  it('parses and toggles', () => {
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme(1)).toBeNull();
    expect(nextTheme('dark')).toBe('light');
    expect(nextTheme('light')).toBe('dark');
  });
});

describe('web vitals ratings', () => {
  it('uses the Core Web Vitals thresholds', () => {
    expect([rateLcp(0), rateLcp(2500), rateLcp(2501), rateLcp(4000), rateLcp(4001)]).toEqual([
      'good',
      'good',
      'needs-improvement',
      'needs-improvement',
      'poor',
    ]);
    expect([rateCls(0), rateCls(0.1), rateCls(0.11), rateCls(0.25), rateCls(0.26)]).toEqual([
      'good',
      'good',
      'needs-improvement',
      'needs-improvement',
      'poor',
    ]);
    expect([rateInp(0), rateInp(200), rateInp(201), rateInp(500), rateInp(501)]).toEqual([
      'good',
      'good',
      'needs-improvement',
      'needs-improvement',
      'poor',
    ]);
  });

  it('turns readings into fixed counter buckets and leaves out metrics the browser lacked', () => {
    expect(vitalsEvents({ lcpMs: 1800, cls: 0.02, inpMs: 120 })).toEqual([
      { path: 'perf/lcp/good', title: 'LCP: good' },
      { path: 'perf/cls/good', title: 'CLS: good' },
      { path: 'perf/inp/good', title: 'INP: good' },
    ]);
    expect(vitalsEvents({ cls: 0.4 })).toEqual([{ path: 'perf/cls/poor', title: 'CLS: poor' }]);
  });
});

describe('headAngle', () => {
  it('looks level at a point straight ahead', () => {
    expect(headAngle(-200, 0, false)).toBe(0);
    expect(headAngle(200, 0, true)).toBe(0);
  });

  it('raises the snout toward a point above and lowers it toward one below', () => {
    expect(headAngle(-200, -100, false)).toBeGreaterThan(0);
    expect(headAngle(-200, 100, false)).toBeLessThan(0);
    expect(headAngle(200, -100, true)).toBeGreaterThan(0);
  });

  it('mirrors: a mirrored dragon sees the mirrored point the same way', () => {
    expect(headAngle(300, -60, true)).toBe(headAngle(-300, -60, false));
  });

  it('stays within the neck limits, even for points behind the dragon', () => {
    for (const [dx, dy] of [
      [0, -5000],
      [0, 5000],
      [900, -900],
      [900, 900],
    ] as const) {
      const a = headAngle(dx, dy, false);
      expect(a).toBeLessThanOrEqual(HEAD_UP_MAX);
      expect(a).toBeGreaterThanOrEqual(HEAD_DOWN_MAX);
    }
  });
});
