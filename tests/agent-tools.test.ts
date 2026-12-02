// resolveSymbol ve çok para birimli portföy: Yahoo katmanı sahte veriyle değiştirilir (ağ yok).
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Candle, Quote } from "../src/lib/types";

vi.mock("server-only", () => ({}));

const quotes = new Map<string, Partial<Quote>>();
const histories = new Map<string, { tz: string; candles: Candle[]; currency: string }>();
const quoteCalls: string[][] = [];

vi.mock("../src/lib/yahoo", () => ({
  getQuotes: vi.fn(async (syms: string[]) => {
    quoteCalls.push(syms);
    return syms.filter((s) => quotes.has(s)).map((s) => ({ symbol: s, change: 0, changePercent: 0, ...quotes.get(s) }));
  }),
  getHistory: vi.fn(async (sym: string) => {
    const h = histories.get(sym);
    if (!h) throw new Error(`${sym} bulunamadı`);
    return { symbol: sym, currency: h.currency, exchangeTimezone: h.tz, price: h.candles.at(-1)!.close, previousClose: 0, candles: h.candles };
  }),
  getFundamentals: vi.fn(async () => null),
  getNews: vi.fn(async () => []),
  mapLimit: vi.fn(),
}));

const { executeTool, resolveSymbol } = await import("../src/lib/agent-tools");

/** n iş günü, her gün sabit saatte (UTC) damgalı; kapanış: base * (1 + drift)^i ile hafif dalgalı */
function series(n: number, hourUtc: number, base: number, drift: number): Candle[] {
  const out: Candle[] = [];
  let d = Date.parse("2025-03-03T00:00:00Z"); // pazartesi
  for (let i = 0; out.length < n; i++, d += 86_400_000) {
    const wd = new Date(d).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const k = out.length;
    const c = base * Math.pow(1 + drift, k) * (k % 2 ? 1.004 : 0.997);
    out.push({ time: d / 1000 + hourUtc * 3600, open: c, high: c * 1.01, low: c * 0.99, close: c, volume: 1000 });
  }
  return out;
}

beforeEach(() => {
  quotes.clear();
  histories.clear();
  quoteCalls.length = 0;
});

describe("resolveSymbol", () => {
  it("bilinen BIST ve ABD kodları ve endeksler ağa gitmeden çözülür", async () => {
    expect(await resolveSymbol("thyao")).toBe("THYAO.IS");
    expect(await resolveSymbol("AAPL")).toBe("AAPL");
    expect(await resolveSymbol("XU100")).toBe("XU100.IS");
    expect(await resolveSymbol("XBANK")).toBe("XBANK.IS");
    expect(await resolveSymbol("SOFI.US")).toBe("SOFI");
    expect(quoteCalls).toEqual([]);
  });
  it("evren dışı kod BIST'te yoksa ABD'de bulunur", async () => {
    quotes.set("SOFI", { price: 14, currency: "USD" });
    expect(await resolveSymbol("SOFI")).toBe("SOFI");
  });
  it("X ile başlayan ABD kodu BIST endeksi sanılmaz", async () => {
    quotes.set("XPEV", { price: 20, currency: "USD" });
    expect(await resolveSymbol("XPEV")).toBe("XPEV");
  });
  it("BIST'te kotasyonu olan kod (işlemi durdurulmuş, fiyat 0) ABD'ye kaymaz", async () => {
    quotes.set("ABCDE.IS", { price: 0, currency: "TRY" });
    quotes.set("ABCDE", { price: 50, currency: "USD" });
    expect(await resolveSymbol("ABCDE")).toBe("ABCDE.IS");
  });
  it("hiçbir yerde yoksa BIST varsayımı kalır (hata mesajı BIST sembolüyle gelir)", async () => {
    expect(await resolveSymbol("YOKKOD")).toBe("YOKKOD.IS");
  });
});

