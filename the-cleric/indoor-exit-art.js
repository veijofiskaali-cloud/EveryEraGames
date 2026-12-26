'use strict';
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  if (!C.Stairway && typeof require === 'function') require('./stairway.js');
  const R = C.Renderer.prototype,
    drawObject = R.object,
    oldLabelAnchor = R.labelAnchor;
  let source = typeof Image === 'function' ? new Image() : null;
  let ready = false;
  if (source) {
    source.onload = () => {
      if (globalThis.__ios12 && globalThis.__ios12Shrink) source = globalThis.__ios12Shrink(source);
      ready = true;
    };
    if (!globalThis.ClericBoot?.deferArt?.(source, 'assets/indoor-exits-v18.png')) source.src = 'assets/indoor-exits-v18.png';
  }
  // The inn's street door keeps its painted timber door from the atlas.
  const DOOR = { x: 1634, y: 54, w: 401, h: 610 };
  // The inn's outside exit is a door; every other indoor or underground exit is a
  // stone stairway (stairway.js): up to the pilgrim's room and the floors above,
  // down to the floors below. Outdoor roads and Bellhollow's doorways keep their art.
  C.indoorExitStyle = function (g, e) {
    if (e.type !== 'exit' || g.area === 'village' || g.area === 'forest' || g.map?.ubBiome)
      return null;
    if (g.area === 'inn' && e.to === 'village') return 'door';
    if (g.area === 'inn' && e.to === 'pilgrim_room') return 'upwood';
    return g.area === 'inn' || g.area === 'pilgrim_room' ? 'wood' : 'stone';
  };
  R.object = function (e) {
    const spec = C.Stairway?.specFor(this.g, e);
    if (spec && C.Stairway.draw) {
      C.Stairway.draw(this.ctx, spec);
      return;
    }
    const style = C.indoorExitStyle(this.g, e);
    if (style !== 'door' || !ready) return drawObject.call(this, e);
    const r = DOOR,
      width = 50,
      height = (width * r.h) / r.w,
      c = this.ctx;
    const paint = k => k.drawImage(source, r.x, r.y, r.w, r.h, -width / 2, -height + 4, width, height);
    const barred = e.requires && !this.g.flags[e.requires];
    if (barred && C.noFilter?.()) C.dimmed(c, '#24221c78', [-width / 2, -height + 4, width, height], paint);
    else {
      c.save();
      if (barred) c.filter = 'saturate(.35) brightness(.7)';
      paint(c);
      c.restore();
    }
  };
  R.labelAnchor = function (e) {
    const spec = C.Stairway?.specFor(this.g, e),
      style = C.indoorExitStyle(this.g, e);
    if (!spec && style !== 'door') return oldLabelAnchor.call(this, e);
    const p = C.renderPosition(e, this.alpha ?? 1);
    return this.screen(p.x, p.y, spec ? C.Stairway.labelHeight(spec) : 84);
  };
})();
