import type { APIRoute } from 'astro';

import { articleFeed } from '../lib/feed';

export const GET: APIRoute = ({ site }) =>
  articleFeed('en', site ?? new URL('https://okangal.com'));
