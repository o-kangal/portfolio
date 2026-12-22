# AGENTS.md - Engineering Constraints & Agent Context

<!-- Created from dev-kit 0.5.0. Agents may not edit this file (.claude/settings.json); change it yourself. -->

## System & Architecture Overview

- **Product:** okangal.com — Onur Kangal's bilingual (EN/TR) personal site: a hub for projects, work and articles, built for people and AI agents alike.
- **Stack:** Astro 7 (static output) with strict TypeScript (6.0.x until typescript-eslint supports 7), MDX for articles, Vitest, ESLint and Prettier with their Astro plugins, pnpm, Node 26 in CI. Effects are hand-written Canvas/WebGL in Astro islands, without animation libraries. Hosting: Cloudflare Pages (project `okangal`), deployed by GitHub Actions with wrangler; Pages Functions in `functions/` for markdown negotiation and the MCP endpoint. Exact versions live in `package.json`.
- **Primary Language Invariant:** All source code, interfaces, comments, commit messages and error messages are written in **English (en-US)**.

---

## Directory Layout & Domain Boundaries

```
.
├── src/
│   ├── content/      # The only source of content: profile, experience, projects, articles (EN + TR). No code.
│   ├── i18n/         # UI strings per locale and route helpers (counterpart URLs). No content.
│   ├── pages/        # Routes: English at the root, Turkish under tr/. Thin: they compose components.
│   ├── components/   # Astro components. They receive content as props and never hold content text.
│   ├── effects/      # Canvas/WebGL islands. Progressive enhancement only; they hold no content.
│   ├── agent/        # Builders for markdown versions, catalogs, JSON and WebMCP tools, all from src/content.
│   └── styles/       # Design tokens and global styles.
├── public/           # Copied to dist/ as is: _headers, fonts, icons.
├── functions/        # Cloudflare Pages Functions: markdown negotiation, read-only MCP. Nothing that writes.
├── scripts/          # Build and deploy helpers (check-live.mjs comes from dev-kit).
├── tests/            # Vitest suites; tests/fixtures/ holds test inputs only.
└── docs/             # Deploy notes, GitHub settings, recipes. docs/private/ is git-ignored and never linked.
```

---

## Deterministic CLI Commands

Always run these commands from the repository root:

- **Install Dependencies:** `pnpm install --frozen-lockfile`
- **Development:** `pnpm dev`
- **Type Check:** `pnpm run typecheck`
- **Linter:** `pnpm run lint` (also `prettier --check .`; format with `pnpm run format`)
- **Tests:** `pnpm run test`
- **Production Build:** `pnpm run build`

---

## Architectural Invariants & Data Rules

1. **One content source.** Pages, markdown versions, MCP answers, catalogs and the CV PDF read from `src/content/`; components, effects and functions contain no content text. UI strings live in `src/i18n/`.
2. **Locale parity.** Every route under `/` has its counterpart under `/tr/` and the other way round; every UI string key and every content entry exists in both locales. Tests loop over the exported route and locale lists.
3. **HTML first.** All content is present in the built HTML; JavaScript only enhances. Tests check the built pages for their content.
4. **Phone stays off the site.** No file in `dist/` other than the CV PDFs, and no Function response, contains a phone number; a test scans the build output.
5. **Motion is opt-out and pausable.** Effects honour `prefers-reduced-motion`, stop when off screen or hidden, expose a pause control, and fall back to a static image without WebGL.
6. **Readable over effects.** Text sits on opaque surfaces with WCAG 2.2 AA contrast in every effect state.
7. **Strict CSP.** No inline scripts or `'unsafe-inline'` for scripts; the only third-party origin is Cloudflare Web Analytics.
8. **Functions are read-only and fenced.** They have no side effects, need no secrets, and `_routes.json`, built from the content (`src/pages/[file].json.ts`), limits them to their paths, so static files never invoke a Function.
9. **Agent surfaces are generated and tested.** Markdown versions, `/.well-known/` files, the sitemap and the MCP Server Card are built from content and checked by tests for shape and content type.

---

## Hard Guardrails (Agent Prohibitions)

