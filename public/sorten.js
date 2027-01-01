'use strict';
// Sorten: Stammdaten, Übersicht und Detailseite (Saatgut steht in saatgut.js)
let sortenFilter = 'aktiv';
const SORTE_TYPEN = [['auto', 'Autoflower'], ['photo', 'Photoperiodisch']];
const sorteTyp = s => s?.typ === 'photo' ? 'photo' : 'auto';
const normName = n => String(n || '').trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
const sorteNachName = n => { const t = normName(n); return t ? D.sorten.find(s => normName(s.name) === t) : null; };
const initialen = n => { const t = String(n || '?').trim(), w = t.split(/\s+/); return esc(t.length <= 4 ? t : w.length > 1 ? w.slice(0, 3).map(x => x[0].toUpperCase()).join('') : t.slice(0, 2)); };
const bildOder = (datei, text, farbe) => datei ? `<img class="titelbild" loading="lazy" src="/fotos/${esc(datei)}" alt="">` : `<span class="titelbild leer" style="--pf:${farbe}">${initialen(text)}</span>`;
const alleSortenSortiert = () => [...D.sorten].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'));
// Für Auswahllisten: archivierte Sorten nur, wenn sie schon gewählt sind
const waehlbareSorten = aktuell => alleSortenSortiert().filter(s => !s.archiviert || s.id === aktuell);

function sortenZahlen(s) {
  const ch = D.chargen.filter(c => c.sorteId === s.id), pf = D.pflanzen.filter(p => p.sorteId === s.id);
  const rest = ch.map(bestand).filter(x => x !== '');
  return { ch, pf, bestand: rest.length ? rest.reduce((a, b) => a + b, 0) : '' };
}
const sortenTabs = aktiv => `<div class="chips reihe segment">${[['sorten', 'Sorten', D.sorten.filter(s => !s.archiviert).length], ['saatgut', 'Saatgut', D.chargen.length]]
  .map(([k, l, n]) => `<button data-gehe="${k}" class="${aktiv === k ? 'an' : ''}">${l} <small>${n}</small></button>`).join('')}</div>`;
const suchfeld = text => `<input type="search" class="suche" data-suche placeholder="${text}" aria-label="${text}" autocomplete="off">`;

