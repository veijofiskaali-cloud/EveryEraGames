'use strict';
(() => {
  const C = Cleric;
  // Fixed outdoor regions keep their geography across expeditions and save loads.
  // Paths connect in a network; each side has its own return portal.
  const specs = [
    {
      id: 'ub_border',
      name: 'The Grey Borderlands',
      biome: 'border',
      level: 6,
      landmarks: ['The abandoned farm', 'The broken wagon', 'The west fields', 'The old toll house']
    },
    {
      id: 'ub_forest',
      name: 'The Blackwood',
      biome: 'forest',
      level: 7,
      landmarks: [
        'The sacred grove',
        'The old charcoal camp',
        'The hunters’ crossing',
        'The hollow trees'
      ]
    },
    {
      id: 'ub_pass',
      name: 'The Stoneback Pass',
      biome: 'pass',
      level: 8,
      landmarks: ['The northern cairn', 'The ruined redoubt', 'The broken bridge', 'The high watch']
    },
    {
      id: 'ub_city',
      name: 'The Unburied City',
      biome: 'city',
      level: 10,
      landmarks: [
        'The disputed gate',
        'The old market',
        'The quiet courtyard',
        'The magistrate’s avenue'
      ]
    },
    {
      id: 'ub_marsh',
      name: 'The Saltfen',
      biome: 'marsh',
      level: 8,
      landmarks: [
        'The reed shelter',
        'The drowned houses',
        'The old boardwalk',
        'The ferryman’s island'
      ]
    },
    {
      id: 'ub_coast',
      name: 'The Ash Coast',
      biome: 'coast',
      level: 10,
      landmarks: [
        'The wreckers’ camp',
        'The stone beach',
        'The beacon headland',
        'The stranded ship'
      ]
    }
  ];
  const portals = {
    ub_border: [
      ['village', 8, 48],
      ['ub_forest', 56, 8],
      ['ub_coast', 56, 87]
    ],
    ub_forest: [
      ['ub_border', 56, 87],
      ['ub_pass', 103, 48]
    ],
    ub_pass: [
      ['village', 103, 48],
      ['ub_forest', 8, 48],
      ['ub_city', 56, 87]
    ],
    ub_city: [
      ['ub_pass', 56, 8],
      ['ub_marsh', 56, 87]
    ],
    ub_marsh: [
      ['village', 8, 48],
      ['ub_city', 56, 8],
      ['ub_coast', 103, 48]
    ],
    ub_coast: [
      ['ub_border', 8, 48],
      ['ub_marsh', 56, 8]
    ]
  };
  const anchors = [
      [22.5, 22.5],
      [86.5, 22.5],
      [22.5, 72.5],
      [86.5, 72.5]
    ],
    center = [56.5, 48.5];
  const nameById = Object.fromEntries(specs.map(s => [s.id, s.name]));
  nameById.village = 'Bellhollow and Riverford';
  C.UNBURIED_REGIONS = specs.map(s => ({
    ...s,
    links: portals[s.id].map(([to]) => to),
    anchors: anchors.map(([x, y]) => ({ x, y }))
  }));
  const d = (x, y, a) => Math.hypot(x - a[0], y - a[1]);
  // Asked about every tile of every region while the page loads: segments compete on
  // squared distances, and only the nearest one takes the (slow) exact square root.
  function roadDistance(x, y, r) {
    let near = Infinity,
      nx = 0,
      ny = 0;
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1],
        b = r.points[i],
        vx = b[0] - a[0],
        vy = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1))),
        ox = x - a[0] - t * vx,
        oy = y - a[1] - t * vy,
        far = ox * ox + oy * oy;
      if (far < near) {
        near = far;
        nx = ox;
        ny = oy;
      }
    }
    return near === Infinity ? near : Math.hypot(nx, ny);
  }
  function curvingRoad(from, to, bend, width) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      len = Math.hypot(dx, dy) || 1;
    return {
      points: [
        from,
        [(from[0] + to[0]) / 2 - (dy / len) * bend, (from[1] + to[1]) / 2 + (dx / len) * bend],
        to
      ],
      width,
      surface: 2
    };
  }
  function portal(m, to, x, y) {
    m.objects.push({
      id: 'ub-road-' + to,
      type: 'exit',
      to,
      x: x + 0.5,
      y: y + 0.5,
      label: 'Road to ' + nameById[to],
      routeRole: 'side'
    });
    m.landmarks.push({
      id: 'ub-road-' + to + '-mark',
      name: 'Road to ' + nameById[to],
      x: x + 0.5,
      y: y + 0.5
    });
    m.props.push({ type: 'torch', x: x - 1.5, y: y - 1.5 });
  }
  function region(s, index) {
    const w = 112,
      h = 96,
      m = {
        id: s.id,
        name: s.name,
        w,
        h,
        theme: 'forest',
        ubBiome: s.biome,
        fixed: true,
        areaLevel: s.level,
        danger: s.level,
        spawn: { x: center[0], y: center[1] },
        grid: [],
        ground: [],
        objects: [],
        actors: [],
        props: [],
        rooms: [],
        landmarks: [],
        roads: [],
        sanctuaries: [{ x: center[0], y: center[1], r: 6 }],
        safeZones: [{ x: 51, y: 43, w: 11, h: 11 }]
      };
    for (let y = 0; y < h; y++) {
      const row = [],
        surface = new Uint8Array(w);
      for (let x = 0; x < w; x++) {
        row.push(x < 3 || y < 3 || x >= w - 3 || y >= h - 3 ? 1 : 0);
        const n =
          Math.sin(x * 0.113 + index * 0.7) +
          Math.cos(y * 0.137 - index * 0.4) +
          Math.sin((x + y) * 0.079);
        surface[x] = (s.biome === 'pass' || s.biome === 'city') && n > 0.2 ? 1 : 0;
      }
      m.grid.push(row);
      m.ground.push(surface);
    }
    const gates = portals[s.id];
    for (const [i, [, x, y]] of gates.entries())
      m.roads.push(curvingRoad([x + 0.5, y + 0.5], center, ((index * 3 + i * 5) % 13) - 6, 3.7));
    for (const [i, a] of anchors.entries())
      m.roads.push(curvingRoad(center, a, ((index + i * 3) % 9) - 4, 2.8));
    // Natural clusters leave sightlines along routes and all quest anchors open.
    for (let y = 7; y < h - 7; y += 3)
      for (let x = 7; x < w - 7; x += 3) {
        const noise =
            Math.sin(x * 0.47 + y * 0.31 + index * 4) * Math.cos(y * 0.33 - x * 0.17 + index),
          clear =
            [...anchors, center, ...gates.map(g => [g[1], g[2]])].some(p => d(x, y, p) < 6) ||
            m.roads.some(r => roadDistance(x, y, r) < 4.5);
        if (clear || noise < 0.55) continue;
        if (s.biome === 'forest' || s.biome === 'border') {
          m.grid[y][x] = 1;
          m.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, seed: x + y + index * 13 });
        } else if (s.biome === 'pass' || s.biome === 'coast') {
          m.grid[y][x] = 1;
          m.props.push({ type: 'rock', x: x + 0.5, y: y + 0.5, seed: x + y });
        } else if (s.biome === 'city' && noise > 0.75) {
          m.grid[y][x] = 1;
          m.props.push({ type: 'tomb', x: x + 0.5, y: y + 0.5 });
        } else if (s.biome === 'marsh' && noise > 0.74) {
          m.grid[y][x] = 2;
          m.ground[y][x] = 3;
        }
      }
    // Water fills uneven pools, with unbroken raised crossings wherever roads pass.
    if (s.biome === 'marsh' || s.biome === 'coast')
      for (let y = 5; y < h - 5; y++)
        for (let x = 5; x < w - 5; x++) {
          const water =
            s.biome === 'marsh'
              ? Math.sin(x * 0.12 + Math.cos(y * 0.07) * 2) + Math.cos(y * 0.18 - x * 0.035) > 1.35
              : x > 82 + Math.sin(y * 0.12) * 4;
          if (
            water &&
            !anchors.some(p => d(x, y, p) < 7) &&
            d(x, y, center) > 8 &&
            !m.roads.some(r => roadDistance(x, y, r) < 4.3)
          ) {
            m.grid[y][x] = 2;
            m.ground[y][x] = 3;
          }
        }
    // Distinct structures occupy exactly the cells reserved for their footprint.
    // Roads, entrances, quest anchors and safe areas keep generous clear margins.
    const builds =
      {
        border: [
          ['farmhouse', 4, 3, 34, 38],
          ['farmhouse', 4, 3, 73, 67],
          ['palisade', 4, 1, 33, 63],
          ['farmhouse', 4, 3, 80, 39]
        ],
        forest: [
          ['ruined_wall', 4, 1, 38, 34],
          ['ruined_wall', 4, 1, 73, 62]
        ],
        pass: [
          ['broken_tower', 4, 4, 39, 36],
          ['broken_tower', 4, 4, 72, 35],
          ['palisade', 5, 1, 38, 62],
          ['palisade', 5, 1, 73, 62]
        ],
        city: [
          ['ruined_house', 4, 3, 37, 33],
          ['ruined_house', 4, 3, 45, 32],
          ['ruined_house', 4, 3, 69, 33],
          ['ruined_house', 4, 3, 77, 37],
          ['ruined_house', 4, 3, 36, 60],
          ['ruined_house', 4, 3, 44, 65],
          ['ruined_house', 4, 3, 68, 64],
          ['ruined_house', 4, 3, 77, 61],
          ['ruined_wall', 4, 1, 30, 47],
          ['ruined_wall', 4, 1, 83, 48],
          ['broken_tower', 4, 4, 65, 40]
        ],
        marsh: [
          ['farmhouse', 4, 3, 37, 36],
          ['farmhouse', 4, 3, 68, 65],
          ['palisade', 4, 1, 75, 35]
        ],
        coast: [
          ['shipwreck', 7, 3, 77, 58],
          ['shipwreck', 6, 3, 70, 37],
          ['broken_tower', 4, 4, 38, 37],
          ['ruined_wall', 4, 1, 37, 67]
        ]
      }[s.biome] || [];
    const landmarkKind = {
      border: 'farmhouse',
      forest: 'ruined_wall',
      pass: 'broken_tower',
      city: 'ruined_house',
      marsh: 'farmhouse',
      coast: 'shipwreck'
    }[s.biome];
    for (let i = anchors.length - 1; i >= 0; i--) {
      const [x, y] = anchors[i];
      builds.unshift([landmarkKind, 3, 2, x + (i % 2 ? -5 : 5), y - 5]);
    }
    const placed = [];
    m._ubStructureSet = new Set();
    for (const [kind, bw, bh, tx, ty] of builds) {
      const candidates = [];
      for (let y = 7; y < h - bh - 7; y += 2)
        for (let x = 7; x < w - bw - 7; x += 2) {
          const cx = x + bw / 2,
            cy = y + bh / 2;
          if (
            anchors.some(a => d(cx, cy, a) < 5.7) ||
            [center, ...gates.map(g => [g[1], g[2]])].some(a => d(cx, cy, a) < 8) ||
            placed.some(a => d(cx, cy, a) < 6)
          )
            continue;
          let clear = true;
          for (let yy = y - 1; yy <= y + bh && clear; yy++)
            for (let xx = x - 1; xx <= x + bw; xx++)
              if (
                m.grid[yy]?.[xx] !== 0 ||
                m.roads.some(r => roadDistance(xx + 0.5, yy + 0.5, r) < 3.2)
              ) {
                clear = false;
                break;
              }
          if (clear) candidates.push({ x, y, score: Math.hypot(cx - tx, cy - ty) });
        }
      candidates.sort((a, b) => a.score - b.score);
      const spot = candidates[0];
      if (!spot) continue;
      for (let yy = spot.y; yy < spot.y + bh; yy++)
        for (let xx = spot.x; xx < spot.x + bw; xx++) {
          m.grid[yy][xx] = 1;
          m.ground[yy][xx] = 1;
          m._ubStructureSet.add(xx + ',' + yy);
        }
      m.props = m.props.filter(
        p => p.x < spot.x - 1 || p.y < spot.y - 1 || p.x > spot.x + bw + 1 || p.y > spot.y + bh + 1
      );
      m.props.push(
        kind === 'farmhouse'
          ? { type: 'building', kind: 'house', x: spot.x, y: spot.y, w: bw, h: bh }
          : { type: 'ub_structure', kind, x: spot.x, y: spot.y, w: bw, h: bh }
      );
      placed.push([spot.x + bw / 2, spot.y + bh / 2]);
    }
    // The returned city's gate is recognisable from its quest entrance. Two
    // separate posts leave the middle open for the player and the gatekeeper.
    if (s.biome === 'city')
      for (const [x, y] of [
        [27, 17],
        [17, 27]
      ]) {
        if (m.grid[y][x] === 0) {
          m.grid[y][x] = 1;
          m.ground[y][x] = 1;
          m._ubStructureSet.add(x + ',' + y);
          m.props.push({ type: 'ub_structure', kind: 'gatepost', x, y, w: 1, h: 1 });
        }
      }
    if (s.biome === 'city')
      for (let y = 10; y < h - 10; y++)
        for (let x = 10; x < w - 10; x++)
          if (Math.sin(x * 0.13) + Math.cos(y * 0.15) > -0.5 && m.ground[y][x] !== 3)
            m.ground[y][x] = 1;
    for (const [i, [x, y]] of anchors.entries()) {
      m.landmarks.push({ id: s.id + '-landmark-' + i, name: s.landmarks[i], x, y });
      m.props.push({ type: i % 2 ? 'crate' : 'torch', x: x - 3, y: y - 3 });
    }
    for (const [to, x, y] of gates) portal(m, to, x, y);
    m.objects.push({
      id: s.id + '-rest',
      type: 'rest',
      x: 56.5,
      y: 46.5,
      label: 'The sheltered road lantern'
    });
    m.landmarks.push({
      id: s.id + '-shelter',
      name: 'The sheltered road lantern',
      x: 56.5,
      y: 46.5
    });
    for (let j = 0; j < 4; j++) {
      const x = anchors[j][0],
        y = anchors[j][1];
      m.objects.push({
        id: s.id + '-cache-' + j,
        type: 'chest',
        x: x + 2,
        y: y + 2,
        label: 'A traveller’s cache',
        loot: true,
        gold: 25 + s.level * 3,
        items: []
      });
    }
    const types =
      s.biome === 'forest'
        ? ['rat', 'shambler', 'listener']
        : s.biome === 'city'
          ? ['guard', 'sealer', 'listener']
          : s.biome === 'marsh'
            ? ['shambler', 'rat', 'sealer']
            : ['guard', 'shambler', 'listener'];
    const packs = [
      [33, 26],
      [46, 18],
      [69, 18],
      [79, 32],
      [30, 50],
      [78, 52],
      [34, 67],
      [47, 80],
      [70, 80],
      [92, 64],
      [18, 38],
      [95, 36]
    ];
    for (const [i, [x, y]] of packs.entries())
      for (let j = 0; j < 2 + (i % 3 === 0 ? 1 : 0); j++) {
        const px = x + j * 1.7 + 0.5,
          py = y + (j % 2 ? 1.5 : -0.5);
        if (
          !C.canStand(m, px, py) ||
          d(px, py, center) < 9 ||
          gates.some(g => d(px, py, [g[1], g[2]]) < 10)
        )
          continue;
        m.actors.push({
          id: s.id + '-patrol-' + i + '-' + j,
          type: types[(i + j) % types.length],
          x: px,
          y: py,
          roamer: true,
          patrol: true
        });
      }
    C.MAPS[s.id] = m;
  }
  specs.forEach(region);
  // Country entrances use existing walkable squares near separate roads. They do
  // not alter village collision, old exits, explored tiles, or save coordinates.
  const world = C.MAPS.village;
  for (const [to, x, y] of [
    ['ub_border', 13.5, 23.5],
    ['ub_pass', 137.5, 17.5],
    ['ub_marsh', 135.5, 81.5]
  ]) {
    let p = null;
    for (let r = 0; r < 15 && !p; r++)
      for (let a = 0; a < 16 && !p; a++) {
        const q = {
          x: Math.floor(x + Math.cos((a * Math.PI) / 8) * r) + 0.5,
          y: Math.floor(y + Math.sin((a * Math.PI) / 8) * r) + 0.5
        };
        if (
          C.canStand(world, q.x, q.y) &&
          C.route(world, world.spawn, q).length &&
          world.objects.every(o => Math.hypot(o.x - q.x, o.y - q.y) > 4)
        )
          p = q;
      }
    if (!p) throw Error('No accessible country portal to ' + to);
    world.objects.push({
      id: 'ub-road-' + to,
      type: 'exit',
      to,
      ...p,
      label: 'Road to ' + nameById[to],
      requires: 'ub_started',
      locked:
        'Nobody from Bellhollow has followed this road since the bell fell silent. Branna in Riverford watches it. Ask her once Eda’s brother in the House of the Unquiet has been seen to.',
      routeRole: 'side'
    });
    world.landmarks.push({ id: 'ub-road-' + to + '-mark', name: 'Road to ' + nameById[to], ...p });
  }
  // Outdoor road lanterns support a new patrol expedition without erasing
  // discoveries, named quest enemies, opened chests, or uncollected equipment.
  const G = C.Game.prototype,
    previousCanRestart = G.canRestartExpedition,
    previousRestart = G.restartExpedition;
  G.canRestartExpedition = function () {
    if (!this.map?.ubBiome) return previousCanRestart.call(this);
    const p = this.player,
      lantern = this.objects.find(o => o.id === this.area + '-rest');
    return !!(
      lantern &&
      Math.hypot(lantern.x - p.x, lantern.y - p.y) < 3 &&
      this.time - this.lastCombat >= 5 &&
      !this.enemies.some(e => e.hp > 0 && e.active && Math.hypot(e.x - p.x, e.y - p.y) < 10)
    );
  };
  G.restartExpedition = function () {
    if (!this.map?.ubBiome) return previousRestart.call(this);
    if (!this.canRestartExpedition()) {
      this.toast(
        'The road is not quiet',
        'Wait five seconds after combat and return to the road lantern, clear of active nearby enemies.',
        true
      );
      return false;
    }
    const area = this.area,
      ws = this.worldState(),
      at = { x: this.player.x, y: this.player.y };
    ws.dead = ws.dead.filter(id => !id.startsWith(area + '-patrol-'));
    ws.run = (ws.run || 0) + 1;
    this.loadArea(area);
    if (C.canStand(this.map, at.x, at.y)) {
      this.player.x = at.x;
      this.player.y = at.y;
      this.resetMotion();
    }
    this.toast(
      'A new road expedition',
      'Fresh patrols are on the roads. Your maps, named foes, discoveries, open caches and dropped equipment remain.'
    );
    this.emit('save');
    return true;
  };
  const oldSafe = C.safeAt;
  C.safeAt = (map, x, y) =>
    oldSafe(map, x, y) ||
    (!!map.ubBiome &&
      map.safeZones.some(r => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h));
})();
