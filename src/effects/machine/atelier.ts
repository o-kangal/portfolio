// The pen, the brush and the patience for what is looked at from close by: a line that presses and
// lets go, paint in layers that dries darker at its rim, and fur made of single hairs.
import { curve, random, type Context, type Path, type Point } from './ink';

export const sepia = '#2f2a26';

/** Smooth noise along a line, from -1 to 1. */
function noise(seed: number, x: number): number {
  const cell = Math.floor(x);
  const f = x - cell;
  const at = (i: number): number => {
    let h = Math.imul(i ^ Math.imul(seed | 0, 374761393), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return at(cell) * (1 - u) + at(cell + 1) * u;
}
/** The same over a surface. */
export function cloud(seed: number, x: number, y: number): number {
  const cell = Math.floor(y);
  const f = y - cell;
  const u = f * f * (3 - 2 * f);
  return noise(seed + cell * 57, x) * (1 - u) + noise(seed + (cell + 1) * 57, x) * u;
}

/** The same path with points at even distances. */
function even(path: Path, step: number): Point[] {
  const out: Point[] = [];
  let left = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]];
    if (!a || !b) continue;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let at = left;
    while (at < long) {
      out.push([a[0] + ((b[0] - a[0]) * at) / long, a[1] + ((b[1] - a[1]) * at) / long]);
      at += step;
    }
    left = at - long;
  }
  const last = path.at(-1);
  if (last) out.push(last);
  return out;
}
const fillPath = (ctx: Context, path: Path): void => {
  ctx.beginPath();
  for (const [x, y] of path) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
};

export interface Nib {
  /** Breadth where the pen presses normally. */
  w?: number;
  seed?: number;
  colour?: string;
  alpha?: number;
  /** How far the hand strays. */
  loose?: number;
  /** How much of the line is gone over once more. */
  again?: number;
}

