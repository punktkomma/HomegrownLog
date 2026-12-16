'use strict';
// Darstellung: automatisch (wie das Gerät), hell oder dunkel. Die Wahl gilt pro Gerät und wird vor dem ersten Zeichnen gesetzt.
const MODI = [['auto', 'Automatisch (wie das Gerät)'], ['hell', 'Hell'], ['dunkel', 'Dunkel']];
let modusWahl = 'auto';
try { const m = localStorage.getItem('grownlog-modus'); if (m === 'hell' || m === 'dunkel') modusWahl = m; } catch {}
const systemDunkel = matchMedia('(prefers-color-scheme: dark)');
let druckModus = false; // beim Drucken immer hell
const istDunkel = () => !druckModus && (modusWahl === 'dunkel' || (modusWahl === 'auto' && systemDunkel.matches));
function modusAnwenden() {
  const dunkel = istDunkel();
  document.documentElement.dataset.modus = dunkel ? 'dunkel' : 'hell';
  const m = document.getElementById('themefarbe');
  if (m) m.content = dunkel ? '#0e0f16' : '#f4f5f7';
  const k = document.getElementById('modusknopf');
  if (k) { const [sym, text] = { auto: ['◐', 'Automatisch'], hell: ['☀', 'Hell'], dunkel: ['☾', 'Dunkel'] }[modusWahl]; k.textContent = `${sym} ${text}`; k.setAttribute('aria-label', `Darstellung: ${text}. Antippen zum Wechseln`); }
  try { if (typeof designAnwenden === 'function' && D) designAnwenden(); } catch {} // Pflanzenfarben hängen vom Modus ab
}
function modusSetzen(m) {
  modusWahl = MODI.some(x => x[0] === m) ? m : 'auto';
  try { localStorage.setItem('grownlog-modus', modusWahl); } catch {}
  modusAnwenden();
}
systemDunkel.addEventListener('change', modusAnwenden);
addEventListener('beforeprint', () => { druckModus = true; modusAnwenden(); });
addEventListener('afterprint', () => { druckModus = false; modusAnwenden(); });
document.documentElement.dataset.modus = istDunkel() ? 'dunkel' : 'hell';
document.addEventListener('DOMContentLoaded', () => {
  modusAnwenden();
  document.getElementById('modusknopf')?.addEventListener('click', () => modusSetzen(MODI[(MODI.findIndex(x => x[0] === modusWahl) + 1) % MODI.length][0]));
});
document.addEventListener('change', ev => { if (ev.target.id === 'modus') modusSetzen(ev.target.value); });
