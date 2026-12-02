// Ortak: hızlı piyasa anlık görüntüsü (Yahoo chart uç noktası, oturum gerektirmez) + dosya önbelleği
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const DATA_DIR = process.env.BORSA_DATA_DIR || join(homedir(), ".borsa-zeka");
const CACHE = join(DATA_DIR, "piyasa-onbellek.json");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36";

export const SYMBOLS = [
  { s: "XU100.IS", k: "BIST100" },
  { s: "USDTRY=X", k: "USD/TRY" },
  { s: "EURTRY=X", k: "EUR/TRY" },
  { s: "GC=F", k: "ONS" },
];

async function quote(symbol, timeoutMs) {
  // Not: range=1d'deki chartPreviousClose güvenilmez (iki gün öncesini verebiliyor); 5 günlük günlük barlardan hesapla
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const j = await r.json();
  const res = j.chart.result[0];
  const closes = (res.indicators.quote[0].close ?? []).filter((x) => x != null);
  const price = res.meta.regularMarketPrice ?? closes.at(-1);
  const prev = closes.length >= 2 ? closes.at(-2) : res.meta.chartPreviousClose;
  return { price, chg: prev ? (price / prev - 1) * 100 : 0, time: res.meta.regularMarketTime };
}

export function readCache() {
  try {
    return JSON.parse(readFileSync(CACHE, "utf8"));
  } catch {
    return null;
  }
}

/** maxAgeMs'den eskiyse yenile; ağ hatasında eski önbelleği döndür */
export async function snapshot({ maxAgeMs = 60_000, timeoutMs = 2500 } = {}) {
  const c = readCache();
  if (c && Date.now() - c.at < maxAgeMs) return c;
  try {
    const qs = await Promise.all(SYMBOLS.map((x) => quote(x.s, timeoutMs)));
    const data = { at: Date.now(), items: SYMBOLS.map((x, i) => ({ ...x, ...qs[i] })) };
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(CACHE, JSON.stringify(data));
    return data;
  } catch {
    return c;
  }
}

export function readUser() {
  try {
    return JSON.parse(readFileSync(join(DATA_DIR, "kullanici.json"), "utf8"));
  } catch {
    return { portfolio: [], watchlist: [], profile: {} };
  }
}

/** BIST seans durumu (TSİ, hafta içi 10:00-18:10) */
export function marketState(now = new Date()) {
  const ist = new Date(now.getTime() + 3 * 3600_000);
  const day = ist.getUTCDay();
  const min = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  if (day === 0 || day === 6) return "kapalı (hafta sonu)";
  if (min < 600) return "açılış öncesi";
  if (min <= 1090) return "seans açık";
  return "kapandı";
}

export const tr = (v, d = 2) => v.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
