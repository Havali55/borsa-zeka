---
name: komite
description: "Bir BIST ya da ABD hissesi için çok ajanlı yatırım komitesi — teknik, temel, haber ve risk uzmanı alt ajanları paralel çalıştırır, görüşlerini tartıp güven düzeyli nihai karar ve işlem planı üretir. Kullanıcı bir hisse için derin araştırma, \"alınır mı\", \"komite\", \"detaylı rapor\" istediğinde kullan."
argument-hint: "<HİSSE KODU> [ek bağlam]"
---
# Yatırım Komitesi: $ARGUMENTS

Sen komite başkanısın. Hedef: **$0** için dört bağımsız uzman görüşünü toplayıp çelişkileri tartan, dürüst ve uygulanabilir bir karar raporu üretmek.

## 1. Hazırlık (paralel, kısa)
- `yatirimci_profili` (islem: oku) — kullanıcının risk/vade/sermaye bilgisi. Araç yoksa (uzak sürüm) atla ve genel bir profil varsay.
- `anlik_fiyat` ([$0]) — sembolün geçerli olduğunu doğrula. Geçersizse kullanıcıya bildir ve dur.
- Kullanıcıya tek satır yaz: "Komite toplanıyor: 4 uzman $0'ı paralel inceliyor…"

## 2. Uzmanları PARALEL çalıştır
TEK bir mesajda dört Agent çağrısı yap (sırayla değil, aynı anda):
- `teknik-analist` → "$0 için teknik analiz raporunu hazırla."
- `temel-analist` → "$0 için temel analiz raporunu hazırla."
- `haber-analisti` → "$0 için haber ve duyarlılık raporunu hazırla."
- `risk-yoneticisi` → "$0 için risk değerlendirmesini hazırla. Yatırımcı profili: <profil özetini buraya yaz ya da 'profil yok'>."
Kullanıcı ek bağlam verdiyse ($ARGUMENTS içinde $0'dan sonrası) her uzmana ilet.

## 3. Sentez (başkan)
Her raporun son satırındaki `DURUŞ` ve `İNANÇ` değerlerini oku. Sonra:
- Uzmanların uzlaştığı ve ayrıştığı noktaları belirle. Ayrışmayı gizleme; hangisinin kanıtı daha güçlü, açıkça tart.
- Nihai karar: **Güçlü Al / Al / Tut / Sat / Güçlü Sat** ve **güven %** (uzman inançlarının ve kanıt kalitesinin ağırlıklı yargısı; teknik ve risk sayısal kanıtına, haberde doğrulanmış olgulara daha çok ağırlık ver).
- `terminal_grafik` ($0, 1y) çağır.

## 4. Rapor biçimi (kullanıcıya)
```
## {SEMBOL} — Yatırım Komitesi Kararı: {KARAR} · güven %{N}
```
1. **Başkanın özeti** (3-4 cümle; tezin özü).
2. **Komite oyları** tablosu: Uzman | Duruş | İnanç | Tek cümle gerekçe.
3. Terminal grafiği (kod bloğunda, aracın çıktısı aynen).
4. **Boğa senaryosu** / **Ayı senaryosu** — her biri tetikleyici seviyelerle.
5. **İşlem planı** tablosu: giriş bölgesi, stop, hedef 1/2, ödül/risk, önerilen pozisyon büyüklüğü (profile göre).
6. **İzlenecek katalizörler** ve **bu kararı ne değiştirir**.
7. **Ayrışan görüş** (varsa): kim, neden.
8. Etkileşimli grafik: `hisse_analizi` çıktısındaki web_grafik bağlantısı (bir uzmanın raporunda varsa ya da kısa bir çağrıyla).
9. Son satır: _Bu rapor bilgilendirme amaçlıdır, yatırım tavsiyesi değildir._

## 5. Kaydet
Raporu (uzmanların tam raporları ekte olacak şekilde) `borsa-raporlar/{YYYY-MM-DD}-$0-komite.md` dosyasına yaz ve yolunu kullanıcıya söyle.
