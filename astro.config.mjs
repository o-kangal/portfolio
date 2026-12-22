// @ts-check
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

import { defaultLocale, locales } from './src/i18n/locales.ts';
import { markdownPlugins } from './src/lib/markdown-a11y.ts';

/** @param {string} url */
const withSlash = (url) => (url.endsWith('/') ? url : `${url}/`);

// Static site: English at the root, Turkish under /tr/ (SPEC §4.1). Language is never chosen by
// redirect (SPEC §4.2), so the default locale is unprefixed and nothing redirects to it.
export default defineConfig({
  site: 'https://okangal.com',
  output: 'static',
  // Each page is built as its file is named, so src/pages/tr/404.astro becomes tr/404.html, the
  // file Cloudflare Pages serves for unknown paths under /tr/. Pages that need a clean URL are
  // written as <name>/index.astro.
  // Styles and scripts always ship as files: the Content Security Policy allows no inline ones
  // (AGENTS.md invariant 7). Vite inlines processed scripts below assetsInlineLimit.
  build: { format: 'preserve', inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  // Prism marks code tokens with classes that the stylesheet colours; Shiki, the default, writes
  // an inline style on every token, which the Content Security Policy blocks.
  markdown: { syntaxHighlight: 'prism', processor: satteri({ hastPlugins: markdownPlugins }) },
  // The sitemap lists every page with its counterparts; error pages are left out.
  integrations: [
    mdx(),
    sitemap({
      i18n: { defaultLocale, locales: Object.fromEntries(locales.map((l) => [l, l])) },
      filter: (page) => !page.includes('404'),
      // Pages are served with a slash at the end; build.format 'preserve' makes it leave that out.
      serialize: (item) => ({
        ...item,
        url: withSlash(item.url),
        links: (item.links ?? []).map((link) => ({ ...link, url: withSlash(link.url) })),
      }),
    }),
  ],
  i18n: {
    locales: [...locales],
    defaultLocale,
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
    },
  },
});
