'use strict';
// Pflanzen: Übersicht (neueste zuerst) und Detailseite
let pflanzenFilter = 'alle';
const neuesteZuerst = () => D.pflanzen.map((p, i) => [p, i]).sort((a, b) => b[0].keimdatum.localeCompare(a[0].keimdatum) || b[1] - a[1]).map(x => x[0]);
function fotosVon(id) {
  return sortiert().flatMap(e => e.fotos.filter(f => f.pflanzeId === id || (!f.pflanzeId && e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id)).map(f => ({ ...f, datum:e.datum })));
}
function fakten(p) {
  const bis = letzterTag(p);
  const tag = bis ? tagVon(p, bis) : 0;
  const hoehe = letzteHoehe(p);
  return [['Tag', tag > 0 ? tag : ''], ['Woche', tag > 0 ? Math.ceil(tag / 7) : ''], ['Höhe', mit(hoehe, 'cm')], ['Trocken', mit(p.ernte?.trocken, 'g')], ['Schrank', esc(schrankVon(p))]].filter(([, v]) => da(v));
}
const faktenHtml = p => `<span class="fakten">${fakten(p).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</span>`;
const titelbild = p => bildOder(fotosVon(p.id)[0]?.datei || finde('sorten', p.sorteId)?.bild, p.name, farbeVon(p.id));
const abstammung = s => s ? [s.generation, [s.mutter, s.vater].filter(Boolean).join(' × ')].filter(Boolean).map(esc).join(', ') : '';

function pflanzenListe() {
  const liste = neuesteZuerst().filter(p => pflanzenFilter === 'alle' || p.status === pflanzenFilter);
  const gruppen = new Map();
  for (const p of liste) { if (!gruppen.has(p.durchgang)) gruppen.set(p.durchgang, []); gruppen.get(p.durchgang).push(p); }
  const anzahl = s => D.pflanzen.filter(p => s === 'alle' || p.status === s).length;
  return `<header class="seitenkopf"><h1>Pflanzen</h1><a class="knopf" href="#pflanzen/neu">Neue Pflanze</a></header>
    <div class="chips reihe segment">${['alle','aktiv','geerntet','abgebrochen'].map(s => `<button data-pfilter="${s}" class="${pflanzenFilter === s ? 'an' : ''}">${s[0].toUpperCase() + s.slice(1)} <small>${anzahl(s)}</small></button>`).join('')}</div>
    ${[...gruppen].map(([name, ps]) => `<h2>${esc(name)}</h2><div class="galerie">${ps.map(p => {
      const s = finde('sorten', p.sorteId);
      return `<a class="pflanzkarte" style="--pf:${farbeVon(p.id)}" href="#pflanzen/${esc(p.id)}">${titelbild(p)}
        <span class="text"><b>${esc(p.name)}</b> <span class="status ${esc(p.status)}">${esc(p.status)}</span>
        <span class="leise block">${[esc(s?.name), abstammung(s)].filter(Boolean).join(', ') || 'ohne Sorte'}</span>${faktenHtml(p)}</span></a>`;
    }).join('')}</div>`).join('') || '<p class="karte">Keine Pflanzen in dieser Ansicht. Lege über „Neue Pflanze“ eine an.</p>'}`;
}

