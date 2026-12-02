// Borsa Zekâ MCP sunucusu fabrikası — yerel (stdio, Claude Code/Desktop) ve uzak (HTTP, claude.ai) için ortak.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { executeTool, resolveSymbol } from "./agent-tools";
import { analyze, dayKey } from "./analysis";
import { runBacktest, STRATEGIES, type StrategyId } from "./backtest";
import { profileOf } from "./market";
import { scan, type Universe } from "./scanner";
import { codeOf, findStock, SECTORS, STOCKS, US_SECTORS, US_STOCKS, yahoo } from "./universe";
import { getHistory, getQuotes, type Range } from "./yahoo";
import { areaChart, scoreBar, sparkline } from "./terminal-chart";
import { DATA_DIR, load, update } from "./user-store";

const WEB = (process.env.BORSA_WEB_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
const VERSION = "1.1.1";

export function createBorsaServer(opts: { remote?: boolean } = {}): McpServer {
const server = new McpServer(
  { name: "borsa", title: "Borsa Zekâ", version: VERSION },
  {
    instructions: [
      "Borsa Zekâ: Borsa İstanbul (BIST) ve ABD hisseleri için canlı (≈15 dk gecikmeli) veri, 16 teknik gösterge, bileşik teknik skor (-100..+100), piyasa tarayıcı (BIST ve ABD), strateji backtest'i, karşılaştırma, haberler (Türkçe; ABD hisselerinde İngilizce) ve kullanıcının kalıcı portföyü/izleme listesi/profili.",
      "Kurallar: Hiçbir fiyatı, göstergeyi ya da haberi uydurma; her sayısal iddiayı bu araçlardan al. Bağımsız çağrıları paralel yap. Kullanıcıya Türkçe cevap ver.",
      "Hisse kodları: BIST (THYAO, ASELS) ya da ABD (AAPL, NVDA, BRK-B). Aynı kod iki borsada da varsa BIST önceliklidir; ABD için KOD.US yaz. Endeks/döviz/emtia için Yahoo sembolleri: XU100.IS, XU030.IS, XBANK.IS, ^GSPC (S&P 500), ^IXIC (Nasdaq), USDTRY=X, EURTRY=X, GC=F (ons altın), BZ=F (Brent), BTC-USD.",
      "Görsel: terminal_grafik aracının çıktısını kod bloğu içinde olduğu gibi göster. Ayrıntılı etkileşimli grafik için hisse_analizi çıktısındaki web_grafik bağlantısını ver (web uygulaması çalışıyorsa açılır).",
      "Skor: ≥50 Güçlü Al, 15..50 Al, -15..15 Nötr, -50..-15 Sat, ≤-50 Güçlü Sat. Skor bir karar değil, özettir; trend/momentum/hacim/risk çelişkilerini açıkça söyle. Her hisse kendi piyasasının ölçütüyle analiz edilir (BIST: BIST 100 betası ve TL faizi; ABD: S&P 500 betası ve USD faizi). TL getirileri enflasyon içerir; gerektiğinde USDTRY=X ve XU100.IS ile göreli değerlendir. ABD hisselerinde fiyatlar USD'dir; TL'li yatırımcı için kur etkisini ayrıca belirt.",
      "Yatırım tavsiyesi verme; senaryolar, seviyeler ve risk yönetimiyle olasılık dilinde konuş.",
    ].join("\n"),
  },
);

type Json = Record<string, unknown> | unknown[];
const ok = (data: Json | string) => ({
  content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data) }],
});
const fail = (e: unknown) => ({
  isError: true,
  content: [{ type: "text" as const, text: `Hata: ${e instanceof Error ? e.message : String(e)}` }],
});
const run = <A,>(fn: (a: A) => Promise<Json | string>) => async (a: A) => {
  try {
    return ok(await fn(a));
  } catch (e) {
    return fail(e);
  }
};
const RO = { readOnlyHint: true, openWorldHint: true } as const;
const sym = z.string().min(1).max(20).describe("BIST kodu (THYAO), ABD kodu (AAPL; çakışmada AAPL.US) ya da Yahoo sembolü (XU100.IS, ^GSPC, USDTRY=X, GC=F)");

