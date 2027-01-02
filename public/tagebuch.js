'use strict';
// Tagebuch: Karten, Kennzahlen, Seite
const da = v => v !== undefined && v !== '' && v !== null;
const pille = (label, v, einheit = '') => da(v) ? `<span class="wert">${label} <b>${/EC$/.test(label) ? fmtEc(v) : /pH$/.test(label) ? fmtPh(v) : fmt(v)}</b>${einheit ? NB + einheit : ''}</span>` : '';

function eintragKarte(e, bezug) {
  const d = new Date(e.datum + 'T12:00'), a = e.ansatz;
  const ps = e.pflanzenIds.map(id => finde('pflanzen', id)).filter(Boolean);
  const pp = Object.entries(e.proPflanze).filter(([id]) => !filterPflanze || id === filterPflanze);
  const name = id => esc(finde('pflanzen', id)?.name || '?');
  const EINHEIT = { temp:['Temperatur','°C'], wtemp:['Wassertemp.','°C'], rlf:['Luftfeuchte','%'], watt:['Leistung','W'] };
  const werte = (a ? pille('EC', a.ec) + pille('pH', a.ph) + pille('Wasser-EC', a.ecWasser) : '') + WERTE.map(([k, l]) => pille(a && (k === 'ec' || k === 'ph') ? 'Tank-' + l : EINHEIT[k]?.[0] || l, e.werte[k], EINHEIT[k]?.[1])).join('');
  const hoehen = pp.filter(([, w]) => da(w.hoehe));
  const max = Math.max(1, ...hoehen.map(([, w]) => w.hoehe));
  const zeilen = pp.map(([id, w]) => {
    const t = [mit(w.liter, 'L'), da(w.runoffEc) ? `Runoff-EC ${fmtEc(w.runoffEc)}` : '', da(w.runoffPh) ? `Runoff-pH ${fmtPh(w.runoffPh)}` : '', esc(w.notiz)].filter(Boolean);
    return t.length ? `<div class="notiz"><b>${name(id)}</b> ${t.join(', ')}</div>` : '';
  }).join('');
  const rezept = a ? `<table>${a.posten.map(p => { const pr = finde('produkte', p.produktId);
    return `<tr><td>${prodName(pr?.name || '?')}${p.prozent ? ` (${mit(p.prozent, '%')})` : ''}</td><td>${mit(p.menge, esc(pr?.einheit), 3)}</td><td class="leise">${a.liter ? mit(p.menge / a.liter, esc(pr?.einheit) + '/L', 3) : ''}</td></tr>`; }).join('')}</table>` : '';
  const fotos = e.fotos.filter(f => !filterPflanze || !f.pflanzeId || f.pflanzeId === filterPflanze);
  return `<article class="t-${esc(e.typ)}">
    <div class="datum"><small>${d.toLocaleDateString('de-DE', { weekday:'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('de-DE', { month:'short' })}</small>${bezug ? `<small>D${tagVon(bezug, e.datum)}</small>` : ''}</div>
    <div class="inhalt">
      <div class="zeile"><span class="titel">${TYPEN[e.typ] || esc(e.typ)}${a && da(a.liter) ? ' ' + mit(a.liter, 'L') : ''}</span><span class="werte">${e.typ === 'problem' ? problemChip(e) : ''}${werte}</span></div>
      ${ps.length && ps.length < D.pflanzen.filter(p => p.durchgang === ps[0].durchgang).length ? `<div class="leise">nur ${ps.map(p => esc(p.name)).join(', ')}</div>` : ''}
      ${hoehen.length ? `<div class="balken">${hoehen.map(([id, w]) => `<span>${name(id)}</span><span><i style="background:${farbeVon(id)};width:${Math.max(0, w.hoehe / max * 100)}%"></i></span><b>${mit(w.hoehe, 'cm')}</b>`).join('')}</div>` : ''}
      ${zeilen}
      ${a?.posten.length ? `<div class="zutaten">${a.posten.map(p => `<span><em class="pn">${prodName(finde('produkte', p.produktId)?.name.replace(/ \(.*\)/, '') || '?')}</em> <b>${mit(p.menge, esc(finde('produkte', p.produktId)?.einheit), 3)}</b></span>`).join('')}</div>` : ''}
      ${a?.grund ? `<p class="notiz">Warum: ${esc(a.grund)}</p>` : ''}
      ${e.notiz ? `<p class="notiz">${esc(e.notiz)}</p>` : ''}
      ${e.typ === 'problem' ? problemDetail(e) : ''}
      ${fotos.length ? `<div class="fotos">${fotos.map(f => `<a href="/fotos/${esc(f.datei)}" target="_blank" ${f.original ? `title="${esc(f.original)}"` : ''}><img loading="lazy" src="/fotos/${esc(f.datei)}" alt="Foto${f.original ? ' ' + esc(f.original) : ''}"><small>${esc(finde('pflanzen', f.pflanzeId || (e.pflanzenIds.length === 1 ? e.pflanzenIds[0] : ''))?.name || 'Übersicht')}</small></a>`).join('')}</div>` : ''}
      <details data-merk="${esc(e.id)}" ${offen.has(e.id) ? 'open' : ''}><summary>${a ? 'Dosis pro Liter, bearbeiten' : 'Bearbeiten'}</summary>${rezept}
        <div class="aktionen"><button data-bearbeiten="${esc(e.id)}">Bearbeiten</button>${e.typ === 'problem' && problemGeloest(e) ? `<button data-problemoffen="${esc(e.id)}">Wieder öffnen</button>` : ''}<button data-loeschen="${esc(e.id)}">Löschen</button></div></details>
    </div></article>`;
}

