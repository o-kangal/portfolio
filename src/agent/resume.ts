// The CV as data, in the JSON Resume format (jsonresume.org), from the same content as the pages.
// Like every page it leaves out the phone number (SPEC §4.5): the content doesn't hold it.
import type { Locale } from '../i18n/locales';
import { localizePath } from '../i18n/routes';
import {
  certifications,
  education,
  experience,
  profile,
  projects,
  skills,
  slugOf,
} from '../lib/content';

export const resumeSchema =
  'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json';

/** Where a locale's CV data is served. */
export const resumePath = (locale: Locale): string => localizePath('/resume.json', locale);

export async function resume(locale: Locale, site: URL) {
  const absolute = (path: string): string => new URL(localizePath(path, locale), site).href;
  const person = (await profile(locale)).data;
  return {
    $schema: resumeSchema,
    basics: {
      name: person.name,
      label: person.role,
      email: person.email,
      url: absolute('/'),
      summary: [person.pitch, person.availability].filter(Boolean).join(' '),
      location: { address: person.location },
      profiles: [
        { network: 'GitHub', url: person.links.github },
        { network: 'LinkedIn', url: person.links.linkedin },
      ],
    },
    work: (await experience(locale)).map(({ data, body }) => ({
      name: data.organization,
      position: data.role,
      ...(data.location && { location: data.location }),
      startDate: data.start,
      ...(data.end && { endDate: data.end }),
      summary: (body ?? '').trim(),
    })),
    education: (await education(locale)).map(({ data }) => ({
      institution: data.institution,
      studyType: data.degree,
      ...(data.field && { area: data.field }),
      startDate: data.start,
      ...(data.end && { endDate: data.end }),
    })),
    skills: (await skills(locale)).map(({ data }) => ({ name: data.title, keywords: data.items })),
    languages: person.languages.map(({ name, level }) => ({ language: name, fluency: level })),
    projects: (await projects(locale)).map((project) => ({
      name: project.data.title,
      description: project.data.summary,
      url: absolute(`/projects/${slugOf(project)}/`),
      keywords: project.data.stack,
    })),
    certificates: (await certifications(locale)).map(({ data }) => ({
      name: data.name,
      issuer: data.issuer,
      date: data.issued.toISOString().slice(0, 10),
      ...(data.links.verify && { url: data.links.verify }),
    })),
    meta: { canonical: new URL(resumePath(locale), site).href, version: 'v1.0.0' },
  };
}

export type Resume = Awaited<ReturnType<typeof resume>>;
