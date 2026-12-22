/// <reference types="node" />
// The interactive pieces (TASKS.md Task 9): the visuals' phases, the pixel marks, the values that
// steer the background, and what the built pages hold before any script runs.
import { describe, expect, it } from 'vitest';

import { dataOf, filesOf, localeOf, slugOfFile } from './support/content-files';
import { builtSite, fileOfUrlPath, readBuilt } from './support/site';
import { markSize, pixelMark } from '../src/components/projects/pixel-mark';
import {
  cells,
  cellSize,
  defaultTuned,
  intro,
  pixelStage,
  rampColours,
  stageOf,
  targetProgress,
  tunedBy,
  tuning,
  type TuningName,
} from '../src/effects/compile/progress';
import { advance, lookOf, sweepPhase, timedPhase, visual } from '../src/effects/resolve/phases';
import { linesOf, runsOf } from '../src/effects/reveal';
import { locales } from '../src/i18n/locales';
import { localizePath } from '../src/i18n/routes';
import { t } from '../src/i18n/ui';

const noises = [0, 0.5, 1];
const tuningNames = Object.keys(tuning) as TuningName[];

describe('a project visual', () => {
  it('goes from code to coarse and fine pixels to the screenshot, in that order', () => {
    const looks = Array.from({ length: 101 }, (_, i) => lookOf(i / 100));
    expect([...new Set(looks)]).toEqual(['source', 'coarse', 'fine', 'image']);
    expect(looks.at(0)).toBe('source');
    expect(looks.at(-1)).toBe('image');
    expect(looks).toEqual([...looks].sort((a, b) => looks.indexOf(a) - looks.indexOf(b)));
  });

  it('is all code before it resolves and the whole screenshot after', () => {
    for (const noise of noises) {
      for (const row of [0, 0.5, 1]) {
        expect(timedPhase(0, row, noise)).toBe(0);
        expect(timedPhase(1, row, noise)).toBeCloseTo(1, 10);
        expect(lookOf(timedPhase(1, row, noise))).toBe('image');
      }
    }
  });

  it('takes its duration to resolve, both ways, and stops at the target', () => {
    expect(advance(0, 1, visual.duration / 2)).toBeCloseTo(0.5);
    expect(advance(1, 0, visual.duration / 2)).toBeCloseTo(0.5);
    expect(advance(0.9, 1, visual.duration)).toBe(1);
    expect(advance(0.1, 0, visual.duration)).toBe(0);
  });

  it('in a sweep is all code at 0 and the whole screenshot at 1', () => {
    for (const width of [300, 1000]) {
      for (const noise of noises) {
        for (const x of [1, width / 2, width - 1, width + visual.cell / 2 - 1]) {
          expect(sweepPhase(x, width, 0, noise)).toBe(0);
          expect(sweepPhase(x, width, 1, noise)).toBe(1);
        }
      }
    }
  });

  it('in a sweep shows the screenshot left of its edge and code right of it', () => {
    for (const noise of noises) {
      expect(sweepPhase(500 - visual.band, 1000, 0.5, noise)).toBe(1);
      expect(sweepPhase(500 + visual.band, 1000, 0.5, noise)).toBe(0);
    }
    expect(sweepPhase(500, 1000, 0.5, 0.5)).toBeCloseTo(0.5);
  });
});

describe('a pixel mark', () => {
  const names = filesOf('projects').map((file) => (dataOf(file) as { title: string }).title);

  it('is always the same for the same name and differs between projects', () => {
    const unique = [...new Set(names)];
    for (const name of unique) expect(pixelMark(name)).toEqual(pixelMark(name));
    expect(new Set(unique.map((name) => JSON.stringify(pixelMark(name)))).size).toBe(unique.length);
  });

  it('is mirrored, inside its grid, and in colours of the ramp', () => {
    for (const name of names) {
      const mark = pixelMark(name);
      expect(mark.length, name).toBeGreaterThan(markSize);
      for (const cell of mark) {
        expect(cell.x).toBeGreaterThanOrEqual(0);
        expect(cell.x).toBeLessThan(markSize);
        expect(rampColours).toContain(cell.colour);
        expect(mark).toContainEqual({ ...cell, x: markSize - 1 - cell.x });
      }
    }
  });
});

