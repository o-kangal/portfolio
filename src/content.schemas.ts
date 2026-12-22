// Schemas of the content collections, kept apart from src/content.config.ts so tests can validate
// the content files without Astro's runtime. Every entry exists once per locale, as
// src/content/<collection>/<locale>/<name>.<ext> (SPEC §4.1, §4.3).
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/ });
/** A date as written on a CV: YYYY-MM, or YYYY when only the year is known. */
const yearMonth = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'expected YYYY-MM or YYYY');

/** An end, when there is one, is not before the start, compared at their common precision. */
const ordered = (value: { start: string; end?: string | undefined }): boolean => {
  if (value.end === undefined) return true;
  const length = Math.min(value.start.length, value.end.length);
  return value.end.slice(0, length) >= value.start.slice(0, length);
};

/** Public contact data only: the phone number never enters content (SPEC §4.5). */
const profile = () =>
  z.strictObject({
    name: text,
    role: text,
    pitch: text,
    /** What kind of work Onur is open to, when looking. */
    availability: text.optional(),
    location: text,
    email: z.email(),
    links: z.strictObject({ github: httpsUrl, linkedin: httpsUrl }),
    languages: z.array(z.strictObject({ name: text, level: text })).min(1),
  });

const experience = () =>
  z
    .strictObject({
      role: text,
      organization: text,
      location: text.optional(),
      start: yearMonth,
      end: yearMonth.optional(),
    })
    .refine(ordered, 'end is before start');

const project = <I extends z.ZodType>(image: () => I) =>
  z.strictObject({
    title: text,
    summary: text,
    status: z.enum(['live', 'in-progress', 'archived']),
    featured: z.boolean().default(false),
    year: z.int().min(2000).max(2100),
    stack: z.array(text).min(1),
    links: z
      .strictObject({
        site: httpsUrl.optional(),
        repo: httpsUrl.optional(),
        release: httpsUrl.optional(),
      })
      .default({}),
    /** A real screenshot, and what it shows for those who can't see it. */
    image: z.strictObject({ src: image(), alt: text }).optional(),
    /** Without one, the project gets a pixel mark drawn from its name. */
    logo: image().optional(),
    order: z.int(),
  });

const skills = () => z.strictObject({ title: text, items: z.array(text).min(1), order: z.int() });

const education = () =>
  z
    .strictObject({
      institution: text,
      degree: text,
      field: text.optional(),
      start: yearMonth,
      end: yearMonth.optional(),
    })
    .refine(ordered, 'end is before start');

const article = () =>
  z
    .strictObject({
      title: text,
      description: text,
      published: z.coerce.date(),
      updated: z.coerce.date().optional(),
      tags: z.array(text).default([]),
      /** An article published under its own license, unlike the site's other content. */
      license: z.strictObject({ name: text, url: httpsUrl }).optional(),
      /** Where the article was first published, when that was elsewhere. */
      source: httpsUrl.optional(),
    })
    .refine(
      (a) => a.updated === undefined || a.updated >= a.published,
      'updated is before published',
    );

/** A certificate: its preview is optimized, its full-size image is served as is from public/. */
const certification = <I extends z.ZodType>(image: () => I) =>
  z.strictObject({
    name: text,
    issuer: text,
    issued: z.coerce.date(),
    hours: z.int().positive().optional(),
    image: image(),
    file: z
      .string()
      .regex(/^\/certifications\/[a-z0-9-]+\.(jpg|png)$/, 'a file in public/certifications'),
    links: z.strictObject({ verify: httpsUrl.optional(), course: httpsUrl.optional() }).default({}),
  });

/**
 * Every collection: the file pattern under src/content/<name>/ and its schema. Schemas take the
 * collection's image helper, which projects and certifications use.
 */
export const contentCollections = {
  profile: { pattern: '*/*.yaml', schema: profile },
  experience: { pattern: '*/*.md', schema: experience },
  projects: { pattern: '*/*.md', schema: project },
  skills: { pattern: '*/*.yaml', schema: skills },
  education: { pattern: '*/*.yaml', schema: education },
  articles: { pattern: '*/*.{md,mdx}', schema: article },
  certifications: { pattern: '*/*.yaml', schema: certification },
};

export type CollectionName = keyof typeof contentCollections;
