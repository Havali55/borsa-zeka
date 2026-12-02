import { describe, expect, it } from "vitest";
import * as I from "../src/lib/indicators";
import { runBacktest } from "../src/lib/backtest";
import { yahoo } from "../src/lib/universe";
import type { Candle } from "../src/lib/types";

// Wilder'ın orijinal RSI örneği (New Concepts in Technical Trading Systems) — StockCharts tablosu
const wilder = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.0, 46.03, 46.41, 46.22, 45.64, 46.21];

describe("indicators", () => {
  it("SMA", () => {
    expect(I.sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it("EMA SMA ile tohumlanır", () => {
    const e = I.ema([1, 2, 3, 4, 5], 3);
    expect(e[2]).toBeCloseTo(2);
    expect(e[3]).toBeCloseTo(3);
    expect(e[4]).toBeCloseTo(4);
  });
  it("RSI Wilder referans değerleri", () => {
    const r = I.rsi(wilder, 14);
    expect(Math.abs(r[14]! - 70.53)).toBeLessThan(0.15); // referans tablo ara değerleri yuvarlar
    expect(Math.abs(r[15]! - 66.32)).toBeLessThan(0.15);
    expect(Math.abs(r[16]! - 66.55)).toBeLessThan(0.15);
  });
  it("Bollinger orta bant = SMA, bantlar simetrik", () => {
    const v = Array.from({ length: 40 }, (_, i) => 100 + Math.sin(i / 3) * 5);
    const b = I.bollinger(v, 20, 2);
    const m = I.sma(v, 20);
    expect(b.middle[39]).toBeCloseTo(m[39]!);
    expect(b.upper[39]! - b.middle[39]!).toBeCloseTo(b.middle[39]! - b.lower[39]!);
  });
  it("max drawdown", () => {
    expect(I.maxDrawdown([100, 120, 60, 130])).toBeCloseTo(-0.5);
  });
  it("ADX güçlü trendde yüksek, +DI > -DI", () => {
    const c: Candle[] = Array.from({ length: 120 }, (_, i) => ({ time: i, open: 100 + i, high: 101 + i, low: 99 + i, close: 100.5 + i, volume: 1000 }));
    const d = I.adx(c, 14);
    expect(I.last(d.adx)!).toBeGreaterThan(50);
    expect(I.last(d.plusDI)!).toBeGreaterThan(I.last(d.minusDI)!);
  });
});

describe("backtest", () => {
  it("sürekli yükselen seride SMA kesişimi kâr eder ve gelecek görmez", () => {
    const c: Candle[] = Array.from({ length: 300 }, (_, i) => {
      const p = 100 * Math.pow(1.003, i);
      return { time: i * 86400, open: p, high: p * 1.01, low: p * 0.99, close: p, volume: 1 };
    });
    const r = runBacktest(c, { strategy: "sma_cross", params: { fast: 5, slow: 20 }, commission: 0 });
    // hâlâ pozisyonda: açık pozisyon piyasa değeriyle tek işlem olarak raporlanır
    expect(r.metrics.trades).toBe(1);
    expect(r.trades[0].reason).toBe("Açık pozisyon");
    expect(r.inPosition).toBe(true);
    expect(r.metrics.totalReturn).toBeGreaterThan(0.5);
    expect(r.metrics.totalReturn).toBeLessThan(r.metrics.buyHoldReturn);
  });
});

describe("girdi sağlamlığı", () => {
  const c: Candle[] = Array.from({ length: 260 }, (_, i) => {
    const p = 100 + Math.sin(i / 9) * 12 + i * 0.05;
    return { time: i * 86400, open: p, high: p * 1.01, low: p * 0.99, close: p, volume: 1000 };
  });
  it("kesirli / aralık dışı parametreler çökertmez, NaN üretmez", () => {
    for (const [strategy, params] of [
      ["bollinger", { period: 20.5, k: 2 }],
      ["donchian", { entry: 20.5, exit: -3 }],
      ["sma_cross", { fast: 0, slow: 99999 }],
    ] as const) {
      const r = runBacktest(c, { strategy, params: params as Record<string, number> });
      expect(Number.isFinite(r.metrics.totalReturn)).toBe(true);
      expect(r.equity.every((e) => Number.isFinite(e.value))).toBe(true);
    }
  });
  it("yahoo(): BIST kodlarına .IS ekler, diğer sembolleri korur", () => {
    expect(yahoo("thyao")).toBe("THYAO.IS");
    expect(yahoo("BTC-USD")).toBe("BTC-USD");
    expect(yahoo("USDTRY=X")).toBe("USDTRY=X");
    expect(yahoo("^GSPC")).toBe("^GSPC");
    expect(yahoo("XU100.IS")).toBe("XU100.IS");
  });
  it("supertrend yönü fiyat trendini izler", () => {
    const up: Candle[] = Array.from({ length: 80 }, (_, i) => ({ time: i, open: 100 + i, high: 101 + i, low: 99 + i, close: 100.5 + i, volume: 1 }));
    const down: Candle[] = up.map((x, i) => ({ ...x, open: 180 - i, high: 181 - i, low: 179 - i, close: 179.5 - i }));
    expect(I.supertrend(up).dir.at(-1)).toBe(1);
    expect(I.supertrend([...up, ...down.map((d, i) => ({ ...d, time: 100 + i }))]).dir.at(-1)).toBe(-1);
  });
});
