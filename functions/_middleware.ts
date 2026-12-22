// Pages answer in markdown when a request asks for it, and in HTML otherwise (SPEC §4.9). Only the
// addresses in _routes.json (src/pages/[file].json.ts) reach this; files are served without it.
import { servePage } from '../src/agent/negotiate';

interface Env {
  ASSETS: Fetcher;
}

export const onRequest: PagesFunction<Env> = ({ request, env, next }) =>
  servePage(request, {
    file: (path, method) => env.ASSETS.fetch(new URL(path, request.url), { method }),
    page: () => next(),
  });
