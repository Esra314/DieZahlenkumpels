/* Die Zahlenkumpels – Sticker: Liste der Seiten, Speicher der Bücher, Gewinn-Fenster am Ende eines Spiels.
   Jedes Kind wählt einen Buchdeckel mit Lucas, Ziggy, Bruno oder Bobo (kein Name, keine Anmeldung). Alles bleibt nur auf diesem Gerät.
   Jede fertig gespielte Runde bringt genau einen neuen Sticker, nie einen doppelten.
   spielhelfer.js lädt diese Datei am Spielende selbst nach, neue Spiele müssen nichts tun. */
(function () {
  "use strict";
  const K = window.Kumpels;
  const SPEICHER = "zk-stickerbuch";

  // Die Seiten füllen sich nacheinander. Bilder: bilder/sticker/<name>.webp
  const SEITEN = [
    { name: "zahlen", bilder: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return "zahl-" + n; }) },
    { name: "obst", bilder: ["obst-apfel", "obst-birne", "obst-pflaume", "obst-erdbeere", "obst-orange", "obst-kirsche"] },
    { name: "freunde", bilder: ["lucas", "ziggy", "bruno", "bobo", "lucas-rennt", "bobo-mutig"] },
    { name: "zehnerfreunde", bilder: ["paar-1-9", "paar-2-8", "paar-3-7", "paar-4-6", "paar-5-5", "zehn"] },
    { name: "haeuser", bilder: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return "haus-" + n; }) }
  ];
  const ALLE = SEITEN.reduce(function (l, s) { return l.concat(s.bilder); }, []);

  // Buchdeckel: nur Figuren, keine Zahlen. Jede Figur zweimal in anderer Farbe, damit auch Geschwister mit derselben
  // Lieblingsfigur ein eigenes Buch haben. Der Platz in der Liste ist die Nummer des Buchs: nur hinten anfügen.
  const DECKEL = [
    { figur: "lucas", farbe: "#3F9BE8" }, { figur: "ziggy", farbe: "#5CC85C" }, { figur: "bruno", farbe: "#B36BE0" }, { figur: "bobo", farbe: "#F28C3C" },
    { figur: "lucas", farbe: "#E8457E" }, { figur: "ziggy", farbe: "#4EC3DB" }, { figur: "bruno", farbe: "#F25C68" }, { figur: "bobo", farbe: "#FFD21F" }
  ];

  // { aktiv: 3, buecher: { "3": { da: [eingeklebt], neu: [noch nicht eingeklebt] } }, wartet: Runden ohne gewähltes Buch }
  let merker = null;   // falls das Gerät nichts speichern darf: wenigstens bis die Seite geschlossen wird
  function lies() {
    let d = merker;
    try { d = JSON.parse(localStorage.getItem(SPEICHER)) || merker; } catch (e) {}
    if (!d || typeof d !== "object") d = {};
    return { aktiv: DECKEL[d.aktiv] ? d.aktiv : null, buecher: d.buecher || {}, wartet: d.wartet || 0 };
  }
  function schreib(d) { merker = d; try { localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch (e) {} }
  function buchVon(d, n) { const b = d.buecher[n] || {}; return { da: b.da || [], neu: b.neu || [] }; }
  function buch(n) { const d = lies(); return buchVon(d, n == null ? d.aktiv : n); }

  // Zieht einen Sticker von der ersten Seite, die noch nicht voll ist
  function zieh(b) {
    for (const s of SEITEN) {
      const frei = s.bilder.filter(function (x) { return b.da.indexOf(x) < 0 && b.neu.indexOf(x) < 0; });
      if (frei.length) { const x = frei[Math.floor(Math.random() * frei.length)]; b.neu.push(x); return x; }
    }
    return null;
  }
  // Eine Runde ist fertig. Ergebnis: { bild, aktiv } – bild fehlt, wenn noch kein Buch gewählt oder das Buch voll ist.
  function gewinne() {
    const d = lies();
    if (d.aktiv == null) { d.wartet++; schreib(d); return { bild: null, aktiv: null }; }
    const b = buchVon(d, d.aktiv), bild = zieh(b);
    if (bild) { d.buecher[d.aktiv] = b; schreib(d); }
    return { bild: bild, aktiv: d.aktiv };
  }
  function waehle(n) {
    const d = lies(), b = buchVon(d, n);
    d.aktiv = n;
    while (d.wartet > 0) { d.wartet--; zieh(b); }   // vor der Buchwahl verdiente Sticker
    d.wartet = 0; d.buecher[n] = b; schreib(d);
  }
  function klebe(bild) {
    const d = lies(), b = buchVon(d, d.aktiv), i = b.neu.indexOf(bild);
    if (i < 0) return false;
    b.neu.splice(i, 1); b.da.push(bild); d.buecher[d.aktiv] = b; schreib(d);
    return true;
  }
  function pfad(bild) { return K.BASIS + "bilder/sticker/" + bild + ".webp"; }

  /* ---------- Gewinn-Fenster ---------- */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bild(src) { const i = new Image(); i.src = src; i.alt = ""; i.draggable = false; return i; }
  function zeigeGewinn(g) {
    const ende = document.getElementById("ende");
    if (!ende || !ende.classList.contains("aktiv") || document.querySelector(".sticker-gewinn")) return;
    if (g.aktiv != null && !g.bild) return;   // Buch ist voll
    const spiel = (location.pathname.match(/([a-z]+)\.html$/) || [])[1] || "";
    const f = el("div", "sticker-gewinn"), karte = el("div", "sticker-gewinn-karte");
    f.setAttribute("role", "dialog"); f.setAttribute("aria-label", K.t("sticker.neu"));
    const sticker = el("div", "sticker-gewinn-bild");
    sticker.appendChild(g.bild ? bild(pfad(g.bild)) : el("span", "sticker-geheim", "?"));
    const hin = el("a", "knopf gruen"), weg = el("button", "knopf", K.t("sticker.spaeter"));
    hin.href = K.BASIS + "stickerbuch/index.html?von=" + spiel;
    hin.append(bild(g.aktiv != null ? pfad(DECKEL[g.aktiv].figur) : pfad("lucas")), K.t("sticker.einkleben"));
    weg.addEventListener("click", function () { f.remove(); });
    const knoepfe = el("div", "sticker-gewinn-knoepfe"); knoepfe.append(hin, weg);
    karte.append(el("h2", "titel", K.t("sticker.neu")), sticker, knoepfe);
    f.appendChild(karte); document.body.appendChild(f);
    K.spiele("primzahl-funkeln.mp3");
  }
  function nachRunde() {
    const g = gewinne();
    if (!document.getElementById("sticker-stil")) {
      const l = el("link"); l.id = "sticker-stil"; l.rel = "stylesheet"; l.href = K.BASIS + "css/sticker.css"; document.head.appendChild(l);
    }
    setTimeout(function () { zeigeGewinn(g); }, 2600);   // erst die Sterne, dann der Sticker
  }

  window.Sticker = { SEITEN: SEITEN, DECKEL: DECKEL, ALLE: ALLE, lies: lies, buch: buch, waehle: waehle, klebe: klebe, pfad: pfad, nachRunde: nachRunde };
})();
