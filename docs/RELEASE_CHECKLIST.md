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
- Yerel eşzamanlı yük ölçümü (`n=50`, 10 eşzamanlı): `/` `avg=261.8ms`, `p95=516.5ms`; `/api/health` `avg=35.8ms`, `p95=76.8ms`.
- `npx prisma validate`: Şema ve indeksler geçerli.

## 4. Yedekleme, Geri Yükleme ve Migration Prosedürü
- Ayrıntılı prosedür [DATABASE_MIGRATION_AND_BACKUP.md](file:///c:/Users/Mesu/Desktop/kampus-platform/docs/DATABASE_MIGRATION_AND_BACKUP.md) dokümanında tanımlıdır (`pg_dump` / `pg_restore` ve `prisma migrate deploy`).

## 5. Staging & Yayın Öncesi Operasyonel Kontroller (Canlı/Staging Sunucuda Çalıştırılacak)
- [ ] Staging PostgreSQL üzerinde `prisma migrate deploy`, `EXPLAIN ANALYZE` ve `pg_restore` tatbikatı (yerel makinede `docker`/`psql` kurulu değil).
- [ ] Staging URL üzerinde Lighthouse / Core Web Vitals tarayıcı raporu.
