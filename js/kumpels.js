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
  let einst = { effekte: true, musik: true, effektLaut: 1, musikLaut: 0.3 };   // Titelsong läuft standardmäßig (startet nach der ersten Berührung)
  try { Object.assign(einst, JSON.parse(localStorage.getItem(SPEICHER) || "{}")); } catch (e) {}
  function speichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(einst)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("zk-ton"));   // die Musik-Seite passt ihr Lied an
  }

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
  // Ergebnis: true = abgespielt, false = stumm oder Datei fehlt
  let laufendeStimme = null;   // was Lucas gerade sagt; ein neuer Satz löst den alten ab
  function stoppeStimme() { const l = laufendeStimme; laufendeStimme = null; if (l) { l.a.pause(); l.fertig(false); } }
  function spiele(pfad, alsStimme) {
    return new Promise(function (fertig) {
      if (!einst.effekte || fehlt[pfad]) return fertig(false);
      const a = holeAudio(pfad).cloneNode();
      a.volume = einst.effektLaut;
      if (alsStimme === true) laufendeStimme = { a: a, fertig: fertig };
      a.addEventListener("ended", function () { fertig(true); });
      a.addEventListener("error", function () { fehlt[pfad] = true; fertig(false); });
      const p = a.play();
      if (p && p.catch) p.catch(function () { fertig(false); });
    });
  }

  /* ---------- Lucas spricht ----------
     Zuerst die Aufnahmen aus sounds/stimmen/. Fehlt die erste Datei, liest der Browser
     den Text mit einer deutschen Stimme vor. Sobald die Aufnahmen da sind, werden sie
     automatisch benutzt – ohne Änderung am Code. */
  const tts = window.speechSynthesis;
  let deStimme = null, istMaennlich = false;
  function waehleStimme() {
    if (!tts) return;
    const alle = tts.getVoices().filter(function (v) { return /^de(-|_|$)/i.test(v.lang); });
    // Lucas ist ein Junge: zuerst männliche deutsche Stimmen (die Namen hängen vom Gerät ab)
    const maennlich = /markus|yannick|stefan|conrad|klaus|hans|jonas|florian|killian|christoph|ralf|male|mann/i;
    istMaennlich = false;
    deStimme = alle.find(function (v) { return maennlich.test(v.name); }) || null;
    if (deStimme) istMaennlich = true;
    else deStimme = alle.find(function (v) { return /google|natural|neural/i.test(v.name); }) || alle[0] || null;
  }
  if (tts) { waehleStimme(); tts.addEventListener && tts.addEventListener("voiceschanged", waehleStimme); }
  let vorleseNr = 0;
  function vorlesen(text) {
    return new Promise(function (fertig) {
      if (!tts || !einst.effekte || !text) return fertig(false);
      tts.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "de-DE"; if (deStimme) u.voice = deStimme;
      u.rate = 0.9; u.pitch = istMaennlich ? 1.2 : 0.85;   // ohne Männerstimme etwas tiefer u.volume = einst.effektLaut;
      // Solange die Browserstimme liest, bewegt Lucas den Mund (ruhiger Sprech-Film in Schleife)
      const meins = ++vorleseNr;
      sprechSchleife(true);
      const ende = function () { clearTimeout(sicher); if (meins === vorleseNr) sprechSchleife(false); fertig(true); };
      const sicher = setTimeout(ende, 1500 + text.length * 120);
      u.onend = u.onerror = ende;
      tts.speak(u);
    });
  }
  /* Aufnahmen, die es schon gibt (aus eak's Lucas-Videos). Nur wenn ALLE Teile eines Satzes
     da sind, spricht die Aufnahme – sonst liest der Browser den ganzen Satz vor, damit nie
     ein Stück fehlt. Neue Aufnahmen: Datei nach sounds/stimmen/ und Namen hier eintragen. */
  const STIMMEN = new Set(["ja-richtig", "juhu", "korb-leer", "lecker", "nochmal", "nochmal-zaehlen", "obst-0", "obst-1", "obst-2", "obst-3", "obst-4", "obst-5", "obst-6", "obst-7", "obst-8", "obst-9", "richtig-0", "richtig-1", "richtig-2", "richtig-3", "richtig-4", "richtig-5", "richtig-6", "richtig-7", "richtig-8", "richtig-9", "schritt-fuer-schritt", "wo-landet-lucas", "zahl-1", "zahl-10", "zahl-2", "zahl-3", "zahl-4", "zahl-5", "zahl-6", "zahl-7", "zahl-8", "zahl-9", "zu-viel", "zu-viel-null", "zu-wenig",
    "wort-0", "wort-1", "wort-2", "wort-3", "wort-4", "wort-5", "wort-6", "wort-7", "wort-8", "wort-9", "wort-10", "wie-viel-ist", "hier-sind", "wenn-ich", "plus", "minus", "ist", "obst-apfel-viele", "obst-birne-viele", "obst-pflaume-viele", "obst-erdbeere-viele", "obst-orange-viele", "obst-kirsche-viele", "obst-birne-einer",
    "primzahl", "zahl-11", "zahl-12", "zahl-13", "zahl-14", "zahl-15", "zahl-16", "zahl-17", "zahl-18", "zahl-19", "zahl-20", "gerade-oder-ungerade", "gerade", "ungerade", "genug", "klopf-an", "wer-ist-der-zehnerfreund", "finde-zwei-zehnerfreunde", "drei-freunde-machen-zehn", "mach-die-waage-gerade", "welche-seite-ist-schwerer", "pack-zehn-ein", "finde-den-hunderterfreund", "teile-die-kette", "wie-viele-zusammen", "wie-viele-in-jedem-korb", "welcher-film-passt"]);
  // Zu diesen Sätzen gibt es einen kurzen Lucas-Film (ohne Ton, läuft synchron zur Aufnahme).
  const LUCAS_FILME = new Set(["ja-richtig", "juhu", "korb-leer", "lecker", "nochmal", "nochmal-zaehlen", "obst-0", "obst-1", "obst-2", "obst-3", "obst-4", "obst-5", "obst-6", "obst-7", "obst-8", "obst-9", "richtig-0", "richtig-1", "richtig-2", "richtig-4", "richtig-6", "richtig-7", "richtig-8", "richtig-9", "schritt-fuer-schritt", "wo-landet-lucas", "zahl-1", "zahl-10", "zahl-2", "zahl-6", "zahl-7", "zahl-8", "zahl-9", "zu-viel", "zu-viel-null", "zu-wenig",
    "wort-0", "wort-1", "wort-2", "wort-3", "wort-4", "wort-5", "wort-6", "wort-10", "wie-viel-ist", "hier-sind", "wenn-ich", "plus", "minus", "ist", "obst-apfel-viele", "obst-birne-viele", "obst-pflaume-viele", "obst-erdbeere-viele", "obst-orange-viele", "obst-kirsche-viele",
    "primzahl", "zahl-11", "zahl-12", "zahl-13", "zahl-14", "zahl-15", "zahl-16", "zahl-17", "zahl-18", "zahl-19", "zahl-20", "gerade-oder-ungerade", "gerade", "ungerade", "genug", "klopf-an", "wer-ist-der-zehnerfreund", "finde-zwei-zehnerfreunde", "drei-freunde-machen-zehn", "mach-die-waage-gerade", "welche-seite-ist-schwerer", "pack-zehn-ein", "finde-den-hunderterfreund", "teile-die-kette", "wie-viele-zusammen", "wie-viele-in-jedem-korb", "welcher-film-passt"]);
  STIMMEN.add("zahl-0");   // „Null!“, aus „Super! Null – gar nichts!“ geschnitten
  // Gibt es dafür Lucas-Aufnahmen? Nimmt einen Namen ("zahl-3"), einen Pfad oder eine Liste davon.
  function hatStimme(namen) {
    const liste = [].concat(namen);
    return liste.length > 0 && liste.every(function (d) { return STIMMEN.has(stimmName(d)) && !fehlt[d]; });
  }
  function stimmName(pfad) { return pfad.replace(/^stimmen\/lucas-/, "").replace(/\.mp3$/, ""); }
  /* Lucas als Film: unten läuft immer ein ruhiger Film (Lucas steht und bewegt sich leicht),
     oben der Film des Satzes, der gerade gesprochen wird. So springt Lucas nie auf ein
     starres Bild zurück. Sätze ohne eigenen Film zeigen den ruhigen Film. */
  let buehne = null, ruhe = null, film = null;
  function neuesVideo(cls) {
    const v = document.createElement("video");
    v.className = cls; v.muted = true; v.playsInline = true; v.preload = "auto";
    v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
    return v;
  }
  function lucasBuehne() {
    const erz = document.getElementById("erzaehler");
    if (!erz) return null;
    if (!buehne) {
      buehne = document.createElement("div"); buehne.className = "lucas-buehne";
      ruhe = neuesVideo("lucas-ruhe"); ruhe.loop = true; ruhe.src = BASIS + "video/lucas/lucas-ruhe.mp4";
      film = neuesVideo("lucas-film");
      film.addEventListener("playing", function () { buehne.classList.add("spricht"); });
      film.addEventListener("ended", filmAus);
      ruhe.addEventListener("playing", function () { erz.classList.add("film-an"); });
      ruhe.addEventListener("error", function () { erz.classList.remove("film-an"); });
      buehne.appendChild(ruhe); buehne.appendChild(film);
    }
    if (buehne.parentNode !== erz) { erz.insertBefore(buehne, erz.firstChild); }
    if (ruhe.paused) { const p = ruhe.play(); if (p && p.catch) p.catch(function () {}); }
    return buehne;
  }
  function lucasFilm(name) {
    if (!lucasBuehne()) return;
    film.src = BASIS + "video/lucas/lucas-" + name + ".mp4";
    const p = film.play();
    if (p && p.catch) p.catch(filmAus);
  }
  function filmAus() { if (buehne) buehne.classList.remove("spricht"); if (film) film.loop = false; }
  function sprechSchleife(an) {
    if (!an) { filmAus(); return; }
    if (!lucasBuehne()) return;
    film.loop = true;
    film.src = BASIS + "video/lucas/lucas-korb-leer.mp4";
    const p = film.play(); if (p && p.catch) p.catch(filmAus);
  }
  document.addEventListener("DOMContentLoaded", lucasBuehne);
  if (document.readyState !== "loading") setTimeout(lucasBuehne, 0);
  let sprichNr = 0;
  async function sprich(text, dateien) {
    if (!einst.effekte) return;
    const nr = ++sprichNr;
    stoppeStimme();
    dateien = dateien || [];
    const alleDa = dateien.length && dateien.every(function (d) { return STIMMEN.has(stimmName(d)) && !fehlt[d]; });
    if (!alleDa) { filmAus(); return vorlesen(text); }
    if (tts) tts.cancel();
    for (let i = 0; i < dateien.length; i++) {
      if (nr !== sprichNr) return;
      const name = stimmName(dateien[i]);
      if (LUCAS_FILME.has(name)) lucasFilm(name);
      else if (/^(wort-|obst-[a-z])/.test(name)) sprechSchleife(true);   // einzelne Wörter: ruhiger Sprech-Film
      else filmAus();
      const ok = await spiele(dateien[i], true);
      if (!ok && i === 0 && nr === sprichNr && fehlt[dateien[0]]) { filmAus(); return vorlesen(text); }
    }
    if (nr === sprichNr) setTimeout(function () { if (nr === sprichNr) filmAus(); }, 150);
  }
  // Mehrere Töne nacheinander (z. B. Stimme nach dem Effekt)
  async function spieleNacheinander(liste) {
    for (const pfad of liste) await spiele(pfad);
  }
  function vorladen(liste) { liste.forEach(holeAudio); }

  let musik = null, musikGesperrt = false;
  // Während ein Video läuft, schweigt die Hintergrundmusik
  function musikSperre(an) { musikGesperrt = an; if (an && musik) musik.pause(); else musikAktualisieren(); }
  function musikAktualisieren() {
    if (einst.musik && !musikGesperrt) {
      if (!musik) {
        musik = new Audio(BASIS + "sounds/" + (document.body.dataset.musik || "musik-titelsong.mp3"));
        musik.loop = true;
      }
      musik.volume = einst.musikLaut;
      const p = musik.play(); if (p && p.catch) p.catch(function () {});
    } else if (musik) {
      musik.pause();
    }
  }

  /* ---------- Leiste mit Ton-Knöpfen ---------- */
  const SVG_TON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06A9 9 0 0 0 14 3.23z"/></svg>';
  const SVG_STUMM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.6 3 2.9-2.9-1.4-1.4-2.9 2.9-2.9-2.9-1.4 1.4 2.9 2.9-2.9 2.9 1.4 1.4 2.9-2.9 2.9 2.9 1.4-1.4z"/></svg>';
  const SVG_MUSIK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
  const SVG_REGLER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/></svg>';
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
    tonKnopf.addEventListener("click", function () { einst.effekte = !einst.effekte; if (einst.effekte && !einst.effektLaut) einst.effektLaut = 1; speichern(); zeichnen(); });
    musikKnopf.addEventListener("click", function () { einst.musik = !einst.musik; if (einst.musik && !einst.musikLaut) einst.musikLaut = 0.3; speichern(); zeichnen(); musikAktualisieren(); });
    zeichnen();
    // Lautstärke-Regler: hinter einem eigenen Knopf, damit Kinder nicht aus Versehen daran drehen
    const reglerKnopf = document.createElement("button"); reglerKnopf.className = "knopf rund klein";
    reglerKnopf.innerHTML = SVG_REGLER; reglerKnopf.setAttribute("aria-label", t("site.lautstaerke"));
    const panel = document.createElement("div"); panel.className = "laut-panel"; panel.hidden = true;
    function regler(icon, schluessel, wert, aendern) {
      const zeile = document.createElement("label"); zeile.className = "laut-zeile";
      const r = document.createElement("input"); r.type = "range"; r.min = 0; r.max = 100; r.step = 5;
      r.value = Math.round(wert * 100); r.setAttribute("aria-label", t(schluessel));
      r.addEventListener("input", function () { aendern(r.value / 100); speichern(); zeichnen(); });
      zeile.innerHTML = icon; zeile.appendChild(r);
      return zeile;
    }
    panel.append(
      regler(SVG_MUSIK, "site.musik_lautstaerke", einst.musikLaut, function (v) {
        einst.musikLaut = v; einst.musik = v > 0; if (musik) musik.volume = v; musikAktualisieren(); }),
      regler(SVG_TON, "site.effekte_lautstaerke", einst.effektLaut, function (v) {
        einst.effektLaut = v; einst.effekte = v > 0; })
    );
    reglerKnopf.addEventListener("click", function () { panel.hidden = !panel.hidden; });
    document.addEventListener("pointerdown", function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !reglerKnopf.contains(e.target)) panel.hidden = true;
    });
    // Auf der Musik-Seite gibt es keine Hintergrundmusik, also auch keinen Knopf dafür
    if (optionen && optionen.ohneMusikKnopf) rechts.append(reglerKnopf, tonKnopf);
    else rechts.append(reglerKnopf, musikKnopf, tonKnopf);
    leiste.appendChild(panel);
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
    spiele: spiele, spieleNacheinander: spieleNacheinander, sprich: sprich, hatStimme: hatStimme, vorlesen: vorlesen, vorladen: vorladen,
    baueLeiste: baueLeiste, musikSperre: musikSperre,
    ton: function () { return Object.assign({}, einst); }
  };
})();
