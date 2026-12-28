'use strict';
// Eigene Seite „Sicherung“: Stände ansehen, jetzt sichern, wiederherstellen, aufräumen

function seiteSicherung() {
  return `<p><a class="zurueck" href="#stamm">‹ Mehr</a></p><h1>Sicherung</h1><div id="sicherungen"><p class="leise">Lade Sicherungen …</p></div>
  <h2>Aus einer Datei wiederherstellen</h2><div class="karte">
    <label>ZIP mit Daten und Fotos (ersetzt alles, fehlende Fotos werden ergänzt)<input type="file" id="importzip" accept=".zip,application/zip"></label>
    <label>Nur Daten aus einer JSON-Datei (ersetzt alles)<input type="file" id="import" accept=".json,application/json"></label>
    <p class="leise">Vor jeder Wiederherstellung legt GrownLog den jetzigen Stand als Sicherung ab.</p></div>`;
}
const STUFEN = [
  ['manuell', 'Von dir angelegt', true], ['taeglich', 'Täglich', true], ['woechentlich', 'Wöchentlich', false], ['monatlich', 'Monatlich', false], ['vorher', 'Vor einer Wiederherstellung', false],
];
async function sicherungenPruefen() {
  const feld = $('#sicherungen');
  if (!feld) return;
  try {
    const { liste, bytes, regeln, defekt = [] } = await fetch('/api/sicherungen').then(r => r.ok ? r.json() : Promise.reject());
    const zeit = s => new Date(s).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    const groesse = b => b >= 1048576 ? `${fmt(b / 1048576, 1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
    const stand = x => /^daten-/.test(x.name) ? `${datumDe(x.name.slice(6, 16))} (Stand morgens)` : zeit(x.geaendert);
    const zeile = x => `<tr><td>${esc(stand(x))}</td><td class="zahl">${groesse(x.bytes)}</td><td class="zahl">${x.pflanzen ?? '–'}</td><td class="zahl">${x.ereignisse ?? '–'}</td>
      <td class="aktion"><button class="klein" data-zurueckspielen="${esc(x.name)}" ${x.pflanzen === null ? 'disabled' : ''} aria-label="Stand ${esc(stand(x))} wiederherstellen">Wiederherstellen</button>
      ${x.stufe === 'manuell' || x.stufe === 'vorher' ? `<button class="klein" data-loeschesicherung="${esc(x.name)}" aria-label="Stand ${esc(stand(x))} löschen">Löschen</button>` : ''}</td></tr>`;
    const gruppe = ([k, titel, offen]) => {
      const l = liste.filter(x => x.stufe === k);
      if (!l.length) return '';
      const tab = `<div class="tabwrap" tabindex="0"><table class="tagebuchtabelle"><thead><tr><th>Stand</th><th class="zahl">Größe</th><th class="zahl">Pflanzen</th><th class="zahl">Einträge</th><th class="aktion"><span class="nursr">Aktion</span></th></tr></thead><tbody>${l.map(zeile).join('')}</tbody></table></div>`;
      return `<details class="gruppe" ${offen ? 'open' : ''}><summary>${titel} <span class="leise">${l.length}</span></summary>${tab}</details>`;
    };
    const neueste = liste.find(x => x.stufe !== 'vorher');
    feld.innerHTML = (defekt.length ? `<div class="karte hinweis" role="alert"><strong>Beim Start war die Datendatei defekt.</strong><p>GrownLog hat den letzten gültigen Stand aus den Sicherungen zurückgespielt. Die defekte Datei liegt im Datenordner als <code>${esc(defekt[defekt.length - 1])}</code>. Prüfe, ob dir Änderungen der letzten Tage fehlen.</p></div>` : '') + `<div class="karte sicherstatus"><dl class="kennzahlen"><div><dt>Sicherungen</dt><dd>${liste.length}</dd></div><div><dt>Speicher</dt><dd>${groesse(bytes)}</dd></div><div><dt>Letzte</dt><dd class="sub">${neueste ? esc(stand(neueste)) : 'keine'}</dd></div></dl>
      <div class="exporte"><button class="haupt" data-jetztsichern>Jetzt sichern<small>Stand der Daten als Datei ablegen</small></button>
        <a class="knopf" href="/api/backup" download>ZIP herunterladen<small>Daten und alle Fotos</small></a>
        <button id="json">JSON herunterladen<small>nur Daten, ohne Fotos</small></button></div></div>
      <h2>Stände</h2>${liste.length ? STUFEN.map(gruppe).join('') : '<p class="karte">Noch keine Sicherungen. Die erste entsteht automatisch bei der nächsten Änderung.</p>'}
      <div class="karte"><strong>Aufbewahrung</strong>
        <p class="leise">Bei Änderungen legt GrownLog pro Tag einen Stand ab (den Zustand vom Morgen). Behalten werden die letzten ${regeln.taeglich} Tage täglich, danach ${regeln.woechentlich} Wochen lang einer pro Woche und ${regeln.monatlich} Monate lang einer pro Monat. Von dir angelegte Sicherungen: die letzten ${regeln.manuell}. Stände vor einer Wiederherstellung: die letzten ${regeln.vorher}. Alles darüber hinaus wird automatisch gelöscht, ebenso das Älteste, wenn die Sicherungen zusammen über ${regeln.maxMb} MB wachsen. Fotos sind nicht Teil dieser Stände, sie stecken im ZIP.</p>
        <button class="klein" data-aufraeumen>Jetzt aufräumen</button></div>`;
  } catch { feld.textContent = 'Sicherungen konnten nicht geladen werden.'; }
}
