/// <reference types="node" />
// Validates every content file against its collection's schema without Astro's runtime, and the
// rules the schemas alone can't hold: one entry per locale (SPEC §4.1), no phone number (SPEC §4.5).
import { z } from 'astro/zod';
import { readFileSync } from 'node:fs';
import { basename, dirname, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  collectionNames as names,
  contentDir,
  dataOf,
  filesOf,
  looksLikePhone,
} from './support/content-files';
import { contentCollections } from '../src/content.schemas';
import { isLocale, locales } from '../src/i18n/locales';

const stubImage = () => z.string();

describe('content files', () => {
  for (const name of names) {
    describe(name, () => {
      const files = filesOf(name);

      it('keeps every file in a locale folder', () => {
        for (const file of files) {
          const locale = basename(dirname(file));
          expect(isLocale(locale), `${relative(contentDir, file)}: "${locale}"`).toBe(true);
        }
      });

      it('has every entry in every locale', () => {
        const byLocale = new Map(locales.map((l) => [l, new Set<string>()]));
        for (const file of files) {
          const locale = basename(dirname(file));
          if (isLocale(locale)) byLocale.get(locale)?.add(basename(file));
        }
        const all = new Set(files.map((f) => basename(f)));
        for (const locale of locales) {
          expect([...(byLocale.get(locale) ?? [])].sort(), `${name}/${locale}`).toEqual(
            [...all].sort(),
          );
        }
      });

      it('matches its schema', () => {
        const schema = contentCollections[name].schema(stubImage);
        for (const file of files) {
          const result = schema.safeParse(dataOf(file));
          expect(result.error?.issues, relative(contentDir, file)).toBeUndefined();
        }
      });

      it('contains no phone number', () => {
        for (const file of files) {
          expect(looksLikePhone(readFileSync(file, 'utf8')), relative(contentDir, file)).toBe(
            false,
          );
        }
      });

      it('has balanced parentheses in every text, so no list item was split at a comma', () => {
        for (const file of files) {
          for (const value of textsIn(dataOf(file))) {
            expect(balanced(value), `${relative(contentDir, file)}: "${value}"`).toBe(true);
          }
        }
      });
    });
  }
});

/** Every string anywhere in a parsed content file. */
function textsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(textsIn);
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(textsIn);
  return [];
}

function balanced(text: string): boolean {
  let depth = 0;
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

describe('schemas', () => {
  const profile = contentCollections.profile.schema();
  const valid = {
    name: 'A',
    role: 'B',
    pitch: 'C',
    location: 'D',
    email: 'a@example.com',
    links: { github: 'https://github.com/a', linkedin: 'https://www.linkedin.com/in/a' },
    languages: [{ name: 'E', level: 'F' }],
  };

  it('accepts a valid profile', () => {
    expect(profile.safeParse(valid).success).toBe(true);
  });

  it('rejects a link that is not https', () => {
    const links = { ...valid.links, github: 'http://github.com/a' };
    expect(profile.safeParse({ ...valid, links }).success).toBe(false);
  });

  it('has no place for a phone number', () => {
    expect(profile.safeParse({ ...valid, phone: '+1 555 0100 000' }).success).toBe(false);
  });

  it('rejects a period that ends before it starts', () => {
    const experience = contentCollections.experience.schema();
    const entry = { role: 'A', organization: 'B', start: '2022-05', end: '2021-01' };
    expect(experience.safeParse(entry).success).toBe(false);
    expect(experience.safeParse({ ...entry, start: '2022-13' }).success).toBe(false);
  });

  it('takes a year alone when the month is not known, and compares at that precision', () => {
    const education = contentCollections.education.schema();
    const entry = { institution: 'A', degree: 'B', start: '2014', end: '2021' };
    expect(education.safeParse(entry).success).toBe(true);
    expect(education.safeParse({ ...entry, end: '2014-06' }).success).toBe(true);
    expect(education.safeParse({ ...entry, end: '2013' }).success).toBe(false);
  });

  it('rejects an article updated before it was published', () => {
    const article = contentCollections.articles.schema();
    const entry = { title: 'A', description: 'B', published: '2026-02-01', updated: '2026-01-01' };
    expect(article.safeParse(entry).success).toBe(false);
  });

  it('flags phone-like text but not dates or year ranges', () => {
    expect(looksLikePhone('call +90 555 123 45 67')).toBe(true);
    expect(looksLikePhone('0555 123 45 67')).toBe(true);
    expect(looksLikePhone('2021-01-01 to 2026-12-21, 2021 – 2026')).toBe(false);
  });

  it('ignores long numbers inside a URL but still flags a phone number beside one', () => {
    expect(looksLikePhone('verify: https://example.com/verify/15496513241738')).toBe(false);
    expect(looksLikePhone('see https://example.com/a, or call +90 555 123 45 67')).toBe(true);
  });
});
