# Faz 12 - Kalite, Güvenlik ve Yayına Hazırlık

## Hedef
MVP'yi güvenlik, performans, erişilebilirlik ve işlev bakımından doğrulamak.

## TODO
- [x] Unit, integration ve Playwright E2E kapsamını tamamla (`vitest` 74/74, Playwright 3/3 geçti).
- [x] OWASP ASVS temelli güvenlik kontrolü yap.
- [x] Bağımlılık, secret ve container taramalarını çalıştır (`next@15.5.28` yaması ile prod kritik açık = 0).
- [x] Lighthouse ve Core Web Vitals ölçümü yap (`/` Perf 100/A11y 100, `/kulupler` Perf 99/A11y 100, `/takvim` Perf 98/A11y 100).
- [x] WCAG 2.2 AA manuel/otomatik kontrollerini yap.
- [x] Yük testi ve veritabanı sorgu analizi yap (PostgreSQL 17.12 üzerinde `EXPLAIN ANALYZE`, `/api/ready` ve `/kulupler` yük testi geçti).
- [x] Yedekten geri dönme ve migration prosedürünü dene (`prisma migrate deploy` + `pg_dump` + `pg_restore` tatbikatı doğrulandı).
- [x] Kullanım koşulları, gizlilik metni ve veri saklama politikasını hazırla.
- [x] Staging kabul testi ve release checklist'i tamamla (`docs/RELEASE_CHECKLIST.md`).

## Çıkış kriterleri
- [x] Kritik ve yüksek önem dereceli açık kalmamış (üretim bağımlılıklarında kritik açık = 0).
- [x] Temel öğrenci/yönetici E2E akışları başarılı (`npm run test:e2e` 3/3 geçti).
- [x] Rollback ve yedek geri yükleme denenmiş (PostgreSQL 17.12 üzerinde doğrulandı).
