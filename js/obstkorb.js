/* Spiel: Obst sammeln
   Eine Zahl wünscht sich Obst. Das Kind legt genau so viele Früchte
   vom Baum in den Korb (ziehen oder antippen) und drückt auf ✓.
   Mathe-Regel: Die angezeigte Zahl, die gesprochene Zahl und die
   verlangte Menge sind immer dieselbe Zahl (state.ziel). */
(function () {
  "use strict";
  const K = window.Kumpels;
  const $ = function (id) { return document.getElementById(id); };

  const STUFEN = {
    leicht: { von: 1, bis: 3, baum: 5,  zaehler: true },
    mittel: { von: 1, bis: 5, baum: 7,  zaehler: true },
    schwer: { von: 0, bis: 9, baum: 11, zaehler: false }
  };
  const RUNDEN = 5;
  // Lieblingsobst jeder Zahl (passt zu ihrer Farbe)
  const LIEBLINGSOBST = ["orange", "birne", "pflaume", "apfel", "erdbeere",
                         "pflaume", "kirsche", "birne", "orange", "kirsche"];
  // Plätze in der Baumkrone (in % der Baumfläche)
  const PLAETZE = [[30,22],[50,14],[70,22],[19,38],[40,31],[60,31],[81,38],
                   [28,53],[49,48],[70,53],[38,65],[60,65]];

  /* ---------- Obst als SVG (dicke Umrisse wie die Figuren) ---------- */
  const R = 'stroke="#222" stroke-width="5" stroke-linejoin="round"';
  const OBST_SVG = {
    apfel: `<svg viewBox="0 0 100 100"><path d="M50 30 C40 18 12 20 12 52 C12 78 32 94 50 86 C68 94 88 78 88 52 C88 20 60 18 50 30Z" fill="#e8413c" ${R}/><path d="M50 30 C50 20 53 12 58 6" fill="none" ${R} stroke-linecap="round"/><path d="M56 18 C64 6 80 8 82 12 C76 22 62 24 56 18Z" fill="#6cc24a" ${R}/><ellipse cx="30" cy="46" rx="6" ry="10" fill="#fff" opacity=".55"/></svg>`,
    birne: `<svg viewBox="0 0 100 100"><path d="M50 14 C38 14 36 30 34 40 C22 50 16 62 18 74 C20 90 36 96 50 96 C64 96 80 90 82 74 C84 62 78 50 66 40 C64 30 62 14 50 14Z" fill="#c4e04e" ${R}/><path d="M50 14 C50 8 52 4 56 2" fill="none" ${R} stroke-linecap="round"/><path d="M54 10 C60 2 72 4 74 8 C68 14 60 15 54 10Z" fill="#6cc24a" ${R}/><ellipse cx="34" cy="66" rx="6" ry="10" fill="#fff" opacity=".55"/></svg>`,
    pflaume: `<svg viewBox="0 0 100 100"><path d="M50 22 C24 22 14 44 16 62 C18 82 34 94 52 94 C72 94 86 80 86 58 C86 36 72 22 50 22Z" fill="#8a4cc2" ${R}/><path d="M52 26 C46 44 46 70 52 90" fill="none" stroke="#6a2fa0" stroke-width="4"/><path d="M50 22 C50 14 52 10 56 6" fill="none" ${R} stroke-linecap="round"/><ellipse cx="32" cy="50" rx="6" ry="11" fill="#fff" opacity=".5"/></svg>`,
    erdbeere: `<svg viewBox="0 0 100 100"><path d="M50 94 C30 80 12 58 14 40 C16 26 30 24 50 26 C70 24 84 26 86 40 C88 58 70 80 50 94Z" fill="#ef3e4a" ${R}/><path d="M26 28 L36 14 L44 24 L50 10 L56 24 L64 14 L74 28 C62 34 38 34 26 28Z" fill="#5fbf45" ${R}/><g fill="#ffe26a"><ellipse cx="34" cy="46" rx="2.6" ry="4"/><ellipse cx="50" cy="44" rx="2.6" ry="4"/><ellipse cx="66" cy="46" rx="2.6" ry="4"/><ellipse cx="40" cy="62" rx="2.6" ry="4"/><ellipse cx="60" cy="62" rx="2.6" ry="4"/><ellipse cx="50" cy="77" rx="2.6" ry="4"/></g></svg>`,
    orange: `<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="38" fill="#f7932b" ${R}/><g fill="#d9741a"><circle cx="36" cy="66" r="2.4"/><circle cx="62" cy="72" r="2.4"/><circle cx="68" cy="50" r="2.4"/><circle cx="46" cy="80" r="2.4"/></g><path d="M50 20 C56 8 72 8 76 12 C70 22 58 24 50 20Z" fill="#6cc24a" ${R}/><ellipse cx="32" cy="44" rx="6" ry="10" fill="#fff" opacity=".5"/></svg>`,
    kirsche: `<svg viewBox="0 0 100 100"><path d="M48 52 C50 34 58 18 70 6" fill="none" ${R} stroke-linecap="round"/><path d="M66 10 C76 2 90 6 92 10 C84 18 72 18 66 10Z" fill="#6cc24a" ${R}/><circle cx="46" cy="68" r="26" fill="#c9182f" ${R}/><ellipse cx="36" cy="60" rx="5" ry="8" fill="#fff" opacity=".55"/></svg>`
  };
  const STERN_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z" fill="#F7EC7E" stroke="#222" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  // Eigene Bilder in bilder/obst/<art>.png haben Vorrang, sonst die gezeichnete Frucht
  const bildFehlt = {};
  function obstBild(art) {
    const box = document.createElement("span");
    box.className = "obst-bild";
    if (bildFehlt[art]) { box.innerHTML = OBST_SVG[art]; return box; }
    const img = new Image();
    img.alt = ""; img.draggable = false;
    img.onerror = function () { bildFehlt[art] = true; box.innerHTML = OBST_SVG[art]; };
    img.src = "../bilder/obst/" + art + ".png";
    box.appendChild(img);
    return box;
  }

  /* ---------- Zustand ---------- */
  const state = { stufe: "leicht", runde: 0, ziel: 1, obst: "apfel", gesperrt: false, letzte: -1 };

  function zufall(von, bis) { return von + Math.floor(Math.random() * (bis - von + 1)); }
  function mische(liste) {
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
    return liste;
  }
  function zeige(id) {
    document.querySelectorAll(".bildschirm").forEach(function (b) { b.classList.toggle("aktiv", b.id === id); });
  }

  /* ---------- Auftrag-Text: immer aus derselben Zahl state.ziel ---------- */
  function auftragsText(n, obst) {
    const name = K.t("obst." + obst);
    if (n === 0) return K.t("spiele.obstkorb.auftrag_null", { obst: name.viele });
    const anzahl = n === 1 ? name.einer : K.t("zahlwoerter")[n] + " " + name.viele;
    return K.t("spiele.obstkorb.auftrag", { zahl: K.t("zahlnamen")[n], anzahl: anzahl });
  }
  // Alle Sätze spricht Lütfü. Die Zahlen sind nur zu sehen.
  function stimmeAuftrag() { K.spiele("stimmen/luetfue-obst-" + state.ziel + ".mp3"); }
  function zeigeAuftrag() {
    const n = state.ziel;
    const zahl = $("auftrag-zahl");
    zahl.textContent = String(n);
    zahl.style.color = K.ZAHLFARBEN[n];
    $("auftrag-text").innerHTML = "";
    $("auftrag-text").append(auftragsText(n, state.obst) + " ");
    const mini = document.createElement("span"); mini.className = "mini";
    mini.appendChild(obstBild(state.obst));
    $("auftrag-text").appendChild(mini);
  }
  function sage(text) {
    $("auftrag-zahl").textContent = "";
    $("auftrag-text").textContent = text;
  }

  /* ---------- Runde ---------- */
  function neueRunde() {
    const s = STUFEN[state.stufe];
    const n = state.beutel[state.runde];
    state.ziel = n; state.letzte = n; state.obst = LIEBLINGSOBST[n]; state.gesperrt = false;

    $("spiel").style.backgroundImage = "url(../hintergruende/haus-" + n + ".jpg)";
    $("figur-bild").src = "../bilder/figuren/zahl-" + n + ".png";
    $("figur-bild").alt = K.t("zahlnamen")[n];
    zeigeAuftrag();

    // Baum füllen
    $("korb-inhalt").innerHTML = "";
    $("aeste").innerHTML = "";
    const plaetze = mische(PLAETZE.slice()).slice(0, s.baum);
    plaetze.forEach(function (p) { $("aeste").appendChild(macheObst(state.obst, p)); });
    zaehlerZeigen(false);

    K.spiele("uebergang.mp3").then(stimmeAuftrag);
  }

  function macheObst(art, platz) {
    const el = document.createElement("div");
    el.className = "obst";
    el.appendChild(obstBild(art));
    el.dataset.ort = "baum";
    el.dataset.x = platz[0]; el.dataset.y = platz[1];
    setzeAufBaum(el);
    el.addEventListener("pointerdown", ziehStart);
    return el;
  }
  function setzeAufBaum(el) {
    el.className = "obst"; el.dataset.ort = "baum";
    el.style.position = ""; el.style.width = "";
    el.style.left = el.dataset.x + "%"; el.style.top = el.dataset.y + "%";
    $("aeste").appendChild(el);
  }

  /* ---------- Ziehen & Antippen (Maus und Finger) ---------- */
  let zug = null;
  function ziehStart(e) {
    if (state.gesperrt || zug) return;
    e.preventDefault();
    const el = e.currentTarget;
    zug = { el: el, id: e.pointerId, x: e.clientX, y: e.clientY, zieht: false };
    // Auf window hören: das Element wandert beim Ziehen im DOM, dabei ginge Pointer-Capture verloren
    window.addEventListener("pointermove", ziehBewegung);
    window.addEventListener("pointerup", ziehEnde);
    window.addEventListener("pointercancel", ziehEnde);
  }
  function ziehBewegung(e) {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.zieht && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 12) {
      zug.zieht = true;
      zug.el.classList.add("zieht");
      document.body.appendChild(zug.el);
    }
    if (zug.zieht) {
      zug.el.style.left = e.clientX + "px"; zug.el.style.top = e.clientY + "px";
      $("korb").classList.toggle("offen", ueberKorb(e.clientX, e.clientY));
    }
  }
  function ziehEnde(e) {
    if (!zug || e.pointerId !== zug.id) return;
    const el = zug.el, gezogen = zug.zieht;
    window.removeEventListener("pointermove", ziehBewegung);
    window.removeEventListener("pointerup", ziehEnde);
    window.removeEventListener("pointercancel", ziehEnde);
    zug = null;
    $("korb").classList.remove("offen");
    if (gezogen) {
      if (e.type !== "pointercancel" && ueberKorb(e.clientX, e.clientY)) inKorb(el);
      else { setzeAufBaum(el); zaehlerZeigen(true); }   // aus dem Korb gezogen = zurück an den Baum
    } else if (el.dataset.ort === "baum") {
      fliegeInKorb(el);
    } else {
      // Antippen im Korb: Frucht zurück an den Baum
      setzeAufBaum(el);
      zaehlerZeigen(true);
    }
  }
  function ueberKorb(x, y) {
    const r = $("korb").getBoundingClientRect(), rand = 50;
    return x > r.left - rand && x < r.right + rand && y > r.top - rand * 2 && y < r.bottom + rand;
  }
  function fliegeInKorb(el) {
    const von = el.getBoundingClientRect(), ziel = $("korb").getBoundingClientRect();
    el.classList.add("fliegt");
    el.style.width = von.width + "px";
    el.style.left = (von.left + von.width / 2) + "px"; el.style.top = (von.top + von.height / 2) + "px";
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.style.left = (ziel.left + ziel.width / 2) + "px";
        el.style.top = (ziel.top + ziel.height * 0.2) + "px";
      });
    });
    setTimeout(function () { inKorb(el); }, 360);
  }
  function inKorb(el, still) {
    const neu = el.dataset.ort !== "korb";
    el.className = "obst"; el.dataset.ort = "korb";
    el.style.left = ""; el.style.top = ""; el.style.width = ""; el.style.position = "";
    $("korb-inhalt").appendChild(el);
    if (neu && !still) {
      const anzahl = $("korb-inhalt").children.length;
      // Ding wird mit jeder Frucht höher (Datei 1 bis 10), danach zählt Lütfü
      const ding = "zaehl-ding-" + Math.min(anzahl, 10) + ".mp3";
      K.spiele(ding);
      if (anzahl <= 10) setTimeout(function () { K.spiele("stimmen/luetfue-zahl-" + anzahl + ".mp3"); }, 250);
      zaehlerZeigen(true);
    }
  }
  function zaehlerZeigen(pop) {
    const z = $("zaehler"), anzahl = $("korb-inhalt").children.length;
    z.textContent = STUFEN[state.stufe].zaehler && anzahl > 0 ? String(anzahl) : "";
    if (pop) { z.classList.remove("pop"); void z.offsetWidth; z.classList.add("pop"); }
  }

  /* ---------- Prüfen ---------- */
  function pruefen() {
    if (state.gesperrt) return;
    const anzahl = $("korb-inhalt").children.length;
    const n = state.ziel;
    if (anzahl === n) richtig(); else falsch(anzahl, n);
  }
  function richtig() {
    state.gesperrt = true;
    clearTimeout(ziggyTimer); $("ziggy").classList.remove("da");
    const n = state.ziel;
    sage(n === 0 ? K.t("spiele.obstkorb.richtig_null")
      : K.t("spiele.obstkorb.richtig", { zahl: K.t("zahlwoerter")[n] }));
    $("erzaehler").classList.add("huepft");
    $("figur").classList.add("huepft");
    sterne();
    konfetti();
    // Jubel: Tada + Klatschen gleichzeitig, dann Lütfü „Juhu!“ und „Super! Genau …!“
    K.spiele("klatschen.mp3");
    K.spiele("jingle-geschafft.mp3");
    K.spiele("stimmen/luetfue-juhu.mp3")
      .then(function () { return K.spiele("stimmen/luetfue-richtig-" + n + ".mp3"); });
    setTimeout(function () {
      $("erzaehler").classList.remove("huepft");
      $("figur").classList.remove("huepft");
      state.runde++;
      if (state.runde >= RUNDEN) ende(); else neueRunde();
    }, 2800);
  }
  let ziggyTimer = null;
  function falsch(anzahl, n) {
    // Keine Sperre: das Kind kann sofort Obst herausnehmen oder dazulegen
    const fall = anzahl < n ? (anzahl === 0 ? "korb_leer" : "zu_wenig") : (n === 0 ? "zu_viel_null" : "zu_viel");
    sage(K.t("spiele.obstkorb." + fall));
    $("ziggy").classList.add("da");
    $("korb").classList.remove("nein"); void $("korb").offsetWidth; $("korb").classList.add("nein");
    K.spiele("falsch-ups.mp3");   // Ziggys Ankunft ist zu hören
    setTimeout(function () { K.spiele("stimmen/luetfue-" + fall.replace(/_/g, "-") + ".mp3"); }, 1200);
    clearTimeout(ziggyTimer);
    ziggyTimer = setTimeout(function () {
      $("ziggy").classList.remove("da");
      if (!state.gesperrt) zeigeAuftrag();
    }, 2600);
  }
  function konfetti() {
    const box = $("sterne");
    for (let i = 0; i < 90; i++) {
      const k = document.createElement("div");
      k.className = "konfetti";
      k.style.left = (Math.random() * 100) + "%";
      k.style.background = K.ZAHLFARBEN[i % 10];
      k.style.setProperty("--drift", (Math.random() * 160 - 80) + "px");
      k.style.setProperty("--dreh", (Math.random() * 900 - 450) + "deg");
      k.style.animationDuration = (1.6 + Math.random() * 1.2) + "s";
      k.style.animationDelay = (Math.random() * 0.4) + "s";
      if (i % 3 === 0) k.style.borderRadius = "50%";
      box.appendChild(k);
      setTimeout(function () { k.remove(); }, 3400);
    }
  }
  function sterne() {
    const box = $("sterne");
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("div");
      s.className = "stern"; s.innerHTML = STERN_SVG;
      s.style.left = "50%"; s.style.top = "55%";
      const w = (i / 14) * Math.PI * 2;
      s.style.setProperty("--dx", Math.cos(w) * (180 + Math.random() * 120) + "px");
      s.style.setProperty("--dy", Math.sin(w) * (140 + Math.random() * 100) + "px");
      box.appendChild(s);
      setTimeout(function () { s.remove(); }, 1500);
    }
  }

  /* ---------- Start & Ende ---------- */
  // Zahlen-Beutel: jede Zahl der Stufe kommt gleich oft dran, keine Zahl zweimal hintereinander.
  // Schwer: immer mindestens 3 große Zahlen (5–9) und 2 kleine (0–4).
  function bereich(von, bis) { const l = []; for (let i = von; i <= bis; i++) l.push(i); return l; }
  function macheBeutel(stufe) {
    const s = STUFEN[stufe];
    if (stufe === "schwer") {
      return mische(mische(bereich(0, 4)).slice(0, 2).concat(mische(bereich(5, 9)).slice(0, 3)));
    }
    const beutel = [];
    while (beutel.length < RUNDEN) {
      const runde = mische(bereich(s.von, s.bis));
      if (beutel.length && runde[0] === beutel[beutel.length - 1]) runde.push(runde.shift());
      beutel.push.apply(beutel, runde);
    }
    return beutel.slice(0, RUNDEN);
  }
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.letzte = -1;
    state.beutel = macheBeutel(stufe);
    zeige("spiel");
    neueRunde();
  }
  function ende() {
    zeige("ende");
    const box = $("ende-sterne"); box.innerHTML = "";
    for (let i = 0; i < RUNDEN; i++) {
      const d = document.createElement("span"); d.innerHTML = STERN_SVG;
      d.firstChild.style.animationDelay = (i * 0.15) + "s";
      box.appendChild(d.firstChild);
    }
    K.spiele("jingle-geschafft.mp3");
    K.spiele("klatschen.mp3");
  }

  // Eigenes Baumbild (bilder/obst/baum.png) ersetzt den gezeichneten Baum, wenn vorhanden
  (function () {
    const img = new Image();
    img.onload = function () {
      img.className = "baum-bild"; img.alt = ""; img.draggable = false;
      const svg = document.querySelector("svg.baum-bild");
      svg.replaceWith(img);
    };
    img.src = "../bilder/obst/baum.png";
  })();

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "../index.html" });
    // Im Spiel führt „Zurück“ zur Stufenwahl, erst dort zur Startseite
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); state.gesperrt = true; zeige("start"); }
    });
    K.vorladen(["zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "zaehl-ding-3.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("fertig").addEventListener("click", pruefen);
    $("sprechblase").addEventListener("click", stimmeAuftrag);
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", function () { zeige("start"); });
  });
})();
