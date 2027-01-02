'use strict';
// Eintrag: Formular, Eingaben, Speichern eines Eintrags
function leeresFormular() {
  // Typ und Pflanzenauswahl vom letzten gespeicherten Eintrag übernehmen (Datum und Uhrzeit sind immer aktuell)
  let letzter = {}; try { letzter = JSON.parse(localStorage.getItem('grownlog-letzter') || '{}'); } catch { /* ohne Speicher: Standardwerte */ }
  const aktiv = D.pflanzen.filter(p => p.status === 'aktiv').map(p => p.id);
  const ids = Array.isArray(letzter.pflanzen) ? letzter.pflanzen.filter(id => aktiv.includes(id)) : [];
  return { id:'', datum:heute(), zeit:jetzt(), typ: TYPEN[letzter.typ] ? letzter.typ : 'ansatz', pflanzenIds: ids.length ? ids : aktiv,
    notiz:'', werte:{}, proPflanze:{}, fotos:[], ansatz:{ liter:'', ec:'', ph:'', ecWasser:'', grund:'', posten:[] } };
}
const postenVon = id => form.ansatz.posten.find(p => p.produktId === id) || {};

// Fotos im Formular: mehrere auf einmal laden, jedes einer Pflanze des Eintrags zuordnen
function fotoBlock(gewaehlt) {
  const ziel = gewaehlt.some(p => p.id === fotoZu) ? fotoZu : '';
  const wahl = (wert, attr) => `<select ${attr}>${optionen(gewaehlt, wert, p => p.name, 'alle / Übersicht')}</select>`;
  return `<div class="fotoblock"><strong>Fotos</strong>
    <div class="fotoquelle">
      <label class="dateiknopf"><span class="knopf haupt">+ Fotos auswählen (mehrere möglich)</span><input type="file" id="foto" accept="image/*" multiple></label>
      <label>Neue Fotos gehören zu${wahl(ziel, 'id="fotopflanze"')}</label>
    </div>
    ${form.fotos.length ? `<div class="fotoauswahl">${form.fotos.map((f, i) => `<figure><img src="/fotos/${esc(f.datei)}" alt="Foto ${i + 1}">
      <div class="fotofelder"><label>Pflanze${wahl(gewaehlt.some(p => p.id === f.pflanzeId) ? f.pflanzeId : '', `data-fotozu="${i}" aria-label="Pflanze für Foto ${i + 1}"`)}</label>
      <details class="fotoname" data-merk="fotoname"><summary>Dateiname im Archiv <span class="leise">${esc(f.original || 'unbekannt')}</span></summary><label class="nursr-label"><span class="nursr">Dateiname im Archiv</span><input data-fotoname="${i}" maxlength="200" value="${esc(f.original || '')}" placeholder="unbekannt" aria-label="Originaler Dateiname von Foto ${i + 1}"></label></details></div>
      <button type="button" class="klein foto-weg" data-fotoweg="${i}" aria-label="Foto ${i + 1} entfernen">Entfernen</button></figure>`).join('')}</div>
    ${form.fotos.length > 1 && gewaehlt.length > 1 ? '<div class="fotoleiste"><button type="button" data-fotoreihum>Reihum auf die Pflanzen verteilen</button><span class="leise">Foto 1 zur ersten Pflanze, Foto 2 zur zweiten und so weiter.</span></div>' : ''}` : '<p class="leise">Noch keine Fotos. Du kannst jedem Foto danach eine Pflanze zuweisen.</p>'}</div>`;
}

