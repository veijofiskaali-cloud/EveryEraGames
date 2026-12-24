'use strict';
/* The world: loading pictures, moving, helping, drawing. */
(function () {
  const LH = window.LH, W = LH.WORLD, SP = LH.SPRITES, nav = LH.nav, T = LH.state, au = LH.audio, VIEW = 700;
  const G = LH.game = { s: null, mode: 'title', t: 0, view: { x: 0, y: 0, w: 933, h: VIEW, k: 1 }, arrow: null, focus: null, parts: [], speed: 1, frames: 0 };
  const LOW = (function () { const m = /OS (\d+)_/.exec(navigator.userAgent); return !!(m && /iPad|iPhone|iPod/.test(navigator.userAgent) && +m[1] <= 12) || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2); })(); /* old iPads (iOS 12): 1 GB RAM, draw at 1x */
  let cv = null, c = null; const img = {}, ui = {}, chunks = {}; let chunkN = 0;
  const p = G.p = { x: 0, y: 0, dir: 'd', flip: false, walk: 0, moving: false, z: 0, vz: 0, mode: 'walk', yay: 0, fix: 0, path: null, goal: null, trail: [] };
  let fol = null, field = null, fkey = '', fver = -1, tapField = null, objs = [], home = {}, npc = {}, coins = {}, hop = {}, regrow = {}, denyT = 0, region = 'village', dark = 0, arrowBig = 0, saveT = 0, hintT = 0, target = null, saidKey = '', bubbleT = null, shakeT = {}, par = null, ripT = 0, pops = [], work = null, cover = 0, ghost = 0, noShade = false;
  G.debug = function () { return { fol: fol, target: target, region: region, chunkN: chunkN, npc: npc, par: par, dark: dark, chunks: chunks }; };

  /* ---------- pictures ---------- */
  const pic = function (src) { return new Promise(function (ok, no) { const i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(src)); }; i.src = src; }); };
  const UI = ['bubble', 'arrow', 'map.jpg', 'hammer', 'coin', 'star', 'coins', 'lock', 'gift', 'heart', 'tools', 'ok', 'paw', 'adult', 'boots', 'kit', 'lantern', 'tractor_i', 'boat_i', 'basket'];
  G.load = function (progress) {
    let n = 0; const list = LH.ATLASES.map(function (a) { return ['img', a, 'img/' + a + '.png']; }).concat([['img', 'dark', 'img/dark.png'], ['img', 'fog', 'img/fog.png'], ['img', 'shade', 'img/shade.png']], UI.map(function (u) { return ['ui', u, 'ui/' + (u.indexOf('.') > 0 ? u : u + '.png')]; }));
    return Promise.all(list.map(function (l) { return pic(l[2]).then(function (i) { (l[0] === 'img' ? img : ui)[l[1]] = i; n++; if (progress) progress(n / list.length); }); }));
  };
  const upPic = { boots: 'boots', kit: 'kit', lantern: 'lantern', tractor: 'tractor_i', boat: 'boat_i', basket: 'basket' };

  /* static things sorted into buckets of one map tile */
  const B = {}; const key = function (x, y) { return Math.floor(x / 384) + '_' + Math.floor(y / 384); };
  const GROUND = { jetty: 1, lily: 1 };
  W.props.forEach(function (q) { const o = { n: q[0], x: q[1], y: q[2], g: GROUND[q[0]], big: SP[q[0]][6] > 150 }; (B[key(o.x, o.y)] || (B[key(o.x, o.y)] = [])).push(o); });

  G.resize = function () {
    const w = window.innerWidth, h = window.innerHeight, d = Math.min(window.devicePixelRatio || 1, 1536 / Math.max(w, h), LOW ? 1 : 2); const cw = Math.round(w * Math.max(1, d)), chh = Math.round(h * Math.max(1, d));
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; } cv.style.width = w + 'px'; cv.style.height = h + 'px';
    const v = G.view; v.h = VIEW; v.w = VIEW * w / h; if (v.w < 820) { v.w = 820; v.h = 820 * h / w; } v.k = cw / v.w; v.css = w / v.w; follow(1);
  };
  G.init = function (canvas) { cv = canvas; c = cv.getContext('2d', { alpha: false }); };

  /* ---------- start and places ---------- */
  G.begin = function (s) {
    G.s = s; au.music = s.music; au.sound = s.sound; T.autoGates(s, LH.full()); nav.version = 0; nav.refresh(s, LH.full());
    const q = nav.nearest(s.pos[0], s.pos[1]); p.x = q[0]; p.y = q[1]; p.trail = []; p.path = null; fol = null; fkey = ''; G.parts = []; pops = []; par = null; work = null; region = nav.region(p.x, p.y); region0 = '';
    for (const k in LH.PEOPLE) npc[k] = { id: k, x: W.people[k][0], y: W.people[k][1], yay: 0, t: Math.random() * 9 };
    coins = {}; W.coins.forEach(function (q2, i) { coins[i] = 0; }); homes();
    const j = T.cur(s); if (j && j.type === 'rescue' && s.active.step === 'bring') fol = { a: j.animal, x: p.x - 40, y: p.y + 4, z: 0, walk: 0, flip: false };
    follow(1); G.refresh();
  };
  let region0 = '';
  /* rescued animals live in a small half circle by their friend */
  function homes() {
    home = {}; const cnt = {}; LH.JOBS.forEach(function (j) { if (!j.animal) return; const n = cnt[j.who] = (cnt[j.who] || 0) + 1, a = W.people[j.who]; const O = [[78, 34], [-82, 38], [10, 84], [120, 84], [-120, 90]][n - 1]; const q = nav.nearest(a[0] + O[0], a[1] + O[1]); home[j.animal] = { x: q[0], y: q[1], t: n * 3 }; });
  }
  G.refresh = function () { nav.refresh(G.s, LH.full()); fkey = ''; saidKey = ''; if (LH.ui) LH.ui.hud(); };
  G.save = function () { if (G.s && G.mode !== 'title') { G.s.pos = [Math.round(p.x), Math.round(p.y)]; T.save(G.s); } };
  G.goHome = function () { p.x = W.start[0]; p.y = W.start[1]; p.path = null; p.trail = []; if (fol) { fol.x = p.x - 50; fol.y = p.y; } follow(1); G.save(); fkey = ''; };
  function follow(k) { const v = G.view, tx = p.x - v.w / 2, ty = p.y - 46 - v.h / 2; let x = v.x + (tx - v.x) * k, y = v.y + (ty - v.y) * k; v.x = Math.max(0, Math.min(W.w - v.w, x)); v.y = Math.max(0, Math.min(W.h - v.h, y)); }

  /* ---------- the present goal ---------- */
  function goal() {
    const s = G.s, n = T.next(s, LH.full()); let x = 0, y = 0;
    if (n.kind === 'person') { x = W.people[n.id][0]; y = W.people[n.id][1]; }
    else if (n.kind === 'shop') { x = W.shop[0]; y = W.shop[1]; }
    else if (n.kind === 'tools') { x = W.tools[n.id][0]; y = W.tools[n.id][1]; }
    else if (n.kind === 'thing') { x = W.things[n.id][0]; y = W.things[n.id][1]; }
    else if (n.kind === 'hide') { x = W.hide[n.id][0]; y = W.hide[n.id][1]; }
    else if (n.kind === 'gate') { x = W.gates[n.id][0] + (n.id === 'river' ? -250 : 0); y = W.gates[n.id][1] + (n.id === 'farm' ? 95 : 0); }
    else if (n.kind === 'parade') { x = 3000; y = 2380; }
    else if (n.kind === 'spot') { let bd = 1e9, bi = -1; T.spotsFor(s).forEach(function (i) { const q = W.spots[i], d = Math.hypot(q[2] - p.x, q[3] - p.y) - (target && target.spot === i ? 60 : 0); if (d < bd) { bd = d; bi = i; } }); if (bi < 0) { s.active.picked = []; return goal(); } n.spot = bi; x = W.spots[bi][2]; y = W.spots[bi][3]; }
    n.x = x; n.y = y; return n;
  }
  function guide(dt) {
    target = goal(); const k = target.kind + target.id + (target.spot === undefined ? '' : target.spot);
    if (k !== fkey || fver !== nav.version) { fkey = k; fver = nav.version; field = nav.field(target.x, target.y, field); }
    const d = Math.hypot(target.x - p.x, target.y - p.y); arrowBig = Math.max(0, arrowBig - dt); const f = G.focus; if (work || d < 20 || (f && Math.hypot(f.x - target.x, f.y - target.y) < 60)) { G.arrow = null; return; }   // the way is shown until the button does the right thing
    const a = nav.ahead(field, p.x, p.y, 7) || [target.x, target.y]; let dx = a[0] - p.x, dy = a[1] - p.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (!G.arrow) G.arrow = { dx: dx, dy: dy, x: dx, y: dy }; const r = Math.min(1, dt * 9); G.arrow.x = dx; G.arrow.y = dy; G.arrow.dx += (dx - G.arrow.dx) * r; G.arrow.dy += (dy - G.arrow.dy) * r;
  }
  /* what the narrator says when the next thing changes */
  G.hint = function (now) {
    const s = G.s, n = goal(), j = T.cur(s); let k = '';
    if (n.kind === 'spot') k = 'get_' + n.id; else if (n.kind === 'hide') k = 'find_' + n.id; else if (n.kind === 'tools') k = 'n_toolbox'; else if (n.kind === 'thing') k = 'n_hammer'; else if (n.kind === 'shop') k = 'n_canbuy'; else if (n.kind === 'person') k = j ? (j.type === 'rescue' ? 'n_follow' : j.type === 'collect' ? 'n_all' : 'n_bring') : 'n_arrow'; else if (n.kind === 'gate') k = 'gate_' + n.id;
    if (now || k !== saidKey) { saidKey = k; if (k && G.mode === 'play') au.say(k); }
  };

  /* ---------- particles ---------- */
  G.burst = function (x, y, names, n, o) { o = o || {}; for (let i = 0; i < n && G.parts.length < (LOW ? 70 : 160); i++) { const a = Math.random() * 6.28, v = (o.v || 130) * (.4 + Math.random() * .8); G.parts.push({ n: names[i % names.length], x: x + (Math.random() - .5) * (o.w || 20), y: y + (Math.random() - .5) * (o.h || 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - (o.up === undefined ? 120 : o.up), g: o.g === undefined ? 260 : o.g, l: 0, m: (o.m || .9) * (.7 + Math.random() * .6), s: (o.s || .7) * (.7 + Math.random() * .6), r: (Math.random() - .5) * (o.r || 3), a: Math.random() * (o.r ? 6 : .6) - .3 }); } };
  const CONF = ['fx_pink', 'fx_blue', 'fx_yellow', 'fx_star'];
  G.confetti = function (x, y, n) { G.burst(x, y, CONF, n || 34, { v: 300, up: 260, g: 330, m: 1.8, r: 9, s: .55, w: 60 }); };
  G.pop = function (sprite, x0, y0, x1, y1, d, done, scale) { pops.push({ n: sprite, x0: x0, y0: y0, x1: x1, y1: y1, d: d, t: 0, f: done, s: scale || 1 }); };

  /* ---------- helping ---------- */
  function list() {                              // everything one can use, with the goal first
    const s = G.s, L = [], j = T.cur(s), st = s.active ? s.active.step : ''; const add = function (kind, id, x, y, icon, pri, r) { const d = Math.hypot(x - p.x, (y - p.y) * 1.1); if (d < (r || 105)) L.push({ kind: kind, id: id, x: x, y: y, icon: icon, d: d - (pri || 0) }); };
    if (work) return [];
    if (j) {
      if (st === 'get') T.spotsFor(s).forEach(function (i) { const q = W.spots[i]; add('spot', i, q[2], q[3], 'it:' + LH.ITEMS[j.item].i, 200, 118); });
      if (st === 'find') { const h = W.hide[j.animal]; add('feed', j.animal, h[0], h[1], 'it:' + LH.ITEMS[j.item].i, 200, 125); }
      if (st === 'tools') { const q = W.tools[target && target.kind === 'tools' ? target.id : j.region]; add('tools', '', q[0], q[1], 'tools', 200, 118); }
      if (st === 'fix') { const q = W.things[j.thing]; add('fix', j.thing, q[0], q[1], 'hammer', 200, j.thing === 'lighthouse' ? 135 : 118); }
      if (st === 'bring') { const w = j.to || j.who, q = W.people[w]; add('give', w, q[0], q[1], j.type === 'rescue' ? 'heart' : 'it:' + LH.ITEMS[j.item].i, 200, 125); }
      if (st === 'get' && j.type === 'rescue') { const h = W.hide[j.animal]; add('hungry', j.animal, h[0], h[1], 'paw', 0); }
    }
    ['river', 'farm'].forEach(function (g) { if (s.gates[g]) return; const q = W.gates[g], d = LH.GATES[g]; const has = s.up[d.need] && LH.full(); if (has) add('gate', g, q[0] + (g === 'river' ? (p.x < q[0] ? -230 : 230) : 0), q[1] + (g === 'farm' ? (p.y > q[1] ? 40 : -60) : 0), g === 'river' ? 'hammer' : 'tractor_i', 150, 135); });
    if (!LH.full()) for (const g in LH.GATES) { const q = W.gates[g]; add('locked', g, q[0] + (g === 'river' ? -230 : g === 'meadow' ? 90 : 0), q[1] + (g === 'forest' ? 60 : g === 'islands' ? -60 : 0), 'adult', -20, 125); }
    add('shop', '', W.shop[0], W.shop[1], 'coins', target && target.kind === 'shop' ? 220 : -8, 100);
    if (target && target.kind === 'parade') add('parade', '', target.x, target.y, 'star', 200, 130);
    for (const k in npc) { const o = !j && T.offer(s, k); add('talk', k, npc[k].x, npc[k].y, 'talk', o ? (target && target.kind === 'person' && target.id === k ? 200 : 60) : 0, o ? 118 : 0); }
    for (const a in home) if (T.rescued(s, a)) add('pet', a, home[a].x, home[a].y, 'heart', -25, 80);
    L.sort(function (a, b) { return a.d - b.d; }); return L;
  }
  const face = function (x) { if (Math.abs(x - p.x) > 12) { p.flip = x < p.x; p.dir = 'r'; } };
  G.act = function () {
    if (G.mode !== 'play' || work) return; const f = G.focus; p.path = null;
    if (!f) { au.fx('tap'); G.hop(); if (!au.talking()) G.hint(true); return; }
    const s = G.s, j = T.cur(s); face(f.x);
    if (f.kind === 'spot') {
      const q = W.spots[f.id]; T.pick(s, f.id); au.fx(q[0] === 'apple' || q[0] === 'berries' ? 'shake' : 'pop'); shakeT[f.id] = .5; regrow[f.id] = 999; G.burst(q[2], q[3] - 30, ['fx_spark', 'fx_leaf'], 5, { s: .5 });
      G.pop('it' + LH.ITEMS[j.item].i, q[2], q[3] - (q[1] === 'appletree' ? 120 : 40), p, null, .5, function () { au.fx('pick'); if (LH.ui) LH.ui.hud(); G.hint(); }); G.save();
    } else if (f.kind === 'feed') {
      const h = W.hide[j.animal]; work = { t: 0, d: 1.5, x: h[0] }; G.pop('it' + LH.ITEMS[j.item].i, p.x, p.y - 60, h[0], h[1] - 30, .45, function () { au.fx('munch'); G.burst(h[0], h[1] - 50, ['fx_heart'], 8, { g: -30, up: 60, m: 1.3 }); });
      work.f = function () { T.advance(s); fol = { a: j.animal, x: h[0], y: h[1], z: 0, walk: 0, flip: p.x < h[0] }; fol.vz = 230; au.fx(j.animal); G.save(); G.refresh(); G.hint(); };
    } else if (f.kind === 'tools') { au.fx('pick'); G.pop('toolbox', f.x, f.y - 30, p, null, .45, function () { if (LH.ui) LH.ui.hud(); G.hint(); }, .8); T.advance(s); G.save(); G.refresh(); saidKey = ''; }
    else if (f.kind === 'fix') {
      p.fix = .34; au.fx('hammer', 1, .92 + s.active.hits * .06); shakeT[f.id] = .3; s.active.hits++; G.burst(f.x, f.y - 50, ['fx_star', 'fx_dust'], 5, { s: .55 });
      if (s.active.hits >= 4) { work = { t: 0, d: .4, x: f.x, f: function () { finish(f.id); } }; }
    } else if (f.kind === 'give') finish();
    else if (f.kind === 'gate') {
      if (f.id === 'river') { p.fix = .34; au.fx('hammer'); G.gateHits = (G.gateHits || 0) + 1; shakeT.river = .3; G.burst(W.gates.river[0] - 120, 2230, ['fx_dust', 'fx_star'], 5, { s: .6 }); if (G.gateHits < 4) return; G.gateHits = 0; }
      else { au.fx('tractor'); G.burst(W.gates.farm[0], W.gates.farm[1], ['fx_dust', 'fx_leaf'], 14, { s: .9, w: 160 }); if (!s.tractorOn) { s.tractorOn = true; } }
      s.gates[f.id] = 1; s.stars++; p.yay = 1.3; au.fx('yay'); G.confetti(f.x, f.y - 60); au.say(f.id === 'river' ? 'n_bridge' : 'n_logs', true); G.save(); G.refresh();
    } else if (f.kind === 'shop') { if (LH.ui) LH.ui.shop(); }
    else if (f.kind === 'locked') { au.say('n_gate', true); if (LH.ui) LH.ui.parents(); }
    else if (f.kind === 'pet') { au.fx(f.id); home[f.id].hop = .5; G.burst(f.x, f.y - 50, ['fx_heart'], 5, { g: -30, up: 60 }); }
    else if (f.kind === 'hungry') { au.fx(f.id); saidKey = ''; bubbleT = { x: f.x, y: f.y - 70, k: 'it' + LH.ITEMS[j.item].i, t: 2.5 }; au.say('get_' + j.item, true); }
    else if (f.kind === 'parade') G.parade();
    else if (f.kind === 'talk') talk(f.id);
  };
  function talk(who) {
    const s = G.s, j = T.cur(s), o = !j && T.offer(s, who); npc[who].t = 0;
    if (o) { T.start(s, o); au.fx('ask'); if (o.bonus) { au.say('bon_' + who, true); } else au.say('ask_' + o.id, true); npc[who].ask = 4; G.save(); G.refresh(); if (o.type !== 'deliver' || o.bonus) G.hint(); else saidKey = 'n_bring'; if (o.type === 'deliver') G.pop('it' + LH.ITEMS[o.item].i, npc[who].x, npc[who].y - 90, p, null, .7, function () { au.fx('pick'); }); return; }
    if (who === 'mina') { if (LH.ui) LH.ui.shop(); return; }
    npc[who].hop = .5; au.fx('bubble'); G.burst(npc[who].x, npc[who].y - 130, ['fx_heart'], 3, { g: -30, up: 50 });
    if (!au.talking()) { if (j && j.who === who && !j.bonus) au.say('ask_' + j.id, true); else au.say('hel_' + who, true); }
  }
  function finish(thing) {
    const s = G.s, j = T.finish(s), w = j.to || j.who, q = W.people[j.who], n = npc[w]; n.yay = 3.2; if (thing) npc[j.who].yay = 3.2; p.yay = 1.5; au.fx('yay'); const a = W.people[w];
    G.confetti(thing ? W.things[thing][0] : a[0], (thing ? W.things[thing][1] : a[1]) - 90); if (fol) { const h = home[fol.a]; h.fx = fol.x; h.fy = fol.y; h.k = 0; h.hop = .5; au.fx(fol.a, .8); fol = null; }
    if (j.type !== 'rescue' && !thing) G.pop('it' + LH.ITEMS[j.item].i, p.x, p.y - 60, a[0], a[1] - 60, .4);
    au.say(thing && Math.hypot(q[0] - p.x, q[1] - p.y) > 700 ? 'n_fixed' : 'thx_' + (thing ? j.who : w), true); W.spots.forEach(function (_, i) { if (regrow[i]) regrow[i] = 2 + Math.random() * 2; });
    s.coins += j.coins; if (LH.ui) LH.ui.reward(j.coins, !j.bonus); G.save(); G.refresh();
    if (!s.freeEnd && !LH.full() && T.freeDone(s)) { s.freeEnd = true; au.say('n_freeend'); setTimeout(function () { G.confetti(p.x, p.y - 100, 60); }, 1400); }
    if (T.allDone(s) && !s.parade) au.say('n_parade'); else saidKey = '-';
    setTimeout(function () { if (G.mode === 'play' && !T.cur(s) && s === G.s) G.hint(); }, 3600);
  }
  G.hop = function () { if (p.z === 0 && p.mode !== 'boat') { p.vz = 330; au.fx('hop'); } else if (p.mode === 'boat') au.fx('splash', .5); if (fol && !fol.z) fol.vz = 260; };
  G.whistle = function () {
    au.fx('whistle'); arrowBig = 2.4; if (fol) { fol.vz = 280; const a = fol.a; setTimeout(function () { au.fx(a); }, 450); }
    G.burst(p.x + (p.flip ? -20 : 20), p.y - 90, ['fx_note'], 3, { g: -40, up: 40, m: 1.2 }); if (target) { G.burst(target.x, target.y - 60, ['fx_spark', 'fx_star'], 12, { v: 170, m: 1.5 }); if (target.kind === 'hide') { const id = target.id; setTimeout(function () { au.fx(id, .7); hop[id] = .5; }, 700); } }
    for (const a in home) if (T.rescued(G.s, a) && Math.hypot(home[a].x - p.x, home[a].y - p.y) < 420) home[a].hop = .5 + Math.random() * .3;
  };
  G.tractor = function () { const s = G.s; if (!s.up.tractor || p.mode === 'boat') return; s.tractorOn = !s.tractorOn; au.fx(s.tractorOn ? 'tractor' : 'pop'); G.burst(p.x, p.y - 20, ['fx_dust'], 8, { s: .8 }); if (LH.ui) LH.ui.hud(); };
  /* tap on the ground or on something: walk there, then use it */
  G.tap = function (sx, sy) {
    if (G.mode !== 'play') { if (G.mode === 'parade') G.confetti(G.view.x + sx / G.view.css, G.view.y + sy / G.view.css, 16); return; }
    const v = G.view, x = v.x + sx / v.css, y = v.y + sy / v.css; let best = null, bd = 90; const s = G.s, j = T.cur(s), see = function (a, b, h) { const d = Math.hypot(a - x, (b - h / 2) - y); if (d < bd) { bd = d; best = [a, b]; } };
    for (const k in npc) see(npc[k].x, npc[k].y, 120); if (target) see(target.x, target.y, 70); see(W.shop[0], W.shop[1], 130); for (const a in home) if (T.rescued(s, a)) see(home[a].x, home[a].y, 60); if (j && s.active.step === 'get') T.spotsFor(s).forEach(function (i) { see(W.spots[i][2], W.spots[i][3], W.spots[i][1] === 'appletree' ? 160 : 50); });
    const g = best || [x, y]; tapField = nav.field(g[0], g[1], tapField); if (nav.dist(tapField, p.x, p.y) >= nav.FAR) { au.fx('tap'); return; }
    p.path = { x: g[0], y: g[1], use: !!best, t: 0 }; au.fx('tap', .6); G.burst(g[0], g[1], ['fx_spark'], 1, { v: 0, up: 0, g: 0, m: .5, s: 1, r: 0 });
  };

  /* ---------- one step of time ---------- */
  G.update = function (dt) {
    G.t += dt; const s = G.s; if (G.mode === 'parade') { parade(dt); effects(dt); return; } if (!s || G.mode !== 'play') return;
    let v = work || (LH.ui && LH.ui.busy()) ? [0, 0] : LH.input.vec(); if (v[0] || v[1]) p.path = null;
    else if (p.path && !work) { const q = p.path, d = Math.hypot(q.x - p.x, q.y - p.y); q.t += dt; const a = nav.ahead(tapField, p.x, p.y, 7); if (!a || d < 26 || q.t > 25 || (q.use && G.focus && Math.hypot(G.focus.x - q.x, G.focus.y - q.y) < 60)) { const u = q.use; p.path = null; if (u && G.focus) G.act(); } else { const l = Math.hypot(a[0] - p.x, a[1] - p.y) || 1; v = [(a[0] - p.x) / l, (a[1] - p.y) / l]; } }
    if (work) { work.t += dt; if (work.t >= work.d) { const f = work.f; work = null; f(); } }
    const sea = nav.type(p.x, p.y) === 2, m = sea ? 'boat' : s.tractorOn && s.up.tractor ? 'tractor' : 'walk'; if (m !== p.mode) { if (m === 'boat' || p.mode === 'boat') { au.fx('splash'); G.burst(p.x, p.y, ['fx_splash'], 5, { s: .8 }); if (m === 'boat' && !p.sailed) { p.sailed = 1; au.say('n_sail'); } } p.mode = m; if (LH.ui) LH.ui.hud(); }
    const sp = (m === 'boat' ? 350 : m === 'tractor' ? 360 : s.up.boots ? 300 : 240), len = Math.hypot(v[0], v[1]); p.moving = len > .05;
    if (p.moving) {
      const ox = p.x, oy = p.y;
      nav.move(p, v, sp * dt);
      if (Math.abs(v[0]) > Math.abs(v[1]) * .85) { p.dir = 'r'; p.flip = v[0] < 0; } else { p.dir = v[1] < 0 ? 'u' : 'd'; p.flip = false; }
      const step = Math.hypot(p.x - ox, p.y - oy); p.walk += step; if (Math.floor(p.walk / 56) !== Math.floor((p.walk - step) / 56) && step) { if (nav.type(p.x, p.y) === 4) { au.fx('mud', .6); G.burst(p.x, p.y, ['fx_dust'], 3, { s: .4 }); } else if (m === 'boat') G.parts.push({ n: 'fx_ripple', x: p.x, y: p.y + 6, vx: 0, vy: 0, g: 0, l: 0, m: 1.1, s: 1.4, r: 0, a: 0, under: 1 }); else if (m === 'tractor') G.burst(p.x + (p.dir === 'r' ? (p.flip ? 40 : -40) : 0), p.y, ['fx_dust'], 1, { s: .5, up: 20, g: 0 }); }
      p.trail.push([p.x, p.y]); if (p.trail.length > 90) p.trail.shift(); deny(v, dt);
    }
    if (p.vz || p.z > 0) { p.z += p.vz * dt; p.vz -= 1150 * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } } p.yay = Math.max(0, p.yay - dt); p.fix = Math.max(0, p.fix - dt); denyT -= dt;
    if (fol) moveFol(dt); for (const k in npc) { const n = npc[k]; n.t += dt; n.yay = Math.max(0, n.yay - dt); n.hop = Math.max(0, (n.hop || 0) - dt); n.ask = Math.max(0, (n.ask || 0) - dt); }
    for (const a in home) { const h = home[a]; h.t += dt; h.hop = Math.max(0, (h.hop || 0) - dt); if (h.k !== undefined) { h.k += dt * 1.2; if (h.k >= 1) h.k = undefined; } }
    for (const k in hop) hop[k] = Math.max(0, hop[k] - dt); for (const k in shakeT) shakeT[k] = Math.max(0, shakeT[k] - dt); for (const k in regrow) if (regrow[k] < 900) { regrow[k] -= dt; if (regrow[k] <= 0) delete regrow[k]; }
    if (bubbleT) { bubbleT.t -= dt; if (bubbleT.t <= 0) bubbleT = null; }
    W.coins.forEach(function (q, i) { if (coins[i] > 0) { coins[i] -= dt; return; } if (Math.abs(q[0] - p.x) < 46 && Math.abs(q[1] - p.y) < 40) { coins[i] = 150; s.coins++; au.fx('coin'); G.burst(q[0], q[1] - 20, ['fx_spark'], 4, { s: .5 }); if (LH.ui) LH.ui.hud(); } });
    guide(dt); const L = list(); G.focus = L[0] || null; if (LH.ui) LH.ui.action(G.focus);
    const r = nav.region(p.x, p.y); if (r !== region0) { region0 = region = r; au.play(r === 'forest' ? 'forest' : r === 'islands' ? 'sea' : 'village'); if (r === 'forest' && !G.wasForest) { G.wasForest = 1; au.say('n_forest'); } }
    dark += ((region === 'forest' ? 1 : 0) - dark) * Math.min(1, dt * 2); saveT += dt; if (saveT > 5) { saveT = 0; G.save(); }
    if (p.moving || au.talking()) hintT = 0; else { hintT += dt; if (hintT > 16) { hintT = 0; arrowBig = 2; G.hint(true); } }
    ripT += dt; if (ripT > .25) { ripT = 0; const v2 = G.view, x = v2.x + Math.random() * v2.w, y = v2.y + Math.random() * v2.h; if (water(x, y)) G.parts.push({ n: 'fx_ripple', x: x, y: y, vx: 0, vy: 0, g: 0, l: 0, m: 2.2, s: .9, r: 0, a: 0, under: 1 }); if (region === 'forest' && Math.random() < .4) G.parts.push({ n: 'fx_spark', x: x, y: y, vx: 8, vy: -14, g: 0, l: 0, m: 2.4, s: .35, r: 0, a: 0 }); }
    effects(dt); follow(1 - Math.pow(.0025, dt));
  };
  function water(x, y) { if (nav.type(x, y) === 2) return true; return y > 1500 && y < 3150 && Math.abs(x - 4150) < 130 && Math.abs(y - 2260) > 110; }
  function effects(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) { const q = G.parts[i]; q.l += dt; if (q.l > q.m) { G.parts.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.r * dt; }
    for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; if (q.t >= q.d) { pops.splice(i, 1); if (q.f) q.f(); } }
  }
  /* a closed gate shows what opens it */
  function deny(v, dt) {
    if (denyT > 0) return; const s = G.s, x = p.x + v[0] * 40, y = p.y + v[1] * 40, t = nav.type(x, y), g = { 2: 'islands', 4: 'meadow', 5: 'river', 6: 'forest', 7: 'farm' }[t]; if (!g || nav.free(x, y)) return;
    denyT = 7; const d = LH.GATES[g], q = W.gates[g]; au.fx('no', .6); if (!LH.full()) { bubbleT = { x: p.x, y: p.y - 130, u: 'lock', t: 3 }; if (!au.talking()) au.say('n_gate'); return; }
    if (s.up[d.need]) return; bubbleT = { x: p.x, y: p.y - 130, u: upPic[d.need], t: 3.5 }; au.say('gate_' + g, true);
  }
  function moveFol(dt) {
    const d = Math.hypot(p.x - fol.x, p.y - fol.y); let tx = p.x, ty = p.y, need = p.mode === 'tractor' ? 105 : 74; fol.moving = false; if (fol.vz || fol.z > 0) { fol.z += (fol.vz || 0) * dt; fol.vz = (fol.vz || 0) - 1100 * dt; if (fol.z <= 0) { fol.z = 0; fol.vz = 0; } }
    if (p.mode === 'boat') { fol.x = p.x; fol.y = p.y; return; } if (d < need) return; for (let i = p.trail.length - 1; i >= 0; i--) if (Math.hypot(p.trail[i][0] - p.x, p.trail[i][1] - p.y) > need - 12) { tx = p.trail[i][0]; ty = p.trail[i][1]; break; }
    const l = Math.hypot(tx - fol.x, ty - fol.y); if (l < 4) return; if (l > 420) { fol.x = tx; fol.y = ty; return; } const st = Math.min(l, (d > 130 ? 420 : 300) * dt); fol.x += (tx - fol.x) / l * st; fol.y += (ty - fol.y) / l * st; fol.walk += st; fol.moving = true; if (Math.abs(tx - fol.x) > 3) fol.flip = tx < fol.x;
  }

  /* ---------- parade ---------- */
  G.parade = function () { G.mode = 'parade'; LH.input.reset(); G.save(); par = { t: 0, l: [{ hero: 1 }].concat([].concat.apply([], Object.keys(LH.PEOPLE).map(function (k) { return [{ who: k }].concat(LH.JOBS.filter(function (j) { return j.animal && j.who === k; }).map(function (j) { return { a: j.animal }; })); }))) }; au.play('parade'); au.say('n_parade', true); if (LH.ui) LH.ui.hud(); };
  function parade(dt) {
    const v = G.view; par.t += dt; const cx = 3000 - v.w / 2, cy = 2262 - v.h * .56, k = Math.min(1, dt * 2.5); v.x += (cx - v.x) * k; v.y += (cy - v.y) * k; dark = 0;
    if (Math.random() < dt * 5) G.confetti(v.x + Math.random() * v.w, v.y + Math.random() * 120, 6); if (par.t > 34 && !par.end) { par.end = 1; G.s.parade = true; G.save(); if (LH.ui) LH.ui.ending(); }
  }
  G.afterParade = function () { G.mode = 'play'; par = null; p.x = W.start[0]; p.y = W.start[1]; region0 = ''; G.refresh(); follow(1); };
  /* the ring around the square: long flat sides, so that everyone is seen */
  const ring = function (d) { const a = d / 420, x = 3000 + Math.cos(a) * 415, y = 2275 + Math.sin(a) * 205; return { x: x, y: y, dx: -Math.sin(a), dy: Math.cos(a) }; };

  /* ---------- drawing ---------- */
  function spr(n, x, y, o) {
    const m = SP[n]; if (!m) return; o = o || 0; const s = o.s || 1, sx = (o.sx || 1) * s, sy = (o.sy || 1) * s, w = m[5] * sx, h = m[6] * sy, I = img[m[0]];
    if (o.flip || o.r) { c.save(); c.translate(x, y); if (o.r) { c.translate(0, -h * (o.py || 0)); c.rotate(o.r); c.translate(0, h * (o.py || 0)); } if (o.flip) c.scale(-1, 1); c.drawImage(I, m[1], m[2], m[3], m[4], -w / 2, -h, w, h); c.restore(); }
    else c.drawImage(I, m[1], m[2], m[3], m[4], x - w / 2, y - h, w, h);
  }
  const uid = function (n, x, y, z, r) { const I = ui[n], k = z / Math.max(I.width, I.height), w = I.width * k, h = I.height * k; if (r) { c.save(); c.translate(x, y); c.rotate(r); c.drawImage(I, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(I, x - w / 2, y - h / 2, w, h); };
  function shadow(x, y, w) { if (noShade) return; c.globalAlpha = .26; c.drawImage(img.shade, x - w / 2, y - w * .17, w, w * .34); c.globalAlpha = 1; }
  function bubble(x, y, z, f) { const b = Math.sin(G.t * 3) * 3; uid('bubble', x, y - z / 2 + b, z); f(x, y - z * .58 + b); }
  const inBox = function (n, x, y, z) { const m = SP[n], k = z / Math.max(m[5], m[6]); spr(n, x, y + m[6] * k / 2, { s: k }); };

  function ground() {
    const v = G.view, x0 = Math.floor(v.x / 384), y0 = Math.floor(v.y / 384), x1 = Math.floor((v.x + v.w) / 384), y1 = Math.floor((v.y + v.h) / 384), k = v.k, M = ui['map.jpg'];
    for (let j = Math.max(0, y0 - 1); j <= Math.min(11, y1 + 1); j++) for (let i = Math.max(0, x0 - 1); i <= Math.min(15, x1 + 1); i++) {
      const id = i + '_' + j; let q = chunks[id]; if (!q) { q = chunks[id] = { i: new Image(), ok: false, x: i, y: j }; chunkN++; q.i.onload = function () { q.ok = true; }; q.i.onerror = function () { delete chunks[id]; chunkN--; }; q.i.src = 'map/' + id + '.jpg'; }
      if (i < x0 || i > x1 || j < y0 || j > y1) continue; const ax = Math.round((i * 384 - v.x) * k), ay = Math.round((j * 384 - v.y) * k), bx = Math.round((i * 384 + 384 - v.x) * k), by = Math.round((j * 384 + 384 - v.y) * k);
      if (q.ok) c.drawImage(q.i, ax, ay, bx - ax, by - ay); else c.drawImage(M, i * 64, j * 64, 64, 64, ax, ay, bx - ax, by - ay);
    }
    if (chunkN > (LOW ? 20 : 30)) for (const id in chunks) { const q = chunks[id]; if (q.x < x0 - 1 || q.x > x1 + 1 || q.y < y0 - 1 || q.y > y1 + 1) { q.i.onload = q.i.onerror = null; q.i.src = ''; delete chunks[id]; chunkN--; } }
  }
  function drawPart(q) { const a = q.l / q.m; c.globalAlpha = q.under ? Math.sin(a * Math.PI) * .7 : a > .7 ? (1 - a) / .3 : 1; spr(q.n, q.x, q.y, { s: q.under ? q.s * (.6 + a * .6) : q.s, r: q.a || 0, py: .5 }); c.globalAlpha = 1; }
  function hero(x, y, o) {
    const h = G.s.hero || 'girl', bob = Math.sin(G.t * 2.4) * .012, z = p.z; o = o || p; let n; if (o.mode !== 'boat') shadow(x, y, o.mode === 'tractor' ? 130 : 62);
    if (o.mode === 'boat') { const w = Math.sin(G.t * 2) * .03; if (fol) { const f = SP[fol.a + '_s'], sz = 50 / f[6]; spr(fol.a + '_s', x + (o.dir === 'r' ? (o.flip ? -52 : 52) : -42), y - 34 - Math.abs(Math.sin(G.t * 2)) * 2 - fol.z, { s: sz }); } spr(h + '_b' + o.dir, x, y + 14 + Math.sin(G.t * 2) * 3, { flip: o.dir === 'r' && o.flip, r: w }); return; }
    if (o.yay > 0) { spr(h + '_yay', x, y - Math.abs(Math.sin(o.yay * 7)) * 26); return; } if (o.fix > 0) { spr(h + '_fix', x, y, { flip: o.flip, r: (o.flip ? -1 : 1) * Math.sin(o.fix * 18) * .09 }); return; }
    if (o.mode === 'tractor') { spr(h + '_t' + o.dir, x, y - z - (o.moving ? Math.abs(Math.sin(G.t * 18)) * 2 : 0), { flip: o.dir === 'r' && o.flip }); return; }
    n = o.moving ? Math.floor(o.walk / 28) % 4 : 1; const up = o.moving && n % 2 === 1 ? 3 : 0; const sq = z > 0 ? 1.04 : 1 + (o.moving ? 0 : bob); spr(h + '_' + o.dir + n, x, y - z - up, { flip: o.dir === 'r' && o.flip, sy: sq, sx: 2 - sq });
  }
  function animal(a, x, y, o) { o = o || {}; const z = (o.z || 0) + (o.hop ? Math.abs(Math.sin(o.hop * 12.5)) * 26 : 0); shadow(x, y, LH.ANIMALS[a].size * .8); const n = o.walk === undefined ? '_s' : Math.floor(o.walk / 26) % 2 ? '_a' : '_b', b = 1 + Math.sin(G.t * 3 + x) * .015; spr(a + n, x, y - z, { flip: o.flip, sy: o.walk === undefined ? b : 1 }); }
  function person(k, x, y, o) { shadow(x, y, 74); const b = 1 + Math.sin(G.t * 2.2 + x) * .012; spr(k + (o.yay > 0 ? '_yay' : ''), x, y - (o.yay > 0 ? Math.abs(Math.sin(o.yay * 6)) * 22 : 0) - (o.hop ? Math.abs(Math.sin(o.hop * 6.3)) * 18 : 0), { sy: b, flip: o.flip }); }

  G.draw = function () {
    if (!c || !G.s && G.mode !== 'title') return; G.frames++; const v = G.view, k = v.k, s = G.s; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; if (!s) return; ground();
    c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); const D = [], see = function (x, y, w, h) { return x + w > v.x && x - w < v.x + v.w && y > v.y - 6 && y - h < v.y + v.h; }, add = function (y, f) { D.push({ y: y, f: f }); };
    const GR = [W.gates.river[0], W.gates.river[1] + 72], sh = function (id) { return shakeT[id] ? Math.sin(shakeT[id] * 50) * 5 * shakeT[id] * 2 : 0; };
    G.parts.forEach(function (q) { if (q.under) drawPart(q); });
    for (let j = Math.floor((v.y - 20) / 384); j <= Math.floor((v.y + v.h + 440) / 384); j++) for (let i = Math.floor((v.x - 200) / 384); i <= Math.floor((v.x + v.w + 200) / 384); i++) { const l = B[i + '_' + j]; if (!l) continue; for (let q = 0; q < l.length; q++) { const o = l[q], m = SP[o.n]; if (!see(o.x, o.y, m[5] / 2, m[6])) continue; if (o.g) { spr(o.n, o.x, o.y); continue; } add(o.y, function () { prop(o, m); }); } }
    if (see(GR[0], GR[1], 360, 140)) spr(s.gates.river ? 'bridge1' : 'bridge0', GR[0] + sh('river'), GR[1]);
    if (!s.gates.farm) add(W.gates.farm[1] + 30, function () { spr('logs0', W.gates.farm[0] + sh('farm'), W.gates.farm[1] + 52); }); else add(W.gates.farm[1] - 40, function () { spr('logs1', W.gates.farm[0] - 190, W.gates.farm[1] - 20); });
    W.spots.forEach(function (q, i) { const m = SP[q[1]]; if (!see(q[2], q[3], m[5] / 2, m[6])) return; const fade = { poppy: 1, cornflower: 1, lily: 1, mushroom: 1, shell: 1, carrots: 1 }[q[1]], gone = fade && regrow[i]; if (gone && gone > .4) return; const f = function () { spr(q[1], q[2] + sh(i), q[3] + (q[1] === 'lily' ? Math.sin(G.t * 2 + i) * 2 : 0), { s: gone ? 1 - gone / .4 * .9 : 1 }); }; if (q[1] === 'lily') f(); else if (q[1] === 'appletree') add(q[3], function () { prop({ n: q[1], x: q[2] + sh(i), y: q[3], big: 1 }, m); }); else add(q[3], f); });
    for (const n in W.things) { const q = W.things[n], ok = LH.JOBS.some(function (j) { return j.thing === n && s.done[j.id]; }); const m = n === 'lighthouse' ? (ok ? 'light1' : 'light0') : n + (ok ? 1 : 0); if (see(q[0], q[1], SP[m][5] / 2, SP[m][6])) add(q[1], function () { if (m === 'light1') { c.globalAlpha = .5 + Math.sin(G.t * 2) * .2; uid('star', q[0], q[1] - 352, 150, G.t * .3); c.globalAlpha = 1; } prop({ n: m, x: q[0] + sh(n), y: q[1], big: n === 'lighthouse' }, SP[m]); }); }
    const cur = T.cur(s); if (cur && s.active.step === 'tools' && target && target.kind === 'tools') add(target.y, function () { shadow(target.x, target.y, 90); spr('toolbox', target.x, target.y, { s: 1 + Math.sin(G.t * 5) * .04 }); });
    W.coins.forEach(function (q, i) { if (coins[i] > 0 || !see(q[0], q[1], 20, 50)) return; add(q[1], function () { shadow(q[0], q[1], 34); c.save(); c.translate(q[0], q[1] - 24 + Math.sin(G.t * 3 + i) * 4); c.scale(Math.cos(G.t * 2.2 + i), 1); uid('coin', 0, 0, 36); c.restore(); }); });
    if (G.mode === 'parade') {
      const gap = 74, n = par.l.length; par.l.forEach(function (q, i) { const e = ring(par.t * 95 - i * gap), hp = Math.abs(Math.sin(par.t * 6 + i)) * 9; if (par.t * 95 - i * gap < -2700 + n * gap) return; add(e.y, function () { if (q.hero) hero(e.x, e.y, { dir: Math.abs(e.dx) > .5 ? 'r' : e.dy < 0 ? 'u' : 'd', flip: e.dx < 0, moving: true, walk: par.t * 120, mode: 'walk', yay: 0, fix: 0 }); else if (q.a) animal(q.a, e.x, e.y, { walk: par.t * 90 + i * 9, flip: e.dx < 0, z: hp }); else person(q.who, e.x, e.y, { yay: (par.t + i) % 5 < 2.2 ? 1 + (par.t + i) % 1 : 0, hop: 0 }); }); });
      [[2700, 2110], [3300, 2110]].forEach(function (q) { add(q[1], function () { spr('bunting', q[0], q[1], { s: 1.15 }); }); });
    } else {
      for (const n in npc) { const o = npc[n]; if (see(o.x, o.y, 60, 230)) add(o.y, function () { person(n, o.x, o.y, o); }); }
      for (const a in home) { if (!T.rescued(s, a)) continue; const h = home[a]; let x = h.x + Math.sin(h.t * .22) * 16, y = h.y; if (h.k !== undefined) { x = h.fx + (h.x - h.fx) * h.k; y = h.fy + (h.y - h.fy) * h.k; } if (see(x, y, 60, 110)) add(y, function () { animal(a, x, y, h.k !== undefined ? { walk: h.k * 200, flip: h.x < h.fx } : { hop: h.hop }); }); }
      if (cur && cur.type === 'rescue' && s.active.step !== 'bring') { const h = W.hide[cur.animal]; if (see(h[0], h[1], 60, 200)) add(h[1], function () { animal(cur.animal, h[0], h[1], { hop: hop[cur.animal] || (work ? .2 : 0) }); }); }
      if (fol && p.mode !== 'boat') add(fol.y, function () { animal(fol.a, fol.x, fol.y, fol.moving ? { walk: fol.walk, flip: fol.flip, z: fol.z } : { z: fol.z }); });
      add(p.y, function () { hero(p.x, p.y); });
    }
    D.sort(function (a, b) { return a.y - b.y; }); cover = 0; for (let i = 0; i < D.length; i++) D[i].f();
    /* behind trees and houses the hero and the little follower shine through, so a child never loses them */
    ghost += (Math.min(.72, cover * .4) - ghost) * .15; if (G.mode === 'play' && ghost > .02) { noShade = true; if (fol && p.mode !== 'boat') { c.globalAlpha = ghost; animal(fol.a, fol.x, fol.y, fol.moving ? { walk: fol.walk, flip: fol.flip, z: fol.z } : { z: fol.z }); } c.globalAlpha = ghost; hero(p.x, p.y); c.globalAlpha = 1; noShade = false; }
    /* the dark forest: a wall of shade seen from outside, a circle of lantern light inside */
    if (G.mode === 'play') { if (dark < .98 && v.y < 1450) { const a = (1 - dark) * (s.gates.forest ? .5 : 1); const x = Math.max(v.x, 2400); if (x < v.x + v.w && a > .02) { c.globalAlpha = a; const e = 1450; c.drawImage(img.fog, 0, 0, 8, 256, x, e - 420, v.x + v.w - x, 420); if (v.y < e - 420) c.drawImage(img.fog, 0, 0, 8, 8, x, v.y, v.x + v.w - x, e - 420 - v.y + 1); c.globalAlpha = 1; } } if (dark > .02) { c.globalAlpha = dark; const z = Math.max(v.w, v.h) * 2.1 * (1 + Math.sin(G.t * 3) * .006); c.drawImage(img.dark, p.x - z / 2, p.y - 50 - z / 2, z, z); c.globalAlpha = 1; } over(s, cur, see); }
    G.parts.forEach(function (q) { if (!q.under) drawPart(q); });
    pops.forEach(function (q) { const a = q.t / q.d, x1 = q.x1 === p ? p.x : q.x1, y1 = q.x1 === p ? p.y - 60 : q.y1; spr(q.n, q.x0 + (x1 - q.x0) * a, q.y0 + (y1 - q.y0) * a - Math.sin(a * Math.PI) * 70 + 20, { s: q.s * (1.3 - a * .3) }); });
  };
  function prop(o, m) { let a = 1; if (o.big && o.y > p.y + 4 && G.mode === 'play' && Math.abs(o.x - p.x) < m[5] / 2 + 10 && o.y - m[6] < p.y - 20) { a = .36; cover++; } o.a = o.a === undefined ? a : o.a + (a - o.a) * .15; if (o.a < .99) c.globalAlpha = o.a; spr(o.n, o.x, o.y); c.globalAlpha = 1; }
  /* bubbles, bouncing arrow and the golden arrow, always on top */
  function over(s, cur, see) {
    for (const k in npc) {
      const n = npc[k]; if (!see(n.x, n.y, 90, 270) || n.yay > 0) continue; const o = cur ? (n.ask > 0 && cur.who === k ? cur : null) : T.offer(s, k); if (!o) continue; const z = n.ask > 0 ? 128 : 92;
      bubble(n.x, n.y - 128, z, function (x, y) { need(o, x, y, z); });
    }
    if (see(W.shop[0], W.shop[1], 60, 220)) { const u = target && target.kind === 'shop'; bubble(W.shop[0] + 44, W.shop[1] - 132, u ? 96 : 66, function (x, y) { uid(u ? upPic[target.id] : 'coins', x, y, u ? 60 : 40); }); }
    if (bubbleT) bubble(bubbleT.x, bubbleT.y, 110, function (x, y) { if (bubbleT.u) uid(bubbleT.u, x, y, 68); else inBox(bubbleT.k, x, y, 64); });
    for (const g in LH.GATES) { const d = LH.GATES[g], q = W.gates[g]; if (s.gates[g] || !see(q[0], q[1], 60, 200)) continue; const lock = !LH.full(); if (!lock && s.up[d.need] && !d.act) continue; bubble(q[0], q[1] - (g === 'farm' ? 120 : 84), 88, function (x, y) { uid(lock ? 'lock' : upPic[d.need], x, y, 52); }); }
    if (!target) return; const near = Math.hypot(target.x - p.x, target.y - p.y);
    const H = target.kind === 'person' ? (cur ? 150 : 232) : target.kind === 'shop' ? 236 : target.kind === 'hide' ? 108 : target.kind === 'spot' ? SP[W.spots[target.spot][1]][6] + 14 : target.kind === 'thing' ? SP[target.id === 'lighthouse' ? 'light0' : target.id + '0'][6] + 12 : target.kind === 'gate' ? 190 : 84; const v = G.view;
    if (target.x > v.x + 30 && target.x < v.x + v.w - 30 && target.y - H > v.y + 20 && target.y < v.y + v.h + 10) uid('arrow', target.x, target.y - H - (near < 90 && target.kind === 'parade' ? 90 : 24) + Math.sin(G.t * 6) * 9, 62, Math.PI / 2);
    if (G.arrow && near > 150) { const a = Math.atan2(G.arrow.dy, G.arrow.dx), r = 112 + Math.sin(G.t * 6) * 9, z = 72 + arrowBig * 14; uid('arrow', p.x + Math.cos(a) * r, p.y - 46 + Math.sin(a) * r * .86, z, a); }
  }
  function need(o, x, y, z) {
    const u = z * .52; if (o.type === 'rescue') inBox(o.animal + '_s', x, y, u * 1.1); else if (o.type === 'fix') uid('hammer', x, y, u);
    else if (o.type === 'collect') { const n = Math.min(3, o.n), w = z * .30; for (let i = 0; i < n; i++) inBox('it' + LH.ITEMS[o.item].i, x + (i - (n - 1) / 2) * w * .86, y + (i % 2 ? -5 : 5), w * 1.15); }
    else { inBox('it' + LH.ITEMS[o.item].i, x - z * .16, y, u * .72); const I = LH.faces && LH.faces[o.to]; if (I) { const h = u * .74; c.drawImage(I, x + z * .16 - h / 2, y - h / 2, h * I.width / I.height, h); } }
  }
})();
