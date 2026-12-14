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

  const S = window.Spiel;
  const OBST_SVG = S.OBST_SVG, STERN_SVG = S.STERN_SVG, obstBild = S.obstBild;
  const mische = S.mische, zeige = S.zeige, konfetti = S.konfetti, sterne = S.sterne;

  /* ---------- Zustand ---------- */
  const state = { stufe: "leicht", runde: 0, ziel: 1, obst: "apfel", gesperrt: false, letzte: -1 };

  /* ---------- Auftrag-Text: immer aus derselben Zahl state.ziel ---------- */
  function auftragsText(n, obst) {
    const name = K.t("obst." + obst);
    if (n === 0) return K.t("spiele.obstkorb.auftrag_null", { obst: name.viele });
    const anzahl = n === 1 ? name.einer : K.t("zahlwoerter")[n] + " " + name.viele;
    return K.t("spiele.obstkorb.auftrag", { zahl: K.t("zahlnamen")[n], anzahl: anzahl });
  }
  // Alle Sätze spricht Lütfü. Die Zahlen sind nur zu sehen.
  function stimmeAuftrag() { K.sprich(auftragsText(state.ziel, state.obst), ["stimmen/luetfue-obst-" + state.ziel + ".mp3"]); }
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
      if (anzahl <= 10) setTimeout(function () { const w = K.t("zahlwoerter")[anzahl]; K.sprich(w.charAt(0).toUpperCase() + w.slice(1) + "!", ["stimmen/luetfue-zahl-" + anzahl + ".mp3"]); }, 250);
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
    K.sprich(K.t("spiele.obstkorb.juhu") + " " + $("auftrag-text").textContent, ["stimmen/luetfue-juhu.mp3", "stimmen/luetfue-richtig-" + n + ".mp3"]);
    setTimeout(function () {
      $("erzaehler").classList.remove("huepft");
      $("figur").classList.remove("huepft");
      state.runde++;
      if (state.runde >= RUNDEN) ende(); else neueRunde();
    }, 2800);
  }
  let ziggyTimer = null;
  function falsch(anzahl, n) {
    state.fehler++;
    // Keine Sperre: das Kind kann sofort Obst herausnehmen oder dazulegen
    const fall = anzahl < n ? (anzahl === 0 ? "korb_leer" : "zu_wenig") : (n === 0 ? "zu_viel_null" : "zu_viel");
    sage(K.t("spiele.obstkorb." + fall));
    $("ziggy").classList.add("da");
    $("korb").classList.remove("nein"); void $("korb").offsetWidth; $("korb").classList.add("nein");
    K.spiele("falsch-ups.mp3");   // Ziggys Ankunft ist zu hören
    setTimeout(function () { K.sprich(K.t("spiele.obstkorb." + fall), ["stimmen/luetfue-" + fall.replace(/_/g, "-") + ".mp3"]); }, 1200);
    clearTimeout(ziggyTimer);
    ziggyTimer = setTimeout(function () {
      $("ziggy").classList.remove("da");
      if (!state.gesperrt) zeigeAuftrag();
    }, 2600);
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
    state.stufe = stufe; state.runde = 0; state.letzte = -1; state.fehler = 0;
    state.beutel = macheBeutel(stufe);
    zeige("spiel");
    neueRunde();
  }
  function ende() {
    zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("obstkorb", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("obstkorb");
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
    K.baueLeiste({ zurueck: "index.html" });
    // Im Spiel führt „Zurück“ zur Stufenwahl, erst dort zur Startseite
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); state.gesperrt = true; zeige("start"); }
    });
    K.vorladen(["zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "zaehl-ding-3.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    S.zeigeStufenSterne("obstkorb");
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    $("fertig").addEventListener("click", pruefen);
    $("sprechblase").addEventListener("click", stimmeAuftrag);
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", function () { zeige("start"); });
  });
})();
