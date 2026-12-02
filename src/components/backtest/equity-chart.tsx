"use client";
import { useEffect, useRef } from "react";
import { AreaSeries, LineSeries, LineStyle, createChart } from "lightweight-charts";
import { chartBase, pctFormat, toLine } from "./chart-kit";
import type { BacktestResponse } from "./types";

const STRAT = "#f2b33d";
const BENCH = "#6ea8fe";
const CORAL = "#f25f5c";

function drawdown(points: { time: number; value: number }[]) {
  let peak = -Infinity;
  return points.map((p) => {
    peak = Math.max(peak, p.value);
    return { time: p.time, value: peak > 0 ? (p.value / peak - 1) * 100 : 0 };
  });
}

/** Özsermaye eğrisi (strateji vs al-tut, % getiri) + alt bölmede düşüş grafiği */
export function EquityChart({ data }: { data: BacktestResponse }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = createChart(el, {
      ...chartBase,
      rightPriceScale: { borderColor: "#253555", scaleMargins: { top: 0.08, bottom: 0.05 } },
    });

    const bench = chart.addSeries(LineSeries, { color: BENCH, lineWidth: 2, priceFormat: pctFormat, title: "Al-tut", lastValueVisible: true, priceLineVisible: false });
    bench.setData(toLine(data.benchmark, (v) => (v - 1) * 100));

    const strat = chart.addSeries(LineSeries, { color: STRAT, lineWidth: 2, priceFormat: pctFormat, title: "Strateji", lastValueVisible: true, priceLineVisible: false });
    strat.setData(toLine(data.equity, (v) => (v - 1) * 100));
    strat.createPriceLine({ price: 0, color: "#5d6d8a", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });

    // Düşüş bölmesi
    const ddBench = chart.addSeries(LineSeries, { color: `${BENCH}99`, lineWidth: 1, priceFormat: pctFormat, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, 1);
    ddBench.setData(toLine(drawdown(data.benchmark)));
    const dd = chart.addSeries(
      AreaSeries,
      { lineColor: CORAL, topColor: `${CORAL}10`, bottomColor: `${CORAL}66`, lineWidth: 1, priceFormat: pctFormat, lastValueVisible: false, priceLineVisible: false, invertFilledArea: true },
      1,
    );
    dd.setData(toLine(drawdown(data.equity)));

    const panes = chart.panes();
    panes[0]?.setStretchFactor(3);
    panes[1]?.setStretchFactor(1);
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [data]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <LegendItem color={STRAT} label="Strateji" />
        <LegendItem color={BENCH} label="Al-tut" />
        <LegendItem color={CORAL} label="Stratejinin düşüşü (alt bölme)" />
      </div>
      <div ref={ref} className="h-[340px] w-full sm:h-[400px]" role="img" aria-label="Strateji ve al-tut özsermaye eğrisi ile düşüş grafiği" />
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-0.5 w-4 rounded" style={{ background: color }} aria-hidden />
      {label}
    </span>
  );
}
