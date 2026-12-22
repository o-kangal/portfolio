/** The site's languages. English is served at the root, every other locale under /<locale>/. */
export const locales = ['en', 'tr'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

/** The locales with their region, as the Open Graph and the sitemap name them. */
export const languageTags: Record<Locale, string> = { en: 'en_US', tr: 'tr_TR' };

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);
