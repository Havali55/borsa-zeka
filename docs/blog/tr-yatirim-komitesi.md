---
title: "Borsa İstanbul için dört yapay zekâ uzmanından oluşan bir yatırım komitesi kurdum"
published: false
description: "Claude Code'u bir MCP sunucusu, paralel çalışan dört alt ajan ve uzmanları arasındaki ayrışmayı saklamayan bir başkanla BIST analistine dönüştürdüm. Nasıl çalışıyor, neleri bilerek kodda kilitledim, neler öğrendim."
tags: yapayzeka, claude, borsa, acikkaynak
cover_image: https://raw.githubusercontent.com/Havali55/borsa-zeka/main/docs/images/social-preview.png
canonical_url: https://github.com/Havali55/borsa-zeka
---

![Demo: Claude Code'da /borsa:hisse THYAO ve /borsa:komite TUPRS](https://raw.githubusercontent.com/Havali55/borsa-zeka/main/docs/images/demo.gif)

Genel amaçlı bir sohbet botuna bir BIST hissesini sorduğunuzda genelde iki şeyden biri olur. Ya kibarca cevap vermez ya da eğitim verisinden hatırladığı bir fiyatı büyük bir özgüvenle uydurur. İkisi de salı öğleden sonra ekrana bakan birinin işine yaramaz.

Bu yüzden **Borsa Zekâ**'yı yaptım: Claude Code'u Borsa İstanbul analistine dönüştüren açık kaynak bir eklenti. Merkezinde `/borsa:komite` komutu var. Dört uzman alt ajan bir hisseyi **aynı anda** inceliyor, bir başkan da görüşlerini tartıp karar veriyor. Başkanın bir görevi daha var: uzmanlar ayrıştığında bunu açıkça yazmak.

> Baştan söyleyeyim: Borsa Zekâ bir analiz aracıdır. Ürettiği hiçbir şey yatırım tavsiyesi değildir (SPK mevzuatı anlamında da).

## Temel kural: sayıyı Claude vermez

Dil modelleri piyasa hakkında akıl yürütmede iyi, piyasa verisini hatırlamada kötü. Eklentinin bir numaralı kuralı buradan çıkıyor: **her fiyat, gösterge ve haber bir araç çağrısından gelmek zorunda.** Modelin işi okumak, karşılaştırmak ve açıklamak.

Mimari de bu kurala göre kurulu. Tek bir analiz motoru (`src/lib`) üç yüzeye hizmet ediyor:

- **MCP sunucusu** (15 araç): esbuild ile tek bir dosyaya paketlenip eklentinin içinde geliyor. Kullanıcının Node dışında bir şey kurmasına gerek yok.
- **Next.js web uygulaması:** aynı fonksiyonlarla etkileşimli grafik, tarayıcı ve strateji testi sunuyor.
- **Uzak MCP uç noktası:** durumsuz (stateless) bir HTTP sunucusu. Bilgisayarında yerel kod çalıştıramayan istemciler için yalnızca okuma araçlarını açıyor.

Araç adları Türkçe (`hisse_analizi`, `piyasa_tarama`, `strateji_testi`…), çünkü ürün kullanıcıyla baştan sona Türkçe konuşuyor. Claude bununla hiç zorlanmıyor.

## Komite nasıl çalışıyor?

`/borsa:komite TUPRS` aslında kod değil, bir "skill", yani Markdown ile yazılmış bir talimat dosyası. Claude'a başkan rolünü verip dört adım uygulatıyor:

1. **Hazırlık:** varsa yatırımcı profili okunur, sembol canlı fiyatla doğrulanır.
2. **Uzmanlar paralel çalışır:** dört alt ajan **tek bir mesajda** başlatılır, böylece aynı anda çalışırlar:
   - **Teknik analist:** trend, momentum, hacim, destek/direnç. Bu hissede geçmişte hangi sistematik stratejinin gerçekten işe yaradığını backtest ile ölçer.
   - **Temel analist:** F/K, PD/DD, FD/FAVÖK, kârlılık, borçluluk ve sektördeki rakiplerle kıyas.
   - **Haber analisti:** şirket haberleri, KAP gündemi ve makro etkenler (TCMB, kur, Brent).
   - **Risk yöneticisi:** şeytanın avukatı. Ayı tezini kurar; volatilite, maksimum düşüş, VaR ve korelasyonu ölçer, pozisyon büyüklüğü önerir.
3. **Sentez:** her uzman raporunu makinenin okuyabileceği tek bir satırla bitirmek zorunda:
   ```
   DURUŞ: olumlu|olumsuz|nötr; İNANÇ: 0-100
   ```
   Başkan bu satırları okur, uzlaşılan ve ayrışılan noktaları bulur. Talimatta açıkça şu yazıyor: *ayrışmayı gizleme, kimin kanıtı daha güçlüyse onu açıkça tart.*
4. **Rapor:** sabit bir biçimde yazılır: oylar, grafik, tetikleyici seviyeli boğa ve ayı senaryoları, profile göre boyutlandırılmış işlem planı.

Tüpraş'la yapılan gerçek bir çalıştırma 2 dakika 37 saniye sürdü ve şunu üretti:

| Uzman | Duruş | İnanç | Gerekçe |
|---|---|---|---|
| Teknik | Nötr | 55 | SMA50 altında düşen tepeler, hacim teyidi yok |
| Temel | Olumlu | 60 | ROE %28, FD/FAVÖK 2,7, güçlü serbest nakit akışı |
| Haber | Olumlu | 62 | Çeyrek beklentiyi aştı, marj rehberliği yükseldi |
| Risk | Nötr | 55 | Volatilite %40, hedefe göre ödül/risk yalnızca 1,16 |

**Karar: Tut, güven %60.** Tez sağlam ama zamanlama teyitli değil. Başkan "al" demek yerine iki koşullu senaryo yazdı: belirli bir banda geri çekilmede alım ya da belirli bir seviyenin hacimle kırılmasında alım.

Bu ayrışma tasarımın bilinçli bir sonucu. Tek bir uzun komut verildiğinde model genelde tek bir özgüvenli tona kayıyor. İşi dar rollere bölüp birine özellikle karamsar olma görevi verince okunabilir bir gerilim ortaya çıkıyor. [Tam rapor repoda.](https://github.com/Havali55/borsa-zeka/blob/main/docs/examples/TUPRS-yatirim-komitesi.md)

## Talimata değil, koda bağladığım dürüstlük

Bazı şeyler modelin iyi niyetine bırakılamaz.

**Backtest geleceği göremez.** Sinyal günün kapanışında hesaplanır, işlem *ertesi günün* açılışında yapılır. Boşlukla açılan stoplar, istenen seviyeden değil açılış fiyatından gerçekleşir:

```ts
// önceki barın sinyalini bu barın açılışında uygula
if (!inPos && target[i - 1] === 1) { entryPrice = bar.open; /* ... */ }
// bar içi stop: aşağı boşlukla açılış, stop fiyatından değil açılıştan dolar
if (sl > 0 && bar.low <= entryPrice * (1 - sl))
  exit(i, Math.min(bar.open, entryPrice * (1 - sl)), "Zarar durdur");
```

**Veri, Claude'a gitmeden temizlenir.** Yahoo'nun BIST temel verileri tutarsız. Bazı şirketler (örneğin THY) finansallarını dolarla raporluyor ama hisse TL ile işlem görüyor. Bu durumda düz hesaplanan F/K ve PD/DD kur kadar yanlış çıkıyor. Motor para birimi farkını yakalıyor, fiyat bazlı oranları kurla düzeltiyor ve absürt değerleri modele iletmek yerine gizliyor.

**Skor bir özet, karar değil.** Bileşik teknik skor (-100 ile +100 arası) trendi %40, momentumu %30, hacmi %15, volatiliteyi %15 ağırlıkla topluyor. Claude'a verilen talimat da şu: skoru etiket gibi okuma, içindeki çelişkiyi söyle. Örneğin "trend güçlü ama momentum sönüyor".

**TL getirisi enflasyon içerir.** Performans gerektiğinde USD/TRY ve BIST 100'e göre değerlendiriliyor; nominal TL kazancı tek başına başarı sayılmıyor.

Gösterge ve backtest mantığının referans testleri var. CI her değişiklikte tip kontrolü, lint, testler ve paketlenmiş MCP sunucusunun uçtan uca duman testini çalıştırıyor.

## Bir Claude Code eklentisi yayınlarken öğrendiklerim

**1. Eklenti büyük ölçüde Markdown'dır.** Gerçek kod yalnızca MCP sunucusu. Ajanlar, komutlar, çıktı stili ve orkestrasyon düz yazı. İterasyonların çoğu TypeScript değil, talimat düzeltmekti.

**2. Terminalde grafik çok fark yaratıyor.** `terminal_grafik` aracı blok karakterlerle destek ve direnç işaretli bir fiyat grafiği çiziyor, Claude da bunu olduğu gibi gösteriyor. Çıktının en çok etkileyen kısmı bu oldu.

**3. Claude eklenti dizininin kuralları katı ama mantıklı.** Doğrulanmamış (Verified olmayan) kuruluşlar hook, yerel MCP sunucusu ya da script içeren eklenti gönderemiyor. Tam sürümü GitHub üzerinden dağıtmaya devam ettim. Dizin için ise aynı kaynaktan bir betikle hafif bir sürüm *ürettim*: ajanlar, komutlar ve **uzak** MCP sunucusu var, yerel kod yok.

Doğrulayıcı aklıma gelmeyecek bir şeyi de yakaladı: dizin sürümünün README'si, kullanıcıya *öbür* sürümü nasıl kuracağını anlatıyordu. Bu, "eklentinin beyan etmediği bir sunucu ekleme" sayılıyor. Çözüm, öbür sürümü kurulum komutu vermeden anlatmaktı.

**4. Demoyu tekrar üretilebilir yap.** README'deki GIF bir ekran kaydı değil. Bir HTML sahnesi Chrome DevTools Protocol ile kare kare çekilip ffmpeg'e veriliyor, içindeki her sayı gerçek bir çalıştırmadan geliyor. Çıktı biçimi değişirse demo tek komutla yeniden üretiliyor.

## Deneyin

Claude Code'da:

```
/plugin marketplace add Havali55/borsa-zeka
/plugin install borsa@borsa-zeka
```

Sonra tek hisse için `/borsa:hisse THYAO`, günlük piyasa özeti için `/borsa:brifing`, komiteyi toplamak için `/borsa:komite ASELS` yazın. API anahtarı gerekmiyor; veriler yaklaşık 15 dakika gecikmeli.

Kod MIT lisanslı: **[github.com/Havali55/borsa-zeka](https://github.com/Havali55/borsa-zeka)**. Temettü verisi, Ichimoku ve İngilizce çıktı modu için "good first issue" etiketli işler açık; katkılara açığım.

*Borsa Zekâ bir analiz aracıdır. Ürettiği hiçbir içerik yatırım tavsiyesi değildir.*
