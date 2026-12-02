import type { NextRequest } from "next/server";
import { getQuotes } from "@/lib/yahoo";
import { yahoo } from "@/lib/universe";
import { fail, ok } from "../_util";

export async function GET(req: NextRequest) {
  try {
    const symbols = (req.nextUrl.searchParams.get("symbols") ?? "").split(",").filter(Boolean).slice(0, 200).map(yahoo);
    return ok(await getQuotes(symbols), 15);
  } catch (e) {
    return fail(e);
  }
}
