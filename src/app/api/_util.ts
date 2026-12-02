import { NextResponse } from "next/server";

export function ok(data: unknown, maxAge = 0) {
  return NextResponse.json(data, {
    headers: maxAge ? { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 4}` } : {},
  });
}

export function fail(e: unknown, status = 500) {
  const message = e instanceof Error ? e.message : String(e);
  return NextResponse.json({ error: message }, { status });
}
