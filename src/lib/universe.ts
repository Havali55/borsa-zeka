// Takip edilen hisse evreni. Kodlar Yahoo formatında ".IS" eki olmadan.
export interface Stock {
  code: string;
  name: string;
  sector: string;
  bist30?: boolean;
  market?: "US";
}

export const STOCKS: Stock[] = [
  // Bankacılık
  { code: "AKBNK", name: "Akbank", sector: "Bankacılık", bist30: true },
  { code: "GARAN", name: "Garanti BBVA", sector: "Bankacılık", bist30: true },
  { code: "ISCTR", name: "İş Bankası (C)", sector: "Bankacılık", bist30: true },
  { code: "YKBNK", name: "Yapı Kredi", sector: "Bankacılık", bist30: true },
  { code: "HALKB", name: "Halkbank", sector: "Bankacılık" },
  { code: "VAKBN", name: "VakıfBank", sector: "Bankacılık" },
  { code: "TSKB", name: "TSKB", sector: "Bankacılık" },
  { code: "ALBRK", name: "Albaraka Türk", sector: "Bankacılık" },
  // Holding & Yatırım
  { code: "KCHOL", name: "Koç Holding", sector: "Holding", bist30: true },
  { code: "SAHOL", name: "Sabancı Holding", sector: "Holding", bist30: true },
  { code: "DOHOL", name: "Doğan Holding", sector: "Holding" },
  { code: "ALARK", name: "Alarko Holding", sector: "Holding" },
  { code: "AGHOL", name: "Anadolu Grubu Holding", sector: "Holding" },
  { code: "TKFEN", name: "Tekfen Holding", sector: "Holding" },
  { code: "ENKAI", name: "Enka İnşaat", sector: "Holding", bist30: true },
  { code: "GSDHO", name: "GSD Holding", sector: "Holding" },
  // Sanayi / Otomotiv
  { code: "FROTO", name: "Ford Otosan", sector: "Otomotiv", bist30: true },
  { code: "TOASO", name: "Tofaş", sector: "Otomotiv", bist30: true },
  { code: "DOAS", name: "Doğuş Otomotiv", sector: "Otomotiv" },
  { code: "OTKAR", name: "Otokar", sector: "Otomotiv" },
  { code: "TTRAK", name: "Türk Traktör", sector: "Otomotiv" },
  { code: "KARSN", name: "Karsan", sector: "Otomotiv" },
  { code: "BRISA", name: "Brisa", sector: "Otomotiv" },
  // Savunma & Teknoloji
  { code: "ASELS", name: "Aselsan", sector: "Savunma", bist30: true },
  { code: "SDTTR", name: "SDT Uzay ve Savunma", sector: "Savunma" },
  { code: "ALTNY", name: "Altınay Savunma", sector: "Savunma" },
  { code: "KONTR", name: "Kontrolmatik", sector: "Teknoloji" },
  { code: "MIATK", name: "Mia Teknoloji", sector: "Teknoloji" },
  { code: "LOGO", name: "Logo Yazılım", sector: "Teknoloji" },
  { code: "INDES", name: "İndeks Bilgisayar", sector: "Teknoloji" },
  { code: "ARDYZ", name: "ARD Bilişim", sector: "Teknoloji" },
  // Havacılık & Ulaştırma
  { code: "THYAO", name: "Türk Hava Yolları", sector: "Ulaştırma", bist30: true },
  { code: "PGSUS", name: "Pegasus", sector: "Ulaştırma", bist30: true },
  { code: "TAVHL", name: "TAV Havalimanları", sector: "Ulaştırma", bist30: true },
  { code: "CLEBI", name: "Çelebi Hava Servisi", sector: "Ulaştırma" },
  { code: "RYSAS", name: "Reysaş Lojistik", sector: "Ulaştırma" },
  // Enerji
  { code: "TUPRS", name: "Tüpraş", sector: "Enerji", bist30: true },
  { code: "PETKM", name: "Petkim", sector: "Kimya", bist30: true },
  { code: "AKSEN", name: "Aksa Enerji", sector: "Enerji" },
  { code: "ASTOR", name: "Astor Enerji", sector: "Enerji", bist30: true },
  { code: "ENJSA", name: "Enerjisa", sector: "Enerji" },
  { code: "ODAS", name: "Odaş Elektrik", sector: "Enerji" },
  { code: "ZOREN", name: "Zorlu Enerji", sector: "Enerji" },
  { code: "AYDEM", name: "Aydem Enerji", sector: "Enerji" },
  { code: "GWIND", name: "Galata Wind", sector: "Enerji" },
  { code: "EUPWR", name: "Europower Enerji", sector: "Enerji" },
  { code: "CWENE", name: "CW Enerji", sector: "Enerji" },
  { code: "SMRTG", name: "Smart Güneş", sector: "Enerji" },
  { code: "YEOTK", name: "Yeo Teknoloji", sector: "Enerji" },
  { code: "AYGAZ", name: "Aygaz", sector: "Enerji" },
  { code: "AKSA", name: "Aksa Akrilik", sector: "Kimya" },
  { code: "ALFAS", name: "Alfa Solar", sector: "Enerji" },
  { code: "ENERY", name: "Enerya Enerji", sector: "Enerji" },
  { code: "TRENJ", name: "TR Doğal Enerji", sector: "Enerji" },
  // Metal & Madencilik
  { code: "EREGL", name: "Ereğli Demir Çelik", sector: "Metal", bist30: true },
  { code: "KRDMD", name: "Kardemir (D)", sector: "Metal", bist30: true },
  { code: "ISDMR", name: "İskenderun Demir Çelik", sector: "Metal" },
  { code: "TRALT", name: "Türk Altın İşletmeleri", sector: "Madencilik", bist30: true },
  { code: "TRMET", name: "TR Anadolu Metal", sector: "Madencilik" },
  { code: "CVKMD", name: "CVK Maden", sector: "Madencilik" },
  { code: "BRSAN", name: "Borusan Boru", sector: "Metal" },
  { code: "TUREX", name: "Tureks Turizm", sector: "Ulaştırma" },
  { code: "CEMTS", name: "Çemtaş", sector: "Metal" },
  // Perakende & Gıda
  { code: "BIMAS", name: "BİM Mağazalar", sector: "Perakende", bist30: true },
  { code: "MGROS", name: "Migros", sector: "Perakende", bist30: true },
  { code: "SOKM", name: "Şok Marketler", sector: "Perakende" },
  { code: "MAVI", name: "Mavi Giyim", sector: "Perakende" },
  { code: "BIZIM", name: "Bizim Toptan", sector: "Perakende" },
  { code: "ULKER", name: "Ülker", sector: "Gıda", bist30: true },
  { code: "CCOLA", name: "Coca-Cola İçecek", sector: "Gıda", bist30: true },
  { code: "AEFES", name: "Anadolu Efes", sector: "Gıda", bist30: true },
  { code: "TATGD", name: "Tat Gıda", sector: "Gıda" },
  { code: "TUKAS", name: "Tukaş", sector: "Gıda" },
  { code: "BANVT", name: "Banvit", sector: "Gıda" },
  // Telekom
  { code: "TCELL", name: "Turkcell", sector: "Telekom", bist30: true },
  { code: "TTKOM", name: "Türk Telekom", sector: "Telekom", bist30: true },
  // İnşaat & Çimento & GYO
  { code: "OYAKC", name: "Oyak Çimento", sector: "Çimento", bist30: true },
  { code: "CIMSA", name: "Çimsa", sector: "Çimento" },
  { code: "AKCNS", name: "Akçansaş", sector: "Çimento" },
  { code: "BTCIM", name: "Batıçim", sector: "Çimento" },
  { code: "EKGYO", name: "Emlak Konut GYO", sector: "GYO", bist30: true },
  { code: "ISGYO", name: "İş GYO", sector: "GYO" },
  { code: "TRGYO", name: "Torunlar GYO", sector: "GYO" },
  { code: "KLGYO", name: "Kiler GYO", sector: "GYO" },
  // Sanayi / Beyaz eşya / Cam
  { code: "ARCLK", name: "Arçelik", sector: "Dayanıklı Tüketim", bist30: true },
  { code: "VESTL", name: "Vestel", sector: "Dayanıklı Tüketim" },
  { code: "VESBE", name: "Vestel Beyaz Eşya", sector: "Dayanıklı Tüketim" },
  { code: "SISE", name: "Şişecam", sector: "Cam", bist30: true },
  { code: "SASA", name: "Sasa Polyester", sector: "Kimya", bist30: true },
  { code: "HEKTS", name: "Hektaş", sector: "Kimya", bist30: true },
  { code: "GUBRF", name: "Gübre Fabrikaları", sector: "Kimya", bist30: true },
  { code: "ALKIM", name: "Alkim Kimya", sector: "Kimya" },
  { code: "KORDS", name: "Kordsa", sector: "Kimya" },
  { code: "EGEEN", name: "Ege Endüstri", sector: "Otomotiv" },
  { code: "KCAER", name: "Kocaer Çelik", sector: "Metal" },
  { code: "GESAN", name: "Girişim Elektrik", sector: "Enerji" },
  { code: "BRYAT", name: "Borusan Yatırım", sector: "Holding" },
  { code: "OTTO", name: "Otto Holding", sector: "Holding" },
  { code: "PASEU", name: "Pasifik Eurasia", sector: "Ulaştırma" },
  { code: "REEDR", name: "Reeder Teknoloji", sector: "Teknoloji" },
  { code: "TABGD", name: "TAB Gıda", sector: "Gıda" },
  { code: "BINHO", name: "1000 Yatırımlar Holding", sector: "Holding" },
  { code: "MPARK", name: "MLP Sağlık", sector: "Sağlık" },
  { code: "LKMNH", name: "Lokman Hekim", sector: "Sağlık" },
  { code: "SELEC", name: "Selçuk Ecza", sector: "Sağlık" },
  { code: "ECILC", name: "Eczacıbaşı İlaç", sector: "Sağlık" },
  { code: "AGROT", name: "Agrotech", sector: "Teknoloji" },
  { code: "OBAMS", name: "Oba Makarnacılık", sector: "Gıda" },
  { code: "DSTKF", name: "Destek Faktoring", sector: "Finansal Kiralama" },
  { code: "ANSGR", name: "Anadolu Sigorta", sector: "Sigorta" },
  { code: "AKGRT", name: "Aksigorta", sector: "Sigorta" },
  { code: "TURSG", name: "Türkiye Sigorta", sector: "Sigorta" },
  { code: "ANHYT", name: "Anadolu Hayat Emeklilik", sector: "Sigorta" },
  { code: "AGESA", name: "Agesa Hayat Emeklilik", sector: "Sigorta" },
  { code: "GLYHO", name: "Global Yatırım Holding", sector: "Holding" },
  { code: "ZRGYO", name: "Ziraat GYO", sector: "GYO" },
  { code: "PSGYO", name: "Pasifik GYO", sector: "GYO" },
  { code: "BERA", name: "Bera Holding", sector: "Holding" },
  { code: "GRSEL", name: "Gür-Sel Turizm", sector: "Ulaştırma" },
  { code: "FENER", name: "Fenerbahçe", sector: "Spor" },
  { code: "GSRAY", name: "Galatasaray", sector: "Spor" },
  { code: "BJKAS", name: "Beşiktaş", sector: "Spor" },
];

