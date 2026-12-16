# ADR-0002: Teknoloji Yığını ve Sürüm Baz Çizgisi Doğrulaması

- **Durum:** Onaylandı
- **Tarih:** 2026-12-16
- **İlgili Faz / Issue:** `FAZ-01`

## Bağlam
`TECH_STACK.md` dosyasında proje başlangıç sürüm matrisi tanımlanmıştır. Faz 1 kapsamında bu sürümlerin 16 Aralık 2026 itibarıyla resmi destek/EOL durumları kontrol edilmiştir.

## Karar
`TECH_STACK.md` içindeki baz çizgisi korunur; yerel geliştirme ortamıyla uyumluluk ve EOL güvenliği için aşağıdaki doğrulama esas alınır:
- **Node.js:** Baz çizgisi `22.16.0 LTS` (Maintenance LTS, EOL: 30 Nisan 2027) olarak korunur; yerel geliştirme ortamındaki `24.16.0` (Maintenance LTS, EOL: 30 Nisan 2028) ile uyumludur (`>=22.16.0 <25`).
- **PostgreSQL:** `17.5` (PostgreSQL 17, 2029 sonuna kadar destekli).
- **Framework ve araçlar:** Next.js `15.3.3`, React `19.1.0`, TypeScript `5.8.3`, Tailwind CSS `4.1.8`, Prisma `6.9.0`, pnpm `10.12.1`, Zod `3.25.x`, Vitest `3.2.3`, Playwright `1.52.0`, ESLint `9.28.0`, Prettier `3.5.3` baz çizgisi korunur.
- **Lockfile:** Faz 3'te proje kurulumu yapılırken yalnızca `pnpm-lock.yaml` commit edilir ve sürümler lockfile ile kilitlenir.

## Değerlendirilen Alternatifler
- **En yeni major sürümlere (Next.js 16, Prisma 7, Zod 4, Vitest 5, ESLint 10) doğrudan geçmek:** Başlangıçta kütüphaneler arası uyumsuzluk riski doğurur. Major geçişler Faz 3 sonrası ihtiyaç halinde ayrı PR + test + ADR ile yapılır.

## Sonuçlar ve Etkiler
- **Olumlu:** Tüm ekip ve CI aynı deterministik sürüm matrisi üzerinde çalışır; EOL olmuş sürüm kullanılmaz.
- **Olumsuz / Riskler:** Baz çizgisi dışındaki major özelliklerden yararlanmak için bilinçli yükseltme ADR'ı gerekir.
