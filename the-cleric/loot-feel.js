'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    R = C.Renderer?.prototype,
    TAU = Math.PI * 2;
  const T = (C.LOOT_FEEL = {
    stop: { foe: 0.05, elite: 0.09, boss: 0.18 },
    death: {
      foe: { thud: 'kill_thud', life: 0.8, weight: 1 },
      elite: { thud: 'kill_thud_heavy', life: 0.95, weight: 1.4 },
      boss: { thud: 'kill_thud_heavy', life: 1.2, weight: 1.85 }
    },
    flight: {
      duration: 0.45, height: 32, turns: 2, lift: 12, itemScatter: 0.68,
      goldScatter: 0.66, bossScatter: 1.08, whoosh: 'drop_whoosh'
    },
    gold: {
      // Base, bonus minimum and number of possible bonus rolls.
      foe: [3, 1, 5], elite: [3, 7, 7], boss: [25, 15, 24],
      bossThirdPileChance: 0.5,
      color: '#d9b670'
    },
    goldPiles: {
      medium: 9, large: 18,
      coins: [3, 6, 10],
      radii: [7, 10, 14]
    },
    labels: { commonLimit: 8, hudPadding: 7, edge: 3, gap: 3, lift: 50 },
    manualReach: 2.7,
    hintReach: 2.35,
    landing: {
      common: 'drop_common', uncommon: 'drop_magic', magic: 'drop_magic',
      rare: 'drop_rare', relic: 'drop_relic'
    },
    sounds: {
      drop_common: { files: ['drop_common_01'], like: 'step_earth', level: 0.31 },
      drop_magic: { files: ['drop_magic_01'], like: 'impact_metal', level: 0.46 },
      drop_rare: { files: ['drop_rare_01'], like: 'bell', level: 0.43, vary: 0.01 },
      drop_relic: { files: ['drop_relic_01'], like: 'bell', level: 0.47, vary: 0.01 },
      drop_whoosh: { files: ['swing_02'], like: 'swing', level: 0.32 },
      gold_drop: { files: ['gold_drop_01', 'gold_drop_02', 'gold_drop_03'], like: 'loot', level: 0.55 },
      gold_pickup: { files: ['gold_pickup_01', 'gold_pickup_02', 'gold_pickup_03'], like: 'loot', level: 0.78 },
      kill_thud: { files: ['kill_thud_01'], like: 'death', level: 0.78 },
      kill_thud_heavy: { files: ['kill_thud_02'], like: 'bossdeath', level: 0.87 }
    }
  });
  if (C.SOUND_LIBRARY) Object.assign(C.SOUND_LIBRARY, T.sounds);

  const rank = e => (e.boss ? 'boss' : e.elite ? 'elite' : 'foe');
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  C.deathFeel = e => T.death[rank(e)];
  G.killImpact = function (e) {
    // A kill never adds more than the boss value, but it must not cut short a
    // longer stop already running (a Grand technique or a canticle).
    this.hitStop = Math.max(this.hitStop || 0, T.stop[rank(e)]);
    this.sound(C.deathFeel(e).thud, e.x, e.y);
  };

  // Saved flight metadata describes the drop, while only this session's throws animate.
  const flights = new WeakSet(),
    activeFlight = d => flights.has(d.flight);
  function startFlight(g, d, origin) {
    d.flight = { start: g.time, x: origin.x, y: origin.y };
    flights.add(d.flight);
  }
  C.dropProgress = (d, time) => activeFlight(d)
    ? Math.max(0, Math.min(1, (time - d.flight.start + 1e-9) / T.flight.duration))
    : 1;
  C.dropLanded = (d, time) => C.dropProgress(d, time) === 1;
  C.lootReducedMotion = () =>
    !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const dropLoot = G.dropLoot;
  if (dropLoot) G.dropLoot = function (source, x, y, options = {}) {
    const count = this.worldState().drops?.length || 0,
      d = dropLoot.call(this, source, x, y, options);
    if (d && this.worldState().drops.length > count) {
      const chest = String(source).startsWith('chest:') &&
        this.objects.find(o => o.id === String(source).slice(6));
      const origin = options.origin || chest || d;
      startFlight(this, d, origin);
      this.sound(T.flight.whoosh, origin.x, origin.y);
    }
    return d;
  };

  // Rotate away from walls, and shrink the scatter in tight corners.
  function landingSpot(g, origin, angle, radius, used = []) {
    for (const scale of [1, 0.5, 0.25])
      for (let turn = 0; turn < 8; turn++) {
        const a = angle + (turn * TAU) / 8,
          scatter = radius * scale,
          spot = { x: origin.x + Math.cos(a) * scatter, y: origin.y + Math.sin(a) * scatter };
        if (C.clearRoute(g.map, origin, spot) && used.every(d => distance(d, spot) > scatter / 2))
          return spot;
      }
    return origin;
  }
  G.lootLandingSpot = function (e, roll) {
    return landingSpot(this, e, (roll + 0.5) * TAU, T.flight.itemScatter);
  };
  G.dropKillGold = function (e, roll) {
    const ws = this.worldState(),
      [base, min, range] = T.gold[rank(e)],
      total = base + min + Math.floor(roll * range),
      count = e.boss ? 2 + Number(roll < T.gold.bossThirdPileChance) : 1,
      piles = [];
    for (let i = 0; i < count; i++) {
      const amount = Math.floor(total / count) + Number(i < total % count),
        radius = e.boss ? T.flight.bossScatter : T.flight.goldScatter,
        { x, y } = landingSpot(this, e, (roll + i / count) * TAU, radius, piles),
        d = {
          id: 'gold:' + e.id + ':' + (ws.run || 0) + ':' + i,
          type: 'gold', amount, x, y, label: amount + ' gold', claimed: false
        };
      startFlight(this, d, e);
      piles.push(d);
    }
    ws.drops.push(...piles);
  };
  /** One extra coin pile thrown from a foe (a picker's purse, say); returns it. */
  G.dropGoldPile = function (e, amount, key = 'extra') {
    const ws = this.worldState(),
      id = 'gold:' + e.id + ':' + (ws.run || 0) + ':' + key;
    if (!(amount > 0) || ws.drops.some(d => d.id === id)) return null;
    const { x, y } = landingSpot(this, e, (amount * 0.618) % 1 * TAU, T.flight.goldScatter, this.goldDrops()),
      d = { id, type: 'gold', amount, x, y, label: amount + ' gold', claimed: false };
    startFlight(this, d, e);
    ws.drops.push(d);
    return d;
  };
  C.goldPileSize = amount => amount >= T.goldPiles.large ? 2 : Number(amount >= T.goldPiles.medium);
  G.goldDrops = function () {
    return (this.worldState().drops || []).filter(d => d.type === 'gold' && !d.claimed);
  };
  const playable = g => !g.paused && g.player.hp > 0;
  G.collectGold = function (value) {
    const d = this.goldDrops().find(o => o.id === (value?.id ?? value));
    if (!d || !playable(this) || activeFlight(d) ||
        distance(d, this.player) > T.manualReach) return false;
    d.claimed = true;
    // A taken pile has no further use; keep it out of the save (kills add one to three).
    const drops = this.worldState().drops, at = drops.indexOf(d);
    if (at >= 0) drops.splice(at, 1);
    if (this.goldTarget === d.id) this.goldTarget = null;
    this.player.gold += d.amount;
    this.sound('gold_pickup', d.x, d.y);
    this.float(d, '+' + d.amount + ' gold', T.gold.color);
    this.emit('changed');
    this.emit('save');
    return true;
  };

  const baseInteract = G.baseInteract;
  G.baseInteract = function (o = this.nearest()) {
    return o?.type === 'gold' ? this.collectGold(o) : baseInteract.call(this, o);
  };
  const nearest = G.nearest;
  G.nearest = function () {
    let best = nearest.call(this),
      reach = best ? Math.min(T.hintReach, distance(best, this.player)) : T.hintReach;
    for (const d of this.goldDrops()) {
      if (!C.dropLanded(d, this.time)) continue;
      const range = distance(d, this.player);
      if (range < reach) {
        best = d;
        reach = range;
      }
    }
    return best;
  };
  const approach = G.approach;
  G.approach = function (o) {
    this.goldTarget = null;
    if (o?.type !== 'gold') return approach.call(this, o);
    if (!this.goldDrops().some(d => d.id === o.id)) return false;
    this.lootTarget = this.giftTarget = null;
    this.moveTo(o.x, o.y);
    if (!this.path.length) return this.collectGold(o);
    this.goldTarget = o.id;
    return true;
  };
  function collectNearbyGold(g, taken = []) {
    for (const d of g.goldDrops())
      if (distance(d, g.player) <= C.PICKUP_REACH && g.collectGold(d)) taken.push(d.id);
    return taken;
  }
  const autoPickup = G.autoPickup;
  G.autoPickup = function () {
    return collectNearbyGold(this, autoPickup?.call(this));
  };

  const tick = G.tick;
  G.tick = function (dt, input = {}) {
    const area = this.area,
      p = this.player,
      { x, y } = p,
      result = tick.call(this, dt, input);
    if (!playable(this) || area !== this.area) return result;
    const landedGold = [];
    for (const d of this.worldState().drops || []) {
      if (!activeFlight(d) || !C.dropLanded(d, this.time)) continue;
      delete d.flight;
      if (d.claimed) continue;
      if (d.type === 'gold') landedGold.push(d);
      const id = d.type === 'gold' ? 'gold_drop' : T.landing[d.tier] || T.landing.common;
      this.sound(id, d.x, d.y);
    }
    // Vestry checks contact before the landing pass.
    if ((landedGold.length || !autoPickup) && Math.hypot(p.x - x, p.y - y) > 0.001)
      collectNearbyGold(this);
    // Review fix 5: a pile that lands within reach of a cleric standing still
    // (the usual case in melee) is taken as it lands, not on the next step.
    for (const d of landedGold)
      if (!d.claimed && distance(d, p) <= C.PICKUP_REACH) this.collectGold(d);
    if (this.goldTarget) {
      const d = this.goldDrops().find(o => o.id === this.goldTarget);
      if (!d || input.dx || input.dy) this.goldTarget = null;
      else if (distance(d, p) <= C.PICKUP_REACH && this.collectGold(d)) this.path = [];
    }
    return result;
  };

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const previous = this.area,
      result = loadArea.call(this, id, notify);
    if (result) {
      this.goldTarget = null;
      if (previous !== this.area)
        for (const d of this.world[previous]?.drops || [])
          if (activeFlight(d)) delete d.flight;
    }
    return result;
  };
  // Flight stamps only animate in the session that threw them; never save them.
  const saveData = C.saveData;
  C.saveData = function (g) {
    const s = saveData(g);
    // s.world is the live g.world: copy it before replacing an area's entry.
    if (s?.world && Object.values(s.world).some(ws => ws?.drops?.some?.(d => d?.flight))) {
      s.world = { ...s.world };
      for (const [area, ws] of Object.entries(s.world))
        if (Array.isArray(ws?.drops) && ws.drops.some(d => d?.flight))
          s.world[area] = { ...ws, drops: ws.drops.map(({ flight, ...d }) => d) };
    }
    return s;
  };
  const load = G.load;
  G.load = function (s) {
    // In-memory save objects may still share live flights with the old game.
    if (s?.world) {
      const changed = Object.entries(s.world).filter(([, ws]) =>
        Array.isArray(ws?.drops) && ws.drops.some(activeFlight)
      );
      if (changed.length) {
        const world = { ...s.world };
        for (const [area, ws] of changed)
          world[area] = {
            ...ws,
            drops: ws.drops.map(d => activeFlight(d) ? { ...d, flight: { ...d.flight } } : d)
          };
        s = { ...s, world };
      }
    }
    return load.call(this, s);
  };

  if (!R) return;
  R.visibleGoldDrops = function () {
    const g = this.g;
    return g.goldDrops().filter(d =>
      distance(d, g.player) < 6.5 && this.isEntityVisible?.(d) !== false && g.los(g.player, d)
    );
  };
  C.goldPileBounds = function (d, s) {
    const radius = T.goldPiles.radii[C.goldPileSize(d.amount)];
    return { left: s.x - radius - 3, right: s.x + radius + 3, top: s.y - 12, bottom: s.y + 5 };
  };
  const object = R.object;
  R.object = function (o) {
    if (o.type === 'gold') return this.loot(o);
    return object.call(this, o);
  };
  const pick = R.pick;
  R.pick = function (clientX, clientY) {
    const rect = this.contentRect?.() || this.canvas.getBoundingClientRect(),
      x = ((clientX - rect.left) * this.W) / rect.width,
      y = ((clientY - rect.top) * this.H) / rect.height,
      gold = this.visibleGoldDrops().filter(d => C.dropLanded(d, this.g.time)),
      inside = b => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom,
      label = this.lootLabelBounds?.find(inside);
    if (label?.type === 'gold') {
      const d = gold.find(d => d.id === label.id);
      if (d) return d;
    } else if (label?.type === 'gift') {
      const d = this.g.giftDrops?.().find(d => d.id === label.id);
      if (d) return d;
    }
    const hit = pick.call(this, clientX, clientY);
    if (hit && (label || hit.type === 'loot' || hit.type === 'gift')) return hit;
    return gold.find(d => inside(C.goldPileBounds(d, this.screen(d.x, d.y)))) || hit;
  };
})();
