'use strict';
let D;                       // gesamte Daten
let form = null;             // Eintrag in Bearbeitung
let filterPflanze = '', tagebuchMax = 150; // so viele Einträge zeichnet das Tagebuch zuerst, der Rest folgt auf Knopfdruck
let fotoZu = '';
let filterTyp = '';
let durchgang = '';
// Ansicht (Durchgang, Pflanzenfilter, Art, Verlauf-Reiter) übersteht Neuladen und Wechsel zwischen Seiten
try { const m = JSON.parse(localStorage.getItem('grownlog-ansichtsstand') || '{}'); durchgang = m.durchgang || ''; filterPflanze = m.pflanze || ''; filterTyp = m.typ || ''; } catch { /* kein Speicher */ }
function ansichtMerken() {
  try { localStorage.setItem('grownlog-ansichtsstand', JSON.stringify({ durchgang, pflanze: filterPflanze, typ: filterTyp, reiter: verlaufReiter })); } catch { /* kein Speicher */ }
}
const GRUPPEN = { Dünger:['ansatz','korrektur'], Wasser:['giessen','zulauf'], Messung:['messung'], Pflege:['training','wartung','meilenstein','notiz'], Probleme:['problem'] };
let VERSION = '';
const offen = new Set();
// Wo wird ein Stammdatum noch gebraucht? Verwendete Einträge werden nie stillschweigend entfernt.
function verwendung(liste, id) {
  const n = (anzahl, ein, viele) => anzahl ? `${anzahl} ${anzahl === 1 ? ein : viele}` : '';
  return {
    sorten: () => [n(D.pflanzen.filter(p => p.sorteId === id).length, 'Pflanze', 'Pflanzen'), n(D.chargen.filter(c => c.sorteId === id).length, 'Saatgutcharge', 'Saatgutchargen')],
    schraenke: () => [n(D.pflanzen.filter(p => p.umzuege.some(u => u.schrankId === id)).length, 'Pflanze', 'Pflanzen')],
    produkte: () => [n(D.ereignisse.filter(e => e.ansatz?.posten?.some(p => p.produktId === id)).length, 'Eintrag', 'Einträgen'), n(D.rezepte.filter(r => r.posten?.some(p => p.produktId === id)).length, 'Vorlage', 'Vorlagen')],
    rezepte: () => [],
  }[liste]().filter(Boolean).join(' und ');
}
async function stammLoeschen(liste, id) {
  const x = finde(liste, id), wo = verwendung(liste, id);
  if (wo && liste === 'produkte') {
    if (confirm(`„${x.name}“ steckt in ${wo} und kann nicht gelöscht werden. Stattdessen für neue Einträge ausblenden?`) && await speichern(() => finde(liste, id).archiviert = true)) zeige();
  } else if (wo) alert(`„${x.name}“ wird noch verwendet (${wo}). Ändere zuerst diese Zuordnung.`);
  else if (await mitRueckgaengig(`„${x.name}“ gelöscht.`, () => D[liste] = D[liste].filter(e => e.id !== id))) zeige();
}
function waehleDurchgang() {
  const alle = [...new Set(neuesteZuerst().map(p => p.durchgang))];
  if (!alle.includes(durchgang)) durchgang = alle[0] || '';
  return alle;
}

const TYPEN = { ansatz:'Ansatz', korrektur:'Korrektur', giessen:'Gießen', zulauf:'Zulauf', messung:'Messung', training:'Training', problem:'Problem', wartung:'Wartung', meilenstein:'Meilenstein', notiz:'Notiz' };
const MIT_PFLANZE = ['giessen','messung','training','problem'];
const NOTIZ_VORSCHLAG = {
  zulauf:['Zulauf geöffnet','Zulauf geschlossen','Ventil geprüft'], giessen:['Bis Runoff'],
  training:['Getoppt','LST','Entlaubt','FIM'],
  problem:['Blattspitzen verbrannt','Rostflecken','Zu hell','Schädlinge','Mangelverdacht'],
  wartung:['Tank gereinigt','Filter gereinigt','pH-Messgerät kalibriert','Lampe verstellt','Umzug'],
  meilenstein:['Gekeimt','Eingetopft','Vorblüte','Blüte','Spülen begonnen'],
};
const WERTE = [['ec','EC'],['ph','pH'],['temp','Temp. °C'],['wtemp','Wassertemp. °C'],['rlf','RLF %'],['dli','DLI'],['watt','Watt']];
const NOTEN = [['aroma','Aroma'],['wirkung','Wirkung'],['struktur','Struktur'],['resistenz','Resistenz']];

const DATUM = /^\d{4}-\d\d-\d\d$/; // Datum als JJJJ-MM-TT
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const zahl = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : ''; };
// Zahlen- und Datumsformate einmal anlegen: toLocaleString baut sonst bei jedem Aufruf ein neues Format auf
const zahlenFormate = {}, zahlFormat = (min, max) => zahlenFormate[min + '-' + max] ||= new Intl.NumberFormat('de-DE', { minimumFractionDigits: min, maximumFractionDigits: max });
const fmt = (n, st = 2) => n === '' || n == null ? '' : zahlFormat(0, st).format(Number(n));
const NB = '\u00a0'; // geschütztes Leerzeichen: Zahl und Einheit bleiben zusammen
const DATUM_ZAHL = new Intl.DateTimeFormat('de-DE', { day:'2-digit', month:'2-digit', year:'numeric' }), DATUM_KURZ = new Intl.DateTimeFormat('de-DE', { weekday:'short', day:'2-digit', month:'2-digit', year:'2-digit' });
const datumZahl = d => DATUM_ZAHL.format(new Date(d + 'T12:00'));
const mit = (v, einheit, st) => v === '' || v == null ? '' : `${fmt(v, st)}${NB}${einheit}`;
const fest = (v, min, max) => v === '' || v == null ? '' : zahlFormat(min, max).format(Number(v));
const fmtEc = v => fest(v, 1, 2), fmtPh = v => fest(v, 2, 2);
// Produktnamen sauber setzen, ohne die gespeicherten Daten zu ändern
const prodName = n => esc(n).replace(/pH-\s*(?=Blüte|Wuchs)/g, 'pH-Minus ').replace(/H2O2/g, 'H<sub>2</sub>O<sub>2</sub>');
const heute = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const jetzt = () => new Date().toTimeString().slice(0, 5);
const datumDe = d => DATUM_KURZ.format(new Date(d + 'T12:00'));
const finde = (liste, id) => D[liste].find(x => x.id === id);
// Einträge, neueste zuerst. Die Sortierung wird zwischengespeichert und nur nach Änderungen an den Daten neu berechnet.
let datenStand = 0, sortiertZwischen = null;
const sortiert = () => {
  const z = sortiertZwischen, l = D.ereignisse;
  if (!z || z.quelle !== l || z.stand !== datenStand || z.n !== l.length) {
    const liste = l.map(e => [e.datum + e.zeit, e]).sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0).map(x => x[1]);
    sortiertZwischen = { quelle: l, stand: datenStand, n: l.length, liste };
  }
  return sortiertZwischen.liste.slice(); // Kopie, weil Aufrufer die Liste umdrehen
};
const tagVon = (p, datum) => Math.round((Date.parse(datum) - Date.parse(p.keimdatum)) / 864e5) + 1;
const tagText = (p, datum) => { const t = tagVon(p, datum); return t > 0 ? `D${String(t).padStart(2,'0')} W${String(Math.ceil(t/7)).padStart(2,'0')}` : ''; };
const schrankVon = p => finde('schraenke', [...p.umzuege].sort((a,b) => a.datum.localeCompare(b.datum)).at(-1)?.schrankId)?.name || '';
const farbNr = id => Math.max(0, D.pflanzen.findIndex(p => p.id === id)) % 6;
const aeltestePflanze = ps => [...ps].sort((a, b) => a.keimdatum.localeCompare(b.keimdatum))[0];
// Bis zu welchem Datum zählt eine Pflanze? Ernte, sonst heute (aktiv), sonst letzter Eintrag.
const letzterTag = p => p.ernte?.datum || (p.status === 'aktiv' && !p.beispiel ? heute() : sortiert().find(e => e.pflanzenIds.includes(p.id))?.datum);
const letzteHoehe = p => sortiert().find(e => da(e.proPflanze[p.id]?.hoehe))?.proPflanze[p.id].hoehe;
const literSumme = liste => liste.reduce((s, e) => s + (e.ansatz?.liter || 0), 0);
// true, wenn etwas eingegeben wurde, das keine Zahl ist (würde sonst still verworfen)
const keineZahl = v => String(v ?? '').trim() !== '' && !/^\s*-?\d+([.,]\d+)?\s*$/.test(String(v));
const optionen = (liste, wert, text, leer = '–') => `<option value="">${leer}</option>` + liste.map(x => `<option value="${esc(x.id)}" ${x.id === wert ? 'selected' : ''}>${esc(text(x))}</option>`).join('');
const feld = (label, attr, wert, typ = 'text') => `<label>${label}<input ${attr} type="${typ}" value="${esc(wert)}" ${typ === 'text' ? 'autocomplete="off"' : ''}></label>`;
const zfeld = (label, attr, wert) => `<label>${label}<input ${attr} inputmode="decimal" value="${esc(String(wert ?? '').replace('.', ','))}"></label>`;

