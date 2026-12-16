# Teknoloji ve Sürüm Baz Çizgisi

Sürümler başlangıçta açıkça sabitlenmiştir. Güvenlik yamaları kontrollü olarak güncellenir; `^` veya `~` aralıkları yerine lockfile kullanılır. Yeni major sürüme geçiş PR + test + ADR gerektirir.

| Katman | Teknoloji | Sürüm / karar |
|---|---|---|
| Runtime | Node.js | 22.16.0 LTS baz çizgisi |
| Package manager | pnpm | 10.12.1 |
| Dil | TypeScript | 5.8.3 |
| Web framework | Next.js | 15.3.3 |
| UI runtime | React / React DOM | 19.1.0 |
| CSS | Tailwind CSS | 4.1.8 |
| UI primitives | Radix UI | paket bazında lockfile ile sabitle |
| Form | React Hook Form | 7.56.4 |
| Şema doğrulama | Zod | 3.25. Alt sürüm lockfile ile |
| ORM | Prisma | 6.9.0 |
| Veritabanı | PostgreSQL | 17.5 |
| Kimlik | Auth.js | Next.js uyumlu kararlı sürüm, lockfile ile |
| Test | Vitest | 3.2.3 |
| E2E | Playwright | 1.52.0 |
| Lint | ESLint | 9.28.0 |
| Format | Prettier | 3.5.3 |
| CI | GitHub Actions | güncel kararlı action major'ları SHA pin ile |
| Container | Docker | Compose Specification |

## Sürüm yönetimi
1. İlk kurulumda sürüm matrisi resmi kaynaklardan doğrulanır.
2. `pnpm-lock.yaml` ve `package-lock` değil, yalnızca pnpm lockfile commit edilir.
3. CI'da `pnpm install --frozen-lockfile` kullanılır.
4. Patch/minor güncellemeleri haftalık Dependabot PR'larıyla; major güncellemeler ADR ile alınır.
5. EOL olmuş runtime veya framework sürümüne geçilmez. Bu dosya başlangıç baz çizgisidir, güncelleme politikası sürüm numarasından üstündür.

## Ortamlar
- Local: Docker Compose PostgreSQL + yerel Next.js.
- Test: CI ephemeral DB.
- Staging: production benzeri, sahte/anonim veri.
- Production: TLS, yönetilen PostgreSQL, yedekleme ve alarm.
