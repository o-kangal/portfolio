// Each section compiles into view: as soon as it scrolls in, an opaque layer covers it with the
// section's own source; once it is where the eye is, the cells turn into pixels from the top down
// and the pixels fade to show the content. Enhancement only: the content is in the HTML and
// visible without this script, and with reduced motion nothing moves. The layer is opaque, so
// text never meets the background effect (SPEC §4.8), and it is removed when it is done.
import { rampColours } from './compile/progress';
import { introductionTurn } from './opening';

/** What compiles into view: every section of a page. */
export const revealTargets = 'main > section';

/**
 * Timing and size: the whole run in seconds, the share of it each cell takes to go from source to
 * clear, the cell size in CSS pixels, and how much the order follows the rows (the rest is noise).
 */
export const reveal = { duration: 1.1, span: 0.3, cell: 14, rows: 0.5 } as const;

/** When a cell starts, 0 to 1 - span: top rows first, with some noise. */
export function cellStart(rowFraction: number, noise: number): number {
  const order = reveal.rows * rowFraction + (1 - reveal.span - reveal.rows) * noise;
  return Math.min(1 - reveal.span, Math.max(0, order));
}

export type CellState =
  { stage: 'source' } | { stage: 'pixel'; alpha: number } | { stage: 'clear' };

/** A cell at overall progress p (0 to 1) that starts at `start`. */
export function cellState(progress: number, start: number): CellState {
  const phase = (progress - start) / reveal.span;
  if (phase <= 0) return { stage: 'source' };
  if (phase >= 1) return { stage: 'clear' };
  return { stage: 'pixel', alpha: phase < 0.5 ? 1 : 2 - phase * 2 };
}

/** One stretch of a section's code: markup, or words a person can read. */
export interface Run {
  text: string;
  readable: boolean;
}

/** Splits code into its tags and the words between them. */
export const runsOf = (code: string): Run[] =>
  (code.match(/<[^>]*>|[^<]+/g) ?? []).map((text) => ({
    text,
    readable: !text.startsWith('<') && text.trim() !== '',
  }));

/** The runs wrapped to lines of `perLine` characters. */
export function linesOf(runs: Run[], perLine: number): Run[][] {
  const lines: Run[][] = [[]];
  let room = perLine;
  for (const run of runs) {
    let rest = run.text;
    while (rest !== '') {
      if (room === 0) {
        lines.push([]);
        room = perLine;
      }
      const text = rest.slice(0, room);
      lines.at(-1)?.push({ text, readable: run.readable });
      rest = rest.slice(text.length);
      room -= text.length;
    }
  }
  return lines;
}

interface Colours {
  paper: string;
  ink: string;
  words: string;
  ramp: string[];
}

function colours(): Colours {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string): string => style.getPropertyValue(name).trim();
  return {
    paper: token('--surface-page'),
    ink: token('--text-muted'),
    words: token('--accent-text'),
    ramp: rampColours.map((name) => token(`--effect-${name}`)),
  };
}

/** Runs a layer from one progress to another: 0 is all source, 1 is clear. */
type Play = (from: number, to: number) => Promise<void>;

/**
 * Lays a section's own source over it, clear at first; returns what plays it, or nothing when the
 * browser can't draw the layer (then the section simply shows). A layer that ends clear is gone.
 * It can cover only the top `height` pixels, when the rest is off screen.
 */