function funktionenBlock() {
  return `<h2>Erweiterungen</h2><form data-form="funktionen" class="karte">
    <label class="haken-zeile"><input type="checkbox" name="photo" ${photoAn() ? 'checked' : ''}> Photoperiodische Sorten</label>
    <p class="leise">Standard ist Autoflower. Mit dieser Option kannst du bei einer Sorte „Photoperiodisch“ als Typ wählen. Für diese Sorten gelten dann keine Autoflower-Sollwerte für Blüte und Ernte.</p>
    <label class="haken-zeile"><input type="checkbox" name="etiketten" ${etiketteAn() ? 'checked' : ''}> Saatgut-Etiketten mit QR-Code</label>
    <p class="leise">Druckt Etiketten für Saatgutbeutel und Dosen. Der QR-Code öffnet die Saatgutseite auf dem Handy. Es erscheint ein Knopf beim Saatgut.</p>
    <button class="haupt">Speichern</button></form>`;
}
function zieleBlock() {
  const z = D.einstellungen?.ziele || {};
  return `<h2>Zielwerte für Diagramme</h2><form data-form="ziele" class="karte">
    <p class="leise">Optional. Der Bereich erscheint als grünes Band in den Diagrammen für EC und pH. Leer lassen, um ihn auszublenden.</p>
    <div class="raster ziel4">${zfeld('pH von', 'name="phVon" placeholder="z. B. 5,8"', z.phVon)}${zfeld('pH bis', 'name="phBis" placeholder="z. B. 6,3"', z.phBis)}
      ${zfeld('EC von', 'name="ecVon" placeholder="z. B. 1,0"', z.ecVon)}${zfeld('EC bis', 'name="ecBis" placeholder="z. B. 1,8"', z.ecBis)}</div>
    <button class="haupt">Speichern</button></form>`;
}
function zieleSpeichern(w) {
  const z = {};
  for (const k of ['phVon', 'phBis', 'ecVon', 'ecBis']) {
    if (String(w[k] ?? '').trim() === '') continue;
    if (keineZahl(w[k])) { melde(`„${w[k]}“ ist keine Zahl.`); return false; }
    z[k] = zahl(w[k]);
  }
  const grenze = { ph: 14, ec: 10 };
  for (const art of ['ph', 'ec']) {
    const v = z[art + 'Von'], b = z[art + 'Bis'];
    if ((v === undefined) !== (b === undefined)) { melde(`Bitte bei ${art === 'ph' ? 'pH' : 'EC'} „von“ und „bis“ ausfüllen.`); return false; }
    if (v !== undefined && (v <= 0 || b > grenze[art] || v > b)) { melde(`${art === 'ph' ? 'pH' : 'EC'}: „von“ muss größer als 0 und höchstens „bis“ sein, „bis“ höchstens ${grenze[art]}.`); return false; }
  }
  return speichern(() => { if (Object.keys(z).length) D.einstellungen.ziele = z; else delete D.einstellungen.ziele; });
}
function melde(text) {
  const m = $('#meldung'); m.textContent = text; m.classList.remove('aus'); m.style.display = 'block';
  clearTimeout(melde.t); clearTimeout(melde.u);
  melde.t = setTimeout(() => { m.classList.add('aus'); melde.u = setTimeout(() => m.style.display = 'none', 260); }, 4000);
}

// Meldung mit Knopf (z. B. „Rückgängig“). Der Knopf bleibt länger stehen als eine normale Meldung.
function meldeMit(text, knopf, aktion, ms = 9000) {
  const m = $('#meldung'); m.textContent = text + ' ';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'meldeknopf'; b.textContent = knopf;
  b.onclick = () => { clearTimeout(melde.t); m.classList.add('aus'); melde.u = setTimeout(() => m.style.display = 'none', 260); aktion(); };
  m.append(b); m.classList.remove('aus'); m.style.display = 'block';
  clearTimeout(melde.t); clearTimeout(melde.u);
  melde.t = setTimeout(() => { m.classList.add('aus'); melde.u = setTimeout(() => m.style.display = 'none', 260); }, ms);
}
// Ändert die Daten und bietet danach „Rückgängig“ an, statt vorher zu fragen. Fotodateien bleiben bis zum Aufräumen erhalten.
async function mitRueckgaengig(text, aenderung) {
  const vorher = structuredClone(D);
  if (!await speichern(aenderung)) return false;
  meldeMit(text, 'Rückgängig', async () => {
    if (await speichern(() => { const rev = D.rev; for (const k of Object.keys(D)) delete D[k]; Object.assign(D, structuredClone(vorher), { rev }); })) { melde('Wiederhergestellt'); zeige(); }
  });
  return true;
}
async function laden() {
  const r = await fetch('/api/daten');
  if (!r.ok) throw new Error('Laden fehlgeschlagen');
  D = ergaenzen(await r.json());
  if (!VERSION) VERSION = await fetch('/api/version').then(v => v.json()).then(v => v.version).catch(() => '');
}
function ergaenzen(d) {
  for (const k of ['pflanzen', 'ereignisse', 'produkte', 'sorten', 'schraenke', 'chargen']) if (!Array.isArray(d[k])) d[k] = [];
  for (const e of d.ereignisse) { e.werte ||= {}; e.proPflanze ||= {}; e.fotos ||= []; e.pflanzenIds ||= []; if (e.ansatz) e.ansatz.posten ||= []; }
  for (const p of d.pflanzen) { p.umzuege ||= []; p.ernte ||= {}; p.medium ||= ''; p.topf ??= ''; }
  for (const r of d.rezepte || []) r.posten ||= [];
  d.rezepte ||= []; d.aufgaben ||= []; d.regeln ||= []; d.einstellungen ||= {};
  if (d.einstellungen.name === 'HomegrownData') delete d.einstellungen.name; // alter Standardname
  // „Fill“ gibt es nicht mehr: als Zulauf-Eintrag weiterführen
  for (const e of d.ereignisse) if (e.typ === 'fill') { e.typ = 'zulauf'; e.notiz = ['Fill', e.notiz].filter(Boolean).join(': '); }
  for (const r of d.regeln) if (r.ausloeser === 'fill') r.ausloeser = 'tank';
  // Saatgut: Eltern stehen als Namen im Saatgut (früher Verweise auf Pflanzen), dazu Generation, Menge und Entnahmen
  const sorteName = id => d.sorten.find(s => s.id === id)?.name || '';
  const elternVon = pid => { const p = d.pflanzen.find(x => x.id === pid); return p ? sorteName(p.sorteId) || p.name : ''; };
  for (const s of d.sorten) delete s.verwandt; // Rest der früheren Zuchtplanung
  for (const c of d.chargen) {
    const s = d.sorten.find(x => x.id === c.sorteId), best = (d.bestaeubungen || []).find(b => b.chargeId === c.id);
    c.entnahmen ||= [];
    if (best) {
      const po = (d.pollen || []).find(x => x.id === best.pollenId);
      c.mutter ??= elternVon(best.mutterId); c.vater ??= elternVon(po?.spenderId);
      if (!c.datum && best.samenAm) c.datum = best.samenAm;
      c.herkunft ||= 'eigene Zucht';
    }
    if (c.mutterId) c.mutter ??= elternVon(c.mutterId);
    if (c.vaterId) c.vater ??= elternVon(c.vaterId);
    delete c.mutterId; delete c.vaterId;
    if (!c.generation && s?.generation) c.generation = s.generation;
    for (const k of ['anzahl', 'getestet', 'gekeimt', 'preis']) if (typeof c[k] === 'string') c[k] = zahl(c[k]);
    if ((c.mutter || c.vater) && !c.herkunft) c.herkunft = 'eigene Zucht';
  }
  return d;
}

// Änderung anwenden und speichern. Bei Fehler wird der Serverstand neu geladen.
// Speichervorgänge laufen nacheinander, sonst meldet der Server beim schnellen Tippen einen falschen Konflikt.
let speicherKette = Promise.resolve();
function speichern(aenderung) {
  const lauf = speicherKette.then(() => speichernJetzt(aenderung));
  speicherKette = lauf.catch(() => {});
  return lauf;
}
async function speichernJetzt(aenderung) {
  try {
    try { aenderung(); } finally { datenStand++; }
    const r = await fetch('/api/daten', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(D) });
    if (r.status === 409) { await laden(); melde('Auf einem anderen Gerät geändert. Neu geladen, bitte nochmal speichern.'); return false; }
    if (!r.ok) throw new Error();
    D.rev = (await r.json()).rev;
    melde('Gespeichert');
    return true;
  } catch {
    await laden().catch(() => {});
    melde(navigator.onLine === false ? 'Nicht gespeichert: keine Verbindung. Versuch es nochmal, sobald du wieder online bist.' : 'Nicht gespeichert. Läuft der Server? Deine Eingaben bleiben im Formular stehen.');
    return false;
  }
}

/* ---------- Eintrag ---------- */
function leeresFormular() {
  // Typ und Pflanzenauswahl vom letzten gespeicherten Eintrag übernehmen (Datum und Uhrzeit sind immer aktuell)
  let letzter = {}; try { letzter = JSON.parse(localStorage.getItem('grownlog-letzter') || '{}'); } catch { /* ohne Speicher: Standardwerte */ }
  const aktiv = D.pflanzen.filter(p => p.status === 'aktiv').map(p => p.id);
  const ids = Array.isArray(letzter.pflanzen) ? letzter.pflanzen.filter(id => aktiv.includes(id)) : [];
  return { id:'', datum:heute(), zeit:jetzt(), typ: TYPEN[letzter.typ] ? letzter.typ : 'ansatz', pflanzenIds: ids.length ? ids : aktiv,
    notiz:'', werte:{}, proPflanze:{}, fotos:[], ansatz:{ liter:'', ec:'', ph:'', ecWasser:'', grund:'', posten:[] } };
}
const postenVon = id => form.ansatz.posten.find(p => p.produktId === id) || {};

