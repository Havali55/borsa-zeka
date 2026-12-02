---
name: durum-satiri
description: "Claude Code'un alt satırına canlı BIST şeridini (BIST100, USD/TRY, EUR/TRY, ons altın, seans durumu, model ve bağlam kullanımı) kurar."
disable-model-invocation: true
---
# Canlı BIST durum satırını kur

1. Betiğin mutlak yolunu belirle: `${CLAUDE_SKILL_DIR}/../../scripts/statusline.mjs`. Yolu normalize et (`..` parçalarını çöz) ve ters eğik çizgileri `/` yap. Dosyanın var olduğunu doğrula.
2. Kullanıcı ayar dosyasını oku: `~/.claude/settings.json` (yoksa `{}` kabul et).
   - Zaten bir `statusLine` varsa, mevcut değeri göster ve değiştirmeden önce kullanıcıya sor.
3. Diğer tüm anahtarları koruyarak yalnızca şunu ekle/güncelle ve dosyayı geçerli JSON olarak yaz:
   ```json
   "statusLine": { "type": "command", "command": "node \"<MUTLAK_YOL>\"", "padding": 0, "refreshInterval": 60 }
   ```
4. Betiği bir kez çalıştırıp çıktının geldiğini doğrula: `echo {} | node "<MUTLAK_YOL>"`.
5. Kullanıcıya tek satırla söyle: durum satırı bir sonraki mesajda görünecek; kaldırmak için `statusLine` anahtarını silmesi yeterli.
