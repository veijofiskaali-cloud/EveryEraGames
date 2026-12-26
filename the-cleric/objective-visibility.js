'use strict';
// Make a nearby, tracked person visible when scenery is drawn over them.
// The normal player-based fade in the existing renderer remains authoritative.
(() => {
  const C = Cleric,
    R = C.Renderer?.prototype;
  if (!R) return;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function resolveTarget(r, alpha) {
    const g = r.g,
      t = g?.objective?.();
    if (!t || t.type !== 'npc' || !g.npcs?.includes(t) || !g.player || distance(t, g.player) > 10)
      return null;
    return C.renderPosition ? C.renderPosition(t, alpha ?? r.alpha ?? 1) : t;
  }
  function targetFor(r) {
    return r._visibilityFrame ? r._visibilityTarget : resolveTarget(r);
  }
  function buildingCovers(r, e, p) {
    if (!p || !Number.isFinite(e.w) || !Number.isFinite(e.h)) return false;
    const width = (e.w + e.h) * 31,
      center = (e.w - e.h) * 16,
      front = (e.w + e.h) * 16 - 10,
      q = r.project(p.x - e.x, p.y - e.y);
    return (
      p.x + p.y < e.x + e.y + (e.w + e.h) * 0.5 &&
      Math.abs(q.x - center) < width * 0.5 + 12 &&
      q.y > front - width * 1.07 - 12 &&
      q.y < front + 12
    );
  }
  const building = R.building;
  R.building = function (e) {
    const t = targetFor(this),
      p = this.g?.player;
    if (!t || !buildingCovers(this, e, t) || buildingCovers(this, e, p))
      return building.call(this, e);
    const c = this.ctx;
    c.save();
    c.globalAlpha *= 0.38;
    try {
      return building.call(this, e);
    } finally {
      c.restore();
    }
  };
  const prop = R.prop;
  R.prop = function (e) {
    const t = e.type === 'tree' && targetFor(this),
      p = this.g?.player;
    if (!t || !p || distance(e, p) < 2.1) return prop.call(this, e);
    const q = this.project(t.x - e.x, t.y - e.y);
    if (t.x + t.y >= e.x + e.y || Math.abs(q.x) > 35 || q.y > 5 || q.y < -135)
      return prop.call(this, e);
    const c = this.ctx;
    c.save();
    c.globalAlpha *= 0.45;
    try {
      return prop.call(this, e);
    } finally {
      c.restore();
    }
  };
  const render = R.render;
  if (render)
    R.render = function (alpha, ...args) {
      this._visibilityFrame = true;
      this._visibilityTarget = resolveTarget(this, alpha);
      try {
        return render.call(this, alpha, ...args);
      } finally {
        this._visibilityFrame = false;
        this._visibilityTarget = null;
      }
    };
})();
