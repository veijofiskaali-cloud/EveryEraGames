'use strict';
// v0.25 "The Hallowmere": its foes, their abilities, its relics and loot tables.
//
// Seven new kinds (six in the bestiary, one of them the named elite, plus the
// boss). Each borrows a walking look (`look`) for its movement and collision and
// has a painted sheet of its own (`paint`, hallowmere-art.js), a voice
// (C.VOCAL_FAMILIES), a move list and a trait. Two new attack kinds are built
// from the hazard shapes the engine already draws and resolves:
//   knell  a ring round the cleric with a quiet middle: stand still, or run clear;
//   wave   a wide line of water down the room (the abbot fans three: `fan`).
// Map actors name their Hallowmere kind in `variant` (hallowmere-world.js); other
// foes in the region take the roster's kinds by the bestiary's own share.
// Numbers: docs/v25-balance.md (tools/sim-combat.js). Node-safe.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ------------------------------------------------------------------ tuning
  C.HM_TUNING = {
    /** knell: ring radius, quiet middle, warning seconds, share of the foe's damage. */
    knell: { r: 3, inner: 1.15, wind: 1.15, damage: 1, color: '#c9b46a' },
    /** wave: half-width, length, warning seconds, share of damage, hold on a hit. */
    wave: { r: 1.1, length: 7, wind: 1.1, damage: 1.1, root: 0.3, color: '#7fb7b0' },
    /** fan (the abbot): three narrower waves, this far apart (radians). */
    fan: { r: 0.8, length: 7.5, wind: 1.25, damage: 0.9, spread: 0.52, color: '#7fb7b0' },
    /** vesper (the abbot, once, entering his last third): a great ring; safe close to him. */
    vesper: { r: 6.5, inner: 2.6, wind: 1.9, damage: 1.25, color: '#e2cf8a' },
    /** cold hands: seconds a Mere-walker's blow holds the cleric. */
    grasp: 0.35,
    /** ambush: the Reed Stalker's first blow, and how faint it is before it. */
    ambush: { damage: 1.5, alpha: 0.38 },
    /** dirge: allies this near a living Vesper Cantor keep the rally (15 % less harm). */
    dirge: { range: 5 },
    /** The abbot calls this many walkers, once, entering his second third. */
    choir: 2,
    /** The Mere Picker's purse: extra coin, low to high. */
    purse: [5, 14]
  };

  // ------------------------------------------------------------------ the bestiary
  Object.assign(C.BESTIARY, {
    hm_walker: {
      name: 'Mere-walker',
      role: 'melee',
      look: 'shambler',
      paint: 'hm_walker',
      scale: 1.04,
      hp: 1.25,
      speed: 1.4,
      moves: ['melee', 'lunge'],
      traits: ['grasp']
    },
    hm_stalker: {
      name: 'Reed Stalker',
      role: 'melee',
      look: 'shambler',
      paint: 'hm_stalker',
      scale: 0.9,
      hp: 0.8,
      damage: 1.05,
      speed: 2.3,
      moves: ['lunge', 'lunge', 'melee'],
      traits: ['ambush']
    },
    hm_founder: {
      name: 'Drowned Founder',
      role: 'ranged',
      look: 'listener',
      paint: 'hm_founder',
      hp: 0.95,
      moves: ['knell', 'bolt']
    },
    hm_hauler: {
      name: 'Sluice Hauler',
      role: 'melee',
      look: 'guard',
      paint: 'hm_hauler',
      scale: 1.2,
      hp: 1.7,
      damage: 1.2,
      speed: 1.2,
      moves: ['melee', 'melee', 'wave']
    },
    hm_cantor: {
      name: 'Vesper Cantor',
      role: 'ranged',
      look: 'listener',
      paint: 'hm_cantor',
      scale: 1.05,
      hp: 0.85,
      damage: 0.85,
      moves: ['mend', 'knell'],
      traits: ['dirge']
    },
    hm_picker: {
      name: 'Mere Picker',
      role: 'melee',
      look: 'guard',
      paint: 'hm_picker',
      scale: 0.96,
      damage: 0.95,
      speed: 1.9,
      living: true,
      moves: ['lunge', 'melee', 'bolt']
    },
    hm_sluice_warden: {
      name: 'The Sluice Warden',
      named: true,
      role: 'melee',
      look: 'guard',
      paint: 'hm_sluice_warden',
      scale: 1.34,
      hp: 12,
      damage: 1.3,
      speed: 1.3,
      cooldown: 1.1,
      moves: ['wave', 'sweep', 'knell'],
      traits: ['shield']
    }
  });
  Object.assign(C.MOVE_RANGE, { knell: 6, wave: 6, fan: 6.5, vesper: 9 });
  C.REGION_ROSTERS.push([/^hm_/, 'mere', 'hm_walker', 'hm_founder']);
  C.HM_FOES = ['hm_walker', 'hm_stalker', 'hm_founder', 'hm_hauler', 'hm_cantor', 'hm_picker', 'hm_sluice_warden'];

  // The abbot. His numbers are tuned with the simulator (docs/v25-balance.md) to the
  // v0.22 curve at danger 13: about 39 s and an index of about 0.75.
  C.bosses.hm_abbot = {
    name: 'Abbot Maelor, the Drowned Founder',
    hp: 6100,
    damage: 60,
    xp: 300,
    color: '#8fb3a4',
    paint: 'hm_abbot',
    phaseText: 'Stand still inside a knell, or run clear of it. Step out of the water’s line. When the great ring comes, go to him.'
  };
  /** The abbot's moves by third of his vitality. */
  C.HM_ABBOT_MOVES = {
    1: ['sweep', 'knell', 'wave'],
    2: ['wave', 'sweep', 'knell', 'sweep'],
    3: ['fan', 'cross', 'sweep', 'knell']
  };

  // A map actor's own kind wins over the regional share.
  const regionalVariant = C.regionalVariant;
  C.regionalVariant = function (area, a, danger = 1) {
    if (a?.variant && C.BESTIARY[a.variant] && !a.boss) return a.variant;
    return regionalVariant(area, a, danger);
  };
  const applyVariant = G.applyVariant;
  G.applyVariant = function (e, type) {
    const out = applyVariant.call(this, e, type),
      spec = C.BESTIARY[type];
    if (spec?.named) e.name = spec.name;
    return out;
  };
  const has = (e, trait) => !!C.BESTIARY[e.type]?.traits?.includes(trait);
  const isHM = e => !!e && (e.type === 'hm_abbot' || C.HM_FOES.includes(e.type));

  // ------------------------------------------------------------------ attacks
  function abbotMove(e) {
    if (e.hmVesper) return 'vesper';
    const moves = C.HM_ABBOT_MOVES[e.phase] || C.HM_ABBOT_MOVES[1];
    return moves[e.attackCount % moves.length];
  }
  const startEnemyAttack = G.startEnemyAttack;
  G.startEnemyAttack = function (e, kind, target = this.player) {
    if (e.type === 'hm_abbot') {
      const move = abbotMove(e);
      if (dist(e, target) < (C.MOVE_RANGE[move] || 2.5)) kind = move;
    }
    const before = this.hazards.length,
      result = startEnemyAttack.call(this, e, kind, target),
      mine = e.attackKind,
      T = C.HM_TUNING[mine];
    if (isHM(e) && T && ['knell', 'wave', 'fan', 'vesper'].includes(mine)) {
      // The engine laid no shape for these kinds; lay it with the same fields.
      this.hazards.length = before;
      e.wind = e.windTotal = T.wind * (e.boss && mine !== 'vesper' ? 1.05 : 1);
      const p = e.lockedTarget || { x: target.x, y: target.y },
        add = h =>
          this.hazards.push({
            x: e.x,
            y: e.y,
            left: e.wind,
            total: e.wind,
            damage: Math.max(1, Math.round(e.damage * T.damage)),
            source: e,
            color: T.color,
            ...h
          });
      if (mine === 'knell') add({ kind: 'ring', x: p.x, y: p.y, r: T.r, inner: T.inner });
      else if (mine === 'vesper') {
        add({ kind: 'ring', r: T.r, inner: T.inner });
        e.hmVesper = false;
        this.toast(C.bosses.hm_abbot.name, 'The witness bell answers him. Go to him: the ring is quiet at his feet.');
        this.emit('caption', { text: 'The vesper toll: stand close to the abbot.' });
      } else {
        const face = Math.atan2(p.y - e.y, p.x - e.x),
          turns = mine === 'fan' ? [-T.spread, 0, T.spread] : [0];
        for (const turn of turns)
          add({
            kind: 'line',
            tx: e.x + Math.cos(face + turn) * T.length,
            ty: e.y + Math.sin(face + turn) * T.length,
            r: T.r,
            root: T.root || 0
          });
      }
      this.sound(mine === 'knell' || mine === 'vesper' ? 'chant' : 'water', e.x, e.y);
    }
    if (isHM(e)) {
      const fresh = this.hazards.slice(before);
      // Cold hands: a Mere-walker's blow holds the cleric for a moment.
      if (has(e, 'grasp')) for (const h of fresh) h.root = Math.max(h.root || 0, C.HM_TUNING.grasp);
      // Ambush: the Reed Stalker's first blow is the heavy one.
      if (has(e, 'ambush') && !e.hmStruck) {
        e.hmStruck = true;
        for (const h of fresh) h.damage = Math.round(h.damage * C.HM_TUNING.ambush.damage);
      }
    }
    return result;
  };

  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    if (e.hp <= 0 || !isHM(e)) return updateEnemy.call(this, e, dt);
    const p = this.player;
    if (e.type === 'hm_abbot') {
      const phase = e.hp < e.maxHP * 0.33 ? 3 : e.hp < e.maxHP * 0.66 ? 2 : 1;
      if (phase >= 2 && !e.hmChoir) {
        e.hmChoir = true;
        choir(this, e);
      }
      if (phase === 3 && !e.hmVesperDone) {
        e.hmVesperDone = true;
        e.hmVesper = true;
      }
      // His longer moves start from where he stands (the warden's look only closes in).
      const move = abbotMove(e);
      if (
        e.active &&
        (e.cd || 0) - dt <= 0 &&
        e.state !== 'windup' &&
        !(e.recover > 0) &&
        !(e.stagger > 0) &&
        dist(e, p) < (C.MOVE_RANGE[move] || 2.5) &&
        this.los(e, p)
      ) {
        e.cd = 0;
        this.startEnemyAttack(e, move, p);
        e.cd = Math.max(e.cd, 0);
        return;
      }
    }
    // Dirge: while a cantor lives, the drowned near it keep their rally.
    if (has(e, 'dirge') && e.active)
      for (const ally of this.enemies)
        if (ally !== e && ally.hp > 0 && dist(ally, e) < C.HM_TUNING.dirge.range) ally.rally = Math.max(ally.rally || 0, 0.4);
    const result = updateEnemy.call(this, e, dt),
      quick = C.BESTIARY[e.type]?.cooldown;
    // A relentless foe (the Sluice Warden) is ready again sooner after each blow.
    if (quick && e.state === 'recover' && e.cd > quick) e.cd = quick;
    return result;
  };
  /** The abbot's choir: walkers that rise beside him, once. They give nothing when they fall. */
  function choir(g, e) {
    let made = 0;
    for (let i = 0; i < 10 && made < C.HM_TUNING.choir; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.6,
        q = { x: e.x + Math.cos(a) * 2.6, y: e.y + Math.sin(a) * 2.6 };
      if (!C.canStand(g.map, q.x, q.y)) continue;
      const m = g.makeEnemy({ id: e.id + '-choir-' + made, type: 'shambler', ...q });
      m.elite = false;
      g.applyVariant(m, 'hm_walker');
      m.maxHP = m.hp = Math.max(1, Math.round(m.maxHP * 0.6));
      m.summoned = true;
      m.summoner = e.id;
      m.active = true;
      m.announced = true;
      g.enemies.push(m);
      g.fx.push({ type: 'ring', x: q.x, y: q.y, r: 0.9, color: '#8fb3a4', life: 0.6, total: 0.6 });
      made++;
    }
    if (made) {
      g.float(e, 'THE CHOIR RISES', '#a9cbbd');
      g.sound('water', e.x, e.y);
    }
    return made;
  }
  C.hmChoir = choir;

  // The engine's own tables for what a blow lands on and who is a living person.
  const bloodless = G.bloodless;
  G.bloodless = function (e) {
    if (e && isHM(e)) return !C.BESTIARY[e.type]?.living;
    return bloodless.call(this, e);
  };
  if (C.VOCAL_FAMILIES) {
    C.VOCAL_FAMILIES.ghoul.push('hm_walker', 'hm_stalker', 'hm_hauler');
    C.VOCAL_FAMILIES.wraith.push('hm_founder', 'hm_cantor');
    C.VOCAL_FAMILIES.skeleton.push('hm_sluice_warden');
  }

  // ------------------------------------------------------------------ relics
  Object.assign(C.ITEMS, {
    hm_strickle: {
      name: 'The Founder’s Strickle',
      slot: 'weapon',
      tier: 'relic',
      damage: 29,
      speed: 0.57,
      range: 1.5,
      stagger: 0.14,
      faithOnHit: 2,
      desc: 'The bronze sweep that shaped a bell’s mould, bound to a haft. Each strike restores two devotion.'
    },
    hm_gate_shield: {
      name: 'The Sluice Warden’s Gate-Shield',
      slot: 'offhand',
      tier: 'relic',
      armor: 6,
      guardBonus: 0.07,
      health: 12,
      desc: 'A sluice paddle of black oak and green iron. It kept the water out for forty years and let it in once.'
    },
    hm_founder_cowl: {
      name: 'Founder’s Cowl',
      slot: 'head',
      tier: 'relic',
      set: 'founders',
      armor: 3,
      faith: 12,
      desc: 'Scorched wool, a hood against the furnace mouth. Part of the Founders’ Habit.'
    },
    hm_founder_apron: {
      name: 'Founder’s Apron',
      slot: 'body',
      tier: 'relic',
      set: 'founders',
      armor: 6,
      health: 16,
      desc: 'Ox-hide, burned through in one place and patched with care. Part of the Founders’ Habit.'
    },
    hm_founder_gauntlets: {
      name: 'Founder’s Gauntlets',
      slot: 'hands',
      tier: 'relic',
      set: 'founders',
      armor: 3,
      health: 8,
      spellPower: 3,
      desc: 'Pouring gloves, stiff with old bronze. Part of the Founders’ Habit.'
    },
    hm_mere_pearl: {
      name: 'Mere Pearl',
      slot: 'ring',
      tier: 'uncommon',
      health: 8,
      faith: 6,
      desc: 'A grey freshwater pearl in a reed-plait band. The drowned carry them without knowing.'
    }
  });
  /** Sets: wearing `n` pieces grants every bonus at or below `n`. */
  C.ITEM_SETS = {
    founders: {
      name: 'The Founders’ Habit',
      pieces: ['hm_founder_cowl', 'hm_founder_apron', 'hm_founder_gauntlets'],
      bonuses: { 2: { faith: 12 }, 3: { mendBonus: 5 } },
      text: { 2: 'Two pieces: +12 devotion.', 3: 'Three pieces: Mend restores five more vitality.' }
    }
  };
  for (const set of Object.values(C.ITEM_SETS))
    for (const id of set.pieces)
      C.ITEMS[id].desc += ' ' + set.text[2] + ' ' + set.text[3];
  /** The summed bonus of a stat from the sets the cleric is wearing. */
  C.setBonus = function (g, key) {
    const worn = Object.values(g.player?.equipment || {});
    let n = 0;
    for (const set of Object.values(C.ITEM_SETS)) {
      const count = set.pieces.filter(id => worn.includes(id)).length;
      for (const [need, bonus] of Object.entries(set.bonuses)) if (count >= +need) n += bonus[key] || 0;
    }
    return n;
  };
  const itemStat = G.itemStat;
  G.itemStat = function (key) {
    return itemStat.call(this, key) + C.setBonus(this, key);
  };
  const maxFaith = G.maxFaith;
  G.maxFaith = function () {
    return maxFaith.call(this) + C.setBonus(this, 'faith');
  };
  const maxHP = G.maxHP;
  G.maxHP = function () {
    return maxHP.call(this) + C.setBonus(this, 'health');
  };
  const equipmentStats = G.equipmentStats;
  if (equipmentStats)
    G.equipmentStats = function () {
      const out = equipmentStats.call(this);
      for (const key of Object.keys(out)) out[key] += C.setBonus(this, key);
      return out;
    };

  // ------------------------------------------------------------------ loot tables
  /**
   * What each Hallowmere foe can leave besides the ordinary roll: `sure` pieces
   * always (once each), `chance` of one piece from `items` the cleric does not own.
   */
  C.HM_LOOT = {
    hm_walker: { chance: 0.05, items: ['hm_mere_pearl'] },
    hm_stalker: { chance: 0.05, items: ['hm_mere_pearl'] },
    hm_founder: { chance: 0.07, items: ['hm_founder_apron'] },
    hm_hauler: { chance: 0.07, items: ['hm_founder_apron'] },
    hm_cantor: { chance: 0.07, items: ['hm_founder_apron', 'hm_mere_pearl'] },
    hm_picker: { chance: 0.05, items: ['hm_mere_pearl'], purse: true },
    hm_sluice_warden: { sure: ['hm_gate_shield'], chance: 0.25, items: ['hm_founder_apron'] },
    hm_abbot: { sure: ['hm_strickle', 'hm_founder_apron'], chance: 0, items: [] }
  };
  const hash = text => {
    let n = 2166136261;
    for (const c of String(text)) {
      n ^= c.charCodeAt(0);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  };
  /** The roll (0..1) that decides a foe's table; the same foe in the same run rolls the same. */
  C.hmLootRoll = (g, e, salt = '') =>
    (hash((g.lootState?.seed ?? 0) + ':hm:' + g.area + ':' + (g.worldState().run || 0) + ':' + e.id + salt) % 10000) / 10000;
  const kill = G.kill;
  G.kill = function (e) {
    const table = e && C.HM_LOOT[e.type],
      fresh = table && !e.summoned && !this.worldState().dead.includes(e.id),
      result = kill.call(this, e);
    if (!fresh) return result;
    for (const id of table.sure || []) this.acquire(id);
    if (table.chance > 0 && C.hmLootRoll(this, e) < table.chance) {
      const open = table.items.filter(id => !this.inventory.includes(id));
      if (open.length) this.acquire(open[Math.floor(C.hmLootRoll(this, e, ':pick') * open.length)]);
    }
    if (table.purse) {
      const [lo, hi] = C.HM_TUNING.purse;
      const coin = lo + Math.floor(C.hmLootRoll(this, e, ':purse') * (hi - lo + 1));
      // v0.27: coin falls to the floor with the kill's own pile (loot-feel.js).
      if (!this.dropGoldPile?.(e, coin, 'purse')) this.player.gold += coin;
    }
    if (e.type === 'hm_abbot') this.flag('hm_boss_abbot_dead');
    if (e.type === 'hm_sluice_warden') this.flag('hm_warden_dead');
    this.emit('save');
    return result;
  };
})();
