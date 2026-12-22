// The pure parts of a project visual: which look a cell has on its way from code to pixels to the
// screenshot, either from the top down or in a sweep from left to right. No DOM: tested alone.
import { cellStart, reveal } from '../reveal';

/** Cell size and the width of the sweep's band of pixels, in CSS pixels; a run and a sweep in seconds. */
export const visual = { cell: 16, band: 180, duration: 0.8, sweep: 1.4 } as const;

export type Look = 'source' | 'coarse' | 'fine' | 'image';

/** The look of a cell that is `phase` (0 to 1) of the way from code to the screenshot. */
export function lookOf(phase: number): Look {
  if (phase <= 0.2) return 'source';
  if (phase < 0.6) return 'coarse';
  return phase < 1 ? 'fine' : 'image';
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** A cell's phase at overall progress (0 to 1): top rows first, with the same noise as sections. */
export const timedPhase = (progress: number, rowFraction: number, noise: number): number =>
  clamp((progress - cellStart(rowFraction, noise)) / reveal.span);

/**
 * A cell's phase in a sweep that is `share` (0 to 1) of the way across: the screenshot to the left
 * of its edge, code to the right, and a band of pixels around it that narrows toward both ends,
 * so 0 is all code and 1 is the whole screenshot.
 */
export function sweepPhase(x: number, width: number, share: number, noise: number): number {
  // The last cell can reach past the width, so the end doesn't depend on where its centre is.
  if (share >= 1) return 1;
  const edge = share * width;
  const half = Math.min(visual.band / 2, edge, width - edge);
  if (x <= edge - half) return 1;
  if (x >= edge + half) return 0;
  return clamp((edge + half - x) / (2 * half) + (noise - 0.5) * 0.4);
}

/** Moves the progress toward its target at the pace of one run per `duration`. */
export function advance(
  progress: number,
  target: number,
  seconds: number,
  duration: number = visual.duration,
): number {
  const step = seconds / duration;
  return progress < target ? Math.min(target, progress + step) : Math.max(target, progress - step);
}
