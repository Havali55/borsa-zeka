// Terminal için Unicode fiyat grafiği (Claude Code'da kod bloğu içinde gösterilir)
import type { Candle } from "../src/lib/types";

const BLOCKS = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

const fmt = (v: number) =>
  v.toLocaleString("tr-TR", { minimumFractionDigits: v >= 1000 ? 0 : 2, maximumFractionDigits: v >= 1000 ? 0 : 2 });

/** Kapanışlardan dolu alan grafiği; opsiyonel yatay seviyeler (destek/direnç) işaretlenir */
export function areaChart(
  candles: Candle[],
  opts: { width?: number; height?: number; levels?: { price: number; label: string }[]; title?: string } = {},
): string {
  const width = Math.max(20, Math.min(opts.width ?? 64, 120));
  const height = Math.max(4, Math.min(opts.height ?? 12, 30));
  if (candles.length < 2) return "(yetersiz veri)";
  // Genişliğe sığdırmak için yeniden örnekle (her sütun = bir zaman dilimi, kapanış değeri)
  const cols: { close: number; time: number }[] = [];
  for (let i = 0; i < width; i++) {
    const idx = Math.min(candles.length - 1, Math.round((i / (width - 1)) * (candles.length - 1)));
    cols.push({ close: candles[idx].close, time: candles[idx].time });
  }
  const levels = opts.levels ?? [];
  const lo = Math.min(...cols.map((c) => c.close), ...levels.map((l) => l.price));
  const hi = Math.max(...cols.map((c) => c.close), ...levels.map((l) => l.price));
  const span = hi - lo || 1;
  const units = height * 8;
  const filled = cols.map((c) => Math.max(1, Math.round(((c.close - lo) / span) * (units - 1)) + 1));
  const levelRow = (p: number) => height - 1 - Math.min(height - 1, Math.floor(((p - lo) / span) * height));

  const labelW = Math.max(fmt(hi).length, fmt(lo).length) + 1;
  const lines: string[] = [];
  if (opts.title) lines.push(opts.title);
  for (let r = 0; r < height; r++) {
    const rowFromBottom = height - 1 - r;
    let line = "";
    for (let c = 0; c < width; c++) {
      const v = filled[c] - rowFromBottom * 8;
      line += v >= 8 ? BLOCKS[8] : v <= 0 ? " " : BLOCKS[v];
    }
    // seviye çizgileri: boş hücrelere kesikli çizgi
    const lv = levels.filter((l) => levelRow(l.price) === r);
    if (lv.length) line = line.replace(/ /g, "·");
    const price = lo + ((rowFromBottom + 0.5) / height) * span;
    const axis = r === 0 ? fmt(hi) : r === height - 1 ? fmt(lo) : r === Math.floor(height / 2) ? fmt(price) : "";
    lines.push(`${axis.padStart(labelW)} │${line}${lv.length ? ` ◂ ${lv.map((l) => l.label).join(", ")}` : ""}`);
  }
  const d = (t: number) => new Date(t * 1000).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "2-digit", timeZone: "Europe/Istanbul" });
  const first = d(cols[0].time), last = d(cols.at(-1)!.time);
  lines.push(`${" ".repeat(labelW)} └${"─".repeat(width)}`);
  lines.push(`${" ".repeat(labelW + 2)}${first}${" ".repeat(Math.max(1, width - first.length - last.length))}${last}`);
  return lines.join("\n");
}

/** Tek satırlık kıvılcım grafiği */
export function sparkline(values: number[], width = 40): string {
  if (values.length < 2) return "";
  const step = values.length / width;
  const pts = values.length <= width ? values : Array.from({ length: width }, (_, i) => values[Math.floor(i * step)]);
  const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  return pts.map((v) => BLOCKS[1 + Math.round(((v - lo) / span) * 7)]).join("");
}

/** -100..+100 skoru terazi olarak: [──────●│──────] */
export function scoreBar(score: number, width = 21): string {
  const mid = Math.floor(width / 2);
  const pos = Math.round(((score + 100) / 200) * (width - 1));
  return (
    "[" +
    Array.from({ length: width }, (_, i) => (i === pos ? "●" : i === mid ? "│" : (i > mid && i < pos) || (i < mid && i > pos) ? "━" : "─")).join("") +
    "]"
  );
}
