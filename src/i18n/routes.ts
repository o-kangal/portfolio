import { defaultLocale, isLocale, locales, type Locale } from './locales';

/** The locale a site path belongs to: its first segment when that names a non-default locale. */
export function localeOfPath(path: string): Locale {
  const first = path.split('/')[1] ?? '';
  return isLocale(first) && first !== defaultLocale ? first : defaultLocale;
}

/** The path as the default locale serves it: without a locale prefix, starting with "/". */
export function stripLocale(path: string): string {
  const locale = localeOfPath(path);
  if (locale === defaultLocale) return path;
  const rest = path.slice(locale.length + 1);
  return rest === '' ? '/' : rest;
}

/** A default-locale path as `locale` serves it. */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith('/')) throw new Error(`Site paths start with "/": ${path}`);
  return locale === defaultLocale ? path : `/${locale}${path}`;
}

/** The same page in another locale (SPEC §4.1). */
export const counterpartPath = (path: string, locale: Locale): string =>
  localizePath(stripLocale(path), locale);

/** Every locale's version of a page, for the language switch and hreflang links. */
export const alternates = (path: string): { locale: Locale; path: string }[] =>
  locales.map((locale) => ({ locale, path: counterpartPath(path, locale) }));