// ---------------- Piyasa ----------------
server.registerTool(
  "piyasa_ozeti",
  {
    title: "Piyasa özeti",
    description: "BIST 100/30/Banka/Sınai endeksleri, Dolar/TL, Euro/TL, altın, Brent, Bitcoin, S&P 500; piyasa genişliği; sektör performansları; günün en çok yükselen/düşen ve en hacimli hisseleri. 'Piyasa bugün nasıl' sorularında ilk çağrılacak araç.",
    inputSchema: {},
    annotations: RO,
  },
  run(async () => (await executeTool("market_overview", {}, {})) as Json),
);

server.registerTool(
  "anlik_fiyat",
  {
    title: "Anlık fiyat",
    description: "Bir veya birden çok sembolün anlık (gecikmeli) fiyatı, günlük değişimi, hacmi, gün içi ve 52 haftalık aralığı.",
    inputSchema: { semboller: z.array(sym).min(1).max(50).describe("1-50 sembol, ör. [\"THYAO\", \"AAPL\", \"USDTRY=X\"]") },
    annotations: RO,
  },
  run(async ({ semboller }: { semboller: string[] }) => {
    const q = await getQuotes(await Promise.all(semboller.map((s) => resolveSymbol(s))));
    return q.map((x) => ({
      sembol: codeOf(x.symbol),
      ad: findStock(x.symbol)?.name ?? x.name,
      para_birimi: x.currency,
      fiyat: x.price,
      degisim_yuzde: +x.changePercent.toFixed(2),
      islem_hacmi_mn: +((x.price * x.volume) / 1e6).toFixed(1),
      gun_ici: [x.dayLow, x.dayHigh],
      hafta52: [x.low52, x.high52],
      piyasa_degeri: x.marketCap || null,
      piyasa_durumu: x.marketState,
    }));
  }),
);

// ---------------- Hisse analizi ----------------
server.registerTool(
  "hisse_analizi",
  {
    title: "Hisse analizi",
    description:
      "Kapsamlı teknik + temel analiz: bileşik skor ve alt skorlar (trend/momentum/hacim/volatilite), trend yönleri, 16 gösterge (RSI, MACD, ADX/DMI, Bollinger, Stokastik, MFI, CCI, Williams %R, ATR, SMA20/50/200…), aktif sinyaller, destek/direnç kümeleri, Fibonacci, getiriler (1G…1Y, YBB), risk (volatilite, beta, Sharpe, Sortino, VaR, maks. düşüş), ATR tabanlı stop/hedef, temel veriler (F/K, PD/DD, FD/FAVÖK, ROE, marjlar, borçluluk, analist hedefi). Bir hisse hakkında yorum yapmadan önce mutlaka çağır.",
    inputSchema: { sembol: sym, temel_veriler: z.boolean().optional().describe("Varsayılan true") },
    annotations: RO,
  },
  run(async ({ sembol, temel_veriler }: { sembol: string; temel_veriler?: boolean }) => {
    const r = (await executeTool("analyze_stock", { symbol: sembol, include_fundamentals: temel_veriler ?? true }, {})) as Record<string, unknown>;
    const s = (r.symbol as string) ?? (await resolveSymbol(sembol));
    const h = await getHistory(s, "6mo", "1d").catch(() => null);
    const score = r.technical_score as number;
    return {
      ...r,
      gorsel: {
        skor_terazisi: `${scoreBar(score)} ${score > 0 ? "+" : ""}${score} ${r.rating}`,
        son_6_ay: h ? sparkline(h.candles.map((c) => c.close), 48) : null,
      },
      web_grafik: `${WEB}/hisse/${encodeURIComponent(codeOf(s))}`,
    };
  }),
);

