/* Die Zahlenkumpels – Lernweg: alle Spiele nach Klassen, von leicht nach schwer.
   Eine Station ist ein Spiel in einer bestimmten Stufe. Neue Spiele hier an der passenden Stelle eintragen.
   Ein Spiel erscheint erst, wenn seine Texte (spiele.<name>.titel) in lang/de.json stehen –
   so darf ein Spiel hier schon eingetragen sein, bevor es fertig ist.
   Der Fortschritt kommt aus den gesammelten Sternen und bleibt nur auf diesem Gerät. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;

  // spiel, stufe, umfang (steht klein auf der Karte), thema (spiele.auswahl.thema.…)
  const WEG = {
    vorschule: [
      ["obstkorb", "leicht", "1 – 3", "zaehlen"],
      ["obstkorb", "mittel", "1 – 5", "zaehlen"],
      ["obstkorb", "schwer", "0 – 9", "zaehlen"],
      ["laufen", "leicht", "1 – 10", "zaehlen"],
      ["zug", "leicht", "1 – 5", "reihe"],
      ["zug", "mittel", "0 – 10", "reihe"],
      ["landen", "leicht", "0 – 10", "strahl"]
    ],
    klasse1: [
      ["zug", "schwer", "vor und zurück", "reihe"],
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
      ["gerade", "mittel", "10 – 20", "gerade"],
      ["markt", "schwer", "+ bis 20", "plus20"]
    ],
    klasse2: [
      ["laufen", "schwer", "1 – 30", "zahlen100"],
      ["laufen", "profi", "1 – 50", "zahlen100"],
      ["landen", "schwer", "0 – 100", "strahl"],
      ["gerade", "schwer", "21 – 99", "gerade"],
      ["zehnerfreunde", "profi", "30 + ? = 100", "hundert"],
      ["zug", "schritt2", "2, 4, 6 …", "schritte"],
      ["zug", "schritt5", "5, 10, 15 …", "schritte"],
      ["zug", "schritt3", "3, 6, 9 …", "schritte"],
      ["zug", "schritt4", "4, 8, 12 …", "schritte"],
      ["landen", "lineal", "0 – 15 cm", "laenge"]
    ],
    klasse3: [
      ["landen", "profi", "0 – 1000", "strahl"]
    ]
  };
  const KLASSEN = Object.keys(WEG);

  // Bild auf der Karte: Figuren (f:name), Obst (o:name) oder Zeichen. "spiel-stufe" geht vor "spiel".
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
    landen: ["f:lucas", "f:zahl-7"], "landen-mittel": ["f:lucas", "f:zahl-1-stern", "f:zahl-3"], "landen-schwer": ["f:lucas", "f:zahl-4-stern", "f:zahl-7"],
    "landen-lineal": ["f:lucas", "f:zahl-5", "cm"], "landen-profi": ["f:lucas", "f:zahl-3-ohne", "f:zahl-4", "f:zahl-2-ohne"]
  };

  function gibtEs(spiel) { return typeof K.t("spiele." + spiel + ".titel") === "string" && K.t("spiele." + spiel + ".titel") !== "spiele." + spiel + ".titel"; }
  function stationen(klasse) {
    const sterne = S.leseSterne();
    return WEG[klasse].filter(function (s) { return gibtEs(s[0]); }).map(function (s) {
      return { spiel: s[0], stufe: s[1], umfang: s[2], thema: s[3], sterne: (sterne[s[0]] || {})[s[1]] || 0 };
    });
  }
  // Die nächste Station ist die erste ohne Sterne; -1 = alles geschafft (oder noch leer)
  function naechste(liste) { return liste.findIndex(function (s) { return !s.sterne; }); }

  // Zuletzt gewählte Klasse, nur auf diesem Gerät
  const SPEICHER = "zk-klasse";
  function leseKlasse() {
    let k = null; try { k = localStorage.getItem(SPEICHER); } catch (e) {}
    return KLASSEN.indexOf(k) >= 0 ? k : KLASSEN[0];
  }
  function merkeKlasse(k) { try { localStorage.setItem(SPEICHER, k); } catch (e) {} }

  window.Lernweg = { WEG: WEG, KLASSEN: KLASSEN, BILDER: BILDER, stationen: stationen, naechste: naechste, leseKlasse: leseKlasse, merkeKlasse: merkeKlasse };
})();
