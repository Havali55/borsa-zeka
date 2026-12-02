// Strateji geriye dönük test motoru (sadece uzun pozisyon, bir sonraki bar açılışında işlem)
import * as I from "./indicators";
import { analyze, RISK_FREE } from "./analysis";
import type { Candle } from "./types";

export type StrategyId = "sma_cross" | "rsi_reversion" | "macd" | "bollinger" | "supertrend" | "composite" | "donchian";

export const STRATEGIES: { id: StrategyId; name: string; description: string; params: { key: string; label: string; default: number; min: number; max: number; step: number }[] }[] = [
  {
    id: "sma_cross",
    name: "Hareketli Ortalama Kesişimi",
    description: "Kısa ortalama uzun ortalamayı yukarı kestiğinde al, aşağı kestiğinde sat.",
    params: [
      { key: "fast", label: "Kısa periyot", default: 20, min: 2, max: 100, step: 1 },
      { key: "slow", label: "Uzun periyot", default: 50, min: 5, max: 300, step: 1 },
    ],
  },
  {
    id: "rsi_reversion",
    name: "RSI Ortalamaya Dönüş",
    description: "RSI alt eşiğin altından yukarı dönünce al, üst eşiği geçince sat.",
    params: [
      { key: "period", label: "RSI periyodu", default: 14, min: 2, max: 50, step: 1 },
      { key: "lower", label: "Alt eşik", default: 30, min: 5, max: 50, step: 1 },
      { key: "upper", label: "Üst eşik", default: 70, min: 50, max: 95, step: 1 },
    ],
  },
  {
    id: "macd",
    name: "MACD Kesişimi",
    description: "MACD sinyal hattını yukarı kesince al, aşağı kesince sat.",
    params: [
      { key: "fast", label: "Hızlı EMA", default: 12, min: 2, max: 50, step: 1 },
      { key: "slow", label: "Yavaş EMA", default: 26, min: 5, max: 100, step: 1 },
      { key: "signal", label: "Sinyal", default: 9, min: 2, max: 30, step: 1 },
    ],
  },
  {
    id: "bollinger",
    name: "Bollinger Bandı Dönüşü",
    description: "Fiyat alt banda değince al, orta banda/üst banda ulaşınca sat.",
    params: [
      { key: "period", label: "Periyot", default: 20, min: 5, max: 100, step: 1 },
      { key: "k", label: "Std. sapma", default: 2, min: 1, max: 4, step: 0.1 },
    ],
  },
  {
    id: "supertrend",
    name: "Supertrend",
    description: "Supertrend yukarı döndüğünde al, aşağı döndüğünde sat.",
    params: [
      { key: "period", label: "ATR periyodu", default: 10, min: 3, max: 50, step: 1 },
      { key: "mult", label: "Çarpan", default: 3, min: 1, max: 6, step: 0.1 },
    ],
  },
  {
    id: "donchian",
    name: "Donchian Kırılımı (Kaplumbağa)",
    description: "N günlük zirve kırılınca al, M günlük dip kırılınca sat.",
    params: [
      { key: "entry", label: "Giriş kanalı", default: 20, min: 5, max: 120, step: 1 },
      { key: "exit", label: "Çıkış kanalı", default: 10, min: 3, max: 60, step: 1 },
    ],
  },
  {
    id: "composite",
    name: "Bileşik Teknik Skor",
    description: "Uygulamanın bileşik skoru eşiğin üzerine çıkınca al, altına inince sat.",
    params: [
      { key: "buy", label: "Alış eşiği", default: 25, min: -50, max: 90, step: 5 },
      { key: "sell", label: "Satış eşiği", default: -10, min: -90, max: 50, step: 5 },
    ],
  },
];

export interface BacktestInput {
  strategy: StrategyId;
  params: Record<string, number>;
  commission?: number; // tek yön, oran (ör. 0.002)
  stopLoss?: number; // oran, 0 = yok
  riskFree?: number; // yıllık risksiz getiri (Sharpe için); varsayılan TL RISK_FREE
  takeProfit?: number;
}

export interface Trade {
  entryTime: number;
  entryPrice: number;
  exitTime: number;
  exitPrice: number;
  ret: number;
  bars: number;
  reason: string;
}

