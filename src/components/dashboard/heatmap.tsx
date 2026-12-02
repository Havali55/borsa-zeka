"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { price, pctRaw } from "@/lib/format";
import { Skeleton } from "@/components/ui";
import { squarify, type Rect } from "./squarify";
import type { MarketStock } from "./types";

const HEADER = 16; // sektör başlık şeridi
const GAP = 1;

/** Günlük % değişimi renge çevirir: 0 → nötr panel, ±%4 → doygun */
export function heatColor(cp: number) {
  const t = Math.min(1, Math.abs(cp) / 4);
  if (t < 0.02) return "var(--panel-2)";
  const mix = Math.round(18 + t * 72); // %18..%90
  return `color-mix(in oklab, var(${cp > 0 ? "--up" : "--down"}) ${mix}%, var(--panel-2))`;
}

const cap = (s: MarketStock) => (s.marketCap > 0 ? s.marketCap : 0);

interface Cell {
  stock: MarketStock;
  rect: Rect;
}
interface Group {
  sector: string;
  rect: Rect;
  showHeader: boolean;
}

function layout(stocks: MarketStock[], w: number, h: number) {
  const positive = stocks.filter((s) => cap(s) > 0);
  const minCap = positive.length ? Math.min(...positive.map(cap)) : 1;
  const val = (s: MarketStock) => cap(s) || minCap;
  const bySector = new Map<string, MarketStock[]>();
  for (const s of stocks) {
    const arr = bySector.get(s.sector) ?? [];
    arr.push(s);
    bySector.set(s.sector, arr);
  }
  const sectors = [...bySector.entries()].map(([sector, list]) => ({ sector, list, total: list.reduce((a, s) => a + val(s), 0) }));
  const groups: Group[] = [];
  const cells: Cell[] = [];
  for (const { item, rect } of squarify(sectors, (s) => s.total, { x: 0, y: 0, w, h })) {
    const showHeader = rect.w >= 64 && rect.h >= 48;
    groups.push({ sector: item.sector, rect, showHeader });
    const inner: Rect = {
      x: rect.x + GAP,
      y: rect.y + (showHeader ? HEADER : GAP),
      w: Math.max(0, rect.w - GAP * 2),
      h: Math.max(0, rect.h - (showHeader ? HEADER : GAP) - GAP),
    };
    for (const c of squarify(item.list, val, inner)) cells.push({ stock: c.item, rect: c.rect });
  }
  return { groups, cells };
}

export function Heatmap({ stocks }: { stocks: MarketStock[] | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [tip, setTip] = useState<{ stock: MarketStock; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = width === 0 ? 420 : width < 640 ? Math.round(width * 1.45) : Math.round(Math.min(580, Math.max(380, width * 0.62)));
  const { groups, cells } = useMemo(() => (stocks && width ? layout(stocks, width, height) : { groups: [], cells: [] }), [stocks, width, height]);

  const showTip = (stock: MarketStock, x: number, y: number) => setTip({ stock, x, y });

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }} onMouseLeave={() => setTip(null)}>
      {(!stocks || !width) && <Skeleton className="absolute inset-0" />}
      {groups.map((g) => (
        <div
          key={g.sector}
          className="absolute overflow-hidden rounded-[3px] bg-ink"
          style={{ left: g.rect.x, top: g.rect.y, width: g.rect.w, height: g.rect.h }}
        >
          {g.showHeader && <div className="truncate px-1.5 text-[11px] leading-4 text-muted">{g.sector}</div>}
        </div>
      ))}
      {cells.map(({ stock: s, rect: r }) => {
        const w = r.w - GAP, h = r.h - GAP;
        if (w <= 0 || h <= 0) return null;
        const full = w >= 46 && h >= 32;
        const codeOnly = !full && w >= 30 && h >= 15;
        const fs = Math.max(10, Math.min(20, Math.min(w / 4.6, h / 2.8)));
        return (
          <Link
            key={s.code}
            href={`/hisse/${s.code}`}
            aria-label={`${s.code} ${s.shortName}, ${pctRaw(s.changePercent)}`}
            className="absolute flex flex-col items-center justify-center overflow-hidden rounded-[2px] text-center leading-tight text-text hover:z-10 hover:outline hover:outline-1 hover:outline-text/70 focus-visible:z-10"
            style={{ left: r.x, top: r.y, width: w, height: h, background: heatColor(s.changePercent) }}
            onMouseMove={(e) => {
              const box = ref.current!.getBoundingClientRect();
              showTip(s, e.clientX - box.left, e.clientY - box.top);
            }}
            onFocus={() => showTip(s, r.x + w / 2, r.y + h)}
            onBlur={() => setTip(null)}
          >
            {(full || codeOnly) && (
              <span className="font-semibold" style={{ fontSize: codeOnly ? 10 : fs }}>
                {s.code}
              </span>
            )}
            {full && (
              <span className="num opacity-85" style={{ fontSize: Math.max(10, fs * 0.68) }}>
                {pctRaw(s.changePercent)}
              </span>
            )}
          </Link>
        );
      })}
      {tip && <Tooltip tip={tip} width={width} height={height} />}
    </div>
  );
}

function Tooltip({ tip, width, height }: { tip: { stock: MarketStock; x: number; y: number }; width: number; height: number }) {
  const s = tip.stock;
  const W = 200;
  const left = Math.max(4, Math.min(width - W - 4, tip.x + 14 > width - W ? tip.x - W - 14 : tip.x + 14));
  const top = Math.min(height - 96, tip.y + 14);
  return (
    <div className="pointer-events-none absolute z-20 rounded-lg bg-panel-2 px-3 py-2 text-xs shadow-lg ring-1 ring-line" style={{ left, top: Math.max(4, top), width: W }}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-text">{s.code}</span>
        <span className="truncate text-faint">{s.sector}</span>
      </div>
      <div className="truncate text-muted">{s.shortName}</div>
      <div className="mt-1 flex items-baseline justify-between">
        <span className="num text-sm text-text">{price(s.price)} ₺</span>
        <span className={`num font-medium ${s.changePercent > 0 ? "text-up" : s.changePercent < 0 ? "text-down" : "text-muted"}`}>{pctRaw(s.changePercent)}</span>
      </div>
    </div>
  );
}

export function HeatLegend() {
  const steps = [-4, -2, -1, 0, 1, 2, 4];
  return (
    <div className="hidden items-center gap-1 text-[11px] text-faint sm:flex" aria-label="Renk ölçeği: −%4 ile +%4 arası">
      {steps.map((v) => (
        <span key={v} className="num flex h-4 min-w-8 items-center justify-center rounded-[2px] px-1 text-text/80" style={{ background: heatColor(v) }}>
          {v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`}
        </span>
      ))}
    </div>
  );
}
