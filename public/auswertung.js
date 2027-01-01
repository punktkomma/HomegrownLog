'use strict';
// Auswertung über alle Durchgänge: Ertrag, Effizienz und Bewertung je Pflanze, Sorte, Durchgang und Schrank
let auswSort = 'trocken';
// mittel() kommt aus vergleich.js

// Kennzahlen einer geernteten Pflanze (nur mit Trockengewicht). Liter: Ansatz geteilt durch die Pflanzen im Eintrag, also eine Schätzung.
function ernteKennzahlen(p) {
  const e = p.ernte || {};
  if (!(Number(e.trocken) > 0)) return null;
  const tage = e.datum ? tagVon(p, e.datum) : '';
  const liter = D.ereignisse.reduce((s, ev) => da(ev.ansatz?.liter) && ev.pflanzenIds.includes(p.id) ? s + ev.ansatz.liter / ev.pflanzenIds.length : s, 0);
  const hoehen = D.ereignisse.map(ev => ev.proPflanze[p.id]?.hoehe).filter(da).map(Number);
  const noten = Object.fromEntries(NOTEN.map(([k]) => [k, da(e[k]) ? Number(e[k]) : '']));
  const trocken = Number(e.trocken), nass = da(e.nass) ? Number(e.nass) : '';
  return { p, name: p.name, sorte: finde('sorten', p.sorteId)?.name || 'ohne Sorte', durchgang: p.durchgang, schrank: schrankVon(p), medium: p.medium || '', topf: Number(p.topf) > 0 ? Number(p.topf) : '', proTopf: Number(p.topf) > 0 ? Number(e.trocken) / Number(p.topf) : '', keimdatum: p.keimdatum, ernte: e.datum || '', blueteTag: blueteTag(p),
    nass, trocken, tage: tage > 0 ? tage : '', proTag: tage > 0 ? trocken / tage : '', liter: liter > 0 ? liter : '', proLiter: liter > 0 ? trocken / liter : '',
    verlust: nass > 0 && trocken <= nass ? (1 - trocken / nass) * 100 : '', hoehe: hoehen.length ? Math.max(...hoehen) : '', noten, note: mittel(Object.values(noten)) };
}
const alleErnten = () => D.pflanzen.map(ernteKennzahlen).filter(Boolean);

const gruppeVon = (name, l) => ({ name, n: l.length, trocken: mittel(l.map(x => x.trocken)), summe: l.reduce((s, x) => s + x.trocken, 0), tage: mittel(l.map(x => x.tage)), blueteTag: mittel(l.map(x => x.blueteTag)),
  proTag: mittel(l.map(x => x.proTag)), proLiter: mittel(l.map(x => x.proLiter)), proTopf: mittel(l.map(x => x.proTopf)), verlust: mittel(l.map(x => x.verlust)), note: mittel(l.map(x => x.note)), ...Object.fromEntries(NOTEN.map(([k]) => [k, mittel(l.map(x => x.noten[k]))])) });
const gruppiere = (liste, key) => { const m = new Map(); for (const x of liste) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m].map(([k, l]) => gruppeVon(k, l)); };

