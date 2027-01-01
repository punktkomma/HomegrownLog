// API-Tests ohne Browser und ohne Zusatzpakete: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const BEISPIEL = fs.readFileSync(path.join(ROOT, 'beispiel.json'), 'utf8');
let nr = 0;

// Startet einen Server mit eigenem Datenordner. vorbereiten(ordner) darf Dateien anlegen, bevor er läuft.
async function starte(vorbereiten = () => {}, env = {}) {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'grownlog-api-'));
  fs.mkdirSync(path.join(ordner, 'backups'));
  vorbereiten(ordner);
  const port = 8200 + (nr++ % 90) + (process.pid % 7) * 100 / 7 | 0;
  const p = spawn('node', ['server.js'], { cwd: ROOT, env: { ...process.env, DATA_DIR: ordner, PORT: String(port), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let aus = ''; p.stdout.on('data', d => aus += d); p.stderr.on('data', d => aus += d);
  const basis = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 60; i++) {
    if (p.exitCode !== null) break;
    try { await fetch(basis + '/api/version'); break; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  const j = async (pfad, opt = {}) => {
    const r = await fetch(basis + pfad, { ...opt, headers: { 'Content-Type': 'application/json', ...(opt.headers || {}) }, body: opt.body && typeof opt.body !== 'string' && !Buffer.isBuffer(opt.body) ? JSON.stringify(opt.body) : opt.body });
    const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; }
    return { status: r.status, daten: d };
  };
  return { ordner, basis, p, ausgabe: () => aus, j, ende: () => { p.kill(); fs.rmSync(ordner, { recursive: true, force: true }); } };
}
const speichern = (s, d) => s.j('/api/daten', { method: 'PUT', body: d });

test('Daten lesen und speichern, Revision steigt, veraltete Revision wird abgelehnt', async () => {
  const s = await starte();
  try {
    const a = (await s.j('/api/daten')).daten;
    assert.ok(a.pflanzen.length > 0);
    const r1 = await speichern(s, { ...a, notiz: 'x' });
    assert.equal(r1.status, 200);
    assert.equal(r1.daten.rev, (a.rev ?? 0) + 1);
    assert.equal((await speichern(s, a)).status, 409, 'zweiter Schreiber mit alter Revision');
  } finally { s.ende(); }
});

test('Ungültige Daten werden abgelehnt: fehlende Listen, doppelte IDs, leere ID', async () => {
  const s = await starte();
  try {
    const a = (await s.j('/api/daten')).daten;
    assert.equal((await speichern(s, { rev: a.rev, pflanzen: [], ereignisse: [] })).status, 400);
    const dop = structuredClone(a); dop.pflanzen.push({ ...dop.pflanzen[0] });
    assert.equal((await speichern(s, dop)).status, 400);
    const leer = structuredClone(a); leer.sorten.push({ id: '', name: 'x' });
    assert.equal((await speichern(s, leer)).status, 400);
    assert.equal((await speichern(s, a)).status, 200, 'unveränderte Daten gehen weiter durch');
  } finally { s.ende(); }
});

test('Programmdateien: nur Öffentliches wird ausgeliefert', async () => {
  const s = await starte();
  try {
    for (const [u, soll] of [['/', 200], ['/app.js', 200], ['/style.css', 200], ['/server.js', 404], ['/migration.js', 404], ['/beispiel.json', 404], ['/package.json', 404], ['/../server.js', 404], ['/%2e%2e/server.js', 404], ['/fotos/../daten.json', 404]]) {
      const r = await fetch(s.basis + u); assert.equal(r.status, soll, u);
    }
  } finally { s.ende(); }
});

test('Defekte daten.json: neueste gültige Sicherung wird zurückgespielt, die defekte bleibt erhalten', async () => {
  const s = await starte(o => {
    fs.writeFileSync(path.join(o, 'daten.json'), '{"pflanzen":[');
    fs.writeFileSync(path.join(o, 'backups', 'daten-2026-01-01.json'), BEISPIEL);
    fs.writeFileSync(path.join(o, 'backups', 'daten-2026-01-02.json'), 'kaputt');
  });
  try {
    const a = (await s.j('/api/daten')).daten;
    assert.ok(a.pflanzen.length > 0);
    assert.ok(fs.readdirSync(s.ordner).some(n => /^daten\.defekt-/.test(n)));
    assert.ok((await s.j('/api/sicherungen')).daten.defekt.length === 1);
  } finally { s.ende(); }
});

test('Defekte daten.json ohne gültige Sicherung: Start bricht ab, nichts wird überschrieben', async () => {
  const s = await starte(o => fs.writeFileSync(path.join(o, 'daten.json'), 'müll'));
  try {
    await new Promise(r => s.p.exitCode !== null ? r() : s.p.once('exit', r));
    assert.notEqual(s.p.exitCode, 0);
    assert.equal(fs.readFileSync(path.join(s.ordner, 'daten.json'), 'utf8'), 'müll');
  } finally { s.ende(); }
});

test('Sicherungen: gestaffelte Aufbewahrung begrenzt die Anzahl', async () => {
  const tag = i => { const d = new Date(Date.now() - i * 864e5); return d.toISOString().slice(0, 10); };
  const s = await starte(o => {
    for (let i = 0; i < 400; i++) fs.writeFileSync(path.join(o, 'backups', `daten-${tag(i)}.json`), BEISPIEL);
    for (let i = 0; i < 15; i++) fs.writeFileSync(path.join(o, 'backups', `manuell-2026-01-${String(i + 1).padStart(2, '0')}-10-00-00.json`), BEISPIEL);
    for (let i = 0; i < 9; i++) fs.writeFileSync(path.join(o, 'backups', `vor-wiederherstellung-2026-01-${String(i + 1).padStart(2, '0')}-10-00-00-000.json`), BEISPIEL);
  });
  try {
    await new Promise(r => setTimeout(r, 600));
    const l = (await s.j('/api/sicherungen')).daten.liste;
    const n = st => l.filter(x => x.stufe === st).length;
    assert.equal(n('taeglich'), 14);
    assert.ok(n('woechentlich') >= 7 && n('woechentlich') <= 10, 'wöchentlich: ' + n('woechentlich'));
    assert.ok(n('monatlich') >= 10 && n('monatlich') <= 13, 'monatlich: ' + n('monatlich'));
    assert.equal(n('manuell'), 10);
    assert.equal(n('vorher'), 5);
    assert.ok(l.length < 60, 'insgesamt ' + l.length);
    assert.ok(l.some(x => x.name === `daten-${tag(0)}.json`), 'der neueste Tag bleibt');
  } finally { s.ende(); }
});

test('Sicherungen: Größenlimit löscht zuerst die ältesten Tagesstände', async () => {
  const s = await starte(o => {
    const gross = JSON.stringify({ ...JSON.parse(BEISPIEL), fuell: 'x'.repeat(150e3) });
    for (let i = 0; i < 10; i++) fs.writeFileSync(path.join(o, 'backups', `daten-${new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)}.json`), gross);
  }, { BACKUP_MAX_MB: '1' });
  try {
    await new Promise(r => setTimeout(r, 600));
    const { liste, bytes } = (await s.j('/api/sicherungen')).daten;
    assert.ok(bytes <= 1048576, 'Gesamtgröße ' + bytes);
    assert.ok(liste.length >= 3, 'mindestens drei Tagesstände bleiben');
    assert.ok(liste.some(x => x.name === `daten-${new Date().toISOString().slice(0, 10)}.json`), 'der neueste bleibt');
  } finally { s.ende(); }
});

test('Sicherung anlegen, löschen, wiederherstellen; fremde Dateinamen werden abgelehnt', async () => {
  const s = await starte();
  try {
    const a = (await s.j('/api/daten')).daten;
    const { daten: neu } = await s.j('/api/sicherungen/jetzt', { method: 'POST', body: {} });
    assert.match(neu.name, /^manuell-/);
    const b = structuredClone(a); b.pflanzen[0].name = 'GEAENDERT';
    assert.equal((await speichern(s, b)).status, 200);
    assert.equal((await s.j('/api/sicherungen/wiederherstellen', { method: 'POST', body: { name: neu.name } })).status, 200);
    assert.notEqual((await s.j('/api/daten')).daten.pflanzen[0].name, 'GEAENDERT');
    for (const name of ['../daten.json', '..\\daten.json', '/etc/passwd', 'daten.json', 'nicht-da.json'])
      assert.equal((await s.j('/api/sicherungen/wiederherstellen', { method: 'POST', body: { name } })).status, 404, name);
    assert.equal((await s.j('/api/sicherungen/loeschen', { method: 'POST', body: { name: neu.name } })).status, 200);
    assert.equal((await s.j('/api/sicherungen/loeschen', { method: 'POST', body: { name: neu.name } })).status, 404);
  } finally { s.ende(); }
});

test('ZIP-Sicherung: herunterladen, ändern, wieder einspielen; kaputte ZIPs werden abgelehnt', async () => {
  const s = await starte();
  try {
    const a = (await s.j('/api/daten')).daten;
    const zip = Buffer.from(await (await fetch(s.basis + '/api/backup')).arrayBuffer());
    assert.equal(zip.subarray(0, 2).toString(), 'PK');
    const b = structuredClone(a); b.pflanzen[0].name = 'GEAENDERT';
    await speichern(s, b);
    const r = await fetch(s.basis + '/api/wiederherstellen', { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: zip });
    assert.equal(r.status, 200);
    assert.equal((await s.j('/api/daten')).daten.pflanzen[0].name, a.pflanzen[0].name);
    const schlecht = await fetch(s.basis + '/api/wiederherstellen', { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: Buffer.from('kein zip') });
    assert.equal(schlecht.status, 422);
    assert.ok(fs.readdirSync(path.join(s.ordner, 'backups')).some(n => /^vor-wiederherstellung-/.test(n)), 'Stand vor der Wiederherstellung gesichert');
  } finally { s.ende(); }
});

test('Fotos: nur gültige Dateinamen, nur Bilder', async () => {
  const s = await starte();
  try {
    assert.equal((await fetch(s.basis + '/fotos/../daten.json')).status, 404);
    assert.equal((await fetch(s.basis + '/fotos/nicht-da.jpg')).status, 404);
    const r = await fetch(s.basis + '/api/foto', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: Buffer.from('kein Bild') });
    assert.ok(r.status >= 400 && r.status < 500, 'Status ' + r.status);
  } finally { s.ende(); }
});

// ---------- Datenversion und Migrationen ----------
const M = require('../migration.js');

test('Migration: Daten ohne Nummer bekommen die aktuelle Version, nichts geht verloren', () => {
  const alt = JSON.parse(BEISPIEL); delete alt.schema;
  const m = M.migrieren(alt);
  assert.equal(m.von, 0); assert.equal(m.bis, M.SCHEMA); assert.equal(m.daten.schema, M.SCHEMA);
  assert.deepEqual({ ...m.daten, schema: undefined }, { ...alt, schema: undefined });
  assert.equal(alt.schema, undefined, 'Eingabe bleibt unverändert');
  assert.equal(M.migrieren(m.daten).von, M.SCHEMA, 'zweiter Durchlauf ändert nichts');
});

test('Migration: Daten einer neueren Version werden abgelehnt', () => {
  assert.throws(() => M.migrieren({ ...JSON.parse(BEISPIEL), schema: M.SCHEMA + 1 }), e => e.neuer === true);
});

test('Start: alte Daten werden umgewandelt, der alte Stand liegt als Sicherung vor', async () => {
  const s = await starte(o => { const d = JSON.parse(BEISPIEL); delete d.schema; d.rev = 7; fs.writeFileSync(path.join(o, 'daten.json'), JSON.stringify(d)); });
  try {
    const d = (await s.j('/api/daten')).daten;
    assert.equal(d.schema, M.SCHEMA); assert.equal(d.rev, 8);
    const sich = fs.readdirSync(path.join(s.ordner, 'backups')).filter(n => /^vor-migration-v0-/.test(n));
    assert.equal(sich.length, 1);
    assert.equal(JSON.parse(fs.readFileSync(path.join(s.ordner, 'backups', sich[0]), 'utf8')).schema, undefined);
    assert.equal((await s.j('/api/version')).daten.schema, M.SCHEMA);
  } finally { s.ende(); }
});

test('Start: Daten einer neueren Version bleiben unangetastet, der Server startet nicht', async () => {
  let inhalt;
  const s = await starte(o => { const d = JSON.parse(BEISPIEL); d.schema = M.SCHEMA + 5; inhalt = JSON.stringify(d); fs.writeFileSync(path.join(o, 'daten.json'), inhalt); });
  try {
    await new Promise(r => setTimeout(r, 300));
    assert.notEqual(s.p.exitCode, null, 'Server beendet sich');
    assert.match(s.ausgabe(), /neueren GrownLog-Version/);
    assert.equal(fs.readFileSync(path.join(s.ordner, 'daten.json'), 'utf8'), inhalt);
  } finally { s.ende(); }
});

test('Speichern: Daten ohne Nummer werden umgewandelt, neuere Version wird abgelehnt', async () => {
  const s = await starte();
  try {
    const a = (await s.j('/api/daten')).daten;
    const ohne = { ...a }; delete ohne.schema;
    const r = await speichern(s, ohne);
    assert.equal(r.status, 200); assert.equal(r.daten.migriert, true);
    assert.equal((await s.j('/api/daten')).daten.schema, M.SCHEMA);
    const b = (await s.j('/api/daten')).daten;
    const neuer = await speichern(s, { ...b, schema: M.SCHEMA + 1 });
    assert.equal(neuer.status, 422); assert.match(neuer.daten.fehler, /neueren GrownLog-Version/);
  } finally { s.ende(); }
});

test('Migration 2: bisherige Probleme gelten als gelöst, neue Angaben bleiben erhalten', () => {
  const d = JSON.parse(BEISPIEL); d.schema = 1;
  d.ereignisse.push({ id: 'pa', datum: '2026-03-01', typ: 'problem', pflanzenIds: [], notiz: 'alt', werte: {}, proPflanze: {}, fotos: [] },
    { id: 'pb', datum: '2026-03-02', typ: 'problem', pflanzenIds: [], notiz: 'neu', status: 'offen', werte: {}, proPflanze: {}, fotos: [] });
  const m = M.migrieren(d).daten, f = id => m.ereignisse.find(e => e.id === id);
  assert.equal(f('pa').status, 'geloest'); assert.equal(f('pa').loesung, '');
  assert.equal(f('pb').status, 'offen', 'vorhandener Status bleibt');
  assert.equal(m.ereignisse.filter(e => e.typ !== 'problem').every(e => !('status' in e)), true);
});
