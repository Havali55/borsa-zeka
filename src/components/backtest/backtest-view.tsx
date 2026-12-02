"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { STRATEGIES, type StrategyId } from "@/lib/backtest";
import { ErrorNote, PanelTitle, Skeleton } from "@/components/ui";
import { BacktestForm, defaultParams, toConfig, type FormState } from "./backtest-form";
import { CompareAll, type CompareRun } from "./compare-all";
import { EquityChart } from "./equity-chart";
import { ResultSummary } from "./result-summary";
import { TradesTable } from "./trades-table";
import { RANGES, postBacktest, type BacktestResponse, type RangeId, type RunConfig } from "./types";

function initialForm(sp: URLSearchParams | null): FormState {
  const sym = (sp?.get("symbol") ?? "THYAO").trim().toUpperCase().replace(/\.IS$/, "") || "THYAO";
  const st = sp?.get("strategy") as StrategyId | null;
  const strategy = st && STRATEGIES.some((s) => s.id === st) ? st : "sma_cross";
  const r = sp?.get("range") as RangeId | null;
  const range = r && RANGES.some((x) => x.value === r) ? r : "5y";
  return { symbol: sym, range, strategy, params: defaultParams(strategy), commission: "0,2", stopLoss: "0", takeProfit: "0" };
}

export function BacktestView() {
  const sp = useSearchParams();
  const [form, setForm] = useState<FormState>(() => initialForm(sp));
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<{ cfg: RunConfig; data: BacktestResponse } | null>(null);
  const [running, setRunning] = useState(true); // ilk açılışta otomatik çalışır
  const [error, setError] = useState<string | null>(null);
  const [lastCfg, setLastCfg] = useState<RunConfig | null>(null);
  const [compare, setCompare] = useState<CompareRun | null>(null);
  const ctrlRef = useRef<AbortController | null>(null);
  const compareId = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  /** Ağ isteği; durum güncellemeleri yalnızca yanıt geldiğinde */
  const execute = (cfg: RunConfig) => {
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    postBacktest(cfg, ctrl.signal)
      .then((data) => {
        setResult({ cfg, data });
        setError(null);
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (ctrlRef.current === ctrl) setRunning(false);
      });
  };

  const run = (cfg: RunConfig) => {
    setRunning(true);
    setError(null);
    setLastCfg(cfg);
    execute(cfg);
  };

  // İlk açılışta (URL parametreleriyle ya da varsayılanlarla) testi bir kez çalıştır
  useEffect(() => {
    const { cfg } = toConfig(initialForm(new URLSearchParams(window.location.search)));
    if (cfg) execute(cfg);
    return () => ctrlRef.current?.abort();
  }, []);

  const submit = () => {
    const { cfg, error: err } = toConfig(form);
    setFormError(err ?? null);
    if (cfg) run(cfg);
  };

  const compareAll = () => {
    const { cfg, error: err } = toConfig(form);
    setFormError(err ?? null);
    if (!cfg) return;
    const id = ++compareId.current;
    setCompare({ symbol: cfg.symbol, range: cfg.range, rows: Object.fromEntries(STRATEGIES.map((s) => [s.id, { status: "loading" }])) });
    for (const s of STRATEGIES) {
      const c: RunConfig = { ...cfg, strategy: s.id, params: Object.fromEntries(s.params.map((p) => [p.key, p.default])), stopLoss: 0, takeProfit: 0 };
      postBacktest(c)
        .then((data) => id === compareId.current && setCompare((prev) => prev && { ...prev, rows: { ...prev.rows, [s.id]: { status: "done", data, cfg: c } } }))
        .catch((e: Error) => id === compareId.current && setCompare((prev) => prev && { ...prev, rows: { ...prev.rows, [s.id]: { status: "error", error: e.message } } }));
    }
  };

  const comparing = !!compare && Object.values(compare.rows).some((r) => r?.status === "loading");

  const selectFromCompare = (id: StrategyId) => {
    const row = compare?.rows[id];
    if (row?.status !== "done") return;
    ctrlRef.current?.abort();
    setRunning(false);
    setError(null);
    setForm((f) => ({
      ...f,
      symbol: row.cfg.symbol,
      range: row.cfg.range,
      strategy: id,
      params: Object.fromEntries(Object.entries(row.cfg.params).map(([k, v]) => [k, String(v)])),
      stopLoss: "0",
      takeProfit: "0",
    }));
    setResult({ cfg: row.cfg, data: row.data });
    setLastCfg(row.cfg);
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Strateji testi</h1>
        <p className="text-sm text-muted">Bir stratejiyi geçmiş fiyatlarda çalıştır, al-tut ile dürüstçe kıyasla.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <BacktestForm form={form} setForm={setForm} onSubmit={submit} onCompareAll={compareAll} running={running} comparing={comparing} formError={formError} />
        </div>

        <div ref={resultRef} className="min-w-0 scroll-mt-28 space-y-5">
          {error && <ErrorNote message={error} onRetry={lastCfg ? () => run(lastCfg) : undefined} />}

          {running && !result ? (
            <ResultSkeleton />
          ) : result ? (
            <div className={`space-y-5 transition-opacity ${running ? "opacity-50" : ""}`} aria-busy={running}>
              <ResultSummary data={result.data} cfg={result.cfg} />
              <section className="panel p-4 sm:p-5">
                <PanelTitle hint="Başlangıç = %0. Alt bölme: zirveden ne kadar geri çekildiği.">Özsermaye eğrisi</PanelTitle>
                <EquityChart data={result.data} />
              </section>
              <section className="panel p-4 sm:p-5">
                <PanelTitle hint="En yeni işlem en üstte. Sinyal kapanışta oluşur, işlem ertesi günün açılışında yapılır.">İşlemler</PanelTitle>
                <TradesTable key={`${result.cfg.symbol}-${result.cfg.strategy}-${result.data.trades.length}`} trades={result.data.trades} />
              </section>
            </div>
          ) : (
            !error && (
              <div className="panel p-6 text-sm text-muted">Soldan bir hisse ve strateji seç, ardından “Testi çalıştır”a bas.</div>
            )
          )}

          {compare && <CompareAll run={compare} selected={result?.cfg.symbol === compare.symbol && result.cfg.range === compare.range ? result.cfg.strategy : null} onSelect={selectFromCompare} />}

          <p className="text-xs leading-relaxed text-faint">
            Geçmiş performans gelecekteki sonuçların göstergesi değildir. Getiriler nominal TL&apos;dir; yüksek enflasyon döneminde TL bazlı kazançların bir kısmı yalnızca paranın değer kaybını yansıtır, bu yüzden stratejiyi her zaman al-tut ile birlikte değerlendir. Parametreleri tek bir hissenin geçmişine göre ayarlamak (aşırı optimizasyon) geçmişte parlak, gelecekte zayıf sonuçlar üretir; az işlemli sonuçlar şansa açıktır. Test, kayma ve vergiyi hesaba katmaz. Yatırım tavsiyesi değildir.
          </p>
        </div>
      </div>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="panel space-y-4 p-5">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-7 w-5/6" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      </div>
      <div className="panel p-5">
        <Skeleton className="h-[340px]" />
      </div>
    </div>
  );
}
