/* =====================================================================
   BATTLE.JS — sistem fight ala Pokémon (giliran).
   Menu: SERANG (4 jurus) / TAS (item) / KUIS (tanya budaya) / KABUR
   Stat, jurus, musuh → semuanya ada di CONFIG.battle & ENEMIES (config.js).
   ===================================================================== */
const Battle = (() => {
  const $ = id => document.getElementById(id);
  const B = CONFIG.battle;
  let active = false, e = null, p = null, vis = null, cur = null, msgState = null, msgTimer = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rand = a => a[(Math.random() * a.length) | 0];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const quizBag = {};

  // ---------- animasi ----------
  const anim = (ms, fn) => new Promise(res => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  const now = () => performance.now();
  const addFx = (type, x, y, dur = 500, extra = {}) => vis.fx.push(Object.assign({ type, x, y, t0: now(), dur }, extra));
  const pop = (text, x, y, color) => vis.pop.push({ text, x, y, color, t0: now() });
  const EP = { x: 700, y: 262 }, PP = { x: 250, y: 410 };

  // sprite 4x disalin ke canvas supaya bisa diberi efek flash
  function bake(draw, w, h) { const [c, g] = Art.mk(w, h); draw(g); const [s, sg] = Art.mk(w, h); sg.drawImage(c, 0, 0); sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, w, h); return { c, s }; }

  // ---------- pesan & menu ----------
  function msg(text, hold = 650) {
    return new Promise(res => {
      const el = $('bMsg'); clearInterval(msgTimer); $('bMenu').innerHTML = ''; let i = 0; el.textContent = '';
      msgState = { phase: 'type', res, text, hold };
      msgTimer = setInterval(() => { i++; el.textContent = text.slice(0, i); if (i % 3 === 0) Sound.play('blip'); if (i >= text.length) doneType(); }, 20);
    });
  }
  function doneType() { clearInterval(msgTimer); const s = msgState; if (!s) return; $('bMsg').textContent = s.text; s.phase = 'hold'; s.to = setTimeout(() => endMsg(), s.hold + 350); }
  function endMsg() { const s = msgState; if (!s) return; clearTimeout(s.to); msgState = null; s.res(); }
  function idle(text) { clearInterval(msgTimer); msgState = null; $('bMsg').textContent = text; }

  // opts: [{label, sub, disabled}] → index / -1 (batal)
  function choose(opts, cfg = {}) {
    return new Promise(res => {
      const box = cfg.box || $('bMenu'); box.innerHTML = '';
      cur = { opts, sel: Math.max(0, opts.findIndex(o => !o.disabled)), res, cfg, box, btns: [] };
      showBack(!!cfg.cancel);
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.innerHTML = (cfg.numbers ? '<b>' + (i + 1) + '</b> ' : '') + o.label + (o.sub ? '<small>' + o.sub + '</small>' : ''); b.className = cfg.cls || ''; if (cfg.cls) b.className = cfg.cls; if (o.disabled && !cfg.allowDisabled) b.disabled = true;
        b.onclick = () => pick(i); b.onmouseenter = () => { if (!o.disabled) { cur.sel = i; mark(); } };
        box.appendChild(b); cur.btns.push(b);
      });
      mark();
    });
  }
  function mark() { if (!cur) return; cur.btns.forEach((b, i) => b.classList.toggle('sel', i === cur.sel && !cur.cfg.cls)); if (cur.cfg.onSel) cur.cfg.onSel(cur.sel); }
  function showBack(on) { $('bBack').classList.toggle('hidden', !on); }
  $('bBack').addEventListener('click', e => { e.stopPropagation(); cancel(); });
  function pick(i) { if (!cur || cur.opts[i].disabled) return; const r = cur.res; cur = null; showBack(false); Sound.play('confirm'); r(i); }
  function cancel() { if (!cur || !cur.cfg.cancel) return; const r = cur.res; cur = null; showBack(false); Sound.play('select'); r(-1); }
  function move(d) {
    if (!cur) return; const n = cur.opts.length; let s = cur.sel;
    for (let k = 0; k < n; k++) { s = (s + d + n) % n; if (!cur.opts[s].disabled) break; }
    cur.sel = s; Sound.play('select'); mark();
  }
  addEventListener('keydown', ev => {
    if (!active) return; const k = ev.key.toLowerCase();
    if (['e', ' ', 'enter', 'z'].includes(k)) { ev.preventDefault(); if (cur) pick(cur.sel); else if (msgState) { msgState.phase === 'type' ? doneType() : endMsg(); } }
    else if (['arrowright', 'd'].includes(k)) move(1); else if (['arrowleft', 'a'].includes(k)) move(-1);
    else if (['arrowdown', 's'].includes(k)) move(cur && cur.opts.length > 2 && !cur.cfg.single ? 2 : 1); else if (['arrowup', 'w'].includes(k)) move(cur && cur.opts.length > 2 && !cur.cfg.single ? -2 : -1);
    else if (['escape', 'backspace', 'x'].includes(k)) cancel();
    else if (/^[1-9]$/.test(k) && cur && cur.cfg.numbers) { const i = +k - 1; if (i < cur.opts.length) pick(i); }
  });
  $('bMsg').addEventListener('pointerdown', () => { if (msgState) msgState.phase === 'type' ? doneType() : endMsg(); });

  // ---------- hitung ----------
  const elemMult = (el, tgt) => (B.elemChart[el] && B.elemChart[el][tgt]) || 1;
  const calc = (atk, pw, def, em, crit) => Math.max(1, Math.round(atk * pw * (.88 + Math.random() * .24) * em * (crit ? 1.5 : 1) - def * .6));
  const pStats = () => ({ hpMax: Game.maxHp(), atk: Game.atk(), def: Game.def() });

  function setBar(fill, hp, mx) { const el = $(fill), r = Math.max(0, hp / mx); el.style.width = (r * 100) + '%'; el.className = r < .25 ? 'low' : r < .5 ? 'mid' : ''; }
  function refresh() {
    setBar('eFill', e.hp, e.hpMax); setBar('bpFill', p.hp, p.hpMax); $('bpNum').textContent = Math.max(0, Math.round(p.hp)) + ' / ' + p.hpMax;
    $('bpXp').style.width = Math.min(100, S.xp / B.xpNeed(S.lvl) * 100) + '%';
    $('eTag').textContent = e.charged ? '⚡ BERSIAP MENYERANG' : ''; $('pTag').textContent = [p.shield ? '🛡 SIRI\' AKTIF' : '', p.buff > 0 ? '▲ ATK ' + p.buff : ''].filter(Boolean).join('  ');
  }
  function shake(a = 10, ms = 300) { vis.shake = a; vis.shakeT = now() + ms; }

  // ---------- aksi pemain ----------
  async function strike(who, mv, pw, elem, label) {
    // who: 'p' menyerang e
    const crit = Math.random() < .06, em = elemMult(elem, e.elem), atk = p.atk * (p.buff > 0 ? 1.4 : 1);
    await anim(220, k => vis.p.x = Math.sin(k * Math.PI) * 120);
    if (elem === 'cahaya') { Sound.play('magic'); addFx('burst', EP.x, EP.y - 90, 700, { color: '#ffe680' }); }
    else if (elem === 'angin') { Sound.play('slash'); addFx('slash', EP.x, EP.y - 90, 380, { color: '#bff4ff' }); }
    else { Sound.play('hit'); addFx('hit', EP.x, EP.y - 90, 350, { color: '#fff' }); }
    await wait(260);
    const d = calc(atk, pw, e.def, em, crit);
    Sound.play('hit'); vis.e.flash = now() + 260; shake(8, 260); pop('-' + d, EP.x, EP.y - 170, crit ? '#ffd24a' : '#fff');
    e.hp = Math.max(0, e.hp - d); refresh(); await wait(550);
    if (crit) await msg('Serangan kritis!', 350);
    if (em > 1) await msg('Sangat efektif!', 350); else if (em < 1) await msg('Kurang efektif...', 350);
    return d;
  }
  async function useMove(id) {
    const mv = B.moves[id];
    if (mv.kind === 'guard') { p.pp[id]--; p.shield = true; Sound.play('heal'); addFx('heal', PP.x, PP.y - 80, 800, { color: '#8fe6ff' }); await msg(p.name + ' menegakkan Siri\'! Damage berikutnya berkurang 60%.'); return; }
    p.pp[id]--; await msg(p.name + ' menggunakan ' + mv.name + '!', 300);
    if (Math.random() * 100 > mv.acc) { await msg('Serangan meleset!'); return; }
    await strike('p', mv, mv.power, mv.elem);
  }
  async function useQuiz() {
    const ok = await Quiz.ask(e.quiz || 'easy');
    if (ok) {
      Sound.play('ok'); await msg('Benar! Ingatanmu menyala!', 400);
      await strike('p', null, 1.8, 'netral');
      const h = Math.round(p.hpMax * .06); p.hp = Math.min(p.hpMax, p.hp + h); pop('+' + h, PP.x, PP.y - 190, '#7de06a'); refresh();
    } else { Sound.play('bad'); await msg('Jawabanmu keliru... seranganmu kehilangan tenaga!'); }
  }
  async function bag() {
    const list = Object.keys(S.bag).filter(k => S.bag[k] > 0);
    if (!list.length) { await msg('Tasmu kosong.', 400); return false; }
    const c = await choose(list.map(k => ({ label: B.items[k].name + ' x' + S.bag[k] })), { cancel: true, onSel: i => idle(B.items[list[i]].desc) });
    if (c < 0) return false;
    const k = list[c], it = B.items[k]; S.bag[k]--;
    if (it.heal) { const h = Math.min(it.heal, p.hpMax - p.hp); p.hp += h; Sound.play('heal'); addFx('heal', PP.x, PP.y - 80, 900, { color: '#7de06a' }); pop('+' + h, PP.x, PP.y - 190, '#7de06a'); refresh(); await msg(p.name + ' makan ' + it.name + '. HP pulih ' + h + '!'); }
    if (it.buff) { p.buff = it.buff + 1; Sound.play('magic'); refresh(); await msg(p.name + ' minum ' + it.name + '. Serangan naik!'); }
    return true;
  }
  async function playerTurn() {
    for (;;) {
      idle('Apa yang akan dilakukan ' + p.name + '?'); refresh();
      const c = await choose([{ label: 'SERANG' }, { label: 'TAS' }, { label: 'KUIS', sub: 'serang dgn ingatan' }, { label: 'KABUR', disabled: !!e.boss }]);
      if (c === 0) {
        const ids = ['tebas', 'cahaya', 'siri', 'sulapa'];
        const opts = ids.map(id => { const m = B.moves[id], locked = m.need && !S.items[m.need]; return { label: locked ? '???' : m.name, sub: locked ? 'terkunci' : (m.pp < 99 ? 'PP ' + p.pp[id] + '/' + m.pp : 'PP ∞'), disabled: locked || p.pp[id] <= 0 }; });
        const m = await choose(opts, { cancel: true, onSel: i => { const mv = B.moves[ids[i]]; idle(opts[i].label === '???' ? 'Dapatkan pusaka untuk membuka jurus ini.' : mv.desc + (mv.elem ? '  [' + mv.elem.toUpperCase() + ']' : '')); } });
        if (m >= 0) { await useMove(ids[m]); return 'acted'; }
      } else if (c === 1) { if (await bag()) return 'acted'; }
      else if (c === 2) { await useQuiz(); return 'acted'; }
      else if (c === 3) {
        idle('Yakin mau kabur dari ' + e.name + '?');
        const y = await choose([{ label: 'YA, KABUR' }, { label: 'KEMBALI' }], { cancel: true });
        if (y === 0) { await msg(p.name + ' berusaha kabur...'); Sound.play('select'); return 'run'; }
      }
    }
  }

  // ---------- giliran musuh ----------
  async function enemyTurn() {
    let mv = e.pattern ? e.moves[e.pattern[e.turn % e.pattern.length]] : rand(e.moves); e.turn++;
    if (mv.kind === 'charge') { e.charged = true; Sound.play('magic'); addFx('dark', EP.x, EP.y - 90, 700, {}); refresh(); await msg(mv.msg, 900); return; }
    await msg(e.name + ' menggunakan ' + mv.name + '!', 300);
    if (Math.random() * 100 > mv.acc) { await msg('Serangan meleset!'); return; }
    const pw = mv.power * (e.charged ? 1.7 : 1); e.charged = false;
    await anim(220, k => vis.e.x = -Math.sin(k * Math.PI) * 130);
    Sound.play('hit'); addFx(e.elem === 'bayangan' ? 'dark' : 'slash', PP.x, PP.y - 90, 400, { color: '#ff7a6c' }); await wait(220);
    let d = calc(e.atk * (e.p2 ? e.phase2.atkBoost : 1), pw, p.def, 1, Math.random() < .05);
    let blocked = false; if (p.shield) { d = Math.max(1, Math.round(d * .4)); p.shield = false; blocked = true; }
    vis.p.flash = now() + 260; shake(10, 280); UI.flash(160); pop('-' + d, PP.x, PP.y - 190, '#ff7a6c');
    p.hp = Math.max(0, p.hp - d); if (mv.drain) { const h = Math.round(d * mv.drain); e.hp = Math.min(e.hpMax, e.hp + h); pop('+' + h, EP.x, EP.y - 170, '#7de06a'); }
    refresh(); await wait(500);
    if (blocked) await msg('Siri\' menahan sebagian serangan!', 400);
    if (mv.drain) await msg(e.name + ' menelan cahayamu dan memulihkan tenaga!', 500);
  }

  // ---------- gambar ----------
  function draw(g, t) {
    if (!active) return; const T = now();
    let ox = 0, oy = 0; if (vis.shake && T < vis.shakeT) { ox = (Math.random() - .5) * vis.shake; oy = (Math.random() - .5) * vis.shake; }
    g.save(); g.translate(ox, oy); g.drawImage(Art.get('bg.' + e.bg), 0, 0);
    // pelataran
    g.fillStyle = 'rgba(0,0,0,.28)'; Art.ell(g, 'rgba(0,0,0,.28)', EP.x, EP.y + 6, 150, 30); Art.ell(g, 'rgba(0,0,0,.28)', PP.x, PP.y + 6, 150, 30);
    Art.ell(g, 'rgba(255,255,255,.12)', EP.x, EP.y + 2, 140, 24); Art.ell(g, 'rgba(255,255,255,.12)', PP.x, PP.y + 2, 140, 24);
    const bob = Math.sin(t * 2.2) * 3;
    // musuh
    const eSp = e.sprites[e.kind === 'mob' ? Math.floor(t * 4) % 4 : 0];
    if (vis.e.a > 0) {
      g.globalAlpha = vis.e.a; const yy = EP.y - 45 * 4 + (e.kind === 'mob' ? 16 * 4 : 0) + bob + vis.e.sink;
      if (e.kind === 'mob') { g.drawImage(eSp.c, EP.x - 64 + vis.e.x, EP.y - 29 * 4 + bob + vis.e.sink, 128, 128); if (T < vis.e.flash) g.drawImage(eSp.s, EP.x - 64 + vis.e.x, EP.y - 29 * 4 + bob + vis.e.sink, 128, 128); }
      else { g.drawImage(eSp.c, EP.x - 64 + vis.e.x, EP.y - 45 * 4 + bob + vis.e.sink); if (T < vis.e.flash) g.drawImage(eSp.s, EP.x - 64 + vis.e.x, EP.y - 45 * 4 + bob + vis.e.sink); }
      g.globalAlpha = 1;
    }
    // pemain (punggung)
    g.drawImage(p.sprite.c, PP.x - 64 + vis.p.x, PP.y - 45 * 4 - bob * .5); if (T < vis.p.flash) g.drawImage(p.sprite.s, PP.x - 64 + vis.p.x, PP.y - 45 * 4 - bob * .5);
    // fx
    vis.fx = vis.fx.filter(f => T - f.t0 < f.dur);
    for (const f of vis.fx) { const k = (T - f.t0) / f.dur; drawFx(g, f, k); }
    vis.pop = vis.pop.filter(q => T - q.t0 < 1100);
    for (const q of vis.pop) { const k = (T - q.t0) / 1100; g.globalAlpha = 1 - k * k; g.font = '700 34px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(q.text, q.x, q.y - k * 50); g.fillStyle = q.color; g.fillText(q.text, q.x, q.y - k * 50); g.globalAlpha = 1; }
    g.restore();
    // tirai pembuka (garis)
    if (vis.curtain > 0) { g.fillStyle = '#000'; const n = 10, hh = 540 / n; for (let i = 0; i < n; i++) { const w = 960 * vis.curtain; g.fillRect(i % 2 ? 960 - w : 0, i * hh, w, hh + 1); } }
  }
  function drawFx(g, f, k) {
    const { x, y } = f;
    if (f.type === 'slash') { const L = 90; g.lineCap = 'butt'; for (let i = 0; i < 3; i++) { g.strokeStyle = i === 0 ? f.color : 'rgba(180,240,255,.6)'; g.lineWidth = i === 0 ? 10 : 4; const o = (i - 1) * 16; g.beginPath(); g.moveTo(x - L + o, y - L - o * .3); g.lineTo(x - L + o + Math.min(1, k * 1.6) * 2 * L, y - L - o * .3 + Math.min(1, k * 1.6) * 2 * L); g.stroke(); } }
    else if (f.type === 'burst') { g.globalAlpha = 1 - k; for (let r = 0; r < 3; r++) { g.strokeStyle = r % 2 ? '#fff' : f.color; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 20 + k * (90 + r * 30), 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.fillStyle = f.color; g.fillRect(x + Math.cos(a) * k * 150 - 4, y + Math.sin(a) * k * 150 - 4, 8, 8); } g.globalAlpha = 1; }
    else if (f.type === 'hit') { g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, r = 20 + k * 60; g.fillStyle = f.color; g.fillRect(x + Math.cos(a) * r - 5, y + Math.sin(a) * r - 5, 10, 10); } g.globalAlpha = 1; }
    else if (f.type === 'dark') { g.globalAlpha = 1 - k * .5; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + k * 6, r = (1 - k) * 130; g.fillStyle = i % 2 ? '#8a2bd6' : '#ff4fd8'; g.fillRect(x + Math.cos(a) * r - 6, y + Math.sin(a) * r - 6, 12, 12); } g.globalAlpha = 1; }
    else if (f.type === 'heal') { g.globalAlpha = 1 - k; for (let i = 0; i < 8; i++) { const px = x + (i - 4) * 18, py = y + 40 - k * 100 - (i % 3) * 14; g.fillStyle = f.color; g.fillRect(px - 2, py - 8, 4, 16); g.fillRect(px - 8, py - 2, 16, 4); } g.globalAlpha = 1; }
  }

  // ---------- kuis ----------
  const Quiz = {
    ask(pool) {
      return new Promise(async res => {
        const bag = quizBag[pool] || (quizBag[pool] = []); if (!bag.length) quizBag[pool] = shuffle(QUIZ[pool].map((_, i) => i));
        const q = QUIZ[pool][quizBag[pool].pop()], opts = shuffle(q.o.map((t, i) => ({ t, ok: i === q.a })));
        $('qTag').textContent = 'TANYA BUDAYA  ·  jawaban benar = serangan dahsyat'; $('qText').textContent = q.q; $('quiz').classList.remove('hidden'); $('bPanel').style.visibility = 'hidden';
        const c = await choose(opts.map(o => ({ label: o.t })), { box: $('qOpts'), cls: 'opt', numbers: true, single: false });
        const btns = $('qOpts').children; opts.forEach((o, i) => { if (o.ok) btns[i].classList.add('ok'); else if (i === c) btns[i].classList.add('bad'); });
        await wait(1300); $('quiz').classList.add('hidden'); $('bPanel').style.visibility = ''; $('qOpts').innerHTML = '';
        if (!opts[c].ok) await msg('Jawaban yang benar: ' + opts.find(o => o.ok).t + '.', 700);
        res(opts[c].ok);
      });
    }
  };

  // ---------- alur utama ----------
  async function start(id, opts = {}) {
    const d = ENEMIES[id], st = pStats();
    e = Object.assign({}, d, { id, hpMax: d.hp, hp: d.hp, charged: false, turn: 0, p2: false });
    p = { name: S.name, hp: Math.min(S.hp, st.hpMax), hpMax: st.hpMax, atk: st.atk, def: st.def, shield: false, buff: 0, pp: {} };
    for (const k in B.moves) p.pp[k] = B.moves[k].pp;
    if (e.kind === 'mob') e.sprites = [0, 1, 2, 3].map(f => bake(g => Art.drawMob(g, e.sheet, f, 64, 4 * 29, 4), 128, 128));
    else e.sprites = [bake(g => Art.drawChar(g, e.sheet, 0, 0, 64, 45 * 4, 4), 128, 192)];
    p.sprite = bake(g => Art.drawChar(g, 'char.player', 3, 0, 64, 45 * 4, 4), 128, 192);
    vis = { fx: [], pop: [], e: { x: 0, a: 1, sink: 0, flash: 0 }, p: { x: 0, flash: 0 }, shake: 0, shakeT: 0, curtain: 1 };
    $('eName').textContent = e.name; $('eLv').textContent = 'Lv ' + e.level; $('bpName').textContent = p.name; $('bpLv').textContent = 'Lv ' + S.lvl;
    $('battle').classList.remove('hidden'); $('bPanel').style.visibility = ''; active = true; refresh(); idle('');
    Sound.music(e.boss ? 'boss' : 'battle');
    await anim(700, k => vis.curtain = 1 - k);
    await msg(e.boss ? e.name + ', ' + e.title + ', menantangmu!' : e.name + ' liar muncul!', 500);
    let result = null;
    while (!result) {
      const r = await playerTurn();
      if (r === 'run') { result = 'run'; break; }
      if (e.phase2 && !e.p2 && e.hp > 0 && e.hp / e.hpMax <= e.phase2.at) { e.p2 = true; shake(16, 600); Sound.play('lose'); await msg(e.phase2.msg, 900); }
      if (e.hp <= 0) { result = 'win'; break; }
      await enemyTurn();
      if (p.hp <= 0) { result = 'lose'; break; }
      if (p.buff > 0) p.buff--; refresh();
    }
    if (result === 'win') {
      Sound.play('win'); await anim(700, k => { vis.e.a = 1 - k; vis.e.sink = k * 40; });
      await msg(e.name + ' dikalahkan!', 500);
      if (!e.boss) {
        S.xp += e.xp; await msg(p.name + ' mendapat ' + e.xp + ' XP.', 400);
        while (S.xp >= B.xpNeed(S.lvl)) { S.xp -= B.xpNeed(S.lvl); S.lvl++; Sound.play('levelup'); const ns = pStats(); p.hp = Math.min(ns.hpMax, p.hp + (ns.hpMax - p.hpMax)); Object.assign(p, ns); refresh(); $('bpLv').textContent = 'Lv ' + S.lvl; await msg(p.name + ' naik ke Lv ' + S.lvl + '! HP, ATK, dan DEF bertambah.', 700); }
        for (const k in (e.drop || {})) if (Math.random() < e.drop[k]) { S.bag[k] = (S.bag[k] || 0) + 1; await msg('Menemukan ' + B.items[k].name + '!', 500); }
      }
    } else if (result === 'lose') { Sound.play('lose'); await anim(500, k => vis.p.x = -k * 30); await msg(p.name + ' kehabisan tenaga...', 700); }
    S.hp = Math.max(1, p.hp); if (result === 'lose') S.hp = 0;
    await anim(500, k => vis.curtain = k); $('battle').classList.add('hidden'); active = false; vis = null;
    return result;
  }
  return { start, draw, isActive: () => active };
})();
