# Die Zahlenkumpels

Almanca çocuk dizisi „Die Zahlenkumpels“ için web sitesi ve matematik oyunları.
Saf HTML, CSS ve JavaScript. Derleme adımı yok, GitHub Pages'te doğrudan çalışır.
Reklam, çerez ve takip yok. `localStorage` sadece ses ayarını saklar.

## Klasörler

| Klasör | İçerik |
|---|---|
| `index.html` | Başlangıç sayfası (geçici, tasarımı sonra seçilecek) |
| `spiele/` | Oyun seçme sayfası (`index.html`), `obstkorb.html` (Obst sammeln), `plusminus.html` (Plus und Minus) |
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
| `lied-alles-im-paar.mp3` | Alles im Paar | Gerade oder Ungerade oyunu için saklı |
| `lied-hallo-ich-bin-die-eins.mp3` | Hallo, ich bin die Eins | Figuren / Hallo-oyunu için saklı |

**Obst sammeln – Lütfü'nün cümleleri** (`sounds/stimmen/` içine). Bütün soruları ve cevapları Lütfü söyler, sayılar konuşmaz. Cümle ekrandaki metinle birebir aynı olmalı:

| Dosya | Cümle |
|---|---|
| `luetfue-obst-0.mp3` | „Die Null möchte keine Orangen!“ |
| `luetfue-obst-1.mp3` | „Die Eins möchte eine Birne!“ |
| `luetfue-obst-2.mp3` | „Die Zwei möchte zwei Pflaumen!“ |
| `luetfue-obst-3.mp3` | „Die Drei möchte drei Äpfel!“ |
| `luetfue-obst-4.mp3` | „Die Vier möchte vier Erdbeeren!“ |
| `luetfue-obst-5.mp3` | „Die Fünf möchte fünf Pflaumen!“ |
| `luetfue-obst-6.mp3` | „Die Sechs möchte sechs Kirschen!“ |
| `luetfue-obst-7.mp3` | „Die Sieben möchte sieben Birnen!“ |
| `luetfue-obst-8.mp3` | „Die Acht möchte acht Orangen!“ |
| `luetfue-obst-9.mp3` | „Die Neun möchte neun Kirschen!“ |
| `luetfue-zahl-1.mp3` | „Eins!“ |
| `luetfue-zahl-2.mp3` | „Zwei!“ |
| `luetfue-zahl-3.mp3` | „Drei!“ |
| `luetfue-zahl-4.mp3` | „Vier!“ |
| `luetfue-zahl-5.mp3` | „Fünf!“ |
| `luetfue-zahl-6.mp3` | „Sechs!“ |
| `luetfue-zahl-7.mp3` | „Sieben!“ |
| `luetfue-zahl-8.mp3` | „Acht!“ |
| `luetfue-zahl-9.mp3` | „Neun!“ |
| `luetfue-zahl-10.mp3` | „Zehn!“ |
| `luetfue-juhu.mp3` | „Juhu!“ (sevinç çığlığı, her doğru cevapta) |
| `luetfue-richtig-0.mp3` | „Super! Null – gar nichts!“ |
| `luetfue-richtig-1.mp3` | „Super! Genau eins!“ |
| `luetfue-richtig-2.mp3` | „Super! Genau zwei!“ |
| `luetfue-richtig-3.mp3` | „Super! Genau drei!“ |
| `luetfue-richtig-4.mp3` | „Super! Genau vier!“ |
| `luetfue-richtig-5.mp3` | „Super! Genau fünf!“ |
| `luetfue-richtig-6.mp3` | „Super! Genau sechs!“ |
| `luetfue-richtig-7.mp3` | „Super! Genau sieben!“ |
| `luetfue-richtig-8.mp3` | „Super! Genau acht!“ |
| `luetfue-richtig-9.mp3` | „Super! Genau neun!“ |
| `luetfue-zu-wenig.mp3` | „Das sind zu wenig. Zähl noch mal!“ |
| `luetfue-zu-viel.mp3` | „Das sind zu viele. Zähl noch mal!“ |
| `luetfue-korb-leer.mp3` | „Der Korb ist noch leer.“ |
| `luetfue-zu-viel-null.mp3` | „Null heißt: gar nichts!“ |

Ziggy'nin „Ups!“ sesi efektlerdeki `falsch-ups.mp3` dosyasıdır.


