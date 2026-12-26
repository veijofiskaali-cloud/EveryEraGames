'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    position = o => ({ x: o.x, y: o.y }),
    // Undertoll floors share one expedition number (undertoll.js); a restart
    // deletes their world state, so the per-floor run alone cannot see it.
    runOf = (g, area) => C.MAPS[area]?.descent
      ? g.flags.undertollExpedition || 0
      : g.world[area]?.run || 0;
  const B = (C.RETURN = {
    foeRange: 10,
    closeThreatRange: 2,
    quietTime: 3,
    channelTime: 1.5,
    moveLimit: 0.5,
    contactRange: 0.55,
    // Review fix 4: the column answers contact only after the cleric has
    // stepped this far from it since arriving, or chose it (E or a click).
    armDistance: 1.5,
    chapelClearance: 0.9,
    chimes: [
      { at: 0, frequency: 220, gain: 0.035 },
      { at: 0.52, frequency: 277, gain: 0.06 },
      { at: 1.05, frequency: 330, gain: 0.1 }
    ]
  });
  const P = (C.PURSE = { minimumGold: 10, fraction: 0.5, contactRange: 0.65, sound: 'loot' });
  C.purseHelp = 'With 10 gold or more, you leave half behind, rounded down. Any earlier purse moves to your latest fall and joins the new gold, even if you drop none. Walk over it to recover everything.';
  C.VestryView?.GUIDE?.push(['Grave purse', C.purseHelp]);
  const routeRefresh = 0.5, routeMoveLimit = 1.5;

  function chapelSite(map) {
    const shrine = map.objects.find(o => o.id === 'chapel-shrine');
    if (!shrine) return null;
    const offsets = [[1, 0], [0, 1], [-1, 0], [0, -1]],
      beside = o => offsets.map(([x, y]) => ({
        x: Math.floor(o.x) + 0.5 + x,
        y: Math.floor(o.y) + 0.5 + y
      })),
      occupied = [...map.objects, ...map.actors, ...map.props],
      clear = p =>
        C.canStand(map, p.x, p.y) &&
        occupied.every(o => distance(o, p) >= B.chapelClearance);
    // Arrive beside the light, not in front of it: a diagonal step keeps the
    // cleric and the beam side by side on screen (same depth, 64 px apart).
    const arrivals = [[1, -1], [-1, 1], [0, -1], [-1, 0], [1, 0], [0, 1]],
      around = o => arrivals.map(([x, y]) => ({
        x: Math.floor(o.x) + 0.5 + x,
        y: Math.floor(o.y) + 0.5 + y
      }));
    for (const column of beside(shrine).filter(p => clear(p) && C.clearRoute(map, shrine, p))) {
      const arrival = around(column).find(p => clear(p) && C.clearRoute(map, column, p));
      if (arrival) return { column, arrival };
    }
    return null;
  }

  function placeObjects(g) {
    g.objects = g.objects.filter(o => o.type !== 'return_column' && o.type !== 'purse');
    g.returnColumn = null;
    const bell = g.bellReturn;
    if (bell && (g.area === 'village' || g.area === bell.area)) {
      const at = g.area === 'village' ? chapelSite(g.map)?.column : bell;
      if (at) {
        g.returnColumn = {
          id: 'bell-of-return', type: 'return_column', label: 'Bell of Return', ...position(at)
        };
        g.returnColumnArmed = false;
        g.objects.push(g.returnColumn);
      }
    }
    if (g.gravePurse?.area === g.area)
      g.objects.push({ id: 'grave-purse', label: 'Grave purse', ...g.gravePurse });
  }

  function cancelPrayer(g, reason) {
    if (!g.returnPrayer) return;
    g.returnPrayer = null;
    g.sound('cancel');
    g.toast('Homeward prayer interrupted', reason);
  }

  function chime(g, prayer, elapsed) {
    while (B.chimes[prayer.nextChime]?.at <= elapsed) {
      const { frequency, gain } = B.chimes[prayer.nextChime++];
      g.audio.bell?.(frequency, gain);
    }
  }

  function pursuitRoute(map, foe, player) {
    // The router finds a tile path before smoothing it. A short smoothed path
    // can cross at most sqrt(2) times its length in grid steps, plus a margin
    // for the two off-centre endpoints. Keep that whole search around the foe.
    const span = Math.ceil(Math.SQRT2 * B.foeRange) + 2,
      x = Math.floor(foe.x), y = Math.floor(foe.y),
      x0 = Math.max(0, x - span), y0 = Math.max(0, y - span),
      x1 = Math.min(map.w, x + span + 1), y1 = Math.min(map.h, y + span + 1),
      local = x0 === 0 && y0 === 0 && x1 === map.w && y1 === map.h ? map : {
        w: x1 - x0, h: y1 - y0,
        grid: map.grid.slice(y0, y1).map(row => row.slice(x0, x1))
      },
      start = { x: foe.x - x0, y: foe.y - y0 },
      goal = { x: player.x - x0, y: player.y - y0 },
      route = C.route(local, start, goal);
    let length = 0, from = start;
    for (const step of route) {
      length += distance(from, step);
      if (length > B.foeRange) return false;
      from = step;
    }
    return route.length > 0;
  }

  function canPursue(g, foe, player, routes) {
    const cached = routes?.get(foe);
    if (cached && cached.map === g.map && g.time < cached.until &&
        distance(cached.foe, foe) <= routeMoveLimit && distance(cached.player, player) <= routeMoveLimit)
      return cached.reachable;

    const reachable = pursuitRoute(g.map, foe, player);
    routes?.set(foe, {
      map: g.map, foe: position(foe), player: position(player), until: g.time + routeRefresh, reachable
    });
    return reachable;
  }

  function prayerBlock(g, routes) {
    if (g.area === 'village') return 'The homeward prayer is for the road.';
    const p = g.player;
    if (p.hp <= 0) return 'Return to the last candle first.';
    const sight = g.map.descent && C.ATMOSPHERE ? C.ATMOSPHERE.sight(g) : g.vision() + 1,
      visibleRange = Math.min(B.foeRange, sight);
    let foe, nearest = Infinity;
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      if (e.boss && e.active) {
        foe = e;
        break;
      }
      const d = distance(p, e);
      const range = e.active ? B.foeRange : visibleRange;
      if (d >= nearest || d > range) continue;
      const blocking = g.los(p, e) || (e.active && (d <= B.closeThreatRange || canPursue(g, e, p, routes)));
      if (blocking) {
        foe = e;
        nearest = d;
      }
    }
    if (foe) {
      const dx = foe.x - p.x, dy = foe.y - p.y,
        octant = Math.round(Math.atan2(dx + dy, 2 * (dx - dy)) / (Math.PI / 4)),
        arrow = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(octant + 8) % 8],
        reason = foe.boss && foe.active ? 'Still engaged' : foe.active ? 'In pursuit' : 'Visible nearby',
        name = foe.name || C.bosses[foe.type]?.name || C.BESTIARY?.[foe.type]?.name || 'Foe';
      return reason + ' · ' + arrow + ' ' + name;
    }
    if (g.time - g.lastCombat < B.quietTime) return 'Wait for the last blows to subside.';
    return null;
  }

  G.canReturnToVillage = function () {
    return !prayerBlock(this);
  };

  G.beginHomewardPrayer = function () {
    if (this.paused) return false;
    if (this.returnPrayer) return true;
    const routes = new WeakMap(), block = prayerBlock(this, routes);
    if (block) {
      this.toast('Homeward prayer blocked', block, true);
      return false;
    }
    this.clearAttackTarget();
    this.path = [];
    this.navigation = null;
    this.returnPrayer = { ...position(this.player), started: this.time, nextChime: 0, routes };
    chime(this, this.returnPrayer, 0);
    return true;
  };

  function finishPrayer(g) {
    g.returnPrayer = null;
    const site = chapelSite(C.MAPS.village);
    if (!site) {
      g.toast('The Bell of Return fell silent', 'There is no room beside the chapel shrine.', true);
      return;
    }
    g.bellReturn = { area: g.area, ...position(g.player), run: runOf(g, g.area) };
    g.loadArea('village', false);
    Object.assign(g.player, site.arrival);
    g.resetMotion();
    g.toast('Bell of Return', 'Step into the light beside the chapel shrine to return.');
    g.emit('save');
  }

  function staleBell(g) {
    const bell = g.bellReturn;
    return bell && runOf(g, bell.area) !== bell.run;
  }

  function closeStaleBell(g) {
    g.bellReturn = null;
    g.toast('The Bell of Return fell silent', 'A new expedition has replaced the floor it led to.');
  }

  function returnThroughColumn(g) {
    if (staleBell(g)) {
      closeStaleBell(g);
      placeObjects(g);
      g.emit('save');
      return;
    }
    const { area, x, y } = g.bellReturn,
      map = g.mapForArea?.(area) || C.MAPS[area];
    g.bellReturn = null;
    if (!C.canStand(map, x, y) || !g.loadArea(area, false)) {
      placeObjects(g);
      g.toast('The Bell of Return fell silent', 'The place it led to is no longer reachable.');
    } else {
      Object.assign(g.player, { x, y });
      g.resetMotion();
    }
    g.emit('save');
  }

  G.leaveGravePurse = function () {
    cancelPrayer(this, 'You took damage.');
    const gold = this.player.gold,
      dropped = gold >= P.minimumGold ? Math.floor(gold * P.fraction) : 0,
      amount = dropped + (this.gravePurse?.amount || 0);
    this.gravePurse = amount ? {
      type: 'purse', area: this.area, ...position(this.player), amount
    } : null;
    this.player.gold -= dropped;
    placeObjects(this);
  };

  function recoverPurse(g) {
    const purse = g.gravePurse;
    if (purse?.area !== g.area || distance(purse, g.player) > P.contactRange) return;
    g.gravePurse = null;
    g.player.gold += purse.amount;
    placeObjects(g);
    g.sound(P.sound, purse.x, purse.y);
    g.toast('Grave purse recovered', '+' + purse.amount + ' gold');
    g.emit('changed');
    g.emit('save');
  }

  /** The nearest spot to p where the cleric can stand, searching outwards (or null). */
  function nearestStandable(map, p) {
    if (C.canStand(map, p.x, p.y)) return position(p);
    for (let r = 1; r <= Math.max(map.w, map.h); r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const q = { x: Math.floor(p.x) + 0.5 + dx, y: Math.floor(p.y) + 0.5 + dy };
          if (C.canStand(map, q.x, q.y)) return q;
        }
    return null;
  }

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    if (!C.MAPS[id]) return false;
    this.returnPrayer = null;
    if (staleBell(this)) closeStaleBell(this);
    const ok = loadArea.call(this, id, notify);
    // Review fix 5: a purse whose spot became wall (a reshaped floor) moves
    // to the nearest place the cleric can reach on foot.
    const purse = this.gravePurse;
    if (ok && purse?.area === this.area && !C.canStand(this.map, purse.x, purse.y)) {
      const spot = nearestStandable(this.map, purse);
      if (spot) Object.assign(purse, spot);
    }
    if (ok) placeObjects(this);
    return ok;
  };

  const damage = G.takeDamage;
  G.takeDamage = function (...args) {
    const p = this.player,
      { hp, mercyCooldown } = p;
    const result = damage.apply(this, args);
    if (p.hp < hp || p.mercyCooldown > (mercyCooldown || 0))
      cancelPrayer(this, 'You took damage.');
    return result;
  };

  const tick = G.tick;
  G.tick = function (dt, input) {
    const area = this.area,
      result = tick.call(this, dt, input);
    if (this.paused || this.player.hp <= 0 || this.area !== area) return result;
    recoverPurse(this);
    const prayer = this.returnPrayer;
    if (prayer) {
      if (distance(prayer, this.player) > B.moveLimit) cancelPrayer(this, 'You moved.');
      else {
        const block = prayerBlock(this, prayer.routes);
        if (block) {
          cancelPrayer(this, block);
          return result;
        }
        const elapsed = this.time - prayer.started + 1e-8;
        chime(this, prayer, elapsed);
        if (elapsed >= B.channelTime) finishPrayer(this);
      }
    } else if (area === 'village' && this.returnColumn) {
      const d = distance(this.returnColumn, this.player);
      if (d > B.armDistance) this.returnColumnArmed = true;
      else if (this.returnColumnArmed && d <= B.contactRange) returnThroughColumn(this);
    }
    return result;
  };

  // A click walks to contact, the same as approaching the light or a purse on foot.
  const approach = G.approach;
  G.approach = function (o) {
    if (o?.type !== 'return_column' && o?.type !== 'purse') return approach.call(this, o);
    if (this.paused || !this.objects.includes(o)) return false;
    // Choosing the light (E or a click) is consent: walking into it returns.
    if (o.type === 'return_column') this.returnColumnArmed = true;
    this.moveTo(o.x, o.y);
    return true;
  };
  const interact = G.interact;
  G.interact = function (o = this.nearest()) {
    if (o?.type === 'return_column' || o?.type === 'purse') return this.approach(o);
    return interact.call(this, o);
  };

  const save = C.saveData;
  C.saveData = function (g) {
    const s = save(g);
    s.bellReturn = g.bellReturn ? { ...g.bellReturn } : null;
    s.gravePurse = g.gravePurse ? { ...g.gravePurse } : null;
    return s;
  };

  const knownPosition = o =>
    o && Object.hasOwn(C.MAPS, o.area) && Number.isFinite(o.x) && Number.isFinite(o.y);
  const load = G.load;
  G.load = function (s) {
    // Discard only unusable gifts before any of the nested load validators run.
    for (const state of Object.values(s?.world || {})) {
      if (Array.isArray(state?.drops) && state.drops.some(d => d?.type === 'gift' && !C.validGift(d)))
        state.drops = state.drops.filter(d => d?.type !== 'gift' || C.validGift(d));
    }
    if (!C.validateSave(s)) return false;
    const bell = s.bellReturn,
      purse = s.gravePurse;
    this.bellReturn =
      knownPosition(bell) && bell.area !== 'village' && Number.isInteger(bell.run) && bell.run >= 0
        ? { area: bell.area, ...position(bell), run: bell.run }
        : null;
    this.gravePurse =
      knownPosition(purse) && purse.type === 'purse' && Number.isSafeInteger(purse.amount) && purse.amount > 0
        ? { type: 'purse', area: purse.area, ...position(purse), amount: purse.amount }
        : null;
    const ok = load.call(this, s);
    if (ok && (this.player.pendingRespawn || (Object.hasOwn(s, 'gravePurse') && s.player.hp <= 0)))
      this.respawn();
    return ok;
  };

  if (!C.Renderer) return;
  const R = C.Renderer.prototype;

  function drawColumn(c, time) {
    const glow = c.createRadialGradient(0, -3, 0, 0, -3, 29);
    glow.addColorStop(0, '#fff3c6c0');
    glow.addColorStop(0.42, '#e7c47966');
    glow.addColorStop(1, '#e7c47900');
    c.save();
    c.scale(1, 0.5);
    c.fillStyle = glow;
    c.fillRect(-29, -32, 58, 58);
    c.restore();

    const beam = c.createLinearGradient(0, 0, 0, -125);
    beam.addColorStop(0, '#ffefb8d8');
    beam.addColorStop(0.34, '#dfbd758a');
    beam.addColorStop(1, '#dfbd7500');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(-13, 0);
    c.quadraticCurveTo(-9, -42, -4, -125);
    c.lineTo(5, -125);
    c.quadraticCurveTo(8, -51, 13, 0);
    c.quadraticCurveTo(0, 7, -13, 0);
    c.fill();

    c.fillStyle = '#fff5d6';
    for (let i = 0; i < 10; i++) {
      const height = (time * (19 + i % 3 * 5) + i * 19) % 120,
        x = Math.sin(i * 3.4 + time * 0.8) * (10 - height / 18),
        radius = i % 3 === 0 ? 1.35 : 0.8;
      c.globalAlpha = (1 - height / 120) * (0.55 + 0.25 * Math.sin(time * 4 + i));
      c.fillRect(x, -height, radius, radius);
    }
  }

  function drawPurse(c, time) {
    c.fillStyle = '#130c08b3';
    c.beginPath();
    c.ellipse(0, 1, 10, 4, 0, 0, Math.PI * 2);
    c.fill();

    const leather = c.createLinearGradient(-7, -10, 5, 1);
    leather.addColorStop(0, '#78543c');
    leather.addColorStop(0.48, '#493123');
    leather.addColorStop(1, '#261a15');
    c.fillStyle = leather;
    c.strokeStyle = '#211611';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-3, -10);
    c.quadraticCurveTo(-10, -5, -8, -1);
    c.quadraticCurveTo(-3, 4, 6, 1);
    c.quadraticCurveTo(12, -3, 4, -10);
    c.lineTo(6, -14);
    c.quadraticCurveTo(1, -12, -5, -14);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = '#9b7850';
    c.beginPath();
    c.moveTo(-4, -10);
    c.quadraticCurveTo(0, -8, 4, -10);
    c.quadraticCurveTo(7, -9, 6, -6);
    c.stroke();
    c.globalAlpha = 0.5 + 0.25 * Math.sin(time * 3);
    c.fillStyle = '#efcc85';
    c.fillRect(2, -11, 2, 1);
  }

  const object = R.object;
  R.object = function (o) {
    if (o.type === 'return_column') drawColumn(this.ctx, this.g.time);
    else if (o.type === 'purse') drawPurse(this.ctx, this.g.time);
    else return object.call(this, o);
  };

  const render = R.render;
  R.render = function (...args) {
    const result = render.apply(this, args),
      g = this.g;
    if (g.returnPrayer) {
      const c = this.ctx,
        { x, y } = this.screen(g.player.x, g.player.y, 108),
        progress = Math.min(1, (g.time - g.returnPrayer.started) / B.channelTime);
      c.save();
      c.fillStyle = '#17110c';
      c.fillRect(x - 31, y - 1, 62, 5);
      c.fillStyle = '#876941';
      c.fillRect(x - 30, y, 60, 3);
      c.fillStyle = '#f1d49a';
      c.fillRect(x - 30, y, 60 * progress, 3);
      c.restore();
    }
    return result;
  };

  R.drawPurseMarker = function (c, { x, y }) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#342317';
    c.fillRect(-3.5, -3.5, 7, 7);
    c.strokeStyle = '#f1d49a';
    c.lineWidth = 1.5;
    c.strokeRect(-3.5, -3.5, 7, 7);
    c.restore();
  };
})();
