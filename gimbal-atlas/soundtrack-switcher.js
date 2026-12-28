/* EveryEraGames shared soundtrack switcher (iOS 12 / Safari 12 compatible, ES5).
   Adds a small HUD note button that opens a list: "Game music" + soundtrack tracks.
   When a soundtrack track is chosen, the game's own music is silenced (music buses are
   routed through a duck gain; looping media elements used as music are paused) while
   sound effects keep playing. The choice is remembered per game in localStorage. */
(function () {
  'use strict';
  if (window.__eegSoundtrack) return;
  var CFG = window.EEG_SOUNDTRACK || {};
  var GAME = CFG.game || (location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || 'game');
  var TRACKS = CFG.tracks || [];
  var BASE = CFG.base || '../soundtrack/';
  var KEY = 'eeg_soundtrack_' + GAME;
  var W = window;

  // ---------- audio graph tracking ----------
  var edges = [];           // [src, dest, outputIndex]
  var media = [];           // HTMLMediaElements created or played
  var musicNodes = [];      // registered game music buses
  var ducks = [];           // parallel to musicNodes
  var external = false;     // a soundtrack track is selected
  var AN = W.AudioNode && W.AudioNode.prototype;
  var origConnect = AN && AN.connect;
  var origDisconnect = AN && AN.disconnect;

  function isDuck(n) { for (var i = 0; i < ducks.length; i++) if (ducks[i] === n) return true; return false; }
  function idxOfNode(n) { for (var i = 0; i < musicNodes.length; i++) if (musicNodes[i] === n) return i; return -1; }

  if (AN && origConnect) {
    AN.connect = function (dest, o, i) {
      var r = origConnect.apply(this, arguments);
      try {
        if (dest && !isDuck(this)) {
          var k = idxOfNode(this);
          if (k >= 0 && ducks[k]) {
            // game (re)connected its music bus: route through our duck instead
            try { origDisconnect.call(this, dest); } catch (e1) {}
            origConnect.call(this, ducks[k]);
            origConnect.call(ducks[k], dest);
            edges.push([ducks[k], dest, 0]);
          } else {
            edges.push([this, dest, o || 0]);
          }
        }
      } catch (e2) {}
      return r;
    };
  }
  if (AN && origDisconnect) {
    AN.disconnect = function () {
      try {
        var self = this, a0 = arguments[0];
        for (var j = edges.length - 1; j >= 0; j--) {
          var e = edges[j];
          if (e[0] === self || (idxOfNode(self) >= 0 && ducks[idxOfNode(self)] === e[0])) {
            if (arguments.length === 0 || e[1] === a0) edges.splice(j, 1);
          }
        }
      } catch (e3) {}
      return origDisconnect.apply(this, arguments);
    };
  }

  function trackMedia(m) { if (m && media.indexOf(m) < 0) media.push(m); }
  try {
    var OrigAudio = W.Audio;
    if (OrigAudio) {
      var Wrapped = function (src) {
        var a = arguments.length ? new OrigAudio(src) : new OrigAudio();
        trackMedia(a);
        return a;
      };
      Wrapped.prototype = OrigAudio.prototype;
      try { W.Audio = Wrapped; } catch (e4) {}
    }
    var MP = W.HTMLMediaElement && W.HTMLMediaElement.prototype;
    if (MP && MP.play) {
      var origPlay = MP.play;
      MP.play = function () {
        trackMedia(this);
        if (external && isGameMusicMedia(this)) {
          try { this.pause(); } catch (e5) {}
          try { return W.Promise ? W.Promise.resolve() : undefined; } catch (e6) { return undefined; }
        }
        return origPlay.apply(this, arguments);
      };
    }
  } catch (e7) {}

  function srcOf(m) { return String(m.currentSrc || m.src || m.getAttribute && m.getAttribute('src') || ''); }
  function isGameMusicMedia(m) {
    if (!m || m.__eegOwn) return false;
    var s = srcOf(m);
    if (!s) return false;
    if (/soundtrack\//.test(s)) return false;
    if (CFG.mediaMatch) { try { return new RegExp(CFG.mediaMatch, 'i').test(s); } catch (e) {} }
    if (/(voice|speech|narrat|sfx|\/fx\/|talk|say)/i.test(s)) return false;
    if (m.loop) return true;
    if (/(music|song|theme|track|bgm|tune)/i.test(s)) return true;
    if (m.duration && m.duration > 25 && !/(voice|speech)/i.test(s)) return true;
    return false;
  }

  function registerMusicNode(n) {
    if (!n || !n.context || idxOfNode(n) >= 0) return n;
    var duck;
    try { duck = n.context.createGain(); } catch (e) { return n; }
    var outs = [];
    for (var j = 0; j < edges.length; j++) if (edges[j][0] === n) outs.push(edges[j][1]);
    try { origDisconnect.call(n); } catch (e2) {}
    origConnect.call(n, duck);
    var seen = [];
    for (var k = 0; k < outs.length; k++) {
      if (seen.indexOf(outs[k]) >= 0) continue;
      seen.push(outs[k]);
      try { origConnect.call(duck, outs[k]); edges.push([duck, outs[k], 0]); } catch (e3) {}
    }
    musicNodes.push(n); ducks.push(duck);
    duck.gain.value = external ? 0 : 1;
    return n;
  }
  W.__eegReg = registerMusicNode;
  W.__eegSoundtrack = { nodes: musicNodes, media: media };

  function setExternal(on) {
    external = !!on;
    W.__eegExternalMusic = external;
    for (var i = 0; i < ducks.length; i++) {
      try {
        var g = ducks[i].gain, t = ducks[i].context.currentTime;
        g.cancelScheduledValues(t);
        g.setTargetAtTime(external ? 0 : 1, t, 0.08);
      } catch (e) { try { ducks[i].gain.value = external ? 0 : 1; } catch (e2) {} }
    }
    for (var j = 0; j < media.length; j++) {
      var m = media[j];
      if (external) {
        if (isGameMusicMedia(m) && !m.paused) { m.__eegWasPlaying = true; try { m.pause(); } catch (e3) {} }
      } else if (m.__eegWasPlaying) {
        m.__eegWasPlaying = false;
        try { var p = m.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e4) {}
      }
    }
  }
  // keep game music media paused while an external track is selected (games may restart it)
  setInterval(function () {
    if (!external) return;
    for (var j = 0; j < media.length; j++) {
      var m = media[j];
      if (isGameMusicMedia(m) && !m.paused) { m.__eegWasPlaying = true; try { m.pause(); } catch (e) {} }
    }
    for (var i = 0; i < ducks.length; i++) { if (ducks[i].gain.value > 0.001) { try { ducks[i].gain.value = 0; } catch (e2) {} } }
  }, 700);

  // ---------- player ----------
  var choice = '';
  try { choice = W.localStorage.getItem(KEY) || ''; } catch (e8) {}
  var valid = false;
  for (var q = 0; q < TRACKS.length; q++) if (TRACKS[q].id === choice) valid = true;
  if (!valid) {
    choice = '';
    // optional per-game default soundtrack track (used when nothing valid is remembered)
    if (CFG.defaultTrack) { for (var q2 = 0; q2 < TRACKS.length; q2++) if (TRACKS[q2].id === CFG.defaultTrack) choice = CFG.defaultTrack; }
  }
  var player = null, playingId = '', started = false;
  // Gimbal Atlas: soundtrack playback through WebAudio (sample-accurate gapless looping).
  var actx = null, srcNode = null, gainNode = null, buffers = {}, loadToken = 0, wantPlay = false, offset = 0, startedAt = 0;
  function getCtx() {
    if (!actx) {
      var AC = W.AudioContext || W.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
      gainNode = actx.createGain();
      gainNode.gain.value = typeof CFG.volume === 'number' ? CFG.volume : 0.55;
      gainNode.connect(actx.destination);
    }
    if (actx.state !== 'running') { try { var rr = actx.resume(); if (rr && rr['catch']) rr['catch'](function () {}); } catch (e2) {} }
    return actx;
  }
  function stopSrc() {
    if (!srcNode) return;
    try {
      var len = srcNode.__loopEnd || (srcNode.buffer ? srcNode.buffer.duration : 0);
      if (actx && len > 0) offset = (offset + (actx.currentTime - startedAt)) % len;
    } catch (e) {}
    try { srcNode.stop(); } catch (e2) {}
    try { srcNode.disconnect(); } catch (e3) {}
    srcNode = null;
  }
  function loopEndOf(buf) {
    // drop a few encoder-padding samples at the very end, if any
    try {
      var ch = buf.getChannelData(0), end = ch.length, k = 0;
      while (k < 64 && end - 1 - k >= 0 && Math.abs(ch[end - 1 - k]) < 0.002) k++;
      if (k > 0 && k < 64) return (end - k) / buf.sampleRate;
    } catch (e) {}
    return buf.duration;
  }
  function startBuf(buf) {
    var c = getCtx();
    if (!c || !buf) return;
    stopSrc();
    var s = c.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    var le = loopEndOf(buf);
    s.__loopEnd = le;
    try { s.loopStart = 0; s.loopEnd = le; } catch (e) {}
    s.connect(gainNode);
    var off = offset;
    if (!(off >= 0) || off >= le) off = 0;
    s.start(0, off);
    startedAt = c.currentTime - off;
    srcNode = s;
    player = s;
  }
  function decode(ab, ok, bad) {
    var c = getCtx();
    if (!c) { bad(); return; }
    var done = false;
    function yes(b) { if (!done) { done = true; ok(b); } }
    function no(e) { if (!done) { done = true; bad(e); } }
    try {
      var p = c.decodeAudioData(ab, yes, no);
      if (p && p.then) p.then(yes, no);
    } catch (e) { no(e); }
  }
  function playChoice() {
    if (!choice) { wantPlay = false; stopSrc(); offset = 0; playingId = ''; setExternal(false); return; }
    setExternal(true);
    wantPlay = true;
    var t = null;
    for (var i = 0; i < TRACKS.length; i++) if (TRACKS[i].id === choice) t = TRACKS[i];
    if (!t) return;
    if (playingId !== choice) { offset = 0; stopSrc(); playingId = choice; }
    if (document.hidden) return;
    if (buffers[t.id]) { if (!srcNode) startBuf(buffers[t.id]); return; }
    var id = t.id;
    var token = ++loadToken;
    if (typeof fetch != 'function') return;
    fetch(BASE + t.file).then(function (r) { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); }).then(function (ab) {
      decode(ab, function (buf) {
        buffers[id] = buf;
        for (var k in buffers) if (k !== id && buffers.hasOwnProperty(k)) delete buffers[k];
        if (token === loadToken && choice === id && wantPlay && !document.hidden) startBuf(buf);
      }, function () {});
    })['catch'](function () {});
  }
  function unlock() {
    if (started) { if (actx && actx.state !== 'running') getCtx(); return; }
    started = true;
    if (choice) playChoice();
  }
  var gestureEvents = ['touchend', 'pointerup', 'mousedown', 'keydown', 'click'];
  for (var gi = 0; gi < gestureEvents.length; gi++) document.addEventListener(gestureEvents[gi], unlock, true);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { wantPlay = false; stopSrc(); }
    else if (choice && started) { wantPlay = true; if (actx) getCtx(); playChoice(); }
  });
  W.addEventListener('pagehide', function () { wantPlay = false; stopSrc(); });
  W.addEventListener('pageshow', function () { if (choice && started && !document.hidden) { wantPlay = true; playChoice(); } });

  // ---------- UI ----------
  var btn, menu, open = false, styleEl;
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function addCSS() {
    styleEl = document.createElement('style');
    styleEl.appendChild(document.createTextNode(
      '#eeg-music-btn{position:fixed;z-index:2147483000;width:38px;height:38px;border-radius:19px;background:rgba(28,22,16,.72);' +
      'color:#ffe9b0;border:2px solid rgba(255,225,160,.75);font:22px/34px Georgia,"Times New Roman",serif;text-align:center;' +
      'cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:rgba(0,0,0,0);touch-action:manipulation;' +
      'box-shadow:0 2px 6px rgba(0,0,0,.35);padding:0;}' +
      '#eeg-music-btn.eeg-open{background:rgba(90,60,20,.9);}' +
      '#eeg-music-menu{position:fixed;z-index:2147483001;min-width:190px;max-width:280px;max-height:82vh;overflow-y:auto;-webkit-overflow-scrolling:touch;' +
      'background:rgba(30,24,18,.95);color:#fff4dc;border:2px solid rgba(255,225,160,.7);border-radius:12px;padding:6px;' +
      'font:15px/1.25 -apple-system,"Helvetica Neue",Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);display:none;' +
      '-webkit-user-select:none;user-select:none;touch-action:manipulation;}' +
      '#eeg-music-menu .eeg-h{font-size:12px;letter-spacing:1px;opacity:.75;padding:4px 8px 6px;}' +
      '#eeg-music-menu .eeg-i{padding:9px 10px;border-radius:8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#eeg-music-menu .eeg-i.eeg-on{background:rgba(255,215,130,.25);color:#ffe29a;}' +
      '#eeg-music-menu .eeg-i.eeg-on:before{content:"\\266A  ";}' +
      '#eeg-music-menu .eeg-c{font-size:11px;opacity:.6;padding:6px 8px 3px;white-space:normal;}'
    ));
    document.head.appendChild(styleEl);
  }
  function buildUI() {
    if (btn || !document.body) return;
    addCSS();
    btn = el('div'); btn.id = 'eeg-music-btn';
    btn.setAttribute('role', 'button'); btn.setAttribute('aria-label', 'Music');
    btn.appendChild(document.createTextNode('\u266A'));
    menu = el('div'); menu.id = 'eeg-music-menu';
    document.body.appendChild(btn);
    document.body.appendChild(menu);
    bindTap(btn, function () { showMenu(!open); });
    layout();
  }
  function fillMenu() {
    while (menu.firstChild) menu.removeChild(menu.firstChild);
    var h = el('div', 'eeg-h'); h.appendChild(document.createTextNode('MUSIC')); menu.appendChild(h);
    var list = (CFG.hideGameMusic ? [] : [{ id: '', name: CFG.gameLabel || 'Game music' }]).concat(TRACKS);
    for (var i = 0; i < list.length; i++) {
      (function (t) {
        var it = el('div', 'eeg-i' + (t.id === choice ? ' eeg-on' : ''));
        it.appendChild(document.createTextNode(t.name));
        bindTap(it, function () { choose(t.id); });
        menu.appendChild(it);
      })(list[i]);
    }
    var c = el('div', 'eeg-c');
    c.appendChild(document.createTextNode(CFG.credits || 'Soundtrack: Freesound.org (CC0 / CC BY)'));
    menu.appendChild(c);
  }
  function choose(id) {
    choice = id || '';
    try { W.localStorage.setItem(KEY, choice); } catch (e) {}
    started = true;
    playChoice();
    showMenu(false);
  }
  function showMenu(on) {
    open = !!on;
    if (!menu) return;
    if (open) fillMenu();
    menu.style.display = open ? 'block' : 'none';
    btn.className = open ? 'eeg-open' : '';
    layout();
  }
  function layout() {
    if (!btn) return;
    var vw = W.innerWidth, vh = W.innerHeight;
    var size = vw < 420 || vh < 380 ? 34 : 38;
    btn.style.width = btn.style.height = size + 'px';
    btn.style.lineHeight = (size - 4) + 'px';
    var top = CFG.top != null ? CFG.top : 8;
    var right = CFG.right != null ? CFG.right : 8;
    btn.style.top = 'calc(' + top + 'px + env(safe-area-inset-top, 0px))';
    btn.style.right = 'calc(' + right + 'px + env(safe-area-inset-right, 0px))';
    if (open) {
      var mw = menu.offsetWidth || 200;
      menu.style.top = 'calc(' + (top + size + 6) + 'px + env(safe-area-inset-top, 0px))';
      menu.style.right = 'calc(' + right + 'px + env(safe-area-inset-right, 0px))';
      if (mw > vw - 12) menu.style.maxWidth = (vw - 12) + 'px';
    }
  }
  W.addEventListener('resize', layout);
  W.addEventListener('orientationchange', function () { setTimeout(layout, 150); setTimeout(layout, 400); });

  // Tap handling that works with touch (iOS 12) and mouse, without double firing,
  // and without letting the game treat the tap as a game action.
  function bindTap(node, fn) {
    var sx = 0, sy = 0, st = 0, moved = false, lastTouch = 0;
    node.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); moved = false;
      e.stopPropagation();
    }, false);
    node.addEventListener('touchmove', function (e) {
      var t = e.changedTouches[0];
      if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) moved = true;
      e.stopPropagation();
    }, false);
    node.addEventListener('touchend', function (e) {
      e.stopPropagation();
      lastTouch = Date.now();
      if (!moved && Date.now() - st < 800) { if (e.cancelable) e.preventDefault(); fn(); }
    }, false);
    node.addEventListener('mousedown', function (e) { e.stopPropagation(); }, false);
    node.addEventListener('mouseup', function (e) { e.stopPropagation(); }, false);
    node.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      if (Date.now() - lastTouch < 900) return;
      fn();
    }, false);
  }
  // prevent game handlers on window/document from seeing presses that start on the menu
  function guard(e) {
    var t = e.target;
    if (btn && (t === btn || btn.contains(t) || (menu && (t === menu || menu.contains(t))))) {
      if (e.type === 'touchmove' && e.cancelable && menu && (t === menu || menu.contains(t))) return; // allow menu scroll
      // do not stop propagation here: this guard runs in the capture phase and would
      // prevent the button/menu's own listeners from receiving the event.
    } else if (open && (e.type === 'touchstart' || e.type === 'mousedown')) {
      showMenu(false);
    }
  }
  var guardEvents = ['touchstart', 'touchend', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'click'];
  for (var ge = 0; ge < guardEvents.length; ge++) W.addEventListener(guardEvents[ge], guard, true);

  if (document.body) buildUI();
  else document.addEventListener('DOMContentLoaded', buildUI);
  W.addEventListener('load', buildUI);
  if (choice) setExternal(true);
})();
