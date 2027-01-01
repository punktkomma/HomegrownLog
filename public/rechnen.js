'use strict';
// Rechnen für die Auswertung (Wochen und Phasen), ohne Oberfläche und ohne globale Daten, damit sie mit Node testbar ist.
// Grundidee: Werte werden als Rate je Tag berechnet und erst am Ende auf eine Woche hochgerechnet.
// So hängt das Ergebnis nicht davon ab, an welchem Tag gemessen oder gegossen wurde.
// Tage sind ganze Zahlen (Tage seit 1970, UTC). Ein Zeitraum [a, b) beginnt am Tag a und endet vor Tag b.

const RECHNEN_LUECKE_MAX = 10; // Ein Ansatz zählt höchstens so viele Tage lang als Wasser, das die Pflanze noch hat

const tagNr = iso => Math.round(Date.parse(iso) / 864e5);
const isoVon = n => new Date(n * 864e5).toISOString().slice(0, 10);
const istZahl = v => v !== '' && v !== null && v !== undefined && !Number.isNaN(Number(v));

function rMittel(werte) {
  const v = werte.filter(istZahl).map(Number);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : '';
}
// Mittelwert mit Gewichten (Liter). Fehlt das Gewicht überall, zählt jeder Wert gleich.
function gewichtet(paare) {
  const v = paare.filter(([w]) => istZahl(w)).map(([w, g]) => [Number(w), Number(g)]);
  if (!v.length) return '';
  const mitGew = v.filter(([, g]) => g > 0), summeG = mitGew.reduce((s, [, g]) => s + g, 0);
  if (!mitGew.length) return rMittel(v.map(([w]) => w));
  return mitGew.reduce((s, [w, g]) => s + w * g, 0) / summeG;
}

// Höhenkurve einer Pflanze: [{tag, h}] nach Tag sortiert, ein Wert je Tag (der letzte gewinnt)
function hoeheKurve(punkte) {
  const m = new Map();
  for (const p of punkte) if (istZahl(p.h)) m.set(p.tag, Number(p.h));
  return [...m].sort((a, b) => a[0] - b[0]).map(([tag, h]) => ({ tag, h }));
}
// Höhe zu einem Zeitpunkt, linear zwischen zwei Messungen. Vor der ersten und nach der letzten Messung gibt es keinen Wert.
function hoeheAn(kurve, t) {
  if (!kurve.length || t < kurve[0].tag || t > kurve.at(-1).tag) return undefined;
  let i = 0;
  while (i < kurve.length - 1 && kurve[i + 1].tag <= t) i++;
  const a = kurve[i], b = kurve[i + 1];
  if (!b || b.tag === a.tag) return a.h;
  return a.h + (b.h - a.h) * (t - a.tag) / (b.tag - a.tag);
}
// Wachstum in cm je Tag im Zeitraum [a, b). Nur dort, wo Messungen es belegen, und mindestens einen Tag lang.
function zuwachsRate(kurve, a, b) {
  if (!kurve.length) return undefined;
  const von = Math.max(a, kurve[0].tag), bis = Math.min(b, kurve.at(-1).tag);
  if (bis - von < 1) return undefined;
  return { rate: (hoeheAn(kurve, bis) - hoeheAn(kurve, von)) / (bis - von), gemessen: kurve.some(k => k.tag >= a && k.tag < b) };
}

// Wasser einer Pflanze: aus Ansätzen [{tag, l}] werden Abschnitte {von, bis, rate} (Liter je Tag).
// Ein Ansatz gilt bis zum nächsten Ansatz, höchstens RECHNEN_LUECKE_MAX Tage. Der letzte gilt so lange wie der übliche Abstand.
function wasserAbschnitte(ansaetze) {
  const s = [...ansaetze].filter(x => x.l > 0).sort((a, b) => a.tag - b.tag), luecken = [];
  const aus = [];
  for (let i = 0; i < s.length; i++) {
    const naechster = s[i + 1]?.tag;
    if (naechster !== undefined && naechster === s[i].tag) { s[i + 1] = { tag: s[i].tag, l: s[i].l + s[i + 1].l }; continue; } // zwei am selben Tag zählen zusammen
    let dauer;
    if (naechster !== undefined) { dauer = Math.min(naechster - s[i].tag, RECHNEN_LUECKE_MAX); luecken.push(dauer); }
    else { const g = [...luecken].sort((x, y) => x - y); dauer = g.length ? g[Math.floor(g.length / 2)] : 3; }
    aus.push({ von: s[i].tag, bis: s[i].tag + dauer, rate: s[i].l / dauer });
  }
  return aus;
}

