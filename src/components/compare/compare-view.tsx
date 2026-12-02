"use client";
import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { useApi } from "@/lib/use-api";
import { code } from "@/lib/format";
import { findStock, MACRO, yahoo } from "@/lib/universe";
import { ErrorNote, PanelTitle, Segmented, Skeleton } from "@/components/ui";
import { SERIES_COLORS } from "@/components/backtest/chart-kit";
import { SymbolCombo } from "@/components/backtest/symbol-combo";
import { CompareChart, type ChartSeries } from "./compare-chart";
import { CorrelationMatrix } from "./correlation-matrix";
import { StatsTable, type StatRow } from "./stats-table";

type Range = "1mo" | "3mo" | "6mo" | "1y" | "2y" | "5y";
const RANGES: { value: Range; label: string }[] = [
  { value: "1mo", label: "1A" },
  { value: "3mo", label: "3A" },
  { value: "6mo", label: "6A" },
  { value: "1y", label: "1Y" },
  { value: "2y", label: "2Y" },
  { value: "5y", label: "5Y" },
];

const MAX = 8;
const DEFAULT = ["THYAO", "PGSUS", "TAVHL", "XU100.IS"];
const PRESETS: { label: string; symbols: string[] }[] = [
  { label: "Bankalar", symbols: ["AKBNK", "GARAN", "ISCTR", "YKBNK", "XBANK.IS"] },
  { label: "Havacılık", symbols: ["THYAO", "PGSUS", "TAVHL", "CLEBI"] },
  { label: "Holdingler", symbols: ["KCHOL", "SAHOL", "DOHOL", "AGHOL"] },
  { label: "TL vs varlıklar", symbols: ["XU100.IS", "USDTRY=X", "EURTRY=X", "GC=F"] },
];

interface CompareResponse {
  symbols: string[];
  /** kullanıcının yazdığı kod → API'nin çözdüğü Yahoo sembolü */
  resolved?: Record<string, string>;
  series: { symbol: string; points: { time: number; value: number }[] }[];
  correlation: number[][];
  stats: { symbol: string; totalReturn: number; volatility: number; maxDrawdown: number; returnPerRisk: number }[];
}

const norm = (s: string) => s.trim().toUpperCase();
const nameOf = (sym: string) => findStock(sym)?.name ?? MACRO.find((m) => m.symbol === sym)?.name;
const labelOf = (sym: string) => MACRO.find((m) => m.symbol === sym)?.short ?? code(sym);