function stammForm(p) {
  return `<form data-form="pflanze" data-id="${esc(p.id)}">
    <div class="raster">${feld('Name *', 'name="name" required', p.name)}
      <label>Sorte<select name="sorteId">${optionen(D.sorten, p.sorteId, s => s.name)}</select></label>
      <label>Saatgut<select name="chargeId">${optionen(D.chargen, p.chargeId, c => c.name)}</select></label>
      ${feld('Durchgang *', 'name="durchgang" required', p.durchgang)}
      ${feld('Keimdatum *', 'name="keimdatum" required', p.keimdatum, 'date')}
      <label>Status<select name="status">${['aktiv','geerntet','abgebrochen'].map(s => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>${p.id ? 'Umziehen nach' : 'Schrank'}<select name="schrankId">${optionen(D.schraenke, '', s => s.name, p.id ? 'nicht umziehen' : 'keiner')}</select></label>
      ${feld(p.id ? 'Umzug am' : 'Eingezogen am', 'name="umzug"', heute(), 'date')}</div>
    ${p.umzuege.length ? `<p class="leise">Bisher: ${p.umzuege.map(u => `${esc(finde('schraenke', u.schrankId)?.name)} ab ${datumZahl(u.datum)}`).join(', ')}</p>` : ''}
    <button class="haupt">${p.id ? 'Änderungen speichern' : 'Pflanze anlegen'}</button>${p.id ? ` <button type="button" data-pflanzeweg="${esc(p.id)}">Pflanze löschen</button>` : ''}</form>`;
}
function ernteForm(p) {
  const e = p.ernte || {};
  return `<form data-form="ernte" data-id="${esc(p.id)}">
    <div class="raster">${feld('Erntedatum', 'name="datum"', e.datum || '', 'date')}${zfeld('Nassgewicht in g', 'name="nass"', e.nass)}${zfeld('Trockengewicht in g', 'name="trocken"', e.trocken)}${zfeld('Trocknungstage', 'name="tage"', e.tage)}
      ${NOTEN.map(([k, l]) => feld(`${l} (1–10)`, `name="${k}" min="1" max="10"`, e[k] ?? '', 'number')).join('')}</div>
    <label>Notiz zur Ernte<textarea name="notiz" rows="2">${esc(e.notiz)}</textarea></label>
    <p class="leise">Mit Erntedatum wechselt der Status auf „geerntet“.</p>
    <button class="haupt">Ernte speichern</button></form>`;
}
const abschnitt = (k, titel, inhalt) => `<details class="karte" data-merk="${k}" ${offen.has(k) ? 'open' : ''}><summary><b>${titel}</b></summary><div class="innen">${inhalt}</div></details>`;
const zurueck = '<a class="zurueck" href="#pflanzen">Alle Pflanzen</a>';

function pflanzeDetail(p) {
  const s = finde('sorten', p.sorteId), fotos = fotosVon(p.id);
  const ev = sortiert().filter(e => e.pflanzenIds.includes(p.id));
  const hoehe = ev.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => [tagVon(p, e.datum), e.proPflanze[p.id].hoehe]);
  return `${zurueck}
    <header class="held" style="--pf:var(--f${farbNr(p.id)})">${titelbild(p)}
      <div><h1>${esc(p.name)} <span class="status">${esc(p.status)}</span></h1>
      <p>${[esc(s?.name), abstammung(s), esc(p.durchgang), `gekeimt am ${datumZahl(p.keimdatum)}`].filter(Boolean).join(', ')}</p>${faktenHtml(p)}</div></header>
    <p><button class="haupt" data-eintragfuer="${esc(p.id)}">Eintrag für diese Pflanze</button></p>
    ${abschnitt('p-stamm', 'Angaben bearbeiten', stammForm(p))}
    ${abschnitt('p-ernte', 'Ernte und Bewertung', ernteForm(p))}
    ${hoehe.length ? diagramm('Höhe (cm)', [{ name:p.name, farbe:farbeVon(p.id), punkte:hoehe }]) : ''}
    ${fotos.length ? `<h2>Fotos</h2><div class="fotos zeitreihe">${fotos.map(f => `<a href="/fotos/${esc(f.datei)}" target="_blank"><img loading="lazy" src="/fotos/${esc(f.datei)}" alt="Foto"><small>Tag${NB}${tagVon(p, f.datum)}</small></a>`).join('')}</div>` : ''}
    <h2>Letzte Einträge</h2>${ev.length ? `<div class="gruppe">${ev.slice(0, 8).map(e => eintragKarte(e, p)).join('')}</div>` : '<p class="karte">Noch keine Einträge zu dieser Pflanze.</p>'}`;
}

