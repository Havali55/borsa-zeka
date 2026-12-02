// Teknik analiz motoru: göstergeler -> sinyaller -> bileşik skor
import * as I from "./indicators";
import type { Analysis, Bias, Candle, Signal } from "./types";

/** TL için yıllık risksiz getiri varsayımı (Sharpe/Sortino). Gerekirse .env ile değiştirin. */
export const RISK_FREE = Number(process.env.NEXT_PUBLIC_RISK_FREE ?? 0.35);

const clamp = (x: number, lo = -100, hi = 100) => Math.max(lo, Math.min(hi, x));
const pct = (a: number | null, b: number | null) => (a != null && b != null && b !== 0 ? a / b - 1 : null);

export function ratingFromScore(s: number): Analysis["rating"] {
  if (s >= 50) return "Güçlü Al";
  if (s >= 15) return "Al";
  if (s > -15) return "Nötr";
  if (s > -50) return "Sat";
  return "Güçlü Sat";
}

/** n bar içinde a, b'yi yukarı kesti mi? kaç bar önce? */
function crossedUp(a: I.Series, b: I.Series, within: number): number | null {
  const n = a.length;
  for (let k = 0; k < within && n - 1 - k - 1 >= 0; k++) {
    const i = n - 1 - k;
    const a0 = a[i - 1], b0 = b[i - 1], a1 = a[i], b1 = b[i];
    if (a0 == null || b0 == null || a1 == null || b1 == null) continue;
    if (a0 <= b0 && a1 > b1) return k;
  }
  return null;
}
function crossedDown(a: I.Series, b: I.Series, within: number): number | null {
  return crossedUp(b, a, within);
}
const agoText = (k: number) => (k === 0 ? "bugün" : `${k} bar önce`);

