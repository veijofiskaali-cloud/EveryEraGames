'use strict';
// Random road events. Each time the paladin enters a road region, there is a
// chance that something waits along the road ahead:
//  - an ambush: regional foes burst from the verges when the paladin passes,
//    and a purse is found once all of them have fallen;
//  - a wounded traveller: tending them costs faith and earns a rumour and a gift;
//  - an overturned cart: there are supplies to search, but some carts are bait;
//  - a wandering soul: a prayer for it restores the paladin's faith and some health.
// Events are not saved: leaving the area ends them, entering again rolls anew.
// Tuning lives in C.ROAD_EVENT_TUNING; C.roadRandom can be replaced in tests.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  C.ROAD_EVENT_TUNING = {
    chance: 0.55,
    weights: { ambush: 3, traveller: 2, cart: 2, soul: 2 },
    distance: [11, 30], // from where the paladin enters
    ambush: { melee: 2, ranged: 1, trigger: 3.5, purse: [20, 45], xp: 30 },
    // Tending freely earns more experience; asking a fee earns their coins.
    traveller: { faith: 20, gift: [8, 20], xp: 25, mercyXp: 1.6 },
    cart: { gold: [15, 35], baitChance: 0.4, guards: 2, faith: 15 },
    soul: { heal: 0.25, xp: 20 }
  };
  /** Random source for road events; tests replace it. */
  C.roadRandom = () => Math.random();

  const LINES = {
    marches: {
      rumour: 'Both sides of the border bury at night now, so the other side cannot dig them up.',
      soul: 'A boundary warden, still pacing a line that no longer exists. At your prayer he stops, and sits.',
      ambush: 'Raiders rise from the ditches, mud still on their mail.'
    },
    blackwood: {
      rumour: 'The trees in the Blackwood lean toward a sound no one else can hear.',
      soul: 'A woodcutter’s child, looking for the way home. You point it out, and she goes.',
      ambush: 'The undergrowth comes alive with thorn and claw.'
    },
    pass: {
      rumour: 'The fortress gate opens for the dead. It has not opened for the living in a year.',
      soul: 'A courier, frost in his beard, still carrying his letter. He gives it to the wind at last.',
      ambush: 'Figures stiff with frost step out from the drifts.'
    },
    city: {
      rumour:
        'In the Unburied City, they keep shops open for customers who died a hundred years ago.',
      soul: 'A shopkeeper counting coins that are not there. Your prayer closes the ledger.',
      ambush: 'Bailiffs of the returned court block the road and read out your sentence.'
    },
    fen: {
      rumour: 'The fen lanterns lead to the drowned. Some say the drowned lead back.',
      soul: 'A fisher wading toward a boat that sank long ago. He climbs aboard and is gone.',
      ambush: 'The reeds part and the drowned rise, streaming salt water.'
    },
    coast: {
      rumour: 'Ships still come in to the Ash Coast. None of them have crews.',
      soul: 'A sailor tying a knot she never finished. She finishes it, and lets go.',
      ambush: 'Salt-white shapes climb up from the shore behind you.'
    },
    road: {
      rumour: 'The toll-keepers on the Pilgrims’ Road take more than coin now.',
      soul: 'A pilgrim who never reached Bellhollow. You tell him he is nearly there.',
      ambush: 'Toll-cutters spring from behind the milestones.'
    },
    any: {
      rumour: 'They say the bell will ring again when the last of the Unburied is laid down.',
      soul: 'A lost soul drifts along the road. At your prayer it stops drifting.',
      ambush: 'Foes burst from the roadside.'
    }
  };
  C.ROAD_EVENT_LINES = LINES;
  const lines = area => LINES[C.regionRoster?.(area)?.[1]] || LINES.any;
  const between = ([a, b]) => Math.round(a + (b - a) * C.roadRandom());

  /** Whether an area can hold road events. */
  C.hasRoadEvents = function (m) {
    if (!m || m.id === 'village' || /^st_/.test(m.id)) return false;
    return (m.roads || []).some(r => r.points?.length > 1);
  };
  // Every tile along the area's roads.
  function roadPoints(m) {
    const out = [];
    for (const r of m.roads || [])
      for (let i = 1; i < r.points.length; i++) {
        const [ax, ay] = r.points[i - 1],
          [bx, by] = r.points[i],
          n = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let k = 0; k < n; k++) {
          const t = k / n;
          out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, dx: bx - ax, dy: by - ay });
        }
      }
    return out;
  }
  function clear(g, p, room) {
    if (!C.canStand(g.map, p.x, p.y)) return false;
    if (g.objects.some(o => dist(o, p) < room) || g.npcs.some(o => dist(o, p) < room)) return false;
    if (g.hazardAt?.(p.x, p.y)) return false;
    // Not inside a settlement's safe ground.
    if (
      C.safeAt?.(g.map, p.x, p.y) ||
      C.safeAt?.(g.map, p.x + 4, p.y) ||
      C.safeAt?.(g.map, p.x - 4, p.y)
    )
      return false;
    return true;
  }
  /** A spot on the road ahead, a fair walk from the paladin. */
  function roadSpot(g) {
    const t = C.ROAD_EVENT_TUNING,
      p = g.player,
      pts = roadPoints(g.map).filter(q => {
        const d = dist(q, p);
        return d >= t.distance[0] && d <= t.distance[1] && clear(g, q, 4);
      });
    for (let tries = 0; tries < 12 && pts.length; tries++) {
      const q = pts[Math.floor(C.roadRandom() * pts.length)];
      if (C.route(g.map, p, q).length) return q;
    }
    return null;
  }
  // Standing room beside a road point, off to one side.
  function verge(g, q, side, reach) {
    const l = Math.hypot(q.dx, q.dy) || 1,
      nx = -q.dy / l,
      ny = q.dx / l;
    for (const d of [reach, reach - 0.8, reach + 0.8, reach - 1.6, 1.2])
      for (const s of [side, -side]) {
        const at = { x: q.x + nx * d * s, y: q.y + ny * d * s };
        if (C.canStand(g.map, at.x, at.y)) return at;
      }
    return { x: q.x, y: q.y };
  }
  function pickKind(g) {
    const w = { ...C.ROAD_EVENT_TUNING.weights };
    if (g.lastRoadEvent) delete w[g.lastRoadEvent];
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    let roll = C.roadRandom() * total;
    for (const [k, v] of Object.entries(w)) if ((roll -= v) < 0) return k;
    return Object.keys(w)[0];
  }
  function foe(g, at, role, id) {
    const roster = C.regionRoster?.(g.area),
      e = g.makeEnemy({ id, type: role === 'ranged' ? 'watcher' : 'guard', x: at.x, y: at.y });
    if (roster && g.applyVariant) g.applyVariant(e, roster[role === 'ranged' ? 3 : 2]);
    e.active = true;
    g.enemies.push(e);
    g.fx.push({ type: 'ring', x: at.x, y: at.y, r: 1, color: '#b06a50', life: 0.6, total: 0.6 });
    return e;
  }

  /** Rolls and sets up a road event for the area just entered. */
  G.rollRoadEvent = function (force) {
    this.roadEvent = null;
    if (!C.hasRoadEvents(this.map)) return null;
    if (!force && C.roadRandom() >= C.ROAD_EVENT_TUNING.chance) return null;
    const kind = force || pickKind(this),
      q = roadSpot(this);
    if (!q) return null;
    const t = C.ROAD_EVENT_TUNING,
      key = this.area + '-' + Math.floor(C.roadRandom() * 1e9),
      ev = { kind, key, x: q.x, y: q.y, road: q, foes: [], done: false };
    this.roadEvent = ev;
    this.lastRoadEvent = kind;
    if (kind === 'ambush') return ev;
    const at = kind === 'soul' ? verge(this, q, 1, 0.6) : verge(this, q, 1, 1.6),
      o = {
        id: 'road-' + kind + '-' + key,
        type: 'road_' + kind,
        roadEvent: true,
        x: at.x,
        y: at.y,
        label: {
          traveller: 'A wounded traveller',
          cart: 'An overturned cart',
          soul: 'A wandering soul'
        }[kind]
      };
    if (kind === 'cart') o.bait = C.roadRandom() < t.cart.baitChance;
    this.objects.push(o);
    ev.object = o;
    return ev;
  };

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify);
    if (result) this.rollRoadEvent();
    return result;
  };

  // ---- Ambush -----------------------------------------------------------------
  function springAmbush(g, ev) {
    const t = C.ROAD_EVENT_TUNING.ambush,
      q = ev.road,
      l = Math.hypot(q.dx, q.dy) || 1,
      spots = [];
    for (let i = 0; i < t.melee + t.ranged; i++) {
      const side = i % 2 ? -1 : 1,
        along = (i - 1) * 2.2,
        base = { ...q, x: q.x + (q.dx / l) * along, y: q.y + (q.dy / l) * along };
      spots.push(verge(g, base, side, i < t.melee ? 3.5 : 5.5));
    }
    ev.foes = spots.map((at, i) =>
      foe(g, at, i < t.melee ? 'melee' : 'ranged', 'road-ambush-' + ev.key + '-' + i)
    );
    ev.sprung = true;
    g.toast('Ambush!', lines(g.area).ambush);
    g.float(g.player, 'AMBUSH', '#e0876a');
    g.sound('quest');
  }

  const tick = G.tick;
  G.tick = function (dt, input) {
    const out = tick.call(this, dt, input),
      ev = this.roadEvent;
    if (!ev || ev.done || this.paused || this.player.hp <= 0) return out;
    if (ev.kind === 'ambush') {
      if (!ev.sprung) {
        if (dist(this.player, ev) < C.ROAD_EVENT_TUNING.ambush.trigger) springAmbush(this, ev);
      } else if (ev.foes.every(e => e.hp <= 0)) {
        ev.done = true;
        const gold = between(C.ROAD_EVENT_TUNING.ambush.purse);
        this.player.gold += gold;
        this.reward(
          'Ambush beaten',
          'Among the fallen you find a purse of ' + gold + ' coins.',
          C.ROAD_EVENT_TUNING.ambush.xp
        );
        this.emit('save');
      }
    }
    return out;
  };

  // ---- Interaction --------------------------------------------------------------
  C.extendGame('interact', 'road-events', function (next, o) {
    if (!o?.roadEvent) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const ev = this.roadEvent,
      t = C.ROAD_EVENT_TUNING,
      p = this.player,
      say = lines(this.area);
    if (o.opened) {
      this.toast(o.label, 'There is nothing more to do here.');
      return true;
    }
    const finish = () => {
      o.opened = true;
      if (ev) ev.done = true;
      this.emit('save');
    };
    if (o.type === 'road_traveller') {
      const cost = t.traveller.faith,
        short = p.faith < cost,
        where = this.map.name;
      return this.offerChoice({
        title: 'A wounded traveller',
        text: 'A traveller sits against a milestone, a cut across the thigh bound with their own belt. They watch your mace first, then your hands. “I can pay,” they say, “if that is how this works.”',
        options: [
          {
            id: 'free',
            label: 'Tend them, and ask nothing',
            detail: cost + ' devotion. More experience; they owe you nothing. Mercy.',
            disabled: short
          },
          {
            id: 'paid',
            label: 'Tend them for a fee',
            detail: cost + ' devotion. They pay what they can. Gain.',
            disabled: short
          },
          { id: 'leave', label: 'Walk on', detail: 'Leave them where they sit.' }
        ],
        resolve: id => {
          if (id === 'leave' || o.opened || p.faith < cost) return null;
          p.faith -= cost;
          this.addNote('A traveller’s rumour', say.rumour);
          this.sound('heal');
          this.float(o, 'TENDED', '#cfe0a8');
          if (id === 'free') {
            this.recordDeed('mercy', 'Tended a traveller on ' + where + ' without payment');
            this.reward(
              'A traveller tended',
              'You bind their wounds and refuse their purse. They share a rumour instead.',
              Math.round(t.traveller.xp * t.traveller.mercyXp)
            );
          } else {
            const gift = this.findGold(between(t.traveller.gift));
            this.recordDeed('gain', 'Took ' + gift + ' coins to tend a traveller on ' + where);
            this.reward(
              'A traveller tended',
              'You bind their wounds. They count ' +
                gift +
                ' coins into your hand and share a rumour.',
              t.traveller.xp
            );
          }
          finish();
          return 'They tell you what they saw on the road.\n\n' + say.rumour;
        }
      });
    }
    if (o.type === 'road_cart') {
      const guards = (ev?.foes || []).filter(e => e.hp > 0);
      if (o.bait && !o.sprung) {
        o.sprung = true;
        const q = ev?.road || { ...o, dx: 1, dy: 0 };
        for (let i = 0; i < t.cart.guards; i++)
          ev?.foes.push(
            foe(this, verge(this, q, i ? -1 : 1, 3), 'melee', 'road-cart-' + ev.key + '-' + i)
          );
        this.toast(
          'It was bait',
          'The cart was left to draw travellers in. Its owners were waiting.'
        );
        this.float(o, 'BAIT', '#e0876a');
        this.sound('quest');
        return true;
      }
      if (guards.length) {
        this.toast('Not yet', 'Deal with those who set the bait first.');
        return true;
      }
      // The cart's owners are not here. Take the supplies, or leave them for their owners.
      const where = this.map.name;
      return this.offerChoice({
        title: 'An overturned cart',
        text: o.bait
          ? 'The ones who set the bait are gone. Their cart holds what they took from others: sacks marked with three different farm signs.'
          : 'The carter fled when the cart went over. A farm sign is burned into the side board, and the sacks are still tied.',
        options: [
          {
            id: 'take',
            label: 'Take the supplies',
            detail: 'Coins and something worth keeping. Gain.'
          },
          {
            id: 'right',
            label: o.bait ? 'Leave the sacks for their owners' : 'Right the cart for its owner',
            detail: '+' + t.cart.faith + ' devotion. Mercy.'
          }
        ],
        resolve: id => {
          if (o.opened) return null;
          if (id === 'right') {
            p.faith = Math.min(this.maxFaith(), p.faith + t.cart.faith);
            this.sound('chant');
            this.float(o, 'LEFT FOR THEM', '#cfe3c0');
            this.recordDeed('mercy', 'Left a cart’s supplies for their owners on ' + where);
            finish();
            return 'You set the sacks straight and leave the cart where its owners will find it.';
          }
          const gold = this.findGold(between(t.cart.gold));
          this.dropLoot?.('road-cart:' + ev?.key, o.x + 0.6, o.y + 0.4, {
            tier: 'uncommon',
            level: this.map.areaLevel || this.map.danger || p.level
          });
          this.sound('chest');
          this.toast(
            'Supplies',
            'Among the spilled sacks you find ' + gold + ' coins and something worth keeping.'
          );
          this.recordDeed('gain', 'Took a cart’s supplies on ' + where);
          finish();
          return null;
        }
      });
    }
    if (o.type === 'road_soul') {
      p.faith = this.maxFaith();
      p.hp = Math.min(this.maxHP(), p.hp + this.maxHP() * t.soul.heal);
      this.sound('heal');
      this.float(o, 'AT PEACE', '#dfe8f0');
      o.fadeAt = this.time;
      this.reward('A soul laid to rest', say.soul, t.soul.xp);
      finish();
      return true;
    }
    return next(o);
  });
})();
