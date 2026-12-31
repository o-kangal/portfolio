// Parts of machines, small ones: what is behind every panel of this house and runs along every wall.
import { oval } from './atelier';
import { box, curve, gear, ink, nib, random, type Context, type Path, type Point } from './ink';
import { block, clamp, stroke } from './live';
import {
  black,
  bounds,
  closed,
  dot,
  hair,
  paper,
  sketch,
  solid,
  tint,
  trace,
  type Sheet,
} from './pen';

type Pen = Sheet['ink'];
export const near = (s: Sheet): Pen => s.fine ?? s.ink;
/** A line looked for once is enough for something as small as a key. */
const mark = (pen: Pen, path: Path, seed: number, width: number): void => {
  const { w, h } = bounds(path);
  if (w + h > 13) sketch(pen, path, seed, width);
  else ink(pen, path, { seed, width, wobble: 0.22, colour: black });
};

/** What is only seen from close by: its own paper and a flat, thin colour, but no wet paint. */
export const tiny = (s: Sheet, shape: Path, seed: number, colour?: string, width = 0.6): void => {
  const pen = near(s);
  trace(pen, shape);
  pen.fillStyle = paper;
  pen.fill();
  if (colour) {
    pen.fillStyle = `${colour}66`;
    pen.fill();
  }
  mark(pen, closed(shape), seed, width);
};
/** A part that can be made out from afar, or one that can't. */
const part = (
  s: Sheet,
  far: boolean,
  shape: Path,
  seed: number,
  colour?: string,
  width = 0.8,
): Pen => {
  if (far)
    solid(s, shape, {
      seed,
      width,
      ...(shape.length > 6 ? { round: true } : {}),
      ...(colour ? { colour } : {}),
    });
  else tiny(s, shape, seed, colour, width * 0.75);
  return far ? s.ink : near(s);
};