server.registerTool(
  "terminal_grafik",
  {
    title: "Terminal grafiği",
    description: "Fiyat grafiğini terminalde gösterilecek Unicode alan grafiği olarak çizer; destek/direnç seviyeleri işaretlenir. Çıktıyı kullanıcıya kod bloğu içinde aynen göster.",
    inputSchema: {
      sembol: sym,
      donem: z.enum(["1mo", "3mo", "6mo", "1y", "2y", "5y"]).optional().describe("Varsayılan 6mo"),
      genislik: z.number().int().min(30).max(110).optional().describe("Grafik genişliği, karakter (varsayılan 72)"),
      yukseklik: z.number().int().min(6).max(24).optional().describe("Grafik yüksekliği, satır (varsayılan 14)"),
      seviyeler: z.boolean().optional().describe("Destek/direnç çizgileri (varsayılan true)"),
    },
    annotations: RO,
  },
  run(async (a: { sembol: string; donem?: string; genislik?: number; yukseklik?: number; seviyeler?: boolean }) => {
    const s = await resolveSymbol(a.sembol);
    const prof = profileOf(s);
    const range = (a.donem ?? "6mo") as Range;
    const interval = range === "5y" ? "1wk" : "1d";
    const [h, daily] = await Promise.all([getHistory(s, range, interval), getHistory(s, "2y", "1d")]);
    const an = analyze(s, daily.candles, undefined, { riskFree: prof.riskFree, session: prof.session });
    // En yakın 1 direnç + 2 destek: grafik okunur kalsın
    const near = [
      ...an.levels.filter((l) => l.kind === "direnç").sort((x, y) => x.price - y.price).slice(0, 1),
      ...an.levels.filter((l) => l.kind === "destek").sort((x, y) => y.price - x.price).slice(0, 2),
    ];
    const levels = a.seviyeler === false ? [] : near.map((l) => ({ price: l.price, label: `${l.kind === "destek" ? "Destek" : "Direnç"} ${l.price.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}` }));
    const first = h.candles[0]?.close ?? 0, last = h.candles.at(-1)?.close ?? 0;
    const title = `${codeOf(s)} · ${range} · son ${last.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}${h.currency && h.currency !== "TRY" ? ` ${h.currency}` : ""} (dönem ${first ? `${last >= first ? "+" : "−"}%${Math.abs((last / first - 1) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}` : "?"}) · skor ${an.score > 0 ? "+" : ""}${an.score} ${an.rating}`;
    return areaChart(h.candles, { width: a.genislik ?? 72, height: a.yukseklik ?? 14, levels, title });
  }),
);

server.registerTool(
  "fiyat_gecmisi",
  {
    title: "Fiyat geçmişi",
    description: "OHLCV fiyat geçmişi (en fazla son 120 bar). Belirli tarihlerdeki hareketleri, formasyonları ya da gün içi seyri incelemek için.",
    inputSchema: {
      sembol: sym,
      donem: z.enum(["5d", "1mo", "3mo", "6mo", "1y", "2y", "5y"]).describe("Geriye dönük süre"),
      aralik: z.enum(["15m", "60m", "1d", "1wk", "1mo"]).describe("Bar aralığı; 15m/60m yalnız kısa dönemlerde (5d, 1mo)"),
    },
    annotations: RO,
  },
  run(async (a: { sembol: string; donem: string; aralik: string }) => (await executeTool("get_price_history", { symbol: a.sembol, range: a.donem, interval: a.aralik }, {})) as Json),
);

// ---------------- Tarama ----------------
const SORTS = ["score", "-score", "rsi", "-rsi", "m1", "-m1", "m3", "-m3", "y1", "-y1", "volumeRatio", "volatility", "-volatility", "changePercent", "-changePercent"] as const;
server.registerTool(
  "piyasa_tarama",
  {
    title: "Piyasa taraması",
    description: `~${STOCKS.length} BIST hissesini (evren all/bist30) ya da ~${US_STOCKS.length} büyük ABD hissesini (evren abd) tarar; teknik skor, RSI, ADX, hacim oranı, getiriler, volatilite, 52H zirveye uzaklık ve başlıca sinyallerle döner. Doğal dildeki istekleri (ör. 'aşırı satımdaki bankalar', 'hacimle yükselen enerji') bu filtrelere çevir: aşırı satım → rsi_en_fazla 30; güçlü trend → ADX ≥ 25 (sonuçta filtrele); hacim artışı → sıralama volumeRatio. BIST sektörleri: ${SECTORS.join(", ")}. ABD sektörleri: ${US_SECTORS.join(", ")}.`,
    inputSchema: {
      evren: z.enum(["bist30", "all", "abd"]).optional().describe("Varsayılan all (BIST); abd = ABD büyük şirketleri"),
      sirala: z.enum(SORTS).optional().describe("'-' öneki artan sıralama; varsayılan score (azalan)"),
      sektor: z.string().optional().describe("Sektör adı (açıklamadaki listeden), ör. Bankacılık ya da Teknoloji"),
      skor_en_az: z.number().optional().describe("En düşük teknik skor (-100..100)"),
      rsi_en_fazla: z.number().optional().describe("En yüksek RSI(14); aşırı satım için 30"),
      rsi_en_az: z.number().optional().describe("En düşük RSI(14); aşırı alım için 70"),
      limit: z.number().int().min(1).max(40).optional().describe("Döndürülecek hisse sayısı (varsayılan 15)"),
    },
    annotations: RO,
  },
  run(async (a: { evren?: string; sirala?: string; sektor?: string; skor_en_az?: number; rsi_en_fazla?: number; rsi_en_az?: number; limit?: number }) =>
    (await executeTool("scan_market", { universe: a.evren, sort_by: a.sirala, sector: a.sektor, min_score: a.skor_en_az, max_rsi: a.rsi_en_fazla, min_rsi: a.rsi_en_az, limit: a.limit }, {})) as Json,
  ),
);

server.registerTool(
  "sektor_gorunumu",
  {
    title: "Sektör görünümü",
    description: "Tüm sektörlerin teknik sağlığı: ortalama skor, yükseliş trendindeki hisse oranı, ortalama 1A/3A getiri, ortalama RSI, sektörün en güçlü ve en zayıf hissesi. Sektör rotasyonu ve 'hangi sektör öne çıkıyor' soruları için. Varsayılan BIST; ABD için evren abd.",
    inputSchema: { evren: z.enum(["all", "abd"]).optional().describe("Varsayılan all (BIST)") },
    annotations: RO,
  },
  run(async (a: { evren?: Universe }) => {
    const { rows } = await scan(a.evren ?? "all");
    const by: Record<string, typeof rows> = {};
    for (const r of rows) (by[r.sector] ??= []).push(r);
    const avg = (xs: (number | null)[]) => {
      const v = xs.filter((x): x is number => x != null);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    const p = (x: number | null) => (x == null ? null : `${(x * 100).toFixed(1)}%`);
    return Object.entries(by)
      .map(([sector, rs]) => {
        const sorted = [...rs].sort((a, b) => b.score - a.score);
        return {
          sektor: sector,
          hisse_sayisi: rs.length,
          ort_skor: Math.round(avg(rs.map((r) => r.score)) ?? 0),
          yukselis_trendi_orani: p(rs.filter((r) => r.trend === "bull").length / rs.length),
          ort_1a: p(avg(rs.map((r) => r.m1))),
          ort_3a: p(avg(rs.map((r) => r.m3))),
          ort_rsi: +(avg(rs.map((r) => r.rsi)) ?? 0).toFixed(1),
          en_guclu: `${sorted[0].symbol} (${sorted[0].score})`,
          en_zayif: `${sorted.at(-1)!.symbol} (${sorted.at(-1)!.score})`,
        };
      })
      .sort((a, b) => b.ort_skor - a.ort_skor);
  }),
);

// ---------------- Strateji ----------------
const STRAT_IDS = STRATEGIES.map((s) => s.id) as [StrategyId, ...StrategyId[]];
server.registerTool(
  "strateji_testi",
  {
    title: "Strateji testi",
    description: `Bir hissede strateji backtest'i (yalnız uzun pozisyon, sinyal kapanışta, işlem ertesi açılışta, %0,2 komisyon, Sharpe piyasanın risksiz faizi düşülerek: BIST TL, ABD USD). Stratejiler: ${STRATEGIES.map((s) => `${s.id} = ${s.name} [${s.params.map((p) => `${p.key}=${p.default}`).join(", ")}]`).join("; ")}.`,
    inputSchema: {
      sembol: sym,
      strateji: z.enum(STRAT_IDS).describe("Strateji kimliği (açıklamadaki listeden)"),
      parametreler: z.record(z.string(), z.number()).optional().describe("Varsayılanları ezen parametreler, ör. { \"fast\": 10, \"slow\": 30 }"),
      donem: z.enum(["1y", "2y", "5y", "10y"]).optional().describe("Varsayılan 5y"),
      zarar_durdur: z.number().min(0).max(0.9).optional().describe("Oran: 0.08 = %8"),
      kar_al: z.number().min(0).max(10).optional().describe("Oran: 0.2 = %20"),
    },
    annotations: RO,
  },
  run(async (a: { sembol: string; strateji: StrategyId; parametreler?: Record<string, number>; donem?: string; zarar_durdur?: number; kar_al?: number }) =>
    (await executeTool("run_backtest", { symbol: a.sembol, strategy: a.strateji, params: a.parametreler, range: a.donem, stop_loss: a.zarar_durdur, take_profit: a.kar_al }, {})) as Json,
  ),
);

server.registerTool(
  "strateji_karsilastir",
  {
    title: "Tüm stratejileri karşılaştır",
    description: "Bir hissede tüm stratejileri varsayılan parametrelerle aynı dönemde çalıştırır ve al-tut ile birlikte toplam getiri, CAGR, maks. düşüş, Sharpe, işlem sayısı, kazanma oranına göre sıralar. 'Bu hissede hangi strateji işe yarıyor' sorusu için.",
    inputSchema: { sembol: sym, donem: z.enum(["2y", "5y", "10y"]).optional().describe("Varsayılan 5y") },
    annotations: RO,
  },
  run(async (a: { sembol: string; donem?: string }) => {
    const sy = await resolveSymbol(a.sembol);
    const rf = profileOf(sy).riskFree;
    const h = await getHistory(sy, (a.donem ?? "5y") as Range, "1d");
    const p = (x: number) => `${(x * 100).toFixed(1)}%`;
    const rows = STRATEGIES.map((s) => {
      const r = runBacktest(h.candles, { strategy: s.id, params: {}, riskFree: rf });
      const m = r.metrics;
      return { strateji: s.id, ad: s.name, toplam_getiri: m.totalReturn, cagr: p(m.cagr), maks_dusus: p(m.maxDrawdown), sharpe: +m.sharpe.toFixed(2), islem: m.trades, kazanma: p(m.winRate), su_an_pozisyonda: r.inPosition };
    }).sort((x, y) => y.toplam_getiri - x.toplam_getiri);
    const bh = rows.length ? runBacktest(h.candles, { strategy: "sma_cross", params: {} }).metrics.buyHoldReturn : 0;
    return {
      sembol: h.symbol,
      para_birimi: h.currency,
      donem: `${dayKey(h.candles[0].time)} → ${dayKey(h.candles.at(-1)!.time)}`,
      al_tut: p(bh),
      sonuclar: rows.map((r) => ({ ...r, toplam_getiri: p(r.toplam_getiri), al_tutu_gecti: r.toplam_getiri > bh })),
      not: "Varsayılan parametreler; geçmiş performans geleceği garanti etmez, parametre optimizasyonu aşırı uyum riski taşır.",
    };
  }),
);

// ---------------- Karşılaştırma & haber ----------------
server.registerTool(
  "hisse_karsilastir",
  {
    title: "Karşılaştır",
    description: "2-8 enstrümanı karşılaştırır: dönem getirisi, yıllık volatilite, maks. düşüş, getiri/risk ve günlük getiri korelasyon matrisi. Göreli güç, rakip kıyası ve çeşitlendirme için.",
    inputSchema: { semboller: z.array(sym).min(2).max(8).describe("2-8 sembol"), donem: z.enum(["1mo", "3mo", "6mo", "1y", "2y", "5y"]).optional().describe("Varsayılan 1y") },
    annotations: RO,
  },
  run(async (a: { semboller: string[]; donem?: string }) => (await executeTool("compare_stocks", { symbols: a.semboller, range: a.donem }, {})) as Json),
);

server.registerTool(
  "haberler",
  {
    title: "Haberler",
    description: "Haber başlıkları (son 60 gün, en yeni önce). BIST için Türkçe kaynaklar (KAP haberleri dahil), ABD hisseleri için İngilizce kaynaklar. Hisse kodu (THYAO, AAPL) ya da konu ('TCMB faiz kararı', 'Fed rate decision') ver; dil verilmezse kodun piyasasına göre seçilir. Ayrıntı gerekiyorsa başlığın bağlantısını WebFetch ile ya da WebSearch ile derinleştir.",
    inputSchema: {
      sorgu: z.string().min(1).max(100).describe("Hisse kodu (THYAO, AAPL) ya da serbest konu"),
      limit: z.number().int().min(1).max(20).optional().describe("Başlık sayısı (varsayılan 10)"),
      dil: z.enum(["tr", "en"]).optional().describe("Haber dili; verilmezse kodun piyasasına göre"),
    },
    annotations: RO,
  },
  run(async (a: { sorgu: string; limit?: number; dil?: "tr" | "en" }) => (await executeTool("get_news", { query: a.sorgu, limit: a.limit, language: a.dil }, {})) as Json),
);

// ---------------- Kullanıcı verisi: portföy, izleme listesi, profil ----------------
server.registerTool(
  "portfoy_analizi",
  {
    title: "Portföy analizi",
    description: "Kullanıcının kayıtlı portföyünü (ya da verilen pozisyonları) analiz eder; BIST ve ABD hisseleri birlikte olabilir (USD pozisyonlar güncel kurla TL'ye çevrilir): değer, K/Z, ağırlıklar, sektör dağılımı, her pozisyonun teknik skoru/betası/volatilitesi, portföy volatilitesi, beta, maks. düşüş, ortalama korelasyon.",
    inputSchema: {
      pozisyonlar: z.array(z.object({ sembol: z.string().describe("Hisse kodu"), adet: z.number().positive().describe("Pay adedi"), maliyet: z.number().positive().optional().describe("Birim maliyet, hissenin kendi para biriminde (ABD hissesi için USD)") })).optional().describe("Verilmezse kayıtlı portföy kullanılır"),
    },
    annotations: RO,
  },
  run(async (a: { pozisyonlar?: { sembol: string; adet: number; maliyet?: number }[] }) => {
    const saved = opts.remote ? [] : load().portfolio;
    const positions = a.pozisyonlar?.length
      ? a.pozisyonlar.map((p) => ({ symbol: p.sembol, quantity: p.adet, cost: p.maliyet }))
      : saved.map((p) => ({ symbol: p.symbol, quantity: p.quantity, cost: p.cost }));
    if (!positions.length)
      return opts.remote
        ? { bos: true, mesaj: "Uzak sunucuda kayıtlı portföy tutulmaz; pozisyonları 'pozisyonlar' parametresiyle ver." }
        : { bos: true, mesaj: "Kayıtlı portföy boş. Kullanıcı pozisyonlarını söylerse portfoy_guncelle ile kaydet." };
    return (await executeTool("analyze_portfolio", { positions }, {})) as Json;
  }),
);

if (!opts.remote) {
server.registerTool(
  "portfoy_guncelle",
  {
    title: "Portföyü güncelle",
    description: "Kalıcı portföyü değiştirir (oturumlar arası saklanır). islem: 'ekle' (aynı hisse varsa ağırlıklı ortalama maliyetle birleştirir), 'cikar' (adet verilirse kısmi satış, verilmezse tamamı), 'ayarla' (adet/maliyeti doğrudan yaz), 'listele', 'temizle'. Maliyet hissenin kendi para birimindedir (ABD için USD); verilmezse güncel fiyat kullanılır. Kullanıcının açıkça istediği değişiklikleri yap.",
    inputSchema: {
      islem: z.enum(["ekle", "cikar", "ayarla", "listele", "temizle"]).describe("Yapılacak işlem"),
      sembol: z.string().optional().describe("Hisse kodu (listele/temizle dışında gerekli)"),
      adet: z.number().positive().optional().describe("Pay adedi"),
      maliyet: z.number().positive().optional().describe("Birim maliyet, hissenin kendi para biriminde"),
      not: z.string().max(200).optional().describe("Pozisyona kısa not"),
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
  },
  run(async (a: { islem: string; sembol?: string; adet?: number; maliyet?: number; not?: string }) => {
    if (a.islem === "listele") return { portfoy: load().portfolio, dosya: DATA_DIR };
    if (a.islem === "temizle") return { portfoy: update((d) => void (d.portfolio = [])).portfolio };
    if (!a.sembol) throw new Error("sembol gerekli");
    const code = codeOf(await resolveSymbol(a.sembol));
    let cost = a.maliyet;
    if (cost == null && (a.islem === "ekle" || a.islem === "ayarla")) {
      const q = await getQuotes([yahoo(code)]);
      cost = q[0]?.price;
      if (!cost) throw new Error(`${code} için fiyat bulunamadı; maliyet verin.`);
    }
    const d = update((u) => {
      const ex = u.portfolio.find((p) => p.symbol === code);
      if (a.islem === "ekle") {
        if (!a.adet) throw new Error("adet gerekli");
        if (ex) {
          const q = ex.quantity + a.adet;
          ex.cost = (ex.cost * ex.quantity + cost! * a.adet) / q;
          ex.quantity = q;
          if (a.not) ex.note = a.not;
        } else u.portfolio.push({ symbol: code, quantity: a.adet, cost: cost!, addedAt: new Date().toISOString(), note: a.not });
      } else if (a.islem === "cikar") {
        if (!ex) throw new Error(`${code} portföyde yok`);
        if (a.adet && a.adet < ex.quantity) ex.quantity -= a.adet;
        else u.portfolio = u.portfolio.filter((p) => p.symbol !== code);
      } else if (a.islem === "ayarla") {
        if (ex) {
          if (a.adet) ex.quantity = a.adet;
          if (a.maliyet) ex.cost = a.maliyet;
          if (a.not) ex.note = a.not;
        } else {
          if (!a.adet) throw new Error("adet gerekli");
          u.portfolio.push({ symbol: code, quantity: a.adet, cost: cost!, addedAt: new Date().toISOString(), note: a.not });
        }
      }
    });
    return { tamam: true, portfoy: d.portfolio };
  }),
);

server.registerTool(
  "izleme_listesi",
  {
    title: "İzleme listesi",
    description: "Kalıcı izleme listesi. islem: 'listele' (güncel fiyat, günlük değişim ve teknik skorla), 'ekle', 'cikar'.",
    inputSchema: { islem: z.enum(["listele", "ekle", "cikar"]).describe("Yapılacak işlem"), semboller: z.array(z.string()).optional().describe("ekle/cikar için hisse kodları") },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  },
  run(async (a: { islem: string; semboller?: string[] }) => {
    const codes = await Promise.all((a.semboller ?? []).map(async (s) => codeOf(await resolveSymbol(s))));
    if (a.islem === "ekle") update((d) => void (d.watchlist = [...new Set([...d.watchlist, ...codes])]));
    if (a.islem === "cikar") update((d) => void (d.watchlist = d.watchlist.filter((c) => !codes.includes(c))));
    const list = load().watchlist;
    if (!list.length) return { liste: [], mesaj: "İzleme listesi boş." };
    const hasUs = list.some((c) => profileOf(yahoo(c)).market === "US");
    const [quotes, bist, us] = await Promise.all([
      getQuotes(list.map((c) => yahoo(c))),
      scan("all").catch(() => null),
      hasUs ? scan("abd").catch(() => null) : Promise.resolve(null),
    ]);
    const scanRows = [...(bist?.rows ?? []), ...(us?.rows ?? [])];
    return {
      liste: list.map((c) => {
        const q = quotes.find((x) => codeOf(x.symbol) === c);
        const r = scanRows.find((x) => x.symbol === c);
        return { sembol: c, para_birimi: q?.currency ?? null, fiyat: q?.price ?? null, degisim_yuzde: q ? +q.changePercent.toFixed(2) : null, skor: r?.score ?? null, derece: r?.rating ?? null, sinyaller: r?.topSignals.map((s) => s.label) ?? [] };
      }),
    };
  }),
);

server.registerTool(
  "yatirimci_profili",
  {
    title: "Yatırımcı profili",
    description: "Kullanıcının kalıcı yatırımcı profilini okur ya da günceller (risk toleransı, vade, sermaye, tek pozisyon üst sınırı, tercihler). Öneri ve pozisyon büyüklüğü hesaplarken bu profili dikkate al. Kullanıcı profil bilgisini söylediğinde kaydet.",
    inputSchema: {
      islem: z.enum(["oku", "guncelle"]).describe("Profili oku ya da güncelle"),
      risk: z.enum(["düşük", "orta", "yüksek"]).optional().describe("Risk toleransı"),
      vade: z.enum(["kısa", "orta", "uzun"]).optional().describe("Yatırım vadesi"),
      sermaye_tl: z.number().positive().optional().describe("Toplam yatırım sermayesi, TL"),
      maks_pozisyon_yuzde: z.number().min(1).max(100).optional().describe("Tek pozisyonun sermayeye oranı üst sınırı, yüzde"),
      tercihler: z.string().max(500).optional().describe("ör. 'temettü odaklı, bankalardan uzak dur'"),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  run(async (a: { islem: string; risk?: "düşük" | "orta" | "yüksek"; vade?: "kısa" | "orta" | "uzun"; sermaye_tl?: number; maks_pozisyon_yuzde?: number; tercihler?: string }) => {
    if (a.islem === "oku") {
      const p = load().profile;
      return Object.keys(p).length ? (p as Json) : { bos: true, mesaj: "Profil henüz yok. Kullanıcıya risk toleransını, vadesini ve sermayesini sorabilirsin." };
    }
    return update((d) => {
      d.profile = {
        ...d.profile,
        ...(a.risk && { risk: a.risk }),
        ...(a.vade && { horizon: a.vade }),
        ...(a.sermaye_tl && { capitalTl: a.sermaye_tl }),
        ...(a.maks_pozisyon_yuzde && { maxPositionPct: a.maks_pozisyon_yuzde }),
        ...(a.tercihler && { preferences: a.tercihler }),
        updatedAt: new Date().toISOString(),
      };
    }).profile as Json;
  }),
);
}

return server;
}
