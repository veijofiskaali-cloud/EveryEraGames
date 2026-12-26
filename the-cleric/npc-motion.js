'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // A small number of people walk short, navigable paths near their place of work.
  // Quest givers and merchants remain in the same neighbourhood and can be followed.
  const wanderers = new Set(['rowan', 'elian', 'sera', 'garran', 'ivo', 'branna']);
  function timer(id) {
    let n = 0;
    for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return 3 + (n % 7);
  }
  function updateWander(g, e, dt) {
    if (!wanderers.has(e.npc) || !['village', 'inn'].includes(g.area) || g.navigation?.id === e.id)
      return;
    const a =
      e._ambient ||
      (e._ambient = { home: { x: e.x, y: e.y }, wait: timer(e.id || e.npc), turn: 0, path: [] });
    if (a.path.length) {
      g.followPath(e, a.path, dt, 0.7);
      if (!a.path.length) a.wait = 5 + timer(e.id + ':' + a.turn);
      return;
    }
    a.wait -= dt;
    if (a.wait > 0) return;
    a.turn++;
    const offsets = [
      [1.5, 0],
      [0, -1.5],
      [-1.5, 0],
      [0, 1.5],
      [0, 0]
    ];
    for (let i = 0; i < offsets.length; i++) {
      const [dx, dy] = offsets[(a.turn + i) % offsets.length],
        p = { x: a.home.x + dx, y: a.home.y + dy };
      if (near(e, p) < 0.3 || !C.canStand(g.map, p.x, p.y)) continue;
      const route = C.route(g.map, e, p);
      if (route.length) {
        a.path = route;
        return;
      }
    }
    a.wait = 6;
  }
  const tick = G.tick;
  G.tick = function (dt, input = {}) {
    if (this.paused || this.player.hp <= 0) return tick.call(this, dt, input);
    const before = new Map((this.npcs || []).map(e => [e, { x: e.x, y: e.y }])),
      area = this.area;
    const result = tick.call(this, dt, input);
    if (this.area !== area) return result;
    if (this.paused || this.player.hp <= 0) {
      for (const e of this.npcs || []) {
        e.prevX = e.x;
        e.prevY = e.y;
        e.moving = false;
      }
      return result;
    }
    for (const e of this.npcs || []) {
      const old = before.get(e);
      if (!old) {
        e.prevX = e.x;
        e.prevY = e.y;
        e.moving = false;
        continue;
      }
      e.prevX = old.x;
      e.prevY = old.y;
      updateWander(this, e, Math.min(dt, 0.05));
      e.moving = near(e, old) > 0.0001;
    }
    return result;
  };
  const reset = G.resetMotion;
  G.resetMotion = function () {
    reset.call(this);
    for (const e of this.npcs || []) {
      e.prevX = e.x;
      e.prevY = e.y;
      e.moving = false;
    }
  };
})();
