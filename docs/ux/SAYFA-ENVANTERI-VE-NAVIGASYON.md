# Sayfa Envanteri, Navigasyon Ağacı ve Wireframe'ler

Bu doküman, uygulamanın tüm ekranlarını, erişim rollerini, her ekrandaki tek birincil eylemi, navigasyon ağacını ve mobil/masaüstü düşük sadakatli wireframe yerleşimlerini tanımlar.

---

## 1. Navigasyon Ağacı

```mermaid
flowchart LR
    Root["/ (Ana Sayfa / Keşif)"] --> Auth["/giris & /kayit"]
    Root --> Clubs["/kulupler"]
    Clubs --> ClubDetail["/kulupler/[slug]"]
    Root --> Calendar["/takvim"]
    Calendar --> EventDetail["/etkinlikler/[id]"]
    EventDetail --> Survey["/etkinlikler/[id]/anket"]
    Root --> Notifications["/bildirimler"]
    Root --> Profile["/profil"]

    Root --> Manager["/yonetim (Kulüp Yöneticisi)"]
    Manager --> MClub["/yonetim/[clubId]"]
    MClub --> MApps["/yonetim/[clubId]/basvurular"]
    MClub --> MMembers["/yonetim/[clubId]/uyeler"]
    MClub --> MEvents["/yonetim/[clubId]/etkinlikler"]
    MClub --> MMeetings["/yonetim/[clubId]/toplantilar"]
    MClub --> MTasks["/yonetim/[clubId]/gorevler"]
    MClub --> MAnnouncements["/yonetim/[clubId]/duyurular"]
    MClub --> MSurveys["/yonetim/[clubId]/anketler"]

    Root --> Coord["/koordinator (SKS)"]
    Root --> Admin["/admin (Sistem Yöneticisi)"]
```

---

## 2. Sayfa Envanteri

| Rota | Ekran Adı | Yetkili Roller | Birincil Eylem (Primary CTA) |
|---|---|---|---|
| `/` | Ana Sayfa / Keşif | Tümü | Kulüpleri Keşfet |
| `/giris`, `/kayit` | Giriş / Kayıt | `GUEST` | Giriş Yap / Hesap Oluştur |
| `/kulupler` | Kulüpler Dizini | Tümü | Kulüp Ara / Filtrele |
| `/kulupler/[slug]` | Kulüp Detayı | Tümü | Üyelik Başvurusu Yap |
| `/takvim` | Ortak Etkinlik Takvimi | Tümü | Görünüm Değiştir / Katılım Bildir |
| `/etkinlikler/[id]` | Etkinlik Detayı | Tümü | Katılım Bildir (RSVP) |
| `/etkinlikler/[id]/anket` | Etkinlik Sonrası Anket | `STUDENT+` | Anketi Gönder |
| `/bildirimler` | Bildirim Merkezi | `STUDENT+` | Tümünü Okundu İşaretle |
| `/profil` | Profil & Başvurularım & Görevlerim | `STUDENT+` | Profili Güncelle |
| `/yonetim/[clubId]` | Kulüp Yönetim Özeti | `CLUB_MANAGER`, `ADMIN` | Yeni Etkinlik Oluştur |
| `/yonetim/[clubId]/basvurular` | Üyelik Başvuruları | `CLUB_MANAGER`, `ADMIN` | Başvuruyu Onayla / Reddet |
| `/yonetim/[clubId]/uyeler` | Üye Yönetimi | `CLUB_MANAGER`, `ADMIN` | Üye Rolü Güncelle |
| `/yonetim/[clubId]/etkinlikler` | Etkinlik Yönetimi | `CLUB_MANAGER`, `ADMIN` | Etkinlik Oluştur / Düzenle |
| `/yonetim/[clubId]/toplantilar` | Toplantı ve Kararlar | `CLUB_MANAGER`, `ADMIN` | Toplantı Kararı Ekle |
| `/yonetim/[clubId]/gorevler` | Görev Panosu | `CLUB_MANAGER`, `ADMIN` | Görev Oluştur |
| `/yonetim/[clubId]/duyurular` | Duyuru Yönetimi | `CLUB_MANAGER`, `ADMIN` | Duyuru Yayınla |
| `/yonetim/[clubId]/anketler` | Anket Sonuçları | `CLUB_MANAGER`, `ADMIN` | Anket Oluştur |
| `/koordinator` | Koordinatör Paneli | `COORDINATOR`, `ADMIN` | Çakışma / Kulüp İncele |
| `/admin` | Sistem Yönetimi | `ADMIN` | Rol / Mekan Yönet |

---

## 3. Masaüstü ve Mobil Wireframe Yerleşimleri

### 3.1. Öğrenci Alanı — Kulüpler Dizini & Detay (Desktop & Mobil)

