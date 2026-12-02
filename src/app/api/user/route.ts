// Kullanıcı verisi: Claude Code eklentisi (MCP) ile AYNI dosyayı paylaşır (~/.borsa-zeka/kullanici.json).
// Claude Code'da "100 THYAO aldım" denince web portföyü de güncellenir; tersi de geçerli.
import { connection } from "next/server";
import { z } from "zod";
import { load, update } from "@/lib/user-store";
import { fail, ok } from "../_util";

const Pos = z.object({
  symbol: z.string().regex(/^[A-Z0-9.=^-]{2,15}$/),
  quantity: z.number().positive().max(1e9),
  cost: z.number().positive().max(1e9),
  addedAt: z.string().optional(),
  note: z.string().max(200).optional(),
});
const Body = z.object({
  portfolio: z.array(Pos).max(200).optional(),
  watchlist: z.array(z.string().regex(/^[A-Z0-9.=^-]{2,15}$/)).max(300).optional(),
});

export async function GET() {
  await connection();
  try {
    return ok(load());
  } catch (e) {
    return fail(e);
  }
}

export async function PUT(req: Request) {
  try {
    const b = Body.parse(await req.json());
    const d = update((u) => {
      if (b.portfolio) u.portfolio = b.portfolio.map((p) => ({ ...p, addedAt: p.addedAt ?? new Date().toISOString() }));
      if (b.watchlist) u.watchlist = [...new Set(b.watchlist)];
    });
    return ok(d);
  } catch (e) {
    return fail(e, 400);
  }
}