/** A pipe along straight stretches, with a collar at every bend and a clip here and there. */
export function run(
  s: Sheet,
  path: Path,
  r: number,
  seed: number,
  colour: string = tint.brass,
  far = false,
): void {
  const pen = far ? s.ink : near(s);
  const small = near(s);
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]];
    if (!a || !b) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / l) * r, ((b[0] - a[0]) / l) * r];
    const body = [
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
    ] as const;
    trace(pen, body);
    pen.fillStyle = paper;
    pen.fill();
    pen.fillStyle = `${colour}66`;
    pen.fill();
    for (const k of [0, 2]) {
      const [p, q] = [body[k], body[k + 1]];
      if (p && q) sketch(pen, [p, q], seed + i * 5 + k, far ? 0.75 : 0.5);
    }
    // Light along its back.
    sketch(
      small,
      [
        [a[0] - nx * 0.4, a[1] - ny * 0.4],
        [b[0] - nx * 0.4, b[1] - ny * 0.4],
      ],
      seed + i * 5 + 4,
      0.25,
    );
    for (let at = 11; at < l - 5; at += 15) {
      const [x, y] = [a[0] + ((b[0] - a[0]) * at) / l, a[1] + ((b[1] - a[1]) * at) / l];
      const [ux, uy] = [((b[0] - a[0]) / l) * 0.8, ((b[1] - a[1]) / l) * 0.8];
      tiny(
        s,
        [
          [x - ux + nx * 1.5, y - uy + ny * 1.5],
          [x + ux + nx * 1.5, y + uy + ny * 1.5],
          [x + ux - nx * 1.5, y + uy - ny * 1.5],
          [x - ux - nx * 1.5, y - uy - ny * 1.5],
        ],
        seed + 40 + i + at,
        tint.slate,
        0.4,
      );
    }
  }
  for (const [i, p] of path.entries()) {
    const joint = i > 0 && i < path.length - 1;
    part(s, far, oval(p[0], p[1], r * (joint ? 1.45 : 1.3)), seed + 70 + i, colour, 0.6);
    dot(small, p[0], p[1], r * 0.22);
  }
}
/** A dial with a needle that has an opinion. */
export function gauge(
  s: Sheet,
  x: number,
  y: number,
  r: number,
  turn: number,
  seed: number,
  far = false,
): void {
  part(s, far, oval(x, y, r), seed, tint.brass, 0.8);
  tiny(s, oval(x, y, r * 0.78), seed + 1, undefined, 0.35);
  const pen = near(s);
  const chance = random(seed);
  for (let i = 0; i < 9; i++) {
    const a = 2.4 + i * 0.57;
    hair(
      pen,
      x + Math.cos(a) * r * 0.56,
      y + Math.sin(a) * r * 0.56,
      x + Math.cos(a) * r * 0.72,
      y + Math.sin(a) * r * 0.72,
      chance,
      0.35,
    );
  }
  hair(
    far ? s.ink : pen,
    x - Math.cos(turn) * r * 0.2,
    y - Math.sin(turn) * r * 0.2,
    x + Math.cos(turn) * r * 0.62,
    y + Math.sin(turn) * r * 0.62,
    chance,
    0.7,
  );
  dot(pen, x, y, r * 0.12);
}
/** A wheel to open something with. Better not. */
export function valve(s: Sheet, x: number, y: number, r: number, seed: number, far = false): void {
  const pen = far ? s.ink : near(s);
  mark(pen, oval(x, y, r), seed, far ? 1.3 : 1);
  for (let i = 0; i < 5; i++) {
    const a = seed + i * 1.257;
    sketch(
      near(s),
      [
        [x, y],
        [x + Math.cos(a) * r, y + Math.sin(a) * r],
      ],
      seed + 1 + i,
      0.5,
    );
  }
  part(s, far, oval(x, y, r * 0.3), seed + 8, tint.rust, 0.5);
}
export function spring(
  s: Sheet,
  a: Point,
  b: Point,
  wide: number,
  coils: number,
  seed: number,
): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const path = Array.from({ length: coils * 2 + 1 }, (_, i): Point => {
    const t = (i / (coils * 2)) * l;
    const k = i === 0 || i === coils * 2 ? 0 : i % 2 ? wide : -wide;
    return [a[0] + ux * t - uy * k, a[1] + uy * t + ux * k];
  });
  sketch(near(s), path, seed, 0.55);
}
export function rivets(s: Sheet, a: Point, b: Point, n: number, r = 0.34): void {
  for (let i = 0; i < n; i++)
    dot(near(s), a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1), r);
}
/** An opening in a wall or a flank, with a frame and its bolts: works turn behind it. */
export function hatch(
  s: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  far = false,
): void {
  part(s, far, box(x, y, w, h), seed, tint.slate, 0.9);
  tiny(s, box(x + 1.5, y + 1.5, w - 3, h - 3), seed + 5, tint.bone, 0.45);
  for (const [px, py] of [
    [0.75, 0.75],
    [w - 0.75, 0.75],
    [w - 0.75, h - 0.75],
    [0.75, h - 0.75],
  ] as const)
    dot(near(s), x + px, y + py, 0.3);
}
/** Porcelain bells with a wire between them. */
export function wires(s: Sheet, path: Path, seed: number, lines = 2): void {
  const pen = near(s);
  for (let k = 0; k < lines; k++)
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]];
      if (!a || !b) continue;
      const sag = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.06;
      sketch(
        pen,
        curve([
          [a[0], a[1] + k * 1.5],
          [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag + k * 1.7],
          [b[0], b[1] + k * 1.5],
        ]),
        seed + i * 3 + k,
        0.35,
      );
    }
  for (const [i, [x, y]] of path.entries())
    tiny(
      s,
      [
        [x - 0.8, y - 1],
        [x + 0.8, y - 1],
        [x + 1.1, y + lines * 1.5 - 0.6],
        [x - 1.1, y + lines * 1.5 - 0.6],
      ],
      seed + 30 + i,
      undefined,
      0.45,
    );
}
/** A loose gear, lying or leaning somewhere. */
export function loose(
  s: Sheet,
  x: number,
  y: number,
  r: number,
  teeth: number,
  seed: number,
  colour: string = tint.brass,
): void {
  tiny(s, gear(x, y, r, teeth, seed), seed, colour, 0.5);
  tiny(s, oval(x, y, r * 0.34), seed + 1, undefined, 0.4);
}
/** Numbers that count something. */
export function counter(s: Sheet, x: number, y: number, digits: number, seed: number): void {
  tiny(s, box(x, y, digits * 2.2 + 0.8, 3.6), seed, tint.slate, 0.55);
  const chance = random(seed);
  const pen = near(s);
  for (let i = 0; i < digits; i++) {
    const dx = x + 0.8 + i * 2.2;
    tiny(s, box(dx, y + 0.7, 1.7, 2.2), seed + 3 + i, undefined, 0.25);
    // Digits as short strokes; no two counters agree.
    const digit = (
      [
        [
          [0.5, 1.1],
          [1.2, 1.1],
          [0.7, 2.5],
        ],
        [
          [0.9, 1.1],
          [0.9, 2.5],
        ],
        [
          [0.5, 1.2],
          [1.2, 1.2],
          [0.5, 2.4],
          [1.2, 2.4],
        ],
        [
          [0.6, 1.1],
          [0.5, 1.9],
          [1.2, 1.9],
          [1.1, 1.2],
          [1.1, 2.5],
        ],
        [
          [1.2, 1.1],
          [0.5, 1.2],
          [0.6, 1.8],
          [1.2, 2],
          [0.5, 2.5],
        ],
      ] as const
    )[Math.floor(chance() * 5)];
    for (const [k, p] of (digit ?? []).entries()) {
      const q = digit?.[k + 1];
      if (q) hair(pen, dx + p[0], y + p[1], dx + q[0], y + q[1], chance, 0.32);
    }
  }
}

