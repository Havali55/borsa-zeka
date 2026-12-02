"use client";
import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * Küçük SWR benzeri veri katmanı: URL başına paylaşılan önbellek, istek tekilleştirme,
 * isteğe bağlı periyodik yenileme. Aynı URL'yi kullanan tüm bileşenler tek isteği paylaşır.
 */
interface Entry {
  data?: unknown;
  error: string | null;
  at: number; // son başarılı yükleme
  inflight: Promise<void> | null;
  v: number; // sürüm (snapshot kimliği)
}
interface Snap {
  data?: unknown;
  error: string | null;
  loading: boolean;
}

const entries = new Map<string, Entry>();
const snaps = new Map<string, { v: number; snap: Snap }>();
const listeners = new Map<string, Set<() => void>>();
const EMPTY: Snap = { data: undefined, error: null, loading: false };

function entry(url: string): Entry {
  let e = entries.get(url);
  if (!e) entries.set(url, (e = { error: null, at: 0, inflight: null, v: 0 }));
  return e;
}

function emit(url: string) {
  const e = entry(url);
  e.v++;
  listeners.get(url)?.forEach((l) => l());
}

function load(url: string, force = false, staleMs = 20_000) {
  const e = entry(url);
  if (e.inflight) return e.inflight;
  if (!force && e.at && Date.now() - e.at < staleMs) return Promise.resolve();
  e.inflight = fetch(url)
    .then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error ?? `Sunucu hatası (${r.status})`);
      e.data = j;
      e.error = null;
      e.at = Date.now();
    })
    .catch((err: Error) => {
      e.error = err.message || "Bağlantı hatası";
    })
    .finally(() => {
      e.inflight = null;
      emit(url);
    });
  emit(url);
  return e.inflight;
}

function snapshot(url: string | null): Snap {
  if (!url) return EMPTY;
  const e = entry(url);
  const s = snaps.get(url);
  if (s && s.v === e.v) return s.snap;
  const snap = { data: e.data, error: e.error, loading: !!e.inflight || (!e.at && !e.error) };
  snaps.set(url, { v: e.v, snap });
  return snap;
}

export function useApi<T>(url: string | null, opts: { refreshMs?: number; staleMs?: number } = {}) {
  const { refreshMs = 0, staleMs = 20_000 } = opts;

  const subscribe = useCallback(
    (cb: () => void) => {
      if (!url) return () => {};
      let set = listeners.get(url);
      if (!set) listeners.set(url, (set = new Set()));
      set.add(cb);
      return () => set!.delete(cb);
    },
    [url],
  );
  const snap = useSyncExternalStore(subscribe, () => snapshot(url), () => EMPTY);

  useEffect(() => {
    if (url) load(url, false, staleMs);
  }, [url, staleMs]);

  useEffect(() => {
    if (!refreshMs || !url) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load(url, true);
    }, refreshMs);
    return () => clearInterval(id);
  }, [refreshMs, url]);

  const reload = useCallback(() => {
    if (url) load(url, true);
  }, [url]);

  return { data: snap.data as T | undefined, error: snap.error, loading: snap.loading, reload };
}
