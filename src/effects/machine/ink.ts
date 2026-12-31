// A pen, a brush and a hand that isn't quite steady: everything the machine is drawn with. Every
// line is computed, none is an image. The same seed always gives the same line.

export type Point = readonly [number, number];
export type Path = readonly Point[];
export type Context = CanvasRenderingContext2D;

/**
 * How thick the pen is: finer when the drawing is seen from close by. `steady` skips the unsteady
 * hand for what moves, where nobody could see it. `grain` is how often a line is looked at anew.
 */
export const nib = { scale: 1, steady: false, grain: 5 };

export const inkColour = '#2b2622';
export const paperColour = '#f8f3e7';

/** A repeatable source of chance (mulberry32). */
export function random(seed: number): () => number {
  let a = Math.imul(seed | 0, 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

// --- Shapes ---------------------------------------------------------------------------------

/** A smooth line through its points (Catmull-Rom). */
export function curve(points: Path, closed = false): Point[] {
  const n = points.length;
  const at = (i: number): Point =>
    (closed ? points[((i % n) + n) % n] : points[Math.min(n - 1, Math.max(0, i))]) ?? [0, 0];
  const out: Point[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < 12; s++) {
      const t = s / 12;
      const mix = (k: 0 | 1): number =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([mix(0), mix(1)]);
    }
  }
  out.push(closed ? at(0) : at(n - 1));
  return out;
}

export function oval(
  cx: number,
  cy: number,
  rx: number,
  ry = rx,
  from = 0,
  to = Math.PI * 2,
  turn = 0,
): Point[] {
  const steps = Math.max(8, Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 7));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return [
      cx + x * Math.cos(turn) - y * Math.sin(turn),
      cy + x * Math.sin(turn) + y * Math.cos(turn),
    ];
  });
}

export const box = (x: number, y: number, w: number, h: number): Point[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** A box with round corners. */
export function pill(x: number, y: number, w: number, h: number, r: number): Point[] {
  const q = Math.PI / 2;
  return [
    ...oval(x + r, y + r, r, r, 2 * q, 3 * q),
    ...oval(x + w - r, y + r, r, r, 3 * q, 4 * q),
    ...oval(x + w - r, y + h - r, r, r, 0, q),
    ...oval(x + r, y + h - r, r, r, q, 2 * q),
  ];
}

export function gear(cx: number, cy: number, r: number, teeth: number, turn: number): Point[] {
  const out: Point[] = [];
  const step = (Math.PI * 2) / teeth;
  const depth = Math.min(11, r * 0.24);
  for (let i = 0; i < teeth; i++) {
    for (const [a, d] of [
      [0, 0],
      [0.14, depth],
      [0.42, depth],
      [0.56, 0],
    ] as const) {
      const angle = turn + (i + a) * step;
      out.push([cx + Math.cos(angle) * (r + d), cy + Math.sin(angle) * (r + d)]);
    }
  }
  return out;
}

export const move = (path: Path, dx: number, dy: number): Point[] =>
  path.map(([x, y]) => [x + dx, y + dy]);

export const rotate = (path: Path, cx: number, cy: number, a: number): Point[] =>
  path.map(([x, y]) => [
    cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
    cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a),
  ]);

/** Where a path is after a share of its length, and which way it points there. */
export function along(path: Path, share: number): { x: number; y: number; angle: number } {
  const lengths = path.slice(1).map((p, i) => {
    const q = path[i] ?? p;
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  });
  let left = Math.min(1, Math.max(0, share)) * lengths.reduce((a, b) => a + b, 0);
  for (const [i, length] of lengths.entries()) {
    const a = path[i];
    const b = path[i + 1];
    if (!a || !b) break;
    if (left <= length || i === lengths.length - 1) {
      const t = length ? Math.min(1, left / length) : 0;
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
    }
    left -= length;
  }
  return { x: 0, y: 0, angle: 0 };
}

// --- Pen ------------------------------------------------------------------------------------

