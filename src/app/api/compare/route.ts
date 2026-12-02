import type { NextRequest } from "next/server";
import { dayKey } from "@/lib/analysis";
import * as I from "@/lib/indicators";
import { yahoo } from "@/lib/universe";
import { getHistory, type Range } from "@/lib/yahoo";
import { fail, ok } from "../_util";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const symbols = (sp.get("symbols") ?? "")
      .split(",")
      .filter(Boolean)
      .slice(0, 8)
      .map((s) => yahoo(s.toUpperCase()));
    const r = sp.get("range") ?? "";
    const range = (["1mo", "3mo", "6mo", "1y", "2y", "5y"].includes(r) ? r : "1y") as Range;
    const hs = await Promise.all(symbols.map((s) => getHistory(s, range, "1d").catch(() => null)));
    const valid = hs.filter((h): h is NonNullable<typeof h> => !!h && h.candles.length > 5);
    if (!valid.length) return ok({ symbols: [], series: [], correlation: [], stats: [] });
    const maps = valid.map((h) => new Map(h.candles.map((c) => [dayKey(c.time), c])));
    // Tüm enstrümanların ortak işlem günleri
    const days = [...maps[0].keys()].filter((d) => maps.every((m) => m.has(d))).sort();
    const closes = maps.map((m) => days.map((d) => m.get(d)!.close));
    const series = valid.map((h, i) => ({
      symbol: h.symbol,
      points: days.map((d, j) => ({ time: maps[i].get(d)!.time, value: (closes[i][j] / closes[i][0] - 1) * 100 })),
    }));
    const rets = closes.map((c) => I.dailyReturns(c));
    const correlation = rets.map((a) => rets.map((b) => pearson(a, b)));
    const stats = valid.map((h, i) => {
      const vol = I.std(rets[i]) * Math.sqrt(252);
      const total = closes[i].at(-1)! / closes[i][0] - 1;
      return { symbol: h.symbol, totalReturn: total, volatility: vol, maxDrawdown: I.maxDrawdown(closes[i]), returnPerRisk: vol ? total / vol : 0 };
    });
    return ok({ symbols: valid.map((h) => h.symbol), series, correlation, stats }, 120);
  } catch (e) {
    return fail(e);
  }
}

function pearson(a: number[], b: number[]) {
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  const ma = I.mean(a.slice(0, n)), mb = I.mean(b.slice(0, n));
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}
