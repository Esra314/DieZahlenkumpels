/* Die Zahlenkumpels – Malen: Blatt aussuchen, ausmalen (Füllen, Pinsel, Radierer), drucken.
   Angefangene Bilder bleiben nur auf diesem Gerät (IndexedDB), nichts wird verschickt. */
(function () {
  "use strict";
  const K = window.Kumpels, S = window.Spiel, M = window.Malbilder, B = M.B, H = M.H;
  const $ = function (id) { return document.getElementById(id); };
  function neu(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Zuerst die Farben der Zahlen Null bis Neun, dann Lucas' Gelb, Sterngelb und was sonst noch fehlt
  const FARBEN = K.ZAHLFARBEN.concat(["#F7EC7E", "#FFCB05", "#8B5A2B", "#F6CFA3", "#2E9E4F", "#8ED1F5", "#9A9A9A", "#2b2b2b"]);
  const SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; };
  const L = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICON = {
    fuellen: SVG('<path class="farbe" ' + L + ' d="M4 12l8-8 8 8-7 7a2 2 0 0 1-3 0z"/><path ' + L + ' d="M9 3l3 3"/><path class="farbe" ' + L + ' d="M20.5 16c1.3 1.9 1.8 2.7 1.8 3.500a1.8 1.8 0 0 1-3.6 0c0-.8.5-1.6 1.8-3.500z"/>'),
    pinsel: SVG('<path ' + L + ' d="M20.5 3.500c-4 1.5-8.5 6-10.5 9.500l2 2c3.5-2 8-6.5 9.5-10.500z"/><path class="farbe" ' + L + ' d="M9.5 13.500c-3-.5-4 1.5-4 3.5 0 1.5-1 2.5-2.5 3 4 1.5 9 .5 8.5-4.500z"/>'),
    radierer: SVG('<path fill="#F7A8C0" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M13 4l7 7-5.5 5.5-7-7z"/><path ' + L + ' d="M7.5 9.500L4 13a2 2 0 0 0 0 3l3 3h5l2.5-2.500M10 20h11"/>'),
    zurueck: SVG('<path ' + L + ' stroke-width="2.6" d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>'),
    drucken: SVG('<path ' + L + ' d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/>'),
    fertig: SVG('<path ' + L + ' stroke-width="3.5" d="M4.5 12.500l5 5 10-11"/>'),
    neu: SVG('<path ' + L + ' d="M6 2.500h8l4 4V21.500H6zM14 2.500v4h4"/>'),
    weiter: SVG('<path ' + L + ' stroke-width="3" d="M10 5l-7 7 7 7M3 12h18"/>'),
    andere: SVG('<g ' + L + '><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></g>')
  };

  /* ---------- Speicher auf dem Gerät ---------- */
  let db = null;
  const bereit = new Promise(function (ok) {
    try {
      const a = indexedDB.open("zk-malen", 1);
      a.onupgradeneeded = function () { a.result.createObjectStore("bilder"); };
      a.onsuccess = function () { db = a.result; ok(); };
      a.onerror = a.onblocked = function () { ok(); };
    } catch (e) { ok(); }
  });
  function speicher(art, tun) {
    return bereit.then(function () {
      return new Promise(function (ok) {
        if (!db) return ok(null);
        try {
          const a = tun(db.transaction("bilder", art).objectStore("bilder"));
          a.onsuccess = function () { ok(a.result); }; a.onerror = function () { ok(null); };
        } catch (e) { ok(null); }
      });
    });
  }

  // Schlüssel im Speicher. Zahlenblätter haben seit sw v52 größere Ziffern; alte Farben würden nicht mehr passen.
  function schluessel(id) { return M.zahlVon(id) === null ? id : id + "/2"; }

  /* ---------- Auswahl ---------- */
  const klein = {};   // Kennung → kleines buntes Bild
  let zehn = 0;
  function blatt(id) {
    const a = neu("a", "blatt"), bild = neu("span", "bild"), z = M.zahlVon(id);
    a.href = "#" + id; a.dataset.id = id;
    if (klein[id]) { const i = new Image(); i.src = klein[id]; i.alt = ""; i.className = "bunt"; bild.appendChild(i); }
    else M.teile(id).forEach(function (t, nr) {
      const i = new Image(); i.src = M.pfad(t); i.alt = ""; i.draggable = false; bild.appendChild(i);
      if (z === null) return;
      const p = M.plaetze(z, 162, 100)[nr];   // Kasten 1,62 : 1, siehe #zahlen .bild
      i.style.cssText = "left:" + p.x / 1.62 + "%;top:" + p.y + "%;width:" + p.w / 1.62 + "%;height:" + p.h + "%";
    });
    a.append(bild, neu("strong", "", z === null ? gross(M.name(id)) : z));
    return a;
  }
  function gross(s) { return s[0].toUpperCase() + s.slice(1); }
  function zeichneAuswahl() {
    $("figuren").replaceChildren.apply($("figuren"), M.FIGUREN.map(blatt));
    const knoepfe = [], zahlen = [];
    for (let i = 0; i < 10; i++) {
      const k = neu("button", "knopf" + (i === zehn ? " gelb" : ""), (i * 10 + 1) + "–" + (i * 10 + 10));
      k.setAttribute("aria-pressed", i === zehn);
      k.addEventListener("click", function () { zehn = i; K.spiele("klick.mp3"); zeichneAuswahl(); });
      knoepfe.push(k); zahlen.push(blatt("z-" + (zehn * 10 + i + 1)));
    }
    $("zehner").replaceChildren.apply($("zehner"), knoepfe);
    $("zahlen").replaceChildren.apply($("zahlen"), zahlen);
  }

  /* ---------- Malblatt ---------- */
  const farbe = $("farbe"), linien = $("linien"), papier = $("papier"), flaeche = $("flaeche");
  let id = null, werkzeug = "fuellen", ton = FARBEN[0], rand = null, schritte = [], leer = true, speicherUhr = 0, laden = 0;
  farbe.width = B; farbe.height = H;
  const fc = farbe.getContext("2d", { willReadFrequently: true });
  const hilfe = document.createElement("canvas"); hilfe.width = B; hilfe.height = H; const hc = hilfe.getContext("2d");
  const maske = document.createElement("canvas"); maske.width = B; maske.height = H; const mc = maske.getContext("2d");

  async function oeffne(neueId) {
    await sichere();
    const nr = ++laden;
    id = neueId; schritte = []; leer = true; rand = null; fc.clearRect(0, 0, B, H); zoom(1, 0, 0);
    linien.getContext("2d").clearRect(0, 0, B, H);
    $("auswahl").hidden = true; $("malblatt").hidden = false; $("fertig").hidden = true;
    document.body.classList.add("malt"); passeAn(); zeichneWerkzeuge();
    const z = M.zahlVon(id);
    $("vorbild").hidden = z !== null;
    if (z === null) $("vorbild").src = K.BASIS + "bilder/figuren/" + id + ".png";
    document.title = gross(M.name(id)) + " – " + K.t("malen.titel");
    const zahl = z !== null ? z : /^zahl-/.test(id) ? +id.slice(5) : null;
    if (zahl !== null && K.hatStimme("zahl-" + zahl)) K.sprich(M.name(id), ["stimmen/lucas-zahl-" + zahl + ".mp3"]);
    try { await M.zeichne(linien, id); } catch (e) { if (nr === laden) location.hash = ""; return; }
    if (nr !== laden) return;
    const d = linien.getContext("2d").getImageData(0, 0, B, H).data, r = new Uint8Array(B * H);
    for (let i = 0; i < r.length; i++) r[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    const alt = await speicher("readonly", function (s) { return s.get(schluessel(id)); });
    if (nr !== laden) return;
    if (alt && alt.farbe) {
      const bild = new Image(), url = URL.createObjectURL(alt.farbe);
      await new Promise(function (ok) { bild.onload = bild.onerror = ok; bild.src = url; });
      URL.revokeObjectURL(url);
      if (nr !== laden) return;
      if (bild.width) { fc.drawImage(bild, 0, 0); leer = false; }
    }
    rand = r;   // ab jetzt darf gemalt werden
    zeichneWerkzeuge();
  }
  async function schliesse() {
    await sichere(); laden++; id = null; rand = null;
    $("malblatt").hidden = true; $("fertig").hidden = true; $("auswahl").hidden = false;
    document.body.classList.remove("malt"); document.title = K.t("malen.titel") + " – Die Zahlenkumpels";
    zeichneAuswahl();
  }

  function geaendert() { clearTimeout(speicherUhr); speicherUhr = setTimeout(sichere, 400); zeichneWerkzeuge(); }
  async function sichere() {
    if (!speicherUhr || !id) return;
    clearTimeout(speicherUhr); speicherUhr = 0;
    const wen = id;
    if (leer) { delete klein[wen]; await speicher("readwrite", function (s) { return s.delete(schluessel(wen)); }); return; }
    const k = document.createElement("canvas"); k.width = 226; k.height = 320;
    k.getContext("2d").drawImage(fertigesBild(), 0, 0, 226, 320);
    klein[wen] = k.toDataURL("image/jpeg", .85);
    const blob = await new Promise(function (ok) { farbe.toBlob(ok); });
    if (blob) await speicher("readwrite", function (s) { return s.put({ farbe: blob, klein: klein[wen] }, schluessel(wen)); });
  }
  window.addEventListener("pagehide", sichere);
  document.addEventListener("visibilitychange", function () { if (document.hidden) sichere(); });

  function merke() {
    const c = schritte.length >= 8 ? schritte.shift().bild : document.createElement("canvas");
    c.width = B; c.height = H; c.getContext("2d").drawImage(farbe, 0, 0);
    schritte.push({ bild: c, leer: leer });
  }
  function nimmZurueck() {
    const s = schritte.pop(); if (!s) return;
    fc.globalCompositeOperation = "source-over"; fc.clearRect(0, 0, B, H); fc.drawImage(s.bild, 0, 0); leer = s.leer;
  }

  /* Gebiet um einen Punkt: alles bis zur nächsten schwarzen Linie, als Maske.
     Trifft der Finger eine Linie, zählt das nächste freie Feld daneben. */
  function gebiet(x, y) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= B || y >= H) return false;
    let start = -1;
    suche: for (let r = 0; r <= 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < B && ny < H && !rand[ny * B + nx]) { start = ny * B + nx; break suche; }
    }
    if (start < 0) return false;
    const drin = new Uint8Array(B * H), stapel = [start]; drin[start] = 1;
    const bild = mc.createImageData(B, H), px = new Uint32Array(bild.data.buffer);
    while (stapel.length) {
      const p = stapel.pop(), sx = p % B;
      px[p] = 0xffffffff;
      if (sx > 0 && !drin[p - 1] && !rand[p - 1]) { drin[p - 1] = 1; stapel.push(p - 1); }
      if (sx < B - 1 && !drin[p + 1] && !rand[p + 1]) { drin[p + 1] = 1; stapel.push(p + 1); }
      if (p >= B && !drin[p - B] && !rand[p - B]) { drin[p - B] = 1; stapel.push(p - B); }
      if (p < B * (H - 1) && !drin[p + B] && !rand[p + B]) { drin[p + B] = 1; stapel.push(p + B); }
    }
    // bis unter die Linie ziehen, damit kein weißer Saum bleibt
    hc.globalCompositeOperation = "source-over"; hc.clearRect(0, 0, B, H); hc.putImageData(bild, 0, 0);
    mc.clearRect(0, 0, B, H);
    [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (v) { mc.drawImage(hilfe, v[0], v[1]); });
    return true;
  }
  function fuelle(p) {
    if (!gebiet(p.x, p.y)) return;
    merke();
    hc.globalCompositeOperation = "source-over"; hc.clearRect(0, 0, B, H); hc.drawImage(maske, 0, 0);
    hc.globalCompositeOperation = "source-in"; hc.fillStyle = ton; hc.fillRect(0, 0, B, H);
    fc.globalCompositeOperation = "source-over"; fc.drawImage(hilfe, 0, 0);
    leer = false; K.spiele("klick.mp3"); geaendert();
  }

  // Ein Strich-Stück; der Pinsel bleibt in dem Gebiet, in dem er angefangen hat
  function strich(a, b) {
    const radiert = werkzeug === "radierer", w = radiert ? 74 : 46;
    const x = Math.floor(Math.max(0, Math.min(a.x, b.x) - w)), y = Math.floor(Math.max(0, Math.min(a.y, b.y) - w));
    const bw = Math.ceil(Math.min(B, Math.max(a.x, b.x) + w)) - x, bh = Math.ceil(Math.min(H, Math.max(a.y, b.y) + w)) - y;
    if (bw <= 0 || bh <= 0) return;
    const c = radiert ? fc : hc;
    if (!radiert) { hc.globalCompositeOperation = "source-over"; hc.clearRect(x, y, bw, bh); }
    c.globalCompositeOperation = radiert ? "destination-out" : "source-over";
    c.strokeStyle = ton; c.lineWidth = w; c.lineCap = c.lineJoin = "round";
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + .01, b.y); c.stroke();
    if (!radiert) {
      hc.globalCompositeOperation = "destination-in"; 
      hc.save(); hc.beginPath(); hc.rect(x, y, bw, bh); hc.clip(); hc.drawImage(maske, 0, 0); hc.restore();
      fc.globalCompositeOperation = "source-over"; fc.drawImage(hilfe, x, y, bw, bh, x, y, bw, bh);
    }
    fc.globalCompositeOperation = "source-over";
  }

  /* ---------- Finger: einer malt, zwei vergrößern ---------- */
  let z = 1, zx = 0, zy = 0, malt = null, kneift = null, grund = { w: 1, h: 1 };
  const finger = new Map();
  function zoom(nz, nx, ny) {
    z = Math.min(5, Math.max(1, nz));
    const mx = (z - 1) * grund.w / 2, my = (z - 1) * grund.h / 2;
    zx = Math.max(-mx, Math.min(mx, nx)); zy = Math.max(-my, Math.min(my, ny));
    papier.style.transform = "translate(" + zx + "px," + zy + "px) scale(" + z + ")";
  }
  function passeAn() {
    const r = flaeche.getBoundingClientRect(); if (!r.width) return;
    const w = Math.min(r.width, r.height * B / H); grund = { w: w, h: w * H / B };
    papier.style.width = grund.w + "px"; papier.style.height = grund.h + "px"; zoom(z, zx, zy);
  }
  window.addEventListener("resize", passeAn);
  function punkt(e) { const r = farbe.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * B, y: (e.clientY - r.top) / r.height * H }; }
  function paar() {
    const f = Array.from(finger.values()), r = flaeche.getBoundingClientRect();
    return { d: Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) || 1, x: (f[0].x + f[1].x) / 2 - r.left - r.width / 2, y: (f[0].y + f[1].y) / 2 - r.top - r.height / 2 };
  }
  flaeche.addEventListener("pointerdown", function (e) {
    if (!rand || (e.pointerType === "mouse" && e.button)) return;
    e.preventDefault();
    try { flaeche.setPointerCapture(e.pointerId); } catch (x) {}
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (finger.size === 2) {
      if (malt && malt.gemerkt) { nimmZurueck(); geaendert(); }
      malt = null; const p = paar(); kneift = { d: p.d, x: p.x, y: p.y, z: z, zx: zx, zy: zy };
      return;
    }
    if (finger.size > 2 || kneift) return;
    const p = punkt(e); malt = { nr: e.pointerId, p: p, gemerkt: false };
    if (werkzeug === "fuellen") return;
    if (werkzeug === "pinsel" && !gebiet(p.x, p.y)) { malt = null; return; }
    if (werkzeug === "radierer" && leer) { malt = null; return; }
    merke(); malt.gemerkt = true; if (werkzeug === "pinsel") leer = false;
    strich(p, p);
  });
  flaeche.addEventListener("pointermove", function (e) {
    if (!finger.has(e.pointerId)) return;
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (kneift && finger.size === 2) {
      const p = paar(), nz = Math.min(5, Math.max(1, kneift.z * p.d / kneift.d)), v = nz / kneift.z;
      zoom(nz, p.x - (kneift.x - kneift.zx) * v, p.y - (kneift.y - kneift.zy) * v);
    } else if (malt && malt.nr === e.pointerId && malt.gemerkt) {
      const alle = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (alle.length ? alle : [e]).forEach(function (q) { const p = punkt(q); strich(malt.p, p); malt.p = p; });
    }
  });
  function loslassen(e) {
    if (!finger.delete(e.pointerId)) return;
    if (malt && malt.nr === e.pointerId) {
      if (malt.gemerkt) geaendert();
      else if (e.type === "pointerup" && rand) fuelle(punkt(e));
      malt = null;
    }
    if (!finger.size) kneift = null;
  }
  flaeche.addEventListener("pointerup", loslassen);
  flaeche.addEventListener("pointercancel", loslassen);
  flaeche.addEventListener("wheel", function (e) {
    e.preventDefault();
    const r = flaeche.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const nz = Math.min(5, Math.max(1, z * Math.exp(-e.deltaY / 400))), v = nz / z;
    zoom(nz, x - (x - zx) * v, y - (y - zy) * v);
  }, { passive: false });

  /* ---------- Werkzeuge und Farben ---------- */
  const wk = {};
  function knopf(icon, text, tun, cls) {
    const k = neu("button", "knopf rund" + (cls ? " " + cls : "")); k.innerHTML = ICON[icon];
    k.setAttribute("aria-label", K.t(text)); k.title = K.t(text); k.addEventListener("click", tun); return k;
  }
  function baueWerkzeuge() {
    ["fuellen", "pinsel", "radierer"].forEach(function (w) {
      wk[w] = knopf(w, "malen." + w, function () { werkzeug = w; K.spiele("klick.mp3"); zeichneWerkzeuge(); }); });
    wk.zurueck = knopf("zurueck", "malen.rueckgaengig", function () { nimmZurueck(); geaendert(); });
    wk.drucken = knopf("drucken", "malen.drucken", function () { drucke(false); }, "breit-nur");
    wk.fertig = knopf("fertig", "malen.fertig", zeigeFertig, "gruen");
    $("werkzeuge").append(wk.fuellen, wk.pinsel, wk.radierer, wk.zurueck, wk.drucken, wk.fertig);
    FARBEN.forEach(function (f) {
      const k = neu("button", "ton"); k.style.setProperty("--ton", f); k.dataset.ton = f;
      k.setAttribute("aria-label", K.t("malen.farbe") + " " + (FARBEN.indexOf(f) + 1));
      k.addEventListener("click", function () { ton = f; if (werkzeug === "radierer") werkzeug = "pinsel"; zeichneWerkzeuge(); });
      $("farben").appendChild(k);
    });
  }
  function zeichneWerkzeuge() {
    ["fuellen", "pinsel", "radierer"].forEach(function (w) { wk[w].classList.toggle("an", w === werkzeug); wk[w].setAttribute("aria-pressed", w === werkzeug); });
    wk.zurueck.disabled = !schritte.length;
    $("malblatt").style.setProperty("--ton", ton);
    $("farben").querySelectorAll(".ton").forEach(function (k) { k.classList.toggle("an", k.dataset.ton === ton); k.setAttribute("aria-pressed", k.dataset.ton === ton); });
  }

  /* ---------- Fertig und Drucken ---------- */
  function fertigesBild(nurLinien) {
    const c = document.createElement("canvas"); c.width = B; c.height = H; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, B, H);
    if (!nurLinien) x.drawImage(farbe, 0, 0);
    x.drawImage(linien, 0, 0); return c;
  }
  async function drucke(nurLinien) {
    if (!rand) return;
    const d = $("druck"); d.src = fertigesBild(nurLinien).toDataURL("image/png");
    try { await d.decode(); } catch (e) {}
    window.print();
  }
  function zeigeFertig() {
    if (!rand) return;
    sichere();
    $("fertig-bild").src = fertigesBild().toDataURL("image/png");
    function k(icon, text, tun, cls) { const b = neu("button", "knopf" + (cls ? " " + cls : "")); b.innerHTML = ICON[icon]; b.appendChild(neu("span", "", K.t(text))); b.addEventListener("click", tun); return b; }
    const zu = function () { $("fertig").hidden = true; };
    const liste = [k("drucken", leer ? "malen.drucken" : "malen.drucken_bunt", function () { drucke(false); }, "gelb")];
    if (!leer) liste.push(k("neu", "malen.drucken_leer", function () { drucke(true); }));
    liste.push(k("weiter", "malen.weiter", zu), k("andere", "malen.andere", function () { location.hash = ""; }, "gruen"));
    if (!leer) liste.push(k("radierer", "malen.neu", function () { merke(); fc.clearRect(0, 0, B, H); leer = true; geaendert(); zu(); }));   // mit „Zurück“ rückholbar
    $("fertig-knoepfe").replaceChildren.apply($("fertig-knoepfe"), liste);
    $("fertig").hidden = false;
    if (!leer) { S.konfetti(); K.spiele("jingle-geschafft.mp3"); if (K.hatStimme("juhu")) K.sprich("", ["stimmen/lucas-juhu.mp3"]); }
  }

  /* ---------- Los ---------- */
  function folgeAdresse() {
    const h = location.hash.slice(1);
    if (M.gueltig(h)) { const n = M.zahlVon(h); if (n !== null) zehn = Math.floor((n - 1) / 10); oeffne(h); }
    else if (id) schliesse();
  }
  K.ladeTexte("de").then(async function () {
    K.baueLeiste({ zurueck: "../index.html" });
    // Im Malblatt führt „Zurück“ zur Auswahl
    document.querySelector(".leiste a").addEventListener("click", function (e) { if (id) { e.preventDefault(); location.hash = ""; } });
    baueWerkzeuge(); zeichneAuswahl();
    window.addEventListener("hashchange", folgeAdresse); folgeAdresse();
    const ids = await speicher("readonly", function (s) { return s.getAllKeys(); }) || [];
    const werte = await speicher("readonly", function (s) { return s.getAll(); }) || [];
    if (ids.length === werte.length) ids.forEach(function (k, i) { if (/^z-\d+$/.test(k)) return; k = k.replace("/2", ""); klein[k] = klein[k] || werte[i].klein; });
    if (!id) zeichneAuswahl();
  });
})();
