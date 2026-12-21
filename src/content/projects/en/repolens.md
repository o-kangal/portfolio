---
title: RepoLens
summary: Code-aware RAG that answers questions about a codebase with exact file and line citations.
status: in-progress
year: 2026
stack: [Python, PostgreSQL, pgvector, tree-sitter, Voyage AI, Claude, Docker Compose]
links:
  repo: https://github.com/o-kangal/RepoLens
order: 2
---

It brings together two earlier experiments of mine: a CLI that measures LLM token cost per function from the syntax tree, and an engine for progressive context disclosure.

A public repository is indexed without running its code and chunked three ways side by side: fixed-size windows, one chunk per function or class parsed with tree-sitter, and Markdown sections. Retrieval combines vector search over code embeddings with PostgreSQL full-text search. Answers stream in, and every citation is checked against the retrieved sources.

Next: an evaluation suite in CI, so a change can't lower retrieval quality unnoticed, and an MCP server for coding agents.
