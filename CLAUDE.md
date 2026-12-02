@AGENTS.md

# Borsa Zekâ

Borsa İstanbul (BIST) için yapay zekâ aracı. Asıl ürün **Claude Code eklentisi** (`plugin/`): MCP sunucusu + uzman alt ajanlar + `/borsa:*` komutları. Web uygulaması (Next.js) görsel eşlikçidir; ikisi aynı analiz motorunu ve aynı kullanıcı verisini (`~/.borsa-zeka/kullanici.json`) kullanır.

## Yapı
- `src/lib/` — paylaşılan motor (web + MCP): `yahoo.ts` veri (Yahoo Finance, Google News RSS, önbellek), `indicators.ts` saf göstergeler, `analysis.ts` sinyaller + bileşik skor, `backtest.ts`, `scanner.ts`, `agent-tools.ts` araç yürütücüleri, `user-store.ts` kalıcı kullanıcı verisi, `universe.ts` hisse evreni.
- `mcp/server.ts` — MCP sunucusu (Türkçe araç adları). `npm run mcp:build` ile `plugin/server/server.mjs`'e tek dosya olarak paketlenir (`--conditions=react-server`: `server-only` importu yüzünden gerekli). **`src/lib` ya da `mcp/` değişince yeniden paketle.**
- `plugin-dizin/` — Claude Dizini için hafif varyant (hook/script/yerel sunucu yok, uzak MCP). `plugin/` değişince `npm run plugin:dizin` ile yeniden üret, elle düzenleme.
- `plugin/` — Claude Code eklentisi: `agents/` (teknik-analist, temel-analist, haber-analisti, risk-yoneticisi), `skills/` (komite, brifing, hisse, tara, portfoy, strateji, karsilastir, profil), `hooks/` (SessionStart bağlamı), `scripts/` (durum satırı), `output-styles/`.
- `src/app/` — web sayfaları ve API rotaları; `src/components/` — arayüz.

## Komutlar
- `npm run dev` web (3000) · `npm test` birim testler (vitest) · `npx tsc --noEmit -p .` · `npm run build`
- `npm run mcp:build` → `node mcp/test-client.mjs` MCP sunucusunu gerçek istemciyle uçtan uca dener (BORSA_DATA_DIR ile test verisini ayır).
- `claude plugin validate ./plugin` · tek oturumda denemek için `claude --plugin-dir ./plugin`

## Kurallar
- Arayüz ve araç metinleri Türkçe. Sayısal her iddia araç verisinden gelmeli; skor bir özet, karar değil; çıktılar yatırım tavsiyesi değildir.
- Oranlar: motor içinde 0.05 = %5. `Quote.changePercent` ise zaten yüzde (1.2 = %1,2).
- Gösterge/backtest mantığını değiştirirsen `tests/` altına referans testi ekle; backtest ileriye bakmamalı (sinyal kapanışta, işlem ertesi açılışta).
- Yahoo BIST temel verileri tutarsız olabilir: USD raporlayan şirketlerde fiyat oranları kurla düzeltilir, absürt F/K gizlenir.
