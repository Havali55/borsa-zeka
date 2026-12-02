import type { NextRequest } from "next/server";
import { STOCKS } from "@/lib/universe";
import { search } from "@/lib/yahoo";
import { fail, ok } from "../_util";

const norm = (s: string) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
    if (!q) return ok({ quotes: [], news: [] });
    const nq = norm(q);
    const local = STOCKS.filter((s) => norm(s.code).startsWith(nq) || norm(s.name).includes(nq))
      .slice(0, 8)
      .map((s) => ({ symbol: `${s.code}.IS`, name: s.name, exchange: "BIST", type: "EQUITY" }));
    const remote = await search(q).catch(() => ({ quotes: [], news: [] }));
    const seen = new Set(local.map((x) => x.symbol));
    return ok(
      { quotes: [...local, ...remote.quotes.filter((x) => !seen.has(x.symbol))].slice(0, 10), news: remote.news },
      300,
    );
  } catch (e) {
    return fail(e);
  }
}
