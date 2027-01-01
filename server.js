// GrownLog – kleiner Server ohne Abhängigkeiten. Start: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const VERSION = require('./package.json').version;
const { SCHEMA, migrieren } = require('./migration.js');
const PORT = Number(process.env.PORT) || 3470;
const PASSWORT = process.env.PASSWORT || '';
const PUBLIC = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const FOTOS = path.join(DATA, 'fotos');
const BACKUPS = path.join(DATA, 'backups');
// Aufbewahrung: die letzten 14 Tage täglich, danach 8 Wochen lang je Woche eine, danach 12 Monate lang je Monat eine.
// Manuelle Sicherungen und Stände vor einer Wiederherstellung: je die neuesten. Der Ordner wächst dadurch nicht endlos.
const TAGE_TAEGLICH = 14, TAGE_WOECHENTLICH = 56, TAGE_MONATLICH = 365, MANUELL_BEHALTEN = 10, VORHER_BEHALTEN = 5;
const BACKUP_MAX_BYTES = (Number(process.env.BACKUP_MAX_MB) || 200) * 1048576;
const PAPIERKORB = path.join(DATA, 'papierkorb');
const DATEI = path.join(DATA, 'daten.json');
const FOTO_NAME = /^[a-f0-9]{24}\.(jpg|png)$/;
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

