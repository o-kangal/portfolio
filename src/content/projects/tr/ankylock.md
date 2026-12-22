---
title: AnkyLock
summary: Geliştiriciler için local-first, uçtan uca şifreli bir karalama ve not uygulaması. Notlarını yalnızca kendi cihazların okuyabilir.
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
  alt: 'AnkyLock çalışma alanı, koyu temada: solda klasörler, düzenleyicide Launch plan adlı bir Markdown notu.'
logo: ../../../assets/projects/ankylock-logo.svg
order: 1
---

Her not, başlık ve klasör adı cihazda AES-256-GCM ile şifrelenir. Anahtar paroladan türetilir (PBKDF2, 600.000 iterasyon) ve hiçbir zaman bellekten çıkmaz. Google Drive ve isteğe bağlı relay yalnızca şifreli veriyi saklar ya da iletir.

Çevrimdışı çalışır, yazarken kaydeder. Kasalar, Google Drive'daki uygulamaya özel klasör üzerinden cihazlar arasında senkronlanır; iki cihazda aynı anda yapılan değişiklikler Yjs CRDT ile birleşir. Kendi barındırdığın bir relay ile senkron anlık hale gelir.

Tek bir Solid.js arayüzü, Linux'ta Tauri masaüstü uygulaması ve kurulabilir bir web uygulaması olarak çalışır. Editör, 140'tan fazla dil için renklendirme ve canlı Markdown notlarıyla CodeMirror 6. AGPL-3.0 lisanslı açık kaynak; yazılı bir tehdit modeli ve güvenlik incelemesiyle birlikte.
