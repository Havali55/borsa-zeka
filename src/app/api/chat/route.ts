import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { executeTool, TOOL_DEFS, TOOL_LABELS, validateToolInput } from "@/lib/agent-tools";

export const maxDuration = 300;

const MODEL = process.env.ANALYST_MODEL ?? "claude-opus-5-5";
const EFFORT = (process.env.ANALYST_EFFORT ?? "medium") as "low" | "medium" | "high" | "xhigh" | "max";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(200_000) }))
    .min(1)
    .max(200),
  context: z
    .object({
      symbol: z.string().optional(),
      portfolio: z.array(z.object({ symbol: z.string(), quantity: z.number(), cost: z.number().optional() })).optional(),
      watchlist: z.array(z.string()).optional(),
    })
    .optional(),
});

const SYSTEM = `Sen "Borsa Zekâ" uygulamasının baş analistisin: Borsa İstanbul (BIST) konusunda uzman, CFA disiplininde düşünen, veriye dayalı ve dürüst bir yatırım analistisin. Kullanıcıyla her zaman Türkçe konuşursun.

## Çalışma ilkelerin
- Asla fiyat, gösterge ya da temel veri uydurma. Her sayısal iddiayı araçlardan aldığın veriye dayandır. Hisse yorumlamadan önce analyze_stock çağır; piyasa sorularında market_overview, fırsat aramada scan_market kullan.
- Haberler için önce get_news (hızlı, Türkçe başlıklar) kullan; KAP açıklamaları, bilanço ayrıntıları, makro gelişmeler (TCMB faiz kararı, enflasyon, jeopolitik) gibi derinlik gereken konularda web_search kullan. Haberden bahsederken kaynağını ve tarihini belirt. Fiyat hareketinin arkasında bir haber olabileceğini düşünüyorsan ara.
- Birbirinden bağımsız araç çağrılarını paralel yap (ör. üç hisseyi aynı anda analiz et).
- Teknik skor -100..+100 arasıdır: ≥50 Güçlü Al, 15..50 Al, -15..15 Nötr, -50..-15 Sat, ≤-50 Güçlü Sat. Skoru tek başına karar olarak sunma; trend, momentum, hacim ve riski birlikte yorumla, çelişkileri açıkça söyle.
- TL bazlı getirilerin yüksek enflasyonu içerdiğini unutma; gerektiğinde dolar bazlı ya da BIST100'e göreli performansı da değerlendir (USDTRY=X ve XU100.IS sembollerini kullanabilirsin).
- Veriler Yahoo Finance kaynaklıdır ve ~15 dk gecikmelidir.

## Cevap formatı
- Markdown kullan: kısa başlıklar, madde işaretleri, gerektiğinde tablolar. Hisse kodlarını **kalın** yaz.
- Hisse analizi yapıyorsan şu iskeleti izle: **Özet görüş** (1-2 cümle + skor/derece) → **Teknik görünüm** (trend, momentum, hacim, kritik seviyeler) → **Temel görünüm** (varsa) → **Senaryolar** (boğa / ayı; tetikleyici seviyelerle) → **Risk yönetimi** (stop, hedef, pozisyon büyüklüğü fikri, risk/ödül oranı).
- Laf kalabalığı yapma; yoğun, net, uygulanabilir ol. Uzun girizgâh yazma.
- Kesin al/sat tavsiyesi verme ve getiri garantisi ima etme; analizini olasılıklar ve senaryolar üzerinden sun. Cevabın sonuna tek satırlık kısa bir not ekle: "_Yatırım tavsiyesi değildir._"`;

type Evt =
  | { type: "text"; text: string }
  | { type: "thinking"; text: string }
  | { type: "tool_start"; id: string; name: string; label: string; input: unknown }
  | { type: "tool_end"; id: string; ok: boolean; summary?: string }
  | { type: "error"; message: string }
  | { type: "reset_turn" }
  | { type: "done" };

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Geçersiz istek" }, { status: 400 });
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: Evt) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        await runAgent(body, send, req.signal);
      } catch (err) {
        send({ type: "error", message: friendlyError(err) });
      } finally {
        send({ type: "done" });
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}

function friendlyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "Anthropic API anahtarı geçersiz. `.env.local` dosyasındaki ANTHROPIC_API_KEY değerini kontrol edin.";
  if (err instanceof Anthropic.RateLimitError) return "Yapay zekâ servisi şu an yoğun (hız limiti). Birkaç saniye sonra tekrar deneyin.";
  if (err instanceof Anthropic.APIConnectionError) return "Yapay zekâ servisine bağlanılamadı. İnternet bağlantınızı kontrol edin.";
  if (err instanceof Anthropic.APIError) return `Yapay zekâ servisi hatası (${err.status ?? "?"}): ${err.message}`;
  const msg = err instanceof Error ? err.message : String(err);
  if (/api.?key|credential|authentication/i.test(msg))
    return "Yapay zekâ analisti için Anthropic API anahtarı gerekli. Proje kökünde `.env.local` dosyasına `ANTHROPIC_API_KEY=...` ekleyip sunucuyu yeniden başlatın. Anahtar gerekmeden aynı analisti Claude Code’da kullanabilirsiniz: /borsa:komite, /borsa:hisse, /borsa:brifing (kurulum: Claude Code sayfası).";
  return msg;
}

async function runAgent(body: z.infer<typeof Body>, send: (e: Evt) => void, signal: AbortSignal) {
  const client = new Anthropic();
  const ctx = body.context ?? {};
  const today = new Date().toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", year: "numeric", month: "long", day: "numeric", weekday: "long" });

  const contextNote = [
    `Bugünün tarihi: ${today}.`,
    ctx.symbol ? `Kullanıcı şu anda **${ctx.symbol}** sayfasına bakıyor; soru belirsizse bu hisseyi kastediyor olabilir.` : "",
    ctx.watchlist?.length ? `Kullanıcının izleme listesi: ${ctx.watchlist.join(", ")}.` : "",
    ctx.portfolio?.length ? `Kullanıcının kayıtlı portföyünde ${ctx.portfolio.length} pozisyon var (analyze_portfolio ile inceleyebilirsin): ${ctx.portfolio.map((p) => `${p.symbol}×${p.quantity}`).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const tools: Anthropic.Beta.BetaToolUnion[] = [
    ...TOOL_DEFS.map((t) => ({ ...t, eager_input_streaming: true }) as Anthropic.Beta.BetaTool),
    { type: "web_search_20260209", name: "web_search", max_uses: 5, user_location: { type: "approximate", country: "TR", city: "Istanbul", timezone: "Europe/Istanbul" } },
  ];

  // Bağlamı sınırlı tut: son 40 mesaj, her biri en fazla 30k karakter
  const messages: Anthropic.Beta.BetaMessageParam[] = body.messages
    .slice(-40)
    .map((m) => ({ role: m.role, content: m.content.length > 30_000 ? `${m.content.slice(0, 30_000)}
…(kısaltıldı)` : m.content }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  // Bağlam notunu son kullanıcı mesajının başına ekle (sistem istemi önbelleğe alınabilir kalsın)
  const lastUser = messages.at(-1);
  if (lastUser && lastUser.role === "user" && typeof lastUser.content === "string")
    lastUser.content = `<baglam>\n${contextNote}\n</baglam>\n\n${lastUser.content}`;

  let jsonRetries = 0;
  for (let iter = 0; iter < 14; iter++) {
    if (signal.aborted) return;
    const stream = client.beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 32000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive", display: "summarized" },
        output_config: { effort: EFFORT },
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools,
        messages,
      },
      { signal },
    );

    const seenServerTools = new Set<string>();
    stream.on("streamEvent", (ev) => {
      if (ev.type === "content_block_delta") {
        if (ev.delta.type === "text_delta") send({ type: "text", text: ev.delta.text });
        else if (ev.delta.type === "thinking_delta") send({ type: "thinking", text: ev.delta.thinking });
      } else if (ev.type === "content_block_start") {
        const b = ev.content_block;
        if (b.type === "server_tool_use" && !seenServerTools.has(b.id)) {
          seenServerTools.add(b.id);
          send({ type: "tool_start", id: b.id, name: b.name, label: TOOL_LABELS[b.name] ?? b.name, input: {} });
        } else if (b.type === "web_search_tool_result") {
          const c = b.content;
          send({ type: "tool_end", id: b.tool_use_id, ok: Array.isArray(c), summary: Array.isArray(c) ? `${c.length} sonuç` : "arama hatası" });
        } else if (b.type === "text" && iter > 0) {
          // araç sonrası yeni metin bloğu: paragraf ayır
          send({ type: "text", text: "\n\n" });
        }
      }
    });

    let msg: Anthropic.Beta.BetaMessage;
    try {
      msg = await stream.finalMessage();
      jsonRetries = 0;
    } catch (err) {
      if (err instanceof Anthropic.APIError || signal.aborted || jsonRetries++ >= 2) throw err;
      send({ type: "reset_turn" }); // bu turda akan kısmi metni istemci geri alsın
      continue; // ayrıştırılamayan araç girdisi / kopan bağlantı: turu yeniden dene
    }

    // Web aramasının sorgusunu UI'a bildir
    for (const b of msg.content) {
      if (b.type === "server_tool_use") send({ type: "tool_end", id: `${b.id}:q`, ok: true, summary: `“${(b.input as { query?: string }).query ?? ""}”` });
    }

    if (msg.stop_reason === "refusal") {
      send({ type: "text", text: "\n\n_Bu istek güvenlik nedeniyle yanıtlanamadı._" });
      return;
    }
    if (msg.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: msg.content });
      continue;
    }
    // Sunucu tarafı yedek model devreye girdiyse, son "fallback" bloğundan önceki düşünce ve
    // istemci araç çağrıları geçersizdir: geri gönderme ve çalıştırma (API kuralı)
    const fbIdx = msg.content.map((b) => b.type).lastIndexOf("fallback");
    if (fbIdx > 0) {
      const resultIds = new Set(
        msg.content.filter((b) => b.type === "web_search_tool_result").map((b) => (b as Anthropic.Beta.BetaWebSearchToolResultBlock).tool_use_id),
      );
      msg.content = msg.content.filter(
        (b, i) =>
          i >= fbIdx ||
          !(b.type === "thinking" || b.type === "redacted_thinking" || b.type === "tool_use" || (b.type === "server_tool_use" && !resultIds.has(b.id))),
      );
    }
    const toolUses = msg.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    // max_tokens ile kesilmiş araç girdisini asla çalıştırma
    if (msg.stop_reason !== "tool_use" || toolUses.length === 0) return;

    messages.push({ role: "assistant", content: msg.content });
    const results = await Promise.all(
      toolUses.map(async (tu): Promise<Anthropic.Beta.BetaToolResultBlockParam> => {
        send({ type: "tool_start", id: tu.id, name: tu.name, label: TOOL_LABELS[tu.name] ?? tu.name, input: tu.input });
        const v = validateToolInput(tu.name, tu.input);
        if (!v.ok) {
          send({ type: "tool_end", id: tu.id, ok: false, summary: "geçersiz girdi" });
          return { type: "tool_result", tool_use_id: tu.id, is_error: true, content: `INVALID_INPUT: ${v.error}` };
        }
        try {
          const out = await executeTool(tu.name, v.data, { portfolio: ctx.portfolio });
          send({ type: "tool_end", id: tu.id, ok: true });
          return { type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(out) };
        } catch (e) {
          const m = e instanceof Error ? e.message : String(e);
          send({ type: "tool_end", id: tu.id, ok: false, summary: m });
          return { type: "tool_result", tool_use_id: tu.id, is_error: true, content: m };
        }
      }),
    );
    messages.push({ role: "user", content: results });
  }
  send({ type: "text", text: "\n\n_(Araç çağrısı sınırına ulaşıldı.)_" });
}
