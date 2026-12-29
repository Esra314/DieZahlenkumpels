/* Spiel: Lauf, Lucas!
   Lucas läuft einen Weg entlang bis zum Haus der Zahl und sammelt unterwegs Obst.
   Tippen (oder Leertaste) = springen. Verpasste Früchte kommen später noch einmal,
   deshalb hat Lucas am Ziel immer genau die verlangte Menge.
   Leicht/Mittel: „Die Drei möchte drei Äpfel!“ – jede Frucht wird laut mitgezählt.
   Zehner: 20, 30, 40 und 50 Früchte in Zehner-Reihen, der Zähler läuft bei jeder Frucht mit.
   Schwer: a Früchte, dann b Früchte; am Ziel wählt das Kind a + b (höchstens 10).
   Mathe-Regel: Anzeige, Stimme und Früchte kommen immer aus demselben Zähler.
   Lucas spricht hier nur mit seinen Aufnahmen, nie mit der Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };

  const RUNDEN = 4;
  const STUFEN = {
    leicht: { tempo: 30, abstand: 46, pfuetzen: false, plus: false },
    mittel: { tempo: 36, abstand: 60, pfuetzen: true, plus: false },
    schwer: { tempo: 36, abstand: 60, pfuetzen: true, plus: true },
    zehner: { tempo: 38, abstand: 8.5, pfuetzen: false, plus: false, zehner: true }
  };
  // Muss zu den Aufnahmen lucas-obst-0 … 9 passen (wie in Obst sammeln)
  const LIEBLINGSOBST = ["orange", "birne", "pflaume", "apfel", "erdbeere",
                         "pflaume", "kirsche", "birne", "orange", "kirsche"];
  const OBSTARTEN = Object.keys(S.OBST_SVG);

  const st = { stufe: "leicht", runde: 0, fehler: 0, verpasst: 0, aufgaben: [], phase: "aus", nr: 0 };

  /* ---------- Aufgaben ---------- */
  function bereich(von, bis) { const l = []; for (let i = von; i <= bis; i++) l.push(i); return l; }
  function macheAufgaben(stufe) {
    if (stufe === "schwer") {
      return S.mische(bereich(3, 10)).slice(0, RUNDEN).map(function (c) {
        const a = S.zufall(Math.max(1, c - 5), Math.min(5, c - 1));
        return { gruppen: [a, c - a], summe: c, art: OBSTARTEN[S.zufall(0, OBSTARTEN.length - 1)] };
      });
    }
    if (stufe === "zehner") return [20, 30, 40, 50].map(function (n) {
      return { gruppen: [n], summe: n, art: OBSTARTEN[S.zufall(0, OBSTARTEN.length - 1)] };
    });
    const zahlen = S.mische(stufe === "leicht" ? bereich(1, 5) : bereich(3, 9)).slice(0, RUNDEN);
    if (stufe === "leicht") zahlen.sort();   // für die Kleinsten: jeder Weg etwas länger
    return zahlen.map(function (n) { return { gruppen: [n], summe: n, art: LIEBLINGSOBST[n] }; });
  }

  /* ---------- Stimme: nur Aufnahmen ---------- */
  function stimme(namen) { return K.sprich("", namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; })); }
  function warte(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Bilder ---------- */
  function lade(pfad) { const i = new Image(); i.src = K.BASIS + pfad; return i; }
  function da(i) { return i && i.complete && i.naturalWidth > 0; }
  // Laufbilder aus eak's Zeichentrickfilm (Folge 1): 18 Bilder, 6 × 3, je 263 × 420
  const laeuft = lade("bilder/figuren/lucas-laeuft.webp"), steht = lade("bilder/figuren/lucas-film.png");
  const fern = lade("hintergruende/dorfweg.jpg");
  const obst = {};
  OBSTARTEN.forEach(function (art) {
    const svg = new Image();
    svg.src = "data:image/svg+xml," + encodeURIComponent(S.OBST_SVG[art].replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '));
    obst[art] = svg;
    const eigen = new Image(); eigen.onload = function () { obst[art] = eigen; };   // eigenes Bild hat Vorrang
    eigen.src = K.BASIS + "bilder/obst/" + art + ".png";
  });
  const zahlBilder = bereich(0, 9).map(function (n) { return lade("bilder/figuren/zahl-" + n + ".png"); });

  // Figuren einer Zahl: 13 = Eins und Drei nebeneinander
  function zahlTeile(n) { return String(n).split("").map(function (d) { return zahlBilder[d]; }); }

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
  function neueWelt(auf) {
    w = { auf: auf, art: auf.art, gruppe: 0, zahl: 0, unterwegs: 0,
      x: 0, y: 0, vy: 0, lauf: 0, tempo: 0, bremse: 0, zeit: 0,
      dinge: [], naechstes: 62, deko: [], naechsteDeko: -30, ziel: null, haus: null, hausSicht: 0, kamera: 0, rein: lucasX + 16,
      gesprungen: false, blase: null, figurHuepft: 0 };
    // Haus der Zahl taucht am Ende auf. Bei Plus-Aufgaben das Dorf, damit das Ergebnis nicht verraten wird.
    w.haus = lade("hintergruende/" + (STUFEN[st.stufe].plus || auf.summe > 9 ? "dorf.jpg" : "haus-" + auf.summe + ".jpg"));
    while (w.naechsteDeko < sicht + 20) neueDeko();
  }
  function hoehe(x) { return 2.2 * Math.sin(x / 31) + 1.6 * Math.sin(x / 17 + 1); }

  const DEKO = ["busch", "blume", "busch", "baum", "blume", "zaun", "blume", "busch", "blume"];
  function neueDeko() {
    w.deko.push({ x: w.naechsteDeko, art: DEKO[S.zufall(0, DEKO.length - 1)], g: 0.8 + Math.random() * 0.4 });
    w.naechsteDeko += 14 + Math.random() * 16;
  }
  function rechterRand() { return w.x - lucasX + sicht; }

  // Legt neue Früchte, Pfützen und das Plus-Schild knapp hinter den rechten Bildrand
  // Zehner: Reihen aus zehn Früchten, flach oder als Bogen zum Springen
  function fuelleZehner() {
    const ziel = w.auf.summe;
    while (w.gruppe === 0 && w.zahl + w.unterwegs < ziel && w.naechstes < rechterRand() + 40) {
      const schon = w.zahl + w.unterwegs, menge = 10 - schon % 10;
      const bogen = menge === 10 && (w.reihe = (w.reihe || 0) + 1) % 2 === 0;
      for (let i = 0; i < menge; i++) {
        w.dinge.push({ typ: "obst", x: w.naechstes, y: bogen ? 12 + 28 * Math.sin(Math.PI * i / 9) : 12, oben: bogen && i === 2, klein: true });
        w.unterwegs++; w.naechstes += 5.4;
      }
      w.naechstes += 32;
    }
  }
  function fuelleWeg() {
    const s = STUFEN[st.stufe];
    if (s.zehner) fuelleZehner(); else
    while (w.gruppe < w.auf.gruppen.length && w.zahl + w.unterwegs < w.auf.gruppen[w.gruppe] && w.naechstes < rechterRand() + 40) {
      // Leicht: abwechselnd am Boden (läuft von selbst hinein) und oben (springen)
      w.fruchtNr = (w.fruchtNr || 0) + 1;
      const oben = st.stufe === "leicht" ? w.fruchtNr % 2 === 0 : Math.random() < 0.75;
      w.dinge.push({ typ: "obst", x: w.naechstes, y: oben ? 42 : 12, oben: oben });
      w.unterwegs++;
      if (s.pfuetzen && Math.random() < 0.6) w.dinge.push({ typ: "pfuetze", x: w.naechstes + s.abstand * 0.5 });
      w.naechstes += s.abstand;
    }
    if (!w.ziel) while (w.naechsteDeko < rechterRand() + 30) neueDeko();
  }
  function gesammelt() {
    w.unterwegs--; w.zahl++;
    const n = w.zahl;                       // dieselbe Zahl für Anzeige, Blase und Stimme
    const platz = $("anzeige").querySelectorAll('.plaetze[data-gruppe="' + w.gruppe + '"] .platz')[n - 1];
    if (platz) platz.classList.add("voll");
    w.blase = { n: n, t: 0 };
    K.spiele("zaehl-ding-" + ((n - 1) % 10 + 1) + ".mp3");
    const nr = st.nr;
    // In Zehner-Reihen geht es zu schnell zum Mitsprechen: Lucas sagt nur „Zehn!“.
    // Für 20, 30, 40, 50 gibt es noch keine Aufnahme, deshalb sagt er dort nichts.
    if (!STUFEN[st.stufe].zehner || n === 10) setTimeout(function () { if (nr === st.nr) K.spiele("stimmen/lucas-zahl-" + n + ".mp3"); }, 200);
    if (n === w.auf.gruppen[w.gruppe]) {
      w.gruppe++; 
      if (w.gruppe < w.auf.gruppen.length) {
        w.zahl = 0;
        const x = Math.max(w.x + 60, rechterRand() + 8);
        w.dinge.push({ typ: "plus", x: x });
        w.naechstes = x + 42;
      } else {
        // letzter Teil des Weges: keine Bäume mehr, damit das Haus frei zu sehen ist
        w.ziel = Math.max(rechterRand() + 20, w.x + 90);
      }
    }
  }

  function springe() {
    if (st.phase !== "lauf" || w.y > 0.5) return;
    w.vy = 80; w.y = 0.6; w.gesprungen = true;
    $("finger").classList.remove("da");
    K.spiele("huepf.mp3");
  }

  function schritt(dt) {
    const s = STUFEN[st.stufe];
    w.zeit += dt;
    if (st.phase === "lauf") {
      w.rein = Math.max(0, w.rein - dt * 45);          // kommt von links ins Bild gelaufen
      if (w.bremse > 0) w.bremse -= dt;
      let soll = s.tempo * (w.bremse > 0 ? 0.45 : 1) * (w.ziel ? 1.7 : 1);
      if (w.ziel) soll = Math.min(soll, Math.max(8, (w.ziel - w.x) * 2.2));
      w.tempo += (soll - w.tempo) * Math.min(1, dt * 6);
      w.x += w.tempo * dt;
      w.lauf += w.tempo * dt;
      fuelleWeg();
      for (const d of w.dinge) {
        const dx = d.x - w.x;
        if (d.typ === "obst" && !d.weg) {
          if (Math.abs(dx) < (d.klein ? 7 : 11) && d.y > w.y - 3 && d.y < w.y + 33) { d.weg = true; if (!d.klein || w.zahl % 10 === 9) funken(d); gesammelt(); }
          else if (dx < -12) {               // verpasst: dieselbe Frucht kommt später noch einmal
            d.weg = d.vorbei = true; w.unterwegs--; st.verpasst++;
            w.naechstes = Math.max(w.naechstes, rechterRand() + 6);
          }
        } else if (d.typ === "pfuetze" && !d.nass && Math.abs(dx) < 6 && w.y < 1.5) {
          d.nass = true; w.bremse = 0.6; spritzer(d); K.spiele("platsch.mp3");
        }
      }
      w.dinge = w.dinge.filter(function (d) { return d.x > w.x - lucasX - 30; });
      // Finger-Hilfe, bis das Kind zum ersten Mal springt
      const naechste = w.dinge.find(function (d) { return d.typ === "obst" && d.oben && !d.weg && d.x > w.x; });
      $("finger").classList.toggle("da", !st.kannSpringen && !!naechste && naechste.x - w.x < 45);
      if (w.gesprungen) st.kannSpringen = true;
      if (w.ziel) {
        const nah = Math.min(1, Math.max(0, 1 - (w.ziel - w.x) / (sicht * 0.55)));
        w.hausSicht = Math.max(w.hausSicht, nah);
        if (w.ziel - w.x < 1 && w.y === 0) { w.tempo = 0; amZiel(); }
      }
    }
    // Am Ziel rückt Lucas links neben das Haus, die Zahl steht rechts
    const sollKamera = w.ziel ? w.hausSicht * Math.max(0, sicht / 2 - Math.min(30, sicht * 0.3) - lucasX) : 0;
    w.kamera += (sollKamera - w.kamera) * Math.min(1, dt * 4);
    if (w.y > 0 || w.vy > 0) {
      w.vy -= 155 * dt; w.y += w.vy * dt;
      if (w.y <= 0) { w.y = 0; w.vy = 0; }
    }
    if (st.phase === "jubel" && w.y === 0) { w.vy = 46; w.y = 0.1; }
    if (w.blase && (w.blase.t += dt) > 1.1) w.blase = null;
    teilchen.forEach(function (t) { t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy -= 120 * dt; });
    teilchen = teilchen.filter(function (t) { return t.t < 0.6; });
  }

  /* ---------- Funken und Wassertropfen ---------- */
  let teilchen = [];
  function funken(d) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; teilchen.push({ x: d.x, y: hoehe(d.x) + d.y, vx: Math.cos(a) * 40 + 20, vy: Math.sin(a) * 40 + 20, t: 0, f: "#FFD21F", r: 1.3 }); } }
  function spritzer(d) { for (let i = 0; i < 14; i++) teilchen.push({ x: d.x + Math.random() * 10 - 5, y: hoehe(d.x), vx: Math.random() * 70 - 15, vy: 25 + Math.random() * 35, t: 0, f: "#7cc7ea", r: 1.1 }); }

  /* ---------- Zeichnen ---------- */
  const DUNKEL = "#2b2b2b";
  function px(x) { return (x - w.x + lucasX + w.kamera) * u; }
  function py(x, y) { return boden - (hoehe(x) + y) * u; }

  function fernBild(bild, alpha) {
    if (!da(bild) || alpha <= 0) return;
    const oben = 700, ziel = boden + 4 * u;          // nur Himmel, Hügel und Haus (ohne den gemalten Weg)
    const f = Math.max(ziel / oben, B * 1.12 / 1600);
    const breite = 1600 * f, rand = breite - B;
    const gesamt = w.auf.summe * STUFEN[st.stufe].abstand + 160;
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
    w.dinge.forEach(function (d) {
      const x = px(d.x);
      if (x < -30 * u || x > B + 30 * u) return;
      if (d.typ === "pfuetze") {
        const y = py(d.x, -1);
        g.lineWidth = 0.5 * u; g.strokeStyle = DUNKEL; g.fillStyle = "#7cc7ea";
        g.beginPath(); g.ellipse(x, y, 8 * u, 2.4 * u, Math.atan2(py(d.x + 5, 0) - py(d.x - 5, 0), 10 * u), 0, 7); g.fill(); g.stroke();
        g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(x - 2.5 * u, y - 0.6 * u, 2.4 * u, 0.6 * u, 0, 0, 7); g.fill();
      } else if (d.typ === "plus") {
        const y = py(d.x, 4), r = 9 * u;
        g.lineWidth = 0.6 * u; g.strokeStyle = DUNKEL; g.fillStyle = "#9b6a3c";
        g.fillRect(x - 1.3 * u, y - 18 * u, 2.6 * u, 18 * u); g.strokeRect(x - 1.3 * u, y - 18 * u, 2.6 * u, 18 * u);
        g.fillStyle = "#F7EC7E"; kreis(x, y - 24 * u, r); g.fill(); g.stroke();
        g.fillStyle = DUNKEL; g.fillRect(x - 5 * u, y - 25.2 * u, 10 * u, 2.4 * u); g.fillRect(x - 1.2 * u, y - 29 * u, 2.4 * u, 10 * u);
      } else if (!d.weg || d.vorbei) {
        const gr = (d.klein ? 7.5 : 13) * u, y = py(d.x, d.y + Math.sin(w.zeit * 3 + d.x) * 0.8);
        g.globalAlpha = 0.45; g.fillStyle = "#fff"; kreis(x, y, gr * 0.62); g.fill(); g.globalAlpha = d.vorbei ? 0.5 : 1;
        if (da(obst[w.art])) g.drawImage(obst[w.art], x - gr / 2, y - gr / 2, gr, gr);
        g.globalAlpha = 1;
      }
    });
    // Zahl wartet am Ziel (nur Leicht/Mittel; bei Plus wählt das Kind sie erst)
    if (w.ziel && (w.zeigeZahl || !STUFEN[st.stufe].plus)) {
      const n = w.auf.summe, zx = w.ziel + Math.min(60, sicht * 0.56), hoch = (w.auf.summe > 9 ? 23 : 27) * u;
      const huepf = st.phase === "jubel" ? Math.abs(Math.sin(w.zeit * 7)) * 5 : 0;
      const ziffern = zahlTeile(n);
      ziffern.forEach(function (z, i) {
        const b = z; if (!da(b)) return;
        const breit = hoch * b.naturalWidth / b.naturalHeight;
        g.drawImage(b, px(zx) - breit / 2 + (ziffern.length > 1 ? (i - 0.5) * breit * 0.8 : 0), py(zx, huepf - 2) - hoch, breit, hoch);
      });
    }
    // Schatten und Lucas
    if (st.phase === "auftrag") return;               // solange spricht Lucas groß in der Mitte
    const x = px(w.x - w.rein), y = py(w.x, 0);
    g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(x, y + 0.6 * u, Math.max(3, 9 - w.y * 0.2) * u, 1.6 * u, 0, 0, 7); g.fill();
    malLucas(g, x, y - w.y * u + 0.6 * u, 30 * u, w.lauf * 1.25, w.y > 0.5 ? "luft" : st.phase === "lauf" ? "lauf" : "steht");
    teilchen.forEach(function (t) { g.globalAlpha = 1 - t.t / 0.6; g.fillStyle = t.f; kreis(px(t.x), boden - t.y * u, t.r * u); g.fill(); });
    g.globalAlpha = 1;
    if (w.blase) {
      const t = w.blase.t, ganz = STUFEN[st.stufe].zehner && w.blase.n % 10 === 0, gr = (ganz ? 24 : 17) * u * (STUFEN[st.stufe].zehner && !ganz ? 1 : Math.min(1, 0.4 + t * 5));
      malZahl(w.blase.n, x, Math.max(gr * 0.65, py(w.x, w.y + 37 + t * 4)), gr);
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
  function zeichen(text) { const s = document.createElement("span"); s.className = "rechen"; s.textContent = text; return s; }
  function plaetze(n, gruppe) {
    if (n > 10) {                            // je Zeile ein Zehner aus zehn Punkten
      const q = document.createElement("span"); q.className = "plaetze zehner"; q.dataset.gruppe = gruppe;
      for (let i = 0; i < n; i++) { const e = document.createElement("span"); e.className = "platz punkt"; q.appendChild(e); }
      return q;
    }
    const p = document.createElement("span"); p.className = "plaetze" + (n > 5 ? " viele" : ""); p.dataset.gruppe = gruppe;
    for (let i = 0; i < n; i++) { const e = document.createElement("span"); e.className = "platz"; e.appendChild(S.obstBild(w.art)); p.appendChild(e); }
    return p;
  }
  function baueAnzeige() {
    const a = $("anzeige"); a.innerHTML = "";
    if (!STUFEN[st.stufe].plus) { a.append(ziffer(w.auf.summe), plaetze(w.auf.summe, 0)); return; }
    w.auf.gruppen.forEach(function (n, i) {
      if (i) a.append(zeichen("+"));
      const box = document.createElement("span"); box.className = "gruppe"; box.append(plaetze(n, i), ziffer(n)); a.append(box);
    });
    const f = zeichen("?"); f.id = "ergebnis"; a.append(zeichen("="), f);
  }
  function sage(art, text) {      // art: "" = Lucas groß, "nurblase", "versteckt"
    $("erzaehler").className = "erzaehler " + art;
    $("auftrag-zahl").textContent = "";
    if (text != null) $("auftrag-text").textContent = text;
  }
  function auftragsText(n, art) {
    const name = K.t("obst." + art);
    return K.t("spiele.obstkorb.auftrag", { zahl: K.t("zahlnamen")[n], anzahl: n === 1 ? name.einer : K.t("zahlwoerter")[n] + " " + name.viele });
  }
  let wiederholen = [];
  function sprichUndMerke(namen) { wiederholen = namen; return stimme(namen); }

  /* ---------- Ablauf ---------- */
  async function neueRunde() {
    const nr = ++st.nr, auf = st.aufgaben[st.runde], plus = STUFEN[st.stufe].plus;
    groesse(); teilchen = [];
    neueWelt(auf);
    baueAnzeige();
    $("antworten").innerHTML = ""; $("ziggy").classList.remove("da");
    $("springen").classList.remove("weg");
    if (st.phase === "aus") { st.phase = "auftrag"; letzte = performance.now(); requestAnimationFrame(bild); }
    st.phase = "auftrag";
    const zehner = STUFEN[st.stufe].zehner;
    if (plus || zehner) {
      sage("", K.t("spiele.laufen.schritt"));
      if (zehner) { $("auftrag-zahl").innerHTML = ""; $("auftrag-zahl").appendChild(ziffer(auf.summe)); }
    }
    else {
      sage("", auftragsText(auf.summe, auf.art));
      $("auftrag-zahl").textContent = auf.summe; $("auftrag-zahl").style.color = K.ZAHLFARBEN[auf.summe];
    }
    await warte(350);
    if (nr !== st.nr) return;
    // Lucas läuft los, sobald der Satz fertig ist
    await Promise.all([sprichUndMerke([plus || zehner ? "schritt-fuer-schritt" : "obst-" + auf.summe]), warte(2300)]);
    if (nr !== st.nr) return;
    sage("versteckt");
    st.phase = "lauf";
  }

  function amZiel() {
    $("springen").classList.add("weg"); $("finger").classList.remove("da");
    if (STUFEN[st.stufe].plus) { st.phase = "frage"; zeigeAntworten(); }
    else if (STUFEN[st.stufe].zehner) {
      jubel(["juhu"], K.t("spiele.obstkorb.juhu"));
      $("auftrag-zahl").innerHTML = ""; $("auftrag-zahl").appendChild(ziffer(w.auf.summe));
    } else jubel(["juhu", "richtig-" + w.auf.summe],
      K.t("spiele.obstkorb.juhu") + " " + K.t("spiele.obstkorb.richtig", { zahl: K.t("zahlwoerter")[w.auf.summe] }));
  }
  async function jubel(namen, text) {
    const nr = st.nr;
    st.phase = "jubel";
    sage("nurblase", text);
    S.sterne(); S.konfetti();
    K.spiele("klatschen.mp3"); K.spiele("jingle-geschafft.mp3");
    await Promise.all([sprichUndMerke(namen), warte(3600)]);
    if (nr !== st.nr) return;
    st.runde++;
    if (st.runde >= RUNDEN) ende(); else { K.spiele("uebergang.mp3"); neueRunde(); }
  }

  /* ---------- Schwer: Wie viele sind es zusammen? ---------- */
  function zeigeAntworten() {
    const c = w.auf.summe, box = $("antworten");
    const andere = S.mische([c - 2, c - 1, c + 1, c + 2].filter(function (x) { return x >= 1 && x <= 10; })).slice(0, 2);
    box.innerHTML = ""; box.classList.remove("gesperrt");
    S.mische([c].concat(andere)).forEach(function (n, i) {
      const b = document.createElement("button");
      b.className = "antwort" + (n === 10 ? " zehn" : ""); b.style.animationDelay = i * 0.15 + "s";
      b.setAttribute("aria-label", K.t("zahlwoerter")[n]);
      (n === 10 ? [1, 0] : [n]).forEach(function (z) { const im = new Image(); im.src = zahlBilder[z].src; im.alt = ""; im.draggable = false; b.appendChild(im); });
      b.addEventListener("click", function () { antwort(b, n); });
      box.appendChild(b);
    });
  }
  async function antwort(b, n) {
    if (st.phase !== "frage" || $("antworten").classList.contains("gesperrt")) return;
    const nr = st.nr, c = w.auf.summe;
    $("antworten").classList.add("gesperrt");
    if (n === c) {
      $("ziggy").classList.remove("da");
      b.style.animationDelay = ""; b.classList.add("richtig");
      $("ergebnis").replaceWith(ziffer(c));
      const wort = K.t("zahlwoerter")[c];
      await warte(500);
      if (nr !== st.nr) return;
      w.zeigeZahl = true; $("antworten").innerHTML = "";
      jubel(["ja-richtig", "zahl-" + c], K.t("spiele.laufen.ja_richtig") + " " + wort.charAt(0).toUpperCase() + wort.slice(1) + "!");
      return;
    }
    st.fehler++;
    b.style.animationDelay = ""; b.classList.add("nein");
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    await warte(1300);
    if (nr !== st.nr) return;
    b.classList.remove("nein"); b.classList.add("falsch");
    $("ziggy").classList.remove("da");
    sage("nurblase", K.t("spiele.plusminus.nochmal_zaehlen"));
    await Promise.all([stimme(["nochmal-zaehlen"]), warte(1500)]);
    // Gemeinsam alle Früchte zählen
    const alle = $("anzeige").querySelectorAll(".platz");
    for (let i = 0; i < alle.length; i++) {
      if (nr !== st.nr) return;
      alle[i].classList.remove("voll", "zaehlt"); void alle[i].offsetWidth; alle[i].classList.add("voll", "zaehlt");
      w.blase = { n: i + 1, t: 0 };
      await Promise.all([stimme(["zahl-" + (i + 1)]), warte(850)]);
    }
    if (nr !== st.nr) return;
    sage("versteckt");
    $("antworten").classList.remove("gesperrt");
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    st.stufe = stufe; st.runde = 0; st.fehler = 0; st.verpasst = 0;
    st.aufgaben = macheAufgaben(stufe);
    $("jubel").pause();
    S.zeige("spiel");
    neueRunde();
  }
  function stoppe() { st.nr++; st.phase = "aus"; $("jubel").pause(); }
  function ende() {
    stoppe();
    S.zeige("ende");
    // Verpasste Früchte zählen nur leicht: je drei (bei den Zehnern je zehn) ein Fehler
    const n = S.sterneFuer(st.fehler + Math.floor(st.verpasst / (st.stufe === "zehner" ? 10 : 3)));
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
    K.vorladen(["huepf.mp3", "platsch.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3"]
      .concat(bereich(1, 10).map(function (n) { return "stimmen/lucas-zahl-" + n + ".mp3"; }), bereich(1, 9).map(function (n) { return "zaehl-ding-" + n + ".mp3"; })));
    S.zeigeStufenSterne("laufen");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("spiel").addEventListener("pointerdown", function (e) { if (!e.target.closest(".sprechblase, .antwort")) springe(); });
    document.addEventListener("keydown", function (e) {
      if (st.phase === "lauf" && (e.code === "Space" || e.code === "ArrowUp")) { e.preventDefault(); if (!e.repeat) springe(); }
    });
    $("sprechblase").addEventListener("click", function () { if (wiederholen.length) stimme(wiederholen); });
    $("nochmal").addEventListener("click", function () { starte(st.stufe); });
    $("andere-stufe").addEventListener("click", function () { $("jubel").pause(); S.zeige("start"); });
  });

  // Nur für Tests
  window.__laufen = { macheAufgaben: macheAufgaben, st: st, welt: function () { return w; }, springe: springe };
})();
