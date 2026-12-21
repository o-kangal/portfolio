/// <reference types="node" />
// Helpers for tests that read the site built once per run (tests/support/global-setup.ts).
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inject } from 'vitest';

/** The directory the site was built into for this test run. */
export const builtSite = (): string => inject('outDir');

/** Every built page, as paths relative to the output directory. */
export const htmlFiles = (outDir: string): string[] =>
  globSync('**/*.html', { cwd: outDir }).sort();

export const readBuilt = (outDir: string, file: string): string =>
  readFileSync(join(outDir, file), 'utf8');

/** The URL path a built file is served at: "projects/x/index.html" is "/projects/x/". */
export const urlPathOf = (file: string): string => `/${file.replace(/index\.html$/, '')}`;

/** The file a URL path is served from. */
export const fileOfUrlPath = (path: string): string =>
  path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1);

/** The visible text of a page: tags removed, common entities decoded, whitespace collapsed. */
export function textOf(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}

export const collapse = (text: string): string => text.replace(/\s+/g, ' ').trim();
