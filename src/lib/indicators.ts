// Teknik göstergeler — saf fonksiyonlar. Dizi uzunluğu girdiyle aynı, yetersiz veri = null.
import type { Candle } from "./types";

export type Series = (number | null)[];

export function sma(v: number[], n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i];
    if (i >= n) sum -= v[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

export function ema(v: number[], n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  if (v.length < n) return out;
  const k = 2 / (n + 1);
  let prev = v.slice(0, n).reduce((a, b) => a + b, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < v.length; i++) {
    prev = v[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** null'ları atlayarak EMA (MACD sinyal hattı için) */
function emaSparse(v: Series, n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  const start = v.findIndex((x) => x != null);
  if (start < 0) return out;
  const dense = v.slice(start).map((x) => x ?? 0);
  const e = ema(dense, n);
  for (let i = 0; i < e.length; i++) out[start + i] = e[i];
  return out;
}

/** Wilder yumuşatması (RMA) */
function rma(v: number[], n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  if (v.length < n) return out;
  let prev = v.slice(0, n).reduce((a, b) => a + b, 0) / n;
  out[n - 1] = prev;
  for (let i = n; i < v.length; i++) {
    prev = (prev * (n - 1) + v[i]) / n;
    out[i] = prev;
  }
  return out;
}

export function rsi(close: number[], n = 14): Series {
  const out: Series = new Array(close.length).fill(null);
  if (close.length <= n) return out;
  const gains: number[] = [], losses: number[] = [];
  for (let i = 1; i < close.length; i++) {
    const d = close[i] - close[i - 1];
    gains.push(Math.max(d, 0));
    losses.push(Math.max(-d, 0));
  }
  const ag = rma(gains, n), al = rma(losses, n);
  for (let i = 0; i < gains.length; i++) {
    const g = ag[i], l = al[i];
    if (g == null || l == null) continue;
    out[i + 1] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  return out;
}

export function macd(close: number[], fast = 12, slow = 26, signal = 9) {
  const ef = ema(close, fast), es = ema(close, slow);
  const line: Series = close.map((_, i) => (ef[i] != null && es[i] != null ? ef[i]! - es[i]! : null));
  const sig = emaSparse(line, signal);
  const hist: Series = line.map((x, i) => (x != null && sig[i] != null ? x - sig[i]! : null));
  return { line, signal: sig, hist };
}

export function stdev(v: number[], n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  for (let i = n - 1; i < v.length; i++) {
    let s = 0, s2 = 0;
    for (let j = i - n + 1; j <= i; j++) {
      s += v[j];
      s2 += v[j] * v[j];
    }
    const m = s / n;
    out[i] = Math.sqrt(Math.max(s2 / n - m * m, 0));
  }
  return out;
}

export function bollinger(close: number[], n = 20, k = 2) {
  const mid = sma(close, n), sd = stdev(close, n);
  const upper: Series = mid.map((m, i) => (m != null && sd[i] != null ? m + k * sd[i]! : null));
  const lower: Series = mid.map((m, i) => (m != null && sd[i] != null ? m - k * sd[i]! : null));
  return { upper, middle: mid, lower };
}

export function trueRange(c: Candle[]): number[] {
  return c.map((x, i) =>
    i === 0 ? x.high - x.low : Math.max(x.high - x.low, Math.abs(x.high - c[i - 1].close), Math.abs(x.low - c[i - 1].close)),
  );
}

export function atr(c: Candle[], n = 14): Series {
  return rma(trueRange(c), n);
}

export function stochastic(c: Candle[], kN = 14, dN = 3, smooth = 3) {
  const raw: Series = c.map((_, i) => {
    if (i < kN - 1) return null;
    let hh = -Infinity, ll = Infinity;
    for (let j = i - kN + 1; j <= i; j++) {
      hh = Math.max(hh, c[j].high);
      ll = Math.min(ll, c[j].low);
    }
    return hh === ll ? 50 : ((c[i].close - ll) / (hh - ll)) * 100;
  });
  const k = smaSparse(raw, smooth);
  const d = smaSparse(k, dN);
  return { k, d };
}

function smaSparse(v: Series, n: number): Series {
  const out: Series = new Array(v.length).fill(null);
  for (let i = 0; i < v.length; i++) {
    if (i < n - 1) continue;
    let s = 0, ok = true;
    for (let j = i - n + 1; j <= i; j++) {
      if (v[j] == null) { ok = false; break; }
      s += v[j]!;
    }
    if (ok) out[i] = s / n;
  }
  return out;
}

export function adx(c: Candle[], n = 14) {
  const len = c.length;
  const plusDM: number[] = [], minusDM: number[] = [];
  for (let i = 1; i < len; i++) {
    const up = c[i].high - c[i - 1].high, dn = c[i - 1].low - c[i].low;
    plusDM.push(up > dn && up > 0 ? up : 0);
    minusDM.push(dn > up && dn > 0 ? dn : 0);
  }
  const tr = trueRange(c).slice(1);
  const atrS = rma(tr, n), pS = rma(plusDM, n), mS = rma(minusDM, n);
  const plusDI: Series = new Array(len).fill(null), minusDI: Series = new Array(len).fill(null);
  const dx: number[] = [];
  const dxIdx: number[] = [];
  for (let i = 0; i < tr.length; i++) {
    if (atrS[i] == null || !atrS[i]) continue;
    const p = (100 * pS[i]!) / atrS[i]!, m = (100 * mS[i]!) / atrS[i]!;
    plusDI[i + 1] = p;
    minusDI[i + 1] = m;
    dx.push(p + m === 0 ? 0 : (100 * Math.abs(p - m)) / (p + m));
    dxIdx.push(i + 1);
  }
  const adxS = rma(dx, n);
  const adxOut: Series = new Array(len).fill(null);
  adxS.forEach((v, j) => { if (v != null) adxOut[dxIdx[j]] = v; });
  return { adx: adxOut, plusDI, minusDI };
}

export function obv(c: Candle[]): number[] {
  const out: number[] = [];
  let v = 0;
  for (let i = 0; i < c.length; i++) {
    if (i > 0) {
      if (c[i].close > c[i - 1].close) v += c[i].volume;
      else if (c[i].close < c[i - 1].close) v -= c[i].volume;
    }
    out.push(v);
  }
  return out;
}

export function mfi(c: Candle[], n = 14): Series {
  const out: Series = new Array(c.length).fill(null);
  const tp = c.map((x) => (x.high + x.low + x.close) / 3);
  for (let i = n; i < c.length; i++) {
    let pos = 0, neg = 0;
    for (let j = i - n + 1; j <= i; j++) {
      const f = tp[j] * c[j].volume;
      if (tp[j] > tp[j - 1]) pos += f;
      else if (tp[j] < tp[j - 1]) neg += f;
    }
    out[i] = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
  }
  return out;
}

export function cci(c: Candle[], n = 20): Series {
  const tp = c.map((x) => (x.high + x.low + x.close) / 3);
  const m = sma(tp, n);
  return tp.map((t, i) => {
    if (m[i] == null) return null;
    let md = 0;
    for (let j = i - n + 1; j <= i; j++) md += Math.abs(tp[j] - m[i]!);
    md /= n;
    return md === 0 ? 0 : (t - m[i]!) / (0.015 * md);
  });
}

export function williamsR(c: Candle[], n = 14): Series {
  return c.map((x, i) => {
    if (i < n - 1) return null;
    let hh = -Infinity, ll = Infinity;
    for (let j = i - n + 1; j <= i; j++) {
      hh = Math.max(hh, c[j].high);
      ll = Math.min(ll, c[j].low);
    }
    return hh === ll ? -50 : ((hh - x.close) / (hh - ll)) * -100;
  });
}

/** Supertrend (ATR çarpanlı) — trend yönü: 1 yukarı, -1 aşağı */
export function supertrend(c: Candle[], n = 10, mult = 3) {
  const a = atr(c, n);
  const line: Series = new Array(c.length).fill(null);
  const dir: (1 | -1 | null)[] = new Array(c.length).fill(null);
  let upperPrev = 0, lowerPrev = 0, d: 1 | -1 = 1;
  for (let i = 0; i < c.length; i++) {
    if (a[i] == null) continue;
    const hl2 = (c[i].high + c[i].low) / 2;
    let upper = hl2 + mult * a[i]!, lower = hl2 - mult * a[i]!;
    if (line[i - 1] != null) {
      upper = upper < upperPrev || c[i - 1].close > upperPrev ? upper : upperPrev;
      lower = lower > lowerPrev || c[i - 1].close < lowerPrev ? lower : lowerPrev;
      if (d === 1 && c[i].close < lower) d = -1;
      else if (d === -1 && c[i].close > upper) d = 1;
    }
    line[i] = d === 1 ? lower : upper;
    dir[i] = d;
    upperPrev = upper;
    lowerPrev = lower;
  }
  return { line, dir };
}

export const last = (s: Series): number | null => {
  for (let i = s.length - 1; i >= 0; i--) if (s[i] != null) return s[i]!;
  return null;
};
export const at = (s: Series, back: number): number | null => {
  const i = s.length - 1 - back;
  return i >= 0 ? s[i] ?? null : null;
};

/** Pivot tabanlı destek/direnç kümeleme */
export function supportResistance(c: Candle[], lookback = 250, win = 5) {
  const data = c.slice(-lookback);
  const pivots: { price: number; type: "H" | "L" }[] = [];
  for (let i = win; i < data.length - win; i++) {
    let isH = true, isL = true;
    for (let j = i - win; j <= i + win; j++) {
      if (data[j].high > data[i].high) isH = false;
      if (data[j].low < data[i].low) isL = false;
    }
    if (isH) pivots.push({ price: data[i].high, type: "H" });
    if (isL) pivots.push({ price: data[i].low, type: "L" });
  }
  const price = data.at(-1)?.close ?? 0;
  const tol = price * 0.015;
  const clusters: { price: number; count: number }[] = [];
  for (const p of pivots.sort((a, b) => a.price - b.price)) {
    const cl = clusters.find((x) => Math.abs(x.price - p.price) <= tol);
    if (cl) {
      cl.price = (cl.price * cl.count + p.price) / (cl.count + 1);
      cl.count++;
    } else clusters.push({ price: p.price, count: 1 });
  }
  const below = clusters.filter((x) => x.price < price).sort((a, b) => b.price - a.price).slice(0, 3);
  const above = clusters.filter((x) => x.price >= price).sort((a, b) => a.price - b.price).slice(0, 3);
  return [
    ...above.map((x) => ({ price: x.price, kind: "direnç" as const, strength: x.count })),
    ...below.map((x) => ({ price: x.price, kind: "destek" as const, strength: x.count })),
  ];
}

export function dailyReturns(close: number[]): number[] {
  const r: number[] = [];
  for (let i = 1; i < close.length; i++) r.push(close[i] / close[i - 1] - 1);
  return r;
}

export function maxDrawdown(values: number[]): number {
  let peak = -Infinity, mdd = 0;
  for (const v of values) {
    peak = Math.max(peak, v);
    mdd = Math.min(mdd, v / peak - 1);
  }
  return mdd;
}

export const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
export const std = (v: number[]) => {
  if (v.length < 2) return 0;
  const m = mean(v);
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
};
