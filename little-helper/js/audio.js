'use strict';
/* Sound: Web Audio, started by the first touch (iOS). One narrator line at a time, music ducks under speech. */
(function () {
  const LH = window.LH, LOOP = { village: 68.57143, forest: 68.57143, sea: 49.65517, parade: 32 };
  const A = LH.audio = { ready: false, music: true, sound: true, said: [] }; let ctx = null, mg = null, sg = null, vg = null, cur = null, want = '', voice = null, queue = [], token = 0; const buf = {}, wait = {}, KEEP = 40; let kept = []; /* short sounds kept decoded; oldest dropped so memory stays bounded */
  function load(url) {
    if (buf[url]) return Promise.resolve(buf[url]); if (wait[url]) return wait[url];
    wait[url] = new Promise(function (ok, no) {
      const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
      x.onload = function () { if (x.status && x.status >= 400 || !x.response) { no(new Error(url)); return; } ctx.decodeAudioData(x.response, function (b) { if (b.duration < 20 && !buf[url]) { buf[url] = b; kept.push(url); if (kept.length > KEEP) delete buf[kept.shift()]; } ok(b); }, no); }; x.onerror = no; x.send();
    }).then(function (b) { delete wait[url]; return b; }, function (e) { delete wait[url]; throw e; });
    return wait[url];
  }
  A.unlock = function () {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C(); } catch (e) { return; }
      mg = window.__eegReg(ctx.createGain()); sg = ctx.createGain(); vg = ctx.createGain(); mg.gain.value = .34; sg.gain.value = .55; vg.gain.value = 1; mg.connect(ctx.destination); sg.connect(ctx.destination); vg.connect(ctx.destination);
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); A.ready = true; if (want) A.play(want, true); pump();
    }
    if (ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
  };
  function start(b, dst, rate) { const s = ctx.createBufferSource(); s.buffer = b; if (rate) s.playbackRate.value = rate; s.connect(dst); s.start(0); return s; }
  A.fx = function (n, vol, rate) { if (!ctx || !A.sound || document.hidden) return; load('audio/fx/' + n + '.mp3').then(function (b) { if (!A.sound) return; const g = ctx.createGain(); g.gain.value = vol === undefined ? 1 : vol; g.connect(sg); start(b, g, rate); }).catch(function () {}); };
  A.play = function (n, force) {
    if (n === want && !force) return; want = n; const my = ++token; if (!ctx) return; if (cur) { const o = cur; cur = null; const t = ctx.currentTime; o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + 1.2); o.s.stop(t + 1.3); }
    if (!n || !A.music) return;
    load('audio/' + n + '.mp3').then(function (b) { if (my !== token || !A.music) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = Math.min(b.duration, .05 + LOOP[n]); g.gain.value = 0; g.connect(mg); g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1); s.connect(g); s.start(0, .05); cur = { s: s, g: g }; }).catch(function () {});
  };
  /* say(key): queues a line. say(key, true): stops the present line first. */
  A.say = function (k, now) { if (!k) return; A.said.push(k); if (A.said.length > 40) A.said.shift(); if (now) A.hush(); if (queue.indexOf(k) < 0) queue.push(k); if (queue.length > 3) queue.splice(0, queue.length - 3); pump(); };
  A.hush = function () { queue = []; if (voice) { const v = voice; voice = null; v.onended = null; try { v.stop(); } catch (e) { /* already over */ } } duck(false); };
  A.talking = function () { return !!voice || queue.length > 0; };
  function duck(on) { if (ctx) { const t = ctx.currentTime; mg.gain.cancelScheduledValues(t); mg.gain.setValueAtTime(mg.gain.value, t); mg.gain.linearRampToValueAtTime(on ? .13 : .34, t + .25); } }
  function pump() {
    if (!ctx || voice || !queue.length) return; const k = queue.shift(); if (!A.sound) { pump(); return; } const hold = voice = { stop: function () {}, onended: null };
    load('audio/voice/' + k + '.mp3').then(function (b) { if (voice !== hold) return; const s = start(b, vg); voice = s; duck(true); s.onended = function () { if (voice === s) { voice = null; duck(false); setTimeout(pump, 180); } }; }).catch(function () { if (voice === hold) { voice = null; pump(); } });
  }
  A.setMusic = function (on) { A.music = on; const w = want; want = ''; A.play(w, true); };
  A.setSound = function (on) { A.sound = on; if (!on) A.hush(); };
  A.preload = function (l) { if (ctx) l.forEach(function (n) { load('audio/fx/' + n + '.mp3').catch(function () {}); }); };
  document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) { if (ctx.suspend) ctx.suspend(); } else if (ctx.resume) ctx.resume(); });
})();
