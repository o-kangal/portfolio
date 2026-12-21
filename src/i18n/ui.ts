import type { Locale } from './locales';

/** Interface strings. Content (bios, projects, articles) lives in src/content, not here. */
const en = {
  'language.name': 'English',
  'notFound.title': 'Page not found',
  'notFound.home': 'Back to the home page',
};

export type UiKey = keyof typeof en;

export const ui: Record<Locale, Record<UiKey, string>> = {
  en,
  tr: {
    'language.name': 'Türkçe',
    'notFound.title': 'Sayfa bulunamadı',
    'notFound.home': 'Ana sayfaya dön',
  },
};

export const t = (locale: Locale, key: UiKey): string => ui[locale][key];
