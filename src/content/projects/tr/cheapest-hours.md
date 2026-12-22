---
title: Cheapest Hours
summary: Almanya'nın gün öncesi elektrik fiyatları ve elektrikli araç şarjı gibi esnek bir yükü çalıştırmak için en ucuz zaman aralığı.
status: live
year: 2026
stack: [TypeScript, Vite, Cloudflare Pages Functions, Workers KV, SVG]
links:
  site: https://cheapest-hours.pages.dev
  repo: https://github.com/o-kangal/cheapest-hours
image:
  src: ../../../assets/projects/cheapest-hours.png
  alt: 'Saatlik elektrik fiyatlarının çubuk grafiği; en ucuz üç saatlik aralık yeşille vurgulanmış.'
logo: ../../../assets/projects/cheapest-hours-logo.svg
order: 3
---

Bir yükün kaç saat çalışacağını seçersin (bir ile altı saat arası); saatlik grafik en ucuz kesintisiz aralığı işaretler ve günlük ortalamaya göre ne kadar tasarruf ettiğini tek satırda özetler.

Energy-Charts API'sine bir Pages Function aracılık eder: yalnızca doğrulanmış bir tarihi kabul eder, yayınlanmış günleri uçta (edge) ve Workers KV'de önbelleğe alır, API istek sınırına takıldığında son geçerli veriyi sunar. Aralık araması, verideki boşlukları asla aşmayan ve 23 ile 25 saatlik yaz saati günlerini de doğru işleyen, tamamen test edilmiş saf bir fonksiyon. Toplam yaklaşık 6 kB JavaScript ve CSS; çalışma zamanında hiçbir bağımlılık yok.
