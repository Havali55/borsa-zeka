import { describe, expect, it } from "vitest";
import { analyze } from "../src/lib/analysis";
import { runBacktest } from "../src/lib/backtest";
import { barDay, BIST_SESSION, fxLookup, intradayFraction, localTime, marketOf, profileOf, RISK_FREE_TRY, RISK_FREE_USD, US_SESSION } from "../src/lib/market";
import { codeOf, findStock, isBistIndex, STOCKS, US_STOCKS, yahoo } from "../src/lib/universe";
import type { Candle } from "../src/lib/types";

describe("sembol çözümleme (BIST + ABD)", () => {
  it("BIST önceliği: BIST evrenindeki ve evren dışı 3-6 harfli kodlar .IS alır", () => {
    expect(yahoo("THYAO")).toBe("THYAO.IS");
    expect(yahoo("asels")).toBe("ASELS.IS");
    expect(yahoo("XU100")).toBe("XU100.IS");
  });
  it("ABD evrenindeki kodlar olduğu gibi kalır", () => {
    expect(yahoo("AAPL")).toBe("AAPL");
    expect(yahoo("nvda")).toBe("NVDA");
    expect(yahoo("BRK-B")).toBe("BRK-B");
    expect(yahoo("KO")).toBe("KO");
    // Sınıflı paylar noktayla yazılabilir, Yahoo tire ister
    expect(yahoo("brk.b")).toBe("BRK-B");
    expect(yahoo("BF.B")).toBe("BF-B");
    // Tek harfli borsa ekleri pay sınıfı sanılmaz
    expect(yahoo("VOD.L")).toBe("VOD.L");
    expect(yahoo("SAP.F")).toBe("SAP.F");
  });
  it("BIST endeksleri X ile başlayan ABD kodlarından ayrılır", () => {
    for (const c of ["XU100", "XU030", "XUSIN", "XBANK", "XHOLD"]) expect(isBistIndex(c)).toBe(true);
    for (const c of ["XOM", "XPEV", "XYZ", "XLE"]) expect(isBistIndex(c)).toBe(false);
  });
  it("KOD.US ABD'yi zorlar", () => {
    expect(yahoo("SOFI.US")).toBe("SOFI");
    expect(yahoo("thyao.us")).toBe("THYAO");
  });
  it("iki evren çakışmaz ve kendi içinde tekildir", () => {
    const bist = new Set(STOCKS.map((s) => s.code));
    expect(US_STOCKS.filter((s) => bist.has(s.code))).toEqual([]);
    expect(new Set(US_STOCKS.map((s) => s.code)).size).toBe(US_STOCKS.length);
  });
  it("codeOf ↔ yahoo gidiş-dönüşü aynı sembolü verir", () => {
    for (const sym of ["THYAO.IS", "AAPL", "SOFI", "BRK-B", "^GSPC", "USDTRY=X", "XU100.IS", "F"]) {
      expect(yahoo(codeOf(sym))).toBe(sym);
    }
    expect(codeOf("THYAO.IS")).toBe("THYAO");
    expect(codeOf("AAPL")).toBe("AAPL");
    expect(codeOf("SOFI")).toBe("SOFI.US"); // evren dışı ABD hissesi: BIST sanılmasın
  });
  it("findStock iki evrende arar, .US eki BIST'i atlar", () => {
    expect(findStock("THYAO.IS")?.name).toBe("Türk Hava Yolları");
    expect(findStock("AAPL")?.market).toBe("US");
    expect(findStock("THYAO.US")).toBeUndefined();
  });
});

describe("piyasa profili", () => {
  it("marketOf", () => {
    expect(marketOf("THYAO.IS")).toBe("BIST");
    expect(marketOf("XU100.IS")).toBe("BIST");
    expect(marketOf("AAPL")).toBe("US");
    expect(marketOf("BRK-B")).toBe("US");
    expect(marketOf("BAC-PL")).toBe("US");
    expect(marketOf("^GSPC")).toBe("US");
    expect(marketOf("USDTRY=X")).toBe("OTHER");
    expect(marketOf("GC=F")).toBe("OTHER");
    expect(marketOf("BTC-USD")).toBe("OTHER");
  });
  it("profileOf: ölçüt endeks ve risksiz faiz piyasaya göre", () => {
    expect(profileOf("THYAO.IS")).toMatchObject({ benchmark: "XU100.IS", riskFree: RISK_FREE_TRY, session: BIST_SESSION, newsLocale: "tr" });
    expect(profileOf("AAPL")).toMatchObject({ benchmark: "^GSPC", riskFree: RISK_FREE_USD, session: US_SESSION, newsLocale: "en" });
    // Döviz/emtia: önceki davranış (BIST 100, TL faizi) ama seans oranlaması yok
    expect(profileOf("USDTRY=X")).toMatchObject({ benchmark: "XU100.IS", riskFree: RISK_FREE_TRY, session: null });
  });
});

