'use strict';
// Bericht für eine einzelne Pflanze: eine übersichtliche, druckbare Seite (als PDF speicherbar)
let berichtFotos = true;

function seitePflanzenbericht(p) {
  const ev = sortiert().reverse().filter(e => e.pflanzenIds.includes(p.id));
  const hoehe = ev.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => [tagVon(p, e.datum), Number(e.proPflanze[p.id].hoehe)]);
  const reihe = (k, farbe, name) => ({ name, farbe, punkte: ev.filter(e => da(e.ansatz?.[k])).map(e => [tagVon(p, e.datum), Number(e.ansatz[k])]) });
  const gegossen = ev.reduce((s, e) => s + (Number(e.proPflanze[p.id]?.liter) || 0), 0);
  const e = p.ernte || {}, soll = sollVon(p);
  const ende = e.datum || (p.status === 'aktiv' ? heute() : ev.at(-1)?.datum || heute());
  const tagText = d => d ? `${datumZahl(d)} (Tag ${tagVon(p, d)})` : '';
  const sorte = name('sorten', p.sorteId), charge = finde('chargen', p.chargeId);
  const umzuege = (p.umzuege || []).map(u => `${esc(name('schraenke', u.schrankId) || '?')} ab ${datumZahl(u.datum)}`).join(', ');
  const zeile = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
  const kachel = (titel, wert, klein = '') => `<div><small>${titel}</small><b>${wert}</b>${klein ? `<span>${klein}</span>` : ''}</div>`;
  const fotos = ev.flatMap(x => x.fotos.filter(f => !f.pflanzeId || f.pflanzeId === p.id).map(f => ({ ...f, datum: x.datum })));
  let woche = null;
  const zeilen = ev.map(x => {
    const w = Math.ceil(tagVon(p, x.datum) / 7), kopf = w !== woche ? `<tr class="woche"><th colspan="4">Woche ${w}</th></tr>` : '';
    woche = w;
    const t = eintragText(x, p.id);
    return `${kopf}<tr><td>${datumZahl(x.datum)}</td><td class="zahl">${tagVon(p, x.datum)}</td><td>${esc(typName(x.typ))}</td><td>${t.map(esc).join('<br>') || '<span class="leise">–</span>'}</td></tr>`;
  }).join('');
  const noten = NOTEN.filter(([k]) => da(e[k])).map(([k, l]) => `${l} ${e[k]}`).join(', ');
  return `<div class="bericht pflanzenbericht">
    <div class="leiste"><button class="haupt" id="drucken">Drucken oder als PDF speichern</button><button data-zurueckpflanze="${esc(p.id)}">Zurück</button>
      <label class="schalter"><input type="checkbox" data-berichtfotos ${berichtFotos ? 'checked' : ''}> Fotos einbeziehen</label></div>
    <header class="berichtkopf"><h1>${esc(einstellungen().name)}: ${esc(p.name)}</h1>
      <p class="leise">${[esc(sorte), esc(p.durchgang), esc(p.status)].filter(Boolean).join(' · ')} · Bericht vom ${datumZahl(heute())}</p></header>
    <div class="bkennzahlen">
      ${kachel('Alter', `${tagVon(p, ende)} Tage`, `Woche ${Math.ceil(tagVon(p, ende) / 7)}`)}
      ${hoehe.length ? kachel('Höhe', mit(hoehe.at(-1)[1], 'cm', 1), `Höchstwert ${mit(Math.max(...hoehe.map(h => h[1])), 'cm', 1)}`) : ''}
      ${kachel('Einträge', ev.length, fotos.length ? `${fotos.length} Fotos` : '')}
      ${gegossen ? kachel('Gegossen', mit(gegossen, 'L', 1)) : ''}
      ${Number(e.trocken) > 0 ? kachel('Ertrag trocken', mit(e.trocken, 'g', 1), Number(e.nass) > 0 ? `nass ${mit(e.nass, 'g', 1)}` : '') : ''}</div>
    <h2>Stammdaten</h2>
    <dl class="bstamm">
      ${zeile('Sorte', esc(sorte))}${zeile('Saatgut', charge ? esc(saatgutName(charge)) : '')}
      ${zeile('Keimung', tagText(p.keimdatum))}${zeile('Blüte ab', p.bluete ? tagText(p.bluete) : soll.bluete ? `nicht eingetragen (Soll Tag ${soll.bluete})` : '')}
      ${zeile('Ernte', e.datum ? tagText(e.datum) : soll.ernte && p.status === 'aktiv' ? `Soll Tag ${soll.ernte}` : '')}
      ${zeile('Medium', esc(p.medium))}${zeile('Topf', topfText(p))}${zeile('Standort', umzuege)}
      ${zeile('Bewertung', esc(noten))}${zeile('Notiz zur Ernte', esc(e.notiz || ''))}</dl>
    ${hoehe.length > 1 ? diagramm('Höhe (cm)', [{ name: p.name, farbe: farbeVon(p.id), punkte: hoehe }]) : ''}
    <div class="berichtcharts">${[reihe('ec', 'var(--wasser)', 'EC'), reihe('ph', 'var(--bernstein)', 'pH')].map(r => r.punkte.length > 1 ? diagramm(`${r.name} der Ansätze`, [r], Math.round(chartBreite() / 2)) : '').join('')}</div>
    <h2>Einträge</h2>
    <table class="eintraege"><thead><tr><th>Datum</th><th class="zahl">Tag</th><th>Art</th><th>Inhalt</th></tr></thead><tbody>${zeilen || '<tr><td colspan="4">Noch keine Einträge.</td></tr>'}</tbody></table>
    ${berichtFotos && fotos.length ? `<h2>Fotos</h2><div class="berichtfotogitter">${fotos.map(f => `<figure><img src="/fotos/${esc(f.datei)}" alt=""><figcaption>Tag ${tagVon(p, f.datum)}, ${datumZahl(f.datum)}${f.original ? `<br>${esc(f.original)}` : ''}</figcaption></figure>`).join('')}</div>` : ''}
    <p class="berichtfuss leise">Erstellt mit GrownLog ${esc(FRONT_VERSION)}</p>
  </div>`;
}
