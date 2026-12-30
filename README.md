# okangal.com

Onur Kangal's bilingual (EN/TR) personal site: a hub for projects, work and articles, built for people and AI agents alike.

This repository is the source of [okangal.com](https://okangal.com): an Astro site in English and Turkish whose visuals compile from code to pixels to vivid colour, and which AI agents can read through markdown, discovery files and a read-only MCP endpoint.

## What works today

- Every page in English (`/`) and Turkish (`/tr/`), complete as static HTML: the home page, projects and articles.
- The compile effect behind the home page, which honours reduced motion and can be paused, and a hub layout on desktops.
- For AI agents: a markdown version of every page, discovery files under `/.well-known/`, the CV as JSON Resume data and a read-only MCP server at `/mcp`.
- A strict Content Security Policy, cookieless analytics, and a deploy from CI that checks that the live home pages are exactly the built ones.

## What comes next

- An updated CV in English and a new one in Turkish.
- New projects and articles.

## Development

See [`CONTRIBUTING.md`](CONTRIBUTING.md) to set it up and [`AGENTS.md`](AGENTS.md) for the commands and rules. The plan lives in [`TASKS.md`](TASKS.md).

## License

The code is released under the [MIT License](LICENSE). The content (texts, articles, the CV and images) is © Onur Kangal, all rights reserved, except an article that names its own license, such as the CC BY 4.0 guide in `src/content/articles/*/safe-oss-sandbox.md`.
