/* Spiel: Über die Zehn
   Lucas hüpft über die Steine im Bach. Das Ufer liegt genau auf der nächsten Zehnerzahl.
   Das Kind teilt die Kette (so viele Perlen wie die zweite Zahl) in zwei Stücke: das erste reicht genau
   bis zum Ufer, der Rest geht danach weiter. 8 + 5: erst 2 bis zur 10, dann noch 3. Bei Minus rückwärts.
   Mathe-Regel: Lucas springt immer genau so weit, wie das Kettenstück lang ist. Auch ein falsches Stück
   zeigt sein wahres Ergebnis (8 + 1 = 9), danach geht er zurück und das Kind probiert es noch mal.
   Stimmen-Regel: Es spricht nur Lucas und nur mit seinen Aufnahmen (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 6;
  const st = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], a: null, teil: 0, versuch: 0, phase: "aus", lauf: 0, ort: 0 };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }

  /* ---------- Aufgaben ----------
     { a, b, op: +1/-1, ziel: Zehnerzahl dazwischen, erst: Schritte bis zum Ufer, rest, summe } */
  function aufgabe(ziel, erst, rest, op) {
    return { a: ziel - op * erst, b: erst + rest, op: op, ziel: ziel, erst: erst, rest: rest, summe: ziel + op * rest };
  }
  // erst + rest höchstens 9, beide mindestens 1
  function reihe(ziele, ops, erste) {
    return erste.map(function (e, i) { return aufgabe(ziele[i], e, S.zufall(i ? 1 : 2, Math.min(9 - e, i ? 8 : 4)), ops[i]); });
  }
  // Wie weit es bis zum Ufer ist: zuerst kurz, dann weiter
  function strecken() {
    return S.mische([1, 2, 3]).concat(S.mische([4, 5, S.zufall(6, 8)]));
  }
  function macheAufgaben(stufe) {
    const zehn = [10, 10, 10, 10, 10, 10];
    if (stufe === "leicht") return reihe(zehn, [1, 1, 1, 1, 1, 1], strecken());
    if (stufe === "mittel") return reihe(zehn, [-1, -1, -1, -1, -1, -1], strecken());
    const ops = [1, -1, 1, -1, 1, -1];
    if (stufe === "schwer") return reihe(S.mische([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6).map(function (z) { return z * 10; }), ops, strecken());
    // Profi: vier Mal über den Hunderter, zwei Mal über einen Zehner mitten im Hunderter
    const h = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const ziele = [h[0] * 100, h[1] * 100, h[2] * 100, h[3] * 100, h[4] * 100 + S.zufall(2, 8) * 10, h[5] * 100 + S.zufall(2, 8) * 10];
    return reihe([ziele[4], ziele[5], ziele[0], ziele[1], ziele[2], ziele[3]], ops, strecken());
  }
  function auswahl(x) {
    // typischer Fehler: vom Ufer in die falsche Richtung weitergerechnet (15 − 9 = 14 statt 6)
    const falschrum = x.ziel - x.op * x.rest;
    const nah = S.mische([x.summe - 1, x.summe + 1]).filter(function (n) { return n !== falschrum; });
    return S.mische([x.summe, falschrum, nah[0]]);
  }

  /* ---------- Texte und Stimme ---------- */
  function txt(k, w) { return K.t("spiele.ueberzehn." + k, w); }
  function blase(text) { $("auftrag-text").textContent = text; }
  function sprich(namen) {
    const d = [].concat(namen).map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(".", d) : Promise.resolve();
  }
  // Lob mit dem Ergebnis („Ja, richtig! Dreizehn!“), solange Lucas die Zahl schon aufgenommen hat
  function lob(n) {
    const wort = st.runde % 2 ? "juhu" : "ja-richtig";
    return K.hatStimme("stimmen/lucas-zahl-" + n + ".mp3") ? [wort, "zahl-" + n] : wort;
  }
  function oder(p, ms) { return Promise.race([p, warte(ms)]); }
  function zeichen(op) { return op > 0 ? "+" : "−"; }
  function farbe(n) { return K.ZAHLFARBEN[Number(String(n)[0])]; }

  /* ---------- Tafel ---------- */
  function glied(box, wert, cls, f) {
    const s = document.createElement("span"); s.className = cls; s.textContent = wert; if (f) s.style.color = f; box.appendChild(s); return s;
  }
  function zeile(box, x, op, y, erg) {
    glied(box, x, "z", farbe(x)); glied(box, zeichen(op), "op"); glied(box, y, "z", farbe(y)); glied(box, "=", "op");
    if (erg == null) glied(box, "?", "frage"); else glied(box, erg, "z", farbe(erg));
  }
  function zeigeRechnung(fertig) { const r = $("rechnung"); r.innerHTML = ""; zeile(r, st.a.a, st.a.op, st.a.b, fertig ? st.a.summe : null); }
  function schrittZeile(x, y, erg, falsch) {
    const s = document.createElement("span"); if (falsch) s.className = "falsch";
    zeile(s, x, st.a.op, y, erg); $("weg").appendChild(s); return s;
  }

  /* ---------- Welt ---------- */
  function baueWelt() {
    const x = st.a, w = $("welt"), box = $("steine"); box.innerHTML = ""; $("masse").innerHTML = "";
    // Mitte zwischen Start und Landung, leicht verschoben, damit das Bild das Ergebnis nicht verrät
    w.style.setProperty("--mitte", (x.a + x.summe) / 2 + (x.b > 7 ? 0 : Math.random() - .5));
    w.style.setProperty("--ziel", x.ziel);
    for (let n = Math.max(0, x.ziel - 14); n <= x.ziel + 14; n++) {
      const s = document.createElement("div"), nass = n < x.ziel && n > x.ziel - 10;
      s.className = "stein " + (nass ? "nass" : "land") + (n === x.ziel ? " ziel" : "") + (n > 99 ? " dreistellig" : "");
      s.style.setProperty("--n", n); s.dataset.n = n; box.appendChild(s);
    }
    beschrifte(x.a); beschrifte(x.ziel);
    $("schild").className = "schild" + (x.ziel > 99 ? " drei" : ""); S.zahlBild(x.ziel, $("schild-zahl"));
    $("ergebnis").className = "ergebnis"; stelle(x.a);
    $("lucas").classList.toggle("links", x.op < 0); $("lucas").classList.remove("springt");
  }
  function stein(n) { return $("steine").querySelector('[data-n="' + n + '"]'); }
  function beschrifte(n) { const s = stein(n); if (s && !s.firstChild) { const t = document.createElement("span"); t.textContent = n; s.appendChild(t); s.classList.add("da"); } }
  function wischeAb(n) { const s = stein(n); if (s && n !== st.a.a && n !== st.a.ziel) { s.innerHTML = ""; s.classList.remove("da"); } }
  function stelle(n) { st.ort = n; $("lucas").style.setProperty("--n", n); }

  // Ein Hüpfer zum Nachbarstein: Ton, Spritzer und Landung fallen auf denselben Moment
  async function huepfer(nach, nr, stumm) {
    const l = $("lucas"), k = $("lucas-koerper"), bild = k.querySelector("i"), von = st.ort, ms = stumm ? 230 : 430;
    const weit = (von - nach) * abstand();
    l.classList.add("springt"); l.classList.toggle("links", nach < von);
    stelle(nach);
    l.animate([{ transform: "translateX(" + weit + "px)" }, { transform: "none" }], { duration: ms, easing: "linear" });
    const h = k.offsetHeight * (stumm ? .14 : .26);
    k.animate([{ transform: "scale(1.06,.92)", easing: "ease-out" }, { transform: "translateY(" + -h + "px) scale(.97,1.05)", offset: .5, easing: "ease-in" }, { transform: "scale(1.08,.9)", offset: .97 }, { transform: "none" }], { duration: ms });
    // echte Laufbilder aus dem Zeichentrickfilm, ein Schritt je Hüpfer
    const t0 = performance.now(), start = (nr % 2) * 9, lauf = st.lauf;
    (function bilder(t) {
      const f = Math.min(1, (t - t0) / ms), n = (start + Math.floor(Math.max(0, f) * 8.9)) % 18;
      bild.style.backgroundPosition = (n % 6) * 20 + "% " + Math.floor(n / 6) * 50 + "%";
      if (f < 1 && lauf === st.lauf && st.ort === nach) requestAnimationFrame(bilder);
    })(t0);
    await warte(ms);
    if (lauf !== st.lauf) return;
    const s = stein(nach);
    if (s) {
      s.animate([{ transform: "none" }, { transform: "translateY(14%)" }, { transform: "none" }], { duration: 260 });
      if (s.classList.contains("nass") && !stumm) { spritze(s); K.spiele("platsch.mp3"); }
    }
    if (!stumm) K.spiele("zaehl-ding-" + nr + ".mp3");
  }
  function abstand() {
    // Abstand zweier Steine in Pixeln, direkt gemessen (gilt auch nach dem Drehen des Geräts)
    const s = $("steine").children, a = s[0].offsetLeft + s[0].offsetWidth / 2, b = s[1].offsetLeft + s[1].offsetWidth / 2;
    return b - a;
  }
  function spritze(s) {
    for (let i = 0; i < 6; i++) {
      const t = document.createElement("div"); t.className = "spritzer"; s.appendChild(t);
      const w = (i / 5 - .5) * 2.2, x = Math.sin(w) * s.offsetWidth * .75, y = -Math.cos(w) * s.offsetWidth * .5;
      t.animate([{ transform: "scale(.4)", opacity: 1 }, { transform: "translate(" + x + "px," + y + "px)", opacity: 1, offset: .5 }, { transform: "translate(" + x * 1.4 + "px," + s.offsetHeight * .6 + "px) scale(.6)", opacity: 0 }], { duration: 520, easing: "ease-out" });
      setTimeout(function () { t.remove(); }, 510);
    }
  }
  // n Hüpfer in Rechenrichtung. zaehlAb: bis wohin schon gezählt wurde
  async function springe(n, richtung, zaehlAb, stumm) {
    const lauf = st.lauf;
    for (let i = 1; i <= n; i++) {
      await huepfer(st.ort + richtung, (zaehlAb || 0) + i, stumm);
      if (lauf !== st.lauf) return;
      if (!stumm) await warte(110);
      if (lauf !== st.lauf) return;
    }
    $("lucas").classList.remove("springt");
  }
  // Kettenstück unter die Steine legen
  function legeMass(von, laenge, f, cls, text) {
    const m = document.createElement("div"); m.className = "mass " + cls;
    m.style.setProperty("--von", st.a.op > 0 ? von : von - laenge); m.style.setProperty("--laenge", laenge); m.style.setProperty("--f", f);
    for (let i = 0; i < laenge; i++) m.appendChild(document.createElement("i"));
    if (text) { const b = document.createElement("b"); b.textContent = zeichen(st.a.op) + laenge; m.appendChild(b); }
    $("masse").appendChild(m); return m;
  }
  function hilfeAus() {
    document.querySelectorAll(".luecke").forEach(function (s) { s.classList.remove("luecke"); });
    document.querySelectorAll(".mass.hilfe").forEach(function (m) { m.remove(); });
  }
  // Stufe 1: Steine bis zum Ufer leuchten. Stufe 2: Die ganze Kette liegt zum Vergleichen darunter.
  function hilfe(stufe) {
    hilfeAus(); const x = st.a;
    for (let i = 1; i <= x.erst; i++) stein(x.a + x.op * i).classList.add("luecke");
    if (stufe > 1) legeMass(x.a, x.b, farbe(x.b), "hilfe");
  }
  let tippTimer = null;
  function tippSpaeter() {
    clearTimeout(tippTimer); const lauf = st.lauf;
    tippTimer = setTimeout(function () {
      if (lauf !== st.lauf) return;
      if (st.phase === "teilen" && !st.versuch) hilfe(1);
      if (st.phase === "antwort") zeigeRest();
    }, 14000);
  }

  /* ---------- Kette teilen ---------- */
  function baueKette() {
    const k = $("kette"), b = st.a.b; k.innerHTML = ""; k.style.setProperty("--anzahl", b);
    k.setAttribute("aria-label", txt("kette")); k.setAttribute("aria-valuemin", 1); k.setAttribute("aria-valuemax", b - 1);
    for (let i = 0; i < b; i++) { const p = document.createElement("div"); p.className = "perle"; p.style.setProperty("--i", i); k.appendChild(p); }
    st.teil = 0; zeichneKette();
    $("ketten-pult").hidden = false; $("antworten").hidden = true;
  }
  function zeichneKette() {
    const k = $("kette"), b = st.a.b, t = st.teil;
    k.querySelectorAll(".perle").forEach(function (p, i) {
      p.style.setProperty("--f", farbe(!t ? b : i < t ? t : b - t));
      p.style.transform = !t ? "" : "translateX(" + (i < t ? -26 : 26) + "%)";
    });
    k.querySelectorAll(".teil-zahl").forEach(function (z) { z.remove(); });
    // Über jedem Stück steht die Figur, die sagt, wie viele Perlen es sind
    (t ? [[t, 0, -.26], [b - t, t, .26]] : [[b, 0, 0]]).forEach(function (s) {
      const z = document.createElement("div"); z.className = "teil-zahl"; S.zahlBild(s[0], z);
      z.style.left = "calc(var(--b) * " + (s[1] + s[0] / 2 + s[2]) + ")"; k.appendChild(z);
    });
    if (t) k.setAttribute("aria-valuenow", t); else k.removeAttribute("aria-valuenow");
    k.setAttribute("aria-valuetext", t ? t + " + " + (b - t) : String(b));
    $("los").disabled = !t || st.phase !== "teilen";
  }
  function teile(t) {
    if (st.phase !== "teilen") return;
    t = Math.max(1, Math.min(st.a.b - 1, t));
    zeigerWeg(); tippSpaeter();
    if (t === st.teil) return;
    st.teil = t; zeichneKette(); K.spiele("klick.mp3");
  }
  function teileBei(e) { const r = $("kette").getBoundingClientRect(); teile(Math.round((e.clientX - r.left) / r.width * st.a.b)); }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    timer.forEach(clearTimeout); timer = []; clearTimeout(tippTimer); zeigerWeg();
    const lauf = ++st.lauf; st.a = st.aufgaben[st.runde]; st.versuch = 0; st.phase = "warten";
    $("weg").innerHTML = ""; baueWelt(); zeigeRechnung(false); baueKette();
    blase(txt("frage"));
    K.spiele("uebergang.mp3");
    await warte(500);
    if (lauf !== st.lauf) return;
    await Promise.all([oder(sprich("wo-landet-lucas"), 5000), warte(1500)]);
    if (lauf !== st.lauf) return;
    st.phase = "teilen"; zeichneKette();
    blase(txt("teile")); sprich("teile-die-kette");
    if (!st.runde && st.stufe === "leicht") zeigeZeiger();
    tippSpaeter();
  }
  let zeigerAnim = null;
  function zeigeZeiger() {
    const z = $("zeiger"), r = $("kette").getBoundingClientRect(), o = $("los").getBoundingClientRect(), x = r.left + r.width * st.a.erst / st.a.b - 26, y = r.bottom - r.height * .3;
    if (!z.animate) return;
    function an(a, b, s) { return "translate(" + a + "px," + b + "px) scale(" + s + ")"; }
    zeigerAnim = z.animate([{ transform: an(x, y, 1.25), opacity: 0 }, { transform: an(x, y, 1.25), opacity: 1, offset: .15 }, { transform: an(x, y, .9), opacity: 1, offset: .35 }, { transform: an(x, y, 1.1), opacity: 1, offset: .5 },
      { transform: an(o.left + o.width / 2 - 20, o.top + o.height / 2, 1.1), opacity: 1, offset: .75 }, { transform: an(o.left + o.width / 2 - 20, o.top + o.height / 2, .9), opacity: 0 }], { duration: 3000, iterations: 3, easing: "ease-in-out" });
  }
  function zeigerWeg() { if (zeigerAnim) { zeigerAnim.cancel(); zeigerAnim = null; } }

  async function los() {
    if (st.phase !== "teilen" || !st.teil) return;
    st.phase = "warten"; $("los").disabled = true; zeigerWeg(); clearTimeout(tippTimer); hilfeAus();
    const lauf = st.lauf, x = st.a, t = st.teil, an = x.a + x.op * t;
    $("weg").innerHTML = "";
    const m = legeMass(x.a, t, farbe(t), "neu", true);
    await warte(450);
    if (lauf !== st.lauf) return;
    await springe(t, x.op);
    if (lauf !== st.lauf) return;
    beschrifte(an);
    schrittZeile(x.a, t, an, t !== x.erst);
    if (t === x.erst) return amUfer();

    // Nicht am Ufer: Lucas zeigt, wo er wirklich gelandet ist, und geht zurück
    st.fehler++; st.versuch++;
    const d = Math.abs(x.erst - t), kurz = t < x.erst;
    $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    blase(txt((kurz ? "zu_kurz" : "zu_weit") + (d === 1 ? "_1" : ""), { n: d }));
    await warte(1400);
    if (lauf !== st.lauf) return;
    $("ziggy").classList.remove("da");
    await Promise.all([warte(1500), oder(sprich("nochmal"), 4000)]);
    if (lauf !== st.lauf) return;
    m.remove();
    await springe(t, -x.op, 0, true);
    if (lauf !== st.lauf) return;
    $("lucas").classList.toggle("links", x.op < 0);
    wischeAb(an); $("weg").innerHTML = "";
    st.phase = "teilen"; st.teil = 0; zeichneKette(); blase(txt("teile"));
    hilfe(st.versuch > 1 ? 2 : 1); tippSpaeter();
  }

  async function amUfer() {
    const lauf = st.lauf, x = st.a;
    $("schild").classList.add("jubelt"); K.spiele("jingle-zehn.mp3"); S.sterne();
    blase(txt("ufer", { zahl: x.ziel }));
    await warte(900);
    if (lauf !== st.lauf) return;
    await Promise.all([warte(1500), oder(sprich("zahl-" + x.ziel), 3000)]);
    if (lauf !== st.lauf) return;
    $("schild").classList.remove("jubelt");
    st.zeile = schrittZeile(x.ziel, x.rest, null);
    blase(txt("frage")); sprich("wo-landet-lucas");
    const box = $("antworten"); box.innerHTML = ""; box.className = "antworten" + (x.summe > 99 ? " drei" : "");
    auswahl(x).forEach(function (n, i) {
      const b = document.createElement("button"); b.className = "antwort"; b.dataset.zahl = n; b.setAttribute("aria-label", String(n));
      S.zahlBild(n, b); b.style.setProperty("--ziffern", String(n).length); b.style.animationDelay = i * .12 + "s";
      b.addEventListener("click", function () { antworte(n, b); }); box.appendChild(b);
    });
    $("ketten-pult").hidden = true; box.hidden = false;
    st.phase = "antwort"; tippSpaeter();
  }
  function zeigeRest() { if (!st.restDa || !st.restDa.isConnected) st.restDa = legeMass(st.a.ziel, st.a.rest, farbe(st.a.rest), "neu", true); }

  async function antworte(n, b) {
    if (st.phase !== "antwort") return;
    st.phase = "warten"; clearTimeout(tippTimer);
    const lauf = st.lauf, x = st.a;
    if (n !== x.summe) {
      st.fehler++; b.classList.add("falsch");
      $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3"); blase(txt("nochmal_versuchen"));
      await warte(1400);
      if (lauf !== st.lauf) return;
      $("ziggy").classList.remove("da"); zeigeRest();        // das Reststück zeigt jetzt den Weg
      await oder(sprich("nochmal"), 4000);
      if (lauf !== st.lauf) return;
      blase(txt("frage")); st.phase = "antwort"; return;
    }
    b.classList.add("richtig"); zeigeRest();
    await warte(450);
    if (lauf !== st.lauf) return;
    await springe(x.rest, x.op, x.erst);
    if (lauf !== st.lauf) return;
    beschrifte(x.summe);
    st.zeile.remove(); schrittZeile(x.ziel, x.rest, x.summe); zeigeRechnung(true);
    const e = $("ergebnis"); $("schild").classList.add("leise"); S.zahlBild(x.summe, e); e.classList.add("da");
    const mitte = parseFloat($("welt").style.getPropertyValue("--mitte"));
    e.style.left = "calc(50% + " + (x.summe - mitte) + " * var(--p))"; imBild(e);
    blase(x.a + " " + zeichen(x.op) + " " + x.b + " = " + x.summe);
    $("seerosen").children[st.runde].classList.add("auf");
    S.konfetti(); S.sterne(); K.spiele("jingle-geschafft.mp3");
    $("lucas-koerper").animate([{ transform: "none" }, { transform: "translateY(-18%)" }, { transform: "none" }], { duration: 480, iterations: 4, easing: "ease-in-out" });
    await warte(1100);
    if (lauf !== st.lauf) return;
    await Promise.all([warte(2400), oder(sprich(lob(x.summe)), 4500)]);
    if (lauf !== st.lauf) return;
    st.runde++;
    if (st.runde >= RUNDEN) ende(); else neueRunde();
  }
  // Das Ergebnis darf am Bildrand nicht abgeschnitten werden
  function imBild(e) {
    const mitte = e.offsetLeft, halb = e.offsetWidth / 2, w = innerWidth;
    e.style.left = Math.max(halb + 8, Math.min(w - halb - 8, mitte)) + "px";
  }

  /* ---------- Start und Ende ---------- */
  const ROSE = '<svg viewBox="0 0 100 76"><ellipse cx="50" cy="56" rx="46" ry="16" fill="#5fae4e" stroke="#2b2b2b" stroke-width="5"/><ellipse cx="50" cy="42" rx="9" ry="15" fill="#f7a8cf" stroke="#2b2b2b" stroke-width="4"/><g class="bluete" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"><path d="M50 54C22 56 12 40 14 28 30 28 44 38 50 54Z" fill="#f7a8cf"/><path d="M50 54C78 56 88 40 86 28 70 28 56 38 50 54Z" fill="#f7a8cf"/><path d="M50 54C30 46 26 26 34 12 46 20 52 36 50 54Z" fill="#fbc4de"/><path d="M50 54C70 46 74 26 66 12 54 20 48 36 50 54Z" fill="#fbc4de"/><path d="M50 56C38 44 38 20 50 6 62 20 62 44 50 56Z" fill="#fde3ef"/><circle cx="50" cy="50" r="7" fill="#ffd21f"/></g></svg>';
  function starte(name) {
    st.stufe = name; st.runde = 0; st.fehler = 0; st.aufgaben = macheAufgaben(name);
    $("jubel").pause(); $("seerosen").innerHTML = "";
    for (let i = 0; i < RUNDEN; i++) { const d = document.createElement("div"); d.innerHTML = ROSE; $("seerosen").appendChild(d); }
    S.zeige("spiel"); neueRunde();
  }
  function aufraeumen() {
    st.lauf++; st.phase = "aus"; timer.forEach(clearTimeout); timer = []; clearTimeout(tippTimer); zeigerWeg();
    $("ziggy").classList.remove("da"); $("jubel").pause();
  }
  function verlassen() { aufraeumen(); sprichAus(); S.zeige("start"); }
  function sprichAus() { K.sprich("", []); }
  function ende() {
    aufraeumen(); S.zeige("ende");
    const n = S.sterneFuer(st.fehler);
    S.speichereSterne("ueberzehn", st.stufe, n); S.zeigeEndSterne($("ende-sterne"), n); S.zeigeStufenSterne("ueberzehn");
    const v = $("jubel"); v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(function () {});
    K.spiele("klatschen.mp3");
    const lauf = st.lauf;
    setTimeout(function () { if (lauf === st.lauf) sprich("schritt-fuer-schritt"); }, 900);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["platsch.mp3", "klick.mp3", "falsch-ups.mp3", "uebergang.mp3", "jingle-zehn.mp3", "jingle-geschafft.mp3"].concat([1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return "zaehl-ding-" + n + ".mp3"; })));
    new Image().src = K.BASIS + "bilder/figuren/lucas-laeuft.webp";
    S.zeigeStufenSterne("ueberzehn");
    $("los").setAttribute("aria-label", txt("los"));
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    const k = $("kette"); let zieht = false;
    k.addEventListener("pointerdown", function (e) { zieht = true; try { k.setPointerCapture(e.pointerId); } catch (f) {} teileBei(e); });
    k.addEventListener("pointermove", function (e) { if (zieht) teileBei(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { k.addEventListener(n, function () { zieht = false; }); });
    k.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") teile(st.teil + 1); else if (e.key === "ArrowLeft") teile(st.teil - 1); else if (e.key === "Enter") los();
    });
    $("los").addEventListener("click", los);
    $("sprechblase").addEventListener("click", function () { if (st.phase === "teilen") sprich("teile-die-kette"); else if (st.phase === "antwort") sprich("wo-landet-lucas"); });
    $("nochmal").addEventListener("click", function () { starte(st.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
  });

  // Nur für Tests
  window.__ueberzehn = { st: st, macheAufgaben: macheAufgaben, auswahl: auswahl };
})();
