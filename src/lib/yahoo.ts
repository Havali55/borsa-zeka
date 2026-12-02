// Yahoo Finance veri katmanı (sunucu tarafı). Gecikmeli veri, ücretsiz.
import "server-only";
import type { Candle, Fundamentals, Quote } from "./types";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

// ---------- basit bellek içi önbellek ----------
type Entry = { at: number; ttl: number; value: unknown };
const g = globalThis as unknown as { __bistCache?: Map<string, Entry>; __bistSession?: Session };
const cache: Map<string, Entry> = (g.__bistCache ??= new Map());

async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), ttl: ttlMs, value });
  if (cache.size > 2000) {
    const now = Date.now();
    for (const [k, e] of cache) if (now - e.at > e.ttl) cache.delete(k);
  }
  return value;
}

// ---------- cookie + crumb oturumu ----------
type Session = { cookie: string; crumb: string; at: number };

async function getSession(force = false): Promise<Session> {
  if (!force && g.__bistSession && Date.now() - g.__bistSession.at < 30 * 60_000) return g.__bistSession;
  const r = await fetch("https://fc.yahoo.com", { signal: AbortSignal.timeout(12_000), headers: { "User-Agent": UA }, redirect: "manual" });
  const setCookies = r.headers.getSetCookie?.() ?? [];
  const cookie = setCookies.map((c) => c.split(";")[0]).join("; ");
  const cr = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", {
    signal: AbortSignal.timeout(12_000),
    headers: { "User-Agent": UA, Cookie: cookie },
  });
  const crumb = (await cr.text()).trim();
  if (!crumb || crumb.includes("<") || crumb.length > 40) throw new Error("Yahoo oturumu açılamadı");
  g.__bistSession = { cookie, crumb, at: Date.now() };
  return g.__bistSession;
}

async function authedJson(url: string, retry = true): Promise<unknown> {
  const s = await getSession(!retry);
  const sep = url.includes("?") ? "&" : "?";
  const r = await fetch(`${url}${sep}crumb=${encodeURIComponent(s.crumb)}`, {
    signal: AbortSignal.timeout(12_000),
    headers: { "User-Agent": UA, Cookie: s.cookie },
    cache: "no-store",
  });
  if ((r.status === 401 || r.status === 403) && retry) return authedJson(url, false);
  if (!r.ok) throw new Error(`Yahoo ${r.status}`);
  return r.json();
}

// ---------- geçmiş fiyatlar ----------
export type Range = "1d" | "5d" | "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y" | "10y" | "max";
export type Interval = "1m" | "5m" | "15m" | "30m" | "60m" | "1d" | "1wk" | "1mo";

export interface History {
  symbol: string;
  currency: string;
  name?: string;
  exchangeTimezone?: string;
  price: number;
  previousClose: number;
  candles: Candle[];
}

