'use strict';
// Saatgut: Chargen mit Herkunft, Eltern, Generation, Bestand und Keimtest
let saatgutFilter = 'alle';
const SAMENARTEN = [['', 'unbekannt'], ['feminisiert', 'feminisiert'], ['regulaer', 'regulär']];
const HERKUENFTE = [['', 'unbekannt'], ['gekauft', 'gekauft'], ['eigene Zucht', 'eigene Zucht'], ['Tausch', 'Tausch'], ['Geschenk', 'Geschenk']];
const ENTNAHMEGRUENDE = ['Keimtest', 'Verschenkt', 'Getauscht', 'Verloren', 'Sonstiges'];

const gepflanzt = c => D.pflanzen.filter(p => p.chargeId === c.id).length;
const entnommen = c => (c.entnahmen || []).reduce((s, e) => s + (Number(e.anzahl) || 0), 0);
// Samen, die noch da sind. Leer, wenn die Menge nicht eingetragen ist.
const bestand = c => Number.isFinite(c.anzahl) ? c.anzahl - gepflanzt(c) - entnommen(c) : '';
const bestandText = c => { const b = bestand(c); return b === '' ? '–' : `${b}${NB}von${NB}${c.anzahl}`; };
const keimrate = c => Number(c.getestet) > 0 && Number.isFinite(c.gekeimt) ? c.gekeimt / c.getestet * 100 : '';
const keimrateText = c => keimrate(c) === '' ? '–' : `${fmt(keimrate(c), 0)}${NB}%`;
const generationVon = c => c?.generation || finde('sorten', c?.sorteId)?.generation || '';
const jahrVon = c => /^\d{4}/.test(c?.datum || '') ? c.datum.slice(0, 4) : '';
const saatgutName = c => c.name || [finde('sorten', c.sorteId)?.name, generationVon(c), jahrVon(c)].filter(Boolean).join(' ') || 'Saatgut';
const elternText = (c, s) => [c?.mutter ?? s?.mutter, c?.vater ?? s?.vater].filter(Boolean).join(' × ');
const abstammung = (c, s) => [generationVon(c) || s?.generation, elternText(c, s)].filter(Boolean).map(esc).join(', ');
const bestandStufe = c => { const b = bestand(c); return b === '' ? '' : b <= 0 ? 'hoch' : b <= 3 ? 'mittel' : 'ok'; };

