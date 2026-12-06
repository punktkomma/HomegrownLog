'use strict';
// Zucht: Bestäubungen, Pollenlager, Saatgut, Stammbaum, Vergleich
let zuchtReiter = 'Sorten', baumCharge = '', sortierung = 'schnitt';
const REITER = ['Sorten', 'Bestäubungen', 'Pollen', 'Saatgut', 'Selektion', 'Planer', 'Linien', 'Stammbaum', 'Vergleich'];
const pName = id => { const p = finde('pflanzen', id); return p ? `${p.name} (${p.durchgang})` : 'unbekannt'; };
const kurz = id => /^[SZN]:/.test(id || '') ? (id[0] === 'N' ? knotenName(id) : finde('sorten', id.slice(2))?.name || 'unbekannt') : finde('pflanzen', id)?.name || 'unbekannt';
const pollenName = x => `${kurz(x.spenderId)}, ${x.art}, ${datumZahl(x.datum)}`;
const auswahl = (name, werte, wert) => `<select name="${name}">${werte.map(w => `<option ${w === wert ? 'selected' : ''}>${w}</option>`).join('')}</select>`;
const pflanzenWahl = (name, wert) => `<select name="${name}" required>${optionen(D.pflanzen, wert, p => `${p.name} (${p.durchgang})`, 'bitte wählen')}</select>`;

const generationVon = c => finde('sorten', c?.sorteId)?.generation || c?.generation || '';
const elternName = id => { const p = finde('pflanzen', id); return p ? finde('sorten', p.sorteId)?.name || p.name : ''; };

// Vorschlag, im Saatgut jederzeit änderbar
function generation(mutterId, vaterId) {
  if (mutterId === vaterId) return 'S1';
  const m = finde('pflanzen', mutterId), v = finde('pflanzen', vaterId);
  const mc = finde('chargen', m?.chargeId), vc = finde('chargen', v?.chargeId);
  if ([mc?.mutterId, mc?.vaterId].includes(vaterId) || [vc?.mutterId, vc?.vaterId].includes(mutterId)) return 'BX1';
  // Rückkreuzung auf denselben Elternteil: BX1, BX2, ...
  const bx = /^BX(\d+)$/.exec(generationVon(mc)) || /^BX(\d+)$/.exec(generationVon(vc));
  if (bx && ([mc?.mutterId, mc?.vaterId].includes(vaterId) || [vc?.mutterId, vc?.vaterId].includes(mutterId))) return `BX${Number(bx[1]) + 1}`;
  const f = /^F(\d+)$/.exec(generationVon(mc));
  return mc && mc === vc && f ? `F${Number(f[1]) + 1}` : 'F1';
}

function pollenForm(x) {
  return `<form data-form="pollen" data-id="${esc(x.id || '')}"><div class="raster">
    <label>Spenderpflanze *${pflanzenWahl('spenderId', x.spenderId)}</label>
    <label>Art${auswahl('art', ['männlich', 'reversiert'], x.art)}</label>
    ${feld('Gesammelt am', 'name="datum" required', x.datum || heute(), 'date')}
    ${feld('Lagerort', 'name="lagerort"', x.lagerort || '')}
    <label>Vorrat${auswahl('vorrat', ['vorhanden', 'aufgebraucht'], x.vorrat)}</label>
    ${feld('Notiz', 'name="notiz"', x.notiz || '')}</div>
    <button class="haupt">${x.id ? 'Speichern' : 'Pollen anlegen'}</button>${x.id ? ` <button type="button" data-weg="pollen" data-id="${esc(x.id)}">Löschen</button>` : ''}</form>`;
}
function bestForm(x) {
  const charge = finde('chargen', x.chargeId);
  return `<form data-form="best" data-id="${esc(x.id || '')}"><div class="raster">
    ${feld('Bezeichnung *', 'name="name" required placeholder="Name der neuen Sorte"', x.name || '')}
    <label>Mutterpflanze *${pflanzenWahl('mutterId', x.mutterId)}</label>
    <label>Pollen *<select name="pollenId" required>${optionen(D.pollen.filter(p => p.vorrat === 'vorhanden' || p.id === x.pollenId), x.pollenId, pollenName, 'bitte wählen')}</select></label>
    ${feld('Bestäubt am', 'name="datum" required', x.datum || heute(), 'date')}
    ${feld('Trieb oder Stelle', 'name="stelle"', x.stelle || '')}
    ${feld('Samen geerntet am', 'name="samenAm"', x.samenAm || '', 'date')}
    ${feld('Anzahl Samen', 'name="anzahl" min="0"', x.anzahl ?? '', 'number')}
    ${feld('Notiz', 'name="notiz"', x.notiz || '')}</div>
    ${charge ? `<p class="leise">Saatgut angelegt: ${esc(charge.name)}</p>` : '<p class="leise">Beim Speichern entsteht eine Sorte mit diesem Namen. Mit Erntedatum und Samenzahl kommt das Saatgut dazu.</p>'}
    <button class="haupt">${x.id ? 'Speichern' : 'Bestäubung anlegen'}</button>${x.id ? ` <button type="button" data-weg="bestaeubungen" data-id="${esc(x.id)}">Löschen</button>` : ''}</form>`;
}
const klappe = (schluessel, kopf, inhalt) => `<details class="karte" data-merk="${esc(schluessel)}" ${offen.has(schluessel) ? 'open' : ''}><summary>${kopf}</summary><div class="innen">${inhalt}</div></details>`;

