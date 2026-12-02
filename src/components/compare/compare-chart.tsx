"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { LineSeries, LineStyle, createChart } from "lightweight-charts";
import { dateTR, pctRaw, tone } from "@/lib/format";
import { chartBase, pctFormat, toLine } from "@/components/backtest/chart-kit";

export interface ChartSeries {
  symbol: string;
  label: string;
  name?: string;
  color: string;
  points: { time: number; value: number }[]; // % getiri
}

/** Normalize getiri grafiği: her sembol başlangıçta %0 */
export function CompareChart({ series }: { series: ChartSeries[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !series.length) return;
    const chart = createChart(el, chartBase);
    series.forEach((s, i) => {
      const line = chart.addSeries(LineSeries, { color: s.color, lineWidth: 2, priceFormat: pctFormat, priceLineVisible: false, lastValueVisible: true });
      line.setData(toLine(s.points));
      if (i === 0) line.createPriceLine({ price: 0, color: "#5d6d8a", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
    });
    chart.timeScale().fitContent();
    chart.subscribeCrosshairMove((p) => setHover(typeof p.time === "number" ? p.time : null));
    return () => chart.remove();
  }, [series]);

  const maps = useMemo(() => series.map((s) => new Map(s.points.map((p) => [p.time, p.value]))), [series]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm" aria-live="off">
        {series.map((s, i) => {
          const v = hover != null ? maps[i].get(hover) : s.points.at(-1)?.value;
          return (
            <span key={s.symbol} className="inline-flex items-center gap-1.5" title={s.name}>
              <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />
              <span className="font-medium text-text">{s.label}</span>
              <span className={`num ${tone(v)}`}>{pctRaw(v, 1)}</span>
            </span>
          );
        })}
        <span className="ml-auto text-xs text-faint">{hover != null ? dateTR(hover) : "Son değerler"}</span>
      </div>
      <div ref={ref} className="h-[320px] w-full sm:h-[400px]" role="img" aria-label="Sembollerin normalize getiri grafiği" />
    </div>
  );
}
