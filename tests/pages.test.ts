/// <reference types="node" />
// Checks the built HTML, as a visitor without JavaScript and a crawler see it (SPEC §4.1, §4.5, §4.6).
import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { dataOf, filesOf, localeOf, looksLikePhone, slugOfFile } from './support/content-files';
import {
  builtSite,
  collapse,
  fileOfUrlPath,
  htmlFiles,
  readBuilt,
  textOf,
  urlPathOf,
} from './support/site';
import { defaultLocale, locales, type Locale } from '../src/i18n/locales';
import { stages } from '../src/effects/compile/progress';
import { counterpartPath, localeOfPath, localizePath } from '../src/i18n/routes';
import { ui } from '../src/i18n/ui';

let outDir = '';
let pages: string[] = [];

beforeAll(() => {
  outDir = builtSite();
  pages = htmlFiles(outDir);
});

const isErrorPage = (file: string): boolean => file.endsWith('404.html');
const html = (file: string): string => readBuilt(outDir, file);
const text = (file: string): string => textOf(html(file));

/** Every content entry of a collection in one locale, with its front matter or data. */
function entries(name: Parameters<typeof filesOf>[0], locale: Locale) {
  return filesOf(name)
    .filter((file) => localeOf(file) === locale)
    .map((file) => ({ slug: slugOfFile(file), data: dataOf(file) as Record<string, unknown> }));
}

const field = (data: Record<string, unknown>, key: string): string => {
  const value = data[key];
  if (typeof value !== 'string') throw new Error(`content field ${key} is not text`);
  return collapse(value);
};

