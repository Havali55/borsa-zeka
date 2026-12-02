import type { NextRequest } from "next/server";
import { analyze, chartSeries } from "@/lib/analysis";
import { resolveSymbol } from "@/lib/agent-tools";
import { profileOf } from "@/lib/market";
import { codeOf, findStock } from "@/lib/universe";
import { getHistory, type Interval, type Range } from "@/lib/yahoo";
import { fail, ok } from "../../_util";

const RANGES: Range[] = ["1d", "5d", "1mo", "3mo", "6mo", "1y", "2y", "5y", "10y", "max"];
const INTERVALS: Interval[] = ["5m", "15m", "30m", "60m", "1d", "1wk", "1mo"];

export async function GET(req: NextRequest, ctx: RouteContext<"/api/stock/[symbol]">) {
  try {
    const { symbol } = await ctx.params;
    const sym = await resolveSymbol(decodeURIComponent(symbol));
    const prof = profileOf(sym);
    const sp = req.nextUrl.searchParams;
    const range = (RANGES.includes(sp.get("range") as Range) ? sp.get("range") : "1y") as Range;
    const interval = (INTERVALS.includes(sp.get("interval") as Interval) ? sp.get("interval") : "1d") as Interval;
    // Analiz her zaman 2 yıllık günlük veriyle yapılır (200G ortalama için yeterli geçmiş)
    const [daily, chart, bench] = await Promise.all([
      getHistory(sym, "2y", "1d"),
      getHistory(sym, range, interval),
      sym === prof.benchmark ? Promise.resolve(null) : getHistory(prof.benchmark, "2y", "1d").catch(() => null),
    ]);
    if (!daily.candles.length) throw new Error("Veri yok");
    const code = codeOf(sym);
    const analysis = analyze(code, daily.candles, bench?.candles, { riskFree: prof.riskFree, session: prof.session });
    // Günlük grafikte göstergeler 2y veriden hesaplanıp aralığa kırpılır (ısınma süresi kaybolmasın)
    const useDaily = interval === "1d" && ["1mo", "3mo", "6mo", "1y", "2y"].includes(range);
    const base = useDaily ? daily.candles : chart.candles;
    const from = chart.candles[0]?.time ?? 0;
    const series = chartSeries(base);
    const clipped = Object.fromEntries(
      Object.entries(series).map(([k, v]) => [k, useDaily ? (v as { time: number }[]).filter((x) => x.time >= from) : v]),
    );
    const meta = findStock(sym);
    return ok(
      {
        symbol: sym,
        code,
        name: meta?.name ?? daily.name ?? sym,
        sector: meta?.sector ?? null,
        currency: daily.currency,
        market: prof.market,
        benchmark: prof.benchmarkName,
        range,
        interval,
        candles: chart.candles,
        series: clipped,
        analysis,
      },
      30,
    );
  } catch (e) {
    return fail(e, 404);
  }
}
