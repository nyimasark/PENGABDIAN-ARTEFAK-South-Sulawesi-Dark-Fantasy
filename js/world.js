/* =====================================================================
   WORLD.JS — membangun map (pulau besar, museum, rumah adat),
   tabrakan (collision), dan menggambar tile.
   Mau ubah layout pulau? Edit fungsi buildIsland() di bawah.
   ===================================================================== */
const World = (() => {
  const T = CONFIG.tile;
  const SOLID = new Set([K.DEEP, K.WATER, K.ROCK, K.FORTWALL, K.INTWALL]);
  const maps = {};
  const POI = {};            // titik penting pulau (tile) → dipakai teleport debug & minimap

  // ---------- noise ----------
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, s) => vnoise(x, y, s) * .55 + vnoise(x * 2.1, y * 2.1, s + 1) * .3 + vnoise(x * 4.3, y * 4.3, s + 2) * .15;
  const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- map helpers ----------
  function newMap(id, w, h, o) {
    return Object.assign({ id, w, h, tiles: new Uint8Array(w * h), objs: [], decals: [], npcs: [], spots: [], dyn: [], mobs: [], colGrid: new Map(), lamps: [], indoor: false }, o);
  }
  const at = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h) ? K.DEEP : m.tiles[y * m.w + x];
  const set = (m, x, y, k) => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = k; };
  const fillRect = (m, x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(m, x, y, k); };
  const fillDisc = (m, cx, cy, r, k, only) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && (!only || only.includes(at(m, x, y)))) set(m, x, y, k); };
  const fillEll = (m, cx, cy, rx, ry, k, only) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!only || only.includes(at(m, x, y)))) set(m, x, y, k); };
  const GROUND = [K.GRASS, K.SAND, K.PATH];

  function carve(m, pts, wd = 2, kind = K.PATH) {
    for (let i = 0; i < pts.length - 1; i++) {
      let [x0, y0] = pts[i]; const [x1, y1] = pts[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s <= n; s++) {
        const x = Math.round(x0 + (x1 - x0) * s / n), y = Math.round(y0 + (y1 - y0) * s / n);
        for (let dy = -Math.floor(wd / 2); dy < Math.ceil(wd / 2) + 1; dy++) for (let dx = -Math.floor(wd / 2); dx < Math.ceil(wd / 2) + 1; dx++) {
          const t = at(m, x + dx, y + dy); if (t === K.GRASS || t === K.SAND || t === K.ROCK) set(m, x + dx, y + dy, kind);
        }
      }
    }
  }

  // objek: (tx,ty) = tile tempat "kaki" objek berada (tengah-bawah tile)
  function addObj(m, key, tx, ty, o = {}) {
    const ob = Object.assign({ key, x: (tx + .5) * T, y: (ty + 1) * T, col: null, layer: 'obj' }, o);
    m.objs.push(ob);
    if (ob.col) addCol(m, ob.x + ob.col[0], ob.y + ob.col[1], ob.x + ob.col[2], ob.y + ob.col[3]);
    return ob;
  }
  function addCol(m, x1, y1, x2, y2) {
    const r = { x1, y1, x2, y2 };
    for (let ty = Math.floor(y1 / T); ty <= Math.floor(y2 / T); ty++) for (let tx = Math.floor(x1 / T); tx <= Math.floor(x2 / T); tx++) { const k = tx + ',' + ty; if (!m.colGrid.has(k)) m.colGrid.set(k, []); m.colGrid.get(k).push(r); }
    return r;
  }
  const treeCol = [-8, -9, 8, 0];

  // =====================================================================
  //  PULAU  (120 x 90 tile)
  // =====================================================================
  function buildIsland() {
    const W = 120, H = 90, m = newMap('island', W, H, { name: 'Tana Ugi', bg: '#1f5f9e' });
    const cx = 58, cy = 46, rx = 56, ry = 41;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy), n = fbm(x * .07, y * .07, 3);
      let v = 1.02 - d + (n - .5) * .55;
      const lobe = (lx, ly, lrx, lry) => { const d2 = Math.sqrt(((x - lx) / lrx) ** 2 + ((y - ly) / lry) ** 2); return 1.02 - d2 + (n - .5) * .5; };
      v = Math.max(v, lobe(78, 15, 30, 17), lobe(26, 22, 22, 16));
      set(m, x, y, v > .17 ? K.GRASS : v > .10 ? K.SAND : v > 0 ? K.WATER : K.DEEP);
    }
    // ---- titik penting ----
    Object.assign(POI, { spawn: [26, 59], village: [44, 52], houseMain: [45, 47], fortGate: [94, 59], rakaPos: [94, 42], tongk: [27, 30], altar: [78, 33], finalGate: [78, 21], arena: [78, 11], hezkelPos: [78, 8] });
    // jamin daratan di sekitar titik penting
    fillDisc(m, 26, 59, 8, K.GRASS); fillDisc(m, 44, 52, 13, K.GRASS); fillDisc(m, 78, 33, 9, K.GRASS); fillDisc(m, 27, 31, 10, K.GRASS);
    fillRect(m, 79, 32, 109, 63, K.GRASS); fillRect(m, 62, 40, 80, 60, K.GRASS, ); fillDisc(m, 62, 48, 8, K.GRASS);
    fillRect(m, 14, 18, 40, 36, K.GRASS);
    fillRect(m, 60, 24, 100, 31, K.GRASS);
    // pantai tipis di tepi daratan buatan
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(m, x, y) === K.GRASS) { for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = at(m, x + ax, y + ay); if (t === K.WATER || t === K.DEEP) { set(m, x, y, K.SAND); break; } } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(m, x, y) === K.DEEP && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, ay]) => at(m, x + ax, y + ay) === K.SAND)) set(m, x, y, K.WATER);

    // ---- gunung NW (Toraja) ----
    fillEll(m, 25, 15, 15, 7, K.ROCK);
    // ---- gunung berapi + kawah (arena Hezkel) ----
    fillEll(m, 78, 12, 22, 12, K.ROCK);
    fillDisc(m, 78, 11, 7, K.STONE);
    fillRect(m, 77, 17, 79, 28, K.PATH);

    // ---- benteng (arena Raka) ----
    fillRect(m, 82, 35, 105, 58, K.FORTWALL); fillRect(m, 84, 37, 103, 56, K.STONE);
    fillRect(m, 93, 57, 95, 58, K.STONE);
    // lorong luar benteng
    fillRect(m, 80, 59, 107, 62, K.GRASS);

    // ---- jalan ----
    const roads = [
      [[26, 59], [34, 56], [40, 53], [44, 52]],
      [[44, 52], [56, 52], [66, 49], [74, 55], [86, 61], [94, 61], [94, 58]],
      [[66, 49], [70, 42], [74, 36], [78, 33], [78, 28]],
      [[44, 52], [50, 62], [58, 70]],
      [[44, 52], [38, 44], [32, 37], [27, 31]]
    ];
    roads.forEach(r => carve(m, r, 2));
    // pelabuhan: cari pantai selatan
    let coastY = 70; for (let y = 62; y < 88; y++) { const t = at(m, 58, y); if (t === K.WATER || t === K.DEEP) { coastY = y; break; } }
    carve(m, [[58, 70], [58, coastY - 1]], 2);
    POI.harbor = [58, coastY - 2]; POI.coastY = coastY;
    for (let y = coastY - 2; y <= coastY + 6; y++) for (let x = 57; x <= 59; x++) set(m, x, y, K.DOCK);
    fillRect(m, 54, coastY - 3, 62, coastY - 1, K.SAND);
    for (let x = 57; x <= 59; x++) set(m, x, coastY - 3, K.PATH);
    fillRect(m, 56, 69, 60, coastY - 3, K.PATH);

    // ---- area bebas pohon ----
    const clear = [[26, 59, 8], [44, 52, 13], [78, 33, 9], [27, 31, 9], [58, coastY - 4, 8], [94, 61, 6], [POI.village[0] + 0, POI.village[1], 14]];
    const near = (x, y, r) => clear.some(([cx2, cy2, rr]) => (x - cx2) ** 2 + (y - cy2) ** 2 < rr * rr);
    const pathNear = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(m, x + dx, y + dy) === K.PATH || at(m, x + dx, y + dy) === K.DOCK) return true; return false; };

    // ---- bangunan & dekor ----
    // kampung Bugis
    addObj(m, 'obj.house', 45, 47, { col: [-62, -46, 62, 0], id: 'houseMain' });
    addObj(m, 'obj.house2', 34, 54, { col: [-62, -46, 62, 0] });
    addObj(m, 'obj.house2', 56, 57, { col: [-62, -46, 62, 0] });
    addObj(m, 'obj.bale', 41, 54, { col: [-34, -30, 34, 0], id: 'bale1' });
    addObj(m, 'obj.lesung', 49, 52, { col: [-30, -14, 30, 0] });
    addObj(m, 'obj.lamp', 40, 51, { col: [-4, -4, 4, 0] }); addObj(m, 'obj.lamp', 52, 51, { col: [-4, -4, 4, 0] });
    addObj(m, 'obj.crate', 38, 57, { col: [-14, -14, 14, 0] }); addObj(m, 'obj.barrel', 39, 57, { col: [-10, -10, 10, 0] });
    // Toraja
    addObj(m, 'obj.tongkonan', 22, 29, { col: [-70, -52, 70, 0] });
    addObj(m, 'obj.tongkonan', 32, 28, { col: [-70, -52, 70, 0] });
    addObj(m, 'obj.lamp', 26, 33, { col: [-4, -4, 4, 0] });
    // pelabuhan
    addObj(m, 'obj.pinisi', 63, coastY + 3, { col: [-96, -40, 100, 0], id: 'pinisi' });
    addObj(m, 'obj.crate', 55, coastY - 2, { col: [-14, -14, 14, 0] }); addObj(m, 'obj.barrel', 56, coastY - 3, { col: [-10, -10, 10, 0] });
    addObj(m, 'obj.lamp', 56, coastY - 1, { col: [-4, -4, 4, 0] }); addObj(m, 'obj.lamp', 60, coastY - 1, { col: [-4, -4, 4, 0] });
    // benteng
    addObj(m, 'obj.lamp', 91, 60, { col: [-4, -4, 4, 0] }); addObj(m, 'obj.lamp', 97, 60, { col: [-4, -4, 4, 0] });
    addObj(m, 'obj.bale', 88, 61, { col: [-34, -30, 34, 0], id: 'bale2' });
    [[88, 41], [100, 41], [88, 52], [100, 52]].forEach(([x, y]) => addObj(m, 'obj.lamp', x, y, { col: [-4, -4, 4, 0] }));
    [[87, 46], [101, 47]].forEach(([x, y]) => { addObj(m, 'obj.crate', x, y, { col: [-14, -14, 14, 0] }); });
    // gerbang
    m.gateFort = addObj(m, 'obj.gateFortClosed', 94, 58, { id: 'gateFort', col: null, gate: true });
    m.gateVol = addObj(m, 'obj.gateVolClosed', 78, 21, { id: 'gateVol', col: null, gate: true });
    for (const g of [m.gateFort, m.gateVol]) { g.rects = [addCol(m, g.x - 48, g.y - 20, g.x + 48, g.y)]; g.open = false; }
    // altar
    m.decals.push({ key: 'obj.altarFloor', x: (78 + .5) * T, y: (33 + .5) * T });
    addObj(m, 'obj.pillar', 74, 31, { col: [-12, -12, 12, 0], id: 'pillar0' });
    addObj(m, 'obj.pillar', 82, 31, { col: [-12, -12, 12, 0], id: 'pillar1' });
    addObj(m, 'obj.pillar', 78, 36, { col: [-12, -12, 12, 0], id: 'pillar2' });
    addObj(m, 'obj.bale', 70, 36, { col: [-34, -30, 34, 0], id: 'bale3' });
    // arena Hezkel: obor
    [[72, 8], [84, 8], [72, 14], [84, 14]].forEach(([x, y]) => addObj(m, 'obj.lamp', x, y, { col: [-4, -4, 4, 0], dark: true }));

    // ---- pohon & dekor acak ----
    const r = rng(2024), occ = new Set();
    m.objs.forEach(o => { if (o.col) for (let ty = Math.floor((o.y + o.col[1]) / T); ty <= Math.floor(o.y / T); ty++) for (let tx = Math.floor((o.x + o.col[0]) / T); tx <= Math.floor((o.x + o.col[2]) / T); tx++) occ.add(tx + ',' + ty); });
    const houseZone = (x, y) => x >= 30 && x <= 61 && y >= 41 && y <= 59;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const t = at(m, x, y), k = x + ',' + y;
      if (occ.has(k)) continue;
      const fn = fbm(x * .09, y * .09, 11), forest = fn > .5 ? (fn - .5) * 2.2 : 0;
      const central = (x > 50 && x < 78 && y > 28 && y < 46) ? .22 : 0;
      if (t === K.GRASS && !near(x, y) && !pathNear(x, y) && !houseZone(x, y)) {
        if (r() < .02 + forest * .26 + central) { addObj(m, r() < .5 ? 'obj.tree0' : 'obj.tree1', x, y, { col: treeCol, tree: true }); occ.add(k); continue; }
        const q = r();
        if (q < .02) addObj(m, 'obj.bush', x, y, { noSort: false, col: [-9, -6, 9, 0] });
        else if (q < .035) addObj(m, 'obj.rock', x, y, { col: [-10, -6, 10, 0] });
        else if (q < .075) addObj(m, 'obj.flowers', x, y, { layer: 'decal' });
      } else if (t === K.SAND && !pathNear(x, y) && !near(x, y)) {
        if (r() < .035) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]].some(([ax, ay]) => at(m, x + ax, y + ay) === K.WATER); if (nb || r() < .3) addObj(m, 'obj.palm', x, y, { col: [-6, -8, 6, 0] }); }
      }
    }
    // pagar pohon di sekitar tepi kawah? (tidak perlu, ada batu)

    // ---- tautan ----
    m.spawn = { x: (POI.spawn[0] + .5) * T, y: (POI.spawn[1] + .5) * T };
    // pintu rumah utama
    m.spots.push({ id: 'door_house', x: (45 + .5) * T, y: (47 + 1) * T + 12, r: 34, prompt: 'Masuk rumah adat', act: 'enterHouse' });
    // bale-bale (istirahat)
    for (const [id, tx, ty] of [['bale1', 41, 54], ['bale2', 88, 61], ['bale3', 70, 36]]) m.spots.push({ id, x: (tx + .5) * T, y: (ty + 1) * T + 14, r: 30, prompt: 'Istirahat di bale-bale', act: 'rest' });
    return m;
  }

  // =====================================================================
  //  INTERIOR
  // =====================================================================
  function buildMuseum() {
    const W = 24, H = 15, m = newMap('museum', W, H, { name: 'Museum La Galigo', indoor: true, bg: '#0e0c12', tint: 'rgba(255,230,180,.10)' });
    fillRect(m, 0, 0, W - 1, H - 1, K.INTWALL); fillRect(m, 1, 3, W - 2, H - 2, K.MARBLE); fillRect(m, 11, 3, 12, H - 1, K.CARPET);
    set(m, 11, H - 1, K.CARPET); set(m, 12, H - 1, K.CARPET);
    const O = (k, tx, ty, o) => addObj(m, k, tx, ty, o);
    // lukisan di dinding (tidak bertabrakan)
    O('obj.paint1', 3, 2, { id: 'p1' }); O('obj.paint2', 7, 2, { id: 'p2' }); O('obj.paint3', 16, 2, { id: 'p3' }); O('obj.paint4', 20, 2, { id: 'p4' });
    O('obj.paintWeird', 12, 3, { id: 'weird', ox: -16 });
    // pameran
    O('obj.case', 4, 6, { col: [-22, -12, 22, 0], id: 'case1' }); O('obj.case', 4, 10, { col: [-22, -12, 22, 0], id: 'case2' });
    O('obj.case', 19, 6, { col: [-22, -12, 22, 0], id: 'case3' }); O('obj.case', 19, 10, { col: [-22, -12, 22, 0], id: 'case4' });
    O('obj.pinisiModel', 8, 10, { col: [-26, -12, 26, 0], id: 'ship' }); O('obj.statue', 15, 10, { col: [-16, -12, 16, 0], id: 'statue' });
    O('obj.plant', 2, 4, { col: [-12, -8, 12, 0] }); O('obj.plant', 21, 4, { col: [-12, -8, 12, 0] });
    O('obj.bench', 8, 6, { col: [-26, -8, 26, 0] }); O('obj.bench', 15, 6, { col: [-26, -8, 26, 0] });
    O('obj.plant', 2, 13, { col: [-12, -8, 12, 0] }); O('obj.plant', 21, 13, { col: [-12, -8, 12, 0] });
    m.spawn = { x: 12.5 * T, y: 12.5 * T };
    m.spots.push({ id: 'weird', x: 12.5 * T, y: 4.4 * T, r: 40, prompt: 'Lihat lukisan', act: 'weirdPainting' });
    m.spots.push({ id: 'exit_museum', x: 12 * T, y: 14.2 * T, r: 40, prompt: 'Pintu keluar', act: 'museumExit', w: 2 * T });
    const ex = { case1: [4, 6], case2: [4, 10], case3: [19, 6], case4: [19, 10], ship: [8, 10], statue: [15, 10], p1: [3, 3], p2: [7, 3], p3: [16, 3], p4: [20, 3] };
    for (const id in ex) m.spots.push({ id: 'ex_' + id, x: (ex[id][0] + .5) * T, y: (ex[id][1] + 1) * T + 12, r: 34, prompt: 'Lihat', act: 'exhibit', text: MUSEUM_EXHIBITS[id] });
    m.lamps = [[3, 3], [9, 3], [15, 3], [21, 3]].map(([x, y]) => ({ x: (x + .5) * T, y: (y + .2) * T, r: 90 }));
    return m;
  }
  function buildHouse() {
    const W = 15, H = 11, m = newMap('rumah', W, H, { name: 'Rumah Adat Bugis', indoor: true, bg: '#0e0c12', tint: 'rgba(255,190,110,.14)' });
    fillRect(m, 0, 0, W - 1, H - 1, K.INTWALL); fillRect(m, 1, 3, W - 2, H - 2, K.WOOD); fillRect(m, 6, 3, 8, H - 1, K.CARPET); set(m, 7, H - 1, K.CARPET);
    for (let y = 3; y < H; y++) { set(m, 6, y, K.CARPET); set(m, 7, y, K.CARPET); set(m, 8, y, K.CARPET); }
    const O = (k, tx, ty, o) => addObj(m, k, tx, ty, o);
    O('obj.window', 3, 3, { id: 'w1' }); O('obj.window', 11, 3, { id: 'w2' });
    O('obj.pedestal', 7, 5, { col: [-20, -12, 20, 0], id: 'pedestal' });
    O('obj.bokor', 3, 6, { col: [-10, -8, 10, 0] }); O('obj.bokor', 11, 6, { col: [-10, -8, 10, 0] });
    O('obj.lamp', 2, 4, { col: [-4, -4, 4, 0] }); O('obj.lamp', 12, 4, { col: [-4, -4, 4, 0] });
    O('obj.plant', 2, 9, { col: [-12, -8, 12, 0] }); O('obj.plant', 12, 9, { col: [-12, -8, 12, 0] });
    O('obj.sign', 4, 8, { col: [-8, -6, 8, 0], id: 'houseSign' });
    m.spawn = { x: 7.5 * T, y: 9.3 * T };
    m.spots.push({ id: 'pedestal', x: 7.5 * T, y: 6.3 * T, r: 36, prompt: 'Periksa pusaka', act: 'takeBadik' });
    m.spots.push({ id: 'exit_house', x: 7.5 * T, y: 10.2 * T, r: 40, prompt: 'Keluar', act: 'exitHouse' });
    m.spots.push({ id: 'houseSign', x: 4.5 * T, y: 9 * T + 12, r: 28, prompt: 'Baca', act: 'exhibit', text: "RUMAH BUGIS (BOLA)\nTiga tingkat: rakkeang (loteng, tempat menyimpan padi & pusaka), ale bola (ruang tinggal), dan awa bola (kolong). Tangganya hampir selalu berjumlah ganjil." });
    m.lamps = [[2, 4], [12, 4], [7, 5]].map(([x, y]) => ({ x: (x + .5) * T, y: (y + .2) * T, r: 100 }));
    return m;
  }

  // =====================================================================
  //  COLLISION
  // =====================================================================
  function blocked(m, x1, y1, x2, y2) {
    const tx1 = Math.floor(x1 / T), tx2 = Math.floor(x2 / T), ty1 = Math.floor(y1 / T), ty2 = Math.floor(y2 / T);
    for (let ty = ty1; ty <= ty2; ty++) for (let tx = tx1; tx <= tx2; tx++) {
      if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true;
      if (SOLID.has(m.tiles[ty * m.w + tx])) return true;
      const L = m.colGrid.get(tx + ',' + ty);
      if (L) for (const r of L) if (!r.off && x1 < r.x2 && x2 > r.x1 && y1 < r.y2 && y2 > r.y1) return true;
    }
    return false;
  }

  // =====================================================================
  //  GAMBAR TILE
  // =====================================================================
  const PRI = { [K.DEEP]: 0, [K.WATER]: 1, [K.SAND]: 2, [K.PATH]: 3, [K.GRASS]: 4 };
  const BLEND = new Set([K.DEEP, K.WATER, K.SAND, K.PATH, K.GRASS]);
  const SIDES = [['N', 0, -1], ['S', 0, 1], ['W', -1, 0], ['E', 1, 0]];
  let TL;
  function prep() {
    const A = n => Array.from({ length: n }, (_, i) => i);
    TL = { grass: A(4).map(i => Art.get('tile.grass' + i)), sand: A(3).map(i => Art.get('tile.sand' + i)), water: A(4).map(i => Art.get('tile.water' + i)), deep: A(4).map(i => Art.get('tile.deep' + i)), path: A(2).map(i => Art.get('tile.path' + i)),
      rockTop: Art.get('tile.rocktop'), rockFace: Art.get('tile.rockface'), stone: Art.get('tile.stone'), wood: Art.get('tile.wood'), marble: Art.get('tile.marble'), carpet: Art.get('tile.carpet'), fortTop: Art.get('tile.fortTop'), fortFace: Art.get('tile.fortFace'), intWall: Art.get('tile.intWall'), intTop: Art.get('tile.intTop'), dock: Art.get('tile.dock') };
  }
  function drawTile(g, m, tx, ty, sx, sy, t) {
    const k = at(m, tx, ty), hv = hash(tx, ty, 5);
    let im;
    switch (k) {
      case K.DEEP: im = TL.deep[Math.floor(t * 1.6) % 4]; break;
      case K.WATER: im = TL.water[Math.floor(t * 2.4) % 4]; break;
      case K.SAND: im = TL.sand[(hv * 3) | 0]; break;
      case K.GRASS: im = TL.grass[hv < .08 ? 3 : (hv * 3) | 0]; break;
      case K.PATH: im = TL.path[(hv * 2) | 0]; break;
      case K.ROCK: im = at(m, tx, ty + 1) === K.ROCK ? TL.rockTop : TL.rockFace; break;
      case K.STONE: im = TL.stone; break;
      case K.WOOD: im = TL.wood; break;
      case K.MARBLE: im = TL.marble; break;
      case K.CARPET: im = TL.carpet; break;
      case K.FORTWALL: im = at(m, tx, ty + 1) === K.FORTWALL ? TL.fortTop : TL.fortFace; break;
      case K.INTWALL: im = (at(m, tx, ty + 1) === K.INTWALL && at(m, tx, ty + 2) === K.INTWALL) ? TL.intTop : TL.intWall; break;
      case K.DOCK: im = TL.dock; break;
      default: im = TL.grass[0];
    }
    if (k === K.DOCK) g.drawImage(TL.water[Math.floor(t * 2.4) % 4], sx, sy);
    g.drawImage(im, sx, sy);
    if (BLEND.has(k)) {
      for (const [s, ax, ay] of SIDES) {
        const nk = at(m, tx + ax, ty + ay);
        if (BLEND.has(nk) && PRI[nk] > PRI[k]) {
          const foam = (k === K.WATER || k === K.DEEP) && nk === K.SAND;
          if (foam) { g.globalAlpha = .75 + Math.sin(t * 2.2 + tx * .6 + ty * .4) * .25; }
          g.drawImage(Art.edge(nk, s, foam), sx, sy); g.globalAlpha = 1;
        }
      }
    }
    // bayangan di bawah dinding/batu
    if ((k !== K.ROCK && k !== K.FORTWALL && k !== K.INTWALL) && (at(m, tx, ty - 1) === K.ROCK || at(m, tx, ty - 1) === K.FORTWALL)) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(sx, sy, T, 6); }
    if (m.indoor && k !== K.INTWALL && at(m, tx, ty - 1) === K.INTWALL) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(sx, sy, T, 7); }
  }

  function init() {
    prep();
    maps.island = buildIsland(); maps.museum = buildMuseum(); maps.rumah = buildHouse();
    // minimap pulau (1 px = 1 tile)
    const [mc, mg] = Art.mk(120, 90), col = { [K.DEEP]: '#17487a', [K.WATER]: '#2d86c0', [K.SAND]: '#e0cb8e', [K.GRASS]: '#4a9136', [K.PATH]: '#b58a58', [K.ROCK]: '#7b8087', [K.STONE]: '#9b8f84', [K.FORTWALL]: '#8a4e30', [K.DOCK]: '#8b5530' };
    const m = maps.island; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { mg.fillStyle = col[at(m, x, y)] || '#000'; mg.fillRect(x, y, 1, 1); }
    m.objs.forEach(o => { if (o.tree) { mg.fillStyle = '#2f6a30'; mg.fillRect((o.x / T) | 0, ((o.y / T) | 0) - 1, 1, 1); } });
    m.miniCanvas = mc;
  }

  // reachability (dipakai tes): BFS di grid tile 1x1
  function reachable(m, from) {
    const seen = new Set(), q = [from]; seen.add(from.join(','));
    const free = (x, y) => !blocked(m, x * T + 10, y * T + T - 6, x * T + 22, y * T + T - 1);
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (!seen.has(k) && free(nx, ny)) { seen.add(k); q.push([nx, ny]); } } }
    return seen;
  }

  return { init, maps, POI, T, at, set, blocked, drawTile, hash, rng, addCol, reachable, K, fbm };
})();
