'use strict';
// v0.35 iPad: what a finger needs that a mouse does not. The layout class for tablets,
// what a tap means, keyboard words said in touch words, and the page gestures (loupe,
// zoom, callout) a game must not trigger. The look is in tablet.css.
(() => {
  const C = Cleric;
  // iPad mini is 744 points wide upright; anything smaller (a phone, Slide Over, a
  // narrow Split View) keeps the phone layout.
  C.TABLET = { minWidth: 740, minHeight: 600, maxScale: 1.35, refWidth: 1010, refHeight: 740 };
  /** Whether a touch device of this size gets the tablet layout. Pure. */
  C.isTablet = (touch, w, h) => !!touch && w >= C.TABLET.minWidth && h >= C.TABLET.minHeight;
  /** The interface scale of a tablet: grows with the screen, never below the drawn size. Pure. */
  C.tabletScale = (w, h) =>
    Math.round(100 * Math.max(1, Math.min(C.TABLET.maxScale, w / C.TABLET.refWidth, h / C.TABLET.refHeight))) / 100;

  /**
   * How many world pixels wide the view is: 1100, but fewer on an upright tablet, where
   * 1100 would shrink the people and their name plates to a phone's size. Pure.
   */
  C.worldWidth = (touch, w, h) =>
    w < h && C.isTablet(touch, w, h) ? Math.round(Math.max(900, Math.min(1100, w / 0.9))) : 1100;

  // A tap stays put; anything else on the world is a slip or a pinch. The time is long
  // enough for a slow finger, short enough that a resting palm does not walk.
  C.TAP = { ms: 800, slip: 14 };
  C.isTap = (down, up) =>
    !!down && up.t - down.t <= C.TAP.ms && Math.hypot(up.x - down.x, up.y - down.y) <= C.TAP.slip;
  /** What lies under a fingertip: the exact spot first, then a ring 14 and 26 px round it. */
  C.pickNear = function (pick, x, y) {
    const hit = pick(x, y);
    if (hit) return hit;
    for (const r of [14, 26])
      for (let i = 0; i < 8; i++) {
        const near = pick(x + Math.cos((i * Math.PI) / 4) * r, y + Math.sin((i * Math.PI) / 4) * r);
        if (near) return near;
      }
    return null;
  };

  // Keyboard and mouse words in shared texts, and what they are on a touch screen.
  const WORDS = [
    [/press your Mend key/g, 'tap Mend'],
    [/You can also cast it beside her with its key/g, 'You can also tap Mend beside her'],
    [/Hover or select a piece/g, 'Tap a piece'],
    [/ and select the new piece/g, ' and tap the new piece'],
    [/Select a body slot/g, 'Tap a body slot'],
    [/Tab moves focus · Esc closes the map/g, 'Choose a place and you will walk there'],
    [/ · wheel or pinch to zoom · arrow keys move between vows/g, ' · pinch to zoom · tap a vow to read it'],
    [/\bClick a stair or press [^\s.]+ /g, 'Tap a stair or tap Use '],
    [/walk to it and press [^\s,]+, or click it, to take it anyway/g, 'tap it to take it anyway'],
    [/Enter, Space or click to continue · Esc to skip/g, 'Tap Continue, or skip'],
    [/Enter, välilyönti tai napsautus jatkaa · Esc ohittaa/g, 'Napauta Jatka tai ohita'],
    [/Esc, Enter or Space skips/g, 'Tap Skip to pass over it'],
    [/Esc, Enter tai välilyönti ohittaa/g, 'Ohita napauttamalla Ohita']
  ];
  // The ring's buttons carry pictures, not words. Each says its name and its use on a
  // plate above the ring the first times it is pressed (C.RING.uses), and a lesson or
  // task that names one makes that button glow (docs/IPAD-FABLE-REVIEW.md O-01).
  C.RING = {
    uses: 3,
    key: 'the-cleric-bellhollow-v1-ring-uses',
    names: {
      attack: ['Strike', 'Hold for steady blows'],
      guard: ['Guard', 'Hold as a blow lands'],
      power: ['Power strike', 'Breaks armour'],
      stun: ['Stun', 'Interrupts a cast'],
      sweep: ['Sweep', 'Strikes all in front of you'],
      whirlwind: ['Whirlwind', 'Strikes all round you'],
      heal: ['Mend', 'Heals · stand still'],
      skill1: ['Prayer', 'Costs devotion'],
      skill2: ['Prayer', 'Costs devotion'],
      phial1: ['Holy water', 'Restores vitality'],
      phial2: ['Votive oil', 'Restores devotion']
    },
    words: [
      [/\bGuard\b/, 'guard'], [/\bMend\b/, 'heal'], [/\bPower\b/, 'power'], [/\bStun\b/, 'stun'],
      [/\bSweep\b/, 'sweep'], [/\bWhirlwind\b/, 'whirlwind'], [/\bholy water\b/i, 'phial1'], [/\bvotive oil\b/i, 'phial2']
    ]
  };
  /**
   * Which ring buttons a sentence names. `prayers` are the two prayers' current names.
   * Names count only as written on the buttons (capital first), so "a perfect guard"
   * names nothing. Pure.
   */
  C.ringNamed = function (text, prayers = []) {
    const t = String(text ?? ''), out = C.RING.words.filter(([re]) => re.test(t)).map(([, id]) => id);
    prayers.forEach((name, i) => {
      if (name && t.includes(name)) out.push('skill' + (i + 1));
    });
    return [...new Set(out)];
  };
  /**
   * The foe a held mace walks up to when none is in reach: the nearest one in sight
   * within `far` tiles. None while a seal stands in reach, which the mace breaks first. Pure.
   */
  C.foeToStepTo = function (g, far = 6) {
    const p = g.player, d = o => Math.hypot(o.x - p.x, o.y - p.y);
    if (g.objects?.some(o => o.type === 'seal' && !o.broken && d(o) < 1.8 && g.los(p, o))) return null;
    return g.enemies.filter(e => e.hp > 0 && d(e) <= far && g.los(p, e)).sort((a, b) => d(a) - d(b))[0] || null;
  };
  /** An item's sentence with its shares said as shares: "Guard reduction +5%.", not "+0.05.". Pure. */
  C.readableStats = text =>
    String(text ?? '').replace(/(Guard reduction) ([+\-−]?)(\d*\.\d+)(?=\.(?:\s|$))/g, (all, name, sign, n) => name + ' ' + sign + Math.round(n * 100) + '%');
  // What the hand feels. The page cannot shake an iPad (WebKit has no vibration), so an
  // app passes these on to its own haptics through a message handler named
  // `clericHaptics`; elsewhere a phone's vibration motor is used when there is one.
  C.HAPTICS = { hurt: 'heavy', guardhit: 'light', parry: 'rigid', sealbreak: 'medium', level: 'success', quest: 'success', playerdeath: 'error' };
  const BUZZ = { light: 8, medium: 14, rigid: 12, heavy: 24, success: [10, 40, 16], error: [30, 50, 30] };
  /** Sends the feel of a game sound to the hand. Returns whether anything was asked for. */
  C.haptic = function (id) {
    const kind = C.HAPTICS[id];
    if (!kind) return false;
    try {
      const app = globalThis.webkit?.messageHandlers?.clericHaptics;
      if (app) return app.postMessage({ kind }), true;
      // A browser refuses (and logs) a vibration before the page has been touched.
      const nav = globalThis.navigator;
      if (C.touching() && typeof nav?.vibrate === 'function' && (nav.userActivation?.hasBeenActive ?? true)) return nav.vibrate(BUZZ[kind]), true;
    } catch {}
    return false;
  };
  /** How long a caption stays, in ms: three seconds, longer for longer lines, seven at most. Pure. */
  C.captionTime = text => Math.round(Math.max(3000, Math.min(7000, 1200 + String(text ?? '').length * 70)));
  /** A sentence written for a keyboard, said for a finger. Pure. */
  C.touchWords = text => WORDS.reduce((t, [from, to]) => t.replace(from, to), String(text ?? ''));
  /** Whether the player is using a touch screen (app.js sets the class). */
  C.touching = () => typeof document !== 'undefined' && !!document.body?.classList?.contains?.('touch');
  /** The sentence for the input in use. */
  C.say = text => (C.touching() ? C.touchWords(text) : text);
  // The guide's pages that name keys, for a finger.
  C.TOUCH_GUIDE = {
    Walking: 'Tap the ground to walk there, or steer with your left thumb: the stick rises wherever the thumb drags. Tap a person, a door or a chest to go to it, and a foe to fight it.',
    'The mace': 'Hold the great mace for steady blows. Round it stand Power to break armour, Stun to interrupt a cast and Sweep for crowds; Whirlwind, for when you are surrounded, is on the outer ring. Watch a foe’s warning bar and step out before it fills.',
    Guard: 'Hold the shield to guard. A guard made just as a blow lands is a perfect guard: it costs nothing and opens the foe.',
    'Prayers and Mend': 'Mend heals over a short prayer; moving breaks it. The two prayers beside it belong to the gods you serve and cost devotion. Devotion returns as you strike.',
    Phials: 'Holy water restores vitality and votive oil restores devotion, a third at a time. You carry three of each, and one phial must settle before the next. They are found on the fallen and in chests.',
    'Comparing finds': 'Open Character and tap a new piece. Green changes improve what you wear; red ones make it worse.',
    Loot: 'Walk over what the loot filter takes. Whatever it leaves still lies there, its label dimmed: tap it to take it anyway.',
    'Vows and points': 'Each level brings a development point; some levels bring a mastery point. Spend both in the Reliquary of Vows, under Skills. Points can be returned in a safe place.',
    'The way home': 'Away from Bellhollow, open the map for the homeward prayer once no foe is near. A pillar of light by the chapel then waits to carry you back to where you prayed.'
  };

  /**
   * Whether this browser's canvas ignores `filter` (Safari). The painters dim a barred
   * door or an emptied chest with it; there they use C.dimmed instead.
   */
  C.noFilter = () => typeof CanvasRenderingContext2D === 'function' && !('filter' in CanvasRenderingContext2D.prototype);
  /** Paints `draw(ctx)` aside, shaded with `wash`; `box` is [x, y, w, h] round the picture. */
  C.dimmed = function (c, wash, box, draw) {
    c.save();
    const [x, y, w, h] = box,
      k = Math.max(1, Math.min(3, Math.abs(c.getTransform?.().a || 1))),
      aside = document.createElement('canvas');
    aside.width = Math.ceil(w * k);
    aside.height = Math.ceil(h * k);
    const a = aside.getContext('2d');
    a.setTransform(k, 0, 0, k, -x * k, -y * k);
    a.save();
    draw(a);
    a.restore();
    C.washed(a, wash, box);
    c.drawImage(aside, x, y, w, h);
    c.restore();
  };
  /** Shades only what is already painted in `box`. */
  C.washed = function (c, wash, [x, y, w, h]) {
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = wash;
    c.fillRect(x, y, w, h);
    c.restore();
  };

  // CSS zoom scales the interface. Newer engines measure a zoomed element in window
  // pixels; older WebKit in the element's own, which finger positions are not in.
  let ownPixels = null;
  function measuresOwnPixels() {
    if (ownPixels !== null) return ownPixels;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:10px;height:1px;zoom:2';
    document.body.append(probe);
    ownPixels = Math.abs(probe.getBoundingClientRect().width - 10) < 1;
    probe.remove();
    return ownPixels;
  }
  /** An element's rectangle in window pixels, whatever the interface zoom. */
  C.clientRect = function (el) {
    const r = el.getBoundingClientRect();
    if (typeof document === 'undefined' || !el.closest?.('#hud,#modal-layer,.vestry-tooltip') || !measuresOwnPixels()) return r;
    const css = getComputedStyle(document.documentElement),
      hud = Number(getComputedStyle(document.body).getPropertyValue('--hud-scale')) || 1,
      k = hud * (Number(css.getPropertyValue('--ui-scale')) || 1);
    return { left: r.left * k, top: r.top * k, right: r.right * k, bottom: r.bottom * k, x: r.left * k, y: r.top * k, width: r.width * k, height: r.height * k };
  };

  if (typeof document === 'undefined' || !document.addEventListener) return;
  // A game's sound follows the silent switch and leaves the player's own music alone.
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  } catch {}
  // Pinch and the double-tap loupe belong to the page, not to a game. (iOS ignores
  // user-scalable=no in Safari; gesturestart is WebKit's own event for the pinch.)
  for (const type of ['gesturestart', 'gesturechange', 'dblclick'])
    document.addEventListener(type, e => e.preventDefault(), { passive: false });
  const typing = e => e.target?.closest?.('input:not([type=range]):not([type=checkbox]), textarea');
  // Long press: no callout, no selection, except where text is typed.
  for (const type of ['contextmenu', 'selectstart'])
    document.addEventListener(type, e => {
      if (!typing(e) && document.body.classList.contains('touch')) e.preventDefault();
    });
  // A swipe that starts on the frame of the page would rubber-band the whole game.
  document.addEventListener(
    'touchmove',
    e => {
      if (e.touches.length > 1 || e.target === document.body || e.target === document.documentElement) e.preventDefault();
    },
    { passive: false }
  );
})();
