'use strict';
// Name, Logo und Farben anpassen
const STANDARD = { name:'GrownLog', logo:'', akzent:'#4a2fd0', nav:'#12121f', farben:['#4a2fd0','#bd470a','#08755a','#b4245c','#1769aa','#7d6200'] };
const STANDARD_LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="LG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7beaa8"/><stop offset="1" stop-color="#2a9560"/></linearGradient></defs><path fill="url(#LG)" d="M32.0 45.0L28.3 38.0L29.5 36.1L26.4 31.0L28.3 29.1L25.8 24.0L27.9 22.1L26.4 17.0L28.3 15.1L28.3 10.0L29.5 8.1L32.0 3.0L34.5 8.1L35.7 10.0L35.7 15.1L37.6 17.0L36.1 22.1L38.2 24.0L35.7 29.1L37.6 31.0L34.5 36.1L35.7 38.0ZM32.0 45.0L26.1 41.9L26.1 40.0L21.6 37.9L22.0 35.7L17.9 33.4L18.5 31.1L15.1 28.3L15.5 26.1L13.1 22.6L13.1 20.7L12.4 16.0L16.5 18.4L18.3 19.1L20.6 22.6L22.8 23.0L24.2 27.3L26.5 27.6L27.1 32.3L29.3 32.7L29.6 37.7L31.3 38.4ZM32.0 45.0L32.7 38.4L34.4 37.7L34.7 32.7L36.9 32.3L37.5 27.6L39.8 27.3L41.2 23.0L43.4 22.6L45.7 19.1L47.5 18.4L51.6 16.0L50.9 20.7L50.9 22.6L48.5 26.1L48.9 28.3L45.5 31.1L46.1 33.4L42.0 35.7L42.4 37.9L37.9 40.0L37.9 41.9ZM32.0 45.0L26.9 45.6L26.1 44.3L22.2 45.0L21.6 43.3L17.9 43.6L17.4 41.8L14.0 41.4L13.3 39.8L10.3 38.5L9.5 37.3L7.1 34.5L10.8 34.2L12.3 33.9L15.3 35.2L16.9 34.5L19.5 36.7L21.2 35.9L23.6 38.7L25.2 38.0L27.4 41.2L28.8 40.9ZM32.0 45.0L35.2 40.9L36.6 41.2L38.8 38.0L40.4 38.7L42.8 35.9L44.5 36.7L47.1 34.5L48.7 35.2L51.7 33.9L53.2 34.2L56.9 34.5L54.5 37.3L53.7 38.5L50.7 39.8L50.0 41.4L46.6 41.8L46.1 43.6L42.4 43.3L41.8 45.0L37.9 44.3L37.1 45.6ZM32.0 45.0L29.8 47.2L29.0 46.8L27.4 48.6L26.5 48.0L24.8 49.5L23.9 48.8L22.2 49.8L21.3 49.2L19.4 49.6L18.6 49.2L16.4 48.6L18.1 47.1L18.6 46.4L20.5 45.9L21.0 45.0L23.1 45.2L23.6 44.1L25.7 44.7L26.2 43.8L28.4 44.7L29.0 44.0ZM32.0 45.0L35.0 44.0L35.6 44.7L37.8 43.8L38.3 44.7L40.4 44.1L40.9 45.2L43.0 45.0L43.5 45.9L45.4 46.4L45.9 47.1L47.6 48.6L45.4 49.2L44.6 49.6L42.7 49.2L41.8 49.8L40.1 48.8L39.2 49.5L37.5 48.0L36.6 48.6L35.0 46.8L34.2 47.2ZM30.9 44L33.1 44L33.6 61L30.4 61Z"/><path fill="none" stroke="#14583a" stroke-opacity=".38" stroke-width="1.1" stroke-linecap="round" d="M32 44L32.0 12.2M32 44L16.7 22.4M32 44L47.3 22.4M32 44L12.6 36.8M32 44L51.4 36.8M32 44L19.8 47.8M32 44L44.2 47.8"/></svg>'; // Verlauf-ID wird je Einsatzort eindeutig gemacht
const istFarbe = f => /^#[0-9a-f]{6}$/i.test(f || '');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const helligkeit = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const mische = (h, ziel, t) => hex(rgb(h).map((v, i) => v + (rgb(ziel)[i] - v) * t));
// Farbe nur so weit abdunkeln oder aufhellen, dass sie lesbar bleibt
function lesbar(farbe, dunkel) {
  let f = farbe;
  for (let i = 0; i < 20 && (dunkel ? helligkeit(f) < .3 : helligkeit(f) > .17); i++) f = mische(f, dunkel ? '#ffffff' : '#000000', .1);
  return f;
}
// Server und Programmdateien müssen dieselbe Version haben. Sonst läuft noch der alte Server und muss neu gestartet werden.
const versionAbweichung = () => !!VERSION && VERSION !== FRONT_VERSION;
const versionText = () => versionAbweichung() ? `Version ${FRONT_VERSION}, Server noch ${VERSION}: bitte neu starten` : `Version ${FRONT_VERSION}`;
function einstellungen() {
  const e = D.einstellungen || {};
  return {
    name: e.name || STANDARD.name,
    logo: /^[a-f0-9]{24}\.(png|jpg)$/.test(e.logo) ? e.logo : '',
    akzent: istFarbe(e.akzent) ? e.akzent : STANDARD.akzent,
    nav: istFarbe(e.nav) ? e.nav : STANDARD.nav,
    farben: STANDARD.farben.map((f, i) => istFarbe(e.farben?.[i]) ? e.farben[i] : f),
  };
}
const textAuf = (bg, hell = '#ffffff', dunkel = '#12101f') => { const l = helligkeit(bg), k = c => { const x = helligkeit(c); return (Math.max(l, x) + .05) / (Math.min(l, x) + .05); }; return k(hell) >= k(dunkel) ? hell : dunkel; }; // wählt die Textfarbe mit dem höheren Kontrast
function designAnwenden() {
  const e = einstellungen(), dunkel = istDunkel(), s = document.documentElement.style;
  const akzent = lesbar(e.akzent, dunkel);
  s.setProperty('--akzent', akzent);
  s.setProperty('--akzent-text', textAuf(akzent));
  s.setProperty('--weich', `color-mix(in srgb, ${akzent} 14%, var(--karte))`);
  s.setProperty('--navfarbe', e.nav);
  s.setProperty('--navtext', textAuf(e.nav, '#ffffff', '#12121f'));
  e.farben.forEach((f, i) => {
    const flaeche = lesbar(f, false);
    s.setProperty('--f' + i, flaeche);
    s.setProperty('--p' + i, dunkel ? lesbar(f, true) : flaeche);
  });
  document.title = e.name;
  const v = $('#version');
  v.textContent = versionText();
  v.classList.toggle('warnung', versionAbweichung());
  document.querySelectorAll('.marke').forEach((m, i) => m.innerHTML = `${e.logo ? `<img src="/fotos/${e.logo}" alt="">` : STANDARD_LOGO.replaceAll('LG', 'logo' + i)}<span>${esc(e.name).replace(/([a-zäöü])([A-ZÄÖÜ])/g, '$1<wbr>$2')}</span>`);
  $('#favicon').href = e.logo ? `/fotos/${e.logo}` : 'logo.svg';
}

