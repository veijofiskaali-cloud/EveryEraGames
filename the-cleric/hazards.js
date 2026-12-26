'use strict';
// Environmental hazards, placed from the map and tied to the region:
//  - ice (Stoneback Pass): the paladin slides and keeps momentum; cracked thin ice
//    gives way under weight, dropping everyone on it into the cold water;
//  - bog (the Saltfen): sinking pools slow every step, the paladin sinks deeper
//    the longer they stand and the fen starts to pull once they are under;
//  - loose ceiling (the Debtors' Mine, the Quarry chambers): stepping beneath it
//    or striking hard nearby brings rocks down a moment later, on friend and foe.
// Enemies suffer the same ground, so a careful paladin can lure them onto it.
// Tuning lives in C.HAZARD_TUNING. Hazards keep no saved state.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hash = s => {
    let h = 2166136261;
    for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) / 4294967296;
  };

  C.HAZARD_TUNING = {
    ice: {
      count: 10,
      thinShare: 0.4,
      radius: [2.2, 3.4],
      thinRadius: [1.5, 2.1],
      grip: 2.4, // how fast steering catches up, per second
      drag: 0.85, // how fast a slide dies away without steering
      breakTime: 1.1, // seconds of weight before thin ice gives way
      enemyWeight: 0.5,
      plunge: 0.14, // share of max vitality lost when the ice breaks
      enemyPlunge: 0.3,
      chill: 3, // seconds of slowed steps after the plunge
      chillSpeed: 0.6,
      refreeze: 25
    },
    bog: {
      count: 12,
      radius: [1.9, 3.2],
      sinkTime: 2.5, // seconds to sink fully
      riseTime: 1, // seconds to climb out fully
      slow: 0.6, // speed lost when fully sunk
      enemySpeed: 0.55,
      pullEvery: 1.2,
      pull: 0.05 // share of max vitality per pull once sunk
    },
    rocks: {
      count: 6,
      radius: [1.4, 1.9],
      warning: 1.1, // seconds between the first dust and the fall
      cooldown: 14,
      damage: 0.16,
      enemyDamage: 0.35,
      bossDamage: 0.08,
      strikeReach: 2.5,
      heavy: ['power', 'stun', 'sweep', 'whirlwind']
    }
  };
  /** Which hazard each region carries. */
  C.HAZARD_AREAS = [
    [/^ub_pass/, 'ice'],
    [/^ub_marsh/, 'bog'],
    [/^(ab_mine|quarry)/, 'rocks']
  ];
  C.HAZARD_INFO = {
    ice: {
      name: 'Ice underfoot',
      text: 'The ground here is frozen. Your steps carry on after you stop them, and cracked ice will not hold for long.'
    },
    bog: {
      name: 'Sinking ground',
      text: 'The fen takes your feet. Stand still too long and it will take more.'
    },
    rocks: {
      name: 'Loose ceiling',
      text: 'Dust falls from the beams. Whatever stands below when the rock comes down will feel it.'
    }
  };
  C.hazardKind = function (m) {
    const id = typeof m === 'string' ? m : m?.id;
    return (id && C.HAZARD_AREAS.find(([re]) => re.test(id))?.[1]) || null;
  };

  // ---- Placement ------------------------------------------------------------------
  const placed = new WeakMap();
  function open(m, x, y) {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (!C.canStand(m, x + dx + 0.5, y + dy + 0.5) || m.ground?.[y + dy]?.[x + dx] === 3)
          return false;
    return true;
  }
  function between([a, b], r) {
    return a + (b - a) * r;
  }
  /** Fixed hazard zones for one map, chosen from the map alone. */
  C.hazardPlaces = function (m) {
    if (placed.has(m)) return placed.get(m);
    const kind = C.hazardKind(m),
      out = [];
    placed.set(m, out);
    if (!kind) return out;
    const t = C.HAZARD_TUNING[kind],
      exits = (m.objects || []).filter(o => o.type === 'exit'),
      fixed = [...(m.objects || []), ...(m.actors || []).filter(a => a.type === 'npc')];
    // Keep clear of the other features placed from the map.
    const finds = C.hasDungeonFinds?.(m) ? Object.values(C.findPlaces(m)).filter(Boolean) : [];
    const acts = C.activityPlaces ? Object.values(C.activityPlaces(m) || {}).flat() : [];
    const keep = [...finds, ...acts.filter(p => p && typeof p.x === 'number')];
    const cells = [];
    for (let y = 2; y < m.h - 2; y++)
      for (let x = 2; x < m.w - 2; x++) {
        const p = { x: x + 0.5, y: y + 0.5 };
        if (!open(m, x, y) || dist(p, m.spawn) < 8) continue;
        if (exits.some(o => dist(o, p) < 5) || fixed.some(o => dist(o, p) < 4)) continue;
        if (keep.some(o => dist(o, p) < 5)) continue;
        cells.push({ ...p, r: hash(m.id + ':hz:' + (m.seed ?? '') + ':' + x + ',' + y) });
      }
    cells.sort((a, b) => a.r - b.r);
    for (const c of cells) {
      if (out.length >= t.count) break;
      const i = out.length,
        thin = kind === 'ice' && (i % 5) / 5 >= 1 - t.thinShare,
        r = between(thin ? t.thinRadius : t.radius, (c.r * 9973) % 1);
      if (out.some(z => dist(z, c) < z.r + r + 2.5)) continue;
      out.push({ id: m.id + '-hz-' + i, kind: thin ? 'thin' : kind, x: c.x, y: c.y, r });
    }
    return out;
  };

  // ---- Runtime --------------------------------------------------------------------
  function makeHazards(g) {
    g.envHazards = C.hazardPlaces(g.map).map(z => ({
      ...z,
      load: 0,
      brokenAt: -1e9,
      fallAt: 0,
      readyAt: 0,
      landedAt: -1e9
    }));
    const p = g.player;
    p.slide = null;
    p.sink = 0;
    p.chill = 0;
    p.pullAt = 0;
  }
  /** The hazard zone under a point, if any. */
  G.hazardAt = function (x, y, kinds) {
    for (const z of this.envHazards || [])
      if ((!kinds || kinds.includes(z.kind)) && Math.hypot(x - z.x, y - z.y) < z.r) return z;
    return null;
  };
  function iceUnder(g, e) {
    const z = g.hazardAt(e.x, e.y, ['ice', 'thin']);
    return z && !(z.kind === 'thin' && g.time - z.brokenAt < C.HAZARD_TUNING.ice.refreeze)
      ? z
      : null;
  }
  function holeUnder(g, e) {
    const z = g.hazardAt(e.x, e.y, ['thin']);
    return z && g.time - z.brokenAt < C.HAZARD_TUNING.ice.refreeze ? z : null;
  }
  function notice(g, kind) {
    const key = 'hz_seen_' + (kind === 'thin' ? 'ice' : kind);
    if (g.flags[key]) return;
    g.flag(key);
    const info = C.HAZARD_INFO[kind === 'thin' ? 'ice' : kind];
    g.toast(info.name, info.text);
  }

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify);
    if (result) makeHazards(this);
    return result;
  };

  // Movement: ice keeps momentum, bog and chill slow every step.
  const stepEntity = G.stepEntity;
  G.stepEntity = function (e, dx, dy) {
    if (!this.envHazards?.length) return stepEntity.call(this, e, dx, dy);
    const p = this.player,
      dt = this.hazardDt || 0;
    if (e === p) {
      let k = 1;
      if (p.chill > 0) k *= C.HAZARD_TUNING.ice.chillSpeed;
      if (p.sink > 0) k *= 1 - C.HAZARD_TUNING.bog.slow * p.sink;
      if (holeUnder(this, p)) k *= 0.5;
      dx *= k;
      dy *= k;
      if (dt > 0 && this.hazardSteer && iceUnder(this, p)) {
        const t = C.HAZARD_TUNING.ice,
          want = { x: dx / dt, y: dy / dt },
          s = p.slide || want,
          a = 1 - Math.exp(-t.grip * dt);
        p.slide = { x: s.x + (want.x - s.x) * a, y: s.y + (want.y - s.y) * a };
        p.slid = true;
        return stepEntity.call(this, e, p.slide.x * dt, p.slide.y * dt);
      }
      return stepEntity.call(this, e, dx, dy);
    }
    if (!e.boss && this.hazardAt(e.x, e.y, ['bog'])) {
      dx *= C.HAZARD_TUNING.bog.enemySpeed;
      dy *= C.HAZARD_TUNING.bog.enemySpeed;
    }
    return stepEntity.call(this, e, dx, dy);
  };

  // Only walking slides; lunges and knockbacks keep their own distance.
  const move = G.move;
  G.move = function (...args) {
    this.hazardSteer = true;
    try {
      return move.apply(this, args);
    } finally {
      this.hazardSteer = false;
    }
  };
  const followPath = G.followPath;
  G.followPath = function (e, ...rest) {
    if (e !== this.player) return followPath.call(this, e, ...rest);
    this.hazardSteer = true;
    try {
      return followPath.call(this, e, ...rest);
    } finally {
      this.hazardSteer = false;
    }
  };

  function breakIce(g, z) {
    const t = C.HAZARD_TUNING.ice,
      p = g.player;
    z.brokenAt = g.time;
    z.load = 0;
    g.fx.push({ type: 'ring', x: z.x, y: z.y, r: z.r, color: '#bfe3f0', life: 0.7, total: 0.7 });
    g.float(z, 'THE ICE BREAKS', '#bfe3f0');
    g.sound('water');
    for (const e of [...g.enemies])
      if (e.hp > 0 && dist(e, z) < z.r)
        g.hurtEnemy(e, e.maxHP * (e.boss ? t.enemyPlunge * 0.25 : t.enemyPlunge), 'ice');
    if (dist(p, z) < z.r) {
      p.hurt = 0;
      g.takeDamage(g.maxHP() * t.plunge, null, true);
      if (p.hp <= 0) return;
      p.chill = t.chill;
      p.slide = null;
      // Climb out to the nearest firm edge.
      const a = Math.atan2(p.y - z.y, p.x - z.x);
      for (let i = 0; i < 12; i++) {
        const b = a + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6,
          x = z.x + Math.cos(b) * (z.r + 0.4),
          y = z.y + Math.sin(b) * (z.r + 0.4);
        if (C.canStand(g.map, x, y)) {
          p.x = x;
          p.y = y;
          break;
        }
      }
      g.toast('Through the ice', 'The cold water closes over you. You claw your way out, shaking.');
    }
  }
  function triggerRocks(g, z) {
    if (z.fallAt || g.time < z.readyAt) return false;
    const warning = C.HAZARD_TUNING.rocks.warning;
    z.fallAt = g.time + warning;
    g.fx.push({ type: 'rockfall', x: z.x, y: z.y, r: z.r, life: warning, total: warning });
    g.sound('stone', z.x, z.y);
    return true;
  }
  function dropRocks(g, z) {
    const t = C.HAZARD_TUNING.rocks,
      p = g.player;
    z.fallAt = 0;
    z.readyAt = g.time + t.cooldown;
    z.landedAt = g.time;
    g.hitShake = Math.max(g.hitShake || 0, 0.22);
    g.sound('stone', z.x, z.y);
    g.fx.push({ type: 'ring', x: z.x, y: z.y, r: z.r, color: '#a39276', life: 0.6, total: 0.6 });
    g.fx.push({ type: 'rockdust', x: z.x, y: z.y, r: z.r, life: 1.2, total: 1.2 });
    for (const e of [...g.enemies])
      if (e.hp > 0 && dist(e, z) < z.r + 0.2)
        g.hurtEnemy(e, e.maxHP * (e.boss ? t.bossDamage : t.enemyDamage), 'rock');
    if (p.hp > 0 && dist(p, z) < z.r + 0.2) g.takeDamage(g.maxHP() * t.damage, z, true);
  }

  const tick = G.tick;
  G.tick = function (dt, input) {
    const p = this.player;
    this.hazardDt = dt;
    p.slid = false;
    const out = tick.call(this, dt, input);
    this.hazardDt = 0;
    if (!this.envHazards?.length || this.paused || p.hp <= 0) return out;
    const ice = C.HAZARD_TUNING.ice,
      bog = C.HAZARD_TUNING.bog;
    p.chill = Math.max(0, (p.chill || 0) - dt);
    // A slide carries on when the paladin stops steering.
    if (iceUnder(this, p)) {
      notice(this, 'ice');
      if (!p.slid && p.slide) {
        stepEntity.call(this, p, p.slide.x * dt, p.slide.y * dt);
        const d = Math.exp(-ice.drag * dt);
        p.slide = { x: p.slide.x * d, y: p.slide.y * d };
        if (Math.hypot(p.slide.x, p.slide.y) < 0.08) p.slide = null;
      }
    } else p.slide = null;
    // Thin ice takes weight until it breaks.
    for (const z of this.envHazards) {
      if (z.kind !== 'thin' || this.time - z.brokenAt < ice.refreeze) continue;
      let w = dist(p, z) < z.r ? 1 : 0;
      for (const e of this.enemies) if (e.hp > 0 && dist(e, z) < z.r) w += ice.enemyWeight;
      z.load = w ? z.load + w * dt : Math.max(0, z.load - dt * 0.5);
      if (z.load >= ice.breakTime) breakIce(this, z);
      if (p.hp <= 0) return out;
    }
    // The fen takes the paladin's feet.
    if (this.hazardAt(p.x, p.y, ['bog'])) {
      notice(this, 'bog');
      p.sink = Math.min(1, (p.sink || 0) + dt / bog.sinkTime);
      if (p.sink >= 1 && this.time >= (p.pullAt || 0)) {
        p.pullAt = this.time + bog.pullEvery;
        p.hurt = 0;
        this.takeDamage(this.maxHP() * bog.pull, null, false);
        if (p.hp <= 0) return out;
        this.float({ x: p.x + 0.6, y: p.y - 0.6 }, 'THE FEN PULLS', '#9bb38a');
      }
    } else {
      p.sink = Math.max(0, (p.sink || 0) - dt / bog.riseTime);
      p.pullAt = 0;
    }
    // Loose ceilings.
    for (const z of this.envHazards) {
      if (z.kind !== 'rocks') continue;
      if (z.fallAt && this.time >= z.fallAt) dropRocks(this, z);
      else if (!z.fallAt && dist(p, z) < z.r && triggerRocks(this, z)) notice(this, 'rocks');
      if (p.hp <= 0) return out;
    }
    return out;
  };

  // Heavy blows shake the beams.
  const maceImpact = G.maceImpact;
  G.maceImpact = function (...args) {
    const out = maceImpact.apply(this, args),
      p = this.player,
      t = C.HAZARD_TUNING.rocks;
    if (this.envHazards?.length && t.heavy.includes(p.meleeKind))
      for (const z of this.envHazards)
        if (z.kind === 'rocks' && dist(p, z) < z.r + t.strikeReach) triggerRocks(this, z);
    return out;
  };
})();
