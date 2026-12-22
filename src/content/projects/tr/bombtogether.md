---
title: BombTogether
summary: Tarayıcıda, sunucusuz ve peer-to-peer çalışan bir co-op arcade oyunu; framework yok, build adımı yok, sesler kodla üretiliyor.
status: live
year: 2026
stack: [JavaScript, Canvas, Web Audio, WebRTC, PeerJS, Cloudflare Pages]
links:
  site: https://bombtogether.com
  repo: https://github.com/o-kangal/bombtogether
image:
  src: ../../../assets/projects/bombtogether.png
  alt: 'BombTogether bölümü, yukarıdan: duvar ve kutulardan bir labirent, yanan bombanın yanında oyuncu ve üç düşman.'
order: 6
---

Oyuncular WebRTC veri kanallarıyla doğrudan tarayıcıdan tarayıcıya bağlanır; oyunculardan birinin oyunu yetkili host olur, bu yüzden oyun sunucusuna gerek kalmaz. Haritalar, erişilebilir koridorlar ve güvenli doğma noktalarıyla prosedürel olarak üretilir; takım arkadaşları birbirini canlandırabilir ve bütün ses efektleri Web Audio API ile çalışma anında sentezlenir.
