/* Spiel: Was ist passiert?
   Im Kumpel-Kino läuft ein kurzer, stummer Film: Vier sitzen auf der Bank, zwei gehen weg. Das Kind sucht die
   Rechnung, die dazu passt (4 − 2). In jeder Runde kommt es auch umgekehrt: Eine Rechnung steht da und das Kind
   sucht den passenden Film.
   Leicht (1. Klasse): + und − bis 10 · Mittel (2. Klasse): mal, geteilt, wie viele mehr · Schwer (3. Klasse): zwei Schritte, Geld, Zeit.
   Mathe-Regeln:
   · Film und Karte kommen immer aus derselben Rechnung e, z. B. [3, "*", 4, "-", 2].
   · Eine falsche Karte hat nie dasselbe Ergebnis und ist nie eine andere wahre Rechnung zum Film
     (zu 5 − 2 steht nie 5 − 3 da, denn drei bleiben wirklich sitzen).
   · Im Film kommen keine Zahlenfiguren als Personen vor: „Die Drei geht weg“ sähe wie „− 3“ aus.
   · Was verschwindet, hinterlässt einen Schatten. So kann man am Ende noch alles nachzählen.
   Stimmen-Regel: Es spricht nur Lucas und nur mit seinen Aufnahmen (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const T = function (k, w) { return K.t("spiele.passiert." + k, w); };
  function aus(liste) { return liste[S.zufall(0, liste.length - 1)]; }
  function neu(cls, html) { const d = document.createElement("div"); d.className = cls || ""; if (html) d.innerHTML = html; return d; }

  /* ================= Rechnungen ================= */
  const ZEICHEN = { "+": "+", "-": "−", "*": "·", ":": ":" };
  // Zerlegt in Glieder mit Vorzeichen: 20 − 3 · 4  ->  [{v:1, f:[20]}, {v:-1, f:[3,4]}]
  function glieder(e) {
    const g = [{ v: 1, f: [e[0]] }];
    for (let i = 1; i < e.length; i += 2) {
      if (e[i] === "*") g[g.length - 1].f.push(e[i + 1]);
      else if (e[i] === ":") g[g.length - 1].durch = e[i + 1];
      else g.push({ v: e[i] === "+" ? 1 : -1, f: [e[i + 1]] });
    }
    return g;
  }
  function gliedWert(g) { return g.f.reduce(function (a, b) { return a * b; }, 1) / (g.durch || 1); }
  function wert(e) { return glieder(e).reduce(function (s, g) { return s + g.v * gliedWert(g); }, 0); }
  function form(e) { return e.filter(function (x, i) { return i % 2; }).join(""); }
  function text(e) { return e.map(function (x) { return ZEICHEN[x] || x; }).join(" "); }
  // Alle Rechnungen, die zum selben Film auch wahr wären (Umkehr- und Tauschaufgaben)
  function familie(e) {
    if (e.length !== 3) return [];
    const a = e[0], b = e[2], c = wert(e);
    if (e[1] === "+") return [[b, "+", a], [c, "-", a], [c, "-", b]];
    if (e[1] === "-") return [[a, "-", c], [b, "+", c], [c, "+", b]];
    if (e[1] === "*") return [[b, "*", a], [c, ":", a], [c, ":", b]];
    return [[a, ":", c], [b, "*", c], [c, "*", b]];
  }
  function erlaubt(e) {      // nur ganze Zahlen von 1 an, auch unterwegs
    let s = 0;
    return e.every(function (x) { return typeof x === "string" || x >= 1; }) &&
      glieder(e).every(function (g) { s += g.v * gliedWert(g); return s >= 1 && Number.isInteger(s); });
  }
  // Falsche Rechnungen: zuerst der typische Fehler (falsches Zeichen), dann eine falsche Zahl
  function falsche(e, wieViele, geht) {
    const x = e[0], y = e[2], z = e[4], d = aus([1, -1]);
    const ideen = {
      "+": [[x, "-", y], [x, "+", y + d], [x + d, "+", y], [x, "+", y - d], [y, "-", x]],
      "-": [[x, "+", y], [x, "-", y + d], [x, "-", y - d], [x + d, "-", y], [x - d, "-", y]],
      "*": [[x, "+", y], [x + d, "*", y], [x, "*", y + d], [x - d, "*", y], [x, "*", y - d]],
      ":": [[x, "-", y], [x, "+", y], [x, "-", y + 1]],
      "*+": [[x, "+", y, "+", z], [x, "*", y, "-", z], [x + d, "*", y, "+", z], [x - d, "*", y, "+", z]],
      "*-": [[x, "*", y, "+", z], [x, "+", y, "-", z], [x + d, "*", y, "-", z], [x - d, "*", y, "-", z]],
      "-+": [[x, "+", y, "-", z], [x, "-", y, "-", z], [x, "+", y, "+", z]],
      "--": [[x, "-", y, "+", z], [x, "+", y, "+", z], [x, "+", y, "-", z]],
      "-*": [[x, "-", y, "-", z], [x, "+", y, "*", z], [x, "-", z], [x, "-", y + d, "*", z]]
    }[form(e)];
    const tabu = familie(e).concat([e]).map(text), nehmen = [], werte = [wert(e)];
    ideen.forEach(function (f) {
      if (nehmen.length >= wieViele || !erlaubt(f) || tabu.indexOf(text(f)) >= 0 || werte.indexOf(wert(f)) >= 0 || (geht && !geht(f))) return;
      nehmen.push(f); werte.push(wert(f));
    });
    return nehmen;
  }

  /* ================= Bühne =================
     Eine Leinwand mit 1000 × 600 Einheiten, die per scale auf jede Größe passt.
     Jedes Ding kennt seine Mitte (x, y). fertig(): spult den Film ohne Ton sofort ans Ende. */
  function Buehne(rahmen, bild) {
    const b = this;
    b.rahmen = rahmen;
    b.el = neu("buehne"); b.el.style.backgroundImage = "url(" + K.BASIS + "hintergruende/" + (bild || "dorfweg.jpg") + ")";
    rahmen.appendChild(b.el);
    b.lauf = 0; b.schnell = false; b.ergebnis = [];
    b.passe = function () { if (rahmen.clientWidth) b.el.style.transform = "scale(" + rahmen.clientWidth / 1000 + ")"; };
    b.passe();
  }
  Buehne.prototype = {
    leer: function () { this.lauf++; this.el.innerHTML = ""; this.ergebnis = []; this.nachLoesung = null; },
    pause: function (ms) {
      const b = this, nr = b.lauf;
      if (b.schnell) return Promise.resolve();
      return new Promise(function (r) { setTimeout(function () { if (nr === b.lauf) r(); }, ms); });
    },
    ton: function (n) { if (!this.schnell) K.spiele(n + ".mp3"); },
    ding: function (n) { this.ton(n >= 1 && n <= 10 ? "zaehl-ding-" + n : "zaehl-ding"); },
    // macher: Funktion, die den Inhalt baut (so kann auch der Schatten neu gebaut werden)
    setze: function (macher, x, y, w, h, z) {
      const d = neu("ding"); d.appendChild(macher());
      d.style.width = w + "px"; d.style.height = h + "px"; d.style.zIndex = z || 5;
      d.o = { macher: macher, w: w, h: h, x: x, y: y, s: 1, r: 0, a: 1 };
      this.stelle(d); this.el.appendChild(d);
      return d;
    },
    lage: function (o) { return "translate(" + (o.x - o.w / 2) + "px," + (o.y - o.h / 2) + "px) rotate(" + o.r + "deg) scale(" + o.s + ")"; },
    stelle: function (d) { d.style.transform = this.lage(d.o); d.style.opacity = d.o.a; },
    // Gleiten
    zu: function (d, ziel, ms, art) {
      const von = this.lage(d.o), va = d.o.a; Object.assign(d.o, ziel); this.stelle(d);
      if (!this.schnell) d.animate([{ transform: von, opacity: va }, { transform: this.lage(d.o), opacity: d.o.a }], { duration: ms, easing: art || "ease-in-out" });
    },
    // Im Bogen hüpfen
    huepf: function (d, ziel, ms, hoch) {
      const alt = Object.assign({}, d.o); Object.assign(d.o, ziel); this.stelle(d);
      if (this.schnell) return;
      const n = d.o, bilder = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, m = Object.assign({}, n, { x: alt.x + (n.x - alt.x) * t, y: alt.y + (n.y - alt.y) * t - (hoch || 110) * 4 * t * (1 - t), s: alt.s + (n.s - alt.s) * t, r: alt.r + (n.r - alt.r) * t });
        bilder.push({ transform: this.lage(m), opacity: t < 1 ? alt.a : n.a });
      }
      d.animate(bilder, { duration: ms || 420, easing: "linear" });
    },
    schatten: function (d) {
      const o = d.o, g = this.setze(o.macher, o.x, o.y, o.w, o.h, 4);
      g.classList.add("schatten"); g.o.s = o.s; this.stelle(g);
      return g;
    },
    weg: function (d) { const b = this; if (b.schnell) d.remove(); else setTimeout(function () { d.remove(); }, 20); },
    /* ---- Requisiten ---- */
    obst: function (art, x, y, g, z) { const d = this.setze(function () { return S.obstBild(art); }, x, y, g, g, z || 6); d.classList.add("frucht"); return d; },
    // Figur: fuss = Höhe der Füße
    figur: function (name, x, fuss, h, z) {
      const w = h * BREITE[name];
      const d = this.setze(function () {
        const f = neu("figur f-" + name, '<img src="' + K.BASIS + "bilder/figuren/" + (name === "lucas" ? "lucas-film" : name) + '.png" alt="" draggable="false">');
        if (name === "lucas") f.appendChild(neu("lauf"));
        return f;
      }, x, fuss - h / 2, w, h, z || 8);
      d.name = name; return d;
    },
    geh: async function (d, x, ms, mit) {
      const b = this, dx = x - d.o.x;
      d.classList.add("geht"); d.classList.toggle("links", dx < 0);
      b.zu(d, { x: x }, ms, "linear");
      (mit || []).forEach(function (m) { b.zu(m, { x: m.o.x + dx }, ms, "linear"); });
      await b.pause(ms);
      d.classList.remove("geht", "links");
    },
    blase: function (html, x, y, z) {
      const d = this.setze(function () { return neu("film-blase", html); }, x, y, 170, 100, z || 30);
      return d;
    }
  };
  const BREITE = { lucas: 584 / 866, bruno: 354 / 600, ziggy: 497 / 600, bobo: 633 / 420 };
  const OBST = ["apfel", "birne", "orange", "pflaume", "erdbeere", "kirsche"];

  // Plätze in Fünferreihen (bis 10) oder Zehnerreihen mit Lücke in der Mitte (bis 20)
  function plaetze(n, x, y, g) {
    const zehn = n > 10, je = zehn ? 10 : 5, reihen = Math.ceil(n / je), liste = [];
    const breite = (Math.min(n, je) - 1) * g + (zehn ? g * .4 : 0);
    for (let i = 0; i < n; i++) {
      const sp = i % je, r = Math.floor(i / je);
      liste.push({ x: x - breite / 2 + sp * g + (zehn && sp > 4 ? g * .4 : 0), y: y + (r - (reihen - 1) / 2) * g * 1.02 });
    }
    return liste;
  }
  function decke(b, w, h, y) { return b.setze(function () { return neu("decke"); }, 500, y, w, h, 1); }
  function obstAufDecke(b, art, a, gesamt) {
    const viel = gesamt > 10, g = viel ? 62 : 84, p = plaetze(gesamt, 500, 410, g);
    decke(b, viel ? 720 : 480, viel ? 190 : 230, 415);
    const liste = [];
    for (let i = 0; i < a; i++) liste.push(b.obst(art, p[i].x, p[i].y, g * .9));
    return { p: p, g: g * .9, liste: liste };
  }
  function bank(b, w, y) { return b.setze(function () { return neu("bank", "<i></i><i></i><b></b><b></b>"); }, 500, y, w, 170, 1); }
  // Kiste von oben: alle Früchte sind sichtbar
  function kiste(b, x, y, z) { return b.setze(function () { return neu("kiste"); }, x, y, 176, 128, z || 3); }
  function kistenPlaetze(n, x, y) {
    const je = n > 6 ? 5 : n === 4 ? 2 : 3, r = Math.ceil(n / je), g = n > 6 ? 31 : 48, l = [];
    for (let i = 0; i < n; i++) {
      const inReihe = Math.min(je, n - Math.floor(i / je) * je);
      l.push({ x: x + (i % je - (inReihe - 1) / 2) * g, y: y + (Math.floor(i / je) - (r - 1) / 2) * g });
    }
    return { p: l, g: g * .94 };
  }

  const FARBEN = ["#F25C68", "#3F68E0", "#E09A35", "#C64BF0", "#4EC3DB"];
  function ballon(b, farbe, x, y, h, z) {
    return b.setze(function () {
      return neu("ballon", '<svg viewBox="0 0 80 100"><path d="M40 3C17 3 6 21 6 40c0 21 17 39 34 45 17-6 34-24 34-45C74 21 63 3 40 3z" fill="' + farbe + '" stroke="#222" stroke-width="4"/><path d="M40 85l-7 11h14z" fill="' + farbe + '" stroke="#222" stroke-width="4" stroke-linejoin="round"/><ellipse cx="25" cy="30" rx="6" ry="11" fill="#fff" opacity=".6" transform="rotate(18 25 30)"/></svg>');
    }, x, y, h * .8, h, z || 6);
  }
  function schnur(b, d, x, y) {
    const o = d.o, s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), y0 = o.y + o.h * .46;
    s.setAttribute("viewBox", "0 0 1000 600"); s.setAttribute("class", "schnur");
    s.innerHTML = '<path d="M' + o.x + " " + y0 + "Q" + (o.x + x) / 2 + " " + (y0 + (y - y0) * .75) + " " + x + " " + y + '" fill="none" stroke="#444" stroke-width="2.5"/>';
    b.el.appendChild(s); d.schnur = s;
  }

  /* ================= Filme =================
     geht(e): Kann dieser Film die Rechnung zeigen?  mach(): denkt sich eine Rechnung aus.
     bau(b, e): Anfangsbild; gibt den Ablauf zurück. b.ergebnis: genau die Dinge, deren Anzahl das Ergebnis ist. */
  const ist = function (e, f) { return form(e) === f; };
  async function einzeln(b, liste, fn, ms) { for (let i = 0; i < liste.length; i++) { fn(liste[i], i); await b.pause(ms); } }

  const FILME = {
    // Freunde kommen zur Bank oder gehen weg
    bank: {
      geht: function (e) { return (ist(e, "+") && wert(e) <= 4) || (ist(e, "-") && e[0] <= 4); },
      mach: function (op) { return op === "+" ? aus([[1, "+", 2], [2, "+", 1], [1, "+", 3], [3, "+", 1], [2, "+", 2]]) : aus([[3, "-", 1], [3, "-", 2], [4, "-", 1], [4, "-", 2], [4, "-", 3]]); },
      bau: function (b, e) {
        const plus = e[1] === "+", alle = plus ? wert(e) : e[0], namen = S.mische(["lucas", "bruno", "ziggy", "bobo"]).slice(0, alle);
        bank(b, 800, 455);
        const fuss = function (n) { return n === "bobo" ? 440 : 515; }, hoch = function (n) { return n === "bobo" ? 118 : 220; };
        const x = function (i) { return 500 + (i - (alle - 1) / 2) * 190; };
        const da = namen.map(function (n, i) {
          const sitzt = !plus || i < e[0];
          return b.figur(n, sitzt ? x(i) : 1150, sitzt ? fuss(n) : 575, hoch(n));
        });
        return async function () {
          await b.pause(1300);
          if (plus) for (let i = e[0]; i < alle; i++) {
            await b.geh(da[i], x(i), 1100);
            b.ton("huepf"); b.huepf(da[i], { y: fuss(namen[i]) - hoch(namen[i]) / 2 }, 350, 60); da[i].classList.add("neu");
            await b.pause(550);
          } else for (let i = alle - 1; i >= alle - e[2]; i--) {
            b.schatten(da[i]);
            b.ton("huepf"); b.huepf(da[i], { y: 575 - hoch(namen[i]) / 2 }, 350, 60);
            await b.pause(420);
            await b.geh(da[i], 1150, 1000);
          }
          b.ergebnis = plus ? da : da.slice(0, alle - e[2]);
        };
      }
    },
    // Lucas bringt Obst dazu
    dazu: {
      geht: function (e) { return ist(e, "+") && wert(e) <= 20 && e[2] <= 9; },
      mach: function (op, stufe) {
        if (stufe === "mittel") { const b = S.zufall(3, 7); return [S.zufall(8, 20 - b), "+", b]; }
        const b = S.zufall(2, 4); return [S.zufall(3, 9 - b), "+", b];
      },
      bau: function (b, e) {
        const art = aus(OBST), d = obstAufDecke(b, art, e[0], wert(e)), neue = [];
        const l = b.figur("lucas", -120, 580, 240, 9);
        for (let i = 0; i < e[2]; i++) neue.push(b.obst(art, -120 + (i % 3 - (Math.min(3, e[2]) - 1) / 2) * 50, 325 - Math.floor(i / 3) * 50, 50, 10));
        return async function () {
          await b.pause(1300);
          await b.geh(l, d.g > 60 ? 130 : 90, 1100, neue);
          await b.pause(250);
          await einzeln(b, neue.slice().reverse(), function (f, i) {
            const p = d.p[e[0] + i]; f.o.w = f.o.h = d.g; f.style.width = f.style.height = d.g + "px"; f.style.zIndex = 7;
            b.huepf(f, { x: p.x, y: p.y }, 420); b.ding(e[0] + i + 1); f.classList.add("neu");
          }, 430);
          await b.pause(300);
          b.ergebnis = d.liste.concat(neue.reverse());
        };
      }
    },
    // Zwei legen zusammen
    zusammen: {
      geht: function (e) { return ist(e, "+") && wert(e) <= 10 && e[0] <= 6 && e[2] <= 6; },
      mach: function () { const a = S.zufall(2, 5); return [a, "+", S.zufall(2, Math.min(5, 9 - a))]; },
      bau: function (b, e) {
        const art = aus(OBST), p = plaetze(wert(e), 500, 410, 84);
        decke(b, 480, 230, 415);
        const wer = [b.figur("lucas", -130, 580, 240, 9), b.figur("bruno", 1130, 580, 250, 9)];
        const hat = [0, 1].map(function (k) {
          const n = e[k * 2], l = [];
          for (let i = 0; i < n; i++) l.push(b.obst(art, (k ? 1130 : -130) + (i % 3 - (Math.min(3, n) - 1) / 2) * 56, (k ? 300 : 315) - Math.floor(i / 3) * 56, 54, 10));
          return l;
        });
        return async function () {
          await b.pause(500);
          b.geh(wer[0], 130, 1100, hat[0]); await b.geh(wer[1], 870, 1100, hat[1]);
          await b.pause(900);
          let n = 0;
          for (let k = 0; k < 2; k++) {
            await einzeln(b, hat[k], function (f) { f.o.w = f.o.h = 76; f.style.width = f.style.height = "76px"; f.style.zIndex = 7; b.huepf(f, p[n], 420); b.ding(++n); if (k) f.classList.add("neu"); }, 400);
            await b.pause(350);
          }
          b.ergebnis = hat[0].concat(hat[1]);
        };
      }
    },
    // Ziggy nascht: was er frisst, ist weg
    ziggy: {
      geht: function (e) { return ist(e, "-") && e[0] <= 20 && e[2] <= 9; },
      mach: function (op, stufe) {
        if (stufe === "mittel") return [S.zufall(12, 19), "-", S.zufall(3, 6)];
        const a = S.zufall(5, 10); let x; do { x = S.zufall(2, 4); } while (x * 2 === a); return [a, "-", x];
      },
      bau: function (b, e) {
        const d = obstAufDecke(b, aus(OBST), e[0], e[0]), z = b.figur("ziggy", 1130, 585, 260, 9);
        return async function () {
          await b.pause(1500);
          const platz = e[0] > 10 ? 935 : 880;
          await b.geh(z, platz, 800);
          await b.pause(200);
          await naschen(b, z, d.liste, e[2]);
          await b.geh(z, 1130, 700);
          b.ergebnis = d.liste.slice(0, e[0] - e[2]);
        };
      }
    },
    // Bruno plumpst auf die Bank, und ein paar Früchte rollen davon
    rollt: {
      geht: function (e) { return ist(e, "-") && e[0] <= 8; },
      mach: function () { const a = S.zufall(5, 8); let x; do { x = S.zufall(2, 4); } while (x * 2 === a); return [a, "-", x]; },
      bau: function (b, e) {
        const art = aus(["apfel", "orange", "pflaume"]), l = [];
        bank(b, 860, 455);
        for (let i = 0; i < e[0]; i++) l.push(b.obst(art, 300 + i * 78, 402, 72));
        const br = b.figur("bruno", -120, 575, 260, 8);
        return async function () {
          await b.pause(1400);
          await b.geh(br, 160, 1000);
          b.huepf(br, { y: 385 }, 450, 90); await b.pause(430);
          b.ton("plumps"); b.el.animate([{ translate: "0 0" }, { translate: "0 10px" }, { translate: "0 0" }], 220);
          for (let i = e[0] - 1; i >= e[0] - e[2]; i--) {
            const f = l[i]; b.schatten(f); b.ton("huepf");
            b.zu(f, { x: 960, r: 260 }, 500, "ease-in"); await b.pause(480);
            b.huepf(f, { x: 1090, y: 640, r: 600 }, 480, 60); await b.pause(260);
          }
          b.blase(T("passt_schon"), 260, 175); await b.pause(700);
          b.ergebnis = l.slice(0, e[0] - e[2]);
        };
      }
    },
    // Bobos Luftballons: fliegen weg (−) oder kommen dazu (+), auch beides nacheinander
    ballons: {
      geht: function (e) {
        const f = form(e); if (["+", "-", "-+", "+-", "--", "++"].indexOf(f) < 0) return false;
        let s = e[0], m = s; for (let i = 1; i < e.length; i += 2) { s += e[i] === "+" ? e[i + 1] : -e[i + 1]; m = Math.max(m, s); } return m <= 15;
      },
      mach: function (op) {
        if (op === "2") { const a = S.zufall(6, 9), x = S.zufall(2, 4); let y; do { y = S.zufall(2, 4); } while (y === x); return aus([true, false]) ? [a, "-", x, "+", y] : [a + 3, "-", x, "-", y]; }
        const a = S.zufall(4, 9); let x; do { x = S.zufall(2, op === "-" ? 3 : Math.min(3, 10 - a) || 1); } while (op === "-" && x * 2 === a);
        return op === "+" ? [Math.min(a, 10 - x), "+", x] : [a, "-", x];
      },
      bau: function (b, e) {
        let s = e[0], max = s; for (let i = 1; i < e.length; i += 2) { s += (e[i] === "+" ? 1 : -1) * e[i + 1]; max = Math.max(max, s); }
        // Bei a − b + c kommen die neuen auf eigene Plätze hinten dran, damit die Schatten sichtbar bleiben
        let zahl = e[0]; for (let i = 1; i < e.length; i += 2) if (e[i] === "+") zahl += e[i + 1];
        const farben = S.mische(FARBEN.slice()), hx = 500, hy = 440;
        const je = zahl > 10 ? 7 : 5, reihen = Math.ceil(zahl / je), g = 104;
        const p = []; for (let i = 0; i < zahl; i++) p.push({ x: 500 + (i % je - (je - 1) / 2) * g, y: 70 + Math.floor(i / je) * 112 + (reihen < 2 ? 80 : reihen < 3 ? 30 : 0) });
        const bobo = b.figur("bobo", 500, 580, 145, 9);
        let da = p.slice(0, e[0]).map(function (q) { const d = ballon(b, farben[0], q.x, q.y, 100); schnur(b, d, hx, hy); return d; });
        let naechster = e[0];
        return async function () {
          await b.pause(1600);
          for (let i = 1; i < e.length; i += 2) {
            for (let k = 0; k < e[i + 1]; k++) {
              if (e[i] === "-") {
                const d = da.pop(); b.schatten(d); d.schnur.remove(); b.ton("ballon-weg");
                b.zu(d, { x: d.o.x + S.zufall(-60, 60), y: -120, r: S.zufall(-14, 14) }, 1100, "ease-in"); await b.pause(560);
              } else {
                const q = p[naechster++], d = ballon(b, farben[1], 1080, q.y + 120, 100); d.classList.add("neu");
                b.zu(d, q, 800, "ease-out"); await b.pause(760); schnur(b, d, hx, hy); b.ding(da.length + 1); da.push(d); await b.pause(120);
              }
            }
            if (e[i] === "-") { bobo.classList.add("zittert"); await b.pause(700); bobo.classList.remove("zittert"); }
            await b.pause(600);
          }
          b.ergebnis = da;
        };
      }
    },
    // Lucas schleppt mehrmals gleich viel heran: g · n, danach nascht Ziggy (− m) oder Lucas legt einzelne dazu (+ m)
    kisten: {
      geht: function (e) {
        const f = form(e); if (["*", "*+", "*-"].indexOf(f) < 0) return false;
        return e[0] >= 2 && e[0] <= 5 && e[2] >= 2 && e[2] <= 10 && (!e[4] || e[4] <= 6);
      },
      mach: function (op) {
        let g, n; do { g = S.zufall(2, 5); n = S.zufall(2, 6); } while (g === n || g * n < 8);
        return op ? [g, "*", n, op, S.zufall(2, 4)] : [g, "*", n];
      },
      bau: function (b, e) {
        const art = aus(OBST), g = e[0], n = e[2], zwei = e.length > 3, y = zwei ? 390 : 420, alle = [], l = b.figur("lucas", -120, 580, 230, 9);
        const x = function (i) { return 500 + (i - (g - 1) / 2) * 186; };
        return async function () {
          await b.pause(300);
          for (let i = 0; i < g; i++) {
            const pl = kistenPlaetze(n, -120, 290), k = kiste(b, -120, 290, 10);
            const drin = pl.p.map(function (q) { return b.obst(art, q.x, q.y, pl.g, 11); });
            await b.geh(l, x(i), 500 + 190 * (i + 1) * .8, [k].concat(drin));
            const dy = y - 290;
            [k].concat(drin).forEach(function (d) { b.zu(d, { y: d.o.y + dy }, 260, "ease-in"); });
            b.ton("plumps"); await b.pause(320);
            k.style.zIndex = 3; drin.forEach(function (d) { d.style.zIndex = 6; }); alle.push(drin);
            b.ding(i + 1);
            if (i < g - 1) { await b.geh(l, -120, 380 + 60 * i); }
          }
          await b.geh(l, zwei && e[3] === "+" ? 60 : -140, 500);
          let flach = [].concat.apply([], alle);
          if (zwei) {
            await b.pause(300);
            if (e[3] === "-") {
              const z = b.figur("ziggy", 1130, 585, 200, 12);
              await b.geh(z, 940, 600);
              const rest = flach.slice(); await naschen(b, z, rest, e[4]); await b.geh(z, 1130, 600); flach = flach.slice(0, flach.length - e[4]);
            } else for (let i = 0; i < e[4]; i++) {
              const f = b.obst(art, 60, 400, 56, 12); b.huepf(f, { x: 500 + (i - (e[4] - 1) / 2) * 70, y: 520 }, 450); b.ding(i + 1);
              f.classList.add("neu"); flach.push(f); await b.pause(430);
            }
          }
          b.ergebnis = flach;
        };
      }
    },
    // Jeder Kumpel hat gleich viele Ballons: g · n
    ballonsMal: {
      geht: function (e) { return ist(e, "*") && e[0] >= 2 && e[0] <= 4 && e[2] >= 2 && e[2] <= 6; },
      mach: function () { let g, n; do { g = S.zufall(3, 4); n = S.zufall(2, 6); } while (g === n); return [g, "*", n]; },
      bau: function (b, e) {
        const namen = S.mische(["lucas", "bruno", "ziggy", "bobo"]).slice(0, e[0]), g = e[0], n = e[2], farben = S.mische(FARBEN.slice()), alle = [];
        const gruppen = namen.map(function (name, i) {
          const x = 1200, h = name === "bobo" ? 125 : 215, f = b.figur(name, x, 580, h, 9), je = n === 4 ? 2 : 3, r = Math.ceil(n / je);
          const ba = []; for (let k = 0; k < n; k++) {
            const inReihe = Math.min(je, n - Math.floor(k / je) * je);
            ba.push(ballon(b, farben[i], x + (k % je - (inReihe - 1) / 2) * 70, 235 - (r - 1 - Math.floor(k / je)) * 90, 84));
          }
          return { f: f, ba: ba, x: 500 + (i - (g - 1) / 2) * 240 };
        });
        return async function () {
          await b.pause(300);
          for (let i = 0; i < g; i++) {
            const q = gruppen[i];
            await b.geh(q.f, q.x, 1300 - i * 180, q.ba);
            q.ba.forEach(function (d) { schnur(b, d, q.x, q.f.name === "bobo" ? 462 : 385); alle.push(d); });
            b.ding(i + 1); await b.pause(450);
          }
          b.ergebnis = alle;
        };
      }
    },
    // Gerecht verteilen: Jeder bekommt immer eins, bis nichts mehr da ist (t : k)
    verteilen: {
      geht: function (e) { return ist(e, ":") && e[0] <= 20 && e[2] >= 2 && e[2] <= 4 && e[0] % e[2] === 0 && wert(e) <= 6; },
      mach: function () { let k, j; do { k = S.zufall(2, 4); j = S.zufall(2, 5); } while (k === j); return [k * j, ":", k]; },
      bau: function (b, e) {
        const art = aus(OBST), k = e[2], je = wert(e), namen = S.mische(["lucas", "bruno", "ziggy", "bobo"]).slice(0, k);
        const x = function (i) { return 500 + (i - (k - 1) / 2) * 244; };
        decke(b, e[0] > 10 ? 640 : 330, e[0] > 5 ? 150 : 90, 95).classList.add("tisch");
        const l = plaetze(e[0], 500, 95, 56).map(function (p) { return b.obst(art, p.x, p.y, 50); });
        namen.forEach(function (n, i) { b.figur(n, x(i), 490, n === "bobo" ? 130 : 230, 4); b.setze(function () { return neu("teller"); }, x(i), 535, 234, 100, 5); });
        const teller = namen.map(function () { return []; });
        return async function () {
          await b.pause(1500);
          for (let i = 0; i < e[0]; i++) {
            const m = i % k, r = Math.floor(i / k), f = l[i], oben = je > 3 ? Math.ceil(je / 2) : je;
            const z = r < oben ? { x: r - (oben - 1) / 2, y: je > 3 ? 516 : 535 } : { x: r - oben - (je - oben - 1) / 2, y: 558 };
            b.schatten(f); f.style.zIndex = 12; f.o.s = 1;
            b.huepf(f, { x: x(m) + z.x * 50, y: z.y, s: .9 }, 380, 60); b.ding(r + 1); teller[m].push(f);
            await b.pause(m === k - 1 ? 430 : 230);
          }
          b.gruppen = teller; b.ergebnis = teller[0];
        };
      }
    },
    // Einpacken: immer n in eine Kiste, wie viele Kisten? (t : n)
    packen: {
      geht: function (e) { return ist(e, ":") && e[0] <= 20 && e[2] >= 2 && e[2] <= 6 && e[0] % e[2] === 0 && wert(e) >= 2 && wert(e) <= 5; },
      mach: function () { let k, n; do { k = S.zufall(2, 5); n = S.zufall(2, 6); } while (k === n || k * n > 20 || k * n < 6); return [k * n, ":", n]; },
      bau: function (b, e) {
        const art = aus(OBST), n = e[2], k = wert(e), x = function (i) { return 500 + (i - (k - 1) / 2) * 190; };
        decke(b, e[0] > 10 ? 700 : 380, e[0] > 5 ? 165 : 100, 215);
        const l = plaetze(e[0], 500, 215, 62).map(function (p) { return b.obst(art, p.x, p.y, 56); });
        return async function () {
          const kisten = [];
          await b.pause(1500);
          for (let i = 0; i < k; i++) {
            const ki = kiste(b, x(i), 700, 3); b.zu(ki, { y: 460 }, 350, "ease-out"); await b.pause(380);
            const pl = kistenPlaetze(n, x(i), 460);
            for (let j = 0; j < n; j++) {
              const f = l[i * n + j]; b.schatten(f); f.style.zIndex = 12;
              b.huepf(f, { x: pl.p[j].x, y: pl.p[j].y, s: pl.g / 56 }, 340, 50); b.ding(j + 1); await b.pause(230);
            }
            await b.pause(250); b.ton("plumps"); kisten.push(ki); await b.pause(200);
          }
          b.ergebnis = kisten;
        };
      }
    },
    // Wie viele mehr? Zwei Reihen, Partner werden verbunden, der Rest leuchtet
    vergleich: {
      frage: "wie_viele_mehr",
      geht: function (e) { return ist(e, "-") && e[0] <= 11; },
      mach: function () { const a = S.zufall(7, 11); let x; do { x = S.zufall(3, a - 2); } while (x * 2 === a); return [a, "-", x]; },
      bau: function (b, e) {
        const art = S.mische(OBST.slice()), x = function (i) { return 245 + i * 68; };
        decke(b, 960, 130, 200).classList.add("reihe"); decke(b, 960, 130, 450).classList.add("reihe");
        b.figur("bruno", 110, 270, 220, 9); b.figur("lucas", 110, 525, 200, 9);
        const o = [], u = [];
        for (let i = 0; i < e[0]; i++) o.push(b.obst(art[0], x(i), 200, 62));
        for (let i = 0; i < e[2]; i++) u.push(b.obst(art[1], x(i), 450, 62));
        return async function () {
          await b.pause(1700);
          for (let i = 0; i < e[2]; i++) { b.setze(function () { return neu("strich"); }, x(i), 325, 10, 170, 3); b.ding(i + 1); await b.pause(230); }
          await b.pause(300);
          b.ergebnis = o.slice(e[2]);
          const r = b.ergebnis, mitte = (r[0].o.x + r[r.length - 1].o.x) / 2;
          b.setze(function () { return neu("mehr"); }, mitte, 200, r.length * 68 + 12, 96, 2);
          b.frage = b.blase("<b>?</b>", mitte, 330); b.ton("huepf");
          b.nachLoesung = function () { b.frage.firstChild.innerHTML = "<b>+" + wert(e) + "</b>"; };
          await b.pause(500);
        };
      }
    },
    // Einkaufen: vom Geldschein g · p oder p + q bezahlen, was kommt zurück?
    geld: {
      frage: "wie_viel_geld", einheit: "€",
      geht: function () { return false; },          // nur als Film → Rechnung
      mach: function (op) {
        if (op === "*") { let g, p; do { g = S.zufall(2, 4); p = S.zufall(2, 6); } while (g === p || g * p > 18); return [20, "-", g, "*", p]; }
        let p, q; do { p = S.zufall(3, 9); q = S.zufall(2, 9); } while (p === q || p + q > 17); return [20, "-", p, "-", q];
      },
      bau: function (b, e) {
        const mal = form(e) === "-*", preise = mal ? Array(e[2]).fill(e[4]) : [e[2], e[4]];
        const ware = S.mische(Object.keys(WAREN)), x = function (i) { return 620 + (i - (preise.length - 1) / 2) * 118; };
        b.figur("bruno", 900, 400, 270, 3);
        b.setze(function () { return neu("theke"); }, 695, 470, 590, 190, 5);
        const sachen = preise.map(function (p, i) {
          return b.setze(function () { return neu("ware", WAREN[ware[mal ? 0 : i]] + '<span class="preis">' + p + " €</span>"); }, x(i), 335, 110, 150, 6);
        });
        const l = b.figur("lucas", -130, 580, 260, 9), schein = b.setze(function () { return neu("schein", "<b>" + e[0] + " €</b>"); }, -130, 285, 170, 88, 10);
        return async function () {
          await b.pause(400);
          await b.geh(l, 170, 1100, [schein]); await b.pause(900);
          await einzeln(b, sachen, function (d, i) { d.style.zIndex = 12; b.huepf(d, { x: 62 + i * 88, y: 512, s: .78 }, 480, 90); b.ding(i + 1); }, 750);
          await b.pause(300);
          b.zu(schein, { x: 780, y: 300 }, 700); await b.pause(700); b.ton("kasse");
          b.frage = b.blase("<b>? €</b>", 740, 130); await b.pause(600);
          b.nachLoesung = function () { b.frage.firstChild.innerHTML = "<b>" + wert(e) + " €</b>"; b.ton("kasse"); };
        };
      }
    },
    // Runden laufen und ausruhen: g · t + p Minuten
    runden: {
      frage: "wie_viele_minuten", einheit: "min",
      geht: function () { return false; },
      mach: function () { let t, p; do { t = aus([5, 10, 15, 20]); p = aus([5, 10, 15]); } while (t === p); return [t > 10 ? 2 : S.zufall(2, 4), "*", t, "+", p]; },
      bau: function (b, e) {
        const teile = Array(e[0]).fill(e[2]).concat([e[4]]);
        bank(b, 300, 455).o.x = 800; b.stelle(b.el.lastChild);
        const u = uhr(b, 500, 108, 190); u.stell(0);
        const l = b.figur("lucas", -130, 580, 230, 9);
        const schild = function (i, art) { b.setze(function () { return neu("zeit " + art, "<b>" + teile[i] + " min</b>"); }, 500 + (i - (teile.length - 1) / 2) * 165, 248, 154, 58, 12); };
        return async function () {
          await b.pause(500);
          let min = 0;
          for (let i = 0; i < e[0]; i++) {
            l.o.x = -130; b.stelle(l);
            u.dreh(min, min += e[2], 1500); await b.geh(l, 1130, 1500);
            schild(i, "laeuft"); b.ding(i + 1); await b.pause(350);
          }
          l.o.x = -130; b.stelle(l); await b.geh(l, 800, 1100);
          b.huepf(l, { y: 400 }, 300, 40); b.ton("huepf"); await b.pause(350);
          u.dreh(min, min + e[4], 1200); await b.pause(1200);
          schild(e[0], "ruht"); b.ton("plumps"); await b.pause(500);
        };
      }
    },
    // Von … bis …: Wie viele Stunden?
    spanne: {
      frage: "wie_viele_stunden", einheit: "h",
      geht: function () { return false; },
      mach: function () { const v = S.zufall(9, 15), d = S.zufall(3, 5); return [v + d, "-", v]; },
      bau: function (b, e) {
        const v = e[2], bis = e[0], marke = function (h) { return "<b>" + h + ":00</b>"; };
        const u1 = uhr(b, 210, 190, 250); u1.stell(v * 60);
        b.setze(function () { return neu("zeit", marke(v)); }, 210, 355, 170, 66, 8);
        const u2 = uhr(b, 790, 190, 250); u2.stell(v * 60);
        const m2 = b.setze(function () { return neu("zeit", marke(v)); }, 790, 355, 170, 66, 8);
        const l = b.figur("lucas", 210, 585, 200, 9);
        return async function () {
          await b.pause(1500);
          const n = bis - v, ms = 900;
          b.geh(l, 790, n * ms);
          for (let i = 1; i <= n; i++) { u2.dreh((v + i - 1) * 60, (v + i) * 60, ms - 150); await b.pause(ms); m2.firstChild.innerHTML = marke(v + i); b.ding(i); }
          await b.pause(300);
          b.frage = b.blase("<b>? h</b>", 500, 190); await b.pause(500);
          b.nachLoesung = function () { b.frage.firstChild.innerHTML = "<b>" + wert(e) + " h</b>"; };
        };
      }
    }
  };

  // Ziggy frisst die letzten n Dinge der Liste, übrig bleiben Schatten
  async function naschen(b, z, liste, n) {
    for (let i = 0; i < n; i++) {
      const f = liste[liste.length - 1 - i]; b.schatten(f); f.style.zIndex = 20;
      b.huepf(f, { x: z.o.x + 8, y: z.o.y - z.o.h * .17, s: .45, a: 0 }, 420, 80); await b.pause(420);
      b.ton("mampf"); z.classList.remove("kaut"); void z.offsetWidth; z.classList.add("kaut"); await b.pause(430);
    }
    await b.pause(250);
  }
  // Uhr: Minuten seit 0 Uhr
  function uhr(b, x, y, g) {
    let ziffern = ""; for (let i = 1; i <= 12; i++) { const w = i * Math.PI / 6; ziffern += '<text x="' + (100 + Math.sin(w) * 73) + '" y="' + (107 - Math.cos(w) * 73) + '">' + i + "</text>"; }
    const d = b.setze(function () { return neu("uhr", '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#fff" stroke="#222" stroke-width="8"/>' + ziffern + '<g class="std"><path d="M100 104V58" stroke="#222" stroke-width="10" stroke-linecap="round"/></g><g class="min"><path d="M100 104V34" stroke="#F25C68" stroke-width="6" stroke-linecap="round"/></g><circle cx="100" cy="100" r="8" fill="#222"/></svg>'); }, x, y, g, g, 6);
    const s = d.querySelector(".std"), m = d.querySelector(".min");
    function win(min) { return ["rotate(" + min / 2 + "deg)", "rotate(" + min * 6 + "deg)"]; }
    d.stell = function (min) { const w = win(min); s.style.transform = w[0]; m.style.transform = w[1]; };
    d.dreh = async function (von, bis, ms) {
      d.stell(bis); if (b.schnell) return;
      const v = win(von), n = win(bis);
      s.animate([{ transform: v[0] }, { transform: n[0] }], ms); m.animate([{ transform: v[1] }, { transform: n[1] }], ms);
      for (let t = 0; t < ms - 200; t += 300) { b.ton("tick"); await b.pause(300); }
    };
    return d;
  }
  const L = 'stroke="#222" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const WAREN = {
    ball: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#fff" ' + L + '/><path d="M50 6C28 30 28 70 50 94C20 94 6 74 6 50S20 6 50 6z" fill="#F25C68" ' + L + '/><path d="M50 6C72 30 72 70 50 94C80 94 94 74 94 50S80 6 50 6z" fill="#3F68E0" ' + L + "/></svg>",
    eis: '<svg viewBox="0 0 100 100"><path d="M28 50L50 97L72 50z" fill="#e8b36a" ' + L + '/><path d="M38 71L58 50M46 88L68 58M62 71L42 50" stroke="#a9702c" stroke-width="3"/><circle cx="35" cy="38" r="17" fill="#ffb3cf" ' + L + '/><circle cx="65" cy="38" r="17" fill="#fff3b8" ' + L + '/><circle cx="50" cy="22" r="17" fill="#a8e6c9" ' + L + "/></svg>",
    buch: '<svg viewBox="0 0 100 100"><path d="M14 14H78Q88 14 88 24V90H24Q14 90 14 80z" fill="#5ADBA8" ' + L + '/><path d="M14 80Q14 72 24 72H88V90H24Q14 90 14 80z" fill="#fff" ' + L + '/><path d="M51 24l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#F7EC7E" ' + L + "/></svg>",
    auto: '<svg viewBox="0 0 100 100"><path d="M6 72V54Q8 48 20 47L32 28H66L80 47Q94 49 94 58V72z" fill="#4EC3DB" ' + L + '/><path d="M31 47L38 35H48V47zM55 47V35H63L71 47z" fill="#fff" ' + L + '/><circle cx="28" cy="73" r="12" fill="#444" ' + L + '/><circle cx="72" cy="73" r="12" fill="#444" ' + L + '/><circle cx="28" cy="73" r="4" fill="#fff"/><circle cx="72" cy="73" r="4" fill="#fff"/></svg>'
  };

  /* ================= Rechnung zeigen ================= */
  // Mit Zahlenfiguren; Rückgabe: Kästchen in der Reihenfolge der Rechnung
  function zeigeRechnung(box, e) {
    e.forEach(function (x) {
      const s = document.createElement("span");
      if (typeof x === "string") { s.className = x === "*" || x === ":" ? "zeichen punkt-zeichen" : "zeichen"; s.textContent = ZEICHEN[x]; }
      else { s.className = "zahl"; S.zahlBild(x, s); s.style.setProperty("--n", String(x).length); }
      box.appendChild(s);
    });
    return box;
  }
  /* Rechenbild: So sieht die Rechnung aus. Bis 24 mit Punkten, sonst mit Streifen.
     Dazu kommt = andere Farbe, weg = durchgestrichen, mal = gleiche Kästen, geteilt = in Kästen verteilt. */
  function rechenbild(e) {
    const box = neu("rechenbild"), stuecke = [];         // {n, farbe, weg}
    let farbe = 0;
    glieder(e).forEach(function (g) {
      if (g.v > 0) {
        const teile = g.durch ? [g.durch, gliedWert(g)] : g.f.length > 1 ? g.f : [1, g.f[0]];
        for (let i = 0; i < teile[0]; i++) stuecke.push({ n: teile[1], farbe: farbe, weg: 0, kasten: teile[0] > 1 });
        farbe++;
      } else {
        let rest = gliedWert(g);
        for (let i = stuecke.length - 1; i >= 0 && rest > 0; i--) { const w = Math.min(rest, stuecke[i].n - stuecke[i].weg); stuecke[i].weg += w; rest -= w; }
      }
    });
    const summe = stuecke.reduce(function (s, x) { return s + x.n; }, 0), punkte = summe <= 24;
    box.classList.add(punkte ? "punkte" : "streifen");
    stuecke.forEach(function (x) {
      const k = neu("stueck f" + x.farbe + (x.kasten ? " kasten" : ""));
      if (punkte) for (let i = 0; i < x.n; i++) k.appendChild(neu(i >= x.n - x.weg ? "p weg" : "p"));
      else { k.style.flexGrow = x.n; k.textContent = x.n; if (x.weg) { const w = neu("wegteil"); w.style.width = x.weg / x.n * 100 + "%"; k.appendChild(w); } }
      box.appendChild(k);
    });
    return box;
  }

  /* ================= Runden =================
     [Film, Rechenart] = Film ansehen, Rechnung finden · ["?", Rechenart] = Rechnung lesen, Film finden */
  const PLAN = {
    leicht: [["bank", "-"], ["dazu"], ["ziggy"], ["?", "-"], ["zusammen"], ["rollt"], ["?", "+"], ["ballons", aus(["+", "-"])]],
    mittel: [["kisten"], ["verteilen"], ["vergleich"], ["?", "*"], ["packen"], [aus(["dazu", "ziggy"])], ["?", ":"], ["ballonsMal"]],
    schwer: [["kisten", "-"], ["geld", "-"], ["ballons", "2"], ["?", "*-"], ["runden"], ["kisten", "+"], ["spanne"], ["geld", "*"]]
  };
  const UMGEKEHRT = {        // Rechnung für „Welcher Film passt?“ und Filme, die sich dafür eignen
    "+": function () { return FILME.ballons.mach("+"); }, "-": function () { return FILME.ziggy.mach(); },
    "*": function () { let g, n; do { g = S.zufall(2, 4); n = S.zufall(3, 6); } while (g === n); return [g, "*", n]; },
    ":": function () { return FILME.verteilen.mach(); }, "*-": function () { return FILME.kisten.mach("-"); }
  };
  function filmFuer(e, benutzt) {
    const alle = Object.keys(FILME).filter(function (n) { return n !== "vergleich" && FILME[n].geht(e); });
    const frisch = alle.filter(function (n) { return benutzt.indexOf(n) < 0; });
    return aus(frisch.length ? frisch : alle);
  }
  function macheAufgaben(stufe) {
    return PLAN[stufe].map(function (p) {
      for (;;) {
        if (p[0] === "?") {
          const e = UMGEKEHRT[p[1]](), geht = function (f) { return Object.keys(FILME).some(function (n) { return n !== "vergleich" && FILME[n].geht(f); }); };
          const f = falsche(e, 2, geht); if (f.length < 2) continue;
          const benutzt = [], wahl = [e].concat(f).map(function (x) { const n = filmFuer(x, benutzt); benutzt.push(n); return { e: x, film: n }; });
          return { art: "filme", e: e, wahl: S.mische(wahl) };
        }
        const e = FILME[p[0]].mach(p[1], stufe), f = falsche(e, 2);
        if (f.length < 2 || !erlaubt(e)) continue;
        return { art: "karten", e: e, film: p[0], wahl: S.mische([e].concat(f)).map(function (x) { return { e: x }; }) };
      }
    });
  }

  /* ================= Ablauf ================= */
  const RUNDEN = 8;
  const state = { stufe: "leicht", runde: 0, fehler: 0, fehlerRunde: false, aufgaben: [], gesperrt: true };
  let haupt = null, minis = [], ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(p) { return new Promise(function (r) { p.then(function (w) { if (nr === ablauf) r(w); }); }); }
    return {
      weiter: weiter,
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, ms); })); },
      sag: function (namen, ms) {
        const dateien = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
        const stimme = K.hatStimme(dateien) ? K.sprich("", dateien) : Promise.resolve();
        return weiter(Promise.all([Promise.race([stimme, new Promise(function (r) { setTimeout(r, 5000); })]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      }
    };
  }
  function auftrag(schluessel) { $("auftrag-text").textContent = T(schluessel); }

  // Baut das Anfangsbild. Beim Wiederholen derselben Aufgabe sehen Obst, Figuren und Farben immer gleich aus:
  // Der Zufall kommt hier aus einem festen Startwert, der an der Rechnung hängt.
  function baue(b, film, e) {
    const echt = Math.random; let x = e.saat = e.saat || 1 + Math.floor(echt() * 1e6);
    Math.random = function () { x = x * 16807 % 2147483647; return x / 2147483647; };
    try { Math.random(); return FILME[film].bau(b, e); } finally { Math.random = echt; }
  }
  // Zeigt den Film; fertig=true spult ohne Ton ans Ende
  async function zeigeFilm(b, film, e, fertig) {
    b.leer(); b.schnell = !!fertig;
    const spiel = baue(b, film, e);
    const nr = b.lauf;
    b.rahmen.classList.add("laeuft");
    await spiel();
    if (nr === b.lauf) { b.rahmen.classList.remove("laeuft"); b.fertig = true; }
    b.schnell = false;
  }
  function stoppe(b) { if (b) { b.lauf++; b.rahmen.classList.remove("laeuft"); } }

  function vorhang(zu) { $("spiel").classList.toggle("zu", zu); K.spiele("vorhang.mp3"); }

  async function neueRunde() {
    const a = neuerAblauf(), g = state.aufgaben[state.runde];
    state.gesperrt = true; state.fehlerRunde = false; ziggyWeg();
    minis.forEach(stoppe); minis = [];
    $("spiel").classList.toggle("umgekehrt", g.art === "filme");
    $("spiel").classList.remove("geloest");
    $("karten").innerHTML = ""; $("filme").innerHTML = ""; $("gesucht").innerHTML = "";
    $("loesung").innerHTML = "";
    Array.from($("streifen").children).forEach(function (s, i) { s.className = i < state.runde ? "voll" : i === state.runde ? "jetzt" : ""; });
    if (g.art === "karten") {
      haupt.leer(); haupt.passe();
      auftrag("schau");
      baueKarten(g);
      baue(haupt, g.film, g.e);                         // Anfangsbild hinter dem Vorhang
      await a.pause(350); vorhang(false); await a.pause(500);
      await a.weiter(zeigeFilm(haupt, g.film, g.e));
      await a.pause(250);
      auftrag(FILME[g.film].frage || "welche_rechnung");
      $("karten").classList.add("da"); K.spiele("huepf.mp3");
      state.gesperrt = false;
      a.sag([FILME[g.film].frage || "was-ist-passiert"]);
    } else {
      haupt.leer(); auftrag("welcher_film");
      const r = neu("rechnung gross"); zeigeRechnung(r, g.e); $("gesucht").appendChild(r); $("gesucht").setAttribute("aria-label", text(g.e));
      baueFilme(g);
      await a.pause(300); vorhang(false); await a.pause(500);
      await sagRechnung(a, g.e, r);
      await a.sag(["welcher-film-passt"], 200);
      state.gesperrt = false;
      for (let i = 0; i < 3; i++) { await a.weiter(spieleMini(i)); await a.pause(350); }
    }
  }
  function baueKarten(g) {
    const box = $("karten"); box.classList.remove("da");
    g.wahl.forEach(function (w, i) {
      const k = document.createElement("button"); k.className = "karte"; k.setAttribute("aria-label", text(w.e));
      k.style.setProperty("--warte", i * .12 + "s");
      const r = neu("rechnung"); zeigeRechnung(r, w.e); k.appendChild(r);
      k.addEventListener("click", function () { waehle(w, k); });
      w.el = k; box.appendChild(k);
    });
  }
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4v16l13-8z"/></svg>';
  function baueFilme(g) {
    g.wahl.forEach(function (w, i) {
      const f = neu("filmwahl"), l = document.createElement("button"), p = document.createElement("button");
      l.className = "leinwand klein"; l.setAttribute("aria-label", T("film_nr", { n: i + 1 }));
      p.className = "knopf rund gelb abspielen"; p.innerHTML = PLAY; p.setAttribute("aria-label", T("nochmal_sehen"));
      f.appendChild(l); f.appendChild(p); $("filme").appendChild(f);
      const b = new Buehne(l); minis.push(b); w.el = f; w.b = b;
      baue(b, w.film, w.e);
      l.addEventListener("click", function () { waehle(w, f); });
      p.addEventListener("click", function () { if (state.gesperrt) return; const a = neuerAblauf(); a.weiter(spieleMini(i)); });
    });
  }
  // Immer nur ein kleiner Film läuft. Die anderen springen ans Ende (oder bleiben am Anfang stehen).
  async function spieleMini(i) {
    const w = state.aufgaben[state.runde].wahl;
    w.forEach(function (x, k) { if (k !== i && x.b.rahmen.classList.contains("laeuft")) { stoppe(x.b); zeigeFilm(x.b, x.film, x.e, true); } });
    await zeigeFilm(w[i].b, w[i].film, w[i].e);
  }
  function nochmalSehen() {
    const g = state.aufgaben[state.runde];
    if (state.gesperrt) return;
    if (g.art === "karten") { neuerAblauf(); zeigeFilm(haupt, g.film, g.e); }
    else { const a = neuerAblauf(); (async function () { for (let i = 0; i < 3; i++) { await a.weiter(spieleMini(i)); await a.pause(300); } })(); }
  }

  function waehle(w, el) {
    if (state.gesperrt || el.classList.contains("falsch")) return;
    state.gesperrt = true;
    if (w.e === state.aufgaben[state.runde].e) richtig(w, el); else falsch(w, el);
  }

  // „fünf minus zwei ist drei“: nur wenn es alle Aufnahmen gibt; die Figur hüpft, wenn sie dran ist
  async function sagRechnung(a, e, box, mitErgebnis) {
    const wort = { "+": "plus", "-": "minus" };
    const teile = e.map(function (x) { return typeof x === "number" ? "wort-" + x : wort[x] || "?"; });
    if (mitErgebnis) teile.push("ist", "wort-" + wert(e));
    if (!K.hatStimme(teile)) return false;
    const spans = Array.from(box.querySelectorAll(".zahl, .zeichen"));
    for (let i = 0; i < teile.length; i++) {
      if (spans[i]) spans[i].classList.add("dran");
      await a.sag([teile[i]], 260);
      if (spans[i]) spans[i].classList.remove("dran");
    }
    return true;
  }

  async function richtig(w, el) {
    const a = neuerAblauf(), g = state.aufgaben[state.runde], b = g.art === "karten" ? haupt : w.b, n = wert(g.e);
    ziggyWeg();
    minis.forEach(function (m) { if (m !== b) stoppe(m); });
    await a.weiter(zeigeFilm(b, g.art === "karten" ? g.film : w.film, g.e, true));       // Endbild, damit man alles zählen kann
    el.classList.add("stimmt");
    K.spiele("klatschen.mp3"); S.sterne();
    $("erzaehler").classList.add("huepft"); setTimeout(function () { $("erzaehler").classList.remove("huepft"); }, 1500);
    auftrag("ja_richtig");
    await a.sag([state.runde % 2 ? "juhu" : "ja-richtig"], 1000);
    // Lösung: die ganze Rechnung mit Ergebnis
    const einheit = g.film && FILME[g.film].einheit;
    const r = neu("rechnung"), e2 = neu("rechnung ergebnis", '<span class="zeichen">=</span>');
    zeigeRechnung(r, g.e); zeigeRechnung(e2, [n]);
    if (einheit) { const s = document.createElement("span"); s.className = "zeichen einheit"; s.textContent = einheit; e2.appendChild(s); }
    e2.classList.add("wartet");
    $("loesung").append(r, e2); $("spiel").classList.add("geloest");
    await a.pause(350);
    // Ergebnis im Film nachzählen: jedes Ding hüpft einmal, beim letzten steht die Zahl da
    const ding = b.ergebnis;
    if (ding.length) {
      const einzelnZaehlen = n <= 10;
      for (let i = 0; i < ding.length; i++) {
        (b.gruppen && ding === b.gruppen[0] ? b.gruppen.map(function (x) { return x[i]; }) : [ding[i]]).forEach(function (d) { d.classList.add("zaehlt"); });
        if (einzelnZaehlen) { K.spiele("zaehl-ding-" + (i + 1) + ".mp3"); await a.pause(330); } else if (i % 2) { K.spiele("zaehl-ding.mp3"); await a.pause(150); }
      }
    }
    if (b.nachLoesung) b.nachLoesung();
    e2.classList.remove("wartet"); K.spiele("huepf.mp3");
    await a.pause(500);
    await sagRechnung(a, g.e, $("loesung"), true);
    await a.pause(1500);
    b.gruppen = null;
    state.runde++;
    vorhang(true); await a.pause(600);
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }

  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }
  async function falsch(w, el) {
    const a = neuerAblauf(), g = state.aufgaben[state.runde];
    if (!state.fehlerRunde) { state.fehlerRunde = true; state.fehler++; }      // höchstens ein Stern je Aufgabe
    el.classList.add("nein");
    $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    clearTimeout(ziggyZeit); ziggyZeit = setTimeout(ziggyWeg, 1600);
    await a.pause(700);
    el.classList.remove("nein"); el.classList.add("falsch");
    auftrag("schau_nochmal");
    if (g.art === "karten") {
      el.appendChild(rechenbild(w.e));                       // so sähe diese Rechnung aus
      await a.sag(["nochmal"], 1100);
      state.gesperrt = false;
      zeigeFilm(haupt, g.film, g.e);
    } else {
      const r = neu("rechnung"); zeigeRechnung(r, w.e); el.appendChild(r);   // dieser Film gehört zu dieser Rechnung
      await a.sag(["nochmal"], 900);
      state.gesperrt = false;
      for (let i = 0; i < 3; i++) if (!g.wahl[i].el.classList.contains("falsch")) { await a.weiter(spieleMini(i)); await a.pause(300); }
    }
  }

  /* ================= Start & Ende ================= */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0; state.aufgaben = macheAufgaben(stufe);
    S.zeige("spiel"); $("spiel").classList.add("zu");
    if (!haupt) haupt = new Buehne($("leinwand"));
    neueRunde();
  }
  async function ende() {
    const a = neuerAblauf(); stoppe(haupt); minis.forEach(stoppe);
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("passiert", state.stufe, n);
    S.zeige("ende"); S.zeigeEndSterne($("ende-sterne"), n); S.zeigeStufenSterne("passiert");
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    await a.pause(1500); a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() { neuerAblauf(); state.gesperrt = true; stoppe(haupt); minis.forEach(stoppe); ziggyWeg(); S.zeige("start"); }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (ev) {
      if (!$("start").classList.contains("aktiv")) { ev.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["huepf.mp3", "falsch-ups.mp3", "klatschen.mp3", "vorhang.mp3", "plumps.mp3", "mampf.mp3", "ballon-weg.mp3", "kasse.mp3", "tick.mp3"]);
    S.zeigeStufenSterne("passiert");
    for (let i = 0; i < RUNDEN; i++) $("streifen").appendChild(document.createElement("i")).innerHTML = S.STERN_SVG;
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("wiederholen").innerHTML = PLAY; $("wiederholen").setAttribute("aria-label", T("nochmal_sehen"));
    $("wiederholen").addEventListener("click", nochmalSehen);
    $("leinwand").addEventListener("click", nochmalSehen);
    $("sprechblase").addEventListener("click", nochmalSehen);
    window.addEventListener("resize", function () { if (haupt) haupt.passe(); minis.forEach(function (b) { b.passe(); }); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
  });

  // Nur für Tests
  window.__passiert = { FILME: FILME, Buehne: Buehne, zeigeFilm: zeigeFilm, macheAufgaben: macheAufgaben, wert: wert, familie: familie, text: text, state: state, neueRunde: neueRunde, rechenbild: rechenbild, starte: starte };
})();