export function analyze(symbol: string, candles: Candle[], bench?: Candle[]): Analysis {
  const c = candles;
  const close = c.map((x) => x.close);
  const vol = c.map((x) => x.volume);
  const price = close.at(-1) ?? 0;
  const prev = close.at(-2) ?? price;

  const sma20 = I.sma(close, 20), sma50 = I.sma(close, 50), sma200 = I.sma(close, 200);
  const ema12 = I.ema(close, 12), ema26 = I.ema(close, 26);
  const rsi = I.rsi(close, 14);
  const m = I.macd(close);
  const bb = I.bollinger(close);
  const atr = I.atr(c, 14);
  const st = I.stochastic(c);
  const dmi = I.adx(c, 14);
  const obv = I.obv(c);
  // Döviz/emtia/endeks gibi hacimsiz enstrümanlarda hacim göstergeleri anlamsızdır
  const hasVolume = vol.slice(-30).filter((x) => x > 0).length >= 20;
  const mfi: I.Series = hasVolume ? I.mfi(c) : c.map(() => null);
  const cci = I.cci(c);
  const wr = I.williamsR(c);
  const sup = I.supertrend(c);
  const volSma20 = I.sma(vol, 20);

  const L = I.last;
  const v = {
    sma20: L(sma20), sma50: L(sma50), sma200: L(sma200), ema12: L(ema12), ema26: L(ema26),
    rsi14: L(rsi), macd: L(m.line), macdSignal: L(m.signal), macdHist: L(m.hist),
    stochK: L(st.k), stochD: L(st.d), bbUpper: L(bb.upper), bbMiddle: L(bb.middle), bbLower: L(bb.lower),
    atr14: L(atr), adx14: L(dmi.adx), plusDI: L(dmi.plusDI), minusDI: L(dmi.minusDI),
    mfi14: L(mfi), cci20: L(cci), williamsR: L(wr),
  };
  const bbPercentB = v.bbUpper != null && v.bbLower != null && v.bbUpper !== v.bbLower ? (price - v.bbLower) / (v.bbUpper - v.bbLower) : null;
  const bbWidth = v.bbUpper != null && v.bbLower != null && v.bbMiddle ? (v.bbUpper - v.bbLower) / v.bbMiddle : null;
  const atrPercent = v.atr14 != null && price ? v.atr14 / price : null;
  const lastVolAvg = L(volSma20);
  // Seans sürüyorsa son barın hacmi kısmidir: geçen seans süresine oranla (BIST 10:00-18:00)
  const sessionFraction = intradayFraction(c.at(-1)?.time ?? 0);
  const volumeRatio = hasVolume && lastVolAvg ? (vol.at(-1) ?? 0) / (lastVolAvg * sessionFraction) : null;
  // OBV eğimi: son 20 bardaki değişim / ortalama hacim
  const obvSlope = hasVolume && obv.length > 21 && lastVolAvg ? (obv.at(-1)! - obv.at(-21)!) / (lastVolAvg * 20) : null;

  const signals: Signal[] = [];
  const add = (s: Signal) => signals.push(s);

  // ---------------- TREND ----------------
  let trend = 0;
  if (v.sma20 != null) trend += price > v.sma20 ? 15 : -15;
  if (v.sma50 != null) trend += price > v.sma50 ? 20 : -20;
  if (v.sma200 != null) trend += price > v.sma200 ? 25 : -25;
  if (v.sma50 != null && v.sma200 != null) trend += v.sma50 > v.sma200 ? 15 : -15;
  const stDir = sup.dir.at(-1);
  if (stDir != null) trend += stDir === 1 ? 15 : -15;
  if (v.adx14 != null && v.plusDI != null && v.minusDI != null) {
    const strength = Math.min(v.adx14 / 40, 1);
    trend += (v.plusDI > v.minusDI ? 10 : -10) * strength;
  }
  trend = clamp(trend);

  const gc = crossedUp(sma50, sma200, 15);
  if (gc != null) add({ id: "golden", label: "Altın Kesişim", detail: `50 günlük ortalama 200 günlüğü yukarı kesti (${agoText(gc)}). Uzun vadeli yükseliş trendine geçiş sinyali.`, bias: "bull", weight: 3, category: "trend" });
  const dc = crossedDown(sma50, sma200, 15);
  if (dc != null) add({ id: "death", label: "Ölüm Kesişimi", detail: `50 günlük ortalama 200 günlüğü aşağı kesti (${agoText(dc)}). Uzun vadeli düşüş trendi uyarısı.`, bias: "bear", weight: 3, category: "trend" });
  const closeS: I.Series = close;
  const up200 = crossedUp(closeS, sma200, 5);
  if (up200 != null) add({ id: "x200u", label: "200G Ortalama Üzerine Çıktı", detail: `Fiyat 200 günlük ortalamanın üzerine çıktı (${agoText(up200)}).`, bias: "bull", weight: 2, category: "trend" });
  const dn200 = crossedDown(closeS, sma200, 5);
  if (dn200 != null) add({ id: "x200d", label: "200G Ortalama Altına İndi", detail: `Fiyat 200 günlük ortalamanın altına sarktı (${agoText(dn200)}).`, bias: "bear", weight: 2, category: "trend" });
  const stFlipIdx = (() => {
    for (let k = 0; k < 5; k++) {
      const a = sup.dir.at(-1 - k), b = sup.dir.at(-2 - k);
      if (a != null && b != null && a !== b) return { k, d: a };
    }
    return null;
  })();
  if (stFlipIdx) add({ id: "st", label: stFlipIdx.d === 1 ? "Supertrend AL'a Döndü" : "Supertrend SAT'a Döndü", detail: `Supertrend (10,3) yön değiştirdi (${agoText(stFlipIdx.k)}).`, bias: stFlipIdx.d === 1 ? "bull" : "bear", weight: 2, category: "trend" });
  if (v.adx14 != null && v.adx14 > 25 && v.plusDI != null && v.minusDI != null)
    add({ id: "adx", label: `Güçlü ${v.plusDI > v.minusDI ? "Yükseliş" : "Düşüş"} Trendi`, detail: `ADX ${v.adx14.toFixed(1)} — trend kuvvetli; +DI ${v.plusDI.toFixed(1)} / -DI ${v.minusDI.toFixed(1)}.`, bias: v.plusDI > v.minusDI ? "bull" : "bear", weight: 2, category: "trend" });
  if (v.sma20 != null && v.sma50 != null && v.sma200 != null) {
    if (price > v.sma20 && v.sma20 > v.sma50 && v.sma50 > v.sma200)
      add({ id: "align-up", label: "Ortalamalar Boğa Diziliminde", detail: "Fiyat > SMA20 > SMA50 > SMA200: tüm vadelerde yükseliş trendi.", bias: "bull", weight: 2, category: "trend" });
    else if (price < v.sma20 && v.sma20 < v.sma50 && v.sma50 < v.sma200)
      add({ id: "align-dn", label: "Ortalamalar Ayı Diziliminde", detail: "Fiyat < SMA20 < SMA50 < SMA200: tüm vadelerde düşüş trendi.", bias: "bear", weight: 2, category: "trend" });
  }

  // ---------------- MOMENTUM ----------------
  let mom = 0;
  if (v.rsi14 != null) {
    const r = v.rsi14;
    if (r >= 80) mom -= 20;
    else if (r >= 70) mom -= 5;
    else if (r >= 55) mom += 25;
    else if (r >= 45) mom += 0;
    else if (r >= 30) mom -= 25;
    else mom += 10; // aşırı satım: tepki potansiyeli
    if (r < 30) add({ id: "rsi-os", label: "RSI Aşırı Satım", detail: `RSI(14) ${r.toFixed(1)} — aşırı satım bölgesi; tepki yükselişi ihtimali.`, bias: "bull", weight: 2, category: "momentum" });
    if (r > 70) add({ id: "rsi-ob", label: "RSI Aşırı Alım", detail: `RSI(14) ${r.toFixed(1)} — aşırı alım bölgesi; kâr satışı riski.`, bias: "bear", weight: 2, category: "momentum" });
  }
  if (v.macdHist != null) {
    const h0 = v.macdHist, h1 = I.at(m.hist, 1);
    mom += h0 > 0 ? 20 : -20;
    if (h1 != null) mom += h0 > h1 ? 10 : -10;
  }
  const mu = crossedUp(m.line, m.signal, 3);
  if (mu != null) add({ id: "macd-u", label: "MACD Al Kesişimi", detail: `MACD sinyal hattını yukarı kesti (${agoText(mu)})${(v.macd ?? 0) < 0 ? ", sıfırın altında — erken dönüş sinyali" : ""}.`, bias: "bull", weight: 2, category: "momentum" });
  const md = crossedDown(m.line, m.signal, 3);
  if (md != null) add({ id: "macd-d", label: "MACD Sat Kesişimi", detail: `MACD sinyal hattını aşağı kesti (${agoText(md)}).`, bias: "bear", weight: 2, category: "momentum" });
  if (v.stochK != null && v.stochD != null) {
    const su = crossedUp(st.k, st.d, 2), sd = crossedDown(st.k, st.d, 2);
    if (su != null && v.stochK < 25) add({ id: "stoch-u", label: "Stokastik Dipten Dönüş", detail: `Stokastik %K, %D'yi aşırı satım bölgesinde yukarı kesti (${v.stochK.toFixed(0)}).`, bias: "bull", weight: 1, category: "momentum" });
    if (sd != null && v.stochK > 75) add({ id: "stoch-d", label: "Stokastik Tepeden Dönüş", detail: `Stokastik %K, %D'yi aşırı alım bölgesinde aşağı kesti (${v.stochK.toFixed(0)}).`, bias: "bear", weight: 1, category: "momentum" });
  }
  const r1m = pct(price, close.at(-22) ?? null), r3m = pct(price, close.at(-64) ?? null);
  if (r1m != null) mom += clamp(r1m * 200, -20, 20);
  if (r3m != null) mom += clamp(r3m * 80, -15, 15);
  // RSI uyumsuzluğu (basit): son 30 barda fiyat yeni dip yaparken RSI daha yüksek dip
  const div = rsiDivergence(close, rsi);
  if (div === "bull") add({ id: "div-bull", label: "Pozitif Uyumsuzluk", detail: "Fiyat daha düşük dip yaparken RSI daha yüksek dip yaptı — satış baskısı zayıflıyor.", bias: "bull", weight: 2, category: "momentum" });
  if (div === "bear") add({ id: "div-bear", label: "Negatif Uyumsuzluk", detail: "Fiyat daha yüksek tepe yaparken RSI daha düşük tepe yaptı — alım gücü zayıflıyor.", bias: "bear", weight: 2, category: "momentum" });
  mom = clamp(mom);

  // ---------------- VOLATİLİTE ----------------
  let vola = 0;
  if (bbPercentB != null) {
    if (bbPercentB > 1) {
      vola += trend > 0 ? 15 : -20;
      add({ id: "bb-up", label: "Üst Bollinger Bandı Kırıldı", detail: `Fiyat üst bandın üzerinde (%B ${(bbPercentB * 100).toFixed(0)}). ${trend > 0 ? "Trendle uyumlu güçlü momentum." : "Aşırı uzama, geri çekilme riski."}`, bias: trend > 0 ? "bull" : "bear", weight: 1, category: "volatilite" });
    } else if (bbPercentB < 0) {
      vola += trend < 0 ? -15 : 20;
      add({ id: "bb-dn", label: "Alt Bollinger Bandı Kırıldı", detail: `Fiyat alt bandın altında (%B ${(bbPercentB * 100).toFixed(0)}). ${trend < 0 ? "Düşüş trendinde satış baskısı." : "Aşırı satım, tepki potansiyeli."}`, bias: trend < 0 ? "bear" : "bull", weight: 1, category: "volatilite" });
    } else vola += (0.5 - bbPercentB) * 30; // banda göre ortalamaya dönüş
  }
  const widthSeries = bb.upper.map((u, i) => (u != null && bb.lower[i] != null && bb.middle[i] ? (u - bb.lower[i]!) / bb.middle[i]! : null)).filter((x): x is number => x != null);
  if (bbWidth != null && widthSeries.length > 120) {
    const recent = widthSeries.slice(-120);
    const rank = recent.filter((w) => w < bbWidth).length / recent.length;
    if (rank < 0.1) add({ id: "squeeze", label: "Bollinger Sıkışması", detail: "Bant genişliği son 6 ayın en dar %10'unda — sert bir hareket yaklaşıyor olabilir (yön teyidi bekleyin).", bias: "neutral", weight: 2, category: "volatilite" });
  }
  if (atrPercent != null) vola -= clamp((atrPercent - 0.03) * 500, -10, 20); // aşırı oynaklığı cezalandır
  vola = clamp(vola);

  // ---------------- HACİM ----------------
  let volume = 0;
  if (obvSlope != null) volume += clamp(obvSlope * 60, -40, 40);
  if (v.mfi14 != null) {
    volume += (v.mfi14 - 50) * 0.8;
    if (v.mfi14 > 80) add({ id: "mfi-ob", label: "MFI Aşırı Alım", detail: `Para akışı endeksi ${v.mfi14.toFixed(0)} — hacimli aşırı alım.`, bias: "bear", weight: 1, category: "hacim" });
    if (v.mfi14 < 20) add({ id: "mfi-os", label: "MFI Aşırı Satım", detail: `Para akışı endeksi ${v.mfi14.toFixed(0)} — hacimli aşırı satım.`, bias: "bull", weight: 1, category: "hacim" });
  }
  if (volumeRatio != null && volumeRatio >= 2) {
    const upDay = price >= prev;
    volume += upDay ? 25 : -25;
    add({ id: "vol-spike", label: `Hacim Patlaması (${volumeRatio.toFixed(1)}x)`, detail: `${sessionFraction < 1 ? "Seansın bu saatine göre oranlanmış hacim" : "Son işlem günü hacmi"} 20 günlük ortalamanın ${volumeRatio.toFixed(1)} katı, ${upDay ? "yükselişle — kurumsal alım işareti olabilir" : "düşüşle — dağıtım/satış baskısı"}.`, bias: upDay ? "bull" : "bear", weight: 2, category: "hacim" });
  }
  if (obvSlope != null && r1m != null) {
    if (obvSlope > 0.15 && r1m < 0) add({ id: "obv-acc", label: "Gizli Toplama", detail: "Fiyat son 1 ayda düşerken OBV yükseliyor — sessiz birikim olabilir.", bias: "bull", weight: 2, category: "hacim" });
    if (obvSlope < -0.15 && r1m > 0) add({ id: "obv-dist", label: "Gizli Dağıtım", detail: "Fiyat son 1 ayda yükselirken OBV düşüyor — yükseliş hacimle desteklenmiyor.", bias: "bear", weight: 2, category: "hacim" });
  }
  volume = clamp(volume);

  // ---------------- FORMASYON / SEVİYE ----------------
  const look = c.slice(-252);
  const high52 = Math.max(...look.map((x) => x.high));
  const low52 = Math.min(...look.map((x) => x.low));
  const fromHigh52 = price / high52 - 1;
  if (fromHigh52 > -0.02) add({ id: "52h", label: "52 Hafta Zirvesine Yakın", detail: `Fiyat 52 haftalık zirvenin %${Math.abs(fromHigh52 * 100).toFixed(1)} yakınında — güçlü göreceli performans.`, bias: "bull", weight: 2, category: "formasyon" });
  if (price / low52 - 1 < 0.03) add({ id: "52l", label: "52 Hafta Dibine Yakın", detail: "Fiyat 52 haftalık dibe çok yakın — trend zayıf, dip teyidi aranmalı.", bias: "bear", weight: 2, category: "formasyon" });
  // Gap
  if (c.length > 2) {
    const today = c.at(-1)!, yest = c.at(-2)!;
    if (today.low > yest.high * 1.01) add({ id: "gap-up", label: "Yukarı Boşluk", detail: `Fiyat önceki günün zirvesinin üzerinde boşlukla açıldı (%${((today.low / yest.high - 1) * 100).toFixed(1)}).`, bias: "bull", weight: 1, category: "formasyon" });
    if (today.high < yest.low * 0.99) add({ id: "gap-dn", label: "Aşağı Boşluk", detail: `Fiyat önceki günün dibinin altında boşlukla açıldı.`, bias: "bear", weight: 1, category: "formasyon" });
  }

  const levels = I.supportResistance(c);
  const fibs = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].map((f) => ({ level: `%${(f * 100).toFixed(1)}`, price: high52 - (high52 - low52) * f }));

  // ---------------- RİSK ----------------
  const rets = I.dailyReturns(close.slice(-253));
  const volAnn = rets.length > 20 ? I.std(rets) * Math.sqrt(252) : null;
  const annRet = rets.length > 20 ? Math.pow(close.at(-1)! / close.at(-rets.length - 1)!, 252 / rets.length) - 1 : null;
  const sharpe = volAnn && annRet != null ? (annRet - RISK_FREE) / volAnn : null;
  const downside = rets.filter((r) => r < 0);
  const dd = downside.length > 5 ? Math.sqrt(downside.reduce((a, b) => a + b * b, 0) / rets.length) * Math.sqrt(252) : null;
  const sortino = dd && annRet != null ? (annRet - RISK_FREE) / dd : null;
  const sorted = [...rets].sort((a, b) => a - b);
  const var95 = sorted.length > 50 ? sorted[Math.floor(sorted.length * 0.05)] : null;
  const beta = bench ? computeBeta(c, bench) : null;

  // ---------------- GETİRİLER ----------------
  const back = (n: number) => pct(price, close.at(-1 - n) ?? null);
  const year = new Date((c.at(-1)?.time ?? 0) * 1000).getFullYear();
  const firstOfYearIdx = c.findIndex((x) => new Date(x.time * 1000).getFullYear() === year);
  const ytd = firstOfYearIdx > 0 ? pct(price, close[firstOfYearIdx - 1]) : null;

  // Hacim verisi yoksa ağırlığını diğer bileşenlere dağıt
  const score = Math.round(
    clamp(hasVolume ? trend * 0.4 + mom * 0.3 + volume * 0.15 + vola * 0.15 : (trend * 0.4 + mom * 0.3 + vola * 0.15) / 0.85),
  );
  const bias = (x: number | null, y: number | null): Bias => (x == null || y == null ? "neutral" : x > y ? "bull" : "bear");
  const adxV = v.adx14;
  const strength = adxV == null ? "belirsiz" : adxV > 40 ? "çok güçlü" : adxV > 25 ? "güçlü" : adxV > 20 ? "orta" : "zayıf / yatay";

  const nearestRes = levels.filter((l) => l.kind === "direnç").sort((a, b) => a.price - b.price)[0];
  const stop = v.atr14 != null ? price - 2 * v.atr14 : null;
  const target = v.atr14 != null ? Math.max(price + 3 * v.atr14, nearestRes?.price ?? 0) : null;

  signals.sort((a, b) => b.weight - a.weight);

  return {
    symbol,
    price,
    changePercent: prev ? price / prev - 1 : 0,
    asOf: c.at(-1)?.time ?? 0,
    score,
    rating: ratingFromScore(score),
    subScores: { trend: Math.round(trend), momentum: Math.round(mom), volatility: Math.round(vola), volume: Math.round(volume) },
    trend: { short: bias(price, v.sma20), medium: bias(price, v.sma50), long: bias(price, v.sma200), adx: adxV, strength },
    indicators: { ...v, bbPercentB, bbWidth, atrPercent, obvSlope, volumeRatio },
    returns: { d1: back(1), w1: back(5), m1: back(21), m3: back(63), m6: back(126), y1: back(252), ytd },
    risk: { volatilityAnnual: volAnn, maxDrawdown: close.length > 20 ? I.maxDrawdown(close.slice(-252)) : null, sharpe, sortino, beta, var95, high52, low52, fromHigh52 },
    levels,
    fibonacci: fibs,
    signals,
    stopSuggestion: stop,
    targetSuggestion: target,
  };
}

