/* Die Zahlenkumpels – Musik-Seite: Lied antippen, die Figuren tanzen im Takt dazu.
   Die Liste der Lieder steht in js/lieder.js. */
(function () {
  "use strict";
  const K = window.Kumpels, LIEDER = window.Lieder;
  const $ = function (id) { return document.getElementById(id); };
  const svg = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="#2b2b2b" stroke-width="1.2" stroke-linejoin="round" d="' + d + '"/></svg>'; };
  const PLAY = svg("M7 4l13 8-13 8z"), PAUSE = svg("M6 4h4v16H6zM14 4h4v16h-4z"),
        VOR = svg("M19 5v14l-10-7zM5 5h3v14H5z"), NAECHSTES = svg("M5 5v14l10-7zM16 5h3v14h-3z"),
        ZU = svg("M6 3.5 12 9.500 18 3.500 20.500 6 14.500 12 20.500 18 18 20.500 12 14.500 6 20.500 3.500 18 9.500 12 3.500 6z");
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");

  const lied = new Audio(); lied.preload = "auto";
  let nr = 0, offen = false, figuren = [], letzterTakt = -1, bild = 0;

  const name = function (l) { return K.t("musik.lieder." + l.name); };
  const ort = function (l) { return 'url("' + K.BASIS + "hintergruende/" + l.ort + '.jpg")'; };
  function figurBild(f) { const i = new Image(); i.src = K.BASIS + "bilder/figuren/" + f + ".png"; i.alt = ""; i.draggable = false; return i; }

  /* ---------- Karten ---------- */
  function zeichneKarten() {
    LIEDER.forEach(function (l, i) {
      const k = document.createElement("button"); k.className = "lied" + (l.abend ? " abend" : "");
      k.setAttribute("aria-label", K.t("musik.abspielen", { lied: name(l) }));
      const b = document.createElement("span"); b.className = "bild"; b.style.backgroundImage = ort(l);
      l.figuren.slice(0, 3).forEach(function (f) { b.appendChild(figurBild(f)); });
      const p = document.createElement("span"); p.className = "play"; p.style.color = "#fff"; p.innerHTML = PLAY;
      const n = document.createElement("span"); n.className = "name"; n.textContent = name(l);
      k.append(b, p, n);
      k.addEventListener("click", function () { oeffne(i); });
      $("lieder").appendChild(k);
    });
  }

  /* ---------- Lautstärke: Regler und Ton-Knopf gelten auch für das Lied ---------- */
  function laut() {
    const e = K.ton();
    lied.volume = Math.min(1, e.musikLaut * 8 / 3);   // hier ist das Lied die Hauptsache, nicht der Hintergrund
    lied.muted = !e.effekte || e.musikLaut === 0;      // iPhones beachten nur "muted"
  }
  document.addEventListener("zk-ton", laut);

  /* ---------- Bühne ---------- */
  function oeffne(i) {
    if (!offen) { offen = true; history.pushState({ tanz: true }, ""); }
    nr = (i + LIEDER.length) % LIEDER.length;
    const l = LIEDER[nr];
    document.body.classList.add("tanzt");
    $("tanz").hidden = false; $("zu").hidden = false;
    $("tanz").classList.toggle("abend", !!l.abend);
    $("kulisse").style.backgroundImage = ort(l);
    $("lied-titel").textContent = name(l);
    $("clip-knopf").hidden = !l.youtube;
    $("noten").innerHTML = "";
    const box = $("taenzer"); box.innerHTML = "";
    box.classList.toggle("paare", l.figuren.length === 2 || l.figuren.length === 4);
    figuren = l.figuren.map(function (f) {
      const b = document.createElement("button"), img = figurBild(f);
      b.className = "figur"; b.setAttribute("aria-hidden", "true"); b.tabIndex = -1; b.appendChild(img);
      // Antippen: die Figur macht einen Extra-Sprung
      b.addEventListener("click", function () {
        b.classList.remove("springt"); void b.offsetWidth; b.classList.add("springt"); K.spiele("huepf.mp3");
      });
      box.appendChild(b);
      return { img: img, art: f };
    });
    lied.src = K.BASIS + "sounds/" + l.datei;
    letzterTakt = -1;
    spiel();
    if (!bild) bild = requestAnimationFrame(tanze);
  }
  function schliesse() {
    offen = false; lied.pause(); clipZu();
    cancelAnimationFrame(bild); bild = 0;
    $("tanz").hidden = true; $("zu").hidden = true;
    document.body.classList.remove("tanzt");
  }
  function spiel() { laut(); const p = lied.play(); if (p && p.catch) p.catch(knopf); }
  function knopf() {
    $("spiel-pause").innerHTML = lied.paused ? PLAY : PAUSE;
    $("spiel-pause").setAttribute("aria-label", K.t(lied.paused ? "musik.spielen" : "musik.pause"));
  }
  lied.addEventListener("play", knopf);
  lied.addEventListener("pause", knopf);
  lied.addEventListener("ended", function () { knopf(); K.spiele("klatschen.mp3"); });

  // Wo im Takt sind wir? { n: Nummer des Schlags, p: 0..1 bis zum nächsten }
  function takt(l, t) {
    const s = l.takte;
    if (!s || s.length < 2) { const x = t * (l.bpm || 120) / 60; return { n: Math.floor(x), p: x % 1 }; }
    if (t < s[0] || t >= s[s.length - 1]) return null;   // vor dem ersten und nach dem letzten Schlag stehen alle still
    let a = 0, b = s.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= t) a = m; else b = m; }
    return { n: a, p: (t - s[a]) / (s[b] - s[a]) };
  }
  function tanze() {
    bild = requestAnimationFrame(tanze);
    const l = LIEDER[nr], t = lied.currentTime, tk = lied.ended ? null : takt(l, t);
    figuren.forEach(function (f, i) {
      if (!tk) { f.img.style.transform = ""; return; }
      const hoch = Math.sin(Math.PI * tk.p), seite = Math.cos(Math.PI * (tk.n + tk.p + i)), stark = ruhig.matches ? 0.25 : 1;
      let hub = ((tk.n + i) % 2 ? 11 : 3) * hoch, neig = 6 * seite, sx = 1 + 0.05 * (1 - hoch), sy = 1 - 0.06 * (1 - hoch);
      if (f.art === "bobo") { hub *= 0.3; sx = 1 + 0.09 * seite; sy = 1 - 0.09 * seite; neig = 2 * seite; }
      if (f.art === "ziggy") { hub *= 1.6; neig = 11 * seite; }
      f.img.style.transform = "translateY(" + (-hub * stark).toFixed(2) + "%) rotate(" + (neig * stark).toFixed(2) + "deg) scale(" +
        (1 + (sx - 1) * stark).toFixed(3) + "," + (1 + (sy - 1) * stark).toFixed(3) + ")";
    });
    if (tk && !lied.paused && tk.n !== letzterTakt) { letzterTakt = tk.n; if (tk.n % 2 === 0 && !ruhig.matches) note(tk.n); }
    const anteil = lied.duration ? Math.min(1, t / lied.duration) : 0;
    $("gelaufen").style.width = $("laeufer").style.left = (anteil * 100).toFixed(2) + "%";
    const b = Math.floor(t * 18) % 18;   // 18 Laufbilder: 6 Spalten, 3 Reihen
    $("laeufer").style.backgroundPosition = (b % 6) * 20 + "% " + Math.floor(b / 6) * 50 + "%";
  }
  function note(n) {
    const e = document.createElement("span"); e.className = "note"; e.textContent = n % 4 ? "♪" : "♫";
    e.style.left = 8 + Math.random() * 80 + "%"; e.style.color = K.ZAHLFARBEN[(n / 2) % 10];
    e.style.setProperty("--drift", Math.random() * 120 - 60 + "px"); e.style.setProperty("--dreh", Math.random() * 50 - 25 + "deg");
    e.addEventListener("animationend", function () { e.remove(); });
    $("noten").appendChild(e);
  }

  /* ---------- Clip (YouTube): lädt erst nach Elternfrage und Hinweis ---------- */
  let loesung = 0;
  function neueAufgabe() {
    const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4);
    loesung = a * b; $("aufgabe").textContent = a + " × " + b; $("antwort").value = "";
  }
  function clipSchritt(id) { ["sperre", "hinweis", "clip-film"].forEach(function (x) { $(x).hidden = x !== id; }); }
  function clipAuf() { lied.pause(); neueAufgabe(); $("falsch").textContent = ""; clipSchritt("sperre"); $("clip").hidden = false; $("antwort").focus(); }
  function clipZu() { $("clip").hidden = true; $("clip-film").innerHTML = ""; }
  $("sperre").addEventListener("submit", function (e) {
    e.preventDefault();
    if (parseInt($("antwort").value, 10) === loesung) return clipSchritt("hinweis");
    neueAufgabe(); $("falsch").textContent = K.t("eltern.falsch");
  });
  $("clip-start").addEventListener("click", function () {
    const f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(LIEDER[nr].youtube) + "?autoplay=1&rel=0&playsinline=1";
    f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = name(LIEDER[nr]);
    $("clip-film").innerHTML = ""; $("clip-film").appendChild(f); clipSchritt("clip-film");
  });

  /* ---------- Start ---------- */
  K.musikSperre(true);   // hier spielt nur das gewählte Lied
  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "../index.html", ohneMusikKnopf: true });
    zeichneKarten();
    [["vor-lied", VOR, "musik.zurueck_lied"], ["naechstes-lied", NAECHSTES, "musik.naechstes_lied"], ["zu", ZU, "musik.schliessen"]].forEach(function (x) {
      $(x[0]).innerHTML = x[1]; $(x[0]).setAttribute("aria-label", K.t(x[2]));
    });
    $("clip-knopf").textContent = K.t("musik.clip");
    knopf();
    $("vor-lied").addEventListener("click", function () { oeffne(nr - 1); });
    $("naechstes-lied").addEventListener("click", function () { oeffne(nr + 1); });
    $("spiel-pause").addEventListener("click", function () { if (lied.paused) spiel(); else lied.pause(); });
    $("clip-knopf").addEventListener("click", clipAuf);
    $("zu").addEventListener("click", function () { 
      if (!$("clip").hidden) return clipZu();
      schliesse();
      if (history.state && history.state.tanz) history.back();   // der Eintrag für die Zurück-Taste wird wieder entfernt
    });
    window.addEventListener("popstate", schliesse);
  });
})();
