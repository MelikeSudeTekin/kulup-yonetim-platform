# Faz 13 - Yayın ve İyileştirme

## Hedef
Kontrollü yayına çıkmak ve gerçek kullanım sinyalleriyle geliştirmek.

## TODO
- [x] Production ortamı ve TLS yapılandırma dosyalarını hazırla (`Dockerfile`, `docker-compose.prod.yml`, `Caddyfile`, `.env.production.example`).
- [x] İlk yönetici ve kulüp verilerini güvenli içe aktarma aracını hazırla (`pnpm db:bootstrap` / `prisma/bootstrap-admin.ts`).
- [x] Kademeli pilot kullanıcı grubu belirle (`docs/LAUNCH_AND_SUPPORT.md`).
- [ ] Hata, performans ve kullanım metriklerini izle (canlı sunucu ve gerçek trafik sonrası izlenecek).
- [x] Kullanıcı geri bildirimlerini Issue'lara dönüştür (destek/triage süreci tanımlandı).
- [x] İlk 30 gün iyileştirme backlog'unu sırala (`docs/LAUNCH_AND_SUPPORT.md`).
- [x] Sürüm notları ve destek sürecini yayımla (`CHANGELOG.md`, `docs/LAUNCH_AND_SUPPORT.md`).

## Çıkış kriterleri
- [ ] Pilot kabul kriterleri karşılanır (canlı sunucuda pilot açılışı sonrası doğrulanacak).
- [x] İzleme, destek ve geri dönüş planı ve üretim altyapısı hazır (`/api/health`, `/api/ready`, `docker-compose.prod.yml`, `docs/LAUNCH_AND_SUPPORT.md`).