describe('the values that steer the background', () => {
  it('start inside their range, at what the effect uses anyway', () => {
    for (const name of tuningNames) {
      expect(defaultTuned()[name], name).toBe(tuning[name].value);
      expect(tuning[name].value, name).toBeGreaterThanOrEqual(tuning[name].min);
      expect(tuning[name].value, name).toBeLessThanOrEqual(tuning[name].max);
    }
    expect(targetProgress(intro.duration + 1, 0, defaultTuned().compiled)).toBe(intro.rest);
    expect(cellSize(0, defaultTuned().pixelSize)).toBe(cells.start);
  });

  it('change one at a time, but a new pixel size also brings the pixels into view', () => {
    for (const name of tuningNames) {
      const next = tunedBy(defaultTuned(), name, tuning[name].max);
      expect(next[name]).toBe(tuning[name].max);
      for (const other of tuningNames.filter((n) => n !== name && n !== 'compiled')) {
        expect(next[other]).toBe(tuning[other].value);
      }
    }
    expect(tunedBy(defaultTuned(), 'pixelSize', 30).compiled).toBe(pixelStage);
    expect(stageOf(pixelStage)).toBe('rasterize');
    expect(tunedBy({ ...defaultTuned(), compiled: 0.9 }, 'pixelSize', 30).compiled).toBe(0.9);
  });

  it('let the visitor scroll past the chosen progress', () => {
    expect(targetProgress(intro.duration + 1, 0.2, 0.6)).toBe(0.6);
    expect(targetProgress(intro.duration + 1, 0.8, 0.6)).toBe(0.8);
  });
});

describe('the code that covers a section', () => {
  const code = '<h1 id="a">Onur Kangal</h1> <p>Full-stack</p>';

  it('tells the words a person can read from the markup', () => {
    const words = runsOf(code).filter((run) => run.readable);
    expect(words.map((run) => run.text)).toEqual(['Onur Kangal', 'Full-stack']);
  });

  it('wraps to the width without losing or adding a character', () => {
    for (const width of [1, 7, 200]) {
      const lines = linesOf(runsOf(code), width);
      const texts = lines.map((line) => line.map((run) => run.text).join(''));
      expect(texts.join('')).toBe(code);
      expect(texts.slice(0, -1).every((text) => text.length === width)).toBe(true);
    }
  });
});

describe.each(locales)('built %s pages', (locale) => {
  const page = (path: string) => readBuilt(builtSite(), fileOfUrlPath(localizePath(path, locale)));
  const projects = filesOf('projects')
    .filter((file) => localeOf(file) === locale)
    .map((file) => ({
      slug: slugOfFile(file),
      data: dataOf(file) as { title: string; logo?: string; image?: { alt: string } },
    }));

  it('show each screenshot as an image with its description, on the lists and its page', () => {
    const shown = projects.filter((p) => p.data.image);
    expect(shown.length).toBeGreaterThan(0);
    for (const { slug, data } of shown) {
      for (const path of ['/', '/projects/', `/projects/${slug}/`]) {
        expect(page(path), `${path} ${slug}`).toContain(
          `alt="${(data.image?.alt ?? '').replaceAll('&', '&amp;')}"`,
        );
      }
    }
  });

  it('give every project a logo or a pixel mark on its page', () => {
    for (const { slug, data } of projects) {
      const html = page(`/projects/${slug}/`);
      expect(html, slug).toMatch(
        data.logo ? /<img[^>]*class="project-mark"/ : /<svg[^>]*class="project-mark /,
      );
    }
  });

  it('keep canvases and the code block hidden until a script starts them', () => {
    for (const path of ['/', '/projects/', ...projects.map((p) => `/projects/${p.slug}/`)]) {
      const html = page(path);
      for (const tag of html.match(/<canvas[^>]*>/g) ?? []) {
        expect(tag, path).toMatch(/aria-hidden="true" hidden/);
      }
    }
    expect(page('/')).toMatch(/<div class="tuner"[^>]*\shidden/);
    expect(page('/')).toMatch(/<button[^>]*aria-expanded="false" aria-controls="effect-tuner"/);
  });

  it('sweep the featured project on the lists, and every screenshot on its own page once in view', () => {
    for (const path of ['/', '/projects/']) {
      expect(page(path).match(/data-visual="sweep"/g), path).toHaveLength(1);
    }
    for (const { slug } of projects.filter((p) => p.data.image)) {
      expect(page(`/projects/${slug}/`), slug).toContain('data-visual="sweep-in-view"');
    }
  });

  it('say that the code is the page: a hidden note, the settings, the console, a comment', () => {
    const html = page('/');
    expect(html).toMatch(/<div class="code-note"[^>]*\shidden/);
    expect(html).toContain(t(locale, 'note.text'));
    expect(html.match(/data-show-code/g)).toHaveLength(2);
    expect(html).toContain(`data-hello="${t(locale, 'console.hello')}"`);
    expect(html).toContain(`<!-- ${t(locale, 'console.hello')} -->`);
    expect(page('/projects/')).not.toContain('data-code-note');
  });

  it('name every value of the code block', () => {
    for (const name of tuningNames) {
      expect(page('/')).toContain(`aria-label="${name}, ${t(locale, `tuner.${name}`)}"`);
      expect(page('/')).toContain(`data-tune="${name}"`);
    }
  });
});
