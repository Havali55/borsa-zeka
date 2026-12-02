// plugin/ klasöründen Claude Dizini'ne uygun hafif varyantı (plugin-dizin/) üretir.
// Dizin, Verified olmayan kuruluşlardan hook, yerel MCP sunucusu ve script kabul etmez;
// bu varyant yalnızca ajanları, kullanıcı verisi gerektirmeyen komutları, çıktı stilini
// ve uzak MCP sunucusunu (borsa-zeka.vercel.app/api/mcp) içerir.
// Kullanım: node scripts/build-directory-plugin.mjs  (plugin/ değişince yeniden çalıştır)
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SRC = "plugin";
const OUT = "plugin-dizin";
const REMOTE_URL = "https://borsa-zeka.vercel.app/api/mcp";
// Kalıcı kullanıcı verisi (portföy/izleme/profil) ya da yerel script gerektirenler dışarıda.
const SKILLS = ["brifing", "hisse", "karsilastir", "komite", "strateji", "tara"];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, ".claude-plugin"), { recursive: true });

cpSync(join(SRC, "agents"), join(OUT, "agents"), { recursive: true });
cpSync(join(SRC, "output-styles"), join(OUT, "output-styles"), { recursive: true });
for (const s of SKILLS) cpSync(join(SRC, "skills", s), join(OUT, "skills", s), { recursive: true });
cpSync(join(SRC, "LICENSE"), join(OUT, "LICENSE"));
cpSync(join(SRC, ".claude-plugin", "icon.png"), join(OUT, ".claude-plugin", "icon.png"));

const manifest = JSON.parse(readFileSync(join(SRC, ".claude-plugin", "plugin.json"), "utf8"));
manifest.displayName = "Borsa Zekâ";
manifest.description =
  "Borsa Zekâ: Claude'u Borsa İstanbul uzmanına dönüştürür — canlı BIST verisi, 16 teknik gösterge, bileşik teknik skor, piyasa tarayıcı, strateji testi, hisse karşılaştırma, Türkçe haberler ve dört uzman ajanlı yatırım komitesi. Yatırım tavsiyesi değildir.";
manifest.supportUrl = "https://github.com/Havali55/borsa-zeka/issues";
manifest.mcpServers ={ borsa: { type: "http", url: REMOTE_URL } };
writeFileSync(join(OUT, ".claude-plugin", "plugin.json"), JSON.stringify(manifest, null, 2) + "\n");

writeFileSync(
  join(OUT, "README.md"),
  `# Borsa Zekâ (directory edition) — Borsa Istanbul (BIST) analyst for Claude

Turns Claude into a Borsa Istanbul analyst: delayed live quotes, 16 technical indicators, a composite technical score, a market screener, strategy backtests, stock comparison and Turkish news, plus four specialist subagents (technical, fundamental, news, risk) and \`/borsa:*\` commands. The main command, \`/borsa:komite\`, runs all four subagents in parallel as an "investment committee". Output is in Turkish. **This is not investment advice.**

Full documentation and source: https://github.com/Havali55/borsa-zeka

## Commands

\`/borsa:brifing\` market briefing · \`/borsa:hisse THYAO\` single-stock analysis · \`/borsa:komite THYAO\` multi-agent committee · \`/borsa:tara\` screener · \`/borsa:strateji\` backtest · \`/borsa:karsilastir\` comparison

## What it runs, sends and fetches

- **No local code.** This edition contains only Markdown (agents, commands, output style) and connects to the project's remote MCP server at \`${REMOTE_URL}\` (open source: \`src/app/api/mcp/route.ts\` in the repository).
- **Sent to the server:** only the tool arguments Claude passes (ticker symbols, search terms, parameters). The server is stateless and stores no user data; it fetches market data from Yahoo Finance and headlines from Google News RSS.
- The full edition (saved portfolio, watchlist, investor profile, session-start market line, status line) runs locally and is installed from the GitHub marketplace: \`/plugin marketplace add Havali55/borsa-zeka\` then \`/plugin install borsa@borsa-zeka\`.

## License

MIT. See [LICENSE](LICENSE).
`,
);

console.log(`${OUT}/ üretildi: ${SKILLS.length} komut, uzak MCP ${REMOTE_URL}`);
