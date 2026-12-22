// The pages as schema.org data (JSON-LD) for search engines and agents, from the content only.
import type { CollectionEntry } from 'astro:content';

import type { Locale } from '../i18n/locales';

/** A schema.org object. */
export type Thing = Record<string, unknown> & { '@type': string };

type Data<N extends 'profile' | 'education' | 'articles'> = CollectionEntry<N>['data'];

/** The home page: a profile page about a person. */
export function profilePage(input: {
  locale: Locale;
  url: string;
  person: Data<'profile'>;
  schools: Data<'education'>[];
}): Thing {
  const { locale, url, person, schools } = input;
  return {
    '@type': 'ProfilePage',
    url,
    inLanguage: locale,
    mainEntity: {
      '@type': 'Person',
      name: person.name,
      jobTitle: person.role,
      description: person.pitch,
      url,
      email: `mailto:${person.email}`,
      sameAs: Object.values(person.links),
      knowsLanguage: person.languages.map(({ name }) => name),
      alumniOf: schools.map(({ institution }) => ({
        '@type': 'EducationalOrganization',
        name: institution,
      })),
    },
  };
}

export function articleData(input: {
  locale: Locale;
  url: string;
  image: string;
  home: string;
  person: Data<'profile'>;
  article: Data<'articles'>;
}): Thing {
  const { locale, url, image, home, person, article } = input;
  return {
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: url,
    image,
    inLanguage: locale,
    datePublished: article.published.toISOString().slice(0, 10),
    dateModified: (article.updated ?? article.published).toISOString().slice(0, 10),
    author: { '@type': 'Person', name: person.name, url: home },
    ...(article.tags.length > 0 && { keywords: article.tags }),
    ...(article.license && { license: article.license.url }),
  };
}
