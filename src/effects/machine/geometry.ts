// What moves, as triangles. It takes the same strokes a canvas takes, but keeps them as shapes the
// graphics card can look at from anywhere: from afar, through the lens, or at a door, without
// anything being drawn again.
import type { Context, Point } from './ink';

/** x, y, u, v, red, green, blue, alpha, distance from the middle of a line, half its width. */
export const stride = 10;

type Matrix = readonly [number, number, number, number, number, number];
type Colour = readonly [number, number, number, number];
interface Vertex {
  x: number;
  y: number;
  u: number;
  v: number;
  e: number;
}
export interface Batch {
  image: HTMLCanvasElement | undefined;
  from: number;
  count: number;
}

const colours = new Map<string, Colour>();
function parse(style: string): Colour {
  const known = colours.get(style);
  if (known) return known;
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(style);
  if (!hex) throw new Error(`Write this colour as #rrggbbaa: ${style}`);
  const n = parseInt(hex[1] ?? '', 16);
  const colour: Colour = [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
    hex[2] ? parseInt(hex[2], 16) / 255 : 1,
  ];
  colours.set(style, colour);
  return colour;
}

const cross = (a: Point, b: Point, c: Point): number =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Cuts a simple shape into triangles, as indices of its points. */
export function triangles(shape: readonly Point[]): number[] {
  const n = shape.length;
  if (n < 3) return [];
  let area = 0;
  let convex = true;
  let turn = 0;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [shape[i], shape[(i + 1) % n], shape[(i + 2) % n]];
    if (!a || !b || !c) continue;
    area += a[0] * b[1] - b[0] * a[1];
    const z = cross(a, b, c);
    if (Math.abs(z) > 1e-6) {
      if (turn !== 0 && Math.sign(z) !== turn) convex = false;
      turn ||= Math.sign(z);
    }
  }
  const out: number[] = [];
  if (convex) {
    for (let i = 1; i < n - 1; i++) out.push(0, i, i + 1);
    return out;
  }
  // Ears are cut off one after the other.
  const way = area > 0 ? 1 : -1;
  const left = Array.from({ length: n }, (_, i) => i);
  let guard = n * 2;
  let i = 0;
  while (left.length > 3 && guard > 0) {
    const m = left.length;
    const [p, q, r] = [left[i % m] ?? 0, left[(i + 1) % m] ?? 0, left[(i + 2) % m] ?? 0];
    const [a, b, c] = [shape[p], shape[q], shape[r]];
    let ear = false;
    if (a && b && c && cross(a, b, c) * way > 0) {
      ear = true;
      for (const k of left) {
        if (k === p || k === q || k === r) continue;
        const d = shape[k];
        if (d && cross(a, b, d) * way > 0 && cross(b, c, d) * way > 0 && cross(c, a, d) * way > 0) {
          ear = false;
          break;
        }
      }
    }
    if (ear) {
      out.push(p, q, r);
      left.splice((i + 1) % m, 1);
      guard = left.length * 2;
    } else {
      i++;
      guard--;
    }
  }
  // A shape that crosses itself: whatever is left is filled as it is.
  for (let k = 1; k < left.length - 1; k++) out.push(left[0] ?? 0, left[k] ?? 0, left[k + 1] ?? 0);
  return out;
}

interface State {
  m: Matrix;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
  clipping: readonly Point[] | undefined;
  dash: readonly number[];
}

export class Geometry {
  data = new Float32Array(stride * 30000);
  /** Vertices so far. */
  count = 0;
  readonly batches: Batch[] = [];

  fillStyle = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  globalAlpha = 1;
  lineDashOffset = 0;
  lineCap = 'round';
  lineJoin = 'round';
  private m: Matrix = [1, 0, 0, 1, 0, 0];
  private stack: State[] = [];
  private clipping: readonly Point[] | undefined;
  private dash: readonly number[] = [];
  private paths: Point[][] = [];

  /** Starts a new drawing. */
  begin(): Context {
    this.count = 0;
    this.batches.length = 0;
    this.stack = [];
    this.m = [1, 0, 0, 1, 0, 0];
    this.clipping = undefined;
    this.dash = [];
    this.paths = [];
    this.globalAlpha = 1;
    return this as unknown as Context;
  }

