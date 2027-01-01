'use strict';
// Mehr: Stammdaten und Einstellungen
const STAMM = {
  schraenke: ['Schränke', [['name','Name'], ['licht','Licht'], ['watt','Leistung Licht (Watt)']]],
  produkte: ['Produkte', [['name','Name'], ['einheit','Einheit'], ['prozent','Konzentration in % erfassen','haken']]],
  rezepte: ['Rezeptvorlagen', [['name','Name']]],
};
function stammZeile(liste, x) {
  const felder = STAMM[liste][1].map(([k, l, art]) => {
    if (art === 'sorte') return `<label>${l}<select name="${k}">${optionen(D.sorten, x[k], s => s.name)}</select></label>`;
    if (art === 'pflanze') return `<label>${l}<select name="${k}">${optionen(D.pflanzen, x[k], p => `${p.name} (${p.durchgang})`)}</select></label>`;
    if (art === 'haken') return `<label>${l}<br><input type="checkbox" name="${k}" ${x[k] ? 'checked' : ''}></label>`;
    return feld(l, `name="${k}" ${k === 'name' ? 'required' : ''}`, x[k] ?? '');
  }).join('');
  return `<form data-form="stamm" data-liste="${liste}" data-id="${esc(x.id || '')}" class="karte"><div class="raster">${felder}</div>${x.archiviert ? '<p class="leise">Ausgeblendet: erscheint nicht mehr bei neuen Einträgen.</p>' : ''}<div class="formaktionen"><button class="haupt">${x.id ? 'Speichern' : 'Anlegen'}</button>${x.archiviert ? `<button type="button" data-einblenden="${esc(x.id)}">Wieder einblenden</button>` : ''}${x.id ? `<button type="button" data-stammweg="${esc(x.id)}" data-aus="${liste}">Löschen</button>` : ''}</div></form>`;
}
// „Mehr“ in Abschnitte gegliedert, oben eine Sprungleiste. Sprungziele laufen über Knöpfe, weil „#…“ die Seite wechseln würde.
const MEHR_ABSCHNITTE = [['m-aussehen', 'Aussehen'], ['m-funktionen', 'Erweiterungen'], ['m-stamm', 'Stammdaten'], ['m-export', 'Export'], ['m-sicherung', 'Sicherung und Prüfung'], ['m-loeschen', 'Daten löschen']];
function seiteStamm() {
  const ex = seiteExport();
  const abschnitt = (id, inhalt) => `<section id="${id}" class="mehrabschnitt">${inhalt}</section>`;
  const stamm = Object.entries(STAMM).map(([k, [titel]]) =>
    `<details data-liste="${k}" ${offen.has(k) ? 'open' : ''}><summary><h3>${titel}</h3></summary>${D[k].map(x => stammZeile(k, x)).join('') || '<p class="leise">Noch keine. Vorlagen entstehen im Formular „Eintrag“ beim Ansatz.</p>'}${k === 'rezepte' ? '' : `<p class="leise">Neu:</p>${stammZeile(k, {})}`}</details>`).join('');
  return `<h1>Mehr</h1>
  <div class="sprungleiste chips reihe" role="group" aria-label="Zu Abschnitt springen">${MEHR_ABSCHNITTE.map(([id, t]) => `<button data-sprung="${id}">${t}</button>`).join('')}</div>
  ${abschnitt('m-aussehen', designBlock())}
  ${abschnitt('m-funktionen', funktionenBlock())}
  ${abschnitt('m-stamm', `<h2>Stammdaten</h2>${stamm}`)}
  ${abschnitt('m-export', `<h2>Export und Bericht</h2>${ex.export}`)}
  ${abschnitt('m-sicherung', `<h2>Sicherung und Prüfung</h2>${ex.sicherung}`)}
  ${abschnitt('m-loeschen', `<h2>Daten löschen</h2>${ex.loeschen}`)}`;
}
