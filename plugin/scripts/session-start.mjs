// SessionStart kancası: oturum başında kısa piyasa ve kullanıcı bağlamı ekler (bilgi, talimat değil).
import { marketState, readUser, snapshot, tr } from "./market.mjs";

const lines = [];
try {
  const now = new Date();
  const date = now.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  lines.push(`Borsa Zekâ eklentisi yüklü (borsa MCP araçları ve /borsa:* komutları). Şu an ${date} TSİ; BIST ${marketState(now)}.`);

  const snap = await snapshot({ maxAgeMs: 5 * 60_000, timeoutMs: 3000 });
  if (snap?.items?.length) {
    lines.push(
      "Piyasa (≈15 dk gecikmeli): " +
        snap.items.map((x) => `${x.k} ${tr(x.price, x.price > 1000 ? 0 : 2)} (${x.chg >= 0 ? "+" : ""}${tr(x.chg)}%)`).join(", ") +
        ".",
    );
  }

  const u = readUser();
  const p = u.profile ?? {};
  if (Object.keys(p).length) {
    lines.push(
      `Kullanıcının yatırımcı profili: risk ${p.risk ?? "?"}, vade ${p.horizon ?? "?"}` +
        (p.capitalTl ? `, sermaye ~${tr(p.capitalTl, 0)} TL` : "") +
        (p.maxPositionPct ? `, tek pozisyon üst sınırı %${p.maxPositionPct}` : "") +
        (p.preferences ? `, tercihler: ${p.preferences}` : "") +
        ".",
    );
  }
  if (u.portfolio?.length) lines.push(`Kayıtlı portföy: ${u.portfolio.map((x) => `${x.symbol}×${x.quantity}`).join(", ")}.`);
  if (u.watchlist?.length) lines.push(`İzleme listesi: ${u.watchlist.join(", ")}.`);
} catch {
  // kanca asla oturumu engellememeli
}

process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lines.join("\n") } }));
