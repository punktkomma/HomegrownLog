'use strict';
// Zuchtwerkzeuge: Selektion, Kreuzungsplaner mit Inzuchtkoeffizient, Linien mit Genanteilen
let planMutter = '', planVater = '';
const GESCHLECHT = ['unbekannt', 'weiblich', 'männlich', 'reversiert'];
const SELEKTION = ['offen', 'behalten', 'aussortiert'];
const SELMERKMALE = [['vital','Vitalität'], ['struktur','Struktur'], ['harz','Harz'], ['aroma','Aroma'], ['resistenz','Resistenz']];
const noteVon = p => mittel(NOTEN.map(([k]) => p.ernte?.[k]));                  // aus der Ernte
const selNote = p => mittel(SELMERKMALE.map(([k]) => p.sel?.[k]));              // aus der Selektion
const planNote = p => mittel([noteVon(p), selNote(p)]);                         // beides zusammen
let planSort = 'inzucht', selSort = 'name', bestVorlage = null;
const pollenAlter = id => { const t = D.pollen.filter(x => x.spenderId === id && x.vorrat === 'vorhanden').map(x => Math.round((Date.parse(heute()) - Date.parse(x.datum)) / 864e5)); return t.length ? Math.min(...t) : null; };
const pollenDa = id => D.pollen.some(x => x.spenderId === id && x.vorrat === 'vorhanden');

/* ---------- Verwandtschaft innerhalb einer Sorte ----------
   Zwei Pflanzen derselben Sorte sind nicht unverwandt. Wie eng, hängt davon ab, wie einheitlich die Sorte ist.
   Der Wert ist der Verwandtschaftskoeffizient nach Wright (Inzucht, die ihre Nachkommen hätten). */
const VERWANDT = [
  ['', 'automatisch'],
  ['halb', 'uneinheitlich (frei abgeblüht, Landrasse)'],
  ['packung', 'Samenpackung (wie Geschwister)'],
  ['f2', 'F2 bis F3, teilweise einheitlich'],
  ['klon', 'Klone derselben Mutterpflanze'],
  ['stabil', 'stabilisiert (S4 und höher, IBL)']];
const PSI = { halb: .125, packung: .25, f2: .375, klon: .5, stabil: .75 };
function psiVon(s) {
  if (!s) return .25;
  if (PSI[s.verwandt]) return PSI[s.verwandt];
  const g = String(s.generation || '').trim();
  if (/^(S([4-9]|\d\d)|IBL)/i.test(g)) return .75;
  if (/^F([4-9]|\d\d)/i.test(g)) return .5;
  if (/^F[23]$/i.test(g)) return .375;
  return .25;
}

/* ---------- Genetik ----------
   Knoten im Stammbaum:
   - Pflanze (ihre Id): Eltern sind Mutter und Vater ihres Saatguts. Fehlen sie, gelten die Eltern ihrer Sorte.
   - S:<Sorte>  die Elternpflanze, die in der Abstammung einer Sorte steht (Mutter oder Vater der Sorte)
   - Z:<Sorte>  eine beliebige andere Pflanze dieser Sorte, zum Beispiel für die Planung
   - N:<Name>   Elternname ohne eigene Sorte
   Ohne bekannte Eltern ist ein Knoten ein Gründer. Gründer derselben Sorte sind verwandt, Gründer verschiedener Sorten nicht. */
