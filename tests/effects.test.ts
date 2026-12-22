/// <reference types="node" />
// The compile effect's rules that don't need a browser (TASKS.md Task 8, SPEC §4.6–4.8).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  approach,
  cells,
  cellSize,
  intro,
  introProgress,
  modeFor,
  Quality,
  rampColours,
  rgb,
  ripple,
  Ripples,
  scrollProgress,
  stageOf,
  stages,
  targetProgress,
} from '../src/effects/compile/progress';
import { longestWait } from '../src/effects/opening';
import { maxTilt, tiltFor } from '../src/effects/tilt';
import { cellStart, cellState, reveal } from '../src/effects/reveal';
import { settle, settleTarget, type Gesture } from '../src/effects/settle';

describe('progress', () => {
  it('follows the scroll from the top (0) to the bottom (1), clamped', () => {
    expect(scrollProgress(0, 3000, 1000)).toBe(0);
    expect(scrollProgress(1000, 3000, 1000)).toBe(0.5);
    expect(scrollProgress(5000, 3000, 1000)).toBe(1);
    expect(scrollProgress(0, 800, 1000)).toBe(1);
  });

  it('plays an intro before any scroll: up to its peak, then down to rest', () => {
    expect(introProgress(0)).toBe(0);
    expect(introProgress(intro.duration * 0.45)).toBeCloseTo(intro.peak, 5);
    expect(introProgress(intro.duration)).toBeCloseTo(intro.rest, 5);
    expect(introProgress(intro.duration * 10)).toBeCloseTo(intro.rest, 5);
    expect(intro.peak).toBeGreaterThan(intro.rest);
  });

  it('ends before the introduction would stop waiting for it', () => {
    expect(longestWait).toBeGreaterThan(intro.duration * 1000 + 500);
  });

  it('lets scrolling win over the intro, and never drops below rest after it', () => {
    expect(targetProgress(0.1, 0.9)).toBe(0.9);
    expect(targetProgress(intro.duration + 1, 0)).toBe(intro.rest);
    expect(targetProgress(intro.duration + 1, 0.7)).toBe(0.7);
  });

  it('approaches a target smoothly, whatever the frame rate', () => {
    const oneStep = approach(0, 1, 0.1);
    let twoSteps = approach(0, 1, 0.05);
    twoSteps = approach(twoSteps, 1, 0.05);
    expect(oneStep).toBeCloseTo(twoSteps, 10);
    expect(oneStep).toBeGreaterThan(0);
    expect(oneStep).toBeLessThan(1);
  });

  it('starts the pixels near the size of a source line and shrinks them as paint takes over', () => {
    expect(cellSize(0)).toBe(cells.start);
    expect(cellSize(cells.from)).toBe(cells.start);
    expect(cellSize(cells.to)).toBe(cells.end);
    expect(cellSize(1)).toBe(cells.end);
    // The source is 13px text on 19px lines: the first pixels stay within a line.
    expect(cells.start).toBeLessThanOrEqual(19);
    let previous = Infinity;
    for (let p = 0; p <= 1; p += 0.05) {
      expect(cellSize(p)).toBeLessThanOrEqual(previous);
      previous = cellSize(p);
    }
  });

  it('maps every stage to its share of the progress, in order', () => {
    stages.forEach((stage, i) => {
      expect(stageOf((i + 0.5) / stages.length)).toBe(stage);
    });
    expect(stageOf(0)).toBe(stages[0]);
    expect(stageOf(1)).toBe(stages[stages.length - 1]);
  });
});

describe('when the effect runs (SPEC §4.7)', () => {
  it('animates only with motion allowed and WebGL available', () => {
    expect(modeFor({ reducedMotion: false, webgl: true })).toBe('animated');
    expect(modeFor({ reducedMotion: true, webgl: true })).toBe('static');
    expect(modeFor({ reducedMotion: false, webgl: false })).toBe('static');
  });

  it('lowers its resolution on a slow device, step by step, never below the floor', () => {
    const quality = new Quality(1.25, 0.5, 0.25, 3);
    expect(quality.frame(1 / 20)).toBe(false);
    expect(quality.frame(1 / 20)).toBe(false);
    expect(quality.frame(1 / 20)).toBe(true);
    expect(quality.scale).toBe(1);
    for (let i = 0; i < 100; i++) quality.frame(1 / 10);
    expect(quality.scale).toBe(0.5);
  });

  it('keeps its resolution when frames are fast, even after a few slow ones', () => {
    const quality = new Quality(1, 0.5, 0.25, 3);
    for (let i = 0; i < 100; i++) quality.frame(i % 3 === 0 ? 1 / 20 : 1 / 60);
    expect(quality.scale).toBe(1);
  });
});

