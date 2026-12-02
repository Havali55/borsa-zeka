"use client";
import { BriefcaseBusiness, FlaskConical, Landmark, LineChart, Radar, TrendingUp, type LucideIcon } from "lucide-react";

const GROUPS: { title: string; icon: LucideIcon; items: string[] }[] = [
  {
    title: "Piyasa",
    icon: TrendingUp,
    items: ["Bugün BIST'te neler oluyor, hangi sektörler öne çıkıyor?", "Piyasa genişliği ne söylüyor, yükseliş geniş tabanlı mı?"],
  },
  {
    title: "Hisse analizi",
    icon: LineChart,
    items: ["ASELS'i teknik ve temel olarak analiz et, kritik seviyeler neler?", "TUPRS için son haberleri ve fiyata etkisini özetle"],
  },
  {
    title: "Fırsat tarama",
    icon: Radar,
    items: ["Aşırı satımda olup temel olarak sağlam görünen 5 hisse bul", "Hacim artışıyla yeni yükseliş trendine giren hisseleri listele"],
  },
  {
    title: "Strateji",
    icon: FlaskConical,
    items: ["THYAO'da RSI ve MACD stratejilerini son 5 yıl için test edip karşılaştır", "BIMAS için al-tut mu yoksa hareketli ortalama kesişimi mi daha iyi?"],
  },
  {
    title: "Portföy",
    icon: BriefcaseBusiness,
    items: ["Portföyümün riskini ve çeşitlendirmesini değerlendir", "Portföyümdeki en zayıf halka hangisi, neden?"],
  },
  {
    title: "Makro",
    icon: Landmark,
    items: ["Dolar/TL ve altın son 1 yılda BIST100'e göre nasıl performans gösterdi?", "Bankacılık hisseleri faiz beklentilerine nasıl tepki veriyor?"],
  },
];

export function Suggestions({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="pt-4">
      <h2 className="font-display text-xl font-semibold">Ne öğrenmek istersin?</h2>
      <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted">
        Analist hisseleri teknik ve temel olarak inceler, piyasayı tarar, stratejileri geçmiş veride test eder, hisseleri karşılaştırır, portföyünü değerlendirir ve
        güncel haberleri web&apos;de arar. Bir öneriyle başla ya da kendi sorunu yaz.
      </p>

      <div className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted">
              <g.icon className="size-4 text-faint" aria-hidden />
              {g.title}
            </h3>
            <ul className="flex flex-col gap-1">
              {g.items.map((q) => (
                <li key={q}>
                  <button
                    onClick={() => onPick(q)}
                    className="w-full rounded-lg px-3 py-2 text-left text-[14px] leading-snug text-text ring-1 ring-line transition-colors hover:bg-panel hover:ring-saffron/40"
                  >
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
