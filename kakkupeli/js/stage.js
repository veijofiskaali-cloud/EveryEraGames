'use strict';
/* Työpöydän canvas: kulho, vuoka, uuni ja koristeltava kakku. */
(function () {
  const ST = KK.stage = { busy: false };
  let cv = null, g = null, bench = null, cur = null, prev = null, key = '', fadeStart = 0, anims = [], raf = 0, k = 1, ox = 0, oy = 0, dpr = 1, marksDrawn = 0;
  const whisk = { x: 0, y: 0, tx: 0, ty: 0, a: 0 };
  const FADE = 300;
  const now = function () { return Date.now(); };
  const ease = function (p) { return 1 - Math.pow(1 - p, 3); };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function view(a) { return a.step < 2 ? [60, 24, 480, 402] : a.step === 2 ? [60, 128, 480, 300] : a.step === 3 ? [50, 4, 500, 384] : KK.cakeView(a); }
  function panShape(a) { return KK.TYPES[a.type].special ? 'round' : a.mold === 1 ? 'heart' : a.mold === 2 ? 'star' : a.type === 0 ? 'ring' : 'round'; }
  const tool = function () { return KK.has('mixer') ? 'mixer' : 'whisk'; }, oven = function (on) { return 'oven' + ((KK.has('oven') ? 2 : 0) + (on ? 1 : 0)); };
  const IN = ['in_flour', 'in_egg', 'in_butter', 'in_milk'];

  /* Staattinen kerros: kuvien nimet alimmasta ylimpään */
  function layers(a) {
    if (a.step < 2) {
      if (a.mix > 0) return ['bowl', 'batter_' + a.flavor + '_' + (a.mix > KK.mixNeed() * .75 ? 2 : a.mix > KK.mixNeed() * .375 ? 1 : 0)];
      return ['bowl'].concat([3, 0, 2, 1].filter(function (i) { return a.ingredients.includes(i); }).map(function (i) { return IN[i]; }));
    }
    if (a.step === 2) { const s = panShape(a); return a.poured ? ['pang_' + s, 'panb_' + s + '_' + a.flavor] : [(a.greased ? 'pang_' : 'pan_') + s]; }
    if (a.step === 3) return a.bakeAt ? [oven(1)] : [oven(0), 'rise_' + a.flavor + '_off'];
    return KK.cakeLayers(a, { naked: a.step === 4, preview: a.step === 5 });
  }
  /* Kuvat, joita seuraava vaihe tarvitsee: ladataan ennakkoon */
  function upcoming(a) {
    if (a.step === 0) return [tool(), 'batter_' + a.flavor + '_0', 'eggcrack'];
    if (a.step === 1) return ['batter_' + a.flavor + '_1', 'batter_' + a.flavor + '_2', 'pan_' + panShape(a), 'pang_' + panShape(a)];
    if (a.step === 2) return ['panb_' + panShape(a) + '_' + a.flavor, oven(0), 'rise_' + a.flavor + '_off'];
    if (a.step === 3) return [oven(1)].concat([0, 1, 2, 3].map(function (l) { return 'rise_' + a.flavor + '_' + l; }));
    if (a.step === 4) return a.type === 0 ? ['flip_' + KK.shapeOf(a)] : [];
    return [];
  }
  function dynamicNames(a) {
    if (a.step === 0 && a.cracked && !a.ingredients.includes(1)) return ['eggcrack'];
    if (a.step === 1) return [tool()];
    if (a.step === 4 && a.type === 0) return ['flip_' + KK.shapeOf(a)];
    return [];
  }

  ST.mount = function (el) {
    bench = el; if (!cv) { cv = document.createElement('canvas'); cv.id = 'cakeCanvas'; g = cv.getContext('2d'); bind(); }
    if (cv.parentNode !== el) { id = null; drag = null; painting = stirring = false; el.insertBefore(cv, el.firstChild); }
    ST.resize();
  };
  ST.resize = function () {
    if (!cv || !bench || !bench.isConnected) return;
    const w = Math.max(50, bench.clientWidth), h = Math.max(50, bench.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(w, h));
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; key = ''; fadeStart = 0;
      [cur, prev].forEach(function (c) { if (c) { c.width = W; c.height = H; } });
    }
    ST.draw();
  };
  function fit(a) {
    const v = view(a), h = cv.height / dpr, w = cv.width / dpr, pad = bench.classList.contains('hasaction') ? 78 : 12, top = 30;
    const s = Math.min((w - 12) / v[2], (h - pad - top) / v[3]);
    k = s * dpr; ox = (w / 2 - (v[0] + v[2] / 2) * s) * dpr; oy = (h - pad - (v[1] + v[3]) * s - Math.max(0, (h - pad - top - v[3] * s) * .3)) * dpr;
  }
  function world(c) { c.setTransform(k, 0, 0, k, ox, oy); c.imageSmoothingQuality = 'high'; }
  function clear(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); }

  function compose(a, names, nk) {
    const same = nk.split('|')[0] === key.split('|')[0];
    if (!cur) { [cur, prev] = [0, 1].map(function () { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; }); }
    if (key && same && !reduced) { const t = cur; cur = prev; prev = t; fadeStart = now(); } else fadeStart = 0;
    const c = cur.getContext('2d'); clear(c); world(c);
    names.forEach(function (n) { KK.blit(c, n); });
    if (a.step === 6) a.marks.forEach(function (m) { KK.drawMark(c, a, m); });
    marksDrawn = a.marks.length; key = nk;
  }
  /* Uusi merkki piirretään suoraan välimuistiin, ei koko kakkua uudelleen */
  ST.addMark = function (a, m) {
    if (!cur || !KK.sprite(KK.markName(m))) { key = ''; ST.draw(); return; }
    const c = cur.getContext('2d'); world(c); KK.drawMark(c, a, m); marksDrawn = a.marks.length; key = sceneKey(a); ST.draw();
  };
  function sceneKey(a) {
    const m = a.step === 6 ? a.marks.length + ':' + (a.marks.length ? JSON.stringify(a.marks[a.marks.length - 1]) + JSON.stringify(a.marks[0]) : '') + ':' + a.rotation : '';
    return [a.step + ':' + Math.round(k * 1000) + ':' + Math.round(oy), layers(a).join(','), m].join('|');
  }

  ST.anim = function (dur, fn, done) { anims.push({ t: now(), dur: dur, fn: fn, done: done }); loop(); };
  function loop() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; ST.draw(); }); }

  ST.draw = function () {
    const a = KK.S && KK.S.active; if (!cv || !a || !cv.isConnected || KK.screen !== 'game') return;
    fit(a);
    const names = layers(a), need = names.concat(dynamicNames(a), a.step === 6 ? KK.markNames(a) : []), nk = sceneKey(a);
    if (nk !== key) {
      if (KK.ready(need)) { compose(a, names, nk); setTimeout(function () { upcoming(a).forEach(KK.sprite); }, 60); }
      else { KK.need(need, loop); if (key && nk.split('|')[0] !== key.split('|')[0]) { clear(g); bench.classList.add('loading'); return; } }
    }
    if (key === nk) bench.classList.remove('loading');
    clear(g);
    const p = fadeStart ? Math.min(1, (now() - fadeStart) / FADE) : 1;
    if (cur) { if (p < 1 && prev.width === cv.width) { g.drawImage(prev, 0, 0); g.globalAlpha = p; } g.drawImage(cur, 0, 0); g.globalAlpha = 1; }
    world(g);
    let more = p < 1;
    if (a.step === 0) more = drawEgg(a) || more;
    if (a.step === 1) more = drawWhisk() || more;
    if (a.step === 3) more = drawOven(a) || more;
    if (a.step === 4 && a.type === 0 && !ST.lifting) KK.blit(g, 'flip_' + KK.shapeOf(a));
    if (a.step === 6) KK.sortedDecos(a).forEach(function (q) { KK.drawDeco(g, a, q.d, drag && drag.i === q.i && drag.moved); });
    anims = anims.filter(function (an) {
      const q = Math.min(1, (now() - an.t) / an.dur); if (q < 1) { an.fn(q, g, a); return true; }
      if (an.done) setTimeout(an.done, 0); return false;
    });
    if (more || anims.length) loop();
  };

  function drawEgg(a) {
    if (!a.cracked || a.ingredients.includes(1)) return false;
    const img = KK.sprite('eggcrack'); if (!img) return true;
    const w = Math.sin(now() / 180) * .09; g.save(); g.translate(300, 118); g.rotate(w); g.drawImage(img, -58, -58, 116, 116); g.restore(); return true;
  }
  function drawWhisk() {
    whisk.x += (whisk.tx - whisk.x) * .28; whisk.y += (whisk.ty - whisk.y) * .28;
    KK.blit(g, tool(), { dx: whisk.x, dy: whisk.y });
    return Math.abs(whisk.tx - whisk.x) + Math.abs(whisk.ty - whisk.y) > .4;
  }
  function drawOven(a) {
    if (!a.bakeAt) return false;
    const p = Math.max(0, Math.min(1, (now() - a.bakeAt) / KK.bakeMs())), q = ease(p) * 3, lo = Math.min(3, Math.floor(q)), hi = Math.min(3, lo + 1), b = 'rise_' + a.flavor + '_';
    KK.blit(g, b + lo); if (hi !== lo) KK.blit(g, b + hi, { alpha: q - lo });
    const f = .10 + .05 * Math.sin(now() / 130), gr = g.createRadialGradient(300, 235, 10, 300, 235, 190);
    gr.addColorStop(0, 'rgba(255,170,70,' + f + ')'); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(100, 60, 400, 330);
    for (let i = 0; i < 4; i++) {
      const c = ((now() / 2600 + i * .25) % 1), x = 225 + i * 50 + Math.sin(c * 6 + i) * 9, y = 62 - c * 44, r = 10 + c * 15, al = Math.sin(c * Math.PI) * .42 * p, s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, 'rgba(255,255,255,' + al + ')'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return true;
  }
  /* Aines putoaa kulhoon */
  ST.drop = function (emoji) { KK.sprite('icons'); ST.anim(300, function (p, c) { c.save(); c.globalAlpha = 1 - Math.max(0, p - .7) / .3; KK.drawIcon(c, emoji, 300, 60 + 150 * p * p, 84); c.restore(); }); };
  ST.lift = function (done) {
    const a = KK.S.active, n = 'flip_' + KK.shapeOf(a); ST.busy = ST.lifting = true;
    ST.anim(reduced ? 60 : 750, function (p, c) { const wob = p < .3 ? Math.sin(p * 60) * 4 : 0, q = Math.max(0, (p - .3) / .7); KK.blit(c, n, { dx: wob, dy: -190 * q * q, alpha: 1 - Math.max(0, q - .55) / .45 }); }, function () { ST.busy = ST.lifting = false; done(); });
    ST.draw();
  };
  ST.sparkle = function () {
    const pts = []; for (let i = 0; i < 14; i++) pts.push([300 + Math.cos(i * 2.4) * (80 + i * 9), 230 + Math.sin(i * 2.4) * (40 + i * 5), .5 + (i % 3) * .3]);
    if (!reduced) ST.anim(650, function (p, c) { pts.forEach(function (q) { const r = 13 * q[2] * Math.sin(p * Math.PI), x = q[0], y = q[1] - p * 34; c.fillStyle = 'rgba(255,250,225,.95)'; c.beginPath(); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, w = i % 2 ? r * .32 : r; c.lineTo(x + Math.cos(t) * w, y + Math.sin(t) * w); } c.fill(); }); });
  };
  ST.stirStep = function () { whisk.a += .95; whisk.tx = Math.cos(whisk.a) * 74; whisk.ty = Math.sin(whisk.a) * 17 - 6; loop(); };
  /* Vapauttaa työpöydän muistin, kun siirrytään juhliin */
  ST.release = function () { key = ''; anims = []; fadeStart = 0; [cv, cur, prev].forEach(function (c) { if (c) { c.width = c.height = 1; } }); };
  ST.reset = function () { id = null; key = ''; anims = []; ST.busy = ST.lifting = false; drag = null; painting = false; whisk.x = whisk.y = whisk.tx = whisk.ty = 0; };
  ST.dragging = function () { return !!drag || painting || stirring; };

  /* ------------------------------------------------ kosketus */
  let id = null, drag = null, painting = false, stirring = false, last = 0, lastP = null;
  function toView(e) { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * dpr - ox) / k, y: ((e.clientY - r.top) * dpr - oy) / k }; }
  ST.toScreen = function (x, y) { const r = cv.getBoundingClientRect(); return { x: (x * k + ox) / dpr + r.left, y: (y * k + oy) / dpr + r.top }; };
  const r1 = function (n) { return Math.round(n * 10) / 10; };
  function toCake(e, a) { const p = toView(e); return { x: r1(a.rotation ? 600 - p.x : p.x), y: r1(p.y) }; }

  function down(e) {
    const a = KK.S.active; if (!a || ST.busy) return;
    if (a.step === 1) { stirring = true; moveWhisk(e); last = now(); KK.act.stir(); return; }
    if (a.step === 2) { if (!a.poured) KK.act.moldAction(); return; }
    if (a.step === 3) { KK.act.bakeAction(); return; }
    if (a.step === 5) { const q = toCake(e, a); if (KK.nearCake(q.x, q.y, a, 48)) KK.act.advance(); return; }
    if (a.step !== 6) return;
    let p = toCake(e, a); const hit = KK.decoAt(a, p.x, p.y);
    if (hit >= 0) {
      if (KK.tool === 'erase') { KK.checkpoint(); a.decos.splice(hit, 1); KK.sfx('remove'); KK.changed(); return; }
      const d = a.decos[hit]; drag = { i: hit, dx: d.x - p.x, dy: d.y - p.y, moved: false, x: p.x, y: p.y }; return;
    }
    /* poistaessa osuman pitää olla tarkka, muuten lähelle osunut sormi kelpaa */
    const near = KK.tool === 'erase' ? (KK.inCake(p.x, p.y, a) ? p : null) : KK.nearCake(p.x, p.y, a, 24);
    if (!near) { KK.toast('Napauta kakun pintaa.', true); return; }
    p = near;
    if (KK.tool === 'erase') {
      for (let i = a.marks.length - 1; i >= 0; i--) if (Math.hypot(a.marks[i].x - p.x, a.marks[i].y - p.y) < 30) { KK.checkpoint(); a.marks.splice(i, 1); KK.sfx('remove'); break; }
      KK.changed(); return;
    }
    KK.checkpoint();
    if (KK.isPiece(KK.tool)) { KK.addDeco(p); KK.changed(); } else { painting = true; last = now(); lastP = p; KK.addMark(p); }
  }
  function moveWhisk(e) {
    const p = toView(e), x = p.x - 300, y = p.y - 232, l = Math.max(1, Math.hypot(x / 92, y / 24)); whisk.tx = x / l; whisk.ty = Math.min(12, y / l); whisk.a = Math.atan2(whisk.ty, whisk.tx); loop();
  }
  function move(e) {
    const a = KK.S.active; if (!a) return;
    if (stirring && a.step === 1) { moveWhisk(e); if (now() - last > 180) { last = now(); KK.act.stir(); } return; }
    if (a.step !== 6) return;
    const p = toCake(e, a);
    if (drag) {
      const d = a.decos[drag.i]; if (!d) { drag = null; return; }
      if (!drag.moved) { if (Math.hypot(p.x - drag.x, p.y - drag.y) < 5) return; KK.checkpoint(); drag.moved = true; }
      const x = p.x + drag.dx, y = p.y + drag.dy; if (KK.inCake(x, y, a)) { d.x = r1(x); d.y = r1(y); } loop();
    } else if (painting && now() - last > 55 && KK.inCake(p.x, p.y, a) && Math.hypot(p.x - lastP.x, p.y - lastP.y) > (KK.tool === 'paint' ? 5 : 16)) { last = now(); lastP = p; KK.addMark(p); }
  }
  function up() {
    if (stirring) { stirring = false; KK.changed(); }
    if (drag) { const m = drag.moved; drag = null; if (m) { KK.sfx('pop'); KK.changed(); } else loop(); }
    if (painting) { painting = false; KK.changed(); }
  }
  function bind() {
    if (window.PointerEvent) {
      cv.addEventListener('pointerdown', function (e) { if (id !== null || e.button > 0) return; id = e.pointerId; try { cv.setPointerCapture(id); } catch (x) { /* ohita */ } down(e); });
      cv.addEventListener('pointermove', function (e) { if (e.pointerId === id) move(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function (e) { if (e.pointerId === id) { id = null; up(); } }); });
    } else {
      const find = function (l) { for (let i = 0; i < l.length; i++) if (l[i].identifier === id) return l[i]; return null; };
      cv.addEventListener('touchstart', function (e) { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; down(t); }, { passive: false });
      cv.addEventListener('touchmove', function (e) { e.preventDefault(); const t = find(e.changedTouches); if (t) move(t); }, { passive: false });
      ['touchend', 'touchcancel'].forEach(function (n) { cv.addEventListener(n, function (e) { if (find(e.changedTouches)) { id = null; up(); } }); });
      let m = false; cv.addEventListener('mousedown', function (e) { m = true; down(e); }); window.addEventListener('mousemove', function (e) { if (m) move(e); }); window.addEventListener('mouseup', function () { if (m) { m = false; up(); } });
    }
    cv.addEventListener('keydown', function (e) {
      const a = KK.S.active; if (!a || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (ST.busy) return;
      if (a.step === 1) KK.act.mix(); else if (a.step === 2) { if (!a.poured) KK.act.moldAction(); } else if (a.step === 3) KK.act.bakeAction(); else if (a.step === 5) KK.act.advance();
      else if (a.step === 6 && KK.tool !== 'erase') { KK.checkpoint(); const p = KK.keyboardSpot(a); if (KK.isPiece(KK.tool)) KK.addDeco(p); else KK.addMark(p); KK.changed(); }
    });
  }
  let rt; const re = function () { clearTimeout(rt); rt = setTimeout(ST.resize, 60); };
  window.addEventListener('resize', re); window.addEventListener('orientationchange', function () { setTimeout(ST.resize, 350); });
  if (window.ResizeObserver) { let ro = null; const m = ST.mount; ST.mount = function (el) { m(el); if (ro) ro.disconnect(); ro = new ResizeObserver(re); ro.observe(el); }; }
})();
