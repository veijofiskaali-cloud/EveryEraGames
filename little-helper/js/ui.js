'use strict';
/* Interface: painted pictures in DOM. Children see no text; text exists only behind the parental gate. */
(function () {
  const LH = window.LH, G = LH.game, T = LH.state, au = LH.audio, U = LH.ui = {}, $ = function (i) { return document.getElementById(i); };
  const MS = 9.6; let over = null, stack = '', last = {}, open = '';
  const el = function (tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const im = function (n, cls) { return '<img alt="" ' + (cls ? 'class="' + cls + '" ' : '') + 'src="ui/' + n + (n.indexOf('.') > 0 ? '' : '.png') + '">'; };
  /* buttons answer on touch start, clicks and keyboard still work */
  const press = U.press = function (b, f) { let t = 0; const go = function (e) { e.preventDefault(); e.stopPropagation(); t = Date.now(); au.unlock(); b.classList.add('down'); setTimeout(function () { b.classList.remove('down'); }, 130); f(); }; b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('touchend', function () { au.unlock(); }); b.addEventListener('click', function (e) { if (Date.now() - t > 700) go(e); }); return b; };
  const rb = function (id, color, icon, f, label) { const b = el('button', 'rb ' + color, icon ? im(icon) : ''); if (id) b.id = id; b.setAttribute('aria-label', label || icon); press(b, f); return b; };

  U.build = function () {
    const h = $('hud'); over = $('over'); h.innerHTML = '<div id="purse" class="pill">' + im('coin') + '<b id="nc">0</b>' + im('star') + '<b id="ns">0</b></div><div id="job" class="pill none"></div><button id="mini" aria-label="Map"><div class="win"><img alt="" class="map" src="ui/map.jpg"><img alt="" class="go" src="ui/star.png"><img alt="" class="me" src="ui/f_girl.png"></div><div class="fr"></div></button><div id="joy">' + '<img alt="" src="ui/joy.png"><img alt="" id="knob" src="ui/knob.png"></div>';
    press($('mini'), U.map); h.appendChild(rb('hom', 'b_wood', 'home', U.home, 'Go to the village')); h.appendChild(rb('set', 'b_wood', 'gear', U.settings, 'Settings'));
    h.appendChild(rb('tra', 'b_yellow', 'tractor_i', G.tractor, 'Tractor')); h.appendChild(rb('whi', 'b_green', 'whistle', G.whistle, 'Whistle')); h.appendChild(rb('hop', 'b_blue', 'hop', G.hop, 'Hop')); h.appendChild(rb('act', 'b_red', 'hand', G.act, 'Help')); const ir = el('div'); ir.id = 'iris'; document.body.appendChild(ir); U.place();
  };
  U.place = function () { const w = window.innerWidth, h = window.innerHeight, r = $('joy') ? $('hud').getBoundingClientRect() : { left: 0 }; LH.input.home = { x: r.left + Math.max(118, w * .13), y: h - Math.max(112, h * .17) }; };
  U.busy = function () { return open !== ''; };

  /* ---------- picture strip, purse, action ---------- */
  U.hud = function () {
    const s = G.s; if (!s || !$('nc')) return; const on = G.mode === 'play'; $('hud').className = on && !U.full ? '' : 'off'; LH.input.enabled = (on && open === '') || G.mode === 'parade'; if (!LH.input.enabled) LH.input.reset();
    if (last.c !== s.coins) { $('nc').textContent = s.coins; bump($('nc')); last.c = s.coins; } if (last.s !== s.stars) { $('ns').textContent = s.stars; bump($('ns')); last.s = s.stars; }
    $('tra').style.display = s.up.tractor && G.p.mode !== 'boat' ? '' : 'none'; const me = document.querySelector('#mini .me'); if (last.h !== s.hero && s.hero) { me.src = 'ui/f_' + s.hero + '.png'; last.h = s.hero; }
    const j = T.cur(s), k = j ? j.id + s.active.step + s.active.have + s.active.hits : ''; if (last.j === k) return; last.j = k; const J = $('job'); J.className = 'pill' + (j ? '' : ' none'); if (!j) return;
    const st = function (n, state, many) { return '<span class="st ' + state + (many ? ' many' : '') + '">' + im(n) + (state === 'did' ? im('ok', 'tick') : '') + '</span>'; }, a = s.active, steps = T.steps(j), at = function (x) { const i = steps.indexOf(x), c = steps.indexOf(a.step); return i < c ? 'did' : i === c ? 'now' : ''; }; const sep = im('arrow', 'sep'), it = 'it' + (j.item ? LH.ITEMS[j.item].i : 0); let o = '';
    if (j.type === 'rescue') o = st(it, at('get')) + sep + st('f_' + j.animal, at('find')) + sep + st('f_' + j.who, at('bring'));
    else if (j.type === 'collect') { for (let i = 0; i < j.n; i++) o += st(it, i < a.have ? 'did' : a.step === 'get' ? 'now' : '', true); o += sep + st('f_' + j.who, at('bring')); }
    else if (j.type === 'deliver') o = st(it, 'did') + sep + st('f_' + j.to, 'now');
    else o = st('tools', at('tools')) + sep + st('hammer', at('fix')) + sep + st('f_' + j.who, '');
    J.innerHTML = o;
  };
  const bump = function (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
  U.action = function (f) {
    const n = f ? (f.icon.indexOf('it:') === 0 ? 'it' + f.icon.slice(3) : f.icon) : 'hand'; const k = n + !!f; if (last.a !== k) { last.a = k; const a = $('act'); a.firstChild.src = 'ui/' + n + '.png'; a.className = 'rb b_red ' + (f ? 'on' : 'dim'); }
    const g = LH.input, J = $('joy'), x = g.stick ? g.stick.x : g.home.x, y = g.stick ? g.stick.y : g.home.y, m = document.querySelector('#mini .map'), p = G.p; J.style.transform = 'translate(' + x + 'px,' + y + 'px)'; J.className = g.stick ? 'live' : ''; let dx = 0, dy = 0; if (g.stick) { dx = g.stick.px - x; dy = g.stick.py - y; const d = Math.hypot(dx, dy); if (d > 52) { dx *= 52 / d; dy *= 52 / d; } } $('knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    if (G.frames % 4 === 0) { const w = m.parentNode.offsetWidth, h = m.parentNode.offsetHeight, ox = Math.max(w - 640, Math.min(0, w / 2 - p.x / MS)), oy = Math.max(h - 480, Math.min(0, h / 2 - p.y / MS)); m.style.transform = 'translate(' + ox + 'px,' + oy + 'px)'; const me = document.querySelector('#mini .me'), go = document.querySelector('#mini .go'), t = G.debug().target; me.style.left = ox + p.x / MS + 'px'; me.style.top = oy + p.y / MS + 'px'; if (t) { go.style.left = Math.max(12, Math.min(w - 12, ox + t.x / MS)) + 'px'; go.style.top = Math.max(12, Math.min(h - 12, oy + t.y / MS)) + 'px'; } }
  };
  U.reward = function (n, star) { const v = G.view, x = (G.p.x - v.x) * v.css, y = (G.p.y - 90 - v.y) * v.css; const one = function (pic, i, to) { setTimeout(function () { const f = el('img', 'fly'); f.src = 'ui/' + pic + '.png'; f.style.left = '0'; f.style.top = '0'; f.style.transform = 'translate(' + (x + (Math.random() - .5) * 90) + 'px,' + (y + (Math.random() - .5) * 40) + 'px)'; document.body.appendChild(f); void f.offsetWidth; const r = $(to).getBoundingClientRect(); f.style.transform = 'translate(' + (r.left - 40) + 'px,' + r.top + 'px) scale(.8)'; setTimeout(function () { au.fx(pic === 'star' ? 'star' : 'coin'); }, 760); setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 900); }, 500 + i * 160); }; for (let i = 0; i < n; i++) one('coin', i, 'nc'); if (star) one('star', n + 1, 'ns'); };

  /* ---------- overlays ---------- */
  const show = function (name, node, cls) { over.innerHTML = ''; open = name; if (node) { const s = el('div', 'scr ' + (cls || 'veil')); s.appendChild(node); over.appendChild(s); } U.hud(); return over.firstChild; };
  U.close = function () { over.innerHTML = ''; open = ''; au.fx('pop'); if (G.mode === 'title') U.title(); else U.hud(); };
  U.where = function () { return open; };
  const iris = function (f) { const i = $('iris'); i.style.opacity = 1; setTimeout(function () { f(); setTimeout(function () { i.style.opacity = 0; }, 90); }, 300); };
  U.home = function () { if (G.mode !== 'play') return; au.fx('whoosh'); iris(function () { G.goHome(); au.say('n_home', true); }); };

  U.loading = function (k) { let l = document.querySelector('.load .pw'); if (!l) { const d = el('div', 'load pill', im('paw', 'pw')); show('load', d, 'title'); over.firstChild.insertAdjacentHTML('beforeend', im('logo', 'logo')); l = document.querySelector('.load .pw'); } l.style.transform = 'translateX(' + Math.round(k * 220) + 'px)'; };
  U.title = function () { G.mode = 'title'; const s = show('title', el('div'), 'title'); s.innerHTML = im('logo', 'logo'); s.appendChild(rb('', 'b_green play', 'play', function () { au.fx('buy'); LH.play(); }, 'Play')); s.appendChild(rb('', 'b_wood par', 'adult', U.parents, 'For parents')); };
  U.choose = function (done) { const d = el('div', 'panel in'); d.style.whiteSpace = 'nowrap'; ['girl', 'boy'].forEach(function (h) { const b = el('button', 'who', im('f_' + h)); b.setAttribute('aria-label', h); press(b, function () { au.fx('yay'); done(h); }); d.appendChild(b); }); show('choose', d, 'title'); au.say('n_choose', true); };
  U.story = function (list, done, end) {
    let i = -1, busy = 0; const box = el('div', 'scr'); box.style.background = '#fdf3dc'; const step = function () { if (Date.now() - busy < 500) return; busy = Date.now(); i++; if (i >= list.length) { au.hush(); done(); return; } const s = el('div', 'scr story'); s.style.backgroundImage = 'url(ui/' + list[i][0] + '.jpg)'; box.insertBefore(s, box.lastChild); void s.offsetWidth; s.classList.add('on'); au.fx(list[i][2] || 'whoosh', .6); au.say(list[i][1], true); setTimeout(function () { while (box.children.length > 2) box.removeChild(box.firstChild); }, 900); };
    box.appendChild(rb('', 'b_green next', 'play', step, 'Next')); press(box, step); over.innerHTML = ''; open = 'story'; over.appendChild(box); U.hud(); step(); if (end) for (let k = 0; k < 26; k++) setTimeout(function () { const f = el('img', 'fly'); f.src = 'ui/star.png'; f.style.transform = 'translate(' + Math.random() * window.innerWidth + 'px,-60px)'; box.appendChild(f); void f.offsetWidth; f.style.transition = 'transform 3s linear'; f.style.transform = 'translate(' + Math.random() * window.innerWidth + 'px,' + (window.innerHeight + 60) + 'px) rotate(400deg)'; setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 3100); }, k * 260); };
  U.ending = function () { U.story([['ending', 'n_theend', 'yay']], function () { U.close(); G.afterParade(); U.hud(); }); };

  U.shop = function () {
    const s = G.s, full = LH.full(), d = el('div', 'panel shop in', '<div class="face">' + im('f_mina') + '</div><div class="have">' + im('coin') + '<b>' + s.coins + '</b></div>'); const st = T.stock(s, full);
    st.forEach(function (u) {
      const own = !!s.up[u.id], can = T.canBuy(s, u, full), b = el('button', 'card ' + (own ? 'own' : can ? 'can' : 'far'), im(shopPic[u.id], 'pi') + '<div class="pr">' + (own ? im('ok') : im('coin') + u.price) + '</div>'); b.id = 'buy_' + u.id; b.setAttribute('aria-label', u.id + (own ? '' : ' ' + u.price)); d.appendChild(b);
      press(b, function () { if (s.up[u.id]) { au.fx('star'); return; } if (!T.buy(s, u.id, full)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); au.fx('no'); au.say('n_more', true); return; } au.fx('buy'); au.say('buy_' + u.id, true); if (u.id === 'tractor') s.tractorOn = true; G.p.yay = 1.6; G.confetti(G.p.x, G.p.y - 90); G.save(); G.refresh(); U.close(); setTimeout(function () { if (!T.cur(s) && G.mode === 'play') G.hint(); }, 5200); });
    });
    if (st.every(function (u) { return s.up[u.id]; })) { d.className += ' seven'; const b = el('button', 'card ' + (s.coins >= 5 ? 'can' : 'far'), im('gift', 'pi') + '<div class="pr">' + im('coin') + '5</div>'); b.id = 'buy_gift'; b.setAttribute('aria-label', 'surprise 5'); d.appendChild(b); press(b, function () { if (s.coins < 5) { au.fx('no'); au.say('n_more', true); return; } s.coins -= 5; U.close(); au.fx('yay'); G.p.yay = 2.4; for (let i = 0; i < 5; i++) setTimeout(function () { G.confetti(G.p.x + (Math.random() - .5) * 400, G.p.y - 160, 26); au.fx('star', .6); }, i * 350); G.whistle(); G.save(); U.hud(); }); }
    d.appendChild(rb('', 'b_red close', 'close', U.close, 'Close')); show('shop', d); au.say('n_shop', true);
  };
  const shopPic = { boots: 'boots', kit: 'kit', basket: 'basket', lantern: 'lantern', tractor: 'tractor_i', boat: 'boat_i' };
  U.map = function () {
    if (G.mode !== 'play') return; const s = G.s, w = Math.min(window.innerWidth * .8, window.innerHeight * .8 * 4 / 3), k = w / LH.WORLD.w, d = el('div', 'panel big in'), m = el('div', 'bm', im('map.jpg', 'm')); m.style.width = w + 'px'; m.style.height = w * .75 + 'px';
    const dot = function (n, x, y, z) { const i = el('img', 'dot'); i.src = 'ui/' + n + '.png'; i.style.width = i.style.height = z + 'px'; i.style.left = x * k - z / 2 + 'px'; i.style.top = y * k - z / 2 + 'px'; m.appendChild(i); return i; };
    LH.JOBS.forEach(function (j) { if (j.animal && s.done[j.id]) { const q = LH.WORLD.people[j.who], n = LH.JOBS.filter(function (o) { return o.animal && o.who === j.who; }).indexOf(j); dot('f_' + j.animal, q[0] - 130 + n * 230, q[1] + 170, 40); } });
    for (const g in LH.GATES) if (!s.gates[g]) { const q = LH.WORLD.gates[g]; dot('bubble', q[0], q[1] - 60, 58); dot(LH.full() ? shopPic[LH.GATES[g].need] : 'lock', q[0], q[1] - 90, 34); }
    const t = G.debug().target; if (t) dot('star', t.x, t.y - 60, 46).style.animation = 'pulse .8s infinite'; dot('f_' + (s.hero || 'girl'), G.p.x, G.p.y - 40, 60); d.appendChild(m); d.appendChild(rb('', 'b_red close', 'close', U.close, 'Close')); show('map', d); au.fx('whoosh', .5);
  };
  U.settings = function () {
    if (G.mode !== 'play') return; const s = G.s, d = el('div', 'panel opts in'); const tog = function (k, a, b, f) { const x = rb('t_' + k, s[k] ? 'b_green' : 'b_wood', s[k] ? a : b, function () { s[k] = !s[k]; x.className = 'rb ' + (s[k] ? 'b_green' : 'b_wood'); x.firstChild.src = 'ui/' + (s[k] ? a : b) + '.png'; f(s[k]); au.fx('star'); G.save(); }, k); return x; };
    d.appendChild(tog('music', 'mus1', 'mus0', au.setMusic)); d.appendChild(tog('sound', 'snd1', 'snd0', au.setSound));
    const o = s.hero === 'girl' ? 'boy' : 'girl', h = rb('t_hero', 'b_yellow', 'f_' + o, function () { s.hero = o; G.p.yay = 1.2; au.fx('yay'); G.save(); U.close(); }, 'Change hero'); d.appendChild(h); d.appendChild(rb('t_par', 'b_wood', 'adult', U.parents, 'For parents')); d.appendChild(rb('', 'b_red close', 'close', U.close, 'Close')); show('settings', d);
  };

  /* ---------- parental gate: random multiplication, typed answer ---------- */
  let gate = null, shut = 0;
  U.gate = function (then) { if (Date.now() < shut) { au.fx('no'); return; } gate = { then: then, wrong: 0 }; roll(); draw(''); };
  const roll = function () { gate.a = 6 + Math.floor(Math.random() * 4); gate.b = 3 + Math.floor(Math.random() * 7); gate.v = ''; };
  const draw = function (msg) {
    const d = el('div', 'panel par gate' + (open === 'gate' ? '' : ' in'), '<h2>For grown-ups</h2><p>' + (msg || 'Please solve this to continue.') + '</p><div class="q">' + gate.a + ' × ' + gate.b + ' = <span>' + (gate.v || '?') + '</span></div>'), k = el('div', 'keys');
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, 'k'].forEach(function (n) { const b = rb('', n === 'k' ? 'b_green' : n === 'x' ? 'b_red' : 'b_wood', n === 'k' ? 'ok' : n === 'x' ? 'close' : '', function () { au.fx('tap'); if (n === 'x') gate.v = gate.v.slice(0, -1); else if (n !== 'k') { if (gate.v.length < 3) gate.v += n; } else { answer(); return; } d.querySelector('.q span').textContent = gate.v || '?'; }, n === 'k' ? 'OK' : n === 'x' ? 'Delete' : String(n)); if (typeof n === 'number') { b.style.color = '#fff6df'; b.textContent = n; } b.setAttribute('data-k', n); k.appendChild(b); });
    d.appendChild(k); d.appendChild(rb('', 'b_red close', 'close', leave, 'Close')); show('gate', d);
  };
  const leave = function () { gate = null; U.close(); };
  const answer = function () { if (!gate || !gate.v) return; if (+gate.v === gate.a * gate.b) { const f = gate.then; gate = null; f(); return; } gate.wrong++; au.fx('no'); if (gate.wrong >= 3) { shut = Date.now() + 30000; leave(); return; } roll(); draw('Not quite. Here is a new one.'); };

  U.parents = function () { U.gate(panel); };
  const panel = function (msg) {
    const I = LH.iap, full = LH.full(), d = el('div', 'panel par in'), b = el('div', 'body', '<h2>' + (full ? 'Everything is open' : 'Open the whole world') + '</h2>' + (full ? '<p>Thank you! All six regions, 43 jobs and 18 baby animals are ready to play.</p>' : '<p>The village is free to play for as long as you like. One purchase opens everything, for good:</p><ul><li>5 more regions: meadow, river, forest, farm and islands</li><li>34 more jobs and 16 more baby animals to rescue</li><li>Bridge kit, lantern, tractor and sailing boat, and the big parade</li></ul>') + (typeof msg === 'string' ? '<p id="pmsg" role="status"><b>' + msg + '</b></p>' : ''));
    const add = function (id, text, f, main) { const x = el('button', 'btn' + (main ? ' main' : ''), text); x.id = id; press(x, f); b.appendChild(x); return x; };
    const res = { ok: 'Thank you! Everything is open.', none: 'No purchase was found.', cancelled: 'The purchase was cancelled.', error: 'That did not work. Please try again later.', busy: 'One moment…' };
    if (!full) { if (I.canBuy()) add('p_buy', 'Full Unlock' + (I.price ? ' · ' + I.price : ''), function () { panel('One moment…'); I.buy().then(function (r) { if (r === 'ok') au.say('n_unlocked', true); panel(res[r]); }); }, true); else b.insertAdjacentHTML('beforeend', '<p><b>Full Unlock is available in the App Store version.</b></p>'); b.appendChild(el('br')); }
    add('p_restore', 'Restore Purchases', function () { panel('One moment…'); I.restore().then(function (r) { panel(res[r]); }); });
    if (G.s && G.mode !== 'title') add('p_new', 'Start over', function () { const y = confirmNew; confirmNew = Date.now(); if (Date.now() - y < 6000) { confirmNew = 0; LH.restart(); } else panel('Tap “Start over” again to erase this game.'); });
    if (LH.LINKS && LH.LINKS.privacy) add('p_priv', 'Privacy policy', function () { window.open(LH.LINKS.privacy, '_blank'); });
    b.insertAdjacentHTML('beforeend', '<p class="small">One-time purchase. No ads, no subscriptions, no data collected. Plays offline.</p>'); d.appendChild(b); d.appendChild(rb('', 'b_red close', 'close', U.close, 'Close')); show('parents', d);
  }; let confirmNew = 0;
  LH.onFull = function () { if (G.s) { T.autoGates(G.s, LH.full()); G.save(); if (G.mode === 'play') G.refresh(); } };
})();
