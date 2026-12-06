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
    ${fotoListe.length ? `<p class="leise">${fotoListe.length} Fotos. Antippen für die Großansicht, dort startet „Abspielen“ den Zeitraffer.</p>` : '<p class="karte">Noch keine Fotos in dieser Auswahl. Hänge Fotos beim Eintrag an.</p>'}
    ${[...wochen].map(([w, l]) => `<h2>Woche ${w}</h2><div class="fotoraster">${l.map(([f, i]) => `<button data-foto="${i}"><img loading="lazy" src="/fotos/${esc(f.datei)}" alt=""><small>${esc(finde('pflanzen', f.pflanzeId)?.name || 'Übersicht')}, ${datumZahl(f.datum).slice(0, 5)}</small></button>`).join('')}</div>`).join('')}`;
}

const lb = document.createElement('dialog');
lb.id = 'lightbox';
lb.innerHTML = '<img alt=""><p></p><div class="lbleiste"><button data-lb="-1">Zurück</button><button data-lb="play">Abspielen</button><button data-lb="1">Weiter</button><button data-lb="x">Schließen</button></div>';
document.body.append(lb);
let lbIndex = 0, lbTimer = null;
function lbStopp() { clearInterval(lbTimer); lbTimer = null; lb.querySelector('[data-lb=play]').textContent = 'Abspielen'; }
function lbZeige(i) {
  if (!fotoListe.length) return;
  lbIndex = (i + fotoListe.length) % fotoListe.length;
  const f = fotoListe[lbIndex], p = finde('pflanzen', f.pflanzeId), bezug = p || aeltestePflanze(D.pflanzen.filter(x => x.durchgang === durchgang));
  lb.querySelector('img').src = '/fotos/' + f.datei;
  lb.querySelector('p').textContent = `${p?.name || 'Übersicht'}, ${datumDe(f.datum)}${bezug && tagVon(bezug, f.datum) > 0 ? `, Tag ${tagVon(bezug, f.datum)}` : ''} (${lbIndex + 1} von ${fotoListe.length})`;
}
lb.addEventListener('click', ev => {
  if (ev.target === lb) return lb.close();
  const k = ev.target.dataset?.lb;
  if (k === 'x') lb.close();
  else if (k === 'play') { if (lbTimer) lbStopp(); else { lb.querySelector('[data-lb=play]').textContent = 'Stopp'; lbTimer = setInterval(() => lbZeige(lbIndex + 1), 900); } }
  else if (k) { lbStopp(); lbZeige(lbIndex + Number(k)); }
});
lb.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') { lbStopp(); lbZeige(lbIndex - 1); } if (ev.key === 'ArrowRight') { lbStopp(); lbZeige(lbIndex + 1); } });
lb.addEventListener('close', lbStopp);
function fotosKlick(d) {
  if (d.fotofilter !== undefined) { fotoFilter = d.fotofilter; zeige(); }
  else if (d.foto !== undefined) { lbZeige(Number(d.foto)); lb.showModal(); }
  else return false;
  return true;
}
