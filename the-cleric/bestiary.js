'use strict';
// Regional enemy variants. Each variant reuses an existing walking sprite (its
// `look`) with its own tint and size, and fights with its own sequence of the
// attack kinds the engine already draws. A share of each region's ordinary
// enemies become that region's variants, chosen from the area and enemy id so
// the same foe appears on every visit.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  /** Reach of each attack kind, in tiles. */
  C.MOVE_RANGE = {
    melee: 1.45,
    sweep: 2.4,
    lunge: 2.65,
    bolt: 6,
    volley: 6,
    chain: 5.5,
    root: 5.5,
    fire: 5.5,
    toll: 3.2,
    rally: 6.5,
    mend: 6.5,
    cross: 4.5,
    seal: 4.6
  };
  const melee = 'melee',
    ranged = 'ranged';
  /**
   * Variant definitions. `hp`, `damage` multiply the enemy's scaled values;
   * `speed` replaces its speed. `moves` repeat in order.
   */
  C.BESTIARY = {
    bone_brute: {
      name: 'Ossuary Brute',
      role: melee,
      look: 'guard',
      scale: 1.22,
      tint: 'sepia(.35) brightness(.82) contrast(1.15)',
      hp: 1.6,
      damage: 1.25,
      speed: 1.25,
      moves: ['melee', 'sweep'],
      traits: ['shield']
    },
    grave_wisp: {
      name: 'Grave Wisp',
      role: ranged,
      look: 'listener',
      scale: 0.86,
      alpha: 0.64,
      tint: 'hue-rotate(150deg) saturate(.5) brightness(1.45)',
      hp: 0.6,
      damage: 0.9,
      speed: 2.1,
      moves: ['bolt'],
      traits: ['blink']
    },
    thorn_crawler: {
      name: 'Thorn Crawler',
      role: melee,
      look: 'shambler',
      scale: 0.9,
      tint: 'sepia(.6) hue-rotate(45deg) saturate(1.7)',
      hp: 0.9,
      speed: 1.7,
      moves: ['root', 'melee']
    },
    root_archer: {
      name: 'Rootbound Archer',
      role: ranged,
      look: 'listener',
      tint: 'sepia(.5) hue-rotate(50deg) saturate(1.4) brightness(.9)',
      hp: 0.9,
      moves: ['volley', 'bolt']
    },
    drowned_hauler: {
      name: 'Drowned Hauler',
      role: melee,
      look: 'shambler',
      scale: 1.18,
      tint: 'hue-rotate(140deg) saturate(.6) brightness(.9)',
      hp: 1.45,
      damage: 1.15,
      speed: 1.1,
      moves: ['chain', 'melee'],
      traits: ['shield']
    },
    pump_priest: {
      name: 'Pump Priest',
      role: ranged,
      look: 'listener',
      tint: 'sepia(.7) saturate(2.2) hue-rotate(-25deg)',
      moves: ['mend', 'fire']
    },
    penitent: {
      name: 'Flagellant Penitent',
      role: melee,
      look: 'shambler',
      tint: 'sepia(.55) saturate(2.4) hue-rotate(-30deg)',
      hp: 1.1,
      speed: 2.05,
      moves: ['lunge', 'melee'],
      traits: ['frenzy']
    },
    bell_acolyte: {
      name: 'Bell Acolyte',
      role: ranged,
      look: 'listener',
      tint: 'sepia(.8) saturate(1.6) brightness(1.15)',
      moves: ['toll', 'bolt'],
      traits: ['summon']
    },
    fever_bearer: {
      name: 'Fever Bearer',
      role: melee,
      look: 'shambler',
      tint: 'sepia(.6) hue-rotate(20deg) saturate(2) brightness(1.1)',
      hp: 1.15,
      moves: ['melee'],
      traits: ['burst']
    },
    ward_nurse: {
      name: 'Ward Nurse',
      role: ranged,
      look: 'listener',
      tint: 'saturate(.3) brightness(1.35)',
      hp: 0.85,
      moves: ['mend', 'bolt']
    },
    debt_hauler: {
      name: 'Debt Hauler',
      role: melee,
      look: 'guard',
      scale: 1.15,
      tint: 'sepia(.75) brightness(.78)',
      hp: 1.4,
      damage: 1.2,
      speed: 1.25,
      moves: ['chain', 'sweep']
    },
    toll_cutter: {
      name: 'Toll Cutter',
      role: melee,
      look: 'guard',
      scale: 0.95,
      tint: 'sepia(.4) saturate(.6) brightness(1.05)',
      hp: 0.9,
      speed: 2,
      moves: ['lunge', 'melee']
    },
    memory_thief: {
      name: 'Memory Thief',
      role: ranged,
      look: 'listener',
      alpha: 0.7,
      tint: 'hue-rotate(250deg) saturate(.8) brightness(1.3)',
      hp: 0.7,
      speed: 2,
      moves: ['bolt'],
      traits: ['blink']
    },
    gilded_novice: {
      name: 'Gilded Novice',
      role: ranged,
      look: 'listener',
      tint: 'sepia(1) saturate(2.6) brightness(1.2)',
      moves: ['mend', 'bolt', 'bolt'],
      traits: ['summon']
    },
    marsh_raider: {
      name: 'Marches Raider',
      role: melee,
      look: 'guard',
      tint: 'sepia(.45) saturate(.5)',
      speed: 1.9,
      moves: ['lunge', 'melee']
    },
    frost_revenant: {
      name: 'Snowbound Revenant',
      role: melee,
      look: 'guard',
      tint: 'saturate(.15) brightness(1.4) hue-rotate(180deg)',
      hp: 1.2,
      moves: ['melee', 'sweep'],
      traits: ['chill']
    },
    court_bailiff: {
      name: 'Court Bailiff',
      role: melee,
      look: 'guard',
      tint: 'sepia(.9) saturate(1.8) brightness(1.05)',
      hp: 1.3,
      moves: ['rally', 'melee', 'melee'],
      traits: ['shield']
    },
    salt_wight: {
      name: 'Salt Wight',
      role: melee,
      look: 'shambler',
      tint: 'saturate(.1) brightness(1.55) contrast(.9)',
      moves: ['melee'],
      traits: ['burst', 'chill']
    },
    fen_lantern: {
      name: 'Fen Lantern',
      role: ranged,
      look: 'listener',
      alpha: 0.7,
      tint: 'sepia(.6) saturate(2) hue-rotate(15deg) brightness(1.4)',
      hp: 0.75,
      speed: 1.9,
      moves: ['fire'],
      traits: ['blink']
    }
  };
  /** Support traits: summoners call weakened regional foes, shielders ward allies. */
  C.SUPPORT_TUNING = {
    summon: { range: 8, cooldown: 14, count: 2, cap: 3, hp: 0.5, pause: 1.1 },
    shield: { range: 9, radius: 4.5, cooldown: 10, duration: 4, reduction: 0.5 }
  };
  /** Each region's melee and ranged variant, and the share of foes replaced. */
  C.REGION_ROSTERS = [
    [/^(crypt|cellar|ossuary|quarry|unwritten_archive)/, 'grave', 'bone_brute', 'grave_wisp'],
    [/^(forest|ash_orchard)/, 'wood', 'thorn_crawler', 'root_archer'],
    [/^(mill|cistern|floodworks|marshvault)/, 'water', 'drowned_hauler', 'pump_priest'],
    [/^(monastery|watchfort)/, 'cloister', 'penitent', 'bell_acolyte'],
    [/^ab_hospice/, 'fever', 'fever_bearer', 'ward_nurse'],
    [/^ab_mine/, 'mine', 'debt_hauler', 'pump_priest'],
    [/^ab_road/, 'road', 'toll_cutter', 'root_archer'],
    [/^ab_garden/, 'garden', 'thorn_crawler', 'memory_thief'],
    [/^ab_abbey/, 'abbey', 'penitent', 'gilded_novice'],
    [/^ub_(border|cellar|bandit)/, 'marches', 'marsh_raider', 'root_archer'],
    [/^ub_(forest|grove)/, 'blackwood', 'thorn_crawler', 'grave_wisp'],
    [/^ub_(pass|fort)/, 'pass', 'frost_revenant', 'bell_acolyte'],
    [/^ub_(city|catacombs|court)/, 'city', 'court_bailiff', 'memory_thief'],
    [/^ub_(marsh|sunken)/, 'fen', 'drowned_hauler', 'fen_lantern'],
    [/^ub_(coast|ship)/, 'coast', 'salt_wight', 'fen_lantern']
  ];
  const MELEE_BASES = ['shambler', 'guard', 'ab_shield', 'ab_duelist', 'ab_warden'],
    RANGED_BASES = ['listener', 'fire', 'watcher', 'sealer', 'ab_bellbearer', 'ab_carrier'];
  const hash = s => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  /** Returns the region roster row for an area, or null. */
  C.regionRoster = area => C.REGION_ROSTERS.find(([re]) => re.test(area)) || null;
  /**
   * The variant a map enemy becomes in an area, or null to keep it.
   * @param {string} area area id
   * @param {{id:string,type:string,boss?:boolean}} a the map actor
   * @param {number} danger the area's danger level
   */
  C.regionalVariant = function (area, a, danger = 1) {
    const row = C.regionRoster(area);
    if (!row || a.boss) return null;
    const role = MELEE_BASES.includes(a.type) ? 1 : RANGED_BASES.includes(a.type) ? 2 : 0;
    if (!role) return null;
    const share = danger < 3 ? 25 : 45;
    return hash(area + ':' + a.id) % 100 < share ? row[role + 1] : null;
  };
  /** Turns an enemy into a variant in place, keeping its id, home and elite state. */
  G.applyVariant = function (e, type) {
    const spec = C.BESTIARY[type];
    if (!spec) return e;
    e.type = type;
    e.behavior = spec.look;
    e.maxHP = Math.max(1, Math.round(e.maxHP * (spec.hp || 1)));
    e.hp = e.maxHP;
    e.damage = Math.max(1, Math.round(e.damage * (spec.damage || 1)));
    if (spec.speed) e.speed = spec.speed;
    if (!e.elite) e.name = spec.name;
    else e.name = 'Vowed ' + spec.name;
    return e;
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (!result) return result;
    const actors = new Map((this.map.actors || []).map(a => [a.id, a]));
    for (const e of this.enemies) {
      const a = actors.get(e.id);
      if (!a || e.hp <= 0) continue;
      const type = C.regionalVariant(this.area, a, this.map.danger || 1);
      if (type) this.applyVariant(e, type);
    }
    return result;
  };
  const has = (e, trait) => C.BESTIARY[e.type]?.traits?.includes(trait);
  const nextMove = e => {
    const moves = C.BESTIARY[e.type].moves;
    return moves[e.attackCount % moves.length];
  };
  const startEnemyAttack = G.startEnemyAttack;
  G.startEnemyAttack = function (e, kind, target = this.player) {
    const spec = C.BESTIARY[e.type];
    if (!spec) return startEnemyAttack.call(this, e, kind, target);
    const move = nextMove(e);
    if (dist(e, target) < C.MOVE_RANGE[move]) kind = move;
    const before = this.hazards.length;
    if (kind === 'volley') {
      startEnemyAttack.call(this, e, 'bolt', target);
      const bolt = this.hazards[before];
      if (bolt)
        for (const turn of [-0.32, 0.32]) {
          const a = Math.atan2(bolt.ty - e.y, bolt.tx - e.x) + turn,
            reach = Math.max(4, Math.hypot(bolt.tx - e.x, bolt.ty - e.y));
          this.hazards.push({
            ...bolt,
            tx: e.x + Math.cos(a) * reach,
            ty: e.y + Math.sin(a) * reach
          });
        }
      e.attackKind = 'volley';
    } else if (kind === 'mend') {
      startEnemyAttack.call(this, e, 'rally', target);
      e.mending = true;
    } else startEnemyAttack.call(this, e, kind, target);
    if (has(e, 'chill'))
      for (const h of this.hazards.slice(before)) {
        h.root = Math.max(h.root || 0, 0.4);
        h.color = '#a9c9d8';
      }
    return true;
  };
  function blink(g, e) {
    const p = g.player,
      away = Math.atan2(e.y - p.y, e.x - p.x);
    for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8])
      for (const r of [4.5, 3.5]) {
        const q = { x: p.x + Math.cos(away + turn) * r, y: p.y + Math.sin(away + turn) * r };
        if (C.canStand(g.map, q.x, q.y) && g.los(q, p)) {
          g.fx.push({
            type: 'ring',
            x: e.x,
            y: e.y,
            r: 1.1,
            color: '#c9d6e0',
            life: 0.5,
            total: 0.5
          });
          e.x = q.x;
          e.y = q.y;
          e.path = [];
          g.fx.push({
            type: 'ring',
            x: e.x,
            y: e.y,
            r: 1.1,
            color: '#c9d6e0',
            life: 0.5,
            total: 0.5
          });
          return true;
        }
      }
    return false;
  }
  // ---- Support traits -----------------------------------------------------------
  function summon(g, e) {
    const t = C.SUPPORT_TUNING.summon,
      roster = C.regionRoster(g.area),
      living = g.enemies.filter(m => m.summoner === e.id && m.hp > 0).length,
      room = Math.min(t.count, t.cap - living);
    if (room <= 0) return false;
    e.summons = (e.summons || 0) + 1;
    let made = 0;
    for (let i = 0; i < 8 && made < room; i++) {
      const a = (i / 8) * Math.PI * 2 + e.summons,
        q = { x: e.x + Math.cos(a) * 1.4, y: e.y + Math.sin(a) * 1.4 };
      if (!C.canStand(g.map, q.x, q.y)) continue;
      const m = g.makeEnemy({
        id: e.id + '-call-' + e.summons + '-' + made,
        type: 'shambler',
        ...q
      });
      m.elite = false;
      if (roster) g.applyVariant(m, roster[2]);
      m.maxHP = m.hp = Math.max(1, Math.round(m.maxHP * t.hp));
      m.summoned = true;
      m.summoner = e.id;
      m.active = true;
      m.announced = true;
      g.enemies.push(m);
      g.fx.push({ type: 'ring', x: q.x, y: q.y, r: 0.9, color: '#b49ad8', life: 0.6, total: 0.6 });
      made++;
    }
    if (!made) return false;
    g.float(e, 'SUMMONS', '#b49ad8');
    return true;
  }
  function shield(g, e) {
    const t = C.SUPPORT_TUNING.shield,
      allies = g.enemies.filter(
        a => a !== e && a.hp > 0 && dist(a, e) < t.radius && !((a.warded || 0) > g.time)
      );
    if (!allies.length) return false;
    for (const a of allies) a.warded = g.time + t.duration;
    g.fx.push({
      type: 'ring',
      x: e.x,
      y: e.y,
      r: t.radius,
      color: '#d8dce6',
      life: 0.7,
      total: 0.7
    });
    g.float(e, 'WARDS', '#d8dce6');
    return true;
  }
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if ((e.warded || 0) > this.time) n *= C.SUPPORT_TUNING.shield.reduction;
    return hurtEnemy.call(this, e, n, type);
  };
  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    const spec = C.BESTIARY[e.type];
    if (!spec || e.hp <= 0) return updateEnemy.call(this, e, dt);
    const p = this.player;
    if (e.active && !e.announced) {
      e.announced = true;
      this.float(e, e.name || spec.name, '#d9c8a0');
    }
    if (
      has(e, 'blink') &&
      e.active &&
      e.state !== 'windup' &&
      dist(e, p) < 2.4 &&
      (e.blinkAt || 0) <= this.time &&
      blink(this, e)
    )
      e.blinkAt = this.time + 5;
    const ready = e.active && e.state !== 'windup' && !(e.stagger > 0) && !(e.recover > 0);
    if (ready && has(e, 'summon')) {
      const t = C.SUPPORT_TUNING.summon;
      if ((e.summonAt || 0) <= this.time && dist(e, p) < t.range && this.los(e, p)) {
        e.summonAt = this.time + t.cooldown;
        if (summon(this, e)) {
          e.cd = Math.max(e.cd || 0, t.pause);
          return;
        }
      }
    }
    if (ready && has(e, 'shield')) {
      const t = C.SUPPORT_TUNING.shield;
      if ((e.shieldAt || 0) <= this.time && dist(e, p) < t.range && shield(this, e))
        e.shieldAt = this.time + t.cooldown;
    }
    // Longer reach than the sprite's own behaviour: start the move directly.
    const move = nextMove(e);
    if (
      e.active &&
      (e.cd || 0) - dt <= 0 &&
      e.state !== 'windup' &&
      !(e.recover > 0) &&
      !(e.charge > 0) &&
      !(e.stagger > 0) &&
      dist(e, p) < C.MOVE_RANGE[move] &&
      this.los(e, p)
    ) {
      e.cd = 0;
      this.startEnemyAttack(e, move, p);
      return;
    }
    const result = updateEnemy.call(this, e, dt);
    if (e.mending && e.state === 'recover') {
      e.mending = false;
      for (const ally of this.enemies)
        if (ally.hp > 0 && dist(ally, e) < 5.5 && ally.hp < ally.maxHP) {
          ally.hp = Math.min(ally.maxHP, ally.hp + Math.round(ally.maxHP * 0.2));
          this.float(ally, 'MENDED', '#9fc47e');
        }
    }
    if (has(e, 'frenzy') && !e.frenzied && e.hp < e.maxHP * 0.5) {
      e.frenzied = true;
      e.speed *= 1.35;
      this.float(e, 'FRENZY', '#d8735c');
    }
    return result;
  };
  const kill = G.kill;
  G.kill = function (e) {
    // Called foes fall without experience, gold or loot, so summoners cannot be farmed.
    if (e.summoned) {
      if (e.hp <= 0 && this.worldState().dead.includes(e.id)) return;
      e.hp = 0;
      e.deathAt = this.time;
      this.cancelCast?.(e);
      this.worldState().dead.push(e.id);
      this.fx.push({
        type: 'death',
        material: 'bone',
        x: e.x,
        y: e.y,
        life: 1,
        total: 1,
        color: '#8a7fa0'
      });
      this.sound(this.deathSound?.(e) || 'death', e.x, e.y);
      return;
    }
    const fresh = !this.worldState().dead.includes(e.id),
      result = kill.call(this, e);
    if (fresh && has(e, 'burst'))
      this.hazards.push({
        kind: 'circle',
        x: e.x,
        y: e.y,
        r: 1.7,
        left: 0.9,
        total: 0.9,
        damage: Math.max(1, Math.round(e.damage * 0.9)),
        root: has(e, 'chill') ? 0.4 : 0,
        color: has(e, 'chill') ? '#e4e0d0' : '#b8c46a'
      });
    return result;
  };
})();
