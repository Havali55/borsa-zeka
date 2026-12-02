// Claude Code durum satırı: canlı BIST şeridi + model ve bağlam kullanımı.
// Kullanım (settings.json): { "statusLine": { "type": "command", "command": "node <yol>/statusline.mjs", "refreshInterval": 60 } }
import { marketState, snapshot, tr } from "./market.mjs";

const C = { reset: "\x1b[0m", dim: "\x1b[2m", up: "\x1b[38;5;43m", down: "\x1b[38;5;203m", gold: "\x1b[38;5;214m", bold: "\x1b[1m" };

let input = {};
try {
  const chunks = [];
  for await (const ch of process.stdin) chunks.push(ch);
  input = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
} catch {}

const parts = [];
const snap = await snapshot({ maxAgeMs: 60_000, timeoutMs: 1500 });
if (snap?.items?.length) {
  for (const x of snap.items) {
    const col = x.chg > 0 ? C.up : x.chg < 0 ? C.down : C.dim;
    const arrow = x.chg > 0 ? "▲" : x.chg < 0 ? "▼" : "•";
    parts.push(`${C.dim}${x.k}${C.reset} ${C.bold}${tr(x.price, x.price > 1000 ? 0 : 2)}${C.reset} ${col}${arrow}${tr(Math.abs(x.chg))}%${C.reset}`);
  }
}
const state = marketState();
const stateCol = state === "seans açık" ? C.up : C.dim;
let line = `${C.gold}◆ Borsa Zekâ${C.reset} ${stateCol}${state}${C.reset}  ${parts.join("  ")}`;

const model = input?.model?.display_name;
const ctx = input?.context_window?.used_percentage;
const tail = [model, typeof ctx === "number" ? `bağlam %${Math.round(ctx)}` : null].filter(Boolean).join(" · ");
if (tail) line += `  ${C.dim}│ ${tail}${C.reset}`;

process.stdout.write(line + "\n");
