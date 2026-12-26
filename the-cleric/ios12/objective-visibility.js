"use strict";
(() => {
  var _a;
  const C = Cleric, R = (_a = C.Renderer) == null ? void 0 : _a.prototype;
  if (!R) return;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function resolveTarget(r, alpha) {
    var _a2, _b, _c;
    const g = r.g, t = (_a2 = g == null ? void 0 : g.objective) == null ? void 0 : _a2.call(g);
    if (!t || t.type !== "npc" || !((_b = g.npcs) == null ? void 0 : _b.includes(t)) || !g.player || distance(t, g.player) > 10)
      return null;
    return C.renderPosition ? C.renderPosition(t, (_c = alpha != null ? alpha : r.alpha) != null ? _c : 1) : t;
  }
  function targetFor(r) {
    return r._visibilityFrame ? r._visibilityTarget : resolveTarget(r);
  }
  function buildingCovers(r, e, p) {
    if (!p || !Number.isFinite(e.w) || !Number.isFinite(e.h)) return false;
    const width = (e.w + e.h) * 31, center = (e.w - e.h) * 16, front = (e.w + e.h) * 16 - 10, q = r.project(p.x - e.x, p.y - e.y);
    return p.x + p.y < e.x + e.y + (e.w + e.h) * 0.5 && Math.abs(q.x - center) < width * 0.5 + 12 && q.y > front - width * 1.07 - 12 && q.y < front + 12;
  }
  const building = R.building;
  R.building = function(e) {
    var _a2;
    const t = targetFor(this), p = (_a2 = this.g) == null ? void 0 : _a2.player;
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
  R.prop = function(e) {
    var _a2;
    const t = e.type === "tree" && targetFor(this), p = (_a2 = this.g) == null ? void 0 : _a2.player;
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
    R.render = function(alpha, ...args) {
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
