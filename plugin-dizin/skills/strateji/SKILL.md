---
name: strateji
description: "Bir BIST ya da ABD hissesi için strateji laboratuvarı — tüm sistematik stratejileri geriye dönük test eder, en iyisinin parametrelerini dener, farklı dönemlerde tutarlılığını sınar ve aşırı uyum (overfitting) riskini dürüstçe değerlendirir."
argument-hint: "<SEMBOL> [strateji fikri]"
---
# Strateji laboratuvarı: $ARGUMENTS

Amaç: **$0** için "hangi kural tabanlı yaklaşım geçmişte gerçekten işe yaradı ve buna ne kadar güvenebiliriz?" sorusunu cevaplamak.

## 1. Tarama (PARALEL)
- `strateji_karsilastir` ($0, 5y)
- `strateji_karsilastir` ($0, 2y)
- `hisse_analizi` ($0, temel_veriler false) — mevcut rejim (trend/yatay, volatilite)

## 2. İnce ayar (en iyi 1-2 strateji için)
Varsayılan parametrelerin etrafında 3-4 makul varyasyonu `strateji_testi` ile PARALEL dene (ör. sma_cross 20/50, 50/200, 10/30; supertrend çarpan 2/3/4). Zarar durdur (%8) eklemenin etkisini de dene. Kullanıcı bir strateji fikri verdiyse onu da test et.

## 3. Sağlamlık
- 5Y'de iyi olan, 2Y'de de iyi mi? Parametre değiştiğinde sonuç çöküyor mu (kırılgan = aşırı uyum işareti)?
- İşlem sayısı az mı (<10 işlem → istatistiksel olarak zayıf)?
- Al-tut'u geçemiyorsa ama düşüşü belirgin azaltıyorsa bunu risk-ayarlı fayda olarak değerlendir.

## 4. Rapor
1. **Sonuç cümlesi** — en sağlam yaklaşım ve neden.
2. Karşılaştırma tablosu (5Y ve 2Y): Strateji | Toplam | CAGR | Maks. düşüş | Sharpe | İşlem | Kazanma %.
3. İnce ayar sonuçları ve sağlamlık yorumu.
4. **Şu anki sinyal** — seçilen strateji şu an pozisyonda mı, son işlem ne zaman?
5. Uyarılar: komisyon/kayma, TL enflasyonu, geçmişin geleceği garanti etmemesi.
_Yatırım tavsiyesi değildir._
