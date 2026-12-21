---
title: RepoLens
summary: Bir kod tabanı hakkındaki soruları, dosya ve satır numarasıyla kaynak göstererek cevaplayan, koda duyarlı bir RAG sistemi.
status: in-progress
year: 2026
stack: [Python, PostgreSQL, pgvector, tree-sitter, Voyage AI, Claude, Docker Compose]
links:
  repo: https://github.com/o-kangal/RepoLens
order: 2
---

Daha önceki iki deneyimi bir araya getiriyor: LLM token maliyetini sözdizimi ağacından fonksiyon bazında ölçen bir CLI ve kademeli bağlam açma (progressive context disclosure) üzerine bir motor.

Public bir repo, kodu hiç çalıştırılmadan indekslenir ve üç yöntemle yan yana parçalanır: sabit boyutlu pencereler, tree-sitter ile ayrıştırılmış fonksiyon ve sınıf başına birer parça, ve Markdown bölümleri. Arama, kod embedding'leri üzerindeki vektör aramasını PostgreSQL tam metin aramasıyla birleştirir. Cevaplar akış halinde gelir ve her kaynak gösterimi bulunan kaynaklarla doğrulanır.

Sırada: bir değişikliğin arama kalitesini fark edilmeden düşürememesi için CI'da bir değerlendirme seti, ve kodlama ajanları için bir MCP sunucusu.
