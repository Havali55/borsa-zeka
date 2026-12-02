"use client";
import { BriefcaseBusiness, ExternalLink, FlaskConical, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChatMessages, useChat } from "@/components/chat";
import { CommandChip } from "@/components/claude-code/command";
import { BiasDot, Disclaimer, ErrorNote, PanelTitle, ScoreBalance, Segmented, Skeleton, Stat } from "@/components/ui";
import { compact, dateTR, num, pct, price, scoreColor, tone } from "@/lib/format";
import { usePortfolio, useWatchlist } from "@/lib/store";
import type { Analysis, Bias, Candle, Fundamentals } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { StockChart, type ChartSeries, type Lower, type Overlay } from "./stock-chart";

interface StockResp {
  symbol: string;
  code: string;
  name: string;
  sector: string | null;
  currency: string;
  market?: "BIST" | "US" | "OTHER";
  benchmark?: string;
  candles: Candle[];
  series: ChartSeries;
  analysis: Analysis;
}

const RANGES = [
  { value: "1G", label: "1G", range: "1d", interval: "5m" },
  { value: "5G", label: "5G", range: "5d", interval: "30m" },
  { value: "1A", label: "1A", range: "1mo", interval: "1d" },
  { value: "3A", label: "3A", range: "3mo", interval: "1d" },
  { value: "6A", label: "6A", range: "6mo", interval: "1d" },
  { value: "1Y", label: "1Y", range: "1y", interval: "1d" },
  { value: "2Y", label: "2Y", range: "2y", interval: "1d" },
  { value: "5Y", label: "5Y", range: "5y", interval: "1wk" },
  { value: "Tümü", label: "Tümü", range: "max", interval: "1mo" },
] as const;
type RangeKey = (typeof RANGES)[number]["value"];

const OVERLAYS: { key: Overlay; label: string; color: string }[] = [
  { key: "sma20", label: "SMA 20", color: "#6ea8fe" },
  { key: "sma50", label: "SMA 50", color: "#f2b33d" },
  { key: "sma200", label: "SMA 200", color: "#c792ea" },
  { key: "bb", label: "Bollinger", color: "#7fdbca" },
  { key: "st", label: "Supertrend", color: "#22c3a0" },
  { key: "levels", label: "Destek/direnç", color: "#8a99b4" },
];

