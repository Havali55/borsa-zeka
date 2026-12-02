// Piyasa profili: bir Yahoo sembolünün hangi piyasaya ait olduğu ve o piyasanın
// analiz varsayımları (ölçüt endeks, risksiz faiz, seans saatleri, haber dili).
// Saf modül: ağ erişimi yok, testlerden doğrudan kullanılabilir.

export type Market = "BIST" | "US" | "OTHER";

/** Seans: yerel saat diliminde açılış/kapanış (gün başından dakika) */
export interface Session {
  tz: string;
  open: number;
  close: number;
}

export interface MarketProfile {
  market: Market;
  /** Beta için ölçüt endeks (Yahoo sembolü) */
  benchmark: string;
  benchmarkName: string;
  /** Sharpe/Sortino için yıllık risksiz getiri varsayımı (0.35 = %35) */
  riskFree: number;
  riskFreeLabel: string;
  /** Gün içi hacim oranlaması için seans; null = oranlama yapma (7/24 ya da hacimsiz enstrüman) */
  session: Session | null;
  newsLocale: NewsLocale;
}

export type NewsLocale = "tr" | "en";

/** TL için yıllık risksiz getiri varsayımı. Gerekirse .env ile değiştirin. */
export const RISK_FREE_TRY = Number(process.env.NEXT_PUBLIC_RISK_FREE ?? 0.35);
/** USD için yıllık risksiz getiri varsayımı (kısa vadeli ABD Hazine bonosu civarı). */
export const RISK_FREE_USD = Number(process.env.NEXT_PUBLIC_RISK_FREE_USD ?? 0.04);

// Borsa İstanbul pay piyasası 10:00-18:00 (kapanış seansıyla 18:10); ABD 09:30-16:00 New York saati
export const BIST_SESSION: Session = { tz: "Europe/Istanbul", open: 10 * 60, close: 18 * 60 + 10 };
export const US_SESSION: Session = { tz: "America/New_York", open: 9 * 60 + 30, close: 16 * 60 };

/**
 * Sembolün piyasası. Yahoo biçimindeki sembolü bekler:
 * "THYAO.IS", "XU100.IS" → BIST; "AAPL", "BRK-B", "^GSPC", "^IXIC" → US;
 * "USDTRY=X", "GC=F", "BTC-USD" → OTHER.
 */
export function marketOf(symbol: string): Market {
  const s = symbol.trim().toUpperCase();
  if (s.endsWith(".IS")) return "BIST";
  if (/^\^(GSPC|IXIC|DJI|NDX|RUT|VIX)$/.test(s)) return "US";
  // Sınıflı ve imtiyazlı paylar: BRK-B, BAC-PL (BTC-USD gibi 3 harfli ekler hariç)
  if (/^[A-Z]{1,5}(-[A-Z]{1,2})?$/.test(s)) return "US";
  return "OTHER";
}

const BIST: MarketProfile = {
  market: "BIST",
  benchmark: "XU100.IS",
  benchmarkName: "BIST 100",
  riskFree: RISK_FREE_TRY,
  riskFreeLabel: `TL risksiz faiz %${(RISK_FREE_TRY * 100).toFixed(0)}`,
  session: BIST_SESSION,
  newsLocale: "tr",
};

const US: MarketProfile = {
  market: "US",
  benchmark: "^GSPC",
  benchmarkName: "S&P 500",
  riskFree: RISK_FREE_USD,
  riskFreeLabel: `USD risksiz faiz %${(RISK_FREE_USD * 100).toFixed(0)}`,
  session: US_SESSION,
  newsLocale: "en",
};

// Döviz/emtia/kripto: Türk yatırımcı bakışıyla BIST 100'e göre beta ve TL faizi (önceki davranış), seans oranlaması yok
const OTHER: MarketProfile = { ...BIST, market: "OTHER", session: null };

export function profileOf(symbol: string): MarketProfile {
  const m = marketOf(symbol);
  return m === "BIST" ? BIST : m === "US" ? US : OTHER;
}

/** Bir anın verilen saat dilimindeki takvim günü (YYYY-AA-GG) ve gün başından dakikası */
export function localTime(ms: number, tz: string): { day: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return { day: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/**
 * Son bar bugünün seans içi barıysa geçen seans oranı (0.1..1), değilse 1.
 * Seans sürerken son günlük barın hacmi kısmidir; 20 günlük ortalamayla adil kıyas için oranlanır.
 */
export function intradayFraction(barTime: number, now = Date.now(), session: Session | null = BIST_SESSION): number {
  if (!session) return 1;
  const bar = localTime(barTime * 1000, session.tz);
  const cur = localTime(now, session.tz);
  if (bar.day !== cur.day) return 1;
  if (cur.minutes >= session.close) return 1;
  return Math.min(1, Math.max(0.1, (cur.minutes - session.open) / (session.close - session.open)));
}

/**
 * Günlük barın takvim günü, barın kendi borsasının saat diliminde. Yahoo döviz barlarını Londra gece
 * yarısına damgalar (yazın 23:00 UTC); UTC'ye göre gün almak onları bir önceki güne kaydırır.
 * Saat dilimi bilinmiyorsa UTC günü döner.
 */
export function barDay(time: number, tz?: string | null): string {
  return tz ? localTime(time * 1000, tz).day : new Date(time * 1000).toISOString().slice(0, 10);
}

/**
 * Gün → kur arama fonksiyonu. Tam gün yoksa en fazla maxGapDays gün önceki son kuru kullanır
 * (tatil/hafta sonu farkları); daha eskisi yoksa null.
 */
export function fxLookup(bars: { time: number; close: number }[], tz?: string | null, maxGapDays = 4): (day: string) => number | null {
  const pts = bars.map((b) => [barDay(b.time, tz), b.close] as const).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return (day: string) => {
    let lo = 0, hi = pts.length - 1, k = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] <= day) {
        k = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    if (k < 0) return null;
    const gap = (Date.parse(day) - Date.parse(pts[k][0])) / 86_400_000;
    return gap <= maxGapDays ? pts[k][1] : null;
  };
}
