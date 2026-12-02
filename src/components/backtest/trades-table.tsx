"use client";
import { useState } from "react";
import { dateTR, num, price, tone } from "@/lib/format";
import type { Trade } from "@/lib/backtest";
import { ret } from "./types";

const LIMIT = 15;

export function TradesTable({ trades }: { trades: Trade[] }) {
  const [all, setAll] = useState(false);
  if (!trades.length) {
    return <p className="text-sm text-muted">Bu dönemde hiç işlem oluşmadı. Daha uzun bir dönem ya da daha gevşek parametreler dene.</p>;
  }
  const rows = [...trades].reverse();
  const shown = all ? rows : rows.slice(0, LIMIT);
  return (
    <div>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[620px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2 pr-3 font-medium">Giriş</th>
              <th className="py-2 pr-3 text-right font-medium">Giriş fiyatı</th>
              <th className="py-2 pr-3 font-medium">Çıkış</th>
              <th className="py-2 pr-3 text-right font-medium">Çıkış fiyatı</th>
              <th className="py-2 pr-3 text-right font-medium">Getiri</th>
              <th className="py-2 pr-3 text-right font-medium">Süre</th>
              <th className="py-2 font-medium">Çıkış nedeni</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={`${t.entryTime}-${t.exitTime}`} className="border-b border-line/50 last:border-0 hover:bg-panel-2/50">
                <td className="py-1.5 pr-3 whitespace-nowrap text-muted">{dateTR(t.entryTime)}</td>
                <td className="num py-1.5 pr-3 text-right">{price(t.entryPrice)}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap text-muted">{dateTR(t.exitTime)}</td>
                <td className="num py-1.5 pr-3 text-right">{price(t.exitPrice)}</td>
                <td className={`num py-1.5 pr-3 text-right font-medium ${tone(t.ret)}`}>{ret(t.ret)}</td>
                <td className="num py-1.5 pr-3 text-right text-muted">{num(t.bars, 0)} bar</td>
                <td className={`py-1.5 whitespace-nowrap ${t.reason === "Zarar durdur" ? "text-down" : t.reason === "Kâr al" ? "text-up" : "text-muted"}`}>{t.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > LIMIT && (
        <button onClick={() => setAll((a) => !a)} className="mt-3 rounded-md bg-panel-2 px-3 py-1.5 text-xs text-text hover:bg-line">
          {all ? "Son 15 işlemi göster" : `Tümünü göster (${rows.length})`}
        </button>
      )}
    </div>
  );
}
