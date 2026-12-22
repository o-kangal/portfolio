/// <reference types="node" />
// Accessibility of every built page (SPEC §5, WCAG 2.2 AA): axe on the HTML as it is served, and
// the structure axe doesn't insist on. Contrast needs a real browser: tests/tokens.test.ts checks
// the colour pairs instead.
import axe, { type AxeResults } from 'axe-core';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

import { builtSite, htmlFiles, readBuilt, urlPathOf } from './support/site';
import { localeOfPath } from '../src/i18n/routes';
import { ui } from '../src/i18n/ui';

const outDir = builtSite();
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const load = (file: string): JSDOM =>
  new JSDOM(readBuilt(outDir, file), { runScripts: 'outside-only' });

async function violations(dom: JSDOM): Promise<string[]> {
  dom.window.eval(axe.source);
  const inPage = (dom.window as unknown as { axe: typeof axe }).axe;
  const results: AxeResults = await inPage.run(dom.window.document.documentElement, {
    runOnly: tags,
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.flatMap(({ id, nodes }) =>
    nodes.map((node) => `${id}: ${node.target.join(' ')}`),
  );
}

describe.each(htmlFiles(outDir))('%s', (file) => {
  it('passes axe', { timeout: 30_000 }, async () => {
    expect(await violations(load(file))).toEqual([]);
  });

  it('has its landmarks, one title, and a skip link as the first stop', () => {
    const { document } = load(file).window;
    for (const landmark of ['main', 'body > header', 'body > footer', 'h1']) {
      expect(document.querySelectorAll(landmark), landmark).toHaveLength(1);
    }
    expect(document.querySelector('header nav')?.getAttribute('aria-label')).toBeTruthy();
    const first = document.querySelector('a, button, input, [tabindex]');
    const locale = localeOfPath(urlPathOf(file));
    expect(first?.textContent.trim()).toBe(ui[locale]['nav.skip']);
    expect(first?.getAttribute('href')).toBe(`#${document.querySelector('main')?.id ?? ''}`);
  });

  it('never skips a heading level', () => {
    const { document } = load(file).window;
    const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((heading) =>
      Number(heading.tagName.slice(1)),
    );
    levels.forEach((level, i) => {
      expect(level, `heading ${String(i + 1)}`).toBeLessThanOrEqual((levels[i - 1] ?? 0) + 1);
    });
  });
});

describe('the check itself', () => {
  it('finds a missing name, so a silent failure of axe would show', async () => {
    const dom = new JSDOM('<!doctype html><html lang="en"><body><button></button></body></html>', {
      runScripts: 'outside-only',
    });
    expect((await violations(dom)).join()).toContain('button-name');
  });
});
