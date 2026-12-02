"use client";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Change, ScoreBadge, Skeleton, StockLink } from "@/components/ui";
import { price, tone } from "@/lib/format";
import { usePortfolio } from "@/lib/store";
import type { Analysis, ScanRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { parseNum } from "./add-form";
import type { Row } from "./rows";

const th = "px-3 py-2 font-medium whitespace-nowrap";

export function PositionsTable({ rows, scan, scanLoading }: { rows: Row[]; scan: Map<string, ScanRow>; scanLoading: boolean }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[980px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className={`${th} pl-4 sm:pl-3`}>Kod</th>
            <th className={th}>Ad</th>
            <th className={`${th} text-right`}>Adet</th>
            <th className={`${th} text-right`}>Maliyet</th>
            <th className={`${th} text-right`}>Fiyat</th>
            <th className={`${th} text-right`}>Piyasa değeri</th>
            <th className={`${th} w-[110px]`}>Ağırlık</th>
            <th className={`${th} text-right`}>K/Z</th>
            <th className={`${th} text-right`}>K/Z %</th>
            <th className={`${th} text-right`}>Günlük</th>
            <th className={th}>Teknik skor</th>
            <th className={th}>
              <span className="sr-only">İşlemler</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <PositionRow key={r.symbol} r={r} scanRow={scan.get(r.symbol)} scanLoading={scanLoading} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PositionRow({ r, scanRow, scanLoading }: { r: Row; scanRow?: ScanRow; scanLoading: boolean }) {
  const { update, remove } = usePortfolio();
  const [editing, setEditing] = useState(false);
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [confirm, setConfirm] = useState(false);

  const startEdit = () => {
    setQty(String(r.quantity));
    setCost(String(r.cost).replace(".", ","));
    setEditing(true);
  };
  const save = () => {
    const q = parseNum(qty), c = parseNum(cost);
    if (!q || q <= 0 || !c || c <= 0) return;
    update(r.symbol, { quantity: q, cost: c });
    setEditing(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") save();
    if (e.key === "Escape") setEditing(false);
  };
  const editCls = "num h-7 w-24 rounded-md bg-ink px-2 text-right text-sm ring-1 ring-line outline-none focus:ring-saffron/60";

  return (
    <tr className="border-b border-line/60 last:border-0 hover:bg-panel-2/40">
      <td className="px-3 py-2.5 pl-4 font-semibold sm:pl-3">
        <StockLink code={r.symbol} />
      </td>
      <td className="max-w-[180px] truncate px-3 py-2.5 text-muted" title={r.name}>
        {r.name}
      </td>
      <td className="num px-3 py-2.5 text-right">
        {editing ? <input aria-label="Adet" value={qty} onChange={(e) => setQty(e.target.value)} onKeyDown={onKey} inputMode="decimal" autoFocus className={editCls} /> : r.quantity.toLocaleString("tr-TR")}
      </td>
      <td className="num px-3 py-2.5 text-right">
        {editing ? <input aria-label="Birim maliyet" value={cost} onChange={(e) => setCost(e.target.value)} onKeyDown={onKey} inputMode="decimal" className={editCls} /> : price(r.cost)}
      </td>
      <td className="num px-3 py-2.5 text-right">{price(r.price)}{r.currency !== "TRY" && r.price != null ? <span className="ml-1 text-xs text-faint">{r.currency === "USD" ? "$" : r.currency}</span> : null}</td>
      <td className="num px-3 py-2.5 text-right">{price(r.value)}</td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink ring-1 ring-line">
            <div className="h-full rounded-full bg-muted/70" style={{ width: `${Math.min(100, r.weight * 100)}%` }} />
          </div>
          <span className="num w-10 text-right text-xs text-muted">%{(r.weight * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</span>
        </div>
      </td>
      <td className={`num px-3 py-2.5 text-right ${tone(r.pnl)}`}>{r.pnl == null ? "—" : `${r.pnl > 0 ? "+" : ""}${price(r.pnl)}`}</td>
      <td className="px-3 py-2.5 text-right">
        <Change value={r.pnlPct} />
      </td>
      <td className="px-3 py-2.5 text-right">
        <Change value={r.dayPct} />
      </td>
      <td className="px-3 py-2.5">
        <ScoreCell symbol={r.symbol} scanRow={scanRow} scanLoading={scanLoading} />
      </td>
      <td className="px-3 py-2.5">
        <div className="flex justify-end gap-0.5">
          {editing ? (
            <>
              <IconBtn label="Kaydet" onClick={save}>
                <Check className="size-4 text-up" />
              </IconBtn>
              <IconBtn label="Vazgeç" onClick={() => setEditing(false)}>
                <X className="size-4" />
              </IconBtn>
            </>
          ) : confirm ? (
            <>
              <button onClick={() => remove(r.symbol)} className="rounded-md bg-down/15 px-2 py-1 text-xs text-down hover:bg-down/25">
                Sil
              </button>
              <IconBtn label="Vazgeç" onClick={() => setConfirm(false)}>
                <X className="size-4" />
              </IconBtn>
            </>
          ) : (
            <>
              <IconBtn label={`${r.symbol} pozisyonunu düzenle`} onClick={startEdit}>
                <Pencil className="size-3.5" />
              </IconBtn>
              <IconBtn label={`${r.symbol} pozisyonunu sil`} onClick={() => setConfirm(true)}>
                <Trash2 className="size-3.5" />
              </IconBtn>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="rounded-md p-1.5 text-faint hover:bg-panel-2 hover:text-text">
      {children}
    </button>
  );
}

/** Tarama listesinde yoksa skoru hisse analizinden çeker */
function ScoreCell({ symbol, scanRow, scanLoading }: { symbol: string; scanRow?: ScanRow; scanLoading: boolean }) {
  const need = !scanRow && !scanLoading;
  const { data, loading } = useApi<{ analysis: Analysis }>(need ? `/api/stock/${symbol}` : null, { staleMs: 300_000 });
  if (scanRow) return <ScoreBadge score={scanRow.score} rating={scanRow.rating} />;
  if (scanLoading || loading) return <Skeleton className="h-5 w-20" />;
  if (data?.analysis) return <ScoreBadge score={data.analysis.score} rating={data.analysis.rating} />;
  return <span className="text-faint">—</span>;
}
