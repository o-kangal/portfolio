/// <reference types="node" />
// What runs in the Pages Functions (TASKS.md Task 13): the choice between a page and its markdown,
// the MCP server, and the routes that fence them. The files they read are the built ones.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { dataOf, filesOf, looksLikePhone } from './support/content-files';
import { builtSite, htmlFiles, readBuilt, urlPathOf } from './support/site';
import { handleMcp, maxBody, mcpTools, serverInfo } from '../src/agent/mcp';
import { servePage, wantsMarkdown } from '../src/agent/negotiate';
import { aiCatalogPath, markdownPath, mcpPath, serverCardPath } from '../src/agent/paths';
import { locales } from '../src/i18n/locales';
import { localizePath } from '../src/i18n/routes';

const outDir = builtSite();
const pages = htmlFiles(outDir)
  .filter((file) => !file.endsWith('404.html'))
  .map(urlPathOf);

/** The published files as the asset server gives them. */
const asked: string[] = [];
const file = (path: string): Promise<Response> => {
  asked.push(path);
  const found = !path.endsWith('/') && existsSync(join(outDir, path));
  return Promise.resolve(
    found ? new Response(readFileSync(join(outDir, path))) : new Response('404', { status: 404 }),
  );
};

describe('the choice between HTML and markdown', () => {
  it('gives markdown only to a request that names it, and prefers it', () => {
    const agents = [
      'text/markdown',
      'Text/Markdown; charset=utf-8',
      'text/markdown, text/html;q=0.9, */*;q=0.1',
      'text/html, text/markdown',
    ];
    const browsers = [
      null,
      '',
      '*/*',
      'text/*',
      'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'text/markdown;q=0',
      'text/markdown;q=abc',
      'text/html, text/markdown;q=0.5',
      'text/markdownish',
    ];
    for (const accept of agents) expect(wantsMarkdown(accept), accept).toBe(true);
    for (const accept of browsers) expect(wantsMarkdown(accept), String(accept)).toBe(false);
  });

  const page = () =>
    Promise.resolve(new Response('<html>', { headers: { 'Content-Security-Policy': 'x' } }));
  const ask = (path: string, accept: string, method = 'GET') =>
    servePage(new Request(`https://okangal.com${path}`, { method, headers: { Accept: accept } }), {
      file,
      page,
    });

  it('serves the markdown of every page, and tells caches about the choice both times', async () => {
    for (const path of pages) {
      const markdown = await ask(path, 'text/markdown');
      expect(await markdown.text()).toBe(readBuilt(outDir, markdownPath(path)));
      expect(markdown.headers.get('Vary')).toBe('Accept');
    }
    const html = await ask('/', 'text/html');
    expect(await html.text()).toBe('<html>');
    expect(html.headers.get('Vary')).toBe('Accept');
    expect(html.headers.get('Content-Security-Policy')).toBe('x');
  });

  it('falls back to the page without a markdown version, and leaves other requests alone', async () => {
    expect(await (await ask('/nope/', 'text/markdown')).text()).toBe('<html>');
    for (const [path, method] of [
      ['/', 'POST'],
      [mcpPath, 'GET'],
    ] as const) {
      const response = await ask(path, 'text/markdown', method);
      expect(await response.text()).toBe('<html>');
      expect(response.headers.has('Vary')).toBe(false);
    }
  });
});

describe('the routes', () => {
  const routes = JSON.parse(readBuilt(outDir, '_routes.json')) as Record<string, unknown>;

  it('run a Function for the pages and the MCP endpoint, and for nothing else', () => {
    expect(routes['version']).toBe(1);
    expect(routes['exclude']).toEqual([]);
    expect([...(routes['include'] as string[])].sort()).toEqual([mcpPath, ...pages].sort());
  });

  it('match the Functions there are', () => {
    const functions = readdirSync('functions').filter((name) => name.endsWith('.ts'));
    expect(functions.sort()).toEqual(['_middleware.ts', `${mcpPath.slice(1)}.ts`]);
  });
});

type Json = Record<string, unknown>;
const now = '2026-07-28';
const meta = {
  'io.modelcontextprotocol/protocolVersion': now,
  'io.modelcontextprotocol/clientCapabilities': {},
};

