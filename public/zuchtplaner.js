'use strict';
// Zuchtwerkzeuge: Selektion, Kreuzungsplaner mit Inzuchtkoeffizient, Linien mit Genanteilen
let planMutter = '', planVater = '';
const GESCHLECHT = ['unbekannt', 'weiblich', 'männlich', 'reversiert'];
const SELEKTION = ['offen', 'behalten', 'aussortiert'];
const SELMERKMALE = [['vital','Vitalität'], ['struktur','Struktur'], ['harz','Harz'], ['aroma','Aroma'], ['resistenz','Resistenz']];
const noteVon = p => mittel(NOTEN.map(([k]) => p.ernte?.[k]));                  // aus der Ernte
const selNote = p => mittel(SELMERKMALE.map(([k]) => p.sel?.[k]));              // aus der Selektion
const planNote = p => mittel([noteVon(p), selNote(p)]);                         // beides zusammen
let planSort = 'inzucht', selSort = 'name', bestVorlage = null;
const pollenAlter = id => { const t = D.pollen.filter(x => x.spenderId === id && x.vorrat === 'vorhanden').map(x => Math.round((Date.parse(heute()) - Date.parse(x.datum)) / 864e5)); return t.length ? Math.min(...t) : null; };
const pollenDa = id => D.pollen.some(x => x.spenderId === id && x.vorrat === 'vorhanden');

/* ---------- Genetik ----------
   Stammbaum aus den Pflanzen: Eltern einer Pflanze sind Mutter und Vater ihres Saatguts.
   Pflanzen ohne erfasste Eltern (zum Beispiel gekaufte Samen) gelten als Gründer und als nicht miteinander verwandt. */
