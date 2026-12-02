"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { pct, scoreColor, tone } from "@/lib/format";
import type { Bias } from "@/lib/types";

/** Yüzde değişim etiketi. value bir oran (0.012 = %1,2) */
export function Change({ value, className = "", strong = false }: { value: number | null | undefined; className?: string; strong?: boolean }) {
  return <span className={`num ${tone(value)} ${strong ? "font-semibold" : ""} ${className}`}>{pct(value)}</span>;
}

export function ChangePill({ value }: { value: number | null | undefined }) {
  const v = value ?? 0;
  const bg = v > 0 ? "bg-up/12 text-up" : v < 0 ? "bg-down/12 text-down" : "bg-panel-2 text-muted";
  return <span className={`num inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${bg}`}>{pct(value)}</span>;
}

/**
 * Terazi: -100..+100 bileşik skoru gösteren yatay ibre.
 * Uygulamanın imza öğesi — ortadaki sıfır çizgisinden sağa (al) ya da sola (sat) dolar.
 */
export function ScoreBalance({ score, size = "md", showLabels = true }: { score: number; size?: "sm" | "md" | "lg"; showLabels?: boolean }) {
  const h = size === "lg" ? 14 : size === "md" ? 10 : 6;
  const pos = (score + 100) / 2; // 0..100
  const color = scoreColor(score);
  const left = Math.min(50, pos), width = Math.abs(pos - 50);
  return (
    <div className="w-full" role="meter" aria-valuemin={-100} aria-valuemax={100} aria-valuenow={score} aria-label={`Teknik skor ${score}`}>
      <div className="relative w-full rounded-full bg-ink/80 ring-1 ring-line" style={{ height: h }}>
        {[-50, -15, 15, 50].map((t) => (
          <span key={t} className="absolute top-0 bottom-0 w-px bg-line" style={{ left: `${(t + 100) / 2}%` }} />
        ))}
        <span className="absolute -top-1 -bottom-1 w-0.5 rounded bg-muted/70" style={{ left: "50%" }} />
        <span className="absolute top-0 bottom-0 rounded-full transition-[left,width] duration-700" style={{ left: `${left}%`, width: `${width}%`, background: color, opacity: 0.9 }} />
        <span
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-ink transition-[left] duration-700"
          style={{ left: `${pos}%`, width: h + 6, height: h + 6, background: color }}
        />
      </div>
      {showLabels && size !== "sm" && (
        <div className="mt-1.5 flex justify-between text-[11px] text-faint">
          <span>Güçlü sat</span>
          <span>Sat</span>
          <span>Nötr</span>
          <span>Al</span>
          <span>Güçlü al</span>
        </div>
      )}
    </div>
  );
}

export function ScoreBadge({ score, rating }: { score: number; rating?: string }) {
  const c = scoreColor(score);
  return (
    <span className="num inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold" style={{ color: c, background: `${c}1f` }}>
      <span className="text-[13px]">{score > 0 ? `+${score}` : score}</span>
      {rating && <span className="font-medium opacity-90">{rating}</span>}
    </span>
  );
}

export function BiasDot({ bias }: { bias: Bias }) {
  const c = bias === "bull" ? "bg-up" : bias === "bear" ? "bg-down" : "bg-faint";
  return <span className={`inline-block size-2 shrink-0 rounded-full ${c}`} aria-hidden />;
}

export function Sparkline({ data, width = 96, height = 28, className = "" }: { data: number[]; width?: number; height?: number; className?: string }) {
  if (!data || data.length < 2) return <svg width={width} height={height} className={className} />;
  const min = Math.min(...data), max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * width).toFixed(1)},${(height - 2 - ((v - min) / span) * (height - 4)).toFixed(1)}`);
  const up = data.at(-1)! >= data[0];
  const color = up ? "var(--up)" : "var(--down)";
  const id = `sg${Math.round(data[0] * 1000)}${data.length}${up ? "u" : "d"}`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${pts.join(" ")} ${width},${height}`} fill={`url(#${id})`} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="inset flex items-center justify-between gap-3 border-down/40 px-4 py-3 text-sm">
      <span className="text-down">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="rounded-md bg-panel-2 px-3 py-1 text-text hover:bg-line">
          Tekrar dene
        </button>
      )}
    </div>
  );
}

export function PanelTitle({ children, aside, hint }: { children: ReactNode; aside?: ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-text">{children}</h2>
        {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
      </div>
      {aside}
    </div>
  );
}

export function Stat({ label, value, sub, valueClass = "" }: { label: string; value: ReactNode; sub?: ReactNode; valueClass?: string }) {
  return (
    <div className="min-w-0">
      <div className="truncate text-xs text-muted">{label}</div>
      <div className={`num mt-0.5 truncate text-[15px] font-medium ${valueClass}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  );
}

export function StockLink({ code, children, className = "" }: { code: string; children?: ReactNode; className?: string }) {
  return (
    <Link href={`/hisse/${code.replace(/\.IS$/, "")}`} className={`hover:text-saffron ${className}`}>
      {children ?? code}
    </Link>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = "sm" }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-lg bg-ink/70 p-0.5 ring-1 ring-line" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md ${size === "md" ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs"} transition-colors ${value === o.value ? "bg-panel-2 text-saffron" : "text-muted hover:text-text"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Disclaimer() {
  return (
    <p className="text-xs leading-relaxed text-faint">
      Veriler Yahoo Finance kaynaklıdır ve yaklaşık 15 dakika gecikmelidir. Skorlar ve yapay zekâ yorumları bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.
    </p>
  );
}
