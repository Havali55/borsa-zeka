"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { MACRO, STOCKS } from "@/lib/universe";

interface Option {
  code: string; // kullanıcıya gösterilen / API'ye giden kod (BIST için .IS'siz)
  name: string;
}

const LOCAL: Option[] = [
  ...STOCKS.map((s) => ({ code: s.code, name: s.name })),
  ...MACRO.map((m) => ({ code: m.symbol, name: m.name })),
];

function localMatches(q: string): Option[] {
  const u = q.trim().toLocaleUpperCase("tr-TR");
  if (!u) return [];
  const starts = LOCAL.filter((o) => o.code.startsWith(u));
  const rest = LOCAL.filter((o) => !o.code.startsWith(u) && o.name.toLocaleUpperCase("tr-TR").includes(u));
  return [...starts, ...rest].slice(0, 6);
}

/**
 * Sembol girişi + öneri listesi. Önce yerel evren, ardından /api/search sonuçları.
 * onPick: bir öneri seçildiğinde ya da Enter'a basıldığında çağrılır.
 */
export function SymbolCombo({
  value,
  onChange,
  onPick,
  placeholder,
  label,
  className = "",
  disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (code: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [remote, setRemote] = useState<{ q: string; items: Option[] }>({ q: "", items: [] });
  const q = value.trim();

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { quotes?: { symbol: string; name: string; exchange: string }[] } | null) => {
          const items = (j?.quotes ?? [])
            .filter((x) => x.symbol)
            .map((x) => ({ code: x.symbol.endsWith(".IS") ? x.symbol.slice(0, -3) : x.symbol, name: `${x.name}${x.exchange && x.exchange !== "BIST" ? ` · ${x.exchange}` : ""}` }));
          setRemote({ q, items });
        })
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const options = useMemo(() => {
    const loc = localMatches(q);
    const seen = new Set(loc.map((o) => o.code));
    const rem = remote.q === q ? remote.items.filter((o) => !seen.has(o.code)) : [];
    return [...loc, ...rem].slice(0, 8);
  }, [q, remote]);

  const show = open && q.length > 0 && options.length > 0;

  const pick = (c: string) => {
    onPick(c);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value.toLocaleUpperCase("tr-TR"));
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && show) {
            e.preventDefault();
            setActive((a) => Math.min(options.length - 1, a + 1));
          } else if (e.key === "ArrowUp" && show) {
            e.preventDefault();
            setActive((a) => Math.max(-1, a - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (show && active >= 0) pick(options[active].code);
            else if (q) pick(q.toLocaleUpperCase("tr-TR"));
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="h-9 w-full rounded-lg bg-ink px-3 text-sm font-medium text-text ring-1 ring-line placeholder:font-normal placeholder:text-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-saffron disabled:opacity-60"
      />
      {show && (
        <ul id={`${id}-list`} role="listbox" className="absolute top-full right-0 left-0 z-40 mt-1 max-h-72 overflow-auto rounded-lg bg-panel-2 py-1 shadow-xl ring-1 ring-line">
          {options.map((o, i) => (
            <li
              key={o.code}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o.code);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline gap-2 px-3 py-1.5 text-sm ${i === active ? "bg-line" : ""}`}
            >
              <span className="font-medium text-text">{o.code}</span>
              <span className="truncate text-xs text-muted">{o.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
