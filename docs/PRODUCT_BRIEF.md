# Ürün Tanımı

## Problem tanımı
Kulüp bilgileri, etkinlik duyuruları, üyelik başvuruları, toplantı kararları ve görevler farklı kanallarda tutulduğu için öğrenciler güncel bilgiye ulaşmakta zorlanır. Yöneticiler manuel iş yapar; kulüpler arası koordinasyon zayıfladığında etkinlikler çakışır.

## Çözüm mimarisi
Tek web platformu; öğrenci alanı, kulüp yönetim paneli ve üniversite koordinatör ekranlarını birleştirir. Next.js web/API katmanı, Auth.js kimlik, Prisma ORM, PostgreSQL veri tabanı, uygulama içi/e-posta bildirimleri ve S3 uyumlu dosya depolama kullanılır. Doğrulama ve yetkilendirme sunucuda yapılır. Etkinlikler UTC saklanır, Europe/Istanbul gösterilir; çakışma kontrolü transaction ve veritabanı bütünlüğüyle sunucuda uygulanır.

Temel alanlar: User, University, Club, ClubMembership, MembershipApplication, Event, Venue, Meeting, Decision, Task, Notification, Survey, SurveyResponse, AuditLog.

## Hedef kitle
- Öğrenciler: kulüp keşfi, üyelik, etkinlik ve geri bildirim.
- Kulüp başkanları/yönetimleri: üye, etkinlik, toplantı, görev ve duyuru yönetimi.
- SKS/öğrenci işleri/koordinatörler: kampüs koordinasyonu ve denetim.
- Sistem yöneticileri: operasyon ve güvenlik.

## Kazanımlar
Tek noktadan güncel bilgi; daha az manuel iş; etkinlik çakışmalarının erken tespiti; ölçülebilir geri bildirim; toplantı kararları ve görevlerde kurumsal hafıza; güvenli ve izlenebilir yönetim.

## MVP
Kayıt/giriş, roller, kulüp profili, üyelik başvurusu, etkinlik ve ortak takvim, çakışma uyarısı, duyurular, görev/toplantı kararları, uygulama içi bildirim, anket ve temel admin ekranı. Native mobil, ödeme, canlı sohbet ve gelişmiş analitik MVP dışıdır.
