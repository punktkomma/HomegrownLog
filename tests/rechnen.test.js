'use strict';
// Rechenregeln der Auswertung: Werte müssen unabhängig vom Gieß- und Messrhythmus sein
const test = require('node:test'), assert = require('node:assert/strict');
const R = require('../public/rechnen.js');
const T0 = R.tagNr('2026-01-01'), d = n => R.isoVon(T0 + n);
const nah = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const pf = (id, keim = 0, ende = 100) => ({ id, keimdatum: d(keim), ende: d(ende) });
const ereignis = (n, pflanzen, extra = {}) => ({ datum: d(n), pflanzenIds: pflanzen, proPflanze: {}, ...extra });
const hoehe = (n, id, h) => ereignis(n, [id], { proPflanze: { [id]: { hoehe: h } } });
const ansatz = (n, ids, liter, ec, ph) => ereignis(n, ids, { ansatz: { liter, ec, ph } });

test('Zuwachs: gleiche Wachstumsrate ergibt gleiche Wochenwerte, egal wann gemessen wurde', () => {
  const ev = [hoehe(8, 'a', 10), hoehe(20, 'a', 22)]; // genau 1 cm je Tag, Messtage zufällig
  const pd = R.pflanzeDaten(pf('a'), ev);
  for (const [a, b] of [[7, 14], [14, 21]]) {
    const r = R.zeitraumWerte([pd], () => [T0 + a, T0 + b]);
    nah(r.zuwachsProTag * 7, 7); // Woche 3 endet an der letzten Messung
  }
  const danach = R.zeitraumWerte([pd], () => [T0 + 21, T0 + 28]); // nach der letzten Messung: Höhe unverändert, Zuwachs nicht belegt
  assert.equal(danach.zuwachsProTag, ''); nah(danach.hoehe, 22);
  assert.equal(R.zeitraumWerte([pd], () => [T0, T0 + 7]).zuwachsProTag, '');       // vor der ersten Messung kein Wert
});

test('Zuwachs: Woche ohne Messung wird aus den Nachbarn berechnet und als nicht gemessen markiert', () => {
  const pd = R.pflanzeDaten(pf('a'), [hoehe(2, 'a', 5), hoehe(30, 'a', 33)]);
  const r = R.zeitraumWerte([pd], () => [T0 + 14, T0 + 21]);
  nah(r.zuwachsProTag, 1); assert.equal(r.zuwachsGemessen, false);
});

test('Wasser: Liter je Pflanze und Tag hängt nicht vom Gießrhythmus ab', () => {
  const alle = (schritt, liter) => R.pflanzeDaten(pf('a'), Array.from({ length: 12 }, (_, i) => ansatz(i * schritt, ['a'], liter, 1.2, 6)));
  for (const [schritt, liter] of [[3, 3], [4, 4], [2, 2]]) {
    const pd = alle(schritt, liter);
    for (const w of [1, 2, 3]) nah(R.zeitraumWerte([pd], () => [T0 + (w - 1) * 7, T0 + w * 7]).literProPflanzeTag, 1);
  }
  // Die Wochensumme dagegen schwankt (3-Tage-Rhythmus: 3 oder 4 Ansätze)
  const sums = [1, 2, 3, 4].map(w => R.zeitraumWerte([alle(3, 3)], () => [T0 + (w - 1) * 7, T0 + w * 7]).literSumme);
  assert.ok(new Set(sums).size > 1);
});

test('Wasser: Ansatz für mehrere Pflanzen zählt je Pflanze anteilig, lange Lücken werden gedeckelt', () => {
  const pd = R.pflanzeDaten(pf('a'), [ansatz(0, ['a', 'b'], 4), ansatz(30, ['a', 'b'], 4)]);
  const ab = pd.wasser;
  nah(ab[0].rate, 2 / 10); assert.equal(ab[0].bis - ab[0].von, 10); // Lücke von 30 Tagen zählt nur 10
});

test('EC und pH werden nach Litern gewichtet', () => {
  const pd = R.pflanzeDaten(pf('a'), [ansatz(1, ['a'], 10, 2.0, 6.0), ansatz(2, ['a'], 1, 0.0, 7.0)]);
  const r = R.zeitraumWerte([pd], () => [T0, T0 + 7]);
  nah(r.ec, 20 / 11); nah(r.ph, (60 + 7) / 11);
});

test('Jüngere Pflanze zählt erst ab ihrer Keimung, Ende begrenzt die Lebenszeit', () => {
  const alt = R.pflanzeDaten(pf('a', 0, 100), [hoehe(0, 'a', 1), hoehe(28, 'a', 29)]);
  const jung = R.pflanzeDaten(pf('b', 10, 100), [hoehe(10, 'b', 1), hoehe(38, 'b', 57)]); // 2 cm je Tag
  const w1 = R.zeitraumWerte([alt, jung], () => [T0, T0 + 7]);
  assert.equal(w1.pflanzen, 1);
  const w2 = R.zeitraumWerte([alt, jung], () => [T0 + 14, T0 + 21]);
  assert.equal(w2.pflanzen, 2); nah(w2.zuwachsProTag, (1 + 2) / 2);
  const tot = R.pflanzeDaten(pf('c', 0, 5), []);
  assert.equal(R.zeitraumWerte([tot], () => [T0 + 7, T0 + 14]), null);
});

test('Wochen: unvollständige laufende Woche wird gezählt', () => {
  const pd = R.pflanzeDaten(pf('a', 0, 17), [ansatz(1, ['a'], 2, 1, 6), ansatz(16, ['a'], 2, 1, 6)]); // Pflanze lebt bis Tag 17, heute = Tag 17
  const w = R.wochenWerte([pd], T0, T0 + 17);
  assert.equal(w.length, 3);
  assert.deepEqual(w.map(x => x.tageVoll), [7, 7, 4]);
});

test('Phasen-Zeitraum je Pflanze: jede Pflanze nach ihrem eigenen Datum', () => {
  const a = R.pflanzeDaten(pf('a', 0, 60), [hoehe(0, 'a', 0), hoehe(20, 'a', 40)]);
  const b = R.pflanzeDaten(pf('b', 5, 60), [hoehe(5, 'b', 0), hoehe(25, 'b', 20)]);
  const grenze = { a: 20, b: 25 }; // Blütebeginn
  const wuchs = R.zeitraumWerte([a, b], pd => [pd.keim, T0 + grenze[pd.id]]);
  nah(wuchs.zuwachsProTag, (2 + 1) / 2); assert.equal(wuchs.pflanzen, 2); nah(wuchs.tageMittel, 20);
});
