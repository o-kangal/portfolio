import { describe, expect, it } from 'vitest';

import { defaultLocale, locales } from '../src/i18n/locales';
import { alternates, counterpartPath, localeOfPath, localizePath } from '../src/i18n/routes';
import { ui } from '../src/i18n/ui';

describe('ui strings', () => {
  const keys = Object.keys(ui[defaultLocale]).sort();

  for (const locale of locales) {
    it(`${locale} has every key, each with text`, () => {
      expect(Object.keys(ui[locale]).sort()).toEqual(keys);
      for (const value of Object.values(ui[locale])) expect(value.trim()).not.toBe('');
    });
  }
});

describe('routes', () => {
  const paths = ['/', '/projects/', '/projects/sample/', '/404.html'];

  it('serves the default locale at the root and the others under their prefix', () => {
    expect(defaultLocale).toBe('en');
    expect(localizePath('/projects/', 'en')).toBe('/projects/');
    expect(localizePath('/projects/', 'tr')).toBe('/tr/projects/');
    expect(localizePath('/', 'tr')).toBe('/tr/');
  });

  it('rejects a relative path', () => {
    expect(() => localizePath('projects/', 'tr')).toThrow();
  });

  it('does not take a path that only starts like a locale for that locale', () => {
    expect(localeOfPath('/trivia/')).toBe('en');
    expect(counterpartPath('/trivia/', 'tr')).toBe('/tr/trivia/');
  });

  for (const from of locales) {
    for (const to of locales) {
      it(`maps every ${from} page to its ${to} counterpart and back`, () => {
        for (const path of paths) {
          const source = localizePath(path, from);
          const target = counterpartPath(source, to);
          expect(localeOfPath(target)).toBe(to);
          expect(counterpartPath(target, from)).toBe(source);
        }
      });
    }
  }

  it('lists one alternate per locale', () => {
    expect(alternates('/tr/projects/').map((a) => a.path)).toEqual(
      locales.map((l) => localizePath('/projects/', l)),
    );
  });
});
