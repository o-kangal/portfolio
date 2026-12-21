---
title: BombTogether
summary: A serverless, peer-to-peer co-op arcade game in the browser, with no framework, no build step and synthesized sound.
status: live
year: 2026
stack: [JavaScript, Canvas, Web Audio, WebRTC, PeerJS, Cloudflare Pages]
links:
  site: https://bombtogether.com
  repo: https://github.com/o-kangal/bombtogether
order: 6
---

Players connect browser to browser over WebRTC data channels, with one player's game as the authoritative host, so no game server is needed. Maps are generated procedurally with reachable corridors and safe spawn points, teammates can revive each other, and every sound effect is synthesized at runtime with the Web Audio API.
