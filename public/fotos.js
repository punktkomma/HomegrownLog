'use strict';
// Fotogalerie pro Durchgang mit Großansicht und Abspielen als Zeitraffer
let fotoFilter = '', fotoListe = [];
const fotosImDurchgang = ps => {
  const ids = new Set(ps.map(p => p.id));
  return sortiert().reverse().filter(e => e.pflanzenIds.some(id => ids.has(id))).flatMap(e => e.fotos.map(f => ({ datei: f.datei, datum: e.datum, pflanzeId: f.pflanzeId || (e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : '') })));
};
function seiteFotos(alle) {
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  if (!ps.some(p => p.id === fotoFilter)) fotoFilter = '';
  const bezug = aeltestePflanze(ps);
  fotoListe = fotosImDurchgang(ps).filter(f => !fotoFilter || f.pflanzeId === fotoFilter);
  const wochen = new Map();
  fotoListe.forEach((f, i) => { const w = bezug ? Math.max(1, Math.ceil(tagVon(bezug, f.datum) / 7)) : 0; if (!wochen.has(w)) wochen.set(w, []); wochen.get(w).push([f, i]); });
  return `<label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
    <div class="chips reihe" style="margin:12px 0">${[['', 'Alle'], ...ps.map(p => [p.id, p.name])].map(([id, n]) => `<button data-fotofilter="${esc(id)}" class="${fotoFilter === id ? 'an' : ''}">${esc(n)}</button>`).join('')}</div>
    ${fotoListe.length ? `<p class="leise">${fotoListe.length} Fotos. Antippen für die Großansicht. Dort blätterst du mit Zurück und Weiter (Pfeiltasten oder Wischen), „Abspielen“ startet den Zeitraffer.</p>` : '<p class="karte">Noch keine Fotos in dieser Auswahl. Hänge Fotos beim Eintrag an.</p>'}
    ${[...wochen].map(([w, l]) => `<h2>Woche ${w}</h2><div class="fotoraster">${l.map(([f, i]) => `<button data-foto="${i}"><img loading="lazy" src="/fotos/${esc(f.datei)}" alt=""><small>${esc(finde('pflanzen', f.pflanzeId)?.name || 'Übersicht')}, ${datumZahl(f.datum).slice(0, 5)}</small></button>`).join('')}</div>`).join('')}`;
}

const lb = document.createElement('dialog');
lb.id = 'lightbox';
lb.innerHTML = '<img alt=""><p></p><div class="lbleiste"><div class="lbnav"><button data-lb="-1" aria-label="Vorheriges Foto">‹ Zurück</button><button data-lb="1" aria-label="Nächstes Foto">Weiter ›</button></div><div class="lbweitere"><button data-lb="play">Abspielen</button><label class="lbtempo">Tempo <select data-lbtempo aria-label="Tempo des Zeitraffers"><option value="2000">langsam</option><option value="900" selected>normal</option><option value="400">schnell</option></select></label><button data-lb="x">Schließen</button></div></div>';
document.body.append(lb);
let lbIndex = 0, lbTimer = null, lbTempo = 900;
function lbStopp() { clearInterval(lbTimer); lbTimer = null; lb.querySelector('[data-lb=play]').textContent = 'Abspielen'; }
function lbZeige(i) {
  if (!fotoListe.length) return;
  lbIndex = (i + fotoListe.length) % fotoListe.length;
  const f = fotoListe[lbIndex], p = finde('pflanzen', f.pflanzeId), bezug = p || aeltestePflanze(D.pflanzen.filter(x => x.durchgang === durchgang));
  lb.querySelector('img').src = '/fotos/' + f.datei;
  for (const n of [1, -1, 2]) new Image().src = '/fotos/' + fotoListe[(lbIndex + n + fotoListe.length) % fotoListe.length].datei; // Nachbarn vorladen, damit Blättern ohne Wartezeit läuft
  lb.querySelector('p').textContent = `${p?.name || 'Übersicht'}, ${datumDe(f.datum)}${bezug && tagVon(bezug, f.datum) > 0 ? `, Tag ${tagVon(bezug, f.datum)}` : ''} (${lbIndex + 1} von ${fotoListe.length})`;
}
lb.addEventListener('click', ev => {
  if (ev.target === lb) return lb.close();
  const k = ev.target.dataset?.lb;
  if (k === 'x') lb.close();
  else if (k === 'play') { if (lbTimer) lbStopp(); else { lb.querySelector('[data-lb=play]').textContent = 'Stopp'; lbTimer = setInterval(() => lbZeige(lbIndex + 1), lbTempo); } }
  else if (k) { lbStopp(); lbZeige(lbIndex + Number(k)); }
});
lb.addEventListener('change', ev => {
  if (ev.target.dataset?.lbtempo === undefined) return;
  lbTempo = Number(ev.target.value);
  if (lbTimer) { clearInterval(lbTimer); lbTimer = setInterval(() => lbZeige(lbIndex + 1), lbTempo); }
});
lb.addEventListener('keydown', ev => {
  if (ev.target.closest?.('select')) return;
  const nav = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
  if (nav) { ev.preventDefault(); lbStopp(); lbZeige(lbIndex + nav); }
  else if (ev.key === 'Home') { ev.preventDefault(); lbStopp(); lbZeige(0); }
  else if (ev.key === 'End') { ev.preventDefault(); lbStopp(); lbZeige(fotoListe.length - 1); }
  else if (ev.key === ' ' && !ev.target.closest('button')) { ev.preventDefault(); lb.querySelector('[data-lb=play]').click(); }
});
// Wischen am Handy: nach links = weiter, nach rechts = zurück
let wischX = null;
lb.addEventListener('touchstart', ev => { wischX = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
lb.addEventListener('touchend', ev => {
  if (wischX === null) return;
  const dx = ev.changedTouches[0].clientX - wischX; wischX = null;
  if (Math.abs(dx) > 50) { lbStopp(); lbZeige(lbIndex + (dx < 0 ? 1 : -1)); }
});
lb.addEventListener('close', lbStopp);
function fotosKlick(d) {
  if (d.fotofilter !== undefined) { fotoFilter = d.fotofilter; zeige(); }
  else if (d.foto !== undefined) { lbZeige(Number(d.foto)); lb.showModal(); }
  else return false;
  return true;
}
