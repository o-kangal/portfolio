// What moves is drawn anew on every frame, with the same unsteady pen as what stands still.
import { box, ink, nib, type Context, type Path } from './ink';
import { black, closed, paper, trace } from './pen';

export const quad = (...p: [number, number][]): Path => p;
export const clamp = (v: number): number => Math.min(1, Math.max(0, v));
export const soft = (v: number): number => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
export const between = (v: number, from: number, to: number): number =>
  soft((v - from) / (to - from));
/** There and back again. */
export const visit = (v: number, from: number, here: number, leave: number, gone: number): number =>
  between(v, from, here) - between(v, leave, gone);

/** Which round a repeating job is in, and how far through it. */
export const round = (clock: number, period: number, start = 0): { n: number; u: number } => {
  const t = clock / period + start;
  return { n: Math.floor(t), u: t - Math.floor(t) };
};

/** A thin path is a pen line; a thick one is a thing, such as a handle, and keeps its size. */
export const stroke = (ctx: Context, path: Path, width: number, colour: string = black): void => {
  if (!nib.steady && width < 1.9 && ctx.getLineDash().length === 0) {
    ink(ctx, path, { seed: path.length * 7 + 3, width: width * 1.12, wobble: 0.7, colour });
    return;
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = width >= 1.9 ? width : width * nib.scale;
  ctx.beginPath();
  for (const [x, y] of path) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.strokeStyle = black;
};

export const block = (ctx: Context, shape: Path, width = 1, fill: string = paper): void => {
  trace(ctx, shape);
  ctx.fillStyle = paper;
  ctx.fill();
  if (fill !== paper) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (nib.steady) {
    ctx.strokeStyle = black;
    ctx.lineWidth = width * nib.scale;
    ctx.stroke();
    return;
  }
  ink(ctx, closed(shape), {
    seed: shape.length * 5 + 1,
    width: width * 1.1,
    wobble: 0.65,
    colour: black,
  });
};

/** A round bar: its two edges, and what is between them. */
export const rod = (ctx: Context, path: Path, width: number, fill: string = paper): void => {
  stroke(ctx, path, width);
  stroke(ctx, path, Math.max(1.9, width - 2.4 * nib.scale), fill);
};

export const page = (ctx: Context, x: number, y: number, a: number, k = 1): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(k, k);
  block(ctx, box(-8, -10, 16, 20), 0.9);
  for (let i = 0; i < 5; i++)
    stroke(
      ctx,
      [
        [-5.5, -6 + i * 3],
        [i === 4 ? 1 : 5.5, -6 + i * 3],
      ],
      0.6,
    );
  ctx.restore();
};
