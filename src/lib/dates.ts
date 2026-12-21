import type { Locale } from '../i18n/locales';

/** A CV date (YYYY or YYYY-MM) as the locale writes it: "Dec 2022" / "Ara 2022", or the year. */
export function formatCvDate(value: string, locale: Locale): string {
  const [year, month] = value.split('-');
  if (month === undefined) return value;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** A period with an en dash; an open end reads as the locale's word for "present". */
export function formatPeriod(
  start: string,
  end: string | undefined,
  locale: Locale,
  present: string,
): string {
  return `${formatCvDate(start, locale)} – ${end === undefined ? present : formatCvDate(end, locale)}`;
}

/** A calendar day as the locale writes it: "10 November 2026" / "10 Kasım 2026". */
export const formatDay = (date: Date, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