/** ABD'de en çok izlenen büyük şirketler (tarayıcının "abd" evreni). Kodlar Yahoo biçiminde, ek yok. */
export const US_STOCKS: Stock[] = [
  { code: "AAPL", name: "Apple", sector: "Teknoloji", market: "US" },
  { code: "MSFT", name: "Microsoft", sector: "Teknoloji", market: "US" },
  { code: "NVDA", name: "NVIDIA", sector: "Yarı İletken", market: "US" },
  { code: "AVGO", name: "Broadcom", sector: "Yarı İletken", market: "US" },
  { code: "AMD", name: "AMD", sector: "Yarı İletken", market: "US" },
  { code: "INTC", name: "Intel", sector: "Yarı İletken", market: "US" },
  { code: "QCOM", name: "Qualcomm", sector: "Yarı İletken", market: "US" },
  { code: "TSM", name: "TSMC (ADR)", sector: "Yarı İletken", market: "US" },
  { code: "MU", name: "Micron", sector: "Yarı İletken", market: "US" },
  { code: "ASML", name: "ASML (ADR)", sector: "Yarı İletken", market: "US" },
  { code: "ORCL", name: "Oracle", sector: "Teknoloji", market: "US" },
  { code: "CRM", name: "Salesforce", sector: "Teknoloji", market: "US" },
  { code: "ADBE", name: "Adobe", sector: "Teknoloji", market: "US" },
  { code: "IBM", name: "IBM", sector: "Teknoloji", market: "US" },
  { code: "PLTR", name: "Palantir", sector: "Teknoloji", market: "US" },
  { code: "CSCO", name: "Cisco", sector: "Teknoloji", market: "US" },
  { code: "GOOGL", name: "Alphabet", sector: "İletişim", market: "US" },
  { code: "META", name: "Meta Platforms", sector: "İletişim", market: "US" },
  { code: "NFLX", name: "Netflix", sector: "İletişim", market: "US" },
  { code: "DIS", name: "Walt Disney", sector: "İletişim", market: "US" },
  { code: "T", name: "AT&T", sector: "İletişim", market: "US" },
  { code: "VZ", name: "Verizon", sector: "İletişim", market: "US" },
  { code: "AMZN", name: "Amazon", sector: "Tüketim", market: "US" },
  { code: "TSLA", name: "Tesla", sector: "Tüketim", market: "US" },
  { code: "HD", name: "Home Depot", sector: "Tüketim", market: "US" },
  { code: "MCD", name: "McDonald's", sector: "Tüketim", market: "US" },
  { code: "NKE", name: "Nike", sector: "Tüketim", market: "US" },
  { code: "SBUX", name: "Starbucks", sector: "Tüketim", market: "US" },
  { code: "WMT", name: "Walmart", sector: "Temel Tüketim", market: "US" },
  { code: "COST", name: "Costco", sector: "Temel Tüketim", market: "US" },
  { code: "KO", name: "Coca-Cola", sector: "Temel Tüketim", market: "US" },
  { code: "PEP", name: "PepsiCo", sector: "Temel Tüketim", market: "US" },
  { code: "PG", name: "Procter & Gamble", sector: "Temel Tüketim", market: "US" },
  { code: "JPM", name: "JPMorgan Chase", sector: "Finans", market: "US" },
  { code: "BAC", name: "Bank of America", sector: "Finans", market: "US" },
  { code: "WFC", name: "Wells Fargo", sector: "Finans", market: "US" },
  { code: "GS", name: "Goldman Sachs", sector: "Finans", market: "US" },
  { code: "MS", name: "Morgan Stanley", sector: "Finans", market: "US" },
  { code: "V", name: "Visa", sector: "Finans", market: "US" },
  { code: "MA", name: "Mastercard", sector: "Finans", market: "US" },
  { code: "BRK-B", name: "Berkshire Hathaway", sector: "Finans", market: "US" },
  { code: "PYPL", name: "PayPal", sector: "Finans", market: "US" },
  { code: "LLY", name: "Eli Lilly", sector: "Sağlık", market: "US" },
  { code: "UNH", name: "UnitedHealth", sector: "Sağlık", market: "US" },
  { code: "JNJ", name: "Johnson & Johnson", sector: "Sağlık", market: "US" },
  { code: "MRK", name: "Merck", sector: "Sağlık", market: "US" },
  { code: "ABBV", name: "AbbVie", sector: "Sağlık", market: "US" },
  { code: "PFE", name: "Pfizer", sector: "Sağlık", market: "US" },
  { code: "TMO", name: "Thermo Fisher", sector: "Sağlık", market: "US" },
  { code: "XOM", name: "Exxon Mobil", sector: "Enerji", market: "US" },
  { code: "CVX", name: "Chevron", sector: "Enerji", market: "US" },
  { code: "COP", name: "ConocoPhillips", sector: "Enerji", market: "US" },
  { code: "CAT", name: "Caterpillar", sector: "Sanayi", market: "US" },
  { code: "GE", name: "GE Aerospace", sector: "Sanayi", market: "US" },
  { code: "BA", name: "Boeing", sector: "Sanayi", market: "US" },
  { code: "RTX", name: "RTX", sector: "Savunma", market: "US" },
  { code: "LMT", name: "Lockheed Martin", sector: "Savunma", market: "US" },
  { code: "UPS", name: "UPS", sector: "Sanayi", market: "US" },
  { code: "HON", name: "Honeywell", sector: "Sanayi", market: "US" },
  { code: "NEE", name: "NextEra Energy", sector: "Kamu Hizmetleri", market: "US" },
  { code: "LIN", name: "Linde", sector: "Malzeme", market: "US" },
];

