import "server-only";
import { analyze } from "./analysis";
import { profileOf } from "./market";
import { BIST30, STOCKS, US_STOCKS, yahoo } from "./universe";
import { getHistory, mapLimit } from "./yahoo";
import type { Analysis, ScanRow } from "./types";

const g = globalThis as unknown as { __scan?: Map<string, { at: number; rows: ScanRow[]; analyses: Record<string, Analysis> }> };
const store = (g.__scan ??= new Map());
const inflight = new Map<string, Promise<ScanResult>>();

export type ScanResult = { at: number; rows: ScanRow[]; analyses: Record<string, Analysis> };

/** bist30 / all: BIST evreni (BIST 100 ölçütü, TL faizi); abd: ABD büyük şirketleri (S&P 500 ölçütü, USD faizi) */
export type Universe = "bist30" | "all" | "abd";

export async function scan(universe: Universe = "all"): Promise<ScanResult> {
  const key = universe;
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit;
  const running = inflight.get(key);
  if (running) return running;
  const p = runScan(universe).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

async function runScan(universe: Universe): Promise<ScanResult> {
  const key = universe;
  const list = universe === "bist30" ? BIST30 : universe === "abd" ? US_STOCKS : STOCKS;
  const prof = profileOf(yahoo(list[0].code));
  const bench = await getHistory(prof.benchmark, "2y", "1d").catch(() => null);
  const analyses: Record<string, Analysis> = {};
  const rows = await mapLimit(list, 10, async (s) => {
    const h = await getHistory(yahoo(s.code), "2y", "1d");
    if (h.candles.length < 60) return null;
    const a = analyze(s.code, h.candles, bench?.candles, { riskFree: prof.riskFree, session: prof.session });
    analyses[s.code] = a;
    const row: ScanRow = {
      symbol: s.code,
      name: s.name,
      sector: s.sector,
      price: a.price,
      changePercent: a.changePercent,
      score: a.score,
      rating: a.rating,
      rsi: a.indicators.rsi14,
      adx: a.indicators.adx14,
      volumeRatio: a.indicators.volumeRatio,
      m1: a.returns.m1,
      m3: a.returns.m3,
      y1: a.returns.y1,
      volatility: a.risk.volatilityAnnual,
      fromHigh52: a.risk.fromHigh52,
      trend: a.trend.long,
      topSignals: a.signals.slice(0, 4).map((x) => ({ label: x.label, bias: x.bias })),
      sparkline: h.candles.slice(-60).map((c) => +c.close.toFixed(4)),
    };
    return row;
  });
  const result = { at: Date.now(), rows: rows.filter((r): r is ScanRow => r != null), analyses };
  // Veri kaynağı aksadıysa (çoğu hisse başarısız) sonucu önbelleğe alma; bir sonraki istek yeniden denesin
  if (result.rows.length >= list.length * 0.6) store.set(key, result);
  else if (!result.rows.length) throw new Error("Piyasa verisi şu an alınamıyor (veri kaynağı yanıt vermedi). Biraz sonra tekrar deneyin.");
  return result;
}
