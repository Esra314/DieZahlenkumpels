/* Spiel: Wo landet Lucas?
   Lucas schwebt am Fallschirm über einem Zahlenstrahl. Das Kind schätzt, wo die gesuchte Zahl liegt,
   schiebt Lucas dorthin und lässt ihn landen. Danach zeigen die Striche die richtige Stelle.
   Mathe-Regel: Alles steht an der Stelle anteil(wert). Lucas landet immer auf einer ganzen Zahl,
   das Schildchen unter ihm nennt genau diese Zahl, und richtig ist, was höchstens `nah` neben state.ziel liegt.
   Jeder Fehlversuch bringt neue Striche und Zahlen, nach drei leuchtet die Stelle.
   Lineal: das Band beginnt bei state.anfang und ist state.laenge cm lang, Lucas landet an seinem Ende.
   Tausend: zuerst grob auf 0–1000, dann mit der Lupe im richtigen Hunderter.
   Stimme: nur Lucas' eigene Aufnahmen, nie die Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 6;
  // marken: je Hilfe-Stand [Abstand der Striche, Abstand der Zahlen]; der letzte Stand zeigt auch die Lösung.
  // nah: gilt als gelandet, gold: Volltreffer (nur beim ersten Versuch), raster: Lucas springt von Strich zu Strich
  const STUFEN = {
    leicht: { bis: 10, nah: 0, gold: 0, raster: true, marken: [[1, 10], [1, 5], [1, 1]] },
    mittel: { bis: 20, nah: 1, gold: 0, marken: [[5, 10], [1, 5], [1, 1]] },
    lineal: { bis: 15, nah: 0, gold: 0, raster: true, lineal: true, marken: [[1, 5], [1, 1], [1, 1]] },
    schwer: { bis: 100, nah: 5, gold: 2, marken: [[50, 100], [10, 50], [10, 10]] },
    profi: { bis: 1000, nah: 50, gold: 50, lupe: { nah: 5, gold: 2, marken: [[10, 50], [10, 10], [1, 10]] }, marken: [[500, 1000], [100, 500], [100, 100]] }
  };
  const state = { stufe: "leicht", runde: 0, fehler: 0, versuche: 0, gold: true, aufgaben: [], ergebnisse: [], ziel: 0, anfang: 0, laenge: 0, von: 0, bis: 10, regel: STUFEN.leicht, wert: 0, bewegt: false, gesperrt: true };

  /* Jeder Ablauf merkt sich seine Nummer; beginnt ein neuer, bleibt der alte bei der nächsten Pause stehen. */
  let ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(versprechen) {
      return new Promise(function (r) { versprechen.then(function (w) { if (nr === ablauf) r(w); }); });
    }
    return {
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, ms); })); },
      // Spricht nur, was es als Aufnahme gibt. Dauert mindestens ms, höchstens 5 Sekunden.
      sag: function (namen, ms) {
        const dateien = namen.filter(kannSagen).map(datei);
        let stimme = Promise.resolve();
        if (dateien.length) { $("lucas").classList.add("spricht"); stimme = K.sprich("", dateien).then(function () { $("lucas").classList.remove("spricht"); }); }
        const hoechstens = new Promise(function (r) { setTimeout(r, 5000); });
        return weiter(Promise.all([Promise.race([stimme, hoechstens]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      },
      // Ruft malen(0…1) über die Dauer auf
      bewege: function (ms, malen) {
        return new Promise(function (r) {
          let start = null;
          function bild(z) {
            if (nr !== ablauf) return;
            if (start === null) start = z;
            const t = Math.min(1, (z - start) / ms);
            malen(t);
            if (t < 1) requestAnimationFrame(bild); else r();
          }
          requestAnimationFrame(bild);
        });
      }
    };
  }
  function datei(n) { return "stimmen/lucas-" + n + ".mp3"; }
  function kannSagen(n) { return K.hatStimme(datei(n)); }

  /* ---------- Aufgaben ---------- */
  // Eine 0 mit Stern gibt es nicht als Bild: Primzahlen wie 307 kommen deshalb nicht vor
  function erlaubt(n, stufe) {
    if (S.istPrim(n) && String(n).indexOf("0") >= 0) return false;
    if (stufe === "mittel") return n !== 10;
    if (stufe === "schwer") return n !== 50;
    if (stufe === "profi") return n % 100 > 5 && n % 100 < 95 && n % 50 !== 0;
    return true;
  }
  // Der Strahl wird in gleich große Stücke geteilt, aus jedem kommt eine Zahl: so liegen sie überall
  function macheAufgaben(stufe) {
    if (stufe === "lineal") return macheBaender();
    const bis = STUFEN[stufe].bis, luft = bis / 100 * 3, liste = [];
    for (let i = 0; i < RUNDEN; i++) {
      const topf = [];
      for (let n = 1; n < bis; n++) if (n > luft && n < bis - luft && erlaubt(n, stufe) && Math.min(RUNDEN - 1, Math.floor((n - 0.5) / (bis - 1) * RUNDEN)) === i) topf.push(n);
      // Nachbarn nicht zu dicht, damit am Ende alle Figuren nebeneinander Platz haben
      const vorige = i ? liste[i - 1].ziel : -bis, frei = topf.filter(function (n) { return n - vorige >= bis / 11; });
      liste.push({ ziel: frei[S.zufall(0, frei.length - 1)], anfang: 0 });
    }
    return S.mische(liste);
  }
  // Drei Bänder beginnen bei 0, drei woanders: dann zählt der Abstand, nicht die Zahl am Ende
  function macheBaender() {
    let liste = [];
    for (let versuch = 1; liste.length < RUNDEN; versuch++) {
      if (versuch % 60 === 0) liste = [];              // verbaut: von vorn
      const anfang = liste.length < RUNDEN / 2 ? 0 : S.zufall(2, 7), laenge = S.zufall(3, 9), ziel = anfang + laenge;
      if (ziel > 14 || liste.some(function (b) { return Math.abs(b.ziel - ziel) < 2; })) continue;
      liste.push({ ziel: ziel, anfang: anfang });
    }
    return liste;
  }

  /* ---------- Zahlen ---------- */
  function wort(n) {
    const w = K.t("zahlwoerter");
    if (n < 100) return w[n];
    if (n === 1000) return "tausend";
    const h = Math.floor(n / 100), rest = n % 100;
    return (h === 1 ? "ein" : w[h]) + "hundert\u00ad" + (rest ? w[rest] : "");
  }
  function zahlBild(n, box) { S.zahlBild(n, box); box.setAttribute("aria-label", wort(n)); }
  // Kleiner, je mehr Figuren die Zahl hat: --z = Anzahl der Ziffern
  function figuren(n) {
    const f = document.createElement("span"); f.className = "figuren"; f.setAttribute("role", "img");
    f.style.setProperty("--z", String(n).length); zahlBild(n, f);
    return f;
  }
  function bunt(n) {
    return String(n).split("").map(function (z) { return '<b style="color:' + K.ZAHLFARBEN[z] + '">' + z + "</b>"; }).join("");
  }
  function lobText(lob) { return K.t("spiele.landen." + lob.replace("-", "_")); }
  function blase(schluessel, werte) { $("auftrag-text").textContent = K.t("spiele.landen." + schluessel, werte); }

  /* ---------- Zahlenstrahl ---------- */
  function anteil(wert) { return (wert - state.von) / (state.bis - state.von); }
  function setze(el, wert) { el.style.setProperty("--f", anteil(wert)); }
  function neu(klasse, wert, eltern) {
    const el = document.createElement("div"); el.className = klasse; setze(el, wert); (eltern || $("strahl")).appendChild(el);
    return el;
  }
  function baueStrahl() {
    const box = $("strahl"), weite = state.bis - state.von;
    box.innerHTML = '<div class="balken"></div>';
    const schritte = state.regel.marken.map(function (m) { return Math.min(m[0], m[1]); });
    const fein = Math.min.apply(null, schritte);
    box.classList.toggle("eng", $("spiel").clientWidth * 0.84 / (weite / fein) < 12);
    const abstaende = [].concat.apply([], state.regel.marken);
    for (let n = state.von; n <= state.bis; n += fein) {
      const m = neu("marke", n), rel = n - state.von;
      m.dataset.n = n;
      const ende = n === state.von || n === state.bis;
      if (ende) m.classList.add("ende");
      if (ende || (rel * 2) % weite === 0) m.classList.add("gross");
      else if (rel % (weite / 10) === 0 || (weite < 21 && rel % 5 === 0)) m.classList.add("mittel");
      const zahl = document.createElement("span");
      if (ende) { zahl.textContent = n; m.appendChild(figuren(n)); if (n === state.bis) m.classList.add("rechts"); }
      else if (abstaende.some(function (a) { return rel % a === 0; })) zahl.textContent = n;
      m.appendChild(zahl);
    }
    if (state.regel.lineal) for (let n = 0; n < state.bis; n++) neu("halb", n + 0.5);
    marken(0);
  }
  function marken(stand) {
    const m = state.regel.marken[Math.min(stand, state.regel.marken.length - 1)];
    alleMarken().forEach(function (el) {
      const rel = Number(el.dataset.n) - state.von, ende = el.classList.contains("ende");
      el.classList.toggle("da", ende || rel % m[0] === 0);
      el.classList.toggle("mit-zahl", ende || rel % m[1] === 0);
    });
    // Schrift so groß, dass sich Nachbarn nie berühren
    const platz = $("spiel").clientWidth * 0.84 / ((state.bis - state.von) / m[1]);
    $("strahl").style.setProperty("--schrift", Math.min(30, $("spiel").clientWidth * 0.062, platz / (String(state.bis - 1).length * 0.7)) + "px");
  }
  function alleMarken() { return Array.from($("strahl").querySelectorAll(".marke")); }
  // Neue Hilfe: Striche erscheinen von links nach rechts, jede neue Zahl klingt einen Ton höher
  async function zeigeHilfe(a, stand) {
    const vorher = alleMarken().filter(function (m) { return m.classList.contains("mit-zahl"); });
    marken(stand);
    const neue = alleMarken().filter(function (m) { return m.classList.contains("mit-zahl") && vorher.indexOf(m) < 0; });
    neue.forEach(function (m) { m.classList.remove("mit-zahl"); });
    await toene(a, neue);
  }
  async function toene(a, liste) {
    for (let i = 0; i < liste.length; i++) {
      liste[i].classList.add("mit-zahl", "neu");
      K.spiele("zaehl-ding-" + Math.min(10, i + 1) + ".mp3");
      await a.pause(liste.length > 11 ? 90 : 170);
    }
  }

  /* ---------- Lucas in der Luft ----------
     flug.x: Stelle auf dem Strahl (0…1), flug.y: 0 = oben, 1 = steht auf dem Strahl, -1 = über dem Bildrand */
  const flug = { x: 0.5, nach: 0.5, y: -1, hopp: 0, steht: false };
  let letzteZeit = 0, neigung = 0;
  function male(zeit) {
    const dt = Math.min(50, zeit - letzteZeit); letzteZeit = zeit;
    if ($("spiel").classList.contains("aktiv")) {
      const vorher = flug.x;
      flug.x += (flug.nach - flug.x) * (flug.steht ? 1 : 1 - Math.pow(0.992, dt));
      const zug = Math.max(-16, Math.min(16, (flug.x - vorher) / Math.max(1, dt) * 9000));
      neigung += ((flug.steht ? 0 : zug + Math.sin(zeit / 700) * 4) - neigung) * Math.min(1, dt / 130);
      const l = $("lucas");
      l.style.setProperty("--f", flug.x);
      l.style.setProperty("--y", flug.y);
      l.style.setProperty("--hopp", flug.hopp);
      l.style.setProperty("--neigung", neigung.toFixed(2) + "deg");
    }
    requestAnimationFrame(male);
  }
  function ziele(wert, leise) {
    const w = Math.max(state.von, Math.min(state.bis, Math.round(wert)));
    if (w !== state.wert && state.regel.raster && !leise) K.spiele("strich.mp3");
    state.wert = w;
    flug.nach = anteil(w);
    setze($("marker"), w);
  }
  async function schwebeHerein(a) {
    const l = $("lucas"), weite = state.bis - state.von;
    let start;                                       // weit weg vom Ziel, damit die Stelle nichts verrät
    do { start = state.von + S.zufall(1, 9) * weite / 10; } while (Math.abs(start - state.ziel) < weite / 4);
    flug.steht = false; flug.y = -1; flug.hopp = 0;
    l.classList.remove("gelandet"); l.classList.add("zu");
    ziele(start, true); flug.x = flug.nach;
    await a.bewege(520, function (t) { flug.y = -1 + t * 0.92; });
    l.classList.remove("zu"); K.spiele("schirm-auf.mp3");
    await a.bewege(380, function (t) { flug.y = -0.08 + Math.sin(t * Math.PI) * 0.12 + t * 0.08; });
  }
  async function schwebeHoch(a) {
    $("lucas").classList.remove("gelandet");
    flug.steht = false; K.spiele("schirm-auf.mp3");
    await a.bewege(750, function (t) { flug.y = 1 - (1 - Math.pow(1 - t, 2)); });
  }
  // Der Pfeifton in segeln.mp3 fällt genau so lange wie Lucas (1,5 s)
  async function lande(a) {
    K.spiele("segeln.mp3");
    await a.bewege(1500, function (t) { flug.y = t < 0.8 ? t * 0.95 : 0.76 + (t - 0.8) * 1.2; });
    flug.y = 1; flug.x = flug.nach; flug.steht = true;
    $("lucas").classList.add("gelandet");
    K.spiele("landung.mp3");
    const s = neu("staub", state.wert); setTimeout(function () { s.remove(); }, 700);
  }
  async function huepfeZu(a, wert) {
    const von = flug.x, nach = anteil(wert);
    K.spiele("huepf.mp3");
    await a.bewege(480, function (t) { flug.nach = von + (nach - von) * t; flug.hopp = Math.sin(t * Math.PI); });
    flug.hopp = 0;
  }

  /* ---------- Runde ---------- */
  function neueSicht(von, bis, regel) {
    state.von = von; state.bis = bis; state.regel = regel; state.versuche = 0;
    $("spiel").classList.toggle("mit-lineal", !!regel.lineal);
    baueStrahl();
  }
  async function neueRunde() {
    const a = neuerAblauf(), auf = state.aufgaben[state.runde], s = STUFEN[state.stufe];
    state.gesperrt = true; state.ziel = auf.ziel; state.anfang = auf.anfang; state.laenge = auf.ziel - auf.anfang; state.gold = true;
    ziggyWeg(); zeigeKnopf(false);
    neueSicht(0, s.bis, s);
    // Auf dem Schirm steht die gesuchte Zahl. Beim Lineal bleibt er leer: gesucht ist das Ende des Bandes.
    $("schirm-zahl").innerHTML = s.lineal ? "" : bunt(state.ziel);
    if (s.lineal) baueBand();
    zeigeAuftrag();
    await schwebeHerein(a);
    freigeben();
    frage(a);
  }
  function zeigeAuftrag() {
    const lineal = STUFEN[state.stufe].lineal, n = lineal ? state.laenge : state.ziel;
    blase("frage");
    zahlBild(n, $("auftrag-figuren")); $("auftrag-figuren").parentNode.style.setProperty("--z", String(n).length);
    $("auftrag-einheit").textContent = lineal ? "cm" : "";
    $("auftrag-wort").textContent = lineal ? K.t("spiele.landen.band", { cm: n }) : wort(n);
  }
  function freigeben() {
    state.gesperrt = false; state.bewegt = false;
    $("marker").classList.add("da"); $("hand").classList.add("da");
    zeigeKnopf(true);
  }
  function zeigeKnopf(an) {
    $("landen").classList.toggle("weg", !an);
    $("landen").classList.toggle("bereit", an && state.bewegt);
    $("landen").disabled = !an;
    if (!an) { $("marker").classList.remove("da"); $("hand").classList.remove("da"); }
  }
  function frage(a) {
    zeigeAuftrag();
    // Beim Lineal sagt Lucas keine Zahl: die Länge ist nicht immer die Stelle, an der er landet
    return a.sag(STUFEN[state.stufe].lineal ? ["wo-landet-lucas"] : ["wo-landet-lucas", "zahl-" + state.ziel]);
  }

  async function landen() {
    if (state.gesperrt) return;
    const a = neuerAblauf();
    state.gesperrt = true;
    ziggyWeg(); zeigeKnopf(false);
    $("lucas").classList.remove("spricht");
    await lande(a);
    await a.pause(250);
    const daneben = Math.abs(state.wert - state.ziel);
    if (daneben <= state.regel.nah) getroffen(a, daneben); else verfehlt(a);
  }

  function schildchen(wert, klasse) {
    const s = neu("schildchen " + klasse, wert);
    s.innerHTML = "<span>" + wert + "</span>";
    return s;
  }

  async function verfehlt(a) {
    state.fehler++; state.versuche++; state.gold = false;
    schildchen(state.wert, "hier");                    // so heißt die Stelle, an der Lucas steht
    $("ziggy").classList.toggle("rechts", anteil(state.wert) < 0.5);
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    ziggyZeit = setTimeout(ziggyWeg, 1700);
    const rechts = state.wert < state.ziel;
    blase(rechts ? "weiter_rechts" : "weiter_links");
    await a.pause(900);
    await a.sag(["nochmal"], 900);
    await schwebeHoch(a);
    await zeigeHilfe(a, state.versuche);
    if (state.regel.lineal && state.versuche === 2) await zaehleBand(a);
    if (state.versuche >= 3) neu("leuchten", state.ziel);
    const pfeil = $("pfeil"); setze(pfeil, state.wert); pfeil.classList.toggle("links", !rechts); pfeil.classList.add("da");
    setTimeout(function () { pfeil.classList.remove("da"); }, 1900);
    freigeben(); $("hand").classList.remove("da");
  }
  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }

  async function getroffen(a, daneben) {
    const volltreffer = state.gold && daneben <= state.regel.gold;
    const grob = state.regel.lupe;                     // Tausend: jetzt kommt erst die Lupe
    if (!volltreffer) state.gold = false;
    alleMarken().forEach(function (m) { m.classList.remove("neu"); });
    if (state.regel.lineal) await rolleBandAus(a);
    // Der Weg vom Anfang bis zur Zahl: jeder Schritt klingt
    else {
      marken(9);
      const schritt = state.regel.marken[2][1];
      const weg = alleMarken().filter(function (m) { const n = Number(m.dataset.n); return n > state.von && n <= state.ziel && (n - state.von) % schritt === 0 && !m.classList.contains("ende"); });
      weg.forEach(function (m) { m.classList.remove("mit-zahl"); });
      const spur = neu("spur", state.von);
      spur.style.transitionDuration = Math.max(1, weg.length) * 170 + "ms";
      void spur.offsetWidth; spur.style.setProperty("--g", anteil(state.ziel));
      await toene(a, weg);
    }
    if (grob) return zumHunderter(a);
    if (daneben) { schildchen(state.wert, "hier"); await a.pause(500); await huepfeZu(a, state.ziel); }

    const tafel = neu("tafel", state.ziel); tafel.style.setProperty("--z", String(state.ziel).length);
    tafel.appendChild(figuren(state.ziel));
    if (state.regel.lineal) { const e = document.createElement("b"); e.textContent = "cm"; tafel.appendChild(e); }
    amRandHalten(tafel);
    K.spiele("klatschen.mp3");
    $("lucas").classList.add("jubelt");
    S.sterne(); if (volltreffer) { S.konfetti(); K.spiele("volltreffer.mp3"); }
    // Der Satz beginnt mit genau den Worten, die Lucas dazu sagt
    const lob = state.runde % 2 ? "juhu" : "ja-richtig";
    if (state.regel.lineal) blase("band_richtig", { lob: lobText(lob), von: state.anfang, bis: state.ziel, cm: state.laenge });
    else blase(volltreffer ? "volltreffer" : "richtig", { lob: lobText(lob), zahl: state.ziel });
    state.ergebnisse.push({ ziel: state.ziel, gold: volltreffer });
    zeigeFortschritt();
    await a.sag([lob], 1900);
    if (!state.regel.lineal && kannSagen("zahl-" + state.ziel)) await a.sag(["zahl-" + state.ziel], 700);
    $("lucas").classList.remove("jubelt");
    await a.pause(500);
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }
  // Breite Tafeln (347) bleiben am Rand ganz im Bild, die Spitze zeigt weiter auf die Zahl
  function amRandHalten(el) {
    const b = $("spiel").clientWidth, halb = el.offsetWidth / 2, mitte = b * (0.08 + 0.84 * anteil(state.ziel));
    const schub = mitte - halb < 8 ? 8 - mitte + halb : mitte + halb > b - 8 ? b - 8 - mitte - halb : 0;
    el.style.setProperty("--schub", schub + "px");
  }

  /* ---------- Lupe: der richtige Hunderter wird zum ganzen Strahl ---------- */
  async function zumHunderter(a) {
    const s = STUFEN.profi, h = Math.floor(state.ziel / 100) * 100, mitte = anteil(h + 50);
    const feld = neu("hunderter", h); feld.style.setProperty("--g", 0.1);
    blase("lupe", { lob: lobText("ja-richtig"), von: h, bis: h + 100 });
    S.sterne();
    await a.sag(["ja-richtig"], 1300);
    await schwebeHoch(a);
    K.spiele("lupe.mp3");
    const st = $("strahl");
    st.style.transformOrigin = "calc(8vw + " + mitte + " * 84vw) 0";
    st.classList.add("zoomt");
    await a.pause(620);
    st.style.transition = "none"; st.classList.remove("zoomt");
    neueSicht(h, h + 100, s.lupe);
    st.classList.add("klein"); void st.offsetWidth; st.style.transition = "";
    st.classList.remove("klein");
    let start; do { start = h + S.zufall(1, 9) * 10; } while (Math.abs(start - state.ziel) < 25);
    ziele(start, true);
    await a.pause(700);
    st.style.transformOrigin = "";
    zeigeAuftrag();
    freigeben();
    a.sag(["wo-landet-lucas"]);
  }

  /* ---------- Lineal: das Band ---------- */
  function baueBand() {
    const b = neu("band", state.anfang);
    b.style.setProperty("--g", 0);
    const r = neu("rolle", state.anfang); r.innerHTML = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="#ff7ea8" stroke="#2b2b2b" stroke-width="4"/><path d="M30 30c0-6 9-5 9 2 0 9-17 10-18-2-1-13 18-17 25-5" fill="none" stroke="#2b2b2b" stroke-width="3.5" stroke-linecap="round"/></svg>';
  }
  async function rolleBandAus(a) {
    const b = $("strahl").querySelector(".band"), r = $("strahl").querySelector(".rolle");
    $("strahl").querySelectorAll(".bogen").forEach(function (x) { x.remove(); });
    marken(9);
    for (let i = 1; i <= state.laenge; i++) {
      b.style.setProperty("--g", i / state.bis);
      setze(r, state.anfang + i); r.style.setProperty("--gr", 1 - 0.75 * i / state.laenge);
      const z = document.createElement("i"); z.textContent = i; z.style.setProperty("--i", i - 1); b.appendChild(z);
      K.spiele("zaehl-ding-" + i + ".mp3");
      await a.pause(260);
    }
    r.classList.add("weg");
  }
  // Gemeinsam zählen: ein Bogen für jeden Zentimeter vom Anfang des Bandes an
  async function zaehleBand(a) {
    for (let i = 1; i <= state.laenge; i++) {
      const b = neu("bogen", state.anfang + i - 1); b.textContent = i;
      K.spiele("zaehl-ding-" + i + ".mp3");
      await a.pause(300);
    }
  }

  /* ---------- Fortschritt ---------- */
  function schirmchen(farbe) {
    return '<svg viewBox="0 0 60 60"><path d="M6 28 28 54h4l22-26M22 28l8 26 8-26" fill="none" stroke="#2b2b2b" stroke-width="3"/><path d="M4 28C4 -2 56 -2 56 28q-7-7-14 0-6-7-12 0-6-7-12 0-7-7-14 0z" fill="' + farbe + '" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/></svg>';
  }
  function zeigeFortschritt() {
    let h = "";
    for (let i = 0; i < RUNDEN; i++) { const e = state.ergebnisse[i]; h += '<span class="' + (e ? "da" : "") + '">' + schirmchen(e ? (e.gold ? "#FFD21F" : "#5cc85c") : "#ffffff") + "</span>"; }
    $("fortschritt").innerHTML = h;
  }

  /* ---------- Schieben ---------- */
  function steuerung() {
    const feld = $("spiel"); let finger = null;
    function wertBei(e) { return state.von + (e.clientX / feld.clientWidth - 0.08) / 0.84 * (state.bis - state.von); }
    function schiebe(e) {
      if (state.gesperrt) return;
      if (!state.bewegt) { state.bewegt = true; $("hand").classList.remove("da"); $("landen").classList.add("bereit"); }
      ziele(wertBei(e));
    }
    feld.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || e.target.closest("button")) return;
      finger = e.pointerId; schiebe(e);
    });
    window.addEventListener("pointermove", function (e) { if (finger === e.pointerId) schiebe(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function (e) { if (finger === e.pointerId) finger = null; }); });
    window.addEventListener("keydown", function (e) {
      if (state.gesperrt || !feld.classList.contains("aktiv")) return;
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { state.bewegt = true; $("hand").classList.remove("da"); $("landen").classList.add("bereit"); ziele(state.wert + d * (state.regel.raster ? 1 : (state.bis - state.von) / 100)); }
    });
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0; state.ergebnisse = [];
    state.aufgaben = macheAufgaben(stufe);
    $("lucas").classList.remove("jubelt", "spricht"); $("pfeil").classList.remove("da");
    $("strahl").className = "strahl"; $("strahl").removeAttribute("style");   // falls mitten in der Lupe abgebrochen wurde
    S.zeige("spiel");
    zeigeFortschritt();
    neueRunde();
  }
  // Am Ende stehen alle gefundenen Zahlen der Reihe nach auf einem Strahl
  async function ende() {
    const a = neuerAblauf(), box = $("ende-strahl");
    state.von = 0; state.bis = STUFEN[state.stufe].bis;
    box.innerHTML = '<div class="balken"></div>';
    [0, state.bis].forEach(function (n) { neu("rand", n, box).textContent = n; });
    const zahlen = state.ergebnisse.map(function (e) { return e.ziel; }).sort(function (x, y) { return x - y; });
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("landen", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("landen");
    K.spiele("jingle-geschafft.mp3");
    await a.pause(500);
    for (let i = 0; i < zahlen.length; i++) {
      const p = neu("platz" + (i % 2 ? " unten" : ""), zahlen[i], box); p.appendChild(figuren(zahlen[i]));
      K.spiele("zaehl-ding-" + (i + 1) + ".mp3");
      await a.pause(260);
    }
    await a.pause(500);
    a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() {
    neuerAblauf(); state.gesperrt = true; ziggyWeg();
    S.zeige("start");
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["schirm-auf.mp3", "segeln.mp3", "landung.mp3", "strich.mp3", "falsch-ups.mp3", "klatschen.mp3", "volltreffer.mp3"]);
    S.zeigeStufenSterne("landen");
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("landen").addEventListener("click", landen);
    $("sprechblase").addEventListener("click", function () { if (!state.gesperrt) frage(neuerAblauf()); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
    steuerung();
    requestAnimationFrame(male);
  });

  // Nur für Tests
  window.__landen = { macheAufgaben: macheAufgaben, wort: wort, state: state, ziele: ziele, STUFEN: STUFEN };
})();
