/// <reference types="node" />
// Builds the site once and checks the files every locale and the host must have.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { builtSite } from './support/site';
import config from '../astro.config.mjs';
import { defaultLocale, locales } from '../src/i18n/locales';
import { localizePath } from '../src/i18n/routes';

let outDir = '';

/** A file of a locale's pages, such as its home page or its 404 page. */
const page = (locale: (typeof locales)[number], file: string): string =>
  readFileSync(join(outDir, localizePath(`/${file}`, locale)), 'utf8');

beforeAll(() => {
  outDir = builtSite();
});

describe('build', () => {
  it('has English as the unprefixed default locale and Turkish beside it', () => {
    expect(defaultLocale).toBe('en');
    expect(locales).toEqual(['en', 'tr']);
    expect(config.i18n?.locales).toEqual([...locales]);
    expect(config.i18n?.defaultLocale).toBe(defaultLocale);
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

  it('holds nothing the deploy refuses: source maps, dotfiles, dependencies', () => {
    // The same rule as in .github/workflows/deploy.yml, which runs only after a merge.
    const refused = readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter(
      (path) => path !== '.well-known' && /(^|\/)(\.[^/]*|node_modules|[^/]*\.map)$/.test(path),
    );
    expect(refused).toEqual([]);
  });

  it('ships the CV at the address the previous site used', () => {
    expect(readFileSync(join(outDir, 'Onur_Kangal_CV.pdf')).subarray(0, 5).toString()).toBe(
      '%PDF-',
    );
  });
});
