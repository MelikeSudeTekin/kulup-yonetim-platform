# Performance and Speed Rules

- Önce ölç, sonra optimize et; Lighthouse/Web Vitals ve backend metrikleri kullan.
- Hedefler: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1 (75. yüzdelik hedef).
- Server Components varsayılan; Client Component yalnızca etkileşim gerekiyorsa.
- Ağır bileşenleri lazy-load et; görsellerde Next Image, doğru boyut ve modern format kullan.
- Liste uçlarında pagination/cursor; sınırsız kayıt çekme yok.
- N+1 sorgu, gereksiz `include`, tam tablo taraması ve aşırı payload önlenir.
- Sık kullanılan sorgular için indeksler migration ile eklenir; sorgu planı ölçülür.
- Cache politikası veri tazeliği ve yetki sınırlarına göre açıkça tanımlanır; kullanıcıya özel veri ortak cache'e konmaz.
- API yanıtlarında gerekli alanları döndür; büyük JSON ve gereksiz polling yok.
- Bundle analizini düzenli yap; bağımlılık ve polyfill şişmesini engelle.
- Etkinlik çakışma kontrolünde doğruluk performanstan önce gelir; yarış koşulları test edilir.
