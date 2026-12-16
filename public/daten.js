'use strict';
// Datenprüfung: findet kaputte Verweise und falsche Typen, behebt sie auf Wunsch
const FOTODATEI = /^[a-f0-9]{24}\.(jpg|png)$/;
function datenPruefen(d, reparieren = false) {
  const m = [];
  const melden = (text, behebbar, tun) => { m.push({ text, behebbar }); if (reparieren && tun) tun(); };
  const ID = ['pflanzen','sorten','produkte','schraenke','chargen','ereignisse','aufgaben','regeln','rezepte'];
  const NAME = { pflanzen:'Pflanze', sorten:'Sorte', produkte:'Produkt', schraenke:'Schrank', chargen:'Saatgut', ereignisse:'Eintrag', aufgaben:'Erinnerung', regeln:'Regel', rezepte:'Rezeptvorlage' };
  for (const k of ID) {
    const gesehen = new Set();
    for (const x of d[k]) { if (!x.id || gesehen.has(x.id)) melden(`${NAME[k]}: doppelte oder fehlende ID`, true, () => x.id = neueId()); gesehen.add(x.id); }
  }
  const ids = k => new Set(d[k].map(x => x.id));
  const P = ids('pflanzen'), S = ids('sorten'), PR = ids('produkte'), K = ids('schraenke'), C = ids('chargen');
  const zahlen = (o, keys, wo) => { for (const k of keys) if (typeof o[k] === 'string' && o[k].trim() !== '') melden(`${wo}: „${o[k]}“ ist Text statt Zahl`, true, () => o[k] = zahl(o[k])); };
  const WAS = { sorteId:'eine Sorte', chargeId:'Saatgut', pflanzeId:'eine Pflanze' };
  // Verweis auf etwas, das es nicht mehr gibt, leeren
  const verweis = (o, key, menge, wo) => { if (o[key] && !menge.has(o[key])) melden(`${wo}: Verweis auf ${WAS[key]}, das es nicht mehr gibt`, true, () => o[key] = ''); };

  for (const p of d.pflanzen) {
    const wo = `Pflanze „${p.name}“`;
    verweis(p, 'sorteId', S, wo); verweis(p, 'chargeId', C, wo);
    if (p.umzuege.some(u => !K.has(u.schrankId))) melden(`${wo}: Umzug in gelöschten Schrank`, true, () => p.umzuege = p.umzuege.filter(u => K.has(u.schrankId)));
    if (!DATUM.test(p.keimdatum || '')) melden(`${wo}: Keimdatum fehlt oder ist ungültig`, false);
    const e = p.ernte || {};
    zahlen(e, ['nass','trocken','tage', ...NOTEN.map(n => n[0])], wo);
    if (p.medium && !MEDIEN.includes(p.medium)) melden(`${wo}: unbekanntes Medium „${p.medium}“`, true, () => p.medium = '');
    if (da(p.topf) && !(Number(p.topf) > 0)) melden(`${wo}: Topfgröße „${p.topf}“ ist keine positive Zahl`, true, () => p.topf = '');
    if (p.wuchs && !WUCHS.some(a => a[0] === p.wuchs)) melden(`${wo}: unbekannter Wuchs „${p.wuchs}“`, true, () => p.wuchs = '');
    if (p.bluete && !DATUM.test(p.bluete)) melden(`${wo}: Blütebeginn ist kein gültiges Datum`, true, () => p.bluete = '');
    else if (p.bluete && p.keimdatum && p.bluete < p.keimdatum) melden(`${wo}: Blütebeginn liegt vor dem Keimdatum`, false);
    if (p.status === 'geerntet' && !e.datum) melden(`${wo}: als geerntet markiert, aber ohne Erntedatum`, false);
    if (da(e.nass) && da(e.trocken) && e.trocken > e.nass) melden(`${wo}: Trockengewicht größer als Nassgewicht`, false);
    for (const [k, l] of NOTEN) if (da(e[k]) && !(e[k] >= 1 && e[k] <= 10)) melden(`${wo}: ${l} liegt nicht zwischen 1 und 10`, false);
  }
  const namen = new Set();
  for (const s of d.sorten) {
    const wo = `Sorte „${s.name}“`, k = normName(s.name);
    if (namen.has(k)) melden(`${wo}: Name kommt mehrfach vor`, false);
    namen.add(k);
    if (s.typ && !SORTE_TYPEN.some(t => t[0] === s.typ)) melden(`${wo}: unbekannter Typ „${s.typ}“`, true, () => s.typ = 'auto');
    for (const k2 of ['blueteSoll', 'ernteSoll']) if (s[k2] && !/^\d+$/.test(String(s[k2]))) melden(`${wo}: Soll-Tage sind keine ganze Zahl`, false);
  }
  for (const c of d.chargen) {
    const wo = `Saatgut „${c.name || c.id}“`;
    verweis(c, 'sorteId', S, wo);
    if (!c.sorteId) melden(`${wo}: gehört zu keiner Sorte`, false);
    zahlen(c, ['anzahl', 'getestet', 'gekeimt', 'preis'], wo);
    if (da(c.gekeimt) && da(c.getestet) && c.gekeimt > c.getestet) melden(`${wo}: mehr Samen gekeimt als eingelegt`, false);
    if (!Array.isArray(c.entnahmen)) { melden(`${wo}: Entnahmen fehlen`, true, () => c.entnahmen = []); continue; }
    for (const e of c.entnahmen) { zahlen(e, ['anzahl'], wo); if (!(e.anzahl > 0)) melden(`${wo}: Entnahme ohne gültige Anzahl`, true, () => c.entnahmen = c.entnahmen.filter(x => x.anzahl > 0)); }
    if (typeof c.anzahl === 'number' && d.pflanzen.filter(p => p.chargeId === c.id).length + c.entnahmen.reduce((s, e) => s + (Number(e.anzahl) || 0), 0) > c.anzahl) melden(`${wo}: mehr Samen gepflanzt oder entnommen als eingetragen`, false);
  }
  for (const a of d.aufgaben) {
    verweis(a, 'pflanzeId', P, `Erinnerung „${a.text}“`);
    if (!DATUM.test(a.faellig || '')) melden(`Erinnerung „${a.text}“: Fälligkeitsdatum fehlt oder ist ungültig`, false);
  }
  for (const r of d.regeln) {
    verweis(r, 'pflanzeId', P, `Regel „${r.text}“`);
    if (!AUSLOESER[r.ausloeser]) melden(`Regel „${r.text}“: unbekannter Auslöser`, false);
  }
  for (const r of d.rezepte) {
    if (r.posten.some(p => !PR.has(p.produktId))) melden(`Vorlage „${r.name}“: Produkt wurde gelöscht`, true, () => r.posten = r.posten.filter(p => PR.has(p.produktId)));
    zahlen(r, ['liter'], `Vorlage „${r.name}“`); r.posten.forEach(p => zahlen(p, ['menge','prozent'], `Vorlage „${r.name}“`));
  }
  const leer = [];
  for (const e of d.ereignisse) {
    const wo = `Eintrag vom ${e.datum}`;
    if (!DATUM.test(e.datum || '')) melden(`${wo}: Datum fehlt oder ist ungültig`, false);
    if (!TYPEN[e.typ]) melden(`${wo}: unbekannte Art „${e.typ}“`, true, () => e.typ = 'notiz');
    if (e.pflanzenIds.some(id => !P.has(id))) melden(`${wo}: Verweis auf gelöschte Pflanze`, true, () => e.pflanzenIds = e.pflanzenIds.filter(id => P.has(id)));
    if (!e.pflanzenIds.length || e.pflanzenIds.every(id => !P.has(id))) { melden(`${wo}: gehört zu keiner Pflanze`, true); leer.push(e.id); continue; }
    if (Object.keys(e.proPflanze).some(id => !e.pflanzenIds.includes(id))) melden(`${wo}: Pflanzenwerte ohne zugehörige Pflanze`, true, () => { for (const id of Object.keys(e.proPflanze)) if (!e.pflanzenIds.includes(id)) delete e.proPflanze[id]; });
    zahlen(e.werte, Object.keys(e.werte), wo);
    for (const w of Object.values(e.proPflanze)) zahlen(w, ['liter','hoehe','runoffEc','runoffPh'], wo);
    if (e.ansatz) {
      zahlen(e.ansatz, ['liter','ec','ph','ecWasser'], wo);
      if (e.ansatz.posten.some(p => !PR.has(p.produktId))) melden(`${wo}: Produkt wurde gelöscht`, true, () => e.ansatz.posten = e.ansatz.posten.filter(p => PR.has(p.produktId)));
      e.ansatz.posten.forEach(p => zahlen(p, ['menge','prozent'], wo));
    }
    if (e.fotos.some(f => !FOTODATEI.test(f.datei || ''))) melden(`${wo}: ungültiger Fotoname`, true, () => e.fotos = e.fotos.filter(f => FOTODATEI.test(f.datei || '')));
    if (e.fotos.some(f => f.pflanzeId && !P.has(f.pflanzeId))) melden(`${wo}: Foto einer gelöschten Pflanze zugeordnet`, true, () => e.fotos.forEach(f => { if (!P.has(f.pflanzeId)) f.pflanzeId = ''; }));
  }
  if (reparieren && leer.length) d.ereignisse = d.ereignisse.filter(e => !leer.includes(e.id));
  return m;
}
// Gleiche Meldungen zusammenfassen
function datenBericht(d) {
  const z = new Map();
  for (const x of datenPruefen(d)) { const k = x.text.replace(/„[^“]*“|vom [\d-]+/g, '…'); const v = z.get(k) || { ...x, text: x.text, n: 0 }; v.n++; z.set(k, v); }
  return [...z.values()];
}

