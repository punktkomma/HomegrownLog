// Minimaler QR-Code-Encoder (Byte-Modus, Fehlerkorrektur M, Version 1 bis 10).
// qrMatrix(text) liefert ein Array aus Zeilen mit true/false oder null, wenn der Text zu lang ist.
const qrMatrix = (() => {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5];
  const roh = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; };
  const daten = v => Math.floor(roh(v) / 8) - ECC[v] * BLOCKS[v];
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  const rest = (bytes, n) => {
    let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
    const r = Array(n).fill(0);
    for (const b of bytes) { const f = b ^ r.shift(); r.push(0); if (f) g.slice(1).forEach((c, j) => r[j] ^= mul(c, f)); }
    return r;
  };
  const bch = (wert, bits, poly, hoch) => { let r = wert << bits; for (let i = hoch; i >= bits; i--) if ((r >> i) & 1) r ^= poly << (i - bits); return (wert << bits) | r; };
  return text => {
    const b = [...new TextEncoder().encode(text)];
    let v = 1; while (v <= 10 && daten(v) < b.length + (v < 10 ? 2 : 3)) v++;
    if (v > 10) return null;
    const bits = []; const put = (w, n) => { for (let i = n - 1; i >= 0; i--) bits.push((w >> i) & 1); };
    put(4, 4); put(b.length, v < 10 ? 8 : 16); b.forEach(x => put(x, 8));
    const kap = daten(v) * 8; put(0, Math.min(4, kap - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0xEC; cw.length < daten(v); p ^= 0xEC ^ 0x11) cw.push(p);
    const nb = BLOCKS[v], ne = ECC[v], gesamt = Math.floor(roh(v) / 8), kurz = nb - gesamt % nb, lang = Math.floor(gesamt / nb) - ne;
    const bl = [], er = []; for (let i = 0, k = 0; i < nb; i++) { const n = lang + (i < kurz ? 0 : 1); const d = cw.slice(k, k + n); k += n; bl.push(d); er.push(rest(d, ne)); }
    const fin = []; for (let i = 0; i <= lang; i++) bl.forEach((d, j) => { if (i < d.length) fin.push(d[i]); }); for (let i = 0; i < ne; i++) er.forEach(e => fin.push(e[i]));
    const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(false)), f = Array.from({ length: n }, () => Array(n).fill(false));
    const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = d; f[y][x] = true; } };
    const such = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    such(3, 3); such(n - 4, 3); such(3, n - 4);
    if (v > 1) { const a = Math.floor(v / 7) + 2, s = Math.ceil((v * 4 + 4) / (a * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < a; p -= s) pos.splice(1, 0, p);
      pos.forEach((x, i) => pos.forEach((y, j) => { if ((i || j) && (i || j !== a - 1) && (j || i !== a - 1)) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
    if (v >= 7) { const w = bch(v, 12, 0x1F25, 17); for (let i = 0; i < 18; i++) { const d = ((w >> i) & 1) === 1, x = n - 11 + i % 3, y = Math.floor(i / 3); set(x, y, d); set(y, x, d); } }
    const format = mask => { const w = bch((0 << 3) | mask, 10, 0x537, 14) ^ 0x5412, g = i => ((w >> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, true); };
    format(0);
    let i = 0; for (let x = n - 1; x >= 1; x -= 2) { if (x === 6) x = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const xx = x - j, yy = ((x + 1) & 2) === 0 ? n - 1 - k : k; if (!f[yy][xx] && i < fin.length * 8) { m[yy][xx] = ((fin[i >> 3] >> (7 - (i & 7))) & 1) === 1; i++; } } }
    const maske = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const strafe = g => { let s = 0;
      for (let t = 0; t < 2; t++) for (let a = 0; a < n; a++) { let lauf = 1; for (let c = 1; c < n; c++) { const gl = (t ? g[c][a] === g[c - 1][a] : g[a][c] === g[a][c - 1]); if (gl) { lauf++; if (lauf === 5) s += 3; else if (lauf > 5) s++; } else lauf = 1; }
        const ln = Array.from({ length: n }, (_, c) => t ? g[c][a] : g[a][c]).map(x => x ? 1 : 0).join('');
        for (const mu of ['10111010000', '00001011101']) { let p = -1; while ((p = ln.indexOf(mu, p + 1)) >= 0) s += 40; } }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) s += 3;
      const dunkel = g.flat().filter(Boolean).length; return s + Math.floor(Math.abs(dunkel * 20 - n * n * 10) / (n * n)) * 10; };
    let best = 0, bestS = Infinity, bestG;
    for (let k = 0; k < 8; k++) { const g = m.map((r, y) => r.map((d, x) => f[y][x] ? d : d !== maske[k](x, y))); const s = strafe(g); if (s < bestS) { bestS = s; best = k; bestG = g; } }
    bestG.forEach((r, y) => r.forEach((d, x) => { m[y][x] = d; })); format(best);
    return m;
  };
})();
const qrSvg = (text, px = 100) => { const m = qrMatrix(text); if (!m) return ''; const n = m.length + 8;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${m.map((r, y) => r.map((d, x) => d ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