function seitePflanzen() {
  const arg = location.hash.split('/')[1];
  if (arg === 'neu') {
    const p = { id:'', name:'', durchgang: neuesteZuerst()[0]?.durchgang || '', keimdatum: heute(), status:'aktiv', umzuege:[] };
    return `${zurueck}<h1>Neue Pflanze</h1><div class="karte">${stammForm(p)}</div>`;
  }
  const p = arg && finde('pflanzen', arg);
  return p ? pflanzeDetail(p) : pflanzenListe();
}

async function pflanzeSpeichern(id, w) {
  const neu = !finde('pflanzen', id);
  const ok = await speichern(() => {
    let p = finde('pflanzen', id);
    if (!p) D.pflanzen.push(p = { id, umzuege:[], ernte:{} });
    for (const k of ['name','sorteId','chargeId','durchgang','keimdatum','status']) p[k] = w[k];
    p.sorteId ||= finde('chargen', p.chargeId)?.sorteId || '';
    if (w.schrankId) p.umzuege.push({ datum: w.umzug || heute(), schrankId: w.schrankId });
  });
  if (!ok) return false;
  if (neu) { location.hash = 'pflanzen/' + id; return false; }
  return true;
}
function ernteSpeichern(id, w) {
  const falsch = [w.nass, w.trocken, w.tage].find(keineZahl);
  if (falsch !== undefined) { melde(`„${falsch}“ ist keine Zahl.`); return false; }
  return speichern(() => {
    const p = finde('pflanzen', id), e = { datum: w.datum, notiz: w.notiz };
    for (const k of ['nass','trocken','tage', ...NOTEN.map(n => n[0])]) e[k] = zahl(w[k]);
    p.ernte = e;
    if (e.datum && p.status === 'aktiv') p.status = 'geerntet';
  });
}
async function pflanzeLoeschen(id) {
  const p = finde('pflanzen', id);
  const zucht = D.pollen.some(x => x.spenderId === id) || D.bestaeubungen.some(x => x.mutterId === id) || D.chargen.some(c => c.mutterId === id || c.vaterId === id);
  if (zucht) return alert(`„${p.name}“ gehört zum Stammbaum (Pollen, Bestäubung oder Saatgut) und kann nicht gelöscht werden.`);
  const allein = D.ereignisse.filter(e => e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id).length;
  if (!confirm(`„${p.name}“ endgültig löschen?${allein ? ` Dabei gehen auch ${allein} Einträge verloren, die nur zu dieser Pflanze gehören.` : ''}`)) return;
  const ok = await speichern(() => {
    D.pflanzen = D.pflanzen.filter(x => x.id !== id);
    D.ereignisse = D.ereignisse.filter(e => !(e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id));
    for (const e of D.ereignisse) { e.pflanzenIds = e.pflanzenIds.filter(x => x !== id); delete e.proPflanze[id]; }
    D.aufgaben = D.aufgaben.filter(a => a.pflanzeId !== id);
    D.regeln = D.regeln.filter(r => r.pflanzeId !== id);
    for (const e of D.ereignisse) for (const f of e.fotos) if (f.pflanzeId === id) f.pflanzeId = '';
  });
  if (ok) { if (form) form.pflanzenIds = form.pflanzenIds.filter(x => x !== id); location.hash = 'pflanzen'; }
}
async function pflanzenKlick(d) {
  if (d.pfilter) { pflanzenFilter = d.pfilter; zeige(); }
  else if (d.pflanzeweg) await pflanzeLoeschen(d.pflanzeweg);
  else if (d.eintragfuer) { form = leeresFormular(); form.pflanzenIds = [d.eintragfuer]; form.geaendert = true; location.hash = 'neu'; }
  else if ('designreset' in d) { if (confirm('Name, Logo und Farben zurücksetzen?') && await speichern(() => D.einstellungen = {})) zeige(); }
  else return false;
  return true;
}
