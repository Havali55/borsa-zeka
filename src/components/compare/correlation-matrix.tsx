"use client";
import { num } from "@/lib/format";

const POS = "#22c3a0";
const NEG = "#f25f5c";
const PANEL = "#142038";

function cellStyle(v: number) {
  const a = Math.round(Math.min(1, Math.abs(v)) * 85);
  const c = v >= 0 ? POS : NEG;
  return { background: `color-mix(in oklab, ${c} ${a}%, ${PANEL})`, color: Math.abs(v) > 0.6 ? "#0d1626" : undefined };
}

export function CorrelationMatrix({ labels, matrix }: { labels: string[]; matrix: number[][] }) {
  if (labels.length < 2) return <p className="text-sm text-muted">Korelasyon için en az iki sembol ekle.</p>;

  let hi = { i: 0, j: 1, v: -Infinity }, lo = { i: 0, j: 1, v: Infinity };
  for (let i = 0; i < labels.length; i++)
    for (let j = i + 1; j < labels.length; j++) {
      const v = matrix[i]?.[j] ?? 0;
      if (v > hi.v) hi = { i, j, v };
      if (v < lo.v) lo = { i, j, v };
    }
  const pair = (p: { i: number; j: number }) => `${labels[p.i]}–${labels[p.j]}`;
  const sentence =
    labels.length === 2
      ? `${pair(hi)} korelasyonu ${num(hi.v, 2)}: ${hi.v > 0.7 ? "neredeyse birlikte hareket ediyorlar, birlikte tutmak riski pek dağıtmaz." : hi.v < 0.3 ? "bağı zayıf, birlikte tutmak riski dağıtır." : "orta düzeyde bağlılar."}`
      : `En yüksek korelasyon ${pair(hi)} (${num(hi.v, 2)}): bu ikisi büyük ölçüde aynı riski taşıyor. En düşük ${pair(lo)} (${num(lo.v, 2)}): ${lo.v < 0.3 ? "birlikte tutmak çeşitlendirme sağlar." : "ama o bile belirgin; bu sette gerçek çeşitlendirme sınırlı."}`;

  return (
    <div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="mx-auto border-separate border-spacing-1 text-xs" aria-label="Günlük getiri korelasyon matrisi">
          <thead>
            <tr>
              <th />
              {labels.map((l) => (
                <th key={l} scope="col" className="px-1 pb-1 text-center font-medium whitespace-nowrap text-muted">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((row, i) => (
              <tr key={row}>
                <th scope="row" className="pr-2 text-right font-medium whitespace-nowrap text-muted">
                  {row}
                </th>
                {labels.map((col, j) => {
                  const v = matrix[i]?.[j] ?? 0;
                  const diag = i === j;
                  return (
                    <td
                      key={col}
                      title={`${row} / ${col}: ${num(v, 2)}`}
                      className={`num h-10 min-w-[52px] rounded-md text-center ${diag ? "text-faint" : "text-text"}`}
                      style={diag ? { background: "#1a2946" } : cellStyle(v)}
                    >
                      {num(v, 2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mx-auto mt-3 flex max-w-xs items-center gap-2 text-[11px] text-faint" aria-hidden>
        <span>−1</span>
        <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${NEG}, ${PANEL}, ${POS})` }} />
        <span>+1</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{sentence}</p>
    </div>
  );
}