**Masaüstü (`>= 1024px`):**
```text
+-------------------------------------------------------------------------+
| [Logo] Kampüs Platform   [Kulüpler] [Takvim]   [Bildirim(2)] [Profil v] |
+-------------------------------------------------------------------------+
| Kulüpleri Keşfet                                                        |
| [ Arama kutusu.................... ]  [Kategori v]  [Sırala v]          |
+-------------------------------------------------------------------------+
| +-------------------+  +-------------------+  +-------------------+     |
| | [Logo] Yazılım K. |  | [Logo] Fotoğraf   |  | [Logo] Dağcılık   |     |
| | Teknoloji • 142 ü |  | Sanat • 88 üye    |  | Spor • 64 üye     |     |
| | Kısa açıklama...  |  | Kısa açıklama...  |  | Kısa açıklama...  |     |
| | [Detayı Gör ->]   |  | [Detayı Gör ->]   |  | [Detayı Gör ->]   |     |
| +-------------------+  +-------------------+  +-------------------+     |
+-------------------------------------------------------------------------+
```

**Mobil (`< 768px` — Tek Sütun + Alt Navigasyon):**
```text
+-------------------------------+
| [=] Kampüs        [Bildirim]  |
+-------------------------------+
| Kulüpleri Keşfet              |
| [ Arama kutusu............. ] |
| [Kategori v] [Sırala v]       |
+-------------------------------+
| +---------------------------+ |
| | [Logo] Yazılım Kulübü     | |
| | Teknoloji • 142 üye       | |
| | [Detayı Gör ->]           | |
| +---------------------------+ |
| +---------------------------+ |
| | [Logo] Fotoğrafçılık K.   | |
| +---------------------------+ |
+-------------------------------+
| [Keşfet] [Takvim] [Profil]    |
+-------------------------------+
```

### 3.2. Ortak Takvim (`/takvim`) — Erişilebilir Takvim & Liste Görünümü

**Masaüstü:**
```text
+-------------------------------------------------------------------------+
| Ortak Etkinlik Takvimi             [Ay] [Hafta] [Liste (Varsayılan A11y)]|
| [Kulüp Filtresi v] [Mekan v] [Tarih Aralığı]                            |
+-------------------------------------------------------------------------+
| Takvim Izgarası (veya Liste Görünümü)                                   |
| Pzt 14 Ara | Sal 15 Ara | Çar 16 Ara (Bugün) | Per 17 Ara | ...         |
|            |            | [14:00 Yapay Zeka] | [18:00 Konser]           |
|            |            | [!] Çakışma Uyarısı|                          |
+-------------------------------------------------------------------------+
```

**Mobil:** Mobil görünümde varsayılan olarak **Liste (Ajanda) Görünümü** açılır; yatay taşma olmaması için haftalık/aylık ızgara yerine gün başlıkları altında kartlar listelenir.

### 3.3. Kulüp Yönetim Paneli (`/yonetim/[clubId]`)

**Masaüstü (Sol Sabit Yan Menü + İçerik):**
```text
+-------------------+-----------------------------------------------------+
| Kulüp: Yazılım K. | Etkinlik Oluştur (Tek Birincil Eylem)               |
|-------------------|-----------------------------------------------------|
| > Özet            | Başlık:   [_____________________________________]   |
|   Başvurular (4)  | Tarih:    [16.12.2026]  Saat: [14:00] - [16:00]     |
|   Üyeler          | Mekan:    [Mühendislik Amfi-1 v]                    |
|   Etkinlikler     |-----------------------------------------------------|
|   Toplantılar     | [!] Çakışma Kontrolü Sonucu (Canlı/Sunucu):         |
|   Görevler        | Amfi-1 bu saatte Mühendislik K. tarafından dolu.    |
|   Duyurular       | Öneri: 16:30 - 18:30 veya Amfi-2                    |
|   Anketler        |                                 [Taslak] [Yayınla]  |
+-------------------+-----------------------------------------------------+
```

---

## 4. Zorunlu Ekran Durumları (`AI_RULES/04-FRONTEND-QUALITY.md`)

Her liste, form ve detay sayfası aşağıdaki 5 durum için tasarlanır:
1. **Loading:** İskelet (*skeleton*) yer tutucular (layout shift önlenir).
2. **Empty:** Net açıklama + yönlendirici ikincil eylem (örn. "Henüz bekleyen başvuru yok").
3. **Error:** Anlaşılır Türkçe hata mesajı + "Tekrar Dene" butonu (teknik stack trace gösterilmez).
4. **Success:** İşlem sonrası görsel onay (*toast* veya durum rozeti) + ekran verisinin güncellenmesi.
5. **Disabled:** Yetkisiz veya işlem sırasında (*pending*) çift tıklamayı önleyen devre dışı buton durumu.
