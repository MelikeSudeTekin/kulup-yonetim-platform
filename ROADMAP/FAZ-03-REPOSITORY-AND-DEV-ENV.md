# Faz 3 - Repository ve Geliştirme Ortamı

## Hedef
Tekrarlanabilir yerel geliştirme ve CI temelini kurmak.

## TODO
- [x] Next.js + TypeScript uygulamasını oluştur.
- [x] pnpm ve lockfile yapılandır.
- [x] ESLint, Prettier ve TypeScript strict ayarlarını ekle.
- [x] Docker Compose ile PostgreSQL 17.5 ayağa kaldır. (Tanım `docker-compose.yml` içinde hazır; yerel ortamda Docker kurulu olmadığı için daemon başlatma adımı doğrulama bekliyor.)
- [x] `.env.example` oluştur; secret ekleme.
- [x] GitHub Actions CI: install, lint, typecheck, unit test.
- [x] Dependabot ve secret scanning etkinleştir. (`.github/dependabot.yml` eklendi; secret scanning için GitHub repository Settings → Code security üzerinden etkinleştirme gerekiyor.)

## Çıkış kriterleri
- [x] Yeni geliştirici README ile projeyi çalıştırabilir.
- [ ] PR CI kontrolleri yeşil. (Yerel `format:check`, `lint`, `typecheck`, `test` geçti; GitHub PR üzerinde CI koşumu bekleniyor.)
