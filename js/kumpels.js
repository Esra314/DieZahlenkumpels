/* Die Zahlenkumpels – gemeinsame Helfer für alle Seiten
   Texte (lang/de.json), Ton & Musik, Service Worker.
   Es werden keine Daten erhoben. localStorage speichert nur die Ton-Einstellung. */
(function () {
  "use strict";

  // Basis-Pfad der Seite (funktioniert in / und in /spiele/)
  const BASIS = document.currentScript.src.replace(/js\/kumpels\.js.*$/, "");

  const ZAHLFARBEN = ["#F28C3C", "#5CDB4F", "#C64BF0", "#4EC3DB", "#F25C68",
                      "#3F68E0", "#E8457E", "#5ADBA8", "#E09A35", "#D42F4E"];

  /* ---------- Texte ---------- */
  let texte = {};
  async function ladeTexte(sprache) {
    const antwort = await fetch(BASIS + "lang/" + (sprache || "de") + ".json");
    texte = await antwort.json();
    document.querySelectorAll("[data-text]").forEach(function (el) {
      el.textContent = t(el.dataset.text);
    });
    return texte;
  }
  // t("spiele.obstkorb.auftrag", {anzahl: "drei Äpfel"})
  function t(schluessel, werte) {
    let wert = schluessel.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, texte);
    if (typeof wert !== "string") return wert == null ? schluessel : wert;
    return wert.replace(/\{(\w+)\}/g, function (_, k) { return werte && k in werte ? werte[k] : "{" + k + "}"; });
  }

  /* ---------- Ton ---------- */
  const SPEICHER = "zk-einstellungen-2";
  let einst = { effekte: true, musik: true };   // Titelsong läuft standardmäßig (startet nach der ersten Berührung)
  try { Object.assign(einst, JSON.parse(localStorage.getItem(SPEICHER) || "{}")); } catch (e) {}
  function speichern() { try { localStorage.setItem(SPEICHER, JSON.stringify(einst)); } catch (e) {} }

  const cache = {};
  const fehlt = {};
  function holeAudio(pfad) {
    if (!cache[pfad]) {
      const a = new Audio(BASIS + "sounds/" + pfad);
      a.preload = "auto";
      a.addEventListener("error", function () { fehlt[pfad] = true; });
      cache[pfad] = a;
    }
    return cache[pfad];
  }
  // Spielt einen Ton. Fehlt die Datei, passiert einfach nichts.
  // Gibt ein Promise zurück, das endet, wenn der Ton fertig ist (oder sofort, falls stumm/fehlend).
  function spiele(pfad) {
    return new Promise(function (fertig) {
      if (!einst.effekte || fehlt[pfad]) return fertig();
      const a = holeAudio(pfad).cloneNode();
      a.addEventListener("ended", fertig);
      a.addEventListener("error", function () { fehlt[pfad] = true; fertig(); });
      const p = a.play();
      if (p && p.catch) p.catch(function () { fertig(); });
    });
  }
  // Mehrere Töne nacheinander (z. B. Stimme nach dem Effekt)
  async function spieleNacheinander(liste) {
    for (const pfad of liste) await spiele(pfad);
  }
  function vorladen(liste) { liste.forEach(holeAudio); }

  let musik = null;
  function musikAktualisieren() {
    if (einst.musik) {
      if (!musik) {
        musik = new Audio(BASIS + "sounds/" + (document.body.dataset.musik || "musik-titelsong.mp3"));
        musik.loop = true; musik.volume = 0.3;
      }
      const p = musik.play(); if (p && p.catch) p.catch(function () {});
    } else if (musik) {
      musik.pause();
    }
  }

  /* ---------- Leiste mit Ton-Knöpfen ---------- */
  const SVG_TON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z"/></svg>';
  const SVG_STUMM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.9-2.9-1.4-1.4-2.9 2.9-2.9-2.9-1.4 1.4 2.9 2.9-2.9 2.9 1.4 1.4 2.9-2.9 2.9 2.9 1.4-1.4z"/></svg>';
  const SVG_MUSIK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
  const SVG_ZURUECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';

  function baueLeiste(optionen) {
    const leiste = document.createElement("nav");
    leiste.className = "leiste";
    const links = document.createElement("div");
    if (optionen && optionen.zurueck) {
      const z = document.createElement("a");
      z.className = "knopf rund"; z.href = optionen.zurueck;
      z.innerHTML = SVG_ZURUECK; z.setAttribute("aria-label", t("site.zurueck"));
      links.appendChild(z);
    }
    const rechts = document.createElement("div"); rechts.className = "rechts";
    const musikKnopf = document.createElement("button"); musikKnopf.className = "knopf rund";
    const tonKnopf = document.createElement("button"); tonKnopf.className = "knopf rund";
    function zeichnen() {
      tonKnopf.innerHTML = einst.effekte ? SVG_TON : SVG_STUMM;
      tonKnopf.setAttribute("aria-label", t(einst.effekte ? "site.ton_aus" : "site.ton_an"));
      tonKnopf.classList.toggle("aus", !einst.effekte);
      musikKnopf.innerHTML = SVG_MUSIK;
      musikKnopf.setAttribute("aria-label", t(einst.musik ? "site.musik_aus" : "site.musik_an"));
      musikKnopf.classList.toggle("aus", !einst.musik);
    }
    tonKnopf.addEventListener("click", function () { einst.effekte = !einst.effekte; speichern(); zeichnen(); });
    musikKnopf.addEventListener("click", function () { einst.musik = !einst.musik; speichern(); zeichnen(); musikAktualisieren(); });
    zeichnen();
    rechts.append(musikKnopf, tonKnopf);
    leiste.append(links, rechts);
    document.body.appendChild(leiste);
    // Musik darf erst nach einer Berührung starten (Browser-Regel)
    if (einst.musik) document.addEventListener("pointerdown", musikAktualisieren, { once: true });
  }

  /* ---------- Offline (PWA) ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(BASIS + "sw.js").catch(function () {});
    });
  }

  window.Kumpels = {
    BASIS: BASIS, ZAHLFARBEN: ZAHLFARBEN,
    ladeTexte: ladeTexte, t: t,
    spiele: spiele, spieleNacheinander: spieleNacheinander, vorladen: vorladen,
    baueLeiste: baueLeiste
  };
})();