// Fotos im Formular: mehrere auf einmal laden, jedes einer Pflanze des Eintrags zuordnen
function fotoBlock(gewaehlt) {
  const ziel = gewaehlt.some(p => p.id === fotoZu) ? fotoZu : '';
  const wahl = (wert, attr) => `<select ${attr}>${optionen(gewaehlt, wert, p => p.name, 'alle / Übersicht')}</select>`;
  return `<div class="fotoblock"><strong>Fotos</strong>
    <div class="fotoquelle">
      <label class="dateiknopf"><span class="knopf haupt">+ Fotos auswählen (mehrere möglich)</span><input type="file" id="foto" accept="image/*" multiple></label>
      <label>Neue Fotos gehören zu${wahl(ziel, 'id="fotopflanze"')}</label>
    </div>
    ${form.fotos.length ? `<div class="fotoauswahl">${form.fotos.map((f, i) => `<figure><img src="/fotos/${esc(f.datei)}" alt="Foto ${i + 1}">
      <div class="fotofelder"><label>Pflanze${wahl(gewaehlt.some(p => p.id === f.pflanzeId) ? f.pflanzeId : '', `data-fotozu="${i}" aria-label="Pflanze für Foto ${i + 1}"`)}</label>
      <label>Dateiname im Archiv<input data-fotoname="${i}" maxlength="200" value="${esc(f.original || '')}" placeholder="unbekannt" aria-label="Originaler Dateiname von Foto ${i + 1}"></label></div>
      <button type="button" class="klein foto-weg" data-fotoweg="${i}" aria-label="Foto ${i + 1} entfernen">Entfernen</button></figure>`).join('')}</div>
    ${form.fotos.length > 1 && gewaehlt.length > 1 ? '<div class="fotoleiste"><button type="button" data-fotoreihum>Reihum auf die Pflanzen verteilen</button><span class="leise">Foto 1 zur ersten Pflanze, Foto 2 zur zweiten und so weiter.</span></div>' : ''}` : '<p class="leise">Noch keine Fotos. Du kannst jedem Foto danach eine Pflanze zuweisen.</p>'}</div>`;
}

// Tag-Angaben in den Pflanzen-Knöpfen nachziehen, ohne die Seite neu zu zeichnen (sonst springt der Cursor aus dem Datumsfeld)
function pflanzenTageZeigen() {
  document.querySelectorAll('.pflanzenwahl [data-pflanze]').forEach(b => {
    const p = finde('pflanzen', b.dataset.pflanze), k = b.querySelector('small');
    if (p && k) k.textContent = tagText(p, form.datum).replace(' ', ', ');
  });
}
function seiteNeu() {
  // Ein unberührtes Formular bekommt immer aktuelles Datum, Uhrzeit und Pflanzen
  if (!form || (!form.id && !form.geaendert)) form = leeresFormular();
  const mitMix = form.typ === 'ansatz' || form.typ === 'korrektur';
  const mitProPflanze = MIT_PFLANZE.includes(form.typ);
  const pflanzen = D.pflanzen.filter(p => p.status === 'aktiv' || form.pflanzenIds.includes(p.id));
  const gewaehlt = pflanzen.filter(p => form.pflanzenIds.includes(p.id));
  return `
  <h1>${form.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h1>
  <div class="raster kurz">${feld('Datum', 'data-f="datum"', form.datum, 'date')}${feld('Uhrzeit', 'data-f="zeit"', form.zeit, 'time')}</div>
  <div class="chips pflanzenwahl">${pflanzen.map(p => `<button style="--pf:var(--f${farbNr(p.id)})" data-pflanze="${esc(p.id)}" class="${form.pflanzenIds.includes(p.id) ? 'an' : ''}">${esc(p.name)} <small>${tagText(p, form.datum).replace(' ', ', ')}</small></button>`).join('') || '<span class="leise">Keine aktive Pflanze. Lege unter „Pflanzen“ eine an.</span>'}</div>
  <div class="chips typwahl">${Object.entries(TYPEN).map(([k, v]) => `<button data-typ="${k}" class="${form.typ === k ? 'an' : ''}">${v}</button>`).join('')}</div>
  ${mitMix ? `<div class="karte">
    <div class="raster kurz">${zfeld(form.typ === 'ansatz' ? 'Liter *' : 'Zugegebene Liter', 'data-a="liter" id="liter"', form.ansatz.liter)}
      ${form.typ === 'ansatz' ? '<label>&nbsp;<button id="letztes">Letztes Rezept</button></label>' : ''}</div>
    ${form.typ === 'ansatz' && D.rezepte.length ? `<div class="chips reihe vorlagen">${D.rezepte.map(r => `<button data-vorlage="${esc(r.id)}">${esc(r.name)} <small>${fmt(r.liter)}${NB}L</small></button>`).join('')}</div>` : ''}
    ${produktGruppen().map(([titel, liste]) => { const zeilen = liste.map(pr => `<div class="posten">
      <span class="pname">${prodName(pr.name)}</span>
      <span class="pfeld"><input inputmode="decimal" aria-label="${esc(pr.name)} Menge" data-menge="${esc(pr.id)}" value="${esc(String(postenVon(pr.id).menge ?? '').replace('.', ','))}"><span class="leise">${esc(pr.einheit)}</span></span>
      <span class="pfeld">${pr.prozent ? `<input class="prozent" inputmode="decimal" aria-label="${esc(pr.name)} Prozent" data-prozent="${esc(pr.id)}" value="${esc(postenVon(pr.id).prozent ?? letzteProzent(pr.id))}"><span class="leise">%</span>` : ''}</span>
      <span class="leise pliter" data-proliter="${esc(pr.id)}"></span>
    </div>`).join('');
      return titel ? `<details class="weitere" data-merk="weitere" ${offen.has('weitere') ? 'open' : ''}><summary>${titel} (${liste.length})</summary>${zeilen}</details>` : zeilen; }).join('')}
    <div class="raster kurz">${zfeld('EC', 'data-a="ec"', form.ansatz.ec)}${zfeld('pH', 'data-a="ph"', form.ansatz.ph)}${zfeld('Ausgangs-EC (Wasser)', 'data-a="ecWasser"', form.ansatz.ecWasser)}</div>
    ${feld('Warum geändert?', 'data-a="grund"', form.ansatz.grund)}
    ${form.typ === 'ansatz' ? `<details class="vorlage" data-merk="vorlage" ${offen.has('vorlage') ? 'open' : ''}><summary>Als Vorlage speichern</summary>
      <div class="raster">${feld('Name der Vorlage', 'id="vorlagenname" maxlength="40" placeholder="z. B. Blüte Woche 4"', '')}<label>&nbsp;<button id="alsvorlage">Vorlage speichern</button></label></div></details>` : ''}
  </div>` : ''}
  ${mitProPflanze ? pflanzen.filter(p => form.pflanzenIds.includes(p.id)).map(p => { const w = form.proPflanze[p.id] || {}; const a = k => `data-pp="${esc(p.id)}" data-k="${k}"`;
    return `<div class="karte"><strong>${esc(p.name)}</strong><div class="raster">
      ${form.typ === 'giessen' ? zfeld('Liter', a('liter'), w.liter) + zfeld('Runoff EC', a('runoffEc'), w.runoffEc) + zfeld('Runoff pH', a('runoffPh'), w.runoffPh) : form.typ === 'problem' ? '' : zfeld('Höhe cm', a('hoehe'), w.hoehe)}
    </div>${feld('Notiz zu dieser Pflanze', a('notiz'), w.notiz || '')}</div>`; }).join('') : ''}
  <details class="karte" ${form.typ === 'messung' ? 'open' : ''}><summary>Tank, Klima, Licht</summary>
    <div class="raster">${WERTE.map(([k, l]) => zfeld(l, `data-w="${k}"`, form.werte[k])).join('')}</div></details>
  <div class="karte">
    ${(NOTIZ_VORSCHLAG[form.typ] || []).map(t => `<button data-text="${t}">${t}</button> `).join('')}
    <label>Notiz<textarea data-f="notiz" rows="3">${esc(form.notiz)}</textarea></label>
    ${fotoBlock(gewaehlt)}
  </div>
  ${form.id ? '' : `<details class="karte" data-merk="wieder" ${offen.has('wieder') || form.wieder?.text ? 'open' : ''}><summary>Später nochmal prüfen</summary><div class="raster" style="margin-top:12px">
    ${feld('Was beobachten?', 'data-wv="text"', form.wieder?.text || '')}${feld('In wie vielen Tagen?', 'data-wv="tage" min="0" step="1"', form.wieder?.tage ?? 2, 'number')}</div></details>`}
  <div class="leistenfuss"><button class="haupt" id="sichern">Eintrag speichern</button><button id="abbrechen">${form.id ? 'Abbrechen' : 'Leeren'}</button></div>`;
}

