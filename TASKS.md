# TASKS.md - okangal.com Implementation Plan

<!-- Created from dev-kit 0.5.0. The `next-task` skill executes these tasks in order,
     one per run. Each task is sized to be done and verified in one sitting. Status lines are the
     only completion marker: `⏳ Pending` or `✅ Completed (YYYY-MM-DD)`. -->

## Plan Architecture & Prerequisites

- **Goal:** replace the previous single-page okangal.com with a bilingual (EN at `/`, TR at `/tr/`) Astro site that is a hub for projects, work and articles; makes every visitor feel it was built by a wizard (SPEC §1); is complete as static HTML; and passes every scored check of isitagentready.com.
- **Execution Strategy:** Tooling -> Content model -> Deploy preview -> Content -> Pages -> Articles -> Design system -> Effects -> Accessibility -> SEO -> Agent surfaces -> Headers & security review -> CV PDF -> Analytics -> Cutover & launch.
- **Prerequisites:**
  - The previous site stays live from the archived `o-kangal/portfolio-legacy` repository (Cloudflare Pages project `portfolio`, Git integration) until Task 17 moves `okangal.com` to the new project `okangal`.
  - Old site files and the first plan draft are kept for reference in `docs/private/legacy/` (git-ignored; holds personal data).
  - Design references: the three drafts in `docs/private/designs/` (git-ignored). Base: Claude's `onur-kangal-portfolio.html` (the page compiles from its own source as you scroll). From ChatGPT's `Onur-Portfolio.html`: calm editorial readability, a code ↔ image slider the visitor controls, real project visuals. From Gemini's draft: one or two playful touches at most.

---

## Open Decisions (resolve before the task named in each item)

1. **Deploy before cutover (before Task 3):** ✅ Resolved 2026-12-21: deploy from Task 3 on, and point the `PAGES` list of `scripts/check-live.mjs` at `https://okangal.pages.dev` until Task 17 switches it to `https://okangal.com`. `SITE_URL` in `.dev-kit.json` stays `https://okangal.com`, so canonical URLs never name the preview host. Why: the owner reviews the design and effect tasks on a real URL from a phone, while `okangal.com` keeps serving the previous site; changing one list twice is less churn than re-rendering kit files twice.
2. **Dark theme (before Task 7):** ✅ Resolved 2026-12-21: light "paper" theme only, in soft warm tones and never pure white, so long pages don't tire the eyes. Components use only the semantic colour tokens in `src/styles/tokens.css`, so a dark theme can be added later as one block that redefines them. Why: the identity is built on paper, and one theme keeps the effects (Task 8) and the contrast checks (AGENTS.md invariant 6) to one palette.
3. **AI training policy (Task 12):** ✅ Resolved 2026-12-22: search and AI-search crawlers are allowed, and the content may be used for training, too (`Content-Signal: search=yes, ai-input=yes, ai-train=yes`; training crawlers are allowed by name). Why: the owner wants models to know this site's work, and the signal is only a request that binds nobody.
4. **CV PDF (before Task 17):** ✅ Resolved 2026-12-25: hand-made; the generator was tried and dropped. Until the owner brings the updated English and the new Turkish PDF, both languages offer the current English `public/Onur_Kangal_CV.pdf`. Task 15 stays pending for those files, and Task 17 doesn't wait for it. Why: a CV should be more formal than the site's friendly voice, so sharing one text loses its point.
5. **Where the compile effect shows (Task 8):** ✅ Resolved 2026-12-21: behind the whole home page, while every section sits on an opaque paper card; the effect shows in the margins, between sections and around the introduction. Why: the draft's full-page effect made text hard to read at the pixel stage, and SPEC §4.8 (AGENTS.md invariant 6) keeps text on opaque surfaces. The owner may revisit it after seeing it live.
6. **A hub layout for the home page (Task 9c):** ✅ Resolved 2026-12-22: the owner proposed a more dynamic home page: the introduction as a central card, cards for each area branching from it, and a click opening an area as a full panel that compiles into view. Agreed direction (2026-12-21): progressive enhancement over today's linear page, which stays the HTML for no-JS, reduced motion and agents (AGENTS.md invariants 2, 3 and 5); on a desktop, a script turns it into the hub, each panel being the section itself, with its URL hash, the back button and Esc closing it; the background effect follows the opened panel instead of the scroll. Decided after trying a local prototype: phones, small windows and reduced motion keep the linear page; a link in the introduction switches to it on a desktop, and the choice is remembered; every section has its own card (eight), rather than merged ones.
7. **The interactive pieces (Task 9):** ✅ Resolved 2026-12-22: there is no slider: a project page's screenshot resolves in one sweep from left to right when it comes into view, and the featured project's card in the same sweep on its first hover or focus and then stays; the other cards resolve while they are hovered or focused, and all of them once in view where nothing can hover. The playful touch is a small code block whose values steer the background effect, in a panel that the effect's bar opens, so the introduction stays calm. Screenshots come from the projects' repositories (AnkyLock, Cheapest Hours) and their live sites (BombTogether, Tents & Trees); RepoLens and dev-kit keep their pixel mark until they have one. Why: the screenshots stay in the HTML and the scripts only cover them (AGENTS.md invariant 3). The owner chose the sweep and the panel after trying a slider and the block in the introduction, which felt crowded.
8. **Showing that the page compiles from its own code (Task 9b):** ✅ Resolved 2026-12-22: visitors can't tell that the code in the effects is the page's own HTML. Agreed direction (2026-12-22): the words a person can read stand out in the code that covers a section; after the opening, a small note above the effect's bar says so and offers to show it again, until the visitor closes it; showing it again turns the page back into its code and recompiles it, and stays available in the effect's settings. For technical visitors, a console message and an HTML comment. Without motion, neither the note nor the replay appears. On a small screen the note waits until the introduction is passed.

