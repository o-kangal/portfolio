// Draws a project's screenshot on a canvas over it, cell by cell, as code, coarse pixels, fine
// pixels or the screenshot itself. The image underneath stays the content; this only covers it.
import { lookOf, visual } from './phases';

export interface Cell {
  /** The cell's centre and row as shares of the visual, and its own fixed noise. */
  x: number;
  row: number;
  noise: number;
  left: number;
  top: number;
}

function layer(width: number, height: number): CanvasRenderingContext2D | undefined {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d') ?? undefined;
}

export class Painter {
  width = 0;
  private height = 0;
  private scale = 1;
  private cells: Cell[] = [];
  private readonly looks = new Map<string, HTMLCanvasElement>();
  private readonly context: CanvasRenderingContext2D | null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly image: HTMLImageElement,
    private readonly source: string,
  ) {
    this.context = canvas.getContext('2d');
  }

  /** Sizes the canvas to the image and draws each look once; false when it can't. */
  layout(): boolean {
    this.width = this.image.clientWidth;
    this.height = this.image.clientHeight;
    if (!this.context || this.width === 0 || this.height === 0) return false;
    this.scale = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(this.width * this.scale);
    const height = Math.round(this.height * this.scale);
    this.canvas.width = width;
    this.canvas.height = height;

    const image = layer(width, height);
    const coarse = this.pixels(width, height, visual.cell);
    const fine = this.pixels(width, height, visual.cell / 4);
    const source = coarse && this.code(width, height, coarse);
    if (!image || !coarse || !fine || !source) return false;
    image.drawImage(this.image, 0, 0, width, height);
    this.looks.set('image', image.canvas);
    this.looks.set('coarse', coarse);
    this.looks.set('fine', fine);
    this.looks.set('source', source);

    const { cell } = visual;
    const columns = Math.ceil(this.width / cell);
    const rows = Math.ceil(this.height / cell);
    this.cells = Array.from({ length: columns * rows }, (_, i) => {
      const left = (i % columns) * cell;
      const top = Math.floor(i / columns) * cell;
      return { left, top, x: left + cell / 2, row: top / this.height, noise: Math.random() };
    });
    return true;
  }

  /** The screenshot in square pixels of `size` CSS pixels, aligned to the cells. */
  private pixels(width: number, height: number, size: number): HTMLCanvasElement | undefined {
    const columns = Math.ceil(this.width / size);
    const rows = Math.ceil(this.height / size);
    const small = layer(columns, rows);
    const large = layer(width, height);
    if (!small || !large) return undefined;
    small.imageSmoothingQuality = 'high';
    // Stretched first, so the last row and column are opaque even where a pixel is cut off.
    small.drawImage(this.image, 0, 0, columns, rows);
    small.drawImage(this.image, 0, 0, this.width / size, this.height / size);
    large.imageSmoothingEnabled = false;
    const step = size * this.scale;
    large.drawImage(small.canvas, 0, 0, columns * step, rows * step);
    return large.canvas;
  }

  /** The visual's own markup in ink on paper, over a faint hint of the screenshot's colours. */
  private code(
    width: number,
    height: number,
    hint: HTMLCanvasElement,
  ): HTMLCanvasElement | undefined {
    const context = layer(width, height);
    if (!context) return undefined;
    const style = getComputedStyle(document.documentElement);
    context.fillStyle = style.getPropertyValue('--surface-code').trim();
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 0.16;
    context.drawImage(hint, 0, 0);
    context.globalAlpha = 0.8;
    context.scale(this.scale, this.scale);
    context.font = '11px "JetBrains Mono Variable", monospace';
    context.fillStyle = style.getPropertyValue('--text-body').trim();
    const perLine = Math.max(1, Math.floor((this.width - 16) / context.measureText('m').width));
    for (let y = 14, i = 0; y < this.height; y += visual.cell, i += perLine) {
      const at = i % this.source.length;
      context.fillText(this.source.slice(at, at + perLine), 8, y);
    }
    return context.canvas;
  }

  /** Draws every cell with the look its phase asks for. */
  draw(phaseOf: (cell: Cell) => number): void {
    const context = this.context;
    if (!context) return;
    const size = visual.cell * this.scale;
    for (const cell of this.cells) {
      const look = this.looks.get(lookOf(phaseOf(cell)));
      if (!look) continue;
      const x = Math.round(cell.left * this.scale);
      const y = Math.round(cell.top * this.scale);
      const w = Math.min(Math.ceil(size), look.width - x);
      const h = Math.min(Math.ceil(size), look.height - y);
      if (w > 0 && h > 0) context.drawImage(look, x, y, w, h, x, y, w, h);
    }
  }
}

const turns: (() => void)[] = [];

/** Runs the work in its own frame: several visuals prepared in one frame would hold the page up. */
function inTurn(work: () => void): void {
  turns.push(work);
  if (turns.length > 1) return;
  const next = (): void => {
    turns[0]?.();
    turns.shift();
    if (turns.length > 0) requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}

/**
 * Prepares a visual once it comes near the screen and its image has loaded, and again when its
 * size changes; `ready` then draws it. Until then, and if the canvas fails, the image shows.
 */
export function prepare(box: HTMLElement, ready: (painter: Painter) => void): void {
  const image = box.querySelector('img');
  const canvas = box.querySelector('canvas');
  if (!image || !canvas || !('IntersectionObserver' in window)) return;
  const source = box.outerHTML.replace(/\s+/g, ' ');
  const start = (): void => {
    const painter = new Painter(canvas, image, source);
    const layout = (): void => {
      if (image.clientWidth === painter.width) return;
      const drawn = painter.layout();
      canvas.hidden = !drawn;
      if (drawn) ready(painter);
    };
    new ResizeObserver(() => {
      // Hidden, as in a closed panel of the hub, it has no size and keeps what it drew.
      if (image.clientWidth > 0 && image.clientWidth !== painter.width) inTurn(layout);
    }).observe(image);
  };
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      if (image.complete && image.naturalWidth > 0) start();
      else image.addEventListener('load', start, { once: true });
    },
    { rootMargin: '50%' },
  );
  near.observe(box);
}
