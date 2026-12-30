/// <reference types="node" />
// Articles as readers and feed readers get them (SPEC §3.4, §4.1).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { dataOf, filesOf, localeOf, slugOfFile } from './support/content-files';
import { builtSite, collapse, fileOfUrlPath, readBuilt, textOf } from './support/site';
import { locales, type Locale } from '../src/i18n/locales';
import { localizePath } from '../src/i18n/routes';
import { untranslated } from '../src/lib/translations';

let outDir = '';

beforeAll(() => {
  outDir = builtSite();
});

interface Article {
  slug: string;
  title: string;
  description: string;
  license?: { name: string; url: string };
}

const articlesIn = (locale: Locale): Article[] =>
  filesOf('articles')
    .filter((file) => localeOf(file) === locale)
    .map((file) => ({ slug: slugOfFile(file), ...(dataOf(file) as Omit<Article, 'slug'>) }));

const pageOf = (path: string, locale: Locale): string =>
  readBuilt(outDir, fileOfUrlPath(localizePath(path, locale)));

describe('the translation check that fails the build', () => {
  it('names the articles that miss a locale', () => {
    expect(untranslated(['en/a', 'tr/a', 'en/b', 'tr/c'], ['en', 'tr'])).toEqual(['b', 'c']);
    expect(untranslated(['en/a', 'tr/a'], ['en', 'tr'])).toEqual([]);
  });
});

describe.each(locales)('%s articles', (locale) => {
  const articles = articlesIn(locale);

  it('exist', () => {
    expect(articles.length).toBeGreaterThan(0);
  });

  it('each have a page with the title, the text, its translations and its license', () => {
    for (const article of articles) {
      const html = pageOf(`/articles/${article.slug}/`, locale);
      expect(collapse(textOf(/<h1>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? ''))).toBe(
        collapse(article.title),
      );
      for (const other of locales.filter((l) => l !== locale)) {
        expect(html).toContain(`href="${localizePath(`/articles/${article.slug}/`, other)}"`);
      }
      if (article.license) expect(html).toContain(`href="${article.license.url}" rel="license"`);
    }
  });

  it('keep every in-page link pointing at a heading that exists', () => {
    for (const article of articles) {
      const html = pageOf(`/articles/${article.slug}/`, locale);
      const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) =>
        decodeURIComponent(m[1] ?? ''),
      );
      expect(anchors.length).toBeGreaterThan(0);
      expect(anchors.filter((anchor) => !ids.has(anchor))).toEqual([]);
    }
  });

  it('show their images from built files, each with a width and a height', () => {
    for (const article of articles) {
      const html = pageOf(`/articles/${article.slug}/`, locale);
      const images = html.match(/<img\b[^>]*>/g) ?? [];
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        expect(image).toMatch(/\swidth="\d+"/);
        expect(image).toMatch(/\sheight="\d+"/);
        const src = /\ssrc="([^"]+)"/.exec(image)?.[1] ?? '';
        expect(src.startsWith('/'), src).toBe(true);
        expect(existsSync(join(outDir, src)), src).toBe(true);
        const srcset = /\ssrcset="([^"]+)"/.exec(image)?.[1]?.split(',') ?? [];
        for (const file of srcset.map((entry) => entry.trim().split(' ')[0] ?? '')) {
          expect(existsSync(join(outDir, file)), file).toBe(true);
        }
      }
    }
  });

  it('are listed on the article index and the home page', () => {
    const index = textOf(pageOf('/articles/', locale));
    const home = textOf(pageOf('/', locale));
    for (const article of articles) {
      expect(index).toContain(collapse(article.title));
      expect(home).toContain(collapse(article.title));
    }
  });

  it('are in the locale feed with absolute links', () => {
    const feed = readFileSync(join(outDir, localizePath('/rss.xml', locale)), 'utf8');
    expect(feed).toMatch(/^<\?xml/);
    expect(feed).toContain(`<language>${locale}</language>`);
    for (const article of articles) {
      expect(feed).toContain(
        `<link>https://okangal.com${localizePath(`/articles/${article.slug}/`, locale)}</link>`,
      );
    }
  });
});
