'use strict';
(() => {
  const C = Cleric;
  C.WORLD_REVISION = 2;
  const noise = (x, y, s = 0) => {
    let n = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453;
    return n - Math.floor(n);
  };
  const carve = (m, x, y, w, h) => {
    for (let j = Math.max(1, Math.floor(y)); j < Math.min(m.h - 1, y + h); j++)
      for (let i = Math.max(1, Math.floor(x)); i < Math.min(m.w - 1, x + w); i++) m.grid[j][i] = 0;
  };
  function lane(m, points, width = 4, surface = 1) {
    m.roads = m.roads || [];
    m.roads.push({ points, width, surface });
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1],
        b = points[k],
        steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
      for (let i = 0; i <= steps; i++) {
        let x = a[0] + ((b[0] - a[0]) * i) / steps,
          y = a[1] + ((b[1] - a[1]) * i) / steps;
        carve(m, x - width / 2, y - width / 2, width + 1, width + 1);
        for (let yy = Math.floor(y - width / 2); yy <= y + width / 2; yy++)
          for (let xx = Math.floor(x - width / 2); xx <= x + width / 2; xx++)
            if (m.ground[yy]?.[xx] !== undefined) m.ground[yy][xx] = surface;
      }
    }
  }
  function newObject(m, id, type, x, y, label, extra = {}) {
    m.objects.push({ id, type, x, y, label, ...extra });
  }
  function landmark(m, id, name, x, y) {
    m.landmarks.push({ id, name, x, y });
    newObject(m, 'sign-' + id, 'sign', x, y, name, {
      text: name + ' · consult the area map for routes and nearby sanctuaries.'
    });
  }
  function pack(m, id, x, y, types) {
    let added = 0;
    const spots = [
      [0, 0],
      [2, 1],
      [-1, 2],
      [1, -2],
      [-2, -1]
    ];
    for (let i = 0; i < types.length; i++) {
      const px = x + spots[i][0] + 0.5,
        py = y + spots[i][1] + 0.5;
      if (
        !C.walkable(m, px, py) ||
        m.actors.some(e => Math.hypot(e.x - px, e.y - py) < 1.2) ||
        m.objects.some(o => Math.hypot(o.x - px, o.y - py) < 2.5)
      )
        continue;
      m.actors.push({
        id: 'roam-' + id + '-' + i,
        type: types[i],
        x: px,
        y: py,
        roamer: true,
        patrol: !['listener', 'sealer', 'fire', 'watcher'].includes(types[i])
      });
      added++;
    }
    return added;
  }
  function cache(m, id, x, y, gold = 25) {
    newObject(m, 'roam-cache-' + id, 'chest', x, y, 'A forgotten cache', { gold, items: [] });
  }
  function safe(m, x, y, r = 3.5) {
    return m.sanctuaries?.some(o => Math.hypot(x - o.x, y - o.y) < (o.r || r));
  }
  function addScenery(m) {
    for (let y = 2; y < m.h - 2; y += 3)
      for (let x = 2; x < m.w - 2; x += 3) {
        if (noise(x, y, 15) < 0.48) continue;
        const open = C.walkable(m, x + 0.5, y + 0.5),
          wood = m.theme === 'forest' || m.id === 'village';
        if (
          wood &&
          !open &&
          m.grid[y][x] !== 2 &&
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ].some(([a, b]) => C.walkable(m, x + a + 0.5, y + b + 0.5))
        )
          m.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, seed: x + y });
        else if (
          open &&
          noise(x, y, 38) > 0.75 &&
          !m.objects.some(o => Math.hypot(x - o.x, y - o.y) < 2.5) &&
          !m.actors.some(o => Math.hypot(x - o.x, y - o.y) < 2)
        ) {
          const type = wood
            ? 'tree'
            : m.theme === 'mill'
              ? 'crate'
              : m.theme === 'monastery'
                ? 'shelf'
                : 'tomb';
          m.props.push({ type, x: x + 0.5, y: y + 0.5, seed: x + y });
        }
      }
    for (const r of m.rooms || []) {
      const a = { x: r.x + 1.5, y: r.y + 1.5 };
      if (!m.props.some(o => o.type === 'torch' && Math.hypot(o.x - a.x, o.y - a.y) < 3))
        m.props.push({ type: 'torch', ...a });
      if (r.w > 14) m.props.push({ type: 'torch', x: r.x + r.w - 2, y: r.y + r.h - 2 });
    }
  }
  function stretch(m, s) {
    const old = {
      w: m.w,
      h: m.h,
      spawn: { ...m.spawn },
      actors: m.actors.filter(e => e.type !== 'npc' && !e.boss).length,
      walkable: m.grid.flat().filter(v => v === 0).length
    };
    m.legacy = { w: m.w, h: m.h, scale: s, dx: 0, dy: 0 };
    m.baseline = old;
    m.w *= s;
    m.h *= s;
    const grid = m.grid;
    m.grid = Array.from({ length: m.h }, (_, y) =>
      Array.from({ length: m.w }, (_, x) => grid[Math.floor(y / s)][Math.floor(x / s)])
    );
    m.ground = Array.from({ length: m.h }, () =>
      new Uint8Array(m.w).fill(m.theme === 'forest' ? 0 : 1)
    );
    m.landmarks = [];
    m.sanctuaries = [];
    for (const list of [m.actors, m.objects, m.props])
      for (const o of list) {
        o.x *= s;
        o.y *= s;
      }
    m.spawn = { x: m.spawn.x * s, y: m.spawn.y * s };
    for (const r of m.rooms) {
      r.x *= s;
      r.y *= s;
      r.w *= s;
      r.h *= s;
    }
    for (const o of m.objects.filter(o => o.type === 'rest'))
      m.sanctuaries.push({ x: o.x, y: o.y, r: 4 });
    return m;
  }
  const themes = {
    crypt: ['shambler', 'shambler', 'guard'],
    forest: ['shambler', 'guard', 'fire'],
    mill: ['guard', 'shambler', 'sealer'],
    monastery: ['guard', 'listener', 'watcher']
  };
  for (const id of ['crypt', 'forest', 'mill', 'monastery', 'ossuary', 'cistern']) {
    const m = stretch(C.MAPS[id], 3),
      types = themes[m.theme] || themes.crypt;
    let count = 0;
    // Several groups occupy each hall. Wide floors leave routes around them.
    for (let y = 10; y < m.h - 5; y += 10)
      for (let x = 8; x < m.w - 5; x += 10) {
        if (
          !C.walkable(m, x + 0.5, y + 0.5) ||
          Math.hypot(x - m.spawn.x, y - m.spawn.y) < 11 ||
          safe(m, x, y) ||
          m.actors.some(e => e.boss && Math.hypot(e.x - x, e.y - y) < 10)
        )
          continue;
        if (noise(x, y, 4) < 0.14) continue;
        count += pack(
          m,
          id + '-' + x + '-' + y,
          x,
          y,
          noise(x, y, 9) > 0.65 ? [...types, types[0]] : types
        );
      }
    // New side halls and a loop route through otherwise solid parts of the map.
    const first = m.rooms[1] || m.rooms[0],
      branchX = Math.min(m.w - 18, first.x + first.w + 4),
      branchY = Math.min(m.h - 17, first.y + first.h + 5);
    carve(m, branchX, branchY, 13, 12);
    lane(
      m,
      [
        [first.x + first.w - 3, first.y + first.h - 4],
        [branchX + 5, first.y + first.h - 4],
        [branchX + 5, branchY + 5]
      ],
      4
    );
    m.rooms.push({ x: branchX, y: branchY, w: 13, h: 12 });
    cache(m, id + '-side', branchX + 10, branchY + 9, 32);
    pack(m, id + '-side', branchX + 5, branchY + 4, types);
    landmark(
      m,
      id + '-side',
      'The abandoned ' +
        {
          crypt: 'mortuary',
          forest: 'forester’s camp',
          mill: 'loading yard',
          monastery: 'cloister',
          ossuary: 'mourning hall',
          cistern: 'pump gallery'
        }[id],
      branchX + 2,
      branchY + 8
    );
    const middle = m.rooms[2] || m.rooms[1];
    if (middle) {
      let px = middle.x + middle.w / 2,
        py = middle.y + middle.h - 3;
      newObject(m, id + '-way-candle', 'rest', px, py, 'A sheltered wayfarer’s candle');
      m.sanctuaries.push({ x: px, y: py, r: 4 });
      m.actors = m.actors.filter(e => !e.roamer || Math.hypot(e.x - px, e.y - py) > 5);
      landmark(m, id + '-sanctuary', 'Wayfarer’s sanctuary', px + 1, py - 1);
    }
    for (let i = 1; i < m.rooms.length; i++) {
      const r = m.rooms[i],
        x = r.x + 2.5,
        y = r.y + r.h - 3;
      if (C.walkable(m, x, y)) cache(m, id + '-' + i, x, y, 18 + i * 4);
    }
    for (const [i, r] of m.rooms.entries()) {
      const name =
        i === 0 ? 'Entrance hall' : i === m.rooms.length - 2 ? 'Inner halls' : 'Outer halls';
      if (i === 0 || i === 2) landmark(m, id + '-hall-' + i, name, r.x + 3, r.y + 3);
    }
    addScenery(m);
  }
  // The last encounter remains a readable arena. The bakehouse gains connected stores.
  {
    const m = stretch(C.MAPS.cellar, 2);
    carve(m, 25, 4, 5, 18);
    lane(
      m,
      [
        [22, 14],
        [27, 14]
      ],
      3
    );
    cache(m, 'bakehouse', 28, 6, 30);
    pack(m, 'bakehouse', 27, 18, ['rat', 'rat', 'rat']);
    landmark(m, 'bakehouse-store', 'The old grain store', 27, 9);
    addScenery(m);
  }
  {
    const m = C.MAPS.sanctum;
    m.landmarks = [];
    m.sanctuaries = [];
    m.baseline = { w: m.w, h: m.h, walkable: m.grid.flat().filter(v => v === 0).length };
  }
  // Bellhollow stays at human scale inside a much larger, walkable countryside.
  {
    const m = C.MAPS.village,
      dx = 29,
      dy = 26,
      oldGrid = m.grid,
      oldW = m.w,
      oldH = m.h;
    m.baseline = { w: oldW, h: oldH, walkable: oldGrid.flat().filter(v => v === 0).length };
    m.legacy = { w: oldW, h: oldH, scale: 1, dx, dy };
    m.w = 88;
    m.h = 88;
    m.grid = Array.from({ length: m.h }, () => Array(m.w).fill(1));
    m.ground = Array.from({ length: m.h }, () => new Uint8Array(m.w));
    m.landmarks = [];
    m.sanctuaries = [];
    m.rooms = [];
    for (let y = 0; y < oldH; y++)
      for (let x = 0; x < oldW; x++) {
        m.grid[y + dy][x + dx] = oldGrid[y][x];
        if (
          Math.abs(x - 15) < 2 ||
          Math.abs(y - 20) < 2 ||
          Math.abs(x + y - 21) < 2 ||
          (x > 19 && y > 10 && y < 14)
        )
          m.ground[y + dy][x + dx] = 1;
      }
    for (const list of [m.actors, m.objects, m.props])
      for (const o of list) {
        o.x += dx;
        o.y += dy;
      }
    m.spawn = { x: 15 + dx, y: 23 + dy };
    m.town = { x: dx + 2, y: dy + 2, w: 26, h: 26 };
    const clearings = [
      { id: 'south-meadow', name: 'South meadow', x: 30, y: 62, w: 28, h: 19 },
      { id: 'orchard', name: 'The abandoned orchard', x: 61, y: 48, w: 20, h: 24 },
      { id: 'old-graves', name: 'The old burial ground', x: 7, y: 24, w: 17, h: 24 },
      { id: 'north-road', name: 'The northern road', x: 34, y: 5, w: 32, h: 17 },
      { id: 'west-copse', name: 'The western copse', x: 5, y: 58, w: 20, h: 23 },
      { id: 'east-farm', name: 'The ruined farm', x: 65, y: 13, w: 17, h: 23 }
    ];
    for (const r of clearings) {
      carve(m, r.x, r.y, r.w, r.h);
      m.rooms.push(r);
      landmark(m, r.id, r.name, r.x + 3, r.y + 3);
      cache(m, r.id, r.x + r.w - 4, r.y + r.h - 4, 25);
    }
    lane(
      m,
      [
        [44, 52],
        [44, 72],
        [18, 72]
      ],
      5,
      2
    );
    lane(
      m,
      [
        [56, 48],
        [70, 57],
        [70, 25]
      ],
      5,
      2
    );
    lane(
      m,
      [
        [32, 46],
        [17, 39],
        [17, 32]
      ],
      4,
      2
    );
    lane(
      m,
      [
        [43, 29],
        [43, 13],
        [74, 24]
      ],
      5,
      2
    );
    lane(
      m,
      [
        [18, 72],
        [16, 40]
      ],
      4,
      2
    );
    lane(
      m,
      [
        [48, 74],
        [71, 64]
      ],
      4,
      2
    );
    // Pond and stone edging divide the orchard without turning it into a corridor.
    for (let y = 56; y < 64; y++)
      for (let x = 73; x < 79; x++)
        if (Math.hypot((x - 76) / 3, (y - 60) / 4) < 1) {
          m.grid[y][x] = 2;
          m.ground[y][x] = 3;
        }
    for (const [i, r] of clearings.entries()) {
      const types = i < 3 ? ['shambler', 'shambler', 'guard'] : ['guard', 'shambler', 'listener'];
      pack(m, r.id + '-a', r.x + 8, r.y + 9, types);
      pack(
        m,
        r.id + '-b',
        r.x + r.w - 6,
        r.y + r.h - 6,
        i === 0 ? ['shambler', 'shambler'] : types
      );
      if (i % 2 === 0)
        newObject(m, r.id + '-rest', 'rest', r.x + 2, r.y + r.h - 3, 'A sheltered roadside candle');
    }
    // The village gates remain visible near their original quest givers.
    landmark(m, 'bellhollow', 'Bellhollow', 44, 44);
    m.props.push(
      { type: 'building', kind: 'house', x: 67, y: 17, w: 5, h: 4 },
      { type: 'building', kind: 'house', x: 64, y: 52, w: 4, h: 4 }
    );
    for (const b of m.props.filter(o => o.type === 'building'))
      for (let y = Math.floor(b.y); y < b.y + b.h; y++)
        for (let x = Math.floor(b.x); x < b.x + b.w; x++) m.grid[y][x] = 1;
    addScenery(m);
  }
  C.groundAt = (m, x, y) => m.ground?.[y]?.[x] ?? (m.theme === 'forest' ? 0 : 1);
  C.safeAt = (m, x, y) =>
    m.id === 'village' &&
    (!m.town ||
      (x >= m.town.x && y >= m.town.y && x < m.town.x + m.town.w && y < m.town.y + m.town.h));
  C.migrateWorldSave = function (save) {
    if ((save.worldRevision || 0) >= 2) return save;
    const s = JSON.parse(JSON.stringify(save));
    for (const [id, ws] of Object.entries(s.world)) {
      const m = C.MAPS[id],
        t = m?.legacy;
      if (!t) continue;
      const seen = new Set();
      for (const old of ws.seen || []) {
        const x = (old % t.w) * t.scale + t.dx,
          y = Math.floor(old / t.w) * t.scale + t.dy;
        for (let yy = 0; yy < t.scale; yy++)
          for (let xx = 0; xx < t.scale; xx++) seen.add((y + yy) * m.w + x + xx);
      }
      ws.seen = [...seen];
      if (ws.checkpoint) {
        ws.checkpoint.x = ws.checkpoint.x * t.scale + t.dx;
        ws.checkpoint.y = ws.checkpoint.y * t.scale + t.dy;
      }
    }
    const t = C.MAPS[s.area]?.legacy;
    if (t) {
      s.player.x = s.player.x * t.scale + t.dx;
      s.player.y = s.player.y * t.scale + t.dy;
    }
    s.worldRevision = 2;
    return s;
  };
})();
