"use client";
import { useState } from "react";
import { compact, pctRaw, price, tone } from "@/lib/format";
import { PanelTitle, Segmented, Skeleton, StockLink } from "@/components/ui";
import type { MarketStock } from "./types";

type Tab = "up" | "down" | "volume";
const TABS: { value: Tab; label: string }[] = [
  { value: "up", label: "Yükselenler" },
  { value: "down", label: "Düşenler" },
  { value: "volume", label: "Hacim" },
];

const tlVolume = (s: MarketStock) => s.price * s.volume;

export function Movers({ stocks }: { stocks: MarketStock[] | undefined }) {
  const [tab, setTab] = useState<Tab>("up");
  const rows = stocks
    ? [...stocks]
        .sort((a, b) => (tab === "up" ? b.changePercent - a.changePercent : tab === "down" ? a.changePercent - b.changePercent : tlVolume(b) - tlVolume(a)))
        .slice(0, 8)
    : [];

  return (
    <section className="panel p-4">
      <PanelTitle aside={<Segmented value={tab} options={TABS} onChange={setTab} />}>Günün hareketlileri</PanelTitle>
      {!stocks ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-6" />
          ))}
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-muted">
              <th className="py-1.5 text-left font-normal">Hisse</th>
              <th className="py-1.5 text-right font-normal">Fiyat</th>
              <th className="py-1.5 text-right font-normal">Değişim</th>
              <th className="py-1.5 text-right font-normal">Hacim (₺)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.code} className="border-b border-line/50 last:border-0 hover:bg-panel-2/60">
                <td className="py-1.5 pr-2">
                  <StockLink code={s.code} className="font-semibold">
                    {s.code}
                  </StockLink>
                  <span className="ml-2 hidden text-xs text-faint sm:inline">{s.shortName}</span>
                </td>
                <td className="num py-1.5 text-right">{price(s.price)}</td>
                <td className={`num py-1.5 text-right ${tone(s.changePercent)}`}>{pctRaw(s.changePercent)}</td>
                <td className={`num py-1.5 text-right ${tab === "volume" ? "text-text" : "text-muted"}`}>{compact(tlVolume(s))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
