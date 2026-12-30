'use strict';
// Verlauf: Sollwerte, Zielbereiche und die Wochenauswertung eines Durchgangs

// Zielbereich (Verlauf, unter den EC- und pH-Diagrammen festgelegt), als Band im Diagramm
function zielBand(art) {
  const z = D.einstellungen?.ziele || {}, von = Number(z[art + 'Von']), bis = Number(z[art + 'Bis']);
  if (!(von > 0) || !(bis >= von)) return undefined;
  return { von, bis, text: `Ziel ${art === 'ph' ? fmtPh(von) + ' bis ' + fmtPh(bis) : fmtEc(von) + ' bis ' + fmtEc(bis)}` };
}
// Senkrechte Linien: Blüte (tatsächlich oder nach Soll), Ernte (tatsächlich oder nach Soll) und heute
function verlaufMarker(p) {
  if (!p) return [];
  const s = sollVon(p), m = [];
  const blTag = blueteTag(p);
  if (blTag !== '') m.push({ x: blTag, text: `Blüte ${blTag}`, fest: true, farbe: 'var(--bernstein)' });
  else if (!s.keine && p.status === 'aktiv') m.push({ x: s.bluete, text: `Blüte Soll ${s.bluete}`, farbe: 'var(--bernstein)', dehnen: true });
  if (p.ernte?.datum) m.push({ x: tagVon(p, p.ernte.datum), text: 'Ernte', fest: true, farbe: 'var(--blatt)' });
  else if (!s.keine && p.status === 'aktiv') m.push({ x: s.ernte, text: `Ernte Soll ${s.ernte}`, farbe: 'var(--blatt)', dehnen: true });
  if (p.status === 'aktiv') m.push({ x: tagVon(p, heute()), text: 'heute', farbe: 'var(--akzent)' });
  return m.sort((a, b) => a.x - b.x);
}

