import type { NextRequest } from "next/server";
import { resolveSymbol } from "@/lib/agent-tools";
import { getFundamentals } from "@/lib/yahoo";
import { fail, ok } from "../../_util";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/fundamentals/[symbol]">) {
  try {
    const { symbol } = await ctx.params;
    return ok(await getFundamentals(await resolveSymbol(decodeURIComponent(symbol))), 3600);
  } catch (e) {
    return fail(e, 404);
  }
}
