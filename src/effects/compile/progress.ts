// The pure parts of the compile effect: how far the page has "compiled", which stage that is, when
// the effect may run at all and how much resolution it can afford. No DOM, no WebGL: tested alone.

/** The render pipeline the effect walks through, in order. Their labels live in src/i18n/ui.ts. */
export const stages = ['source', 'rasterize', 'resolve', 'render'] as const;
export type Stage = (typeof stages)[number];

const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** How far the visitor has scrolled through the page, 0 at the top and 1 at the bottom. */
export function scrollProgress(scrollY: number, scrollHeight: number, viewport: number): number {
  const range = scrollHeight - viewport;
  return range <= 0 ? 1 : clamp(scrollY / range);
}

/**
 * The opening move, so something happens before any scroll (TASKS.md Task 8): over the first
 * seconds the source sweeps into pixels and part of the way back, then rests at `rest`. The
 * introduction's card compiles once it is over, so it stays short.
 */
export const intro = { duration: 2.4, peak: 0.62, rest: 0.18 } as const;

export function introProgress(seconds: number): number {
  const t = clamp(seconds / intro.duration);
  if (t < 0.45) return intro.peak * smooth(t / 0.45);
  return intro.peak + (intro.rest - intro.peak) * smooth((t - 0.45) / 0.55);
}

/**
 * The progress the effect aims for: the intro until the visitor scrolls past it, then at least
 * `rest`, which the visitor can change.
 */
export const targetProgress = (
  seconds: number,
  scrolled: number,
  rest: number = intro.rest,
): number => Math.max(seconds >= intro.duration ? rest : introProgress(seconds), scrolled);

/** Moves `current` toward `target` at a speed that doesn't depend on the frame rate. */
export const approach = (current: number, target: number, dt: number, rate = 6): number =>
  current + (target - current) * (1 - Math.exp(-dt * rate));

/**
 * The pixel size in CSS pixels: it starts close to a line of the source (13px text on 19px lines)
 * so the first pixels read as the code breaking up, and shrinks to `end` as the paint takes over.
 */
export const cells = { start: 14, end: 2, from: 0.3, to: 0.84 } as const;

export function cellSize(progress: number, start: number = cells.start): number {
  const t = clamp((progress - cells.from) / (cells.to - cells.from));
  return Math.max(cells.end, Math.round(start - (start - cells.end) * t));
}

/**
 * What the visitor can change in the settings of the effect: how far the page is compiled
 * before any scroll, the size of the first pixels, and the speed and strength of the motion.
 */
export const tuning = {
  compiled: { min: 0, max: 1, step: 0.01, value: intro.rest },
  pixelSize: { min: 4, max: 40, step: 1, value: cells.start },
  speed: { min: 0, max: 4, step: 0.1, value: 1 },
  waves: { min: 0, max: 3, step: 0.1, value: 1 },
} as const;
export type TuningName = keyof typeof tuning;
export type Tuned = Record<TuningName, number>;

export const defaultTuned = (): Tuned => ({
  compiled: tuning.compiled.value,
  pixelSize: tuning.pixelSize.value,
  speed: tuning.speed.value,
  waves: tuning.waves.value,
});

/** Where the pixels are large and plain to see. */
export const pixelStage = 0.42;

/**
 * The values after one change. The top of the page rests at the source stage, which has no pixels,
 * so changing their size also compiles the page far enough to show them.
 */
export function tunedBy(now: Tuned, name: TuningName, value: number): Tuned {
  const next = { ...now, [name]: value };
  if (name === 'pixelSize') next.compiled = Math.max(next.compiled, pixelStage);
  return next;
}

/** The stage a progress value shows. */
export function stageOf(progress: number): Stage {
  const index = Math.min(stages.length - 1, Math.floor(clamp(progress) * stages.length));
  return stages[index] ?? 'source';
}

export type Mode = 'animated' | 'static';

/** Motion only when the visitor allows it and the browser can draw it (SPEC §4.7). */
export const modeFor = (env: { reducedMotion: boolean; webgl: boolean }): Mode =>
  env.reducedMotion || !env.webgl ? 'static' : 'animated';

/**
 * Resolution that adapts to the device: after `patience` slow frames in a row the render scale
 * drops a step, never below `min`; fast frames win the patience back.
 */
export class Quality {
  scale: number;
  private slow = 0;

  constructor(
    start: number,
    readonly min = 0.5,
    readonly step = 0.2,
    readonly patience = 45,
    readonly slowFrame = 1 / 30,
  ) {
    this.scale = start;
  }

  /** Records one frame's duration; true when the scale changed. */
  frame(seconds: number): boolean {
    this.slow = seconds > this.slowFrame ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < this.patience || this.scale <= this.min) return false;
    this.scale = Math.max(this.min, this.scale - this.step);
    this.slow = 0;
    return true;
  }
}

/**
 * A click sends a ring out from where it landed; the ring compiles what it passes (and, on the
 * painted page, bends the paint outward), then fades. A moving mouse leaves faint rings behind
 * it: weaker, smaller and shorter-lived, at most one per `trail.every` pixels and `trail.gap`
 * seconds. Sizes are CSS pixels and seconds of animation time, so a paused effect freezes them.
 */
export const ripple = {
  max: 8,
  life: 3.5,
  speed: 420,
  width: 60,
  lift: 0.5,
  trail: { strength: 0.35, every: 90, gap: 0.12 },
} as const;

interface Ring {
  x: number;
  y: number;
  born: number;
  strength: number;
}

export class Ripples {
  private list: Ring[] = [];
  private lastTrail: { x: number; y: number; at: number } | undefined;

  /** Starts a ring at (x, y); a trail ring gives way first when `max` are already running. */
  add(x: number, y: number, now: number, strength = 1): void {
    this.list = this.list.filter((r) => now - r.born < ripple.life * r.strength);
    this.list.push({ x, y, born: now, strength });
    if (this.list.length > ripple.max) {
      const faint = this.list.findIndex((r) => r.strength < 1);
      this.list.splice(faint === -1 ? 0 : faint, 1);
    }
  }

  /** Follows a moving mouse; drops a faint ring once it has gone far enough, not too often. */
  trail(x: number, y: number, now: number): void {
    const last = this.lastTrail;
    if (last) {
      const far = Math.hypot(x - last.x, y - last.y) >= ripple.trail.every;
      if (!far || now - last.at < ripple.trail.gap) return;
      this.add(x, y, now, ripple.trail.strength);
    }
    this.lastTrail = { x, y, at: now };
  }

  /** Every slot as x, y, age, strength, scaled to device pixels; a free slot has age -1. */
  slots(now: number, scale: number): number[] {
    const out: number[] = [];
    for (let i = 0; i < ripple.max; i++) {
      const r = this.list[i];
      const age = r ? now - r.born : -1;
      const live = r !== undefined && age >= 0 && age < ripple.life * r.strength;
      out.push(live ? r.x * scale : 0, live ? r.y * scale : 0, live ? age : -1, r?.strength ?? 0);
    }
    return out;
  }
}

/** The ramp the effect paints with, in order: each is an `--effect-<name>` token in tokens.css. */
export const rampColours = ['cobalt', 'teal', 'lime', 'saffron', 'tangerine', 'vermilion'] as const;

/** A #rrggbb colour as the 0–1 channels a shader takes. */
export function rgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) throw new Error(`not a #rrggbb colour: ${hex}`);
  return [match[1], match[2], match[3]].map((h) => parseInt(h ?? '0', 16) / 255) as [
    number,
    number,
    number,
  ];
}
