// What the share image of each page says, from the content and the interface strings only.
import type { Card } from './card';
import { locales } from '../i18n/locales';
import { localizePath } from '../i18n/routes';
import { t } from '../i18n/ui';
import { articles, profile, projects, slugOf } from '../lib/content';

/** The image's name for a page path: "/" is "index", "/tr/projects/" is "tr/projects". */
export const imageName = (path: string): string => path.replace(/^\/|\/$/g, '') || 'index';

/** The file behind an imported image, which Astro keeps beside its public data. */
function fileOf(image: object): string {
  const file: unknown = Reflect.get(image, 'fsPath');
  if (typeof file !== 'string') throw new Error('the image has no file to draw from');
  return file;
}

export async function cards(): Promise<{ page: string; card: Card }[]> {
  const all: { page: string; card: Card }[] = [];
  for (const locale of locales) {
    const add = (path: string, card: Card): void => {
      all.push({ page: imageName(localizePath(path, locale)), card });
    };
    const person = (await profile(locale)).data;
    const works = await projects(locale);
    const texts = await articles(locale);
    add('/', { title: person.name, kicker: person.role, text: person.availability ?? '' });
    add('/projects/', {
      title: t(locale, 'nav.projects'),
      kicker: person.name,
      text: works.map(({ data }) => data.title).join(', '),
    });
    add('/articles/', { title: t(locale, 'nav.articles'), kicker: person.name, text: person.role });
    for (const { id, data } of works) {
      add(`/projects/${slugOf({ id })}/`, {
        title: data.title,
        kicker: person.name,
        text: data.summary,
        image: data.image && fileOf(data.image.src),
      });
    }
    for (const { id, data } of texts) {
      add(`/articles/${slugOf({ id })}/`, { title: data.title, kicker: person.name, text: '' });
    }
  }
  return all;
}
