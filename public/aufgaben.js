'use strict';
// Erinnerungen und offene Beobachtungen
const plusTage = (datum, n) => new Date(Date.parse(datum) + n * 864e5).toISOString().slice(0, 10);
const abstand = datum => Math.round((Date.parse(datum) - Date.parse(heute())) / 864e5);
const faelligText = n => n < -1 ? `seit ${-n}${NB}Tagen fällig` : n === -1 ? 'seit gestern fällig' : n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n}${NB}Tagen`;
const REIFE_PRUEFEN = 28; // Tage nach Bestäubung, ab dann Hinweis

function offeneAufgaben() { return D.aufgaben.filter(a => !a.erledigtAm).sort((a, b) => a.faellig.localeCompare(b.faellig)); }
function reifeHinweise() {
  return D.bestaeubungen.filter(b => !b.samenAm && -abstand(b.datum) >= REIFE_PRUEFEN)
    .map(b => ({ text:`Samen an ${finde('pflanzen', b.mutterId)?.name || '?'} prüfen`, tage:-abstand(b.datum) }));
}
const faelligAnzahl = () => offeneAufgaben().filter(a => abstand(a.faellig) <= 0).length + faelligeRegeln().length;

/* Regeln: "Wenn seit x Tagen kein ..., dann erinnere mich" */
const AUSLOESER = {
  tank:     ['Tank aufgefüllt (Ansatz, Korrektur)', e => ['ansatz','korrektur'].includes(e.typ)],
  ansatz:   ['neuer Ansatz', e => e.typ === 'ansatz'],
  giessen:  ['Gießen', e => e.typ === 'giessen'],
  ph:       ['pH-Messung', e => da(e.werte.ph) || da(e.ansatz?.ph) || Object.values(e.proPflanze).some(w => da(w.runoffPh))],
  ec:       ['EC-Messung', e => da(e.werte.ec) || da(e.ansatz?.ec) || Object.values(e.proPflanze).some(w => da(w.runoffEc))],
  hoehe:    ['Höhenmessung', e => Object.values(e.proPflanze).some(w => da(w.hoehe))],
  training: ['Training', e => e.typ === 'training'],
  wartung:  ['Wartung', e => e.typ === 'wartung'],
  alle:     ['irgendein Eintrag', () => true],
};
// Gezählt wird ab dem letzten passenden Eintrag, dem letzten Abhaken oder dem Anlegen, je nachdem, was am jüngsten ist
function regelStand(r) {
  const passt = AUSLOESER[r.ausloeser]?.[1] || (() => false);
  const treffer = sortiert().find(e => e.datum <= heute() && (!r.pflanzeId || e.pflanzenIds.includes(r.pflanzeId)) && passt(e));
  const ab = [treffer?.datum, r.quittiert].filter(Boolean).sort().at(-1) || r.erstellt;
  return { ab, tage: -abstand(ab) };
}
const faelligeRegeln = () => D.regeln.filter(r => r.aktiv && regelStand(r).tage >= r.tage);
const tageText = n => n === 1 ? `1${NB}Tag` : `${n}${NB}Tagen`;

function regelZeile(r) {
  const p = finde('pflanzen', r.pflanzeId);
  return `<li class="heute"><button class="haken" data-quittieren="${esc(r.id)}" aria-label="Erledigt: ${esc(r.text)}"></button>
    <span><b>${esc(r.text)}</b><small>${[`seit ${tageText(regelStand(r).tage)}: ${AUSLOESER[r.ausloeser][0]} fehlt`, p ? esc(p.name) : ''].filter(Boolean).join(', ')}</small></span></li>`;
}
function regelForm(r) {
  return `<form data-form="regel" data-id="${esc(r.id || '')}"><div class="raster">
    <label>Wenn seit … Tagen<input name="tage" type="number" min="1" step="1" required value="${esc(r.tage ?? 7)}"></label>
    <label>kein Eintrag zu<select name="ausloeser">${Object.entries(AUSLOESER).map(([k, [name]]) => `<option value="${k}" ${k === r.ausloeser ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
    ${feld('dann erinnere mich an *', 'name="text" required placeholder="pH im Tank prüfen"', r.text || '')}
    <label>Nur für Pflanze<select name="pflanzeId">${optionen(D.pflanzen, r.pflanzeId, p => `${p.name} (${p.durchgang})`, 'alle')}</select></label></div>
    ${r.id ? `<label><input type="checkbox" name="aktiv" ${r.aktiv ? 'checked' : ''}> Regel ist aktiv</label><p>` : '<p>'}
    <button class="haupt">${r.id ? 'Regel speichern' : 'Regel anlegen'}</button>${r.id ? ` <button type="button" data-regelweg="${esc(r.id)}">Löschen</button>` : ''}</p></form>`;
}
function regelnBlock() {
  const klapp = (k, kopf, inhalt) => `<details data-merk="${esc(k)}" ${offen.has(k) ? 'open' : ''}><summary>${kopf}</summary>${inhalt}</details>`;
  return klapp('regeln', `Regeln (${D.regeln.length})`, `<div class="regeln">${D.regeln.map(r => {
    const s = regelStand(r);
    return klapp('r-' + r.id, `${esc(r.text)} <span class="leise block">nach ${tageText(r.tage)} ohne ${AUSLOESER[r.ausloeser][0]}, ${r.aktiv ? `aktuell Tag${NB}${s.tage}` : 'pausiert'}</span>`, regelForm(r));
  }).join('')}${klapp('neue-regel', 'Neue Regel', regelForm({ aktiv:true }))}</div>`);
}
async function regelSpeichern(id, w) {
  const ok = await speichern(() => {
    let r = finde('regeln', id);
    const neu = !r;
    if (neu) D.regeln.push(r = { id, erstellt: heute(), quittiert: '' });
    Object.assign(r, { text: w.text.trim(), ausloeser: w.ausloeser, tage: Math.max(1, Math.round(Number(w.tage)) || 1), pflanzeId: w.pflanzeId, aktiv: neu || 'aktiv' in w });
  });
  if (ok) offen.delete('neue-regel');
  return ok;
}

function aufgabeZeile(a) {
  const n = abstand(a.faellig), p = finde('pflanzen', a.pflanzeId);
  return `<li class="${n < 0 ? 'spaet' : n === 0 ? 'heute' : ''}">
    <button class="haken" data-erledigt="${esc(a.id)}" aria-label="Erledigt: ${esc(a.text)}"></button>
    <span><b>${esc(a.text)}</b><small>${[faelligText(n), p ? esc(p.name) : '', a.alle ? `alle ${esc(a.alle)}${NB}Tage` : ''].filter(Boolean).join(', ')}</small></span>
    <button class="still" data-aufgabeweg="${esc(a.id)}" aria-label="Löschen: ${esc(a.text)}">×</button></li>`;
}
function aufgabenBlock() {
  const alle = offeneAufgaben(), bald = alle.filter(a => abstand(a.faellig) <= 3), spaeter = alle.filter(a => abstand(a.faellig) > 3);
  const hinweise = reifeHinweise(), regeln = faelligeRegeln();
  const erledigt = D.aufgaben.filter(a => a.erledigtAm).slice(-5).reverse();
  return `<section class="karte aufgaben"><h2>Zu tun</h2>
    ${bald.length || hinweise.length || regeln.length ? `<ul>${regeln.map(regelZeile).join('')}${bald.map(aufgabeZeile).join('')}${hinweise.map(h => `<li><span class="punkt"></span><span><b>${esc(h.text)}</b><small><button class="alslink" data-zu="Bestäubungen">bestäubt vor ${h.tage}${NB}Tagen</button></small></span></li>`).join('')}</ul>` : '<p class="leise">In den nächsten drei Tagen steht nichts an.</p>'}
    ${spaeter.length ? `<details data-merk="spaeter" ${offen.has('spaeter') ? 'open' : ''}><summary>Später (${spaeter.length})</summary><ul>${spaeter.map(aufgabeZeile).join('')}</ul></details>` : ''}
    <details data-merk="neue-aufgabe" ${offen.has('neue-aufgabe') ? 'open' : ''}><summary>Erinnerung anlegen</summary>
      <form data-form="aufgabe"><div class="raster">
        ${feld('Was? *', 'name="text" required', '')}
        <label>Pflanze<select name="pflanzeId">${optionen(D.pflanzen.filter(p => p.status === 'aktiv'), '', p => p.name, 'keine bestimmte')}</select></label>
        ${feld('Fällig am *', 'name="faellig" required', heute(), 'date')}
        ${feld('Wiederholen alle … Tage', 'name="alle" min="1" step="1"', '', 'number')}
      </div><button class="haupt">Erinnerung speichern</button></form></details>
    ${regelnBlock()}
    ${erledigt.length ? `<details data-merk="erledigt" ${offen.has('erledigt') ? 'open' : ''}><summary>Zuletzt erledigt</summary><ul class="fertig">${erledigt.map(a => `<li><span>${esc(a.text)}<small>am ${datumZahl(a.erledigtAm)}</small></span></li>`).join('')}</ul></details>` : ''}
  </section>`;
}
async function aufgabeSpeichern(w) {
  const ok = await speichern(() => D.aufgaben.push({ id: neueId(), text: w.text.trim(), pflanzeId: w.pflanzeId, faellig: w.faellig, alle: Number(w.alle) || 0, erledigtAm: '' }));
  if (ok) offen.delete('neue-aufgabe');
  return ok;
}
async function aufgabeKlick(d) {
  if (d.quittieren) {
    if (await speichern(() => finde('regeln', d.quittieren).quittiert = heute())) zeige();
  } else if (d.regelweg) {
    if (confirm('Regel löschen?') && await speichern(() => D.regeln = D.regeln.filter(r => r.id !== d.regelweg))) zeige();
  } else if (d.erledigt) {
    if (await speichern(() => {
      const a = finde('aufgaben', d.erledigt);
      if (!a || a.erledigtAm) return;
      a.erledigtAm = heute();
      if (a.alle) D.aufgaben.push({ ...a, id: neueId(), faellig: plusTage(heute(), a.alle), erledigtAm: '' });
    })) zeige();
  } else if (d.aufgabeweg) {
    if (confirm('Erinnerung löschen?') && await speichern(() => D.aufgaben = D.aufgaben.filter(a => a.id !== d.aufgabeweg))) zeige();
  } else return false;
  return true;
}
