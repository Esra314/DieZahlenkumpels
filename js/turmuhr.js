/* Spiel: Lucas' Turmuhr
   Die Turmuhr auf dem Dorfplatz ist stehen geblieben. Das Kind begleitet Lucas durch einen Tag
   und stellt die Uhr passend zu jeder Szene. Danach läuft sie wieder und die Glocke schlägt.
   Vorschule „tag“: Bilder in die Reihenfolge des Tages bringen.
   1. Klasse „voll“: volle Stunden, nur der kurze Zeiger.
   2. Klasse „halb“: halb, Viertel nach, Viertel vor. „minuten“: Fünferschritte, 24-Stunden-Zeit.
   3. Klasse „dauer“: Zeitspannen – Ende, Dauer oder Anfang finden.
   Mathe-Regel: Alles rechnet in Minuten seit Mitternacht. Die beiden Zeiger hängen zusammen wie bei
   einer echten Uhr (uhr.t bestimmt beide), Schild, Zeiger und Glockenschläge kommen aus derselben Zahl.
   Stimme: nur Lucas' eigene Aufnahmen, nie die Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, Z = window.TurmSzenen;
  const $ = function (id) { return document.getElementById(id); };
  const ROT = "#e23d4f", BLAU = "#2f6fe0";
  const RUNDEN = 8, H12 = 720;

  // Lucas' Tag: wann etwas sein kann (Minuten seit Mitternacht), in der Reihenfolge des Tages
  const TAG = [
    ["aufstehen", 360, 435], ["fruehstueck", 405, 480], ["schule", 480, 540], ["pause", 570, 630], ["malen", 645, 705],
    ["mittag", 720, 795], ["hausaufgaben", 840, 900], ["eis", 915, 960], ["fussball", 960, 1035], ["baden", 1050, 1095],
    ["abendessen", 1080, 1140], ["vorlesen", 1140, 1200], ["schlafen", 1200, 1260]
  ];
  // Diese Szenen haben eine Dauer (für „Wie lange?“)
  const MIT_DAUER = ["fruehstueck", "pause", "malen", "mittag", "hausaufgaben", "fussball", "baden", "abendessen", "vorlesen"];
  // Eindeutige Reihenfolge für die Vorschule
  const FOLGE = ["aufstehen", "fruehstueck", "schule", "mittag", "abendessen", "vorlesen", "schlafen"];
  const FOLGE_ZEIT = { aufstehen: 420, fruehstueck: 480, schule: 540, mittag: 720, abendessen: 1080, vorlesen: 1140, schlafen: 1200 };
  // Was man in der Szene hört
  const SZENENTON = { aufstehen: "szene-wecker", fruehstueck: "mampf", schule: "szene-schulglocke", pause: "mampf", malen: "szene-stift", mittag: "mampf",
    hausaufgaben: "szene-stift", eis: "mampf", fussball: "szene-ball", baden: "szene-blubbern", abendessen: "mampf", vorlesen: "szene-blaettern", schlafen: "szene-schnarchen" };
  const LECKER = ["fruehstueck", "mittag", "eis", "abendessen"];

  const state = { stufe: "voll", runde: 0, fehler: 0, versuche: 0, aufgaben: [], gesperrt: true, eilig: false };
  function T(schluessel, werte) { return K.t("spiele.turmuhr." + schluessel, werte); }
  function mod(a, b) { return ((a % b) + b) % b; }

  /* ---------- Uhrzeiten ---------- */
  function stunde12(t) { return mod(Math.floor(t / 60) + 11, 12) + 1; }
  function digital(t) { t = mod(t, 1440); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); }
  // Art der Uhrzeit: voll, halb, nach, vor – und welche Stunde man dabei nennt
  function art(t) { return { 0: "voll", 15: "nach", 30: "halb", 45: "vor" }[mod(t, 60)]; }
  function genannteStunde(t) { return mod(t, 60) >= 30 ? stunde12(t + 60) : stunde12(t); }
  function zahlwort(n) { return K.t("zahlwoerter")[n]; }
  function zeitText(t, stufe) {
    if (stufe === "minuten" || stufe === "dauer") return digital(t) + " Uhr";
    const a = art(t), n = genannteStunde(t);
    return a === "voll" ? n + " Uhr" : T("zeit_" + a, { stunde: zahlwort(n) });
  }

  /* ---------- Ablauf & Stimme ---------- */
  let ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(v) { return new Promise(function (r) { v.then(function (w) { if (nr === ablauf) r(w); }); }); }
    return {
      gilt: function () { return nr === ablauf; },
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, state.eilig ? Math.min(ms, 60) : ms); })); },
      sag: function (namen, ms) {
        const da = kannSagen(namen);
        const stimme = da ? K.sprich("", pfade(namen)) : Promise.resolve();
        const hoechstens = new Promise(function (r) { setTimeout(r, 6000); });
        return weiter(Promise.all([Promise.race([stimme, hoechstens]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      }
    };
  }
  function pfade(namen) { return namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; }); }
  function kannSagen(namen) { return K.hatStimme(pfade(namen)); }
  // Die Uhrzeit als Aufnahmen. „halb acht“ wird nur ganz gesagt oder gar nicht: „acht“ allein wäre falsch.
  function zeitStimme(t) {
    const a = art(t), n = genannteStunde(t);
    if (a === "voll") return kannSagen(["wort-" + n, "uhr"]) ? ["wort-" + n, "uhr"] : ["zahl-" + n];
    return [{ halb: "halb", nach: "viertel-nach", vor: "viertel-vor" }[a], "wort-" + n];
  }

  /* ---------- Aufgaben ---------- */
  function wuerfle(namen, anzahl, zeiten) {
    // Szenen in Tagesreihenfolge, Zeiten steigen streng an
    for (;;) {
      const wahl = S.mische(namen.slice()).slice(0, anzahl);
      const liste = TAG.filter(function (s) { return wahl.indexOf(s[0]) >= 0; });
      let vorher = -1; const aus = [];
      for (let i = 0; i < liste.length; i++) {
        const m = zeiten(liste[i], i, vorher);
        if (m == null) break;
        aus.push({ szene: liste[i][0], soll: m }); vorher = m;
      }
      if (aus.length === anzahl) return aus;
    }
  }
  function passende(s, vorher, filter) {
    const l = [];
    for (let t = s[1]; t <= s[2]; t += 5) if (t >= vorher + 15 && filter(mod(t, 60))) l.push(t);
    return l.length ? l[S.zufall(0, l.length - 1)] : null;
  }
  function macheAufgaben(stufe) {
    const alle = TAG.map(function (s) { return s[0]; });
    if (stufe === "tag") {
      return [3, 3, 4, 4, 4].map(function (n) {
        const wahl = S.mische(FOLGE.slice()).slice(0, n);
        const folge = FOLGE.filter(function (x) { return wahl.indexOf(x) >= 0; });
        let karten; do { karten = S.mische(folge.slice()); } while (karten.join() === folge.join());
        return { art: "folge", folge: folge, karten: karten };
      });
    }
    if (stufe === "dauer") return macheDauer();
    let liste;
    if (stufe === "voll") liste = wuerfle(alle, RUNDEN, function (s, i, v) { return passende(s, v, function (m) { return m === 0; }); });
    if (stufe === "halb") {
      const minuten = S.mische([30, 30, 30, 15, 15, 45, 45, 0]);
      do { liste = wuerfle(alle, RUNDEN, function (s, i, v) { return passende(s, v, function (m) { return m % 15 === 0; }); }); }
      while (liste.map(function (a) { return a.soll % 60; }).sort().join() !== minuten.slice().sort().join());
    }
    if (stufe === "minuten") liste = wuerfle(alle, RUNDEN, function (s, i, v) { return passende(s, v, function (m) { return m % 15 !== 0; }); });
    // Zwei Runden lang ist es umgekehrt: Die Uhr geht schon, das Kind liest sie ab
    liste.forEach(function (a, i) {
      a.art = i === 3 || i === 6 ? "lesen" : "stellen";
      if (a.art === "lesen") a.antworten = leseAntworten(a.soll, stufe);
    });
    return liste;
  }
  function leseAntworten(t, stufe) {
    const m = mod(t, 60), nah = m > 30 ? 60 : -60;   // kurz vor der nächsten Stunde liest man leicht die falsche Stunde
    let falsch;
    if (stufe === "voll") falsch = S.mische([60, -60, 120, -120]);
    else if (stufe === "halb") falsch = m === 30 ? S.mische([-60, 60]) : m === 0 ? S.mische([30, -30, 60]) : [m === 15 ? 30 : -30, S.mische([60, -60])[0]];
    else falsch = [nah, S.mische([5, -5, 10, -10])[0]];
    return S.mische([t, t + falsch[0], t + falsch[1]]);
  }
  function macheDauer() {
    const arten = ["ende", "minuten", "ende", "anfang", "minuten", "ende", "anfang", "minuten"];
    for (;;) {
      const liste = wuerfle(MIT_DAUER, RUNDEN, function (s, i, v) { return passende(s, v, function (m) { return m % 60 !== 0; }); });
      let vorher = 0, gut = true, ueber = 0;
      liste.forEach(function (a, i) {
        a.art = arten[i];
        a.dauer = 5 * S.zufall(i < 2 ? 2 : 3, i < 2 ? 5 : 11);     // 10–25, später 15–55 Minuten
        a.start = Math.max(a.soll, vorher + 5); a.ende = a.start + a.dauer; vorher = a.ende;
        a.soll = a.art === "anfang" ? a.start : a.ende;
        const quer = Math.floor(a.start / 60) !== Math.floor((a.ende - 1) / 60); a.quer = quer;
        if (quer) ueber++;
        if (i < 2 && quer) gut = false;                            // zum Aufwärmen innerhalb einer Stunde
        const s = TAG.find(function (x) { return x[0] === a.szene; });
        if (a.start > s[2] + 45) gut = false;                      // Tageszeit bleibt glaubwürdig
        if (a.art === "minuten") a.antworten = dauerAntworten(a);
      });
      if (gut && ueber >= 4) return liste;
    }
  }
  function dauerAntworten(a) {
    // Typische Fehler: Zeiten wie normale Zahlen abziehen (16:15 − 15:40 = 75), nur die Minuten vergleichen
    const d = a.dauer, k = function (t) { return Math.floor(t / 60) * 100 + t % 60; };
    const topf = [k(a.ende) - k(a.start), Math.abs(a.ende % 60 - a.start % 60)].concat(S.mische([d + 5, d - 5, d + 10, d - 10]));
    const wahl = [d];
    topf.forEach(function (x) { if (wahl.length < 3 && x > 0 && x < 100 && wahl.indexOf(x) < 0) wahl.push(x); });
    return S.mische(wahl);
  }

  /* ---------- Turm und Uhr als SVG ---------- */
  const UX = 300, UY = 560;                       // Mitte der Uhr
  function pol(r, grad) { const w = grad * Math.PI / 180; return [r * Math.sin(w), -r * Math.cos(w)]; }
  function pf(p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }
  function sektor(r, von, bis) {
    if (bis - von >= 359.9) return "M0 " + -r + "A" + r + " " + r + " 0 1 1 0 " + r + "A" + r + " " + r + " 0 1 1 0 " + -r + "Z";
    return "M0 0L" + pf(pol(r, von)) + "A" + r + " " + r + " 0 " + (bis - von > 180 ? 1 : 0) + " 1 " + pf(pol(r, bis)) + "Z";
  }
  function zifferblatt() {
    let h = '<circle r="286" fill="#f4b740" stroke="#222" stroke-width="7"/><circle r="248" fill="#fffdf4" stroke="#222" stroke-width="5"/>';
    h += '<g id="bogen"></g>';
    for (let m = 0; m < 60; m++) {
      const f = m % 5 === 0, a = pol(248, m * 6), b = pol(f ? 230 : 238, m * 6);
      h += '<path d="M' + pf(a) + "L" + pf(b) + '" stroke="#222" stroke-width="' + (f ? 6 : 2.5) + '"/>';
    }
    h += '<g class="minutenring" fill="' + BLAU + '">';
    for (let i = 0; i < 12; i++) { const p = pol(267, i * 30); h += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 10).toFixed(1) + '">' + i * 5 + "</text>"; }
    h += '</g><g class="ring24" fill="#777">';
    for (let i = 1; i <= 12; i++) { const p = pol(124, i * 30); h += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 8).toFixed(1) + '">' + (i === 12 ? 0 : i + 12) + "</text>"; }
    h += "</g>";
    // Die Stunden sind die Zahlenkumpels selbst (10, 11, 12 nebeneinander; Stern nach der ganzen Zahl)
    for (let i = 1; i <= 12; i++) {
      const p = pol(188, i * 30), bilder = S.figurBilder(i), g = bilder.length === 1 ? 70 : 58;
      h += '<g transform="translate(' + pf(p) + ')"><g class="ziffer" id="ziffer-' + i + '">';
      bilder.forEach(function (b, k) { const x = bilder.length === 1 ? 0 : k ? 21 : -21; h += '<image href="' + b + '" x="' + (x - g / 2) + '" y="' + -g / 2 + '" width="' + g + '" height="' + g + '"/>'; });
      h += "</g></g>";
    }
    return h;
  }
  function zeiger(id) {
    const kurz = '<path d="M-10 26L-9-66H-22L0-106L22-66H9L10 26Z" fill="' + ROT + '" stroke="#222" stroke-width="5" stroke-linejoin="round"/>';
    const lang = '<path d="M-7 34L-6-146L-2.5-152V-214H-13L0-246L13-214H2.5V-152L6-146L7 34Z" fill="' + BLAU + '" stroke="#222" stroke-width="5" stroke-linejoin="round"/>';
    return '<g id="' + id + '-kurz" class="zeiger kurz">' + kurz + '</g><g id="' + id + '-lang" class="zeiger lang">' + lang + "</g>";
  }
  function zahnrad(x, y, r, z, farbe, cls) {
    let d = "";
    for (let i = 0; i < z * 4; i++) { const p = pol(i % 4 < 2 ? r : r * .78, i * 90 / z - 20 / z); d += (i ? "L" : "M") + pf(p); }
    return '<g transform="translate(' + x + " " + y + ')"><g class="zahnrad ' + cls + '"><path d="' + d + 'Z" fill="' + farbe + '" stroke="#222" stroke-width="5" stroke-linejoin="round"/><circle r="' + r * .3 + '" fill="#fff" stroke="#222" stroke-width="5"/></g></g>';
  }
  function baueTurm() {
    let ziegel = "";
    [[70, 330, 74, 34], [470, 300, 60, 30], [84, 800, 70, 32], [440, 850, 76, 34], [80, 900, 60, 30], [460, 780, 56, 30], [120, 370, 50, 26]].forEach(function (z) {
      ziegel += '<rect x="' + z[0] + '" y="' + z[1] + '" width="' + z[2] + '" height="' + z[3] + '" rx="8" fill="#e9c48f"/>'; });
    let dach = "";
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r + 1; i++) { const y = 62 + r * 34, b = 34 + r * 34; dach += '<path d="M' + (300 - b + i * 2 * b / (r + 1) - 13) + " " + y + 'q13 18 26 0" fill="none" stroke="#8e3222" stroke-width="4" stroke-linecap="round"/>'; }
    $("turm").innerHTML = '<svg id="turm-bild" viewBox="0 0 600 1000" preserveAspectRatio="xMidYMid meet">' +
      '<path d="M300 -10V26" stroke="#222" stroke-width="7"/><path d="M300 -8L346 4L300 16Z" fill="#ffd93c" stroke="#222" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M300 20Q340 110 482 196H118Q260 110 300 20Z" fill="#c9553a" stroke="#222" stroke-width="7" stroke-linejoin="round"/>' + dach +
      '<rect x="146" y="196" width="308" height="100" fill="#f7dcae" stroke="#222" stroke-width="7"/><path d="M212 296V244Q212 204 300 204Q388 204 388 244V296Z" fill="#5b4a6b" stroke="#222" stroke-width="6"/>' +
      '<g id="glocke" class="glocke"><path d="M292 206H308V220H292Z" fill="#8a5a2b" stroke="#222" stroke-width="4"/><circle cx="300" cy="284" r="9" fill="#8a5a2b" stroke="#222" stroke-width="4"/><path d="M254 278Q266 268 268 246Q272 218 300 218Q328 218 332 246Q334 268 346 278Z" fill="#ffd021" stroke="#222" stroke-width="6" stroke-linejoin="round"/><path d="M284 232Q278 240 278 256" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>' +
      '<rect x="58" y="292" width="484" height="722" fill="#f7dcae" stroke="#222" stroke-width="7"/>' + ziegel +
      '<rect x="40" y="284" width="520" height="24" rx="8" fill="#d99a55" stroke="#222" stroke-width="6"/>' +
      '<path d="M178 1010V936Q178 872 300 872Q422 872 422 936V1010Z" fill="#5b4a6b" stroke="#222" stroke-width="7"/>' +
      zahnrad(262, 944, 50, 10, "#f28c3c", "re") + zahnrad(346, 968, 42, 8, "#4ec3db", "li") +
      '<g id="uhr" class="uhr" transform="translate(' + UX + " " + UY + ')">' + zifferblatt() + '<g class="geist">' + zeiger("geist") + "</g>" + zeiger("z") +
      '<circle r="17" fill="#ffd021" stroke="#222" stroke-width="5"/><circle id="uhr-flaeche" r="290" fill="transparent" tabindex="0" role="slider" aria-label="Uhr"/></g></svg>' +
      '<div id="schlagzahl" class="schlagzahl" aria-hidden="true"></div>';
    passeTurmAn();
  }
  // Auf flachen und schmalen Bildschirmen zeigt der Turm nur den Teil mit Glocke und Uhr
  function passeTurmAn() {
    const b = $("turm-bild"), r = $("turm").getBoundingClientRect();
    if (!b || !r.height) return;
    const v = r.height / r.width;
    b.setAttribute("viewBox", v > 1.5 ? "0 0 600 1000" : v > 1.18 ? "0 180 600 700" : "0 262 600 592");
    b.setAttribute("preserveAspectRatio", v > 1.5 ? "xMidYMax meet" : "xMidYMid meet");
  }
  // Kleine Uhr für Tagesplan, Startbild und Ende
  function miniUhr(t) {
    let s = '<svg viewBox="-60 -60 120 120" class="mini-uhr"><circle r="55" fill="#fffdf4" stroke="#222" stroke-width="7"/>';
    for (let i = 0; i < 12; i++) s += '<path d="M' + pf(pol(48, i * 30)) + "L" + pf(pol(i % 3 ? 42 : 37, i * 30)) + '" stroke="#222" stroke-width="' + (i % 3 ? 3 : 5) + '"/>';
    return s + '<path d="M0 0L' + pf(pol(25, t * .5)) + '" stroke="' + ROT + '" stroke-width="10" stroke-linecap="round"/><path d="M0 0L' + pf(pol(38, t * 6)) + '" stroke="' + BLAU + '" stroke-width="7" stroke-linecap="round"/><circle r="6" fill="#222"/></svg>';
  }

  /* ---------- Zeiger ---------- */
  // t läuft ohne Grenze weiter (Minuten); zeig ist, was man gerade sieht (weich hinterher)
  const uhr = { t: 0, zeig: 0, modus: "aus", schritt: 5, start: 0, bild: 0 };
  function maleZeiger(name, t) {
    const k = $(name + "-kurz"), l = $(name + "-lang");
    if (k) k.setAttribute("transform", "rotate(" + mod(t, H12) * .5 + ")");
    if (l) l.setAttribute("transform", "rotate(" + mod(t, 60) * 6 + ")");
  }
  function zeichne() {
    const weg = uhr.t - uhr.zeig;
    if (Math.abs(weg) < .05) { uhr.zeig = uhr.t; uhr.bild = 0; }
    else { uhr.zeig += weg * .32; uhr.bild = requestAnimationFrame(zeichne); }
    maleZeiger("z", uhr.zeig);
    maleBogen();
  }
  function setze(t) { uhr.t = t; $("uhr-flaeche").setAttribute("aria-valuetext", digital(t)); if (!uhr.bild) uhr.bild = requestAnimationFrame(zeichne); }
  function stelleSofort(t) { cancelAnimationFrame(uhr.bild); uhr.bild = 0; uhr.t = uhr.zeig = t; maleZeiger("z", t); maleBogen(); }
  // Die Uhr läuft von allein bis t
  function laufeBis(t, ms) {
    cancelAnimationFrame(uhr.bild);
    const von = uhr.zeig, los = performance.now(), nr = ablauf;
    K.spiele("turm-laeuft.mp3");
    return new Promise(function (fertig) {
      function bild(jetzt) {
        if (nr !== ablauf) { uhr.bild = 0; return; }
        const p = Math.min(1, (jetzt - los) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        uhr.zeig = uhr.t = von + (t - von) * e; maleZeiger("z", uhr.zeig);
        if (p < 1) uhr.bild = requestAnimationFrame(bild); else { stelleSofort(t); fertig(); }
      }
      uhr.bild = requestAnimationFrame(bild);
    });
  }
  // „Wie lange?“: Der Weg des langen Zeigers als Band in Fünferstücken.
  // Bis zur vollen Stunde gelb, danach grün – so sieht man „erst bis zur vollen Stunde, dann weiter“.
  function maleBogen() {
    const b = $("bogen"); if (!b) return;
    if (uhr.modus !== "dauer") { if (b.firstChild) b.innerHTML = ""; return; }
    const a = Math.min(uhr.start, uhr.t), e = Math.max(uhr.start, uhr.t);
    let h = "";
    for (let m = a; m < e && m < a + 60; m += 5) {
      const w = mod(m, 60) * 6, gleiche = Math.floor(m / 60) === Math.floor(uhr.start / 60 - (uhr.start % 60 === 0 && uhr.t < uhr.start ? 1 : 0));
      h += '<path d="' + sektor(226, w, w + 30) + '" fill="' + (gleiche ? "#ffe66b" : "#a6e39a") + '" stroke="#c79a28" stroke-width="2.5"/>';
    }
    if (b.dataset.h !== h || !b.firstChild) { b.innerHTML = h; b.dataset.h = h; }
  }

  function winkel(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($("uhr").getScreenCTM().inverse());
    return { x: p.x, y: p.y, r: Math.hypot(p.x, p.y), w: mod(Math.atan2(p.x, -p.y) * 180 / Math.PI, 360) };
  }
  function abstandZeiger(p, w, laenge) {
    const s = pol(1, w), entlang = Math.max(0, Math.min(laenge, p.x * s[0] + p.y * s[1]));
    return Math.hypot(p.x - s[0] * entlang, p.y - s[1] * entlang);
  }
  function drehe(welcher, w) {
    let neu;
    if (welcher === "lang") {
      const m = mod(Math.round(w / 6 / uhr.schritt) * uhr.schritt, 60);
      neu = uhr.t + mod(m - mod(uhr.t, 60) + 30, 60) - 30;
      if (uhr.modus === "dauer" && Math.abs(neu - uhr.start) > 60) return;
    } else {
      const min = mod(uhr.t, 60), h = Math.round((w - min / 2) / 30);
      neu = uhr.t + mod(h * 60 + min - mod(uhr.t, H12) + 360, H12) - 360;
    }
    if (neu !== uhr.t) { setze(neu); K.spiele("turm-klick.mp3"); geistWeg(); }
  }
  function baueBedienung() {
    const f = $("uhr-flaeche"); let greift = null, finger = null;
    f.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || uhr.modus === "aus" || greift) return;
      const p = winkel(e);
      if (uhr.modus === "voll") greift = "kurz";
      else if (uhr.modus === "dauer") greift = "lang";
      else {
        // Wer einen Zeiger trifft, greift ihn. Sonst: außen der lange, innen der kurze Zeiger.
        const k = abstandZeiger(p, mod(uhr.t, H12) * .5, 106), l = abstandZeiger(p, mod(uhr.t, 60) * 6, 246);
        greift = Math.min(k, l) < 34 ? (Math.abs(k - l) < 8 ? (p.r > 112 ? "lang" : "kurz") : k < l ? "kurz" : "lang") : p.r > 140 ? "lang" : "kurz";
      }
      finger = e.pointerId; try { f.setPointerCapture(finger); } catch (x) {}
      $("z-" + greift).classList.add("fest");
      if (p.r > 25) drehe(greift, p.w);
    });
    f.addEventListener("pointermove", function (e) { if (greift && e.pointerId === finger && !state.gesperrt) { const p = winkel(e); if (p.r > 25) drehe(greift, p.w); } });
    function los(e) { if (!greift || e.pointerId !== finger) return; $("z-" + greift).classList.remove("fest"); greift = null; }
    f.addEventListener("pointerup", los); f.addEventListener("pointercancel", los);
    f.addEventListener("keydown", function (e) {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d || state.gesperrt || uhr.modus === "aus") return;
      e.preventDefault();
      const n = uhr.t + d * (uhr.modus === "voll" || e.shiftKey ? 60 : uhr.schritt);
      if (uhr.modus === "dauer" && Math.abs(n - uhr.start) > 60) return;
      setze(n); K.spiele("turm-klick.mp3"); geistWeg();
    });
  }
  function geist(t) { maleZeiger("geist", t); $("uhr").classList.add("mit-geist"); }
  function geistWeg() { $("uhr").classList.remove("mit-geist"); if (uhr.modus !== "dauer") { $("bogen").innerHTML = ""; } }

  /* ---------- Himmel ---------- */
  function stelleHimmel(t) {
    const tag = (t - 330) / (1200 - 330), s = $("sonne"), m = $("mond");      // 5:30 bis 20:00 scheint die Sonne
    const x = Math.max(-.05, Math.min(1.05, tag));
    s.style.left = 4 + x * 92 + "%"; s.style.top = 52 - Math.sin(Math.PI * Math.max(0, Math.min(1, x))) * 44 + "%";
    s.style.opacity = t >= 1170 ? 0 : 1;
    const n = Math.max(0, Math.min(1, (t - 1110) / 90));                       // 18:30 bis 20:00 wird es Nacht
    m.style.opacity = n; m.style.top = 34 - n * 24 + "%";
    const sp = $("spiel").style;
    sp.setProperty("--nacht", n); sp.setProperty("--abend", t > 1020 ? Math.min(1, (t - 1020) / 60) : 0);
    sp.setProperty("--morgen", Math.max(0, 1 - Math.max(0, t - 390) / 120));
  }

  /* ---------- Zeitschild ---------- */
  function digitaluhr(text) { return '<span class="digital">' + text + "</span>"; }
  function figuren(n) { const b = document.createElement("span"); b.className = "zahlfigur"; S.zahlBild(n, b); return b; }
  function zeitSchild(box, t, stufe) {
    box.innerHTML = "";
    if (stufe === "minuten") { box.innerHTML = digitaluhr(digital(t)); }
    else {
      const a = art(t), w = document.createElement("span"); w.className = "zeitwort";
      if (a === "voll") { w.textContent = T("uhr"); box.append(figuren(genannteStunde(t)), w); }
      else { w.textContent = T("wort_" + a); box.append(w, figuren(genannteStunde(t))); }
    }
    box.setAttribute("aria-label", zeitText(t, stufe));
  }
  function dauerSchild(a) {
    const frage = '<b class="frage">?</b>', pfeil = function (n) { return '<span class="spanne"><small>' + n + '</small><svg viewBox="0 0 60 20"><path d="M3 10H50M42 3l10 7-10 7" fill="none" stroke="#222" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'; };
    $("schild").innerHTML = digitaluhr(a.art === "anfang" ? frage : digital(a.start)) + pfeil(a.art === "minuten" ? "? min" : a.dauer + " min") + digitaluhr(a.art === "ende" ? frage : digital(a.ende));
  }
  function blase(text) { $("auftrag-text").textContent = text; }

  /* ---------- Runde ---------- */
  function aufgabe() { return state.aufgaben[state.runde]; }
  function auftragText(a) {
    if (state.stufe === "dauer") return T("szenen." + a.szene + "." + a.art, { n: a.dauer, a: digital(a.start), b: digital(a.ende) });
    return a.art === "lesen" ? T("wie_spaet") : T("szenen." + a.szene + ".um", { zeit: zeitText(a.soll, state.stufe) });
  }
  async function neueRunde() {
    const a = neuerAblauf(), q = aufgabe(), sp = $("spiel");
    state.gesperrt = true; state.eilig = false; state.versuche = 0;
    ziggyWeg(); geistWeg();
    $("schlagzahl").innerHTML = "";
    document.querySelectorAll(".ziffer").forEach(function (z) { z.classList.remove("ruft"); });
    if (state.stufe === "tag") return tagesRunde(a, q);
    sp.dataset.art = q.art;
    uhr.modus = "aus"; $("bogen").innerHTML = "";
    $("szene").innerHTML = Z.szene(q.szene); $("szene").className = "szene kommt";
    blase(auftragText(q));
    $("antworten").innerHTML = "";
    if (state.stufe === "dauer") {
      dauerSchild(q);
      const los = q.art === "anfang" ? q.ende : q.start;
      stelleHimmel(q.start);
      await laufeBis(naechster(los), 1100);
      await a.pause(0);
      uhr.modus = "dauer"; uhr.start = uhr.t;
      if (q.art === "minuten") baueAntworten(q);
    } else {
      stelleHimmel(q.soll);
      if (q.art === "lesen") {
        $("schild").innerHTML = "";
        await laufeBis(naechster(q.soll), 1300);
        await a.pause(0);
        baueAntworten(q);
      } else {
        zeitSchild($("schild"), q.soll, state.stufe);
        await a.pause(500);
        uhr.modus = state.stufe === "voll" ? "voll" : "frei";
      }
    }
    state.gesperrt = false;
    if (state.runde === 0 && q.art === "stellen") { $("uhr").classList.add("lockt"); setTimeout(function () { $("uhr").classList.remove("lockt"); }, 2600); }
    frage(a);
  }
  // die nächste Stelle nach uhr.t, an der die Uhr t zeigt (immer vorwärts)
  function naechster(t) { return uhr.t + mod(t - uhr.t, H12); }
  function frage(a) {
    const q = aufgabe();
    if (state.stufe === "tag") return a.sag(["was-zuerst"]);
    blase(auftragText(q));
    if (state.stufe === "dauer") return a.sag([{ ende: "wann-fertig", minuten: "wie-viele-minuten", anfang: "wann-angefangen" }[q.art]]);
    if (q.art === "lesen") return a.sag(["wie-spaet"]);
    if (state.stufe !== "minuten") return a.sag((kannSagen(["stell-die-uhr"]) ? ["stell-die-uhr"] : []).concat(zeitStimme(q.soll)));
    return a.sag(["stell-die-uhr"]);
  }
  function baueAntworten(q) {
    const box = $("antworten"); box.innerHTML = "";
    q.antworten.forEach(function (w) {
      const b = document.createElement("button"); b.className = "knopf antwort"; b.dataset.wert = w;
      if (q.art === "minuten") { b.appendChild(figuren(w)); const m = document.createElement("small"); m.textContent = "min"; b.appendChild(m); b.setAttribute("aria-label", w + " Minuten"); }
      else zeitSchild(b, w, state.stufe);
      b.addEventListener("click", function () {
        if (state.gesperrt) return;
        if (w === (q.art === "minuten" ? q.dauer : q.soll)) { b.classList.add("richtig"); richtig(); }
        else { b.classList.add("falsch"); b.disabled = true; falsch(); }
      });
      box.appendChild(b);
    });
  }
  function pruefe() {
    const q = aufgabe();
    if (state.gesperrt || uhr.modus === "aus") return;
    if (mod(uhr.t - q.soll, H12) === 0) richtig(); else falsch();
  }

  async function richtig() {
    const a = neuerAblauf(), q = aufgabe();
    state.gesperrt = true; ziggyWeg(); $("uhr").classList.remove("mit-geist");
    $("erzaehler").classList.add("huepft"); $("spiel").classList.add("laeuft");
    S.sterne();
    if (q.art === "minuten") { setze(uhr.start + q.dauer); }
    if (state.stufe === "dauer") {
      $("schild").innerHTML = digitaluhr(digital(q.start)) + '<span class="spanne"><small>' + q.dauer + ' min</small><svg viewBox="0 0 60 20"><path d="M3 10H50M42 3l10 7-10 7" fill="none" stroke="#222" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' + digitaluhr(digital(q.ende));
      blase(T("ja_richtig") + " " + T("dauer_satz", { n: q.dauer, a: digital(q.start), b: digital(q.ende) }));
    } else {
      zeitSchild($("schild"), q.soll, state.stufe);
      blase(T("ja_richtig") + " " + T("es_ist", { zeit: zeitText(q.soll, state.stufe) }));
      if (q.art === "lesen") $("spiel").dataset.art = "gelesen";
    }
    K.spiele("klatschen.mp3");
    // Bei vollen Stunden „Super! Genau sieben!“ (zehn bis zwölf: nur die Zahl), sonst abwechselnd ein Lob ohne Zahl
    const n = stunde12(q.soll), lob = state.runde % 2 ? ["juhu"] : ["ja-richtig"];
    await a.sag(state.stufe === "voll" && n < 10 ? ["richtig-" + n] : state.stufe === "voll" && kannSagen(["zahl-" + n]) ? ["zahl-" + n] : lob, 900);
    $("erzaehler").classList.remove("huepft");
    if (state.stufe !== "dauer") await schlage(a, q.soll);
    // Jetzt lebt die Szene
    $("szene").classList.add("lebt");
    K.spiele(SZENENTON[q.szene] + ".mp3");
    await a.pause(LECKER.indexOf(q.szene) >= 0 ? 700 : 1700);
    if (LECKER.indexOf(q.szene) >= 0 && !state.eilig) await a.sag(["lecker"], 900);
    $("spiel").classList.remove("laeuft");
    weiter();
  }
  function weiter() { state.runde++; if (state.runde >= state.aufgaben.length) ende(); else neueRunde(); }

  // Glocke wie an einer echten Turmuhr: Viertel 1, halb 2, drei viertel 3 helle Schläge;
  // zur vollen Stunde so viele tiefe Schläge wie Stunden. Die Zahl neben der Glocke zählt mit.
  async function schlage(a, t) {
    const m = mod(t, 60);
    if (m % 15) return;
    const voll = m === 0, n = voll ? stunde12(t) : m / 15, box = $("schlagzahl");
    for (let i = 1; i <= n && !state.eilig; i++) {
      K.spiele(voll ? "turm-glocke.mp3" : "turm-viertel.mp3");
      const g = $("glocke"); g.classList.remove("schwingt"); void g.getBoundingClientRect(); g.classList.add("schwingt");
      if (voll) { box.innerHTML = ""; box.appendChild(figuren(i)); }
      await a.pause(voll ? (n > 8 ? 480 : 600) : 520);
    }
    await a.pause(400);
  }

  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }
  function zaehleFehler() { if (state.versuche === 0) state.fehler++; state.versuche++; }   // je Aufgabe höchstens ein Stern
  function ups() { $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3"); clearTimeout(ziggyZeit); ziggyZeit = setTimeout(ziggyWeg, 1700); }

  // Welcher Hinweis hilft bei diesem Fehler?
  function hinweis(ist, soll) {
    const i = mod(ist, H12), s = mod(soll, H12), im = i % 60, sm = s % 60;
    if (sm === im && sm === 30 && mod(i - s, H12) === 60) return "halb";
    if (Math.abs(mod(im - (s / 60 | 0) % 12 * 5 + 30, 60) - 30) <= 2 && Math.round(sm / 5) % 12 === (i / 60 | 0) % 12) return "vertauscht";
    if (im === sm) return sm === 30 ? "halb" : "kurz";
    if ((i / 60 | 0) === (s / 60 | 0)) return "lang";
    return "beide";
  }
  async function falsch() {
    const a = neuerAblauf(), q = aufgabe();
    state.gesperrt = true; zaehleFehler(); ups();
    blase(T("nochmal"));
    await a.sag(["nochmal"], 900);
    state.gesperrt = false;
    if (state.stufe === "dauer") {
      blase(T(q.quer ? "hilfe_quer" : "hilfe_fuenf"));
      if (state.versuche > 1) {
        if (q.art === "minuten") { stelleSofort(uhr.start); setze(uhr.start + q.dauer); }
        else geist(q.soll);
      }
      return;
    }
    if (q.art === "lesen") {
      blase(T(state.stufe === "voll" ? "hilfe_kurz" : art(q.soll) === "halb" ? "hilfe_halb_lesen" : "hilfe_lesen"));
      if (art(q.soll) === "halb") zeigeHalb(q.soll);
      return;
    }
    const h = state.stufe === "voll" ? "kurz" : hinweis(uhr.t, q.soll);
    const wort = zahlwort(genannteStunde(q.soll));
    blase(T("hilfe_" + h, { stunde: wort, Stunde: wort.charAt(0).toUpperCase() + wort.slice(1) }));
    if (h === "halb") zeigeHalb(q.soll);
    if (state.stufe === "voll") rufeZiffer(genannteStunde(q.soll));
    if (state.versuche > 1) geist(q.soll);
  }
  function rufeZiffer(n) { const z = $("ziffer-" + n); z.classList.remove("ruft"); void z.getBoundingClientRect(); z.classList.add("ruft"); }
  // „halb acht“: Der kurze Zeiger ist halb auf dem Weg von der Sieben zur Acht
  function zeigeHalb(t) {
    const w = Math.floor(mod(t, H12) / 60) * 30;
    $("bogen").innerHTML = '<path d="' + sektor(226, w, w + 30) + '" fill="#fff" stroke="#c79a28" stroke-width="3"/><path d="' + sektor(226, w, w + 15) + '" fill="#ffe66b" stroke="#c79a28" stroke-width="3"/>';
    $("bogen").dataset.h = "";
    rufeZiffer(genannteStunde(t));
  }

  /* ---------- Vorschule: Lucas' Tag in der richtigen Reihenfolge ---------- */
  async function tagesRunde(a, q) {
    $("spiel").dataset.art = "folge";
    q.dran = 0; q.gelegt = {};
    const pl = $("plaetze"), ka = $("karten"); pl.innerHTML = ""; ka.innerHTML = "";
    pl.style.setProperty("--n", q.folge.length); ka.style.setProperty("--n", q.folge.length);
    q.folge.forEach(function (s, i) {
      const p = document.createElement("div"); p.className = "platz"; p.dataset.i = i;
      p.innerHTML = '<span class="platz-bild"><b>' + "●".repeat(i + 1) + "</b></span>";
      pl.appendChild(p);
    });
    q.karten.forEach(function (s, i) {
      const b = document.createElement("button"); b.className = "karte-szene"; b.dataset.szene = s; b.style.setProperty("--warte", i * .12 + "s");
      b.innerHTML = Z.szene(s); b.setAttribute("aria-label", T("szenen." + s + ".kurz"));
      ziehKarte(b, q); ka.appendChild(b);
    });
    stelleHimmel(FOLGE_ZEIT[q.folge[0]]);
    markierePlatz(q); blase(T("was_zuerst")); K.spiele("huepf.mp3");
    await a.pause(500 + 120 * q.karten.length);   // erst wenn alle Karten liegen
    state.gesperrt = false;
    frage(a);
  }
  function markierePlatz(q) { document.querySelectorAll(".platz").forEach(function (p, i) { p.classList.toggle("dran", i === naechsterPlatz(q)); }); }
  function naechsterPlatz(q) { return q.folge.findIndex(function (s) { return !q.gelegt[s]; }); }
  function ziehKarte(b, q) {
    let start = null;
    function ueber(e) {
      return Array.from(document.querySelectorAll(".platz")).find(function (p) { const r = p.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
    }
    b.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || start || b.classList.contains("gelegt")) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, weit: false }; b.classList.add("zieht");
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    b.addEventListener("pointermove", function (e) {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 12) start.weit = true;
      b.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.04)";
    });
    function los(e) {
      if (!start || e.pointerId !== start.id) return;
      const weit = start.weit, p = weit && e.type === "pointerup" ? ueber(e) : null; start = null;
      b.classList.remove("zieht"); b.style.transform = "";
      if (e.type !== "pointerup" || state.gesperrt) return;
      if (!weit) lege(b, q, naechsterPlatz(q)); else if (p && !p.classList.contains("voll")) lege(b, q, Number(p.dataset.i));
    }
    b.addEventListener("pointerup", los); b.addEventListener("pointercancel", los);
    b.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && !state.gesperrt && !b.classList.contains("gelegt")) { e.preventDefault(); lege(b, q, naechsterPlatz(q)); } });
  }
  async function lege(b, q, platz) {
    const s = b.dataset.szene, a = neuerAblauf();
    if (q.folge[platz] !== s) {
      zaehleFehler(); ups(); blase(T("nochmal"));
      b.classList.remove("nein"); void b.offsetWidth; b.classList.add("nein");
      await a.sag(["nochmal"], 900);
      blase(T("hilfe_tag"));
      if (state.versuche > 1) document.querySelectorAll(".karte-szene").forEach(function (k) { k.classList.toggle("tipp", k.dataset.szene === q.folge[naechsterPlatz(q)]); });
      return;
    }
    q.gelegt[s] = true; ziggyWeg();
    document.querySelectorAll(".karte-szene").forEach(function (k) { k.classList.remove("tipp"); });
    b.classList.add("gelegt"); b.disabled = true;
    const p = document.querySelectorAll(".platz")[platz];
    p.classList.add("voll"); p.innerHTML = '<span class="platz-bild">' + Z.szene(s) + "</span>" + miniUhr(FOLGE_ZEIT[s]);
    stelleHimmel(FOLGE_ZEIT[s]);
    K.spiele("zaehl-ding-" + Object.keys(q.gelegt).length + ".mp3");
    markierePlatz(q);
    if (naechsterPlatz(q) >= 0) { blase(T(naechsterPlatz(q) === 0 ? "was_zuerst" : "was_dann")); return; }
    // Fertig: Der Tag läuft noch einmal ab, jede Szene mit ihrem Ton
    state.gesperrt = true; S.sterne(); K.spiele("klatschen.mp3"); $("erzaehler").classList.add("huepft");
    blase(T("ja_richtig"));
    await a.sag([state.runde % 2 ? "juhu" : "ja-richtig"], 1200);
    $("erzaehler").classList.remove("huepft"); blase(T("mein_tag"));
    const alle = document.querySelectorAll(".platz");
    for (let i = 0; i < q.folge.length; i++) {
      alle.forEach(function (x, k) { x.classList.toggle("lebt", k === i); });
      stelleHimmel(FOLGE_ZEIT[q.folge[i]]);
      K.spiele(SZENENTON[q.folge[i]] + ".mp3");
      await a.pause(1500);
    }
    weiter();
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    neuerAblauf();
    state.stufe = stufe; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(stufe);
    const sp = $("spiel"); sp.dataset.stufe = stufe; sp.classList.remove("laeuft"); $("erzaehler").classList.remove("huepft");
    S.zeige("spiel"); passeTurmAn();
    // Die stehengebliebene Uhr zeigt am Anfang eine andere volle Stunde als die erste Aufgabe
    if (stufe !== "tag") stelleSofort(mod((state.aufgaben[0].start || state.aufgaben[0].soll) - (state.aufgaben[0].start || state.aufgaben[0].soll) % 60 - 180, H12));
    neueRunde();
  }
  async function ende() {
    const a = neuerAblauf();
    $("ende-szene").innerHTML = Z.szene("schlafen");
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("turmuhr", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n); S.zeigeStufenSterne("turmuhr");
    K.spiele("jingle-geschafft.mp3");
    await a.pause(1500);
    a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() { neuerAblauf(); state.gesperrt = true; ziggyWeg(); $("spiel").classList.remove("laeuft"); $("erzaehler").classList.remove("huepft"); S.zeige("start"); }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["turm-klick.mp3", "turm-glocke.mp3", "turm-viertel.mp3", "turm-laeuft.mp3", "falsch-ups.mp3", "klatschen.mp3"]);
    S.zeigeStufenSterne("turmuhr");
    $("start-uhr").innerHTML = miniUhr(605);
    baueTurm(); baueBedienung();
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("fertig").addEventListener("click", pruefe);
    $("sprechblase").addEventListener("click", function () { if (!state.gesperrt) frage(neuerAblauf()); });
    // Während die Glocke schlägt: Antippen überspringt
    $("turm").addEventListener("pointerdown", function () { if ($("spiel").classList.contains("laeuft")) state.eilig = true; });
    window.addEventListener("resize", passeTurmAn);
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
  });

  // Nur für Tests
  window.__turm = { springe: function (r) { state.runde = r; neueRunde(); }, richtig: richtig, setze: setze, macheAufgaben: macheAufgaben, state: state, uhr: uhr, digital: digital, zeitText: zeitText, art: art, genannteStunde: genannteStunde, stunde12: stunde12, hinweis: hinweis, TAG: TAG };
})();
