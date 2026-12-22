/// <reference types="node" />
// The machine-readable side of the site (SPEC §3.5, TASKS.md Task 12): markdown versions, the CV
// as data, the discovery files with their headers, and the tools offered to agents in the browser.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

import { dataOf, filesOf, localeOf } from './support/content-files';
import { builtSite, collapse, htmlFiles, readBuilt, textOf, urlPathOf } from './support/site';
import { startWebMcp, tools } from '../src/agent/webmcp';
import {
  aiCatalogPath,
  apiCatalogPath,
  markdownFor,
  markdownPath,
  mcpPath,
  skillIndexPath,
  skillPath,
} from '../src/agent/paths';
import type { CollectionName } from '../src/content.schemas';
import { locales } from '../src/i18n/locales';
import { localeOfPath, localizePath } from '../src/i18n/routes';

const outDir = builtSite();
const origin = 'https://okangal.com';
const pages = htmlFiles(outDir)
  .filter((file) => !file.endsWith('404.html'))
  .map(urlPathOf);
const built = (path: string): string => readBuilt(outDir, path);
const json = (path: string) => JSON.parse(built(path)) as Record<string, unknown>;
const entries = (collection: CollectionName, locale: string) =>
  filesOf(collection)
    .filter((file) => localeOf(file) === locale)
    .map((file) => dataOf(file) as Record<string, unknown>);

