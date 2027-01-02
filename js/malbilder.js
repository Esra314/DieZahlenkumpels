/* Die Zahlenkumpels – Malbilder: setzt ein Ausmalblatt aus den Linienbildern in bilder/malen/ zusammen.
   Kennungen: "lucas", "bobo", "bruno", "ziggy", "zahl-0" … "zahl-9" (eine Figur)
              "z-1" … "z-100" (Zahlenblatt: Figuren, Zahlwort und genau so viele Kreise) */
(function () {
  "use strict";
  const K = window.Kumpels;
  const B = 1131, H = 1600;   // Hochformat wie DIN A4

  const FIGUREN = ["lucas", "zahl-0", "zahl-1", "zahl-2", "zahl-3", "zahl-4", "zahl-5", "zahl-6", "zahl-7", "zahl-8", "zahl-9", "bobo", "bruno", "ziggy"];
  function zahlVon(id) { const m = /^z-(\d+)$/.exec(id); return m ? +m[1] : null; }
  function gueltig(id) { const z = zahlVon(id); return z === null ? FIGUREN.includes(id) : z >= 1 && z <= 100; }
  function istPrim(n) { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }

  // Dateinamen (ohne Endung) der Linienbilder. Der Stern gilt für die ganze Zahl: 23 = beide mit Stern, 25 = keiner.
  function teile(id) {
    const z = zahlVon(id), n = z === null ? (/^zahl-(\d)$/.exec(id) || [])[1] : z;
    if (n == null) return [id];
    const stern = istPrim(+n) ? "-stern" : "";
    return String(n).split("").map(function (d) { return "zahl-" + d + stern; });
  }
  function gross(s) { return s[0].toUpperCase() + s.slice(1); }
  function name(id) {
    const z = zahlVon(id), m = /^zahl-(\d)$/.exec(id);
    if (z !== null) return K.t("zahlwoerter")[z];
    return m ? gross(K.t("zahlwoerter")[+m[1]]) : K.t("malen.namen." + id);
  }
  function pfad(teil) { return K.BASIS + "bilder/malen/" + teil + ".svg"; }

  /* Ziffern nebeneinander: die winkende Hand der einen passt über den hängenden Arm der nächsten.
     So rücken sie zusammen und werden größer, ohne dass sich Linien kreuzen. */
  const SEITEN = [0.918, 0.924, 0.923, 0.92, 0.925, 0.926, 0.926, 0.966, 0.966, 0.962];   // Breite : Höhe je Ziffer
  // ENG[links][rechts] = so weit (Prozent der Höhe) dürfen die Bilder übereinander liegen
  const ENG = [[22, 18, 22, 22, 29, 24, 22, 22, 23, 22], [22, 18, 22, 22, 25, 24, 22, 22, 23, 22], [22, 18, 22, 22, 24, 24, 22, 22, 23, 22], [22, 18, 22, 22, 27, 24, 22, 22, 23, 22], [22, 18, 22, 22, 29, 24, 22, 22, 23, 22], [22, 18, 22, 22, 26, 24, 22, 22, 23, 22], [22, 18, 22, 22, 26, 24, 22, 22, 23, 22], [23, 18, 22, 22, 30, 25, 24, 22, 23, 23], [23, 18, 22, 22, 26, 25, 24, 22, 23, 23], [23, 18, 22, 22, 30, 25, 24, 22, 23, 23]];
  // Plätze der Ziffern einer Zahl in einem Kasten: [{x, y, w, h}, …], mittig und so groß wie möglich
  function plaetze(zahl, breite, hoehe) {
    const z = String(zahl).split("").map(Number);
    const rueck = z.map(function (d, i) { return i ? ENG[z[i - 1]][d] / 100 : 0; });
    const summe = z.reduce(function (s, d, i) { return s + SEITEN[d] - rueck[i]; }, 0), h = Math.min(hoehe, breite / summe);
    let x = (breite - summe * h) / 2;
    return z.map(function (d, i) { x -= rueck[i] * h; const p = { x: x, y: (hoehe - h) / 2, w: SEITEN[d] * h, h: h }; x += p.w; return p; });
  }

  const geladen = {};
  function lade(src) {
    return geladen[src] = geladen[src] || new Promise(function (ok, fehler) {
      const i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete geladen[src]; fehler(new Error(src)); }; i.src = src;
    });
  }

  // Zeichnet die schwarzen Linien auf eine leere (durchsichtige) Leinwand
  async function zeichne(leinwand, id) {
    const bilder = await Promise.all(teile(id).map(pfad).map(lade));
    try { await document.fonts.load('100px "Lilita One"'); } catch (e) {}
    leinwand.width = B; leinwand.height = H;
    const c = leinwand.getContext("2d", { willReadFrequently: true }), z = zahlVon(id);
    if (z === null) {
      const b = bilder[0], h = Math.min(1230, (B - 70) * b.height / b.width), w = h * b.width / b.height;
      c.drawImage(b, (B - w) / 2, 50 + (1230 - h) / 2, w, h);
    } else plaetze(z, B - 36, 680).forEach(function (p, i) { c.drawImage(bilder[i], 18 + p.x, 24 + p.y, p.w, p.h); });
    // Name als hohle Buchstaben zum Ausmalen
    const wort = name(id);
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.strokeStyle = "#000";
    if ("letterSpacing" in c) c.letterSpacing = "8px";
    let gr = z === null ? 190 : 130; c.font = gr + 'px "Lilita One", sans-serif';
    gr = Math.min(gr, gr * (B - 110) / c.measureText(wort).width); c.font = gr + 'px "Lilita One", sans-serif';
    c.lineWidth = 7; c.strokeText(wort, B / 2 + 4, z === null ? 1500 : 822);
    // Genau z Kreise zum Zählen und Ausmalen
    if (z !== null) {
      // bis 10: große Kreise, fünf in einer Reihe (Zehnerfeld); darüber zehn in einer Reihe
      const jeReihe = z <= 10 ? Math.min(z, 5) : 10, reihen = Math.ceil(z / jeReihe);
      const ab = (B - 90) / (z <= 10 ? 5 : 10), auf = z <= 10 ? ab : 71, r = Math.min(ab * .39, auf * .42);
      const x0 = (B - ab * (jeReihe - 1)) / 2, y0 = 1224 - auf * (reihen - 1) / 2;
      c.lineWidth = z <= 10 ? 7 : 5;
      for (let i = 0; i < z; i++) { c.beginPath(); c.arc(x0 + i % jeReihe * ab, y0 + Math.floor(i / jeReihe) * auf, r, 0, 7); c.stroke(); }
    }
  }

  window.Malbilder = { B: B, H: H, FIGUREN: FIGUREN, zahlVon: zahlVon, gueltig: gueltig, teile: teile, name: name, pfad: pfad, plaetze: plaetze, zeichne: zeichne };
})();
