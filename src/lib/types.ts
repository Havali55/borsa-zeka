// Paylaşılan tipler (istemci + sunucu)

export interface Candle {
  time: number; // unix saniye
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Quote {
  symbol: string;
  name: string;
  currency: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  avgVolume: number;
  previousClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  high52: number;
  low52: number;
  marketCap: number;
  pe: number | null;
  pb: number | null;
  time: number;
  marketState: string;
}

export interface Fundamentals {
  symbol: string;
  name: string;
  sector: string | null;
  industry: string | null;
  summary: string | null;
  website: string | null;
  employees: number | null;
  marketCap: number | null;
  pe: number | null;
  forwardPe: number | null;
  pb: number | null;
  ps: number | null;
  evToEbitda: number | null;
  dividendYield: number | null;
  beta: number | null;
  profitMargin: number | null;
  operatingMargin: number | null;
  roe: number | null;
  roa: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  debtToEquity: number | null;
  currentRatio: number | null;
  totalRevenue: number | null;
  totalCash: number | null;
  totalDebt: number | null;
  freeCashflow: number | null;
  targetMeanPrice: number | null;
  recommendationKey: string | null;
  analystCount: number | null;
  financialCurrency: string | null;
}

export type Bias = "bull" | "bear" | "neutral";

export interface Signal {
  id: string;
  label: string; // kısa başlık
  detail: string; // açıklama
  bias: Bias;
  weight: number; // 1..3 önem
  category: "trend" | "momentum" | "volatilite" | "hacim" | "formasyon";
}

export interface Level {
  price: number;
  kind: "destek" | "direnç";
  strength: number; // dokunma sayısı
}

export interface Analysis {
  symbol: string;
  price: number;
  changePercent: number;
  asOf: number;
  score: number; // -100..+100 bileşik teknik skor
  rating: "Güçlü Al" | "Al" | "Nötr" | "Sat" | "Güçlü Sat";
  subScores: { trend: number; momentum: number; volatility: number; volume: number };
  trend: { short: Bias; medium: Bias; long: Bias; adx: number | null; strength: string };
  indicators: {
    sma20: number | null;
    sma50: number | null;
    sma200: number | null;
    ema12: number | null;
    ema26: number | null;
    rsi14: number | null;
    macd: number | null;
    macdSignal: number | null;
    macdHist: number | null;
    stochK: number | null;
    stochD: number | null;
    bbUpper: number | null;
    bbMiddle: number | null;
    bbLower: number | null;
    bbPercentB: number | null;
    bbWidth: number | null;
    atr14: number | null;
    atrPercent: number | null;
    adx14: number | null;
    plusDI: number | null;
    minusDI: number | null;
    obvSlope: number | null;
    mfi14: number | null;
    cci20: number | null;
    williamsR: number | null;
    volumeRatio: number | null; // son hacim / 20g ort.
  };
  returns: { d1: number | null; w1: number | null; m1: number | null; m3: number | null; m6: number | null; y1: number | null; ytd: number | null };
  risk: {
    volatilityAnnual: number | null;
    maxDrawdown: number | null;
    sharpe: number | null;
    sortino: number | null;
    beta: number | null;
    var95: number | null; // günlük %95 VaR (getiri, negatif)
    high52: number;
    low52: number;
    fromHigh52: number;
  };
  levels: Level[];
  fibonacci: { level: string; price: number }[];
  signals: Signal[];
  stopSuggestion: number | null; // ATR tabanlı stop
  targetSuggestion: number | null;
}

export interface ScanRow {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePercent: number;
  score: number;
  rating: Analysis["rating"];
  rsi: number | null;
  adx: number | null;
  volumeRatio: number | null;
  m1: number | null;
  m3: number | null;
  y1: number | null;
  volatility: number | null;
  fromHigh52: number;
  trend: Bias;
  topSignals: { label: string; bias: Bias }[];
  sparkline: number[];
}