  save(): void {
    const { m, fillStyle, strokeStyle, lineWidth, globalAlpha, clipping, dash } = this;
    this.stack.push({ m, fillStyle, strokeStyle, lineWidth, globalAlpha, clipping, dash });
  }
  restore(): void {
    const state = this.stack.pop();
    if (state) Object.assign(this, state);
  }
  transform(a: number, b: number, c: number, d: number, e: number, f: number): void {
    const [g, h, i, j, k, l] = this.m;
    this.m = [
      g * a + i * b,
      h * a + j * b,
      g * c + i * d,
      h * c + j * d,
      g * e + i * f + k,
      h * e + j * f + l,
    ];
  }
  translate(x: number, y: number): void {
    this.transform(1, 0, 0, 1, x, y);
  }
  scale(x: number, y: number): void {
    this.transform(x, 0, 0, y, 0, 0);
  }
  rotate(a: number): void {
    this.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0);
  }
  setLineDash(dash: readonly number[]): void {
    this.dash = dash;
  }
  getLineDash(): readonly number[] {
    return this.dash;
  }

  private at(x: number, y: number): Point {
    const [a, b, c, d, e, f] = this.m;
    return [a * x + c * y + e, b * x + d * y + f];
  }
  private size(): number {
    const [a, b, c, d] = this.m;
    return Math.sqrt(Math.abs(a * d - b * c));
  }

  beginPath(): void {
    this.paths = [];
  }
  moveTo(x: number, y: number): void {
    this.paths.push([this.at(x, y)]);
  }
  lineTo(x: number, y: number): void {
    const path = this.paths.at(-1);
    if (path) path.push(this.at(x, y));
    else this.moveTo(x, y);
  }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    const path = this.paths.at(-1);
    const a = path?.at(-1);
    if (!path || !a) return;
    const [c, b] = [this.at(cx, cy), this.at(x, y)];
    const steps = Math.min(12, Math.max(4, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)));
    for (let i = 1; i <= steps; i++) {
      const [t, u] = [i / steps, 1 - i / steps];
      path.push([
        u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
      ]);
    }
  }
  closePath(): void {
    const path = this.paths.at(-1);
    const first = path?.[0];
    if (path && first) path.push(first);
  }
  rect(x: number, y: number, w: number, h: number): void {
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
  }
  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    turn: number,
    from: number,
    to: number,
  ): void {
    const sweep = Math.min(Math.PI * 2, to - from);
    const steps = Math.min(
      40,
      Math.max(7, Math.ceil(sweep * 1.4 + Math.max(rx, ry) * this.size() * 0.5)),
    );
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let i = 0; i <= steps; i++) {
      const a = from + (sweep * i) / steps;
      const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
      this.lineTo(cx + x * c - y * s, cy + x * s + y * c);
    }
  }
  arc(cx: number, cy: number, r: number, from: number, to: number): void {
    this.ellipse(cx, cy, r, r, 0, from, to);
  }

  /** Everything after this stays inside the path, which has to be convex. */
  clip(): void {
    const path = this.paths[0];
    if (!path || path.length < 3) return;
    let area = 0;
    for (const [i, a] of path.entries()) {
      const b = path[(i + 1) % path.length] ?? a;
      area += a[0] * b[1] - b[0] * a[1];
    }
    this.clipping = area > 0 ? path : [...path].reverse();
  }

  private room(vertices: number): void {
    const need = (this.count + vertices) * stride;
    if (need <= this.data.length) return;
    const larger = new Float32Array(Math.max(need, this.data.length * 2));
    larger.set(this.data);
    this.data = larger;
  }
  private put(p: Vertex, colour: Colour, alpha: number, half: number): void {
    const { data } = this;
    let i = this.count * stride;
    data[i++] = p.x;
    data[i++] = p.y;
    data[i++] = p.u;
    data[i++] = p.v;
    data[i++] = colour[0];
    data[i++] = colour[1];
    data[i++] = colour[2];
    data[i++] = colour[3] * alpha;
    data[i++] = p.e;
    data[i] = half;
    this.count++;
  }
  private triangle(a: Vertex, b: Vertex, c: Vertex, colour: Colour, half: number): void {
    const alpha = this.globalAlpha;
    if (!this.clipping) {
      this.room(3);
      this.put(a, colour, alpha, half);
      this.put(b, colour, alpha, half);
      this.put(c, colour, alpha, half);
      return;
    }
    // Sutherland and Hodgman: one side of the clipping shape after the other.
    let shape: Vertex[] = [a, b, c];
    const { clipping } = this;
    for (let i = 0; i < clipping.length && shape.length > 2; i++) {
      const [p, q] = [clipping[i], clipping[(i + 1) % clipping.length]];
      if (!p || !q || (p[0] === q[0] && p[1] === q[1])) continue;
      const side = (v: Vertex): number =>
        (q[0] - p[0]) * (v.y - p[1]) - (q[1] - p[1]) * (v.x - p[0]);
      const next: Vertex[] = [];
      for (const [k, v] of shape.entries()) {
        const w = shape[(k + 1) % shape.length] ?? v;
        const [sv, sw] = [side(v), side(w)];
        if (sv >= 0) next.push(v);
        if (sv >= 0 !== sw >= 0) {
          const t = sv / (sv - sw);
          next.push({
            x: v.x + (w.x - v.x) * t,
            y: v.y + (w.y - v.y) * t,
            u: v.u + (w.u - v.u) * t,
            v: v.v + (w.v - v.v) * t,
            e: v.e + (w.e - v.e) * t,
          });
        }
      }
      shape = next;
    }
    const [first] = shape;
    if (!first) return;
    this.room((shape.length - 2) * 3);
    for (let i = 1; i < shape.length - 1; i++) {
      const [v, w] = [shape[i], shape[i + 1]];
      if (!v || !w) continue;
      this.put(first, colour, alpha, half);
      this.put(v, colour, alpha, half);
      this.put(w, colour, alpha, half);
    }
  }
  private batch(image: HTMLCanvasElement | undefined, draw: () => void): void {
    const from = this.count;
    draw();
    const added = this.count - from;
    if (added === 0) return;
    const last = this.batches.at(-1);
    // Plain colour doesn't care which picture is at hand.
    if (last && (image === undefined || last.image === undefined || last.image === image)) {
      last.image ??= image;
      last.count += added;
    } else this.batches.push({ image, from, count: added });
  }

  fill(): void {
    const colour = parse(this.fillStyle);
    if (colour[3] * this.globalAlpha < 0.004) return;
    this.batch(undefined, () => {
      for (const path of this.paths) {
        const shape = path.filter((p, i) => {
          const q = path[i - 1] ?? path.at(-1);
          return !q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.01;
        });
        const points = shape.map(([x, y]): Vertex => ({ x, y, u: 0, v: 0, e: 0 }));
        const order = triangles(shape);
        for (let i = 0; i < order.length; i += 3) {
          const [a, b, c] = [
            points[order[i] ?? 0],
            points[order[i + 1] ?? 0],
            points[order[i + 2] ?? 0],
          ];
          if (a && b && c) this.triangle(a, b, c, colour, 0);
        }
      }
    });
  }
  fillRect(x: number, y: number, w: number, h: number): void {
    this.paths = [];
    this.rect(x, y, w, h);
    this.fill();
  }
  strokeRect(x: number, y: number, w: number, h: number): void {
    this.paths = [];
    this.rect(x, y, w, h);
    this.stroke();
  }

  /** A band between two lines, as the unsteady pen makes them. */
  ribbon(left: readonly Point[], right: readonly Point[]): void {
    const colour = parse(this.fillStyle);
    this.batch(undefined, () => {
      for (let i = 0; i < left.length - 1; i++) {
        const [a, b, c, d] = [left[i], left[i + 1], right[i], right[i + 1]];
        if (!a || !b || !c || !d) continue;
        const [pa, pb, pc, pd] = [this.at(...a), this.at(...b), this.at(...c), this.at(...d)];
        // A little wider than it is, so the card can soften its edge.
        const half = Math.hypot(pa[0] - pc[0], pa[1] - pc[1]) / 2;
        const more = Math.hypot(pb[0] - pd[0], pb[1] - pd[1]) / 2;
        const h = (half + more) / 2 || 0.01;
        const grow = 1 + 0.9 / h;
        const out = (p: Point, q: Point, e: number): Vertex => {
          const [mx, my] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
          return {
            x: mx + (p[0] - mx) * grow,
            y: my + (p[1] - my) * grow,
            u: 0,
            v: 0,
            e: e * (h + 0.9),
          };
        };
        const [va, vb, vc, vd] = [out(pa, pc, 1), out(pb, pd, 1), out(pc, pa, -1), out(pd, pb, -1)];
        this.triangle(va, vb, vc, colour, h);
        this.triangle(vb, vd, vc, colour, h);
      }
    });
  }

  stroke(): void {
    const colour = parse(this.strokeStyle);
    const half = (this.lineWidth * this.size()) / 2;
    if (colour[3] * this.globalAlpha < 0.004 || half <= 0) return;
    this.batch(undefined, () => {
      for (const path of this.paths) {
        if (this.dash.length === 0) this.line(path, half, colour);
        else for (const piece of this.pieces(path)) this.line(piece, half, colour);
      }
    });
  }
  private pieces(path: readonly Point[]): Point[][] {
    const size = this.size();
    const dash = this.dash.map((d) => d * size);
    const total = dash.reduce((a, b) => a + b, 0);
    if (total < 0.1) return [[...path]];
    let at = (((this.lineDashOffset * size) % total) + total) % total;
    let k = 0;
    while (at >= (dash[k] ?? 1)) {
      at -= dash[k] ?? 1;
      k = (k + 1) % dash.length;
    }
    const out: Point[][] = [];
    let current: Point[] = k % 2 === 0 && path[0] ? [path[0]] : [];
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]];
      if (!a || !b) continue;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let done = 0;
      while (long - done > (dash[k] ?? 1) - at) {
        done += (dash[k] ?? 1) - at;
        at = 0;
        const p: Point = [
          a[0] + ((b[0] - a[0]) * done) / long,
          a[1] + ((b[1] - a[1]) * done) / long,
        ];
        if (k % 2 === 0) {
          current.push(p);
          out.push(current);
          current = [];
        } else current = [p];
        k = (k + 1) % dash.length;
      }
      at += long - done;
      if (k % 2 === 0) current.push(b);
    }
    if (current.length > 1) out.push(current);
    return out;
  }
  private line(raw: readonly Point[], half: number, colour: Colour): void {
    const path = raw.filter((p, i) => {
      const q = raw[i - 1];
      return !q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.02;
    });
    const n = path.length;
    const [first, last] = [path[0], path[n - 1]];
    if (n < 2 || !first || !last) return;
    const round = n > 2 && Math.abs(first[0] - last[0]) + Math.abs(first[1] - last[1]) < 0.02;
    const wide = half + 0.9;
    const edge: [Vertex, Vertex][] = [];
    for (const [i, p] of path.entries()) {
      const before = path[i - 1] ?? (round ? path[n - 2] : undefined);
      const after = path[i + 1] ?? (round ? path[1] : undefined);
      const unit = (a: Point | undefined, b: Point | undefined): Point | undefined => {
        if (!a || !b) return undefined;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      };
      const [d1, d2] = [unit(before, p), unit(p, after)];
      const d = d1 ?? d2 ?? [1, 0];
      const f = d2 ?? d1 ?? [1, 0];
      let [nx, ny] = [-(d[1] + f[1]), d[0] + f[0]];
      const l = Math.hypot(nx, ny);
      if (l < 0.2) [nx, ny] = [-d[1], d[0]];
      else {
        // Corners are drawn out to a point, but not too far.
        const reach = Math.min(1.7, 2 / l);
        [nx, ny] = [(nx / l) * reach, (ny / l) * reach];
      }
      edge.push([
        { x: p[0] + nx * wide, y: p[1] + ny * wide, u: 0, v: 0, e: wide },
        { x: p[0] - nx * wide, y: p[1] - ny * wide, u: 0, v: 0, e: -wide },
      ]);
    }
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [edge[i], edge[i + 1]];
      if (!a || !b) continue;
      this.triangle(a[0], b[0], a[1], colour, half);
      this.triangle(b[0], b[1], a[1], colour, half);
    }
    // Thick lines are things, and things have round ends.
    if (half > 1 && !round) {
      for (const [x, y] of [first, last]) {
        const middle: Vertex = { x, y, u: 0, v: 0, e: 0 };
        const rim = (k: number): Vertex => ({
          x: x + Math.cos(k * 0.785) * wide,
          y: y + Math.sin(k * 0.785) * wide,
          u: 0,
          v: 0,
          e: wide,
        });
        for (let k = 0; k < 8; k++) this.triangle(middle, rim(k), rim(k + 1), colour, half);
      }
    }
  }

  drawImage(image: HTMLCanvasElement, x: number, y: number, w: number, h: number): void {
    if (this.globalAlpha < 0.004) return;
    const corner = (px: number, py: number, u: number, v: number): Vertex => {
      const [cx, cy] = this.at(px, py);
      return { x: cx, y: cy, u, v, e: 0 };
    };
    const [a, b, c, d] = [
      corner(x, y, 0, 0),
      corner(x + w, y, 1, 0),
      corner(x + w, y + h, 1, 1),
      corner(x, y + h, 0, 1),
    ];
    const white: Colour = [1, 1, 1, 1];
    this.batch(image, () => {
      this.triangle(a, b, c, white, -1);
      this.triangle(a, c, d, white, -1);
    });
  }
}
