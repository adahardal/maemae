# maemae — oturum devri

Yeni bir oturum sadece bu dosyayı okuyarak devam edebilsin diye yazıldı. Geliştirici için ayrıntılı tanıtım `README.md`'de.

## Amaç

Sokakta görülen kedilerin fotoğrafını çekip **nadirlik seviyeli koleksiyon kartına** çeviren, kartları binder'larda biriktirip **arkadaşlarla takas edilen** bir iPhone web uygulaması (PWA). Ada, erkek arkadaşı **Kuzey** için hediye olarak başlattı; şimdi ikisi birlikte geliştiriyor. Arayüz **Türkçe**, tarz **sevimli / pastel**.

- Canlı: https://adahardal.github.io/maemae/ (Safari → Paylaş → Ana Ekrana Ekle)
- Repo: https://github.com/adahardal/maemae (herkese açık; `main` = canlı)

## Kişiler ve çalışma şekli

- **Ada** (`adahardal`): proje sahibi, bu oturumlarda Claude ile çalışıyor. Türkçe konuşuyor.
- **Kuzey** (`shmackass`, collaborator): kendi bilgisayarında (Windows) kendi Claude'u ile çalışıyor. `beforePush` dalında geliştirip hazır olunca `main`'e gönderiyor. 3D kart, WebGL paket, birleştirme, katman efektleri, otomatik güncelleme, sleeve, vitrin ve kart atölyesi onun işi.
- **Her işe başlamadan `git pull --ff-only`** yap; Kuzey sık push ediyor. Onun kodunu bozmadan üstüne ekle.
- `main`'e push edilen her şey ~1 dk içinde ikisinin telefonuna gider (uygulama yeni sürümü kendisi algılayıp yenilenir).
- Commit sonuna: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Bu repoda git e-postası gizli adres: `266978874+adahardal@users.noreply.github.com` (yerel `git config`; global ayar hâlâ okul e-postası, onu değiştirme).

## Teknoloji ve klasör yapısı

Derleme yok, framework yok. Her şey statik dosya; GitHub Pages'te yayında.