describe('rings', () => {
  const field = (slots: number[], at: number): number[] => slots.filter((_, i) => i % 4 === at);
  const ages = (slots: number[]): number[] => field(slots, 2);

  it('start free, one slot per ring the shader takes', () => {
    const slots = new Ripples().slots(0, 1);
    expect(slots).toHaveLength(ripple.max * 4);
    expect(ages(slots).every((age) => age === -1)).toBe(true);
  });

  it('carry position in device pixels, age in seconds and strength, and end after their life', () => {
    const rings = new Ripples();
    rings.add(100, 50, 2);
    expect(rings.slots(3, 1.25).slice(0, 4)).toEqual([125, 62.5, 1, 1]);
    expect(ages(rings.slots(2 + ripple.life, 1))[0]).toBe(-1);
  });

  it('keep at most the newest few, the oldest giving way', () => {
    const rings = new Ripples();
    for (let i = 0; i <= ripple.max; i++) rings.add(i, 0, i * 0.1);
    const xs = field(rings.slots(ripple.max * 0.1, 1), 0);
    expect(xs).toEqual(Array.from({ length: ripple.max }, (_, i) => i + 1));
  });

  it('leave a faint trail behind a moving mouse, spaced out in distance and time', () => {
    const rings = new Ripples();
    const { every, gap, strength } = ripple.trail;
    rings.trail(0, 0, 0); // The first move only sets where the trail starts.
    rings.trail(every / 2, 0, gap * 2); // Not far enough.
    rings.trail(every, 0, gap / 2); // Far enough, but too soon.
    expect(ages(rings.slots(gap, 1)).filter((age) => age >= 0)).toHaveLength(0);
    rings.trail(every, 0, gap * 2);
    const slots = rings.slots(gap * 2, 1);
    expect(slots.slice(0, 4)).toEqual([every, 0, 0, strength]);
    // A trail ring is short-lived next to a click.
    expect(ages(rings.slots(gap * 2 + ripple.life * strength, 1))[0]).toBe(-1);
  });

  it('give way trail first, so a click always shows', () => {
    const rings = new Ripples();
    rings.add(1, 0, 0);
    for (let i = 0; i < ripple.max; i++) rings.add(100 + i, 0, 0, ripple.trail.strength);
    const slots = rings.slots(0, 1);
    expect(field(slots, 0)).toContain(1);
    expect(field(slots, 3).filter((s) => s === 1)).toHaveLength(1);
  });
});

describe('card tilt', () => {
  it('leans toward the pointer and lies flat at the centre', () => {
    expect(tiltFor(0.5, 0.5)).toEqual({ rx: 0, ry: 0 });
    expect(tiltFor(1, 0)).toEqual({ rx: maxTilt, ry: maxTilt });
    expect(tiltFor(0, 1)).toEqual({ rx: -maxTilt, ry: -maxTilt });
  });

  it('never leans past its limit, even for a pointer outside the card', () => {
    const { rx, ry } = tiltFor(3, -2);
    expect(Math.abs(rx)).toBeLessThanOrEqual(maxTilt);
    expect(Math.abs(ry)).toBeLessThanOrEqual(maxTilt);
  });
});

describe('colours', () => {
  it('turn a token into shader channels', () => {
    expect(rgb('#ff8000')).toEqual([1, 128 / 255, 0]);
    expect(() => rgb('red')).toThrow();
  });

  it('come from the design tokens: every ramp colour the effect reads is a #rrggbb token', () => {
    const tokens = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
    const declared = new Map(
      [...tokens.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], (m[2] ?? '').trim()]),
    );
    expect(rampColours).toHaveLength(6);
    for (const name of rampColours) {
      expect(declared.get(`--effect-${name}`), name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('sections compiling into view', () => {
  it('start every cell in time to finish, top rows first', () => {
    for (const noise of [0, 0.5, 1]) {
      for (const row of [0, 0.5, 1]) {
        const start = cellStart(row, noise);
        expect(start).toBeGreaterThanOrEqual(0);
        expect(start).toBeLessThanOrEqual(1 - reveal.span);
      }
      expect(cellStart(0, noise)).toBeLessThan(cellStart(1, noise));
    }
  });

  it('take each cell from source to pixels to clear', () => {
    const start = 0.2;
    expect(cellState(0, start)).toEqual({ stage: 'source' });
    expect(cellState(start + reveal.span * 0.25, start)).toEqual({ stage: 'pixel', alpha: 1 });
    const fading = cellState(start + reveal.span * 0.75, start);
    expect(fading.stage).toBe('pixel');
    if (fading.stage === 'pixel') expect(fading.alpha).toBeCloseTo(0.5);
    expect(cellState(start + reveal.span, start)).toEqual({ stage: 'clear' });
  });

  it('leave every cell clear at the end, so the layer can go', () => {
    for (const noise of [0, 1]) {
      expect(cellState(1, cellStart(1, noise))).toEqual({ stage: 'clear' });
    }
  });
});

describe('settling onto sections', () => {
  const slow: Gesture = {
    scrollY: 1050,
    viewport: 900,
    maxScroll: 6000,
    starts: [0, 1000, 2400],
    peakSpeed: 0.5,
    travelled: 300,
  };

  it('settles a slow scroll that stops near a section start onto it', () => {
    expect(settleTarget(slow)).toBe(1000);
    expect(settleTarget({ ...slow, scrollY: 2300 })).toBe(2400);
  });

  it('leaves a stop far from every start where it is', () => {
    expect(settleTarget({ ...slow, scrollY: 1000 + settle.near * 900 + 50 })).toBeUndefined();
  });

  it('never catches a fast scroll, by speed or by distance', () => {
    const fastSpeed = ((settle.fastSpeed * 900) / 1000) * 1.1;
    expect(settleTarget({ ...slow, peakSpeed: fastSpeed })).toBeUndefined();
    expect(settleTarget({ ...slow, travelled: settle.farTravel * 900 + 1 })).toBeUndefined();
  });

  it('leaves the very top and the very end alone', () => {
    expect(settleTarget({ ...slow, scrollY: 0, starts: [80] })).toBeUndefined();
    expect(settleTarget({ ...slow, scrollY: 6000, starts: [5950] })).toBeUndefined();
  });
});