---

## Ordered Task Breakdown

### Task 1: Astro Project Setup & Tooling

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Setup
- **Human Step:** None
- **Entry Points:** None
- **Read-Only Context Files:** `AGENTS.md`, `SPEC.md` §2, `docs/recipes.md`
- **Target Files (Create/Modify):**
  - `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `astro.config.mjs`, `tsconfig.json`, `eslint.config.js`, `.prettierrc.json`, `vitest.config.ts`
  - `src/pages/index.astro`, `src/pages/tr/index.astro`, `src/pages/404.astro`, `src/pages/tr/404.astro`
  - `tests/build.test.ts`
- **Step-by-Step Instructions:**
  1. Write `package.json` by hand with exact versions published at least a day ago: `astro`, `@astrojs/check`, `@astrojs/mdx`, `typescript` (6.0.x, typescript-eslint's peer range), `vitest`, `eslint` with `typescript-eslint` and `eslint-plugin-astro`, `prettier` with `prettier-plugin-astro`. Set `packageManager`, `"license": "MIT"`, and the scripts AGENTS.md names (`dev`, `typecheck` = `astro check && tsc --noEmit`, `lint` = `eslint . && prettier --check .`, `format`, `test`, `build`).
  2. `astro.config.mjs`: `output: 'static'`, `site: 'https://okangal.com'`, i18n with `en` (default, no prefix) and `tr` under `/tr/`, no automatic redirect.
  3. Merge the kit's strict `tsconfig.json` with Astro's (`astro/tsconfigs/strictest` as base, the kit's flags kept). Add the Astro plugin to `eslint.config.js` and `prettier-plugin-astro` to `.prettierrc.json`. Add `allowBuilds` entries for packages with install scripts.
  4. Placeholder home and 404 pages for both locales (no content yet), so CI and the build run end to end.
  5. Run a plain `pnpm install` with the pinned pnpm and check that `pnpm-lock.yaml` has a `packageManagerDependencies` section.
- **Verification:**

```bash
pnpm install --frozen-lockfile && pnpm run typecheck && pnpm run lint && pnpm run test && pnpm run build
test -f dist/index.html && test -f dist/tr/index.html && test -f dist/404.html
```

---

### Task 2: Typed Bilingual Content Model & i18n

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Schema
- **Human Step:** None
- **Entry Points:** None (Task 5 renders it)
- **Read-Only Context Files:** `AGENTS.md`, `SPEC.md` §4.1, §4.3, §4.5, §4.13
- **Target Files (Create/Modify):**
  - `src/content.config.ts`, `src/content/` (folder structure and one clearly marked sample entry per collection, used only by tests)
  - `src/i18n/locales.ts`, `src/i18n/ui.ts`, `src/i18n/routes.ts`
  - `tests/content.test.ts`, `tests/i18n.test.ts`
- **Step-by-Step Instructions:**
  1. Collections with Zod schemas: `profile`, `experience`, `projects` (slug, featured, status, year, stack, links, image, order), `skills`, `education`, `articles` (slug, title, description, published, updated, tags, translation key). Each entry exists per locale.
  2. UI dictionaries for `en` and `tr` with identical keys; route helpers that return a page's counterpart in the other locale.
  3. Tests: every entry has its counterpart in the other locale; every UI key exists in both dictionaries; URLs are https; dates are valid; no phone number in any content field.
- **Verification:**

```bash
pnpm run typecheck && pnpm run test
```

---

### Task 3: Deploy Pipeline & Preview on okangal.pages.dev

- **Status:** ✅ Completed (2026-12-21)
- **Type:** CD
- **Human Step:** Create the Cloudflare API token and add the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets (`docs/deploy.md`, one-time setup steps 2–3).
- **Entry Points:** `https://okangal.pages.dev`
- **Read-Only Context Files:** `docs/deploy.md`, `.github/workflows/deploy.yml`
- **Target Files (Create/Modify):**
  - `public/_headers` (a first strict set), `scripts/check-live.mjs` (`PAGES` list)
