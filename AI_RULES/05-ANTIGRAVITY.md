# Antigravity Agent Rules

- Agent görevleri repository kökünden başlatılır; `README.md`, `TECH_STACK.md`, ilgili ROADMAP fazı ve ilgili AI_RULES dosyaları bağlam olarak okunur.
- Plan mode: önce dosya/etki planı çıkar, kullanıcı onayı gerektiren kararları belirt.
- Agent yalnızca atanmış Issue kapsamını uygular; kapsam genişletme için önce onay ister.
- Terminal komutları ve dosya değişiklikleri görünür, denetlenebilir olmalı.
- Destructive command, force push, production migration, secret erişimi ve dış sistemde yazma işlemi için açık onay gerekir.
- Test/komut sonuçları uydurulmaz; gerçek çıktı raporlanır.
- Her faz sonunda: değişen dosyalar, testler, riskler, kalan TODO ve önerilen sonraki Issue özeti ver.
- Kullanıcı verisi veya `.env` içeriği agent bağlamına gereksiz yere alınmaz.
- UI görevlerinde UX ve Frontend Quality kuralları; API/veri görevlerinde Security ve Performance kuralları zorunludur.