const BIST_CODES = new Set(STOCKS.map((s) => s.code));
const US_CODES = new Set(US_STOCKS.map((s) => s.code));
export const isBistCode = (code: string) => BIST_CODES.has(code.toUpperCase());
export const isUsCode = (code: string) => US_CODES.has(code.toUpperCase());
/** BIST endeks kodu mu (XU100, XU030, XUSIN, XBANK, XHOLD…)? "X" ile başlayan ABD kodları (XOM, XPEV) hariç */
export const isBistIndex = (code: string) =>
  /^X(U[A-Z0-9]{2,4}|BANK|HOLD|GIDA|ELKT|ILTM|KMYA|MANA|TRZM|ULAS|SGRT|TEKS|INSA|TCRT|YORT|GMYO|KAGT|MADN|TAST|SPOR|BLSM|FINK|AKUR|KURY|LBNK|SIST|TUMY|HARZ|KTUM|MESY|BANA|SDAY|YUZO|AGRI)$/.test(code.toUpperCase());

/**
 * Kullanıcının yazdığı kodu Yahoo sembolüne çevirir (eşzamanlı, ağsız):
 * - "AAPL.US" → "AAPL" (ABD zorunlu; BIST ile çakışan kodlar için)
 * - BIST evrenindeki kodlar → ".IS" (BIST önceliği: THYAO → THYAO.IS)
 * - ABD evrenindeki kodlar → olduğu gibi (AAPL, NVDA)
 * - Diğer 3-6 harf/rakamlı kodlar → ".IS" (evren dışı BIST hissesi varsayımı; ağdan doğrulamak için resolveSymbol)
 * - 1-2 harfli kodlar (F, GE, KO) ve diğer Yahoo sembolleri (BRK-B, BTC-USD, GC=F, ^GSPC, XU100.IS) → olduğu gibi
 */
