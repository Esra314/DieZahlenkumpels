/* Spiel: Plus und Minus
   Leicht/Mittel: Obst über den Zahlen, darunter z. B. 3 + 2 = ?. Bei Minus kommt Lucas
   und isst die Früchte auf. Drei Zahlen kommen angelaufen, das Kind tippt das Ergebnis an.
   Schwer: Zahlenweg 0–10. Das Kind tippt den Stein an, auf dem Lucas landet.
   Mathe-Regel: a, b und c (= a ± b) bestimmen alles, was zu sehen und zu hören ist.
   Ergebnis immer zwischen 0 und 10. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 5;
  const OBSTARTEN = ["apfel", "birne", "pflaume", "erdbeere", "orange", "kirsche"];
  const STUFEN = {
    leicht: { ergebnisse: [2, 3, 4, 5], minus: false, weg: false },
    mittel: { ergebnisse: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], minus: true, weg: false },
    schwer: { ergebnisse: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], minus: true, weg: true }
  };
  const state = { stufe: "leicht", runde: 0, aufgaben: [], a: 0, b: 0, c: 0, op: "+", gesperrt: true, wartet: [] };
  const warte = function (ms) { return new Promise(function (r) { state.wartet.push(setTimeout(r, ms)); }); };

  /* ---------- Aufgaben erzeugen ---------- */
  function zufall(von, bis) { return von + Math.floor(Math.random() * (bis - von + 1)); }
  function macheAufgaben(stufe) {
    const s = STUFEN[stufe];
    let ergebnisse = S.mische(s.ergebnisse.slice());
    while (ergebnisse.length < RUNDEN) ergebnisse = ergebnisse.concat(S.mische(s.ergebnisse.slice()));
    ergebnisse = ergebnisse.slice(0, RUNDEN);
    // Mindestens zwei Minus-Aufgaben, wenn die Stufe Minus hat
    const ops = s.minus ? S.mische(["+", "+", "-", "-", Math.random() < .5 ? "+" : "-"]) : ["+", "+", "+", "+", "+"];
    return ergebnisse.map(function (c, i) {
      let op = ops[i];
      if (op === "+" && c < 2) op = "-";      // 0 und 1 nur als Minus (keine 0 als Summand)
      if (op === "-" && c > 9) op = "+";      // 10 nur als Plus (höchstens 10 Früchte)
      let a, b;
      if (op === "+") { a = zufall(1, c - 1); b = c - a; }
      else { a = zufall(c + 1, 10); b = a - c; }
      return { a: a, b: b, c: c, op: op };
    });
  }

  /* ---------- Bilder der Zahlen (10 = Eins und Null zusammen) ---------- */
  function zahlBild(n, box) {
    box.innerHTML = "";
    box.classList.toggle("zehn", n === 10);
    const teile = n === 10 ? [1, 0] : [n];
    teile.forEach(function (z) {
      const img = document.createElement("img");
      img.src = "../bilder/figuren/zahl-" + z + ".png"; img.alt = ""; img.draggable = false;
      box.appendChild(img);
    });
    box.setAttribute("aria-label", K.t("zahlnamen")[n] || "Zehn");
  }

  function opWort(op) { return K.t("spiele.plusminus." + (op === "+" ? "plus" : "minus")); }
  function wort(n) { return K.t("zahlwoerter")[n]; }
  function Wort(n) { const w = wort(n); return w.charAt(0).toUpperCase() + w.slice(1); }
  function frageStimme() {
    if (istGeschichte()) {
      // „Hier sind sieben Orangen. Wenn ich fünf esse, wie viele bleiben übrig?“
      return K.sprich(frageText(), ["stimmen/lucas-hier-sind.mp3", "stimmen/lucas-wort-" + state.a + ".mp3",
        "stimmen/lucas-obst-" + state.art + "-viele.mp3", "stimmen/lucas-wenn-ich.mp3",
        state.b === 1 ? "stimmen/lucas-obst-" + state.art + "-einer.mp3" : "stimmen/lucas-wort-" + state.b + ".mp3",
        "stimmen/lucas-esse-wie-viele-bleiben.mp3"]);
    }
    const anfang = STUFEN[state.stufe].weg ? "stimmen/lucas-wo-landet-lucas.mp3" : "stimmen/lucas-wie-viel-ist.mp3";
    return K.sprich(frageText(), [anfang, "stimmen/lucas-wort-" + state.a + ".mp3",
      "stimmen/lucas-" + (state.op === "+" ? "plus" : "minus") + ".mp3", "stimmen/lucas-wort-" + state.b + ".mp3"]);
  }
  function zeigeFrage() { $("auftrag-text").textContent = frageText(); }
  // Minus mit Obst wird als kleine Geschichte gefragt, bevor Lucas isst
  function istGeschichte() { return state.op === "-" && !STUFEN[state.stufe].weg; }
  function frageText() {
    const s = STUFEN[state.stufe];
    if (istGeschichte()) {
      const name = K.t("obst." + state.art);
      return K.t("spiele.plusminus.frage_minus", { a: wort(state.a), obst: name.viele, b: state.b === 1 ? name.einer : wort(state.b) });
    }
    const schluessel = s.weg ? "spiele.plusminus.frage_weg" : "spiele.plusminus.frage";
    return K.t(schluessel, { a: s.weg ? Wort(state.a) : wort(state.a), op: opWort(state.op), b: wort(state.b) });
  }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    state.wartet.forEach(clearTimeout); state.wartet = [];
    state.gesperrt = true;
    const auf = state.aufgaben[state.runde];
    state.a = auf.a; state.b = auf.b; state.c = auf.c; state.op = auf.op;
    state.art = OBSTARTEN[zufall(0, OBSTARTEN.length - 1)];
    const s = STUFEN[state.stufe];
    $("spiel").classList.toggle("wegmodus", s.weg);
    $("spiel").style.backgroundImage = "url(../hintergruende/" + (s.weg ? "dorfweg.jpg" : "haus-" + Math.min(state.c, 9) + ".jpg") + ")";

    zahlBild(state.a, $("figur-a"));
    zahlBild(state.b, $("figur-b"));
    $("rechenzeichen").className = "zeichen " + (state.op === "+" ? "plus" : "minus");
    $("rechenzeichen").setAttribute("aria-label", opWort(state.op));
    $("figur-c").classList.remove("zehn", "huepft");
    $("figur-c").innerHTML = '<span class="frage">?</span>';
    $("antworten").innerHTML = "";
    $("obst-a").innerHTML = ""; $("obst-b").innerHTML = "";
    zeigeFrage();
    K.spiele("uebergang.mp3");

    if (s.weg) { baueWeg(); await frageStimme(); state.gesperrt = false; return; }

    // Obst: über a immer a Früchte; bei Plus über b noch b Früchte
    const art = state.art;
    for (let i = 0; i < state.a; i++) $("obst-a").appendChild(frucht(art));
    for (let i = 0; i < state.b; i++) {
      const f = frucht(art);
      if (state.op === "-") f.classList.add("zum-essen");   // so viele will Lucas essen
      $("obst-b").appendChild(f);
    }

    // Erst fragen, das Kind rät – Lucas isst erst nach der richtigen Antwort
    frageStimme();
    zeigeAntworten();
  }
  function frucht(art) {
    const el = document.createElement("span");
    el.className = "obst";
    el.appendChild(S.obstBild(art));
    return el;
  }

  /* ---------- Lucas isst b Früchte (die letzten von a) ---------- */
  function setzeEsser(x, y) {
    const e = $("esser");
    e.style.left = (x - e.offsetWidth / 2) + "px";
    e.style.top = (y - e.offsetHeight) + "px";
  }
  function blase(text, x, y) {
    const b = $("esser-blase");
    b.textContent = text;
    b.style.left = (x) + "px"; b.style.top = (y) + "px";
    b.classList.add("da");
  }
  async function lucasIsst(schnell) {
    const t = schnell ? 0.55 : 1;
    const e = $("esser");
    const quelle = $("erzaehler").querySelector(".lucas-buehne");
    const erz = (quelle && quelle.offsetWidth ? quelle : $("erzaehler-bild")).getBoundingClientRect();
    e.style.transition = "none";
    e.style.height = erz.height + "px";
    setzeEsser(erz.left + erz.width / 2, erz.bottom);
    void e.offsetWidth;
    e.style.transition = "";
    $("erzaehler").classList.add("weg");
    e.classList.add("da");
    const fruechte = Array.from($("obst-a").children).slice(state.a - state.b).reverse();
    for (const f of fruechte) {
      const r = f.getBoundingClientRect();
      setzeEsser(r.right + e.offsetWidth * 0.35, r.bottom + e.offsetHeight * 0.15);
      await warte(550 * t);
      f.classList.add("beissen");
      e.classList.remove("kaut"); void e.offsetWidth; e.classList.add("kaut");
      K.spiele("mampf.mp3");
      blase(K.t("spiele.plusminus.mampf"), r.left, r.top - 50);
      await warte(450 * t);
      f.classList.add("gegessen");
      const markiert = $("obst-b").children[fruechte.indexOf(f)];
      if (markiert) markiert.classList.add("gegessen");
      $("esser-blase").classList.remove("da");
      await warte(150 * t);
    }
    const r = e.getBoundingClientRect();
    blase(K.t("spiele.plusminus.lecker"), r.left, r.top - 50);
    K.sprich(K.t("spiele.plusminus.lecker"), ["stimmen/lucas-lecker.mp3"]);
    await warte(1100 * t);
    $("esser-blase").classList.remove("da");
    setzeEsser(erz.left + erz.width / 2, erz.bottom);
    await warte(520);
    e.classList.remove("da");
    $("erzaehler").classList.remove("weg");
  }

  /* ---------- Antworten (Obst-Modus) ---------- */
  function zeigeAntworten() {
    const c = state.c, max = 10;
    const kandidaten = S.mische([c - 2, c - 1, c + 1, c + 2].filter(function (x) { return x >= 0 && x <= max; }));
    const wahl = S.mische([c, kandidaten[0], kandidaten[1]]);
    wahl.forEach(function (n, i) {
      const knopf = document.createElement("button");
      knopf.className = "antwort";
      knopf.dataset.zahl = n;
      zahlBild(n, knopf);
      knopf.style.animationDelay = (i * 0.25) + "s";
      knopf.addEventListener("click", function () { antwort(knopf); });
      $("antworten").appendChild(knopf);
      requestAnimationFrame(function () { knopf.classList.add("kommt"); });
    });
    setTimeout(function () { state.gesperrt = false; }, 900);
  }
  function antwort(knopf) {
    if (state.gesperrt) return;
    const n = Number(knopf.dataset.zahl);
    if (n === state.c) richtig(knopf); else falsch(knopf);
  }

  /* ---------- Richtig / Falsch ---------- */
  async function richtig(quelle) {
    state.gesperrt = true;
    clearTimeout(ziggyTimer); $("ziggy").classList.remove("da");
    if (istGeschichte()) {
      // Richtig geraten: jetzt isst Lucas schnell die Früchte
      await lucasIsst(true);
    }
    // Das Ergebnis läuft auf seinen Platz hinter dem =
    const ziel = $("figur-c");
    const start = quelle.getBoundingClientRect(), zr = ziel.getBoundingClientRect();
    const laeufer = document.createElement("div");
    laeufer.className = "laeufer";
    zahlBild(state.c, laeufer);
    laeufer.style.left = start.left + "px"; laeufer.style.top = start.top + "px"; laeufer.style.height = start.height + "px";
    document.body.appendChild(laeufer);
    if (quelle.classList.contains("antwort")) quelle.classList.add("weg");
    void laeufer.offsetWidth;
    const zielHoehe = zr.height;
    laeufer.style.left = (zr.left + zr.width / 2 - (laeufer.offsetWidth * zielHoehe / start.height) / 2) + "px";
    laeufer.style.top = (zr.bottom - zielHoehe) + "px";
    laeufer.style.height = zielHoehe + "px";
    await warte(850);
    laeufer.remove();
    zahlBild(state.c, ziel);
    ziel.classList.add("huepft");
    $("auftrag-text").textContent = K.t(istGeschichte() ? "spiele.plusminus.ja_richtig" : "spiele.plusminus.richtig", { a: Wort(state.a), op: opWort(state.op), b: wort(state.b), c: wort(state.c) });
    $("erzaehler").classList.add("huepft");
    S.konfetti(); S.sterne();
    K.spiele("klatschen.mp3");
    K.spiele("jingle-geschafft.mp3");
    K.sprich($("auftrag-text").textContent, [istGeschichte() ? "stimmen/lucas-ja-richtig.mp3" : "stimmen/lucas-juhu.mp3", "stimmen/lucas-wort-" + state.a + ".mp3",
      "stimmen/lucas-" + (state.op === "+" ? "plus" : "minus") + ".mp3", "stimmen/lucas-wort-" + state.b + ".mp3",
      "stimmen/lucas-ist.mp3", "stimmen/lucas-wort-" + state.c + ".mp3"]);
    await warte(3200);
    $("erzaehler").classList.remove("huepft");
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }
  let ziggyTimer = null;
  async function falsch(knopf) {
    state.fehler++;
    knopf.classList.remove("nein"); void knopf.offsetWidth; knopf.classList.add("nein");
    if (knopf.classList.contains("antwort")) setTimeout(function () { knopf.classList.add("falsch"); }, 600);
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    clearTimeout(ziggyTimer);
    ziggyTimer = setTimeout(function () { $("ziggy").classList.remove("da"); }, 2000);
    if (STUFEN[state.stufe].weg) {
      $("auftrag-text").textContent = K.t("spiele.plusminus.nochmal");
      setTimeout(function () { K.sprich(K.t("spiele.plusminus.nochmal"), ["stimmen/lucas-nochmal.mp3"]); }, 1000);
      setTimeout(function () { if (!state.gesperrt) zeigeFrage(); }, 2400);
      return;
    }
    // Obst-Modus: sanft gemeinsam nachzählen, dann nochmal raten
    state.gesperrt = true;
    $("auftrag-text").textContent = K.t("spiele.plusminus.nochmal_zaehlen");
    await warte(900);
    await K.sprich(K.t("spiele.plusminus.nochmal_zaehlen"), ["stimmen/lucas-nochmal-zaehlen.mp3"]);
    await gemeinsamZaehlen($("obst-a"));
    await warte(400);
    await gemeinsamZaehlen($("obst-b"));
    zeigeFrage();
    frageStimme();
    state.gesperrt = false;
  }
  async function gemeinsamZaehlen(feld) {
    const fruechte = Array.from(feld.children);
    for (let i = 0; i < fruechte.length; i++) {
      const f = fruechte[i];
      f.classList.remove("zaehlt"); void f.offsetWidth; f.classList.add("zaehlt");
      K.spiele("zaehl-ding-" + Math.min(i + 1, 10) + ".mp3");
      const w = wort(i + 1);
      K.sprich(w.charAt(0).toUpperCase() + w.slice(1), ["stimmen/lucas-zahl-" + (i + 1) + ".mp3"]);
      await warte(700);
    }
  }

  /* ---------- Zahlenweg ---------- */
  function baueWeg() {
    const box = $("steine"); box.innerHTML = "";
    for (let n = 0; n <= 10; n++) {
      const st = document.createElement("button");
      st.className = "stein"; st.dataset.zahl = n;
      if (n === 10) st.innerHTML = '<span style="color:' + K.ZAHLFARBEN[1] + '">1</span><span style="color:' + K.ZAHLFARBEN[0] + '">0</span>';
      else { st.textContent = n; st.style.color = K.ZAHLFARBEN[n]; }
      st.addEventListener("click", function () { steinGetippt(st); });
      box.appendChild(st);
    }
    requestAnimationFrame(function () { setzeWanderer(state.a, true); });
  }
  function setzeWanderer(n, sofort) {
    const w = $("wanderer"), st = $("steine").children[n], wr = $("weg").getBoundingClientRect(), r = st.getBoundingClientRect();
    if (sofort) w.style.transition = "none";
    w.style.left = (r.left + r.width / 2 - wr.left) + "px";
    if (sofort) { void w.offsetWidth; w.style.transition = ""; }
  }
  async function steinGetippt(st) {
    if (state.gesperrt) return;
    const n = Number(st.dataset.zahl);
    if (n !== state.c) { falsch(st); return; }
    state.gesperrt = true;
    clearTimeout(ziggyTimer); $("ziggy").classList.remove("da");
    st.classList.add("ziel");
    $("auftrag-text").textContent = K.t("spiele.plusminus.schritt");
    K.sprich(K.t("spiele.plusminus.schritt"), ["stimmen/lucas-schritt-fuer-schritt.mp3"]);
    await warte(700);
    // Lucas hüpft b Schritte, bei jedem Schritt ein Ding
    const richtung = state.op === "+" ? 1 : -1;
    for (let i = 1; i <= state.b; i++) {
      const w = $("wanderer");
      w.classList.remove("hopp"); void w.offsetWidth; w.classList.add("hopp");
      setzeWanderer(state.a + richtung * i);
      K.spiele("zaehl-ding-" + Math.min(i, 10) + ".mp3");
      await warte(480);
    }
    await richtig(st);
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(stufe);
    S.zeige("spiel");
    neueRunde();
  }
  function ende() {
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("plusminus", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("plusminus");
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) {
        e.preventDefault(); state.gesperrt = true; state.wartet.forEach(clearTimeout); S.zeige("start");
      }
    });
    K.vorladen(["mampf.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    S.zeigeStufenSterne("plusminus");
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("sprechblase").addEventListener("click", function () { frageStimme(); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", function () { S.zeige("start"); });
    window.addEventListener("resize", function () { if ($("spiel").classList.contains("wegmodus")) setzeWanderer(state.a, true); });
  });

  // Nur für Tests: Aufgaben-Erzeugung prüfen
  window.__plusminus = { macheAufgaben: macheAufgaben, state: state };
})();
