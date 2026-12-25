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

  /** The one script from another site: Cloudflare Web Analytics (SPEC §4.12). */
  const beacon = 'https://static.cloudflareinsights.com/beacon.min.js';

  describe('the headers of every response', () => {
    const block = () =>
      readFileSync(join(outDir, '_headers'), 'utf8').split('\n/*\n')[1]?.split('\n\n')[0] ?? '';
    const header = (name: string) => new RegExp(`^ {2}${name}: (.+)$`, 'm').exec(block())?.[1];

    it('allow only what the site serves itself, and Cloudflare Web Analytics', () => {
      const policy = new Map(
        (header('Content-Security-Policy') ?? '').split('; ').map((directive) => {
          const [name = '', ...values] = directive.split(' ');
          return [name, values.join(' ')];
        }),
      );
      for (const name of ['default-src', 'base-uri', 'form-action', 'frame-ancestors']) {
        expect(policy.get(name), name).toBe("'none'");
      }
      const analytics = new Map([
        ['script-src', ` ${beacon}`],
        ['connect-src', ' https://cloudflareinsights.com/cdn-cgi/rum'],
      ]);
      for (const [name, value] of policy) {
        if (name.endsWith('-src') && name !== 'default-src') {
          expect(value, name).toBe(`'self'${analytics.get(name) ?? ''}`);
        }
      }
      expect(policy.get('require-trusted-types-for')).toBe("'script'");
      expect(header('Content-Security-Policy')).not.toMatch(/unsafe|\*|data:|http:/);
    });

    it('keep browsers on HTTPS and give nothing away', () => {
      expect(header('Strict-Transport-Security')).toBe(
        'max-age=63072000; includeSubDomains; preload',
      );
      expect(header('X-Content-Type-Options')).toBe('nosniff');
      expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(header('Cross-Origin-Opener-Policy')).toBe('same-origin');
      for (const feature of ['camera', 'microphone', 'geolocation', 'payment']) {
        expect(header('Permissions-Policy')).toContain(`${feature}=()`);
      }
    });

    it('let browsers keep the hashed assets, whose names change with their content', () => {
      expect(readFileSync(join(outDir, '_headers'), 'utf8')).toContain(
        '/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n',
      );
    });
  });

  it('loads nothing from another site but the Web Analytics script, once a page', () => {
    const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' });
    for (const file of files.filter((name) => name.endsWith('.html'))) {
      const html = readFileSync(join(outDir, file), 'utf8');
      expect(html.match(/\s(?:src|srcset)="(?:https?:)?\/\/[^"]*"/g), file).toEqual([
        ` src="${beacon}"`,
      ]);
      const [tag = ''] = /<script[^>]*data-cf-beacon[^>]*>/.exec(html) ?? [];
      expect(tag, file).toContain('type="module"');
      expect(tag.replace(/&#34;|&quot;/g, '"'), file).toMatch(/\{"token":"[0-9a-f]{32}"\}/);
    }
    for (const file of files.filter((name) => name.endsWith('.css'))) {
      expect(readFileSync(join(outDir, file), 'utf8'), file).not.toMatch(
        /url\(["']?(https?:|\/\/)/,
      );
    }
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