// Balkendiagramm mit Beschriftung über jedem Balken
function balkenDiagramm(titel, daten, einheit = '', stellen = 1) {
  const werte = daten.filter(([, v]) => da(v));
  if (!werte.length) return `<div class="karte chart"><strong>${titel}</strong><p class="leise">Keine Daten.</p></div>`;
  const B = chartBreite(), H = B > 720 ? 240 : 200, L = 14, R = B - 14, O = 22, U = H - 28;
  const max = Math.max(...werte.map(([, v]) => Math.abs(v)), 1e-9), min = Math.min(0, ...werte.map(([, v]) => v));
  const y0 = min < 0 ? min : 0, Y = v => U - (v - y0) / (max - y0) * (U - O), schritt = (R - L) / daten.length, bw = Math.min(46, schritt * .68);
  const jede = Math.ceil(daten.length / Math.max(2, Math.floor((R - L) / 46)));
  return `<div class="karte chart"><strong>${titel}</strong><svg viewBox="0 0 ${B} ${H}" role="img" aria-label="${titel}"><line x1="${L}" x2="${R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--linie)"/>${daten.map(([l, v, blass], i) => {
    const x = L + schritt * i + schritt / 2;
    const beschr = i % jede === 0 ? `<text x="${x}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>` : '';
    if (!da(v)) return beschr;
    const oben = Math.min(Y(v), Y(0)), h = Math.max(2, Math.abs(Y(v) - Y(0)));
    return `${beschr}<rect x="${x - bw / 2}" y="${oben}" width="${bw}" height="${h}" rx="4" fill="var(--akzent)" opacity="${blass ? .4 : .85}"><title>${esc(l)}: ${fmt(v, stellen)}${einheit ? ' ' + einheit : ''}</title></rect><text class="balkenwert" x="${x}" y="${oben - 5}" text-anchor="middle">${fmt(v, stellen)}</text>`;
  }).join('')}</svg></div>`;
}

// Daten für die Auswertung: je Pflanze Höhenkurve, Wasserabschnitte und Ansätze (Rechenregeln in rechnen.js)
const auswertungsDaten = ps => ps.map(p => pflanzeDaten({ id: p.id, keimdatum: p.keimdatum, ende: letzterTag(p) || heute() }, D.ereignisse));
// Je Woche seit Keimung der ältesten Pflanze. Zuwachs und Wasser sind Raten je Tag (Anzeige: je Woche), unabhängig vom Mess- und Gießrhythmus.
function wochenDaten(ps) {
  const bezug = aeltestePflanze(ps), ids = ps.map(p => p.id), b0 = tagNr(bezug.keimdatum);
  const ev = D.ereignisse.filter(e => e.pflanzenIds.some(id => ids.includes(id)));
  const rechnung = wochenWerte(auswertungsDaten(ps), b0, tagNr(heute()));
  const s = sollVon(bezug), bl = blueteTag(bezug);
  return rechnung.map(r => {
    const w = r.woche, tagEnde = w * 7;
    return { ...r, n: ev.filter(e => Math.max(1, Math.floor((tagNr(e.datum) - b0) / 7) + 1) === w).length,
      voll: r.tageVoll >= 7, zuwachs: da(r.zuwachsProTag) ? r.zuwachsProTag * 7 : '',
      phase: bl !== '' ? (tagEnde - 6 >= bl ? 'Blüte' : tagEnde < bl ? 'Wuchs' : 'Übergang') : (s.keine ? '' : tagEnde - 6 > s.bluete ? 'Blüte nach Soll' : tagEnde < s.bluete ? 'Wuchs' : 'Übergang') };
  });
}
// Je Phase, mit dem Datum jeder einzelnen Pflanze: Wuchs bis Blütebeginn, Blüte bis Spülbeginn, Spülung bis Ende.
function phasenDaten(ps) {
  const pds = auswertungsDaten(ps), nach = new Map(pds.map(pd => [pd.id, pd]));
  const grenzen = p => {
    const pd = nach.get(p.id), bl = DATUM.test(p.bluete || '') ? tagNr(p.bluete) : null;
    const sp = D.ereignisse.filter(e => e.typ === 'meilenstein' && e.pflanzenIds.includes(p.id) && /sp[üu]l/i.test(e.notiz || '')).map(e => tagNr(e.datum)).sort((a, b) => a - b)[0] ?? null;
    return { keim: pd.keim, bl, sp, ende: pd.ende, aktiv: p.status === 'aktiv' };
  };
  const g = new Map(ps.map(p => [p.id, grenzen(p)]));
  const phasen = [
    ['Wuchs', pd => { const x = g.get(pd.id); return x.bl !== null ? [x.keim, x.bl] : x.aktiv ? [x.keim, x.ende] : null; }],
    ['Blüte', pd => { const x = g.get(pd.id); return x.bl !== null ? [x.bl, x.sp ?? x.ende] : null; }],
    ['Spülung', pd => { const x = g.get(pd.id); return x.sp !== null ? [x.sp, x.ende] : null; }],
  ];
  return phasen.map(([name, zeitraum]) => ({ name, ...zeitraumWerte(pds, zeitraum) })).filter(p => p.pflanzen);
}
// Kleine Veränderung zur Vorwoche
function wDelta(neu, alt, f, st = 2) {
  if (!da(neu) || !da(alt)) return '';
  const d = Math.round((neu - alt) * 100) / 100;
  return d === 0 ? '' : `<small class="delta ${d > 0 ? 'plus' : 'minus'}">${d > 0 ? '+' : '−'}${f(Math.abs(d), st)}</small>`;
}
// Spaltenkopf mit Kurzform; die ausgeschriebene Bezeichnung steht als Tooltip und für die Handy-Karten (data-voll)
const kopf2 = (kurz, voll, c = 'zahl') => `<th scope="col" class="${c}" data-voll="${esc(voll)}"><abbr title="${esc(voll)}">${kurz}</abbr></th>`;
const kopfFest = (text, c = '') => `<th scope="col" rowspan="2" class="${c}">${text}</th>`;
const kopfGruppe = (text, n) => `<th scope="colgroup" colspan="${n}" class="spaltengruppe">${text}</th>`;
function seiteWochen(alle) {
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  const kopf = `<label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label><p></p>`;
  if (!ps.length) return kopf + '<p class="karte">Keine Pflanzen in diesem Durchgang.</p>';
  const z = wochenDaten(ps), phasen = phasenDaten(ps);
  const fe = v => fmtEc(v), fp = v => fmtPh(v);
  const zahl = (v, st = 1) => da(v) ? fmt(v, st) : '';
  const vor = {}; // letzte vollständige Woche mit Werten
  const phasenTabelle = phasen.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle auswtabelle phasentabelle kartentabelle"><thead><tr>${kopfFest('Phase')}${kopfFest('Pflanzen', 'zahl')}${kopfFest('Tage Ø', 'zahl')}${kopfFest('Ansätze', 'zahl')}${kopfGruppe('Wasser', 1)}${kopfGruppe('Nährlösung', 2)}${kopfGruppe('Wachstum', 1)}${kopfGruppe('Runoff', 2)}</tr>
    <tr>${kopf2('L/Pfl./Tag', 'Liter je Pflanze und Tag')}${kopf2('Ø EC', 'Ø EC im Ansatz')}${kopf2('Ø pH', 'Ø pH im Ansatz')}${kopf2('cm/Wo.', 'Zuwachs in cm je Woche')}${kopf2('Ø EC', 'Runoff Ø EC')}${kopf2('Ø pH', 'Runoff Ø pH')}</tr></thead><tbody>
    ${phasen.map(p => `<tr><td class="tdat">${p.name}</td><td class="zahl">${p.pflanzen}</td><td class="zahl">${fmt(p.tageMittel, 0)}</td><td class="zahl">${p.ansaetze || ''}</td><td class="zahl">${zahl(p.literProPflanzeTag, 2)}</td><td class="zahl">${da(p.ec) ? fmtEc(p.ec) : ''}</td><td class="zahl">${da(p.ph) ? fmtPh(p.ph) : ''}</td><td class="zahl">${da(p.zuwachsProTag) ? fmt(p.zuwachsProTag * 7, 1) : ''}</td><td class="zahl">${da(p.runoffEc) ? fmtEc(p.runoffEc) : ''}</td><td class="zahl">${da(p.runoffPh) ? fmtPh(p.runoffPh) : ''}</td></tr>`).join('')}</tbody></table></div>
    <p class="leise">Jede Pflanze zählt mit ihren eigenen Daten: Wuchs bis zum Blütedatum, Blüte bis zum Meilenstein „Spülen begonnen“ (sonst bis zum Ende), Spülung danach. Pflanzen ohne Blütedatum zählen nur im Wuchs, solange sie aktiv sind. Die Werte hängen nicht davon ab, wann gegossen oder gemessen wurde.</p>` : '<p class="karte leise">Für die Auswertung nach Phase fehlt bei den Pflanzen das Blütedatum.</p>';
  const tabelle = `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle auswtabelle wochentabelle kartentabelle"><thead><tr>${kopfFest('Woche')}${kopfFest('Phase')}${kopfFest('Einträge', 'zahl')}${kopfFest('Ansätze', 'zahl')}${kopfGruppe('Wasser', 2)}${kopfGruppe('Nährlösung', 2)}${kopfGruppe('Wachstum', 2)}${kopfGruppe('Runoff', 2)}</tr>
    <tr>${kopf2('Gesamt (L)', 'Liter gesamt')}${kopf2('L/Pfl./Tag', 'Liter je Pflanze und Tag')}${kopf2('Ø EC', 'Ø EC im Ansatz')}${kopf2('Ø pH', 'Ø pH im Ansatz')}${kopf2('Höhe (cm)', 'Höhe in cm am Wochenende')}${kopf2('cm/Wo.', 'Zuwachs in cm je Woche')}${kopf2('Ø EC', 'Runoff Ø EC')}${kopf2('Ø pH', 'Runoff Ø pH')}</tr></thead><tbody>
    ${z.map(w => { const v = { ...vor };
      if (w.voll) { if (da(w.ec)) vor.ec = w.ec; if (da(w.ph)) vor.ph = w.ph; }
      const pfeil = (neu, alt, f) => w.voll ? wDelta(neu, alt, f) : '';
      const zu = da(w.zuwachs) ? `${w.zuwachsGemessen ? '' : `<span title="In dieser Woche nicht gemessen, aus den Messungen davor und danach berechnet">≈ </span>`}${w.zuwachs > 0 ? '+' : w.zuwachs < 0 ? '−' : ''}${fmt(Math.abs(w.zuwachs), 1)}` : '';
      return `<tr class="${w.n ? '' : 'leertag'} ${w.voll ? '' : 'unvollstaendig'}"><td class="tdat">Woche ${w.woche}${w.voll ? '' : `<small class="leise teilwoche">${w.tageVoll} von 7 Tagen</small>`}</td><td>${esc(w.phase)}</td><td class="zahl">${w.n || ''}</td><td class="zahl">${w.ansaetze || ''}</td><td class="zahl">${w.literSumme ? fmt(w.literSumme, 1) : ''}</td><td class="zahl">${zahl(w.literProPflanzeTag, 2)}</td>
      <td class="zahl">${da(w.ec) ? fmtEc(w.ec) + pfeil(w.ec, v.ec, fe) : ''}</td><td class="zahl">${da(w.ph) ? fmtPh(w.ph) + pfeil(w.ph, v.ph, fp) : ''}</td>
      <td class="zahl">${zahl(w.hoehe)}</td><td class="zahl">${zu}</td>
      <td class="zahl">${da(w.runoffEc) ? fmtEc(w.runoffEc) : ''}</td><td class="zahl">${da(w.runoffPh) ? fmtPh(w.runoffPh) : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="leise">Woche 1 beginnt mit der Keimung der ältesten Pflanze, jüngere Pflanzen zählen erst ab ihrer eigenen Keimung. Zuwachs und Wasser sind auf Tage umgerechnet, dann auf die Woche hochgerechnet: Ein Gießabstand von drei oder vier Tagen verfälscht sie nicht. Ø EC und Ø pH sind nach Litern gewichtet. Wochen mit weniger als 7 Tagen sind blass und ohne Pfeil. Die Pfeile zeigen die Veränderung zur letzten vollständigen Woche mit Werten. Gepunktet unterstrichene Spaltennamen sind Kurzformen, der Tooltip nennt die ganze Bezeichnung.</p>`;
  const bal = f => z.map(w => ['W' + w.woche, f(w), !w.voll]);
  return kopf + `<h2>Nach Phase</h2>` + phasenTabelle + `<h2>Wochen im Überblick</h2>` + tabelle +
    balkenDiagramm('Wasser je Pflanze und Tag (Liter)', bal(w => w.literProPflanzeTag || ''), 'L', 2) +
    balkenDiagramm('Höhenzuwachs je Woche (cm)', bal(w => w.zuwachs)) +
    balkenDiagramm('Ø EC im Ansatz je Woche', bal(w => w.ec), '', 2);
}

// Karte unter den Diagrammen: wie viele Werte liegen im Zielbereich, dazu die Eingabe des Bereichs
function zielKarte(ev) {
  const z = D.einstellungen?.ziele || {};
  const zeile = (art, label, f) => {
    const b = zielBand(art);
    if (!b) return '';
    const werte = ev.flatMap(e => [e.ansatz?.[art], e.werte[art]]).filter(v => da(v) && !isNaN(Number(v))).map(Number);
    if (!werte.length) return `<li>${label}: noch keine Werte</li>`;
    const drin = werte.filter(v => v >= b.von && v <= b.bis).length, anteil = Math.round(drin / werte.length * 100);
    return `<li><b>${label}</b> ${drin} von ${werte.length} Werten im Bereich ${f(b.von)} bis ${f(b.bis)} <span class="${anteil >= 80 ? 'zielgut' : anteil >= 50 ? 'zielmittel' : 'zielschlecht'}">(${anteil} %)</span></li>`;
  };
  const stand = [zeile('ph', 'pH', fmtPh), zeile('ec', 'EC', fmtEc)].join('');
  const gesetzt = zielBand('ph') || zielBand('ec');
  return `<div class="karte zielkarte"><strong>Zielbereich für pH und EC</strong>
    ${stand ? `<ul class="zielstand">${stand}</ul><p class="leise">Gezählt werden Ansätze und Tankmessungen dieses Durchgangs.</p>` : '<p class="leise">Noch nicht festgelegt. Mit einem Bereich siehst du ihn als grünes Band in den Diagrammen und wie oft deine Werte darin liegen.</p>'}
    <details data-merk="ziele" ${offen.has('ziele') ? 'open' : ''}><summary>${gesetzt ? 'Bereich ändern' : 'Bereich festlegen'}</summary>
    <form data-form="ziele"><p class="leise">Leer lassen, um den Bereich auszublenden.</p>
      <div class="raster ziel4">${zfeld('pH von', 'name="phVon" placeholder="z. B. 5,8"', z.phVon)}${zfeld('pH bis', 'name="phBis" placeholder="z. B. 6,3"', z.phBis)}
        ${zfeld('EC von', 'name="ecVon" placeholder="z. B. 1,0"', z.ecVon)}${zfeld('EC bis', 'name="ecBis" placeholder="z. B. 1,8"', z.ecBis)}</div>
      <div class="formaktionen"><button class="haupt">Speichern</button></div></form></details></div>`;
}
