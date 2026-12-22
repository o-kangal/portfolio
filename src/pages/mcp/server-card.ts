import type { APIRoute } from 'astro';

import { serverCard } from '../../agent/discovery';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(serverCard(new URL(import.meta.env.SITE)), null, 2), {
    headers: { 'Content-Type': 'application/mcp-server-card+json' },
  });
