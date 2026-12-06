'use strict';
// Sorten mit Bild und Abstammung (alles außer dem Namen ist optional)
function sorteFuer(name, extra = {}) {
  let s = D.sorten.find(x => x.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (!s) D.sorten.push(s = { id: neueId(), name: name.trim(), kuerzel:'', zuechter:'' });
  for (const [k, v] of Object.entries(extra)) if (!s[k]) s[k] = v; // Vorhandenes nie überschreiben
  return s.id;
}
const initialen = n => { const t = String(n || '?').trim(), w = t.split(/\s+/); return esc(t.length <= 4 ? t : w.length > 1 ? w.slice(0, 3).map(x => x[0].toUpperCase()).join('') : t.slice(0, 2)); };
const bildOder = (datei, text, farbe) => datei ? `<img class="titelbild" loading="lazy" src="/fotos/${esc(datei)}" alt="">` : `<span class="titelbild leer" style="--pf:${farbe}">${initialen(text)}</span>`;

function sorteForm(s) {
  return `<form data-form="sorte" data-id="${esc(s.id || '')}">
    <div class="raster">${feld('Name *', 'name="name" required', s.name || '')}${feld('Kürzel', 'name="kuerzel"', s.kuerzel || '')}${feld('Züchter', 'name="zuechter"', s.zuechter || '')}
      ${feld('Mutter', 'name="mutter" list="elternliste"', s.mutter || '')}${feld('Vater', 'name="vater" list="elternliste"', s.vater || '')}${feld('Generation', 'name="generation" placeholder="F1, F2, S1, BX1"', s.generation || '')}
      <label>Einheitlichkeit<select name="verwandt">${VERWANDT.map(([k, l]) => `<option value="${k}" ${k === (s.verwandt || '') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${feld('Blüte ab Tag (Soll)', 'name="blueteSoll" inputmode="numeric" placeholder="28"', s.blueteSoll || '')}${feld('Ernte am Tag (Soll)', 'name="ernteSoll" inputmode="numeric" placeholder="77"', s.ernteSoll || '')}</div>
    <p class="leise">Mutter und Vater: Namen aus deiner Sortenliste, damit der Planer die Abstammung kennt. „Einheitlichkeit“ bestimmt, wie eng zwei Pflanzen dieser Sorte verwandt sind. Automatisch richtet sie sich nach der Generation (Standard: wie Geschwister).</p>
    <label>Beschreibung<textarea name="beschreibung" rows="2">${esc(s.beschreibung)}</textarea></label>
    ${bildFeld('bild', 'Sortenbild', s.bild)}
    <button class="haupt">${s.id ? 'Sorte speichern' : 'Sorte anlegen'}</button>${s.id ? ` <button type="button" data-stammweg="${esc(s.id)}" data-aus="sorten">Löschen</button>` : ''}</form>`;
}
function reiterSorten() {
  const karte = (s, i) => {
    const k = 'so-' + s.id, eltern = [s.mutter, s.vater].filter(Boolean).map(esc).join(' × ');
    return `<details class="sorte" data-merk="${esc(k)}" ${offen.has(k) ? 'open' : ''}><summary>${bildOder(s.bild, s.kuerzel || s.name, `var(--f${i % 6})`)}
      <span class="text"><b>${esc(s.name)}</b>${s.generation ? ` <span class="marke-status">${esc(s.generation)}</span>` : ''}
      <span class="leise block">${eltern || esc(s.zuechter) || 'ohne Angaben'}</span></span></summary><div class="innen">${sorteForm(s)}
      <p class="folge"><span class="leise">Folgegeneration anlegen:</span> <button type="button" data-folge="${esc(s.id)}" data-gen="F2">F2 aus zwei Pflanzen</button> <button type="button" data-folge="${esc(s.id)}" data-gen="S1">S1 Selbstung</button></p></div></details>`;
  };
  return `<datalist id="elternliste">${D.sorten.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
    ${klappe('neu-sorte', '<b>Neue Sorte</b>', sorteForm({}))}
    <div class="galerie">${D.sorten.map(karte).reverse().join('')}</div>`;
}
async function sorteSpeichern(id, w) {
  w.name = w.name.trim();
  for (const k of ['blueteSoll', 'ernteSoll']) { w[k] = String(w[k] || '').trim(); if (w[k] && !(Number(w[k]) > 0 && Number(w[k]) < 400)) { melde('Soll-Tage müssen eine Zahl zwischen 1 und 399 sein.'); return false; } }
  if (!w.name || D.sorten.some(s => s.id !== id && s.name.toLowerCase() === w.name.toLowerCase())) {
    melde(w.name ? 'Eine Sorte mit diesem Namen gibt es schon.' : 'Bitte einen Namen eingeben.');
    return false;
  }
  const ok = await speichern(() => {
    const s = finde('sorten', id);
    if (s && s.name !== w.name) for (const x of D.sorten) for (const k of ['mutter', 'vater']) if (normName(x[k]) === normName(s.name)) x[k] = w.name; // Abstammung folgt der Umbenennung
    s ? Object.assign(s, w) : D.sorten.push({ id, ...w });
  });
  if (ok) offen.delete('neu-sorte');
  return ok;
}
