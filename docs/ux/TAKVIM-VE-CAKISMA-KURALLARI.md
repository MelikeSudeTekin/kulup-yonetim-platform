# Takvim ve Etkinlik Çakışma Ürün Kuralları

Bu doküman, `docs/PRODUCT_BRIEF.md` bölüm 2'deki etkinlik çakışma ilkesini bağlayıcı ürün ve sistem kurallarına dönüştürür.

---

## 1. Zamanlama ve Saat Dilimi Kuralı
- Tüm etkinlik başlangıç (`startsAt`) ve bitiş (`endsAt`) değerleri veritabanında **UTC** olarak saklanır.
- Kullanıcı arayüzünde tüm tarih ve saatler **`Europe/Istanbul`** saat diliminde ve **`tr-TR`** biçiminde gösterilir.
- Geçerlilik kuralı: `endsAt > startsAt` zorunludur; geçmiş bir tarihe yeni etkinlik yayınlanamaz (taslak/arşiv hariç).

## 2. Çakışma Tanımı ve İki Seviyeli Kontrol

İki etkinliğin zaman aralığı `[A_start, A_end)` ve `[B_start, B_end)` aşağıdaki koşul sağlandığında **kesişiyor** kabul edilir:
`A_start < B_end AND A_end > B_start` *(uç uca bitiş/başlangıç çakışma sayılmaz; örn. 14:00'te biten ve 14:00'te başlayan iki etkinlik çakışmaz).*

### Seviye 1: Aynı Mekan / Kaynak Çakışması — **SERT ENGEL (Hard Block)**
- **Koşul:** Aynı `venueId` (fiziksel mekan veya tanımlı kaynak) üzerinde, iptal edilmemiş (`status != CANCELLED`) başka bir etkinlikle zaman aralığı kesişiyorsa.
- **Davranış:** Sistem etkinliğin oluşturulmasını veya güncellenmesini **engeller** (`409 Conflict`).
- **Kullanıcı Deneyimi:** Yöneticiye çakışan zaman aralığı bildirilir ve sunucu tarafından hesaplanan en yakın **alternatif saat aralığı veya uygun mekan önerisi** sunulur.
- **İstisna:** Yalnızca `COORDINATOR` veya `ADMIN` rolü, gerekçe girerek ve `AuditLog` kaydı oluşturarak istisna onayı verebilir.

### Seviye 2: Farklı Mekan / Aynı Zaman Dilimi — **UYARI (Soft Warning)**
- **Koşul:** Farklı mekanlarda olsa bile üniversite genelinde aynı zaman diliminde başka kulüplerin yayınlanmış etkinlikleri varsa.
- **Davranış:** Kayıt engellenmez; formda ve yayınlama öncesinde uyarı gösterilir ("Bu saatte Kampüs genelinde N adet başka etkinlik planlanmış").
- **Amaç:** Kulüpler arası katılım bölünmesini azaltmak ve koordinasyonu artırmak.

## 3. Sunucu Tarafı Bütünlük ve Eşzamanlılık (Concurrency)
- Çakışma kontrolü **asla** yalnızca tarayıcıda yapılmaz.
- Etkinlik oluşturma ve tarih/mekan güncelleme işlemleri veritabanı **transaction**'ı içinde çalışır.
- Eşzamanlı iki isteğin aynı `venueId` ve kesişen zaman aralığına kayıt açmasını önlemek için PostgreSQL `EXCLUDE USING gist` kısıtı (veya uygun transaction kilitleme stratejisi) Faz 4 veri modelinde tanımlanır.

## 4. Takvim Görünüm Modları ve Erişilebilirlik
- `/takvim` sayfası **Ay**, **Hafta** ve **Liste (Ajanda)** görünümlerini destekler.
- **Mobil (`< 768px`)** ekranlarda varsayılan görünüm **Liste**dir; masaüstünde kullanıcı tercihi korunur.
- Takvimdeki her etkinlik kartı/satırı; etkinlik adı, kulüp adı, saat aralığı, mekan ve durum rozetini metin olarak içerir (renk kodlaması tek başına kullanılmaz).
