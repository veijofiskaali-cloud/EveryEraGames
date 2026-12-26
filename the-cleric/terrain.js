'use strict';
(() => {
  const C = Cleric;
  const hash = (x, y) => {
      let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return n - Math.floor(n);
    },
    mix = (a, b, t) => a + (b - a) * t,
    clamp = v => Math.max(0, Math.min(1, v));

  const outdoorBlood = new WeakMap(), bloodStamps = [],
    bloodLimit = 32, bloodLifetime = 40, bloodFade = 10,
    bloodRadius = 15, stampRadius = 20;

  if (C.Game) {
    const kill = C.Game.prototype.kill;
    C.Game.prototype.kill = function (foe) {
      // The seen set belongs to this visit, even when an area reuses its map.
      const visit = this.seen, { x, y } = foe,
        leavesStain = (this.area === 'village' || this.map.theme === 'forest') &&
          !this.bloodless(foe) && !this.worldState().dead.includes(foe.id);
      const result = kill.call(this, foe);
      if (leavesStain && foe.hp <= 0) {
        let stains = outdoorBlood.get(visit);
        if (!stains) outdoorBlood.set(visit, stains = []);
        if (stains.length >= bloodLimit) stains.shift();
        stains.push({ x, y, radius: foe.type === 'rat' ? 10 : bloodRadius,
          pattern: Math.floor(hash(x, y) * 4), until: this.time + bloodLifetime });
      }
      return result;
    };
  }

  C.outdoorBloodStains = function (g) {
    const stains = outdoorBlood.get(g.seen);
    if (!stains) return;
    while (stains.length && stains[0].until <= g.time) stains.shift();
    return stains;
  };

  C.drawOutdoorBloodStain = function (ctx, stain, x, y, time) {
    const { pattern, radius, until } = stain;
    let stamp = bloodStamps[pattern];
    if (!stamp) {
      stamp = bloodStamps[pattern] = document.createElement('canvas');
      stamp.width = stamp.height = 2 * stampRadius;
      const c = stamp.getContext('2d');
      c.translate(stampRadius, stampRadius);
      c.scale(1, 0.56);
      const points = Array.from({ length: 14 }, (_, i) => {
        const angle = i * Math.PI / 7, reach = 0.83 + 0.22 * hash(i + 1, pattern);
        return [20 * reach * Math.cos(angle), 12.2 * reach * Math.sin(angle)];
      });
      for (const [size, colour] of [[1, '#2c110d40'], [0.94, '#2c110d4d'], [0.86, '#2e08079e']]) {
        const [x0, y0] = points[0], [xn, yn] = points[points.length - 1];
        c.fillStyle = colour;
        c.beginPath();
        c.moveTo((xn + x0) * size / 2, (yn + y0) * size / 2);
        for (let i = 0; i < points.length; i++) {
          const [x, y] = points[i], [nx, ny] = points[(i + 1) % points.length];
          c.quadraticCurveTo(x * size, y * size, (x + nx) * size / 2, (y + ny) * size / 2);
        }
        c.fill();
      }
    }
    ctx.globalAlpha = Math.min(1, (until - time) / bloodFade);
    // Let the rim reach past the body toward the viewer and out to one side.
    const scale = radius / bloodRadius, halfSize = stampRadius * scale;
    const lean = (pattern % 2 ? 5 : -5) * scale;
    ctx.drawImage(stamp, x + lean - halfSize, y + 7 * scale - halfSize, 2 * halfSize, 2 * halfSize);
  };

  function noise(x, y) {
    const xx = Math.floor(x),
      yy = Math.floor(y),
      u = x - xx,
      v = y - yy,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v);
    return mix(
      mix(hash(xx, yy), hash(xx + 1, yy), s),
      mix(hash(xx, yy + 1), hash(xx + 1, yy + 1), s),
      t
    );
  }
  function distance(x, y, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  }
  function segments(m) {
    return (m.roads || []).flatMap(r =>
      r.surface === 2
        ? r.points.slice(1).map((b, i) => ({ a: r.points[i], b, r: r.width / 2 }))
        : []
    );
  }
  // A continuous distance field lets all chunk boundaries sample the same road.
  // v0.24 dungeon art: indoor floors darken towards the walls (grime and occlusion).
  // A chamfer distance (in tiles) from each quarter-tile sample to the nearest wall.
  function prepareWalls(m) {
    if (m.wallField || !m.grid) return;
    const grid = m.dungeonArt?.floorGrid || m.grid,
      s = 4,
      w = m.w * s,
      h = m.h * s,
      f = new Float32Array(w * h),
      big = 1e4;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = grid[(y / s) | 0][(x / s) | 0];
        f[y * w + x] = v === 0 || v === 2 ? big : 0;
      }
    const a = 1,
      b = Math.SQRT2;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let v = f[i];
        if (x > 0) v = Math.min(v, f[i - 1] + a);
        if (y > 0) {
          v = Math.min(v, f[i - w] + a);
          if (x > 0) v = Math.min(v, f[i - w - 1] + b);
          if (x < w - 1) v = Math.min(v, f[i - w + 1] + b);
        }
        f[i] = v;
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        let v = f[i];
        if (x < w - 1) v = Math.min(v, f[i + 1] + a);
        if (y < h - 1) {
          v = Math.min(v, f[i + w] + a);
          if (x < w - 1) v = Math.min(v, f[i + w + 1] + b);
          if (x > 0) v = Math.min(v, f[i + w - 1] + b);
        }
        f[i] = v;
      }
    for (let i = 0; i < f.length; i++) f[i] /= s;
    m.wallField = { f, w, h, s };
  }
  function wallDistance(m, x, y) {
    const F = m.wallField;
    if (!F) return 9;
    const xx = Math.max(0, Math.min(F.w - 2, Math.floor(x * F.s - 0.5))),
      yy = Math.max(0, Math.min(F.h - 2, Math.floor(y * F.s - 0.5))),
      u = clamp(x * F.s - 0.5 - xx),
      v = clamp(y * F.s - 0.5 - yy),
      i = yy * F.w + xx;
    return mix(mix(F.f[i], F.f[i + 1], u), mix(F.f[i + F.w], F.f[i + F.w + 1], u), v);
  }
  C.prepareTerrain = function (m) {
    const outdoor = m.id === 'village' || m.theme === 'forest';
    if (!outdoor || !C.biomeOf(m)) prepareWalls(m);
    if (outdoor && !C.biomeOf(m)) prepareCanopy(m);
    prepareRoads(m);
  };
  function prepareRoads(m) {
    if (m.terrainField) return;
    const scale = 2,
      w = m.w * scale + 1,
      h = m.h * scale + 1,
      field = new Float32Array(w * h),
      lines = segments(m),
      cross = lines.length && (m.id === 'village' || m.theme === 'forest') ? new Float32Array(w * h).fill(1) : null,
      seed = Array.from(m.id || 'road').reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 0);
    // Each sample is jittered by a smooth noise (|offset| < 0.68 tiles), then takes
    // the nearest road edge, capped at 20 tiles. v0.24: a segment only visits the
    // samples within its reach (its half-width + 20 + the jitter); the others would
    // take the cap anyway, so the field is the same, built many times faster.
    const jx = new Float64Array(w * h),
      jy = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const px = x / scale,
          py = y / scale,
          i = y * w + x;
        jx[i] = px + (noise(px * 0.16 + seed, py * 0.16 + 13) - 0.5) * 1.35;
        jy[i] = py + (noise(px * 0.16 + 27, py * 0.16 + seed) - 0.5) * 1.35;
        field[i] = 20;
      }
    for (const s of lines) {
      const reach = s.r + 20 + 0.7,
        x0 = Math.max(0, Math.floor((Math.min(s.a[0], s.b[0]) - reach) * scale)),
        x1 = Math.min(w - 1, Math.ceil((Math.max(s.a[0], s.b[0]) + reach) * scale)),
        y0 = Math.max(0, Math.floor((Math.min(s.a[1], s.b[1]) - reach) * scale)),
        y1 = Math.min(h - 1, Math.ceil((Math.max(s.a[1], s.b[1]) + reach) * scale));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = y * w + x,
            d = distance(jx[i], jy[i], s.a, s.b) - s.r;
          if (d < field[i]) {
            field[i] = d;
            if (cross) cross[i] = clamp(1 + d / s.r);
          }
        }
    }
    m.terrainField = { field, w, h, scale, cross };
  }
  function bilinear(field, width, i, u, v) {
    return mix(mix(field[i], field[i + 1], u), mix(field[i + width], field[i + width + 1], u), v);
  }
  const canopies = new WeakMap();
  function prepareCanopy(m) {
    const w = m.w + 1, h = m.h + 1, cached = canopies.get(m);
    if (cached?.w === w && cached.h === h && cached.props === m.props && cached.count === m.props?.length) return;
    const shade = new Float32Array(w * h);
    for (const tree of m.props || []) {
      if (tree.type !== 'tree') continue;
      const radius = 2.2 * (tree.scale || 1);
      for (let y = Math.max(0, Math.ceil(tree.y - radius)); y <= Math.min(h - 1, tree.y + radius); y++)
        for (let x = Math.max(0, Math.ceil(tree.x - radius)); x <= Math.min(w - 1, tree.x + radius); x++) {
          const i = y * w + x;
          shade[i] = Math.max(shade[i], 1 - Math.hypot(x - tree.x, y - tree.y) / radius);
        }
    }
    canopies.set(m, { w, h, shade, props: m.props, count: m.props?.length });
  }
  function roadSample(m, x, y, across = false) {
    const f = m.terrainField, field = across ? f?.cross : f?.field;
    if (!field || x < 0 || y < 0 || x >= m.w || y >= m.h) return across ? 1 : 20;
    const xx = Math.floor(x * f.scale), yy = Math.floor(y * f.scale);
    return bilinear(field, f.w, yy * f.w + xx, x * f.scale - xx, y * f.scale - yy);
  }
  // Tree roots respect the same feathered road field used to paint the terrain.
  C.roadTreeClearance = 1.4;
  C.roadEdgeDistance = function (m, x, y) {
    prepareRoads(m);
    return roadSample(m, x, y);
  };
  C.clearRoadTrees = function (m) {
    if (!m?.props || !m.roads?.some(r => r.surface === 2)) return 0;
    prepareRoads(m);
    const removed = m.props.filter(
      p => p.type === 'tree' && roadSample(m, p.x, p.y) < C.roadTreeClearance
    );
    if (!removed.length) return 0;
    const gone = new Set(removed);
    m.props = m.props.filter(p => !gone.has(p));
    for (const p of removed) {
      const x = Math.floor(p.x),
        y = Math.floor(p.y);
      if (x <= 1 || y <= 1 || x >= m.w - 2 || y >= m.h - 2 || m.grid?.[y]?.[x] !== 1) continue;
      const blocked = m.props.some(o =>
        o.type === 'building'
          ? x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h
          : o.type === 'palisade' && Math.floor(o.x) === x && Math.floor(o.y) === y
      );
      if (!blocked && (m.id === 'village' || m.ubBiome)) m.grid[y][x] = 0;
    }
    return removed.length;
  };
  function connectVillageRoads(m) {
    // Restore the visible break at the meadow fork.
    m.roads.push({
      points: [
        [44, 72],
        [48, 74]
      ],
      width: 3.8,
      surface: 2
    });
    delete m.terrainField;
  }
  function growVillageTrees(m) {
    const protect = [m.spawn, ...m.objects, ...m.actors, ...(m.landmarks || [])],
      trees = m.props.filter(p => p.type === 'tree');
    for (const tree of trees) tree.variant = Math.floor(hash(tree.x + 101, tree.y + 901) * 6);
    for (let y = 3; y < m.h - 3; y += 3)
      for (let x = 3; x < m.w - 3; x += 3) {
        const px = x + 0.5,
          py = y + 0.5;
        if (hash(x + 71, y + 83) < 0.59 || m.grid[y][x] !== 0 || m.ground?.[y]?.[x] !== 0) continue;
        if (px > 27 && px < 69 && py > 23 && py < 64) continue;
        if (
          roadSample(m, px, py) < C.roadTreeClearance + 1 ||
          protect.some(
            o =>
              Number.isFinite(o.x) && Number.isFinite(o.y) && Math.hypot(px - o.x, py - o.y) < 3.4
          ) ||
          trees.some(o => Math.hypot(px - o.x, py - o.y) < 3)
        )
          continue;
        let open = true;
        for (let dy = -1; dy <= 1 && open; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if (m.grid[y + dy]?.[x + dx] !== 0 || m.ground?.[y + dy]?.[x + dx] === 3) {
              open = false;
              break;
            }
        if (!open) continue;
        const tree = {
          type: 'tree',
          x: px,
          y: py,
          seed: x + y,
          variant: Math.floor(hash(px + 101, py + 901) * 6)
        };
        trees.push(tree);
        m.props.push(tree);
        m.grid[y][x] = 1;
      }
  }
  // Authored maps reload for existing saves, so the same corrections apply there.
  if (C.MAPS) {
    const village = C.MAPS.village;
    if (village) {
      connectVillageRoads(village);
      C.clearRoadTrees(village);
      growVillageTrees(village);
    }
    for (const m of Object.values(C.MAPS))
      if (m.ubBiome) {
        C.clearRoadTrees(m);
        for (const p of m.props)
          if (p.type === 'tree') p.variant = Math.floor(hash(p.x + 101, p.y + 901) * 6);
      }
  }

  function coverage(m, x, y, material) {
    const xx = Math.floor(x - 0.5),
      yy = Math.floor(y - 0.5),
      u = x - 0.5 - xx,
      v = y - 0.5 - yy,
      get = (a, b) =>
        a >= 0 && b >= 0 && a < m.w && b < m.h && C.groundAt(m, a, b) === material ? 1 : 0;
    return mix(
      mix(get(xx, yy), get(xx + 1, yy), u),
      mix(get(xx, yy + 1), get(xx + 1, yy + 1), u),
      v
    );
  }
  // Regional biomes. Each entry tints the ground, lays landscape-scale patches
  // (snow, ash, salt, moss, stains) and small flecks (flowers, fungus, ore), and
  // names the wall tint, tree filter and weather that biomes.js draws.
  // This file also runs in the terrain worker, so the table lives here.
  const BIOMES = {
    frost: {
      name: 'Frost',
      ground: [23, 23, 24],
      foeGroundLuma: 82,
      patch: { c: [135, 138, 126], s: 0.24, t: 0.42, k: 0.6 },
      indoor: { c: [118, 128, 136], s: 0.3, t: 0.5, k: 0.45 },
      wall: [8, 13, 22],
      trees: 'saturate(0.45) brightness(1.12)',
      weather: { kind: 'snow', n: 90, color: '#eef3f7', size: 2.2, fall: 34, drift: -12 },
      grade: 'rgba(170,196,224,0.07)'
    },
    ash: {
      name: 'Ash',
      ground: [4, 2, 1],
      foeGroundLuma: 63,
      patch: { c: [76, 72, 65], s: 0.22, t: 0.36, k: 0.6 },
      trees: 'saturate(0.25) brightness(0.86)',
      weather: {
        kind: 'ash',
        n: 70,
        color: '#9c968c',
        size: 1.8,
        fall: 14,
        drift: 18,
        embers: 0.12
      },
      grade: 'rgba(120,96,80,0.06)'
    },
    salt: {
      name: 'Salt marsh',
      ground: [-9, -5, 0],
      foeGroundLuma: 62,
      patch: { c: [148, 150, 138], s: 0.3, t: 0.56, k: 0.55 },
      fleck: { c: [176, 178, 166], p: 0.01 },
      trees: 'saturate(0.6) hue-rotate(14deg)',
      weather: { kind: 'mist', n: 7, color: '200,214,210', alpha: 0.07 },
      grade: 'rgba(150,180,176,0.05)'
    },
    blackwood: {
      name: 'Blackwood',
      ground: [-12, -11, -6],
      foeGroundLuma: 46,
      patch: { c: [30, 40, 26], s: 0.28, t: 0.5, k: 0.5 },
      indoor: { c: [44, 54, 34], s: 0.35, t: 0.55, k: 0.35 },
      fleck: { c: [128, 44, 40], p: 0.005 },
      wall: [-10, -6, -8],
      moss: [38, 56, 28],
      trees: 'brightness(0.68) saturate(0.85) hue-rotate(-10deg)',
      weather: { kind: 'spores', n: 40, color: '#b9d79a', size: 1.6, fall: -6, drift: 4 },
      grade: 'rgba(8,22,10,0.12)'
    },
    heath: {
      name: 'Heath',
      ground: [7, 1, -6],
      foeGroundLuma: 60,
      patch: { c: [90, 66, 80], s: 0.2, t: 0.55, k: 0.35 },
      trees: 'saturate(0.7) sepia(0.2)',
      weather: { kind: 'dust', n: 26, color: '#b7ab93', size: 1.3, fall: 2, drift: 46 },
      grade: 'rgba(140,130,120,0.05)'
    },
    city: {
      name: 'Ruined city',
      ground: [9, 3, -3],
      foeGroundLuma: 71,
      patch: { c: [84, 76, 70], s: 0.26, t: 0.5, k: 0.4 },
      indoor: { c: [104, 102, 104], s: 0.22, t: 0.52, k: 0.3 },
      wall: [6, 4, 8],
      trees: 'saturate(0.55) brightness(0.9)',
      weather: {
        kind: 'ash',
        n: 36,
        color: '#8f8579',
        size: 1.5,
        fall: 10,
        drift: 10,
        embers: 0.2
      },
      grade: 'rgba(110,90,96,0.06)'
    },
    pilgrim: {
      name: 'Pilgrim road',
      ground: [12, 8, -6],
      foeGroundLuma: 67,
      patch: { c: [104, 92, 58], s: 0.2, t: 0.5, k: 0.4 },
      fleck: { c: [150, 96, 44], p: 0.006 },
      trees: 'sepia(0.4) saturate(1.1) hue-rotate(-14deg)',
      weather: { kind: 'leaves', n: 22, color: '#b8702e', size: 3, fall: 22, drift: 16 },
      grade: 'rgba(170,120,60,0.05)'
    },
    garden: {
      name: 'Overgrown garden',
      ground: [-4, 7, 2],
      foeGroundLuma: 62,
      patch: { c: [46, 74, 40], s: 0.3, t: 0.5, k: 0.4 },
      fleck: { c: [146, 98, 158], p: 0.012 },
      trees: 'saturate(1.25) hue-rotate(-6deg)',
      weather: { kind: 'motes', n: 34, color: '#f1e3a6', size: 1.6, fall: -4, drift: 3 },
      grade: 'rgba(160,190,110,0.04)'
    },
    mine: {
      name: 'Debt mine',
      ground: [14, 4, -10],
      indoor: { c: [96, 72, 42], s: 0.3, t: 0.5, k: 0.55 },
      fleck: { c: [168, 128, 58], p: 0.004 },
      wall: [16, 4, -8],
      weather: { kind: 'dust', n: 30, color: '#c0a072', size: 1.2, fall: 8, drift: 3 },
      grade: 'rgba(150,100,50,0.06)'
    },
    fever: {
      name: 'Fever wards',
      ground: [8, 13, 5],
      indoor: { c: [100, 106, 70], s: 0.34, t: 0.56, k: 0.4 },
      wall: [10, 14, 4],
      moss: [70, 82, 44],
      weather: { kind: 'mist', n: 6, color: '170,196,128', alpha: 0.06 },
      grade: 'rgba(130,160,90,0.06)'
    },
    gilded: {
      name: 'Gilded abbey',
      ground: [12, 8, -2],
      fleck: { c: [176, 146, 74], p: 0.003 },
      wall: [14, 9, 0],
      weather: { kind: 'motes', n: 28, color: '#f0cf7a', size: 1.5, fall: -3, drift: 2 },
      grade: 'rgba(200,160,80,0.05)'
    },
    bone: {
      name: 'Bone halls',
      ground: [6, 4, 0],
      indoor: { c: [112, 104, 88], s: 0.32, t: 0.55, k: 0.45 },
      fleck: { c: [150, 142, 120], p: 0.006 },
      wall: [9, 7, 2],
      weather: { kind: 'dust', n: 22, color: '#cfc4a8', size: 1.1, fall: 4, drift: 2 },
      grade: 'rgba(160,150,120,0.04)'
    },
    drowned: {
      name: 'Drowned halls',
      ground: [-7, 2, 7],
      indoor: { c: [40, 62, 52], s: 0.3, t: 0.5, k: 0.5 },
      wall: [-6, 4, 8],
      moss: [40, 66, 50],
      weather: { kind: 'drip', n: 14, color: '#9cc1c4', size: 1, fall: 260, drift: 0 },
      grade: 'rgba(60,110,120,0.07)'
    },
    // v0.25, the Hallowmere: a grey upland moor beside a mere, and the drowned
    // abbey's verdigris halls.
    mere: {
      name: 'Mere moor',
      ground: [-6, -2, 3],
      foeGroundLuma: 60,
      patch: { c: [86, 92, 84], s: 0.24, t: 0.54, k: 0.42 },
      fleck: { c: [150, 146, 120], p: 0.006 },
      trees: 'saturate(0.5) brightness(0.9)',
      weather: { kind: 'mist', n: 9, color: '196,208,206', alpha: 0.08 },
      grade: 'rgba(120,150,156,0.06)'
    },
    founders: {
      name: 'Founders’ halls',
      ground: [-8, 3, 4],
      indoor: { c: [46, 78, 66], s: 0.3, t: 0.5, k: 0.5 },
      wall: [-8, 5, 4],
      moss: [52, 84, 62],
      weather: { kind: 'drip', n: 18, color: '#9ccdc0', size: 1, fall: 260, drift: 0 },
      grade: 'rgba(60,120,104,0.08)'
    },
    caravan: {
      name: 'Caravan dust',
      ground: [10, 6, -4],
      indoor: { c: [98, 84, 60], s: 0.26, t: 0.52, k: 0.35 },
      weather: { kind: 'dust', n: 24, color: '#c4ad84', size: 1.2, fall: 3, drift: 14 },
      grade: 'rgba(160,120,70,0.05)'
    },
    roots: {
      name: 'Root cellar',
      ground: [8, 2, -6],
      indoor: { c: [62, 50, 34], s: 0.34, t: 0.5, k: 0.45 },
      wall: [4, -2, -8],
      moss: [52, 58, 30],
      weather: { kind: 'dust', n: 18, color: '#a89470', size: 1.1, fall: 6, drift: 1 },
      grade: 'rgba(110,80,40,0.05)'
    },
    heartwood: {
      name: 'Rootbound heart',
      ground: [8, -6, -6],
      patch: { c: [70, 42, 36], s: 0.26, t: 0.55, k: 0.35 },
      fleck: { c: [150, 40, 36], p: 0.006 },
      trees: 'hue-rotate(-28deg) saturate(1.1) brightness(0.86)',
      weather: { kind: 'spores', n: 36, color: '#e0806a', size: 1.6, fall: -5, drift: 3 },
      grade: 'rgba(120,30,20,0.06)'
    },
    hollows: {
      name: 'Memory hollows',
      ground: [-6, 0, 8],
      patch: { c: [46, 60, 74], s: 0.26, t: 0.55, k: 0.3 },
      trees: 'hue-rotate(18deg) saturate(0.8)',
      weather: { kind: 'motes', n: 30, color: '#a8c8ff', size: 1.6, fall: -4, drift: 2 },
      grade: 'rgba(70,100,160,0.06)'
    }
  };
  // First match wins. Areas not listed (the village, story scenes, the main
  // crypt, mill and monastery halls) keep their theme's own look.
  const BIOME_AREAS = [
    [/^(ub_pass|ub_fort)/, 'frost'],
    [/^(ub_coast|ash_orchard)/, 'ash'],
    [/^ub_marsh/, 'salt'],
    [/^(ub_forest|ub_grove)/, 'blackwood'],
    [/^ub_border/, 'heath'],
    [/^hm_fells/, 'mere'],
    [/^hm_abbey/, 'founders'],
    [/^(ub_city|ub_court)/, 'city'],
    [/^ab_road/, 'pilgrim'],
    [/^ab_garden/, 'garden'],
    [/^ab_mine/, 'mine'],
    [/^ab_hospice/, 'fever'],
    [/^ab_abbey/, 'gilded'],
    [/^(ossuary|ub_catacombs|crypt_depths)/, 'bone'],
    [/^(cistern|marshvault|floodworks|ub_sunken|ub_ship|monastery_foundations)/, 'drowned'],
    [/^ub_bandit/, 'caravan'],
    [/^(ub_cellar|cellar|quarry)/, 'roots'],
    [/^forest_heart/, 'heartwood'],
    [/^forest_roots/, 'hollows']
  ];
  for (const [key, spec] of Object.entries(BIOMES)) spec.key = key;
  C.BIOMES = BIOMES;
  C.BIOME_AREAS = BIOME_AREAS;
  const biomeCache = new Map();
  /** The regional biome of a map (or area id), or null when it keeps its theme's look. */
  C.biomeOf = function (m) {
    if (m?.terrainBiome !== undefined) return m.terrainBiome;
    const id = typeof m === 'string' ? m : m?.id;
    if (!id) return null;
    if (!biomeCache.has(id))
      biomeCache.set(id, BIOMES[BIOME_AREAS.find(([re]) => re.test(id))?.[1]] || null);
    return biomeCache.get(id);
  };
  // Representative ground under foes. Keep the unshaded Bellhollow lift in
  // the darkest regions and reserve a darker silhouette for brighter ground.
  const foeGroundByArea = { village: 42, forest: 45, ub_grove: 59, ub_grove_depths: 59 };
  C.foeGroundLuma = m => foeGroundByArea[m.id] ?? C.biomeOf(m)?.foeGroundLuma ?? foeGroundByArea.village;
  // Shared by indoor and outdoor ground. `land` fades the effect off roads and water.
  function biomeGround(m, x, y, base, land, indoor) {
    const b = C.biomeOf(m);
    if (!b || land <= 0) return base;
    base = base.map((v, i) => v + b.ground[i] * land * (indoor ? 1.3 : 1));
    const patch = indoor ? b.indoor : b.patch;
    if (patch) {
      const amount = clamp((noise(x * patch.s, y * patch.s) - patch.t) * 2.4) * land * patch.k,
        fine = noise(x * 4.3, y * 4.3);
      base = base.map((v, i) => mix(v, patch.c[i] + (fine - 0.5) * 6, amount));
    }
    if (b.fleck && hash(Math.floor(x * 5) + 17, Math.floor(y * 5) + 31) < b.fleck.p * land)
      base = base.map((v, i) => mix(v, b.fleck.c[i], 0.7));
    return base;
  }
  // Indoor materials use world coordinates, so joints continue through chunk edges.
  // Flagstones are deliberately larger than collision cells and vary by course.
  function indoorBase(m, x, y) {
    const broad = noise(x * 0.19, y * 0.19),
      grain = hash(Math.floor((x - y) * 32), Math.floor((x + y) * 16));
    if (
      m.ground?.[Math.floor(y)]?.[Math.floor(x)] === 3 ||
      m.grid?.[Math.floor(y)]?.[Math.floor(x)] === 2
    ) {
      const ripple =
        Math.sin(x * 13 + y * 19 + noise(x * 2, y * 2) * 3) * 2.5 +
        (broad - 0.5) * 7 +
        (grain - 0.5) * 2;
      return [20, 33, 31].map(v => Math.round(v + ripple));
    }
    if (m.theme === 'mill' || m.plankFloor) {
      const width = 0.56,
        wy = y + Math.sin(x * 0.31) * 0.009,
        row = Math.floor(wy / width),
        across = wy - row * width;
      const length = 2.8 + hash(row, 11) * 0.8,
        ux = x + hash(row, 17) * length,
        plank = Math.floor(ux / length),
        along = ux - plank * length;
      const tint = (hash(plank, row + 23) - 0.5) * 16,
        wear = (broad - 0.5) * 12;
      const grainLine = Math.sin(y * 87 + Math.sin(x * 0.63) * 1.7 + Math.sin(x * 2.1) * 0.24);
      const fibres = grainLine * 2.2 + Math.sin(y * 171 + Math.sin(x * 0.4) * 2) * 0.8;
      let shade = tint + wear + fibres + (grain - 0.5) * 3.5;
      if (Math.min(across, width - across) < 0.018) shade -= 21;
      else if (Math.min(across, width - across) < 0.035) shade += 3;
      if (Math.min(along, length - along) < 0.025) shade -= 17;
      // Paired nail heads near each plank end sit within the board, never on a tile grid.
      if (
        (along < 0.13 || along > length - 0.13) &&
        (Math.abs(across - 0.095) < 0.022 || Math.abs(across - width + 0.095) < 0.022)
      )
        shade -= 25;
      const base = [54, 43, 33];
      return base.map((v, i) =>
        Math.round(Math.max(0, Math.min(255, v + shade * (i === 2 ? 0.7 : 1))))
      );
    }
    const monastery = m.theme === 'monastery',
      sanctum = m.theme === 'sanctum',
      course = monastery ? 1.02 : 0.88;
    const wy = y + Math.sin(x * 0.7) * 0.018,
      row = Math.floor(wy / course),
      vy = wy - row * course;
    const nominal = (monastery ? 1.65 : 1.3) + hash(row, 3) * 0.45,
      ux = x + hash(row, 7) * nominal + Math.sin(y * 0.91) * 0.018,
      group = Math.floor(ux / (nominal * 2)),
      local = ux - group * nominal * 2,
      split = nominal * (0.75 + hash(group, row + 12) * 0.5),
      second = local >= split;
    const width = second ? nominal * 2 - split : split,
      stone = group * 2 + (second ? 1 : 0),
      vx = second ? local - split : local;
    const tint = (hash(stone, row + 29) - 0.5) * 17,
      weather = noise(x * 0.7, y * 0.7),
      edge = Math.min(vx, width - vx, vy, course - vy);
    const joint = 0.025 + (grain > 0.86 ? 0.018 : 0),
      base = sanctum ? [49, 41, 35] : monastery ? [59, 55, 44] : [52, 50, 42];
    let shade = tint + (broad - 0.5) * 10 + (weather - 0.5) * 8 + (grain - 0.5) * 4;
    if (edge < joint) return [13, 11, 9];
    if (edge < joint + 0.04) shade += vx < width * 0.5 && vy < course * 0.5 ? 14 : -18;
    // A minority of slabs carry an interrupted hairline fracture, with no repeated crosshatch.
    const fracture = hash(stone + 41, row + 5);
    if (fracture > 0.74 && vx > width * 0.12 && vx < width * 0.88) {
      const crack =
        course * (0.26 + fracture * 0.34) +
        (vx - width * 0.5) * 0.13 +
        Math.sin(vx * 15 + row) * 0.018;
      if (Math.abs(vy - crack) < 0.013 && grain > 0.2) shade -= 15;
    }
    // Damp patches mute the stone; broad variation avoids noisy concrete-like speckling.
    const damp = clamp((0.31 - weather) * 2.1);
    return base.map((v, i) =>
      Math.round(Math.max(0, Math.min(255, v + shade - damp * (i === 0 ? 8 : i === 1 ? 4 : 5))))
    );
  }
  // ------------------------------------------------------------------------------
  // v0.24 dungeon art: irregular flagstones. A power diagram (weighted Voronoi) of
  // jittered points in a domain-warped plane gives stones of uneven size and shape
  // with no repeat; every stone takes its own stone type, tint, wear, cracks and
  // chips from a hash of its id. Damp, moss in the joints, grime and occlusion along
  // the walls follow broad noise and the wall distance field. Each style (from
  // dungeon-dressing.js, sent to the worker as `floorStyle`) has its own parameters.
  const FLOORS = {
    crypt: { S: 1.02, J: 0.82, V: 0.55, joint: 0.035, base: [[58, 55, 47], [64, 59, 49], [68, 61, 49], [51, 49, 42], [57, 55, 51]], mortar: [13, 11, 9], damp: 0.34, moss: [47, 58, 36], crack: 0.3, wear: 1 },
    catacomb: { S: 0.86, J: 0.9, V: 0.6, joint: 0.038, base: [[56, 49, 41], [62, 54, 43], [70, 61, 48], [48, 44, 37], [54, 49, 43]], mortar: [14, 11, 8], damp: 0.32, moss: [42, 48, 32], crack: 0.42, wear: 0.7, dust: 1 },
    cistern: { S: 1.08, J: 0.78, V: 0.5, joint: 0.037, base: [[43, 52, 48], [39, 48, 45], [53, 61, 55], [42, 48, 45], [49, 57, 53]], mortar: [9, 13, 12], damp: 0.62, moss: [38, 58, 40], crack: 0.3, wear: 0.4, wet: 1 },
    monastery: { S: 1.3, J: 0.58, V: 0.4, joint: 0.033, base: [[65, 60, 49], [59, 55, 46], [69, 62, 48], [53, 51, 43], [63, 58, 51]], mortar: [14, 12, 9], damp: 0.25, moss: [50, 56, 37], crack: 0.25, wear: 1.2 },
    sanctum: { S: 1.18, J: 0.66, V: 0.45, joint: 0.034, base: [[60, 46, 37], [55, 43, 34], [70, 51, 40], [49, 41, 34], [64, 49, 40]], mortar: [14, 10, 8], damp: 0.28, moss: [48, 44, 36], crack: 0.35, wear: 1 },
    fort: { S: 0.6, J: 0.92, V: 0.3, joint: 0.036, base: [[56, 53, 47], [52, 51, 46], [63, 59, 50], [46, 46, 42], [55, 52, 47]], mortar: [12, 11, 9], damp: 0.3, moss: [44, 52, 34], crack: 0.15, wear: 0.8, cobble: 1 },
    mine: { S: 1.6, J: 1, V: 0.6, joint: 0.032, base: [[55, 48, 39], [52, 46, 39], [65, 54, 42], [47, 43, 36], [53, 47, 40]], mortar: [13, 10, 8], damp: 0.3, moss: [44, 50, 34], crack: 0.6, wear: 0.5, rough: 1, dust: 1 },
    cavern: { S: 1.36, J: 0.94, V: 0.65, joint: 0.046, base: [[53, 55, 50], [62, 65, 62], [44, 51, 49], [68, 64, 56], [51, 57, 57]], mortar: [10, 13, 12], damp: 0.67, moss: [50, 61, 43], crack: 0.76, wear: 0.65, rough: 1, wet: 1 }
  };
  C.DUNGEON_FLOORS = FLOORS;
  const ih = (x, y, s) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  // Value noise on the integer hash: the flagstones call it a dozen times a pixel,
  // and Math.imul is several times cheaper than the sine hash the outdoors uses.
  function vnoise(x, y) {
    const xx = Math.floor(x),
      yy = Math.floor(y),
      u = x - xx,
      v = y - yy,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v),
      a = ih(xx, yy, 77),
      b = ih(xx + 1, yy, 77),
      c = ih(xx, yy + 1, 77),
      d = ih(xx + 1, yy + 1, 77);
    return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
  }
  const floorStyle = m =>
    (m.theme === 'cavern' ? 'cavern' : m.floorStyle) ||
    m.dungeonArt?.style ||
    C.dungeonStyle?.(m) ||
    (m.theme === 'mill' ? 'mill' : m.theme === 'monastery' ? 'monastery' : m.theme === 'sanctum' ? 'sanctum' : 'crypt');
  C.floorStyleOf = floorStyle;
  // The 3x3 feature points around the last grid cell asked for (pixels come in rows).
  const near = { ix: NaN, iy: NaN, F: null, pts: new Float64Array(27) };
  function features(F, ix, iy) {
    if (near.ix === ix && near.iy === iy && near.F === F) return near.pts;
    near.ix = ix;
    near.iy = iy;
    near.F = F;
    let n = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cx = ix + i,
          cy = iy + j;
        // Rows of cobbles are staggered; other stones scatter freely.
        const stagger = F.cobble ? (cy & 1) * 0.5 : 0;
        near.pts[n++] = cx + 0.5 + stagger + (ih(cx, cy, 1) - 0.5) * F.J;
        near.pts[n++] = cy + 0.5 + (ih(cx, cy, 2) - 0.5) * F.J;
        near.pts[n++] = ih(cx, cy, 3) * F.V;
      }
    return near.pts;
  }
  function flagstone(m, x, y, F) {
    // Domain warp bends the joints so no edge runs dead straight for long.
    const cavern = F === FLOORS.cavern, warp = cavern ? 0.62 : 0.28,
      wx = x + (vnoise(x * 1.1 + 7, y * 1.1) - 0.5) * warp * F.S,
      wy = y + (vnoise(x * 1.1, y * 1.1 + 3) - 0.5) * warp * F.S,
      gx = wx / F.S,
      gy = wy / F.S,
      ix = Math.floor(gx),
      iy = Math.floor(gy),
      pts = features(F, ix, iy);
    let d1 = Infinity,
      d2 = Infinity,
      a = 0,
      b = 0;
    for (let k = 0; k < 9; k++) {
      const px = pts[k * 3],
        py = pts[k * 3 + 1],
        d = (gx - px) * (gx - px) + (gy - py) * (gy - py) - pts[k * 3 + 2];
      if (d < d1) {
        d2 = d1;
        b = a;
        d1 = d;
        a = k;
      } else if (d < d2) {
        d2 = d;
        b = k;
      }
    }
    const ax = pts[a * 3],
      ay = pts[a * 3 + 1],
      bx = pts[b * 3],
      by = pts[b * 3 + 1],
      sep = Math.hypot(bx - ax, by - ay) || 1,
      edge = ((d2 - d1) / (2 * sep)) * F.S, // tiles to the joint
      sx = ix + (a % 3) - 1,
      sy = iy + Math.floor(a / 3) - 1;
    // The stone: a type from the style's quarry, its own tint and a warm/cool drift.
    const type = F.base[Math.floor(ih(sx, sy, 4) * F.base.length)],
      tint = (ih(sx, sy, 5) - 0.5) * 11,
      warm = (vnoise(x * 0.06 + 40, y * 0.06) - 0.5) * 10,
      broad = vnoise(x * 0.19, y * 0.19),
      fine = vnoise(x * 5.3, y * 5.3),
      grain = ih(Math.floor((x - y) * 32), Math.floor((x + y) * 16), 9);
    const rim = clamp(1 - (edge - F.joint) / (F.cobble ? 0.13 : 0.075));
    // The projected upper left is negative world x. Use the actual joint's
    // normal for the bevel so a single stone can catch light on several sides.
    const facing = (ax - bx) / sep;
    const bevel = facing < 0 ? 18 * -facing : -22 * facing;
    const damp = clamp((F.damp - vnoise(x * 0.31 + 3, y * 0.31 + 17)) * 2.6);
    const jw = F.joint * (0.82 + fine * 0.43);
    const wall = wallDistance(m, x, y);
    const ao = clamp(1 - wall / 1.35);
    const dim = 1 - ao * ao * 0.56;
    const grit = (grain - 0.5) * 7;
    // Leave the bottom of the joint black, with occasional moss along the lip.
    if (edge < jw) {
      const moss = clamp((fine - 0.58) * 3.3) * damp * clamp(1.6 - wall) * edge / jw;
      return F.mortar.map((v, i) => Math.round(Math.max(0, mix(v + grit * 0.4, F.moss[i], moss) * dim)));
    }
    const worn = clamp((vnoise(x * 0.33 + 9, y * 0.33 + 5) - 0.54) * 3) * F.wear;
    const dirt = clamp((0.42 - fine) * 1.8) * (rim + ao * 0.75) * 15;
    let shade = tint + (broad - 0.5) * 12 + (fine - 0.5) * (F.rough ? 19 : 14) + grit +
      rim * bevel + worn * 9 - dirt;
    if (F.cobble) shade += (0.4 - Math.min(1, Math.hypot(gx - ax, gy - ay) * 1.4)) * 14;
    if (ih(sx, sy, 6) < F.crack) {
      const dx = gx - ax, dy = gy - ay, slant = (ih(sx, sy, 7) - 0.5) * 2.7;
      const fracture = dy - dx * slant - (fine - 0.5) * 0.15;
      const branch = fracture + (dx + 0.08) * (slant > 0 ? 1.12 : -1.12);
      if (Math.abs(fracture) < 0.026 / F.S || (dx > -0.08 && dx < 0.21 && Math.abs(branch) < 0.024 / F.S))
        shade -= 24;
      else if (fracture > 0 && fracture < 0.066 / F.S)
        shade += (1 - damp * 0.6) * 9;
    }
    // Pockmarks have a dark cavity and a small lip that catches the light.
    const px = x * 7.3 + y * 1.7, py = y * 8.2 - x * 1.2;
    const pit = ih(Math.floor(px), Math.floor(py), 109);
    if (pit > 0.79) {
      const u = px - Math.floor(px) - 0.5, v = py - Math.floor(py) - 0.5;
      const hole = Math.abs(u) + Math.abs(v) * 1.15;
      if (hole < 0.22) shade -= 12 + damp * 5;
      else if (hole < 0.43 && u + v > 0.14) shade += 7;
    }
    if (ih(sx, sy, 8) > 0.65 && edge < 0.14 && fine + grain * 0.22 > 0.69) shade -= 14;
    if (cavern) {
      // Loose chips cast a dark contact shadow and catch light on the upper edge.
      if (pit < 0.25 && edge > 0.09) {
        const u = px - Math.floor(px) - 0.48, v = py - Math.floor(py) - 0.46;
        const chip = Math.abs(u - v * 0.18) + Math.abs(v) * 1.25;
        if (chip < 0.34) shade += u + v < -0.02 ? 28 : u + v < 0.10 ? 13 : -18;
        else if (chip < 0.43 && u + v > 0) shade -= 13;
      }
      if (wall < 3.2) {
        // Roots from the ledges split into narrower tendrils as they reach the floor.
        const coil = x * 0.36 - y * 0.48 + vnoise(x * 0.69, y * 0.39) * 0.72;
        const root = Math.abs(coil - Math.round(coil));
        const taper = clamp(1 - wall / 3.2) * (0.45 + broad * 0.55);
        shade -= clamp(1 - root / (0.15 * taper)) * taper * 43;
        if (root < 0.14 * taper && root > 0.055 * taper) shade += taper * 12;
      }
    }
    let R_ = type[0] + warm * 0.6 + shade - damp * 10,
      G_ = type[1] + warm * 0.2 + shade - damp * 7,
      B_ = type[2] - warm * 0.5 + shade - damp * 6;
    if (F.dust && damp < 0.25 && grain > 0.87 && fine > 0.55) {
      const dust = (fine - 0.55) * (1.2 + ao);
      R_ = mix(R_, 107, dust);
      G_ = mix(G_, 98, dust);
      B_ = mix(B_, 80, dust);
    }
    if (F.wet && damp > 0.27 && rim < 0.45) {
      const phase = (x + y) * 4.1 + fine * 0.62;
      const sheen = clamp((phase % 1 - 0.8) * 5) * clamp((fine - 0.42) * 2.2) * damp;
      R_ += sheen * (cavern ? 35 : 21);
      G_ += sheen * (cavern ? 48 : 32);
      B_ += sheen * (cavern ? 55 : 31);
    }
    R_ *= dim;
    G_ *= dim;
    B_ *= dim;
    const q = v => Math.round(v < 0 ? 0 : v > 255 ? 255 : v);
    return [q(R_), q(G_), q(B_)];
  }
  function plankGrime(m, x, y, rgb) {
    const wall = wallDistance(m, x, y),
      ao = clamp(1 - wall / 1.3),
      soot = clamp((vnoise(x * 0.45 + 31, y * 0.45 + 7) - 0.5) * 2.8);
    return rgb.map((v, i) => Math.round(Math.max(0, v * (1 - ao * ao * 0.48) - soot * (i === 0 ? 19 : 16))));
  }
  function indoorColor(m, x, y) {
    // Review G-01: a furnished fixed interior (the inn, the pilgrim's room) has planks.
    const style = m.plankFloor ? 'mill' : m.id === 'inn' || m.theme === 'inn' ? null : floorStyle(m),
      F = style && FLOORS[style],
      wetCell =
        m.ground?.[Math.floor(y)]?.[Math.floor(x)] === 3 || m.grid?.[Math.floor(y)]?.[Math.floor(x)] === 2;
    let rgb;
    if (F && !wetCell) rgb = flagstone(m, x, y, F);
    else {
      rgb = indoorBase(m, x, y);
      if (style === 'mill' && !wetCell) rgb = plankGrime(m, x, y, rgb);
    }
    return finishIndoor(m, x, y, rgb);
  }
  function finishIndoor(m, x, y, rgb) {
    const wet =
        m.ground?.[Math.floor(y)]?.[Math.floor(x)] === 3 ||
        m.grid?.[Math.floor(y)]?.[Math.floor(x)] === 2;
    if (wet || !C.biomeOf(m)) return rgb;
    return biomeGround(m, x, y, rgb, 1, true).map(v => Math.round(Math.max(0, Math.min(255, v))));
  }
  C.burialGloom = function (m, x, y) {
    if (m.id !== 'village') return 0;
    const cemetery = clamp(1 - Math.hypot((x - 13) / 17, (y - 29) / 18));
    const unquiet = clamp(1 - Math.hypot((x - 29) / 24, (y - 9) / 18));
    return Math.max(cemetery, unquiet);
  };

  // The shoreline is a signed distance from the existing water mask, sampled at
  // cell centres. Two chamfer passes let it shade a bank and a shallow shelf even
  // around a one-cell pool. Neither the ground array nor the collision grid is written.
  const shores = new WeakMap();
  function shoreField(m) {
    if (shores.has(m)) return shores.get(m);
    const w = m.w + 2, h = m.h + 2;
    const wet = new Uint8Array(w * h);
    let hasWater = false;
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++)
        if (C.groundAt(m, x, y) === 3) {
          wet[(y + 1) * w + x + 1] = 1;
          hasWater = true;
        }
    if (!hasWater) {
      shores.set(m, null);
      return null;
    }
    const d = new Float32Array(w * h).fill(8);
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, v = wet[i];
        if (wet[i - 1] !== v || wet[i + 1] !== v || wet[i - w] !== v || wet[i + w] !== v) d[i] = 0.5;
      }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414);
      }
    for (let y = h - 2; y > 0; y--)
      for (let x = w - 2; x > 0; x--) {
        const i = y * w + x;
        d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w - 1] + 1.414, d[i + w + 1] + 1.414);
      }
    for (let i = 0; i < d.length; i++) if (!wet[i]) d[i] = -d[i];
    const result = { d, w };
    shores.set(m, result);
    return result;
  }
  function shoreDepth(m, shore, x, y) {
    if (!shore || x < 0 || y < 0 || x >= m.w || y >= m.h) return -8;
    const xx = Math.floor(x + 0.5), yy = Math.floor(y + 0.5);
    return bilinear(shore.d, shore.w, yy * shore.w + xx, x + 0.5 - xx, y + 0.5 - yy);
  }

  const WATER = {
    river: { bank: [68, 61, 43], shelf: [49, 72, 65], deep: [24, 46, 48], rim: [114, 132, 115], falloff: 0.68, edge: 0.30 },
    fen: { bank: [61, 55, 39], shelf: [63, 72, 50], deep: [28, 47, 42], rim: [120, 122, 79], falloff: 0.78, edge: 0.38, reeds: true },
    salt: { bank: [81, 75, 58], shelf: [61, 79, 69], deep: [32, 54, 53], rim: [142, 145, 120], falloff: 0.78, edge: 0.44, reeds: true },
    ash: { bank: [75, 67, 59], shelf: [48, 73, 71], deep: [23, 45, 50], rim: [146, 155, 141], falloff: 0.25, edge: 0.56 },
    frost: { bank: [78, 82, 79], shelf: [94, 120, 124], deep: [47, 77, 89], rim: [163, 183, 181], falloff: 0.38, edge: 0.74, ice: true },
    mere: { bank: [66, 64, 46], shelf: [54, 75, 65], deep: [22, 43, 47], rim: [116, 132, 110], falloff: 0.38, edge: 0.31, reeds: true }
  };
  // Riverford's channel and the fen's slow water use the same authored ground layer.
  const waterStyle = (m, x, y) =>
    m.id === 'village' && (y >= 64 || x < 85) ? WATER.fen : WATER[C.biomeOf(m)?.key] || WATER.river;

  C.waterGlints = function (m) {
    const shore = shoreField(m);
    if (!shore || m.id === 'ub_pass') return null;
    if (shore.glints) return shore.glints;
    const glints = new Map(), sea = m.id === 'ub_coast';
    for (let y = 0; y < m.h; y++)
      for (let x = 0; x < m.w; x++) {
        const pick = ih(x, y, 113);
        if (pick < 0.86 || shore.d[(y + 1) * shore.w + x + 1] < (sea ? 1.5 : 0.5)) continue;
        const key = Math.floor(x / 16) + ',' + Math.floor(y / 16);
        if (!glints.has(key)) glints.set(key, []);
        glints.get(key).push({
          x: (x - y) * 32 + (ih(x, y, 114) - 0.5) * 12,
          y: (x + y + 1) * 16,
          length: (pick - 0.86) * (sea ? 156 : 83) + 4
        });
      }
    return (shore.glints = glints);
  };

  // Stagger the facets so both a crown of small gravel and a street of broad
  // cobbles can share the same chipped edge, shadowed joint and worn upper face.
  function stoneRelief(x, y, paved) {
    y += paved ? (vnoise(x * 0.21, y * 0.27) - 0.5) * 0.55 : x * 0.04;
    const row = Math.floor(y);
    x += (row & 1) * 0.5 + (paved ? ih(row, 0, 44) * 0.42 : 0);
    const group = Math.floor(x / 2), local = x - group * 2;
    const split = paved ? 0.68 + ih(group, row, 45) * 0.64 : 1;
    const second = local >= split, width = second ? 2 - split : split;
    const col = group * 2 + Number(second), roll = ih(col, row, 46);
    const u = (local - (second ? split : 0)) / width - 0.5, v = y - row - 0.5;
    const shape = Math.max(Math.abs(u + v * 0.2), Math.abs(v - u * 0.14),
      (Math.abs(u) + Math.abs(v)) * (paved ? 0.58 + roll * 0.12 : 0.62));
    const edge = (paved ? 0.43 : 0.23) + roll * (paved ? 0.06 : 0.17) - shape;
    if (edge < 0) return paved ? -23 + clamp(1 + edge * 10) * 8 : 0;
    const bevel = clamp(edge * 17);
    const arris = u + v < 0 ? 23 : -15;
    if (!paved) return mix(arris, 5 + roll * 22, bevel);
    const glint = arris > 0 && roll > 0.55 && u < -0.17 && v > -0.3 ?
      clamp(1 - Math.abs(edge - 0.032) * 23) * 19 : 0;
    const flake = Math.abs(u + 0.17 + roll * 0.25) + Math.abs(v + 0.23) * 0.8;
    const spall = roll > 0.68 && flake < 0.2 ? (flake < 0.12 ? -18 : 8) : 0;
    return mix(arris, 5 + roll * 22, bevel) + glint + spall;
  }

  const channel = v => Math.round(Math.max(0, Math.min(255, v)));

  function nightGround(m, x, y, broad, fine, grain, gloom, roadEdge, depth, water) {
    const medium = vnoise(x * 0.68 + 17, y * 0.68 - 4);
    const tuft = clamp((fine - 0.24) * 1.8);
    const grass = (broad - 0.5) * 19 + (medium - 0.5) * 29 + (tuft - 0.5) * 18 + grain * 17;
    const trampled = clamp((0.42 - medium) * 2.8);
    // Grass in the Rootbound Wood catches more sky than the blackwood understory.
    const woodland = m.id === 'village' ? 0 : 19;
    let r = 30 + grass + woodland + trampled * 8 - gloom * 6,
      g = 37 + grass + woodland - trampled * 4 - gloom * 7,
      b = 28 + grass + woodland + trampled * 4 - gloom * 4;
    const road = clamp(0.5 - (roadEdge + (fine - 0.5) * 0.48) * 2.1);
    if (road > 0) {
      const cross = roadSample(m, x, y, true);
      const rut = clamp(1 - Math.abs(cross - 0.49 - (medium - 0.5) * 0.12) * 7.5);
      const crown = clamp(1 - cross * 1.9);
      const gravel = stoneRelief(x * 4.1, y * 4.7, false) * (0.25 + crown * 0.35);
      const mud = gravel + crown * 8 - rut * (12 + medium * 12) + (fine - 0.5) * 20 + grain * 12;
      const puddle = clamp((medium - 0.66) * 8) * clamp((rut - 0.52) * 3);
      const ripple = (x + y) * 3.2 + medium * 0.71;
      const glint = clamp((ripple - Math.floor(ripple) - 0.92) * 12) * clamp((fine - 0.56) * 2.1);
      r = mix(r, mix(44 + mud, mix(20, 62, glint), puddle), road);
      g = mix(g, mix(36 + mud, mix(28, 101, glint), puddle), road);
      b = mix(b, mix(29 + mud, mix(28, 96, glint), puddle), road);
    }
    const paved = clamp((coverage(m, x, y, 1) - 0.25 + (fine - 0.5) * 0.35) * 1.72);
    if (paved > 0) {
      const warp = (medium - 0.5) * 0.43;
      const relief = stoneRelief(x * 2.66 + warp, y * 2.94 - warp, true);
      const seam = clamp((-relief - 13) / 8);
      const wear = clamp((medium - 0.48) * 2.6) * clamp((0.78 - broad) * 2.3);
      const edgeMoss = clamp((1 - paved) * (medium + fine) * 0.49 +
        seam * clamp((fine - 0.58) * 1.8) * medium);
      const stone = relief + (fine - 0.5) * 15 + grain * 13 + (broad - 0.5) * 10;
      r = mix(r, mix(mix(42 + stone, 15 + grain * 4, seam), 44 + (fine - 0.5) * 15, wear * 0.77), paved);
      g = mix(g, mix(mix(42 + stone, 15 + grain * 4, seam), 36 + (fine - 0.5) * 15, wear * 0.77), paved);
      b = mix(b, mix(mix(39 + stone, 13 + grain * 4, seam), 29 + (fine - 0.5) * 15, wear * 0.77), paved);
      r = mix(r, 47 + grass, edgeMoss);
      g = mix(g, 58 + grass, edgeMoss);
      b = mix(b, 36 + grass, edgeMoss);
    }
    if (depth > -1.15) {
      const bank = clamp(1.05 + depth + (fine - 0.5) * 0.65) * (1 - road * 0.83);
      const shingle = stoneRelief(x * 3.4, y * 4.2, false) * 0.47;
      r = mix(r, 47 + shingle, bank);
      g = mix(g, 39 + shingle, bank);
      b = mix(b, 30 + shingle, bank);
      if (water) {
        const style = waterStyle(m, x, y);
        const deep = clamp((depth - 0.24) * style.falloff);
        const phase = (x + y) * 1.6 + medium * 1.3;
        const crest = clamp((phase - Math.floor(phase) - 0.82) * 5) * fine;
        const sheen = crest * 12 + (broad - 0.5) * 7;
        const rim = clamp(1 - Math.abs(depth - 0.24 + (fine - 0.5) * 0.22) * 3.5) * (0.24 + fine * 0.25);
        r = mix(r, mix(mix(style.shelf[0] * 0.67, style.deep[0] * 0.78, deep), 62, rim) + sheen, water);
        g = mix(g, mix(mix(style.shelf[1] * 0.67, style.deep[1] * 0.78, deep), 101, rim) + sheen, water);
        b = mix(b, mix(mix(style.shelf[2] * 0.67, style.deep[2] * 0.78, deep), 96, rim) + sheen, water);
      }
    }
    let dim = 1;
    if (x >= 0 && y >= 0 && x < m.w && y < m.h) {
      const canopy = canopies.get(m), ix = Math.floor(x), iy = Math.floor(y);
      const shadow = canopy ? bilinear(canopy.shade, canopy.w, iy * canopy.w + ix, x - ix, y - iy) : 0;
      dim -= Math.max(shadow * 0.29, clamp(1 - wallDistance(m, x, y) * 2) * 0.35);
    }
    // Broad cloud cover softens the moonlight. Only the material relief varies
    // at the scale of a cobble, and joints and ruts still hold their own shade.
    const exposure = clamp((broad - 0.18) / 0.72);
    const roughness = clamp((Math.max(r, g, b) - 20) / 31);
    const moon = exposure * exposure * (3 - 2 * exposure) * (0.50 + roughness * 0.50) *
      (1 - water) * (1 - gloom * 0.2) * 35;
    const shade = 2 + paved * 4;
    r = (r - shade + moon * 0.88) * dim;
    g = (g - shade + moon) * dim;
    b = (b - shade + moon * (0.86 + paved * 0.12)) * dim;
    const highlight = Math.max(0, r * 0.2126 + g * 0.7152 + b * 0.0722 - 84);
    const shoulder = highlight * highlight / (11 + highlight);
    return [channel(r - shoulder), channel(g - shoulder), channel(b - shoulder)];
  }

  // The walkable bog and ice hazards use their own authored footprints. Bake
  // those surfaces with the same materials while keeping the terrain mask dry.
  C.hazardWaterColor = function (kind, depth, x, y) {
    const frozen = kind === 'ice', broken = kind === 'broken';
    const style = kind === 'bog' ? WATER.salt : WATER.frost;
    const fine = vnoise(x * 3.8, y * 4.2), broad = vnoise(x * 0.9, y * 0.9);
    depth += (fine - 0.5) * 0.19;
    const shore = clamp(depth * 2.8 + 0.32);
    const far = clamp((depth - 0.22) * 0.71);
    const rim = clamp(1 - Math.abs(depth - 0.23) * 4.8) * (0.32 + fine * 0.45);
    const gravel = stoneRelief(x * 4.2, y * 4.8, false);
    const phase = (x + y) * 1.5 + broad * 1.55;
    const crest = clamp((phase - Math.floor(phase) - 0.74) * 4) * fine;
    const iceFissure = Math.abs(x * 0.65 - y * 0.47 + broad * 1.7);
    const detail = (broad - 0.5) * 17 + crest * 20 -
      (frozen && iceFissure % 1 < 0.046 ? 15 : 0);
    const shade = i => {
      const deep = broken ? WATER.ash.deep[i] : style.deep[i];
      return channel(mix(style.bank[i] + gravel, mix(mix(style.shelf[i], deep, far), style.rim[i], rim) + detail, shore));
    };
    return [shade(0), shade(1), shade(2), channel(clamp((depth + 0.68) * 2.25) * 245)];
  };

  C.terrainColor = function (m, x, y) {
    const outdoor = m.id === 'village' || m.theme === 'forest';
    if (!outdoor) return indoorColor(m, x, y);
    const broad = vnoise(x * 0.16, y * 0.16), fine = vnoise(x * 3.8, y * 3.8);
    const grain = ih(Math.floor((x - y) * 24), Math.floor((x + y) * 12), 21) - 0.5;
    const gloom = C.burialGloom(m, x, y), biome = C.biomeOf(m);
    const edge = roadSample(m, x, y);
    const road = edge < 0.7 ? clamp(0.53 - (edge + (fine - 0.5) * 0.58) * 2.15) : 0;
    const depth = shoreDepth(m, shoreField(m), x, y);
    const water = clamp(0.5 + depth * 2.1 + (fine - 0.5) * 0.55);
    if (!biome) return nightGround(m, x, y, broad, fine, grain, gloom, edge, depth, water);
    const land = (1 - water * 0.9) * (1 - road * 0.65);
    const stone = clamp((coverage(m, x, y, 1) - 0.23) * 1.6);
    let r = mix(44 + broad * 15 - gloom * 9, 74, stone),
      g = mix(50 + broad * 14 - gloom * 11, 75, stone),
      b = mix(40 + broad * 11 - gloom * 7, 64, stone);
    if (biome) {
      r += biome.ground[0] * land;
      g += biome.ground[1] * land;
      b += biome.ground[2] * land;
      const patch = biome.patch;
      if (patch) {
        const amount = clamp((vnoise(x * patch.s, y * patch.s) - patch.t) * 2.4) * land * patch.k;
        const fleck = (fine - 0.5) * 6;
        r = mix(r, patch.c[0] + fleck, amount);
        g = mix(g, patch.c[1] + fleck, amount);
        b = mix(b, patch.c[2] + fleck, amount);
      }
      if (biome.fleck && ih(Math.floor(x * 5), Math.floor(y * 5), 81) < biome.fleck.p * land) {
        r = mix(r, biome.fleck.c[0], 0.7);
        g = mix(g, biome.fleck.c[1], 0.7);
        b = mix(b, biome.fleck.c[2], 0.7);
      }
    }
    if (road && water < 1) {
      const cross = roadSample(m, x, y, true);
      const town = m.town || (m.id === 'hm_fells' && m.safeZones?.[0]);
      const paved = town && x >= town.x && x < town.x + town.w && y >= town.y && y < town.y + town.h;
      const rut = clamp(1 - Math.abs(cross - 0.54 - (fine - 0.5) * 0.08) * 6.4);
      const crown = clamp(1 - cross * 2.25);
      const damp = vnoise(x * 0.7, y * 0.7);
      const puddle = clamp((damp + rut * 0.19 - 0.76) * 7) * rut;
      const lip = puddle * clamp((fine - 0.53) * 9) * 14;
      const relief = paved
        ? stoneRelief(x * 2.1, y * 2.4, true) - damp * 7
        : stoneRelief(x * 4.1, y * 4.7, false) * (0.32 + crown * 0.68) +
          crown * 8 - rut * (13 + damp * 10) + grain * 9;
      const tone = relief + fine * 9 - gloom * 9;
      r = mix(r, mix(paved ? 75 : 76, 43, puddle) + tone + lip, road);
      g = mix(g, mix(paved ? 73 : 63, 55, puddle) + tone + lip, road);
      b = mix(b, mix(paved ? 64 : 47, 53, puddle) + tone + lip, road);
    }
    let speck = grain * 13 + (fine - 0.5) * 7;
    if (depth > -1.15) {
      const style = waterStyle(m, x, y);
      const bank = clamp(1.05 + depth + (fine - 0.5) * 0.65) * (1 - road * 0.83);
      const shingle = stoneRelief(x * 3.4, y * 4.2, false) * (style === WATER.ash ? 0.86 : 0.47);
      const fringe = style.reeds && ih(Math.floor(x * 13), Math.floor(y * 13), 66) > 0.86 ? 14 : 0;
      r = mix(r, style.bank[0] + shingle - fringe, bank);
      g = mix(g, style.bank[1] + shingle + fringe, bank);
      b = mix(b, style.bank[2] + shingle - fringe * 0.4, bank);
      if (water) {
        const deep = clamp((depth - 0.27) * style.falloff);
        const phase = (x + y) * 1.6 + vnoise(x * 0.51, y * 0.51) * 1.3;
        const crest = clamp((phase - Math.floor(phase) - 0.74) * 3.8) * clamp((fine - 0.26) * 1.8);
        const shelf = style === WATER.ash ? 0.33 : 0.20;
        const rim = clamp(1 - Math.abs(depth - shelf + (fine - 0.5) * 0.32) * 4.5) *
          style.edge * (0.28 + fine * 0.72);
        const fissure = style.ice && Math.abs((x * 0.73 - y * 0.59 + broad * 3) % 1) < 0.045 ? 12 : 0;
        const fleck = (crest - 0.22) * (style === WATER.ash ? 17 : 10) + (broad - 0.5) * 9 - fissure;
        r = mix(r, mix(mix(style.shelf[0], style.deep[0], deep), style.rim[0], rim) + fleck, water);
        g = mix(g, mix(mix(style.shelf[1], style.deep[1], deep), style.rim[1], rim) + fleck, water);
        b = mix(b, mix(mix(style.shelf[2], style.deep[2], deep), style.rim[2], rim) + fleck, water);
        speck *= 1 - water * 0.78;
      }
    }
    return [channel(r + speck), channel(g + speck), channel(b + speck)];
  };
  C.NIGHT_GROUND_TINT = '#e9edf4';
  const nightTint = C.NIGHT_GROUND_TINT.slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255);
  const neutralTint = [1, 1, 1];
  // Both the worker and the synchronous fallback bake the same world samples.
  C.terrainChunk = function (m, cx, cy, requestedStep) {
    const step = requestedStep === 1 ? 1 : 2;
    const width = 1088 / step, height = 576 / step;
    const pixels = new Uint8ClampedArray(width * height * 4);
    const outdoor = m.id === 'village' || m.theme === 'forest';
    const tint = outdoor && !C.biomeOf(m) ? nightTint : neutralTint;
    const grid = m.dungeonArt?.floorGrid || m.grid;
    const x0 = cx * 16, y0 = cy * 16;
    const x1 = outdoor ? x0 + 16 : Math.min(m.w, x0 + 16);
    const y1 = outdoor ? y0 + 16 : Math.min(m.h, y0 + 16);
    for (let py = 0; py < height; py++) {
      const b = (py * step - 16) / 16;
      for (let px = 0; px < width; px++) {
        const a = (px * step - 544) / 32;
        const x = x0 + (a + b) / 2, y = y0 + (b - a) / 2;
        // A two-pixel overlap keeps the chunk edges covered while filtering the preview.
        if (x < x0 - 0.06 || y < y0 - 0.06 || x > x1 + 0.06 || y > y1 + 0.06) continue;
        if (!outdoor) {
          const cell = grid[Math.floor(y)]?.[Math.floor(x)];
          if (cell !== 0 && cell !== 2) continue;
        }
        const rgb = C.terrainColor(m, x, y), i = (py * width + px) * 4;
        pixels[i] = rgb[0] * tint[0];
        pixels[i + 1] = rgb[1] * tint[1];
        pixels[i + 2] = rgb[2] * tint[2];
        pixels[i + 3] = 255;
      }
    }
    return { step, width, height, pixels };
  };
  C.terrainNoise = noise;
})();
