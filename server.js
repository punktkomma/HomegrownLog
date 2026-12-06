// GrownLog – kleiner Server ohne Abhängigkeiten. Start: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const VERSION = require('./package.json').version;
const PORT = Number(process.env.PORT) || 8080;
const PASSWORT = process.env.PASSWORT || '';
const PUBLIC = path.join(__dirname, 'public');
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const FOTOS = path.join(DATA, 'fotos');
const BACKUPS = path.join(DATA, 'backups');
const PAPIERKORB = path.join(DATA, 'papierkorb');
const DATEI = path.join(DATA, 'daten.json');
const FOTO_NAME = /^[a-f0-9]{24}\.(jpg|png)$/;
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

fs.mkdirSync(FOTOS, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });
fs.mkdirSync(PAPIERKORB, { recursive: true });
if (!fs.existsSync(DATEI)) fs.copyFileSync(path.join(__dirname, 'beispiel.json'), DATEI);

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

function schreiben(daten) {
  // Vor der ersten Änderung eines Tages den alten Stand sichern
  const sicherung = path.join(BACKUPS, `daten-${new Date().toISOString().slice(0, 10)}.json`);
  if (!fs.existsSync(sicherung)) fs.copyFileSync(DATEI, sicherung);
  fs.writeFileSync(DATEI + '.tmp', JSON.stringify(daten, null, 1));
  fs.renameSync(DATEI + '.tmp', DATEI); // atomar: nie eine halbe Datei
}

function antwort(res, status, inhalt, typ = 'application/json') {
  res.writeHead(status, { 'Content-Type': typ, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typ === 'application/json' ? JSON.stringify(inhalt) : inhalt);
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
  return roh.slice(roh.indexOf(':') + 1) === PASSWORT;
}

http.createServer(async (req, res) => {
  try {
    if (!angemeldet(req)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="GrownLog"' });
      return res.end();
    }
    const url = req.url.split('?')[0];
    const typ = req.headers['content-type'] || '';

    if (url === '/api/version' && req.method === 'GET') return antwort(res, 200, { version: VERSION });

    if (url === '/api/backup' && req.method === 'GET') {
      const dateien = [{ name: 'daten.json', pfad: DATEI }, ...fs.readdirSync(FOTOS).filter(n => FOTO_NAME.test(n)).map(n => ({ name: 'fotos/' + n, pfad: path.join(FOTOS, n) }))];
      res.writeHead(200, { 'Content-Type': 'application/zip', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="grownlog-backup-${new Date().toISOString().slice(0, 10)}.zip"` });
      return zipSenden(res, dateien);
    }

    if (url === '/api/daten' && req.method === 'GET') return antwort(res, 200, lesen());

    if (url === '/api/daten' && req.method === 'PUT') {
      if (!typ.startsWith('application/json')) return antwort(res, 415, {});
      const neu = JSON.parse(await body(req, 20e6));
      if (!['pflanzen','ereignisse','produkte','sorten','schraenke','chargen'].every(k => Array.isArray(neu?.[k]) && neu[k].every(x => x && typeof x === 'object' && typeof x.id === 'string'))) return antwort(res, 400, {});
      const alt = lesen();
      // Schutz: PC und Handy überschreiben sich nicht gegenseitig
      if (neu.rev !== alt.rev) return antwort(res, 409, {});
      neu.rev = alt.rev + 1;
      schreiben(neu);
      return antwort(res, 200, { rev: neu.rev });
    }

    if (url === '/api/fotos' && req.method === 'GET') {
      const jetzt = Date.now();
      return antwort(res, 200, fs.readdirSync(FOTOS).filter(n => FOTO_NAME.test(n)).map(n => { const s = fs.statSync(path.join(FOTOS, n)); return { datei: n, bytes: s.size, alterTage: (jetzt - s.mtimeMs) / 864e5 }; }));
    }

    // Unbenutzte Fotos in den Papierkorb: Dateien, die in daten.json vorkommen, werden nie angefasst
    if (url === '/api/fotos/aufraeumen' && req.method === 'POST') {
      if (!typ.startsWith('application/json')) return antwort(res, 415, {});
      const liste = JSON.parse(await body(req, 1e6)).dateien;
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
      fs.writeFileSync(path.join(FOTOS, name), await body(req, 10e6));
      return antwort(res, 200, { datei: name });
    }

    if (req.method === 'GET' && url.startsWith('/fotos/')) {
      const name = url.slice(7);
      const datei = path.join(FOTOS, name);
      if (!FOTO_NAME.test(name) || !fs.existsSync(datei)) return antwort(res, 404, {});
      return antwort(res, 200, fs.readFileSync(datei), TYPEN[path.extname(name)]);
    }

    // Programmdateien: nur Namen aus Kleinbuchstaben direkt in public/
    const datei = url === '/' ? 'index.html' : /^\/([a-z]+\.(?:js|css|png|svg))$/.exec(url)?.[1];
    if (req.method === 'GET' && datei && fs.existsSync(path.join(PUBLIC, datei)))
      return antwort(res, 200, fs.readFileSync(path.join(PUBLIC, datei)), TYPEN[path.extname(datei)]);
    const schrift = req.method === 'GET' && url.match(/^\/fonts\/([a-z0-9-]+\.woff2)$/);
    if (schrift && fs.existsSync(path.join(PUBLIC, 'fonts', schrift[1])))
      return antwort(res, 200, fs.readFileSync(path.join(PUBLIC, 'fonts', schrift[1])), 'font/woff2');
    antwort(res, 404, {});
  } catch (e) {
    console.error(e);
    if (!res.headersSent) antwort(res, 500, {});
  }
}).listen(PORT, () => console.log(`GrownLog ${VERSION} läuft: http://localhost:${PORT}`));
