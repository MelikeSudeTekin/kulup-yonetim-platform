# Security Rules

- OWASP ASVS 5.0.0 ve OWASP Top 10 yaklaşımını uygula.
- Varsayılan ret; RBAC + kaynak sahipliği her API/server action içinde sunucuda doğrulanır.
- UI'da buton gizlemek yetkilendirme değildir; IDOR testleri yaz.
- Zod ile server boundary doğrulaması; parametreli Prisma sorguları kullan.
- CSRF, XSS, SSRF, open redirect ve rate limit risklerini kontrol et.
- Cookie HttpOnly, prod ortamında Secure ve uygun SameSite; TLS zorunlu.
- Secret yalnız env/secret manager; .env commit edilmez.
- Dosya yüklemede MIME/uzantı allowlist, boyut sınırı ve rastgele ad.
- Audit log token/hassas veri içermez; admin işlemleri izlenir.
- Dependabot, secret scanning ve dependency review etkin olmalı.
