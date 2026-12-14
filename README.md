# Die Zahlenkumpels

Almanca çocuk dizisi „Die Zahlenkumpels“ için web sitesi ve matematik oyunları.
Saf HTML, CSS ve JavaScript. Derleme adımı yok, GitHub Pages'te doğrudan çalışır.
Reklam, çerez ve takip yok. `localStorage` sadece ses ayarını saklar.

## Klasörler

| Klasör | İçerik |
|---|---|
| `index.html` | Başlangıç sayfası (geçici, tasarımı sonra seçilecek) |
| `spiele/` | Oyunlar. İlk oyun: `obstkorb.html` (Obst sammeln) |
| `bilder/figuren/` | Şeffaf karakter resimleri (`zahl-0.png` … `zahl-9.png`, `lucas.png`, `bobo.png`, `bruno.png`, `ziggy.png`) |
| `hintergruende/` | Sayıların evleri (`haus-0.jpg` … `haus-9.jpg`), köy ve yol |
| `sounds/` | Efektler, müzik ve `stimmen/` içinde sesli komutlar |
| `schrift/` | Lilita One yazı tipi (SIL Open Font License, `OFL-LilitaOne.txt`) |
| `lang/de.json` | Bütün Almanca metinler |
| `js/kumpels.js` | Ortak kod: metinler, ses düğmeleri, çevrimdışı çalışma |
| `manifest.webmanifest`, `sw.js` | PWA (uygulama olarak yükleme ve çevrimdışı) |

## Ses dosyaları

Bir dosya eksikse oyun sessizce devam eder. Dosyaları bu adlarla `sounds/` klasörüne koyman yeterli.

**Efektler ve müzik:** `richtig-tada.mp3`, `falsch-ups.mp3`, `zaehl-ding.mp3`, `jingle-zehn.mp3`, `uebergang.mp3`, `musik-dorf.mp3`, `musik-ruhig.mp3`

**Obst sammeln – sayıların istekleri** (her sayı kendi sesiyle, metin ekrandakiyle birebir aynı olmalı):

| Dosya | Kim söyler | Cümle |
|---|---|---|
| `sounds/stimmen/obst-0.mp3` | Null | „Ich möchte keine Orangen!“ |
| `sounds/stimmen/obst-1.mp3` | Eins | „Bring mir eine Birne!“ |
| `sounds/stimmen/obst-2.mp3` | Zwei | „Bring mir zwei Pflaumen!“ |
| `sounds/stimmen/obst-3.mp3` | Drei | „Bring mir drei Äpfel!“ |
| `sounds/stimmen/obst-4.mp3` | Vier | „Bring mir vier Erdbeeren!“ |
| `sounds/stimmen/obst-5.mp3` | Fünf | „Bring mir fünf Pflaumen!“ |
| `sounds/stimmen/obst-6.mp3` | Sechs | „Bring mir sechs Kirschen!“ |
| `sounds/stimmen/obst-7.mp3` | Sieben | „Bring mir sieben Birnen!“ |
| `sounds/stimmen/obst-8.mp3` | Acht | „Bring mir acht Orangen!“ |
| `sounds/stimmen/obst-9.mp3` | Neun | „Bring mir neun Kirschen!“ |

**Sayma sesleri** (sepete her meyve girince, ding'den sonra):

| Dosya | Kim söyler | Cümle |
|---|---|---|
| `sounds/stimmen/zahl-1.mp3` | Lucas | „Eins!“ |
| `sounds/stimmen/zahl-2.mp3` | Lucas | „Zwei!“ |
| `sounds/stimmen/zahl-3.mp3` | Lucas | „Drei!“ |
| `sounds/stimmen/zahl-4.mp3` | Lucas | „Vier!“ |
| `sounds/stimmen/zahl-5.mp3` | Lucas | „Fünf!“ |
| `sounds/stimmen/zahl-6.mp3` | Lucas | „Sechs!“ |
| `sounds/stimmen/zahl-7.mp3` | Lucas | „Sieben!“ |
| `sounds/stimmen/zahl-8.mp3` | Lucas | „Acht!“ |
| `sounds/stimmen/zahl-9.mp3` | Lucas | „Neun!“ |
| `sounds/stimmen/zahl-10.mp3` | Lucas | „Zehn!“ |

## Güncelleme yaparken

Dosyaları değiştirdikten sonra `sw.js` içindeki `VERSION` değerini bir artır (`zk-v1` → `zk-v2`). Yoksa cihazlar eski sürümü göstermeye devam eder.

## Yerel deneme

`lang/de.json` dosyası `fetch` ile okunduğu için dosyaya çift tıklayınca çalışmaz. Bir yerel sunucu gerekir, örneğin klasörde `python3 -m http.server`, sonra tarayıcıda `http://localhost:8000`. Ya da doğrudan GitHub Pages'te dene.
