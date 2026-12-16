# Kampüs Etkileşim ve Kulüp Yönetim Platformu

Üniversite kulüpleri ile öğrencileri tek bir dijital platformda buluşturan web uygulaması.

## Ürün özeti
- Kulüp tanıtım sayfaları ve yönetim paneli
- Etkinlik duyuruları, ortak takvim ve çakışma kontrolü
- Üyelik başvuruları ve üye yönetimi
- Toplantı kararları, görevler ve sorumlular
- Bildirimler, etkinlik sonrası anket ve geri bildirimler

## Doküman haritası
- `docs/PRODUCT_BRIEF.md`: problem, çözüm mimarisi, hedef kitle ve kazanımlar
- `ROADMAP/`: faz bazlı, TODO odaklı uygulama planı
- `AI_RULES/`: güvenlik, performans, UX, frontend kalite ve Antigravity çalışma kuralları
- `TECH_STACK.md`: sabitlenen teknoloji ve sürüm matrisi
- `GITHUB_WORKFLOW.md`: GitHub üzerinde geliştirme akışı

## GitHub PR durumu
Dokümantasyon değişiklikleri [PR #1](https://github.com/MelikeSudeTekin/kulup-yonetim-platform/pull/1) üzerinden sunulmuştur. PR henüz birleştirilmedi; önce inceleme yapılacak, ardından birleştirilecektir. `main` branch'ine doğrudan aktarım yapılmamıştır.

## Başlangıç
1. `TECH_STACK.md` sürüm matrisini ve `docs/PRODUCT_BRIEF.md` kapsamını gözden geçirin.
2. `ROADMAP/FAZ-01-PROJECT-FOUNDATION.md` dosyasından başlayın.
3. Her fazı ayrı GitHub Issue veya milestone olarak takip edin.
4. Tamamlanan TODO maddelerini `[x]` yapın; kapsam değişikliklerini ADR ile kaydedin.

> Sürüm notu: Bu paket, 16 Aralık 2026 itibarıyla proje başlangıç baz çizgisidir. Uygulamaya başlamadan önce Node.js ve paket sürümlerini resmi dağıtım kanallarından doğrulayın; `package-lock.json` üretildiğinde sürümleri kilitleyin.
