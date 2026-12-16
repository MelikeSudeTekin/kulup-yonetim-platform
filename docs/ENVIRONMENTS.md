# Ortam Tanımları (Environments)

Bu doküman, platformun dört çalışma ortamının amacını, altyapısını, veri politikasını ve güvenlik sınırlarını tanımlar (`ADR-0003`).

| Ortam | Amaç | Altyapı | Veri Politikası | Erişim & Güvenlik |
|---|---|---|---|---|
| **Local (Geliştirme)** | Günlük geliştirme ve manuel doğrulama | Yerel Next.js + Docker Compose PostgreSQL 17.5 | Yalnızca sentetik / seed veri | `.env.local` (`.gitignore` içinde), gerçek secret yok |
| **Test (CI)** | Otomatik unit, entegrasyon ve E2E testler | GitHub Actions + geçici (ephemeral) PostgreSQL | Her koşuda sıfırlanan test fixture'ları | İzole CI secret'ları, dış ağa kapalı test |
| **Staging** | Yayın öncesi doğrulama ve UAT | Production benzeri yönetilen ortam | Yalnızca anonim / sentetik veri | TLS zorunlu, kısıtlı ekip erişimi |
| **Production** | Gerçek kullanıcı trafiği | TLS + yönetilen PostgreSQL + yedekleme + alarm | Gerçek kullanıcı/kulüp verisi | En az ayrıcalık, audit log, secret manager |

## Ortak Kurallar
1. Hiçbir ortamda `.env` dosyaları ve secret'lar Git'e commit edilmez; yalnızca `.env.example` sürüm kontrolünde tutulur (Faz 3).
2. Local ve Test ortamlarında gerçek öğrenci verisi kullanılmaz.
3. Production veritabanı migration'ları yalnızca onaylı PR ve rollback planı ile uygulanır.
4. Tüm zaman damgaları veritabanında UTC saklanır, arayüzde `Europe/Istanbul` (`tr-TR`) olarak gösterilir.
