'use strict';
// Verlauf: Sollwerte, Zielbereiche und die Wochenauswertung eines Durchgangs

// Zielbereich aus „Mehr“ → Zielwerte, als Band im Diagramm
function zielBand(art) {
  const z = D.einstellungen?.ziele || {}, von = Number(z[art + 'Von']), bis = Number(z[art + 'Bis']);
  if (!(von > 0) || !(bis >= von)) return undefined;
  return { von, bis, text: `Ziel ${art === 'ph' ? fmtPh(von) + ' bis ' + fmtPh(bis) : fmtEc(von) + ' bis ' + fmtEc(bis)}` };
}
// Senkrechte Linien: Blüte (tatsächlich oder nach Soll), Ernte (tatsächlich oder nach Soll) und heute
function verlaufMarker(p) {
  if (!p) return [];
  const s = sollVon(p), m = [];
  const blTag = blueteTag(p);
  if (blTag !== '') m.push({ x: blTag, text: `Blüte ${blTag}`, fest: true, farbe: 'var(--bernstein)' });
  else if (!s.keine && p.status === 'aktiv') m.push({ x: s.bluete, text: `Blüte Soll ${s.bluete}`, farbe: 'var(--bernstein)', dehnen: true });
  if (p.ernte?.datum) m.push({ x: tagVon(p, p.ernte.datum), text: 'Ernte', fest: true, farbe: 'var(--blatt)' });
  else if (!s.keine && p.status === 'aktiv') m.push({ x: s.ernte, text: `Ernte Soll ${s.ernte}`, farbe: 'var(--blatt)', dehnen: true });
  if (p.status === 'aktiv') m.push({ x: tagVon(p, heute()), text: 'heute', farbe: 'var(--akzent)' });
  return m.sort((a, b) => a.x - b.x);
}

