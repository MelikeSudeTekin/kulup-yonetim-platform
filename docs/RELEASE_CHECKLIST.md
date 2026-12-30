# Kalite, Güvenlik (OWASP ASVS) ve Sürüm Kontrol Listesi

Bu doküman Faz 12 doğrulamalarının özetini ve canlı/staging geçiş öncesi kontrol listesini içerir.

## 1. OWASP ASVS 5.0.0 Temelli Güvenlik Kontrolleri
- **Kimlik ve Oturum:** Auth.js v5 JWT oturumu (`HttpOnly`, `SameSite=Lax`, prod'da `Secure`), bcrypt (12 round) parola hashleme, SHA-256 tek kullanımlık sıfırlama token'ı.
- **Yetkilendirme (Varsayılan Ret / IDOR):** Tüm API sınırlarında sunucu tarafı `requireAuth`, `requireRole`, `requireClubManager`, `requireSelfOrAdmin` ve kaynak-kulüp sahipliği doğrulaması.
- **Girdi Doğrulama ve Çıktı Güvenliği:** Tüm API gövdeleri Zod şemalarıyla doğrulanır; Prisma parametreli sorgular kullanılır; medya URL'leri `http`/`https`/`/` allowlist ile kısıtlanır.
- **Hız Sınırı ve Denetim:** Kayıt, giriş ve parola sıfırlama uçlarında rate limit; hassas alan maskelemeli `AuditLog`.
- **Güvenlik Başlıkları (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `poweredByHeader: false`.

## 2. Bağımlılık Taraması (`pnpm audit`)
- Üretim bağımlılıkları taraması (`corepack pnpm audit --audit-level=critical --prod`): **0 kritik açık** (`next@15.5.28`, `eslint-config-next@15.5.28`, `vitest@3.2.6` yamaları uygulandı).
- Geliştirme bağımlılıklarında kalan `vitest -> tinypool` uyarısı yalnızca yerel test çalıştırıcısını etkiler.

## 3. Doğrulanan Kalite ve Performans Ölçümleri
- `npm run lint`: **0 hata** (`eslint-plugin-react-hooks` dahil).
- `npm test`: **32 test dosyası, 74 test geçti**.
- `npm run typecheck`: **Hatasız geçti**.
- `npm run build`: **Next.js 15.5.28 üretim derlemesi başarılı** (First Load JS shared: `103 kB`).
- `npm run test:e2e`: **3/3 Playwright E2E testi geçti** (`next start` üzerinde).
- `npx prisma validate` & `prisma migrate status`: 3 migration uygulandı, şema ve indeksler geçerli.

### Lighthouse & Core Web Vitals (Chrome Headless + `next start`)
- `/` (Ana Sayfa): Performance **100**, Accessibility **100**, Best Practices **96**, SEO **100** | FCP `0.7 s`, LCP `0.7 s`, CLS `0`, TBT `40 ms`, Speed Index `0.7 s`.
- `/kulupler` (Canlı PostgreSQL 17): Performance **99**, Accessibility **100**, Best Practices **96**, SEO **100** | FCP `0.6 s`, LCP `0.6 s`, CLS `0`, TBT `110 ms`, Speed Index `0.6 s`.
- `/takvim` (Canlı PostgreSQL 17): Performance **98**, Accessibility **100**, Best Practices **96**, SEO **100** | FCP `0.6 s`, LCP `0.6 s`, CLS `0`, TBT `170 ms`, Speed Index `0.6 s`.
- `/giris`: Performance **92**, Accessibility **93**, Best Practices **96**, SEO **100** | FCP `0.8 s`, LCP `0.8 s`, CLS `0.18`, TBT `50 ms`.

### Canlı PostgreSQL 17.12 Yük ve Sorgu Analizi (`EXPLAIN ANALYZE`)
- `/api/ready`: `200 {"status":"ready","service":"kampus-platform","checks":{"database":"up"}}` — 50 istek / 10 eşzamanlı: `50/50 ok`, `avg=23.7 ms`, `p95=38.6 ms`.
- `/kulupler`: 30 istek / 5 eşzamanlı: `30/30 ok`, `avg=37.6 ms`, `p95=57.9 ms`.
- `Club` aktif liste sorgusu: `Execution Time: 0.077 ms`.
- `Event` yaklaşan etkinlikler sorgusu: `Execution Time: 0.054 ms`.
- `Notification` son bildirimler sorgusu: `Execution Time: 0.034 ms`.

## 4. Yedekleme, Geri Yükleme ve Migration Tatbikatı (PostgreSQL 17.12)
- Ayrıntılı prosedür [DATABASE_MIGRATION_AND_BACKUP.md](file:///c:/Users/Mesu/Desktop/kampus-platform/docs/DATABASE_MIGRATION_AND_BACKUP.md) dokümanında tanımlıdır.
- Yerel PostgreSQL 17.12 üzerinde `prisma migrate deploy` (3 migration), `prisma db seed`, `pg_dump --format=custom --no-owner --no-acl` (`66.8 KB`) ve temiz `kampus_restore_test` veritabanına `pg_restore --no-owner --no-acl` tatbikatı başarıyla doğrulandı (`User=4`, `Club=2`, `Event=2`, `EventVenue=2` ve `Event_venue_time_no_overlap` GiST kısıtı korundu).
