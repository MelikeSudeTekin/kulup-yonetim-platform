# Performance Rules

- Önce ölç; Core Web Vitals ve backend metriklerini kullan.
- p75 hedefleri: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1.
- Server Components varsayılan; Client Component yalnız etkileşim gerekiyorsa.
- Görselleri optimize et, ağır bileşenleri lazy-load et.
- Liste uçlarında pagination/cursor; sınırsız veri çekme yok.
- N+1 sorgu, gereksiz include ve aşırı payload önlenir; indeksleri migration ile ekle.
- Cache yetki sınırlarına uygun olmalı; kişisel veriyi ortak cache'e koyma.
- Çakışma kontrolünde doğruluk performanstan önce gelir; yarış koşullarını test et.
