/* Spiel: Bobos Fenster – Mengen auf einen Blick sehen, ohne einzeln zu zählen
   Das Kind klopft an, der ängstliche Bobo macht kurz die Läden auf. Im Regal liegt Obst als Würfelbild,
   in Fünfern oder in Zehnern. Dann ist das Fenster wieder zu: Wie viele waren es?
   Leicht: Würfelbilder 1–6 · Mittel: Zehnerfeld 5–10 · Schwer: Zwanzigerfeld 11–20 · Profi: Hunderterfeld 20–99.
   Noch mal klopfen kostet nichts, und Bobo bleibt jedes Mal etwas länger. Nach einem Fehler zeigt das Regal
   die Fünfer und Zehner, nach dem zweiten bleibt das Fenster offen.
   Mathe-Regel: Obst, Gruppen und Rechnung kommen immer aus state.n (siehe gruppen()).
   Stimmen-Regel: Es spricht nur Lucas und nur mit seinen Aufnahmen (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 6;
  // blick = so lange ist das Obst zu sehen (ms), wenn die Läden ganz offen sind
  const STUFEN = {
    leicht: { blick: 1800, spalten: 3, zeilen: 3 },
    mittel: { blick: 2000, spalten: 5, zeilen: 2 },
    schwer: { blick: 2300, spalten: 10, zeilen: 2 },
    profi: { blick: 3000, spalten: 10, zeilen: 10 }
  };
  // Würfelbilder im 3×3-Raster, in der Reihenfolge der Gruppen (4 = 2+2, 5 = 4+1, 6 = 3+3)
  const WUERFEL = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 6, 2, 8], 5: [0, 6, 2, 8, 4], 6: [0, 3, 6, 2, 5, 8] };
  const WUERFEL_TEILE = { 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [4, 1], 6: [3, 3] };
  const OBST = ["apfel", "orange", "pflaume", "birne", "erdbeere", "kirsche"];

  const state = { stufe: "leicht", runde: 0, n: 0, fehler: 0, versuche: 0, blicke: 0, aufgaben: [], obst: [], phase: "aus", lauf: 0 };
  let timer = [], testAufgaben = null;
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }
  function stufe() { return STUFEN[state.stufe]; }
  function txt(k, w) { return K.t("spiele.bobo." + k, w); }

  /* ---------- Aufgaben ---------- */
  // Sechs verschiedene Zahlen, dann wird eine durch eine Wiederholung ersetzt,
  // damit die letzte Antwort nicht durch Abstreichen gefunden werden kann.
  function ausSechs(zahlen, klein) {
    const l = S.mische(zahlen.slice());
    const i = l.findIndex(klein); [l[0], l[i]] = [l[i], l[0]];
    const nr = S.zufall(3, 5); l[nr] = l[S.zufall(0, nr - 2)];
    if (l[nr] === l[nr + 1]) return ausSechs(zahlen, klein);
    return l;
  }
  function macheAufgaben(name) {
    if (name === "leicht") return ausSechs([1, 2, 3, 4, 5, 6], function (n) { return n <= 3; });
    if (name === "mittel") return ausSechs([5, 6, 7, 8, 9, 10], function (n) { return n <= 7; });
    if (name === "schwer") return S.mische([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]).slice(0, RUNDEN);
    // Profi: erst ein glatter Zehner, dann zwei bis 50, dann drei darüber
    function zahl(vonZ, bisZ) { return S.zufall(vonZ, bisZ) * 10 + S.zufall(1, 9); }
    const l = [S.zufall(2, 9) * 10];
    while (l.length < RUNDEN) { const n = l.length < 3 ? zahl(2, 4) : zahl(5, 9); if (l.indexOf(n) < 0) l.push(n); }
    return l;
  }
  // Antwortkarten, immer der Größe nach
  function macheKarten(name, n) {
    if (name === "leicht") return [1, 2, 3, 4, 5, 6];
    if (name === "mittel") return [5, 6, 7, 8, 9, 10];
    let zuerst, rest;
    if (name === "schwer") { zuerst = S.mische([n - 1, n + 1]); rest = S.mische([n - 2, n + 2, n - 5, n + 5]); }
    else {
      const z = Math.floor(n / 10), e = n % 10;
      zuerst = e && z !== e ? [e * 10 + z] : [];   // vertauscht (34 und 43): der typische Fehler
      zuerst = zuerst.concat(S.mische([n - 10, n + 10]).slice(0, 1), S.mische([n - 1, n + 1]).slice(0, 1));
      rest = S.mische([n - 10, n + 10, n - 1, n + 1, n + 5, n - 5]);
    }
    const von = name === "schwer" ? 11 : 10, bis = name === "schwer" ? 20 : 99, l = [n];
    zuerst.concat(rest).forEach(function (x) { if (l.length < 4 && x >= von && x <= bis && l.indexOf(x) < 0) l.push(x); });
    return l.sort(function (a, b) { return a - b; });
  }
  // So sieht man n auf einen Blick: Teile der Rechnung, zusammen immer n
  function gruppen(name, n) {
    if (name === "leicht") return WUERFEL_TEILE[n].slice();
    const teile = [], gross = name === "mittel" ? 5 : 10;
    for (let r = n; r > 0; r -= gross) teile.push(Math.min(r, gross));
    return teile;
  }
  function rechnung(name, n) {
    let t = gruppen(name, n);
    if (name === "profi") t = n % 10 ? [n - n % 10, n % 10] : [n];
    return t.length > 1 ? t.join(" + ") + " = " + n : String(n);
  }

  /* ---------- Regal ---------- */
  function luecke(i, art) { return i >= 5 && (art === "spalte" ? stufe().spalten === 10 : stufe().zeilen === 10) ? .45 : 0; }
  function baueRegal() {
    const b = $("brett"), s = stufe(), n = state.n, art = state.obst[state.runde % OBST.length];
    b.innerHTML = ""; b.className = "brett " + state.stufe;
    const plaetze = state.stufe === "leicht" ? WUERFEL[n] : null;
    const anzahl = plaetze ? n : s.spalten * s.zeilen;
    for (let i = 0; i < anzahl; i++) {
      const p = plaetze ? plaetze[i] : i, x = p % s.spalten, y = Math.floor(p / s.spalten);
      const f = document.createElement("span"); f.className = "fach";
      f.style.setProperty("--x", x + luecke(x, "spalte")); f.style.setProperty("--y", y + luecke(y, "zeile"));
      if (i < n) { f.classList.add("voll"); f.appendChild(S.obstBild(art)); }
      b.appendChild(f);
    }
    // Eine Hülle je Gruppe; unsichtbar, bis sie gebraucht wird
    let ab = 0;
    gruppen(state.stufe, n).forEach(function (wert, g) {
      const h = document.createElement("span"); h.className = "huelle"; h.dataset.ab = ab; h.dataset.wert = wert;
      if (state.stufe !== "leicht") {
        h.style.setProperty("--x", 0); h.style.setProperty("--y", g + luecke(g, "zeile"));
        h.style.setProperty("--w", wert + luecke(wert - 1, "spalte"));
        const z = document.createElement("b"); z.textContent = wert; h.appendChild(z);
      }
      b.appendChild(h); ab += wert;
    });
    messe();
  }
  // Größe eines Fachs so, dass das ganze Feld ins Fenster passt
  function messe() {
    const b = $("brett"), s = stufe(), r = b.parentNode, profi = state.stufe === "profi";
    if (!r.clientWidth) return;
    const w = s.spalten + luecke(9, "spalte"), h = s.zeilen + luecke(9, "zeile");
    const rand = profi ? 1.4 : s.zeilen === 2 ? .5 : .4;
    const c = Math.min(r.clientWidth / (w + rand + (profi ? 1.6 : 0)), r.clientHeight / (h + (profi ? .5 : state.stufe === "leicht" ? .35 : 1.1)), 130);
    b.style.setProperty("--c", c + "px"); b.style.width = w * c + "px"; b.style.height = h * c + "px";
  }
  function faecher(huelle) {
    const ab = Number(huelle.dataset.ab), alle = $("brett").querySelectorAll(".fach");
    return Array.from(alle).slice(ab, ab + Number(huelle.dataset.wert));
  }
  // Zeigt eine Gruppe nach der anderen, zu jeder klingt ein „Ding“
  async function zeigeGruppen(mitZahl) {
    const lauf = state.lauf, huellen = Array.from($("brett").querySelectorAll(".huelle")), voll = state.stufe === "mittel" ? 5 : 10;
    for (let i = 0; i < huellen.length; i++) {
      if (lauf !== state.lauf) return;
      const h = huellen[i], wert = Number(h.dataset.wert);
      h.classList.add("da");
      // Beim Helfen stehen nur die vollen Fünfer und Zehner dran, den Rest sieht das Kind selbst
      h.classList.toggle("zahl", mitZahl || wert === voll);
      faecher(h).forEach(function (f) { f.classList.remove("glueht"); void f.offsetWidth; f.classList.add("glueht"); });
      K.spiele("zaehl-ding-" + Math.min(i + 1, 10) + ".mp3");
      await warte(huellen.length > 3 ? 300 : 620);
    }
  }

  /* ---------- Fenster und Bobo ---------- */
  function bild(mutig) { $("bobo").src = K.BASIS + "bilder/figuren/" + (mutig ? "bobo-mutig" : "bobo") + ".png"; }
  // Mit jedem Herz traut sich Bobo ein Stück weiter heraus
  function boboRaus(ganz) {
    const sicht = ganz ? 1 : .68 + .3 * state.runde / (RUNDEN - 1);
    $("bobo").style.setProperty("--tief", (1 - sicht) * 100 + "%");
    $("fenster").classList.add("bobo-da");
  }
  function boboWeg() { $("fenster").classList.remove("bobo-da"); }
  async function auf() {
    $("fenster").classList.add("offen"); K.spiele("laden-auf.mp3");
    await warte(360);
  }
  async function zu() {
    $("fenster").classList.remove("offen", "huch-da"); boboWeg(); K.spiele("laden-zu.mp3");
    await warte(420);
  }
  async function klopfen() {
    if (state.phase !== "klopfen" && state.phase !== "wahl") return;
    if ($("fenster").classList.contains("offen")) return;
    const lauf = state.lauf, f = $("fenster");
    state.phase = "schau"; karten(false);
    f.classList.remove("wartet"); f.classList.add("klopft");
    K.spiele("klopf.mp3");
    await warte(850);
    if (lauf !== state.lauf) return;
    f.classList.remove("klopft"); bild(false); blase(txt("frage"));
    await auf();
    if (lauf !== state.lauf) return;
    boboRaus();
    // Jedes weitere Klopfen: Bobo bleibt etwas länger
    await warte(stufe().blick + Math.min(state.blicke, 4) * 700);
    if (lauf !== state.lauf) return;
    state.blicke++;
    f.classList.add("huch-da"); K.spiele("bobo-huch.mp3");
    await warte(330);
    if (lauf !== state.lauf) return;
    await zu();
    if (lauf !== state.lauf) return;
    blase(txt("frage")); sprich(txt("frage"), ["wie-viele"]);
    state.phase = "wahl"; karten(true);
  }

  /* ---------- Texte, Stimme, Karten ---------- */
  function sprich(text, namen) {
    const d = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function blase(text) { $("auftrag-text").textContent = text; }
  function karten(an) { $("karten").classList.toggle("an", an); }
  function baueKarten() {
    const box = $("karten"); box.innerHTML = "";
    const l = macheKarten(state.stufe, state.n); box.dataset.anzahl = l.length;
    l.forEach(function (n) {
      const b = document.createElement("button"); b.className = "karte"; b.dataset.zahl = n;
      b.setAttribute("aria-label", K.t("zahlwoerter")[n]);
      const f = document.createElement("span"); f.className = "figur"; S.zahlBild(n, f); b.appendChild(f);
      b.addEventListener("click", function () { waehle(n, b); });
      box.appendChild(b);
    });
  }
  function baueMut() {
    $("mut").innerHTML = "";
    for (let i = 0; i < RUNDEN; i++) {
      const h = document.createElement("i");
      h.innerHTML = '<svg viewBox="0 0 24 22"><path d="M12 20.5 C3 14 1.5 10 1.5 7 A5.3 5.3 0 0 1 12 5 A5.3 5.3 0 0 1 22.5 7 C22.5 10 21 14 12 20.5Z" stroke="#222" stroke-width="2" stroke-linejoin="round"/></svg>';
      $("mut").appendChild(h);
    }
  }

  /* ---------- Runde ---------- */
  function neueRunde() {
    timer.forEach(clearTimeout); timer = []; state.lauf++;
    state.n = state.aufgaben[state.runde]; state.versuche = 0; state.blicke = 0;
    $("fenster").classList.remove("offen", "bobo-da", "huch-da", "klopft", "froh");
    baueRegal(); baueKarten(); karten(false);
    blase(txt("klopf")); sprich(txt("klopf"), ["klopf-an"]);
    $("fenster").classList.add("wartet");
    state.phase = "klopfen";
  }
  function waehle(n, b) {
    if (state.phase !== "wahl" || b.classList.contains("falsch")) return;
    if (n === state.n) richtig(b); else falsch(b);
  }
  async function falsch(b) {
    state.phase = "warten"; state.fehler++; state.versuche++; karten(false);
    const lauf = state.lauf;
    b.classList.add("nein"); $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    blase(txt("nochmal"));
    await warte(1400);
    if (lauf !== state.lauf) return;
    b.classList.remove("nein"); b.classList.add("falsch"); $("ziggy").classList.remove("da");
    const stimme = sprich(txt("nochmal"), ["nochmal"]);
    // Bobo hilft: Er macht noch mal auf und zeigt die Fünfer und Zehner
    bild(false);
    if (!$("fenster").classList.contains("offen")) await auf();
    if (lauf !== state.lauf) return;
    boboRaus();
    await Promise.race([stimme, warte(2500)]);
    if (lauf !== state.lauf) return;
    await zeigeGruppen(false);
    if (lauf !== state.lauf) return;
    if (state.versuche < 2) {
      await warte(1800);
      if (lauf !== state.lauf) return;
      await zu();
      if (lauf !== state.lauf) return;
    }
    blase(txt("frage"));
    state.phase = "wahl"; karten(true);
  }
  async function richtig(b) {
    state.phase = "warten"; karten(false); b.classList.add("richtig");
    const lauf = state.lauf, n = state.n, f = $("fenster");
    K.spiele("jingle-geschafft.mp3"); $("erzaehler").classList.add("huepft");
    bild(true);
    if (!f.classList.contains("offen")) await auf();
    if (lauf !== state.lauf) return;
    boboRaus(true); f.classList.add("froh"); K.spiele("bobo-froh.mp3");
    const herz = $("mut").children[state.runde]; if (herz) herz.classList.add("an");
    S.sterne(); S.konfetti();
    await warte(500);
    if (lauf !== state.lauf) return;
    $("brett").querySelectorAll(".huelle").forEach(function (h) { h.classList.remove("da", "zahl"); });
    await zeigeGruppen(true);
    if (lauf !== state.lauf) return;
    blase(rechnung(state.stufe, n));
    // Lucas sagt nur, was genau so auch zu sehen ist
    let namen = ["ja-richtig"];
    if (n <= 9) namen = ["richtig-" + n];
    else if (n === 10) namen = ["juhu", "zahl-10"];
    else if (n <= 20) namen = ["ja-richtig", "wort-10", "plus", "wort-" + (n - 10), "ist", "zahl-" + n];
    await Promise.all([warte(2200), Promise.race([sprich($("auftrag-text").textContent, namen), warte(10000)])]);
    if (lauf !== state.lauf) return;
    $("erzaehler").classList.remove("huepft");
    await zu();
    if (lauf !== state.lauf) return;
    f.classList.remove("froh");
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }

  /* ---------- Start und Ende ---------- */
  function starte(name) {
    state.stufe = name; state.runde = 0; state.fehler = 0;
    state.aufgaben = testAufgaben || macheAufgaben(name); state.obst = S.mische(OBST.slice());
    baueMut(); $("fenster").classList.toggle("profi-an", name === "profi");
    S.zeige("spiel");
    neueRunde();
  }
  function aufraeumen() {
    state.lauf++; state.phase = "aus";
    timer.forEach(clearTimeout); timer = [];
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft");
    $("fenster").classList.remove("wartet", "klopft");
  }
  function verlassen() { aufraeumen(); K.sprich("", []); S.zeige("start"); }
  function ende() {
    aufraeumen(); S.zeige("ende");
    // Bobo traut sich ganz heraus und tanzt mit den gefundenen Zahlen
    const tanz = $("tanz"); tanz.innerHTML = "";
    const zahlen = state.aufgaben.filter(function (n, i, l) { return l.indexOf(n) === i; }).slice(0, 4);
    zahlen.forEach(function (n, i) {
      const f = document.createElement("div"); f.className = "figur"; S.zahlBild(n, f); f.style.animationDelay = -i * .3 + "s";
      tanz.appendChild(f);
    });
    const bobo = new Image(); bobo.src = K.BASIS + "bilder/figuren/bobo-mutig.png"; bobo.alt = ""; bobo.className = "tanz-bobo";
    tanz.insertBefore(bobo, tanz.children[Math.floor(zahlen.length / 2)]);
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("bobo", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("bobo");
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    const lauf = state.lauf;
    setTimeout(function () { if (lauf === state.lauf) sprich(txt("geschafft"), ["schritt-fuer-schritt"]); }, 1500);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["klopf.mp3", "laden-auf.mp3", "laden-zu.mp3", "bobo-huch.mp3", "bobo-froh.mp3", "zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "falsch-ups.mp3", "jingle-geschafft.mp3"]);
    new Image().src = K.BASIS + "bilder/figuren/bobo-mutig.png";
    S.zeigeStufenSterne("bobo");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("fenster").setAttribute("aria-label", txt("klopf"));
    $("fenster").addEventListener("click", klopfen);
    $("sprechblase").addEventListener("click", function () {
      if (state.phase === "wahl") sprich(txt("frage"), ["wie-viele"]);
      else if (state.phase === "klopfen") sprich(txt("klopf"), ["klopf-an"]);
    });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
    window.addEventListener("resize", messe);
  });

  // Nur für Tests
  window.__bobo = { setze: function (l) { testAufgaben = l; }, state: state, macheAufgaben: macheAufgaben, macheKarten: macheKarten, gruppen: gruppen, rechnung: rechnung };
})();
