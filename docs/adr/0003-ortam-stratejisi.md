# ADR-0003: Ortam Stratejisi (Local, Test, Staging, Production)

- **Durum:** Onaylandı
- **Tarih:** 2026-12-16
- **İlgili Faz / Issue:** `FAZ-01`

## Bağlam
Geliştirme, otomatik test, ön izleme (staging) ve canlı (production) ortamlarının veri izolasyonu, güvenlik sınırları ve çalışma biçimlerinin Faz 3 öncesinde netleştirilmesi gerekmektedir.

## Karar
Platform için dört ayrı ortam tanımlanmıştır (`docs/ENVIRONMENTS.md`):
1. **Local (Geliştirme):** Docker Compose ile PostgreSQL 17.5 + yerel Next.js geliştirme sunucusu; yalnızca sentetik/seed veri.
2. **Test (CI):** GitHub Actions üzerinde geçici (ephemeral) PostgreSQL servisi; her test koşusunda temiz şema ve seed.
3. **Staging:** Production benzeri yapılandırma; yalnızca anonim/sentetik veri, gerçek öğrenci/kulüp verisi kullanılmaz.
4. **Production:** TLS zorunlu, yönetilen PostgreSQL, otomatik yedekleme, yapılandırılmış log ve alarm izleme.

## Değerlendirilen Alternatifler
- **Local ve test için ortak bulut veritabanı kullanmak:** Geliştiriciler arasında veri çakışmasına, testlerin kırılganlaşmasına ve secret paylaşım riskine yol açar.

## Sonuçlar ve Etkiler
- **Olumlu:** Ortamlar arası tam izolasyon sağlanır; `.env` secret'ları hiçbir zaman repoya girmez.
- **Olumsuz / Riskler:** Yerel geliştiricilerin Docker ve pnpm kurulumunu tamamlaması gerekir (Faz 3).
