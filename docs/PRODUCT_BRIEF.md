# Ürün Tanımı ve Kapsam

## 1. Problem tanımı
Kulüp bilgileri, etkinlik duyuruları, üyelik başvuruları, toplantı kararları ve görev takibi farklı kanallara dağıldığında öğrenciler güncel bilgiye ulaşmakta zorlanır. Kulüp yöneticileri tekrar eden idari işleri manuel yürütür. Kulüpler arası etkinlik koordinasyonu zayıf kaldığında aynı zaman diliminde etkinlik çakışmaları yaşanabilir. Üniversite genelinde görünürlük, ölçülebilir katılım ve kurumsal hafıza eksikliği oluşur.

## 2. Çözüm ve çözüm mimarisi
Tek web platformu, öğrenci ve kulüp yönetimi akışlarını ortak bir kimlik, veri ve bildirim altyapısında birleştirir.

### Mimari bileşenler
- **Web istemcisi:** Next.js App Router ile öğrenci alanı, kulüp sayfaları ve yönetim panelleri.
- **Uygulama/API katmanı:** Next.js Route Handlers ve sunucu tarafı servis katmanı; doğrulama, yetkilendirme ve iş kuralları burada uygulanır.
- **Veri katmanı:** PostgreSQL; ilişkisel veriler, kısıtlar ve transaction tabanlı iş akışları.
- **ORM ve şema yönetimi:** Prisma; migration'lar sürüm kontrolünde tutulur.
- **Kimlik ve yetki:** Auth.js; rol ve kaynak bazlı yetki kontrolleri sunucu tarafında yapılır.
- **Dosya depolama:** S3 uyumlu nesne depolama; dosyalar tür/boyut kontrolünden geçirilir.
- **Bildirim:** İlk sürümde uygulama içi bildirim ve e-posta adaptörü; gerçek zamanlı gereksinim netleşince SSE/WebSocket kararı ADR ile verilir.
- **Zamanlama:** UTC saklama, kullanıcı arayüzünde `Europe/Istanbul` gösterimi; etkinlik çakışma kontrolü sunucuda transaction ve veritabanı kısıtlarıyla korunur.
- **Gözlemlenebilirlik:** yapılandırılmış log, hata izleme, sağlık kontrolleri ve temel metrikler.

### Temel alanlar
`User`, `University`, `Club`, `ClubMembership`, `MembershipApplication`, `Event`, `EventVenue`, `Meeting`, `MeetingDecision`, `Task`, `Notification`, `Survey`, `SurveyResponse`, `AuditLog`.

### Etkinlik çakışma ilkesi
Çakışma kontrolü yalnızca tarayıcıda yapılmaz. Sunucu, aynı kaynak/konum için zaman aralığı kesişimini doğrular; eşzamanlı isteklerde transaction ve uygun PostgreSQL kısıtları/locking stratejisi kullanılır. Kulüpler arası ortak takvimde uyarı ve öneri sunulur. Üniversite politikası farklı bir çakışma kapsamı tanımlarsa kural yapılandırılabilir olmalıdır.

## 3. Hedef kitle
- **Birincil:** Üniversite öğrencileri; kulüpleri keşfetme, başvuru, etkinlik takibi ve geri bildirim.
- **Birincil:** Kulüp başkanları ve yönetim ekipleri; üyelik, etkinlik, toplantı, görev ve duyuru yönetimi.
- **İkincil:** Üniversite öğrenci işleri / SKS / kulüp koordinatörleri; görünürlük, denetim ve koordinasyon.
- **Destekleyici:** Sistem yöneticileri ve teknik operasyon ekibi.

## 4. Beklenen kazanımlar
- Öğrenciler için tek noktadan keşif ve güncel bilgi.
- Kulüp yönetimleri için daha az manuel iş ve izlenebilir süreç.
- Etkinlik çakışmalarının erken fark edilmesi ve koordinasyonun artması.
- Anketler yoluyla ölçülebilir etkinlik geri bildirimi.
- Toplantı kararları ve görevlerde kurumsal hafıza.
- Yetki, denetim izi ve standart süreçlerle daha güvenilir yönetim.

## 5. MVP kapsamı
**MVP içinde:** kayıt/giriş, roller, kulüp profili, üyelik başvurusu, etkinlik CRUD, ortak takvim, temel çakışma uyarısı, duyurular, görevler/toplantı kararları, uygulama içi bildirim, anket/geri bildirim, yönetim ekranı.

**MVP dışında / sonraki karar:** native mobil uygulama, ödeme, gelişmiş analitik, çoklu üniversite SaaS faturalama, canlı sohbet, gelişmiş öneri motoru.

## 6. MVP başarı ölçütleri
- Kritik kullanıcı akışları için otomatik testlerin geçmesi.
- Yetkisiz kullanıcıların kulüp yönetim verilerine erişememesi.
- Eşzamanlı etkinlik oluşturma senaryolarında çakışma kuralının tutarlı kalması.
- Ana sayfa ve kulüp keşif akışında Core Web Vitals hedeflerinin izlenmesi.
- Öğrenci ve kulüp yöneticisi görevlerinin kullanılabilirlik testlerinde tamamlanabilmesi.
