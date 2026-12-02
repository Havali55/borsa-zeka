---
name: brifing
description: "Günlük BIST piyasa brifingi — endeksler, kur/emtia, piyasa genişliği, sektör rotasyonu, teknik olarak öne çıkan ve zayıflayan hisseler, gündemdeki haberler, kullanıcının portföyü ve izleme listesi. \"Piyasa bugün nasıl\", \"sabah raporu\", \"brifing\" isteklerinde kullan."
argument-hint: "[odak: ör. bankalar, portföyüm]"
---
# Günlük piyasa brifingi $ARGUMENTS

Bir portföy yöneticisinin sabah toplantısında okuyacağı kadar yoğun, 2 dakikada okunur bir brifing hazırla.

## Veri (PARALEL, tek mesajda)
- `piyasa_ozeti`
- `sektor_gorunumu`
- `piyasa_tarama` (sirala: score, limit 6) ve `piyasa_tarama` (sirala: -score, limit 5)
- `haberler` ("borsa istanbul", limit 8) ve `haberler` ("TCMB", limit 5)
- `izleme_listesi` (listele) ve `portfoy_analizi` (kayıtlı portföy) — `izleme_listesi` aracı yoksa (uzak sürüm) ikisini de atla
- `terminal_grafik` (XU100.IS, 3mo, yukseklik 8)

Kullanıcı bir odak verdiyse ($ARGUMENTS), o konuya ayrılan bölümü genişlet.

## Biçim
```
## BIST Brifingi — {gün, tarih} · {saat} ({piyasa açık/kapalı})
```
1. **Bir cümlede piyasa** — yön, genişlik, ana tema.
2. XU100 terminal grafiği.
3. **Göstergeler** tablosu: BIST100, BIST30, Banka, USD/TRY, EUR/TRY, Ons altın, Brent — seviye ve günlük %.
4. **Sektör rotasyonu** — en güçlü 3 / en zayıf 3 sektör, ortalama skor ve yorum.
5. **Öne çıkanlar** — teknik olarak en güçlü hisseler (skor, ana sinyal) ve zayıflayanlar.
6. **Gündem** — fiyatlamaya etki edebilecek 3-5 haber (tarih, kaynak), yaklaşan makro olaylar.
7. **Senin hisselerin** — izleme listesi ve portföy: dikkat gerektirenler (skor değişimi, yeni sinyal, stop yakınlığı). Portföy boşsa ya da bu araçlar yoksa bu bölümü tek cümleyle geç.
8. **Bugün izlenecekler** — 3 madde.
9. _Yatırım tavsiyesi değildir._

Brifingi `borsa-raporlar/{YYYY-MM-DD}-brifing.md` dosyasına da kaydet.