export function yahoo(code: string): string {
  const c = code.trim().toUpperCase();
  if (c.endsWith(".US")) return c.slice(0, -3);
  // Sınıflı ABD hisseleri noktayla yazılabilir; Yahoo tire kullanır: BRK.B → BRK-B. Yalnız A/B/C sınıfları:
  // tek harfli borsa ekleri (VOD.L Londra, 7203.T Tokyo, .F Frankfurt, .V Kanada) dokunulmadan kalır
  if (/^[A-Z]{1,5}\.[ABC]$/.test(c)) return c.replace(".", "-");
  if (US_CODES.has(c) && !BIST_CODES.has(c)) return c;
  return /^[A-Z0-9]{3,6}$/.test(c) ? `${c}.IS` : c;
}
export const plain = (sym: string) => sym.replace(/\.IS$/i, "");
/**
 * Yahoo sembolünü kalıcı/görünür koda çevirir; yahoo() ile geri çevrildiğinde aynı sembolü verir.
 * THYAO.IS → THYAO, AAPL → AAPL, evren dışı ABD hissesi (ör. SOFI) → SOFI.US
 */
export function codeOf(sym: string): string {
  const s = sym.trim().toUpperCase();
  if (s.endsWith(".IS")) return s.slice(0, -3);
  return yahoo(s) === s ? s : `${s}.US`;
}
export const findStock = (codeOrSym: string) => {
  const s = codeOrSym.trim().toUpperCase();
  if (s.endsWith(".IS")) return STOCKS.find((x) => x.code === plain(s));
  const c = s.replace(/\.US$/, "");
  return (s.endsWith(".US") ? undefined : STOCKS.find((x) => x.code === c)) ?? US_STOCKS.find((x) => x.code === c);
};

export const BIST30 = STOCKS.filter((s) => s.bist30);

export const MACRO = [
  { symbol: "XU100.IS", name: "BIST 100", short: "XU100" },
  { symbol: "XU030.IS", name: "BIST 30", short: "XU030" },
  { symbol: "XBANK.IS", name: "BIST Banka", short: "XBANK" },
  { symbol: "XUSIN.IS", name: "BIST Sınai", short: "XUSIN" },
  { symbol: "USDTRY=X", name: "Dolar/TL", short: "USD/TRY" },
  { symbol: "EURTRY=X", name: "Euro/TL", short: "EUR/TRY" },
  { symbol: "GC=F", name: "Altın (ons $)", short: "ONS" },
  { symbol: "BZ=F", name: "Brent Petrol", short: "BRENT" },
  { symbol: "BTC-USD", name: "Bitcoin", short: "BTC" },
  { symbol: "^GSPC", name: "S&P 500", short: "SPX" },
];

export const SECTORS = [...new Set(STOCKS.map((s) => s.sector))];
export const US_SECTORS = [...new Set(US_STOCKS.map((s) => s.sector))];
