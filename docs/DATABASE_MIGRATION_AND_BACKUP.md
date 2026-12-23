# Veritabanı Migration, Yedekleme ve Rollback Stratejisi

Bu doküman, Faz 4 kapsamında oluşturulan PostgreSQL `17.5` + Prisma `6.9.0` veri katmanının güvenli migration, yedekleme ve geri alma (*rollback*) ilkelerini tanımlar.

---

## 1. Şema ve Bütünlük Kuralları

- **Zaman dilimi:** Tüm `DateTime` alanları veritabanında **UTC** saklanır (`Europe/Istanbul` dönüşümü yalnızca sunum katmanında yapılır).
- **Mekan Çakışma Koruması (`Event_venue_time_no_overlap`):** `btree_gist` uzantısı ile `Event` tablosunda `venueId` ve `tsrange("startsAt", "endsAt", '[)')` üzerinde `EXCLUDE USING gist` kısıtı tanımlıdır. İptal edilmemiş (`status <> 'CANCELLED'`) ve koordinatör istisnası (`conflictOverrideById IS NULL`) bulunmayan etkinliklerin aynı mekanda zaman kesişimi veritabanı düzeyinde engellenir.
- **Check Kısıtları:**
  - `Event_time_order_chk`: `"endsAt" > "startsAt"`
  - `Event_capacity_positive_chk` ve `EventVenue_capacity_positive_chk`: kapasite `NULL` veya `> 0`
  - `Event_conflict_override_reason_chk`: çakışma istisnası varsa boş olmayan gerekçe zorunlu
  - `SurveyResponse_rating_range_chk`: `rating` değeri `1..5` aralığında
- **Kısmi Tekil İndeks (`MembershipApplication_club_user_pending_key`):** Aynı kullanıcının aynı kulübe aynı anda birden fazla `PENDING` başvurusu olması veritabanı düzeyinde engellenir.

---

## 2. Migration Akışı

1. **Yerel Geliştirme:**
   - Veritabanını başlatın: `docker compose up -d`
   - Şema değişikliği sonrası migration üretin: `pnpm db:migrate:dev -- --name <aciklayici_ad>`
   - Prisma Client güncelleyin: `pnpm db:generate`
   - Örnek veriyi yükleyin: `pnpm db:seed`
2. **Staging ve Production:**
   - Uygulama başlatılmadan veya dağıtım adımında yalnızca `pnpm db:migrate:deploy` çalıştırılır (`prisma migrate dev` **asla** production'da kullanılmaz).
   - Migration dosyaları (`prisma/migrations/`) düzenlenmez; değişiklik gerekiyorsa yeni bir migration eklenir.
   - `prisma migrate deploy` öncesi `pnpm db:migrate:deploy` adımı onaylı dağıtım penceresinde ve otomatik yedekleme sonrasında yürütülür.

---

## 3. Yedekleme (Backup) Stratejisi

- **Production / Managed PostgreSQL:**
  - Günlük otomatik tam yedekleme + sürekli WAL (*Point-in-Time Recovery / PITR*) etkinleştirilir.
  - Yedek saklama süresi en az 30 gün olarak tutulur ve yedekler şifreli olarak farklı bir bölgede/depolama alanında saklanır.
- **Migration Öncesi Anlık Yedek (*Pre-Migration Snapshot*):**
  - Şema değişikliği içeren her production dağıtımından hemen önce manuel veya CI/CD adımıyla mantıksal/anlık yedek alınır:
    ```bash
    pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" -f "backup_$(date -u +%Y%m%dT%H%M%SZ).dump"
    ```
- **Geri Yükleme Testi:**
  - Yedeklerin çalışabilirliği düzenli aralıklarla staging ortamında `pg_restore` ile doğrulanır (yedeklenmiş ama geri yüklenmemiş yedek doğrulanmış sayılmaz).

---

## 4. Migration Rollback Yaklaşımı

Prisma `migrate` doğrudan otomatik `down.sql` üretmez; bu nedenle iki katmanlı geri alma stratejisi uygulanır:

### A. Tercih Edilen Yöntem: İleriye Dönük Düzeltme (*Forward-Fix*)
- Veri kaybı yaratmayan hatalı bir migration tespit edildiğinde, eski migration dosyasını silmek yerine hatayı düzelten **yeni bir migration** oluşturulur ve `pnpm db:migrate:deploy` ile uygulanır.
- Büyük veri dönüşümlerinde **Expand-and-Contract** deseni izlenir (önce yeni kolon/tablo ekle, kodu güncelle, eski kolonu sonraki sürümde kaldır).

### B. Başarısız veya Yıkıcı Migration Geri Alma
1. Uygulama trafiğini durdurun veya bakım moduna alın.
2. Başarısız olan migration kaydını işaretleyin:
   ```bash
   pnpm exec prisma migrate resolve --rolled-back "<migration_klasor_adi>"
   ```
3. Yıkıcı DDL (`DROP COLUMN`, `DROP TABLE`, veri dönüşümü) çalıştıysa migration öncesi alınan yedeği geri yükleyin:
   ```bash
   pg_restore --clean --if-exists --no-owner --no-acl -d "$DATABASE_URL" "backup_<timestamp>.dump"
   ```
4. Uygulamayı önceki kararlı sürüme (*release tag*) döndürün ve `/api/health` ile veri bütünlüğünü doğrulayın.
