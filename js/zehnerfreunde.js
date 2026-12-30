/* Spiel: Zehnerfreunde-Party
   Auf der Tanzfläche wartet eine Zahl auf ihren Zehnerfreund. Das Kind holt aus den Gästen den
   passenden dazu (antippen oder ziehen). Das Zehnerfeld zeigt dabei, wie viele noch fehlen.
   Leicht: eine Zahl ergänzen · Mittel: selbst ein Paar finden · Schwer: drei Zahlen machen 10 ·
   Profi: zwei Zahlen machen 100 (Hunderterfeld).
   Mathe-Regel: Punkte, Rechnung und Figuren kommen immer aus derselben Liste (state.platz).
   Eine falsche Wahl zeigt ihr wahres Ergebnis (7 + 2 = 9), nie „= 10“.
   Stimmen-Regel: Es spricht nur Lucas und nur mit seinen Aufnahmen (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const STUFEN = {
    leicht: { ziel: 10, runden: 5, plaetze: 2, frage: "frage_leicht", stimme: "wer-ist-der-zehnerfreund" },
    mittel: { ziel: 10, runden: 6, plaetze: 2, frage: "frage_mittel", stimme: "finde-zwei-zehnerfreunde" },
    schwer: { ziel: 10, runden: 5, plaetze: 3, frage: "frage_schwer", stimme: "drei-freunde-machen-zehn" },
    profi: { ziel: 100, runden: 5, plaetze: 2, frage: "frage_profi", stimme: "finde-den-hunderterfreund" }
  };
  // platz[i] = { n, gast, box }: gast ist null bei der Zahl, die von Anfang an auf der Tanzfläche steht
  const state = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], platz: [], gaeste: [], hilfe: true, phase: "aus", lauf: 0, gefunden: [] };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }
  function stufe() { return STUFEN[state.stufe]; }
  function summe() { return state.platz.reduce(function (s, p) { return s + (p.n || 0); }, 0); }
  function voll() { return state.platz.every(function (p) { return p.n; }); }

  /* ---------- Aufgaben ---------- */
  function macheAufgaben(name) {
    if (name === "leicht") {
      // Jedes der fünf Paare kommt einmal vor
      return S.mische([1, 2, 3, 4, 5]).map(function (k) {
        const a = Math.random() < .5 ? k : 10 - k, b = 10 - a;
        const andere = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x !== b && Math.abs(x - b) <= 3; }));
        return { fest: a, gaeste: S.mische([b, andere[0], andere[1]]) };
      });
    }
    if (name === "schwer") {
      return S.mische([1, 2, 3, 4, 5, 6, 7]).slice(0, 5).map(function (a) {
        const b = S.zufall(1, 9 - a), c = 10 - a - b;
        const andere = S.mische([1, 2, 3, 4, 5, 6, 7, 8].filter(function (x) { return x !== b && x !== c; }));
        return { fest: a, gaeste: S.mische([b, c, andere[0], andere[1], andere[2]]) };
      });
    }
    if (name === "profi") {
      // zuerst zwei Aufgaben mit ganzen Zehnern, dann mit Fünfern, dann mit Einern
      const zehner = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2).map(function (z) { return z * 10; });
      const fuenfer = S.zufall(1, 8) * 10 + 5;
      const einer = [S.mische([1, 2, 3, 4]).pop(), S.mische([5, 6, 7, 8]).pop()].map(function (z) {
        return z * 10 + S.mische([1, 2, 3, 4, 6, 7, 8, 9]).pop();
      });
      return zehner.concat(fuenfer, S.mische(einer)).map(function (a) {
        const b = 100 - a;
        // b + 10 ist der typische Fehler (37 + 73): Zehner und Einer einzeln ergänzt
        const nah = [b + 10, b - 10].concat(a % 10 && a % 5 ? [b + 1, b - 1] : [b + 20, b - 20])
          .filter(function (x) { return x >= 10 && x <= 99; });
        const erste = nah.indexOf(b + 10) >= 0 ? [b + 10] : [];
        const rest = S.mische(nah.filter(function (x) { return erste.indexOf(x) < 0; }));
        return { fest: a, gaeste: S.mische([b].concat(erste, rest).slice(0, 3)) };
      });
    }
    return [];   // mittel: die Gäste werden laufend ergänzt (neuesPaar)
  }
  let paarZaehler = {};
  // Nächstes Paar für „Mittel“: ein bisher seltenes, das gerade nicht im Raum ist
  function neuesPaar(da) {
    const frei = S.mische([1, 2, 3, 4, 5].filter(function (k) { return da.indexOf(k) < 0 && da.indexOf(10 - k) < 0; }));
    frei.sort(function (a, b) { return (paarZaehler[a] || 0) - (paarZaehler[b] || 0); });
    const k = frei[0]; paarZaehler[k] = (paarZaehler[k] || 0) + 1;
    return S.mische([k, 10 - k]);
  }

  /* ---------- Texte und Stimme ---------- */
  function txt(k, w) { return K.t("spiele.zehnerfreunde." + k, w); }
  function Wort(n) { const w = K.t("zahlwoerter")[n]; return w ? w.charAt(0).toUpperCase() + w.slice(1) : String(n); }
  function sprich(text, namen) {
    const d = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function blase(text) { $("auftrag-text").textContent = text; }
  function frageText() {
    const a = state.platz[0].n;
    return txt(stufe().frage, { zahl: state.stufe === "leicht" ? Wort(a) : a });
  }
  // Solange die Frage nicht aufgenommen ist, nennt Lucas die Zahl, die auf ihren Freund wartet
  function sprichFrage() {
    const name = stufe().stimme, a = state.platz[0];
    if (K.hatStimme("stimmen/lucas-" + name + ".mp3")) return sprich(frageText(), [name]);
    return a.n && !a.gast ? sageZahl(a.n) : Promise.resolve();
  }
  function sageZahl(n) { return n <= 10 ? sprich(Wort(n) + "!", ["zahl-" + n]) : Promise.resolve(); }

  /* ---------- Zehnerfeld und Rechnung ---------- */
  function farbe(n) { return K.ZAHLFARBEN[Number(String(n)[0])]; }   // zweistellig: Farbe der ersten Figur
  function leeresFeld() {
    const f = $("feld"); f.innerHTML = ""; $("ueber").innerHTML = "";
    f.classList.toggle("hundert", stufe().ziel === 100); $("ueber").classList.toggle("hundert", stufe().ziel === 100);
    $("tafel").classList.remove("voll", "fehlt");
    for (let i = 0; i < stufe().ziel; i++) f.appendChild(document.createElement("i"));
    state.punkte = 0;
  }
  // Legt n Punkte dazu, einen nach dem anderen. Was nicht mehr passt, landet unter dem Feld.
  async function legePunkte(n, teil, schnell) {
    const lauf = state.lauf, ziel = stufe().ziel, takt = ziel === 100 ? 14 : 130;
    for (let i = 0; i < n; i++) {
      if (lauf !== state.lauf) return;
      const nr = state.punkte++;
      let p = $("feld").children[nr];
      if (!p) { p = document.createElement("i"); p.className = "zuviel"; $("ueber").appendChild(p); }
      p.classList.add("da"); if (teil % 2) p.classList.add("ring");
      p.style.setProperty("--f", farbe(state.platz[teil].n));
      if (!schnell) {
        if (ziel === 10 && nr < 10) K.spiele("zaehl-ding-" + (nr + 1) + ".mp3");
        if (ziel === 100 && nr < 100 && (nr + 1) % 10 === 0) K.spiele("zaehl-ding-" + (nr + 1) / 10 + ".mp3");
        await warte(takt);
      }
    }
  }
  function zeigeRechnung() {
    const r = $("rechnung"); r.innerHTML = "";
    function teil(text, cls, f) { const s = document.createElement("span"); s.className = cls; s.textContent = text; if (f) s.style.color = f; r.appendChild(s); }
    state.platz.forEach(function (p, i) {
      if (i) teil("+", "op");
      if (p.n) teil(p.n, "z", farbe(p.n)); else teil("?", "frage");
    });
    teil("=", "op");
    // Sind alle Plätze besetzt, steht hier das wahre Ergebnis, sonst das Ziel
    teil(voll() ? summe() : stufe().ziel, "z ziel");
  }

  /* ---------- Tanzfläche ---------- */
  function bauePlaetze(fest) {
    const box = $("plaetze"); box.innerHTML = ""; box.className = "plaetze" + (stufe().ziel === 100 ? " zweier" : "") + (stufe().plaetze === 3 ? " drei" : "");
    state.platz = [];
    for (let i = 0; i < stufe().plaetze; i++) {
      const b = document.createElement("div"); b.className = "platz";
      const p = { n: null, gast: null, box: b };
      b.addEventListener("click", function () { zurueckSchicken(p); });
      box.appendChild(b); state.platz.push(p);
    }
    if (fest) { besetze(state.platz[0], fest, null); state.platz[0].box.classList.add("kommt"); }
  }
  function besetze(p, n, gast) {
    p.n = n; p.gast = gast; p.box.classList.add("besetzt");
    const fig = document.createElement("div"); fig.className = "figur"; S.zahlBild(n, fig);
    fig.setAttribute("role", "img"); fig.setAttribute("aria-label", Wort(n));
    p.box.innerHTML = ""; p.box.appendChild(fig);
    return fig;
  }
  function raeume(p) { p.n = null; p.gast = null; p.box.innerHTML = ""; p.box.className = "platz"; }
  // Lässt ein Element von der alten Stelle an seine neue laufen
  function laufe(el, von, ms) {
    const r = el.getBoundingClientRect(); if (!r.width || !el.animate) return Promise.resolve();
    const dx = von.left + von.width / 2 - r.left - r.width / 2, dy = von.top + von.height / 2 - r.top - r.height / 2, g = von.height / r.height;
    const a = el.animate([
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + g + ")" },
      { transform: "translate(" + dx * .5 + "px," + (dy * .5 - 40) + "px) scale(" + (g + 1) / 2 + ") rotate(6deg)", offset: .5 },
      { transform: "none" }], { duration: ms || 480, easing: "ease-in-out" });
    return new Promise(function (f) { a.onfinish = a.oncancel = f; setTimeout(f, (ms || 480) + 200); });
  }

  /* ---------- Gäste ---------- */
  function macheGast(n, i) {
    const b = document.createElement("button"); b.className = "gast"; b.dataset.zahl = n;
    b.setAttribute("aria-label", Wort(n)); S.zahlBild(n, b);
    b.style.animationDelay = (i || 0) * .12 + "s";
    const g = { n: n, el: b, aus: false };
    b.addEventListener("pointerdown", function (e) { greife(e, g); });
    b.addEventListener("click", function (e) { if (e.detail === 0) waehle(g); });   // Tastatur
    return g;
  }
  function baueGaeste(zahlen) {
    const box = $("gaeste"); box.innerHTML = ""; box.dataset.anzahl = zahlen.length;
    state.gaeste = zahlen.map(macheGast);
    state.gaeste.forEach(function (g) { box.appendChild(g.el); });
  }
  let zug = null;
  function greife(e, g) {
    if (state.phase !== "wahl" || zug || g.aus || (e.button && e.button !== 0)) return;
    e.preventDefault(); zeigerWeg();
    zug = { g: g, id: e.pointerId, x: e.clientX, y: e.clientY, weit: false, lauf: state.lauf };
    window.addEventListener("pointermove", ziehe);
    window.addEventListener("pointerup", lasseLos);
    window.addEventListener("pointercancel", lasseLos);
  }
  function ziehe(e) {
    if (!zug || e.pointerId !== zug.id) return;
    const dx = e.clientX - zug.x, dy = e.clientY - zug.y;
    if (!zug.weit && Math.hypot(dx, dy) > 12) { zug.weit = true; zug.g.el.classList.add("zieht"); }
    if (zug.weit) {
      zug.g.el.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.12)";
      $("buehne").classList.toggle("offen", ueberBuehne(e.clientX, e.clientY));
    }
  }
  function lasseLos(e) {
    if (!zug || e.pointerId !== zug.id) return;
    window.removeEventListener("pointermove", ziehe);
    window.removeEventListener("pointerup", lasseLos);
    window.removeEventListener("pointercancel", lasseLos);
    const z = zug, el = z.g.el; zug = null;
    const von = el.getBoundingClientRect();
    el.classList.remove("zieht"); el.style.transform = ""; $("buehne").classList.remove("offen");
    if (z.lauf !== state.lauf) return;
    if (e.type === "pointerup" && (!z.weit || ueberBuehne(e.clientX, e.clientY))) waehle(z.g, von);
    else if (z.weit) laufe(el, von, 300);
  }
  function ueberBuehne(x, y) {
    const r = $("buehne").getBoundingClientRect();
    return x > r.left - 20 && x < r.right + 20 && y > r.top - 20 && y < r.bottom + 10;
  }

  async function waehle(g, von) {
    if (state.phase !== "wahl" || g.aus) return;
    const nr = state.platz.findIndex(function (p) { return !p.n; });
    if (nr < 0) return;
    zeigerWeg(); clearTimeout(tippTimer);
    const lauf = state.lauf, p = state.platz[nr];
    von = von || g.el.getBoundingClientRect();
    g.aus = true; g.el.classList.add("weg");
    const fig = besetze(p, g.n, g);
    state.phase = "warten";
    K.spiele("huepf.mp3");
    await laufe(fig, von);
    if (lauf !== state.lauf) return;
    if (!voll()) {
      zeigeRechnung();
      if (state.hilfe) await legePunkte(g.n, nr); else sageZahl(g.n);
      if (lauf !== state.lauf) return;
      state.phase = "wahl"; tippSpaeter();
      return;
    }
    // Alle Plätze besetzt: jetzt zählt das Feld vor
    if (!state.hilfe) for (let i = 0; i < nr; i++) await legePunkte(state.platz[i].n, i);
    await legePunkte(g.n, nr);
    if (lauf !== state.lauf) return;
    zeigeRechnung();
    await warte(250);
    if (lauf !== state.lauf) return;
    if (summe() === stufe().ziel) richtig(); else falsch();
  }
  // Einen Gast von der Tanzfläche wieder zurückschicken (solange noch ein Platz frei ist)
  function zurueckSchicken(p) {
    if (state.phase !== "wahl" || !p.gast) return;
    heim(p);
    const rest = state.platz.filter(function (q) { return q.n; }).map(function (q) { return { n: q.n, gast: q.gast }; });
    state.platz.forEach(function (q) { if (q.gast) raeume(q); });
    rest.filter(function (q) { return q.gast; }).forEach(function (q) { besetze(state.platz.find(function (x) { return !x.n; }), q.n, q.gast); });
    neuZeichnen();
  }
  function heim(p) {
    const g = p.gast, von = p.box.getBoundingClientRect();
    raeume(p); g.aus = false; g.el.classList.remove("weg"); g.el.style.animation = "none";
    laufe(g.el, von, 420);
  }
  function neuZeichnen() {
    leeresFeld();
    if (state.hilfe) state.platz.forEach(function (p, i) { if (p.n) legePunkte(p.n, i, true); });
    zeigeRechnung();
  }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    timer.forEach(clearTimeout); timer = []; clearTimeout(tippTimer);
    const lauf = ++state.lauf, a = state.aufgaben[state.runde];
    $("zehn").className = "zehn"; $("buehne").classList.remove("feiert");
    state.hilfe = state.stufe !== "mittel";
    bauePlaetze(a && a.fest);
    if (a) baueGaeste(a.gaeste);
    else if (!state.runde) {
      paarZaehler = {};
      const da = []; for (let i = 0; i < 3; i++) da.push.apply(da, neuesPaar(da));
      baueGaeste(S.mische(da));
    } else {
      // Mittel: Für das Paar, das jetzt tanzt, kommen zwei neue Gäste
      const neu = neuesPaar(state.gaeste.filter(function (g) { return !g.aus; }).map(function (g) { return g.n; }));
      state.gaeste = state.gaeste.map(function (g) {
        if (!g.aus) return g;
        const n = macheGast(neu.pop()); g.el.replaceWith(n.el); return n;
      });
    }
    leeresFeld(); zeigeRechnung(); blase(frageText());
    state.phase = "wahl";
    if (a) {
      state.phase = "warten";
      await K.spiele("uebergang.mp3").then(null, function () {});
      if (lauf !== state.lauf) return;
      sprichFrage();
      await legePunkte(a.fest, 0);
      if (lauf !== state.lauf) return;
      state.phase = "wahl";
    } else sprichFrage();
    if (state.runde === 0 && state.stufe === "leicht") zeigeZeiger();
    tippSpaeter();
  }
  // Wer lange überlegt, sieht die leeren Felder blinken
  let tippTimer = null;
  function tippSpaeter() {
    clearTimeout(tippTimer); const lauf = state.lauf;
    tippTimer = setTimeout(function () { if (lauf === state.lauf && state.phase === "wahl") $("tafel").classList.add("fehlt"); }, 9000);
  }
  // Allererste Aufgabe: Eine Hand zeigt einmal vor, wie das Spiel geht
  let zeigerAnim = null;
  function zeigeZeiger() {
    const g = state.gaeste.find(function (x) { return x.n + state.platz[0].n === 10; }), z = $("zeiger");
    if (!g || !z.animate) return;
    const a = g.el.getBoundingClientRect(), b = state.platz[1].box.getBoundingClientRect();
    function an(r, s) { return "translate(" + (r.left + r.width / 2 - 20) + "px," + (r.top + r.height / 2) + "px) scale(" + s + ")"; }
    zeigerAnim = z.animate([
      { transform: an(a, 1.2), opacity: 0 }, { transform: an(a, 1.2), opacity: 1, offset: .15 }, { transform: an(a, .9), opacity: 1, offset: .3 },
      { transform: an(b, .9), opacity: 1, offset: .75 }, { transform: an(b, 1.2), opacity: 0 }], { duration: 2200, iterations: 3, easing: "ease-in-out" });
  }
  function zeigerWeg() { if (zeigerAnim) { zeigerAnim.cancel(); zeigerAnim = null; } }

  async function falsch() {
    state.phase = "warten"; state.fehler++;
    const lauf = state.lauf, s = summe(), ziel = stufe().ziel, d = Math.abs(ziel - s), wenig = s < ziel;
    $("tafel").classList.toggle("fehlt", wenig);
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    blase(txt((wenig ? "zu_wenig" : "zu_viel") + (d === 1 ? "_1" : ""), { n: d }));
    await warte(1300);
    if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da");
    await Promise.all([warte(2200), Promise.race([sprich($("auftrag-text").textContent, [wenig ? "zu-wenig" : "zu-viel"]), warte(5000)])]);
    if (lauf !== state.lauf) return;
    state.platz.forEach(function (p) {
      if (!p.gast) return;
      const g = p.gast; heim(p);
      if (stufe().plaetze === 2 && state.stufe !== "mittel") { g.aus = true; g.el.classList.add("falsch"); }
    });
    state.hilfe = true;               // ab jetzt hilft das Zehnerfeld auch bei „Mittel“
    neuZeichnen(); blase(frageText());
    await warte(450);
    if (lauf !== state.lauf) return;
    state.phase = "wahl"; tippSpaeter();
  }

  async function richtig() {
    state.phase = "warten";
    const lauf = state.lauf, zahlen = state.platz.map(function (p) { return p.n; }), ziel = stufe().ziel;
    state.gefunden.push(zahlen);
    $("tafel").classList.remove("fehlt"); $("tafel").classList.add("voll");
    $("plaetze").classList.add("nah");
    const highFive = ziel === 10 && zahlen.length === 2;
    // Der rechte Freund hebt die linke Hand, damit sich die Hände treffen
    if (highFive) state.platz[1].box.querySelector("img").src = K.BASIS + "bilder/figuren/zahl-" + zahlen[1] + "-klatsch.png";
    await warte(450);
    for (let i = 0; i < 2; i++) {            // zweimal abklatschen
      if (lauf !== state.lauf) return;
      klatsche(highFive); await warte(520);
    }
    if (lauf !== state.lauf) return;
    const z = $("zehn"); z.innerHTML = "<b>" + ziel + "</b><span>" + txt(ziel === 10 ? "zehn" : "hundert") + "</span>";
    z.classList.add("da"); $("buehne").classList.add("feiert"); $("erzaehler").classList.add("huepft");
    const laterne = $("lichterkette").children[state.runde]; if (laterne) laterne.classList.add("an");
    $("spiel").style.setProperty("--hell", (state.runde + 1) / stufe().runden);
    S.konfetti(); S.sterne(); K.spiele("jingle-zehn.mp3");
    timer.push(setTimeout(S.konfetti, 600));
    blase(zahlen.join(" + ") + " = " + ziel);
    let namen = ["juhu", "ja-richtig"];
    if (ziel === 10) {
      namen = ["zahl-10"];
      zahlen.forEach(function (n, i) { if (i) namen.push("plus"); namen.push("wort-" + n); });
      namen.push("ist", "wort-10");
    }
    await Promise.all([warte(3400), Promise.race([sprich($("auftrag-text").textContent, namen), warte(8000)])]);
    if (lauf !== state.lauf) return;
    $("erzaehler").classList.remove("huepft");
    state.runde++;
    if (state.runde >= stufe().runden) ende(); else neueRunde();
  }
  function klatsche(highFive) {
    K.spiele("patsch.mp3");
    const m = (state.platz.length - 1) / 2;
    state.platz.forEach(function (p, i) {
      const f = p.box.firstChild, w = (m - i) * 5; if (!f || !f.animate) return;
      f.animate([{ transform: "translateX(" + -w * 2 + "%) rotate(" + -w * .8 + "deg)" }, { transform: "translate(" + w * .3 + "%,-8%)", offset: .3 }, { transform: "none" }], { duration: 480, easing: "ease-out" });
    });
    // Funke genau dort, wo sich die Hände treffen
    const funke = document.createElement("div"); funke.className = "funke"; funke.innerHTML = S.STERN_SVG;
    const r = state.platz[0].box.getBoundingClientRect(), b = $("plaetze").getBoundingClientRect();
    funke.style.left = (highFive ? r.right - b.left : b.width / 2) + "px"; funke.style.top = r.top - b.top + r.height * (highFive ? .18 : 0) + "px";
    $("plaetze").appendChild(funke); setTimeout(function () { funke.remove(); }, 500);
  }

  /* ---------- Start und Ende ---------- */
  function starte(name) {
    state.stufe = name; state.runde = 0; state.fehler = 0; state.gefunden = [];
    state.aufgaben = macheAufgaben(name);
    const kette = $("lichterkette"); kette.innerHTML = "";
    for (let i = 0; i < stufe().runden; i++) {
      const l = document.createElement("i"); l.style.setProperty("--f", K.ZAHLFARBEN[(i * 3 + 1) % 10]); kette.appendChild(l);
    }
    $("spiel").style.setProperty("--hell", 0);
    S.zeige("spiel");
    neueRunde();
  }
  function aufraeumen() {
    state.lauf++; state.phase = "aus";
    timer.forEach(clearTimeout); timer = []; clearTimeout(tippTimer); zeigerWeg();
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft");
  }
  function verlassen() { aufraeumen(); K.sprich("", []); S.zeige("start"); }
  function ende() {
    aufraeumen();
    S.zeige("ende");
    // Alle Freunde, die sich gefunden haben, tanzen zusammen
    const tanz = $("tanz"); tanz.innerHTML = ""; let nr = 0;
    state.gefunden.forEach(function (zahlen) {
      const g = document.createElement("div"); g.className = "gruppe"; g.style.animationDelay = -(nr * .23) + "s";
      zahlen.forEach(function (n, i) {
        const f = document.createElement("div"); f.className = "figur"; S.zahlBild(n, f);
        if (i === 1 && zahlen.length === 2 && n < 10) f.firstChild.src = K.BASIS + "bilder/figuren/zahl-" + n + "-klatsch.png";
        g.appendChild(f);
      });
      tanz.appendChild(g); nr++;
    });
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("zehnerfreunde", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("zehnerfreunde");
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    const lauf = state.lauf;
    setTimeout(function () { if (lauf === state.lauf) sprich(txt("geschafft"), ["schritt-fuer-schritt"]); }, 1500);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    for (let i = 0; i < 40; i++) {
      const k = document.createElement("i"); k.style.setProperty("--f", K.ZAHLFARBEN[(i * 3 + Math.floor(i / 8)) % 10]);
      k.style.animationDelay = (i % 5) * .13 + "s"; $("boden").appendChild(k);
    }
    K.vorladen(["zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "zaehl-ding-3.mp3", "zaehl-ding-10.mp3", "patsch.mp3", "huepf.mp3", "jingle-zehn.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    for (let n = 1; n <= 9; n++) new Image().src = K.BASIS + "bilder/figuren/zahl-" + n + "-klatsch.png";
    S.zeigeStufenSterne("zehnerfreunde");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("sprechblase").addEventListener("click", function () { if (state.phase === "wahl") sprichFrage(); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
  });

  // Nur für Tests
  window.__zehner = { macheAufgaben: macheAufgaben, state: state, summe: summe };
})();