describe('every page', () => {
  it('has exactly one h1', () => {
    for (const file of pages) expect(html(file).match(/<h1[\s>]/g), file).toHaveLength(1);
  });

  it('has no inline script or style, which the Content Security Policy would block', () => {
    for (const file of pages) {
      const page = html(file);
      // Structured data is no script: browsers never run this one type, so the policy lets it be.
      const scripts = page.replaceAll('<script type="application/ld+json">', '');
      expect(scripts.match(/<script\b(?![^>]*\ssrc=)[^>]*>/gi), file).toBeNull();
      expect(page.match(/<style\b|\sstyle\s*=/gi), file).toBeNull();
    }
  });

  it('keeps the spaces between its words and links, which HTML compression can drop', () => {
    for (const file of pages) {
      expect(html(file).match(/<\/a><a[\s>]/g), file).toBeNull();
      // Prose only: code (`image:tag`, `http://`) keeps its colons as written.
      const prose = textOf(html(file).replace(/<(pre|code)\b[\s\S]*?<\/\1>/gi, ' '));
      expect(prose.match(/[:;](?=[^\s\d])/g), file).toBeNull();
    }
  });

  it('declares its language from its path', () => {
    for (const file of pages) {
      expect(html(file), file).toContain(`<html lang="${localeOfPath(urlPathOf(file))}"`);
    }
  });

  it('links to its counterpart in every locale, and that counterpart exists', () => {
    for (const file of pages.filter((f) => !isErrorPage(f))) {
      const path = urlPathOf(file);
      const page = html(file);
      for (const locale of locales) {
        const target = counterpartPath(path, locale);
        expect(existsSync(join(outDir, fileOfUrlPath(target))), `${file} → ${target}`).toBe(true);
        expect(page, file).toContain(
          `<link rel="alternate" hreflang="${locale}" href="https://okangal.com${target}">`,
        );
        if (locale !== localeOfPath(path)) {
          expect(page, file).toContain(`href="${target}" hreflang="${locale}"`);
        }
      }
    }
  });

  it('contains no phone number, in pages or any other built file but the CV', () => {
    const files = globSync('**/*', { cwd: outDir, withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.endsWith('.pdf'))
      .map((entry) => join(entry.parentPath, entry.name));
    expect(files.length).toBeGreaterThan(pages.length);
    for (const file of files) expect(looksLikePhone(readFileSync(file, 'utf8')), file).toBe(false);
  });

  it('offers the Turkish version only on English pages, hidden until a script reveals it', () => {
    for (const file of pages.filter((f) => !isErrorPage(f))) {
      const offers = html(file).match(/<aside[^>]*data-language-suggestion="tr"[^>]*>/g) ?? [];
      if (localeOfPath(urlPathOf(file)) === defaultLocale) {
        expect(offers, file).toHaveLength(1);
        expect(offers[0], file).toMatch(/\shidden[\s>]/);
      } else {
        expect(offers, file).toHaveLength(0);
      }
    }
  });
});

describe.each(locales)('%s pages', (locale) => {
  const home = () => fileOfUrlPath(localizePath('/', locale));

  it('show the whole profile on the home page, with the CV and contact links', () => {
    const [person] = entries('profile', locale);
    if (!person) throw new Error(`no ${locale} profile`);
    const page = html(home());
    for (const key of ['name', 'role', 'pitch', 'availability', 'location', 'email']) {
      expect(text(home()), key).toContain(field(person.data, key));
    }
    expect(page).toContain(`href="mailto:${field(person.data, 'email')}"`);
    const links = person.data['links'] as Record<string, string>;
    for (const href of Object.values(links)) expect(page).toContain(`href="${href}"`);
    expect(page).toContain('href="/Onur_Kangal_CV.pdf"');
    expect(page).toContain('href="#contact"');
    expect(page).toContain('id="contact"');
  });

  it('list every experience, skill group and school on the home page', () => {
    const shown = text(home());
    for (const { data } of entries('experience', locale)) {
      expect(shown).toContain(field(data, 'role'));
      expect(shown).toContain(field(data, 'organization'));
    }
    for (const { data } of entries('skills', locale)) expect(shown).toContain(field(data, 'title'));
    for (const { data } of entries('education', locale)) {
      expect(shown).toContain(field(data, 'institution'));
    }
  });

  it('list every project on the home page and the project index', () => {
    const index = text(fileOfUrlPath(localizePath('/projects/', locale)));
    for (const { data } of entries('projects', locale)) {
      expect(text(home())).toContain(field(data, 'title'));
      expect(index).toContain(field(data, 'summary'));
    }
  });

  it('give every project its own page', () => {
    for (const { slug, data } of entries('projects', locale)) {
      const file = fileOfUrlPath(localizePath(`/projects/${slug}/`, locale));
      expect(pages, file).toContain(file);
      const heading = /<h1>([\s\S]*?)<\/h1>/.exec(html(file))?.[1] ?? '';
      expect(collapse(textOf(heading))).toBe(field(data, 'title'));
      expect(text(file)).toContain(field(data, 'summary'));
    }
  });

  it('carry the compile effect on the home page only, hidden until its script starts it', () => {
    const page = html(home());
    expect(page).toMatch(/<canvas class="compile-canvas" aria-hidden="true" hidden>/);
    expect(page).toMatch(/<div class="compile-hud"[^>]* hidden>/);
    const pause = /<button[^>]*data-compile-pause[^>]*>/.exec(page)?.[0] ?? '';
    // Its label changes with the state, so a pressed state would contradict it.
    expect(pause).not.toContain('aria-pressed');
    expect(pause).toContain(`data-pause="${ui[locale]['effect.pause']}"`);
    expect(pause).toContain(`data-play="${ui[locale]['effect.play']}"`);
    for (const stage of stages) expect(page).toContain(`data-stage="${stage}"`);
    for (const file of pages.filter((f) => f !== home() && localeOfPath(urlPathOf(f)) === locale)) {
      expect(html(file), file).not.toContain('data-compile');
    }
  });

  it('show every certification on the home page, opening its full-size file, with its links', () => {
    const page = html(home());
    const shown = text(home());
    /** Each image link on the page: its target and the attributes of the image inside. */
    const imageLinks = new Map(
      [...page.matchAll(/<a href="([^"]+)"><img ([^>]*)>/g)].map((m) => [m[1], m[2] ?? '']),
    );
    for (const { data } of entries('certifications', locale)) {
      expect(shown).toContain(field(data, 'name'));
      expect(shown).toContain(field(data, 'issuer'));
      const file = field(data, 'file');
      expect(existsSync(join(outDir, file)), file).toBe(true);
      expect(imageLinks.get(file), file).toMatch(/\swidth="\d+" height="\d+"/);
      for (const href of Object.values((data['links'] ?? {}) as Record<string, string>)) {
        expect(page).toContain(`href="${href}"`);
      }
    }
  });
});