// Zutaten des letzten Ansatzes (und bereits ausgefüllte) zuerst, der Rest eingeklappt
function produktGruppen() {
  const letzter = sortiert().find(e => e.typ === 'ansatz');
  const ids = new Set([...(letzter?.ansatz.posten || []), ...form.ansatz.posten].map(p => p.produktId));
  const drin = new Set(form.ansatz.posten.map(p => p.produktId));
  const sichtbar = D.produkte.filter(p => !p.archiviert || drin.has(p.id));
  const oben = sichtbar.filter(p => ids.has(p.id)), unten = sichtbar.filter(p => !ids.has(p.id));
  return oben.length ? [['', oben], ...(unten.length ? [['Weitere Produkte', unten]] : [])] : [['', unten]];
}
function letzteProzent(produktId) {
  for (const e of sortiert()) { const p = e.ansatz?.posten.find(x => x.produktId === produktId); if (p?.prozent) return p.prozent; }
  return '';
}
function proLiterZeigen() {
  const l = zahl(form.ansatz.liter);
  document.querySelectorAll('[data-proliter]').forEach(el => {
    const m = zahl(postenVon(el.dataset.proliter).menge);
    const einheit = finde('produkte', el.dataset.proliter).einheit;
    el.textContent = l && m !== '' ? mit(m / l, einheit + '/L', 3) : '';
  });
}
// Rezept auf die eingegebenen Liter umrechnen (Letztes Rezept und Vorlagen)
function rezeptAnwenden(quelle, text) {
  if (!(quelle.liter > 0)) return melde('Das Rezept hat keine Literangabe.');
  const liter = zahl(form.ansatz.liter) || quelle.liter, f = liter / quelle.liter;
  form.ansatz.liter = liter;
  form.ansatz.posten = quelle.posten.filter(p => !finde('produkte', p.produktId)?.archiviert).map(p => ({ ...p, menge: Math.round(p.menge * f * 1000) / 1000 }));
  zeige(); melde(`${text}, auf ${fmt(liter)} L umgerechnet. EC und pH neu messen.`);
}
async function vorlageSpeichern() {
  const name = ($('#vorlagenname').value || '').trim(), liter = zahl(form.ansatz.liter);
  const roh = form.ansatz.posten.filter(p => String(p.menge ?? '').trim() !== '');
  if (!name) return melde('Bitte der Vorlage einen Namen geben.');
  if (!(liter > 0) || !roh.length) return melde('Erst Liter und Mengen eintragen.');
  const falsch = roh.flatMap(p => [p.menge, p.prozent]).find(keineZahl);
  if (falsch !== undefined) return zahlFehler(falsch);
  const posten = roh.map(p => ({ produktId: p.produktId, menge: zahl(p.menge), ...(finde('produkte', p.produktId)?.prozent && zahl(p.prozent) !== '' ? { prozent: zahl(p.prozent) } : {}) })).filter(p => p.menge > 0);
  if (!posten.length) return melde('Erst Liter und Mengen eintragen.');
  const vorhanden = D.rezepte.find(r => r.name.toLowerCase() === name.toLowerCase());
  if (vorhanden && !confirm(`Vorlage „${vorhanden.name}“ überschreiben?`)) return;
  const ok = await speichern(() => { if (vorhanden) Object.assign(vorhanden, { liter, posten }); else D.rezepte.push({ id: neueId(), name, liter, posten }); });
  if (ok) { offen.delete('vorlage'); zeige(); }
}
function setzePosten(produktId, key, wert) {
  let p = form.ansatz.posten.find(x => x.produktId === produktId);
  if (!p) form.ansatz.posten.push(p = { produktId, menge:'' });
  p[key] = wert;
}

async function fotoHochladen(file, png = false) {
  const bild = await createImageBitmap(file, { imageOrientation:'from-image' });
  const f = Math.min(1, (png ? 400 : 1600) / Math.max(bild.width, bild.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bild.width * f); c.height = Math.round(bild.height * f);
  c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height); // entfernt auch GPS-Metadaten
  const blob = await new Promise(ok => c.toBlob(ok, png ? 'image/png' : 'image/jpeg', 0.85));
  const r = await fetch('/api/fotos', { method:'POST', headers:{'Content-Type': blob.type}, body: blob });
  if (!r.ok) throw new Error();
  return { datei: (await r.json()).datei, original: String(file.name || '').slice(0, 200) };
}

// Fehler direkt am Feld zeigen (Text unter dem Feld, aria-invalid), Fokus dorthin; die Meldung unten bleibt als Hinweis
function feldFehler(el, text) {
  el = typeof el === 'string' ? document.querySelector(el) : el;
  if (!el) return melde(text);
  document.querySelectorAll('#app .feldfehler').forEach(x => x.remove());
  document.querySelectorAll('#app [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const p = document.createElement('p'); p.className = 'feldfehler'; p.id = 'fehler-' + Date.now(); p.textContent = text;
  const ziel = el.matches('input,select,textarea') ? el.closest('label') || el : el;
  ziel.after(p);
  if (el.matches('input,select,textarea')) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id); }
  el.scrollIntoView({ block:'center', behavior:'smooth' });
  if (el.focus) el.focus({ preventScroll:true });
  melde(text);
}
// Markiert das Eingabefeld, dessen Inhalt keine Zahl ist
function zahlFehler(falsch) {
  const feld = [...document.querySelectorAll('#app [data-w],#app [data-a],#app [data-menge],#app [data-prozent],#app [data-pp]:not([data-k=notiz])')].find(i => i.value === String(falsch) && keineZahl(i.value));
  return feldFehler(feld, `„${falsch}“ ist keine Zahl. Bitte korrigieren.`);
}
async function eintragSpeichern() {
  const mitMix = form.typ === 'ansatz' || form.typ === 'korrektur';
  if (!form.datum) return feldFehler('[data-f=datum]', 'Datum fehlt.');
  if (form.typ === 'ansatz' && !(zahl(form.ansatz.liter) > 0)) return feldFehler('#liter', 'Beim Ansatz fehlen die Liter.');
  if (!form.pflanzenIds.length) return feldFehler('.pflanzenwahl', 'Keine Pflanze ausgewählt. Tippe mindestens eine an.');
  const zahlenfelder = [...Object.values(form.werte),
    ...(mitMix ? [form.ansatz.liter, form.ansatz.ec, form.ansatz.ph, form.ansatz.ecWasser, ...form.ansatz.posten.flatMap(p => [p.menge, p.prozent])] : []),
    ...Object.values(form.proPflanze).flatMap(w => [w.liter, w.hoehe, w.runoffEc, w.runoffPh])];
  const falsch = zahlenfelder.find(keineZahl);
  if (falsch !== undefined) return zahlFehler(falsch);
  const e = structuredClone(form);
  for (const f of e.fotos) if (f.pflanzeId && !e.pflanzenIds.includes(f.pflanzeId)) f.pflanzeId = ''; // Foto einer abgewählten Pflanze gehört zur Übersicht
  e.id ||= neueId();
  for (const k in e.werte) e.werte[k] = zahl(e.werte[k]);
  if (mitMix) {
    for (const k of ['liter','ec','ph','ecWasser']) e.ansatz[k] = zahl(e.ansatz[k]);
    e.ansatz.posten = e.ansatz.posten.map(p => ({ ...p, menge: zahl(p.menge), ...(finde('produkte', p.produktId)?.prozent ? { prozent: zahl(p.prozent ?? letzteProzent(p.produktId)) } : {}) })).filter(p => p.menge !== '' && p.menge !== 0);
  } else delete e.ansatz;
  const pp = {};
  if (MIT_PFLANZE.includes(e.typ)) for (const id of e.pflanzenIds) if (e.proPflanze[id]) {
    pp[id] = { ...e.proPflanze[id] };
    for (const k of ['liter','hoehe','runoffEc','runoffPh']) if (k in pp[id]) pp[id][k] = zahl(pp[id][k]);
  }
  e.proPflanze = pp;
  const wieder = e.wieder;
  delete e.wieder;
  delete e.geaendert;
  const ok = await speichern(() => {
    if (wieder?.text?.trim()) D.aufgaben.push({ id: neueId(), text: wieder.text.trim(), pflanzeId: e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : '',
      faellig: plusTage(e.datum, Math.max(0, Math.round(Number(wieder.tage) || 0))), alle: 0, erledigtAm: '' });
    const i = D.ereignisse.findIndex(x => x.id === e.id);
    if (i < 0) D.ereignisse.push(e); else D.ereignisse[i] = e;
  });
  if (ok) {
    try { localStorage.setItem('grownlog-letzter', JSON.stringify({ typ: e.typ, pflanzen: e.pflanzenIds })); } catch { /* ohne Speicher: egal */ }
    form = null; fotoZu = ''; location.hash = 'tagebuch';
  }
}

/* ---------- Tagebuch ---------- */
const da = v => v !== undefined && v !== '' && v !== null;
const pille = (label, v, einheit = '') => da(v) ? `<span class="wert">${label} <b>${/EC$/.test(label) ? fmtEc(v) : /pH$/.test(label) ? fmtPh(v) : fmt(v)}</b>${einheit ? NB + einheit : ''}</span>` : '';

