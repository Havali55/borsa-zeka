"use client";
// Kullanıcı verisi (izleme listesi, portföy) — kaynak: /api/user (Claude Code eklentisiyle ortak dosya).
// Sunucuya ulaşılamazsa localStorage'a düşer. Arayüz: useSyncExternalStore.
import { useCallback, useSyncExternalStore } from "react";

export interface Position {
  symbol: string; // kod: BIST (THYAO) ya da ABD (AAPL, evren dışıysa SOFI.US); bkz. universe.codeOf
  quantity: number;
  cost: number; // birim maliyet
  addedAt?: string;
  note?: string;
}

interface Data {
  portfolio: Position[];
  watchlist: string[];
}

const LS = "bz:user";
const EMPTY: Data = { portfolio: [], watchlist: [] };
let state: Data = EMPTY;
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readLocal(): Data | null {
  try {
    const raw = localStorage.getItem(LS);
    if (raw) return JSON.parse(raw);
    // eski sürüm anahtarlarından taşı
    const wl = localStorage.getItem("bz:watchlist"), pf = localStorage.getItem("bz:portfolio");
    if (wl || pf) return { watchlist: wl ? JSON.parse(wl) : [], portfolio: pf ? JSON.parse(pf) : [] };
  } catch {}
  return null;
}

function ensureLoaded() {
  if (loaded || loading || typeof window === "undefined") return;
  loading = fetch("/api/user", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(async (d: Data) => {
      const local = readLocal();
      // İlk kez: sunucu boş, tarayıcıda eski veri varsa sunucuya taşı
      if (!d.portfolio.length && !d.watchlist.length && local && (local.portfolio.length || local.watchlist.length)) {
        state = local;
        await push(local);
      } else state = { portfolio: d.portfolio ?? [], watchlist: d.watchlist ?? [] };
    })
    .catch(() => {
      state = readLocal() ?? { portfolio: [], watchlist: ["THYAO", "ASELS", "TUPRS", "BIMAS", "KCHOL", "GARAN"] };
    })
    .finally(() => {
      loaded = true;
      loading = null;
      emit();
    });
}

async function push(d: Partial<Data>) {
  try {
    localStorage.setItem(LS, JSON.stringify(state));
  } catch {}
  await fetch("/api/user", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).catch(() => {});
}

function set(next: Data, changed: Partial<Data>) {
  state = next;
  emit();
  void push(changed);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  ensureLoaded();
  // Claude Code'da yapılan değişiklikleri sekmeye dönünce al
  const onFocus = () => {
    if (document.visibilityState !== "visible") return;
    loaded = false;
    ensureLoaded();
  };
  document.addEventListener("visibilitychange", onFocus);
  return () => {
    listeners.delete(cb);
    document.removeEventListener("visibilitychange", onFocus);
  };
}

const getState = () => state;
const getServer = () => EMPTY;

export function useWatchlist() {
  const list = useSyncExternalStore(subscribe, () => getState().watchlist, () => getServer().watchlist);
  const toggle = useCallback((code: string) => {
    const cur = state.watchlist;
    const watchlist = cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code];
    set({ ...state, watchlist }, { watchlist });
  }, []);
  const has = useCallback((code: string) => list.includes(code), [list]);
  return { list, toggle, has };
}

export function usePortfolio() {
  const positions = useSyncExternalStore(subscribe, () => getState().portfolio, () => getServer().portfolio);
  const add = useCallback((p: Omit<Position, "addedAt">) => {
    const cur = state.portfolio;
    const ex = cur.find((x) => x.symbol === p.symbol);
    const portfolio = ex
      ? cur.map((x) => (x.symbol === p.symbol ? { ...x, quantity: x.quantity + p.quantity, cost: (x.cost * x.quantity + p.cost * p.quantity) / (x.quantity + p.quantity) } : x))
      : [...cur, { ...p, addedAt: new Date().toISOString() }];
    set({ ...state, portfolio }, { portfolio });
  }, []);
  const remove = useCallback((symbol: string) => {
    const portfolio = state.portfolio.filter((x) => x.symbol !== symbol);
    set({ ...state, portfolio }, { portfolio });
  }, []);
  const update = useCallback((symbol: string, patch: Partial<Position>) => {
    const portfolio = state.portfolio.map((x) => (x.symbol === symbol ? { ...x, ...patch } : x));
    set({ ...state, portfolio }, { portfolio });
  }, []);
  return { positions, add, remove, update };
}
