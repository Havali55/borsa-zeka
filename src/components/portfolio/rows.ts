import type { Position } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { findStock } from "@/lib/universe";
import { code } from "@/lib/format";

export interface Row {
  symbol: string;
  name: string;
  sector: string;
  quantity: number;
  cost: number;
  price: number | null;
  value: number; // güncel fiyat yoksa maliyetle değerlenir
  costTotal: number;
  pnl: number | null;
  pnlPct: number | null; // oran
  dayChange: number | null; // TL
  dayPct: number | null; // oran
  weight: number; // oran
}

export interface Totals {
  value: number;
  cost: number;
  pnl: number;
  pnlPct: number | null;
  day: number;
  dayPct: number | null;
  count: number;
  priced: boolean;
}

export function buildRows(positions: Position[], quotes: Quote[] | undefined): { rows: Row[]; totals: Totals } {
  const qmap = new Map((quotes ?? []).map((q) => [code(q.symbol), q]));
  const base = positions.map((p) => {
    const q = qmap.get(p.symbol);
    const st = findStock(p.symbol);
    const price = q?.price ?? null;
    const costTotal = p.cost * p.quantity;
    const value = (price ?? p.cost) * p.quantity;
    return {
      symbol: p.symbol,
      name: st?.name ?? q?.name ?? p.symbol,
      sector: st?.sector ?? "Diğer",
      quantity: p.quantity,
      cost: p.cost,
      price,
      value,
      costTotal,
      pnl: price == null ? null : value - costTotal,
      pnlPct: price == null || !costTotal ? null : value / costTotal - 1,
      dayChange: q ? q.change * p.quantity : null,
      dayPct: q ? q.changePercent / 100 : null,
      weight: 0,
    };
  });
  const total = base.reduce((s, r) => s + r.value, 0);
  const rows = base.map((r) => ({ ...r, weight: total ? r.value / total : 0 })).sort((a, b) => b.value - a.value);
  const cost = rows.reduce((s, r) => s + r.costTotal, 0);
  const day = rows.reduce((s, r) => s + (r.dayChange ?? 0), 0);
  const pnl = total - cost;
  return {
    rows,
    totals: {
      value: total,
      cost,
      pnl,
      pnlPct: cost ? pnl / cost : null,
      day,
      dayPct: total - day ? day / (total - day) : null,
      count: rows.length,
      priced: rows.every((r) => r.price != null),
    },
  };
}

/** Briefteki kategorik palet */
export const PALETTE = ["#f2b33d", "#6ea8fe", "#22c3a0", "#c792ea", "#f25f5c", "#7fdbca", "#ffcb8b", "#a3b8d8"];
