# Gözlemlenebilirlik, Metrikler ve Denetim İzi Saklama Politikası

## 1. Sağlık ve Hazırlık Uç Noktaları
- `GET /api/health`: Uygulama sürecinin ayakta olduğunu doğrulayan hafif liveness ucu (`200 OK`).
- `GET /api/ready`: Veritabanı bağlantısını (`SELECT 1`) doğrulayan readiness ucu (`200 OK` / `503 Service Unavailable`).

## 2. Yapılandırılmış Loglama
- `src/lib/observability/logger.ts` üzerinden JSON formatında (`timestamp`, `level`, `service`, `event`, `requestId`) log üretilir.
- `password`, `passwordHash`, `token`, `secret`, `authorization`, `cookie` gibi hassas alanlar loglanmadan önce `[REDACTED]` olarak maskelenir.

## 3. Kritik İş Akışı Metrikleri ve Alarmlar
`src/lib/observability/metrics.ts` içinde tanımlı eşikler:
- `auth_login_failed >= 20`: Olası kaba kuvvet (brute-force) giriş denemesi uyarısı.
- `rate_limit_triggered >= 15`: Hız sınırı tetiklenme yoğunluğu uyarısı.
- `event_conflict_blocked >= 10`: Yoğun mekân çakışması bildirimi.
- `api_5xx_error >= 5`: Sunucu hatası artışı alarmı.

## 4. AuditLog Erişimi ve Saklama Süresi
- **Erişim:** `GET /api/admin/audit-logs` yalnızca `ADMIN` ve `COORDINATOR` (kendi üniversitesiyle sınırlı) rollerine açıktır; diğer tüm roller `403 Forbidden` alır.
- **Saklama Süresi:** `AUDIT_LOG_RETENTION_DAYS = 730` (2 yıl). Süresi dolan kayıtlar arşivleme/temizleme politikasına tabidir.
