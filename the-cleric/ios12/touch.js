"use strict";
(() => {
  const C = Cleric;
  C.TABLET = { minWidth: 740, minHeight: 600, maxScale: 1.35, refWidth: 1010, refHeight: 740 };
  C.isTablet = (touch, w, h) => !!touch && w >= C.TABLET.minWidth && h >= C.TABLET.minHeight;
  C.tabletScale = (w, h) => Math.round(100 * Math.max(1, Math.min(C.TABLET.maxScale, w / C.TABLET.refWidth, h / C.TABLET.refHeight))) / 100;
  C.worldWidth = (touch, w, h) => w < h && C.isTablet(touch, w, h) ? Math.round(Math.max(900, Math.min(1100, w / 0.9))) : 1100;
  C.TAP = { ms: 800, slip: 14 };
  C.isTap = (down, up) => !!down && up.t - down.t <= C.TAP.ms && Math.hypot(up.x - down.x, up.y - down.y) <= C.TAP.slip;
  C.pickNear = function(pick, x, y) {
    const hit = pick(x, y);
    if (hit) return hit;
    for (const r of [14, 26])
      for (let i = 0; i < 8; i++) {
        const near = pick(x + Math.cos(i * Math.PI / 4) * r, y + Math.sin(i * Math.PI / 4) * r);
        if (near) return near;
      }
    return null;
  };
  const WORDS = [
    [/press your Mend key/g, "tap Mend"],
    [/You can also cast it beside her with its key/g, "You can also tap Mend beside her"],
    [/Hover or select a piece/g, "Tap a piece"],
    [/ and select the new piece/g, " and tap the new piece"],
    [/Select a body slot/g, "Tap a body slot"],
    [/Tab moves focus · Esc closes the map/g, "Choose a place and you will walk there"],
    [/ · wheel or pinch to zoom · arrow keys move between vows/g, " \xB7 pinch to zoom \xB7 tap a vow to read it"],
    [/\bClick a stair or press [^\s.]+ /g, "Tap a stair or tap Use "],
    [/walk to it and press [^\s,]+, or click it, to take it anyway/g, "tap it to take it anyway"],
    [/Enter, Space or click to continue · Esc to skip/g, "Tap Continue, or skip"],
    [/Enter, välilyönti tai napsautus jatkaa · Esc ohittaa/g, "Napauta Jatka tai ohita"],
    [/Esc, Enter or Space skips/g, "Tap Skip to pass over it"],
    [/Esc, Enter tai välilyönti ohittaa/g, "Ohita napauttamalla Ohita"]
  ];
  C.RING = {
    uses: 3,
    key: "the-cleric-bellhollow-v1-ring-uses",
    names: {
      attack: ["Strike", "Hold for steady blows"],
      guard: ["Guard", "Hold as a blow lands"],
      power: ["Power strike", "Breaks armour"],
      stun: ["Stun", "Interrupts a cast"],
      sweep: ["Sweep", "Strikes all in front of you"],
      whirlwind: ["Whirlwind", "Strikes all round you"],
      heal: ["Mend", "Heals \xB7 stand still"],
      skill1: ["Prayer", "Costs devotion"],
      skill2: ["Prayer", "Costs devotion"],
      phial1: ["Holy water", "Restores vitality"],
      phial2: ["Votive oil", "Restores devotion"]
    },
    words: [
      [/\bGuard\b/, "guard"],
      [/\bMend\b/, "heal"],
      [/\bPower\b/, "power"],
      [/\bStun\b/, "stun"],
      [/\bSweep\b/, "sweep"],
      [/\bWhirlwind\b/, "whirlwind"],
      [/\bholy water\b/i, "phial1"],
      [/\bvotive oil\b/i, "phial2"]
    ]
  };
  C.ringNamed = function(text, prayers = []) {
    const t = String(text != null ? text : ""), out = C.RING.words.filter(([re]) => re.test(t)).map(([, id]) => id);
    prayers.forEach((name, i) => {
      if (name && t.includes(name)) out.push("skill" + (i + 1));
    });
    return [...new Set(out)];
  };
  C.foeToStepTo = function(g, far = 6) {
    var _a;
    const p = g.player, d = (o) => Math.hypot(o.x - p.x, o.y - p.y);
    if ((_a = g.objects) == null ? void 0 : _a.some((o) => o.type === "seal" && !o.broken && d(o) < 1.8 && g.los(p, o))) return null;
    return g.enemies.filter((e) => e.hp > 0 && d(e) <= far && g.los(p, e)).sort((a, b) => d(a) - d(b))[0] || null;
  };
  C.readableStats = (text) => String(text != null ? text : "").replace(/(Guard reduction) ([+\-−]?)(\d*\.\d+)(?=\.(?:\s|$))/g, (all, name, sign, n) => name + " " + sign + Math.round(n * 100) + "%");
  C.HAPTICS = { hurt: "heavy", guardhit: "light", parry: "rigid", sealbreak: "medium", level: "success", quest: "success", playerdeath: "error" };
  const BUZZ = { light: 8, medium: 14, rigid: 12, heavy: 24, success: [10, 40, 16], error: [30, 50, 30] };
  C.haptic = function(id) {
    var _a, _b, _c, _d;
    const kind = C.HAPTICS[id];
    if (!kind) return false;
    try {
      const app = (_b = (_a = globalThis.webkit) == null ? void 0 : _a.messageHandlers) == null ? void 0 : _b.clericHaptics;
      if (app) return app.postMessage({ kind }), true;
      const nav = globalThis.navigator;
      if (C.touching() && typeof (nav == null ? void 0 : nav.vibrate) === "function" && ((_d = (_c = nav.userActivation) == null ? void 0 : _c.hasBeenActive) != null ? _d : true)) return nav.vibrate(BUZZ[kind]), true;
    } catch {
    }
    return false;
  };
  C.captionTime = (text) => Math.round(Math.max(3e3, Math.min(7e3, 1200 + String(text != null ? text : "").length * 70)));
  C.touchWords = (text) => WORDS.reduce((t, [from, to]) => t.replace(from, to), String(text != null ? text : ""));
  C.touching = () => {
    var _a, _b, _c;
    return typeof document !== "undefined" && !!((_c = (_b = (_a = document.body) == null ? void 0 : _a.classList) == null ? void 0 : _b.contains) == null ? void 0 : _c.call(_b, "touch"));
  };
  C.say = (text) => C.touching() ? C.touchWords(text) : text;
  C.TOUCH_GUIDE = {
    Walking: "Tap the ground to walk there, or steer with your left thumb: the stick rises wherever the thumb drags. Tap a person, a door or a chest to go to it, and a foe to fight it.",
    "The mace": "Hold the great mace for steady blows. Round it stand Power to break armour, Stun to interrupt a cast and Sweep for crowds; Whirlwind, for when you are surrounded, is on the outer ring. Watch a foe\u2019s warning bar and step out before it fills.",
    Guard: "Hold the shield to guard. A guard made just as a blow lands is a perfect guard: it costs nothing and opens the foe.",
    "Prayers and Mend": "Mend heals over a short prayer; moving breaks it. The two prayers beside it belong to the gods you serve and cost devotion. Devotion returns as you strike.",
    Phials: "Holy water restores vitality and votive oil restores devotion, a third at a time. You carry three of each, and one phial must settle before the next. They are found on the fallen and in chests.",
    "Comparing finds": "Open Character and tap a new piece. Green changes improve what you wear; red ones make it worse.",
    Loot: "Walk over what the loot filter takes. Whatever it leaves still lies there, its label dimmed: tap it to take it anyway.",
    "Vows and points": "Each level brings a development point; some levels bring a mastery point. Spend both in the Reliquary of Vows, under Skills. Points can be returned in a safe place.",
    "The way home": "Away from Bellhollow, open the map for the homeward prayer once no foe is near. A pillar of light by the chapel then waits to carry you back to where you prayed."
  };
  C.noFilter = () => typeof CanvasRenderingContext2D === "function" && !("filter" in CanvasRenderingContext2D.prototype);
  C.dimmed = function(c, wash, box, draw) {
    var _a;
    c.save();
    const [x, y, w, h] = box, k = Math.max(1, Math.min(3, Math.abs(((_a = c.getTransform) == null ? void 0 : _a.call(c).a) || 1))), aside = document.createElement("canvas");
    aside.width = Math.ceil(w * k);
    aside.height = Math.ceil(h * k);
    const a = aside.getContext("2d");
    a.setTransform(k, 0, 0, k, -x * k, -y * k);
    a.save();
    draw(a);
    a.restore();
    C.washed(a, wash, box);
    c.drawImage(aside, x, y, w, h);
    c.restore();
  };
  C.washed = function(c, wash, [x, y, w, h]) {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = wash;
    c.fillRect(x, y, w, h);
    c.restore();
  };
  let ownPixels = null;
  function measuresOwnPixels() {
    if (ownPixels !== null) return ownPixels;
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:10px;height:1px;zoom:2";
    document.body.append(probe);
    ownPixels = Math.abs(probe.getBoundingClientRect().width - 10) < 1;
    probe.remove();
    return ownPixels;
  }
  C.clientRect = function(el) {
    var _a;
    const r = el.getBoundingClientRect();
    if (typeof document === "undefined" || !((_a = el.closest) == null ? void 0 : _a.call(el, "#hud,#modal-layer,.vestry-tooltip")) || !measuresOwnPixels()) return r;
    const css = getComputedStyle(document.documentElement), hud = Number(getComputedStyle(document.body).getPropertyValue("--hud-scale")) || 1, k = hud * (Number(css.getPropertyValue("--ui-scale")) || 1);
    return { left: r.left * k, top: r.top * k, right: r.right * k, bottom: r.bottom * k, x: r.left * k, y: r.top * k, width: r.width * k, height: r.height * k };
  };
  if (typeof document === "undefined" || !document.addEventListener) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
  } catch {
  }
  for (const type of ["gesturestart", "gesturechange", "dblclick"])
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  const typing = (e) => {
    var _a, _b;
    return (_b = (_a = e.target) == null ? void 0 : _a.closest) == null ? void 0 : _b.call(_a, "input:not([type=range]):not([type=checkbox]), textarea");
  };
  for (const type of ["contextmenu", "selectstart"])
    document.addEventListener(type, (e) => {
      if (!typing(e) && document.body.classList.contains("touch")) e.preventDefault();
    });
  document.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length > 1 || e.target === document.body || e.target === document.documentElement) e.preventDefault();
    },
    { passive: false }
  );
})();
