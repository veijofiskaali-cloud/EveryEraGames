'use strict';
// World-space scenery beyond the map rectangle. It has no grid cells or actors.
(() => {
  const C = Cleric;
  const palettes = {
    woodland: { earth: '#292e24', mist: '#79837a', canopy: '#444f42', species: ['spruce', 'oak', 'bare'] },
    meadow: { earth: '#32352a', mist: '#848c80', canopy: '#52594b', species: ['oak', 'pine', 'bare'] },
    blackwood: { earth: '#202921', mist: '#687a75', canopy: '#34433b', species: ['spruce', 'bare', 'pine'] },
    heath: { earth: '#35352b', mist: '#8b8b7c', canopy: '#555846', species: ['bare', 'pine'], sparse: true },
    frost: { earth: '#454e4c', mist: '#a4ada8', canopy: '#52625e', species: ['spruce', 'pine', 'bare'] },
    mere: { earth: '#2b3833', mist: '#87958c', canopy: '#4c5d54', species: ['alder', 'bare'], sparse: true, water: '#3e5a56' },
    salt: { earth: '#353d38', mist: '#92a39c', canopy: '#56645c', species: ['alder', 'bare'], sparse: true, water: '#425e5d' },
    ash: { earth: '#322e2b', mist: '#8d7e76', canopy: '#514841', species: ['bare', 'bare', 'pine'], sparse: true },
    city: { earth: '#363b33', mist: '#838980', canopy: '#525c4f', species: ['alder', 'oak', 'bare'] },
    pilgrim: { earth: '#36382c', mist: '#8e8d77', canopy: '#5e5e47', species: ['oak', 'bare', 'pine'] },
    garden: { earth: '#303a30', mist: '#86948a', canopy: '#4d5e51', species: ['oak', 'alder', 'bare'] },
    heartwood: { earth: '#322824', mist: '#86756d', canopy: '#574436', species: ['bare', 'oak', 'pine'] },
    hollows: { earth: '#262f36', mist: '#758c96', canopy: '#414f57', species: ['spruce', 'bare', 'alder'] }
  };
  C.backdropFor = m => {
    const profile = C.vegetationProfile?.(m);
    return profile ? palettes[profile] : null;
  };
  // Four disjoint strips cover the exterior of the map in any visible world rectangle.
  C.backdropStrips = function (m, b) {
    const lo = Math.max(0, b.x0), hi = Math.min(m.w, b.x1);
    return [
      [b.x0, b.y0, Math.min(0, b.x1), b.y1],
      [Math.max(m.w, b.x0), b.y0, b.x1, b.y1],
      [lo, b.y0, hi, Math.min(0, b.y1)],
      [lo, Math.max(m.h, b.y0), hi, b.y1]
    ].filter(([x0, y0, x1, y1]) => x0 < x1 && y0 < y1);
  };

  if (!C.Renderer) return;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const R = C.Renderer.prototype, M = C.PropMaterials, tiles = new Map(), W = 768, H = 416;
  function tile(profile, spec) {
    if (tiles.has(profile)) return tiles.get(profile);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d'), r = M.rng(41461);
    c.fillStyle = spec.earth;
    c.fillRect(0, 0, W, H);
    const wrap = (x, y, draw) => {
      for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H])
        if (x + dx > -150 && x + dx < W + 150 && y + dy > -150 && y + dy < H + 150)
          draw(x + dx, y + dy);
    };
    for (let i = 0; i < 98; i++) {
      const x = r() * W, y = r() * H, a = 12 + r() * 48, b = 3 + r() * 10;
      wrap(x, y, (px, py) => {

        M.oval(c, px, py, a, b, i % 3 ? spec.canopy + '75' : '#111a177a');
        if (spec.water && i % 3 === 0) {
          M.glowMist(c, px, py, a * 1.4, b * 1.7, spec.water);
          M.line(c, [[px - a * 0.62, py + 1], [px - a * 0.22, py], [px + a * 0.51, py + 1]],
            spec.mist + '50', 0.6);
        }
        if (i % 4 === 0)
          M.stone(c, [[px - 10, py], [px - 6, py - 7], [px + 3, py - 9], [px + 12, py - 3],
            [px + 7, py + 2], [px - 2, py + 4]], i, [spec.mist, spec.canopy, spec.earth]);
      });
    }
    const trees = [];
    for (let i = 0; i < (spec.sparse ? 75 : 136); i++) {
      const x = r() * W, y = r() * H, k = 0.32 + r() * 0.43, variant = i % 4;
      const kind = spec.species[i % spec.species.length];
      // Sort all wrapped trees together, including the copies across the edges.
      wrap(x, y, (px, py) => trees.push({ x: px, y: py, k, kind, variant }));
    }
    c.imageSmoothingEnabled = true;
    for (const { x, y, k, kind, variant } of trees.sort((a, b) => a.y - b.y)) {
      if (!C.treeSprite) break;
      const s = C.treeSprite(profile, kind, variant);
      M.shadow(c, x, y, s.h * k * 0.30, s.h * k * 0.09);
      c.drawImage(s.canvas, x - s.ax * k, y - s.ay * k, s.canvas.width * k, s.canvas.height * k);
    }
    for (let i = 0; i < 33; i++) {
      const x = r() * W, y = r() * H, rx = 22 + r() * 67, ry = 2 + r() * 8;
      wrap(x, y, (px, py) => M.glowMist(c, px, py, rx, ry, spec.mist));
    }
    tiles.set(profile, canvas);
    return canvas;
  }

  function drawOutdoor(r, spec) {
    const c = r.ctx, m = r.g.map;
    const origin = r.screen(0, 0);
    const points = [[-3, -3], [r.W + 3, -3], [-3, r.H + 3], [r.W + 3, r.H + 3]].map(([x, y]) => {
      const dx = (x - origin.x) / 32, dy = (y - origin.y) / 16;
      return [(dx + dy) / 2, (dy - dx) / 2];
    });
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const strips = C.backdropStrips(m, b);
    if (!strips.length) return;
    c.save();
    c.beginPath();
    for (const [x0, y0, x1, y1] of strips) {
      [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], i) => {
        const p = r.screen(x, y);
        if (i) c.lineTo(p.x, p.y);
        else c.moveTo(p.x, p.y);
      });
      c.closePath();
    }
    c.clip();
    const sheet = tile(C.vegetationProfile(m), spec);
    const left = Math.round(((origin.x % W) + W) % W) - W;
    const top = Math.round(((origin.y % H) + H) % H) - H;
    for (let y = top; y < r.H; y += H)
      for (let x = left; x < r.W; x += W) c.drawImage(sheet, x, y);
    c.restore();
    // Roots stay outside, while the crowns break the straight edge where the two
    // landscapes meet. Render them behind in-map props and characters.
    if (!C.treeSprite) return;
    const profile = C.vegetationProfile(m);
    const fringe = [];
    function border(axis, edge, side, from, to) {
      const cursor = axis === 'x' ? b : { x0: b.y0, x1: b.y1 };
      if (edge < cursor.x0 - 4 || edge > cursor.x1 + 4) return;
      for (let n = 2 * Math.floor(from / 2); n <= to; n += 2) {
        const rand = M.rng(n * 71 + edge * 61 + side * 111);
        const along = n + rand();
        const cross = edge + side * (0.25 + 0.8 * rand());
        const pos = axis === 'x' ? r.screen(cross, along) : r.screen(along, cross);
        const kind = spec.species[Math.floor(rand() * spec.species.length)];
        fringe.push({ ...pos, kind, v: Math.floor(rand() * 4), size: 0.33 + rand() * 0.39 });
      }
    }
    const x0 = Math.max(0, b.x0 - 3), x1 = Math.min(m.w, b.x1 + 3);
    const y0 = Math.max(0, b.y0 - 3), y1 = Math.min(m.h, b.y1 + 3);
    border('x', 0, -1, y0, y1);
    border('x', m.w, 1, y0, y1);
    border('y', 0, -1, x0, x1);
    border('y', m.h, 1, x0, x1);
    c.save();
    c.imageSmoothingEnabled = true;
    for (const { x, y, kind, v, size } of fringe.sort((a, b) => a.y - b.y)) {
      const s = C.treeSprite(profile, kind, v);
      c.drawImage(s.canvas, x - s.ax * size, y - s.ay * size, s.canvas.width * size, s.canvas.height * size);
    }
    c.restore();
  }

  let vault;
  function drawVault(r) {
    if (!vault) {
      vault = document.createElement('canvas');
      vault.width = 256;
      vault.height = 192;
      const c = vault.getContext('2d'), rand = M.rng(233);
      c.fillStyle = '#242622';
      c.fillRect(0, 0, 256, 192);
      for (let y = -1; y <= 8; y++) for (let x = -1; x <= 8; x++) {
        const a = x * 32 + (y % 2) * 16, b = y * 24;
        const light = rand() > 0.6;
        M.stone(c, [[a + 1, b + 1], [a + 29, b], [a + 31, b + 21], [a + 3, b + 23]],
          x * 31 + y, light ? ['#373b35', '#2c302a', '#242724'] : ['#30342e', '#282c26', '#202420']);
      }
    }
    const c = r.ctx, origin = r.screen(0, 0);
    const left = Math.floor(origin.x % 256) - 256, top = Math.floor(origin.y % 192) - 192;
    for (let y = top; y < r.H; y += 192)
      for (let x = left; x < r.W; x += 256) c.drawImage(vault, x, y);
    const mist = M.gradient(c, 0, 0, 0, r.H, '#111511e0', '#13171355', '#0b0c0adb');
    c.fillStyle = mist;
    c.fillRect(0, 0, r.W, r.H);
  }

  const floor = R.drawFloor;
  R.drawFloor = function () {
    const spec = C.backdropFor(this.g.map);
    if (!spec && C.dungeonStyle?.(this.g.map)) drawVault(this);
    floor.call(this);
    if (spec) drawOutdoor(this, spec);
  };
})();
