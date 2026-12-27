'use strict';
// Export, Sicherung, Bericht
const exp = { durchgang:'', von:'', bis:'' };

function download(name, inhalt, typ) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// Excel-tauglich: Semikolon, Dezimalkomma, BOM, keine Formeln aus Texten
function tabelle(kopf, zeilen) {
  const zelle = v => {
    let s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '');
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return '﻿' + [kopf, ...zeilen].map(z => z.map(zelle).join(';')).join('\r\n');
}
const dg = p => p ? p.durchgang : '';
const exportPflanzenIds = () => exp.durchgang ? D.pflanzen.filter(p => p.durchgang === exp.durchgang).map(p => p.id) : D.pflanzen.map(p => p.id);
function exportEreignisse() {
  const ids = exportPflanzenIds();
  return sortiert().reverse().filter(e => e.pflanzenIds.some(id => ids.includes(id)) && (!exp.von || e.datum >= exp.von) && (!exp.bis || e.datum <= exp.bis));
}
const name = (liste, id) => finde(liste, id)?.name || '';
const typName = t => TYPEN[t] || t;
const ansatzSpalten = a => [a.liter, a.ec, a.ph, a.ecWasser, ...D.produkte.map(pr => a.posten?.find(x => x.produktId === pr.id)?.menge)];
const ansatzKopf = () => ['Ansatz L', 'Ansatz EC', 'Ansatz pH', 'Ausgangs-EC', ...D.produkte.map(p => `${p.name} ${p.einheit}`)];

