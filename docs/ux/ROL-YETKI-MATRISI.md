# Rol ve Yetki Matrisi (RBAC & Sahiplik)

Bu doküman, Kampüs Etkileşim ve Kulüp Yönetim Platformu MVP kapsamındaki kullanıcı rollerini, varsayılan erişim reddi (*deny-by-default*) ilkesini ve sunucu tarafında uygulanacak rol + kaynak sahipliği (*ownership*) kurallarını tanımlar.

> **Güvenlik İlkesi (`AI_RULES/01-SECURITY.md`):** Yetkilendirme her API route handler ve server action içinde sunucu tarafında doğrulanır. Arayüzde bir butonun gizlenmesi güvenlik kontrolü değildir.

---

## 1. Roller ve Kapsamları

| Rol Kodu | Türkçe Adı | Kapsam | Açıklama |
|---|---|---|---|
| `GUEST` | Ziyaretçi | Genel (Oturumsuz) | Yalnızca herkese açık giriş/kayıt sayfalarını ve izin verilen tanıtım vitrinini görür. |
| `STUDENT` | Öğrenci | Üniversite geneli | Kulüpleri keşfeder, üyelik başvurusu yapar, etkinliklere katılır/takip eder, anket doldurur. |
| `CLUB_MEMBER` | Kulüp Üyesi | Üyesi olduğu kulüp | `STUDENT` yetkilerine ek olarak üyesi olduğu kulübün üyelere özel duyuru, toplantı özeti ve kendisine atanan görevleri görür. |
| `CLUB_MANAGER` | Kulüp Yöneticisi | Yönettiği kulüp(ler) | Başkan / yönetim kurulu üyesi. Yalnızca yetkili olduğu kulübün profili, üyelik başvuruları, etkinlikleri, toplantı kararları, görevleri ve anketlerini yönetir. |
| `COORDINATOR` | Üniversite Koordinatörü | Üniversite geneli (SKS) | Tüm kulüpleri ve ortak takvimi salt okunur veya onay/denetim kapsamında görür; kulüp açılış/kapanış onayı, çakışma istisnası ve genel duyuru yetkisine sahiptir. |
| `ADMIN` | Sistem Yöneticisi | Platform geneli | Kullanıcı/rol yönetimi, üniversite/mekan tanımları, sistem ayarları ve denetim kayıtlarına (*AuditLog*) erişir. |

> **Çoklu Rol / Kulüp Bazlı Yetki:** Bir kullanıcı aynı anda bir kulüpte `CLUB_MANAGER`, başka bir kulüpte `CLUB_MEMBER`, diğerlerinde `STUDENT` olabilir. Bu nedenle kulüp içi yetkiler `User.role` yerine `ClubMembership(userId, clubId, role)` ve kaynak sahipliği (`clubId`) üzerinden kontrol edilir.

---

## 2. Kaynak Bazlı Yetki Matrisi

**Kısaltmalar:**
- **E**: Evet (Tam yetki)
- **S**: Sadece kendi / sahip olduğu kaynak (Ownership kontrolü zorunlu)
- **Ü**: Sadece üyesi olduğu kulüp
- **O**: Salt okunur (Read-only)
- **—**: Erişim yok (Sunucu `403 Forbidden` döner)

