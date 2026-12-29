/* Spiel: Lauf, Lucas!
   Lucas läuft einen Weg entlang und sammelt die Zahlen der Reihe nach ein: 1, 2, 3 …
   Tippen (oder Leertaste) = springen: über Hindernisse und auf schwebende Inseln, auf denen Zahlen stehen.
   Punkte: Primzahl 5, andere Zahl 2. Erst beim zweiten Mal erwischt: Primzahl 2, andere 1.
   Ein Hindernis kostet keine Punkte, Lucas stolpert nur kurz. Eine verpasste Zahl rennt nach vorne und kommt noch
   einmal, bevor die nächste dran ist – so wird immer richtig weitergezählt.
   Bei jeder Primzahl gibt es Sterne und „Primzahl!“.
   Mathe-Regel: w.zahl bestimmt alles, was zu sehen und zu hören ist.
   Lucas spricht hier nur mit seinen Aufnahmen, nie mit der Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };

  // Jede Stufe ist ein Weg von 1 bis zum Ziel
  const STUFEN = {
    leicht: { bis: 10, tempo: 30, abstand: 48, prim: 26, oben: 0.55, treppe: 0,    hindernis: 0.35 },
    mittel: { bis: 20, tempo: 33, abstand: 48, prim: 26, oben: 0.65, treppe: 0,    hindernis: 0.5 },
    schwer: { bis: 30, tempo: 37, abstand: 48, prim: 26, oben: 0.7,  treppe: 0.25, hindernis: 0.6 },
    profi:  { bis: 50, tempo: 40, abstand: 48, prim: 26, oben: 0.75, treppe: 0.35, hindernis: 0.65 }
  };

  const st = { stufe: "leicht", verpasst: 0, punkte: 0, phase: "aus", nr: 0 };
  function punkteFuer(n, zweiterVersuch) { return S.istPrim(n) ? (zweiterVersuch ? 2 : 5) : (zweiterVersuch ? 1 : 2); }
  function bereich(von, bis) { const l = []; for (let i = von; i <= bis; i++) l.push(i); return l; }

  /* ---------- Stimme: nur Aufnahmen ----------
     Fehlt eine Aufnahme (K.hatStimme), bleibt Lucas bei diesem Wort still und es steht nur da.
     Neue Aufnahme: Datei nach sounds/stimmen/ und Name in STIMMEN (js/kumpels.js) eintragen. */
  function stimme(namen) {
    namen = namen.filter(K.hatStimme);
    return namen.length ? K.sprich("", namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; })) : Promise.resolve();
  }
  // Beim Laufen ohne Film, damit nichts nachgeladen wird
  function ruf(name) { return K.hatStimme(name) ? K.spiele("stimmen/lucas-" + name + ".mp3") : Promise.resolve(); }
  function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Bilder ---------- */
  function lade(pfad) { const i = new Image(); i.src = K.BASIS + pfad; return i; }
  function da(i) { return i && i.complete && i.naturalWidth > 0; }
  // Laufbilder aus eak's Zeichentrickfilm (Folge 1): 18 Bilder, 6 × 3, je 263 × 420
  const laeuft = lade("bilder/figuren/lucas-laeuft.webp"), steht = lade("bilder/figuren/lucas-film.png");
  const fern = lade("hintergruende/dorfweg.jpg");
  // Figuren einer Zahl: 13 = Eins und Drei nebeneinander, Stern nach der ganzen Zahl
  const figuren = {};
  function zahlTeile(n) {
    return S.figurBilder(n).map(function (pfad) {
      if (!figuren[pfad]) { figuren[pfad] = new Image(); figuren[pfad].src = pfad; }
      return figuren[pfad];
    });
  }

  /* ---------- Leinwand ----------
     1 Einheit (u) ist so groß, dass immer 90 bis 170 Einheiten in die Breite passen.
     y zählt vom Weg nach oben. */
  const cv = $("welt"), g = cv.getContext("2d");
  let B = 0, H = 0, u = 1, boden = 0, sicht = 100, lucasX = 20;
  function groesse() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    B = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(B * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    u = Math.max(Math.min(H / 100, B / 90), B / 170);
    sicht = B / u; lucasX = sicht * 0.2;
    boden = H > B ? H * 0.7 : H - Math.max(15 * u, 84);
  }
  window.addEventListener("resize", groesse);

  /* ---------- Welt ---------- */
  let w = null;
  function neueWelt() {
    const bis = STUFEN[st.stufe].bis;
    w = { bis: bis, zahl: 0, gelegt: 0,
      x: 0, y: 0, vy: 0, lauf: 0, tempo: 0, zeit: 0,
      dinge: [], inseln: [], hindernisse: [], auf: null, stolpert: 0, wunsch: 0,
      naechstes: 62, deko: [], naechsteDeko: -30, ziel: null, haus: lade("hintergruende/dorf.jpg"), hausSicht: 0, kamera: 0, rein: lucasX + 16,
      steht: true, gesprungen: false, blase: null };
    while (w.naechsteDeko < sicht + 20) neueDeko();
    bereich(1, Math.min(bis, 12)).forEach(zahlTeile);      // Bilder vorladen
  }
  function hoehe(x) { return 2.2 * Math.sin(x / 31) + 1.6 * Math.sin(x / 17 + 1); }

  const DEKO = ["busch", "blume", "busch", "baum", "blume", "zaun", "blume", "busch", "blume"];
  const HINDERNIS = ["stein", "stumpf", "kiste"], HOCH = 8;
  function neueDeko() {
    w.deko.push({ x: w.naechsteDeko, art: DEKO[S.zufall(0, DEKO.length - 1)], g: 0.8 + Math.random() * 0.4 });
    w.naechsteDeko += 14 + Math.random() * 16;
  }
  function rechterRand() { return w.x - lucasX + sicht; }

  // Legt die nächsten Zahlen knapp hinter den rechten Bildrand
  function fuelleWeg() {
    const s = STUFEN[st.stufe];
    while (w.gelegt < w.bis && w.naechstes < rechterRand() + 60) {
      const n = ++w.gelegt;
      const oben = n > 2 && !(st.stufe === "leicht" && w.letzteOben) && Math.random() < s.oben;
      const insel = oben && Math.random() < 0.75, treppe = insel && n > 5 && Math.random() < s.treppe;
      const b = n > 9 ? 17 : 13;
      if (oben && w.letzteOben) w.naechstes += 20;
      if (n > 1 && Math.random() < s.hindernis) {            // Hindernis mit Platz zum Landen davor und danach
        const hx = w.naechstes + (w.letzteOben ? 4 : -8);
        w.naechstes = hx + s.tempo * 1.4 + (insel && !treppe ? b - 4 : 4);
        w.hindernisse.push({ n: n, x: hx, soll: hx, art: HINDERNIS[S.zufall(0, 2)], t: 0 });
      }
      if (treppe) {
        w.naechstes += b + 18;
        const tx = w.naechstes - b - 18;
        w.inseln.push({ n: n, x: tx, soll: tx, b: 13, h: 11 });
      }
      const x = w.naechstes, h = treppe ? 22 : 13;
      if (insel) w.inseln.push({ n: n, x: x, soll: x, b: b, h: h });
      w.letzteOben = oben;
      w.dinge.push({ n: n, x: x, soll: x, y: insel ? h : oben ? 24 : 0, oben: oben, insel: insel, treppe: treppe ? b + 18 : 0 });
      w.naechstes += s.abstand + (S.istPrim(n) ? s.prim : 0);     // nach einer Primzahl Zeit für „Primzahl!“
      if (n + 8 <= w.bis) zahlTeile(n + 8);
    }
    if (!w.ziel) while (w.naechsteDeko < rechterRand() + 30) neueDeko();
  }
  // Verpasst: die Zahl rennt nach vorne, alle späteren rücken nach hinten
  function verpasst(d) {
    st.verpasst++;
    const s = STUFEN[st.stufe], weiter = w.dinge.filter(function (e) { return e.n > d.n; });
    const ersteX = weiter.length ? weiter[0].soll : Math.max(w.naechstes, w.x + 60);
    const neu = Math.max(ersteX, w.x + 58), schub = neu + s.abstand + (S.istPrim(d.n) ? s.prim : 0) + (weiter.length ? weiter[0].treppe : 0) - ersteX;
    d.soll = neu; d.y = 0; d.oben = d.insel = false; d.nochmal = true;   // jetzt unten, dann klappt es sicher
    const rueckt = function (e) { e.soll += schub; };
    weiter.forEach(rueckt);
    w.inseln.filter(function (e) { return e.n > d.n; }).forEach(rueckt);
    w.hindernisse.filter(function (e) { return e.n > d.n + 1; }).forEach(rueckt);   // das nächste bleibt vor der verpassten Zahl
    w.naechstes = weiter.length ? w.naechstes + schub : neu + s.abstand + s.prim;
  }
  function gesammelt(d) {
    const n = w.zahl = d.n, prim = S.istPrim(n), nr = st.nr, plus = punkteFuer(n, d.nochmal);
    st.punkte += plus;
    zeigeStand(); zeigePunkte();
    w.blase = { n: n, t: 0, prim: prim, plus: plus };
    K.spiele("zaehl-ding-" + ((n - 1) % 10 + 1) + ".mp3");
    warte(150).then(function () { return nr === st.nr ? ruf("zahl-" + n) : null; }).then(async function () {
      if (!prim || nr !== st.nr) return;
      // erst die Zahl, dann die Sterne und „Primzahl!“
      if (!K.hatStimme("zahl-" + n)) await warte(500);
      if (nr !== st.nr || w.zahl !== n) return;
      sternenregen();
      K.spiele("primzahl-funkeln.mp3");
      const b = $("prim"); b.classList.remove("da"); void b.offsetWidth; b.classList.add("da");
      ruf("primzahl");
    });
    if (n === w.bis) w.ziel = Math.max(rechterRand() + 20, w.x + 90);
  }

  function springe() {
    if (st.phase !== "lauf") return;
    if (!w.steht) { w.wunsch = 0.16; return; }               // kurz vor der Landung getippt: gleich danach springen
    w.vy = 84; w.steht = false; w.auf = null; w.gesprungen = true; w.wunsch = 0;
    $("finger").classList.remove("da");
    K.spiele("huepf.mp3");
  }
  // Höhe einer Insel über dem Weg an der Stelle, wo Lucas gerade ist (der Weg ist wellig)
  function inselHoehe(i) { return hoehe(i.x) + i.h - hoehe(w.x); }
  function ueber(i) { return Math.abs(i.x - w.x) < i.b + 2; }
  function fallen(dt) {
    if (w.auf) {
      if (ueber(w.auf)) { w.y = inselHoehe(w.auf); return; }
      w.auf = null; w.steht = false; w.vy = 0;               // über die Kante gelaufen
    }
    if (w.steht) return;
    const vorher = w.y;
    w.vy -= 155 * dt; w.y += w.vy * dt;
    if (w.vy <= 0) {                                         // von oben landen, von unten geht es hindurch
      const i = w.inseln.find(function (i) { const h = inselHoehe(i); return ueber(i) && vorher >= h - 1.5 && w.y <= h; });
      if (i) { w.auf = i; w.y = inselHoehe(i); w.vy = 0; w.steht = true; }
      else if (w.y <= 0) { w.y = 0; w.vy = 0; w.steht = true; }
    }
    if (w.steht && w.wunsch > 0) springe();
  }

  function rutsche(d, dt) {
    d.rennt = d.soll - d.x > 0.5;
    if (d.rennt) d.x = Math.min(d.soll, d.x + Math.max(110, (d.soll - d.x) * 3) * dt);
  }
  function schritt(dt) {
    const s = STUFEN[st.stufe];
    w.zeit += dt;
    if (st.phase === "lauf") {
      w.rein = Math.max(0, w.rein - dt * 45);          // kommt von links ins Bild gelaufen
      w.stolpert = Math.max(0, w.stolpert - dt); w.wunsch = Math.max(0, w.wunsch - dt);
      const soll = s.tempo * (w.stolpert ? 0.3 : w.ziel ? 1.7 : 1);
      w.tempo += (soll - w.tempo) * Math.min(1, dt * 6);
      w.x += w.tempo * dt;
      w.lauf += w.tempo * dt;
      fuelleWeg();
      for (const d of w.dinge) {
        rutsche(d, dt);
        if (d.weg || d.rennt) continue;
        const dx = d.x - w.x;
        if (d.n === w.zahl + 1 && Math.abs(dx) < 10 && (!d.oben || w.y > (d.insel ? d.y - 5 : 7))) { d.weg = true; funken(d); gesammelt(d); }
        else if (dx < -11) verpasst(d);
      }
      w.dinge = w.dinge.filter(function (d) { return !d.weg; });
      w.inseln.forEach(function (i) { rutsche(i, dt); });
      w.hindernisse.forEach(function (h) {
        rutsche(h, dt);
        if (h.weg) h.t += dt;
        else if (!h.rennt && Math.abs(h.x - w.x) < 5 && w.y < HOCH - 2.5) {   // angestoßen: es kullert weg, Lucas stolpert kurz
          h.weg = true; w.stolpert = 0.7; w.tempo *= 0.2; st.gestolpert++;
          K.spiele("plumps.mp3");
        }
      });
      const links = w.x - lucasX - 40;
      w.inseln = w.inseln.filter(function (i) { return i.x > links; });
      w.hindernisse = w.hindernisse.filter(function (h) { return h.x > links && h.t < 1; });
      // Finger-Hilfe, bis das Kind zum ersten Mal springt
      const naechste = w.dinge.filter(function (d) { return d.oben; }).concat(w.hindernisse).filter(function (d) { return d.x > w.x + 4; })
        .sort(function (a, b) { return a.x - b.x; })[0];
      $("finger").classList.toggle("da", !st.kannSpringen && !!naechste && naechste.x - w.x < 26);
      if (w.gesprungen) st.kannSpringen = true;
      if (w.ziel) {
        const nah = Math.min(1, Math.max(0, 1 - (w.ziel - w.x) / (sicht * 0.55)));
        w.hausSicht = Math.max(w.hausSicht, nah);
        if (w.ziel - w.x < 1 && w.y === 0 && w.steht) { w.tempo = 0; amZiel(); }
      }
    }
    // Am Ziel rückt Lucas links neben das Haus, die Zahl steht rechts
    const sollKamera = w.ziel ? w.hausSicht * Math.max(0, sicht / 2 - Math.min(30, sicht * 0.3) - lucasX) : 0;
    w.kamera += (sollKamera - w.kamera) * Math.min(1, dt * 4);
    fallen(dt);
    if (st.phase === "jubel" && w.steht) { w.vy = 46; w.steht = false; }
    if (w.blase && (w.blase.t += dt) > 1.1) w.blase = null;
    teilchen.forEach(function (t) { t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy -= (t.stern ? 85 : 120) * dt; });
    teilchen = teilchen.filter(function (t) { return t.t < t.dauer; });
  }

  /* ---------- Funken und Sterne ---------- */
  let teilchen = [];
  function funken(d) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; teilchen.push({ x: d.x, y: hoehe(d.x) + d.y + 10, vx: Math.cos(a) * 40 + 20, vy: Math.sin(a) * 40 + 20, t: 0, dauer: 0.6, f: "#FFD21F", r: 1.3 }); } }
  function sternenregen() {
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * 6.28, v = 35 + Math.random() * 55;
      teilchen.push({ x: w.x, y: hoehe(w.x) + w.y + 26, vx: Math.cos(a) * v + w.tempo, vy: Math.sin(a) * v + 35, t: 0, dauer: 1.5, stern: true, r: 2.4 + Math.random() * 2.4, dreh: Math.random() * 6 });
    }
  }
  function malStern(x, y, r, dreh) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = dreh + i * 0.6283 - 1.571, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fillStyle = "#FFD21F"; g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = DUNKEL; g.stroke();
  }

  /* ---------- Zeichnen ---------- */
  const DUNKEL = "#2b2b2b";
  function px(x) { return (x - w.x + lucasX + w.kamera) * u; }
  function py(x, y) { return boden - (hoehe(x) + y) * u; }

  function fernBild(bild, alpha) {
    if (!da(bild) || alpha <= 0) return;
    const oben = 700, ziel = boden + 4 * u;          // nur Himmel, Hügel und Haus (ohne den gemalten Weg)
    const f = Math.max(ziel / oben, B * 1.12 / 1600);
    const breite = 1600 * f, rand = breite - B;
    const gesamt = w.bis * (STUFEN[st.stufe].abstand + 32) + 160;
    const p = w.fern = Math.max(w.fern || 0, Math.min(1, w.x / gesamt));
    const links = rand * 0.5 * (p + (1 - p) * w.hausSicht);
    g.globalAlpha = alpha;
    g.drawImage(bild, -links, ziel - 900 * f + 200 * f, breite, 900 * f);
    g.globalAlpha = 1;
  }
  function linie(vonY, farbe, strich) {     // gefüllte Fläche unter der Wegkante
    g.beginPath(); g.moveTo(-10, H + 10);
    for (let sx = -10; sx <= B + 14; sx += 14) { const x = sx / u + w.x - lucasX - w.kamera; g.lineTo(sx, py(x, vonY)); }
    g.lineTo(B + 14, H + 10); g.closePath();
    g.fillStyle = farbe; g.fill();
    if (strich) { g.lineWidth = strich * u; g.strokeStyle = DUNKEL; g.stroke(); }
  }
  function kreis(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); }
  function wolkig(x, y, gr, farbe) {        // Busch oder Baumkrone aus Kreisen mit einer gemeinsamen Umrandung
    const k = [[-6, 0, 5], [0, 3, 6.5], [6, 0, 5], [0, -2, 6]];
    g.fillStyle = DUNKEL; k.forEach(function (c) { kreis(x + c[0] * gr, y - c[1] * gr, (c[2] + 0.55) * gr); g.fill(); });
    g.fillStyle = farbe; k.forEach(function (c) { kreis(x + c[0] * gr, y - c[1] * gr, c[2] * gr); g.fill(); });
  }
  function malDeko(d) {
    const x = px(d.x), y = py(d.x, 5.5), gr = u * d.g;
    if (x < -40 * u || x > B + 40 * u) return;
    g.lineWidth = 0.5 * u; g.strokeStyle = DUNKEL; g.lineJoin = "round";
    if (d.art === "busch") wolkig(x, y - 1 * gr, gr * 0.9, "#5fa84a");
    else if (d.art === "baum") {
      g.fillStyle = "#9b6a3c"; g.beginPath(); g.moveTo(x - 2 * gr, y - 20 * gr); g.lineTo(x - 3.4 * gr, y + gr); g.lineTo(x + 3.4 * gr, y + gr); g.lineTo(x + 2 * gr, y - 20 * gr); g.fill(); g.stroke();
      wolkig(x, y - 27 * gr, gr * 1.6, "#6fbb52");
    } else if (d.art === "zaun") {
      g.fillStyle = "#b98450";
      [4, 8].forEach(function (h) { g.fillRect(x - 11 * gr, y - h * gr, 22 * gr, 1.7 * gr); g.strokeRect(x - 11 * gr, y - h * gr, 22 * gr, 1.7 * gr); });
      [-9, 0, 9].forEach(function (o) { g.fillRect(x + (o - 1.1) * gr, y - 10 * gr, 2.2 * gr, 11 * gr); g.strokeRect(x + (o - 1.1) * gr, y - 10 * gr, 2.2 * gr, 11 * gr); });
    } else {
      g.strokeStyle = "#3f7d2f"; g.beginPath(); g.moveTo(x, y + gr); g.lineTo(x, y - 4 * gr); g.stroke();
      g.fillStyle = K.ZAHLFARBEN[Math.floor(Math.abs(d.x)) % 10]; g.strokeStyle = DUNKEL; g.lineWidth = 0.3 * u;
      for (let i = 0; i < 5; i++) { kreis(x + Math.cos(i * 1.257) * 1.5 * gr, y - 4.6 * gr + Math.sin(i * 1.257) * 1.5 * gr, 1.2 * gr); g.fill(); g.stroke(); }
      g.fillStyle = "#F7EC7E"; kreis(x, y - 4.6 * gr, 1.1 * gr); g.fill();
    }
  }
  function kasten(x, y, b, h, r, farbe) { g.beginPath(); g.roundRect(x, y, b, h, r); g.fillStyle = farbe; g.fill(); g.stroke(); }
  // Schwebende Insel: Erde mit Gras obendrauf
  function malInsel(i) {
    const x = px(i.x), y = py(i.x, i.h), b = i.b * u;
    if (x < -b - 9 || x > B + b + 9) return;
    schatten(x, py(i.x, 0), i.b * 0.8);
    g.lineWidth = 0.5 * u; g.strokeStyle = DUNKEL; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x - b * 0.94, y + u); g.lineTo(x + b * 0.94, y + u); g.quadraticCurveTo(x + b * 0.8, y + 5.6 * u, x + b * 0.35, y + 5.8 * u);
    g.quadraticCurveTo(x, y + 8 * u, x - b * 0.4, y + 5.8 * u); g.quadraticCurveTo(x - b * 0.8, y + 5.4 * u, x - b * 0.94, y + u); g.closePath();
    g.fillStyle = "#b98450"; g.fill(); g.stroke();
    kasten(x - b, y - 0.3 * u, b * 2, 2.7 * u, 1.35 * u, "#6fbb52");
  }
  function malHindernis(h) {
    const x = px(h.x), y = py(h.x, 0) + 0.8 * u;
    if (x < -20 * u || x > B + 20 * u) return;
    if (!h.weg) schatten(x, y - 0.6 * u, 6);
    g.save(); g.translate(x + h.t * 45 * u, y - (h.t * 45 - h.t * h.t * 90) * u);
    g.translate(0, -4 * u); g.rotate(h.t * 7); g.translate(0, 4 * u);
    g.lineWidth = 0.5 * u; g.strokeStyle = DUNKEL; g.lineJoin = "round";
    if (h.art === "stein") {
      g.beginPath(); g.moveTo(-6 * u, 0); g.quadraticCurveTo(-6.4 * u, -6 * u, -2 * u, -7.6 * u); g.quadraticCurveTo(3 * u, -9 * u, 5 * u, -4.6 * u); g.quadraticCurveTo(6.6 * u, -2 * u, 6 * u, 0); g.closePath();
      g.fillStyle = "#a9b3bd"; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-2.8 * u, -5.4 * u); g.quadraticCurveTo(-1 * u, -6.6 * u, 1 * u, -6 * u); g.strokeStyle = "#fff"; g.lineWidth = 0.8 * u; g.lineCap = "round"; g.stroke();
    } else if (h.art === "stumpf") {
      g.beginPath(); g.moveTo(-4.4 * u, -7 * u); g.lineTo(-6 * u, 0); g.lineTo(6 * u, 0); g.lineTo(4.4 * u, -7 * u); g.closePath(); g.fillStyle = "#9b6a3c"; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, -7 * u, 4.4 * u, 1.6 * u, 0, 0, 7); g.fillStyle = "#e8bf87"; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, -7 * u, 2 * u, 0.7 * u, 0, 0, 7); g.lineWidth = 0.3 * u; g.stroke();
    } else {
      kasten(-4.6 * u, -8 * u, 9.2 * u, 8 * u, 0.8 * u, "#d9a05b");
      g.beginPath(); g.moveTo(-3.4 * u, -6.6 * u); g.lineTo(3.4 * u, -1.4 * u); g.moveTo(3.4 * u, -6.6 * u); g.lineTo(-3.4 * u, -1.4 * u); g.stroke();
    }
    g.restore();
  }
  // Mehrstellige Zahlen: jede Ziffer in ihrer Farbe
  function malZahl(n, x, y, gr) {
    const z = String(n).split("");
    z.forEach(function (d, i) { schrift(d, x + (i - (z.length - 1) / 2) * gr * 0.56, y, gr, K.ZAHLFARBEN[d]); });
  }
  function schrift(text, x, y, gr, farbe) {
    g.font = gr + 'px "Lilita One", system-ui, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = gr * 0.16; g.strokeStyle = DUNKEL; g.strokeText(text, x, y);
    g.fillStyle = farbe; g.fillText(text, x, y);
  }

  /* Lucas: beim Laufen die echten Laufbilder aus dem Zeichentrickfilm, sonst sein Film-Bild.
     ctx: Leinwand, x/y: Füße, h: Höhe, takt: Bildnummer, art: "lauf" | "luft" | "steht" */
  function malLucas(ctx, x, y, h, takt, art) {
    ctx.save(); ctx.translate(x, y);
    if (art === "steht") {
      if (da(steht)) { const b = h * 584 / 866; ctx.drawImage(steht, -b / 2, -h, b, h); }
    } else if (da(laeuft)) {
      const n = art === "luft" ? 0 : Math.floor(takt) % 18, f = h / 415;
      ctx.rotate(art === "luft" ? -0.06 : 0.05);
      ctx.drawImage(laeuft, (n % 6) * 263, Math.floor(n / 6) * 420, 263, 420, -131 * f, -415 * f, 263 * f, 420 * f);
    }
    ctx.restore();
  }

  function schatten(x, y, r) { g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(x, y + 0.6 * u, r * u, 1.6 * u, 0, 0, 7); g.fill(); }
  // Zahl als Figur(en), x = Mitte, y = Füße
  function malFigur(n, x, y, hoch) {
    const teile = zahlTeile(n), breit = hoch * 0.93;
    teile.forEach(function (b, i) {
      if (da(b)) g.drawImage(b, x - breit / 2 + (i - (teile.length - 1) / 2) * breit * 0.78, y - hoch, breit, hoch);
    });
  }

  function male() {
    g.clearRect(0, 0, B, H);
    g.fillStyle = "#C4E0EC"; g.fillRect(0, 0, B, H);
    fernBild(fern, 1);
    fernBild(w.haus, w.hausSicht);
    // Wiese hinten, Zäune und Bäume, Weg, Wiese vorne
    linie(6, "#8fcb55", 0.5);
    w.deko.forEach(malDeko);
    linie(3.2, "#F7C59F", 0.5);
    linie(-6, "#8fcb55", 0.5);
    w.inseln.forEach(malInsel); w.hindernisse.forEach(malHindernis);
    w.dinge.forEach(function (d) {
      const x = px(d.x);
      if (x < -40 * u || x > B + 40 * u) return;
      const huepf = d.rennt ? Math.abs(Math.sin(w.zeit * 16)) * 3 : d.oben ? Math.sin(w.zeit * 3 + d.x) * 0.8 : Math.max(0, Math.sin(w.zeit * 6 + d.n)) * 1.2;
      if (d.oben && !d.insel) {                                         // Seifenblase
        const br = (d.n > 9 ? 17 : 13) * u, y = py(d.x, d.y + 10 + huepf);
        g.fillStyle = "rgba(255,255,255,.45)"; kreis(x, y, br); g.fill(); g.lineWidth = 0.4 * u; g.strokeStyle = "rgba(255,255,255,.95)"; g.stroke();
      } else if (!d.insel) schatten(x, py(d.x, 0), d.n > 9 ? 12 : 8);
      malFigur(d.n, x, py(d.x, d.y + huepf) + (d.oben ? 0 : 0.6 * u), (d.oben && (!d.insel || d.n > 9) ? 19 : 22) * u);
    });
    // Am Ziel wartet die letzte Zahl
    if (w.ziel) {
      const zx = w.ziel + Math.min(60, sicht * 0.56), huepf = st.phase === "jubel" ? Math.abs(Math.sin(w.zeit * 7)) * 5 : 0;
      malFigur(w.bis, px(zx), py(zx, huepf - 2), 24 * u);
    }
    // Schatten und Lucas
    if (st.phase === "auftrag") return;               // solange spricht Lucas groß in der Mitte
    const x = px(w.x - w.rein), y = py(w.x, 0);
    if (w.auf) schatten(x, y - w.y * u, 8); else schatten(x, y, Math.max(3, 9 - w.y * 0.2));
    const wackelt = w.stolpert ? Math.sin(w.stolpert * 30) * 0.12 : 0;
    g.save(); g.translate(x, y - w.y * u); g.rotate(wackelt); g.translate(-x, -(y - w.y * u));
    malLucas(g, x, y - w.y * u + 0.6 * u, 30 * u, w.lauf * 1.25, !w.steht ? "luft" : st.phase === "lauf" ? "lauf" : "steht");
    g.restore();
    teilchen.forEach(function (t) {
      g.globalAlpha = Math.min(1, (1 - t.t / t.dauer) * 2);
      if (t.stern) malStern(px(t.x), boden - t.y * u, t.r * u, t.dreh + t.t * 4);
      else { g.fillStyle = t.f; kreis(px(t.x), boden - t.y * u, t.r * u); g.fill(); }
    });
    g.globalAlpha = 1;
    if (w.blase) {
      const t = w.blase.t, gr = 20 * u * Math.min(1, 0.4 + t * 5), y = Math.max(gr * 0.65, py(w.x, w.y + 37 + t * 4));
      malZahl(w.blase.n, x, y, gr);
      // Punkte daneben, bei einer Primzahl größer und golden
      const pg = gr * (w.blase.plus >= 5 ? 0.62 : 0.42);
      schrift("+" + w.blase.plus, x + gr * (w.blase.n > 9 ? 1.05 : 0.8), y + gr * 0.1, pg, w.blase.prim ? "#FFD21F" : "#fff");
    }
  }

  let letzte = 0;
  function bild(zeit) {
    if (st.phase === "aus") return;
    const dt = Math.min(0.045, (zeit - letzte) / 1000 || 0); letzte = zeit;
    schritt(dt); 
    if (st.phase !== "aus") { male(); requestAnimationFrame(bild); }
  }

  /* ---------- Anzeige und Sprechblase ---------- */
  function ziffer(n) {
    const z = document.createElement("span"); z.className = "ziffer";
    String(n).split("").forEach(function (d) { const e = document.createElement("span"); e.textContent = d; e.style.color = K.ZAHLFARBEN[d]; z.appendChild(e); });
    return z;
  }
  // Ein Punkt je Zahl, zehn in einer Zeile; Primzahlen werden zu Sternen
  function baueAnzeige() {
    const a = $("anzeige"); a.innerHTML = "";
    const p = document.createElement("span"); p.className = "punkte-feld" + (w.bis <= 10 ? " gross" : "");
    bereich(1, w.bis).forEach(function () { const e = document.createElement("span"); e.className = "punkt"; p.appendChild(e); });
    const z = ziffer(0); z.id = "stand"; z.style.visibility = "hidden";
    a.append(z, p);
  }
  function zeigeStand() {
    const z = ziffer(w.zahl); z.id = "stand"; $("stand").replaceWith(z);
    const p = document.querySelectorAll("#anzeige .punkt")[w.zahl - 1];
    p.classList.add("voll"); if (S.istPrim(w.zahl)) p.classList.add("stern-punkt");
  }
  function zeigePunkte() {
    const e = $("punkte"); $("punkte-zahl").textContent = st.punkte;
    e.classList.remove("huepf"); void e.offsetWidth; if (st.punkte) e.classList.add("huepf");
  }
  function sage(art, text) {      // art: "" = Lucas groß, "nurblase", "versteckt"
    $("erzaehler").className = "erzaehler " + art;
    $("auftrag-zahl").textContent = "";
    if (text != null) $("auftrag-text").textContent = text;
  }
  let wiederholen = [];
  function sprichUndMerke(namen) { wiederholen = namen; return stimme(namen); }

  /* ---------- Ablauf ---------- */
  async function neueRunde() {
    const nr = ++st.nr;
    groesse(); teilchen = [];
    neueWelt();
    baueAnzeige(); zeigePunkte();
    $("springen").classList.remove("weg"); $("prim").classList.remove("da");
    if (st.phase === "aus") { letzte = performance.now(); requestAnimationFrame(bild); }
    st.phase = "auftrag";
    sage("", K.t("spiele.laufen.schritt"));
    await warte(350);
    if (nr !== st.nr) return;
    await Promise.all([sprichUndMerke(["schritt-fuer-schritt"]), warte(1700)]);     // danach läuft Lucas los
    if (nr !== st.nr) return;
    sage("versteckt");
    st.phase = "lauf";
  }
  async function amZiel() {
    const nr = st.nr;
    $("springen").classList.add("weg"); $("finger").classList.remove("da");
    st.phase = "jubel";
    sage("nurblase", K.t("spiele.obstkorb.juhu"));
    $("auftrag-zahl").appendChild(ziffer(w.bis));
    S.sterne(); S.konfetti();
    K.spiele("klatschen.mp3"); K.spiele("jingle-geschafft.mp3");
    await Promise.all([sprichUndMerke(["juhu"]), warte(3600)]);
    if (nr === st.nr) ende();
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    st.stufe = stufe; st.verpasst = st.punkte = st.gestolpert = 0;
    $("jubel").pause();
    S.zeige("spiel");
    neueRunde();
  }
  function stoppe() { st.nr++; st.phase = "aus"; $("jubel").pause(); }
  function ende() {
    stoppe();
    S.zeige("ende");
    const alle = bereich(1, STUFEN[st.stufe].bis).reduce(function (sum, n) { return sum + punkteFuer(n); }, 0);
    const n = S.sterneFuer(Math.floor((1 - st.punkte / alle) / 0.12));    // Sterne nach Punkten: ab 88 % alle fünf
    $("ende-punkte-zahl").textContent = st.punkte;
    S.speichereSterne("laufen", st.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("laufen");
    const v = $("jubel"); v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(function () {});
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    stimme(["schritt-fuer-schritt"]);
  }

  // Lucas läuft auf dem Startbildschirm auf der Stelle
  const startCv = $("start-lucas"), startG = startCv.getContext("2d");
  (function startBild(zeit) {
    if ($("start").classList.contains("aktiv")) {
      startG.clearRect(0, 0, 600, 480);
      malLucas(startG, 300, 465, 440, (zeit || 0) / 26, "lauf");
    }
    requestAnimationFrame(startBild);
  })(0);

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); stoppe(); S.zeige("start"); }
    });
    K.vorladen(["huepf.mp3", "plumps.mp3", "primzahl-funkeln.mp3", "jingle-geschafft.mp3", "klatschen.mp3"]
      .concat(bereich(1, 10).map(function (n) { return "stimmen/lucas-zahl-" + n + ".mp3"; }), bereich(1, 10).map(function (n) { return "zaehl-ding-" + n + ".mp3"; })));
    S.zeigeStufenSterne("laufen");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("spiel").addEventListener("pointerdown", function (e) { if (!e.target.closest(".sprechblase")) springe(); });
    document.addEventListener("keydown", function (e) {
      if (st.phase === "lauf" && (e.code === "Space" || e.code === "ArrowUp")) { e.preventDefault(); if (!e.repeat) springe(); }
    });
    $("sprechblase").addEventListener("click", function () { if (wiederholen.length) stimme(wiederholen); });
    $("nochmal").addEventListener("click", function () { starte(st.stufe); });
    $("andere-stufe").addEventListener("click", function () { $("jubel").pause(); S.zeige("start"); });
  });

  // Nur für Tests
  window.__laufen = { st: st, welt: function () { return w; }, springe: springe };
})();
