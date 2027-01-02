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
    // Figuren nebeneinander, gleich hoch
    const oben = 50, hoehe = z === null ? 1230 : 560, breite = B - 70, luecke = 14;
    const summe = bilder.reduce(function (s, b) { return s + b.width / b.height; }, 0);
    const h = Math.min(hoehe, (breite - luecke * (bilder.length - 1)) / summe);
    let x = (B - h * summe - luecke * (bilder.length - 1)) / 2;
    const y = oben + (hoehe - h) / 2;
    bilder.forEach(function (b) { const w = h * b.width / b.height; c.drawImage(b, x, y, w, h); x += w + luecke; });
    // Name als hohle Buchstaben zum Ausmalen
    const wort = name(id);
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.strokeStyle = "#000";
    if ("letterSpacing" in c) c.letterSpacing = "8px";
    let gr = z === null ? 190 : 130; c.font = gr + 'px "Lilita One", sans-serif';
    gr = Math.min(gr, gr * (B - 110) / c.measureText(wort).width); c.font = gr + 'px "Lilita One", sans-serif';
    c.lineWidth = 7; c.strokeText(wort, B / 2 + 4, z === null ? 1500 : 752);
    // Genau z Kreise zum Zählen und Ausmalen
    if (z !== null) {
      // bis 10: große Kreise, fünf in einer Reihe (Zehnerfeld); darüber zehn in einer Reihe
      const jeReihe = z <= 10 ? Math.min(z, 5) : 10, reihen = Math.ceil(z / jeReihe);
      const ab = (B - 90) / (z <= 10 ? 5 : 10), auf = z <= 10 ? ab : 77, r = Math.min(ab * .39, auf * .42);
      const x0 = (B - ab * (jeReihe - 1)) / 2, y0 = 1185 - auf * (reihen - 1) / 2;
      c.lineWidth = z <= 10 ? 7 : 5;
      for (let i = 0; i < z; i++) { c.beginPath(); c.arc(x0 + i % jeReihe * ab, y0 + Math.floor(i / jeReihe) * auf, r, 0, 7); c.stroke(); }
    }
  }

  window.Malbilder = { B: B, H: H, FIGUREN: FIGUREN, zahlVon: zahlVon, gueltig: gueltig, teile: teile, name: name, pfad: pfad, zeichne: zeichne };
})();
