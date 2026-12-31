// The cursor over everything that can be pressed, drawn with the same pen as the rest.
import type { APIRoute, GetStaticPaths } from 'astro';
import { drawPointer } from '../../effects/machine/sign';
import { record } from '../../effects/machine/svg';

export const getStaticPaths = (() =>
  ['open', 'pressed'].map((state) => ({ params: { state } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const drawing = record((ctx) => {
    drawPointer(ctx, params['state'] === 'pressed');
  }, 3);
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="46" viewBox="0 0 40 46" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`,
    { headers: { 'Content-Type': 'image/svg+xml' } },
  );
};