const knotenTyp = id => /^[SZN]:/.test(id || '') ? id[0] : 'P';
const normName = n => String(n || '').trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
const sorteNachName = n => { const t = normName(n); return t ? D.sorten.find(s => normName(s.name) === t) : null; };
const sorteVonKnoten = id => knotenTyp(id) === 'P' ? finde('sorten', finde('pflanzen', id)?.sorteId || finde('chargen', finde('pflanzen', id)?.chargeId)?.sorteId) : (knotenTyp(id) === 'N' ? null : finde('sorten', id.slice(2)));
const nameZuN = id => { for (const s of D.sorten) for (const k of ['mutter', 'vater']) if (s[k] && 'N:' + normName(s[k]) === id) return String(s[k]).trim(); return id.slice(2); };
const knotenName = id => knotenTyp(id) === 'P' ? (finde('pflanzen', id)?.name || 'unbekannt') : knotenTyp(id) === 'N' ? nameZuN(id) : (finde('sorten', id.slice(2))?.name || 'unbekannt');
// Abstammung einer Sorte aus Mutter und Vater (Namen); gleiche Sorte auf beiden Seiten sind zwei verschiedene Pflanzen, außer bei S1
function rezept(s) {
  if (!s) return ['', ''];
  const k = n => { const t = String(n || '').trim(); if (!t) return ''; const x = sorteNachName(t); return x && x.id !== s.id ? 'S:' + x.id : x ? '' : 'N:' + normName(t); };
  const m = k(s.mutter); let v = k(s.vater);
  if (m && m === v && m[0] === 'S' && !/^S\d/i.test(String(s.generation || '').trim())) v = 'Z:' + m.slice(2);
  return [m, v];
}
function genetik(opt = {}) {
  const tiefeM = new Map(), kinM = new Map(), antM = new Map(), elM = new Map();
  const eltern = id => {
    if (elM.has(id)) return elM.get(id);
    let r;
    const t = knotenTyp(id);
    if (t === 'P') {
      const p = finde('pflanzen', id), c = finde('chargen', p?.chargeId);
      r = [c?.mutterId, c?.vaterId].map(x => finde('pflanzen', x) ? x : '');
      if (!r.some(Boolean)) r = rezept(sorteVonKnoten(id));
    } else r = t === 'N' ? ['', ''] : rezept(finde('sorten', id.slice(2)));
    elM.set(id, r);
    return r;
  };
  const tiefe = (id, weg = []) => {
    if (!id || weg.includes(id)) return 0;
    if (!tiefeM.has(id)) tiefeM.set(id, Math.max(-1, ...eltern(id).filter(Boolean).map(p => tiefe(p, [...weg, id]))) + 1);
    return tiefeM.get(id);
  };
  const sorteKey = id => { const t = knotenTyp(id); if (t === 'N') return id; const s = sorteVonKnoten(id); return s ? 'S:' + s.id : ''; };
  const psi = key => opt.psi !== undefined ? opt.psi : key[0] === 'S' ? psiVon(finde('sorten', key.slice(2))) : .25;
  // Verwandtschaftskoeffizient nach Wright: Inzuchtkoeffizient der Nachkommen von x und y
  const kin = (x, y, n = 0) => {
    if (!x || !y || n > 40) return 0;
    const k = x < y ? `${x}|${y}` : `${y}|${x}`;
    if (kinM.has(k)) return kinM.get(k);
    let r;
    const ex = eltern(x).filter(Boolean), ey = eltern(y).filter(Boolean);
    if (x === y) { const [m, f] = eltern(x); r = .5 * (1 + (m && f ? kin(m, f, n + 1) : 0)); }
    else if (!ex.length && !ey.length) { const a = sorteKey(x), b = sorteKey(y); r = a && a === b ? psi(a) : 0; }
    else { const [a, b] = tiefe(x) >= tiefe(y) ? [x, y] : [y, x]; r = eltern(a).filter(Boolean).reduce((s, p) => s + .5 * kin(p, b, n + 1), 0); }
    kinM.set(k, r);
    return r;
  };
  const anteile = id => {
    if (antM.has(id)) return antM.get(id);
    antM.set(id, {});
    const e = eltern(id).filter(Boolean), r = {};
    if (!e.length) r[(knotenTyp(id) === 'P' ? elternName(id) : knotenName(id)) || 'unbekannt'] = 1;
    else { for (const p of e) for (const [k, v] of Object.entries(anteile(p))) r[k] = (r[k] || 0) + v * .5; if (e.length === 1) r.unbekannt = .5; }
    antM.set(id, r);
    return r;
  };
  const vorfahren = (id, s = new Set()) => { if (!id || s.has(id)) return s; s.add(id); eltern(id).forEach(p => vorfahren(p, s)); return s; };
  // Sorten der Gründer: wer gemeinsame Sorten hat, ist darüber verwandt
  const gruender = (id, s = new Set(), weg = new Set()) => { if (!id || weg.has(id)) return s; weg.add(id); const e = eltern(id).filter(Boolean); if (!e.length) { const k = sorteKey(id); if (k) s.add(k); } else e.forEach(p => gruender(p, s, weg)); return s; };
  return { eltern, tiefe, kin, anteile, vorfahren, gruender, sorteKey };
}
const mischAnteile = (a, b) => { const r = {}; for (const x of [a, b]) for (const [k, v] of Object.entries(x)) r[k] = (r[k] || 0) + v * .5; return r; };
const anteilText = a => Object.entries(a).filter(([, v]) => v >= .005).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} ${fmt(v * 100, v * 100 % 1 ? 1 : 0)}${NB}%`).join(', ');
const prozentF = f => `${fmt(f * 100, f < .1 || (f * 100) % 1 ? 1 : 0)}${NB}%`;
function einstufung(F) {
  if (F <= 0) return ['keine Verwandtschaft erfasst', 'ok'];
  if (F < .0625) return ['entfernt verwandt', 'ok'];
  if (F < .125) return ['etwa wie Cousins', 'mittel'];
  if (F < .25) return ['zwischen Halbgeschwistern und Geschwistern', 'hoch'];
  if (F < .5) return ['wie Geschwister oder enger', 'hoch'];
  return ['wie eine Selbstung', 'hoch'];
}

/* ---------- Autoflower als rezessives Merkmal ----------
   Annahme: ein Gen, „ja“ = aa, „Träger“ = Aa, „nein“ = AA (reinerbig photoperiodisch, solange nichts anderes bekannt ist).
   Wer als „nein“ markiert ist und Eltern mit Autoflower hat, kann auch Träger sein. Das rechnet die Funktion aus den Eltern aus. */
function autoGenotyp(id, memo = new Map(), weg = new Set()) {
  if (memo.has(id)) return memo.get(id);
  const p = finde('pflanzen', id);
  if (!p || weg.has(id)) return null;
  weg.add(id);
  let r = null, prior = null;
  const c = finde('chargen', p.chargeId), m = finde('pflanzen', c?.mutterId) ? c.mutterId : '', v = finde('pflanzen', c?.vaterId) ? c.vaterId : '';
  if (m && v) {
    const gm = autoGenotyp(m, memo, new Set(weg)), gv = autoGenotyp(v, memo, new Set(weg));
    if (gm && gv) { const a = gm.aa + gm.Aa / 2, b = gv.aa + gv.Aa / 2; prior = { aa: a * b, Aa: a * (1 - b) + (1 - a) * b, AA: (1 - a) * (1 - b) }; }
  }
  const au = autoVon(p);
  if (au === 'ja') r = { aa: 1, Aa: 0, AA: 0 };
  else if (au === 'traeger') r = { aa: 0, Aa: 1, AA: 0 };
  else if (au === 'nein') { const rest = prior ? prior.Aa + prior.AA : 0; r = rest > 0 ? { aa: 0, Aa: prior.Aa / rest, AA: prior.AA / rest } : { aa: 0, Aa: 0, AA: 1 }; }
  else r = prior;
  memo.set(id, r);
  return r;
}
// Erwarteter Anteil Autoflower und Träger unter den Nachkommen zweier Pflanzen
function autoErwartung(mid, vid) {
  if (knotenTyp(mid) !== 'P' || knotenTyp(vid) !== 'P') return null;
  const gm = autoGenotyp(mid), gv = autoGenotyp(vid);
  if (!gm || !gv) return null;
  const a = gm.aa + gm.Aa / 2, b = gv.aa + gv.Aa / 2;
  return { auto: a * b, traeger: a * (1 - b) + (1 - a) * b };
}
// Passt die gezählte Spaltung zur Erwartung? (Binomial, etwa 95 %)
function spaltungUrteil(n, k, p) {
  if (n < 8) return ['zu wenige Pflanzen', 'mittel'];
  if (p >= .999) return k === n ? ['einheitlich, wie erwartet', 'ok'] : ['spaltet noch', 'hoch'];
  if (p <= .001) return k === 0 ? ['keine Autos, wie erwartet', 'ok'] : ['Autos trotz Erwartung 0 %', 'hoch'];
  const sd = Math.sqrt(n * p * (1 - p));
  return Math.abs(k - n * p) <= 2 * sd ? ['passt zur Erwartung', 'ok'] : ['weicht ab', 'hoch'];
}

/* ---------- Planer ---------- */
const pflanzeLabel = p => `${p.name} (${p.durchgang})${p.geschlecht && p.geschlecht !== 'unbekannt' ? ', ' + p.geschlecht : ''}`;
const knotenOk = id => knotenTyp(id) === 'P' ? !!finde('pflanzen', id) : knotenTyp(id) === 'Z' && !!finde('sorten', id.slice(2));
function planOptionen(wert) {
  const o = (v, t) => `<option value="${esc(v)}" ${v === wert ? 'selected' : ''}>${esc(t)}</option>`;
  return `<option value="">bitte wählen</option><optgroup label="Pflanzen">${D.pflanzen.map(p => o(p.id, pflanzeLabel(p))).join('')}</optgroup>` +
    (D.sorten.length ? `<optgroup label="Sorten (eine Pflanze aus diesen Samen)">${D.sorten.map(s => o('Z:' + s.id, s.name + (s.generation ? ' ' + s.generation : ''))).join('')}</optgroup>` : '');
}
function vaterKandidaten(mid) {
  const andere = D.pflanzen.filter(p => p.id !== mid && p.selektion !== 'aussortiert');
  const pool = andere.filter(p => ['männlich', 'reversiert'].includes(p.geschlecht) || pollenDa(p.id));
  return { liste: pool.length ? pool : andere, gefiltert: pool.length > 0 };
}
// Vorschlag für die Generation der Nachkommen
function generationKnoten(G, a, b) {
  if (knotenTyp(a) === 'P' && knotenTyp(b) === 'P') return a === b ? 'S1' : generation(a, b);
  if (a === b) return 'F2';
  for (const [x, y] of [[a, b], [b, a]]) if (G.eltern(x).some(p => p && G.sorteKey(p) === G.sorteKey(y))) {
    const bx = /^BX(\d+)$/.exec(sorteVonKnoten(x)?.generation || '');
    return `BX${bx ? Number(bx[1]) + 1 : 1}`;
  }
  return 'F1';
}
function kreuzungsKarte(G, mid, vid) {
  const typV = knotenTyp(vid), gleicheSorte = typV === 'Z' && vid === mid;
  const vk = gleicheSorte ? 'S:' + vid.slice(2) : vid;                 // zweite Pflanze derselben Sorte: anderer Knoten
  const m = knotenTyp(mid) === 'P' ? finde('pflanzen', mid) : null, v = typV === 'P' ? finde('pflanzen', vid) : null;
  const F = G.kin(mid, vk), [text, stufe] = einstufung(F);
  const Fmax = genetik({ psi: .5 }).kin(mid, vk);                       // falls es dieselbe Pflanze oder ein Klon ist
  const vm = G.vorfahren(mid), vv = G.vorfahren(vk);
  const namen = new Set([...vm].filter(x => vv.has(x) && x !== mid && x !== vk).sort((a, b) => G.tiefe(b) - G.tiefe(a)).map(knotenName));
  const sm = G.gruender(mid), sv = G.gruender(vk), sorten = [...sm].filter(x => sv.has(x));
  sorten.forEach(k => namen.add(knotenName(k)));
  const hinweise = [];
  if (m?.geschlecht === 'männlich') hinweise.push(`${esc(m.name)} ist als männlich markiert und trägt keine Samen.`);
  if (v?.geschlecht === 'weiblich') hinweise.push(`${esc(v.name)} ist als weiblich markiert. Pollen gibt es nur nach Reversion.`);
  if (v && mid !== vid && !pollenDa(vid)) hinweise.push(`Für ${esc(v.name)} liegt kein Pollen im Lager.`);
  if (m?.selektion === 'aussortiert' || v?.selektion === 'aussortiert') hinweise.push('Eine der Pflanzen ist als aussortiert markiert.');
  if (sorten.length && Fmax - F > .005) hinweise.push(`Die Verwandtschaft kommt über ${esc(sorten.map(knotenName).join(', '))}. Gerechnet ist mit einer anderen Pflanze dieser Sorte (${prozentF(F)}). Nimmst du dieselbe Pflanze oder einen Klon davon, steigt die Inzucht auf ${prozentF(Fmax)}. Wie einheitlich eine Sorte ist, stellst du bei der Sorte ein.`);
  if (F === 0 && !sorten.length && !namen.size) hinweise.push('Es sind keine gemeinsamen Vorfahren erfasst. Trage bei den Sorten Mutter und Vater ein, dann rechnet der Planer mit der echten Abstammung.');
  const ae = photoAn() ? autoErwartung(mid, vk) : null, pm = m ? autoVon(m) : '', pv = v ? autoVon(v) : '';
  if ((pm === 'ja' && pv === 'nein') || (pm === 'nein' && pv === 'ja')) hinweise.push('Autoflower × photoperiodisch: Die F1 blüht photoperiodisch, die Pflanzen tragen das Autoflower-Gen aber weiter. Erst in der F2 (F1 untereinander) sind rund 25 % autoflowering. Schneller geht es mit einer Rückkreuzung auf die Autoflower-Seite: Dann sind etwa 50 % autoflowering.');
  if (ae && ae.auto > 0 && ae.auto < 1 && !hinweise.some(h => h.startsWith('Autoflower ×'))) hinweise.push(`Die Eltern liefern etwa ${prozentF(ae.auto)} Autoflower. Plane mindestens ${Math.ceil(Math.log(.05) / Math.log(1 - ae.auto))} Pflanzen ein, damit mit etwa 95 % Wahrscheinlichkeit mindestens eine Autoflower dabei ist.`);
  const karte = (t, w, k) => `<div><dt>${t}</dt><dd>${w}</dd><span>${k}</span></div>`;
  const genText = gleicheSorte ? 'Geschwisterkreuzung' : mid === vid ? 'Selbstung' : 'Vorschlag';
  return `<dl class="kennzahlen">
      ${karte('Inzucht der Nachkommen', prozentF(F), `<span class="einstufung ${stufe}">${text}</span>`)}
      ${karte('Erwartete Generation', generationKnoten(G, mid, vid), genText)}
      ${karte('Gemeinsame Herkunft', namen.size, esc([...namen].slice(0, 3).join(', ')) || 'keine erfasst')}
      ${karte('Erwartete Genanteile', '', anteilText(gleicheSorte ? G.anteile(mid) : mischAnteile(G.anteile(mid), G.anteile(vid))))}
      ${ae ? karte('Autoflower in den Nachkommen', prozentF(ae.auto), ae.traeger > .005 ? `dazu ${prozentF(ae.traeger)} Träger` : 'ohne Träger') : ''}</dl>
    ${hinweise.map(h => `<p class="karte hinweis">${h}</p>`).join('')}
    ${m && v && mid !== vid && pollenDa(vid) ? `<p><button class="haupt" data-bestm="${esc(mid)}" data-bestv="${esc(vid)}">Bestäubung daraus anlegen</button></p>` : ''}`;
}
const AUSGEWOGEN = 20; // Punkte Abzug je 1,0 Inzucht: 25 % Inzucht kosten 5 Notenpunkte
function partnerTabelle(G, mid) {
  const { liste, gefiltert } = vaterKandidaten(mid);
  if (!liste.length) return '';
  const wert = z => (da(z.note) ? z.note : 5) - AUSGEWOGEN * z.F;
  const zeilen = liste.map(p => ({ p, F: G.kin(mid, p.id), a: mischAnteile(G.anteile(mid), G.anteile(p.id)), note: planNote(p), pollen: pollenAlter(p.id) }))
    .sort(planSort === 'note' ? (x, y) => (da(y.note) ? y.note : -1) - (da(x.note) ? x.note : -1) || x.F - y.F : planSort === 'ausgewogen' ? (x, y) => wert(y) - wert(x) : (x, y) => x.F - y.F || (da(y.note) ? y.note : 0) - (da(x.note) ? x.note : 0));
  const sortText = { inzucht: 'der geringsten Inzucht', note: 'der besten Note', ausgewogen: `Note abzüglich Inzucht (${AUSGEWOGEN / 4} Punkte je 25 %)` }[planSort];
  return `<div class="auswkopf"><h2>Mögliche Väter für ${esc(knotenName(mid))}</h2><label class="wahl"><span>sortiert nach</span><select id="plansort">${[['inzucht','Inzucht'],['note','Note'],['ausgewogen','ausgewogen']].map(([k, l]) => `<option value="${k}" ${k === planSort ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="leise">${gefiltert ? 'Pflanzen, die als männlich oder reversiert markiert sind oder Pollen im Lager haben.' : 'Keine Pflanze ist als männlich markiert oder hat Pollen im Lager, deshalb stehen alle Pflanzen in der Liste.'} Reihenfolge nach ${sortText}. Die Note setzt sich aus Ernte und Selektion zusammen.</p>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Vater</th><th>Geschlecht</th><th class="zahl">Inzucht</th><th>Genanteile</th><th class="zahl">Note</th><th>Pollen</th><th></th></tr></thead><tbody>
    ${zeilen.map(({ p, F, a, note, pollen }) => `<tr><td><b>${esc(p.name)}</b><small class="leise block">${esc(p.durchgang)}</small></td><td>${esc(p.geschlecht || 'unbekannt')}</td>
      <td class="zahl"><span class="einstufung ${einstufung(F)[1]}">${prozentF(F)}</span></td><td class="breit">${anteilText(a)}</td><td class="zahl">${da(note) ? fmt(note, 1) : ''}</td>
      <td>${pollen === null ? '<span class="leise">–</span>' : `${pollen}${NB}Tage alt`}</td><td><button data-planvater="${esc(p.id)}">Berechnen</button></td></tr>`).join('')}</tbody></table></div>`;
}
const TIPPS_ZAHLEN = [['Selbstung (S1)', '50 %'], ['Eltern × Kind, Vollgeschwister, Rückkreuzung BX1 auf einen Elternteil', '25 %'], ['Halbgeschwister, Onkel × Nichte', '12,5 %'], ['Cousins ersten Grades', '6,25 %']];
function tippsZucht() {
  return klappe('tipps-zucht', '<b>So wird gerechnet, und Tipps</b>', `
    <p>Die <b>Inzucht der Nachkommen</b> ist der Verwandtschaftskoeffizient der beiden Eltern nach Wright: die Wahrscheinlichkeit, dass ein Gen in den Nachkommen von beiden Eltern aus demselben Vorfahren stammt. Der Planer folgt dazu dem Stammbaum durch alle Generationen.</p>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Paarung</th><th class="zahl">Inzucht der Nachkommen</th></tr></thead><tbody>${TIPPS_ZAHLEN.map(([a, b]) => `<tr><td>${a}</td><td class="zahl">${b}</td></tr>`).join('')}</tbody></table></div>
    <h3>Sorten und Generationen</h3>
    <ul>
      <li><b>0 % heißt nur „nichts erfasst“.</b> Trage bei jeder Sorte Mutter und Vater ein (Namen aus deiner Sortenliste). Dann kennt der Planer zum Beispiel Hidden Berry Freak als Kreuzung aus Frosty’s Auto Freak und Granite Haze und rechnet eine Rückkreuzung auf Granite Haze richtig.</li>
      <li><b>Dieselbe Sorte ist nicht dieselbe Pflanze.</b> Zwei Pflanzen einer Sorte sind verwandt, aber nicht identisch. Ein Beispiel: Hidden Berry Freak × eine andere Granite Haze ergibt etwa 12,5 %, mit derselben Pflanze oder einem Klon 25 %. Der Planer zeigt beide Werte.</li>
      <li><b>Mehrere Generationen derselben Sorte:</b> Lege jede Generation als eigene Sorte an, zum Beispiel „Hidden Berry Freak F1“ und „Hidden Berry Freak F2“. Bei der F2 trägst du als Mutter und Vater die F1 ein. Der Knopf „Folgegeneration anlegen“ an der Sorte erledigt das. Eine F2 aus zwei verschiedenen F1-Pflanzen hat 25 % Inzucht, eine S1 (Selbstung) 50 %.</li>
      <li><b>Genanteile sind Mittelwerte.</b> Eine BX1 hat im Schnitt 75 % der Rückkreuzungssorte, die einzelne Pflanze kann abweichen. Mit mehr Pflanzen und Selektion kommst du näher an dein Ziel.</li></ul>
    <h3>Praxis</h3>
    <ul>
      <li>Cannabis ist ein Fremdbefruchter. Enge Inzucht kann Vitalität und Ertrag kosten. Halte sie niedrig, solange du keine Linie festigen willst, und selektiere dabei streng.</li>
      <li>Je mehr Pflanzen du pro Kreuzung auswertest, desto verlässlicher findest du die besten. Mit wenigen Pflanzen entscheidet oft der Zufall.</li>
      <li>Eine Sorte zu festigen dauert viele Generationen mit vielen Pflanzen. Notiere Selektion und Pollen sauber, sonst fehlt später die Abstammung.</li>
      ${photoAn() ? '<li>Autoflower gilt als einfach rezessives Merkmal. Autoflower × photoperiodisch: Die F1 blüht photoperiodisch, in der F2 sind rund 25 % autoflowering. Um das Merkmal zu behalten, kreuze auf die Autoflower-Seite zurück und wähle die Pflanzen mit dem Merkmal.</li>' : '<li>Kreuzt du zwei Autoflower, bleiben die Nachkommen Autoflower. Achte bei der Selektion auf Blütebeginn und Zeit bis zur Ernte: Je einheitlicher die Tage, desto stabiler die Linie.</li>'}
      <li>Feminisierte Samen über viele Generationen vermehren erhöht das Risiko für Zwitter. Prüfe Nachkommen unter Stress und sortiere Auffällige aus.</li></ul>`);
}
function reiterPlaner() {
  if (!D.pflanzen.length && !D.sorten.length) return '<p class="karte">Lege zuerst Pflanzen oder Sorten an, dann kannst du Kreuzungen planen.</p>';
  const G = genetik();
  if (!knotenOk(planMutter)) planMutter = (D.pflanzen.find(p => p.geschlecht === 'weiblich') || neuesteZuerst()[0])?.id || (D.sorten[0] ? 'Z:' + D.sorten[0].id : '');
  if (planVater && !knotenOk(planVater)) planVater = '';
  return `<div class="karte"><div class="raster">
      <label>Mutter<select id="planmutter">${planOptionen(planMutter)}</select></label>
      <label>Vater<select id="planvater">${planOptionen(planVater)}</select></label></div>
    <p class="leise">Wähle Pflanzen oder Sorten. Dieselbe Pflanze auf beiden Seiten ergibt eine Selbstung. Die Abstammung kommt aus Saatgut und Sorten.</p></div>
    ${planVater ? kreuzungsKarte(G, planMutter, planVater) : ''}
    ${planMutter ? partnerTabelle(G, planMutter) : ''}
    ${tippsZucht()}`;
}

/* ---------- Linien ---------- */
function autoZelle(ch) {
  if (!ch || !photoAn()) return '';
  const ps = D.pflanzen.filter(p => p.chargeId === ch.id && autoVon(p)), k = ps.filter(p => autoVon(p) === 'ja').length, n = ps.length;
  if (!n) return '';
  const ae = finde('pflanzen', ch.mutterId) && finde('pflanzen', ch.vaterId) ? autoErwartung(ch.mutterId, ch.vaterId) : null;
  const u = ae ? spaltungUrteil(n, k, ae.auto) : null;
  return `${k} von ${n}${ae ? `, erwartet ${prozentF(ae.auto)}` : ''}${u ? `<small class="block"><span class="einstufung ${u[1]}">${u[0]}</span></small>` : ''}`;
}
function reiterLinien() {
  if (!D.chargen.length && !D.sorten.length) return '<p class="karte">Noch kein Saatgut. Sobald eine Bestäubung Samen hat oder du Saatgut anlegst, erscheinen hier die Linien.</p>';
  const G = genetik();
  const ohneSorte = D.chargen.filter(c => !finde('sorten', c.sorteId));
  const zeilen = [...D.sorten.map(s => ({ s, c: D.chargen.filter(c => c.sorteId === s.id) })).filter(({ s, c }) => c.length || s.mutter || s.vater), ...ohneSorte.map(c => ({ s: { id: '', name: c.name, generation: '' }, c: [c] }))].flatMap(({ s, c }) => (c.length ? c : [null]).map(ch => {
    const knoten = 'Z:' + s.id, [pm, pv] = ch ? [finde('pflanzen', ch.mutterId) ? ch.mutterId : '', finde('pflanzen', ch.vaterId) ? ch.vaterId : ''] : ['', ''];
    const kreuzung = pm && pv, el = G.eltern(knoten).filter(Boolean), viaSorte = !kreuzung && el.length === 2;
    const m = kreuzung ? pm : viaSorte ? G.eltern(knoten)[0] : '', v = kreuzung ? pv : viaSorte ? G.eltern(knoten)[1] : '';
    const pfl = ch ? D.pflanzen.filter(p => p.chargeId === ch.id) : [];
    return { s, ch, m, v, kreuzung: kreuzung || viaSorte, F: (kreuzung || viaSorte) ? G.kin(m, v) : null,
      tiefe: (kreuzung || viaSorte) ? 1 + Math.max(G.tiefe(m), G.tiefe(v)) : 0,
      a: kreuzung ? mischAnteile(G.anteile(m), G.anteile(v)) : s.id ? G.anteile(knoten) : { [s.name]: 1 }, n: pfl.length, w: pfl.filter(p => p.geschlecht === 'weiblich').length, mn: pfl.filter(p => ['männlich', 'reversiert'].includes(p.geschlecht)).length };
  })).sort((a, b) => a.tiefe - b.tiefe || a.s.name.localeCompare(b.s.name, 'de'));
  return `<div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Sorte, Saatgut</th><th>Generation</th><th>Eltern</th><th class="zahl">Inzucht</th><th>Genanteile</th><th class="zahl">Keimrate</th><th>Pflanzen</th>${photoAn() ? '<th>Autoflower</th>' : ''}</tr></thead><tbody>
    ${zeilen.map(z => `<tr><td><b>${esc(z.s.name)}</b>${z.ch && z.ch.name !== z.s.name ? `<small class="leise block">${esc(z.ch.name)}</small>` : ''}</td><td>${esc(z.s.generation || '') || '<span class="leise">–</span>'}</td>
      <td class="breit">${z.kreuzung ? `${esc(kurz(z.m))} × ${esc(kurz(z.v))}` : '<span class="leise">Gründer, keine Eltern erfasst</span>'}</td>
      <td class="zahl">${z.F === null ? '' : `<span class="einstufung ${einstufung(z.F)[1]}">${prozentF(z.F)}</span>`}</td><td class="breit">${anteilText(z.a)}</td><td class="zahl">${z.ch && Number(z.ch.getestet) > 0 ? fmt(Number(z.ch.gekeimt || 0) / Number(z.ch.getestet) * 100, 0) + NB + '%' : ''}</td><td>${z.n ? `${z.n}${z.w || z.mn ? ` (${z.w} w, ${z.mn} m)` : ''}` : ''}</td>${photoAn() ? `<td>${autoZelle(z.ch)}</td>` : ''}</tr>`).join('')}</tbody></table></div>
    <p class="leise">Die Inzucht gilt für die Nachkommen der Kreuzung. Genanteile zeigen, wie viel einer Gründersorte in einer Linie steckt: Eine Rückkreuzung (BX1) auf die Mutterlinie hat zum Beispiel 75 % davon.</p>
    ${bxRechner()}`;
}

// Wiederholte Rückkreuzung auf dieselbe, nicht verwandte Pflanze: Anteil der Zielsorte und Inzucht je Schritt
function bxRechner() {
  let F = 0;
  const zeilen = [1, 2, 3, 4, 5, 6].map(n => { F = .5 * (.5 + F); return { n, anteil: 1 - .5 ** (n + 1), F }; });
  return `<h2>Rückkreuzungs-Rechner</h2>
    <div class="tabwrap"><table class="tagebuchtabelle"><thead><tr><th>Generation</th><th class="zahl">Anteil der Zielsorte</th><th class="zahl">Inzucht</th></tr></thead><tbody>
    ${zeilen.map(z => `<tr><td><b>BX${z.n}</b></td><td class="zahl">${fmt(z.anteil * 100, 1)}${NB}%</td><td class="zahl"><span class="einstufung ${einstufung(z.F)[1]}">${fmt(z.F * 100, 1)}${NB}%</span></td></tr>`).join('')}</tbody></table></div>
    <p class="leise">Gilt, wenn jedes Mal dieselbe Pflanze (oder ein Klon) als Rückkreuzungselter dient: Mit jeder Rückkreuzung nähert sich die Linie der Zielsorte, die Inzucht steigt aber mit. Bei einer anderen Pflanze derselben Sorte liegt sie niedriger.</p>`;
}

/* ---------- Selektion ---------- */
function reiterSelektion() {
  const alle = waehleDurchgang();
  if (!alle.length) return '<p class="karte">Noch keine Pflanzen.</p>';
  const G = genetik();
  let ps = D.pflanzen.filter(p => p.durchgang === durchgang).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  if (selSort === 'note') ps = [...ps].sort((a, b) => (da(planNote(b)) ? planNote(b) : -1) - (da(planNote(a)) ? planNote(a) : -1));
  const zaehl = (f, w) => ps.filter(p => ((f === 'auto' ? autoVon(p) : p[f]) || (f === 'geschlecht' ? 'unbekannt' : f === 'auto' ? '' : 'offen')) === w).length;
  return `<div class="auswkopf"><label>Durchgang<select id="durchgang">${alle.map(d => `<option ${d === durchgang ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>
      <label class="wahl"><span>Reihenfolge</span><select id="selsort">${[['name','Name'],['note','Note']].map(([k, l]) => `<option value="${k}" ${k === selSort ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="leise">${ps.length} Pflanzen: ${zaehl('geschlecht', 'weiblich')} weiblich, ${zaehl('geschlecht', 'männlich')} männlich, ${zaehl('geschlecht', 'reversiert')} reversiert, ${zaehl('geschlecht', 'unbekannt')} unbekannt. Entscheidung: ${zaehl('selektion', 'behalten')} behalten, ${zaehl('selektion', 'aussortiert')} aussortiert, ${zaehl('selektion', 'offen')} offen. Merkmale bewertest du von 1 bis 10. ${photoAn() ? `Autoflower: ${zaehl('auto', 'ja')} ja, ${zaehl('auto', 'nein')} nein, ${zaehl('auto', 'traeger')} Träger.` : ''}</p>
    <form data-form="selektion">${ps.map(p => { const n = planNote(p), F = G.kin(G.eltern(p.id)[0], G.eltern(p.id)[1]);
      return `<div class="karte selkarte"><div class="selkopf"><b>${esc(p.name)}</b> <span class="leise">${esc([...new Set([finde('sorten', p.sorteId)?.name, finde('chargen', p.chargeId)?.name, p.status].filter(Boolean))].join(', '))}${da(n) ? `, Note ${fmt(n, 1)}` : ''}${G.eltern(p.id).every(Boolean) ? `, Inzucht ${prozentF(F)}` : ''}</span></div>
      <div class="raster"><label>Geschlecht<select name="g_${esc(p.id)}">${GESCHLECHT.map(g => `<option ${g === (p.geschlecht || 'unbekannt') ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label>Entscheidung<select name="e_${esc(p.id)}">${SELEKTION.map(g => `<option ${g === (p.selektion || 'offen') ? 'selected' : ''}>${g}</option>`).join('')}</select></label></div>
      <div class="raster">${autoAuswahl('a_' + p.id, p)}
        ${feld('Blütebeginn', `name="b_${esc(p.id)}"`, p.bluete || '', 'date')}
        <label>Wuchs<select name="w_${esc(p.id)}">${WUCHS.map(([k, l]) => `<option value="${k}" ${k === (p.wuchs || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="raster selzahlen">${SELMERKMALE.map(([k, l]) => `<label>${l}<input name="m_${k}_${esc(p.id)}" inputmode="decimal" value="${esc(p.sel?.[k] ?? '')}"></label>`).join('')}</div>
      ${feld('Merkmale und Notiz', `name="n_${esc(p.id)}" placeholder="Harz, Geruch, Wuchsform"`, p.selektionsnotiz || '')}</div>`; }).join('')}
      <div class="leistenfuss"><button class="haupt">Selektion speichern</button></div></form>`;
}
async function selektionSpeichern(w) {
  const ids = D.pflanzen.filter(p => 'g_' + p.id in w).map(p => p.id);
  for (const id of ids) for (const [k, l] of SELMERKMALE) {
    const v = w[`m_${k}_${id}`];
    if (keineZahl(v) || (zahl(v) !== '' && !(zahl(v) >= 1 && zahl(v) <= 10))) { melde(`${finde('pflanzen', id).name}: ${l} muss zwischen 1 und 10 liegen.`); return false; }
  }
  return speichern(() => { for (const id of ids) {
    const p = finde('pflanzen', id), g = w['g_' + id], e = w['e_' + id];
    p.geschlecht = GESCHLECHT.includes(g) ? g : 'unbekannt'; p.selektion = SELEKTION.includes(e) ? e : 'offen'; p.selektionsnotiz = (w['n_' + id] || '').trim();
    const au = w['a_' + id], wu = w['w_' + id], bl = w['b_' + id];
    if (('a_' + id) in w) p.auto = AUTOWERTE.some(a => a[0] === au) ? au : ''; p.wuchs = WUCHS.some(a => a[0] === wu) ? wu : ''; p.bluete = /^\d{4}-\d\d-\d\d$/.test(bl || '') ? bl : '';
    p.sel = Object.fromEntries(SELMERKMALE.map(([k]) => [k, zahl(w[`m_${k}_${id}`])]).filter(([, v]) => v !== ''));
  } });
}

function planerKlick(d) {
  if (d.planvater !== undefined) { planVater = d.planvater; zeige(); scrollTo(0, 0); }
  else if (d.bestv) {
    // Neue Bestäubung mit Mutter und dem ersten vorhandenen Pollen des Vaters vorbelegen
    const po = D.pollen.find(x => x.spenderId === d.bestv && x.vorrat === 'vorhanden');
    bestVorlage = { name: `${kurz(d.bestm)} × ${kurz(d.bestv)}`, mutterId: d.bestm, pollenId: po?.id || '' };
    offen.add('neu-best'); zuchtReiter = 'Bestäubungen'; zeige(); scrollTo(0, 0);
  } else return false;
  return true;
}
$('#app').addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'planmutter') { planMutter = t.value; zeige(); }
  if (t.id === 'planvater') { planVater = t.value; zeige(); }
  if (t.id === 'plansort') { planSort = t.value; zeige(); }
  if (t.id === 'selsort') { selSort = t.value; zeige(); }
});
