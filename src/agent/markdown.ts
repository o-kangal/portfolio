// The markdown version of every page (SPEC §3.5), from the same content as the HTML. A page at
// "/projects/x/" has its markdown at "/projects/x/index.md".
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

import { resumePath } from './resume';
import { locales, type Locale } from '../i18n/locales';
import { alternates, localizePath } from '../i18n/routes';
import { t, ui } from '../i18n/ui';
import {
  articles,
  certifications,
  education,
  experience,
  profile,
  projects,
  skills,
  slugOf,
} from '../lib/content';
import { formatDay, formatPeriod } from '../lib/dates';
import { markdownPath } from './paths';

const images = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/articles/**/*.{png,jpg,webp}',
  { eager: true },
);

/** An article's text with addresses that also work away from the page: images and links. */
async function standalone(body: string, site: URL): Promise<string> {
  let text = body.replace(/<img\b[^>]*>/g, (tag) => {
    const attribute = (name: string): string =>
      new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '';
    return `![${attribute('alt')}](${attribute('src')})`;
  });
  for (const [, path] of text.matchAll(/\]\((?:\.\.\/)+(assets\/[^)\s]+)\)/g)) {
    const image = images[`../${path ?? ''}`];
    if (!image) throw new Error(`No image for ${path ?? ''}`);
    const { src } = await getImage({ src: image.default, format: 'webp' });
    text = text.replaceAll(new RegExp(`\\]\\((?:\\.\\./)+${path ?? ''}\\)`, 'g'), `](${src})`);
  }
  return text.replace(/\]\(\/(?!\/)/g, `](${site.origin}/`).trim();
}

const list = (items: string[]): string => items.map((item) => `- ${item}`).join('\n');

export interface MarkdownPage {
  /** The page's path, such as "/tr/projects/". */
  path: string;
  text: string;
}

export async function markdownPages(site: URL): Promise<MarkdownPage[]> {
  return (await Promise.all(locales.map((locale) => pagesOf(locale, site)))).flat();
}

async function pagesOf(locale: Locale, site: URL): Promise<MarkdownPage[]> {
  const href = (path: string): string => new URL(path, site).href;
  /** A link to another page's markdown, so an agent can stay with it. */
  const to = (label: string, path: string): string =>
    `[${label}](${href(markdownPath(localizePath(path, locale)))})`;
  const page = (path: string, title: string, parts: (string | false | undefined)[]) => ({
    path: localizePath(path, locale),
    text: `${[
      `# ${title}`,
      ...parts,
      '---',
      list([
        `${t(locale, 'markdown.page')}: ${href(localizePath(path, locale))}`,
        ...alternates(path)
          .filter((v) => v.locale !== locale)
          .map((v) => `${ui[v.locale]['language.name']}: ${href(markdownPath(v.path))}`),
      ]),
    ]
      .filter(Boolean)
      .join('\n\n')}\n`,
  });

  const person = (await profile(locale)).data;
  const works = await projects(locale);
  const texts = await articles(locale);
  const present = t(locale, 'period.present');
  const period = (data: { start: string; end?: string | undefined }): string =>
    formatPeriod(data.start, data.end, locale, present);
  const projectList = list(
    works.map((p) => `${to(p.data.title, `/projects/${slugOf(p)}/`)}: ${p.data.summary}`),
  );
  const articleList = list(
    texts.map((a) => `${to(a.data.title, `/articles/${slugOf(a)}/`)}: ${a.data.description}`),
  );

  const home = page('/', person.name, [
    `**${person.role}**`,
    person.pitch,
    person.availability,
    `## ${t(locale, 'section.projects')}`,
    projectList,
    texts.length > 0 && `## ${t(locale, 'section.articles')}\n\n${articleList}`,
    `## ${t(locale, 'section.experience')}`,
    ...(await experience(locale)).map(({ data, body }) =>
      [
        `### ${data.role}, ${data.organization}`,
        [period(data), data.location].filter(Boolean).join(' · '),
        (body ?? '').trim(),
      ].join('\n\n'),
    ),
    `## ${t(locale, 'section.skills')}`,
    list((await skills(locale)).map(({ data }) => `${data.title}: ${data.items.join(', ')}`)),
    `## ${t(locale, 'section.education')}`,
    list(
      (await education(locale)).map(
        ({ data }) => `${data.institution}, ${data.degree}, ${period(data)}`,
      ),
    ),
    `## ${t(locale, 'section.languages')}`,
    list(person.languages.map(({ name, level }) => `${name}: ${level}`)),
    `## ${t(locale, 'section.certifications')}`,
    list(
      (await certifications(locale)).map(({ data }) =>
        [
          data.name,
          data.issuer,
          formatDay(data.issued, locale),
          data.links.verify && `[${t(locale, 'cert.verify')}](${data.links.verify})`,
        ]
          .filter(Boolean)
          .join(', '),
      ),
    ),
    `## ${t(locale, 'section.contact')}`,
    list([
      `${t(locale, 'contact.email')}: ${person.email}`,
      `LinkedIn: ${person.links.linkedin}`,
      `GitHub: ${person.links.github}`,
      person.location,
      `${t(locale, 'markdown.resume')}: ${href(resumePath(locale))}`,
      `${t(locale, 'hero.cv')}: ${href('/Onur_Kangal_CV.pdf')}`,
    ]),
  ]);

  const projectPages = works.map((project) => {
    const { title, summary, status, year, stack, links } = project.data;
    const named = { site: links.site, repo: links.repo, release: links.release };
    return page(`/projects/${slugOf(project)}/`, title, [
      summary,
      `${t(locale, `project.status.${status}`)} · ${String(year)} · ${t(locale, 'project.stack')}: ${stack.join(', ')}`,
      (['site', 'repo', 'release'] as const).some((name) => named[name]) &&
        list(
          (['site', 'repo', 'release'] as const).flatMap((name) =>
            named[name] ? [`${t(locale, `project.${name}`)}: ${named[name]}`] : [],
          ),
        ),
      (project.body ?? '').trim(),
    ]);
  });

  const articlePages = await Promise.all(
    texts.map(async (article) => {
      const { title, description, published, updated, license, source } = article.data;
      return page(`/articles/${slugOf(article)}/`, title, [
        `> ${description}`,
        list([
          `${t(locale, 'article.published')}: ${formatDay(published, locale)}`,
          ...(updated ? [`${t(locale, 'article.updated')}: ${formatDay(updated, locale)}`] : []),
          ...(license
            ? [`${t(locale, 'article.license')}: [${license.name}](${license.url})`]
            : []),
          ...(source ? [`${t(locale, 'article.source')}: ${source}`] : []),
        ]),
        await standalone(article.body ?? '', site),
      ]);
    }),
  );

  return [
    home,
    page('/projects/', t(locale, 'section.projects'), [projectList]),
    page('/articles/', t(locale, 'section.articles'), [articleList]),
    ...projectPages,
    ...articlePages,
  ];
}
