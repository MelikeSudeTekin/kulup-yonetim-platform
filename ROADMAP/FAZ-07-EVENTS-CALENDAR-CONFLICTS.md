# Faz 7 - Etkinlikler, Takvim ve Çakışma Kontrolü

## Hedef
Etkinlik yönetimi ve kampüs ortak takvimini güvenilir hale getirmek.

## TODO
- [ ] Etkinlik oluşturma/düzenleme/yayınlama akışını ekle.
- [ ] Tarihleri UTC sakla, `Europe/Istanbul` göster.
- [ ] Ortak takvimde kulüp ve kategori filtreleri ekle.
- [ ] Mekân, zaman aralığı ve çakışma kapsamı kurallarını tanımla.
- [ ] Sunucu tarafında interval overlap kontrolü uygula.
- [ ] Yarış koşullarını transaction/locking veya DB constraint ile çöz.
- [ ] Çakışmada açıklayıcı uyarı ve alternatif saat önerisi göster.
- [ ] Aynı anda etkinlik oluşturan istekler için integration test yaz.

## Çıkış kriterleri
- [ ] UI ve API aynı çakışma kuralını uygular.
- [ ] Eşzamanlı istek testleri tutarlı sonuç verir.
