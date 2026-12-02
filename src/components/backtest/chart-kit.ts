// Backtest ve karşılaştırma grafiklerinin ortak ayarları
import { ColorType, type DeepPartial, type ChartOptions, type UTCTimestamp } from "lightweight-charts";
import { num } from "@/lib/format";

export const SERIES_COLORS = ["#f2b33d", "#6ea8fe", "#22c3a0", "#c792ea", "#f25f5c", "#7fdbca", "#ffcb8b", "#a3b8d8"];

export const chartBase: DeepPartial<ChartOptions> = {
  autoSize: true,
  layout: {
    background: { type: ColorType.Solid, color: "transparent" },
    textColor: "#8a99b4",
    fontFamily: "var(--font-plex)",
    attributionLogo: false,
  },
  grid: { vertLines: { color: "#1a2946" }, horzLines: { color: "#1a2946" } },
  rightPriceScale: { borderColor: "#253555" },
  timeScale: { borderColor: "#253555" },
  crosshair: { vertLine: { color: "#5d6d8a", labelBackgroundColor: "#1a2946" }, horzLine: { color: "#5d6d8a", labelBackgroundColor: "#1a2946" } },
  localization: { locale: "tr-TR" },
};

/** Yüzde ekseni biçimi (değer zaten yüzde: 12.3 -> "%12,3") */
export const pctFormat = {
  type: "custom" as const,
  minMove: 0.01,
  formatter: (v: number) => `${v < 0 ? "−" : ""}%${num(Math.abs(v), Math.abs(v) >= 100 ? 0 : 1)}`,
};

/** lightweight-charts kesin artan zaman ister: tekrarları ayıkla */
export function toLine(points: { time: number; value: number }[], f: (v: number) => number = (v) => v) {
  const out: { time: UTCTimestamp; value: number }[] = [];
  let last = -Infinity;
  for (const p of points) {
    if (!Number.isFinite(p.value)) continue;
    if (p.time > last) {
      out.push({ time: p.time as UTCTimestamp, value: f(p.value) });
      last = p.time;
    } else if (p.time === last && out.length) {
      out[out.length - 1].value = f(p.value);
    }
  }
  return out;
}
