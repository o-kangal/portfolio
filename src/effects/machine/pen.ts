// The second hand: a thin, nervous pen that fills surfaces with small marks, and paint with far
// more water than pigment. Ink and paint live on separate sheets, so colour can spread on its own.
import { board } from './boards';
import { curve, ink, nib, oval, random, type Context, type Path, type Point } from './ink';

export const paper = '#f6f1e6';
export const black = '#2f2a26';

/** One layer of the drawing: its ink, and the paint every layer shares. */
export interface Sheet {
  ink: Context;
  water: Context;
  /** Marks too small for the eye: only the lens, or coming closer, shows them. */
  fine?: Context;
  /** The only stretch of the drawing that is wanted. */
  only?: { x: number; y: number; w: number; h: number };
}

const all = (s: Sheet): Context[] => (s.fine ? [s.ink, s.water, s.fine] : [s.ink, s.water]);

export const tint = {
  earth: '#c9a56a',
  rust: '#b9694a',
  slate: '#7d93a3',
  moss: '#8f9a6b',
  rose: '#c98f86',
  bone: '#ddceb0',
  plum: '#8d7f97',
  brass: '#c2963f',
} as const;

type Chance = () => number;

export function trace(ctx: Context, shape: Path): void {
  ctx.beginPath();
  for (const [x, y] of shape) ctx.lineTo(x, y);
  ctx.closePath();
}

export function bounds(shape: Path): { x: number; y: number; w: number; h: number } {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Whether a shape lies outside what is wanted. A little generous, since rooms lean. */
export function away(s: Sheet, shape: Path): boolean {
  if (!s.only) return false;
  const { x, y, w, h } = bounds(shape);
  const { only } = s;
  return (
    x > only.x + only.w + 70 ||
    x + w < only.x - 70 ||
    y > only.y + only.h + 70 ||
    y + h < only.y - 70
  );
}

/** Draws on both sheets, turned around a point: nothing in this house stands straight. */
export function leaning(s: Sheet, x: number, y: number, angle: number, draw: () => void): void {
  for (const ctx of all(s)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
  }
  draw();
  for (const ctx of all(s)) ctx.restore();
}

export function within(s: Sheet, shape: Path, draw: () => void): void {
  const pens = s.fine ? [s.ink, s.fine] : [s.ink];
  for (const ctx of pens) {
    ctx.save();
    trace(ctx, shape);
    ctx.clip();
  }
  draw();
  for (const ctx of pens) ctx.restore();
}

// --- Pen ------------------------------------------------------------------------------------

/** A quick short mark, slightly bent. */
export function hair(
  ctx: Context,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  chance: Chance,
  width = 0.45,
): void {
  const bend = (chance() - 0.5) * Math.min(3, Math.hypot(x2 - x1, y2 - y1) * 0.09);
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  ctx.lineWidth = width * nib.scale * (0.7 + chance() * 0.6);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx - ((y2 - y1) / length) * bend, my + ((x2 - x1) / length) * bend, x2, y2);
  ctx.stroke();
}

/** A line drawn as one draws when looking for it: once, and partly once more beside it. */
export function sketch(ctx: Context, path: Path, seed: number, width = 1): void {
  ink(ctx, path, { seed, width, wobble: 0.75, colour: black });
  const chance = random(seed + 99);
  if (path.length < 2 || chance() < 0.25) return;
  const from = Math.floor(path.length * chance() * 0.4);
  const part = path.slice(
    from,
    Math.max(from + 2, Math.ceil(path.length * (0.6 + chance() * 0.4))),
  );
  const [dx, dy] = [(chance() - 0.5) * 1.5, (chance() - 0.5) * 1.5];
  ink(
    ctx,
    part.map(([x, y]) => [x + dx, y + dy]),
    { seed: seed + 1, width: width * 0.45, wobble: 1.1, colour: black },
  );
}

export const closed = (shape: Path): Point[] => {
  const first = shape[0];
  return first ? [...shape, first] : [];
};

/** An outline with corners: each side on its own, crossing a little at the ends. */
export function outline(ctx: Context, shape: Path, seed: number, width = 1): void {
  for (const [i, a] of shape.entries()) {
    const b = shape[(i + 1) % shape.length] ?? a;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const over = Math.min(2.2, length * 0.05);
    const [ux, uy] = [((b[0] - a[0]) / length) * over, ((b[1] - a[1]) / length) * over];
    sketch(
      ctx,
      [
        [a[0] - ux, a[1] - uy],
        [b[0] + ux, b[1] + uy],
      ],
      seed + i * 7,
      width,
    );
  }
}