/** One line of a soft, dark pen on rough paper. */
export function pen(ctx: Context, path: Path, look: Nib = {}): void {
  const { seed = 1, colour = sepia, alpha = 0.9, loose = 1, again = 0.5 } = look;
  const w = Math.max(0.1, look.w ?? 0.36);
  const steps = even(path, Math.max(0.12, w * 0.7));
  const n = steps.length;
  if (n < 3) return;
  const long = n * Math.max(0.12, w * 0.7);
  const chance = random(seed);
  const [left, right]: [Point[], Point[]] = [[], []];
  for (const [i, p] of steps.entries()) {
    const [a, b] = [steps[Math.max(0, i - 1)] ?? p, steps[Math.min(n - 1, i + 1)] ?? p];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const s = (i / n) * long;
    const stray =
      (noise(seed, s / 11) * 0.34 + noise(seed + 3, s / 2.6) * 0.09) * loose * Math.min(1, 0.4 + w);
    const press = 0.88 + noise(seed + 7, s / 9) * 0.3 + noise(seed + 11, s / 1.7) * 0.08;
    const end = Math.min(1, 0.22 + (Math.min(s, long - s) / Math.min(5, long * 0.3)) * 0.8);
    const half = (w / 2) * press * end;
    // The paper is rough: neither edge is clean.
    left.push([
      p[0] + nx * (stray + half + (chance() - 0.5) * w * 0.17),
      p[1] + ny * (stray + half),
    ]);
    right.push([
      p[0] + nx * (stray - half),
      p[1] + ny * (stray - half - (chance() - 0.5) * w * 0.17),
    ]);
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = colour;
  fillPath(ctx, [...left, ...right.reverse()]);
  ctx.restore();
  if (again > 0 && n > 8) {
    const from = Math.floor(chance() * n * 0.45);
    const to = Math.min(n, from + Math.ceil(n * (0.3 + again * 0.4)));
    const off = (chance() > 0.5 ? 1 : -1) * w * (0.7 + chance() * 0.6);
    pen(
      ctx,
      steps.slice(from, to).map(([x, y]): Point => [x + off * 0.6, y + off * 0.7]),
      {
        w: w * 0.45,
        seed: seed + 40,
        colour,
        alpha: alpha * 0.7,
        loose: loose * 1.3,
        again: 0,
      },
    );
  }
}
/** An oval that stays round however close one comes. */
export function oval(
  cx: number,
  cy: number,
  rx: number,
  ry = rx,
  from = 0,
  to = Math.PI * 2,
  turn = 0,
): Point[] {
  const steps = Math.max(10, Math.ceil(Math.abs(to - from) * 6));
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const t = from + ((to - from) * i) / steps;
    const [x, y] = [Math.cos(t) * rx, Math.sin(t) * ry];
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}
export const round = (path: Path): Point[] => curve(path, true);
/** Something with corners: each side a line of its own, a little too long. */
export function corners(ctx: Context, shape: Path, look: Nib = {}): void {
  for (const [i, a] of shape.entries()) {
    const b = shape[(i + 1) % shape.length] ?? a;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [dx, dy] = [((b[0] - a[0]) / l) * 0.7, ((b[1] - a[1]) / l) * 0.7];
    pen(
      ctx,
      [
        [a[0] - dx, a[1] - dy],
        [b[0] + dx, b[1] + dy],
      ],
      { ...look, seed: (look.seed ?? 1) + i * 13 },
    );
  }
}

export interface Brush {
  seed?: number;
  /** How much pigment is in the water. */
  strength?: number;
  /** How far the paint misses the line. */
  loose?: number;
}
/**
 * Paint with far more water than pigment. It is set down a little beside the thing it belongs to,
 * gathers in some places, leaves others to the paper, and dries with a rim.
 */
export function paint(ctx: Context, shape: Path, colour: string, look: Brush = {}): void {
  const { seed = 1, strength = 0.7, loose = 1 } = look;
  const chance = random(seed);
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  const first = shape[0];
  if (!first) return;
  const size = Math.max(w, h);
  const miss = Math.min(1.7, size * 0.07) * loose;
  const [ox, oy] = [(chance() - 0.5) * miss * 1.7, (chance() - 0.35) * miss * 1.5];
  const edge = even([...shape, first], 1.1);
  const pool = edge.map(([px, py], i): Point => [
    px + ox + noise(seed + 3, i / 8) * miss,
    py + oy + noise(seed + 9, i / 8) * miss,
  ]);
  const outline = (): void => {
    ctx.beginPath();
    for (const [px, py] of pool) ctx.lineTo(px, py);
    ctx.closePath();
  };
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.2 * strength;
  outline();
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineJoin = 'round';
  for (const [width, k] of [
    [1.5, 0.13],
    [0.7, 0.16],
  ] as const) {
    ctx.globalAlpha = k * strength;
    ctx.lineWidth = Math.min(width, size * 0.09);
    ctx.stroke();
  }
  outline();
  ctx.clip();
  const spot = (px: number, py: number, r: number, tint: string, k: number): void => {
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, tint);
    g.addColorStop(0.6, `${tint}bb`);
    g.addColorStop(1, `${tint}00`);
    ctx.globalAlpha = k;
    ctx.fillStyle = g;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  };
  const drops = Math.min(13, 4 + Math.round((w * h) / 260));
  for (let i = 0; i < drops; i++)
    spot(
      x + chance() * w,
      y + (0.25 + chance() * 0.85) * h,
      size * (0.14 + chance() * 0.3),
      colour,
      (0.06 + chance() * 0.19) * strength,
    );
  // Clean water pushes the pigment away; there the paper shows.
  for (let i = 0; i < drops / 2; i++)
    spot(
      x + chance() * w,
      y + chance() * h * 0.7,
      size * (0.1 + chance() * 0.22),
      '#f6f1e6',
      0.3 + chance() * 0.35,
    );
  ctx.restore();
}

/**
 * Shading as everywhere in this house: a few slanting lines, unevenly far apart, that begin at the
 * dark side and give up at different places.
 */
