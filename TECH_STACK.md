# Teknoloji Baz Çizgisi

Exact sürüm + pnpm lockfile ilkesi uygulanır. Başlamadan önce resmi kaynaklardan doğrulayın; major yükseltme PR, test ve ADR gerektirir.

| Katman | Teknoloji | Sürüm |
|---|---|---|
| Runtime | Node.js | 22.16.0 LTS |
| Paket yöneticisi | pnpm | 10.12.1 |
| Dil | TypeScript | 5.8.3 |
| Framework | Next.js | 15.3.3 |
| UI | React / React DOM | 19.1.0 |
| CSS | Tailwind CSS | 4.1.8 |
| ORM | Prisma | 6.9.0 |
| DB | PostgreSQL | 17.5 |
| Kimlik | Auth.js | uyumlu kararlı sürüm, lockfile ile sabitle |
| Form | React Hook Form | 7.56.4 |
| Şema | Zod | 3.25.x, patch lockfile ile sabitle |
| Unit | Vitest | 3.2.3 |
| E2E | Playwright | 1.52.0 |
| Lint | ESLint | 9.28.0 |
| Format | Prettier | 3.5.3 |

CI frozen lockfile kullanır. Local/test/staging/production ayrılır. Patch/minor kontrollü güncellenir; major sürümler ADR ile alınır.
