import type { Position } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { findStock } from "@/lib/universe";
import { code } from "@/lib/format";

export interface Row {
  symbol: string;
  name: string;
  sector: string;
  quantity: number;
  /** Hissenin işlem gördüğü para birimi (TRY, USD…); cost ve price bu birimdedir */
  currency: string;
  /** 1 birimin TL karşılığı (TRY için 1; kur alınamadıysa null) */
  fx: number | null;
  cost: number;
  price: number | null;
  value: number; // TL; güncel fiyat yoksa maliyetle değerlenir
  costTotal: number; // TL (maliyet güncel kurla çevrilir)
  pnl: number | null; // TL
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

/**
 * Pozisyon satırları ve toplamlar. Toplamlar TL'dir: TRY dışındaki pozisyonlar (ör. ABD hisseleri) quotes
 * içindeki "<PB>TRY=X" kuruyla çevrilir; çağıran taraf bu kuru (ör. USDTRY=X) da istemelidir.
 */
export function buildRows(positions: Position[], quotes: Quote[] | undefined): { rows: Row[]; totals: Totals } {
  const qmap = new Map((quotes ?? []).map((q) => [code(q.symbol), q]));
  const fxOf = (cur: string) => (cur === "TRY" ? 1 : (quotes ?? []).find((q) => q.symbol === `${cur}TRY=X`)?.price || null);
  const base = positions.map((p) => {
    const q = qmap.get(p.symbol);
    const st = findStock(p.symbol);
    const currency = q?.currency ?? (st?.market === "US" || p.symbol.endsWith(".US") ? "USD" : "TRY");
    const fx = fxOf(currency);
    // Kur yoksa TL değeri bilinemez: fiyatsız say (toplamda "bazı fiyatlar alınamadı" uyarısı)
    const price = fx == null ? null : q?.price ?? null;
    const costTotal = p.cost * p.quantity * (fx ?? 0);
    const value = (price ?? p.cost) * p.quantity * (fx ?? 0);
    return {
      symbol: p.symbol,
      name: st?.name ?? q?.name ?? p.symbol,
      sector: st?.sector ?? "Diğer",
      quantity: p.quantity,
      currency,
      fx,
      cost: p.cost,
      price,
      value,
      costTotal,
      pnl: price == null ? null : value - costTotal,
      pnlPct: price == null || !costTotal ? null : value / costTotal - 1,
      dayChange: q && fx != null ? q.change * p.quantity * fx : null,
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
