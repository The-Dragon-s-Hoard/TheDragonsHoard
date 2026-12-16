/**
 * Checks WCAG 2.2 AA contrast for the token pairs the site actually uses,
 * in both themes, straight from tokens.css. Change a color → this test tells
 * you if it is still readable.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

type Theme = 'light' | 'dark';

function token(name: string, theme: Theme): string {
  const match = new RegExp(
    `--${name}:\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)`,
    'i',
  ).exec(css);
  if (!match?.[1] || !match[2]) throw new Error(`token --${name} is not a hex light-dark() pair`);
  return theme === 'light' ? match[1] : match[2];
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]
const TEXT = 4.5;
const UI = 3; // non-text: borders of inputs, focus rings, large text
const pairs: [string, string, number][] = [
  ['color-text', 'color-bg', TEXT],
  ['color-text', 'color-surface', TEXT],
  ['color-text', 'color-surface-2', TEXT],
  ['color-text-muted', 'color-bg', TEXT],
  ['color-text-muted', 'color-surface', TEXT],
  ['color-text-muted', 'color-surface-2', TEXT],
  ['color-accent', 'color-bg', TEXT],
  ['color-accent', 'color-surface', TEXT],
  ['color-on-accent', 'color-accent', TEXT],
  ['color-on-accent', 'color-accent-hover', TEXT],
  ['color-success', 'color-bg', TEXT],
  ['color-success', 'color-surface', TEXT],
  ['color-danger', 'color-bg', TEXT],
  ['color-danger', 'color-surface', TEXT],
  ['color-todo', 'color-bg', TEXT],
  ['color-todo', 'color-surface', TEXT],
  ['color-focus', 'color-bg', UI],
  ['color-focus', 'color-surface', UI],
  ['color-border-strong', 'color-bg', UI],
  ['color-border-strong', 'color-surface', UI],
];

describe.each<Theme>(['dark', 'light'])('%s theme contrast (WCAG 2.2 AA)', (theme) => {
  it.each(pairs)('%s on %s ≥ %d:1', (fg, bg, min) => {
    const ratio = contrast(token(fg, theme), token(bg, theme));
    expect(ratio, `${fg} on ${bg}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
  });
});
