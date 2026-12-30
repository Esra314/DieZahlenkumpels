/* Die Zahlenkumpels – Spiele-Seite: zeigt den Lernweg (js/lernweg.js).
   Zwei Ansichten zur Auswahl: "weg" (eine Klasse, Stationen am Weg) und "karten" (alle Klassen untereinander). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, L = window.Lernweg;
  const T = "spiele.auswahl.";
  const ANSICHT = new URLSearchParams(location.search).get("ansicht") === "karten" ? "karten" : "weg";
  const HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 7" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let klasse = L.leseKlasse();

  function neu(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function figur(name) { const i = new Image(); i.src = K.BASIS + "bilder/figuren/" + name + ".png"; i.alt = ""; i.draggable = false; return i; }

  function karte(st, nr, dran, k) {
    const a = neu("a", "station" + (st.sterne ? " fertig" : "") + (dran ? " dran" : ""));
    const titel = K.t("spiele." + st.spiel + ".titel");
    a.href = st.spiel + ".html?stufe=" + st.stufe;
    a.dataset.id = st.spiel + "-" + st.stufe;
    a.setAttribute("aria-label", nr + ". " + titel + ", " + st.umfang + (dran ? ", " + K.t(T + "dran") : ""));
    const bild = neu("span", "bild");
    (L.BILDER[st.spiel + "-" + st.stufe] || L.BILDER[st.spiel] || ["f:lucas"]).forEach(function (b) {
      if (b.startsWith("f:")) bild.appendChild(figur(b.slice(2)));
      else if (b.startsWith("o:")) { const o = neu("span", "obst"); o.appendChild(S.obstBild(b.slice(2))); bild.appendChild(o); }
      else bild.appendChild(neu("span", "zeichen", b));
    });
    const nummer = neu("span", "nummer", nr);
    if (st.sterne) nummer.innerHTML = HAKEN;
    const sterne = neu("span", "sternreihe"); sterne.innerHTML = S.sterneHTML(st.sterne);
    a.append(nummer, bild, neu("span", "thema", K.t(T + "thema." + st.thema)), neu("strong", "titel", titel), neu("span", "umfang", st.umfang), sterne);
    if (dran) {
      const l = neu("span", "lucas-da"); l.appendChild(figur("lucas")); a.appendChild(l);
      a.appendChild(neu("span", "los", K.t(T + "dran")));
    }
    a.addEventListener("click", function () { L.merkeKlasse(k); });
    return a;
  }

  function stationenBox(k, mitDran) {
    const liste = L.stationen(k), box = neu("div", "stationen"), n = L.naechste(liste);
    if (!liste.length) {
      const leer = neu("div", "bald"); leer.append(figur("ziggy"), neu("strong", "titel", K.t(T + "bald")));
      box.classList.add("leer"); box.appendChild(leer); return box;
    }
    liste.forEach(function (st, i) { box.appendChild(karte(st, i + 1, mitDran && i === n, k)); });
    return box;
  }
  function geschafft(k) { const l = L.stationen(k); return l.length > 0 && L.naechste(l) < 0; }

  /* ---------- Klassen-Knöpfe: Null, Eins, Zwei und Drei zeigen die Klasse ---------- */
  function reiter() {
    const nav = document.getElementById("klassen"); nav.innerHTML = "";
    L.KLASSEN.forEach(function (k, i) {
      const b = neu("button", "klasse " + k + (k === klasse ? " aktiv" : "")), l = L.stationen(k);
      b.append(figur("zahl-" + i), neu("span", "titel", K.t(T + "klassen." + k)));
      if (l.length) b.appendChild(neu("small", "", l.filter(function (s) { return s.sterne; }).length + " / " + l.length));
      if (geschafft(k)) { const p = neu("span", "pokal"); p.innerHTML = HAKEN; b.appendChild(p); }
      b.setAttribute("aria-pressed", k === klasse);
      b.addEventListener("click", function () { waehle(k); });
      nav.appendChild(b);
    });
  }
  function waehle(k) {
    klasse = k; L.merkeKlasse(k); zeichne();
    if (ANSICHT === "karten") document.getElementById("teil-" + k).scrollIntoView({ behavior: "smooth", block: "start" });
    else scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Weg: Stationen laufen in Schlangenlinie, die Straße verbindet sie ---------- */
  function legeWeg() {
    const box = document.querySelector(".ansicht-weg .stationen:not(.leer)");
    if (!box) return;
    const alt = box.querySelector("svg.strasse"); if (alt) alt.remove();
    const karten = Array.from(box.querySelectorAll(".station"));
    const breite = box.clientWidth, spalten = breite < 620 ? 2 : breite < 900 ? 3 : 4;
    box.style.setProperty("--spalten", spalten);
    karten.forEach(function (c, i) {
      const zeile = Math.floor(i / spalten), sp = i % spalten;
      c.style.gridRow = zeile + 1; c.style.gridColumn = (zeile % 2 ? spalten - sp : sp + 1);
    });
    const p = karten.map(function (c) { return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]; });
    let d = "M" + p[0];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i];
      if (a[1] === b[1]) { const m = (a[0] + b[0]) / 2, w = i % 2 ? 34 : -34; d += "C" + [m, a[1] + w, m, b[1] - w, b[0], b[1]]; }
      else { const w = a[0] > breite / 2 ? 26 : -26; d += "C" + [a[0] + w, a[1] + (b[1] - a[1]) / 3, b[0] - w, b[1] - (b[1] - a[1]) / 3, b[0], b[1]]; }
    }
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "strasse"); svg.setAttribute("aria-hidden", "true");
    ["rand", "belag", "striche"].forEach(function (c) { const w = document.createElementNS(NS, "path"); w.setAttribute("d", d); w.setAttribute("class", c); svg.appendChild(w); });
    box.prepend(svg);
  }

  function zeichne() {
    reiter();
    const inhalt = document.getElementById("inhalt"); inhalt.innerHTML = "";
    (ANSICHT === "weg" ? [klasse] : L.KLASSEN).forEach(function (k) {
      const teil = neu("section", "teil " + k); teil.id = "teil-" + k;
      if (ANSICHT === "karten") {
        const h = neu("h2", "titel"); h.append(figur("zahl-" + L.KLASSEN.indexOf(k)), K.t(T + "klassen." + k)); teil.appendChild(h);
      }
      teil.appendChild(stationenBox(k, k === klasse));
      inhalt.appendChild(teil);
    });
    // Alles geschafft: weiter zur nächsten Klasse, in der es Spiele gibt
    const folge = L.KLASSEN[L.KLASSEN.indexOf(klasse) + 1];
    if (geschafft(klasse) && folge && L.stationen(folge).length) {
      const b = neu("button", "knopf gruen weiter-klasse", K.t(T + "weiter") + ": " + K.t(T + "klassen." + folge));
      b.addEventListener("click", function () { waehle(folge); });
      document.getElementById("teil-" + klasse).appendChild(b);
    }
    legeWeg();
  }
  function zumDran() {
    const d = document.querySelector(".station.dran");
    if (d && d.getBoundingClientRect().bottom > innerHeight) d.scrollIntoView({ block: "center" });
  }

  document.body.classList.add("ansicht-" + ANSICHT);
  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "../index.html" });
    zeichne(); zumDran();
    let breite = innerWidth;
    window.addEventListener("resize", function () { if (innerWidth !== breite) { breite = innerWidth; legeWeg(); } });
    // Zurück aus einem Spiel (Seite kommt aus dem Browser-Speicher): Sterne neu lesen
    window.addEventListener("pageshow", function (e) { if (e.persisted) { klasse = L.leseKlasse(); zeichne(); zumDran(); } });
  });
})();