/** Every address of this site in a text has a file behind it. */
function expectServed(text: string): void {
  const found = [...text.matchAll(/https:\/\/okangal\.com(\/[^\s)"'>]*)/g)].map((m) => m[1] ?? '/');
  expect(found.length).toBeGreaterThan(0);
  // The MCP endpoint is a Function (tests/functions.test.ts), not a file.
  for (const address of found.filter((path) => path !== mcpPath)) {
    const path = address.replace(/[.,;:]$/, '');
    const file = path.endsWith('/') ? `${path}index.html` : path;
    expect(existsSync(join(outDir, file)), address).toBe(true);
  }
}

/** The headers `_headers` sets for one exact path or pattern. */
function headersOf(pattern: string): Map<string, string> {
  const block =
    built('_headers')
      .split(`\n${pattern}\n`)[1]
      ?.split(/\n(?=\S|\n)/)[0] ?? '';
  return new Map(
    block
      .split('\n')
      .filter((line) => line.startsWith('  '))
      .map((line) => {
        const colon = line.indexOf(':');
        return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
      }),
  );
}

describe.each(pages)('the markdown of %s', (path) => {
  const text = built(markdownPath(path));

  it('has the title of the page and names the page', () => {
    const heading = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(built(`${path}index.html`))?.[1] ?? '';
    expect(text.split('\n')[0]).toBe(`# ${collapse(textOf(heading))}`);
    expect(text).toContain(`${origin}${path}`);
    expect(built(`${path}index.html`)).toContain(
      `<link rel="alternate" type="text/markdown" href="${markdownPath(path)}">`,
    );
  });

  it('works away from the page: every link of the site is whole and leads somewhere', () => {
    const prose = text.replace(/^```[\s\S]*?^```/gm, '');
    expect(prose.match(/\]\((?!https?:|#|mailto:)[^)]*\)|<img\b/g)).toBeNull();
    expectServed(prose);
  });
});

describe.each(locales)('the home page as data in %s', (locale) => {
  const text = built(markdownPath(localizePath('/', locale)));
  const cv = json(localizePath('/resume.json', locale));

  it('holds every job, project, school and certificate, in markdown and in the CV data', () => {
    const lists: [CollectionName, string, string][] = [
      ['experience', 'work', 'organization'],
      ['projects', 'projects', 'title'],
      ['skills', 'skills', 'title'],
      ['education', 'education', 'institution'],
      ['certifications', 'certificates', 'name'],
    ];
    for (const [collection, key, field] of lists) {
      const all = entries(collection, locale);
      expect(cv[key], key).toHaveLength(all.length);
      for (const data of all) {
        expect(text, collection).toContain(data[field]);
        expect(JSON.stringify(cv[key]), collection).toContain(JSON.stringify(data[field]));
      }
    }
  });

  it('names the person and their public contacts', () => {
    const [person] = entries('profile', locale);
    expect(cv['basics']).toMatchObject({
      name: person?.['name'],
      label: person?.['role'],
      email: person?.['email'],
      url: origin + localizePath('/', locale),
    });
    expect(cv['basics']).not.toHaveProperty('phone');
  });
});

describe('robots.txt', () => {
  const text = built('robots.txt');

  it('lets every crawler in and states what the content may be used for', () => {
    expect(text).not.toContain('Disallow');
    for (const group of text.split('\n\n').filter((part) => part.includes('User-agent:'))) {
      expect(group).toContain('Allow: /');
      expect(group).toContain('Content-Signal: search=yes, ai-input=yes, ai-train=yes');
    }
    expect(text).toMatch(/^User-agent: \*$/m);
    for (const name of ['GPTBot', 'ClaudeBot', 'OAI-SearchBot']) {
      expect(text).toContain(`User-agent: ${name}`);
    }
  });

  it('names the sitemap and the catalog', () => {
    expect(text).toContain(`Sitemap: ${origin}/sitemap-index.xml`);
    expectServed(text);
  });
});

describe('the catalogs', () => {
  it('list resources that exist, one way each', () => {
    const catalog = json(aiCatalogPath) as { specVersion: string; entries: object[] };
    expect(catalog.specVersion).toBe('0.9');
    expect(catalog.entries.length).toBeGreaterThan(0);
    const names = catalog.entries.map((entry) => {
      expect(entry).toMatchObject({
        type: expect.any(String) as string,
        url: expect.stringContaining(origin) as string,
      });
      expect(entry).not.toHaveProperty('data');
      return Reflect.get(entry, 'identifier') as string;
    });
    for (const name of names) expect(name).toMatch(/^urn:air:okangal\.com:[a-z/-]+(:[a-z]+)?$/);
    expect(new Set(names).size).toBe(names.length);
    expectServed(built(aiCatalogPath));
  });

  it('describe the CV data as an API (RFC 9727)', () => {
    const { linkset } = json(apiCatalogPath) as { linkset: Record<string, unknown>[] };
    expect(linkset.map((entry) => entry['anchor'])).toEqual(
      locales.map((locale) => origin + localizePath('/resume.json', locale)),
    );
    for (const entry of linkset) expect(entry).toHaveProperty('service-desc');
    expectServed(built(apiCatalogPath));
  });

  it('publish the skill with the digest of the file that is served', () => {
    const { skills } = json(skillIndexPath) as { skills: Record<string, string>[] };
    expect(skills).toHaveLength(1);
    const [skill] = skills;
    const text = built(skillPath);
    expect(skill?.['url']).toBe(skillPath);
    expect(skill?.['name']).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(skill?.['digest']).toBe(`sha256:${createHash('sha256').update(text).digest('hex')}`);
    expect(text.startsWith(`---\nname: ${skill?.['name'] ?? ''}\n`)).toBe(true);
    expectServed(text);
  });
});

describe('the headers', () => {
  it('give every machine-readable file its type and let any page read it', () => {
    const types: [string, string | undefined][] = [
      ['/*.md', 'text/markdown; charset=utf-8'],
      [aiCatalogPath, 'application/ai-catalog+json'],
      [
        apiCatalogPath,
        'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      ],
      [skillIndexPath, 'application/json'],
      ...locales.map((l): [string, undefined] => [localizePath('/resume.json', l), undefined]),
    ];
    for (const [pattern, type] of types) {
      const headers = headersOf(pattern);
      expect(headers.get('Access-Control-Allow-Origin'), pattern).toBe('*');
      expect(headers.get('Content-Type'), pattern).toBe(type);
    }
  });

  it.each(locales)('link to them from the %s home page', (locale) => {
    const home = localizePath('/', locale);
    const link = headersOf(home).get('Link') ?? '';
    for (const relation of ['ai-catalog', 'api-catalog', 'describedby', 'alternate']) {
      expect(link).toContain(`rel="${relation}"`);
    }
    for (const [, target] of link.matchAll(/<([^>]+)>/g)) {
      expect(existsSync(join(outDir, target ?? '')), target).toBe(true);
    }
    expect(link).toContain(`<${markdownPath(home)}>`);
  });
});

describe('the tools in the page (WebMCP)', () => {
  const pageAt = (path: string): Document =>
    new JSDOM(built(`${path}index.html`), { url: origin + path }).window.document;

  it('read only markdown of this site, whatever address they are given', () => {
    expect(markdownFor('/projects/', origin)).toBe('/projects/index.md');
    expect(markdownFor('/projects', origin)).toBe('/projects/index.md');
    expect(markdownFor(`${origin}/tr/index.md`, origin)).toBe('/tr/index.md');
    expect(markdownFor('/../../etc/?x=1#y', origin)).toBe('/etc/index.md');
    for (const elsewhere of ['https://example.com/', '//example.com/', 'javascript:alert(1)']) {
      expect(() => markdownFor(elsewhere, origin), elsewhere).toThrow();
    }
  });

  it('are described for agents, and only the language switch does more than read', () => {
    for (const path of pages) expect(localeOfPath(path)).toBe(pageAt(path).documentElement.lang);
    const all = tools(pageAt('/tr/'));
    expect(all.filter((tool) => !tool.readOnly).map((tool) => tool.name)).toEqual([
      'switch_language',
    ]);
    for (const tool of all) expect(tool.description.length).toBeGreaterThan(20);
  });

  it('are registered with the current draft first, else with what browsers ship today', async () => {
    const seen: Record<string, object[]> = { current: [], shipped: [] };
    const registry = (name: string) => ({
      registerTool: (tool: object) => {
        seen[name]?.push(tool);
        return Promise.resolve();
      },
    });
    const page = pageAt('/');
    await startWebMcp(page, {});
    Object.assign(page, { modelContext: registry('shipped') });
    await startWebMcp(page, {});
    await startWebMcp(page, { toolManager: registry('current') });
    const count = tools(page).length;
    expect(seen['shipped']).toHaveLength(count);
    expect(seen['current']).toHaveLength(count);
    for (const tool of seen['shipped'] ?? []) expect(tool).toHaveProperty('inputSchema');
    for (const tool of seen['current'] ?? []) {
      expect(tool).toHaveProperty('naturalLanguageProperties.outputSchema');
    }
  });

  it('leave the page alone when a browser refuses them', async () => {
    const toolManager = { registerTool: () => Promise.reject(new Error('no')) };
    await expect(startWebMcp(pageAt('/'), { toolManager })).resolves.toBeUndefined();
  });
});
