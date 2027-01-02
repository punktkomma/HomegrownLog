'use strict';
// Tagebuch als Tabelle: eine Zeile pro Eintrag, Spalten wählbar, Datum sortierbar
let tagebuchAnsicht = 'karten', tabRichtung = 'ab', tabDichte = 'bequem';
try { tagebuchAnsicht = localStorage.getItem('grownlog-ansicht') === 'tabelle' ? 'tabelle' : 'karten'; tabDichte = localStorage.getItem('grownlog-dichte') === 'kompakt' ? 'kompakt' : 'bequem'; } catch {}
const SPALTEN = [['tag','Tag'], ['pflanzen','Pflanzen'], ['liter','Liter'], ['ec','EC'], ['ph','pH'], ['wasserec','Wasser-EC'], ['rezept','Rezept'], ['messwerte','Messwerte'], ['pflanzenwerte','Je Pflanze'], ['notiz','Notiz'], ['fotos','Fotos']];
// Kurzer Kopf in der Tabelle, die volle Bezeichnung als Erklärung (Spaltenwahl nennt weiter die vollen Namen)
const SPALTEN_KURZ = { pflanzen:['Pfl.','Pflanzen'], liter:['L','Liter angesetzt'], wasserec:['W-EC','Wasser-EC'], messwerte:['Mess.','Messwerte'], pflanzenwerte:['Je Pfl.','Werte je Pflanze'], fotos:['Foto','Fotos'], tag:['Tag','Tag seit Keimung'] };
const tabSpalten = new Set(['tag','pflanzen','liter','ec','ph','rezept','pflanzenwerte','notiz','fotos']);
try {
  const gemerkt = JSON.parse(localStorage.getItem('grownlog-spalten') || 'null');
  if (Array.isArray(gemerkt)) { tabSpalten.clear(); for (const k of gemerkt) if (SPALTEN.some(s => s[0] === k)) tabSpalten.add(k); }
} catch {}

