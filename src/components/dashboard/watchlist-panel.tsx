"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { useApi } from "@/lib/use-api";
import { useWatchlist } from "@/lib/store";
import { code, price } from "@/lib/format";
import { STOCKS } from "@/lib/universe";
import { ChangePill, ErrorNote, PanelTitle, Skeleton, StockLink } from "@/components/ui";
import type { Quote } from "@/lib/types";

export function WatchlistPanel() {
  const { list, toggle } = useWatchlist();
  const url = list.length ? `/api/quotes?symbols=${list.join(",")}` : null;
  const { data, error, loading, reload } = useApi<Quote[]>(url, { refreshMs: 60_000 });
  const bySym = new Map((data ?? []).map((q) => [code(q.symbol), q]));

  return (
    <section className="panel p-4">
      <PanelTitle aside={<span className="num text-xs text-faint">{list.length} hisse</span>}>İzleme listesi</PanelTitle>
      {list.length === 0 ? (
        <p className="text-sm text-muted">
          Listen boş. <Link href="/tarayici" className="text-saffron hover:underline">Tarayıcıda</Link> bir hissenin yıldızına dokunarak ekleyebilirsin.
        </p>
      ) : error && !data ? (
        <ErrorNote message={`Fiyatlar alınamadı: ${error}`} onRetry={reload} />
      ) : (
        <ul className="-mx-1">
          {list.map((c) => {
            const q = bySym.get(c);
            const name = STOCKS.find((s) => s.code === c)?.name ?? q?.name ?? "";
            return (
              <li key={c} className="group flex items-center gap-2 rounded-md px-1 py-1.5 hover:bg-panel-2/60">
                <div className="min-w-0 flex-1">
                  <StockLink code={c} className="text-sm font-semibold" />
                  <div className="truncate text-xs text-faint">{name}</div>
                </div>
                {q ? (
                  <>
                    <span className="num text-sm">{price(q.price)}</span>
                    <span className="w-[4.6rem] text-right">
                      <ChangePill value={q.changePercent / 100} />
                    </span>
                  </>
                ) : loading ? (
                  <Skeleton className="h-5 w-28" />
                ) : (
                  <span className="text-xs text-faint">veri yok</span>
                )}
                <button
                  onClick={() => toggle(c)}
                  aria-label={`${c} hissesini listeden çıkar`}
                  title="Listeden çıkar"
                  className="rounded p-1 text-faint opacity-60 group-hover:opacity-100 hover:bg-line hover:text-text focus-visible:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
