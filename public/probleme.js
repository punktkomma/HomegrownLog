'use strict';
// Problemverlauf: Ein Eintrag vom Typ „Problem“ hat einen Status (offen oder gelöst), ein Lösungsdatum und eine Notiz, was geholfen hat.
// Die Einträge danach (für dieselben Pflanzen) zeigen, was seitdem passiert ist.
const problemTitel = e => (e.notiz || Object.values(e.proPflanze || {}).map(w => w.notiz).find(Boolean) || 'Problem').split('\n')[0].slice(0, 80);
const problemGeloest = e => e.status === 'geloest';
const problemChip = e => `<span class="status ${problemGeloest(e) ? 'geloest' : 'offen'}">${problemGeloest(e) ? 'Gelöst' : 'Offen'}</span>`;
const problemPflanzen = e => e.pflanzenIds.map(id => finde('pflanzen', id)?.name).filter(Boolean).join(', ');

// Was seit dem Problem für dieselben Pflanzen eingetragen wurde, bis zur Lösung (offen: bis heute), die ältesten zuerst
function problemFolge(e) {
  if (problemGeloest(e) && !e.geloestAm) return []; // Altbestand ohne Lösungsdatum: kein Zeitraum bekannt
  const bis = problemGeloest(e) && e.geloestAm ? e.geloestAm : heute();
  const nach = x => x.datum > e.datum || (x.datum === e.datum && (x.zeit || '') > (e.zeit || ''));
  return D.ereignisse.filter(x => x.id !== e.id && nach(x) && x.datum <= bis && x.pflanzenIds.some(id => e.pflanzenIds.includes(id)))
    .sort((a, b) => (a.datum + (a.zeit || '')).localeCompare(b.datum + (b.zeit || '')));
}
function folgeText(x) {
  const a = x.ansatz;
  if (a) return [mit(a.liter, 'L'), da(a.ec) ? 'EC ' + fmtEc(a.ec) : '', da(a.ph) ? 'pH ' + fmtPh(a.ph) : ''].filter(Boolean).join(', ');
  const h = Object.values(x.proPflanze || {}).map(w => w.hoehe).filter(da);
  if (x.typ === 'messung' && h.length) return h.map(v => mit(v, 'cm')).join(', ');
  return (x.notiz || Object.values(x.proPflanze || {}).map(w => w.notiz).find(Boolean) || '').slice(0, 80);
}

// Zusatz in der Karte eines Problems: Lösung, Aktion und Verlauf
function problemDetail(e) {
  const folge = problemFolge(e);
  const bis = problemGeloest(e) && e.geloestAm ? `gelöst am ${datumDe(e.geloestAm)}` : 'bis heute';
  return `${problemGeloest(e)
    ? `<p class="notiz loesung"><b>Gelöst${e.geloestAm ? ' am ' + datumDe(e.geloestAm) : ''}.</b> ${e.loesung ? 'Geholfen hat: ' + esc(e.loesung) : '<span class="leise">Keine Notiz, was geholfen hat.</span>'}</p>`
    : `<div class="problemaktion"><button data-problemgeloest="${esc(e.id)}">Gelöst</button></div>`}
    ${folge.length ? `<details class="folge" data-merk="f-${esc(e.id)}" ${offen.has('f-' + e.id) ? 'open' : ''}><summary>Seitdem ${folge.length} ${folge.length === 1 ? 'Eintrag' : 'Einträge'}, ${bis}</summary>
      <ul>${folge.map(x => `<li><span class="leise">${datumDe(x.datum)}</span> <b>${esc(TYPEN[x.typ] || x.typ)}</b> ${esc(folgeText(x))}</li>`).join('')}</ul></details>` : ''}`;
}

// Seitenspalte im Tagebuch: offene Probleme der gezeigten Pflanzen
function problemBlock(ps) {
  const ids = new Set(ps.map(p => p.id));
  const offene = D.ereignisse.filter(e => e.typ === 'problem' && !problemGeloest(e) && e.pflanzenIds.some(id => ids.has(id))).sort((a, b) => a.datum.localeCompare(b.datum));
  if (!offene.length) return '';
  return `<section class="karte aufgaben probleme"><h2>Offene Probleme <span class="leise">${offene.length}</span></h2><ul>${offene.map(e => {
    const n = Math.max(0, -abstand(e.datum));
    return `<li><button data-problemgeloest="${esc(e.id)}" aria-label="Als gelöst markieren: ${esc(problemTitel(e))}">Gelöst</button>
      <span><b>${esc(problemTitel(e))}</b><small>${[esc(problemPflanzen(e)), n ? `seit ${n}${NB}${n === 1 ? 'Tag' : 'Tagen'}` : 'seit heute'].filter(Boolean).join(', ')}</small></span></li>`;
  }).join('')}</ul></section>`;
}
