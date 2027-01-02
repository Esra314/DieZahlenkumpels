# Die Zahlenkumpels

Almanca çocuk dizisi „Die Zahlenkumpels“ için web sitesi ve matematik oyunları.
Saf HTML, CSS ve JavaScript. Derleme adımı yok, GitHub Pages'te doğrudan çalışır.
Reklam, çerez ve takip yok. `localStorage` sadece ses ayarını ve kazanılan yıldızları bu cihazda saklar; boyanan resimler de (IndexedDB) yalnız cihazda kalır.

**Oyunların sırası (`js/lernweg.js`)** – Oyunlar sayfasında her oyun tek karttır, kolaydan zora sıralıdır (`REIHENFOLGE`). Hepsi açıktır, çocuk kendisi seçer; zorluk seviyesi oyunun içinde seçilir. Yeni oyun eklemek için adını `REIHENFOLGE` listesine, seviyelerini `WEG` listesine, resmini `BILDER` listesine yaz; metni `lang/de.json` içinde olunca kendiliğinden görünür.

## Klasörler

| Klasör | İçerik |
|---|---|
| `index.html` | Başlangıç sayfası (geçici, tasarımı sonra seçilecek) |
| `spiele/` | Oyun seçme sayfası (`index.html`), `obstkorb.html` (Obst sammeln), `plusminus.html` (Plus und Minus), `markt.html` (Auf dem Markt), `laufen.html` (Lauf, Lucas!), `zug.html` (Zahlenzug), `gerade.html` (Gerade oder Ungerade?), `kisten.html` (Zehner-Kisten), `zehnerfreunde.html` (Zehnerfreunde-Party), `bobo.html` (Bobos Fenster), `ueberzehn.html` (Über die Zehn), `waage.html` (Brunos Waage), `gaerten.html` (Einmaleins-Gärten), `passiert.html` (Was ist passiert?), `bauplan.html` (Ziggys Bauplan), `turmuhr.html` (Lucas’ Turmuhr) |
| `musik/` | Müzik sayfası (`index.html`): her şarkı bir kart, açılınca karakterler sahnede müziğin ritmiyle dans eder |
| `malen/` | Boyama sayfaları (`index.html`): 14 karakter ve 1–100 sayıları; ekranda boyama ve yazdırma |
| `bilder/malen/` | Karakterlerin çizgi hâli (SVG), `bilder/figuren/` resimlerinden üretildi; `-stern` = göğsünde yıldızlı |
| `bilder/figuren/` | Şeffaf karakter resimleri (`zahl-0.png` … `zahl-9.png`, `lucas.png`, `bobo.png`, `bruno.png`, `ziggy.png`) |
| `hintergruende/` | Sayıların evleri (`haus-0.jpg` … `haus-9.jpg`), köy ve yol |
| `sounds/` | Efektler, müzik ve `stimmen/` içinde sesli komutlar |
| `schrift/` | Lilita One yazı tipi (SIL Open Font License, `OFL-LilitaOne.txt`) |
| `video/` | Intro videosu (`intro.mp4`, telefonlar için 32 MB'tan 11 MB'a küçültüldü) ve kapak resmi |
| `lang/de.json` | Bütün Almanca metinler |
| `js/kumpels.js` | Ortak kod: metinler, ses düğmeleri, çevrimdışı çalışma |
| `manifest.webmanifest`, `sw.js` | PWA (uygulama olarak yükleme ve çevrimdışı) |

## Ses dosyaları

Bir dosya eksikse oyun sessizce devam eder. Dosyaları bu adlarla `sounds/` klasörüne koyman yeterli.

**Dizinin sesleri (yüklendi):**

| Dosya | Kaynak | Nerede |
|---|---|---|
| `musik-titelsong.mp3` | Die Zahlenkumpels (şarkı) | Bütün sayfalarda arka plan müziği (ilk dokunuşta başlar) |
| `musik-dorf.mp3` | 01 Fröhliches Dorf | sonraki oyunlar için |
| `musik-abenteuer.mp3` | 02 Abenteuer | sonraki oyunlar için |
| `musik-schurken.mp3` | 03 Die Schurken schleichen | sonraki oyunlar için |
| `musik-ruhig.mp3` | 04 Nachdenken und Zählen | sonraki oyunlar için |
| `jingle-zehn.mp3` | 05 Jingle Zehn | Zehnerfreunde oyunu için |
| `jingle-geschafft.mp3` | 06 Jingle Geschafft | doğru cevap ve oyun sonu |
| `uebergang.mp3` | 07 Übergang | turlar arası |
| `falsch-ups.mp3` | 08 Ups | Ziggy gelince |
| `zaehl-ding-1.mp3` … `zaehl-ding-10.mp3` | 09 Zähl-Ding 1 bis 10 (saniye saniye bölündü) | sepete giren 1., 2., … meyve |
| `klatschen.mp3` | benim ürettiğim alkış | doğru cevap |
| `lied-alles-im-paar.mp3` | Alles im Paar | Gerade oder Ungerade? oyununun müziği |
| `lied-hallo-ich-bin-die-eins.mp3` | Hallo, ich bin die Eins | Figuren / Hallo-oyunu için saklı |

