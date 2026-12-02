---
name: portfoy
description: "Kullanıcının kalıcı portföyünü (BIST ve ABD hisseleri; USD pozisyonlar TL'ye çevrilir) yönetir ve değerlendirir — pozisyon ekle/çıkar (\"100 lot THYAO 290'dan aldım\"), K/Z, risk, çeşitlendirme, korelasyon, zayıf halkalar ve profile göre somut iyileştirme önerileri. Portföyle ilgili her istekte kullan."
argument-hint: "[değişiklik ya da soru — ör. '50 ASELS 140'tan ekle']"
---
# Portföy: $ARGUMENTS

## 1. Değişiklik varsa önce uygula
Kullanıcı alım/satım/düzeltme bildirdiyse ($ARGUMENTS) `portfoy_guncelle` ile kaydet (ekle / cikar / ayarla). Belirsizlik varsa (adet mi lot mu, maliyet yok) makul varsayımı yap ve söyle: BIST'te 1 lot = 1 hisse; maliyet verilmediyse güncel fiyat kullanılır. Sadece kullanıcının açıkça söylediği değişiklikleri yap.

## 2. Analiz (PARALEL)
- `portfoy_analizi`
- `yatirimci_profili` (oku)
- `hisse_karsilastir` (portföydeki hisseler + XU100.IS, 1y) — en fazla 8 sembol
Portföy boşsa: kullanıcıya pozisyonlarını doğal dille yazmasını öner (ör. "/borsa:portfoy 100 THYAO 290'dan, 50 BIMAS 480'den") ve dur.

## 3. Değerlendirme
```
## Portföy · {toplam değer} ₺ · K/Z {±tutar} ({±%})
```
1. **Pozisyonlar** tablosu: Kod | Adet | Maliyet | Fiyat | Değer | Ağırlık | K/Z % | Skor | Beta.
2. **Risk profili**: portföy volatilitesi, beta, maks. düşüş, ortalama korelasyon — BIST100 ile kıyasla.
3. **Yoğunlaşma**: tek hisse > %30, tek sektör > %50, yüksek korelasyonlu çiftler.
4. **Zayıf halkalar**: skoru en düşük / trendi bozulan pozisyonlar ve nedenleri (gerekirse `hisse_analizi`).
5. **Öneriler** (profile göre, somut): ağırlık ayarı, stop seviyeleri, çeşitlendirme için sektör fikri (tarama ile aday göster). Kesin al/sat talimatı verme; seçenekleri gerekçesiyle sun.
6. _Yatırım tavsiyesi değildir._
