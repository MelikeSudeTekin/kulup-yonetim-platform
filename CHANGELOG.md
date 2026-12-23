# Sürüm Notları (Changelog)

## [0.1.0] - 2026-12-23 (MVP)

### Eklenen Özellikler
- **Kimlik ve Yetkilendirme (Faz 5):** Auth.js v5 JWT oturumu, kayıt, giriş, çıkış, tek kullanımlık parola sıfırlama, RBAC + kulüp sahipliği politikaları, hız sınırı ve hassas alan maskelemeli `AuditLog`.
- **Kulüp Profilleri ve Üyelik (Faz 6):** Kulüp dizini (`/kulupler`), arama/kategori/sıralama, kulüp tanıtım sayfası (`/kulupler/[slug]`), öğrenci üyelik başvurusu ve geri çekme, yönetici onay/red, üye rolü/unvanı güncelleme ve üyelikten ayrılma (`/yonetim/[clubId]`).
- **Etkinlikler, Ortak Takvim ve Çakışma Kontrolü (Faz 7):** UTC depolama + `Europe/Istanbul` gösterimi, ortak takvim (`/takvim`), Seviye 1 mekan çakışma engeli + alternatif saat/mekân önerisi, Seviye 2 kampüs geneli uyarı, koordinatör istisna onayı ve etkinlik RSVP (`/etkinlikler/[id]`).
- **Duyurular ve Bildirimler (Faz 8):** Hedef kitle bazlı kulüp duyuruları (`/yonetim/[clubId]/duyurular`), uygulama içi bildirim kutusu (`/bildirimler`), okundu/okunmadı, kullanıcı bildirim tercihleri, `dedupeKey` ile idempotency ve sınırlı e-posta kuyruğu adaptörü.
- **Toplantılar, Kararlar ve Görevler (Faz 9):** Toplantı ve karar kayıtları (`/yonetim/[clubId]/toplantilar`), aktif kulüp üyelerine görev atama ve durum takibi (`/yonetim/[clubId]/gorevler`).
- **Anketler ve Geri Bildirim (Faz 10):** Etkinlik sonrası anket yayınlama (`/yonetim/[clubId]/anketler`), anonim yanıt desteği (`/etkinlikler/[id]/anket`) ve toplulaştırılmış sonuç özetleri.
- **Yönetim ve Gözlemlenebilirlik (Faz 11):** SKS Koordinatör paneli (`/koordinator`), Sistem Yöneticisi paneli (`/admin`), yapılandırılmış JSON loglama, `/api/health` ve `/api/ready` uçları, operasyonel metrikler ve `AuditLog` saklama politikası.
- **Kalite ve Güvenlik (Faz 12):** Güvenlik başlıkları (`next.config.ts`), kullanım koşulları (`/kullanim-kosullari`), gizlilik politikası (`/gizlilik`), Playwright E2E çekirdek senaryoları (`e2e/core-flows.spec.ts`) ve sürüm kontrol listesi (`docs/RELEASE_CHECKLIST.md`).
