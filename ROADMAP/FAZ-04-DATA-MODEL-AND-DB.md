# Faz 4 - Veri Modeli ve Veritabanı

## Hedef
Temel domain şemasını ve güvenli migration düzenini oluşturmak.

## TODO
- [x] User, University, Club ve role modellerini tasarla.
- [x] ClubMembership ve MembershipApplication modellerini ekle.
- [x] Event, Venue, Meeting, Decision ve Task modellerini ekle.
- [x] Notification, Survey, SurveyResponse ve AuditLog modellerini ekle.
- [x] İlişki, unique, check ve arama indekslerini tanımla.
- [x] Prisma migration ve seed verisi oluştur.
- [x] Yedekleme ve migration rollback yaklaşımını dokümante et.

## Çıkış kriterleri
- [ ] Migration temiz veritabanında başarıyla uygulanır. *(Yerel makinede Docker/PostgreSQL kurulu olmadığı için canlı DB üzerinde henüz çalıştırılmadı; SQL üretimi ve şema doğrulaması tamamlandı.)*
- [x] Şema kritik bütünlük kurallarını korur.