function mount(
  section: HTMLElement,
  palette: Colours,
  height = section.offsetHeight,
): { cover: () => void; play: Play } | undefined {
  const width = section.offsetWidth;
  const canvas = document.createElement('canvas');
  canvas.className = 'reveal-layer';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = width;
  canvas.height = height;
  canvas.style.height = `${height}px`;
  const context = canvas.getContext('2d');
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  const ink = source.getContext('2d');
  if (!context || !ink) return undefined;

  // The source stage: the section's own HTML, wrapped to the width, in faint ink on paper. The
  // words a person can read stand out, so anyone sees that the code is the page.
  ink.fillStyle = palette.paper;
  ink.fillRect(0, 0, width, height);
  ink.font = '11px "JetBrains Mono Variable", monospace';
  const step = ink.measureText('m').width;
  const perLine = Math.max(1, Math.floor((width - 16) / step));
  // No more of the code than the layer shows.
  const code = section.outerHTML.replace(/\s+/g, ' ').slice(0, perLine * Math.ceil(height / 16));
  const lines = linesOf(runsOf(code), perLine);
  for (let y = 14, i = 0; y < height; y += 16, i++) {
    let x = 8;
    for (const run of lines[i % lines.length] ?? []) {
      ink.font = `${run.readable ? '700 ' : ''}11px "JetBrains Mono Variable", monospace`;
      ink.fillStyle = run.readable ? palette.words : palette.ink;
      ink.globalAlpha = run.readable ? 1 : 0.4;
      ink.fillText(run.text, x, y);
      x += run.text.length * step;
    }
  }

  const size = reveal.cell;
  const columns = Math.ceil(width / size);
  const rows = Math.ceil(height / size);
  const cells = Array.from({ length: columns * rows }, (_, i) => {
    const x = (i % columns) * size;
    const y = Math.floor(i / columns) * size;
    const hue = Math.min(5, Math.floor((x / width + Math.random() * 0.35) * 5.5));
    return {
      x,
      y,
      start: cellStart(y / height, Math.random()),
      colour: palette.ramp[hue] ?? palette.paper,
      /** What is drawn now: 2 is source, 0 is clear, between them a pixel's opacity. */
      drawn: 0,
    };
  });

  section.append(canvas);

  const draw = (progress: number): void => {
    // Only the cells that change are drawn: a large section has thousands of them.
    for (const cell of cells) {
      const state = cellState(progress, cell.start);
      // Pixels fade in four steps, so a fading cell isn't drawn again in every frame.
      const alpha = state.stage === 'pixel' ? Math.ceil(state.alpha * 4) / 4 : 0;
      const next = state.stage === 'source' ? 2 : alpha;
      if (next === cell.drawn) continue;
      cell.drawn = next;
      context.clearRect(cell.x, cell.y, size, size);
      if (state.stage === 'source') {
        context.drawImage(source, cell.x, cell.y, size, size, cell.x, cell.y, size, size);
      } else if (state.stage === 'pixel') {
        context.globalAlpha = alpha;
        context.fillStyle = cell.colour;
        context.fillRect(cell.x, cell.y, size - 1, size - 1);
        context.globalAlpha = 1;
      }
    }
  };
  const play: Play = (from, to) =>
    new Promise((resolve) => {
      const began = performance.now();
      const frame = (now: number): void => {
        const share = Math.min(1, Math.max(0, now - began) / 1000 / reveal.duration);
        draw(from + (to - from) * share);
        if (share < 1) {
          requestAnimationFrame(frame);
          return;
        }
        if (to === 1) canvas.remove();
        resolve();
      };
      requestAnimationFrame(frame);
    });
  const cover = (): void => {
    context.drawImage(source, 0, 0);
    for (const cell of cells) cell.drawn = 2;
  };
  return { cover, play };
}

/** Compiles one section now, wherever it is; one that is compiling already carries on. */
export function compileSection(section: HTMLElement): void {
  if (section.querySelector('.reveal-layer')) return;
  const box = section.getBoundingClientRect();
  const visible = Math.ceil(Math.min(box.height, innerHeight - box.top));
  const layer = visible > 0 ? mount(section, colours(), visible) : undefined;
  layer?.cover();
  section.classList.add('revealed');
  void layer?.play(0, 1);
}

/** How long the code stays up when the page is shown as code again, in seconds. */
export const codeHold = 2;

/**
 * Turns the sections on screen back into their code, holds it, and compiles them again. Sections
 * that still wait to compile are code already and are left alone.
 */
export async function showCode(root: Document): Promise<void> {
  const palette = colours();
  const layers = [...root.querySelectorAll<HTMLElement>(revealTargets)]
    .filter((section) => {
      const box = section.getBoundingClientRect();
      if (section.hasAttribute('hidden') || section.querySelector('.reveal-layer')) return false;
      return box.bottom > 0 && box.top < innerHeight;
    })
    .map((section) => mount(section, palette))
    .filter((layer) => layer !== undefined);
  await Promise.all(layers.map((layer) => layer.play(1, 0)));
  await new Promise((resolve) => {
    setTimeout(resolve, codeHold * 1000);
  });
  await Promise.all(layers.map((layer) => layer.play(0, 1)));
}

/**
 * Two moments: a section shows its source as soon as it scrolls in, and compiles once it is where
 * the eye is, when its top reaches the upper half of the screen or it is almost wholly in view
 * (a short last section may never reach the upper half).
 */
export const moments = {
  cover: '0px 0px -8% 0px',
  compile: '0px 0px -50% 0px',
  whole: 0.9,
} as const;

export function startReveal(root: Document): void {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) return;
  const palette = colours();
  const waiting = new Map<Element, () => void>();
  // On the home page the background opens first and the introduction follows (./opening.ts).
  const introduction = root.querySelector('[data-compile]') && root.querySelector(revealTargets);
  const turn = introduction ? introductionTurn() : undefined;

  const compile = (section: Element): void => {
    const run = waiting.get(section);
    if (!run) return;
    waiting.delete(section);
    inPlace.unobserve(section);
    whole.unobserve(section);
    if (turn && section === introduction) void turn.then(run);
    else run();
  };
  const inPlace = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) compile(entry.target);
    },
    { rootMargin: moments.compile },
  );
  const whole = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= moments.whole) compile(entry.target);
      }
    },
    { threshold: moments.whole },
  );
  const cover = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target as HTMLElement;
        cover.unobserve(section);
        if (section.classList.contains('revealed')) continue;
        const layer = mount(section, palette);
        layer?.cover();
        section.classList.add('revealed');
        if (!layer) continue;
        waiting.set(section, () => void layer.play(0, 1));
        inPlace.observe(section);
        whole.observe(section);
      }
    },
    { rootMargin: moments.cover },
  );
  for (const section of root.querySelectorAll<HTMLElement>(revealTargets)) {
    cover.observe(section);
  }
  // Hidden only once the observer watches them, so a failing script never hides content.
  root.documentElement.classList.add('reveal-live');
}
