// `_routes.json`: the only addresses that run a Pages Function (AGENTS.md invariant 8), listed one
// by one from the content, so no file ever does. Astro skips files named with a leading "_", which
// is why the name is a parameter.
import type { APIRoute, GetStaticPaths } from 'astro';

import { markdownPages } from '../agent/markdown';
import { mcpPath } from '../agent/paths';

/** Cloudflare's limit on include and exclude rules together. */
const maxRules = 100;

export const getStaticPaths: GetStaticPaths = () => [{ params: { file: '_routes' } }];

export const GET: APIRoute = async () => {
  const pages = await markdownPages(new URL(import.meta.env.SITE));
  const include = [mcpPath, ...pages.map(({ path }) => path)];
  if (include.length > maxRules) throw new Error('Too many routes: group them with wildcards');
  return new Response(JSON.stringify({ version: 1, include, exclude: [] }, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
};