/** Son bar bugünün (İstanbul) seans içi barıysa geçen seans oranı (0.1..1), değilse 1 */
export function intradayFraction(barTime: number, now = Date.now()): number {
  const ist = (ms: number) => new Date(ms + 3 * 3600_000); // TSİ = UTC+3 (yaz saati yok)
  const bar = ist(barTime * 1000), cur = ist(now);
  if (bar.toISOString().slice(0, 10) !== cur.toISOString().slice(0, 10)) return 1;
  const minutes = cur.getUTCHours() * 60 + cur.getUTCMinutes();
  const open = 10 * 60, close = 18 * 60 + 10;
  if (minutes >= close) return 1;
  return Math.min(1, Math.max(0.1, (minutes - open) / (close - open)));
}

function rsiDivergence(close: number[], rsi: I.Series): Bias | null {
  const n = close.length;
  if (n < 40) return null;
  const w = 30;
  const seg = close.slice(n - w);
  const rs = rsi.slice(n - w);
  // iki yerel dip / tepe bul
  const lows: number[] = [], highs: number[] = [];
  for (let i = 2; i < w - 2; i++) {
    if (seg[i] < seg[i - 1] && seg[i] < seg[i - 2] && seg[i] <= seg[i + 1] && seg[i] <= seg[i + 2]) lows.push(i);
    if (seg[i] > seg[i - 1] && seg[i] > seg[i - 2] && seg[i] >= seg[i + 1] && seg[i] >= seg[i + 2]) highs.push(i);
  }
  if (lows.length >= 2) {
    const [a, b] = lows.slice(-2);
    if (seg[b] < seg[a] && rs[b] != null && rs[a] != null && rs[b]! > rs[a]! + 2 && rs[b]! < 45 && b >= w - 8) return "bull";
  }
  if (highs.length >= 2) {
    const [a, b] = highs.slice(-2);
    if (seg[b] > seg[a] && rs[b] != null && rs[a] != null && rs[b]! < rs[a]! - 2 && rs[b]! > 55 && b >= w - 8) return "bear";
  }
  return null;
}

