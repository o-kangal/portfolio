/// <reference types="node" />
// Reads content files the way tests need them: without Astro's runtime.
import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { parse } from 'yaml';

import { contentCollections, type CollectionName } from '../../src/content.schemas';

export const contentDir = new URL('../../src/content/', import.meta.url).pathname;

export const collectionNames = Object.keys(contentCollections) as CollectionName[];

/** The data of a content file: a YAML file whole, a Markdown file's front matter. */
export function dataOf(file: string): unknown {
  const source = readFileSync(file, 'utf8');
  if (file.endsWith('.yaml')) return parse(source);
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match?.[1]) throw new Error(`${file}: no front matter`);
  return parse(match[1]);
}

export const filesOf = (name: CollectionName): string[] =>
  globSync(contentCollections[name].pattern, { cwd: join(contentDir, name) }).map((f) =>
    join(contentDir, name, f),
  );

/** The locale folder a content file sits in. */
export const localeOf = (file: string): string => basename(dirname(file));

/** The file name without its extension: the entry's slug. */
export const slugOfFile = (file: string): string => basename(file).replace(/\.[^.]+$/, '');

/** A run of digits and separators with ten digits or more reads as a phone number. */
/** Numbers inside a URL (a certificate id, a hash) are part of an address, not a phone number. */
const phoneLike = /\+?\d[\d\s().-]{8,}\d/g;
const url = /https?:\/\/[^\s"'<>)]+/g;
export const looksLikePhone = (text: string): boolean =>
  (text.replace(url, ' ').match(phoneLike) ?? []).some(
    (run) => run.replace(/\D/g, '').length >= 10,
  );
