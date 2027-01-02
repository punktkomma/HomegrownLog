'use strict';
// Rahmen: Seitenwechsel, Neuzeichnen und alle Ereignisse. Wird als letzte Datei geladen.
const SEITEN = { bericht:() => seiteBericht(), neu:seiteNeu, tagebuch:seiteTagebuch, diagramme:seiteDiagramme, pflanzen:() => seitePflanzen(), stamm:seiteStamm, sorten:() => seiteSorten(), saatgut:() => seiteSaatgut(), etiketten:() => seiteEtiketten(), sicherung:() => seiteSicherung() };
const seite = () => { const s = location.hash.slice(1).split('/')[0]; return SEITEN[s] ? s : 'tagebuch'; };
let gezeichnet = '', ungespeichert = false;
function zeige() {
  gezeichnet = heute();
  ansichtMerken();
  designAnwenden();
  const y = scrollY;
  let inhalt;
  try { inhalt = SEITEN[seite()](); }
  catch (e) {
    console.error(e);
    inhalt = `<h1>Fehler</h1><p class="karte">Diese Seite konnte nicht angezeigt werden (${esc(e.message)}). Prüfe unter <a href="#stamm">Mehr</a> die Daten oder geh zurück zum <a href="#tagebuch">Tagebuch</a>.</p>`;
  }
  $('#app').innerHTML = (versionAbweichung() ? `<p class="karte hinweis keindruck">Die Programmdateien sind Version ${esc(FRONT_VERSION)}, der Server läuft aber noch mit ${esc(VERSION)}. Bitte den Server beenden und neu starten.</p>` : '') + (D.beispiel ? '<p class="karte leise keindruck">Das sind Beispieldaten. Unter „Mehr“ kannst du leer starten.</p>' : '') + inhalt;
  ungespeichert = false;
  document.body.dataset.seite = seite();
  const navSeite = ['saatgut', 'etiketten'].includes(seite()) ? 'sorten' : seite() === 'sicherung' ? 'stamm' : seite();
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('aktiv', a.hash === '#' + navSeite));
  if (seite() === 'neu') proLiterZeigen();
  if (seite() === 'stamm') fotoPruefen();
  if (seite() === 'sicherung') sicherungenPruefen();
  const n = faelligAnzahl(), z = $('#zaehler'); z.hidden = !n; z.textContent = n;
  scrollTo(0, y);
}
addEventListener('hashchange', () => { if (hashSperre()) return; offen.delete('p-stamm'); offen.delete('p-ernte'); offen.delete('s-stamm'); offen.delete('g-stamm'); zeige(); scrollTo(0, 0); const ap = $('#app'); ap.classList.remove('wechsel'); void ap.offsetWidth; ap.classList.add('wechsel'); });

$('#app').addEventListener('input', ev => {
  if (ev.target.getAttribute?.('aria-invalid')) { ev.target.removeAttribute('aria-invalid'); document.querySelectorAll('#app .feldfehler').forEach(x => x.remove()); }
  const t = ev.target, d = t.dataset;
  ungespeichert = true;
  if (!form || seite() !== 'neu') return;
  if (t.id !== 'foto') form.geaendert = true;
  if (d.f) form[d.f] = t.value;
  if (d.a) form.ansatz[d.a] = t.value;
  if (d.wv) (form.wieder ||= { text:'', tage:2 })[d.wv] = t.value;
  if (d.w) form.werte[d.w] = t.value;
  if (d.pp) (form.proPflanze[d.pp] ||= {})[d.k] = t.value;
  if (d.menge) setzePosten(d.menge, 'menge', t.value);
  if (d.prozent) setzePosten(d.prozent, 'prozent', t.value);
  if (d.menge || d.a === 'liter') proLiterZeigen();
});

