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

const DATUM = /^20\d\d-\d\d-\d\d$/; // Datum als JJJJ-MM-TT, Jahr 2000 bis 2099 (fängt Tippfehler wie 0001 oder 1926 ab)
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
    <div class="formaktionen"><button class="haupt">Speichern</button></div></form>`;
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
    if (r.status === 422) { const f = (await r.json().catch(() => ({}))).fehler; await laden(); melde(f || 'Nicht gespeichert: Daten abgelehnt.'); return false; }
    if (!r.ok) throw new Error();
    const antwort = await r.json();
    D.rev = antwort.rev;
    if (antwort.migriert) await laden(); // der Server hat ältere Daten auf den neuen Aufbau umgewandelt
    melde('Gespeichert');
    return true;
  } catch {
    await laden().catch(() => {});
    melde(navigator.onLine === false ? 'Nicht gespeichert: keine Verbindung. Versuch es nochmal, sobald du wieder online bist.' : 'Nicht gespeichert. Läuft der Server? Deine Eingaben bleiben im Formular stehen.');
    return false;
  }
}