function sorteForm(s) {
  const typFeld = photoAn() || sorteTyp(s) === 'photo'
    ? `<label>Typ<select name="typ">${SORTE_TYPEN.map(([k, l]) => `<option value="${k}" ${k === sorteTyp(s) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
  return `<form data-form="sorte" data-id="${esc(s.id || '')}">
    <h3>Allgemein</h3>
    <div class="raster">${feld('Name *', 'name="name" required', s.name || '')}${feld('Kürzel', 'name="kuerzel" maxlength="6"', s.kuerzel || '')}${feld('Züchter, Hersteller', 'name="zuechter"', s.zuechter || '')}${typFeld}</div>
    <h3>Abstammung</h3>
    <div class="raster">${feld('Mutter', 'name="mutter" list="elternliste"', s.mutter || '')}${feld('Vater', 'name="vater" list="elternliste"', s.vater || '')}${feld('Generation der Sorte', 'name="generation" list="generationen" placeholder="F1, F2, S1, BX1, IBL"', s.generation || '')}</div>
    <h3>Herstellerangaben</h3>
    <div class="raster">${feld('Blüte ab Tag (Soll)', 'name="blueteSoll" inputmode="numeric" placeholder="28"', s.blueteSoll || '')}${feld('Ernte am Tag (Soll)', 'name="ernteSoll" inputmode="numeric" placeholder="77"', s.ernteSoll || '')}
      ${feld('Höhe', 'name="hoehe" placeholder="80 bis 120 cm"', s.hoehe || '')}${feld('Ertrag', 'name="ertrag" placeholder="450 g/m²"', s.ertrag || '')}
      ${feld('THC', 'name="thc" placeholder="20 %"', s.thc || '')}${feld('CBD', 'name="cbd" placeholder="0,5 %"', s.cbd || '')}${feld('Aroma, Geschmack', 'name="aroma"', s.aroma || '')}</div>
    <label>Beschreibung<textarea name="beschreibung" rows="2">${esc(s.beschreibung)}</textarea></label>
    <label>Eigene Notizen<textarea name="notiz" rows="2">${esc(s.notiz)}</textarea></label>
    ${bildFeld('bild', 'Sortenbild', s.bild)}
    <div class="formaktionen"><button class="haupt">${s.id ? 'Speichern' : 'Anlegen'}</button></div></form>`;
}
const listen = () => `<datalist id="elternliste">${D.sorten.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
  <datalist id="generationen">${['F1', 'F2', 'F3', 'S1', 'S2', 'BX1', 'BX2', 'IBL'].map(g => `<option value="${g}">`).join('')}</datalist>`;

function sorteKarte(s, i) {
  const z = sortenZahlen(s), eltern = [s.mutter, s.vater].filter(Boolean).map(esc).join(' × ');
  const text = esc([s.name, s.kuerzel, s.zuechter, s.mutter, s.vater, s.generation].join(' ').toLowerCase());
  return `<a class="pflanzkarte" style="--pf:var(--f${i % 6})" href="#sorten/${esc(s.id)}" data-text="${text}"><span class="bild">${bildOder(s.bild, s.kuerzel || s.name, `var(--f${i % 6})`)}${s.generation ? `<span class="status gen">${esc(s.generation)}</span>` : ''}${s.archiviert ? '<span class="status archiv abgebrochen">archiviert</span>' : ''}</span>
    <span class="text"><b>${esc(s.name)}</b>
      <span class="leise block">${[esc(s.zuechter), eltern].filter(Boolean).join(', ') || 'ohne Angaben'}</span>
      <span class="fakten"><span><small>Saatgut</small><b>${z.ch.length}</b></span><span><small>Samen</small><b>${z.bestand === '' ? '–' : z.bestand}</b></span><span><small>Pflanzen</small><b>${z.pf.length}</b></span></span></span></a>`;
}
function sortenListe() {
  const alle = alleSortenSortiert(), liste = alle.filter(s => sortenFilter === 'alle' || (sortenFilter === 'archiviert') === !!s.archiviert);
  const n = f => alle.filter(s => f === 'alle' || (f === 'archiviert') === !!s.archiviert).length;
  return `${listen()}<header class="seitenkopf"><h1>Sorten</h1><a class="knopf" href="#sorten/neu">Neue Sorte</a></header>
    ${sortenTabs('sorten')}
    <div class="werkzeug">${suchfeld('Sorte suchen')}<div class="chips reihe segment">${[['aktiv', 'Aktiv'], ['archiviert', 'Archiviert'], ['alle', 'Alle']].map(([k, l]) => `<button data-sfilter="${k}" class="${sortenFilter === k ? 'an' : ''}">${l} <small>${n(k)}</small></button>`).join('')}</div></div>
    <div class="galerie">${liste.map(s => sorteKarte(s, alle.indexOf(s))).join('') || `<p class="karte">${D.sorten.length ? 'Keine Sorten in dieser Ansicht.' : 'Noch keine Sorte. Lege mit „Neue Sorte“ die erste an.'}</p>`}</div>`;
}

function sorteDetail(s) {
  const z = sortenZahlen(s), e = alleErnten().filter(x => x.p.sorteId === s.id);
  const m = (f, st = 0) => { const v = mittel(e.map(f)); return v === '' ? '–' : fmt(v, st); };
  const i = alleSortenSortiert().indexOf(s), eltern = [s.mutter, s.vater].filter(Boolean).map(esc).join(' × ');
  const karte = (t, w, k = '') => `<div><dt>${t}</dt><dd>${w}</dd><dd class="sub">${k}</dd></div>`;
  const angaben = [['Blüte ab Tag', s.blueteSoll], ['Ernte am Tag', s.ernteSoll], ['Höhe', s.hoehe], ['Ertrag', s.ertrag], ['THC', s.thc], ['CBD', s.cbd], ['Aroma', s.aroma]].filter(([, v]) => v);
  return `<a class="zurueck" href="#sorten">Alle Sorten</a>
    <header class="held" style="--pf:var(--f${i % 6})">${bildOder(s.bild, s.kuerzel || s.name, `var(--f${i % 6})`)}
      <div><h1>${esc(s.name)}${s.archiviert ? ' <span class="status abgebrochen">archiviert</span>' : ''}</h1>
      <p>${[esc(s.zuechter), s.generation ? `Generation ${esc(s.generation)}` : '', eltern ? `aus ${eltern}` : '', sorteTyp(s) === 'photo' ? 'photoperiodisch' : ''].filter(Boolean).join(', ') || 'Noch keine Angaben zur Herkunft.'}</p>
      ${angaben.length ? `<span class="fakten">${angaben.map(([k, v]) => `<span class="${String(v).length > 24 ? 'lang' : ''}"><small>${k}</small><b>${esc(v)}</b></span>`).join('')}</span>` : ''}</div></header>
    <p><a class="knopf" href="#saatgut/neu/${esc(s.id)}">Saatgut hinzufügen</a></p>
    <dl class="kennzahlen kz6">${karte('Samen im Bestand', z.bestand === '' ? '–' : z.bestand, `${z.ch.length} ${z.ch.length === 1 ? 'Saatgutcharge' : 'Saatgutchargen'}`)}${karte('Pflanzen', z.pf.length, `${z.pf.filter(p => p.status === 'aktiv').length} aktiv`)}
      ${karte('Ernten', e.length, 'mit Gewicht oder Datum')}${karte('Ø Trocken', m(x => x.trocken), 'Gramm')}${karte('Ø Tage bis Ernte', m(x => x.tage), 'ab Keimung')}${karte('Ø Blüte ab Tag', m(x => x.blueteTag), 'ab Keimung')}</dl>
    <h2>Saatgut</h2>${z.ch.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle einfach"><thead><tr><th>Saatgut</th><th>Generation</th><th class="zahl">Bestand</th><th class="zahl">Keimrate</th></tr></thead><tbody>
      ${z.ch.map(c => `<tr><td><a href="#saatgut/${esc(c.id)}"><b>${esc(saatgutName(c))}</b></a></td><td>${esc(generationVon(c)) || '–'}</td><td class="zahl">${bestandText(c)}</td><td class="zahl">${keimrateText(c)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="karte">Noch kein Saatgut zu dieser Sorte.</p>'}
    <h2>Pflanzen</h2>${z.pf.length ? `<div class="tabwrap kartenliste" tabindex="0"><table class="tagebuchtabelle kartentabelle einfach"><thead><tr><th>Pflanze</th><th>Durchgang</th><th>Status</th><th class="zahl">Trocken g</th></tr></thead><tbody>
      ${[...z.pf].sort((a, b) => b.keimdatum.localeCompare(a.keimdatum)).map(p => `<tr><td><a href="#pflanzen/${esc(p.id)}"><b>${esc(p.name)}</b></a></td><td>${esc(p.durchgang)}</td><td>${esc(p.status)}</td><td class="zahl">${da(p.ernte?.trocken) ? fmt(p.ernte.trocken, 1) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="karte">Noch keine Pflanzen dieser Sorte.</p>'}
    ${listen()}${abschnitt('s-stamm', 'Stammdaten bearbeiten', sorteForm(s))}
    <p><button data-sortearchiv="${esc(s.id)}">${s.archiviert ? 'Wieder einblenden' : 'Archivieren'}</button> <button data-sorteweg="${esc(s.id)}">Sorte löschen</button></p>
    <p class="leise">Archivierte Sorten erscheinen nicht mehr in den Auswahllisten, bleiben aber bei Pflanzen und Saatgut erhalten. Löschen geht nur, solange nichts auf die Sorte verweist.</p>`;
}

function seiteSorten() {
  const arg = location.hash.split('/')[1];
  if (arg === 'neu') return `<a class="zurueck" href="#sorten">Alle Sorten</a><h1>Neue Sorte</h1>${listen()}<div class="karte">${sorteForm({})}</div>`;
  const s = arg && finde('sorten', arg);
  return s ? sorteDetail(s) : sortenListe();
}

async function sorteSpeichern(id, w) {
  w.name = w.name.trim();
  for (const k of ['blueteSoll', 'ernteSoll']) { w[k] = String(w[k] || '').trim(); if (w[k] && !(/^\d+$/.test(w[k]) && Number(w[k]) > 0 && Number(w[k]) < 400)) { melde('Soll-Tage müssen eine ganze Zahl zwischen 1 und 399 sein.'); return false; } }
  if ('typ' in w && !SORTE_TYPEN.some(t => t[0] === w.typ)) w.typ = 'auto';
  if (!w.name || D.sorten.some(s => s.id !== id && normName(s.name) === normName(w.name))) {
    melde(w.name ? 'Eine Sorte mit diesem Namen gibt es schon.' : 'Bitte einen Namen eingeben.');
    return false;
  }
  const neu = !finde('sorten', id);
  const ok = await speichern(() => {
    const s = finde('sorten', id);
    if (s && s.name !== w.name) for (const x of [...D.sorten, ...D.chargen]) for (const k of ['mutter', 'vater']) if (normName(x[k]) === normName(s.name)) x[k] = w.name; // Abstammung folgt der Umbenennung
    s ? Object.assign(s, w) : D.sorten.push({ id, ...w });
  });
  if (ok && neu) { location.hash = 'sorten/' + id; return false; }
  return ok;
}
async function sorteLoeschen(id) {
  const s = finde('sorten', id), wo = verwendung('sorten', id);
  if (wo) return alert(`„${s.name}“ wird noch verwendet (${wo}). Archiviere die Sorte stattdessen, dann taucht sie nicht mehr in den Auswahllisten auf.`);
  if (await mitRueckgaengig(`„${s.name}“ gelöscht.`, () => D.sorten = D.sorten.filter(x => x.id !== id))) location.hash = 'sorten';
}
async function sortenKlick(d) {
  if (d.sfilter) { sortenFilter = d.sfilter; zeige(); }
  else if (d.gehe) location.hash = d.gehe;
  else if (d.sortearchiv) { if (await speichern(() => { const s = finde('sorten', d.sortearchiv); s.archiviert ? delete s.archiviert : s.archiviert = true; })) zeige(); }
  else if (d.sorteweg) await sorteLoeschen(d.sorteweg);
  else return false;
  return true;
}
// Suche: blendet Karten und Zeilen aus, ohne die Seite neu zu zeichnen
$('#app').addEventListener('input', ev => {
  if (!ev.target.matches('[data-suche]')) return;
  const q = normName(ev.target.value);
  document.querySelectorAll('#app [data-text]').forEach(el => { el.hidden = !!q && !el.dataset.text.includes(q); });
});
