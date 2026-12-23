# Tasarım Sistemi ve UI Kit

Bu doküman, `TECH_STACK.md` (Tailwind CSS 4.1.8 + Radix UI) ve `AI_RULES/04-FRONTEND-QUALITY.md` kurallarına uygun tasarım token'larını ve temel bileşen setini tanımlar.

---

## 1. Tasarım Token'ları

### 1.1. Renk Paleti (WCAG 2.2 AA Kontrast Uyumlu)

| Token | Açık Tema (Light) | Kullanım Alanı | Kontrast Notu |
|---|---|---|---|
| `--color-bg-canvas` | `#F8FAFC` | Sayfa arka planı | — |
| `--color-bg-surface` | `#FFFFFF` | Kartlar, modallar, tablolar | — |
| `--color-bg-subtle` | `#F1F5F9` | İkincil alanlar, hover zemin | — |
| `--color-text-primary` | `#0F172A` | Ana başlık ve gövde metni | `#FFFFFF` üzerinde > 15:1 |
| `--color-text-secondary` | `#475569` | Yardımcı metin, meta bilgi | `#FFFFFF` üzerinde > 7:1 |
| `--color-border` | `#CBD5E1` | Kart, tablo ve input kenarlığı | UI bileşeni >= 3:1 |
| `--color-primary` | `#1D4ED8` | Birincil butonlar, aktif bağlantılar | Beyaz metinle >= 6.7:1 |
| `--color-primary-hover` | `#1E40AF` | Birincil buton hover | — |
| `--color-success` | `#15803D` | Onay, yayınlandı, başarı rozeti | Beyaz metinle >= 5.1:1 |
| `--color-warning` | `#B45309` | Çakışma uyarısı, bekleyen durum | Beyaz metinle >= 5.0:1 |
| `--color-danger` | `#B91C1C` | Sert çakışma engeli, silme, hata | Beyaz metinle >= 6.4:1 |
| `--color-focus-ring` | `#2563EB` | Klavye focus halkası (`2px` offset) | >= 3:1 |

> **Kural:** Anlam hiçbir zaman yalnızca renkle aktarılmaz; her durum rozeti (`success`, `warning`, `danger`) metin etiketi ve ikon ile birlikte kullanılır.

### 1.2. Tipografi Ölçeği (`tr-TR` uyumlu sans-serif: `Inter` / sistem font yığını)

| Token | Boyut / Satır Yüksekliği | Ağırlık | Kullanım |
|---|---|---|---|
| `--text-h1` | `1.875rem` (30px) / `2.25rem` | `700` | Sayfa ana başlığı |
| `--text-h2` | `1.5rem` (24px) / `2rem` | `600` | Bölüm başlığı |
| `--text-h3` | `1.125rem` (18px) / `1.75rem` | `600` | Kart / panel başlığı |
| `--text-body` | `1rem` (16px) / `1.5rem` | `400` | Gövde metni |
| `--text-sm` | `0.875rem` (14px) / `1.25rem` | `400/500` | Form etiketleri, tablo |
| `--text-xs` | `0.75rem` (12px) / `1rem` | `500` | Rozet, yardımcı ipucu |

### 1.3. Boşluk (Spacing), Köşe Yuvarlaklığı (Radius) ve Yükselti (Elevation)

- **Spacing (4px tabanlı):** `4px` (`1`), `8px` (`2`), `12px` (`3`), `16px` (`4`), `24px` (`6`), `32px` (`8`), `48px` (`12`).
- **Radius:** `--radius-sm: 6px` (buton, input), `--radius-md: 10px` (kart), `--radius-lg: 14px` (modal, çekmece), `--radius-full: 9999px` (rozet, avatar).
- **Elevation:** Düz + ince kenarlık önceliklidir; yalnızca açılır menü ve modallarda hafif gölge (`0 4px 12px rgba(15, 23, 42, 0.08)`) kullanılır.

### 1.4. Responsive Kırılımlar (Mobile-First)

- `sm`: `640px`
- `md`: `768px` (Alt navigasyondan üst/yan navigasyona geçiş)
- `lg`: `1024px` (Çok sütunlu yönetim paneli ve takvim ızgarası)
- `xl`: `1280px` (Maksimum içerik genişliği `max-w-7xl`)

---

## 2. UI Kit Bileşen Envanteri (Radix UI + Tailwind)

| Bileşen | Temel (Primitive) | Zorunlu Özellikler & Durumlar |
|---|---|---|
| `Button` | Native `<button>` | `primary`, `secondary`, `ghost`, `danger`; `loading` (spinner + `aria-busy`), `disabled`; min dokunma hedefi `44x44px` (mobil). |
| `Input` / `Textarea` / `Select` | Native + Radix `Select` | İlişkili `<label>`, `aria-invalid`, alan altı hata metni (`aria-describedby`), zorunlu alan işareti. |
| `Dialog` / `AlertDialog` | Radix `Dialog` / `AlertDialog` | Yıkıcı işlemlerde onay modalı, `Esc` ile kapanma, focus trap, kapanışta tetikleyiciye focus dönüşü. |
| `Badge` | `<span>` | İkon + metin; `success`, `warning`, `danger`, `neutral` varyantları. |
| `Card` | `<article>` / `<section>` | Kulüp ve etkinlik kartları; tutarlı padding (`16px`–`24px`), başlık hiyerarşisi. |
| `Toast` | Radix `Toast` | `aria-live="polite"` başarı/hata geri bildirimi, otomatik kapanma + manuel kapatma. |
| `Tabs` | Radix `Tabs` | Klavye ok tuşlarıyla gezinme (Takvim: Ay / Hafta / Liste görünümü). |
| `DataTable` | Semantik `<table>` | Başlık kapsamı (`scope="col"`), mobilde yatay taşma yerine kart görünümü veya kaydırmalı kapsayıcı. |
| `EmptyState` & `ErrorState` | Özel bileşen | İkon, başlık, kısa açıklama ve tek aksiyon butonu. |

---

## 3. Yerelleştirme ve Biçimlendirme (`tr-TR`)

- **Dil:** Tüm arayüz metinleri, butonlar, doğrulama hataları ve tarih/saat etiketleri Türkçe (`lang="tr"`).
- **Tarih & Saat:** Veritabanında UTC saklanır; istemcide `Europe/Istanbul` saat dilimi ve `Intl.DateTimeFormat('tr-TR', ...)` ile gösterilir (örn. `16 Aralık 2026, 14:00`).
- **Sayılar:** Türkçe binlik/ondalık ayracı (`1.250 üye`).
