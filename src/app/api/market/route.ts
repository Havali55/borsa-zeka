import { getQuotes } from "@/lib/yahoo";
import { MACRO, STOCKS, yahoo } from "@/lib/universe";
import { fail, ok } from "../_util";

import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    const [macro, stocks] = await Promise.all([
      getQuotes(MACRO.map((m) => m.symbol)),
      getQuotes(STOCKS.map((s) => yahoo(s.code))),
    ]);
    const meta = new Map(STOCKS.map((s) => [yahoo(s.code), s]));
    const rows = stocks
      .filter((q) => q.price > 0)
      .map((q) => {
        const m = meta.get(q.symbol);
        return { ...q, code: m?.code ?? q.symbol, sector: m?.sector ?? "Diğer", shortName: m?.name ?? q.name, bist30: !!m?.bist30 };
      });
    const adv = rows.filter((r) => r.changePercent > 0).length;
    const dec = rows.filter((r) => r.changePercent < 0).length;
    const agg: Record<string, { sector: string; change: number; cap: number; count: number }> = {};
    for (const r of rows) {
      const s = (agg[r.sector] ??= { sector: r.sector, change: 0, cap: 0, count: 0 });
      const w = r.marketCap || 1;
      s.change += r.changePercent * w;
      s.cap += w;
      s.count++;
    }
    const sectors = Object.values(agg)
      .map((s) => ({ sector: s.sector, changePercent: s.change / s.cap, marketCap: s.cap, count: s.count }))
      .sort((a, b) => b.changePercent - a.changePercent);
    return ok(
      {
        macro: MACRO.map((m) => ({ ...m, quote: macro.find((q) => q.symbol === m.symbol) ?? null })),
        stocks: rows,
        breadth: { advancing: adv, declining: dec, unchanged: rows.length - adv - dec },
        sectors,
        at: Date.now(),
      },
      15,
    );
  } catch (e) {
    return fail(e);
  }
}
