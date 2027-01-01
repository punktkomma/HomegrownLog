'use strict';
// Oberfläche: Icons an Knöpfen und Hilfen für Tabellen am Handy.
// Icons werden nach dem Zeichnen ergänzt (MutationObserver), damit nicht jede Vorlage einzeln angefasst werden muss.
// Bekannte Aktionen nur als Icon, wenige Werkzeuge mit Icon und Text, alles andere bleibt Text.

// Icons aus Lucide (lucide.dev, ISC-Lizenz), 24 x 24, Strichstärke 2
const ICONS = {
  regler: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  stift: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/> <path d="m15 5 4 4"/>',
  papierkorb: '<path d="M10 11v6"/> <path d="M14 11v6"/> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/> <path d="M3 6h18"/> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  kopieren: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/> <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  plus: '<path d="M5 12h14"/> <path d="M12 5v14"/>',
  dokument: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/> <path d="M14 2v5a1 1 0 0 0 1 1h5"/> <path d="M10 9H8"/> <path d="M16 13H8"/> <path d="M16 17H8"/>',
  drucker: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/> <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/> <rect x="6" y="14" width="12" height="8" rx="1"/>',
  zurueck: '<path d="m12 19-7-7 7-7"/> <path d="M19 12H5"/>',
  rueckwaerts: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/> <path d="M3 3v5h5"/>',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  auge: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/> <circle cx="12" cy="12" r="3"/>',
  karten: '<rect width="7" height="7" x="3" y="3" rx="1"/> <rect width="7" height="7" x="14" y="3" rx="1"/> <rect width="7" height="7" x="14" y="14" rx="1"/> <rect width="7" height="7" x="3" y="14" rx="1"/>',
  liste: '<path d="M3 5h.01"/> <path d="M3 12h.01"/> <path d="M3 19h.01"/> <path d="M8 5h13"/> <path d="M8 12h13"/> <path d="M8 19h13"/>',
  chevronL: '<path d="m15 18-6-6 6-6"/>',
  chevronR: '<path d="m9 18 6-6-6-6"/>',
  pause: '<rect x="14" y="3" width="5" height="18" rx="1"/> <rect x="5" y="3" width="5" height="18" rx="1"/>',
  schliessen: '<path d="M18 6 6 18"/> <path d="m6 6 12 12"/>',
  download: '<path d="M12 15V3"/> <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/> <path d="m7 10 5 5 5-5"/>',
  speichern: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/> <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/> <path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  runter: '<path d="m6 9 6 6 6-6"/>',
  haken: '<path d="M20 6 9 17l-5-5"/>',
};
const ikon = name => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

