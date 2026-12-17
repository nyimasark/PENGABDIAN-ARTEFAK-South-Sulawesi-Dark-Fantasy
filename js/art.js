/* =====================================================================
   ART.JS — semua gambar dibuat lewat kode (pixel art prosedural),
   jadi game langsung jalan tanpa file gambar.
   Mau ganti desain? Lihat sprites.html + CONFIG.customAssets.
   ===================================================================== */
const Art = (() => {
  const T = CONFIG.tile, CW = 32, CH = 48;
  const C = CONFIG.colors;
  const store = {}, gens = {}, meta = {};
  let fallback;

  // ---------- util ----------
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
  const R = seed => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const h2r = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const r2h = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shade = (h, a) => { const [r, g, b] = h2r(h); return a >= 0 ? r2h(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a) : r2h(r * (1 + a), g * (1 + a), b * (1 + a)); };
  const rect = (g, c, x, y, w, h) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, c, cx, cy, r) => { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const dx = Math.floor(Math.sqrt(r * r - dy * dy + 0.25)); g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1); } };
  const ell = (g, c, cx, cy, rx, ry) => { g.fillStyle = c; for (let dy = -ry; dy <= ry; dy++) { const dx = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))); g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1); } };
  const line = (g, c, x0, y0, x1, y1, th = 1) => { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; g.fillStyle = c; for (;;) { g.fillRect(x0, y0, th, th); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
  // isi polygon tanpa antialias; fn(x,y) => warna
  const poly = (g, pts, fn) => {
    let y0 = Infinity, y1 = -Infinity; pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = []; const yy = y + 0.5;
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) { g.fillStyle = typeof fn === 'function' ? fn(x, y) : fn; g.fillRect(x, y, 1, 1); } }
    }
  };
  const outline = (c, color) => {
    const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), s = d.data, o = new Uint8ClampedArray(s), [r, gg, b] = h2r(color || C.outline);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (s[i + 3] > 40) continue;
      let n = false;
      if (x > 0 && s[i - 1] > 200) n = true; else if (x < w - 1 && s[i + 7] > 200) n = true; else if (y > 0 && s[i - w * 4 + 3] > 200) n = true; else if (y < h - 1 && s[i + w * 4 + 3] > 200) n = true;
      if (n) { o[i] = r; o[i + 1] = gg; o[i + 2] = b; o[i + 3] = 255; }
    }
    d.data.set(o); g.putImageData(d, 0, 0);
  };
  const flipX = src => { const [c, g] = mk(src.width, src.height); g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c; };

  function reg(key, w, h, fn, m) { gens[key] = { w, h, fn }; meta[key] = Object.assign({ ax: w / 2, ay: h }, m || {}); }
  function get(key) {
    if (!store[key]) {
      const d = gens[key];
      if (!d) { console.warn('Art: sprite tidak ada ->', key); return fallback || (fallback = mk(32, 32)[0]); }
      const [c, g] = mk(d.w, d.h); d.fn(g, c); store[key] = c;
    }
    return store[key];
  }

  // =====================================================================
  //  TILE
  // =====================================================================
  const speck = (g, r, base, cols, n, w = 1) => { for (let i = 0; i < n; i++) rect(g, cols[(r() * cols.length) | 0], (r() * T) | 0, (r() * T) | 0, 1 + ((r() * w) | 0), 1); };

  for (let v = 0; v < 4; v++) reg('tile.grass' + v, T, T, g => {
    const r = R(100 + v), [a, b, l] = C.grass; rect(g, a, 0, 0, T, T);
    speck(g, r, a, [b, b, l], 110, 3);
    for (let i = 0; i < 5; i++) { const x = 3 + ((r() * (T - 7)) | 0), y = 4 + ((r() * (T - 8)) | 0); rect(g, shade(a, -.3), x, y, 1, 2); rect(g, shade(a, -.3), x - 1, y - 1, 1, 1); rect(g, shade(a, -.3), x + 1, y - 1, 1, 1); rect(g, shade(a, .3), x, y - 1, 1, 1); }
    if (v === 3) for (let i = 0; i < 3; i++) { const x = 4 + ((r() * 22) | 0), y = 4 + ((r() * 22) | 0); const fc = ['#fff1b8', '#ffd1e0', '#ffffff'][i % 3]; rect(g, fc, x, y, 2, 2); rect(g, '#e6a020', x, y, 1, 1); }
  });
  for (let v = 0; v < 3; v++) reg('tile.sand' + v, T, T, g => {
    const r = R(200 + v), [a, b, l] = C.sand; rect(g, a, 0, 0, T, T); speck(g, r, a, [b, l, l], 80, 2);
    if (v === 2) { const x = 6 + ((r() * 18) | 0), y = 6 + ((r() * 18) | 0); rect(g, '#f6d6d0', x, y, 3, 2); rect(g, '#d49a98', x, y + 2, 3, 1); }
  });
  for (let f = 0; f < 4; f++) {
    const wave = (g, cols, ys, sp) => { const [a, b, l] = cols; rect(g, a, 0, 0, T, T); ys.forEach((y, i) => { const xo = (f * 8 + i * 11) % T; for (const o of [0, -T]) { rect(g, b, xo + o, y + 2, 12, 1); rect(g, l, xo + o + 1, y, 9, 1); rect(g, l, xo + o + 3, y - 1, 4, 1); } }); };
    reg('tile.water' + f, T, T, g => wave(g, C.water, [5, 15, 25]));
    reg('tile.deep' + f, T, T, g => wave(g, C.deep, [8, 22]));
  }
  for (let v = 0; v < 2; v++) reg('tile.path' + v, T, T, g => {
    const r = R(300 + v), [a, b, l] = C.path; rect(g, a, 0, 0, T, T); speck(g, r, a, [b, b, l], 70, 2);
    for (let i = 0; i < 5; i++) { const x = 2 + ((r() * 26) | 0), y = 2 + ((r() * 26) | 0); rect(g, l, x, y, 3, 2); rect(g, b, x, y + 2, 3, 1); }
  });
  reg('tile.rocktop', T, T, g => {
    const r = R(400), [a, b, l] = C.rock; rect(g, a, 0, 0, T, T); speck(g, r, a, [b, l], 90, 3);
    for (let i = 0; i < 3; i++) { const x = (r() * 24) | 0, y = (r() * 24) | 0; line(g, b, x, y, x + 5, y + 3); }
    rect(g, l, 0, 0, T, 2); rect(g, l, 0, 0, 2, T);
  });
  reg('tile.rockface', T, T, g => {
    const r = R(401), [a, b, l] = C.rock; rect(g, b, 0, 0, T, T); rect(g, shade(b, -.15), 0, T - 8, T, 8);
    for (let x = 0; x < T; x += 4 + ((r() * 4) | 0)) rect(g, shade(b, -.25), x, 0, 1, T);
    for (let i = 0; i < 18; i++) rect(g, l, (r() * T) | 0, (r() * (T - 6)) | 0, 1, 2 + ((r() * 4) | 0));
    rect(g, a, 0, 0, T, 4); rect(g, l, 0, 0, T, 1); rect(g, '#4d8a3a', 0, 4, T, 2); for (let x = 0; x < T; x += 3) rect(g, '#4d8a3a', x, 6, 1, (r() * 4) | 0);
  });
  reg('tile.stone', T, T, g => {
    const r = R(500), [a, b, l] = C.stone; rect(g, b, 0, 0, T, T);
    for (let y = 0; y < T; y += 16) for (let x = 0; x < T; x += 16) { const o = (y / 16) % 2 ? 8 : 0; const xx = (x + o) % T; rect(g, a, xx + 1, y + 1, 14, 14); rect(g, l, xx + 1, y + 1, 14, 1); rect(g, l, xx + 1, y + 1, 1, 14); speck(g, r, a, [b], 0); for (let i = 0; i < 6; i++) rect(g, shade(a, (r() - .5) * .2), xx + 2 + ((r() * 12) | 0), y + 2 + ((r() * 12) | 0), 2, 1); }
  });
  reg('tile.wood', T, T, g => {
    const r = R(600), [a, b, l] = C.wood; rect(g, a, 0, 0, T, T);
    for (let x = 0; x < T; x += 8) { rect(g, b, x, 0, 1, T); rect(g, l, x + 1, 0, 1, T); for (let i = 0; i < 4; i++) rect(g, b, x + 2 + ((r() * 4) | 0), (r() * T) | 0, 1, 3 + ((r() * 4) | 0)); }
    rect(g, shade(b, -.2), 0, 15, T, 1);
  });
  reg('tile.marble', T, T, g => {
    const r = R(700), [a, b, l] = C.marble; rect(g, a, 0, 0, T, T); rect(g, b, 16, 0, 16, 16); rect(g, b, 0, 16, 16, 16);
    for (let i = 0; i < 40; i++) rect(g, l, (r() * T) | 0, (r() * T) | 0, 2, 1);
    line(g, shade(b, -.1), 4, 6, 12, 10); line(g, shade(a, -.1), 20, 22, 28, 26);
    rect(g, shade(b, -.12), 0, 0, T, 1); rect(g, shade(b, -.12), 0, 0, 1, T);
  });
  reg('tile.carpet', T, T, g => {
    rect(g, '#8e1f2a', 0, 0, T, T); rect(g, '#d9b04a', 3, 0, 2, T); rect(g, '#d9b04a', 27, 0, 2, T);
    for (let y = 4; y < T; y += 12) { poly(g, [[16, y], [20, y + 4], [16, y + 8], [12, y + 4]], '#d9b04a'); poly(g, [[16, y + 2], [18, y + 4], [16, y + 6], [14, y + 4]], '#8e1f2a'); }
  });
  reg('tile.fortTop', T, T, g => {
    const r = R(800), [a, b, l] = C.fort; rect(g, a, 0, 0, T, T); speck(g, r, a, [b, l], 80, 2); rect(g, l, 0, 0, T, 2); rect(g, b, 0, 0, 1, T);
    for (let x = 0; x < T; x += 16) rect(g, b, x, 8, 1, 16);
  });
  reg('tile.fortFace', T, T, g => {
    const r = R(801), [a, b, l] = C.fort; rect(g, b, 0, 0, T, T);
    for (let y = 0; y < T; y += 8) for (let x = 0; x < T; x += 16) { const xx = (x + ((y / 8) % 2 ? 8 : 0)) % T; rect(g, a, xx + 1, y + 1, 14, 6); rect(g, l, xx + 1, y + 1, 14, 1); for (let i = 0; i < 4; i++) rect(g, shade(a, (r() - .5) * .2), xx + 2 + ((r() * 12) | 0), y + 2 + ((r() * 4) | 0), 2, 1); }
    rect(g, a, 0, 0, T, 3); rect(g, l, 0, 0, T, 1);
  });
  reg('tile.intWall', T, T, g => {
    const [a, b, l] = C.wood; rect(g, shade(a, -.25), 0, 0, T, T);
    for (let x = 0; x < T; x += 8) { rect(g, shade(b, -.3), x, 0, 1, T); rect(g, shade(a, -.1), x + 1, 0, 1, T); }
    rect(g, shade(b, -.15), 0, 20, T, 12); rect(g, shade(l, -.1), 0, 20, T, 1); rect(g, shade(b, -.5), 0, T - 2, T, 2);
  });
  reg('tile.intTop', T, T, g => { const [a, b] = C.wood; rect(g, shade(b, -.55), 0, 0, T, T); for (let x = 0; x < T; x += 8) rect(g, shade(b, -.65), x, 0, 1, T); });
  reg('tile.dock', T, T, g => {
    const r = R(900), [a, b, l] = C.wood; rect(g, b, 0, 0, T, T);
    for (let y = 0; y < T; y += 8) { rect(g, a, 0, y + 1, T, 6); rect(g, l, 0, y + 1, T, 1); rect(g, shade(b, -.3), 0, y, T, 1); rect(g, shade(a, -.15), 2 + ((r() * 24) | 0), y + 3, 4, 1); }
    rect(g, shade(b, -.4), 2, 3, 2, 2); rect(g, shade(b, -.4), 28, 19, 2, 2);
  });

  // ---- overlay tepi (grass menimpa sand, sand menimpa air, dst.) ----
  const edgeCache = {};
  function edge(kind, side, foam) {
    const key = kind + side + (foam ? 'f' : ''); if (edgeCache[key]) return edgeCache[key];
    const [c, g] = mk(T, T), r = R(kind * 31 + side.charCodeAt(0) * 7 + (foam ? 5 : 0));
    const cols = kind === K.GRASS ? C.grass : kind === K.SAND ? C.sand : kind === K.PATH ? C.path : C.water;
    const dep = []; let p = 0; for (let i = 0; i < T; i++) { p += (r() - .5) * 1.6; p = Math.max(-2, Math.min(2, p)); dep.push(Math.round(5 + p + Math.sin(i * .55 + kind) * 1.4)); }
    const put = (i, j, col) => { let x, y; if (side === 'N') { x = i; y = j; } else if (side === 'S') { x = i; y = T - 1 - j; } else if (side === 'W') { x = j; y = i; } else { x = T - 1 - j; y = i; } rect(g, col, x, y, 1, 1); };
    for (let i = 0; i < T; i++) {
      for (let j = 0; j < dep[i]; j++) put(i, j, j === dep[i] - 1 ? shade(cols[1], -.12) : (r() < .12 ? cols[1] : r() > .9 ? cols[2] : cols[0]));
      if (foam) { if (r() < .75) put(i, dep[i], 'rgba(255,255,255,.85)'); if (r() < .3) put(i, dep[i] + 1, 'rgba(255,255,255,.5)'); }
    }
    return edgeCache[key] = c;
  }

  // =====================================================================
  //  KARAKTER  (sheet 4 kolom x 4 baris: bawah, kiri, kanan, atas)
  // =====================================================================
  function drawChar(g, dir, fr, o) {
    const sk = o.skin || '#e6b088', skS = shade(sk, -.2);
    const hair = o.hair || '#2a1c14', hairL = shade(hair, .25);
    const shirt = o.shirt || '#2f9aa0', shirtS = shade(shirt, -.25), shirtL = shade(shirt, .2);
    const pants = o.pants || '#33405a', pantsS = shade(pants, -.28);
    const shoe = o.shoe || '#46301f';
    const out = o.outfit || 'shirt';
    const st = [0, -1, 0, 1][fr], bob = (fr & 1) ? -1 : 0, Y = y => y + bob;
    const side = dir === 1, back = dir === 3, flt = out === 'robe';
    const skirtOut = out === 'sarung' || out === 'bodo' || out === 'robe2';
    const sar = o.sarung || ['#7a1f2b', '#d9b34a'];

    // ---- robe (hezkel) ----
    if (flt) {
      const dark = shirt, mid = shade(shirt, .25), glow = o.glow || '#ff4fd8';
      for (let x = 5; x <= 26; x++) { const bot = 44 + (Math.round(Math.sin((x + fr * 3) * .9) * 2)) - (x < 8 || x > 23 ? 5 : 0); rect(g, x < 14 ? dark : mid, x, Y(20), 1, bot - Y(20)); }
      rect(g, shade(dark, -.4), 5, Y(20), 22, 3);
      // lengan melayang
      rect(g, mid, 3, Y(24) + st, 4, 10); rect(g, mid, 25, Y(24) - st, 4, 10);
      rect(g, '#cfa0ff', 3, Y(34) + st, 4, 3); rect(g, '#cfa0ff', 25, Y(34) - st, 4, 3);
      disc(g, dark, 16, Y(13), 10); disc(g, shade(dark, .12), 14, Y(11), 7);
      if (!back) { rect(g, '#05020a', 10, Y(10), 12, 10); rect(g, glow, 12, Y(14), 3, 2); rect(g, glow, 18, Y(14), 3, 2); rect(g, '#fff', 13, Y(14), 1, 1); rect(g, '#fff', 19, Y(14), 1, 1); }
      // bara api di tangan
      disc(g, '#8a2bd6', 5, Y(30) + st, 3); disc(g, '#e08aff', 5, Y(29) + st, 1);
      return;
    }

    // ---- kaki ----
    if (!side) {
      const lb = 44 + (st === -1 ? -2 : 0), rb = 44 + (st === 1 ? -2 : 0);
      if (skirtOut) { rect(g, shoe, 11, lb - 3, 5, 3); rect(g, shoe, 17, rb - 3, 5, 3); }
      else { rect(g, pants, 11, 35, 5, lb - 35); rect(g, pantsS, 14, 35, 2, lb - 35); rect(g, pants, 17, 35, 5, rb - 35); rect(g, pantsS, 17, 35, 2, rb - 35); rect(g, shoe, 10, lb - 3, 6, 3); rect(g, shoe, 17, rb - 3, 6, 3); }
    } else {
      const a = 14 - st * 3, b = 14 + st * 3, la = st === 1 ? -2 : 0, lb2 = st === -1 ? -2 : 0;
      if (skirtOut) { rect(g, shoe, a - 2, 41 + la, 7, 3); rect(g, shoe, b - 2, 41 + lb2, 7, 3); }
      else { rect(g, pantsS, a, 35, 5, 9 + la); rect(g, shoe, a - 2, 41 + la, 7, 3); rect(g, pants, b, 35, 5, 9 + lb2); rect(g, shoe, b - 2, 41 + lb2, 7, 3); }
    }

    // ---- sarung / rok ----
    const skirt = (x0, x1, y0, y1, sway) => {
      rect(g, sar[0], x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      for (let yy = y0; yy <= y1; yy += 4) for (let xx = x0; xx <= x1; xx += 4) if ((((xx - x0) >> 2) + ((yy - y0) >> 2)) & 1) rect(g, sar[1], xx, yy, Math.min(4, x1 - xx + 1), Math.min(4, y1 - yy + 1));
      rect(g, shade(sar[0], -.35), x0, y1 - 1, x1 - x0 + 1, 2);
    };
    if (out === 'robe2') { rect(g, shirt, 9, 30, 14, 14); rect(g, shirtL, 10, 30, 2, 14); rect(g, shade(shirt, -.2), 19, 30, 4, 14); rect(g, '#b79d62', 9, 30, 14, 2); rect(g, shade(shirt, -.3), 9, 42, 14, 2); }

    // ---- badan ----
    const tY = Y(21), shortTorso = skirtOut && out !== 'robe2';
    const tH = out === 'robe2' ? 16 : shortTorso ? 11 : 14;
    if (!side) {
      rect(g, shirt, 9, tY, 14, tH); rect(g, shirtS, 19, tY, 4, tH); rect(g, shirtL, 10, tY + 1, 2, tH - 2);
      if (out === 'shirt' && !back) { rect(g, shirtL, 14, tY, 4, 2); rect(g, shirtS, 15, tY + 2, 2, tH - 3); rect(g, '#f4f4f4', 12, tY + 4, 8, 1); }
      if (out === 'bodo') { rect(g, shirtL, 13, tY, 6, 2); rect(g, '#f2d36b', 12, tY + 2, 8, 1); for (let i = 0; i < 4; i++) rect(g, shirtL, 11 + i * 3, tY + 5, 1, 4); }
      if (out === 'armor') {
        rect(g, '#9ca3ad', 9, tY, 14, 11); rect(g, '#cfd5dc', 10, tY + 1, 5, 8); rect(g, '#6d737c', 19, tY, 4, 11); rect(g, '#d4a62a', 9, tY + 10, 14, 2); rect(g, '#d4a62a', 15, tY + 2, 2, 7);
        rect(g, shirt, 9, tY + 12, 14, 3); // kain merah
        rect(g, '#d4a62a', 5, tY - 1, 5, 4); rect(g, '#d4a62a', 22, tY - 1, 5, 4);
      }
      if (out === 'sarung' || out === 'bodo') skirt(9, 22, tY + tH - 2, 43);
    } else {
      rect(g, shirt, 11, tY, 10, tH); rect(g, shirtS, 17, tY, 4, tH); rect(g, shirtL, 11, tY + 1, 2, tH - 2);
      if (out === 'armor') { rect(g, '#9ca3ad', 11, tY, 10, 11); rect(g, '#cfd5dc', 11, tY + 1, 3, 8); rect(g, '#d4a62a', 11, tY + 10, 10, 2); rect(g, shirt, 11, tY + 12, 10, 3); rect(g, '#d4a62a', 12, tY - 1, 6, 4); }
      if (out === 'sarung' || out === 'bodo') skirt(11, 20, tY + tH - 2, 43);
    }
    if (o.pack && (back || side)) { if (back) { rect(g, o.pack, 10, Y(22), 12, 10); rect(g, shade(o.pack, -.3), 10, Y(29), 12, 3); rect(g, shade(o.pack, .25), 11, Y(23), 3, 6); } else rect(g, o.pack, 17, Y(22), 5, 10); }

    // ---- lengan ----
    const sl = out === 'bodo' ? shirt : out === 'armor' ? '#9ca3ad' : shirt, sh = out === 'bodo' ? 4 : 9;
    if (!side) {
      const la = st, ra = -st;
      rect(g, sl, 6, Y(22) + la, 3, sh); rect(g, out === 'bodo' ? sk : sk, 6, Y(22) + la + sh, 3, 12 - sh + 0); rect(g, sk, 6, Y(22) + la + 9, 3, 3);
      rect(g, sl, 23, Y(22) + ra, 3, sh); rect(g, sk, 23, Y(22) + ra + sh, 3, 12 - sh); rect(g, sk, 23, Y(22) + ra + 9, 3, 3);
      if (out === 'bodo') { rect(g, '#f2d36b', 6, Y(22) + la + 8, 3, 1); rect(g, '#f2d36b', 23, Y(22) + ra + 8, 3, 1); }
    } else {
      const ax = 14 + st * 3; rect(g, shirtS, ax - 1, Y(22), 4, sh); rect(g, sk, ax - 1, Y(22) + sh, 4, 12 - sh); rect(g, skS, ax - 1, Y(22) + 9, 4, 3);
    }

    // ---- kepala ----
    const hy = Y(8);
    if (!side) {
      rect(g, sk, 10, hy + 1, 12, 12); rect(g, sk, 11, hy, 10, 14); rect(g, skS, 10, hy + 11, 12, 2);
      if (back) { rect(g, hair, 9, hy - 2, 14, 15); rect(g, hair, 10, hy - 3, 12, 1); rect(g, hairL, 12, hy - 1, 6, 2); rect(g, shade(hair, -.25), 10, hy + 8, 12, 4); }
      else {
        rect(g, hair, 9, hy - 2, 14, 7); rect(g, hair, 9, hy, 3, 10); rect(g, hair, 20, hy, 3, 10); rect(g, hair, 10, hy - 3, 12, 1);
        rect(g, hair, 11, hy + 4, 4, 2); rect(g, hair, 16, hy + 4, 5, 1); rect(g, hairL, 12, hy - 1, 5, 1);
        rect(g, '#1b1620', 12, hy + 7, 2, 3); rect(g, '#1b1620', 18, hy + 7, 2, 3); rect(g, '#fff', 12, hy + 7, 1, 1); rect(g, '#fff', 18, hy + 7, 1, 1);
        rect(g, '#e88d83', 11, hy + 10, 2, 1); rect(g, '#e88d83', 19, hy + 10, 2, 1); rect(g, '#9a4b3f', 15, hy + 11, 2, 1);
      }
    } else {
      rect(g, sk, 10, hy + 1, 11, 12); rect(g, sk, 11, hy, 9, 14); rect(g, skS, 10, hy + 11, 11, 2);
      rect(g, sk, 9, hy + 7, 1, 3);
      rect(g, hair, 10, hy - 2, 12, 7); rect(g, hair, 15, hy, 7, 12); rect(g, hair, 10, hy - 3, 11, 1); rect(g, hair, 10, hy + 4, 3, 1); rect(g, hairL, 12, hy - 1, 5, 1);
      rect(g, '#1b1620', 11, hy + 7, 2, 3); rect(g, '#fff', 11, hy + 7, 1, 1); rect(g, '#e88d83', 12, hy + 10, 2, 1);
      rect(g, skS, 16, hy + 7, 2, 3);
    }
    if (o.beard && !back) { if (!side) { rect(g, '#f2f2f2', 11, hy + 9, 10, 6); rect(g, '#d8d8d8', 12, hy + 13, 8, 2); rect(g, '#fff', 14, hy + 9, 4, 1); } else { rect(g, '#f2f2f2', 10, hy + 9, 6, 6); rect(g, '#d8d8d8', 11, hy + 13, 4, 2); } }

    // ---- topi / aksesori kepala ----
    const hat = o.hat || 'none';
    if (hat === 'songkok') { rect(g, '#15110f', 10, hy - 6, 12, 7); rect(g, '#15110f', 11, hy - 7, 10, 1); rect(g, '#d4a62a', 10, hy - 1, 12, 1); for (let i = 0; i < 3; i++) rect(g, '#d4a62a', 12 + i * 3, hy - 4, 1, 2); }
    if (hat === 'bun') { disc(g, hair, 16, hy - 5, 4); rect(g, shade(hair, .3), 14, hy - 7, 2, 1); rect(g, '#ff7aa8', 19, hy - 5, 2, 2); rect(g, '#ffd24a', 20, hy - 6, 1, 1); if (!side) { rect(g, hair, 9, hy + 6, 2, 8); rect(g, hair, 21, hy + 6, 2, 8); } if (back) rect(g, hair, 10, hy + 6, 12, 8); }
    if (hat === 'helmet') { rect(g, '#9ca3ad', 9, hy - 5, 14, 8); rect(g, '#cfd5dc', 10, hy - 5, 6, 2); rect(g, '#6d737c', 19, hy - 3, 4, 6); rect(g, '#d4a62a', 9, hy + 2, 14, 1); rect(g, '#c0302a', 14, hy - 12, 4, 8); rect(g, '#c0302a', 17, hy - 10, 3, 6); rect(g, '#e85a4a', 15, hy - 12, 1, 6); }
    if (hat === 'headband') { rect(g, '#c0302a', 9, hy + 1, 14, 3); rect(g, '#e85a4a', 10, hy + 1, 12, 1); if (!side) rect(g, '#c0302a', 21, hy + 4, 3, 4); else rect(g, '#c0302a', 20, hy + 3, 4, 5); }

    // ---- barang di tangan ----
    const held = o.held || 'none', hx = side ? 8 : 26;
    if (held === 'staff' || held === 'staff2') {
      rect(g, '#6b4423', hx, Y(9), 2, 36); rect(g, '#8a5a30', hx, Y(9), 1, 36);
      if (held === 'staff') { disc(g, '#8fe6ff', hx + 1, Y(8), 3); disc(g, '#fff', hx, Y(7), 1); } else { rect(g, '#e8d8a0', hx - 2, Y(10), 6, 8); rect(g, '#9a844a', hx - 2, Y(10), 6, 1); rect(g, '#9a844a', hx - 2, Y(17), 6, 1); }
    }
    if (held === 'spear') { rect(g, '#6b4423', hx, Y(6), 2, 38); rect(g, '#8a5a30', hx, Y(6), 1, 38); poly(g, [[hx - 2, Y(6)], [hx + 1, Y(-6)], [hx + 4, Y(6)]], '#cfd5dc'); rect(g, '#8a929b', hx + 1, Y(-3), 1, 8); rect(g, '#c0302a', hx - 1, Y(6), 5, 3); }
    if (held === 'fan') { const fx = side ? 6 : 25; ell(g, '#e8c040', fx + 3, Y(26), 5, 5); ell(g, '#b8202f', fx + 3, Y(26), 3, 3); rect(g, '#6b4423', fx + 2, Y(30), 2, 4); }
  }
  function charSheet(o) {
    const [c, g] = mk(CW * 4, CH * 4);
    for (let col = 0; col < 4; col++) {
      const cells = {};
      for (const [row, d] of [[0, 0], [1, 1], [3, 3]]) { const [cc, gg] = mk(CW, CH); drawChar(gg, d, col, o); outline(cc, o.outline); cells[row] = cc; }
      cells[2] = flipX(cells[1]);
      for (let row = 0; row < 4; row++) g.drawImage(cells[row], col * CW, row * CH);
    }
    return c;
  }
  for (const k in CONFIG.characters) reg(k, CW * 4, CH * 4, (g, c) => g.drawImage(charSheet(CONFIG.characters[k]), 0, 0), { ax: 16, ay: 45, sheet: true });

  // monster Bayangan (4 frame 32x32)
  reg('mob.bayangan', 128, 32, g => {
    for (let f = 0; f < 4; f++) {
      const [c, gg] = mk(32, 32), bob = Math.round(Math.sin(f * Math.PI / 2) * 1.5);
      disc(gg, '#3a1f5e', 16, 14 + bob, 10); rect(gg, '#3a1f5e', 6, 14 + bob, 21, 10);
      for (let x = 6; x <= 26; x++) { const b = 26 + bob + Math.round(Math.sin((x + f * 4) * .7) * 2); rect(gg, '#3a1f5e', x, 22 + bob, 1, b - 22 - bob); }
      disc(gg, '#5a3590', 13, 11 + bob, 5); rect(gg, '#5a3590', 8, 12 + bob, 3, 6);
      rect(gg, '#ff4fd8', 11, 14 + bob, 3, 4); rect(gg, '#ff4fd8', 18, 14 + bob, 3, 4); rect(gg, '#fff', 11, 14 + bob, 1, 1); rect(gg, '#fff', 18, 14 + bob, 1, 1);
      rect(gg, '#150a24', 14, 20 + bob, 5, 2);
      outline(c, '#120a1e'); g.drawImage(c, f * 32, 0);
    }
  }, { ax: 16, ay: 29, sheet: true, frames: 4 });

  // =====================================================================
  //  OBJEK
  // =====================================================================
  const leafTree = (g, pal, seed) => {
    const r = R(seed), [dk, md, lt, hl] = pal;
    rect(g, '#4e3018', 24, 88, 16, 3); rect(g, '#6b4423', 27, 56, 10, 34); rect(g, '#4e3018', 33, 56, 4, 34); rect(g, '#8a5a30', 28, 58, 2, 28);
    const blobs = [[32, 32, 22], [17, 46, 15], [47, 46, 15], [32, 56, 14], [24, 28, 12], [42, 30, 12]];
    blobs.forEach(([x, y, rr]) => disc(g, dk, x, y + 3, rr));
    blobs.forEach(([x, y, rr]) => disc(g, md, x, y, rr));
    blobs.forEach(([x, y, rr]) => disc(g, lt, x - 3, y - 4, Math.floor(rr * .6)));
    for (let i = 0; i < 70; i++) { const x = 8 + r() * 48, y = 8 + r() * 56; if (Math.hypot(x - 32, y - 40) < 26) rect(g, r() < .5 ? hl : dk, x, y, 2, 1); }
  };
  reg('obj.tree0', 64, 96, g => leafTree(g, ['#2a6228', '#388434', '#54a548', '#84cc60'], 11), { ax: 32, ay: 92 });
  reg('obj.tree1', 64, 96, g => leafTree(g, ['#235a2f', '#2f7a3e', '#48a058', '#7cd08c'], 12), { ax: 32, ay: 92 });
  reg('obj.palm', 72, 112, g => {
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([36 + Math.sin(t * 1.4) * 8 - t * 4, 108 - t * 70]); }
    pts.forEach(([x, y], i) => { rect(g, i % 6 < 3 ? '#9a6a3a' : '#7a5028', x - 3, y, 7, 3); rect(g, '#5e3c1c', x + 2, y, 2, 3); });
    const [tx, ty] = pts[pts.length - 1];
    for (let a = 0; a < 7; a++) { const ang = a / 7 * Math.PI * 2 + .3; for (let s = 0; s < 22; s++) { const px = tx + Math.cos(ang) * s * 1.35, py = ty + Math.sin(ang) * s * .55 + s * s * .035 - 2; const th = Math.max(1, 4 - s * .18); rect(g, s % 5 === 0 ? '#2b7a2e' : '#3c9a3c', px, py, th, th); } }
    disc(g, '#6a4a22', tx - 2, ty + 4, 3); disc(g, '#6a4a22', tx + 3, ty + 5, 3);
  }, { ax: 36, ay: 108 });
  reg('obj.bush', 32, 28, g => { const r = R(21); disc(g, '#2f7a30', 16, 18, 10); disc(g, '#3f9a3e', 10, 16, 7); disc(g, '#3f9a3e', 22, 16, 7); disc(g, '#5cb653', 14, 13, 5); for (let i = 0; i < 4; i++) rect(g, '#ff6f91', 6 + r() * 20, 10 + r() * 12, 2, 2); }, { ax: 16, ay: 26 });
  reg('obj.rock', 32, 24, g => { poly(g, [[3, 22], [6, 10], [14, 4], [24, 7], [29, 16], [28, 22]], '#7d838b'); poly(g, [[6, 10], [14, 4], [24, 7], [20, 12], [10, 14]], '#a9aeb4'); poly(g, [[20, 12], [24, 7], [29, 16], [28, 22], [22, 22]], '#5f656c'); }, { ax: 16, ay: 22 });
  reg('obj.flowers', 32, 16, g => { const r = R(22); for (let i = 0; i < 6; i++) { const x = 3 + r() * 24, y = 4 + r() * 8; rect(g, '#3f9a3e', x, y + 2, 1, 4); rect(g, ['#ffd24a', '#ff7aa8', '#ffffff', '#b58cff'][i % 4], x - 1, y, 3, 3); rect(g, '#e6a020', x, y + 1, 1, 1); } }, { ax: 16, ay: 14 });
  reg('obj.sign', 32, 40, g => { rect(g, '#5a3a1c', 14, 18, 4, 20); rect(g, '#c58850', 3, 4, 26, 16); rect(g, '#e0a868', 3, 4, 26, 2); rect(g, '#8b5530', 3, 18, 26, 2); for (let i = 0; i < 3; i++) rect(g, '#5a3a1c', 7, 8 + i * 4, 18 - i * 3, 1); rect(g, '#3a2410', 4, 5, 1, 1); rect(g, '#3a2410', 27, 5, 1, 1); }, { ax: 16, ay: 38 });
  reg('obj.lamp', 24, 64, g => { rect(g, '#3a3a44', 10, 22, 4, 40); rect(g, '#2a2a32', 7, 60, 10, 3); rect(g, '#2a2a32', 5, 14, 14, 8); rect(g, '#ffcf6a', 7, 16, 10, 5); rect(g, '#fff4c8', 9, 17, 5, 2); rect(g, '#2a2a32', 8, 10, 8, 4); rect(g, '#c0302a', 10, 8, 4, 2); }, { ax: 12, ay: 62 });
  reg('obj.crate', 32, 32, g => { rect(g, '#8b5530', 2, 4, 28, 26); rect(g, '#c58850', 3, 5, 26, 3); rect(g, '#a8693a', 3, 8, 26, 21); rect(g, '#6b4020', 14, 5, 3, 24); rect(g, '#6b4020', 3, 16, 26, 3); rect(g, '#3a2410', 4, 6, 2, 2); }, { ax: 16, ay: 30 });
  reg('obj.barrel', 24, 32, g => { ell(g, '#8b5530', 12, 16, 10, 13); ell(g, '#a8693a', 12, 15, 8, 11); rect(g, '#3a3a44', 3, 9, 18, 2); rect(g, '#3a3a44', 3, 21, 18, 2); rect(g, '#c58850', 8, 6, 3, 18); ell(g, '#c58850', 12, 5, 8, 3); }, { ax: 12, ay: 29 });
  reg('obj.lesung', 64, 32, g => { rect(g, '#6b4423', 4, 12, 56, 16); rect(g, '#8a5a30', 4, 10, 56, 4); rect(g, '#2b1a0c', 8, 10, 48, 3); rect(g, '#4e3018', 4, 24, 56, 4); rect(g, '#d8d0a0', 12, 9, 40, 2); rect(g, '#8a5a30', 14, 0, 3, 20); rect(g, '#8a5a30', 40, 2, 3, 18); }, { ax: 32, ay: 28 });

  reg('obj.bale', 80, 88, g => {
    rect(g, '#5a3a1c', 8, 46, 5, 38); rect(g, '#5a3a1c', 67, 46, 5, 38); rect(g, '#7a4e28', 8, 46, 2, 38);
    rect(g, '#c58850', 4, 62, 72, 8); rect(g, '#e0a868', 4, 62, 72, 2); rect(g, '#8b5530', 4, 68, 72, 3);
    for (let x = 8; x < 76; x += 8) rect(g, '#8b5530', x, 63, 1, 6);
    rect(g, '#5a3a1c', 6, 28, 4, 36); rect(g, '#5a3a1c', 70, 28, 4, 36);
    poly(g, [[0, 34], [40, 4], [80, 34]], (x, y) => ((y >> 2) + (x >> 3)) % 2 ? '#c9a24e' : '#b88f3c');
    poly(g, [[0, 34], [40, 4], [80, 34], [76, 34], [40, 9], [4, 34]], '#8a6a2a');
    rect(g, '#fff0c8', 36, 22, 8, 6);
  }, { ax: 40, ay: 84 });

  // ---- rumah panggung Bugis ----
  const house = (pal, seed) => g => {
    const [wall, wallD, roofA, roofB, trim] = pal;
    // kolong + tiang
    rect(g, 'rgba(0,0,0,.35)', 30, 124, 118, 46);
    [34, 52, 70, 106, 124, 142].forEach(x => { rect(g, '#5a3a1c', x, 112, 6, 60); rect(g, '#7a4e28', x, 112, 2, 60); rect(g, '#3a2410', x - 2, 168, 10, 4); });
    rect(g, '#3a2410', 28, 110, 120, 6);
    // tangga
    for (let i = 0; i < 9; i++) { rect(g, '#c58850', 76, 120 + i * 6, 24, 5); rect(g, '#e0a868', 76, 120 + i * 6, 24, 1); rect(g, '#8b5530', 76, 124 + i * 6, 24, 1); }
    rect(g, '#5a3a1c', 74, 118, 3, 56); rect(g, '#5a3a1c', 99, 118, 3, 56);
    // badan
    rect(g, wall, 26, 66, 124, 46); for (let x = 28; x < 150; x += 6) rect(g, wallD, x, 66, 1, 46);
    rect(g, shade(wall, .15), 26, 66, 124, 2); rect(g, wallD, 26, 106, 124, 6);
    [[40, 78], [118, 78]].forEach(([x, y]) => { rect(g, '#3a2410', x - 2, y - 2, 24, 24); rect(g, '#1a1220', x, y, 20, 20); rect(g, '#9ed8ee', x + 1, y + 1, 18, 8); rect(g, '#e0f6ff', x + 2, y + 2, 5, 2); rect(g, '#c58850', x - 3, y, 3, 20); rect(g, '#c58850', x + 20, y, 3, 20); rect(g, '#3a2410', x + 9, y, 2, 20); });
    rect(g, '#3a2410', 76, 80, 26, 32); rect(g, '#1a1220', 78, 82, 22, 30); rect(g, '#8e1f2a', 78, 82, 22, 6); rect(g, '#d9b04a', 78, 88, 22, 1); rect(g, '#3a1a14', 80, 90, 18, 22);
    // atap — dua sisi, depan segitiga bertingkat (timpa laja)
    poly(g, [[6, 72], [88, 4], [170, 72], [170, 80], [6, 80]], (x, y) => { const row = Math.floor((y - 4) / 5); return ((row + (x >> 3)) % 2) ? roofA : roofB; });
    poly(g, [[6, 72], [88, 4], [170, 72], [162, 72], [88, 14], [14, 72]], shade(roofA, -.35));
    poly(g, [[28, 68], [88, 20], [148, 68]], wall);
    poly(g, [[28, 68], [88, 20], [148, 68], [142, 68], [88, 26], [34, 68]], shade(trim, -.2));
    for (let i = 1; i <= 2; i++) { const o = i * 12; poly(g, [[28 + o, 68], [88, 20 + o * .8], [148 - o, 68], [142 - o, 68], [88, 26 + o * .8], [34 + o, 68]], trim); }
    for (let x = 36; x < 142; x += 5) rect(g, wallD, x, 58, 1, 10);
    rect(g, '#3a2410', 6, 80, 164, 3); rect(g, 'rgba(0,0,0,.28)', 26, 83, 124, 4);
    // finial (cenampa)
    line(g, '#3a2410', 80, 0, 96, 14, 3); line(g, '#3a2410', 96, 0, 80, 14, 3); rect(g, '#d4a62a', 87, 2, 3, 3);
  };
  reg('obj.house', 176, 176, house(['#b27238', '#8b5530', '#8c4a2b', '#7a3b22', '#e0a868']), { ax: 88, ay: 172 });
  reg('obj.house2', 176, 176, house(['#a86a40', '#7a4a2a', '#6a5a3a', '#7a6a46', '#d8b878']), { ax: 88, ay: 172 });

  // ---- tongkonan ----
  reg('obj.tongkonan', 192, 176, g => {
    [[38, 6], [60, 6], [90, 6], [112, 6], [134, 6]].forEach(([x]) => { rect(g, '#4a2a14', x, 116, 7, 56); rect(g, '#6a4020', x, 116, 2, 56); });
    rect(g, 'rgba(0,0,0,.35)', 34, 128, 124, 42);
    rect(g, '#2a1a10', 28, 108, 136, 8);
    // badan berukir
    rect(g, '#1c1410', 32, 70, 128, 40);
    for (let x = 34; x < 158; x += 16) { poly(g, [[x, 72], [x + 7, 72], [x + 7, 80], [x, 80]], '#c0302a'); rect(g, '#f1e6c8', x + 2, 74, 3, 4); poly(g, [[x + 8, 92], [x + 15, 92], [x + 12, 100], [x + 8, 100]], '#e0b020'); rect(g, '#c0302a', x, 102, 14, 4); }
    rect(g, '#f1e6c8', 32, 86, 128, 3); rect(g, '#c0302a', 32, 90, 128, 2);
    rect(g, '#0a0608', 84, 84, 24, 26); rect(g, '#c0302a', 84, 84, 24, 3);
    for (let i = 0; i < 9; i++) { rect(g, '#8a5a30', 86, 118 + i * 6, 20, 5); rect(g, '#c58850', 86, 118 + i * 6, 20, 1); }
    // atap perahu
    const top = x => 68 - 54 * Math.pow(Math.abs(x - 96) / 96, 1.7) * -1; // placeholder agar tidak NaN
    for (let x = 2; x < 190; x++) {
      const t = (x - 96) / 94, y0 = 26 + 38 * t * t + (Math.abs(t) > .8 ? -(Math.abs(t) - .8) * 70 : 0) * -1 - (Math.abs(t) > .84 ? (Math.abs(t) - .84) * 120 : 0);
      const yTop = Math.round(Math.min(y0, 70)), yBot = Math.round(yTop + 36 - Math.abs(t) * 14);
      for (let y = yTop; y < yBot; y++) { const band = ((y - yTop) >> 2) + (x >> 4); rect(g, band % 2 ? '#8a6a3a' : '#7a5a2e', x, y, 1, 1); }
      rect(g, '#b8904c', x, yTop, 1, 2); rect(g, '#4a3418', x, yBot - 2, 1, 2);
    }
    rect(g, '#3a2410', 90, 40, 12, 3);
    // tanduk kerbau di tiang depan
    for (let i = 0; i < 4; i++) rect(g, '#f1e6c8', 100 + (i % 2) * 6 - 3, 94 - i * 3 + 8, 6, 3);
  }, { ax: 96, ay: 172 });

  // ---- pinisi ----
  reg('obj.pinisi', 224, 192, g => {
    // layar
    const sail = (pts, c) => { poly(g, pts, (x, y) => ((x + y) % 11 < 1) ? shade(c, -.12) : c); };
    sail([[112, 14], [112, 108], [60, 108]], '#f4ead0'); sail([[114, 16], [114, 108], [168, 108]], '#efe0b8'); sail([[56, 112], [100, 120], [20, 120]], '#f4ead0');
    sail([[116, 24], [186, 110], [116, 110]], '#e8d6a8');
    rect(g, '#6b4423', 110, 10, 4, 112); rect(g, '#6b4423', 168, 40, 4, 84); rect(g, '#8a5a30', 110, 10, 1, 112);
    rect(g, '#c0302a', 114, 12, 18, 8); rect(g, '#f4f4f4', 114, 16, 18, 3);
    line(g, '#3a2410', 112, 14, 28, 124); line(g, '#3a2410', 112, 14, 196, 128); line(g, '#3a2410', 170, 42, 196, 128);
    // lambung
    poly(g, [[6, 124], [220, 124], [208, 168], [60, 176], [24, 160]], (x, y) => y < 134 ? '#c0302a' : y < 140 ? '#f1e6c8' : ((x >> 3) % 2 ? '#5a3a1c' : '#4e3018'));
    rect(g, '#2a1a10', 6, 122, 214, 3); rect(g, '#e0a868', 8, 124, 210, 1);
    for (let x = 30; x < 205; x += 20) { disc(g, '#1a1220', x, 148, 3); rect(g, '#9ed8ee', x - 1, 147, 2, 1); }
    // kabin
    rect(g, '#8b5530', 150, 104, 52, 20); rect(g, '#c58850', 150, 104, 52, 3); rect(g, '#3a2410', 160, 110, 10, 14);
    rect(g, '#5a3a1c', 4, 112, 12, 12); poly(g, [[4, 112], [-2, 108], [16, 112]], '#5a3a1c');
  }, { ax: 112, ay: 176 });

  // ---- altar ritual ----
  reg('obj.altarFloor', 192, 192, g => {
    ell(g, '#6d6258', 96, 96, 92, 92); ell(g, '#8d8176', 96, 96, 86, 86); ell(g, '#6d6258', 96, 96, 70, 70); ell(g, '#a39789', 96, 96, 66, 66); ell(g, '#7d7268', 96, 96, 40, 40); ell(g, '#b8ab9c', 96, 96, 36, 36);
    const r = R(77);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, x = 96 + Math.cos(a) * 78, y = 96 + Math.sin(a) * 78; rect(g, '#4d4238', x - 2, y - 2, 4, 4); rect(g, '#d4a62a', x - 1, y - 1, 2, 2); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = 96 + Math.cos(a) * 52, y = 96 + Math.sin(a) * 52; poly(g, [[x, y - 5], [x + 4, y], [x, y + 5], [x - 4, y]], '#4d4238'); poly(g, [[x, y - 3], [x + 2, y], [x, y + 3], [x - 2, y]], '#8fe6ff'); }
    disc(g, '#4d4238', 96, 96, 18); disc(g, '#d4a62a', 96, 96, 14); disc(g, '#fff0a8', 96, 96, 9); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line(g, '#d4a62a', 96 + Math.cos(a) * 15, 96 + Math.sin(a) * 15, 96 + Math.cos(a) * 24, 96 + Math.sin(a) * 24); }
  }, { ax: 96, ay: 96 });
  reg('obj.pillar', 32, 72, g => { rect(g, '#7d7268', 4, 60, 24, 8); rect(g, '#9b8f84', 7, 14, 18, 48); rect(g, '#b9aea2', 7, 14, 4, 48); rect(g, '#6d6258', 21, 14, 4, 48); for (let y = 22; y < 56; y += 10) rect(g, '#d4a62a', 12, y, 8, 2); rect(g, '#7d7268', 3, 8, 26, 8); rect(g, '#4d4238', 11, 3, 10, 6); rect(g, '#2a2420', 13, 4, 6, 4); }, { ax: 16, ay: 68 });

  // ---- gerbang (segel) ----
  const gate = (stone, door) => g => {
    const [a, b, l] = stone;
    [[0, 0], [72, 0]].forEach(([x]) => { rect(g, b, x, 8, 24, 88); rect(g, a, x + 2, 8, 20, 88); rect(g, l, x + 2, 8, 3, 88); for (let y = 16; y < 94; y += 12) { rect(g, b, x + 2, y, 20, 1); rect(g, b, x + 10 + ((y / 12) % 2) * 6, y - 11, 1, 11); } rect(g, b, x - 2, 0, 28, 12); rect(g, l, x - 2, 0, 28, 3); });
    rect(g, b, 20, 14, 56, 14); rect(g, a, 22, 14, 52, 11); rect(g, l, 22, 14, 52, 2);
    rect(g, '#1a1220', 24, 28, 48, 68);
    if (door) { rect(g, door, 24, 28, 48, 68); for (let x = 24; x < 72; x += 8) { rect(g, shade(door, -.3), x, 28, 1, 68); rect(g, shade(door, .15), x + 1, 28, 1, 68); } rect(g, '#3a3a44', 24, 44, 48, 4); rect(g, '#3a3a44', 24, 76, 48, 4); }
  };
  reg('obj.gateFortClosed', 96, 96, gate(C.fort, '#6b4423'), { ax: 48, ay: 94 });
  reg('obj.gateFortOpen', 96, 96, gate(C.fort, null), { ax: 48, ay: 94 });
  reg('obj.gateVolClosed', 96, 96, gate(['#5a4a52', '#3e3238', '#7a6a72'], '#2e2230'), { ax: 48, ay: 94 });
  reg('obj.gateVolOpen', 96, 96, gate(['#5a4a52', '#3e3238', '#7a6a72'], null), { ax: 48, ay: 94 });

  reg('obj.pedestal', 48, 64, g => { rect(g, '#7d7268', 6, 50, 36, 10); rect(g, '#a39789', 10, 30, 28, 22); rect(g, '#b9aea2', 10, 30, 6, 22); rect(g, '#6d6258', 32, 30, 6, 22); rect(g, '#8d8176', 6, 24, 36, 8); rect(g, '#c8bcae', 6, 24, 36, 2); rect(g, '#d4a62a', 12, 40, 24, 2); }, { ax: 24, ay: 60 });

  // ---- museum ----
  const frame = (w, h, paint) => g => { rect(g, '#d4a62a', 0, 0, w, h); rect(g, '#8b6a1c', 2, 2, w - 4, h - 4); rect(g, '#d4a62a', 3, 3, w - 6, h - 6); paint(g, 5, 5, w - 10, h - 10); };
  reg('obj.paint1', 56, 44, frame(56, 44, (g, x, y, w, h) => { rect(g, '#f0b060', x, y, w, h * .5); rect(g, '#3a85c4', x, y + h * .5, w, h * .5); rect(g, '#8fd6f2', x + 6, y + h * .6, 14, 1); poly(g, [[x + 20, y + h * .55], [x + 32, y + h * .55], [x + 30, y + h * .7], [x + 22, y + h * .7]], '#5a3a1c'); line(g, '#f4ead0', x + 26, y + h * .2, x + 26, y + h * .55, 2); poly(g, [[x + 27, y + h * .22], [x + 36, y + h * .5], [x + 27, y + h * .5]], '#f4ead0'); disc(g, '#fff0a8', x + w - 10, y + 8, 4); }), { ax: 28, ay: 44 });
  reg('obj.paint2', 56, 44, frame(56, 44, (g, x, y, w, h) => { rect(g, '#2a1f3a', x, y, w, h); rect(g, '#e8527a', x + 18, y + 10, 18, 22); disc(g, '#e6b088', x + 27, y + 8, 5); rect(g, '#f0a22a', x + 14, y + 26, 26, 10); rect(g, '#e8c040', x + 36, y + 14, 8, 8); rect(g, '#2a6f5a', x + 16, y + 30, 22, 5); }), { ax: 28, ay: 44 });
  reg('obj.paint3', 56, 44, frame(56, 44, (g, x, y, w, h) => { rect(g, '#8fd6f2', x, y, w, h * .5); rect(g, '#d8c050', x, y + h * .5, w, h * .5); for (let i = 0; i < 4; i++) rect(g, '#c8a830', x + 2 + i * 10, y + h * .5 + 4, 8, 2); poly(g, [[x + 16, y + 12], [x + 28, y + 3], [x + 40, y + 12]], '#8c4a2b'); rect(g, '#b27238', x + 18, y + 12, 20, 10); rect(g, '#5a3a1c', x + 20, y + 22, 2, 6); rect(g, '#5a3a1c', x + 34, y + 22, 2, 6); }), { ax: 28, ay: 44 });
  reg('obj.paint4', 56, 44, frame(56, 44, (g, x, y, w, h) => { rect(g, '#d8b878', x, y, w, h * .45); rect(g, '#5a9a40', x, y + h * .45, w, h * .55); poly(g, [[x, y + h * .6], [x + 14, y + 8], [x + 28, y + h * .6]], '#6a8a50'); poly(g, [[x + 16, y + 28], [x + 28, y + 20], [x + 40, y + 28]], '#7a5a2e'); rect(g, '#1c1410', x + 20, y + 28, 16, 6); rect(g, '#c0302a', x + 20, y + 24, 16, 2); }), { ax: 28, ay: 44 });
  reg('obj.paintWeird', 96, 76, g => {
    rect(g, '#d4a62a', 0, 0, 96, 76); rect(g, '#6b4a10', 3, 3, 90, 70); rect(g, '#d4a62a', 5, 5, 86, 66);
    rect(g, '#1a1033', 8, 8, 80, 60);
    for (let r = 28; r > 0; r -= 3) disc(g, ['#3b1a78', '#6a2fc0', '#a05cff', '#5ad8ff'][(r / 3 | 0) % 4], 48, 38, r);
    disc(g, '#fff', 48, 38, 4);
    rect(g, '#ffe86a', 14, 14, 2, 2); rect(g, '#ffe86a', 78, 54, 2, 2); rect(g, '#ffe86a', 70, 16, 2, 2);
  }, { ax: 48, ay: 76 });
  reg('obj.case', 48, 64, g => { rect(g, '#5a3a1c', 4, 46, 40, 14); rect(g, '#7a4e28', 4, 46, 40, 2); rect(g, '#9ed8ee', 6, 12, 36, 36); rect(g, 'rgba(255,255,255,.35)', 8, 14, 5, 30); rect(g, '#5a3a1c', 4, 8, 40, 5); rect(g, '#5a3a1c', 4, 8, 3, 40); rect(g, '#5a3a1c', 41, 8, 3, 40); rect(g, '#2a1a10', 8, 42, 32, 4); }, { ax: 24, ay: 60 });
  reg('obj.pinisiModel', 56, 64, g => { rect(g, '#5a3a1c', 6, 48, 44, 12); rect(g, '#7a4e28', 6, 48, 44, 2); poly(g, [[12, 36], [44, 36], [40, 46], [16, 46]], '#8b5530'); rect(g, '#c0302a', 12, 36, 32, 3); line(g, '#6b4423', 28, 8, 28, 36, 2); poly(g, [[29, 10], [29, 34], [44, 34]], '#f4ead0'); poly(g, [[27, 14], [27, 34], [14, 34]], '#efe0b8'); }, { ax: 28, ay: 60 });
  reg('obj.statue', 40, 72, g => { rect(g, '#7d7268', 4, 58, 32, 10); rect(g, '#a39789', 8, 50, 24, 10); rect(g, '#cfc4b4', 14, 24, 12, 26); disc(g, '#cfc4b4', 20, 18, 6); rect(g, '#cfc4b4', 8, 26, 6, 18); rect(g, '#cfc4b4', 26, 26, 6, 18); rect(g, '#b0a494', 20, 24, 6, 26); rect(g, '#8a7a62', 14, 12, 12, 3); }, { ax: 20, ay: 68 });
  reg('obj.plant', 32, 48, g => { rect(g, '#8e3a2a', 8, 32, 16, 14); rect(g, '#b84a38', 8, 32, 16, 3); for (let i = 0; i < 6; i++) { const a = -2.4 + i * .5; line(g, '#2f7a30', 16, 32, 16 + Math.cos(a) * 14, 32 + Math.sin(a) * 26, 3); } }, { ax: 16, ay: 46 });
  reg('obj.bench', 56, 28, g => { rect(g, '#5a3a1c', 4, 14, 5, 12); rect(g, '#5a3a1c', 47, 14, 5, 12); rect(g, '#c58850', 2, 8, 52, 8); rect(g, '#e0a868', 2, 8, 52, 2); rect(g, '#8b5530', 2, 15, 52, 2); }, { ax: 28, ay: 26 });
  reg('obj.window', 40, 48, g => { rect(g, '#3a2410', 0, 0, 40, 48); rect(g, '#8fd6f2', 4, 4, 32, 40); rect(g, '#e0f6ff', 6, 6, 8, 3); rect(g, '#3a2410', 19, 4, 2, 40); rect(g, '#3a2410', 4, 23, 32, 2); rect(g, '#c58850', 0, 0, 5, 48); rect(g, '#c58850', 35, 0, 5, 48); }, { ax: 20, ay: 48 });
  reg('obj.bokor', 32, 36, g => { rect(g, '#9a6a1c', 6, 26, 20, 8); ell(g, '#d4a62a', 16, 18, 11, 9); rect(g, '#d4a62a', 10, 8, 12, 6); rect(g, '#fff0a8', 8, 16, 3, 5); rect(g, '#8b6a1c', 8, 25, 16, 2); }, { ax: 16, ay: 34 });

  // ---- ikon item (64x64) ----
  reg('item.badik', 64, 64, g => {
    poly(g, [[14, 54], [20, 46], [50, 8], [54, 14], [46, 34], [26, 54]], (x, y) => x + y > 62 ? '#dfe6ee' : '#a8b4c0');
    poly(g, [[26, 54], [46, 34], [48, 36], [28, 56]], '#6d7884'); poly(g, [[20, 46], [50, 8], [52, 10], [22, 48]], '#fff');
    rect(g, '#d4a62a', 14, 44, 12, 4); poly(g, [[12, 56], [6, 62], [10, 62], [18, 54]], '#6b4423'); poly(g, [[4, 52], [10, 50], [14, 56], [6, 58]], '#8a5a30');
    line(g, '#6b4423', 8, 60, 18, 50, 4); rect(g, '#d4a62a', 12, 52, 4, 2); disc(g, '#8fe6ff', 8, 54, 2);
    line(g, '#8fe6ff', 36, 14, 58, 6); line(g, '#8fe6ff', 40, 22, 60, 18); line(g, '#cdf6ff', 4, 30, 14, 28);
  }, {});
  reg('item.saloka', 64, 64, g => {
    poly(g, [[10, 52], [20, 14], [32, 4], [44, 14], [54, 52]], (x, y) => (x + y) % 9 < 1 ? '#f5d05a' : '#e0b020');
    poly(g, [[20, 14], [32, 4], [44, 14], [40, 14], [32, 8], [24, 14]], '#fff0a8'); rect(g, '#b8860b', 8, 48, 48, 8); rect(g, '#f5d05a', 8, 48, 48, 2);
    [[20, 30, '#e8324a'], [32, 22, '#3a85e8'], [44, 30, '#32c870'], [32, 40, '#e8324a'], [22, 46, '#fff'], [42, 46, '#fff']].forEach(([x, y, c]) => { disc(g, c, x, y, 3); rect(g, '#fff', x - 1, y - 1, 1, 1); });
    disc(g, '#fff0a8', 32, 4, 3); line(g, '#fff5c0', 32, 0, 32, -2);
  }, {});
  reg('item.ponto', 64, 64, g => {
    ell(g, '#d4a62a', 32, 36, 24, 20); ell(g, '#00000000', 32, 36, 16, 12);
    g.clearRect(0, 0, 0, 0);
    const [c2, g2] = mk(64, 64); ell(g2, '#d4a62a', 32, 38, 24, 20); ell(g2, '#9a6a1c', 32, 40, 24, 20); ell(g2, '#d4a62a', 32, 36, 24, 20);
    g2.globalCompositeOperation = 'destination-out'; ell(g2, '#000', 32, 36, 15, 12); g2.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, 64, 64); g.drawImage(c2, 0, 0);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = 32 + Math.cos(a) * 20, y = 37 + Math.sin(a) * 16; rect(g, '#fff0a8', x - 1, y - 1, 3, 2); }
    poly(g, [[44, 14], [58, 10], [60, 20], [52, 26]], '#e0b020'); rect(g, '#ff4f2a', 53, 14, 3, 3); rect(g, '#fff', 54, 14, 1, 1);
    poly(g, [[58, 10], [62, 4], [56, 6]], '#ff8a2a'); poly(g, [[58, 22], [62, 24], [56, 26]], '#ff8a2a');
    poly(g, [[48, 6], [50, 0], [52, 8]], '#ff4f2a'); poly(g, [[44, 6], [42, 0], [48, 8]], '#ff8a2a');
  }, {});

  // ---- background battle ----
  const sky = (g, a, b) => { const gr = g.createLinearGradient(0, 0, 0, 540); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 960, 540); };
  const bandG = (g, y0, y1, c) => rect(g, c, 0, y0, 960, y1 - y0);
  reg('bg.wild', 960, 540, g => { sky(g, '#7ec8f0', '#d8f0c0'); const r = R(5); for (let i = 0; i < 6; i++) disc(g, 'rgba(255,255,255,.85)', 80 + i * 160 + r() * 40, 70 + r() * 60, 28 + r() * 14); bandG(g, 230, 540, '#4f9a3c'); for (let x = 0; x < 960; x += 36) { disc(g, '#2f6a30', x + 10, 236, 30); disc(g, '#3d8a37', x + 14, 230, 26); rect(g, '#5a3a1c', x + 8, 230, 6, 20); } bandG(g, 262, 540, '#58a43e'); for (let i = 0; i < 160; i++) rect(g, ['#4a9136', '#6dba4e'][i & 1], r() * 960, 262 + r() * 280, 3, 2); }, {});
  reg('bg.fort', 960, 540, g => { sky(g, '#f09850', '#f8d8a0'); disc(g, '#fff0b8', 700, 130, 50); disc(g, '#ffe080', 700, 130, 36); bandG(g, 190, 280, '#8a4e30'); for (let x = 0; x < 960; x += 48) { rect(g, '#8a4e30', x, 168, 28, 26); rect(g, '#a8643f', x, 168, 28, 4); } for (let y = 190; y < 280; y += 16) for (let x = (y / 16 % 2) * 12; x < 960; x += 48) { rect(g, '#a8643f', x + 1, y + 1, 46, 14); rect(g, '#c4805a', x + 1, y + 1, 46, 2); } bandG(g, 280, 540, '#9b8f84'); for (let y = 280; y < 540; y += 32) for (let x = (y / 32 % 2) * 24; x < 960; x += 64) { rect(g, '#b9aea2', x + 2, y + 2, 60, 28); rect(g, '#cfc4b4', x + 2, y + 2, 60, 2); } }, {});
  reg('bg.volcano', 960, 540, g => { sky(g, '#2a0a2e', '#8a2a2a'); const r = R(9); for (let i = 0; i < 60; i++) rect(g, '#ffd8a0', r() * 960, r() * 160, 2, 2); poly(g, [[0, 280], [180, 120], [320, 220], [520, 60], [700, 210], [820, 130], [960, 260], [960, 300], [0, 300]], '#1a0a1e'); poly(g, [[440, 100], [520, 60], [600, 130], [560, 140], [520, 100], [480, 140]], '#ff6a2a'); bandG(g, 300, 540, '#3a2430'); for (let y = 300; y < 540; y += 32) for (let x = (y / 32 % 2) * 24; x < 960; x += 64) { rect(g, '#4a3040', x + 2, y + 2, 60, 28); rect(g, '#5e4458', x + 2, y + 2, 60, 2); } for (let i = 0; i < 8; i++) { const x = r() * 960, y = 320 + r() * 200; line(g, '#ff6a2a', x, y, x + 30 + r() * 30, y + 6, 2); } }, {});

  // =====================================================================
  //  API
  // =====================================================================
  function init() {
    const tasks = (CONFIG.customAssets || []).map(key => new Promise(res => {
      const im = new Image(); im.onload = () => { store[key] = im; res(); }; im.onerror = () => { console.warn('Art: file kustom tidak ditemukan -> assets/' + key + '.png'); res(); }; im.src = 'assets/' + key + '.png';
    }));
    return Promise.all(tasks);
  }
  function drawChar_(g, key, dir, frame, x, feetY, scale = 1) {
    const s = get(key), row = [0, 1, 2, 3][dir];
    g.drawImage(s, frame * CW, row * CH, CW, CH, Math.round(x - 16 * scale), Math.round(feetY - 45 * scale), CW * scale, CH * scale);
  }
  function drawMob(g, key, frame, x, feetY, scale = 1) { g.drawImage(get(key), frame * 32, 0, 32, 32, Math.round(x - 16 * scale), Math.round(feetY - 29 * scale), 32 * scale, 32 * scale); }
  // dipakai oleh sprites.html
  function list() { return Object.keys(gens).map(k => ({ key: k, w: gens[k].w, h: gens[k].h })); }
  return { get, init, edge, list, meta, mk, rect, disc, ell, line, poly, shade, R, drawChar: drawChar_, drawMob, CW, CH };
})();
