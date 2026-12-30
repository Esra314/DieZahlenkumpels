/* Die Zahlenkumpels – gemeinsame Spiel-Bausteine (Obst, Konfetti, Sterne, Bildschirme) */
(function () {
  "use strict";
  const K = window.Kumpels;
  const BASIS = K.BASIS;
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
    img.src = BASIS + "bilder/obst/" + art + ".png";
    box.appendChild(img);
    return box;
  }

  function zufall(von, bis) { return von + Math.floor(Math.random() * (bis - von + 1)); }
  function mische(liste) {
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
    return liste;
  }
  function zeige(id) {
    document.querySelectorAll(".bildschirm").forEach(function (b) { b.classList.toggle("aktiv", b.id === id); });
  }

  function konfetti() {
    const box = document.getElementById("sterne");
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
    const box = document.getElementById("sterne");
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


  /* ---------- Sterne ----------
     Ohne Fehler 5 Sterne, jeder Fehler kostet einen Stern, mindestens 1.
     Gespeichert wird nur der beste Wert je Spiel und Stufe, nur auf diesem Gerät. */
  const STERNE_SPEICHER = "zk-sterne";
  function sterneFuer(fehler) { return Math.max(1, 5 - fehler); }
  function leseSterne() { try { return JSON.parse(localStorage.getItem(STERNE_SPEICHER) || "{}"); } catch (e) { return {}; } }
  function speichereSterne(spiel, stufe, n) {
    const alle = leseSterne(); alle[spiel] = alle[spiel] || {};
    const neuerRekord = n > (alle[spiel][stufe] || 0);
    if (neuerRekord) { alle[spiel][stufe] = n; try { localStorage.setItem(STERNE_SPEICHER, JSON.stringify(alle)); } catch (e) {} }
    return neuerRekord;
  }
  const STERN_VOLL = '<svg class="stern-voll" viewBox="0 0 24 24"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z" fill="#FFD21F" stroke="#222" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const STERN_LEER = '<svg class="stern-leer" viewBox="0 0 24 24"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z" fill="#fff" fill-opacity=".6" stroke="#222" stroke-width="1.6" stroke-linejoin="round" stroke-dasharray="2 1.5"/></svg>';
  function sterneHTML(n) { let h = ""; for (let i = 0; i < 5; i++) h += i < n ? STERN_VOLL : STERN_LEER; return h; }
  // Von der Spiele-Seite kommt die Station mit (?stufe=mittel): dieser Knopf leuchtet, alle anderen bleiben offen.
  // Er startet nicht von selbst, weil Lucas auf manchen Geräten erst nach einer Berührung sprechen darf.
  let wunschStufe = new URLSearchParams(location.search).get("stufe");
  // Zeigt die besten Sterne auf den Stufen-Knöpfen (.stufe[data-stufe])
  function zeigeStufenSterne(spiel) {
    const alle = leseSterne()[spiel] || {};
    document.querySelectorAll(".stufe").forEach(function (b) {
      let box = b.querySelector(".stufe-sterne");
      if (!box) { box = document.createElement("span"); box.className = "stufe-sterne"; b.appendChild(box); }
      box.innerHTML = sterneHTML(alle[b.dataset.stufe] || 0);
      b.classList.toggle("dran", b.dataset.stufe === wunschStufe);
    });
  }
  // Endbildschirm: Sterne nacheinander einblenden
  function zeigeEndSterne(box, n) {
    wunschStufe = null;
    zeigeWeiter();
    box.innerHTML = sterneHTML(n);
    Array.from(box.children).forEach(function (s, i) { s.style.animationDelay = (i * 0.18) + "s"; });
  }

  // „Weiter“ führt vom Endbildschirm zurück auf den Lernweg, dort leuchtet die nächste Station
  function zeigeWeiter() {
    const nochmal = document.getElementById("nochmal");
    if (!nochmal || document.getElementById("weiter")) return;
    const a = document.createElement("a");
    a.id = "weiter"; a.className = "knopf gruen"; a.href = "index.html";
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 13h12.17l-5.59 5.59L12 20l8-8-8-8-1.41 1.41L16.17 11H4z"/></svg>';
    a.prepend(K.t("spiele.auswahl.weiter"));
    nochmal.classList.remove("gruen");
    nochmal.before(a);
  }

  /* ---------- Zahlen als Figuren ----------
     Der Stern gehört zur ganzen Zahl, nicht zur Ziffer: Ist eine mehrstellige Zahl eine Primzahl
     (11, 13, 17 …), tragen alle ihre Figuren den Stern, sonst keine (12, 15, 20 …). */
  function istPrim(n) {
    if (n < 2) return false;
    for (let t = 2; t * t <= n; t++) if (n % t === 0) return false;
    return true;
  }
  // Bildpfade der Figuren einer Zahl, z. B. 13 -> [zahl-1-stern.png, zahl-3.png]
  function figurBilder(n) {
    const prim = istPrim(n);
    return String(n).split("").map(function (z) {
      const hatStern = istPrim(Number(z));                   // so ist die Figur gezeichnet
      const art = hatStern === prim ? "" : prim ? "-stern" : "-ohne";
      return BASIS + "bilder/figuren/zahl-" + z + art + ".png";
    });
  }
  // Zeichnet die Zahl in box: eine Figur je Ziffer, nebeneinander
  function zahlBild(n, box) {
    box.innerHTML = "";
    const bilder = figurBilder(n);
    box.classList.toggle("zweistellig", bilder.length === 2);
    bilder.forEach(function (pfad) {
      const img = document.createElement("img");
      img.src = pfad; img.alt = ""; img.draggable = false;
      box.appendChild(img);
    });
  }

  window.Spiel = { istPrim: istPrim, figurBilder: figurBilder, zahlBild: zahlBild, sterneFuer: sterneFuer, leseSterne: leseSterne, speichereSterne: speichereSterne,
    sterneHTML: sterneHTML, zeigeStufenSterne: zeigeStufenSterne, zeigeEndSterne: zeigeEndSterne, OBST_SVG: OBST_SVG, STERN_SVG: STERN_SVG, obstBild: obstBild,
    zufall: zufall, mische: mische, zeige: zeige, konfetti: konfetti, sterne: sterne };
})();
