// A read-only MCP server over the published files (SPEC §4.10): no state, no secrets, nothing that
// writes. It speaks the stateless revision 2026-07-28 and, for the clients in use today, the
// earlier ones that open with `initialize`; those need no session here either.
// https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
import { markdownFor, resumeFile } from './paths';
import { isLocale, locales } from '../i18n/locales';

const modern = '2026-07-28';
const legacy = ['2025-11-25', '2025-06-18', '2025-03-26'] as const;
const supported: readonly string[] = [modern, ...legacy];

/** Larger than any request to these tools, small enough to be read without harm. */
export const maxBody = 32 * 1024;

export const serverInfo = { name: 'okangal.com', title: 'Onur Kangal', version: '1.0.0' } as const;

/** The pages name each other by this address, wherever the server runs. */
const siteOrigin = `https://${serverInfo.name}`;

const instructions =
  'The published content of okangal.com, the site of Onur Kangal: a CV as data, and every page as markdown. Start with get_resume, or read_page with "/", which links to every project and article. Answer only from what these return.';

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export const mcpTools = [
  {
    name: 'get_resume',
    title: 'Get the CV',
    description:
      'Returns the CV of Onur Kangal as JSON Resume data: experience, projects, skills, education and contact.',
    inputSchema: {
      type: 'object',
      properties: {
        language: { type: 'string', enum: [...locales], description: 'Defaults to English (en).' },
      },
      additionalProperties: false,
    },
    annotations: readOnly,
  },
  {
    name: 'read_page',
    title: 'Read a page',
    description:
      'Returns a page of okangal.com as markdown. "/" (or "/tr/" in Turkish) links to every project and article.',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'The path of the page, such as "/projects/".' },
      },
      required: ['path'],
      additionalProperties: false,
    },
    annotations: readOnly,
  },
] as const;

/** Reads a published file by its path; nothing else is within reach of the tools. */
export type ReadFile = (path: string) => Promise<Response>;

type Json = Record<string, unknown>;
type Id = string | number;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const code = {
  parse: -32700,
  request: -32600,
  method: -32601,
  params: -32602,
  internal: -32603,
  header: -32020,
  version: -32022,
} as const;

/** A refusal: the HTTP status and the JSON-RPC error it carries. */
class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: number,
    message: string,
    readonly data?: Json,
  ) {
    super(message);
  }
}

// Any page may call it: it holds public content only and knows no cookies or keys.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id',
  'Access-Control-Max-Age': '86400',
};
const headers = {
  ...cors,
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

const answer = (status: number, body?: Json, more: Record<string, string> = {}): Response =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...more,
    },
  });

const failure = (status: number, id: Id | null, error: Json, more?: Record<string, string>) =>
  answer(status, { jsonrpc: '2.0', id, error }, more);

/** The body as text, given up on as soon as it is too long, whatever its length header says. */
async function readBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = (await reader.read()) as { done: boolean; value?: Uint8Array };
    if (done || value === undefined) return text + decoder.decode();
    size += value.byteLength;
    if (size > maxBody) {
      await reader.cancel();
      throw new Refusal(413, code.request, 'The request is too large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** An origin a browser sends for a web page; "null" and other schemes are turned away. */
function isWebOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === origin;
  } catch {
    return false;
  }
}