// --- What turns ------------------------------------------------------------------------------

/** Tells whether the lens rests on a place; set by whoever draws a room. */
export const lens = { on: (_x: number, _y: number): boolean => false };
/**
 * How much of a small, moving part there is: none from afar, all of it close by or under the lens.
 * What the lens rests on is drawn for both, but the lens itself hides it from the overall view.
 */
export const close = (x: number, y: number): number => {
  const t = lens.on(x, y) ? 1 : clamp((0.94 - nib.scale) / 0.34);
  return t * t * (3 - 2 * t);
};
export type Wheel = readonly [
  x: number,
  y: number,
  r: number,
  teeth: number,
  way: number,
  colour?: string,
];
/** Wheels that turn each other; `t` in seconds. Those with a way of 0 follow the one before. */
export function train(ctx: Context, wheels: readonly Wheel[], t: number, always = false): void {
  const [first] = wheels;
  const alpha = always || !first ? 1 : close(first[0], first[1]);
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (const [x, y, r, teeth, way, colour = tint.brass] of wheels) {
    const turn = (t * way * 5) / teeth;
    block(ctx, gear(x, y, r, teeth, turn), 0.75, `${colour}77`);
    if (r > 2.6)
      for (let i = 0; i < 4; i++) {
        const a = turn + i * 1.5708;
        stroke(
          ctx,
          [
            [x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3],
            [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78],
          ],
          0.7,
        );
      }
    block(ctx, oval(x, y, r * 0.3), 0.6);
    dot(ctx, x, y, Math.max(0.22, r * 0.09));
  }
  ctx.restore();
}
/** A belt over two pulleys; `load` is drawn where something travels on it. */
export function belt(
  ctx: Context,
  a: Point,
  b: Point,
  r: number,
  t: number,
  load?: (x: number, y: number) => void,
): void {
  const alpha = close((a[0] + b[0]) / 2, a[1]);
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (const y of [-r, r])
    stroke(
      ctx,
      [
        [a[0], a[1] + y],
        [b[0], b[1] + y],
      ],
      0.8,
    );
  const long = b[0] - a[0];
  for (let i = 0; i < long / 3.4; i++) {
    const u = (((i * 3.4 + t * 4) % long) + long) % long;
    stroke(
      ctx,
      [
        [a[0] + u, a[1] - r - 0.35],
        [a[0] + u + 0.9, a[1] - r - 0.35],
      ],
      0.7,
    );
  }
  for (const [x, y] of [a, b]) {
    block(ctx, oval(x, y, r), 0.75, `${tint.slate}77`);
    stroke(
      ctx,
      [
        [x - Math.cos(t * 2) * r * 0.7, y - Math.sin(t * 2) * r * 0.7],
        [x + Math.cos(t * 2) * r * 0.7, y + Math.sin(t * 2) * r * 0.7],
      ],
      0.6,
    );
  }
  if (load)
    for (const k of [0, 0.5]) load(a[0] + (((((t * 4) / long + k) % 1) + 1) % 1) * long, a[1] - r);
  ctx.restore();
}
/** A piston in its cylinder, pushed by something that turns. */
export function piston(
  ctx: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  phase = 0,
): void {
  const alpha = close(x, y);
  if (alpha <= 0.01) return;
  const up = (Math.sin(t * 3 + phase) * 0.5 + 0.5) * h * 0.42;
  ctx.save();
  ctx.globalAlpha *= alpha;
  block(ctx, box(x - w * 0.14, y - h * 0.62 - up, w * 0.28, h * 0.6), 0.6, `${tint.slate}77`);
  block(ctx, oval(x, y - h * 0.62 - up, w * 0.3), 0.6, `${tint.rust}88`);
  block(ctx, box(x - w / 2, y - h * 0.5, w, h * 0.5), 0.75, `${tint.brass}66`);
  stroke(
    ctx,
    [
      [x - w / 2, y - h * 0.38],
      [x + w / 2, y - h * 0.38],
    ],
    0.45,
  );
  ctx.restore();
}
/** A little steam from a joint that ought to be tightened. */
export function puff(ctx: Context, x: number, y: number, t: number, phase = 0): void {
  const alpha = close(x, y);
  if (alpha <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.42 + i / 3 + phase) % 1;
    ctx.globalAlpha = alpha * Math.sin(f * Math.PI) * 0.8;
    const r = 0.7 + f * 2.2;
    block(
      ctx,
      oval(x + Math.sin(f * 5 + i) * 1.3 + f * 1.4, y - f * 9, r, r * 0.8),
      0.5,
      '#e4dccb66',
    );
  }
  ctx.restore();
}
