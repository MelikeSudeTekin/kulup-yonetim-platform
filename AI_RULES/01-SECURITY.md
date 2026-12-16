# Security Rules

- OWASP ASVS 5.0.0 ilkelerini hedefle; OWASP Top 10 risklerini PR kontrol listesine dahil et.
- Yetkilendirmeyi her API/server action içinde sunucu tarafında doğrula; UI gizlemek güvenlik değildir.
- Varsayılan erişim reddi; rol + kaynak sahipliği kontrolü (RBAC/ownership).
- Parolaları Auth.js/kimlik sağlayıcısına bırak; özel parola kriptografisi yazma.
- Girdi doğrulama Zod ile server boundary'de yapılır; output encoding ve güvenli sorgu kullan.
- SQL string birleştirme yok; Prisma parametreli sorguları kullan.
- CSRF, XSS, SSRF, IDOR, açık yönlendirme ve rate limit kontrollerini değerlendir.
- Cookie: HttpOnly, Secure (prod), SameSite uygun ayar; TLS zorunlu.
- Secret yalnızca ortam değişkeni/secret manager; `.env` commit edilmez.
- Dosya yükleme: allowlist MIME/uzantı, boyut limiti, rastgele ad, zararlı içerik tarama stratejisi.
- Audit log'da hassas veri ve token tutma; erişimler ve yönetim işlemleri izlenebilir olsun.
- Bağımlılık taraması, Dependabot ve secret scanning etkinleştir.
- Güvenlik açığı bulunduğunda önce etkiyi sınırla, sonra düzelt; exploit ayrıntılarını gereksiz yere yayma.
