'use strict';
// Fotogalerie pro Durchgang mit Großansicht und Abspielen als Zeitraffer
let fotoFilter = '', fotoListe = [], fotoSuche = '', fotoSortierung = 'alt';
let fotoQuelle = { liste: [], bezug: null };
const fotosImDurchgang = ps => {
  const ids = new Set(ps.map(p => p.id));
  return sortiert().reverse().filter(e => e.pflanzenIds.some(id => ids.has(id))).flatMap(e => e.fotos.map(f => ({ datei: f.datei, original: f.original || '', datum: e.datum, pflanzeId: f.pflanzeId || (e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : '') })));
};
// Galerie mit Suche nach Dateiname, Sortierung und Gruppierung nach Woche. Wird in Verlauf → Fotos und auf der Pflanzenseite benutzt.
function fotoGalerie(liste, bezug, einzeln = false) {
  fotoQuelle = { einzeln, liste: liste.map(x => ({ ...x, original: x.original || '' })).sort((a, b) => a.datum.localeCompare(b.datum)), bezug };
  const aktiv = fotoSuche || fotoSortierung !== 'alt';
  return `<details class="fototools" data-merk="fototools" ${aktiv || offen.has('fototools') ? 'open' : ''}><summary>${ikon('regler')}<span>Suchen und sortieren</span>${aktiv ? '<span class="aktivpunkt">aktiv</span>' : ''}</summary><div class="fototoolsinhalt"><label class="fotosuche">Dateiname suchen<input type="search" id="fotosuche" value="${esc(fotoSuche)}" placeholder="z. B. IMG_2041" autocomplete="off"></label>
    <label>Reihenfolge<select id="fotosort"><option value="alt" ${fotoSortierung === 'alt' ? 'selected' : ''}>Älteste zuerst</option><option value="neu" ${fotoSortierung === 'neu' ? 'selected' : ''}>Neueste zuerst</option></select></label></div></details>
    <div id="fotogalerie">${fotoGalerieInnen()}</div>`;
}
// Markierung "aktiv" am Knopf live nachführen (Suche oder Sortierung gesetzt)
function fotoMarke() {
  const s = $('details.fototools > summary'); if (!s) return;
  const an = !!fotoSuche || fotoSortierung !== 'alt', m = s.querySelector('.aktivpunkt');
  if (an && !m) s.insertAdjacentHTML('beforeend', '<span class="aktivpunkt">aktiv</span>'); else if (!an && m) m.remove();
}
function fotoGalerieInnen() {
  const q = fotoSuche.trim().toLowerCase();
  let l = fotoQuelle.liste.filter(f => !q || f.original.toLowerCase().includes(q));
  if (fotoSortierung === 'neu') l = [...l].reverse();
  fotoListe = l;
  if (!l.length) return `<p class="karte">${q ? 'Kein Foto mit diesem Dateinamen.' : 'Noch keine Fotos.'}</p>`;
  const wochen = new Map(), bz = fotoQuelle.bezug;
  l.forEach((f, i) => { const p = finde('pflanzen', f.pflanzeId) || bz, w = p ? Math.max(1, Math.ceil(tagVon(p, f.datum) / 7)) : 0; if (!wochen.has(w)) wochen.set(w, []); wochen.get(w).push([f, i]); });
  const mitName = fotoQuelle.liste.filter(f => f.original).length, gesamt = fotoQuelle.liste.length;
  const hinweis = `<p class="leise">${q ? `${l.length} von ${gesamt} Fotos. ` : ''}Antippen für die Großansicht mit Blättern und Zeitraffer.${mitName < gesamt ? ` Dateiname gespeichert bei ${mitName} von ${gesamt}, bei älteren Fotos trägst du ihn im Eintrag nach.` : ''}</p>`;
  const kachel = ([f, i]) => {
      const p = finde('pflanzen', f.pflanzeId), t = (p || bz) ? tagVon(p || bz, f.datum) : 0;
      return `<button data-foto="${i}" aria-label="Foto vom ${datumDe(f.datum)} öffnen${f.original ? ', ' + esc(f.original) : ''}"><img loading="lazy" src="/fotos/${esc(f.datei)}" alt=""><small>${fotoQuelle.einzeln ? '' : esc(p?.name || 'Übersicht') + ', '}${t > 0 ? `Tag${NB}${t} · ` : ''}${datumZahl(f.datum).slice(0, 6)}${datumZahl(f.datum).slice(8)}</small><span class="fname" title="${esc(f.original)}">${esc(f.original || 'kein Dateiname')}</span></button>`;
  };
  if (fotoQuelle.einzeln) return hinweis + `<div class="fotoraster">${l.map((f, i) => kachel([f, i])).join('')}</div>`;
  return hinweis +
    [...wochen].map(([w, g]) => `<h2>Woche ${w}</h2><div class="fotoraster">${g.map(kachel).join('')}</div>`).join('');
}
document.addEventListener('input', ev => { if (ev.target.id === 'fotosuche') { fotoSuche = ev.target.value; fotoMarke(); const g = $('#fotogalerie'); if (g) g.innerHTML = fotoGalerieInnen(); } });
document.addEventListener('change', ev => { if (ev.target.id === 'fotosort') { fotoSortierung = ev.target.value; fotoMarke(); const g = $('#fotogalerie'); if (g) g.innerHTML = fotoGalerieInnen(); } });
function seiteFotos(alle) {
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  if (!ps.some(p => p.id === fotoFilter)) fotoFilter = '';
  const liste = fotosImDurchgang(ps).filter(f => !fotoFilter || f.pflanzeId === fotoFilter);
  return `<label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
    <div class="chips reihe" style="margin:12px 0">${[['', 'Alle'], ...ps.map(p => [p.id, p.name])].map(([id, n]) => `<button data-fotofilter="${esc(id)}" class="${fotoFilter === id ? 'an' : ''}">${esc(n)}</button>`).join('')}</div>
    ${fotoGalerie(liste, aeltestePflanze(ps))}`;
}

