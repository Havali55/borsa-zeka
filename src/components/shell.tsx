"use client";
import { Bot, BriefcaseBusiness, TerminalSquare, FlaskConical, GitCompareArrows, LayoutDashboard, Radar, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChatInput, ChatMessages, useChat } from "./chat";
import { price } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Quote } from "@/lib/types";

const NAV = [
  { href: "/", label: "Piyasa", icon: LayoutDashboard },
  { href: "/claude-code", label: "Claude Code", icon: TerminalSquare },
  { href: "/tarayici", label: "Tarayıcı", icon: Radar },
  { href: "/analist", label: "Yapay Zekâ Analist", icon: Bot },
  { href: "/portfoy", label: "Portföy", icon: BriefcaseBusiness },
  { href: "/backtest", label: "Strateji Testi", icon: FlaskConical },
  { href: "/karsilastir", label: "Karşılaştır", icon: GitCompareArrows },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea")) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-dvh">
      {/* Kenar menü */}
      <aside className="sticky top-0 hidden h-dvh w-[220px] shrink-0 flex-col border-r border-line bg-ink px-3 py-5 lg:flex">
        <Link href="/" className="mb-7 flex items-center gap-2.5 px-2">
          <Logo />
          <span className="font-display text-[19px] font-bold">Borsa Zekâ</span>
        </Link>
        <Suspense fallback={<NavLinks path="" />}>
          <NavLinksLive />
        </Suspense>
        <div className="mt-auto px-2 text-[11px] leading-relaxed text-faint">
          BIST verileri ~15 dk gecikmelidir. Yatırım tavsiyesi değildir.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst çubuk */}
        <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
            <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="Ana sayfa">
              <Logo />
            </Link>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg bg-panel px-3 text-sm text-faint ring-1 ring-line hover:text-muted"
            >
              <Search className="size-4" />
              <span className="flex-1 text-left">Hisse ara: THYAO, Aselsan…</span>
              <kbd className="hidden rounded bg-ink px-1.5 py-0.5 text-[11px] text-faint ring-1 ring-line sm:inline">Ctrl K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              <Suspense fallback={<AiLauncher path="" />}>
                <AiLauncherLive />
              </Suspense>
            </div>
          </div>
          <MacroTape />
        </header>

        <main className="flex-1 px-4 pt-5 pb-24 lg:px-6 lg:pb-10">{children}</main>

        {/* Mobil alt menü */}
        <Suspense fallback={<MobileNav path="" />}>
          <MobileNavLive />
        </Suspense>
      </div>

      {searchOpen && <CommandSearch onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

// Yol bilgisine bağlı parçalar Suspense içinde (cacheComponents: statik kabuk + dinamik vurgu)
function NavLinksLive() {
  return <NavLinks path={usePathname()} />;
}
function NavLinks({ path }: { path: string }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Ana menü">
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-panel text-text" : "text-muted hover:bg-panel/60 hover:text-text"}`}
          >
            <n.icon className={`size-[18px] ${active ? "text-saffron" : ""}`} />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNavLive() {
  return <MobileNav path={usePathname()} />;
}
function MobileNav({ path }: { path: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-ink/95 py-1.5 backdrop-blur lg:hidden" aria-label="Mobil menü">
      {NAV.slice(0, 5).map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] ${active ? "text-saffron" : "text-muted"}`}>
            <n.icon className="size-5" />
            {n.label.split(" ")[0]}
          </Link>
        );
      })}
    </nav>
  );
}

function AiLauncherLive() {
  return <AiLauncher path={usePathname()} />;
}
function AiLauncher({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const symbol = path.startsWith("/hisse/") ? decodeURIComponent(path.split("/")[2] ?? "").toUpperCase() : undefined;
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-9 items-center gap-2 rounded-lg bg-saffron px-3 text-sm font-semibold text-ink hover:brightness-110">
        <Sparkles className="size-4" />
        <span className="hidden sm:inline">{symbol ? `${symbol} için sor` : "Analiste sor"}</span>
      </button>
      <Portal>
        <AiDrawer open={open} onClose={() => setOpen(false)} symbol={symbol} />
      </Portal>
    </>
  );
}

const noop = () => () => {};
function Portal({ children }: { children: ReactNode }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? createPortal(children, document.body) : null;
}

function Logo() {
  // Terazi motifi: ortada sıfır çizgisi, sağa yatmış ibre
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
      <rect x="0.5" y="0.5" width="25" height="25" rx="7" fill="#142038" stroke="#253555" />
      <line x1="13" y1="5" x2="13" y2="21" stroke="#5d6d8a" strokeWidth="1.5" />
      <line x1="5" y1="16.5" x2="21" y2="9.5" stroke="#f2b33d" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="21" cy="9.5" r="2.4" fill="#22c3a0" />
    </svg>
  );
}

function MacroTape() {
  const { data } = useApi<{ macro: { symbol: string; short: string; quote: Quote | null }[] }>("/api/market", { refreshMs: 60_000 });
  const items = data?.macro.filter((m) => m.quote) ?? [];
  if (!items.length) return <div className="h-8 border-t border-line/60" />;
  const row = (k: string) =>
    items.map((m) => (
      <Link key={k + m.symbol} href={m.symbol.endsWith(".IS") ? `/hisse/${m.symbol.replace(".IS", "")}` : `/hisse/${encodeURIComponent(m.symbol)}`} className="flex items-center gap-2 px-4 text-xs whitespace-nowrap hover:bg-panel/60">
        <span className="text-muted">{m.short}</span>
        <span className="num text-text">{price(m.quote!.price)}</span>
        <span className={`num ${m.quote!.changePercent >= 0 ? "text-up" : "text-down"}`}>
          {m.quote!.changePercent >= 0 ? "▲" : "▼"} {Math.abs(m.quote!.changePercent).toLocaleString("tr-TR", { maximumFractionDigits: 2 })}%
        </span>
      </Link>
    ));
  return (
    <div className="relative flex h-8 items-center overflow-hidden border-t border-line/60" aria-label="Piyasa göstergeleri">
      <div className="tape flex w-max">
        {row("a")}
        {row("b")}
      </div>
    </div>
  );
}

type SearchRes = { quotes: { symbol: string; name: string; exchange: string; type: string }[] };

function CommandSearch({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [idx, setIdx] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 180);
    return () => clearTimeout(t);
  }, [q]);
  const { data, loading } = useApi<SearchRes>(debounced ? `/api/search?q=${encodeURIComponent(debounced)}` : null);
  const results = useMemo(() => (debounced ? data?.quotes ?? [] : []), [data, debounced]);

  const go = (sym: string) => {
    onClose();
    router.push(`/hisse/${encodeURIComponent(sym.replace(/\.IS$/, ""))}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div className="panel w-full max-w-lg overflow-hidden shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Hisse ara">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="size-4 text-faint" />
          <input
            ref={inputRef}
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") setIdx((i) => Math.min(i + 1, results.length - 1));
              if (e.key === "ArrowUp") setIdx((i) => Math.max(i - 1, 0));
              if (e.key === "Enter") {
                if (results[idx]) go(results[idx].symbol);
                else if (q.trim()) go(q.trim().toUpperCase());
              }
            }}
            placeholder="Kod veya şirket adı yazın"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <button onClick={onClose} aria-label="Kapat" className="text-faint hover:text-text">
            <X className="size-4" />
          </button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-1.5">
          {!debounced && <li className="px-3 py-6 text-center text-sm text-faint">BIST kodu, şirket adı ya da USDTRY=X, GC=F gibi Yahoo sembolleri</li>}
          {debounced && !loading && !results.length && <li className="px-3 py-6 text-center text-sm text-faint">Sonuç yok. Enter ile “{q.toUpperCase()}” sembolünü doğrudan açın.</li>}
          {results.map((r, i) => (
            <li key={r.symbol}>
              <button
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(r.symbol)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${i === idx ? "bg-panel-2" : ""}`}
              >
                <span className="w-20 shrink-0 font-semibold">{r.symbol.replace(/\.IS$/, "")}</span>
                <span className="flex-1 truncate text-sm text-muted">{r.name}</span>
                <span className="text-[11px] text-faint">{r.exchange}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AiDrawer({ open, onClose, symbol }: { open: boolean; onClose: () => void; symbol?: string }) {
  const chat = useChat({ symbol });
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  const suggestions = symbol
    ? [`${symbol} için teknik ve temel analiz yap`, `${symbol} için son haberler neler, fiyata etkisi ne?`, `${symbol} için hangi strateji geçmişte en iyi çalıştı?`]
    : ["Bugün piyasada neler oluyor?", "Teknik olarak en güçlü 5 hisseyi bul ve karşılaştır", "Aşırı satımdaki kaliteli hisseler hangileri?"];

  return (
    <>
      <div className={`fixed inset-0 z-40 bg-black/40 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} aria-hidden />
      <aside
        className={`fixed top-0 right-0 z-50 flex h-dvh w-full max-w-[520px] flex-col border-l border-line bg-ink shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}
        aria-hidden={!open}
        aria-label="Yapay zekâ analist paneli"
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-saffron" />
            <span className="font-display font-semibold">Analist</span>
            {symbol && <span className="rounded bg-panel px-1.5 py-0.5 text-xs text-muted">{symbol}</span>}
          </div>
          <button onClick={onClose} aria-label="Paneli kapat" className="rounded-lg p-1.5 text-faint hover:bg-panel hover:text-text">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {chat.messages.length === 0 ? (
            <div className="flex flex-col gap-2">
              <p className="mb-2 text-sm text-muted">Canlı piyasa verisi, teknik göstergeler, strateji testleri ve web haberleriyle çalışan analistiniz.</p>
              {suggestions.map((s) => (
                <button key={s} onClick={() => chat.send(s)} className="inset px-3 py-2.5 text-left text-sm hover:bg-panel-2">
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <ChatMessages messages={chat.messages} compact />
          )}
          <div ref={endRef} />
        </div>
        <div className="border-t border-line p-3">
          {open && <ChatInput onSend={chat.send} busy={chat.busy} onStop={chat.stop} onReset={chat.messages.length ? chat.reset : undefined} autoFocus />}
        </div>
      </aside>
    </>
  );
}

