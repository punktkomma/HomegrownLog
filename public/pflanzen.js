'use strict';
// Pflanzen: Übersicht (neueste zuerst) und Detailseite
let pflanzenFilter = 'alle';
const neuesteZuerst = () => D.pflanzen.map((p, i) => [p, i]).sort((a, b) => b[0].keimdatum.localeCompare(a[0].keimdatum) || b[1] - a[1]).map(x => x[0]);
function fotosVon(id) {
  return sortiert().flatMap(e => e.fotos.filter(f => f.pflanzeId === id || (!f.pflanzeId && e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id)).map(f => ({ ...f, datum:e.datum })));
}
function fakten(p) {
  const bis = letzterTag(p);
  const tag = bis ? tagVon(p, bis) : 0;
  const hoehe = letzteHoehe(p);
  return [['Tag', tag > 0 ? tag : ''], ['Woche', tag > 0 ? Math.ceil(tag / 7) : ''], ['Höhe', mit(hoehe, 'cm')], ['Trocken', mit(p.ernte?.trocken, 'g')], ['Schrank', esc(schrankVon(p))], ['Topf', topfText(p)]].filter(([, v]) => da(v));
}
const faktenHtml = p => `<span class="fakten">${fakten(p).map(([k, v]) => `<span><small>${k}</small><b>${v}</b></span>`).join('')}</span>`;
const titelbild = p => bildOder(fotosVon(p.id)[0]?.datei || finde('sorten', p.sorteId)?.bild, p.name, farbeVon(p.id));

/* ---------- Autoflower-Lebenszyklus ----------
   Bei Autoflowern zählt jeder Tag ab der Keimung. Soll-Werte stehen an der Sorte, sonst gelten diese Standardwerte. */
// Autoflower ist der Standard. Photoperiodische Pflanzen gibt es nur, wenn sie unter „Mehr“ aktiviert sind.
const photoAn = () => !!D.einstellungen?.photo;
const AUTO_STANDARD = { bluete: 28, ernte: 77 };
const MEDIEN = ['Erde', 'Coco', 'Hydro', 'Living Soil', 'Steinwolle', 'Sonstiges'];
const topfText = p => Number(p.topf) > 0 ? `${fmt(p.topf)} L` : '';
const WUCHS = [['', 'unbekannt'], ['kompakt', 'kompakt'], ['normal', 'normal'], ['streckend', 'streckt stark']];
const blueteTag = p => DATUM.test(p.bluete || '') ? tagVon(p, p.bluete) : '';
const sollVon = p => { const s = finde('sorten', p.sorteId), z = k => Number(s?.[k]) > 0 ? Number(s[k]) : '';
  return { bluete: z('blueteSoll') || AUTO_STANDARD.bluete, ernte: z('ernteSoll') || AUTO_STANDARD.ernte, eigene: !!(z('blueteSoll') || z('ernteSoll')), keine: sorteTyp(s) === 'photo' && !(z('blueteSoll') || z('ernteSoll')) }; };
