"use strict";
(() => {
  var _a, _b;
  const C = Cleric;
  if (!C.Renderer) return;
  if (!C.Stairway && typeof require === "function") require("./stairway.js");
  const R = C.Renderer.prototype, drawObject = R.object, oldLabelAnchor = R.labelAnchor;
  let source = typeof Image === "function" ? new Image() : null;
  let ready = false;
  if (source) {
    source.onload = () => {
      if (globalThis.__ios12 && globalThis.__ios12Shrink) source = globalThis.__ios12Shrink(source);
      ready = true;
    };
    if (!((_b = (_a = globalThis.ClericBoot) == null ? void 0 : _a.deferArt) == null ? void 0 : _b.call(_a, source, "assets/indoor-exits-v18.png"))) source.src = "assets/indoor-exits-v18.png";
  }
  const DOOR = { x: 1634, y: 54, w: 401, h: 610 };
  C.indoorExitStyle = function(g, e) {
    var _a2;
    if (e.type !== "exit" || g.area === "village" || g.area === "forest" || ((_a2 = g.map) == null ? void 0 : _a2.ubBiome))
      return null;
    if (g.area === "inn" && e.to === "village") return "door";
    if (g.area === "inn" && e.to === "pilgrim_room") return "upwood";
    return g.area === "inn" || g.area === "pilgrim_room" ? "wood" : "stone";
  };
  R.object = function(e) {
    var _a2, _b2;
    const spec = (_a2 = C.Stairway) == null ? void 0 : _a2.specFor(this.g, e);
    if (spec && C.Stairway.draw) {
      C.Stairway.draw(this.ctx, spec);
      return;
    }
    const style = C.indoorExitStyle(this.g, e);
    if (style !== "door" || !ready) return drawObject.call(this, e);
    const r = DOOR, width = 50, height = width * r.h / r.w, c = this.ctx;
    const paint = (k) => k.drawImage(source, r.x, r.y, r.w, r.h, -width / 2, -height + 4, width, height);
    const barred = e.requires && !this.g.flags[e.requires];
    if (barred && ((_b2 = C.noFilter) == null ? void 0 : _b2.call(C))) C.dimmed(c, "#24221c78", [-width / 2, -height + 4, width, height], paint);
    else {
      c.save();
      if (barred) c.filter = "saturate(.35) brightness(.7)";
      paint(c);
      c.restore();
    }
  };
  R.labelAnchor = function(e) {
    var _a2, _b2;
    const spec = (_a2 = C.Stairway) == null ? void 0 : _a2.specFor(this.g, e), style = C.indoorExitStyle(this.g, e);
    if (!spec && style !== "door") return oldLabelAnchor.call(this, e);
    const p = C.renderPosition(e, (_b2 = this.alpha) != null ? _b2 : 1);
    return this.screen(p.x, p.y, spec ? C.Stairway.labelHeight(spec) : 84);
  };
})();
