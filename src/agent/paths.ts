import type { Locale } from '../i18n/locales';
import { localizePath } from '../i18n/routes';

/** Where the markdown version of a page is served: "/projects/" has "/projects/index.md". */
export const markdownPath = (page: string): string => `${page}index.md`;

export const skillName = 'onur-kangal';
export const skillPath = `/.well-known/agent-skills/${skillName}/SKILL.md`;
export const skillIndexPath = '/.well-known/agent-skills/index.json';
export const apiCatalogPath = '/.well-known/api-catalog';
export const aiCatalogPath = '/.well-known/ai-catalog.json';

/** The MCP endpoint and, below it, its Server Card (SEP-2127). */
export const mcpPath = '/mcp';
export const serverCardPath = '/mcp/server-card';

/** Where a locale's CV data is served. */
export const resumeFile = (locale: Locale): string => localizePath('/resume.json', locale);

/** The markdown file of a page of this site, from a path or a full address. */
export function markdownFor(page: string, origin: string): string {
  const url = new URL(page, origin);
  if (url.origin !== origin) throw new Error('Only pages of this site can be read');
  const path = url.pathname.replace(/index\.(md|html)$/, '');
  return markdownPath(path.endsWith('/') ? path : `${path}/`);
}