// Enter in einem Eingabefeld des Formulars speichert den Eintrag (nicht in Notizfeld, Vorlagenname, Dateiauswahl)
$('#app').addEventListener('keydown', ev => {
  const t = ev.target;
  if (ev.key !== 'Enter' || seite() !== 'neu' || ev.isComposing || !t.matches('input:not([type=file]):not([type=checkbox]):not([type=radio]):not(#vorlagenname):not([data-fotoname]):not([data-wv=text])')) return;
  ev.preventDefault(); eintragSpeichern();
});
$('#app').addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.f === 'status' && form) { form.status = t.value; if (t.value === 'geloest') form.geloestAm ||= heute(); zeige(); if (t.value === 'geloest') $('#loesung')?.focus(); }
  if (t.dataset.f === 'datum') pflanzenTageZeigen(); // nur die Tage in den Pflanzen-Knöpfen ändern, die Seite bleibt stehen
  if (t.id === 'fotopflanze') fotoZu = t.value;
  if (t.dataset.fotozu !== undefined && form?.fotos[Number(t.dataset.fotozu)]) { form.fotos[Number(t.dataset.fotozu)].pflanzeId = t.value; form.geaendert = true; }
  if (t.dataset.fotoname !== undefined && form?.fotos[Number(t.dataset.fotoname)]) { form.fotos[Number(t.dataset.fotoname)].original = t.value.trim().slice(0, 200); form.geaendert = true; }
  if (t.id === 'durchgang') { durchgang = t.value; zeige(); }
  if (t.id === 'foto') {
    const ziel = form, pflanzeId = $('#fotopflanze').value, dateien = [...t.files], ergebnis = Array(dateien.length).fill(null);
    t.value = '';
    ziel.geaendert = true;
    let fertig = 0, naechste = 0;
    melde(`Lade Foto 0 von ${dateien.length} …`);
    // Drei Fotos gleichzeitig verkleinern und hochladen, die Reihenfolge der Auswahl bleibt erhalten
    await Promise.all(Array.from({ length: Math.min(3, dateien.length) }, async () => {
      while (naechste < dateien.length) {
        const i = naechste++;
        try { ergebnis[i] = await fotoHochladen(dateien[i]); } catch { /* wird unten gezählt */ }
        melde(`Lade Foto ${++fertig} von ${dateien.length} …`);
      }
    }));
    const ok = ergebnis.filter(Boolean);
    for (const r of ok) ziel.fotos.push({ datei: r.datei, pflanzeId, original: r.original });
    const fehler = dateien.length - ok.length;
    melde(fehler ? `${fehler} von ${dateien.length} Fotos konnten nicht geladen werden (Format?). ${ok.length ? 'Die anderen sind geladen, noch speichern!' : ''}` : `${ok.length} ${ok.length === 1 ? 'Foto' : 'Fotos'} geladen. Noch speichern!`);
    if (seite() === 'neu' && form === ziel) zeige();
  }
});

$('#app').addEventListener('click', async ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('bildweg' in d) return;
  if (d.schnell) return schnellStart(d.schnell);
  if (await pflanzenKlick(d)) return;
  if (await sortenKlick(d)) return;
  if (await saatgutKlick(d)) return;
  if (await aufgabeKlick(d)) return;
  if (await exportKlick(b)) return;
  if (await datenKlick(b)) return;
  if (etikettKlick(d)) return;
  if (fotosKlick(d)) return;
  if (tabelleKlick(d)) return;
  if (d.stammweg) return stammLoeschen(d.aus, d.stammweg);
  if (d.einblenden) { if (await speichern(() => delete finde('produkte', d.einblenden).archiviert)) zeige(); return; }
  if (form && seite() === 'neu' && (d.pflanze || d.typ || d.text || d.fotoweg || d.vorlage || b.id === 'letztes')) form.geaendert = true;
  if (d.verlauf) { verlaufReiter = d.verlauf; return zeige(); }
  if (d.sprung) { document.getElementById(d.sprung)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; }
  if ('filterweg' in d) { filterPflanze = ''; filterTyp = ''; zeige(); }
  else if (d.filter) { filterPflanze = filterPflanze === d.filter ? '' : d.filter; zeige(); }
  else if (d.gruppe !== undefined) { filterTyp = d.gruppe; zeige(); }
  else if ('mehr' in d) { tagebuchMax += 150; zeige(); }
  else if (d.woche) {
    if (!$('#w' + d.woche)) { tagebuchMax = Infinity; zeige(); } // Woche liegt noch außerhalb des gezeichneten Teils
    $('#w' + d.woche)?.scrollIntoView({ block:'start' });
  }
  else if (d.pflanze) { const l = form.pflanzenIds; form.pflanzenIds = l.includes(d.pflanze) ? l.filter(x => x !== d.pflanze) : [...l, d.pflanze]; zeige(); }
  else if (d.typ) { form.typ = d.typ; zeige(); }
  else if (d.text) { form.notiz = [form.notiz, d.text].filter(Boolean).join(', '); zeige(); }
  else if (d.fotoweg) { form.fotos.splice(Number(d.fotoweg), 1); zeige(); }
  else if ('fotoreihum' in d) {
    const ids = form.pflanzenIds.filter(id => finde('pflanzen', id));
    form.fotos.forEach((f, i) => { f.pflanzeId = ids[i % ids.length]; }); form.geaendert = true; zeige();
  }
  else if (d.bearbeiten) {
    form = structuredClone(finde('ereignisse', d.bearbeiten));
    form.ansatz ||= { liter:'', ec:'', ph:'', ecWasser:'', grund:'', posten:[] };
    location.hash = 'neu';
  }
  else if (d.problemgeloest) {
    form = structuredClone(finde('ereignisse', d.problemgeloest));
    form.ansatz ||= { liter:'', ec:'', ph:'', ecWasser:'', grund:'', posten:[] };
    Object.assign(form, { status:'geloest', geloestAm: heute(), geaendert: true });
    location.hash = 'neu';
    setTimeout(() => $('#loesung')?.focus(), 50);
  }
  else if (d.problemoffen) { if (await speichern(() => Object.assign(finde('ereignisse', d.problemoffen), { status:'offen', geloestAm:'', loesung:'' }))) zeige(); }
  else if (d.loeschen) { if (await mitRueckgaengig('Eintrag gelöscht.', () => D.ereignisse = D.ereignisse.filter(e => e.id !== d.loeschen))) { if (form?.id === d.loeschen) form = null; zeige(); } }
  else if (b.id === 'letztes') {
    const alt = sortiert().find(e => e.typ === 'ansatz' && e.id !== form.id);
    if (!alt) return melde('Noch kein Ansatz vorhanden.');
    rezeptAnwenden(alt.ansatz, `Rezept vom ${datumDe(alt.datum)}`);
  }
  else if (d.vorlage) rezeptAnwenden(finde('rezepte', d.vorlage), `Vorlage „${finde('rezepte', d.vorlage).name}“`);
  else if (b.id === 'alsvorlage') vorlageSpeichern();
  else if (b.id === 'sichern') { b.disabled = true; await eintragSpeichern(); b.disabled = false; }
  else if (b.id === 'abbrechen') { form = null; zeige(); }
});

