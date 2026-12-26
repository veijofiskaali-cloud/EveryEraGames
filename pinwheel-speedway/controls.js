(function(){
  "use strict";
  var MAXDEG = 120;
  var st = window.__pwWheel = { steer: [0, 0], active: [false, false], rev: [false, false], players: 1 };
  var root = null, wheels = [], revs = [], shown = false, lastT = 0;

  function css(){
    var s = document.createElement("style");
    s.textContent =
      "#wheelui{position:absolute;left:0;top:0;width:100%;height:100%;z-index:25;pointer-events:none;display:none}" +
      "#wheelui .wh{position:absolute;pointer-events:auto;touch-action:none;cursor:pointer;background:url(assets/ui/wheel.png) center/contain no-repeat;-webkit-transform-origin:50% 50%;transform-origin:50% 50%;will-change:transform}" +
      "#wheelui .wh.held{background-image:url(assets/ui/wheel_down.png)}" +
      "#wheelui .rv{position:absolute;pointer-events:auto;touch-action:none;cursor:pointer;background:url(assets/ui/btn_rev.png) center/contain no-repeat}" +
      "#wheelui .rv.held{background-image:url(assets/ui/btn_rev_down.png)}" +
      "#wheelui .lbl{position:absolute;left:0;right:0;bottom:-1.15em;text-align:center;font-family:'Rubik','Inter',sans-serif;font-weight:800;font-size:.8rem;color:#F4F1EA;text-shadow:0 2px 0 #141820,0 0 6px #141820;pointer-events:none;letter-spacing:.04em}" +
      "#wheelui .wh .lbl{bottom:9%;font-size:.72rem}" +
      ".racing #touch .b-left,.racing #touch .b-right,.racing #touch .b-left-p1,.racing #touch .b-right-p1,.racing #touch .b-left-p2,.racing #touch .b-right-p2,.racing #touch .tc.stick{display:none!important}" +
      ".racing.wheelon #touch .b-brake{right:calc(5.3rem + env(safe-area-inset-right))}" +
      ".portrait.racing.wheelon #touch .b-brake{right:calc(6.3rem + env(safe-area-inset-right))}" +
      "" +
      "" +
      "" +
      "" +
      "" +
      "";
    document.head.appendChild(s);
  }
  function mk(cls){ var d = document.createElement("div"); d.className = cls; root.appendChild(d); return d; }
  function build(players){
    root.innerHTML = ""; wheels = []; revs = [];
    st.players = players;
    for (var i = 0; i < players; i++) {
      var w = mk("wh" + (players === 2 ? " p" + (i + 1) : ""));
      var l = document.createElement("div"); l.className = "lbl"; l.appendChild(document.createTextNode(players === 2 ? "P" + (i + 1) + " STEER" : "STEER")); w.appendChild(l);
      var r = mk("rv" + (players === 2 ? " p" + (i + 1) : ""));
      wheels.push({ el: w, player: i, id: null, mouse: false, last: 0, deg: 0, cx: 0, cy: 0 });
      revs.push({ el: r, player: i, ids: {}, mouse: false });
      st.steer[i] = 0; st.active[i] = false; st.rev[i] = false;
    }
    layout();
  }
  function px(rem){ var f = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; return rem * f; }
  function layout(){
    var W = window.innerWidth, H = window.innerHeight;
    var portrait = H > W * 1.1;
    var n = wheels.length;
    for (var i = 0; i < n; i++) {
      var w = wheels[i].el, r = revs[i].el, size, ws, rs;
      if (n === 1) {
        size = Math.max(96, Math.min(portrait ? W * 0.36 : H * 0.34, 176));
        w.style.width = w.style.height = size + "px";
        w.style.left = "calc(" + Math.round(size * 0.06) + "px + env(safe-area-inset-left))";
        w.style.bottom = "calc(" + (portrait ? Math.round(size * 0.22) : 14) + "px + env(safe-area-inset-bottom))";
        w.style.right = "auto";
        rs = Math.max(62, Math.min(size * 0.62, 104));
        r.style.width = r.style.height = rs + "px";
        r.style.right = "calc(" + Math.round(rs * 0.12 + (portrait ? 6.3 * 16 : 5.3 * 16) + 8) + "px + env(safe-area-inset-right))";
        // place left of brake: brake is at right ~5.4rem, width ~3.9rem
        var brake = document.querySelector("#touch .b-brake"); var brakeH = 0;
        if (brake) {
          var b = brake.getBoundingClientRect();
          if (b.width > 0) { r.style.right = Math.round(W - b.left + 10) + "px"; brakeH = b.height; }
        }
        r.style.bottom = "calc(" + Math.round((brakeH || rs) + (portrait ? 22 : 10) + 14) + "px + env(safe-area-inset-bottom))";
        r.style.left = "auto";
      } else {
        size = Math.max(80, Math.min(portrait ? W * 0.30 : H * 0.27, 140));
        w.style.width = w.style.height = size + "px";
        w.style.bottom = "calc(8px + env(safe-area-inset-bottom))";
        rs = Math.max(54, Math.min(size * 0.6, 84));
        r.style.width = r.style.height = rs + "px";
        if (i === 0) {
          w.style.left = "calc(6px + env(safe-area-inset-left))"; w.style.right = "auto";
        } else {
          w.style.right = "calc(6px + env(safe-area-inset-right))"; w.style.left = "auto";
        }
        r.style.bottom = "auto";
        var bk = document.querySelector("#touch .b-brake-p" + (i + 1));
        var bb = bk ? bk.getBoundingClientRect() : null;
        if (portrait) {
          var wb = wheels[i].el.getBoundingClientRect();
          if (wb.right + 10 + rs < W / 2 - rs - 6 || (i === 1 && wb.left - 10 - rs > W / 2 + rs + 6)) {
            r.style.top = Math.round(wb.top + wb.height / 2 - rs / 2) + "px";
            if (i === 0) { r.style.left = Math.round(wb.right + 10) + "px"; r.style.right = "auto"; }
            else { r.style.right = Math.round(W - wb.left + 10) + "px"; r.style.left = "auto"; }
          } else {
            r.style.top = Math.round(wb.top - rs - 8) + "px";
            if (i === 0) { r.style.left = Math.round(wb.left + wb.width / 2 - rs / 2) + "px"; r.style.right = "auto"; }
            else { r.style.right = Math.round(W - wb.right + wb.width / 2 - rs / 2) + "px"; r.style.left = "auto"; }
          }
        } else if (bb && bb.width > 0) {
          r.style.top = Math.round(bb.bottom + 10) + "px";
          if (i === 0) { r.style.left = Math.round(bb.left + bb.width / 2 - rs / 2) + "px"; r.style.right = "auto"; }
          else { r.style.right = Math.round(W - bb.right + bb.width / 2 - rs / 2) + "px"; r.style.left = "auto"; }
        } else {
          r.style.top = "calc(12.4rem + env(safe-area-inset-top))";
          if (i === 0) { r.style.left = Math.round(size * 0.18) + "px"; r.style.right = "auto"; }
          else { r.style.right = Math.round(size * 0.18) + "px"; r.style.left = "auto"; }
        }
      }
    }
  }
  function ang(w, x, y){ return Math.atan2(y - w.cy, x - w.cx) * 180 / Math.PI; }
  function center(w){ var b = w.el.getBoundingClientRect(); w.cx = b.left + b.width / 2; w.cy = b.top + b.height / 2; w.rad = b.width / 2; }
  function setDeg(w, d){
    if (d > MAXDEG) d = MAXDEG; if (d < -MAXDEG) d = -MAXDEG;
    w.deg = d;
    w.el.style.webkitTransform = "rotate(" + d.toFixed(1) + "deg)";
    w.el.style.transform = "rotate(" + d.toFixed(1) + "deg)";
    var v = d / MAXDEG;
    if (Math.abs(v) < 0.04) v = 0;
    st.steer[w.player] = v;
  }
  function grab(w, x, y, id, mouse){
    center(w);
    w.id = id; w.mouse = !!mouse; w.held = true;
    w.el.className = w.el.className.replace(/ held/g, "") + " held";
    var dx = x - w.cx, dy = y - w.cy;
    w.rel = Math.sqrt(dx * dx + dy * dy) < w.rad * 0.28;
    w.last = ang(w, x, y); w.lx = x;
    st.active[w.player] = true;
  }
  function drag(w, x, y){
    var d;
    var dx = x - w.cx, dy = y - w.cy;
    if (w.rel || Math.sqrt(dx * dx + dy * dy) < w.rad * 0.22) {
      d = w.deg + (x - w.lx) / (w.rad * 0.9) * 70;
    } else {
      d = ang(w, x, y) - w.last;
      while (d > 180) d -= 360; while (d < -180) d += 360;
      d = w.deg + d;
    }
    w.last = ang(w, x, y); w.lx = x;
    setDeg(w, d);
    st.active[w.player] = true;
  }
  function release(w){
    w.id = null; w.mouse = false; w.held = false;
    w.el.className = w.el.className.replace(/ held/g, "");
  }
  function revOn(r, on){
    r.el.className = r.el.className.replace(/ held/g, "") + (on ? " held" : "");
    st.rev[r.player] = on;
  }
  function revHeld(r){ if (r.mouse) return true; for (var k in r.ids) if (r.ids[k]) return true; return false; }
  function findWheel(t){ for (var i = 0; i < wheels.length; i++) if (wheels[i].el === t || wheels[i].el.contains(t)) return wheels[i]; return null; }
  function findRev(t){ for (var i = 0; i < revs.length; i++) if (revs[i].el === t || revs[i].el.contains(t)) return revs[i]; return null; }
  function wheelByTouch(id){ for (var i = 0; i < wheels.length; i++) if (wheels[i].id === id && !wheels[i].mouse) return wheels[i]; return null; }

  function onTouchStart(e){
    var used = false;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], w = findWheel(t.target), r = findRev(t.target);
      if (w && w.id === null) { grab(w, t.clientX, t.clientY, t.identifier, false); used = true; }
      else if (r) { r.ids[t.identifier] = true; revOn(r, true); used = true; }
    }
    if (used && e.cancelable) e.preventDefault();
  }
  function onTouchMove(e){
    var used = false;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], w = wheelByTouch(t.identifier);
      if (w) { drag(w, t.clientX, t.clientY); used = true; }
    }
    if (used && e.cancelable) e.preventDefault();
  }
  function onTouchEnd(e){
    for (var i = 0; i < e.changedTouches.length; i++) {
      var id = e.changedTouches[i].identifier, w = wheelByTouch(id);
      if (w) release(w);
      for (var j = 0; j < revs.length; j++) if (revs[j].ids[id]) { delete revs[j].ids[id]; revOn(revs[j], revHeld(revs[j])); }
    }
  }
  function onMouseDown(e){
    if (e.button !== 0) return;
    var w = findWheel(e.target), r = findRev(e.target);
    if (w) { grab(w, e.clientX, e.clientY, "m", true); e.preventDefault(); }
    else if (r) { r.mouse = true; revOn(r, true); e.preventDefault(); }
  }
  function onMouseMove(e){
    for (var i = 0; i < wheels.length; i++) if (wheels[i].mouse) drag(wheels[i], e.clientX, e.clientY);
  }
  function onMouseUp(){
    for (var i = 0; i < wheels.length; i++) if (wheels[i].mouse) release(wheels[i]);
    for (var j = 0; j < revs.length; j++) if (revs[j].mouse) { revs[j].mouse = false; revOn(revs[j], revHeld(revs[j])); }
  }
  function racing(){
    var p = window.__pw;
    if (!p || !p.race || !p.sess) return false;
    if (!document.body.classList.contains("racing")) return false;
    if (p.paused || p.sess.over || p.sess.kind === "demo") return false;
    var ui = document.getElementById("ui");
    if (ui && ui.querySelector(".overlay")) return false;
    return true;
  }
  function tick(ts){
    requestAnimationFrame(tick);
    if (!root) return;
    var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016; lastT = ts;
    var on = racing();
    if (on !== shown) {
      shown = on;
      root.style.display = on ? "block" : "none";
      document.body.classList.toggle("wheelon", on);
      if (on) document.body.classList.add("touch");
      if (on) { var n = window.__pw.sess.players === 2 ? 2 : 1; build(n); }
      else { for (var k = 0; k < wheels.length; k++) { release(wheels[k]); setDeg(wheels[k], 0); st.active[k] = false; } for (var m = 0; m < revs.length; m++) { revs[m].mouse = false; revs[m].ids = {}; revOn(revs[m], false); } }
    }
    if (!on) return;
    for (var i = 0; i < wheels.length; i++) {
      var w = wheels[i];
      if (!w.held && w.deg !== 0) {
        var d = w.deg * Math.exp(-dt * 9);
        if (Math.abs(d) < 0.6) d = 0;
        setDeg(w, d);
        if (d === 0) st.active[w.player] = false;
      }
      // keyboard / arrows turn the wheel visually when the player is not holding it
      if (!w.held) {
        var p = window.__pw, car = null;
        if (p.race && p.race.cars) for (var c = 0; c < p.race.cars.length; c++) { var cc = p.race.cars[c]; if (cc.human && cc.driver === w.player) car = cc; }
        if (car && !st.active[w.player]) {
          var target = (car.st || 0) * MAXDEG * 0.8;
          if (p.sess && p.sess.mirror) target = -target;
          var nd = w.deg + (target - w.deg) * Math.min(1, dt * 12);
          w.el.style.webkitTransform = "rotate(" + nd.toFixed(1) + "deg)";
          w.el.style.transform = "rotate(" + nd.toFixed(1) + "deg)";
          w.vis = nd;
        }
      }
    }
  }
  function init(){
    var app = document.getElementById("app");
    if (!app || !window.__pw) { setTimeout(init, 120); return; }
    css();
    root = document.createElement("div"); root.id = "wheelui";
    app.appendChild(root);
    root.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: false });
    window.addEventListener("touchcancel", onTouchEnd, { passive: false });
    root.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("blur", onMouseUp);
    window.addEventListener("resize", function(){ if (shown) layout(); });
    window.addEventListener("orientationchange", function(){ setTimeout(function(){ if (shown) layout(); }, 250); });
    requestAnimationFrame(tick);

  // Mouse support for the existing GAS / DRIFT pedals (they listen to touch events only).
  var mDown = false;
  function fakeTouch(type, e){
    var tA = document.getElementById("touch");
    if (!tA) return;
    var t = { identifier: 7777, clientX: e.clientX, clientY: e.clientY, target: e.target };
    var ev = document.createEvent("Event");
    ev.initEvent(type, true, true);
    try { Object.defineProperty(ev, "changedTouches", { value: [t] }); } catch (x) { ev.changedTouches = [t]; }
    tA.dispatchEvent(ev);
  }
  document.addEventListener("mousedown", function(e){
    if (e.button !== 0) return;
    var tA = document.getElementById("touch");
    if (!tA || tA.style.display === "none" || !shown) return;
    if (e.target !== tA && !(e.target.classList && e.target.classList.contains("tc"))) return;
    mDown = true; fakeTouch("touchstart", e); e.preventDefault();
  });
  window.addEventListener("mousemove", function(e){ if (mDown) fakeTouch("touchmove", e); });
  window.addEventListener("mouseup", function(e){ if (mDown) { mDown = false; fakeTouch("touchend", e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
