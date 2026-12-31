// The still drawing as an engraver would keep it: not a picture but its lines. Each one is held
// by its middle and its breadth, so the card can draw it from anywhere, with a pen as fine as the
// distance asks for, and it is never blurred.
import { triangles } from './geometry';
import type { Context, Path, Point } from './ink';
import { black } from './pen';

/** Bytes for each corner: place, direction, half the breadth, then side and fineness, colour. */
export const span = 28;
/** Triangles that are left out together when they are out of the picture. */
const chunk = 1500;

/** Everything that was drawn, in its order, ready for the card. */
export interface Plate {
  corners: ArrayBuffer;
  order: Uint32Array;
  /** Stretches of the order, and the part of the drawing each is on: x, y, x, y. */
  chunks: readonly {
    from: number;
    count: number;
    box: readonly [number, number, number, number];
  }[];
}

type Matrix = readonly [number, number, number, number, number, number];
interface Spot {
  x: number;
  y: number;
  /** Half the breadth of the line here. */
  half: number;
}

/** What several pens draw on together. */
export class Engraving {
  private bytes = new ArrayBuffer(span * 65536);
  private floats = new Float32Array(this.bytes);
  private small = new Int8Array(this.bytes);
  private colours = new Uint8Array(this.bytes);
  private count = 0;
  private order = new Uint32Array(262144);
  private used = 0;

  corner(
    x: number,
    y: number,
    nx: number,
    ny: number,
    half: number,
    side: number,
    fine: number,
    colour: readonly number[],
  ): number {
    if ((this.count + 1) * span > this.bytes.byteLength) {
      const old = this.colours;
      this.bytes = new ArrayBuffer(old.length * 2);
      this.floats = new Float32Array(this.bytes);
      this.small = new Int8Array(this.bytes);
      this.colours = new Uint8Array(this.bytes);
      this.colours.set(old);
    }
    const at = this.count * span;
    this.floats.set([x, y, nx, ny, half], at / 4);
    this.small[at + 20] = side;
    this.small[at + 21] = fine;
    this.colours.set(colour, at + 24);
    return this.count++;
  }
  triangle(a: number, b: number, c: number): void {
    if (this.used + 3 > this.order.length) {
      const larger = new Uint32Array(this.order.length * 2);
      larger.set(this.order);
      this.order = larger;
    }
    this.order[this.used++] = a;
    this.order[this.used++] = b;
    this.order[this.used++] = c;
  }
  finish(): Plate {
    const chunks: { from: number; count: number; box: [number, number, number, number] }[] = [];
    for (let from = 0; from < this.used; from += chunk * 3) {
      const count = Math.min(chunk * 3, this.used - from);
      const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = from; i < from + count; i++) {
        const at = ((this.order[i] ?? 0) * span) / 4;
        const [x, y] = [this.floats[at] ?? 0, this.floats[at + 1] ?? 0];
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
      }
      chunks.push({ from, count, box });
    }
    return {
      corners: this.bytes.slice(0, this.count * span),
      order: this.order.slice(0, this.used),
      chunks,
    };
  }
}

const inside = (x: number, y: number, shape: Path): boolean => {
  let within = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = [shape[i], shape[j]];
    if (a && b && a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      within = !within;
  }
  return within;
};