describe("analyze_portfolio: TRY + USD", () => {
  function fixture({ fxHistory = true } = {}) {
    // BIST barları 07:00Z (10:00 İstanbul), ABD 13:30Z, kur Londra gece yarısı (yazın 23:00Z önceki gün)
    histories.set("THYAO.IS", { tz: "Europe/Istanbul", currency: "TRY", candles: series(120, 7, 250, 0.001) });
    histories.set("AAPL", { tz: "America/New_York", currency: "USD", candles: series(120, 13.5, 180, 0.0015) });
    histories.set("XU100.IS", { tz: "Europe/Istanbul", currency: "TRY", candles: series(120, 7, 10000, 0.0008) });
    histories.set("^GSPC", { tz: "America/New_York", currency: "USD", candles: series(120, 13.5, 6000, 0.0005) });
    if (fxHistory) histories.set("USDTRY=X", { tz: "Europe/London", currency: "TRY", candles: series(120, -1, 40, 0.0002) });
    quotes.set("THYAO.IS", { price: 300, currency: "TRY" });
    quotes.set("AAPL", { price: 200, currency: "USD" });
    quotes.set("USDTRY=X", { price: 41, currency: "TRY" });
  }
  const positions = [
    { symbol: "THYAO", quantity: 100, cost: 250 },
    { symbol: "AAPL", quantity: 10, cost: 180 },
  ];

  it("USD pozisyon güncel kurla TL'ye çevrilir; toplam, K/Z ve ağırlıklar tutarlı", async () => {
    fixture();
    const r = (await executeTool("analyze_portfolio", { positions }, {})) as Record<string, any>;
    const aapl = r.positions.find((p: any) => p.symbol === "AAPL");
    const thy = r.positions.find((p: any) => p.symbol === "THYAO.IS");
    expect(aapl).toMatchObject({ currency: "USD", fx_to_try: 41, value_tl: 10 * 200 * 41, pnl: (200 - 180) * 10 * 41, beta_benchmark: "S&P 500" });
    expect(thy).toMatchObject({ currency: "TRY", fx_to_try: null, value_tl: 30000, pnl: 5000, beta_benchmark: "BIST 100" });
    expect(r.total_value_tl).toBe(30000 + 82000);
    expect(r.total_pnl_tl).toBe(5000 + 8200);
    expect(parseFloat(aapl.weight)).toBeCloseTo((82000 / 112000) * 100, 1);
    expect(r.portfolio_volatility_annual).not.toBeNull();
    expect(r.note).toContain("USD");
    expect(r.note).toContain("kendi piyasa endeksine");
    expect(r.note).not.toContain("dahil edilmeyenler");
  });

  it("kur geçmişi alınamazsa USD pozisyon risk serisinden açıkça çıkarılır (sessizce boşalmaz)", async () => {
    fixture({ fxHistory: false });
    const r = (await executeTool("analyze_portfolio", { positions }, {})) as Record<string, any>;
    expect(r.total_value_tl).toBe(112000); // değer güncel kurla hâlâ hesaplanır
    expect(r.note).toContain("risk hesaplarına dahil edilmeyenler: AAPL");
    expect(r.portfolio_volatility_annual).not.toBeNull(); // THYAO serisi ayakta
  });

  it("TL kuru olmayan para birimi portföyü düşürmez, not düşülür", async () => {
    fixture();
    quotes.set("VOD.L", { price: 70, currency: "GBp" });
    histories.set("VOD.L", { tz: "Europe/London", currency: "GBp", candles: series(120, 8, 70, 0) });
    const r = (await executeTool("analyze_portfolio", { positions: [...positions, { symbol: "VOD.L", quantity: 5, cost: 60 }] }, {})) as Record<string, any>;
    expect(r.total_value_tl).toBe(112000);
    expect(r.note).toContain("TL kuru bulunamadığı için portföye dahil edilmeyenler: VOD.L (GBp)");
  });
});
