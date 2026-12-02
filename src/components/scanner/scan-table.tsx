"use client";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import type { ReactNode } from "react";
import { num, pct, price, tone } from "@/lib/format";
import { useWatchlist } from "@/lib/store";
import { BiasDot, ScoreBadge, ScoreBalance, Sparkline, StockLink } from "@/components/ui";
import type { ScanRow } from "@/lib/types";

export type SortKey =
  | "symbol" | "sector" | "price" | "changePercent" | "score" | "rsi" | "adx" | "volumeRatio"
  | "m1" | "m3" | "y1" | "volatility" | "fromHigh52";
export interface Sort {
  key: SortKey;
  dir: "asc" | "desc";
}

const COLS: { key: SortKey; label: string; title?: string; align: "left" | "right" }[] = [
  { key: "sector", label: "Sektör", align: "left" },
  { key: "price", label: "Fiyat", align: "right" },
  { key: "changePercent", label: "Gün", title: "Günlük değişim", align: "right" },
  { key: "score", label: "Skor", title: "Bileşik teknik skor (−100..+100)", align: "left" },
  { key: "rsi", label: "RSI", title: "14 günlük RSI", align: "right" },
  { key: "adx", label: "ADX", title: "Trend gücü (ADX 14)", align: "right" },
  { key: "volumeRatio", label: "Hacim", title: "Son hacim / 20 günlük ortalama", align: "right" },
  { key: "m1", label: "1A", title: "1 aylık getiri", align: "right" },
  { key: "m3", label: "3A", title: "3 aylık getiri", align: "right" },
  { key: "y1", label: "1Y", title: "1 yıllık getiri", align: "right" },
  { key: "volatility", label: "Vol.", title: "Yıllık volatilite", align: "right" },
  { key: "fromHigh52", label: "52H zirve", title: "52 haftalık zirveye uzaklık", align: "right" },
];

function SortHeader({ k, label, title, align, sort, onSort, className = "" }: { k: SortKey; label: string; title?: string; align: "left" | "right"; sort: Sort; onSort: (k: SortKey) => void; className?: string }) {
  const active = sort.key === k;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`whitespace-nowrap px-2 py-2 font-normal ${align === "right" ? "text-right" : "text-left"} ${className}`}
    >
      <button
        onClick={() => onSort(k)}
        title={title}
        className={`inline-flex items-center gap-1 rounded hover:text-text ${active ? "text-saffron" : ""} ${align === "right" ? "flex-row-reverse" : ""}`}
      >
        {label}
        <span aria-hidden className={`text-[10px] ${active ? "" : "opacity-0"}`}>{sort.dir === "asc" && active ? "▲" : "▼"}</span>
      </button>
    </th>
  );
}

export function ScanTable({ rows, sort, onSort }: { rows: ScanRow[]; sort: Sort; onSort: (k: SortKey) => void }) {
  const router = useRouter();
  const { has, toggle } = useWatchlist();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1280px] border-separate border-spacing-0 text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <SortHeader k="symbol" label="Hisse" align="left" sort={sort} onSort={onSort} className="sticky left-0 z-10 border-b border-line bg-panel pl-3" />
            {COLS.map((c) => (
              <SortHeader key={c.key} k={c.key} label={c.label} title={c.title} align={c.align} sort={sort} onSort={onSort} className="border-b border-line" />
            ))}
            <th scope="col" className="border-b border-line px-2 py-2 text-left font-normal">60 gün</th>
            <th scope="col" className="border-b border-line px-2 py-2 text-left font-normal">Sinyaller</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const watched = has(r.symbol);
            return (
              <tr key={r.symbol} onClick={() => router.push(`/hisse/${r.symbol}`)} className="group cursor-pointer">
                <td className="sticky left-0 z-[1] border-b border-line/50 bg-panel py-1.5 pr-2 pl-1 group-hover:bg-panel-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(r.symbol);
                      }}
                      aria-pressed={watched}
                      aria-label={watched ? `${r.symbol} izleme listesinden çıkar` : `${r.symbol} izleme listesine ekle`}
                      title={watched ? "İzleme listesinden çıkar" : "İzleme listesine ekle"}
                      className="rounded p-1 text-faint hover:text-saffron"
                    >
                      <Star className={`size-3.5 ${watched ? "fill-saffron text-saffron" : ""}`} />
                    </button>
                    <div className="min-w-0">
                      <span onClick={(e) => e.stopPropagation()}>
                        <StockLink code={r.symbol} className="font-semibold" />
                      </span>
                      <div className="max-w-[9.5rem] truncate text-xs text-faint">{r.name}</div>
                    </div>
                  </div>
                </td>
                <Td className="max-w-[8rem] truncate text-left text-xs text-muted">{r.sector}</Td>
                <Td>{price(r.price)}</Td>
                <Td className={tone(r.changePercent)}>{pct(r.changePercent)}</Td>
                <Td className="text-left">
                  <div className="flex w-28 flex-col gap-1">
                    <ScoreBadge score={r.score} />
                    <ScoreBalance score={r.score} size="sm" />
                  </div>
                </Td>
                <Td className={r.rsi == null ? "text-faint" : r.rsi < 30 ? "text-up" : r.rsi > 70 ? "text-down" : ""}>{num(r.rsi, 1)}</Td>
                <Td className={r.adx != null && r.adx > 25 ? "text-text" : "text-muted"}>{num(r.adx, 1)}</Td>
                <Td className={r.volumeRatio != null && r.volumeRatio >= 2 ? "text-saffron" : "text-muted"}>{r.volumeRatio == null ? "—" : `${num(r.volumeRatio, 2)}x`}</Td>
                <Td className={tone(r.m1)}>{pct(r.m1, 1)}</Td>
                <Td className={tone(r.m3)}>{pct(r.m3, 1)}</Td>
                <Td className={tone(r.y1)}>{pct(r.y1, 1)}</Td>
                <Td className="text-muted">{pct(r.volatility, 0, false)}</Td>
                <Td className={r.fromHigh52 > -0.03 ? "text-up" : "text-muted"}>{pct(r.fromHigh52, 1)}</Td>
                <Td className="text-left">
                  <Sparkline data={r.sparkline} width={84} height={26} />
                </Td>
                <Td className="text-left text-xs text-muted">
                  <ul className="space-y-0.5">
                    {r.topSignals.slice(0, 2).map((s) => (
                      <li key={s.label} className="flex items-center gap-1.5 whitespace-nowrap">
                        <BiasDot bias={s.bias} />
                        {s.label}
                      </li>
                    ))}
                  </ul>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`num border-b border-line/50 px-2 py-1.5 text-right whitespace-nowrap group-hover:bg-panel-2 ${className}`}>{children}</td>;
}
