'use strict';
(() => {
  const C = Cleric,
    R = C.Renderer.prototype,
    clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const noise = (a, b, s = 0) => {
    const n = Math.sin(a * 127.1 + b * 311.7 + s * 74.3) * 43758.5453;
    return n - Math.floor(n);
  };
  const project = (x, y, z = 0) => [(x - y) * 32, (x + y) * 16 - z];
  const polygon = (c, p, fill, stroke) => {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.stroke();
    }
  };
  const segment = (axis, a, b) => ({
    axis,
    a: axis === 'x' ? [a, 0] : [0, a],
    b: axis === 'x' ? [b, 0] : [0, b]
  });
  function geometry(e) {
    const axis = ['x', 'y', 'corner'].includes(e.axis) ? e.axis : 'x',
      height = clamp(Number(e.height) || 64, 40, 90),
      length = clamp(Number(e.length) || 1, 0.5, 1),
      corner = ['nw', 'ne', 'sw', 'se'].includes(e.corner) ? e.corner : 'nw',
      variant = Math.floor(noise(e.x || 0, e.y || 0, 41) * 8);
    let segments;
    if (axis === 'corner') {
      const sx = corner.endsWith('w') ? 1 : -1,
        sy = corner.startsWith('n') ? 1 : -1;
      segments = [
        segment('x', Math.min(0, sx * 0.5), Math.max(0, sx * 0.5)),
        segment('y', Math.min(0, sy * 0.5), Math.max(0, sy * 0.5))
      ];
    } else segments = [segment(axis, -length / 2, length / 2)];
    const posts = [];
    for (const s of segments) {
      const dx = s.b[0] - s.a[0],
        dy = s.b[1] - s.a[1],
        n = Math.max(2, Math.round(Math.hypot(dx, dy) * 4));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          x = s.a[0] + dx * t,
          y = s.a[1] + dy * t;
        posts.push({
          x,
          y,
          ground: project(x, y),
          height: height + (noise(i, variant, axis === 'x' ? 2 : 3) - 0.5) * 7,
          radius: e.gatePost ? 0.145 : 0.13
        });
      }
    }
    if (axis === 'corner')
      posts.push({ x: 0, y: 0, ground: [0, 0], height: height + 3, radius: 0.16 });
    posts.sort((a, b) => a.x + a.y - b.x - b.y);
    return {
      axis,
      corner,
      height,
      length,
      variant,
      gatePost: !!e.gatePost,
      segments,
      posts,
      origin: [48, 112],
      bounds: { left: -32, right: 32, top: -112, bottom: 14 }
    };
  }
  // Only a front section whose projected wood overlaps a visible actor is cut away.
  // Distance alone never makes a wall at the side of the screen transparent.
  function occlusionAlpha(e, actors) {
    const height = clamp(Number(e.height) || 64, 40, 90);
    let alpha = 1;
    for (const actor of actors || []) {
      if (!actor || (actor.hp !== undefined && actor.hp <= 0)) continue;
      const dx = e.x - actor.x,
        dy = e.y - actor.y,
        depth = (dx + dy) * 16,
        sx = (dx - dy) * 32;
      if (depth <= 2 || Math.hypot(dx, dy) > 4.8 || Math.abs(sx) > 37 || depth - height > -12)
        continue;
      const lateral = clamp((37 - Math.abs(sx)) / 13, 0, 1),
        vertical = clamp((height - depth - 12) / 12, 0, 1);
      alpha = Math.min(alpha, 1 - 0.72 * lateral * vertical);
    }
    return alpha;
  }
  C.VILLAGE_ART = { revision: 1, geometry, occlusionAlpha, cacheLimit: 48 };
  // Weathered timber sections (formerly palisade-polish.js), drawn once per shape and cached.
  const hash = (a, b, s = 0) => {
    const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.3) * 43758.5453;
    return t - Math.floor(t);
  };
  function shape(c, points, fill, outline) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = 0.65;
      c.stroke();
    }
  }
  function timber(c, p, i, g) {
    const [x, y] = p.ground,
      h = p.height,
      r = p.radius * 44.8,
      v = g.variant,
      tip = y - h - 5 - hash(i, v, 2) * 5,
      head = y - h + 5,
      base = y + 0.8;
    const palette = [
      ['#4a3524', '#6b5338', '#1d1510'],
      ['#4f3a27', '#685039', '#211811'],
      ['#443222', '#61503b', '#181511'],
      ['#563d29', '#6e5235', '#271b14']
    ][Math.floor(hash(i, v, 3) * 4)];
    M.ao(c, x + 1, base, r + 5, 4.7);
    // A small visual lean around the original footing keeps the collision line.
    const lean = (hash(i, v, 17) - 0.5) * 0.056;
    c.save();
    c.transform(1, 0, lean, 1, -base * lean, 0);
    shape(
      c,
      [
        [x - r, base],
        [x - r, head + 3],
        [x - r * 0.27, tip],
        [x + r * 0.7, head - 2],
        [x + r, head + 5],
        [x + r, base],
        [x, base + 2]
      ],
      palette[0],
      '#0a0705'
    );
    shape(
      c,
      [
        [x - r, head + 3],
        [x - r * 0.27, tip],
        [x + r * 0.7, head - 2],
        [x + r, head + 5],
        [x, head + 2]
      ],
      palette[1],
      '#211811'
    );
    shape(
      c,
      [
        [x + r * 0.35, head + 5],
        [x + r, head + 5],
        [x + r, base],
        [x + r * 0.22, base + 1]
      ],
      palette[2]
    );
    M.weather(c, [[x - r, base], [x - r, head + 4], [x + r, head + 6], [x + r, base]],
      i * 519 + v, 'timber');
    M.rim(c, [[x - r + 0.4, head + 2.6], [x - r * 0.27, tip + 0.5], [x + r * 0.38, head]]);
    for (const t of [0.22, 0.44, 0.65])
      M.line(c, [[x - r * t, head + 1], [x - r * t * 0.6, head - 1], [x - r * t * 0.43, tip + 3]],
        '#291e17a0', 0.62);
    // Fine vertical streaks follow the wood, never moving across the silhouette.
    for (let j = 0; j < 12; j++) {
      const px = x - r * 0.82 + hash(i, j, v + 9) * r * 1.5,
        py = head + 8 + hash(j, i, v + 12) * Math.max(1, h - 20),
        len = 3 + hash(j, v, i + 21) * 17;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + (hash(i, j, 23) - 0.5) * 1.1, Math.min(base - 3, py + len));
      c.strokeStyle = j % 3 ? '#201f1a88' : '#86664675';
      c.lineWidth = j % 4 === 0 ? 1 : 0.5;
      c.stroke();
    }
    for (let j = 0; j < 22; j++) {
      const px = x - r * 0.8 + hash(j, i, v + 31) * r * 1.45,
        py = head + 8 + hash(i, j, v + 32) * Math.max(1, h - 13);
      c.fillStyle = j % 3 ? '#1e251d70' : '#71604760';
      c.fillRect(px, py, j % 5 === 0 ? 1.2 : 0.7, j % 4 === 0 ? 2 : 1);
    }
    if (hash(i, v, 40) > 0.42) {
      let ky = head + 14 + hash(v, i, 41) * (h - 26);
      c.strokeStyle = '#26281fbd';
      c.lineWidth = 0.9;
      c.beginPath();
      c.ellipse(x - r * 0.12, ky, r * 0.28, 2.4, 0, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#221f19';
      c.fillRect(x - r * 0.12 - 0.5, ky - 0.5, 1, 1);
    }
    c.beginPath();
    c.moveTo(x - r + 0.6, head + 2.5);
    c.lineTo(x - r * 0.27, tip + 0.7);
    c.lineTo(x + r * 0.42, head + 0.5);
    c.strokeStyle = '#6b5338bb';
    c.lineWidth = 0.7;
    c.stroke();
    for (let j = 0; j < 12; j++) {
      const px = x + (hash(j, i, 19 + v) - 0.5) * r * 1.65,
        py = base - hash(i, j, 57 + v) * 10;
      c.fillStyle = j % 3 ? '#2f3a24bd' : '#46552fb0';
      c.fillRect(px, py, 0.8 + hash(i, j, 71), 0.6);
    }
    c.restore();
  }
  function sill(c, s, g) {
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5,
        x = s.a[0] + (s.b[0] - s.a[0]) * t,
        y = s.a[1] + (s.b[1] - s.a[1]) * t,
        [px, py] = project(x, y),
        w = 3 + hash(i, g.variant, 51) * 2.4,
        h = 3 + hash(i, g.variant, 52) * 2;
      shape(
        c,
        [
          [px - w, py],
          [px - w * 0.6, py - h],
          [px + w * 0.4, py - h - 1],
          [px + w, py - 1],
          [px + w * 0.45, py + 2],
          [px - w * 0.4, py + 2]
        ],
        i % 2 ? '#343b34' : '#4c5449',
        '#292e25'
      );
      c.fillStyle = '#7d7f7880';
      c.fillRect(px - w * 0.4, py - h, 2, 1);
    }
  }
  function crosspiece(c, s, g) {
    const a = s.a,
      b = s.b;
    for (const z of [19, Math.min(44, g.height * 0.68)]) {
      const p = [
        project(a[0], a[1], z + 4),
        project(b[0], b[1], z + 4),
        project(b[0], b[1], z),
        project(a[0], a[1], z)
      ];
      shape(c, p, '#2c2017', '#0a0705');
      M.weather(c, p, z * 101 + g.variant, 'timber');
      c.beginPath();
      c.moveTo(p[0][0], p[0][1] + 0.5);
      c.lineTo(p[1][0], p[1][1] + 0.5);
      c.strokeStyle = '#6b5338a8';
      c.lineWidth = 0.8;
      c.stroke();
      for (const t of [0.12, 0.37, 0.62, 0.87]) {
        const [x, y] = project(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + 2);
        c.fillStyle = '#615342';
        c.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
        c.fillStyle = '#1c211a';
        c.fillRect(x - 0.25, y - 0.2, 0.5, 0.5);
      }
    }
  }
  function renderSection(g) {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 128;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.translate(...g.origin);
    for (const s of g.segments) sill(c, s, g);
    g.posts.forEach((p, i) => timber(c, p, i, g));
    for (const s of g.segments) crosspiece(c, s, g);
    return canvas;
  }
  function sprite(r, geo) {
    if (!r.villageArtCache) r.villageArtCache = new Map();
    const key = [
      geo.axis,
      geo.axis === 'corner' ? geo.corner : '',
      geo.height,
      geo.length,
      geo.variant,
      geo.gatePost ? 1 : 0
    ].join(':');
    let canvas = r.villageArtCache.get(key);
    if (canvas) {
      r.villageArtCache.delete(key);
      r.villageArtCache.set(key, canvas);
      return canvas;
    }
    canvas = renderSection(geo);
    r.villageArtCache.set(key, canvas);
    while (r.villageArtCache.size > C.VILLAGE_ART.cacheLimit) {
      const k = r.villageArtCache.keys().next().value,
        c = r.villageArtCache.get(k);
      r.villageArtCache.delete(k);
      c.width = 1;
      c.height = 1;
    }
    return canvas;
  }
  const oldProp = R.prop;
  R.prop = function (e) {
    if (e.type !== 'palisade') {
      oldProp.call(this, e);
      return;
    }
    const geo = geometry(e),
      c = this.ctx,
      g = this.g,
      actors = [g.player, ...(g.npcs || []), ...(g.enemies || []).filter(a => a.active && a.hp > 0)]
        .filter(a => a === g.player || !this.isEntityVisible || this.isEntityVisible(a))
        .map(a => (C.renderPosition ? C.renderPosition(a, this.alpha ?? 1) : a));
    c.save();
    const alpha = occlusionAlpha(e, actors);
    c.globalAlpha *= alpha;
    c.drawImage(sprite(this, geo), -geo.origin[0], -geo.origin[1]);
    c.restore();
  };
  const oldDispose = R.disposeTerrain;
  R.disposeTerrain = function () {
    if (this.villageArtCache)
      for (const canvas of this.villageArtCache.values()) {
        canvas.width = 1;
        canvas.height = 1;
      }
    this.villageArtCache = null;
    oldDispose?.call(this);
  };
})();