export function StockView({ code }: { code: string }) {
  const [rk, setRk] = useState<RangeKey>("1Y");
  const [overlays, setOverlays] = useState<Set<Overlay>>(() => new Set<Overlay>(["sma50", "sma200", "levels"]));
  const [lower, setLower] = useState<Lower>("rsi");
  const r = RANGES.find((x) => x.value === rk)!;
  const { data, error, loading, reload } = useApi<StockResp>(`/api/stock/${encodeURIComponent(code)}?range=${r.range}&interval=${r.interval}`, { refreshMs: 60_000 });
  const isEquity = code.length <= 6 && /^[A-Z0-9]+$/.test(code) && !code.startsWith("XU") && !code.startsWith("X");
  const isBist = /^[A-Z0-9]+$/.test(code);
  const { data: fund } = useApi<Fundamentals>(isBist && !code.startsWith("XU") ? `/api/fundamentals/${code}` : null, { staleMs: 3600_000 });
  const { data: news } = useApi<{ title: string; source: string; link: string; time: number }[]>(`/api/news?q=${encodeURIComponent(code)}`, { staleMs: 600_000 });
  const wl = useWatchlist();

  if (error && !data)
    return (
      <div className="mx-auto max-w-xl pt-10">
        <ErrorNote message={`“${code}” için veri bulunamadı. Kodu kontrol edin (ör. THYAO, ASELS) ya da üstteki aramayı kullanın.`} onRetry={reload} />
      </div>
    );

  const a = data?.analysis;
  const toggle = (k: Overlay) =>
    setOverlays((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  return (
    <div className="mx-auto max-w-[1500px]">
      {/* Başlık */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-[28px] leading-none font-bold">{code}</h1>
            {isBist && (
              <button onClick={() => wl.toggle(code)} aria-pressed={wl.has(code)} aria-label={wl.has(code) ? "İzleme listesinden çıkar" : "İzleme listesine ekle"} className="rounded-md p-1 text-faint hover:text-saffron">
                <Star className={`size-5 ${wl.has(code) ? "fill-saffron text-saffron" : ""}`} />
              </button>
            )}
          </div>
          <div className="mt-1.5 truncate text-sm text-muted">
            {data ? `${data.name}${data.sector ? ` · ${data.sector}` : ""}` : <Skeleton className="h-4 w-48" />}
          </div>
        </div>
        <div className="flex items-end gap-5">
          {a ? (
            <div className="text-right">
              <div className="num font-display text-[30px] leading-none font-semibold">
                {price(a.price)} <span className="text-base font-normal text-muted">{data?.currency === "TRY" ? "₺" : data?.currency}</span>
              </div>
              <div className={`num mt-1.5 text-sm font-medium ${tone(a.changePercent)}`}>
                {pct(a.changePercent)} <span className="text-faint">· son bar {dateTR(a.asOf)}</span>
              </div>
            </div>
          ) : (
            <Skeleton className="h-12 w-40" />
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Grafik */}
        <section className="panel flex flex-col p-3 xl:col-span-8" aria-label="Fiyat grafiği">
          <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
            <Segmented value={rk} onChange={setRk} options={RANGES.map((x) => ({ value: x.value, label: x.label }))} />
            <div className="flex flex-wrap gap-1">
              {OVERLAYS.map((o) => (
                <button
                  key={o.key}
                  onClick={() => toggle(o.key)}
                  aria-pressed={overlays.has(o.key)}
                  className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs ring-1 transition-colors ${overlays.has(o.key) ? "bg-panel-2 text-text ring-line" : "text-faint ring-transparent hover:text-muted"}`}
                >
                  <span className="h-0.5 w-3 rounded" style={{ background: o.color, opacity: overlays.has(o.key) ? 1 : 0.4 }} />
                  {o.label}
                </button>
              ))}
            </div>
            <div className="ml-auto">
              <Segmented value={lower} onChange={setLower} options={[{ value: "rsi", label: "RSI" }, { value: "macd", label: "MACD" }, { value: "stoch", label: "Stokastik" }, { value: "none", label: "Yok" }]} />
            </div>
          </div>
          <div className="relative h-[440px] sm:h-[540px]">
            {data ? (
              <StockChart candles={data.candles} series={data.series} levels={a?.levels ?? []} overlays={overlays} lower={lower} intraday={r.interval.endsWith("m")} />
            ) : (
              <Skeleton className="h-full w-full" />
            )}
            {loading && data && <div className="absolute top-2 right-16 text-[11px] text-faint">yükleniyor…</div>}
          </div>
          {a && <Returns a={a} />}
        </section>

        {/* Teknik özet */}
        <aside className="flex flex-col gap-4 xl:col-span-4">
          {a ? <Verdict a={a} code={code} /> : <Skeleton className="h-[260px]" />}
          {a ? <Signals a={a} /> : <Skeleton className="h-[220px]" />}
        </aside>

        {a && (
          <>
            <section className="panel p-4 xl:col-span-4">
              <TradePlan a={a} code={code} isEquity={isEquity} />
            </section>
            <section className="panel p-4 xl:col-span-4">
              <Indicators a={a} />
            </section>
            <section className="panel p-4 xl:col-span-4">
              <Risk a={a} us={data?.market === "US"} benchmark={data?.benchmark} />
            </section>
          </>
        )}

        <section className="xl:col-span-8">
          <AiPanel code={code} name={data?.name} />
        </section>
        <section className="panel p-4 xl:col-span-4">
          <PanelTitle hint="Son 60 gün, Türkçe kaynaklar">Haberler</PanelTitle>
          {news?.length ? (
            <ul className="flex flex-col divide-y divide-line/70">
              {news.slice(0, 8).map((n) => (
                <li key={n.link} className="py-2.5 first:pt-0">
                  <a href={n.link} target="_blank" rel="noreferrer" className="group block">
                    <span className="text-sm leading-snug group-hover:text-saffron">{n.title}</span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-faint">
                      {n.source} · {dateTR(n.time, true)} <ExternalLink className="size-3" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-faint">Bu sembol için güncel haber bulunamadı. Analiste sorarak web’de arama yaptırabilirsiniz.</p>
          )}
        </section>

        {fund && (fund.pe != null || fund.marketCap != null || fund.summary) && (
          <section className="panel p-4 xl:col-span-12">
            <FundamentalsPanel f={fund} price={a?.price} />
          </section>
        )}
      </div>
      <div className="mt-6">
        <Disclaimer />
      </div>
    </div>
  );
}

function Returns({ a }: { a: Analysis }) {
  const items: [string, number | null][] = [
    ["1 gün", a.returns.d1],
    ["1 hafta", a.returns.w1],
    ["1 ay", a.returns.m1],
    ["3 ay", a.returns.m3],
    ["6 ay", a.returns.m6],
    ["Yıl başı", a.returns.ytd],
    ["1 yıl", a.returns.y1],
  ];
  return (
    <div className="mt-3 grid grid-cols-4 gap-y-3 border-t border-line px-1 pt-3 sm:grid-cols-7">
      {items.map(([l, v]) => (
        <Stat key={l} label={l} value={pct(v)} valueClass={tone(v)} />
      ))}
    </div>
  );
}

const biasLabel = (b: Bias) => (b === "bull" ? "Yükseliş" : b === "bear" ? "Düşüş" : "Belirsiz");

function Verdict({ a, code }: { a: Analysis; code: string }) {
  const subs: [string, number, string][] = [
    ["Trend", a.subScores.trend, "%40"],
    ["Momentum", a.subScores.momentum, "%30"],
    ["Hacim", a.subScores.volume, "%15"],
    ["Volatilite", a.subScores.volatility, "%15"],
  ];
  return (
    <section className="panel p-4" aria-label="Teknik görünüm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-semibold">Teknik görünüm</h2>
          <p className="mt-0.5 text-xs text-faint">16 gösterge, günlük veri</p>
        </div>
        <div className="text-right">
          <div className="num font-display text-[34px] leading-none font-bold" style={{ color: scoreColor(a.score) }}>
            {a.score > 0 ? `+${a.score}` : a.score}
          </div>
          <div className="mt-1 text-sm font-semibold" style={{ color: scoreColor(a.score) }}>
            {a.rating}
          </div>
        </div>
      </div>
      <ScoreBalance score={a.score} size="lg" />
      <div className="mt-5 flex flex-col gap-2.5">
        {subs.map(([label, v, w]) => (
          <div key={label} className="grid grid-cols-[88px_1fr_36px] items-center gap-3 text-xs">
            <span className="text-muted">
              {label} <span className="text-faint">{w}</span>
            </span>
            <div className="relative h-1.5 rounded-full bg-ink ring-1 ring-line/70">
              <span className="absolute top-0 bottom-0 w-px bg-faint" style={{ left: "50%" }} />
              <span className="absolute top-0 bottom-0 rounded-full" style={{ left: `${Math.min(50, (v + 100) / 2)}%`, width: `${Math.abs(v) / 2}%`, background: scoreColor(v) }} />
            </div>
            <span className="num text-right" style={{ color: scoreColor(v) }}>
              {v > 0 ? `+${v}` : v}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
        {(
          [
            ["Kısa (20G)", a.trend.short],
            ["Orta (50G)", a.trend.medium],
            ["Uzun (200G)", a.trend.long],
          ] as [string, Bias][]
        ).map(([l, b]) => (
          <div key={l}>
            <div className="text-[11px] text-faint">{l}</div>
            <div className={`mt-0.5 flex items-center gap-1.5 text-sm ${b === "bull" ? "text-up" : b === "bear" ? "text-down" : "text-muted"}`}>
              <BiasDot bias={b} />
              {biasLabel(b)}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">
        Trend gücü: <span className="text-text">{a.trend.strength}</span>
        {a.trend.adx != null && <span className="num text-faint"> (ADX {num(a.trend.adx, 1)})</span>}
      </p>
      <Link href={`/backtest?symbol=${code}&strategy=composite`} className="mt-3 inline-flex items-center gap-1.5 text-xs text-info hover:underline">
        <FlaskConical className="size-3.5" /> Bu skorun bu hissedeki geçmiş başarısını test et
      </Link>
    </section>
  );
}

function Signals({ a }: { a: Analysis }) {
  const bull = a.signals.filter((s) => s.bias === "bull").length;
  const bear = a.signals.filter((s) => s.bias === "bear").length;
  return (
    <section className="panel p-4" aria-label="Aktif sinyaller">
      <PanelTitle
        aside={
          <span className="num text-xs text-muted">
            <span className="text-up">{bull} olumlu</span> · <span className="text-down">{bear} olumsuz</span>
          </span>
        }
      >
        Aktif sinyaller
      </PanelTitle>
      {a.signals.length ? (
        <ul className="flex flex-col gap-2.5">
          {a.signals.map((s) => (
            <li key={s.id} className="flex gap-2.5">
              <span className="mt-1.5">
                <BiasDot bias={s.bias} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-medium">
                  {s.label}
                  {s.weight === 3 && <span className="ml-1.5 rounded bg-saffron/15 px-1 py-px text-[10px] font-semibold text-saffron">önemli</span>}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-faint">Şu anda belirgin bir sinyal yok; fiyat göstergeler arasında kararsız.</p>
      )}
    </section>
  );
}

function TradePlan({ a, code, isEquity }: { a: Analysis; code: string; isEquity: boolean }) {
  const { add } = usePortfolio();
  const [added, setAdded] = useState(false);
  const res = a.levels.filter((l) => l.kind === "direnç").sort((x, y) => x.price - y.price);
  const sup = a.levels.filter((l) => l.kind === "destek").sort((x, y) => y.price - x.price);
  const risk = a.stopSuggestion != null ? a.price - a.stopSuggestion : null;
  const reward = a.targetSuggestion != null ? a.targetSuggestion - a.price : null;
  const rr = risk && reward ? reward / risk : null;
  return (
    <div>
      <PanelTitle hint="ATR(14) ve pivot kümelerinden hesaplanır">Seviyeler ve işlem planı</PanelTitle>
      <div className="flex flex-col gap-1 text-sm">
        {[...res].reverse().map((l) => (
          <LevelRow key={`r${l.price}`} label="Direnç" p={l.price} cur={a.price} strength={l.strength} kind="r" />
        ))}
        <div className="my-1 flex items-center gap-2 text-xs">
          <span className="h-px flex-1 bg-saffron/50" />
          <span className="num text-saffron">Fiyat {price(a.price)}</span>
          <span className="h-px flex-1 bg-saffron/50" />
        </div>
        {sup.map((l) => (
          <LevelRow key={`s${l.price}`} label="Destek" p={l.price} cur={a.price} strength={l.strength} kind="s" />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3">
        <Stat label="Zarar durdur (2×ATR)" value={price(a.stopSuggestion)} sub={<span className="text-down">{pct(a.stopSuggestion ? a.stopSuggestion / a.price - 1 : null)}</span>} />
        <Stat label="Hedef" value={price(a.targetSuggestion)} sub={<span className="text-up">{pct(a.targetSuggestion ? a.targetSuggestion / a.price - 1 : null)}</span>} />
        <Stat label="Ödül/risk" value={rr ? `${num(rr, 1)}×` : "—"} sub={rr ? (rr >= 2 ? "elverişli" : rr >= 1.3 ? "makul" : "zayıf") : undefined} />
      </div>
      {isEquity && (
        <button
          onClick={() => {
            add({ symbol: code, quantity: 100, cost: a.price });
            setAdded(true);
          }}
          disabled={added}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-panel-2 px-3 py-1.5 text-xs text-text ring-1 ring-line hover:bg-line disabled:opacity-60"
        >
          <BriefcaseBusiness className="size-3.5" />
          {added ? "Portföye eklendi (100 lot)" : "Portföye 100 lot ekle"}
        </button>
      )}
    </div>
  );
}

function LevelRow({ label, p, cur, strength, kind }: { label: string; p: number; cur: number; strength: number; kind: "r" | "s" }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={`flex items-center gap-2 text-xs ${kind === "r" ? "text-down" : "text-up"}`}>
        {label}
        <span className="flex gap-0.5" aria-label={`${strength} temas`}>
          {Array.from({ length: Math.min(strength, 5) }, (_, i) => (
            <span key={i} className={`size-1 rounded-full ${kind === "r" ? "bg-down" : "bg-up"}`} />
          ))}
        </span>
      </span>
      <span className="num">
        {price(p)} <span className="text-xs text-faint">{pct(p / cur - 1, 1)}</span>
      </span>
    </div>
  );
}

function Indicators({ a }: { a: Analysis }) {
  const i = a.indicators;
  const p = a.price;
  const rel = (v: number | null): Bias => (v == null ? "neutral" : p > v ? "bull" : "bear");
  const rows: [string, string, Bias, string][] = [
    ["RSI (14)", num(i.rsi14, 1), i.rsi14 == null ? "neutral" : i.rsi14 > 70 ? "bear" : i.rsi14 < 30 ? "bull" : i.rsi14 >= 50 ? "bull" : "bear", i.rsi14 == null ? "" : i.rsi14 > 70 ? "aşırı alım" : i.rsi14 < 30 ? "aşırı satım" : i.rsi14 >= 50 ? "pozitif" : "negatif"],
    ["MACD (12,26,9)", num(i.macdHist, 3), i.macdHist == null ? "neutral" : i.macdHist > 0 ? "bull" : "bear", i.macdHist == null ? "" : i.macdHist > 0 ? "sinyal üstünde" : "sinyal altında"],
    ["Stokastik %K", num(i.stochK, 1), i.stochK == null ? "neutral" : i.stochK > 80 ? "bear" : i.stochK < 20 ? "bull" : "neutral", i.stochK == null ? "" : i.stochK > 80 ? "aşırı alım" : i.stochK < 20 ? "aşırı satım" : "nötr"],
    ["ADX (14)", num(i.adx14, 1), i.plusDI != null && i.minusDI != null ? (i.plusDI > i.minusDI ? "bull" : "bear") : "neutral", `+DI ${num(i.plusDI, 0)} / −DI ${num(i.minusDI, 0)}`],
    ["MFI (14)", num(i.mfi14, 1), i.mfi14 == null ? "neutral" : i.mfi14 > 80 ? "bear" : i.mfi14 < 20 ? "bull" : i.mfi14 >= 50 ? "bull" : "bear", "para akışı"],
    ["CCI (20)", num(i.cci20, 0), i.cci20 == null ? "neutral" : i.cci20 > 100 ? "bull" : i.cci20 < -100 ? "bear" : "neutral", ""],
    ["Williams %R", num(i.williamsR, 1), i.williamsR == null ? "neutral" : i.williamsR > -20 ? "bear" : i.williamsR < -80 ? "bull" : "neutral", ""],
    ["Bollinger %B", num(i.bbPercentB != null ? i.bbPercentB * 100 : null, 0), "neutral", `bant genişliği ${pct(i.bbWidth, 1, false)}`],
    ["SMA 20", price(i.sma20), rel(i.sma20), pct(i.sma20 ? p / i.sma20 - 1 : null, 1)],
    ["SMA 50", price(i.sma50), rel(i.sma50), pct(i.sma50 ? p / i.sma50 - 1 : null, 1)],
    ["SMA 200", price(i.sma200), rel(i.sma200), pct(i.sma200 ? p / i.sma200 - 1 : null, 1)],
    ["ATR (14)", price(i.atr14), "neutral", `${pct(i.atrPercent, 1, false)} günlük oynaklık`],
    ["Hacim / 20G ort.", i.volumeRatio != null ? `${num(i.volumeRatio, 2)}×` : "—", "neutral", "gün içinde kısmi olabilir"],
  ];
  return (
    <div>
      <PanelTitle>Göstergeler</PanelTitle>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([l, v, b, note]) => (
            <tr key={l} className="border-b border-line/50 last:border-0">
              <td className="py-1.5 pr-2 text-muted">{l}</td>
              <td className="num py-1.5 pr-2 text-right">{v}</td>
              <td className="py-1.5 text-right text-xs whitespace-nowrap">
                <span className={`inline-flex items-center gap-1.5 ${b === "bull" ? "text-up" : b === "bear" ? "text-down" : "text-faint"}`}>
                  {note}
                  <BiasDot bias={b} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Risk({ a, us, benchmark }: { a: Analysis; us?: boolean; benchmark?: string }) {
  const r = a.risk;
  const range = r.high52 - r.low52 || 1;
  const posIn = ((a.price - r.low52) / range) * 100;
  return (
    <div>
      <PanelTitle hint="Son 1 yıl, günlük getiriler">Risk profili</PanelTitle>
      <div className="mb-4">
        <div className="mb-1.5 flex justify-between text-xs text-muted">
          <span>52H dip {price(r.low52)}</span>
          <span>52H zirve {price(r.high52)}</span>
        </div>
        <div className="relative h-2 rounded-full bg-gradient-to-r from-down/40 via-panel-2 to-up/40">
          <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-saffron ring-2 ring-ink" style={{ left: `${Math.max(0, Math.min(100, posIn))}%` }} />
        </div>
        <p className="num mt-1.5 text-xs text-faint">Zirveye uzaklık {pct(r.fromHigh52, 1)}</p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
        <Stat label="Yıllık volatilite" value={pct(r.volatilityAnnual, 1, false)} sub={r.volatilityAnnual == null ? undefined : r.volatilityAnnual > 0.5 ? "çok yüksek" : r.volatilityAnnual > 0.35 ? "yüksek" : r.volatilityAnnual > 0.22 ? "orta" : "düşük"} />
        <Stat label="Maks. düşüş (1Y)" value={pct(r.maxDrawdown, 1)} valueClass="text-down" />
        <Stat label={`Beta (${benchmark ?? "BIST 100"})`} value={num(r.beta, 2)} sub={r.beta == null ? undefined : r.beta > 1.2 ? "piyasadan oynak" : r.beta < 0.8 ? "savunmacı" : "piyasaya yakın"} />
        <Stat label="Günlük VaR %95" value={pct(r.var95, 2)} sub="20 günde 1 aşılır" />
        <Stat label="Sharpe" value={num(r.sharpe, 2)} sub={us ? "USD risksiz faiz düşülmüş" : "TL risksiz faiz düşülmüş"} />
        <Stat label="Sortino" value={num(r.sortino, 2)} />
      </div>
    </div>
  );
}

function FundamentalsPanel({ f, price: p }: { f: Fundamentals; price?: number }) {
  const [more, setMore] = useState(false);
  const upside = f.targetMeanPrice && p ? f.targetMeanPrice / p - 1 : null;
  const rec: Record<string, string> = { strong_buy: "Güçlü al", buy: "Al", hold: "Tut", underperform: "Endeks altı", sell: "Sat", none: "—" };
  const items: [string, string, string?][] = [
    ["Piyasa değeri", compact(f.marketCap)],
    ["F/K", num(f.pe, 1), f.forwardPe ? `ileriye dönük ${num(f.forwardPe, 1)}` : undefined],
    ["PD/DD", num(f.pb, 2)],
    ["FD/FAVÖK", num(f.evToEbitda, 1)],
    ["Fiyat/Satış", num(f.ps, 2)],
    ["Temettü verimi", pct(f.dividendYield, 2, false)],
    ["Özkaynak kârlılığı", pct(f.roe, 1)],
    ["Net kâr marjı", pct(f.profitMargin, 1)],
    ["Faaliyet marjı", pct(f.operatingMargin, 1)],
    ["Gelir büyümesi", pct(f.revenueGrowth, 1)],
    ["Borç/Özkaynak", f.debtToEquity != null ? num(f.debtToEquity / 100, 2) : "—"],
    ["Cari oran", num(f.currentRatio, 2)],
  ];
  return (
    <div>
      <PanelTitle hint={`Yahoo Finance${f.financialCurrency && f.financialCurrency !== "TRY" ? `; şirket ${f.financialCurrency} raporluyor, fiyat oranları kurla düzeltildi` : ""}`}>Temel veriler</PanelTitle>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {items.map(([l, v, s]) => (
            <Stat key={l} label={l} value={v} sub={s} />
          ))}
        </div>
        <div className="inset p-3.5">
          <div className="text-xs text-muted">Analist konsensüsü</div>
          {f.targetMeanPrice ? (
            <>
              <div className="num mt-1 font-display text-2xl font-semibold">
                {price(f.targetMeanPrice)} <span className={`text-sm ${tone(upside)}`}>{pct(upside, 1)}</span>
              </div>
              <div className="mt-1 text-sm text-muted">
                {[f.recommendationKey && f.recommendationKey !== "none" ? rec[f.recommendationKey] ?? f.recommendationKey : null, f.analystCount ? `${f.analystCount} analist` : null].filter(Boolean).join(" · ")}
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-faint">Konsensüs hedef fiyatı yok.</p>
          )}
        </div>
      </div>
      {f.summary && (
        <div className="mt-5 max-w-[80ch] border-t border-line pt-4">
          <p className={`text-sm leading-relaxed text-muted ${more ? "" : "line-clamp-3"}`}>{f.summary}</p>
          <button onClick={() => setMore((m) => !m)} className="mt-1 text-xs text-info hover:underline">
            {more ? "Daha az" : "Şirket hakkında devamı"}
          </button>
          {f.website && (
            <a href={f.website} target="_blank" rel="noreferrer" className="ml-4 text-xs text-faint hover:text-muted">
              {f.website.replace(/^https?:\/\//, "")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function AiPanel({ code, name }: { code: string; name?: string }) {
  const chat = useChat({ symbol: code });
  const asked = chat.messages.length > 0;
  const prompts = useMemo(
    () => [
      { label: "Kapsamlı analiz", q: `${code}${name ? ` (${name})` : ""} için kapsamlı teknik ve temel analiz yap; son haberleri de kontrol et. Senaryolar ve risk yönetimiyle bitir.` },
      { label: "Haberler ne diyor?", q: `${code} ile ilgili son haberleri ve KAP açıklamalarını ara; fiyat hareketine etkisini değerlendir.` },
      { label: "Hangi strateji işe yarıyor?", q: `${code} üzerinde tüm stratejileri son 5 yıl için test et ve en iyi çalışanı risk ayarlı olarak seç.` },
      { label: "Rakipleriyle kıyasla", q: `${code} hissesini sektördeki başlıca rakipleriyle getiri, risk, korelasyon ve teknik skor açısından karşılaştır.` },
    ],
    [code, name],
  );
  return (
    <div className="panel p-4">
      <PanelTitle hint="Claude · canlı veri, strateji testleri ve web araması" aside={asked ? <button onClick={chat.reset} className="text-xs text-faint hover:text-text">Temizle</button> : undefined}>
        <span className="inline-flex items-center gap-2">
          <Sparkles className="size-4 text-saffron" /> Yapay zekâ yorumu
        </span>
      </PanelTitle>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Claude Code’da:</span>
        <CommandChip cmd={`/borsa:komite ${code}`} label="4 uzman, karar" size="sm" />
        <CommandChip cmd={`/borsa:hisse ${code}`} size="sm" />
        <CommandChip cmd={`/borsa:strateji ${code}`} size="sm" />
      </div>
      {!asked ? (
        <div className="flex flex-wrap gap-2">
          {prompts.map((p, i) => (
            <button key={p.label} onClick={() => chat.send(p.q)} className={`rounded-lg px-3 py-2 text-sm ring-1 transition-colors ${i === 0 ? "bg-saffron font-semibold text-ink ring-saffron hover:brightness-110" : "bg-panel-2 text-text ring-line hover:bg-line"}`}>
              {p.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="max-h-[720px] overflow-y-auto pr-1">
          <ChatMessages messages={chat.messages} />
        </div>
      )}
    </div>
  );
}