function eintragKarte(e, bezug) {
  const d = new Date(e.datum + 'T12:00'), a = e.ansatz;
  const ps = e.pflanzenIds.map(id => finde('pflanzen', id)).filter(Boolean);
  const pp = Object.entries(e.proPflanze).filter(([id]) => !filterPflanze || id === filterPflanze);
  const name = id => esc(finde('pflanzen', id)?.name || '?');
  const EINHEIT = { temp:['Temperatur','°C'], wtemp:['Wassertemp.','°C'], rlf:['Luftfeuchte','%'], watt:['Leistung','W'] };
  const werte = (a ? pille('EC', a.ec) + pille('pH', a.ph) + pille('Wasser-EC', a.ecWasser) : '') + WERTE.map(([k, l]) => pille(a && (k === 'ec' || k === 'ph') ? 'Tank-' + l : EINHEIT[k]?.[0] || l, e.werte[k], EINHEIT[k]?.[1])).join('');
  const hoehen = pp.filter(([, w]) => da(w.hoehe));
  const max = Math.max(1, ...hoehen.map(([, w]) => w.hoehe));
  const zeilen = pp.map(([id, w]) => {
    const t = [mit(w.liter, 'L'), da(w.runoffEc) ? `Runoff-EC ${fmtEc(w.runoffEc)}` : '', da(w.runoffPh) ? `Runoff-pH ${fmtPh(w.runoffPh)}` : '', esc(w.notiz)].filter(Boolean);
    return t.length ? `<div class="notiz"><b>${name(id)}</b> ${t.join(', ')}</div>` : '';
  }).join('');
  const rezept = a ? `<table>${a.posten.map(p => { const pr = finde('produkte', p.produktId);
    return `<tr><td>${prodName(pr?.name || '?')}${p.prozent ? ` (${mit(p.prozent, '%')})` : ''}</td><td>${mit(p.menge, esc(pr?.einheit), 3)}</td><td class="leise">${a.liter ? mit(p.menge / a.liter, esc(pr?.einheit) + '/L', 3) : ''}</td></tr>`; }).join('')}</table>` : '';
  const fotos = e.fotos.filter(f => !filterPflanze || !f.pflanzeId || f.pflanzeId === filterPflanze);
  return `<article class="t-${esc(e.typ)}">
    <div class="datum"><small>${d.toLocaleDateString('de-DE', { weekday:'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('de-DE', { month:'short' })}</small>${bezug ? `<small>D${tagVon(bezug, e.datum)}</small>` : ''}</div>
    <div class="inhalt">
      <div class="zeile"><span class="titel">${TYPEN[e.typ] || esc(e.typ)}${a && da(a.liter) ? ' ' + mit(a.liter, 'L') : ''}</span><span class="werte">${werte}</span></div>
      ${ps.length && ps.length < D.pflanzen.filter(p => p.durchgang === ps[0].durchgang).length ? `<div class="leise">nur ${ps.map(p => esc(p.name)).join(', ')}</div>` : ''}
      ${hoehen.length ? `<div class="balken">${hoehen.map(([id, w]) => `<span>${name(id)}</span><span><i style="background:${farbeVon(id)};width:${Math.max(0, w.hoehe / max * 100)}%"></i></span><b>${mit(w.hoehe, 'cm')}</b>`).join('')}</div>` : ''}
      ${zeilen}
      ${a?.posten.length ? `<div class="zutaten">${a.posten.map(p => `<span>${prodName(finde('produkte', p.produktId)?.name.replace(/ \(.*\)/, '') || '?')} <b>${mit(p.menge, esc(finde('produkte', p.produktId)?.einheit), 3)}</b></span>`).join('')}</div>` : ''}
      ${a?.grund ? `<p class="notiz">Warum: ${esc(a.grund)}</p>` : ''}
      ${e.notiz ? `<p class="notiz">${esc(e.notiz)}</p>` : ''}
      ${fotos.length ? `<div class="fotos">${fotos.map(f => `<a href="/fotos/${esc(f.datei)}" target="_blank" ${f.original ? `title="${esc(f.original)}"` : ''}><img loading="lazy" src="/fotos/${esc(f.datei)}" alt="Foto${f.original ? ' ' + esc(f.original) : ''}"><small>${esc(finde('pflanzen', f.pflanzeId || (e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : ''))?.name || 'Übersicht')}</small></a>`).join('')}</div>` : ''}
      <details data-merk="${esc(e.id)}" ${offen.has(e.id) ? 'open' : ''}><summary>${a ? 'Dosis pro Liter, bearbeiten' : 'Bearbeiten'}</summary>${rezept}
        <div class="aktionen"><button data-bearbeiten="${esc(e.id)}">Bearbeiten</button><button data-loeschen="${esc(e.id)}">Löschen</button></div></details>
    </div></article>`;
}

// Jede Pflanze behält ihre Farbe in Übersicht, Einträgen und Diagrammen
const farbeVon = id => `var(--p${farbNr(id)})`;

function standKarte(p, ereignisse) {
  const h = ereignisse.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => e.proPflanze[p.id].hoehe).reverse();
  const bis = letzterTag(p);
  const max = Math.max(...h, 1);
  const pts = h.map((v, i) => `${(h.length > 1 ? i / (h.length - 1) : 1) * 100},${40 - v / max * 36}`).join(' ');
  const flaeche = h.length > 1 ? `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,40 ${pts} 100,40"/><polyline vector-effect="non-scaling-stroke" points="${pts}"/></svg>` : '';
  const zuwachs = h.length > 1 ? h.at(-1) - h.at(-2) : 0;
  const tag = bis ? tagVon(p, bis) : 0, soll = sollVon(p), aktiv = p.status === 'aktiv';
  const phase = !aktiv ? p.status : p.bluete ? 'Blüte' : 'Wuchs';
  const ziel = aktiv && !soll.keine && tag > 0 ? soll.ernte : 0, rest = ziel - tag;
  const zielText = ziel ? (rest > 0 ? `Tag${NB}${tag} von ${ziel}, noch ${rest}${NB}${rest === 1 ? 'Tag' : 'Tage'}` : `Tag${NB}${tag}, Soll-Ernte erreicht`) : (tag > 0 ? `Tag${NB}${tag}, Woche${NB}${Math.ceil(tag / 7)}` : '');
  const balken = ziel ? `<span class="fortschritt" role="img" aria-label="${Math.min(100, Math.round(tag / ziel * 100))} Prozent bis zur Soll-Ernte"><i style="width:${Math.min(100, tag / ziel * 100).toFixed(1)}%"></i></span>` : '';
  return `<button data-filter="${esc(p.id)}" style="--pf:var(--f${farbNr(p.id)})" class="${filterPflanze === p.id ? 'an' : filterPflanze ? 'blass' : ''}" aria-pressed="${filterPflanze === p.id}">
    <span class="kopf"><i class="punkt ${esc(p.status)}"></i><b>${esc(p.name)}</b><span class="phase">${esc(phase)}</span></span>
    <span class="hoehe">${h.length ? `${fmt(h.at(-1))}<small>${NB}cm</small>` : '–'}</span>
    <span class="meta">${zuwachs > 0 ? `+${mit(zuwachs, 'cm')} seit letzter Messung` : h.length ? 'keine neue Messung' : 'noch keine Höhe'}</span>
    ${balken}<span class="ziel">${zielText}</span>${flaeche}</button>`;
}

