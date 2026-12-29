/* Spiel: Zahlenzug
   Jeder Wagen trägt eine Zahl, ein Wagen ist leer. Das Kind findet die fehlende Zahl
   (antippen oder in den Wagen ziehen). Dann zählt Lucas den ganzen Zug und er fährt los.
   Mathe-Regel: state.zahlen (gleicher Schritt von Wagen zu Wagen) und state.luecke
   bestimmen alles, was zu sehen und zu hören ist. Leicht/Mittel/Schwer bleiben bei 0 bis 10,
   die Schritte (2er bis 5er) gehen vorwärts über die Vielfachen, höchstens bis 30.
   Stimme: nur Lucas' eigene Aufnahmen, nie die Browserstimme. Fehlt eine Aufnahme, steht der
   Satz nur in der Sprechblase. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 5;
  const STUFEN = {
    leicht: { wagen: 4, von: 1, bis: 5, arten: [1], ersteLuecke: 1, wahlBis: 7 },
    mittel: { wagen: 5, von: 0, bis: 10, arten: [1], ersteLuecke: 0, wahlBis: 10 },
    schwer: { wagen: 5, von: 0, bis: 10, arten: [-1, 2, -1, 2, -2], ersteLuecke: 0, wahlBis: 10 },
    schritt2: { wagen: 4, von: 0, bis: 20, arten: [2], raster: 2, ersteLuecke: 0, wahlBis: 20 },
    schritt3: { wagen: 4, von: 0, bis: 30, arten: [3], raster: 3, ersteLuecke: 0, wahlBis: 30 },
    schritt4: { wagen: 4, von: 0, bis: 28, arten: [4], raster: 4, ersteLuecke: 0, wahlBis: 30 },
    schritt5: { wagen: 4, von: 0, bis: 30, arten: [5], raster: 5, ersteLuecke: 0, wahlBis: 30 }
  };
  const state = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], zahlen: [], luecke: 0, gesperrt: true };

  /* ---------- Ablauf ----------
     Jeder Ablauf merkt sich seine Nummer. Beginnt ein neuer (Antwort, Zurück-Knopf …),
     bleibt der alte bei der nächsten Pause einfach stehen. */
  let ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(versprechen) {
      return new Promise(function (r) { versprechen.then(function (w) { if (nr === ablauf) r(w); }); });
    }
    return {
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, ms); })); },
      // Spricht (nur Aufnahmen) und dauert mindestens ms, höchstens 4 Sekunden
      sag: function (namen, ms) {
        const dateien = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
        const stimme = K.hatStimme(dateien) ? K.sprich("", dateien) : Promise.resolve();
        const hoechstens = new Promise(function (r) { setTimeout(r, 4000); });
        return weiter(Promise.all([Promise.race([stimme, hoechstens]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      }
    };
  }

  /* ---------- Aufgaben erzeugen ---------- */
  function macheAufgaben(stufe) {
    const s = STUFEN[stufe], liste = [], benutzt = {};
    const arten = S.mische(s.arten.slice());
    let letzte = -1;
    while (liste.length < RUNDEN) {
      const schritt = arten[liste.length % arten.length];
      const weite = Math.abs(schritt) * (s.wagen - 1);
      const r = s.raster || 1, klein = r * S.zufall(s.von / r, (s.bis - weite) / r);   // Schritte starten auf einem Vielfachen
      const start = schritt > 0 ? klein : klein + weite;
      const zahlen = [];
      for (let i = 0; i < s.wagen; i++) zahlen.push(start + i * schritt);
      const luecke = S.zufall(s.ersteLuecke, s.wagen - 1);
      const name = zahlen.join() + "/" + luecke;
      if (benutzt[name] || zahlen[luecke] === letzte) continue;   // keine Aufgabe doppelt
      benutzt[name] = true; letzte = zahlen[luecke];
      liste.push({ zahlen: zahlen, luecke: luecke });
    }
    return liste;
  }
  // Die richtige Zahl und zwei andere, die nicht schon im Zug sitzen
  function macheWahl(zahlen, luecke, bis) {
    const c = zahlen[luecke], andere = [];
    for (let n = 0; n <= bis; n++) if (zahlen.indexOf(n) < 0) andere.push({ n: n, d: Math.abs(n - c) + Math.random() * 2 });
    andere.sort(function (x, y) { return x.d - y.d; });
    return S.mische([c, andere[0].n, andere[1].n]);
  }

  /* ---------- Bilder ---------- */
  function wort(n) { const w = K.t("zahlwoerter")[n]; return w.charAt(0).toUpperCase() + w.slice(1); }
  // Figuren zeichnet Spiel.zahlBild (zweistellig: zwei Figuren, Stern nach der ganzen Zahl)
  function zahlBild(n, box) { S.zahlBild(n, box); box.setAttribute("aria-label", wort(n)); }
  // Platzbedarf in Figurenbreiten: zweistellige Zahlen sind gleich hoch, also breiter
  function breite(n) { return n > 9 ? 1.5 : 1; }
  function summe(zahlen) { return zahlen.reduce(function (s, n) { return s + breite(n); }, 0); }
  // Der leere Wagen ist breit, sobald eine Antwort zweistellig ist – sonst verriete er die Lösung
  function platz(i) { return i === state.luecke ? Math.max.apply(null, state.wahl.map(breite)) : breite(state.zahlen[i]); }
  function baueZug() {
    const zug = $("zug");
    zug.querySelectorAll(".wagen").forEach(function (w) { w.remove(); });
    $("spiel").style.setProperty("--wagen", state.zahlen.reduce(function (s, n, i) { return s + platz(i); }, 0));
    state.zahlen.forEach(function (n, i) {
      const w = document.createElement("div"); w.className = "wagen"; w.style.setProperty("--b", platz(i));
      const gast = document.createElement("div"); gast.className = "gast"; gast.setAttribute("role", "img");
      if (i === state.luecke) { w.classList.add("leer"); gast.innerHTML = "<span>?</span>"; gast.setAttribute("aria-label", K.t("spiele.zug.frage")); }
      else zahlBild(n, gast);
      const platte = document.createElement("div"); platte.className = "platte";
      platte.innerHTML = '<i class="rad"></i><i class="rad"></i>';
      w.append(gast, platte);
      zug.appendChild(w);
    });
  }
  function wagen(i) { return $("zug").querySelectorAll(".wagen")[i]; }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    const a = neuerAblauf();
    state.gesperrt = true;
    const auf = state.aufgaben[state.runde];
    state.zahlen = auf.zahlen; state.luecke = auf.luecke;
    state.wahl = macheWahl(state.zahlen, state.luecke, STUFEN[state.stufe].wahlBis);
    $("auftrag-text").textContent = K.t("spiele.zug.frage");
    $("antworten").innerHTML = "";
    const zug = $("zug");
    zug.style.transition = "none"; zug.classList.remove("weg"); zug.classList.add("wartet");
    baueZug();
    void zug.offsetWidth; zug.style.transition = "";
    zug.classList.add("faehrt"); zug.classList.remove("wartet");
    K.spiele("zug-fahrt.mp3");
    await a.pause(1700);
    zug.classList.remove("faehrt");
    $("antworten").style.setProperty("--wahl", summe(state.wahl));
    state.wahl.forEach(function (n, i) {
      const k = document.createElement("button");
      k.className = "antwort"; k.style.setProperty("--b", breite(n)); k.dataset.zahl = n;
      zahlBild(n, k);
      k.style.animationDelay = (i * 0.12) + "s";
      ziehbar(k);
      $("antworten").appendChild(k);
    });
    state.gesperrt = false;
    frage(a);
  }
  // Lucas zählt den Zug vor und macht bei der Lücke eine Pause: das ist die Frage.
  async function frage(a) {
    $("auftrag-text").textContent = K.t("spiele.zug.frage");
    await a.sag(["welche-zahl-fehlt"], 300);
    await zaehle(a);
  }
  async function zaehle(a, zeigeWort) {
    // Lucas zählt nur, wenn es den ganzen Zug als Aufnahme gibt – nie mitten im Zug verstummen
    const stimme = K.hatStimme(state.zahlen.map(function (n) { return "stimmen/lucas-zahl-" + n + ".mp3"; }));
    for (let i = 0; i < state.zahlen.length; i++) {
      const w = wagen(i);
      w.classList.remove("dran"); void w.offsetWidth; w.classList.add("dran");
      if (w.classList.contains("leer")) { await a.pause(1100); continue; }
      K.spiele("zaehl-ding-" + (i + 1) + ".mp3");
      if (zeigeWort) $("auftrag-text").textContent = wort(state.zahlen[i]) + "!";
      await a.sag(stimme ? ["zahl-" + state.zahlen[i]] : [], stimme ? 750 : 850);
    }
  }

  /* ---------- Antworten: antippen oder ziehen ---------- */
  function ziehbar(k) {
    let start = null, zieht = false;
    k.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || start) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }; zieht = false;
      try { k.setPointerCapture(e.pointerId); } catch (f) {}
    });
    k.addEventListener("pointermove", function (e) {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!zieht && Math.hypot(dx, dy) < 12) return;
      zieht = true;
      k.classList.add("zieht"); k.style.transform = "translate(" + dx + "px," + dy + "px)";
      wagen(state.luecke).classList.toggle("nah", trifft(e));
    });
    function los(e) {
      if (!start || e.pointerId !== start.id) return;
      const ab = e.type === "pointercancel", hatGezogen = zieht;
      start = null; zieht = false;
      wagen(state.luecke).classList.remove("nah");
      if (!ab && !state.gesperrt && (!hatGezogen || trifft(e))) antwort(k);
      k.classList.remove("zieht"); k.style.transform = "";
    }
    k.addEventListener("pointerup", los);
    k.addEventListener("pointercancel", los);
    k.addEventListener("click", function (e) { if (e.detail === 0) antwort(k); });   // Tastatur
  }
  function trifft(e) {
    const r = wagen(state.luecke).getBoundingClientRect(), rand = Math.max(24, r.width * 0.4);
    return e.clientX > r.left - rand && e.clientX < r.right + rand && e.clientY > r.top - rand && e.clientY < r.bottom + rand;
  }
  function antwort(k) {
    if (state.gesperrt) return;
    state.gesperrt = true;
    if (Number(k.dataset.zahl) === state.zahlen[state.luecke]) richtig(k); else falsch(k);
  }

  async function richtig(k) {
    const a = neuerAblauf(), c = state.zahlen[state.luecke], w = wagen(state.luecke), gast = w.querySelector(".gast");
    ziggyWeg();
    // Die Zahl läuft von dort, wo sie gerade ist, in den Wagen
    const von = k.getBoundingClientRect(), nach = gast.getBoundingClientRect();
    const l = document.createElement("div"); l.className = "laeufer";
    zahlBild(c, l);
    function setze(r) { l.style.left = r.left + "px"; l.style.top = r.top + "px"; l.style.width = r.width + "px"; l.style.height = r.height + "px"; }
    setze(von); $("spiel").appendChild(l);
    k.classList.add("weg");
    void l.offsetWidth; setze(nach);
    setTimeout(function () { l.remove(); }, 750);
    await a.pause(720);
    w.classList.remove("leer"); w.classList.add("neu"); zahlBild(c, gast);
    $("erzaehler").classList.add("huepft");
    S.konfetti(); S.sterne();
    K.spiele("klatschen.mp3");
    // „Super! Genau vier!“ – 0 und 10: „Juhu! Null!“ / „Juhu! Zehn!“ – größere Zahlen haben noch
    // keine Aufnahme: „Ja, richtig!“, sobald es zahl-12 usw. gibt, auch „Juhu! Zwölf!“
    const genau = c >= 1 && c <= 9, gross = !K.hatStimme(["stimmen/lucas-zahl-" + c + ".mp3"]);
    $("auftrag-text").textContent = genau ? K.t("spiele.zug.richtig", { zahl: K.t("zahlwoerter")[c] }) : K.t(gross ? "spiele.zug.ja_richtig" : "spiele.zug.juhu", { zahl: wort(c) });
    await a.sag(genau ? ["richtig-" + c] : gross ? ["ja-richtig"] : ["juhu", "zahl-" + c], 1800);
    $("erzaehler").classList.remove("huepft");
    await zaehle(a, true);
    $("auftrag-text").textContent = K.t("spiele.zug.abfahrt");
    K.spiele("zug-tuten.mp3");
    await a.pause(900);
    K.spiele("zug-fahrt.mp3");
    $("zug").classList.add("faehrt", "weg");
    await a.pause(1700);
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }

  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }
  async function falsch(k) {
    const a = neuerAblauf();
    state.fehler++;
    k.classList.add("nein");
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    clearTimeout(ziggyZeit); ziggyZeit = setTimeout(ziggyWeg, 2000);
    $("auftrag-text").textContent = K.t("spiele.zug.nochmal");
    await a.pause(900);
    k.classList.remove("nein"); k.classList.add("falsch"); k.disabled = true;
    state.gesperrt = false;           // das Kind darf sofort weiterraten
    await a.sag(["nochmal"], 1300);
    frage(a);
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(stufe);
    S.zeige("spiel");
    neueRunde();
  }
  async function ende() {
    const a = neuerAblauf();
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("zug", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("zug");
    const v = $("ende-film"); v.currentTime = 0;
    const p = v.play(); if (p && p.catch) p.catch(function () {});
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    await a.pause(1500);
    a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() {
    neuerAblauf(); state.gesperrt = true; ziggyWeg();
    $("erzaehler").classList.remove("huepft");
    $("ende-film").pause();
    S.zeige("start");
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["zug-tuten.mp3", "zug-fahrt.mp3", "falsch-ups.mp3", "klatschen.mp3"]);
    S.zeigeStufenSterne("zug");
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("sprechblase").addEventListener("click", function () { if (!state.gesperrt) frage(neuerAblauf()); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
  });

  // Nur für Tests
  window.__zug = { macheAufgaben: macheAufgaben, macheWahl: macheWahl, STUFEN: STUFEN, state: state };
})();
