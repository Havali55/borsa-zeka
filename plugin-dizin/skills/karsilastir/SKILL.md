---
name: karsilastir
description: "2-8 BIST ya da ABD hissesini (ya da endeks/döviz/emtia) yan yana karşılaştırır — teknik skor, değerleme, getiri/risk, korelasyon — ve hangisinin hangi koşulda daha iyi aday olduğunu söyler. \"X mi Y mi\", \"rakiplerle kıyasla\" isteklerinde kullan."
argument-hint: "<SEMBOL1> <SEMBOL2> [...]"
---
# Karşılaştırma: $ARGUMENTS

## Veri (PARALEL, tek mesajda)
- Her sembol için `hisse_analizi`
- `hisse_karsilastir` (tüm semboller, 1y) ve `hisse_karsilastir` (tüm semboller + XU100.IS, 3mo)

## Cevap
1. **Kısa hüküm** — hangisi, hangi yatırımcı/koşul için öne çıkıyor (tek paragraf).
2. **Karşılaştırma tablosu**: Kod | Fiyat | Skor/derece | Trend | RSI | 1A | 3A | 1Y | Volatilite | Maks. düşüş | F/K | PD/DD | ROE | Analist potansiyeli. En iyi değerleri **kalın** yap.
3. **Korelasyon** — birlikte tutmak çeşitlendirme sağlar mı?
4. **Her biri için tek cümle**: en güçlü yanı ve en büyük riski.
_Yatırım tavsiyesi değildir._
