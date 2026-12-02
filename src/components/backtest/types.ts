import type { BacktestResult, StrategyId } from "@/lib/backtest";
import { num, pct } from "@/lib/format";

/** POST /api/backtest yanıtı. JSON'da Infinity -> null olduğundan profitFactor null olabilir. */
export type BacktestResponse = Omit<BacktestResult, "metrics"> & {
  symbol: string;
  metrics: Omit<BacktestResult["metrics"], "profitFactor"> & { profitFactor: number | null };
};

export type RangeId = "1y" | "2y" | "5y" | "10y";

export const RANGES: { value: RangeId; label: string; years: number }[] = [
  { value: "1y", label: "1Y", years: 1 },
  { value: "2y", label: "2Y", years: 2 },
  { value: "5y", label: "5Y", years: 5 },
  { value: "10y", label: "10Y", years: 10 },
];

export interface RunConfig {
  symbol: string;
  range: RangeId;
  strategy: StrategyId;
  params: Record<string, number>;
  commission: number; // oran
  stopLoss: number; // oran, 0 = kapalı
  takeProfit: number;
}

export async function postBacktest(cfg: RunConfig, signal?: AbortSignal): Promise<BacktestResponse> {
  const r = await fetch("/api/backtest", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cfg),
    signal,
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(friendlyError(j?.error, cfg.symbol));
  return j as BacktestResponse;
}

function friendlyError(msg: string | undefined, symbol: string) {
  if (!msg) return "Test çalıştırılamadı. Biraz sonra tekrar dene.";
  if (/veri alınamadı|404|not found/i.test(msg)) return `${symbol} için fiyat verisi bulunamadı. Kodu kontrol et (ör. THYAO, ASELS).`;
  return msg;
}

/** Büyük getirilerde ondalığı kıs: 3.12 -> "+%312", 0.123 -> "+%12,3" */
export const ret = (v: number | null | undefined, signed = true) => pct(v, v != null && Math.abs(v) >= 1 ? 0 : 1, signed);

export function profitFactorText(pf: number | null, trades: number) {
  if (!trades) return "—";
  if (pf == null || !Number.isFinite(pf)) return "∞";
  return num(pf, 2);
}

/** Bir değer serisinin en derin düşüşü (negatif oran) */
export function maxDrawdownOf(values: number[]) {
  let peak = -Infinity, mdd = 0;
  for (const v of values) {
    peak = Math.max(peak, v);
    if (peak > 0) mdd = Math.min(mdd, v / peak - 1);
  }
  return mdd;
}

// --- Türkçe ek uyumu: "%38'den", "%21'e", "%40'a" ---
const ONES = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];

function lastWord(n: number) {
  if (n === 0) return ONES[0];
  if (n % 10) return ONES[n % 10];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return "yüz";
  return "bin";
}

/** Biçimlenmiş sayıya (ör. "%38" ya da "%12,5") ablatif ("den") ya da datif ("e") ekini uyumlu ekler */
export function withSuffix(formatted: string, kind: "den" | "e") {
  const m = formatted.match(/(\d[\d.]*)(?:,(\d+))?\D*$/);
  const n = m ? Number((m[2] ?? m[1]).replace(/\./g, "")) : 0;
  const w = lastWord(n);
  const vowels = [...w].filter((ch) => "aıoueiöü".includes(ch));
  const back = "aıou".includes(vowels.at(-1) ?? "e");
  const endCh = w.at(-1) ?? "";
  if (kind === "den") return `${formatted}'${"fstkçşhp".includes(endCh) ? "t" : "d"}${back ? "an" : "en"}`;
  return `${formatted}'${"aıoueiöü".includes(endCh) ? "y" : ""}${back ? "a" : "e"}`;
}
