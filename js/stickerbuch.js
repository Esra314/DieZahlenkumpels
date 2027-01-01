/* Die Zahlenkumpels – Stickerbuch: Buch wählen, blättern, Sticker einkleben (ziehen oder antippen) */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, St = window.Sticker;
  const $ = function (id) { return document.getElementById(id); };
  const frage = new URLSearchParams(location.search);
  let seite = 0, gesperrt = false;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bild(name) { const i = new Image(); i.src = St.pfad(name); i.alt = ""; i.draggable = false; return i; }

  /* ---------- Regal ---------- */
  function zeigeRegal() {
    const d = St.lies(), box = $("buecher"); box.innerHTML = "";
    for (let n = 0; n < 10; n++) {
      const b = St.buch(n), k = el("button", "buch-deckel");
      k.style.setProperty("--farbe", K.ZAHLFARBEN[n]);
      k.setAttribute("aria-label", K.t("zahlnamen")[n]);
      k.appendChild(bild("zahl-" + n));
      const hat = b.da.length + b.neu.length;
      if (hat) k.appendChild(el("span", "deckel-zahl", b.da.length + " / " + St.ALLE.length));
      k.classList.toggle("meins", d.aktiv === n);
      k.addEventListener("click", function () { K.spiele("szene-blaettern.mp3"); St.waehle(n); oeffne(); });
      box.appendChild(k);
    }
    knopfBuch.hidden = true;
    S.zeige("regal");
  }

  /* ---------- Buch ---------- */
  function seiteVon(name) { return St.SEITEN.findIndex(function (s) { return s.bilder.indexOf(name) >= 0; }); }
  function oeffne() {
    const b = St.buch(), n = St.lies().aktiv;
    document.body.style.setProperty("--buch", K.ZAHLFARBEN[n]);
    knopfBuch.innerHTML = ""; knopfBuch.appendChild(bild("zahl-" + n)); knopfBuch.hidden = false;
    // Seite des neuen Stickers, sonst die erste Seite, die noch nicht voll ist
    const offen = St.SEITEN.findIndex(function (s) { return s.bilder.some(function (x) { return b.da.indexOf(x) < 0; }); });
    seite = b.neu.length ? seiteVon(b.neu[0]) : Math.max(0, offen);
    S.zeige("buch"); zeichne();
  }
  function zeichne(nurBlatt) {   // nurBlatt: die Ablage bleibt, während ein Sticker gezogen wird
    const s = St.SEITEN[seite], b = St.buch(), blatt = $("blatt");
    blatt.innerHTML = ""; blatt.dataset.seite = s.name; blatt.style.setProperty("--n", s.bilder.length);
    $("seiten-titel").textContent = K.t("sticker.seiten." + s.name);
    const voll = s.bilder.filter(function (x) { return b.da.indexOf(x) >= 0; }).length;
    $("seiten-zahl").textContent = voll + " / " + s.bilder.length;
    s.bilder.forEach(function (name) {
      const p = el("div", "platz"); p.dataset.name = name;
      p.classList.toggle("voll", b.da.indexOf(name) >= 0);
      p.appendChild(bild(name));
      blatt.appendChild(p);
    });
    $("vor-seite").disabled = seite === 0; $("naechste-seite").disabled = seite === St.SEITEN.length - 1;
    if (!nurBlatt) zeichneAblage(b);
  }
  function zeichneAblage(b) {
    const box = $("ablage"); box.innerHTML = "";
    b.neu.slice(0, 4).forEach(function (name) {
      const k = el("button", "lose"); k.appendChild(bild(name)); k.dataset.name = name;
      k.setAttribute("aria-label", K.t("sticker.einkleben"));
      ziehbar(k); box.appendChild(k);
    });
    if (b.neu.length > 4) box.appendChild(el("span", "mehr", "+ " + (b.neu.length - 4)));
    if (b.neu.length) return;
    if (b.da.length === St.ALLE.length) { box.appendChild(el("strong", "satz", K.t("sticker.buch_voll"))); return; }
    const a = el("a", "knopf gruen", K.t("sticker.spielen")); a.href = "../spiele/index.html";
    box.appendChild(a);
  }
  function blaettere(um) {
    const neu = seite + um;
    if (gesperrt || neu < 0 || neu >= St.SEITEN.length) return;
    seite = neu; K.spiele("szene-blaettern.mp3"); zeichne();
    $("blatt").classList.remove("blaettert"); void $("blatt").offsetWidth; $("blatt").classList.add("blaettert");
  }

  // Ziehen auf den passenden Platz oder einfach antippen: der Sticker fliegt dann selbst hin
  function ziehbar(k) {
    let start = null, weit = false;
    k.addEventListener("pointerdown", function (e) {
      if (gesperrt) return;
      start = { x: e.clientX, y: e.clientY }; weit = false; k.setPointerCapture(e.pointerId); k.classList.add("zieht");
      const ziel = seiteVon(k.dataset.name);
      if (ziel !== seite) { seite = ziel; zeichne(true); }
    });
    k.addEventListener("pointermove", function (e) {
      if (!start) return;
      const x = e.clientX - start.x, y = e.clientY - start.y;
      if (Math.hypot(x, y) > 10) weit = true;
      k.style.transform = "translate(" + x + "px," + y + "px) scale(1.15)";
      const p = platz(k.dataset.name); if (p) p.classList.toggle("nah", trifft(p, e));
    });
    function los(e) {
      if (!start) return;
      start = null; k.classList.remove("zieht");
      const p = platz(k.dataset.name); if (!p) return;
      p.classList.remove("nah");
      if (e.type === "pointercancel" || (weit && !trifft(p, e))) { k.style.transform = ""; return; }
      klebeEin(k, p);
    }
    k.addEventListener("pointerup", los); k.addEventListener("pointercancel", los);
    k.addEventListener("click", function (e) {   // Tastatur
      if (e.detail === 0 && !gesperrt) { seite = seiteVon(k.dataset.name); zeichne(true); klebeEin(k, platz(k.dataset.name)); }
    });
  }
  function platz(name) { return document.querySelector('.platz[data-name="' + name + '"]'); }
  function trifft(p, e) {
    const r = p.getBoundingClientRect(), rand = 30;
    return e.clientX > r.left - rand && e.clientX < r.right + rand && e.clientY > r.top - rand && e.clientY < r.bottom + rand;
  }
  function klebeEin(k, p) {
    gesperrt = true;
    const a = k.getBoundingClientRect(), z = p.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(k).transform);
    k.classList.add("fliegt");
    k.style.transform = "translate(" + (m.e + z.left + z.width / 2 - a.left - a.width / 2) + "px," + (m.f + z.top + z.height / 2 - a.top - a.height / 2) + "px) scale(1)";
    setTimeout(function () {
      St.klebe(k.dataset.name); K.spiele("patsch.mp3");
      zeichne(); gesperrt = false;
      const neu = platz(k.dataset.name); if (neu) neu.classList.add("frisch");
      S.sterne();
      const b = St.buch(), s = St.SEITEN[seite];
      if (s.bilder.every(function (x) { return b.da.indexOf(x) >= 0; })) {
        S.konfetti(); K.spiele("jingle-geschafft.mp3"); $("blatt").classList.add("jubelt");
        setTimeout(function () { $("blatt").classList.remove("jubelt"); }, 2600);
      }
    }, 380);
  }

  const knopfBuch = el("button", "knopf rund buch-wechsel");
  K.ladeTexte("de").then(function () {
    const von = frage.get("von");
    K.baueLeiste({ zurueck: /^[a-z]+$/.test(von || "") ? "../spiele/" + von + ".html" : "../index.html" });
    knopfBuch.setAttribute("aria-label", K.t("sticker.anderes_buch")); knopfBuch.addEventListener("click", zeigeRegal);
    document.querySelector(".kopf").prepend(knopfBuch);
    if (frage.get("look") === "dorf") document.body.classList.add("dorf");   // zweites Aussehen zum Vergleichen
    $("vor-seite").setAttribute("aria-label", K.t("sticker.vorige_seite")); $("naechste-seite").setAttribute("aria-label", K.t("sticker.naechste_seite"));
    $("vor-seite").addEventListener("click", function () { blaettere(-1); });
    $("naechste-seite").addEventListener("click", function () { blaettere(1); });
    K.vorladen(["szene-blaettern.mp3", "patsch.mp3", "jingle-geschafft.mp3"]);
    if (St.lies().aktiv == null) zeigeRegal(); else oeffne();
  });
})();
