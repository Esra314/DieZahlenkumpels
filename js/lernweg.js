/* Die Zahlenkumpels – Spieleliste: jedes Spiel steht einmal auf der Spiele-Seite, von leicht nach schwer.
   Die Reihenfolge ist nur ein Vorschlag, alle Spiele sind offen. Die Stufen wählt das Kind im Spiel.
   Ein Spiel erscheint erst, wenn seine Texte (spiele.<name>.titel) in lang/de.json stehen –
   so darf ein Spiel hier schon eingetragen sein, bevor es fertig ist.
   Die Sterne bleiben nur auf diesem Gerät. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;

  // Reihenfolge der Karten wie die Themen in der Schule (Vorschule bis 3. Klasse): Zahlen kennenlernen und zählen, rechnen, besondere Themen.
  const REIHENFOLGE = ["obstkorb", "laufen", "bobo", "zug", "landen", "waage", "plusminus", "markt", "zehnerfreunde",
    "kisten", "ueberzehn", "passiert", "bauplan", "turmuhr", "gerade", "gaerten"];

  // Alle Stufen: spiel, stufe, umfang, thema. Die Klassen ordnen nur diese Liste, die Seite zeigt sie nicht an.
  // Die Spiele-Seite zählt hier, wie viele Stufen (und damit Sterne) ein Spiel hat.
  const WEG = {
    vorschule: [
      ["obstkorb", "leicht", "1 – 3", "zaehlen"],
      ["obstkorb", "mittel", "1 – 5", "zaehlen"],
      ["obstkorb", "schwer", "0 – 9", "zaehlen"],
      ["laufen", "leicht", "1 – 10", "zaehlen"],
      ["waage", "leicht", "1 – 10", "vergleichen"],
      ["bobo", "leicht", "1 – 6", "blick"],
      ["zug", "leicht", "1 – 5", "reihe"],
      ["zug", "mittel", "0 – 10", "reihe"],
      ["turmuhr", "tag", "morgens – abends", "tag"],
      ["bauplan", "leicht", "● ▲ ■", "formen"],
      ["landen", "leicht", "0 – 10", "strahl"]
    ],
    klasse1: [
      ["zug", "schwer", "vor und zurück", "reihe"],
      ["waage", "mittel", "7 = 3 + ?", "zerlegen"],
      ["bobo", "mittel", "5 – 10", "blick"],
      ["plusminus", "leicht", "+ bis 5", "plusminus"],
      ["markt", "leicht", "+ bis 5", "plusminus"],
      ["plusminus", "mittel", "+ − bis 10", "plusminus"],
      ["markt", "mittel", "+ bis 10", "plusminus"],
      ["plusminus", "schwer", "Zahlenweg", "plusminus"],
      ["zehnerfreunde", "leicht", "7 + ? = 10", "zehn"],
      ["zehnerfreunde", "mittel", "? + ? = 10", "zehn"],
      ["zehnerfreunde", "schwer", "5 + ? + ? = 10", "zehn"],
      ["gerade", "leicht", "0 – 9", "gerade"],
      ["laufen", "mittel", "1 – 20", "zahlen20"],
      ["landen", "mittel", "0 – 20", "strahl"],
      ["kisten", "leicht", "11 – 20", "zahlen20"],
      ["bobo", "schwer", "11 – 20", "blick"],
      ["gerade", "mittel", "10 – 20", "gerade"],
      ["markt", "schwer", "+ bis 20", "plus20"],
      ["turmuhr", "voll", "7 Uhr", "uhr"],
      ["bauplan", "mittel", "drehen, zählen", "formen"],
      ["ueberzehn", "leicht", "8 + 5", "ueberzehn"],
      ["passiert", "leicht", "+ und −", "geschichten"],
      ["ueberzehn", "mittel", "13 − 5", "ueberzehn"],
      ["gaerten", "doppelt", "4 + 4", "verdoppeln"]
    ],
    klasse2: [
      ["laufen", "schwer", "1 – 30", "zahlen100"],
      ["laufen", "profi", "1 – 50", "zahlen100"],
      ["landen", "schwer", "0 – 100", "strahl"],
      ["kisten", "mittel", "bis 100", "zahlen100"],
      ["bobo", "profi", "20 – 99", "blick"],
      ["gerade", "schwer", "21 – 99", "gerade"],
      ["zehnerfreunde", "profi", "30 + ? = 100", "hundert"],
      ["ueberzehn", "schwer", "38 + 5", "ueberzehn"],
      ["zug", "schritt2", "2, 4, 6 …", "schritte"],
      ["zug", "schritt5", "5, 10, 15 …", "schritte"],
      ["zug", "schritt3", "3, 6, 9 …", "schritte"],
      ["zug", "schritt4", "4, 8, 12 …", "schritte"],
      ["turmuhr", "halb", "halb 8", "uhr"],
      ["turmuhr", "minuten", "16:25", "uhr"],
      ["bauplan", "schwer", "wie im Spiegel", "spiegeln"],
      ["landen", "lineal", "0 – 15 cm", "laenge"],
      ["passiert", "mittel", "mal und geteilt", "geschichten"],
      ["waage", "schwer", "4 · 3 = 6 + ?", "gleich"],
      ["gaerten", "mal", "6 · 4", "einmaleins"],
      ["gaerten", "teilen", "24 : 4", "teilen"]
    ],
    klasse3: [
      ["bauplan", "profi", "Bauplan, Netze", "wuerfel"],
      ["landen", "profi", "0 – 1000", "strahl"],
      ["kisten", "schwer", "bis 1000", "zahlen1000"],
      ["kisten", "profi", "128 + 45", "schriftlich"],
      ["waage", "profi", "g und kg", "gewicht"],
      ["passiert", "schwer", "3 · 4 − 2", "geschichten"],
      ["turmuhr", "dauer", "15:40 → 16:15", "dauer"],
      ["ueberzehn", "profi", "296 + 7", "ueberhundert"],
      ["gaerten", "rest", "23 : 4", "rest"],
      ["gaerten", "gross", "3 · 40", "malgross"]
    ]
  };

  // Bild auf der Karte: Figuren (f:name), Obst (o:name) oder Zeichen. Die Spiele-Seite nimmt das Bild von "spiel".
  // Zweistellige Zahlen: Stern nur, wenn die ganze Zahl eine Primzahl ist (-stern / -ohne).
  const BILDER = {
    obstkorb: ["f:zahl-3", "o:apfel"], "obstkorb-mittel": ["f:zahl-5", "o:pflaume"], "obstkorb-schwer": ["f:zahl-9", "o:kirsche"],
    laufen: ["f:lucas", "f:zahl-4"], "laufen-mittel": ["f:lucas", "f:zahl-2-ohne", "f:zahl-0"],
    "laufen-schwer": ["f:lucas", "f:zahl-3-ohne", "f:zahl-0"], "laufen-profi": ["f:lucas", "f:zahl-5-ohne", "f:zahl-0"],
    zug: ["f:zahl-1", "?", "f:zahl-3"], "zug-mittel": ["f:zahl-6", "?", "f:zahl-8"], "zug-schwer": ["f:zahl-9", "?", "f:zahl-7"],
    "zug-schritt2": ["f:zahl-2", "f:zahl-4", "?"], "zug-schritt3": ["f:zahl-3", "f:zahl-6", "?"],
    "zug-schritt4": ["f:zahl-4", "f:zahl-8", "?"], "zug-schritt5": ["f:zahl-5", "?"],
    plusminus: ["f:zahl-2", "+", "f:zahl-3"], "plusminus-mittel": ["f:zahl-7", "−", "f:zahl-4"], "plusminus-schwer": ["f:lucas", "?"],
    markt: ["o:apfel", "+", "o:birne"], "markt-mittel": ["o:pflaume", "+", "o:kirsche"], "markt-schwer": ["o:erdbeere", "+", "o:orange"],
    zehnerfreunde: ["f:zahl-7", "+", "?"], "zehnerfreunde-mittel": ["f:zahl-6", "+", "f:zahl-4"],
    "zehnerfreunde-schwer": ["f:zahl-5", "f:zahl-3", "f:zahl-2"], "zehnerfreunde-profi": ["f:zahl-3-ohne", "f:zahl-0", "+", "?"],
    gerade: ["f:zahl-4", "f:zahl-3"], "gerade-mittel": ["f:zahl-1", "f:zahl-2-ohne"], "gerade-schwer": ["f:zahl-8", "f:zahl-7-ohne"],
    turmuhr: ["f:zahl-7", "Uhr"], "turmuhr-halb": ["halb", "f:zahl-8"],
    "turmuhr-minuten": ["f:zahl-5", "min"], "turmuhr-dauer": ["f:lucas-film", "? min"],
    bauplan: ["f:ziggy", "▲"], "bauplan-mittel": ["f:ziggy", "?", "▲"], "bauplan-schwer": ["◢", "f:ziggy", "◣"], "bauplan-profi": ["f:ziggy", "?"],
    landen: ["f:lucas", "f:zahl-7"], "landen-mittel": ["f:lucas", "f:zahl-1-stern", "f:zahl-3"], "landen-schwer": ["f:lucas", "f:zahl-4-stern", "f:zahl-7"],
    "landen-lineal": ["f:lucas", "f:zahl-5", "cm"], "landen-profi": ["f:lucas", "f:zahl-3-ohne", "f:zahl-4", "f:zahl-2-ohne"],
    kisten: ["f:ziggy", "f:zahl-1", "f:zahl-0"], "kisten-mittel": ["f:ziggy", "f:zahl-3-ohne", "f:zahl-4"],
    "kisten-schwer": ["f:zahl-2-ohne", "f:zahl-5-ohne", "f:zahl-3-ohne"], "kisten-profi": ["f:zahl-2-ohne", "f:zahl-8", "+", "?"],
    waage: ["f:bruno", "o:apfel", "?"], "waage-mittel": ["f:bruno", "f:zahl-7", "="], "waage-schwer": ["f:bruno", "=", "f:zahl-6"], "waage-profi": ["f:bruno", "kg"],
    ueberzehn: ["f:lucas", "f:zahl-1", "f:zahl-0"], "ueberzehn-schwer": ["f:lucas", "f:zahl-4", "f:zahl-0"], "ueberzehn-profi": ["f:zahl-3-ohne", "f:zahl-0", "f:zahl-0"],
    passiert: ["f:bobo", "?", "f:ziggy"], "passiert-mittel": ["f:bruno", "?", "f:lucas"], "passiert-schwer": ["f:lucas", "?", "f:ziggy"],
    bobo: ["f:bobo", "f:zahl-6"], "bobo-mittel": ["f:bobo", "f:zahl-8"],
    "bobo-schwer": ["f:bobo", "f:zahl-1", "f:zahl-5-ohne"], "bobo-profi": ["f:bobo", "f:zahl-4", "f:zahl-6"],
    gaerten: ["f:zahl-6", "·", "f:zahl-4"], "gaerten-doppelt": ["f:zahl-4", "+", "f:zahl-4"], "gaerten-teilen": ["o:erdbeere", ":", "f:zahl-4"],
    "gaerten-rest": ["o:kirsche", ":", "f:zahl-6"], "gaerten-gross": ["f:zahl-3", "·", "f:zahl-4", "f:zahl-0"]
  };

  function gibtEs(spiel) { return typeof K.t("spiele." + spiel + ".titel") === "string" && K.t("spiele." + spiel + ".titel") !== "spiele." + spiel + ".titel"; }
  // [{ spiel, stufen, sterne }] in der Reihenfolge der Karten; Spiele ohne Platz in REIHENFOLGE kommen ans Ende
  function spiele() {
    const sterne = S.leseSterne(), stufen = {};
    Object.values(WEG).flat().forEach(function (s) { (stufen[s[0]] = stufen[s[0]] || []).push(s[1]); });
    const namen = REIHENFOLGE.concat(Object.keys(stufen).filter(function (n) { return REIHENFOLGE.indexOf(n) < 0; }));
    return namen.filter(function (n) { return stufen[n] && gibtEs(n); }).map(function (n) {
      const hat = sterne[n] || {};
      return { spiel: n, stufen: stufen[n].length, sterne: stufen[n].reduce(function (sum, st) { return sum + (hat[st] || 0); }, 0) };
    });
  }

  window.Lernweg = { WEG: WEG, REIHENFOLGE: REIHENFOLGE, BILDER: BILDER, spiele: spiele };
})();
