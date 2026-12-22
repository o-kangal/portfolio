import type { APIRoute } from 'astro';

import { apiCatalog } from '../../agent/discovery';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(apiCatalog(new URL(import.meta.env.SITE)), null, 2), {
    headers: { 'Content-Type': 'application/linkset+json' },
  });
