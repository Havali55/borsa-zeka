"use client";
import { useApi } from "@/lib/use-api";
import { Disclaimer, ErrorNote, PanelTitle } from "@/components/ui";
import { Heatmap, HeatLegend } from "./heatmap";
import { Highlights } from "./highlights";
import { MarketHeader } from "./market-header";
import { Movers } from "./movers";
import { SectorPanel } from "./sectors";
import { WatchlistPanel } from "./watchlist-panel";
import type { MarketData } from "./types";

export function Dashboard() {
  const { data, error, reload } = useApi<MarketData>("/api/market", { refreshMs: 60_000 });

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <MarketHeader data={data} />
      {error && <ErrorNote message={data ? `Yenileme başarısız: ${error}` : `Piyasa verisi alınamadı: ${error}`} onRetry={reload} />}

      {/* İki sütun: solda harita + teknik öne çıkanlar, sağda sektör / izleme / hareketliler — boşluk kalmadan akar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-8">
          <section className="panel p-3 sm:p-4">
            <PanelTitle hint="Alan piyasa değerini, renk günlük değişimi gösterir" aside={<HeatLegend />}>
              Isı haritası
            </PanelTitle>
            <Heatmap stocks={data?.stocks} />
          </section>
          <Highlights />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <SectorPanel sectors={data?.sectors} />
          <WatchlistPanel />
          <Movers stocks={data?.stocks} />
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
