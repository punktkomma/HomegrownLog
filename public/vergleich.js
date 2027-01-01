'use strict';
// Zwei Durchgänge nebeneinander, ausgerichtet nach Tag seit Keimung
let vergleichA = '', vergleichB = '', stichtag = '';

function durchgangDaten(name) {
  const pflanzen = D.pflanzen.filter(p => p.durchgang === name), bezug = aeltestePflanze(pflanzen);
  const ids = pflanzen.map(p => p.id);
  const ev = sortiert().reverse().filter(e => e.pflanzenIds.some(id => ids.includes(id)))
    .map(e => ({ ...e, tag: tagVon(bezug, e.datum) }));
  return { name, pflanzen, bezug, ev, laenge: Math.max(1, ...ev.map(e => e.tag)) };
}
const mittel = werte => { const v = werte.filter(da); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : ''; };

// Stand eines Durchgangs bis einschließlich Tag n
function standAm(g, n) {
  const bis = g.ev.filter(e => e.tag <= n), zurueck = [...bis].reverse();
  return {
    hoehe: mittel(g.pflanzen.map(p => zurueck.find(e => da(e.proPflanze[p.id]?.hoehe))?.proPflanze[p.id].hoehe)),
    ec: zurueck.find(e => da(e.ansatz?.ec))?.ansatz.ec ?? '',
    ph: zurueck.find(e => da(e.ansatz?.ph))?.ansatz.ph ?? '',
    liter: literSumme(bis) || '',
  };
}
function ergebnis(g) {
  const ernte = g.pflanzen.filter(p => p.ernte?.datum);
  const trocken = g.pflanzen.map(p => p.ernte?.trocken).filter(da);
  return {
    pflanzen: g.pflanzen.length,
    tage: mittel(ernte.map(p => tagVon(p, p.ernte.datum))),
    trocken: trocken.length ? trocken.reduce((a, b) => a + b, 0) : '',
    jePflanze: mittel(trocken),
    note: mittel(g.pflanzen.map(p => mittel(NOTEN.map(([k]) => p.ernte?.[k])))),
  };
}
function vergleichstabelle(a, b, zeilen, werteA, werteB) {
  return `<table class="vergleich zweier"><thead><tr><th><span class="nursr">Kennzahl</span></th><th><i class="punktA"></i>${esc(a.name)}</th><th><i class="punktB"></i>${esc(b.name)}</th><th>Differenz</th></tr></thead><tbody>${zeilen.map(([k, titel, stellen]) => {
    const x = werteA[k], y = werteB[k], d = da(x) && da(y) ? y - x : '';
    const anzeigen = v => !da(v) ? '–' : k === 'ec' ? fmtEc(v) : k === 'ph' ? fmtPh(v) : fmt(v, stellen);
    return `<tr><td>${titel}</td><td>${anzeigen(x)}</td><td>${anzeigen(y)}</td><td>${da(d) ? (d > 0 ? '+' : d < 0 ? '−' : '±') + fmt(Math.abs(d), stellen) : '–'}</td></tr>`;
  }).join('')}</tbody></table>`;
}
function seiteVergleich(alle) {
  if (alle.length < 2) return '<p class="karte">Zum Vergleichen brauchst du zwei Durchgänge. Gib neuen Pflanzen unter „Pflanzen“ einen neuen Namen bei „Durchgang“.</p>';
  // Vorauswahl: B ist der neueste, A der davor
  if (!alle.includes(vergleichB)) vergleichB = alle[0];
  if (!alle.includes(vergleichA)) vergleichA = alle.find(n => n !== vergleichB);
  const a = durchgangDaten(vergleichA), b = durchgangDaten(vergleichB);
  const max = Math.max(a.laenge, b.laenge);
  const datenTag = g => Math.max(0, ...g.ev.filter(e => e.ansatz || Object.values(e.proPflanze).some(q => da(q.hoehe))).map(e => e.tag));
  const vorschlag = Math.min(...[a, b].map(datenTag).filter(x => x > 0), max);
  const n = Math.min(max, Math.max(1, Number(stichtag) || vorschlag));
  const wahl = (id, wert, titel) => `<label>${titel}<select id="${id}">${alle.map(x => `<option ${x === wert ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  const reihen = (fn, fort) => [[a, 'var(--akzent)'], [b, 'var(--bernstein)']].map(([g, farbe]) => ({ name: g.name, farbe, punkte: fn(g), bis: fort ? g.laenge : 0 })); // fort: ohne neue Messung bleibt der Wert gleich
  const je = wert => g => g.ev.map(e => [e.tag, wert(e, g)]).filter(([, v]) => da(v));
  const kumuliert = g => { let s = 0; return g.ev.filter(e => e.ansatz?.liter).map(e => [e.tag, s += e.ansatz.liter]); };
  return `<div class="raster">${wahl('vergleichA', vergleichA, 'Durchgang A')}${wahl('vergleichB', vergleichB, 'Durchgang B')}
      <label>Stand an Tag<input id="stichtag" type="number" min="1" max="${max}" value="${n}"></label></div>
    <div class="karte quer"><strong>Stand an Tag ${n}</strong>${vergleichstabelle(a, b, [['hoehe','Höhe (cm, Mittel)',1], ['ec','Letzter EC',2], ['ph','Letzter pH',2], ['liter','Liter angesetzt',1]], standAm(a, n), standAm(b, n))}</div>
    <div class="karte quer"><strong>Ergebnis</strong>${vergleichstabelle(a, b, [['pflanzen','Pflanzen',0], ['tage','Tage bis Ernte',0], ['trocken','Trocken gesamt (g)',1], ['jePflanze','Trocken je Pflanze (g)',1], ['note','Bewertung (Mittel)',1]], ergebnis(a), ergebnis(b))}</div>
    ${diagramm('Höhe im Mittel (cm)', reihen(je((e, g) => mittel(g.pflanzen.map(p => e.proPflanze[p.id]?.hoehe))), true))}
    ${diagramm('EC im Ansatz', reihen(je(e => e.ansatz?.ec)))}
    ${diagramm('pH im Ansatz', reihen(je(e => e.ansatz?.ph)))}
    ${diagramm('Angesetzte Liter (Summe)', reihen(kumuliert))}`;
}
document.addEventListener('change', ev => {
  const { id, value } = ev.target;
  if (id === 'vergleichA') vergleichA = value;
  else if (id === 'vergleichB') vergleichB = value;
  else if (id === 'stichtag') stichtag = value;
  else return;
  zeige();
});
