/* Spiel: Brunos Waage
   Bruno belädt die Waage und meint „Ach, passt schon!“, dabei ist sie schief. Das Kind macht sie gerade.
   Das Gleichheitszeichen heißt hier: Beide Seiten sind gleich schwer (7 = 3 + ?).
   Leicht (Vorschule): schwerer, leichter, gleich · Mittel (1. Klasse): Zahlen zerlegen ·
   Schwer (2. Klasse): 4 · 3 = 6 + ? · Profi (3. Klasse): mit Gramm und Kilogramm wiegen.
   Mathe-Regel: Figuren, Rechnung, Streifen und Neigung kommen immer aus denselben Listen
   (state.links, state.rechts). Bei einer falschen Wahl steht das wahre Zeichen da (7 > 3 + 2), nie „=“.
   Stimmen-Regel: Es spricht nur Lucas und nur mit seinen Aufnahmen (keine Browserstimme). */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = { leicht: 5, mittel: 6, schwer: 6, profi: 6 };
  const GEWICHTE = [1000, 1000, 500, 200, 200, 100, 50];
  /* Ein Teil liegt auf der Waage: { n, mal } wiegt n · mal.
     frei: Platz für das Kind (n ist null, solange er leer ist) · ware: ein Gegenstand mit Preisschild in Gramm ·
     stein: ein Gewicht, das das Kind aufgelegt hat · obst: eine Frucht (wiegt 1) */
  const state = { stufe: "leicht", runde: 0, fehler: 0, fehlerRunde: false, aufgaben: [], links: [], rechts: [], karten: [], phase: "aus", lauf: 0 };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }
  function wert(liste) { return liste.reduce(function (s, p) { return s + (p.n || 0) * (p.mal || 1); }, 0); }
  function voll() { return state.rechts.every(function (p) { return p.n; }); }
  function unterschied() { return wert(state.rechts) - wert(state.links); }   // > 0: rechts ist schwerer
  function istVorschule() { return state.stufe === "leicht"; }
  function istGramm() { return state.stufe === "profi"; }
  function freiesWiegen() { return !!state.aufgabe.wiegen; }

  /* ---------- Aufgaben ---------- */
  function zufallAus(liste) { return liste[S.zufall(0, liste.length - 1)]; }
  // Karten: die Lösung, der typische Fehler und Nachbarzahlen, alle verschieden
  function macheKarten(loesung, typisch, nah, max, wieViele) {
    const karten = [loesung];
    [typisch].concat(S.mische(nah.slice())).forEach(function (n) {
      if (karten.length < (wieViele || 4) && n >= 1 && n <= max && karten.indexOf(n) < 0) karten.push(n);
    });
    return S.mische(karten);
  }
  function nachbarn(n) { return [n - 1, n + 1, n - 2, n + 2, n + 3]; }
  // n = a + ? : Der Platz steht mal hinten, mal vorn
  function mitPlatz(a) { return Math.random() < .5 ? [{ n: a }, { frei: true }] : [{ frei: true }, { n: a }]; }

  function vorschule() {
    const a = S.zufall(3, 4), b = S.zufall(4, 6), g = S.zufall(3, 6), r = S.zufall(3, 6), z = S.zufall(8, 10);
    const mitte = S.mische([[b, b - S.zufall(1, 3)], [g, g], [r, r + S.zufall(1, 3)]]);
    return [[a, a - S.zufall(1, 2)]].concat(mitte, [[z, z - S.zufall(1, 3)]]).map(function (m) {
      return { obst: zufallAus(["apfel", "birne", "orange", "pflaume", "erdbeere", "kirsche"]), l: m[0], r: m[1] };
    });
  }
  function zerlegen(n) {
    const a = S.zufall(1, n - 1), x = n - a;
    return { links: [{ n: n }], rechts: mitPlatz(a), karten: macheKarten(x, n + a, nachbarn(x), 20) };
  }
  function summeGleichSumme() {
    const s = S.zufall(6, 10), a = S.zufall(1, s - 1), b = s - a;
    const c = zufallAus([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x < s && x !== a && x !== b; })), x = s - c;
    // Typischer Fehler: hinter „=“ das Ergebnis hinschreiben
    return { links: [{ n: a }, { n: b }], rechts: mitPlatz(c), karten: macheKarten(x, s, nachbarn(x), 20) };
  }
  function zweiPlaetze() {
    const n = S.zufall(6, 10), paare = [];
    for (let a = 1; a < n - a; a++) paare.push([a, n - a]);
    const p = zufallAus(paare);
    const andere = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (x) { return x < n && p.indexOf(x) < 0; })).slice(0, 3);
    return { links: [{ n: n }], rechts: [{ frei: true }, { frei: true }], karten: S.mische(p.concat(andere)) };
  }
  function ersteKlasse() {
    const n = S.mische([5, 6, 7, 8, 9, 10]), x = S.zufall(1, 9);
    const teen = { links: [{ n: 10 + x }], rechts: mitPlatz(10), karten: macheKarten(x, 10 + x, nachbarn(x), 20) };
    return [zerlegen(n[0]), zerlegen(n[1]), zweiPlaetze(), summeGleichSumme(), summeGleichSumme(), teen];
  }
  function malGleichPlus() {
    const alle = [];
    for (let a = 2; a <= 5; a++) for (let b = 2; b <= 6; b++) if (a * b <= 20) alle.push([a, b]);
    const m = zufallAus(alle), p = m[0] * m[1], x = S.zufall(2, Math.min(9, p - 1));
    return { links: [{ n: m[1], mal: m[0] }], rechts: mitPlatz(p - x), karten: macheKarten(x, p, nachbarn(x), 20) };
  }
  function malGleichMal(tauschen) {
    let m;                                     // [a, b, c, x]: a · b = c · x
    if (tauschen) { const f = S.mische([2, 3, 4, 5]); m = [f[0], f[1], f[1], f[0]]; }
    else m = zufallAus([[2, 6, 3, 4], [2, 6, 4, 3], [4, 3, 2, 6], [3, 4, 2, 6], [2, 8, 4, 4], [4, 4, 2, 8], [2, 9, 3, 6], [3, 6, 2, 9], [3, 8, 4, 6], [4, 6, 3, 8]]);
    // Typischer Fehler: gleich viele Figuren statt gleich schwer
    return { links: [{ n: m[1], mal: m[0] }], rechts: [{ frei: true, mal: m[2] }], karten: macheKarten(m[3], m[1], nachbarn(m[3]), 9) };
  }
  function bisHundert(ueberZehner) {
    let a, x;
    if (ueberZehner) { const e = S.zufall(5, 9); a = S.zufall(2, 8) * 10 + e; x = S.zufall(11 - e, 9); }
    else { x = S.zufall(1, 4) * 10 + zufallAus([0, 5]); a = S.zufall(1, 5) * 10; }
    const nah = ueberZehner ? [x - 1, x + 1, x + 2] : [x - 10, x + 5, x - 5];
    return { links: [{ n: a + x }], rechts: mitPlatz(a), karten: macheKarten(x, x + 10, nah, 99) };
  }
  function zweiteKlasse() {
    return [malGleichPlus(), malGleichMal(true), malGleichPlus(), malGleichMal(false), bisHundert(false), bisHundert(true)];
  }
  function dritteKlasse() {
    function wiege(ware, gramm, kilo) {
      return { wiegen: true, links: [{ ware: ware, n: gramm }], rechts: [], karten: GEWICHTE.filter(function (g) { return kilo || g < 1000; }) };
    }
    const butter = zufallAus([150, 200, 250]), x = S.zufall(6, 12) * 50;
    return [
      wiege("kaese", zufallAus([250, 300, 350, 450])),
      wiege("brot", zufallAus([550, 650, 750, 850])),
      wiege("mehl", 1000),                     // 1 kg = 1000 g: es gibt nur Gramm-Gewichte
      { links: [{ ware: "brot", n: butter + x }], rechts: [{ ware: "butter", n: butter }, { frei: true, stein: true }],
        karten: macheKarten(x, x + 2 * butter > 1000 ? x + 100 : x + 2 * butter, [x - 50, x + 50, x - 100, x + 150], 950) },
      wiege("melone", zufallAus([1200, 1350, 1400, 1650, 1700]), true),
      wiege("kuerbis", zufallAus([2150, 2300, 2400, 2550, 2750]), true)
    ];
  }
  function macheAufgaben(stufe) {
    return { leicht: vorschule, mittel: ersteKlasse, schwer: zweiteKlasse, profi: dritteKlasse }[stufe]();
  }

  /* ---------- Texte und Stimme ---------- */
  function txt(k, w) { return K.t("spiele.waage." + k, w); }
  function Wort(n) { const w = K.t("zahlwoerter")[n]; return w ? w.charAt(0).toUpperCase() + w.slice(1) : String(n); }
  function sprich(text, namen) {
    const d = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function blase(text) { $("auftrag-text").textContent = text; }
  function sageZahl(n) { return n >= 1 && n <= 10 ? sprich(Wort(n) + "!", ["zahl-" + n]) : Promise.resolve(); }
  function gramm(g) {
    const kg = Math.floor(g / 1000), rest = g % 1000;
    return [kg ? kg + " kg" : "", rest || !kg ? rest + " g" : ""].filter(Boolean).join(" ");
  }
  function teilText(p) {
    const n = !p.n ? "?" : istGramm() ? gramm(p.n) : String(p.n);
    return p.mal ? p.mal + " · " + n : n;
  }
  function seitenText(liste) { return liste.length ? liste.map(teilText).join(" + ") : "?"; }
  function zeichen() { const d = unterschied(); return d === 0 ? "=" : d < 0 ? ">" : "<"; }
  // „sieben“, „drei plus vier“: nur, wenn alle Zahlen als Wort aufgenommen sind
  function worte(liste) {
    const w = [];
    for (const p of liste) {
      if (p.mal || istGramm() || !p.n || p.n > 10) return null;
      if (w.length) w.push("plus");
      w.push("wort-" + p.n);
    }
    return w;
  }
  function frageText() { return txt(state.phase === "raten" ? "frage_schwerer" : freiesWiegen() ? "frage_wiegen" : "frage"); }
  function sprichFrage() {
    const name = state.phase === "raten" ? "welche-seite-ist-schwerer" : "mach-die-waage-gerade";
    if (K.hatStimme("stimmen/lucas-" + name + ".mp3")) return sprich(frageText(), [name]);
    // Solange der Satz nicht aufgenommen ist, liest Lucas vor, was Bruno aufgelegt hat
    const w = istVorschule() ? null : worte(state.links);
    return w ? sprich(frageText(), w) : Promise.resolve();
  }

  /* ---------- Waage: kippt mit Schwung und pendelt sich ein ---------- */
  const pendel = { x: 0, v: 0, ziel: 0, an: false, zuletzt: 0 };
  const ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function zeichnePendel() {
    const w = $("waage"), hub = $("hub").offsetHeight, halb = w.clientWidth * .27;
    w.style.setProperty("--w", pendel.x.toFixed(4));
    w.style.setProperty("--winkel", (Math.asin(Math.max(-1, Math.min(1, pendel.x * hub / halb))) * 180 / Math.PI).toFixed(3) + "deg");
  }
  function schwinge(jetzt) {
    const dt = Math.min(.032, (jetzt - pendel.zuletzt) / 1000 || .016); pendel.zuletzt = jetzt;
    pendel.v += (-70 * (pendel.x - pendel.ziel) - 5.5 * pendel.v) * dt;
    pendel.x += pendel.v * dt;
    if (Math.abs(pendel.x) > 1.15) { pendel.x = Math.sign(pendel.x) * 1.15; pendel.v *= -.3; }
    if (Math.abs(pendel.v) < .004 && Math.abs(pendel.x - pendel.ziel) < .002) { pendel.x = pendel.ziel; pendel.v = 0; pendel.an = false; }
    zeichnePendel();
    if (pendel.an) requestAnimationFrame(schwinge);
  }
  // Kleiner Unterschied: leicht schief. Großer Unterschied: ganz schief. Nur bei „gleich“ steht sie gerade.
  function neigung() {
    const d = unterschied(), max = Math.max(wert(state.links), wert(state.rechts));
    return d ? Math.sign(d) * (.3 + .7 * Math.min(1, Math.abs(d) / max / .6)) : 0;
  }
  function kippe(sofort) {
    const ziel = state.geklemmt ? 0 : neigung();
    if (Math.abs(ziel - pendel.ziel) > .15 && !sofort) K.spiele("waage-knarz.mp3");
    pendel.ziel = ziel;
    if (sofort || ruhig) { pendel.x = ziel; pendel.v = 0; pendel.an = false; zeichnePendel(); return; }
    if (!pendel.an) { pendel.an = true; pendel.zuletzt = performance.now(); requestAnimationFrame(schwinge); }
  }

  /* ---------- Was auf der Waage liegt ---------- */
  const WAREN = {
    kaese: '<path d="M6 62 L70 18 C88 24 95 42 95 62 V88 H6Z" fill="#ffd34d"/><path d="M6 62 H95" fill="none"/><circle cx="32" cy="75" r="6" fill="#e9a92c"/><circle cx="66" cy="77" r="7" fill="#e9a92c"/><circle cx="66" cy="44" r="6" fill="#e9a92c"/>',
    brot: '<path d="M8 90 V52 C-2 34 14 20 50 20 C86 20 102 34 92 52 V90Z" fill="#d78d45"/><path d="M28 34 L36 48 M48 30 L56 46 M68 32 L76 46" fill="none" stroke="#8f5423"/>',
    mehl: '<path d="M22 22 L16 92 H84 L78 22Z" fill="#fff8e8"/><path d="M22 22 L28 8 H72 L78 22Z" fill="#ead9b4"/><path d="M50 82 V44 M50 56 L38 46 M50 56 L62 46 M50 70 L38 60 M50 70 L62 60" fill="none" stroke="#d99a2b" stroke-linecap="round"/>',
    butter: '<path d="M6 56 L22 40 H94 L80 56Z" fill="#fff0a6"/><path d="M6 56 H80 V90 H6Z" fill="#ffe06a"/><path d="M80 56 L94 40 V74 L80 90Z" fill="#eec23f"/>',
    melone: '<ellipse cx="50" cy="56" rx="45" ry="36" fill="#58b84a"/><path d="M50 20 C38 36 38 76 50 92 M27 26 C14 42 14 70 27 86 M73 26 C86 42 86 70 73 86" fill="none" stroke="#2f7f33" stroke-width="7"/><path d="M50 20 C50 12 56 8 62 8" fill="none" stroke-linecap="round"/>',
    kuerbis: '<path d="M50 26 C10 14 2 40 6 62 C10 88 30 94 50 92 C70 94 90 88 94 62 C98 40 90 14 50 26Z" fill="#f28a2a"/><path d="M50 26 C36 40 36 78 50 92 M50 26 C64 40 64 78 50 92 M28 24 C16 42 18 74 30 90 M72 24 C84 42 82 74 70 90" fill="none" stroke="#c3621a"/><path d="M45 26 C46 16 42 10 38 6 L52 4 C54 12 54 18 56 26Z" fill="#5fae45"/>'
  };
  function wareBild(name) {
    return '<svg viewBox="0 0 100 100" stroke="#222" stroke-width="5" stroke-linejoin="round" aria-hidden="true">' + WAREN[name] + "</svg>";
  }
  function neu(cls, tag) { const e = document.createElement(tag || "div"); e.className = cls; return e; }
  function figur(n) {
    const f = neu("figur"); S.zahlBild(n, f);
    f.setAttribute("role", "img"); f.setAttribute("aria-label", Wort(n));
    return f;
  }
  // Gewicht aus Eisen: die Zahl steht als Figuren darauf, dahinter g oder kg
  function gewicht(g) {
    const kg = g % 1000 === 0, w = neu("gewicht" + (kg ? " kilo" : "")), k = neu("koerper"), z = neu("ziffern"), e = neu("einheit", "span");
    S.zahlBild(kg ? g / 1000 : g, z); e.textContent = kg ? "kg" : "g";
    k.append(z, e); w.append(neu("griff"), k);
    w.setAttribute("role", "img"); w.setAttribute("aria-label", gramm(g));
    return w;
  }
  function legeBild(p, n) {
    if (p.obst) { const f = neu("frucht"); f.appendChild(S.obstBild(p.obst)); return f; }
    if (p.ware) {
      const w = neu("ware"); w.innerHTML = wareBild(p.ware);
      const s = neu("schild", "span"); s.textContent = gramm(p.n); w.appendChild(s); return w;
    }
    return p.stein ? gewicht(n) : figur(n);
  }
  function breite(p) {                          // Breite im Verhältnis zur Höhe
    if (p.obst) return 1;
    if (p.ware) return 1.05;
    if (p.stein) return 1.31;
    const z = String(p.n || state.loesungsZiffern).length;
    return z === 1 ? .97 : z * .9;
  }
  // Größte Höhe, bei der alles auf den Teller passt (mehrere Reihen erlaubt)
  function passe(seite) {
    const last = $("last-" + seite), liste = state[seite];
    const W = last.clientWidth - 4, H = last.clientHeight;
    let h;
    if (istVorschule()) h = Math.min(W / 5, H / 2);           // immer Reihen zu fünf, alle Früchte gleich groß
    else {
      const b = [];
      liste.forEach(function (p) { for (let i = 0; i < (p.mal || 1); i++) b.push(breite(p)); });
      for (h = Math.min(H, W * .62); h > 20; h -= 2) {
        let reihen = 1, x = 0;
        b.forEach(function (w) { if (x + w * h > W) { reihen++; x = 0; } x += w * h; });
        if (reihen * h <= H && Math.max.apply(null, b.concat(0)) * h <= W) break;
      }
    }
    last.style.setProperty("--fh", Math.floor(h) + "px");
  }
  function baueTeil(p) {
    const box = neu("teil"); p.box = box;
    for (let i = 0; i < (p.mal || 1); i++) {
      if (p.n) box.appendChild(legeBild(p, p.n));
      else { const l = neu("platz" + (p.stein ? " breit" : "")); l.textContent = "?"; l.style.setProperty("--b", breite(p)); box.appendChild(l); }
    }
    box.classList.toggle("vom-kind", !!(p.frei || p.karte));
    if (p.frei || p.karte) box.addEventListener("click", function () { nimmWeg(p); });
    if (p.obst && state.rechts.indexOf(p) >= 0) box.addEventListener("click", function () { nimmObst(p); });
    return box;
  }
  function zeichneSeite(seite) {
    const last = $("last-" + seite); last.innerHTML = "";
    state[seite].forEach(function (p) { last.appendChild(baueTeil(p)); });
    passe(seite);
  }
  function plumps(p) {
    if (p.box.animate && !ruhig) p.box.animate([{ transform: "translateY(-14vh)" }, { transform: "translateY(0) scale(1.08,.9)", offset: .7 }, { transform: "none" }], { duration: 320, easing: "ease-in" });
  }

  /* ---------- Tafel: Rechnung und Streifen ---------- */
  function zeichneTafel() {
    const r = $("rechnung"); r.innerHTML = "";
    function dazu(text, cls) { const s = neu(cls, "span"); s.textContent = text; r.appendChild(s); }
    function seite(liste) {
      if (istVorschule()) {
        if (state.geklemmt) return dazu("?", "frage");
        if (wert(liste)) r.appendChild(figur(wert(liste))); else r.appendChild(figur(0));
        return;
      }
      if (!liste.length) return dazu("?", "frage");
      liste.forEach(function (p, i) {
        if (i) dazu("+", "op");
        if (p.mal) dazu(p.mal + " ·", "z");
        if (p.n) dazu(istGramm() ? gramm(p.n) : p.n, "z" + (p.frei || p.karte ? " meins" : "")); else dazu("?", "frage");
      });
    }
    // Solange etwas fehlt, steht „=“ als Aufgabe da; ist alles belegt, steht das wahre Zeichen da
    const offen = state.geklemmt || !voll() || !state.rechts.length && !istVorschule();
    seite(state.links);
    dazu(state.geklemmt ? "?" : offen ? "=" : zeichen(), "vergleich" + (state.geklemmt ? " frage" : ""));
    seite(state.rechts);
    r.style.fontSize = ""; r.classList.remove("lang");
    const platz = r.clientWidth, noetig = r.scrollWidth;
    if (istGramm() && noetig > platz * 1.35) r.classList.add("lang");     // viele Gewichte: zwei Zeilen statt winziger Schrift
    else if (noetig > platz) r.style.fontSize = parseFloat(getComputedStyle(r).fontSize) * platz / noetig * .97 + "px";
    $("waage").classList.toggle("gleich", !offen && unterschied() === 0);
    zeichneStreifen();
  }
  // Zwei Streifen übereinander: gleich lang heißt gleich viel
  function zeichneStreifen() {
    const box = $("streifen"); box.innerHTML = "";
    box.hidden = istVorschule() || istGramm();
    if (box.hidden) return;
    const max = Math.max(wert(state.links), wert(state.rechts));
    const kaestchen = max <= 20 && (state.stufe === "mittel" || state.fehlerRunde);
    [state.links, state.rechts].forEach(function (liste) {
      const zeile = neu("zeile");
      liste.forEach(function (p) {
        for (let i = 0; i < (p.mal || 1); i++) {
          if (!p.n) continue;
          const s = document.createElement("i");
          s.style.width = p.n / max * 100 + "%"; s.style.backgroundColor = K.ZAHLFARBEN[Number(String(p.n)[0])];
          if (kaestchen) { s.classList.add("kaestchen"); s.style.setProperty("--k", 100 / p.n + "%"); }
          zeile.appendChild(s);
        }
      });
      box.appendChild(zeile);
    });
  }

  /* ---------- Ablage: Karten antippen oder auf die Waage ziehen ---------- */
  function baueKarten() {
    const a = $("ablage"); a.innerHTML = ""; a.className = "ablage" + (istGramm() ? " gramm" : "");
    a.dataset.anzahl = state.aufgabe.karten.length;
    state.karten = state.aufgabe.karten.map(function (n, i) {
      const b = neu("karte-zahl", "button"), k = { n: n, el: b, aus: false };
      b.dataset.zahl = n; b.setAttribute("aria-label", istGramm() ? gramm(n) : Wort(n));
      b.appendChild(istGramm() ? gewicht(n) : figur(n));
      b.style.animationDelay = i * .08 + "s";
      greifbar(b, function (von) { lege(k, von); }, function () { return !k.aus; });
      a.appendChild(b); return k;
    });
  }
  function greifbar(el, fertig, darf) {
    el.addEventListener("pointerdown", function (e) { greife(e, el, fertig, darf); });
    el.addEventListener("click", function (e) { if (e.detail === 0 && state.phase === "wahl" && darf()) fertig(el.getBoundingClientRect()); });
  }
  let zug = null;
  function greife(e, el, fertig, darf) {
    if (state.phase !== "wahl" || zug || !darf() || (e.button && e.button !== 0)) return;
    e.preventDefault(); zeigerWeg();
    zug = { el: el, id: e.pointerId, x: e.clientX, y: e.clientY, geist: null, lauf: state.lauf, fertig: fertig };
    window.addEventListener("pointermove", ziehe);
    window.addEventListener("pointerup", lasseLos);
    window.addEventListener("pointercancel", lasseLos);
  }
  function geistVon(el) {
    const bild = el.querySelector(".zieh-bild") || el.firstChild, r = bild.getBoundingClientRect(), g = bild.cloneNode(true);
    g.classList.add("geist");
    const cs = getComputedStyle(bild);
    g.style.cssText += ";left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;font-size:" + cs.fontSize;
    document.body.appendChild(g);
    return g;
  }
  function ziehe(e) {
    if (!zug || e.pointerId !== zug.id) return;
    const dx = e.clientX - zug.x, dy = e.clientY - zug.y;
    if (!zug.geist && Math.hypot(dx, dy) > 12) { zug.geist = geistVon(zug.el); zug.el.classList.add("gegriffen"); }
    if (zug.geist) {
      zug.geist.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.1)";
      $("waage").classList.toggle("offen", ueberWaage(e.clientX, e.clientY));
    }
  }
  function loeseZug() {
    window.removeEventListener("pointermove", ziehe);
    window.removeEventListener("pointerup", lasseLos);
    window.removeEventListener("pointercancel", lasseLos);
    const z = zug; zug = null;
    if (z) { z.el.classList.remove("gegriffen"); $("waage").classList.remove("offen"); }
    return z;
  }
  function lasseLos(e) {
    if (!zug || e.pointerId !== zug.id) return;
    const z = loeseZug(), von = (z.geist || z.el).getBoundingClientRect();
    if (z.geist) z.geist.remove();
    if (z.lauf !== state.lauf || state.phase !== "wahl" || e.type !== "pointerup") return;
    if (!z.geist || ueberWaage(e.clientX, e.clientY)) z.fertig(von);
  }
  function ueberWaage(x, y) {
    const r = $("waage").getBoundingClientRect();
    return x > r.left && x < r.right && y > r.top - 30 && y < r.bottom;
  }
  // Lässt ein Element von einer alten Stelle an seine neue springen
  function springe(el, von, ms) {
    const r = el.getBoundingClientRect(); if (!r.width || !el.animate || ruhig) return Promise.resolve();
    const dx = von.left + von.width / 2 - r.left - r.width / 2, dy = von.top + von.height / 2 - r.top - r.height / 2, g = von.height / r.height;
    const a = el.animate([
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + g + ")" },
      { transform: "translate(" + dx * .4 + "px," + (dy * .4 - 60) + "px) scale(" + (g + 1) / 2 + ") rotate(7deg)", offset: .55 },
      { transform: "none" }], { duration: ms, easing: "ease-in-out" });
    return new Promise(function (f) { a.onfinish = a.oncancel = f; setTimeout(f, ms + 200); });
  }

  async function lege(k, von) {
    if (state.phase !== "wahl" || k.aus) return;
    let p;
    if (freiesWiegen()) { p = { n: k.n, stein: true, karte: k }; state.rechts.push(p); }
    else { p = state.rechts.find(function (q) { return !q.n; }); if (!p) return; p.n = k.n; p.karte = k; }
    const lauf = state.lauf;
    zeigerWeg(); state.phase = "warten"; k.aus = true; k.el.classList.add("weg");
    zeichneSeite("rechts");
    K.spiele("huepf.mp3");
    await Promise.all(Array.from(p.box.children).map(function (f, i) { return springe(f, von, 420 + i * 90); }));
    if (lauf !== state.lauf) return;
    K.spiele("waage-klonk.mp3");
    kippe(); zeichneTafel();
    if (freiesWiegen()) return pruefeWiegen(lauf);
    if (!voll()) { sageZahl(k.n); state.phase = "wahl"; return; }
    await warte(1000);                          // die Waage zeigt zuerst selbst, ob es stimmt
    if (lauf !== state.lauf) return;
    if (unterschied() === 0) richtig(); else falsch();
  }
  async function pruefeWiegen(lauf) {
    const d = unterschied();
    if (d === 0) { await warte(900); if (lauf === state.lauf) richtig(); return; }
    if (d > 0) {
      blase(txt("zu_schwer_weg"));
      if (!state.fehlerRunde) { merkeFehler(); ziggy(); }
      $("last-rechts").classList.add("nimm");
    } else blase(txt("weiter"));
    state.phase = "wahl";
  }
  // Etwas von der eigenen Seite wieder herunternehmen
  function nimmWeg(p) {
    if (state.phase !== "wahl" || !p.karte) return;
    heim(p); $("last-rechts").classList.remove("nimm");
    zeichneSeite("rechts"); kippe(); zeichneTafel();
    if (freiesWiegen()) {
      if (state.rechts.length && unterschied() === 0) { state.phase = "warten"; pruefeWiegen(state.lauf); }
      else {
        const schwer = unterschied() > 0;
        blase(schwer ? txt("zu_schwer_weg") : state.rechts.length ? txt("weiter") : frageText());
        $("last-rechts").classList.toggle("nimm", schwer);
      }
    }
  }
  function heim(p) {
    const k = p.karte, von = p.box.getBoundingClientRect();
    if (freiesWiegen()) state.rechts.splice(state.rechts.indexOf(p), 1); else p.n = null;
    p.karte = null; k.aus = false; k.el.classList.remove("weg"); k.el.style.animation = "none";
    K.spiele("huepf.mp3");
    springe(k.el.firstChild, von, 380);
  }

  /* ---------- Vorschule: raten, dann gleich machen ---------- */
  const MINI = { links: -14, gleich: 0, rechts: 14 };
  function baueRaten() {
    const a = $("ablage"); a.innerHTML = ""; a.className = "ablage raten"; a.dataset.anzahl = 3;
    Object.keys(MINI).forEach(function (wahl, i) {
      const b = neu("karte-zahl mini", "button"), w = MINI[wahl], dy = w * .55;
      b.dataset.wahl = wahl; b.setAttribute("aria-label", txt("wahl_" + wahl)); b.style.animationDelay = i * .1 + "s";
      b.innerHTML = '<svg viewBox="0 0 140 90" stroke="#222" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M70 42 L88 84 H52Z" fill="#c98b4d"/><path d="M22 42 H118" transform="rotate(' + w + ' 70 42)" stroke-width="9"/>' +
        [[26, -dy * 1.5], [114, dy * 1.5]].map(function (s, j) {
          const f = wahl === "gleich" ? "#8fdc7a" : (wahl === "links") === !j ? "#ffb347" : "#fff";
          return '<path d="M' + (s[0] - 22) + " " + (31 + s[1]) + "h44l-8 10h-28z" + '" fill="' + f + '"/>';
        }).join("") + "</svg>";
      b.addEventListener("click", function () { rate(wahl, b); });
      a.appendChild(b);
    });
  }
  async function rate(wahl, knopf) {
    if (state.phase !== "raten") return;
    const lauf = state.lauf, d = unterschied(), wahr = d === 0 ? "gleich" : d < 0 ? "links" : "rechts";
    state.phase = "warten";
    knopf.classList.add("gewaehlt");
    // Bruno hat Klötze untergeschoben. Jetzt fallen sie weg und die Waage zeigt, was stimmt.
    state.geklemmt = false; $("waage").classList.remove("geklemmt");
    K.spiele("plumps.mp3");
    kippe(); zeichneTafel();
    await warte(1100);
    if (lauf !== state.lauf) return;
    if (wahl !== wahr) { merkeFehler(); ziggy(); }
    blase(txt((wahl === wahr ? "ja_" : "schau_") + wahr));
    if (d === 0) { await warte(wahl === wahr ? 200 : 1500); if (lauf === state.lauf) richtig(); return; }
    await Promise.all([warte(1500), wahl === wahr ? Promise.race([sprich($("auftrag-text").textContent, ["ja-richtig"]), warte(4000)]) : 0]);
    if (lauf !== state.lauf) return;
    baueKiste(d > 0);
    state.phase = "wahl";
    blase(frageText()); sprichFrage();
    if (state.runde === 0) zeigeZeiger($("ablage").firstChild);
  }
  function baueKiste(wegnehmen) {
    const a = $("ablage"); a.innerHTML = ""; a.className = "ablage obst"; a.dataset.anzahl = 1;
    const k = neu("obstkiste", "button"); k.setAttribute("aria-label", K.t("obst." + state.aufgabe.obst).viele);
    for (let i = 0; i < 5; i++) { const f = neu("frucht" + (i === 2 ? " zieh-bild" : "")); f.appendChild(S.obstBild(state.aufgabe.obst)); k.appendChild(f); }
    greifbar(k, legeObst, function () { return true; });
    a.appendChild(k);
    $("last-rechts").classList.toggle("nimm", wegnehmen);   // rechts ist zu viel: diese Früchte wackeln
  }
  async function legeObst(von) {
    if (state.phase !== "wahl") return;
    if (state.rechts.length >= 10) { const k = $("ablage").firstChild; k.classList.remove("nein"); void k.offsetWidth; k.classList.add("nein"); return; }
    const p = { n: 1, obst: state.aufgabe.obst }, lauf = state.lauf;
    state.phase = "warten"; zeigerWeg();
    state.rechts.push(p); $("last-rechts").appendChild(baueTeil(p));
    await springe(p.box.firstChild, von, 360);
    if (lauf === state.lauf) obstGeaendert();
  }
  function nimmObst(p) {
    if (state.phase !== "wahl" || state.rechts.length < 2) return;
    state.phase = "warten"; zeigerWeg();
    const von = p.box.getBoundingClientRect(), ziel = $("ablage").firstChild.getBoundingClientRect(), g = p.box.firstChild.cloneNode(true);
    g.classList.add("geist"); g.style.cssText = "left:" + von.left + "px;top:" + von.top + "px;width:" + von.width + "px;height:" + von.height + "px";
    document.body.appendChild(g); setTimeout(function () { g.remove(); }, 380);
    if (g.animate) g.animate([{ transform: "none" }, { transform: "translate(" + (ziel.left + ziel.width / 2 - von.left - von.width / 2) + "px," + (ziel.top + ziel.height / 2 - von.top - von.height / 2) + "px)" }], { duration: 380, easing: "ease-in" });
    state.rechts.splice(state.rechts.indexOf(p), 1); p.box.remove();
    obstGeaendert();
  }
  async function obstGeaendert() {
    const lauf = state.lauf, d = unterschied(), n = state.rechts.length;
    K.spiele("zaehl-ding-" + n + ".mp3");
    kippe(); zeichneTafel();
    $("last-rechts").classList.toggle("nimm", d > 0);
    if (d !== 0) { state.phase = "wahl"; sageZahl(n); return; }     // Lucas sagt, wie viele jetzt rechts liegen
    await Promise.all([warte(900), Promise.race([sageZahl(n), warte(2500)])]);
    if (lauf === state.lauf) richtig();
  }

  /* ---------- Bruno, Ziggy und die Hand ---------- */
  function bruno(text, art) {
    const b = $("bruno"); $("bruno-text").textContent = text || "";
    b.classList.toggle("redet", !!text); b.classList.remove("staunt", "lehnt");
    if (art) { void b.offsetWidth; b.classList.add(art); }
  }
  function ziggy() {
    $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    timer.push(setTimeout(function () { $("ziggy").classList.remove("da"); }, 1500));
  }
  function merkeFehler() { if (!state.fehlerRunde) state.fehler++; state.fehlerRunde = true; }   // höchstens ein Stern je Aufgabe
  let zeigerAnim = null;
  function zeigeZeiger(el) {
    const z = $("zeiger"); if (!el || !z.animate) return;
    const a = el.getBoundingClientRect(), b = $("last-rechts").getBoundingClientRect();
    function an(r, s) { return "translate(" + (r.left + r.width / 2 - 20) + "px," + (r.top + r.height * .6) + "px) scale(" + s + ")"; }
    zeigerAnim = z.animate([
      { transform: an(a, 1.2), opacity: 0 }, { transform: an(a, 1.2), opacity: 1, offset: .15 }, { transform: an(a, .9), opacity: 1, offset: .3 },
      { transform: an(b, .9), opacity: 1, offset: .75 }, { transform: an(b, 1.2), opacity: 0 }], { duration: 2200, iterations: 3, easing: "ease-in-out" });
  }
  function zeigerWeg() { if (zeigerAnim) { zeigerAnim.cancel(); zeigerAnim = null; } }

  /* ---------- Runde ---------- */
  async function neueRunde() {
    timer.forEach(clearTimeout); timer = []; zeigerWeg();
    const lauf = ++state.lauf, a = state.aufgabe = state.aufgaben[state.runde];
    state.fehlerRunde = false; state.phase = "warten";
    $("waage").classList.remove("gleich", "feiert"); $("last-rechts").classList.remove("nimm");
    $("ablage").innerHTML = ""; $("erzaehler").classList.remove("huepft");
    state.geklemmt = istVorschule(); $("waage").classList.toggle("geklemmt", state.geklemmt);
    $("waage").classList.toggle("vorschule", istVorschule());
    let links, rechts;
    if (istVorschule()) {
      const reihe = function (n) { return Array.from({ length: n }, function () { return { n: 1, obst: a.obst }; }); };
      links = reihe(a.l); rechts = reihe(a.r);
    } else {
      links = a.links.map(function (p) { return Object.assign({}, p); });
      rechts = a.rechts.map(function (p) { return Object.assign({ n: null }, p); });
      state.loesungsZiffern = Math.max.apply(null, a.karten);
    }
    state.links = []; state.rechts = rechts.filter(function (p) { return p.frei; });
    zeichneSeite("links"); zeichneSeite("rechts"); kippe(true); $("rechnung").innerHTML = ""; $("streifen").innerHTML = "";
    blase(txt("bruno_laedt")); bruno("", "lehnt");
    K.spiele("uebergang.mp3");
    await warte(600);
    // Bruno lädt auf: ein Teil nach dem anderen, jedes mit eigenem Ton
    const takt = istVorschule() ? 130 : 480;
    for (const seite of ["links", "rechts"]) {
      const ziel = seite === "links" ? links : rechts;
      for (let i = 0; i < ziel.length; i++) {
        if (lauf !== state.lauf) return;
        if (ziel[i].frei) continue;
        state[seite] = ziel.slice(0, i + 1).concat(ziel.slice(i + 1).filter(function (p) { return p.frei; }));
        if (istVorschule()) $("last-" + seite).appendChild(baueTeil(ziel[i])); else zeichneSeite(seite);
        plumps(ziel[i]);
        const l = lauf; timer.push(setTimeout(function () { if (l === state.lauf) { K.spiele(istVorschule() ? "patsch.mp3" : "waage-klonk.mp3"); kippe(); } }, 230));
        await warte(takt);
      }
      state[seite] = ziel;
    }
    await warte(450);
    if (lauf !== state.lauf) return;
    zeichneTafel();
    bruno(txt("bruno_passt"), "lehnt");
    await warte(1500);
    if (lauf !== state.lauf) return;
    if (istVorschule()) { baueRaten(); state.phase = "raten"; }
    else { baueKarten(); state.phase = "wahl"; }
    blase(frageText()); sprichFrage();
    if (state.runde === 0 && !istVorschule()) {
      await warte(700);
      const frei = freiesWiegen() ? state.karten[0] : state.karten.find(function (k) { return k.n + wert(state.rechts) === wert(state.links); });
      if (lauf === state.lauf && state.phase === "wahl" && frei && state.stufe === "mittel") zeigeZeiger(frei.el);
    }
  }

  async function falsch() {
    const lauf = state.lauf, leicht = unterschied() < 0;
    state.phase = "warten"; merkeFehler(); ziggy();
    zeichneStreifen();
    blase(txt(leicht ? "zu_leicht" : "zu_schwer"));
    await warte(1500);
    if (lauf !== state.lauf) return;
    await Promise.all([warte(1600), Promise.race([sprich($("auftrag-text").textContent, ["nochmal"]), warte(4500)])]);
    if (lauf !== state.lauf) return;
    const einer = state.rechts.filter(function (p) { return p.frei; }).length === 1;
    state.rechts.forEach(function (p) {
      if (!p.karte) return;
      const k = p.karte; heim(p);
      if (einer) { k.aus = true; k.el.classList.add("falsch"); }
    });
    zeichneSeite("rechts"); kippe(); zeichneTafel(); blase(frageText());
    await warte(400);
    if (lauf === state.lauf) state.phase = "wahl";
  }

  async function richtig() {
    const lauf = state.lauf;
    state.phase = "warten";
    $("last-rechts").classList.remove("nimm");
    $("waage").classList.add("feiert"); $("erzaehler").classList.add("huepft");
    const punkt = $("fortschritt").children[state.runde]; if (punkt) { punkt.classList.add("an"); }
    K.spiele("waage-ping.mp3");
    S.konfetti(); S.sterne();
    bruno(txt("bruno_oh"), "staunt");
    const gl = seitenText(state.links) + " = " + seitenText(state.rechts);
    blase(istVorschule() ? txt("gleich") : state.links[0].n === 1000 && istGramm() ? "1 kg = 1000 g" : gl);
    await warte(450);
    if (lauf !== state.lauf) return;
    K.spiele("jingle-geschafft.mp3"); K.spiele("klatschen.mp3");
    await warte(900);
    if (lauf !== state.lauf) return;
    // „Juhu! sieben ist drei plus vier“, wenn alle Wörter aufgenommen sind, sonst „Juhu! Ja, richtig!“
    const l = worte(state.links), r = worte(state.rechts);
    const namen = !istVorschule() && l && r ? ["juhu"].concat(l, "ist", r) : ["juhu", "ja-richtig"];
    await Promise.all([warte(2400), Promise.race([sprich($("auftrag-text").textContent, namen), warte(9000)])]);
    if (lauf !== state.lauf) return;
    state.runde++;
    if (state.runde >= state.aufgaben.length) ende(); else neueRunde();
  }

  /* ---------- Start und Ende ---------- */
  function starte(name) {
    state.stufe = name; state.runde = 0; state.fehler = 0;
    state.aufgaben = macheAufgaben(name);
    const f = $("fortschritt"); f.innerHTML = "";
    state.aufgaben.forEach(function () { const i = document.createElement("i"); i.innerHTML = S.STERN_SVG; f.appendChild(i); });
    S.zeige("spiel");
    neueRunde();
  }
  function aufraeumen() {
    state.lauf++; state.phase = "aus";
    timer.forEach(clearTimeout); timer = []; zeigerWeg();
    const z = loeseZug(); if (z && z.geist) z.geist.remove();
    document.querySelectorAll("body > .geist").forEach(function (g) { g.remove(); });
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft"); bruno("");
  }
  function verlassen() { aufraeumen(); K.sprich("", []); S.zeige("start"); }
  function ende() {
    aufraeumen();
    S.zeige("ende");
    const n = S.sterneFuer(state.fehler), lauf = state.lauf;
    S.speichereSterne("waage", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n);
    S.zeigeStufenSterne("waage");
    K.spiele("waage-knarz.mp3"); K.spiele("jingle-geschafft.mp3");
    setTimeout(function () { if (lauf === state.lauf) K.spiele("waage-ping.mp3"); }, 1500);
    setTimeout(function () { if (lauf === state.lauf) sprich(txt("geschafft"), ["schritt-fuer-schritt"]); }, 2200);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["waage-klonk.mp3", "waage-knarz.mp3", "waage-ping.mp3", "huepf.mp3", "patsch.mp3", "plumps.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    S.zeigeStufenSterne("waage");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    $("sprechblase").addEventListener("click", function () { if (state.phase === "wahl" || state.phase === "raten") sprichFrage(); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
    window.addEventListener("resize", function () {
      if (!$("spiel").classList.contains("aktiv") || !state.aufgabe) return;
      passe("links"); passe("rechts"); zeichnePendel();
      if (state.phase === "wahl" || state.phase === "raten") zeichneTafel();
    });
  });

  // Nur für Tests
  window.__waage = { macheAufgaben: macheAufgaben, state: state, wert: wert, unterschied: unterschied, pendel: pendel, RUNDEN: RUNDEN };
})();