// Tag-Angaben in den Pflanzen-Knöpfen nachziehen, ohne die Seite neu zu zeichnen (sonst springt der Cursor aus dem Datumsfeld)
function pflanzenTageZeigen() {
  document.querySelectorAll('.pflanzenwahl [data-pflanze]').forEach(b => {
    const p = finde('pflanzen', b.dataset.pflanze), k = b.querySelector('small');
    if (p && k) k.textContent = tagText(p, form.datum).replace(' ', ', ');
  });
}
function seiteNeu() {
  // Ein unberührtes Formular bekommt immer aktuelles Datum, Uhrzeit und Pflanzen
  if (!form || (!form.id && !form.geaendert)) form = leeresFormular();
  const mitMix = form.typ === 'ansatz' || form.typ === 'korrektur';
  const mitProPflanze = MIT_PFLANZE.includes(form.typ);
  const pflanzen = D.pflanzen.filter(p => p.status === 'aktiv' || form.pflanzenIds.includes(p.id));
  const gewaehlt = pflanzen.filter(p => form.pflanzenIds.includes(p.id));
  return `
  <h1>${form.id ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}</h1>
  <div class="raster kurz">${feld('Datum', 'data-f="datum"', form.datum, 'date')}${feld('Uhrzeit', 'data-f="zeit"', form.zeit, 'time')}</div>
  <div class="chips pflanzenwahl">${pflanzen.map(p => `<button style="--pf:var(--f${farbNr(p.id)})" data-pflanze="${esc(p.id)}" class="${form.pflanzenIds.includes(p.id) ? 'an' : ''}">${esc(p.name)} <small>${tagText(p, form.datum).replace(' ', ', ')}</small></button>`).join('') || '<span class="leise">Keine aktive Pflanze. Lege unter „Pflanzen“ eine an.</span>'}</div>
  <div class="chips typwahl">${Object.entries(TYPEN).map(([k, v]) => `<button data-typ="${k}" class="${form.typ === k ? 'an' : ''}">${v}</button>`).join('')}</div>
  ${form.typ === 'problem' ? `<div class="karte problemstatus"><label>Status<select data-f="status">${[['offen', 'Offen'], ['geloest', 'Gelöst']].map(([k, l]) => `<option value="${k}" ${(form.status || 'offen') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${form.status === 'geloest' ? `<div class="raster kurz">${feld('Gelöst am', 'data-f="geloestAm"', form.geloestAm || heute(), 'date')}</div><label>Was hat geholfen?<textarea data-f="loesung" rows="2" id="loesung">${esc(form.loesung || '')}</textarea></label>` : ''}</div>` : ''}
  ${mitMix ? `<div class="karte">
    ${form.typ === 'ansatz' ? `<div class="vorlagenwahl"><span class="leise">Rezept übernehmen</span><div class="chips reihe vorlagen"><button id="letztes">Letztes Rezept</button>${D.rezepte.map(r => `<button data-vorlage="${esc(r.id)}">${esc(r.name)} <small>${fmt(r.liter)}${NB}L</small></button>`).join('')}</div></div>` : ''}
    <div class="raster kurz">${zfeld(form.typ === 'ansatz' ? 'Liter *' : 'Zugegebene Liter', 'data-a="liter" id="liter"', form.ansatz.liter)}</div>
    ${produktGruppen().map(([titel, liste]) => { const zeilen = liste.map(pr => `<div class="posten">
      <span class="pname">${prodName(pr.name)}</span>
      <span class="pfeld"><input inputmode="decimal" aria-label="${esc(pr.name)} Menge" data-menge="${esc(pr.id)}" value="${esc(String(postenVon(pr.id).menge ?? '').replace('.', ','))}"><span class="leise">${esc(pr.einheit)}</span></span>
      <span class="pfeld">${pr.prozent ? `<input class="prozent" inputmode="decimal" aria-label="${esc(pr.name)} Prozent" data-prozent="${esc(pr.id)}" value="${esc(postenVon(pr.id).prozent ?? letzteProzent(pr.id))}"><span class="leise">%</span>` : ''}</span>
      <span class="leise pliter" data-proliter="${esc(pr.id)}"></span>
    </div>`).join('');
      return titel ? `<details class="weitere" data-merk="weitere" ${offen.has('weitere') ? 'open' : ''}><summary>${titel} (${liste.length})</summary>${zeilen}</details>` : zeilen; }).join('')}
    <div class="raster kurz">${zfeld('EC', 'data-a="ec"', form.ansatz.ec)}${zfeld('pH', 'data-a="ph"', form.ansatz.ph)}${zfeld('Ausgangs-EC (Wasser)', 'data-a="ecWasser"', form.ansatz.ecWasser)}</div>
    ${feld(form.typ === 'ansatz' ? 'Was ist anders als beim letzten Ansatz? (optional)' : 'Warum korrigiert? (optional)', 'data-a="grund"', form.ansatz.grund)}
    ${form.typ === 'ansatz' ? `<details class="vorlage" data-merk="vorlage" ${offen.has('vorlage') ? 'open' : ''}><summary>Als Vorlage speichern</summary>
      <div class="raster">${feld('Name der Vorlage', 'id="vorlagenname" maxlength="40" placeholder="z. B. Blüte Woche 4"', '')}<label>&nbsp;<button id="alsvorlage">Speichern</button></label></div></details>` : ''}
  </div>` : ''}
  ${mitProPflanze ? pflanzen.filter(p => form.pflanzenIds.includes(p.id)).map(p => { const w = form.proPflanze[p.id] || {}; const a = k => `data-pp="${esc(p.id)}" data-k="${k}"`;
    return `<div class="karte"><strong>${esc(p.name)}</strong><div class="raster">
      ${form.typ === 'giessen' ? zfeld('Liter', a('liter'), w.liter) + zfeld('Runoff EC', a('runoffEc'), w.runoffEc) + zfeld('Runoff pH', a('runoffPh'), w.runoffPh) : form.typ === 'problem' ? '' : zfeld('Höhe cm', a('hoehe'), w.hoehe)}
    </div>${feld('Notiz zu dieser Pflanze', a('notiz'), w.notiz || '')}</div>`; }).join('') : ''}
  <details class="karte" ${form.typ === 'messung' ? 'open' : ''}><summary>Tank, Klima, Licht</summary>
    <div class="raster">${WERTE.map(([k, l]) => zfeld(l, `data-w="${k}"`, form.werte[k])).join('')}</div></details>
  <div class="karte">
    ${(NOTIZ_VORSCHLAG[form.typ] || []).map(t => `<button data-text="${t}">${t}</button> `).join('')}
    <label>Notiz<textarea data-f="notiz" rows="3">${esc(form.notiz)}</textarea></label>
    ${fotoBlock(gewaehlt)}
  </div>
  ${form.id ? '' : `<details class="karte" data-merk="wieder" ${offen.has('wieder') || form.wieder?.text ? 'open' : ''}><summary>Später nochmal prüfen</summary><div class="raster" style="margin-top:12px">
    ${feld('Was beobachten?', 'data-wv="text"', form.wieder?.text || '')}${feld('In wie vielen Tagen?', 'data-wv="tage" min="0" step="1"', form.wieder?.tage ?? 2, 'number')}</div></details>`}
  <div class="leistenfuss"><button class="haupt" id="sichern">Speichern</button><button id="abbrechen">${form.id ? 'Abbrechen' : 'Leeren'}</button></div>`;
}

// Zutaten des letzten Ansatzes (und bereits ausgefüllte) zuerst, der Rest eingeklappt
function produktGruppen() {
  const letzter = sortiert().find(e => e.typ === 'ansatz');
  const ids = new Set([...(letzter?.ansatz.posten || []), ...form.ansatz.posten].map(p => p.produktId));
  const drin = new Set(form.ansatz.posten.map(p => p.produktId));
  const sichtbar = D.produkte.filter(p => !p.archiviert || drin.has(p.id));
  const oben = sichtbar.filter(p => ids.has(p.id)), unten = sichtbar.filter(p => !ids.has(p.id));
  return oben.length ? [['', oben], ...(unten.length ? [['Weitere Produkte', unten]] : [])] : [['', unten]];
}
function letzteProzent(produktId) {
  for (const e of sortiert()) { const p = e.ansatz?.posten.find(x => x.produktId === produktId); if (p?.prozent) return p.prozent; }
  return '';
}
function proLiterZeigen() {
  const l = zahl(form.ansatz.liter);
  document.querySelectorAll('[data-proliter]').forEach(el => {
    const m = zahl(postenVon(el.dataset.proliter).menge);
    const einheit = finde('produkte', el.dataset.proliter).einheit;
    el.textContent = l && m !== '' ? mit(m / l, einheit + '/L', 3) : '';
  });
}
// Rezept auf die eingegebenen Liter umrechnen (Letztes Rezept und Vorlagen)
function rezeptAnwenden(quelle, text) {
  if (!(quelle.liter > 0)) return melde('Das Rezept hat keine Literangabe.');
  const liter = zahl(form.ansatz.liter) || quelle.liter, f = liter / quelle.liter;
  form.ansatz.liter = liter;
  form.ansatz.posten = quelle.posten.filter(p => !finde('produkte', p.produktId)?.archiviert).map(p => ({ ...p, menge: Math.round(p.menge * f * 1000) / 1000 }));
  zeige(); melde(`${text}, auf ${fmt(liter)} L umgerechnet. EC und pH neu messen.`);
}
async function vorlageSpeichern() {
  const name = ($('#vorlagenname').value || '').trim(), liter = zahl(form.ansatz.liter);
  const roh = form.ansatz.posten.filter(p => String(p.menge ?? '').trim() !== '');
  if (!name) return melde('Bitte der Vorlage einen Namen geben.');
  if (!(liter > 0) || !roh.length) return melde('Erst Liter und Mengen eintragen.');
  const falsch = roh.flatMap(p => [p.menge, p.prozent]).find(keineZahl);
  if (falsch !== undefined) return zahlFehler(falsch);
  const posten = roh.map(p => ({ produktId: p.produktId, menge: zahl(p.menge), ...(finde('produkte', p.produktId)?.prozent && zahl(p.prozent) !== '' ? { prozent: zahl(p.prozent) } : {}) })).filter(p => p.menge > 0);
  if (!posten.length) return melde('Erst Liter und Mengen eintragen.');
  const vorhanden = D.rezepte.find(r => r.name.toLowerCase() === name.toLowerCase());
  if (vorhanden && !confirm(`Vorlage „${vorhanden.name}“ überschreiben?`)) return;
  const ok = await speichern(() => { if (vorhanden) Object.assign(vorhanden, { liter, posten }); else D.rezepte.push({ id: neueId(), name, liter, posten }); });
  if (ok) { offen.delete('vorlage'); zeige(); }
}
function setzePosten(produktId, key, wert) {
  let p = form.ansatz.posten.find(x => x.produktId === produktId);
  if (!p) form.ansatz.posten.push(p = { produktId, menge:'' });
  p[key] = wert;
}

async function fotoHochladen(file, png = false) {
  const bild = await createImageBitmap(file, { imageOrientation:'from-image' });
  const f = Math.min(1, (png ? 400 : 1600) / Math.max(bild.width, bild.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bild.width * f); c.height = Math.round(bild.height * f);
  c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height); // entfernt auch GPS-Metadaten
  const blob = await new Promise(ok => c.toBlob(ok, png ? 'image/png' : 'image/jpeg', 0.85));
  const r = await fetch('/api/fotos', { method:'POST', headers:{'Content-Type': blob.type}, body: blob });
  if (!r.ok) throw new Error();
  return { datei: (await r.json()).datei, original: String(file.name || '').slice(0, 200) };
}

// Fehler direkt am Feld zeigen (Text unter dem Feld, aria-invalid), Fokus dorthin; die Meldung unten bleibt als Hinweis
function feldFehler(el, text) {
  el = typeof el === 'string' ? document.querySelector(el) : el;
  if (!el) return melde(text);
  document.querySelectorAll('#app .feldfehler').forEach(x => x.remove());
  document.querySelectorAll('#app [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const p = document.createElement('p'); p.className = 'feldfehler'; p.id = 'fehler-' + Date.now(); p.textContent = text;
  const ziel = el.matches('input,select,textarea') ? el.closest('label') || el : el;
  ziel.after(p);
  if (el.matches('input,select,textarea')) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id); }
  el.scrollIntoView({ block:'center', behavior:'smooth' });
  if (el.focus) el.focus({ preventScroll:true });
  melde(text);
}
// Markiert das Eingabefeld, dessen Inhalt keine Zahl ist
function zahlFehler(falsch) {
  const feld = [...document.querySelectorAll('#app [data-w],#app [data-a],#app [data-menge],#app [data-prozent],#app [data-pp]:not([data-k=notiz])')].find(i => i.value === String(falsch) && keineZahl(i.value));
  return feldFehler(feld, `„${falsch}“ ist keine Zahl. Bitte korrigieren.`);
}
// Grenzen, die kein echter Messwert überschreitet: fängt Tippfehler (Komma vergessen, Minus, Nullen zu viel) vor dem Speichern ab
const GRENZEN = { hoehe:[0, 400, 'Höhe', 'cm'], ec:[0, 10, 'EC', ''], ecWasser:[0, 10, 'Ausgangs-EC', ''], ph:[0, 14, 'pH', ''], runoffEc:[0, 15, 'Runoff EC', ''], runoffPh:[0, 14, 'Runoff pH', ''],
  liter:[0, 5000, 'Liter', 'L'], temp:[-10, 60, 'Temperatur', '°C'], wtemp:[0, 45, 'Wassertemperatur', '°C'], rlf:[0, 100, 'Luftfeuchte', '%'], dli:[0, 100, 'DLI', ''], watt:[0, 50000, 'Watt', ''], menge:[0, 100000, 'Menge', ''] };
const fehlerTrue = (s, x) => { feldFehler(s, x); return true; };
function plausibel() {
  const Y = Number(String(form.datum).slice(0, 4));
  if (!(Y >= 2000 && Y <= 2100)) return fehlerTrue('[data-f=datum]', 'Das Datum ist nicht plausibel (Jahr 2000 bis 2100).');
  const mix = form.typ === 'ansatz' || form.typ === 'korrektur';
  const liste = [];
  for (const [k, v] of Object.entries(form.werte)) liste.push([k, v, `[data-w="${k}"]`]);
  if (mix) for (const k of ['liter', 'ec', 'ph', 'ecWasser']) liste.push([k, form.ansatz[k], `[data-a="${k}"]`]);
  if (mix) for (const p of form.ansatz.posten) liste.push(['menge', p.menge, `[data-menge="${p.produktId}"]`]);
  for (const [id, w] of Object.entries(form.proPflanze)) for (const k of ['liter', 'hoehe', 'runoffEc', 'runoffPh']) liste.push([k, w[k], `[data-pp="${id}"][data-k="${k}"]`]);
  for (const [k, v, sel] of liste) {
    const z = zahl(v), [von, bis, name, einheit] = GRENZEN[k] || [];
    if (!GRENZEN[k] || v === '' || v == null || !Number.isFinite(z)) continue;
    if (z < von || z > bis || (k === 'hoehe' && z === 0)) return fehlerTrue(sel, `${name} ${fmt(z)}${einheit ? NB + einheit : ''} ist nicht plausibel (erlaubt: ${k === 'hoehe' ? '>' : ''}${fmt(von)} bis ${fmt(bis)}${einheit ? NB + einheit : ''}). Bitte prüfen.`);
  }
  return false;
}
async function eintragSpeichern() {
  const mitMix = form.typ === 'ansatz' || form.typ === 'korrektur';
  if (!form.datum) return feldFehler('[data-f=datum]', 'Datum fehlt.');
  if (form.typ === 'ansatz' && !(zahl(form.ansatz.liter) > 0)) return feldFehler('#liter', 'Beim Ansatz fehlen die Liter.');
  if (!form.pflanzenIds.length) return feldFehler('.pflanzenwahl', 'Keine Pflanze ausgewählt. Tippe mindestens eine an.');
  const zahlenfelder = [...Object.values(form.werte),
    ...(mitMix ? [form.ansatz.liter, form.ansatz.ec, form.ansatz.ph, form.ansatz.ecWasser, ...form.ansatz.posten.flatMap(p => [p.menge, p.prozent])] : []),
    ...Object.values(form.proPflanze).flatMap(w => [w.liter, w.hoehe, w.runoffEc, w.runoffPh])];
  const falsch = zahlenfelder.find(keineZahl);
  if (falsch !== undefined) return zahlFehler(falsch);
  if (plausibel()) return;
  if (form.typ === 'problem' && form.status === 'geloest' && (form.geloestAm || heute()) < form.datum) return feldFehler('[data-f=geloestAm]', 'Das Lösungsdatum liegt vor dem Problem.');
  const e = structuredClone(form);
  if (e.typ === 'problem') {
    e.status = e.status === 'geloest' ? 'geloest' : 'offen';
    e.geloestAm = e.status === 'geloest' ? (e.geloestAm || heute()) : '';
    e.loesung = e.status === 'geloest' ? (e.loesung || '').trim() : '';
  } else { delete e.status; delete e.geloestAm; delete e.loesung; }
  for (const f of e.fotos) if (f.pflanzeId && !e.pflanzenIds.includes(f.pflanzeId)) f.pflanzeId = ''; // Foto einer abgewählten Pflanze gehört zur Übersicht
  e.id ||= neueId();
  for (const k in e.werte) e.werte[k] = zahl(e.werte[k]);
  if (mitMix) {
    for (const k of ['liter','ec','ph','ecWasser']) e.ansatz[k] = zahl(e.ansatz[k]);
    e.ansatz.posten = e.ansatz.posten.map(p => ({ ...p, menge: zahl(p.menge), ...(finde('produkte', p.produktId)?.prozent ? { prozent: zahl(p.prozent ?? letzteProzent(p.produktId)) } : {}) })).filter(p => p.menge !== '' && p.menge !== 0);
  } else delete e.ansatz;
  const pp = {};
  if (MIT_PFLANZE.includes(e.typ)) for (const id of e.pflanzenIds) if (e.proPflanze[id]) {
    pp[id] = { ...e.proPflanze[id] };
    for (const k of ['liter','hoehe','runoffEc','runoffPh']) if (k in pp[id]) pp[id][k] = zahl(pp[id][k]);
  }
  e.proPflanze = pp;
  const wieder = e.wieder;
  delete e.wieder;
  delete e.geaendert;
  const ok = await speichern(() => {
    if (wieder?.text?.trim()) D.aufgaben.push({ id: neueId(), text: wieder.text.trim(), pflanzeId: e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : '',
      faellig: plusTage(e.datum, Math.max(0, Math.round(Number(wieder.tage) || 0))), alle: 0, erledigtAm: '' });
    const i = D.ereignisse.findIndex(x => x.id === e.id);
    if (i < 0) D.ereignisse.push(e); else D.ereignisse[i] = e;
  });
  if (ok) {
    try { localStorage.setItem('grownlog-letzter', JSON.stringify({ typ: e.typ, pflanzen: e.pflanzenIds })); } catch { /* ohne Speicher: egal */ }
    form = null; fotoZu = ''; location.hash = 'tagebuch';
  }
}
