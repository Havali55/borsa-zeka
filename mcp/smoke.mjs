// Ağ gerektirmeyen duman testi: paketlenmiş MCP sunucusu açılıyor ve araçlarını listeliyor mu?
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const c = new Client({ name: "smoke", version: "1" });
await c.connect(new StdioClientTransport({ command: process.execPath, args: ["plugin/server/server.mjs"] }));
const { tools } = await c.listTools();
await c.close();
const expected = ["piyasa_ozeti", "hisse_analizi", "terminal_grafik", "piyasa_tarama", "strateji_testi", "haberler", "portfoy_analizi", "yatirimci_profili"];
const missing = expected.filter((n) => !tools.some((t) => t.name === n));
if (tools.length < 15 || missing.length) {
  console.error(`MCP duman testi başarısız: ${tools.length} araç, eksik: ${missing.join(", ")}`);
  process.exit(1);
}
console.log(`MCP duman testi tamam: ${tools.length} araç`);
