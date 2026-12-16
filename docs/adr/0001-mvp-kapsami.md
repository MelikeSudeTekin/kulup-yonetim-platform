# ADR-0001: MVP Kapsamı ve Kapsam Dışı Sınırları

- **Durum:** Onaylandı
- **Tarih:** 2026-12-16
- **İlgili Faz / Issue:** `FAZ-01`

## Bağlam
Üniversite kulüpleri ve öğrenciler için geliştirilecek platformda ilk sürümün (MVP) zamanında, güvenli ve test edilebilir biçimde teslim edilebilmesi için kapsam sınırlarının netleştirilmesi gerekmektedir.

## Karar
`docs/PRODUCT_BRIEF.md` bölüm 5'te tanımlanan MVP kapsamı ilk sürüm için sabitlenmiştir:
- **MVP içinde:** kayıt/giriş, rol tabanlı erişim, kulüp profili, üyelik başvurusu ve üye yönetimi, etkinlik CRUD, ortak takvim, temel çakışma uyarısı (sunucu tarafı transaction/kısıt doğrulamalı), duyurular, toplantı kararları ve görevler, uygulama içi bildirimler, etkinlik sonrası anket/geri bildirim, yönetim ekranı.
- **MVP dışında (sonraki faz/karar):** native mobil uygulama, ödeme/abonelik altyapısı, gelişmiş analitik panoları, çoklu üniversite SaaS faturalama, canlı sohbet, gelişmiş öneri motoru.

## Değerlendirilen Alternatifler
- **Tüm özellikleri tek sürümde geliştirme:** Teslim süresini uzatır ve çekirdek akışların (kimlik, üyelik, çakışma kontrolü) kalitesini riske atar.
- **Yalnızca kulüp tanıtım + duyuru MVP'si:** Toplantı kararları, görevler ve çakışma önleme gibi ana değer önerilerini eksik bırakır.

## Sonuçlar ve Etkiler
- **Olumlu:** Faz 2–12 arasındaki tüm geliştirmeler net bir ürün sınırına oturur; kapsam kayması önlenir.
- **Olumsuz / Riskler:** Paydaşlardan gelecek yeni özellik talepleri MVP dışına alınmalı veya ayrı bir ADR ile kapsam değişikliği olarak onaylanmalıdır.
