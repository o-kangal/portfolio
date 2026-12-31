// What a question is written on: things one finds in a workshop, fixed to the wall by hand. Each is
// drawn for the width of its words, so that nails stay round and grain stays fine.
import { box, curve, ink, oval, pill, random, type Context, type Point } from './ink';
import { block, stroke } from './live';
import { black, dot, hair } from './pen';

export const plaques = ['planks', 'plates', 'post'] as const;
/** How far from its left end a board is nailed to the post. */
export const postAt = 26;
export type Plaque = (typeof plaques)[number];

/** Where fine marks may go: along the edges, so that the words keep the middle to themselves. */
const aside = (h: number, chance: () => number): number =>
  chance() < 0.5 ? 4 + chance() * h * 0.16 : h - 4 - chance() * h * 0.16;

function grain(ctx: Context, w: number, h: number, seed: number): void {
  const chance = random(seed);
  ctx.strokeStyle = '#8a6d4c';
  for (let i = 0; i < w / 15; i++) {
    const [x, y] = [8 + chance() * (w - 50), aside(h, chance)];
    hair(ctx, x, y, x + 14 + chance() * 30, y + (chance() - 0.5) * 1.2, chance, 0.6);
  }
  ctx.strokeStyle = black;
}
/** A nail, not quite straight, and the crack it has made. */
function nail(ctx: Context, x: number, y: number, way: number): void {
  block(ctx, oval(x, y, 2.9), 1, '#a9b2b6');
  dot(ctx, x - 0.5, y - 0.4, 0.7);
  stroke(
    ctx,
    [
      [x + way * 3.4, y + 0.6],
      [x + way * 8, y + 1.8],
    ],
    0.7,
  );
}
function screw(ctx: Context, x: number, y: number, turn: number): void {
  block(ctx, oval(x, y, 3.6), 1.1, '#dfe4e5');
  const [c, s] = [Math.cos(turn) * 2.7, Math.sin(turn) * 2.7];
  stroke(
    ctx,
    [
      [x - c, y - s],
      [x + c, y + s],
    ],
    1.3,
  );
}

/** The board alone; its words are real text and lie on top of it. */
export function drawPlaque(ctx: Context, kind: Plaque, w: number, h: number, seed: number): void {
  const chance = random(seed);
  const off = (by: number): number => (chance() - 0.5) * by;
  if (kind === 'plates') {
    const shape = pill(1.5, 1.5, w - 3, h - 3, 6);
    block(ctx, shape, 1.7, '#b9c5ca');
    // Brushed metal, and light along the upper edge.
    ctx.strokeStyle = '#ffffff';
    for (let i = 0; i < w / 16; i++) {
      const [x, y] = [14 + chance() * (w - 60), aside(h, chance)];
      hair(ctx, x, y, x + 18 + chance() * 26, y - 1, chance, 0.8);
    }
    ctx.strokeStyle = black;
    stroke(ctx, box(5.5, 5.5, w - 11, h - 11).concat([[5.5, 5.5]]), 0.6, '#5d6a70');
    for (const [x, y] of [
      [11, h / 2],
      [w - 11, h / 2],
    ] as const)
      screw(ctx, x, y, chance() * 3);
    return;
  }
  // Sawn off by hand at both ends; on the post the far end is a point.
  const sawn = (x: number): Point[] =>
    [0, 0.3, 0.62, 1].map((t): Point => [x + off(3.4), 2 + t * (h - 4) + off(1)]);
  const [left, right] = [sawn(3), sawn(w - 3)];
  const shape: Point[] =
    kind === 'post'
      ? [...left.reverse(), [w - 15, 2], [w - 2, h / 2], [w - 15, h - 2]]
      : [...left.reverse(), [w / 2, 2 + off(2)], ...right, [w / 2, h - 2 + off(2)]];
  block(ctx, shape, 1.7, ['#e0c697', '#d9bd8b', '#e4cfa6'][seed % 3] ?? '#e0c697');
  grain(ctx, w, h, seed + 5);
  if (kind === 'post') {
    for (const y of [h * 0.3, h * 0.7]) nail(ctx, postAt, y + off(3), 1);
    return;
  }
  nail(ctx, 11, h * 0.36, 1);
  nail(ctx, w - 11, h * 0.62, -1);
}

/** The post itself, for boards that are nailed to one. */
export function drawPost(ctx: Context, w: number, h: number): void {
  block(
    ctx,
    [
      [3, 4],
      [w / 2, 0],
      [w - 3, 5],
      [w - 2, h],
      [2, h],
    ],
    1.7,
    '#cdb185',
  );
  const chance = random(12);
  ctx.strokeStyle = '#8a6d4c';
  for (let i = 0; i < h / 12; i++) {
    const [x, y] = [4 + chance() * (w - 8), 6 + chance() * (h - 40)];
    hair(ctx, x, y, x + (chance() - 0.5), y + 12 + chance() * 20, chance, 0.6);
  }
  ctx.strokeStyle = black;
}

/** A speech bubble, drawn in one go; it is stretched to its words, so it has no small parts. */
export function drawBubble(ctx: Context, w: number, h: number): void {
  const edge = curve(
    [
      [0.35, 0.984],
      [0.07, 0.97],
      [0.035, 0.9],
      [0.039, 0.5],
      [0.033, 0.1],
      [0.065, 0.032],
      [0.3, 0.018],
      [0.65, 0.028],
      [0.935, 0.02],
      [0.968, 0.09],
      [0.962, 0.5],
      [0.968, 0.91],
      [0.93, 0.972],
      [0.65, 0.968],
    ].map(([x = 0, y = 0]): Point => [x * w, y * h]),
    true,
  );
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  for (const [x, y] of edge) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  // The pen goes on a little past where it began, so there is no gap.
  ink(ctx, [...edge, ...edge.slice(1, 14)], { seed: 9, width: 2.2, wobble: 1, colour: black });
}

/** The tail of the bubble: its tip is at the left, where somebody speaks; it is stretched, too. */
export function drawTail(ctx: Context, w: number, h: number): void {
  const [upper, lower] = [
    curve([
      [w, h * 0.12],
      [w * 0.62, h * 0.3],
      [w * 0.26, h * 0.58],
      [2, h * 0.8],
    ]),
    curve([
      [2, h * 0.8],
      [w * 0.34, h * 0.86],
      [w * 0.7, h * 0.8],
      [w, h * 0.72],
    ]),
  ];
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  for (const [x, y] of [...upper, ...lower]) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  ink(ctx, upper, { seed: 4, width: 2, wobble: 0.6, colour: black });
  ink(ctx, lower, { seed: 6, width: 2, wobble: 0.6, colour: black });
}
