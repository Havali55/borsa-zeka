"use client";
import { Activity, BriefcaseBusiness, FlaskConical, GitCompareArrows, Globe, History, LineChart, Radar, type LucideIcon } from "lucide-react";
import { useWatchlist } from "@/lib/store";

const TOOLS: { label: string; hint: string; icon: LucideIcon }[] = [
  { label: "Teknik + temel analiz", hint: "Göstergeler, skor, seviyeler, oranlar", icon: LineChart },
  { label: "Piyasa özeti", hint: "Endeksler, sektörler, genişlik", icon: Activity },
  { label: "Piyasa taraması", hint: "Kriterlere uyan hisseleri bulur", icon: Radar },
  { label: "Strateji testi", hint: "Geçmiş veride backtest", icon: FlaskConical },
  { label: "Karşılaştırma", hint: "Getiri, risk, korelasyon", icon: GitCompareArrows },
  { label: "Portföy analizi", hint: "Kayıtlı pozisyonların", icon: BriefcaseBusiness },
  { label: "Fiyat geçmişi", hint: "Döviz, altın, endeksler dahil", icon: History },
  { label: "Web'de haber araması", hint: "KAP, bilanço, makro haberler", icon: Globe },
];

export function AnalystSidebar({ onAsk }: { onAsk: (q: string) => void }) {
  const { list } = useWatchlist();
  return (
    <aside className="sticky top-[110px] hidden max-h-[calc(100dvh-130px)] self-start overflow-y-auto pt-1 xl:block" aria-label="Analist bilgileri">
      <h2 className="mb-3 text-sm font-medium text-muted">Kullandığı araçlar</h2>
      <ul className="flex flex-col gap-2.5">
        {TOOLS.map((t) => (
          <li key={t.label} className="flex gap-2.5">
            <t.icon className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden />
            <div className="min-w-0">
              <div className="text-[13px] text-text">{t.label}</div>
              <div className="text-xs text-faint">{t.hint}</div>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-7 mb-2 text-sm font-medium text-muted">İzleme listen</h2>
      {list.length ? (
        <div className="flex flex-wrap gap-1.5">
          {list.map((c) => (
            <button
              key={c}
              onClick={() => onAsk(`${c} hissesini analiz et`)}
              title={`${c} hissesini analiz ettir`}
              className="num rounded-md bg-panel px-2 py-1 text-xs text-text ring-1 ring-line hover:text-saffron hover:ring-saffron/40"
            >
              {c}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-xs text-faint">Hisse sayfalarından izleme listesine ekleme yapabilirsin.</p>
      )}

      <p className="mt-7 border-t border-line pt-4 text-xs leading-relaxed text-faint">
        Analist veriyi Yahoo Finance&apos;ten yaklaşık 15 dakika gecikmeli alır. Yorumlar bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.
      </p>
    </aside>
  );
}
