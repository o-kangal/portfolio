// Which version of a page a request asks for (SPEC §4.9). Runs in a Pages Function.
import { markdownPath } from './paths';

/** The weight an Accept header gives a type by name; wildcards don't count as asking for it. */
function weight(accept: string, type: string): number {
  for (const part of accept.toLowerCase().split(',')) {
    const [name, ...parameters] = part.split(';').map((piece) => piece.trim());
    if (name !== type) continue;
    const q = parameters.find((parameter) => parameter.startsWith('q='));
    const value = q === undefined ? 1 : Number(q.slice(2));
    return Number.isFinite(value) ? value : 0;
  }
  return 0;
}

/** Browsers never name markdown, so they always get the page. */
export function wantsMarkdown(accept: string | null): boolean {
  if (accept === null) return false;
  const markdown = weight(accept, 'text/markdown');
  return markdown > 0 && markdown >= weight(accept, 'text/html');
}

/** The same response, with a note for caches that it depends on the Accept header. */
function varyByAccept(response: Response): Response {
  const varied = new Response(response.body, response);
  varied.headers.append('Vary', 'Accept');
  return varied;
}

/** Where the two versions of a page come from: a published file, and the page itself. */
export interface PageSource {
  file: (path: string, method: string) => Promise<Response>;
  page: () => Promise<Response>;
}

export async function servePage(request: Request, { file, page }: PageSource): Promise<Response> {
  const { pathname } = new URL(request.url);
  const reads = request.method === 'GET' || request.method === 'HEAD';
  if (!reads || !pathname.endsWith('/')) return page();
  if (wantsMarkdown(request.headers.get('Accept'))) {
    const markdown = await file(markdownPath(pathname), request.method);
    if (markdown.ok) return varyByAccept(markdown);
  }
  return varyByAccept(await page());
}