const AUSW_SPALTEN = [['n','Pfl.',0,false,'Pflanzen'], ['trocken','Ø g',1,true,'Ø Trockengewicht in g'], ['summe','Σ g',0,false,'Summe Trockengewicht in g'], ['blueteTag','Blüte',0,false,'Ø Blüte ab Tag'], ['tage','Tage',0,false,'Ø Tage bis zur Ernte'], ['proTag','g/Tag',2,true,'Gramm pro Tag'], ['proLiter','g/L',2,true,'Gramm pro Liter Nährlösung'], ['proTopf','g/Topf-L',1,true,'Gramm pro Liter Topfvolumen'], ['verlust','Verl. %',0,false,'Verlust beim Trocknen in %'], ...NOTEN.map(([k, l]) => [k, l, 1, true, 'Ø Bewertung ' + l]), ['note','Note',1,true,'Ø aller Bewertungen']];
function auswTabelle(titel, gruppen) {
  if (!gruppen.length) return '';
  const sp = AUSW_SPALTEN.filter(([k]) => gruppen.some(g => da(g[k]))); // Spalten ohne einen einzigen Wert ausblenden
  const best = Object.fromEntries(sp.filter(s => s[3]).map(([k]) => [k, gruppen.length > 1 ? Math.max(...gruppen.map(g => g[k]).filter(da)) : null]));
  const erste = titel.replace(/^Nach /, '');
  return `<h2>${titel}</h2><div class="tabwrap" tabindex="0"><table class="tagebuchtabelle auswtabelle"><thead><tr><th>${esc(erste)}</th>${sp.map(([, l, , , v]) => kopfTip(l, v)).join('')}</tr></thead><tbody>
    ${gruppen.map(g => `<tr><td class="tdat">${esc(g.name)}</td>${sp.map(([k,, st]) => `<td class="zahl ${da(g[k]) && g[k] === best[k] ? 'beste' : ''}">${da(g[k]) ? fmt(g[k], st) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

const RANG = { trocken:['Trockengewicht', 'g', 1], proTag:['Gramm pro Tag', 'g', 2], proLiter:['Gramm pro Liter', 'g', 2], note:['Ø Note', '', 1] };
function auswSchraenke(l) {
  const gr = new Map();
  for (const x of l) { const k = `${x.durchgang}|${x.schrank}`; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(x); }
  const zeilen = [...gr].map(([, g]) => {
    const s = D.schraenke.find(k => k.name === g[0].schrank), ids = g.map(x => x.p.id);
    const watt = zahl(s?.watt) || mittel(D.ereignisse.filter(e => e.pflanzenIds.some(id => ids.includes(id))).map(e => e.werte.watt));
    const summe = g.reduce((t, x) => t + x.trocken, 0);
    return { durchgang: g[0].durchgang, schrank: g[0].schrank || '–', n: g.length, summe, watt: watt || '', proWatt: watt ? summe / watt : '' };
  }).filter(z => z.watt);
  if (!zeilen.length) return '';
  return `<h2>Ertrag je Schrank und Watt</h2><div class="tabwrap" tabindex="0"><table class="tagebuchtabelle"><thead><tr><th>Durchgang</th><th>Schrank</th>${kopfTip('Pfl.', 'Pflanzen')}${kopfTip('Σ g', 'Summe Trockengewicht in g')}${kopfTip('W', 'Lichtleistung in Watt')}${kopfTip('g/W', 'Gramm pro Watt')}</tr></thead><tbody>
    ${zeilen.map(z => `<tr><td>${esc(z.durchgang)}</td><td>${esc(z.schrank)}</td><td class="zahl">${z.n}</td><td class="zahl">${fmt(z.summe, 0)}</td><td class="zahl">${fmt(z.watt, 0)}</td><td class="zahl"><b>${fmt(z.proWatt, 2)}</b></td></tr>`).join('')}</tbody></table></div>
    <p class="leise">Watt aus „Mehr“ → Schränke, sonst der Mittelwert der eingetragenen Wattwerte.</p>`;
}

function seiteAuswertung() {
  const l = alleErnten();
  if (!l.length) return '<p class="karte">Noch keine Ernte mit Trockengewicht. Trage sie unter „Pflanzen“ bei „Ernte und Bewertung“ ein, dann erscheint hier die Auswertung.</p>';
  const summe = l.reduce((s, x) => s + x.trocken, 0), bestePflanze = [...l].sort((a, b) => b.trocken - a.trocken)[0];
  const [titel, einheit, st] = RANG[auswSort];
  const rang = l.filter(x => da(x[auswSort])).sort((a, b) => b[auswSort] - a[auswSort]), max = Math.max(...rang.map(x => x[auswSort]), 1e-9);
  const karte = (t, w, einh, klein) => `<div><dt>${t}</dt><dd>${w}<small>${einh}</small></dd><dd class="sub">${klein}</dd></div>`;
  const tage = mittel(l.map(x => x.tage));
  return `<dl class="kennzahlen">
      ${karte('Geerntet', l.length, NB + (l.length === 1 ? 'Pflanze' : 'Pflanzen'), (n => `${n} ${n === 1 ? 'Durchgang' : 'Durchgänge'}`)(new Set(l.map(x => x.durchgang)).size))}
      ${karte('Ertrag gesamt', fmt(summe, 0), NB + 'g trocken', 'alle Pflanzen')}
      ${karte('Ø je Pflanze', fmt(summe / l.length, 1), NB + 'g', tage !== '' ? `nach Ø ${fmt(tage, 0)} Tagen` : '')}
      ${karte('Beste Pflanze', fmt(bestePflanze.trocken, 0), NB + 'g', esc(bestePflanze.name) + ', ' + esc(bestePflanze.sorte))}</dl>
    <div class="auswkopf"><h2>Rangfolge</h2><label class="wahl"><span>nach</span><select id="auswsort">${Object.entries(RANG).map(([k, [n]]) => `<option value="${k}" ${k === auswSort ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    ${rang.length ? `<div class="rang">${rang.map(x => `<span class="rname">${esc(x.name)} <small>${esc(x.sorte)}, ${esc(x.durchgang)}</small></span><span class="rbalken"><i style="background:${farbeVon(x.p.id)};width:${x[auswSort] / max * 100}%"></i></span><b>${fmt(x[auswSort], st)}${einheit ? NB + einheit : ''}</b>`).join('')}</div>` : `<p class="leise">Für „${titel}“ fehlen Angaben (zum Beispiel Erntedatum oder Ansatz-Liter).</p>`}
    ${auswTabelle('Nach Sorte', gruppiere(l, x => x.sorte))}
    ${auswTabelle('Nach Durchgang', gruppiere(l, x => x.durchgang))}
    ${l.some(x => x.medium) ? auswTabelle('Nach Medium', gruppiere(l, x => x.medium || 'nicht angegeben')) : ''}
    ${l.some(x => x.topf) ? auswTabelle('Nach Topfgröße', gruppiere(l, x => x.topf ? `${fmt(x.topf)} L` : 'nicht angegeben').sort((a, b) => (parseFloat(String(a.name).replace(',', '.')) || 1e9) - (parseFloat(String(b.name).replace(',', '.')) || 1e9))) : ''}
    ${auswSchraenke(l)}
    <p class="leise">Gramm pro Liter ist geschätzt: Jeder Ansatz wird zu gleichen Teilen auf die Pflanzen des Eintrags verteilt. Verlust % ist das Gewicht, das beim Trocknen verloren geht. Hervorgehoben ist jeweils der beste Wert. „g pro L Topf“ ist das Trockengewicht geteilt durch das Topfvolumen. Vergleiche nach Medium und Topfgröße sind nur ein Hinweis, weil sich meist auch Sorte, Durchgang und Pflege unterscheiden.</p>`;
}
$('#app').addEventListener('change', ev => { if (ev.target.id === 'auswsort') { auswSort = ev.target.value; zeige(); } });
