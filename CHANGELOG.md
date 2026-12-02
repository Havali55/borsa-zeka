# Değişiklik günlüğü

## 1.1.1 — 2026-12-02

- Tüm MCP araç parametreleri açıklama taşır (varsayılan değerler ve örneklerle); ajanlar ve MCP istemcileri parametreleri daha doğru doldurur.
- MCP Registry kaydına ikon eklendi.

## 1.1.0 — 2026-12-02

**ABD hisseleri**
- Tüm araçlar ABD hisselerini de anlar: `AAPL`, `NVDA`, `BRK-B`… BIST önceliği korunur (`THYAO` → BIST); iki borsada da olan bir kod için `KOD.US` ABD'yi zorlar. Evren dışı kodlar önce BIST'te, bulunamazsa ABD'de aranır.
- Her hisse kendi piyasasının varsayımlarıyla analiz edilir (`src/lib/market.ts`): ABD için S&P 500'e göre beta, USD risksiz faizi (%4, `NEXT_PUBLIC_RISK_FREE_USD`) ile Sharpe/Sortino, New York seans saatleriyle (yaz saati dahil) gün içi hacim oranı.
- `piyasa_tarama` ve `sektor_gorunumu`: ~60 büyük ABD şirketinden oluşan `abd` evreni.
- `haberler`: ABD hisselerinde İngilizce kaynaklar (dil seçilebilir).
- Portföy ve izleme listesi BIST ve ABD hisselerini birlikte tutar; USD pozisyonlar güncel kurla TL'ye çevrilir, risk serisi günlük kurla TL bazında hesaplanır.
- Komite ajanları ABD hisselerinde SEC başvurularına, Fed/ABD makrosuna ve S&P 500'e göre göreli güce bakar.

**Düzeltmeler**
- Haber önbelleği `limit`'i yok sayıyordu: aynı sorguda ilk çağrı az haber istediyse sonraki çağrılar da 10 dakika boyunca az haber alıyordu.

**Diğer**
- Claude Dizini için hafif varyant `plugin-dizin/` (yalnızca uzak MCP, ajanlar ve komutlar; `npm run plugin:dizin` ile üretilir).
- Profil/portföy adımları, araç yoksa (uzak sürüm) atlanır.
- `PRIVACY.md` gizlilik politikası.
- Demo videosu ve GIF (`docs/video/`: sahne + bağımlılıksız kare kare render betiği), gerçek çıktı örneği `docs/examples/THYAO-hisse.md`.

## 1.0.0 — 2026-12-02

İlk sürüm.

**Claude Code eklentisi**
- 15 MCP aracı: piyasa özeti, anlık fiyat, hisse analizi, terminal grafiği, fiyat geçmişi, piyasa tarama, sektör görünümü, strateji testi, strateji karşılaştırma, hisse karşılaştırma, haberler, portföy analizi/güncelleme, izleme listesi, yatırımcı profili.
- 4 uzman alt ajan: teknik-analist, temel-analist, haber-analisti, risk-yoneticisi.
- Komutlar: `/borsa:komite`, `/borsa:brifing`, `/borsa:hisse`, `/borsa:tara`, `/borsa:portfoy`, `/borsa:strateji`, `/borsa:karsilastir`, `/borsa:profil`, `/borsa:durum-satiri`.
- Oturum başı piyasa bağlamı (SessionStart kancası), canlı BIST durum satırı, "Borsa Analisti" çıktı stili.
- Kalıcı portföy / izleme listesi / profil (`~/.borsa-zeka`).

**Analiz motoru**
- 16 gösterge (RSI-Wilder, MACD, ADX/DMI, Bollinger, Stokastik, MFI, CCI, Williams %R, ATR, Supertrend, OBV, SMA/EMA…), bileşik teknik skor, pivot tabanlı destek/direnç, risk metrikleri.
- İleriye bakmayan backtest motoru, 7 strateji.
- Yahoo Finance (kotasyon, geçmiş, temel veriler; USD raporlayan şirketlerde kur düzeltmesi), Google News (Türkçe, KAP dahil).

**Web uygulaması**
- Piyasa paneli (ısı haritası), hisse sayfası, tarayıcı, strateji testi, karşılaştırma, portföy (Claude Code ile ortak), Claude Code rehberi.