/** Fine parallel shading; `ease` lets it thin out toward one side. */
export function shade(
  s: Sheet,
  shape: Path,
  seed: number,
  {
    angle = 0.9,
    gap = 2.6,
    width = 0.38,
    ease = 0,
    shadow = false,
  }: { angle?: number; gap?: number; width?: number; ease?: number; shadow?: boolean } = {},
): void {
  if (away(s, shape)) return;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  const reach = Math.hypot(w, h) / 2;
  const [cx, cy] = [x + w / 2, y + h / 2];
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  within(s, shape, () => {
    let d = -reach;
    while (d < reach) {
      const share = (d + reach) / (2 * reach);
      const [from, to] = [-reach * (0.7 + chance() * 0.4), reach * (0.7 + chance() * 0.4)];
      if (chance() > ease * share) {
        hair(
          shadow ? s.ink : (s.fine ?? s.ink),
          cx - uy * d + ux * from,
          cy + ux * d + uy * from,
          cx - uy * d + ux * to,
          cy + ux * d + uy * to,
          chance,
          width,
        );
      }
      d += gap * (0.7 + chance() * 0.6) * (1 + ease * share * 2);
    }
  });
}

// --- Water ----------------------------------------------------------------------------------

let pool: HTMLCanvasElement | undefined;

/** `near` paints small things with a small brush, for whoever looks from close by. */
export const brush = { near: false };

/**
 * Paint with a lot of water: it pools in places, leaves others nearly dry, misses the line and
 * dries with a darker rim.
 */
export function water(s: Sheet, shape: Path, colour: string, seed: number, strength = 1): void {
  if (away(s, shape)) return;
  pool ??= board(1, 1).canvas;
  const pen = pool.getContext('2d');
  if (!pen) return;
  const m = s.water.getTransform();
  const real = shape.map(([x, y]): Point => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const scale = Math.hypot(m.a, m.b);
  const chance = random(seed);
  const { x, y, w, h } = bounds(real);
  const edge = brush.near
    ? Math.min(5 * scale, Math.max(w, h) * 0.085, Math.min(w, h) * 0.22)
    : 5 * scale;
  const [left, top] = [Math.floor(x - edge * 2), Math.floor(y - edge * 2)];
  const [wide, high] = [Math.ceil(w + edge * 4), Math.ceil(h + edge * 4)];
  if (pool.width < wide || pool.height < high) {
    pool.width = Math.max(pool.width, wide);
    pool.height = Math.max(pool.height, high);
  }
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalCompositeOperation = 'source-over';
  pen.globalAlpha = 1;
  pen.clearRect(0, 0, wide, high);
  pen.translate(-left, -top);
  const [ox, oy] = [(chance() - 0.5) * edge, (chance() - 0.5) * edge];
  const loose = curve(
    real
      .filter((_, i) => real.length < 9 || i % Math.ceil(real.length / 26) === 0)
      .map(([px, py]): Point => [
        px + ox + (chance() - 0.5) * edge,
        py + oy + (chance() - 0.5) * edge,
      ]),
    real.length > 8,
  );
  const spot = (px: number, py: number, r: number, alpha: number): void => {
    const g = pen.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, colour);
    g.addColorStop(0.6, colour);
    g.addColorStop(1, `${colour}00`);
    pen.globalAlpha = alpha;
    pen.fillStyle = g;
    pen.fillRect(px - r, py - r, r * 2, r * 2);
  };
  pen.save();
  trace(pen, loose);
  pen.clip();
  pen.globalAlpha = 0.2 * strength;
  pen.fillStyle = colour;
  pen.fillRect(left, top, wide, high);
  const size = Math.max(w, h);
  const spots = Math.min(16, 4 + Math.round((w * h) / (9000 * scale * scale)));
  for (let i = 0; i < spots; i++) {
    spot(
      x + chance() * w,
      y + (0.25 + chance() * 0.85) * h,
      size * (0.12 + chance() * 0.3),
      (0.06 + chance() * 0.2) * strength,
    );
  }
  pen.restore();
  pen.globalAlpha = 0.3 * strength;
  pen.strokeStyle = colour;
  pen.lineWidth = Math.min(1.5 * scale, brush.near ? edge * 0.5 : Infinity);
  trace(pen, loose);
  pen.stroke();
  // Drops of clean water push the pigment away.
  pen.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < Math.ceil(spots / 2); i++) {
    const [px, py, r] = [x + chance() * w, y + chance() * h * 0.7, size * (0.08 + chance() * 0.22)];
    const g = pen.createRadialGradient(px, py, r * 0.3, px, py, r);
    g.addColorStop(0, 'rgba(0,0,0,.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    pen.globalAlpha = 0.8;
    pen.fillStyle = g;
    pen.fillRect(px - r, py - r, r * 2, r * 2);
  }
  s.water.save();
  s.water.setTransform(1, 0, 0, 1, 0, 0);
  s.water.globalCompositeOperation = 'source-over';
  s.water.drawImage(pool, 0, 0, wide, high, left, top, wide, high);
  s.water.restore();
}

