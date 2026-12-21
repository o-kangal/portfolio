/// <reference types="node" />
// Builds the site once into a temporary directory and checks the pages every locale must have.
import { build } from 'astro';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import config from '../astro.config.mjs';

const locales: readonly string[] = config.i18n?.locales ?? [];
const defaultLocale = config.i18n?.defaultLocale;
const outDir = mkdtempSync(join(tmpdir(), 'okangal-build-'));

/** The directory a locale's pages are built into: the root for the default locale. */
const localeDir = (locale: string): string =>
  locale === defaultLocale ? outDir : join(outDir, locale);

const page = (locale: string, file: string): string =>
  readFileSync(join(localeDir(locale), file), 'utf8');

beforeAll(async () => {
  await build({ root: new URL('..', import.meta.url).pathname, outDir, logLevel: 'error' });
});

describe('build', () => {
  it('has English as the unprefixed default locale and Turkish beside it', () => {
    expect(defaultLocale).toBe('en');
    expect(locales).toEqual(['en', 'tr']);
  });

  for (const locale of locales) {
    it(`builds the ${locale} home page with its language and a link to every other locale`, () => {
      const html = page(locale, 'index.html');
      expect(html).toContain(`<html lang="${locale}"`);
      for (const other of locales.filter((l) => l !== locale)) {
        expect(html).toContain(`hreflang="${other}"`);
      }
    });

    it(`builds a ${locale} 404 page`, () => {
      expect(page(locale, '404.html')).toContain(`<html lang="${locale}"`);
    });
  }

  it('ships the headers file with a Content Security Policy for every path', () => {
    const headers = readFileSync(join(outDir, '_headers'), 'utf8');
    expect(headers).toMatch(/^\/\*\n\s+Content-Security-Policy: default-src 'self'/m);
  });
});
