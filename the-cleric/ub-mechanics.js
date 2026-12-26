'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const areas = ['ub_border', 'ub_forest', 'ub_pass', 'ub_city', 'ub_marsh', 'ub_coast'];
  Object.assign(C.ITEMS, {
    ub_wardshield: {
      name: 'Shield of the Returning Blow',
      slot: 'offhand',
      tier: 'relic',
      armor: 5,
      guardBonus: 0.06,
      health: 10,
      desc: 'After a perfect guard, a Stun hit within five seconds deals 20 additional damage and interrupts its target.'
    },
    ub_benediction_mace: {
      name: 'Mace of the Spent Blessing',
      slot: 'weapon',
      tier: 'relic',
      damage: 28,
      speed: 0.62,
      range: 1.55,
      stagger: 0.12,
      desc: 'A Power hit consumes up to 12 ward and deals twice the ward consumed as additional damage.'
    },
    ub_pilgrim_wraps: {
      name: 'Wraps of the Homeward Step',
      slot: 'hands',
      tier: 'relic',
      armor: 3,
      health: 8,
      desc: 'After Mend, a Fast strike within 6 seconds roots its first surviving target for 1.5 seconds. Bosses are slowed instead.'
    },
    ub_marsh_veil: {
      name: 'The Fenwalker’s Veil',
      slot: 'head',
      tier: 'relic',
      armor: 3,
      faith: 10,
      desc: 'Mend clears roots from you and slows visible enemies within four paces for two seconds.'
    },
    ub_echo_ring: {
      name: 'Ring of the Answering Stroke',
      slot: 'ring',
      tier: 'relic',
      health: 8,
      desc: 'A successful Stun restores 8 devotion. This can occur once every 6 seconds.'
    },
    ub_witness_amulet: {
      name: 'The Witness’s Measure',
      slot: 'amulet',
      tier: 'relic',
      faith: 12,
      desc: 'After Mend, spend 8 ward to regain 15 devotion, if you have at least 8 ward.'
    },
    ub_grove_boots: {
      name: 'Boots of the Encircling Root',
      slot: 'boots',
      tier: 'relic',
      armor: 3,
      health: 8,
      desc: 'Sweep roots its first three surviving targets for one second. Bosses are slowed instead.'
    },
    ub_cantor_robe: {
      name: 'Robe of the Listening Choir',
      slot: 'body',
      tier: 'relic',
      armor: 5,
      faith: 10,
      desc: 'Mend leaves a three-second sanctuary around you, reducing incoming damage and harming nearby enemies.'
    },
    ub_choir_ring: {
      name: 'Ring of the Turning Prayer',
      slot: 'ring',
      tier: 'relic',
      faith: 8,
      desc: 'After Whirlwind hits, the next Mend within 8 seconds restores 12 devotion.'
    }
  });
  // A few local patrols clash when witnessed. They never fight off screen, and
  // an enemy killed by a rival grants no experience, gold or loot to the player.
  for (const id of ['ub_border', 'ub_forest', 'ub_coast']) {
    const actors = C.MAPS[id]?.actors || [];
    let pair = null;
    for (const a of actors) {
      const prefix = a.id.replace(/-\d+$/, '');
      const b = actors.find(
        x => x !== a && x.id.replace(/-\d+$/, '') === prefix && dist(a, x) < 3.2
      );
      if (b) {
        pair = [a, b];
        break;
      }
    }
    if (pair) {
      pair[0].type = 'rat';
      pair[0].behavior = 'rat';
      pair[0].ubFaction = 'predator';
      pair[1].type = 'guard';
      pair[1].behavior = 'guard';
      pair[1].ubFaction = 'bandit';
      for (const [dx, dy] of [
        [1.25, 0],
        [-1.25, 0],
        [0, 1.25],
        [0, -1.25]
      ]) {
        const q = { x: pair[0].x + dx, y: pair[0].y + dy };
        if (
          C.canStand(C.MAPS[id], q.x, q.y) &&
          actors.every(a => pair.includes(a) || dist(a, q) > 1)
        ) {
          pair[1].x = q.x;
          pair[1].y = q.y;
          break;
        }
      }
    }
  }
  function findSpot(g, origin, gap = 1.3) {
    const occupied = [...g.objects, ...g.npcs, ...g.enemies.filter(e => e.hp > 0)];
    for (let r = 0; r < 12; r++)
      for (let j = 0; j < (r ? 16 : 1); j++) {
        const a = (j * Math.PI) / 8,
          q = {
            x: Math.floor(origin.x + Math.cos(a) * r) + 0.5,
            y: Math.floor(origin.y + Math.sin(a) * r) + 0.5
          };
        if (!C.canStand(g.map, q.x, q.y) || occupied.some(o => dist(o, q) < gap)) continue;
        const route = C.route(g.map, g.map.spawn, q);
        if (route.length || dist(g.map.spawn, q) < 2) return q;
      }
    return null;
  }
  function add(g, id, type, where, label, extra = {}) {
    let obj = g.objects.find(o => o.id === id);
    if (obj) return obj;
    const p = findSpot(g, where);
    if (!p) return null;
    obj = { id, type, ...p, label, ...extra };
    g.objects.push(obj);
    return obj;
  }
  function key(g, name) {
    return 'ub_' + name + '_' + g.area + (name === 'event' ? '_' + (g.worldState().run || 0) : '');
  }
  function hash(s) {
    let n = 2166136261;
    for (const c of String(s)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
    return n >>> 0;
  }
  function variant(g) {
    return hash((g.dungeonRun?.seed || 1) + ':' + g.area + ':' + (g.worldState().run || 0)) % 3;
  }
  function eventId(g, i) {
    return key(g, 'event') + '-foe-' + i;
  }
  function spawnEvent(g, o) {
    if (variant(g) !== 1) return;
    for (let i = 0; i < 3; i++) {
      const id = eventId(g, i);
      if (g.worldState().dead.includes(id) || g.enemies.some(e => e.id === id && e.hp > 0))
        continue;
      let p = null;
      for (const [dx, dy] of [
        [5, 0],
        [-5, 0],
        [0, 5],
        [0, -5],
        [6, 4],
        [-6, -4]
      ]) {
        const q = { x: o.x + dx, y: o.y + dy };
        if (
          C.canStand(g.map, q.x, q.y) &&
          dist(q, g.player) > 3.2 &&
          !g.enemies.some(e => e.hp > 0 && dist(e, q) < 1.2)
        ) {
          p = q;
          break;
        }
      }
      if (!p) continue;
      g.enemies.push(
        g.makeEnemy({
          id,
          type: i === 0 ? 'guard' : 'shambler',
          ...p,
          ubEvent: key(g, 'event'),
          hp: 80 + i * 12,
          damage: 12
        })
      );
    }
  }
  function setup(g) {
    if (!areas.includes(g.area)) return;
    const trail = add(
      g,
      'ub-exploration-site',
      'lore',
      { x: 22.5, y: 22.5 },
      'A trail beneath old stones',
      { ubMechanic: 'site' }
    );
    const revealed = key(g, 'explore'),
      cache = key(g, 'cache');
    if (g.flags[revealed] && !g.flags[cache] && trail)
      add(
        g,
        'ub-trail-cache',
        'chest',
        { x: trail.x + 6, y: trail.y + 3 },
        'The uncovered pilgrim cache',
        { ubMechanic: 'cache' }
      );
    if (g.flags[revealed] === 'nature' && trail)
      add(g, 'ub-living-refuge', 'rest', { x: trail.x + 3, y: trail.y + 3 }, 'The living refuge');
    const v = variant(g),
      event = add(
        g,
        'ub-road-event',
        'lore',
        { x: 86.5, y: 72.5 },
        ['An injured traveller', 'A disputed supply cart', 'An abandoned pilgrim shrine'][v],
        { ubMechanic: 'event', ubVariant: v }
      );
    const k = key(g, 'event');
    if (event && g.flags[k + '_started'] && !g.flags[k + '_done']) spawnEvent(g, event);
    if (event && g.flags[k + '_done'])
      event.label = [
        'The traveller found shelter',
        'The reclaimed supply cart',
        'The remembered pilgrim'
      ][v];
  }
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const ok = loadArea.call(this, id, notify);
    if (ok) setup(this);
    return ok;
  };
  function openTrail(g, method) {
    const p = g.player,
      k = key(g, 'explore'),
      origin = g.objects.find(o => o.id === 'ub-exploration-site');
    if (!origin || g.flags[k]) return 'The path has already been uncovered.';
    if (method !== 'search' && p.faith < 12)
      return 'You need 12 devotion to follow this prayer. Wait, rest or strike an enemy and try again.';
    if (method === 'blood' && !g.flags.ub_blood_consent && p.hp <= 12)
      return 'Your vitality is too low to offer a safe drop of your own blood.';
    if (method !== 'search') p.faith -= 12;
    if (method === 'blood' && !g.flags.ub_blood_consent) p.hp -= 12;
    const texts = {
      search: 'You trace the old wheel marks and find the place where a pilgrim buried supplies.',
      light:
        'Auren’s light reveals a message scratched into the stone and a trail of old footprints.',
      nature:
        'Thalen’s roots lift a stone. Nearby branches form a refuge where travellers can rest.',
      blood: g.flags.ub_blood_consent
        ? 'The freely given blood of the marsh guide reveals the pilgrim’s path.'
        : 'You give a small drop of your own blood. It follows the pilgrim’s last path.',
      shadow: g.flags.ub_shadow_testimony
        ? 'The witness’s account gives the shadow a name. Its footsteps point to the cache.'
        : 'A shadow repeats the pilgrim’s steps and reveals where the cache was hidden.'
    };
    g.flag(k, method);
    g.addNote(
      'A trail beneath old stones',
      texts[method] + ' The marked cache lies a short distance to the east of the trail stone.'
    );
    if (method === 'shadow') g.flag('ub_shadow_echo_' + g.area);
    setup(g);
    g.sound(method === 'search' ? 'quest' : method);
    g.fx.push({
      type: 'ring',
      x: origin.x,
      y: origin.y,
      r: 2,
      life: 0.8,
      total: 0.8,
      color: C.DOMAINS[method]?.color || '#d7c39b'
    });
    g.toast(
      'A pilgrim trail revealed',
      'Find the uncovered cache a short distance east of the trail stone.'
    );
    g.emit('save');
    g.emit('screen', { id: 'close' });
    return null;
  }
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    if (id !== 'ub_trail_choice') return dialogue(g, id, reply);
    const options = [
        {
          label: 'Search the ground and follow the wheel marks.',
          hint: 'No devotion required. Every path can uncover the cache.',
          action: () => openTrail(g, 'search')
        }
      ],
      names = {
        light: 'Use light to reveal the old footprints.',
        nature: 'Ask the roots to uncover the trail and form a refuge.',
        blood: g.flags.ub_blood_consent
          ? 'Follow the marsh guide’s freely offered blood.'
          : 'Offer a drop of your own blood to follow the trail.',
        shadow: 'Listen to the shadow’s account.'
      };
    for (const d of [...new Set([g.player.domain, g.player.secondary].filter(Boolean))])
      if (names[d])
        options.push({
          label: names[d],
          hint:
            'Costs 12 devotion.' +
            (d === 'blood' && !g.flags.ub_blood_consent
              ? ' Also costs 12 vitality, without risking a fatal offering.'
              : ''),
          action: () => openTrail(g, d)
        });
    return {
      npc: {
        name: 'The pilgrim trail',
        role: 'An old road · four possible prayers',
        intro: 'The markings are old. The ground still bears traces of a traveller.'
      },
      text:
        reply ||
        'A weathered stone stands beside a half-buried wheel rut. Follow the marks yourself, or call upon one of your chosen powers.',
      options
    };
  };
  C.extendGame('interact', 'ub-mechanics', function (next, o) {
    if (!o?.ubMechanic) return next(o);
    if (this.paused || dist(o, this.player) > 3) return false;
    const k = key(this, 'event');
    if (o.ubMechanic === 'site') {
      if (this.flags[key(this, 'explore')]) {
        this.toast(
          'The trail is known',
          this.flags[key(this, 'cache')]
            ? 'The pilgrim cache has been collected.'
            : 'The cache lies a short distance east of the stone.'
        );
        return true;
      }
      this.emit('dialog', { id: 'ub_trail_choice' });
      return true;
    }
    if (o.ubMechanic === 'cache') {
      const c = key(this, 'cache');
      if (this.flags[c]) return false;
      this.flag(c);
      this.player.gold += 24;
      this.gainXP(25);
      this.addNote(
        'The pilgrim cache',
        'A pilgrim left coins and a road marker under the stones. The cache is now empty.'
      );
      this.objects = this.objects.filter(x => x.id !== o.id);
      this.sound('chest');
      this.toast('The pilgrim cache', '24 gold and 25 experience.');
      this.emit('save');
      return true;
    }
    if (o.ubMechanic === 'event') {
      if (this.flags[k + '_done']) {
        this.toast('The road is quiet', 'This encounter has already been resolved.');
        return true;
      }
      if (o.ubVariant === 0) {
        this.flag(k + '_started');
        this.toast('An injured traveller', 'Stand beside the traveller and cast Mend.');
        this.emit('save');
        return true;
      }
      if (o.ubVariant === 1) {
        if (!this.flags[k + '_started']) {
          this.flag(k + '_started');
          spawnEvent(this, o);
          this.toast(
            'The cart is contested',
            'Clear the road attackers, then examine the cart again.'
          );
          this.emit('save');
          return true;
        }
        if (this.enemies.some(e => e.ubEvent === k && e.hp > 0)) {
          this.toast('Attackers remain', 'Defeat the attackers before recovering the supplies.');
          return false;
        }
        this.flag(k + '_done');
        this.player.gold += 32;
        this.gainXP(35);
        this.toast('Supplies recovered', 'The road is clear. 32 gold and 35 experience.');
        this.emit('save');
        return true;
      }
      this.flag(k + '_done');
      this.player.gold += 15;
      this.gainXP(20);
      this.addNote(
        'An abandoned pilgrim shrine',
        'Someone left a name, food and a spare coin for the next traveller.'
      );
      this.toast('A pilgrim remembered', '15 gold and 20 experience.');
      this.emit('save');
      return true;
    }
    return false;
  });
  const hasItem = (p, id) => Object.values(p.equipment).includes(id);
  const finish = G.finishHeal;
  G.finishHeal = function () {
    const p = this.player,
      before = p.faith;
    finish.call(this);
    if (p.faith >= before) return;
    if (hasItem(p, 'ub_pilgrim_wraps')) this._ubMendTrailUntil = this.time + 6;
    if (hasItem(p, 'ub_marsh_veil')) {
      p.root = 0;
      for (const e of this.enemies)
        if (e.hp > 0 && dist(e, p) < 4 && this.los(p, e)) e.slow = Math.max(e.slow || 0, 2);
    }
    if (hasItem(p, 'ub_witness_amulet') && p.ward >= 8) {
      p.ward -= 8;
      p.faith = Math.min(this.maxFaith(), p.faith + 15);
      this.float(p, 'VOW +15', '#d7c39b');
    }
    if (hasItem(p, 'ub_cantor_robe'))
      this.zones.push({ kind: 'sanctuary', x: p.x, y: p.y, r: 2, life: 3, tick: 0 });
    if (hasItem(p, 'ub_choir_ring') && this._ubWhirlMendUntil > this.time) {
      this._ubWhirlMendUntil = 0;
      p.faith = Math.min(this.maxFaith(), p.faith + 12);
      this.float(p, 'TURNING PRAYER +12', '#d7c39b');
    }
    if (!areas.includes(this.area)) return;
    const k = key(this, 'event'),
      o = this.objects.find(x => x.id === 'ub-road-event');
    if (
      o?.ubVariant === 0 &&
      this.flags[k + '_started'] &&
      !this.flags[k + '_done'] &&
      dist(this.player, o) < 3
    ) {
      this.flag(k + '_done');
      this.player.gold += 18;
      this.gainXP(35);
      this.addNote(
        'A traveller returns to the road',
        'You treated a traveller beside the road. They return to the nearest shelter with a clean dressing.'
      );
      o.label = 'The traveller found shelter';
      this.toast('The traveller recovers', '18 gold and 35 experience.');
      this.emit('save');
    }
  };
  const tick = G.tick;
  G.tick = function (dt, input = {}) {
    const wasPaused = this.paused;
    tick.call(this, dt, input);
    if (wasPaused || this.paused || !areas.includes(this.area) || this.player.hp <= 0) return;
    for (const actor of this.enemies) {
      if (
        !actor.ubFaction ||
        actor.hp <= 0 ||
        dist(actor, this.player) > 9 ||
        !this.los(actor, this.player) ||
        this.time < (actor._ubFightAt || 0)
      )
        continue;
      const rival = this.enemies.find(
        e =>
          e.hp > 0 &&
          e.ubFaction &&
          e.ubFaction !== actor.ubFaction &&
          dist(e, actor) < 2.3 &&
          dist(e, this.player) < 9 &&
          this.los(e, actor)
      );
      if (!rival) continue;
      actor._ubFightAt = this.time + 1.4;
      rival.hp -= 9;
      this.float(rival, '−9', '#c9b59e');
      this.sound('impact_flesh', rival.x, rival.y);
      this.fx.push({
        type: 'hit',
        kind: 'mace',
        material: 'flesh',
        x: rival.x,
        y: rival.y,
        face: actor.face || 0,
        life: 0.36,
        total: 0.36,
        z: 46,
        color: '#b45242'
      });
      if (rival.hp <= 0) {
        rival.hp = 0;
        rival.deathAt = this.time;
        this.cancelCast(rival);
        const ws = this.worldState();
        if (!ws.dead.includes(rival.id)) ws.dead.push(rival.id);
        this.emit('save');
      }
    }
  };
  const damage = G.takeDamage;
  G.takeDamage = function (n, source, interrupt) {
    const before = this.stats.parries,
      result = damage.call(this, n, source, interrupt);
    if (this.player.equipment.offhand === 'ub_wardshield' && this.stats.parries > before) {
      this._ubGuardUntil = this.time + 5;
      this.float(this.player, 'STUN READY', '#d7c39b');
    }
    return result;
  };
  const hits = G.onMaceHits;
  G.onMaceHits = function (struck) {
    hits?.call(this, struck);
    const p = this.player,
      e = struck.find(e => e.hp > 0);
    if (!e) return;
    if (
      hasItem(p, 'ub_pilgrim_wraps') &&
      p.meleeKind === 'fast' &&
      this._ubMendTrailUntil > this.time
    ) {
      this._ubMendTrailUntil = 0;
      this.rootEnemy(e, 1.5);
      this.float(e, 'ROOTED', '#adc89f');
    }
    if (
      hasItem(p, 'ub_echo_ring') &&
      p.meleeKind === 'stun' &&
      (!this._ubEchoReady || this.time >= this._ubEchoReady)
    ) {
      this._ubEchoReady = this.time + 6;
      p.faith = Math.min(this.maxFaith(), p.faith + 8);
      this.float(p, 'ANSWER +8', '#d7c39b');
    }
    if (hasItem(p, 'ub_grove_boots') && p.meleeKind === 'sweep')
      for (const target of struck.filter(x => x.hp > 0).slice(0, 3)) this.rootEnemy(target, 1);
    if (hasItem(p, 'ub_choir_ring') && p.meleeKind === 'whirlwind')
      this._ubWhirlMendUntil = this.time + 8;
    if (
      p.equipment.offhand === 'ub_wardshield' &&
      p.meleeKind === 'stun' &&
      this._ubGuardUntil >= this.time
    ) {
      this._ubGuardUntil = 0;
      this.hurtEnemy(e, 20, 'mace');
      if (e.hp > 0) this.interruptEnemy(e, e.boss ? 0.3 : 1.25);
      this.float(e, 'RETURNING BLOW', '#d7c39b');
    }
    if (p.equipment.weapon === 'ub_benediction_mace' && p.meleeKind === 'power' && p.ward > 0) {
      const consumed = Math.min(12, p.ward);
      p.ward -= consumed;
      this.hurtEnemy(e, consumed * 2, 'mace');
      this.float(e, 'SPENT BLESSING', '#d7c39b');
    }
  };
})();