export async function getHistory(symbol: string, range: Range = "1y", interval: Interval = "1d"): Promise<History> {
  const intraday = !["1d", "1wk", "1mo"].includes(interval);
  return cached(`h:${symbol}:${range}:${interval}`, intraday ? 60_000 : 5 * 60_000, async () => {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false&events=div%2Csplit`;
    const r = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { "User-Agent": UA }, cache: "no-store" });
    if (!r.ok) throw new Error(`${symbol} için veri alınamadı (${r.status})`);
    const j = (await r.json()) as {
      chart: { result?: ChartResult[]; error?: { description?: string } };
    };
    const res = j.chart.result?.[0];
    if (!res) throw new Error(j.chart.error?.description ?? `${symbol} bulunamadı`);
    const q = res.indicators.quote[0] ?? {};
    const adj = res.indicators.adjclose?.[0]?.adjclose;
    const ts = res.timestamp ?? [];
    const candles: Candle[] = [];
    for (let i = 0; i < ts.length; i++) {
      const o = q.open?.[i], h = q.high?.[i], l = q.low?.[i], c = q.close?.[i];
      if (o == null || h == null || l == null || c == null) continue;
      // Temettü/bölünme düzeltmesi (günlük veride): OHLC'yi adjclose oranıyla ölçekle
      const f = !intraday && adj?.[i] != null && c ? adj[i]! / c : 1;
      candles.push({
        time: ts[i],
        open: o * f,
        high: h * f,
        low: l * f,
        close: c * f,
        volume: q.volume?.[i] ?? 0,
      });
    }
    // Aynı zaman damgasını tekilleştir (Yahoo bazen son barı tekrarlar)
    const dedup: Candle[] = [];
    for (const c of candles) {
      if (dedup.length && dedup[dedup.length - 1].time === c.time) dedup[dedup.length - 1] = c;
      else if (!dedup.length || c.time > dedup[dedup.length - 1].time) dedup.push(c);
    }
    const m = res.meta;
    return {
      symbol: m.symbol,
      currency: m.currency ?? "TRY",
      name: m.longName ?? m.shortName,
      exchangeTimezone: m.exchangeTimezoneName,
      price: m.regularMarketPrice ?? dedup.at(-1)?.close ?? 0,
      // chartPreviousClose kısa aralıklarda güvenilmez; günlük veride bir önceki barı kullan
      previousClose: (!intraday ? dedup.at(-2)?.close : undefined) ?? m.previousClose ?? m.chartPreviousClose ?? 0,
      candles: dedup,
    };
  });
}

interface ChartResult {
  meta: {
    symbol: string;
    currency?: string;
    longName?: string;
    shortName?: string;
    exchangeTimezoneName?: string;
    regularMarketPrice?: number;
    chartPreviousClose?: number;
    previousClose?: number;
  };
  timestamp?: number[];
  indicators: {
    quote: { open?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[]; close?: (number | null)[]; volume?: (number | null)[] }[];
    adjclose?: { adjclose?: (number | null)[] }[];
  };
}

// ---------- toplu kotasyon ----------
interface RawQuote {
  symbol: string;
  shortName?: string;
  longName?: string;
  currency?: string;
  regularMarketPrice?: number;
  regularMarketChange?: number;
  regularMarketChangePercent?: number;
  regularMarketVolume?: number;
  regularMarketPreviousClose?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketOpen?: number;
  regularMarketTime?: number;
  averageDailyVolume3Month?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  marketCap?: number;
  trailingPE?: number;
  priceToBook?: number;
  marketState?: string;
}

export async function getQuotes(symbols: string[]): Promise<Quote[]> {
  const uniq = [...new Set(symbols.map((s) => s.trim()).filter(Boolean))];
  if (!uniq.length) return [];
  const chunks: string[][] = [];
  for (let i = 0; i < uniq.length; i += 50) chunks.push(uniq.slice(i, i + 50));
  const out = await Promise.all(
    chunks.map((ch) =>
      cached(`q:${ch.join(",")}`, 30_000, async () => {
        const j = (await authedJson(
          `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(ch.join(","))}`,
        )) as { quoteResponse: { result: RawQuote[] } };
        return j.quoteResponse.result.map(toQuote);
      }),
    ),
  );
  return out.flat();
}

function toQuote(r: RawQuote): Quote {
  return {
    symbol: r.symbol,
    name: r.longName ?? r.shortName ?? r.symbol,
    currency: r.currency ?? "TRY",
    price: r.regularMarketPrice ?? 0,
    change: r.regularMarketChange ?? 0,
    changePercent: r.regularMarketChangePercent ?? 0,
    volume: r.regularMarketVolume ?? 0,
    avgVolume: r.averageDailyVolume3Month ?? 0,
    previousClose: r.regularMarketPreviousClose ?? 0,
    open: r.regularMarketOpen ?? 0,
    dayHigh: r.regularMarketDayHigh ?? 0,
    dayLow: r.regularMarketDayLow ?? 0,
    high52: r.fiftyTwoWeekHigh ?? 0,
    low52: r.fiftyTwoWeekLow ?? 0,
    marketCap: r.marketCap ?? 0,
    pe: r.trailingPE ?? null,
    pb: r.priceToBook ?? null,
    time: r.regularMarketTime ?? 0,
    marketState: r.marketState ?? "",
  };
}

// ---------- temel veriler ----------
type Raw = { raw?: number; fmt?: string } | undefined;
const num = (v: Raw | number | undefined): number | null =>
  typeof v === "number" ? v : v && typeof v.raw === "number" ? v.raw : null;

export async function getFundamentals(symbol: string): Promise<Fundamentals> {
  return cached(`f2:${symbol}`, 6 * 3600_000, async () => {
    const mods = "summaryDetail,defaultKeyStatistics,financialData,assetProfile,price";
    const j = (await authedJson(
      `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?modules=${mods}`,
    )) as { quoteSummary: { result?: Record<string, Record<string, Raw & string>>[] } };
    const r = j.quoteSummary.result?.[0] ?? {};
    const sd = r.summaryDetail ?? {}, ks = r.defaultKeyStatistics ?? {}, fd = r.financialData ?? {};
    const ap = (r.assetProfile ?? {}) as Record<string, unknown>;
    const pr = (r.price ?? {}) as Record<string, unknown>;
    // Finansallar fiyattan farklı para biriminde (ör. THY: USD) ise fiyat bazlı oranları kurla düzelt
    const finCur = (fd.financialCurrency as unknown as string) ?? null;
    const quoteCur = (pr.currency as string) ?? "TRY";
    let fx = 1;
    if (finCur && finCur !== quoteCur) {
      const fxq = await getQuotes([`${finCur}${quoteCur}=X`]).catch(() => []);
      fx = fxq[0]?.price || 1;
    }
    const adj = (v: number | null) => (v == null ? null : v / fx);
    // Yahoo'nun BIST F/K verisi zaman zaman tutarsız (ör. 440 ya da 0,4): makul aralık dışını gösterme
    const sane = (v: number | null) => (v != null && v >= 1 && v <= 150 ? v : null);
    return {
      symbol,
      name: (pr.longName as string) ?? (pr.shortName as string) ?? symbol,
      sector: (ap.sectorDisp as string) ?? (ap.sector as string) ?? null,
      industry: (ap.industryDisp as string) ?? (ap.industry as string) ?? null,
      summary: (ap.longBusinessSummary as string) ?? null,
      website: (ap.website as string) ?? null,
      employees: (ap.fullTimeEmployees as number) ?? null,
      marketCap: num(sd.marketCap) ?? num(pr.marketCap as Raw),
      pe: sane(num(sd.trailingPE)),
      forwardPe: sane(num(sd.forwardPE) ?? num(ks.forwardPE)),
      pb: adj(num(ks.priceToBook)),
      ps: adj(num(sd.priceToSalesTrailing12Months)),
      evToEbitda: adj(num(ks.enterpriseToEbitda)),
      dividendYield: num(sd.dividendYield),
      beta: num(sd.beta) ?? num(ks.beta),
      profitMargin: num(fd.profitMargins) ?? num(ks.profitMargins),
      operatingMargin: num(fd.operatingMargins),
      roe: num(fd.returnOnEquity),
      roa: num(fd.returnOnAssets),
      revenueGrowth: num(fd.revenueGrowth),
      earningsGrowth: num(fd.earningsGrowth),
      debtToEquity: num(fd.debtToEquity),
      currentRatio: num(fd.currentRatio),
      totalRevenue: num(fd.totalRevenue),
      totalCash: num(fd.totalCash),
      totalDebt: num(fd.totalDebt),
      freeCashflow: num(fd.freeCashflow),
      targetMeanPrice: num(fd.targetMeanPrice),
      recommendationKey: (fd.recommendationKey as unknown as string) ?? null,
      analystCount: num(fd.numberOfAnalystOpinions),
      financialCurrency: (fd.financialCurrency as unknown as string) ?? null,
    };
  });
}

// ---------- arama & haberler ----------
export async function search(q: string) {
  return cached(`s:${q.toLowerCase()}`, 10 * 60_000, async () => {
    const r = await fetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=8&lang=tr-TR&region=TR`,
      { signal: AbortSignal.timeout(12_000), headers: { "User-Agent": UA }, cache: "no-store" },
    );
    if (!r.ok) return { quotes: [], news: [] };
    const j = (await r.json()) as {
      quotes?: { symbol: string; shortname?: string; longname?: string; exchDisp?: string; quoteType?: string }[];
      news?: { title: string; publisher: string; link: string; providerPublishTime: number }[];
    };
    return {
      quotes: (j.quotes ?? []).map((x) => ({
        symbol: x.symbol,
        name: x.longname ?? x.shortname ?? x.symbol,
        exchange: x.exchDisp ?? "",
        type: x.quoteType ?? "",
      })),
      news: (j.news ?? []).map((n) => ({ title: n.title, publisher: n.publisher, link: n.link, time: n.providerPublishTime })),
    };
  });
}