export interface BacktestResult {
  equity: { time: number; value: number }[];
  benchmark: { time: number; value: number }[];
  trades: Trade[];
  metrics: {
    totalReturn: number;
    buyHoldReturn: number;
    cagr: number;
    maxDrawdown: number;
    sharpe: number;
    winRate: number;
    profitFactor: number;
    trades: number;
    avgTrade: number;
    avgBars: number;
    exposure: number;
    bestTrade: number;
    worstTrade: number;
  };
  inPosition: boolean;
}

/** Her bar için hedef pozisyon (1 = içeride, 0 = dışarıda); sinyal kapanışta, işlem sonraki açılışta */
function positions(c: Candle[], s: StrategyId, p: Record<string, number>): (0 | 1)[] {
  const close = c.map((x) => x.close);
  const n = c.length;
  const pos: (0 | 1)[] = new Array(n).fill(0);
  let cur: 0 | 1 = 0;
  // Parametreleri strateji tanımındaki sınırlara sıkıştır; tam sayı adımlıları yuvarla
  const spec = STRATEGIES.find((x) => x.id === s)?.params ?? [];
  const g = (k: string, d: number) => {
    const ps = spec.find((x) => x.key === k);
    let v = Number.isFinite(p[k]) ? p[k] : (ps?.default ?? d);
    if (ps) {
      v = Math.min(ps.max, Math.max(ps.min, v));
      if (ps.step >= 1) v = Math.round(v);
    }
    return v;
  };
  switch (s) {
    case "sma_cross": {
      const f = I.sma(close, g("fast", 20)), sl = I.sma(close, g("slow", 50));
      for (let i = 0; i < n; i++) {
        if (f[i] != null && sl[i] != null) cur = f[i]! > sl[i]! ? 1 : 0;
        pos[i] = cur;
      }
      break;
    }
    case "rsi_reversion": {
      const r = I.rsi(close, g("period", 14));
      const lo = g("lower", 30), hi = g("upper", 70);
      for (let i = 1; i < n; i++) {
        if (r[i] != null && r[i - 1] != null) {
          if (cur === 0 && r[i - 1]! < lo && r[i]! >= lo) cur = 1;
          else if (cur === 1 && r[i]! >= hi) cur = 0;
        }
        pos[i] = cur;
      }
      break;
    }
    case "macd": {
      const m = I.macd(close, g("fast", 12), g("slow", 26), g("signal", 9));
      for (let i = 0; i < n; i++) {
        if (m.line[i] != null && m.signal[i] != null) cur = m.line[i]! > m.signal[i]! ? 1 : 0;
        pos[i] = cur;
      }
      break;
    }
    case "bollinger": {
      const b = I.bollinger(close, g("period", 20), g("k", 2));
      for (let i = 0; i < n; i++) {
        if (b.lower[i] != null) {
          if (cur === 0 && close[i] <= b.lower[i]!) cur = 1;
          else if (cur === 1 && close[i] >= b.middle[i]!) cur = 0;
        }
        pos[i] = cur;
      }
      break;
    }
    case "supertrend": {
      const st = I.supertrend(c, g("period", 10), g("mult", 3));
      for (let i = 0; i < n; i++) {
        if (st.dir[i] != null) cur = st.dir[i] === 1 ? 1 : 0;
        pos[i] = cur;
      }
      break;
    }
    case "donchian": {
      const en = g("entry", 20), ex = g("exit", 10);
      for (let i = Math.max(en, ex); i < n; i++) {
        let hh = -Infinity, ll = Infinity;
        for (let j = i - en; j < i; j++) hh = Math.max(hh, c[j].high);
        for (let j = i - ex; j < i; j++) ll = Math.min(ll, c[j].low);
        if (cur === 0 && c[i].close > hh) cur = 1;
        else if (cur === 1 && c[i].close < ll) cur = 0;
        pos[i] = cur;
      }
      break;
    }
    case "composite": {
      const buy = g("buy", 25), sell = g("sell", -10);
      // skoru her 1 barda yeniden hesapla (200 barlık pencereyle performans için)
      for (let i = 210; i < n; i++) {
        const sc = analyze("", c.slice(Math.max(0, i - 260), i + 1)).score;
        if (cur === 0 && sc >= buy) cur = 1;
        else if (cur === 1 && sc <= sell) cur = 0;
        pos[i] = cur;
      }
      break;
    }
  }
  return pos;
}