// Knopfsystem (gilt überall, auch für künftige Knöpfe):
//  - Höhe 42 px für alle Knöpfe, Auswahlfelder und Eingaben in einer Reihe. 32 px nur für Zeilenaktionen in Tabellen und Karten.
//  - Haupt (Akzentfarbe): die eine Speichern- oder Anlegen-Aktion eines Formulars. Immer Text: „Speichern“ für Bestehendes, „Anlegen“ für Neues.
//  - „Speichern“ ist erst aktiv, wenn im Formular etwas geändert wurde.
//  - Bekannte Aktionen (Bearbeiten, Löschen, Umbenennen, Speichern in Listenzeilen, Wiederherstellen, Kopieren …): nur Icon mit Tooltip. Der Text bleibt für Screenreader.
//  - Löschen und Entfernen mit Text sind rot umrandet (gefahr). Wenige Werkzeuge haben Icon und Text.
//  - Alles andere bleibt Text.
// [Auswahl, Icon, Art ('nur' oder 'mit'), Text muss passen]. Die erste passende Regel gilt.
const IKON_REGELN = [
  ['[data-bearbeiten]', 'stift', 'nur'], ['[data-loeschen]', 'papierkorb', 'nur'], ['[data-eintragam]', 'plus', 'nur'],
  ['[data-stammweg], [data-regelweg], [data-loeschesicherung], [data-fotoweg], [data-aufgabeweg], [data-entnahmeweg]', 'papierkorb', 'nur'],
  ['[data-erledigt], [data-quittieren], .probleme [data-problemgeloest]', 'haken', 'nur'],
  ['.problemaktion [data-problemgeloest]', 'haken', 'mit'],
  ['[data-problemoffen]', 'zurueck', 'mit'],
  ['[data-zurueckspielen]', 'rueckwaerts', 'nur'], ['[data-einblenden]', 'auge', 'nur'],
  ['[data-ansicht=karten]', 'karten', 'nur'], ['[data-ansicht=tabelle]', 'liste', 'nur'],
  ['#app button', 'stift', 'nur', /^Umbenennen$/],
  ['[data-eintragfuer]', 'plus', 'mit'], ['.aktionsreihe [data-pflanzenbericht]', 'dokument', 'mit'],
  ['[data-zurueck], [data-zurueckpflanze]', 'zurueck', 'mit'], ['#drucken', 'drucker', 'mit'],
];
const GEFAHR_TEXT = /(löschen|entfernen)$/i;
function ikonisiere(wurzel) {
  for (const b of [...(wurzel.matches?.('button:not([data-ik])') ? [wurzel] : []), ...(wurzel.querySelectorAll?.('button:not([data-ik])') || [])]) {
    b.dataset.ik = '1';
    const text = b.textContent.trim();
    const r = IKON_REGELN.find(([sel, , , re]) => b.matches(sel) && (!re || re.test(text)));
    if ((!r || !text) && !b.classList.contains('ik-nur') && GEFAHR_TEXT.test(text) && !b.closest('#lightbox')) b.classList.add('gefahr');
    if (!r || !text) continue;
    const [, name, art] = r, nur = art === 'nur';
    b.classList.add(nur ? 'ik-nur' : 'ik-btn');
    if (name === 'papierkorb') b.classList.add('ik-gefahr');
    if (nur) { b.title = b.getAttribute('aria-label') || text; b.innerHTML = `${ikon(name)}<span class="nursr">${b.innerHTML}</span>`; }
    else b.insertAdjacentHTML('afterbegin', ikon(name));
  }
}
// Tabellen, die am Handy als Karten erscheinen: jede Zelle bekommt die Spaltenüberschrift als Beschriftung (data-l)
function beschrifteTabellen(wurzel) {
  for (const t of wurzel.querySelectorAll?.('table.kartentabelle:not([data-l-fertig])') || []) {
    // Zweizeilige Köpfe (Gruppen): maßgeblich ist die letzte Zeile mit den Einzelspalten, darüber stehen nur feste Spalten (rowspan)
    const kopfzeilen = [...t.querySelectorAll('thead tr')], namen = [];
    for (const [z, tr] of kopfzeilen.entries()) {
      let i = 0;
      for (const h of tr.cells) {
        while (namen[i] !== undefined && z > 0) i++;
        if (z === 0 && h.colSpan > 1) { i += h.colSpan; continue; }
        namen[i] = h.dataset.voll || h.textContent.replace(/[↓↑]/g, '').trim(); i += h.colSpan || 1;
      }
    }
    for (const tr of t.querySelectorAll('tbody tr')) {
      let i = 0;
      for (const td of tr.cells) { if (i > 0 && !td.dataset.l && !td.classList.contains('aktion')) td.dataset.l = namen[i] || ''; i += td.colSpan || 1; }
    }
    t.dataset.lFertig = '1';
  }
}
const beobachter = new MutationObserver(liste => {
  for (const m of liste) for (const n of m.addedNodes) if (n.nodeType === 1) { ikonisiere(n); beschrifteTabellen(n); aenderungsSperre(n); }
});
beobachter.observe(document.body, { childList: true, subtree: true });
ikonisiere(document.body); beschrifteTabellen(document.body);

// Tagebuch-Tabelle am Handy: Details einer Zeile auf- und zuklappen (Zustand bleibt beim Neuzeichnen erhalten)
const offeneZeilen = new Set();
const zeileSchalten = tr => {
  tr.classList.toggle('auf');
  const auf = tr.classList.contains('auf');
  auf ? offeneZeilen.add(tr.dataset.zeile) : offeneZeilen.delete(tr.dataset.zeile);
  tr.querySelector('[data-zeilenauf]')?.setAttribute('aria-expanded', auf);
};
document.addEventListener('click', ev => {
  const tr = ev.target.closest?.('tr[data-zeile]');
  if (!tr || !tr.closest('.kartenliste')) return;
  if (ev.target.closest('[data-zeilenauf]') || (matchMedia('(max-width:640px)').matches && !ev.target.closest('button, a, input, select, label'))) zeileSchalten(tr);
});

// „Speichern“ erst bei Änderung aktiv. Gilt für alle Formulare mit einem Knopf „Speichern“ (Bestehendes bearbeiten).
// „Anlegen“ und der Eintrag-Knopf bleiben immer aktiv, damit Pflichtfeld-Hinweise erscheinen können.
const speichernKnopf = form => form.querySelector('button.haupt:not([type=button])');
function aenderungsSperre(wurzel) {
  const formen = [...(wurzel.matches?.('form[data-form]') ? [wurzel] : []), ...(wurzel.querySelectorAll?.('form[data-form]') || [])];
  for (const f of formen) {
    if (f.dataset.sperre || !f.closest('#app')) continue;
    f.dataset.sperre = '1';
    const k = speichernKnopf(f);
    if (!k || k.textContent.trim() !== 'Speichern') continue;
    k.disabled = true; k.title = 'Keine Änderungen zum Speichern';
  }
}
const aktiviere = ev => {
  const f = ev.target.closest?.('#app form[data-form]'), k = f && speichernKnopf(f);
  if (k?.disabled && f.dataset.sperre) { k.disabled = false; k.removeAttribute('title'); }
};
document.addEventListener('input', aktiviere);
document.addEventListener('change', aktiviere);
document.addEventListener('click', ev => { if (ev.target.closest?.('form[data-form] button[type=button]')) aktiviere(ev); });
aenderungsSperre(document.body);