// Kennzahlen des letzten Ansatzes mit Veränderung zum vorherigen
function kennzahlen(ereignisse) {
  const [neu, alt] = ereignisse.filter(e => e.typ === 'ansatz');
  if (!neu) return '';
  const feldK = (titel, k, format, einheit = '') => {
    const v = neu.ansatz[k], v0 = alt?.ansatz[k];
    const diff = da(v) && da(v0) ? Math.round((v - v0) * 100) / 100 : null;
    return `<div><dt>${titel}</dt><dd>${da(v) ? format(v) : '–'}<small>${einheit}</small></dd><dd class="sub">${diff === null ? '' : diff === 0 ? 'unverändert' : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}${einheit} zum vorigen`}</dd></div>`;
  };
  const tage = -abstand(neu.datum);
  return `<dl class="kennzahlen">${feldK('EC', 'ec', fmtEc)}${feldK('pH', 'ph', fmtPh)}${feldK('Ansatz', 'liter', fmt, NB + 'L')}
    <div><dt>Letzter Ansatz</dt><dd>${tage}<small>${NB}${tage === 1 ? 'Tag' : 'Tage'}</small></dd><dd class="sub">am ${datumZahl(neu.datum)}</dd></div></dl>`;
}

let wochenWahl = null; // null = Standard: am großen Bildschirm offen, am Handy zu (weniger scrollen bis zu den Einträgen)
// Leerzustand des Tagebuchs: sagt, was als Nächstes zu tun ist
function leerTagebuch(imDurchgang, gefiltert) {
  if (!D.pflanzen.length) return '<div class="karte leerhinweis"><p><strong>Noch keine Pflanze.</strong></p><p class="leise">Lege zuerst eine Pflanze an. Danach kannst du hier Ansätze, Messungen und Fotos eintragen.</p><p><a class="knopf haupt" href="#pflanzen">Pflanze anlegen</a></p></div>';
  if (gefiltert && imDurchgang) return '<div class="karte leerhinweis"><p><strong>Keine Einträge für diese Auswahl.</strong></p><p><button data-filterweg>Filter zurücksetzen</button></p></div>';
  return '<div class="karte leerhinweis"><p><strong>Noch keine Einträge.</strong></p><p class="leise">Der erste Ansatz oder die erste Messung füllt das Tagebuch.</p><p><a class="knopf haupt" href="#neu">Eintrag anlegen</a></p></div>';
}
function seiteTagebuch() {
  const wl = document.querySelector('.wochenleiste'); if (wl) wochenWahl = wl.open;
  const wochenOffen = wochenWahl ?? matchMedia('(min-width:900px)').matches;
  const alle = waehleDurchgang();
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  if (!ps.some(p => p.id === filterPflanze)) filterPflanze = '';
  if (filterTyp && !GRUPPEN[filterTyp]) filterTyp = '';
  const ids = ps.map(p => p.id);
  const imDurchgang = sortiert().filter(e => e.pflanzenIds.some(id => ids.includes(id)));
  const liste = imDurchgang.filter(e => (!filterPflanze || e.pflanzenIds.includes(filterPflanze)) && (!filterTyp || GRUPPEN[filterTyp].includes(e.typ)));
  // Wochen zählen ab dem Keimdatum der gewählten bzw. ältesten Pflanze
  const bezug = finde('pflanzen', filterPflanze) || aeltestePflanze(ps);
  const wochen = new Map();
  for (const e of liste) { const w = Math.ceil(tagVon(bezug, e.datum) / 7); if (!wochen.has(w)) wochen.set(w, []); wochen.get(w).push(e); }
  const spanne = (l, k) => { const v = l.map(e => e.ansatz?.[k]).filter(da); if (!v.length) return ''; const f = k === 'ec' ? fmtEc : fmtPh; const [x, y] = [Math.min(...v), Math.max(...v)]; return `<span class="wert">${k === 'ec' ? 'EC' : 'pH'} <b>${f(x)}${x === y ? '' : '–' + f(y)}</b></span>`; };
  const maxL = Math.max(1, ...[...wochen.values()].map(literSumme));
  // Nur die neuesten Einträge zeichnen (ganze Wochen), das hält das Tagebuch auch nach Jahren schnell
  const sichtbar = []; let gezeigt = 0;
  for (const w of wochen) { if (gezeigt >= tagebuchMax) break; sichtbar.push(w); gezeigt += w[1].length; }
  const rest = tagebuchAnsicht === 'tabelle' ? (tabLeer ? 0 : Math.max(0, liste.length - tagebuchMax)) : liste.length - gezeigt;
  const mehr = rest > 0 ? `<p><button data-mehr>Ältere Einträge anzeigen (${rest} weitere)</button></p>` : '';
  const leiste = [...wochen].map(([w, l]) => `<button data-woche="${w}" aria-label="Zu Woche ${w} springen"><b>W${w}</b><span class="spur"><i style="width:${literSumme(l) / maxL * 100}%"></i></span><span>${literSumme(l) ? mit(literSumme(l), 'L', 0) : '–'}</span></button>`).join('');
  return `<header class="seitenkopf"><h1>Tagebuch</h1><div class="chips segment ansicht" role="group" aria-label="Ansicht">${[['karten','Karten'],['tabelle','Tabelle']].map(([k, l]) => `<button data-ansicht="${k}" class="${tagebuchAnsicht === k ? 'an' : ''}" aria-pressed="${tagebuchAnsicht === k}">${l}</button>`).join('')}</div>
      ${alle.length > 1 ? `<label class="wahl"><span>Durchgang</span><select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>` : `<p>${esc(durchgang)}</p>`}</header>
    <div class="tb ${tagebuchAnsicht === 'tabelle' ? 'breit' : ''}">
      <div class="tb-kopf"><div class="stand">${ps.map(p => standKarte(p, imDurchgang)).join('')}</div>${kennzahlen(imDurchgang)}</div>
      <aside>${aufgabenBlock()}
        ${leiste ? `<details class="karte wochenleiste" data-merk="wochenleiste" ${wochenOffen ? 'open' : ''}><summary><h2>Angesetzte Liter pro Woche</h2></summary><div class="wochen">${leiste}</div></details>` : ''}</aside>
      <div class="tb-liste">
        <div class="tbleiste"><div class="chips reihe segment">${['', ...Object.keys(GRUPPEN)].map(g => `<button data-gruppe="${g}" class="${filterTyp === g ? 'an' : ''}">${g || 'Alles'}</button>`).join('')}</div>
          </div>
        ${tagebuchAnsicht === 'tabelle' ? tagebuchTabelle(liste, bezug, ps) : sichtbar.map(([w, l]) => `<div class="wochenkopf" id="w${w}"><h2>Woche ${w}</h2><span class="werte">${l.filter(e => e.typ === 'ansatz').length > 1 ? pille('Ansatz', literSumme(l), 'L') + spanne(l, 'ec') + spanne(l, 'ph') : ''}</span></div><div class="gruppe">${l.map(e => eintragKarte(e, bezug)).join('')}</div>`).join('') || leerTagebuch(imDurchgang.length, !!(filterPflanze || filterTyp))}${mehr}
      </div>
    </div>`;
}

/* ---------- Diagramme ---------- */
// Die Zeichenfläche wird passend zur Seitenbreite berechnet, damit sie die Karte ausfüllt und die Schrift überall gleich groß bleibt.
let diagrammBreite = 0;
const chartBreite = () => { diagrammBreite = Math.max(300, Math.min(1100, Math.round(($('#app')?.clientWidth || 640) - 40))); return diagrammBreite; };
// "schöne" Schritte für die Beschriftung der Tage
const tageTicks = (x0, x1, n) => { const schritt = Math.max(1, Math.ceil((x1 - x0) / n / 5) * 5 || 1), t = []; for (let x = Math.ceil(x0 / schritt) * schritt; x <= x1; x += schritt) t.push(x); return t; };
function diagramm(titel, reihen, breite = chartBreite(), extra = {}) {
  reihen = reihen.filter(r => r.punkte.length);
  if (!reihen.length) return `<div class="karte chart"><strong>${titel}</strong><p class="leise">Keine Daten.</p></div>`;
  const farben = ['var(--wasser)', 'var(--leise)', 'var(--rose)', 'var(--bernstein)', 'var(--blatt)'];
  const alle = reihen.flatMap(r => r.punkte);
  const xs = alle.map(p => p[0]), ys = alle.map(p => p[1]);
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const marker = (extra.marker || []).filter(m => Number.isFinite(m.x) && m.x > 0), band = extra.band;
  for (const m of marker) if (m.dehnen) x1 = Math.max(x1, m.x);
  if (band) { y0 = Math.min(y0, band.von); y1 = Math.max(y1, band.bis); }
  if (x0 === x1) x1++;
  const rand = (y1 - y0) * .1 || 1; y0 -= rand; y1 += rand;
  const B = breite, H = B > 720 ? 300 : B > 480 ? 250 : 220, L = 46, R = B - 14, O = marker.length ? 14 + 13 * Math.min(3, marker.length) : 14, U = H - 32;
  const X = x => L + (x - x0) / (x1 - x0) * (R - L), Y = y => U - (y - y0) / (y1 - y0) * (U - O);
  const achsStellen = (y1 - y0) < 1.5 ? 2 : (y1 - y0) < 15 ? 1 : 0;
  const gitter = [0, 1 / 3, 2 / 3, 1].map(f => { const y = y0 + (y1 - y0) * f; return `<line x1="${L}" x2="${R}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--linie)"/><text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${fmt(y, achsStellen)}</text>`; }).join('');
  const achse = tageTicks(x0, x1, Math.max(3, Math.floor((R - L) / 90))).map(t => `<text x="${X(t)}" y="${H - 10}" text-anchor="middle">Tag ${t}</text>`).join('');
  const bandSvg = band ? `<rect x="${L}" y="${Y(band.bis)}" width="${R - L}" height="${Math.max(2, Y(band.von) - Y(band.bis))}" fill="var(--blatt)" opacity=".14"><title>${esc(band.text)}</title></rect><text class="bandtext" x="${R - 4}" y="${Y(band.bis) + 13}" text-anchor="end">${esc(band.text)}</text>` : '';
  const markerSvg = marker.filter(m => m.x >= x0 && m.x <= x1).map((m, i) => {
    const x = X(m.x), rechts = x > R - 90;
    return `<line x1="${x}" x2="${x}" y1="${O - 4}" y2="${U}" stroke="${m.farbe || 'var(--leise)'}" stroke-width="1.5" ${m.fest ? '' : 'stroke-dasharray="5 4"'}><title>${esc(m.text)}, Tag ${m.x}</title></line><text class="markertext" x="${rechts ? x - 4 : x + 4}" y="${12 + (i % 3) * 13}" text-anchor="${rechts ? 'end' : 'start'}" fill="${m.farbe || 'var(--leise)'}">${esc(m.text)}</text>`;
  }).join('');
  const linien = reihen.map((r, i) => {
    const c = r.farbe || farben[i % farben.length], pts = [...r.punkte].sort((a, b) => a[0] - b[0]);
    const flaeche = reihen.length === 1 && pts.length > 1 ? `<polygon fill="${c}" opacity=".12" points="${X(pts[0][0])},${U} ${pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')} ${X(pts.at(-1)[0])},${U}"/>` : '';
    return flaeche + `<polyline stroke-linejoin="round" fill="none" stroke="${c}" stroke-width="3" points="${pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}"/>` +
      pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" fill="${c}"><title>${esc(r.name)} Tag ${p[0]}: ${fmt(p[1])}</title></circle>`).join('');
  }).join('');
  return `<div class="karte chart"><strong>${titel}</strong><svg viewBox="0 0 ${B} ${H}" role="img" aria-label="${titel}">${gitter}${achse}${bandSvg}${markerSvg}${linien}</svg>
    <div class="leise">${reihen.map((r, i) => `<span class="legende"><i style="background:${r.farbe || farben[i % farben.length]}"></i>${esc(r.name)} <b>${fmt([...r.punkte].sort((a, b) => a[0] - b[0]).at(-1)[1])}</b></span>`).join(' &nbsp; ')}</div></div>`;
}
// Bei geänderter Fensterbreite (Drehen, Fenster ziehen) Diagramme neu zeichnen
let resizeZeit = 0;
addEventListener('resize', () => { clearTimeout(resizeZeit); resizeZeit = setTimeout(() => { if (diagrammBreite && Math.abs(($('#app')?.clientWidth || 0) - 40 - diagrammBreite) > 60 && $('#app .chart')) zeige(); }, 250); });
let verlaufReiter = 'einzeln';
try { const r = JSON.parse(localStorage.getItem('grownlog-ansichtsstand') || '{}').reiter; if (['einzeln','wochen','vergleich','fotos','auswertung'].includes(r)) verlaufReiter = r; } catch { /* kein Speicher */ }
function seiteDiagramme() {
  if (!D.pflanzen.length) return `<h1>Verlauf</h1><div class="karte leerhinweis"><p><strong>Noch nichts zum Auswerten.</strong></p><p class="leise">Der Verlauf entsteht aus deinen Pflanzen und Einträgen. Lege zuerst eine Pflanze an, dann Messungen und Ansätze.</p><p><a class="knopf haupt" href="#pflanzen">Zu den Pflanzen</a></p></div>`;
  const alle = waehleDurchgang();
  const reiter = `<div class="chips segment">${[['einzeln','Ein Durchgang'],['wochen','Wochen'],['vergleich','Vergleich'],['fotos','Fotos'],['auswertung','Auswertung']].map(([k, l]) => `<button data-verlauf="${k}" class="${verlaufReiter === k ? 'an' : ''}">${l}</button>`).join('')}</div>`;
  if (verlaufReiter === 'auswertung') return `<h1>Verlauf</h1>${reiter}${seiteAuswertung()}`;
  if (verlaufReiter === 'fotos') return `<h1>Verlauf</h1>${reiter}${seiteFotos(alle)}`;
  if (verlaufReiter === 'wochen') return `<h1>Verlauf</h1>${reiter}${seiteWochen(alle)}`;
  if (verlaufReiter === 'vergleich') return `<h1>Verlauf</h1>${reiter}${seiteVergleich(alle)}`;
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  const ids = ps.map(p => p.id);
  const ev = D.ereignisse.filter(e => e.pflanzenIds.some(id => ids.includes(id)));
  const bezug = aeltestePflanze(ps);
  const punkte = (fn, p = bezug) => ev.map(e => [e, fn(e)]).filter(([, v]) => v !== undefined && v !== '').map(([e, v]) => [tagVon(p, e.datum), v]);
  const marker = verlaufMarker(bezug);
  let summe = 0;
  const verbrauch = ev.filter(e => e.ansatz?.liter).sort((a, b) => a.datum.localeCompare(b.datum)).map(e => [tagVon(bezug, e.datum), summe += e.ansatz.liter]);
  return `<h1>Verlauf</h1>${reiter}<label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label><p></p>` +
    (ps.length ? diagramm('Höhe (cm)', ps.map(p => ({ name:p.name, farbe:farbeVon(p.id), punkte: punkte(e => e.proPflanze[p.id]?.hoehe, p) })), undefined, { marker }) +
      diagramm('EC', [{ name:'Ansatz', punkte: punkte(e => e.ansatz?.ec) }, { name:'Tankmessung', punkte: punkte(e => e.werte.ec) }, { name:'Runoff (Mittel)', punkte: punkte(e => mittel(Object.values(e.proPflanze).map(q => q.runoffEc))) }], undefined, { marker, band: zielBand('ec') }) +
      diagramm('pH', [{ name:'Ansatz', punkte: punkte(e => e.ansatz?.ph) }, { name:'Tankmessung', punkte: punkte(e => e.werte.ph) }, { name:'Runoff (Mittel)', punkte: punkte(e => mittel(Object.values(e.proPflanze).map(q => q.runoffPh))) }], undefined, { marker, band: zielBand('ph') }) +
      diagramm('Angesetzte Liter (Summe)', [{ name:'Liter', punkte: verbrauch }], undefined, { marker }) +
      diagramm('DLI', [{ name:'DLI', punkte: punkte(e => e.werte.dli) }], undefined, { marker }) : '');
}

