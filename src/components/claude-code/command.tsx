"use client";
import { Check, Copy, TerminalSquare } from "lucide-react";
import { useState } from "react";

/** Claude Code komutunu kopyalanabilir çip olarak gösterir */
export function CommandChip({ cmd, label, size = "md" }: { cmd: string; label?: string; size?: "sm" | "md" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(cmd).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      title="Kopyala ve Claude Code'a yapıştır"
      className={`group inline-flex max-w-full items-center gap-2 rounded-lg bg-ink ring-1 ring-line transition-colors hover:ring-saffron/60 ${size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm"}`}
    >
      <TerminalSquare className={`${size === "sm" ? "size-3.5" : "size-4"} shrink-0 text-saffron`} />
      <code className="truncate text-text">{cmd}</code>
      {label && <span className="hidden text-faint sm:inline">{label}</span>}
      {copied ? <Check className="size-3.5 shrink-0 text-up" /> : <Copy className="size-3.5 shrink-0 text-faint group-hover:text-muted" />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Kopyalandı" : ""}
      </span>
    </button>
  );
}
