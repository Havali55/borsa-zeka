---
name: tara
description: "Doğal dille BIST ya da ABD taraması — \"aşırı satımdaki bankalar\", \"hacimle kırılım yapan enerji hisseleri\", \"52 hafta zirvesine yakın güçlü trendler\" gibi istekleri tarama filtrelerine çevirir, sonuçları sıralar ve en iyi adayları kısaca doğrular."
argument-hint: "<ne aradığını doğal dille yaz>"
---
# Doğal dil taraması: $ARGUMENTS

Kullanıcının isteğini `piyasa_tarama` filtrelerine çevir ve sonuçları bir analist gibi ele.

## 1. Çeviri
İsteği şu alanlara eşle (gerekirse birden çok tarama çağrısını PARALEL yap):
- aşırı satım → rsi_en_fazla 30 (yumuşak: 35); aşırı alım → rsi_en_az 70
- güçlü / pozitif teknik → skor_en_az 15 (çok güçlü: 50)
- sektör adı → sektor (tam listesi araç açıklamasında)
- BIST 30 → evren bist30
- ABD / Amerikan / S&P / Nasdaq hisseleri → evren abd (~60 büyük ABD şirketi; sektörler İngilizce değil Türkçe: Teknoloji, Yarı İletken, Finans, Sağlık…)
- hacim artışı / patlaması → sirala volumeRatio, sonuçta vol_ratio ≥ 1.5 olanları tut
- en çok yükselen/düşen (1A/3A/1Y) → sirala m1/-m1, m3/-m3, y1/-y1
- zirveye yakın → sonuçta from_52w_high ≥ -3% olanları tut; güçlü trend → adx ≥ 25
- Taramada karşılığı olmayan ölçütler (temettü, F/K…): ilk adayları `hisse_analizi` ile kontrol ederek uygula ya da uygulanamadığını açıkça söyle.

Kullanıcıya hangi filtreleri uyguladığını tek satırda yaz: `Filtre: …`.

## 2. Sonuç tablosu
En fazla 10 satır: Kod | Ad | Sektör | Fiyat | Gün % | Skor | RSI | Hacim x | 1A | 3A | Öne çıkan sinyal.
Sonuç yoksa: filtreyi nasıl gevşettiğini söyle ve gevşetilmiş sonucu ver.

## 3. Doğrulama
İlk 3 adayı `hisse_analizi` ile PARALEL kontrol et ve her biri için tek cümlelik "neden listede / dikkat" notu yaz (çelişen gösterge, zayıf hacim, yakın direnç vb.).

Sonunda: derinlemesine inceleme için `/borsa:hisse KOD` veya `/borsa:komite KOD` öner. _Yatırım tavsiyesi değildir._