// Jede Pflanze behält ihre Farbe in Übersicht, Einträgen und Diagrammen
const farbeVon = id => `var(--p${farbNr(id)})`;

const vorTagen = datum => { const n = -abstand(datum); return n <= 0 ? 'heute' : n === 1 ? 'gestern' : `vor${NB}${n}${NB}Tagen`; };
function standKarte(p, ereignisse) {
  const h = ereignisse.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => e.proPflanze[p.id].hoehe).reverse();
  const bis = letzterTag(p);
  const max = Math.max(...h, 1);
  const pts = h.map((v, i) => `${(h.length > 1 ? i / (h.length - 1) : 1) * 100},${40 - v / max * 36}`).join(' ');
  const flaeche = h.length > 1 ? `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,40 ${pts} 100,40"/><polyline vector-effect="non-scaling-stroke" points="${pts}"/></svg>` : '';
  const zuwachs = h.length > 1 ? h.at(-1) - h.at(-2) : 0;
  const tag = bis ? tagVon(p, bis) : 0, soll = sollVon(p), aktiv = p.status === 'aktiv';
  const phase = !aktiv ? p.status : p.bluete ? 'Blüte' : 'Wuchs';
  const ziel = aktiv && !soll.keine && tag > 0 ? soll.ernte : 0, rest = ziel - tag;
  const zielText = ziel ? (rest > 0 ? `Tag${NB}${tag} von ${ziel}, noch ${rest}${NB}${rest === 1 ? 'Tag' : 'Tage'}` : `Tag${NB}${tag}, Soll-Ernte erreicht`) : (tag > 0 ? `Tag${NB}${tag}, Woche${NB}${Math.ceil(tag / 7)}` : '');
  const balken = ziel ? `<span class="fortschritt" role="img" aria-label="${Math.min(100, Math.round(tag / ziel * 100))} Prozent bis zur Soll-Ernte"><i style="width:${Math.min(100, tag / ziel * 100).toFixed(1)}%"></i></span>` : '';
  return `<button data-filter="${esc(p.id)}" style="--pf:var(--f${farbNr(p.id)})" class="${filterPflanze === p.id ? 'an' : filterPflanze ? 'blass' : ''}" aria-pressed="${filterPflanze === p.id}">
    <span class="kopf"><i class="punkt ${esc(p.status)}"></i><b>${esc(p.name)}</b><span class="phase">${esc(phase)}</span></span>
    <span class="hoehe">${h.length ? `${fmt(h.at(-1))}<small>${NB}cm</small>` : '–'}</span>
    <span class="meta">${zuwachs > 0 ? `+${mit(zuwachs, 'cm')} seit letzter Messung` : h.length ? 'keine Veränderung' : 'noch keine Höhe'}${h.length ? `<small class="vor">gemessen ${vorTagen(ereignisse.find(e => da(e.proPflanze[p.id]?.hoehe)).datum)}</small>` : ''}</span>
    ${balken}<span class="ziel">${zielText}</span>${flaeche}</button>`;
}