function reiterBestaeubungen() {
  const liste = [...D.bestaeubungen].sort((a, b) => b.datum.localeCompare(a.datum));
  return klappe('neu-best', '<b>Neue Bestäubung</b>', D.pollen.length ? bestForm(bestVorlage || {}) : '<p>Lege zuerst unter „Pollen“ eine Pollenprobe an.</p>') +
    liste.map(x => {
      const po = finde('pollen', x.pollenId);
      const tage = Math.round((Date.parse(x.samenAm || heute()) - Date.parse(x.datum)) / 864e5);
      return klappe(x.id, `<b>${esc(x.name || `${kurz(x.mutterId)} × ${kurz(po?.spenderId)}`)}</b>
        <span class="marke-status ${x.samenAm ? 'fertig' : ''}">${x.samenAm ? 'Samen geerntet' : `Reift seit ${tage}${NB}Tagen`}</span>
        <span class="leise block">${esc(kurz(x.mutterId))} × ${esc(kurz(po?.spenderId))}, bestäubt am ${datumZahl(x.datum)}${x.stelle ? ', ' + esc(x.stelle) : ''}</span>`, bestForm(x));
    }).join('');
}
function reiterPollen() {
  return klappe('neu-pollen', '<b>Neue Pollenprobe</b>', pollenForm({})) + D.pollen.map(x => {
    const tage = Math.round((Date.parse(heute()) - Date.parse(x.datum)) / 864e5);
    return klappe(x.id, `<b>${esc(kurz(x.spenderId))}</b> <span class="marke-status ${x.vorrat === 'vorhanden' ? 'fertig' : ''}">${esc(x.vorrat)}</span>
      <span class="leise block">${esc(x.art)}, ${tage}${NB}Tage alt${x.lagerort ? ', ' + esc(x.lagerort) : ''}</span>`, pollenForm(x));
  }).join('');
}
function reiterSaatgut() {
  return klappe('neu-charge', '<b>Neues Saatgut</b> <span class="leise">zum Beispiel gekaufte Samen</span>', '<p class="leise">Ohne gewählte Sorte wird eine mit der Bezeichnung angelegt. Die Generation trägst du bei der Sorte ein.</p>' + stammZeile('chargen', {})) + D.chargen.map(c => {
    const rate = Number(c.getestet) > 0 ? Math.round(Number(c.gekeimt || 0) / Number(c.getestet) * 100) : null;
    return klappe(c.id, `<b>${esc(c.name)}</b> ${generationVon(c) ? `<span class="marke-status">${esc(generationVon(c))}</span>` : ''}
      <span class="leise block">${[c.anzahl ? `${esc(c.anzahl)}${NB}Samen` : '', rate !== null ? `Keimrate ${rate}${NB}%` : 'noch kein Keimtest'].filter(Boolean).join(', ')}</span>`, stammZeile('chargen', c));
  }).join('');
}

