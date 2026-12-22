import type { APIRoute } from 'astro';

import { skillIndex } from '../../../agent/discovery';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await skillIndex(new URL(import.meta.env.SITE)), null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
