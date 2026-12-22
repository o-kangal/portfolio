---
title: Cheapest Hours
summary: Germany's day-ahead electricity prices, and the cheapest window to run a flexible load such as EV charging.
status: live
year: 2026
stack: [TypeScript, Vite, Cloudflare Pages Functions, Workers KV, SVG]
links:
  site: https://cheapest-hours.pages.dev
  repo: https://github.com/o-kangal/cheapest-hours
image:
  src: ../../../assets/projects/cheapest-hours.png
  alt: 'A bar chart of hourly electricity prices with the cheapest three-hour window highlighted in green.'
logo: ../../../assets/projects/cheapest-hours-logo.svg
order: 3
---

Pick how long a load runs, from one to six hours, and the hourly chart highlights the cheapest uninterrupted window, with a one-line summary of how much it saves against the daily average.

A Pages Function proxies the Energy-Charts API: it accepts only a validated date, caches published days at the edge and in Workers KV, and serves the last good copy when the API rate-limits. The window search is a pure, fully tested function that never spans gaps and handles 23- and 25-hour daylight saving days. About 6 kB of JavaScript and CSS, with no runtime dependencies.
