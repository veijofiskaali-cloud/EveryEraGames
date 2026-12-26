'use strict';
// Staged encounters and named Undertoll foes. Permanent history uses the save's
// flags and dead lists. Locks, camera beats and burning ground belong to the visit.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  C.SETPIECES = {
    warden: {
      uniqueId: 'warden_grave_key',
      grate: 'iron',
      paint: { tint: '#424750', seam: '#b45541', mark: [[0.38, 0.34], [0.59, 0.48], [0.63, 0.64]] }
    },
    ut_sexton: {
      uniqueId: 'ut_last_tally',
      grate: 'bone',
      boss: {
        name: 'The Sexton', hp: 3950, damage: 31, xp: 210, color: '#c4b38c', behavior: 'warden',
        phaseText: 'Watch the floor when he counts to three. Leave the crossing grave-lines.'
      },
      moves: ['sweep', 'sweep', 'cross'],
      paint: { tint: '#bdb18a', seam: '#e1d3ac', mark: [[0.4, 0.32], [0.44, 0.58], [0.52, 0.31], [0.55, 0.57], [0.63, 0.33]] }
    },
    ut_sluice_mother: {
      uniqueId: 'ut_sluice_lock',
      grate: 'iron',
      boss: {
        name: 'The Sluice-Mother', hp: 5000, damage: 42, xp: 320, color: '#64958b', behavior: 'miller',
        phaseText: 'Flood hook · Step sideways, then strike while she reels it in.'
      },
      moves: ['chain', 'sweep', 'chain'],
      paint: { tint: '#477978', seam: '#98b7a5', mark: [[0.28, 0.32], [0.49, 0.48], [0.71, 0.42], [0.63, 0.61]] }
    },
    ut_rootbound_bishop: {
      uniqueId: 'ut_buried_see',
      grate: 'bone',
      boss: {
        name: 'The Rootbound Bishop', hp: 6500, damage: 51, xp: 445, color: '#929767', behavior: 'matron',
        phaseText: 'Binding roots · Stun the cast to leave him open, or move out.'
      },
      moves: ['root', 'sweep', 'root'],
      paint: { tint: '#535737', seam: '#aa9259', mark: [[0.49, 0.22], [0.5, 0.48], [0.36, 0.65], [0.48, 0.56], [0.62, 0.69]] }
    },
    ut_unrung: {
      uniqueId: 'ut_unstruck',
      grate: 'iron',
      boss: {
        name: 'The Unrung', hp: 9200, damage: 65, xp: 660, color: '#bc8053', behavior: 'saint',
        phaseText: 'Double toll · Leave the bronze circle, then step inside the gold ring.'
      },
      moves: ['fire', 'sweep', 'toll'],
      paint: { tint: '#844e32', seam: '#ffac62', mark: [[0.53, 0.21], [0.46, 0.37], [0.56, 0.43], [0.47, 0.62], [0.52, 0.77]] }
    }
  };

  for (const [type, spec] of Object.entries(C.SETPIECES)) {
    const [line, deathLine] = C.BOSS_VOICES[type],
      speech = C.SETPIECE_SPEECH[type];
    Object.assign(spec, {
      line, deathLine, seal: true, holdSeconds: 1.2, uniqueChance: 0.15,
      lineSeconds: Math.max(2.8, speech.intro + 0.15),
      repeatLineSeconds: Math.max(1.6, speech.intro / C.SETPIECE_REPEAT_RATE + 0.15)
    });
    if (spec.boss) C.bosses[type] = Object.assign({}, C.bosses[type], spec.boss);
  }

  Object.assign(C.ITEMS, {
    warden_grave_key: {
      name: 'Key to the Last Grave', tier: 'relic', baseId: 'covenant_amulet', slot: 'amulet',
      health: 9, faith: 8, itemLevel: 3, desc: 'A black iron key, worn smooth at the bit. Only one grave in Bellhollow ever needed a lock.'
    },
    ut_last_tally: {
      name: 'The Last Tally', tier: 'relic', baseId: 'thorn_ring', slot: 'ring',
      faith: 11, faithOnHit: 2, itemLevel: 7, desc: 'A ring of bone scored with one mark for every burial. The final notch is empty.'
    },
    ut_sluice_lock: {
      name: 'Seal of the Lower Gate', tier: 'relic', baseId: 'drowned_shield', slot: 'offhand',
      armor: 6, health: 12, guardBonus: 0.09, itemLevel: 10, desc: 'The plate that kept the lower gate shut. Its rivets are bent inward.'
    },
    ut_buried_see: {
      name: 'Crozier of the Buried See', tier: 'relic', baseId: 'root_mace', slot: 'weapon',
      damage: 32, speed: 0.55, range: 1.65, spellPower: 5, itemLevel: 14, desc: 'Roots grip the iron shepherd’s hook so tightly that the two ring as one.'
    },
    ut_unstruck: {
      name: 'The Unstruck Clapper', tier: 'relic', baseId: 'grave_maul', slot: 'weapon',
      damage: 37, speed: 0.64, range: 1.75, stagger: 0.18, faithOnHit: 2, itemLevel: 18,
      desc: 'Cold bronze from the first casting. There is no strike mark on its face.'
    }
  });

  function rng(key) {
    let seed = 2166136261;
    for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  const inRoom = (r, p, margin = 0) =>
    p.x >= r.x - margin && p.x < r.x + r.w + margin &&
    p.y >= r.y - margin && p.y < r.y + r.h + margin;
  const inside = (a, p, margin = 0) =>
    a.room ? inRoom(a.room, p, margin) : distance(a.spawn, p) <= 9 + margin;

  function arenaAt(map, spawn) {
    const rooms = map.rooms || [],
      containing = rooms.filter(r => inRoom(r, spawn)),
      marked = rooms.filter(r => r.arena);
    return { spawn, room: containing.find(r => r.arena) || containing[0] || marked[0] };
  }

  // Group adjacent floor tiles crossing each room edge into a single doorway.
  function doorways(map, room) {
    if (!room) return [];
    const gates = [];
    for (const [edge, start, end, vertical] of [
      [room.x, room.y, room.y + room.h, true],
      [room.x + room.w, room.y, room.y + room.h, true],
      [room.y, room.x, room.x + room.w, false],
      [room.y + room.h, room.x, room.x + room.w, false]
    ]) {
      let open = null;
      for (let tile = start; tile <= end; tile++) {
        const t = tile + 0.5;
        const passable = tile < end && (vertical
          ? C.walkable(map, edge - 0.5, t) && C.walkable(map, edge + 0.5, t)
          : C.walkable(map, t, edge - 0.5) && C.walkable(map, t, edge + 0.5));
        if (passable) open ??= tile;
        else if (open !== null) {
          const center = (open + tile) / 2;
          gates.push({ x: vertical ? edge : center, y: vertical ? center : edge, tiles: tile - open, vertical });
          open = null;
        }
      }
    }
    return gates;
  }

  C.SETPIECE_CHAMPIONS = {
    names: ['Ossric', 'Hadran', 'Maveth', 'Serevin', 'Aldra', 'Veyra', 'Nereth', 'Brannoc'],
    titles: ['Lamp-Eater', 'Ash-Keeper', 'Knell-Thief', 'Salt-Buried', 'Charnel Vow', 'Grave-Marked', 'Black Wick', 'Hollow Teeth'],
    modifiers: {
      stone: { name: 'Stone-skinned', hp: 1.6 },
      swift: { name: 'Swift', speed: 1.35 },
      bell: { name: 'Bell-touched', drain: 7 },
      cinder: { name: 'Cinder', burn: { life: 3.6, r: 1.35, interval: 0.75, damage: 0.45 } }
    }
  };
  const champions = C.SETPIECE_CHAMPIONS;
  const foeTraits = G.foeTraits;
  G.foeTraits = function (enemy) {
    const traits = foeTraits?.call(this, enemy) || [];
    for (const id of enemy?.champion || []) traits.push({ kind: 'trait', text: champions.modifiers[id].name });
    return traits;
  };

  function expedition(game) {
    return (game.dungeonRun?.seed ?? 0) + ':' + game.area + ':' + (game.worldState().run || 0);
  }

  function nameChampions(game) {
    const map = game.map;
    if (!map.descent) return;
    const restricted = (map.rooms || []).filter(r => r.arena),
      arenas = map.actors.filter(a => a.boss).map(a => arenaAt(map, a)),
      candidates = map.actors.filter(a =>
        a.type !== 'npc' && !a.boss && !a.summoned && !C.BESTIARY?.[a.variant || a.type]?.named &&
        !restricted.some(r => inRoom(r, a)) && !arenas.some(arena => inside(arena, a))
      ),
      random = rng(expedition(game) + ':champions:' + map.depth),
      count = Math.min(candidates.length, Math.floor(random() * 3)),
      names = champions.names.slice();
    // Roll from the original spawns in map order, including dead actors. A
    // champion that was killed must use up its spot when the floor is reloaded.
    for (let i = 0; i < count; i++) {
      const [spawn] = candidates.splice(Math.floor(random() * candidates.length), 1),
        [name] = names.splice(Math.floor(random() * names.length), 1),
        title = champions.titles[Math.floor(random() * champions.titles.length)],
        pool = Object.keys(champions.modifiers),
        modifierCount = 1 + Math.floor(random() * 2),
        modifiers = [];
      for (let j = 0; j < modifierCount; j++)
        modifiers.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
      const enemy = game.enemies.find(e => e.id === spawn.id);
      if (!enemy) continue;
      enemy.name = name + ' the ' + title;
      enemy.elite = true;
      enemy.champion = modifiers;
      for (const id of modifiers) {
        const mod = champions.modifiers[id];
        if (mod.hp) enemy.hp = enemy.maxHP = Math.round(enemy.maxHP * mod.hp);
        if (mod.speed) enemy.speed *= mod.speed;
      }
    }
  }

  const makeEnemy = G.makeEnemy;
  G.makeEnemy = function (actor) {
    const boss = actor.boss && C.SETPIECES[actor.type]?.boss;
    if (!boss) return makeEnemy.call(this, actor);
    return makeEnemy.call(this, { ...actor, behavior: boss.behavior, hp: boss.hp, damage: boss.damage });
  };

  const ownsRelic = (game, id) => game.inventory.includes(id) || game.storedItems?.().includes(id);

  function recoverLegacyRelic(game, notify) {
    const ws = game.worldState(),
      actor = game.map.actors.find(a => a.boss && C.SETPIECES[a.type] && ws.dead.includes(a.id));
    if (!actor) return;
    const key = 'setpiece_kills_' + actor.type,
      { uniqueId } = C.SETPIECES[actor.type];
    if (game.flags[key]) return;
    // Older saves record the death without the set-piece reward. The boss's
    // original tile is reachable, and the normal drop stays there across visits.
    if (!ownsRelic(game, uniqueId) && !ws.drops.some(d => d.itemId === uniqueId))
      game.dropLoot('setpiece-legacy:' + actor.id, actor.x, actor.y, { itemId: uniqueId });
    game.flags[key] = 1;
    if (notify !== false) game.emit('save');
  }

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    if (!C.MAPS[id]) return loadArea.call(this, id, notify);
    this.setpiece = null;
    const result = loadArea.call(this, id, notify);
    if (!result) return result;
    nameChampions(this);
    const enemy = this.enemies.find(e => e.boss && C.SETPIECES[e.type]);
    if (enemy) {
      const arena = arenaAt(this.map, { x: enemy.homeX, y: enemy.homeY }),
        spec = C.SETPIECES[enemy.type],
        doors = doorways(this.map, arena.room),
        exits = this.objects.filter(o => o.type === 'exit' && inside(arena, o, 0.5));
      for (const exit of exits) {
        if (doors.some(gate => distance(gate, exit) <= 1.5)) continue;
        doors.push({ x: exit.x, y: exit.y, tiles: 1.35, vertical: Math.abs(exit.x - arena.spawn.x) > Math.abs(exit.y - arena.spawn.y) });
      }
      this.setpiece = { ...arena, enemy, spec, doors, exits, entered: false, sealed: false, hold: 0, heldTime: 0 };
    } else recoverLegacyRelic(this, notify);
    return result;
  };

  function enter(game) {
    const a = game.setpiece;
    if (!a || a.entered || a.enemy.hp <= 0 || game.paused || game.player.hp <= 0 || !inside(a, game.player)) return;
    const { enemy, spec } = a,
      voice = 'voice_' + enemy.type,
      visit = 'setpiece_intro_' + enemy.type,
      run = expedition(game),
      first = !game.flags[voice],
      speak = first || game.flags[visit] !== run;
    a.entered = true;
    a.sealed = spec.seal;
    a.closedAt = game.time;
    a.playerInside = { x: game.player.x, y: game.player.y };
    enemy.active = enemy.voiced = true;
    for (const exit of a.exits) exit.arenaLocked = a.sealed;
    game.lastCombat = game.lastThreat = game.time;
    game.sound(spec.grate === 'bone' ? 'impact_bone' : 'chain', game.player.x, game.player.y);
    if (speak) {
      a.hold = first ? spec.holdSeconds : 0;
      a.lineUntil = game.time + (first ? spec.lineSeconds : spec.repeatLineSeconds);
      game.flags[visit] = run;
      game.flag(voice);
      if (first) game.resetMotion();
      game.emit('save');
    }
    game.audio.update(game, 0);
    if (speak) game.sound(C.setpieceSpeechCue(enemy.type, 'intro', !first), enemy.x, enemy.y);
  }

  G.skipSetpieceIntro = function () {
    if (!this.setpiece?.hold) return false;
    this.setpiece.hold = 0;
    return true;
  };

  const tick = G.tick;
  G.tick = function (dt, input = {}) {
    if (this.paused || this.player.hp <= 0) return tick.call(this, dt, input);
    enter(this);
    const a = this.setpiece;
    if (a?.hold && !input.skipIntro) {
      const step = Math.min(dt, a.hold);
      a.hold -= step;
      a.heldTime += step;
      if (a.hold < 1e-8) a.hold = 0;
      this.audio.update(this, dt);
      return;
    }
    if (input.skipIntro) this.skipSetpieceIntro();
    const result = tick.call(this, dt, input);
    if (this.player.hp <= 0) return result;
    if (this.setpiece?.sealed) {
      // Passive movement such as ice drift can bypass the stepEntity hook.
      const arena = this.setpiece, p = this.player;
      if (inside(arena, p)) arena.playerInside = { x: p.x, y: p.y };
      else {
        Object.assign(p, arena.playerInside);
        p.prevX = p.x;
        p.prevY = p.y;
        p.moving = false;
      }
    }
    for (const z of this.zones) {
      if (z.kind !== 'championCinder' || z.next > this.time || z.life <= 0) continue;
      z.next = this.time + z.interval;
      if (distance(z, this.player) < z.r && this.los(z, this.player)) this.takeDamage(z.damage, null, true);
      if (this.player.hp <= 0) break;
    }
    return result;
  };

  // Collision uses the same boundary as entry. Area transitions use interact;
  // respawning and loading a save rebuild the visit without carrying any locks.
  const stepEntity = G.stepEntity;
  G.stepEntity = function (entity, dx, dy) {
    const a = this.setpiece;
    if (!a || (entity !== this.player && entity !== a.enemy)) return stepEntity.call(this, entity, dx, dy);
    if (entity === this.player && a.hold) return 0;
    const { x, y, step } = entity,
      moved = stepEntity.call(this, entity, dx, dy);
    if ((a.sealed || entity === a.enemy) && inside(a, { x, y }) && !inside(a, entity)) {
      const legal = p => inside(a, p) && C.canStand(this.map, p.x, p.y),
        slide = [{ x: entity.x, y }, { x, y: entity.y }].find(legal) || { x, y },
        kept = distance({ x, y }, slide);
      Object.assign(entity, slide, { step: (step || 0) + kept, moving: kept > 0.0001 });
      return kept;
    }
    if (entity === this.player) enter(this);
    return moved;
  };

  const interact = G.interact;
  G.interact = function (o = this.nearest(), ...args) {
    if (o?.type === 'exit') {
      enter(this);
      if (this.setpiece?.sealed) {
        if (this.exitDelay <= 0) {
          this.emit('locked', { object: o, message: 'The grate rises when the guardian falls.' });
          this.exitDelay = 0.65;
        }
        return false;
      }
    }
    if (this.setpiece?.hold) return false;
    return interact.call(this, o, ...args);
  };
  const canReturn = G.canReturnToVillage;
  G.canReturnToVillage = function () {
    return !this.setpiece?.sealed && canReturn.call(this);
  };

  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (enemy, dt) {
    const a = this.setpiece;
    if (a?.hold || (a?.enemy === enemy && !a.entered && !inside(a, this.player))) return;
    // A guardian can be misled, but repeated strikes cannot renew confusion
    // indefinitely. Keep the decoy itself and all ordinary foes unchanged.
    if (enemy.boss && C.SETPIECES[enemy.type]?.moves && enemy.confuse > 0) {
      if (!(enemy.clearMindUntil > this.time)) enemy.clearMindUntil = this.time + 5.5;
      enemy.confuse = Math.min(enemy.confuse, Math.max(0, enemy.clearMindUntil - 2.5 - this.time));
    }
    const result = updateEnemy.call(this, enemy, dt);
    // The core's distance leash may temporarily send it back towards its spawn.
    // It still holds the room, boss music and return lock during that retreat.
    if (a?.sealed && a.enemy === enemy && enemy.hp > 0) enemy.active = true;
    return result;
  };

  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (enemy, ...args) {
    const a = this.setpiece;
    if (a?.hold || (a?.enemy === enemy && !a.entered && !inside(a, this.player))) return;
    return hurtEnemy.call(this, enemy, ...args);
  };

  const startAttack = G.startEnemyAttack;
  G.startEnemyAttack = function (enemy, kind, target = this.player) {
    const moves = enemy.boss && C.SETPIECES[enemy.type]?.moves;
    if (moves) {
      const move = moves[enemy.attackCount % moves.length];
      if (distance(enemy, target) < (C.MOVE_RANGE?.[move] || 6)) kind = move;
    }
    const first = this.hazards.length;
    const result = startAttack.call(this, enemy, kind, target);
    if (!moves) return result;
    const h = this.hazards[first];
    if (!h || h.source !== enemy) return result;
    if (enemy.type === 'ut_sluice_mother' && kind === 'chain') {
      // A long, narrow hook with a fixed heading. Backpedalling stays in its path.
      h.tx = h.x + 7 * Math.cos(enemy.attackFace);
      h.ty = h.y + 7 * Math.sin(enemy.attackFace);
      h.r = 0.62;
      h.damage = Math.round(h.damage * 1.3);
      h.color = '#7ed1d0';
      h.floodHook = true;
      this.float(enemy, 'HOOK · SIDESTEP', h.color);
    } else if (enemy.type === 'ut_rootbound_bishop' && kind === 'root') {
      h.damage = Math.round(h.damage * 1.4);
      h.r = 1.65;
      h.color = '#beda78';
      this.float(enemy, 'ROOTS · STUN', h.color);
    } else if (enemy.type === 'ut_unrung' && kind === 'toll') {
      // Telegraph the second impact only when the first one lands. Both use
      // the same fixed centre and the normal guard, interrupt and death paths.
      Object.assign(h, { kind: 'circle', inner: 0, r: 2.2, color: '#ee905e', doubleToll: true });
      h.damage = Math.round(h.damage * 0.75);
      this.float(enemy, 'TOLL · STEP OUT', h.color);
    } else return result;
    for (const warning of this.hazards.slice(first)) {
      warning.left += 0.3;
      warning.total += 0.3;
    }
    enemy.windTotal += 0.3;
    enemy.wind = enemy.windTotal;
    return result;
  };

  const interrupt = G.interruptEnemy;
  G.interruptEnemy = function (enemy, recovery) {
    if (enemy.type === 'ut_rootbound_bishop' && enemy.state === 'windup' && enemy.attackKind === 'root') {
      recovery = 2;
      this.float(enemy, 'ROOTS BROKEN', '#beda78');
    }
    return interrupt.call(this, enemy, recovery);
  };

  const resolve = G.resolveHazard;
  G.resolveHazard = function (h) {
    const missed = h.floodHook && !this.hazardContains(h, this.player);
    const result = resolve.call(this, h);
    if (missed && h.source.hp > 0) {
      h.source.recover = h.source.recovery = 2.2;
      h.source.cd = Math.max(h.source.cd, 2.2);
    }
    if (h.doubleToll && h.source.hp > 0 && this.player.hp > 0) {
      this.hazards.push({
        kind: 'ring', x: h.x, y: h.y, inner: 2.2, r: 5, left: 1.1, total: 1.1,
        color: '#f6d67e', damage: h.damage, source: h.source
      });
      this.float(h.source, 'ECHO · STEP IN', '#f6d67e');
      this.sound('chant', h.x, h.y);
    }
    return result;
  };

  const takeDamage = G.takeDamage;
  G.takeDamage = function (n, source, ...args) {
    if (this.setpiece?.hold) return;
    const hp = this.player.hp,
      result = takeDamage.call(this, n, source, ...args);
    if (this.player.hp < hp && source?.champion?.includes('bell')) {
      this.player.faith = Math.max(0, this.player.faith - champions.modifiers.bell.drain);
      this.float(this.player, 'DEVOTION DRAINED', '#d2b57a');
    }
    return result;
  };

  const deathSound = G.deathSound;
  G.deathSound = function (enemy) {
    return enemy && this.setpiece?.enemy === enemy
      ? C.setpieceSpeechCue(enemy.type, 'death')
      : deathSound.call(this, enemy);
  };

  const kill = G.kill;
  G.kill = function (enemy) {
    const spec = enemy.boss && C.SETPIECES[enemy.type];
    if ((!spec && !enemy.champion) || this.worldState().dead.includes(enemy.id))
      return kill.call(this, enemy);
    const a = this.setpiece,
      level = this.map.areaLevel || this.map.danger || this.player.level,
      extraX = C.canStand(this.map, enemy.x + 0.6, enemy.y) && (!a || inside(a, { x: enemy.x + 0.6, y: enemy.y }))
        ? enemy.x + 0.6 : enemy.x;
    if (spec) {
      const key = 'setpiece_kills_' + enemy.type,
        count = Number(this.flags[key]) || 0,
        roll = rng(expedition(this) + ':' + enemy.type + ':kill:' + count),
        relic = !count || roll() < spec.uniqueChance,
        owned = relic && ownsRelic(this, spec.uniqueId),
        itemId = relic && !owned ? spec.uniqueId : undefined,
        baseId = owned ? C.ITEMS[spec.uniqueId].baseId : undefined;
      this.dropLoot('setpiece:' + enemy.id, extraX, enemy.y, { itemId, baseId, tier: 'rare', level, origin: enemy });
      this.flags[key] = count + 1;
      if (a?.enemy === enemy && a.sealed) {
        a.sealed = false;
        a.openedAt = this.time;
        a.hold = 0;
        for (const exit of a.exits) delete exit.arenaLocked;
        this.sound('gear', enemy.x, enemy.y);
        this.toast('The grates rise', 'The way is open.');
      }
      // The boss-voices wrapper displays this same line after the kill.
      this.addNote(C.bosses[enemy.type].name + ' falls', spec.deathLine);
    } else {
      // The elite roll already gives a champion its rare; the extra item rolls
      // an ordinary tier so rares keep their meaning deep in the Undertoll.
      this.dropLoot('champion:' + enemy.id, extraX, enemy.y, { level, origin: enemy });
    }
    const result = kill.call(this, enemy);
    if (enemy.champion?.includes('cinder')) {
      const burn = champions.modifiers.cinder.burn;
      this.zones.push({
        ...burn, kind: 'championCinder', enemy: true, x: enemy.x, y: enemy.y,
        next: this.time + 0.35, damage: enemy.damage * burn.damage
      });
    }
    return result;
  };
  // Publish only after the outer guardian and cache hooks have finished adding
  // unlocks, relics, phials and tapers. Nested reward batches join this one.
  for (const action of ['kill', 'interact']) {
    const resolve = G[action];
    G[action] = function (...args) {
      if (action === 'kill' && args[0]?.trial && args[0].deathAt !== undefined) return;
      return this.batchChanges(() => resolve.apply(this, args));
    };
  }
})();
