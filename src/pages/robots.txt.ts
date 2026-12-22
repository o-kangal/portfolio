import type { APIRoute } from 'astro';

import { robots } from '../agent/discovery';

export const GET: APIRoute = () =>
  new Response(robots(new URL(import.meta.env.SITE)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
