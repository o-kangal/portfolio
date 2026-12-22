# SPEC.md - okangal.com Product Specification

<!-- Created from dev-kit 0.5.0. What the product does and why; AGENTS.md says how the
     code must be written, TASKS.md says in which order it gets built. When the two disagree on
     behaviour, this file wins. -->

## 1. Purpose

Onur Kangal's bilingual (EN/TR) personal site: a hub for projects, work and articles, built for people and AI agents alike.

- **Who it is for:** recruiters and HR people in Türkiye and abroad (often on a phone, often with little time and not always reading English), technical recruiters and engineers who look under the hood, readers of Onur's articles, and AI agents that research or act for any of them.
- **The problem:** the previous site was a single client-rendered page. Crawlers and agents saw only a loading message, it had no Turkish version, and it could not grow into a place where new projects and articles are published.
- **What success looks like:**
  - Within the first seconds, on a phone or a desktop, a visitor of any background feels that whoever built this must be a wizard, and still finds who Onur is, what Onur has built and how to get in touch, without effort.
  - Every page is complete as static HTML, in English and Turkish.
  - Publishing a new project or article means adding content files, not changing code.
  - AI agents can discover, read and query the site: every scored check of [isitagentready.com](https://isitagentready.com) passes.

## 2. Scope

- **In scope:**
  - Home page: introduction, featured and other projects, experience, skills, education and languages, contact. On a roomy screen with motion allowed, a script shows it as a hub: the introduction in the centre, and a card for every section that opens it as a panel; the visitor can switch to the linear page.
  - A page per project and per article, with index pages for both; RSS feeds for articles in each language.
  - English at `/`, Turkish at `/tr/`, with the same structure in both.
  - The "code → pixels → vivid" visual identity: a scroll-driven effect in which the page compiles from its own source, project visuals that resolve from code to pixels to the real screenshot, and one or two playful touches.
  - Downloadable CV in English and Turkish (generated from the site's content if the trial in TASKS.md is approved, else hand-made).
  - Agent surfaces: markdown versions of every page, discovery files (`robots.txt`, sitemap, `/.well-known/` catalogs), Link headers, WebMCP tools in the page and a read-only MCP endpoint.
  - Cookieless visitor statistics with Cloudflare Web Analytics.
- **Out of scope (for now):** a backend, database or CMS; accounts and sign-in; comments, newsletters and contact forms; anything sold or paid; Cloudflare features that cost money.

## 3. Users & Key Flows

### 3.1 A recruiter opens the site from LinkedIn on a phone

- **Trigger:** a link to `okangal.com` or `okangal.com/tr/`.
- **Steps:** the first screen shows Onur's name, role, a one-sentence pitch and the actions "Download CV" and "Contact"; the visual effect starts at once without delaying the text.
- **Result:** the visitor knows within seconds who Onur is and can download the CV or get in touch.
- **Edge cases:** slow network or old phone (text first, effect later or in a lighter mode); reduced motion requested (no animation, a static visual); no WebGL (a static image of the effect).

### 3.2 A visitor whose browser prefers Turkish opens an English page

- **Steps:** a small, dismissible link offers the Turkish version of the same page. No automatic redirect.
- **Result:** one tap leads to the counterpart under `/tr/`; a dismissal is remembered on that device.

### 3.3 A technical visitor explores

- **Steps:** opens projects, reads a project page with its stack and links, interacts with the effects, follows the link to the site's source on GitHub.
- **Result:** the craft is visible in the details: speed, accessibility, clean source.

### 3.4 A reader reads an article

- **Steps:** opens an article from the index, the home page, RSS or a search engine; switches language with the link to its translation.
- **Result:** comfortable long-form reading in either language; code blocks, images and GIFs work on every screen size.

### 3.5 An AI agent researches Onur

- **Steps:** discovers the site through `robots.txt`, the sitemap, Link headers or `/.well-known/` catalogs; requests pages with `Accept: text/markdown`; or connects to the MCP endpoint and calls its read-only tools; or, inside a browser, uses the page's WebMCP tools.
- **Result:** clean, structured answers taken from the same content people see.

## 4. Business Rules

1. Every page exists in English (`/…`) and Turkish (`/tr/…`) with the same structure and the same content, and each links to its counterpart (visible language switch and `hreflang`). Articles too: a build without both translations of an article fails.
2. Language is never switched automatically. The Turkish suggestion appears only on English pages, only when the browser's preferred language is Turkish, and stays hidden on that device once dismissed.
3. All content (profile, experience, projects, skills, articles) lives in typed content collections. Pages, markdown versions, MCP answers, machine-readable catalogs and the CV PDF are all generated from that one source.
4. Content is never invented: every claim traces back to Onur's CV or to an answer Onur gave.
5. The phone number appears only in the CV PDF, never in pages, markdown, JSON or MCP responses. Email, LinkedIn and GitHub are the public contact channels.
6. Every page is complete and navigable without JavaScript. Effects and interactive pieces are enhancements on top.
7. Animation respects `prefers-reduced-motion`, stops when off screen or in a background tab, and anything that moves for more than five seconds has a visible pause control.
8. Text never sits on a moving effect without an opaque surface; contrast meets WCAG 2.2 AA in every state of the effect.
9. A request with `Accept: text/markdown` for a page gets its markdown version (`Content-Type: text/markdown; charset=utf-8`); browsers get HTML; both responses carry `Vary: Accept`.
10. The MCP endpoint is public, read-only and side-effect free: it serves only published content and never anything rule 5 keeps off the site.
11. Pages Functions run only on the paths that need them; every other request is served as a static file. The site stays within Cloudflare's free plans.
12. No request goes to another origin at runtime except the Cloudflare Web Analytics beacon; fonts and assets are self-hosted.
13. A new project or article is published by adding its content files in both languages; no code change is needed.

## 5. Non-Functional Requirements

- **Performance:** Lighthouse 95 or more in every category, on mobile and desktop, for the home page, a project page and an article. Text is visible before any effect code runs; effects never block input and lower their quality on weak devices.
- **Accessibility:** WCAG 2.2 AA.
- **Security & Privacy:** strict Content Security Policy and security headers; no cookies; cookieless analytics only; the phone number only in the CV PDF (rule 5).
- **Supported platforms / browsers:** current Chrome, Edge, Firefox and Safari on desktop; Safari on iOS and Chrome on Android. Without WebGL the site shows static visuals.
- **Agent readiness:** every scored check of isitagentready.com passes; optional checks for sign-in and commerce do not apply.
- **Theme:** one light "paper" theme in soft, warm tones, never pure white; colours come from semantic tokens, so a dark theme can be added later (TASKS.md Open Decision 2).

## 6. Open Questions

- **AI training policy:** search and AI-search crawlers are welcome; may the content also be used to train models (`Content-Signal: ai-train=yes|no`, GPTBot/ClaudeBot/Google-Extended rules)? Resolve before the agent-readiness task.
- **CV PDF:** generated from content or hand-made, decided after the trial in TASKS.md.
