import type { APIRoute } from 'astro';

import { skill } from '../../../../agent/discovery';

export const GET: APIRoute = async () =>
  new Response(await skill(new URL(import.meta.env.SITE)), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
