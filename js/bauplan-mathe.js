/* Ziggys Bauplan – Geometrie ohne Bildschirm: Häuser, Schatten, Spiegelbilder, Würfelhäuser, Würfelnetze.
   Alles, was richtig oder falsch sein kann, wird hier ausgerechnet. */
(function () {
  "use strict";
  const S = window.Spiel;
  function eins(liste) { return liste[Math.floor(Math.random() * liste.length)]; }

  /* ---------- Formen ----------
     Teil: { f: Form, w, h, x, y (Mitte), rot (Grad im Uhrzeigersinn), r: Rolle am Haus }
     „ecke“ ist ein rechtwinkliges Dreieck; ungedreht liegt der rechte Winkel unten links. */
  function ecken(f, w, h) {
    const a = w / 2, b = h / 2;
    if (f === "dreieck") return [[0, -b], [a, b], [-a, b]];
    if (f === "ecke") return [[-a, -b], [a, b], [-a, b]];
    return [[-a, -b], [a, -b], [a, b], [-a, b]];
  }
  function drehe(p, grad) {
    const w = grad * Math.PI / 180, c = Math.round(Math.cos(w)), s = Math.round(Math.sin(w));
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  // Nach wie viel Grad sieht die Form wieder gleich aus? (nur Vierteldrehungen)
  function periode(f) { return f === "kreis" || f === "quadrat" ? 90 : f === "rechteck" ? 180 : 360; }
  function gleicheForm(a, b) { return a.f === b.f && a.w === b.w && a.h === b.h; }
  function gleichGedreht(f, a, b) { return ((a - b) % periode(f) + periode(f)) % periode(f) === 0; }
  function istViereck(f) { return f === "quadrat" || f === "rechteck"; }
  function istDreieck(f) { return f === "dreieck" || f === "ecke"; }
  // Wie das Teil für Kinder heißt
  function formName(f) { return istDreieck(f) ? "dreieck" : f; }
  function zaehle(teile, was) {
    return teile.filter(function (t) { return was === "viereck" ? istViereck(t.f) : formName(t.f) === was; }).length;
  }

  /* ---------- Häuser aus Formen ----------
     Schreibweise: [Form, Mitte x, Unterkante, Breite, Höhe, Rolle]; der Boden ist 0, oben ist negativ. */
  const Q = "quadrat", R = "rechteck", D = "dreieck", O = "kreis";
  const VORSCHULE = [
    [ [[Q, 0, 0, 5, 5, "wand"], [D, 0, 5, 6.4, 3, "dach"], [O, 0, 1.6, 2, 2, "fenster"]],
      [[Q, 0, 0, 4.8, 4.8, "wand"], [D, 0, 4.8, 6.2, 3.2, "dach"], [Q, 0, 0, 2, 2, "tuer"]] ],
    [ [[Q, 0, 0, 5, 5, "wand"], [D, 0, 5, 6.6, 3.4, "dach"], [O, 0, 5.6, 1.6, 1.6, "fenster"], [Q, 0, 0, 2.1, 2.1, "tuer"]],
      [[Q, 0, 0, 3.4, 3.4, "wand"], [Q, 0, 3.4, 3.4, 3.4, "wand"], [D, 0, 6.8, 4.8, 2.6, "dach"], [O, 0, 4.2, 1.8, 1.8, "fenster"]] ],
    [ [[Q, 0, 0, 5.2, 5.2, "wand"], [D, 0, 5.2, 6.8, 3.4, "dach"], [Q, -1.2, 0, 1.9, 1.9, "tuer"], [O, 1.3, 2.6, 1.6, 1.6, "fenster"], [O, 0, 5.8, 1.6, 1.6, "fenster"]],
      [[Q, -1.6, 0, 4.2, 4.2, "wand"], [Q, 2.0, 0, 3, 3, "wand"], [D, -1.6, 4.2, 5, 2.8, "dach"], [D, 2.0, 3, 3, 1.8, "dach"], [O, -1.6, 1.4, 1.8, 1.8, "fenster"]] ],
    [ [[Q, 0, 0, 4.6, 4.6, "wand"], [Q, 0, 4.6, 3, 3, "wand"], [D, 0, 7.6, 4.4, 2, "dach"], [O, 0, 5.4, 1.5, 1.5, "fenster"], [Q, -1, 0, 1.9, 1.9, "tuer"], [O, 1.2, 2.4, 1.5, 1.5, "fenster"]],
      [[Q, -1, 0, 4.8, 4.8, "wand"], [D, -1, 4.8, 6.2, 3, "dach"], [Q, -2, 0, 1.8, 1.8, "tuer"], [O, 0.2, 2.2, 1.5, 1.5, "fenster"], [O, -1, 5.3, 1.5, 1.5, "fenster"], [D, 3.3, 0, 2.6, 3.6, "baum"]] ],
    [ [[Q, 0, 0, 4, 4, "wand"], [Q, -3.3, 0, 2.6, 2.6, "wand"], [Q, 3.3, 0, 2.6, 2.6, "wand"], [D, 0, 4, 4.6, 2.8, "dach"], [D, -3.3, 2.6, 2.6, 1.8, "dach"], [D, 3.3, 2.6, 2.6, 1.8, "dach"], [O, 0, 1.4, 1.8, 1.8, "fenster"]],
      [[Q, -1, 0, 5.4, 5.4, "wand"], [D, -1, 5.4, 6.8, 3, "dach"], [Q, -1, 0, 1.9, 1.9, "tuer"], [O, -2.6, 2.7, 1.5, 1.5, "fenster"], [O, 0.6, 2.7, 1.5, 1.5, "fenster"], [O, -1, 5.9, 1.5, 1.5, "fenster"], [D, 3.7, 0, 2.6, 3.6, "baum"]] ]
  ];
  const KLASSE1 = [
    [ [[R, 0, 0, 6.4, 4, "wand"], [D, 0, 4, 7.4, 2.8, "dach"], [R, 0, 0, 1.5, 2.6, "tuer"], [Q, -2, 1.4, 1.5, 1.5, "fenster"], [Q, 2, 1.4, 1.5, 1.5, "fenster"], [R, 2, 5.2, 0.9, 2, "kamin"]],
      [[R, 0, 0, 4.2, 6.4, "wand"], [D, 0, 6.4, 5.4, 2.6, "dach"], [R, 0, 0, 1.5, 2.6, "tuer"], [Q, -1, 3.8, 1.4, 1.4, "fenster"], [Q, 1, 3.8, 1.4, 1.4, "fenster"]] ],
    [ [[R, 0, 0, 7.4, 3.4, "wand"], [D, 0, 3.4, 3.8, 2.6, "dach"], [D, -2.8, 3.4, 1.8, 1.8, "dach"], [D, 2.8, 3.4, 1.8, 1.8, "dach"], [R, 0, 0, 1.5, 2.3, "tuer"], [Q, -2.3, 1, 1.5, 1.5, "fenster"], [Q, 2.3, 1, 1.5, 1.5, "fenster"], [O, 0, 3.8, 1.1, 1.1, "fenster"]],
      [[R, -1.2, 0, 5.6, 3.6, "wand"], [D, -1.2, 3.6, 6.6, 2.6, "dach"], [R, -1.2, 0, 1.4, 2.4, "tuer"], [Q, -3, 1.3, 1.4, 1.4, "fenster"], [Q, 0.6, 1.3, 1.4, 1.4, "fenster"], [R, 3.8, 0, 0.8, 1.6, "stamm"], [D, 3.8, 1.6, 3, 2.2, "baum"], [D, 3.8, 3.8, 2.2, 1.6, "baum"]] ],
    [ [[R, 0, 0, 7.6, 3.4, "wand"], [R, 0, 3.4, 8.4, 1.2, "dach"], [Q, 0, 4.6, 2.1, 2.1, "wand"], [D, 0, 6.7, 2.9, 1.7, "dach"], [R, 0, 0, 1.4, 1.8, "tuer"], [D, 0, 1.8, 2.2, 1, "dach"], [Q, -2.4, 1, 1.4, 1.4, "fenster"], [Q, 2.4, 1, 1.4, 1.4, "fenster"], [O, 0, 5.1, 1.1, 1.1, "fenster"]],
      [[R, -3, 0, 2.2, 5, "wand"], [R, 3, 0, 2.2, 5, "wand"], [R, 0, 0, 3.8, 3, "wand"], [D, -3, 5, 2.8, 1.8, "dach"], [D, 3, 5, 2.8, 1.8, "dach"], [D, 0, 3, 3.8, 1.8, "dach"], [R, 0, 0, 1.4, 2.2, "tuer"], [Q, -3, 2.8, 1.2, 1.2, "fenster"], [Q, 3, 2.8, 1.2, 1.2, "fenster"]] ]
  ];
  function haus(liste) {
    return liste.map(function (t) { return { f: t[0], x: t[1], y: -(t[2] + t[4] / 2), w: t[3], h: t[4], rot: 0, r: t[5] }; });
  }

  /* ---------- Nur der Schatten ----------
     Raster aus Einheitsquadraten, jedes in vier Viertel geteilt (oben, rechts, unten, links).
     So lässt sich genau prüfen, ob ein Teil ganz im Schatten liegt und kein anderes überdeckt.
     Schreibweise: [Form, linke Spalte, obere Reihe, Breite, Höhe, Drehung, Rolle] */
  const E = "ecke";
  const SCHATTEN = [
    [ [[E, 0, 0, 2, 2, 270, "dach"], [E, 2, 0, 2, 2, 0, "dach"], [Q, 0, 2, 2, 2, 0, "wand"], [R, 2, 2, 2, 1, 0, "wand2"], [R, 2, 3, 2, 1, 0, "wand2"]],
      [[D, 0, 0, 4, 2, 0, "dach"], [Q, 0, 2, 2, 2, 0, "wand"], [E, 2, 2, 2, 2, 90, "wand2"], [E, 2, 2, 2, 2, 270, "wand2"]] ],
    [ [[D, 1, 0, 2, 1, 0, "dach"], [Q, 1, 1, 2, 2, 0, "wand"], [E, 0, 2, 1, 1, 270, "dach"], [E, 3, 2, 1, 1, 0, "dach"], [R, 0, 3, 4, 1, 0, "wand2"], [R, 0, 4, 1, 2, 0, "wand"], [Q, 1, 4, 2, 2, 0, "tuer"], [R, 3, 4, 1, 2, 0, "wand"]],
      [[D, 0, 0, 2, 1, 0, "dach"], [D, 4, 0, 2, 1, 0, "dach"], [Q, 0, 1, 2, 2, 0, "wand"], [R, 0, 3, 2, 1, 0, "wand2"], [R, 0, 4, 2, 1, 0, "wand2"], [Q, 4, 1, 2, 2, 0, "wand"], [E, 4, 3, 2, 2, 90, "wand2"], [E, 4, 3, 2, 2, 270, "wand2"], [Q, 2, 3, 2, 2, 0, "tuer"]] ]
  ];
  function schattenTeile(liste) {
    return liste.map(function (t) { return { f: t[0], x: t[1] + t[3] / 2, y: t[2] + t[4] / 2, w: t[3], h: t[4], rot: t[5], r: t[6] }; });
  }
  function innen(p, poly) {
    let zeichen = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], k = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      if (Math.abs(k) < 1e-9) return false;
      if (zeichen && Math.sign(k) !== zeichen) return false;
      zeichen = Math.sign(k);
    }
    return true;
  }
  // Alle Viertel, die das Teil bedeckt, als Schlüssel "Spalte,Reihe,Viertel"
  function viertel(t) {
    const poly = ecken(t.f, t.w, t.h).map(function (p) { const q = drehe(p, t.rot); return [q[0] + t.x, q[1] + t.y]; });
    const xs = poly.map(function (p) { return p[0]; }), ys = poly.map(function (p) { return p[1]; }), liste = [];
    for (let c = Math.floor(Math.min.apply(null, xs)); c < Math.max.apply(null, xs); c++)
      for (let r = Math.floor(Math.min.apply(null, ys)); r < Math.max.apply(null, ys); r++)
        [[0.5, 0.17], [0.83, 0.5], [0.5, 0.83], [0.17, 0.5]].forEach(function (m, i) {
          if (innen([c + m[0], r + m[1]], poly)) liste.push(c + "," + r + "," + i);
        });
    return liste;
  }
  // Schiebt das Teil so, dass seine Ecken auf dem Raster liegen
  function einrasten(t, x, y) {
    const quer = t.rot % 180 !== 0, b = (quer ? t.h : t.w) / 2, h = (quer ? t.w : t.h) / 2;
    return Object.assign({}, t, { x: Math.round(x - b) + b, y: Math.round(y - h) + h });
  }

  /* ---------- Spiegelbild ----------
     Vorlagen zeigen nur die stehende Hälfte. a = Dachecke ◢, z = Dachecke ◣, r = Dach, w = Wand,
     b = bunte Wand, o = Wand mit Fenster, d = Tür, . = leer */
  const SPIEGEL = {
    v: [ [[".a", "ar", "wd"], [".a", ".w", "ad"]],
         [["..a", ".ar", "arr", "wod"], ["..a", ".ao", "aow", "wbd"]],
         [["a..a", "w.ar", "wobw", "wwwd"], ["..aw", "a.wo", "warr", "obwd"]] ],
    h: [ [[".az.", "arrz", "wodw"], ["az..", "wwaz", "dowb"]],
         [["az...", "wo.az", "wbdwo"], [".az..", "arrza", "owdbw"]] ]
  };
  const BAUSTEIN = { a: { f: E, rot: 270, r: "dach" }, z: { f: E, rot: 0, r: "dach" }, r: { f: Q, rot: 0, r: "dach" }, w: { f: Q, rot: 0, r: "wand" },
    b: { f: Q, rot: 0, r: "wand2" }, o: { f: Q, rot: 0, r: "rundfenster" }, d: { f: Q, rot: 0, r: "tuer" } };
  function spiegleTeil(t, achse) {
    if (t.f !== "ecke") return Object.assign({}, t);
    const v = { 0: 270, 270: 0, 90: 180, 180: 90 }, h = { 0: 90, 90: 0, 180: 270, 270: 180 };
    return Object.assign({}, t, { rot: (achse === "v" ? v : h)[t.rot] });
  }
  function artVon(t) { return t ? t.f + t.rot + t.r : ""; }
  function macheSpiegel(achse, schwere) {
    let zeilen = eins(SPIEGEL[achse][schwere]);
    if (achse === "h" && Math.random() < 0.5) zeilen = zeilen.map(function (z) { return z.split("").reverse().map(function (c) { return c === "a" ? "z" : c === "z" ? "a" : c; }).join(""); });
    // Wände bekommen mal ein Fenster, mal eine andere Farbe
    zeilen = zeilen.map(function (z) { return z.replace(/w/g, function () { return eins(["w", "w", "o", "b"]); }); });
    const W = zeilen[0].length, H = zeilen.length, halb = {}, ziel = {};
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const t = BAUSTEIN[zeilen[r][c]];
      if (!t) continue;
      halb[c + "," + r] = Object.assign({}, t);
      const p = spiegelPlatz(c, r, W, H, achse);
      ziel[p[0] + "," + p[1]] = spiegleTeil(t, achse);
    }
    // Höchstens 9 Steine fehlen, die übrigen hat Ziggy stehen gelassen
    const fehlt = S.mische(Object.keys(ziel)).slice(0, 9);
    const arten = {};
    fehlt.forEach(function (k) {
      const t = ziel[k]; arten[artVon(t)] = t;
      const falsch = spiegleTeil(t, achse); arten[artVon(falsch)] = falsch;   // auch die ungespiegelte Ecke liegt im Kasten
    });
    return { art: "spiegel", achse: achse, W: W, H: H, halb: halb, ziel: ziel, fehlt: fehlt, arten: S.mische(Object.values(arten)) };
  }
  function spiegelPlatz(c, r, W, H, achse) { return achse === "v" ? [2 * W - 1 - c, r] : [c, 2 * H - 1 - r]; }

  /* ---------- Würfelhäuser ----------
     h[r][c] = Höhe; c läuft nach rechts, r von hinten nach vorne. */
  function summe(h) { return h.reduce(function (s, z) { return s + z.reduce(function (a, b) { return a + b; }, 0); }, 0); }
  // Sieht man im Schrägbild jeden Turm (und jedes leere Feld) von oben? Nur dann ist die Aufgabe eindeutig.
  function eindeutig(h) {
    const n = h.length, m = h[0].length;
    for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) {
      let links = true, rechts = true;              // die linke und rechte Hälfte der Oberseite
      for (let k = 1; k < 5; k++) {
        const mitte = (h[r + k] || [])[c + k], neben = (h[r + k - 1] || [])[c + k], davor = (h[r + k] || [])[c + k - 1];
        if (mitte >= h[r][c] + k) links = rechts = false;
        if (neben >= h[r][c] + k) rechts = false;
        if (davor >= h[r][c] + k) links = false;
      }
      if (!links || !rechts) return false;
    }
    return true;
  }
  function macheWuerfel(n, von, bis, max) {
    for (;;) {
      const h = [];
      for (let r = 0; r < n; r++) { h.push([]); for (let c = 0; c < n; c++) h[r].push(n > 2 && Math.random() < 0.25 ? 0 : S.zufall(1, max)); }
      const s = summe(h), werte = new Set([].concat.apply([], h));
      if (s >= von && s <= bis && werte.size > 1 && eindeutig(h)) return h;
    }
  }
  function vonVorne(h) { return h[0].map(function (_, c) { return Math.max.apply(null, h.map(function (z) { return z[c]; })); }); }
  function vonRechts(h) { return h.map(function (z) { return Math.max.apply(null, z); }).reverse(); }
  function schluessel(x) { return JSON.stringify(x); }
  // Drei verschiedene Karten, genau eine stimmt
  function karten(richtig, kandidaten) {
    const da = new Set([schluessel(richtig)]), falsch = [];
    kandidaten.forEach(function (k) { if (falsch.length < 2 && !da.has(schluessel(k))) { da.add(schluessel(k)); falsch.push(k); } });
    return S.mische([{ wert: richtig, stimmt: true }].concat(falsch.map(function (w) { return { wert: w, stimmt: false }; })));
  }
  function macheAnsicht() {
    for (;;) {
      const h = macheWuerfel(3, 8, 15, 3), v = vonVorne(h), g = v.slice().reverse();
      if (schluessel(v) === schluessel(g)) continue;             // sonst wäre „falsch herum“ auch richtig
      const s = S.zufall(0, 2), anders = v.slice(); anders[s] = anders[s] > 1 ? anders[s] - 1 : anders[s] + 1;
      const k = karten(v, [g].concat(S.mische([vonRechts(h), anders])).concat([anders]));
      if (k.length === 3) return { art: "ansicht", h: h, karten: k };
    }
  }
  function machePlan() {
    for (;;) {
      const h = macheWuerfel(3, 8, 14, 3);
      const kipp = h.map(function (z) { return z.slice().reverse(); });
      const quer = h[0].map(function (_, c) { return h.map(function (z) { return z[c]; }); });
      const anders = h.map(function (z) { return z.slice(); }), r = S.zufall(0, 2), c = S.zufall(0, 2);
      anders[r][c] += anders[r][c] > 1 ? -1 : 1;
      const k = karten(h, [anders].concat(S.mische([kipp, quer])));
      if (k.length === 3) return { art: "plan", h: h, karten: k };
    }
  }

  /* ---------- Würfelnetze ---------- */
  const RICHTUNG = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // Baum der Flächen: jede hängt an einer Kante der vorherigen
  function netzBaum(zellen) {
    const da = new Set(zellen.map(String));
    const nachbarn = function (z) { return RICHTUNG.map(function (d) { return [z[0] + d[0], z[1] + d[1]]; }).filter(function (p) { return da.has(String(p)); }).length; };
    const start = zellen.slice().sort(function (a, b) { return nachbarn(b) - nachbarn(a); })[0];
    // Falten im Kopf: n = Blick der Fläche nach außen, u = rechts, v = unten auf der Fläche
    const wurzel = { z: start, kinder: [], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, offen = [wurzel], alle = [wurzel];
    da.delete(String(start));
    const minus = function (a) { return a.map(function (x) { return -x || 0; }); };
    while (offen.length) {
      const k = offen.shift();
      RICHTUNG.forEach(function (d, i) {
        const p = [k.z[0] + d[0], k.z[1] + d[1]];
        if (!da.delete(String(p))) return;
        const neu = { z: p, richtung: i, kinder: [] };
        if (i === 0) { neu.n = k.u; neu.u = minus(k.n); neu.v = k.v; }
        if (i === 2) { neu.n = minus(k.u); neu.u = k.n; neu.v = k.v; }
        if (i === 1) { neu.n = k.v; neu.v = minus(k.n); neu.u = k.u; }
        if (i === 3) { neu.n = minus(k.v); neu.v = k.n; neu.u = k.u; }
        k.kinder.push(neu); offen.push(neu); alle.push(neu);
      });
    }
    // Flächen, die beim Falten auf derselben Würfelseite landen
    const seiten = {};
    alle.forEach(function (k) { const s = String(k.n.map(function (x) { return x || 0; })); (seiten[s] = seiten[s] || []).push(k); });
    alle.forEach(function (k) { k.doppelt = seiten[String(k.n.map(function (x) { return x || 0; }))].length > 1; });
    return { wurzel: wurzel, alle: alle, wirdWuerfel: Object.keys(seiten).length === 6 };
  }
  function normal(zellen) {
    const x = Math.min.apply(null, zellen.map(function (z) { return z[0]; })), y = Math.min.apply(null, zellen.map(function (z) { return z[1]; }));
    return zellen.map(function (z) { return [z[0] - x, z[1] - y]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }
  // Ein Schlüssel, der für gedrehte und gespiegelte Netze gleich ist
  function netzArt(zellen) {
    const alle = []; let z = zellen;
    for (let s = 0; s < 2; s++) { for (let d = 0; d < 4; d++) { alle.push(schluessel(normal(z))); z = z.map(function (p) { return [-p[1], p[0]]; }); } z = z.map(function (p) { return [-p[0], p[1]]; }); }
    return alle.sort()[0];
  }
  function sechsling() {
    const z = [[0, 0]], da = new Set(["0,0"]);
    while (z.length < 6) {
      const a = eins(z), d = eins(RICHTUNG), p = [a[0] + d[0], a[1] + d[1]];
      if (!da.has(String(p))) { da.add(String(p)); z.push(p); }
    }
    return normal(z);
  }
  // Ein Block aus 2 × 2 Feldern lässt sich gar nicht falten, ohne ihn aufzuschneiden: kommt nicht vor
  function hatViererblock(z) { const da = new Set(z.map(String)); return z.some(function (p) { return [[1, 0], [0, 1], [1, 1]].every(function (d) { return da.has(String([p[0] + d[0], p[1] + d[1]])); }); }); }
  function macheNetz() {
    const gut = [], schlecht = [], da = new Set();
    while (!gut.length || schlecht.length < 2) {
      const z = sechsling(), b = Math.max.apply(null, z.map(function (p) { return p[0]; })) + 1, h = Math.max.apply(null, z.map(function (p) { return p[1]; })) + 1;
      if (h > 4 || b > 4 || Math.min(b, h) < 2 || hatViererblock(z) || da.has(netzArt(z))) continue;
      const ok = netzBaum(z).wirdWuerfel;
      if (ok && !gut.length) { gut.push(z); da.add(netzArt(z)); }
      else if (!ok && schlecht.length < 2) { schlecht.push(z); da.add(netzArt(z)); }
    }
    return { art: "netz", karten: karten(gut[0], schlecht) };
  }

  /* ---------- Aufgaben je Stufe ---------- */
  function macheAufgaben(stufe) {
    let liste;
    if (stufe === "leicht") liste = VORSCHULE.map(function (p) { return { art: "haus", teile: haus(eins(p)) }; });
    else if (stufe === "mittel") {
      liste = KLASSE1.map(function (p) {
        const teile = haus(eins(p));
        // „Rechtecke“ wird nie gefragt, denn jedes Quadrat ist auch ein Rechteck
        const was = eins(["dreieck", "quadrat", "viereck"].filter(function (w) { return zaehle(teile, w) > 1; }));
        return { art: "haus", teile: teile, drehen: true, was: was, anzahl: zaehle(teile, was) };
      }).concat(SCHATTEN.map(function (p) { return { art: "schatten", teile: schattenTeile(eins(p)), drehen: true }; }));
    } else if (stufe === "schwer") {
      liste = [macheSpiegel("v", 0), macheSpiegel("v", 1), macheSpiegel("h", 0), macheSpiegel("v", 2), macheSpiegel("h", 1)];
    } else {
      const a = macheWuerfel(2, 5, 9, 3), b = macheWuerfel(3, 9, 14, 3);
      liste = [{ art: "wuerfel", h: a, anzahl: summe(a) }, machePlan(), macheNetz(), { art: "wuerfel", h: b, anzahl: summe(b) }, macheAnsicht(), macheNetz()];
    }
    // Jedes Haus gehört einer anderen Zahl
    const wer = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
    liste.forEach(function (x, i) { x.wer = wer[i]; });
    return liste;
  }
  function zahlKarten(n) {
    const k = S.mische([n - 1, n + 1, n - 2, n + 2].filter(function (x) { return x > 0; }));
    return karten(n, k);
  }

  window.Bauplan = { ecken: ecken, drehe: drehe, periode: periode, gleicheForm: gleicheForm, gleichGedreht: gleichGedreht, formName: formName, istViereck: istViereck, zaehle: zaehle,
    haus: haus, VORSCHULE: VORSCHULE, KLASSE1: KLASSE1, SCHATTEN: SCHATTEN, schattenTeile: schattenTeile, viertel: viertel, einrasten: einrasten,
    macheSpiegel: macheSpiegel, spiegelPlatz: spiegelPlatz, spiegleTeil: spiegleTeil, artVon: artVon,
    summe: summe, eindeutig: eindeutig, macheWuerfel: macheWuerfel, vonVorne: vonVorne, vonRechts: vonRechts, machePlan: machePlan, macheAnsicht: macheAnsicht,
    netzBaum: netzBaum, netzArt: netzArt, sechsling: sechsling, macheNetz: macheNetz, macheAufgaben: macheAufgaben, zahlKarten: zahlKarten };
})();
