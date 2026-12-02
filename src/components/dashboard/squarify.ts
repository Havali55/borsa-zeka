// Basit squarified treemap (Bruls, Huizing, van Wijk 2000)
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** En kötü en-boy oranı: satırdaki en büyük ve en küçük alan, toplam alan, yerleşilen kenar */
function worst(max: number, min: number, sum: number, side: number) {
  const s2 = sum * sum, w2 = side * side;
  return Math.max((w2 * max) / s2, s2 / (w2 * min));
}

export function squarify<T>(items: T[], value: (t: T) => number, rect: Rect): { item: T; rect: Rect }[] {
  const data = items
    .map((item) => ({ item, v: Math.max(0, value(item)) }))
    .filter((d) => d.v > 0 && Number.isFinite(d.v))
    .sort((a, b) => b.v - a.v);
  const out: { item: T; rect: Rect }[] = [];
  const total = data.reduce((s, d) => s + d.v, 0);
  if (!total || rect.w <= 0 || rect.h <= 0) return out;

  const scale = (rect.w * rect.h) / total;
  const areas = data.map((d) => ({ item: d.item, a: d.v * scale }));
  let r = { ...rect };
  let i = 0;

  while (i < areas.length) {
    const side = Math.min(r.w, r.h);
    const row = [areas[i]];
    let sum = areas[i].a;
    i++;
    while (i < areas.length) {
      const next = areas[i];
      const cur = worst(row[0].a, row[row.length - 1].a, sum, side);
      const withNext = worst(row[0].a, next.a, sum + next.a, side);
      if (withNext > cur) break;
      row.push(next);
      sum += next.a;
      i++;
    }
    const last = i >= areas.length;
    if (r.w >= r.h) {
      // satırı sola dikey sütun olarak yerleştir
      const cw = last ? r.w : sum / r.h;
      let y = r.y;
      for (const c of row) {
        const h = c.a / cw;
        out.push({ item: c.item, rect: { x: r.x, y, w: cw, h } });
        y += h;
      }
      r = { x: r.x + cw, y: r.y, w: r.w - cw, h: r.h };
    } else {
      // satırı üste yatay şerit olarak yerleştir
      const rh = last ? r.h : sum / r.w;
      let x = r.x;
      for (const c of row) {
        const w = c.a / rh;
        out.push({ item: c.item, rect: { x, y: r.y, w, h: rh } });
        x += w;
      }
      r = { x: r.x, y: r.y + rh, w: r.w, h: r.h - rh };
    }
  }
  return out;
}
