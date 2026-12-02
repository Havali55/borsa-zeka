import "server-only";
import { z } from "zod";
import { analyze, dayKey } from "./analysis";
import { runBacktest, STRATEGIES, type StrategyId } from "./backtest";
import * as I from "./indicators";
import { scan } from "./scanner";
import { findStock, MACRO, STOCKS, yahoo } from "./universe";
import { getFundamentals, getHistory, getNews, getQuotes, type Interval, type Range } from "./yahoo";

const r2 = (x: number | null | undefined, d = 2) => (x == null || !Number.isFinite(x) ? null : +x.toFixed(d));
const pc = (x: number | null | undefined) => (x == null || !Number.isFinite(x) ? null : `${(x * 100).toFixed(2)}%`);

// ---------------- Araç tanımları (Claude'a gösterilen) ----------------
export const TOOL_DEFS = [
  {
    name: "analyze_stock",
    description:
      "Bir BIST hissesinin (veya endeks/döviz/emtia) kapsamlı teknik analizini döndürür: bileşik teknik skor (-100..+100), alt skorlar, trend, tüm göstergeler (RSI, MACD, ADX, Bollinger, Stokastik, MFI, CCI, ATR), aktif sinyaller, destek/direnç, Fibonacci, getiriler, risk metrikleri (volatilite, beta, Sharpe, VaR, max düşüş) ve ATR tabanlı stop/hedef önerisi. Hisse yorumlamadan önce mutlaka bunu çağır.",
    input_schema: {
      type: "object" as const,
      properties: {
        symbol: { type: "string", description: "BIST kodu (THYAO) veya Yahoo sembolü (XU100.IS, USDTRY=X, GC=F)" },
        include_fundamentals: { type: "boolean", description: "Temel verileri (F/K, PD/DD, ROE, marjlar, borçluluk, analist hedefi) ekle. Varsayılan true." },
      },
      required: ["symbol"],
      additionalProperties: false,
    },
  },
  {
    name: "get_price_history",
    description:
      "Fiyat geçmişini sıkıştırılmış biçimde döndürür (tarih, açılış, yüksek, düşük, kapanış, hacim). Formasyon ya da belirli tarihlerdeki hareketleri incelemek için kullan. En fazla 120 bar döner.",
    input_schema: {
      type: "object" as const,
      properties: {
        symbol: { type: "string" },
        range: { type: "string", enum: ["5d", "1mo", "3mo", "6mo", "1y", "2y", "5y"] },
        interval: { type: "string", enum: ["15m", "60m", "1d", "1wk", "1mo"] },
      },
      required: ["symbol", "range", "interval"],
      additionalProperties: false,
    },
  },
  {
    name: "scan_market",
    description:
      "BIST evrenini (~130 hisse) tarar ve teknik skora göre sıralı tablo döndürür. Fırsat arama, en güçlü/zayıf hisseler, aşırı satım, hacim patlaması, sektör filtresi gibi sorular için kullan.",
    input_schema: {
      type: "object" as const,
      properties: {
        universe: { type: "string", enum: ["bist30", "all"], description: "Varsayılan all" },
        sort_by: { type: "string", enum: ["score", "-score", "rsi", "-rsi", "m1", "-m1", "m3", "-m3", "y1", "-y1", "volumeRatio", "volatility", "-volatility", "changePercent", "-changePercent"], description: "Sıralama alanı; '-' öneki artan sıralama demektir. Varsayılan score (azalan)." },
        sector: { type: "string", description: "Sektör filtresi (ör. Bankacılık, Enerji, Savunma, Holding, Metal, Perakende, GYO...)" },
        min_score: { type: "number" },
        max_rsi: { type: "number" },
        min_rsi: { type: "number" },
        limit: { type: "number", description: "Döndürülecek satır sayısı (varsayılan 15, en fazla 40)" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "market_overview",
    description:
      "Piyasanın anlık resmi: BIST100/BIST30/Banka/Sınai endeksleri, Dolar/TL, Euro/TL, altın, Brent, Bitcoin, S&P 500, piyasa genişliği (yükselen/düşen), sektör performansları, günün en çok yükselen/düşen ve en hacimli hisseleri.",
    input_schema: { type: "object" as const, properties: {}, additionalProperties: false },
  },
  {
    name: "run_backtest",
    description: `Bir hissede strateji geriye dönük testi çalıştırır (komisyon dahil, sinyal ertesi gün açılışta). Stratejiler: ${STRATEGIES.map((s) => `${s.id} (${s.name}; parametreler: ${s.params.map((p) => `${p.key}=${p.default}`).join(", ")})`).join("; ")}.`,
    input_schema: {
      type: "object" as const,
      properties: {
        symbol: { type: "string" },
        strategy: { type: "string", enum: STRATEGIES.map((s) => s.id) },
        params: { type: "object", description: "Strateji parametreleri; boş bırakılırsa varsayılanlar", additionalProperties: { type: "number" } },
        range: { type: "string", enum: ["1y", "2y", "5y", "10y"] },
        stop_loss: { type: "number", description: "Zarar durdur oranı, ör. 0.08 = %8. 0 = yok" },
        take_profit: { type: "number", description: "Kâr al oranı, ör. 0.2 = %20. 0 = yok" },
      },
      required: ["symbol", "strategy"],
      additionalProperties: false,
    },
  },
  {
    name: "compare_stocks",
    description: "2-8 enstrümanı karşılaştırır: dönem getirisi, yıllık volatilite, max düşüş, getiri/risk oranı ve günlük getiri korelasyon matrisi. Portföy çeşitlendirmesi ve göreceli güç için kullan.",
    input_schema: {
      type: "object" as const,
      properties: {
        symbols: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 8 },
        range: { type: "string", enum: ["1mo", "3mo", "6mo", "1y", "2y", "5y"] },
      },
      required: ["symbols"],
      additionalProperties: false,
    },
  },
  {
    name: "get_news",
    description:
      "Türkçe haber başlıklarını hızlıca getirir (son 60 gün, Google News; en yeni önce). Bir hisse kodu (ör. THYAO) veya konu (ör. 'TCMB faiz kararı', 'borsa istanbul') ver. Başlıklar yeterli değilse ayrıntı için web_search kullan.",
    input_schema: {
      type: "object" as const,
      properties: { query: { type: "string" }, limit: { type: "number", description: "En fazla 20, varsayılan 10" } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "analyze_portfolio",
    description:
      "Kullanıcının portföyünü analiz eder: güncel değer, kâr/zarar, ağırlıklar, sektör dağılımı, her pozisyonun teknik skoru, portföy volatilitesi ve beta'sı, korelasyon yoğunlaşması. Pozisyonlar verilmezse kullanıcının uygulamadaki kayıtlı portföyü kullanılır.",
    input_schema: {
      type: "object" as const,
      properties: {
        positions: {
          type: "array",
          items: {
            type: "object",
            properties: { symbol: { type: "string" }, quantity: { type: "number" }, cost: { type: "number", description: "Birim maliyet" } },
            required: ["symbol", "quantity"],
            additionalProperties: false,
          },
        },
      },
      additionalProperties: false,
    },
  },
];

// ---------------- Girdi şemaları (doğrulama) ----------------
const S = {
  analyze_stock: z.object({ symbol: z.string().min(1), include_fundamentals: z.boolean().optional() }),
  get_price_history: z.object({ symbol: z.string().min(1), range: z.enum(["5d", "1mo", "3mo", "6mo", "1y", "2y", "5y"]), interval: z.enum(["15m", "60m", "1d", "1wk", "1mo"]) }),
  scan_market: z.object({
    universe: z.enum(["bist30", "all"]).optional(),
    sort_by: z.string().optional(),
    sector: z.string().optional(),
    min_score: z.number().optional(),
    max_rsi: z.number().optional(),
    min_rsi: z.number().optional(),
    limit: z.number().optional(),
  }),
  market_overview: z.object({}).passthrough(),
  run_backtest: z.object({
    symbol: z.string(),
    strategy: z.enum(STRATEGIES.map((s) => s.id) as [StrategyId, ...StrategyId[]]),
    params: z.record(z.string(), z.number()).optional(),
    range: z.enum(["1y", "2y", "5y", "10y"]).optional(),
    stop_loss: z.number().min(0).max(0.9).optional(),
    take_profit: z.number().min(0).max(10).optional(),
  }),
  compare_stocks: z.object({ symbols: z.array(z.string()).min(2).max(8), range: z.enum(["1mo", "3mo", "6mo", "1y", "2y", "5y"]).optional() }),
  get_news: z.object({ query: z.string().min(1).max(100), limit: z.number().optional() }),
  analyze_portfolio: z.object({ positions: z.array(z.object({ symbol: z.string(), quantity: z.number(), cost: z.number().optional() })).optional() }),
};

export type ToolName = keyof typeof S;
export interface ToolContext {
  portfolio?: { symbol: string; quantity: number; cost?: number }[];
}

export function validateToolInput(name: string, input: unknown) {
  const schema = S[name as ToolName];
  if (!schema) return { ok: false as const, error: `Bilinmeyen araç: ${name}` };
  const r = schema.safeParse(input);
  return r.success ? { ok: true as const, data: r.data } : { ok: false as const, error: r.error.message };
}

export async function executeTool(name: string, input: unknown, ctx: ToolContext): Promise<unknown> {
  switch (name as ToolName) {
    case "analyze_stock": {
      const { symbol, include_fundamentals = true } = S.analyze_stock.parse(input);
      const sym = yahoo(symbol.toUpperCase());
      const [h, bench, f] = await Promise.all([
        getHistory(sym, "2y", "1d"),
        getHistory("XU100.IS", "2y", "1d").catch(() => null),
        include_fundamentals && sym.endsWith(".IS") && !sym.startsWith("XU") ? getFundamentals(sym).catch(() => null) : Promise.resolve(null),
      ]);
      const a = analyze(symbol.toUpperCase(), h.candles, bench?.candles);
      return {
        symbol: sym,
        name: findStock(sym)?.name ?? h.name,
        sector: findStock(sym)?.sector,
        currency: h.currency,
        last_bar_date: dayKey(a.asOf),
        price: r2(a.price, 4),
        change_1d: pc(a.changePercent),
        technical_score: a.score,
        rating: a.rating,
        sub_scores: a.subScores,
        trend: a.trend,
        indicators: Object.fromEntries(Object.entries(a.indicators).map(([k, v]) => [k, r2(v as number | null, 4)])),
        returns: Object.fromEntries(Object.entries(a.returns).map(([k, v]) => [k, pc(v)])),
        risk: {
          volatility_annual: pc(a.risk.volatilityAnnual),
          max_drawdown_1y: pc(a.risk.maxDrawdown),
          sharpe_vs_tl_rf: r2(a.risk.sharpe),
          sortino: r2(a.risk.sortino),
          beta_vs_xu100: r2(a.risk.beta),
          daily_var95: pc(a.risk.var95),
          high_52w: r2(a.risk.high52),
          low_52w: r2(a.risk.low52),
          from_52w_high: pc(a.risk.fromHigh52),
        },
        support_resistance: a.levels.map((l) => ({ ...l, price: r2(l.price) })),
        fibonacci_52w: a.fibonacci.map((f) => ({ ...f, price: r2(f.price) })),
        signals: a.signals.map((s) => ({ label: s.label, detail: s.detail, bias: s.bias, weight: s.weight })),
        atr_stop_suggestion: r2(a.stopSuggestion),
        atr_target_suggestion: r2(a.targetSuggestion),
        fundamentals: f
          ? {
              sector: f.sector, industry: f.industry, market_cap: f.marketCap, pe: r2(f.pe), forward_pe: r2(f.forwardPe), pb: r2(f.pb), ps: r2(f.ps),
              ev_ebitda: r2(f.evToEbitda), dividend_yield: pc(f.dividendYield), roe: pc(f.roe), roa: pc(f.roa), profit_margin: pc(f.profitMargin),
              operating_margin: pc(f.operatingMargin), revenue_growth: pc(f.revenueGrowth), earnings_growth: pc(f.earningsGrowth),
              debt_to_equity: r2(f.debtToEquity), current_ratio: r2(f.currentRatio), free_cashflow: f.freeCashflow,
              analyst_target_mean: r2(f.targetMeanPrice), analyst_recommendation: f.recommendationKey, analyst_count: f.analystCount,
              financial_currency: f.financialCurrency, business: f.summary?.slice(0, 600),
            }
          : null,
      };
    }
    case "get_price_history": {
      const { symbol, range, interval } = S.get_price_history.parse(input);
      const h = await getHistory(yahoo(symbol.toUpperCase()), range as Range, interval as Interval);
      const bars = h.candles.slice(-120);
      return {
        symbol: h.symbol,
        currency: h.currency,
        columns: ["date", "open", "high", "low", "close", "volume"],
        bars: bars.map((c) => [interval.endsWith("m") ? new Date(c.time * 1000).toISOString().slice(0, 16) : dayKey(c.time), r2(c.open), r2(c.high), r2(c.low), r2(c.close), Math.round(c.volume)]),
        truncated: h.candles.length > 120,
      };
    }
    case "scan_market": {
      const p = S.scan_market.parse(input);
      const { rows } = await scan(p.universe ?? "all");
      let list = rows;
      if (p.sector) list = list.filter((r) => r.sector.toLocaleLowerCase("tr").includes(p.sector!.toLocaleLowerCase("tr")));
      if (p.min_score != null) list = list.filter((r) => r.score >= p.min_score!);
      if (p.max_rsi != null) list = list.filter((r) => (r.rsi ?? 50) <= p.max_rsi!);
      if (p.min_rsi != null) list = list.filter((r) => (r.rsi ?? 50) >= p.min_rsi!);
      const sb = p.sort_by ?? "score";
      const asc = sb.startsWith("-");
      const key = sb.replace(/^-/, "") as keyof (typeof rows)[number];
      list = [...list].sort((a, b) => {
        const x = (a[key] as number | null) ?? -Infinity, y = (b[key] as number | null) ?? -Infinity;
        return asc ? x - y : y - x;
      });
      const lim = Math.min(Math.max(p.limit ?? 15, 1), 40);
      return {
        scanned: rows.length,
        matched: list.length,
        rows: list.slice(0, lim).map((r) => ({
          symbol: r.symbol, name: r.name, sector: r.sector, price: r2(r.price), chg_1d: pc(r.changePercent), score: r.score, rating: r.rating,
          rsi: r2(r.rsi, 1), adx: r2(r.adx, 1), vol_ratio: r2(r.volumeRatio), m1: pc(r.m1), m3: pc(r.m3), y1: pc(r.y1), vol_ann: pc(r.volatility),
          from_52w_high: pc(r.fromHigh52), signals: r.topSignals.map((s) => s.label),
        })),
      };
    }
    case "market_overview": {
      const [macro, stocks] = await Promise.all([getQuotes(MACRO.map((m) => m.symbol)), getQuotes(STOCKS.map((s) => yahoo(s.code)))]);
      const live = stocks.filter((s) => s.price > 0);
      const bySym = new Map(STOCKS.map((s) => [yahoo(s.code), s]));
      const sectors: Record<string, { c: number; w: number }> = {};
      for (const q of live) {
        const sec = bySym.get(q.symbol)?.sector ?? "Diğer";
        const w = q.marketCap || 1;
        sectors[sec] ??= { c: 0, w: 0 };
        sectors[sec].c += q.changePercent * w;
        sectors[sec].w += w;
      }
      const mv = (q: (typeof live)[number]) => ({ symbol: q.symbol.replace(".IS", ""), price: r2(q.price), chg: `${q.changePercent.toFixed(2)}%`, turnover_mn_tl: r2((q.price * q.volume) / 1e6, 0) });
      return {
        as_of: new Date().toISOString(),
        indices_and_macro: macro.map((q) => ({ symbol: q.symbol, name: MACRO.find((m) => m.symbol === q.symbol)?.name, price: r2(q.price, 4), chg: `${q.changePercent.toFixed(2)}%`, market_state: q.marketState })),
        breadth: { advancing: live.filter((q) => q.changePercent > 0).length, declining: live.filter((q) => q.changePercent < 0).length, total: live.length },
        sectors: Object.entries(sectors).map(([s, v]) => ({ sector: s, chg: `${(v.c / v.w).toFixed(2)}%` })).sort((a, b) => parseFloat(b.chg) - parseFloat(a.chg)),
        top_gainers: [...live].sort((a, b) => b.changePercent - a.changePercent).slice(0, 8).map(mv),
        top_losers: [...live].sort((a, b) => a.changePercent - b.changePercent).slice(0, 8).map(mv),
        most_traded: [...live].sort((a, b) => b.price * b.volume - a.price * a.volume).slice(0, 8).map(mv),
      };
    }
    case "run_backtest": {
      const p = S.run_backtest.parse(input);
      const h = await getHistory(yahoo(p.symbol.toUpperCase()), (p.range ?? "5y") as Range, "1d");
      const r = runBacktest(h.candles, { strategy: p.strategy, params: p.params ?? {}, stopLoss: p.stop_loss, takeProfit: p.take_profit });
      const m = r.metrics;
      return {
        symbol: h.symbol, strategy: p.strategy, period: `${dayKey(h.candles[0].time)} → ${dayKey(h.candles.at(-1)!.time)}`, commission: "0.2% tek yön",
        total_return: pc(m.totalReturn), buy_and_hold: pc(m.buyHoldReturn), cagr: pc(m.cagr), max_drawdown: pc(m.maxDrawdown), sharpe: r2(m.sharpe),
        trades: m.trades, win_rate: pc(m.winRate), profit_factor: Number.isFinite(m.profitFactor) ? r2(m.profitFactor) : "∞", avg_trade: pc(m.avgTrade),
        avg_bars_held: r2(m.avgBars, 1), exposure: pc(m.exposure), best_trade: pc(m.bestTrade), worst_trade: pc(m.worstTrade), currently_in_position: r.inPosition,
        last_trades: r.trades.slice(-6).map((t) => ({ entry: dayKey(t.entryTime), exit: dayKey(t.exitTime), ret: pc(t.ret), reason: t.reason })),
        note: "Geçmiş performans geleceğin garantisi değildir; TL bazlı getiriler enflasyonu içerir.",
      };
    }
    case "compare_stocks": {
      const p = S.compare_stocks.parse(input);
      const hs = await Promise.all(p.symbols.map((s) => getHistory(yahoo(s.toUpperCase()), (p.range ?? "1y") as Range, "1d").catch(() => null)));
      const v = hs.filter((h): h is NonNullable<typeof h> => !!h && h.candles.length > 5);
      const maps = v.map((h) => new Map(h.candles.map((c) => [dayKey(c.time), c.close])));
      const days = [...(maps[0]?.keys() ?? [])].filter((d) => maps.every((m) => m.has(d))).sort();
      const closes = maps.map((m) => days.map((d) => m.get(d)!));
      const rets = closes.map((c) => I.dailyReturns(c));
      return {
        period: days.length ? `${days[0]} → ${days.at(-1)}` : null,
        stats: v.map((h, i) => {
          const vol = I.std(rets[i]) * Math.sqrt(252);
          const tot = closes[i].at(-1)! / closes[i][0] - 1;
          return { symbol: h.symbol, total_return: pc(tot), volatility_annual: pc(vol), max_drawdown: pc(I.maxDrawdown(closes[i])), return_per_risk: r2(vol ? tot / vol : 0) };
        }),
        correlation: Object.fromEntries(v.map((h, i) => [h.symbol, Object.fromEntries(v.map((h2, j) => [h2.symbol, r2(corr(rets[i], rets[j]))]))])),
      };
    }
    case "get_news": {
      const p = S.get_news.parse(input);
      const q = findStock(p.query) ? `${p.query.toUpperCase()} hisse` : p.query;
      const items = await getNews(q, Math.min(Math.max(p.limit ?? 10, 1), 20));
      return { query: q, items: items.map((n) => ({ date: new Date(n.time * 1000).toISOString().slice(0, 16).replace("T", " "), source: n.source, title: n.title, link: n.link })) };
    }
    case "analyze_portfolio": {
      const p = S.analyze_portfolio.parse(input);
      const pos = p.positions?.length ? p.positions : ctx.portfolio ?? [];
      if (!pos.length) return { error: "Portföy boş. Kullanıcıdan pozisyonlarını Portföy sayfasına eklemesini isteyin veya pozisyonları parametre olarak verin." };
      const syms = pos.map((x) => yahoo(x.symbol.toUpperCase()));
      const [quotes, hs, bench] = await Promise.all([
        getQuotes(syms),
        Promise.all(syms.map((s) => getHistory(s, "1y", "1d").catch(() => null))),
        getHistory("XU100.IS", "1y", "1d").catch(() => null),
      ]);
      const rows = pos.map((x, i) => {
        const q = quotes.find((qq) => qq.symbol === syms[i]);
        const price = q?.price ?? hs[i]?.price ?? 0;
        const value = price * x.quantity;
        const a = hs[i] ? analyze(x.symbol, hs[i]!.candles, bench?.candles) : null;
        return { symbol: syms[i], sector: findStock(syms[i])?.sector ?? "Diğer", quantity: x.quantity, cost: x.cost ?? null, price, value, pnl: x.cost ? (price - x.cost) * x.quantity : null, pnl_pct: x.cost ? price / x.cost - 1 : null, score: a?.score ?? null, rating: a?.rating ?? null, beta: a?.risk.beta ?? null, vol: a?.risk.volatilityAnnual ?? null };
      });
      const total = rows.reduce((s, r) => s + r.value, 0) || 1;
      // Portföy günlük getiri serisi (sabit ağırlık); geçmişi alınamayan pozisyonlar seriden çıkarılır
      const okIdx = rows.map((_, i) => i).filter((i) => hs[i] && hs[i]!.candles.length > 20);
      const missing = rows.filter((_, i) => !okIdx.includes(i)).map((r) => r.symbol);
      const maps = okIdx.map((i) => new Map(hs[i]!.candles.map((c) => [dayKey(c.time), c.close])));
      const days = [...(maps[0]?.keys() ?? [])].filter((d) => maps.every((m) => m.has(d))).sort();
      const okTotal = okIdx.reduce((s2, i) => s2 + rows[i].value, 0) || 1;
      const w = rows.map((r) => r.value / total);
      const wOk = okIdx.map((i) => rows[i].value / okTotal);
      const pr: number[] = [];
      for (let k = 1; k < days.length; k++) pr.push(maps.reduce((s2, m, j) => s2 + wOk[j] * (m.get(days[k])! / m.get(days[k - 1])! - 1), 0));
      const sectorW: Record<string, number> = {};
      rows.forEach((r) => (sectorW[r.sector] = (sectorW[r.sector] ?? 0) + r.value / total));
      const rets = maps.map((m) => I.dailyReturns(days.map((d) => m.get(d)!)));
      let cSum = 0, cN = 0;
      for (let i = 0; i < rets.length; i++) for (let j = i + 1; j < rets.length; j++) { cSum += corr(rets[i], rets[j]); cN++; }
      const totalCost = rows.reduce((s, r) => s + (r.cost ? r.cost * r.quantity : r.value), 0);
      return {
        total_value_tl: r2(total, 0),
        total_pnl_tl: r2(total - totalCost, 0),
        total_pnl_pct: pc(total / totalCost - 1),
        positions: rows.map((r) => ({ ...r, price: r2(r.price), value: r2(r.value, 0), weight: pc(r.value / total), pnl: r2(r.pnl, 0), pnl_pct: pc(r.pnl_pct), beta: r2(r.beta), vol: pc(r.vol) })),
        sector_weights: Object.fromEntries(Object.entries(sectorW).map(([k, v]) => [k, pc(v)])),
        portfolio_volatility_annual: pc(pr.length > 20 ? I.std(pr) * Math.sqrt(252) : null),
        portfolio_beta: r2(rows.reduce((s, r, i) => s + (r.beta ?? 1) * w[i], 0)),
        weighted_technical_score: r2(rows.reduce((s, r, i) => s + (r.score ?? 0) * w[i], 0), 0),
        avg_pairwise_correlation: r2(cN ? cSum / cN : null),
        max_drawdown_1y: pc(pr.length ? I.maxDrawdown(cumulative(pr)) : null),
        ...(missing.length ? { note: `Fiyat geçmişi alınamadığı için risk hesaplarına dahil edilmeyenler: ${missing.join(", ")}` } : {}),
      };
    }
  }
  throw new Error(`Bilinmeyen araç: ${name}`);
}

function cumulative(r: number[]) {
  const out: number[] = [];
  let v = 1;
  for (const x of r) out.push((v *= 1 + x));
  return out;
}

function corr(a: number[], b: number[]) {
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

export const TOOL_LABELS: Record<string, string> = {
  analyze_stock: "Teknik + temel analiz",
  get_price_history: "Fiyat geçmişi",
  scan_market: "Piyasa taraması",
  market_overview: "Piyasa özeti",
  run_backtest: "Strateji testi",
  compare_stocks: "Karşılaştırma",
  analyze_portfolio: "Portföy analizi",
  get_news: "Haber taraması",
  web_search: "Web'de haber araması",
};