- **Step-by-Step Instructions:**
  1. Point `PAGES` in `scripts/check-live.mjs` at both home pages on `okangal.pages.dev` (Open Decision 1). The live check expects status 200, so the 404 pages are checked by hand.
  2. The first deploy after merging creates the Direct Upload project `okangal`; `okangal.com` stays on the previous site.
- **Verification:**

```bash
gh run list --workflow=CI --branch main --limit 1
curl -sI https://okangal.pages.dev/ | head -20
curl -s -o /dev/null -w '%{http_code}\n' https://okangal.pages.dev/tr/missing-page
```

---

### Task 4: Content Intake from the CV

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Content
- **Human Step:** The owner sends the current CV and answers every gap and every question about claims; the owner approves the final English and Turkish texts.
- **Entry Points:** None (Task 5 renders it)
- **Read-Only Context Files:** `SPEC.md` §4.3–4.5, `src/content.config.ts`, `docs/private/legacy/cv.json` (old data, unverified)
- **Target Files (Create/Modify):**
  - `src/content/**` (profile, experience, projects incl. AnkyLock as featured, skills, education, languages; EN and TR)
- **Step-by-Step Instructions:**
  1. Draft every entry from the CV only. List every claim that is unclear, outdated or unverifiable (also the old site's claims, such as the CI/CD wording) and ask.
  2. Turkish texts are written as Turkish, not as literal translations; the owner reviews both.
  3. Remove the test-only sample entries from Task 2.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 5: Page Structure (HTML First)

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Frontend
- **Human Step:** None
- **Entry Points:** `/`, `/tr/`, `/projects/`, `/projects/<slug>/`, `/tr/projects/`, `/tr/projects/<slug>/`
- **Read-Only Context Files:** `SPEC.md` §3.1–3.3, §4.1–4.2, §4.6, `src/i18n/routes.ts`
- **Target Files (Create/Modify):**
  - `src/layouts/Base.astro`, `src/components/**`, `src/pages/**`
  - `tests/pages.test.ts`
- **Step-by-Step Instructions:**
  1. Home: introduction with "Download CV" and "Contact" in the first screen, featured project, other projects, experience, skills, education and languages, contact (email, LinkedIn, GitHub; no phone), footer with a link to the source.
  2. Project index and project pages from the `projects` collection.
  3. Language switch on every page (`hreflang` alternates and a visible link); the dismissible Turkish suggestion on English pages for Turkish browsers (SPEC §4.2), stored in `localStorage`.
  4. Minimal neutral styling only; the design comes in Task 7.
  5. Tests on the built HTML: content present without JavaScript, every page linked to its counterpart, one `h1` per page.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 6: Articles & the First Article

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Feature
- **Human Step:** The owner approves the imported article and its Turkish counterpart.
- **Entry Points:** `/articles/`, `/articles/<slug>/`, `/tr/articles/`, `/tr/articles/<slug>/`, `/rss.xml`, `/tr/rss.xml`, the home page's article section
- **Read-Only Context Files:** `SPEC.md` §3.4, §4.1, `github.com/o-kangal/safe-oss-sandbox` (`README.md`, `README.tr.md`, `assets/`)
- **Target Files (Create/Modify):**
  - `src/content/articles/**`, `src/pages/articles/**`, `src/pages/tr/articles/**`, `src/pages/rss.xml.ts`, `src/pages/tr/rss.xml.ts`, `src/components/article/**`
  - `tests/articles.test.ts`
- **Step-by-Step Instructions:**
  1. Markdown (`.md`) articles, MDX only when an article needs a component; optimized images, code blocks with syntax highlighting, and a link to the translation.
  2. Import the safe-oss-sandbox guide (EN and TR) as the first article with its images and GIF.
  3. RSS feed per language. The build fails when an article lacks its translation (SPEC §4.1).
- **Verification:**

```bash
pnpm run test && pnpm run build && test -f dist/rss.xml && test -f dist/tr/rss.xml
```

---

### Task 6b: Certifications

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Content/Feature
- **Human Step:** The owner puts the certificates (PDF or image files, and verification links where they exist) in `docs/private/certificates/`, answers what each file must not show publicly, and approves the result.
- **Entry Points:** the home page's certifications section, `/` and `/tr/`
- **Read-Only Context Files:** `SPEC.md` §4.3–4.6, `src/content.schemas.ts`, `docs/private/certificates/`
- **Target Files (Create/Modify):**
  - `src/content.schemas.ts`, `src/content.config.ts` (a `certifications` collection: name, issuer, date, verification URL, image)
  - `src/content/certifications/**`, `src/assets/certifications/**`, `public/certifications/**` (full-size files)
  - `src/components/HomePage.astro`, `src/components/Certifications.astro`, `src/i18n/ui.ts`
  - `tests/content.test.ts`, `tests/pages.test.ts`
- **Step-by-Step Instructions:**
  1. Read every file before publishing it; list anything personal beyond name and date (ID numbers, birth dates, addresses) and ask whether to cover it or to show only the verification link.
  2. A section beside education and languages: a preview image, name, issuer, date and the verification link; the preview opens the full-size image or PDF (a plain link, so it works without JavaScript; a viewer can come with the design).
  3. A PDF certificate gets a preview image of its first page.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 7: Design System

- **Status:** ✅ Completed (2026-12-21)
- **Type:** Frontend/Style
- **Human Step:** The owner reviews the look in both languages on a phone and a desktop (`okangal.pages.dev`); resolve Open Decision 2 first.
- **Entry Points:** every page
- **Read-Only Context Files:** `SPEC.md` §1, §5, the design drafts named in the prerequisites
- **Target Files (Create/Modify):**
  - `src/styles/tokens.css`, `src/styles/global.css`, `src/components/**`, `public/fonts/**`
- **Step-by-Step Instructions:**
  1. Tokens: warm paper background, ink, saturated accents (no purple, no dark "AI" look), spacing, type scale, borders.
  2. Self-hosted fonts (mono, display and text faces chosen with the owner), subset for Latin and Turkish characters.
  3. Editorial layout: calm, readable sections; opaque surfaces wherever text will meet effects (SPEC §4.8).
- **Verification:**

```bash
pnpm run lint && pnpm run build
```

---

### Task 8: The "Compile" Effect

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Frontend/Effects
- **Human Step:** The owner reviews the effect on a phone and a desktop.
- **Entry Points:** `/`, `/tr/`
- **Read-Only Context Files:** `SPEC.md` §3.1, §4.6–4.8, §5, `docs/private/designs/onur-kangal-portfolio.html`
- **Target Files (Create/Modify):**
  - `src/effects/compile/**`, `src/components/hero/**`
  - `tests/effects.test.ts`
- **Step-by-Step Instructions:**
  1. A hand-written WebGL shader: the page's own source turns into pixels, then into vivid paint as the visitor scrolls; something visible happens in the first seconds, not only after scrolling.
  2. Render-pipeline HUD with a pause control; reduced motion, background tab, off-screen and no-WebGL handling (SPEC §4.7); quality that adapts to the device.
  3. Load the effect after the text; the page is complete without it.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 9: Interactive Pieces

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Frontend/Effects
- **Human Step:** The owner provides real screenshots or visuals of the projects and reviews the result.
- **Entry Points:** `/`, `/tr/`, project pages
- **Read-Only Context Files:** `SPEC.md` §1, §4.7–4.8, the ChatGPT and Gemini drafts
- **Target Files (Create/Modify):**
  - `src/effects/resolve/**`, `src/components/projects/**`, `src/assets/projects/**`
  - `src/content.schemas.ts` (an optional `logo` for projects), `src/content/projects/**`
- **Step-by-Step Instructions:**
  1. A screenshot on each project page that goes from code to image in one sweep when it comes into view (it replaced a slider, Open Decision 7).
  2. Project visuals that resolve from code to pixels to the real screenshot on hover and focus.
  3. Each project shows its logo on its card and its page where it has one (today AnkyLock, Cheapest Hours and Tents & Trees, from their repositories); the others get a small pixel mark generated from the project's name, always the same for the same name, replaced once a real logo exists.
  4. One playful touch chosen with the owner (for example a small code block whose values steer the effect).
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 9b: The Page Shows Its Own Code

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Frontend/Effects
- **Human Step:** The owner tries it on a phone and a desktop.
- **Entry Points:** `/`, `/tr/`
- **Read-Only Context Files:** `SPEC.md` §4.7–4.8, Open Decision 8
- **Target Files (Create/Modify):**
  - `src/effects/reveal.ts`, `src/effects/compile/**`, `src/components/hero/**`, `src/i18n/ui.ts`, `src/styles/global.css`
- **Step-by-Step Instructions:**
  1. In the code that covers a section, the words a person can read stand out from the markup.
  2. After the opening, a small note above the effect's bar says that the code is the page, and offers to show it again; it stays until the visitor closes it, and then doesn't come back. On a small screen it waits until the visitor has scrolled past the introduction, so it doesn't cover the CV button.
  3. Showing it again turns the sections on screen and the background back into code and recompiles them; it stays available in the effect's settings.
  4. A console message and an HTML comment for technical visitors.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 9c: The Home Page as a Hub

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Frontend/Effects
- **Human Step:** The owner tries it on a desktop.
- **Entry Points:** `/`, `/tr/`, and every section's URL (`/#experience-title`)
- **Read-Only Context Files:** `SPEC.md` §4.7–4.8, Open Decision 6
- **Target Files (Create/Modify):**
  - `src/effects/hub.ts`, `src/components/hero/Hub.astro`, `public/hub-first.js`, `src/components/HomePage.astro`, `src/effects/**`, `src/i18n/ui.ts`, `src/styles/global.css`, `tests/hub.test.ts`
- **Step-by-Step Instructions:**
  1. On a roomy screen with motion allowed, the introduction sits in the centre and a card for every section branches from it. The cards are read from the sections; the HTML stays the linear page, and comes back if the script fails.
  2. A card opens its section as a panel that compiles into view, under its own URL. Esc, the back button and a button close it. The background follows the panel.
  3. The choice between hub and linear page falls before the first paint, so neither flashes by.
  4. The browser's own search still finds text in closed sections, where the browser supports it.
  5. The pause button also stops the motion of the hub.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 10: Accessibility Pass

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Quality
- **Human Step:** None
- **Entry Points:** every page
- **Read-Only Context Files:** `SPEC.md` §4.6–4.8, §5
- **Target Files (Create/Modify):**
  - `tests/a11y.test.ts`, components that need fixes
- **Step-by-Step Instructions:**
  1. Landmarks, one `h1`, heading order, skip link, visible focus, accessible names, AA contrast in every effect state.
  2. Automated axe checks over every built page; a keyboard-only walk through the effects.
- **Verification:**

```bash
pnpm run test
```

---

### Task 11: SEO & Metadata

- **Status:** ✅ Completed (2026-12-22)
- **Type:** SEO
- **Human Step:** None
- **Entry Points:** every page
- **Read-Only Context Files:** `SPEC.md` §3.5, §5
- **Target Files (Create/Modify):**
  - `src/components/Head.astro`, `src/pages/og/**`, `public/favicon.svg` and icons, `public/site.webmanifest`, sitemap integration in `astro.config.mjs`
  - `tests/seo.test.ts`
- **Step-by-Step Instructions:**
  1. Title, description, canonical and `hreflang` per page and locale; Open Graph and Twitter cards with an image per locale, generated at build.
  2. JSON-LD: `ProfilePage` and `Person` on the home pages, `Article` on articles, from content only.
  3. Sitemap with both locales.
- **Verification:**

```bash
pnpm run test && pnpm run build && test -f dist/sitemap-index.xml
```

---

### Task 12: Agent Readiness I: Static Surfaces & WebMCP

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Feature
- **Human Step:** Resolve Open Decision 3.
- **Entry Points:** `/robots.txt`, `/.well-known/ai-catalog.json`, `/.well-known/api-catalog`, `/.well-known/agent-skills/index.json`, the markdown version of every page, the home pages (WebMCP)
- **Read-Only Context Files:** `SPEC.md` §3.5, §4.3, §4.9, the specifications and skills isitagentready.com links for each check (read them; don't work from memory)
- **Target Files (Create/Modify):**
  - `src/agent/**`, `src/pages/robots.txt.ts`, `src/pages/.well-known/**`, `public/_headers`
  - `tests/agent.test.ts`
- **Step-by-Step Instructions:**
  1. `robots.txt` with sitemap, AI crawler rules and Content Signals per Open Decision 3.
  2. A markdown version of every page, generated at build from content.
  3. ARD `ai-catalog.json`, RFC 9727 `api-catalog` (the CV as JSON), the Agent Skills index, and Link headers for them in `_headers` with the right content types.
  4. WebMCP: read-only tools in the page (for example list projects, get the CV, switch language).
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 13: Agent Readiness II: Functions (Markdown Negotiation & MCP)

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Feature
- **Human Step:** After it is live, the owner adds the DNS-AID records in Cloudflare DNS (Task 17).
- **Entry Points:** every page with `Accept: text/markdown`, `/mcp`, the MCP Server Card
- **Read-Only Context Files:** `SPEC.md` §4.9–4.11, `docs/deploy.md` (Functions pitfalls), the MCP and Server Card (SEP-2127) specifications
- **Target Files (Create/Modify):**
  - `functions/_middleware.ts` (or per-route functions), `functions/mcp.ts`, `src/pages/[file].json.ts` (`_routes.json`), `src/agent/**`
  - `tests/functions.test.ts`
- **Step-by-Step Instructions:**
  1. Markdown negotiation: serve the prebuilt markdown for `Accept: text/markdown`, HTML otherwise, `Vary: Accept` on both.
  2. A read-only MCP endpoint (streamable HTTP) with tools over published content; its Server Card, listed in `ai-catalog.json`.
  3. `_routes.json`, built from the content, limits Functions to page routes and `/mcp`; static assets never invoke them. Note the free plan's daily limit and choose fail-open in the dashboard if Pages offers it.
  4. Security review of the Functions with the `owasp-security` skill.
- **Verification:**

```bash
pnpm run test && pnpm run build
```

---

### Task 14: Security Headers & Review

- **Status:** ✅ Completed (2026-12-22)
- **Type:** Security
- **Human Step:** None
- **Entry Points:** every response
- **Read-Only Context Files:** `SPEC.md` §4.12, §5, `docs/deploy.md` (Headers), `SECURITY.md`
- **Target Files (Create/Modify):**
  - `public/_headers`
- **Step-by-Step Instructions:**
  1. Final CSP (self; the Cloudflare Web Analytics origins come with Task 16), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`; immutable caching for hashed assets. (`www` to apex moved to Task 17: Pages' `_redirects` can't match a host.)
  2. Review the whole site with the `owasp-security` skill; confirmed findings become fixes or tasks after the owner approves.
- **Verification:**

```bash
pnpm run build && grep -q "Content-Security-Policy" dist/_headers
```

---

### Task 15: CV PDF Trial

- **Status:** ⏳ Pending
- **Type:** Feature
- **Human Step:** The owner compares the generated CVs (EN and TR) with the hand-made one and resolves Open Decision 4.
- **Entry Points:** "Download CV" on every page
- **Read-Only Context Files:** `SPEC.md` §4.3, §4.5, `docs/private/legacy/Onur_Kangal_CV.pdf`
- **Target Files (Create/Modify):**
  - `scripts/build-cv.*`, `src/cv/**`, the build script in `package.json`
- **Step-by-Step Instructions:**
  1. Generate an English and a Turkish CV PDF from the content collections, with the phone number from a source that only the CV reads.
  2. If the owner prefers the hand-made CV, link to it instead and drop the generator.
- **Verification:**

```bash
pnpm run build && ls dist/*.pdf
```

---

### Task 16: Analytics

- **Status:** ✅ Completed (2026-12-25)
- **Type:** Feature
- **Human Step:** The owner adds the site in Cloudflare Web Analytics and passes on its (public) site token; automatic injection stays off.
- **Entry Points:** every page
- **Read-Only Context Files:** `SPEC.md` §4.12, `AGENTS.md` invariant 7
- **Target Files (Create/Modify):**
  - `src/layouts/Base.astro`, `public/_headers`
- **Step-by-Step Instructions:**
  1. Add the Web Analytics beacon as a deferred external script and allow exactly its origins in the CSP.
- **Verification:**

```bash
pnpm run build && pnpm run test
```

---

### Task 17: Cutover & Launch Checks

- **Status:** ✅ Completed (2026-12-30)
- **Type:** Launch
- **Human Step:** Move `okangal.com` and `www` from the Pages project `portfolio` to `okangal`; add a Redirect Rule from `www.okangal.com` to `okangal.com` (301, path and query kept); turn off and later delete the old project; add the DNS-AID records; archive `o-kangal/portfolio-legacy`; add the site to Google Search Console and submit the sitemap; update LinkedIn and the CV.
- **Entry Points:** `https://okangal.com`
- **Read-Only Context Files:** `docs/deploy.md`, `SPEC.md` §1, §5
- **Target Files (Create/Modify):**
  - `scripts/check-live.mjs` (`PAGES`), `README.md` (what works today), `TASKS.md` (results with dates)
- **Step-by-Step Instructions:**
  1. Switch the `PAGES` URLs in `scripts/check-live.mjs` from `okangal.pages.dev` to `okangal.com` (Open Decision 1), deploy, and confirm the live check passes on `okangal.com`.
  2. isitagentready.com: every scored check passes. Lighthouse on mobile and desktop, Rich Results Test, LinkedIn Post Inspector; record the results here with dates.
  3. Confirm AnkyLock's footer link to okangal.com still lands well.
- **Results (2026-12-30):**
  - isitagentready.com: 100, level 5, every scored check passes (92 on `okangal.pages.dev` before).
  - PageSpeed Insights, performance on mobile / desktop: home page 99 / 100, AnkyLock's project page 100 / 100, the sandbox article 98 / 100. Every other category is 100. The first run gave the home page 63 / 77, because PageSpeed draws WebGL on the processor; such browsers now get the static background. The article had 91 on mobile until its GIF became a WebP.
  - Rich Results Test: the article is valid. Its one warning, a publication date without a time, stays: the time isn't known.
  - LinkedIn: both home pages show their own title and share image. Post Inspector enlarges a small copy of the English image, but a post shows it sharp.
  - AnkyLock's footer link opens the new site without a redirect.
  - Google Search Console: the domain is verified with a TXT record and the sitemap was read.
  - Still to do: delete the old Pages project `portfolio`, kept for a few days as a way back. It has no domain any more.
- **Verification:**

```bash
node scripts/check-live.mjs
curl -s -H "Accept: text/markdown" https://okangal.com/ | head -5
```

---

## Dependency Graph & Critical Path

```text
Task 1 (Setup)
   └──► Task 2 (Content model)
          ├──► Task 3 (Deploy preview)
          └──► Task 4 (Content) ──► Task 5 (Pages) ──► Task 6 (Articles) ──► Task 6b (Certifications)
                                        └──► Task 7 (Design) ──► Task 8 (Compile effect) ──► Task 9 (Interactive) ──► Task 9b (Own code) ──► Task 9c (Hub)
                                                                                                  └──► Task 10 (Accessibility)
Task 5 ──► Task 11 (SEO) ──► Task 12 (Agent static) ──► Task 13 (Agent Functions)
Task 10, Task 13 ──► Task 14 (Headers & review) ──► Task 16 (Analytics) ──► Task 17 (Cutover)
Task 14 ──► Task 15 (CV PDF; waits for the owner's files, blocks nothing: Open Decision 4)
```
