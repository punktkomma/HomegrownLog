'use strict';
// Diagramme: Zeichenfläche und Liniendiagramm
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
  for (const r of reihen) if (r.bis > x1 && r.punkte.length) x1 = r.bis; // Höhe bleibt gleich, bis die Pflanze endet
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
    // Ohne neue Messung bleibt der Wert gleich: gestrichelt bis zum Ende der Pflanze, ohne Punkt
    const fort = r.bis > pts.at(-1)[0] ? `<polyline stroke-linejoin="round" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round" opacity=".8" points="${X(pts.at(-1)[0])},${Y(pts.at(-1)[1])} ${X(r.bis)},${Y(pts.at(-1)[1])}"><title>${esc(r.name)}: keine neue Messung, Höhe unverändert bis Tag ${r.bis}</title></polyline>` : '';
    return flaeche + fort + `<polyline stroke-linejoin="round" fill="none" stroke="${c}" stroke-width="3" points="${pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}"/>` +
      pts.map(p => `<circle class="punkt-tip" cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" fill="${c}" stroke="transparent" stroke-width="22" data-tip="${esc(r.name)}, Tag ${p[0]}: ${fmt(p[1])}"/>`).join('');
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
    (ps.length ? diagramm('Höhe (cm)', ps.map(p => ({ name:p.name, farbe:farbeVon(p.id), punkte: punkte(e => e.proPflanze[p.id]?.hoehe, p), bis: letzterTag(p) ? tagVon(p, letzterTag(p)) : 0 })), undefined, { marker }) +
      diagramm('EC', [{ name:'Ansatz', punkte: punkte(e => e.ansatz?.ec) }, { name:'Tankmessung', punkte: punkte(e => e.werte.ec) }, { name:'Runoff (Mittel)', punkte: punkte(e => mittel(Object.values(e.proPflanze).map(q => q.runoffEc))) }], undefined, { marker, band: zielBand('ec') }) +
      diagramm('pH', [{ name:'Ansatz', punkte: punkte(e => e.ansatz?.ph) }, { name:'Tankmessung', punkte: punkte(e => e.werte.ph) }, { name:'Runoff (Mittel)', punkte: punkte(e => mittel(Object.values(e.proPflanze).map(q => q.runoffPh))) }], undefined, { marker, band: zielBand('ph') }) +
      zielKarte(ev) +
      diagramm('Angesetzte Liter (Summe)', [{ name:'Liter', punkte: verbrauch }], undefined, { marker }) +
      diagramm('DLI', [{ name:'DLI', punkte: punkte(e => e.werte.dli) }], undefined, { marker }) : '');
}
