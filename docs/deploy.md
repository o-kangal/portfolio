# Deploying okangal.com

wrangler runs through `npx` at the version pinned in `.github/workflows/deploy.yml`, so the deploy works the same whether or not the project has a `package.json`.

CI builds the site with `pnpm run build` and deploys `dist/` to the Cloudflare Pages project `okangal` (https://okangal.com) once every check has passed on `main` (`.github/workflows/deploy.yml`, called from `ci.yml`). Only `main`'s newest commit is deployed, so an older run cannot roll the site back. A deploy can also be started by hand from the Actions tab ("Deploy", _Run workflow_); it refuses a commit whose CI has not passed.

After uploading, `scripts/check-live.mjs` fetches the live page and fails unless it is byte-for-byte the built one: Cloudflare features such as email obfuscation, Rocket Loader or Web Analytics rewrite pages and inject scripts. Turn those off for the zone (or add the page they break to the check's list after review).

## One-time setup

1. `dist/` holds only what is published, with `index.html` at its top. The deploy refuses dotfiles, source maps and `node_modules` in it. Add every page the site has to `PAGES` in `scripts/check-live.mjs`.
2. Create a Cloudflare API token with only **Cloudflare Pages: Edit** on this one account. In the token form: _Start from scratch_, then _Start with an Account policy_, pick this account rather than "All accounts", search "Pages" and choose **Cloudflare Pages: Edit** (read access comes with it; _Account Custom Pages_ and _Access: Custom Pages_ are something else). Give it an expiry of about a year and record the date under "Applied" in `docs/github-settings.md`, so the deploy doesn't fail by surprise. An _Account API token_, owned by the account rather than your user, is the alternative when others run the account too.
3. Add the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`: `gh secret set CLOUDFLARE_API_TOKEN` (it prompts, so the value stays out of the shell history).
4. The first deploy creates the Direct Upload project `okangal`. Attach the custom domain in the Cloudflare dashboard (Pages → `okangal` → Custom domains).
5. If the site was deployed by Cloudflare's Git integration before, move the custom domain over and turn off that project's automatic deployments, so only CI deploys.

## Headers

Security and cache headers live in a `_headers` file at the top of `dist/` (with Vite, put it in `public/` so the build copies it). A strict starting point:

```
/*
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

This site's own policy (`public/_headers`) is stricter: `default-src 'none'` with one `'self'` per kind of file, and Trusted Types, so a script can't turn text into HTML. A new kind of file, or a third-party origin, needs its directive there; try it in a browser under the built headers, since the dev server doesn't send them.

`preload` lets anyone submit the domain to the browsers' HTTPS-only list, which is slow to undo: every subdomain of okangal.com has to speak HTTPS from then on.

Pages' `_redirects` can't redirect one host to another. `www` goes to the apex with a Redirect Rule in the dashboard (see "Cloudflare settings of the zone").

After every deploy, `scripts/check-live.mjs` checks that each page carries the headers the `/*` rule sets, so a `_headers` file that drops out of the build fails the deploy. By hand: `curl -sI https://okangal.com/`.

## Trying a design on test.okangal.com

Big design ideas are tried on the `design` branch: every push to it publishes the branch to https://test.okangal.com (`.github/workflows/preview.yml`) and leaves the live site alone. The address is public but kept out of search engines (`X-Robots-Tag: noindex`), and its visits aren't counted. Its front pages, `/` and `/tr/`, lead to the design at `/lab/house/`; the other pages are those of the site. The checks of CI don't run there; they run on the pull request that brings a design to `main`.

One-time setup, after the first push to `design` has been published:

1. Pages → `okangal` → Custom domains: add `test.okangal.com`.
2. DNS → Records: change the target of the `test` record from `okangal.pages.dev` to `design.okangal.pages.dev`. It has to stay proxied: otherwise it shows the live site ([Cloudflare's guide](https://developers.cloudflare.com/pages/how-to/custom-branch-aliases/)).

To start the next idea from the live site, merge `main` into `design` and put back what the last idea changed; never force-push.

## Cloudflare settings of the zone

Set by hand in the dashboard for okangal.com:

- **Email Address Obfuscation: off** (Security → Settings). It replaces the e-mail address with a script, so visitors without JavaScript and agents can't read it, and the live check fails.
- **Bot fight mode: off** (Security → Settings). It answers requests from data centres with a 403: the live check in CI, and possibly the agents this site is made for. The Free plan can't exempt anyone from it. Cloudflare's managed rules stay on.
- **Redirect Rule `www to apex`:** `http*://www.okangal.com/*` to `https://okangal.com/${2}`, 301, query string kept. It needs the proxied `www` record (CNAME to `okangal.com`).
- **DNS records that look unused but aren't:** the SVCB record `_index._agents` (`1 okangal.com. alpn="h2,h3"`) tells agents where the catalog is (DNS-AID), and the TXT record `google-site-verification` keeps Google Search Console verified.

## Pitfalls

- **Unknown paths return the home page.** Without a `404.html` at the top of `dist/`, Pages treats the site as a single-page app and answers every unknown path, typos in API paths included, with `index.html` and status 200. Ship a `404.html`. With Vite it is a second entry, `build.rolldownOptions.input` in Vite 8 (`rollupOptions` is deprecated, and typescript-eslint's `no-deprecated` fails on it). Inline `<style>` breaks a CSP with `default-src 'self'`, so the 404 page uses the site's stylesheet.
- **`*.pages.dev` may be unreachable from your machine.** Some networks reset the TLS handshake for `*.pages.dev` hosts while a browser (with encrypted DNS) still opens them. When `curl` fails that way, the deploy's `check-live.mjs` in CI is the proof; check the site in a browser, and once on mobile data.
- **`wrangler pages dev` keeps its cache.** Responses stored with the Cache API (`caches.default`) stay in `.wrangler/state` across restarts, so after changing headers the first requests can show the old response. Test such changes with a request that wasn't cached (another query), or start from a fresh `.wrangler/`.

## Pages Functions

Functions live in `functions/` at the repository root: `wrangler pages deploy` bundles them from the directory it runs in, together with `dist/`.

- This site has two: `functions/_middleware.ts` answers a page request with markdown when its `Accept` header asks for it, and `functions/mcp.ts` is the read-only MCP server. Their logic is in `src/agent/`, where the tests run it without Cloudflare.
- `_routes.json` lists the addresses that run a Function, one by one. The build writes it from the content (`src/pages/[file].json.ts`), so a new page needs no change. Cloudflare allows 100 rules; the build fails above that.
- On the free plan, Functions share 100,000 requests a day. With **Settings → Runtime → Fail open** (the project in the dashboard), pages are still served as HTML once they are used up; "Fail closed" would show an error page instead.
- `wrangler pages dev dist`, at the version in `deploy.yml`, runs them locally after a build, with `_headers` and `_routes.json` applied. Files served through the middleware keep the headers of `_headers` (tried on 2026-12-22 with wrangler 4.170.0).
- `functions/tsconfig.json` types them against `@cloudflare/workers-types`. Add that package as a devDependency at a version at least a day old: it is released almost daily, and CI rejects versions younger than the release age. Add `tsc -p functions` to the `typecheck` script once the first function exists; on an empty folder it fails with "No inputs were found".
- `_headers` applies to static files only. A Function sets its own security headers (at least `X-Content-Type-Options: nosniff`, and a CSP if it returns HTML).
- A function with only `onRequestGet` lets `HEAD` and other methods fall through to the static site. Export `onRequest`, branch on `request.method`, and answer anything else with `405` and an `Allow` header.
- Give the API a catch-all, `functions/api/[[path]].ts`, that answers with a JSON `404`, so a mistyped API path doesn't return the home page.
