/* Gimbal Atlas web demo lock (GitHub Pages / itch.io).
   Active only when web-demo-config.js sets GIMBAL_ATLAS_CONFIG.WEB_DEMO = true and the page is
   NOT running inside the iOS app (window.__gimbalAtlasNativeApp). It wraps the Game, Atlas and
   Extras scenes through window.__gimbal.game, so index.html itself needs no code changes and the
   iOS bundle (with its own IAP lock in ios-bridge.js) is not affected.
   ES5, iOS 12 Safari compatible: no optional chaining, no ??, no flex gap, no WebP. */
(function () {
  'use strict';
  var W = window;
  var CFG = W.GIMBAL_ATLAS_CONFIG || {};
  if (!CFG.WEB_DEMO) return;
  if (W.__gimbalAtlasNativeApp) return; // the iOS app uses its own StoreKit lock
  if (W.GimbalAtlasWebDemo) return;

  var FREE_WORLDS = parseInt(CFG.WEB_DEMO_FREE_WORLDS, 10) || 1;
  var STORE_URL = typeof CFG.APP_STORE_URL === 'string' ? CFG.APP_STORE_URL : '';
  var STORE_PLACEHOLDER = !/^https?:\/\//i.test(STORE_URL);
  var ITCH_URL = typeof CFG.ITCH_URL === 'string' ? CFG.ITCH_URL : '';
  var HAS_ITCH = /^https?:\/\//i.test(ITCH_URL);
  var LOCK_TEXT = HAS_ITCH && !STORE_PLACEHOLDER ? 'Get the full game on the App Store or itch.io' :
    (STORE_PLACEHOLDER ? 'Full game coming soon to the App Store' : 'Full game on the App Store');

  function worldOf(groupId) {
    var id = String(groupId || '');
    var m = /^w(\d+)g\d+$/.exec(id);
    if (m) return parseInt(m[1], 10);
    m = /^trial(\d+)$/.exec(id);
    if (m) return parseInt(m[1], 10);
    return 1; // freeroll and unknown ids are World 1 content
  }
  function blocks(groupId) { return worldOf(groupId) > FREE_WORLDS; }

  function game() { return W.__gimbal && W.__gimbal.game; }
  function sceneOf(key) {
    var g = game();
    try { return g ? g.scene.getScene(key) : null; } catch (e) { return null; }
  }
  function isActive(key) {
    var g = game();
    try { return !!(g && g.scene.isActive(key)); } catch (e) { return false; }
  }

  // ---------- DOM lock screen ----------
  var overlay = null, els = {}, atlasBadge = null, atlasBadgeWorld = 0;

  function injectCSS() {
    if (document.getElementById('ga-web-demo-css')) return;
    var css = '' +
      '#ga-web-lock{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147482000;background:rgba(11,15,26,.66);' +
      'display:none;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;' +
      'padding:calc(10px + env(safe-area-inset-top,0px)) calc(56px + env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px));' +
      'box-sizing:border-box;font-family:"Segoe UI",-apple-system,Helvetica,Arial,sans-serif;color:#24303A;-webkit-user-select:none;user-select:none;}' +
      '#ga-web-lock.ga-open{display:-webkit-flex;display:flex;}' +
      '#ga-web-card{background:#FBF7EE;border:3px solid #8A6432;border-radius:14px;box-shadow:0 5px 0 #B79B6B,0 10px 24px rgba(0,0,0,.35);' +
      'width:560px;max-width:100%;max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:18px 22px 16px;text-align:center;}' +
      '#ga-web-card h2{margin:0 0 8px;font-size:26px;line-height:1.15;color:#24303A;font-family:"Gimbal Chart","Segoe UI",-apple-system,sans-serif;}' +
      '#ga-web-card p{margin:0 0 8px;font-size:17px;line-height:1.35;}' +
      '#ga-web-card .ga-note{font-size:15px;color:#5A6670;}' +
      '.ga-web-btns{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;-webkit-justify-content:center;justify-content:center;margin-top:10px;}' +
      '.ga-web-btn{display:inline-block;box-sizing:border-box;min-width:150px;min-height:52px;margin:5px 6px;padding:12px 16px;border-radius:12px;font-size:18px;font-weight:bold;' +
      'line-height:24px;text-decoration:none;text-align:center;border:2px solid #8A6432;background:#F6EEDA;color:#24303A;box-shadow:0 3px 0 #B79B6B;' +
      '-webkit-appearance:none;appearance:none;cursor:pointer;touch-action:manipulation;}' +
      '.ga-web-btn.ga-primary{background:#2F7F86;border-color:#225E64;color:#FBF7EE;box-shadow:0 3px 0 #1B4A4F;}' +
      '#ga-web-atlas-badge{position:fixed;z-index:2147481500;left:50%;bottom:calc(44px + env(safe-area-inset-bottom,0px));-webkit-transform:translateX(-50%);transform:translateX(-50%);' +
      'display:none;max-width:86%;box-sizing:border-box;padding:12px 18px;border-radius:14px;background:#FBF7EE;border:3px solid #8A6432;color:#24303A;' +
      'box-shadow:0 4px 0 #B79B6B,0 8px 20px rgba(0,0,0,.3);text-align:center;cursor:pointer;touch-action:manipulation;' +
      'font:bold 20px "Segoe UI",-apple-system,Helvetica,Arial,sans-serif;}' +
      '#ga-web-atlas-badge small{display:block;font-weight:normal;font-size:14px;color:#5A6670;margin-top:3px;}' +
      /* itch.io embed helpers */
      '#ga-web-embed-bar{position:fixed;z-index:2147481000;right:calc(6px + env(safe-area-inset-right,0px));bottom:calc(6px + env(safe-area-inset-bottom,0px));display:none;}' +
      '#ga-web-embed-bar.ga-show{display:block;}' +
      '.ga-web-embed-btn{display:inline-block;box-sizing:border-box;min-height:36px;margin-left:6px;padding:6px 12px;border-radius:18px;border:2px solid rgba(255,225,160,.75);' +
      'background:rgba(28,22,16,.72);color:#ffe9b0;font:bold 14px/20px "Segoe UI",-apple-system,Helvetica,Arial,sans-serif;text-decoration:none;cursor:pointer;' +
      '-webkit-appearance:none;appearance:none;touch-action:manipulation;}' +
      'html.ga-web-fs, html.ga-web-fs body{position:fixed !important;left:0;top:0;width:100% !important;height:100% !important;overflow:hidden !important;}';
    var st = document.createElement('style');
    st.id = 'ga-web-demo-css';
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  function onTap(elm, fn) {
    var last = 0;
    function fire(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (e && e.stopPropagation) e.stopPropagation();
      var now = Date.now();
      if (now - last < 400) return;
      last = now;
      fn(e);
    }
    elm.addEventListener('touchend', fire, false);
    elm.addEventListener('click', fire, false);
  }

  function button(label, cls, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ga-web-btn' + (cls ? ' ' + cls : '');
    b.appendChild(document.createTextNode(label));
    onTap(b, fn);
    return b;
  }

  function storeLink(label, url, id) {
    var target = url || STORE_URL;
    var a = document.createElement('a');
    a.className = 'ga-web-btn ga-primary';
    a.id = id || 'ga-web-store-link';
    a.appendChild(document.createTextNode(label));
    var placeholder = STORE_PLACEHOLDER;
    if (placeholder) {
      a.style.display = 'none';
      a.hidden = true;
    } else {
      a.setAttribute('href', target);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
    var last = 0;
    function fire(e) {
      var now = Date.now();
      if (now - last < 400) { if (e.preventDefault) e.preventDefault(); return; }
      last = now;
      if (placeholder) {
        if (e.preventDefault) e.preventDefault();
        return;
      }
      // Inside the itch.io iframe a normal navigation would be trapped; open a new tab instead.
      if (e.preventDefault) e.preventDefault();
      var w = null;
      try { w = W.open(target, '_blank'); } catch (err) { w = null; }
      if (!w) { try { (W.top || W).location.href = target; } catch (err2) { W.location.href = target; } }
    }
    a.addEventListener('touchend', fire, false);
    a.addEventListener('click', fire, false);
    return a;
  }

  function buildOverlay() {
    if (overlay) return;
    injectCSS();
    overlay = document.createElement('div');
    overlay.id = 'ga-web-lock';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', LOCK_TEXT);
    var card = document.createElement('div');
    card.id = 'ga-web-card';
    var lock = document.createElement('div');
    lock.setAttribute('aria-hidden', 'true');
    lock.style.cssText = 'font-size:40px;line-height:1;margin:0 0 4px;';
    lock.appendChild(document.createTextNode('\uD83D\uDD12'));
    var h = document.createElement('h2');
    h.appendChild(document.createTextNode(HAS_ITCH && !STORE_PLACEHOLDER ? 'Get the full game' : LOCK_TEXT));
    var p1 = document.createElement('p');
    p1.id = 'ga-web-lock-what';
    var p2 = document.createElement('p');
    p2.appendChild(document.createTextNode('World 1 is free in the browser: 12 main groups, 24 bonus challenges, Survey Trial I and Free Roll. The full atlas has 10 worlds.'));
    var note = document.createElement('p');
    note.className = 'ga-note';
    var btns = document.createElement('div');
    btns.className = 'ga-web-btns';
    var link = storeLink(HAS_ITCH ? 'App Store (iOS 15+)' : LOCK_TEXT);
    var back = button('Back to World 1', '', function () { hide(); goWorld1(); });
    btns.appendChild(link);
    if (HAS_ITCH) btns.appendChild(storeLink('itch.io (iOS 12 / older iPads)', ITCH_URL, 'ga-web-itch-link'));
    btns.appendChild(back);
    card.appendChild(lock); card.appendChild(h); card.appendChild(p1); card.appendChild(p2); card.appendChild(note); card.appendChild(btns);
    overlay.appendChild(card);
    var stop = function (e) { e.stopPropagation(); };
    var names = ['touchstart', 'touchmove', 'touchend', 'mousedown', 'pointerdown'];
    for (var i = 0; i < names.length; i++) overlay.addEventListener(names[i], stop, false);
    document.body.appendChild(overlay);
    els = { what: p1, note: note, link: link, back: back };
  }

  function describe(groupId) {
    var id = String(groupId || '');
    var m = /^w(\d+)g(\d+)$/.exec(id);
    if (m) return 'World ' + m[1] + (parseInt(m[2], 10) > 12 ? ' bonus challenges are' : ' is') + ' part of the full game.';
    m = /^trial(\d+)$/.exec(id);
    if (m) return 'Survey Trial ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][parseInt(m[1], 10) - 1] + ' is part of the full game.';
    return 'This part of the atlas is part of the full game.';
  }

  function show(groupId) {
    buildOverlay();
    hideAtlasBadge();
    els.what.textContent = groupId ? describe(groupId) : ('World ' + (atlasBadgeWorld || 2) + ' is part of the full game.');
    els.note.textContent = '';
    overlay.className = 'ga-open';
  }
  function hide() {
    if (overlay) overlay.className = '';
  }
  function isOpen() { return !!(overlay && overlay.className.indexOf('ga-open') >= 0); }

  function goWorld1() {
    var g = game();
    if (!g) return;
    try {
      if (isActive('Extras')) { g.scene.stop('Extras'); g.scene.start('Extras', { tab: 'trials' }); return; }
      if (isActive('Atlas')) {
        var a = sceneOf('Atlas');
        if (a && a.world > FREE_WORLDS) { g.scene.stop('Atlas'); g.scene.start('Atlas', { world: FREE_WORLDS, sub: 0 }); }
        return;
      }
      g.scene.start('Atlas', { world: FREE_WORLDS, sub: 0 });
    } catch (e) {}
  }

  // ---------- Atlas badge on locked world pages ----------
  function buildAtlasBadge() {
    if (atlasBadge) return;
    injectCSS();
    atlasBadge = document.createElement('div');
    atlasBadge.id = 'ga-web-atlas-badge';
    atlasBadge.setAttribute('role', 'button');
    document.body.appendChild(atlasBadge);
    onTap(atlasBadge, function () { show(null); });
  }
  function showAtlasBadge(world) {
    buildAtlasBadge();
    if (atlasBadgeWorld !== world || !atlasBadge.firstChild) {
      while (atlasBadge.firstChild) atlasBadge.removeChild(atlasBadge.firstChild);
      atlasBadge.appendChild(document.createTextNode('\uD83D\uDD12 ' + LOCK_TEXT));
      var s = document.createElement('small');
      s.appendChild(document.createTextNode('World ' + world + ' is part of the full game. Tap for details.'));
      atlasBadge.appendChild(s);
    }
    atlasBadgeWorld = world;
    atlasBadge.style.display = 'block';
  }
  function hideAtlasBadge() { if (atlasBadge) atlasBadge.style.display = 'none'; }

  function atlasTick() {
    var a = sceneOf('Atlas');
    var locked = false, world = 0;
    if (a && isActive('Atlas') && a.world > FREE_WORLDS) { locked = true; world = a.world; }
    if (locked && !isOpen()) {
      showAtlasBadge(world);
      // Replace the progression hint ("Finish X's compass group to unlock") on worlds that are
      // locked by the web demo, so the page does not promise something the demo cannot open.
      try {
        var list = a.page || [];
        for (var i = 0; i < list.length; i++) {
          var o = list[i];
          if (o && o.type === 'Text' && typeof o.text === 'string' && /compass group to unlock$/.test(o.text) && o.text !== LOCK_TEXT) {
            o.setText(LOCK_TEXT);
          }
        }
      } catch (e) {}
    } else {
      hideAtlasBadge();
    }
    if (isOpen() && !isActive('Atlas') && !isActive('Extras')) hide();
    embedTick();
  }

  // ---------- scene hooks ----------
  function hookGame() {
    var s = sceneOf('Game');
    if (!s || s.__gaWebDemoHooked) return !!s;
    s.__gaWebDemoHooked = true;
    var origInit = s.init, origCreate = s.create;
    s.init = function (data) {
      var r = origInit ? origInit.apply(this, arguments) : undefined;
      var gid = (data && data.groupId) || this.groupId || 'w1g1';
      this.webDemoLocked = blocks(gid);
      this.webDemoGroup = gid;
      return r;
    };
    s.create = function () {
      if (this.webDemoLocked) {
        var app = W.__gimbal && W.__gimbal.App;
        if (app) app.inGame = false;
        var gid = this.webDemoGroup;
        var trial = /^trial/.test(String(gid));
        try { this.scene.start(trial ? 'Extras' : 'Atlas', trial ? { tab: 'trials' } : { world: FREE_WORLDS, sub: 0 }); } catch (e) {}
        setTimeout(function () { show(gid); }, 80);
        return;
      }
      return origCreate.apply(this, arguments);
    };
    return true;
  }

  function hookAtlas() {
    var s = sceneOf('Atlas');
    if (!s || s.__gaWebDemoHooked) return !!s;
    s.__gaWebDemoHooked = true;
    var origInit = s.init;
    s.init = function (data) {
      // After World 1 is cleared the atlas would open on World 2; in the web demo start on World 1.
      if ((!data || !data.world) && W.__gimbal && W.__gimbal.App) {
        data = { world: FREE_WORLDS };
      }
      return origInit ? origInit.call(this, data) : undefined;
    };
    return true;
  }

  // ---------- itch.io embed: responsive + fullscreen fallback ----------
  var embedBar = null, fsBtn = null, fakeFs = false;
  function inIframe() { try { return W.self !== W.top; } catch (e) { return true; } }
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function buildEmbedBar() {
    if (embedBar || !document.body) return;
    injectCSS();
    embedBar = document.createElement('div');
    embedBar.id = 'ga-web-embed-bar';
    fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.className = 'ga-web-embed-btn';
    fsBtn.id = 'ga-web-fullscreen';
    fsBtn.appendChild(document.createTextNode('Fullscreen'));
    onTap(fsBtn, toggleFs);
    embedBar.appendChild(fsBtn);
    var ua = navigator.userAgent || '';
    var ios = /iP(ad|hone|od)/.test(ua) || (/Macintosh/.test(ua) && 'ontouchstart' in W);
    if (inIframe()) {
      var a = document.createElement('a');
      a.className = 'ga-web-embed-btn';
      a.id = 'ga-web-open-window';
      a.appendChild(document.createTextNode('Open in new window'));
      a.setAttribute('href', W.location.href);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
      embedBar.appendChild(a);
      // iPad/iPhone cannot fullscreen an iframe; offer the new-window route, hide the useless button on iOS.
      if (ios) fsBtn.style.display = 'none';
    }
    document.body.appendChild(embedBar);
  }
  function refresh() {
    try { W.dispatchEvent(new Event('resize')); } catch (e) {
      var ev = document.createEvent('Event'); ev.initEvent('resize', true, true); W.dispatchEvent(ev);
    }
  }
  function toggleFs() {
    var doc = document, root = doc.documentElement;
    if (fsElement()) {
      var ex = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (ex) { try { ex.call(doc); } catch (e) {} }
      return;
    }
    if (!fakeFs && !inIframe()) {
      var req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (req) { try { req.call(root); return; } catch (e2) {} }
    }
    // Fallback without the Fullscreen API: stretch the page over the whole frame.
    fakeFs = !fakeFs;
    root.className = root.className.replace(/\s*ga-web-fs/g, '') + (fakeFs ? ' ga-web-fs' : '');
    while (fsBtn.firstChild) fsBtn.removeChild(fsBtn.firstChild);
    fsBtn.appendChild(document.createTextNode(fakeFs ? 'Exit fullscreen' : 'Fullscreen'));
    refresh();
    setTimeout(refresh, 200);
  }
  function embedTick() {
    if (!embedBar) return;
    var menu = isActive('Title') || isActive('Settings');
    var want = (inIframe() || fakeFs) && menu && !isOpen();
    var cls = want ? 'ga-show' : '';
    if (embedBar.className !== cls) embedBar.className = cls;
  }

  // ---------- start ----------
  var tries = 0;
  function start() {
    tries++;
    var ok = hookGame();
    hookAtlas();
    if (ok) {
      buildEmbedBar();
      setInterval(atlasTick, 250);
      return;
    }
    if (tries < 200) setTimeout(start, 50);
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, false);

  W.GimbalAtlasWebDemo = {
    blocks: blocks,
    show: show,
    hide: hide,
    isOpen: isOpen,
    worldOf: worldOf,
    config: CFG
  };
})();