// Unbenutzte Fotos (älter als ein Tag) in den Papierkorb verschieben
const benutzteFotos = () => new Set([...D.ereignisse.flatMap(e => e.fotos.map(f => f.datei)), ...D.sorten.map(s => s.bild), D.einstellungen.logo].filter(Boolean));
async function fotoPruefen() {
  const feld = $('#fotocheck');
  if (!feld) return;
  try {
    const liste = await fetch('/api/fotos').then(r => r.json()), benutzt = benutzteFotos();
    const frei = liste.filter(f => !benutzt.has(f.datei) && f.alterTage >= 1);
    feld.innerHTML = frei.length ? `<p>${frei.length} Fotos gehören zu keinem Eintrag (${fmt(frei.reduce((s, f) => s + f.bytes, 0) / 1e6, 1)}${NB}MB).</p><button data-fotoaufraeumen='${JSON.stringify(frei.map(f => f.datei))}'>In den Papierkorb verschieben</button>
      <p class="leise">Der Papierkorb ist der Ordner <code>data/papierkorb/</code>. Dort kannst du die Dateien endgültig löschen.</p>` : '<p class="leise">Keine unbenutzten Fotos.</p>';
  } catch { feld.textContent = ''; }
}
function seiteDatenpruefung() {
  const b = datenBericht(D);
  return `<div class="karte"><strong>Datenprüfung</strong>
    ${b.length ? `<ul class="befund">${b.map(x => `<li>${esc(x.text)}${x.n > 1 ? ` (${x.n}×)` : ''}${x.behebbar ? '' : ' <span class="leise">bitte selbst prüfen</span>'}</li>`).join('')}</ul>
      ${b.some(x => x.behebbar) ? '<button id="reparieren">Korrigieren</button>' : ''}` : '<p class="leise">Keine Auffälligkeiten in den Daten.</p>'}
    <div id="fotocheck"></div></div>`;
}
async function datenKlick(b) {
  if (b.id === 'reparieren') { if (await speichern(() => datenPruefen(D, true))) { zeige(); melde('Korrigiert und gespeichert.'); } }
  else if (b.dataset.fotoaufraeumen) {
    const r = await fetch('/api/fotos/aufraeumen', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ dateien: JSON.parse(b.dataset.fotoaufraeumen) }) });
    melde(r.ok ? `${(await r.json()).verschoben} Fotos in den Papierkorb verschoben.` : 'Aufräumen fehlgeschlagen.'); fotoPruefen();
  } else return false;
  return true;
}