function saatgutForm(c) {
  const s = finde('sorten', c.sorteId), ist = !!c.id;
  const sel = (name, liste, wert) => `<select name="${name}">${liste.map(([k, l]) => `<option value="${k}" ${k === (wert || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return `<form data-form="saatgut" data-id="${esc(c.id || '')}">
    <h3>Allgemein</h3>
    <div class="raster">
      <label>Sorte *<select name="sorteId">${optionen(waehlbareSorten(c.sorteId), c.sorteId, x => x.name, 'bitte wählen')}</select></label>
      ${ist ? '' : feld('oder neue Sorte', 'name="neueSorte" placeholder="Name der neuen Sorte"', '')}
      ${feld('Bezeichnung', 'name="name" placeholder="leer lassen für Sorte, Generation und Jahr"', c.name || '')}
      <label>Samenart${sel('samenart', SAMENARTEN, c.samenart)}</label>
      <label>Herkunft${sel('herkunft', HERKUENFTE, c.herkunft)}</label>
      ${feld('Bezugsquelle', 'name="bezug" placeholder="Shop, Züchter, Person"', c.bezug || '')}
      ${feld('Chargen- oder Lotnummer', 'name="chargennr"', c.chargennr || '')}
      ${feld('Datum (gekauft oder geerntet)', 'name="datum"', c.datum || '', 'date')}</div>
    <h3>Abstammung</h3>
    <div class="raster">${feld('Mutter', 'name="mutter" list="elternliste"', c.mutter ?? s?.mutter ?? '')}${feld('Vater', 'name="vater" list="elternliste"', c.vater ?? s?.vater ?? '')}${feld('Generation', 'name="generation" list="generationen" placeholder="F1, F2, S1, BX1"', c.generation ?? s?.generation ?? '')}</div>
    <h3>Bestand</h3>
    <div class="raster">${zfeld('Anzahl Samen', 'name="anzahl"', c.anzahl)}${zfeld('Preis in €', 'name="preis"', c.preis)}${feld('Lagerort', 'name="lagerort" placeholder="Kühlschrank, Dose"', c.lagerort || '')}</div>
    <h3>Keimtest</h3>
    <div class="raster">${zfeld('Samen eingelegt', 'name="getestet"', c.getestet)}${zfeld('davon gekeimt', 'name="gekeimt"', c.gekeimt)}${feld('Getestet am', 'name="keimtestDatum"', c.keimtestDatum || '', 'date')}</div>
    <label>Notiz<textarea name="notiz" rows="2">${esc(c.notiz)}</textarea></label>
    <p class="leise">Die Samen von Keimtest, die du nicht pflanzt, trägst du unter „Entnahme“ ein. Pflanzen, die du diesem Saatgut zuordnest, zählen automatisch vom Bestand ab.</p>
    <div class="formaktionen"><button class="haupt">${ist ? 'Speichern' : 'Anlegen'}</button></div></form>`;
}

function saatgutListe() {
  const liste = [...D.chargen].sort((a, b) => (finde('sorten', a.sorteId)?.name || '').localeCompare(finde('sorten', b.sorteId)?.name || '', 'de') || (b.datum || '').localeCompare(a.datum || ''))
    .filter(c => saatgutFilter === 'alle' || (saatgutFilter === 'leer' ? bestand(c) !== '' && bestand(c) <= 0 : bestand(c) === '' || bestand(c) > 0));
  const n = f => D.chargen.filter(c => f === 'alle' || (f === 'leer' ? bestand(c) !== '' && bestand(c) <= 0 : bestand(c) === '' || bestand(c) > 0)).length;
  const summe = liste.map(bestand).filter(x => x !== '').reduce((a, b) => a + b, 0);
  return `${listen()}<header class="seitenkopf"><h1>Saatgut</h1>${etiketteAn() ? '<a class="knopf zweit" href="#etiketten">Etiketten</a> ' : ''}<a class="knopf" href="#saatgut/neu">Neues Saatgut</a></header>
    ${sortenTabs('saatgut')}
    <div class="werkzeug">${suchfeld('Saatgut suchen')}<div class="chips reihe segment">${[['alle', 'Alle'], ['vorrat', 'Vorrätig'], ['leer', 'Aufgebraucht']].map(([k, l]) => `<button data-gfilter="${k}" class="${saatgutFilter === k ? 'an' : ''}">${l} <small>${n(k)}</small></button>`).join('')}</div></div>
    ${liste.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle einfach"><thead><tr><th>Saatgut</th><th>Generation</th><th>Eltern</th><th>Herkunft</th><th class="zahl">Bestand</th><th class="zahl">Keimrate</th></tr></thead><tbody>
      ${liste.map(c => { const s = finde('sorten', c.sorteId);
        return `<tr data-text="${esc([saatgutName(c), s?.name, c.mutter, c.vater, c.bezug, c.chargennr, c.lagerort, c.herkunft].join(' ').toLowerCase())}"><td><a href="#saatgut/${esc(c.id)}"><b>${esc(saatgutName(c))}</b></a>${(s && c.name) || c.lagerort ? `<small class="leise block">${esc([s && c.name ? s.name : '', c.lagerort].filter(Boolean).join(', '))}</small>` : ''}</td>
          <td>${esc(generationVon(c)) || '–'}</td><td class="breit">${esc(elternText(c, s)) || '–'}</td><td>${esc([c.herkunft, jahrVon(c)].filter(Boolean).join(', ')) || '–'}</td>
          <td class="zahl">${bestandStufe(c) ? `<span class="einstufung ${bestandStufe(c)}">${bestandText(c)}</span>` : bestandText(c)}</td><td class="zahl">${keimrateText(c)}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td colspan="4"><b>Samen im Bestand (Chargen mit Menge)</b></td><td class="zahl"><b>${summe}</b></td><td></td></tr></tfoot></table></div>`
      : `<p class="karte">${D.chargen.length ? 'Kein Saatgut in dieser Ansicht.' : 'Noch kein Saatgut. Lege mit „Neues Saatgut“ die erste Charge an.'}</p>`}`;
}

function saatgutDetail(c) {
  const s = finde('sorten', c.sorteId), b = bestand(c), g = gepflanzt(c), e = entnommen(c);
  const pf = D.pflanzen.filter(p => p.chargeId === c.id);
  const i = Math.max(0, alleSortenSortiert().findIndex(x => x.id === c.sorteId));
  const karte = (t, w, k = '') => `<div><dt>${t}</dt><dd>${w}</dd><dd class="sub">${k}</dd></div>`;
  const alter = c.datum ? Math.max(0, Math.round((Date.parse(heute()) - Date.parse(c.datum)) / 2629800000)) : '';
  const anteil = Number.isFinite(c.anzahl) && c.anzahl > 0 ? Math.max(0, Math.min(100, b / c.anzahl * 100)) : 0;
  const eintraege = [...(c.entnahmen || [])].sort((x, y) => y.datum.localeCompare(x.datum));
  return `<a class="zurueck" href="#saatgut">Alles Saatgut</a>
    <header class="held" style="--pf:var(--f${i % 6})">${bildOder(s?.bild, s?.kuerzel || s?.name || c.name, `var(--f${i % 6})`)}
      <div><h1>${esc(saatgutName(c))}</h1>
      <p>${[s ? `<a href="#sorten/${esc(s.id)}">${esc(s.name)}</a>` : '', generationVon(c) ? `Generation ${esc(generationVon(c))}` : '', elternText(c, s) ? `aus ${esc(elternText(c, s))}` : '', esc(c.herkunft), esc(c.samenart)].filter(Boolean).join(', ')}</p></div></header>
    <p><a class="knopf" href="#pflanzen/neu/${esc(c.id)}">Pflanze aus diesem Saatgut anlegen</a>${etiketteAn() ? ` <a class="knopf zweit" href="#etiketten/${esc(c.id)}">Etikett drucken</a>` : ''}</p>
    <dl class="kennzahlen fuenf">${karte('Im Bestand', b === '' ? '–' : b, b === '' ? 'Menge fehlt' : `von ${c.anzahl} Samen`)}${karte('Gepflanzt', g, 'Pflanzen aus dem Saatgut')}${karte('Entnommen', e, 'Keimtest, Tausch, Verlust')}
      ${karte('Keimrate', keimrateText(c), keimrate(c) === '' ? 'kein Keimtest' : `${c.gekeimt} von ${c.getestet}${c.keimtestDatum ? `, ${datumZahl(c.keimtestDatum)}` : ''}`)}${karte('Alter', alter === '' ? '–' : alter < 12 ? `${alter}${NB}Mon.` : `${fmt(alter / 12, 1)}${NB}J.`, c.lagerort ? esc(c.lagerort) : 'kein Lagerort')}</dl>
    ${Number.isFinite(c.anzahl) ? `<div class="bestandbalken" title="${fmt(anteil, 0)} % übrig"><i style="width:${anteil.toFixed(1)}%"></i></div>` : ''}
    ${b !== '' && b < 0 ? '<p class="karte hinweis">Es wurden mehr Samen gepflanzt oder entnommen, als eingetragen sind. Prüfe die Menge.</p>' : ''}
    <h2>Entnahme</h2>
    <form class="karte" data-form="entnahme" data-id="${esc(c.id)}"><div class="raster">${feld('Datum *', 'name="datum" required', heute(), 'date')}${zfeld('Anzahl Samen *', 'name="anzahl" required', '')}
      <label>Grund<select name="grund">${ENTNAHMEGRUENDE.map(x => `<option>${x}</option>`).join('')}</select></label>${feld('Notiz', 'name="notiz"', '')}</div>
      <div class="formaktionen"><button class="haupt">Anlegen</button></div></form>
    ${eintraege.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle einfach"><thead><tr><th>Datum</th><th class="zahl">Anzahl</th><th>Grund</th><th>Notiz</th><th class="aktion"></th></tr></thead><tbody>
      ${eintraege.map(x => `<tr><td>${datumZahl(x.datum)}</td><td class="zahl">${x.anzahl}</td><td>${esc(x.grund)}</td><td class="breit">${esc(x.notiz)}</td><td class="aktion"><button data-entnahmeweg="${esc(c.id)}|${esc(x.id)}" aria-label="Entnahme löschen">Löschen</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    <h2>Pflanzen aus diesem Saatgut</h2>${pf.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle einfach"><thead><tr><th>Pflanze</th><th>Durchgang</th><th>Keimdatum</th><th>Status</th></tr></thead><tbody>
      ${[...pf].sort((x, y) => y.keimdatum.localeCompare(x.keimdatum)).map(p => `<tr><td><a href="#pflanzen/${esc(p.id)}"><b>${esc(p.name)}</b></a></td><td>${esc(p.durchgang)}</td><td>${datumZahl(p.keimdatum)}</td><td>${esc(p.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="karte">Noch keine Pflanze aus diesem Saatgut.</p>'}
    ${listen()}${abschnitt('g-stamm', 'Saatgut bearbeiten', saatgutForm(c))}
    <p><button data-saatgutweg="${esc(c.id)}">Saatgut löschen</button></p>`;
}

function seiteSaatgut() {
  const [, arg, arg2] = location.hash.split('/');
  if (arg === 'neu') {
    const s = finde('sorten', arg2);
    const c = { id: '', sorteId: s?.id || '', mutter: s?.mutter, vater: s?.vater, generation: s?.generation, datum: heute() };
    return `<a class="zurueck" href="#saatgut">Alles Saatgut</a><h1>Neues Saatgut</h1>${listen()}<div class="karte">${saatgutForm(c)}</div>`;
  }
  const c = arg && finde('chargen', arg);
  return c ? saatgutDetail(c) : saatgutListe();
}

async function saatgutSpeichern(id, w) {
  const num = ['anzahl', 'preis', 'getestet', 'gekeimt'], falsch = num.map(k => w[k]).find(keineZahl);
  if (falsch !== undefined) { melde(`„${falsch}“ ist keine Zahl.`); return false; }
  for (const k of num) w[k] = zahl(w[k]);
  for (const k of ['anzahl', 'getestet', 'gekeimt']) if (w[k] !== '' && (w[k] < 0 || !Number.isInteger(w[k]))) { melde('Samenzahlen müssen ganze Zahlen ab 0 sein.'); return false; }
  if (w.preis !== '' && w.preis < 0) { melde('Der Preis darf nicht negativ sein.'); return false; }
  if (w.getestet !== '' && w.gekeimt !== '' && w.gekeimt > w.getestet) { melde('Es können nicht mehr Samen keimen, als eingelegt wurden.'); return false; }
  for (const k of ['name', 'mutter', 'vater', 'generation', 'bezug', 'chargennr', 'lagerort', 'notiz']) w[k] = String(w[k] || '').trim();
  const alt = finde('chargen', id);
  if (alt && Number.isFinite(w.anzahl) && w.anzahl < gepflanzt(alt) + entnommen(alt)) { melde(`Es sind schon ${gepflanzt(alt) + entnommen(alt)} Samen gepflanzt oder entnommen. Die Menge kann nicht kleiner sein.`); return false; }
  const neueSorte = String(w.neueSorte || '').trim(); delete w.neueSorte;
  if (!w.sorteId && !neueSorte) { melde('Bitte eine Sorte wählen oder eine neue eingeben.'); return false; }
  if (!w.sorteId && sorteNachName(neueSorte)) w.sorteId = sorteNachName(neueSorte).id;
  const neu = !finde('chargen', id);
  const ok = await speichern(() => {
    if (!w.sorteId) { w.sorteId = neueId(); D.sorten.push({ id: w.sorteId, name: neueSorte, kuerzel: '', zuechter: '', mutter: w.mutter, vater: w.vater, generation: w.generation }); }
    const c = finde('chargen', id);
    if (c && c.sorteId !== w.sorteId) for (const p of D.pflanzen) if (p.chargeId === id && p.sorteId === c.sorteId) p.sorteId = w.sorteId; // Pflanzen folgen der neuen Sorte
    c ? Object.assign(c, w) : D.chargen.push({ id, entnahmen: [], ...w });
  });
  if (ok && neu) { location.hash = 'saatgut/' + id; return false; }
  return ok;
}
async function entnahmeSpeichern(id, w) {
  if (keineZahl(w.anzahl) || !(zahl(w.anzahl) > 0) || !Number.isInteger(zahl(w.anzahl))) { melde('Bitte eine ganze Zahl über 0 eingeben.'); return false; }
  if (!DATUM.test(w.datum || '')) { melde('Bitte ein gültiges Datum eingeben.'); return false; }
  const b = bestand(finde('chargen', id));
  if (b !== '' && zahl(w.anzahl) > b) { melde(`Im Bestand sind nur ${b} Samen.`); return false; }
  return speichern(() => { (finde('chargen', id).entnahmen ||= []).push({ id: neueId(), datum: w.datum, anzahl: zahl(w.anzahl), grund: ENTNAHMEGRUENDE.includes(w.grund) ? w.grund : 'Sonstiges', notiz: (w.notiz || '').trim() }); });
}
async function saatgutLoeschen(id) {
  const c = finde('chargen', id), n = gepflanzt(c);
  if (n) return alert(`Aus „${saatgutName(c)}“ stehen noch ${n} ${n === 1 ? 'Pflanze' : 'Pflanzen'} in der Liste. Ändere zuerst deren Zuordnung beim Saatgut.`);
  if (await mitRueckgaengig(`„${saatgutName(c)}“ gelöscht.`, () => D.chargen = D.chargen.filter(x => x.id !== id))) location.hash = 'saatgut';
}
async function saatgutKlick(d) {
  if (d.gfilter) { saatgutFilter = d.gfilter; zeige(); }
  else if (d.saatgutweg) await saatgutLoeschen(d.saatgutweg);
  else if (d.entnahmeweg) {
    const [cid, eid] = d.entnahmeweg.split('|');
    if (await mitRueckgaengig('Entnahme gelöscht.', () => { const c = finde('chargen', cid); c.entnahmen = c.entnahmen.filter(x => x.id !== eid); })) zeige();
  } else return false;
  return true;
}
