// The MCP endpoint, https://okangal.com/mcp: read-only, over the files of the site (SPEC §4.10).
import { handleMcp } from '../src/agent/mcp';

interface Env {
  ASSETS: Fetcher;
}

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  handleMcp(request, (path) => env.ASSETS.fetch(new URL(path, request.url)));
