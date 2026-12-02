"use client";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { dateTR, price as fmtPrice } from "@/lib/format";
import type { Candle, Level } from "@/lib/types";

type Pt = { time: number; value: number };
export interface ChartSeries {
  sma20: Pt[];
  sma50: Pt[];
  sma200: Pt[];
  ema21: Pt[];
  bbUpper: Pt[];
  bbLower: Pt[];
  bbMiddle: Pt[];
  supertrend: (Pt & { dir: 1 | -1 })[];
  rsi: Pt[];
  macd: Pt[];
  macdSignal: Pt[];
  macdHist: Pt[];
  stochK: Pt[];
  stochD: Pt[];
}

export type Overlay = "sma20" | "sma50" | "sma200" | "bb" | "st" | "levels";
export type Lower = "rsi" | "macd" | "stoch" | "none";

const C = {
  up: "#22c3a0",
  down: "#f25f5c",
  grid: "#18264099",
  text: "#8a99b4",
  line: "#253555",
  saffron: "#f2b33d",
  blue: "#6ea8fe",
  violet: "#c792ea",
  faint: "#5d6d8a",
};

const t = (x: number) => x as UTCTimestamp;

export function StockChart({
  candles,
  series,
  levels,
  overlays,
  lower,
  intraday,
  markers,
}: {
  candles: Candle[];
  series: ChartSeries;
  levels: Level[];
  overlays: Set<Overlay>;
  lower: Lower;
  intraday: boolean;
  markers?: { time: number; kind: "buy" | "sell"; text: string }[];
}) {
  const el = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [hover, setHover] = useState<Candle | null>(null);

  useEffect(() => {
    if (!el.current || !candles.length) return;
    const chart = createChart(el.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: C.text,
        fontFamily: "var(--font-plex), sans-serif",
        fontSize: 11,
        panes: { separatorColor: C.line, separatorHoverColor: "#2f4270" },
        attributionLogo: false,
      },
      grid: { vertLines: { color: C.grid }, horzLines: { color: C.grid } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: C.faint, labelBackgroundColor: "#1a2946" }, horzLine: { color: C.faint, labelBackgroundColor: "#1a2946" } },
      rightPriceScale: { borderColor: C.line, scaleMargins: { top: 0.08, bottom: 0.22 } },
      timeScale: { borderColor: C.line, timeVisible: intraday, secondsVisible: false, rightOffset: 4 },
      localization: { locale: "tr-TR", priceFormatter: (p: number) => fmtPrice(p) },
    });
    chartRef.current = chart;

    const cs = chart.addSeries(CandlestickSeries, {
      upColor: C.up,
      downColor: C.down,
      borderUpColor: C.up,
      borderDownColor: C.down,
      wickUpColor: C.up,
      wickDownColor: C.down,
      priceLineColor: C.saffron,
    });
    cs.setData(candles.map((c) => ({ time: t(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));

    // Hacim: ana panelin altında ayrı ölçek
    const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "vol", lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    vol.setData(candles.map((c, i) => ({ time: t(c.time), value: c.volume, color: (c.close >= (candles[i - 1]?.close ?? c.open) ? C.up : C.down) + "55" })));

    const line = (data: Pt[], color: string, width: 1 | 2 = 1, style: LineStyle = LineStyle.Solid, pane = 0) => {
      const s = chart.addSeries(LineSeries, { color, lineWidth: width, lineStyle: style, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }, pane);
      s.setData(data.map((p) => ({ time: t(p.time), value: p.value })));
      return s;
    };

    if (overlays.has("sma20")) line(series.sma20, C.blue);
    if (overlays.has("sma50")) line(series.sma50, C.saffron);
    if (overlays.has("sma200")) line(series.sma200, C.violet, 2);
    if (overlays.has("bb")) {
      line(series.bbUpper, "#7fdbca99", 1, LineStyle.Dashed);
      line(series.bbMiddle, "#7fdbca55", 1, LineStyle.Dotted);
      line(series.bbLower, "#7fdbca99", 1, LineStyle.Dashed);
    }
    if (overlays.has("st")) {
      // Supertrend: yöne göre renklenmiş, kırılımda boşluk bırakan çizgi
      const s = chart.addSeries(LineSeries, { lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
      s.setData(
        series.supertrend.map((p, i, a) =>
          i > 0 && a[i - 1].dir !== p.dir ? { time: t(p.time) } : { time: t(p.time), value: p.value, color: p.dir === 1 ? C.up + "cc" : C.down + "cc" },
        ),
      );
    }
    if (overlays.has("levels")) {
      for (const l of levels) {
        cs.createPriceLine({
          price: l.price,
          color: l.kind === "destek" ? C.up + "aa" : C.down + "aa",
          lineWidth: 1,
          lineStyle: LineStyle.LargeDashed,
          axisLabelVisible: true,
          title: `${l.kind === "destek" ? "Des" : "Dir"}${l.strength > 1 ? ` ×${l.strength}` : ""}`,
        });
      }
    }
    if (markers?.length) {
      createSeriesMarkers(
        cs,
        markers.map(
          (m): SeriesMarker<Time> => ({
            time: t(m.time),
            position: m.kind === "buy" ? "belowBar" : "aboveBar",
            shape: m.kind === "buy" ? "arrowUp" : "arrowDown",
            color: m.kind === "buy" ? C.up : C.down,
            text: m.text,
          }),
        ),
      );
    }

    // Alt panel
    if (lower === "rsi") {
      const r = line(series.rsi, C.saffron, 2, LineStyle.Solid, 1);
      r.createPriceLine({ price: 70, color: C.down + "88", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
      r.createPriceLine({ price: 30, color: C.up + "88", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
    } else if (lower === "macd") {
      const h = chart.addSeries(HistogramSeries, { lastValueVisible: false, priceLineVisible: false }, 1);
      h.setData(series.macdHist.map((p, i, a) => ({ time: t(p.time), value: p.value, color: p.value >= 0 ? (p.value >= (a[i - 1]?.value ?? 0) ? C.up : C.up + "77") : p.value <= (a[i - 1]?.value ?? 0) ? C.down : C.down + "77" })));
      line(series.macd, C.blue, 2, LineStyle.Solid, 1);
      line(series.macdSignal, C.saffron, 1, LineStyle.Solid, 1);
    } else if (lower === "stoch") {
      const k = line(series.stochK, C.blue, 2, LineStyle.Solid, 1);
      line(series.stochD, C.saffron, 1, LineStyle.Solid, 1);
      k.createPriceLine({ price: 80, color: C.down + "88", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
      k.createPriceLine({ price: 20, color: C.up + "88", lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
    }
    const panes = chart.panes();
    if (panes[1]) {
      panes[0].setStretchFactor(3);
      panes[1].setStretchFactor(1);
    }

    chart.timeScale().fitContent();
    const byTime = new Map(candles.map((c) => [c.time, c]));
    chart.subscribeCrosshairMove((p) => setHover(p.time ? byTime.get(p.time as number) ?? null : null));

    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, series, levels, overlays, lower, intraday, markers]);

  const shown = hover ?? candles.at(-1);
  const prevClose = shown ? candles[candles.indexOf(shown) - 1]?.close : undefined;
  const chg = shown && prevClose ? shown.close / prevClose - 1 : null;

  return (
    <div className="relative h-full w-full">
      {shown && (
        <div className="pointer-events-none absolute top-1 left-2 z-10 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted">
          <span className="text-text">{dateTR(shown.time, intraday)}</span>
          <span>
            A <span className="num text-text">{fmtPrice(shown.open)}</span>
          </span>
          <span>
            Y <span className="num text-text">{fmtPrice(shown.high)}</span>
          </span>
          <span>
            D <span className="num text-text">{fmtPrice(shown.low)}</span>
          </span>
          <span>
            K <span className="num text-text">{fmtPrice(shown.close)}</span>
          </span>
          {chg != null && <span className={`num ${chg >= 0 ? "text-up" : "text-down"}`}>{(chg * 100).toFixed(2)}%</span>}
        </div>
      )}
      <div ref={el} className="h-full w-full" />
    </div>
  );
}