**Musik (`musik/index.html`)** – Şarkı listesi `js/lieder.js` içinde. Yeni şarkı eklemek için: MP3 dosyasını `sounds/` klasörüne koy, `js/lieder.js` içine bir blok ekle (dosya, arka plan, dans eden karakterler), adını `lang/de.json` içinde `musik.lieder` altına yaz, `sw.js` içindeki `VERSION` sayısını artır. `takte` listesi müziğin vuruş zamanlarıdır (librosa ile ölçüldü); yoksa `bpm` yazmak yeter. Şarkının YouTube klibi varsa `youtube: "video-kimliği"` ekle: „Clip“ düğmesi kendiliğinden çıkar. Klip, ebeveyn sorusu ve YouTube uyarısından sonra yüklenir, öncesinde YouTube'a hiçbir bağlantı kurulmaz.

**Malen (`malen/index.html`)** – `js/malbilder.js` sayfayı resimlerden kurar: rakam karakterleri, içi boş harflerle sayının adı ve tam o sayı kadar daire (10'a kadar beşerli, sonra onarlı sıralar). Asal sayılarda bütün rakamlarda yıldız vardır. `js/malen.js`: doldurma, çizgiden taşmayan fırça, silgi, geri alma, iki parmakla büyütme, yazdırma. Başlanan resimler sadece bu cihazda saklanır (IndexedDB `zk-malen`; Datenschutz metninde anılmalı).

**Lauf, Lucas! (`spiele/laufen.html`)** – Lucas koşarken sayıları sırayla toplar (1–10, 1–20, 1–30, 1–50). Asal sayılarda yıldızlar çıkar ve „Primzahl!“ yazar. Bazı sayılar havadaki adacıkların üstünde durur, yolda taş, kütük ve kutu vardır. Puan: asal sayı 5, diğer sayılar 2; kaçırılan sayı sayılmaz, tekrar gelmez ve yukarıda boş kırmızı kalır. Engele çarpınca 1 puan eksilir (0'ın altına inmez). Yeni sesler `huepf.mp3` (zıplama), `plumps.mp3` (engele çarpma) ve `primzahl-funkeln.mp3` (yıldızlar) üretildi. Bitişteki kısa film `video/laufen-jubel.mp4` intro videosundan, koşan Lucas (`bilder/figuren/lucas-laeuft.webp`, 18 kare) çizgi filmin 1. bölümünden kesildi. Bu oyunda Lucas sadece videolardaki sesiyle konuşur. Kaydı olmayan sayılarda susar. Yeni kayıt gelince dosyayı `sounds/stimmen/` içine koy ve adını `js/kumpels.js` içindeki `STIMMEN` listesine ekle:

| Dosya | Cümle |
|---|---|
| `lucas-primzahl.mp3` | „Primzahl!“ (var) |
| `lucas-zahl-11.mp3` … `lucas-zahl-20.mp3` | „Elf!“ … „Zwanzig!“ (var) |
| `lucas-zahl-21.mp3` … `lucas-zahl-50.mp3` | „Einundzwanzig!“ … „Fünfzig!“ (eksik) |

**Zehnerfreunde-Party (`spiele/zehnerfreunde.html`)** – Sahnede bekleyen sayıya, 10'a tamamlayan arkadaşı getirilir (dokunarak ya da sürükleyerek). 10'luk tablo (Zehnerfeld) kaç tane eksik olduğunu gösterir. Seviyeler: 7 + ? = 10, ? + ? = 10, üç sayı = 10, iki sayı = 100. `patsch.mp3` (çak sesi) üretildi. `bilder/figuren/zahl-1-klatsch.png` … `zahl-9-klatsch.png`: aynı resimler, sol el çak için yukarıda (kendi eli aynalandı). Lucas sadece kendi kayıtlarıyla konuşur. Kayıtların hepsi var:

| Dosya | Cümle |
|---|---|
| `lucas-wer-ist-der-zehnerfreund.mp3` | „Wer ist der Zehnerfreund?“ |
| `lucas-finde-zwei-zehnerfreunde.mp3` | „Finde zwei Zehnerfreunde!“ |
| `lucas-drei-freunde-machen-zehn.mp3` | „Drei Freunde machen zusammen zehn!“ |
| `lucas-finde-den-hunderterfreund.mp3` | „Finde den Hunderterfreund!“ |

**Über die Zehn (`spiele/ueberzehn.html`)** – Lucas dereyi taşlardan geçer, kıyı tam onlukta (10, 40, 300). Çocuk ikinci sayının zincirini ikiye böler: ilk parça tam kıyıya kadar, kalan sonra (8 + 5: önce 2, sonra 3). Sonra Lucas'ın nereye varacağını seçer. Seviyeler: 8 + 5, 13 − 5 (1. sınıf), 38 + 5 / 43 − 5 (2. sınıf), 296 + 7 / 303 − 7 (3. sınıf). `platsch.mp3` (su) ve `klick.mp3` (zinciri bölme) üretildi. Lucas sadece kendi kayıtlarıyla konuşur. Kayıtların hepsi var; 20'den büyük sonuçlar kayıt gelince kendiliğinden söylenir.

**Bobos Fenster (`spiele/bobo.html`)** – Çocuk pencereye vurur, korkak Bobo bir an kepenkleri açar, sonra saklanır. Meyveler zar deseninde, 5'li ya da 10'lu dizilidir; çocuk tek tek saymadan kaç tane olduğunu bulur. Seviyeler: 1–6, 5–10, 11–20, 20–99. Tekrar vurmak serbesttir, yıldız götürmez. Yanlışta 5'li ve 10'lu gruplar çerçeveyle gösterilir. Her doğru cevapta Bobo bir kalp kazanır ve biraz daha cesur olur. `bobo-mutig.png` = aynı Bobo resmi, sadece ağzı gülüyor. `klopf.mp3`, `laden-auf.mp3`, `laden-zu.mp3`, `bobo-huch.mp3`, `bobo-froh.mp3` üretildi. Lucas sadece kendi kayıtlarıyla konuşur. İsteğe bağlı eksik kayıt (gelince adını `STIMMEN` listesine ekle):

| Dosya | Cümle |
|---|---|
| `lucas-wie-viele.mp3` | „Wie viele?“ |

**Gerade oder Ungerade? (`spiele/gerade.html`)** – Sayılar dans pistine gelir, çocuk her birini doğru takıma gönderir (dokunarak ya da sürükleyerek). Alttaki noktalar sayı kadardır; dokununca ikişer eş olurlar, biri yalnız kalırsa sayı tektir. Kolay 0–9, orta 10–20 (son rakamın ayakkabısı belirler), zor 21–99 (ayakkabılar kutuda saklı). Sadece Lucas'ın kendi kayıtları çalar. Kayıtların hepsi var; 11–20 için `wort-N` yerine `zahl-N` kullanılır, 21–99 henüz yok:

| Dosya | Cümle |
|---|---|
| `lucas-gerade-oder-ungerade.mp3` | „Gerade oder ungerade?“ |
| `lucas-gerade.mp3` | „gerade!“ (cümle sonu: „vier“ + „ist“ + „gerade!“) |
| `lucas-ungerade.mp3` | „ungerade!“ |

**Ziggys Bauplan (`spiele/bauplan.html`)** – Ziggy bir sayının evine çarpar, „Ups!“, ev dağılır; çocuk evi yeniden kurar. Seviyeler: Leicht: daire, üçgen ve kareyi gölgesine koymak · Mittel: parçaları çevirmek, sonra şekilleri saymak, en sonda çizgisiz gölgeyi doldurmak · Schwer: aynadaki ve sudaki diğer yarıyı kurmak · Profi: Bauplan'a göre küplerle bina, uyan plan, önden görünüş, küp açınımı. Geometri kuralları `js/bauplan-mathe.js` içinde. Aynı turda en çok bir yıldız eksilir; doğru şekil yanlış dönmüşse hata sayılmaz. `bau-krach.mp3` (yıkılma), `bau-klick.mp3` (parça yerine oturunca), `bau-dreh.mp3` (çevirme), `bau-falten.mp3` (katlama) üretildi. Sadece Lucas'ın kendi kayıtları çalar. İsteğe bağlı kayıtlar (gelince adını `STIMMEN` listesine ekle):

| Dosya | Cümle |
|---|---|
| `lucas-bau-das-haus-wieder-auf.mp3` | „Bau das Haus wieder auf!“ |
| `lucas-bau-das-spiegelbild.mp3` | „Bau die andere Hälfte wie im Spiegel!“ |
| `lucas-bau-das-spiegelbild-im-wasser.mp3` | „Bau das Spiegelbild im Wasser!“ |
| `lucas-bau-nach-dem-bauplan.mp3` | „Bau nach dem Bauplan!“ |
| `lucas-wie-viele-dreieck.mp3` | „Wie viele Dreiecke hast du verbaut?“ |
| `lucas-wie-viele-quadrat.mp3` | „Wie viele Quadrate hast du verbaut?“ |
| `lucas-wie-viele-viereck.mp3` | „Wie viele Vierecke hast du verbaut?“ |
| `lucas-wie-viele-wuerfel.mp3` | „Wie viele Würfel sind das zusammen?“ |
| `lucas-welcher-bauplan-passt.mp3` | „Welcher Bauplan passt zum Haus?“ |
| `lucas-was-siehst-du-von-vorne.mp3` | „Was siehst du von vorne?“ |
| `lucas-welches-netz-wird-ein-wuerfel.mp3` | „Welches Netz wird ein Würfel?“ |

**Was ist passiert? (`spiele/passiert.html`)** – Kumpel sinemasında kısa, sessiz bir film oynar; çocuk filme uyan işlem kartını seçer. Bazı turlarda tersi: işlem verilir, uyan film seçilir. Seviyeler: Leicht (+ ve −, 10'a kadar) · Mittel (·, :, „Wie viele mehr?“, 20'ye kadar + ve −) · Schwer (iki adım: 3 · 4 − 2, para, dakika ve saat). Yanlış kartta o işlemin noktalı resmi görünür, sonra film tekrar oynar; aynı soruda en çok bir yıldız eksilir. Filmde sayı karakterleri oynamaz („Drei gidiyor“ sahnesi „− 3“ sanılmasın diye); Lucas, Bobo, Bruno ve Ziggy oynar. `vorhang.mp3`, `ballon-weg.mp3`, `kasse.mp3`, `tick.mp3` üretildi. 10'a kadar + ve − işlemlerini Lucas kendi kayıtlarıyla okur. „Welcher Film passt?“ kaydı hazır. İsteğe bağlı kayıt (gelince adını `STIMMEN` listesine ekle):

| Dosya | Cümle |
|---|---|
| `lucas-was-ist-passiert.mp3` | „Was ist passiert? Welche Rechnung passt?“ |

**Brunos Waage (`spiele/waage.html`)** – Bruno teraziyi yükler, „Ach, passt schon!“ der ama terazi eğridir. Çocuk sayı karakterlerini ya da ağırlıkları koyarak dengeler (dokunarak ya da sürükleyerek). Eşittir işareti burada denge demektir: yanlış seçimde tabelada gerçek işaret durur (7 > 3 + 2). Seviyeler: Leicht (hangi taraf ağır, sonra eşitle) · Mittel (7 = 3 + ?, 2 + 6 = 5 + ?) · Schwer (4 · 3 = 6 + ?, 2 · 6 = 3 · ?, 100'e kadar) · Profi (gram ve kilogram). Aynı soruda en çok bir yıldız eksilir. Terazi sesleri `waage-klonk.mp3`, `waage-knarz.mp3`, `waage-ping.mp3` üretildi. Lucas'ın bu oyundaki kayıtları:

| Dosya | Cümle |
|---|---|
| `lucas-mach-die-waage-gerade.mp3` | „Mach die Waage gerade!“ |
| `lucas-welche-seite-ist-schwerer.mp3` | „Welche Seite ist schwerer?“ |

**Obst sammeln – Lucas'ın cümleleri** (`sounds/stimmen/` içine). Bütün soruları ve cevapları Lucas söyler, sayılar konuşmaz. Cümle ekrandaki metinle birebir aynı olmalı:

| Dosya | Cümle |
|---|---|
| `lucas-obst-0.mp3` | „Die Null möchte keine Orangen!“ |
| `lucas-obst-1.mp3` | „Die Eins möchte eine Birne!“ |
| `lucas-obst-2.mp3` | „Die Zwei möchte zwei Pflaumen!“ |
| `lucas-obst-3.mp3` | „Die Drei möchte drei Äpfel!“ |
| `lucas-obst-4.mp3` | „Die Vier möchte vier Erdbeeren!“ |
| `lucas-obst-5.mp3` | „Die Fünf möchte fünf Pflaumen!“ |
| `lucas-obst-6.mp3` | „Die Sechs möchte sechs Kirschen!“ |
| `lucas-obst-7.mp3` | „Die Sieben möchte sieben Birnen!“ |
| `lucas-obst-8.mp3` | „Die Acht möchte acht Orangen!“ |
| `lucas-obst-9.mp3` | „Die Neun möchte neun Kirschen!“ |
| `lucas-zahl-1.mp3` | „Eins!“ |
| `lucas-zahl-2.mp3` | „Zwei!“ |
| `lucas-zahl-3.mp3` | „Drei!“ |
| `lucas-zahl-4.mp3` | „Vier!“ |
| `lucas-zahl-5.mp3` | „Fünf!“ |
| `lucas-zahl-6.mp3` | „Sechs!“ |
| `lucas-zahl-7.mp3` | „Sieben!“ |
| `lucas-zahl-8.mp3` | „Acht!“ |
| `lucas-zahl-9.mp3` | „Neun!“ |
| `lucas-zahl-10.mp3` | „Zehn!“ |
| `lucas-juhu.mp3` | „Juhu!“ (sevinç çığlığı, her doğru cevapta) |
| `lucas-richtig-0.mp3` | „Super! Null – gar nichts!“ |
| `lucas-richtig-1.mp3` | „Super! Genau eins!“ |
| `lucas-richtig-2.mp3` | „Super! Genau zwei!“ |
| `lucas-richtig-3.mp3` | „Super! Genau drei!“ |
| `lucas-richtig-4.mp3` | „Super! Genau vier!“ |
| `lucas-richtig-5.mp3` | „Super! Genau fünf!“ |
| `lucas-richtig-6.mp3` | „Super! Genau sechs!“ |
| `lucas-richtig-7.mp3` | „Super! Genau sieben!“ |
| `lucas-richtig-8.mp3` | „Super! Genau acht!“ |
| `lucas-richtig-9.mp3` | „Super! Genau neun!“ |
| `lucas-zu-wenig.mp3` | „Das sind zu wenig. Zähl noch mal!“ |
| `lucas-zu-viel.mp3` | „Das sind zu viele. Zähl noch mal!“ |
| `lucas-korb-leer.mp3` | „Der Korb ist noch leer.“ |
| `lucas-zu-viel-null.mp3` | „Null heißt: gar nichts!“ |

Ziggy'nin „Ups!“ sesi efektlerdeki `falsch-ups.mp3` dosyasıdır.


**Plus und Minus – Lucas'ın cümleleri.** Cümleler parça parça birleşiyor: „Wie viel ist“ + „drei“ + „plus“ + „zwei“. Eksi soru küçük bir hikâye: „Hier sind“ + „sieben“ + „Orangen“ + „Wenn ich“ + „fünf“ + „esse, wie viele bleiben übrig?“. Doğru cevapta: „Juhu!“ + „drei“ + „plus“ + „zwei“ + „ist“ + „fünf“. Bu yüzden her parçayı ayrı ve aynı tonda kaydetmek iyi olur.

| Dosya | Cümle |
|---|---|
| `lucas-wie-viel-ist.mp3` | „Wie viel ist …“ |
| `lucas-wo-landet-lucas.mp3` | „Wo landet Lucas? …“ |
| `lucas-plus.mp3` | „plus“ |
| `lucas-minus.mp3` | „minus“ |
| `lucas-ist.mp3` | „ist“ |
| `lucas-wort-0.mp3` | „null“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-1.mp3` | „eins“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-2.mp3` | „zwei“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-3.mp3` | „drei“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-4.mp3` | „vier“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-5.mp3` | „fünf“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-6.mp3` | „sechs“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-7.mp3` | „sieben“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-8.mp3` | „acht“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-9.mp3` | „neun“ (sakin, soru içinde söylenir gibi) |
| `lucas-wort-10.mp3` | „zehn“ (sakin, soru içinde söylenir gibi) |
| `lucas-hier-sind.mp3` | „Hier sind …“ |
| `lucas-wenn-ich.mp3` | „Wenn ich …“ |
| `lucas-esse-wie-viele-bleiben.mp3` | „… esse, wie viele bleiben übrig?“ |
| `lucas-obst-apfel-viele.mp3` | „Äpfel“ |
| `lucas-obst-apfel-einer.mp3` | „einen Apfel“ |
| `lucas-obst-birne-viele.mp3` | „Birnen“ |
| `lucas-obst-birne-einer.mp3` | „eine Birne“ |
| `lucas-obst-pflaume-viele.mp3` | „Pflaumen“ |
| `lucas-obst-pflaume-einer.mp3` | „eine Pflaume“ |
| `lucas-obst-erdbeere-viele.mp3` | „Erdbeeren“ |
| `lucas-obst-erdbeere-einer.mp3` | „eine Erdbeere“ |
| `lucas-obst-orange-viele.mp3` | „Orangen“ |
| `lucas-obst-orange-einer.mp3` | „eine Orange“ |
| `lucas-obst-kirsche-viele.mp3` | „Kirschen“ |
| `lucas-obst-kirsche-einer.mp3` | „eine Kirsche“ |
| `lucas-lecker.mp3` | „Mmmh, lecker!“ |
| `lucas-nochmal.mp3` | „Versuch es noch mal!“ (sayı yolunda) |
| `lucas-nochmal-zaehlen.mp3` | „Hmm, wollen wir nochmal zählen?“ |
| `lucas-ja-richtig.mp3` | „Ja, richtig!“ (eksi hikâyede, sonra „sieben minus fünf ist zwei“ parçaları) |
| `lucas-schritt-fuer-schritt.mp3` | „Schritt für Schritt!“ |

Yeme sesi `mampf.mp3` şimdilik benim ürettiğim kısa bir ısırma sesi.

## Kendi meyve ve ağaç resimlerin

`bilder/obst/` klasörüne şeffaf PNG olarak koy: `apfel.png`, `birne.png`, `pflaume.png`, `erdbeere.png`, `orange.png`, `kirsche.png` ve `baum.png`. Kare yakın oranlar en iyisi (meyveler için örneğin 300×300). Bir dosya yoksa oyun kendi çizdiği meyveyi kullanır.

Her sayının sevdiği meyve: 0 Orange, 1 Birne, 2 Pflaume, 3 Apfel, 4 Erdbeere, 5 Pflaume, 6 Kirsche, 7 Birne, 8 Orange, 9 Kirsche.

## Güncelleme yaparken

Dosyaları değiştirdikten sonra `sw.js` içindeki `VERSION` değerini bir artır (`zk-v1` → `zk-v2`). Yoksa cihazlar eski sürümü göstermeye devam eder.

## Yerel deneme

`lang/de.json` dosyası `fetch` ile okunduğu için dosyaya çift tıklayınca çalışmaz. Bir yerel sunucu gerekir, örneğin klasörde `python3 -m http.server`, sonra tarayıcıda `http://localhost:8000`. Ya da doğrudan GitHub Pages'te dene.


## Lucas'ın sesleri ve videoları (Aralık 2026)

Lucas'ın sesi eak'in Veo videolarından kesildi: `sounds/stimmen/lucas-*.mp3`. Konuşurken oynayan sessiz kısa filmler: `video/lucas/lucas-*.mp4` (parmakları yanlış sayı gösteren cümlelerde film yok, sadece ses). Hazır olan sesler `js/kumpels.js` içindeki `STIMMEN` listesinde, filmler `LUCAS_FILME` listesinde. Bir cümlenin parçalarından biri eksikse cümlenin tamamını tarayıcı sesi okur. Eksik olanlar: Video 18, 20 ve 30 (Plus und Minus soru parçaları, saat ve „mal“).

**Auf dem Markt – Lucas'ın cümleleri.** Bu oyunda tarayıcı sesi hiç kullanılmaz: kaydı olmayan cümle yalnızca konuşma balonunda yazar. Liste hazır parçalardan birleşir: „drei“ + „Äpfel“ … „eine Birne“. Yeni kayıt gelince dosyayı `sounds/stimmen/` içine koy ve adını `js/kumpels.js` içindeki `STIMMEN` listesine ekle.

| Dosya | Cümle | Durum |
|---|---|---|
| `lucas-obst-birne-einer.mp3` | „eine Birne“ (`lucas-obst-1.mp3` içinden kesildi) | var |
| `lucas-wie-viele-zusammen.mp3` | „Wie viele Früchte sind das zusammen?“ | var |
| `lucas-genug.mp3` | „Genug!“ | var |

## Zahlenzug

Her vagonda bir sayı var, biri eksik. Çocuk eksik sayıya dokunur ya da onu boş vagona sürükler.
Kolay: 1–5, dört vagon. Orta: 0–10, beş vagon. Zor: geriye doğru ve ikişer ikişer (0–10).
Sayma adımları: 2'şer (20'ye kadar), 3'er, 4'er, 5'er (30'a kadar), dört vagon.
20'den büyük sayıların Lucas kaydı henüz yok: bu trenlerde sayı yazıyla gösterilir ve sadece „ding“ çalar.

Bu oyunda tarayıcı sesi hiç kullanılmaz, sadece Lucas'ın kendi kayıtları konuşur. Soruyu treni sayarak sorar ve boş vagonda durur.

| Dosya | İçerik |
|---|---|
| `lucas-welche-zahl-fehlt.mp3` | „Welche Zahl fehlt?“ (**henüz yok**; gelince `js/kumpels.js` içindeki `STIMMEN` listesine `welche-zahl-fehlt` eklenir) |
| `lucas-zahl-0.mp3` | „Null!“ (`lucas-richtig-0.mp3` içinden kesildi) |
| `zug-tuten.mp3`, `zug-fahrt.mp3` | kodla üretilen tren düdüğü ve tren sesi |
| `video/zug-geschafft.mp4` | oyun sonu: intro videosundan kısa sessiz sahne |

## Wo landet Lucas?

Sayı doğrusunda tahmin oyunu (`spiele/landen.html`, `js/landen.js`, `css/landen.css`). Lucas paraşütle süzülür, çocuk onu aranan sayının yerine kaydırıp „Landen!“ düğmesine basar. Sonra çizgiler doğru yeri gösterir.

| Seviye | Aralık | Doğru sayılan uzaklık |
|---|---|---|
| Leicht (Vorschule) | 0–10, çizgiden çizgiye | tam yeri |
| Mittel (1. sınıf) | 0–20 | en fazla 1 |
| Schwer (2. sınıf) | 0–100 | en fazla 5 |
| Lineal (2. sınıf) | 0–15 cm, bant bazen 0'dan başlamaz | tam yeri |
| Profi (3. sınıf) | 0–1000: önce kabaca (50), sonra büyüteçle o yüzlükte (5) | |

Yanlışta indiği yerin gerçek sayısı görünür, her denemede yeni çizgi ve sayılar gelir, üç yanlıştan sonra doğru yer parlar. İlk denemede çok yakınsa altın paraşüt.
Tarayıcı sesi kullanılmaz. 20'ye kadar sayıları Lucas söyler; daha büyükleri `lucas-zahl-21.mp3` gibi kayıtlar gelince (`STIMMEN` listesine eklenince) kendiliğinden söylenir.
`schirm-auf`, `segeln`, `landung`, `strich`, `lupe`, `volltreffer` sesleri kodla üretildi.

## Zehner-Kisten (`spiele/kisten.html`)

Ziggy meyveleri döker. Çocuk her 10 meyveyi bir kasaya, 10 kasayı bir kamyona koyar (dokunarak ya da parmağını üstlerinden geçirerek), kalanı tek kalır. Sonra sayıyı karakterlerle yazar. Yanlış yazarsa ceza yok: yazdığı sayının kaç kasa, kaç tane demek olduğu, gerçek miktarın yanında gösterilir (43 ≠ 34).

| Seviye | İçerik |
|---|---|
| Leicht | 1. Klasse, 11–20, hepsi tek tek |
| Mittel | 2. Klasse, 100'e kadar, bazı kasalar hazır, bir tur birlikleri 0 olan sayı |
| Schwer | 3. Klasse, 1000'e kadar, kamyonla, bir tur onlukları 0, bir tur birlikleri 0 |
| Profi | 3. Klasse, alt alta toplama ve elde: kasa dolunca „1“ sola geçer |

Bu oyunda tarayıcı sesi kullanılmaz. Kaydı olmayan cümle sadece konuşma balonunda yazar. Yeni kayıt gelince dosyayı `sounds/stimmen/` içine koy ve adını `js/kumpels.js` içindeki `STIMMEN` listesine ekle:

| Dosya | Cümle | Durum |
|---|---|---|
| `lucas-pack-zehn-ein.mp3` | „Pack immer zehn in eine Kiste!“ | var |
| `lucas-welche-zahl.mp3` | „Welche Zahl ist das?“ | eksik, isteğe bağlı |

`kiste-zu.mp3`, `lkw-faehrt.mp3` ve `obst-purzelt.mp3` kodla üretildi, süreleri animasyonlara göre ayarlı. `zahl-0-stern.png`, 101 ya da 307 gibi asal sayılardaki yıldızlı Null.

## Einmaleins-Gärten (`spiele/gaerten.html`)

Her sayının evinin bahçesi var. Çocuk sıra sıra eker, yağmur yağar, filizler meyve olur, sonra sonucu karakterlerle yazar. Her turda en fazla üç tohum paketi (1, 2, 5, 10 sıra) kullanılır. Böylece zor çarpım kolaylardan kurulur: 6 · 4 = 5 · 4 + 1 · 4. Bir sıra fazla ekilirse Ziggy yer: 9 · 4 = 10 · 4 − 1 · 4.

| Seviye (`data-stufe`) | İçerik |
|---|---|
| `doppelt` | ikiye katlama: aynı uzunluktaki sırayı bul, 4 + 4 |
| `mal` | çarpım tablosu |
| `teilen` | meyveleri sepetlere eşit paylaştırma |
| `rest` | kalanlı bölme, kalanı Ziggy yer |
| `gross` | 10'lar ve 100'lerle çarpma (her küçük bahçede gerçekten 10 ya da 100 bitki var) |

Tarayıcı sesi kullanılmaz. Kaydı olmayan cümle sadece balonda yazar. Yeni kaydı `sounds/stimmen/` içine koy, adını `js/kumpels.js` içindeki `STIMMEN` listesine ekle:

| Dosya | Cümle | Durum |
|---|---|---|
| `lucas-mal.mp3` | „mal“ („Wie viel ist sechs mal vier?“ için) | eksik, en önemlisi |
| `lucas-pflanze-reihen.mp3` | „Pflanze die Reihen!“ | eksik, isteğe bağlı |
| `lucas-pflanze-gleiche-reihe.mp3` | „Pflanze die gleiche Reihe noch einmal!“ | eksik, isteğe bağlı |
| `lucas-verteile-gerecht.mp3` | „Verteile gerecht!“ | eksik, isteğe bağlı |

`samen.mp3`, `regen.mp3`, `wachsen.mp3` ve `ziggy-kichern.mp3` kodla üretildi, süreleri animasyonlara göre ayarlı.

## Lucas’ Turmuhr

Köy meydanındaki kule saati durmuş. Çocuk Lucas'ın bir gününü yaşar ve her sahnede saati ayarlar; sonra saat yürür, çan doğru sayıda çalar.
Vorschule: günün sırası. 1. Klasse: tam saatler. 2. Klasse: halb / Viertel ve 24 saatlik dakikalar. 3. Klasse: süre (bitiş, kaç dakika, başlangıç).
Sahneler `js/turmuhr-szenen.js` içinde çizilir, Lucas her zaman hazır resimdir. `turm-*.mp3` ve `szene-*.mp3` kodla üretildi. `hintergruende/dorf-ohne-himmel.webp`, `dorf.jpg` resminin gökyüzü çıkarılmış hâlidir.

Tarayıcı sesi kullanılmaz. Eksik Lucas kayıtları (gelince adı `js/kumpels.js` içindeki `STIMMEN` listesine eklenir, oyun kendiliğinden kullanır):

| Dosya | Cümle |
|---|---|
| `lucas-stell-die-uhr.mp3` | „Stell die Uhr!“ |
| `lucas-wie-spaet.mp3` | „Wie spät ist es?“ |
| `lucas-was-zuerst.mp3` | „Was macht Lucas zuerst?“ |
| `lucas-uhr.mp3` | „Uhr“ („sieben“ + „Uhr“) |
| `lucas-halb.mp3`, `lucas-viertel-nach.mp3`, `lucas-viertel-vor.mp3` | „halb“, „Viertel nach“, „Viertel vor“ (+ „acht“) |
| `lucas-wort-11.mp3`, `lucas-wort-12.mp3` | „elf“, „zwölf“ (sakin, „halb zwölf“ için; tam saatte `lucas-zahl-11/12` kullanılır) |
| `lucas-wann-fertig.mp3`, `lucas-wie-viele-minuten.mp3`, `lucas-wann-angefangen.mp3` | „Wann ist er fertig?“, „Wie viele Minuten sind das?“, „Wann hat er angefangen?“ |
