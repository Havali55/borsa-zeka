"use client";
import { AlertTriangle } from "lucide-react";
import { PALETTE, type Row } from "./rows";

const pctTR = (v: number) => `%${(v * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;

export function Allocation({ rows }: { rows: Row[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (!total) return null;

  const bySector = new Map<string, number>();
  rows.forEach((r) => bySector.set(r.sector, (bySector.get(r.sector) ?? 0) + r.value));
  let sectors = [...bySector.entries()].map(([sector, value]) => ({ sector, weight: value / total })).sort((a, b) => b.weight - a.weight);
  if (sectors.length > PALETTE.length) {
    const head = sectors.slice(0, PALETTE.length - 1);
    const rest = sectors.slice(PALETTE.length - 1).reduce((s, x) => s + x.weight, 0);
    sectors = [...head, { sector: "Diğer", weight: rest }];
  }

  const warnings: string[] = [];
  const top = rows[0];
  if (rows.length > 1 && top && top.weight > 0.3) warnings.push(`${top.symbol} portföyün ${pctTR(top.weight)}'ini oluşturuyor; tek pozisyona yoğunlaşma riski yüksek.`);
  const topSector = sectors[0];
  if (sectors.length > 0 && topSector.weight > 0.5) warnings.push(`${topSector.sector} sektörünün ağırlığı ${pctTR(topSector.weight)}; sektöre özgü bir şok portföyü belirgin etkiler.`);

  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-md ring-1 ring-line" role="img" aria-label={`Sektör dağılımı: ${sectors.map((s) => `${s.sector} ${pctTR(s.weight)}`).join(", ")}`}>
        {sectors.map((s, i) => (
          <div key={s.sector} title={`${s.sector} ${pctTR(s.weight)}`} style={{ width: `${s.weight * 100}%`, background: PALETTE[i] }} className="h-full border-r border-ink last:border-0" />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {sectors.map((s, i) => (
          <li key={s.sector} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: PALETTE[i] }} aria-hidden />
            <span className="truncate text-muted">{s.sector}</span>
            <span className="num ml-auto text-text">{pctTR(s.weight)}</span>
          </li>
        ))}
      </ul>
      {warnings.length > 0 && (
        <div className="mt-4 flex flex-col gap-1.5">
          {warnings.map((w) => (
            <p key={w} className="flex items-start gap-2 text-sm text-muted">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-saffron/80" aria-hidden />
              {w}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
