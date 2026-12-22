import type { APIRoute } from 'astro';

import { aiCatalog } from '../../agent/discovery';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await aiCatalog(new URL(import.meta.env.SITE)), null, 2), {
    headers: { 'Content-Type': 'application/ai-catalog+json' },
  });
