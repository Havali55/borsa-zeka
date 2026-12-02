import type { NextRequest } from "next/server";
import { getQuotes } from "@/lib/yahoo";
import { resolveSymbol } from "@/lib/agent-tools";
import { fail, ok } from "../_util";

export async function GET(req: NextRequest) {
  try {
    const inputs = (req.nextUrl.searchParams.get("symbols") ?? "").split(",").filter(Boolean).slice(0, 200);
    // Evren dışı kodlar canlı kotasyonla doğrulanır (BIST'te yoksa ABD: SOFI → SOFI)
    const symbols = await Promise.all(inputs.map((s) => resolveSymbol(s)));
    return ok(await getQuotes(symbols), 15);
  } catch (e) {
    return fail(e);
  }
}