| Alan / İşlem | `GUEST` | `STUDENT` | `CLUB_MEMBER` | `CLUB_MANAGER` | `COORDINATOR` | `ADMIN` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Kimlik & Profil** | | | | | | |
| Kayıt / Giriş / Şifre Sıfırlama | E | E | E | E | E | E |
| Kendi profilini görüntüleme / düzenleme | — | S | S | S | S | S |
| Başka kullanıcının profilini / PII görme | — | — | — | Başvuru/Üye özeti (Ü) | O (Sınırlı) | E |
| **Kulüp Yönetimi** | | | | | | |
| Aktif kulüpleri listeleme ve arama | O (Vitrin) | O | O | O | O | E |
| Kulüp profili oluşturma / arşivleme | — | — | — | — | E | E |
| Kulüp profili düzenleme (açıklama, logo, kategori) | — | — | — | S | — | E |
| **Üyelik Başvuruları & Üyeler** | | | | | | |
| Üyelik başvurusu yapma / geri çekme | — | S | S | S | — | — |
| Başvuruları listeleme ve onaylama / reddetme | — | — | — | S | O | E |
| Kulüp üye listesini görme | — | — | Ü | S | O | E |
| Üye rolünü değiştirme / üyelikten çıkarma | — | — | — | S | — | E |
| **Etkinlikler & Ortak Takvim** | | | | | | |
| Yayınlanmış etkinlikleri ve ortak takvimi görme | O (Vitrin) | O | O | O | O | E |
| Etkinlik oluşturma / düzenleme / iptal etme | — | — | — | S | — | E |
| Çakışma kontrolü çalıştırma (sunucu doğrulaması) | — | — | — | S | E | E |
| Çakışma istisnası / koordinatör onayı verme | — | — | — | — | E | E |
| Etkinliğe katılım bildirimi (RSVP) | — | S | S | S | — | — |
| **Duyurular & Bildirimler** | | | | | | |
| Herkese açık kulüp duyurularını görme | — | O | O | O | O | E |
| Üyelere özel duyuruları görme | — | — | Ü | S | O | E |
| Kulüp duyurusu yayınlama / düzenleme | — | — | — | S | — | E |
| Üniversite geneli duyuru yayınlama | — | — | — | — | E | E |
| Kendi bildirimlerini okuma / tercih yönetme | — | S | S | S | S | S |
| **Toplantı Kararları & Görevler** | | | | | | |
| Toplantı ve karar kayıtlarını görme | — | — | Ü | S | O | E |
| Toplantı / karar oluşturma ve düzenleme | — | — | — | S | — | E |
| Kendisine atanan görevi görme / durum güncelleme | — | — | S | S | — | E |
| Görev oluşturma, atama ve kapatma | — | — | — | S | — | E |
| **Anketler & Geri Bildirim** | | | | | | |
| Etkinlik sonrası anketi doldurma | — | S | S | S | — | — |
| Anket oluşturma / yayınlama | — | — | — | S | — | E |
| Anket sonuçlarını (toplulaştırılmış) görme | — | — | — | S | O | E |
| **Yönetim & Denetim** | | | | | | |
| Mekan / kaynak (`EventVenue`) tanımlama | — | — | — | — | E | E |
| Sistem ayarları & kullanıcı rol atama | — | — | — | — | — | E |
| Denetim kayıtlarını (`AuditLog`) görüntüleme | — | — | — | — | O (Kulüp/Etkinlik) | E |

---

## 3. Kritik Yetkilendirme Kuralları

1. **IDOR Önleme:** `/api/clubs/[clubId]/...` veya `/api/events/[eventId]` gibi tüm uç noktalarda `session.user.id` üzerinden veritabanından ilgili kulüp üyeliği/sahipliği doğrulanır. İstek gövdesindeki `userId` veya `clubId` değerine güvenilmez.
2. **Durum Geçişi Kontrolleri:**
   - Bir `MembershipApplication` yalnızca `PENDING` durumundayken `APPROVED` veya `REJECTED` yapılabilir; öğrenci yalnızca kendi `PENDING` başvurusunu `WITHDRAWN` yapabilir.
   - Bir `Task` üzerinde `CLUB_MEMBER` yalnızca `assigneeId === session.user.id` ise durumunu (`TODO` -> `IN_PROGRESS` -> `DONE`) güncelleyebilir; görev silme veya yeniden atama yalnızca `CLUB_MANAGER` / `ADMIN` yetkisindedir.
3. **Denetim İzi (`AuditLog`):** Kulüp rol değişiklikleri, üyelik onay/ret işlemleri, etkinlik iptalleri, çakışma istisnaları ve admin rol atamaları mutlaka `AuditLog` tablosuna yazılır (hassas veri ve token içermez).
