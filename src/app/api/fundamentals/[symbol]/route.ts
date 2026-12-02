import type { NextRequest } from "next/server";
import { yahoo } from "@/lib/universe";
import { getFundamentals } from "@/lib/yahoo";
import { fail, ok } from "../../_util";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/fundamentals/[symbol]">) {
  try {
    const { symbol } = await ctx.params;
    return ok(await getFundamentals(yahoo(decodeURIComponent(symbol).toUpperCase())), 3600);
  } catch (e) {
    return fail(e, 404);
  }
}
