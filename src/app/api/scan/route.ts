import { connection, type NextRequest } from "next/server";
import { scan } from "@/lib/scanner";
import { fail, ok } from "../_util";

export const maxDuration = 120;

export async function GET(req: NextRequest) {
  await connection();
  try {
    const u = req.nextUrl.searchParams.get("universe") === "bist30" ? "bist30" : "all";
    const r = await scan(u);
    return ok({ at: r.at, rows: r.rows }, 60);
  } catch (e) {
    return fail(e);
  }
}
