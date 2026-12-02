# Katkı rehberi / Contributing

Katkılar memnuniyetle karşılanır — yeni göstergeler, veri kaynakları, Claude Code komutları, uzman alt ajanlar, çeviriler, hata düzeltmeleri.

## Kurulum
```bash
git clone https://github.com/Havali55/borsa-zeka.git
cd borsa-zeka
npm install
npm test
```

## Eklentiyi yerelde denemek
```bash
npm run mcp:build                 # src/lib + mcp → plugin/server/server.mjs
node mcp/test-client.mjs          # 15 aracı gerçek MCP istemcisiyle dener
claude --plugin-dir ./plugin      # eklentiyi tek oturum için yükler
```
Web uygulaması: `npm run dev` → http://localhost:3000

## Yapı
- `src/lib/` — paylaşılan analiz motoru (web + MCP). Göstergeler saf fonksiyonlardır ve `tests/` altında referans değerlerle test edilir.
- `mcp/server.ts` — MCP araçları. `plugin/` — Claude Code eklentisi (alt ajanlar, komutlar, kancalar).
- Ayrıntı: [CLAUDE.md](CLAUDE.md)

## Kurallar
- Arayüz, araç açıklamaları ve komut metinleri Türkçe.
- `src/lib` ya da `mcp/` değişirse `npm run mcp:build` çalıştırıp `plugin/server/server.mjs` dosyasını da commit et (CI kontrol eder).
- Backtest asla ileriye bakmamalı: sinyal kapanışta, işlem ertesi açılışta.
- Hiçbir çıktı yatırım tavsiyesi gibi sunulmamalı.

PR açmadan önce: `npx tsc --noEmit -p . && npx eslint src mcp && npm test`.