**Plus und Minus – Lütfü'nün cümleleri.** Cümleler parça parça birleşiyor: „Wie viel ist“ + „drei“ + „plus“ + „zwei“. Eksi soru küçük bir hikâye: „Hier sind“ + „sieben“ + „Orangen“ + „Wenn ich“ + „fünf“ + „esse, wie viele bleiben übrig?“. Doğru cevapta: „Juhu!“ + „drei“ + „plus“ + „zwei“ + „ist“ + „fünf“. Bu yüzden her parçayı ayrı ve aynı tonda kaydetmek iyi olur.

| Dosya | Cümle |
|---|---|
| `luetfue-wie-viel-ist.mp3` | „Wie viel ist …“ |
| `luetfue-wo-landet-luetfue.mp3` | „Wo landet Lütfü? …“ |
| `luetfue-plus.mp3` | „plus“ |
| `luetfue-minus.mp3` | „minus“ |
| `luetfue-ist.mp3` | „ist“ |
| `luetfue-wort-0.mp3` | „null“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-1.mp3` | „eins“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-2.mp3` | „zwei“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-3.mp3` | „drei“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-4.mp3` | „vier“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-5.mp3` | „fünf“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-6.mp3` | „sechs“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-7.mp3` | „sieben“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-8.mp3` | „acht“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-9.mp3` | „neun“ (sakin, soru içinde söylenir gibi) |
| `luetfue-wort-10.mp3` | „zehn“ (sakin, soru içinde söylenir gibi) |
| `luetfue-hier-sind.mp3` | „Hier sind …“ |
| `luetfue-wenn-ich.mp3` | „Wenn ich …“ |
| `luetfue-esse-wie-viele-bleiben.mp3` | „… esse, wie viele bleiben übrig?“ |
| `luetfue-obst-apfel-viele.mp3` | „Äpfel“ |
| `luetfue-obst-apfel-einer.mp3` | „einen Apfel“ |
| `luetfue-obst-birne-viele.mp3` | „Birnen“ |
| `luetfue-obst-birne-einer.mp3` | „eine Birne“ |
| `luetfue-obst-pflaume-viele.mp3` | „Pflaumen“ |
| `luetfue-obst-pflaume-einer.mp3` | „eine Pflaume“ |
| `luetfue-obst-erdbeere-viele.mp3` | „Erdbeeren“ |
| `luetfue-obst-erdbeere-einer.mp3` | „eine Erdbeere“ |
| `luetfue-obst-orange-viele.mp3` | „Orangen“ |
| `luetfue-obst-orange-einer.mp3` | „eine Orange“ |
| `luetfue-obst-kirsche-viele.mp3` | „Kirschen“ |
| `luetfue-obst-kirsche-einer.mp3` | „eine Kirsche“ |
| `luetfue-lecker.mp3` | „Mmmh, lecker!“ |
| `luetfue-nochmal.mp3` | „Versuch es noch mal!“ (sayı yolunda) |
| `luetfue-nochmal-zaehlen.mp3` | „Hmm, wollen wir nochmal zählen?“ |
| `luetfue-ja-richtig.mp3` | „Ja, richtig!“ (eksi hikâyede, sonra „sieben minus fünf ist zwei“ parçaları) |
| `luetfue-schritt-fuer-schritt.mp3` | „Schritt für Schritt!“ |

Yeme sesi `mampf.mp3` şimdilik benim ürettiğim kısa bir ısırma sesi.

## Kendi meyve ve ağaç resimlerin

`bilder/obst/` klasörüne şeffaf PNG olarak koy: `apfel.png`, `birne.png`, `pflaume.png`, `erdbeere.png`, `orange.png`, `kirsche.png` ve `baum.png`. Kare yakın oranlar en iyisi (meyveler için örneğin 300×300). Bir dosya yoksa oyun kendi çizdiği meyveyi kullanır.

Her sayının sevdiği meyve: 0 Orange, 1 Birne, 2 Pflaume, 3 Apfel, 4 Erdbeere, 5 Pflaume, 6 Kirsche, 7 Birne, 8 Orange, 9 Kirsche.

## Güncelleme yaparken

Dosyaları değiştirdikten sonra `sw.js` içindeki `VERSION` değerini bir artır (`zk-v1` → `zk-v2`). Yoksa cihazlar eski sürümü göstermeye devam eder.

## Yerel deneme

`lang/de.json` dosyası `fetch` ile okunduğu için dosyaya çift tıklayınca çalışmaz. Bir yerel sunucu gerekir, örneğin klasörde `python3 -m http.server`, sonra tarayıcıda `http://localhost:8000`. Ya da doğrudan GitHub Pages'te dene.
