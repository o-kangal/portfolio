// WebMCP: the page offers read-only tools to an agent inside the browser. The draft moved from
// `document.modelContext` (what Chrome ships today) to `window.toolManager`; both are supported
// and nothing happens without them. https://webmachinelearning.github.io/webmcp/
import { markdownPath } from './paths';

type Schema = Record<string, unknown>;

export interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Schema;
  outputSchema: Schema;
  readOnly: boolean;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface Registry {
  registerTool: (tool: object) => Promise<unknown> | undefined;
}

const text = (description: string): Schema => ({ type: 'string', description });

async function read(path: string): Promise<Response> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} answered ${String(response.status)}`);
  return response;
}

/** The markdown file of a page of this site, from a path or a full address. */
export function markdownFor(page: string, origin: string): string {
  const url = new URL(page, origin);
  if (url.origin !== origin) throw new Error('Only pages of this site can be read');
  const path = url.pathname.replace(/index\.(md|html)$/, '');
  return markdownPath(path.endsWith('/') ? path : `${path}/`);
}

export function tools(page: Document): Tool[] {
  const home = page.documentElement.lang === 'tr' ? '/tr/' : '/';
  const origin = page.location.origin;
  return [
    {
      name: 'get_resume',
      title: 'Get the CV',
      description:
        'Returns the site owner’s CV as JSON Resume data: experience, projects, skills, education and contact, in the language of the page.',
      inputSchema: { type: 'object', properties: {} },
      outputSchema: { type: 'object' },
      readOnly: true,
      execute: async () => (await read(`${home}resume.json`)).json() as Promise<unknown>,
    },
    {
      name: 'read_page',
      title: 'Read a page',
      description:
        'Returns a page of this site as markdown. The home page links to every project and article.',
      inputSchema: {
        type: 'object',
        properties: { path: text(`The page’s path, such as "${home}" or "${home}projects/"`) },
        required: ['path'],
      },
      outputSchema: { type: 'string' },
      readOnly: true,
      execute: async ({ path }) => {
        if (typeof path !== 'string') throw new Error('path must be text');
        return (await read(markdownFor(path, origin))).text();
      },
    },
    {
      name: 'switch_language',
      title: 'Switch language',
      description: 'Opens this page in the site’s other language (English or Turkish).',
      inputSchema: { type: 'object', properties: {} },
      outputSchema: { type: 'string' },
      readOnly: false,
      execute: () => {
        const link = page.querySelector<HTMLAnchorElement>('header a[hreflang]');
        if (!link) return Promise.reject(new Error('This page has no other language'));
        // After the answer is on its way: leaving the page ends the tool call.
        setTimeout(() => {
          link.click();
        });
        return Promise.resolve(`Opening ${link.href}`);
      },
    },
  ];
}

const registryIn = (owner: object, name: string): Registry | undefined => {
  const value: unknown = Reflect.get(owner, name);
  const usable = typeof value === 'object' && value !== null && 'registerTool' in value;
  return usable ? (value as Registry) : undefined;
};

export async function startWebMcp(page: Document, owner: object): Promise<void> {
  const current = registryIn(owner, 'toolManager');
  const earlier = current ? undefined : registryIn(page, 'modelContext');
  if (!current && !earlier) return;
  for (const { readOnly, title, description, inputSchema, outputSchema, ...tool } of tools(page)) {
    const about = {
      title,
      description,
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: readOnly },
    };
    try {
      await (current
        ? current.registerTool({ ...tool, naturalLanguageProperties: about })
        : earlier?.registerTool({ ...tool, ...about }));
    } catch {
      // The interface is still a draft; a browser that refuses a tool leaves the page as it is.
    }
  }
}