// Ungespeicherte Änderungen: Formulare mit Eingaben werden markiert. Beim Seitenwechsel oder Schließen wird nachgefragt.
// Speichern, Anlegen und Löschen nehmen die Markierung vorher weg, damit die Rückfrage dort nicht stört.
const hatAenderungen = () => !!document.querySelector('#app form[data-form][data-geaendert]');
const markiere = ev => { const f = ev.target.closest?.('#app form[data-form]'); if (f) f.dataset.geaendert = '1'; };
document.addEventListener('input', markiere);
document.addEventListener('change', markiere);
document.addEventListener('click', ev => {
  const k = ev.target.closest?.('form[data-form] :is(button.haupt, button.gefahr, button.ik-gefahr)');
  if (k) k.closest('form').removeAttribute('data-geaendert');
  else if (ev.target.closest?.('form[data-form] button[type=button]')) markiere(ev);
}, true);
let hashAlt = location.hash, hashZurueck = false;
// Aus dem hashchange-Handler in app.js aufgerufen; true heißt: Seite nicht wechseln
function hashSperre() {
  if (hashZurueck) { hashZurueck = false; return true; }
  if (hatAenderungen() && !confirm('Ungespeicherte Änderungen verwerfen?')) { hashZurueck = true; location.hash = hashAlt.slice(1) || 'tagebuch'; return true; }
  hashAlt = location.hash; return false;
}
addEventListener('beforeunload', ev => { if (hatAenderungen()) { ev.preventDefault(); ev.returnValue = ''; } });

// Kurzer Spaltenkopf mit Erklärung. Die Erklärung erscheint bei Maus, Tastatur-Fokus und Antippen (eigene Sprechblase,
// denn die Browser-Tooltips (title) erscheinen am Handy nie und am Computer erst nach langer Wartezeit).
const kopfTip = (kurz, voll, c = 'zahl') => `<th scope="col" class="${c}" data-voll="${esc(voll)}"><abbr tabindex="0" data-tip="${esc(voll)}" aria-label="${esc(voll)}">${kurz}</abbr></th>`;
let tipEl = null, tipZiel = null, tipSeit = 0;
function tipZu() { if (tipEl) tipEl.hidden = true; tipZiel?.removeAttribute('aria-describedby'); tipZiel = null; }
function tipAuf(el) {
  if (tipZiel === el) return;
  tipZu();
  tipEl ||= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tip', role: 'tooltip', hidden: true }));
  tipEl.textContent = el.dataset.tip; tipEl.hidden = false; tipZiel = el; tipSeit = performance.now(); el.setAttribute('aria-describedby', 'tip');
  const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect();
  const x = Math.min(Math.max(8, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - 8);
  const unten = r.bottom + 8 + t.height <= innerHeight;
  tipEl.style.left = x + 'px'; tipEl.style.top = (unten ? r.bottom + 8 : Math.max(8, r.top - 8 - t.height)) + 'px';
}
const tipEl_ = ev => ev.target.closest?.('[data-tip]');
let eingabeArt = 'maus'; // maus, touch oder tastatur: am Handy kommen zusätzlich Maus- und Fokus-Ereignisse, die nicht doppelt zählen sollen
document.addEventListener('pointerdown', ev => { eingabeArt = ev.pointerType === 'touch' ? 'touch' : 'maus'; }, true);
document.addEventListener('keydown', ev => { eingabeArt = 'tastatur'; if (ev.key === 'Escape') tipZu(); }, true);
document.addEventListener('mouseover', ev => { const e = tipEl_(ev); if (e && eingabeArt !== 'touch') tipAuf(e); });
document.addEventListener('mouseout', ev => { const e = tipEl_(ev); if (e && eingabeArt !== 'touch' && !e.contains(ev.relatedTarget)) tipZu(); });
document.addEventListener('focusin', ev => { const e = tipEl_(ev); if (e && eingabeArt !== 'touch') tipAuf(e); });
document.addEventListener('focusout', ev => { if (tipEl_(ev)) tipZu(); });
document.addEventListener('click', ev => {
  const e = tipEl_(ev);
  if (!e) return tipZu();
  if (eingabeArt === 'touch' && tipZiel === e) tipZu(); else tipAuf(e);
});
addEventListener('scroll', () => { if (performance.now() - tipSeit > 400) tipZu(); }, true); addEventListener('resize', tipZu);
