'use strict';
// v0.24 world review: give every place in the open country a reason to be where it
// is. Node-safe layout only; world-coherence-art.js paints it.
//
// tools/audit-world.js found, before this, in Bellhollow and the six Unburied
// overworlds: dungeon doors standing alone on open grass, chests and torches in the
// middle of nowhere, ruins with no fallen stone around them, farmhouses with no yard,
// signs far from any road, road stubs that ended on grass, a lattice of 56 loose
// sarcophagi over the Unburied City, and road portals drawn as gothic doorways or as
// stairs going down. This file, run after graveyard.js and before vegetation.js:
//
//  - roads: joins the three road ends that led nowhere, lays a road to the floodworks
//    door, swings a road round to the front of a door it reached from behind, runs
//    each road portal's road on to the map edge, and turns road-coloured ground that
//    no road crosses back into grass;
//  - signs: a sign more than 2.5 tiles from a road moves to the nearest road verge
//    (its landmark, the place itself, stays);
//  - loose props: torches left from removed roadside rests stand by the road or go;
//    loose sarcophagi on a road or alone go; groups of them become a burial plot;
//  - sites, each built by a deterministic helper from a hash of the cell:
//      yard      fences with a gate towards the road, a garden, a wood pile, a well,
//                hay, for every house outside a town;
//      ruin      fallen blocks, rubble heaps, column drums and broken timbers around
//                every ruined wall, tower, house and wreck;
//      entrance  the dungeon doors built into a hillside, a cliff, a quarry face or a
//                ruin (rock outcrops and wall stubs behind and beside the door, scree
//                and steps in front), and a stone-lined stairwell with a style for
//                each Unburied dungeon;
//      waygate   a timber road gate with a lantern at each road portal;
//      camp      a reason for every chest: a camp (fire, tent, bedrolls, supplies), an
//                ambushed cart (wreck, spilled crates, the dead), a stash left at a
//                dungeon door, a field corner, a quarry, a market stall, a ruined
//                corner or a body with its pack;
//      burial    a small walled plot around a group of sarcophagi.
//  - every site is a transaction: after it is placed, a flood fill from the spawn
//    must still reach every object, NPC, gate and landmark it reached before, and
//    must lose no open cell except the ones the site itself blocked. A site that
//    fails is taken back whole.
//
// Blocking pieces fill their cell (`grid = 1`, like the palisade and the trees) and
// keep off the road surface, exits, objects, NPCs and the spawn. Ground details are
// `m.coherence.flats`, drawn with the floor. No random numbers (every choice is a hash): the same
// world on every load and in every save. Quest objects, exits, NPCs, spawn points and
// chest loot are not moved (signs excepted, see above).
(() => {
  const C = globalThis.Cleric;
  if (!C?.MAPS?.village) return;

  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const seedOf = id => Array.from(id).reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
  const segDistance = (x, y, a, b) => {
    const vx = b[0] - a[0],
      vy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy);
  };

  // ------------------------------------------------------------------ the plan
  // Per area: what each door, chest and road needs. Anything not listed gets the
  // default rule for its kind (houses a yard, ruins debris, portals a waygate).
  const SPEC = {
    revision: 1,
    /** Distances (tiles) blocking pieces keep from things the player needs. */
    keep: { exit: 1.6, object: 1.25, npc: 1.6, actor: 1, landmark: 0.9, spawn: 3, gate: 2.2 },
    /** Blocking pieces stand at least this far outside the road's edge. */
    roadKeep: 0.6,
    /** A sign farther than this from the road edge moves to the verge. */
    signRoad: 2.5,
    entrances: {
      village: {
        'forest-door': 'hill',
        'monastery-door': 'cliff',
        'cellar-door': 'ruin',
        'quarry-door': 'quarry',
        'fen-door': 'ruin',
        'ash-orchard-door': 'ruin',
        'floodworks-door': 'ruin',
        'watchfort-door': 'cliff',
        'ab-mine-door': 'quarry',
        'ab-road-door': 'ruin',
        'ab-garden-door': 'ruin',
        'ab-abbey-door': 'ruin',
        'st-procession-door': 'hill',
        'st-shrine-door': 'ruin',
        'st-house-door': 'house',
        'ab-hospice-door': 'house'
      },
      // The Unburied dungeons: stairwells, each with the ring of its place.
      stairs: {
        ub_cellar: 'farm',
        ub_bandit: 'caravan',
        ub_grove: 'stones',
        ub_fort: 'redoubt',
        ub_catacombs: 'tombs',
        ub_court: 'columns',
        ub_sunken: 'drowned',
        ub_ship: 'wreck',
        // v0.25: the Founders' Abbey, at the end of the causeway.
        hm_abbey: 'drowned'
      }
    },
    /** Chest settings by chest id (Bellhollow) or by cache index (Unburied, below). */
    chests: {
      'roam-cache-south-meadow': 'camp:hunters',
      'roam-cache-orchard': 'ruin',
      'roam-cache-old-graves': 'ambush',
      'roam-cache-north-road': 'ambush',
      'roam-cache-west-copse': 'camp:woodcutters',
      'roam-cache-east-farm': 'remains',
      'cache-hillwatch': 'ambush',
      'cache-sedgefen': 'camp:fishers',
      'cache-old-quarry': 'quarry',
      'cache-pilgrim-way': 'camp:pilgrims',
      'cache-crofter-fields': 'field'
    },
    /** The four landmark caches of each Unburied overworld, by anchor (0-3). */
    caches: {
      border: ['stash', 'ambush', 'field', 'stash'],
      forest: ['stash', 'camp:charcoal', 'camp:hunters', 'remains'],
      pass: ['stash', 'ruin', 'ambush', 'camp:watch'],
      city: ['stash', 'market', 'ruin', 'stash'],
      marsh: ['stash', 'ruin', 'camp:fishers', 'camp:ferry'],
      coast: ['camp:wreckers', 'remains', 'camp:beacon', 'wreck'],
      // v0.25, the Hallowmere: the Reedbeds, the founders' quay, the pickers' camp, the sluice house.
      mere: ['camp:fishers', 'ruin', 'camp:wreckers', 'remains']
    },
    /** Village road ends that led nowhere, joined to the road they almost met. */
    joins: [
      [[74, 24], [70, 25.5]],
      [[71, 64], [70, 67]],
      [[21.5, 88.5], [25.5, 88.5]]
    ],
    /** A new road to the floodworks door, off the Riverford–Sedgefen road. */
    newRoads: [{ points: [[116.6, 63], [125, 62.2], [133.5, 61.5]], width: 2.6 }],
    /**
     * Doors that stood where no setting fits. The abbey door stood in the middle of
     * Riverford's crossroads (Branna keeps watch on that spot); it moves onto the open
     * ground east of the Sedgefen road, on a spur of its own, still 19+ tiles from
     * every other door (the world-rebalance.js rule). Its map marker moves with it.
     */
    moves: { 'ab-abbey-door': { to: [119.5, 46.5], spur: [[112.7, 47.4], [116, 47.6]] } }
  };
  C.WORLD_COHERENCE = SPEC;

  // ------------------------------------------------------------------ helpers
  const road = m => (m.roads?.some(r => r.surface === 2) && C.roadEdgeDistance ? (x, y) => C.roadEdgeDistance(m, x, y) : () => 20);
  const refresh = m => {
    delete m.terrainField;
    C.prepareTerrain?.(m);
  };
  const inRect = (r, x, y, pad = 0) => x >= r.x - pad && y >= r.y - pad && x < r.x + r.w + pad && y < r.y + r.h + pad;

  /** Cells reachable from the spawn (4-neighbour, open cells only, like C.route). */
  let queue = new Int32Array(0);
  function flood(m) {
    const n = m.w * m.h,
      seen = new Uint8Array(n),
      sx = Math.floor(m.spawn.x),
      sy = Math.floor(m.spawn.y);
    if (m.grid[sy]?.[sx] !== 0) return { seen, count: 0 };
    if (queue.length < n) queue = new Int32Array(n);
    const q = queue,
      W = m.w,
      g = m.grid;
    let head = 0,
      tail = 0;
    q[tail++] = sy * W + sx;
    seen[sy * W + sx] = 1;
    while (head < tail) {
      const k = q[head++],
        x = k % W,
        y = (k - x) / W;
      if (x + 1 < W && !seen[k + 1] && g[y][x + 1] === 0) (seen[k + 1] = 1), (q[tail++] = k + 1);
      if (x > 0 && !seen[k - 1] && g[y][x - 1] === 0) (seen[k - 1] = 1), (q[tail++] = k - 1);
      if (y + 1 < m.h && !seen[k + W] && g[y + 1][x] === 0) (seen[k + W] = 1), (q[tail++] = k + W);
      if (y > 0 && !seen[k - W] && g[y - 1][x] === 0) (seen[k - W] = 1), (q[tail++] = k - W);
    }
    return { seen, count: tail };
  }
  // The eight neighbours in ring order; even entries are the four edge neighbours.
  const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  /**
   * True when blocking (x, y) cannot change how any other cell connects: its open
   * edge neighbours all lie on one unbroken arc of open cells around it (so any
   * path through it can step round it instead).
   */
  function simpleCell(m, x, y) {
    const open = RING.map(([dx, dy]) => m.grid[y + dy]?.[x + dx] === 0);
    if (!open.some(Boolean)) return true;
    // Corner cells connect only through open edge neighbours on both sides.
    const on = open.map((o, i) => o && (i % 2 === 0 || (open[(i + 7) % 8] && open[(i + 1) % 8])));
    let arcs = 0;
    for (let i = 0; i < 8; i++) if (on[i] && !on[(i + 7) % 8]) arcs++;
    if (on.every(Boolean)) arcs = 1;
    return arcs <= 1;
  }
  /** True when the point's cell, or (for a thing set in a wall) a neighbour, is reached. */
  const reached = (m, f, p) => {
    const x = Math.floor(p.x),
      y = Math.floor(p.y);
    if (f.seen[y * m.w + x]) return true;
    if (m.grid[y]?.[x] === 0) return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => f.seen[(y + dy) * m.w + x + dx]);
  };

  /**
   * The working state for one map: protected points, the cells this file blocked,
   * the flats, and the reachability targets every site must keep.
   */
  function context(m) {
    const k = SPEC.keep,
      keep = [];
    const add = (o, r) => Number.isFinite(o?.x) && Number.isFinite(o?.y) && keep.push({ x: o.x, y: o.y, r });
    add(m.spawn, k.spawn);
    for (const o of m.objects) add(o, o.type === 'exit' ? k.exit : k.object);
    for (const a of m.actors) add(a, a.type === 'npc' || a.boss ? k.npc : k.actor);
    for (const l of m.landmarks || []) add(l, k.landmark);
    for (const g of m.villageGates || []) add(g, k.gate);
    for (const g of m.graveyard?.gates || []) add(g.outside, k.gate), add(g, k.gate);
    for (const s of m.sanctuaries || []) add(s, (s.r || 3.5) + 1);
    const f = flood(m),
      targets = [
        ...m.objects,
        ...m.actors.filter(a => a.type === 'npc'),
        ...(m.villageGates || []),
        ...(m.landmarks || []),
        ...(m.graveyard?.gates || []).map(g => g.outside)
      ].filter(p => Number.isFinite(p?.x) && reached(m, f, p));
    // The cells a target stands on, and the cells next to one set in a wall.
    const targetCells = new Set();
    for (const t of targets) {
      const x = Math.floor(t.x),
        y = Math.floor(t.y);
      targetCells.add(y * m.w + x);
      if (m.grid[y]?.[x] !== 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) targetCells.add((y + dy) * m.w + x + dx);
    }
    // Where a player coming back through an exit is placed (core.js loadArea takes
    // the first of three points beside it on an open cell) stays clear for the
    // whole body (C.canStand's radius): no piece may take a cell that body overlaps.
    const reserved = new Set();
    for (const o of m.objects) {
      if (o.type !== 'exit') continue;
      const spot = [[o.x + 1.2, o.y + 0.6], [o.x - 1.2, o.y - 0.6], [o.x + 0.6, o.y - 1.2]].find(([ax, ay]) => m.grid[Math.floor(ay)]?.[Math.floor(ax)] === 0);
      if (!spot) continue;
      for (const ax of [spot[0] - 0.23, spot[0] + 0.23]) for (const ay of [spot[1] - 0.23, spot[1] + 0.23]) reserved.add(Math.floor(ay) * m.w + Math.floor(ax));
    }
    return {
      m,
      keep,
      reserved,
      targets,
      targetCells,
      footprints: m.props.filter(p => p.type === 'building' || p.type === 'ub_structure'),
      seen: f.seen,
      open: f.count,
      occ: new Set(),
      flats: [],
      sites: [],
      roadAt: road(m),
      seed: seedOf(m.id)
    };
  }

  /** True when a blocking piece may stand on cell (x, y). */
  function free(cx, x, y, opts = {}) {
    const m = cx.m;
    if (x < 3 || y < 3 || x >= m.w - 3 || y >= m.h - 3) return false;
    if (m.grid[y]?.[x] !== 0 || m.ground?.[y]?.[x] === 3) return false;
    if (cx.occ.has(y * m.w + x) || cx.reserved.has(y * m.w + x)) return false;
    const px = x + 0.5,
      py = y + 0.5;
    if (cx.roadAt(px, py) < (opts.road ?? SPEC.roadKeep)) return false;
    if (m.town && inRect(m.town, px, py, 1)) return false;
    if (m.graveyard && C.graveyardInside?.(m, px, py)) return false;
    if (m.graveyard && inRect({ x: m.graveyard.wall.x0 - 1, y: m.graveyard.wall.y0 - 1, w: m.graveyard.wall.x1 - m.graveyard.wall.x0 + 3, h: m.graveyard.wall.y1 - m.graveyard.wall.y0 + 3 }, px, py)) return false;
    for (const o of cx.keep) if (Math.abs(o.x - px) < o.r + 0.5 && Math.hypot(o.x - px, o.y - py) < o.r * (opts.keepScale ?? 1)) return false;
    for (const p of cx.footprints) if (x >= p.x - 1 && y >= p.y - 1 && x < p.x + p.w + 1 && y < p.y + p.h + 1) return false;
    return true;
  }
  /** True when a flat (walkable) detail may lie at (x, y). */
  function flatFree(cx, x, y) {
    const m = cx.m,
      cxl = Math.floor(x),
      cyl = Math.floor(y);
    if (m.grid[cyl]?.[cxl] !== 0 || m.ground?.[cyl]?.[cxl] === 3) return false;
    if (cx.roadAt(x, y) < 0.15) return false;
    if (m.town && inRect(m.town, x, y, 0.5)) return false;
    if (m.graveyard && C.graveyardInside?.(m, x, y)) return false;
    return !m.objects.some(o => Math.hypot(o.x - x, o.y - y) < (o.type === 'exit' ? 1 : 0.7));
  }

  /** A site under construction: its pieces can be taken back whole. */
  function site(cx, kind, at, extra = {}) {
    return { cx, kind, x: at.x, y: at.y, blocked: [], props: [], flats: [], ...extra };
  }
  /**
   * Places a blocking piece. The cell is kept only if a flood fill from the spawn
   * still reaches every target and loses no open cell but this one; otherwise the
   * piece is not placed (returns null).
   */
  function block(s, x, y, prop) {
    const cx = s.cx,
      m = cx.m;
    const wasOpen = cx.seen ? cx.seen[y * m.w + x] : 1,
      simple = simpleCell(m, x, y) && !cx.targetCells.has(y * m.w + x);
    m.grid[y][x] = 1;
    if (simple) cx.open -= wasOpen ? 1 : 0;
    else {
      const f = flood(m);
      if (f.count < cx.open - 1 || !cx.targets.every(t => reached(m, f, t))) {
        m.grid[y][x] = 0;
        s.refused = (s.refused || 0) + 1;
        return null;
      }
      cx.open = f.count;
      cx.seen = f.seen;
    }
    cx.occ.add(y * m.w + x);
    s.blocked.push([x, y]);
    const p = { x: x + 0.5, y: y + 0.5, ...prop, site: s.kind, blocks: true };
    s.props.push(p);
    return p;
  }
  /** A drawn piece that does not block (a campfire, a lantern). */
  function piece(s, prop) {
    s.props.push({ ...prop, site: s.kind });
  }
  function flat(s, kind, x, y, extra = {}) {
    if (!flatFree(s.cx, x, y)) return false;
    s.flats.push({ kind, x, y, seed: Math.floor(hash(Math.floor(x * 7), Math.floor(y * 7), s.cx.seed + kind.length) * 1000), tier: 0, ...extra });
    return true;
  }
  /** Takes a site's blocking back. */
  function undo(s) {
    const m = s.cx.m;
    for (const [x, y] of s.blocked) {
      m.grid[y][x] = 0;
      s.cx.occ.delete(y * m.w + x);
    }
    s.blocked = [];
    s.props = s.props.filter(p => !p.blocks);
  }
  /**
   * Keeps the site if every target is still reached and no open cell was lost
   * except the ones it blocked; otherwise drops its blocking pieces (flats and
   * free-standing pieces stay). Returns true when kept whole.
   */
  function commit(s) {
    const cx = s.cx,
      m = cx.m;
    // (Every blocking piece was checked as it was placed: see block().)
    m.props.push(...s.props);
    cx.flats.push(...s.flats);
    const xs = [...s.props, ...s.flats].map(p => p.x),
      ys = [...s.props, ...s.flats].map(p => p.y);
    cx.sites.push({
      kind: s.kind,
      of: s.of || null,
      style: s.style || null,
      x: +s.x.toFixed(2),
      y: +s.y.toFixed(2),
      x0: Math.floor(Math.min(s.x, ...xs)),
      y0: Math.floor(Math.min(s.y, ...ys)),
      x1: Math.floor(Math.max(s.x, ...xs)),
      y1: Math.floor(Math.max(s.y, ...ys)),
      blocked: s.blocked.length,
      refused: s.refused || 0,
      pieces: s.props.length,
      flats: s.flats.length,
      reverted: !!s.reverted
    });
    return !s.reverted;
  }

  /** Free cells in a ring around (x, y), nearest first, in a stable order. */
  function ringCells(cx, x, y, r0, r1, opts) {
    const out = [];
    for (let dy = -Math.ceil(r1); dy <= Math.ceil(r1); dy++)
      for (let dx = -Math.ceil(r1); dx <= Math.ceil(r1); dx++) {
        const cx0 = Math.floor(x) + dx,
          cy0 = Math.floor(y) + dy,
          d = Math.hypot(cx0 + 0.5 - x, cy0 + 0.5 - y);
        if (d < r0 || d > r1) continue;
        if (free(cx, cx0, cy0, opts)) out.push({ x: cx0, y: cy0, d, r: hash(cx0, cy0, cx.seed + 211) });
      }
    out.sort((a, b) => a.d + a.r * 0.8 - (b.d + b.r * 0.8));
    return out;
  }

  // ------------------------------------------------------------------ roads
  /** Clears growth off a road line (trees and shrubs on it, trees rooted beside it). */
  function carve(m, points, width) {
    const half = width / 2 + 0.6,
      xs = points.map(p => p[0]),
      ys = points.map(p => p[1]),
      lineD = (x, y) => {
        let d = Infinity;
        for (let i = 1; i < points.length; i++) d = Math.min(d, segDistance(x, y, points[i - 1], points[i]));
        return d;
      };
    for (let y = Math.floor(Math.min(...ys) - half - 1); y <= Math.max(...ys) + half + 1; y++)
      for (let x = Math.floor(Math.min(...xs) - half - 1); x <= Math.max(...xs) + half + 1; x++) {
        if (x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2 || m.grid[y][x] !== 1) continue;
        if (lineD(x + 0.5, y + 0.5) > half) continue;
        // Only growth gives way to a road; buildings and walls do not.
        const tree = m.props.find(p => (p.type === 'tree' || p.type === 'shrub') && !p.graveyard && Math.floor(p.x) === x && Math.floor(p.y) === y);
        if (!tree) continue;
        m.props.splice(m.props.indexOf(tree), 1);
        m.grid[y][x] = 0;
      }
    // Trees whose roots would sit on the road's feathered edge go as well.
    m.props = m.props.filter(p => {
      if (p.type !== 'tree' || p.graveyard || lineD(p.x, p.y) >= width / 2 + (C.roadTreeClearance || 1.4) + 0.4) return true;
      const x = Math.floor(p.x),
        y = Math.floor(p.y);
      if (m.grid[y]?.[x] === 1 && !m.props.some(o => o.type === 'building' && x >= o.x && y >= o.y && x < o.x + o.w && y < o.y + o.h)) m.grid[y][x] = 0;
      return false;
    });
  }
  /** Lays a road: clears its line and adds it to the map's roads. */
  function layRoad(m, points, width, extra = {}) {
    const r = { points, width, surface: 2, ...extra };
    m.roads.push(r);
    carve(m, points, width);
    return r;
  }
  /** Road-coloured ground that no road crosses becomes grass again; road cells are painted. */
  function resurface(m, box) {
    if (!m.ground || m.id !== 'village') return 0;
    const at = road(m);
    let n = 0;
    for (let y = Math.max(1, box.y0); y <= Math.min(m.h - 2, box.y1); y++)
      for (let x = Math.max(1, box.x0); x <= Math.min(m.w - 2, box.x1); x++) {
        const g = m.ground[y][x];
        if (g !== 0 && g !== 2) continue;
        if (m.town && inRect(m.town, x + 0.5, y + 0.5, 1)) continue;
        const d = at(x + 0.5, y + 0.5);
        if (g === 2 && d > 1.6) (m.ground[y][x] = 0), n++;
        else if (g === 0 && d < -0.35 && m.grid[y][x] === 0) (m.ground[y][x] = 2), n++;
      }
    return n;
  }
  const near = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;

  function fixVillageRoads(m, log) {
    for (const [from, to] of SPEC.joins) {
      const r = m.roads.find(r => r.surface === 2 && (near(r.points.at(-1), from, 0.6) || near(r.points[0], from, 0.6)));
      if (!r) continue;
      layRoad(m, [from, to], Math.min(3, r.width));
      log.push('joined the road end at ' + from + ' to ' + to);
    }
    for (const [id, mv] of Object.entries(SPEC.moves)) {
      const o = m.objects.find(o => o.id === id);
      if (!o) continue;
      const old = { x: o.x, y: o.y };
      for (const l of m.landmarks || [])
        if ((l.id === id + '-mark' || l.id === id + '-landmark' || l.name === o.label) && Math.hypot(l.x - old.x, l.y - old.y) < 5) {
          l.x = mv.to[0];
          l.y = mv.to[1];
        }
      o.x = mv.to[0];
      o.y = mv.to[1];
      o.movedFrom = old;
      layRoad(m, [...mv.spur, mv.to], 2.6);
      log.push('moved ' + id + ' from ' + old.x + ',' + old.y + ' off the crossroads to ' + mv.to);
    }
    for (const nr of SPEC.newRoads) {
      layRoad(m, nr.points, nr.width);
      log.push('laid a road to ' + nr.points.at(-1));
    }
  }

  /** Every road that ends at a door: which way it arrives (unit vector from the door). */
  function approach(m, o) {
    let best = null;
    for (const r of m.roads) {
      if (r.surface !== 2) continue;
      const P = r.points;
      for (const [end, prev, i] of [[P.at(-1), P.at(-2), P.length - 1], [P[0], P[1], 0]]) {
        if (!prev) continue;
        const d = Math.hypot(end[0] - o.x, end[1] - o.y);
        if (d < 2 && (!best || d < best.d)) {
          const vx = prev[0] - end[0],
            vy = prev[1] - end[1],
            l = Math.hypot(vx, vy) || 1;
          best = { d, r, i, vx: vx / l, vy: vy / l };
        }
      }
    }
    return best;
  }
  /**
   * Picks the face of a door (+x or +y; the atlas doorway faces +y, mirrored +x)
   * that looks down its road. A road that arrives from behind is swung round to the
   * front, so the door is entered the way it faces.
   */
  function faceDoor(m, o, log, diagonal = false) {
    const a = approach(m, o);
    if (!a) return o.facing || (o.facing = 'y');
    o.facing = a.vy >= a.vx ? 'y' : 'x';
    // Atlas doorways look at the viewer (+x+y) whichever way they are mirrored;
    // stairwells open straight along +x or +y.
    const f = diagonal ? [Math.SQRT1_2, Math.SQRT1_2] : o.facing === 'y' ? [0, 1] : [1, 0],
      dot = a.vx * f[0] + a.vy * f[1];
    if (dot >= 0.35) return o.facing;
    // Swing round: a bend beside the door, then in from the front.
    let w, front;
    if (diagonal) {
      const side = Math.sign(a.vx - a.vy) || 1;
      w = [o.x + 1.6 + side * 2.6, o.y + 1.6 - side * 2.6];
      front = [o.x + 1.1, o.y + 1.1];
    } else {
      const side = o.facing === 'y' ? Math.sign(a.vx) || 1 : Math.sign(a.vy) || 1;
      w = o.facing === 'y' ? [o.x + side * 3.2, o.y + 2.8] : [o.x + 2.8, o.y + side * 3.2];
      front = o.facing === 'y' ? [o.x, o.y + 1.4] : [o.x + 1.4, o.y];
    }
    const P = a.r.points;
    if (a.i === P.length - 1) a.r.points = [...P.slice(0, -1), w, front, P.at(-1)];
    else a.r.points = [P[0], front, w, ...P.slice(1)];
    carve(m, a.r.points, a.r.width);
    log.push('swung the road round to the front of ' + o.id);
    return o.facing;
  }

  // ------------------------------------------------------------------ signs and loose props
  function moveSigns(m, log) {
    const at = road(m);
    for (const o of m.objects) {
      if (o.type !== 'sign' || (m.town && inRect(m.town, o.x, o.y, 1))) continue;
      if (at(o.x, o.y) <= SPEC.signRoad) continue;
      let best = null;
      for (let r = 1; r <= 14 && !best; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = Math.floor(o.x) + dx,
              y = Math.floor(o.y) + dy,
              q = { x: x + 0.5, y: y + 0.5 },
              d = at(q.x, q.y);
            if (d < 0.7 || d > 1.7 || !C.canStand(m, q.x, q.y)) continue;
            if (m.objects.some(p => p !== o && Math.hypot(p.x - q.x, p.y - q.y) < 2)) continue;
            const score = Math.hypot(q.x - o.x, q.y - o.y);
            if (!best || score < best.score) best = { ...q, score };
          }
      if (!best) continue;
      log.push('moved ' + o.id + ' from ' + o.x + ',' + o.y + ' to the verge at ' + best.x + ',' + best.y);
      o.x = best.x;
      o.y = best.y;
    }
  }
  /**
   * Torches left in the open (from roadside rests removed in v0.18) move to the
   * nearest road verge within 6 tiles, or go. Loose sarcophagi on a road or on
   * their own go; three or more together become a burial plot.
   */
  function looseProps(cx, log) {
    const m = cx.m,
      at = cx.roadAt,
      struct = p =>
        m.props.some(s => (s.type === 'building' || s.type === 'ub_structure') && p.x >= s.x - 3 && p.y >= s.y - 3 && p.x < s.x + s.w + 3 && p.y < s.y + s.h + 3) ||
        m.objects.some(o => Math.hypot(o.x - p.x, o.y - p.y) < 3);
    const gone = new Set();
    for (const p of m.props) {
      if (p.type !== 'torch' || p.graveyard || p.site || p.lantern) continue;
      if ((m.town && inRect(m.town, p.x, p.y, 1)) || struct(p) || at(p.x, p.y) < 3) continue;
      let best = null;
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++) {
          const q = { x: Math.floor(p.x) + dx + 0.5, y: Math.floor(p.y) + dy + 0.5 },
            d = at(q.x, q.y);
          if (d < 0.6 || d > 1.3 || m.grid[Math.floor(q.y)]?.[Math.floor(q.x)] !== 0) continue;
          const s = Math.hypot(dx, dy);
          if (!best || s < best.s) best = { ...q, s };
        }
      if (best) {
        log.push('torch at ' + p.x + ',' + p.y + ' moved to the road verge at ' + best.x + ',' + best.y);
        p.x = best.x;
        p.y = best.y;
        p.roadside = true;
      } else {
        gone.add(p);
        log.push('removed a lone torch at ' + p.x + ',' + p.y);
      }
    }
    const tombs = m.props.filter(p => p.type === 'tomb' && !p.site && !p.graveyard);
    const groups = [];
    for (const t of tombs) {
      if (at(t.x, t.y) < 0.4) {
        gone.add(t);
        continue;
      }
      const g = groups.find(g => g.some(u => Math.hypot(u.x - t.x, u.y - t.y) < 6.5));
      if (g) g.push(t);
      else groups.push([t]);
    }
    let removedTombs = 0;
    for (const g of groups) {
      const kept = g.filter(t => !gone.has(t));
      if (kept.length >= 3) continue;
      for (const t of kept) gone.add(t);
    }
    for (const p of gone) {
      if (p.type === 'tomb') {
        removedTombs++;
        const x = Math.floor(p.x),
          y = Math.floor(p.y);
        if (m.grid[y]?.[x] === 1 && !m.props.some(o => o !== p && !gone.has(o) && Math.floor(o.x) === x && Math.floor(o.y) === y && o.type !== 'torch')) m.grid[y][x] = 0;
      }
    }
    if (removedTombs) log.push('removed ' + removedTombs + ' loose sarcophagi');
    m.props = m.props.filter(p => !gone.has(p));
    // Groups that stay become burial plots.
    const plots = [];
    for (const g of groups) {
      const kept = g.filter(t => !gone.has(t));
      if (kept.length >= 3) plots.push(kept);
    }
    return plots;
  }

  // ------------------------------------------------------------------ site builders
  const pick = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

  /**
   * A yard beside a house outside a town: a fenced garden on the side with the most
   * room, its gate towards the road, a wood pile against the house, a well or a
   * trough, and hay or a cart. `ruined` farms lose more fence and gain debris.
   */
  function yard(cx, b, opts = {}) {
    const m = cx.m,
      s = site(cx, 'yard', { x: b.x + b.w / 2, y: b.y + b.h / 2 }, { of: opts.of || b.kind || 'house', style: opts.ruined ? 'ruined' : 'kept' }),
      r = (i, k = 0) => hash(b.x * 3 + i, b.y * 5 + k, cx.seed + 301);
    // Candidate gardens: 4×3 (or 3×4) on each side, one cell off the wall.
    const sides = [
      { side: 's', x: b.x, y: b.y + b.h + 1, w: Math.min(5, b.w + 1), h: 3 },
      { side: 'e', x: b.x + b.w + 1, y: b.y, w: 3, h: Math.min(5, b.h + 1) },
      { side: 'n', x: b.x, y: b.y - 4, w: Math.min(5, b.w + 1), h: 3 },
      { side: 'w', x: b.x - 4, y: b.y, w: 3, h: Math.min(5, b.h + 1) }
    ];
    for (const g of sides) {
      g.room = 0;
      for (let y = g.y - 1; y <= g.y + g.h; y++) for (let x = g.x - 1; x <= g.x + g.w; x++) if (free(cx, x, y, { keepScale: 0.8 })) g.room++;
      g.room += r(g.side.charCodeAt(0)) * 0.5;
    }
    sides.sort((a, b) => b.room - a.room);
    const G = sides[0],
      need = (G.w + 2) * (G.h + 2) * 0.62;
    if (G.room >= need) {
      // Old trees standing in the garden plot are felled (only opens cells).
      m.props = m.props.filter(p => {
        if (p.type !== 'tree' || p.graveyard || p.x < G.x || p.y < G.y || p.x >= G.x + G.w || p.y >= G.y + G.h) return true;
        if (m.grid[Math.floor(p.y)]?.[Math.floor(p.x)] === 1) m.grid[Math.floor(p.y)][Math.floor(p.x)] = 0;
        return false;
      });
      // The gate: on the fence side nearest a road (the side away from the house).
      const ring = [];
      for (let x = G.x - 1; x <= G.x + G.w; x++) ring.push([x, G.y - 1, 'x'], [x, G.y + G.h, 'x']);
      for (let y = G.y; y < G.y + G.h; y++) ring.push([G.x - 1, y, 'y'], [G.x + G.w, y, 'y']);
      const houseSide = c =>
        c[0] >= b.x - 1 && c[1] >= b.y - 1 && c[0] <= b.x + b.w && c[1] <= b.y + b.h;
      let gate = null;
      for (const c of ring) {
        if (houseSide(c)) continue;
        const d = cx.roadAt(c[0] + 0.5, c[1] + 0.5);
        if (!gate || d < gate.d) gate = { c, d };
      }
      const gateCells = new Set();
      if (gate) {
        gateCells.add(gate.c[0] + ',' + gate.c[1]);
        // A two-cell gate along the same fence line.
        const [gx, gy, ax] = gate.c,
          next = ax === 'x' ? [gx + 1, gy] : [gx, gy + 1];
        if (ring.some(c => c[0] === next[0] && c[1] === next[1])) gateCells.add(next[0] + ',' + next[1]);
      }
      for (const [x, y, axis] of ring) {
        if (houseSide([x, y]) || gateCells.has(x + ',' + y)) continue;
        // Old fences have lost a rail here and there; ruined ones more.
        const lost = r(x, y) < (opts.ruined ? 0.35 : 0.1);
        if (lost) {
          flat(s, 'plank', x + 0.5, y + 0.5, { axis });
          continue;
        }
        if (!free(cx, x, y, { keepScale: 0.8 })) continue;
        const corner = (x === G.x - 1 || x === G.x + G.w) && (y === G.y - 1 || y === G.y + G.h);
        block(s, x, y, { type: 'fence', axis: corner ? 'corner' : axis, v: Math.floor(r(x, y + 9) * 4), broken: opts.ruined && r(x, y + 3) < 0.4 });
      }
      for (const k of gateCells) {
        const [x, y] = k.split(',').map(Number);
        piece(s, { type: 'fencegate', x: x + 0.5, y: y + 0.5, axis: gate.c[2], open: true });
      }
      // The garden beds.
      const crop = pick(['cabbage', 'beans', 'leeks', 'fallow'], r(7, 7));
      for (let y = G.y; y < G.y + G.h; y++)
        for (let x = G.x; x < G.x + G.w; x++) {
          if (m.grid[y]?.[x] !== 0) continue;
          flat(s, 'garden', x + 0.5, y + 0.5, { crop: opts.ruined && r(x, y + 1) < 0.5 ? 'fallow' : crop, axis: G.w >= G.h ? 'x' : 'y' });
        }
    }
    // A wood pile against the house, a well or trough, hay.
    const extras = opts.ruined ? ['woodpile', 'rubble'] : ['woodpile', pick(['well', 'trough'], r(2, 2)), pick(['hay', 'cart', 'barrel'], r(3, 3))];
    const around = ringCells(cx, b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) / 2 + 0.6, Math.max(b.w, b.h) / 2 + 3.2, { keepScale: 0.9 });
    let i = 0;
    for (const kind of extras) {
      const c = around.find(c => !s.blocked.some(([x, y]) => Math.abs(x - c.x) <= 1 && Math.abs(y - c.y) <= 1) && free(cx, c.x, c.y));
      if (!c) continue;
      block(s, c.x, c.y, { type: kind === 'rubble' ? 'rubble' : 'yardprop', kind, v: Math.floor(r(9, i++) * 4) });
    }
    if (opts.ruined) debrisAround(s, b, 6);
    return commit(s);
  }

  /** Fallen stone and timber around a footprint (flats, plus a heap or two). */
  function debrisAround(s, b, n, opts = {}) {
    const cx = s.cx,
      kinds = opts.kinds || ['block', 'stones', 'block', 'drum', 'plank', 'stones'],
      w = b.w || 1,
      h = b.h || 1;
    let placed = 0;
    for (let i = 0; i < n * 4 && placed < n; i++) {
      const r1 = hash(Math.floor(b.x) * 7 + i, Math.floor(b.y) * 11, cx.seed + 401),
        r2 = hash(Math.floor(b.x) * 13, Math.floor(b.y) * 3 + i, cx.seed + 403),
        r3 = hash(i, Math.floor(b.x + b.y), cx.seed + 405);
      // A point just outside the footprint, falling away from it.
      const side = Math.floor(r1 * 4),
        t = r2,
        out = 0.4 + r3 * (opts.spread || 2.4);
      const x = side === 0 ? b.x + t * w : side === 1 ? b.x + w + out : side === 2 ? b.x + t * w : b.x - out,
        y = side === 0 ? b.y - out : side === 1 ? b.y + t * h : side === 2 ? b.y + h + out : b.y + t * h;
      if (flat(s, kinds[i % kinds.length], x, y, { rot: Math.floor(r3 * 8), tier: i % 3 === 2 ? 1 : 0, tone: opts.tone })) placed++;
    }
    // One or two rubble heaps against the walls.
    const heaps = opts.heaps ?? 2,
      ring = ringCells(cx, b.x + w / 2, b.y + h / 2, Math.max(w, h) / 2 + 0.4, Math.max(w, h) / 2 + 2, { keepScale: 0.9 });
    for (let k = 0, j = 0; k < heaps && j < ring.length; j++) {
      const c = ring[j];
      if (s.blocked.some(([x, y]) => Math.abs(x - c.x) <= 1 && Math.abs(y - c.y) <= 1)) continue;
      block(s, c.x, c.y, { type: 'rubble', v: Math.floor(hash(c.x, c.y, cx.seed + 409) * 4), tone: opts.tone });
      k++;
    }
    return placed;
  }
  function ruin(cx, b) {
    const s = site(cx, 'ruin', { x: b.x + b.w / 2, y: b.y + b.h / 2 }, { of: b.kind });
    const tone = cx.m.ubBiome === 'coast' && b.kind === 'shipwreck' ? 'timber' : null;
    debrisAround(s, b, b.kind === 'ruined_wall' || b.kind === 'palisade' ? 8 : 12, {
      kinds: tone ? ['plank', 'plank', 'rope', 'stones', 'plank', 'barrelflat'] : b.kind === 'broken_tower' ? ['block', 'block', 'stones', 'drum', 'block'] : undefined,
      tone,
      heaps: b.kind === 'ruined_wall' ? 1 : 2
    });
    return commit(s);
  }

  /**
   * Builds a door into its setting. Atlas doorways (Bellhollow) face +y or, mirrored,
   * +x; the flanks beside the door and the ground behind it block, outcrops of rock
   * (or wall stubs, a quarry face, a house's footprint) stand there; scree, cut
   * blocks or fallen stones lie in front. `stairs` are the Unburied stairwells.
   */
  function entrance(cx, o, style, log) {
    const m = cx.m,
      s = site(cx, 'entrance', o, { of: o.id, style }),
      stairs = style.startsWith('stairs'),
      facing = o.facing || 'y';
    const X = Math.floor(o.x),
      Y = Math.floor(o.y),
      r = (u, v) => hash(X * 5 + u, Y * 7 + v, cx.seed + 503);
    o.surround = style;
    // Cells relative to the door (du, dv in map x, y). Stairwells: local axes, the
    // opening along +facing. Atlas doorways: behind is up the screen (-x-y).
    const F = facing === 'y' ? [0, 1] : [1, 0],
      A = facing === 'y' ? [1, 0] : [0, 1],
      local = (u, v) => [A[0] * u + F[0] * v, A[1] * u + F[1] * v];
    const back = stairs
      ? [[-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]].map(([u, v]) => local(u, v))
      : style === 'house'
        ? [[-1, -1], [-1, 0], [0, -1]]
        : [[-1, -1], [-1, 0], [0, -1], [-2, -1], [-1, -2], [-2, 0], [0, -2], [-2, -2], [1, -1], [-1, 1]];
    const pieceFor = (du, dv) => {
      if (stairs) return { type: 'kerb', facing, style };
      if (style === 'house') return { type: 'footprint' };
      const flank = du + dv === 0,
        deep = du + dv <= -3;
      if (style === 'ruin') return flank || !deep ? { type: 'wallstub', facing: du < dv ? 'y' : 'x', v2: Math.floor(r(du, dv) * 4) } : { type: 'rubble', v: Math.floor(r(du, dv + 5) * 4) };
      if (style === 'quarry' && flank) return { type: 'cutblock', v: Math.floor(r(du, dv) * 4) };
      return { type: 'outcrop', style, v2: Math.floor(r(du, dv) * 6), big: deep || (du === -1 && dv === -1) };
    };
    for (const [du, dv] of back) {
      const x = X + du,
        y = Y + dv;
      // The door's own flanks may stand on the road's feathered edge.
      if (!free(cx, x, y, { road: du + dv >= -1 ? 0.05 : SPEC.roadKeep, keepScale: 0 })) continue;
      if (cx.keep.some(k => Math.hypot(k.x - (x + 0.5), k.y - (y + 0.5)) < 0.9 && !(Math.abs(k.x - o.x) < 0.01 && Math.abs(k.y - o.y) < 0.01))) continue;
      block(s, x, y, pieceFor(du, dv));
    }
    // The setting around: a wider ring of rock, walls or stones.
    const ringSpec = {
      hill: { n: 5, kinds: ['outcrop'], flats: ['scree', 'stones', 'scree'] },
      cliff: { n: 7, kinds: ['outcrop'], flats: ['scree', 'scree', 'stones'] },
      quarry: { n: 5, kinds: ['cutblock', 'outcrop', 'cutblock'], flats: ['chips', 'block', 'chips', 'chips'] },
      ruin: { n: 4, kinds: ['rubble', 'wallstub'], flats: ['block', 'stones', 'drum', 'block'] },
      house: { n: 0, kinds: [], flats: [] },
      'stairs:farm': { n: 2, kinds: ['rubble'], flats: ['plank', 'block', 'stones'] },
      'stairs:caravan': { n: 2, kinds: ['cart', 'rubble'], flats: ['plank', 'barrelflat', 'remains'] },
      'stairs:stones': { n: 5, kinds: ['standing'], flats: ['stones', 'scree'] },
      'stairs:redoubt': { n: 3, kinds: ['wallstub', 'rubble'], flats: ['block', 'block', 'stones'] },
      'stairs:tombs': { n: 4, kinds: ['tombstone', 'rubble', 'tombstone'], flats: ['block', 'stones'] },
      'stairs:columns': { n: 3, kinds: ['column', 'rubble'], flats: ['drum', 'block', 'drum'] },
      'stairs:drowned': { n: 2, kinds: ['wallstub', 'rubble'], flats: ['stones', 'plank'] },
      'stairs:wreck': { n: 3, kinds: ['ribs', 'rubble'], flats: ['plank', 'rope', 'plank'] }
    }[style] || { n: 2, kinds: ['rubble'], flats: ['stones'] };
    // Ring cells: behind and beside the door, never in front of it.
    const ring = [];
    for (let dv = -4; dv <= 4; dv++)
      for (let du = -4; du <= 4; du++) {
        const d = Math.hypot(du, dv);
        if (d < 1.9 || d > 4.3) continue;
        const front = stairs ? du * F[0] + dv * F[1] > 0 : du + dv > 0;
        if (front) continue;
        const x = X + du,
          y = Y + dv;
          if (free(cx, x, y) && !s.blocked.some(([bx, by]) => bx === x && by === y)) ring.push({ x, y, du, dv, k: r(du, dv + 20) + d * 0.22 });
      }
    ring.sort((a, b) => a.k - b.k);
    for (let i = 0, n = 0; i < ring.length && n < ringSpec.n; i++) {
      const c = ring[i];
      if (s.blocked.some(([bx, by]) => Math.abs(bx - c.x) + Math.abs(by - c.y) === 1) && ringSpec.kinds[n % ringSpec.kinds.length] !== 'outcrop' && n > 1) continue;
      const type = ringSpec.kinds[n % ringSpec.kinds.length];
      block(s, c.x, c.y, type === 'outcrop' ? { type, style, v2: Math.floor(r(c.du, c.dv + 9) * 6), big: false } : { type, facing: r(c.du, c.dv) < 0.5 ? 'x' : 'y', v: Math.floor(r(c.du, c.dv + 11) * 4), v2: Math.floor(r(c.du, c.dv + 13) * 4), tone: style.includes('drowned') ? 'wet' : null });
      n++;
    }
    // In front: scree, chips or fallen stones, never on the doorstep.
    const fd = stairs ? F : [Math.SQRT1_2, Math.SQRT1_2],
      fa = stairs ? A : [Math.SQRT1_2, -Math.SQRT1_2];
    for (let i = 0; i < ringSpec.flats.length * 2; i++) {
      const u = (r(i, 31) - 0.5) * 5,
        v = 0.8 + r(i, 33) * 2.4,
        x = X + 0.5 + fa[0] * u + fd[0] * v,
        y = Y + 0.5 + fa[1] * u + fd[1] * v;
      if (Math.abs(u) < 1 && v < 1.8) continue;
      flat(s, ringSpec.flats[i % ringSpec.flats.length], x, y, { rot: Math.floor(r(i, 35) * 8), tier: i % 2 });
    }
    // Worn flags on the doorstep (on the road's end, but never on water).
    const ax = X + 0.5 + 0.75,
      ay = Y + 0.5 + 0.75;
    if (!stairs && style !== 'house' && m.grid[Math.floor(ay)]?.[Math.floor(ax)] === 0 && m.ground?.[Math.floor(ay)]?.[Math.floor(ax)] !== 3)
      s.flats.push({ kind: 'apron', x: ax, y: ay, facing, seed: Math.floor(r(1, 1) * 1000), tier: 0 });
    const kept = commit(s);
    // A house drawn on its door stands in a yard of its own (abandoned: these are
    // the shuttered house and the House of the Unquiet).
    if (style === 'house') yard(cx, { x: X - 1, y: Y - 1, w: 2, h: 2, kind: 'house' }, { ruined: true, of: o.id });
    return kept;
  }

  /**
   * A door's road ends on its doorstep, not under the door: the end point is pulled
   * back towards the road by `pull` tiles (the round end of the road no longer
   * spreads behind the door).
   */
  function trimRoad(m, o, pull) {
    const a = approach(m, o);
    if (!a) return;
    const P = a.r.points,
      end = [o.x + a.vx * pull, o.y + a.vy * pull];
    if (a.i === P.length - 1) P[P.length - 1] = end;
    else P[0] = end;
  }
  /** The road past a road portal runs on towards the map edge. */
  function portalRoad(m, o, log) {
    const a = approach(m, o);
    if (!a) return (o.facing = 'y');
    // The gate stands across the road: its beam runs across the road's line.
    o.facing = Math.abs(a.vx) > Math.abs(a.vy) ? 'x' : 'y';
    const end = [Math.max(3.2, Math.min(m.w - 3.2, o.x - a.vx * 6)), Math.max(3.2, Math.min(m.h - 3.2, o.y - a.vy * 6))];
    if (Math.hypot(end[0] - o.x, end[1] - o.y) > 1.5) {
      layRoad(m, [[o.x, o.y], end], Math.min(3, a.r.width), { beyond: true });
      log.push('ran the road past ' + o.id + ' on to the map edge');
    }
  }
  /** A timber road gate over a road portal, with a milestone and a cairn on the verge. */
  function waygate(cx, o) {
    o.surround = 'waygate';
    const s = site(cx, 'waygate', o, { of: o.id });
    const ring = ringCells(cx, o.x, o.y, 1.6, 3.4);
    let placed = 0;
    for (const c of ring) {
      if (placed >= 2) break;
      if (cx.roadAt(c.x + 0.5, c.y + 0.5) > 2.2) continue;
      block(s, c.x, c.y, { type: placed ? 'cairn' : 'milestone', v: Math.floor(c.r * 4) });
      placed++;
    }
    return commit(s);
  }

  /** Cells near a chest for a setting's pieces, never on the road, never in front of the chest. */
  function campCells(cx, at, r1 = 3.4) {
    return ringCells(cx, at.x, at.y, 1.1, r1, { keepScale: 0.75 }).filter(c => !(Math.abs(c.x + 0.5 - at.x) < 0.6 && c.y + 0.5 > at.y));
  }
  /**
   * The reason a chest is where it is. Kinds: camp:<who>, ambush, stash, field,
   * quarry, market, ruin, remains, wreck.
   */
  function setting(cx, o, kind, log) {
    const m = cx.m,
      [what, who] = kind.split(':'),
      s = site(cx, what === 'camp' ? 'camp' : what, o, { of: o.id, style: who || null }),
      r = i => hash(Math.floor(o.x * 3) + i, Math.floor(o.y * 3), cx.seed + 601);
    const cells = campCells(cx, o),
      used = [],
      take = (type, extra = {}, spread = 1) => {
        const c = cells.find(c => !used.some(u => Math.abs(u.x - c.x) <= spread && Math.abs(u.y - c.y) <= spread));
        if (!c) return null;
        used.push(c);
        return block(s, c.x, c.y, { type, v: Math.floor(c.r * 4), ...extra });
      },
      flatNear = (k, d0, d1, i, extra) => {
        for (let t = 0; t < 8; t++) {
          const a = r(i * 10 + t) * Math.PI * 2,
            d = d0 + r(i * 10 + t + 5) * (d1 - d0);
          if (flat(s, k, o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * 0.9, { rot: Math.floor(r(i + t) * 8), ...extra })) return true;
        }
        return false;
      };
    const fire = (cold = false) => {
      // The fire is a free-standing piece (a light when lit); the ring of stones is its own.
      for (let t = 0; t < 10; t++) {
        const a = r(70 + t) * Math.PI * 2,
          d = 1.5 + r(80 + t) * 0.6,
          x = o.x + Math.cos(a) * d,
          y = o.y + Math.sin(a) * d;
        if (!flatFree(cx, x, y) || cx.roadAt(x, y) < 0.6 || m.objects.some(p => Math.hypot(p.x - x, p.y - y) < 1.2)) continue;
        if (cold) s.flats.push({ kind: 'ash', x, y, seed: Math.floor(r(90) * 1000), tier: 0 });
        else piece(s, { type: 'torch', lantern: 'camp', x, y });
        return { x, y };
      }
      return null;
    };
    if (what === 'camp') {
      const f = fire(who === 'charcoal' || who === 'ferry' ? false : r(1) < 0.12);
      if (who === 'beacon') {
        take('beacon', {}, 1);
        take('cairn');
        flatNear('ash', 1.5, 2.8, 1);
      } else {
        take(who === 'pilgrims' ? 'tent' : who === 'ferry' ? 'boat' : who === 'charcoal' ? 'kiln' : who === 'wreckers' ? 'tent' : 'tent', { style: who });
        if (who === 'hunters' || who === 'fishers') take('rack', { style: who });
        if (who === 'woodcutters') take('woodpile', { kind: 'woodpile' }) || take('yardprop', { kind: 'woodpile' });
        if (who === 'wreckers') take('ribs');
        take(r(3) < 0.5 ? 'crate' : 'sacks');
        if (f) {
          flat(s, 'bedroll', f.x + 1.1, f.y + 0.25, { rot: 1 });
          flat(s, 'log', f.x - 0.2, f.y - 1.05, { rot: 0 });
          if (who === 'pilgrims') flat(s, 'bedroll', f.x - 0.95, f.y + 0.6, { rot: 3 });
        }
      }
    } else if (what === 'ambush') {
      take('cart', { broken: true, facing: r(2) < 0.5 ? 'x' : 'y' }, 1);
      take('crate');
      flatNear('remains', 1.3, 2.6, 2, { tier: 0 });
      flatNear('remains', 1.6, 3, 3, { tier: 0, v: 1 });
      flatNear('arrows', 0.8, 2.2, 4, { tier: 1 });
      flatNear('plank', 1, 2.5, 5, { tier: 1 });
      flatNear('barrelflat', 1, 2.6, 6, { tier: 1 });
    } else if (what === 'stash') {
      // Supplies left at a dungeon door by those who went down.
      take('crate');
      take('sacks');
      take('barrel');
      fire(true);
      flatNear('bedroll', 1.2, 2.2, 7, { tier: 0 });
    } else if (what === 'field') {
      take('hay', { kind: 'hay' }) ;
      take('hay', { kind: 'hay' });
      take('cart', { facing: 'x' });
      for (let i = 0; i < 5; i++) flatNear('garden', 1.4, 3.2, 20 + i, { crop: 'stubble', axis: 'x' });
    } else if (what === 'quarry') {
      take('cutblock');
      take('cutblock');
      take('cart', { facing: 'y' });
      take('tent', { style: 'quarry' });
      for (let i = 0; i < 4; i++) flatNear('chips', 1, 3, 30 + i);
    } else if (what === 'market') {
      take('stall');
      take('stall');
      take('crate');
      flatNear('barrelflat', 1, 2.4, 8);
      flatNear('plank', 1, 2.6, 9);
    } else if (what === 'ruin') {
      // A chest in the corner of a fallen wall.
      take('wallstub', { facing: 'x', u: -1, v: 0, v2: 1 }, 0);
      take('wallstub', { facing: 'y', u: 1, v: 0, v2: 2 }, 0);
      take('rubble');
      for (let i = 0; i < 4; i++) flatNear(i % 2 ? 'block' : 'stones', 1, 2.8, 40 + i, { tier: i % 2 });
    } else if (what === 'remains') {
      // Someone who died here with their pack; the chest is what they carried.
      flatNear('remains', 0.9, 1.6, 10, { tier: 0 });
      flatNear('arrows', 0.8, 2, 11, { tier: 1 });
      take(m.ubBiome === 'coast' ? 'ribs' : 'rubble');
      flatNear(m.ubBiome === 'coast' ? 'plank' : 'stones', 1, 2.4, 12, { tier: 1 });
      flatNear('plank', 1, 2.4, 13, { tier: 1 });
    } else if (what === 'wreck') {
      take('ribs');
      take('ribs');
      take('crate');
      flatNear('plank', 1, 2.6, 14);
      flatNear('rope', 1, 2.6, 15);
      flatNear('barrelflat', 1, 2.6, 16);
    }
    o.setting = kind;
    return commit(s);
  }

  /** A small walled plot around a group of sarcophagi (they block; slabs and a wall). */
  function burial(cx, group) {
    const m = cx.m,
      xs = group.map(t => t.x),
      ys = group.map(t => t.y),
      box = { x: Math.floor(Math.min(...xs)) - 1, y: Math.floor(Math.min(...ys)) - 1, w: Math.ceil(Math.max(...xs) - Math.min(...xs)) + 3, h: Math.ceil(Math.max(...ys) - Math.min(...ys)) + 3 },
      s = site(cx, 'burial', { x: box.x + box.w / 2, y: box.y + box.h / 2 });
    for (const t of group) {
      t.site = 'burial';
      const x = Math.floor(t.x),
        y = Math.floor(t.y);
      if (m.grid[y][x] === 0 && cx.roadAt(t.x, t.y) > 0.4) {
        if (block(s, x, y, { type: 'gravefoot' })) s.props.pop();
      }
      flat(s, 'mound', t.x, t.y + 0.9, { tier: 0 });
    }
    // Broken wall lengths at the corners of the plot.
    for (const [x, y, axis] of [[box.x, box.y, 'x'], [box.x + box.w, box.y, 'y'], [box.x, box.y + box.h, 'y']])
      if (free(cx, x, y)) block(s, x, y, { type: 'wallstub', facing: axis, u: 0, v: 0, v2: Math.floor(hash(x, y, cx.seed) * 4) });
    debrisAround(s, box, 3, { kinds: ['block', 'stones'], heaps: 0 });
    return commit(s);
  }

  // ------------------------------------------------------------------ build
  /** Builds the coherence layer of one map. Idempotent; returns m.coherence. */
  C.buildWorldCoherence = function (m) {
    if (!m || m.coherence) return m?.coherence;
    if (!(m.id === 'village' || m.ubBiome)) return null;
    const log = [];
    if (m.id === 'village') fixVillageRoads(m, log);
    // Doors: which way each faces, its road swung round to the front and ended on
    // the doorstep; road portals: their road runs on to the edge.
    const doors = m.objects.filter(o => o.type === 'exit'),
      styleOf = o => (m.id === 'village' ? SPEC.entrances.village[o.id] : SPEC.entrances.stairs[o.to] ? 'stairs:' + SPEC.entrances.stairs[o.to] : null);
    for (const o of doors) {
      const style = styleOf(o);
      if (!style) continue;
      const stairs = style.startsWith('stairs');
      faceDoor(m, o, log, !stairs);
      trimRoad(m, o, stairs ? 1.05 : style === 'house' ? 0.9 : 1.1);
    }
    for (const o of doors) if (/^ub-road-/.test(o.id)) portalRoad(m, o, log);
    refresh(m);
    moveSigns(m, log);
    const cx = context(m);
    const plots = looseProps(cx, log);
    for (const o of doors) {
      const style = styleOf(o);
      if (style) entrance(cx, o, style, log);
    }
    for (const o of doors) if (/^ub-road-/.test(o.id)) waygate(cx, o);
    // A road that was swung round, trimmed or joined leaves its old line: repaint the ground.
    const resurfaced = resurface(m, { x0: 0, y0: 0, x1: m.w, y1: m.h });
    // Chests.
    const caches = SPEC.caches[m.ubBiome] || [];
    for (const o of m.objects) {
      if (o.type !== 'chest') continue;
      let kind = SPEC.chests[o.id];
      const j = /-cache-(\d)$/.exec(o.id);
      if (!kind && j) kind = caches[+j[1]];
      // A stash only where a door is near; otherwise a camp.
      if (kind === 'stash' && !m.objects.some(e => e.type === 'exit' && !/^ub-road-/.test(e.id) && Math.hypot(e.x - o.x, e.y - o.y) < 4)) kind = 'camp:hunters';
      if (kind) setting(cx, o, kind, log);
    }
    // Loose crates and torches by a site belong to it (camp supplies, an entrance's lamp).
    for (const p of m.props)
      if ((p.type === 'crate' || p.type === 'torch') && !p.site && !p.graveyard && !p.roadside && !(m.town && inRect(m.town, p.x, p.y, 1))) {
        const owner = cx.sites.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 5.5);
        if (owner) p.site = owner.kind;
      }
    // Farmhouses get yards, ruins their debris.
    for (const b of m.props.filter(p => p.type === 'building')) {
      if (m.town && inRect(m.town, b.x + b.w / 2, b.y + b.h / 2, 0)) continue;
      // v0.25: a house somebody lives in (Cairnwatch) keeps its fences whole.
      const ruined = b.lived ? false : !!m.ubBiome || (m.landmarks || []).some(l => /ruin/i.test(l.name) && Math.hypot(l.x - b.x - b.w / 2, l.y - b.y - b.h / 2) < 6);
      yard(cx, b, { ruined, of: b.kind });
    }
    for (const b of m.props.filter(p => p.type === 'ub_structure' && /ruin|tower|wreck|wall|house/.test(p.kind))) ruin(cx, b);
    for (const g of plots) burial(cx, g);
    // The Unburied City's dead: a walled burial yard by the catacombs, not a lattice.
    if (m.ubBiome === 'city') cityYard(cx, log);

    // Vegetation keeps its trees out of every site and grows only dull cover there.
    m.vegetationZones = [
      ...(m.vegetationZones || []),
      ...cx.sites.filter(q => q.kind !== 'waygate').map(q => ({ x: q.x0 - 1, y: q.y0 - 1, w: q.x1 - q.x0 + 3, h: q.y1 - q.y0 + 3, cover: ['tuft', 'moss', 'pebbles', 'grass'], pad: 1, coherence: q.kind }))
    ];
    m.vegetationKeep = [...(m.vegetationKeep || []), ...m.props.filter(p => p.site && !p.blocks).map(p => ({ x: p.x, y: p.y, r: 1.1 }))];
    cx.flats.sort((a, b) => a.x + a.y - (b.x + b.y));
    const buckets = new Map();
    for (const f of cx.flats) {
      const k = Math.floor(f.y / 8) * 4096 + Math.floor(f.x / 8);
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(f);
    }
    const cells = new Set();
    for (const p of m.props) if (p.site && p.blocks) cells.add(Math.floor(p.x) + ',' + Math.floor(p.y));
    const counts = {};
    for (const q of cx.sites) counts[q.kind] = (counts[q.kind] || 0) + 1;
    m.coherence = {
      revision: SPEC.revision,
      sites: cx.sites,
      flats: cx.flats,
      buckets,
      cells,
      counts,
      reverted: cx.sites.filter(q => q.reverted).length,
      resurfaced,
      log
    };
    return m.coherence;
  };

  /** The City's burial yard: rows of sarcophagi inside a broken wall near the catacombs. */
  function cityYard(cx, log) {
    const m = cx.m,
      door = m.objects.find(o => o.to === 'ub_catacombs');
    if (!door) return;
    // Look for a 7×5 block of free cells near the door, off the road.
    let best = null;
    for (let y = 8; y < 40; y++)
      for (let x = 8; x < 44; x++) {
        let ok = true;
        for (let j = 0; j < 6 && ok; j++) for (let i = 0; i < 8 && ok; i++) if (!free(cx, x + i, y + j, { keepScale: 0.9 })) ok = false;
        if (!ok) continue;
        const d = Math.hypot(x + 4 - door.x, y + 3 - door.y);
        if (d > 4 && (!best || d < best.d)) best = { x, y, d };
      }
    if (!best) return;
    const s = site(cx, 'burial', { x: best.x + 4, y: best.y + 3 }, { of: 'ub_catacombs', style: 'city' });
    for (let i = 0; i < 8; i++)
      for (const j of [0, 5])
        if (hash(best.x + i, best.y + j, cx.seed + 701) > 0.22) block(s, best.x + i, best.y + j, { type: 'wallstub', facing: 'x', u: i, v: j, v2: Math.floor(hash(i, j, 3) * 4) });
    for (let j = 1; j < 5; j++)
      for (const i of [0, 7])
        if (hash(best.x + i, best.y + j, cx.seed + 703) > 0.3) block(s, best.x + i, best.y + j, { type: 'wallstub', facing: 'y', u: i, v: j, v2: Math.floor(hash(i, j, 5) * 4) });
    for (const j of [2])
      for (let i = 2; i <= 5; i += 1)
        if (hash(i, j, cx.seed + 707) > 0.25) {
          block(s, best.x + i, best.y + j, { type: 'tomb' });
          flat(s, 'mound', best.x + i + 0.5, best.y + j + 1.4, { tier: 0 });
        }
    debrisAround(s, { x: best.x, y: best.y, w: 8, h: 6 }, 4, { kinds: ['block', 'stones', 'drum'], heaps: 0 });
    log.push('built the City burial yard at ' + best.x + ',' + best.y);
    commit(s);
  }

  for (const m of Object.values(C.MAPS)) if (m.id === 'village' || m.ubBiome) C.buildWorldCoherence(m);
})();
