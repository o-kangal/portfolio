// The markdown version of every page, beside its HTML: "/projects/index.md".
import type { APIRoute, GetStaticPaths } from 'astro';

import { markdownPages } from '../agent/markdown';
import { markdownPath } from '../agent/paths';

export const getStaticPaths: GetStaticPaths = async () =>
  (await markdownPages(new URL(import.meta.env.SITE))).map(({ path, text }) => ({
    params: { page: markdownPath(path).slice(1, -'.md'.length) },
    props: { text },
  }));

export const GET: APIRoute<{ text: string }> = ({ props }) =>
  new Response(props.text, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
