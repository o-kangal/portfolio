// Draws with the same pen, but onto paper that is part of the page: whatever is drawn on it comes
// out as SVG while the site is built, so it needs no script and no waiting.
import { nib, type Context } from './ink';

type Matrix = [number, number, number, number, number, number];
interface State {
  m: Matrix;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  globalAlpha: number;
}

const short = (n: number): string => {
  const text = (Math.round(n * 10) / 10).toString();
  return text.replace(/^(-?)0\./, '$1.');
};

/** `#rrggbbaa` as a colour and how solid it is. */
function split(colour: string, alpha: number): { colour: string; solid: number } {
  const match = /^(#[0-9a-f]{6})([0-9a-f]{2})$/i.exec(colour);
  const solid = match ? (parseInt(match[2] ?? 'ff', 16) / 255) * alpha : alpha;
  return { colour: match?.[1] ?? colour, solid: Math.round(solid * 100) / 100 };
}

/** The few things the pen asks of a canvas. Clipping is not among them: nothing drawn here needs it. */
class Recorder {
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  globalAlpha = 1;
  lineCap = 'round';
  lineJoin = 'round';
  private m: Matrix = [1, 0, 0, 1, 0, 0];
  private readonly stack: State[] = [];
  private path = '';
  private open = false;
  private readonly out: { look: string; d: string }[] = [];

  save(): void {
    const { m, fillStyle, strokeStyle, lineWidth, globalAlpha } = this;
    this.stack.push({ m, fillStyle, strokeStyle, lineWidth, globalAlpha });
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
  getLineDash(): number[] {
    return [];
  }
  private readonly last = { x: 0, y: 0 };
  private readonly fine: number;
  constructor(decimals: number) {
    this.fine = 10 ** decimals;
  }
  /** A place as a step from the last one; `stay` leaves the pen where it was. */
  private at(x: number, y: number, stay = false): string {
    const [a, b, c, d, e, f] = this.m;
    const [px, py] = [
      Math.round((a * x + c * y + e) * this.fine) / this.fine,
      Math.round((b * x + d * y + f) * this.fine) / this.fine,
    ];
    const [dx, dy] = [short(px - this.last.x), short(py - this.last.y)];
    if (!stay) Object.assign(this.last, { x: px, y: py });
    return `${dx}${dy.startsWith('-') ? '' : ' '}${dy}`;
  }
  private start(x: number, y: number): string {
    this.at(x, y);
    return `M${short(this.last.x)} ${short(this.last.y)}`;
  }
  beginPath(): void {
    this.path = '';
    this.open = false;
  }
  moveTo(x: number, y: number): void {
    this.path += this.start(x, y);
    this.open = true;
  }
  lineTo(x: number, y: number): void {
    if (this.open) this.path += `l${this.at(x, y)}`;
    else this.moveTo(x, y);
  }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    this.path += `q${this.at(cx, cy, true)} ${this.at(x, y)}`;
  }
  closePath(): void {
    this.path += 'Z';
  }
  rect(x: number, y: number, w: number, h: number): void {
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
  }
  clip(): void {
    this.beginPath();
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
    const steps = Math.max(8, Math.ceil(sweep * 2.6));
    for (let i = 0; i <= steps; i++) {
      const a = from + (sweep * i) / steps;
      const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
      this.lineTo(
        cx + x * Math.cos(turn) - y * Math.sin(turn),
        cy + x * Math.sin(turn) + y * Math.cos(turn),
      );
    }
  }
  arc(cx: number, cy: number, r: number, from: number, to: number): void {
    this.ellipse(cx, cy, r, r, 0, from, to);
  }
  fillRect(x: number, y: number, w: number, h: number): void {
    this.beginPath();
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
    this.fill();
  }
  fill(): void {
    const { colour, solid } = split(this.fillStyle, this.globalAlpha);
    this.add(
      `fill="${colour}"${solid < 1 ? ` fill-opacity="${short(solid * 10).replace(/^/, '')}"` : ''}`,
      solid,
    );
  }
  stroke(): void {
    const { colour, solid } = split(this.strokeStyle, this.globalAlpha);
    const [a, b] = this.m;
    this.add(
      `fill="none" stroke="${colour}" stroke-width="${short(this.lineWidth * Math.hypot(a, b))}"`,
      solid,
      'stroke',
    );
  }
  private add(look: string, solid: number, kind: 'fill' | 'stroke' = 'fill'): void {
    if (!this.path || solid <= 0) return;
    const base = look.replace(/ fill-opacity="[^"]*"/, '');
    const seen = solid < 1 ? `${base} ${kind}-opacity="${String(solid)}"` : base;
    const last = this.out.at(-1);
    // Strokes of one pen in a row become one path; washes must stay apart, or they would not add up.
    if (last?.look === seen && solid === 1) last.d += this.path;
    else this.out.push({ look: seen, d: this.path });
  }
  toString(): string {
    return this.out.map(({ look, d }) => `<path ${look} d="${d}"/>`).join('');
  }
}

/** What a drawing looks like as the inside of an `<svg>`. */
/** `grain` is how closely lines are followed: large drawings need fewer points. */
export function record(draw: (ctx: Context) => void, grain = 9, decimals = 1): string {
  const paper = new Recorder(decimals);
  const before = nib.grain;
  nib.grain = grain;
  draw(paper as unknown as Context);
  nib.grain = before;
  return paper.toString();
}
