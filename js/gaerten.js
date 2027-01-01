/* Spiel: Einmaleins-Gärten
   Malnehmen: Im Garten der Vier stehen immer 4 Pflanzen in einer Reihe. Das Kind pflanzt k Reihen
   mit höchstens drei Samentüten (1, 2, 5 oder 10 Reihen). So entsteht 6 · 4 aus 5 · 4 + 1 · 4
   und 9 · 4 aus 10 · 4 − 1 · 4 (die überzählige Reihe frisst Ziggy).
   Teilen: Die Ernte wird gerecht auf Körbe verteilt, was übrig bleibt, frisst Ziggy (Rest).
   Mathe-Regel: Im Beet stehen immer genau so viele Pflanzen wie gepflanzte Reihen · Reihenlänge;
   Ernte + Körbe sind immer genau a. Ein kleines Beet zeigt 10, ein großes Beet 100 einzelne Pflanzen.
   Stimmen-Regel: Lucas spricht nur mit seinen eigenen Aufnahmen. Fehlt ein Teil eines Satzes,
   steht der Satz in der Sprechblase und Lucas bleibt still. Falsche Zahlen werden nie gesprochen. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 5, MAX_TUETEN = 3, PAKETE = [1, 2, 5, 10];
  // Lieblingsobst jeder Zahl (wie in „Obst sammeln“)
  const LIEBLING = ["orange", "birne", "pflaume", "apfel", "erdbeere", "pflaume", "kirsche", "birne", "orange", "kirsche"];
  const FARBE = { apfel: "#e8413c", birne: "#c4e04e", pflaume: "#8a4cc2", erdbeere: "#ff5d6c", orange: "#f7932b", kirsche: "#c9182f" };
  const TOENE = ["#ffe58a", "#ffc3a0", "#b9e4ff", "#d9c8ff"];     // je Samentüte eine Farbe: Beet und Schild passen zusammen
  const T = function (k, w) { return K.t("spiele.gaerten." + k, w); };
  const state = { stufe: "mal", runde: 0, fehler: 0, fehlerRunde: 0, aufgaben: [], a: null, phase: "aus", lauf: 0,
    teile: [], reihen: 0, inKorb: 0, rest: 0, tueten: 0, gruppen: [], ziffern: [], aktiv: 0 };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }
  function neu(tag, cls, inhalt) { const e = document.createElement(tag); if (cls) e.className = cls; if (inhalt != null) e.innerHTML = inhalt; return e; }
  function teilt() { return state.stufe === "teilen" || state.stufe === "rest"; }

  /* ---------- Aufgaben ----------
     Malnehmen: k Reihen, n je Reihe, wert = was eine Stelle im Beet zählt (1, 10 oder 100)
     Teilen: a Früchte auf b Körbe, q in jedem Korb, r bleiben übrig */
  function macheAufgaben(stufe) {
    const zf = S.zufall, wahl = function (l) { return l[zf(0, l.length - 1)]; };
    const verschieden = function (bauer) {        // keine Reihenlänge (Korbzahl) zweimal hintereinander und keine Aufgabe doppelt
      const l = [];
      bauer.forEach(function (f) {
        for (let i = 0; ; i++) {
          const x = f(), vor = l[l.length - 1];
          const doppelt = l.some(function (y) { return x.k === y.k && x.n === y.n && x.wert === y.wert && x.b === y.b && x.q === y.q; });
          if (!doppelt && (i > 60 || !vor || (x.n || x.b) !== (vor.n || vor.b))) { l.push(x); return; }
        }
      });
      return l;
    };
    const mal = function (ks, ns, wert) { return function () { return { k: wahl(ks), n: wahl(ns), wert: wert || 1 }; }; };
    const durch = function (bs, qs, mitRest) {
      return function () {
        for (;;) {
          const b = wahl(bs), q = wahl(qs), r = mitRest ? zf(1, b - 1) : 0;
          if (b * q + r <= 60) return { a: b * q + r, b: b, q: q, r: r };
        }
      };
    };
    if (stufe === "doppelt") return [wahl([2, 3]), wahl([4, 5]), wahl([6, 7]), wahl([8, 9]), 10].map(function (n) { return { k: 2, n: n, wert: 1 }; });
    if (stufe === "mal") return verschieden([mal([2, 5], [3, 4, 5, 6]), mal([3, 4], [3, 4, 5, 6, 7]), mal([6], [3, 4, 6, 7, 8]), mal([7, 8], [3, 4, 6, 7, 8]), mal([9], [4, 6, 7, 8, 9])]);
    if (stufe === "gross") return verschieden([mal([2, 3], [2, 3, 4], 10), mal([5, 6], [3, 4, 6, 7], 10), mal([2, 3], [2, 3], 100), mal([7, 8, 9], [3, 4, 6, 7, 8], 10), mal([4, 5], [2], 100)]);
    if (stufe === "teilen") return verschieden([durch([2, 3], [4, 5, 6]), durch([4, 5], [3, 5, 6]), durch([3, 4, 6], [6, 7]), durch([5, 6, 7], [7, 8]), durch([6, 7, 8, 9], [6, 7, 8, 9])]);
    return verschieden([durch([2, 3, 4], [3, 4, 5], true), durch([4, 5], [4, 5, 6], true), durch([3, 4, 5], [6, 7]), durch([6, 7], [5, 6, 7], true), durch([6, 7, 8, 9], [6, 7, 8], true)]);
  }

  /* ---------- Stimme und Texte ---------- */
  function sprich(text, namen) {
    const d = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function stille() { K.sprich("", []); }
  function blase(text) { $("auftrag-text").textContent = text; }
  function zahlName(n) { const w = K.t("zahlwoerter")[n]; return w.charAt(0).toUpperCase() + w.slice(1); }
  function obstName(viele) { return K.t("obst." + state.art + (viele === 1 ? ".einer" : ".viele")); }
  function sageAuftrag() {
    const a = state.a;
    if (state.phase === "antworten") {
      if (teilt()) { const s = T(state.stufe === "rest" ? "frage_rest" : "frage_teilen"); blase(s); return sprich(s, ["wie-viele-in-jedem-korb"]); }
      const plus = state.stufe === "doppelt";
      const s = plus ? T("frage_plus", { n: a.n }) : T("frage_mal", { k: a.k, n: a.n * a.wert });
      blase(s);
      // „Wie viel ist sechs mal vier?“ spricht Lucas, sobald es die Aufnahme „mal“ gibt
      return a.wert === 1 ? sprich(s, ["wie-viel-ist", "wort-" + (plus ? a.n : a.k), plus ? "plus" : "mal", "wort-" + a.n]) : Promise.resolve();
    }
    let s;
    if (state.stufe === "doppelt") s = T("pflanze_gleich");
    else if (teilt()) s = T("verteile", { a: a.a, b: a.b, obst: obstName(a.a) });
    else if (a.wert > 1) s = T("pflanze_gross", { k: a.k, name: zahlName(a.n), n: a.n, wert: a.wert });
    else s = T("pflanze", { k: a.k, name: zahlName(a.n), n: a.n });
    blase(s);
    return sprich(s, [state.stufe === "doppelt" ? "pflanze-gleiche-reihe" : teilt() ? "verteile-gerecht" : "pflanze-reihen"]);
  }

  /* ---------- Bilder ---------- */
  const KEIM = '<svg class="keim" viewBox="0 0 60 60" aria-hidden="true"><ellipse cx="30" cy="50" rx="22" ry="7" fill="#7a4a22"/><path d="M30 50 V28" stroke="#222" stroke-width="7" stroke-linecap="round"/><path d="M30 50 V28" stroke="#4fa83a" stroke-width="3.5" stroke-linecap="round"/><path d="M30 30 C12 32 8 18 10 12 C24 10 31 18 30 30Z M30 30 C48 32 52 18 50 12 C36 10 29 18 30 30Z" fill="#7bd35a" stroke="#222" stroke-width="3" stroke-linejoin="round"/></svg>';
  const BLATT = '<svg class="blatt" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 57 C8 60 1 44 4 34 C16 34 26 42 30 57Z M30 57 C52 60 59 44 56 34 C44 34 34 42 30 57Z" fill="#4fae3c" stroke="#222" stroke-width="3" stroke-linejoin="round"/></svg>';
  // Kleines Beet mit 10 (2 · 5) oder großes Beet mit 100 (10 · 10) einzelnen Pflanzen
  function minibeet(wert) {
    const sp = wert === 10 ? 5 : 10, r = wert === 10 ? 2 : 10, d = wert === 10 ? 20 : 10, w = sp * d + 14, h = r * d + 14;
    let s = '<svg class="mini" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true"><rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="7" fill="#8a5526" stroke="#222" stroke-width="4"/><g class="punkte" stroke="#222" stroke-width="' + (wert === 10 ? 2 : 1) + '">';
    for (let i = 0; i < wert; i++) s += '<circle cx="' + (7 + (i % sp + .5) * d) + '" cy="' + (7 + (Math.floor(i / sp) + .5) * d) + '" r="' + d * .39 + '"/>';
    return s + "</g></svg>";
  }
  function pflanze(wert) {
    const p = neu("span", "pflanze");
    if (wert > 1) p.innerHTML = minibeet(wert);
    else { p.innerHTML = KEIM + BLATT; const o = S.obstBild(state.art); o.classList.add("frucht"); p.appendChild(o); }
    return p;
  }
  // Tütenbild: r Reihen mit je n Punkten, mit einer Lücke nach 5 (Kraft der Fünf)
  function punkteBild(r, n, breite) {      // breite: gleicher Maßstab für mehrere Bilder
    const d = 10, lx = function (i) { return i * d + (i > 4 ? 4 : 0); }, w = lx(n - 1) + d + 6, h = lx(r - 1) + d + 6;
    const vb = breite ? lx(breite - 1) + d + 6 : w;
    let s = '<svg viewBox="' + (w - vb) / 2 + " 0 " + vb + " " + h + '" aria-hidden="true"><rect width="' + w + '" height="' + h + '" rx="4" fill="#8a5526"/>';
    for (let y = 0; y < r; y++) for (let x = 0; x < n; x++) s += state.a.wert > 1 && !teilt() ?      // ein Kästchen = ein Beet mit 10 oder 100
      '<rect x="' + (lx(x) + 4) + '" y="' + (lx(y) + 4.8) + '" width="8" height="6.4" rx="1" stroke="#fff" fill="' + FARBE[state.art] + '"/>' :
      '<circle cx="' + (lx(x) + 8) + '" cy="' + (lx(y) + 8) + '" r="4.1" fill="' + FARBE[state.art] + '"/>';
    return s + "</svg>";
  }
  function figuren(n) { const f = neu("span", "figuren"); f.setAttribute("role", "img"); f.setAttribute("aria-label", n); S.zahlBild(n, f); return f; }
  function zeichen(z) { return neu("b", "zeichen", z); }
  function wiederhole(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* ---------- Größen: alles hängt an wenigen CSS-Werten, damit Drehen einfach bleibt ---------- */
  function masse() {
    const a = state.a; if (!a || state.phase === "aus") return;
    if (!teilt()) {
      const f = $("beet-platz"), g = $("gaertner").offsetWidth, br = a.wert === 10 ? 1.95 : 1, bw = f.clientWidth - g - 34, bh = f.clientHeight - 30;
      const R = state.stufe === "doppelt" ? 2 : a.k + 1, spalten = a.n * br * 1.06 + (a.n > 5 ? .35 : 0) + (a.wert > 1 ? 1.5 : 1.35);
      const c = Math.min(bw / spalten, bh / (R * 1.08 + (R > 5 ? .3 : 0)), innerHeight * .15);
      $("beet").style.setProperty("--c", Math.floor(c * 10) / 10 + "px"); $("beet").style.setProperty("--br", br);
      return;
    }
    const e = $("ernte"), zeilen = Math.ceil(a.a / 10), sp = Math.min(10, a.a);
    const platz = $("teil-platz"), H = platz.clientHeight, neben = H < 270, W = platz.clientWidth * (neben ? .58 : 1);   // flach (Handy quer): Ernte neben den Körben
    platz.classList.toggle("neben", neben);
    let best = 0, spalten = 1;
    // Körbe zuerst: so groß wie möglich, aber die Ernte bekommt rund die Hälfte der Höhe
    for (let s = 1; s <= a.b; s++) {
      const r = Math.ceil(a.b / s), kw = Math.min(W / s - 10, (H * (neben ? 1 : .47) / r - 8) / .62, innerHeight * .34);
      if (kw > best) { best = kw; spalten = s; }
    }
    $("koerbe").style.setProperty("--kw", Math.floor(best) + "px");
    $("koerbe").style.width = spalten * (Math.floor(best) + 10) + "px";
    const eh = neben ? H - 20 : H - Math.ceil(a.b / spalten) * (best * .62 + 8) - 34, ew = neben ? platz.clientWidth - W - 50 : W - 50;
    e.style.setProperty("--t", Math.floor(Math.min(eh / zeilen, ew / (sp + .5), innerHeight * .085)) + "px");
    e.style.setProperty("--sp", sp); e.style.setProperty("--ze", zeilen);
  }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    timer.forEach(clearTimeout); timer = []; raeumeFlieger();
    const lauf = ++state.lauf, a = state.a = state.aufgaben[state.runde], spiel = $("spiel");
    const zahl = teilt() ? a.b : a.n;
    state.fehlerRunde = 0; state.phase = "warten"; state.art = LIEBLING[zahl % 10];
    spiel.className = "bildschirm aktiv" + (teilt() ? " teilt" : "") + " stufe-" + state.stufe;
    spiel.style.backgroundImage = "url(" + K.BASIS + "hintergruende/" + (zahl > 9 ? "dorf" : "haus-" + zahl) + ".jpg)";
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft");
    $("runden").innerHTML = "";
    for (let i = 0; i < RUNDEN; i++) $("runden").appendChild(neu("i", i < state.runde ? "da" : i === state.runde ? "jetzt" : ""));
    $("schild-name").textContent = T("garten", { name: zahlName(zahl) });
    const auf = $("aufgabe"); auf.innerHTML = "";
    if (teilt()) auf.append(figuren(a.a), zeichen(":"), figuren(a.b), zeichen("="));
    else if (state.stufe === "doppelt") auf.append(figuren(a.n), zeichen("+"), figuren(a.n), zeichen("="));
    else auf.append(figuren(a.k), zeichen("·"), figuren(a.n * a.wert), zeichen("="));
    baueErgebnis();
    if (teilt()) baueTeilen(); else baueBeet();
    baueTueten(); masse();
    if (state.stufe === "doppelt") {         // die Zahl pflanzt ihre Reihe vor
      blase(T("vorpflanzen", { name: zahlName(a.n), n: a.n }));
      await warte(700); if (lauf !== state.lauf) return;
      await pflanzeReihe(0, 0); if (lauf !== state.lauf) return;
      state.teile = [1]; await warte(500); if (lauf !== state.lauf) return;
    } else { K.spiele("huepf.mp3"); wiederhole($("gaertner"), "huepf"); await warte(350); if (lauf !== state.lauf) return; }
    state.phase = "bauen"; sageAuftrag();
  }

  /* ---------- Samentüten ---------- */
  function baueTueten() {
    const a = state.a, box = $("tueten"); box.innerHTML = "";
    const platz = function (el, wert, name, aktion) {
      const b = neu("button", "tuete"); b.append(el); b.dataset.wert = wert;
      if (name) b.append(neu("span", "", name)); else b.setAttribute("aria-label", wert);
      b.addEventListener("click", function () { aktion(wert, b); }); box.appendChild(b);
    };
    if (state.stufe === "doppelt") {
      const n = a.n, w = n >= 10 ? [8, 9, 10] : n === 2 ? [1, 2, 3] : [n - 1, n, n + 1];
      S.mische(w).forEach(function (m) { platz(neu("i", "bild", punkteBild(1, m, Math.max.apply(null, w))), m, "", waehleReihe); });
      return;
    }
    PAKETE.forEach(function (p) {
      if (teilt()) { const i = neu("i", "bild korbbild"); i.appendChild(miniKorb(p)); platz(i, p, T("je", { n: p }), verteile); }
      else platz(neu("i", "bild", punkteBild(p, a.n)), p, p + " · " + a.n * a.wert, saee);
    });
    const v = neu("div", "vorrat"); for (let i = 0; i < MAX_TUETEN; i++) v.appendChild(neu("i"));
    box.appendChild(v); zeigeVorrat();
  }
  function zeigeVorrat() { document.querySelectorAll("#tueten .vorrat i").forEach(function (p, i) { p.classList.toggle("weg", i < state.tueten); }); }
  function passtNicht(b, text) { K.spiele("patsch.mp3"); wiederhole(b, "nein"); blase(text); }

  /* ---------- Malnehmen: pflanzen ---------- */
  function baueBeet() {
    const a = state.a, beet = $("beet");
    state.teile = []; state.reihen = 0; state.tueten = 0; beet.innerHTML = ""; beet.className = "beet"; beet.style.setProperty("--obst", FARBE[state.art]);
    for (let y = 0; y < a.k; y++) beet.appendChild(leereReihe());
    const g = $("gaertner"); g.innerHTML = ""; g.appendChild(figuren(a.n));
    $("teile").innerHTML = "";
  }
  function leereReihe() {
    const r = neu("div", "reihe leer");
    for (let x = 0; x < state.a.n; x++) r.appendChild(neu("span", "loch"));
    r.appendChild(neu("span", "summe"));
    return r;
  }
  // Setzt in Reihe y die Pflanzen ein, eine nach der anderen
  async function pflanzeReihe(y, ton, anzahl) {
    const beet = $("beet"), a = state.a, n = anzahl || a.n;
    let r = beet.children[y]; if (!r) { r = leereReihe(); r.classList.add("extra"); beet.appendChild(r); }
    r.classList.remove("leer"); r.style.setProperty("--ton", TOENE[ton % TOENE.length]);
    r.querySelectorAll(".loch, .pflanze").forEach(function (l) { l.remove(); });
    const summe = r.querySelector(".summe");
    for (let x = 0; x < n; x++) { const p = pflanze(a.wert); p.style.animationDelay = x * 28 + "ms"; r.insertBefore(p, summe); }
    state.reihen++;
    K.spiele("zaehl-ding-" + Math.min(y + 1, 9) + ".mp3"); wiederhole($("gaertner"), "huepf");
    await warte(state.a.k > 5 ? 190 : 260);
  }
  function malTeil(n) { return Math.abs(n) + " · " + state.a.n * state.a.wert; }
  // Zeigt auf dem Schild, aus welchen leichten Aufgaben das Beet gebaut ist (mit Farben wie im Beet)
  function zeigeTeile(ausgerechnet) {
    const box = $("teile"), a = state.a; box.innerHTML = "";
    const l = teilt() ? state.teile.map(function (n) { return { n: n, text: T("je", { n: n }) }; }) :
      state.teile.map(function (n) { return { n: n, text: ausgerechnet ? String(Math.abs(n) * a.n * a.wert) : malTeil(n) }; });
    if (state.stufe === "doppelt") return;
    l.forEach(function (x, i) {
      if (i) box.appendChild(neu("b", "", x.n < 0 ? "−" : "+"));
      const s = neu("span", "teil" + (ausgerechnet ? " neu" : ""), x.text);
      s.style.background = x.n < 0 ? "#fff" : TOENE[i % TOENE.length]; box.appendChild(s);
    });
  }
  async function saee(p, knopf) {
    if (state.phase !== "bauen") return;
    const a = state.a, da = state.reihen;
    if (da + p > a.k + 1) { passtNicht(knopf, T("zu_gross")); return; }
    state.phase = "warten"; const lauf = state.lauf, ton = state.teile.length;
    state.tueten++; zeigeVorrat(); K.spiele("samen.mp3"); wiederhole(knopf, "streut");
    await warte(300); if (lauf !== state.lauf) return;
    for (let i = 0; i < p; i++) { await pflanzeReihe(da + i, ton); if (lauf !== state.lauf) return; }
    state.teile.push(p); zeigeTeile();
    if (state.reihen === a.k + 1) {           // eine Reihe zu viel: Ziggy frisst sie, das ist erlaubt und schlau (9 · 4 = 10 · 4 − 1 · 4)
      await warte(500); if (lauf !== state.lauf) return;
      blase(T("eine_zu_viel"));
      const r = $("beet").lastElementChild;
      await ziggyFrisst(Array.from(r.querySelectorAll(".pflanze")), lauf); if (lauf !== state.lauf) return;
      r.remove(); state.reihen--; state.teile.push(-1); zeigeTeile();
    }
    if (state.reihen === a.k) { await regen(lauf); return; }
    if (state.tueten >= MAX_TUETEN) { await vonVorn(lauf, T("groessere_tueten")); return; }
    state.phase = "bauen";
    blase(a.k - state.reihen === 1 ? T("noch_eine") : T("noch_reihen", { n: a.k - state.reihen }));
  }
  // Drei Tüten waren nicht genug: Beet wieder leer, kein Fehler
  async function vonVorn(lauf, text) {
    blase(text); K.spiele("uebergang.mp3");
    await warte(1500); if (lauf !== state.lauf) return;
    if (teilt()) baueTeilen(); else baueBeet();
    state.tueten = 0; zeigeVorrat(); masse();
    await warte(900); if (lauf !== state.lauf) return;
    state.phase = "bauen";
  }
  // Verdoppeln: Welche Reihe ist genauso lang?
  async function waehleReihe(m, knopf) {
    if (state.phase !== "bauen") return;
    state.phase = "warten"; const lauf = state.lauf, a = state.a;
    K.spiele("samen.mp3"); wiederhole(knopf, "streut");
    await warte(300); if (lauf !== state.lauf) return;
    await pflanzeReihe(1, 1, m); if (lauf !== state.lauf) return;
    if (m === a.n) { state.teile = [1, 1]; await regen(lauf); return; }
    merkeFehler(); state.reihen--;
    $("beet").classList.add("ungleich");
    await warte(500); if (lauf !== state.lauf) return;
    blase(T(m > a.n ? "zu_lang" : "zu_kurz")); $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    await warte(2000); if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da"); $("beet").classList.remove("ungleich");
    $("beet").children[1].replaceWith(leereReihe());
    sprich(T("nochmal_versuchen"), ["nochmal"]);
    state.phase = "bauen";
  }
  // Die Wolke gießt, aus den Keimen werden Früchte
  async function regen(lauf) {
    const w = $("wolke"), beet = $("beet");
    await warte(250); if (lauf !== state.lauf) return;
    blase(T("regen"));
    w.querySelectorAll("i").forEach(function (t) { t.remove(); });
    for (let i = 0; i < 16; i++) { const t = neu("i"); t.style.left = 12 + i * 5 + "%"; t.style.animationDelay = (i * 7 % 16) * 45 + "ms"; w.appendChild(t); }
    w.style.left = beet.offsetLeft + "px"; w.style.width = beet.offsetWidth + "px";
    wiederhole(w, "zieht"); K.spiele("regen.mp3");
    await warte(1300); if (lauf !== state.lauf) return;
    K.spiele("wachsen.mp3");
    Array.from(beet.children).forEach(function (r, y) { r.style.setProperty("--spaet", y * 70 + "ms"); r.classList.add("reif"); });
    await warte(1000); if (lauf !== state.lauf) return;
    w.classList.remove("zieht"); frage();
  }

  /* ---------- Teilen: verteilen ---------- */
  function korb(art) {
    const k = neu("div", "korb"); k.innerHTML = '<div class="faecher"></div><svg viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="M4 4 H116 L106 36 H14Z" fill="#d99a52" stroke="#222" stroke-width="4" stroke-linejoin="round"/><path d="M10 15 H110 M13 26 H107" stroke="#8a5526" stroke-width="3"/></svg>';
    for (let i = 0; i < 10; i++) k.firstChild.appendChild(neu("i"));
    return k;
  }
  function miniKorb(p) {
    const k = korb(); k.classList.add("mini-korb");
    for (let i = 0; i < p; i++) k.firstChild.children[i].appendChild(S.obstBild(state.art));
    return k;
  }
  function baueTeilen() {
    const a = state.a, e = $("ernte"), ko = $("koerbe");
    state.teile = []; state.tueten = 0; state.inKorb = 0; state.rest = a.a; e.innerHTML = ""; ko.innerHTML = ""; $("teile").innerHTML = "";
    for (let i = 0; i < a.a; i++) { const f = neu("span", "ding"); f.style.animationDelay = i * 12 + "ms"; f.appendChild(S.obstBild(state.art)); e.appendChild(f); }
    for (let i = 0; i < a.b; i++) ko.appendChild(korb());
  }
  function flieg(el, von, nach, ms) {
    const k = el.cloneNode(true); k.className = "ding fliegt"; k.style.cssText = "left:" + von.left + "px;top:" + von.top + "px;width:" + von.width + "px;height:" + von.height + "px";
    document.body.appendChild(k);
    const dx = nach.left + nach.width / 2 - von.left - von.width / 2, dy = nach.top + nach.height / 2 - von.top - von.height / 2, s = nach.width / von.width;
    return k.animate([{ transform: "none" }, { transform: "translate(" + dx / 2 + "px," + (dy / 2 - 40) + "px) scale(1.15)", offset: .5 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }],
      { duration: ms, easing: "ease-in-out" }).finished.catch(function () {}).then(function () { k.remove(); });
  }
  function raeumeFlieger() { document.querySelectorAll("body > .fliegt").forEach(function (f) { f.remove(); }); }
  // p Früchte in jeden Korb, Runde für Runde: jeder Korb bekommt gleich viele
  async function verteile(p, knopf) {
    if (state.phase !== "bauen") return;
    const a = state.a;
    if (p * a.b > state.rest) { passtNicht(knopf, T("reicht_nicht", { b: a.b, n: p, brauch: p * a.b })); return; }
    if (state.inKorb + p > 10) return;
    state.phase = "warten"; const lauf = state.lauf; $("spiel").classList.remove("bereit");
    state.tueten++; zeigeVorrat(); wiederhole(knopf, "streut");
    for (let i = 0; i < p; i++) {
      const fluege = [];
      const fruechte = Array.from($("ernte").children).slice(-a.b);
      const von = fruechte.map(function (f) { return f.getBoundingClientRect(); });
      fruechte.forEach(function (f, j) {
        const fach = $("koerbe").children[j].firstChild.children[state.inKorb];
        fluege.push(flieg(f, von[j], fach.getBoundingClientRect(), 330).then(function () { if (lauf === state.lauf) fach.appendChild(f.firstChild); }));
        f.style.visibility = "hidden";
      });
      await Promise.all(fluege); if (lauf !== state.lauf) return;
      fruechte.forEach(function (f) { f.remove(); });
      state.inKorb++; state.rest -= a.b;
      K.spiele("zaehl-ding-" + Math.min(state.inKorb, 9) + ".mp3");
      document.querySelectorAll("#koerbe .korb").forEach(function (k) { wiederhole(k, "wippt"); });
      await warte(110); if (lauf !== state.lauf) return;
    }
    state.teile.push(p); zeigeTeile();
    if (state.rest === 0) { await warte(500); if (lauf === state.lauf) frage(); return; }
    if (state.tueten >= MAX_TUETEN && state.rest >= a.b) { await vonVorn(lauf, T("mehr_auf_einmal")); return; }
    state.phase = "bauen"; $("spiel").classList.add("bereit");
    blase(T("geht_noch", { n: state.rest }));
  }
  function verteiltFertig() {
    if (state.inKorb === 0) { sageAuftrag(); K.spiele("huepf.mp3"); return; }
    if (state.rest >= state.a.b) { blase(T("noch_eine_runde")); K.spiele("patsch.mp3"); wiederhole($("ernte"), "nein"); return; }
    frage();
  }

  /* ---------- Ziggy frisst, was übrig ist ---------- */
  async function ziggyFrisst(liste, lauf) {
    $("ziggy-blase").textContent = T("ups_lecker"); $("ziggy").classList.add("da"); K.spiele("ziggy-kichern.mp3");
    await warte(750); if (lauf !== state.lauf) return;
    const maul = $("ziggy").querySelector("img").getBoundingClientRect(), ziel = { left: maul.left + maul.width * .45, top: maul.top + maul.height * .3, width: 16, height: 16 };
    const takt = Math.max(150, Math.min(420, 1700 / liste.length));
    for (const f of liste) {
      const r = f.getBoundingClientRect(); flieg(f, r, ziel, 260); f.style.visibility = "hidden";
      timer.push(setTimeout(function () { K.spiele("mampf.mp3"); wiederhole($("ziggy"), "kaut"); }, 240));
      await warte(takt); if (lauf !== state.lauf) return;
    }
    await warte(500); if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da"); $("ziggy-blase").textContent = T("ups");
  }

  /* ---------- Ergebnis schreiben ---------- */
  function loesungen() {
    const a = state.a;
    return !teilt() ? [a.k * a.n * a.wert] : state.stufe === "rest" ? [a.q, a.r] : [a.q];
  }
  function baueErgebnis() {
    const box = $("ergebnis"); box.innerHTML = ""; state.gruppen = loesungen(); state.ziffern = [];
    let nr = 0;
    state.gruppen.forEach(function (zahl, g) {
      if (g) box.appendChild(neu("b", "rest-wort", T("rest_wort")));
      const s = neu("span", "gruppe"); s.dataset.gruppe = g;
      String(zahl).split("").forEach(function () {
        const i = nr++, b = neu("button", "platz"); b.setAttribute("aria-label", T("platz"));
        state.ziffern.push(null);
        b.addEventListener("click", function () { if (state.phase === "antworten") { state.ziffern[i] = null; state.aktiv = i; zeigeZiffern(); } });
        s.appendChild(b);
      });
      box.appendChild(s);
    });
    state.aktiv = 0; zeigeZiffern();
  }
  function gruppenZiffern(g) {
    let von = 0; for (let i = 0; i < g; i++) von += String(state.gruppen[i]).length;
    return { von: von, z: state.ziffern.slice(von, von + String(state.gruppen[g]).length) };
  }
  function voll() { return state.ziffern.every(function (z) { return z != null; }); }
  function zeigeZiffern() {
    const dran = state.phase === "antworten", ist = voll();
    document.querySelectorAll("#ergebnis .gruppe").forEach(function (s, g) {
      const x = gruppenZiffern(g), ganz = x.z.every(function (z) { return z != null; }) && (x.z.length === 1 || x.z[0]);
      const bilder = ganz ? S.figurBilder(Number(x.z.join(""))) : null;       // erst die ganze Zahl entscheidet über den Stern
      Array.from(s.children).forEach(function (b, i) {
        const z = x.z[i];
        b.innerHTML = z == null ? (dran ? "?" : "") : '<img src="' + (bilder ? bilder[i] : S.figurBilder(z)[0]) + '" alt="' + z + '">';
        b.classList.toggle("aktiv", dran && !ist && x.von + i === state.aktiv);
      });
    });
    $("spiel").classList.toggle("bereit", dran && ist);
  }
  function frage() {
    state.phase = "antworten"; $("spiel").classList.add("schreibt"); $("spiel").classList.remove("bereit");
    zeigeTeile(); zeigeZiffern(); masse(); K.spiele("huepf.mp3"); sageAuftrag();
  }
  function tippe(z) {
    if (state.phase !== "antworten") return;
    K.spiele("huepf.mp3");
    if (voll()) { wiederhole($("fertig"), "pop"); return; }
    state.ziffern[state.aktiv] = z;
    const n = state.ziffern.length;
    for (let i = 0; i < n && state.ziffern[state.aktiv] != null; i++) state.aktiv = (state.aktiv + 1) % n;
    zeigeZiffern();
  }
  function fertig() {
    if (state.phase === "bauen" && teilt()) { verteiltFertig(); return; }
    if (state.phase !== "antworten") return;
    if (!voll()) { sageAuftrag(); return; }
    const falsch = state.gruppen.filter(function (zahl, g) { return Number(gruppenZiffern(g).z.join("")) !== zahl; });
    if (falsch.length) falscheAntwort(); else richtig();
  }
  function merkeFehler() { if (!state.fehlerRunde) state.fehler++; state.fehlerRunde++; }    // höchstens ein Stern je Aufgabe

  /* Hilfe nach einer falschen Antwort: erst die leichten Aufgaben ausgerechnet, dann die Reihen mitgezählt.
     Die Lösung selbst wird nie verraten. */
  function hilfe() {
    const a = state.a;
    if (teilt()) {
      const falschQ = Number(gruppenZiffern(0).z.join("")) !== a.q;
      wiederhole(falschQ ? $("koerbe").firstElementChild : $("ernte"), "schau");
      return T(falschQ ? "hilfe_korb" : a.r ? "hilfe_rest" : "hilfe_rest_null");
    }
    const mehrere = state.teile.length > 1 && state.stufe !== "doppelt";
    if (mehrere) zeigeTeile(true);
    if (state.fehlerRunde > 1 || !mehrere) {
      Array.from($("beet").children).forEach(function (r, y) { r.querySelector(".summe").textContent = y === a.k - 1 ? "?" : (y + 1) * a.n * a.wert; });
      $("beet").classList.add("zaehlt");
    }
    if (a.wert > 1) return T(a.wert === 10 ? "hilfe_zehner" : "hilfe_hunderter", { k: a.k, n: a.n, m: a.k * a.n });
    if (state.stufe === "doppelt") return a.n > 5 && a.n < 10 ? T("hilfe_fuenf", { r: a.n - 5 }) : T("hilfe_reihen");
    return T(mehrere ? "hilfe_teile" : "hilfe_reihen");
  }
  async function falscheAntwort() {
    state.phase = "warten"; const lauf = state.lauf;
    merkeFehler(); $("spiel").classList.remove("bereit");
    $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3"); wiederhole($("ergebnis"), "nein");
    await warte(1300); if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da");
    blase(hilfe());
    // Richtige Teile bleiben stehen, nur das Falsche wird leer
    state.gruppen.forEach(function (zahl, g) {
      const x = gruppenZiffern(g);
      if (Number(x.z.join("")) !== zahl) x.z.forEach(function (_, i) { state.ziffern[x.von + i] = null; });
    });
    state.aktiv = state.ziffern.indexOf(null);
    state.phase = "antworten"; zeigeZiffern();
    sprich(T("nochmal_versuchen"), ["nochmal"]);
  }

  async function richtig() {
    state.phase = "warten"; const lauf = state.lauf, a = state.a;
    zeigeZiffern(); $("spiel").classList.remove("bereit"); $("spiel").classList.add("jubelt"); $("erzaehler").classList.add("huepft");
    S.konfetti(); S.sterne(); K.spiele("klatschen.mp3"); K.spiele("jingle-geschafft.mp3");
    let satz, worte = ["juhu", "ja-richtig"];
    if (teilt()) satz = a.r ? T("richtig_rest", { a: a.a, b: a.b, q: a.q, r: a.r, m: a.b * a.q }) : T("richtig_teilen", { a: a.a, b: a.b, q: a.q });
    else if (state.stufe === "doppelt") {
      satz = T("richtig_doppelt", { n: a.n, m: 2 * a.n });
      worte = ["juhu", "wort-" + a.n, "plus", "wort-" + a.n, "ist", (a.n > 5 ? "zahl-" : "wort-") + 2 * a.n];
    } else satz = T("richtig_mal", { k: a.k, n: a.n * a.wert, m: a.k * a.n * a.wert });
    blase(satz);
    const jubel = sprich(satz, worte);
    if (!teilt()) (async function () {          // Reihe für Reihe wird mitgezählt: 4, 8, 12 …
      $("beet").classList.add("zaehlt");
      for (let y = 0; y < a.k; y++) {
        if (lauf !== state.lauf) return;
        const r = $("beet").children[y]; r.querySelector(".summe").textContent = (y + 1) * a.n * a.wert; r.classList.add("tanzt");
        await warte(Math.min(420, 2600 / a.k));
      }
    })();
    else document.querySelectorAll("#koerbe .korb").forEach(function (k, i) { k.style.animationDelay = i * 90 + "ms"; wiederhole(k, "wippt"); });
    await Promise.all([warte(3600), Promise.race([jubel, warte(7000)])]); if (lauf !== state.lauf) return;
    $("erzaehler").classList.remove("huepft");
    if (teilt() && a.r) {                       // der Rest gehört Ziggy
      blase(T("ziggy_rest", { r: a.r }));
      await ziggyFrisst(Array.from($("ernte").children), lauf); if (lauf !== state.lauf) return;
      $("ernte").innerHTML = "";
      await warte(300); if (lauf !== state.lauf) return;
    }
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }

  /* ---------- Start und Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0; state.aufgaben = macheAufgaben(stufe);
    state.phase = "warten"; S.zeige("spiel"); neueRunde();
  }
  function verlassen() {
    state.lauf++; state.phase = "aus"; timer.forEach(clearTimeout); timer = []; stille(); raeumeFlieger();
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft"); S.zeige("start");
  }
  function ende() {
    state.phase = "aus"; S.zeige("ende");
    const n = S.sterneFuer(state.fehler), lauf = state.lauf;
    S.speichereSterne("gaerten", state.stufe, n); S.zeigeEndSterne($("ende-sterne"), n); S.zeigeStufenSterne("gaerten");
    zierBeet($("ende-beet"), 1, 10); K.spiele("wachsen.mp3");
    setTimeout(function () { if (lauf === state.lauf && state.phase === "aus") K.spiele("jingle-geschafft.mp3"); }, 700);
    setTimeout(function () { if (lauf === state.lauf && state.phase === "aus") sprich(T("geschafft"), ["schritt-fuer-schritt"]); }, 2600);
  }
  function zierBeet(box, r, n) {
    box.innerHTML = "";
    const arten = Object.keys(FARBE);
    for (let y = 0; y < r; y++) {
      const z = neu("div");
      for (let x = 0; x < n; x++) { const f = S.obstBild(r > 1 ? "erdbeere" : arten[x % 6]); f.style.animationDelay = (x + y) * 70 + "ms"; z.appendChild(f); }
      box.appendChild(z);
    }
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["samen.mp3", "regen.mp3", "wachsen.mp3", "ziggy-kichern.mp3", "mampf.mp3", "patsch.mp3", "huepf.mp3", "klatschen.mp3", "jingle-geschafft.mp3", "falsch-ups.mp3", "uebergang.mp3"]
      .concat([1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return "zaehl-ding-" + n + ".mp3"; })));
    zierBeet($("start-beet"), 3, 4);
    for (let z = 0; z < 10; z++) {
      const b = neu("button", "taste", '<img src="' + S.figurBilder(z)[0] + '" alt="' + z + '">');
      b.addEventListener("click", function () { tippe(z); }); $("tasten").appendChild(b);
    }
    S.zeigeStufenSterne("gaerten");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("fertig").addEventListener("click", fertig);
    $("sprechblase").addEventListener("click", function () { if (state.phase === "bauen" || state.phase === "antworten") sageAuftrag(); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
    document.addEventListener("keydown", function (e) {
      if (!$("spiel").classList.contains("aktiv")) return;
      if (/^\d$/.test(e.key)) tippe(Number(e.key));
      else if (e.key === "Enter" && !(e.target.closest && e.target.closest("button, a, input"))) fertig();
    });
    // Drehen des Geräts oder ein wachsendes Schild: Beet und Körbe passen sich an
    const wacht = new ResizeObserver(function () { requestAnimationFrame(masse); });
    wacht.observe($("beet-platz")); wacht.observe($("teil-platz"));
  });

  window.__gaerten = { state: state, macheAufgaben: macheAufgaben, loesungen: loesungen, runde: function (i) { state.runde = i; neueRunde(); } };   // nur für Tests
})();