/** Whether it never turns back, and which way it goes around: 0 if it does turn back. */
function turning(shape: Path): number {
  let way = 0;
  for (let i = 0; i < shape.length; i++) {
    const [a, b, c] = [0, 1, 2].map((k) => shape[(i + k) % shape.length]);
    if (!a || !b || !c) continue;
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-6) continue;
    if (way !== 0 && Math.sign(z) !== way) return 0;
    way = Math.sign(z);
  }
  return way;
}
/** What two shapes share. One of them has to be free of dents; otherwise the first stays whole. */
function common(shape: Path, clip: Path): Path {
  if (shape.every(([x, y]) => inside(x, y, clip))) return shape;
  let [cut, by, way] = [shape, clip, turning(clip)];
  if (way === 0) [cut, by, way] = [clip, shape, turning(shape)];
  if (way === 0) return shape;
  for (let i = 0; i < by.length && cut.length > 0; i++) {
    const [p, q] = [by[i], by[(i + 1) % by.length]];
    if (!p || !q || (p[0] === q[0] && p[1] === q[1])) continue;
    const side = ([x, y]: Point): number =>
      ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * way;
    const next: Point[] = [];
    for (const [k, a] of cut.entries()) {
      const b = cut[(k + 1) % cut.length] ?? a;
      const [sa, sb] = [side(a), side(b)];
      if (sa >= 0) next.push(a);
      if (sa >= 0 !== sb >= 0) {
        const t = sa / (sa - sb);
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    cut = next;
  }
  return cut;
}

const known = new Map<string, readonly number[]>();
function parse(style: string, alpha: number): readonly number[] {
  const key = `${style} ${String(alpha)}`;
  const there = known.get(key);
  if (there) return there;
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(style);
  if (!hex) throw new Error(`Write this colour as #rrggbbaa: ${style}`);
  const n = parseInt(hex[1] ?? '', 16);
  const a = (hex[2] ? parseInt(hex[2], 16) : 255) * alpha;
  const colour = [(n >> 16) & 255, (n >> 8) & 255, n & 255, Math.round(a)];
  known.set(key, colour);
  return colour;
}

interface State {
  m: Matrix;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
  globalCompositeOperation: string;
  clips: readonly Path[];
}

/**
 * When something small begins to show on the way in, from 1 (at once) to 127 (last of all): the
 * smaller it is, the nearer one has to be. 0 is for what always shows.
 */
const moment = (size: number): number =>
  1 + Math.round(126 * Math.min(1, Math.max(0, 1 - size / 22)));

/** A pen that understands what a canvas understands, as far as the still drawing needs it. */
export class Burin {
  fillStyle = '#000000';
  strokeStyle: string = black;
  lineWidth = 1;
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  lineCap = 'round';
  lineJoin = 'round';
  private m: Matrix = [1, 0, 0, 1, 0, 0];
  private clips: readonly Path[] = [];
  private stack: State[] = [];
  private paths: Point[][] = [];

  /** `fine` marks are those that only show from close by. */
  constructor(
    private readonly on: Engraving,
    private readonly fine: boolean,
  ) {}
  get pen(): Context {
    return this as unknown as Context;
  }

  save(): void {
    const { m, fillStyle, strokeStyle, lineWidth, globalAlpha, globalCompositeOperation, clips } =
      this;
    this.stack.push({
      m,
      fillStyle,
      strokeStyle,
      lineWidth,
      globalAlpha,
      globalCompositeOperation,
      clips,
    });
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
    // As many pieces as it takes to stay within a fiftieth of a unit.
    const bend = Math.hypot(a[0] - 2 * c[0] + b[0], a[1] - 2 * c[1] + b[1]);
    const steps = Math.min(12, Math.max(1, Math.ceil(Math.sqrt(bend / 0.16))));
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
      48,
      Math.max(12, Math.ceil(sweep * Math.sqrt(Math.max(rx, ry) * this.size()) * 2.4)),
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
  clip(): void {
    const [path] = this.paths;
    if (path) this.clips = [...this.clips, path];
  }

  fill(): void {
    // Nothing is ever rubbed out here: what comes later simply covers it.
    if (this.globalCompositeOperation === 'destination-out') return;
    const colour = parse(this.fillStyle, this.globalAlpha);
    for (const path of this.paths) {
      let shape: Path = path.filter((p, i) => {
        const q = path[i - 1] ?? path.at(-1);
        return !q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.005;
      });
      for (const clip of this.clips) shape = common(shape, clip);
      if (shape.length < 3) continue;
      const xs = shape.map((p) => p[0]);
      const ys = shape.map((p) => p[1]);
      const size = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
      const when = this.fine ? moment(size) : 0;
      const corners = shape.map(([x, y]) => this.on.corner(x, y, 0, 0, 0, 0, when, colour));
      const order = triangles(shape);
      for (let i = 0; i < order.length; i += 3) {
        const [a, b, c] = [
          corners[order[i] ?? 0],
          corners[order[i + 1] ?? 0],
          corners[order[i + 2] ?? 0],
        ];
        if (a !== undefined && b !== undefined && c !== undefined) this.on.triangle(a, b, c);
      }
    }
  }
  fillRect(x: number, y: number, w: number, h: number): void {
    this.paths = [];
    this.rect(x, y, w, h);
    this.fill();
  }
  stroke(): void {
    const half = (this.lineWidth * this.size()) / 2;
    const colour = parse(this.strokeStyle, this.globalAlpha);
    for (const path of this.paths)
      this.line(
        path.map(([x, y]) => ({ x, y, half })),
        colour,
      );
  }
  /** A band between two lines, as the unsteady pen makes them. */
  ribbon(left: Path, right: Path): void {
    const line = left.map((a, i): Spot => {
      const b = right[i] ?? a;
      const [p, q] = [this.at(...a), this.at(...b)];
      return {
        x: (p[0] + q[0]) / 2,
        y: (p[1] + q[1]) / 2,
        half: Math.hypot(p[0] - q[0], p[1] - q[1]) / 2,
      };
    });
    this.line(line, parse(this.fillStyle, this.globalAlpha));
  }

  private line(raw: readonly Spot[], colour: readonly number[]): void {
    const path = raw.filter((p, i) => {
      const q = raw[i - 1];
      return !q || Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 0.01;
    });
    if (this.clips.length === 0) {
      this.band(path, colour);
      return;
    }
    // Only the stretches that are inside of everything.
    let run: Spot[] = [];
    const end = (): void => {
      if (run.length > 1) this.band(run, colour);
      run = [];
    };
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]];
      if (!a || !b) continue;
      const cuts = [0, 1];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      for (const clip of this.clips) {
        for (let k = 0; k < clip.length; k++) {
          const [p, q] = [clip[k], clip[(k + 1) % clip.length]];
          if (!p || !q) continue;
          const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
          const cross = dx * ey - dy * ex;
          if (Math.abs(cross) < 1e-9) continue;
          const t = ((p[0] - a.x) * ey - (p[1] - a.y) * ex) / cross;
          const u = ((p[0] - a.x) * dy - (p[1] - a.y) * dx) / cross;
          if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
        }
      }
      cuts.sort((m, n) => m - n);
      const spot = (t: number): Spot => ({
        x: a.x + dx * t,
        y: a.y + dy * t,
        half: a.half + (b.half - a.half) * t,
      });
      for (let k = 0; k < cuts.length - 1; k++) {
        const [from, to] = [cuts[k] ?? 0, cuts[k + 1] ?? 1];
        if (to - from < 1e-6) continue;
        const middle = spot((from + to) / 2);
        if (this.clips.every((clip) => inside(middle.x, middle.y, clip))) {
          if (run.length === 0) run.push(spot(from));
          run.push(spot(to));
        } else end();
      }
    }
    end();
  }
  private band(path: readonly Spot[], colour: readonly number[]): void {
    const n = path.length;
    const [first, last] = [path[0], path[n - 1]];
    if (n < 2 || !first || !last) return;
    const round = n > 2 && Math.abs(first.x - last.x) + Math.abs(first.y - last.y) < 0.02;
    let long = 0;
    for (const [i, p] of path.entries()) {
      const q = path[i - 1];
      if (q) long += Math.hypot(p.x - q.x, p.y - q.y);
    }
    const when = this.fine ? moment(long) : 0;
    let [a, b] = [-1, -1];
    for (const [i, p] of path.entries()) {
      const before = path[i - 1] ?? (round ? path[n - 2] : undefined);
      const after = path[i + 1] ?? (round ? path[1] : undefined);
      const way = (from: Spot | undefined, to: Spot | undefined): Point | undefined => {
        if (!from || !to) return undefined;
        const l = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        return [(to.x - from.x) / l, (to.y - from.y) / l];
      };
      const [d1, d2] = [way(before, p), way(p, after)];
      const d = d1 ?? d2 ?? [1, 0];
      const f = d2 ?? d1 ?? [1, 0];
      let [nx, ny] = [-(d[1] + f[1]), d[0] + f[0]];
      const l = Math.hypot(nx, ny);
      if (l < 0.2) [nx, ny] = [-d[1], d[0]];
      else {
        const reach = Math.min(1.7, 2 / l) / l;
        [nx, ny] = [nx * reach, ny * reach];
      }
      const c = this.on.corner(p.x, p.y, nx, ny, p.half, 1, when, colour);
      const e = this.on.corner(p.x, p.y, -nx, -ny, p.half, -1, when, colour);
      if (i > 0) {
        this.on.triangle(a, c, b);
        this.on.triangle(c, e, b);
      }
      [a, b] = [c, e];
    }
  }
}
