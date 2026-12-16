import { raw, type SafeHtml } from '../lib/html.ts';

/*
 * Hand-built vector dragons in the logo's language: dark scaled body, circuit-green
 * linework, glowing nodes. Every moving part is its own group so CSS custom
 * properties (set by features/dragons.ts) can drive it:
 *
 *   --head   head rotation (pointer tracking)      .dr-head
 *   --wing   wing unfurl (0 → 1)                   .dr-wing
 *   --blink  eyelid (0 open → 1 closed)            .dr-eye
 *
 * All dragons are decorative (aria-hidden) — they never carry information.
 */

export type Corner = 'left' | 'right';

/**
 * A dragon perched on a card's top edge, claws hooked over it and tail draped down
 * the outside. Drawn facing left in a 164×162 box; the perch line is y = 96.
 * `corner: 'left'` mirrors it so it sits on the top-left corner facing right.
 */
export function perchedDragon(corner: Corner, id: string): SafeHtml {
  const g = `dr-grad-${id}`;
  return raw(`<svg class="perch perch--${corner}" viewBox="0 0 164 162" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--dragon-hi)"/>
      <stop offset="1" stop-color="var(--dragon-lo)"/>
    </linearGradient>
  </defs>
  <g class="perch__body-group">
    <!-- tail: drapes over the corner and down the card's side -->
    <g class="dr-tail-group">
      <path class="dr-tail" d="M122 90 C138 88 146 94 145 106 C144 120 136 128 139 140 C141 147 147 150 151 152"
        fill="none" stroke="url(#${g})" stroke-width="6.5" stroke-linecap="round"/>
      <path class="dr-line" d="M122 90 C138 88 146 94 145 106 C144 120 136 128 139 140 C141 147 147 150 151 152" fill="none" stroke-width="1.2" stroke-dasharray="2 5"/>
      <path class="dr-fill" d="M150 151 L160 146 L158 158 Z"/>
      <circle class="dr-node" cx="145" cy="106" r="1.8"/>
    </g>

    <!-- wing (folded at rest, unfurls on hover); pivot at the shoulder -->
    <g class="dr-wing">
      <path class="dr-membrane" d="M98 68 L116 16 L123 30 L133 20 L135 40 L147 37 L138 60 L120 72 Z"/>
      <path class="dr-line" d="M98 68 L116 16 M98 68 L133 20 M98 68 L147 37 M98 68 L138 60" fill="none" stroke-width="1.4"/>
      <circle class="dr-node" cx="116" cy="16" r="2.2"/>
      <circle class="dr-node" cx="133" cy="20" r="2.2"/>
      <circle class="dr-node" cx="147" cy="37" r="2.2"/>
    </g>

    <!-- body and haunch -->
    <path class="dr-fill" fill="url(#${g})" d="M74 96 C71 82 77 70 91 65 C106 60 122 66 129 77 C134 85 132 92 128 96 Z"/>
    <path class="dr-line" d="M84 92 C86 82 92 75 101 72 M96 94 C99 86 104 81 112 79" fill="none" stroke-width="1"/>
    <path class="dr-fill" fill="url(#${g})" d="M110 96 C108 85 114 77 124 78 C131 79 134 88 131 96 Z"/>
    <path class="dr-claw" d="M112 96 q1 5 5 6 M119 96 q1 5 5 6 M126 96 q1 5 4 6" fill="none" stroke-width="2.2" stroke-linecap="round"/>

    <!-- spines along the back -->
    <path class="dr-fill" d="M100 63 L104 55 L107 63 Z M110 63 L115 56 L117 65 Z M119 67 L125 61 L125 71 Z"/>

    <!-- front leg gripping the edge -->
    <path class="dr-fill" fill="url(#${g})" d="M80 72 C76 80 76 89 78 96 L88 96 C87 88 88 81 91 75 Z"/>
    <path class="dr-claw" d="M77 96 q1 5 5 6 M83 96 q1 5 5 6 M89 96 q0 5 4 6" fill="none" stroke-width="2.2" stroke-linecap="round"/>

    <!-- neck -->
    <path class="dr-fill" fill="url(#${g})" d="M78 76 C73 65 66 57 56 53 L62 42 C73 46 85 55 93 67 Z"/>
    <path class="dr-fill" d="M70 50 L72 42 L76 51 Z M78 56 L82 49 L84 59 Z"/>

    <!-- head; pivots where it meets the neck -->
    <g class="dr-head">
      <path class="dr-fill" fill="url(#${g})" d="M62 40 L47 35 L31 40 L21 48 L24 52 L33 53 L46 56 L60 56 Z"/>
      <path class="dr-line" d="M24 52 L40 51 L52 53" fill="none" stroke-width="1.2"/>
      <path class="dr-horn" d="M56 39 L72 22 L64 42 Z M49 37 L60 21 L56 39 Z"/>
      <path class="dr-line" d="M37 41 L50 39" fill="none" stroke-width="1.6" stroke-linecap="round"/>
      <g class="dr-eye"><ellipse cx="45" cy="44" rx="2.6" ry="2.2"/></g>
      <circle class="dr-nostril" cx="25.5" cy="47" r="1"/>
    </g>
  </g>
</svg>`);
}

/**
 * Ouroboros: a dragon circling to bite its own tail. Used as a loading spinner and,
 * with `progress`, as a scroll-progress ring where the body grows around the circle.
 * Drawn in a 64×64 box around a ring of radius 24.
 */
export function ouroboros(mode: 'spin' | 'progress', id: string): SafeHtml {
  const g = `ob-grad-${id}`;
  return raw(`<svg class="ouroboros ouroboros--${mode}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="var(--color-accent-hover)"/>
      <stop offset="1" stop-color="var(--color-accent)"/>
    </linearGradient>
  </defs>
  <circle class="ob-track" cx="32" cy="32" r="24" fill="none" stroke-width="2"/>
  <g class="ob-rotor">
    <!-- body: an arc starting at 12 o'clock (rotated -90°) running clockwise -->
    <circle class="ob-body" cx="32" cy="32" r="24" fill="none" stroke="url(#${g})"
      stroke-width="5.5" stroke-linecap="round" pathLength="100" transform="rotate(-90 32 32)"/>
    <circle class="ob-scales" cx="32" cy="32" r="24" fill="none" stroke-width="1.4"
      stroke-dasharray="1.2 3.2" pathLength="100" transform="rotate(-90 32 32)"/>
    <!-- tail spade, fixed at 12 o'clock -->
    <path class="ob-tail" d="M32 8 L26.5 4 L27 12 Z"/>
    <!-- head rides the leading end of the body -->
    <g class="ob-head">
      <path d="M22 3.2 L29 4 L34.5 7.4 L35 8.6 L29 11.6 L22 12.8 Z"/>
      <path class="ob-horn" d="M23 3.6 L19.5 -0.5 L26 3.6 Z"/>
      <circle class="ob-eye" cx="28.5" cy="6.6" r="1.1"/>
    </g>
  </g>
</svg>`);
}