- **DO NOT** use TypeScript `any`. Use precise types, or `unknown` with type guards.
- **DO NOT** install dependencies with `pnpm add` (denied in `.claude/settings.json`). Write them into `package.json` by hand at an exact version published at least a day ago (`npm view <pkg> time`; CI rejects newer ones), then run `pnpm install`.
- **DO NOT** pin a GitHub Action by tag. Pin it to a full commit SHA with the tag in a comment; Dependabot keeps the pins current.
- **DO NOT** add a third-party GitHub Action without telling the owner. GitHub blocks it until the owner lists it under `project.actions` in `.dev-kit.json` and applies `docs/github-settings.md`.
- **DO NOT** commit secrets, tokens or `.env` files. gitleaks runs on every push.
- **DO NOT** load the whole `.env` in tests, fixtures or migrations. Read only the variable that piece needs, so real keys never reach the test process. CI has no `.env`, so such a leak passes there and only shows on machines that hold keys.
- **DO NOT** commit or link to `docs/private/`. It holds personal notes and stays git-ignored.
- **DO NOT** invent facts in content, docs or metadata (names, dates, numbers, links). Ask instead.
- **DO NOT** weaken a check to make it pass (skipped tests, `eslint-disable`, lowered CI thresholds) without saying so in the report.
- **DO NOT** write content text (bios, project descriptions, dates, numbers) in components, effects or functions. Add it to `src/content/` in both languages.
- **DO NOT** put the phone number anywhere but the CV PDF source.
- **DO NOT** redirect by language. Offer the counterpart page with a link.
- **DO NOT** add a client-side runtime dependency (animation, UI or analytics library) without the owner's approval; the effects are hand-written.
- **DO NOT** enable or rely on a Cloudflare feature that rewrites pages (email obfuscation, Rocket Loader, automatic analytics injection) or one that costs money. `scripts/check-live.mjs` fails on rewritten pages.
- **DO NOT** give a Pages Function write access, secrets or a catch-all route.

---

## Testing Conventions

- Test inputs that are files of the project's own languages (some invalid on purpose) live in `tests/fixtures/`. Linters and type checkers skip that folder; tests read the files as data.
- A test that covers every member of a shared list (formats, locales, roles) loops over the exported constant, not a hand-written copy, so a new member is tested automatically.
- An expected value changed on purpose (a count, a snapshot) is named in the task report with its reason.

---

## Known Pitfalls

<!-- Things that cost time once, so they don't cost it again. The next-task skill reads this list
     before every task. Add an entry whenever a task hits a non-obvious problem. -->

- **Astro builds `src/pages/tr/404.astro` as `tr/404/index.html` by default**, which Cloudflare Pages never serves as a 404 page (it looks for `404.html` in the requested folder, then upwards). `build.format: 'preserve'` in `astro.config.mjs` keeps file names, so a page that needs a clean URL is written as `<name>/index.astro`.
- **CI also runs `pnpm audit`**, which the commands above do not list: run it before pushing. An advisory in a transitive dependency whose parent has no fixed release yet is fixed with an entry under `overrides` in `pnpm-workspace.yaml` (with its reason and when to remove it), after checking that the patched version works with that parent; never by ignoring the advisory.
- **Astro inlines small scripts and stylesheets**, which the Content Security Policy blocks. `astro.config.mjs` keeps them as files (`build.inlineStylesheets: "never"`, `vite.build.assetsInlineLimit: 0`), and `tests/pages.test.ts` fails on any inline script or style.
- **Astro drops whitespace between elements on separate lines**, so links or words written on their own lines can end up glued. Put inline pieces in one expression or in list items; `tests/pages.test.ts` checks for glued links and a missing space after a colon.
- **YAML flow lists split at every comma**, also inside parentheses: `[Linux (RHEL, CentOS)]` is two items. Write such items as a block list; `tests/content.test.ts` checks that parentheses stay balanced.
- **The tests build the site once**, in `tests/support/global-setup.ts`, into `node_modules/.cache/`: Astro moves files into its output by renaming, which fails across file systems such as `/tmp`, and parallel builds share `.astro/`. Test files read it with `builtSite()`.
- **Shiki, the default code highlighter, writes an inline style on every token**, which the Content Security Policy blocks. `astro.config.mjs` uses Prism (`markdown.syntaxHighlight: "prism"`), whose token classes `src/styles/global.css` colours.
- **Astro writes an animated GIF out under a `.webp` name with the GIF bytes inside.** Serve animations as they are from `public/` with an `<img>` that has a width and a height.
- **Files published from `docs/private/` carry metadata** (one certificate held an e-mail address in Open Badges data, a PDF its author name). Publish images re-encoded with `magick <in> -strip <out>`, rather than the original file or a PDF, and check them with `magick identify -verbose`.

---

## Agent Task Execution Protocol

Tasks come from `TASKS.md`, one at a time (the `next-task` skill runs this loop):

1. **Context Discovery:** Read the task's Read-Only Context Files and the SPEC.md sections it points to.
2. **Plan & Boundary Check:** List the files you'll touch; stay inside the task's Target Files; check the invariants above.
3. **Implementation:** Clean, minimal code. No dead code, no premature abstractions. Tests for the rules the task names.
4. **Verification:** Run the task's Verification commands, then the repo-wide checks above. Zero errors, zero new warnings.
5. **Report & Commit:** Mark the task completed in TASKS.md, report, propose a conventional commit message and wait for approval before committing. The task's branch then goes to `main` through a pull request that the owner squash-merges once CI passes.
