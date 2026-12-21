/// <reference types="node" />
// Every text colour the design pairs with a surface meets WCAG 2.2 AA (SPEC §5, AGENTS.md
// invariant 6), read from the tokens themselves so a colour change can't slip below it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const declared = new Map(
  [...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]),
);

/** A token's colour as #rrggbb, following var() references. */
function colour(name: string): string {
  const value = declared.get(name);
  if (value === undefined) throw new Error(`no token ${name}`);
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  if (ref?.[1]) return colour(ref[1]);
  if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${name} is not a #rrggbb colour: ${value}`);
  return value;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Text colour, the surfaces it appears on. */
const pairs: [string, string[]][] = [
  ['--text-strong', ['--surface-page', '--surface-raised', '--surface-sunken']],
  ['--text-body', ['--surface-page', '--surface-raised', '--surface-sunken']],
  ['--text-muted', ['--surface-page', '--surface-raised']],
  ['--accent-text', ['--surface-page', '--surface-raised']],
  ['--text-on-accent', ['--accent-text']],
  ['--text-on-accent', ['--line-strong']],
  ['--text-body', ['--surface-code']],
  ['--code-comment', ['--surface-code']],
  ['--code-keyword', ['--surface-code']],
  ['--code-function', ['--surface-code']],
  ['--code-string', ['--surface-code']],
  ['--code-number', ['--surface-code']],
];

describe('colour tokens', () => {
  it('compute contrast the WCAG way', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });

  for (const [text, surfaces] of pairs) {
    for (const surface of surfaces) {
      it(`${text} on ${surface} reaches 4.5:1`, () => {
        expect(contrast(colour(text), colour(surface))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it('keeps the page off pure white, so it is soft on the eyes', () => {
    expect(colour('--surface-page').toLowerCase()).not.toBe('#ffffff');
    expect(colour('--surface-raised').toLowerCase()).not.toBe('#ffffff');
  });

  it('marks focus with a ring that stands out from every surface (3:1, WCAG 1.4.11)', () => {
    for (const surface of ['--surface-page', '--surface-raised', '--surface-sunken']) {
      expect(contrast(colour('--focus-ring'), colour(surface))).toBeGreaterThanOrEqual(3);
    }
  });
});
