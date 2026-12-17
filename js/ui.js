/* =====================================================================
   UI.JS — bubble chat, HUD, kartu pusaka, toast, fade, dan SUARA.
   Tampilan HTML-nya ada di index.html, gayanya di style.css.
   ===================================================================== */
const Sound = (() => {
  let ctx = null, muted = false, musicEl = null, curMusic = '';
  const ac = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; };
  function tone(f, d, type = 'square', vol = .04, slide = 0, delay = 0) {
    const c = ac(); if (!c || muted) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .03);
  }
  function noise(d, vol = .08, delay = 0) {
    const c = ac(); if (!c || muted) return; const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(c.destination); s.start(c.currentTime + delay);
  }
  const seq = (arr, type, d, vol, gap) => arr.forEach((f, i) => tone(f, d, type, vol, 0, i * gap));
  const fx = {
    blip: () => tone(380 + Math.random() * 90, .04, 'square', .022),
    select: () => tone(660, .05, 'square', .03),
    confirm: () => { tone(520, .06); tone(780, .08, 'square', .035, 0, .05); },
    step: () => noise(.04, .015),
    door: () => { tone(200, .15, 'square', .04, -80); noise(.1, .04); },
    hit: () => { noise(.18, .1); tone(170, .18, 'sawtooth', .06, -110); },
    slash: () => { noise(.22, .07); tone(950, .2, 'triangle', .04, -650); },
    magic: () => { seq([880, 1100, 1320, 1760], 'sine', .14, .05, .05); },
    heal: () => seq([523, 659, 784, 1046], 'sine', .14, .05, .07),
    ok: () => seq([660, 990], 'square', .1, .04, .08),
    bad: () => seq([220, 160], 'sawtooth', .16, .05, .1),
    win: () => seq([523, 659, 784, 1046, 1318], 'square', .2, .04, .11),
    lose: () => seq([392, 330, 262, 196], 'sawtooth', .28, .05, .2),
    item: () => seq([523, 659, 784, 1046, 784, 1046, 1318], 'square', .16, .04, .1),
    portal: () => { for (let i = 0; i < 14; i++) tone(180 + i * 55, .22, 'sine', .05, 420, i * .06); noise(.8, .05); },
    levelup: () => seq([392, 523, 659, 784, 1046], 'triangle', .16, .06, .09)
  };
  // ---------- BGM prosedural (kecapi · gong · ganrang) ----------
  // Tanpa file audio. Kalau CONFIG.music[nama] diisi path file, file itu yang dipakai.
  const PEL = [0, 1, 3, 7, 8], PENT = [0, 2, 4, 7, 9], MINP = [0, 3, 5, 7, 10];
  const SONGS = {
    // title: pelan, misterius, kecapi + drone + gong
    title: { bpm: 72, root: 50, sc: PEL, arp: [0, 2, 3, 2], arpVol: .05, drone: [0, 3], pad: 1, bass: [0, 3, 2, 0],
      lead: [4,,2,, 3,,1,2, 4,,5,, 4,3,2,, 7,,5,, 4,,3,2, 3,,1,, 0,,,],
      drum: ['g.......', '..k...k.', '..k...k.', '..k.h.kk'], leadVol: .07 },
    // island: jalan-jalan, hangat tapi tetap sendu
    island: { bpm: 88, root: 57, sc: PENT, arp: [0, 1, 2, 1], arpVol: .045, drone: [0, 3], pad: 0, bass: [0, 2, 3, 1],
      lead: [4,,5,4, 2,,3,, 4,,6,5, 4,,2,, 5,,6,7, 6,,4,, 3,,2,3, 0,,,],
      drum: ['k...h...', 'k...h.k.', 'k...h...', 'k.h.h.k.'], leadVol: .06 },
    // museum: sunyi, tetesan kecapi, drone rendah
    museum: { bpm: 60, root: 48, sc: PEL, arp: [0, 3, 1, 4], arpVol: .035, drone: [0, 3], pad: 1, bass: [0, 0, 1, 0],
      lead: [,,,, 5,,,, ,,,, 3,,2,, ,,,, 4,,,, ,,,, 1,,,],
      drum: ['g.......', '........', '....h...', '........'], leadVol: .055 },
    // battle: drum cepat, bass menekan
    battle: { bpm: 150, root: 52, sc: MINP, arp: [0, 2, 4, 2], arpVol: .04, drone: null, pad: 0, bass: [0, 0, 2, 1], bassVol: .08,
      lead: [5,,5,6, 7,,5,, 4,,4,5, 6,,4,, 5,,5,6, 7,8,9,7, 6,,4,5, 4,,,],
      drum: ['k.s.k.sk', 'k.s.k.s.', 'k.sks.k.', 'kksks.sk'], leadVol: .065 },
    // boss: lebih gelap, lebih cepat, tritone/semitone pelog
    boss: { bpm: 164, root: 47, sc: PEL, arp: [0, 1, 0, 2], arpVol: .045, drone: [0, 1], pad: 1, bass: [0, 1, 0, 3], bassVol: .09,
      lead: [5,6,5,4, 5,,3,, 4,5,4,3, 2,,1,, 5,6,7,6, 5,,8,7, 6,5,4,3, 4,,,],
      drum: ['kksksksk', 'k.sksksk', 'kksk.sks', 'kkskskkk'], leadVol: .07 },
    // ending: hangat, lega
    ending: { bpm: 66, root: 55, sc: PENT, arp: [0, 1, 2, 3], arpVol: .05, drone: [0, 3], pad: 1, bass: [0, 3, 1, 0],
      lead: [4,,6,, 7,,6,4, 5,,4,, 2,,,, 4,,6,, 8,,7,6, 5,,4,2, 0,,,],
      drum: ['g.......', '........', '..h.....', '........'], leadVol: .07 }
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const note = (sg, d) => { const n = sg.sc.length, o = Math.floor(d / n), i = ((d % n) + n) % n; return sg.root + sg.sc[i] + 12 * o; };
  let bus = null, song = null, nextT = 0, step = 0, timer = null, songId = 0;
  function busNode() {
    const c = ac(); if (!c) return null; if (bus) return bus;
    const out = c.createGain(), dly = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter();
    out.gain.value = muted ? 0 : 1; dly.delayTime.value = .31; fb.gain.value = .36; wet.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2400;
    out.connect(c.destination); out.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(wet); wet.connect(c.destination);
    return bus = { out };
  }
  function pluck(c, dest, f, t, d, vol) {         // kecapi
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 2.003; lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05);
  }
  function drone(c, dest, f, t, d, vol) {
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006; lp.type = 'lowpass'; lp.frequency.value = 520;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * .35); g.gain.linearRampToValueAtTime(.0001, t + d);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05);
  }
  function gong(c, dest, t, vol) {
    [[98, 1], [147.5, .5], [203, .3], [271, .2]].forEach(([f, v]) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.01, t); o.frequency.exponentialRampToValueAtTime(f, t + 1);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 3.2); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 3.3);
    });
  }
  function drum(c, dest, kind, t, vol) {           // ganrang: k = tabuh dalam, s = pukulan tepi, h = tik
    if (kind === 'k') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + .16); g.gain.setValueAtTime(vol * 1.6, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(dest); o.start(t); o.stop(t + .25); return; }
    const n = Math.floor(c.sampleRate * (kind === 's' ? .09 : .03)), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), g = c.createGain(), hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = kind === 's' ? 1800 : 6000; s.buffer = b; g.gain.value = vol * (kind === 's' ? 1.2 : .5); s.connect(hp); hp.connect(g); g.connect(dest); s.start(t);
  }
  function playStep(sg, st, t) {
    const c = ac(), dest = bus.out, sd = 60 / sg.bpm / 2, bar = Math.floor(st / 8) % 4, k = st % 8;
    const lead = sg.lead[st % 32]; if (lead !== undefined && lead !== null) pluck(c, dest, hz(note(sg, lead) + 12), t, sd * 3.2, sg.leadVol);
    if (sg.arp && (k % 1 === 0)) pluck(c, dest, hz(note(sg, sg.bass[bar] + sg.arp[k % 4] + 5)), t, sd * 2, sg.arpVol);
    if (k === 0 || (k === 4 && sg.bpm > 120)) pluck(c, dest, hz(note(sg, sg.bass[bar] - 5)), t, sd * 4, sg.bassVol || .09);
    if (k === 0 && sg.drone && bar % 2 === 0) sg.drone.forEach(d => drone(c, dest, hz(note(sg, d - 5) - 12), t, sd * 16, sg.pad ? .05 : .03));
    const dr = sg.drum[bar][k]; if (dr === 'g') gong(c, dest, t, .09); else if (dr && dr !== '.') drum(c, dest, dr, t, .07);
  }
  function tick() {
    const c = ac(); if (!c || !song || !bus) return; const sd = 60 / song.bpm / 2;
    if (nextT < c.currentTime) nextT = c.currentTime + .05;
    while (nextT < c.currentTime + .7) { playStep(song, step, nextT); nextT += sd; step = (step + 1) % 32; }
  }
  function stopSynth(fade = .5) {
    clearInterval(timer); timer = null; song = null;
    if (bus && ctx) { const old = bus; bus = null; old.out.gain.cancelScheduledValues(ctx.currentTime); old.out.gain.setValueAtTime(old.out.gain.value, ctx.currentTime); old.out.gain.linearRampToValueAtTime(0, ctx.currentTime + fade); setTimeout(() => { try { old.out.disconnect(); } catch (e) { } }, fade * 1000 + 3500); }
  }
  function music(name) {
    if (name === curMusic) return; curMusic = name; const src = CONFIG.music && CONFIG.music[name];
    if (musicEl) { musicEl.pause(); musicEl = null; } stopSynth(.6);
    if (src) { if (!muted) { musicEl = new Audio(src); musicEl.loop = true; musicEl.volume = .5; musicEl.play().catch(() => { }); } return; }
    if (!SONGS[name]) return; const my = ++songId;
    const go = () => { if (my !== songId || !ac()) return; if (!busNode()) return; const c = ac(); bus.out.gain.setValueAtTime(0, c.currentTime); bus.out.gain.linearRampToValueAtTime(muted ? 0 : 1, c.currentTime + 1.2); song = SONGS[name]; step = 0; nextT = c.currentTime + .15; timer = setInterval(tick, 100); tick(); };
    setTimeout(go, bus || !ctx ? 0 : 0);
  }
  function toggle() {
    muted = !muted; if (musicEl) muted ? musicEl.pause() : musicEl.play().catch(() => { });
    if (bus && ctx) { bus.out.gain.cancelScheduledValues(ctx.currentTime); bus.out.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .08); }
    return muted;
  }
  // browser memblokir audio sebelum ada interaksi → mulai musik pada interaksi pertama
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { ac(); if (curMusic && !song && !musicEl && !(CONFIG.music && CONFIG.music[curMusic])) { const n = curMusic; curMusic = ''; music(n); } }, { capture: true }));
  return { play: n => fx[n] && fx[n](), music, toggle, unlock: ac };
})();

