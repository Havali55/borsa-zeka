"use client";
import { useMemo, useState } from "react";
import { Download, Search, X } from "lucide-react";
import { useApi } from "@/lib/use-api";
import { Disclaimer, ErrorNote, Segmented, Skeleton } from "@/components/ui";
import type { ScanRow } from "@/lib/types";
import { PRESETS, downloadCsv } from "./presets";
import { ScanTable, type Sort, type SortKey } from "./scan-table";

type Universe = "all" | "bist30";
const UNIVERSES: { value: Universe; label: string }[] = [
  { value: "all", label: "Tüm BIST" },
  { value: "bist30", label: "BIST 30" },
];

const textKeys: SortKey[] = ["symbol", "sector"];

function clampScore(v: string, fallback: number) {
  const n = Number(v);
  return v.trim() === "" || !Number.isFinite(n) ? fallback : Math.max(-100, Math.min(100, n));
}

export function Scanner() {
  const [universe, setUniverse] = useState<Universe>("all");
  const { data, error, loading, reload } = useApi<{ at: number; rows: ScanRow[] }>(`/api/scan?universe=${universe}`, { refreshMs: 300_000 });

  const [active, setActive] = useState<string[]>([]);
  const [sector, setSector] = useState("");
  const [query, setQuery] = useState("");
  const [minS, setMinS] = useState("-100");
  const [maxS, setMaxS] = useState("100");
  const [sort, setSort] = useState<Sort>({ key: "score", dir: "desc" });

  const rows = useMemo(() => data?.rows ?? [], [data]);
  const sectors = useMemo(() => [...new Set(rows.map((r) => r.sector))].sort((a, b) => a.localeCompare(b, "tr")), [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    const lo = clampScore(minS, -100), hi = clampScore(maxS, 100);
    const tests = PRESETS.filter((p) => active.includes(p.id));
    const out = rows.filter(
      (r) =>
        r.score >= Math.min(lo, hi) &&
        r.score <= Math.max(lo, hi) &&
        (!sector || r.sector === sector) &&
        (!q || r.symbol.toLocaleLowerCase("tr").includes(q) || r.name.toLocaleLowerCase("tr").includes(q)) &&
        tests.every((t) => t.test(r)),
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    return out.sort((a, b) => {
      const va = a[sort.key], vb = b[sort.key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1; // boşlar her zaman sonda
      if (vb == null) return -1;
      if (typeof va === "string") return va.localeCompare(vb as string, "tr") * dir;
      return ((va as number) - (vb as number)) * dir;
    });
  }, [rows, query, minS, maxS, sector, active, sort]);

  const onSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: textKeys.includes(key) ? "asc" : "desc" }));
  const togglePreset = (id: string) => setActive((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const anyFilter = active.length > 0 || sector || query || minS !== "-100" || maxS !== "100";
  const clearAll = () => {
    setActive([]);
    setSector("");
    setQuery("");
    setMinS("-100");
    setMaxS("100");
  };

  const inputCls = "h-8 rounded-md bg-ink/70 px-2 text-sm text-text ring-1 ring-line placeholder:text-faint focus:outline-none focus-visible:ring-saffron";

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">Tarayıcı</h1>
        <p className="text-sm text-muted">Hisseleri teknik skora göre süz, sırala ve fırsatları bul.</p>
      </div>

      <section className="panel space-y-3 p-4" aria-label="Filtreler">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Hazır filtreler">
          {PRESETS.map((p) => {
            const on = active.includes(p.id);
            return (
              <button
                key={p.id}
                onClick={() => togglePreset(p.id)}
                aria-pressed={on}
                title={p.hint}
                className={`rounded-full px-3 py-1 text-xs ring-1 transition-colors ${on ? "bg-saffron/15 text-saffron ring-saffron/60" : "text-muted ring-line hover:bg-panel-2 hover:text-text"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Segmented value={universe} options={UNIVERSES} onChange={setUniverse} />
          <label className="flex items-center gap-2 text-xs text-muted">
            Sektör
            <select value={sector} onChange={(e) => setSector(e.target.value)} className={`${inputCls} max-w-48`}>
              <option value="">Tümü</option>
              {sectors.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="relative flex items-center">
            <span className="sr-only">Kod ya da ada göre ara</span>
            <Search className="pointer-events-none absolute left-2 size-3.5 text-faint" aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kod ya da ad" className={`${inputCls} w-44 pl-7`} />
          </label>
          <fieldset className="flex items-center gap-1.5 text-xs text-muted">
            <legend className="sr-only">Skor aralığı</legend>
            Skor
            <input type="number" min={-100} max={100} step={5} value={minS} onChange={(e) => setMinS(e.target.value)} aria-label="En düşük skor" className={`${inputCls} num w-16 text-right`} />
            <span aria-hidden>–</span>
            <input type="number" min={-100} max={100} step={5} value={maxS} onChange={(e) => setMaxS(e.target.value)} aria-label="En yüksek skor" className={`${inputCls} num w-16 text-right`} />
          </fieldset>
          {anyFilter && (
            <button onClick={clearAll} className="inline-flex items-center gap-1 text-xs text-muted hover:text-text">
              <X className="size-3.5" aria-hidden /> Filtreleri temizle
            </button>
          )}
        </div>
        <p className="text-xs text-faint">
          Skor −100 (güçlü sat) ile +100 (güçlü al) arasındadır; trend %40, momentum %30, hacim %15, volatilite %15 ağırlıkla hesaplanır.
        </p>
      </section>

      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <p className="text-sm text-muted" aria-live="polite">
            {data ? (
              <>
                <span className="num font-semibold text-text">{filtered.length}</span> / <span className="num">{rows.length}</span> hisse
              </>
            ) : (
              "Taranıyor…"
            )}
          </p>
          <button
            onClick={() => downloadCsv(filtered)}
            disabled={!filtered.length}
            className="inline-flex items-center gap-1.5 rounded-md bg-panel-2 px-3 py-1.5 text-xs text-text ring-1 ring-line hover:bg-line disabled:opacity-40"
          >
            <Download className="size-3.5" aria-hidden /> CSV indir
          </button>
        </div>

        {error && !data ? (
          <div className="p-4">
            <ErrorNote message={`Tarama yüklenemedi: ${error}`} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <div className="space-y-2 p-4">
            <p className="text-xs text-faint">Hisseler taranıyor; ilk tarama birkaç saniye sürebilir.</p>
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-wrap items-center gap-3 p-6 text-sm text-muted">
            Bu filtrelere uyan hisse yok; bir filtreyi kaldırmayı ya da skor aralığını genişletmeyi dene.
            <button onClick={clearAll} className="rounded-md bg-saffron px-3 py-1.5 text-xs font-medium text-ink hover:brightness-110">
              Filtreleri temizle
            </button>
          </div>
        ) : (
          <ScanTable rows={filtered} sort={sort} onSort={onSort} />
        )}
      </section>

      <Disclaimer />
    </div>
  );
}
