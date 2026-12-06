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
      ${feld('Mutter', 'name="mutter" list="elternliste"', s.mutter || '')}${feld('Vater', 'name="vater" list="elternliste"', s.vater || '')}${feld('Generation', 'name="generation" placeholder="F1, S1, BX1"', s.generation || '')}</div>
    <label>Beschreibung<textarea name="beschreibung" rows="2">${esc(s.beschreibung)}</textarea></label>
    ${bildFeld('bild', 'Sortenbild', s.bild)}
    <button class="haupt">${s.id ? 'Sorte speichern' : 'Sorte anlegen'}</button>${s.id ? ` <button type="button" data-stammweg="${esc(s.id)}" data-aus="sorten">Löschen</button>` : ''}</form>`;
}
function reiterSorten() {
  const karte = (s, i) => {
    const k = 'so-' + s.id, eltern = [s.mutter, s.vater].filter(Boolean).map(esc).join(' × ');
    return `<details class="sorte" data-merk="${esc(k)}" ${offen.has(k) ? 'open' : ''}><summary>${bildOder(s.bild, s.kuerzel || s.name, `var(--f${i % 6})`)}
      <span class="text"><b>${esc(s.name)}</b>${s.generation ? ` <span class="marke-status">${esc(s.generation)}</span>` : ''}
      <span class="leise block">${eltern || esc(s.zuechter) || 'ohne Angaben'}</span></span></summary><div class="innen">${sorteForm(s)}</div></details>`;
  };
  return `<datalist id="elternliste">${D.sorten.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>
    ${klappe('neu-sorte', '<b>Neue Sorte</b>', sorteForm({}))}
    <div class="galerie">${D.sorten.map(karte).reverse().join('')}</div>`;
}
async function sorteSpeichern(id, w) {
  w.name = w.name.trim();
  if (!w.name || D.sorten.some(s => s.id !== id && s.name.toLowerCase() === w.name.toLowerCase())) {
    melde(w.name ? 'Eine Sorte mit diesem Namen gibt es schon.' : 'Bitte einen Namen eingeben.');
    return false;
  }
  const ok = await speichern(() => {
    const s = finde('sorten', id);
    s ? Object.assign(s, w) : D.sorten.push({ id, ...w });
  });
  if (ok) offen.delete('neu-sorte');
  return ok;
}