/** A mirrored header, decoded when the client had to encode it. */
function decoded(value: string | null): string | null {
  const encoded = /^=\?base64\?([A-Za-z0-9+/=]*)\?=$/.exec(value ?? '')?.[1];
  if (encoded === undefined) return value;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** Checks the version and the mirrored headers; true for the stateless revision. */
function isModern(request: Request, method: string, params: Json): boolean {
  const meta = isObject(params['_meta']) ? params['_meta'] : {};
  const inBody: unknown = meta['io.modelcontextprotocol/protocolVersion'];
  const inHeader = request.headers.get('MCP-Protocol-Version');
  const version: unknown = inBody ?? inHeader;
  if (version === null) return false;
  if (typeof version !== 'string' || !supported.includes(version)) {
    throw new Refusal(400, code.version, 'Unsupported protocol version', {
      supported: [...supported],
      requested: typeof version === 'string' ? version.slice(0, 40) : null,
    });
  }
  if (inBody === undefined && version !== modern) return false;
  const mirrored: [string, unknown][] = [
    ['MCP-Protocol-Version', inBody],
    ['Mcp-Method', method],
    ...(method === 'tools/call' ? [['Mcp-Name', params['name']] as [string, unknown]] : []),
  ];
  for (const [name, value] of mirrored) {
    if (decoded(request.headers.get(name)) !== value) {
      throw new Refusal(400, code.header, `Header mismatch: ${name} doesn't match the body`);
    }
  }
  if (!isObject(meta['io.modelcontextprotocol/clientCapabilities'])) {
    throw new Refusal(400, code.params, '_meta must hold the client capabilities');
  }
  return true;
}

/** What a tool answers: text, or a message the model can act on. */
async function callTool(params: Json, read: ReadFile): Promise<Json> {
  const tool = mcpTools.find(({ name }) => name === params['name']);
  if (!tool) throw new Refusal(200, code.params, 'Unknown tool');
  const input = params['arguments'] ?? {};
  if (!isObject(input)) throw new Refusal(200, code.params, 'arguments must be an object');
  const text = (value: string, isError = false): Json => ({
    content: [{ type: 'text', text: value }],
    isError,
  });

  let file: string;
  if (tool.name === 'get_resume') {
    const language = input['language'] ?? 'en';
    if (typeof language !== 'string' || !isLocale(language)) {
      return text(`language must be one of: ${locales.join(', ')}`, true);
    }
    file = resumeFile(language);
  } else {
    if (typeof input['path'] !== 'string') return text('path must be text', true);
    try {
      file = markdownFor(input['path'], siteOrigin);
    } catch {
      return text('Only pages of this site can be read, such as "/projects/"', true);
    }
  }
  const found = await read(file);
  if (!found.ok) return text('There is no such page. "/" links to every page.', true);
  return text(await found.text());
}

async function resultOf(
  method: string,
  params: Json,
  isStateless: boolean,
  read: ReadFile,
): Promise<Json> {
  const capabilities = { tools: {} };
  const complete = isStateless ? { resultType: 'complete' } : {};
  /** The content changes only with a deploy, so clients may keep it for an hour. */
  const cacheable = isStateless ? { ttlMs: 3_600_000, cacheScope: 'public' } : {};
  if (method === 'tools/list') return { ...complete, tools: [...mcpTools], ...cacheable };
  if (method === 'tools/call') return { ...complete, ...(await callTool(params, read)) };
  if (method === 'server/discover' && isStateless) {
    return {
      ...complete,
      supportedVersions: [...supported],
      capabilities,
      instructions,
      _meta: { 'io.modelcontextprotocol/serverInfo': serverInfo },
      ...cacheable,
    };
  }
  if (method === 'initialize' && !isStateless) {
    const wanted = params['protocolVersion'];
    const protocolVersion = legacy.find((version) => version === wanted) ?? legacy[0];
    return { protocolVersion, capabilities, serverInfo, instructions };
  }
  if (method === 'ping' && !isStateless) return {};
  throw new Refusal(isStateless ? 404 : 200, code.method, 'Method not found');
}

export async function handleMcp(request: Request, read: ReadFile): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (origin !== null && !isWebOrigin(origin)) {
    return failure(403, null, { code: code.request, message: 'Origin not allowed' });
  }
  if (request.method === 'OPTIONS') return answer(204);
  if (request.method !== 'POST') {
    const error = { code: code.request, message: 'Send JSON-RPC messages with POST' };
    return failure(405, null, error, { Allow: 'POST, OPTIONS' });
  }

  let id: Id | null = null;
  try {
    const type = request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
    if (type !== 'application/json') {
      throw new Refusal(415, code.request, 'The body must be application/json');
    }
    const body = await readBody(request);
    let message: unknown;
    try {
      message = JSON.parse(body);
    } catch {
      throw new Refusal(400, code.parse, 'The body is not JSON');
    }
    if (!isObject(message) || message['jsonrpc'] !== '2.0') {
      throw new Refusal(400, code.request, 'The body must be one JSON-RPC 2.0 message');
    }
    if (typeof message['id'] === 'string' || typeof message['id'] === 'number') id = message['id'];
    const method = message['method'];
    if (typeof method !== 'string' || (message['id'] !== undefined && id === null)) {
      throw new Refusal(400, code.request, 'The message must be a request or a notification');
    }
    // Notifications need no answer, and none of them changes anything here.
    if (id === null) return answer(202);
    const params = message['params'] ?? {};
    if (!isObject(params)) throw new Refusal(400, code.params, 'params must be an object');
    const isStateless = isModern(request, method, params);
    const result = await resultOf(method, params, isStateless, read);
    return answer(200, { jsonrpc: '2.0', id, result });
  } catch (error) {
    if (error instanceof Refusal) {
      const { status, message, data } = error;
      return failure(status, id, { code: error.code, message, ...(data && { data }) });
    }
    // Whatever went wrong stays in the log; the client learns only that it did.
    console.error(error);
    return failure(500, id, { code: code.internal, message: 'Internal error' });
  }
}