export function erase(ctx: Context, shape: Path): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  trace(ctx, shape);
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.restore();
}

/** Something solid: it hides what is behind it, on every sheet, before it is drawn. */
export function solid(
  s: Sheet,
  shape: Path,
  look: { seed: number; colour?: string; strength?: number; width?: number; round?: boolean },
): void {
  if (away(s, shape)) return;
  trace(s.ink, shape);
  s.ink.fillStyle = paper;
  s.ink.fill();
  erase(s.water, shape);
  if (s.fine) erase(s.fine, shape);
  if (look.colour) water(s, shape, look.colour, look.seed, look.strength ?? 1);
  if (look.round) sketch(s.ink, closed(shape), look.seed, look.width ?? 1);
  else outline(s.ink, shape, look.seed, look.width ?? 1);
}

// --- Surfaces -------------------------------------------------------------------------------

export function bricks(s: Sheet, shape: Path, seed: number, high = 6.5): void {
  if (away(s, shape)) return;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  const wide = high * 2.3;
  // Plaster still covers some of it.
  const plaster = Array.from(
    { length: 3 },
    () => [x + chance() * w, y + chance() * h, 16 + chance() * 34] as const,
  );
  within(s, shape, () => {
    for (let row = 0; row * high < h; row++) {
      for (let col = -1; col * wide < w; col++) {
        const bx = x + col * wide + (row % 2) * wide * 0.5 + (chance() - 0.5);
        const by = y + row * high + (chance() - 0.5) * 0.7;
        const covered = plaster.some(([px, py, r]) => Math.hypot(bx - px, (by - py) * 1.5) < r);
        if (covered || chance() < 0.05) continue;
        // From afar a few bricks are enough to say "wall".
        const pen = chance() < 0.3 ? s.ink : (s.fine ?? s.ink);
        const [bw, bh] = [wide - 1.6 - chance(), high - 1.5];
        hair(pen, bx, by, bx + bw, by, chance, 0.5);
        hair(pen, bx + bw, by, bx + bw, by + bh, chance, 0.45);
        hair(pen, bx + bw, by + bh, bx, by + bh, chance, 0.6);
        hair(pen, bx, by + bh, bx, by, chance, 0.4);
        if (chance() < 0.2) {
          for (let k = 1; k < 6; k++)
            hair(
              s.ink,
              bx + (k * bw) / 6,
              by + 0.6,
              bx + (k * bw) / 6 - 1.4,
              by + bh,
              chance,
              0.32,
            );
        }
      }
    }
  });
}

export function planks(s: Sheet, shape: Path, seed: number, wide = 11, flat = false): void {
  if (away(s, shape)) return;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  const small = s.fine ?? s.ink;
  const line = (a: number, b: number, c: number, d: number, width: number): void =>
    flat
      ? hair(width < 0.5 ? small : s.ink, x + b, y + a, x + d, y + c, chance, width)
      : hair(width < 0.5 ? small : s.ink, x + a, y + b, x + c, y + d, chance, width);
  const [across, down] = flat ? [h, w] : [w, h];
  within(s, shape, () => {
    let at = 0;
    while (at < across) {
      const size = wide * (0.75 + chance() * 0.5);
      line(at, 0, at + (chance() - 0.5) * 1.6, down, 0.75);
      if (chance() < 0.5)
        line(at + 1.1, down * chance() * 0.3, at + 1.1, down * (0.5 + chance() * 0.5), 0.35);
      // Grain, nails, a joint, sometimes a knot.
      for (let g = 0; g < 4; g++) {
        const [t, from] = [at + size * (0.2 + chance() * 0.65), chance() * down];
        line(
          t,
          from,
          t + (chance() - 0.5) * 1.5,
          Math.min(down, from + 8 + chance() * down * 0.4),
          0.28,
        );
      }
      const joint = (0.15 + chance() * 0.7) * down;
      line(at, joint, at + size, joint + (chance() - 0.5), 0.6);
      for (const n of [joint - 3, joint + 3, 3, down - 3])
        line(at + size / 2 - 0.4, n, at + size / 2 + 0.5, n + 0.3, 1.1);
      if (chance() < 0.3) {
        const [kx, ky] = [at + size / 2, chance() * down];
        const knot = oval(flat ? x + ky : x + kx, flat ? y + kx : y + ky, 1.5, 2.6);
        ink(small, knot, { seed: seed + Math.round(ky), width: 0.5, wobble: 0.4, colour: black });
      }
      at += size;
    }
  });
}

