import type { ScanRow } from "@/lib/types";

export interface Preset {
  id: string;
  label: string;
  hint: string;
  test: (r: ScanRow) => boolean;
}

export const PRESETS: Preset[] = [
  { id: "strong", label: "Güçlü al sinyali", hint: "Skor ≥ 50", test: (r) => r.score >= 50 },
  { id: "oversold", label: "Aşırı satım", hint: "RSI < 30", test: (r) => r.rsi != null && r.rsi < 30 },
  { id: "overbought", label: "Aşırı alım", hint: "RSI > 70", test: (r) => r.rsi != null && r.rsi > 70 },
  { id: "volume", label: "Hacim patlaması", hint: "Hacim 20 gün ortalamasının en az 2 katı", test: (r) => r.volumeRatio != null && r.volumeRatio >= 2 },
  { id: "high52", label: "52 hafta zirvesine yakın", hint: "Zirveye %3'ten az uzaklık", test: (r) => r.fromHigh52 > -0.03 },
  { id: "trend", label: "Güçlü trend", hint: "ADX > 25", test: (r) => r.adx != null && r.adx > 25 },
  { id: "bear", label: "Düşüş trendi", hint: "Trend yönü aşağı", test: (r) => r.trend === "bear" },
];

const TREND_TR = { bull: "Yükseliş", bear: "Düşüş", neutral: "Yatay" } as const;

/** Excel (Türkçe) uyumlu CSV: ; ayraç, ondalık virgül, UTF-8 BOM */
export function toCsv(rows: ScanRow[]) {
  const n = (v: number | null | undefined, d = 2) => (v == null || !Number.isFinite(v) ? "" : v.toFixed(d).replace(".", ","));
  const p = (v: number | null | undefined) => n(v == null ? v : v * 100, 2);
  const esc = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const head = [
    "Kod", "Ad", "Sektör", "Fiyat", "Günlük %", "Skor", "Değerlendirme", "RSI", "ADX", "Hacim oranı",
    "1 ay %", "3 ay %", "1 yıl %", "Yıllık volatilite %", "52H zirveye uzaklık %", "Trend", "Sinyaller",
  ];
  const lines = rows.map((r) =>
    [
      r.symbol, r.name, r.sector, n(r.price), p(r.changePercent), String(r.score), r.rating, n(r.rsi, 1), n(r.adx, 1), n(r.volumeRatio),
      p(r.m1), p(r.m3), p(r.y1), p(r.volatility), p(r.fromHigh52), TREND_TR[r.trend], r.topSignals.map((s) => s.label).join(", "),
    ]
      .map(esc)
      .join(";"),
  );
  return "﻿" + [head.join(";"), ...lines].join("\r\n");
}

export function downloadCsv(rows: ScanRow[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `borsa-zeka-tarama-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