function genetik() {
  const tiefeM = new Map(), kinM = new Map(), antM = new Map();
  const eltern = id => { const c = finde('chargen', finde('pflanzen', id)?.chargeId); return [c?.mutterId, c?.vaterId].map(x => finde('pflanzen', x) ? x : ''); };
  const tiefe = (id, weg = []) => {
    if (!id || weg.includes(id)) return 0;
    if (!tiefeM.has(id)) tiefeM.set(id, Math.max(-1, ...eltern(id).filter(Boolean).map(p => tiefe(p, [...weg, id]))) + 1);
    return tiefeM.get(id);
  };
  // Verwandtschaftskoeffizient nach Wright: Inzuchtkoeffizient der Nachkommen von x und y
  const kin = (x, y, n = 0) => {
    if (!x || !y || n > 40) return 0;
    const k = x < y ? `${x}|${y}` : `${y}|${x}`;
    if (kinM.has(k)) return kinM.get(k);
    let r;
    if (x === y) { const [m, f] = eltern(x); r = .5 * (1 + (m && f ? kin(m, f, n + 1) : 0)); }
    else { const [a, b] = tiefe(x) >= tiefe(y) ? [x, y] : [y, x]; r = eltern(a).filter(Boolean).reduce((s, p) => s + .5 * kin(p, b, n + 1), 0); }
    kinM.set(k, r);
    return r;
  };
  const anteile = id => {
    if (antM.has(id)) return antM.get(id);
    antM.set(id, {});
    const e = eltern(id).filter(Boolean), r = {};
    if (!e.length) r[elternName(id) || 'unbekannt'] = 1;
    else { for (const p of e) for (const [k, v] of Object.entries(anteile(p))) r[k] = (r[k] || 0) + v * .5; if (e.length === 1) r.unbekannt = .5; }
    antM.set(id, r);
    return r;
  };
  const vorfahren = (id, s = new Set()) => { if (!id || s.has(id)) return s; s.add(id); eltern(id).forEach(p => vorfahren(p, s)); return s; };
  return { eltern, tiefe, kin, anteile, vorfahren };
}
const mischAnteile = (a, b) => { const r = {}; for (const x of [a, b]) for (const [k, v] of Object.entries(x)) r[k] = (r[k] || 0) + v * .5; return r; };
const anteilText = a => Object.entries(a).filter(([, v]) => v >= .005).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} ${fmt(v * 100, 0)}${NB}%`).join(', ');
const prozentF = f => `${fmt(f * 100, f < .1 ? 1 : 0)}${NB}%`;
function einstufung(F) {
  if (F <= 0) return ['keine Verwandtschaft erfasst', 'ok'];
  if (F < .0625) return ['entfernt verwandt', 'ok'];
  if (F < .125) return ['etwa wie Cousins', 'mittel'];
  if (F < .25) return ['etwa wie Halbgeschwister', 'hoch'];
  return ['wie Geschwister oder enger', 'hoch'];
}

/* ---------- Planer ---------- */
const pflanzeLabel = p => `${p.name} (${p.durchgang})${p.geschlecht && p.geschlecht !== 'unbekannt' ? ', ' + p.geschlecht : ''}`;
function vaterKandidaten(mid) {
  const andere = D.pflanzen.filter(p => p.id !== mid && p.selektion !== 'aussortiert');
  const pool = andere.filter(p => ['männlich', 'reversiert'].includes(p.geschlecht) || pollenDa(p.id));
  return { liste: pool.length ? pool : andere, gefiltert: pool.length > 0 };
}
function kreuzungsKarte(G, mid, vid) {
  const m = finde('pflanzen', mid), v = finde('pflanzen', vid);
  const F = G.kin(mid, vid), [text, stufe] = einstufung(F);
  const vm = G.vorfahren(mid), vv = G.vorfahren(vid);
  const gemeinsam = [...vm].filter(x => vv.has(x)).sort((a, b) => G.tiefe(b) - G.tiefe(a));
  const hinweise = [];
  if (m.geschlecht === 'männlich') hinweise.push(`${esc(m.name)} ist als männlich markiert und trägt keine Samen.`);
  if (v.geschlecht === 'weiblich') hinweise.push(`${esc(v.name)} ist als weiblich markiert. Pollen gibt es nur nach Reversion.`);
  if (mid !== vid && !pollenDa(vid)) hinweise.push(`Für ${esc(v.name)} liegt kein Pollen im Lager.`);
  if (m.selektion === 'aussortiert' || v.selektion === 'aussortiert') hinweise.push('Eine der Pflanzen ist als aussortiert markiert.');
  const karte = (t, w, k) => `<div><dt>${t}</dt><dd>${w}</dd><span>${k}</span></div>`;
  return `<dl class="kennzahlen">
      ${karte('Inzucht der Nachkommen', prozentF(F), `<span class="einstufung ${stufe}">${text}</span>`)}
      ${karte('Erwartete Generation', mid === vid ? 'S1' : generation(mid, vid), mid === vid ? 'Selbstung' : 'Vorschlag')}
      ${karte('Gemeinsame Vorfahren', gemeinsam.length, esc(gemeinsam.slice(0, 3).map(kurz).join(', ')) || 'keine erfasst')}
      ${karte('Erwartete Genanteile', '', anteilText(mischAnteile(G.anteile(mid), G.anteile(vid))))}</dl>
    ${hinweise.map(h => `<p class="karte hinweis">${h}</p>`).join('')}
    ${mid !== vid && pollenDa(vid) ? `<p><button class="haupt" data-bestm="${esc(mid)}" data-bestv="${esc(vid)}">Bestäubung daraus anlegen</button></p>` : ''}`;
}
const AUSGEWOGEN = 20; // Punkte Abzug je 1,0 Inzucht: 25 % Inzucht kosten 5 Notenpunkte
function partnerTabelle(G, mid) {
  const { liste, gefiltert } = vaterKandidaten(mid);
  if (!liste.length) return '';
  const wert = z => (da(z.note) ? z.note : 5) - AUSGEWOGEN * z.F;
  const zeilen = liste.map(p => ({ p, F: G.kin(mid, p.id), a: mischAnteile(G.anteile(mid), G.anteile(p.id)), note: planNote(p), pollen: pollenAlter(p.id) }))
    .sort(planSort === 'note' ? (x, y) => (da(y.note) ? y.note : -1) - (da(x.note) ? x.note : -1) || x.F - y.F : planSort === 'ausgewogen' ? (x, y) => wert(y) - wert(x) : (x, y) => x.F - y.F || (da(y.note) ? y.note : 0) - (da(x.note) ? x.note : 0));
  const sortText = { inzucht: 'der geringsten Inzucht', note: 'der besten Note', ausgewogen: `Note abzüglich Inzucht (${AUSGEWOGEN / 4} Punkte je 25 %)` }[planSort];
  return `<div class="auswkopf"><h2>Mögliche Väter für ${esc(finde('pflanzen', mid).name)}</h2><label class="wahl"><span>sortiert nach</span><select id="plansort">${[['inzucht','Inzucht'],['note','Note'],['ausgewogen','ausgewogen']].map(([k, l]) => `<option value="${k}" ${k === planSort ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="leise">${gefiltert ? 'Pflanzen, die als männlich oder reversiert markiert sind oder Pollen im Lager haben.' : 'Keine Pflanze ist als männlich markiert oder hat Pollen im Lager, deshalb stehen alle Pflanzen in der Liste.'} Reihenfolge nach ${sortText}. Die Note setzt sich aus Ernte und Selektion zusammen.</p>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Vater</th><th>Geschlecht</th><th class="zahl">Inzucht</th><th>Genanteile</th><th class="zahl">Note</th><th>Pollen</th><th></th></tr></thead><tbody>
    ${zeilen.map(({ p, F, a, note, pollen }) => `<tr><td><b>${esc(p.name)}</b><small class="leise block">${esc(p.durchgang)}</small></td><td>${esc(p.geschlecht || 'unbekannt')}</td>
      <td class="zahl"><span class="einstufung ${einstufung(F)[1]}">${prozentF(F)}</span></td><td class="breit">${anteilText(a)}</td><td class="zahl">${da(note) ? fmt(note, 1) : ''}</td>
      <td>${pollen === null ? '<span class="leise">–</span>' : `${pollen}${NB}Tage alt`}</td><td><button data-planvater="${esc(p.id)}">Berechnen</button></td></tr>`).join('')}</tbody></table></div>`;
}
function reiterPlaner() {
  if (!D.pflanzen.length) return '<p class="karte">Lege zuerst Pflanzen an, dann kannst du Kreuzungen planen.</p>';
  const G = genetik();
  if (!finde('pflanzen', planMutter)) planMutter = (D.pflanzen.find(p => p.geschlecht === 'weiblich') || neuesteZuerst()[0]).id;
  if (planVater && !finde('pflanzen', planVater)) planVater = '';
  return `<div class="karte"><div class="raster">
      <label>Mutter<select id="planmutter">${optionen(D.pflanzen, planMutter, pflanzeLabel, 'bitte wählen')}</select></label>
      <label>Vater<select id="planvater">${optionen(D.pflanzen, planVater, pflanzeLabel, 'bitte wählen')}</select></label></div>
    <p class="leise">Dieselbe Pflanze als Mutter und Vater ergibt eine Selbstung. Gekaufte Samen und Pflanzen ohne erfasste Eltern gelten als nicht verwandt.</p></div>
    ${planVater ? kreuzungsKarte(G, planMutter, planVater) : ''}
    ${partnerTabelle(G, planMutter)}`;
}

/* ---------- Linien ---------- */
function reiterLinien() {
  if (!D.chargen.length) return '<p class="karte">Noch kein Saatgut. Sobald eine Bestäubung Samen hat oder du Saatgut anlegst, erscheinen hier die Linien.</p>';
  const G = genetik();
  const zeilen = D.chargen.map(c => {
    const m = finde('pflanzen', c.mutterId) ? c.mutterId : '', v = finde('pflanzen', c.vaterId) ? c.vaterId : '', kreuzung = m && v;
    const sorte = finde('sorten', c.sorteId)?.name || c.name;
    return { c, m, v, kreuzung, F: kreuzung ? G.kin(m, v) : null, tiefe: kreuzung ? 1 + Math.max(G.tiefe(m), G.tiefe(v)) : 0,
      a: kreuzung ? mischAnteile(G.anteile(m), G.anteile(v)) : { [sorte]: 1 }, n: D.pflanzen.filter(p => p.chargeId === c.id).length, w: D.pflanzen.filter(p => p.chargeId === c.id && p.geschlecht === 'weiblich').length, m: D.pflanzen.filter(p => p.chargeId === c.id && ['männlich', 'reversiert'].includes(p.geschlecht)).length };
  }).sort((a, b) => a.tiefe - b.tiefe || a.c.name.localeCompare(b.c.name, 'de'));
  return `<div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Saatgut</th><th>Generation</th><th>Eltern</th><th class="zahl">Inzucht</th><th>Genanteile</th><th class="zahl">Keimrate</th><th>Pflanzen</th></tr></thead><tbody>
    ${zeilen.map(z => `<tr><td><b>${esc(z.c.name)}</b></td><td>${esc(generationVon(z.c)) || '<span class="leise">–</span>'}</td>
      <td class="breit">${z.kreuzung ? `${esc(kurz(z.m))} × ${esc(kurz(z.v))}` : '<span class="leise">Gründer, keine Eltern erfasst</span>'}</td>
      <td class="zahl">${z.F === null ? '' : `<span class="einstufung ${einstufung(z.F)[1]}">${prozentF(z.F)}</span>`}</td><td class="breit">${anteilText(z.a)}</td><td class="zahl">${Number(z.c.getestet) > 0 ? fmt(Number(z.c.gekeimt || 0) / Number(z.c.getestet) * 100, 0) + NB + '%' : ''}</td><td>${z.n ? `${z.n}${z.w || z.m ? ` (${z.w} w, ${z.m} m)` : ''}` : ''}</td></tr>`).join('')}</tbody></table></div>
    <p class="leise">Die Inzucht gilt für die Nachkommen der Kreuzung. Genanteile zeigen, wie viel einer Gründersorte in einer Linie steckt: Eine Rückkreuzung (BX1) auf die Mutterlinie hat zum Beispiel 75 % davon.</p>
    ${bxRechner()}`;
}

// Wiederholte Rückkreuzung auf dieselbe, nicht verwandte Pflanze: Anteil der Zielsorte und Inzucht je Schritt
function bxRechner() {
  let F = 0;
  const zeilen = [1, 2, 3, 4, 5, 6].map(n => { F = .5 * (.5 + F); return { n, anteil: 1 - .5 ** (n + 1), F }; });
  return `<h2>Rückkreuzungs-Rechner</h2>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Generation</th><th class="zahl">Anteil der Zielsorte</th><th class="zahl">Inzucht</th></tr></thead><tbody>
    ${zeilen.map(z => `<tr><td><b>BX${z.n}</b></td><td class="zahl">${fmt(z.anteil * 100, 1)}${NB}%</td><td class="zahl"><span class="einstufung ${einstufung(z.F)[1]}">${fmt(z.F * 100, 1)}${NB}%</span></td></tr>`).join('')}</tbody></table></div>
    <p class="leise">Gilt, wenn jedes Mal dieselbe Pflanze (oder ein Klon) als Elternteil dient: Mit jeder Rückkreuzung nähert sich die Linie der Zielsorte, die Inzucht steigt aber mit.</p>`;
}

/* ---------- Selektion ---------- */
function reiterSelektion() {
  const alle = waehleDurchgang();
  if (!alle.length) return '<p class="karte">Noch keine Pflanzen.</p>';
  const G = genetik();
  let ps = D.pflanzen.filter(p => p.durchgang === durchgang).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  if (selSort === 'note') ps = [...ps].sort((a, b) => (da(planNote(b)) ? planNote(b) : -1) - (da(planNote(a)) ? planNote(a) : -1));
  const zaehl = (f, w) => ps.filter(p => (p[f] || (f === 'geschlecht' ? 'unbekannt' : 'offen')) === w).length;
  return `<div class="auswkopf"><label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
      <label class="wahl"><span>Reihenfolge</span><select id="selsort">${[['name','Name'],['note','Note']].map(([k, l]) => `<option value="${k}" ${k === selSort ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="leise">${ps.length} Pflanzen: ${zaehl('geschlecht', 'weiblich')} weiblich, ${zaehl('geschlecht', 'männlich')} männlich, ${zaehl('geschlecht', 'reversiert')} reversiert, ${zaehl('geschlecht', 'unbekannt')} unbekannt. Entscheidung: ${zaehl('selektion', 'behalten')} behalten, ${zaehl('selektion', 'aussortiert')} aussortiert, ${zaehl('selektion', 'offen')} offen. Merkmale bewertest du von 1 bis 10.</p>
    <form data-form="selektion">${ps.map(p => { const n = planNote(p), F = G.kin(G.eltern(p.id)[0], G.eltern(p.id)[1]);
      return `<div class="karte selkarte"><div class="selkopf"><b>${esc(p.name)}</b> <span class="leise">${esc([...new Set([finde('sorten', p.sorteId)?.name, finde('chargen', p.chargeId)?.name, p.status].filter(Boolean))].join(', '))}${da(n) ? `, Note ${fmt(n, 1)}` : ''}${G.eltern(p.id).every(Boolean) ? `, Inzucht ${prozentF(F)}` : ''}</span></div>
      <div class="raster"><label>Geschlecht<select name="g_${esc(p.id)}">${GESCHLECHT.map(g => `<option ${g === (p.geschlecht || 'unbekannt') ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label>Entscheidung<select name="e_${esc(p.id)}">${SELEKTION.map(g => `<option ${g === (p.selektion || 'offen') ? 'selected' : ''}>${g}</option>`).join('')}</select></label></div>
      <div class="raster selzahlen">${SELMERKMALE.map(([k, l]) => `<label>${l}<input name="m_${k}_${esc(p.id)}" inputmode="decimal" value="${esc(p.sel?.[k] ?? '')}"></label>`).join('')}</div>
      ${feld('Merkmale und Notiz', `name="n_${esc(p.id)}" placeholder="Harz, Geruch, Wuchsform"`, p.selektionsnotiz || '')}</div>`; }).join('')}
      <div class="leistenfuss"><button class="haupt">Selektion speichern</button></div></form>`;
}
async function selektionSpeichern(w) {
  const ids = D.pflanzen.filter(p => 'g_' + p.id in w).map(p => p.id);
  for (const id of ids) for (const [k, l] of SELMERKMALE) {
    const v = w[`m_${k}_${id}`];
    if (keineZahl(v) || (zahl(v) !== '' && !(zahl(v) >= 1 && zahl(v) <= 10))) { melde(`${finde('pflanzen', id).name}: ${l} muss zwischen 1 und 10 liegen.`); return false; }
  }
  return speichern(() => { for (const id of ids) {
    const p = finde('pflanzen', id), g = w['g_' + id], e = w['e_' + id];
    p.geschlecht = GESCHLECHT.includes(g) ? g : 'unbekannt'; p.selektion = SELEKTION.includes(e) ? e : 'offen'; p.selektionsnotiz = (w['n_' + id] || '').trim();
    p.sel = Object.fromEntries(SELMERKMALE.map(([k]) => [k, zahl(w[`m_${k}_${id}`])]).filter(([, v]) => v !== ''));
  } });
}

function planerKlick(d) {
  if (d.planvater !== undefined) { planVater = d.planvater; zeige(); scrollTo(0, 0); }
  else if (d.bestv) {
    // Neue Bestäubung mit Mutter und dem ersten vorhandenen Pollen des Vaters vorbelegen
    const po = D.pollen.find(x => x.spenderId === d.bestv && x.vorrat === 'vorhanden');
    bestVorlage = { name: `${kurz(d.bestm)} × ${kurz(d.bestv)}`, mutterId: d.bestm, pollenId: po?.id || '' };
    offen.add('neu-best'); zuchtReiter = 'Bestäubungen'; zeige(); scrollTo(0, 0);
  } else return false;
  return true;
}
$('#app').addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'planmutter') { planMutter = t.value; zeige(); }
  if (t.id === 'planvater') { planVater = t.value; zeige(); }
  if (t.id === 'plansort') { planSort = t.value; zeige(); }
  if (t.id === 'selsort') { selSort = t.value; zeige(); }
});