export function shingles(s: Sheet, shape: Path, seed: number, size = 11): void {
  if (away(s, shape)) return;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  within(s, shape, () => {
    for (let row = 0; row * size * 0.72 < h + size; row++) {
      for (let col = -1; col * size < w + size; col++) {
        const px = x + col * size + (row % 2) * size * 0.5 + (chance() - 0.5) * 1.4;
        const py = y + row * size * 0.72 + (chance() - 0.5) * 1.2;
        const drop = chance() < 0.06 ? 3 : 0;
        ink(
          s.ink,
          [
            [px, py - size * 0.6],
            [px + 0.4, py + drop],
            [px + size * 0.5, py + 1.8 + drop],
            [px + size * 0.92, py + drop],
            [px + size * 0.95, py - size * 0.6],
          ],
          {
            seed: seed + row * 71 + col,
            width: 0.62,
            wobble: 0.5,
            colour: black,
          },
        );
        const marks = chance() < 0.3 ? 5 : 2;
        for (let k = 0; k < marks; k++) {
          const mx = px + size * (0.15 + chance() * 0.7);
          hair(s.fine ?? s.ink, mx, py - size * 0.5, mx, py - chance() * 2, chance, 0.3);
        }
      }
    }
  });
}

/** Sheets of metal, riveted over each other, repaired more than once. */
export function plating(s: Sheet, shape: Path, seed: number, size = 38): void {
  if (away(s, shape)) return;
  const { x, y, w, h } = bounds(shape);
  const chance = random(seed);
  within(s, shape, () => {
    const sheet = (px: number, py: number, pw: number, ph: number, id: number): void => {
      const corners: Path = [
        [px, py],
        [px + pw, py + (chance() - 0.5) * 3],
        [px + pw + (chance() - 0.5) * 3, py + ph],
        [px, py + ph],
      ];
      trace(s.ink, corners);
      s.ink.fillStyle = paper;
      s.ink.fill();
      if (s.fine) erase(s.fine, corners);
      outline(s.ink, corners, id, 0.65);
      for (let i = 4; i < pw - 2; i += 6)
        for (const dy of [2.6, ph - 2.6]) dot(s.fine ?? s.ink, px + i, py + dy, 0.7);
      for (let i = 7; i < ph - 4; i += 6)
        for (const dx of [2.6, pw - 2.6]) dot(s.fine ?? s.ink, px + dx, py + i, 0.7);
      const streaks = Math.round(chance() * 9);
      for (let i = 0; i < streaks; i++) {
        const sx = px + 4 + chance() * (pw - 8);
        hair(
          s.fine ?? s.ink,
          sx,
          py + 4,
          sx + (chance() - 0.5),
          py + 6 + chance() * ph * 0.8,
          chance,
          0.28,
        );
      }
      if (chance() < 0.3) {
        for (let i = 0; i < ph - 5; i += 2)
          hair(
            s.ink,
            px + pw - 4,
            py + 3 + i,
            px + pw - 5 - chance() * pw * 0.4,
            py + 4 + i,
            chance,
            0.3,
          );
      }
    };
    for (let row = 0; row * size * 0.8 < h; row++) {
      let at = -chance() * size * 0.6;
      while (at < w) {
        const pw = size * (0.7 + chance() * 0.9);
        sheet(x + at, y + row * size * 0.8, pw, size * 0.84, seed + row * 90 + Math.round(at));
        at += pw * 0.97;
      }
    }
    for (let i = 0; i < 3; i++) {
      const [pw, ph] = [10 + chance() * 16, 8 + chance() * 12];
      sheet(x + chance() * (w - pw), y + chance() * (h - ph), pw, ph, seed + 900 + i);
    }
  });
}

export function dot(ctx: Context, x: number, y: number, r: number): void {
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}
