/* Spiel: Auf dem Markt
   Lucas kauft Obst ein. Auf dem Zettel stehen zwei (oder drei) Mengen, z. B. 3 Äpfel + 2 Birnen.
   Das Kind legt das Obst aus den Kisten in den Korb (antippen oder ziehen) und findet dann,
   wie viele Früchte es zusammen sind.
   Mathe-Regel: state.posten bestimmt alles. Der Korb kann nie mehr als den Zettel enthalten,
   und Lucas sagt immer nur die Zahl, die gerade wirklich im Korb liegt.
   Stimmen-Regel: Lucas spricht hier nur mit seinen eigenen Aufnahmen. Fehlt ein Satz,
   steht er in der Sprechblase und Lucas bleibt still (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 5;
  const OBSTARTEN = ["apfel", "birne", "pflaume", "erdbeere", "orange", "kirsche"];
  const STUFEN = {
    leicht: { sagt: true, zaehler: true, koerbe: 1 },     // zusammen 3–5
    mittel: { sagt: true, zaehler: false, koerbe: 1 },    // zusammen 5–10, zuletzt drei Sorten
    schwer: { sagt: false, zaehler: false, koerbe: 2 }    // zusammen 11–20, zwei Zehner-Körbe
  };
  const state = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], posten: [], summe: 0, phase: "aus", lauf: 0 };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }

  /* ---------- Aufgaben ---------- */
  // Eine Aufgabe ist eine Liste von Mengen, z. B. [3, 2]. Die 1 kommt höchstens einmal vor,
  // weil es für „eine …“ nur die Aufnahme „eine Birne“ gibt.
  function erlaubt(m) { return m.filter(function (n) { return n === 1; }).length <= 1; }
  function zerlege(summe) {
    const alle = [];
    for (let a = 1; a <= 10; a++) {
      const b = summe - a;
      if (b >= 1 && b <= 10 && erlaubt([a, b])) alle.push([a, b]);
    }
    return S.mische(alle)[0];
  }
  function zerlegeDrei(summe) {
    const alle = [];
    for (let a = 1; a <= summe; a++) for (let b = 1; a + b < summe; b++) {
      const m = [a, b, summe - a - b];
      if (erlaubt(m)) alle.push(m);
    }
    return S.mische(alle)[0];
  }
  function macheAufgaben(stufe) {
    if (stufe === "leicht") {
      return S.mische([[1, 2], [1, 3], [2, 2], [1, 4], [2, 3]]).map(function (m) { return S.mische(m); });
    }
    if (stufe === "mittel") {
      const zwei = S.mische([5, 6, 7, 8, 9, 10]).slice(0, 3).map(zerlege);
      const drei = S.mische([6, 7, 8, 9, 10]).slice(0, 2).map(zerlegeDrei);
      return zwei.concat(drei);
    }
    return S.mische([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]).slice(0, RUNDEN).map(zerlege);
  }
  function machePosten(mengen) {
    const arten = S.mische(OBSTARTEN.filter(function (a) { return mengen.indexOf(1) < 0 || a !== "birne"; }));
    return mengen.map(function (n) {
      return { n: n, art: n === 1 ? "birne" : arten.pop(), unterwegs: 0, imKorb: 0 };
    });
  }

  /* ---------- Texte und Stimme ---------- */
  function wort(n) { return K.t("zahlwoerter")[n]; }
  function Wort(n) { const w = wort(n); return w.charAt(0).toUpperCase() + w.slice(1); }
  function menge(p) {
    const name = K.t("obst." + p.art);
    return p.n === 1 ? name.einer : wort(p.n) + " " + name.viele;
  }
  function stimmen(namen) { return namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; }); }
  // Spricht nur, wenn alle Aufnahmen da sind
  function sprich(text, namen) {
    const d = stimmen(namen);
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function stille() { K.sprich("", []); }
  function blase(text) { $("auftrag-text").textContent = text; }
  function zettelText() {
    const teile = state.posten.map(menge), letzter = teile.pop();
    return K.t("spiele.markt.zettel", { liste: teile.join(", ") + " " + K.t("spiele.markt.und") + " " + letzter });
  }
  function sprichZettel() {
    let namen = [];
    state.posten.forEach(function (p) {
      namen = namen.concat(p.n === 1 ? ["obst-" + p.art + "-einer"] : ["wort-" + p.n, "obst-" + p.art + "-viele"]);
    });
    return sprich(zettelText(), namen);
  }
  function sprichFrage() {
    const d = ["wie-viele-zusammen"];
    // Solange die Frage nicht aufgenommen ist, liest Lucas noch einmal den Zettel vor
    return K.hatStimme(stimmen(d)) ? sprich(K.t("spiele.markt.frage"), d) : sprichZettel();
  }

  /* ---------- Bilder der Zahlen (ab 10 stehen zwei Figuren nebeneinander) ---------- */
  function zahlBild(n, box) {
    box.innerHTML = "";
    const ziffern = String(n).split("");
    box.classList.toggle("zweistellig", ziffern.length === 2);
    ziffern.forEach(function (z) {
      const img = document.createElement("img");
      img.src = K.BASIS + "bilder/figuren/zahl-" + z + ".png"; img.alt = ""; img.draggable = false;
      box.appendChild(img);
    });
    box.setAttribute("aria-label", Wort(n));
  }
  function frucht(art) {
    const el = document.createElement("span");
    el.className = "frucht"; el.appendChild(S.obstBild(art));
    return el;
  }

  /* ---------- Runde aufbauen ---------- */
  function baueZettel() {
    const z = $("zettel"); z.innerHTML = "";
    // Größe der Figuren richtet sich danach, wie viele Ziffern nebeneinander stehen
    z.style.setProperty("--zeichen", state.posten.length);
    z.style.setProperty("--ziffern", state.posten.reduce(function (s, p) { return s + String(p.n).length; }, 0) + (state.stufe === "leicht" ? 1 : 2));
    state.posten.forEach(function (p, i) {
      if (i) z.appendChild(zeichen("plus"));
      const box = document.createElement("div"); box.className = "posten";
      const fig = document.createElement("div"); fig.className = "zahl"; zahlBild(p.n, fig);
      const felder = document.createElement("div"); felder.className = "felder";
      for (let k = 0; k < p.n; k++) felder.appendChild(frucht(p.art));   // blass, bis gekauft
      box.append(felder, fig); z.appendChild(box);
      p.box = box; p.felder = felder;
    });
    z.appendChild(zeichen("gleich"));
    const erg = document.createElement("div");
    erg.className = "posten"; erg.innerHTML = '<div id="ergebnis" class="zahl ergebnis"><span>?</span></div>';
    z.appendChild(erg);
  }
  function zeichen(art) {
    const el = document.createElement("div");
    el.className = "zeichen " + art; el.setAttribute("aria-label", K.t("spiele.markt." + art));
    return el;
  }
  function baueStand() {
    const box = $("kisten"); box.innerHTML = "";
    S.mische(state.posten.slice()).forEach(function (p) {
      const kiste = document.createElement("button");
      kiste.className = "kiste"; kiste.setAttribute("aria-label", K.t("obst." + p.art).viele);
      const obst = document.createElement("div"); obst.className = "kisten-obst" + (p.n <= 4 ? " wenig" : "");
      for (let i = 0; i < p.n + 2; i++) obst.appendChild(frucht(p.art));  // immer zwei mehr als nötig
      kiste.appendChild(obst);
      kiste.addEventListener("pointerdown", function (e) { greife(e, p); });
      kiste.addEventListener("click", function (e) { if (e.detail === 0) tippe(p); });   // Tastatur
      box.appendChild(kiste);
      p.kiste = kiste; p.obst = obst;
    });
  }
  function baueKoerbe() {
    const box = $("koerbe"); box.innerHTML = "";
    box.classList.toggle("zwei", STUFEN[state.stufe].koerbe === 2);
    for (let i = 0; i < STUFEN[state.stufe].koerbe; i++) {
      const korb = document.createElement("div"); korb.className = "korb";
      korb.innerHTML = '<div class="korb-inhalt"></div>' + $("korb-vorlage").innerHTML;
      box.appendChild(korb);
    }
    const z = document.createElement("div"); z.className = "zaehler"; z.id = "zaehler"; box.appendChild(z);
  }
  function fruechteImKorb() { return Array.from(document.querySelectorAll(".korb-inhalt .frucht")); }
  function zeigeZaehler(n) {
    const z = $("zaehler"); z.textContent = n ? String(n) : "";
    z.classList.remove("pop"); void z.offsetWidth; z.classList.add("pop");
  }

  async function neueRunde() {
    timer.forEach(clearTimeout); timer = [];
    clearTimeout(zahlTimer);
    document.querySelectorAll("body > .fliegt").forEach(function (f) { f.remove(); });
    const lauf = ++state.lauf;
    state.posten = machePosten(state.aufgaben[state.runde]);
    state.summe = state.posten.reduce(function (s, p) { return s + p.n; }, 0);
    $("spiel").classList.remove("fragt");
    $("antworten").innerHTML = "";
    baueZettel(); baueStand(); baueKoerbe();
    blase(zettelText());
    state.phase = "kaufen";                      // das Kind darf sofort anfangen
    await K.spiele("uebergang.mp3");
    if (lauf === state.lauf && state.phase === "kaufen" && !fruechteImKorb().length) sprichZettel();
  }

  /* ---------- Obst nehmen: antippen oder ziehen ---------- */
  let zug = null;
  function greife(e, p) {
    if (state.phase !== "kaufen" || zug || (e.button && e.button !== 0)) return;
    e.preventDefault();
    if (p.unterwegs >= p.n) { zuViel(p); return; }
    zug = { p: p, id: e.pointerId, x: e.clientX, y: e.clientY, el: null, lauf: state.lauf };
    window.addEventListener("pointermove", ziehe);
    window.addEventListener("pointerup", lasseLos);
    window.addEventListener("pointercancel", lasseLos);
  }
  function ziehe(e) {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.el && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 12) zug.el = nimm(zug.p);
    if (zug.el) {
      zug.el.style.transition = "none";
      zug.el.style.left = e.clientX + "px"; zug.el.style.top = e.clientY + "px";
      $("koerbe").classList.toggle("offen", ueberKorb(e.clientX, e.clientY));
    }
  }
  function lasseLos(e) {
    if (!zug || e.pointerId !== zug.id) return;
    window.removeEventListener("pointermove", ziehe);
    window.removeEventListener("pointerup", lasseLos);
    window.removeEventListener("pointercancel", lasseLos);
    const z = zug; zug = null;
    $("koerbe").classList.remove("offen");
    if (z.lauf !== state.lauf || state.phase !== "kaufen") { if (z.el) z.el.remove(); return; }
    if (!z.el) { if (e.type === "pointerup") tippe(z.p); return; }
    if (e.type === "pointerup" && ueberKorb(e.clientX, e.clientY)) legeInKorb(z.p, z.el);
    else zurueck(z.p, z.el);
  }
  function ueberKorb(x, y) {
    const r = $("koerbe").getBoundingClientRect(), rand = 40;
    return x > r.left - rand && x < r.right + rand && y > r.top - rand && y < r.bottom + rand;
  }
  // Nimmt eine Frucht aus der Kiste; ab jetzt zählt sie als „unterwegs“
  function nimm(p) {
    p.unterwegs++;
    const quelle = Array.from(p.obst.querySelectorAll(".frucht:not(.leer)")).pop();   // von oben nehmen
    const r = quelle.getBoundingClientRect();
    quelle.classList.add("leer");
    const el = frucht(p.art);
    el.classList.add("fliegt"); el.quelle = quelle;
    const g = Math.max(r.width, 56);
    el.style.width = el.style.height = g + "px";
    el.style.left = (r.left + r.width / 2) + "px"; el.style.top = (r.top + r.height / 2) + "px";
    document.body.appendChild(el);
    return el;
  }
  function zurueck(p, el) {
    p.unterwegs--; el.quelle.classList.remove("leer"); el.remove();
  }
  function tippe(p) {
    if (state.phase !== "kaufen") return;
    if (p.unterwegs >= p.n) { zuViel(p); return; }
    const el = nimm(p), lauf = state.lauf, r = $("koerbe").getBoundingClientRect();
    void el.offsetWidth;
    el.style.left = (r.left + r.width / 2) + "px"; el.style.top = (r.top + r.height * .35) + "px";
    setTimeout(function () { if (lauf === state.lauf) legeInKorb(p, el); else el.remove(); }, 340);
  }
  let zahlTimer = null, zuVielBis = 0;
  function legeInKorb(p, el) {
    el.remove();
    p.imKorb++;
    const vorher = fruechteImKorb().length;
    const f = frucht(p.art); f.classList.add("neu");
    document.querySelectorAll(".korb-inhalt")[Math.floor(vorher / 10)].appendChild(f);
    const jetzt = vorher + 1, s = STUFEN[state.stufe];
    p.felder.children[p.imKorb - 1].classList.add("da");
    if (p.imKorb === p.n) { p.box.classList.add("fertig"); p.kiste.classList.add("fertig"); }
    K.spiele("zaehl-ding-" + ((jetzt - 1) % 10 + 1) + ".mp3");
    if (s.zaehler) zeigeZaehler(jetzt);
    if (s.koerbe === 2 && jetzt === 10) document.querySelector(".korb").classList.add("voll");
    // Lucas sagt, wie viele jetzt im Korb sind. Bei schnellem Tippen nur die letzte Zahl.
    clearTimeout(zahlTimer);
    if (s.sagt || jetzt === 10) {
      const lauf = state.lauf;
      zahlTimer = setTimeout(function () { if (lauf === state.lauf) sageZahl(jetzt); }, 220);
    }
    if (jetzt === state.summe) frage();
  }
  function sageZahl(n) { return n <= 10 ? sprich(Wort(n) + "!", ["zahl-" + n]) : Promise.resolve(); }
  function zuViel(p) {
    p.kiste.classList.remove("nein"); void p.kiste.offsetWidth; p.kiste.classList.add("nein");
    if (Date.now() < zuVielBis) return;
    zuVielBis = Date.now() + 3000;
    blase(K.t("spiele.markt.genug", { menge: menge(p) }));
    sprich($("auftrag-text").textContent, ["genug"]);
    const lauf = state.lauf;
    setTimeout(function () { if (lauf === state.lauf && state.phase === "kaufen") blase(zettelText()); }, 2600);
  }

  /* ---------- Frage und Antworten ---------- */
  async function frage() {
    state.phase = "warten";
    const lauf = state.lauf;
    await warte(1300);
    if (lauf !== state.lauf) return;
    $("spiel").classList.add("fragt");
    blase(K.t("spiele.markt.frage"));
    if (K.hatStimme(stimmen(["wie-viele-zusammen"]))) sprichFrage();
    const c = state.summe, max = state.stufe === "schwer" ? 20 : 10;
    const andere = S.mische([c - 2, c - 1, c + 1, c + 2].filter(function (x) { return x >= 1 && x <= max; }));
    S.mische([c, andere[0], andere[1]]).forEach(function (n, i) {
      const knopf = document.createElement("button");
      knopf.className = "antwort"; knopf.dataset.zahl = n;
      zahlBild(n, knopf);
      knopf.style.animationDelay = (i * .2) + "s";
      knopf.addEventListener("click", function () { antwort(knopf); });
      $("antworten").appendChild(knopf);
    });
    await warte(900);
    state.phase = "raten";
  }
  function antwort(knopf) {
    if (state.phase !== "raten" || knopf.classList.contains("falsch")) return;
    if (Number(knopf.dataset.zahl) === state.summe) richtig(knopf); else falsch(knopf);
  }
  async function richtig(knopf) {
    state.phase = "warten";
    const lauf = state.lauf, c = state.summe;
    $("ziggy").classList.remove("da");
    // Die Zahl läuft auf ihren Platz hinter dem Gleichheitszeichen
    const von = knopf.getBoundingClientRect(), ziel = $("ergebnis"), zr = ziel.getBoundingClientRect();
    const laeufer = document.createElement("div");
    laeufer.className = "laeufer fliegt"; zahlBild(c, laeufer);
    laeufer.style.left = (von.left + von.width / 2) + "px"; laeufer.style.top = (von.top + von.height / 2) + "px";
    laeufer.style.height = von.height * .8 + "px";
    document.body.appendChild(laeufer);
    knopf.classList.add("weg"); void laeufer.offsetWidth;
    laeufer.style.left = (zr.left + zr.width / 2) + "px"; laeufer.style.top = (zr.top + zr.height / 2) + "px";
    laeufer.style.height = zr.height + "px";
    await warte(750);
    laeufer.remove();
    if (lauf !== state.lauf) return;
    zahlBild(c, ziel); ziel.classList.add("huepft");
    $("erzaehler").classList.add("huepft");
    blase(K.t("spiele.markt.richtig", { aufgabe: state.posten.map(function (p) { return p.n; }).join(" + "), summe: c }));
    S.konfetti(); S.sterne();
    K.spiele("klatschen.mp3"); K.spiele("jingle-geschafft.mp3");
    const text = $("auftrag-text").textContent;
    // 1–9: „Juhu! Super! Genau …!“, 10: „Juhu! Zehn!“, ab 11 nur „Juhu! Ja, richtig!“ (Zahl steht da)
    const jubel = sprich(text, c <= 9 ? ["juhu", "richtig-" + c] : c === 10 ? ["juhu", "zahl-10"] : ["juhu", "ja-richtig"]);
    await Promise.all([warte(3000), Promise.race([jubel, warte(6000)])]);
    if (lauf !== state.lauf) return;
    $("erzaehler").classList.remove("huepft");
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }
  async function falsch(knopf) {
    state.phase = "warten"; state.fehler++;
    const lauf = state.lauf;
    knopf.classList.add("falsch");
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    blase(K.t("spiele.markt.nochmal_zaehlen"));
    await warte(1300);
    $("ziggy").classList.remove("da");
    await sprich(K.t("spiele.markt.nochmal_zaehlen"), ["nochmal-zaehlen"]);
    if (lauf !== state.lauf) return;
    await gemeinsamZaehlen(lauf);
    await warte(500);
    if (lauf !== state.lauf) return;
    zeigeZaehler(STUFEN[state.stufe].zaehler ? state.summe : 0);
    blase(K.t("spiele.markt.frage"));
    state.phase = "raten";
  }
  // Sanft nachzählen. Ist der erste Korb voll, zählt er als „Zehn!“, danach geht es weiter: 11, 12 …
  async function gemeinsamZaehlen(lauf) {
    const alle = fruechteImKorb();
    let i = 0;
    if (alle.length > 10) {
      alle.slice(0, 10).forEach(function (f) { f.classList.remove("neu", "zaehlt"); void f.offsetWidth; f.classList.add("zaehlt"); });
      i = 10; zeigeZaehler(10); K.spiele("zaehl-ding-10.mp3"); sageZahl(10);
      await warte(1300);
    }
    for (; i < alle.length; i++) {
      if (lauf !== state.lauf) return;
      const f = alle[i]; f.classList.remove("neu", "zaehlt"); void f.offsetWidth; f.classList.add("zaehlt");
      zeigeZaehler(i + 1);
      K.spiele("zaehl-ding-" + (i % 10 + 1) + ".mp3"); sageZahl(i + 1);
      await warte(850);
    }
  }

  /* ---------- Start und Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(stufe);
    S.zeige("spiel");
    neueRunde();
  }
  function verlassen() {
    state.lauf++; state.phase = "aus";
    timer.forEach(clearTimeout); timer = []; clearTimeout(zahlTimer); stille();
    document.querySelectorAll("body > .fliegt").forEach(function (f) { f.remove(); });
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft");
    $("ende-film").pause();
    S.zeige("start");
  }
  function ende() {
    state.phase = "aus";
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("markt", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("markt");
    K.spiele("jingle-geschafft.mp3");
    // Lucas sagt seinen Spruch, dazu ein kurzer Ausschnitt aus dem Zeichentrick (Lucas, Zwei und Acht feiern)
    const lauf = state.lauf, film = $("ende-film");
    setTimeout(function () {
      if (lauf !== state.lauf || state.phase !== "aus") return;
      film.currentTime = 0;
      const p = film.play(); if (p && p.catch) p.catch(function () {});
      sprich(K.t("spiele.markt.geschafft"), ["schritt-fuer-schritt"]);
    }, 1500);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "zaehl-ding-3.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    document.querySelectorAll("[data-obst]").forEach(function (el) { el.appendChild(S.obstBild(el.dataset.obst)); });
    S.zeigeStufenSterne("markt");
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("sprechblase").addEventListener("click", function () {
      if (state.phase === "kaufen") sprichZettel(); else if (state.phase === "raten") sprichFrage();
    });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
  });

  // Nur für Tests
  window.__markt = { macheAufgaben: macheAufgaben, machePosten: machePosten, state: state };
})();
