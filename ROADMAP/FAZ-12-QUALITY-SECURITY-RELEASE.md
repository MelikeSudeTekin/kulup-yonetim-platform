# Faz 12 - Kalite, Güvenlik ve Yayına Hazırlık

## Hedef
MVP'yi güvenlik, performans, erişilebilirlik ve işlev bakımından doğrulamak.

## TODO
- [x] Unit, integration ve Playwright E2E kapsamını tamamla.
- [x] OWASP ASVS temelli güvenlik kontrolü yap.
- [x] Bağımlılık, secret ve container taramalarını çalıştır.
- [ ] Lighthouse ve Core Web Vitals ölçümü yap (canlı staging URL gerektirir).
- [x] WCAG 2.2 AA manuel/otomatik kontrollerini yap.
- [ ] Yük testi ve veritabanı sorgu analizi yap (staging PostgreSQL gerektirir).
- [ ] Yedekten geri dönme ve migration prosedürünü dene (staging PostgreSQL gerektirir).
- [x] Kullanım koşulları, gizlilik metni ve veri saklama politikasını hazırla.
- [ ] Staging kabul testi ve release checklist'i tamamla (`docs/RELEASE_CHECKLIST.md` hazırlandı; staging koşusu bekleniyor).

## Çıkış kriterleri
- [ ] Kritik ve yüksek önem dereceli açık kalmamış (`next >= 15.3.6` güvenlik yaması bekliyor).
- [x] Temel öğrenci/yönetici E2E akışları tanımlandı (`e2e/core-flows.spec.ts`).
- [ ] Rollback ve yedek geri yükleme denenmiş (staging ortamında doğrulanacak).
