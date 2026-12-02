"use client";
import { num, pct, tone } from "@/lib/format";
import { Stat } from "@/components/ui";
import { STRATEGIES } from "@/lib/backtest";
import { RANGES, maxDrawdownOf, profitFactorText, ret, withSuffix, type BacktestResponse, type RunConfig } from "./types";

const abs = (v: number) => ret(Math.abs(v), false);

function periodText(data: BacktestResponse, cfg: RunConfig) {
  const nominal = RANGES.find((r) => r.value === cfg.range)?.years ?? 1;
  const first = data.equity[0]?.time, last = data.equity.at(-1)?.time;
  const years = first && last ? (last - first) / (365.25 * 86400) : nominal;
  if (Math.abs(years - nominal) < 0.35) return `${nominal} yılda`;
  return `${num(years, 1)} yılda (verinin başladığı tarihten beri)`;
}

/** "Strateji 5 yılda %312 kazandırdı; al-tut %540. ..." */
export function verdict(data: BacktestResponse, cfg: RunConfig) {
  const m = data.metrics;
  const period = periodText(data, cfg);
  const bhDD = maxDrawdownOf(data.benchmark.map((p) => p.value));
  const first = `Strateji ${period} ${abs(m.totalReturn)} ${m.totalReturn >= 0 ? "kazandırdı" : "kaybettirdi"}; al-tut ${abs(m.buyHoldReturn)}${m.buyHoldReturn < 0 ? " kaybettirdi" : ""}.`;

  if (!m.trades) return { text: `Strateji bu dönemde hiç işlem açmadı; para nakitte bekledi. Al-tut ${ret(m.buyHoldReturn)} getirdi.`, bhDD };

  const beat = m.totalReturn > m.buyHoldReturn;
  const sDD = Math.abs(m.maxDrawdown), bDD = Math.abs(bhDD);
  const head = beat ? "Strateji al-tut'u geride bıraktı" : "Strateji, piyasanın gerisinde kaldı";
  let tail: string;
  if (sDD < bDD - 0.02) tail = `${beat ? " ve" : " ama"} düşüşü ${withSuffix(abs(bhDD), "den")} ${withSuffix(abs(m.maxDrawdown), "e")} indirdi.`;
  else if (sDD > bDD + 0.02) tail = `${beat ? " ama" : "; üstelik"} daha derin düşüş yaşattı (${abs(m.maxDrawdown)}, al-tut ${abs(bhDD)}).`;
  else tail = `; en derin düşüş al-tut ile benzer (${abs(m.maxDrawdown)}).`;
  let text = `${first} ${head}${tail}`;
  if (m.trades < 5) text += ` Yalnızca ${m.trades} işlem var; bu kadar az örnekle sonuç şansa çok açık.`;
  return { text, bhDD };
}

export function ResultSummary({ data, cfg }: { data: BacktestResponse; cfg: RunConfig }) {
  const m = data.metrics;
  const { text, bhDD } = verdict(data, cfg);
  const strat = STRATEGIES.find((s) => s.id === cfg.strategy);
  const ticker = data.symbol.replace(/\.IS$/, "");
  const noTrades = !m.trades;
  const t = (v: string) => (noTrades ? "—" : v);
  return (
    <section className="panel p-4 sm:p-5">
      <div className="text-xs text-muted">
        {ticker} · {strat?.name} · {RANGES.find((r) => r.value === cfg.range)?.label} · komisyon %{num(cfg.commission * 100, 2)}
        {cfg.stopLoss > 0 && ` · zarar durdur %${num(cfg.stopLoss * 100, 1)}`}
        {cfg.takeProfit > 0 && ` · kâr al %${num(cfg.takeProfit * 100, 1)}`}
      </div>
      <p className="mt-2 font-display text-lg leading-snug font-semibold text-balance sm:text-xl">{text}</p>

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
        <Stat label="Toplam getiri" value={ret(m.totalReturn)} valueClass={`${tone(m.totalReturn)} text-lg`} sub={<>Al-tut: <span className={`num ${tone(m.buyHoldReturn)}`}>{ret(m.buyHoldReturn)}</span></>} />
        <Stat label="Yıllık bileşik (CAGR)" value={pct(m.cagr, 1)} valueClass={tone(m.cagr)} />
        <Stat label="Maks. düşüş" value={pct(m.maxDrawdown, 1)} valueClass="text-down" sub={<>Al-tut: <span className="num">{pct(bhDD, 1)}</span></>} />
        <Stat label="Sharpe" value={num(m.sharpe, 2)} valueClass={m.sharpe >= 1 ? "text-up" : m.sharpe < 0 ? "text-down" : ""} sub="1'in üstü iyi sayılır" />
        <Stat label="İşlem sayısı" value={num(m.trades, 0)} />
        <Stat label="Kazanma oranı" value={t(pct(m.winRate, 0, false))} />
        <Stat label="Kâr faktörü" value={profitFactorText(m.profitFactor, m.trades)} sub="Toplam kazanç / toplam kayıp" />
        <Stat label="Ortalama işlem" value={t(ret(m.avgTrade))} valueClass={noTrades ? "" : tone(m.avgTrade)} />
        <Stat label="Ortalama elde tutma" value={t(`${num(m.avgBars, 0)} gün`)} />
        <Stat label="Piyasada kalma" value={pct(m.exposure, 0, false)} sub="Sürenin pozisyonda geçen kısmı" />
        <Stat
          label="En iyi / en kötü işlem"
          value={
            noTrades ? (
              "—"
            ) : (
              <>
                <span className="text-up">{ret(m.bestTrade)}</span> <span className="text-faint">/</span> <span className="text-down">{ret(m.worstTrade)}</span>
              </>
            )
          }
        />
        <Stat
          label="Şu an"
          value={
            <span className="inline-flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${data.inPosition ? "bg-up" : "bg-faint"}`} aria-hidden />
              {data.inPosition ? "Pozisyonda" : "Nakitte"}
            </span>
          }
          sub={data.inPosition ? "Strateji son barda alımda" : "Açık pozisyon yok"}
        />
      </div>
    </section>
  );
}
