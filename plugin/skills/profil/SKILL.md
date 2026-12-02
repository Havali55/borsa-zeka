---
name: profil
description: "Kullanıcının kalıcı yatırımcı profilini (risk toleransı, vade, sermaye, tek pozisyon sınırı, tercihler) oluşturur veya günceller; tüm analizler ve pozisyon büyüklüğü önerileri bu profile göre kişiselleşir."
argument-hint: "[ör. 'orta risk, uzun vade, 500 bin TL']"
disable-model-invocation: true
---
# Yatırımcı profili $ARGUMENTS

1. `yatirimci_profili` (oku) ile mevcut profili al.
2. Kullanıcı bilgileri argümanda verdiyse ($ARGUMENTS) doğrudan kaydet. Vermediyse AskUserQuestion ile tek seferde sor:
   - Risk toleransı: düşük / orta / yüksek
   - Vade: kısa (haftalar) / orta (aylar) / uzun (yıllar)
   - Tek pozisyon üst sınırı: %10 / %20 / %30
   - (İsteğe bağlı, serbest metin) yaklaşık sermaye ve tercihler (ör. temettü odaklı, belirli sektörlerden kaçınma)
3. `yatirimci_profili` (guncelle) ile kaydet.
4. Kaydedilen profili kısa bir tabloyla göster ve bundan sonra analizlerin buna göre kişiselleşeceğini söyle. Profil yalnızca bu bilgisayarda (~/.borsa-zeka) saklanır.
