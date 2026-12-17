import { scroll } from 'motion';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PAD_R = 6;
const SPARK_R = 4;

type Point = [x: number, y: number];

interface Tap {
  /** Where the tap meets the bus. */
  at: Point;
  /** The x of the card edge it runs to, or null when the pad sits on the card itself. */
  to: number | null;
}

/**
 * The Capabilities board (render/sections.ts → renderCapabilities, styles in circuit.css).
 *
 * Draws a bus trace through the gaps of the bento (straight down a gap, jogging across the
 * row gap where the gaps don't line up) with a pad and a short trace tapping into each card.
 * On a single column the bus runs down the left, as the Approach pipeline does on phones.
 * As the section scrolls past, a current runs along the bus (stroke-dashoffset, a spark
 * moved by transform: paint only, no layout shift) and each card lights (.is-lit) as the
 * current reaches its tap. Scrolling drives everything; nothing moves on its own.
 */
export function initBoard(): void {
  const board = document.querySelector<HTMLElement>('[data-board]');
  const svg = board?.querySelector<SVGSVGElement>('.board__bus');
  if (!board || !svg) return;
  const cards = [...board.querySelectorAll<HTMLElement>('.pillar')];
  if (cards.length === 0) return;

  let points: Point[] = [];
  let total = 1;
  let stops: number[] = [];
  let taps: SVGGElement[] = [];
  let current: SVGPathElement | null = null;
  let spark: SVGCircleElement | null = null;
  let progress = 0;

  const paint = (): void => {
    current?.style.setProperty('stroke-dashoffset', String(1 - progress));
    if (spark) {
      const [x, y] = pointAt(points, progress * total);
      spark.setAttribute('transform', `translate(${x} ${y})`);
      // Hidden before the current starts and once it has arrived.
      spark.style.opacity = String(Math.min(1, progress * 40, (1 - progress) * 40));
    }
    taps.forEach((tap, i) => {
      const lit = progress >= (stops[i] ?? 0) - 0.002;
      tap.classList.toggle('is-lit', lit);
      cards[i]?.classList.toggle('is-lit', lit);
    });
  };

  const draw = (): void => {
    const style = getComputedStyle(board);
    const nodeY = parseFloat(style.getPropertyValue('--node-y')) || 48;
    const branch = parseFloat(style.getPropertyValue('--branch')) || 36;
    const route = plan(cards, nodeY, branch);
    points = route.points;
    total = length(points) || 1;
    stops = route.taps.map((t) => lengthTo(points, t.at) / total);

    const d = `M${points.map(([x, y]) => `${x} ${y}`).join('L')}`;
    svg.replaceChildren(
      el('path', { class: 'board__trace', d }),
      (current = el('path', { class: 'board__current', d, pathLength: '1' })),
      ...(taps = route.taps.map(({ at: [x, y], to }) =>
        el(
          'g',
          { class: 'board__tap' },
          ...(to === null
            ? []
            : [
                el('path', { class: 'board__stub', d: `M${x} ${y}H${to}` }),
                el('path', { class: 'board__stub-lit', d: `M${x} ${y}H${to}`, pathLength: '1' }),
              ]),
          el('circle', { class: 'board__pad', cx: String(x), cy: String(y), r: String(PAD_R) }),
        ),
      )),
      (spark = el('circle', { class: 'board__spark', r: String(SPARK_R) })),
    );
    paint();
  };

  // The observer's first call draws, once the browser has laid the page out anyway:
  // drawing here would force an extra full layout while the page is still starting up.
  new ResizeObserver(draw).observe(board);

  // Same timing as the Approach pipeline: the current enters as the board's top passes 70%
  // down the viewport and arrives as its bottom passes 55%.
  scroll(
    (p: number) => {
      progress = p;
      paint();
    },
    { target: board, offset: ['start 0.7', 'end 0.55'] },
  );
}

/**
 * Route the bus. Cards are grouped into rows by their top edge. A row of two or more is
 * tapped from the gap between its first two cards: the first card near the top of the row,
 * the second near the bottom, so the current reaches them in reading order. A row of one in
 * a multi-column layout gets its pad on its top edge. When every row holds one card, the
 * bus runs down the left, `branch` px clear of the cards.
 */
function plan(cards: HTMLElement[], nodeY: number, branch: number) {
  const boxes = cards.map((c) => ({
    l: c.offsetLeft,
    t: c.offsetTop,
    r: c.offsetLeft + c.offsetWidth,
    b: c.offsetTop + c.offsetHeight,
  }));
  const rows: (typeof boxes)[] = [];
  for (const box of boxes) {
    const row = rows[rows.length - 1];
    if (row && Math.abs((row[0]?.t ?? 0) - box.t) < 2) row.push(box);
    else rows.push([box]);
  }

  const taps: Tap[] = [];
  const points: Point[] = [];

  if (rows.every((row) => row.length === 1)) {
    const x = (boxes[0]?.l ?? 0) - branch;
    for (const box of boxes) taps.push({ at: [x, box.t + nodeY], to: box.l });
    points.push(taps[0]?.at ?? [x, 0], taps[taps.length - 1]?.at ?? [x, 0]);
    return { points, taps };
  }

  let prevBottom = 0;
  for (const row of rows) {
    const [a, b] = row;
    if (!a) continue;
    const last = points[points.length - 1];
    const rowTaps: Tap[] = [];
    let x: number;
    if (b) {
      x = Math.round((a.r + b.l) / 2);
      const bottom = Math.max(...row.map((box) => box.b));
      rowTaps.push({ at: [x, a.t + nodeY], to: a.r }, { at: [x, bottom - nodeY], to: b.l });
      // Any further cards in the row share the second card's tap point; not used today.
      for (let i = 2; i < row.length; i++) rowTaps.push({ at: [x, bottom - nodeY], to: null });
    } else {
      x = last ? last[0] : Math.round((a.l + a.r) / 2);
      rowTaps.push({ at: [x, a.t], to: null });
    }
    const first = rowTaps[0]?.at ?? [x, a.t];
    if (!last) {
      points.push(first);
    } else if (last[0] !== x) {
      // Jog across the middle of the row gap.
      const mid = Math.round((prevBottom + a.t) / 2);
      points.push([last[0], mid], [x, mid]);
    }
    points.push(rowTaps[rowTaps.length - 1]?.at ?? first);
    taps.push(...rowTaps);
    prevBottom = Math.max(...row.map((box) => box.b));
  }
  return { points, taps };
}

function length(points: Point[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i]);
  return sum;
}

/** Distance along the route to a point on it. */
function lengthTo(points: Point[], at: Point): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const onX = Math.min(a[0], b[0]) - 0.5 <= at[0] && at[0] <= Math.max(a[0], b[0]) + 0.5;
    const onY = Math.min(a[1], b[1]) - 0.5 <= at[1] && at[1] <= Math.max(a[1], b[1]) + 0.5;
    if (onX && onY) return sum + dist(a, at);
    sum += dist(a, b);
  }
  return sum;
}

/** The point `len` along the route. */
function pointAt(points: Point[], len: number): Point {
  let left = len;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const seg = dist(a, b);
    if (left <= seg && seg > 0) {
      const t = left / seg;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    left -= seg;
  }
  return points[points.length - 1] ?? [0, 0];
}

function dist(a: Point | undefined, b: Point | undefined): number {
  if (!a || !b) return 0;
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string>,
  ...children: SVGElement[]
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}
