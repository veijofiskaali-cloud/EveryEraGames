'use strict';
// Undertoll ambience and darkness, and the sound of coming home to Bellhollow.
(() => {
  const C = Cleric,
    G = C.Game?.prototype,
    R = C.Renderer?.prototype,
    S = C.Sound?.prototype,
    clamp01 = n => Math.max(0, Math.min(1, n)),
    distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const A = (C.ATMOSPHERE = {
    depthRange: [1, 12],
    radiusRange: [9, 6],
    // Fallback cues for foes with no vocal family (C.vocalFamily returns null).
    unvoiced: { rat: 'step_earth', thorn_crawler: 'impact_wood', root_archer: 'impact_wood', default: 'impact_bone' },
    /** Undertoll sight: the depth's light, never wider than the cleric's own vision. */
    sight(g) {
      const own = typeof g.vision === 'function' ? g.vision() + 1 : Infinity;
      return Math.min(A.radius(g.map.depth), own);
    },
    radius(depth) {
      const [first, last] = A.depthRange,
        [wide, narrow] = A.radiusRange,
      progress = clamp01(((Number.isFinite(depth) ? depth : first) - first) / (last - first));
      return wide + (narrow - wide) * progress;
    }
  });

  // The Undertoll's light pass replaces exploration fog with an isometric veil.
  // Draw it before the existing lights so flames still cast warm pools.
  if (R?.light && R.fog) {
    const fog = R.fog,
      light = R.light;
    R.fog = function (...args) {
      if (!this.g.map.descent) return fog.apply(this, args);
    };
    R.light = function (...args) {
      const g = this.g;
      if (!g.map.descent) return light.apply(this, args);
      const c = this.ctx,
        p = C.renderPosition(g.player, this.alpha ?? 1),
        center = this.screen(p.x, p.y),
        radius = A.sight(g),
        tile = Math.SQRT2 * 32,
        featherIn = 2,
        featherOut = 2.5;
      c.save();
      c.translate(center.x, center.y);
      c.scale(1, 0.5);
      const veil = c.createRadialGradient(0, 0, (radius - featherIn) * tile, 0, 0, (radius + featherOut) * tile);
      veil.addColorStop(0, '#0a080700');
      veil.addColorStop(featherIn / (featherIn + featherOut), '#0a0807b8');
      veil.addColorStop(1, '#080605f2');
      c.fillStyle = veil;
      c.fillRect(-center.x, -2 * center.y, this.W, 2 * this.H);
      c.restore();
      return light.apply(this, args);
    };
  }
  if (R?.isEntityVisible) {
    const visible = R.isEntityVisible;
    R.isEntityVisible = function (e) {
      const g = this.g;
      if (!g.map.descent || !g.enemies.includes(e)) return visible.call(this, e);
      const alpha = this.alpha ?? 1,
        p = C.renderPosition(g.player, alpha),
        q = C.renderPosition(e, alpha);
      return distance(p, q) <= A.sight(g) && g.los(p, q);
    };
  }

  if (!S || !G || !C.AMBIENCE_BEDS) return;
  const audioDir = 'audio/sfx/',
    themes = {
      ossuary: { music: 'crypt', rms: 0.0467, peak: 0.3768, calls: ['ossuary_drip', 'ossuary_chain'] },
      cisterns: { music: 'water', rms: 0.0390, peak: 0.2327, calls: ['cisterns_gate', 'cisterns_drop'] },
      caverns: { music: 'forest', rms: 0.0453, peak: 0.2653, calls: ['caverns_roots', 'caverns_tremor'] },
      casting: { music: 'sanctum', rms: 0.0451, peak: 0.2378, calls: ['casting_hammer', 'casting_draft'] }
    },
    areas = new Set();

  for (const [theme, { rms, peak, calls }] of Object.entries(themes)) {
    const key = 'ut_' + theme,
      kinds = calls.map(name => 'amb_ut_call_' + name);
    C.AMBIENCE_BEDS[key] = [{ url: audioDir + 'amb_' + key + '_01.ogg', rms, peak }];
    C.AMBIENT_CALLS[key] = [kinds, 36, 84];
    for (const kind of kinds)
      C.SOUND_LIBRARY[kind] = { files: [kind], lazy: true, mastered: true, vary: 0.03 };
  }
  C.SOUND_LIBRARY.sanctuary = { files: ['sanctuary_01'], like: 'bell', mastered: true, vary: 0, deferred: true };
  C.MUSIC_DUCK.sanctuary = { depth: 0.82, hold: 1.3, attack: 0.1 };

  function registerArea(id, map) {
    if (!/^ut_(?:[1-9]|1[0-2])$/.test(id) || !map?.descent || !Object.hasOwn(themes, map.utTheme) || areas.has(id)) return;
    const match = new RegExp('^' + id + '$');
    C.AMBIENCE_AREAS.push([match, 'ut_' + map.utTheme]);
    C.MUSIC_AREAS.push([match, themes[map.utTheme].music]);
    areas.add(id);
  }
  for (const [id, map] of Object.entries(C.MAPS)) registerArea(id, map);

  const loading = new WeakSet(),
    sanctuary = new WeakSet(),
    homeward = new WeakSet(),
    load = G.load,
    loadArea = G.loadArea;
  G.load = function (...args) {
    loading.add(this);
    try {
      return load.apply(this, args);
    } finally {
      loading.delete(this);
    }
  };
  G.loadArea = function (...args) {
    const from = this.area,
      result = loadArea.apply(this, args);
    if (result) {
      registerArea(this.area, this.map);
      // Arm the sting when the cleric leaves a place with foes (a dungeon, a
      // road, the Undertoll) and ring it on reaching Bellhollow itself, so the
      // inn's door or a walk back along a road does not ring it twice.
      if (loading.has(this)) {
        sanctuary.delete(this);
        homeward.delete(this);
      } else if (this.area === 'village') {
        if (homeward.delete(this) || (from && C.MAPS[from]?.danger > 0)) sanctuary.add(this);
      } else {
        sanctuary.delete(this);
        if (from && from !== 'village' && C.MAPS[from]?.danger > 0) homeward.add(this);
      }
    }
    return result;
  };

  const nextFoe = new WeakMap();
  function unseenFoe(sound, game) {
    const p = game.player;
    if (game.area === 'village' || game.paused || sound.paused || p.hp <= 0 ||
        !game.enemies.length || typeof game.vision !== 'function' ||
        sound.settings.effects <= 0 || sound.settings.master <= 0 || game.time < (nextFoe.get(game) ?? 0)) return;

    nextFoe.set(game, game.time + 4 + Math.random() * 3);
    const sight = game.map.descent ? A.sight(game) : Math.min(11, game.vision() + 1),
      candidates = [];
    for (const e of game.enemies) {
      if (e.active || e.hp <= 0 || e.summoned) continue;
      const d = distance(p, e);
      if (d > 14 || (d <= sight && game.los(p, e))) continue;
      // Foes without a voice of their own (rats, root crawlers, binders) still
      // give themselves away: a scrape, a rustle of bone or wood in the dark.
      const family = C.vocalFamily?.(e),
        kind = family ? 'vocal_' + family : A.unvoiced[e.type] || A.unvoiced.default;
      candidates.push({ e, d, kind });
    }
    if (!candidates.length) return;
    const { e, d, kind } = candidates[Math.floor(Math.random() * candidates.length)];
    sound._voice(kind, {
      group: 'effects',
      gain: C.Sound.gainOf(kind) * 0.18,
      distance: d,
      pan: (e.x - p.x - e.y + p.y) / 10
    });
  }

  // A second loop on the ambient bus leaves the wind and zone music in place.
  const hearths = new WeakMap(),
    fireProps = new WeakMap(),
    fireBed = C.AMBIENCE_BEDS.hearth.find(b => b.peak < 1);
  function hearthLevel(game) {
    if (game.area !== 'village' && game.area !== 'inn') return 0;
    const p = game.player,
      bounds = game.map.villageLayout?.bounds,
      inTown = o => !bounds || (o.x >= bounds.x && o.x < bounds.x + bounds.w &&
        o.y >= bounds.y && o.y < bounds.y + bounds.h);
    let nearest = 5;
    for (const o of game.objects || [])
      if (o.type === 'rest' && o.lit !== false && inTown(o) && !/lantern/i.test(o.label || ''))
        nearest = Math.min(nearest, distance(p, o));
    const props = game.map.props;
    if (props && !fireProps.has(props))
      fireProps.set(props, props.filter(o => o.type === 'brazier' || o.type === 'hearth' ||
        (o.type === 'torch' && (!o.lantern || o.lantern === 'camp'))));
    for (const o of fireProps.get(props) || [])
      if (o.lit !== false && inTown(o)) nearest = Math.min(nearest, distance(p, o));
    return (1 - nearest / 5) ** 2;
  }
  function updateHearth(sound, game) {
    const ctx = sound.ctx,
      level = game && sound.settings.ambient > 0 && sound.settings.master > 0 ? hearthLevel(game) : 0;
    let fire = hearths.get(sound);
    if (!fire) {
      if (!level || !fireBed || typeof Audio === 'undefined' || !ctx.createMediaElementSource) return;
      const el = new Audio((C.audioUrl || (u => u))(fireBed.url)),
        source = ctx.createMediaElementSource(el),
        amp = ctx.createGain();
      el.loop = true;
      amp.gain.setValueAtTime(0, ctx.currentTime);
      source.connect(amp);
      amp.connect(sound.groups.ambient);
      fire = { el, source, amp, level: 0 };
      hearths.set(sound, fire);
      // Known to S.wake, so a refused or interrupted play is taken up at the next touch.
      sound._hearth = fire;
    }
    if (fire.level === level) return;
    fire.level = level;
    fire.wanted = level > 0;
    fire.amp.gain.setTargetAtTime(level * C.bedGain(fireBed) * 0.42, ctx.currentTime, 0.22);
    clearTimeout(fire.stop);
    if (level && fire.el.paused) fire.el.play()?.catch?.(() => {});
    if (!level) {
      fire.stop = setTimeout(() => fire.el.pause(), 1200);
      fire.stop.unref?.();
    }
  }

  const update = S.update,
    detail = S._detail,
    scene = S.scene,
    dispose = S.dispose;
  S.update = function (game, dt) {
    const result = update.call(this, game, dt);
    if (this.ctx?.state === 'running') {
      if (sanctuary.delete(game) && this.settings.effects > 0 && this.settings.master > 0)
        this.play('sanctuary', { strength: 0.55 });
      unseenFoe(this, game);
      updateHearth(this, game);
    }
    return result;
  };
  S._detail = function () {
    if (!areas.has(this._area)) return detail.call(this);
    this.nextAmb = this.ctx.currentTime + 8;
  };
  S.scene = function (name) {
    if (name === 'title' && this.ctx) updateHearth(this, null);
    return scene.call(this, name);
  };
  S.dispose = function (...args) {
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