// Kennzahlen des letzten Ansatzes mit Veränderung zum vorherigen
function kennzahlen(ereignisse) {
  const [neu, alt] = ereignisse.filter(e => e.typ === 'ansatz');
  if (!neu) return '';
  const feldK = (titel, k, format, einheit = '') => {
    const v = neu.ansatz[k], v0 = alt?.ansatz[k];
    const diff = da(v) && da(v0) ? Math.round((v - v0) * 100) / 100 : null;
    return `<div><dt>${titel}</dt><dd>${da(v) ? format(v) : '–'}<small>${einheit}</small></dd><dd class="sub">${diff === null ? '' : diff === 0 ? 'unverändert' : `${diff > 0 ? '+' : '−'}${format(Math.abs(diff))}${einheit} zum vorigen`}</dd></div>`;
  };
  const tage = -abstand(neu.datum);
  return `<dl class="kennzahlen">${feldK('EC', 'ec', fmtEc)}${feldK('pH', 'ph', fmtPh)}${feldK('Ansatz', 'liter', fmt, NB + 'L')}
    <div><dt>Letzter Ansatz</dt><dd>${tage}<small>${NB}${tage === 1 ? 'Tag' : 'Tage'}</small></dd><dd class="sub">am ${datumZahl(neu.datum)}</dd></div></dl>`;
}

