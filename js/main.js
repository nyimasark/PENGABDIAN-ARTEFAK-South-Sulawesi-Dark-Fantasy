/* =====================================================================
   MAIN.JS — game loop, input, kamera, interaksi, dan ALUR CERITA.
   Teks cerita/dialog ada di config.js (STORY, NPCS). Event cerita
   (portal, boss, artefak, ritual) ada di bagian "acts" di bawah.
   ===================================================================== */
const SAVE_KEY = 'anakKaraeng_save_v1';
const newState = () => ({ name: CONFIG.playerName, stage: 0, flags: {}, items: {}, bag: Object.assign({}, CONFIG.battle.startBag), lvl: 1, xp: 0, hp: 0, map: 'museum', pos: null, cp: null, defeated: {} });
let S = newState();

const Game = (() => {
  const T = CONFIG.tile, VW = CONFIG.view.w, VH = CONFIG.view.h;
  const cv = document.getElementById('game'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const keys = new Set();
  const player = { x: 0, y: 0, dir: 0, anim: 0, moving: false, scale: 1, alpha: 1 };
  const cam = { x: 0, y: 0 };
  const G = { mode: 'boot', busy: false, map: null, player, cam, time: 0, cut: null, fx: [], npcRefs: {} };
  let vignette = null, lastHud = 0, mapNameShown = '';

  // ---------- stat ----------
  const B = CONFIG.battle.player;
  G.maxHp = () => B.hp + B.hpPer * (S.lvl - 1);
  G.atk = () => B.atk + B.atkPer * (S.lvl - 1);
  G.def = () => B.def + B.defPer * (S.lvl - 1);

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frames = (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = n => { const k = Math.min(1, (n - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
  const toScreen = (x, y) => ({ x: Math.round(x - cam.x), y: Math.round(y - cam.y) });
  const spk = (e, h = 54) => ({ name: e.name, anchor: () => toScreen(e.x, e.y - h) });
  const playerSpk = () => ({ name: S.name, anchor: () => toScreen(player.x, player.y - 54) });
  const say = (who, lines) => UI.say(who, lines, { p: playerSpk(), g: G.npcRefs.guide ? spk(G.npcRefs.guide) : null });
  G.say = say;

  // ---------- map & entitas ----------
  function setupEntities() {
    for (const n of NPCS) {
      const m = World.maps[n.map]; let tx = n.tx, ty = n.ty;
      if (n.place === 'harbor') { tx = World.POI.harbor[0] - 3; ty = World.POI.harbor[1] - 1; }
      const e = Object.assign({}, n, { x: (tx + .5) * T, y: (ty + .9) * T, hx: (tx + .5) * T, hy: (ty + .9) * T, frame: 0, anim: 0, timer: Math.random() * 2, mv: null, alpha: 1 });
      m.npcs.push(e); G.npcRefs[n.id] = e;
    }
    const isl = World.maps.island, P = World.POI;
    const hz = { id: 'hezkel', map: 'island', name: 'Hezkel', sheet: 'char.hezkel', boss: 'hezkel', dir: 0, x: (P.hezkelPos[0] + .5) * T, y: (P.hezkelPos[1] + .9) * T, frame: 0, anim: 0, alpha: 1, talk: () => ['...'] };
    hz.hx = hz.x; hz.hy = hz.y; isl.npcs.push(hz); G.npcRefs.hezkel = hz;
    // papan
    for (const s of SIGNS) {
      const m = World.maps[s.map]; let tx = s.tx, ty = s.ty; if (s.place === 'harborSign') { tx = P.harbor[0] + 2; ty = P.harbor[1]; }
      const o = { key: 'obj.sign', x: (tx + .5) * T, y: (ty + 1) * T, col: null, layer: 'obj' }; m.objs.push(o); World.addCol(m, o.x - 8, o.y - 6, o.x + 8, o.y);
      m.spots.push({ id: 'sign', x: o.x, y: o.y + 12, r: 30, prompt: 'Baca papan', act: 'exhibit', text: s.text });
    }
    // gerbang
    for (const [obj, name, flag] of [[isl.gateFort, 'fort', 'gateFort'], [isl.gateVol, 'vol', 'gateVol']]) isl.spots.push({ id: flag, x: obj.x, y: obj.y + 12, r: 46, prompt: 'Periksa gerbang', act: flag, when: () => !S.flags[flag] });
    // altar
    isl.spots.push({ id: 'altar', x: (P.altar[0] + .5) * T, y: (P.altar[1] + .5) * T, r: 44, prompt: 'Lingkaran ritual', act: 'altar' });
    // musuh liar
    const r = World.rng(77), cand = []; const tooNear = (x, y, list, d) => list.some(([a, b]) => (x - a) ** 2 + (y - b) ** 2 < d * d);
    const avoid = [P.spawn, P.village, P.altar, P.tongk, P.harbor, [94, 48], [94, 61], [78, 12]];
    let tries = 0; const mobs = [];
    while (mobs.length < 9 && tries++ < 4000) {
      const x = 12 + Math.floor(r() * 96), y = 14 + Math.floor(r() * 62);
      if (isl.tiles[y * isl.w + x] !== K.GRASS || tooNear(x, y, avoid, 13) || tooNear(x, y, mobs, 11)) continue;
      if (World.blocked(isl, x * T + 4, y * T + 20, x * T + 28, y * T + 31)) continue;
      mobs.push([x, y]);
    }
    mobs.forEach(([x, y], i) => isl.mobs.push({ id: 'mob' + i, x: (x + .5) * T, y: (y + .9) * T, hx: (x + .5) * T, hy: (y + .9) * T, dir: 0, anim: Math.random() * 5, state: 'idle', timer: 1 + Math.random() * 2, mv: null }));
  }
  function applyFlags() {
    const isl = World.maps.island;
    for (const [o, f, ck, ok] of [[isl.gateFort, 'gateFort', 'obj.gateFortClosed', 'obj.gateFortOpen'], [isl.gateVol, 'gateVol', 'obj.gateVolClosed', 'obj.gateVolOpen']]) { o.open = !!S.flags[f]; o.key = o.open ? ok : ck; o.rects.forEach(rr => rr.off = o.open); }
    const hz = G.npcRefs.hezkel; hz.gone = !!S.flags.hezDown;
  }
  G.loadMap = (id, x, y, dir = 0) => {
    G.map = World.maps[id]; S.map = id; player.x = x; player.y = y; player.dir = dir; snapCam(); applyFlags();
    document.getElementById('minimap').style.display = id === 'island' ? '' : 'none';
    Sound.music(id === 'island' ? 'island' : id === 'museum' ? 'museum' : 'island');
    const nm = G.map.name; if (nm && nm !== mapNameShown) { UI.mapName(nm); mapNameShown = nm; }
  };
  function snapCam() { const t = camTarget(); cam.x = t.x; cam.y = t.y; }
  function camTarget() {
    const m = G.map; let x = player.x - VW / 2, y = player.y - 28 - VH / 2; const mw = m.w * T, mh = m.h * T;
    x = mw <= VW ? -(VW - mw) / 2 : Math.max(0, Math.min(mw - VW, x)); y = mh <= VH ? -(VH - mh) / 2 : Math.max(0, Math.min(mh - VH, y)); return { x, y };
  }

  // ---------- gerak ----------
  const hitbox = (x, y) => [x - 8, y - 8, x + 8, y];
  function npcBlock(m, x, y, self) { for (const n of m.npcs) { if (n === self || n.gone) continue; if (x - 8 < n.x + 9 && x + 8 > n.x - 9 && y - 8 < n.y && y > n.y - 8) return true; } return false; }
  function tryMove(ent, dx, dy, self) {
    const m = G.map;
    if (dx) { const nx = ent.x + dx, b = hitbox(nx, ent.y); if (!World.blocked(m, ...b) && !npcBlock(m, nx, ent.y, self)) ent.x = nx; }
    if (dy) { const ny = ent.y + dy, b = hitbox(ent.x, ny); if (!World.blocked(m, ...b) && !npcBlock(m, ent.x, ny, self)) ent.y = ny; }
  }
  function wander(e, dt, speed = 28) {
    e.timer -= dt;
    if (e.mv) { e.mv.t -= dt; const ox = e.x, oy = e.y; tryMove(e, e.mv.dx * speed * dt, e.mv.dy * speed * dt, e); e.anim += dt; if (e.mv.t <= 0 || (ox === e.x && oy === e.y && e.mv.t < .5)) e.mv = null; }
    else { e.anim = 0; if (e.timer <= 0) { e.timer = 1.2 + Math.random() * 3; const a = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0], rad = (e.wander || 2) * T; if (Math.abs(e.x + a[0] * 30 - e.hx) < rad && Math.abs(e.y + a[1] * 30 - e.hy) < rad) { e.mv = { dx: a[0], dy: a[1], t: .6 }; e.dir = dirOf(a[0], a[1]); } } }
  }

  // ---------- interaksi ----------
  function spots() {
    const m = G.map, out = [];
    for (const s of m.spots) if (!s.when || s.when()) out.push(s);
    for (const n of m.npcs) if (!n.gone && n.talk) out.push({ id: n.id, x: n.x, y: n.y, r: 34, prompt: 'Bicara — ' + n.name, act: 'npc', npc: n });
    return out;
  }
  function nearest() {
    let best = null, bd = 1e9; const fx = player.x + [0, -8, 8, 0][player.dir], fy = player.y + [8, 0, 0, -8][player.dir];
    for (const s of spots()) { const d = Math.hypot(fx - s.x, fy - s.y); if (d < s.r && d < bd) { bd = d; best = s; } }
    return best;
  }
  G.run = async fn => { G.busy = true; UI.prompt(null); try { await fn(); } finally { G.busy = false; } };
  async function interact() { const s = nearest(); if (!s) return; Sound.play('confirm'); await G.run(() => acts[s.act](s)); }

  const fadeOut = (ms = 450) => UI.fade(1, ms), fadeIn = (ms = 450) => UI.fade(0, ms);
  async function exclaim(ent) { G.fx.push({ type: '!', ent, t0: performance.now() }); Sound.play('select'); await wait(650); }
  async function walkTo(ent, tx, ty, sp = 80, stop = 4) {
    return new Promise(res => { let last = performance.now(); const f = n => { const dt = Math.min(.05, (n - last) / 1000); last = n; const dx = tx - ent.x, dy = ty - ent.y, d = Math.hypot(dx, dy); if (d <= stop) { ent.anim = 0; return res(); } ent.dir = dirOf(dx, dy); ent.anim += dt; ent.x += dx / d * sp * dt; ent.y += dy / d * sp * dt; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  }
  async function giveItem(key) {
    S.items[key] = true; Sound.play('item'); UI.flash(500); G.fx.push({ type: 'item', key, t0: performance.now() }); await wait(900);
    await UI.lore(key); G.fx = G.fx.filter(f => f.type !== 'item');
    S.stage = Math.max(S.stage, { badik: 2, saloka: 3, ponto: 4 }[key]); UI.hud(); save(); UI.toast('Objektif diperbarui: ' + OBJECTIVES[S.stage], 3200);
  }
  async function respawn() {
    await fadeOut(600); S.hp = G.maxHp(); const cp = S.cp || { map: 'island', x: 41.5 * T, y: 56.4 * T };
    G.loadMap(cp.map, cp.x, cp.y); const hz = G.npcRefs.hezkel; if (!S.flags.hezDown) { hz.x = hz.hx; hz.y = hz.hy; }
    const rk = G.npcRefs.raka; if (!S.flags.rakaDown) { rk.x = rk.hx; rk.y = rk.hy; rk.dir = 0; }
    S.safe = performance.now() + 4000; UI.hud(); await fadeIn(600);
    await say(null, [{ w: 'n', t: 'Kamu pingsan... lalu terbangun di tempat istirahat terakhir. HP pulih.' }]);
  }
  async function fight(enemyId, mobRef) {
    UI.prompt(null); UI.flash(250); Sound.play('select'); await wait(250);
    Game.hideHUD(true); const r = await Battle.start(enemyId); Game.hideHUD(false); Sound.music(G.map.id === 'island' ? 'island' : 'museum');
    if (r === 'win' && mobRef) { S.defeated[mobRef.id] = true; mobRef.dead = true; }
    UI.hud(); return r;
  }
  G.hideHUD = on => UI.showHUD(!on);

  async function bossEncounter(n, key) {
    const data = STORY[key]; await G.run(async () => {
      G.npcRefs[key] && 0; await exclaim(n);
      const dx = player.x - n.x, dy = player.y - n.y; n.dir = dirOf(dx, dy);
      if (key === 'raka') { const d = Math.hypot(dx, dy); if (d > 70) await walkTo(n, player.x - dx / d * 52, player.y - dy / d * 52, 90); n.dir = dirOf(player.x - n.x, player.y - n.y); }
      await say(spk(n), data.intro);
      const r = await fight(key);
      if (r === 'win') {
        S.flags[key === 'raka' ? 'rakaDown' : 'hezDown'] = true; Sound.music('island');
        await say(spk(n), data.win);
        if (key === 'raka') { await giveItem('saloka'); }
        else { await frames(900, k => n.alpha = 1 - k); n.gone = true; applyFlags(); await giveItem('ponto'); await say(null, [{ w: 'n', t: 'Bayangan di kawah menghilang. Kembalilah ke tempat ritual di luar lapangan ini.' }]); }
        save();
      } else if (r === 'lose') { await say(spk(n), data.lose); await respawn(); }
    });
  }
  async function wildEncounter(mob) {
    await G.run(async () => { await exclaim({ x: mob.x, y: mob.y - 10, name: '' }); const r = await fight('bayangan', mob); if (r === 'lose') await respawn(); else if (r === 'win') save(); });
  }

  // ---------- AKSI (event interaksi) ----------
  const acts = {
    async npc(s) {
      const n = s.npc; n.dir = dirOf(player.x - n.x, player.y - n.y); n.mv = null;
      if (n.boss && !S.flags[n.boss === 'raka' ? 'rakaDown' : 'hezDown']) { await bossEncounter(n, n.boss); return; }
      const lines = typeof n.talk === 'function' ? n.talk(S) : n.talk; await say(spk(n), lines); UI.hud();
    },
    async exhibit(s) { await say(null, [{ w: 'n', t: s.text }]); },
    async enterHouse() { Sound.play('door'); await fadeOut(); G.loadMap('rumah', World.maps.rumah.spawn.x, World.maps.rumah.spawn.y, 3); await fadeIn(); },
    async exitHouse() { Sound.play('door'); await fadeOut(); G.loadMap('island', 45.5 * T, 48 * T + 22, 3); await fadeIn(); },
    async museumExit() { await say(playerSpk(), STORY.museumLeave); player.y -= 20; },
    async rest(s) {
      await fadeOut(400); S.hp = G.maxHp(); S.cp = { map: 'island', x: s.x, y: s.y + 8 }; Sound.play('heal'); await fadeIn(400); UI.hud(); save(); UI.toast('HP pulih. Titik kembali disimpan.');
    },
    async takeBadik() {
      if (S.items.badik) { await say(null, [{ w: 'n', t: 'Tiang pusaka kosong. Badik Ta\'ang sudah ada padamu.' }]); return; }
      await say(null, [{ w: 'n', t: 'Sebilah badik melayang di atas tiang batu, diselimuti angin berpendar...' }]); await giveItem('badik');
      await say(playerSpk(), ['Satu pusaka sudah kudapat. Selanjutnya: Segel Angin di Benteng, di timur.']);
    },
    async gateFort() {
      if (!S.items.badik) { await say(null, STORY.gateNeedBadik); return; }
      await say(null, STORY.gateOpenBadik); await openGate('gateFort', '#bff4ff');
    },
    async gateVol() {
      if (!S.items.saloka) { await say(null, STORY.gateNeedSaloka); return; }
      await say(null, STORY.gateOpenSaloka); await openGate('gateVol', '#ffe680');
    },
    async altar() {
      if (!(S.items.badik && S.items.saloka && S.items.ponto)) { await say(null, STORY.ritualEmpty); return; }
      await ritual();
    },
    async weirdPainting() { await portalCutscene(); }
  };
  async function openGate(flag, color) {
    Sound.play('magic'); UI.flash(400); const o = flag === 'gateFort' ? World.maps.island.gateFort : World.maps.island.gateVol;
    G.fx.push({ type: 'ring', x: o.x, y: o.y - 50, color, t0: performance.now() }); await wait(900); S.flags[flag] = true; applyFlags(); Sound.play('door'); shakeCam(); await wait(700); save();
  }
  let shakeT = 0; const shakeCam = () => shakeT = performance.now() + 500;

  // ---------- cutscene ----------
  function drawSwirl(c, cx, cy, r, t, a = 1) {
    c.save(); c.globalAlpha = a; const cols = ['#3b1a78', '#6a2fc0', '#a05cff', '#5ad8ff', '#fff'];
    for (let i = 0; i < 140; i++) { const k = i / 140, ang = k * 14 + t * 4, rr = k * r; const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * .85, s = 3 + Math.round(k * 5); c.fillStyle = cols[(i + Math.floor(t * 8)) % 5]; c.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, r * .12, 0, 7); c.fill(); c.restore();
  }
  async function portalCutscene() {
    await say(playerSpk(), STORY.weirdPainting);
    const px0 = player.x, py0 = player.y, tx = 12.5 * T, ty = 3.9 * T; Sound.play('portal');
    const t0 = performance.now();
    G.cut = { draw: (c, tt) => { const k = Math.min(1, (performance.now() - t0) / 1700); const p = toScreen(tx, 2.7 * T); drawSwirl(c, p.x, p.y, 20 + k * 220, tt, Math.min(1, k * 2)); } };
    await frames(1700, k => { player.x = px0 + (tx - px0) * k * k; player.y = py0 + (ty - py0) * k * k; player.scale = 1 - k * .8; player.dir = 3; player.anim += .02; });
    UI.flash(900); await fadeOut(250); G.cut = null; player.scale = 1;
    World.maps.island; G.loadMap('island', World.maps.island.spawn.x, World.maps.island.spawn.y + 40, 0); S.cp = { map: 'island', x: 41.5 * T, y: 56.4 * T };
    await wait(500); await fadeIn(900); await say(playerSpk(), STORY.arrive);
    const el = G.npcRefs.elder; el.dir = dirOf(player.x - el.x, player.y - el.y);
    await say(spk(el), STORY.elderFirst); S.stage = 1; S.flags.metElder = true; UI.hud(); save();
  }
  async function ritual() {
    const P = World.POI, isl = World.maps.island, ax = (P.altar[0] + .5) * T, ay = (P.altar[1] + .5) * T;
    await say(null, STORY.ritualGo);
    const t0 = performance.now(); Sound.play('portal'); const cols = ['#bff4ff', '#ffe680', '#ff8a3a'];
    G.cut = { draw: (c, tt) => {
      const k = Math.min(1, (performance.now() - t0) / 3500);
      isl.objs.filter(o => o.id && o.id.startsWith('pillar')).forEach((o, i) => { const a = toScreen(o.x, o.y - 62), b = toScreen(ax, ay); c.strokeStyle = cols[i]; c.globalAlpha = Math.min(1, k * 3) * .9; c.lineWidth = 6 + Math.sin(tt * 10) * 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1; });
      const b = toScreen(ax, ay); drawSwirl(c, b.x, b.y - 10, 20 + k * 150, tt, Math.min(1, k * 2));
    } };
    await wait(3200);
    // Puang Matoa muncul
    const el = G.npcRefs.elder; el.hx = el.x; el.hy = el.y; const old = { x: el.x, y: el.y, map: World.maps.island.npcs.includes(el) }; el.x = ax + 60; el.y = ay + 70; el.dir = 3; UI.flash(300);
    await say(spk(el), STORY.ritualElder);
    const px0 = player.x, py0 = player.y; Sound.play('portal');
    await frames(1600, k => { player.x = px0 + (ax - px0) * k; player.y = py0 + (ay + 6 - py0) * k; player.scale = 1 - k * .85; player.anim += .02; });
    UI.flash(1000); await fadeOut(600); G.cut = null; player.scale = 1; el.x = old.x; el.y = old.y;
    S.stage = 5; UI.hud(); const ms = World.maps.museum; G.loadMap('museum', 12.5 * T, 5.8 * T, 0); player.dir = 0; await wait(500); await fadeIn(900);
    await say(playerSpk(), []); await say(spk(G.npcRefs.guide), []);
    await say(null, STORY.epilogue.map(l => l));
    await fadeOut(1000); endScreen();
  }
  function endScreen() {
    G.mode = 'end'; UI.showHUD(false); document.getElementById('endTitle').textContent = STORY.endTitle; document.getElementById('endText').textContent = STORY.endText;
    document.getElementById('endFacts').innerHTML = STORY.endFacts.map(f => '<li>' + f + '</li>').join(''); document.getElementById('ending').classList.remove('hidden'); UI.fade(0, 800); Sound.music('ending'); try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  }

  // ---------- save ----------
  function save() { try { S.pos = { x: player.x, y: player.y }; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  // ---------- update ----------
  function update(dt) {
    G.time += dt; const m = G.map; if (!m) return;
    const talking = UI.isTalking();
    if (G.mode === 'play' && !G.busy && !talking && !Battle.isActive()) {
      let vx = 0, vy = 0;
      if (keys.has('arrowleft') || keys.has('a')) vx--; if (keys.has('arrowright') || keys.has('d')) vx++; if (keys.has('arrowup') || keys.has('w')) vy--; if (keys.has('arrowdown') || keys.has('s')) vy++;
      const run = keys.has('shift') ? CONFIG.run : 1;
      if (vx || vy) { const l = Math.hypot(vx, vy), sp = CONFIG.speed * run * dt; player.dir = Math.abs(vx) >= Math.abs(vy) && vx ? (vx < 0 ? 1 : 2) : (vy < 0 ? 3 : 0); tryMove(player, vx / l * sp, vy / l * sp, null); player.moving = true; player.anim += dt * run; if (Math.floor(player.anim * 8) % 4 === 1 && !player._st) { player._st = 1; } } else { player.moving = false; player.anim = 0; }
      // npc wander
      for (const n of m.npcs) if (n.wander && !n.gone) wander(n, dt);
      // mob
      if (m.id === 'island') for (const b of m.mobs) {
        if (b.dead || S.defeated[b.id]) { b.dead = true; continue; }
        b.anim += dt; const d = Math.hypot(player.x - b.x, player.y - b.y), safe = performance.now() < (S.safe || 0);
        if (d < 5.2 * T && !safe) { const dx = player.x - b.x, dy = player.y - b.y; tryMove(b, dx / d * 58 * dt, dy / d * 58 * dt, b); b.dir = dirOf(dx, dy); }
        else wander(b, dt, 24);
        if (d < 20 && !safe && !G.busy) { wildEncounter(b); break; }
      }
      // pemicu boss
      if (m.id === 'island') {
        const rk = G.npcRefs.raka, hz = G.npcRefs.hezkel, P = World.POI;
        if (!S.flags.rakaDown && S.flags.gateFort && player.y < 57 * T && player.y > 36 * T && player.x > 84 * T && player.x < 104 * T && Math.hypot(player.x - rk.x, player.y - rk.y) < 8 * T) bossEncounter(rk, 'raka');
        else if (!S.flags.hezDown && player.y < 17 * T && Math.abs(player.x - 78.5 * T) < 9 * T && Math.hypot(player.x - hz.x, player.y - hz.y) < 8 * T) bossEncounter(hz, 'hezkel');
      }
      const s = nearest(); UI.prompt(s ? s.prompt : null);
    } else if (!talking) { /* busy */ }
    else UI.prompt(null);
    // animasi npc diam saat dialog tetap jalan (wander off)
    const t = camTarget(), k = G.mode === 'title' ? 0 : Math.min(1, dt * 7); if (G.mode !== 'title') { cam.x += (t.x - cam.x) * k; cam.y += (t.y - cam.y) * k; }
    if (G.mode === 'title') { const P = World.POI; cam.x = P.village[0] * T - VW / 2 + Math.sin(G.time * .12) * 380; cam.y = P.village[1] * T - VH / 2 + Math.cos(G.time * .09) * 140; }
    if (G.mode === 'play' && performance.now() - lastHud > 250) { lastHud = performance.now(); UI.hud(); drawMini(); }
    UI.position();
  }
  function drawMini() {
    const mm = document.getElementById('minimap'); if (G.map.id !== 'island') return; const c = mm.getContext('2d'); c.drawImage(G.map.miniCanvas, 0, 0);
    const P = World.POI, tgt = [null, P.houseMain, P.fortGate, P.finalGate, P.altar][S.stage]; const blink = Math.floor(performance.now() / 350) % 2;
    if (tgt && blink) { c.fillStyle = '#ffd24a'; c.fillRect(tgt[0] - 2, tgt[1] - 2, 5, 5); c.fillStyle = '#000'; c.fillRect(tgt[0] - 1, tgt[1] - 1, 3, 3); }
    c.fillStyle = '#ff3a3a'; c.fillRect(Math.round(player.x / T) - 1, Math.round(player.y / T) - 1, 3, 3);
  }

  // ---------- render ----------
  function glow(x, y, r, a, color = '255,200,100') { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(' + color + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + color + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function drawChar(e, key, extra = {}) { const mv = e.mv || (e.moving), fr = (mv ? Math.floor(e.anim * 8) % 4 : 0); const sc = extra.scale || 1; const p = toScreen(e.x, e.y); Art.rect(g, 'rgba(0,0,0,.28)', 0, 0, 0, 0); g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(p.x, p.y - 1, 11 * sc, 4 * sc, 0, 0, 7); g.fill(); g.globalAlpha = e.alpha === undefined ? 1 : e.alpha; const hov = key === 'char.hezkel' ? Math.sin(G.time * 2.4) * 3 - 3 : 0; Art.drawChar(g, key, e.dir, fr, p.x, p.y + hov, sc); g.globalAlpha = 1; }
  function render() {
    const m = G.map, t = G.time; g.fillStyle = m ? m.bg : '#000'; g.fillRect(0, 0, VW, VH);
    if (!m) return;
    let cx = Math.round(cam.x), cy = Math.round(cam.y); if (performance.now() < shakeT) { cx += Math.round((Math.random() - .5) * 8); cy += Math.round((Math.random() - .5) * 8); }
    const ocx = cam.x, ocy = cam.y; cam.x = cx; cam.y = cy;
    const tx0 = Math.floor(cx / T), ty0 = Math.floor(cy / T), tx1 = tx0 + Math.ceil(VW / T) + 1, ty1 = ty0 + Math.ceil(VH / T) + 1;
    for (let ty = Math.max(0, ty0); ty <= Math.min(m.h - 1, ty1); ty++) for (let tx = Math.max(0, tx0); tx <= Math.min(m.w - 1, tx1); tx++) World.drawTile(g, m, tx, ty, tx * T - cx, ty * T - cy, t);
    for (const d of m.decals) { const im = Art.get(d.key), a = Art.meta[d.key]; g.drawImage(im, Math.round(d.x - a.ax - cx), Math.round(d.y - a.ay - cy)); }
    const list = [], lights = [];
    for (const o of m.objs) {
      const a = Art.meta[o.key]; if (!a) continue; const im = Art.get(o.key); const sx = o.x - a.ax - cx + (o.ox || 0), sy = o.y - a.ay - cy;
      if (sx > VW || sy > VH || sx + im.width < 0 || sy + im.height < 0) continue;
      if (o.layer === 'decal') { g.drawImage(im, Math.round(sx), Math.round(sy)); continue; }
      list.push({ y: o.y, o });
    }
    for (const n of m.npcs) if (!n.gone) list.push({ y: n.y, n });
    for (const b of m.mobs) if (!b.dead) list.push({ y: b.y, b });
    list.push({ y: player.y, pl: true });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.o) { const o = it.o, im = Art.get(o.key), a = Art.meta[o.key]; g.drawImage(im, Math.round(o.x - a.ax - cx + (o.ox || 0)), Math.round(o.y - a.ay - cy));
        if (o.key === 'obj.paintWeird') { const p = toScreen(o.x + (o.ox || 0), o.y - 38); drawSwirl(g, p.x, p.y, 26, t * .6, .55); }
        if (o.id && o.id.startsWith('pillar')) { const i = +o.id.slice(6), key = ['badik', 'saloka', 'ponto'][i], p = toScreen(o.x, o.y - 62); if (S.items[key]) lights.push([p.x, p.y, 46 + Math.sin(t * 3) * 6, .7, ['150,240,255', '255,230,120', '255,140,60'][i]]); }
        if (o.id === 'pedestal' && !S.items.badik) { const p = toScreen(o.x, o.y - 70 + Math.sin(t * 2) * 4); lights.push([p.x, p.y, 56, .7, '150,240,255']); const ic = Art.get('item.badik'); g.drawImage(ic, p.x - 20, p.y - 20, 40, 40); }
        if (o.key === 'obj.lamp') { const p = toScreen(o.x, o.y - 48); lights.push([p.x, p.y, 70 + Math.sin(t * 9 + o.x) * 4, .55, o.dark ? '190,110,255' : '255,185,90']); }
      }
      else if (it.n) { const n = it.n; if (n.sheet === 'mob.bayangan') continue; drawChar(n, n.sheet); }
      else if (it.b) { const b = it.b, p = toScreen(b.x, b.y); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(p.x, p.y, 12, 4, 0, 0, 7); g.fill(); Art.drawMob(g, 'mob.bayangan', Math.floor(b.anim * 4) % 4, p.x, p.y - 4 + Math.sin(b.anim * 3) * 2, 1.3); }
      else if (it.pl) { drawChar(player, 'char.player', { scale: player.scale }); }
    }
    // lampu interior
    for (const l of m.lamps || []) { const p = toScreen(l.x, l.y); lights.push([p.x, p.y, l.r * 1.2, .35, '255,190,110']); }
    // efek
    const nowT = performance.now(); G.fx = G.fx.filter(f => nowT - f.t0 < (f.type === 'item' ? 1e6 : f.type === 'ring' ? 900 : 1200));
    for (const f of G.fx) {
      if (f.type === '!') { const p = toScreen(f.ent.x, f.ent.y - 58 + Math.sin((nowT - f.t0) / 60) * 3); g.fillStyle = '#d8443a'; g.beginPath(); g.arc(p.x, p.y, 13, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff'; g.fillRect(p.x - 2, p.y - 8, 4, 10); g.fillRect(p.x - 2, p.y + 5, 4, 4); }
      if (f.type === 'ring') { const k = (nowT - f.t0) / 900, p = toScreen(f.x, f.y); g.strokeStyle = f.color; g.lineWidth = 6; g.globalAlpha = 1 - k; g.beginPath(); g.arc(p.x, p.y, 20 + k * 160, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (f.type === 'item') { const k = Math.min(1, (nowT - f.t0) / 700), p = toScreen(player.x, player.y - 70 - k * 22); glow(p.x, p.y, 70, .6, '255,230,150'); g.drawImage(Art.get(ITEMS[f.key].icon), p.x - 32, p.y - 32, 64, 64); }
    }
    if (G.cut) G.cut.draw(g, t);
    // tint & vignette
    if (m.tint) { g.fillStyle = m.tint; g.fillRect(0, 0, VW, VH); }
    if (m.id === 'island') { const P = World.POI, dk = Math.max(0, Math.min(1, (24 * T - player.y) / (8 * T))) * (Math.abs(player.x - 78.5 * T) < 20 * T ? 1 : 0); if (dk > 0) { g.fillStyle = 'rgba(40,10,60,' + (dk * .35) + ')'; g.fillRect(0, 0, VW, VH); } }
    // ===== grading dark fantasy =====
    const mood = m.indoor ? CONFIG.moodIndoor : CONFIG.mood;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = mood.multiply; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over';
    g.fillStyle = mood.tint; g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'lighter'; for (const l of lights) glow(l[0], l[1], l[2], l[3], l[4]);
    if (!G.motes) G.motes = Array.from({ length: 60 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, s: .5 + Math.random(), ph: Math.random() * 6, ember: Math.random() < .35 }));
    const nm = mood.motes; for (let i = 0; i < nm; i++) { const q = G.motes[i]; const px = (q.x + Math.sin(t * .6 + q.ph) * 24 + t * 6 * q.s) % VW, py = ((q.y - t * (q.ember ? 22 : 8) * q.s) % VH + VH) % VH; g.globalAlpha = .35 + .3 * Math.sin(t * 2 + q.ph); g.fillStyle = q.ember ? '#ff9a3a' : '#9fd8e8'; g.fillRect(Math.round(px), Math.round(py), q.ember ? 2 : 1, q.ember ? 2 : 1); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    { const hz = g.createLinearGradient(0, VH * .55, 0, VH); hz.addColorStop(0, 'rgba(10,18,36,0)'); hz.addColorStop(1, 'rgba(10,18,36,.28)'); g.fillStyle = hz; g.fillRect(0, VH * .55, VW, VH * .45); }
    if (!vignette) { const [vc, vg] = Art.mk(VW, VH); const gr = vg.createRadialGradient(VW / 2, VH / 2, VH * .42, VW / 2, VH / 2, VW * .65); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + mood.vignette + ')'); vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH); vignette = vc; }
    g.drawImage(vignette, 0, 0);
    cam.x = ocx; cam.y = ocy;
  }

  // ---------- loop ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    update(dt);
    if (Battle.isActive()) { g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH); Battle.draw(g, G.time); } else if (G.mode !== 'title') render();
    requestAnimationFrame(loop);
  }

  // ---------- input ----------
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); Sound.unlock();
    if (e.target && e.target.tagName === 'INPUT') { if (k === 'enter') startNew(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'm') { Sound.toggle(); return; }
    keys.add(k);
    if (Battle.isActive() || G.mode !== 'play') return;
    if (['e', ' ', 'enter'].includes(k) && !e.repeat) { if (UI.isTalking()) UI.advance(); else if (!G.busy) interact(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  document.getElementById('stage').addEventListener('pointerdown', () => { Sound.unlock(); if (G.mode === 'play' && UI.isTalking() && !Battle.isActive()) UI.advance(); });
  if ('ontouchstart' in window) {
    document.getElementById('touch').classList.remove('hidden');
    document.querySelectorAll('#dpad button').forEach(b => { const k = b.dataset.k.toLowerCase(); b.addEventListener('pointerdown', e => { e.stopPropagation(); keys.add(k); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => keys.delete(k))); });
    document.getElementById('btnA').addEventListener('pointerdown', e => { e.stopPropagation(); if (G.mode !== 'play' || Battle.isActive()) return; if (UI.isTalking()) UI.advance(); else if (!G.busy) interact(); });
  }

  // ---------- mulai ----------
  async function startNew() {
    if (G.mode !== 'title') return; G.mode = 'starting';
    const nm = document.getElementById('nameInput').value.trim().slice(0, 12) || CONFIG.playerName;
    S = newState(); S.name = nm; S.hp = G.maxHp(); document.getElementById('title').classList.add('hidden'); document.getElementById('menuVideo').pause(); UI.showHUD(true);
    await UI.fade(1, 400); const ms = World.maps.museum; G.loadMap('museum', ms.spawn.x, ms.spawn.y, 3); G.mode = 'play'; G.busy = true; UI.hud(); await UI.fade(0, 900);
    await say(null, [{ w: 'n', t: 'Museum La Galigo, Makassar. Kamu ikut kunjungan untuk melihat peninggalan sejarah Sulawesi Selatan.' }, { w: 'n', t: 'Tapi ada satu hal yang bikin kamu penasaran di ujung ruangan...' }]);
    G.busy = false; save();
  }
  async function continueGame() {
    const sv = loadSave(); if (!sv || G.mode !== 'title') return; G.mode = 'starting'; S = Object.assign(newState(), sv); document.getElementById('title').classList.add('hidden'); UI.showHUD(true);
    await UI.fade(1, 400); const p = S.pos || World.maps[S.map].spawn; G.loadMap(S.map, p.x, p.y, 0); G.mode = 'play'; UI.hud(); await UI.fade(0, 700);
  }
  G.start = startNew;

  function wireTitle() {
    const $ = id => document.getElementById(id), show = (id, on) => $(id).classList.toggle('hidden', !on);
    const vid = $('menuVideo'), nov = () => $('title').classList.add('novideo');
    vid.addEventListener('error', nov); vid.querySelectorAll('source').forEach(s => s.addEventListener('error', () => { if (s === vid.querySelector('source:last-child')) nov(); }));
    vid.addEventListener('loadeddata', () => $('title').classList.remove('novideo')); vid.play && vid.play().catch(() => { });
    setTimeout(() => { if (vid.readyState < 2) nov(); }, 3500);
    $('btnStart').onclick = () => { Sound.unlock(); Sound.play('confirm'); show('nameModal', true); $('nameInput').focus(); $('nameInput').select(); };
    $('btnGo').onclick = () => { Sound.unlock(); startNew(); }; $('btnBack').onclick = () => show('nameModal', false);
    $('btnSettings').onclick = () => { Sound.unlock(); Sound.play('confirm'); show('setModal', true); };
    $('btnSetClose').onclick = () => show('setModal', false);
    $('btnSnd').onclick = () => { const mu = Sound.toggle(); $('btnSnd').textContent = 'Suara: ' + (mu ? 'OFF' : 'ON'); };
    $('btnFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); };
  }
  async function boot() {
    await Art.init(); World.init(); setupEntities();
    G.map = World.maps.island; G.mode = 'title'; Sound.music('title');
    document.getElementById('tTitle').textContent = CONFIG.title; document.getElementById('tSub').textContent = CONFIG.subtitle; document.getElementById('nameInput').value = CONFIG.playerName; document.title = CONFIG.title; wireTitle();
    if (loadSave()) document.getElementById('btnContinue').classList.remove('hidden');
    document.getElementById('btnContinue').onclick = () => { Sound.unlock(); continueGame(); };
    UI.fade(0, 10); requestAnimationFrame(loop);
  }

  // ---------- debug (dipakai untuk tes; juga berguna saat mengembangkan) ----------
  G.debug = {
    teleport: (map, tx, ty) => { G.loadMap(map, (tx + .5) * T, (ty + .9) * T); }, S: () => S, acts, giveItem, fight, bossEncounter, respawn, applyFlags, keys,
    quick() { S = newState(); S.hp = G.maxHp(); G.mode = 'play'; document.getElementById('title').classList.add('hidden'); UI.showHUD(true); },
    reach() {
      const m = World.maps.island, P = World.POI, from = [Math.floor(P.spawn[0]), Math.floor(P.spawn[1])], seen = World.reachable(m, from), out = {};
      for (const k of ['village', 'houseMain', 'fortGate', 'tongk', 'altar', 'harbor']) out[k] = seen.has(P[k].join(','));
      out.arenaBeforeGates = seen.has('78,11'); out.insideFort = seen.has('94,45'); out.size = seen.size; return out;
    }
  };
  boot();
  return G;
})();