async function send(
  body: unknown,
  headers: Record<string, string> = {},
  method = 'POST',
): Promise<{ status: number; headers: Headers; body: Json; text: string }> {
  const request = new Request(`https://preview.example${mcpPath}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
  const response = await handleMcp(request, file);
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: text === '' ? {} : (JSON.parse(text) as Json),
    text,
  };
}
const legacy = (method: string, params?: Json) => send({ jsonrpc: '2.0', id: 1, method, params });
const stateless = (method: string, params: Json = {}, headers: Record<string, string> = {}) =>
  send(
    { jsonrpc: '2.0', id: 'a', method, params: { ...params, _meta: meta } },
    {
      'MCP-Protocol-Version': now,
      'Mcp-Method': method,
      ...(typeof params['name'] === 'string' && { 'Mcp-Name': params['name'] }),
      ...headers,
    },
  );
const call = (name: string, input: Json = {}) => legacy('tools/call', { name, arguments: input });
/** The text a tool answered, and whether it was a complaint. */
const said = (body: Json): { text: string; isError: boolean } => {
  const result = body['result'] as { content: { text: string }[]; isError: boolean };
  return { text: result.content[0]?.text ?? '', isError: result.isError };
};

describe('the MCP server', () => {
  it('opens with the handshake of the earlier versions', async () => {
    for (const version of ['2025-11-25', '2025-06-18', '2025-03-26']) {
      const { body } = await legacy('initialize', { protocolVersion: version });
      expect(body['result']).toMatchObject({ protocolVersion: version, serverInfo });
    }
    const { body } = await legacy('initialize', { protocolVersion: '2024-11-05' });
    expect(body['result']).toMatchObject({ protocolVersion: '2025-11-25' });
    const ready = await send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    expect([ready.status, ready.text]).toEqual([202, '']);
    expect((await legacy('ping')).body['result']).toEqual({});
  });

  it('answers the stateless version without one', async () => {
    const { body } = await stateless('server/discover');
    expect(body['result']).toMatchObject({ resultType: 'complete', capabilities: { tools: {} } });
    expect(body['result']).toHaveProperty('supportedVersions.0', now);
    const list = await stateless('tools/list');
    expect(list.body['result']).toMatchObject({ cacheScope: 'public', tools: mcpTools });
    const name = `=?base64?${btoa('get_resume')}?=`;
    const encoded = await stateless('tools/call', { name: 'get_resume' }, { 'Mcp-Name': name });
    expect(said(encoded.body).isError).toBe(false);
  });

  it('refuses headers that contradict the body, and versions it does not speak', async () => {
    const wrong = await stateless(
      'tools/call',
      { name: 'get_resume' },
      { 'Mcp-Name': 'read_page' },
    );
    expect([wrong.status, wrong.body['error']]).toMatchObject([400, { code: -32020 }]);
    const missing = await send({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
      params: { _meta: meta },
    });
    expect([missing.status, missing.body['error']]).toMatchObject([400, { code: -32020 }]);
    const old = await send(
      { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      { 'MCP-Protocol-Version': '1900-01-01' },
    );
    expect([old.status, old.body['error']]).toMatchObject([
      400,
      { code: -32022, data: { requested: '1900-01-01' } },
    ]);
    const unknown = await stateless('resources/list');
    expect([unknown.status, unknown.body['error']]).toMatchObject([404, { code: -32601 }]);
  });

  it('gives the CV in both languages and every page, without a phone number', async () => {
    for (const locale of locales) {
      const { text } = said((await call('get_resume', { language: locale })).body);
      expect(text).toBe(readBuilt(outDir, localizePath('/resume.json', locale)));
      expect(looksLikePhone(text)).toBe(false);
    }
    for (const path of pages) {
      for (const address of [path, `https://okangal.com${path}`]) {
        const { text } = said((await call('read_page', { path: address })).body);
        expect(text).toBe(readBuilt(outDir, markdownPath(path)));
      }
      expect(
        looksLikePhone(readBuilt(outDir, markdownPath(path)).replace(/\S+:\/\/\S+/g, '')),
      ).toBe(false);
    }
  });

  it('reads nothing but markdown of this site', async () => {
    const attempts = [
      'http://169.254.169.254/latest/',
      '//evil.example/',
      'file:///etc/passwd',
      '/../../functions/mcp.ts',
      '/%2e%2e/%2e%2e/package.json',
      '/_headers',
      '/Onur_Kangal_CV.pdf',
      '/nope/',
      '',
    ];
    asked.length = 0;
    for (const path of attempts.filter((attempt) => attempt !== '')) {
      expect(said((await call('read_page', { path })).body).isError, path).toBe(true);
    }
    for (const path of asked) expect(path).toMatch(/^\/.*\/index\.md$/);
    for (const input of [{}, { path: 1 }, { path: null }]) {
      expect(said((await call('read_page', input)).body).isError).toBe(true);
    }
    expect(said((await call('get_resume', { language: '../x' })).body).isError).toBe(true);
    for (const name of ['__proto__', 'constructor', 'write_page']) {
      expect((await call(name)).body['error']).toMatchObject({ code: -32602 });
    }
  });

  it('turns away what is not a JSON-RPC message from a web page or a client', async () => {
    const request = { jsonrpc: '2.0', id: 1, method: 'ping' };
    const refused: [number, ReturnType<typeof send>][] = [
      [403, send(request, { Origin: 'null' })],
      [403, send(request, { Origin: 'https://example.com/path' })],
      [405, send('', {}, 'GET')],
      [405, send('', {}, 'DELETE')],
      [415, send(request, { 'Content-Type': 'text/plain' })],
      [400, send('{')],
      [400, send([request])],
      [400, send({ ...request, id: null })],
      [400, send({ jsonrpc: '2.0', id: 1, result: {} })],
      [413, send(' '.repeat(maxBody + 1))],
    ];
    for (const [status, answer] of refused) {
      const { status: got, body } = await answer;
      expect(got).toBe(status);
      expect(body).toHaveProperty('error.message');
    }
    const web = await send(request, { Origin: 'https://example.com' });
    expect(web.status).toBe(200);
    expect(web.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(web.headers.has('Access-Control-Allow-Credentials')).toBe(false);
    expect(web.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect((await send('', { Origin: 'https://example.com' }, 'OPTIONS')).status).toBe(204);
  });

  it('keeps the cause of a failure to itself', async () => {
    const log = console.error;
    const logged: unknown[] = [];
    console.error = (...values: unknown[]) => logged.push(...values);
    const request = new Request(`https://okangal.com${mcpPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'get_resume' },
      }),
    });
    const response = await handleMcp(request, () => Promise.reject(new Error('inner detail')));
    console.error = log;
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('inner detail');
    expect(logged).toHaveLength(1);
  });

  it('only offers to read, and names the person the content names', () => {
    for (const tool of mcpTools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
      expect(tool.inputSchema.additionalProperties).toBe(false);
    }
    for (const file of filesOf('profile'))
      expect(dataOf(file)).toHaveProperty('name', serverInfo.title);
  });
});

describe('the Server Card', () => {
  const card = JSON.parse(readBuilt(outDir, serverCardPath)) as Json;

  it('points at the endpoint, and the catalog points at the card', () => {
    expect(card['$schema']).toMatch(/^https:\/\/static\.modelcontextprotocol\.io\/schemas\/v1\//);
    expect(card['name']).toMatch(/^[a-z0-9.-]+\/[a-z0-9.-]+$/);
    expect(card['version']).toBe(serverInfo.version);
    expect((card['description'] as string).length).toBeLessThanOrEqual(100);
    expect(card['remotes']).toEqual([
      { type: 'streamable-http', url: `https://okangal.com${mcpPath}` },
    ]);
    const { entries } = JSON.parse(readBuilt(outDir, aiCatalogPath)) as { entries: Json[] };
    expect(entries).toContainEqual(
      expect.objectContaining({
        type: 'application/mcp-server-card+json',
        url: `https://okangal.com${serverCardPath}`,
      }),
    );
    expect(readBuilt(outDir, '_headers')).toContain(
      `${serverCardPath}\n  Content-Type: application/mcp-server-card+json\n`,
    );
  });
});
