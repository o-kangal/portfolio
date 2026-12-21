// The RSS feed of one locale's articles (SPEC §3.4).
import rss from '@astrojs/rss';

import { articles, profile, slugOf } from './content';
import type { Locale } from '../i18n/locales';
import { localizePath } from '../i18n/routes';
import { t } from '../i18n/ui';

export async function articleFeed(locale: Locale, site: URL): Promise<Response> {
  const person = (await profile(locale)).data;
  return rss({
    title: t(locale, 'feed.title'),
    description: person.pitch,
    site,
    customData: `<language>${locale}</language>`,
    items: (await articles(locale)).map((article) => ({
      title: article.data.title,
      description: article.data.description,
      pubDate: article.data.published,
      link: localizePath(`/articles/${slugOf(article)}/`, locale),
      categories: article.data.tags,
    })),
  });
}
