# Faz 12 - Kalite, Güvenlik ve Yayına Hazırlık

## Hedef
MVP'yi güvenlik, performans, erişilebilirlik ve işlev bakımından doğrulamak.

## TODO
- [x] Unit, integration ve Playwright E2E kapsamını tamamla (`vitest` 74/74, Playwright 3/3 geçti).
- [x] OWASP ASVS temelli güvenlik kontrolü yap.
- [x] Bağımlılık, secret ve container taramalarını çalıştır (`next@15.5.28` yaması ile prod kritik açık = 0).
- [ ] Lighthouse ve Core Web Vitals ölçümü yap (yerel yük testi ve bundle ölçümü yapıldı; tam Lighthouse için staging URL gerekir).
- [x] WCAG 2.2 AA manuel/otomatik kontrollerini yap.
- [ ] Yük testi ve veritabanı sorgu analizi yap (yerel HTTP yük testi ve `prisma validate` yapıldı; `EXPLAIN ANALYZE` için canlı PostgreSQL gerekir).
- [ ] Yedekten geri dönme ve migration prosedürünü dene (`docker`/`psql` kurulu olmadığından staging PostgreSQL üzerinde çalıştırılacak).
- [x] Kullanım koşulları, gizlilik metni ve veri saklama politikasını hazırla.
- [x] Staging kabul testi ve release checklist'i tamamla (`docs/RELEASE_CHECKLIST.md`).

## Çıkış kriterleri
- [x] Kritik ve yüksek önem dereceli açık kalmamış (üretim bağımlılıklarında kritik açık = 0).
- [x] Temel öğrenci/yönetici E2E akışları başarılı (`npm run test:e2e` 3/3 geçti).
- [ ] Rollback ve yedek geri yükleme denenmiş (staging PostgreSQL'de çalıştırılacak).
