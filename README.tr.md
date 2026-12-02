<div align="center">

<img src="plugin/.claude-plugin/icon.png" width="96" alt="Borsa Zekâ logosu" />

# Borsa Zekâ

**Claude Code'u Borsa İstanbul analistine dönüştürür.**
Canlı BIST verisi (ve ABD hisseleri), 15 MCP aracı ve çok ajanlı bir yatırım komitesi, doğrudan terminalinde.

[![CI](https://github.com/Havali55/borsa-zeka/actions/workflows/ci.yml/badge.svg)](https://github.com/Havali55/borsa-zeka/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-22c3a0.svg)](LICENSE)
[![Claude Code eklentisi](https://img.shields.io/badge/Claude%20Code-eklenti-f2b33d.svg)](#30-saniyede-kurulum)
[![MCP](https://img.shields.io/badge/MCP-15%20ara%C3%A7-6ea8fe.svg)](#araçlar)
[![Glama score](https://glama.ai/mcp/servers/Havali55/borsa-zeka/badges/score.svg)](https://glama.ai/mcp/servers/Havali55/borsa-zeka)
[![mcptry](https://mcptry.com/badge/io.github.Havali55/borsa-zeka)](https://mcptry.com/servers/io.github.Havali55/borsa-zeka)

[English](README.md) · **Türkçe**

<p>
  <img src="docs/images/demo.gif" width="860" alt="Demo: eklentiyi kur, /borsa:hisse THYAO ile terminal grafikli tek hisse analizi, ardından /borsa:komite TUPRS ile dört uzman alt ajanın paralel çalıştığı yatırım komitesi" />
</p>

<sub>Gerçek çıktılar, hızlandırılmış · <a href="https://github.com/Havali55/borsa-zeka/releases/download/v1.0.0/borsa-zeka-demo.mp4">50 saniyelik tam video (MP4, 1080p)</a> · <a href="https://dev.to/havali55/i-built-an-investment-committee-of-four-claude-subagents-for-borsa-istanbul-4fgp">Nasıl çalışıyor (makale, EN)</a></sub>

</div>

---

```
/plugin marketplace add Havali55/borsa-zeka
/plugin install borsa@borsa-zeka
```

Sonra Claude Code'a borsayla ilgili istediğini sor ya da komiteyi topla:

<p align="center">
  <img src="docs/images/komite-terminal.png" width="760" alt="/borsa:komite TUPRS — dört uzman alt ajan paralel analiz eder, başkan güven düzeyli karar, senaryolar ve işlem planı yazar" />
</p>

> `/borsa:komite TUPRS` komutunun gerçek çıktısı. Dört uzman alt ajan (teknik, temel, haber, risk) canlı veriyle **paralel** çalıştı ve 2,5 dakikada bitirdi. Başkan aralarındaki ayrışmayı tarttı ("tez sağlam, zamanlama henüz teyitli değil") ve profile göre boyutlandırılmış bir işlem planı yazdı. [Tam raporu oku →](docs/examples/TUPRS-yatirim-komitesi.md)

## Neden?

Genel bir yapay zekâya BIST hissesi sorduğunda ya eski ya da uydurma rakamlar alırsın. Borsa Zekâ, Claude'a **gerçek araçlar ve bir yöntem** verir:

- **Uydurma rakam yok.** Her fiyat, gösterge ve haber bir araç çağrısından gelir (Yahoo Finance kotasyon ve temel veriler; KAP dahil Türkçe haberler).
- **Gerçek bir analiz motoru.** 16 gösterge (Wilder RSI, MACD, ADX/DMI, Bollinger, Stokastik, MFI, CCI, Williams %R, ATR, Supertrend, OBV…), −100…+100 bileşik skor, destek/direnç kümeleri, beta, VaR, Sharpe ve Sortino. Göstergeler referans değerlerle test edilir.
- **Dürüst backtest.** Sinyal kapanışta oluşur, işlem ertesi gün açılışta yapılır (ileriye bakma yok). Komisyon, stop/hedef ve al-tut kıyası dahildir.
- **Çok ajanlı muhakeme.** Risk yöneticisi alt ajanı bilerek ayı tezini savunur; başkan bunu tartmak zorundadır.
- **ABD hisseleri de var.** `AAPL`, `NVDA`, `BRK-B` her komutta çalışır ve her hisse kendi piyasasının ölçütleriyle analiz edilir: S&P 500'e göre beta, USD risksiz faizi, New York seans saatleri, İngilizce haberler, ~60 hisselik ABD tarayıcısı (`/borsa:tara ABD yarı iletken`) ve karma portföyde TL'ye çevrilen USD pozisyonlar.
- **Seni tanır.** Portföyün, izleme listen ve yatırımcı profilin oturumlar arasında saklanır; her oturum piyasa bağlamıyla başlar.
- **API anahtarı gerekmez.** Beyin Claude Code'dur; eklenti kendi kendine yeten bir pakettir (`npm install` yok).

## 30 saniyede kurulum

Gereksinimler: [Claude Code](https://claude.com/claude-code) ve Node.js 20+.

```
/plugin marketplace add Havali55/borsa-zeka
/plugin install borsa@borsa-zeka
```

Claude Code'u yeniden başlat (ya da `/reload-plugins`). İsteğe bağlı:

```
/borsa:durum-satiri              # Claude Code'un alt satırında canlı BIST şeridi
/borsa:profil                    # risk profilin → kişiselleştirilmiş pozisyon büyüklüğü
/output-style Borsa Analisti     # tüm cevaplar analist üslubunda
```

<p align="center"><img src="docs/images/statusline.png" width="760" alt="Durum satırı: BIST100, USD/TRY, EUR/TRY, altın, seans durumu" /></p>

### Claude Desktop

[`borsa-zeka.mcpb`](https://github.com/Havali55/borsa-zeka/releases/latest/download/borsa-zeka.mcpb) dosyasını indir ve çift tıkla (ya da Ayarlar → Uzantılar'a sürükle). Aynı 15 araç, kurulum gerektirmez.

### claude.ai ve Claude mobil (uzak, kurulumsuz)

Ayarlar → Bağlayıcılar → **Özel bağlayıcı ekle**, URL: `https://borsa-zeka.vercel.app/api/mcp`. HTTPS üzerinden 12 analiz aracı; sunucuda veri saklanmaz (kayıtlı portföy/izleme/profil araçları yerelde kalır).

### Önce Glama'da deneyin

Sunucu [Glama](https://glama.ai/mcp/servers/Havali55/borsa-zeka)'da listeleniyor: kurmadan önce tüm araçları ve şemalarını inceleyebilir, kalite puanına bakabilir ve [MCP Inspector](https://glama.ai/mcp/inspector) ile çevrimiçi deneyebilirsiniz.

[![borsa-zeka MCP sunucusu](https://glama.ai/mcp/servers/Havali55/borsa-zeka/badges/card.svg)](https://glama.ai/mcp/servers/Havali55/borsa-zeka)

### Diğer MCP istemcileri

```json
{ "mcpServers": { "borsa": { "command": "node", "args": ["/yol/borsa-zeka/plugin/server/server.mjs"] } } }
```

## Komutlar

| Komut | Ne yapar |
|---|---|
| `/borsa:komite THYAO` | **Yatırım komitesi.** Teknik, temel, haber ve risk alt ajanları paralel çalışır. Başkan; güven düzeyli karar, boğa/ayı senaryoları, boyutlandırılmış işlem planı, katalizörler ve ayrışan görüşü yazar, Markdown olarak kaydeder. |
| `/borsa:brifing` | Sabah brifingi: endeksler, kur, piyasa genişliği, sektör rotasyonu, öne çıkanlar, gündem ve senin pozisyonların. |
| `/borsa:hisse ASELS` | Tek hisse için hızlı ve eksiksiz okuma, terminal grafiğiyle. |
| `/borsa:tara aşırı satımdaki bankalar` | ~120 BIST hissesinde doğal dille tarama; ilk adaylar yeniden doğrulanır. |
| `/borsa:portfoy 100 THYAO 290'dan aldım` | İşlemleri doğal dille kaydet; risk, yoğunlaşma, zayıf halkalar, öneriler. |
| `/borsa:strateji TUPRS` | Strateji laboratuvarı: 7 strateji, parametre denemesi, 2Y–5Y sağlamlık ve aşırı uyum kontrolü. |
| `/borsa:karsilastir AKBNK GARAN YKBNK` | Yan yana kıyas: skor, değerleme, getiri/risk, korelasyon. |
| `/borsa:komite NVDA` | ABD hisselerinde de çalışır. İki borsada da olan bir kod varsayılan olarak BIST'tir; ABD için sonuna `.US` ekle. |

Komut şart değil. "ASELS alınır mı?", "Bugün hangi sektörler güçlü?" gibi düz sorular da çalışır; Claude araçları kendisi seçer.

## Nasıl çalışır?

```mermaid
flowchart LR
  U[Sen · Claude Code] -->|/borsa:komite THYAO| C[Başkan · ana ajan]
  C --> T[teknik-analist]
  C --> F[temel-analist]
  C --> N[haber-analisti]
  C --> R[risk-yoneticisi]
  T & F & N & R --> M[(borsa MCP sunucusu<br/>15 araç)]
  M --> E[Analiz motoru<br/>göstergeler · skor · backtest · tarayıcı]
  E --> Y[Yahoo Finance]
  E --> G[Google News / KAP]
  M <--> S[(~/.borsa-zeka<br/>portföy · izleme · profil)]
  W[Web uygulaması] <--> S
  W --> E
```

### Araçlar

`piyasa_ozeti` · `anlik_fiyat` · `hisse_analizi` · `terminal_grafik` · `fiyat_gecmisi` · `piyasa_tarama` · `sektor_gorunumu` · `strateji_testi` · `strateji_karsilastir` · `hisse_karsilastir` · `haberler` · `portfoy_analizi` · `portfoy_guncelle` · `izleme_listesi` · `yatirimci_profili`

## Web uygulaması (isteğe bağlı görsel eşlikçi)

Aynı motor, aynı portföy: Claude Code'da eklediğin işlem web'de de görünür.

```bash
git clone https://github.com/Havali55/borsa-zeka.git && cd borsa-zeka
npm install && npm run dev     # http://localhost:3000
```

| Hisse sayfası | Piyasa ısı haritası |
|---|---|
| ![Hisse](docs/images/hisse.png) | ![Piyasa](docs/images/piyasa.png) |
| **Tarayıcı** | **Strateji testi** |
| ![Tarayıcı](docs/images/tarayici.png) | ![Strateji](docs/images/strateji.png) |

## Sık sorulanlar

**Anthropic API anahtarı gerekiyor mu?** Hayır, model Claude Code'un kendisi. (Web uygulamasındaki isteğe bağlı sohbet `ANTHROPIC_API_KEY` ister.)

**Veriler nereden?** Yahoo Finance (≈15 dk gecikmeli) ve Google News RSS. Ücretsiz kaynaklar oldukları için zaman zaman eksik olabilirler. USD raporlayan şirketlerde (ör. THY) fiyat oranları kurla düzeltilir, absürt F/K değerleri gizlenir.

**Alım satım yapar mı?** Hayır. Analiz eder, asla emir vermez.

**Verilerim nerede?** Yalnızca kendi bilgisayarında: `~/.borsa-zeka/kullanici.json`.

## Yol haritası

- [ ] İngilizce çıktı modu ([#3](https://github.com/Havali55/borsa-zeka/issues/3))
- [ ] Ichimoku bulutu ve yeni göstergeler ([#1](https://github.com/Havali55/borsa-zeka/issues/1))
- [ ] Temettü verisi ve temettü taraması ([#2](https://github.com/Havali55/borsa-zeka/issues/2))
- [ ] Fiyat ve sinyal alarmları ([#5](https://github.com/Havali55/borsa-zeka/issues/5))
- [ ] VİOP vadelileri ([#4](https://github.com/Havali55/borsa-zeka/issues/4))
- [x] ABD hisseleri (v1.1): S&P 500 betası, USD risksiz faizi, ABD tarayıcısı, İngilizce haberler, çok para birimli portföy
- [x] claude.ai için uzak (barındırılan) MCP sunucusu: `https://borsa-zeka.vercel.app/api/mcp`

## Katkı

Yeni göstergeler, veri kaynakları, alt ajanlar, komutlar ve çeviriler memnuniyetle karşılanır. Ayrıntı için [CONTRIBUTING.md](CONTRIBUTING.md).

Borsa Zekâ işine yaradıysa bir ⭐ başkalarının da bulmasına yardım eder.

## Yasal uyarı

Borsa Zekâ bilgilendirme ve eğitim amaçlı bir araçtır, **yatırım tavsiyesi değildir.** Skorlar, sinyaller ve komite kararları gecikmeli kamuya açık verilerden üretilir ve hatalı olabilir. Piyasalar kayıp riski taşır. Kararlarını kendin ver ya da lisanslı bir danışmana başvur.

<sub>MIT © Havali55 · Borsa İstanbul, Yahoo veya Anthropic ile bağlantılı değildir.</sub>
