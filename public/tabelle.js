'use strict';
// Tagebuch als Tabelle: eine Zeile pro Eintrag, Spalten wählbar, Datum sortierbar
let tagebuchAnsicht = 'karten', tabRichtung = 'ab';
try { tagebuchAnsicht = localStorage.getItem('grownlog-ansicht') === 'tabelle' ? 'tabelle' : 'karten'; } catch {}
const SPALTEN = [['tag','Tag'], ['pflanzen','Pflanzen'], ['liter','Liter'], ['ec','EC'], ['ph','pH'], ['wasserec','Wasser-EC'], ['rezept','Rezept'], ['messwerte','Messwerte'], ['pflanzenwerte','Je Pflanze'], ['notiz','Notiz'], ['fotos','Fotos']];
const tabSpalten = new Set(['tag','pflanzen','liter','ec','ph','rezept','pflanzenwerte','notiz','fotos']);

function tabellenZeile(e, bezug, ps) {
  const a = e.ansatz, an = k => tabSpalten.has(k);
  const namen = e.pflanzenIds.map(id => finde('pflanzen', id)).filter(Boolean);
  const alle = namen.length >= D.pflanzen.filter(p => p.durchgang === ps[0]?.durchgang).length;
  const messwerte = WERTE.filter(([k]) => da(e.werte[k])).map(([k, l]) => `${a && (k === 'ec' || k === 'ph') ? 'Tank-' : ''}${l} ${k === 'ec' ? fmtEc(e.werte[k]) : k === 'ph' ? fmtPh(e.werte[k]) : fmt(e.werte[k])}`);
  const je = Object.entries(e.proPflanze).filter(([id]) => !filterPflanze || id === filterPflanze).map(([id, w]) => {
    const t = [mit(w.hoehe, 'cm'), mit(w.liter, 'L'), da(w.runoffEc) ? `Runoff-EC ${fmtEc(w.runoffEc)}` : '', da(w.runoffPh) ? `Runoff-pH ${fmtPh(w.runoffPh)}` : '', w.notiz].filter(Boolean);
    return t.length ? `<b>${esc(finde('pflanzen', id)?.name || '?')}</b> ${t.map(esc).join(', ')}` : '';
  }).filter(Boolean);
  const rezept = a?.posten.map(p => { const pr = finde('produkte', p.produktId); return `${esc((pr?.name || '?').replace(/ \(.*\)/, ''))} ${mit(p.menge, esc(pr?.einheit), 3)}`; }).join(', ') || '';
  const zahlZelle = (v, f) => `<td class="zahl">${da(v) ? f(v) : ''}</td>`;
  return `<tr class="t-${esc(e.typ)}">
    <td class="tdat"><b>${datumZahl(e.datum).slice(0, 6)}${datumZahl(e.datum).slice(8)}</b><small>${esc(e.zeit || '')}</small></td>
    ${an('tag') ? `<td class="zahl">${bezug && tagVon(bezug, e.datum) > 0 ? tagVon(bezug, e.datum) : ''}</td>` : ''}
    <td><span class="art">${esc(TYPEN[e.typ] || e.typ)}</span></td>
    ${an('pflanzen') ? `<td>${alle ? '<span class="leise">alle</span>' : namen.map(p => esc(p.name)).join(', ')}</td>` : ''}
    ${an('liter') ? zahlZelle(a?.liter, v => fmt(v)) : ''}${an('ec') ? zahlZelle(a?.ec, fmtEc) : ''}${an('ph') ? zahlZelle(a?.ph, fmtPh) : ''}${an('wasserec') ? zahlZelle(a?.ecWasser, fmtEc) : ''}
    ${an('rezept') ? `<td class="breit">${rezept}</td>` : ''}${an('messwerte') ? `<td>${esc(messwerte.join(', '))}</td>` : ''}
    ${an('pflanzenwerte') ? `<td class="breit">${je.join('<br>')}</td>` : ''}
    ${an('notiz') ? `<td class="breit">${esc([a?.grund && 'Warum: ' + a.grund, e.notiz].filter(Boolean).join('. '))}</td>` : ''}
    ${an('fotos') ? `<td class="zahl">${e.fotos.length || ''}</td>` : ''}
    <td><button data-bearbeiten="${esc(e.id)}" aria-label="Eintrag vom ${datumZahl(e.datum)} bearbeiten">Bearbeiten</button></td></tr>`;
}
function tagebuchTabelle(liste, bezug, ps) {
  const zeilen = tabRichtung === 'auf' ? [...liste].reverse() : liste;
  const sp = SPALTEN.filter(([k]) => tabSpalten.has(k)), anzahl = sp.length + 3;
  let woche = null;
  const body = zeilen.map(e => {
    const w = Math.ceil(tagVon(bezug, e.datum) / 7);
    const kopf = w !== woche ? `<tr class="woche"><th colspan="${anzahl}">Woche ${w}</th></tr>` : '';
    woche = w;
    return kopf + tabellenZeile(e, bezug, ps);
  }).join('');
  return `<details class="spalten" data-merk="spalten" ${offen.has('spalten') ? 'open' : ''}><summary>Spalten</summary>
      <div class="spaltenwahl">${SPALTEN.map(([k, l]) => `<label><input type="checkbox" data-spalte="${k}" ${tabSpalten.has(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></details>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr>
      <th><button class="alslink" data-tabsort aria-label="Datum sortieren">Datum ${tabRichtung === 'ab' ? '↓' : '↑'}</button></th>
      ${tabSpalten.has('tag') ? '<th class="zahl">Tag</th>' : ''}<th>Art</th>
      ${SPALTEN.filter(([k]) => k !== 'tag' && tabSpalten.has(k)).map(([k, l]) => `<th class="${['liter','ec','ph','wasserec','fotos'].includes(k) ? 'zahl' : ''}">${l}</th>`).join('')}<th></th></tr></thead>
      <tbody>${body || `<tr><td colspan="${anzahl}">Keine Einträge für diese Auswahl.</td></tr>`}</tbody></table></div>`;
}
function tabelleKlick(d) {
  if (d.ansicht) { tagebuchAnsicht = d.ansicht; try { localStorage.setItem('grownlog-ansicht', d.ansicht); } catch {} zeige(); }
  else if ('tabsort' in d) { tabRichtung = tabRichtung === 'ab' ? 'auf' : 'ab'; zeige(); }
  else return false;
  return true;
}
$('#app').addEventListener('change', ev => {
  const k = ev.target.dataset?.spalte;
  if (!k) return;
  ev.target.checked ? tabSpalten.add(k) : tabSpalten.delete(k);
  zeige();
});
