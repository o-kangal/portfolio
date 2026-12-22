---
title: AnkyLock
summary: A local-first, end-to-end encrypted scratchpad and notes app for developers. Notes are readable only on your own devices.
status: live
featured: true
year: 2026
stack: [TypeScript, Solid.js, Tauri v2, CodeMirror 6, Yjs, Web Crypto]
links:
  site: https://ankylock.com
  repo: https://github.com/o-kangal/AnkyLock
  release: https://ankylock.com/download/
image:
  src: ../../../assets/projects/ankylock.png
  alt: 'The AnkyLock workspace in its dark theme: folders on the left, a Markdown note called Launch plan open in the editor.'
logo: ../../../assets/projects/ankylock-logo.svg
order: 1
---

Every note, title and folder name is encrypted with AES-256-GCM on the device, with a key derived from the passphrase (PBKDF2, 600,000 iterations) that never leaves memory. Google Drive and the optional relay only ever store or pass on ciphertext.

It works offline and saves as you type. Vaults sync across devices through the app's private folder in Google Drive, and edits made on two devices at once merge through the Yjs CRDT. A self-hosted relay makes sync instant.

One Solid.js interface runs as a Tauri desktop app on Linux and as an installable web app. The editor is CodeMirror 6 with highlighting for 140+ languages and live Markdown notes. Open source under the AGPL-3.0, with a written threat model and security review.