function zeitstrahl(p) {
  const soll = sollVon(p), b = blueteTag(p), e = p.ernte?.datum ? tagVon(p, p.ernte.datum) : '', jetzt = p.status === 'aktiv' ? tagVon(p, letzterTag(p) || heute()) : '';
  const ende = e || (jetzt > 0 ? jetzt : '');
  const max = Math.ceil(Math.max(soll.ernte * 1.1, ende || 0, b || 0) / 7) * 7, pr = t => `${Math.min(100, Math.max(0, t / max * 100)).toFixed(2)}%`;
  const vegBis = b || (ende && ende > 0 ? ende : 0);
  const zeile = (titel, teile, marke) => `<div class="zs-zeile"><span class="zs-titel">${titel}</span><span class="zs-spur">${teile}${marke || ''}</span></div>`;
  const teil = (von, bis, art) => bis > von ? `<i class="zs-${art}" style="left:${pr(von)};width:${(Math.min(100, (bis - von) / max * 100)).toFixed(2)}%"></i>` : '';
  const jetztMarke = jetzt > 0 && !e ? `<b class="zs-jetzt" style="left:${pr(jetzt)}" title="Stand: Tag ${jetzt}"></b>` : '';
  const ticks = Array.from({ length: Math.floor(max / 14) + 1 }, (_, i) => i * 14).map(t => `<span style="left:${pr(t)}">${t}</span>`).join('');
  const diffB = b ? b - soll.bluete : null, diffE = e ? e - soll.ernte : null;
  const dtext = (d, w) => d === null ? '' : d === 0 ? `${w}: genau im Soll` : `${w}: ${Math.abs(d)} ${Math.abs(d) === 1 ? 'Tag' : 'Tage'} ${d < 0 ? 'früher' : 'später'} als Soll`;
  const hinweis = !soll.keine && !b && jetzt > soll.bluete + 7 ? `Blütebeginn fehlt. Nach Soll sollte die Blüte ab Tag ${soll.bluete} laufen.` : '';
  return `<div class="zeitstrahl">
    ${soll.keine ? '' : zeile('Soll', teil(0, soll.bluete, 'veg') + teil(soll.bluete, soll.ernte, 'blu soll'))}
    ${zeile('Ist', teil(0, vegBis, 'veg') + (b ? teil(b, ende || b, 'blu') : ''), jetztMarke)}
    <div class="zs-achse"><span class="zs-spur">${ticks}</span></div>
    <p class="leise zs-legende"><span><i class="zs-punkt veg"></i>Vegetation</span><span><i class="zs-punkt blu"></i>Blüte</span><span>Tage ab Keimung${soll.eigene || soll.keine ? '' : `, Soll ist Standard (Blüte ab Tag ${soll.bluete}, Ernte Tag ${soll.ernte}), änderbar bei der Sorte`}</span></p>
    <dl class="kennzahlen zs-zahlen">
      <div><dt>Blüte ab Tag</dt><dd>${b || '–'}</dd><dd class="sub">${b ? (soll.keine ? 'Tage ab Keimung' : dtext(diffB, '').replace(/^: /, '')) : soll.keine ? 'noch offen' : `Soll ${soll.bluete}`}</dd></div>
      <div><dt>Blütezeit</dt><dd>${b && ende && ende > b ? ende - b : '–'}</dd><dd class="sub">${b && ende ? 'Tage' : 'noch offen'}</dd></div>
      <div><dt>${e ? 'Ernte am Tag' : 'Stand (Tag)'}</dt><dd>${e || (jetzt > 0 ? jetzt : '–')}</dd><dd class="sub">${e ? (soll.keine ? 'Tage ab Keimung' : dtext(diffE, '').replace(/^: /, '')) : soll.keine ? '' : `Ernte nach Soll Tag ${soll.ernte}`}</dd></div></dl>
    ${hinweis ? `<p class="karte hinweis">${hinweis}</p>` : ''}</div>`;
}
function lebenszyklusForm(p) {
  return `<form data-form="lebenszyklus" data-id="${esc(p.id)}"><div class="raster">
      ${feld('Blütebeginn (erste Blütenhaare)', 'name="bluete"', p.bluete || '', 'date')}
      <label>Wuchs<select name="wuchs">${WUCHS.map(([k, l]) => `<option value="${k}" ${k === (p.wuchs || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="formaktionen"><button class="haupt">Speichern</button><button type="button" data-blueteheute="${esc(p.id)}">Blüte beginnt heute</button></div></form>`;
}
async function lebenszyklusSpeichern(id, w) {
  if (w.bluete && !DATUM.test(w.bluete)) { melde('Bitte ein gültiges Datum für den Blütebeginn eingeben.'); return false; }
  const kd = finde('pflanzen', id)?.keimdatum;
  if (w.bluete && kd && w.bluete < kd) { melde('Der Blütebeginn liegt vor dem Keimdatum.'); return false; }
  return speichern(() => { const p = finde('pflanzen', id); p.bluete = w.bluete || ''; p.wuchs = WUCHS.some(a => a[0] === w.wuchs) ? w.wuchs : ''; });
}

function pflanzenListe() {
  const liste = neuesteZuerst().filter(p => pflanzenFilter === 'alle' || p.status === pflanzenFilter);
  const gruppen = new Map();
  for (const p of liste) { if (!gruppen.has(p.durchgang)) gruppen.set(p.durchgang, []); gruppen.get(p.durchgang).push(p); }
  const anzahl = s => D.pflanzen.filter(p => s === 'alle' || p.status === s).length;
  return `<header class="seitenkopf"><h1>Pflanzen</h1><a class="knopf" href="#pflanzen/neu">Neue Pflanze</a></header>
    <div class="chips reihe segment">${['alle','aktiv','geerntet','abgebrochen'].map(s => `<button data-pfilter="${s}" class="${pflanzenFilter === s ? 'an' : ''}">${s[0].toUpperCase() + s.slice(1)} <small>${anzahl(s)}</small></button>`).join('')}</div>
    ${[...gruppen].map(([name, ps]) => `<div class="gruppenkopf"><h2>${esc(name)}</h2><button type="button" class="klein" data-dgname="${esc(name)}" aria-label="Durchgang ${esc(name)} umbenennen">Umbenennen</button></div><div class="galerie">${ps.map(p => {
      const s = finde('sorten', p.sorteId);
      return `<a class="pflanzkarte" style="--pf:${farbeVon(p.id)}" href="#pflanzen/${esc(p.id)}"><span class="bild">${titelbild(p)}<span class="status ${esc(p.status)}">${esc(p.status)}</span></span>
        <span class="text"><b>${esc(p.name)}</b>
        <span class="leise block">${[esc(s?.name), abstammung(finde('chargen', p.chargeId), s), esc(p.medium)].filter(Boolean).join(', ') || 'ohne Sorte'}</span>${faktenHtml(p)}</span></a>`;
    }).join('')}</div>`).join('') || '<p class="karte">Keine Pflanzen in dieser Ansicht. Lege über „Neue Pflanze“ eine an.</p>'}`;
}

function stammForm(p) {
  return `<form data-form="pflanze" data-id="${esc(p.id)}">
    <div class="raster">${feld('Name *', 'name="name" required', p.name)}
      <label>Sorte<select name="sorteId">${optionen(waehlbareSorten(p.sorteId), p.sorteId, s => s.name)}</select></label>
      <label>Saatgut<select name="chargeId">${optionen(D.chargen, p.chargeId, c => `${saatgutName(c)}${bestand(c) === '' ? '' : `, ${bestand(c)} übrig`}`)}</select></label>
      <label>Medium<select name="medium"><option value="">nicht angegeben</option>${MEDIEN.map(m => `<option ${m === p.medium ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      ${zfeld('Topfgröße in Litern', 'name="topf" placeholder="z. B. 11"', p.topf)}
      ${feld('Durchgang *', 'name="durchgang" required list="durchgangliste"', p.durchgang)}<datalist id="durchgangliste">${[...new Set(D.pflanzen.map(x => x.durchgang))].map(d => `<option value="${esc(d)}">`).join('')}</datalist>
      ${feld('Keimdatum *', 'name="keimdatum" required', p.keimdatum, 'date')}
      <label>Status<select name="status">${['aktiv','geerntet','abgebrochen'].map(s => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>${p.id ? 'Umziehen nach' : 'Schrank'}<select name="schrankId">${optionen(D.schraenke, '', s => s.name, p.id ? 'nicht umziehen' : 'keiner')}</select></label>
      ${feld(p.id ? 'Umzug am' : 'Eingezogen am', 'name="umzug"', heute(), 'date')}</div>
    ${p.umzuege.length ? `<p class="leise">Bisher: ${p.umzuege.map(u => `${esc(finde('schraenke', u.schrankId)?.name)} ab ${datumZahl(u.datum)}`).join(', ')}</p>` : ''}
    <div class="formaktionen"><button class="haupt">${p.id ? 'Speichern' : 'Anlegen'}</button>${p.id ? `<button type="button" data-pflanzeweg="${esc(p.id)}">Pflanze löschen</button>` : ''}</div></form>`;
}
function ernteForm(p) {
  const e = p.ernte || {};
  return `<form data-form="ernte" data-id="${esc(p.id)}">
    <div class="raster">${feld('Erntedatum', 'name="datum"', e.datum || '', 'date')}${zfeld('Nassgewicht in g', 'name="nass"', e.nass)}${zfeld('Trockengewicht in g', 'name="trocken"', e.trocken)}${zfeld('Trocknungstage', 'name="tage"', e.tage)}
      ${NOTEN.map(([k, l]) => feld(`${l} (1–10)`, `name="${k}" min="1" max="10"`, e[k] ?? '', 'number')).join('')}</div>
    <label>Notiz zur Ernte<textarea name="notiz" rows="2">${esc(e.notiz)}</textarea></label>
    <p class="leise">Mit Erntedatum wechselt der Status auf „geerntet“.</p>
    <div class="formaktionen"><button class="haupt">Speichern</button></div></form>`;
}
const abschnitt = (k, titel, inhalt) => `<details class="karte" data-merk="${k}" ${offen.has(k) ? 'open' : ''}><summary><b>${titel}</b></summary><div class="innen">${inhalt}</div></details>`;
const zurueck = '<a class="zurueck" href="#pflanzen">Alle Pflanzen</a>';

function pflanzeDetail(p) {
  const s = finde('sorten', p.sorteId), fotos = fotosVon(p.id);
  const ev = sortiert().filter(e => e.pflanzenIds.includes(p.id));
  const hoehe = ev.filter(e => da(e.proPflanze[p.id]?.hoehe)).map(e => [tagVon(p, e.datum), e.proPflanze[p.id].hoehe]);
  return `${zurueck}
    <header class="held" style="--pf:var(--f${farbNr(p.id)})">${titelbild(p)}
      <div><h1>${esc(p.name)} <span class="status">${esc(p.status)}</span></h1>
      <p>${[s ? `Sorte <a href="#sorten/${esc(s.id)}">${esc(s.name)}</a>` : '', finde('chargen', p.chargeId) ? `Saatgut <a href="#saatgut/${esc(p.chargeId)}">${esc(saatgutName(finde('chargen', p.chargeId)))}</a>` : '', abstammung(finde('chargen', p.chargeId), s), esc(p.durchgang), esc(p.medium), `gekeimt am ${datumZahl(p.keimdatum)}`].filter(Boolean).join(', ')}</p>${faktenHtml(p)}</div></header>
    <p class="aktionsreihe"><button class="haupt" data-eintragfuer="${esc(p.id)}">Eintrag für diese Pflanze</button><button data-pflanzenbericht="${esc(p.id)}">Bericht als PDF</button></p>
    <div class="karte"><h2 class="zs-kopf">Lebenszyklus</h2>${zeitstrahl(p)}${lebenszyklusForm(p)}</div>
    ${abschnitt('p-stamm', 'Angaben bearbeiten', stammForm(p))}
    ${abschnitt('p-ernte', 'Ernte und Bewertung', ernteForm(p))}
    ${hoehe.length ? diagramm('Höhe (cm)', [{ name:p.name, farbe:farbeVon(p.id), punkte:hoehe }]) : ''}
    ${fotos.length ? `<section class="pflanzefotos"><h2>Fotos <small class="leise">${fotos.length}</small></h2>${fotoGalerie(fotos.map(f => ({ ...f, pflanzeId: p.id })), p, true)}</section>` : ''}
    <h2>Letzte Einträge</h2>${ev.length ? `<div class="gruppe">${ev.slice(0, 8).map(e => eintragKarte(e, p)).join('')}</div>` : '<p class="karte">Noch keine Einträge zu dieser Pflanze.</p>'}`;
}

function seitePflanzen() {
  const arg = location.hash.split('/')[1];
  if (arg === 'neu') {
    const c = finde('chargen', location.hash.split('/')[2]);
    const p = { id:'', name:'', durchgang: neuesteZuerst()[0]?.durchgang || '', keimdatum: heute(), status:'aktiv', umzuege:[], chargeId: c?.id || '', sorteId: c?.sorteId || '' };
    return `${zurueck}<h1>Neue Pflanze</h1>${c ? `<p class="leise">Saatgut: ${esc(saatgutName(c))}${bestand(c) === '' ? '' : `, ${bestand(c)} Samen übrig`}</p>` : ''}<div class="karte">${stammForm(p)}</div>`;
  }
  const p = arg && finde('pflanzen', arg);
  return p ? pflanzeDetail(p) : pflanzenListe();
}

async function pflanzeSpeichern(id, w) {
  w.name = (w.name || '').trim(); w.durchgang = (w.durchgang || '').trim();
  if (!w.name || !w.durchgang) { melde('Name und Durchgang dürfen nicht leer sein.'); return false; }
  if (!DATUM.test(w.keimdatum || '')) { melde('Bitte ein gültiges Keimdatum eingeben.'); return false; }
  if (!['aktiv', 'geerntet', 'abgebrochen'].includes(w.status)) w.status = 'aktiv';
  if (keineZahl(w.topf) || (zahl(w.topf) !== '' && (zahl(w.topf) <= 0 || zahl(w.topf) > 500))) { melde('Die Topfgröße muss eine Zahl in Litern sein (größer 0).'); return false; }
  const neu = !finde('pflanzen', id), c = finde('chargen', w.chargeId);
  if (neu && c && bestand(c) !== '' && bestand(c) <= 0 && !confirm(`Laut Saatgutverwaltung ist von „${saatgutName(c)}“ nichts mehr da. Trotzdem anlegen?`)) return false;
  const ok = await speichern(() => {
    let p = finde('pflanzen', id);
    if (!p) D.pflanzen.push(p = { id, umzuege:[], ernte:{} });
    for (const k of ['name','sorteId','chargeId','durchgang','keimdatum','status']) p[k] = w[k];
    p.medium = MEDIEN.includes(w.medium) ? w.medium : ''; p.topf = zahl(w.topf);
    p.sorteId ||= finde('chargen', p.chargeId)?.sorteId || '';
    if (w.schrankId) p.umzuege.push({ datum: w.umzug || heute(), schrankId: w.schrankId });
  });
  if (!ok) return false;
  if (neu) { location.hash = 'pflanzen/' + id; return false; }
  return true;
}
function ernteSpeichern(id, w) {
  const falsch = [w.nass, w.trocken, w.tage].find(keineZahl);
  if (falsch !== undefined) { melde(`„${falsch}“ ist keine Zahl.`); return false; }
  const kd = finde('pflanzen', id)?.keimdatum;
  if (w.datum && !DATUM.test(w.datum)) { melde('Bitte ein gültiges Erntedatum eingeben.'); return false; }
  if (w.datum && kd && w.datum < kd) { melde('Das Erntedatum liegt vor dem Keimdatum.'); return false; }
  if (zahl(w.trocken) !== '' && zahl(w.nass) !== '' && zahl(w.trocken) > zahl(w.nass)) { melde('Das Trockengewicht ist größer als das Nassgewicht.'); return false; }
  if (NOTEN.some(([k]) => w[k] !== '' && (keineZahl(w[k]) || zahl(w[k]) < 1 || zahl(w[k]) > 10))) { melde('Bewertungen gehen von 1 bis 10.'); return false; }
  return speichern(() => {
    const p = finde('pflanzen', id), e = { datum: w.datum, notiz: w.notiz };
    for (const k of ['nass','trocken','tage', ...NOTEN.map(n => n[0])]) e[k] = zahl(w[k]);
    p.ernte = e;
    if (e.datum && p.status === 'aktiv') p.status = 'geerntet';
  });
}
async function pflanzeLoeschen(id) {
  const p = finde('pflanzen', id);
  const allein = D.ereignisse.filter(e => e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id).length;
  const ok = await mitRueckgaengig(`„${p.name}“ gelöscht${allein ? `, dazu ${allein} ${allein === 1 ? 'Eintrag' : 'Einträge'}` : ''}.`, () => {
    D.pflanzen = D.pflanzen.filter(x => x.id !== id);
    D.ereignisse = D.ereignisse.filter(e => !(e.pflanzenIds.length === 1 && e.pflanzenIds[0] === id));
    for (const e of D.ereignisse) { e.pflanzenIds = e.pflanzenIds.filter(x => x !== id); delete e.proPflanze[id]; }
    D.aufgaben = D.aufgaben.filter(a => a.pflanzeId !== id);
    D.regeln = D.regeln.filter(r => r.pflanzeId !== id);
    for (const e of D.ereignisse) for (const f of e.fotos) if (f.pflanzeId === id) f.pflanzeId = '';
  });
  if (ok) { if (form) form.pflanzenIds = form.pflanzenIds.filter(x => x !== id); location.hash = 'pflanzen'; }
}
// Benennt einen Durchgang für alle seine Pflanzen um. Existiert der neue Name schon, werden die Durchgänge zusammengelegt.
async function durchgangUmbenennen(alt) {
  const eingabe = prompt(`Neuer Name für den Durchgang „${alt}“:`, alt);
  if (eingabe === null) return;
  const neu = eingabe.trim();
  if (!neu || neu === alt) return;
  if (neu.length > 80) { melde('Der Name ist zu lang (höchstens 80 Zeichen).'); return; }
  if (D.pflanzen.some(p => p.durchgang === neu) && !confirm(`Es gibt schon einen Durchgang „${neu}“. Beide zusammenlegen?`)) return;
  const ok = await speichern(() => { for (const p of D.pflanzen) if (p.durchgang === alt) p.durchgang = neu; });
  if (ok) { if (durchgang === alt) durchgang = neu; if (typeof exp !== 'undefined' && exp.durchgang === alt) exp.durchgang = neu; zeige(); }
}
async function pflanzenKlick(d) {
  if (d.pfilter) { pflanzenFilter = d.pfilter; zeige(); }
  else if (d.dgname !== undefined) await durchgangUmbenennen(d.dgname);
  else if (d.pflanzeweg) await pflanzeLoeschen(d.pflanzeweg);
  else if (d.blueteheute) { if (await speichern(() => { finde('pflanzen', d.blueteheute).bluete = heute(); })) zeige(); }
  else if (d.eintragfuer) { form = leeresFormular(); form.pflanzenIds = [d.eintragfuer]; form.geaendert = true; location.hash = 'neu'; }
  else if ('designreset' in d) { if (await mitRueckgaengig('Design zurückgesetzt.', () => D.einstellungen = { photo: !!D.einstellungen.photo, etiketten: !!D.einstellungen.etiketten, ziele: D.einstellungen.ziele })) zeige(); }
  else return false;
  return true;
}
