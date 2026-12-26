'use strict';
// v0.24 dungeon art overhaul: furnish every generated dungeon floor. Node-safe layout
// only; dungeon-art.js paints it, terrain.js gives each style its floor.
//
// Before this, a generated floor was a set of 20-26 tile halls with a torch in two
// corners and, sometimes, four props on a fixed grid. This file, wrapped round every
// floor generator (C.DUNGEON_GENERATORS), gives each floor a style (crypt, catacomb,
// cistern, mill, monastery, sanctum, fort or mine; regional biomes still tint it) and
// furnishes each hall by a pattern chosen from a hash: rows of sarcophagi or ossuary
// racks with a central aisle, a colonnade, a cistern's pillar grid or pool, pews before
// a lectern, stores along the walls, an armoury, a collapsed corner. It adds lights
// (braziers and candelabra), small things on the floor (bones, skulls, fallen stones,
// candles, cobwebs in the corners) and marks on the floor itself (ledger slabs, drains,
// puddles, straw, stains, moss).
//
// Rules that keep the game playable:
//  - a blocking piece takes floor cells (grid = 1, or 2 for a pool: water) only where
//    all 8 neighbours of every cell it takes are open floor and no other piece is
//    within one cell. Blocked cells added this way are never 8-adjacent to any other
//    blocked cell, so they cannot close a ring: every open cell stays connected, and
//    the gap beside any piece is at least one whole cell (C.canStand's body fits).
//  - pieces keep their distance from the spawn, exits, objects, actors, the watch
//    marshal's spawn point, sanctuaries, torches, room centres, corridor mouths and
//    tracks, and the floor's hidden finds (SPEC.keep), which therefore stay where
//    dungeon-finds.js puts them on the bare floor; a boss's hall keeps its floor and gets only a ring of lights.
//  - afterwards a flood fill from the spawn must reach every target and every open
//    cell it reached before; if not (it never should), the whole dressing is taken
//    back and `reverted` says so.
// Every choice is a hash of the floor's seed and cell (no Math.random): the same floor
// is furnished the same way on every load and in every save. Nothing the quests use
// moves. Floors kept from older saves (the legacy templates and generator revision 1)
// are not furnished; their geometry stays exact.
(() => {
  const C = globalThis.Cleric;
  if (!C?.DUNGEON_GENERATORS) return;

  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const seedOf = text => Array.from(String(text)).reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const segDistance = (x, y, a, b) => {
    const vx = b.x - a.x,
      vy = b.y - a.y,
      t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - a.x - t * vx, y - a.y - t * vy);
  };

  // ------------------------------------------------------------------ the plan
  const SPEC = {
    revision: 1,
    /** Area id (first match) → style. Forest floors are not furnished; the inn is, by `fixed` below. */
    areas: [
      // v0.25, the Founders' Abbey: the cloister above, the flooded bell pit below.
      [/^hm_abbey_depths/, 'cistern'],
      [/^hm_abbey/, 'monastery'],
      [/^(crypt_depths|ossuary|ub_catacombs|unwritten_archive)/, 'catacomb'],
      [/^ab_hospice_vigil/, 'crypt'],
      [/^(cistern|marshvault|floodworks|ub_sunken|monastery_foundations)/, 'cistern'],
      [/^(watchfort|ub_fort)/, 'fort'],
      [/^(quarry|ab_mine)/, 'mine'],
      [/^sanctum/, 'sanctum'],
      [/^(mill|ab_hospice_wards|ub_bandit|ub_ship)/, 'mill'],
      [/^(monastery|ab_abbey|ab_hospice|st_house|st_shrine|ub_court)/, 'monastery'],
      [/^(crypt|cellar|ub_cellar)/, 'crypt']
    ],
    /**
     * Review G-01: the two fixed interiors that were left as bare slabs. They are not
     * generated, so they have no style by id (C.dungeonStyle stays null for them) and
     * no seed; each gets a fixed seed, the mill's timber set on a plank floor, and
     * one pattern. They are furnished when first entered (G.mapForArea below), after
     * every module has placed its objects in them.
     */
    fixed: {
      inn: { style: 'mill', seed: 2411, pattern: 'tavern' },
      pilgrim_room: { style: 'mill', seed: 2412, pattern: 'chamber' }
    },
    /** Halls are furnished by one of these patterns (a hash picks; the first suits best). */
    patterns: {
      crypt: ['sarcophagi', 'colonnade', 'tombhall', 'collapse'],
      catacomb: ['ossuary', 'colonnade', 'sarcophagi', 'collapse'],
      cistern: ['grid', 'pool', 'colonnade'],
      mill: ['storage', 'machinery', 'colonnade'],
      monastery: ['pews', 'colonnade', 'library'],
      sanctum: ['pews', 'colonnade', 'tombhall'],
      fort: ['armoury', 'storage', 'colonnade'],
      mine: ['collapse', 'storage', 'colonnade']
    },
    /** Distances (tiles) a blocking piece keeps from the things the player needs. */
    keep: {
      spawn: 3.4,
      exit: 2.8,
      object: 2,
      actor: 1.7,
      boss: 4.5,
      spawnPoint: 2.2,
      torch: 1.3,
      centre: 1.6,
      mouth: 3.2,
      track: 2.1,
      find: 2.3
    },
    /** Distance a small thing on the floor keeps from objects, exits and the spawn. */
    flatKeep: 1,
    /** Quality tiers: Low draws tier 0, Medium tiers 0-1, High all. Pieces are tier 0. */
    tiers: { high: 2, medium: 1, low: 0 },
    /** Light sources: radius of the warm pool (pixels) and flame height. */
    lights: {
      brazier: { r: 150, z: 40, tier: 0 },
      candelabrum: { r: 118, z: 52, tier: 0 },
      candles: { r: 64, z: 12, tier: 1 },
      sconce: { r: 90, z: 46, tier: 1 },
      hearth: { r: 234, z: 27, tier: 0 },
      oven: { r: 148, z: 21, tier: 0 },
      redEngine: { r: 159, z: 40, tier: 0 }
    },
    /** Pieces that block, with their footprint (cells along x, along y). */
    blocking: [
      'pillar', 'sarcophagus', 'ossuary', 'brazier', 'candelabrum', 'rubble', 'drum', 'pew',
      'lectern', 'shelf', 'barrel', 'crates', 'sacks', 'rack', 'stand', 'millstone', 'post', 'cart',
      'bar', 'hearth', 'trestle', 'loftStair', 'bed', 'guestTable', 'washstand',
      'waterwheel', 'drive', 'hopper', 'sluice', 'cellBars', 'redEngine',
      'choirStall', 'choirDais', 'writingDesk', 'bookPress', 'catafalque', 'bellFrame',
      'pump', 'pipe', 'quarryFace', 'hoist', 'sledge', 'bunks', 'signalDesk', 'sealedPress',
      'oven', 'kneadingTrough', 'flourBin'
    ]
  };

  // These plans are chosen by area, leaving other floors that share a masonry style on their original plans.
  const hallPlans = {
    mill: 'millworks',
    mill_cells: 'prisonMill',
    mill_engine: 'engineMill',
    monastery: 'choir',
    monastery_archive: 'scriptorium',
    monastery_vigil: 'vigilChapel',
    monastery_foundations: 'bellFoundry',
    sanctum: 'bellSanctuary',
    cellar: 'bakery',
    ossuary: 'boneGallery',
    cistern: 'pumpGallery',
    marshvault: 'drownedVault',
    floodworks: 'floodGallery',
    quarry: 'stonecutters',
    watchfort: 'watchHall',
    unwritten_archive: 'sealedArchive',
    // v0.27 review fix 3: the Undertoll's First Casting is a bell foundry.
    ut_10: 'castingFloor',
    ut_11: 'castingFloor',
    ut_12: 'castingFloor'
  };

  C.DUNGEON_DRESSING = SPEC;
  /** The furnishing style of a map (or area id), or null (forest floors, the inn's two fixed rooms, outdoors). */
  C.dungeonStyle = function (m) {
    const id = typeof m === 'string' ? m : m?.id;
    if (!id || (typeof m === 'object' && (m.theme === 'forest' || m.theme === 'inn' || m.theme === 'village')))
      return null;
    return SPEC.areas.find(([re]) => re.test(id))?.[1] || null;
  };
  /** Highest tier drawn at a graphics quality ('high' when unknown). */
  C.dungeonTierLimit = quality => SPEC.tiers[quality] ?? 2;

  // ------------------------------------------------------------------ building
  function build(m) {
    const fixed = SPEC.fixed[m.id] || null,
      style = C.dungeonStyle(m) || fixed?.style;
    if (!style || (!m.procedural && !fixed) || !m.rooms?.length) return null;
    const seed = ((m.procedural ? m.procedural.seed : fixed.seed) ^ seedOf(m.id)) | 0,
      H = (x, y, s) => hash(x, y, seed + s),
      K = SPEC.keep,
      W = m.w,
      cells = new Set(),
      pieces = [],
      flats = [],
      ground = [],
      lights = [],
      counts = {};
    const key = (x, y) => y * W + x;
    const open = (x, y) => m.grid[y]?.[x] === 0 && !cells.has(key(x, y));
    const wallAt = (x, y) => m.grid[y]?.[x] === 1 && !cells.has(key(x, y));
    const finds = C.findPlaces && C.hasDungeonFinds?.(m) ? Object.values(C.findPlaces(m)).filter(Boolean) : [];
    // Reserve points: [point, radius].
    const exits = m.objects.filter(o => o.type === 'exit'),
      boss = m.actors.find(a => a.boss),
      final = boss ? roomIndex(m, boss) : -1,
      entry = roomIndex(m, m.spawn),
      reserve = [
        [m.spawn, K.spawn],
        ...exits.map(o => [o, K.exit]),
        ...m.objects.filter(o => o.type !== 'exit').map(o => [o, K.object]),
        ...m.actors.map(a => [a, a.boss ? K.boss : K.actor]),
        ...Object.values(m.spawnPoints || {}).map(p => [p, K.spawnPoint]),
        ...m.props.filter(p => p.type === 'torch' || p.type === 'bell').map(p => [p, K.torch]),
        // The generator's own furniture (tombs, shelves, gears) keeps its space.
        ...m.props.filter(p => p.type !== 'torch' && p.type !== 'bell' && p.type !== 'tree').map(p => [p, K.torch + 0.4]),
        ...m.rooms.map(r => [{ x: Math.floor(r.x + r.w / 2) + 0.5, y: Math.floor(r.y + r.h / 2) + 0.5 }, K.centre]),
        // The floor's hidden finds (dungeon-finds.js) are chosen from the bare floor
        // first; keeping their ground clear leaves them exactly where they were.
        ...finds.map(p => [p, K.find])
      ];
    const tracks = [];
    if (m.corridors)
      for (const c of m.corridors) {
        reserve.push([c.points[0], K.mouth], [c.points.at(-1), K.mouth]);
        for (let i = 1; i < c.points.length; i++) tracks.push([c.points[i - 1], c.points[i]]);
      }
    else {
      // Revision 1 runs its corridors between room centres (either L).
      const centres = m.rooms.map(r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }));
      for (const [a, b] of m.connections || []) {
        const p = centres[a],
          q = centres[b];
        tracks.push([p, { x: p.x, y: q.y }], [{ x: p.x, y: q.y }, q], [p, { x: q.x, y: p.y }], [{ x: q.x, y: p.y }, q]);
      }
    }
    const reserved = (x, y) => {
      const q = { x: x + 0.5, y: y + 0.5 };
      for (const [p, r] of reserve) if (dist(p, q) < r) return true;
      for (const [a, b] of tracks) if (segDistance(q.x, q.y, a, b) < K.track) return true;
      return false;
    };
    // A footprint fits when every cell and its 8-neighbourhood is open floor and no
    // cell is reserved; the ring around it must hold no other piece.
    const fits = (x0, y0, w, h, water) => {
      for (let y = y0 - 1; y <= y0 + h; y++)
        for (let x = x0 - 1; x <= x0 + w; x++) if (!open(x, y)) return false;
      for (let y = y0 - 2; y <= y0 + h + 1; y++)
        for (let x = x0 - 2; x <= x0 + w + 1; x++)
          if (cells.has(key(x, y)) && !(x >= x0 && x < x0 + w && y >= y0 && y < y0 + h)) return false;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (reserved(x, y)) return false;
      if (water) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (m.ground?.[y]?.[x] === 3) return false;
      return true;
    };
    function piece(kind, x0, y0, w = 1, h = 1, extra = {}) {
      if (!fits(x0, y0, w, h)) return null;
      const p = {
        type: 'dungeon',
        kind,
        x: x0 + w / 2,
        y: y0 + h / 2,
        w,
        h,
        tier: 0,
        block: true,
        seed: Math.floor(H(x0, y0, 101) * 65536),
        ...extra
      };
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) cells.add(key(x, y));
      pieces.push(p);
      counts[kind] = (counts[kind] || 0) + 1;
      const L = SPEC.lights[kind];
      if (L) lights.push({ kind, x: p.x, y: p.y, r: L.r, z: L.z, tier: L.tier, seed: p.seed });
      return p;
    }
    function water(x0, y0, w, h) {
      if (!fits(x0, y0, w, h, true)) return null;
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          m.grid[y][x] = 2;
          if (m.ground?.[y]) m.ground[y][x] = 3;
          cells.add(key(x, y));
        }
      const p = { type: 'dungeon', kind: 'pool', x: x0 + w / 2, y: y0 + h / 2, w, h, tier: 0, block: true, water: true, seed: Math.floor(H(x0, y0, 7) * 65536) };
      pieces.push(p);
      counts.pool = (counts.pool || 0) + 1;
      return p;
    }
    function flat(kind, x, y, tier = 1, extra = {}) {
      const cx = Math.floor(x),
        cy = Math.floor(y);
      if (m.grid[cy]?.[cx] !== 0 || cells.has(key(cx, cy))) return null;
      for (const o of [m.spawn, ...m.objects]) if (dist(o, { x, y }) < SPEC.flatKeep) return null;
      const f = { type: 'dungeon', kind, x, y, tier, seed: Math.floor(H(cx * 7 + 3, cy * 5 + 1, 211 + flats.length) * 65536), ...extra };
      flats.push(f);
      counts[kind] = (counts[kind] || 0) + 1;
      const L = SPEC.lights[kind];
      if (L) lights.push({ kind, x, y, r: L.r, z: L.z, tier: L.tier, seed: f.seed });
      return f;
    }
    function mark(kind, x, y, extra = {}) {
      const cx = Math.floor(x),
        cy = Math.floor(y);
      if (m.grid[cy]?.[cx] !== 0) return null;
      const g = { kind, x, y, seed: Math.floor(H(cx * 3 + 11, cy * 13 + 5, 307 + ground.length) * 65536), ...extra };
      ground.push(g);
      counts['ground:' + kind] = (counts['ground:' + kind] || 0) + 1;
      return g;
    }

    // -------------------------------------------------------------- per hall
    const patterns = SPEC.patterns[style];
    m.rooms.forEach((r, i) => {
      const long = r.w >= r.h ? 'x' : 'y',
        cx = Math.floor(r.x + r.w / 2),
        cy = Math.floor(r.y + r.h / 2),
        len = long === 'x' ? r.w : r.h,
        span = long === 'x' ? r.h : r.w,
        // (a, b) = (along, across) offsets from the centre → cell
        at = (a, b) => (long === 'x' ? [cx + a, cy + b] : [cx + b, cy + a]),
        foot = (w, h) => (long === 'x' ? [w, h] : [h, w]);
      const pick = Math.floor(H(i, 7, 13) * 997);
      // The entry hall is furnished too (the spawn's keep leaves the landing clear).
      let pattern = fixed?.pattern || (i === final ? 'arena' : hallPlans[m.id] || patterns[pick % patterns.length]);
      if (r.shape === 'cross' && pattern === 'pool') pattern = 'grid';
      const before = pieces.length;
      // Rows of 1x2 pieces across the hall on both sides of a central aisle.
      const rows = (kind, pitch = 3, aisle = 3, depth = 2) => {
        for (let a = -Math.floor(len / 2) + 3; a <= Math.floor(len / 2) - 3; a += pitch)
          for (const side of [-1, 1])
            for (let b = aisle; b <= Math.floor(span / 2) - 3; b += depth + 2) {
              const [x, y] = at(a, side > 0 ? b : -b - depth + 1),
                [w, h] = foot(1, depth);
              piece(kind, x, y, w, h, { axis: long === 'x' ? 'y' : 'x' });
            }
      };
      const colonnade = (kind = 'pillar', pitch = 4) => {
        const off = Math.max(3, Math.floor(span / 2) - 3);
        for (let a = -Math.floor(len / 2) + 2; a <= Math.floor(len / 2) - 2; a += pitch)
          for (const b of [-off, off]) piece(kind, ...at(a, b));
      };
      const grid = (step = 4) => {
        for (let a = -Math.floor(len / 2) + 2; a <= Math.floor(len / 2) - 2; a += step)
          for (let b = -Math.floor(span / 2) + 2; b <= Math.floor(span / 2) - 2; b += step)
            if (Math.abs(b) > 1) piece('pillar', ...at(a, b));
      };
      const lightsAlong = (kind = 'brazier') => {
        const end = Math.floor(len / 2) - 3;
        for (const a of [-end, end]) for (const b of [-2, 2]) if (H(a + i, b, 41) < 0.8) piece(kind, ...at(a, b));
      };
      const along = (kinds, every = 3) => {
        // Pieces two cells off the walls, walking the hall's cells near its edge.
        let n = 0;
        for (let y = r.y; y < r.y + r.h; y++)
          for (let x = r.x; x < r.x + r.w; x++) {
            if (!open(x, y)) continue;
            const nearWall = [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => wallAt(x + dx, y + dy));
            if (!nearWall || H(x, y, 61 + i) > 1 / every) continue;
            const kind = kinds[Math.floor(H(x, y, 67) * kinds.length)];
            if (piece(kind, x, y)) n++;
          }
        return n;
      };
      // `n` pieces on free cells of the hall, in hash order, at least `apart` from each other.
      const scatter = (kind, n, apart) => {
        const spots = [],
          placed = [];
        for (let y = r.y + 2; y < r.y + r.h - 2; y++) for (let x = r.x + 2; x < r.x + r.w - 2; x++) spots.push([H(x, y, 131 + i), x, y]);
        spots.sort((p, q) => p[0] - q[0]);
        for (const [, x, y] of spots) {
          if (placed.length >= n) break;
          if (placed.some(q => Math.hypot(q[0] - x, q[1] - y) < apart)) continue;
          if (piece(kind, x, y)) placed.push([x, y]);
        }
        return placed.length;
      };
      const collapse = () => {
        // A fallen corner: a rubble mound, column drums and stones strewn round it.
        const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]],
          [sx, sy] = corners[Math.floor(H(i, 3, 71) * 4)];
        for (let k = 0; k < 6; k++) {
          const x = cx + sx * (Math.floor(r.w / 2) - 4 - (k % 3)),
            y = cy + sy * (Math.floor(r.h / 2) - 4 - Math.floor(k / 3));
          if (piece('rubble', x - (sx < 0 ? 0 : 1), y - (sy < 0 ? 0 : 1), 2, 2)) {
            for (let j = 0; j < 4; j++) piece('drum', x + sx * -(2 + j) + (j % 2) * sx, y + sy * -(1 + (j % 3)));
            for (let j = 0; j < 14; j++)
              flat('stones', x + 0.5 + (H(j, k, 73) - 0.5) * 6 - sx, y + 0.5 + (H(k, j, 79) - 0.5) * 6 - sy, j < 5 ? 0 : 1);
            break;
          }
        }
      };
      // A crossing of four piers in the middle of a broad hall whose pattern keeps
      // to the walls, with a light between two of them.
      const crossing = () => {
        if (Math.min(r.w, r.h) < 18) return;
        const kind = style === 'mill' || style === 'mine' ? 'post' : 'pillar';
        for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) piece(kind, ...at(a, b));
        piece(style === 'monastery' || style === 'sanctum' ? 'candelabrum' : 'brazier', ...at(0, -5));
      };
      // Fit a set piece as close as possible to its planned position, with the same
      // protected footprint as ordinary furniture. Narrow rooms can use the shorter footprint.
      const place = (kind, px, py, w = 1, h = 1) => {
        const spots = [];
        for (let y = r.y + 1; y <= r.y + r.h - h - 1; y++)
          for (let x = r.x + 1; x <= r.x + r.w - w - 1; x++)
            spots.push([Math.hypot(x + w / 2 - px, y + h / 2 - py), x, y]);
        spots.sort((a, b) => a[0] - b[0]);
        for (const [, x, y] of spots) {
          const p = kind === 'pool' ? water(x, y, w, h) : piece(kind, x, y, w, h);
          if (p) return p;
        }
        if (w * h > 1 && kind !== 'pool') return place(kind, px, py);
        return null;
      };
      const install = (kind, a, b, w, h) => place(kind, ...at(a, b), w, h);
      const corner = (kind, x, y, w, h) => place(kind, r.x + x, r.y + y, w, h);
      const named = m.landmarks?.[i]?.name || '';
      const placedMarks = (kind, x, y, w, h) => {
        for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++)
          mark(kind, x + dx + 0.5, y + dy + 0.5, { dx, dy, w, h });
      };
      switch (pattern) {
        case 'sarcophagi':
          rows('sarcophagus', 3, 3);
          lightsAlong('candelabrum');
          break;
        case 'tombhall':
          colonnade('pillar', 4);
          rows('sarcophagus', 4, 3);
          lightsAlong('brazier');
          break;
        case 'ossuary':
          rows('ossuary', 3, 3);
          lightsAlong('candelabrum');
          break;
        case 'colonnade':
          colonnade('pillar', 3 + Math.floor(H(i, 5, 83) * 2));
          lightsAlong('brazier');
          if (style === 'crypt' || style === 'catacomb') rows('sarcophagus', 6, 4);
          break;
        case 'grid':
          grid(4);
          break;
        case 'pool': {
          // A cistern well in the middle of the hall: water cells with a stone kerb.
          const s = Math.min(5, Math.floor(Math.min(r.w, r.h) / 4)),
            side = H(i, 2, 91) < 0.5 ? -1 : 1,
            [px, py] = at(side * Math.floor(len / 4), 0),
            x0 = px - Math.floor(s / 2),
            y0 = py - Math.floor(s / 2);
          water(x0, y0, s, s);
          colonnade('pillar', 4);
          break;
        }
        case 'tavern': {
          const bar = corner('bar', 15, 3, 3, 1);
          if (bar) flat('keyBoard', bar.x, bar.y - 0.65, 0);
          corner('hearth', 3, 3, 2, 1);
          corner('loftStair', 3, 14, 2, 1);
          for (const [x, y] of [[11, 6], [8, 10], [16, 11], [12, 14]]) corner('trestle', x, y, 2, 2);
          scatter('candelabrum', 3, 5);
          for (let x = r.x + 2; x < r.x + r.w - 2; x++)
            for (let y = r.y + 2; y < r.y + r.h - 2; y++)
              if (H(x, y, 831) > 0.81) mark('straw', x + 0.5, y + 0.5);
          break;
        }
        case 'chamber': {
          corner('bed', 3, 6, 2, 1);
          corner('guestTable', 15, 9);
          corner('washstand', 6, 2);
          flat('shutter', r.x + 2.5, r.y + 0.1, 0);
          placedMarks('guestRug', r.x + 6, r.y + 7, 5, 3);
          scatter('candelabrum', 2, 6);
          break;
        }
        case 'millworks': {
          const waterHall = /sluice|floodgate|cistern/i.test(named);
          install(i === entry || waterHall ? 'waterwheel' : 'hopper', -5, -4, 3, 2);
          install(waterHall ? 'sluice' : 'hopper', 4, 4, 2, 1);
          install('drive', 2, -4, 2, 1);
          install('millstone', -3, 4);
          install('post', 6, -5);
          scatter('barrel', 2, 6);
          mark('drain', cx + 1.5, cy + 0.5);
          lightsAlong('brazier');
          break;
        }
        case 'prisonMill':
          install('cellBars', -4, -4, 3, 1);
          install('cellBars', 3, -4, 3, 1);
          install('drive', -4, 4, 2, 1);
          install('sluice', 5, 4, 2, 1);
          scatter('post', 2, 6);
          mark('drain', cx + 1.5, cy + 0.5);
          lightsAlong('brazier');
          break;
        case 'engineMill':
          install('drive', -5, 4, 2, 1);
          install('hopper', 5, -4, 2, 1);
          install('sluice', 4, 4, 2, 1);
          scatter('post', 2, 6);
          mark('drain', cx + 1.5, cy + 0.5);
          lightsAlong('brazier');
          break;
        case 'choir':
          install('choirDais', -6, -2, 2, 1);
          for (let a = -Math.floor(len / 2) + 3; a <= Math.floor(len / 2) - 4; a += 4)
            for (const b of [-4, 4])
              piece('choirStall', ...at(a, b), ...foot(2, 1), { axis: long, inward: b > 0 });
          install('lectern', -4, 3);
          lightsAlong('candelabrum');
          break;
        case 'scriptorium':
        case 'sealedArchive':
          install(pattern === 'sealedArchive' ? 'sealedPress' : 'bookPress', -5, -4, 2, 1);
          install('writingDesk', -4, 4);
          install('writingDesk', 4, -4);
          install(pattern === 'sealedArchive' ? 'sealedPress' : 'bookPress', 5, 4, 2, 1);
          along(['shelf'], 8);
          lightsAlong('candelabrum');
          break;
        case 'vigilChapel':
          install('catafalque', -4, -3, 2, 2);
          install('choirDais', 5, -5, 2, 1);
          rows('pew', 5, 4);
          lightsAlong('candelabrum');
          break;
        case 'bellFoundry':
        case 'bellSanctuary':
          if (pattern === 'bellFoundry' || !m.props.some(p => p.type === 'bell' && roomIndex(m, p) === i))
            install('bellFrame', -4, -4, 2, 2);
          install(pattern === 'bellFoundry' ? 'hoist' : 'choirDais', 4, 4, 2, 1);
          install('post', 5, -4);
          install('candelabrum', -3, 3);
          lightsAlong('brazier');
          break;
        case 'castingFloor': {
          // A casting hall: a furnace with its spill, a bell hung to cool,
          // a hoist or a sledge with a mould block, a heap of slag, and the
          // floor scorched; braziers (later furnaces, undertoll-art.js) light it.
          // Halls vary by hash: a furnace or two, a cooling bell or a slag heap.
          const v = H(i, 4, 151),
            side = v < 0.5 ? 1 : -1;
          // The landing hall's furnace stands just outside the spawn's clear
          // ground, up and to the right on screen, so it is the first thing
          // seen on arrival (sight is short this deep).
          const oven = i === entry
            ? place('oven', m.spawn.x + 2.5, m.spawn.y - 3.5, 2, 1)
            : install('oven', -5 * side, -4, 2, 1);
          if (oven) placedMarks('engineSpill', Math.floor(oven.x) - 1, Math.floor(oven.y + 0.5), 3, 2);
          if (H(i, 5, 153) < 0.55) install('bellFrame', 4 * side, -4, 2, 2);
          else install('rubble', 4 * side, -4, 2, 2);
          install(v < 0.3 || v > 0.8 ? 'hoist' : 'sledge', -4 * side, 4, 2, 1);
          if (H(i, 6, 155) < 0.4) install('oven', 5 * side, 4, 2, 1);
          else install('rubble', 5 * side, 4, 2, 2);
          scatter(H(i, 6, 157) < 0.5 ? 'crates' : 'barrel', 1, 6);
          for (let y = r.y + 1; y < r.y + r.h - 1; y++)
            for (let x = r.x + 1; x < r.x + r.w - 1; x++)
              if (H(x, y, 163 + i) > 0.965) mark('scorch', x + 0.5, y + 0.5);
          lightsAlong('brazier');
          break;
        }
        case 'bakery':
          install('oven', -4, -4, 2, 1);
          install('kneadingTrough', 4, 4, 2, 1);
          install('flourBin', -4, 4);
          install('flourBin', 4, -4);
          scatter('sacks', 2, 5);
          break;
        case 'boneGallery':
          rows('ossuary', 4, 3);
          install('catafalque', -5, -4, 2, 1);
          lightsAlong('candelabrum');
          break;
        case 'pumpGallery':
        case 'floodGallery':
        case 'drownedVault': {
          const flooded = pattern !== 'pumpGallery',
            basin = install('pool', -3, -5, flooded ? 5 : 4, flooded ? 2 : 3)
              || install('pool', -3, -4, 3, 2);
          install('pump', 4, -4, 2, 1);
          install('pipe', -4, 4, 2, 1);
          install(pattern === 'floodGallery' ? 'sluice' : flooded ? 'sealedPress' : 'pillar', 4, 4);
          if (basin) {
            const x = Math.floor(basin.x + basin.w / 2), y = Math.floor(basin.y);
            placedMarks('runoff', x, y, 3, 1);
          }
          lightsAlong('brazier');
          break;
        }
        case 'stonecutters':
          install('quarryFace', -5, -4, 3, 1);
          install('hoist', 4, -4, 2, 1);
          install('sledge', -4, 4, 2, 1);
          install('cart', 4, 4, 2, 1);
          lightsAlong('brazier');
          break;
        case 'watchHall': {
          const muster = /muster/i.test(named) || i === entry;
          install('signalDesk', -5, -4, 2, 1);
          install(muster ? 'stand' : 'bunks', 4, 4, 2, 1);
          install('rack', -4, 4, 2, 1);
          install('stand', 4, -4);
          if (muster) placedMarks('muster', cx - 3, cy - 2, 7, 5);
          lightsAlong('brazier');
          break;
        }
        case 'pews':
          rows('pew', 2, 3);
          {
            const [lx, ly] = at(-Math.floor(len / 2) + 3, 0);
            piece('lectern', lx, ly);
            lightsAlong('candelabrum');
          }
          break;
        case 'library':
          // Bookcases in short rows with reading desks between them.
          rows('shelf', 5, 4);
          for (let a = -Math.floor(len / 2) + 5; a <= Math.floor(len / 2) - 5; a += 5) piece('lectern', ...at(a + 2, 0));
          lightsAlong('candelabrum');
          break;
        case 'storage':
          crossing();
          along(style === 'mine' ? ['crates', 'barrel', 'post', 'sacks'] : ['crates', 'barrel', 'sacks'], 4);
          if (style === 'mine') piece('cart', ...at(0, Math.floor(span / 2) - 4), ...foot(2, 1));
          lightsAlong('brazier');
          break;
        case 'machinery':
          colonnade('post', 4);
          piece('millstone', ...at(0, 3));
          along(['millstone', 'sacks', 'barrel', 'crates'], 5);
          lightsAlong('brazier');
          break;
        case 'armoury':
          crossing();
          rows('rack', 4, 5);
          along(['barrel', 'stand', 'crates'], 5);
          lightsAlong('brazier');
          break;
        case 'collapse':
          crossing();
          collapse();
          colonnade(style === 'mine' ? 'post' : 'pillar', 5);
          lightsAlong('brazier');
          break;
        case 'arena': {
          // The boss's hall keeps its floor: a ring of braziers and pillars near the walls.
          const R = Math.min(r.w, r.h) / 2 - 3;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + H(i, 9, 89),
              x = Math.floor(cx + Math.cos(a) * R),
              y = Math.floor(cy + Math.sin(a) * R);
            piece(k % 3 === 0 ? 'brazier' : style === 'mill' || style === 'mine' ? 'post' : 'pillar', x, y);
          }
          if (m.id === 'mill_engine') {
            // Use an existing post's cell for the engine. Boss movement and the
            // approach to the Miller use the original arena footprint.
            const target = { x: cx - 4, y: cy - 4 };
            const engine = pieces.slice(before).filter(p => p.kind === 'post')
              .sort((a, b) => dist(a, target) - dist(b, target))[0];
            if (engine) {
              engine.kind = 'redEngine';
              counts.post--;
              counts.redEngine = 1;
              const { r, z, tier } = SPEC.lights.redEngine;
              lights.push({ kind: engine.kind, x: engine.x, y: engine.y, r, z, tier, seed: engine.seed });
              const x = Math.floor(engine.x), y = Math.floor(engine.y + 0.5);
              placedMarks('engineSpill', x - 1, y, 3, 2);
            }
          }
          break;
        }
        case 'landing':
          lightsAlong(style === 'monastery' || style === 'sanctum' ? 'candelabrum' : 'brazier');
          break;
      }
      // Every hall gets at least one light of its own beside the torches.
      if (!pieces.slice(before).some(p => SPEC.lights[p.kind]))
      {
        const spots = [];
        for (let y = r.y + 2; y < r.y + r.h - 2; y++) for (let x = r.x + 2; x < r.x + r.w - 2; x++) spots.push([H(x, y, 97), x, y]);
        spots.sort((p, q) => p[0] - q[0]);
        for (const [, x, y] of spots) if (piece(fixed || style === 'monastery' || style === 'sanctum' ? 'candelabrum' : 'brazier', x, y)) break;
      }
      // A collapsed corner in some other halls too.
      if (!fixed && !hallPlans[m.id] && pattern !== 'collapse' && pattern !== 'arena' && i !== entry && H(i, 11, 107) < 0.3) collapse();
    });

    // -------------------------------------------------------------- small things
    const foundry = hallPlans[m.id] === 'castingFloor';
    const bone = style === 'catacomb' ? 0.2 : style === 'crypt' ? 0.1 : style === 'mine' || style === 'fort' ? 0.03 : 0.025;
    for (let y = 1; y < m.h - 1; y++)
      for (let x = 1; x < m.w - 1; x++) {
        if (m.grid[y][x] !== 0) continue;
        if (fixed) {
          // A kept house: straw by the walls and a worn mark or two, no bones or webs.
          const nearWall = wallAt(x, y - 1) || wallAt(x - 1, y) || wallAt(x, y + 1) || wallAt(x + 1, y);
          if (nearWall && H(x, y, 401) > 0.9) flat('straw', x + 0.5, y + 0.5, 2);
          if (H(x, y, 503) > 0.975) mark('straw', x + 0.5, y + 0.5);
          continue;
        }
        const n = wallAt(x, y - 1),
          w = wallAt(x - 1, y),
          s = wallAt(x, y + 1),
          e = wallAt(x + 1, y),
          edge = n || w || s || e,
          h = H(x, y, 401);
        // Cobwebs hang in the far corners, where the two back walls meet.
        if (n && w && H(x, y, 409) < 0.75) flat('cobweb', x + 0.04, y + 0.04, 1, { corner: 'nw' });
        else if (n && e && H(x, y, 409) < 0.35) flat('cobweb', x + 0.96, y + 0.04, 2, { corner: 'ne' });
        else if (s && w && H(x, y, 409) < 0.35) flat('cobweb', x + 0.04, y + 0.96, 2, { corner: 'sw' });
        if (edge && h < bone) flat(H(x, y, 419) < 0.35 ? 'skull' : 'bones', x + 0.2 + H(x, y, 421) * 0.6, y + 0.2 + H(x, y, 431) * 0.6, H(x, y, 433) < 0.4 ? 0 : 1);
        else if (!edge && h < bone * 0.18) flat('bones', x + H(x, y, 437), y + H(x, y, 439), 2);
        else if (edge && h > 0.985) flat('stones', x + 0.5, y + 0.5, 1);
        else if (edge && h > 0.955 && h < 0.97 && style !== 'mill') flat('candles', x + 0.5, y + 0.5, 1);
        else if (style === 'mill' && !foundry && edge && h > 0.94 && h < 0.97) flat('straw', x + 0.5, y + 0.5, 2);
        // Marks on the floor (painted with it).
        const g = H(x, y, 503);
        if (g < 0.012) mark('stain', x + 0.5, y + 0.5);
        else if (g < 0.02 && edge) mark('moss', x + 0.5, y + 0.5);
        else if (g > 0.996 && style !== 'mill' && !ground.some(k => k.kind === 'drain' && Math.abs(k.x - x) + Math.abs(k.y - y) < 8)) mark('drain', x + 0.5, y + 0.5);
        else if (style === 'cistern' && g > 0.95) mark('puddle', x + 0.5, y + 0.5);
        else if (foundry && g > 0.97) mark(g > 0.985 ? 'scorch' : 'grit', x + 0.5, y + 0.5);
        else if ((style === 'mill' || style === 'fort') && g > 0.97) mark('straw', x + 0.5, y + 0.5);
        else if ((style === 'mine' || style === 'catacomb') && g > 0.975) mark('grit', x + 0.5, y + 0.5);
      }
    // Ledger slabs, the dead set into the floor, line the aisles of burial halls.
    if (style === 'crypt' || style === 'catacomb' || style === 'monastery' || style === 'sanctum')
      m.rooms.forEach((r, i) => {
        if (i === final) return;
        const long = r.w >= r.h ? 'x' : 'y',
          cx = Math.floor(r.x + r.w / 2),
          cy = Math.floor(r.y + r.h / 2);
        for (let a = -6; a <= 6; a += 3) {
          if (H(i, a, 601) < 0.35) continue;
          const x = long === 'x' ? cx + a : cx,
            y = long === 'x' ? cy : cy + a;
          if ([0, 1].every(d => m.grid[y + (long === 'x' ? 0 : d)]?.[x + (long === 'x' ? d : 0)] === 0) && !cells.has(key(x, y)))
            mark('ledger', x + 0.5, y + 0.5, { axis: long === 'x' ? 'y' : 'x' });
        }
      });
    // Scorched stone and wax under the lights.
    for (const L of lights) if (L.kind === 'brazier') mark('scorch', L.x, L.y + 0.6);

    // -------------------------------------------------------------- validation
    const targets = [m.spawn, ...m.objects, ...m.actors, ...Object.values(m.spawnPoints || {})];
    if (hallPlans[m.id]) targets.push(...finds);
    return { style, seed, cells, pieces, flats, ground, lights, counts, targets };
  }

  function roomIndex(m, p) {
    let best = 0,
      score = Infinity;
    m.rooms.forEach((r, i) => {
      const dx = Math.max(r.x - p.x, 0, p.x - r.x - r.w),
        dy = Math.max(r.y - p.y, 0, p.y - r.y - r.h),
        n = Math.hypot(dx, dy) * 100 + Math.hypot(r.x + r.w / 2 - p.x, r.y + r.h / 2 - p.y);
      if (n < score) {
        score = n;
        best = i;
      }
    });
    return best;
  }
  /** Open cells reachable from the spawn (4 neighbours, whole body fits). */
  function flood(m) {
    const k = p => Math.floor(p.y) * m.w + Math.floor(p.x),
      q = [k(m.spawn)],
      seen = new Set(q);
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % m.w,
        y = Math.floor(q[i] / m.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (y + dy) * m.w + x + dx;
        if (!seen.has(j) && C.canStand(m, x + dx + 0.5, y + dy + 0.5)) {
          seen.add(j);
          q.push(j);
        }
      }
    }
    return seen;
  }

  /**
   * Furnishes a generated floor in place (idempotent) and returns its dressing:
   * { style, cells (blocked cell keys), pieces, flats, ground, lights, counts,
   *   floorGrid (the grid with pieces as floor, for the floor painter), reverted }.
   */
  C.dressDungeon = function (m) {
    if (!m || m.dungeonArt !== undefined) return m?.dungeonArt || null;
    const fixed = SPEC.fixed[m.id] || null,
      style = C.dungeonStyle(m) || fixed?.style;
    if (!style || (!m.procedural && !fixed)) {
      m.dungeonArt = null;
      return null;
    }
    // A fixed interior's own loose crates (blocked cells that were drawn as stubs of
    // wall) become pieces of the set; their cells stay blocked.
    const loose = fixed ? m.props.filter(p => p.type === 'crate' && m.grid[Math.floor(p.y)]?.[Math.floor(p.x)] === 1) : [];
    const grid = m.grid.map(row => row.slice()),
      groundCopy = m.ground?.map(row => row.slice()),
      before = flood(m),
      d = build(m);
    if (!d) {
      m.dungeonArt = null;
      return null;
    }
    for (const k of d.cells) {
      const x = k % m.w,
        y = Math.floor(k / m.w);
      if (m.grid[y][x] === 0) m.grid[y][x] = 1;
    }
    // Validation: everything reached before is reached now, less the cells taken.
    const after = flood(m);
    let ok = d.targets.every(p => C.canStand(m, p.x, p.y) && after.has(Math.floor(p.y) * m.w + Math.floor(p.x)));
    if (ok) for (const k of before) if (!after.has(k) && !d.cells.has(k)) ok = false;
    if (!ok) {
      m.grid = grid;
      if (groundCopy) m.ground = groundCopy;
      m.dungeonArt = { style: d.style, seed: d.seed, cells: new Set(), pieces: [], flats: [], ground: [], lights: [], counts: {}, reverted: 1, floorGrid: grid };
      return m.dungeonArt;
    }
    delete d.targets;
    d.reverted = 0;
    if (fixed) {
      for (const [i, p] of loose.entries()) {
        const x = Math.floor(p.x),
          y = Math.floor(p.y);
        d.cells.add(y * m.w + x);
        d.pieces.push({ type: 'dungeon', kind: i % 2 ? 'barrel' : 'crates', x: x + 0.5, y: y + 0.5, w: 1, h: 1, tier: 0, block: true, seed: Math.floor(hash(x, y, d.seed) * 65536) });
      }
      m.props = m.props.filter(p => !loose.includes(p));
      m.plankFloor = true;
    }
    d.floorGrid = m.grid.map((row, y) => row.map((v, x) => (v === 1 && d.cells.has(y * m.w + x) ? 0 : v)));
    m.props.push(...d.pieces, ...d.flats);
    m.dungeonArt = d;
    return d;
  };

  // The current generator furnishes what it makes. Revision 1 floors (explored in
  // v0.10 and kept by old saves) keep their exact geometry and props: they get the
  // new floors and walls only, like the legacy templates.
  for (const [revision, generate] of Object.entries(C.DUNGEON_GENERATORS)) {
    if (generate.dressed || revision === '1') continue;
    const dressed = (id, seed) => {
      const m = generate(id, seed);
      C.dressDungeon(m);
      return m;
    };
    dressed.dressed = true;
    dressed.raw = generate;
    C.DUNGEON_GENERATORS[revision] = dressed;
  }

  // Review G-01: a fixed interior is furnished when a game first asks for its map.
  if (C.Game?.prototype?.mapForArea) {
    const mapFor = C.Game.prototype.mapForArea;
    C.Game.prototype.mapForArea = function (id) {
      const m = mapFor.call(this, id);
      if (m && SPEC.fixed[m.id] && m.dungeonArt === undefined) C.dressDungeon(m);
      return m;
    };
  }

  // A save made on a spot a piece now takes (core.js would send the player back to
  // the spawn): stand on the nearest clear ground instead.
  const G = C.Game?.prototype;
  if (G?.load) {
    const load = G.load;
    G.load = function (s) {
      const saved = s?.player && Number.isFinite(s.player.x) ? { x: s.player.x, y: s.player.y } : null,
        out = load.call(this, s);
      const m = this.map,
        p = this.player;
      if (!out || !m?.dungeonArt || !p || !saved || s.area !== this.area || C.canStand(m, saved.x, saved.y)) return out;
      for (let r = 0.5; r < 6; r += 0.5)
        for (let a = 0; a < 16; a++) {
          const q = { x: saved.x + Math.cos((a * Math.PI) / 8) * r, y: saved.y + Math.sin((a * Math.PI) / 8) * r };
          if (C.canStand(m, q.x, q.y)) {
            p.x = q.x;
            p.y = q.y;
            this.resetMotion?.();
            return out;
          }
        }
      return out;
    };
  }
})();
