"use client";
import Link from "next/link";
import { useApi } from "@/lib/use-api";
import { pct, price } from "@/lib/format";
import { BiasDot, ErrorNote, PanelTitle, ScoreBadge, ScoreBalance, Skeleton } from "@/components/ui";
import type { ScanRow } from "@/lib/types";
import type { ScanData } from "./types";

function Row({ r }: { r: ScanRow }) {
  return (
    <li>
      <Link href={`/hisse/${r.symbol}`} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 hover:bg-panel-2/60 sm:grid-cols-[4.5rem_6.5rem_1fr]">
        <div className="min-w-0">
          <div className="font-semibold">{r.symbol}</div>
          <div className="num text-xs text-muted">
            <span className="whitespace-nowrap">{price(r.price)}</span> <span className={`whitespace-nowrap ${r.changePercent > 0 ? "text-up" : r.changePercent < 0 ? "text-down" : ""}`}>{pct(r.changePercent)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:flex-col sm:items-stretch">
          <ScoreBadge score={r.score} rating={r.rating} />
          <div className="w-24 sm:w-full">
            <ScoreBalance score={r.score} size="sm" />
          </div>
        </div>
        <ul className="col-span-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted sm:col-span-1">
          {r.topSignals.slice(0, 3).map((s) => (
            <li key={s.label} className="flex items-center gap-1.5">
              <BiasDot bias={s.bias} />
              {s.label}
            </li>
          ))}
        </ul>
      </Link>
    </li>
  );
}

export function Highlights() {
  const { data, error, loading, reload } = useApi<ScanData>("/api/scan?universe=all", { refreshMs: 300_000 });
  const rows = data ? [...data.rows].sort((a, b) => b.score - a.score) : [];
  const top = rows.slice(0, 6);
  const bottom = rows.slice(-4).reverse();

  return (
    <section className="panel p-4">
      <PanelTitle
        hint="Bileşik teknik skora göre en güçlü ve en zayıf görünüm"
        aside={
          <Link href="/tarayici" className="text-xs text-muted hover:text-saffron">
            Tüm tarama
          </Link>
        }
      >
        Teknik olarak öne çıkanlar
      </PanelTitle>
      {error && !data ? (
        <ErrorNote message={`Tarama yüklenemedi: ${error}`} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-2">
          <p className="text-xs text-faint">120+ hisse taranıyor, birkaç saniye sürebilir…</p>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <h3 className="mb-1 px-2 text-xs text-up">En güçlü görünüm</h3>
            <ul className="divide-y divide-line/50">
              {top.map((r) => (
                <Row key={r.symbol} r={r} />
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 px-2 text-xs text-down">En zayıf görünüm</h3>
            <ul className="divide-y divide-line/50">
              {bottom.map((r) => (
                <Row key={r.symbol} r={r} />
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
