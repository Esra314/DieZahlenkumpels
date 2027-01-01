/* Spiel: Ziggys Bauplan
   Ziggy rennt ins Haus einer Zahl, „Ups!“, alles fällt um. Das Kind baut es wieder auf.
   Vorschule: Kreis, Dreieck, Quadrat auf ihren Schatten legen.
   1. Klasse: Teile drehen, danach Formen zählen; am Ende nur der Schatten ohne Linien.
   2. Klasse: die andere Hälfte wie im Spiegel bauen, auch als Spiegelbild im Wasser.
   3. Klasse: Würfelhäuser nach Bauplan, Ansicht von vorne, Würfelnetze falten.
   Was richtig ist, rechnet js/bauplan-mathe.js aus.
   Stimme: nur Lucas' eigene Aufnahmen, nie die Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, B = window.Bauplan;
  const $ = function (id) { return document.getElementById(id); };
  const SPIEL = "bauplan";
  const state = { stufe: "leicht", runde: 0, fehler: 0, rundeFehler: false, aufgaben: [], gesperrt: true, frage: null, strasse: [] };
  let A = null;                          // die laufende Aufgabe
  function text(schluessel, werte) { return K.t("spiele." + SPIEL + "." + schluessel, werte); }

  /* Jeder Ablauf merkt sich seine Nummer; beginnt ein neuer, bleibt der alte bei der nächsten Pause stehen. */
  let ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(versprechen) { return new Promise(function (r) { versprechen.then(function (w) { if (nr === ablauf) r(w); }); }); }
    return {
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, ms); })); },
      sag: function (namen, ms) {
        const dateien = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
        const stimme = K.hatStimme(dateien) ? K.sprich("", dateien) : Promise.resolve();
        const hoechstens = new Promise(function (r) { setTimeout(r, 5000); });
        return weiter(Promise.all([Promise.race([stimme, hoechstens]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      }
    };
  }
  function blase(schluessel, werte) { $("auftrag-text").textContent = text(schluessel, werte); }
  // Frage merken, damit der Lautsprecher sie wiederholen kann. stimme = Name der Aufnahme, sobald es sie gibt.
  function frage(a, schluessel, stimme) { state.frage = [schluessel, stimme]; blase(schluessel); return a.sag([stimme]); }

  /* ---------- Teile zeichnen (SVG, Mitte im Nullpunkt) ---------- */
  function mische(hex, mit, anteil) {
    const z = function (h, i) { return parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); };
    return "#" + [0, 1, 2].map(function (i) { return Math.round(z(hex, i) * (1 - anteil) + z(mit, i) * anteil).toString(16).padStart(2, "0"); }).join("");
  }
  function farbe(rolle, wer) {
    const f = K.ZAHLFARBEN[wer];
    return { wand: mische(f, "#ffffff", 0.25), wand2: mische(f, "#ffffff", 0.62), dach: "#e2673f", kamin: "#c98a5e", tuer: "#a86a35", stamm: "#a86a35", fenster: "#bfeaff", rundfenster: mische(f, "#ffffff", 0.25), baum: "#6fbf4a" }[rolle];
  }
  let fein = 1;                          // Strichstärke: Häuser 1, Rasterformen 0.6, Spiegelsteine 0.4
  function n2(x) { return Math.round(x * 1000) / 1000; }
  function umriss(t, extra) {
    if (t.f === "kreis") return '<circle r="' + n2(t.w / 2) + '" ' + extra + "/>";
    return '<polygon points="' + B.ecken(t.f, t.w, t.h).map(function (p) { return n2(p[0]) + "," + n2(p[1]); }).join(" ") + '" ' + extra + "/>";
  }
  // Muster auf den Teilen. Bewusst keine weiteren Kreise, Dreiecke oder Vierecke, damit nichts mitgezählt wird.
  function muster(t) {
    if (fein === 0.4) {                                  // Spiegelsteine: nur Muster, die gespiegelt gleich aussehen
      return t.r === "tuer" ? '<path d="M-.13 0H.13" stroke="#ffe26a" stroke-width=".1" stroke-linecap="round"/>' : t.r === "wand" || t.r === "wand2" ? '<path d="M-.16 -.2H.16M-.16 .2H.16" stroke="rgba(0,0,0,.2)" stroke-width=".05" stroke-linecap="round"/>' : "";
    }
    if (fein !== 1) { const f = fein; fein = 1; const m = muster(Object.assign({}, t, { w: t.w / f, h: t.h / f })); fein = f; return '<g transform="scale(' + f + ')">' + m + "</g>"; }
    const strich = function (d, f, b) { return '<path d="' + d + '" fill="none" stroke="' + f + '" stroke-width="' + (b || 0.09) + '" stroke-linecap="round"/>'; };
    let d = "";
    if (t.r === "fenster") { const s = t.w * 0.17; return strich("M" + (-s) + " " + s * 0.4 + "L" + s * 0.4 + " " + (-s) + "M" + (-s * 0.1) + " " + s * 1.2 + "L" + s * 1.3 + " " + (-s * 0.2), "#fff", 0.13); }
    if (t.r === "tuer") return strich("M" + t.w * 0.27 + " " + (-t.h * 0.03) + "v" + t.h * 0.1, "#ffe26a", 0.18);
    if (t.f === "ecke") return "";
    if (t.r === "dach" || t.r === "baum") {
      for (let y = t.h * (t.f === "dreieck" ? -0.12 : -0.2), i = 0; y < t.h * 0.42; y += Math.max(0.55, t.h * 0.22), i++) {
        const halb = (t.f === "dreieck" ? t.w / 2 * (y / t.h + 0.5) : t.w / 2) - 0.45;
        for (let x = -halb + (i % 2) * 0.25; x + 0.5 <= halb; x += 0.8) d += "M" + n2(x) + " " + n2(y) + "q.25 .24 .5 0";
      }
      return d ? strich(d, "rgba(0,0,0,.28)") : "";
    }
    if (t.r === "wand" || t.r === "wand2" || t.r === "kamin") {
      const dx = t.w / 2 - 0.35, dy = t.h / 2 - 0.35;
      [[-1, -0.75], [0.45, -1], [-0.55, 0.15], [1, 0.3], [-1, 0.9], [0.5, 1]].forEach(function (p) { const x = p[0] * dx; d += "M" + n2(x > 0 ? x - 0.5 : x) + " " + n2(p[1] * dy) + "h.5"; });
      return strich(d, "rgba(0,0,0,.2)");
    }
    return "";
  }
  function teilSVG(t, wer, ohneOrt) {
    const linie = 'stroke="#2b2b2b" stroke-width="' + n2(0.13 * fein) + '" stroke-linejoin="round"';
    let innen = umriss(t, 'class="flaeche r-' + t.r + '" fill="' + farbe(t.r, wer) + '" ' + linie) + muster(t);
    if (t.r === "rundfenster") innen += '<circle r=".27" class="flaeche r-fenster" fill="#bfeaff" stroke="#2b2b2b" stroke-width=".07"/>';
    return '<g class="stein" transform="' + (ohneOrt ? "" : "translate(" + n2(t.x) + " " + n2(t.y) + ")") + " rotate(" + t.rot + ')">' + innen + "</g>";
  }
  function schattenSVG(t, extra) { return '<g class="schatten" ' + (extra || "") + ' transform="translate(' + n2(t.x) + " " + n2(t.y) + ") rotate(" + t.rot + ')">' + umriss(t, "") + "</g>"; }
  function kasten(teile) {
    let l = 99, r = -99, o = 99, u = -99;
    teile.forEach(function (t) {
      const quer = t.rot % 180 !== 0, b = (quer ? t.h : t.w) / 2, h = (quer ? t.w : t.h) / 2;
      l = Math.min(l, t.x - b); r = Math.max(r, t.x + b); o = Math.min(o, t.y - h); u = Math.max(u, t.y + h);
    });
    return { l: l, r: r, o: o, u: u };
  }
  function sicht(svg, k, rand) { svg.setAttribute("viewBox", [k.l - rand, k.o - rand, k.r - k.l + 2 * rand, k.u - k.o + 2 * rand].map(n2).join(" ")); }

  /* ---------- Bildschirm-Orte ---------- */
  function insBau(x, y) { const p = new DOMPoint(x, y).matrixTransform($("bau").getScreenCTM().inverse()); return [p.x, p.y]; }
  function insBild(x, y) { const p = new DOMPoint(x, y).matrixTransform($("bau").getScreenCTM()); return [p.x, p.y]; }
  function masstab() { return $("bau").getScreenCTM().a; }

  /* ---------- Ziggy rennt hinein ---------- */
  const zeitraffer = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  async function ziggyKommt(a) {
    const z = $("frech"), b = $("bau").getBoundingClientRect(), weit = window.innerWidth;
    const ziel = Math.min(weit * 0.98, b.left + b.width * 0.62);
    z.className = "frech da";
    if (zeitraffer) { await a.pause(500); }
    else {
      K.spiele("huepf.mp3");
      z.animate([{ transform: "translate(" + weit + "px,0) rotate(8deg)" }, { transform: "translate(" + (ziel + weit) / 2 + "px,-9vh) rotate(-10deg)" }, { transform: "translate(" + (ziel * 3 + weit) / 4 + "px,0) rotate(8deg)" }, { transform: "translate(" + ziel + "px,-7vh) rotate(-14deg)" }],
        { duration: 1000, easing: "ease-in", fill: "forwards" });
      await a.pause(980);
    }
    K.spiele("bau-krach.mp3");
    $("buehne").classList.add("bebt");
    setTimeout(function () { $("buehne").classList.remove("bebt"); }, 500);
  }
  async function ziggyGeht(a) {
    const z = $("frech"), b = $("bau").getBoundingClientRect(), weit = window.innerWidth;
    const hier = Math.min(weit - z.offsetWidth - 8, b.left + b.width * 0.8);
    z.getAnimations().forEach(function (x) { x.cancel(); });
    z.style.transform = "translate(" + hier + "px,0)";
    z.classList.add("ups");
    K.spiele("falsch-ups.mp3");
    await a.pause(1500);
    z.classList.remove("ups");
    z.style.transform = "translate(" + (weit + 60) + "px,0)";
    setTimeout(function () { if (!z.classList.contains("ups")) z.className = "frech"; }, 600);
  }

  /* ---------- Fehler: Ziggy schaut kurz vorbei, höchstens ein Stern je Runde ---------- */
  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }
  async function ups(schluessel) {
    const a = neuerAblauf();
    if (!state.rundeFehler) { state.rundeFehler = true; state.fehler++; }
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    ziggyWegBald();
    blase(schluessel);
    wecker();
    await a.pause(700);
    a.sag(["nochmal"]);
  }
  function ziggyWegBald() { clearTimeout(ziggyZeit); ziggyZeit = setTimeout(ziggyWeg, 1700); }

  function wort(f) {
    const w = $("wort");
    w.textContent = f; w.classList.remove("zeigt"); void w.offsetWidth; w.classList.add("zeigt");
  }

  /* ---------- Hilfe ohne Worte: Wartet das Kind lange, wackelt ein Teil und sein Platz ---------- */
  let weckZeit = null;
  function wecker() {
    clearTimeout(weckZeit);
    document.querySelectorAll(".hilf").forEach(function (e) { e.classList.remove("hilf"); });
    weckZeit = setTimeout(function () { if (!state.gesperrt && A && A.hilf) A.hilf(); }, 7000);
  }

  /* ---------- Ziehen und Antippen ----------
     Ein Teil im Kasten lässt sich ziehen. Antippen wählt es aus (und dreht es, wenn man es drehen darf),
     ein Tipp auf den Bau legt es dorthin. */
  let zug = null, gewaehlt = null;
  function waehle(knopf) {
    if (gewaehlt) gewaehlt.classList.remove("gewaehlt");
    gewaehlt = knopf;
    if (knopf) knopf.classList.add("gewaehlt");
  }
  function greifbar(el, teil, opt) {
    el.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || zug) return;
      e.preventDefault(); wecker();
      zug = { el: el, teil: teil, opt: opt, x: e.clientX, y: e.clientY, id: e.pointerId, los: false };
    });
    // Tastatur: Enter wählt aus wie ein Tipp
    el.addEventListener("click", function (e) { if (e.detail === 0 && !state.gesperrt) opt.tipp(el, teil); });
  }
  function geist(t) {
    const g = document.createElement("div"), m = masstab(), s = Math.max(t.w, t.h) + 0.4;
    g.className = "geist"; g.style.width = g.style.height = s * m + "px";
    g.innerHTML = '<svg viewBox="' + [-s / 2, -s / 2, s, s].join(" ") + '">' + teilSVG(t, A.wer, true) + "</svg>";
    $("spiel").appendChild(g);
    return g;
  }
  document.addEventListener("pointermove", function (e) {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.los && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
    if (!zug.los) { zug.los = true; zug.el.classList.add("weg"); zug.geist = geist(zug.teil); }
    zug.geist.style.left = e.clientX + "px"; zug.geist.style.top = e.clientY + "px";
  });
  function losgelassen(e) {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug; zug = null;
    if (!z.los) { if (e.type === "pointerup") z.opt.tipp(z.el, z.teil); return; }
    const p = insBau(e.clientX, e.clientY);
    if (e.type === "pointerup" && !state.gesperrt && z.opt.ablegen(z.teil, p, z.el)) { z.geist.remove(); return; }
    // Zurück in den Kasten
    const r = z.el.getBoundingClientRect(), g = z.geist;
    g.classList.add("zurueck"); g.style.left = r.left + r.width / 2 + "px"; g.style.top = r.top + r.height / 2 + "px";
    setTimeout(function () { g.remove(); z.el.classList.remove("weg"); }, 260);
  }
  document.addEventListener("pointerup", losgelassen);
  document.addEventListener("pointercancel", losgelassen);

  /* ---------- Kasten mit Formen füllen ---------- */
  // Kleinere Teile werden im Kasten weniger verkleinert, die Reihenfolge der Größen bleibt aber gleich
  function kastenGroesse(m) { return Math.pow(m, 0.62); }
  function fuelleKasten(eintraege, opt) {
    const k = $("kasten"); k.innerHTML = ""; k.className = "kasten teile";
    eintraege.forEach(function (t) {
      const b = document.createElement("button"); b.className = "teil" + (opt.drehen && t.f !== "kreis" && t.f !== "quadrat" ? " drehbar" : "");
      b.setAttribute("aria-label", text("form." + B.formName(t.f)));
      b.innerHTML = "<svg></svg>"; b.teil = t; b.ablegen = opt.ablegen; t.knopf = b;
      maleTeil(b); greifbar(b, t, opt); k.appendChild(b);
    });
    passeKastenEin();
  }
  function maleTeil(b) {
    const t = b.teil, s = Math.max(t.w, t.h) + 0.3, svg = b.firstChild;
    svg.setAttribute("viewBox", [-s / 2, -s / 2, s, s].join(" "));
    svg.innerHTML = teilSVG(t, A.wer, true);
    // Das Dreh-Zeichen sitzt immer an der Ecke der Form
    const quer = t.rot % 180 !== 0;
    b.style.setProperty("--dx", (quer ? t.h : t.w) / 2 / s); b.style.setProperty("--dy", (quer ? t.w : t.h) / 2 / s);
  }
  function passeKastenEin() {
    const k = $("kasten"), teile = Array.from(k.querySelectorAll(".teil"));
    if (!teile.length || !teile[0].teil) return;
    const groessen = teile.map(function (b) { return kastenGroesse(Math.max(b.teil.w, b.teil.h) + 0.3); }), max = Math.max.apply(null, groessen);
    for (let px = Math.min(150, k.clientHeight - 14); px > 56; px -= 4) {
      teile.forEach(function (b, i) { b.style.setProperty("--g", px * groessen[i] / max + "px"); });
      if (k.scrollHeight <= k.clientHeight + 4 && k.scrollWidth <= k.clientWidth + 1) return;
    }
  }
  // Die Teile fliegen vom Haus in den Kasten
  function teileFallen(teile, orte) {
    if (zeitraffer) return;
    teile.forEach(function (t, i) {
      const o = orte[i], r = t.knopf.getBoundingClientRect(), p = insBild(o.x, o.y), dx = p[0] - r.left - r.width / 2, dy = p[1] - r.top - r.height / 2;
      const s = masstab() * (Math.max(o.w, o.h) + 0.3) / (t.knopf.firstChild.getBoundingClientRect().width || 1), dreh = S.zufall(-200, 200);
      t.knopf.animate([
        { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" },
        { transform: "translate(" + dx * 0.6 + "px," + (dy - window.innerHeight * 0.1) + "px) scale(" + (1 + s) / 2 + ") rotate(" + dreh + "deg)", offset: 0.35 },
        { transform: "none" }], { duration: 800 + i * 40, easing: "ease-in" });
    });
  }

  /* ---------- Gemeinsamer Abschluss ---------- */
  function kommtRaus() {
    // Die Zahl, der das Haus gehört, freut sich davor (sie spricht nicht)
    const f = document.createElement("div"), r = $("bau").getBoundingClientRect(), v = $("bau").viewBox.baseVal, m = masstab();
    f.className = "besitzer"; S.zahlBild(A.wer, f);
    const breit = Math.min(window.innerWidth, window.innerHeight) * 0.2, rechts = r.left + r.width / 2 + v.width * m / 2;
    f.style.left = Math.min(window.innerWidth - breit * 0.6, rechts + breit * 0.35) + "px";
    f.style.top = r.bottom + "px";
    $("spiel").appendChild(f);
  }
  function merkeHaus() {
    $("bau").querySelectorAll(".gezaehlt, .neu, .blinkt, .hilf").forEach(function (e) { e.classList.remove("gezaehlt", "neu", "blinkt", "hilf"); });
    state.strasse.push({ svg: $("bau").innerHTML, sicht: $("bau").getAttribute("viewBox"), wer: A.wer }); }
  async function geschafft(a, schluessel, stimme, merken) {
    state.gesperrt = true; clearTimeout(weckZeit); ziggyWeg();
    if (merken !== false) merkeHaus();
    $("buehne").classList.add("fertig");
    kommtRaus();
    K.spiele("klatschen.mp3"); S.sterne();
    $("erzaehler").classList.add("huepft");
    if (schluessel) blase(schluessel);
    await a.sag([stimme || (state.runde % 2 ? "juhu" : "ja-richtig")], 1900);
    $("erzaehler").classList.remove("huepft");
    naechste();
  }
  function naechste() {
    state.runde++;
    if (state.runde >= state.aufgaben.length) ende(); else neueRunde();
  }

  /* ---------- Auswahl: drei Karten im Kasten ---------- */
  function zeigeKarten(liste, male, wahl) {
    const k = $("kasten"); k.innerHTML = ""; k.className = "kasten karten"; waehle(null);
    liste.forEach(function (x, i) {
      const b = document.createElement("button"); b.className = "wahl"; b.style.animationDelay = i * 0.12 + "s";
      male(b, x.wert, i);
      b.addEventListener("click", function () { if (!state.gesperrt && !b.classList.contains("nein")) { wecker(); wahl(b, x); } });
      k.appendChild(b);
    });
    k.classList.remove("rein"); void k.offsetWidth; k.classList.add("rein");
  }
  function zahlFrage(a, anzahl, schluessel, stimme, zeige, tipp) {
    zeigeKarten(B.zahlKarten(anzahl), function (b, n) { b.classList.add("zahl"); b.setAttribute("aria-label", K.t("zahlwoerter")[n]); S.zahlBild(n, b); }, async function (b, x) {
      if (!x.stimmt) { b.classList.add("nein"); ups(tipp); if (A.zaehltipp) A.zaehltipp(); return; }
      state.gesperrt = true; b.classList.add("ja");
      const c = neuerAblauf();
      await zeige(c);
      // „Super! Genau drei!“ gibt es als Aufnahme von 0 bis 9
      geschafft(c, null, anzahl <= 9 ? "richtig-" + anzahl : null);
    });
    state.gesperrt = false; wecker();
    return frage(a, schluessel, stimme);
  }

  /* ---------- Spielarten ---------- */
  const ART = {};

  // Haus aus Formen: jedes Teil hat seinen Platz
  ART.haus = async function (a) {
    const plaetze = A.teile, offen = new Set(plaetze.keys());
    const zeichne = function (fertig) {
      $("bau").innerHTML = plaetze.map(function (t, i) { return fertig || !offen.has(i) ? "" : schattenSVG(t, 'data-i="' + i + '"'); }).join("") +
        plaetze.map(function (t, i) { return fertig || !offen.has(i) ? '<g data-t="' + i + '">' + teilSVG(t, A.wer) + "</g>" : ""; }).join("");
    };
    sicht($("bau"), kasten(plaetze), 0.12);
    zeichne(true);
    await a.pause(700);
    await ziggyKommt(a);
    zeichne();
    const reihe = S.mische(Array.from(plaetze.keys()));
    const teile = reihe.map(function (i) {
      const t = Object.assign({}, plaetze[i]), p = B.periode(t.f);
      if (A.drehen && p > 90 && Math.random() < 0.7) t.rot = p === 180 ? 90 : eins([90, 180, 270]);
      return t;
    });
    fuelleKasten(teile, { drehen: A.drehen, tipp: tipp, ablegen: ablegen });
    teileFallen(teile, reihe.map(function (i) { return plaetze[i]; }));
    A.hilf = function () {
      const t = teile.find(function (x) { return !x.liegt; }), i = Array.from(offen).find(function (k) { return B.gleicheForm(plaetze[k], t); });
      t.knopf.classList.add("hilf");
      $("bau").querySelector('[data-i="' + i + '"]').classList.add("hilf");
    };
    await ziggyGeht(a);
    state.gesperrt = false; wecker();
    frage(a, A.drehen ? "bau_drehen" : "bau", "bau-das-haus-wieder-auf");

    function tipp(el, t) {
      if (A.drehen && el.classList.contains("drehbar")) drehe(el, t);
      waehle(el);
    }
    function ablegen(t, p, el) {
      const nah = Array.from(offen).map(function (i) { return { i: i, d: Math.hypot(plaetze[i].x - p[0], plaetze[i].y - p[1]) }; }).sort(function (x, y) { return x.d - y.d; });
      const passt = nah.find(function (n) { return B.gleicheForm(plaetze[n.i], t) && n.d < Math.max(1.3, Math.max(t.w, t.h) * 0.5); });
      if (!passt) {
        const k = kasten(plaetze);
        if (p[0] > k.l && p[0] < k.r && p[1] > k.o && p[1] < k.u) { waehle(null); ups("passt_nicht"); }
        return false;
      }
      const ziel = plaetze[passt.i];
      if (!B.gleichGedreht(t.f, t.rot, ziel.rot)) {       // richtige Form, nur verdreht: kein Fehler
        blase("dreh"); K.spiele("bau-dreh.mp3"); el.classList.remove("wackelt"); void el.offsetWidth; el.classList.add("wackelt");
        return false;
      }
      offen.delete(passt.i); t.liegt = true; waehle(null); el.classList.add("liegt");
      zeichne();
      $("bau").querySelector('[data-t="' + passt.i + '"]').classList.add("neu");
      gelegt(t.f, plaetze.length - offen.size);
      if (!offen.size) hausFertig();
      return true;
    }
    async function hausFertig() {
      state.gesperrt = true;
      const c = neuerAblauf();
      if (!A.was) { await c.pause(500); geschafft(c, "haus_steht"); return; }
      await c.pause(800);
      A.zaehltipp = function () {
        plaetze.forEach(function (t, i) { if (passt(t)) { const g = $("bau").querySelector('[data-t="' + i + '"]'); g.classList.remove("blinkt"); void g.getBoundingClientRect(); g.classList.add("blinkt"); } });
      };
      A.hilf = A.zaehltipp;
      zahlFrage(c, A.anzahl, "wie_viele_" + A.was, "wie-viele-" + A.was, async function (d) {
        blase("nur_" + A.was);
        let n = 0;
        for (let i = 0; i < plaetze.length; i++) if (passt(plaetze[i])) {
          n++;
          $("bau").querySelector('[data-t="' + i + '"]').classList.add("gezaehlt");
          $("bau").insertAdjacentHTML("beforeend", '<text class="zaehler" x="' + plaetze[i].x + '" y="' + (plaetze[i].y + (plaetze[i].f === "dreieck" ? plaetze[i].h * 0.2 : 0) - versatz(plaetze[i])) + '">' + n + "</text>");
          K.spiele("zaehl-ding-" + n + ".mp3");
          await d.pause(550);
        }
        await d.pause(250);
        $("bau").querySelectorAll(".zaehler").forEach(function (x) { x.remove(); });
      }, "zaehl_nochmal");
    }
    function passt(t) { return A.was === "viereck" ? B.istViereck(t.f) : B.formName(t.f) === A.was; }
    // Auf der großen Wand steht die Zahl oben, damit sie nicht auf der Tür liegt
    function versatz(t) { return t.r === "wand" && t.h > 2.4 ? t.h / 2 - 0.75 : 0; }
  };
  function drehe(el, t) {
    t.rot = (t.rot + 90) % 360; K.spiele("bau-dreh.mp3");
    maleTeil(el);
    if (!zeitraffer) el.firstChild.animate([{ transform: "rotate(-90deg)" }, { transform: "none" }], { duration: 180, easing: "ease-out" });
  }
  function gelegt(f, nr) {
    K.spiele("bau-klick.mp3"); K.spiele("zaehl-ding-" + Math.min(10, nr) + ".mp3");
    wort(text("form." + B.formName(f)));
  }

  // Nur der Schatten: jede Lösung zählt, die ihn genau ausfüllt
  ART.schatten = async function (a) {
    const loesung = A.teile, schatten = new Set([].concat.apply([], loesung.map(B.viertel)));
    let linien = false;
    const teile = S.mische(loesung.map(function (t) { return Object.assign({}, t, { liegt: null }); }));
    const zeichne = function (fertig) {
      const liegt = fertig ? loesung : teile.map(function (t) { return t.liegt; }).filter(Boolean);
      $("bau").innerHTML = (fertig ? "" : '<g class="ganzer-schatten">' + loesung.map(function (t) { return schattenSVG(t); }).join("") + "</g>" + (linien ? loesung.map(function (t) { return schattenSVG(t, 'data-linie="1"'); }).join("") : "")) +
        liegt.map(function (t) { return teilSVG(t, A.wer); }).join("");
      if (!fertig) teile.filter(function (t) { return t.liegt; }).forEach(function (t, i) { greifbar($("bau").querySelectorAll(".stein")[i], t, liegend); });
    };
    sicht($("bau"), kasten(loesung), 0.12);
    zeichne(true);
    await a.pause(700);
    await ziggyKommt(a);
    const orte = teile.map(function (t) { return { x: t.x, y: t.y, w: t.w, h: t.h }; });
    teile.forEach(function (t) { const p = B.periode(t.f); if (p > 90 && Math.random() < 0.7) t.rot = (t.rot + (p === 180 ? 90 : eins([90, 180, 270]))) % 360; });
    const imKasten = { drehen: true, tipp: function (el, t) { if (el.classList.contains("drehbar")) drehe(el, t); waehle(el); }, ablegen: ablegen };
    // Ein Teil, das schon liegt: antippen nimmt es heraus (außer ein anderes ist ausgewählt), ziehen legt es um
    const liegend = { tipp: function (el, t) { if (!gewaehlt) nimm(t); }, ablegen: function (t, p) { t.liegt = null; const ok = ablegen(t, p, t.knopf); if (!ok) nimm(t); return ok; } };
    zeichne();
    fuelleKasten(teile, imKasten);
    const lampe = document.createElement("button"); lampe.className = "lampe"; lampe.setAttribute("aria-label", text("tipp"));
    lampe.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 21h6M9.5 18h5M12 2.5a6.5 6.5 0 0 0-4 11.6c1 .8 1.5 1.8 1.5 3h5c0-1.2.5-2.2 1.5-3a6.5 6.5 0 0 0-4-11.6z" fill="#FFD21F" stroke="#2b2b2b" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    lampe.addEventListener("click", function (e) {
      e.stopPropagation();
      if (state.gesperrt || linien) return;
      linien = true; lampe.classList.add("an");
      if (!state.rundeFehler) { state.rundeFehler = true; state.fehler++; }   // der Tipp zählt wie ein Versuch
      K.spiele("primzahl-funkeln.mp3"); blase("linien"); zeichne(); wecker();
    });
    $("buehne").appendChild(lampe);
    teileFallen(teile, orte);
    A.hilf = function () { if (!linien) lampe.classList.add("hilf"); };
    await ziggyGeht(a);
    state.gesperrt = false; wecker();
    frage(a, "schatten", "bau-das-haus-wieder-auf");

    function nimm(t) { t.liegt = null; t.knopf.classList.remove("liegt", "weg"); zeichne(); K.spiele("huepf.mp3"); }
    function belegt(ohne) { return new Set([].concat.apply([], teile.filter(function (t) { return t.liegt && t !== ohne; }).map(function (t) { return B.viertel(t.liegt); }))); }
    function ablegen(t, p, el) {
      const voll = belegt(t);
      // Der nächste Rasterplatz, an dem das Teil ganz im freien Schatten liegt
      let best = null;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const q = B.einrasten(t, p[0] + dx * 0.6, p[1] + dy * 0.6), d = Math.hypot(q.x - p[0], q.y - p[1]);
        if (d < 0.95 && (!best || d < best.d) && B.viertel(q).every(function (v) { return schatten.has(v) && !voll.has(v); })) best = { q: q, d: d };
      }
      if (!best) { blase("passt_hier_nicht"); K.spiele("plumps.mp3"); return false; }  // ausprobieren kostet nichts
      delete best.q.knopf; delete best.q.liegt; t.liegt = best.q; waehle(null); el.classList.add("liegt");
      zeichne();
      const da = teile.filter(function (x) { return x.liegt; }).length;
      gelegt(t.f, da);
      if (da === teile.length) { state.gesperrt = true; const c = neuerAblauf(); c.pause(500).then(function () { geschafft(c, "haus_steht"); }); }
      return true;
    }
  };

  // Spiegelbild: Steine auf die andere Seite der Spiegelachse
  ART.spiegel = async function (a) {
    const v = A.achse === "v", W = A.W, H = A.H, breit = v ? 2 * W : W, hoch = v ? H : 2 * H, fehlt = new Set(A.fehlt);
    const ort = function (k) { const p = k.split(",").map(Number); return { x: p[0] + 0.5, y: p[1] + 0.5 }; };
    const stein = function (t, k) { return Object.assign({ w: 1, h: 1 }, t, ort(k)); };
    const gegen = function (k) { const p = k.split(",").map(Number); return String(B.spiegelPlatz(p[0], p[1], W, H, A.achse)); };
    let zeigeNetz = false;
    const zeichne = function (fertig) {
      let h = "";
      if (!v) h += '<path class="wasser" d="M' + -1.6 + " " + H + "h" + (breit + 3.2) + "v" + (H + 0.4) + "q0 .5 -.5 .5h-" + (breit + 2.2) + 'q-.5 0 -.5 -.5z"/>';
      if (zeigeNetz && !fertig) {
        for (let r = 0; r < hoch; r++) for (let c = 0; c < breit; c++) {
          const drueben = v ? c >= W : r >= H;
          h += '<rect class="feld' + (drueben ? " frei" : "") + '" data-k="' + c + "," + r + '" x="' + c + '" y="' + r + '" width="1" height="1"/>';
        }
      }
      Object.keys(A.halb).forEach(function (k) { h += '<g data-t="' + k + '">' + teilSVG(stein(A.halb[k], k), A.wer) + "</g>"; });
      Object.keys(A.ziel).forEach(function (k) { if (fertig || !fehlt.has(k)) h += '<g data-t="' + k + '" class="' + (v ? "" : "nass") + '">' + teilSVG(stein(A.ziel[k], k), A.wer) + "</g>"; });
      if (!v) h += '<path class="wellen" d="' + [0.35, 1.3, 2.3].map(function (y, i) { return "M" + (-1 + i * 0.4) + " " + (H + y) + "q.4 -.2 .8 0t.8 0M" + (breit - 0.4 - i * 0.3) + " " + (H + y + 0.3) + "q.4 -.2 .8 0t.8 0"; }).join("") + '"/>';
      h += v ? '<path class="achse" d="M' + W + " -.5V" + (H + 0.35) + '"/>' : '<path class="achse" d="M-1.2 ' + H + "H" + (breit + 1.2) + '"/>';
      $("bau").innerHTML = h;
    };
    sicht($("bau"), { l: v ? 0 : -1.2, r: v ? breit : breit + 1.2, o: -0.4, u: hoch + (v ? 0.2 : 0.5) }, 0.12);
    zeichne(true);
    $("buehne").classList.toggle("see", !v);
    await a.pause(700);
    await ziggyKommt(a);
    zeigeNetz = true; zeichne();
    const arten = A.arten.map(function (t) { return Object.assign({ w: 1, h: 1, x: 0, y: 0 }, t); });
    fuelleKasten(arten, { tipp: function (el) { waehle(el); K.spiele("bau-klick.mp3"); }, ablegen: ablegen });
    teileFallen(arten, arten.map(function (t) { const k = A.fehlt.find(function (x) { return B.artVon(A.ziel[x]) === B.artVon(t); }) || A.fehlt[0]; return Object.assign({ w: 1, h: 1 }, ort(k)); }));
    A.hilf = function () { const k = Array.from(fehlt)[0]; zeigePaar(gegen(k), k); };
    await ziggyGeht(a);
    state.gesperrt = false; wecker();
    frage(a, v ? "spiegel" : "wasser", v ? "bau-das-spiegelbild" : "bau-das-spiegelbild-im-wasser");

    // Leuchtet auf: der Stein hier und sein Platz drüben, gleich weit von der Achse
    function zeigePaar(k, drueben) {
      $("bau").querySelectorAll(".paar").forEach(function (x) { x.remove(); });
      const p = ort(k), q = ort(drueben);
      $("bau").insertAdjacentHTML("beforeend", '<g class="paar"><path d="M' + p.x + " " + p.y + "L" + q.x + " " + q.y + '"/><rect x="' + (p.x - 0.5) + '" y="' + (p.y - 0.5) + '" width="1" height="1"/><rect x="' + (q.x - 0.5) + '" y="' + (q.y - 0.5) + '" width="1" height="1"/></g>');
      setTimeout(function () { $("bau").querySelectorAll(".paar").forEach(function (x) { x.remove(); }); }, 2600);
    }
    function ablegen(t, p, el) {
      el.classList.remove("weg");                       // im Baukasten gibt es von jeder Sorte genug
      const c = Math.floor(p[0]), r = Math.floor(p[1]), k = c + "," + r;
      if (c < 0 || r < 0 || c >= breit || r >= hoch || !(v ? c >= W : r >= H)) return false;
      if (A.ziel[k] && !fehlt.has(k)) return false;     // hier steht schon ein Stein
      if (!A.ziel[k] || B.artVon(A.ziel[k]) !== B.artVon(t)) {
        const da = document.createElementNS("http://www.w3.org/2000/svg", "g"); da.setAttribute("class", "faellt"); da.innerHTML = teilSVG(stein(t, k), A.wer);
        $("bau").appendChild(da); setTimeout(function () { da.remove(); }, 700);
        zeigePaar(gegen(k), k);
        ups(!A.ziel[k] ? "spiegel_leer" : A.ziel[k].f === t.f && t.f === "ecke" ? "spiegel_ecke" : "spiegel_tipp");
        return true;
      }
      fehlt.delete(k); zeichne();
      $("bau").querySelector('[data-t="' + k + '"]').classList.add("neu");
      K.spiele("bau-klick.mp3"); K.spiele("zaehl-ding-" + (A.fehlt.length - fehlt.size) + ".mp3");
      if (!fehlt.size) {
        state.gesperrt = true; waehle(null);
        const x = neuerAblauf();
        x.pause(400).then(function () { zeichne(true); geschafft(x, v ? "spiegel_fertig" : "wasser_fertig"); });
      }
      return true;
    }
  };

  /* ---------- Würfel ---------- */
  const CX = 0.866;
  function wp(c, r, z) { return n2((c - r) * CX) + "," + n2((c + r) / 2 - z); }
  function wuerfelSVG(h, wer, opt) {
    const n = h.length, f = K.ZAHLFARBEN[wer], oben = mische(f, "#ffffff", 0.55), links = mische(f, "#ffffff", 0.15), rechts = mische(f, "#000000", 0.18);
    const flaeche = function (p, fuell, kl) { return '<polygon class="' + (kl || "") + '" points="' + p.join(" ") + '" fill="' + fuell + '" stroke="#2b2b2b" stroke-width=".045" stroke-linejoin="round"/>'; };
    let s = '<polygon points="' + [wp(-0.25, -0.25, -0.06), wp(n + 0.25, -0.25, -0.06), wp(n + 0.25, n + 0.25, -0.06), wp(-0.25, n + 0.25, -0.06)].join(" ") + '" fill="#d9a066" stroke="#2b2b2b" stroke-width=".06" stroke-linejoin="round"/>' +
      '<polygon points="' + [wp(-0.25, n + 0.03, -0.06), wp(n + 0.25, n + 0.03, -0.06), wp(n + 0.25, n + 0.25, -0.06), wp(-0.25, n + 0.25, -0.06)].join(" ") + '" fill="#ff5fa2" stroke="#2b2b2b" stroke-width=".04" stroke-linejoin="round"/>';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) s += '<g data-c="' + c + '" data-r="' + r + '">' + flaeche([wp(c, r, 0), wp(c + 1, r, 0), wp(c + 1, r + 1, 0), wp(c, r + 1, 0)], "#f7e3c3", "boden") + "</g>";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (let z = 0; z < h[r][c]; z++) {
      const neu = opt && opt.neu && opt.neu[0] === c && opt.neu[1] === r && z === h[r][c] - 1;
      s += '<g class="wuerfel' + (neu ? " neu" : "") + '" data-c="' + c + '" data-r="' + r + '" data-z="' + z + '">' +
        flaeche([wp(c, r, z + 1), wp(c + 1, r, z + 1), wp(c + 1, r + 1, z + 1), wp(c, r + 1, z + 1)], oben) +
        flaeche([wp(c, r + 1, z + 1), wp(c + 1, r + 1, z + 1), wp(c + 1, r + 1, z), wp(c, r + 1, z)], links) +
        flaeche([wp(c + 1, r, z + 1), wp(c + 1, r + 1, z + 1), wp(c + 1, r + 1, z), wp(c + 1, r, z)], rechts) + "</g>";
    }
    // Pfeil: hier ist vorne
    const m = [(n / 2 - n - 0.75) * CX, (n / 2 + n + 0.75) / 2];
    return s + '<g class="vorne" transform="translate(' + n2(m[0]) + " " + n2(m[1]) + ')"><path d="M-.42 .28L.02 .02M-.2 -.02L.04 .01L-.08 .24" fill="none" stroke="#d81b72" stroke-width=".13" stroke-linecap="round" stroke-linejoin="round"/><text x="-.35" y=".72">' + text("vorne") + "</text></g>";
  }
  function wuerfelSicht(n, hoch) { sicht($("bau"), { l: -(n + 0.25) * CX, r: (n + 0.25) * CX, o: -hoch, u: n + 0.62 }, 0.08); }
  // Grundriss von oben: jede Zahl sagt, wie hoch dort gebaut wird
  function planHTML(h) {
    return '<span class="grundriss" style="--n:' + h.length + '">' + h.map(function (z, r) {
      return z.map(function (x, c) { return '<i data-c="' + c + '" data-r="' + r + '">' + (x ? '<img src="' + S.figurBilder(x)[0] + '" alt="' + x + '" draggable="false">' : "") + "</i>"; }).join("");
    }).join("") + '</span><b class="kante">' + text("vorne") + "</b>";
  }
  function ansichtSVG(v) {
    const f = mische(K.ZAHLFARBEN[A.wer], "#ffffff", 0.15); let s = "";
    v.forEach(function (n, c) { for (let z = 0; z < n; z++) s += '<rect x="' + c + '" y="' + (-z - 1) + '" width="1" height="1" fill="' + f + '" stroke="#2b2b2b" stroke-width=".07"/>'; });
    return '<svg viewBox="-.2 -3.2 ' + (v.length + 0.4) + ' 3.5"><path d="M-.15 0H' + (v.length + 0.15) + '" stroke="#ff5fa2" stroke-width=".18"/>' + s + "</svg>";
  }

  ART.wuerfel = async function (a) {
    const ziel = A.h, n = ziel.length, da = ziel.map(function (z) { return z.map(function () { return 0; }); }), MAX = Math.max.apply(null, [].concat.apply([], ziel)) + 1;
    let nehmen = false;
    $("plan").innerHTML = '<span class="nadel"></span><span class="titel plan-titel">' + text("bauplan") + "</span>" + planHTML(ziel); $("plan").hidden = false;
    $("buehne").classList.add("mitplan");
    const zeichne = function (neu) { $("bau").innerHTML = wuerfelSVG(da, A.wer, { neu: neu }); };
    wuerfelSicht(n, MAX - 0.6);
    $("bau").innerHTML = wuerfelSVG(ziel, A.wer);
    await a.pause(700);
    await ziggyKommt(a);
    $("bau").classList.add("faellt-um");
    await a.pause(650);
    $("bau").classList.remove("faellt-um");
    zeichne();
    await ziggyGeht(a);
    const k = $("kasten"); k.innerHTML = ""; k.className = "kasten werkzeug";
    const eins1 = '<svg viewBox="-1.1 -1.2 2.2 2.4">', w1 = wuerfelSVG([[1]], A.wer).replace(/^<polygon[^>]*><polygon[^>]*>/, "").replace(/<g class="vorne".*$/, "");
    const werkzeug = [["dazu", "+"], ["weg", "−"]].map(function (x) {
      const b = document.createElement("button"); b.className = "wahl " + x[0]; b.setAttribute("aria-label", text("wuerfel_" + x[0]));
      b.innerHTML = eins1 + w1 + "</svg><b>" + x[1] + "</b>"; k.appendChild(b); return b;
    });
    const modus = function (weg) { nehmen = weg; werkzeug[0].classList.toggle("gewaehlt", !weg); werkzeug[1].classList.toggle("gewaehlt", weg); };
    werkzeug.forEach(function (b, i) { b.addEventListener("click", function () { modus(i === 1); K.spiele("bau-klick.mp3"); wecker(); }); });
    modus(false);
    const ok = document.createElement("button"); ok.className = "knopf gruen pruefen"; ok.setAttribute("aria-label", text("fertig"));
    ok.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L20 6.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; k.appendChild(ok);
    A.tippBau = function (ziel1) {
      const g = ziel1.closest("[data-c]"); if (!g) return;
      const c = +g.dataset.c, r = +g.dataset.r; wecker();
      if (nehmen) { if (da[r][c]) { da[r][c]--; K.spiele("huepf.mp3"); zeichne(); } return; }
      if (da[r][c] >= MAX) { K.spiele("plumps.mp3"); return; }
      da[r][c]++; K.spiele("bau-klick.mp3"); K.spiele("zaehl-ding-" + da[r][c] + ".mp3"); zeichne([c, r]);
    };
    ok.addEventListener("click", async function () {
      if (state.gesperrt) return;
      const falsch = [];
      ziel.forEach(function (z, r) { z.forEach(function (x, c) { if (x !== da[r][c]) falsch.push([c, r]); }); });
      if (falsch.length) {
        ups(B.summe(da) ? "plan_tipp" : "noch_leer");
        blinke(falsch[0]);
        return;
      }
      state.gesperrt = true; A.tippBau = null; zeichne();
      const c = neuerAblauf(); S.sterne(); K.spiele("klatschen.mp3"); blase("plan_fertig");
      await c.pause(1300);
      A.hilf = null;
      A.zaehltipp = function () { $("plan").classList.remove("leuchtet"); void $("plan").offsetWidth; $("plan").classList.add("leuchtet"); };
      zahlFrage(c, A.anzahl, "wie_viele_wuerfel", "wie-viele-wuerfel", async function (d) {
        // Turm für Turm, so wie die Zahlen im Bauplan stehen
        const alle = [];
        ziel.forEach(function (z, r) { z.forEach(function (x, c1) { if (x) alle.push([c1, r, x]); }); });
        const rechnung = [];
        for (const t of alle) {
          rechnung.push(t[2]); $("auftrag-text").textContent = rechnung.join(" + ");
          feld(t).classList.add("dran");
          $("bau").querySelectorAll('.wuerfel[data-c="' + t[0] + '"][data-r="' + t[1] + '"]').forEach(function (w) { w.classList.add("gezaehlt"); });
          K.spiele("zaehl-ding-" + t[2] + ".mp3");
          await d.pause(420);
        }
        $("auftrag-text").textContent = rechnung.join(" + ") + " = " + A.anzahl;
      }, "zaehl_plan");
    });
    const feld = function (p) { return $("plan").querySelector('[data-c="' + p[0] + '"][data-r="' + p[1] + '"]'); };
    const blinke = function (p) {
      [feld(p)].concat(Array.from($("bau").querySelectorAll('[data-c="' + p[0] + '"][data-r="' + p[1] + '"]'))).forEach(function (e) { e.classList.remove("blinkt"); void e.getBoundingClientRect(); e.classList.add("blinkt"); });
    };
    A.hilf = function () { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (da[r][c] !== ziel[r][c]) { blinke([c, r]); return; } ok.classList.add("hilf"); };
    state.gesperrt = false; wecker();
    frage(a, "wuerfel", "bau-nach-dem-bauplan");
  };

  function wuerfelHaus() { wuerfelSicht(A.h.length, 2.9); $("bau").innerHTML = wuerfelSVG(A.h, A.wer); }
  ART.plan = async function (a) {
    wuerfelHaus();
    zeigeKarten(A.karten, function (b, h, i) { b.classList.add("riss"); b.setAttribute("aria-label", text("bauplan") + " " + (i + 1)); b.innerHTML = planHTML(h); }, function (b, x) {
      if (x.stimmt) { b.classList.add("ja"); state.gesperrt = true; geschafft(neuerAblauf(), "plan_passt"); return; }
      b.classList.add("nein"); ups("plan_tipp");
      // Zeigt ein Feld, an dem Plan und Haus verschieden sind
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (x.wert[r][c] !== A.h[r][c]) {
        b.querySelector('[data-c="' + c + '"][data-r="' + r + '"]').classList.add("blinkt");
        $("bau").querySelectorAll('[data-c="' + c + '"][data-r="' + r + '"]').forEach(function (e) { e.classList.remove("blinkt"); void e.getBoundingClientRect(); e.classList.add("blinkt"); });
        return;
      }
    });
    state.gesperrt = false; wecker();
    frage(a, "welcher_plan", "welcher-bauplan-passt");
  };
  ART.ansicht = async function (a) {
    wuerfelHaus();
    A.hilf = function () { $("bau").querySelector(".vorne").classList.add("hilf"); };
    zeigeKarten(A.karten, function (b, v, i) { b.setAttribute("aria-label", text("ansicht") + " " + (i + 1)); b.innerHTML = ansichtSVG(v); }, function (b, x) {
      if (x.stimmt) { b.classList.add("ja"); state.gesperrt = true; geschafft(neuerAblauf(), "ansicht_passt"); return; }
      b.classList.add("nein"); ups("ansicht_tipp"); A.hilf();
    });
    state.gesperrt = false; wecker();
    frage(a, "von_vorne", "was-siehst-du-von-vorne");
  };

  // Würfelnetze: die gewählte Karte faltet sich wirklich zusammen
  function netzSVG(z) {
    const b = Math.max.apply(null, z.map(function (p) { return p[0]; })) + 1, h = Math.max.apply(null, z.map(function (p) { return p[1]; })) + 1, f = mische(K.ZAHLFARBEN[A.wer], "#ffffff", 0.3);
    return '<svg viewBox="' + [(b - 4) / 2 - 0.1, (h - 4) / 2 - 0.1, 4.2, 4.2].join(" ") + '">' + z.map(function (p) { return '<rect x="' + p[0] + '" y="' + p[1] + '" width="1" height="1" fill="' + f + '" stroke="#2b2b2b" stroke-width=".07"/>'; }).join("") + "</svg>";
  }
  function baueNetz(z) {
    const box = $("falten"), baum = B.netzBaum(z), f = mische(K.ZAHLFARBEN[A.wer], "#ffffff", 0.3);
    box.innerHTML = '<div class="dreh"></div>';
    function flaeche(k) {
      const d = document.createElement("div"); d.className = "flaeche3d" + (k.richtung === undefined ? "" : " d" + k.richtung) + (k.doppelt ? " doppelt" : "");
      d.style.background = f + "cc";
      k.kinder.forEach(function (x) { d.appendChild(flaeche(x)); });
      return d;
    }
    const xs = z.map(function (p) { return p[0]; }), ys = z.map(function (p) { return p[1]; }), dreh = box.firstChild, w = flaeche(baum.wurzel);
    dreh.style.setProperty("--dx", (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2 - baum.wurzel.z[0]);
    dreh.style.setProperty("--dy", (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 - baum.wurzel.z[1]);
    dreh.appendChild(w); box.hidden = false; box.className = "falten"; void box.offsetWidth;
    return baum;
  }
  ART.netz = async function (a) {
    $("bau").innerHTML = "";
    const stehen = A.karten.find(function (k) { return k.stimmt; });
    // Zuerst sieht man, was entstehen soll: ein Würfel
    baueNetz(stehen.wert); $("falten").classList.add("zu", "still");
    zeigeKarten(A.karten, function (b, z, i) { b.setAttribute("aria-label", text("netz") + " " + (i + 1)); b.innerHTML = netzSVG(z); }, async function (b, x) {
      state.gesperrt = true; waehle(b);
      const c = neuerAblauf(); $("auftrag-text").textContent = text("falten");
      baueNetz(x.wert);
      await c.pause(450);
      K.spiele("bau-falten.mp3");
      $("falten").classList.add("zu");
      await c.pause(1500);
      waehle(null);
      if (x.stimmt) { b.classList.add("ja"); $("falten").classList.add("ganz"); geschafft(c, "netz_fertig", null, false); return; }
      b.classList.add("nein"); $("falten").classList.add("zeig");
      state.gesperrt = false;
      ups("netz_doppelt");
      setTimeout(function () { if ($("falten").classList.contains("zeig")) $("falten").classList.remove("zu"); }, 2600);
    });
    state.gesperrt = false; wecker();
    frage(a, "welches_netz", "welches-netz-wird-ein-wuerfel");
  };

  /* ---------- Runde, Start, Ende ---------- */
  function eins(l) { return l[Math.floor(Math.random() * l.length)]; }
  function aufraeumen() {
    clearTimeout(weckZeit); ziggyWeg(); waehle(null);
    if (zug && zug.geist) zug.geist.remove();
    zug = null;
    document.querySelectorAll(".besitzer, .geist, .lampe").forEach(function (e) { e.remove(); });
    const f = $("frech"); f.getAnimations().forEach(function (x) { x.cancel(); }); f.className = "frech"; f.style.transform = "";
    $("buehne").className = "buehne"; $("bau").setAttribute("class", "bau"); $("bau").innerHTML = "";
    $("plan").hidden = true; $("plan").className = "plan"; $("falten").hidden = true; $("kasten").innerHTML = ""; $("kasten").className = "kasten";
    $("wort").classList.remove("zeigt"); $("erzaehler").classList.remove("huepft");
  }
  function neueRunde() {
    aufraeumen();
    const a = neuerAblauf();
    state.gesperrt = true; state.rundeFehler = false; state.frage = null;
    A = Object.assign({}, state.aufgaben[state.runde]);
    fein = { schatten: 0.6, spiegel: 0.4 }[A.art] || 1;
    $("fortschritt").innerHTML = state.aufgaben.map(function (_, i) { return '<i class="' + (i < state.runde ? "fertig" : i === state.runde ? "dran" : "") + '"></i>'; }).join("");
    $("spiel").dataset.art = A.art;
    if (["haus", "schatten", "spiegel", "wuerfel"].indexOf(A.art) >= 0) blase("oh_nein");
    ART[A.art](a);
  }
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0; state.strasse = [];
    state.aufgaben = B.macheAufgaben(stufe);
    S.zeige("spiel");
    neueRunde();
  }
  async function ende() {
    aufraeumen();
    const a = neuerAblauf();
    // Die Dorfstraße mit allen Häusern, die wieder stehen
    $("strasse").innerHTML = "";
    state.strasse.forEach(function (h, i) {
      const d = document.createElement("div"); d.className = "nachbar"; d.style.animationDelay = i * 0.2 + "s";
      d.innerHTML = '<svg viewBox="' + h.sicht + '">' + h.svg + "</svg><span></span>";
      S.zahlBild(h.wer, d.lastChild); $("strasse").appendChild(d);
    });
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne(SPIEL, state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne(SPIEL);
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    await a.pause(1500);
    a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() { neuerAblauf(); state.gesperrt = true; aufraeumen(); S.zeige("start"); }

  // Startbild und kleine Bilder auf den Stufen-Knöpfen
  function startBilder() {
    fein = 1;
    const h = B.haus(B.VORSCHULE[1][0]); sicht($("start-haus"), kasten(h), 0.12); $("start-haus").innerHTML = h.map(function (t) { return teilSVG(t, 5); }).join("");
    const bild = {
      leicht: [{ f: "kreis", x: 1, y: 1, w: 1.7, h: 1.7, rot: 0, r: "fenster" }, { f: "dreieck", x: 3, y: 1, w: 1.9, h: 1.7, rot: 0, r: "dach" }, { f: "quadrat", x: 5, y: 1, w: 1.7, h: 1.7, rot: 0, r: "wand" }].map(function (t) { return teilSVG(t, 1); }).join(""),
      mittel: B.schattenTeile(B.SCHATTEN[0][1]).map(function (t) { return teilSVG(Object.assign({}, t, { x: t.x * 0.5 + 2, y: t.y * 0.5, w: t.w * 0.5, h: t.h * 0.5 }), 4); }).join(""),
      schwer: [["ecke", 2.5, 0.5, 270, "dach"], ["quadrat", 2.5, 1.5, 0, "wand"]].map(function (t) { return teilSVG({ f: t[0], x: t[1], y: t[2], w: 1, h: 1, rot: t[3], r: t[4] }, 7); }).join("") + '<path class="achse" d="M3 -.1V2.1"/><g opacity=".4">' + [["ecke", 3.5, 0.5, 0, "dach"], ["quadrat", 3.5, 1.5, 0, "wand"]].map(function (t) { return teilSVG({ f: t[0], x: t[1], y: t[2], w: 1, h: 1, rot: t[3], r: t[4] }, 7); }).join("") + "</g>",
      profi: '<g transform="translate(3 .95) scale(.62)">' + wuerfelSVG([[2, 1], [1, 1]], 2).replace(/^<polygon[^>]*><polygon[^>]*>/, "").replace(/<g class="vorne".*$/, "") + "</g>"
    };
    document.querySelectorAll(".stufe").forEach(function (b) { b.querySelector(".stufe-bild").innerHTML = '<svg viewBox="0 -.15 6 2.3">' + bild[b.dataset.stufe] + "</svg>"; });
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["huepf.mp3", "falsch-ups.mp3", "klatschen.mp3", "bau-krach.mp3", "bau-klick.mp3", "bau-dreh.mp3"]);
    startBilder();
    S.zeigeStufenSterne(SPIEL);
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    // Tipp auf den Bau: ausgewähltes Teil ablegen oder Würfel setzen
    $("buehne").addEventListener("click", function (e) {
      if (state.gesperrt || !$("bau").getScreenCTM()) return;
      if (A.tippBau) { A.tippBau(e.target); return; }
      if (gewaehlt && gewaehlt.teil) { const k = gewaehlt; wecker(); k.ablegen(k.teil, insBau(e.clientX, e.clientY), k); }
    });
    window.addEventListener("resize", passeKastenEin);
    $("sprechblase").addEventListener("click", function () { if (!state.gesperrt && state.frage) frage(neuerAblauf(), state.frage[0], state.frage[1]); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
  });

  // Nur für Tests
  window.__bauplan = { state: state, aufgabe: function () { return A; } };
})();