// Balkendiagramm mit Beschriftung über jedem Balken
function balkenDiagramm(titel, daten, einheit = '', stellen = 1) {
  const werte = daten.filter(([, v]) => da(v));
  if (!werte.length) return `<div class="karte chart"><strong>${titel}</strong><p class="leise">Keine Daten.</p></div>`;
  const B = chartBreite(), H = B > 720 ? 240 : 200, L = 14, R = B - 14, O = 22, U = H - 28;
  const max = Math.max(...werte.map(([, v]) => Math.abs(v)), 1e-9), min = Math.min(0, ...werte.map(([, v]) => v));
  const y0 = min < 0 ? min : 0, Y = v => U - (v - y0) / (max - y0) * (U - O), schritt = (R - L) / daten.length, bw = Math.min(46, schritt * .68);
  const jede = Math.ceil(daten.length / Math.max(2, Math.floor((R - L) / 46)));
  return `<div class="karte chart"><strong>${titel}</strong><svg viewBox="0 0 ${B} ${H}" role="img" aria-label="${titel}"><line x1="${L}" x2="${R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--linie)"/>${daten.map(([l, v], i) => {
    const x = L + schritt * i + schritt / 2;
    const beschr = i % jede === 0 ? `<text x="${x}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>` : '';
    if (!da(v)) return beschr;
    const oben = Math.min(Y(v), Y(0)), h = Math.max(2, Math.abs(Y(v) - Y(0)));
    return `${beschr}<rect x="${x - bw / 2}" y="${oben}" width="${bw}" height="${h}" rx="4" fill="var(--akzent)" opacity=".85"><title>${esc(l)}: ${fmt(v, stellen)}${einheit ? ' ' + einheit : ''}</title></rect><text class="balkenwert" x="${x}" y="${oben - 5}" text-anchor="middle">${fmt(v, stellen)}</text>`;
  }).join('')}</svg></div>`;
}

const mittelwert = werte => { const v = werte.filter(da).map(Number); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : ''; };
// Je Woche seit Keimung der ältesten Pflanze des Durchgangs
function wochenDaten(ps) {
  const bezug = aeltestePflanze(ps), ids = ps.map(p => p.id);
  const ev = D.ereignisse.filter(e => e.pflanzenIds.some(id => ids.includes(id))).sort((a, b) => a.datum.localeCompare(b.datum) || (a.zeit || '').localeCompare(b.zeit || ''));
  const wo = e => Math.max(1, Math.ceil(tagVon(bezug, e.datum) / 7));
  const letzte = Math.max(1, ...ev.map(wo));
  const aktuell = new Map(), zeilen = []; // aktuell: letzte bekannte Höhe je Pflanze
  const s = sollVon(bezug);
  for (let w = 1; w <= letzte; w++) {
    const e = ev.filter(x => wo(x) === w), an = e.filter(x => x.ansatz);
    const delta = [];
    for (const p of ps) {
      const m = e.map(x => x.proPflanze[p.id]?.hoehe).filter(da).at(-1);
      if (m === undefined) continue;
      if (aktuell.has(p.id)) delta.push(Number(m) - aktuell.get(p.id));
      aktuell.set(p.id, Number(m));
    }
    const messung = ps.some(p => e.some(x => da(x.proPflanze[p.id]?.hoehe)));
    const tagEnde = w * 7, bl = blueteTag(bezug);
    zeilen.push({
      woche: w, n: e.length, ansaetze: an.length, liter: an.reduce((t, x) => t + (x.ansatz.liter || 0), 0),
      ec: mittelwert(an.map(x => x.ansatz.ec)), ph: mittelwert(an.map(x => x.ansatz.ph)),
      hoehe: messung ? mittelwert([...aktuell.values()]) : '', zuwachs: delta.length ? mittelwert(delta) : '',
      runoffEc: mittelwert(e.flatMap(x => Object.values(x.proPflanze).map(q => q.runoffEc))), runoffPh: mittelwert(e.flatMap(x => Object.values(x.proPflanze).map(q => q.runoffPh))),
      phase: bl !== '' ? (tagEnde - 6 >= bl ? 'Blüte' : tagEnde < bl ? 'Wuchs' : 'Übergang') : (s.keine ? '' : tagEnde - 6 > s.bluete ? 'Blüte nach Soll' : tagEnde < s.bluete ? 'Wuchs' : 'Übergang'),
    });
  }
  return zeilen;
}
// Kleine Veränderung zur Vorwoche
function wDelta(neu, alt, f, st = 2) {
  if (!da(neu) || !da(alt)) return '';
  const d = Math.round((neu - alt) * 100) / 100;
  return d === 0 ? '' : `<small class="delta ${d > 0 ? 'plus' : 'minus'}">${d > 0 ? '+' : '−'}${f(Math.abs(d), st)}</small>`;
}
function seiteWochen(alle) {
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  const kopf = `<label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label><p></p>`;
  if (!ps.length) return kopf + '<p class="karte">Keine Pflanzen in diesem Durchgang.</p>';
  const z = wochenDaten(ps).filter(w => w.n || true);
  const fe = v => fmtEc(v), fp = v => fmtPh(v);
  const vor = {}; // letzte Woche mit Werten
  const tabelle = `<div class="tabwrap" tabindex="0"><table class="tagebuchtabelle auswtabelle wochentabelle"><thead><tr><th>Woche</th><th>Phase</th><th class="zahl">Einträge</th><th class="zahl">Ansätze</th><th class="zahl">Liter</th><th class="zahl">Ø EC</th><th class="zahl">Ø pH</th><th class="zahl">Höhe cm</th><th class="zahl">Zuwachs cm</th><th class="zahl">Runoff Ø EC</th><th class="zahl">Runoff Ø pH</th></tr></thead><tbody>
    ${z.map(w => { const v = { ...vor };
      if (da(w.ec)) vor.ec = w.ec; if (da(w.ph)) vor.ph = w.ph;
      return `<tr class="${w.n ? '' : 'leertag'}"><td class="tdat">Woche ${w.woche}</td><td>${esc(w.phase)}</td><td class="zahl">${w.n || ''}</td><td class="zahl">${w.ansaetze || ''}</td><td class="zahl">${w.liter ? fmt(w.liter, 1) : ''}</td>
      <td class="zahl">${da(w.ec) ? fmtEc(w.ec) + wDelta(w.ec, v.ec, fe) : ''}</td><td class="zahl">${da(w.ph) ? fmtPh(w.ph) + wDelta(w.ph, v.ph, fp) : ''}</td>
      <td class="zahl">${da(w.hoehe) ? fmt(w.hoehe, 1) : ''}</td><td class="zahl">${da(w.zuwachs) ? (w.zuwachs > 0 ? '+' : w.zuwachs < 0 ? '−' : '') + fmt(Math.abs(w.zuwachs), 1) : ''}</td>
      <td class="zahl">${da(w.runoffEc) ? fmtEc(w.runoffEc) : ''}</td><td class="zahl">${da(w.runoffPh) ? fmtPh(w.runoffPh) : ''}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="leise">Woche 1 beginnt mit der Keimung der ältesten Pflanze. Die Pfeile zeigen die Veränderung gegenüber der letzten Woche mit Werten. „Zuwachs“ ist der Mittelwert der Pflanzen, die in der Woche gemessen wurden.</p>`;
  return kopf + `<h2>Wochen im Überblick</h2>` + tabelle +
    balkenDiagramm('Liter je Woche', z.map(w => ['W' + w.woche, w.liter || '']), 'L', 1) +
    balkenDiagramm('Höhenzuwachs je Woche (cm)', z.map(w => ['W' + w.woche, w.zuwachs])) +
    balkenDiagramm('Ø EC im Ansatz je Woche', z.map(w => ['W' + w.woche, w.ec]), '', 2);
}