export interface Pen {
  seed: number;
  width?: number;
  /** How far the hand strays, in drawing units. */
  wobble?: number;
  colour?: string;
}

/** One pen line: it strays a little, presses unevenly and thins out where it starts and ends. */
export function ink(ctx: Context, path: Path, pen: Pen): void {
  const { seed, width = 2, wobble = 1, colour = inkColour } = pen;
  const steps: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
  let s = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (!a || !b) continue;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 0.01) continue;
    const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    const parts = Math.max(1, Math.round(length / nib.grain));
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      steps.push({
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        nx,
        ny,
        s: s + length * t,
      });
    }
    s += length;
    if (i === path.length - 2) steps.push({ x: b[0], y: b[1], nx, ny, s });
  }
  if (steps.length < 2) return;
  const left: Point[] = [];
  const right: Point[] = [];
  for (const p of steps) {
    const stray = (noise(seed, p.s / 34) * 0.85 + noise(seed + 7, p.s / 9) * 0.3) * wobble;
    const press = 0.86 + noise(seed + 13, p.s / 26) * 0.34;
    const ends = Math.min(1, 0.4 + Math.min(p.s, s - p.s) / 12);
    const half = (width * nib.scale * press * ends) / 2;
    left.push([p.x + p.nx * (stray + half), p.y + p.ny * (stray + half)]);
    right.push([p.x + p.nx * (stray - half), p.y + p.ny * (stray - half)]);
  }
  ctx.fillStyle = colour;
  if ('ribbon' in ctx) {
    (ctx as unknown as { ribbon: (a: Path, b: Path) => void }).ribbon(left, right);
    return;
  }
  ctx.beginPath();
  for (const [x, y] of left) ctx.lineTo(x, y);
  for (const [x, y] of right.reverse()) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/** The outline of a shape with corners: one line per side, each a little too long. */
export function edges(ctx: Context, shape: Path, pen: Pen): void {
  for (const [i, a] of shape.entries()) {
    const b = shape[(i + 1) % shape.length];
    if (!b) continue;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const over = Math.min(3, length * 0.04);
    const [dx, dy] = [((b[0] - a[0]) / length) * over, ((b[1] - a[1]) / length) * over];
    ink(
      ctx,
      [
        [a[0] - dx, a[1] - dy],
        [b[0] + dx, b[1] + dy],
      ],
      { ...pen, seed: pen.seed + i * 31 },
    );
  }
}

function trace(ctx: Context, shape: Path): void {
  ctx.beginPath();
  for (const [x, y] of shape) ctx.lineTo(x, y);
  ctx.closePath();
}