const CSVS = {
  eintraege: ['Einträge', 'Eine Zeile pro Eintrag', () => tabelle(
    ['Datum', 'Zeit', 'Art', 'Pflanzen', 'Durchgang', ...ansatzKopf(), ...WERTE.map(w => w[1]), 'Grund', 'Notiz', 'Fotos', 'Foto-Dateinamen'],
    exportEreignisse().map(e => { const ps = e.pflanzenIds.map(id => finde('pflanzen', id)).filter(Boolean), a = e.ansatz || {};
      return [datumZahl(e.datum), e.zeit, typName(e.typ), ps.map(p => p.name).join(', '), [...new Set(ps.map(dg))].join(', '), ...ansatzSpalten(a), ...WERTE.map(([k]) => e.werte[k]), a.grund, e.notiz, e.fotos.length || '', e.fotos.map(f => f.original || f.datei).join('; ')]; })),
  ],
  pflanzeneintraege: ['Je Pflanze', 'Eine Zeile pro Pflanze und Eintrag, mit Tag und Woche', () => { const ids = exportPflanzenIds(); return tabelle(
    ['Datum', 'Zeit', 'Art', 'Pflanze', 'Durchgang', 'Tag', 'Woche', 'Höhe cm', 'Gießen L', 'Runoff EC', 'Runoff pH', ...ansatzKopf(), ...WERTE.map(w => w[1]), 'Grund', 'Notiz', 'Pflanzennotiz'],
    exportEreignisse().flatMap(e => e.pflanzenIds.filter(id => ids.includes(id)).map(id => {
      const p = finde('pflanzen', id), w = e.proPflanze[id] || {}, a = e.ansatz || {}, t = p ? tagVon(p, e.datum) : '';
      return [datumZahl(e.datum), e.zeit, typName(e.typ), p?.name, dg(p), t, t > 0 ? Math.ceil(t / 7) : '', w.hoehe, w.liter, w.runoffEc, w.runoffPh, ...ansatzSpalten(a), ...WERTE.map(([k]) => e.werte[k]), a.grund, e.notiz, w.notiz];
    }))); }],
  pflanzen: ['Pflanzen und Ernte', 'Stammdaten, Gewichte, Bewertungen', () => { const ids = exportPflanzenIds(); return tabelle(
    ['Pflanze', 'Sorte', 'Durchgang', 'Keimdatum', 'Status', 'Saatgut', 'Wuchs', 'Blütebeginn', 'Blüte ab Tag', 'Schrank', 'Medium', 'Topf L', 'Ernte am', 'Tage bis Ernte', 'Nass g', 'Trocken g', 'Trocknungsverlust %', 'Trocknungstage', ...NOTEN.map(n => n[1]), 'Erntenotiz'],
    D.pflanzen.filter(p => ids.includes(p.id)).sort((a, b) => a.keimdatum.localeCompare(b.keimdatum)).map(p => { const e = p.ernte || {};
      return [p.name, name('sorten', p.sorteId), p.durchgang, datumZahl(p.keimdatum), p.status, finde('chargen', p.chargeId) ? saatgutName(finde('chargen', p.chargeId)) : '', p.wuchs, p.bluete ? datumZahl(p.bluete) : '', blueteTag(p), schrankVon(p), p.medium, p.topf, e.datum ? datumZahl(e.datum) : '', e.datum ? tagVon(p, e.datum) : '', e.nass, e.trocken,
        e.nass > 0 && e.trocken >= 0 && da(e.trocken) ? Math.round((1 - e.trocken / e.nass) * 1000) / 10 : '', e.tage, ...NOTEN.map(([k]) => e[k]), e.notiz]; })); }],
  auswertung: ['Auswertung', 'Ertrag und Kennzahlen je Pflanze', () => { const ids = exportPflanzenIds(); return tabelle(
    ['Pflanze', 'Sorte', 'Durchgang', 'Schrank', 'Medium', 'Topf L', 'Keimdatum', 'Erntedatum', 'Tage bis Ernte', 'Nass g', 'Trocken g', 'Trocknungsverlust %', 'g pro Tag', 'Liter (Anteil)', 'g pro Liter', 'g pro L Topf', 'Max. Höhe cm', ...NOTEN.map(n => n[1]), 'Ø Note'],
    alleErnten().filter(x => ids.includes(x.p.id)).map(x => [x.name, x.sorte, x.durchgang, x.schrank, x.medium, x.topf, datumZahl(x.keimdatum), x.ernte ? datumZahl(x.ernte) : '', x.tage, x.nass, x.trocken,
      x.verlust === '' ? '' : Math.round(x.verlust * 10) / 10, x.proTag === '' ? '' : Math.round(x.proTag * 100) / 100, x.liter === '' ? '' : Math.round(x.liter * 10) / 10, x.proLiter === '' ? '' : Math.round(x.proLiter * 100) / 100, x.proTopf === '' ? '' : Math.round(x.proTopf * 10) / 10,
      x.hoehe, ...NOTEN.map(([k]) => x.noten[k]), x.note === '' ? '' : Math.round(x.note * 10) / 10])); }],
  saatgut: ['Saatgut', 'Bestand, Eltern, Generation, Keimtest', () => tabelle(
    ['Bezeichnung', 'Sorte', 'Samenart', 'Herkunft', 'Bezugsquelle', 'Chargennummer', 'Datum', 'Mutter', 'Vater', 'Generation', 'Menge', 'Gepflanzt', 'Entnommen', 'Bestand', 'Preis €', 'Lagerort', 'Keimtest eingelegt', 'gekeimt', 'Keimrate %', 'Getestet am', 'Notiz'],
    [...D.chargen].sort((a, b) => (finde('sorten', a.sorteId)?.name || '').localeCompare(finde('sorten', b.sorteId)?.name || '', 'de')).map(c => { const s = finde('sorten', c.sorteId);
      return [saatgutName(c), s?.name, c.samenart, c.herkunft, c.bezug, c.chargennr, c.datum ? datumZahl(c.datum) : '', c.mutter ?? s?.mutter, c.vater ?? s?.vater, generationVon(c), c.anzahl, gepflanzt(c), entnommen(c), bestand(c), c.preis, c.lagerort,
        c.getestet, c.gekeimt, keimrate(c) === '' ? '' : Math.round(keimrate(c) * 10) / 10, c.keimtestDatum ? datumZahl(c.keimtestDatum) : '', c.notiz]; })),
  ],
  sorten: ['Sorten', 'Stammdaten, Abstammung, Bestand', () => tabelle(
    ['Name', 'Kürzel', 'Züchter', 'Typ', 'Mutter', 'Vater', 'Generation', 'Blüte ab Tag (Soll)', 'Ernte Tag (Soll)', 'Höhe', 'Ertrag', 'THC', 'CBD', 'Aroma', 'Archiviert', 'Saatgut', 'Samen im Bestand', 'Pflanzen', 'Beschreibung', 'Notiz'],
    alleSortenSortiert().map(s => { const z = sortenZahlen(s);
      return [s.name, s.kuerzel, s.zuechter, sorteTyp(s) === 'photo' ? 'photoperiodisch' : 'autoflower', s.mutter, s.vater, s.generation, s.blueteSoll, s.ernteSoll, s.hoehe, s.ertrag, s.thc, s.cbd, s.aroma, s.archiviert ? 'ja' : '', z.ch.length, z.bestand, z.pf.length, s.beschreibung, s.notiz]; })),
  ],
};

