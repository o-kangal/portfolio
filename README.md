# okangal.com

**The personal site of Onur Kangal: projects, work and articles, in English and Turkish.** The home page compiles from its own source code as you explore it, and everything on the site can be read by AI agents as easily as by people.

<a href="https://okangal.com">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/screenshots/home.webp" />
    <img
      src="docs/screenshots/demo.webp"
      alt="The home page of okangal.com opens: its source code turns into pixels and colour, the introduction appears with a card for every section around it, and the featured project opens as a panel"
    />
  </picture>
</a>

**Visit it:** [okangal.com](https://okangal.com) · [Türkçe](https://okangal.com/tr/)

## A page that compiles from its own code

The background of the home page is not a video or a stock animation. It takes the HTML of the page you are looking at, breaks it into pixels and turns those into flowing colour: **source → pixels → resolve → paint**.

| The opening                                                                                                                                   | A section                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ![The opening of the home page: its source code in the middle while the background turns into coloured pixels](docs/screenshots/opening.webp) | ![The featured project, opened from its card, over the coloured background](docs/screenshots/section.webp) |

- **Hand-written.** WebGL shaders and Canvas, without an animation or UI library.
- **Yours to play with.** A click sends a ring through the background, and the settings change how it looks and moves.
- **Never in the way.** Text sits on solid cards. The motion can be paused, and it doesn't start for visitors who ask their system for less of it.
- **Easy on weak devices.** The resolution drops when frames get slow, and a browser without a graphics card shows a still background instead.

On a desktop, the sections are cards around the introduction, and each opens as a panel. On a phone, or with one click on "Show everything on one page", the same content is a single page to scroll.

## Built for AI agents, too

An agent that researches Onur gets clean, structured answers from the same content people see:

| An agent can                                                   | Where                                                                                                                            |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| read any page as markdown                                      | the same address with `Accept: text/markdown`                                                                                    |
| get the CV as data ([JSON Resume](https://jsonresume.org))     | [`/resume.json`](https://okangal.com/resume.json), [`/tr/resume.json`](https://okangal.com/tr/resume.json)                       |
| connect over [MCP](https://modelcontextprotocol.io), read-only | `https://okangal.com/mcp`, with the tools `get_resume` and `read_page`                                                           |
| use tools inside the browser (WebMCP)                          | every page                                                                                                                       |
| discover all of this                                           | `robots.txt`, `Link` headers, [`/.well-known/ai-catalog.json`](https://okangal.com/.well-known/ai-catalog.json) and a DNS record |

Try it from a terminal, or add it to Claude Code:

```bash
curl -H "Accept: text/markdown" https://okangal.com/
claude mcp add --transport http okangal https://okangal.com/mcp
```

## How it scores

Measured on 30 December 2026:

| Check                                                  | Result                                     |
| ------------------------------------------------------ | ------------------------------------------ |
| [isitagentready.com](https://isitagentready.com)       | 100, level 5 ("Agent-Native")              |
| PageSpeed Insights: performance, mobile                | 99 home page, 100 project page, 98 article |
| PageSpeed Insights: performance, desktop               | 100 on all three                           |
| PageSpeed Insights: accessibility, best practices, SEO | 100 on all three                           |

PageSpeed's test machines have no graphics card, so these numbers are for the page with its still background.

## How it works

```text
            src/content/  (Markdown and YAML, every entry in EN and TR)
                 │  checked against typed schemas
                 ▼
            Astro build, static output
                 │
    ┌────────────┼───────────────────┬──────────────────────┐
    ▼            ▼                   ▼                      ▼
HTML pages   markdown pages   catalogs, CV data,     share images
 (/, /tr/)                    sitemap, RSS           (one per page)
    │            │                   │
    └────────────┴─────────┬─────────┘
                           ▼
              Cloudflare Pages: static files, plus two read-only
              Functions (markdown on request, MCP)
```

- **One source of content.** Pages, markdown, MCP answers and catalogs all come from `src/content/`. Publishing a project or an article means adding its two files, not changing code.
- **HTML first.** Every page is complete without JavaScript, and scripts only enhance it.
- **Two equal languages.** Every page has its counterpart. The site offers the Turkish version to browsers that prefer it, and never redirects.
- **Private and locked down.** No cookies, cookieless statistics, a strict Content Security Policy with Trusted Types, and no backend that could be written to.

**Stack:** [Astro](https://astro.build) with strict TypeScript, WebGL and Canvas, Vitest, and Cloudflare Pages.

## How it is kept that way

The tests build the whole site and check the result: accessibility rules with axe on every page, matching pages in both languages, links, metadata, the agent files, and that no page contains an inline script or a phone number.

Every change goes through a pull request with type checks, linting, tests, a dependency audit, a secret scan, a workflow audit and CodeQL. After each deploy, CI fetches the live home pages and fails if they are not exactly the ones it built.

The site is developed together with an AI coding agent, and its working documents are part of the repository:

- [`SPEC.md`](SPEC.md): what the site should do, and for whom.
- [`AGENTS.md`](AGENTS.md): the engineering rules, for people and agents alike.
- [`TASKS.md`](TASKS.md): the plan, with every decision and its reason.
- [`docs/deploy.md`](docs/deploy.md): how it is deployed and configured.

## Run it locally

You need Node.js 26 or newer and pnpm.

```bash
git clone https://github.com/o-kangal/portfolio.git
cd portfolio
pnpm install --frozen-lockfile
pnpm dev
```

Bug reports and ideas are welcome: see [`CONTRIBUTING.md`](CONTRIBUTING.md), and [`SECURITY.md`](SECURITY.md) for security issues.

## License

The code is released under the [MIT License](LICENSE). The content (texts, articles, the CV and images) is © Onur Kangal, all rights reserved, except an article that names its own license, such as the CC BY 4.0 guide in `src/content/articles/*/safe-oss-sandbox.md`.
