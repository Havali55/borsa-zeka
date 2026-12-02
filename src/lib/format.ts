// Türkçe biçimlendirme yardımcıları (istemci + sunucu)
import { codeOf } from "./universe";
const nf = (d: number) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
const cache = new Map<number, Intl.NumberFormat>();
const f = (d: number) => {
  if (!cache.has(d)) cache.set(d, nf(d));
  return cache.get(d)!;
};

export function price(v: number | null | undefined, digits?: number) {
  if (v == null || !Number.isFinite(v)) return "—";
  const d = digits ?? (Math.abs(v) >= 1000 ? 2 : Math.abs(v) >= 1 ? 2 : 4);
  return f(d).format(v);
}

/** oran -> yüzde (0.0123 -> "%1,23") */
export function pct(v: number | null | undefined, digits = 2, signed = true) {
  if (v == null || !Number.isFinite(v)) return "—";
  const s = f(digits).format(Math.abs(v * 100));
  const sign = signed ? (v > 0 ? "+" : v < 0 ? "−" : "") : v < 0 ? "−" : "";
  return `${sign}%${s}`;
}

/** zaten yüzde olan değer (1.23 -> "+%1,23") */
export function pctRaw(v: number | null | undefined, digits = 2) {
  return pct(v == null ? v : v / 100, digits);
}

export function compact(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e12) return `${f(2).format(v / 1e12)} trn`;
  if (a >= 1e9) return `${f(2).format(v / 1e9)} mr`;
  if (a >= 1e6) return `${f(1).format(v / 1e6)} mn`;
  if (a >= 1e3) return `${f(1).format(v / 1e3)} bin`;
  return f(0).format(v);
}

export function num(v: number | null | undefined, digits = 2) {
  if (v == null || !Number.isFinite(v)) return "—";
  return f(digits).format(v);
}

export const tone = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v) || v === 0 ? "text-muted" : v > 0 ? "text-up" : "text-down";

export function scoreColor(s: number) {
  if (s >= 50) return "#22c3a0";
  if (s >= 15) return "#7fd9b8";
  if (s > -15) return "#8a99b4";
  if (s > -50) return "#f59a8c";
  return "#f25f5c";
}

export function dateTR(unix: number, withTime = false) {
  const d = new Date(unix * 1000);
  return d.toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "short",
    year: withTime ? undefined : "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

/** Yahoo sembolünü görünen/kalıcı koda çevirir (THYAO.IS → THYAO, AAPL → AAPL, evren dışı ABD: SOFI → SOFI.US) */
export const code = (sym: string) => codeOf(sym);