$('#app').addEventListener('toggle', ev => {
  const k = ev.target.dataset?.liste || ev.target.dataset?.merk;
  if (k === 'wochenleiste') wochenWahl = ev.target.open;
  else if (k) ev.target.open ? offen.add(k) : offen.delete(k);
}, true);

$('#app').addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target, w = Object.fromEntries(new FormData(f)), id = f.dataset.id || neueId();
  if (f.dataset.sendet) return; // Doppeltippen legt sonst alles zweimal an
  f.dataset.sendet = '1';
  let ok;
  try {
  if (f.dataset.form === 'regel') ok = await regelSpeichern(id, w);
  else if (f.dataset.form === 'aufgabe') ok = await aufgabeSpeichern(w);
  else if (f.dataset.form === 'stamm') {
    const liste = f.dataset.liste;
    if (liste === 'produkte') w.prozent = 'prozent' in w;
    ok = await speichern(() => {
      const x = finde(liste, id); x ? Object.assign(x, w) : D[liste].push({ id, ...w });
    });
  }
  else if (f.dataset.form === 'saatgut') ok = await saatgutSpeichern(id, w);
  else if (f.dataset.form === 'entnahme') ok = await entnahmeSpeichern(id, w);
  else if (f.dataset.form === 'sorte') ok = await sorteSpeichern(id, w);
  else if (f.dataset.form === 'design') ok = await designSpeichern(w);
  else if (f.dataset.form === 'pflanze') ok = await pflanzeSpeichern(id, w);
  else if (f.dataset.form === 'ernte') ok = await ernteSpeichern(id, w);
  else if (f.dataset.form === 'lebenszyklus') ok = await lebenszyklusSpeichern(id, w);
  else if (f.dataset.form === 'ziele') ok = await zieleSpeichern(w);
  else if (f.dataset.form === 'funktionen') ok = await speichern(() => { D.einstellungen.photo = w.photo === 'on'; D.einstellungen.etiketten = w.etiketten === 'on'; });
  } catch (e) { console.error(e); melde('Nicht gespeichert: ' + e.message); }
  finally { delete f.dataset.sendet; }
  if (ok) zeige();
});

// Beim Zurückkehren zum Tab den Stand vom anderen Gerät holen
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !D) return;
  await speicherKette; // laufende Speichervorgänge zuerst abschließen
  const alt = D.rev;
  await laden().catch(() => {});
  // Nie neu zeichnen, solange Eingaben offen sind
  if ((D.rev !== alt || gezeichnet !== heute()) && !ungespeichert) zeige();
});

addEventListener('DOMContentLoaded', () => laden().then(zeige).catch(() => {
  $('#app').innerHTML = `<h1>Keine Verbindung</h1><div class="karte"><p>GrownLog kann die Daten nicht laden. Meist läuft der Server nicht oder das Gerät ist nicht im selben Netz.</p>
    <p class="leise">Prüfe, ob <code>node server.js</code> läuft (oder der Docker-Container), und probiere es dann nochmal. Deine Daten sind davon nicht betroffen.</p>
    <p><button class="haupt" id="nochmal">Erneut versuchen</button></p></div>`;
  $('#nochmal').onclick = () => location.reload();
}));
