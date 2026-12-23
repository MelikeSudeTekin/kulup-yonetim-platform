# Kalite, Güvenlik (OWASP ASVS) ve Sürüm Kontrol Listesi

Bu doküman Faz 12 doğrulamalarının özetini ve canlı/staging geçiş öncesi kontrol listesini içerir.

## 1. OWASP ASVS 5.0.0 Temelli Güvenlik Kontrolleri
- **Kimlik ve Oturum:** Auth.js v5 JWT oturumu (`HttpOnly`, `SameSite=Lax`, prod'da `Secure`), bcrypt (12 round) parola hashleme, SHA-256 tek kullanımlık sıfırlama token'ı.
- **Yetkilendirme (Varsayılan Ret / IDOR):** Tüm API sınırlarında sunucu tarafı `requireAuth`, `requireRole`, `requireClubManager`, `requireSelfOrAdmin` ve kaynak-kulüp sahipliği doğrulaması.
- **Girdi Doğrulama ve Çıktı Güvenliği:** Tüm API gövdeleri Zod şemalarıyla doğrulanır; Prisma parametreli sorgular kullanılır; medya URL'leri `http`/`https`/`/` allowlist ile kısıtlanır.
- **Hız Sınırı ve Denetim:** Kayıt, giriş ve parola sıfırlama uçlarında rate limit; hassas alan maskelemeli `AuditLog`.
- **Güvenlik Başlıkları (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `poweredByHeader: false`.

## 2. Bağımlılık Taraması (`pnpm audit`)
- Çalıştırılan komut: `corepack pnpm audit --audit-level=high`
- Tespit edilen güvenlik yaması gereksinimleri (production yayını öncesi Dependabot/patch PR ile yükseltilmelidir):
  - `next`: `15.3.3` -> `>=15.3.6` (önerilen güvenlik yaması)
  - `vitest`: `3.2.3` -> `>=3.2.6` (devDependency)
  - `@tailwindcss/oxide` alt bağımlılığı `tar` için üst sürüm kontrolü.

## 3. Yedekleme, Geri Yükleme ve Migration Prosedürü
- Ayrıntılı prosedür [DATABASE_MIGRATION_AND_BACKUP.md](file:///c:/Users/Mesu/Desktop/kampus-platform/docs/DATABASE_MIGRATION_AND_BACKUP.md) dokümanında tanımlıdır (`pg_dump` / `pg_restore` ve `prisma migrate deploy`).

## 4. Staging & Yayın Öncesi Operasyonel Kontroller (Canlı Ortamda Çalıştırılacak)
- [ ] Staging PostgreSQL üzerinde `prisma migrate deploy` ve `pg_restore` tatbikatı.
- [ ] Staging URL üzerinde `pnpm test:e2e` (Playwright) tam koşusu.
- [ ] Staging URL üzerinde Lighthouse / Core Web Vitals ve WCAG 2.2 AA tarayıcı denetimi.
- [ ] Bağımlılık güvenlik yamalarının (`next >= 15.3.6`) uygulanması.