const lb = document.createElement('dialog');
lb.id = 'lightbox';
const lbKnopf = (daten, icon, name) => `<button type="button" data-ik="1" class="ik-nur lb-k" ${daten} title="${name}" aria-label="${name}">${ikon(icon)}</button>`;
lb.innerHTML = `<div class="lbkopf"><p class="lbtext" aria-live="polite"></p>${lbKnopf('data-lb="x"', 'schliessen', 'Schließen')}</div>
  <img alt="">
  <div class="lbfuss">
    <div class="lbgruppe" role="group" aria-label="Blättern und Zeitraffer">${lbKnopf('data-lb="-1"', 'chevronL', 'Vorheriges Foto')}${lbKnopf('data-lb="play"', 'play', 'Zeitraffer abspielen')}${lbKnopf('data-lb="1"', 'chevronR', 'Nächstes Foto')}</div>
    <label class="lbtempo"><span>Tempo</span><select data-lbtempo aria-label="Tempo des Zeitraffers"><option value="2000">langsam</option><option value="900" selected>normal</option><option value="400">schnell</option></select></label>
  </div>
  <div class="lbname"><span class="lbdatei"></span><span class="lbgruppe">${lbKnopf('data-lb="kopie"', 'kopieren', 'Dateinamen kopieren')}<a class="ik-nur lb-k" data-lbdl download title="Foto speichern" aria-label="Foto speichern">${ikon('download')}</a></span></div>`;
document.body.append(lb);
let lbIndex = 0, lbTimer = null, lbTempo = 900;
function lbPlayIcon(spielt) { const b = lb.querySelector('[data-lb=play]'), n = spielt ? 'Zeitraffer anhalten' : 'Zeitraffer abspielen'; b.innerHTML = ikon(spielt ? 'pause' : 'play'); b.title = n; b.setAttribute('aria-label', n); }
function lbStopp() { clearInterval(lbTimer); lbTimer = null; lbPlayIcon(false); }
function lbZeige(i) {
  if (!fotoListe.length) return;
  lbIndex = (i + fotoListe.length) % fotoListe.length;
  const f = fotoListe[lbIndex], p = finde('pflanzen', f.pflanzeId), bezug = p || fotoQuelle.bezug;
  lb.querySelector('img').src = '/fotos/' + f.datei;
  for (const n of [1, -1, 2]) new Image().src = '/fotos/' + fotoListe[(lbIndex + n + fotoListe.length) % fotoListe.length].datei; // Nachbarn vorladen, damit Blättern ohne Wartezeit läuft
  const dl = lb.querySelector('[data-lbdl]'), endung = f.datei.slice(f.datei.lastIndexOf('.'));
  lb.querySelector('.lbdatei').textContent = f.original || 'Dateiname nicht gespeichert';
  lb.querySelector('.lbname').classList.toggle('leer', !f.original);
  dl.href = '/fotos/' + f.datei; dl.download = f.original ? f.original.replace(/\.[^.]*$/, '') + endung : `${(p?.name || 'foto').replace(/[^\w.-]+/g, '_')}-${f.datum}${endung}`;
  lb.querySelector('.lbtext').textContent = `${p?.name || 'Übersicht'}, ${datumDe(f.datum)}${bezug && tagVon(bezug, f.datum) > 0 ? `, Tag ${tagVon(bezug, f.datum)}` : ''} (${lbIndex + 1} von ${fotoListe.length})`;
}
lb.addEventListener('click', ev => {
  if (ev.target === lb) return lb.close();
  const k = ev.target.closest('[data-lb]')?.dataset.lb;
  if (k === 'x') lb.close();
  else if (k === 'kopie') { const t = lb.querySelector('.lbdatei').textContent; (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => melde('Dateiname kopiert'), () => { const r = document.createRange(); r.selectNodeContents(lb.querySelector('.lbdatei')); getSelection().removeAllRanges(); getSelection().addRange(r); melde('Dateiname markiert, mit Strg+C kopieren'); }); }
  else if (k === 'play') { if (lbTimer) lbStopp(); else { lbPlayIcon(true); lbTimer = setInterval(() => lbZeige(lbIndex + 1), lbTempo); } }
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
