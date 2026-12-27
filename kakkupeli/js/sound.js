'use strict';
/* Tehosteet syntetisoidaan Web Audiolla, musiikki on MP3-tiedostoina (src/audio). Konteksti luodaan ja avataan vasta ensimmäisellä kosketuksella. */
(function () {
  let ctx = null, out = null, noiseBuf = null, unlocked = false;
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!ctx) {
        ctx = new AC();
        const comp = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = .8; out.connect(comp); comp.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
      if (!unlocked) { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); unlocked = true; }
    } catch (e) { /* ääni ei ole välttämätön */ }
  }
  ['touchend', 'pointerup', 'mousedown', 'keydown'].forEach(function (n) { document.addEventListener(n, unlock, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    const p = document.hidden ? ctx.suspend() : ctx.resume(); if (p && p.catch) p.catch(function () {});
    if (document.hidden && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  function note(f, at, dur, vol, type, f2) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .03);
  }
  function hiss(at, dur, vol, f1, f2, q) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q || 1.2; b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
  }
  function bell(f, at, vol) { note(f, at, .9, vol, 'sine'); note(f * 2.76, at, .45, vol * .35, 'sine'); note(f * 5.4, at, .2, vol * .16, 'sine'); }
  const FX = {
    good: function () { note(523, 0, .2, .13); note(654, .1, .24, .13); },
    bad: function () { note(330, 0, .18, .1); note(277, .12, .24, .1); },
    tap: function () { note(700, 0, .07, .07, 'triangle', 520); },
    pop: function () { note(420, 0, .11, .16, 'sine', 900); },
    remove: function () { note(760, 0, .12, .1, 'sine', 330); },
    crack: function () { hiss(0, .05, .5, 3200, 1800, 1); hiss(.06, .07, .35, 2400, 1200, 1); },
    drop: function () { note(260, 0, .16, .2, 'sine', 120); hiss(.02, .14, .12, 900, 400); },
    whisk: function () { hiss(0, .16, .16, 1400, 2600, 2.4); note(1900 + Math.random() * 500, .03, .05, .018, 'triangle'); },
    pour: function () { hiss(0, .55, .16, 500, 1100, 3); note(180, 0, .5, .08, 'sine', 330); },
    oven: function () { note(150, 0, .2, .14, 'square', 95); hiss(.05, .7, .1, 300, 900, .8); },
    ding: function () { bell(1568, 0, .16); bell(1568, .22, .13); },
    lift: function () { hiss(0, .35, .14, 500, 2600, 1.4); note(523, .3, .2, .12); note(784, .4, .3, .12); },
    match: function () { hiss(0, .3, .2, 2600, 5200, 1.1); note(620, .05, .12, .05, 'triangle', 980); },
    blow: function () { hiss(0, .38, .22, 900, 320, .9); },
    shutter: function () { hiss(0, .05, .4, 4200, 2400, 1); hiss(.09, .06, .3, 2600, 1500, 1); },
    coin: function () { [0, .13, .26].forEach(function (d) { note(988, d, .07, .09, 'triangle'); note(1319, d + .06, .22, .1, 'triangle'); }); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * .12, i === 3 ? .7 : .2, .12, 'triangle'); note(f / 2, i * .12, .25, .07); }); [784, 659].forEach(function (f) { note(f, .36, .7, .07, 'triangle'); }); }
  };
  KK.sfx = function (name) { if (!KK.S.sound || !ctx || !FX[name]) return; try { FX[name](); } catch (e) { /* ohita */ } };

  /* Musiikki: kerrallaan yksi kappale muistissa. Avataan vasta, kun äänikonteksti on herännyt. */
  let song = null, want = null, songGain = null;
  KK.LOOP = 55.38462; /* silmukan pituus, audio/compose.py */
  KK.audio = function () { return ctx; };
  KK.musicOn = function () { return !!(ctx && KK.S.sound && KK.S.music); };
  KK.music = function (name, loop) {
    if (want === name && song) return; KK.musicStop(); want = name; if (!KK.musicOn()) return;
    const inline = window.KK_INLINE && window.KK_INLINE['audio/' + name + '.mp3'];
    fetch(inline ? KK.asset('audio/' + name + '.mp3') : 'audio/' + name + '.mp3').then(function (q) { return q.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); }).then(function (buf) {
      if (want !== name || song || !KK.musicOn()) return; song = ctx.createBufferSource(); songGain = window.__eegReg(ctx.createGain()); song.buffer = buf; song.loop = !!loop; if (loop && buf.duration > KK.LOOP + .2) { song.loopStart = .1; song.loopEnd = .1 + KK.LOOP; } songGain.gain.value = loop ? .16 : .7; song.connect(songGain); songGain.connect(out); song.start(0);
      const me = song; song.onended = function () { if (song === me) song = null; };
    }).catch(function () { /* musiikki ei ole välttämätön */ });
  };
  KK.musicStop = function () { want = null; if (!song) return; const s = song, v = songGain, t = ctx.currentTime; song = null; try { v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(.0001, t + .35); s.stop(t + .4); } catch (e) { /* jo loppunut */ } };
  /* Taustamusiikki leipomossa; juhlissa soi oma kappaleensa */
  KK.ambient = function () { if (KK.screen === 'party') return; if (KK.musicOn()) KK.music('leipomo', true); else if (song) KK.musicStop(); };
  ['touchend', 'pointerup', 'mousedown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { if (ctx && !song && !want) KK.ambient(); }, { passive: true }); });

  let voice = null;
  function findVoice() { try { const v = window.speechSynthesis.getVoices(); voice = v.filter(function (x) { return /^fi/i.test(x.lang); })[0] || null; } catch (e) { voice = null; } }
  if ('speechSynthesis' in window) { findVoice(); try { window.speechSynthesis.addEventListener('voiceschanged', findVoice); } catch (e) { window.speechSynthesis.onvoiceschanged = findVoice; } }
  KK.speak = function (text) {
    if (!KK.S.voice || !('speechSynthesis' in window)) return;
    try {
      if (!voice) findVoice();
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'fi-FI'; u.rate = .86; if (voice) u.voice = voice;
      KK.lastUtterance = u; window.speechSynthesis.speak(u);
    } catch (e) { /* puhe ei ole välttämätön */ }
  };
  /* Puhe, joka ei katkaise laulua: soitetaan vain, jos puhe on päällä */
  KK.speakQuiet = function (t) { if (songGain && song) try { songGain.gain.setTargetAtTime(.35, ctx.currentTime, .2); } catch (e) { /* ohita */ } KK.speak(t); };
  KK.hush = function () { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
})();
