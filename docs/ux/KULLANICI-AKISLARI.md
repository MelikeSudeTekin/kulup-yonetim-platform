# Kullanıcı Akışları (User Journeys)

Bu doküman, `AI_RULES/03-UX-ACCESSIBILITY.md` doğrultusunda öğrenci, kulüp yöneticisi, koordinatör ve sistem yöneticisi yolculuklarını ayrı akışlar olarak tanımlar.

---

## 1. Öğrenci Akışı: Kulüp Keşfi, Başvuru ve Etkinlik Takibi

### Hedef
Öğrencinin ilgilendiği kulübü bulması, tek adımlı başvuru yapması, ortak takvimden etkinlik seçip katılım bildirmesi (RSVP) ve etkinlik sonrası anketi doldurması.

```mermaid
flowchart TD
    A["Ana Sayfa / Keşif"] --> B{"Oturum açık mı?"}
    B -- "Hayır" --> C["Giriş / Kayıt Ekranı"]
    C --> D["Kulüpler Dizini"]
    B -- "Evet" --> D
    D --> E["Kulüp Detay Sayfası"]
    E --> F{"Üyelik durumu?"}
    F -- "Üye değil" --> G["Başvuru Formu (Motivasyon Notu)"]
    G --> H["Sunucu Doğrulaması + Başvuru Kaydı"]
    H --> I["Durum: Onay Bekliyor"]
    F -- "Üye" --> J["Üye Alanı (Duyurular, Toplantılar, Görevler)"]
    D --> K["Ortak Etkinlik Takvimi (Takvim / Liste)"]
    K --> L["Etkinlik Detayı"]
    L --> M["Katılım Bildir (RSVP)"]
    L --> N{"Etkinlik tamamlandı mı?"}
    N -- "Evet" --> O["Etkinlik Sonrası Anket"]
```

### Uç Durumlar (Edge Cases)
- **Boş Durum:** Filtreye uyan kulüp yoksa "Seçili kriterlere uygun kulüp bulunamadı" mesajı ve "Filtreleri Temizle" ikincil eylemi gösterilir.
- **Yinelenen Başvuru:** Kullanıcının aynı kulüp için `PENDING` veya `APPROVED` kaydı varsa başvuru butonu devre dışı bırakılır, mevcut durum rozeti gösterilir.
- **Kapasite Dolu Etkinlik:** Etkinlik kontenjanı dolduğunda RSVP butonu yerine "Kontenjan Dolu" bilgisi gösterilir.

---

## 2. Kulüp Yöneticisi Akışı: Üyelik, Etkinlik (Çakışma Kontrollü), Toplantı & Görev

### Hedef
Kulüp yöneticisinin gelen başvuruları değerlendirmesi, çakışma kontrolünden geçen etkinlik oluşturması, toplantı kararlarını kaydetmesi ve üyelere görev ataması.

```mermaid
flowchart TD
    A["Yönetim Paneli (/yonetim)"] --> B["Kulüp Seçimi (Yetkili Kulüpler)"]
    B --> C["Başvurular Sekmesi"]
    C --> D{"Karar"}
    D -- "Onayla" --> E["Üyelik Oluştur + Bildirim Gönder + AuditLog"]
    D -- "Reddet" --> F["Ret Nedeni Kaydet + Bildirim Gönder"]

    B --> G["Etkinlik Oluştur"]
    G --> H["Tarih, Saat, Mekan ve Bilgileri Gir"]
    H --> I["Sunucu Çakışma Kontrolü (Transaction)"]
    I -- "Aynı Mekan Çakışması (Sert Engel)" --> J["Hata: Mekan Dolu + Alternatif Saat/Mekan Öner"]
    J --> H
    I -- "Farklı Mekan / Aynı Saat Uyarısı" --> K["Uyarı: Diğer Kulüp Etkinliği Var - Devam Et / Düzenle"]
    K -- "Devam Et" --> L["Etkinlik Yayınlandı + Takvime Eklendi"]
    I -- "Çakışma Yok" --> L

    B --> M["Toplantılar & Kararlar"]
    M --> N["Karar Ekle -> İlişkili Görev Oluştur -> Sorumlu Ata"]
    N --> O["Atanan Üyeye Bildirim Gönder"]
```

### Uç Durumlar (Edge Cases)
- **Yetkisiz Kulüp Erişimi:** URL üzerinden başka bir kulübün `/yonetim/[clubId]` yoluna gidilirse sunucu `403` döner, kullanıcıya anlaşılır yetki uyarısı ve ana panele dönüş bağlantısı sunulur.
- **Eşzamanlı Etkinlik Kaydı:** İki yönetici aynı mekan ve saat için aynı anda form gönderirse ilk tamamlanan transaction kazanır; ikinci istek veritabanı/transaction çakışma hatası alır ve form verisi korunarak alternatif öneri gösterilir.

---

## 3. Üniversite Koordinatörü (SKS) Akışı: Denetim ve Koordinasyon

### Hedef
Koordinatörün üniversite genelindeki kulüpleri izlemesi, ortak takvimdeki yoğunluk ve çakışma istisnalarını yönetmesi, yeni kulüp açılışlarını onaylaması.

```mermaid
flowchart TD
    A["Koordinatör Paneli (/koordinator)"] --> B["Ortak Takvim & Çakışma İnceleme"]
    B --> C{"İstisna Talebi Var mı?"}
    C -- "Evet" --> D["İstisna Onayla / Reddet + AuditLog"]
    C -- "Hayır" --> E["Genel Etkinlik Yoğunluğunu İncele"]
    A --> F["Kulüp Yönetimi"]
    F --> G["Yeni Kulüp Oluştur / Durum Güncelle"]
    A --> H["Üniversite Geneli Duyuru Yayınla"]
```

---

## 4. Sistem Yöneticisi (Admin) Akışı: Altyapı ve Güvenlik

### Hedef
Adminin mekan (`EventVenue`) kayıtlarını yönetmesi, kullanıcı rollerini ataması ve `AuditLog` kayıtlarını incelemesi.

```mermaid
flowchart TD
    A["Admin Paneli (/admin)"] --> B["Kullanıcı & Rol Yönetimi"]
    B --> C["Rol Ata / Değiştir (Onay Modalı + AuditLog)"]
    A --> D["Mekan (EventVenue) Yönetimi"]
    D --> E["Mekan Ekle / Kapasite & Durum Güncelle"]
    A --> F["Denetim Kayıtları (AuditLog)"]
    F --> G["Tarih / Aktör / İşlem Tipi Filtrele"]
```
