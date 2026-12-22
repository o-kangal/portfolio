/// <reference types="node" />
// The home page as a hub (TASKS.md Task 9c): the linear page stays the HTML, and the script that
// runs before the first paint agrees with the one that builds the hub.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { builtSite, fileOfUrlPath, readBuilt } from './support/site';
import { hubProgress, roomy, viewKey } from '../src/effects/hub';
import { locales } from '../src/i18n/locales';
import { localizePath } from '../src/i18n/routes';
import { t } from '../src/i18n/ui';

describe('the background behind the hub', () => {
  const scrolls = [0, 0.25, 0.5, 1];

  it('follows the scroll without the hub and rests while the overview shows', () => {
    for (const scrolled of scrolls) {
      expect(hubProgress(scrolled, 'off')).toBe(scrolled);
      expect(hubProgress(scrolled, 'overview')).toBe(0);
    }
  });

  it('compiles with an open panel, and wholly at its end', () => {
    const steps = scrolls.map((scrolled) => hubProgress(scrolled, 'panel'));
    expect(steps[0]).toBeGreaterThan(0.5);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(steps.at(-1)).toBe(1);
  });
});

describe('the script before the first paint', () => {
  const first = readBuilt(builtSite(), 'hub-first.js');

  it('decides with the same screen, motion and choice as the hub', () => {
    expect(first).toContain(`'${roomy}'`);
    expect(first).toContain(`localStorage.getItem('${viewKey}')`);
    expect(roomy).toContain('prefers-reduced-motion: no-preference');
  });

  it('brings the linear page back when the hub is never built', () => {
    expect(first).toContain('hub-built');
    expect(readFileSync('src/effects/hub.ts', 'utf8')).toContain("classList.add('hub-built')");
  });
});

describe.each(locales)('the built %s home page', (locale) => {
  const page = (path: string) => readBuilt(builtSite(), fileOfUrlPath(localizePath(path, locale)));
  const html = page('/');

  it('is the linear page: the hub is an empty frame that waits for the script', () => {
    expect(html).toMatch(/<nav class="hub"[^>]*\shidden/);
    expect(html).toMatch(/<svg aria-hidden="true"><\/svg>\s*<ul><\/ul>/);
    expect(html).toMatch(/<button[^>]*data-hub-toggle[^>]*\shidden/);
    for (const key of ['hub.all', 'hub.overview', 'hub.label', 'hub.close'] as const) {
      expect(html).toContain(t(locale, key));
    }
    expect(html).not.toMatch(/<html[^>]*hub-on/);
    for (const [section] of html.matchAll(/<section [^>]*>/g))
      expect(section).not.toMatch(/hidden/);
  });

  it('gives every section a title to link to', () => {
    const titles = [...html.matchAll(/<section[^>]* aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
    expect(titles.length).toBeGreaterThan(5);
    expect(new Set(titles).size).toBe(titles.length);
    for (const id of titles) expect(html).toMatch(new RegExp(`<h[12] id="${id ?? ''}"`));
  });

  it('decides on the hub before any section, and only here', () => {
    const script = html.indexOf('<script src="/hub-first.js"></script>');
    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(html.indexOf('<section'));
    expect(page('/projects/')).not.toContain('hub-first.js');
  });
});