| Yol | Ne |
|---|---|
| `index.html` (~4400 satır) | Uygulamanın neredeyse tamamı: HTML + CSS + JS. Bölümler `/* ---------- isim ---------- */` başlıklarıyla ayrılmış. |
| `card3d.js`, `card3d-fx.js`, `card3d-paint.js` | Kuzey: açılan kartın gerçek 3D hali (Three.js). `index.html` içinde `start3D()` ile yüklenir; başarısız olursa CSS kart kalır. Bir 3D dosyası değişince `?v=` sayısı her yerde birlikte artırılır: `index.html` (`load3D` ve `openKit`), `card3d.js`, `card3d-fx.js`, `card3d-box.js`, `atolye.html`, `atolye-thumbs.js`. |
| `card3d-sleeve.js` | Kuzey: 3D sleeve (şeffaf plastik, renkli kenar, kabarık süsler). |
| `card3d-box.js` | Kuzey: özel seri paketin 3D kutusu ve açılışı. |
| `card3d-mats.js` | Kuzey: 202 materyal (10 grup) ve konabildikleri 9 kart parçası. Her kart sadece kullandığı materyalleri derler (`matCode`), liste uzasa da telefon yavaşlamaz. |
| `atolye-thumbs.js` | Kuzey: atölyedeki materyal resimleri. Uygulama bunu yüklemez. |
| `card3d-looks.js` | Kuzey: nadirliğe göre özel görünüm ayarları (`LOOKS`). **Şu an boş**, yani kartlar standart görünümde. |
| `atolye.html`, `atolye.bat` (Windows), `atolye.command` (Mac) | Kuzey: kart atölyesi, sadece bilgisayarda. Aşağıda "Kart atölyesi" bölümüne bak. |
| `vendor/three/` | Three.js 0.188.0 (MIT) ve HDRLoader, repoda. |
| `assets/studio_small_09_512.hdr` | 3D ışık (Poly Haven, CC0). |
| `sw.js` | Sadece bildirim gösteren service worker; önbellek yok (bilerek). |
| `manifest.webmanifest`, `icon*.png`, `apple-touch-icon.png` | Ana ekran ikonu/adı. |
| `supabase.sql` | Bütün veritabanı kurulumu. **Tekrar çalıştırılabilir** (idempotent). Supabase panelinde SQL Editor'e yapıştırılıp Run ile uygulanır. |
| `fix-recovery.sql` | Tek seferlik düzeltme; **zaten uygulandı**, içeriği `supabase.sql`'de de var. |
| `supabase/functions/push/index.ts` | Bildirim gönderen Edge Function (Deno, `web-push`). |
| `push-keys.local.txt` | VAPID gizli anahtarı. **gitignore'da, sadece Ada'nın Mac'inde.** Supabase'e secret olarak yüklendi. |
| `.claude/launch.json` | Yerel sunucu: `python3 -m http.server 5173` (gitignore'da). |

### Bulut: Supabase

- Proje: **maemae**, ref `xtelbnvbdhshyomfowae`, URL `https://xtelbnvbdhshyomfowae.supabase.co`, publishable key `index.html`'de `CLOUD` sabitinde (gizli değil). `service_role` / secret anahtar asla koda girmez.
- Giriş: **anonim** (şifresiz). Herkes kendi profilini alır (trigger). Kurtarma kodu ile yeni telefona taşınır.
- Tablolar: `profiles` (name, code=6 haneli arkadaş kodu, `extra` jsonb = rozet/hak/görev/ayar yedeği), `friends`, `cards` (id, owner, data jsonb), `binders` (owner+id, data), `trades` (+`note`), `packs` (sürpriz paket), `hunts` (kedi avı), `recovery` (bcrypt), `push_subs`, `push_log`.
- RPC'ler: `add_friend`, `respond_trade`, `cancel_trade`, `open_pack`, `cancel_pack`, `my_hunts`, `hunt_ping` (mesafeyi sunucu hesaplar, av yerini arayan okuyamaz), `cancel_hunt`, `set_recovery`, `claim_account`, `with_note`, `is_friend`.
- RLS: herkes yalnız kendi satırını yazar; arkadaşının kartını/binder'ını sadece okur.
- Tetikleyici `notify_push` (pg_net) → `functions/v1/push`. Fonksiyon satırı kendisi okur, `push_log` ile aynı bildirimi bir kez yollar.
- CLI: `npx -y supabase@3.5.0 …` (Ada'nın Mac'inde `supabase login` yapıldı). Deploy: `npx -y supabase@3.5.0 functions deploy push --remote=xtelbnvbdhshyomfowae --no-verify-jwt --use-api --yes`. **Veritabanına SQL'i Claude CLI ile çalıştıramıyor** (izin sistemi engelliyor): SQL değişikliği olunca Ada'ya panelde çalıştırmasını söyle, link: https://supabase.com/dashboard/project/xtelbnvbdhshyomfowae/sql/new

### Uygulama içi veri

- Yerel kayıt IndexedDB `store.get/set('data')` → `DB` nesnesi. `migrate()` eski veriyi yeni alanlara uyarlar.
- Senkron: `persist()` → 1.5 sn sonra `refreshCloud()` (`pushLocal` → `pullMine` → `loadSocial`). Değişiklik tespiti `hcard()` = **anahtar sırası sabit** JSON özeti (jsonb anahtar sırasını değiştirdiği için şart). Örnek kartlar (`sample:true`) buluta gitmez.
- **İndirme kotası (egress, ücretsiz 5 GB/ay):** Aralık 2026'da aşıldı, Supabase uyardı (29.01.2027'den sonra kısıtlama). Sebep: `refreshCloud` her 20 sn'de bütün kartları fotoğraflarıyla indiriyordu. Şimdi `pullMine` önce `id,updated_at` alır, sadece zamanı değişen kartı indirir (`DB.sync.at`, `cardRows`); arkadaş kartları `friendCards` ile önbellekte. Buluttan `data` çeken yeni sorgu yazarken buna dikkat.
- Kart alanları: `rarity` (common/uncommon/rare/epic/mythic/legendary), `name, place, loc, gender, ageCat, age, stats{13 anahtar}, comment, photo (dataURL ~80KB), pixel/pixelSrc, demo, bg, season, weather{k,t}, shinyCat, rolled, catId, notes[], seen/seenTotal/lastSeen, createdAt, fx/fxOff` (Kuzey'in katmanları), `gift/note/from` (hediye kartı).

## Tamamlananlar (hepsi yayında)

- 6 nadirlik (zar oranları `ODDS`), her birinin rengi, çerçeve şekli ve efektleri; Mythic kırmızı krom, Legendary altın (Kuzey'in metal görünümü + Ada'nın hologram katmanları `.x-*` sadece bu iki seviyede, her seviyede hafif holo `--hx`).
- Kuzey: 3D kart (Three.js), 3D WebGL kart paketi açılışı, rastgele efekt katmanları (`LAYER_ODDS`, "TAM PARLAK!"), 5 kartı birleştirme, canvas/WebGL simler, otomatik güncelleme, Legendary artık elle seçilemiyor.
- Kütüphane: raf, binder (renk, 10 desen, charm, sticker), kitap gibi parmakla sayfa çevirme, kart görüntüleyici (döndür, çift dokun = çevir, basılı tut = sev), kedi ekleme/düzenleme (nadirlik zar ya da elle, arka plan, tanıdık kedi doldurma, konum, hava durumu).
- Yıldızlar: boş özellik "bilinmiyor", puan = bilinenlerin ortalaması (`score()`).
- Takas: arkadaş kodu, teklif/hediye + not, sürpriz paket (hediye paketi görünümü), kedi avı (sıcak/soğuk), arkadaşın kütüphanesi.
- Ödüller: rozetler (6 gizli), ödül yolu, şans patisi/mythic/legendary hakları, günlük görevler (`QUESTS`, günde 3), 💎 pati puanı + 🛍️ kedi dükkanı (puan sadece zarla açılan kartta, cüzdana yazılır, karta değil).
- Harita (Leaflet + OSM): kediler, keşfedilen bölgeler pembe, isteğe bağlı sis.
- Mevsim kartları (kalıcı), hava durumu (Open-Meteo, konum ~1 km yuvarlanır), shiny kedi (1/250), sesler, gece modu (seçilen desenle, kapatılabilir), uygulama arka plan rengi + deseni, koyu temada okunabilirlik.
- ☰ Menü listesi, 🔑 hesap kurtarma kodu (uçtan uca test edildi), 🔔 bildirimler (isteğe bağlı), 🔋 pil tasarrufu (3D'yi kapatır), paylaşılabilir kart resmi (`cardPNG`).
- Kuzey (30.12.2026): sleeve'ler, vitrin, hava/dönem efektlerini kapatma, kart atölyesi. Ayrıntı hemen aşağıda.

## Son güncelleme: sleeve, vitrin, efekt ayarları, atölye (30.12.2026, `main`'de) + özel seri kitler, 202 materyal ve kart süsleri (02.01.2027)

Supabase'de çalıştırılacak **yeni SQL yok**: yeni alanlar kartın `data`'sında ve profilin `extra`'sında (`EXTRA` listesi) taşınır.

### 🛡️ Sleeve'ler

- **Kullanıcı için:** dükkandan alınır (9 çeşit, 30–400 💎), 5 özel çeşit de sadece özel seri kitlerden çıkar. Karta dokun → "Sleeve'e koy". Sleeve'deki kart **birleştirilemez**. Kart çıkarılabilir ama **sleeve yok olur** (önce onay sorar).
- **Kod:** çeşitler `SLEEVES`, süs şekilleri `SHAPES` (hem küçük kartın SVG'si hem 3D süs aynı şekilden çıkar). Karttaki sleeve: `card.sleeve = tür`; kullanılmamış olanlar: `DB.sleeves = {tür: adet}`. Kartın sleeve'i var mı diye `cardSleeve(c)` ile bak.
- Yeni sleeve vermenin tek yolu `addSleeve(tür, adet)`.
- Yeni çeşit eklemek için `SLEEVES`'e bir satır yeter: dükkan, küçük kart ve 3D görünüm kendiliğinden gelir. `p` (fiyat) yerine `kit:'…'` yazılırsa dükkanda satılmaz, o kitten çıkar.
- Takasta, pakette ya da kedi avında bekleyen kartın sleeve'i değiştirilemez (`onTheMove`). Takas edilen kart **sleeve'iyle gider**. "🐾 Yine gördük" ile seviye atlama sleeve'deyken de çalışır. Örnek kartlara sleeve takılmaz.
- `cardHTML(c, true)` kartı sleeve'siz çizer. 3D kart için bu kullanılır, çünkü 3D sleeve ayrı bir objedir.

### 🎁 Özel seri kitler

- **Kullanıcı için:** dükkanın en üstünde, 250 💎. CS2 hatıra paketleri gibi yassı, folyo baskılı bir karton kutu (Kuzey fotoğraf gönderdi: kapakta logo, ön kenarda iki yuvarlak çıkartma); dokununca kapağı açılır. İçinden **3 şey** çıkar: köşesine charm takılan özel bir sleeve, **o seriye özel bir charm** (istiridye, altın zil, kedi gezegen, kiraz çiçeği, kardan kedi) ve **elindeki kedilerden rastgele birinin özel seri kartı** (o seride henüz kartı olmayan kediler önce gelir). Seriler: İnci, Altın Pati, Nebula, Sakura Rüyası, Yılbaşı Hatırası (bu sadece 15 Aralık – 15 Ocak arası satılır).
- **Özel seri kartının seviyesi yoktur** (Kuzey'in kuralı): zardan çıkmaz, birleştirilmez, "Yine gördük" ile yükselmez; bir serinin bütün kartları aynı görünür. Kodda `card.rarity` = serinin adı (`KITS` anahtarı), `RAR` listesinde yoktur. Kontrol: `isSeries(c)`. `real()` bu kartları saymaz, çünkü kedi zaten sayılmıştır.
- **Kod:** `KITS` (index.html; `box` ve `foil` = karton ve folyo rengi, amblem, `card` = kartın basılı renkleri). Paketin baskısı tek yerde çizilir: `kitFaces` (hem dükkan resmi hem 3D kutu), `SERIES_LOOKS` (`card3d-looks.js`; 3D materyal ve efektler), kutu `card3d-box.js` (`card3d.js`'in renderer'ını kullanır). Küçük kartın CSS'i `KITS.….card`'dan kendiliğinden üretilir (`dressSeries`). Açılmamış kitler `DB.kits`; kit vermenin tek yolu `addKit(tür, adet)`. Kart, sleeve, charm ve 💎 `openKit` içinde animasyondan **önce** kaydedilir.
- **Charm:** `SLEEVES`'te `slot:1` olan sleeve'in halkası vardır, `card.charm` = `CHARMS` anahtarı. Serilerin charm'ları `CHARM_ART`'ta (şekli `SHAPES`'ten gelir, 3D'de kabarık obje olur); `KITS.….charm` hangisinin çıkacağını söyler. Açılanlar `DB.unlocked.charms`'a yazılır, binder'a da asılabilir; ikinci kez çıkarsa yerine 50 💎 verilir (`CHARM_AGAIN`). Charm harcanmaz; sleeve çıkarılınca karttan silinir. Halkanın yeri iki yerde aynı olmalı: `SLOT` (index.html ve `card3d-sleeve.js`).
- **Arkadaşa kutu gönderme:** dükkanda kutunun altındaki "📤 Gönder" ya da Takas sayfasında arkadaşın yanındaki "📦 Kutu". **SQL yok, ayrı tablo yok:** gönderen kutuyu `DB.kitGifts`'te tutar (`{id, to, k, note, at}`), arkadaşı onu gönderenin `profiles.extra`'sından okur (`syncKits`), alınca id'yi kendi `DB.gotKits`'ine yazar (`takeKit`); gönderen bunu görünce kaydı siler. Alınana kadar geri alınabilir (`takeBackKit`). Telefon bildirimi (push) gitmez, sadece uygulama içinde haber verir; push için `packs` gibi bir tablo ve SQL gerekir.
- Yeni seri: `KITS`'e bir kayıt (`charm` dahil) + `SLEEVES`'e `kit:'…', slot:1` olan bir sleeve + `SERIES_LOOKS`'a bir görünüm.
- Bilgisayarda denemek için: `http://localhost:5173/?puan=5000` puan ekler (canlı sitede çalışmaz). Kit açmak için en az bir gerçek (örnek olmayan) kedi gerekir.

### 🪟 Vitrin

- Menü → Vitrin. 9 yer var, **sadece sleeve'deki kartlar** konur. Arkadaşın vitrini, onun kütüphanesinin en üstünde görünür (`openFriend` → `friendCaseHTML`): sadece bakılır, boşsa hiç çıkmaz. Bilgi arkadaşın `profiles.extra.display` alanından okunur (mevcut RLS yetiyor, SQL gerekmez).
- "✏️ Düzenle"deyken kart sürüklenerek ya da önce karta, sonra yeni yerine dokunularak yer değiştirir (`dpSwap`); ✕ kartı kaldırır.
- `DB.display` = yerlere göre kart id'leri. Doğrudan okuma, `displayCards()` kullan: takas edilen, silinen ya da sleeve'den çıkan kartı kendisi ayıklar.

### 📂 Kartı başka binder'a taşıma

- Binder'ın altındaki "📂 Kart taşı" (birden çok kart seçilir) ya da açık kartta "📂 Taşı". Sadece `card.binderId` değişir (`openMove`). "Takastan gelenler" hedef olarak çıkmaz.
- Binder deseni: özel renklerin (`clear`, `gold`, `galaxy`, `bubble`) kendi noktaları vardır; başka desen seçilince `.has-pat` kuralı bunları kaldırır. Yeni özel renk eklenirse ona da `.has-pat` kuralı yaz.

### 🌦️ ❄️ Efekt ayarları

- Menü → Ayarlar'da iki düğme: hava durumu efektleri (`DB.wxOff`) ve dönem efektleri (`DB.seasonOff`). `true` = kapalı.
- Sadece hareketli efekt kapanır; **"Yılbaşı 2026" ve derece etiketleri hep kalır** (Kuzey özellikle istedi).
- Yeni bir hava/dönem efekti eklenirse üç yerde ayara uymalı: CSS kart (`weatherHTML`, `seasonHTML`), 3D kart (`effectsOf` içinde `kit.noWx`, `kit.noSeason`), paylaşım resmi.

### 🛠️ Kart atölyesi

Kod yazmadan kart tasarlama sayfası: nadirlikler ve özel seriler için materyal galerisi (arama, favori), renk, parlaklık, efekt, karta emoji / şekil / yazı koyma, kendi resmini yükleme, elle çizme, özel seri paketi (3D açılışıyla), yeni seri yapma, tasarım saklama, geri al/ileri, bütün kartları yan yana görme. Gerçek hesaba, kartlara ve canlı siteye dokunmaz; canlı adreste açılmaz.

- **Windows (Kuzey):** `atolye.bat`'a çift tıkla.
- **Mac (Ada):** Finder'da proje klasöründeki `atolye.command`'a çift tıkla; sunucuyu başlatır, atölyeyi tarayıcıda açar. İş bitince açılan Terminal penceresini kapat. Kuzey Windows'ta yazdı, **Mac'te henüz denenmedi**. Aşağıda "Ada'nın Mac'inde ilk kurulum" var.
- **🧸 Süs sekmesi:** emoji, şekil ya da yazı seçilir, kartın üstünde sürüklenerek istenen yere konur (ön ya da arka yüz, en çok 80 süs). Boy, açı, renk, kenar, kaplama (kâğıt / parlak / metal / holo) ve derinlik (kedinin arkası / yazıların altı / en üst) ayarlanır. Bir seviyenin ya da serinin **bütün kartlarında** görünür.
- **Süslerin kodu:** `look.marks` listesi; alanları ve çizimi `card3d-paint.js`'te (`FINISH`, `MARK_SHAPES`, `markCanvas`). Emojiler cihazın kendi yazı tipiyle çizilir, yani iPhone ve Mac'te Windows'takinden farklı görünür.
- Ayarlar o tarayıcıda saklanır. "Kopyala" ayarları metin olarak verir; resimler metne girmez, onlar için "Dosya" düğmesiyle inen `kart-atolyesi.json` da gerekir.

#### Ada'nın Mac'inde ilk kurulum (Ada'nın Claude'u için)

Ada "atölyeyi aç" derse ya da ilk kez kullanacaksa bunları sen yap, Ada'ya komut yazdırma:

1. `git pull --ff-only`, sonra `ls -l atolye.command` ile çalıştırma izni (`x`) var mı bak; yoksa `chmod +x atolye.command`.
2. `python3 --version` çalışıyor mu bak. Çalışmazsa Apple'ın Command Line Tools'u eksiktir: `xcode-select --install` (Ada'nın ekranda onaylaması gerekir).
3. `lsof -nP -iTCP:5173 -sTCP:LISTEN` ile kapıya bak. Eski bir klasörden çalışan sunucu varsa atölye açılmaz ya da eski halini gösterir; Ada'ya sorup onu kapat.
4. Aç: `open atolye.command`. Ya da `.claude/launch.json`'daki `maemae` sunucusu çalışıyorsa doğrudan http://localhost:5173/atolye.html. `launch.json` gitignore'da olduğu için pull ile gelmez; Ada'nın Mac'inde zaten var, değiştirmek gerekmez.
5. Kart, sağdaki sekmeler ve Paket → "3D paketi aç ve dene" çalışıyor mu kontrol et. Açılmazsa Chrome'da dene: atölye şimdiye kadar sadece Chrome'da test edildi, Safari'de denenmedi.

- Adres hep **`localhost:5173`** olsun. Ayarlar tarayıcıya ve adrese bağlı saklanır: başka tarayıcıda, başka kapıda, `127.0.0.1`'de ya da Claude'un tarayıcı panelinde Ada'nın tasarımları görünmez.
- Kuzey'in tasarımları Ada'ya git ile gelmez. "Dosya" düğmesiyle inen `kart-atolyesi.json` gönderilir, öbür tarafta "Aç" ile yüklenir.
- Kısayollarda Ctrl yerine ⌘ da çalışır.

#### Atölyeden gelen ayarları uygulamaya koyma

Biri kopyaladığı ayarları yapıştırırsa Claude'un yapacakları:

1. JSON'daki `LOOKS` ve `SERIES_LOOKS`'u `card3d-looks.js`'e, `KITS`'i `index.html`'deki `KITS`'e yaz (`yeni:true` olan yeni bir seridir: `yeni` ve `from` alanlarını sil, `SLEEVES`'te sleeve'i olduğundan emin ol). `"RESİM: kaydedilen dosyada"` yazan yerler için `kart-atolyesi.json` dosyasını iste.
2. `LOOKS` **sadece 3D kartı** değiştirir; süsler (`marks`) de sadece 3D kartta çıkar. Küçük kartların ve pil tasarrufunun CSS'ini (`.card[data-r=…]`), `CV` renklerini ve paylaşım resmini (`cardPNG`) elle ona benzet.
3. `?v=` sayısını altı dosyada birlikte artır (yukarıdaki tabloda yazıyor), yoksa telefonlar eski dosyayı kullanır.

Atölye `index.html`'i metin olarak okuyup bulut adresini ve `indexedDB.open('maemae', 1)` satırını etkisiz hale getirir. **`index.html`'de bu iki satırın yazılışını değiştirirsen `atolye.html`'deki karşılığını da hemen güncelle**; yoksa atölye ya açılmaz ya da gerçek yerel kayda dokunabilir.

## Yarım kalan iş / nerede kaldık

- **Kart taşıma, vitrinde sürükleme ve kutu gönderme** (02.01.2027) sadece bilgisayarda test edildi. Kutu gönderme sahte arkadaşla denendi, iki gerçek telefon arasında denenmedi.
- **Sleeve, vitrin ve efekt ayarları iPhone'da henüz denenmedi**, sadece bilgisayarda test edildi. Bakılacak: sleeve'li kartı döndürürken takılma ya da ısınma var mı?
- **Özel seri kitler** yapıldı (30.12.2026); paket Kuzey'in gönderdiği fotoğrafa göre yeniden çizildi. iPhone'da henüz denenmedi: takılıyor mu, ısıtıyor mu bakılacak.
- **Binder sayfa çevirme iPhone'da hâlâ çalışmıyordu** (Ada, 29.12.2026). `8314c31`: parmak artık `touchstart/touchmove/touchend` ile izleniyor, yatay harekette `preventDefault` (Safari pointer olayını iptal ediyordu). Fare pointer olaylarıyla. **Ada'nın iPhone'da tekrar denemesi bekleniyor.**
- Nadirliğe göre arka plan desenleri (`ART_PAT`) denendi, Ada beğenmedi: kart görünümü `8314c31`'deki haline geri döndü (Mythic'te Kuzey'in çapraz folyo çizgileri yine var; ay Ada'nın isteğiyle kaldırıldı). Sayfa çevirme hızlandırması (`sheetCache`, `.turn-dim`) duruyor.
- Sayfa çevirme hızlandırıldı: gölgeler kendi katmanında (`.turn-dim`, `.turn-shade`, kalıtılan `--k` yok), dönen sayfalarda animasyon/parlama kapalı, komşu sayfalar önceden hazırlanıp fotoğrafları çözülüyor (`warmSheets`), açı kare başına bir kez (`setTurnSoon`). Bilgisayarda kare ~38 ms → ~17 ms. Ada iPhone'da kasıyor mu tekrar bakacak.
- **"Kendi tasarımımızı ekleme"**: Ada istedi, ne olduğu (çerçeve mi, arka plan mı, sticker mı) sorulacak. Kart atölyesi bunun bir kısmını karşılıyor olabilir (bilgisayarda, bütün bir nadirlik için tasarım); Ada'ya önce onu göster.
- **Bildirimlerin iPhone'a gerçekten düşmesi test edilmedi** (sunucu zinciri test edildi). Ada/Kuzey Menü → 🔔 Bildirimler'i açıp denemeli.
- **Hediye kartı** (`GIFT` ayarı, `enabled:false`): Ada notu yazınca açılacak.
- Şimdilik sadece Ada ve Kuzey kullanıyor; çoklu arkadaş desteği acil değil.

## Sıradaki adımlar (Ada'yla konuşulan sıra)

1. iPhone'dan sayfa çevirme ve bildirim onayı.
2. **Arkadaşların da kullanabilmesi:** şu an çok yerde `friends[0]` varsayılıyor (takas `#vTrade`, kedi avı `hSave`, `DB.players[1]`, "Kim buldu: Ben/O/İkimiz", "Birlikte 100 kedi"). Kime gönderileceğini seçme, arkadaş silme, kişiye göre hedefler, şehir bağımsız keşif yüzdesi (`IZMIR`), hoş geldin ekranı.
3. **Fotoğrafları Supabase Storage'a taşımak** (şu an jsonb içinde base64). Ada: kartlar çoğalınca yapalım (29.12.2026). Ücretsiz kalmalı: Storage 1 GB ayrı kota, kart bilgisi gerekmez. Veritabanı ~300 MB'ı geçince başla (Supabase panelinde Usage).
4. **🗑️ Hesabımı sil** + kısa gizlilik sayfası (App Store için zorunlu).
5. Sonra: TestFlight / App Store (Capacitor ile sarma, APNs, yıllık 99 $, Apple 4.2 "sadece web sitesi" reddi riski).
6. Baştan istenip yapılmayanlar: fotoğraftan kediyi otomatik kesme (sticker), Ada'nın kendi çizdiği çerçeveleri yükleyebilme.

## Önemli kararlar

- PWA + GitHub Pages (App Store yok, şimdilik). Tek `index.html`, derleme yok.
- Anonim hesap + kurtarma kodu (e-posta/şifre yok).
- Sleeve'deki kart birleştirilemez ve çıkarılınca sleeve yok olur; vitrine sadece sleeve'deki kart konur (Kuzey'in kuralları).
- Puan karta yazılmaz (takasta "değer" tartışması olmasın); elle seçilen nadirlik puan getirmez.
- Mevsim/hava kartı oluştuğu anda kaydedilir, sonradan değişmez.
- Ada'nın **beğenmeyip kaldırttıkları** (geri getirme): raf süsleri (çiçek/ayıcık), Mythic arkasındaki ay, nadirliğe göre kart arka plan desenleri, kartı yakından bakma (pinch zoom), kedi bilmecesi, yıllık özet, ortak "Birlikte bulduklarımız" binder'ı, kart içi kayan 3D derinlik (parallax), gri sis.
- Ada'nın istekleri genelde "sevimli, renkli, gösterişli ama okunaklı"; yeni şeyi önce yap, sonra beğenmezse geri al.

## Karşılaşılan hatalar ve çözümleri

- iPhone'da `dblclick` güvenilmez → kendi çift dokunma algılaması (`endDrag`).
- iPhone'da sayfa çift dokunmada büyüyordu → `html{touch-action:manipulation}` + `maximum-scale=1`.
- iPhone Safari `clip-path:url(#id)` kayıyor → SVG `mask` (`--heart`).
- `style="…url("data:…")…"` attribute'u bozuyor → data URL'lerde tek tırnak `url('…')`.
- Dokunulan eleman hareket sırasında DOM'dan kalkınca iPhone pointer olaylarını kaybediyor → hareket bitene kadar yeniden çizme.
- plpgsql'de `code` parametresi `profiles.code` ile çakıştı → `#variable_conflict use_column` + `claim_account.code`.
- CARTO harita karoları API anahtarı istiyor → OSM karoları. Leaflet marker resim boyutu → `!important`.
- Koyu temada yazılar beyaza dönüp açık kutularda kayboluyordu → açık yüzeylere `color:var(--ink)` (`:is(body.night,body.dark-page) …`). Yeni ekran eklenince koyu temada kontrol et.
- 3D/WebGL telefonu ısıtıyor → 🔋 pil tasarrufu ayarı (`DB.lowPower`).

## Test ederken

- Tarayıcı paneli: `preview_start` adı `maemae`. Sunucu sık kapanıyor; "navigation failed" olursa `preview_start` tekrar. 5173'te eski bir klasörden çalışan sunucu kalmış olabilir: `lsof -i :5173` ile cwd'sine bak.
- Test sekmesinde önce `sb=null` yap (test verisi buluta gitmesin); sonunda `await store.set('data', undefined)` ile yerel veriyi sıfırla.
- Bulut testleri scratchpad'deki küçük Python betikleriyle (anonim test kullanıcıları). **Test verisini mutlaka temizle**; anonim kullanıcılar publishable key ile silinemiyor, sadece verileri silinir.
- Animasyonlu ekran görüntüleri bazen eski kareyi gösteriyor; durumu JS ile doğrula.
