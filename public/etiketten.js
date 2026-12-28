// Addon „Etiketten“: druckbare Saatgut-Etiketten mit QR-Code. Aktivierung unter Mehr.
const etiketteAn = () => !!D.einstellungen?.etiketten;
const ETIKETT_GROESSEN = { klein: ['Klein 50 × 25 mm', 50, 25, 21, 13], mittel: ['Mittel 70 × 35 mm', 70, 35, 29, 18], gross: ['Groß 90 × 45 mm', 90, 45, 37, 24] };
const etikett = { ids: null, groesse: 'mittel', offen: false, kopien: {}, qr: true };
const monatJahr = c => { const m = /^(\d{4})-(\d{2})/.exec(c?.datum || ''); return m ? `${m[2]}/${m[1]}` : ''; };
const etikettAnzahl = id => Math.min(99, Math.max(1, Math.floor(Number(etikett.kopien[id])) || 1));

const etikettAuswahl = () => (etikett.ids || D.chargen.filter(c => bestand(c) === '' || bestand(c) > 0).map(c => c.id)).filter(id => finde('chargen', id));
const etikettLink = c => `${location.origin}/#saatgut/${encodeURIComponent(c.id)}`;
function etikettKarte(c) {
  const s = finde('sorten', c.sorteId), eltern = elternText(c, s), gen = generationVon(c), datum = monatJahr(c);
  const zeilen = [eltern, c.chargennr && `Charge ${c.chargennr}`, c.lagerort].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('');
  const kopf = gen || datum ? `<span class="et-kopf">${gen ? `<strong class="et-gen">${esc(gen)}</strong>` : ''}${datum ? `<span class="et-datum">${esc(datum)}</span>` : ''}</span>` : '';
  return `<div class="etikett"><div class="et-text"><b>${esc(s?.name || saatgutName(c))}</b>${kopf}${zeilen}</div>${etikett.qr ? qrSvg(etikettLink(c)) || '' : ''}</div>`;
}
function seiteEtiketten() {
  const offenDom = document.querySelector('.etiketten details'); if (offenDom) etikett.offen = offenDom.open; // Zustand direkt lesen, das toggle-Ereignis kommt sonst evtl. nach dem Neuzeichnen
  if (!etiketteAn()) return `<a class="zurueck" href="#stamm">Mehr</a><h1>Etiketten</h1><p class="karte">Das Addon ist ausgeschaltet. Aktiviere es unter <a href="#stamm">Mehr → Erweiterungen</a>.</p>`;
  const vorgabe = location.hash.split('/')[1];
  if (vorgabe && finde('chargen', vorgabe)) { etikett.ids = [vorgabe]; location.replace('#etiketten'); }
  const ids = etikettAuswahl(), [, breite, hoehe, qr, gp] = ETIKETT_GROESSEN[etikett.groesse], gesamt = ids.reduce((s, id) => s + etikettAnzahl(id), 0);
  const lokal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const liste = [...D.chargen].sort((a, b) => saatgutName(a).localeCompare(saatgutName(b), 'de'));
  return `<div class="etiketten">
    <div class="leiste"><a class="zurueck" href="#saatgut">Saatgut</a><h1>Etiketten</h1>
      <div class="chips reihe segment">${Object.entries(ETIKETT_GROESSEN).map(([k, [l]]) => `<button data-egroesse="${k}" class="${etikett.groesse === k ? 'an' : ''}">${l}</button>`).join('')}</div>
      <label class="haken-zeile"><input type="checkbox" data-eqr ${etikett.qr ? 'checked' : ''}> QR-Code auf dem Etikett</label>
      ${lokal && etikett.qr ? '<p class="leise">Du nutzt gerade „localhost“. Öffne GrownLog über die Adresse, die auch dein Handy nutzt (zum Beispiel http://192.168.1.20:3470), sonst führen die QR-Codes nur auf diesem Rechner zum Ziel.</p>' : ''}
      <details class="karte" ${etikett.offen || !ids.length ? 'open' : ''}><summary>Saatgut auswählen (${ids.length} von ${liste.length}, ${gesamt} ${gesamt === 1 ? 'Etikett' : 'Etiketten'})</summary>
        <p class="leise">Die Zahl rechts bestimmt, wie oft das Etikett gedruckt wird (1 bis 99). Mehrere Etiketten brauchst du zum Beispiel für Beutel, Dose und Töpfe.</p>
        <p><button data-eauswahl="vorrat">Alle vorrätigen</button> <button data-eauswahl="alle">Alle</button> <button data-eauswahl="keine">Keine</button></p>
        ${liste.map(c => `<label class="haken-zeile"><input type="checkbox" data-etikett="${esc(c.id)}" ${ids.includes(c.id) ? 'checked' : ''}> ${esc(saatgutName(c))} <span class="leise">${esc(bestandText(c))}</span> <input type="number" class="ekopien" min="1" max="99" step="1" value="${etikettAnzahl(c.id)}" data-ekopien="${esc(c.id)}" aria-label="Anzahl Etiketten für ${esc(saatgutName(c))}"></label>`).join('') || '<p class="leise">Noch kein Saatgut angelegt.</p>'}
      </details>
      <p><button class="haupt" id="drucken" ${gesamt ? '' : 'disabled'}>Drucken oder als PDF speichern</button></p></div>
    <div class="etikettenbogen" style="--ew:${breite}mm;--eh:${hoehe}mm;--eq:${qr}mm;--eg:${gp}pt">${ids.map(id => etikettKarte(finde('chargen', id)).repeat(etikettAnzahl(id))).join('')}</div>
    <style media="print">@page { margin:8mm; }</style></div>`;
}
function etikettKlick(d) {
  if (d.egroesse) { etikett.groesse = d.egroesse; zeige(); return true; }
  if (d.eauswahl) { etikett.ids = d.eauswahl === 'keine' ? [] : D.chargen.filter(c => d.eauswahl === 'alle' || bestand(c) === '' || bestand(c) > 0).map(c => c.id); zeige(); return true; }
}
document.addEventListener('toggle', ev => { if (ev.target.matches?.('.etiketten details')) etikett.offen = ev.target.open; }, true);
document.addEventListener('change', ev => {
  if (ev.target.dataset?.eqr !== undefined) { etikett.qr = ev.target.checked; zeige(); return; }
  const kid = ev.target.dataset?.ekopien;
  if (kid !== undefined) { etikett.kopien[kid] = Math.min(99, Math.max(1, Math.floor(Number(ev.target.value)) || 1)); zeige(); return; }
  const id = ev.target.dataset?.etikett; if (id === undefined) return;
  const l = etikettAuswahl(); etikett.ids = ev.target.checked ? [...l, id] : l.filter(x => x !== id); zeige();
});
