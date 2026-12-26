'use strict';
// v0.24 dungeon art overhaul: paints what dungeon-dressing.js lays out, plus the
// stairwells and altars of every furnished floor.
//
//  - pieces and small things: each kind (pillar, sarcophagus, ossuary rack, brazier,
//    candelabrum, rubble, fallen drum, pew, lectern, bookcase, barrel, crates, sacks,
//    weapon rack, armour stand, millstone, timber post, ore cart, pool kerb, bones,
//    skull, stones, candles, straw, cobweb) is painted once per style and variant on
//    an offscreen canvas in the game's isometric projection and drawn from the cache;
//    only flames move. Tall pieces in front of the player fade so nobody is hidden.
//  - lights: braziers, candelabra, candles and stairwell lamps add a warm, flickering
//    pool and halo (a cached gradient, screen-blended) before the renderer's own
//    vignette and brightness, so the darkness stays the darkness it was.
//  - the floor's marks (ledger slabs, drains, puddles, stains, moss, straw, grit,
//    scorch) are painted into each floor chunk once, when the chunk arrives.
//  - Graphics quality: Low draws tier 0 (every blocking piece, the bigger lights) and
//    the main floor marks; Medium adds tier 1; High draws everything. Low lights do not
//    flicker.
//  - stairwells: the painted stair (indoor-exit-art.js's atlas) larger, inside a
//    carved stone surround with newel posts and lamps; a broken altar is a stepped
//    dais, a split mensa with its slab fallen, a torn altar cloth, candle stubs and a
//    cracked retable that still holds the god's sign.
(() => {
  const C = globalThis.Cleric;
  if (!C?.Renderer) return;
  const R = C.Renderer.prototype,
    SPEC = C.DUNGEON_DRESSING;
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;
  const hasCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const noise = (x, y, s = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453123;
    return n - Math.floor(n);
  };
  const rgba = (c, d = 0, a = 1) =>
    'rgba(' + c.map(v => clamp(Math.round(v + d), 0, 255)).join(',') + ',' + a + ')';
  const P = (x, y, z = 0) => [(x - y) * 32, (x + y) * 16 - z];
  function poly(c, pts, fill, stroke, width = 1) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  const lin = (c, x0, y0, x1, y1, stops, fallback) => {
    const g = c.createLinearGradient?.(x0, y0, x1, y1);
    if (!g?.addColorStop) return fallback;
    for (const [t, col] of stops) g.addColorStop(t, col);
    return g;
  };
  const rad = (c, x, y, r, stops, fallback) => {
    const g = c.createRadialGradient?.(x, y, 0, x, y, r);
    if (!g?.addColorStop) return fallback;
    for (const [t, col] of stops) g.addColorStop(t, col);
    return g;
  };

  // ------------------------------------------------------------------ palettes
  const STONE = {
    crypt: [70, 64, 53],
    catacomb: [68, 59, 47],
    cistern: [57, 66, 61],
    cavern: [72, 81, 80],
    monastery: [88, 79, 64],
    sanctum: [72, 56, 46],
    fort: [75, 73, 65],
    mine: [68, 57, 45],
    mill: [65, 53, 42]
  };
  const WOOD = [74, 53, 36],
    IRON = [39, 36, 32],
    BONE = [143, 132, 108];
  C.DUNGEON_MATERIALS = { STONE, WOOD, IRON, BONE };
  const stoneOf = (style, biome) => {
    const s = STONE[style] || STONE.crypt,
      w = biome?.wall;
    return w ? s.map((v, i) => v + w[i] * 0.8) : s;
  };

  // An isometric box from (x0,y0) to (x1,y1) tiles, z0..z1 pixels, three lit faces.
  function box(c, x0, y0, x1, y1, z0, z1, col, opts = {}) {
    const top = [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
      east = [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)],
      south = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
    const [sx0, sy0] = P(x0, y1, z1),
      [sx1] = P(x1, y1, z1);
    poly(c, south, lin(c, 0, sy0, 0, sy0 + (z1 - z0) + 8, [[0, rgba(col, -2)], [1, rgba(col, -24)]], rgba(col, -10)));
    poly(c, east, lin(c, 0, sy0, 0, sy0 + (z1 - z0) + 8, [[0, rgba(col, -20)], [1, rgba(col, -40)]], rgba(col, -28)));
    poly(c, top, rgba(col, opts.topLight ?? 14));
    if (opts.outline !== false && z1 - z0 > 3) {
      // A dark silhouette line keeps a piece readable against the dim floor.
      poly(c, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1)], null, 'rgba(8,6,4,0.5)', 1);
    }
    if (opts.edge !== false) {
      c.strokeStyle = rgba(col, 36, 0.5);
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(...P(x0, y1, z1));
      c.lineTo(...P(x1, y1, z1));
      c.lineTo(...P(x1, y0, z1));
      c.stroke();
    }
    return { top, east, south, sx0, sx1 };
  }
  // Speckle a face-area with grain so painted stone never reads as flat fill.
  function grain(c, cx, cy, w, h, seed, n = 40, light = '#e0cfa615', dark = '#0a08061f') {
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 3 ? dark : light;
      c.fillRect(cx + (noise(i, seed, 3) - 0.5) * w, cy + (noise(seed, i, 5) - 0.5) * h, 1 + (i % 4 === 0), 1);
    }
  }
  function contact(c, rx, ry, a = 0.5, y = 0) {
    c.fillStyle = rad(c, 0, 0, 1, [[0, `rgba(5,4,3,${a})`], [0.7, `rgba(5,4,3,${a * 0.5})`], [1, 'rgba(5,4,3,0)']], `rgba(5,4,3,${a * 0.6})`);
    c.save();
    c.translate(0, y);
    c.scale(rx, ry);
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  const { skull, bone } = C.DUNGEON_BONE_ART || M;
  // A vertical cylinder of radius r (tiles) from z0 to z1.
  function cylinder(c, r, z0, z1, col, fluted = 0) {
    const rx = r * 45.25,
      ry = r * 22.6;
    c.fillStyle = lin(c, -rx, 0, rx, 0, [[0, rgba(col, 4)], [0.3, rgba(col, 18)], [0.62, rgba(col, -6)], [1, rgba(col, -36)]], rgba(col));
    c.beginPath();
    c.ellipse(0, -z0, rx, ry, 0, 0, Math.PI);
    c.lineTo(-rx, -z1);
    c.ellipse(0, -z1, rx, ry, 0, Math.PI, 0, true);
    c.closePath();
    c.fill();
    if (fluted)
      for (let i = 1; i < fluted; i++) {
        const t = (i / fluted) * Math.PI,
          x = -Math.cos(t) * rx;
        c.strokeStyle = rgba(col, t < 1.9 ? 26 : -30, 0.35);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, -z0 + Math.sin(t) * ry);
        c.lineTo(x, -z1 + Math.sin(t) * ry);
        c.stroke();
      }
    c.fillStyle = rgba(col, 16);
    c.beginPath();
    c.ellipse(0, -z1, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  // A fallen cylinder lying along the x axis (tiles), radius in pixels.
  function lying(c, len, radius, col) {
    const [ax, ay] = P(-len / 2, 0, 0),
      [bx, by] = P(len / 2, 0, 0);
    const nx = 0.45,
      ny = -0.9;
    c.fillStyle = lin(c, 0, ay - radius * 1.8, 0, ay + 2, [[0, rgba(col, 18)], [0.5, rgba(col, 0)], [1, rgba(col, -34)]], rgba(col));
    c.beginPath();
    c.moveTo(ax + nx * radius, ay - radius + ny * radius * 0.2 - radius * 0.8);
    c.lineTo(bx + nx * radius, by - radius - radius * 0.8 + ny * radius * 0.2);
    c.lineTo(bx, by);
    c.lineTo(ax, ay);
    c.closePath();
    c.fill();
    c.fillStyle = rgba(col, 10);
    c.beginPath();
    c.ellipse(bx + 3, by - radius * 0.9, radius * 0.55, radius, -0.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = rgba(col, -28, 0.7);
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(bx + 3, by - radius * 0.9, radius * 0.55, radius, -0.5, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.ellipse(bx + 3, by - radius * 0.9, radius * 0.2, radius * 0.38, -0.5, 0, Math.PI * 2);
    c.stroke();
  }

  // The painted sarcophagus from the same sheet used by chest-coffin-art.js.
  let atlas = typeof Image === 'function' ? new Image() : null;
  let atlasReady = false;
  if (atlas) {
    atlas.onload = () => {
      if (globalThis.__ios12 && globalThis.__ios12Shrink) atlas = globalThis.__ios12Shrink(atlas);
      atlasReady = true;
    };
    if (!globalThis.ClericBoot?.deferArt?.(atlas, 'assets/props-v02.png')) atlas.src = 'assets/props-v02.png';
  }
  // Source rectangle, the ground centre of its base in source pixels, the scale, and
  // whether its long side runs along x as painted.
  const ATLAS = {
    sarcophagus: { sx: 373, sy: 564, sw: 391, sh: 394, ax: 195.5, ay: 263.5, scale: 0.25, alongX: true }
  };
  function fromAtlas(c, e, v) {
    const A = ATLAS[e.kind],
      alongX = e.axis ? e.axis === 'x' : (e.w || 1) > (e.h || 1);
    contact(c, 58, 26, 0.55, 3);
    c.save();
    if (alongX !== A.alongX) c.scale(-1, 1);
    c.drawImage(atlas, A.sx, A.sy, A.sw, A.sh, -A.ax * A.scale, -A.ay * A.scale, A.sw * A.scale, A.sh * A.scale);
    c.restore();
    // Each variant weathers differently: darker stone, damp moss, old dust.
    const tint = ['rgba(0,0,0,0)', 'rgba(14,10,8,0.22)', 'rgba(36,58,30,0.2)', 'rgba(120,110,90,0.12)'][v];
    c.save();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = tint;
    c.fillRect(-200, -200, 400, 400);
    c.restore();
  }

  // ------------------------------------------------------------------ the pieces
  // Each painter draws around (0,0) = the piece's ground centre, in sprite space.
  // `axis` 'x' means the long side runs along the x axis.
  const footprint = (e, a = 0.5, b = 0.5) => (e.axis === 'x' || (!e.axis && (e.w || 1) > (e.h || 1)) ? [b, a] : [a, b]);
  // Paint grain in each projected face, so strokes follow the boards instead of
  // crossing the joinery. The lower edges accumulate the darkest dirt.
  const darkOak = [91, 61, 38], oak = [121, 86, 51], brass = [151, 114, 55];
  function joinery(c, x0, y0, x1, y1, z0, z1, W = oak, seed = 0) {
    const faces = box(c, x0, y0, x1, y1, z0, z1, W, { topLight: 23 });
    for (const [j, face] of [faces.top, faces.south, faces.east].entries()) {
      const [a, b, d] = [face[0], face[1], face[3]];
      const pt = (u, v) => [a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v];
      const upright = j > 0 && z1 - z0 > 25 && x1 - x0 < 0.6 && y1 - y0 < 0.6;
      for (let i = 0; i < 17; i++) {
        const u = noise(i, seed, j), v = noise(seed, i, j + 2);
        const along = Math.min(0.98, u + 0.12 + noise(i, seed, 8) * 0.54);
        const stroke = upright ? [pt(v, u), pt(v * 0.96, along)] : [pt(u, v), pt(along, v * 0.96)];
        M.line(c, stroke, rgba(W, i % 4 === 0 ? 50 : -40, 0.36), i % 4 === 0 ? 0.64 : 0.85);
      }
      if (j === 0 && x1 - x0 > 0.55) for (const q of [0.34, 0.68]) {
        M.line(c, [pt(0, q), pt(1, q)], rgba(W, -37, 0.8), 0.85);
        M.line(c, [pt(0, q + 0.027), pt(1, q + 0.027)], rgba(W, 48, 0.48), 0.6);
      }
      if (j === 1) for (const q of [0.11, 0.88]) {
        const [x, y] = pt(q, 0.59);
        if (z1 - z0 > 8) M.rivet(c, x, y);
      }
    }
    return faces;
  }

  function masonry(c, x0, y0, x1, y1, z0, z1, S, seed) {
    for (let z = z0, row = 0; z < z1; z += 8, row++) {
      const top = Math.min(z + 7.6, z1);
      const n = Math.max(1, Math.ceil((x1 - x0) / 0.43));
      const joint = i => x0 + (x1 - x0) * ((i + (i > 0 && i < n && row % 2 ? 0.3 : 0)) / n);
      for (let i = 0; i < n; i++) {
        const left = joint(i), right = joint(i + 1);
        const shade = (noise(i, row, seed) - 0.42) * 26;
        const face = box(c, left + 0.012, y0, right - 0.012, y1, z, top, S.map(v => v + shade));
        const [x, y] = P((left + right) / 2, y1, (z + top) / 2);
        c.save();
        poly(c, face.south);
        c.clip();
        grain(c, x, y, (right - left) * 38, 11, seed + i + row * 11, 22, '#e8d2a958', '#16161168');
        if (noise(i, row, seed + 7) > 0.62)
          M.line(c, [[x - 3, y - 3], [x - 1, y - 1], [x - 2, y + 1], [x + 2, y + 4]], '#3f382b87', 0.7);
        c.restore();
      }
    }
  }

  function metalRod(c, a, b, width, col = IRON) {
    M.line(c, [a, b], rgba(col, -24), width + 2);
    M.line(c, [a, b], rgba(col, 15), width);
    M.line(c, [[a[0] - 1, a[1] - 1], [b[0] - 1, b[1] - 1]], rgba(col, 63, 0.74), 0.85);
  }

  function straps(c, x, y, w, h) {
    M.iron(c, [[x, y], [x + w, y + w * 0.5], [x + w, y + w * 0.5 + h], [x, y + h]]);
    M.rivet(c, x + w * 0.48, y + w * 0.24 + h * 0.48);
  }

  function chain(c, x, y, n) {
    for (let i = 0; i < n; i++) {
      const py = y + i * 4.2, rx = i % 2 ? 1.45 : 2.45;
      c.beginPath();
      c.ellipse(x + (i % 3) * 0.35, py, rx, 3.2, -0.18, 0, Math.PI * 2);
      c.strokeStyle = i % 2 ? '#64594a' : '#9a8b70';
      c.lineWidth = 1.4;
      c.stroke();
    }
  }

  function book(c, x, y, z, col = [115, 59, 39], open = false) {
    const a = 0.24, b = 0.17;
    box(c, x - a - 0.02, y - b, x + a + 0.02, y + b, z, z + 2, col);
    box(c, x - a + 0.02, y - b + 0.016, x + a - 0.01, y + b - 0.012, z + 2, z + 4, [176, 150, 106]);
    if (open) {
      for (const side of [-1, 1]) {
        poly(c, [P(x, y - b, z + 5), P(x + side * a, y - b + 0.02, z + 6), P(x + side * a, y + b, z + 5), P(x, y + b - 0.01, z + 4)], side < 0 ? '#debd7d' : '#efd5a2', '#8e704c', 0.55);
        for (let i = 0; i < 5; i++) {
          const py = y - 0.11 + i * 0.048, a = x + side * 0.045;
          M.line(c, [P(a, py, z + 5.2), P(a + side * (0.12 + i % 2 * 0.028), py, z + 5.2)], i === 0 ? '#875041' : '#5e493a', 0.55);
        }
      }
    } else {
      box(c, x - a - 0.02, y - b, x + a + 0.02, y + b, z + 4, z + 5.5, col);
      const [sx, sy] = P(x + 0.04, y, z + 5.5);
      M.line(c, [[sx - 3, sy], [sx, sy - 2], [sx + 3, sy], [sx, sy + 2], [sx - 3, sy]], '#c4a26a', 0.7);
    }
  }

  function wax(c, x, y, h, v) {
    const width = 2.4 + (v % 3) * 0.44;
    M.oval(c, x, y, width * 1.6, 2, '#9d8252');
    M.oval(c, x + 1, y, width, 1.35, '#d6bd89');
    const fill = lin(c, x - width, y, x + width, y, [[0, '#f2d89e'], [0.45, '#d6b57d'], [1, '#857052']], '#ccab74');
    poly(c, [[x - width, y], [x - width, y - h + 1], [x - 0.6, y - h], [x + width, y - h + 0.5], [x + width, y]], fill);
    M.oval(c, x, y - h + 0.65, width, 1.45, '#f4dbae');
    M.line(c, [[x - width + 0.75, y - h + 2], [x - width + 1.4, y - h + 4 + v % 4]], '#f4ddb1', 0.8);
    M.line(c, [[x, y - h + 0.8], [x + 0.45, y - h - 2]], '#281f18', 0.85);
  }

  function bench(c, e, W, choir = false) {
    const [a, b] = footprint(e, 0.31, 0.89);
    const alongX = a > b, end = Math.max(a, b), depth = Math.min(a, b);
    const side = e.inward ? -1 : 1;
    const Q = (x, y, z) => alongX ? P(x, y * side, z) : P(y * side, x, z);
    const board = (x0, y0, x1, y1, z0, z1, col = W) => {
      const near = side > 0 ? y0 : -y1, far = side > 0 ? y1 : -y0;
      if (alongX) return joinery(c, x0, near, x1, far, z0, z1, col, e.seed);
      return joinery(c, near, x0, far, x1, z0, z1, col, e.seed);
    };
    contact(c, 56, 22, 0.67, 3);
    board(-end, -depth, end, -depth + 0.09, 15, choir ? 52 : 35);
    board(-end, -depth, end, depth, 15, 20);
    const divisions = choir ? [-end + 0.04, -end / 3, end / 3, end - 0.04] : [-end + 0.06, end - 0.06];
    for (const u of divisions) {
      board(u - 0.054, -depth - 0.02, u + 0.054, depth + 0.025, 0, choir ? 35 : 25);
      board(u - 0.084, -depth - 0.02, u + 0.084, depth + 0.025, choir ? 34 : 24, choir ? 37 : 27);
      for (const z of [8, 18]) M.rivet(c, ...Q(u, depth + 0.03, z));
    }
    if (choir) {
      board(-end - 0.02, -depth - 0.04, end + 0.02, -depth + 0.13, 51, 56, oak);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * end * 0.64;
        M.line(c, [Q(x - 0.16, -depth + 0.095, 27), Q(x - 0.16, -depth + 0.095, 42), Q(x, -depth + 0.095, 48), Q(x + 0.16, -depth + 0.095, 42), Q(x + 0.16, -depth + 0.095, 27)], '#b08455', 1);
      }
    }
  }

  function barrel(c, W, seed, tall = 32) {
    const rows = [[0, 0.21], [4, 0.24], [tall * 0.47, 0.29], [tall - 4, 0.245], [tall, 0.215]];
    const [a, b] = [45.25, 22.6];
    for (let i = 0; i < 13; i++) {
      const t0 = Math.PI * i / 13, t1 = Math.PI * (i + 1) / 13, d = -Math.cos((t0 + t1) / 2) * 26 + noise(i, seed) * 15 - 9;
      const at = (z, r, t) => [-Math.cos(t) * a * r, -z + Math.sin(t) * b * r];
      poly(c, rows.map(([z, r]) => at(z, r, t0)).concat(rows.slice().reverse().map(([z, r]) => at(z, r, t1))), rgba(W, d), rgba(W, d - 38), 0.55);
      M.line(c, rows.map(([z, r]) => at(z, r, t0 * 0.7 + t1 * 0.3)), rgba(W, d + 45, 0.52), 0.6);
    }
    M.oval(c, 0, -tall, 10.1, 4.8, rgba(W, 26));
    for (const x of [-5, -1, 4]) M.line(c, [[x - 2, -tall - 2.8], [x + 2, -tall + 2.8]], rgba(W, -23), 0.65);
    M.oval(c, -2, -tall - 0.2, 1.7, 0.95, '#332519');
    for (const z of [5, tall - 6]) {
      c.beginPath();
      c.ellipse(0, -z, 11.6, 5.5, 0, 0, Math.PI);
      c.strokeStyle = '#272725'; c.lineWidth = 3.6; c.stroke();
      c.strokeStyle = '#8b8671'; c.lineWidth = 0.8; c.stroke();
      for (const x of [-6.5, 2.5, 8]) M.rivet(c, x, -z + Math.sqrt(1 - (x / 11.6) ** 2) * 5.5);
    }
  }

  function gear(c, x, y, r, col, teeth, wooden = false) {
    const rim = (angle, mul) => [Math.cos(angle) * r * mul, Math.sin(angle) * r * mul];
    c.save();
    c.translate(x, y);
    c.transform(0.87, 0.43, 0, 1, 0, 0);
    const edge = [];
    for (let i = 0; i < teeth; i++) for (let j = 0; j < 4; j++)
      edge.push(rim((i + [0, 0.21, 0.57, 0.78][j]) * Math.PI * 2 / teeth, wooden ? 1 : j === 1 || j === 2 ? 1.13 : 1));
    poly(c, edge.map(([x, y]) => [x - 4, y + 3]), rgba(col, -36), '#201914');
    c.save();
    poly(c, edge);
    c.clip();
    for (let i = 0; i < teeth; i++) {
      const t = i * Math.PI * 2 / teeth, next = (i + 1) * Math.PI * 2 / teeth;
      const a = rim(t, wooden ? 0.74 : 0.66), b = rim(t, 1.17);
      const d = 14 + Math.cos(t + 2.5) * 19;
      poly(c, [a, b, rim(next, 1.17), rim(next, wooden ? 0.74 : 0.66)], rgba(col, d), rgba(col, -24), 1.6);
      M.line(c, [rim(t + 0.03, 0.76), rim(t + 0.03, 1.05)], rgba(col, d + 31), 0.9);
      const [x, y] = rim(t + 0.16, 0.94);
      grain(c, x, y, 4.5, 5.2, i, 9, '#e1be8570', '#3423198a');
      if (wooden) M.line(c, [rim(t + 0.12, 0.78), rim(t + 0.14, 0.96)], '#352b20', 0.8);
      M.rivet(c, ...rim(t + 0.14, 0.87));
    }
    c.restore();
    for (let i = 0; i < 5; i++) {
      const a = rim(i * Math.PI * 2 / 5 + 0.3, 0.78);
      metalRod(c, [0, 0], a, r * 0.108, col);
    }
    M.oval(c, 0, 0, r * 0.22, r * 0.22, rgba(col, -29));
    M.oval(c, -1, -1, r * 0.15, r * 0.15, rgba(col, 38));
    M.rivet(c, 0, 0);
    c.restore();
  }

  function cylinderAt(c, x, y, r, h, col) {
    c.save(); c.translate(x, y); cylinder(c, r, 0, h, col, 7); c.restore();
  }

  function smallTable(c, v, a = 0.40) {
    for (const x of [-a + 0.07, a - 0.07]) for (const y of [-0.23, 0.23])
      joinery(c, x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, 24, darkOak, v);
    joinery(c, -a, -0.23, a, 0.24, 18, 24, darkOak, v);
    joinery(c, -a - 0.04, -0.3, a + 0.04, 0.30, 24, 29, oak, v);
  }

  function textile(c, x0, y0, x1, y1, z, shade, v, drop) {
    const top = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
    const hem = [top[3], top[2], P(x1, y1, z - drop), P(x0, y1, z - drop + 2)];
    poly(c, top, rgba(shade, 27), rgba(shade, -14), 0.85);
    poly(c, hem, lin(c, 0, top[2][1], 0, top[2][1] + drop, [[0, rgba(shade, 18)], [1, rgba(shade, -21)]], rgba(shade)), rgba(shade, -22), 0.8);
    for (let i = 0; i < 19; i++) {
      const x = x0 + (x1 - x0) * (i + 0.55) / 19, d = noise(i, v) * 3;
      M.line(c, [P(x, y1, z - 1), P(x + 0.01, y1, z - drop + 3 + d)], rgba(shade, i % 2 ? 40 : -26, 0.53), 0.68);
    }
    M.line(c, [P(x0, y1, z - drop + 5), P(x1, y1, z - drop + 3)], '#c5a36dba', 1.5);
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    poly(c, [P(x - 0.12, y, z + 0.1), P(x, y - 0.13, z + 0.1), P(x + 0.12, y, z + 0.1), P(x, y + 0.13, z + 0.1)], null, '#d7b884', 1.1);
  }

  function paintBed(c, v, z, shade) {
    if (!z) contact(c, 64, 24, 0.68, 3);
    for (const x of [-0.84, 0.75]) for (const y of [-0.34, 0.34])
      joinery(c, x - 0.065, y - 0.053, x + 0.065, y + 0.053, z, z + (x < 0 ? 34 : 20), oak, v);
    joinery(c, -0.85, -0.36, -0.72, 0.36, z + 12, z + 32, darkOak, v);
    joinery(c, -0.79, -0.37, 0.78, 0.37, z + 9, z + 15, oak, v);
    box(c, -0.75, -0.32, 0.73, 0.32, z + 15, z + 23, [173, 149, 109]);
    box(c, -0.71, -0.24, -0.36, 0.24, z + 23, z + 28, [198, 180, 141]);
    M.line(c, [P(-0.67, 0.21, z + 28), P(-0.41, 0.21, z + 28)], '#8b7458', 0.7);
    textile(c, -0.30, -0.33, 0.71, 0.38, z + 24, shade, v, 9);
    for (const x of [-0.71, 0.66]) M.rivet(c, ...P(x, 0.378, z + 12));
  }

  function fireplace(c, S, v, oven) {
    const a = oven ? 0.71 : 0.83, front = 0.26, h = oven ? 53 : 73;
    const stone = S.map(x => x + (oven ? 13 : 20));
    contact(c, 67, 25, 0.72, 5);
    masonry(c, -a - 0.12, -0.43, a + 0.12, 0.68, 0, 7, stone, v);
    masonry(c, -a, -0.40, a, front, 7, h, stone, v);
    const arch = [P(-0.47, front + 0.01, 8), P(0.47, front + 0.01, 8), P(0.47, front + 0.01, 32), P(0.33, front + 0.01, 45), P(0.11, front + 0.01, 52), P(-0.17, front + 0.01, 50), P(-0.39, front + 0.01, 40), P(-0.47, front + 0.01, 30)];
    poly(c, arch, '#221914', '#514139', 2);
    const [x, y] = P(0.02, front + 0.03, 12);
    c.save(); poly(c, arch); c.clip();
    M.glow(c, x, y - 5, 23, 27);
    for (let i = 0; i < 11; i++) {
      const dx = (noise(i, v) - 0.5) * 32;
      M.oval(c, x + dx, y + i % 3, 3.1, 1.3, i % 3 ? '#c96832' : '#ffba5d');
    }
    if (!oven) for (const [dx, d] of [[-8, 13], [2, 24], [7, 18]]) M.flame(c, x + dx, y, d, dx * 0.1);
    c.restore();
    if (oven) {
      // A low brick crown retains the oven's heat, above the blackened mouth.
      masonry(c, -0.62, -0.40, 0.62, front - 0.13, 49, 58, stone, v);
      masonry(c, -0.47, -0.34, 0.47, front - 0.22, 57, 64, stone, v + 1);
      masonry(c, -0.29, -0.28, 0.29, front - 0.32, 63, 69, stone, v + 2);
    } else {
      for (const z of [52, h + 1]) box(c, -a - 0.07, -0.43, a + 0.07, front + 0.08, z, z + 4, stone);
    }
    const crown = arch.slice(2);
    for (const [i, [px, py]] of crown.entries()) {
      const fx = (i - 2.5) * 0.8;
      M.line(c, [[px, py - 1], [px - fx, py - 5], [px - fx * 1.5, py - 6]], '#514338ac', 1);
    }
    if (oven) {
      metalRod(c, P(-0.35, front + 0.07, 11), P(0.34, front + 0.07, 11), 3.5);
      for (const q of [-0.3, -0.1, 0.1, 0.3]) M.rivet(c, ...P(q, front + 0.09, 12));
    } else for (const q of [-0.52, -0.18, 0.57]) wax(c, ...P(q, 0.18, h + 5), 7, v);
  }

  function pipework(c, nodes, width) {
    const metal = [85, 112, 99];
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
      metalRod(c, a, b, width, metal);
      M.oval(c, a[0], a[1], width * 0.49, width * 0.47, '#5e7165');
      M.oval(c, a[0] - 1.4, a[1] - 1, width * 0.32, width * 0.29, '#9ba997');
      M.rivet(c, a[0] + 1, a[1] + 2);
      M.line(c, [[x - 2, y], [x, y - 2], [x + 3, y]], '#ad7951', 1.2);
    }
  }

  function paintPress(c, v, sealed) {
    contact(c, 60, 24, 0.65, 3);
    if (sealed) {
      joinery(c, -0.76, -0.27, 0.76, 0.32, 2, 70, darkOak, v);
      for (const x of [-0.72, -0.40, 0, 0.40, 0.70])
        joinery(c, x - 0.032, 0.32, x + 0.032, 0.36, 3, 68, oak, v);
      for (const z of [11, 58]) {
        metalRod(c, P(-0.69, 0.38, z), P(0.69, 0.38, z), 3, [72, 67, 56]);
        for (const x of [-0.64, -0.37, 0, 0.37, 0.64]) M.rivet(c, ...P(x, 0.39, z));
      }
      for (const x of [-0.46, 0.46]) {
        const [px, py] = P(x, 0.39, 44);
        chain(c, px, py, 5);
        M.oval(c, px + 1, py + 18, 4, 3.2, '#a55138');
        M.rivet(c, px + 1, py + 18);
      }
    } else {
      PAINT.shelf(c, { axis: 'x', w: 2, h: 1 }, null, v);
      for (const x of [-0.70, 0.68]) {
        joinery(c, x - 0.07, 0.33, x + 0.07, 0.52, 0, 49, oak, v);
        straps(c, ...P(x - 0.03, 0.53, 33), 5, 5);
      }
      joinery(c, -0.72, 0.29, 0.72, 0.57, 45, 50, darkOak, v);
      metalRod(c, P(0, 0.45, 29), P(0, 0.45, 65), 4, [114, 103, 81]);
      metalRod(c, P(-0.23, 0.52, 64), P(0.29, 0.52, 64), 2.7, oak);
      book(c, -0.13, 0.48, 22, [125, 62, 42]);
    }
    joinery(c, -0.84, -0.34, 0.84, 0.41, 69, 75, oak, v);
  }

  function trough(c, a, b, v) {
    for (const x of [-a + 0.09, a - 0.09]) joinery(c, x - 0.09, -b, x + 0.09, b, 0, 20, darkOak, v);
    joinery(c, -a, -b, a, b, 17, 22, darkOak, v);
    joinery(c, -a, -b, a, -b + 0.075, 19, 28, oak, v);
    joinery(c, -a, -b + 0.07, -a + 0.065, b, 19, 28, oak, v);
    joinery(c, a - 0.065, -b + 0.07, a, b, 19, 28, oak, v);
    joinery(c, -a, b - 0.075, a, b, 19, 28, oak, v);
    for (const x of [-a + 0.1, a - 0.1]) straps(c, ...P(x, b + 0.004, 25), 5.4, 6);
  }

  const PAINT = {
    stalagmites(c, e, S, v) {
      contact(c, 27, 12, 0.63, 3);
      for (const [i, x, y, h, w] of [[0, -17, -4, 22, 8], [1, 4, -2, 45, 13], [2, 17, 7, 29, 9], [3, -9, 9, 17, 6]]) {
        const height = h + noise(i, v) * 13, tip = x - 4 + noise(v, i, 2) * 9;
        const edge = [[x - w, y + 2], [x - w * 0.66, y - height * 0.32], [tip, y - height], [x + w * 0.5, y - height * 0.37], [x + w, y], [x - 1, y + w * 0.46]];
        M.stone(c, edge, 21 + i + v * 5, [rgba(S, 28), rgba(S, -3), rgba(S, -28)], 0.2);
        poly(c, [[tip, y - height], [x + w * 0.5, y - height * 0.37], [x + w, y], [x - 1, y + w * 0.46], [x - 1, y - height * 0.46]], '#0b14154c');
        M.line(c, [[tip, y - height + 3], [x - w * 0.30, y - height * 0.43], [x - w * 0.48, y - 2]], '#c4d2c651', 0.9);
      }
    },
    pillar(c, e, S, v) {
      contact(c, 34, 15, 0.55, 2);
      const broken = v === 3;
      box(c, -0.46, -0.46, 0.46, 0.46, 0, 10, S, { topLight: 8 });
      box(c, -0.38, -0.38, 0.38, 0.38, 10, 16, S, { topLight: 10 });
      const top = broken ? 46 + noise(e.seed, 1) * 20 : 92;
      cylinder(c, 0.32, 16, top, S, 11);
      const damp = lin(c, 0, -40, 0, -14,
        [[0, '#151c1700'], [0.65, '#151c1738'], [1, '#0a0705aa']], '#151c1729');
      poly(c, [[-14, -40], [14, -40], [14, -18], [7, -13], [-7, -13], [-14, -18]], damp);
      for (let z = 29; z < top - 7; z += 13 + (v % 3) * 5) {
        const seam = [[-14, -z], [-9, -z + 2.5], [-1, -z + 4], [6, -z + 3.6], [14, -z + 0.3]];
        M.line(c, seam, '#100c09d9', 1.65);
        M.line(c, seam.map(([x, y]) => [x, y + 1.2]), rgba(S, 38, 0.59), 0.72);
        const x = -10 + noise(v, z) * 15, y = -z + 2;
        poly(c, [[x, y - 2], [x + 5, y - 0.5], [x + 1, y + 3]], '#171310bc');
        M.line(c, [[x + 1, y + 2.8], [x + 4, y + 0.7]], rgba(S, 43, 0.49), 0.65);
        const stain = [[x, y + 3], [x + 3, y + 3], [x + 1.8, y + 12], [x - 1, y + 9]];
        poly(c, stain, lin(c, 0, y + 3, 0, y + 12,
          [[0, '#101510bf'], [0.55, '#26352870'], [1, '#26352800']], '#202a2144'));
      }
      grain(c, 0, -top / 2, 20, top - 20, e.seed, 70);
      if (broken) {
        poly(c, [[-14.5, -top + 2], [-8, -top - 6], [0, -top - 2], [6, -top - 9], [14.5, -top + 1], [14.5, -top + 7], [-14.5, -top + 7]], rgba(S, 6));
        poly(c, [P(0.5, 0.3, 0), P(0.75, 0.2, 0), P(0.8, 0.45, 6), P(0.55, 0.5, 7)].map(p => p), rgba(S, -6));
        box(c, -0.75, 0.35, -0.5, 0.6, 0, 5, S);
      } else {
        // Capital: a flared bell and a square abacus.
        poly(c, [[-14.5, -top], [14.5, -top], [20, -top - 9], [-20, -top - 9]], lin(c, -20, 0, 20, 0, [[0, rgba(S, 10)], [0.4, rgba(S, 22)], [1, rgba(S, -30)]], rgba(S, 6)));
        const abacus = box(c, -0.46, -0.46, 0.46, 0.46, top + 9, top + 16, S, { topLight: 20 });
        M.stone(c, abacus.top, e.seed, [rgba(S, 31), rgba(S, 15), rgba(S, -5)], 1);
        for (const x of [-14, -7, 0, 7, 14]) {
          M.line(c, [[x * 1.13, -top - 8], [x, -top - 4], [x * 0.95, -top - 3]], rgba(S, -29, 0.76), 1.1);
          M.line(c, [[x * 1.13 + 1, -top - 8], [x + 1, -top - 4]], rgba(S, 30, 0.62), 0.57);
        }
        // Moss at the foot and a damp stain.
        c.fillStyle = 'rgba(47,58,36,0.45)';
        for (let i = 0; i < 12; i++) c.fillRect(-11 + noise(i, e.seed, 7) * 22, -16 - noise(e.seed, i, 9) * 9, 3, 2);
      }
      c.strokeStyle = rgba(S, -40, 0.5);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-4, -top + 12);
      c.lineTo(-2, -top + 30);
      c.lineTo(-5, -top + 44);
      c.stroke();
      const breakY = -top + 15;
      const scar = [[-11, breakY], [-7, breakY + 5], [-8, breakY + 8], [-3, breakY + 13]];
      M.line(c, scar, '#100c09b9', 1.2);
      M.line(c, scar.map(([x, y]) => [x - 0.45, y + 0.8]), rgba(S, 40, 0.56), 0.65);
    },
    sarcophagus(c, e, S, v) {
      if (atlasReady) return fromAtlas(c, e, v);
      const [a, b] = footprint(e, 0.4, 0.92);
      contact(c, 58, 26, 0.5, 2);
      box(c, -a - 0.04, -b - 0.04, a + 0.04, b + 0.04, 0, 5, S, { topLight: 4 });
      const body = box(c, -a, -b, a, b, 5, 26, S);
      // Carved panels with quatrefoils along the visible long side.
      const along = e.axis === 'x' ? 'x' : 'y',
        L = along === 'y' ? b : a;
      for (let i = 0; i < 3; i++) {
        const t0 = -L + 0.12 + (i * (2 * L - 0.24)) / 3 + 0.05,
          t1 = -L + 0.12 + ((i + 1) * (2 * L - 0.24)) / 3 - 0.05,
          q = (u, z) => (along === 'y' ? P(a, u, z) : P(u, b, z));
        poly(c, [q(t0, 9), q(t1, 9), q(t1, 22), q(t0, 22)], rgba(S, -30), rgba(S, 22, 0.35), 0.8);
        const [mx, my] = q((t0 + t1) / 2, 15.5);
        c.fillStyle = rgba(S, 8);
        for (const [dx, dy] of [[0, -2.6], [0, 2.6], [-2.6, 0], [2.6, 0]]) {
          c.beginPath();
          c.arc(mx + dx * (along === 'y' ? 0.8 : 1), my + dy + dx * (along === 'y' ? 0.25 : -0.25), 1.9, 0, Math.PI * 2);
          c.fill();
        }
      }
      grain(c, 0, -14, 60, 26, e.seed, 90);
      // The lid: chamfered, and on some, pushed aside or broken.
      const shift = v === 1 ? 0.18 : 0,
        lidTop = 33;
      if (v === 1) {
        // A dark gap where the lid was pushed aside.
        poly(c, along === 'y' ? [P(-a, -b, 26), P(a, -b, 26), P(a, -b + 0.5, 26), P(-a, -b + 0.5, 26)] : [P(-a, -b, 26), P(-a + 0.6, -b, 26), P(-a + 0.6, b, 26), P(-a, b, 26)], '#0d0b09');
      }
      const ox = along === 'y' ? 0 : shift,
        oy = along === 'y' ? shift : 0;
      box(c, -a - 0.05 + ox, -b - 0.05 + oy, a + 0.05 + ox, b + 0.05 + oy, 26, 30, S, { topLight: 18 });
      const top = [P(-a + 0.06 + ox, -b + 0.06 + oy, lidTop), P(a - 0.06 + ox, -b + 0.06 + oy, lidTop), P(a - 0.06 + ox, b - 0.06 + oy, lidTop), P(-a + 0.06 + ox, b - 0.06 + oy, lidTop)];
      box(c, -a + 0.06 + ox, -b + 0.06 + oy, a - 0.06 + ox, b - 0.06 + oy, 30, lidTop, S, { topLight: 22 });
      // Effigy or cross on the lid, in the lid's own plane.
      c.save();
      const [hx, hy] = along === 'y' ? P(ox, -b * 0.62 + oy, lidTop + 1) : P(-a * 0.62 + ox, oy, lidTop + 1),
        [fx, fy] = along === 'y' ? P(ox, b * 0.7 + oy, lidTop + 1) : P(a * 0.7 + ox, oy, lidTop + 1);
      if (v === 2) {
        c.strokeStyle = rgba(S, -30, 0.8);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(hx, hy);
        c.lineTo(fx, fy);
        const [m1x, m1y] = along === 'y' ? P(-a * 0.5 + ox, -b * 0.25 + oy, lidTop + 1) : P(-a * 0.25 + ox, -b * 0.5 + oy, lidTop + 1),
          [m2x, m2y] = along === 'y' ? P(a * 0.5 + ox, -b * 0.25 + oy, lidTop + 1) : P(-a * 0.25 + ox, b * 0.5 + oy, lidTop + 1);
        c.moveTo(m1x, m1y);
        c.lineTo(m2x, m2y);
        c.stroke();
      } else {
        // A recumbent figure: head on a cushion, folded hands, a sword down the body.
        const mx = (hx + fx) / 2,
          my = (hy + fy) / 2,
          ang = Math.atan2(fy - hy, fx - hx),
          L = Math.hypot(fx - hx, fy - hy);
        c.translate(mx, my);
        c.rotate(ang);
        c.scale(1, 0.62);
        c.fillStyle = rgba(S, 48);
        c.beginPath();
        c.ellipse(-L * 0.42, 0, 4.8, 5.8, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(8,6,4,0.35)';
        c.beginPath();
        c.ellipse(-L * 0.4, 1.5, 4.8, 5.2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = lin(c, 0, -8, 0, 8, [[0, rgba(S, 52)], [1, rgba(S, 6)]], rgba(S, 34));
        c.beginPath();
        c.moveTo(-L * 0.34, -6);
        c.quadraticCurveTo(0, -9, L * 0.46, -4);
        c.lineTo(L * 0.46, 4);
        c.quadraticCurveTo(0, 9, -L * 0.34, 6);
        c.closePath();
        c.fill();
        c.strokeStyle = rgba(S, -10, 0.55);
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(-L * 0.26, 0);
        c.lineTo(L * 0.4, 0);
        c.moveTo(-L * 0.14, -4);
        c.lineTo(-L * 0.14, 4);
        c.stroke();
        c.fillStyle = rgba(S, 60);
        c.beginPath();
        c.ellipse(-L * 0.42, 0, 3.4, 4.2, 0, 0, Math.PI * 2);
        c.ellipse(-L * 0.06, 0, 2.6, 3.2, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      poly(c, top, null, rgba(S, 40, 0.45), 0.8);
      if (v === 3) {
        // A crack across the lid with a chip knocked out.
        const [ax, ay] = P(-a * 0.8, 0.1, lidTop),
          [bx, by] = P(a * 0.8, -0.2, lidTop);
        c.strokeStyle = '#151210';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo((ax + bx) / 2 + 3, (ay + by) / 2 - 2);
        c.lineTo(bx, by);
        c.stroke();
      }
      c.fillStyle = 'rgba(52,64,38,0.4)';
      for (let i = 0; i < 10; i++) c.fillRect(-26 + noise(i, e.seed, 4) * 40, -6 - noise(e.seed, i, 2) * 8, 3, 2);
    },
    ossuary(c, e, S, v) {
      const [a, b] = footprint(e, 0.38, 0.9);
      contact(c, 56, 24, 0.67, 3);
      const along = e.axis === 'x' ? 'x' : 'y';
      const front = (u, z) => along === 'y' ? P(a, b * u, z) : P(a * u, b, z);
      // A stone rack: posts, three shelves of skulls and long bones end-on.
      masonry(c, -a, -b, a, b, 0, 6, S, v);
      for (const t of [-1, 1]) {
        const [x0, y0, x1, y1] = along === 'y' ? [-a, t * b - 0.12, a, t * b + 0.12] : [t * a - 0.12, -b, t * a + 0.12, b];
        masonry(c, Math.max(-a, x0), Math.max(-b, y0), Math.min(a, x1), Math.min(b, y1), 6, 58, S, v + t);
      }
      for (const z of [6, 24, 42]) {
        const [l, r] = [front(-0.84, z + 8), front(0.84, z + 8)];
        const recess = [front(-0.85, z + 3), front(0.85, z + 3), front(0.85, z + 16), front(-0.85, z + 16)];
        poly(c, recess, '#17130f', '#0b0907', 0.65);
        M.line(c, [recess[0], recess[1]], '#66584a', 0.7);
        const n = 6;
        for (let i = 0; i < n; i++) {
          const roll = noise(i, z, v), t = (i + 0.35 + roll * 0.3) / n;
          const x = l[0] + (r[0] - l[0]) * t, y = l[1] + (r[1] - l[1]) * t;
          if (roll < 0.26) {
            bone(c, x - 3, y + 1, x + 3, y - 1, 1.35);
            if (i % 2) bone(c, x - 2, y + 2, x + 2, y, 0.9);
          } else {
            skull(c, x, y - 2, 0.59 + roll * 0.15, (along === 'y' ? 0.7 : -0.7) + (roll - 0.5) * 0.42);
          }
        }
        const ledge = box(c, -a, along === 'y' ? -b : b - 0.16, a, b, z + 16, z + 19, S);
        M.line(c, [ledge.top[3], ledge.top[2]], rgba(S, 35, 0.65), 0.85);
        const [x, y] = front(noise(z, v, 26) * 1.36 - 0.68, z + 18);
        poly(c, [[x - 3, y], [x, y - 1.8], [x + 2, y + 1.2]], '#18150f');
      }
      for (const z of [10, 28, 46]) {
        const p = along === 'y' ? P(a + 0.015, b - 0.11, z) : P(a - 0.11, b + 0.015, z);
        straps(c, p[0] - 2.7, p[1], 5.4, 4);
      }
      const cap = box(c, -a - 0.03, -b - 0.03, a + 0.03, b + 0.03, 58, 63, S);
      M.stone(c, cap.top, e.seed, [rgba(S, 27), rgba(S, 9), rgba(S, -12)], 0.9);
      M.line(c, [cap.top[3], cap.top[0], cap.top[1]], rgba(S, 39, 0.68), 0.9);
      const [x, y] = front(0.17 - v * 0.12, 63);
      const crack = [[x, y], [x - 3, y - 2], [x - 2, y - 4.5], [x - 7, y - 7]];
      M.line(c, crack, '#18150fe0', 0.95);
      M.line(c, crack.map(([x, y]) => [x + 0.5, y - 0.7]), rgba(S, 35, 0.58), 0.65);
    },
    brazier(c, e, S, v, style) {
      contact(c, 26, 12, 0.5, 1);
      if (style === 'monastery' || style === 'sanctum' || style === 'crypt' || style === 'catacomb') {
        // A stone pedestal and a bronze bowl.
        M.stone(c, [[-19, 0], [-15, -4], [-1, -11], [17, -4], [19, 0], [15, 5], [0, 11], [-14, 6]],
          e.seed, [rgba(S, 25), rgba(S, -1), rgba(S, -28)]);
        M.line(c, [[-18, 1], [-3, 7], [0, 10], [14, 5]], rgba(S, -34), 1.15);
        cylinder(c, 0.16, 6, 26, S, 6);
        box(c, -0.26, -0.26, 0.26, 0.26, 26, 29, S, { topLight: 18 });
      } else {
        // An iron tripod.
        c.strokeStyle = rgba(IRON, -6);
        c.lineWidth = 2.2;
        for (const [x, y] of [[-11, 3], [11, 3], [0, -6]]) {
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x * 0.4, -14, x * 0.6, -26);
          c.stroke();
        }
      }
      c.fillStyle = lin(c, -13, 0, 13, 0, [[0, '#6b5233'], [0.4, '#9a7444'], [1, '#3a2c1d']], '#7b5c37');
      c.beginPath();
      c.ellipse(0, -30, 14, 7, 0, 0, Math.PI);
      c.lineTo(-14, -31);
      c.closePath();
      c.fill();
      c.fillStyle = '#2a1c12';
      c.beginPath();
      c.ellipse(0, -31, 13, 6, 0, 0, Math.PI * 2);
      c.fill();
      M.iron(c, [[-13, -28], [-7, -25], [7, -25], [13, -28], [9, -23], [-9, -23]]);
      for (const x of [-9, -4, 2, 8]) M.rivet(c, x, -26 + (1 - Math.abs(x) / 9) * 2);
      // Embers.
      for (let i = 0; i < 18; i++) {
        c.fillStyle = i % 3 ? '#e0742a' : '#ffc36a';
        c.fillRect(-9 + noise(i, e.seed, 2) * 18, -34 + noise(e.seed, i, 3) * 5, 2, 1.5);
      }
    },
    candelabrum(c, e, S, v) {
      contact(c, 22, 10, 0.63, 2);
      for (const [x, y] of [[-11, 3], [11, 3], [0, -4]]) {
        metalRod(c, [x, y], [0, -9], 2.5, brass);
        M.oval(c, x, y, 3.2, 1.5, '#8e7349');
      }
      cylinder(c, 0.105, 1, 5, brass, 8);
      metalRod(c, [0, -5], [0, -47], 2.9, brass);
      for (const z of [11, 30, 40]) M.oval(c, 0, -z, 4.1, 2.1, z === 30 ? '#7b6642' : '#c29c51');
      for (const x of [-12, 12]) {
        const elbow = [x * 0.7, -34];
        metalRod(c, [0, -42], elbow, 1.6, brass);
        metalRod(c, elbow, [x, -41], 1.6, brass);
        M.rivet(c, ...elbow);
      }
      for (const [x, h] of [[-12, 8], [0, 10], [12, 7]]) {
        const y = -41 - (x ? 0 : 6);
        M.oval(c, x, y + 1, 5.2, 2.3, '#4d482c');
        M.oval(c, x, y, 4.6, 1.5, '#d3ac61');
        wax(c, x, y, h, v);
      }
    },
    rubble(c, e, S, v) {
      contact(c, 70, 32, 0.55, 2);
      // A mound of fallen blocks: biggest at the back, small ones spilling forward.
      const blocks = [];
      for (let i = 0; i < 16; i++) {
        const t = i / 16,
          r = (1 - t) * 0.5,
          ang = noise(i, e.seed, 1) * Math.PI * 2,
          x = Math.cos(ang) * (0.15 + t * 0.75),
          y = Math.sin(ang) * (0.15 + t * 0.75),
          s = 0.12 + r * 0.45,
          z = (1 - t) * 18 * noise(e.seed, i, 2);
        blocks.push([x, y, s, z, i]);
      }
      blocks.sort((p, q) => p[0] + p[1] - (q[0] + q[1]));
      for (const [x, y, s, z, i] of blocks) {
        const h = 6 + s * 26;
        box(c, x - s, y - s * 0.8, x + s, y + s * 0.8, z, z + h, S, { topLight: 10 + (i % 3) * 4 });
        if (i % 4 === 0) {
          c.strokeStyle = rgba(S, -34, 0.6);
          c.beginPath();
          c.moveTo(...P(x - s * 0.5, y, z + h));
          c.lineTo(...P(x + s * 0.3, y + s * 0.5, z + h));
          c.stroke();
        }
      }
      grain(c, 0, -14, 110, 40, e.seed, 120, '#e0cfa61a', '#0a080626');
      c.fillStyle = 'rgba(120,110,92,0.4)';
      for (let i = 0; i < 40; i++) c.fillRect(...P((noise(i, e.seed, 5) - 0.5) * 2.2, (noise(e.seed, i, 6) - 0.5) * 2.2, 0), 2, 1);
    },
    drum(c, e, S, v) {
      contact(c, 37, 15, 0.67, 3);
      c.save();
      if (v % 2) c.scale(-1, 1);
      const stone = S.map(q => q + 12);
      lying(c, 0.9, 12, stone);
      for (let i = 0; i < 7; i++) {
        const y = -20 + i * 2.6;
        M.line(c, [[-13, y - 5], [-8, y - 3], [4, y], [14, y + 6.5]], rgba(stone, i % 2 ? 31 : -36, 0.7), 0.8);
      }
      M.oval(c, 15, -3.4, 3.1, 5.3, '#3f3a30');
      M.oval(c, 15, -4, 1.3, 2.25, '#b39b74');
      M.line(c, [[18, -12], [15, -7], [18, -4], [16, 0]], '#352f28', 0.9);
      grain(c, -2, -13, 30, 10, v, 26, '#dac29c33', '#2019124a');
      c.restore();
    },
    pew(c, e) {
      bench(c, e, darkOak);
    },
    lectern(c, e, S, v) {
      contact(c, 25, 11, 0.65, 2);
      masonry(c, -0.29, -0.24, 0.29, 0.24, 0, 6, S, v);
      joinery(c, -0.095, -0.095, 0.095, 0.095, 5, 37, darkOak, v);
      straps(c, -3, -15, 6, 3);
      straps(c, -3, -31, 6, 3);
      joinery(c, -0.35, -0.27, 0.35, 0.27, 34, 39, oak, v);
      book(c, 0, 0, 39, [108, 57, 37], true);
      M.line(c, [P(0.03, 0.16, 43), P(0.06, 0.27, 38), P(0.04, 0.27, 32)], '#a44c34', 1.6);
      M.rivet(c, ...P(-0.25, 0.27, 37));
      M.rivet(c, ...P(0.25, 0.27, 37));
    },
    shelf(c, e, S, v) {
      const [a, b] = footprint(e, 0.29, 0.9);
      const alongX = a > b, end = Math.max(a, b), depth = Math.min(a, b);
      const P0 = (x, y, z) => alongX ? P(x, y, z) : P(y, x, z);
      const board = (x0, y0, x1, y1, z0, z1, col = darkOak) =>
        alongX ? joinery(c, x0, y0, x1, y1, z0, z1, col, v) : joinery(c, y0, x0, y1, x1, z0, z1, col, v);
      contact(c, 56, 23, 0.65, 3);
      board(-end, -depth, end, -depth + 0.14, 3, 66, [61, 43, 30]);
      board(-end, -depth, -end + 0.12, depth, 0, 65);
      board(end - 0.12, -depth, end, depth, 0, 65);
      const col = [[105, 52, 40], [76, 80, 68], [115, 90, 50], [79, 58, 46], [66, 75, 87]];
      for (const z of [5, 22, 39]) {
        board(-end, -depth, end, depth, z - 2, z + 1, oak);
        for (let i = 0; i < 13; i++) {
          if (noise(i, z, v) < 0.13) continue;
          const x = (-0.83 + i * 0.132) * end, w = 0.045 + noise(i, v, z + 2) * 0.036, h = 7 + noise(z, i, v) * 7;
          const color = col[(i * 3 + z + v) % col.length];
          const points = [P0(x - w, depth - 0.07, z), P0(x + w, depth - 0.07, z), P0(x + w, depth - 0.07, z + h), P0(x - w, depth - 0.07, z + h)];
          poly(c, points, rgba(color, 12), rgba(color, -27), 0.7);
          for (const offset of [2, -2]) {
            const at = offset < 0 ? z + h + offset : z + offset;
            M.line(c, [P0(x - w, depth - 0.065, at), P0(x + w, depth - 0.065, at)], '#c1a47786', 0.75);
          }
        }
      }
      board(-end, -depth, end, depth, 55, 59, oak);
      board(-end - 0.035, -depth - 0.035, end + 0.035, depth + 0.035, 64, 69, oak);
      for (const x of [-end + 0.08, end - 0.08]) for (const z of [11, 56]) M.rivet(c, ...P0(x, depth + 0.01, z));
    },
    barrel(c, e, S, v) {
      contact(c, 23, 12, 0.67, 3);
      barrel(c, oak.map(x => x + (v - 1.5) * 6), v);
    },
    crates(c, e, S, v) {
      contact(c, 30, 13, 0.5, 1);
      const stack = [[-9, -5, 0.76], [10, 4, 0.67]];
      if (v % 2) stack.push([-8, -24, 0.61]);
      for (const [x, y, size] of stack) {
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        M.timberBox(c, 'crate');
        c.restore();
      }
    },
    sacks(c) {
      contact(c, 28, 12, 0.45, 1);
      for (const [x, y, size] of [[-9, -5, 13], [7, 3, 10], [-6, 5, 10]])
        M.sack(c, x, y, size);
    },
    rack(c, e, S, v) {
      const [a, b] = footprint(e, 0.18, 0.85),
        along = a > b ? 'x' : 'y';
      contact(c, 46, 20, 0.66, 3);
      for (const t of [-1, 1]) {
        const [x, y] = along === 'y' ? [0, t * b] : [t * a, 0];
        joinery(c, x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 40, oak, v);
        for (const z of [11, 33]) straps(c, ...P(x - 0.06, y + 0.09, z + 1), 4, 4);
      }
      for (const z of [12, 34]) joinery(c, along === 'y' ? -0.05 : -a, along === 'y' ? -b : -0.05, along === 'y' ? 0.05 : a, along === 'y' ? b : 0.05, z, z + 4, darkOak, v);
      // Spearheads have a ridge and a sharpened edge facing the light.
      for (let i = 0; i < 6; i++) {
        const t = -0.75 + i * 0.3,
          [x, y] = along === 'y' ? P(0.12, t * b, 0) : P(t * a, 0.12, 0),
          h = i % 2 ? 54 : 40;
        metalRod(c, [x, y - 1], [x - 3, y - h], i % 2 ? 1.65 : 2, i % 2 ? oak : [113, 109, 96]);
        poly(c, [[x - 3, y - h + 1], [x - 6, y - h - 4], [x - 2, y - h - 11], [x + 1, y - h - 4]], '#8b8b7c', '#383831', 0.85);
        M.line(c, [[x - 2, y - h - 10], [x - 3.5, y - h - 1]], '#d3c8ac', 0.76);
        M.rivet(c, x - 2.8, y - h + 3);
      }
      // A round shield propped at the foot.
      const [sx, sy] = P(0.3, 0.3);
      c.fillStyle = lin(c, sx - 7, sy - 12, sx + 8, sy, [[0, '#a35f41'], [1, '#40261f']], '#70412d');
      c.beginPath();
      c.ellipse(sx, sy - 9, 7, 9, -0.3, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#8b8170';
      c.lineWidth = 1.4;
      c.stroke();
      for (const z of [-14, -11, -7, -4]) M.line(c, [[sx - 5, sy + z], [sx + 5, sy + z + 1]], '#db9a655e', 0.75);
      for (const [x, y] of [[-5, -12], [4, -15], [5, -6], [-3, -2]]) M.rivet(c, sx + x, sy + y);
      c.fillStyle = '#9b9283';
      c.beginPath();
      c.arc(sx, sy - 9, 2, 0, Math.PI * 2);
      c.fill();
    },
    stand(c, e, S, v) {
      contact(c, 21, 11, 0.66, 2);
      joinery(c, -0.24, -0.24, 0.24, 0.24, 0, 6, oak, v);
      joinery(c, -0.05, -0.05, 0.05, 0.05, 6, 50, darkOak, v);
      straps(c, -2, -12, 4, 3);
      c.fillStyle = lin(c, -11, 0, 11, 0, [[0, '#8c877c'], [0.4, '#b5ae9e'], [1, '#4d4a44']], '#7b776d');
      c.beginPath();
      c.moveTo(-11, -44);
      c.lineTo(11, -44);
      c.lineTo(9, -26);
      c.quadraticCurveTo(0, -20, -9, -26);
      c.closePath();
      c.fill();
      for (const [x, y] of [[-8, -42], [7, -42], [-6, -31], [6, -31]]) M.rivet(c, x, y);
      M.line(c, [[-7, -26], [0, -23], [7, -26]], '#bcb09a', 1.1);
      M.line(c, [[-3, -38], [2, -40], [5, -39]], '#d5c7ac82', 0.73);
      grain(c, 0, -35, 14, 15, v, 22, '#d0b99846', '#35292255');
      c.fillStyle = lin(c, -5, -53, 9, -50, [[0, '#a7a092'], [1, '#494a44']], '#77746a');
      c.beginPath();
      c.ellipse(0, -53, 6, 6.5, 0, 0, Math.PI * 2);
      c.fill();
      M.line(c, [[-4.1, -52.8], [-0.3, -52.25], [3.9, -53]], '#282824', 1.65);
      M.line(c, [[-3.1, -51.75], [0, -51.35], [3.05, -51.8]], '#b6a58a', 0.6);
    },
    millstone(c, e, S, v) {
      contact(c, 31, 15, 0.69, 3);
      const stone = [119, 111, 92];
      cylinder(c, 0.39, 0, 11, stone, 17);
      c.save();
      c.beginPath(); c.ellipse(0, -11, 17.4, 8.7, 0, 0, Math.PI * 2); c.clip();
      grain(c, 0, -11, 36, 17, v, 95, '#e8d5a861', '#30261b6a');
      for (let i = 0; i < 10; i++) {
        const at = t => [Math.cos(t + i * Math.PI / 5), Math.sin(t + i * Math.PI / 5)];
        const a = at(0), b = at(0.17), d = at(0.45);
        M.line(c, [[a[0] * 5, -11 + a[1] * 2.5], [b[0] * 10, -11 + b[1] * 5], [d[0] * 17, -11 + d[1] * 8.5]], '#443e32', 1.05);
      }
      c.restore();
      M.oval(c, 0, -11, 5.7, 3.1, '#433f36');
      M.oval(c, 0, -11.4, 3.5, 2.2, '#141914');
      M.line(c, [[-17, -11], [-13, -11.8], [-11, -9.9], [-8, -9]], '#60503d', 1);
    },
    post(c, e, S, v) {
      contact(c, 22, 10, 0.67, 3);
      masonry(c, -0.32, -0.31, 0.32, 0.31, 0, 9, S, v);
      joinery(c, -0.16, -0.16, 0.16, 0.16, 8, 92, oak, v);
      for (const z of [14, 32, 73, 87]) {
        box(c, -0.18, -0.18, 0.18, 0.18, z, z + 3.4, IRON);
        M.rivet(c, ...P(0.025, 0.188, z + 1.5));
      }
      M.line(c, [P(-0.09, 0.16, 89), P(-0.06, 0.16, 78), P(-0.085, 0.16, 61), P(-0.045, 0.16, 45)], '#37271b', 1.4);
      M.line(c, [P(-0.069, 0.16, 88), P(-0.04, 0.16, 78), P(-0.064, 0.16, 61)], '#d2a471a3', 0.7);
    },
    cart(c, e, S, v) {
      const longX = e.axis ? e.axis === 'x' : e.w > e.h;
      c.save();
      if (longX) c.scale(-1, 1);
      contact(c, 58, 25, 0.67, 4);
      for (const t of [-0.53, 0.55]) {
        const [x0, y0] = P(-0.45, t, 10);
        gear(c, x0, y0, 9, darkOak, 12, true);
        metalRod(c, P(-0.45, t, 10), P(0.47, t, 10), 3.2);
      }
      joinery(c, -0.32, -0.77, 0.32, 0.77, 12, 16, darkOak, v);
      joinery(c, -0.42, -0.78, -0.27, 0.78, 13, 31, oak, v);
      joinery(c, -0.28, -0.79, 0.28, -0.65, 13, 29, oak, v);
      for (let i = 0; i < 15; i++) {
        const [x, y] = P((noise(i, v, 1) - 0.5) * 0.55, (noise(v, i, 2) - 0.5) * 1.22, 21 + i % 3 * 3);
        M.stone(c, [[x - 5, y], [x - 2, y - 5], [x + 3, y - 6], [x + 6, y - 1], [x + 2, y + 2]], i * 54 + v, [rgba(S, 31), rgba(S, 1), rgba(S, -26)]);
      }
      joinery(c, 0.27, -0.79, 0.42, 0.79, 13, 31, oak, v);
      joinery(c, -0.28, 0.65, 0.28, 0.79, 13, 27, darkOak, v);
      for (const t of [-0.53, 0.55]) {
        const [x, y] = P(0.46, t, 10);
        gear(c, x, y, 10.1, [83, 68, 51], 12, true);
        straps(c, ...P(0.43, t, 26), 5, 9);
      }
      for (const x of [-0.26, 0.26]) joinery(c, x - 0.05, 0.72, x + 0.05, 1.18, 14, 18, oak, v);
      c.restore();
    },
    pool(c, e, S, v) {
      const a = e.w * 0.5, b = e.h * 0.5, k = 0.23;
      const bed = [P(-a, -b), P(a, -b), P(a, b), P(-a, b)];
      contact(c, (a + b) * 39, (a + b) * 17, 0.53, 4);
      poly(c, bed, lin(c, -a * 32, -b * 14, b * 32, a * 16, [[0, '#537773'], [0.45, '#2b5051'], [1, '#172e34']], '#315555'), '#1a2828', 2);
      c.save();
      poly(c, bed); c.clip();
      for (let i = 0; i < 49; i++) {
        const x = (noise(i, v, 1) - 0.5) * 2 * a, y = (noise(v, i, 2) - 0.5) * 2 * b;
        const [px, py] = P(x, y), w = 3 + noise(i, v, 3) * 17;
        M.line(c, [[px - w, py], [px - w * 0.3, py - 1], [px + w * 0.75, py - 0.8]], i % 5 ? '#9cc3a653' : '#c0daca99', 0.65);
      }
      c.restore();
      for (const y of [-b, b - k]) masonry(c, -a, y, a, y + k, 0, 7, S, v);
      for (const x of [-a, a - k]) {
        for (let j = 0; j < Math.ceil(b * 4); j++) {
          const y = -b + k + (2 * b - k * 2) * j / Math.ceil(b * 4);
          const length = (2 * b - k * 2) / Math.ceil(b * 4);
          box(c, x, y + 0.012, x + k, y + length, 0, 7, S.map(q => q + noise(j, v) * 23 - 13));
          if (j % 2 === 0) M.line(c, [P(x + 0.02, y + 0.1, 7), P(x + 0.09, y + 0.22, 7), P(x + 0.16, y + 0.16, 7)], '#516653', 1.65);
        }
      }
    },
    // ------------------------------------------------------------ house interiors
    bar(c, e, S, v) {
      const a = e.w >= 3 ? 1.34 : 0.79;
      contact(c, 71, 24, 0.69, 4);
      for (const x of [-a * 0.65, 0, a * 0.65]) {
        c.save(); c.translate(...P(x, -0.65, 0)); barrel(c, darkOak, v, 30); c.restore();
      }
      joinery(c, -a, -0.26, a, 0.34, 3, 34, darkOak, v);
      for (let i = 0; i < 5; i++) {
        const x = -a + (i + 0.5) * 2 * a / 5;
        joinery(c, x - 0.055, 0.34, x + 0.055, 0.39, 3, 34, oak, v);
        M.rivet(c, ...P(x, 0.40, 15));
      }
      joinery(c, -a - 0.07, -0.32, a + 0.07, 0.41, 33, 39, oak, v);
      for (const [x, y] of [[-a * 0.6, 0.08], [-a * 0.36, 0.09], [a * 0.14, -0.07], [a * 0.76, 0.18]]) {
        const [px, py] = P(x, y, 39);
        cylinderAt(c, px, py, 0.09, 8, [145, 137, 112]);
        M.oval(c, px, py - 8, 3.2, 1.5, '#584737');
        M.line(c, [[px + 3, py - 7], [px + 6, py - 6], [px + 5, py - 3], [px + 3, py - 2]], '#b6a686', 0.95);
      }
    },
    keyBoard(c, e, S, v) {
      joinery(c, -0.73, -0.18, 0.73, -0.02, 50, 77, darkOak, v);
      for (let i = 0; i < 5; i++) {
        const [x, y] = P(-0.49 + i * 0.24, 0, 68 - i % 2 * 4);
        M.rivet(c, x, y);
        c.beginPath(); c.ellipse(x, y + 3, 2, 2, 0, 0, Math.PI * 2);
        c.strokeStyle = '#d0ae62'; c.lineWidth = 0.9; c.stroke();
        M.line(c, [[x, y + 5], [x, y + 13], [x + 2.5, y + 13], [x + 2.5, y + 11]], '#c09e58', 1);
      }
    },
    hearth(c, e, S, v) {
      fireplace(c, S, v, false);
    },
    oven(c, e, S, v) {
      fireplace(c, S, v, true);
    },
    trestle(c, e, S, v) {
      contact(c, 70, 30, 0.68, 4);
      for (const x of [-0.58, 0.58]) {
        joinery(c, x - 0.075, -0.35, x + 0.075, 0.35, 2, 28, darkOak, v);
        joinery(c, x - 0.16, -0.37, x + 0.16, 0.37, 0, 4, oak, v);
      }
      joinery(c, -0.67, -0.055, 0.67, 0.055, 11, 16, darkOak, v);
      joinery(c, -0.78, -0.36, 0.78, 0.36, 27, 33, oak, v);
      for (const x of [-0.58, 0.58]) for (const y of [-0.23, 0.23]) M.rivet(c, ...P(x, y, 33));
      for (const [x, y] of [[-0.42, -0.12], [0.42, 0.09]]) {
        const [px, py] = P(x, y, 33);
        M.oval(c, px, py, 7.3, 4.1, '#4b3929');
        M.oval(c, px, py - 0.6, 6.1, 3.2, '#c3a97b');
        M.oval(c, px, py - 0.2, 4.3, 2.1, '#7b6244');
      }
      wax(c, ...P(0, -0.19, 33), 7, v);
      for (const x of [-0.56, 0.4]) joinery(c, x - 0.065, 0.57, x + 0.065, 0.82, 0, 13, darkOak, v);
      joinery(c, -0.72, 0.55, 0.55, 0.84, 13, 17, oak, v);
      const [x, y] = P(0.82, 0.64);
      c.save(); c.translate(x, y);
      for (const [dx, dy] of [[-5, -1], [4, -2], [1, 4]]) metalRod(c, [dx, dy], [dx * 0.8, dy - 14], 2.2, oak);
      cylinder(c, 0.17, 12, 16, oak, 4);
      c.restore();
    },
    loftStair(c, e, S, v) {
      contact(c, 62, 24, 0.65, 3);
      for (let i = 0; i < 8; i++) joinery(c, -0.76 + i * 0.18, -0.46, 0.76, 0.36, i * 6.4, i * 6.4 + 6.4, oak, v + i);
      for (const i of [0, 3, 7]) {
        const x = -0.74 + i * 0.2, z = (i + 1) * 6.4;
        joinery(c, x - 0.052, 0.32, x + 0.052, 0.43, z, z + 25, darkOak, v);
        M.rivet(c, ...P(x, 0.43, z + 21));
      }
      metalRod(c, P(-0.76, 0.4, 29), P(0.72, 0.4, 77), 4.6, oak);
    },
    bed(c, e, S, v) {
      paintBed(c, v, 0, [132, 75, 58]);
    },
    guestTable(c, e, S, v) {
      contact(c, 41, 19, 0.68, 3);
      smallTable(c, v);
      book(c, -0.12, -0.04, 29, [82, 105, 80], false);
      wax(c, ...P(0.25, -0.13, 29), 8, v);
      c.save(); c.translate(...P(0.26, 0.58));
      for (const x of [-0.15, 0.15]) joinery(c, x - 0.05, -0.17, x + 0.05, -0.07, 0, 34, darkOak, v);
      joinery(c, -0.21, -0.17, 0.21, 0.18, 12, 16, oak, v);
      joinery(c, -0.21, -0.17, 0.21, -0.07, 27, 34, oak, v);
      c.restore();
    },
    washstand(c, e, S, v) {
      contact(c, 30, 13, 0.66, 3);
      smallTable(c, v);
      const [x, y] = P(0.06, 0.02, 29);
      M.oval(c, x, y, 13, 6, '#514f40');
      M.oval(c, x - 1, y - 3, 12, 5.1, '#c1b899');
      M.oval(c, x - 1, y - 3, 9.5, 3.7, '#45645e');
      M.line(c, [[x - 6, y - 4], [x - 1, y - 5], [x + 4, y - 4]], '#b7c9ae', 1);
      cylinderAt(c, ...P(-0.25, -0.23, 29), 0.087, 9, [142, 111, 63]);
      poly(c, [P(-0.28, 0.20, 29), P(-0.12, 0.23, 29), P(-0.12, 0.32, 20), P(-0.29, 0.32, 21)], '#bbab82', '#6e6048');
    },
    shutter(c, e, S, v) {
      masonry(c, -0.62, -0.06, 0.62, 0.12, 24, 62, S, v);
      const tint = '#647d78';
      poly(c, [P(-0.45, 0.13, 30), P(0.45, 0.13, 30), P(0.45, 0.13, 59), P(-0.45, 0.13, 59)], tint, '#262d28', 2);
      for (const side of [-1, 1]) {
        const left = side < 0 ? -0.54 : 0.04, right = side < 0 ? -0.04 : 0.54;
        joinery(c, left, 0.14, right, 0.25, 30, 59, [104, 86, 59], v);
        for (const z of [35, 53]) straps(c, ...P(left + 0.07, 0.26, z), 8, 2.4);
      }
      M.line(c, [P(0, 0.24, 31), P(0, 0.24, 59)], '#a1beb052', 1.65);
      box(c, -0.65, -0.06, 0.65, 0.31, 24, 28, S);
    },
    // ------------------------------------------------------------ mill and water
    waterwheel(c, e, S, v) {
      contact(c, 74, 30, 0.64, 4);
      masonry(c, -1.02, -0.54, 1.0, -0.24, 0, 70, S, v);
      metalRod(c, P(0.2, -0.38, 42), P(0.2, 0.68, 42), 8, IRON);
      box(c, -1.06, -0.58, 1.04, -0.22, 68, 74, S);
      const [x, y] = P(0.2, 0.60, 42);
      gear(c, x, y, 39, [121, 82, 48], 19, true);
      M.oval(c, x, y, 6.5, 7, '#756a54');
      M.rivet(c, x, y);
      for (let i = 0; i < 10; i++) M.line(c, [[x - 17 + i * 3, y + 33], [x - 16 + i * 3, y + 41 + i % 2 * 4]], '#7fa7a05c', 0.9);
      chain(c, x - 38, y - 20, 12);
    },
    drive(c, e, S, v) {
      contact(c, 67, 27, 0.68, 4);
      for (const x of [-0.69, 0.64]) {
        masonry(c, x - 0.17, -0.34, x + 0.17, 0.27, 0, 9, S, v);
        joinery(c, x - 0.15, -0.17, x + 0.15, 0.16, 8, 46, darkOak, v);
      }
      metalRod(c, P(-0.9, 0.02, 35), P(0.92, 0.02, 35), 6, [92, 78, 61]);
      gear(c, ...P(-0.43, 0.22, 36), 25, [113, 90, 63], 14);
      gear(c, ...P(0.62, 0.21, 25), 14, [94, 88, 69], 11);
    },
    shaftGear(c, e, S, v) {
      contact(c, 29, 13, 0.62, 2);
      joinery(c, -0.32, -0.25, 0.32, 0.25, 0, 5, darkOak, v);
      joinery(c, -0.09, -0.1, 0.09, 0.1, 4, 34, oak, v);
      gear(c, 2, -26, 18, [106, 85, 62], 13);
    },
    hopper(c, e, S, v) {
      contact(c, 61, 25, 0.61, 3);
      for (const x of [-0.60, 0.59]) joinery(c, x - 0.09, 0.08, x + 0.09, 0.27, 0, 49, darkOak, v);
      const rim = [P(-0.64, -0.35, 63), P(0.64, -0.35, 63), P(0.64, 0.35, 63), P(-0.64, 0.35, 63)];
      const front = [rim[3], rim[2], P(0.19, 0.16, 38), P(-0.19, 0.16, 38)];
      poly(c, [rim[1], rim[2], P(0.19, 0.16, 38), P(0.19, -0.12, 38)], '#503525', '#2d241d');
      poly(c, front, lin(c, 0, -65, 0, -33, [[0, '#ac7c4c'], [1, '#603c27']], '#855632'), '#392a20');
      poly(c, rim, '#3c2c24', '#c38d51', 2);
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        M.line(c, [P(-0.64 + t * 1.28, 0.35, 62), P(-0.19 + t * 0.38, 0.16, 38)], i % 2 ? '#4b3329' : '#c08e5b', 1.1);
      }
      poly(c, [P(-0.20, 0.16, 39), P(0.20, 0.16, 39), P(0.61, 0.69, 8), P(0.21, 0.69, 8)], '#8b6340', '#30261f', 2);
      for (const d of [-0.20, 0.20]) metalRod(c, P(d, 0.16, 41), P(d + 0.41, 0.69, 10), 3.2, oak);
      straps(c, ...P(-0.135, 0.17, 38), 8.6, 4.5);
    },
    sluice(c, e, S, v) {
      contact(c, 63, 24, 0.66, 3);
      for (const x of [-0.7, 0.7]) {
        masonry(c, x - 0.18, -0.30, x + 0.18, 0.26, 0, 11, S, v);
        joinery(c, x - 0.11, -0.12, x + 0.11, 0.13, 9, 58, oak, v);
      }
      joinery(c, -0.65, -0.08, 0.65, 0.08, 9, 39, [88, 79, 58], v);
      for (const x of [-0.42, -0.16, 0.16, 0.42]) M.line(c, [P(x, 0.085, 10), P(x, 0.085, 38)], '#342f28', 0.95);
      joinery(c, -0.80, -0.16, 0.80, 0.15, 55, 62, darkOak, v);
      for (const z of [15, 34]) {
        metalRod(c, P(-0.72, 0.15, z), P(0.73, 0.15, z), 3, [80, 73, 58]);
        for (const x of [-0.52, 0, 0.52]) M.rivet(c, ...P(x, 0.16, z));
      }
      chain(c, 0, -57, 7);
      gear(c, ...P(0.19, 0.18, 58), 10, [104, 90, 65], 10);
    },
    cellBars(c, e, S, v) {
      const a = e.w > 1 ? 1.26 : 0.55;
      contact(c, 68, 22, 0.63, 3);
      masonry(c, -a, -0.25, a, 0.18, 0, 7, S, v);
      for (const x of [-a, a]) masonry(c, x - 0.12, -0.28, x + 0.12, 0.20, 0, 62, S, v);
      for (let i = 0; i < 10; i++) {
        const x = -a + a * 2 * i / 9;
        metalRod(c, P(x, 0.10, 7), P(x, 0.10, 59), 2.2, [73, 67, 53]);
      }
      for (const z of [18, 51, 61]) metalRod(c, P(-a, 0.14, z), P(a, 0.14, z), 3.4, [69, 61, 48]);
      const [x, y] = P(0.10, 0.22, 29);
      straps(c, x - 4, y - 2, 8, 8);
      chain(c, x + 7, y, 5);
    },
    redEngine(c, e, S, v) {
      contact(c, 87, 30, 0.77, 4);
      masonry(c, -1.23, -0.66, 1.23, 0.67, 0, 13, S.map(x => x - 12), v);
      for (const x of [-0.99, 0.99]) {
        joinery(c, x - 0.13, -0.36, x + 0.13, -0.07, 13, 98, [118, 63, 43], v);
        for (const z of [24, 70, 89]) straps(c, ...P(x - 0.1, -0.06, z), 6.8, 5);
      }
      joinery(c, -1.19, -0.40, 1.19, -0.03, 94, 106, [103, 53, 39], v);
      metalRod(c, P(-0.98, 0.26, 49), P(1.0, 0.26, 49), 7.8, [99, 74, 56]);
      gear(c, ...P(-0.18, 0.22, 57), 37, [151, 68, 45], 20);
      gear(c, ...P(0.92, 0.37, 31), 19, [124, 92, 64], 12);
      for (const x of [-0.87, 0.86]) chain(c, ...P(x, 0.31, 95), 12);
      const [px, py] = P(-0.12, 0.74, 15);
      M.oval(c, px, py, 21, 6, '#532723');
      M.oval(c, px + 2, py - 1, 15, 2, '#a7462b');
      for (let i = 0; i < 7; i++) M.oval(c, px - 14 + i * 4, py - i % 3, 1.2, 0.65, '#d77f4b');
    },
    pump(c, e, S, v) {
      contact(c, 55, 21, 0.65, 3);
      masonry(c, -0.65, -0.38, 0.65, 0.38, 0, 8, S, v);
      cylinder(c, 0.28, 8, 33, [76, 104, 94], 8);
      cylinder(c, 0.31, 31, 38, [98, 120, 103], 8);
      pipework(c, [P(-0.88, 0.17, 4), P(-0.56, 0.17, 4), P(-0.52, 0.17, 22), P(0.04, 0.17, 22)], 8.4);
      metalRod(c, P(0, 0, 37), P(0, 0, 60), 4, [103, 119, 111]);
      metalRod(c, P(-0.21, 0, 57), P(0.67, 0.29, 72), 5, [117, 91, 61]);
      M.rivet(c, ...P(0, 0, 59));
    },
    pipe(c, e, S, v) {
      contact(c, 59, 23, 0.60, 3);
      pipework(c, [P(-0.92, -0.16, 8), P(-0.46, -0.16, 8), P(-0.46, -0.16, 38), P(0.56, -0.16, 38), P(0.76, 0.38, 28), P(0.76, 0.38, 5)], 9);
      gear(c, ...P(0.32, -0.16, 50), 8, [100, 107, 86], 10);
    },
    // ------------------------------------------------------------ cloisters and archives
    choirStall(c, e) {
      bench(c, e, [108, 72, 42], true);
    },
    choirDais(c, e, S, v) {
      contact(c, 70, 28, 0.61, 4);
      masonry(c, -0.90, -0.53, 0.90, 0.62, 0, 6, S, v);
      masonry(c, -0.78, -0.42, 0.78, 0.44, 6, 12, S, v);
      for (const x of [-0.52, 0.52]) masonry(c, x - 0.13, -0.23, x + 0.13, 0.23, 12, 35, S, v);
      box(c, -0.78, -0.32, 0.78, 0.32, 34, 42, S.map(x => x + 30));
      textile(c, -0.28, -0.30, 0.29, 0.38, 43, [129, 64, 47], v, 25);
      for (const x of [-0.54, 0.53]) wax(c, ...P(x, -0.08, 42), 9, v);
      book(c, 0, 0, 43, [108, 64, 46], true);
    },
    writingDesk(c, e, S, v) {
      contact(c, 45, 18, 0.65, 3);
      smallTable(c, v);
      book(c, -0.1, 0.025, 29, [90, 64, 42], true);
      cylinderAt(c, ...P(0.30, -0.10, 29), 0.057, 5, [71, 80, 74]);
      const [x, y] = P(0.30, -0.10, 34);
      poly(c, [[x, y], [x - 1, y - 8], [x + 4, y - 16], [x + 4, y - 9]], '#d9c196', '#826a52', 0.8);
      wax(c, ...P(-0.28, -0.20, 29), 9, v);
    },
    bookPress(c, e, S, v) {
      paintPress(c, v, false);
    },
    sealedPress(c, e, S, v) {
      paintPress(c, v, true);
    },
    catafalque(c, e, S, v) {
      contact(c, 68, 29, 0.68, 4);
      masonry(c, -0.91, -0.46, 0.91, 0.46, 0, 8, S, v);
      joinery(c, -0.82, -0.38, 0.82, 0.38, 8, 25, darkOak, v);
      for (const x of [-0.72, 0.72]) straps(c, ...P(x, 0.38, 22), 6, 9);
      box(c, -0.72, -0.31, 0.72, 0.31, 25, 40, [84, 63, 53]);
      textile(c, -0.72, -0.345, 0.72, 0.39, 41, [90, 52, 65], v, 22);
      for (const x of [-0.72, 0.72]) for (const y of [-0.47, 0.47]) {
        const [px, py] = P(x, y, 10);
        metalRod(c, [px, py], [px, py - 19], 1.6, brass);
        wax(c, px, py - 19, 8, v);
      }
    },
    bellFrame(c, e, S, v) {
      const wide = e.attached ? 1.15 : 0.87;
      contact(c, 76, 30, 0.68, 4);
      for (const x of [-wide, wide]) {
        masonry(c, x - 0.23, -0.48, x + 0.23, 0.40, 0, 10, S, v);
        joinery(c, x - 0.13, -0.29, x + 0.13, 0.17, 9, 114, oak, v);
        const inward = x - Math.sign(x) * 0.49;
        metalRod(c, P(x, 0.18, 73), P(inward, 0.18, 109), 5.4, darkOak);
        straps(c, ...P(x - 0.10, 0.18, 105), 7, 5);
        straps(c, ...P(x - 0.10, 0.18, 24), 7, 5);
      }
      joinery(c, -wide - 0.23, -0.35, wide + 0.23, 0.26, 111, 124, oak, v);
      for (const x of [-wide, 0, wide]) straps(c, ...P(x - 0.06, 0.27, 117), 6, 6);
      if (!e.attached) {
        gear(c, ...P(0.12, 0.01, 95), 18, darkOak, 14, true);
        chain(c, ...P(0.28, 0.14, 86), 16);
      }
    },
    // ------------------------------------------------------------ quarry, garrison and bakehouse
    quarryFace(c, e, S, v) {
      const a = e.w > 1 ? 1.31 : 0.57;
      contact(c, 76, 26, 0.68, 3);
      for (let i = 0; i < 6; i++) {
        const left = -a + i * a / 3, right = left + a / 3,
          h = 30 + noise(i, v) * 25 + (i < 3 ? 13 : 0),
          y = 0.14 + noise(i, v, 4) * 0.25,
          stone = S.map(x => x + (noise(i, v, 2) - 0.32) * 22);
        const q = (x, z) => P(x, y, z);
        box(c, left, -0.45, right, y, 0, h, stone);
        const face = [q(left, 0), q(right, 0), q(right, h), q(left, h)];
        c.save(); poly(c, face); c.clip();
        const [px, py] = q((left + right) / 2, h / 2);
        grain(c, px, py, (right - left) * 41, h, v + i * 19, 110, '#dabf946f', '#3b30256a');
        for (let j = 0; j < 5; j++) {
          const z = j * 7.1 + (i % 3) * 2 + 3;
          const segments = [q(left, z), q(left * 0.57 + right * 0.43, z + 1.2), q(right, z + (j % 2 ? 0.7 : -1.6))];
          M.line(c, segments, j % 2 ? '#5946389e' : '#cbb38a70', 1.2);
        }
        for (let j = 0; j < 9; j++) {
          const z = h - 6 - j * 3.2, x = left * 0.5 + right * 0.5;
          M.line(c, [q(x - 0.053, z - 1), q(x + 0.06, z + 0.8)], '#dfbb818f', 0.7);
        }
        c.restore();
      }
      masonry(c, -0.62, 0.43, -0.15, 0.71, 0, 14, S, v);
      masonry(c, 0.08, 0.31, 0.53, 0.68, 0, 10, S, v + 1);
      for (let i = 0; i < 11; i++) {
        const x = (noise(i, v) - 0.5) * a * 2.17, y = 0.38 + noise(v, i, 8) * 0.45;
        const [px, py] = P(x, y);
        M.stone(c, [[px - 2.8, py], [px, py - 3], [px + 3, py - 1.5], [px + 3, py + 1], [px - 1, py + 1.5]], i + v * 31, [rgba(S, 42), rgba(S, 12), rgba(S, -21)]);
      }
    },
    hoist(c, e, S, v) {
      contact(c, 69, 25, 0.67, 3);
      for (const x of [-0.73, 0.72]) joinery(c, x - 0.11, -0.15, x + 0.11, 0.15, 0, 79, oak, v);
      joinery(c, -0.92, -0.21, 0.92, 0.21, 75, 86, darkOak, v);
      for (const x of [-0.67, 0.67]) {
        metalRod(c, P(x, 0.15, 52), P(x * 0.42, 0.15, 76), 4.4, oak);
        straps(c, ...P(x - 0.08, 0.22, 81), 5.8, 5.2);
      }
      gear(c, ...P(-0.47, 0.18, 54), 14, [112, 80, 47], 12, true);
      chain(c, ...P(0.18, 0.09, 78), 12);
      masonry(c, -0.25, -0.15, 0.48, 0.42, 7, 27, S, v);
      metalRod(c, P(-0.21, 0.31, 27), P(0.24, 0.12, 36), 1.1);
      metalRod(c, P(0.45, 0.28, 27), P(0.24, 0.12, 36), 1.1);
    },
    sledge(c, e, S, v) {
      contact(c, 57, 23, 0.68, 3);
      for (const y of [-0.30, 0.30]) joinery(c, -0.83, y - 0.07, 0.84, y + 0.07, 0, 6, oak, v);
      joinery(c, -0.70, -0.41, 0.69, 0.41, 6, 11, darkOak, v);
      masonry(c, -0.53, -0.24, 0.49, 0.24, 11, 34, S, v);
      for (const x of [-0.36, 0.34]) {
        metalRod(c, P(x, -0.32, 34), P(x, 0.32, 34), 2.1, brass);
        metalRod(c, P(x, 0.32, 34), P(x, 0.41, 9), 2.1, brass);
      }
    },
    bunks(c, e, S, v) {
      paintBed(c, v, 0, [91, 99, 72]);
      paintBed(c, v, 31, [104, 98, 73]);
      for (const x of [-0.84, 0.75]) for (const y of [-0.34, 0.34]) joinery(c, x - 0.045, y - 0.05, x + 0.045, y + 0.05, 0, 61, darkOak, v);
      for (const z of [13, 25, 37, 49]) joinery(c, 0.27, 0.37, 0.53, 0.42, z, z + 2, oak, v);
      for (const x of [0.25, 0.55]) joinery(c, x - 0.03, 0.35, x + 0.03, 0.45, 0, 54, oak, v);
    },
    signalDesk(c, e, S, v) {
      contact(c, 63, 25, 0.68, 3);
      joinery(c, -0.78, -0.27, 0.78, -0.1, 27, 73, darkOak, v);
      for (const x of [-0.5, 0, 0.5]) {
        const points = [P(x - 0.16, -0.09, 62), P(x + 0.16, -0.09, 62), P(x + 0.16, -0.09, 37), P(x, -0.09, 32), P(x - 0.16, -0.09, 37)];
        poly(c, points, x < 0 ? '#8f4637' : x > 0 ? '#8f814e' : '#5e7461', '#322b23', 0.9);
        M.line(c, [P(x, -0.087, 57), P(x, -0.087, 41)], '#ccb487', 1.2);
      }
      smallTable(c, v, 0.69);
      book(c, -0.19, 0.02, 29, [116, 56, 38], true);
      wax(c, ...P(0.35, -0.05, 29), 8, v);
    },
    kneadingTrough(c, e, S, v) {
      contact(c, 57, 22, 0.67, 3);
      trough(c, 0.83, 0.35, v);
      for (const [x, y] of [[-0.32, 0], [0.12, -0.07], [0.44, -0.08]]) {
        const [px, py] = P(x, y, 24);
        M.oval(c, px, py, 7.7, 4, '#a28556');
        M.oval(c, px - 1, py - 1.2, 7.1, 3.4, '#c4aa78');
      }
      metalRod(c, P(-0.74, 0.02, 26), P(-0.19, 0.23, 28), 4, oak);
    },
    flourBin(c, e, S, v) {
      contact(c, 33, 15, 0.67, 3);
      trough(c, 0.44, 0.36, v);
      poly(c, [P(-0.37, -0.29, 24), P(0.36, -0.25, 24), P(0.36, 0.27, 24), P(-0.37, 0.26, 24)], '#c1a97b', '#84704f');
      grain(c, 0, -24, 24, 12, v, 26, '#fff0bd70', '#6e533d59');
      M.oval(c, ...P(0.09, 0.04, 25), 5.2, 2.7, '#8a6847');
      metalRod(c, P(0.16, 0.01, 25), P(0.47, -0.18, 27), 2.2, oak);
      for (let i = 0; i < 18; i++) {
        const [x, y] = P(noise(i, v, 1) * 0.75, noise(i, v, 2) * 0.75);
        M.oval(c, x, y, 0.8 + i % 3 * 0.43, 0.76, '#bbad8a9e');
      }
    },
    // ------------------------------------------------------------ adventure evidence
    testimony(c, e, S, v) {
      contact(c, 27, 12, 0.63, 2);
      masonry(c, -0.35, -0.25, 0.35, 0.25, 0, 11, S, v);
      joinery(c, -0.36, -0.27, 0.36, 0.27, 11, 18, darkOak, v);
      book(c, -0.06, 0.02, 18, [103, 65, 40], false);
      for (let i = 0; i < 3; i++) {
        const [x, y] = P(-0.14 + i * 0.17, -0.14, 28 + i * 0.8);
        M.oval(c, x, y, 6.8, 2.4, i % 2 ? '#ceb783' : '#e1c88d');
        M.line(c, [[x, y - 2], [x, y + 2]], '#8b4339', 1.45);
      }
      M.oval(c, ...P(0.13, 0.15, 25), 3, 1.9, '#b45239');
    },
    hearing(c, e, S, v) {
      contact(c, 52, 21, 0.65, 3);
      masonry(c, -0.71, -0.31, 0.71, 0.32, 0, 6, S, v);
      joinery(c, -0.67, -0.27, 0.67, 0.29, 6, 31, darkOak, v);
      joinery(c, -0.77, -0.36, 0.77, 0.37, 30, 35, oak, v);
      book(c, 0, 0.04, 35, [114, 59, 46], true);
      for (const x of [-0.46, 0.46]) book(c, x, -0.08, 35, [89, 84, 70], false);
      metalRod(c, P(0, 0.32, 11), P(0, 0.32, 25), 2, brass);
      metalRod(c, P(-0.13, 0.32, 21), P(0.13, 0.32, 21), 1.5, brass);
      for (const x of [-0.13, 0.13]) M.oval(c, ...P(x, 0.32, 17), 3.1, 1.3, '#ad9265');
    },
    beacon(c, e, S, v) {
      contact(c, 35, 14, 0.66, 2);
      masonry(c, -0.36, -0.36, 0.36, 0.36, 0, 9, S, v);
      for (const x of [-0.31, 0.31]) joinery(c, x - 0.05, -0.05, x + 0.05, 0.05, 9, 40, darkOak, v);
      cylinder(c, 0.32, 37, 44, [83, 75, 55], 12);
      M.oval(c, 0, -44, 13.6, 5.8, '#2a241b');
      for (let i = 0; i < 9; i++) M.oval(c, -8 + i * 2, -44 + i % 3, 2.7, 1.5, i % 2 ? '#a64c27' : '#6a3b25');
      if (e.lit) for (const x of [-5, 3]) M.flame(c, x, -44, 17 + x * 0.5);
      chain(c, 12, -42, 6);
    },
    floodPlan(c, e, S, v) {
      contact(c, 37, 16, 0.65, 3);
      smallTable(c, v, 0.51);
      poly(c, [P(-0.40, -0.25, 30), P(0.42, -0.25, 30), P(0.39, 0.25, 30), P(-0.39, 0.22, 30)], '#c2a876', '#614c34', 0.8);
      M.line(c, [P(-0.34, 0.10, 31), P(-0.17, -0.13, 31), P(0.09, -0.12, 31), P(0.09, 0.13, 31), P(0.34, 0.13, 31)], '#557b72', 2.4);
      for (const [x, y] of [[-0.17, -0.13], [0.09, 0.02], [0.27, 0.13]]) M.oval(c, ...P(x, y, 31), 2.75, 1.6, '#904b33');
      metalRod(c, P(-0.38, -0.23, 31), P(-0.38, 0.20, 31), 1.7, brass);
    },
    watchRoster(c, e, S, v) {
      contact(c, 30, 13, 0.63, 2);
      joinery(c, -0.1, -0.11, 0.1, 0.12, 0, 53, oak, v);
      joinery(c, -0.36, -0.14, 0.36, 0.12, 19, 48, darkOak, v);
      poly(c, [P(-0.29, 0.127, 23), P(0.27, 0.127, 23), P(0.28, 0.127, 44), P(-0.29, 0.127, 44)], '#c3a676', '#5b4332', 0.8);
      for (let i = 0; i < 6; i++) {
        const z = 41 - i * 2.7;
        M.line(c, [P(-0.24, 0.13, z), P(0.03, 0.13, z)], '#674f3e', 0.68);
        M.line(c, [P(0.10, 0.13, z), P(0.21, 0.13, z)], i === 4 ? '#984735' : '#674f3e', 0.75);
      }
      for (const x of [-0.25, 0.25]) M.rivet(c, ...P(x, 0.13, 44));
    },
    // ------------------------------------------------------------ small things
    bones(c, e, S, v) {
      const n = 2 + (v % 3);
      for (let i = 0; i < n; i++) {
        const a = noise(i, e.seed, 1) * Math.PI,
          [x, y] = P((noise(e.seed, i, 2) - 0.5) * 0.5, (noise(i, e.seed, 3) - 0.5) * 0.5, 0),
          l = 7 + noise(i, e.seed, 4) * 5;
        bone(c, x - Math.cos(a) * l, y - Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5, 1.6);
      }
      if (v === 3) {
        c.fillStyle = rgba(BONE, -14);
        for (let i = 0; i < 6; i++) c.fillRect(-6 + noise(i, e.seed, 8) * 12, -2 + noise(e.seed, i, 9) * 5, 2, 1.5);
      }
    },
    skull(c, e, S, v) {
      skull(c, 0, -4, 1.05, (v - 1.5) * 0.5);
      if (v % 2) bone(c, -10, 2, 6, 5, 1.5);
    },
    stones(c, e, S, v) {
      for (let i = 0; i < 4 + v; i++) {
        const x = (noise(i, e.seed, 1) - 0.5) * 0.6,
          y = (noise(e.seed, i, 2) - 0.5) * 0.6,
          s = 0.05 + noise(i, e.seed, 3) * 0.09;
        const [px, py] = P(x, y), w = s * 44, h = 2 + s * 40;
        M.shadow(c, px + 1, py + 0.5, w + 2, 2.4);
        M.stone(c, [[px - w, py], [px - w * 0.7, py - h * 0.55], [px - 1, py - h],
          [px + w * 0.69, py - h * 0.85], [px + w, py - 1], [px + w * 0.12, py + 2]],
          i * 41 + e.seed, [rgba(S, 26), rgba(S, 2), rgba(S, -23)]);
      }
    },
    candles(c, e, S, v) {
      contact(c, 19, 8, 0.49, 1);
      M.oval(c, 0, 0, 12, 5.8, '#412f22');
      M.oval(c, -1, -0.5, 10.6, 4.8, '#8b6340');
      M.oval(c, 0, 0, 8.7, 3.8, '#76563c');
      for (const [x, y, h] of candleSpots(e, v).sort((a, b) => a[1] - b[1])) wax(c, x, y, h, v);
    },
    straw(c, e, S, v) {
      contact(c, 28, 10, 0.24, 1);
      for (let i = 0; i < 36; i++) {
        const [x, y] = P((noise(i, v, 1) - 0.5) * 0.78, (noise(v, i, 2) - 0.5) * 0.76);
        const angle = noise(i, v, 3) * Math.PI, dx = Math.cos(angle) * 7, dy = Math.sin(angle) * 2 - 1;
        M.line(c, [[x, y + 0.85], [x + dx, y + dy + 0.85]], '#28231680', 1.1);
        M.line(c, [[x, y], [x + dx * 0.6, y + dy - 1], [x + dx, y + dy]], i % 4 ? '#a28854b8' : '#dac58baa', 0.75);
      }
    },
    cobweb(c, e, S, v, style, height) {
      const z = height - 8, corner = e.corner || 'nw';
      const span = 15 + v * 3, side = corner === 'ne' ? -1 : 1;
      const o = [0, -z], nodes = corner === 'nw'
        ? [[-span, -z + 11], [-6, -z + 34], [9, -z + 31], [span, -z + 11]]
        : [[side * -span, -z + 7], [side * -12, -z + 27], [side * 3, -z + 37], [side * 9, -z + 19]];
      poly(c, [o, ...nodes], '#b6b19a11');
      nodes.forEach(([x, y]) => {
        M.line(c, [[o[0] + 0.7, o[1]], [x + 0.7, y]], '#151c1854', 0.9);
        M.line(c, [o, [x, y]], '#b6ab8c49', 0.65);
      });
      for (let ring = 1; ring < 6; ring++) {
        const t = ring / 5.6;
        c.beginPath();
        let last;
        for (const [x, y] of nodes) {
          const pt = [x * t, o[1] + (y - o[1]) * t];
          if (last) c.quadraticCurveTo((last[0] + pt[0]) / 2, (last[1] + pt[1]) / 2 + t * 5, ...pt);
          else c.moveTo(...pt);
          last = pt;
        }
        c.strokeStyle = ring % 2 ? '#a89f8648' : '#b9ab8c50';
        c.lineWidth = 0.55; c.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const [x, y] = nodes[i % nodes.length], t = 0.25 + noise(i, v) * 0.52;
        M.oval(c, x * t, o[1] + (y - o[1]) * t, 0.9, 0.66, '#a89b814b');
      }
    }
  };
  const candleSpots = (e, v) =>
    Array.from({ length: 3 + (v % 3) }, (_, i) => [
      (noise(i, e.seed, 11) - 0.5) * 16,
      (noise(e.seed, i, 12) - 0.5) * 6,
      4 + noise(i, e.seed, 13) * 9
    ]);
  // Sprite bounds per kind: [left, top, width, height] around the anchor.
  const BOUNDS = {
    pillar: [-44, -132, 88, 156],
    sarcophagus: [-72, -76, 144, 116],
    ossuary: [-72, -112, 144, 152],
    brazier: [-30, -46, 60, 60],
    candelabrum: [-26, -70, 52, 82],
    rubble: [-84, -96, 168, 132],
    drum: [-48, -40, 96, 60],
    pew: [-64, -70, 128, 100],
    lectern: [-30, -66, 60, 80],
    shelf: [-66, -112, 132, 148],
    barrel: [-22, -52, 44, 64],
    crates: [-40, -62, 80, 80],
    sacks: [-34, -40, 68, 52],
    rack: [-56, -90, 112, 112],
    stand: [-24, -66, 48, 80],
    millstone: [-30, -30, 60, 44],
    post: [-28, -112, 56, 132],
    cart: [-64, -70, 128, 100],
    pool: [-200, -120, 400, 240],
    bones: [-24, -14, 48, 28],
    skull: [-18, -16, 36, 28],
    stones: [-28, -22, 56, 36],
    candles: [-18, -26, 36, 36],
    straw: [-32, -16, 64, 30],
    cobweb: [-48, -96, 96, 96],
    bar: [-88, -84, 176, 119],
    keyBoard: [-38, -92, 76, 97],
    hearth: [-62, -104, 124, 137],
    trestle: [-74, -65, 148, 105],
    loftStair: [-65, -101, 130, 134],
    bed: [-68, -58, 136, 88],
    guestTable: [-47, -58, 94, 85],
    washstand: [-35, -56, 70, 78],
    shutter: [-42, -80, 84, 84],
    waterwheel: [-77, -107, 154, 142],
    drive: [-73, -89, 146, 122],
    shaftGear: [-34, -56, 68, 74],
    hopper: [-65, -90, 130, 124],
    sluice: [-65, -86, 130, 119],
    cellBars: [-82, -94, 164, 128],
    redEngine: [-98, -138, 196, 176],
    pump: [-63, -87, 126, 118],
    pipe: [-63, -86, 126, 115],
    choirStall: [-64, -80, 128, 113],
    choirDais: [-75, -74, 150, 106],
    writingDesk: [-45, -65, 90, 91],
    bookPress: [-66, -100, 132, 134],
    sealedPress: [-66, -100, 132, 134],
    catafalque: [-72, -79, 144, 111],
    bellFrame: [-89, -157, 178, 191],
    quarryFace: [-75, -101, 150, 134],
    hoist: [-75, -109, 150, 144],
    sledge: [-64, -65, 128, 96],
    bunks: [-68, -81, 136, 111],
    signalDesk: [-65, -99, 130, 129],
    oven: [-56, -84, 112, 115],
    kneadingTrough: [-60, -55, 120, 84],
    flourBin: [-42, -50, 84, 76],
    hearing: [-57, -61, 114, 88]
  };
  const TALL = new Set(['stalagmites', 'pillar', 'ossuary', 'shelf', 'post', 'rubble', 'rack',
    'waterwheel', 'redEngine', 'cellBars', 'bellFrame', 'sealedPress', 'bookPress', 'quarryFace', 'hoist']);
  const SHAPED = new Set(['pool', 'sarcophagus', 'ossuary', 'pew', 'shelf', 'rack', 'cart', 'choirStall', 'bar', 'cellBars', 'quarryFace']);

  // ------------------------------------------------------------------ sprite cache
  function cacheFor(r) {
    const area = r.g.area + ':' + (r.g.map?.procedural?.seed ?? '');
    if (r.dungeonArtArea !== area) {
      if (r.dungeonSprites) for (const s of r.dungeonSprites.values()) (s.canvas.width = 1), (s.canvas.height = 1);
      r.dungeonSprites = new Map();
      r.dungeonArtArea = area;
    }
    return r.dungeonSprites;
  }
  function wallHeight(m) {
    const E = C.ENVIRONMENT_ART;
    return E ? E.palettes[E.material(m)]?.height || 64 : 64;
  }
  function sprite(r, e, style) {
    const cache = cacheFor(r),
      v = (e.seed || 0) % 4,
      big = SHAPED.has(e.kind),
      shape = big ? ':' + (e.axis || '') + ':' + (e.w || 1) + 'x' + (e.h || 1) : '',
      detail = ['stones', 'bones', 'candles', 'rubble'].includes(e.kind) ? ':' + (e.seed % 16) : '',
      state = e.kind === 'cobweb' ? ':' + e.corner : e.lit ? ':lit' : e.attached ? ':attached' : e.inward ? ':inward' : '',
      k = style + ':' + e.kind + ':' + v + shape + detail + state + (ATLAS[e.kind] && atlasReady ? ':atlas' : '');
    let s = cache.get(k);
    if (s) return s;
    const b = BOUNDS[e.kind] || [-40, -80, 80, 100],
      canvas = document.createElement('canvas');
    canvas.width = b[2];
    canvas.height = b[3];
    const c = canvas.getContext('2d');
    c.translate(-b[0], -b[1]);
    const S = stoneOf(style, C.biomeOf?.(r.g.map));
    const painted = e.kind === 'pew' || e.kind === 'choirStall' ? { ...e, seed: v } : e;
    PAINT[e.kind]?.(c, painted, S, v, style, wallHeight(r.g.map));
    s = { canvas, x: b[0], y: b[1] };
    cache.set(k, s);
    return s;
  }
  /** Paints every sprite a floor uses (tests and the warm-up after loading). */
  C.dungeonArtWarm = function (r) {
    const m = r.g.map,
      d = m?.dungeonArt;
    if (!d || !hasCanvas) return 0;
    for (const e of [...d.pieces, ...d.flats]) sprite(r, e, d.style);
    return cacheFor(r).size;
  };

  // ------------------------------------------------------------------ flames
  function flame(c, x, y, s, t, seed, steady) {
    const f = steady ? 0 : Math.sin(t * 13 + seed) * 0.18 + Math.sin(t * 21.7 + seed * 1.7) * 0.1,
      h = s * (1 + f);
    c.fillStyle = 'rgba(255,150,60,0.85)';
    c.beginPath();
    c.moveTo(x - s * 0.42, y);
    c.quadraticCurveTo(x - s * 0.5, y - h * 0.6, x + f * 3, y - h * 1.5);
    c.quadraticCurveTo(x + s * 0.5, y - h * 0.6, x + s * 0.42, y);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,232,170,0.95)';
    c.beginPath();
    c.moveTo(x - s * 0.2, y);
    c.quadraticCurveTo(x - s * 0.22, y - h * 0.5, x + f * 2, y - h * 0.95);
    c.quadraticCurveTo(x + s * 0.22, y - h * 0.5, x + s * 0.2, y);
    c.closePath();
    c.fill();
  }
  function flames(r, e, steady) {
    const c = r.ctx,
      t = r.g.time || 0,
      v = e.seed % 4;
    if (e.kind === 'brazier') {
      for (let i = 0; i < 3; i++) flame(c, -6 + i * 6, -33, 7 + (i === 1 ? 4 : 0), t + i * 0.7, e.seed + i, steady);
    } else if (e.kind === 'candelabrum') {
      for (const [x, h] of [[-12, 8], [0, 10], [12, 7]]) flame(c, x, -41 - (x ? 0 : 6) - h - 1, 3.2, t, e.seed + x, steady);
    } else if (e.kind === 'candles') {
      for (const [x, y, h] of candleSpots(e, v)) flame(c, x, y - h - 1.4, 2.6, t, e.seed + x, steady);
    } else if (e.kind === 'oven' && e.lit) {
      // A working furnace (the Undertoll's First Casting): fire in the mouth.
      const [x, y] = P(0.02, 0.29, 9);
      for (const [dx, s] of [[-9, 7], [-1, 10], [7, 8]]) flame(c, x + dx, y, s, t + dx * 0.3, e.seed + dx, steady);
    }
  }

  // ------------------------------------------------------------------ drawing
  const tierLimit = g => C.dungeonTierLimit?.(g.settings?.quality) ?? 2;
  const oldProp = R.prop;
  const uprightGearAreas = new Set(['mill', 'mill_cells', 'mill_engine', 'floodworks']);
  R.prop = function (e) {
    const m = this.g?.map;
    if (hasCanvas && m?.dungeonArt) {
      if (e.type === 'bell' && m.id === 'sanctum') {
        const s = sprite(this, { kind: 'bellFrame', seed: 1, attached: true }, m.dungeonArt.style);
        this.ctx.drawImage(s.canvas, s.x, s.y);
      }
      if (e.type === 'gear' && uprightGearAreas.has(m.id)) {
        const s = sprite(this, { kind: 'shaftGear', seed: e.seed }, m.dungeonArt.style);
        this.ctx.drawImage(s.canvas, s.x, s.y);
        return;
      }
    }
    if (e.type !== 'dungeon') return oldProp.call(this, e);
    if (!hasCanvas || (e.tier || 0) > tierLimit(this.g)) return;
    const d = this.g.map.dungeonArt,
      style = d?.style || 'crypt',
      s = sprite(this, e, style),
      c = this.ctx,
      p = this.g.player;
    c.save();
    // Tall pieces between the camera and the player fade so the player stays seen.
    if (TALL.has(e.kind) && p && e.x + e.y > p.x + p.y) {
      const sx = (e.x - e.y - (p.x - p.y)) * 32,
        sy = (e.x + e.y - (p.x + p.y)) * 16;
      if (Math.abs(sx) < 52 && sy < 110) c.globalAlpha = 0.42;
    }
    c.drawImage(s.canvas, s.x, s.y);
    c.restore();
    if (e.kind === 'brazier' || e.kind === 'candelabrum' || e.kind === 'candles' || (e.kind === 'oven' && e.lit))
      flames(this, e, this.g.settings?.quality === 'low');
  };
  // A dungeon piece's cells are drawn as the piece, never as a wall.
  function cavernWall(r, e) {
    const c = r.ctx, m = r.g.map,
      geo = C.ENVIRONMENT_ART.wallGeometry(m, e.x, e.y, r.g.player),
      h = Math.round(geo.height / 4) * 4,
      variant = Math.floor(noise(geo.x, geo.y, 3) * 8),
      S = STONE.cavern;
    c.save();
    c.globalAlpha = 1 - geo.reveal * 0.36;
    for (const [side, facing] of [['south', -1], ['east', 1]]) {
      if (!geo[side]) continue;
      M.paint(c, 'cavern-wall:' + side + ':' + h + ':' + variant, 70, 100, 35, 83, k => {
        const x = t => facing * 32 * (1 - t),
          y = (t, up) => 16 * t - up * h,
          face = (t, up) => [x(t), y(t, up)],
          shape = [face(0, 0), face(1, 0), face(1, 1), face(0, 1)],
          shade = facing === 1 ? -11 : 4;
        M.stone(k, shape, variant + 29, [rgba(S, shade + 16), rgba(S, shade - 3), rgba(S, shade - 23)], 0.12);
        k.save();
        k.beginPath();
        shape.forEach(([a, b], i) => i ? k.lineTo(a, b) : k.moveTo(a, b));
        k.clip();
        for (let i = 0; i < 4; i++) {
          const v = 0.14 + i * 0.22, offset = noise(variant, i, 10) * 0.15,
            fissure = [face(0, v + offset), face(0.33, v - offset), face(0.62, v + 0.04), face(1, v - offset)];
          poly(k, [...fissure, face(1, v - offset + 0.13), face(0.54, v + 0.10), face(0, v + offset + 0.05)], rgba(S, (i % 2 ? 17 : -34) + shade, 0.37));
          M.line(k, fissure, '#131b1c91', 1.0);
          M.line(k, fissure.map(([a, b]) => [a, b + 1.4]), '#c0cfc348', 0.75);
        }
        if (variant < 5 && h > 32) {
          for (let i = 0; i < 4; i++) {
            const start = 0.22 + i * 0.11, end = 0.07 + noise(i, variant, 11) * 0.83,
              root = [face(start, 0.95), face(start + 0.12, 0.68), face(end - 0.12, 0.44), face(end + 0.05, 0.22), face(end, 0.025)];
            M.line(k, root, '#171512', 6 - i);
            M.line(k, root.map(([a, b]) => [a - 0.6, b - 0.6]), i % 2 ? '#76634a' : '#908062', 3.3 - i * 0.5);
            M.line(k, [root[2], face(end - 0.17, 0.28), face(end - 0.23, 0.13)], '#68553e', 1.4);
          }
        }
        k.fillStyle = lin(k, 0, -h, 0, 12, [[0, '#070b0bea'], [0.27, '#13191acc'], [0.71, '#090d0d00'], [1, '#080d0daa']], '#10161722');
        k.fillRect(-34, -h, 68, h + 18);
        k.restore();
      });
    }
    poly(c, [[0, -16 - h], [32, -h], [0, 16 - h], [-32, -h]],
      lin(c, 0, -17 - h, 0, 16 - h, [[0, '#0b1010'], [0.74, '#111817'], [1, '#27302d']], '#141b19'));
    c.restore();
  }

  const oldWall = R.wall;
  R.wall = function (e) {
    const m = this.g.map;
    if (hasCanvas && m?.theme === 'cavern' && C.ENVIRONMENT_ART) return cavernWall(this, e);
    if (m?.dungeonArt?.cells?.has(Math.floor(e.y) * m.w + Math.floor(e.x))) return;
    return oldWall.call(this, e);
  };

  // ------------------------------------------------------------------ lights
  let poolSprite = null;
  function pool() {
    if (poolSprite || !hasCanvas) return poolSprite;
    poolSprite = document.createElement('canvas');
    poolSprite.width = poolSprite.height = 256;
    const c = poolSprite.getContext('2d');
    c.fillStyle = rad(c, 128, 128, 128,
      [[0, '#f4b35fa6'], [0.34, '#df8f455e'], [0.7, '#c35e291c'], [1, '#c35e2900']], '#df8f4533');
    c.fillRect(0, 0, 256, 256);
    return poolSprite;
  }
  let engineGlow = null;
  function engineLight() {
    if (engineGlow) return engineGlow;
    engineGlow = document.createElement('canvas');
    engineGlow.width = engineGlow.height = 256;
    const c = engineGlow.getContext('2d');
    c.fillStyle = rad(c, 128, 128, 128,
      [[0, '#f0a040a6'], [0.42, '#c35e295c'], [0.73, '#a7362429'], [1, '#8e211700']], '#ac392b33');
    c.fillRect(0, 0, 256, 256);
    return engineGlow;
  }
  /** The lights a frame draws: furnished lights within view, tier-filtered, plus stairwell lamps. */
  C.dungeonLights = function (g) {
    const d = g.map?.dungeonArt;
    if (!d) return [];
    const limit = C.dungeonTierLimit?.(g.settings?.quality) ?? 2,
      out = d.lights.filter(l => l.tier <= limit);
    for (const o of g.objects || []) {
      const st = o.type === 'exit' && C.Stairway?.specFor(g, o);
      if (st?.lamps && !st.locked) C.Stairway.lampsAt(st, o).forEach((l, n) => out.push({ kind: 'lamp', x: l.x, y: l.y, r: 64, z: l.z, tier: 0, seed: 7 + n }));
    }
    return out;
  };
  const oldLight = R.light;
  R.light = function () {
    const g = this.g,
      d = g.map?.dungeonArt;
    if (d && hasCanvas && this.ctx.drawImage) {
      const c = this.ctx,
        t = g.time || 0,
        steady = g.settings?.quality === 'low',
        spr = pool(),
        p = g.player;
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const L of C.dungeonLights(g)) {
        const distance = Math.hypot(L.x - p.x, L.y - p.y);
        if (distance > 14) continue;
        // In sight: full; remembered (seen before) but out of sight: a faint glow.
        const cell = Math.floor(L.y) * g.map.w + Math.floor(L.x);
        let visible = !this.isEntityVisible || this.isEntityVisible(L);
        // A brazier or furnace blocks its own cell. Test the exposed edge of
        // the fixture, preserving the occlusion from any wall in front of it.
        if (!visible && distance > 0.9 && d.cells?.has(cell)) {
          const x = L.x + (p.x - L.x) * 0.9 / distance;
          const y = L.y + (p.y - L.y) * 0.9 / distance;
          visible = C.walkable(g.map, x, y) && this.isEntityVisible({ x, y });
        }
        const dim = visible ? 1 : g.seen?.has(cell) ? 0.45 : 0;
        if (!dim) continue;
        const ground = this.screen(L.x, L.y);
        if (ground.x < -L.r * 1.2 || ground.x > this.W + L.r * 1.2 || ground.y < -L.r || ground.y > this.H + L.r) continue;
        const f = steady ? 1 : 1 + Math.sin(t * 7.3 + L.seed) * 0.028 + Math.sin(t * 12.9 + L.seed * 0.7) * 0.012,
          rr = L.r * f;
        c.globalAlpha = (L.kind === 'candles' ? 0.5 : L.kind === 'lamp' || L.kind === 'altar' ? 0.45 : 0.75) * dim;
        const glow = L.kind === 'redEngine' ? engineLight() : spr;
        c.drawImage(glow, ground.x - rr, ground.y - rr * 0.5, rr * 2, rr);
        c.globalAlpha = (L.kind === 'candles' ? 0.35 : 0.5) * f * dim;
        const hr = L.r * 0.42;
        c.drawImage(glow, ground.x - hr, ground.y - L.z - hr, hr * 2, hr * 2);
      }
      c.restore();
    }
    return oldLight.call(this);
  };

  // ------------------------------------------------------------------ floor marks
  function mark(c, k, style) {
    const s = k.seed;
    // Drawn in tile units: (u, v) → ((u - v) * 32, (u + v) * 16).
    c.save();
    c.transform(32, 16, -32, 16, 0, 0);
    c.lineWidth = 0.03;
    const blob = (r, col, n = 9, sq = 1) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          rr = r * (0.7 + noise(i % n, s, 3) * 0.5);
        i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * sq) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * sq);
      }
      c.fill();
    };
    if (k.kind === 'guestRug') {
      const { dx, dy, w, h } = k,
        trim = dx === 0 || dy === 0 || dx === w - 1 || dy === h - 1;
      c.fillStyle = trim ? '#6d4242' : '#884f48';
      c.fillRect(-0.5, -0.5, 1, 1);
      const motif = trim ? '#ba9465' : '#cbb17c';
      if (trim) {
        if (dx === 0 || dx === w - 1) c.fillRect(dx === 0 ? -0.31 : 0.25, -0.5, 0.055, 1);
        if (dy === 0 || dy === h - 1) c.fillRect(-0.5, dy === 0 ? -0.31 : 0.25, 1, 0.055);
      }
      poly(c, [[-0.18, 0], [0, -0.15], [0.18, 0], [0, 0.15]], null, motif, 0.025);
      for (let i = 0; i < 32; i++) {
        const x = noise(i, s, 9) - 0.5, y = noise(s, i, 8) - 0.5;
        c.fillStyle = i % 3 ? '#271c1852' : '#d7bd8958';
        c.fillRect(x, y, 0.07, 0.019);
      }
    } else if (k.kind === 'runoff') {
      c.fillStyle = '#141e1d';
      c.fillRect(-0.5, -0.31, 1, 0.62);
      for (const y of [-0.31, 0.24]) {
        c.fillStyle = '#4d5550';
        c.fillRect(-0.5, y, 1, 0.065);
      }
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#3e65605e' : '#52676276';
        c.fillRect(noise(i, s, 1) - 0.49, noise(i, s, 2) * 0.42 - 0.21, 0.10, 0.012);
      }
    } else if (k.kind === 'engineSpill') {
      c.translate(0.1 * (k.dx - 1), 0.05 * k.dy);
      blob(0.46 - 0.06 * k.dy, '#551f1c96', 12, 0.73);
      blob(0.29 - 0.05 * k.dy, '#331b1685', 9, 0.73);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#912c266b' : '#2b121491';
        c.fillRect(noise(i, s, 9) * 0.67 - 0.34, noise(i, s, 8) * 0.64 - 0.32, 0.1, 0.028);
      }
    } else if (k.kind === 'muster') {
      c.fillStyle = '#b9a17c9c';
      if (k.dy === 0 || k.dy === k.h - 1) c.fillRect(-0.5, -0.1, 1, 0.047);
      if (k.dx % 2 === 0) c.fillRect(-0.08, -0.49, 0.039, 0.98);
    } else if (k.kind === 'ledger') {
      const [a, b] = k.axis === 'x' ? [0.95, 0.42] : [0.42, 0.95],
        S = stoneOf(style);
      c.fillStyle = 'rgba(10,8,6,0.55)';
      c.fillRect(-a - 0.04, -b - 0.04, a * 2 + 0.08, b * 2 + 0.08);
      c.fillStyle = rgba(S, s % 2 ? -10 : 6);
      c.fillRect(-a, -b, a * 2, b * 2);
      c.strokeStyle = rgba(S, -30, 0.8);
      c.strokeRect(-a + 0.08, -b + 0.08, a * 2 - 0.16, b * 2 - 0.16);
      // An incised cross at the head and lines of an epitaph worn almost smooth.
      const long = k.axis === 'x';
      c.beginPath();
      if (long) {
        c.moveTo(-a + 0.25, 0);
        c.lineTo(-a + 0.65, 0);
        c.moveTo(-a + 0.45, -0.17);
        c.lineTo(-a + 0.45, 0.17);
        for (let i = 0; i < 4; i++) {
          c.moveTo(-0.05 + i * 0.18, -b + 0.14);
          c.lineTo(-0.05 + i * 0.18, b - 0.14 - noise(i, s) * 0.3);
        }
      } else {
        c.moveTo(0, -b + 0.25);
        c.lineTo(0, -b + 0.65);
        c.moveTo(-0.17, -b + 0.45);
        c.lineTo(0.17, -b + 0.45);
        for (let i = 0; i < 4; i++) {
          c.moveTo(-a + 0.14, -0.05 + i * 0.18);
          c.lineTo(a - 0.14 - noise(i, s) * 0.3, -0.05 + i * 0.18);
        }
      }
      c.stroke();
      if (s % 3 === 0) {
        c.strokeStyle = 'rgba(12,10,8,0.8)';
        c.beginPath();
        c.moveTo(-a * 0.8, -b * 0.3);
        c.lineTo(0.1, 0.05);
        c.lineTo(a * 0.7, b * 0.5);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,240,210,0.05)';
      c.fillRect(-a, -b, a * 2, 0.06);
    } else if (k.kind === 'drain') {
      c.fillStyle = 'rgba(70,44,26,0.35)';
      c.fillRect(-0.4, -0.4, 0.8, 0.95);
      c.fillStyle = '#0b0a08';
      c.fillRect(-0.28, -0.28, 0.56, 0.56);
      c.fillStyle = '#3d3933';
      for (let i = 0; i < 5; i++) c.fillRect(-0.28 + i * 0.13, -0.28, 0.04, 0.56);
      c.strokeStyle = '#59524a';
      c.strokeRect(-0.3, -0.3, 0.6, 0.6);
    } else if (k.kind === 'puddle') {
      blob(0.45 + noise(s, 1) * 0.3, '#141c1cb8', 11, 0.8);
      c.strokeStyle = '#3e656098';
      c.beginPath();
      c.arc(0, 0, 0.3, 3.6, 5.2);
      c.stroke();
    } else if (k.kind === 'stain') {
      blob(0.3 + noise(s, 2) * 0.3, style === 'mill' || style === 'fort' ? '#5d141861' : '#1a140e68', 10, 0.9);
      blob(0.12, 'rgba(20,14,10,0.25)', 7);
    } else if (k.kind === 'moss') {
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate((noise(i, s, 1) - 0.5) * 0.6, (noise(s, i, 2) - 0.5) * 0.6);
        blob(0.12 + noise(i, s, 3) * 0.16, 'rgba(56,74,40,0.42)', 8);
        c.restore();
      }
    } else if (k.kind === 'straw') {
      c.strokeStyle = 'rgba(176,146,84,0.55)';
      for (let i = 0; i < 26; i++) {
        const x = (noise(i, s, 1) - 0.5) * 0.9,
          y = (noise(s, i, 2) - 0.5) * 0.9,
          a = noise(i, s, 3) * Math.PI;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2);
        c.stroke();
      }
    } else if (k.kind === 'grit') {
      for (let i = 0; i < 30; i++) {
        c.fillStyle = i % 2 ? 'rgba(130,118,96,0.5)' : 'rgba(20,16,12,0.45)';
        c.fillRect((noise(i, s, 1) - 0.5) * 0.9, (noise(s, i, 2) - 0.5) * 0.9, 0.04, 0.04);
      }
    } else if (k.kind === 'scorch') {
      c.fillStyle = rad(c, 0, 0, 0.7, [[0, 'rgba(10,8,6,0.5)'], [1, 'rgba(10,8,6,0)']], 'rgba(10,8,6,0.25)');
      c.beginPath();
      c.arc(0, 0, 0.7, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  const LOW_MARKS = new Set(['ledger', 'drain', 'puddle', 'guestRug', 'runoff', 'muster', 'engineSpill']);
  /** Paints a floor chunk's marks into it (called by floor.js when a chunk arrives). */
  C.paintFloorChunk = function (r, c, cx, cy, scale) {
    const m = r.g?.map,
      d = m?.dungeonArt;
    if (!d?.ground?.length) return 0;
    const low = r.g.settings?.quality === 'low',
      x0 = cx * 16,
      y0 = cy * 16;
    let n = 0;
    c.save();
    c.globalCompositeOperation = 'source-atop';
    for (const k of d.ground) {
      if (k.x < x0 - 2 || k.y < y0 - 2 || k.x > x0 + 18 || k.y > y0 + 18) continue;
      if (low && !LOW_MARKS.has(k.kind)) continue;
      c.setTransform(1 / scale, 0, 0, 1 / scale, 0, 0);
      c.translate((k.x - x0 - (k.y - y0)) * 32 + 544, (k.x - x0 + (k.y - y0)) * 16 + 16);
      mark(c, k, d.style);
      n++;
    }
    c.restore();
    return n;
  };
  // Changing graphics quality repaints the floor chunks of a furnished floor.
  const oldFloor = R.drawFloor;
  R.drawFloor = function () {
    const d = this.g.map?.dungeonArt,
      q = this.g.settings?.quality || 'high';
    if (d && this.floor instanceof Map && this.floorQuality && this.floorQuality !== q && this.makeFloor) this.makeFloor();
    this.floorQuality = q;
    return oldFloor.call(this);
  };

  // ------------------------------------------------------------------ stairwells and altars
  const adventureProps = new Map([
    ['testimony', 'testimony'], ['hearing', 'hearing'], ['beacon', 'beacon'],
    // The two readable records have no action handler.
    ['flood-plan', 'floodPlan'], ['watch-record', 'watchRoster']
  ]);
  const oldObject = R.object;
  R.object = function (e) {
    const g = this.g,
      d = g.map?.dungeonArt;
    if (!hasCanvas) return oldObject.call(this, e);
    const kind = adventureProps.get(e.adventureAction || e.id);
    if (kind) {
      const s = sprite(this, { kind, seed: e.step || 1, lit: kind === 'beacon' && !!g.flags?.[e.flag] }, d?.style || 'crypt');
      this.ctx.drawImage(s.canvas, s.x, s.y);
      return;
    }
    if (!d) return oldObject.call(this, e);
    if (e.type === 'exit' && C.Stairway?.specFor(g, e)?.lamps) return stairwell(this, e);
    if ((e.type === 'borrow' || e.type === 'domain') && !e.surround) return altar(this, e, d.style);
    return oldObject.call(this, e);
  };
  // v0.24 stairway pass: the stair is stairway.js's stone stairway (was the atlas
  // stair 1.45x on a paved apron); its two newel lanterns burn here.
  function stairwell(r, e) {
    const c = r.ctx,
      g = r.g,
      spec = C.Stairway?.specFor(g, e);
    if (!spec || !C.Stairway.draw) return oldObject.call(r, e);
    C.Stairway.draw(c, spec);
    if (spec.locked) return;
    const t = g.time || 0,
      steady = g.settings?.quality === 'low',
      p0 = C.renderPosition?.(e, r.alpha ?? 1) || e;
    for (const l of C.Stairway.lampsAt(spec, { x: 0, y: 0 })) {
      const [x, y] = P(l.x, l.y, l.z - 9);
      M.glow(c, x, y - 3, 15, 17);
      flame(c, x, y, 4, t, l.x * 7 + p0.x, steady);
    }
  }
  function altar(r, e, style) {
    const c = r.ctx,
      g = r.g,
      broken = e.type === 'borrow',
      col = C.DOMAINS?.[e.domain || g.player.domain]?.color || '#d8c27a',
      cache = cacheFor(r),
      key = 'altar:' + e.type + ':' + col + (atlasReady ? ':atlas' : '');
    let s = cache.get(key);
    if (!s) {
      const canvas = document.createElement('canvas');
      canvas.width = 220;
      canvas.height = 200;
      const k = canvas.getContext('2d'),
        S = stoneOf(style === 'cistern' || style === 'mill' ? 'crypt' : style, C.biomeOf?.(g.map)).map(v => v - 22);
      k.translate(110, 150);
      contact(k, 96, 44, 0.6, 4);
      // A stepped dais.
      box(k, -1.1, -0.85, 1.1, 0.95, 0, 6, S, { topLight: 6 });
      box(k, -0.85, -0.7, 0.85, 0.7, 6, 12, S, { topLight: 10 });
      // The retable behind: the painted gothic shrine from the props atlas, or until it
      // loads a carved back panel with a pointed head; broken altars have lost its top.
      if (atlasReady) {
        k.save();
        k.translate(...P(-0.42, -0.42, 10));
        k.drawImage(atlas, 61, 480, 237, 508, -87 * 0.3, -470 * 0.3, 237 * 0.3, 508 * 0.3);
        k.restore();
      } else {
        const back = [P(-0.6, -0.62, 12), P(0.6, -0.62, 12), P(0.6, -0.62, broken ? 70 : 84), P(0.3, -0.62, broken ? 78 : 100), P(0, -0.62, broken ? 64 : 112), P(-0.3, -0.62, broken ? 82 : 100), P(-0.6, -0.62, broken ? 74 : 84)];
        poly(k, back, lin(k, -30, 0, 30, 0, [[0, rgba(S, 12)], [1, rgba(S, -22)]], rgba(S)));
        poly(k, [P(-0.42, -0.62, 30), P(0.42, -0.62, 30), P(0.42, -0.62, 66), P(0, -0.62, broken ? 62 : 86), P(-0.42, -0.62, 66)], rgba(S, -24));
      }
      // The mensa: a block with a carved front and a top slab; broken, the slab is split
      // and half of it has slid to the floor.
      box(k, -0.6, -0.36, 0.6, 0.36, 12, 36, S);
      k.strokeStyle = rgba(S, -34, 0.6);
      k.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        k.beginPath();
        k.moveTo(...P(i * 0.22, 0.36, 15));
        k.lineTo(...P(i * 0.22, 0.36, 32));
        k.stroke();
      }
      if (broken) {
        box(k, -0.7, -0.44, 0.05, 0.44, 36, 42, S, { topLight: 20 });
        poly(k, [P(0.1, -0.44, 36), P(0.72, -0.44, 30), P(0.95, 0.44, 7), P(0.3, 0.44, 13)], rgba(S, 8), rgba(S, -30));
        poly(k, [P(0.3, 0.44, 13), P(0.95, 0.44, 7), P(0.95, 0.44, 12), P(0.3, 0.44, 18)], rgba(S, -22));
        for (let i = 0; i < 7; i++) {
          k.save();
          k.translate(...P(0.9 + noise(i, 3) * 0.5, 0.2 + noise(i, 5) * 0.9, 12));
          box(k, -0.07, -0.06, 0.07, 0.06, 0, 4 + noise(i, 7) * 4, S);
          k.restore();
        }
      } else box(k, -0.7, -0.44, 0.7, 0.44, 36, 42, S, { topLight: 20 });
      // The altar cloth, torn, hanging over the front.
      const cloth = [P(-0.62, 0.44, 42), P(broken ? 0.05 : 0.5, 0.44, 42), P(broken ? 0.02 : 0.48, 0.44, 24), P(-0.1, 0.44, 30), P(-0.3, 0.44, 20), P(-0.62, 0.44, 27)];
      poly(k, cloth, lin(k, -20, 0, 20, 0, [[0, '#7a2620'], [1, '#4a1714']], '#6a201c'));
      k.strokeStyle = '#c9a45a';
      k.beginPath();
      k.moveTo(...P(-0.62, 0.44, 39));
      k.lineTo(...P(broken ? 0.05 : 0.5, 0.44, 39));
      k.stroke();
      grain(k, 0, -24, 120, 50, 17, 260, '#e0cfa612', '#0a080630');
      k.fillStyle = 'rgba(52,64,38,0.45)';
      for (let i = 0; i < 30; i++) k.fillRect(...P(-1 + noise(i, 2) * 2, 0.5 + noise(i, 4) * 0.45, 2 + noise(i, 6) * 4), 3, 2);
      s = { canvas, x: -110, y: -150 };
      cache.set(key, s);
    }
    c.drawImage(s.canvas, s.x, s.y);
    // The god's sign on the retable still answers: a soft glow and the carved sign.
    const t = g.time || 0,
      pulse = 0.7 + Math.sin(t * 1.7) * 0.15,
      [sx, sy] = atlasReady ? P(-0.42, -0.42, 92) : P(0, -0.62, 54);
    c.save();
    c.globalAlpha = pulse * 0.5;
    c.fillStyle = rad(c, sx, sy, 22, [[0, col], [1, 'rgba(0,0,0,0)']], col);
    c.globalCompositeOperation = 'screen';
    c.beginPath();
    c.arc(sx, sy, 22, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.save();
    c.globalAlpha = atlasReady ? 0 : 0.75;
    c.strokeStyle = col;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(sx, sy - 2, 5, 0, Math.PI * 2);
    c.moveTo(sx, sy - 12);
    c.lineTo(sx, sy + 8);
    c.moveTo(sx - 8, sy - 2);
    c.lineTo(sx + 8, sy - 2);
    c.stroke();
    c.restore();
    // Candle stubs on the mensa.
    const steady = g.settings?.quality === 'low';
    for (const [u, v, h] of [[-0.5, -0.2, 7], [-0.3, -0.3, 5], [0.45, -0.25, broken ? 0 : 6]]) {
      if (!h) continue;
      const [x, y] = P(u, v, 42);
      c.fillStyle = '#e2d6b4';
      c.fillRect(x - 1.5, y - h, 3, h);
      flame(c, x, y - h - 1, 2.8, t, u * 9, steady);
    }
  }
  // Altars light their own corner of the hall.
  const oldLights = C.dungeonLights;
  C.dungeonLights = function (g) {
    const out = oldLights(g);
    for (const o of g.objects || [])
      if ((o.type === 'borrow' || o.type === 'domain') && g.map?.dungeonArt) out.push({ kind: 'altar', x: o.x, y: o.y, r: 96, z: 50, tier: 0, seed: 3 });
    return out;
  };
  // Labels sit above the bigger stairwell and the retable.
  const oldAnchor = R.labelAnchor;
  if (oldAnchor)
    R.labelAnchor = function (e) {
      const d = this.g.map?.dungeonArt;
      if (d && (e.type === 'borrow' || e.type === 'domain')) {
        const p = C.renderPosition(e, this.alpha ?? 1);
        return this.screen(p.x, p.y, 124);
      }
      return oldAnchor.call(this, e);
    };

  C.DUNGEON_ART = { revision: 1, PAINT, BOUNDS, TALL, sprite, mark, LOW_MARKS, tierLimit };
})();
