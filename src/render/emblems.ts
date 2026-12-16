import { raw, type SafeHtml } from '../lib/html.ts';
import type { Emblem } from '../content/types.ts';

/*
 * Circuit emblems for the capability and approach cards, drawn in the logo's green
 * linework: a glyph in the middle, with traces running out to solder pads at the edge of
 * the tile, like a chip on a board. 56 × 56 viewBox; every drawable path has
 * pathLength="1" so CSS can draw it in (stroke-dashoffset 1 → 0) when the card is
 * revealed, and send a pulse of light along the traces on hover (styles/emblems.css).
 */

interface EmblemArt {
  /** The central glyph. */
  glyph: string[];
  /** Traces from the glyph to the tile edge; each ends at a pad. */
  traces: { d: string; pad: [number, number] }[];
}

const ART: Record<Emblem, EmblemArt> = {
  // Product engineering: a compass. Direction before features.
  compass: {
    glyph: ['M17 28a11 11 0 1 0 22 0a11 11 0 1 0-22 0', 'M28 19.5l3.4 8.5-3.4 8.5-3.4-8.5z'],
    traces: [
      { d: 'M17 28H8V12', pad: [8, 12] },
      { d: 'M39 28h5v14h4', pad: [48, 42] },
      { d: 'M28 17V8h10', pad: [38, 8] },
    ],
  },
  // Frontend architecture: stacked layers. Small pieces, each with one job.
  layers: {
    glyph: ['M28 15l12 6-12 6-12-6z', 'M16 28l12 6 12-6', 'M16 35l12 6 12-6'],
    traces: [
      { d: 'M16 21H7v-9', pad: [7, 12] },
      { d: 'M40 28h8V14', pad: [48, 14] },
      { d: 'M28 41v7H16', pad: [16, 48] },
    ],
  },
  // API and data design: a database. The schema comes first.
  database: {
    glyph: [
      'M17 18a11 4 0 1 0 22 0a11 4 0 1 0-22 0',
      'M17 18v20a11 4 0 0 0 22 0V18',
      'M17 28a11 4 0 0 0 22 0',
    ],
    traces: [
      { d: 'M17 32H8v12', pad: [8, 44] },
      { d: 'M39 23h9V9', pad: [48, 9] },
      { d: 'M28 42v6h12', pad: [40, 48] },
    ],
  },
  // Performance and accessibility: a gauge. Measured, not guessed.
  gauge: {
    glyph: [
      'M15 35a13 13 0 1 1 26 0',
      'M28 35l7-9',
      'M26 35a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
      'M19 26l2 1.4M37 26l-2 1.4M28 22v2.4',
    ],
    traces: [
      { d: 'M15 35H7V20', pad: [7, 20] },
      { d: 'M41 35h7v9', pad: [48, 44] },
      { d: 'M28 22V8h11', pad: [39, 8] },
    ],
  },
  // Discover: a magnifier. Find the real problem first.
  magnifier: {
    glyph: ['M16 25a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M31.5 31.5L40 40'],
    traces: [
      { d: 'M16 25H7V12', pad: [7, 12] },
      { d: 'M40 40v8H28', pad: [28, 48] },
      { d: 'M25 16V8h13', pad: [38, 8] },
    ],
  },
  // Design: a wireframe. Structure before pixels.
  blueprint: {
    glyph: ['M15 17h26v22H15z', 'M15 24h26M23 24v15', 'M27 30h9M27 34h6'],
    traces: [
      { d: 'M15 31H7v13', pad: [7, 44] },
      { d: 'M41 21h7V9', pad: [48, 9] },
      { d: 'M32 39v9h10', pad: [42, 48] },
    ],
  },
  // Build: code brackets. Small, reviewable increments.
  brackets: {
    glyph: ['M22 20l-8 8 8 8', 'M34 20l8 8-8 8', 'M30.5 17l-5 22'],
    traces: [
      { d: 'M14 28H7V14', pad: [7, 14] },
      { d: 'M42 28h6v13', pad: [48, 41] },
      { d: 'M25.5 39v9h12', pad: [37.5, 48] },
    ],
  },
  // Verify: a shield with a check. Tested before it is called done.
  shield: {
    glyph: ['M28 14l11 4v9c0 7-5 12-11 15-6-3-11-8-11-15v-9z', 'M23 28l4 4 7-8'],
    traces: [
      { d: 'M17 24H7V10', pad: [7, 10] },
      { d: 'M39 24h9v18', pad: [48, 42] },
      { d: 'M28 42v6H16', pad: [16, 48] },
    ],
  },
  // Ship: a paper plane. Out the door, and still reachable.
  plane: {
    glyph: ['M14 29l27-13-7 26-8-9z', 'M26 33l15-17'],
    traces: [
      { d: 'M14 29H7V15', pad: [7, 15] },
      { d: 'M34 42v6h12', pad: [46, 48] },
      { d: 'M41 16V8h7', pad: [48, 8] },
    ],
  },
};

/** Emblems in card order, for capabilities and steps that do not name one. */
export const EMBLEM_ORDER: Emblem[] = ['compass', 'layers', 'database', 'gauge'];
export const STEP_EMBLEM_ORDER: Emblem[] = [
  'magnifier',
  'blueprint',
  'brackets',
  'shield',
  'plane',
];

export function emblem(name: Emblem): SafeHtml {
  const { glyph, traces } = ART[name];
  const path = (cls: string, d: string) => `<path class="${cls}" d="${d}" pathLength="1"/>`;
  return raw(`<svg class="emblem" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
  ${traces.map((t) => path('em-trace', t.d)).join('')}
  ${traces.map((t) => path('em-pulse', t.d)).join('')}
  ${glyph.map((d) => path('em-glyph', d)).join('')}
  ${traces.map(({ pad: [x, y] }) => `<circle class="em-pad" cx="${x}" cy="${y}" r="2.4"/>`).join('')}
</svg>`);
}
