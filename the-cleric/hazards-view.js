'use strict';
// Drawing for environmental hazards (hazards.js): ice sheets and thin ice, sinking
// bog pools and loose mine ceilings with their falling rock. Shapes are traced in
// world space and projected, so what is drawn is exactly the ground that acts.
(() => {
  const C = Cleric;
  if (!C.Renderer) return;
  const R = C.Renderer.prototype;
  const wob = (z, a) =>
    1 +
    Math.sin(a * 3 + z.x) * 0.08 +
    Math.sin(a * 5 + z.y * 1.7) * 0.06 +
    Math.sin(a * 2 + z.r) * 0.05;
  function outline(r, z, scale = 1, n = 28) {
    const c = r.ctx;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        k = z.r * scale * Math.min(1, wob(z, a)),
        s = r.screen(z.x + Math.cos(a) * k, z.y + Math.sin(a) * k);
      i ? c.lineTo(s.x, s.y) : c.moveTo(s.x, s.y);
    }
    c.closePath();
  }
  const surfaces = new WeakMap();
  function surface(r, z, kind) {
    // The projected raster follows the same irregular footprint as the old
    // outline. Its soft bank extends over the land at the wet edge.
    let cached = surfaces.get(z);
    if (!cached) surfaces.set(z, (cached = new Map()));
    let sprite = cached.get(kind);
    if (!sprite) {
      const step = 2, pad = z.r + 0.8;
      const ax = Math.ceil(pad * 32 * Math.SQRT2 / step), ay = Math.ceil(pad * 16 * Math.SQRT2 / step);
      const sectors = 128, angleScale = sectors / (Math.PI * 2);
      const edge = Float32Array.from({ length: sectors }, (_, i) =>
        z.r * Math.min(1, wob(z, i / angleScale - Math.PI))
      );
      const sheet = document.createElement('canvas');
      sheet.width = ax * 2;
      sheet.height = ay * 2;
      const c = sheet.getContext('2d'), im = c.createImageData(sheet.width, sheet.height);
      for (let py = 0; py < sheet.height; py++)
        for (let px = 0; px < sheet.width; px++) {
          const a = (px - ax) * step / 32, b = (py - ay) * step / 16;
          const x = (a + b) / 2, y = (b - a) / 2;
          const angle = Math.atan2(y, x) * angleScale + sectors * 0.5;
          const sector = Math.floor(angle);
          const radius = edge[sector % sectors] +
            (edge[(sector + 1) % sectors] - edge[sector % sectors]) * (angle - sector);
          const depth = radius - Math.hypot(x, y);
          if (depth < -0.78) continue;
          const color = C.hazardWaterColor(kind, depth, z.x + x, z.y + y);
          const i = (py * sheet.width + px) * 4;
          im.data[i] = color[0];
          im.data[i + 1] = color[1];
          im.data[i + 2] = color[2];
          im.data[i + 3] = color[3];
        }
      c.putImageData(im, 0, 0);
      sprite = { sheet, x: ax * step, y: ay * step };
      cached.set(kind, sprite);
    }
    const o = r.screen(z.x, z.y);
    r.ctx.save();
    r.ctx.imageSmoothingEnabled = true;
    r.ctx.drawImage(sprite.sheet, o.x - sprite.x, o.y - sprite.y, sprite.x * 2, sprite.y * 2);
    r.ctx.restore();
  }
  function ice(r, z) {
    const c = r.ctx,
      g = r.g,
      t = C.HAZARD_TUNING.ice,
      since = g.time - z.brokenAt,
      broken = z.kind === 'thin' && since < t.refreeze;
    surface(r, z, broken ? 'broken' : 'ice');
    c.save();
    const o = r.screen(z.x, z.y);
    if (broken) {
      // Floating shards; the hole skins over as it refreezes.
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + z.x,
          d = (0.25 + ((i * 37) % 10) / 16) * z.r,
          s = r.screen(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d),
          bob = Math.sin(g.time * 2 + i) * 1.5;
        c.fillStyle = 'rgba(214,236,246,0.75)';
        c.beginPath();
        c.moveTo(s.x - 6, s.y + bob);
        c.lineTo(s.x + 1, s.y - 3 + bob);
        c.lineTo(s.x + 7, s.y + 1 + bob);
        c.lineTo(s.x - 1, s.y + 3 + bob);
        c.closePath();
        c.fill();
      }
      const skin = Math.max(0, (since - t.refreeze * 0.6) / (t.refreeze * 0.4));
      if (skin > 0) {
        outline(r, z, 0.98);
        c.fillStyle = 'rgba(168,208,226,' + skin * 0.4 + ')';
        c.fill();
      }
    } else {
      if (z.kind === 'thin') {
        // Cracks that spread and brighten as the ice takes weight.
        const strain = Math.min(1, z.load / t.breakTime),
          shake = strain > 0.5 ? (Math.random() - 0.5) * strain * 2 : 0;
        c.strokeStyle = strain
          ? 'rgba(255,255,255,' + (0.55 + strain * 0.45) + ')'
          : 'rgba(40,70,86,0.7)';
        c.lineWidth = 1.3 + strain;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + z.x,
            reach = z.r * (0.55 + 0.4 * strain);
          c.beginPath();
          c.moveTo(o.x + shake, o.y);
          let px = z.x,
            py = z.y;
          for (let k = 1; k <= 3; k++) {
            const b = a + Math.sin(i * 7 + k * 3) * 0.4;
            px = z.x + Math.cos(b) * reach * (k / 3);
            py = z.y + Math.sin(b) * reach * (k / 3);
            const s = r.screen(px, py);
            c.lineTo(s.x + shake, s.y);
          }
          c.stroke();
        }
      }
    }
    c.restore();
  }
  function bog(r, z) {
    const c = r.ctx,
      g = r.g;
    surface(r, z, 'bog');
    if (g.settings?.quality === 'low') return;
    c.save();
    // Slow bubbles rising and bursting.
    for (let i = 0; i < 3; i++) {
      const phase = (g.time * 0.45 + i * 0.37 + z.x * 0.13) % 1,
        a = i * 2.1 + Math.floor(g.time * 0.45 + i * 0.37) * 1.3,
        d = z.r * (0.2 + ((i * 29) % 10) / 16),
        s = r.screen(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d),
        size = 1.5 + phase * 4;
      c.strokeStyle = 'rgba(150,152,104,' + (1 - phase) * 0.8 + ')';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(s.x, s.y, size, size * 0.55, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }
  function rocks(r, z) {
    const c = r.ctx,
      g = r.g,
      warn = z.fallAt ? 1 - (z.fallAt - g.time) / C.HAZARD_TUNING.rocks.warning : 0,
      fresh = Math.max(0, 1 - (g.time - z.landedAt) / 4);
    c.save();
    // A scatter of old rubble marks the spot; a shadow gathers before the fall.
    outline(r, z, 0.95);
    c.fillStyle = 'rgba(8,7,6,' + (0.16 + warn * 0.45) + ')';
    c.fill();
    if (warn > 0) {
      c.strokeStyle = 'rgba(214,170,110,' + (0.4 + 0.5 * Math.abs(Math.sin(g.time * 14))) + ')';
      c.lineWidth = 1.5;
      c.stroke();
    }
    const n = 9 + Math.round(fresh * 8);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39 + z.x,
        d = z.r * 0.85 * Math.sqrt(((i * 53) % 17) / 17),
        s = r.screen(z.x + Math.cos(a) * d, z.y + Math.sin(a) * d),
        size = (i < 9 ? 2 + (i % 3) : 4 + (i % 4) * 1.6) * (i < 9 ? 1 : 0.6 + fresh * 0.4);
      c.fillStyle = i % 2 ? '#5b5246' : '#6f6556';
      c.beginPath();
      c.moveTo(s.x - size, s.y);
      c.lineTo(s.x - size * 0.4, s.y - size * 0.8);
      c.lineTo(s.x + size, s.y - size * 0.3);
      c.lineTo(s.x + size * 0.6, s.y + size * 0.4);
      c.closePath();
      c.fill();
    }
    // Dust trickling from the beams overhead.
    const o = r.screen(z.x, z.y),
      motes = 4 + Math.round(warn * 14);
    for (let i = 0; i < motes; i++) {
      const fall = (g.time * (0.6 + warn * 1.8) + i * 0.29) % 1,
        dx = Math.sin(i * 12.9 + z.y) * z.r * 18;
      c.fillStyle = 'rgba(200,184,150,' + (0.25 + warn * 0.5) * (1 - fall) + ')';
      c.fillRect(o.x + dx, o.y - 130 + fall * 125, 1.6, 1.6 + warn * 3);
    }
    c.restore();
  }

  const drawFloor = R.drawFloor;
  R.drawFloor = function (...args) {
    const out = drawFloor.apply(this, args),
      g = this.g,
      p = g?.player;
    if (!g?.envHazards?.length) return out;
    for (const z of g.envHazards) {
      if (Math.hypot(z.x - p.x, z.y - p.y) > 13 + z.r) continue;
      if (z.kind === 'ice' || z.kind === 'thin') ice(this, z);
      else if (z.kind === 'bog') bog(this, z);
      else if (z.kind === 'rocks') rocks(this, z);
    }
    return out;
  };

  // Falling rock, drawn over the actors in the last moments before it lands.
  const effect = R.effect;
  R.effect = function (f) {
    if (f.type === 'rockdust') {
      // A cloud of grit thrown up where the rock landed.
      const c = this.ctx,
        k = 1 - f.life / f.total;
      c.save();
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          d = f.r * (0.3 + k * 0.9),
          s = this.screen(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d),
          rad = 10 + k * 18;
        c.fillStyle = 'rgba(176,160,128,' + (1 - k) * 0.35 + ')';
        c.beginPath();
        c.ellipse(s.x, s.y - 8 - k * 14, rad, rad * 0.6, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      return;
    }
    if (f.type !== 'rockfall') return effect.call(this, f);
    const c = this.ctx,
      left = f.life,
      drop = Math.max(0, Math.min(1, 1 - left / 0.4));
    if (drop <= 0) return;
    c.save();
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39 + f.x,
        d = f.r * 0.7 * Math.sqrt(((i * 53) % 17) / 17),
        s = this.screen(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d),
        h = (1 - drop) * (150 + i * 14),
        size = 9 + (i % 3) * 3.5;
      c.fillStyle = i % 2 ? '#8a7d68' : '#a39479';
      c.strokeStyle = '#2b2620';
      c.lineWidth = 1.5;
      // A streak of dust behind each falling stone.
      c.fillStyle = 'rgba(200,184,150,0.25)';
      c.fillRect(s.x - size * 0.4, s.y - h - 60, size * 0.8, 60);
      c.fillStyle = i % 2 ? '#8a7d68' : '#a39479';
      c.beginPath();
      c.moveTo(s.x - size, s.y - h);
      c.lineTo(s.x - size * 0.3, s.y - h - size);
      c.lineTo(s.x + size, s.y - h - size * 0.4);
      c.lineTo(s.x + size * 0.5, s.y - h + size * 0.5);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  };

  // Mud closes over the paladin's boots while they sink.
  const actor = R.actor;
  R.actor = function (e) {
    const out = actor.call(this, e);
    if (e.type === 'player' && e.sink > 0.02) {
      const c = this.ctx,
        k = e.sink,
        t = this.g.time,
        top = 1 - k * 16,
        w = 13 + k * 4;
      c.save();
      // The mud the legs have gone into, with a wet collar where it grips.
      c.fillStyle = '#5b4d2c';
      c.beginPath();
      c.ellipse(0, 2, w + 3, 6 + k * 2, 0, 0, Math.PI);
      c.lineTo(-w, top);
      c.ellipse(0, top, w, 4 + k * 2, 0, Math.PI, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(176,160,108,0.85)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(0, top, w, 4 + k * 2, 0, 0, Math.PI * 2);
      c.stroke();
      // Ripples spreading from the struggle.
      for (let i = 0; i < 2; i++) {
        const ph = (t * 0.8 + i * 0.5) % 1;
        c.strokeStyle = 'rgba(170,160,110,' + (1 - ph) * 0.6 + ')';
        c.beginPath();
        c.ellipse(0, 2, w + 4 + ph * 18, 6 + ph * 8, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    } else if (e.type === 'player' && e.chill > 0) {
      const c = this.ctx,
        t = this.g.time;
      c.save();
      c.fillStyle = 'rgba(214,238,250,' + Math.min(0.8, e.chill / 2) + ')';
      for (let i = 0; i < 6; i++)
        c.fillRect(Math.sin(t * 2 + i * 2.1) * 12, -10 - ((t * 20 + i * 9) % 40), 1.6, 1.6);
      c.restore();
    }
    return out;
  };
})();
