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
  scrollProgress,
  stageOf,
  stages,
  targetProgress,
} from '../src/effects/compile/progress';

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
      expect(declared.get(`--ramp-${name}`), name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
