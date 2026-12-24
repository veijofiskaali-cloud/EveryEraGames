'use strict';
/* Synttärijuhlat: sytytä kynttilät, laula, puhalla, riemuitse. Kakku piirretään kerran omaan kerrokseensa; joka ruudulla päivitetään vain liekit, savu ja serpentiini. */
(function () {
  const PA = KK.party = { phase: '' }, reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let P = null, cv = null, g = null, still = null, glow = null, raf = 0, dpr = 1, k = 1, ox = 0, oy = 0, dim = 0, bits = [], smoke = [], last = 0, slow = 0, mic = null, down = false, timers = [];
  const now = function () { return Date.now(); }, later = function (f, ms) { timers.push(setTimeout(f, ms)); };

  /* Kakku juhliin: puuttuvat kynttilät lisätään iän mukaan */
  PA.start = function (cake, o) {
    PA.stop(); const p = o || {}, a = JSON.parse(JSON.stringify(cake)); a.cut = false; if (!a.color && a.type !== 0) a.color = KK.defaultColor(a.type);
    if (!KK.candles(a).length) KK.candleSpots(a, p.age || 5).forEach(function (s, i) { a.decos.push({ can: 'raita', c: i % 6, x: a.rotation ? 600 - s.x : s.x, y: s.y }); });
    const who = p.who === undefined || p.who === null ? null : p.who, all = KK.WHO.map(function (w, i) { return i; }).filter(function (i) { return i !== who; }).sort(function () { return Math.random() - .5; }).sort(function (x, y) { return (KK.S.hearts[y] || 0) - (KK.S.hearts[x] || 0); });
    P = { a: a, who: who, id: p.id || a.albumId || null, guests: (who === null ? [] : [who]).concat(all).slice(0, 4), flames: KK.candles(a).map(function (d) { return Object.assign(KK.wick(a, d), { lit: 0, t: 0, seed: Math.random() * 6 }); }), pay: !!p.pay };
    PA.phase = 'light'; dim = 0; bits = []; smoke = []; KK.stage.release(); KK.act.go('party');
    KK.speak('Sytytä kynttilät!');
  };
  PA.cake = function () { return P && P.a; };
  PA.lit = function () { return P ? P.flames.filter(function (f) { return f.lit; }).length : 0; };
  PA.toScreen = function (x, y) { return { x: (x * k + ox) / dpr, y: (y * k + oy) / dpr }; };
  PA.stop = function () { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; if (PA.phase) KK.musicStop(); PA.phase = ''; P = null; stopMic(); [cv, still].forEach(function (c) { if (c) c.width = c.height = 1; }); if (cv) cv.remove(); const st = KK.$('partystage'); if (st) { st.parentNode.kkHtml = null; st.remove(); } };

  KK.views.party = function () {
    const app = KK.$('app'); if (!P) { KK.act.home(); return; }
    if (!KK.$('partystage')) {
      app.kkHtml = null; app.innerHTML = '<div class="partystage" id="partystage"><div class="partybg"></div><div class="guests">' + P.guests.map(function (f, i) { return '<div class="guest g' + i + '"><img class="calm" alt="" src="' + KK.asset('img/cust_' + f + '.png') + '"><img class="glad" alt="" src="' + KK.asset('img/custh_' + f + '.png') + '"></div>'; }).join('') + '</div><div class="partyfront"></div><div class="partytitle" id="partytitle" role="status"></div><div class="partyact" id="partyact"></div></div>';
      document.querySelector('.partybg').style.backgroundImage = 'url("' + KK.asset('img/party.jpg') + '")'; document.querySelector('.partyfront').style.backgroundImage = 'url("' + KK.asset('img/party_front.png') + '")';
      cv = document.createElement('canvas'); cv.id = 'partyCanvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Juhlakakku ja kynttilät'); g = cv.getContext('2d'); KK.$('partystage').insertBefore(cv, KK.$('partytitle')); bind(); PA.resize();
    }
    const ph = PA.phase, B = KK.B, st = KK.$('partystage'); st.className = 'partystage ' + ph;
    KK.put(KK.$('partytitle'), ph === 'light' ? '🕯️ Sytytä kynttilät!' : ph === 'sing' ? '🎵 Paljon onnea vaan!' : 'Hurraa! 🎉');
    KK.put(KK.$('partyact'), ph === 'light' ? B('partyLight', null, '🔥 Sytytä', 'primary big') : ph === 'sing' ? B('partyBlow', null, '💨 Puhalla!', 'primary big blow') : B('partyPhoto', null, '📸 Kuva', 'big') + B('partyAgain', null, '🔄 Uudestaan', 'big') + B('newCake', null, '🎂 Uusi kakku', 'primary big'));
  };
  // Vieraat istuvat pöydän takana: pöydän takareunan korkeus kuvan alareunasta 5 %:n välein vasemmalta keskelle (kuva on symmetrinen, 1120 × 812).
  const EDGE = [.335, .37, .398, .417, .432, .443, .452, .459, .463, .466, .467];
  function edge(u) { const q = Math.max(0, Math.min(10, (u > .5 ? 1 - u : u) * 20)), i = Math.min(9, Math.floor(q)); return EDGE[i] + (EDGE[i + 1] - EDGE[i]) * (q - i); }
  function seat(w, h) {
    const iw = Math.max(w, h * 1120 / 812), ih = iw * 812 / 1120, u = function (x) { return (x + (iw - w) / 2) / iw; };
    document.querySelectorAll('.guest').forEach(function (e) { const l = e.offsetLeft, q = e.offsetWidth; e.style.bottom = Math.round(Math.min(edge(u(l + q * .1)), edge(u(l + q * .9))) * ih - 18) + 'px'; });
  }
  PA.resize = function () {
    const st = KK.$('partystage'); if (!st || !P || !cv) return; const w = Math.max(50, st.clientWidth), h = Math.max(50, st.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(w, h)); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    seat(w, h);
    const v = KK.cakeView(P.a), foot = 92, s = Math.min(w * (w > h ? .56 : .9) / v[2], (h - foot - 66) / v[3], 2.2); k = s * dpr; ox = (w / 2 - (v[0] + v[2] / 2) * s) * dpr; oy = (h - foot - Math.max(0, h - foot - 66 - v[3] * s) * (w > h ? .1 : .3) - (v[1] + v[3]) * s) * dpr;
    if (!still) still = document.createElement('canvas'); still.width = cv.width; still.height = cv.height; const me = P;
    KK.need(KK.cakeNames(P.a).concat(['flame', 'confetti']), function () { if (P !== me || still.width !== cv.width) return; const c = still.getContext('2d'); c.setTransform(k, 0, 0, k, ox, oy); c.imageSmoothingQuality = 'high'; KK.drawCake(c, P.a, {}); P.ready = true; loop(); });
  };
  function glowSprite() { if (glow) return glow; glow = document.createElement('canvas'); glow.width = glow.height = 128; const x = glow.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,130,.75)'); q.addColorStop(.35, 'rgba(255,176,80,.28)'); q.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return glow; }
  function loop() { if (!raf && P) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }
  function draw() {
    if (!P || !cv || !cv.isConnected || !P.ready) return; const t = now(), dt = Math.min(60, t - (last || t)); last = t; if (dt > 34) slow = Math.min(40, slow + 1); else if (slow) slow -= .25;
    const W = cv.width, H = cv.height, goal = PA.phase === 'sing' ? .62 : PA.phase === 'light' ? .3 : 0; dim += (goal - dim) * Math.min(1, dt / 350);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(still, 0, 0);
    const cx = P.flames.reduce(function (n, f) { return n + f.x; }, 0) / P.flames.length, cy = P.flames.reduce(function (n, f) { return n + f.y; }, 0) / P.flames.length, lit = P.flames.filter(function (f) { return f.lit; }).length / P.flames.length;
    if (dim > .01) { const q = g.createRadialGradient(cx * k + ox, (cy + 60) * k + oy, 40 * k, cx * k + ox, (cy + 60) * k + oy, 420 * k); q.addColorStop(0, 'rgba(26,12,52,' + dim * (1 - lit * .8) * .8 + ')'); q.addColorStop(1, 'rgba(26,12,52,' + dim + ')'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    g.setTransform(k, 0, 0, k, ox, oy); const fl = KK.sprite('flame'), gs = glowSprite();
    P.flames.forEach(function (f) {
      if (!f.lit) return; const age = Math.min(1, (t - f.t) / 260), w = 1 + .09 * Math.sin(t / 90 + f.seed) + .05 * Math.sin(t / 37 + f.seed * 3), s = 44 * age, sway = Math.sin(t / 240 + f.seed) * .07;
      g.globalCompositeOperation = 'lighter'; const r = (54 + 6 * w) * age; g.drawImage(gs, f.x - r, f.y - 14 - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
      if (fl) { g.save(); g.translate(f.x, f.y + 4); g.rotate(sway); g.drawImage(fl, -s / 2 * (2 - w), -s * .8 * w, s * (2 - w), s * w); g.restore(); }
    });
    smoke = smoke.filter(function (s) { const q = (t - s.t) / s.life; if (q >= 1) return false; if (q < 0) return true; const r = 5 + q * 17, x = s.x + Math.sin(q * 5 + s.seed) * 9, y = s.y - q * 78, al = (1 - q) * .42, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(240,236,246,' + al + ')'); gr.addColorStop(1, 'rgba(240,236,246,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); return true; });
    const im = KK.sprite('confetti'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    bits = bits.filter(function (b) { b.vy += .00045 * dt; b.vx *= .995; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y > H / dpr + 40) return false; if (im) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, .35 + .65 * Math.abs(Math.cos(b.r * 1.7))); g.drawImage(im, (b.i % 4) * 80, Math.floor(b.i / 4) * 80, 80, 80, -b.s / 2, -b.s / 2, b.s, b.s); g.restore(); } return true; });
    if (dim > .01 || goal || bits.length || smoke.length) loop();
  }
  const each = function (l, gap, f) { l.forEach(function (x, i) { if (i === 0) f(x); else later(function () { if (P) f(x); }, i * gap); }); };
  function light(f) { if (f.lit || PA.phase !== 'light') return; f.lit = 1; f.t = now(); KK.sfx('match'); loop(); if (P.flames.every(function (q) { return q.lit; })) later(sing, 650); }
  function sing() { if (!P || PA.phase !== 'light') return; PA.phase = 'sing'; KK.render(); KK.music('synttarilaulu'); later(function () { if (PA.phase === 'sing') KK.speakQuiet('Puhalla kynttilät!'); }, KK.musicOn() ? 14500 : 1200); startMic(); }
  function blow(f) { if (!f.lit || PA.phase !== 'sing') return; f.lit = 0; for (let i = 0; i < 3; i++) smoke.push({ x: f.x, y: f.y - 8, t: now() + i * 130, life: 1300, seed: f.seed + i }); KK.sfx('blow'); loop(); if (P.flames.every(function (q) { return !q.lit; })) later(cheer, 350); }
  PA.blowSome = function (part) { if (!P) return; const l = P.flames.filter(function (f) { return f.lit; }); each(l.slice(0, Math.max(1, Math.ceil(P.flames.length * part))), 70, blow); };
  function burst(n, x, y, sp) { const m = Math.round((reduced ? n * .3 : n) * (slow > 12 ? .5 : 1)); for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.9, v = sp * (.45 + Math.random() * .75); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .012, i: i % 8, s: 20 + Math.random() * 16 }); } last = now(); loop(); }
  function cheer() {
    if (!P || PA.phase !== 'sing') return; PA.phase = 'done'; stopMic(); const S = KK.S, w = cv.width / dpr, h = cv.height / dpr;
    /* Juhlakuva albumiin: samasta kakusta jää yksi kuva, nyt juhlahuoneessa ja kynttilöiden kanssa */
    const old = S.gallery.filter(function (x) { return x.id === P.id; })[0], c = P.a; c.albumId = P.id; const e = KK.toAlbum(c, { party: true, who: P.who, date: old ? old.date : new Date().toLocaleDateString('fi-FI') }); P.id = e.id;
    if (P.pay) { P.pay = false; S.coins += 2; KK.header(); later(function () { KK.sfx('coin'); }, 1500); }
    KK.saveNow(); KK.render(); KK.music('hurraa'); KK.sfx('fanfare'); burst(46, w * .2, h * .75, .95); burst(46, w * .8, h * .75, .95); later(function () { burst(40, w * .5, h * .4, .7); }, 900); later(function () { burst(26, w * .3, h * .6, .85); burst(26, w * .7, h * .6, .85); }, 2000);
    later(function () { KK.makeThumb(e); }, 2600); later(function () { KK.speakQuiet(P && P.who !== null ? KK.WHO[P.who].thanks : 'Hurraa! Hyvää syntymäpäivää!'); }, 3400);
  }
  KK.act = KK.act || {};
  Object.assign(KK.act, {
    partyLight: function () { if (P) each(P.flames.filter(function (f) { return !f.lit; }), 170, light); },
    partyBlow: function () { PA.blowSome(.34); },
    partyPhoto: function () { if (!P) return; KK.flash(); KK.exportPhoto(P.a, { party: true }, KK.photoDone); },
    partyAgain: function () { if (P) PA.start(P.a, { who: P.who, id: P.id }); }
  });
  /* Kosketus: napautus tai pyyhkäisy liekin yli */
  function touch(x, y) { const r = cv.getBoundingClientRect(), vx = ((x - r.left) * dpr - ox) / k, vy = ((y - r.top) * dpr - oy) / k; if (!P) return; P.flames.forEach(function (f) { if (Math.abs(f.x - vx) < 24 && vy > f.y - 46 && vy < f.y + 62) { if (PA.phase === 'light' && !f.lit) light(f); else if (PA.phase === 'sing') blow(f); } }); }
  function bind() {
    const pe = !!window.PointerEvent, pt = function (e) { return e.changedTouches ? e.changedTouches[0] : e; };
    const on = function (n, f) { cv.addEventListener(n, function (e) { if (e.cancelable && n[0] === 't') e.preventDefault(); f(pt(e)); }, { passive: false }); };
    on(pe ? 'pointerdown' : 'touchstart', function (e) { down = true; touch(e.clientX, e.clientY); }); on(pe ? 'pointermove' : 'touchmove', function (e) { if (down) touch(e.clientX, e.clientY); });
    (pe ? ['pointerup', 'pointercancel'] : ['touchend', 'touchcancel']).forEach(function (n) { on(n, function () { down = false; }); });
  }
  /* Mikrofoni on vapaaehtoinen ja oletuksena pois. Ääntä ei tallenneta eikä lähetetä: siitä luetaan vain voimakkuus. */
  function startMic() {
    if (!KK.S.mic || mic || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !KK.audio()) return; const me = P;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      const halt = function () { st.getTracks().forEach(function (x) { x.stop(); }); }; if (P !== me || PA.phase !== 'sing') { halt(); return; }
      const c = KK.audio(), src = c.createMediaStreamSource(st), an = c.createAnalyser(), d = new Uint8Array(512); an.fftSize = 512; src.connect(an); let hot = 0;
      const id = setInterval(function () { an.getByteTimeDomainData(d); let s = 0; for (let i = 0; i < d.length; i++) s += (d[i] - 128) * (d[i] - 128); if (Math.sqrt(s / d.length) > 26) hot++; else hot = 0; if (hot >= 3) { hot = 0; PA.blowSome(.34); } }, 60); mic = function () { clearInterval(id); src.disconnect(); halt(); };
    }).catch(function () { /* ilman lupaa puhalletaan sormella */ });
  }
  function stopMic() { if (mic) { mic(); mic = null; } }
  let rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (P) { P.ready = false; PA.resize(); } }, 80); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && P) { last = now(); loop(); } });
})();
