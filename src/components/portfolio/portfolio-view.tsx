"use client";
import { Sparkles } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ErrorNote, PanelTitle, Skeleton, Stat } from "@/components/ui";
import { pct, price, tone } from "@/lib/format";
import { usePortfolio } from "@/lib/store";
import type { Quote, ScanRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { AddForm } from "./add-form";
import { Allocation } from "./allocation";
import { PortfolioChat } from "./portfolio-chat";
import { PositionsTable } from "./positions-table";
import { buildRows } from "./rows";

const SAMPLE = [
  { symbol: "THYAO", quantity: 100, cost: 290 },
  { symbol: "ASELS", quantity: 200, cost: 140 },
  { symbol: "BIMAS", quantity: 50, cost: 480 },
  { symbol: "TUPRS", quantity: 150, cost: 160 },
  { symbol: "KCHOL", quantity: 120, cost: 170 },
];

const noop = () => () => {};
const signed = (v: number | null) => (v == null ? "—" : `${v > 0 ? "+" : ""}${price(v)} TL`);

export function PortfolioView() {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const { positions, add } = usePortfolio();
  const [aiOpen, setAiOpen] = useState(false);

  // USDTRY=X: ABD hisselerinin TL'ye çevrilmesi için (bkz. buildRows)
  const symbols = useMemo(() => (positions.length ? [...positions.map((p) => p.symbol), "USDTRY=X"].sort().join(",") : ""), [positions]);
  const quotes = useApi<Quote[]>(symbols ? `/api/quotes?symbols=${symbols}` : null, { refreshMs: 60_000 });
  const scan = useApi<{ rows: ScanRow[] }>(symbols ? "/api/scan?universe=all" : null, { refreshMs: 60_000 });
  const scanMap = useMemo(() => new Map((scan.data?.rows ?? []).map((r) => [r.symbol, r])), [scan.data]);
  const { rows, totals } = useMemo(() => buildRows(positions, quotes.data), [positions, quotes.data]);

  const empty = hydrated && positions.length === 0;

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Portföy</h1>
          <p className="mt-1 text-sm text-muted">Pozisyonlarının güncel değeri, kâr/zararı, dağılımı ve teknik görünümü.</p>
        </div>
        {hydrated && positions.length > 0 && !aiOpen && (
          <button
            onClick={() => setAiOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-saffron px-3.5 text-sm font-semibold text-ink hover:brightness-110"
          >
            <Sparkles className="size-4" aria-hidden /> Yapay zekâ ile portföyümü değerlendir
          </button>
        )}
      </header>

      {!hydrated ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-20 w-full rounded-[14px]" />
          <Skeleton className="h-64 w-full rounded-[14px]" />
        </div>
      ) : empty ? (
        <section className="panel p-5">
          <h2 className="font-display text-lg font-semibold">Portföyün boş</h2>
          <p className="mt-1 mb-5 text-sm text-muted">Sahip olduğun hisseleri ekle; değerini, kâr/zararını ve riskini burada canlı takip et.</p>
          <AddForm />
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <button onClick={() => SAMPLE.forEach((p) => add(p))} className="rounded-lg bg-panel-2 px-3.5 py-2 text-sm text-text ring-1 ring-line hover:bg-line">
              Örnek portföy yükle
            </button>
            <span className="text-xs text-faint">THYAO, ASELS, BIMAS, TUPRS ve KCHOL&apos;den oluşan beş pozisyonla dene.</span>
          </div>
        </section>
      ) : (
        <>
          <section className="panel grid grid-cols-2 gap-x-6 gap-y-4 p-4 sm:p-5 md:grid-cols-3 xl:grid-cols-5" aria-label="Portföy özeti">
            <Stat label="Toplam değer" value={quotes.data || !quotes.loading ? `${price(totals.value)} TL` : <Skeleton className="h-5 w-28" />} sub={totals.priced ? undefined : "Bazı fiyatlar alınamadı"} />
            <Stat label="Toplam maliyet" value={`${price(totals.cost)} TL`} />
            <Stat label="Toplam K/Z" value={signed(totals.pnl)} valueClass={tone(totals.pnl)} sub={<span className={tone(totals.pnlPct)}>{pct(totals.pnlPct)}</span>} />
            <Stat label="Günlük değişim" value={signed(totals.day)} valueClass={tone(totals.day)} sub={<span className={tone(totals.dayPct)}>{pct(totals.dayPct)}</span>} />
            <Stat label="Pozisyon" value={totals.count} sub={`${new Set(rows.map((r) => r.sector)).size} sektör`} />
          </section>

          {aiOpen && <PortfolioChat onClose={() => setAiOpen(false)} />}

          <section className="panel p-4 sm:p-5">
            <PanelTitle hint="Fiyatlar 60 saniyede bir yenilenir. Satırı düzenlemek için kalem simgesine bas.">Pozisyonlar</PanelTitle>
            {quotes.error && (
              <div className="mb-3">
                <ErrorNote message={`Fiyatlar alınamadı: ${quotes.error}`} onRetry={quotes.reload} />
              </div>
            )}
            <PositionsTable rows={rows} scan={scanMap} scanLoading={scan.loading && !scan.data} />
            <div className="mt-5 border-t border-line pt-4">
              <h3 className="mb-2 text-sm font-medium text-muted">Pozisyon ekle</h3>
              <AddForm />
            </div>
          </section>

          <section className="panel p-4 sm:p-5">
            <PanelTitle hint="Piyasa değerine göre ağırlıklar">Sektör dağılımı</PanelTitle>
            <Allocation rows={rows} />
          </section>
        </>
      )}

      <p className="text-xs text-faint">Portföy verilerin yalnızca bu tarayıcıda saklanır; hiçbir sunucuya kaydedilmez. Yapay zekâ değerlendirmesi için analiste gönderilir.</p>
    </div>
  );
}
