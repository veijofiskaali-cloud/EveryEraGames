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
  // The central floor of each shape stays connected and wide enough for combat.
  // Shapes change silhouettes, not only a few clipped corner tiles.
  function roomShape(r, x, y) {
    let u = (x - r.x - r.w / 2) / (r.w / 2),
      v = (y - r.y - r.h / 2) / (r.h / 2);
    for (let i = 0; i < r.rotation; i++) [u, v] = [-v, u];
    switch (r.shape) {
      case 'ellipse':
        return u * u + v * v < 1;
      case 'octagon':
        return Math.abs(u) + Math.abs(v) < 1.42;
      case 'apse':
        return (u < 0.2 && Math.abs(v) < 0.9) || (u - 0.2) ** 2 / 0.8 ** 2 + (v * v) / 0.9 ** 2 < 1;
      case 'l_room':
        return u < 0.18 || v > 0.08;
      case 't_room':
        return v < -0.16 || Math.abs(u) < 0.44;
      case 'cross':
        return Math.abs(u) < 0.46 || Math.abs(v) < 0.46;
      case 'stepped':
        return (v < 0.22 && u < 0.48) || (v > -0.22 && u > -0.48);
      case 'cavern': {
        const angle = Math.atan2(v, u),
          radius =
            0.86 + 0.09 * Math.sin(angle * 3 + r.phase) + 0.045 * Math.sin(angle * 5 - r.phase);
        return Math.hypot(u, v) < radius;
      }
      default:
        return true;
    }
  }
  function doorPort(m, r, side) {
    const cx = Math.floor(r.x + r.w / 2),
      cy = Math.floor(r.y + r.h / 2),
      horizontal = side === 'east' || side === 'west',
      positive = side === 'east' || side === 'south',
      options = [];
    // Prefer the outer wall of a broad arm. An L or T room's doorway must not
    // grow an extra tunnel through its missing corner merely to use its centre.
    for (let y = r.y + 1; y < r.y + r.h - 1; y++)
      for (let x = r.x + 1; x < r.x + r.w - 1; x++)
        if (
          [-1, 0, 1].every(d =>
            C.walkable(m, x + 0.5 + (horizontal ? 0 : d), y + 0.5 + (horizontal ? d : 0))
          )
        )
          options.push({
            x: x + 0.5,
            y: y + 0.5,
            score:
              (positive ? -1 : 1) * (horizontal ? x : y) * 100 +
              Math.abs(horizontal ? y - cy : x - cx)
          });
    options.sort((a, b) => a.score - b.score);
    const p = options[0];
    if (!p) throw Error('No doorway for ' + r.shape);
    return { x: p.x, y: p.y };
  }
  // Inspect actual open corridor components outside room rectangles. Checking
  // graph pairs alone misses crossings, shared branches and duplicate openings.
  function inspectConnections(m) {
    const owner = new Int16Array(m.w * m.h).fill(-1),
      key = (x, y) => y * m.w + x;
    m.rooms.forEach((r, i) => {
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) owner[key(x, y)] = i;
    });
    const visited = new Uint8Array(m.w * m.h),
      components = [],
      pairs = new Set(),
      errors = [];
    const expected = new Set();
    for (const [a, b] of m.connections) {
      const pair = [a, b].sort((a, b) => a - b).join(':');
      if (expected.has(pair)) errors.push('duplicate declared pair ' + pair);
      expected.add(pair);
    }
    for (let y = 1; y < m.h - 1; y++)
      for (let x = 1; x < m.w - 1; x++) {
        const start = key(x, y);
        if (visited[start] || owner[start] >= 0 || m.grid[y][x] !== 0) continue;
        const q = [start],
          touches = new Map();
        visited[start] = 1;
        for (let j = 0; j < q.length; j++) {
          const k = q[j],
            xx = k % m.w,
            yy = Math.floor(k / m.w);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const nx = xx + dx,
              ny = yy + dy,
              nk = key(nx, ny);
            if (m.grid[ny]?.[nx] !== 0) continue;
            if (owner[nk] >= 0) {
              const id = owner[nk];
              if (!touches.has(id)) touches.set(id, new Set());
              touches.get(id).add(nk);
            } else if (!visited[nk]) {
              visited[nk] = 1;
              q.push(nk);
            }
          }
        }
        const rooms = [...touches.keys()].sort((a, b) => a - b),
          pair = rooms.join(':');
        components.push({ rooms, tiles: q.length });
        if (rooms.length !== 2) errors.push('corridor touches ' + rooms.length + ' rooms');
        if (pairs.has(pair)) errors.push('duplicate physical pair ' + pair);
        pairs.add(pair);
        if (!expected.has(pair)) errors.push('undeclared physical pair ' + pair);
        for (const [room, contacts] of touches) {
          const seen = new Set(),
            stack = [[...contacts][0]];
          while (stack.length) {
            const k = stack.pop();
            if (seen.has(k)) continue;
            seen.add(k);
            for (const delta of [1, -1, m.w, -m.w])
              if (contacts.has(k + delta) && !seen.has(k + delta)) stack.push(k + delta);
          }
          if (seen.size !== contacts.size) errors.push('multiple doorways into room ' + room);
        }
      }
    for (const pair of expected) if (!pairs.has(pair)) errors.push('missing physical pair ' + pair);
    return { components, errors };
  }
  // Version 1 is kept unchanged in dungeon-v1.js for already explored saves.
  function generateV2(id, seed) {
    const source = C.MAPS[id],
      rng = random(hash(seed + ':dungeon-v2:' + id)),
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
      pitch = 32,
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
      procedural: { revision: 2, seed: seed >>> 0 }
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
    const indoorShapes = shuffled(
      ['hall', 'ellipse', 'octagon', 'apse', 'l_room', 't_room', 'cross', 'gallery', 'stepped'],
      rng
    );
    const naturalShapes = shuffled(['cavern', 'ellipse', 'l_room', 'cross', 'stepped'], rng),
      natural = m.theme === 'forest' || m.theme === 'cavern',
      roomProp = { forest: 'tree', cavern: 'dungeon', mill: 'gear', monastery: 'shelf' }[m.theme] || 'tomb';
    for (let i = 0; i < n; i++) {
      const slot = slots[i],
        arena = i === final && !!(boss || source.campaign),
        crowded = source.actors.length > 25;
      const shapes = natural ? naturalShapes : indoorShapes;
      const shape = arena
        ? ['ellipse', 'octagon', 'apse'][integer(0, 2)]
        : shapes[i % shapes.length];
      const rotation = integer(0, 3);
      let w = arena || crowded ? 24 : shape === 'gallery' ? 26 : integer(20, 24),
        h = arena || crowded ? 24 : shape === 'gallery' ? 14 : integer(20, 24);
      if (shape === 'gallery' && !arena && !crowded && rotation % 2) [w, h] = [h, w];
      const r = {
        x: margin + slot.x * pitch + integer(2, pitch - w - 2),
        y: margin + slot.y * pitch + integer(2, pitch - h - 2),
        w,
        h,
        shape,
        rotation,
        phase: rng() * Math.PI * 2
      };
      m.rooms.push(r);
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) if (roomShape(r, x + 0.5, y + 0.5)) carve(m, x, y);
    }
    const centers = m.rooms.map(r => ({
      x: Math.floor(r.x + r.w / 2) + 0.5,
      y: Math.floor(r.y + r.h / 2) + 0.5
    }));
    // Only adjacent plot pairs can connect. Their reserved strips never cross a
    // third plot or another corridor. Undirected pairs have one canonical key.
    const candidates = [];
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        if (Math.abs(slots[a].x - slots[b].x) + Math.abs(slots[a].y - slots[b].y) === 1)
          candidates.push({ a, b, cost: rng() });
    const linked = new Set([entry]),
      edges = [];
    while (linked.size < n) {
      const edge = candidates
        .filter(e => linked.has(e.a) !== linked.has(e.b))
        .sort((a, b) => a.cost - b.cost)[0];
      if (!edge) throw Error('Disconnected dungeon plots: ' + id);
      edges.push(edge);
      linked.add(edge.a);
      linked.add(edge.b);
    }
    const pairs = new Set(edges.map(e => e.a + ':' + e.b));
    for (const e of shuffled(
      candidates.filter(e => !pairs.has(e.a + ':' + e.b) && e.a !== final && e.b !== final),
      rng
    ).slice(0, integer(1, 3))) {
      pairs.add(e.a + ':' + e.b);
      edges.push(e);
    }
    m.corridors = [];
    for (const { a, b } of edges) {
      const horizontal = slots[a].y === slots[b].y,
        forward = horizontal ? slots[a].x < slots[b].x : slots[a].y < slots[b].y;
      const sideA = horizontal ? (forward ? 'east' : 'west') : forward ? 'south' : 'north',
        sideB = { east: 'west', west: 'east', north: 'south', south: 'north' }[sideA];
      const pa = doorPort(m, m.rooms[a], sideA),
        pb = doorPort(m, m.rooms[b], sideB);
      const seam =
        margin +
        (horizontal ? Math.max(slots[a].x, slots[b].x) : Math.max(slots[a].y, slots[b].y)) * pitch;
      const points = horizontal
        ? [pa, { x: seam + 0.5, y: pa.y }, { x: seam + 0.5, y: pb.y }, pb]
        : [pa, { x: pa.x, y: seam + 0.5 }, { x: pb.x, y: seam + 0.5 }, pb];
      for (let k = 1; k < points.length; k++) corridor(m, points[k - 1], points[k], 3);
      m.connections.push([a, b]);
      m.corridors.push({ rooms: [a, b], points, width: 3 });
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
          C.canStand(m, q.x, q.y) &&
          q.x >= r.x + 1 &&
          q.x < r.x + r.w - 1 &&
          q.y >= r.y + 1 &&
          q.y < r.y + r.h - 1 &&
          occupied.every(o => distance(o, q) >= separation) &&
          extra(q)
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
      const torchSpots = [];
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          const q = { x: x + 0.5, y: y + 0.5 };
          if (
            C.canStand(m, q.x, q.y) &&
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1]
            ].some(([dx, dy]) => !C.walkable(m, q.x + dx, q.y + dy)) &&
            occupied.every(o => distance(o, q) > 2) &&
            m.corridors.every(
              c => distance(c.points[0], q) > 2.5 && distance(c.points.at(-1), q) > 2.5
            )
          )
            torchSpots.push(q);
        }
      for (const corner of [
        { x: r.x, y: r.y },
        { x: r.x + r.w, y: r.y + r.h }
      ]) {
        torchSpots.sort((a, b) => distance(a, corner) - distance(b, corner));
        const q = torchSpots.find(
          q => !m.props.some(p => p.type === 'torch' && distance(p, q) < 5)
        );
        if (q) m.props.push({ type: 'torch', ...q });
      }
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
        if (
          occupied.some(o => distance(o, q) < 3) ||
          i === entry ||
          i === final ||
          ![-2, -1, 0, 1, 2].every(d => C.walkable(m, q.x + d, q.y) && C.walkable(m, q.x, q.y + d))
        )
          continue;
        if (style === 0 && !natural) m.grid[y][x] = 1;
        else if (style === 1 && m.theme === 'mill') {
          m.grid[y][x] = 2;
          m.ground[y][x] = 3;
        } else
          m.props.push({
            type: roomProp,
            ...(m.theme === 'cavern' && { kind: 'stalagmites' }),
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
    // Validation cannot excavate extra routes: a failed assertion must be
    // repaired in the generator rather than adding an untracked shortcut.
    const targets = [
        ...m.objects,
        ...m.actors,
        ...(m.spawnPoints ? Object.values(m.spawnPoints) : []),
        ...centers
      ],
      seen = reachable(m);
    for (const p of targets)
      if (!C.canStand(m, p.x, p.y) || !seen.has(Math.floor(p.y) * m.w + Math.floor(p.x)))
        throw Error('Inaccessible dungeon placement: ' + id + ' / ' + (p.id || JSON.stringify(p)));
    const topology = inspectConnections(m);
    if (topology.errors.length)
      throw Error('Invalid physical corridors: ' + id + ' / ' + topology.errors.join(', '));
    m.procedural.rooms = n;
    m.procedural.loops = m.connections.length - n + 1;
    return m;
  }
  C.DUNGEON_GENERATORS[2] = generateV2;
  C.DUNGEONS = {
    revision: 2,
    areas: ids.slice(),
    generate: (id, seed, revision = 2) => C.DUNGEON_GENERATORS[revision](id, seed),
    inspectConnections
  };
  C.initDungeonRun = function (g, seed) {
    g.dungeonRun = {
      revision: 2,
      seed: Number.isInteger(seed) ? seed >>> 0 : freshSeed(),
      legacyAreas: [],
      areaRevisions: {}
    };
    g.dungeonMaps = new Map();
  };
  G.mapForArea = function (id) {
    if (!this.dungeonRun) C.initDungeonRun(this);
    if (!ids.includes(id) || this.dungeonRun.legacyAreas.includes(id)) return C.MAPS[id];
    const revision = this.dungeonRun.areaRevisions[id] || 2,
      run = this.world[id]?.run || 0,
      key = id + ':' + run + ':' + revision,
      seed = run
        ? hash(this.dungeonRun.seed + ':expedition:' + id + ':' + run)
        : this.dungeonRun.seed;
    if (!this.dungeonMaps.has(key))
      this.dungeonMaps.set(key, C.DUNGEONS.generate(id, seed, revision));
    this.dungeonRun.areaRevisions[id] = revision;
    return this.dungeonMaps.get(key);
  };
  G.prepareNewDungeon = function (id) {
    if (!ids.includes(id)) return false;
    this.dungeonRun.legacyAreas = this.dungeonRun.legacyAreas.filter(area => area !== id);
    delete this.dungeonRun.areaRevisions[id];
    for (const key of this.dungeonMaps.keys())
      if (key.startsWith(id + ':')) this.dungeonMaps.delete(key);
    return true;
  };
  const save = C.saveData;
  C.saveData = function (g) {
    const s = save(g);
    s.dungeonRun = {
      ...g.dungeonRun,
      legacyAreas: [...g.dungeonRun.legacyAreas],
      areaRevisions: { ...g.dungeonRun.areaRevisions }
    };
    return s;
  };
  const validate = C.validateSave;
  C.validateSave = function (s) {
    if (!validate(s)) return false;
    const r = s.dungeonRun;
    if (!r) return true;
    return (
      [1, 2].includes(r.revision) &&
      Number.isInteger(r.seed) &&
      r.seed >= 0 &&
      r.seed <= 0xffffffff &&
      Array.isArray(r.legacyAreas) &&
      r.legacyAreas.every(id => ids.includes(id)) &&
      (r.revision === 1 ||
        (r.areaRevisions &&
          typeof r.areaRevisions === 'object' &&
          !Array.isArray(r.areaRevisions) &&
          Object.entries(r.areaRevisions).every(
            ([id, v]) => ids.includes(id) && [1, 2].includes(v)
          )))
    );
  };
  const load = G.load;
  G.load = function (s) {
    if (!C.validateSave(s)) return false;
    const run = s.dungeonRun;
    C.initDungeonRun(this, run?.seed);
    const visited = [...new Set([...Object.keys(s.world), s.area])].filter(id => ids.includes(id));
    this.dungeonRun.legacyAreas = run ? [...run.legacyAreas] : visited;
    this.dungeonRun.areaRevisions =
      run?.revision === 1
        ? Object.fromEntries(visited.filter(id => !run.legacyAreas.includes(id)).map(id => [id, 1]))
        : { ...run?.areaRevisions };
    return load.call(this, s);
  };
})();
