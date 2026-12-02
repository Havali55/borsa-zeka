"use client";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { code, price } from "@/lib/format";
import { usePortfolio } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { findStock, STOCKS } from "@/lib/universe";

const inputCls =
  "h-9 w-full rounded-lg bg-ink px-3 text-sm text-text ring-1 ring-line outline-none placeholder:text-faint focus:ring-saffron/60";

export function AddForm() {
  const { add } = usePortfolio();
  const listId = useId();
  const [sym, setSym] = useState("");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const symbol = sym.trim().toUpperCase().replace(/\.IS$/, "");
  const known = findStock(symbol);
  const { data: quotes } = useApi<Quote[]>(known ? `/api/quotes?symbols=${encodeURIComponent(symbol)}` : null);
  const livePrice = known ? quotes?.[0]?.price : undefined;
  const cur = known?.market === "US" ? "USD" : quotes?.[0]?.currency && quotes[0].currency !== "TRY" ? quotes[0].currency : "TL";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[A-Z0-9][A-Z0-9.-]{0,9}$/.test(symbol)) return setError("Geçerli bir hisse kodu yaz (ör. THYAO, AAPL).");
    const q = parseNum(qty);
    if (!q || q <= 0) return setError("Adet sıfırdan büyük olmalı.");
    let c = cost.trim() ? parseNum(cost) : livePrice;
    // Kalıcı kod: listede olmayan kodlar sunucuda çözülür (BIST'te yoksa ABD: SOFI → SOFI.US)
    let stored = known ? symbol : null;
    if (c == null || !stored) {
      setBusy(true);
      try {
        const r = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbol)}`);
        const j = (await r.json()) as Quote[];
        const q0 = Array.isArray(j) ? j[0] : undefined;
        if (q0?.price) {
          stored = code(q0.symbol);
          if (c == null) c = q0.price;
        }
      } catch {}
      setBusy(false);
      if (!stored || c == null) return setError(`${symbol} için fiyat bulunamadı. Kodu kontrol et ya da maliyeti elle gir.`);
    }
    if (!c || c <= 0) return setError("Birim maliyet sıfırdan büyük olmalı.");
    add({ symbol: stored, quantity: q, cost: c });
    setSym("");
    setQty("");
    setCost("");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" aria-label="Pozisyon ekle">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="col-span-2 sm:col-span-1">
          <span className="mb-1 block text-xs text-muted">Hisse kodu</span>
          <input
            value={sym}
            onChange={(e) => setSym(e.target.value)}
            list={listId}
            placeholder="THYAO"
            autoComplete="off"
            spellCheck={false}
            className={`${inputCls} uppercase`}
          />
          <datalist id={listId}>
            {STOCKS.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </datalist>
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Adet</span>
          <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="100" className={`${inputCls} num text-right`} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Birim maliyet ({cur})</span>
          <input
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            inputMode="decimal"
            placeholder={livePrice ? price(livePrice) : "Güncel fiyat"}
            className={`${inputCls} num text-right`}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="col-span-2 mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-saffron px-4 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-50 sm:col-span-1"
        >
          <Plus className="size-4" aria-hidden /> Ekle
        </button>
      </div>
      <div className="min-h-4 text-xs">
        {error ? (
          <span className="text-down">{error}</span>
        ) : known ? (
          <span className="text-faint">
            {known.name} · {known.sector}
            {livePrice != null && !cost.trim() && <> · maliyet boş kalırsa güncel fiyat ({price(livePrice)} {cur}) kullanılır</>}
          </span>
        ) : (
          <span className="text-faint">Aynı hisseyi yeniden eklersen ortalama maliyet otomatik hesaplanır.</span>
        )}
      </div>
    </form>
  );
}

/** "1.234,5" ya da "1234.5" biçimlerini kabul eder */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(/\s/g, "");
  if (!t) return null;
  const norm = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(norm);
  return Number.isFinite(n) ? n : null;
}
