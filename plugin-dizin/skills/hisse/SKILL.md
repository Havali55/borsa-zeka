---
name: hisse
description: "Bir BIST ya da ABD hissesinin (ya da endeks/döviz/emtia) hızlı ama kapsamlı analizi — skor, trend, momentum, seviyeler, risk, temel veriler, son haberler ve terminal grafiği. Kullanıcı bir hisse kodu verip \"nasıl\", \"analiz et\", \"yorumla\" dediğinde kullan."
argument-hint: "<SEMBOL> [soru]"
---
# Hisse analizi: $ARGUMENTS

**$0** için tek seferde, yoğun bir analiz hazırla. Kullanıcı sembolden sonra özel bir soru sorduysa ona odaklan.

## Veri (hepsi PARALEL, tek mesajda)
- `hisse_analizi` ($0)
- `terminal_grafik` ($0, donem 6mo)
- `haberler` ($0, limit 6)
- `yatirimci_profili` (oku) — araç yoksa (uzak sürüm) atla

## Cevap
```
## {SEMBOL} · {fiyat} ₺ ({günlük %}) — {skor terazisi} 
```
(`gorsel.skor_terazisi` alanını başlığın altında kod içinde göster.)

1. **Görüş** — 2 cümle: skor/derece ve bunun ardındaki asıl neden. Göstergeler çelişiyorsa söyle.
2. Terminal grafiği (kod bloğu, aynen).
3. **Teknik** — trend (kısa/orta/uzun), momentum, hacim; en önemli 3 aktif sinyal.
4. **Seviyeler** tablosu — dirençler, destekler, ATR stop, hedef, ödül/risk.
5. **Temel** — 3-5 madde (değerleme, kârlılık, analist hedefi). Veri yoksa atla.
6. **Gündem** — son haberlerden fiyatla ilgili olanlar (tarih, kaynak).
7. **Risk** — volatilite, beta, maks. düşüş, VaR; profil varsa uygunluk notu.
8. Etkileşimli grafik: web_grafik bağlantısı.
9. _Yatırım tavsiyesi değildir._

Kısa tut: toplam ~350 kelimeyi geçme. Daha derin araştırma isterse `/borsa:komite $0` öner.
