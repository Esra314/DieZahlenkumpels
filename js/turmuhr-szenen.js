/* Lucas' Turmuhr – die Szenen aus Lucas' Tag, als SVG (400 × 300).
   Lucas ist immer die vorhandene Figur (bilder/figuren/lucas-film.png), gezeichnet sind nur Möbel und Dinge.
   In keiner Szene hängt eine Uhr: Die Uhrzeit zeigt nur die Turmuhr. */
(function () {
  "use strict";
  const BILD = window.Kumpels.BASIS + "bilder/figuren/lucas-film.png";
  const S = 'stroke="#222" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const D = 'stroke="#222" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

  // Lucas mit den Füßen auf (x, y), Höhe h. dazu: Dinge, die er trägt (in Bildpunkten der Figur, 584 × 866)
  function lucas(x, y, h, dazu, dreh) {
    const f = h / 866;
    return '<g transform="translate(' + (x - 292 * f) + " " + (y - h) + ") scale(" + f + ")" + (dreh ? " rotate(" + dreh + " 292 800)" : "") + '">' +
      '<g class="sz-lucas"><image href="' + BILD + '" width="584" height="866"/>' + (dazu || "") + "</g></g>";
  }
  function fenster(x, y, art) {
    const himmel = { morgen: "#ffe0b8", tag: "#a9dcf5", abend: "#f7a878", nacht: "#28356e" }[art];
    const inhalt = {
      morgen: '<circle cx="35" cy="58" r="17" fill="#ffc93c"/><path d="M35 34v-8M12 44l-6-6M58 44l6-6" stroke="#ffc93c" stroke-width="4" stroke-linecap="round"/>',
      tag: '<circle cx="48" cy="20" r="12" fill="#ffd93c"/><path d="M10 48q0-10 10-10q4-9 13-5q10-2 11 8q8 1 7 7z" fill="#fff"/>',
      abend: '<circle cx="35" cy="56" r="17" fill="#f2603c"/>',
      nacht: '<path d="M44 12a18 18 0 1 0 12 30a15 15 0 0 1-12-30z" fill="#ffe98a"/><circle cx="14" cy="18" r="2.5" fill="#fff"/><circle cx="20" cy="50" r="2" fill="#fff"/><circle cx="58" cy="56" r="2" fill="#fff"/>'
    }[art];
    return '<g transform="translate(' + x + " " + y + ')"><rect width="70" height="66" fill="' + himmel + '"/>' + inhalt +
      '<path d="M35 0V66M0 33H70" stroke="#fff" stroke-width="5"/><rect width="70" height="66" rx="5" fill="none" ' + S + '/><rect x="-7" y="66" width="84" height="9" rx="4" fill="#fff" ' + D + "/></g>";
  }
  function zimmer(wand, boden, streifen) {
    let s = '<rect width="400" height="300" fill="' + wand + '"/>';
    if (streifen) for (let x = 10; x < 400; x += 40) s += '<rect x="' + x + '" width="16" height="225" fill="' + streifen + '"/>';
    return s + '<rect y="225" width="400" height="75" fill="' + boden + '"/><path d="M0 225H400" ' + S + "/>";
  }
  function wiese(oben, unten) {
    return '<rect width="400" height="300" fill="' + oben + '"/><path d="M0 200Q110 165 210 192T400 182V300H0Z" fill="' + unten + '" ' + S + "/>";
  }
  function tisch(y, farbe) {
    return '<path d="M78 ' + (y + 14) + "V300M322 " + (y + 14) + 'V300" stroke="#222" stroke-width="18"/><path d="M78 ' + (y + 14) + "V300M322 " + (y + 14) + 'V300" stroke="#b5733c" stroke-width="11"/>' +
      '<rect x="48" y="' + y + '" width="304" height="22" rx="9" fill="' + farbe + '" ' + S + "/>";
  }
  function dampf(x, y) { return '<g class="sz-dampf" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M' + x + " " + y + 'q-8-9 0-18t0-18"/><path d="M' + (x + 20) + " " + y + 'q-8-9 0-18t0-18"/></g>'; }
  function wolke(x, y, f) { return '<path transform="translate(' + x + " " + y + ") scale(" + f + ')" d="M0 40q-2-18 18-18q6-22 28-16q18-10 28 10q20 0 18 24z" fill="#fff"/>'; }
  const SONNE = '<g class="sz-sonne"><circle cx="0" cy="0" r="24" fill="#ffd93c" ' + D + '/><path d="M0-34V-44M0 34V44M-34 0H-44M34 0H44M24-24l7-7M-24-24l-7-7M24 24l7 7M-24 24l-7 7" stroke="#f2a93a" stroke-width="5" stroke-linecap="round"/></g>';

  // Schlafmaske: verdeckt Lucas' Augen, wenn er schläft
  const MASKE = '<path d="M168 300Q160 236 232 238Q298 232 362 238Q432 236 424 300Q424 380 358 378Q312 376 297 338Q282 376 236 378Q168 380 168 300Z" fill="#7d6bd6" stroke="#222" stroke-width="14"/>' +
    '<path d="M196 306q38 34 74 0M324 306q38 34 74 0" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>';
  const RUCKSACK_GURTE = '<path d="M216 452Q196 500 206 552M380 452Q400 500 388 552" fill="none" stroke="#222" stroke-width="40"/><path d="M216 452Q196 500 206 552M380 452Q400 500 388 552" fill="none" stroke="#3f86ee" stroke-width="24"/>';

  const SZENEN = {
    aufstehen: function () {
      return zimmer("#ffe9c9", "#e0ae7c", "#ffdfb0") + fenster(300, 40, "morgen") +
        '<rect x="22" y="92" width="22" height="160" rx="8" fill="#b5733c" ' + S + '/><rect x="196" y="150" width="18" height="102" rx="8" fill="#b5733c" ' + S + '/>' +
        '<rect x="36" y="180" width="166" height="46" rx="10" fill="#fff" ' + S + '/><rect x="46" y="152" width="58" height="34" rx="14" fill="#fff" ' + S + "/>" +
        '<path d="M112 186Q122 142 158 156Q196 160 202 200V230H100Q92 206 112 186Z" fill="#6fb7f2" ' + S + '/><path d="M124 190q26-20 62 4M116 212h78" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
        lucas(292, 288, 214) + '<g class="sz-gaehn" fill="none" stroke="#f2a93a" stroke-width="6" stroke-linecap="round"><path d="M226 128l-16-10M222 154h-18M358 128l16-10M362 154h18"/></g>';
    },
    fruehstueck: function () {
      return zimmer("#fff3b8", "#f1c08c") + fenster(38, 34, "morgen") + lucas(206, 278, 240) + tisch(214, "#f4a45c") +
        '<path d="M156 178H252Q250 216 222 216H186Q158 216 156 178Z" fill="#5ac8e0" ' + S + '/><ellipse cx="204" cy="178" rx="48" ry="11" fill="#fff" ' + D + '/>' +
        '<g fill="#f2a93a" ' + D + '><circle cx="184" cy="177" r="6"/><circle cx="203" cy="181" r="6"/><circle cx="222" cy="176" r="6"/></g>' +
        '<path d="M282 214V166L292 150H318L328 166V214Z" fill="#fff" ' + S + '/><rect x="284" y="178" width="42" height="20" fill="#7cc6f5"/><path d="M282 166H328" ' + D + '/>' +
        '<path d="M88 214V180H122V214Z" fill="#ffb347" ' + S + '/><path d="M88 188H122" stroke="#222" stroke-width="3"/>';
    },
    schule: function () {
      return wiese("#bfe6f8", "#a7d65f") + wolke(20, 26, .8) + wolke(160, 14, .6) +
        '<path d="M150 118L262 58L374 118Z" fill="#c9553a" ' + S + '/><rect x="164" y="118" width="196" height="122" fill="#f0645a" ' + S + '/>' +
        '<path d="M262 60V28H292L284 38L292 48H262" fill="#ffd93c" ' + D + '/><rect x="236" y="176" width="52" height="64" rx="4" fill="#9a5f35" ' + S + '/><circle cx="276" cy="210" r="4" fill="#ffd93c"/>' +
        '<g fill="#cdeefc" ' + D + '><rect x="180" y="148" width="38" height="36"/><rect x="306" y="148" width="38" height="36"/><path d="M199 148V184M180 166H218M325 148V184M306 166H344"/></g>' +
        '<rect x="208" y="122" width="108" height="30" rx="8" fill="#fff" ' + D + '/><text x="262" y="145" text-anchor="middle" font-family="Lilita One, sans-serif" font-size="24" fill="#222">Schule</text>' +
        '<path d="M262 240Q240 270 200 300H330Q300 270 288 240Z" fill="#f3cfa4" ' + S + "/>" + '<rect x="82" y="128" width="76" height="82" rx="20" fill="#3f86ee" ' + S + '/><rect x="88" y="168" width="64" height="30" rx="8" fill="#ffd93c" ' + D + "/>" + lucas(120, 290, 206, RUCKSACK_GURTE);
    },
    pause: function () {
      return wiese("#bfe6f8", "#b7dd72") + '<g transform="translate(330 48)">' + SONNE + "</g>" + wolke(40, 30, .9) +
        '<path d="M52 292V120H330V292" fill="none" stroke="#222" stroke-width="17"/><path d="M52 292V120H330V292" fill="none" stroke="#e05a6d" stroke-width="10"/>' +
        '<g class="sz-schaukel"><path d="M232 122V252M300 122V252" stroke="#7a5230" stroke-width="4"/><rect x="222" y="250" width="88" height="13" rx="5" fill="#ffd93c" ' + S + "/></g>" +
        lucas(140, 292, 210, '<g transform="translate(-34 500)"><path d="M50 30C36 10 0 14 0 62C0 104 30 124 52 112C74 124 104 104 104 62C104 14 66 10 50 30Z" fill="#e8413c" stroke="#222" stroke-width="13"/><path d="M52 30Q52 8 66-6" fill="none" stroke="#222" stroke-width="13" stroke-linecap="round"/></g>');
    },
    malen: function () {
      return zimmer("#d9f3e4", "#e6b887") + fenster(34, 36, "tag") +
        '<path d="M262 60L222 292M300 60L346 292M282 50V280" stroke="#222" stroke-width="13" stroke-linecap="round"/><path d="M262 60L222 292M300 60L346 292M282 50V280" stroke="#c98a4e" stroke-width="7" stroke-linecap="round"/>' +
        '<rect x="222" y="74" width="122" height="132" fill="#fff" ' + S + '/><rect x="212" y="206" width="142" height="12" rx="4" fill="#c98a4e" ' + S + '/>' +
        '<circle cx="318" cy="100" r="12" fill="#ffd93c"/><path d="M240 196V150L268 126L296 150V196Z" fill="#f0645a"/><path d="M232 154L268 122L304 154" fill="none" stroke="#3f68e0" stroke-width="7" stroke-linecap="round"/><rect x="260" y="170" width="16" height="26" fill="#9a5f35"/><path d="M226 198H340" stroke="#5cc85c" stroke-width="8"/>' +
        lucas(138, 292, 210, '<g class="sz-pinsel"><path d="M556 640L668 452" stroke="#222" stroke-width="30" stroke-linecap="round"/><path d="M556 640L650 482" stroke="#e8a33d" stroke-width="16" stroke-linecap="round"/><path d="M654 478L676 436" stroke="#3f68e0" stroke-width="28" stroke-linecap="round"/></g>');
    },
    mittag: function () {
      return zimmer("#d5efc4", "#eab98a") + fenster(38, 34, "tag") + lucas(206, 278, 240) + tisch(214, "#e2707e") +
        '<ellipse cx="204" cy="208" rx="66" ry="13" fill="#fff" ' + S + '/><path d="M156 204Q160 170 204 168Q248 170 252 204Z" fill="#ffd76a" ' + S + '/><path d="M172 200Q178 178 200 186T238 196M186 178Q206 194 232 180" fill="none" stroke="#d99b2b" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M176 178Q190 156 206 160Q226 156 234 178Q218 188 204 182Q190 188 176 178Z" fill="#e33f36" ' + D + '/><circle cx="196" cy="168" r="7" fill="#a85a32" ' + D + '/><circle cx="215" cy="170" r="7" fill="#a85a32" ' + D + "/>" + dampf(262, 176) +
        '<path d="M108 176V212M100 176V188Q108 196 116 188V176" fill="none" stroke="#222" stroke-width="5" stroke-linecap="round"/><path d="M296 214V174H326V214Z" fill="#bfe6fb" ' + S + "/>";
    },
    hausaufgaben: function () {
      return zimmer("#dfe6ff", "#e0ae7c") + fenster(38, 34, "tag") +
        '<rect x="282" y="78" width="96" height="10" rx="3" fill="#b5733c" ' + D + '/><g ' + D + '><rect x="290" y="42" width="15" height="36" fill="#f25c68"/><rect x="305" y="48" width="13" height="30" fill="#5cdb4f"/><rect x="318" y="40" width="16" height="38" fill="#4ec3db"/><rect x="334" y="50" width="13" height="28" fill="#e09a35"/></g>' +
        lucas(206, 278, 240) + tisch(214, "#c98a4e") +
        '<path d="M138 212L150 178Q178 170 204 182Q230 170 258 178L270 212Q234 202 204 214Q174 202 138 212Z" fill="#fff" ' + S + '/><path d="M204 182V214" ' + D + '/><g stroke="#7aa7e8" stroke-width="4" stroke-linecap="round"><path d="M160 188H190M156 199H190M218 188H248"/></g>' +
        '<g class="sz-stift"><path d="M240 200L286 150" stroke="#222" stroke-width="13" stroke-linecap="round"/><path d="M244 196L284 152" stroke="#ffd93c" stroke-width="7" stroke-linecap="round"/></g>' +
        '<path d="M300 214V184H332V214Z" fill="#f58ab0" ' + S + '/><path d="M306 184L302 154M316 184V148M326 184L332 156" stroke-width="6" stroke="#3f68e0" stroke-linecap="round"/>';
    },
    eis: function () {
      return wiese("#bfe6f8", "#a7d65f") + '<g transform="translate(56 50)">' + SONNE + "</g>" +
        '<path d="M216 128H376V262H216Z" fill="#ffe3ee" ' + S + '/><path d="M206 128L222 72H370L386 128Z" fill="#fff" ' + S + '/><path d="M206 128L222 72H248L238 128ZM272 128L276 72H304L306 128ZM340 128L332 72H358L374 128Z" fill="#f2609a" ' + D + '/>' +
        '<rect x="232" y="140" width="128" height="50" fill="#8a5fc9" ' + D + '/><g ' + D + '><path d="M250 190V170H278V190M284 190V170H312V190M318 190V170H346V190" fill="#fff"/><circle cx="264" cy="166" r="13" fill="#f7a6c4"/><circle cx="298" cy="166" r="13" fill="#9be0c0"/><circle cx="332" cy="166" r="13" fill="#8a5230"/></g><rect x="210" y="190" width="172" height="13" rx="5" fill="#c98a4e" ' + S + "/>" +
        lucas(126, 290, 208, '<g transform="translate(560 560)"><path d="M-34 0L4 120L42 0Z" fill="#e9b262" stroke="#222" stroke-width="13" stroke-linejoin="round"/><path d="M-20 40L26 60M-6 84L34 26" stroke="#b67a30" stroke-width="7"/><circle cx="4" cy="-22" r="46" fill="#f7a6c4" stroke="#222" stroke-width="13"/><circle cx="4" cy="-92" r="38" fill="#fff0b8" stroke="#222" stroke-width="13"/><circle cx="4" cy="-138" r="14" fill="#e8413c" stroke="#222" stroke-width="9"/></g>');
    },
    fussball: function () {
      return wiese("#c5e8f7", "#8fce57") + wolke(30, 34, .8) +
        '<path d="M236 228V110H384V228" fill="none" stroke="#222" stroke-width="15"/><g stroke="#e9f4f8" stroke-width="3"><path d="M256 114V228M278 114V228M300 114V228M322 114V228M344 114V228M366 114V228M240 134H380M240 156H380M240 178H380M240 200H380"/></g><path d="M236 228V110H384V228" fill="none" stroke="#fff" stroke-width="8"/>' +
        lucas(132, 288, 210, "", -5) +
        '<g transform="translate(236 262)"><g class="sz-ball"><circle r="23" fill="#fff" ' + S + '/><path d="M0-10L10-3L6 9H-6L-10-3Z" fill="#222"/><path d="M0-10V-22M10-3L21-7M6 9L13 19M-6 9L-13 19M-10-3L-21-7" ' + D + "/></g></g>";
    },
    baden: function () {
      return zimmer("#c9ecf5", "#8fc7dd") + '<g fill="none" stroke="#a9dbe8" stroke-width="3"><path d="M0 56H400M0 112H400M0 168H400M60 0V225M120 0V225M180 0V225M240 0V225M300 0V225M360 0V225"/></g>' + fenster(38, 26, "abend") +
        '<svg width="400" height="236">' + lucas(196, 294, 250) + "</svg>" +
        '<path d="M66 176H336Q338 274 284 274H118Q64 274 66 176Z" fill="#fff" ' + S + '/><rect x="54" y="166" width="294" height="19" rx="9" fill="#ffe9f2" ' + S + '/><path d="M112 274L98 294M290 274L304 294" stroke="#222" stroke-width="11" stroke-linecap="round"/>' +
        '<g fill="#fff" ' + D + '><circle cx="96" cy="158" r="17"/><circle cx="124" cy="150" r="21"/><circle cx="154" cy="160" r="16"/><circle cx="246" cy="160" r="17"/><circle cx="276" cy="150" r="21"/></g>' +
        '<g transform="translate(304 142)"><path d="M-6 22Q-10-4 16 0Q24 6 40-2Q42 22 20 26Z" fill="#ffd93c" ' + S + '/><circle cx="0" cy="-8" r="13" fill="#ffd93c" ' + S + '/><path d="M-13-8L-24-4L-12 0Z" fill="#f28c3c" ' + D + '/><circle cx="-3" cy="-11" r="2.6" fill="#222"/></g>' +
        '<g class="sz-blasen" fill="#eafaff" fill-opacity=".8" ' + D + '><circle cx="104" cy="112" r="9"/><circle cx="292" cy="98" r="7"/><circle cx="318" cy="66" r="11"/></g>';
    },
    abendessen: function () {
      return zimmer("#f9cfa5", "#c98c62") + fenster(38, 34, "abend") + '<path d="M292 0V44" ' + S + '/><path d="M260 78Q262 44 292 44Q322 44 324 78Z" fill="#f25c68" ' + S + '/><path d="M272 80H312" stroke="#fff0a0" stroke-width="9" stroke-linecap="round"/><path d="M262 84L236 214H348L322 84Z" fill="#fff3a8" opacity=".35"/>' +
        lucas(196, 278, 240) + tisch(214, "#7fb069") +
        '<ellipse cx="198" cy="209" rx="66" ry="11" fill="#fff" ' + S + '/><path d="M150 202Q144 172 176 174H224Q252 172 246 202Z" fill="#d99a55" ' + S + '/><path d="M156 188Q198 176 242 188V198H156Z" fill="#ffd93c" ' + D + '/><circle cx="178" cy="186" r="9" fill="#e8413c" ' + D + '/><circle cx="200" cy="184" r="9" fill="#e8413c" ' + D + '/><circle cx="222" cy="186" r="9" fill="#e8413c" ' + D + "/>" +
        '<path d="M286 214V178H324V214ZM324 186Q340 186 338 198Q336 208 324 206" fill="#4ec3db" ' + S + "/>" + dampf(296, 166);
    },
    vorlesen: function () {
      return zimmer("#5a5f9e", "#7a5a7c") + fenster(38, 34, "nacht") + '<path d="M344 292V112" ' + S + '/><path d="M314 112L326 70H362L374 112Z" fill="#ffd93c" ' + S + '/><ellipse cx="344" cy="118" rx="60" ry="46" fill="#fff3a8" opacity=".3"/><ellipse cx="344" cy="292" rx="26" ry="6" fill="#222"/>' +
        '<path d="M98 292V150Q98 92 156 92H250Q308 92 308 150V292Z" fill="#e0607c" ' + S + '/>' + lucas(203, 296, 216) +
        '<path d="M84 292V204Q84 180 106 180Q128 180 128 204V292Z" fill="#f0849a" ' + S + '/><path d="M278 292V204Q278 180 300 180Q322 180 322 204V292Z" fill="#f0849a" ' + S + '/>' +
        '<path d="M126 250V190Q166 176 203 194Q240 176 280 190V250Q240 238 203 254Q166 238 126 250Z" fill="#3f86ee" ' + S + '/><path d="M203 194V254" ' + S + '/><path d="M240 204l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd93c" ' + D + '/><path d="M150 206Q168 200 186 208M150 220Q168 214 186 222" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>';
    },
    schlafen: function () {
      return zimmer("#3a4580", "#574a78") + fenster(30, 24, "nacht") +
        '<path d="M96 200V108Q96 80 130 80H270Q304 80 304 108V200Z" fill="#b5733c" ' + S + '/><rect x="124" y="104" width="152" height="78" rx="30" fill="#fff" ' + S + "/>" +
        lucas(200, 306, 246, MASKE) +
        '<path d="M84 300V196Q84 178 104 180Q200 198 296 180Q316 178 316 196V300Z" fill="#6fb7f2" ' + S + '/><path d="M84 200Q200 222 316 200V180Q200 200 84 180Z" fill="#fff" ' + S + '/>' +
        '<g fill="#ffe98a"><path d="M130 238l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z"/><path d="M200 250l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z"/><path d="M270 238l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z"/></g>' +
        '<g class="sz-zzz" font-family="Lilita One, sans-serif" fill="#fff" stroke="#222" stroke-width="5" paint-order="stroke"><text x="288" y="104" font-size="26">Z</text><text x="312" y="76" font-size="34">Z</text><text x="342" y="44" font-size="42">Z</text></g>';
    }
  };
  function szene(name) {
    return '<svg class="szene-bild" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">' + SZENEN[name]() + "</svg>";
  }
  window.TurmSzenen = { szene: szene, namen: Object.keys(SZENEN) };
})();
