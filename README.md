# maemae 🐾

Sokakta gördüğümüz kedileri fotoğraflayıp koleksiyon kartına dönüştürdüğümüz, binder'larda biriktirip birbirimizle takas ettiğimiz küçük bir iPhone uygulaması.

**Canlı adres:** https://adahardal.github.io/maemae/
(iPhone'da Safari'de aç → Paylaş → **Ana Ekrana Ekle**)

---

## Neler var?

- **Kartlar:** Common (gri) · Uncommon (soluk yeşil) · Rare (mavi) · Epic (mor, holo) · Mythic (metalik kırmızı, holo + parıltı) · Legendary (metalik altın, sedef + holo + parıltı). Her nadirliğin çerçeve rengi ve malzemesi farklı, kartın arka planı da seçilebiliyor. 3D döndürülüyor, arkasında 13 özellik için yıldız puanı, cinsiyet, yaş ve yorum var.
- **Kart açma:** nadirlik zarla belirleniyor (Common %36 / Uncommon %27 / Rare %18 / Epic %11 / Mythic %6 / Legendary %2, `ODDS`; şanslı zar: `LUCK_ODDS`) ya da elle seçiliyor (yeni kartta Legendary elle seçilemez). Kart 3D bir paketin içinden (`setupPack`) gizemli "?" kartı olarak çıkıyor.
- **Kütüphane:** rafta binder'lar, sallanan charm'lar, rozet sticker'ları. İçinde sayfa başına 9 kart.
- **🧬 Birleştir:** aynı nadirlikten 5 kart birleşip bir üst nadirlikte 1 kart oluyor. Üstündeki kedi 5 kediden rastgele biri, katmanlar yeniden atılıyor, diğer kartlar siliniyor.
- **🛡️ Sleeve'ler** (`SLEEVES`, `SHAPES`): dükkandan alınır (`addSleeve(tür, adet)` ileride özel paketler için de kullanılacak), kart sleeve'e konur (`card.sleeve`). Sleeve'deki kart birleştirilemez. Kart çıkarılınca sleeve yok olur. Kart takas edilirse sleeve'i de onunla gider.
- **🪟 Vitrin** (`DB.display`, 9 yer): sadece sleeve'deki kartlar konur. Takas edilen, silinen ya da sleeve'den çıkan kart vitrinden kendiliğinden iner. Arkadaşın vitrini onun kütüphanesinin en üstünde görünür.
- **Efekt ayarları:** hava durumu ve dönem efektleri Menü → Ayarlar'dan kapatılabilir (`DB.wxOff`, `DB.seasonOff`). Küçük etiketler hep kalır.
- **🐾 Yine gördük:** aynı kediyi 5 farklı günde görünce kart bir üst nadirliğe çıkıyor.
- **🗺️ Harita** (Leaflet + OpenStreetMap), **🏆 En iyiler**, **🏅 Ödüller** (rozetler, kedi sayısına göre ödül yolu, şans patisi), **🔥 seri**, **🎂 yıl dönümleri**, **🎄 mevsim çerçeveleri**, **🔊 sesler**, **📤 kartı resim olarak paylaşma**.
- **🔄 Takas:** arkadaş kodu ile eşleşme, birbirinin kütüphanesine bakma, takas ya da hediye teklifi, kabul/ret.
- **📅 Günlük görevler** (`QUESTS`, her gün 3 tane, hepsi bitince şans patisi), **🧭 harita keşfi** (sis; her kedi ~1 km'lik kareyi açar), **🌦️ hava durumu** (Open-Meteo, konum ~1 km'ye yuvarlanarak), **🌈 shiny kedi** (`SHINY_ODDS`), **🎨 uygulama arka plan rengi** (`THEMES`).
- **💎 Pati puanı ve 🛍️ Kedi dükkanı:** sadece zarla açılan kartlar puan getirir (`RPAWS`, `cardPaws`); puan kartın değil açan kişinin cüzdanına yazılır (`DB.paws`). Dükkan: `SHOP`.
- **Yıldızlar:** boş bırakılan özellik "bilinmiyor" sayılır, puan bilinenlerin ortalamasıdır (`score()`).
- **Arkadaşla:** kartla not gönderme, 🎁 sürpriz paket (`packs` tablosu, `open_pack`), 🔎 kedi avı (`hunts` tablosu, `hunt_ping` mesafeyi sunucuda hesaplar).

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | **Uygulamanın tamamı.** HTML + CSS + JavaScript tek dosyada. Framework yok, derleme yok. |
| `card3d.js` | Yakından açılan kartın gerçek 3D hali (Three.js). Görünüm ayarları en üstteki `CONFIG` içinde. 3D açılmazsa CSS kartı kalır. |
| `card3d-paint.js` | HTML kartı 3D için resme ve folyo maskesine çevirir. Yerleri CSS'ten okur. |
| `card3d-fx.js` | 3D kartın hareketli efektleri: sim, kar, yağmur, mevsim taneleri, ışınlar, gökkuşağı, shiny kedi. |
| `card3d-sleeve.js` | 3D sleeve: şeffaf plastik, renkli kenar, kabarık süsler. |
| `card3d-mats.js` | 108 materyal (karbon fiber, kırık buz, ejderha pulu…) ve konabildikleri kart parçaları. |
| `card3d-looks.js` | Nadirliklere özel görünüm ayarları. Atölyeden kopyalanan ayarlar buraya yazılır. Şu an boş. |
| `atolye.html`, `atolye.bat`, `atolye.command` | **Kart atölyesi:** kod yazmadan kart tasarlama sayfası, sadece bilgisayarda (localhost) çalışır. Windows'ta `atolye.bat`'a, Mac'te `atolye.command`'a çift tıkla. |
| `vendor/three/`, `assets/*.hdr` | Three.js 0.188.0 ve stüdyo ışığı. Sadece ilk kart açılınca iner. |
| `supabase.sql` | Veritabanı: tablolar, güvenlik kuralları (RLS), takas fonksiyonları. |
| `manifest.webmanifest`, `apple-touch-icon.png`, `icon-512.png`, `icon.svg` | Ana ekrana eklenince görünen isim ve ikon. |

