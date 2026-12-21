/// <reference types="node" />
// Validates every content file against its collection's schema without Astro's runtime, and the
// rules the schemas alone can't hold: one entry per locale (SPEC §4.1), no phone number (SPEC §4.5).
import { z } from 'astro/zod';
import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { contentCollections, type CollectionName } from '../src/content.schemas';
import { isLocale, locales } from '../src/i18n/locales';

const contentDir = new URL('../src/content/', import.meta.url).pathname;
const stubImage = () => z.string();

/** The data of a content file: a YAML file whole, a Markdown file's front matter. */
function dataOf(file: string): unknown {
  const source = readFileSync(file, 'utf8');
  if (file.endsWith('.yaml')) return parse(source);
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match?.[1]) throw new Error(`${file}: no front matter`);
  return parse(match[1]);
}

const filesOf = (name: CollectionName): string[] =>
  globSync(contentCollections[name].pattern, { cwd: join(contentDir, name) }).map((f) =>
    join(contentDir, name, f),
  );

/** A run of digits and separators with ten digits or more reads as a phone number. */
const phoneLike = /\+?\d[\d\s().-]{8,}\d/g;
const looksLikePhone = (text: string): boolean =>
  (text.match(phoneLike) ?? []).some((run) => run.replace(/\D/g, '').length >= 10);

const names = Object.keys(contentCollections) as CollectionName[];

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
    });
  }
});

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
});
