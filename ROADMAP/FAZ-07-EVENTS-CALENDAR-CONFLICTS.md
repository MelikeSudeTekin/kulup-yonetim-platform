# Faz 7 - Etkinlikler, Takvim ve Çakışma Kontrolü

## Hedef
Etkinlik yönetimi ve kampüs ortak takvimini güvenilir hale getirmek.

## TODO
- [x] Etkinlik oluşturma/düzenleme/yayınlama akışını ekle.
- [x] Tarihleri UTC sakla, `Europe/Istanbul` göster.
- [x] Ortak takvimde kulüp ve kategori filtreleri ekle.
- [x] Mekân, zaman aralığı ve çakışma kapsamı kurallarını tanımla.
- [x] Sunucu tarafında interval overlap kontrolü uygula.
- [x] Yarış koşullarını transaction/locking veya DB constraint ile çöz.
- [x] Çakışmada açıklayıcı uyarı ve alternatif saat önerisi göster.
- [x] Aynı anda etkinlik oluşturan istekler için integration test yaz.

## Çıkış kriterleri
- [x] UI ve API aynı çakışma kuralını uygular.
- [x] Eşzamanlı istek testleri tutarlı sonuç verir.