// Bildfeld für Formulare: lädt sofort hoch, gespeichert wird mit dem Formular
function bildFeld(name, titel, datei, png = false) {
  return `<div class="bildfeld"><span class="vorschau">${datei ? `<img src="/fotos/${esc(datei)}" alt="">` : ''}</span>
    <label>${titel}<input type="file" accept="image/*" data-bild="${png ? 'png' : 'jpg'}"></label>
    <input type="hidden" name="${name}" value="${esc(datei || '')}">
    <button type="button" data-bildweg>Bild entfernen</button></div>`;
}
document.addEventListener('change', async ev => {
  const t = ev.target;
  if (!t.dataset?.bild || !t.files[0]) return;
  const box = t.closest('.bildfeld'), senden = t.form.querySelector('button.haupt');
  if (senden) senden.disabled = true;
  try {
    const datei = await fotoHochladen(t.files[0], t.dataset.bild === 'png');
    box.querySelector('input[type=hidden]').value = datei;
    box.querySelector('.vorschau').innerHTML = `<img src="/fotos/${datei}" alt="">`;
    melde('Bild geladen. Noch speichern!');
  } catch { melde('Bild konnte nicht geladen werden.'); }
  if (senden) senden.disabled = false;
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-bildweg]');
  if (!b) return;
  const box = b.closest('.bildfeld');
  box.querySelector('input[type=hidden]').value = '';
  box.querySelector('input[type=file]').value = '';
  box.querySelector('.vorschau').innerHTML = '';
  melde('Bild entfernt. Noch speichern!');
});

function designBlock() {
  const e = einstellungen();
  const farbe = (name, titel, wert) => `<label>${titel}<input type="color" name="${name}" value="${wert}"></label>`;
  return `<h2>Aussehen</h2><div class="karte"><label>Darstellung auf diesem Gerät<select id="modus">${MODI.map(([k, l]) => `<option value="${k}" ${k === modusWahl ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <p class="leise">Hell, dunkel oder wie das Gerät. Gilt nur hier und wird nicht mit den Daten gespeichert.</p></div>
    <form data-form="design" class="karte">
    <div class="raster">${feld('Name der App', 'name="name" maxlength="30"', e.name)}${farbe('akzent', 'Hauptfarbe', e.akzent)}${farbe('nav', 'Menüfarbe', e.nav)}</div>
    <p class="leise">Pflanzenfarben</p><div class="raster farbraster">${e.farben.map((f, i) => farbe('farbe' + i, `Farbe ${i + 1}`, f)).join('')}</div>
    ${bildFeld('logo', 'Eigenes Logo (quadratisch wirkt am besten)', e.logo, true)}
    <p class="leise">Sehr helle Farben werden für die Lesbarkeit automatisch etwas abgedunkelt.</p>
    <div class="formaktionen"><button class="haupt">Speichern</button><button type="button" data-designreset>Standard wiederherstellen</button></div></form>`;
}
const designSpeichern = w => speichern(() => D.einstellungen = { photo: !!D.einstellungen.photo, etiketten: !!D.einstellungen.etiketten, ziele: D.einstellungen.ziele, name: w.name.trim() === STANDARD.name ? '' : w.name.trim(), logo: w.logo, akzent: w.akzent, nav: w.nav, farben: STANDARD.farben.map((_, i) => w['farbe' + i]) });