function tabellenZeile(e, bezug, ps) {
  const a = e.ansatz, an = k => tabSpalten.has(k);
  const namen = e.pflanzenIds.map(id => finde('pflanzen', id)).filter(Boolean);
  const alle = namen.length >= D.pflanzen.filter(p => p.durchgang === ps[0]?.durchgang).length;
  const messwerte = WERTE.filter(([k]) => da(e.werte[k])).map(([k, l]) => `${a && (k === 'ec' || k === 'ph') ? 'Tank-' : ''}${l} ${k === 'ec' ? fmtEc(e.werte[k]) : k === 'ph' ? fmtPh(e.werte[k]) : fmt(e.werte[k])}`);
  const je = Object.entries(e.proPflanze).filter(([id]) => !filterPflanze || id === filterPflanze).map(([id, w]) => {
    const t = [mit(w.hoehe, 'cm'), mit(w.liter, 'L'), da(w.runoffEc) ? `Runoff-EC ${fmtEc(w.runoffEc)}` : '', da(w.runoffPh) ? `Runoff-pH ${fmtPh(w.runoffPh)}` : '', w.notiz].filter(Boolean);
    return t.length ? `<b>${esc(finde('pflanzen', id)?.name || '?')}</b> ${t.map(esc).join(', ')}` : '';
  }).filter(Boolean);
  const rezept = a?.posten.map(p => { const pr = finde('produkte', p.produktId); return `${prodName((pr?.name || '?').replace(/ \(.*\)/, ''))} ${mit(p.menge, esc(pr?.einheit), 3)}`; }).join(', ') || '';
  const zahlZelle = (v, f, c = '') => `<td class="zahl ${c}">${da(v) ? f(v) : ''}</td>`;
  const hatDetails = (an('rezept') && rezept) || (an('pflanzenwerte') && je.length) || (an('notiz') && (e.notiz || a?.grund)) || (an('fotos') && e.fotos.length) || (an('messwerte') && messwerte.length);
  return `<tr class="t-${esc(e.typ)}${offeneZeilen.has(e.id) ? ' auf' : ''}" data-zeile="${esc(e.id)}">
    <td class="tdat"><b>${datumZahl(e.datum).slice(0, 6)}${datumZahl(e.datum).slice(8)}</b><small>${esc(e.zeit || '')}</small></td>
    ${an('tag') ? `<td class="zahl c-tag">${bezug && tagVon(bezug, e.datum) > 0 ? tagVon(bezug, e.datum) : ''}</td>` : ''}
    <td class="tart"><span class="art">${esc(TYPEN[e.typ] || e.typ)}</span>${e.typ === 'problem' ? ` ${problemChip(e)}` : ''}</td>
    ${an('pflanzen') ? `<td class="c-pflanzen">${alle ? '<span class="leise">alle</span>' : namen.map(p => esc(p.name)).join(', ')}</td>` : ''}
    ${an('liter') ? zahlZelle(a?.liter, v => fmt(v), 'c-kurz') : ''}${an('ec') ? zahlZelle(a?.ec, fmtEc, 'c-kurz') : ''}${an('ph') ? zahlZelle(a?.ph, fmtPh, 'c-kurz') : ''}${an('wasserec') ? zahlZelle(a?.ecWasser, fmtEc) : ''}
    ${an('rezept') ? `<td class="breit c-detail">${rezept}</td>` : ''}${an('messwerte') ? `<td class="c-detail">${esc(messwerte.join(', '))}</td>` : ''}
    ${an('pflanzenwerte') ? `<td class="breit c-detail c-je">${je.join('<br>')}</td>` : ''}
    ${an('notiz') ? `<td class="breit notiz c-detail">${esc([a?.grund && 'Warum: ' + a.grund, e.notiz].filter(Boolean).join('. '))}</td>` : ''}
    ${an('fotos') ? (tabDichte === 'bequem' && e.fotos.length ? `<td class="c-detail c-fotos">${fotoVorschau(e)}</td>` : `<td class="zahl c-detail">${e.fotos.length || ''}</td>`) : ''}
    <td class="aktion"><button class="klein" data-bearbeiten="${esc(e.id)}" aria-label="Eintrag vom ${datumZahl(e.datum)} bearbeiten">Bearbeiten</button>${hatDetails ? `<button class="klein nurhandy ik-nur" data-zeilenauf aria-expanded="${offeneZeilen.has(e.id)}" title="Details zeigen oder verbergen" aria-label="Details zum Eintrag vom ${datumZahl(e.datum)}">${ikon('runter')}</button>` : ''}</td></tr>`;
}
// Leere Tage: auch Tage ohne Eintrag erscheinen, von der Keimung bis zum prognostizierten Ende (Ernte nach Soll)
let tabLeer = true;
try { tabLeer = localStorage.getItem('grownlog-leeretage') !== 'aus'; } catch {}
const WOCHENTAG = new Intl.DateTimeFormat('de-DE', { weekday: 'short', timeZone: 'UTC' });
const tagPlus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const kurzDatum = d => { const z = datumZahl(d); return z.slice(0, 6) + z.slice(8); };
// Ernte nach Soll bzw. tatsächliche Ernte. Ohne Soll (Photo ohne Angabe) oder bei beendeten Pflanzen gibt es keine Prognose.
const prognoseEnde = ps => ps.reduce((m, p) => { const s = sollVon(p), d = p.ernte?.datum || (p.status === 'aktiv' && !s.keine ? tagPlus(p.keimdatum, s.ernte - 1) : ''); return d > m ? d : m; }, '');
function meilensteine(ps) {
  const m = new Map(), alle = ps.length;
  const add = (d, text, name) => { const z = m.get(d) || new Map(); z.set(text, [...(z.get(text) || []), name]); m.set(d, z); };
  for (const p of ps) {
    const s = sollVon(p);
    if (s.keine) continue;
    if (!p.bluete) add(tagPlus(p.keimdatum, s.bluete - 1), 'Blüte nach Soll', p.name);
    if (!p.ernte?.datum && p.status === 'aktiv') add(tagPlus(p.keimdatum, s.ernte - 1), 'Ernte nach Soll', p.name);
  }
  // je Tag Zeilen "Ernte nach Soll: A, B" bzw. ohne Namen, wenn nur eine Pflanze betrachtet wird
  return new Map([...m].map(([d, z]) => [d, [...z].map(([text, namen]) => alle > 1 ? `${text}: ${namen.length === alle ? 'alle Pflanzen' : namen.join(', ')}` : text)]));
}
// Bequeme Ansicht: bis zu drei Vorschaubilder je Eintrag, Antippen öffnet die Großansicht nur mit den Fotos dieses Eintrags
function fotoVorschau(e) {
  const n = e.fotos.length;
  return e.fotos.slice(0, 3).map((f, i) => `<button class="vorschau" data-tabfoto="${esc(e.id)}|${i}" aria-label="Foto ${i + 1} von ${n} vom ${datumZahl(e.datum)} öffnen"><img loading="lazy" decoding="async" src="/fotos/${esc(f.datei)}" alt=""></button>`).join('') + (n > 3 ? `<span class="mehr">+${n - 3}</span>` : '');
}
function tabelleFoto(w) {
  const [id, i] = w.split('|'), e = finde('ereignisse', id);
  if (!e?.fotos[Number(i)]) return;
  const liste = e.fotos.map(f => ({ datei: f.datei, original: f.original || '', datum: e.datum, pflanzeId: f.pflanzeId || (e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : '') }));
  fotoListe = liste; fotoQuelle = { einzeln: false, liste, bezug: finde('pflanzen', liste[0].pflanzeId) || null };
  lbZeige(Number(i)); lb.showModal();
}
function leerZeile(d, bezug, sp, anzahl, ms, heut) {
  const t = bezug ? tagVon(bezug, d) : 0, zukunft = d > heut, an = k => tabSpalten.has(k);
  const hin = ms.get(d);
  // Art bleibt kurz („Prognose“, „Heute“), der Text („Ernte nach Soll: Pflanze A“) steht in der Spalte Notiz
  const art = hin ? 'Prognose' : d === heut ? 'Heute' : '';
  const text = hin ? hin.map(esc).join('<br>') : '';
  const rest = sp.filter(([k]) => k !== 'tag');
  const zellen = !text ? (rest.length ? `<td colspan="${rest.length}"></td>` : '')
    : an('notiz') ? rest.map(([k]) => k === 'notiz' ? `<td class="breit notiz">${text}</td>` : '<td></td>').join('')
    : rest.length ? `<td colspan="${rest.length}" class="breit">${text}</td>` : '';
  return `<tr class="leertag${zukunft ? ' zukunft' : ''}${d === heut ? ' heute' : ''}${hin ? ' meilenstein' : ''}"${d === heut ? ' id="heutezeile"' : ''}>
    <td class="tdat"><b>${kurzDatum(d)}</b><small>${WOCHENTAG.format(new Date(d + 'T12:00Z'))}</small></td>
    ${an('tag') ? `<td class="zahl c-tag">${t > 0 ? t : ''}</td>` : ''}
    <td class="tart">${art ? `<span class="leise">${art}</span>` : ''}</td>
    ${zellen}
    <td class="aktion"><button class="klein leer" data-eintragam="${d}" aria-label="Eintrag für den ${datumZahl(d)} anlegen">Eintrag</button></td></tr>`;
}
function tagebuchTabelle(liste, bezug, ps) {
  const sp = SPALTEN.filter(([k]) => tabSpalten.has(k)), anzahl = sp.length + 3, heut = heute();
  const auf = tabRichtung === 'auf';
  // Einträge je Tag (liste ist neueste zuerst); ohne leere Tage gilt weiter die Begrenzung auf tagebuchMax
  const proTag = new Map();
  for (const e of tabLeer ? liste : liste.slice(0, tagebuchMax)) { if (!proTag.has(e.datum)) proTag.set(e.datum, []); proTag.get(e.datum).push(e); }
  let tage = [...proTag.keys()];
  if (tabLeer && bezug) {
    const imBlick = filterPflanze ? [bezug] : ps, ende = prognoseEnde(imBlick);
    const von = [bezug.keimdatum, ...tage].sort()[0], bis = [ende, imBlick.some(p => p.status === 'aktiv') && (!ende || heut <= tagPlus(ende, 21)) ? heut : '', ...tage].sort().at(-1);
    const alleTage = new Set(tage);
    for (let d = bezug.keimdatum; d <= bis && alleTage.size < 800; d = tagPlus(d, 1)) alleTage.add(d);
    tage = [...alleTage].filter(d => d >= von).sort();
  } else tage.sort();
  if (!auf) tage.reverse();
  const ms = tabLeer ? meilensteine(filterPflanze ? [bezug] : ps) : new Map();
  let woche = null;
  const body = tage.map(d => {
    const w = bezug ? Math.ceil(tagVon(bezug, d) / 7) : 0;
    const kopf = w !== woche ? `<tr class="woche"><th colspan="${anzahl}"><span>Woche ${w}</span></th></tr>` : '';
    woche = w;
    const es = proTag.get(d);
    if (!es) return kopf + leerZeile(d, bezug, sp, anzahl, ms, heut);
    return kopf + (auf ? [...es].reverse() : es).map(e => tabellenZeile(e, bezug, ps)).join('');
  }).join('');
  return `<details class="spalten" data-merk="spalten" ${offen.has('spalten') ? 'open' : ''}><summary>Spalten</summary>
      <div class="spaltenwahl">${SPALTEN.map(([k, l]) => `<label><input type="checkbox" data-spalte="${k}" ${tabSpalten.has(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></details>
    <div class="tabwerkzeug"><div class="chips segment dichte" role="group" aria-label="Zeilenabstand">${[['bequem','Bequem'],['kompakt','Kompakt']].map(([k, l]) => `<button data-dichte="${k}" aria-pressed="${tabDichte === k}" class="${tabDichte === k ? 'an' : ''}">${l}</button>`).join('')}</div><label class="schalter"><input type="checkbox" data-leeretage ${tabLeer ? 'checked' : ''}> Tage ohne Eintrag anzeigen</label>
      ${tabLeer && body.includes('id="heutezeile"') ? '<button type="button" data-zuheute>Zu heute springen</button>' : ''}</div>
    <div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle ${tabDichte}"><thead><tr>
      <th><button class="alslink" data-tabsort aria-label="Datum sortieren">Datum ${tabRichtung === 'ab' ? '↓' : '↑'}</button></th>
      ${tabSpalten.has('tag') ? kopfTip('Tag', 'Tag seit Keimung') : ''}<th>Art</th>
      ${SPALTEN.filter(([k]) => k !== 'tag' && tabSpalten.has(k)).map(([k, l]) => SPALTEN_KURZ[k] ? kopfTip(SPALTEN_KURZ[k][0], SPALTEN_KURZ[k][1], ['liter','ec','ph','wasserec','fotos'].includes(k) ? 'zahl' : '') : `<th class="${['liter','ec','ph','wasserec','fotos'].includes(k) ? 'zahl' : k === 'notiz' ? 'notiz' : ''}">${l}</th>`).join('')}<th class="aktion"><span class="nursr">Aktion</span></th></tr></thead>
      <tbody>${body || `<tr><td colspan="${anzahl}">Keine Einträge für diese Auswahl.</td></tr>`}</tbody></table></div>`;
}
function tabelleKlick(d) {
  if (d.dichte) { tabDichte = d.dichte; try { localStorage.setItem('grownlog-dichte', d.dichte); } catch {} zeige(); }
  else if (d.ansicht) { tagebuchAnsicht = d.ansicht; try { localStorage.setItem('grownlog-ansicht', d.ansicht); } catch {} zeige(); }
  else if ('zuheute' in d) { document.getElementById('heutezeile')?.scrollIntoView({ block: 'center' }); }
  else if (d.tabfoto) tabelleFoto(d.tabfoto);
  else if (d.eintragam) { form = leeresFormular(); form.datum = d.eintragam; form.pflanzenIds = filterPflanze ? [filterPflanze] : form.pflanzenIds; form.geaendert = true; location.hash = 'neu'; }
  else if ('tabsort' in d) { tabRichtung = tabRichtung === 'ab' ? 'auf' : 'ab'; zeige(); }
  else return false;
  return true;
}
$('#app').addEventListener('change', ev => {
  if (ev.target.dataset?.leeretage !== undefined) { tabLeer = ev.target.checked; try { localStorage.setItem('grownlog-leeretage', tabLeer ? 'an' : 'aus'); } catch {} zeige(); return; }
  const k = ev.target.dataset?.spalte;
  if (!k) return;
  ev.target.checked ? tabSpalten.add(k) : tabSpalten.delete(k);
  try { localStorage.setItem('grownlog-spalten', JSON.stringify([...tabSpalten])); } catch {}
  zeige();
});
