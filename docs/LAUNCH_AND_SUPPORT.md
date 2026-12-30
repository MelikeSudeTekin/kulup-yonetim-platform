# Canlıya Geçiş, Pilot, Destek ve İlk 30 Gün İyileştirme Planı

## 1. Production Ortamı ve TLS Kontrolü
- Üretim kapsayıcı ve TLS reverse proxy yapılandırması [Dockerfile](file:///c:/Users/Mesu/Desktop/kampus-platform/Dockerfile), [docker-compose.prod.yml](file:///c:/Users/Mesu/Desktop/kampus-platform/docker-compose.prod.yml), [Caddyfile](file:///c:/Users/Mesu/Desktop/kampus-platform/Caddyfile) ve [.env.production.example](file:///c:/Users/Mesu/Desktop/kampus-platform/.env.production.example) dosyalarıyla hazırdır.
- Caddy otomatik HTTPS/TLS 1.2+ ve HSTS başlıklarını yönetir (`AUTH_URL` ve `NEXT_PUBLIC_APP_URL` `https://` olmalıdır).
- `AUTH_SECRET` en az 32 bayt rastgele değer olarak secret manager / `.env.production` üzerinden atanır; `.env*` dosyaları repoya eklenmez.
- Veritabanı geçişi için `pnpm db:migrate:deploy` çalıştırılır ve `/api/ready` (`200 ready`) doğrulanır.

## 2. İlk Yönetici ve Kulüp Verilerinin Güvenli İçe Aktarımı
- Üretim ortamında demo şifreleri veya sahte öğrenci verileri kullanılmaz.
- İlk `ADMIN`, `COORDINATOR` ve opsiyonel `BOOTSTRAP_DATA_FILE` (mekan + kulüp JSON) içe aktarımı `pnpm db:bootstrap` ([bootstrap-admin.ts](file:///c:/Users/Mesu/Desktop/kampus-platform/prisma/bootstrap-admin.ts)) ile çalıştırılır.
- Parolası olmayan hesaplar için 1 saatlik tek kullanımlık `/sifre-sifirla?token=...` bağlantısı üretilir; sonrasında `/hesap-kurtarma` akışı kullanılır.

## 3. Kademeli Pilot Yayılım Planı
1. **Aşama 1 (Hafta 1):** SKS Koordinatörü + 2–3 pilot kulüp yöneticisi ile mekan çakışması, başvuru onayı ve duyuru akışlarının doğrulanması.
2. **Aşama 2 (Hafta 2):** Pilot kulüplerin aktif üyeleriyle etkinlik RSVP, toplantı/görev ve anket akışlarının açılması.
3. **Aşama 3 (Hafta 3–4):** Üniversite geneli öğrencilere duyuru ve açılış.

## 4. İzleme, Destek ve Geri Dönüş (Rollback)
- **İzleme:** `/api/health`, `/api/ready`, yapılandırılmış JSON logları ve `/admin` üzerindeki operasyonel alarm sayaçları (`auth_login_failed`, `rate_limit_triggered`, `event_conflict_blocked`, `api_5xx_error`).
- **Destek Süreci:** Kullanıcı geri bildirimleri ve hata bildirimleri `.github/ISSUE_TEMPLATE/bug_report.md` ve `feature_request.md` şablonlarıyla GitHub Issue'ya dönüştürülür.
- **Geri Dönüş (Rollback):** Uygulama sürümü önceki kararlı container/tag'e döndürülür; şema geri dönüşü için [DATABASE_MIGRATION_AND_BACKUP.md](file:///c:/Users/Mesu/Desktop/kampus-platform/docs/DATABASE_MIGRATION_AND_BACKUP.md) uygulanır.

## 5. İlk 30 Gün İyileştirme Backlog'u (Öncelik Sırasıyla)
1. **P0:** `next` (`>=15.3.6`) ve `vitest` (`>=3.2.6`) güvenlik yamalarının uygulanması *(Tamamlandı: `next@15.5.28`, `vitest@3.2.6`)*.
2. **P1:** Redis tabanlı dağıtık rate limit ve kalıcı e-posta gönderim worker'ı (SMTP/Resend adaptörü).
3. **P1:** Canlı staging/production ortamında Playwright E2E, Lighthouse/CWV ve `pg_restore` tatbikatlarının CI/CD otomasyonu.
4. **P2:** Takvim `.ics` dışa aktarma ve kulüp etkinlik katılım istatistikleri.