describe("seans oranlaması (gün içi hacim)", () => {
  const at = (iso: string) => Date.parse(iso);
  it("localTime saat dilimine çevirir (İstanbul UTC+3, New York yaz/kış saati)", () => {
    expect(localTime(at("2026-06-15T09:00:00Z"), "Europe/Istanbul")).toEqual({ day: "2026-06-15", minutes: 12 * 60 });
    expect(localTime(at("2026-06-15T13:30:00Z"), "America/New_York")).toEqual({ day: "2026-06-15", minutes: 9 * 60 + 30 }); // EDT, UTC-4
    expect(localTime(at("2026-12-15T14:30:00Z"), "America/New_York")).toEqual({ day: "2026-12-15", minutes: 9 * 60 + 30 }); // EST, UTC-5
  });
  it("BIST: seansın ortasında yaklaşık yarı oran", () => {
    const now = at("2026-12-02T11:05:00Z"); // 14:05 İstanbul; seans 10:00-18:10
    const bar = Math.floor(at("2026-12-02T07:00:00Z") / 1000);
    expect(intradayFraction(bar, now, BIST_SESSION)).toBeCloseTo(245 / 490, 5);
  });
  it("ABD: New York saatine göre (kışın UTC-5)", () => {
    const now = at("2026-12-02T17:45:00Z"); // 12:45 New York; seans 09:30-16:00
    const bar = Math.floor(at("2026-12-02T14:30:00Z") / 1000);
    expect(intradayFraction(bar, now, US_SESSION)).toBeCloseTo(195 / 390, 5);
    // Aynı an BIST seansına göre kapanış sonrası → oranlama yok
    expect(intradayFraction(bar, now, BIST_SESSION)).toBe(1);
  });
  it("son bar eski günse ya da seans yoksa oran 1", () => {
    const now = at("2026-12-02T17:45:00Z");
    const yesterday = Math.floor(at("2026-12-01T14:30:00Z") / 1000);
    expect(intradayFraction(yesterday, now, US_SESSION)).toBe(1);
    expect(intradayFraction(Math.floor(now / 1000), now, null)).toBe(1);
  });
});

describe("günlük barın günü ve kur araması", () => {
  // Yahoo USDTRY=X günlük barları Londra gece yarısına damgalar: 8 Tem 2025 barı = 2025-07-07T23:00Z (yaz saati)
  const fx = [
    { time: Date.parse("2025-07-07T23:00:00Z") / 1000, close: 40.0 }, // Sal 8 Tem
    { time: Date.parse("2025-07-08T23:00:00Z") / 1000, close: 40.1 }, // Çar 9 Tem
    { time: Date.parse("2025-07-09T23:00:00Z") / 1000, close: 40.2 }, // Per 10 Tem
    { time: Date.parse("2025-07-10T23:00:00Z") / 1000, close: 40.3 }, // Cum 11 Tem
    { time: Date.parse("2025-07-13T23:00:00Z") / 1000, close: 40.4 }, // Pzt 14 Tem
  ];
  it("barDay: borsanın saat diliminde gün (UTC'ye göre bir gün geride kalmaz)", () => {
    expect(barDay(fx[0].time, "Europe/London")).toBe("2025-07-08");
    expect(barDay(fx[0].time)).toBe("2025-07-07"); // eski davranış: UTC → bir önceki gün
    expect(barDay(Date.parse("2025-07-08T13:30:00Z") / 1000, "America/New_York")).toBe("2025-07-08");
  });
  it("fxLookup: ABD kapanışı aynı günün kuruyla çevrilir, cuma düşmez", () => {
    const at = fxLookup(fx, "Europe/London");
    expect(at("2025-07-10")).toBe(40.2); // perşembe → perşembe kuru (UTC anahtarla cuma kuru gelirdi)
    expect(at("2025-07-11")).toBe(40.3); // cuma bulunur
  });
  it("fxLookup: eksik günde en fazla 4 gün önceki kur, daha eskisi ya da öncesi yok", () => {
    const at = fxLookup(fx, "Europe/London");
    expect(at("2025-07-12")).toBe(40.3); // cumartesi → cuma
    expect(at("2025-07-07")).toBeNull(); // ilk kurdan önce
    expect(at("2025-07-20")).toBeNull(); // son kurdan 6 gün sonra
  });
});

describe("risksiz faiz piyasaya göre uygulanır", () => {
  // Günde +%0,1 ve -%0,05 dönüşümlü, 300 bar: volatilite ve getiri sabit
  const candles: Candle[] = [];
  let p = 100;
  for (let i = 0; i < 300; i++) {
    p *= i % 2 ? 0.9995 : 1.001;
    candles.push({ time: 1_600_000_000 + i * 86400, open: p, high: p * 1.002, low: p * 0.998, close: p, volume: 1000 });
  }
  it("analyze: Sharpe farkı = (rf_TL - rf_USD) / volatilite", () => {
    const tl = analyze("X", candles, undefined, { riskFree: 0.35, session: null });
    const usd = analyze("X", candles, undefined, { riskFree: 0.04, session: null });
    const vol = tl.risk.volatilityAnnual!;
    expect(usd.risk.sharpe! - tl.risk.sharpe!).toBeCloseTo((0.35 - 0.04) / vol, 6);
  });
  it("analyze varsayılanı TL faizi (geriye uyumlu)", () => {
    expect(analyze("X", candles, undefined, { session: null }).risk.sharpe).toBeCloseTo(analyze("X", candles, undefined, { riskFree: 0.35, session: null }).risk.sharpe!, 10);
  });
  it("runBacktest: riskFree yalnızca Sharpe'ı değiştirir", () => {
    const a = runBacktest(candles, { strategy: "sma_cross", params: {} });
    const b = runBacktest(candles, { strategy: "sma_cross", params: {}, riskFree: 0.04 });
    expect(b.metrics.totalReturn).toBe(a.metrics.totalReturn);
    expect(b.metrics.trades).toBe(a.metrics.trades);
    if (a.metrics.trades) expect(b.metrics.sharpe).toBeGreaterThan(a.metrics.sharpe);
  });
});
