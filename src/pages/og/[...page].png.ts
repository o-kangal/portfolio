// The share image of every page, at its path: "/tr/projects/x/" has "/og/tr/projects/x.png".
import type { APIRoute, GetStaticPaths } from 'astro';

import { drawCard, type Card } from '../../og/card';
import { cards } from '../../og/cards';

export const getStaticPaths: GetStaticPaths = async () =>
  (await cards()).map(({ page, card }) => ({ params: { page }, props: { card } }));

export const GET: APIRoute<{ card: Card }> = async ({ props }) =>
  new Response(new Uint8Array(await drawCard(props.card)), {
    headers: { 'Content-Type': 'image/png' },
  });