/** Sınırlı eşzamanlılıkla eşle */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<(R | null)[]> {
  const out: (R | null)[] = new Array(items.length).fill(null);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        try {
          out[idx] = await fn(items[idx]);
        } catch {
          out[idx] = null;
        }
      }
    }),
  );
  return out;
}

// ---------- haberler (Google News RSS) ----------
export interface NewsItem {
  title: string;
  source: string;
  link: string;
  time: number; // unix saniye
}

const decodeXml = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();

const NEWS_LOCALES = { tr: "hl=tr&gl=TR&ceid=TR:tr", en: "hl=en-US&gl=US&ceid=US:en" } as const;

/** Google News RSS başlıkları. locale "tr" (varsayılan, KAP dahil Türkçe kaynaklar) ya da "en" (ABD kaynakları). */
export async function getNews(query: string, limit = 12, locale: keyof typeof NEWS_LOCALES = "tr"): Promise<NewsItem[]> {
  const all = await cached(`n3:${locale}:${query.toLowerCase()}`, 10 * 60_000, async () => {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${NEWS_LOCALES[locale]}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { "User-Agent": UA }, cache: "no-store" });
    if (!r.ok) return [];
    const xml = await r.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
      const it = m[1];
      const get = (tag: string) => decodeXml(it.match(new RegExp(String.raw`<${tag}[^>]*>([\s\S]*?)</${tag}>`))?.[1] ?? "");
      const source = get("source");
      let title = get("title");
      if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
      return { title, source, link: get("link"), time: Math.floor(new Date(get("pubDate")).getTime() / 1000) || 0 };
    });
    // Son 60 günün haberleri, en yeni önce; aynı başlığı tekilleştir
    const cutoff = Date.now() / 1000 - 60 * 86400;
    const seen = new Set<string>();
    return items
      .filter((x) => x.time > cutoff && x.title && !seen.has(x.title) && seen.add(x.title))
      .sort((a, b) => b.time - a.time);
  });
  // Önbellekte tam liste tutulur; limit her çağrıda ayrı uygulanır
  return all.slice(0, limit);
}
