---
title: dev-kit
summary: The development system I use to build software with Claude Code, set up in every new project on day one.
status: live
year: 2026
stack: [Node.js, GitHub Actions, Claude Code, CodeQL, gitleaks]
links:
  repo: https://github.com/o-kangal/dev-kit
order: 4
---

An AI coding agent is fast, but on its own it drifts: it starts the next thing before the last one is verified, edits files it shouldn't and guesses facts. One command gives a project the guardrails: a plan the agent follows one task at a time, tight permissions, CI that scans for secrets and vulnerable code, pinned and automatically updated dependencies, and protected branches.

Optional modules add the same depth for TypeScript, Rust, Python, Docker Compose, Cloudflare Pages and Tauri releases. Every lesson from a real project goes back into the kit, and this site was set up with it.