/** Not: Sharpe, analiz sayfasıyla tutarlı olsun diye piyasanın risksiz faizi (varsayılan TL RISK_FREE) düşülerek hesaplanır. */
export function runBacktest(c: Candle[], input: BacktestInput): BacktestResult {
  const comm = input.commission ?? 0.002;
  const sl = input.stopLoss ?? 0, tp = input.takeProfit ?? 0;
  const target = positions(c, input.strategy, input.params);
  const n = c.length;
  let cash = 1, shares = 0, inPos = false, entryPrice = 0, entryTime = 0, entryIdx = 0;
  let cooldownUntilFlat = false; // stop sonrası sinyal sıfırlanana kadar yeniden girme
  const equity: { time: number; value: number }[] = [];
  const trades: Trade[] = [];
  let barsIn = 0;

  const exit = (i: number, price: number, reason: string) => {
    cash = shares * price * (1 - comm);
    trades.push({ entryTime, entryPrice, exitTime: c[i].time, exitPrice: price, ret: (price * (1 - comm)) / (entryPrice * (1 + comm)) - 1, bars: i - entryIdx, reason });
    shares = 0;
    inPos = false;
  };

  for (let i = 0; i < n; i++) {
    const bar = c[i];
    // Önceki barın sinyalini bu barın açılışında uygula
    if (i > 0) {
      const want = target[i - 1];
      if (want === 0) cooldownUntilFlat = false;
      if (!inPos && want === 1 && !cooldownUntilFlat) {
        entryPrice = bar.open;
        shares = (cash * (1 - comm)) / entryPrice;
        cash = 0;
        inPos = true;
        entryTime = bar.time;
        entryIdx = i;
      } else if (inPos && want === 0) {
        exit(i, bar.open, "Sinyal");
      }
    }
    // Bar içi stop / kâr al
    if (inPos) {
      barsIn++;
      if (sl > 0 && bar.low <= entryPrice * (1 - sl)) {
        exit(i, Math.min(bar.open, entryPrice * (1 - sl)), "Zarar durdur");
        cooldownUntilFlat = true;
      } else if (tp > 0 && bar.high >= entryPrice * (1 + tp)) {
        exit(i, Math.max(bar.open, entryPrice * (1 + tp)), "Kâr al");
        cooldownUntilFlat = true;
      }
    }
    equity.push({ time: bar.time, value: inPos ? shares * bar.close : cash });
  }

  // Açık pozisyonu son kapanıştan piyasa değerine göre işlem listesine ekle (metrikler eksik kalmasın)
  if (inPos && n > 0) {
    const last = c[n - 1];
    trades.push({ entryTime, entryPrice, exitTime: last.time, exitPrice: last.close, ret: (last.close * (1 - comm)) / (entryPrice * (1 + comm)) - 1, bars: n - 1 - entryIdx, reason: "Açık pozisyon" });
  }

  const first = c[0]?.close ?? 1;
  const benchmark = c.map((x) => ({ time: x.time, value: x.close / first }));
  const vals = equity.map((e) => e.value);
  const final = vals.at(-1) ?? 1;
  const years = n > 1 ? (c[n - 1].time - c[0].time) / (365.25 * 86400) : 1;
  const rets = I.dailyReturns(vals);
  const sd = I.std(rets);
  const wins = trades.filter((t) => t.ret > 0), losses = trades.filter((t) => t.ret <= 0);
  const gp = wins.reduce((a, t) => a + t.ret, 0), gl = Math.abs(losses.reduce((a, t) => a + t.ret, 0));

  return {
    equity,
    benchmark,
    trades,
    inPosition: inPos,
    metrics: {
      totalReturn: final - 1,
      buyHoldReturn: (c.at(-1)?.close ?? first) / first - 1,
      cagr: years > 0 ? Math.pow(final, 1 / years) - 1 : 0,
      maxDrawdown: I.maxDrawdown(vals),
      sharpe: sd ? ((I.mean(rets) - (input.riskFree ?? RISK_FREE) / 252) / sd) * Math.sqrt(252) : 0,
      winRate: trades.length ? wins.length / trades.length : 0,
      profitFactor: gl ? gp / gl : gp > 0 ? Infinity : 0,
      trades: trades.length,
      avgTrade: trades.length ? I.mean(trades.map((t) => t.ret)) : 0,
      avgBars: trades.length ? I.mean(trades.map((t) => t.bars)) : 0,
      exposure: n ? barsIn / n : 0,
      bestTrade: trades.length ? Math.max(...trades.map((t) => t.ret)) : 0,
      worstTrade: trades.length ? Math.min(...trades.map((t) => t.ret)) : 0,
    },
  };
}