let wochenWahl = null; // null = Standard: am großen Bildschirm offen, am Handy zu (weniger scrollen bis zu den Einträgen)
// Leerzustand des Tagebuchs: sagt, was als Nächstes zu tun ist
function leerTagebuch(imDurchgang, gefiltert) {
  if (!D.pflanzen.length) return '<div class="karte leerhinweis"><p><strong>Noch keine Pflanze.</strong></p><p class="leise">Lege zuerst eine Pflanze an. Danach kannst du hier Ansätze, Messungen und Fotos eintragen.</p><p><a class="knopf haupt" href="#pflanzen">Pflanze anlegen</a></p></div>';
  if (gefiltert && imDurchgang) return '<div class="karte leerhinweis"><p><strong>Keine Einträge für diese Auswahl.</strong></p><p><button data-filterweg>Filter zurücksetzen</button></p></div>';
  return '<div class="karte leerhinweis"><p><strong>Noch keine Einträge.</strong></p><p class="leise">Der erste Ansatz oder die erste Messung füllt das Tagebuch.</p><p><a class="knopf haupt" href="#neu">Eintrag anlegen</a></p></div>';
}
// Schnelleintrag: Messung oder Foto mit vorgewählter Pflanze, Datum und Uhrzeit von jetzt
function schnellLeiste(ps) {
  if (!ps.some(p => p.status === 'aktiv')) return '';
  return `<div class="schnell" role="group" aria-label="Schnell eintragen"><button class="haupt" data-schnell="ansatz">Ansatz</button><button data-schnell="messung">Messung</button><button data-schnell="foto">Foto</button></div>`;
}
function schnellStart(art) {
  form = leeresFormular();
  form.typ = art === 'foto' ? 'notiz' : art;
  const aktiv = D.pflanzen.filter(p => p.status === 'aktiv' && p.durchgang === durchgang).map(p => p.id);
  form.pflanzenIds = filterPflanze && aktiv.includes(filterPflanze) ? [filterPflanze] : aktiv;
  form.geaendert = true;
  location.hash = '#neu';
  setTimeout(() => { const z = art === 'foto' ? $('#foto') : art === 'ansatz' ? $('#liter') : $('[data-k=hoehe]'); if (z) { z.closest('label, .fotoblock')?.scrollIntoView({ block: 'center' }); if (art !== 'foto') z.focus(); } }, 60);
}
function seiteTagebuch() {
  const wl = document.querySelector('.wochenleiste'); if (wl) wochenWahl = wl.open;
  const wochenOffen = wochenWahl ?? matchMedia('(min-width:900px)').matches;
  const alle = waehleDurchgang();
  const ps = D.pflanzen.filter(p => p.durchgang === durchgang);
  if (!ps.some(p => p.id === filterPflanze)) filterPflanze = '';
  if (filterTyp && !GRUPPEN[filterTyp]) filterTyp = '';
  const ids = ps.map(p => p.id);
  const imDurchgang = sortiert().filter(e => e.pflanzenIds.some(id => ids.includes(id)));
  const liste = imDurchgang.filter(e => (!filterPflanze || e.pflanzenIds.includes(filterPflanze)) && (!filterTyp || GRUPPEN[filterTyp].includes(e.typ)));
  // Wochen zählen ab dem Keimdatum der gewählten bzw. ältesten Pflanze
  const bezug = finde('pflanzen', filterPflanze) || aeltestePflanze(ps);
  const wochen = new Map();
  for (const e of liste) { const w = Math.ceil(tagVon(bezug, e.datum) / 7); if (!wochen.has(w)) wochen.set(w, []); wochen.get(w).push(e); }
  const spanne = (l, k) => { const v = l.map(e => e.ansatz?.[k]).filter(da); if (!v.length) return ''; const f = k === 'ec' ? fmtEc : fmtPh; const [x, y] = [Math.min(...v), Math.max(...v)]; return `<span class="wert">${k === 'ec' ? 'EC' : 'pH'} <b>${f(x)}${x === y ? '' : '–' + f(y)}</b></span>`; };
  const maxL = Math.max(1, ...[...wochen.values()].map(literSumme));
  // Nur die neuesten Einträge zeichnen (ganze Wochen), das hält das Tagebuch auch nach Jahren schnell
  const sichtbar = []; let gezeigt = 0;
  for (const w of wochen) { if (gezeigt >= tagebuchMax) break; sichtbar.push(w); gezeigt += w[1].length; }
  const rest = tagebuchAnsicht === 'tabelle' ? (tabLeer ? 0 : Math.max(0, liste.length - tagebuchMax)) : liste.length - gezeigt;
  const mehr = rest > 0 ? `<p><button data-mehr>Ältere Einträge anzeigen (${rest} weitere)</button></p>` : '';
  const leiste = [...wochen].map(([w, l]) => `<button data-woche="${w}" aria-label="Zu Woche ${w} springen"><b>W${w}</b><span class="spur"><i style="width:${literSumme(l) / maxL * 100}%"></i></span><span>${literSumme(l) ? mit(literSumme(l), 'L', 0) : '–'}</span></button>`).join('');
  return `<header class="seitenkopf"><h1>Tagebuch</h1><div class="chips segment ansicht" role="group" aria-label="Ansicht">${[['karten','Karten'],['tabelle','Tabelle']].map(([k, l]) => `<button data-ansicht="${k}" class="${tagebuchAnsicht === k ? 'an' : ''}" aria-pressed="${tagebuchAnsicht === k}">${l}</button>`).join('')}</div>
      ${alle.length > 1 ? `<label class="wahl"><span class="nursr">Durchgang</span><select id="durchgang" title="Durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>` : `<p>${esc(durchgang)}</p>`}</header>
    <div class="tb ${tagebuchAnsicht === 'tabelle' ? 'breit' : ''}">
      <div class="tb-kopf"><div class="stand">${ps.map(p => standKarte(p, imDurchgang)).join('')}</div>${schnellLeiste(ps)}${kennzahlen(imDurchgang)}</div>
      <aside>${problemBlock(ps)}${aufgabenBlock()}
        ${leiste ? `<details class="karte wochenleiste" data-merk="wochenleiste" ${wochenOffen ? 'open' : ''}><summary><h2>Angesetzte Liter pro Woche</h2></summary><div class="wochen">${leiste}</div></details>` : ''}</aside>
      <div class="tb-liste">
        <div class="tbleiste"><div class="chips reihe segment">${['', ...Object.keys(GRUPPEN)].map(g => `<button data-gruppe="${g}" class="${filterTyp === g ? 'an' : ''}">${g || 'Alles'}</button>`).join('')}</div>
          </div>
        ${tagebuchAnsicht === 'tabelle' ? tagebuchTabelle(liste, bezug, ps) : sichtbar.map(([w, l]) => `<div class="wochenkopf" id="w${w}"><h2>Woche ${w}</h2><span class="werte">${l.filter(e => e.typ === 'ansatz').length > 1 ? pille('Ansatz', literSumme(l), 'L') + spanne(l, 'ec') + spanne(l, 'ph') : ''}</span></div><div class="gruppe">${l.map(e => eintragKarte(e, bezug)).join('')}</div>`).join('') || leerTagebuch(imDurchgang.length, !!(filterPflanze || filterTyp))}${mehr}
      </div>
    </div>`;
}
