"use client";
import { Bot, Database, Gauge, Users } from "lucide-react";
import { CommandChip } from "./command";

const COMMANDS: { cmd: string; what: string; example?: string }[] = [
  { cmd: "/borsa:komite THYAO", what: "Yatırım komitesi: teknik, temel, haber ve risk uzmanı dört alt ajan paralel çalışır; başkan çelişkileri tartıp güven düzeyli karar ve işlem planı yazar, raporu dosyaya kaydeder." },
  { cmd: "/borsa:brifing", what: "Günlük piyasa brifingi: endeksler, kur, sektör rotasyonu, öne çıkanlar, gündem, portföyün ve izleme listen.", example: "/borsa:brifing bankalar" },
  { cmd: "/borsa:hisse ASELS", what: "Hızlı ama kapsamlı hisse analizi: skor, terminal grafiği, seviyeler, temel veriler, son haberler." },
  { cmd: "/borsa:tara aşırı satımdaki bankalar", what: "Doğal dille tarama: isteğini filtrelere çevirir, sonuçları sıralar, ilk adayları doğrular." },
  { cmd: "/borsa:portfoy", what: "Portföyünü yönet ve değerlendir: risk, yoğunlaşma, zayıf halkalar, öneriler.", example: "/borsa:portfoy 100 THYAO 290'dan aldım" },
  { cmd: "/borsa:strateji TUPRS", what: "Strateji laboratuvarı: tüm stratejileri test eder, parametreleri dener, aşırı uyum riskini değerlendirir." },
  { cmd: "/borsa:karsilastir AKBNK GARAN YKBNK", what: "Hisseleri yan yana: skor, değerleme, getiri/risk, korelasyon." },
  { cmd: "/borsa:profil", what: "Yatırımcı profilin (risk, vade, sermaye): tüm öneriler buna göre kişiselleşir." },
  { cmd: "/borsa:durum-satiri", what: "Claude Code’un alt satırına canlı BIST şeridini kurar (bir kez)." },
];

const TOOLS = [
  "piyasa_ozeti", "anlik_fiyat", "hisse_analizi", "terminal_grafik", "fiyat_gecmisi", "piyasa_tarama", "sektor_gorunumu", "strateji_testi",
  "strateji_karsilastir", "hisse_karsilastir", "haberler", "portfoy_analizi", "portfoy_guncelle", "izleme_listesi", "yatirimci_profili",
];

export function ClaudeCodeGuide() {
  return (
    <div className="mx-auto max-w-[1100px]">
      <h1 className="font-display text-2xl font-bold">Claude Code ile Borsa Zekâ</h1>
      <p className="mt-1 max-w-[70ch] text-sm text-muted">
        Asıl güç terminalde: Borsa Zekâ eklentisi Claude Code’u canlı BIST verisine, analiz motoruna ve uzman alt ajanlara bağlar. Burada gördüğün her şey Claude Code’dan da kullanılabilir; ikisi aynı portföyü ve izleme listesini paylaşır.
      </p>

      <section className="panel mt-6 p-5">
        <h2 className="font-display text-[15px] font-semibold">Kurulum</h2>
        <p className="mt-1 text-sm text-muted">Bir kez, Claude Code içinde şu iki komutu çalıştır (eklenti her klasörde kullanılabilir olur):</p>
        <div className="mt-3 flex flex-col items-start gap-2">
          <CommandChip cmd="/plugin marketplace add Havali55/borsa-zeka" />
          <CommandChip cmd="/plugin install borsa@borsa-zeka" />
        </div>
        <p className="mt-3 text-xs text-faint">
          Alt satırda canlı BIST şeridi için <code className="text-muted">/borsa:durum-satiri</code>. İsteğe bağlı: <code className="text-muted">/output-style Borsa Analisti</code> ile Claude’un tüm cevaplarını analist üslubuna geçir.
        </p>
      </section>

      <section className="mt-6">
        <h2 className="font-display text-[15px] font-semibold">Komutlar</h2>
        <p className="mt-0.5 text-sm text-muted">Tıkla, kopyala, Claude Code’a yapıştır. Komut yazmadan doğal dille sorman da yeter (“ASELS alınır mı?”); Claude doğru araçları kendisi seçer.</p>
        <ul className="mt-3 divide-y divide-line/70 rounded-[14px] border border-line bg-panel">
          {COMMANDS.map((c) => (
            <li key={c.cmd} className="grid gap-2 p-4 md:grid-cols-[minmax(0,330px)_1fr] md:items-center md:gap-6">
              <div className="flex flex-col items-start gap-1.5">
                <CommandChip cmd={c.cmd} />
                {c.example && <CommandChip cmd={c.example} size="sm" />}
              </div>
              <p className="text-sm leading-relaxed text-muted">{c.what}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="panel p-4">
          <Users className="size-5 text-saffron" />
          <h3 className="mt-2 font-display text-[15px] font-semibold">Dört uzman alt ajan</h3>
          <p className="mt-1 text-sm text-muted">teknik-analist, temel-analist, haber-analisti ve şeytanın avukatı risk-yoneticisi. Komite komutu dördünü aynı anda çalıştırır; tek başına da çağırabilirsin.</p>
        </div>
        <div className="panel p-4">
          <Database className="size-5 text-saffron" />
          <h3 className="mt-2 font-display text-[15px] font-semibold">Kalıcı hafıza</h3>
          <p className="mt-1 text-sm text-muted">Portföy, izleme listesi ve yatırımcı profili <code>~/.borsa-zeka</code> içinde saklanır; her yeni oturum bu bağlamla başlar ve web uygulamasıyla ortaktır.</p>
        </div>
        <div className="panel p-4">
          <Gauge className="size-5 text-saffron" />
          <h3 className="mt-2 font-display text-[15px] font-semibold">Canlı durum satırı</h3>
          <p className="mt-1 text-sm text-muted">Claude Code’un altında BIST100, USD/TRY, EUR/TRY ve ons altın; seans durumu ve bağlam kullanımıyla.</p>
        </div>
      </section>

      <section className="panel mt-6 p-5">
        <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold">
          <Bot className="size-4 text-saffron" /> Claude’un kullandığı {TOOLS.length} araç
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {TOOLS.map((t) => (
            <code key={t} className="rounded-md bg-ink px-2 py-1 text-xs text-muted ring-1 ring-line">
              {t}
            </code>
          ))}
        </div>
      </section>
    </div>
  );
}