export function tone(
  ctx: Context,
  shape: Path,
  look: {
    seed?: number;
    angle?: number;
    gap?: number;
    w?: number;
    alpha?: number;
    /** Which way it gets darker, and how much of the shape is shaded. */
    toward?: Point;
    cover?: number;
  } = {},
): void {
  const {
    seed = 1,
    angle = 0.82,
    gap = 2,
    w = 0.3,
    alpha = 0.85,
    toward = [1, 1],
    cover = 0.5,
  } = look;
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - x, Math.max(...ys) - y];
  const [cx, cy] = [x + wide / 2, y + high / 2];
  const reach = Math.hypot(wide, high) / 2;
  const sum = Math.abs(toward[0]) + Math.abs(toward[1]) || 1;
  const deep = (px: number, py: number): number => {
    const [u, v] = [(px - x) / (wide || 1), (py - y) / (high || 1)];
    return (
      ((toward[0] > 0 ? u : 1 - u) * Math.abs(toward[0]) +
        (toward[1] > 0 ? v : 1 - v) * Math.abs(toward[1])) /
      sum
    );
  };
  const chance = random(seed);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  ctx.save();
  ctx.beginPath();
  for (const [px, py] of shape) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.clip();
  for (let d = -reach; d < reach; d += gap * (0.55 + chance() * 0.95)) {
    const start = 1 - cover * (0.55 + chance() * 0.75);
    let run: Point[] = [];
    const end = (): void => {
      if (run.length > 2)
        pen(ctx, run, {
          w: w * (0.75 + chance() * 0.6),
          seed: seed + Math.round(d * 9),
          alpha,
          loose: 0.7,
          again: 0,
        });
      run = [];
    };
    for (let t = -reach; t <= reach; t += 0.4) {
      const [px, py] = [cx + c * t - s * d, cy + s * t + c * d];
      if (px < x || px > x + wide || py < y || py > y + high || deep(px, py) < start) end();
      else run.push([px, py]);
    }
    end();
  }
  ctx.restore();
}

/** One hair: thick at its root, gone at its tip, a little bent. */
export function strand(
  ctx: Context,
  x: number,
  y: number,
  angle: number,
  long: number,
  w: number,
  bend: number,
): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [mx, my] = [x + c * long * 0.55 - s * bend, y + s * long * 0.55 + c * bend];
  const [ex, ey] = [x + c * long, y + s * long];
  ctx.beginPath();
  ctx.moveTo(x - s * w * 0.5, y + c * w * 0.5);
  ctx.quadraticCurveTo(mx - s * w * 0.4, my + c * w * 0.4, ex, ey);
  ctx.quadraticCurveTo(mx + s * w * 0.4, my - c * w * 0.4, x + s * w * 0.5, y - c * w * 0.5);
  ctx.closePath();
  ctx.fill();
}

const within = (x: number, y: number, shape: Path): boolean => {
  let inside = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = [shape[i], shape[j]];
    if (a && b && a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside;
  }
  return inside;
};
/** Fur, hair by hair, from the far ones to the near; `tint` gives each its colour by its place. */
export function fur(
  ctx: Context,
  shape: Path,
  look: {
    seed: number;
    count: number;
    long: number;
    w?: number;
    alpha?: number;
    flow: (x: number, y: number) => number;
    tint: (x: number, y: number, chance: number) => string | undefined;
  },
): void {
  const { seed, count, long, w = 0.34, alpha = 0.8, flow, tint } = look;
  const chance = random(seed);
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(...xs) - x, Math.max(...ys) - y];
  ctx.save();
  const roots: Point[] = [];
  for (let i = 0; i < count * 3 && roots.length < count; i++) {
    const [px, py] = [x + chance() * wide, y + chance() * high];
    if (within(px, py, shape)) roots.push([px, py]);
  }
  for (const [px, py] of roots) {
    const colour = tint(px, py, chance());
    if (!colour) continue;
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha * (0.55 + chance() * 0.45);
    strand(
      ctx,
      px,
      py,
      flow(px, py) + (chance() - 0.5) * 0.5,
      long * (0.6 + chance() * 0.7),
      w * (0.7 + chance() * 0.6),
      (chance() - 0.5) * long * 0.3,
    );
  }
  ctx.restore();
}
/** Hairs that stand out along an edge, instead of a hard line. */
export function fringe(
  ctx: Context,
  path: Path,
  look: {
    seed: number;
    long: number;
    gap: number;
    out: 1 | -1;
    w?: number;
    colour?: string;
    alpha?: number;
  },
): void {
  const { seed, long, gap, out, w = 0.3, colour = sepia, alpha = 0.75 } = look;
  const chance = random(seed);
  const steps = even(path, gap);
  ctx.save();
  ctx.fillStyle = colour;
  for (const [i, p] of steps.entries()) {
    const q = steps[i + 1];
    if (!q) break;
    const along = Math.atan2(q[1] - p[1], q[0] - p[0]);
    ctx.globalAlpha = alpha * (0.5 + chance() * 0.5);
    strand(
      ctx,
      p[0],
      p[1],
      along + out * (0.35 + chance() * 0.35),
      long * (0.6 + chance() * 0.7),
      w * (0.7 + chance() * 0.6),
      out * -0.2,
    );
  }
  ctx.restore();
}