function knotenCharge(id, gesehen) {
  const c = finde('chargen', id);
  if (!c || gesehen.has(id) || gesehen.size > 8) return '';
  const weiter = new Set(gesehen).add(id);
  const eltern = [['Mutter', c.mutterId], ['Vater', c.vaterId]].filter(([, p]) => p).map(([rolle, pid]) => {
    const p = finde('pflanzen', pid), sorte = finde('sorten', p?.sorteId);
    return `<li><span class="knoten"><small>${rolle}</small> <b>${esc(pName(pid))}</b>${sorte && sorte.name !== p.name ? ` <span class="leise">${esc(sorte.name)}</span>` : ''}</span>${p?.chargeId ? `<ul><li>${knotenCharge(p.chargeId, weiter)}</li></ul>` : ''}</li>`;
  }).join('');
  const viaSorte = eltern || !c.sorteId ? '' : knotenSorteBaum('Z:' + c.sorteId);
  return `<span class="knoten charge"><b>${esc(c.name)}</b>${generationVon(c) ? ` <small>${esc(generationVon(c))}</small>` : ''}</span>${eltern || viaSorte ? `<ul>${eltern || viaSorte}</ul>` : ''}`;
}
function knotenSorteBaum(id, tiefe = 0) {
  const G = genetik(), kinder = G.eltern(id).filter(Boolean);
  if (tiefe > 6) return '';
  return kinder.map(k => { const s = knotenTyp(k) === 'N' ? null : finde('sorten', k.slice(2));
    return `<li><span class="knoten"><b>${esc(knotenName(k))}</b>${s?.generation ? ` <small>${esc(s.generation)}</small>` : ''} <span class="leise">Sorte</span></span>${G.eltern(k).some(Boolean) ? `<ul>${knotenSorteBaum(k, tiefe + 1)}</ul>` : ''}</li>`; }).join('');
}
function reiterBaum() {
  if (!D.chargen.length) return '<p class="karte">Noch kein Saatgut. Sobald eine Bestäubung Samen hat, erscheint hier der Stammbaum.</p>';
  if (!finde('chargen', baumCharge)) baumCharge = D.chargen.at(-1).id;
  return `<label>Saatgut<select id="baum">${D.chargen.map(c => `<option value="${esc(c.id)}" ${c.id === baumCharge ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <div class="karte baum">${knotenCharge(baumCharge, new Set())}</div>`;
}

function reiterVergleich() {
  const zeilen = D.pflanzen.map(p => {
    const e = p.ernte || {}, noten = NOTEN.map(([k]) => e[k]).filter(da);
    return { p, tage: e.datum ? tagVon(p, e.datum) : '', trocken: e.trocken ?? '', ...Object.fromEntries(NOTEN.map(([k]) => [k, e[k] ?? ''])),
      schnitt: noten.length ? noten.reduce((s, n) => s + n, 0) / noten.length : '' };
  }).filter(z => da(z.tage) || da(z.trocken) || da(z.schnitt));
  if (!zeilen.length) return '<p class="karte">Noch keine Erntedaten. Trage sie unter „Pflanzen“ ein, dann kannst du hier vergleichen.</p>';
  zeilen.sort((a, b) => (da(b[sortierung]) ? b[sortierung] : -1) - (da(a[sortierung]) ? a[sortierung] : -1));
  const spalten = [['tage', 'Tage'], ['trocken', 'Trocken (g)'], ...NOTEN, ['schnitt', 'Mittel']];
  return `<div class="karte quer"><table class="vergleich"><thead><tr><th>Pflanze</th>${spalten.map(([k, l]) => `<th><button data-sort="${k}" aria-pressed="${k === sortierung}">${l}</button></th>`).join('')}</tr></thead>
    <tbody>${zeilen.map(z => `<tr><td><b>${esc(z.p.name)}</b><span class="leise block">${esc(finde('chargen', z.p.chargeId)?.name || z.p.durchgang)}</span></td>${spalten.map(([k]) => `<td>${da(z[k]) ? fmt(z[k], 1) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="leise">Spaltenkopf antippen zum Sortieren. Eltern lassen sich so auch nach der Kreuzung noch bewerten.</p>`;
}

function seiteZucht() {
  if (zuchtReiter !== 'Bestäubungen') bestVorlage = null;
  const inhalt = { Sorten:reiterSorten, 'Bestäubungen':reiterBestaeubungen, Pollen:reiterPollen, Saatgut:reiterSaatgut, Selektion:() => reiterSelektion(), Planer:() => reiterPlaner(), Linien:() => reiterLinien(), Stammbaum:reiterBaum, Vergleich:reiterVergleich }[zuchtReiter]();
  return `<h1>Zucht</h1><div class="chips segment reihe">${REITER.map(r => `<button data-reiter="${r}" class="${r === zuchtReiter ? 'an' : ''}">${r}</button>`).join('')}</div>${inhalt}`;
}

async function zuchtSpeichern(art, id, w) {
  if (art === 'best' && !w.name.trim()) { melde('Bitte eine Bezeichnung eingeben.'); return false; }
  const ok = await speichern(() => {
    const liste = art === 'pollen' ? D.pollen : D.bestaeubungen;
    let x = liste.find(e => e.id === id);
    if (!x) liste.push(x = { id });
    const alterName = x.name;
    Object.assign(x, w);
    if (art === 'best') {
      x.name = x.name.trim();
      const vater = finde('pollen', x.pollenId).spenderId;
      const abstammung = { mutter: elternName(x.mutterId), vater: elternName(vater), generation: generation(x.mutterId, vater) };
      const sorte = finde('sorten', x.sorteId), charge = finde('chargen', x.chargeId);
      if (!sorte) {
        const vorher = D.sorten.length;
        x.sorteId = sorteFuer(x.name, abstammung);
        x.sorteNeu = D.sorten.length > vorher;
      } else if (x.sorteNeu) {
        // Nur eine selbst angelegte Sorte folgt Änderungen, eine vorhandene bleibt unangetastet
        if (sorte.name === alterName && !D.sorten.some(s => s !== sorte && s.name.toLowerCase() === x.name.toLowerCase())) sorte.name = x.name;
        Object.assign(sorte, abstammung);
      }
      if (charge) {
        if (charge.name === alterName) charge.name = x.name;
        Object.assign(charge, { mutterId: x.mutterId, vaterId: vater });
      }
    }
    if (art === 'best' && x.samenAm && Number(x.anzahl) > 0 && !finde('chargen', x.chargeId)) {
      const vaterId = finde('pollen', x.pollenId).spenderId;
      x.chargeId = neueId();
      D.chargen.push({ id: x.chargeId, name: x.name, sorteId: x.sorteId,
        mutterId: x.mutterId, vaterId, anzahl: x.anzahl, getestet: '', gekeimt: '', notiz: `Bestäubt am ${datumZahl(x.datum)}` });
    }
  });
  if (ok) { offen.delete(art === 'pollen' ? 'neu-pollen' : 'neu-best'); if (art === 'best') bestVorlage = null; }
  return ok;
}
async function zuchtKlick(d) {
  if (d.reiter) zuchtReiter = d.reiter;
  else if (d.sort) sortierung = d.sort;
  else if (d.folge) {
    const s = finde('sorten', d.folge), gen = d.gen === 'S1' ? 'S1' : 'F2';
    if (!s) return true;
    let name = `${s.name} ${gen}`, i = 2;
    while (D.sorten.some(x => x.name.toLowerCase() === name.toLowerCase())) name = `${s.name} ${gen} (${i++})`;
    const id = neueId();
    if (!await speichern(() => D.sorten.push({ id, name, kuerzel: '', zuechter: s.zuechter || '', mutter: s.name, vater: s.name, generation: gen }))) return true;
    offen.add('so-' + id);
  }
  else if (d.weg) {
    if (d.weg === 'pollen' && D.bestaeubungen.some(b => b.pollenId === d.id)) { melde('Diese Probe wird in einer Bestäubung verwendet. Setze sie auf „aufgebraucht“.'); return true; }
    if (!confirm('Wirklich löschen?') || !await speichern(() => D[d.weg] = D[d.weg].filter(x => x.id !== d.id))) return true;
  } else return false;
  zeige();
  return true;
}
document.addEventListener('change', ev => { if (ev.target.id === 'baum') { baumCharge = ev.target.value; zeige(); } });
