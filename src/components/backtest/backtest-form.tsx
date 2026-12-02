"use client";
import { Play, Rows3 } from "lucide-react";
import { STRATEGIES, type StrategyId } from "@/lib/backtest";
import { num } from "@/lib/format";
import { Segmented } from "@/components/ui";
import { SymbolCombo } from "./symbol-combo";
import { RANGES, type RangeId, type RunConfig } from "./types";

export interface FormState {
  symbol: string;
  range: RangeId;
  strategy: StrategyId;
  params: Record<string, string>;
  commission: string; // yüzde, ör. "0,2"
  stopLoss: string; // yüzde, "0" = kapalı
  takeProfit: string;
}

export const defaultParams = (id: StrategyId) =>
  Object.fromEntries((STRATEGIES.find((s) => s.id === id)?.params ?? []).map((p) => [p.key, String(p.default)]));

const parse = (s: string) => {
  const v = Number(s.trim().replace(",", "."));
  return s.trim() === "" ? NaN : v;
};

/** Formu doğrula ve API yapılandırmasına çevir; hata varsa mesaj döner */
export function toConfig(f: FormState): { cfg?: RunConfig; error?: string } {
  const symbol = f.symbol.trim().toUpperCase();
  if (!symbol) return { error: "Bir hisse kodu yaz (ör. THYAO)." };
  const def = STRATEGIES.find((s) => s.id === f.strategy)!;
  const params: Record<string, number> = {};
  for (const p of def.params) {
    const v = parse(f.params[p.key] ?? "");
    if (!Number.isFinite(v) || v < p.min || v > p.max) return { error: `${p.label} ${num(p.min, p.step < 1 ? 1 : 0)} ile ${num(p.max, p.step < 1 ? 1 : 0)} arasında olmalı.` };
    params[p.key] = v;
  }
  if (params.fast != null && params.slow != null && params.fast >= params.slow) return { error: "Kısa/hızlı periyot, uzun/yavaş periyottan küçük olmalı." };
  if (params.lower != null && params.upper != null && params.lower >= params.upper) return { error: "Alt eşik üst eşikten küçük olmalı." };
  if (params.buy != null && params.sell != null && params.sell >= params.buy) return { error: "Satış eşiği alış eşiğinden küçük olmalı." };
  const commission = parse(f.commission);
  if (!Number.isFinite(commission) || commission < 0 || commission > 5) return { error: "Komisyon %0 ile %5 arasında olmalı." };
  const stopLoss = f.stopLoss.trim() ? parse(f.stopLoss) : 0;
  if (!Number.isFinite(stopLoss) || stopLoss < 0 || stopLoss > 90) return { error: "Zarar durdur %0 ile %90 arasında olmalı (0 = kapalı)." };
  const takeProfit = f.takeProfit.trim() ? parse(f.takeProfit) : 0;
  if (!Number.isFinite(takeProfit) || takeProfit < 0 || takeProfit > 1000) return { error: "Kâr al %0 ile %1000 arasında olmalı (0 = kapalı)." };
  return { cfg: { symbol, range: f.range, strategy: f.strategy, params, commission: commission / 100, stopLoss: stopLoss / 100, takeProfit: takeProfit / 100 } };
}

const inputCls =
  "num h-9 w-full rounded-lg bg-ink px-3 text-right text-sm text-text ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron";

function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 flex items-baseline justify-between gap-2 text-xs text-muted">
        <span>{label}</span>
        {hint && <span className="text-[11px] text-faint">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export function BacktestForm({
  form,
  setForm,
  onSubmit,
  onCompareAll,
  running,
  comparing,
  formError,
}: {
  form: FormState;
  setForm: (f: (prev: FormState) => FormState) => void;
  onSubmit: () => void;
  onCompareAll: () => void;
  running: boolean;
  comparing: boolean;
  formError: string | null;
}) {
  const strat = STRATEGIES.find((s) => s.id === form.strategy)!;
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <form
      className="panel space-y-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Field label="Hisse kodu">
        <SymbolCombo label="Hisse kodu" value={form.symbol} onChange={(v) => set({ symbol: v })} onPick={(c) => set({ symbol: c })} placeholder="THYAO" />
      </Field>

      <div>
        <div className="mb-1 text-xs text-muted">Dönem</div>
        <Segmented value={form.range} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} onChange={(v) => set({ range: v })} />
      </div>

      <Field label="Strateji" htmlFor="bt-strategy">
        <select
          id="bt-strategy"
          value={form.strategy}
          onChange={(e) => {
            const id = e.target.value as StrategyId;
            set({ strategy: id, params: defaultParams(id) });
          }}
          className="h-9 w-full rounded-lg bg-ink px-2.5 text-sm text-text ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          {STRATEGIES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{strat.description}</p>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        {strat.params.map((p) => (
          <Field key={p.key} label={p.label} hint={`${num(p.min, p.step < 1 ? 1 : 0)}–${num(p.max, p.step < 1 ? 1 : 0)}`} htmlFor={`bt-p-${p.key}`}>
            <input
              id={`bt-p-${p.key}`}
              type="number"
              inputMode="decimal"
              min={p.min}
              max={p.max}
              step={p.step}
              value={form.params[p.key] ?? ""}
              onChange={(e) => set({ params: { ...form.params, [p.key]: e.target.value } })}
              className={inputCls}
            />
          </Field>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3 border-t border-line pt-4">
        <Field label="Komisyon %" htmlFor="bt-comm">
          <input id="bt-comm" type="text" inputMode="decimal" value={form.commission} onChange={(e) => set({ commission: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Zarar dur. %" htmlFor="bt-sl">
          <input id="bt-sl" type="text" inputMode="decimal" value={form.stopLoss} onChange={(e) => set({ stopLoss: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Kâr al %" htmlFor="bt-tp">
          <input id="bt-tp" type="text" inputMode="decimal" value={form.takeProfit} onChange={(e) => set({ takeProfit: e.target.value })} className={inputCls} />
        </Field>
      </div>
      <p className="-mt-2 text-[11px] leading-relaxed text-faint">Komisyon her alım ve satımda ayrı kesilir. Zarar durdur / kâr al için 0 = kapalı.</p>

      {formError && <p className="text-sm text-down">{formError}</p>}

      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={running}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-saffron px-4 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60"
        >
          <Play className="size-4" aria-hidden />
          {running ? "Test çalışıyor…" : "Testi çalıştır"}
        </button>
        <button
          type="button"
          onClick={onCompareAll}
          disabled={comparing}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-panel-2 px-4 text-sm text-text ring-1 ring-line hover:bg-line disabled:opacity-60"
        >
          <Rows3 className="size-4" aria-hidden />
          {comparing ? "Stratejiler çalışıyor…" : "Tüm stratejileri karşılaştır"}
        </button>
      </div>
    </form>
  );
}
