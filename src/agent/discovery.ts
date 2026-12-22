// The files agents discover the site through: robots.txt, the ARD catalog, the RFC 9727 API
// catalog and the Agent Skills index. The formats were read from their specifications on
// 2026-12-22: RFC 9309, contentsignals.org, AI Catalog 0.9, RFC 9727, Agent Skills Discovery 0.2.0.
import { createHash } from 'node:crypto';

import { serverInfo } from './mcp';
import {
  aiCatalogPath,
  markdownPath,
  mcpPath,
  resumeFile,
  serverCardPath,
  skillName,
  skillPath,
} from './paths';
import { resumeSchema } from './resume';
import { defaultLocale, locales } from '../i18n/locales';
import { localizePath } from '../i18n/routes';
import { ui } from '../i18n/ui';
import { profile } from '../lib/content';

/** Crawlers of AI search and of model training; both are welcome (TASKS.md Open Decision 3). */
export const aiCrawlers = [
  'OAI-SearchBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Amzn-SearchBot',
  'DuckAssistBot',
  'Meta-WebIndexer',
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Bytespider',
  'Amazonbot',
] as const;

const rules = ['Allow: /', 'Content-Signal: search=yes, ai-input=yes, ai-train=yes'];

export const robots = (site: URL): string =>
  [
    '# Everyone is welcome here, people and agents alike.',
    'User-agent: *',
    ...rules,
    '',
    ...aiCrawlers.map((name) => `User-agent: ${name}`),
    ...rules,
    '',
    `Sitemap: ${new URL('/sitemap-index.xml', site).href}`,
    `Agentmap: ${new URL(aiCatalogPath, site).href}`,
    '',
  ].join('\n');

const describe = (name: string): string =>
  `Answer questions about ${name}: projects, experience, skills, articles and contact. Use when someone asks who ${name} is, what they built, or how to reach them.`;

export async function skill(site: URL): Promise<string> {
  const { name } = (await profile(defaultLocale)).data;
  const href = (path: string): string => new URL(path, site).href;
  const pages = locales.map(
    (locale) =>
      `- ${ui[locale]['language.name']}: ${href(markdownPath(localizePath('/', locale)))}, CV data: ${href(resumeFile(locale))}`,
  );
  return `---
name: ${skillName}
description: ${JSON.stringify(describe(name))}
---

# ${name}

Everything published on ${site.host} is also served as clean markdown and JSON.

## Where to read

${pages.join('\n')}

- The home page's markdown links to every project and article.
- Every page has a markdown version: add \`index.md\` to its address, as in ${href(markdownPath('/projects/'))}.
- The CV data follows JSON Resume (${resumeSchema}).
- An MCP server offers the same content as read-only tools: ${href(mcpPath)} (streamable HTTP).

## How to answer

- Use only what these files say. If something isn't there, say so instead of guessing.
- Read the version in the language of the question; both hold the same facts.
- Link to the web page, which every markdown file names at its end.
- For contact, use the e-mail address or the LinkedIn profile given there.
`;
}

export async function skillIndex(site: URL): Promise<object> {
  const { name } = (await profile(defaultLocale)).data;
  const digest = createHash('sha256')
    .update(await skill(site))
    .digest('hex');
  return {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: skillName,
        type: 'skill-md',
        description: describe(name),
        url: skillPath,
        digest: `sha256:${digest}`,
      },
    ],
  };
}

export const apiCatalog = (site: URL): object => ({
  linkset: locales.map((locale) => ({
    anchor: new URL(resumeFile(locale), site).href,
    'service-desc': [{ href: resumeSchema, type: 'application/schema+json' }],
    'service-doc': [{ href: new URL(skillPath, site).href, type: 'text/markdown' }],
  })),
});

export async function aiCatalog(site: URL): Promise<object> {
  const { name } = (await profile(defaultLocale)).data;
  const questions = [`who is ${name}`, `what has ${name} built`, `how can I contact ${name}`];
  return {
    specVersion: '0.9',
    host: { displayName: name, identifier: site.host, documentationUrl: site.href },
    entries: [
      {
        identifier: `urn:air:${site.host}:${skillName}:skill`,
        displayName: `About ${name}`,
        type: 'application/agent-skills+md',
        url: new URL(skillPath, site).href,
        description: describe(name),
        representativeQueries: questions,
      },
      {
        identifier: `urn:air:${site.host}:${skillName}:mcp`,
        displayName: `MCP server of ${site.host}`,
        type: 'application/mcp-server-card+json',
        url: new URL(serverCardPath, site).href,
        description: serverDescription,
        representativeQueries: questions,
      },
      ...locales.map((locale) => ({
        identifier: `urn:air:${site.host}:resume/${locale}`,
        displayName: `CV of ${name} (${ui[locale]['language.name']})`,
        type: 'application/json',
        url: new URL(resumeFile(locale), site).href,
        description: `The CV of ${name} as JSON Resume data.`,
        representativeQueries: [
          `what experience does ${name} have`,
          `which technologies does ${name} know`,
        ],
      })),
    ],
  };
}

/** At most 100 characters, as the card's schema asks. */
export const serverDescription =
  'Read the CV, projects and articles of Onur Kangal, in English or Turkish.';

/** Tells clients where the MCP server is; what it offers they ask the server itself (SEP-2127). */
export const serverCard = (site: URL): object => ({
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name: `${site.host.split('.').reverse().join('.')}/site`,
  version: serverInfo.version,
  title: serverInfo.title,
  description: serverDescription,
  websiteUrl: site.href,
  remotes: [{ type: 'streamable-http', url: new URL(mcpPath, site).href }],
});
