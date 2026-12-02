"use client";
import { pctRaw, price, tone } from "@/lib/format";
import { Skeleton } from "@/components/ui";
import type { Quote } from "@/lib/types";
import { timeTR, type MarketData } from "./types";

const TROY = 31.1035;

function MacroItem({ label, q, value, digits }: { label: string; q: Quote | null | undefined; value?: number; digits?: number }) {
  const v = value ?? q?.price;
  return (
    <div className="flex items-baseline gap-2 whitespace-nowrap">
      <span className="text-muted">{label}</span>
      <span className="num text-text">{price(v, digits)}</span>
      {q && <span className={`num text-xs ${tone(q.changePercent)}`}>{pctRaw(q.changePercent)}</span>}
    </div>
  );
}

export function MarketHeader({ data }: { data: MarketData | undefined }) {
  if (!data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-2 w-full max-w-xl" />
        <Skeleton className="h-5 w-full max-w-3xl" />
      </div>
    );
  }
  const m = (s: string) => data.macro.find((x) => x.short === s)?.quote ?? null;
  const xu = m("XU100");
  const usd = m("USD/TRY");
  const ons = m("ONS");
  const gram = usd && ons ? (usd.price * ons.price) / TROY : undefined;
  // gram altın değişimi: ons ve kur değişimlerinin bileşimi
  const gramQ: Quote | null =
    usd && ons && gram ? { ...ons, price: gram, changePercent: ((1 + usd.changePercent / 100) * (1 + ons.changePercent / 100) - 1) * 100 } : null;

  const { advancing: a, declining: d, unchanged: u } = data.breadth;
  const total = a + d + u || 1;

  return (
    <section aria-label="Piyasa özeti" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Piyasa</h1>
          <p className="text-sm text-muted">
            BIST 100{" "}
            <span className="num font-semibold text-text">{price(xu?.price)}</span>{" "}
            <span className={`num font-semibold ${tone(xu?.changePercent)}`}>{pctRaw(xu?.changePercent)}</span>
            {xu && (
              <span className="num text-faint">
                {" "}
                · gün içi {price(xu.dayLow)} – {price(xu.dayHigh)}
              </span>
            )}
          </p>
        </div>

        <div className="w-full max-w-sm min-w-60 flex-1 sm:flex-none">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-up">
              <span className="num">{a}</span> yükselen
            </span>
            <span className="text-faint">
              <span className="num">{u}</span> yatay
            </span>
            <span className="text-down">
              <span className="num">{d}</span> düşen
            </span>
          </div>
          <div
            className="flex h-1.5 w-full overflow-hidden rounded-full bg-panel-2"
            role="img"
            aria-label={`Piyasa genişliği: ${a} yükselen, ${u} yatay, ${d} düşen`}
          >
            <span className="bg-up" style={{ width: `${(a / total) * 100}%` }} />
            <span className="bg-faint/60" style={{ width: `${(u / total) * 100}%` }} />
            <span className="bg-down" style={{ width: `${(d / total) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 border-y border-line py-2 text-sm">
        <MacroItem label="BIST 30" q={m("XU030")} />
        <MacroItem label="Banka" q={m("XBANK")} />
        <MacroItem label="Dolar/TL" q={usd} digits={4} />
        <MacroItem label="Euro/TL" q={m("EUR/TRY")} digits={4} />
        <MacroItem label="Gram altın" q={gramQ} />
        <MacroItem label="Ons ($)" q={ons} />
        <MacroItem label="Brent ($)" q={m("BRENT")} />
        <span className="ml-auto text-xs text-faint">Son güncelleme {timeTR(data.at)}</span>
      </div>
    </section>
  );
}
