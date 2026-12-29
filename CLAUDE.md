# maemae — oturum devri

Yeni bir oturum sadece bu dosyayı okuyarak devam edebilsin diye yazıldı. Geliştirici için ayrıntılı tanıtım `README.md`'de.

## Amaç

Sokakta görülen kedilerin fotoğrafını çekip **nadirlik seviyeli koleksiyon kartına** çeviren, kartları binder'larda biriktirip **arkadaşlarla takas edilen** bir iPhone web uygulaması (PWA). Ada, erkek arkadaşı **Kuzey** için hediye olarak başlattı; şimdi ikisi birlikte geliştiriyor. Arayüz **Türkçe**, tarz **sevimli / pastel**.

- Canlı: https://adahardal.github.io/maemae/ (Safari → Paylaş → Ana Ekrana Ekle)
- Repo: https://github.com/adahardal/maemae (herkese açık; `main` = canlı)

## Kişiler ve çalışma şekli

- **Ada** (`adahardal`): proje sahibi, bu oturumlarda Claude ile çalışıyor. Türkçe konuşuyor.
- **Kuzey** (`shmackass`, collaborator): kendi bilgisayarında kendi Claude'u ile doğrudan `main`'e push ediyor. 3D kart, WebGL paket, birleştirme, katman efektleri, otomatik güncelleme onun işi.
- **Her işe başlamadan `git pull --ff-only`** yap; Kuzey sık push ediyor. Onun kodunu bozmadan üstüne ekle.
- `main`'e push edilen her şey ~1 dk içinde ikisinin telefonuna gider (uygulama yeni sürümü kendisi algılayıp yenilenir).
- Commit sonuna: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Bu repoda git e-postası gizli adres: `266978874+adahardal@users.noreply.github.com` (yerel `git config`; global ayar hâlâ okul e-postası, onu değiştirme).

## Teknoloji ve klasör yapısı

Derleme yok, framework yok. Her şey statik dosya; GitHub Pages'te yayında.

| Yol | Ne |
|---|---|
| `index.html` (~4200 satır) | Uygulamanın neredeyse tamamı: HTML + CSS + JS. Bölümler `/* ---------- isim ---------- */` başlıklarıyla ayrılmış. |
| `card3d.js`, `card3d-fx.js`, `card3d-paint.js` | Kuzey: açılan kartın gerçek 3D hali (Three.js). `index.html` içinde `start3D()` ile yüklenir; başarısız olursa CSS kart kalır. Bir 3D dosyası değişince `?v=` sayısı her yerde birlikte artırılır: `index.html` (`load3D`), `card3d.js`, `card3d-fx.js`, `atolye.html`. |
| `card3d-sleeve.js`, `card3d-mats.js`, `card3d-looks.js` | Kuzey: 3D sleeve; parçaya göre materyaller; nadirliğe göre görünüm ayarları (`LOOKS`, şu an boş). |
| `atolye.html`, `atolye.bat` | Kuzey: kart atölyesi (sadece localhost). `index.html`'i hesapsız ve kayıtsız bir çerçevede açar. "Kopyala" çıktısı `LOOKS`'a yapıştırılır; o zaman küçük kartların CSS'i, `CV` ve paylaşım resmi de elle uydurulmalı, `LOOKS` sadece 3D kartı değiştirir. |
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

- Kuzey (30.12.2026, `beforePush`): 🛡️ sleeve'ler (`SLEEVES`, `card.sleeve`, stok `DB.sleeves`), 🪟 vitrin (`DB.display`), hava/dönem efektlerini kapatma (`DB.wxOff/seasonOff`), kart atölyesi ve 16 materyal. Sleeve'deki kart birleştirilemez; çıkarınca sleeve yok olur.

## Yarım kalan iş / nerede kaldık

- **Özel seri kit paketleri:** Kuzey ayrıntılarını sonra anlatacak. Sleeve de verecekler: `addSleeve(tür, adet)` hazır.

- **Binder sayfa çevirme iPhone'da hâlâ çalışmıyordu** (Ada, 29.12.2026). `8314c31`: parmak artık `touchstart/touchmove/touchend` ile izleniyor, yatay harekette `preventDefault` (Safari pointer olayını iptal ediyordu). Fare pointer olaylarıyla. **Ada'nın iPhone'da tekrar denemesi bekleniyor.**
- Nadirliğe göre arka plan desenleri (`ART_PAT`) denendi, Ada beğenmedi: kart görünümü `8314c31`'deki haline geri döndü (Mythic'te Kuzey'in çapraz folyo çizgileri yine var; ay Ada'nın isteğiyle kaldırıldı). Sayfa çevirme hızlandırması (`sheetCache`, `.turn-dim`) duruyor.
- Sayfa çevirme hızlandırıldı: gölgeler kendi katmanında (`.turn-dim`, `.turn-shade`, kalıtılan `--k` yok), dönen sayfalarda animasyon/parlama kapalı, komşu sayfalar önceden hazırlanıp fotoğrafları çözülüyor (`warmSheets`), açı kare başına bir kez (`setTurnSoon`). Bilgisayarda kare ~38 ms → ~17 ms. Ada iPhone'da kasıyor mu tekrar bakacak.
- **"Kendi tasarımımızı ekleme"**: Ada istedi, ne olduğu (çerçeve mi, arka plan mı, sticker mı) sorulacak.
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
