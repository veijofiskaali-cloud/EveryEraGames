"use strict";
(() => {
  var _a, _b, _c;
  const C = Cleric, G = (_a = C.Game) == null ? void 0 : _a.prototype, R = (_b = C.Renderer) == null ? void 0 : _b.prototype, S = (_c = C.Sound) == null ? void 0 : _c.prototype, clamp01 = (n) => Math.max(0, Math.min(1, n)), distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const A = C.ATMOSPHERE = {
    depthRange: [1, 12],
    radiusRange: [9, 6],
    // Fallback cues for foes with no vocal family (C.vocalFamily returns null).
    unvoiced: { rat: "step_earth", thorn_crawler: "impact_wood", root_archer: "impact_wood", default: "impact_bone" },
    /** Undertoll sight: the depth's light, never wider than the cleric's own vision. */
    sight(g) {
      const own = typeof g.vision === "function" ? g.vision() + 1 : Infinity;
      return Math.min(A.radius(g.map.depth), own);
    },
    radius(depth) {
      const [first, last] = A.depthRange, [wide, narrow] = A.radiusRange, progress = clamp01(((Number.isFinite(depth) ? depth : first) - first) / (last - first));
      return wide + (narrow - wide) * progress;
    }
  };
  if ((R == null ? void 0 : R.light) && R.fog) {
    const fog = R.fog, light = R.light;
    R.fog = function(...args) {
      if (!this.g.map.descent) return fog.apply(this, args);
    };
    R.light = function(...args) {
      var _a2;
      const g = this.g;
      if (!g.map.descent) return light.apply(this, args);
      const c = this.ctx, p = C.renderPosition(g.player, (_a2 = this.alpha) != null ? _a2 : 1), center = this.screen(p.x, p.y), radius = A.sight(g), tile = Math.SQRT2 * 32, featherIn = 2, featherOut = 2.5;
      c.save();
      c.translate(center.x, center.y);
      c.scale(1, 0.5);
      const veil = c.createRadialGradient(0, 0, (radius - featherIn) * tile, 0, 0, (radius + featherOut) * tile);
      veil.addColorStop(0, "#0a080700");
      veil.addColorStop(featherIn / (featherIn + featherOut), "#0a0807b8");
      veil.addColorStop(1, "#080605f2");
      c.fillStyle = veil;
      c.fillRect(-center.x, -2 * center.y, this.W, 2 * this.H);
      c.restore();
      return light.apply(this, args);
    };
  }
  if (R == null ? void 0 : R.isEntityVisible) {
    const visible = R.isEntityVisible;
    R.isEntityVisible = function(e) {
      var _a2;
      const g = this.g;
      if (!g.map.descent || !g.enemies.includes(e)) return visible.call(this, e);
      const alpha = (_a2 = this.alpha) != null ? _a2 : 1, p = C.renderPosition(g.player, alpha), q = C.renderPosition(e, alpha);
      return distance(p, q) <= A.sight(g) && g.los(p, q);
    };
  }
  if (!S || !G || !C.AMBIENCE_BEDS) return;
  const audioDir = "audio/sfx/", themes = {
    ossuary: { music: "crypt", rms: 0.0467, peak: 0.3768, calls: ["ossuary_drip", "ossuary_chain"] },
    cisterns: { music: "water", rms: 0.039, peak: 0.2327, calls: ["cisterns_gate", "cisterns_drop"] },
    caverns: { music: "forest", rms: 0.0453, peak: 0.2653, calls: ["caverns_roots", "caverns_tremor"] },
    casting: { music: "sanctum", rms: 0.0451, peak: 0.2378, calls: ["casting_hammer", "casting_draft"] }
  }, areas = /* @__PURE__ */ new Set();
  for (const [theme, { rms, peak, calls }] of Object.entries(themes)) {
    const key = "ut_" + theme, kinds = calls.map((name) => "amb_ut_call_" + name);
    C.AMBIENCE_BEDS[key] = [{ url: audioDir + "amb_" + key + "_01.ogg", rms, peak }];
    C.AMBIENT_CALLS[key] = [kinds, 36, 84];
    for (const kind of kinds)
      C.SOUND_LIBRARY[kind] = { files: [kind], lazy: true, mastered: true, vary: 0.03 };
  }
  C.SOUND_LIBRARY.sanctuary = { files: ["sanctuary_01"], like: "bell", mastered: true, vary: 0, deferred: true };
  C.MUSIC_DUCK.sanctuary = { depth: 0.82, hold: 1.3, attack: 0.1 };
  function registerArea(id, map) {
    if (!/^ut_(?:[1-9]|1[0-2])$/.test(id) || !(map == null ? void 0 : map.descent) || !Object.hasOwn(themes, map.utTheme) || areas.has(id)) return;
    const match = new RegExp("^" + id + "$");
    C.AMBIENCE_AREAS.push([match, "ut_" + map.utTheme]);
    C.MUSIC_AREAS.push([match, themes[map.utTheme].music]);
    areas.add(id);
  }
  for (const [id, map] of Object.entries(C.MAPS)) registerArea(id, map);
  const loading = /* @__PURE__ */ new WeakSet(), sanctuary = /* @__PURE__ */ new WeakSet(), homeward = /* @__PURE__ */ new WeakSet(), load = G.load, loadArea = G.loadArea;
  G.load = function(...args) {
    loading.add(this);
    try {
      return load.apply(this, args);
    } finally {
      loading.delete(this);
    }
  };
  G.loadArea = function(...args) {
    var _a2, _b2;
    const from = this.area, result = loadArea.apply(this, args);
    if (result) {
      registerArea(this.area, this.map);
      if (loading.has(this)) {
        sanctuary.delete(this);
        homeward.delete(this);
      } else if (this.area === "village") {
        if (homeward.delete(this) || from && ((_a2 = C.MAPS[from]) == null ? void 0 : _a2.danger) > 0) sanctuary.add(this);
      } else {
        sanctuary.delete(this);
        if (from && from !== "village" && ((_b2 = C.MAPS[from]) == null ? void 0 : _b2.danger) > 0) homeward.add(this);
      }
    }
    return result;
  };
  const nextFoe = /* @__PURE__ */ new WeakMap();
  function unseenFoe(sound, game) {
    var _a2, _b2;
    const p = game.player;
    if (game.area === "village" || game.paused || sound.paused || p.hp <= 0 || !game.enemies.length || typeof game.vision !== "function" || sound.settings.effects <= 0 || sound.settings.master <= 0 || game.time < ((_a2 = nextFoe.get(game)) != null ? _a2 : 0)) return;
    nextFoe.set(game, game.time + 4 + Math.random() * 3);
    const sight = game.map.descent ? A.sight(game) : Math.min(11, game.vision() + 1), candidates = [];
    for (const e2 of game.enemies) {
      if (e2.active || e2.hp <= 0 || e2.summoned) continue;
      const d2 = distance(p, e2);
      if (d2 > 14 || d2 <= sight && game.los(p, e2)) continue;
      const family = (_b2 = C.vocalFamily) == null ? void 0 : _b2.call(C, e2), kind2 = family ? "vocal_" + family : A.unvoiced[e2.type] || A.unvoiced.default;
      candidates.push({ e: e2, d: d2, kind: kind2 });
    }
    if (!candidates.length) return;
    const { e, d, kind } = candidates[Math.floor(Math.random() * candidates.length)];
    sound._voice(kind, {
      group: "effects",
      gain: C.Sound.gainOf(kind) * 0.18,
      distance: d,
      pan: (e.x - p.x - e.y + p.y) / 10
    });
  }
  const hearths = /* @__PURE__ */ new WeakMap(), fireProps = /* @__PURE__ */ new WeakMap(), fireBed = C.AMBIENCE_BEDS.hearth.find((b) => b.peak < 1);
  function hearthLevel(game) {
    var _a2;
    if (game.area !== "village" && game.area !== "inn") return 0;
    const p = game.player, bounds = (_a2 = game.map.villageLayout) == null ? void 0 : _a2.bounds, inTown = (o) => !bounds || o.x >= bounds.x && o.x < bounds.x + bounds.w && o.y >= bounds.y && o.y < bounds.y + bounds.h;
    let nearest = 5;
    for (const o of game.objects || [])
      if (o.type === "rest" && o.lit !== false && inTown(o) && !/lantern/i.test(o.label || ""))
        nearest = Math.min(nearest, distance(p, o));
    const props = game.map.props;
    if (props && !fireProps.has(props))
      fireProps.set(props, props.filter((o) => o.type === "brazier" || o.type === "hearth" || o.type === "torch" && (!o.lantern || o.lantern === "camp")));
    for (const o of fireProps.get(props) || [])
      if (o.lit !== false && inTown(o)) nearest = Math.min(nearest, distance(p, o));
    return (1 - nearest / 5) ** 2;
  }
  function updateHearth(sound, game) {
    var _a2, _b2, _c2, _d;
    const ctx = sound.ctx, level = game && sound.settings.ambient > 0 && sound.settings.master > 0 ? hearthLevel(game) : 0;
    let fire = hearths.get(sound);
    if (!fire) {
      if (!level || !fireBed || typeof Audio === "undefined" || !ctx.createMediaElementSource) return;
      const el = new Audio((C.audioUrl || ((u) => u))(fireBed.url)), source = ctx.createMediaElementSource(el), amp = ctx.createGain();
      el.loop = true;
      amp.gain.setValueAtTime(0, ctx.currentTime);
      source.connect(amp);
      amp.connect(sound.groups.ambient);
      fire = { el, source, amp, level: 0 };
      hearths.set(sound, fire);
      sound._hearth = fire;
    }
    if (fire.level === level) return;
    fire.level = level;
    fire.wanted = level > 0;
    fire.amp.gain.setTargetAtTime(level * C.bedGain(fireBed) * 0.42, ctx.currentTime, 0.22);
    clearTimeout(fire.stop);
    if (level && fire.el.paused) (_b2 = (_a2 = fire.el.play()) == null ? void 0 : _a2.catch) == null ? void 0 : _b2.call(_a2, () => {
    });
    if (!level) {
      fire.stop = setTimeout(() => fire.el.pause(), 1200);
      (_d = (_c2 = fire.stop).unref) == null ? void 0 : _d.call(_c2);
    }
  }
  const update = S.update, detail = S._detail, scene = S.scene, dispose = S.dispose;
  S.update = function(game, dt) {
    var _a2;
    const result = update.call(this, game, dt);
    if (((_a2 = this.ctx) == null ? void 0 : _a2.state) === "running") {
      if (sanctuary.delete(game) && this.settings.effects > 0 && this.settings.master > 0)
        this.play("sanctuary", { strength: 0.55 });
      unseenFoe(this, game);
      updateHearth(this, game);
    }
    return result;
  };
  S._detail = function() {
    if (!areas.has(this._area)) return detail.call(this);
    this.nextAmb = this.ctx.currentTime + 8;
  };
  S.scene = function(name) {
    if (name === "title" && this.ctx) updateHearth(this, null);
    return scene.call(this, name);
  };
  S.dispose = function(...args) {
    const fire = hearths.get(this);
    if (fire) {
      clearTimeout(fire.stop);
      fire.el.pause();
      fire.source.disconnect();
      fire.amp.disconnect();
      hearths.delete(this);
    }
    return dispose.apply(this, args);
  };
})();