### `index.html` içinde nerede ne var?

Dosyada bölümler `/* ---------- isim ---------- */` başlıklarıyla ayrılmış. Editörde bu başlıkları aratarak hızlıca bulabilirsin.

- **CSS:** `library / shelf`, `binder cover`, `overlays`, `card` (nadirlik temaları `.card[data-r=...]`), `forms`, `fame`, sonra mevsim, bilmece ve takas stilleri.
- **HTML:** her ekran bir `<div class="overlay" id="...">` (binderView, viewer, editor, tradeView…). `.show` sınıfı eklenince açılıyor.
- **JS:**
  - `GIFT` / `CLOUD`: hediye kartı ayarı ve Supabase adresi/anahtarı (en üstte)
  - `constants`: nadirlikler, `STATS` (kartın arkasındaki puanlar), `CHARMS`, `REWARDS`, `BADGES`, binder renkleri, çizim kediler
  - `storage`: yerel kayıt (IndexedDB), `seed()` örnek veriler, `migrate()` eski veriyi yeni alanlara uyarlama
  - `card markup`: `frontHTML` / `backHTML`, kartın önü ve arkası
  - `card viewer`: 3D döndürme, hareket (gyro) modu, gizemli kart açılışı
  - `card editor`, `binder editor`, `awards`, `map`, `share card as image` (canvas ile PNG çizimi), `sounds` (Web Audio, ses dosyası yok), `quiz`
  - `cloud`: Supabase senkronizasyonu ve takas

## Bilgisayarda çalıştırma

```bash
git clone https://github.com/adahardal/maemae.git
cd maemae
python3 -m http.server 5173
```

Sonra `http://localhost:5173` adresini aç. (Dosyayı çift tıklayıp `file://` ile açınca bazı şeyler çalışmaz, küçük bir sunucu gerekiyor.)

İpuçları:
- Telefon gibi görmek için tarayıcının geliştirici araçlarında mobil görünümü aç.
- Yerel veriyi sıfırlamak için konsola `await store.set('data', undefined); location.reload()` yaz.
- Kamera, konum ve hareket sensörü sadece **https** adreslerde (canlı site) ya da `localhost`'ta çalışıyor. Telefonda ev Wi-Fi'ı üzerinden `http://<bilgisayar-ip>:5173` ile açınca bunlar çalışmaz.

## Yayınlama

Site **GitHub Pages** ile `main` dalından yayınlanıyor. `main`'e push edilen her değişiklik **1–2 dakika içinde ikimizin telefonuna gidiyor.**

Bu yüzden:
1. Yeni bir şey denerken **ayrı bir dal** aç: `git checkout -b yeni-ozellik`
2. Bilgisayarda dene.
3. Çalışınca `main`'e birleştir (Pull Request ile ya da `git merge`).

iPhone bazen eski hali bir süre aklında tutuyor. Güncelleme görünmezse uygulamayı tamamen kapatıp yeniden aç.

## Veriler nasıl saklanıyor?

