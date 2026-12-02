"use client";
import { Loader2 } from "lucide-react";
import { STRATEGIES, type StrategyId } from "@/lib/backtest";
import { num, pct, tone } from "@/lib/format";
import { PanelTitle } from "@/components/ui";
import { RANGES, maxDrawdownOf, ret, type BacktestResponse, type RunConfig } from "./types";

export type RowState = { status: "loading" } | { status: "done"; data: BacktestResponse; cfg: RunConfig } | { status: "error"; error: string };

export interface CompareRun {
  symbol: string;
  range: RunConfig["range"];
  rows: Partial<Record<StrategyId, RowState>>;
}

export function CompareAll({ run, selected, onSelect }: { run: CompareRun; selected: StrategyId | null; onSelect: (id: StrategyId) => void }) {
  const entries = STRATEGIES.map((s) => ({ s, row: run.rows[s.id] ?? ({ status: "loading" } as RowState) }));
  const rank = (r: RowState) => (r.status === "done" ? r.data.metrics.totalReturn : r.status === "loading" ? -1e9 : -2e9);
  entries.sort((a, b) => rank(b.row) - rank(a.row));
  const firstDone = entries.find((e) => e.row.status === "done")?.row as Extract<RowState, { status: "done" }> | undefined;
  const bh = firstDone?.data.metrics.buyHoldReturn;
  const bhDD = firstDone ? maxDrawdownOf(firstDone.data.benchmark.map((p) => p.value)) : undefined;
  const pending = entries.filter((e) => e.row.status === "loading").length;

  return (
    <section className="panel p-4 sm:p-5">
      <PanelTitle
        hint={`${run.symbol} · ${RANGES.find((r) => r.value === run.range)?.label} · varsayılan parametreler, zarar durdur / kâr al kapalı. Ayrıntı için bir satıra tıkla.`}
        aside={pending ? <span className="text-xs text-muted">{pending} strateji çalışıyor…</span> : undefined}
      >
        Tüm stratejiler
      </PanelTitle>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2 pr-3 font-medium">Strateji</th>
              <th className="py-2 pr-3 text-right font-medium">Toplam getiri</th>
              <th className="py-2 pr-3 text-right font-medium">CAGR</th>
              <th className="py-2 pr-3 text-right font-medium">Maks. düşüş</th>
              <th className="py-2 pr-3 text-right font-medium">Sharpe</th>
              <th className="py-2 pr-3 text-right font-medium">İşlem</th>
              <th className="py-2 text-right font-medium">Kazanma</th>
            </tr>
          </thead>
          <tbody>
            {bh != null && (
              <tr className="border-b border-line/50 text-muted">
                <td className="py-2 pr-3">Al-tut (kıyas)</td>
                <td className={`num py-2 pr-3 text-right ${tone(bh)}`}>{ret(bh)}</td>
                <td className="py-2 pr-3 text-right">—</td>
                <td className="num py-2 pr-3 text-right">{pct(bhDD, 1)}</td>
                <td className="py-2 pr-3 text-right">—</td>
                <td className="num py-2 pr-3 text-right">1</td>
                <td className="py-2 text-right">—</td>
              </tr>
            )}
            {entries.map(({ s, row }) => {
              const active = selected === s.id;
              const clickable = row.status === "done";
              return (
                <tr
                  key={s.id}
                  onClick={clickable ? () => onSelect(s.id) : undefined}
                  onKeyDown={clickable ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(s.id)) : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  aria-selected={active}
                  className={`border-b border-line/50 last:border-0 ${clickable ? "cursor-pointer hover:bg-panel-2/60" : ""} ${active ? "bg-panel-2" : ""}`}
                >
                  <td className={`py-2 pr-3 ${active ? "text-saffron" : "text-text"}`}>{s.name}</td>
                  {row.status === "done" ? (
                    <>
                      <td className={`num py-2 pr-3 text-right font-medium ${tone(row.data.metrics.totalReturn)}`}>
                        {ret(row.data.metrics.totalReturn)}
                        {bh != null && row.data.metrics.totalReturn > bh && <span className="ml-1.5 text-[11px] font-normal text-up">al-tut üstü</span>}
                      </td>
                      <td className={`num py-2 pr-3 text-right ${tone(row.data.metrics.cagr)}`}>{pct(row.data.metrics.cagr, 1)}</td>
                      <td className="num py-2 pr-3 text-right text-down">{pct(row.data.metrics.maxDrawdown, 1)}</td>
                      <td className="num py-2 pr-3 text-right">{num(row.data.metrics.sharpe, 2)}</td>
                      <td className="num py-2 pr-3 text-right">{num(row.data.metrics.trades, 0)}</td>
                      <td className="num py-2 text-right">{row.data.metrics.trades ? pct(row.data.metrics.winRate, 0, false) : "—"}</td>
                    </>
                  ) : row.status === "loading" ? (
                    <td colSpan={6} className="py-2 text-right text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" aria-hidden />
                        {s.id === "composite" ? "Hesaplanıyor (birkaç saniye sürebilir)…" : "Hesaplanıyor…"}
                      </span>
                    </td>
                  ) : (
                    <td colSpan={6} className="py-2 text-right text-xs text-down">
                      {row.error}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