const ERLAUBTE_HOSTS = (process.env.ERLAUBTE_HOSTS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
fs.mkdirSync(FOTOS, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });
fs.mkdirSync(PAPIERKORB, { recursive: true });
if (!fs.existsSync(DATEI)) fs.copyFileSync(path.join(__dirname, 'beispiel.json'), DATEI);
setImmediate(() => aufraeumen()); // bestehende Altlasten beim Start entfernen
// Beim Start: ist daten.json unbrauchbar, wird sie zur Seite gelegt und der neueste gültige Stand aus den Sicherungen zurückgespielt
const LISTEN = ['pflanzen', 'ereignisse', 'produkte', 'sorten', 'schraenke', 'chargen'];
const aufbauOk = d => LISTEN.every(k => Array.isArray(d?.[k]) && d[k].every(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id));
const gueltig = d => aufbauOk(d) && LISTEN.every(k => new Set(d[k].map(x => x.id)).size === d[k].length); // zum Speichern: zusätzlich keine doppelten IDs
function lesbar(pfad) { try { const d = JSON.parse(fs.readFileSync(pfad, 'utf8')); return aufbauOk(d) ? d : null; } catch { return null; } }
if (!lesbar(DATEI)) {
  const kaputt = path.join(DATA, `daten.defekt-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  const kandidaten = fs.readdirSync(BACKUPS).filter(n => /\.json$/.test(n)).map(n => ({ n, t: fs.statSync(path.join(BACKUPS, n)).mtimeMs })).sort((a, b) => b.t - a.t);
  const gut = kandidaten.find(k => lesbar(path.join(BACKUPS, k.n)));
  if (!gut) {
    console.error(`FEHLER: ${DATEI} ist unbrauchbar und es gibt keine gültige Sicherung in ${BACKUPS}.\nStelle die Datei von Hand wieder her (zum Beispiel aus einem ZIP) und starte neu.`);
    process.exit(1);
  }
  fs.renameSync(DATEI, kaputt);
  fs.copyFileSync(path.join(BACKUPS, gut.n), DATEI);
  console.error(`WARNUNG: ${DATEI} war unbrauchbar. Die defekte Datei liegt jetzt als ${path.basename(kaputt)} im Datenordner, zurückgespielt wurde ${gut.n}.`);
}

// Vollständige Sicherung als ZIP (ohne Kompression): daten.json und alle Fotos
const crcTab = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buf => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = crcTab[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipSenden(res, dateien) {
  const d = new Date();
  const zeit = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const datum = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const zentral = [];
  let pos = 0;
  for (const { name, pfad } of dateien) {
    const inhalt = fs.readFileSync(pfad), n = Buffer.from(name), crc = crc32(inhalt);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(zeit, 10); h.writeUInt16LE(datum, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(inhalt.length, 18); h.writeUInt32LE(inhalt.length, 22); h.writeUInt16LE(n.length, 26);
    res.write(h); res.write(n); res.write(inhalt);
    zentral.push({ n, crc, laenge: inhalt.length, pos });
    pos += 30 + n.length + inhalt.length;
  }
  let groesse = 0;
  for (const z of zentral) {
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(zeit, 12); c.writeUInt16LE(datum, 14);
    c.writeUInt32LE(z.crc, 16); c.writeUInt32LE(z.laenge, 20); c.writeUInt32LE(z.laenge, 24); c.writeUInt16LE(z.n.length, 28); c.writeUInt32LE(z.pos, 42);
    res.write(c); res.write(z.n); groesse += 46 + z.n.length;
  }
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(zentral.length, 8); e.writeUInt16LE(zentral.length, 10); e.writeUInt32LE(groesse, 12); e.writeUInt32LE(pos, 16);
  res.end(e);
}

const lesen = () => JSON.parse(fs.readFileSync(DATEI, 'utf8'));
const NEUERE_VERSION = 'Diese Daten stammen aus einer neueren GrownLog-Version. Bitte GrownLog aktualisieren.';

// ZIP lesen (Speichern oder Deflate, kein ZIP64). Nur daten.json und fotos/<name> werden übernommen.
function zipLesen(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Kein ZIP');
  const n = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  if (n > 20000 || n === 0xFFFF) throw new Error('Zu viele Dateien');
  const aus = [];
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Kaputtes ZIP');
    const methode = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl).replace(/\\/g, '/');
    p += 46 + nl + el + kl;
    const ok = name === 'daten.json' || (name.startsWith('fotos/') && FOTO_NAME.test(name.slice(6)));
    if (!ok) continue;
    if (usize > (name === 'daten.json' ? 20e6 : 10e6)) throw new Error('Datei zu groß');
    if (buf.readUInt32LE(off) !== 0x04034b50) throw new Error('Kaputtes ZIP');
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), roh = buf.subarray(start, start + csize);
    const inhalt = methode === 0 ? roh : methode === 8 ? zlib.inflateRawSync(roh, { maxOutputLength: usize + 1 }) : null;
    if (!inhalt || inhalt.length !== usize || crc32(inhalt) !== buf.readUInt32LE(p - (46 + nl + el + kl) + 16)) throw new Error('Datei im ZIP beschädigt');
    aus.push({ name, inhalt });
  }
  return aus;
}
const STRUKTUR = ['pflanzen','ereignisse','produkte','sorten','schraenke','chargen'];
const strukturOk = d => !!d && STRUKTUR.every(k => Array.isArray(d[k]) && d[k].every(x => x && typeof x === 'object' && typeof x.id === 'string'));
// Aktuellen Stand sichern, dann neue Daten schreiben. Die Revision steigt, offene Browser-Fenster müssen neu laden.
function ersetzen(neu) {
  const alt = lesen(), altRev = Number.isInteger(alt.rev) ? alt.rev : 0;
  fs.copyFileSync(DATEI, path.join(BACKUPS, `vor-wiederherstellung-${stempel()}.json`));
  delete neu.appVersion; delete neu.exportiertAm;
  neu.rev = altRev + 1;
  schreiben(neu);
  return neu.rev;
}
const B_TAG = /^daten-(\d{4}-\d{2}-\d{2})\.json$/, B_VOR = /^vor-(wiederherstellung|migration)-[\w-]+\.json$/, B_MAN = /^manuell-[\d-]+\.json$/;
const stempel = () => new Date().toISOString().replace(/[-:.]/g, '').replace('T', '-').slice(0, 18);
const isoWoche = d => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const tag = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - tag); return `${t.getUTCFullYear()}-W${Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)}`; };
// Ordnet die Tagessicherungen den Stufen zu und sagt, welche bleiben. Reine Funktion, damit sie sich testen lässt.
function tagesStufen(namen, heute = new Date()) {
  const h = Date.UTC(heute.getUTCFullYear(), heute.getUTCMonth(), heute.getUTCDate()), aus = new Map(), gruppen = { w: new Map(), m: new Map() };
  for (const name of [...namen].sort().reverse()) { // neueste zuerst: die neueste je Woche/Monat bleibt
    const d = new Date(B_TAG.exec(name)[1] + 'T00:00:00Z'), alter = Math.floor((h - d) / 864e5);
    if (alter < TAGE_TAEGLICH) aus.set(name, 'taeglich');
    else if (alter < TAGE_TAEGLICH + TAGE_WOECHENTLICH) { const k = isoWoche(d); aus.set(name, gruppen.w.has(k) ? null : 'woechentlich'); gruppen.w.set(k, 1); }
    else if (alter < TAGE_TAEGLICH + TAGE_MONATLICH) { const k = name.slice(6, 13); aus.set(name, gruppen.m.has(k) ? null : 'monatlich'); gruppen.m.set(k, 1); }
    else aus.set(name, null);
  }
  return aus; // null = wird gelöscht
}
function sicherungenListe() {
  const alle = fs.readdirSync(BACKUPS), tag = tagesStufen(alle.filter(n => B_TAG.test(n)));
  return alle.filter(n => B_TAG.test(n) || B_VOR.test(n) || B_MAN.test(n)).sort().reverse().map(name => {
    const f = path.join(BACKUPS, name), st = fs.statSync(f);
    let pflanzen = null, ereignisse = null;
    try { const d = JSON.parse(fs.readFileSync(f, 'utf8')); pflanzen = d.pflanzen.length; ereignisse = d.ereignisse.length; } catch {}
    const stufe = B_VOR.test(name) ? 'vorher' : B_MAN.test(name) ? 'manuell' : tag.get(name) || 'alt';
    return { name, stufe, geaendert: st.mtime.toISOString(), bytes: st.size, pflanzen, ereignisse };
  });
}
// Löscht, was nach den Regeln nicht mehr gebraucht wird, und hält die Gesamtgröße unter BACKUP_MAX_MB (älteste Tagessicherungen zuerst)
function aufraeumen() {
  const alle = fs.readdirSync(BACKUPS), loesche = n => { try { fs.unlinkSync(path.join(BACKUPS, n)); } catch {} };
  for (const [name, stufe] of tagesStufen(alle.filter(n => B_TAG.test(n)))) if (!stufe) loesche(name);
  for (const [muster, max] of [[B_MAN, MANUELL_BEHALTEN], [B_VOR, VORHER_BEHALTEN]]) { const l = alle.filter(n => muster.test(n)).sort(); for (const n of l.slice(0, Math.max(0, l.length - max))) loesche(n); }
  let rest = fs.readdirSync(BACKUPS).filter(n => B_TAG.test(n)).sort().map(n => [n, fs.statSync(path.join(BACKUPS, n)).size]);
  let summe = rest.reduce((t, [, b]) => t + b, 0);
  while (summe > BACKUP_MAX_BYTES && rest.length > 3) { const [n, b] = rest.shift(); loesche(n); summe -= b; }
}

function schreiben(daten) {
  // Vor der ersten Änderung eines Tages den alten Stand sichern
  const sicherung = path.join(BACKUPS, `daten-${new Date().toISOString().slice(0, 10)}.json`);
  if (!fs.existsSync(sicherung)) fs.copyFileSync(DATEI, sicherung);
  const fd = fs.openSync(DATEI + '.tmp', 'w');
  try { fs.writeSync(fd, JSON.stringify(daten, null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } // erst auf den Datenträger, dann umbenennen
  fs.renameSync(DATEI + '.tmp', DATEI); // atomar: nie eine halbe Datei
  aufraeumen();
}
function antwort(res, status, inhalt, typ = 'application/json') {
  res.writeHead(status, { 'Content-Type': typ, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' });
  res.end(typ === 'application/json' ? JSON.stringify(inhalt) : inhalt);
}

// Dateien ausliefern: ETag (304 statt erneutem Senden) und gzip für Text, das spart vor allem auf dem Raspberry Pi im WLAN Zeit
const zip = new Map();
function senden(req, res, pfad, typ, cache) {
  const st = fs.statSync(pfad), etag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
  const kopf = { 'Content-Type': typ, 'Cache-Control': cache, ETag: etag, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, kopf); return res.end(); }
  let daten = fs.readFileSync(pfad);
  if (/^(text\/|image\/svg)/.test(typ) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && daten.length > 1024) {
    const z = zip.get(pfad);
    daten = z?.etag === etag ? z.daten : (zip.set(pfad, { etag, daten: zlib.gzipSync(daten) }), zip.get(pfad).daten);
    kopf['Content-Encoding'] = 'gzip'; kopf.Vary = 'Accept-Encoding';
  }
  res.writeHead(200, { ...kopf, 'Content-Length': daten.length });
  res.end(daten);
}

function body(req, maxBytes) {
  return new Promise((ok, fehler) => {
    const teile = [];
    let n = 0;
    req.on('data', t => {
      n += t.length;
      if (n > maxBytes) { fehler(new Error('zu groß')); req.destroy(); return; }
      teile.push(t);
    });
    req.on('end', () => ok(Buffer.concat(teile)));
    req.on('error', fehler);
  });
}

function angemeldet(req) {
  if (!PASSWORT) return true;
  const roh = Buffer.from((req.headers.authorization || '').split(' ')[1] || '', 'base64').toString();
  const eingabe = Buffer.from(roh.slice(roh.indexOf(':') + 1)), soll = Buffer.from(PASSWORT);
  return eingabe.length === soll.length && crypto.timingSafeEqual(eingabe, soll);
}

// Schutz vor DNS-Rebinding: nur Adressen im Heimnetz (IP, localhost, *.local, Namen ohne Punkt) oder ERLAUBTE_HOSTS
function hostErlaubt(req) {
  const h = (req.headers.host || '').toLowerCase().replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  return !h || ERLAUBTE_HOSTS.includes(h) || h === 'localhost' || h.endsWith('.local') || !h.includes('.') || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(':');
}
const bildOk = (b, endung) => endung === '.png' ? b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) : b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

// Beim Start: Daten einer älteren Version werden umgewandelt, vorher liegt der alte Stand als Sicherung im Ordner backups.
// Daten einer neueren Version bleiben unangetastet, der Server startet dann nicht.
{
  const aktuell = lesen();
  let m; try { m = migrieren(aktuell); } catch {
    console.error(`FEHLER: ${DATEI} stammt aus einer neueren GrownLog-Version (Datenversion ${aktuell.schema}, dieses Programm kennt ${SCHEMA}).\nGrownLog bitte aktualisieren. Die Daten wurden nicht verändert.`);
    process.exit(1);
  }
  if (m.von !== m.bis) {
    fs.copyFileSync(DATEI, path.join(BACKUPS, `vor-migration-v${m.von}-${stempel()}.json`));
    m.daten.rev = (Number.isInteger(aktuell.rev) ? aktuell.rev : 0) + 1; // offene Browserfenster müssen neu laden
    schreiben(m.daten);
    console.log(`Daten von Version ${m.von} auf ${m.bis} umgewandelt, der alte Stand liegt in backups/.`);
  }
}

http.createServer(async (req, res) => {
  try {
    if (!hostErlaubt(req)) return antwort(res, 403, { fehler: 'Host nicht erlaubt. Mit ERLAUBTE_HOSTS=name freigeben.' });
    if (!angemeldet(req)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="GrownLog"' });
      return res.end();
    }
    const url = req.url.split('?')[0];
    const typ = req.headers['content-type'] || '';

    if (url === '/api/version' && req.method === 'GET') return antwort(res, 200, { version: VERSION, schema: SCHEMA });

    if (url === '/api/backup' && req.method === 'GET') {
      const dateien = [{ name: 'daten.json', pfad: DATEI }, ...fs.readdirSync(FOTOS).filter(n => FOTO_NAME.test(n)).map(n => ({ name: 'fotos/' + n, pfad: path.join(FOTOS, n) }))];
      res.writeHead(200, { 'Content-Type': 'application/zip', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="grownlog-backup-${new Date().toISOString().slice(0, 10)}.zip"` });
      return zipSenden(res, dateien);
    }

    if (url === '/api/sicherungen' && req.method === 'GET') {
      const liste = sicherungenListe();
      return antwort(res, 200, { defekt: fs.readdirSync(DATA).filter(n => /^daten\.defekt-.*\.json$/.test(n)), liste, bytes: liste.reduce((t, x) => t + x.bytes, 0), regeln: { taeglich: TAGE_TAEGLICH, woechentlich: TAGE_WOECHENTLICH / 7, monatlich: Math.round((TAGE_MONATLICH - TAGE_TAEGLICH) / 30), manuell: MANUELL_BEHALTEN, vorher: VORHER_BEHALTEN, maxMb: Math.round(BACKUP_MAX_BYTES / 1048576) } });
    }
    if (url === '/api/sicherungen/jetzt' && req.method === 'POST') {
      const name = `manuell-${stempel()}.json`; fs.copyFileSync(DATEI, path.join(BACKUPS, name)); aufraeumen();
      return antwort(res, 200, { name });
    }
    if (url === '/api/sicherungen/loeschen' && req.method === 'POST') {
      let name; try { name = JSON.parse(await body(req, 1e5)).name; } catch { return antwort(res, 400, {}); }
      if (typeof name !== 'string' || !sicherungenListe().some(x => x.name === name)) return antwort(res, 404, {});
      fs.unlinkSync(path.join(BACKUPS, name)); return antwort(res, 200, {});
    }
    if (url === '/api/sicherungen/aufraeumen' && req.method === 'POST') { aufraeumen(); return antwort(res, 200, {}); }

    if (url === '/api/sicherungen/wiederherstellen' && req.method === 'POST') {
      if (!typ.startsWith('application/json')) return antwort(res, 415, {});
      let name; try { name = JSON.parse(await body(req, 1e5)).name; } catch { return antwort(res, 400, {}); }
      if (typeof name !== 'string' || !sicherungenListe().some(x => x.name === name)) return antwort(res, 404, {});
      let neu; try { neu = JSON.parse(fs.readFileSync(path.join(BACKUPS, name), 'utf8')); } catch { return antwort(res, 422, {}); }
      if (!strukturOk(neu)) return antwort(res, 422, {});
      try { neu = migrieren(neu).daten; } catch (e) { return antwort(res, 422, { fehler: NEUERE_VERSION }); }
      return antwort(res, 200, { rev: ersetzen(neu) });
    }

    // ZIP aus „Komplett mit Fotos“ zurückspielen: ersetzt die Daten, fehlende Fotos werden ergänzt
    if (url === '/api/wiederherstellen' && req.method === 'POST') {
      if (!typ.startsWith('application/zip') && !typ.startsWith('application/octet-stream')) return antwort(res, 415, {});
      let dateien, neu;
      try {
        dateien = zipLesen(await body(req, 400e6));
        const j = dateien.find(x => x.name === 'daten.json');
        neu = JSON.parse(j.inhalt.toString('utf8'));
      } catch (e) { if (e.message === 'zu groß') throw e; return antwort(res, 422, { fehler: 'Keine gültige GrownLog-Sicherung.' }); }
      if (!strukturOk(neu)) return antwort(res, 422, { fehler: 'Keine gültige GrownLog-Sicherung.' });
      try { neu = migrieren(neu).daten; } catch (e) { return antwort(res, 422, { fehler: NEUERE_VERSION }); }
      let fotos = 0;
      for (const { name, inhalt } of dateien) {
        if (name === 'daten.json') continue;
        const f = name.slice(6);
        if (!bildOk(inhalt, path.extname(f))) continue;
        if (!fs.existsSync(path.join(FOTOS, f))) { fs.writeFileSync(path.join(FOTOS, f), inhalt); fotos++; }
      }
      return antwort(res, 200, { rev: ersetzen(neu), fotos });
    }

    if (url === '/api/daten' && req.method === 'GET') return antwort(res, 200, lesen());

    if (url === '/api/daten' && req.method === 'PUT') {
      if (!typ.startsWith('application/json')) return antwort(res, 415, {});
      let neu; try { neu = JSON.parse(await body(req, 20e6)); } catch { return antwort(res, 400, {}); }
      if (!gueltig(neu)) return antwort(res, 400, { fehler: 'Daten unvollständig oder doppelte IDs' });
      let migriert = false;
      try { const m = migrieren(neu); migriert = m.von !== m.bis; neu = m.daten; } catch (e) { return antwort(res, 422, { fehler: NEUERE_VERSION }); }
      const alt = lesen(), altRev = Number.isInteger(alt.rev) ? alt.rev : 0;
      // Schutz: PC und Handy überschreiben sich nicht gegenseitig
      if ((neu.rev ?? 0) !== altRev) return antwort(res, 409, {});
      neu.rev = altRev + 1;
      schreiben(neu);
      return antwort(res, 200, { rev: neu.rev, migriert });
    }

    if (url === '/api/fotos' && req.method === 'GET') {
      const jetzt = Date.now();
      return antwort(res, 200, fs.readdirSync(FOTOS).filter(n => FOTO_NAME.test(n)).map(n => { const s = fs.statSync(path.join(FOTOS, n)); return { datei: n, bytes: s.size, alterTage: (jetzt - s.mtimeMs) / 864e5 }; }));
    }

    // Unbenutzte Fotos in den Papierkorb: Dateien, die in daten.json vorkommen, werden nie angefasst
    if (url === '/api/fotos/aufraeumen' && req.method === 'POST') {
      if (!typ.startsWith('application/json')) return antwort(res, 415, {});
      let liste; try { liste = JSON.parse(await body(req, 1e6)).dateien; } catch { return antwort(res, 400, {}); }
      if (!Array.isArray(liste)) return antwort(res, 400, {});
      const daten = fs.readFileSync(DATEI, 'utf8');
      let n = 0;
      for (const name of liste) {
        if (typeof name !== 'string' || !FOTO_NAME.test(name) || daten.includes(name) || !fs.existsSync(path.join(FOTOS, name))) continue;
        fs.renameSync(path.join(FOTOS, name), path.join(PAPIERKORB, name)); n++;
      }
      return antwort(res, 200, { verschoben: n });
    }

    if (url === '/api/fotos' && req.method === 'POST') {
      const endung = { 'image/jpeg':'.jpg', 'image/png':'.png' }[typ];
      if (!endung) return antwort(res, 415, {});
      const name = crypto.randomBytes(12).toString('hex') + endung;
      const bild = await body(req, 10e6);
      if (!bildOk(bild, endung)) return antwort(res, 400, {});
      fs.writeFileSync(path.join(FOTOS, name), bild);
      return antwort(res, 200, { datei: name });
    }

    if (req.method === 'GET' && url.startsWith('/fotos/')) {
      const name = url.slice(7);
      const datei = path.join(FOTOS, name);
      if (!FOTO_NAME.test(name) || !fs.existsSync(datei)) return antwort(res, 404, {});
      return senden(req, res, datei, TYPEN[path.extname(name)], 'private, max-age=604800, immutable'); // Fotonamen sind eindeutig und ändern sich nie
    }

    // Programmdateien: nur Namen aus Kleinbuchstaben direkt in public/
    const datei = url === '/' ? 'index.html' : /^\/([a-z]+\.(?:js|css|png|svg))$/.exec(url)?.[1];
    if (req.method === 'GET' && datei && fs.existsSync(path.join(PUBLIC, datei)))
      return senden(req, res, path.join(PUBLIC, datei), TYPEN[path.extname(datei)], 'no-cache'); // immer prüfen, aber nur bei Änderung neu laden
    const schrift = req.method === 'GET' && url.match(/^\/fonts\/([a-z0-9-]+\.woff2)$/);
    if (schrift && fs.existsSync(path.join(PUBLIC, 'fonts', schrift[1])))
      return senden(req, res, path.join(PUBLIC, 'fonts', schrift[1]), 'font/woff2', 'public, max-age=86400');
    antwort(res, 404, {});
  } catch (e) {
    if (e.message === 'zu groß') { if (!res.headersSent) antwort(res, 413, {}); return; }
    console.error(e);
    if (!res.headersSent) antwort(res, 500, {});
  }
}).listen(PORT, () => console.log(`GrownLog ${VERSION} läuft: http://localhost:${PORT}`));
