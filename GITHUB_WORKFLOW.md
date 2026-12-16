# GitHub Üzerinde Çalışma Akışı

## Repository kurulumu
1. GitHub'da private repository oluşturun: `kampus-kulup-platformu`.
2. Bu paketi açıp içeriğini repository köküne kopyalayın.
3. `main` branch koruması: PR zorunlu, en az bir review, status checks zorunlu, force-push kapalı.
4. Issues, Projects ve Discussions ihtiyaca göre etkinleştirilir.

## Branch ve commit
- Branch: `feat/<issue-no>-kisa-ad`, `fix/<issue-no>-kisa-ad`, `docs/<issue-no>-kisa-ad`.
- Commit: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Her PR bir Issue'a bağlı olmalı; küçük ve tek amaçlı PR tercih edilir.

## Milestone/Issue yapısı
- Her `ROADMAP/` dosyası bir GitHub Milestone veya Epic Issue.
- Her TODO maddesi ayrı Issue veya checklist alt görevi olabilir.
- Faz çıkış kriterleri tamamlanmadan sonraki faza geçilmez.
- Güvenlik veya veri kaybı riski olan PR'lar ek review gerektirir.

## PR şablonu
- Amaç / bağlı Issue
- Kapsam ve kapsam dışı
- Test kanıtı
- Güvenlik ve erişilebilirlik etkisi
- Ekran görüntüsü (UI değişikliği varsa)
- Migration / rollback notu

## Mevcut GitHub durumu
- Repository: https://github.com/MelikeSudeTekin/kulup-yonetim-platform
- Dokümantasyon PR'ı: https://github.com/MelikeSudeTekin/kulup-yonetim-platform/pull/1
- PR branch'i: `docs/project-roadmap` → `main`
- PR durumu: açık, henüz birleştirilmedi.

> **Önemli:** PR henüz birleştirilmedi. Bilerek `main` branch'ine doğrudan aktarmadım. Önce inceleme, sonra birleştirme yapacağız.

İnceleme tamamlanmadan PR birleştirilmemeli. Onay ve gerekli düzeltmelerden sonra GitHub üzerinden PR birleştirme işlemi yapılır.
