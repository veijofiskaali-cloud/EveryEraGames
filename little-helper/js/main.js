'use strict';
/* Start, main loop, screens in order. */
(function () {
  const LH = window.LH, G = LH.game, U = LH.ui, T = LH.state, au = LH.audio;
  LH.LINKS = { privacy: '' }; /* outside address shown to parents (behind the gate) when filled in */
  LH.faces = {}; let t0 = 0, saved = null;
  const q = /[?&]speed=(\d+)/.exec(location.search); if (q && !LH.iap.native) G.speed = Math.max(1, Math.min(20, +q[1]));
  const need = Object.keys(LH.PEOPLE).map(function (k) { return new Promise(function (ok) { const i = new Image(); i.onload = i.onerror = function () { if (i.width) LH.faces[k] = i; ok(); }; i.src = 'ui/f_' + k + '.png'; }); });
  function frame(t) {
    const dt = Math.min(.05, (t - t0) / 1000 || 0); t0 = t; try { if (G.speed > 1) { for (let i = 0; i < G.speed; i++) G.update(1 / 60); } else G.update(dt); G.draw(); } catch (e) { LH.lastError = e; if (window.console) console.error(e); }
    requestAnimationFrame(frame);
  }
  LH.play = function () {
    saved = saved || T.load(); G.s = saved;
    if (!saved.hero) { U.choose(function (h) { saved.hero = h; T.save(saved); intro(); }); return; } if (!saved.intro) { intro(); return; } enter();
  };
  function intro() { U.story([['intro1', 'n_intro1', 'yay'], ['intro2', 'n_intro2', 'whoosh'], ['intro3', 'n_intro3', 'star']], function () { saved.intro = true; T.save(saved); enter(); }); }
  function enter() { G.mode = 'play'; G.begin(saved); U.close(); U.hud(); au.preload(['pick', 'pop', 'coin', 'hop', 'tap', 'yay', 'star', 'ask', 'hammer', 'munch', 'splash', 'whistle']); setTimeout(function () { G.hint(true); }, 700); }
  LH.restart = function () { const o = G.s, s = T.fresh(); s.music = o.music; s.sound = o.sound; saved = s; G.s = s; T.save(s); U.title(); };
  function resize() { G.resize(); U.place(); }
  G.init(document.getElementById('world')); U.build(); LH.input.bind(document.getElementById('pad')); LH.input.onTap = G.tap; LH.input.onAct = G.act; resize(); window.addEventListener('resize', resize); window.addEventListener('orientationchange', function () { setTimeout(resize, 250); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }); document.addEventListener('contextmenu', function (e) { e.preventDefault(); }); document.addEventListener('touchmove', function (e) { if (!(e.target.closest && e.target.closest('.body'))) e.preventDefault(); }, { passive: false });
  window.addEventListener('pagehide', G.save); document.addEventListener('visibilitychange', function () { if (document.hidden) { G.save(); LH.input.reset(); } });
  let tries = 0; const go = function () { U.loading(0); Promise.all([G.load(U.loading)].concat(need)).then(function () { U.title(); LH.ready = true; requestAnimationFrame(frame); }, function () { if (tries++ < 5) setTimeout(go, 1500); }); }; go();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && !LH.iap.native) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