function seiteExport() {
  const alle = [...new Set(neuesteZuerst().map(p => p.durchgang))];
  if (exp.durchgang && !alle.includes(exp.durchgang)) exp.durchgang = '';
  return `<h2>Export und Sicherung</h2>
  <div class="karte"><strong>Auswahl für CSV und Bericht</strong>
    <div class="raster filter" style="margin-top:10px"><label>Durchgang<select data-exp="durchgang"><option value="">Alle</option>${alle.map(d => `<option ${d === exp.durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
      ${feld('Einträge von', 'data-exp="von"', exp.von, 'date')}${feld('bis', 'data-exp="bis"', exp.bis, 'date')}</div>
    <p class="leise">${exportEreignisse().length} Einträge in der Auswahl. Pflanzen und Ernte folgen nur dem Durchgang, Sorten und Saatgut sind immer vollständig.</p>
    <div class="exporte">${Object.entries(CSVS).map(([k, [titel, text]]) => `<button data-csv="${k}">${titel}<small>${text}</small></button>`).join('')}
      <button data-bericht class="haupt">Bericht zum Drucken<small>Durchgang mit Verlauf, als PDF speicherbar</small></button></div>
    <p class="leise">Ansatz-Mengen stehen bei „Je Pflanze“ in jeder Zeile der beteiligten Pflanzen, also nicht über Pflanzen aufsummieren.</p></div>
  <div class="karte"><strong>Sicherung</strong>
    <div class="exporte"><a class="knopf" href="/api/backup" download>Komplett mit Fotos (ZIP)<small>daten.json und alle Fotos</small></a>
      <button id="json">Nur Daten (JSON)<small>ohne Fotos, zum Wiederherstellen unten</small></button></div>
    <p class="leise">Ältere Stände (täglich automatisch) und vor jeder Wiederherstellung der Stand davor:</p>
    <div id="sicherungen"><p class="leise">Lade Sicherungen …</p></div>
    <label>ZIP wiederherstellen (Daten und Fotos, ersetzt alles)<input type="file" id="importzip" accept=".zip,application/zip"></label>
    <label>Nur JSON wiederherstellen (ersetzt alles)<input type="file" id="import" accept=".json,application/json"></label></div>
  ${seiteDatenpruefung()}
  <div class="karte"><button id="leeren">Pflanzen, Einträge und Saatgut löschen</button><p class="leise">Produkte, Sorten, Schränke und Rezeptvorlagen bleiben erhalten.</p></div>
  <p class="leise">GrownLog ${esc(versionText())}</p>`;
}

/* ---------- Bericht ---------- */
function eintragText(e) {
  const a = e.ansatz, z = [];
  if (a) {
    z.push([mit(a.liter, 'L'), da(a.ec) ? 'EC ' + fmtEc(a.ec) : '', da(a.ph) ? 'pH ' + fmtPh(a.ph) : '', da(a.ecWasser) ? 'Wasser-EC ' + fmtEc(a.ecWasser) : ''].filter(Boolean).join(', '));
    if (a.posten.length) z.push(a.posten.map(p => { const pr = finde('produkte', p.produktId); return `${pr?.name || '?'} ${mit(p.menge, pr?.einheit || '', 3)}${p.prozent ? ` (${mit(p.prozent, '%')})` : ''}`; }).join(', '));
    if (a.grund) z.push('Warum: ' + a.grund);
  }
  const w = WERTE.filter(([k]) => da(e.werte[k])).map(([k, l]) => `${l} ${k === 'ec' ? fmtEc(e.werte[k]) : k === 'ph' ? fmtPh(e.werte[k]) : fmt(e.werte[k])}`);
  if (w.length) z.push(w.join(', '));
  for (const [id, p] of Object.entries(e.proPflanze)) {
    const t = [mit(p.hoehe, 'cm'), mit(p.liter, 'L'), da(p.runoffEc) ? 'Runoff-EC ' + fmtEc(p.runoffEc) : '', da(p.runoffPh) ? 'Runoff-pH ' + fmtPh(p.runoffPh) : '', p.notiz].filter(Boolean);
    if (t.length) z.push(`${name('pflanzen', id) || '?'}: ${t.join(', ')}`);
  }
  if (e.notiz) z.push(e.notiz);
  return z;
}
function seiteBericht() {
  const alle = waehleDurchgang(), gruppe = alle.includes(exp.durchgang) ? exp.durchgang : durchgang;
  const ps = D.pflanzen.filter(p => p.durchgang === gruppe).sort((a, b) => a.keimdatum.localeCompare(b.keimdatum));
  if (!ps.length) return '<div class="bericht"><p class="karte">Keine Pflanzen zum Berichten.</p></div>';
  const ids = ps.map(p => p.id), bezug = aeltestePflanze(ps);
  const ev = sortiert().reverse().filter(e => e.pflanzenIds.some(id => ids.includes(id)) && (!exp.von || e.datum >= exp.von) && (!exp.bis || e.datum <= exp.bis));
  const punkte = p => ev.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => [tagVon(p, e.datum), e.proPflanze[p.id].hoehe]);
  const liter = literSumme(ev);
  const geerntet = ps.filter(p => Number(p.ernte?.trocken) > 0), summe = geerntet.reduce((s, p) => s + Number(p.ernte.trocken), 0);
  const bis = ev.at(-1)?.datum || '';
  const kachel = (titel, wert, klein = '') => `<div><small>${titel}</small><b>${wert}</b>${klein ? `<span>${klein}</span>` : ''}</div>`;
  let woche = null;
  const zeilen = ev.map(e => {
    const w = Math.ceil(tagVon(bezug, e.datum) / 7), kopf = w !== woche ? `<tr class="woche"><th colspan="4">Woche ${w}</th></tr>` : '';
    woche = w;
    return `${kopf}<tr><td>${datumZahl(e.datum)}</td><td class="zahl">${tagVon(bezug, e.datum)}</td><td>${esc(typName(e.typ))}</td><td>${eintragText(e).map(esc).join('<br>')}${e.fotos.length ? `<span class="berichtfotos">${e.fotos.slice(0, 4).map(f => `<img src="/fotos/${esc(f.datei)}" alt="">`).join('')}</span>` : ''}</td></tr>`;
  }).join('');
  return `<div class="bericht">
    <div class="leiste"><button class="haupt" id="drucken">Drucken oder als PDF speichern</button><button data-zurueck>Zurück</button></div>
    <header class="berichtkopf"><h1>${esc(einstellungen().name)}: ${esc(gruppe)}</h1>
    <p class="leise">Bericht vom ${datumZahl(heute())}${exp.von || exp.bis ? `, Einträge ${exp.von ? 'ab ' + datumZahl(exp.von) : ''} ${exp.bis ? 'bis ' + datumZahl(exp.bis) : ''}` : ''}</p></header>
    <div class="bkennzahlen">
      ${kachel('Pflanzen', ps.length, `${ps.filter(p => p.status === 'geerntet').length} geerntet`)}
      ${kachel('Zeitraum', `${datumZahl(bezug.keimdatum)}${bis ? ' bis ' + datumZahl(bis) : ''}`, bis ? `${tagVon(bezug, bis)} Tage ab Keimung` : '')}
      ${kachel('Einträge', ev.length, liter ? `${mit(liter, 'L', 1)} angesetzt` : '')}
      ${geerntet.length ? kachel('Ertrag trocken', mit(summe, 'g', 0), `Ø ${mit(summe / geerntet.length, 'g', 1)} je Pflanze`) : ''}</div>
    <h2>Pflanzen</h2>
    <table class="pflanzentab"><thead><tr><th>Pflanze</th><th>Sorte</th><th>Medium, Topf</th><th>Keimung</th><th>Status</th><th class="zahl">Nass g</th><th class="zahl">Trocken g</th><th>Bewertung</th></tr></thead><tbody>
    ${ps.map(p => { const e = p.ernte || {}; return `<tr><td><b>${esc(p.name)}</b></td><td>${esc(name('sorten', p.sorteId))}</td><td>${[esc(p.medium), topfText(p)].filter(Boolean).join(', ')}</td><td>${datumZahl(p.keimdatum)}</td><td>${esc(p.status)}${e.datum ? `<br>geerntet ${datumZahl(e.datum)}` : ''}</td>
      <td class="zahl">${fmt(e.nass)}</td><td class="zahl">${fmt(e.trocken)}</td><td>${NOTEN.filter(([k]) => da(e[k])).map(([k, l]) => `${l} ${e[k]}`).join(', ')}</td></tr>`; }).join('')}</tbody></table>
    ${diagramm('Höhe (cm)', ps.map(p => ({ name: p.name, farbe: farbeVon(p.id), punkte: punkte(p) })))}
    <h2>Einträge</h2>
    <table class="eintraege"><thead><tr><th>Datum</th><th class="zahl">Tag</th><th>Art</th><th>Inhalt</th></tr></thead><tbody>${zeilen}</tbody></table>
    <p class="berichtfuss leise">Erstellt mit GrownLog ${esc(FRONT_VERSION)}</p>
  </div>`;
}

/* ---------- Ereignisse ---------- */
async function exportKlick(b) {
  const d = b.dataset;
  if (d.csv) download(`grownlog-${d.csv}-${heute()}.csv`, CSVS[d.csv][2](), 'text/csv');
  else if (b.id === 'json') download(`grownlog-daten-${heute()}.json`, JSON.stringify({ ...D, appVersion: FRONT_VERSION, exportiertAm: new Date().toISOString() }, null, 1), 'application/json');
  else if ('bericht' in d) location.hash = 'bericht';
  else if ('zurueck' in d) location.hash = 'stamm';
  else if (b.id === 'drucken') { // Dateiname des PDFs: Titel der Seite
    const alt = document.title; document.title = `GrownLog Bericht ${$('.bericht h1')?.textContent.replace(/^.*?: /, '') || ''} ${heute()}`.replace(/[\\/:*?"<>|]/g, '');
    addEventListener('afterprint', () => { document.title = alt; }, { once: true });
    print();
  }
  else if (d.zurueckspielen) await wiederherstellen('/api/sicherungen/wiederherstellen', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: d.zurueckspielen }) }, 'Alle aktuellen Daten durch diese Sicherung ersetzen? Der jetzige Stand wird vorher als Sicherung abgelegt.');
  else if (b.id === 'leeren') {
    if (confirm('Wirklich alle Pflanzen, Einträge und Saatgut löschen?') && await speichern(() => { D.pflanzen = []; D.ereignisse = []; D.chargen = []; D.aufgaben = []; D.regeln = D.regeln.filter(r => !r.pflanzeId); delete D.beispiel; })) { form = null; zeige(); }
  } else return false;
  return true;
}
$('#app').addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.exp) { exp[t.dataset.exp] = t.value; zeige(); }
  if (t.id === 'importzip' && t.files[0]) {
    const datei = t.files[0]; t.value = '';
    await wiederherstellen('/api/wiederherstellen', { method:'POST', headers:{'Content-Type':'application/zip'}, body: datei }, `Alle aktuellen Daten durch „${datei.name}“ ersetzen? Der jetzige Stand wird vorher als Sicherung abgelegt, Fotos werden ergänzt.`);
  }
  if (t.id === 'import' && t.files[0]) {
    try {
      const neu = JSON.parse(await t.files[0].text());
      if (!['pflanzen','ereignisse','produkte','sorten','schraenke','chargen'].every(k => Array.isArray(neu[k]))) throw new Error();
      delete neu.appVersion; delete neu.exportiertAm;
      ergaenzen(neu); const behoben = datenPruefen(neu, true).filter(x => x.behebbar).length; // kaputte Verweise vor dem Import beheben
      t.value = ''; // dieselbe Datei darf erneut gewählt werden
      if (!confirm('Alle aktuellen Daten ersetzen?')) return;
      const rev = D.rev;
      if (await speichern(() => D = ergaenzen({ ...neu, rev }))) { form = null; zeige(); if (behoben) melde(`Importiert, ${behoben} Probleme in den Daten korrigiert.`); }
    } catch { melde('Keine gültige GrownLog-Datei.'); }
  }
});

/* ---------- Wiederherstellen ---------- */
async function sicherungenPruefen() {
  const feld = $('#sicherungen');
  if (!feld) return;
  try {
    const liste = await fetch('/api/sicherungen').then(r => r.ok ? r.json() : Promise.reject());
    const zeit = s => new Date(s).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    feld.innerHTML = liste.length ? `<div class="tabwrap" tabindex="0"><table class="tagebuchtabelle"><thead><tr><th>Stand</th><th>Art</th><th class="zahl">Pflanzen</th><th class="zahl">Einträge</th><th class="aktion"><span class="nursr">Aktion</span></th></tr></thead><tbody>${liste.slice(0, 40).map(x =>
      `<tr><td>${x.vorher ? zeit(x.geaendert) : datumZahl(x.name.slice(6, 16))}</td><td>${x.vorher ? 'vor Wiederherstellung' : 'Tagessicherung'}</td><td class="zahl">${x.pflanzen ?? '–'}</td><td class="zahl">${x.ereignisse ?? '–'}</td>
      <td class="aktion"><button class="klein" data-zurueckspielen="${esc(x.name)}" ${x.pflanzen === null ? 'disabled' : ''} aria-label="Sicherung ${esc(x.name)} wiederherstellen">Wiederherstellen</button></td></tr>`).join('')}</tbody></table></div>
      <p class="leise">Eine Tagessicherung zeigt den Stand vom Morgen des Tages, vor der ersten Änderung. Fotos werden nicht verändert.</p>` : '<p class="leise">Noch keine Sicherungen vorhanden.</p>';
  } catch { feld.textContent = 'Sicherungen konnten nicht geladen werden.'; }
}
async function wiederherstellen(url, optionen, text) {
  if (!confirm(text)) return;
  try {
    const r = await fetch(url, optionen), j = await r.json().catch(() => ({}));
    if (!r.ok) { melde(j.fehler || (r.status === 404 ? 'Sicherung nicht gefunden.' : 'Wiederherstellen ist fehlgeschlagen.')); return; }
    melde(j.fotos ? `Wiederhergestellt, ${j.fotos} Fotos ergänzt. Lade neu …` : 'Wiederhergestellt. Lade neu …');
    setTimeout(() => location.reload(), 900);
  } catch { melde('Wiederherstellen ist fehlgeschlagen.'); }
}
