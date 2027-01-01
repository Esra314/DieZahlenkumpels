/* Die Zahlenkumpels – Spiele-Seite: eine Karte je Spiel, von leicht nach schwer (js/lernweg.js).
   Alle Spiele sind offen, das Kind sucht sich selbst eines aus. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, L = window.Lernweg;
  const STERN = S.sterneHTML(1).split("</svg>")[0] + "</svg>";

  function neu(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function figur(name) { const i = new Image(); i.src = K.BASIS + "bilder/figuren/" + name + ".png"; i.alt = ""; i.draggable = false; return i; }

  function karte(sp, nr) {
    const a = neu("a", "karte"), bild = neu("span", "bild");
    a.href = sp.spiel + ".html";
    (L.BILDER[sp.spiel] || ["f:lucas"]).forEach(function (b) {
      if (b.startsWith("f:")) bild.appendChild(figur(b.slice(2)));
      else if (b.startsWith("o:")) { const o = neu("span", "obst"); o.appendChild(S.obstBild(b.slice(2))); bild.appendChild(o); }
      else bild.appendChild(neu("span", "zeichen", b));
    });
    const sterne = neu("span", "sterne-zahl"); sterne.innerHTML = STERN;
    sterne.appendChild(neu("span", "", sp.sterne + " / " + sp.stufen * 5));
    a.append(neu("span", "nummer", nr), bild, neu("strong", "titel", K.t("spiele." + sp.spiel + ".titel")),
      neu("span", "beschreibung", K.t("spiele." + sp.spiel + ".beschreibung")), sterne);
    return a;
  }
  function zeichne() {
    const box = document.getElementById("karten"); box.innerHTML = "";
    L.spiele().forEach(function (sp, i) { box.appendChild(karte(sp, i + 1)); });
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "../index.html" });
    zeichne();
    // Zurück aus einem Spiel (Seite kommt aus dem Browser-Speicher): Sterne neu lesen
    window.addEventListener("pageshow", function (e) { if (e.persisted) zeichne(); });
  });
})();