function bounds(shape: Path): { x: number; y: number; w: number; h: number } {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Shading: parallel strokes across a shape, some of them broken off early. */
export function hatch(
  ctx: Context,
  shape: Path,
  pen: Pen & { angle?: number; gap?: number; cover?: number },
): void {
  const { angle = 0.8, gap = 7, cover = 0.85, seed } = pen;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  const reach = Math.hypot(w, h) / 2 + 4;
  const [cx, cy] = [x + w / 2, y + h / 2];
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  ctx.save();
  trace(ctx, shape);
  ctx.clip();
  for (let d = -reach; d < reach; d += gap * (0.75 + chance() * 0.5)) {
    const from = -reach + chance() * reach * 2 * (1 - cover);
    const to = from + reach * 2 * (cover * (0.8 + chance() * 0.3));
    ink(
      ctx,
      [
        [cx - uy * d + ux * from, cy + ux * d + uy * from],
        [cx - uy * d + ux * to, cy + ux * d + uy * to],
      ],
      { width: 1, wobble: 0.8, ...pen, seed: seed + Math.round(d * 13) },
    );
  }
  ctx.restore();
}

// --- Brush ----------------------------------------------------------------------------------

/** Watercolour: thin layers that don't quite meet the line, pools, and a darker rim. */
export function wash(
  ctx: Context,
  shape: Path,
  colour: string,
  { seed, strength = 0.6, bleed = 2.4 }: { seed: number; strength?: number; bleed?: number },
): void {
  const chance = random(seed);
  const { x, y, w, h } = bounds(shape);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = colour;
  for (let layer = 0; layer < 3; layer++) {
    const [ox, oy] = [(chance() - 0.35) * bleed, (chance() - 0.35) * bleed];
    ctx.globalAlpha = strength * 0.36;
    trace(
      ctx,
      shape.map(([px, py], i) => [
        px + ox + noise(seed + layer * 5, i / 2.3) * bleed,
        py + oy + noise(seed + 50 + layer * 5, i / 2.3) * bleed,
      ]),
    );
    ctx.fill();
  }
  trace(ctx, shape);
  ctx.globalAlpha = strength * 0.42;
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = colour;
  ctx.stroke();
  ctx.clip();
  const pools = Math.min(14, 4 + Math.round((w * h) / 14000));
  for (let i = 0; i < pools; i++) {
    const [px, py] = [x + chance() * w, y + chance() * h];
    const r = (0.18 + chance() * 0.34) * Math.min(260, Math.max(w, h));
    const pool = ctx.createRadialGradient(px, py, r * 0.2, px, py, r);
    pool.addColorStop(0, colour);
    pool.addColorStop(0.75, colour);
    pool.addColorStop(1, 'transparent');
    ctx.globalAlpha = strength * (0.08 + chance() * 0.16);
    ctx.fillStyle = pool;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  ctx.restore();
}

export interface Look {
  seed: number;
  fill?: string;
  strength?: number;
  width?: number;
  wobble?: number;
  /** Corners get one line per side; round shapes one line all around. */
  corners?: boolean;
  /** Shading on the side away from the light. */
  shade?: number;
}

/** A solid thing: paper so nothing shines through, colour, shading, then the outline. */
export function thing(ctx: Context, shape: Path, look: Look): void {
  const { seed, fill, strength = 0.6, width = 2, wobble = 1, corners = false, shade = 0 } = look;
  trace(ctx, shape);
  ctx.fillStyle = paperColour;
  ctx.fill();
  if (fill) wash(ctx, shape, fill, { seed, strength });
  if (shade > 0) {
    const { x, y, w, h } = bounds(shape);
    ctx.save();
    trace(ctx, shape);
    ctx.clip();
    hatch(ctx, box(x + w * (1 - shade), y, w * shade, h), { seed: seed + 3, gap: 5, width: 0.9 });
    ctx.restore();
  }
  const first = shape[0];
  if (corners) edges(ctx, shape, { seed, width, wobble });
  else if (first) ink(ctx, [...shape, first], { seed, width, wobble });
}

/** A tube along a path, such as a pipe: outline, colour and a few joints. */
export function tube(
  ctx: Context,
  path: Path,
  radius: number,
  look: { seed: number; fill?: string; width?: number },
): void {
  const sides = (sign: number): Point[] =>
    path.map((p, i) => {
      const a = path[Math.max(0, i - 1)] ?? p;
      const b = path[Math.min(path.length - 1, i + 1)] ?? p;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [
        p[0] - ((b[1] - a[1]) / length) * radius * sign,
        p[1] + ((b[0] - a[0]) / length) * radius * sign,
      ];
    });
  const [left, right] = [sides(1), sides(-1)];
  const shape = [...left, ...[...right].reverse()];
  trace(ctx, shape);
  ctx.fillStyle = paperColour;
  ctx.fill();
  if (look.fill) wash(ctx, shape, look.fill, { seed: look.seed });
  const pen = { seed: look.seed, width: look.width ?? 2, wobble: 0.9 };
  ink(ctx, left, pen);
  ink(ctx, right, { ...pen, seed: look.seed + 1 });
  // A second, thinner line on the lower side gives it a round belly.
  ink(
    ctx,
    path.map((p, i) => {
      const q = left[i] ?? p;
      return [p[0] + (q[0] - p[0]) * 0.55, p[1] + (q[1] - p[1]) * 0.55];
    }),
    { seed: look.seed + 2, width: 0.9, wobble: 0.9 },
  );
}