// Daten einer Pflanze für die Auswertung. pf: {id, keimdatum, ende} (ende = letzter Tag der Pflanze als Datum), ereignisse: alle Einträge.
function pflanzeDaten(pf, ereignisse) {
  const hoehen = [], ansaetze = [], runoff = [], tage = new Set();
  for (const e of ereignisse) {
    if (!e.pflanzenIds?.includes(pf.id)) continue;
    const t = tagNr(e.datum); tage.add(t);
    const q = e.proPflanze?.[pf.id];
    if (q && istZahl(q.hoehe)) hoehen.push({ tag: t, h: q.hoehe });
    if (q && (istZahl(q.runoffEc) || istZahl(q.runoffPh))) runoff.push({ tag: t, ec: q.runoffEc, ph: q.runoffPh });
    if (e.ansatz) ansaetze.push({ tag: t, l: Number(e.ansatz.liter) > 0 ? Number(e.ansatz.liter) / e.pflanzenIds.length : 0, ec: e.ansatz.ec, ph: e.ansatz.ph });
  }
  return { id: pf.id, keim: tagNr(pf.keimdatum), ende: tagNr(pf.ende) + 1, kurve: hoeheKurve(hoehen), ansaetze, runoff,
    wasser: wasserAbschnitte(ansaetze.map(x => ({ tag: x.tag, l: x.l }))), tage };
}

// Kennzahlen einer Pflanze im Zeitraum [a, b), begrenzt auf ihre eigene Lebenszeit
function pflanzeKennzahlen(pd, a, b) {
  const von = Math.max(a, pd.keim), bis = Math.min(b, pd.ende);
  if (bis <= von) return null;
  const imZeitraum = x => x.tag >= von && x.tag < bis;
  let wasserTage = 0, wasserL = 0;
  for (const w of pd.wasser) { const u = Math.min(bis, w.bis) - Math.max(von, w.von); if (u > 0) { wasserTage += u; wasserL += u * w.rate; } }
  const z = zuwachsRate(pd.kurve, von, bis), as = pd.ansaetze.filter(imZeitraum), rf = pd.runoff.filter(imZeitraum);
  const hEnde = hoeheAn(pd.kurve, Math.min(bis, pd.kurve.at(-1)?.tag ?? bis));
  return {
    tage: bis - von,
    ansaetze: as.length, literSumme: as.reduce((s, x) => s + x.l, 0),
    literProTag: wasserTage ? wasserL / wasserTage : '', wasserTage,
    ecPaare: as.filter(x => istZahl(x.ec)).map(x => [x.ec, x.l]), phPaare: as.filter(x => istZahl(x.ph)).map(x => [x.ph, x.l]),
    zuwachsProTag: z ? z.rate : '', zuwachsGemessen: z ? z.gemessen : false, zuwachsTage: z ? Math.min(bis, pd.kurve.at(-1).tag) - Math.max(von, pd.kurve[0].tag) : 0,
    // Keine neue Messung heißt: Höhe unverändert. Der letzte Wert gilt weiter (der Zuwachs bleibt leer, er ist nicht belegt).
    hoehe: pd.kurve.length && pd.kurve[0].tag < bis ? hEnde : '',
    runoffEc: rMittel(rf.map(x => x.ec)), runoffPh: rMittel(rf.map(x => x.ph)),
  };
}

// Zeitraum für alle Pflanzen: zeitraum(pd) liefert [a, b) für diese Pflanze oder null.
function zeitraumWerte(pds, zeitraum) {
  const k = pds.map(pd => { const z = zeitraum(pd); return z ? pflanzeKennzahlen(pd, z[0], z[1]) : null; }).filter(Boolean);
  if (!k.length) return null;
  const ausPfl = f => rMittel(k.map(f));
  return {
    pflanzen: k.length, tage: Math.max(...k.map(x => x.tage)), tageMittel: ausPfl(x => x.tage),
    ansaetze: k.reduce((s, x) => s + x.ansaetze, 0),
    literSumme: k.reduce((s, x) => s + x.literSumme, 0),
    literProPflanzeTag: ausPfl(x => x.literProTag),
    ec: gewichtet(k.flatMap(x => x.ecPaare)), ph: gewichtet(k.flatMap(x => x.phPaare)),
    zuwachsProTag: ausPfl(x => x.zuwachsProTag), zuwachsGemessen: k.some(x => x.zuwachsGemessen),
    hoehe: ausPfl(x => x.hoehe), runoffEc: ausPfl(x => x.runoffEc), runoffPh: ausPfl(x => x.runoffPh),
  };
}

// Wochen ab Keimung der ältesten Pflanze. Liefert je Woche Werte plus tageBelegt (Tage der Woche, die schon vergangen und von Pflanzen belegt sind).
function wochenWerte(pds, bezugTag, heuteTag) {
  const letzter = Math.max(1, ...pds.flatMap(pd => [...pd.tage]).map(t => Math.ceil((t - bezugTag + 1) / 7))); // bis zur Woche des letzten Eintrags
  const aus = [];
  for (let w = 1; w <= letzter; w++) {
    const a = bezugTag + (w - 1) * 7, b = a + 7;
    const r = zeitraumWerte(pds, pd => [a, b]);
    const bis = Math.min(b, Math.max(...pds.map(pd => pd.ende)), heuteTag + 1);
    aus.push({ woche: w, von: a, bis: b, tageVoll: Math.max(0, Math.min(7, bis - a)), ...(r || {}) });
  }
  return aus;
}

if (typeof module !== 'undefined') module.exports = { tagNr, isoVon, rMittel, gewichtet, hoeheKurve, hoeheAn, zuwachsRate, wasserAbschnitte, pflanzeDaten, pflanzeKennzahlen, zeitraumWerte, wochenWerte };
