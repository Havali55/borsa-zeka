import { z } from "zod";
import { runBacktest, STRATEGIES, type StrategyId } from "@/lib/backtest";
import { resolveSymbol } from "@/lib/agent-tools";
import { profileOf } from "@/lib/market";
import { getHistory } from "@/lib/yahoo";
import { fail, ok } from "../_util";

const Body = z.object({
  symbol: z.string().min(1).max(20),
  range: z.enum(["1y", "2y", "5y", "10y", "max"]).default("5y"),
  strategy: z.enum(STRATEGIES.map((s) => s.id) as [StrategyId, ...StrategyId[]]),
  params: z.record(z.string(), z.number()).default({}),
  commission: z.number().min(0).max(0.05).default(0.002),
  stopLoss: z.number().min(0).max(0.9).default(0),
  takeProfit: z.number().min(0).max(10).default(0),
});

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const b = Body.parse(await req.json());
    const sym = await resolveSymbol(b.symbol);
    const h = await getHistory(sym, b.range, "1d");
    const r = runBacktest(h.candles, {
      strategy: b.strategy,
      params: b.params,
      commission: b.commission,
      stopLoss: b.stopLoss,
      takeProfit: b.takeProfit,
      riskFree: profileOf(sym).riskFree,
    });
    return ok({ symbol: h.symbol, currency: h.currency, ...r });
  } catch (e) {
    return fail(e, 400);
  }
}
