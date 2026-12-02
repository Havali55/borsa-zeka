import type { Quote, ScanRow } from "@/lib/types";

export type MarketStock = Quote & { code: string; sector: string; shortName: string; bist30: boolean };

export interface MarketData {
  macro: { symbol: string; name: string; short: string; quote: Quote | null }[];
  stocks: MarketStock[];
  breadth: { advancing: number; declining: number; unchanged: number };
  sectors: { sector: string; changePercent: number; marketCap: number; count: number }[];
  at: number;
}

export interface ScanData {
  at: number;
  rows: ScanRow[];
}

export const timeTR = (ms: number) =>
  new Date(ms).toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", second: "2-digit" });
