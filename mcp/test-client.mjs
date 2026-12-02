// MCP sunucusunu gerçek bir istemciyle uçtan uca dener: node mcp/test-client.mjs
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const dataDir = process.env.BORSA_DATA_DIR;
const t = new StdioClientTransport({ command: process.execPath, args: ["plugin/server/server.mjs"], env: { ...process.env, BORSA_DATA_DIR: dataDir ?? "" } });
const c = new Client({ name: "test", version: "1" });
await c.connect(t);
const info = c.getServerVersion();
const instr = c.getInstructions();
const { tools } = await c.listTools();
console.log(`${info.name} ${info.version} — ${tools.length} araç; talimat ${instr?.length ?? 0} karakter`);
const calls = [
  ["piyasa_ozeti", {}],
  ["anlik_fiyat", { semboller: ["THYAO", "USDTRY=X", "BTC-USD"] }],
  ["hisse_analizi", { sembol: "ASELS" }],
  ["terminal_grafik", { sembol: "THYAO", donem: "1y", genislik: 60, yukseklik: 10 }],
  ["piyasa_tarama", { rsi_en_fazla: 35, limit: 5 }],
  ["sektor_gorunumu", {}],
  ["strateji_karsilastir", { sembol: "TUPRS", donem: "2y" }],
  ["hisse_karsilastir", { semboller: ["THYAO", "PGSUS", "BTC-USD"], donem: "6mo" }],
  ["haberler", { sorgu: "ASELS", limit: 3 }],
  ["yatirimci_profili", { islem: "guncelle", risk: "orta", vade: "orta", sermaye_tl: 500000 }],
  ["portfoy_guncelle", { islem: "ekle", sembol: "THYAO", adet: 100, maliyet: 290 }],
  ["portfoy_guncelle", { islem: "ekle", sembol: "THYAO", adet: 100, maliyet: 310 }],
  ["portfoy_guncelle", { islem: "ekle", sembol: "BIMAS", adet: 50 }],
  ["portfoy_analizi", {}],
  ["izleme_listesi", { islem: "ekle", semboller: ["ASELS", "GARAN"] }],
  ["strateji_testi", { sembol: "GARAN", strateji: "donchian", parametreler: { entry: 20.5 } }],
  ["hisse_analizi", { sembol: "YOKBOYLE" }],
];
for (const [name, args] of calls) {
  const t0 = Date.now();
  const r = await c.callTool({ name, arguments: args });
  const text = r.content?.[0]?.text ?? "";
  const show = name === "terminal_grafik" ? "\n" + text : text.replace(/\s+/g, " ").slice(0, 230);
  console.log(`\n[${name}] ${Date.now() - t0}ms ${r.isError ? "HATA" : "ok"} ${text.length}b: ${show}`);
}
await c.close();
