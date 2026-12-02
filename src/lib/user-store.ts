// Kullanıcı verisi (portföy, izleme listesi, yatırımcı profili) — oturumlar arası kalıcı JSON dosyaları.
// Konum: BORSA_DATA_DIR veya ~/.borsa-zeka
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const DATA_DIR = process.env.BORSA_DATA_DIR || join(homedir(), ".borsa-zeka");

export interface Position {
  symbol: string;
  quantity: number;
  cost: number;
  addedAt: string;
  note?: string;
}

export interface Profile {
  risk?: "düşük" | "orta" | "yüksek";
  horizon?: "kısa" | "orta" | "uzun";
  capitalTl?: number;
  maxPositionPct?: number;
  preferences?: string;
  updatedAt?: string;
}

export interface UserData {
  portfolio: Position[];
  watchlist: string[];
  profile: Profile;
}

const FILE = join(DATA_DIR, "kullanici.json");
const EMPTY: UserData = { portfolio: [], watchlist: [], profile: {} };

export function load(): UserData {
  try {
    const d = JSON.parse(readFileSync(FILE, "utf8")) as Partial<UserData>;
    return { portfolio: d.portfolio ?? [], watchlist: d.watchlist ?? [], profile: d.profile ?? {} };
  } catch {
    return structuredClone(EMPTY);
  }
}

export function save(d: UserData) {
  mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(d, null, 2), "utf8");
  renameSync(tmp, FILE); // atomik yaz
}

export function update(fn: (d: UserData) => void): UserData {
  const d = load();
  fn(d);
  save(d);
  return d;
}
