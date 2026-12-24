'use strict';
/* Touch and mouse. iOS 12 has no Pointer Events, so plain touch events; every finger is followed on its own. */
(function () {
  const LH = window.LH, R = 62, I = LH.input = { x: 0, y: 0, stick: null, tap: null, onTap: null, home: { x: 0, y: 0 }, enabled: false }; const keys = {};
  I.reset = function () { I.stick = null; I.x = I.y = 0; Object.keys(keys).forEach(function (k) { keys[k] = false; }); };
  function down(id, x, y) {
    LH.audio.unlock(); if (!I.enabled) return; const w = window.innerWidth, h = window.innerHeight;
    const nearHome = Math.hypot(x - I.home.x, y - I.home.y) < 120;
    if (!I.stick && (nearHome || (x < w * .42 && y > h * .42))) { I.stick = { id: id, x: nearHome ? I.home.x : x, y: nearHome ? I.home.y : y, x0: x, y0: y, t: Date.now(), px: x, py: y, moved: nearHome }; move(id, x, y); return; }
    I.tap = { id: id, x: x, y: y, t: Date.now() };
  }
  function move(id, x, y) {
    const s = I.stick; if (!s || s.id !== id) { if (I.tap && I.tap.id === id && Math.hypot(x - I.tap.x, y - I.tap.y) > 40) I.tap = null; return; }
    s.px = x; s.py = y; if (Math.hypot(x - s.x0, y - s.y0) > 12) s.moved = true; let dx = x - s.x, dy = y - s.y; const d = Math.hypot(dx, dy);
    if (d > R * 1.5) { s.x += dx * (1 - R * 1.5 / d); s.y += dy * (1 - R * 1.5 / d); dx = x - s.x; dy = y - s.y; }
    const m = Math.min(1, d / R); I.x = d > 9 ? dx / d * Math.max(.45, m) : 0; I.y = d > 9 ? dy / d * Math.max(.45, m) : 0; if (d > R * 1.5) { const e = Math.hypot(dx, dy) || 1; I.x = dx / e; I.y = dy / e; }
  }
  function up(id, x, y) {
    if (I.stick && I.stick.id === id) { const s = I.stick; I.stick = null; I.x = I.y = 0; if (!s.moved && Date.now() - s.t < 350 && I.onTap) I.onTap(x, y); return; }
    if (I.tap && I.tap.id === id) { if (I.enabled && I.onTap) I.onTap(I.tap.x, I.tap.y); I.tap = null; }
  }
  I.bind = function (el) {
    const each = function (e, f) { e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) { const t = e.changedTouches[i]; f(t.identifier, t.clientX, t.clientY); } };
    const opt = { passive: false }; let touched = 0;
    el.addEventListener('touchstart', function (e) { touched = Date.now(); each(e, down); }, opt); el.addEventListener('touchmove', function (e) { each(e, move); }, opt); el.addEventListener('touchend', function (e) { each(e, up); LH.audio.unlock(); }, opt); el.addEventListener('touchcancel', function (e) { each(e, function (id) { if (I.stick && I.stick.id === id) { I.stick = null; I.x = I.y = 0; } I.tap = null; }); }, opt);
    el.addEventListener('mousedown', function (e) { if (Date.now() - touched > 700) down('m', e.clientX, e.clientY); }); window.addEventListener('mousemove', function (e) { move('m', e.clientX, e.clientY); }); window.addEventListener('mouseup', function (e) { up('m', e.clientX, e.clientY); });
  };
  const K = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' };
  window.addEventListener('keydown', function (e) { if (K[e.key]) keys[K[e.key]] = true; else if ((e.key === ' ' || e.key === 'Enter') && I.enabled && !e.repeat && I.onAct) { e.preventDefault(); I.onAct(); } });
  window.addEventListener('keyup', function (e) { if (K[e.key]) keys[K[e.key]] = false; }); window.addEventListener('blur', I.reset);
  I.vec = function () { let x = I.x, y = I.y; if (!I.stick) { x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); y = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } } return [x, y]; };
})();