/* ---------- Stammdaten ---------- */
const STAMM = {
  schraenke: ['Schränke', [['name','Name'], ['licht','Licht'], ['watt','Leistung Licht (Watt)']]],
  produkte: ['Produkte', [['name','Name'], ['einheit','Einheit'], ['prozent','Konzentration in % erfassen','haken']]],
  rezepte: ['Rezeptvorlagen', [['name','Name']]],
};
function stammZeile(liste, x) {
  const felder = STAMM[liste][1].map(([k, l, art]) => {
    if (art === 'sorte') return `<label>${l}<select name="${k}">${optionen(D.sorten, x[k], s => s.name)}</select></label>`;
    if (art === 'pflanze') return `<label>${l}<select name="${k}">${optionen(D.pflanzen, x[k], p => `${p.name} (${p.durchgang})`)}</select></label>`;
    if (art === 'haken') return `<label>${l}<br><input type="checkbox" name="${k}" ${x[k] ? 'checked' : ''}></label>`;
    return feld(l, `name="${k}" ${k === 'name' ? 'required' : ''}`, x[k] ?? '');
  }).join('');
  return `<form data-form="stamm" data-liste="${liste}" data-id="${esc(x.id || '')}" class="karte"><div class="raster">${felder}</div>${x.archiviert ? '<p class="leise">Ausgeblendet: erscheint nicht mehr bei neuen Einträgen.</p>' : ''}<button class="${x.id ? '' : 'haupt'}">${x.id ? 'Speichern' : 'Anlegen'}</button>${x.id ? ` <button type="button" data-stammweg="${esc(x.id)}" data-aus="${liste}">Löschen</button>` : ''}${x.archiviert ? ` <button type="button" data-einblenden="${esc(x.id)}">Wieder einblenden</button>` : ''}</form>`;
}
// „Mehr“ in Abschnitte gegliedert, oben eine Sprungleiste. Sprungziele laufen über Knöpfe, weil „#…“ die Seite wechseln würde.
const MEHR_ABSCHNITTE = [['m-aussehen', 'Aussehen'], ['m-funktionen', 'Erweiterungen'], ['m-ziele', 'Zielwerte'], ['m-stamm', 'Stammdaten'], ['m-export', 'Export'], ['m-sicherung', 'Sicherung und Prüfung'], ['m-loeschen', 'Daten löschen']];
function seiteStamm() {
  const ex = seiteExport();
  const abschnitt = (id, inhalt) => `<section id="${id}" class="mehrabschnitt">${inhalt}</section>`;
  const stamm = Object.entries(STAMM).map(([k, [titel]]) =>
    `<details data-liste="${k}" ${offen.has(k) ? 'open' : ''}><summary><h3>${titel}</h3></summary>${D[k].map(x => stammZeile(k, x)).join('') || '<p class="leise">Noch keine. Vorlagen entstehen im Formular „Eintrag“ beim Ansatz.</p>'}${k === 'rezepte' ? '' : `<p class="leise">Neu:</p>${stammZeile(k, {})}`}</details>`).join('');
  return `<h1>Mehr</h1>
  <div class="sprungleiste chips reihe" role="group" aria-label="Zu Abschnitt springen">${MEHR_ABSCHNITTE.map(([id, t]) => `<button data-sprung="${id}">${t}</button>`).join('')}</div>
  ${abschnitt('m-aussehen', designBlock())}
  ${abschnitt('m-funktionen', funktionenBlock())}
  ${abschnitt('m-ziele', zieleBlock())}
  ${abschnitt('m-stamm', `<h2>Stammdaten</h2>${stamm}`)}
  ${abschnitt('m-export', `<h2>Export und Bericht</h2>${ex.export}`)}
  ${abschnitt('m-sicherung', `<h2>Sicherung und Prüfung</h2>${ex.sicherung}`)}
  ${abschnitt('m-loeschen', `<h2>Daten löschen</h2>${ex.loeschen}`)}`;
}

/* ---------- Rahmen und Ereignisse ---------- */
const SEITEN = { bericht:() => seiteBericht(), neu:seiteNeu, tagebuch:seiteTagebuch, diagramme:seiteDiagramme, pflanzen:() => seitePflanzen(), stamm:seiteStamm, sorten:() => seiteSorten(), saatgut:() => seiteSaatgut(), etiketten:() => seiteEtiketten(), sicherung:() => seiteSicherung() };
const seite = () => { const s = location.hash.slice(1).split('/')[0]; return SEITEN[s] ? s : 'tagebuch'; };
let gezeichnet = '', ungespeichert = false;
function zeige() {
  gezeichnet = heute();
  ansichtMerken();
  designAnwenden();
  const y = scrollY;
  let inhalt;
  try { inhalt = SEITEN[seite()](); }
  catch (e) {
    console.error(e);
    inhalt = `<h1>Fehler</h1><p class="karte">Diese Seite konnte nicht angezeigt werden (${esc(e.message)}). Prüfe unter <a href="#stamm">Mehr</a> die Daten oder geh zurück zum <a href="#tagebuch">Tagebuch</a>.</p>`;
  }
  $('#app').innerHTML = (versionAbweichung() ? `<p class="karte hinweis keindruck">Die Programmdateien sind Version ${esc(FRONT_VERSION)}, der Server läuft aber noch mit ${esc(VERSION)}. Bitte den Server beenden und neu starten.</p>` : '') + (D.beispiel ? '<p class="karte leise keindruck">Das sind Beispieldaten. Unter „Mehr“ kannst du leer starten.</p>' : '') + inhalt;
  ungespeichert = false;
  document.body.dataset.seite = seite();
  const navSeite = ['saatgut', 'etiketten'].includes(seite()) ? 'sorten' : seite() === 'sicherung' ? 'stamm' : seite();
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('aktiv', a.hash === '#' + navSeite));
  if (seite() === 'neu') proLiterZeigen();
  if (seite() === 'stamm') fotoPruefen();
  if (seite() === 'sicherung') sicherungenPruefen();
  const n = faelligAnzahl(), z = $('#zaehler'); z.hidden = !n; z.textContent = n;
  scrollTo(0, y);
}
addEventListener('hashchange', () => { offen.delete('p-stamm'); offen.delete('p-ernte'); offen.delete('s-stamm'); offen.delete('g-stamm'); zeige(); scrollTo(0, 0); const ap = $('#app'); ap.classList.remove('wechsel'); void ap.offsetWidth; ap.classList.add('wechsel'); });

$('#app').addEventListener('input', ev => {
  if (ev.target.getAttribute?.('aria-invalid')) { ev.target.removeAttribute('aria-invalid'); document.querySelectorAll('#app .feldfehler').forEach(x => x.remove()); }
  const t = ev.target, d = t.dataset;
  ungespeichert = true;
  if (!form || seite() !== 'neu') return;
  if (t.id !== 'foto') form.geaendert = true;
  if (d.f) form[d.f] = t.value;
  if (d.a) form.ansatz[d.a] = t.value;
  if (d.wv) (form.wieder ||= { text:'', tage:2 })[d.wv] = t.value;
  if (d.w) form.werte[d.w] = t.value;
  if (d.pp) (form.proPflanze[d.pp] ||= {})[d.k] = t.value;
  if (d.menge) setzePosten(d.menge, 'menge', t.value);
  if (d.prozent) setzePosten(d.prozent, 'prozent', t.value);
  if (d.menge || d.a === 'liter') proLiterZeigen();
});