- **Telefonda:** her şey IndexedDB'de (`store.get/set('data')`). Uygulama internet olmadan da çalışıyor.
- **Bulutta (Supabase):** her telefon şifresiz, **anonim** bir hesapla giriyor. Kartlar ve binder'lar `cards` / `binders` tablolarına JSON olarak yükleniyor (`data` sütunu). Senkronizasyon şöyle çalışıyor:
  - `persist()` her değişiklikten 1,5 sn sonra `refreshCloud()`'u çağırıyor. Uygulama açıkken ayrıca her 20 saniyede bir ve uygulamaya geri dönünce de çalışıyor.
  - `pushLocal()`: değişen kartları ve binder'ları yüklüyor. Hangisinin değiştiğini kartın içeriğinden hesaplanan bir özetle (`DB.sync`) anlıyor.
  - `pullMine()`: sunucuda bana ait kartları çekiyor. Takasla gelen kart eklenir, takasla giden kart silinir.
  - Örnek kediler (`sample: true`) buluta yüklenmez.
- **Güvenlik (RLS):** herkes sadece kendi kartlarını değiştirebilir. Arkadaşının kartlarını görebilir ama değiştiremez. Takası sadece `respond_trade` fonksiyonu yapıyor ve kartların sahibini tek seferde değiştiriyor.
- ⚠️ Hesap telefona bağlı. Uygulama ana ekrandan silinirse ya da Safari verisi temizlenirse o hesaba geri dönülemiyor. Safari'den ve ana ekrandan açılan uygulama da **ayrı hesap** gibi davranıyor.

### Veritabanını değiştirmek

`supabase.sql` dosyası tekrar tekrar çalıştırılabilecek şekilde yazıldı. Değişikliği dosyaya ekleyip Supabase panelinde **SQL Editor**'de çalıştır. Panele erişim için proje sahibinin seni **Organization → Team** kısmından davet etmesi gerekiyor.

Koddaki `sb_publishable_...` anahtarı gizli değil, tarayıcıda durması normal. **`service_role` / `secret` anahtarı asla koda ya da repoya konmamalı.**

## Sık yapılacak değişiklikler

- **3D kart:** `card3d.js` ya da `card3d-paint.js` / `card3d-fx.js` değişince `?v=` sayısını artır (`index.html` ve `card3d.js`), yoksa telefonlar bir süre eski dosyayı kullanır.
- **Kartın arkasına yeni puan eklemek:** `STATS` listesine `['anahtar', 'Görünen ad']` ekle.
- **Yeni charm:** `CHARMS` içine emoji ekle. Kilitli olsun istersen `CHARM_LOCK` ve `REWARDS`'a da ekle.
- **Yeni rozet:** `BADGES`'e ekle, kazanılma koşulunu `earnedBadges()` içine yaz.
- **Nadirlik şansları:** `ODDS` ve `LUCK_ODDS`.
- **Kart arka planları:** `BGS`. **Binder sticker'ları:** `STICKERS`.
- **Gizli sürprizler:** `BADGES` içinde 5. alanı `true` olanlar + `unlockSecret()` çağrıları. (Ne olduklarını README'ye yazmıyoruz, sürpriz kalsın 🤫)
- **Parlak desenler:** `drawTextures()` içinde çiziliyor (sedef ve fırçalı metal); minik simler `paintFlakes()` içinde, zamana göre değil kartın açısına göre parlıyor. Her kart saten bir **temel** ile başlar, efektler üstüne **katman** olarak eklenir. Kaç katman çıkacağı `LAYER_ODDS`, hangi yerler olacağı rastgele (`rollFx()`). Epic/Mythic/Legendary katmanları `FX` (temelde kalanlar kartta `fxOff`), Common/Uncommon/Rare katmanları `PLAIN_FX` (kartta `fx`).
- **Nadirlik görünümü:** CSS'te `.card[data-r=epic]` gibi bloklar. Paylaşılan resimdeki karşılığı JS'te `CV` içinde.
- **Hediye kartı:** `GIFT` ayarını doldurup `enabled: true` yap. Uygulamayı ilk açan kişi hediye kutusunu görür.

## Kullanılan dış kaynaklar

- Yazı tipleri: Google Fonts (Grandstander, Quicksand, Caveat)
- Harita: [Leaflet](https://leafletjs.com) 1.9.4 (cdnjs) + OpenStreetMap
- 3D kart: [Three.js](https://threejs.org) 0.188.0 (MIT, repoda) + stüdyo ışığı [Studio Small 09](https://polyhaven.com/a/studio_small_09) (Poly Haven, CC0)
- Bulut: [Supabase](https://supabase.com) (`@supabase/supabase-js` 2.110.0, jsDelivr)

---

Sevgiyle yapıldı 💕 · Claude Code ile birlikte yazıldı
