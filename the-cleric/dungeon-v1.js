'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  const ids = Object.keys(C.MAPS).filter(
    id => !['village', 'inn'].includes(id) && !C.MAPS[id].fixed
  );
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const center = r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  function hash(text) {
    let h = 2166136261;
    for (const c of String(text)) {
      h ^= c.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function freshSeed() {
    if (globalThis.crypto?.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0];
    return hash(Date.now() + ':' + Math.random());
  }
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function roomOf(rooms, p) {
    let best = 0,
      score = Infinity;
    rooms.forEach((r, i) => {
      const dx = Math.max(r.x - p.x, 0, p.x - r.x - r.w),
        dy = Math.max(r.y - p.y, 0, p.y - r.y - r.h),
        n = Math.hypot(dx, dy) * 100 + distance(center(r), p);
      if (n < score) {
        score = n;
        best = i;
      }
    });
    return best;
  }
  function carve(m, x, y) {
    if (x > 1 && y > 1 && x < m.w - 2 && y < m.h - 2) m.grid[y][x] = 0;
  }
  function corridor(m, a, b, width = 3) {
    const steps = Math.ceil(distance(a, b) * 3);
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(a.x + ((b.x - a.x) * i) / steps),
        y = Math.floor(a.y + ((b.y - a.y) * i) / steps);
      for (let dy = -Math.floor(width / 2); dy <= Math.floor(width / 2); dy++)
        for (let dx = -Math.floor(width / 2); dx <= Math.floor(width / 2); dx++)
          carve(m, x + dx, y + dy);
    }
  }
  function reachable(m) {
    const s = Math.floor(m.spawn.y) * m.w + Math.floor(m.spawn.x),
      seen = new Set([s]),
      q = [s];
    for (let i = 0; i < q.length; i++) {
      const k = q[i],
        x = k % m.w,
        y = Math.floor(k / m.w);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const xx = x + dx,
          yy = y + dy,
          n = yy * m.w + xx;
        if (!seen.has(n) && C.canStand(m, xx + 0.5, yy + 0.5)) {
          seen.add(n);
          q.push(n);
        }
      }
    }
    return seen;
  }
  // Keep this version's generator stable: saves store its seed and revision.
  // A future geometry algorithm must use a new revision, not reinterpret v1 saves.
  function generateV1(id, seed) {
    const source = C.MAPS[id],
      rng = random(hash(seed + ':dungeon-v1:' + id)),
      integer = (a, b) => a + Math.floor(rng() * (b - a + 1));
    // The old bakehouse was one rectangle. Four semantic quadrants turn its
    // store, ledger and rats into a small expedition with a protected landing.
    const oldRooms =
      id === 'cellar'
        ? [
            { x: 5, y: 19, w: 12, h: 10 },
            { x: 5, y: 6, w: 12, h: 13 },
            { x: 18, y: 5, w: 12, h: 13 },
            { x: 18, y: 18, w: 12, h: 11 }
          ]
        : source.rooms;
    const n = oldRooms.length,
      entry = roomOf(oldRooms, source.spawn),
      boss = source.actors.find(a => a.boss),
      final = source.campaign ? 4 : boss ? roomOf(oldRooms, boss) : n - 1;
    const columns = n <= 4 ? 2 : 3,
      rows = Math.ceil(n / columns),
      pitch = n <= 4 ? 26 : 25,
      margin = 4;
    const m = {
      ...source,
      w: columns * pitch + margin * 2,
      h: rows * pitch + margin * 2,
      rooms: [],
      objects: [],
      actors: [],
      props: [],
      landmarks: [],
      sanctuaries: [],
      roads: [],
      connections: [],
      procedural: { revision: 1, seed: seed >>> 0 }
    };
    delete m.terrainField;
    delete m.legacy;
    delete m.baseline;
    m.grid = Array.from({ length: m.h }, () => Array(m.w).fill(1));
    m.ground = Array.from({ length: m.h }, () =>
      new Uint8Array(m.w).fill(m.theme === 'forest' ? 0 : 1)
    );
    const cells = Array.from({ length: columns * rows }, (_, i) => ({
        x: i % columns,
        y: Math.floor(i / columns)
      })),
      slots = Array(n);
    if (source.campaign) {
      const corners = [0, columns - 1, (rows - 1) * columns, rows * columns - 1],
        start = corners[integer(0, 3)],
        end = rows * columns - 1 - start;
      slots[entry] = cells[start];
      slots[final] = cells[end];
      const others = shuffled(
        cells.filter((_, i) => i !== start && i !== end),
        rng
      );
      for (let i = 0; i < n; i++) if (!slots[i]) slots[i] = others.pop();
    } else {
      // Preserve compass directions used in the watch's beacon puzzle and side
      // quest testimony. Sizes, offsets, shapes and connections still vary.
      const unused = cells.slice();
      for (let i = 0; i < n; i++) {
        const p = center(oldRooms[i]),
          target = { x: (p.x / source.w) * (columns - 1), y: (p.y / source.h) * (rows - 1) };
        unused.sort((a, b) => distance(a, target) - distance(b, target));
        slots[i] = unused.shift();
      }
    }
    for (let i = 0; i < n; i++) {
      const slot = slots[i],
        arena = i === final && !!(boss || source.campaign),
        crowded = source.actors.length > 25,
        w = arena || crowded ? 20 : integer(14, 19),
        h = arena || crowded ? 20 : integer(14, 19);
      const r = {
        x: margin + slot.x * pitch + integer(1, pitch - w - 1),
        y: margin + slot.y * pitch + integer(1, pitch - h - 1),
        w,
        h,
        shape:
          i === entry || arena
            ? 'hall'
            : m.theme === 'forest'
              ? 'grove'
              : ['hall', 'vault', 'apse'][integer(0, 2)]
      };
      m.rooms.push(r);
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          const dx = Math.min(x - r.x, r.x + r.w - 1 - x),
            dy = Math.min(y - r.y, r.y + r.h - 1 - y);
          const ellipse =
            ((x + 0.5 - r.x - r.w / 2) / (r.w / 2)) ** 2 +
            ((y + 0.5 - r.y - r.h / 2) / (r.h / 2)) ** 2;
          if (
            r.shape === 'grove'
              ? ellipse < 1.03 + rng() * 0.12
              : r.shape === 'vault'
                ? dx + dy > 1
                : r.shape === 'apse'
                  ? dx + dy > 2
                  : true
          )
            carve(m, x, y);
        }
    }
    const centers = m.rooms.map(center),
      linked = new Set([entry]);
    // Randomized short-edge spanning tree, plus two to four independent loops.
    // The final chamber has one approach, leaving room to read the boss fight.
    const candidates = [];
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        if (!((a === entry && b === final) || (a === final && b === entry)))
          candidates.push({ a, b, cost: distance(centers[a], centers[b]) * (0.7 + rng() * 0.7) });
    const ordinary = new Set(
      Array.from({ length: n }, (_, i) => i).filter(i => i !== final || final === entry)
    );
    while ([...ordinary].some(i => !linked.has(i))) {
      const edge = candidates
        .filter(e => ordinary.has(e.a) && ordinary.has(e.b) && linked.has(e.a) !== linked.has(e.b))
        .sort((a, b) => a.cost - b.cost)[0];
      m.connections.push([edge.a, edge.b]);
      linked.add(edge.a);
      linked.add(edge.b);
    }
    if (final !== entry) {
      const edge = candidates
        .filter(e => e.a === final || e.b === final)
        .sort((a, b) => a.cost - b.cost)[0];
      m.connections.push([edge.a, edge.b]);
    }
    const optional = shuffled(
      candidates.filter(
        e =>
          e.a !== final &&
          e.b !== final &&
          !m.connections.some(([a, b]) => a === e.a && b === e.b) &&
          distance(centers[e.a], centers[e.b]) < pitch * 1.7
      ),
      rng
    );
    for (const e of optional.slice(0, integer(2, 4))) m.connections.push([e.a, e.b]);
    for (const [a, b] of m.connections) {
      const p = centers[a],
        q = centers[b],
        mid = rng() < 0.5 ? { x: p.x, y: q.y } : { x: q.x, y: p.y };
      const points =
        m.theme === 'forest'
          ? [p, { x: (p.x + q.x) / 2 + integer(-3, 3), y: (p.y + q.y) / 2 + integer(-3, 3) }, q]
          : [p, mid, q];
      for (let k = 1; k < points.length; k++) corridor(m, points[k - 1], points[k], 3);
      if (m.theme === 'forest')
        m.roads.push({ points: points.map(p => [p.x, p.y]), width: 2.4, surface: 2 });
    }
    const mapped = (o, index = roomOf(oldRooms, o)) => {
      const a = oldRooms[index],
        b = m.rooms[index],
        c = center(b);
      return {
        x: Math.floor(c.x + clamp((o.x - center(a).x) / a.w, -0.4, 0.4) * (b.w - 6)) + 0.5,
        y: Math.floor(c.y + clamp((o.y - center(a).y) / a.h, -0.4, 0.4) * (b.h - 6)) + 0.5
      };
    };
    const occupied = [];
    function place(p, index, separation = 1.5, extra = () => true) {
      const r = m.rooms[index],
        choices = [p];
      for (let y = r.y + 2; y < r.y + r.h - 2; y++)
        for (let x = r.x + 2; x < r.x + r.w - 2; x++) choices.push({ x: x + 0.5, y: y + 0.5 });
      choices.sort((a, b) => distance(a, p) - distance(b, p));
      const q = choices.find(
        q =>
          C.canStand(m, q.x, q.y) && occupied.every(o => distance(o, q) >= separation) && extra(q)
      );
      if (!q) throw Error('No safe dungeon placement: ' + id);
      occupied.push(q);
      return { ...q };
    }
    m.spawn = { x: Math.floor(centers[entry].x) + 0.5, y: Math.floor(centers[entry].y) + 0.5 };
    occupied.push(m.spawn);
    for (const o of source.objects) {
      let i = roomOf(oldRooms, o),
        p = mapped(o, i);
      if (o.id === 'return') {
        i = entry;
        p = { x: m.spawn.x, y: m.spawn.y + 3 };
      }
      if (o.type === 'rest' && i === entry) p = { x: m.spawn.x - 3, y: m.spawn.y - 2 };
      const placed = place(p, i);
      m.objects.push({ ...o, ...placed });
      if (o.type === 'rest' && !o.adventureAction) m.sanctuaries.push({ ...placed, r: 4.5 });
    }
    if (id === 'watchfort') {
      const i = roomOf(oldRooms, { x: 35, y: 44 });
      m.spawnPoints = { watchMarshal: place(mapped({ x: 35, y: 44 }, i), i) };
    }
    for (const a of source.actors) {
      let i = roomOf(oldRooms, a);
      if (i === entry && !a.boss)
        i =
          Array.from({ length: n }, (_, k) => k).filter(k => k !== entry && k !== final)[
            integer(0, Math.max(0, n - 3))
          ] ?? final;
      const r = m.rooms[i],
        p = a.boss
          ? mapped(a, i)
          : { x: r.x + 3 + integer(0, r.w - 7) + 0.5, y: r.y + 3 + integer(0, r.h - 7) + 0.5 };
      const safe = q =>
        distance(q, m.spawn) > 11 &&
        m.objects.filter(o => o.type === 'exit').every(o => distance(o, q) > 5) &&
        m.sanctuaries.every(s => distance(s, q) > s.r + 1);
      let q;
      const alternatives = [
        i,
        ...shuffled(
          Array.from({ length: n }, (_, k) => k).filter(k => k !== entry && k !== final && k !== i),
          rng
        )
      ];
      for (const k of alternatives) {
        try {
          q = place(k === i ? p : center(m.rooms[k]), k, 1.8, safe);
          break;
        } catch {}
      }
      if (!q) throw Error('Dungeon has no encounter space: ' + id + ' / ' + a.id);
      m.actors.push({ ...a, ...q });
    }
    // Retain special scenery such as the final bell; ordinary furniture is
    // fitted to each new room instead of stretching the old decoration grid.
    for (const p of source.props.filter(p => p.type === 'bell')) {
      const i = roomOf(oldRooms, p);
      m.props.push({ ...p, ...place(mapped(p, i), i) });
    }
    for (let i = 0; i < n; i++) {
      const r = m.rooms[i],
        p = centers[i],
        mark = (source.landmarks || []).find(l => roomOf(oldRooms, l) === i);
      const name = (
        mark?.name ||
        [
          'Pilgrim’s landing',
          'Burial gallery',
          'Crossing hall',
          'Forgotten vault',
          'Inner chamber',
          'Votive hall',
          'The old store',
          'Quiet recess'
        ][i % 8]
      )
        .replace('East gallery', 'Candle gallery')
        .replace('Upper gallery', 'Votive gallery');
      m.landmarks.push({ id: id + '-chamber-' + i, name, ...p });
      for (const q of [
        { x: r.x + 2.5, y: r.y + 2.5 },
        { x: r.x + r.w - 2.5, y: r.y + r.h - 2.5 }
      ])
        if (C.canStand(m, q.x, q.y) && occupied.every(o => distance(o, q) > 1.5))
          m.props.push({ type: 'torch', ...q });
      const style = integer(0, 2);
      for (const [dx, dy] of [
        [3, 3],
        [r.w - 4, 3],
        [3, r.h - 4],
        [r.w - 4, r.h - 4]
      ]) {
        const x = r.x + dx,
          y = r.y + dy,
          q = { x: x + 0.5, y: y + 0.5 };
        if (occupied.some(o => distance(o, q) < 3) || i === entry || i === final) continue;
        if (style === 0 && m.theme !== 'forest') m.grid[y][x] = 1;
        else if (style === 1 && m.theme === 'mill') {
          m.grid[y][x] = 2;
          m.ground[y][x] = 3;
        } else
          m.props.push({
            type:
              m.theme === 'forest'
                ? 'tree'
                : m.theme === 'mill'
                  ? 'gear'
                  : m.theme === 'monastery'
                    ? 'shelf'
                    : 'tomb',
            ...q,
            seed: integer(0, 65535)
          });
      }
    }
    if (m.theme === 'forest')
      for (let y = 3; y < m.h - 3; y += 3)
        for (let x = 3; x < m.w - 3; x += 3)
          if (m.grid[y][x] === 1 && rng() < 0.45)
            m.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, seed: integer(0, 65535) });
    // Validate against the physical collision grid, including water and pillars.
    // Repairs are local: retain the generated map and connect the affected cell.
    const targets = [
      ...m.objects,
      ...m.actors,
      ...(m.spawnPoints ? Object.values(m.spawnPoints) : []),
      ...centers
    ];
    let seen = reachable(m);
    for (const p of targets)
      if (!C.canStand(m, p.x, p.y) || !seen.has(Math.floor(p.y) * m.w + Math.floor(p.x))) {
        const c = centers[roomOf(m.rooms, p)];
        corridor(m, c, p, 3);
        corridor(m, m.spawn, c, 3);
        seen = reachable(m);
      }
    m.procedural.rooms = n;
    m.procedural.loops = m.connections.length - n + 1;
    return m;
  }
  C.DUNGEON_GENERATORS = { 1: generateV1 };
})();