export function computeBeta(c: Candle[], bench: Candle[]): number | null {
  const bmap = new Map(bench.map((b) => [dayKey(b.time), b.close]));
  const pairs: [number, number][] = [];
  let prevS: number | null = null, prevB: number | null = null;
  for (const x of c.slice(-260)) {
    const bc = bmap.get(dayKey(x.time));
    if (bc == null) continue;
    if (prevS != null && prevB != null) pairs.push([x.close / prevS - 1, bc / prevB - 1]);
    prevS = x.close;
    prevB = bc;
  }
  if (pairs.length < 30) return null;
  const ms = I.mean(pairs.map((p) => p[0])), mb = I.mean(pairs.map((p) => p[1]));
  let cov = 0, vb = 0;
  for (const [s, b] of pairs) {
    cov += (s - ms) * (b - mb);
    vb += (b - mb) ** 2;
  }
  return vb ? cov / vb : null;
}

export const dayKey = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);

/** Grafik için gösterge serileri */
export function chartSeries(c: Candle[]) {
  const close = c.map((x) => x.close);
  const t = c.map((x) => x.time);
  const pack = (s: I.Series) => s.map((v, i) => (v == null ? null : { time: t[i], value: v })).filter(Boolean) as { time: number; value: number }[];
  const bb = I.bollinger(close);
  const m = I.macd(close);
  const st = I.supertrend(c);
  return {
    sma20: pack(I.sma(close, 20)),
    sma50: pack(I.sma(close, 50)),
    sma200: pack(I.sma(close, 200)),
    ema21: pack(I.ema(close, 21)),
    bbUpper: pack(bb.upper),
    bbLower: pack(bb.lower),
    bbMiddle: pack(bb.middle),
    supertrend: st.line.map((v, i) => (v == null ? null : { time: t[i], value: v, dir: st.dir[i] })).filter(Boolean) as { time: number; value: number; dir: 1 | -1 }[],
    rsi: pack(I.rsi(close)),
    macd: pack(m.line),
    macdSignal: pack(m.signal),
    macdHist: pack(m.hist),
    stochK: pack(I.stochastic(c).k),
    stochD: pack(I.stochastic(c).d),
  };
}
