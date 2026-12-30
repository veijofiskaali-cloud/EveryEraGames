/* Weftshear itch.io embed helper (iOS 12 Safari compatible, ES5).
   - Responsive: the game fills whatever size the itch.io iframe (or window) has, in
     landscape and portrait; every size change triggers a relayout.
   - Fullscreen button: uses the Fullscreen API (requestFullscreen /
     webkitRequestFullscreen) when the browser allows it. Where it is missing or
     blocked (iPhone / iOS 12 Safari, some iframes) it falls back to a CSS
     full-viewport mode and offers an "Open in new window" link.
   - Moves the music note button left of the fullscreen button and keeps both clear
     of the HUD (score / lives) and the touch action buttons.
   - Makes sure the AudioContext is created/resumed on the first touchend or click. */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.__weftEmbed) return;
  W.__weftEmbed = true;

  var fsBtn = null, panel = null, cssFull = false, styleEl = null;

  function inIframe() { try { return W.self !== W.top; } catch (e) { return true; } }
  function fsElement() { return D.fullscreenElement || D.webkitFullscreenElement || D.msFullscreenElement || null; }
  function fsApiAvailable() {
    var el = D.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req) return false;
    if (D.fullscreenEnabled === false || D.webkitFullscreenEnabled === false) return false;
    if (inIframe()) {
      // iframe must allow fullscreen (allowfullscreen attribute)
      var fe = D.fullscreenEnabled;
      if (fe === undefined) fe = D.webkitFullscreenEnabled;
      if (fe === false) return false;
    }
    return true;
  }
  function relayout() {
    var fire = function () {
      try {
        var ev;
        if (typeof W.Event === 'function') { try { ev = new W.Event('resize'); } catch (e1) { ev = null; } }
        if (!ev) { ev = D.createEvent('Event'); ev.initEvent('resize', true, true); }
        W.dispatchEvent(ev);
      } catch (e2) {}
      placeButtons();
    };
    fire();
    setTimeout(fire, 120);
    setTimeout(fire, 350);
  }

  function addCSS() {
    if (styleEl) return;
    styleEl = D.createElement('style');
    styleEl.id = 'wf-embed-css';
    styleEl.appendChild(D.createTextNode(
      'html,body{width:100%;height:100%;}' +
      '#app{width:100%;height:100%;}' +
      'html.wf-css-full,html.wf-css-full body{position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;}' +
      'html.wf-css-full #app{position:fixed;left:0;top:0;right:0;bottom:0;width:100vw;height:100vh;}' +
      '#wf-fs-btn{position:fixed;z-index:2147483000;width:38px;height:38px;border-radius:19px;background:rgba(28,22,16,.72);' +
      'color:#ffe9b0;border:2px solid rgba(255,225,160,.75);text-align:center;cursor:pointer;padding:0;box-sizing:border-box;' +
      '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:rgba(0,0,0,0);touch-action:manipulation;box-shadow:0 2px 6px rgba(0,0,0,.35);}' +
      '#wf-fs-btn.wf-on{background:rgba(90,60,20,.9);}' +
      '#wf-fs-btn svg{display:block;width:20px;height:20px;margin:7px auto 0;pointer-events:none;}' +
      '#wf-fs-panel{position:fixed;z-index:2147483002;display:none;background:rgba(30,24,18,.96);color:#fff4dc;border:2px solid rgba(255,225,160,.7);' +
      'border-radius:12px;padding:10px 12px;font:15px/1.3 -apple-system,"Helvetica Neue",Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);max-width:260px;text-align:center;}' +
      '#wf-fs-panel a{display:block;margin-top:8px;padding:10px 12px;border-radius:9px;background:rgba(255,215,130,.22);color:#ffe29a;text-decoration:none;font-weight:700;}' +
      '#wf-fs-panel .wf-x{display:block;margin-top:6px;font-size:13px;opacity:.8;cursor:pointer;padding:6px;}'
    ));
    D.head.appendChild(styleEl);
  }

  var ICON_OPEN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5" fill="none" stroke="#ffe9b0" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 2v5H2M18 7h-5V2M13 18v-5h5M2 13h5v5" fill="none" stroke="#ffe9b0" stroke-width="2.4" stroke-linecap="round"/></svg>';

  function onTap(node, fn) {
    var lastTouch = 0, sx = 0, sy = 0, moved = false;
    node.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; moved = false; e.stopPropagation();
    }, false);
    node.addEventListener('touchmove', function (e) {
      var t = e.changedTouches[0];
      if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) moved = true;
      e.stopPropagation();
    }, false);
    node.addEventListener('touchend', function (e) {
      e.stopPropagation();
      lastTouch = Date.now();
      if (!moved) { if (e.cancelable) e.preventDefault(); fn(); }
    }, false);
    node.addEventListener('mousedown', function (e) { e.stopPropagation(); }, false);
    node.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      if (Date.now() - lastTouch < 900) return;
      fn();
    }, false);
  }

  function isFull() { return !!fsElement() || cssFull; }
  function updateIcon() {
    if (!fsBtn) return;
    var f = isFull();
    fsBtn.innerHTML = f ? ICON_CLOSE : ICON_OPEN;
    fsBtn.className = f ? 'wf-on' : '';
    fsBtn.setAttribute('aria-label', f ? 'Exit fullscreen' : 'Fullscreen');
    fsBtn.setAttribute('title', f ? 'Exit fullscreen' : 'Fullscreen');
  }
  function showPanel(show) {
    if (!panel) return;
    panel.style.display = show ? 'block' : 'none';
    if (show) placeButtons();
  }
  function enterCssFull() {
    cssFull = true;
    D.documentElement.className += (D.documentElement.className ? ' ' : '') + 'wf-css-full';
    try { W.scrollTo(0, 0); } catch (e) {}
    updateIcon();
    relayout();
    if (inIframe()) showPanel(true);
  }
  function exitCssFull() {
    cssFull = false;
    D.documentElement.className = D.documentElement.className.replace(/\s*\bwf-css-full\b/g, '');
    showPanel(false);
    updateIcon();
    relayout();
  }
  function toggleFull() {
    showPanel(false);
    if (cssFull) { exitCssFull(); return; }
    if (fsElement()) {
      var ex = D.exitFullscreen || D.webkitExitFullscreen || D.msExitFullscreen;
      if (ex) { try { ex.call(D); } catch (e1) {} }
      return;
    }
    if (fsApiAvailable()) {
      var el = D.documentElement;
      var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      try {
        var r = req.call(el);
        if (r && r['catch']) r['catch'](function () { enterCssFull(); });
        setTimeout(function () { if (!fsElement() && !cssFull) enterCssFull(); updateIcon(); }, 700);
      } catch (e2) { enterCssFull(); }
      return;
    }
    enterCssFull();
  }

  /* ---------- placement of music + fullscreen buttons ---------- */
  function rectOf(e) {
    if (!e) return null;
    var cs = W.getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    var r = e.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return r;
  }
  function overlaps(a, b, pad) {
    return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  }
  function placeButtons() {
    var music = D.getElementById('eeg-music-btn');
    if (!fsBtn) return;
    // Modal dialogs (pause, results, choice...) and the lock screen: keep both buttons
    // out of the way so they never cover dialog buttons.
    var appNow = W.__weftshear;
    var modal = !!(appNow && appNow.current === 'game' && D.querySelector('.overlay.on')) || !!D.getElementById('wf-lock');
    fsBtn.style.display = modal ? 'none' : 'block';
    if (music) music.style.display = modal ? 'none' : 'block';
    if (modal) {
      var mn = D.getElementById('eeg-music-menu');
      if (mn) mn.style.display = 'none';
      if (panel) panel.style.display = 'none';
      return;
    }
    var vw = W.innerWidth, vh = W.innerHeight;
    var size = vw < 420 || vh < 380 ? 34 : 38;
    var gap = 6, edge = 8, top = 8, side = 'right';
    var app = W.__weftshear;
    var inGame = app && app.current === 'game';
    var obstacles = [];
    function addAll(sel) {
      var els = D.querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) { var r = rectOf(els[i]); if (r) obstacles.push(r); }
    }
    if (inGame) {
      var hr = rectOf(D.querySelector('.hud'));
      var gr = rectOf(D.querySelector('.hud .g3'));
      if (hr && gr && gr.right > vw - (edge + size)) top = Math.round(hr.bottom) + 6;
      addAll('.act');
      addAll('.pad');
      addAll('.hud .pause');
    }
    var groupW = size * 2 + gap;
    function groupBox(sd, t) {
      var left = sd === 'right' ? vw - edge - groupW : edge;
      return { left: left, right: left + groupW, top: t, bottom: t + size };
    }
    function hits(box) {
      for (var i = 0; i < obstacles.length; i++) if (overlaps(box, obstacles[i], 4)) return true;
      return false;
    }
    if (inGame) {
      var placed = false;
      var sides = ['right', 'left'];
      for (var s = 0; s < sides.length && !placed; s++) {
        var t = top, guard = 0;
        while (guard++ < 8) {
          var box = groupBox(sides[s], t);
          var worst = -1;
          for (var i = 0; i < obstacles.length; i++) if (overlaps(box, obstacles[i], 4)) worst = Math.max(worst, obstacles[i].bottom);
          if (worst < 0) { side = sides[s]; top = t; placed = true; break; }
          t = Math.round(worst) + 6;
          if (t + size > vh - 4) break;
        }
      }
      if (!placed) {
        // last resort: right side, just under the HUD
        side = 'right';
      }
    }
    if (top + size > vh - 4) top = Math.max(4, vh - size - 4);
    fsBtn.style.width = fsBtn.style.height = size + 'px';
    fsBtn.style.top = 'calc(' + top + 'px + env(safe-area-inset-top, 0px))';
    var fsOff, muOff;
    if (side === 'right') {
      fsOff = edge; muOff = edge + size + gap;
      fsBtn.style.right = 'calc(' + fsOff + 'px + env(safe-area-inset-right, 0px))';
      fsBtn.style.left = 'auto';
    } else {
      fsBtn.style.left = 'calc(' + (edge + size + gap) + 'px + env(safe-area-inset-left, 0px))';
      fsBtn.style.right = 'auto';
    }
    var svgs = fsBtn.getElementsByTagName('svg');
    if (svgs.length) { svgs[0].style.marginTop = Math.round((size - 4 - 20) / 2) + 'px'; }
    if (music) {
      music.style.top = 'calc(' + top + 'px + env(safe-area-inset-top, 0px))';
      if (side === 'right') {
        music.style.right = 'calc(' + (edge + size + gap) + 'px + env(safe-area-inset-right, 0px))';
        music.style.left = 'auto';
      } else {
        music.style.left = 'calc(' + edge + 'px + env(safe-area-inset-left, 0px))';
        music.style.right = 'auto';
      }
      var menu = D.getElementById('eeg-music-menu');
      if (menu) {
        menu.style.top = 'calc(' + (top + size + 6) + 'px + env(safe-area-inset-top, 0px))';
        if (side === 'right') {
          menu.style.right = 'calc(' + edge + 'px + env(safe-area-inset-right, 0px))';
          menu.style.left = 'auto';
        } else {
          menu.style.left = 'calc(' + edge + 'px + env(safe-area-inset-left, 0px))';
          menu.style.right = 'auto';
        }
      }
    }
    if (panel) {
      panel.style.top = 'calc(' + (top + size + 6) + 'px + env(safe-area-inset-top, 0px))';
      panel.style.right = 'calc(' + edge + 'px + env(safe-area-inset-right, 0px))';
    }
  }

  function buildUI() {
    if (fsBtn || !D.body) return;
    addCSS();
    fsBtn = D.createElement('div');
    fsBtn.id = 'wf-fs-btn';
    fsBtn.setAttribute('role', 'button');
    D.body.appendChild(fsBtn);
    onTap(fsBtn, toggleFull);
    panel = D.createElement('div');
    panel.id = 'wf-fs-panel';
    var txt = D.createElement('div');
    txt.appendChild(D.createTextNode('The game now fills this window. For true fullscreen, open it in its own window.'));
    panel.appendChild(txt);
    var a = D.createElement('a');
    a.id = 'wf-fs-newwin';
    a.href = W.location.href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(D.createTextNode('Open in new window'));
    panel.appendChild(a);
    var x = D.createElement('div');
    x.className = 'wf-x';
    x.appendChild(D.createTextNode('Close'));
    panel.appendChild(x);
    D.body.appendChild(panel);
    onTap(x, function () { showPanel(false); });
    updateIcon();
    placeButtons();
    setInterval(placeButtons, 500);
  }

  /* ---------- audio: unlock on first touchend / click as well ---------- */
  function unlockAudio() {
    try {
      var app = W.__weftshear;
      if (app && app.audio && app.audio.unlock) app.audio.unlock();
    } catch (e) {}
  }
  W.addEventListener('touchend', unlockAudio, true);
  W.addEventListener('click', unlockAudio, true);

  var rs = ['resize', 'orientationchange', 'fullscreenchange', 'webkitfullscreenchange'];
  for (var i = 0; i < rs.length; i++) W.addEventListener(rs[i], function () { setTimeout(function () { updateIcon(); placeButtons(); }, 50); }, false);
  D.addEventListener('fullscreenchange', function () { updateIcon(); relayout(); }, false);
  D.addEventListener('webkitfullscreenchange', function () { updateIcon(); relayout(); }, false);
  if (W.visualViewport && W.visualViewport.addEventListener) W.visualViewport.addEventListener('resize', function () { relayout(); }, false);

  if (D.body) buildUI();
  else D.addEventListener('DOMContentLoaded', buildUI, false);
  W.addEventListener('load', buildUI, false);

  W.__weftEmbedApi = { toggle: toggleFull, place: placeButtons, isCssFull: function () { return cssFull; }, fsApiAvailable: fsApiAvailable };
})();