// Enter in einem Eingabefeld des Formulars speichert den Eintrag (nicht in Notizfeld, Vorlagenname, Dateiauswahl)
$('#app').addEventListener('keydown', ev => {
  const t = ev.target;
  if (ev.key !== 'Enter' || seite() !== 'neu' || ev.isComposing || !t.matches('input:not([type=file]):not([type=checkbox]):not([type=radio]):not(#vorlagenname):not([data-fotoname]):not([data-wv=text])')) return;
  ev.preventDefault(); eintragSpeichern();
});
$('#app').addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.f === 'datum') pflanzenTageZeigen(); // nur die Tage in den Pflanzen-Knöpfen ändern, die Seite bleibt stehen
  if (t.id === 'fotopflanze') fotoZu = t.value;
  if (t.dataset.fotozu !== undefined && form?.fotos[Number(t.dataset.fotozu)]) { form.fotos[Number(t.dataset.fotozu)].pflanzeId = t.value; form.geaendert = true; }
  if (t.dataset.fotoname !== undefined && form?.fotos[Number(t.dataset.fotoname)]) { form.fotos[Number(t.dataset.fotoname)].original = t.value.trim().slice(0, 200); form.geaendert = true; }
  if (t.id === 'durchgang') { durchgang = t.value; zeige(); }
  if (t.id === 'foto') {
    const ziel = form, pflanzeId = $('#fotopflanze').value, dateien = [...t.files], ergebnis = Array(dateien.length).fill(null);
    t.value = '';
    ziel.geaendert = true;
    let fertig = 0, naechste = 0;
    melde(`Lade Foto 0 von ${dateien.length} …`);
    // Drei Fotos gleichzeitig verkleinern und hochladen, die Reihenfolge der Auswahl bleibt erhalten
    await Promise.all(Array.from({ length: Math.min(3, dateien.length) }, async () => {
      while (naechste < dateien.length) {
        const i = naechste++;
        try { ergebnis[i] = await fotoHochladen(dateien[i]); } catch { /* wird unten gezählt */ }
        melde(`Lade Foto ${++fertig} von ${dateien.length} …`);
      }
    }));
    const ok = ergebnis.filter(Boolean);
    for (const r of ok) ziel.fotos.push({ datei: r.datei, pflanzeId, original: r.original });
    const fehler = dateien.length - ok.length;
    melde(fehler ? `${fehler} von ${dateien.length} Fotos konnten nicht geladen werden (Format?). ${ok.length ? 'Die anderen sind geladen, noch speichern!' : ''}` : `${ok.length} ${ok.length === 1 ? 'Foto' : 'Fotos'} geladen. Noch speichern!`);
    if (seite() === 'neu' && form === ziel) zeige();
  }
});

$('#app').addEventListener('click', async ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('bildweg' in d) return;
  if (await pflanzenKlick(d)) return;
  if (await sortenKlick(d)) return;
  if (await saatgutKlick(d)) return;
  if (await aufgabeKlick(d)) return;
  if (await exportKlick(b)) return;
  if (await datenKlick(b)) return;
  if (etikettKlick(d)) return;
  if (fotosKlick(d)) return;
  if (tabelleKlick(d)) return;
  if (d.stammweg) return stammLoeschen(d.aus, d.stammweg);
  if (d.einblenden) { if (await speichern(() => delete finde('produkte', d.einblenden).archiviert)) zeige(); return; }
  if (form && seite() === 'neu' && (d.pflanze || d.typ || d.text || d.fotoweg || d.vorlage || b.id === 'letztes')) form.geaendert = true;
  if (d.verlauf) { verlaufReiter = d.verlauf; return zeige(); }
  if (d.sprung) { document.getElementById(d.sprung)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; }
  if ('filterweg' in d) { filterPflanze = ''; filterTyp = ''; zeige(); }
  else if (d.filter) { filterPflanze = filterPflanze === d.filter ? '' : d.filter; zeige(); }
  else if (d.gruppe !== undefined) { filterTyp = d.gruppe; zeige(); }
  else if ('mehr' in d) { tagebuchMax += 150; zeige(); }
  else if (d.woche) {
    if (!$('#w' + d.woche)) { tagebuchMax = Infinity; zeige(); } // Woche liegt noch außerhalb des gezeichneten Teils
    $('#w' + d.woche)?.scrollIntoView({ block:'start' });
  }
  else if (d.pflanze) { const l = form.pflanzenIds; form.pflanzenIds = l.includes(d.pflanze) ? l.filter(x => x !== d.pflanze) : [...l, d.pflanze]; zeige(); }
  else if (d.typ) { form.typ = d.typ; zeige(); }
  else if (d.text) { form.notiz = [form.notiz, d.text].filter(Boolean).join(', '); zeige(); }
  else if (d.fotoweg) { form.fotos.splice(Number(d.fotoweg), 1); zeige(); }
  else if ('fotoreihum' in d) {
    const ids = form.pflanzenIds.filter(id => finde('pflanzen', id));
    form.fotos.forEach((f, i) => { f.pflanzeId = ids[i % ids.length]; }); form.geaendert = true; zeige();
  }
  else if (d.bearbeiten) {
    form = structuredClone(finde('ereignisse', d.bearbeiten));
    form.ansatz ||= { liter:'', ec:'', ph:'', ecWasser:'', grund:'', posten:[] };
    location.hash = 'neu';
  }
  else if (d.loeschen) { if (await mitRueckgaengig('Eintrag gelöscht.', () => D.ereignisse = D.ereignisse.filter(e => e.id !== d.loeschen))) { if (form?.id === d.loeschen) form = null; zeige(); } }
  else if (b.id === 'letztes') {
    const alt = sortiert().find(e => e.typ === 'ansatz' && e.id !== form.id);
    if (!alt) return melde('Noch kein Ansatz vorhanden.');
    rezeptAnwenden(alt.ansatz, `Rezept vom ${datumDe(alt.datum)}`);
  }
  else if (d.vorlage) rezeptAnwenden(finde('rezepte', d.vorlage), `Vorlage „${finde('rezepte', d.vorlage).name}“`);
  else if (b.id === 'alsvorlage') vorlageSpeichern();
  else if (b.id === 'sichern') { b.disabled = true; await eintragSpeichern(); b.disabled = false; }
  else if (b.id === 'abbrechen') { form = null; zeige(); }
});

$('#app').addEventListener('toggle', ev => {
  const k = ev.target.dataset?.liste || ev.target.dataset?.merk;
  if (k === 'wochenleiste') wochenWahl = ev.target.open;
  else if (k) ev.target.open ? offen.add(k) : offen.delete(k);
}, true);

$('#app').addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target, w = Object.fromEntries(new FormData(f)), id = f.dataset.id || neueId();
  if (f.dataset.sendet) return; // Doppeltippen legt sonst alles zweimal an
  f.dataset.sendet = '1';
  let ok;
  try {
  if (f.dataset.form === 'regel') ok = await regelSpeichern(id, w);
  else if (f.dataset.form === 'aufgabe') ok = await aufgabeSpeichern(w);
  else if (f.dataset.form === 'stamm') {
    const liste = f.dataset.liste;
    if (liste === 'produkte') w.prozent = 'prozent' in w;
    ok = await speichern(() => {
      const x = finde(liste, id); x ? Object.assign(x, w) : D[liste].push({ id, ...w });
    });
  }
  else if (f.dataset.form === 'saatgut') ok = await saatgutSpeichern(id, w);
  else if (f.dataset.form === 'entnahme') ok = await entnahmeSpeichern(id, w);
  else if (f.dataset.form === 'sorte') ok = await sorteSpeichern(id, w);
  else if (f.dataset.form === 'design') ok = await designSpeichern(w);
  else if (f.dataset.form === 'pflanze') ok = await pflanzeSpeichern(id, w);
  else if (f.dataset.form === 'ernte') ok = await ernteSpeichern(id, w);
  else if (f.dataset.form === 'lebenszyklus') ok = await lebenszyklusSpeichern(id, w);
  else if (f.dataset.form === 'ziele') ok = await zieleSpeichern(w);
  else if (f.dataset.form === 'funktionen') ok = await speichern(() => { D.einstellungen.photo = w.photo === 'on'; D.einstellungen.etiketten = w.etiketten === 'on'; });
  } catch (e) { console.error(e); melde('Nicht gespeichert: ' + e.message); }
  finally { delete f.dataset.sendet; }
  if (ok) zeige();
});

// Beim Zurückkehren zum Tab den Stand vom anderen Gerät holen
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !D) return;
  await speicherKette; // laufende Speichervorgänge zuerst abschließen
  const alt = D.rev;
  await laden().catch(() => {});
  // Nie neu zeichnen, solange Eingaben offen sind
  if ((D.rev !== alt || gezeichnet !== heute()) && !ungespeichert) zeige();
});

addEventListener('DOMContentLoaded', () => laden().then(zeige).catch(() => {
  $('#app').innerHTML = `<h1>Keine Verbindung</h1><div class="karte"><p>GrownLog kann die Daten nicht laden. Meist läuft der Server nicht oder das Gerät ist nicht im selben Netz.</p>
    <p class="leise">Prüfe, ob <code>node server.js</code> läuft (oder der Docker-Container), und probiere es dann nochmal. Deine Daten sind davon nicht betroffen.</p>
    <p><button class="haupt" id="nochmal">Erneut versuchen</button></p></div>`;
  $('#nochmal').onclick = () => location.reload();
}));
