"use client";
import { compact, pctRaw, tone } from "@/lib/format";
import { PanelTitle, Skeleton } from "@/components/ui";
import type { MarketData } from "./types";

export function SectorPanel({ sectors }: { sectors: MarketData["sectors"] | undefined }) {
  const list = sectors ? [...sectors].sort((a, b) => b.changePercent - a.changePercent) : [];
  const max = Math.max(1, ...list.map((s) => Math.abs(s.changePercent)));
  return (
    <section className="panel p-4">
      <PanelTitle hint="Piyasa değeri ağırlıklı günlük değişim">Sektörler</PanelTitle>
      {!sectors ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-4" />
          ))}
        </div>
      ) : (
        <ul className="space-y-1">
          {list.map((s) => {
            const w = (Math.abs(s.changePercent) / max) * 50;
            const pos = s.changePercent >= 0;
            return (
              <li
                key={s.sector}
                className="grid grid-cols-[minmax(0,8.5rem)_1fr_4.2rem] items-center gap-2 text-xs"
                title={`${s.count} hisse · piyasa değeri ${compact(s.marketCap)} ₺`}
              >
                <span className="truncate text-muted">{s.sector}</span>
                <span className="relative h-3">
                  <span className="absolute top-0 bottom-0 left-1/2 w-px bg-line" />
                  <span
                    className={`absolute top-0.5 bottom-0.5 ${pos ? "rounded-r-sm bg-up/80" : "rounded-l-sm bg-down/80"}`}
                    style={pos ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                  />
                </span>
                <span className={`num text-right ${tone(s.changePercent)}`}>{pctRaw(s.changePercent)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
