// Reads the content collections for one locale. Entry ids are "<locale>/<name>" (SPEC §4.1).
import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

import { untranslated } from './translations';
import { locales, type Locale } from '../i18n/locales';

type Name = CollectionKey;

const inLocale = (id: string, locale: Locale): boolean => id.startsWith(`${locale}/`);

/** The entry's name without its locale, which is also its slug in URLs. */
export const slugOf = (entry: { id: string }): string => entry.id.slice(entry.id.indexOf('/') + 1);

export async function entries<N extends Name>(
  name: N,
  locale: Locale,
): Promise<CollectionEntry<N>[]> {
  const all: CollectionEntry<N>[] = await getCollection(name);
  return all.filter((entry) => inLocale(entry.id, locale));
}

export async function profile(locale: Locale): Promise<CollectionEntry<'profile'>> {
  const [only, ...rest] = await entries('profile', locale);
  if (!only || rest.length > 0) throw new Error(`Expected one profile for ${locale}`);
  return only;
}

export async function projects(locale: Locale): Promise<CollectionEntry<'projects'>[]> {
  return (await entries('projects', locale)).sort((a, b) => a.data.order - b.data.order);
}

/** Newest first, by start date. */
export async function experience(locale: Locale): Promise<CollectionEntry<'experience'>[]> {
  return (await entries('experience', locale)).sort((a, b) =>
    b.data.start.localeCompare(a.data.start),
  );
}

export async function skills(locale: Locale): Promise<CollectionEntry<'skills'>[]> {
  return (await entries('skills', locale)).sort((a, b) => a.data.order - b.data.order);
}

/**
 * Newest first. Fails the build when an article misses its translation in another locale
 * (SPEC §4.1): a page would otherwise link to a counterpart that does not exist.
 */
export async function articles(locale: Locale): Promise<CollectionEntry<'articles'>[]> {
  const all = await getCollection('articles');
  const missing = untranslated(
    all.map((a) => a.id),
    locales,
  );
  if (missing.length > 0) {
    throw new Error(`Articles missing a translation: ${missing.join(', ')}`);
  }
  return all
    .filter((a) => inLocale(a.id, locale))
    .sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
}

export async function education(locale: Locale): Promise<CollectionEntry<'education'>[]> {
  return (await entries('education', locale)).sort((a, b) =>
    b.data.start.localeCompare(a.data.start),
  );
}

/** Newest first. */
export async function certifications(locale: Locale): Promise<CollectionEntry<'certifications'>[]> {
  return (await entries('certifications', locale)).sort(
    (a, b) => b.data.issued.getTime() - a.data.issued.getTime(),
  );
}
