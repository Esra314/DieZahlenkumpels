/* Spiel: Gerade oder Ungerade?
   Eine Zahl kommt zum Tanzfest. Können alle ihre Punkte zu zweit tanzen? Dann ist sie gerade.
   Bleibt ein Punkt allein, ist sie ungerade. Das Kind schickt die Zahl auf die richtige
   Tanzfläche (antippen oder ziehen).
   Leicht 0–9: die Schuhe verraten es. Mittel 10–20: die Schuhe der letzten Ziffer zählen.
   Schwer 21–99: die Schuhe stecken im Schuhkarton und kommen erst nach der Antwort heraus.
   Mathe-Regel: istGerade(state.zahl) bestimmt alles, das Punktfeld hat immer genau state.zahl Punkte.
   Stimme: nur Lucas' eigene Aufnahmen, nie die Browserstimme. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 8;                       // immer 4 gerade und 4 ungerade
  const STUFEN = {
    leicht: { von: 0, bis: 9 },
    mittel: { von: 10, bis: 20 },
    schwer: { von: 21, bis: 99, karton: true }
  };
  const state = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], zahl: 0, gesperrt: true };

  function istGerade(n) { return n % 2 === 0; }
  function team(n) { return istGerade(n) ? "gerade" : "ungerade"; }

  /* Jeder Ablauf merkt sich seine Nummer; beginnt ein neuer, bleibt der alte bei der nächsten Pause stehen. */
  let ablauf = 0;
  function neuerAblauf() {
    const nr = ++ablauf;
    function weiter(versprechen) {
      return new Promise(function (r) { versprechen.then(function (w) { if (nr === ablauf) r(w); }); });
    }
    return {
      pause: function (ms) { return weiter(new Promise(function (r) { setTimeout(r, ms); })); },
      // Spricht den Satz nur, wenn es alle Teile als Aufnahme gibt. Dauert mindestens ms, höchstens 5 Sekunden.
      sag: function (namen, ms) {
        const dateien = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
        const stimme = K.hatStimme(dateien) ? K.sprich("", dateien) : Promise.resolve();
        const hoechstens = new Promise(function (r) { setTimeout(r, 5000); });
        return weiter(Promise.all([Promise.race([stimme, hoechstens]), new Promise(function (r) { setTimeout(r, ms || 0); })]));
      }
    };
  }
  function kannSagen(namen) { return K.hatStimme(namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; })); }

  /* ---------- Aufgaben ---------- */
  function macheAufgaben(stufe) {
    const s = STUFEN[stufe], topf = { gerade: [], ungerade: [] };
    for (let n = s.von; n <= s.bis; n++) topf[team(n)].push(n);
    const halb = RUNDEN / 2;
    function waehle(liste) {
      S.mische(liste);
      if (stufe !== "schwer") return liste.slice(0, halb);
      // Bei der Hälfte passt die erste Ziffer nicht zur Lösung: nur die letzte Ziffer zählt
      const falle = liste.filter(function (n) { return istGerade(Math.floor(n / 10)) !== istGerade(n); });
      const rest = liste.filter(function (n) { return falle.indexOf(n) < 0; });
      return falle.slice(0, 2).concat(rest.slice(0, 2));
    }
    const wahl = waehle(topf.gerade).concat(waehle(topf.ungerade));
    // Nie mehr als zweimal dieselbe Antwort hintereinander
    do { S.mische(wahl); } while (wahl.some(function (n, i) { return i > 1 && team(n) === team(wahl[i - 1]) && team(n) === team(wahl[i - 2]); }));
    return wahl;
  }

  /* ---------- Bilder ---------- */
  function wort(n) { const w = K.t("zahlwoerter")[n]; return w.charAt(0).toUpperCase() + w.slice(1); }
  function zahlBild(n, box) { S.zahlBild(n, box); box.setAttribute("aria-label", wort(n)); }
  function blase(schluessel, werte) { $("auftrag-text").textContent = K.t("spiele.gerade." + schluessel, werte); }

  // Punkte in Zehnerblöcken (5 Paare), der Rest einzeln. Zehner und Einer haben die Farbe ihrer Figur.
  function bauePunkte(n) {
    const feld = $("punkte"), zehner = Math.floor(n / 10), einer = n % 10;
    feld.innerHTML = "";
    function block(anzahl, farbe) {
      const b = document.createElement("span"); b.className = "block";
      for (let i = 0; i < anzahl; i += 2) {
        const paar = document.createElement("span"); paar.className = "paar";
        const zwei = i + 1 < anzahl;
        if (!zwei) paar.classList.add("allein");
        for (let k = 0; k < (zwei ? 2 : 1); k++) {
          const p = document.createElement("i"); p.className = "punkt"; p.style.background = farbe;
          p.style.setProperty("--x", S.zufall(-70, 70) + "%"); p.style.setProperty("--y", S.zufall(-45, 45) + "%");
          paar.appendChild(p);
        }
        b.appendChild(paar);
      }
      feld.appendChild(b);
    }
    for (let z = 0; z < zehner; z++) block(10, K.ZAHLFARBEN[zehner]);
    if (einer) block(einer, K.ZAHLFARBEN[einer]);
    feld.setAttribute("aria-label", K.t("spiele.gerade.paare"));
    passePunkteEin();
  }
  // Die Punkte so groß wie möglich, aber immer ganz im Feld (auch wenn sie noch durcheinander sind)
  function passePunkteEin() {
    const feld = $("punkte"), bloecke = Array.from(feld.children);
    if (!bloecke.length) return;
    const hoch = feld.clientHeight, breit = feld.clientWidth;
    for (let p = Math.min(46, Math.floor(hoch / 3)); p >= 5; p--) {
      feld.style.setProperty("--p", p + "px");
      const r = bloecke.map(function (b) { return { l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, o: b.offsetTop, u: b.offsetTop + b.offsetHeight }; });
      const h = Math.max.apply(null, r.map(function (x) { return x.u; })) - Math.min.apply(null, r.map(function (x) { return x.o; }));
      const w = Math.max.apply(null, r.map(function (x) { return x.r; })) - Math.min.apply(null, r.map(function (x) { return x.l; }));
      if (h + p * 0.6 <= hoch && w + p * 1.2 <= breit) return;
    }
  }
  // Die Punkte finden sich zu zweit, einer nach dem anderen
  async function paare(a) {
    const feld = $("punkte"), alle = Array.from(feld.querySelectorAll(".paar"));
    const offen = alle.filter(function (p) { return !p.classList.contains("zusammen"); });
    if (offen.length) K.spiele("huepf.mp3");
    for (let i = 0; i < offen.length; i++) {
      offen[i].classList.add("zusammen");
      await a.pause(alle.length > 10 ? 30 : 170);
    }
    alle.forEach(function (p) { p.classList.remove("tanzt"); void p.offsetWidth; p.classList.add("tanzt"); });
    await a.pause(350);
  }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    const a = neuerAblauf(), n = state.zahl = state.aufgaben[state.runde], z = $("zahl");
    state.gesperrt = true;
    ziggyWeg();
    blase("frage");
    zahlBild(n, z);
    bauePunkte(n);
    $("karton").className = "karton" + (STUFEN[state.stufe].karton ? " zu" : "");
    $("karton").style.setProperty("--b", n > 9 ? 1.5 : 1);
    z.classList.remove("weg", "nein", "kommt", "zeigt"); z.style.transform = ""; void z.offsetWidth; z.classList.add("kommt");
    K.spiele("huepf.mp3");
    await a.pause(600);
    state.gesperrt = false;
    frage(a);
  }
  async function frage(a) {
    blase("frage");
    if (kannSagen(["zahl-" + state.zahl])) await a.sag(["zahl-" + state.zahl], 700);
    ["gerade", "ungerade"].forEach(function (t, i) {
      const el = $("team-" + t); el.classList.remove("ruft"); void el.offsetWidth;
      el.style.setProperty("--warte", (i * 0.45) + "s"); el.classList.add("ruft");
    });
    await a.sag(["gerade-oder-ungerade"]);
  }
  function hilfe() {
    if (state.gesperrt) return;
    const a = neuerAblauf();
    paare(a).then(function () { zeigeSatz(state.zahl); });
  }
  // Was man an den Punkten sieht, ohne die Lösung zu nennen
  function zeigeSatz(n) { blase(n === 0 ? "keiner" : istGerade(n) ? "alle_zu_zweit" : "einer_allein"); }

  function antwort(t) {
    if (state.gesperrt) return;
    state.gesperrt = true;
    if (t === team(state.zahl)) richtig(t); else falsch(t);
  }

  async function richtig(t) {
    const a = neuerAblauf(), n = state.zahl, z = $("zahl"), buehne = $("team-" + t);
    ziggyWeg();
    $("karton").classList.add("auf");      // jetzt sieht man die Schuhe
    z.classList.add("zeigt");              // die letzte Figur hüpft: ihre Schuhe zählen
    K.spiele("klatschen.mp3");
    $("erzaehler").classList.add("huepft");
    // „Vier ist gerade!“, sobald es die Aufnahme gibt, sonst „Ja, richtig!“
    // Ab 11 gibt es (noch) kein „wort-“: dann die einzeln gesprochene Zahl nehmen
    const satz = [(kannSagen(["wort-" + n]) ? "wort-" : "zahl-") + n, "ist", t], ganz = kannSagen(satz), lob = state.runde % 2 ? "juhu" : "ja_richtig";
    blase("ist_" + t, { zahl: wort(n) });
    if (!ganz) $("auftrag-text").textContent = K.t("spiele.gerade." + lob) + " " + $("auftrag-text").textContent;
    const stimme = a.sag(ganz ? satz : [lob.replace("_", "-")], 1500);
    await paare(a);
    await stimme;
    // Die Zahl läuft auf ihre Tanzfläche
    const platz = document.createElement("span"); platz.className = "tanzt-mit"; platz.setAttribute("role", "img");
    zahlBild(n, platz); platz.style.visibility = "hidden";
    buehne.querySelector(".taenzer").appendChild(platz);
    const von = z.getBoundingClientRect(), nach = platz.getBoundingClientRect();
    const l = document.createElement("div"); l.className = "laeufer"; zahlBild(n, l);
    function setze(r) { l.style.left = r.left + "px"; l.style.top = r.top + "px"; l.style.width = r.width + "px"; l.style.height = r.height + "px"; }
    setze(von); $("spiel").appendChild(l);
    z.classList.add("weg");
    void l.offsetWidth; setze(nach);
    setTimeout(function () { l.remove(); platz.style.visibility = ""; }, 720);
    await a.pause(720);
    buehne.classList.add("licht");
    K.spiele("zaehl-ding-" + (state.runde + 1) + ".mp3");
    S.sterne();
    $("erzaehler").classList.remove("huepft");
    await a.pause(1000);
    buehne.classList.remove("licht");
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }

  let ziggyZeit = null;
  function ziggyWeg() { clearTimeout(ziggyZeit); $("ziggy").classList.remove("da"); }
  async function falsch(t) {
    const a = neuerAblauf(), z = $("zahl");
    state.fehler++;
    z.classList.remove("kommt"); z.classList.add("nein");
    $("ziggy").classList.toggle("rechts", t === "ungerade");
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3");
    clearTimeout(ziggyZeit); ziggyZeit = setTimeout(ziggyWeg, 1700);
    blase("nochmal");
    await a.pause(700);
    z.classList.remove("nein");
    await a.sag(["nochmal"], 700);
    state.gesperrt = false;
    await paare(a);                        // die Punkte zeigen, warum
    zeigeSatz(state.zahl);
  }

  /* ---------- Ziehen ---------- */
  function ziehbar(z) {
    let start = null;
    function ueber(e) {
      return ["gerade", "ungerade"].find(function (t) {
        const r = $("team-" + t).getBoundingClientRect();
        return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      });
    }
    function markiere(t) { ["gerade", "ungerade"].forEach(function (x) { $("team-" + x).classList.toggle("nah", x === t); }); }
    z.addEventListener("pointerdown", function (e) {
      if (state.gesperrt || start) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      z.classList.remove("kommt"); z.classList.add("zieht");
      try { z.setPointerCapture(e.pointerId); } catch (f) {}
    });
    z.addEventListener("pointermove", function (e) {
      if (!start || e.pointerId !== start.id) return;
      z.style.transform = "translate(" + (e.clientX - start.x) + "px," + (e.clientY - start.y) + "px)";
      markiere(ueber(e));
    });
    function los(e) {
      if (!start || e.pointerId !== start.id) return;
      start = null; markiere(null);
      const t = e.type === "pointerup" ? ueber(e) : null;
      z.classList.remove("zieht"); z.style.transform = "";
      if (t) antwort(t);
    }
    z.addEventListener("pointerup", los);
    z.addEventListener("pointercancel", los);
  }

  /* ---------- Start & Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(stufe);
    document.querySelectorAll(".taenzer").forEach(function (b) { b.innerHTML = ""; });
    document.querySelectorAll(".team").forEach(function (b) { b.classList.remove("licht"); });
    $("erzaehler").classList.remove("huepft");
    S.zeige("spiel");
    neueRunde();
  }
  // Tanzparty: alle Zahlen tanzen in ihrem Team
  async function ende() {
    const a = neuerAblauf();
    ["gerade", "ungerade"].forEach(function (t) {
      const box = $("party-" + t); box.innerHTML = "";
      state.aufgaben.filter(function (n) { return team(n) === t; }).forEach(function (n) {
        const f = document.createElement("span"); f.className = "tanzt-mit"; f.setAttribute("role", "img");
        zahlBild(n, f); box.appendChild(f);
      });
    });
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler);
    S.speichereSterne("gerade", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("gerade");
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    await a.pause(1500);
    a.sag(["schritt-fuer-schritt"]);
  }
  function zurStufenwahl() {
    neuerAblauf(); state.gesperrt = true; ziggyWeg();
    $("erzaehler").classList.remove("huepft");
    S.zeige("start");
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); zurStufenwahl(); }
    });
    K.vorladen(["huepf.mp3", "falsch-ups.mp3", "klatschen.mp3"]);
    S.zeigeStufenSterne("gerade");
    const lampions = document.querySelector(".lampions");
    for (let i = 0; i < 16; i++) { const l = document.createElement("i"); l.style.background = K.ZAHLFARBEN[i % 10]; lampions.appendChild(l); }
    document.querySelectorAll(".stufe").forEach(function (b) {
      b.addEventListener("click", function () { starte(b.dataset.stufe); });
    });
    ["gerade", "ungerade"].forEach(function (t) { $("team-" + t).addEventListener("click", function () { antwort(t); }); });
    ziehbar($("zahl"));
    window.addEventListener("resize", passePunkteEin);
    $("punkte").addEventListener("click", hilfe);
    $("sprechblase").addEventListener("click", function () { if (!state.gesperrt) frage(neuerAblauf()); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", zurStufenwahl);
  });

  // Nur für Tests
  window.__gerade = { macheAufgaben: macheAufgaben, istGerade: istGerade, state: state };
})();