const UI = (() => {
  const $ = id => document.getElementById(id);
  let active = false, typing = false, fullText = '', timer = null, resolveLine = null, curSpeaker = null;

  // ---------- skala stage ----------
  function fit() { const s = Math.min(innerWidth / CONFIG.view.w, innerHeight / CONFIG.view.h); $('stage').style.setProperty('--s', s); }
  addEventListener('resize', fit); fit();

  // ---------- HUD ----------
  function hud() {
    $('pName').textContent = S.name; $('pLv').textContent = 'Lv ' + S.lvl;
    const mx = Game.maxHp(), hp = Math.max(0, Math.round(S.hp));
    $('hpFill').style.width = (hp / mx * 100) + '%'; $('hpTxt').textContent = hp + '/' + mx;
    $('xpFill').style.width = Math.min(100, S.xp / CONFIG.battle.xpNeed(S.lvl) * 100) + '%';
    $('objective').textContent = OBJECTIVES[S.stage] || '';
    for (const k of ['badik', 'saloka', 'ponto']) { const sl = $('slot-' + k); sl.classList.toggle('on', !!S.items[k]); if (!sl.firstChild) { const im = new Image(); im.src = iconURL(k); sl.appendChild(im); } }
  }
  function iconURL(k) { const src = Art.get(ITEMS[k].icon), [c, g] = Art.mk(64, 64); g.drawImage(src, 0, 0, 64, 64); return c.toDataURL(); }
  function showHUD(on) { $('hud').classList.toggle('hidden', !on); }
  function mapName(name) { const el = $('mapName'); el.textContent = name; el.style.opacity = 1; clearTimeout(mapName.t); mapName.t = setTimeout(() => el.style.opacity = 0, 2400); }
  function prompt(t) { const el = $('prompt'); if (!t) { el.classList.add('hidden'); return; } el.textContent = '[E] ' + t; el.classList.remove('hidden'); }
  function toast(t, ms = 2000) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function fade(to, ms = 500) { const el = $('fade'); el.style.transition = 'opacity ' + ms + 'ms'; el.style.opacity = to; await wait(ms + 30); }
  function flash(ms = 300) { const el = $('flash'); el.style.transition = 'none'; el.style.opacity = .9; requestAnimationFrame(() => { el.style.transition = 'opacity ' + ms + 'ms'; el.style.opacity = 0; }); }

  // ---------- BUBBLE ----------
  // speaker: { name, anchor:()=>({x,y}) }  |  null (narator)
  function showLine(speaker, text) {
    return new Promise(res => {
      const b = $('bubble'); curSpeaker = speaker; resolveLine = res; active = true; fullText = text;
      b.classList.remove('hidden'); b.classList.toggle('narr', !speaker);
      $('bName').style.display = speaker && speaker.name ? '' : 'none'; $('bName').textContent = speaker ? speaker.name : '';
      $('bText').textContent = ''; $('bChoices').innerHTML = ''; $('bMore').style.visibility = 'hidden';
      let i = 0; typing = true; clearInterval(timer);
      timer = setInterval(() => { i++; $('bText').textContent = text.slice(0, i); if (i % 2 === 0) Sound.play('blip'); if (i >= text.length) finishTyping(); }, 24);
      position();
    });
  }
  function finishTyping() { clearInterval(timer); typing = false; $('bText').textContent = fullText; $('bMore').style.visibility = 'visible'; }
  function advance() {
    if (!active) return false;
    if (typing) { finishTyping(); return true; }
    const r = resolveLine; resolveLine = null; if (r) r(); return true;
  }
  function position() {
    if (!active) return; const b = $('bubble');
    if (!curSpeaker) { b.classList.remove('below'); b.style.left = '480px'; b.style.top = '508px'; b.style.setProperty('--tx', '50%'); return; }
    const a = curSpeaker.anchor(); if (!a) return;
    const w = b.offsetWidth, h = b.offsetHeight; let cx = Math.max(w / 2 + 10, Math.min(960 - w / 2 - 10, a.x));
    const below = a.y - h < 24; b.classList.toggle('below', below);
    b.style.left = cx + 'px'; b.style.top = (below ? a.y + 70 : a.y) + 'px';
    b.style.setProperty('--tx', Math.max(14, Math.min(86, (a.x - (cx - w / 2)) / w * 100)) + '%');
  }
  async function say(def, lines, map = {}) {
    if (typeof lines === 'string') lines = [lines];
    for (const raw of lines) {
      if (raw && raw.do) { await raw.do(); continue; }
      const o = typeof raw === 'string' ? { t: raw } : raw;
      let sp = def; if (o.w === 'n') sp = null; else if (o.w && map[o.w]) sp = map[o.w];
      await showLine(sp, o.t.replace(/\{name\}/g, S.name));
    }
    active = false; $('bubble').classList.add('hidden');
  }
  $('bubble').addEventListener('pointerdown', e => { e.stopPropagation(); Sound.unlock(); advance(); });

  // ---------- KARTU PUSAKA ----------
  function lore(key) {
    return new Promise(res => {
      const it = ITEMS[key]; let i = 0; const L = $('lore');
      $('loreIcon').src = iconURL(key); $('loreName').textContent = it.name; $('loreSub').textContent = it.sub; $('loreElem').textContent = it.elem;
      const render = () => { $('loreHead').textContent = it.lore[i][0]; $('loreBody').textContent = it.lore[i][1]; $('lorePg').textContent = (i + 1) + ' / ' + it.lore.length; $('loreNext').textContent = i === it.lore.length - 1 ? 'Tutup ✓' : 'Lanjut ▶'; };
      render(); L.classList.remove('hidden');
      const next = () => { Sound.play('select'); if (i < it.lore.length - 1) { i++; render(); } else { L.classList.add('hidden'); $('loreNext').onclick = null; removeEventListener('keydown', key2); res(); } };
      const key2 = e => { if (['e', 'E', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); } };
      $('loreNext').onclick = next; addEventListener('keydown', key2);
    });
  }

  return { hud, showHUD, mapName, prompt, toast, fade, flash, say, advance, position, lore, wait, isTalking: () => active, iconURL };
})();
