# WCAG 2.2 AA Uyumluluk Kontrol Listesi

Bu kontrol listesi, `AI_RULES/03-UX-ACCESSIBILITY.md` ve `AI_RULES/04-FRONTEND-QUALITY.md` uyarınca tüm UI PR'larında doğrulama kapısı olarak kullanılır.

---

## 1. Algılanabilir (Perceivable)
- [ ] Tüm anlamlı görseller ve kulüp logoları için açıklayıcı `alt` metni var; dekoratif ikonlarda `aria-hidden="true"` kullanılıyor.
- [ ] Normal metin kontrastı en az **4.5:1**, büyük metin (`>= 18pt` veya `14pt bold`) ve UI bileşen/kenarlık kontrastı en az **3:1**.
- [ ] Durumlar (onaylandı, bekliyor, çakışma var, iptal) **yalnızca renkle** değil; metin etiketi + ikon ile aktarılıyor.
- [ ] Sayfa `320px` genişlikte veya `%200` yakınlaştırmada yatay taşma (`overflow-x`) üretmiyor.

## 2. Çalıştırılabilir (Operable)
- [ ] Tüm etkileşimli öğeler (buton, link, form, modal, tab, takvim günü) yalnızca klavye (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`, ok tuşları) ile kullanılabiliyor.
- [ ] Klavye odak göstergesi (*focus ring*) tüm bileşenlerde yüksek kontrastla görünür (`Focus Not Obscured` — yapışkan header/footer odağı gizlemiyor).
- [ ] Sayfa başında "İçeriğe Atla" (*Skip to main content*) bağlantısı mevcut.
- [ ] Dokunma hedefleri (*Target Size*) en az `24x24px` (mobil birincil aksiyonlarda `44x44px`) ve yeterli aralığa sahip.
- [ ] Modallar açıldığında odağı içine hapseder (*focus trap*) ve kapandığında açan öğeye geri döndürür.

## 3. Anlaşılabilir (Understandable)
- [ ] `<html lang="tr">` tanımlı ve sayfa başlıkları (`<title>`) her rota için benzersiz ve anlamlı.
- [ ] Tüm form alanlarının görünür ve programatik olarak bağlı `<label>` etiketi var (`placeholder` etiket yerine kullanılmaz).
- [ ] Form hataları alan yanında net Türkçe metinle açıklanır ve `aria-describedby` / `aria-invalid="true"` ile ekran okuyucuya bildirilir.
- [ ] Yıkıcı işlemler (etkinlik iptali, üye çıkarma, kulüp arşivleme) için açık onay modalı bulunur.

## 4. Sağlam (Robust) & Takvime Özel
- [ ] Semantik HTML (`<header>`, `<nav>`, `<main>`, `<article>`, `<button>`) kullanılıyor; tıklanabilir `<div>` kullanılmıyor.
- [ ] Dinamik durum bildirimleri (`Toast`, çakışma sonucu) `aria-live="polite"` veya `role="alert"` ile duyuruluyor.
- [ ] **Takvim Erişilebilirliği:** Takvim ızgarasının yanında mutlaka **erişilebilir Liste (Ajanda) görünümü** bulunur; tarih/saat bilgileri ekran okuyucu için tam metin olarak sunulur.

## 5. Doğrulama Yöntemi
- Geliştirme sırasında `eslint-plugin-jsx-a11y` kuralları aktif tutulur.
- E2E testlerinde (Faz 12) Playwright + `@axe-core/playwright` ile kritik ekranlarda WCAG 2.2 AA taraması çalıştırılır.
