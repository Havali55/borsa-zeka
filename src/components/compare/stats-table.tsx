"use client";
import { num, pct, tone } from "@/lib/format";

export interface StatRow {
  symbol: string;
  label: string;
  name?: string;
  color: string;
  totalReturn: number;
  volatility: number;
  maxDrawdown: number;
  returnPerRisk: number;
}

const best = "rounded bg-up/12 font-semibold text-up";

export function StatsTable({ rows }: { rows: StatRow[] }) {
  const max = (f: (r: StatRow) => number) => Math.max(...rows.map(f));
  const min = (f: (r: StatRow) => number) => Math.min(...rows.map(f));
  const bTotal = max((r) => r.totalReturn);
  const bVol = min((r) => r.volatility);
  const bDD = max((r) => r.maxDrawdown); // sıfıra en yakın
  const bRpr = max((r) => r.returnPerRisk);
  const many = rows.length > 1;
  const cell = (isBest: boolean, extra = "") => `px-1.5 py-0.5 ${many && isBest ? best : extra}`;

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="py-2 pr-3 font-medium">Sembol</th>
            <th className="py-2 pr-3 text-right font-medium">Toplam getiri</th>
            <th className="py-2 pr-3 text-right font-medium">Yıllık volatilite</th>
            <th className="py-2 pr-3 text-right font-medium">Maks. düşüş</th>
            <th className="py-2 text-right font-medium">Getiri / risk</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.symbol} className="border-b border-line/50 last:border-0">
              <td className="py-2 pr-3">
                <span className="inline-flex items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                  <span className="font-medium">{r.label}</span>
                  {r.name && <span className="hidden truncate text-xs text-faint sm:inline">{r.name}</span>}
                </span>
              </td>
              <td className="num py-2 pr-3 text-right">
                <span className={cell(r.totalReturn === bTotal, tone(r.totalReturn))}>{pct(r.totalReturn, 1)}</span>
              </td>
              <td className="num py-2 pr-3 text-right">
                <span className={cell(r.volatility === bVol)}>{pct(r.volatility, 1, false)}</span>
              </td>
              <td className="num py-2 pr-3 text-right">
                <span className={cell(r.maxDrawdown === bDD, "text-down")}>{pct(r.maxDrawdown, 1)}</span>
              </td>
              <td className="num py-2 text-right">
                <span className={cell(r.returnPerRisk === bRpr, tone(r.returnPerRisk))}>{num(r.returnPerRisk, 2)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {many && <p className="mt-2 text-xs text-faint">Vurgulu hücre her sütunun en iyisi: en yüksek getiri, en düşük oynaklık, en sığ düşüş, birim risk başına en yüksek getiri.</p>}
    </div>
  );
}
