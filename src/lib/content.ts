// Reads the content collections for one locale. Entry ids are "<locale>/<name>" (SPEC §4.1).
import { getCollection, type CollectionEntry } from 'astro:content';

import type { Locale } from '../i18n/locales';

type Name = 'profile' | 'experience' | 'projects' | 'skills' | 'education' | 'articles';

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

export async function education(locale: Locale): Promise<CollectionEntry<'education'>[]> {
  return (await entries('education', locale)).sort((a, b) =>
    b.data.start.localeCompare(a.data.start),
  );
}
