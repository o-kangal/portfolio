import type { APIRoute } from 'astro';

import { resume } from '../../agent/resume';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await resume('tr', new URL(import.meta.env.SITE)), null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
