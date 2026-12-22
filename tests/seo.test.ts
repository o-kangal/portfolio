/// <reference types="node" />
// What search engines and link previews read (TASKS.md Task 11): every page's head, its share
// image, the structured data and the sitemap.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

import { dataOf, filesOf, localeOf } from './support/content-files';
import { builtSite, htmlFiles, readBuilt, urlPathOf } from './support/site';
import type { CollectionName } from '../src/content.schemas';
import { languageTags, locales } from '../src/i18n/locales';
import { counterpartPath, localeOfPath, localizePath } from '../src/i18n/routes';
import { cardSize } from '../src/og/size';

const outDir = builtSite();
const origin = 'https://okangal.com';
const isErrorPage = (file: string): boolean => file.endsWith('404.html');
const files = htmlFiles(outDir);
const pages = files.filter((file) => !isErrorPage(file));

const documentOf = (file: string): Document => new JSDOM(readBuilt(outDir, file)).window.document;
const meta = (page: Document, name: string): string | undefined =>
  page.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute('content') ??
  undefined;

/** A PNG's size, from its header. */
function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const structured = (page: Document): Record<string, unknown> => {
  const text = page.querySelector('script[type="application/ld+json"]')?.textContent ?? '';
  return JSON.parse(text) as Record<string, unknown>;
};

describe.each(pages)('%s', (file) => {
  const path = urlPathOf(file);
  const locale = localeOfPath(path);
  const page = documentOf(file);

  it('names itself for search results and shared links alike', () => {
    const description = meta(page, 'description') ?? '';
    expect(page.title).not.toBe('');
    expect(description.length).toBeGreaterThan(40);
    expect(meta(page, 'og:title')).toBe(page.title);
    expect(meta(page, 'og:description')).toBe(description);
    expect(meta(page, 'og:locale')).toBe(languageTags[locale]);
    expect(meta(page, 'twitter:card')).toBe('summary_large_image');
  });

  it('has one address of its own', () => {
    const canonical = [...page.querySelectorAll('link[rel="canonical"]')];
    expect(canonical.map((link) => link.getAttribute('href'))).toEqual([origin + path]);
    expect(meta(page, 'og:url')).toBe(origin + path);
    expect(meta(page, 'robots')).toBeUndefined();
  });

  it('has a share image of its own, in the size previews expect', () => {
    const image = meta(page, 'og:image') ?? '';
    expect(image.startsWith(`${origin}/og/`)).toBe(true);
    expect(pngSize(join(outDir, image.slice(origin.length)))).toEqual(cardSize);
  });
});

describe('the site', () => {
  it('gives no two pages the same title, description or image', () => {
    for (const name of ['og:title', 'og:description', 'og:image']) {
      const values = pages.map(
        (file) => `${localeOfPath(urlPathOf(file))} ${meta(documentOf(file), name) ?? ''}`,
      );
      expect(new Set(values).size, name).toBe(pages.length);
    }
  });

  it('keeps error pages out of search', () => {
    for (const file of files.filter(isErrorPage)) {
      const page = documentOf(file);
      expect(meta(page, 'robots'), file).toBe('noindex');
      expect(page.querySelector('link[rel="canonical"]'), file).toBeNull();
    }
  });

  it('has every icon its pages and its manifest name', () => {
    const page = documentOf('index.html');
    const icons = [...page.querySelectorAll('link[rel*="icon"], link[rel="manifest"]')];
    expect(icons).toHaveLength(4);
    for (const icon of icons) {
      expect(existsSync(join(outDir, icon.getAttribute('href') ?? ''))).toBe(true);
    }
    const manifest = JSON.parse(readBuilt(outDir, 'site.webmanifest')) as {
      icons: { src: string; sizes: string }[];
    };
    for (const { src, sizes } of manifest.icons) {
      const { width, height } = pngSize(join(outDir, src));
      expect(`${String(width)}x${String(height)}`).toBe(sizes);
    }
  });

  it('uses the colours of the design tokens where a file cannot read them', () => {
    const tokens = readFileSync('src/styles/tokens.css', 'utf8').toLowerCase();
    const paper = /--paper-200: (#[0-9a-f]{6})/.exec(tokens)?.[1];
    expect(meta(documentOf('index.html'), 'theme-color')).toBe(paper);
    const manifest = JSON.parse(readBuilt(outDir, 'site.webmanifest')) as { theme_color: string };
    expect(manifest.theme_color).toBe(paper);
    const drawn = readFileSync('src/og/card.ts', 'utf8').match(/#[0-9a-f]{6}/g) ?? [];
    expect(drawn.length).toBeGreaterThan(8);
    for (const colour of drawn) expect(tokens, colour).toContain(colour);
  });

  it('lists every page and its counterparts in the sitemap, and nothing else', () => {
    const index = readBuilt(outDir, 'sitemap-index.xml');
    expect(index).toContain(`<loc>${origin}/sitemap-0.xml</loc>`);
    const entries = [...readBuilt(outDir, 'sitemap-0.xml').matchAll(/<url>(.*?)<\/url>/gs)].map(
      (match) => match[1] ?? '',
    );
    const listed = entries.map((entry) => /<loc>([^<]+)<\/loc>/.exec(entry)?.[1] ?? '');
    expect([...listed].sort()).toEqual(pages.map((file) => origin + urlPathOf(file)).sort());
    entries.forEach((entry, i) => {
      const path = (listed[i] ?? '').slice(origin.length);
      for (const locale of locales) {
        expect(entry).toContain(
          `hreflang="${locale}" href="${origin}${counterpartPath(path, locale)}"`,
        );
      }
    });
  });
});

describe.each(locales)('structured data in %s', (locale) => {
  const entries = (collection: CollectionName) =>
    filesOf(collection)
      .filter((file) => localeOf(file) === locale)
      .map((file) => dataOf(file) as Record<string, unknown>);

  it('describes the person on the home page from the profile', () => {
    const [person] = entries('profile');
    if (!person) throw new Error(`no ${locale} profile`);
    const data = structured(documentOf(locale === 'en' ? 'index.html' : `${locale}/index.html`));
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      inLanguage: locale,
      mainEntity: {
        '@type': 'Person',
        name: person['name'],
        jobTitle: person['role'],
        url: origin + localizePath('/', locale),
        sameAs: Object.values(person['links'] as Record<string, string>),
      },
    });
  });

  it('describes every article from its own data', () => {
    const articles = pages.filter((file) => {
      const path = urlPathOf(file);
      return localeOfPath(path) === locale && /\/articles\/[^/]+\/$/.test(path);
    });
    const titles = entries('articles').map((data) => data['title']);
    expect(articles).toHaveLength(titles.length);
    for (const file of articles) {
      const data = structured(documentOf(file));
      expect(data).toMatchObject({ '@type': 'Article', inLanguage: locale });
      expect(titles).toContain(data['headline']);
      expect(data['datePublished']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(data['url']).toBe(origin + urlPathOf(file));
      expect(data['author']).toMatchObject({ '@type': 'Person' });
    }
  });
});
