/* Spiel: Zehner-Kisten
   Ziggy verschüttet Obst. Das Kind packt immer 10 Früchte in eine Kiste und 10 Kisten in einen
   Lastwagen und schreibt danach die Zahl mit den Figuren.
   Mathe-Regel: state.haufen + kiste + lkw ist die ganze Menge. 100 · Lastwagen + 10 · Kisten + Früchte
   ist zu jeder Zeit gleich state.zahl. Jede gemalte Kiste zeigt 10 Früchte, jeder Lastwagen 10 Kisten.
   Stimmen-Regel: Lucas spricht hier nur mit seinen eigenen Aufnahmen. Fehlt ein Satz,
   steht er in der Sprechblase und Lucas bleibt still (keine Browserstimme).
   Eine falsch geschriebene Zahl wird nie gesprochen, nur gezeigt. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel;
  const $ = function (id) { return document.getElementById(id); };
  const RUNDEN = 5;
  const OBSTARTEN = ["apfel", "birne", "pflaume", "erdbeere", "orange", "kirsche"];
  const FARBE = { apfel: "#e8413c", birne: "#c4e04e", pflaume: "#8a4cc2", erdbeere: "#ff6f7d", orange: "#f7932b", kirsche: "#b3122a" };
  const STELLEN = ["h", "z", "e"];
  const STUFEN = {
    leicht: { stellen: ["z", "e"] },               // 1. Klasse: 11–20, alles liegt lose
    mittel: { stellen: ["z", "e"] },               // 2. Klasse: bis 100, manche Kisten sind schon gepackt
    schwer: { stellen: ["h", "z", "e"] },          // 3. Klasse: bis 1000, mit Lastwagen
    profi: { stellen: ["h", "z", "e"], plus: true } // 3. Klasse: untereinander addieren mit Übertrag
  };
  const state = { stufe: "leicht", runde: 0, fehler: 0, aufgaben: [], aufgabe: null, zahl: 0, phase: "aus", lauf: 0,
    haufen: { h: [], z: [], e: [] }, kiste: [], lkw: [], ziffern: [], aktiv: 0 };
  let timer = [];
  function warte(ms) { return new Promise(function (r) { timer.push(setTimeout(r, ms)); }); }
  const T = function (k, w) { return K.t("spiele.kisten." + k, w); };

  /* ---------- Aufgaben ----------
     {h, z, e}: was am Anfang da liegt (z und e dürfen 10 oder mehr sein); bei Plus zusätzlich a und b. */
  function wert(m) { return m.h * 100 + m.z * 10 + m.e; }
  function umkehrbar(n) { const z = String(n).split(""); return z[0] !== z[z.length - 1]; }   // 34/43, nicht 33
  function macheAufgaben(stufe) {
    const zf = S.zufall;
    if (stufe === "leicht") {
      const l = S.mische([12, 13, 14, 15, 16, 17, 18, 19]).slice(0, 4);
      l.splice(zf(2, 4), 0, 20);
      return l.map(function (n) { return { h: 0, z: 0, e: n }; });
    }
    if (stufe === "mittel") {
      const benutzt = {};
      const eine = function (zVon, zBis, kVon, kBis, null_) {      // k Kisten müssen noch gepackt werden
        for (;;) {
          const z = zf(zVon, zBis), e = null_ ? 0 : zf(1, 9), k = Math.min(z, zf(kVon, kBis));
          if (benutzt[z * 10 + e] || !umkehrbar(z * 10 + e)) continue;
          benutzt[z * 10 + e] = true;
          return { h: 0, z: z - k, e: k * 10 + e };
        }
      };
      return [eine(2, 2, 2, 2), eine(3, 3, 3, 3), eine(4, 6, 2, 2), eine(4, 8, 2, 2, true), eine(7, 9, 2, 2)];
    }
    if (stufe === "schwer") {
      const h = S.mische([1, 2, 3, 4, 5]), e = S.mische([1, 2, 3, 4, 5, 6, 7, 8, 9]), z = S.mische([2, 3, 4, 5, 6, 7, 8]);
      const eine = function (H, Z, E, packtFrucht) {   // Ziel H·100 + Z·10 + E, ein Lastwagen ist noch zu packen
        return packtFrucht ? { h: H - 1, z: Z + 9, e: E + 10 } : { h: H - 1, z: Z + 10, e: E };
      };
      const l = [[h[0], z[0], e[0], false], [h[1], z[1], e[1], true], [h[2], 0, e[2], true], [h[3], z[2], 0, true], [h[4], z[3], e[3], true]];
      l.forEach(function (x) { if (x[2] && x[0] === x[2]) x[2] = x[2] % 9 + 1; });
      return l.map(function (x) { return eine.apply(null, x); });
    }
    // Profi: Plus untereinander. ue = Übertrag bei Einern, uz = Übertrag bei Zehnern
    const plus = function (von1, bis1, von2, bis2, max, ue, uz) {
      for (;;) {
        const a = zf(von1, bis1), b = zf(von2, bis2), s = a + b;
        const e = a % 10 + b % 10, z = Math.floor(a / 10) % 10 + Math.floor(b / 10) % 10;
        const hatE = e >= 10, hatZ = z + (hatE ? 1 : 0) >= 10;
        if (s > max || hatE !== ue || hatZ !== uz || a % 10 === 0 || b % 10 === 0 || a === b || z > 14 || !umkehrbar(s)) continue;
        return { a: a, b: b, h: Math.floor(a / 100) + Math.floor(b / 100), z: z, e: e };
      }
    };
    return [plus(15, 59, 14, 39, 99, true, false), plus(35, 69, 13, 29, 99, true, false),
      plus(114, 389, 13, 79, 600, true, false), plus(121, 389, 121, 389, 799, false, true), plus(125, 389, 125, 389, 799, true, true)];
  }

  /* ---------- Texte und Stimme ---------- */
  function zahlwort(n) {
    const w = K.t("zahlwoerter"), teile = T("wortteile");
    if (n >= 100) {
      const h = Math.floor(n / 100), rest = n % 100;
      return (h === 1 ? teile.ein : w[h]) + teile.hundert + (rest ? zahlwort(rest) : "");
    }
    if (n <= 20) return w[n];
    const e = n % 10, z = teile.zehner[Math.floor(n / 10) - 2];
    return e ? (e === 1 ? teile.ein : w[e]) + teile.und + z : z;
  }
  function liste(m) {     // „3 Kisten und 4 einzelne“
    const teile = [];
    if (m.h) teile.push(T(m.h === 1 ? "ein_lkw" : "viele_lkw", { n: m.h }));
    teile.push(T(m.z === 1 ? "eine_kiste" : "viele_kisten", { n: m.z }));
    teile.push(T(m.e === 1 ? "eine_frucht" : "viele_fruechte", { n: m.e }));
    const letzter = teile.pop();
    return teile.join(", ") + " " + T("und") + " " + letzter;
  }
  function zerlege(n) { return { h: Math.floor(n / 100), z: Math.floor(n / 10) % 10, e: n % 10 }; }
  function sprich(text, namen) {
    const d = namen.map(function (n) { return "stimmen/lucas-" + n + ".mp3"; });
    return K.hatStimme(d) ? K.sprich(text, d) : Promise.resolve();
  }
  function stille() { K.sprich("", []); }
  function blase(text) { $("auftrag-text").textContent = text; }
  function auftrag() {
    if (state.phase === "schreiben") return T(state.aufgabe.a ? "schreib_plus" : "schreib");
    if (state.stufe === "schwer") return T("pack_lkw");
    if (state.aufgabe.a) return T("pack_plus", { a: state.aufgabe.a, b: state.aufgabe.b });
    return T("pack");
  }
  function sageAuftrag() {
    blase(auftrag());
    return state.phase === "schreiben" ? sprich(auftrag(), ["welche-zahl"]) : sprich(T("pack"), ["pack-zehn-ein"]);
  }

  /* ---------- Bilder ---------- */
  // Kiste von oben: 2 Reihen zu 5 Früchten
  function kistenInhalt(arten, x, y, b, h) {
    let s = "";
    for (let i = 0; i < 10; i++) {
      const cx = x + b * ((i % 5) + .5) / 5, cy = y + h * (Math.floor(i / 5) + .5) / 2;
      s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (b / 12.5).toFixed(1) + '" fill="' + FARBE[arten[i]] + '" stroke="#222" stroke-width="2.5"/>';
    }
    return s;
  }
  function kisteSVG(arten) {
    return '<svg viewBox="0 0 120 64" aria-hidden="true"><rect x="3" y="3" width="114" height="58" rx="9" fill="#d99a52" stroke="#222" stroke-width="5"/>' +
      '<rect x="10" y="10" width="100" height="44" rx="4" fill="#8a5526"/>' + kistenInhalt(arten, 11, 10, 98, 44) + "</svg>";
  }
  function lkwSVG(voll) {
    let k = "";
    if (voll) for (let i = 0; i < 10; i++) {
      const x = 9 + (i % 5) * 25.6, y = 15 + Math.floor(i / 5) * 25;
      k += '<rect x="' + x + '" y="' + y + '" width="24" height="22" rx="3" fill="#d99a52" stroke="#222" stroke-width="2.5"/><path d="M' + (x + 3) + " " + (y + 8) + "h18M" + (x + 3) + " " + (y + 15) + 'h18" stroke="#8a5526" stroke-width="2.5"/>';
    }
    return '<svg viewBox="0 0 200 104" aria-hidden="true"><path d="M142 26 h28 q8 0 12 8 l10 20 q3 5 3 10 v20 h-53z" fill="#F25C68" stroke="#222" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M154 36 h14 q5 0 7 5 l6 14 h-27z" fill="#dff3fa" stroke="#222" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="4" y="9" width="138" height="60" rx="6" fill="#fbe7c6" stroke="#222" stroke-width="5"/><rect x="4" y="68" width="142" height="14" rx="4" fill="#3F68E0" stroke="#222" stroke-width="5"/>' + k +
      '<g class="rad"><circle cx="40" cy="86" r="14" fill="#444" stroke="#222" stroke-width="5"/><circle cx="40" cy="86" r="5" fill="#fff"/></g>' +
      '<g class="rad"><circle cx="112" cy="86" r="14" fill="#444" stroke="#222" stroke-width="5"/><circle cx="112" cy="86" r="5" fill="#fff"/></g>' +
      '<g class="rad"><circle cx="170" cy="86" r="14" fill="#444" stroke="#222" stroke-width="5"/><circle cx="170" cy="86" r="5" fill="#fff"/></g></svg>';
  }
  function macheDing(typ, daten) {
    const el = document.createElement("span");
    el.className = "ding " + typ;
    if (typ === "e") el.appendChild(S.obstBild(daten));
    else if (typ === "z") el.innerHTML = kisteSVG(daten);
    else el.innerHTML = lkwSVG(true);
    return { typ: typ, daten: daten, el: el, platz: 0 };
  }
  function figuren(n) {
    const f = document.createElement("span"); f.className = "figuren"; S.zahlBild(n, f); return f;
  }

  /* ---------- Wiese: Früchte, Kisten und Lastwagen liegen in ihrer Stelle ---------- */
  const FORM = { h: 200 / 104, z: 120 / 64, e: 1 };
  const raster = {};
  function gitter(typ, n) {
    const box = $("haufen-" + typ), w = box.clientWidth, h = box.clientHeight, f = FORM[typ];
    let best = { s: 0, sp: 1, r: 1 };
    for (let sp = 1; sp <= n; sp++) {
      const r = Math.ceil(n / sp), s = Math.min(w / sp / f, h / r);
      if (s > best.s) best = { s: s, sp: sp, r: r };
    }
    const max = typ === "e" ? Math.max(56, innerHeight * .105) : Math.max(56, innerHeight * .12);
    return { sp: best.sp, r: best.r, zw: w / best.sp, zh: h / best.r, hoehe: Math.min(best.s * (typ === "e" ? .9 : .92), max), n: n };
  }
  // Beim Packen liegt alles durcheinander, beim Schreiben ordentlich in Fünfern
  function bereiteRaster(typ, n) {
    const g = gitter(typ, Math.max(n, 1));
    g.plaetze = [];
    for (let i = 0; i < g.sp * g.r; i++) g.plaetze.push({ i: i, dx: Math.random() - .5, dy: Math.random() - .5, dreh: Math.round(Math.random() * 40 - 20), frei: true });
    g.wahl = S.mische(g.plaetze.slice());
    raster[typ] = g;
  }
  function platziere(d) {
    const g = raster[d.typ], b = g.hoehe * FORM[d.typ];
    if (!d.platz) { d.platz = g.wahl.find(function (p) { return p.frei; }) || g.plaetze[0]; d.platz.frei = false; }
    const p = d.platz, spielX = Math.max(0, g.zw - b), spielY = Math.max(0, g.zh - g.hoehe);
    d.x = (p.i % g.sp + .5) * g.zw + p.dx * Math.min(spielX, b * .6);
    d.y = (Math.floor(p.i / g.sp) + .5) * g.zh + p.dy * Math.min(spielY, g.hoehe * .6);
    setze(d, d.x, d.y, b, g.hoehe, d.typ === "e" ? p.dreh : p.dreh / 5);
  }
  function setze(d, x, y, b, h, dreh) {
    d.x = x; d.y = y; d.h = h;
    d.el.style.cssText = "left:" + (x - b / 2) + "px;top:" + (y - h / 2) + "px;width:" + b + "px;height:" + h + "px;--dreh:" + dreh + "deg";
  }
  function ordne() {
    STELLEN.forEach(function (typ) {
      const l = state.haufen[typ]; if (!l.length) return;
      const box = $("haufen-" + typ), w = box.clientWidth, h = box.clientHeight, f = FORM[typ];
      const quer = Math.min(w / 5 / f, h / 2), hoch = Math.min(w / 2 / f, h / 5), istQuer = quer >= hoch;
      const s = Math.min(istQuer ? quer : hoch, innerHeight * .125), voll5 = Math.min(5, l.length), reihen = Math.ceil(l.length / 5);
      const sp = istQuer ? voll5 : reihen, r = istQuer ? reihen : voll5;
      const x0 = (w - sp * s * f) / 2, y0 = (h - r * s) / 2;
      l.forEach(function (d, i) {
        const a = i % 5, b = Math.floor(i / 5), cx = istQuer ? a : b, cy = istQuer ? b : a;
        setze(d, x0 + (cx + .5) * s * f, y0 + (cy + .5) * s, s * f * .92, s * .92, 0);
      });
    });
  }
  function legeHin(d) { $("haufen-" + d.typ).appendChild(d.el); state.haufen[d.typ].push(d); }

  // Lässt eine Kopie von einem Rechteck zum anderen fliegen
  function flieg(el, von, nach, ms, bogen) {
    const k = el.cloneNode(true);
    k.className = el.className + " fliegt"; k.style.cssText = "left:" + von.left + "px;top:" + von.top + "px;width:" + von.width + "px;height:" + von.height + "px";
    document.body.appendChild(k);
    const dx = nach.left + nach.width / 2 - von.left - von.width / 2, dy = nach.top + nach.height / 2 - von.top - von.height / 2, s = nach.width / von.width;
    const a = k.animate([{ transform: "none" },
      { transform: "translate(" + dx / 2 + "px," + (dy / 2 - (bogen || 0)) + "px) scale(" + (1 + s) / 2 * 1.12 + ")", offset: .5 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }], { duration: ms, easing: "ease-in-out" });
    return a.finished.catch(function () {}).then(function () { k.remove(); });
  }
  function raeumeFlieger() { document.querySelectorAll("body > .fliegt").forEach(function (f) { f.remove(); }); }

  /* ---------- Runde aufbauen ---------- */
  async function neueRunde() {
    timer.forEach(clearTimeout); timer = []; clearTimeout(zahlTimer); raeumeFlieger();
    const lauf = ++state.lauf, a = state.aufgabe = state.aufgaben[state.runde];
    state.zahl = wert(a);
    state.haufen = { h: [], z: [], e: [] }; state.kiste = []; state.lkw = []; state.ziffern = [];
    sperre.e = sperre.z = false; wisch = null;
    const spiel = $("spiel"), hatH = state.zahl >= 100;
    spiel.classList.remove("schreibt", "bereit", "jubelt");
    spiel.classList.toggle("mit-h", hatH);
    spiel.classList.toggle("mit-lkw", hatH && a.z + Math.floor(a.e / 10) >= 10);
    spiel.classList.toggle("plus", !!a.a);
    $("vergleich").classList.remove("da");
    STELLEN.forEach(function (t) { $("haufen-" + t).innerHTML = ""; });
    leereKiste(); leereLkw();
    $("runden").innerHTML = "";
    for (let i = 0; i < RUNDEN; i++) { const p = document.createElement("i"); if (i < state.runde) p.className = "da"; $("runden").appendChild(p); }
    baueRahmen();
    // Zwei Obstsorten bei Plus (jede Zahl hat ihr eigenes Obst), sonst eine
    const arten = S.mische(OBSTARTEN.slice()), eA = a.a ? a.a % 10 : a.e, zA = a.a ? Math.floor(a.a / 10) % 10 : a.z;
    state.arten = arten;
    const zehn = function (art) { return new Array(10).fill(art); };
    bereiteRaster("e", a.e); bereiteRaster("z", a.z + Math.floor(a.e / 10)); bereiteRaster("h", Math.floor(state.zahl / 100));
    let nr = 0;
    const neu = function (typ, daten) {
      const d = macheDing(typ, daten); platziere(d); legeHin(d);
      d.el.style.animationDelay = Math.min(nr++ * 28, 900) + "ms"; d.el.classList.add("purzelt");
    };
    for (let i = 0; i < a.h; i++) neu("h", null);
    for (let i = 0; i < a.z; i++) neu("z", zehn(arten[i < zA ? 0 : 1]));
    for (let i = 0; i < a.e; i++) neu("e", arten[i < eA ? 0 : 1]);
    state.phase = "warten";
    blase(T("ups_ziggy"));
    $("ziggy").classList.add("da");
    K.spiele("falsch-ups.mp3"); K.spiele("obst-purzelt.mp3");
    await warte(1500);
    if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da");
    document.querySelectorAll(".purzelt").forEach(function (el) { el.classList.remove("purzelt"); el.style.animationDelay = ""; });
    state.phase = "packen";
    sageAuftrag(); merkeTaetig(); pruefeBereit();
  }
  function leereKiste() {
    const k = $("kiste-faecher"); k.innerHTML = "";
    for (let i = 0; i < 10; i++) k.appendChild(document.createElement("i"));
    zeigeStand("kiste", 0);
  }
  function leereLkw() {
    const k = $("lkw-faecher"); k.innerHTML = "";
    for (let i = 0; i < 10; i++) k.appendChild(document.createElement("i"));
    zeigeStand("lkw", 0);
  }
  function zeigeStand(was, n) {
    const z = $(was + "-stand"); z.textContent = n ? String(n) : "";
    z.classList.remove("pop"); void z.offsetWidth; z.classList.add("pop");
  }

  /* ---------- Einpacken: antippen oder mit dem Finger darüber wischen ---------- */
  const sperre = { e: false, z: false };
  let wisch = null, zahlTimer = null, hilfeTimer = null;
  function punkt(e) { const r = $("tafel").getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function mitte(d) {
    const h = $("haufen-" + d.typ).getBoundingClientRect(), r = $("tafel").getBoundingClientRect();
    return { x: h.left - r.left + d.x, y: h.top - r.top + d.y };
  }
  function packbar() {
    return state.haufen.e.concat($("spiel").classList.contains("mit-lkw") ? state.haufen.z : []);
  }
  function start(e) {
    if (state.phase !== "packen" || wisch || (e.button && e.button !== 0)) return;
    e.preventDefault();
    const p = punkt(e); let best = null, dist = 1e9;
    packbar().forEach(function (d) { const m = mitte(d), a = Math.hypot(m.x - p.x, m.y - p.y); if (a < Math.max(d.h * .75, 38) && a < dist) { best = d; dist = a; } });
    wisch = { id: e.pointerId, p: p, start: p, bewegt: false };
    if (best) packe(best);
  }
  function weiter(e) {
    if (!wisch || e.pointerId !== wisch.id || state.phase !== "packen") return;
    const q = punkt(e), p = wisch.p;
    if (!wisch.bewegt && Math.hypot(q.x - wisch.start.x, q.y - wisch.start.y) < 12) return;
    wisch.bewegt = true; wisch.p = q;
    const vx = q.x - p.x, vy = q.y - p.y, l2 = vx * vx + vy * vy || 1;
    packbar().map(function (d) {
      const m = mitte(d), t = Math.max(0, Math.min(1, ((m.x - p.x) * vx + (m.y - p.y) * vy) / l2));
      return { d: d, t: t, a: Math.hypot(m.x - p.x - vx * t, m.y - p.y - vy * t) };
    }).filter(function (x) { return x.a < Math.max(x.d.h * .5, 24); })
      .sort(function (a, b) { return a.t - b.t; }).forEach(function (x) { packe(x.d); });
  }
  function los(e) { if (wisch && e.pointerId === wisch.id) wisch = null; }

  function packe(d) {
    const typ = d.typ; if (state.phase !== "packen" || sperre[typ]) return;
    const ziel = typ === "e" ? state.kiste : state.lkw;
    if (ziel.length >= 10) return;
    const l = state.haufen[typ]; l.splice(l.indexOf(d), 1);
    ziel.push(d);
    if (d.platz) { d.platz.frei = true; d.platz = 0; }
    const n = ziel.length, lauf = state.lauf, fach = $(typ === "e" ? "kiste-faecher" : "lkw-faecher").children[n - 1];
    const von = d.el.getBoundingClientRect(); d.el.remove();
    if (n === 10) sperre[typ] = true;
    merkeTaetig(); pruefeBereit();
    flieg(d.el, von, fach.getBoundingClientRect(), 260, 30).then(function () {
      if (lauf !== state.lauf || ziel[n - 1] !== d) return;
      d.el.style.cssText = ""; d.el.className = "ding " + typ + " drin"; fach.appendChild(d.el);
      K.spiele("zaehl-ding-" + n + ".mp3");
      zeigeStand(typ === "e" ? "kiste" : "lkw", n);
      sageStand(ziel, n);
      if (n === 10) setTimeout(function () { if (lauf === state.lauf) (typ === "e" ? kisteVoll : lkwVoll)(lauf); }, 420);
    });
  }
  // Lucas zählt mit. Bei schnellem Wischen nur die letzte Zahl, die wirklich in der Kiste liegt.
  function sageStand(ziel, n) {
    clearTimeout(zahlTimer);
    const lauf = state.lauf, w = K.t("zahlnamen")[n] || "Zehn";
    if (n === 10) { sprich("Zehn!", ["zahl-10"]); return; }
    zahlTimer = setTimeout(function () { if (lauf === state.lauf && state.phase === "packen" && ziel.length === n) sprich(w + "!", ["zahl-" + n]); }, 260);
  }
  async function kisteVoll(lauf) {
    const box = $("kiste"), arten = state.kiste.map(function (d) { return d.daten; });
    box.classList.add("voll"); K.spiele("kiste-zu.mp3");
    await warte(380);
    if (lauf !== state.lauf) return;
    const k = macheDing("z", arten), von = $("kiste-faecher").getBoundingClientRect();
    platziere(k); legeHin(k); k.el.style.visibility = "hidden";
    const nach = k.el.getBoundingClientRect(), art = k.el.cloneNode(true); art.style.visibility = "";
    state.kiste.length = 0; leereKiste(); box.classList.remove("voll");
    await flieg(art, von, nach, 620, 60);
    if (lauf !== state.lauf) return;
    k.el.style.visibility = ""; k.el.classList.add("landet"); K.spiele("plumps.mp3");
    uebertrag("z");
    sperre.e = false; pruefeBereit();
  }
  async function lkwVoll(lauf) {
    const box = $("lkw");
    box.classList.add("voll"); K.spiele("lkw-faehrt.mp3");
    await warte(520);
    if (lauf !== state.lauf) return;
    const w = macheDing("h", null), von = $("lkw-bild").getBoundingClientRect();
    platziere(w); legeHin(w); w.el.style.visibility = "hidden";
    const nach = w.el.getBoundingClientRect(), kopie = w.el.cloneNode(true); kopie.style.visibility = ""; kopie.classList.add("faehrt");
    state.lkw.length = 0; leereLkw(); box.classList.remove("voll"); box.classList.add("weg");
    await flieg(kopie, von, nach, 1100, 0);
    if (lauf !== state.lauf) return;
    w.el.style.visibility = ""; w.el.classList.add("landet"); box.classList.remove("weg");
    uebertrag("h");
    sperre.z = false; pruefeBereit();
  }
  function uebertrag(stelle) {
    const el = document.querySelector('.uebertrag[data-stelle="' + stelle + '"]');
    if (el) { el.textContent = "1"; el.classList.add("da"); }
  }

  /* ---------- Fertig? ---------- */
  function menge(typ) { return state.haufen[typ].length + (typ === "e" ? state.kiste : state.lkw).length; }
  function pruefeBereit() {     // Knopf leuchtet, wenn nichts mehr lose liegt oder das Kind länger überlegt
    $("spiel").classList.toggle("bereit", state.phase === "packen" && !sperre.e && !sperre.z && !state.haufen.e.length);
  }
  function merkeTaetig() {
    clearTimeout(hilfeTimer);
    const lauf = state.lauf;
    hilfeTimer = setTimeout(function () {
      if (lauf !== state.lauf || state.phase !== "packen") return;
      const typ = menge("e") >= 10 ? "e" : $("spiel").classList.contains("mit-lkw") && menge("z") >= 10 ? "z" : null;
      if (typ) wackle(typ); else $("spiel").classList.add("bereit");
    }, 7000);
  }
  function wackle(typ) {
    const h = $("haufen-" + typ); h.classList.remove("nein"); void h.offsetWidth; h.classList.add("nein");
  }
  async function fertig() {
    if (state.phase === "schreiben") { pruefeZahl(); return; }
    if (state.phase !== "packen" || sperre.e || sperre.z) return;
    for (const typ of ["e", "z"]) {
      if (menge(typ) >= 10) {
        blase(T(typ === "e" ? "noch_zehn" : "noch_kisten")); K.spiele("huepf.mp3"); wackle(typ); merkeTaetig();
        return;
      }
    }
    // Weniger als 10: keine volle Kiste. Der Rest hüpft zurück und bleibt einzeln.
    state.phase = "warten"; clearTimeout(hilfeTimer); clearTimeout(zahlTimer); wisch = null;
    const lauf = state.lauf;
    if (state.kiste.length || state.lkw.length) { blase(T("nicht_voll")); await warte(300); }
    if (lauf !== state.lauf) return;
    const zurueck = [];
    [state.kiste, state.lkw].forEach(function (ziel) {
      ziel.slice().forEach(function (d) {
        const von = d.el.getBoundingClientRect(); d.el.className = "ding " + d.typ;
        platziere(d); legeHin(d); d.el.style.visibility = "hidden";
        const kopie = d.el.cloneNode(true); kopie.style.visibility = "";
        zurueck.push(flieg(kopie, von.width ? von : d.el.getBoundingClientRect(), d.el.getBoundingClientRect(), 450, 50).then(function () { d.el.style.visibility = ""; }));
      });
      ziel.length = 0;
    });
    leereKiste(); leereLkw();
    if (zurueck.length) { K.spiele("huepf.mp3"); await Promise.all(zurueck); await warte(700); }
    if (lauf !== state.lauf) return;
    schreibe();
  }

  /* ---------- Zahl schreiben ---------- */
  function stellenZahl() { return String(state.zahl).length; }
  function baueRahmen() {
    const r = $("rahmen"), n = stellenZahl(), a = state.aufgabe; r.innerHTML = "";
    r.style.setProperty("--n", n);
    const zeile = function (cls, zahl) {
      const z = document.createElement("div"); z.className = "zeile " + cls;
      if (a.a) { const v = document.createElement("b"); v.textContent = cls === "b" ? "+" : ""; z.appendChild(v); }
      const bilder = zahl ? S.figurBilder(zahl) : [];
      for (let i = 0; i < n; i++) {
        const f = document.createElement("span"), k = i - (n - bilder.length);
        f.className = "feld"; f.dataset.stelle = STELLEN[3 - n + i];
        if (k >= 0) f.innerHTML = '<img src="' + bilder[k] + '" alt="">';
        z.appendChild(f);
      }
      if (zahl) z.setAttribute("aria-label", zahl);
      r.appendChild(z); return z;
    };
    if (a.a) {
      zeile("a", a.a); zeile("b", a.b);
      const u = zeile("u", 0); u.querySelectorAll(".feld").forEach(function (f) { f.classList.add("uebertrag"); });
    }
    const e = zeile("ergebnis", 0); e.id = "ergebnis";
    e.querySelectorAll(".feld").forEach(function (f, i) {
      const k = document.createElement("button"); k.className = "feld platz"; k.dataset.stelle = f.dataset.stelle;
      k.setAttribute("aria-label", T("stelle_" + f.dataset.stelle));
      k.addEventListener("click", function () {
        if (state.phase !== "schreiben") return;
        state.ziffern[i] = null; state.aktiv = i; zeigeZiffern();
      });
      f.replaceWith(k);
    });
  }
  function leereZiffern() {
    state.ziffern = new Array(stellenZahl()).fill(null);
    // Untereinander rechnen beginnt rechts bei den Einern
    state.aktiv = state.aufgabe.a ? state.ziffern.length - 1 : 0;
    zeigeZiffern();
  }
  function schreibe() {
    state.phase = "schreiben";
    $("spiel").classList.remove("bereit"); $("spiel").classList.add("schreibt");
    ordne(); leereZiffern(); sageAuftrag(); K.spiele("uebergang.mp3");
  }
  function voll() { return state.ziffern.every(function (z) { return z != null; }); }
  function zeigeZiffern() {
    const ist = voll(), zahl = Number(state.ziffern.join(""));
    // Erst die ganze Zahl entscheidet über den Stern
    const bilder = ist && state.ziffern[0] ? S.figurBilder(zahl) : null;
    document.querySelectorAll("#ergebnis .platz").forEach(function (f, i) {
      const z = state.ziffern[i];
      f.innerHTML = z == null ? "<span>?</span>" : '<img src="' + (bilder ? bilder[i] : ziffernBild(z)) + '" alt="' + z + '">';
      f.classList.toggle("aktiv", state.phase === "schreiben" && !ist && i === state.aktiv);
    });
    $("spiel").classList.toggle("bereit", state.phase === "schreiben" && ist);
  }
  function ziffernBild(z) { return S.figurBilder(z)[0]; }
  function tippeZiffer(z) {
    if (state.phase !== "schreiben") return;
    if (voll()) { K.spiele("huepf.mp3"); $("fertig").classList.remove("pop"); void $("fertig").offsetWidth; $("fertig").classList.add("pop"); return; }
    state.ziffern[state.aktiv] = z; K.spiele("huepf.mp3");
    const n = state.ziffern.length, schritt = state.aufgabe.a ? n - 1 : 1;
    for (let k = 0; k < n && state.ziffern[state.aktiv] != null; k++) state.aktiv = (state.aktiv + schritt) % n;
    zeigeZiffern();
  }
  function pruefeZahl() {
    if (!voll()) { K.spiele("huepf.mp3"); blase(auftrag()); return; }
    if (Number(state.ziffern.join("")) === state.zahl) richtig(); else falsch();
  }
  async function richtig() {
    state.phase = "warten"; const lauf = state.lauf;
    $("spiel").classList.remove("bereit"); $("spiel").classList.add("jubelt"); zeigeZiffern();
    $("erzaehler").classList.add("huepft");
    blase(T("richtig", { liste: liste(zerlege(state.zahl)), zahl: state.zahl, wort: zahlwort(state.zahl) }));
    S.konfetti(); S.sterne(); K.spiele("klatschen.mp3"); K.spiele("jingle-geschafft.mp3");
    // Eine Stelle nach der anderen: Lastwagen, Kisten, einzelne Früchte und ihre Ziffer hüpfen zusammen
    (async function () {
      for (const f of document.querySelectorAll("#ergebnis .platz")) {
        if (lauf !== state.lauf) return;
        f.classList.add("zeigt"); $("haufen-" + f.dataset.stelle).classList.add("zeigt");
        await warte(700);
        f.classList.remove("zeigt"); $("haufen-" + f.dataset.stelle).classList.remove("zeigt");
      }
    })();
    const jubel = sprich($("auftrag-text").textContent, state.zahl <= 20 ? ["juhu", "zahl-" + state.zahl] : ["juhu", "ja-richtig"]);   // bis 20 sagt Lucas die Zahl
    await Promise.all([warte(4600), Promise.race([jubel, warte(7000)])]);
    if (lauf !== state.lauf) return;
    $("erzaehler").classList.remove("huepft");
    state.runde++;
    if (state.runde >= RUNDEN) ende(); else neueRunde();
  }
  // Zeigt, was die geschriebene Zahl bedeuten würde, neben dem, was wirklich da ist
  async function falsch() {
    state.phase = "warten"; state.fehler++; const lauf = state.lauf;
    $("spiel").classList.remove("bereit");
    const n = Number(state.ziffern.join("")), m = zerlege(n);
    $("ziggy").classList.add("da"); K.spiele("falsch-ups.mp3");
    const v = $("vergleich-inhalt"); v.innerHTML = "";
    const karte = function (menge_, kopf, cls) {
      const k = document.createElement("div"); k.className = "karte-menge " + cls;
      kopf.classList.add("kopf"); k.appendChild(kopf);
      const reihen = document.createElement("div"); reihen.className = "mengen";
      STELLEN.forEach(function (typ) {
        if (!menge_[typ] && !(typ !== "h")) return;
        const s = document.createElement("div"); s.className = "menge " + typ;
        for (let i = 0; i < menge_[typ]; i++) s.appendChild(macheDing(typ, typ === "z" ? new Array(10).fill(state.arten[0]) : state.arten[0]).el);
        reihen.appendChild(s);
      });
      k.appendChild(reihen);
      const p = document.createElement("p"); p.textContent = liste(menge_); k.appendChild(p);
      v.appendChild(k);
    };
    const geschrieben = document.createElement("span"); geschrieben.className = "figuren";
    const bilder = state.ziffern[0] ? S.figurBilder(n) : state.ziffern.map(ziffernBild);
    bilder.forEach(function (b) { const i = document.createElement("img"); i.src = b; i.alt = ""; geschrieben.appendChild(i); });
    karte(m, geschrieben, "deins");
    const un = document.createElement("div"); un.className = "ungleich"; un.textContent = "≠"; v.appendChild(un);
    const frage = document.createElement("span"); frage.textContent = "?";
    karte(zerlege(state.zahl), frage, "echt");
    await warte(1100);
    if (lauf !== state.lauf) return;
    $("ziggy").classList.remove("da");
    blase(T("vergleich"));
    $("vergleich").classList.add("da");
    sprich(T("nochmal_versuchen"), ["nochmal"]);
    state.phase = "vergleich";
  }
  function vergleichZu() {
    if (state.phase !== "vergleich") return;
    $("vergleich").classList.remove("da");
    state.phase = "schreiben"; leereZiffern(); blase(auftrag());
  }

  /* ---------- Start und Ende ---------- */
  function starte(stufe) {
    state.stufe = stufe; state.runde = 0; state.fehler = 0; state.aufgaben = macheAufgaben(stufe);
    S.zeige("spiel"); neueRunde();
  }
  function verlassen() {
    state.lauf++; state.phase = "aus"; wisch = null;
    timer.forEach(clearTimeout); timer = []; clearTimeout(zahlTimer); clearTimeout(hilfeTimer); stille(); raeumeFlieger();
    $("ziggy").classList.remove("da"); $("erzaehler").classList.remove("huepft"); $("vergleich").classList.remove("da");
    S.zeige("start");
  }
  function ende() {
    state.phase = "aus"; S.zeige("ende");
    const n = S.sterneFuer(state.fehler), lauf = state.lauf;
    S.speichereSterne("kisten", state.stufe, n);
    S.zeigeEndSterne($("ende-sterne"), n); S.zeigeStufenSterne("kisten");
    const f = $("ende-fahrt"); f.classList.remove("faehrt"); void f.offsetWidth; f.classList.add("faehrt");
    K.spiele("lkw-faehrt.mp3");
    setTimeout(function () { if (lauf === state.lauf && state.phase === "aus") K.spiele("jingle-geschafft.mp3"); }, 1300);
    setTimeout(function () {
      if (lauf === state.lauf && state.phase === "aus") sprich(T("geschafft"), ["schritt-fuer-schritt"]);
    }, 3000);
  }

  K.ladeTexte("de").then(function () {
    K.baueLeiste({ zurueck: "index.html" });
    document.querySelector(".leiste a").addEventListener("click", function (e) {
      if (!$("start").classList.contains("aktiv")) { e.preventDefault(); verlassen(); }
    });
    K.vorladen(["zaehl-ding-1.mp3", "zaehl-ding-2.mp3", "zaehl-ding-3.mp3", "zaehl-ding-10.mp3", "kiste-zu.mp3", "lkw-faehrt.mp3", "obst-purzelt.mp3",
      "plumps.mp3", "huepf.mp3", "jingle-geschafft.mp3", "klatschen.mp3", "falsch-ups.mp3", "uebergang.mp3"]);
    document.querySelectorAll("[data-kiste]").forEach(function (el) { el.innerHTML = kisteSVG(new Array(10).fill(el.dataset.kiste)); });
    document.querySelectorAll("[data-obst]").forEach(function (el) { el.appendChild(S.obstBild(el.dataset.obst)); });
    document.querySelectorAll("[data-lkw]").forEach(function (el) { el.innerHTML = lkwSVG(el.dataset.lkw === "voll"); });
    for (let z = 0; z < 10; z++) {
      const b = document.createElement("button"); b.className = "taste"; b.dataset.ziffer = z;
      b.innerHTML = '<img src="' + ziffernBild(z) + '" alt="' + z + '">';
      b.addEventListener("click", function () { tippeZiffer(z); });
      $("tasten").appendChild(b);
    }
    S.zeigeStufenSterne("kisten");
    document.querySelectorAll(".stufe").forEach(function (b) { b.addEventListener("click", function () { starte(b.dataset.stufe); }); });
    const tafel = $("tafel");
    ["haufen-e", "haufen-z"].forEach(function (id) { $(id).addEventListener("pointerdown", start); });
    window.addEventListener("pointermove", weiter); window.addEventListener("pointerup", los); window.addEventListener("pointercancel", los);
    tafel.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    $("fertig").setAttribute("aria-label", T("fertig"));
    $("fertig").addEventListener("click", fertig);
    $("vergleich").addEventListener("click", vergleichZu);
    $("sprechblase").addEventListener("click", function () { if (state.phase === "packen" || state.phase === "schreiben") sageAuftrag(); });
    $("nochmal").addEventListener("click", function () { starte(state.stufe); });
    $("andere-stufe").addEventListener("click", verlassen);
    // Tastatur: Leertaste packt ein, Ziffern schreiben, Eingabe bestätigt
    document.addEventListener("keydown", function (e) {
      if (!$("spiel").classList.contains("aktiv") || (e.target.closest && e.target.closest("button, a, input"))) return;
      if (e.key === " ") { const l = !sperre.e && state.haufen.e.length ? state.haufen.e : packbar(); if (l.length) packe(l[0]); }
      else if (/^\d$/.test(e.key)) tippeZiffer(Number(e.key));
      else if (e.key === "Enter") { if (state.phase === "vergleich") vergleichZu(); else fertig(); }
    });
    let drehTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(drehTimer);
      drehTimer = setTimeout(function () {
        if (state.phase === "aus") return;
        if ($("spiel").classList.contains("schreibt")) { ordne(); return; }
        STELLEN.forEach(function (t) {
          if (!raster[t]) return;
          bereiteRaster(t, raster[t].n); state.haufen[t].forEach(function (d) { d.platz = 0; platziere(d); });
        });
      }, 200);
    });
  });

  // Nur für Tests
  window.__kisten = { macheAufgaben: macheAufgaben, wert: wert, zahlwort: zahlwort, state: state, sperre: sperre, summe: function () {
    const s = state; return s.haufen.h.length * 100 + (s.haufen.z.length + s.lkw.length) * 10 + s.haufen.e.length + s.kiste.length; } };
})();