export function CompareView() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [symbols, setSymbols] = useState<string[]>(() => {
    const fromUrl = (sp.get("symbols") ?? "").split(",").map(norm).filter(Boolean);
    return fromUrl.length ? [...new Set(fromUrl)].slice(0, MAX) : DEFAULT;
  });
  const [range, setRange] = useState<Range>(() => {
    const r = sp.get("range") as Range | null;
    return r && RANGES.some((x) => x.value === r) ? r : "1y";
  });
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const update = (next: string[], nextRange = range) => {
    setSymbols(next);
    router.replace(`${pathname}?symbols=${next.map(encodeURIComponent).join(",")}&range=${nextRange}`, { scroll: false });
  };

  const add = (raw: string) => {
    const s = norm(raw);
    setDraft("");
    if (!s) return;
    if (symbols.some((x) => yahoo(x) === yahoo(s))) return setNote(`${s} zaten listede.`);
    if (symbols.length >= MAX) return setNote(`En fazla ${MAX} sembol karşılaştırabilirsin; önce birini çıkar.`);
    setNote(null);
    update([...symbols, s]);
  };
  const remove = (s: string) => {
    setNote(null);
    update(symbols.filter((x) => x !== s));
  };

  const url = symbols.length ? `/api/compare?symbols=${symbols.map(encodeURIComponent).join(",")}&range=${range}` : null;
  const { data, error, loading, reload } = useApi<CompareResponse>(url, { staleMs: 120_000 });
  // Sunucu evren dışı kodları ağdan çözer (ör. SOFI → ABD); istemci tarafı yahoo() yalnızca yedek
  const resolve = useCallback((s: string) => data?.resolved?.[s] ?? yahoo(s), [data]);

  // Rengi kullanıcının sırasına göre sabitle (bir sembol veri vermese de renkler kaymasın)
  const colorOf = useMemo(() => {
    const m = new Map<string, string>();
    symbols.forEach((s, i) => m.set(resolve(s), SERIES_COLORS[i % SERIES_COLORS.length]));
    return (sym: string) => m.get(sym) ?? SERIES_COLORS[7];
  }, [symbols, resolve]);

  const series = useMemo<ChartSeries[]>(
    () => (data?.series ?? []).map((s) => ({ symbol: s.symbol, label: labelOf(s.symbol), name: nameOf(s.symbol), color: colorOf(s.symbol), points: s.points })),
    [data, colorOf],
  );
  const statRows = useMemo<StatRow[]>(
    () => (data?.stats ?? []).map((s) => ({ ...s, label: labelOf(s.symbol), name: nameOf(s.symbol), color: colorOf(s.symbol) })),
    [data, colorOf],
  );
  const missing = data ? symbols.filter((s) => !data.symbols.includes(resolve(s))) : [];
  const stale = data && url && loading;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Karşılaştır</h1>
        <p className="text-sm text-muted">Hisseleri, endeksleri ve döviz/altını aynı başlangıç noktasından kıyasla.</p>
      </div>

      <section className="panel space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {symbols.map((s) => (
            <span key={s} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-panel-2 pr-1 pl-3 text-sm ring-1 ring-line">
              <span className="size-2 rounded-full" style={{ background: colorOf(resolve(s)) }} aria-hidden />
              <span className="font-medium">{labelOf(resolve(s))}</span>
              <button
                onClick={() => remove(s)}
                className="grid size-6 place-items-center rounded-full text-muted hover:bg-line hover:text-text"
                aria-label={`${labelOf(resolve(s))} sembolünü çıkar`}
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {symbols.length < MAX && (
            <SymbolCombo label="Sembol ekle" value={draft} onChange={setDraft} onPick={add} placeholder="Kod yaz, Enter" className="w-44" />
          )}
          <span className="num text-xs text-faint">
            {symbols.length}/{MAX}
          </span>
        </div>
        {note && <p className="text-xs text-down">{note}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-muted">Hazır setler:</span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => {
                  setNote(null);
                  update(p.symbols);
                }}
                className="rounded-md bg-ink px-2.5 py-1 text-xs text-muted ring-1 ring-line hover:text-text"
              >
                {p.label}
              </button>
            ))}
          </div>
          <Segmented
            value={range}
            options={RANGES}
            onChange={(r) => {
              setRange(r);
              update(symbols, r);
            }}
          />
        </div>
      </section>

      {!symbols.length ? (
        <div className="panel p-6 text-sm text-muted">Karşılaştırmak için yukarıdan bir sembol ekle ya da hazır setlerden birini seç.</div>
      ) : error && !data ? (
        <ErrorNote message={error} onRetry={reload} />
      ) : !data ? (
        <div className="space-y-5">
          <div className="panel p-5">
            <Skeleton className="h-[360px]" />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        </div>
      ) : !data.series.length ? (
        <div className="panel p-6 text-sm text-muted">Bu semboller için veri bulunamadı. Kodları kontrol et (BIST hisseleri için ör. THYAO, endeksler için XU100.IS).</div>
      ) : (
        <div className={`space-y-5 transition-opacity ${stale ? "opacity-60" : ""}`} aria-busy={!!stale}>
          {missing.length > 0 && <p className="text-xs text-down">Veri alınamadı: {missing.join(", ")}. Kodu kontrol et.</p>}
          <section className="panel p-4 sm:p-5">
            <PanelTitle hint="Her seri dönem başında %0'dan başlar; ortak işlem günleri kullanılır.">Normalize getiri</PanelTitle>
            <CompareChart series={series} />
          </section>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <section className="panel p-4 sm:p-5">
              <PanelTitle hint="Volatilite: günlük getirilerin yıllıklaştırılmış standart sapması.">İstatistikler</PanelTitle>
              <StatsTable rows={statRows} />
            </section>
            <section className="panel p-4 sm:p-5">
              <PanelTitle hint="Günlük getirilerin korelasyonu: +1 birlikte, −1 ters yönde hareket.">Korelasyon</PanelTitle>
              <CorrelationMatrix labels={data.symbols.map(labelOf)} matrix={data.correlation} />
            </section>
          </div>
          <p className="text-xs leading-relaxed text-faint">Getiriler kendi para birimindedir (BIST TL, ons altın USD). Geçmiş performans geleceğin göstergesi değildir; yatırım tavsiyesi değildir.</p>
        </div>
      )}
    </div>
  );
}
