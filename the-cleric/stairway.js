'use strict';
// v0.24 stairway pass: one procedural stone stairway for every exit that is a stair
// (dungeon returns and descents, side stairs, the inn's stair to the pilgrim's room
// and back, the forest descent and the Unburied stairwells outside). Replaces the
// painted atlas stairs (indoor-exits-v18.png's stone and timber stairs,
// inn-stairs-up-v18.png), the loose steps of art.js and the pit of
// world-coherence-art.js.
//
//  - `specFor(g, e)` says whether an exit is a stair and which: up or down (from the
//    route role or the label), the run (it goes back along -x or -y, beside the
//    nearest wall when there is one), the stone (dungeon style, the inn, the forest
//    or the Unburied site), arch, lamps, the light beyond the top, locked.
//  - `geometry(spec)` is the stair as data, in local tiles (a across, b back along
//    the run, z up in px) for the run along -y; the run along -x is its mirror. The
//    painter paints these parts; the tests check them (direction, bounds, hit box).
//  - `hit(spec)` and `labelHeight(spec)` come from the same geometry, so the click
//    area and the plate follow the picture.
//  - the painter (browser only) paints each spec once, at twice the size, onto a
//    cached canvas; only the dungeon lamps' flames are animated, by dungeon-art.js.
//
// The isometric camera looks down at about 30°, so a real stair going down away
// from it would show one tread and a hole. The descent is drawn with a shallower
// drop per step, the stepped line along the lit inner wall, darkness that deepens
// step by step, the left wall's shadow across the treads and a dark arch at the
// foot; up stairs rise to an arched doorway with the light of where they lead.
(() => {
  const C = (globalThis.Cleric = globalThis.Cleric || {});
  if (!C.PropMaterials && typeof require === 'function') require('./prop-materials.js');
  const M = C.PropMaterials;

  // ------------------------------------------------------------------ data
  const DIM = { hw: 0.46, t: 0.17, b0: -0.86, b1: 0.78 },
    UP = { n: 7, rise: 7, wall: 12, block: 0.3, door: 28, head: 10 },
    DOWN = { n: 8, drop: 2.3, wall: 8, near: 5, head: 15 };
  /** Base stone per setting (sRGB), a little lighter than the floor around it. */
  const STONE = {
    crypt: [92, 86, 75],
    catacomb: [88, 82, 70],
    cistern: [76, 83, 78],
    cavern: [67, 77, 75],
    monastery: [109, 100, 85],
    sanctum: [97, 83, 76],
    fort: [97, 94, 85],
    mine: [92, 82, 66],
    mill: [94, 85, 73],
    inn: [119, 104, 82],
    forest: [82, 83, 70],
    'stairs:farm': [88, 82, 68],
    'stairs:caravan': [85, 78, 66],
    'stairs:stones': [78, 78, 71],
    'stairs:redoubt': [92, 92, 85],
    'stairs:tombs': [92, 85, 75],
    'stairs:columns': [99, 92, 80],
    'stairs:drowned': [71, 75, 63],
    'stairs:wreck': [82, 78, 71]
  };
  const OUTDOOR = {
    'stairs:farm': { arch: false, wood: true, moss: 0.5 },
    'stairs:caravan': { arch: false, wood: true, moss: 0.3 },
    'stairs:stones': { arch: false, moss: 0.8 },
    'stairs:redoubt': { arch: true, moss: 0.35 },
    'stairs:tombs': { arch: true, moss: 0.5 },
    'stairs:columns': { arch: true, moss: 0.4 },
    'stairs:drowned': { arch: false, moss: 1 },
    'stairs:wreck': { arch: false, wood: true, moss: 0.4 }
  };
  const MOSS = { cistern: 0.55, cavern: 0.55, forest: 1, crypt: 0.2, catacomb: 0.15, mine: 0.1, monastery: 0.12, fort: 0.2, mill: 0.15, sanctum: 0.05, inn: 0 };

  const hash = (x, y, s = 0) => {
    let h = Math.imul((x * 73856093) ^ (y * 19349663) ^ (s * 83492791), 0x9e3779b1);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  };

  /** True when the exit leads up (back towards the surface or a floor above). */
  function leadsUp(g, e) {
    if (g.area === 'inn') return e.to === 'pilgrim_room';
    if (g.area === 'pilgrim_room') return false;
    if (/^(descend|side stair)/i.test(e.label || '')) return false;
    if (e.routeRole === 'forward' || e.routeRole === 'side') return false;
    if (e.surround?.startsWith('stairs:')) return false;
    return true;
  }
  /** Open cells from the exit along a direction (up to 6). */
  function openRun(m, x, y, dx, dy) {
    const cx = Math.floor(x),
      cy = Math.floor(y);
    let i = 1;
    while (i < 6 && m?.grid?.[cy + dy * i]?.[cx + dx * i] === 0) i++;
    return i;
  }
  /**
   * The run: 'y' goes back along -y, 'x' along -x. Beside the nearest wall the stair
   * runs along it; in the open a hash picks. A surround's facing wins.
   */
  function runFor(g, e) {
    if (e.stairRun === 'x' || e.stairRun === 'y') return e.stairRun;
    if (e.surround?.startsWith('stairs:')) return e.facing === 'x' ? 'x' : 'y';
    const m = g.map;
    if (!m?.grid) return 'y';
    const wx = Math.min(openRun(m, e.x, e.y, -1, 0), openRun(m, e.x, e.y, 1, 0)),
      wy = Math.min(openRun(m, e.x, e.y, 0, -1), openRun(m, e.x, e.y, 0, 1));
    let run = wx < wy ? 'y' : wy < wx ? 'x' : hash(Math.floor(e.x), Math.floor(e.y), 5) < 0.5 ? 'x' : 'y';
    // The back of the stair needs open floor behind it.
    if (run === 'y' && openRun(m, e.x, e.y, 0, -1) < 2 && openRun(m, e.x, e.y, -1, 0) >= 2) run = 'x';
    else if (run === 'x' && openRun(m, e.x, e.y, -1, 0) < 2 && openRun(m, e.x, e.y, 0, -1) >= 2) run = 'y';
    return run;
  }
  const OUTSIDE = /^(village|forest|ub_(border|forest|pass|city|marsh|coast))$/;

  /**
   * The stair an exit is drawn as, or null when it is not a stair (Bellhollow's
   * doorways, road gates, the inn's street door and the forest's way out).
   */
  function specFor(g, e) {
    if (!e || e.type !== 'exit' || !g) return null;
    const m = g.map || {},
      area = g.area;
    let place, mat, arch = false, wood = false, moss;
    if (e.surround?.startsWith('stairs:')) {
      place = 'outdoor';
      mat = STONE[e.surround] ? e.surround : 'stairs:redoubt';
      ({ arch, wood = false, moss } = OUTDOOR[mat]);
    } else if (e.surround || area === 'village' || m.ubBiome) return null;
    else if (area === 'inn') {
      if (e.to !== 'pilgrim_room') return null;
      place = 'inn';
      mat = 'inn';
    } else if (area === 'pilgrim_room') {
      place = 'inn';
      mat = 'inn';
    } else if (area === 'forest' || m.theme === 'forest') {
      if (area === 'forest' && e.to === 'village') return null;
      place = area === 'forest' ? 'outdoor' : 'dungeon';
      mat = 'forest';
    } else {
      place = 'dungeon';
      mat = m.theme === 'cavern' ? 'cavern' : C.dungeonStyle?.(m) || C.dungeonStyle?.(area) || 'crypt';
      if (!STONE[mat]) mat = 'crypt';
    }
    const carved = mat === 'cavern',
      dir = leadsUp(g, e) ? 'up' : 'down',
      locked = !!(e.requires && !g.flags?.[e.requires]),
      glow = carved || dir !== 'up' ? 'dark' : area === 'pilgrim_room' || e.to === 'inn' || e.to === 'pilgrim_room' ? 'warm' : OUTSIDE.test(e.to || '') ? 'day' : 'dark',
      run = runFor(g, e),
      // The dungeon painter also uses this flag to dispatch the stair.
      // Carved geometry supplies an empty lamp list.
      lamps = place === 'dungeon';
    if (moss === undefined) moss = MOSS[mat] ?? 0.2;
    const key = [dir, run, mat, locked ? 1 : 0, arch ? 1 : 0, wood ? 1 : 0, lamps && !carved ? 1 : 0, glow].join(':');
    return { dir, run, place, mat, arch, wood, moss, lamps, locked, glow, key };
  }

  // ------------------------------------------------------------------ geometry
  /** Isometric projection of local (a, b, z) for the run along -y. */
  const P = (a, b, z = 0) => [(a + b) * 32, (a - b) * 16 - z];
  const quad = (a0, b0, a1, b1, z) => [[a0, b0, z], [a1, b0, z], [a1, b1, z], [a0, b1, z]];
  const geoCache = new Map();

  function carvedParts(spec) {
    const up = spec.dir === 'up', count = 7, mouth = 0.53, foot = -0.85,
      rise = up ? 4 : -1.65,
      landing = up ? count * rise : count * rise - 2,
      crown = up ? 67 : 41,
      parts = [{ kind: 'shadow' }];
    const rock = (light, pts, roots = false) => parts.push({ kind: 'rock', light, pts, roots });
    const left = [-0.46, mouth, landing], right = [0.46, mouth, landing],
      west = [-0.43, mouth, crown - 18], east = [0.39, mouth, crown - 17],
      peak = [-0.10, mouth + 0.04, crown - 7], lip = [0.18, mouth, crown - 10];
    // The cleft starts where the flight meets the live wall. Its irregular
    // shoulders lap onto the neighbouring wall faces and spill into the floor.
    rock(0.94, [[-1.10, mouth - 0.10, 0], [-0.98, mouth + 0.08, crown - 18],
      [-0.62, mouth + 0.16, crown - 3], west, left, [-0.62, mouth - 0.24, 0]]);
    rock(0.69, [[0.56, mouth - 0.13, 0], right, east, [0.68, mouth + 0.14, crown - 3],
      [0.98, mouth + 0.21, crown - 25], [1.12, mouth - 0.04, 0]]);
    rock(0.72, [west, [-0.62, mouth + 0.16, crown - 3], [-0.22, mouth + 0.23, crown + 3],
      [0.42, mouth + 0.13, crown + 2], [0.68, mouth + 0.14, crown - 3],
      east, lip, peak], true);
    parts.push({ kind: 'cleft', pts: [left, west, peak, lip, east, right] });
    if (!up) parts.push({ kind: 'cleft', pts: [[-0.44, foot, 0], left, right, [0.42, foot, 0]] });
    for (let i = count - 1; i >= 0; i--) {
      const step = (mouth - foot) / count, f = foot + i * step, k = f + step,
        z = (i + 1) * rise, l = -0.44 + (i % 3) * 0.014, r = 0.45 - (i % 2) * 0.019,
        depth = (i + 1) / count * (up ? 0.53 : 0.85);
      if (up) parts.push({ kind: 'riser', i, depth, pts: [[l, f, z - rise], [r, f, z - rise], [r, f, z], [l, f, z]] });
      parts.push({ kind: 'tread', i, z, depth, pts: quad(l, f, r, k, z) });
    }
    rock(0.85, [[-0.76, foot + 0.25, 0], [-0.45, foot + 0.08, 0], left, west,
      [-0.62, mouth - 0.14, crown - 32], [-0.66, -0.23, up ? 15 : 3]]);
    rock(0.65, [[0.42, foot, 0], [0.74, foot + 0.19, 0], [0.81, -0.20, up ? 13 : 3],
      [0.82, mouth - 0.09, crown - 22], east, right]);
    parts.push({ kind: 'grille', locked: true,
      pts: [[-0.35, mouth, landing], [0.35, mouth, landing],
        [0.35, mouth, landing + 21], [-0.35, mouth, landing + 21]] });
    return parts;
  }

  function measureGeometry(parts, lamps) {
    const xs = [], ys = [];
    for (const p of parts) {
      if (p.kind === 'shadow' || !p.pts) continue;
      for (const q of p.pts) {
        const [x, y] = P(...q);
        xs.push(x);
        ys.push(y);
      }
    }
    for (const [a, b, z] of lamps) {
      const [x, y] = P(a, b, z + 6);
      xs.push(x);
      ys.push(y);
    }
    return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
  }

  /**
   * The stair's parts in draw order (back to front). Every part has `pts` in local
   * (a, b, z) and a `kind`; treads carry their step `i` and height `z`. Faces carry
   * a light (top 1, front 0.8, side 0.64) and a `depth` 0..1 into the ground.
   * Shared by every spec with the same shape: nothing spec-only (stone, light
   * beyond the door, locked) is baked in.
   */
  function geometry(spec) {
    const gk = spec.mat === 'cavern' ? 'cavern:' + spec.dir :
      spec.dir + ':' + (spec.arch ? 1 : 0) + ':' + (spec.wood ? 1 : 0) + ':' + (spec.lamps ? 1 : 0);
    if (geoCache.has(gk)) return geoCache.get(gk);
    if (spec.mat === 'cavern') {
      const parts = carvedParts(spec), lamps = [];
      const out = { parts, lamps, bounds: measureGeometry(parts, lamps), dims: { ...DIM, up: UP, down: DOWN } };
      geoCache.set(gk, out);
      return out;
    }
    const { hw, t, b0, b1 } = DIM,
      parts = [],
      add = p => parts.push(p);
    const wallFace = (role, pts, light, extra = {}) => add({ kind: 'face', role, pts, light, depth: 0, ...extra });
    // A box: back faces are hidden, so its top, its front (-b) and its +a side.
    const box = (role, a0, bb0, a1, bb1, z0, z1, extra = {}) => {
      wallFace(role + '-front', [[a0, bb0, z0], [a1, bb0, z0], [a1, bb0, z1], [a0, bb0, z1]], 0.8, { axis: 'a', ...extra });
      wallFace(role + '-side', [[a1, bb0, z0], [a1, bb1, z0], [a1, bb1, z1], [a1, bb0, z1]], 0.64, { axis: 'b', ...extra });
      wallFace(role + '-top', quad(a0, bb0, a1, bb1, z1), 1.08, { cap: true, ...extra });
    };
    add({ kind: 'shadow', pts: quad(-hw - t - 0.2, b0 - 0.15, hw + t + 0.25, b1 + t + 0.35, 0) });
    if (spec.dir === 'down') {
      const n = DOWN.n,
        s = (b1 - b0) / n,
        depth = n * DOWN.drop + 10;
      // The kerb round the opening: worn flags at ground level.
      add({ kind: 'apron', pts: quad(-hw - t - 0.1, b0 - 0.12, hw + t + 0.1, b1 + t + 0.08, 0) });
      // The far wall of the shaft, with the dark arch at its foot.
      add({ kind: 'face', inside: true, role: 'pit-back', pts: [[-hw, b1, 0], [hw, b1, 0], [hw, b1, -depth], [-hw, b1, -depth]], light: 0.7, depth: 1, axis: 'a' });
      add({ kind: 'doorway', inside: true, role: 'foot', a: 0, b: b1, w: 0.62, z0: -depth, z1: -depth + 25, glow: 'dark' });
      // The lit inner wall on the left, showing the stepped line of the flight.
      const stepped = [[-hw, b0, 0], [-hw, b1, 0], [-hw, b1, -depth]];
      for (let i = n - 1; i >= 0; i--) stepped.push([-hw, b0 + (i + 1) * s, -(i + 1) * DOWN.drop], [-hw, b0 + i * s, -(i + 1) * DOWN.drop]);
      add({ kind: 'face', inside: true, role: 'pit-left', pts: stepped, light: 0.86, depth: 0.5, axis: 'b' });
      for (let i = n - 1; i >= 0; i--) {
        const z = -(i + 1) * DOWN.drop,
          f = b0 + i * s,
          k = b0 + (i + 1) * s;
        // The stringer: the stepped line where the flight meets the left wall.
        add({ kind: 'stringer', inside: true, i, pts: [[-hw, f, z], [-hw, k, z], [-hw, k, z - DOWN.drop], [-hw, f, z - DOWN.drop]] });
        add({ kind: 'tread', inside: true, i, z, pts: quad(-hw, f, hw, k, z), depth: (i + 1) / n });
      }
      add({ kind: 'fall', inside: true, pts: [[-hw, b0, 0], [-hw, b1, -depth], [-hw + 0.42, b1, -depth], [-hw + 0.16, b0, 0]] });
      add({ kind: 'dark', inside: true, from: P(0, b0, 0), to: P(0, b1, -depth), pts: quad(-hw, b0, hw, b1, 0), clip: [stepped, [[-hw, b1, 0], [hw, b1, 0], [hw, b1, -depth], [-hw, b1, -depth]]] });
      // The parapets: the far one and the head wall first, the near (+a) one last.
      box('head', -hw - t, b1, hw + t, b1 + t, 0, DOWN.head, { lintel: true });
      box('left', -hw - t, b0, -hw, b1, 0, DOWN.wall);
      add({ kind: 'face', role: 'left-inner', pts: [[-hw, b0, 0], [-hw, b1, 0], [-hw, b1, DOWN.wall], [-hw, b0, DOWN.wall]], light: 0.9, depth: 0, axis: 'b' });
      if (spec.arch) {
        box('pier-l', -hw - t, b1 - 0.02, -hw + 0.02, b1 + t, DOWN.head, 46);
        box('pier-r', hw - 0.02, b1 - 0.02, hw + t, b1 + t, DOWN.head, 46);
        add({ kind: 'arch', a0: -hw - t / 2, a1: hw + t / 2, b: b1 + t / 2, z: 46, rise: 20 });
      }
      if (spec.wood) add({ kind: 'hatch', b: b1 + t, z: DOWN.head });
      box('right', hw, b0, hw + t, b1 + t, 0, DOWN.near);
      add({ kind: 'grille', locked: true, pts: [[-hw, b0, 0], [hw, b0, 0], [hw, b0, 24], [-hw, b0, 24]] });
    } else {
      const n = UP.n,
        top = n * UP.rise,
        bl = b1 - 0.24,
        s = (bl - b0) / n,
        bk = b1 + UP.block,
        zt = top + UP.door + UP.head;
      // The gatehouse block behind the landing, with the arched doorway the stair
      // climbs to; only its front above the landing and its +a side show.
      wallFace('block-front', [[-hw - t, b1, top], [hw + t, b1, top], [hw + t, b1, zt], [-hw - t, b1, zt]], 0.8, { axis: 'a' });
      add({ kind: 'doorway', role: 'head', a: 0, b: b1, w: 0.66, z0: top, z1: top + UP.door });
      add({ kind: 'lintel', a0: -0.4, a1: 0.4, b: b1, z: top + UP.door + 2 });
      wallFace('block-side', [[hw + t, b1, 0], [hw + t, bk, 0], [hw + t, bk, zt], [hw + t, b1, zt]], 0.64, { axis: 'b' });
      wallFace('block-top', quad(-hw - t, b1, hw + t, bk, zt), 1.08, { cap: true });
      // The left wall rises with the flight; its inner face shows above the treads.
      const lt = b => UP.wall + ((b - b0) / (bl - b0)) * top;
      add({ kind: 'face', role: 'left-inner', pts: [[-hw, b0, 0], [-hw, b1, 0], [-hw, b1, lt(bl)], [-hw, bl, lt(bl)], [-hw, b0, lt(b0)]], light: 0.82, depth: 0, axis: 'b' });
      wallFace('left-top', [[-hw - t, b0, lt(b0)], [-hw, b0, lt(b0)], [-hw, bl, lt(bl)], [-hw, b1, lt(bl)], [-hw - t, b1, lt(bl)], [-hw - t, bl, lt(bl)]], 1.08, { cap: true });
      wallFace('left-front', [[-hw - t, b0, 0], [-hw, b0, 0], [-hw, b0, lt(b0)], [-hw - t, b0, lt(b0)]], 0.8, { axis: 'a' });
      // The landing, then the steps from the top down to the first.
      add({ kind: 'tread', i: n, z: top, pts: quad(-hw, bl, hw, b1, top), depth: 0, landing: true });
      for (let i = n - 1; i >= 0; i--) {
        const z = (i + 1) * UP.rise,
          f = b0 + i * s,
          k = b0 + (i + 1) * s;
        add({ kind: 'riser', i, pts: [[-hw, f, z - UP.rise], [hw, f, z - UP.rise], [hw, f, z], [-hw, f, z]], depth: 0 });
        add({ kind: 'tread', i, z, pts: quad(-hw, f, hw, k, z), depth: 0 });
      }
      // The near wall: a sloping face of coursed stone, its coping and its end.
      add({ kind: 'face', role: 'right-side', pts: [[hw + t, b0, 0], [hw + t, b1, 0], [hw + t, b1, lt(bl)], [hw + t, bl, lt(bl)], [hw + t, b0, lt(b0)]], light: 0.64, depth: 0, axis: 'b' });
      wallFace('right-top', [[hw, b0, lt(b0)], [hw + t, b0, lt(b0)], [hw + t, bl, lt(bl)], [hw + t, b1, lt(bl)], [hw, b1, lt(bl)], [hw, bl, lt(bl)]], 1.08, { cap: true });
      wallFace('right-front', [[hw, b0, 0], [hw + t, b0, 0], [hw + t, b0, lt(b0)], [hw, b0, lt(b0)]], 0.8, { axis: 'a' });
      add({ kind: 'grille', locked: true, pts: [[-0.33, b1, top], [0.33, b1, top], [0.33, b1, top + UP.door - 6], [-0.33, b1, top + UP.door - 6]] });
    }
    // Newel posts at the mouth, with iron lanterns on a dungeon floor.
    const zw = spec.dir === 'down' ? DOWN.near + 3 : UP.wall,
      lamps = [];
    for (const a of [-hw - t / 2, hw + t / 2]) {
      box('newel', a - t / 2 - 0.03, b0 - 0.06, a + t / 2 + 0.03, b0 + t, 0, zw + 9);
      wallFace('newel-cap', quad(a - t / 2 - 0.06, b0 - 0.09, a + t / 2 + 0.06, b0 + t + 0.03, zw + 12), 1.12, { cap: true });
      if (spec.lamps) {
        add({ kind: 'lantern', a, b: b0 + t / 2 - 0.03, z: zw + 12 });
        lamps.push([a, b0 + t / 2 - 0.03, zw + 23]);
      }
    }
    // Screen bounds (run along -y) and the box a click must land in.
    const bounds = measureGeometry(parts, spec.arch ? [...lamps, [0, b1 + t / 2, 46 + 18]] : lamps);
    const out = { parts, lamps, bounds, dims: { ...DIM, up: UP, down: DOWN } };
    geoCache.set(gk, out);
    return out;
  }

  /** Screen bounds relative to the exit's anchor, mirrored for the run along -x. */
  function bounds(spec) {
    const b = geometry(spec).bounds;
    return spec.run === 'x' ? { l: -b.r, r: -b.l, t: b.t, b: b.b } : { ...b };
  }
  /**
   * The click box relative to the anchor: centre x, half-width, the height above the
   * anchor and the depth below it. It covers the stair's body, a little inside its
   * outline, and leaves the lamps' tips and the shadow out.
   */
  function hit(spec) {
    const b = bounds(spec);
    return { cx: Math.round((b.l + b.r) / 2), w: Math.round((b.r - b.l) / 2 - 4), top: Math.round(-b.t - 4), bottom: Math.round(b.b - 2) };
  }
  /** How high above the anchor the plate sits: just over the stair's top. */
  const labelHeight = spec => Math.round(-bounds(spec).t + 10);
  /** World positions of the lanterns (for the light pools), mirrored for -x. */
  function lampsAt(spec, e) {
    return geometry(spec).lamps.map(([a, b, z]) => (spec.run === 'x' ? { x: e.x - b, y: e.y + a, z } : { x: e.x + a, y: e.y - b, z }));
  }
  /** Stairs say which way they go; a door, a gate or a road needs no arrow. */
  const arrow = (g, e) => {
    const s = specFor(g, e);
    return s ? (s.dir === 'up' ? '↑ ' : '↓ ') : '';
  };

  C.Stairway = { DIM, UP, DOWN, STONE, OUTDOOR, specFor, geometry, bounds, hit, labelHeight, lampsAt, arrow, project: P, leadsUp, runFor, revision: 1 };

  // ------------------------------------------------------------------ painter
  if (typeof document === 'undefined') return;
  const SCALE = 2,
    cache = new Map();
  C.Stairway.cache = cache;

  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  const tint = (rgb, k, d = 0, a = 1) => `rgba(${clamp(rgb[0] * k + d)},${clamp(rgb[1] * k + d)},${clamp(rgb[2] * k + d)},${a})`;
  function rng(seed) {
    let s = seed | 0 || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      return ((s >>> 8) & 0xffffff) / 0x1000000;
    };
  }
  function path(k, pts) {
    k.beginPath();
    pts.forEach((q, i) => {
      const [x, y] = P(...q);
      i ? k.lineTo(x, y) : k.moveTo(x, y);
    });
    k.closePath();
  }
  function line(k, a, b, style, w) {
    k.strokeStyle = style;
    k.lineWidth = w;
    k.beginPath();
    k.moveTo(...a);
    k.lineTo(...b);
    k.stroke();
  }
  /** Speckle inside the current clip: light and dark grains, a few pits. */
  function grain(k, pts, rand, n, light, dark) {
    const sp = pts.map(q => P(...q)),
      xs = sp.map(p => p[0]),
      ys = sp.map(p => p[1]),
      x0 = Math.min(...xs),
      y0 = Math.min(...ys),
      w = Math.max(...xs) - x0,
      h = Math.max(...ys) - y0;
    for (let i = 0; i < n; i++) {
      k.fillStyle = rand() < 0.5 ? light : dark;
      const s = rand() < 0.85 ? 0.7 : 1.4;
      k.fillRect(x0 + rand() * w, y0 + rand() * h, s, s * (0.6 + rand() * 0.6));
    }
  }
  /** Coursed joints on a vertical face (axis: the horizontal direction it runs in). */
  function masonry(k, part, S, rand) {
    const pts = part.pts,
      zs = pts.map(q => q[2]),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs),
      ax = part.axis === 'a' ? 0 : 1,
      hs = pts.map(q => q[ax]),
      h0 = Math.min(...hs),
      h1 = Math.max(...hs),
      fixed = pts[0][1 - ax],
      at = (h, z) => (ax === 0 ? P(h, fixed, z) : P(fixed, h, z)),
      course = part.role.startsWith('pit') ? 6.5 : 6;
    k.save();
    path(k, pts);
    k.clip();
    let row = 0;
    for (let z = z0 + course; z < z1 + course; z += course, row++) {
      // Each course a slightly different tone, its bed joint dark with a lit arris above.
      const tone = (rand() - 0.5) * 0.12;
      k.fillStyle = tone > 0 ? `rgba(255,240,210,${tone * 0.5})` : `rgba(10,8,6,${-tone * 0.8})`;
      k.beginPath();
      const q = [at(h0, z - course), at(h1, z - course), at(h1, z), at(h0, z)];
      q.forEach((p, i) => (i ? k.lineTo(...p) : k.moveTo(...p)));
      k.fill();
      line(k, at(h0, z), at(h1, z), tint(S, 0.32, 0, 0.75), 0.9);
      line(k, at(h0, z - 0.9), at(h1, z - 0.9), tint(S, 1.25, 10, 0.25), 0.6);
      const len = 0.2 + rand() * 0.08;
      for (let h = h0 + (row % 2 ? len / 2 : 0) + rand() * 0.05; h < h1; h += len + rand() * 0.06) {
        line(k, at(h, z - course), at(h, z), tint(S, 0.3, 0, 0.7), 0.8);
        if (rand() < 0.25) {
          // A chipped arris.
          const [x, y] = at(h, z - course * 0.5);
          k.fillStyle = tint(S, 0.45, 0, 0.6);
          k.fillRect(x - 0.8, y - 1, 1.6, 2);
        }
      }
    }
    // Where rain follows the joints, the porous lower courses stay stained.
    for (let h = h0 + 0.035; h < h1; h += 0.065 + rand() * 0.08) {
      const damp = 3 + rand() * 12;
      const foot = at(h, z0), head = at(h + (rand() - 0.5) * 0.022, Math.min(z1, z0 + damp));
      line(k, head, foot, rand() > 0.4 ? '#11191568' : '#3a453c47', 0.5 + rand() * 1.7);
    }
    // Occlusion at the foot of the face and a damp darkening up from it.
    for (let d = 0; d < 9; d++) line(k, at(h0, z0 + d), at(h1, z0 + d), `rgba(8,6,4,${0.07 * (1 - d / 9)})`, 1.2);
    k.restore();
  }

  function paintFace(k, p, S, rand, spec) {
    const dark = 1 - p.depth * 0.55;
    const outline = p.pts.map(q => P(...q));
    M.stone(k, outline, Math.floor(rand() * 65536), [
      tint(S, p.light * dark, 13), tint(S, p.light * dark, -2), tint(S, p.light * dark, -20)
    ], p.cap ? 1 : 0);
    k.save();
    path(k, p.pts);
    k.clip();
    if (p.cap) {
      // Coping: a lit front arris and wear.
      grain(k, p.pts, rand, 24, tint(S, 1.35, 12, 0.5), tint(S, 0.5, 0, 0.5));
    } else {
      masonry(k, p, S, rand);
      grain(k, p.pts, rand, 50, tint(S, 1.3, 10, 0.35), tint(S, 0.45, 0, 0.45));
      const zb = Math.min(...p.pts.map(q => q[2]));
      if (spec.moss > 0) {
        k.fillStyle = `rgba(47,58,36,${0.35 + spec.moss * 0.25})`;
        for (let i = 0; i < 4 + spec.moss * 10; i++) {
          const q = p.pts[Math.floor(rand() * p.pts.length)],
            [x, y] = P(q[0], q[1], zb);
          k.beginPath();
          k.ellipse(x + (rand() - 0.5) * 30, y - rand() * 4, 2 + rand() * 3, 1 + rand() * 1.5, 0, 0, 7);
          k.fill();
        }
      }
    }
    k.restore();
    // A dark outline keeps the stair readable against the floor; caps get a lit edge.
    path(k, p.pts);
    k.strokeStyle = 'rgba(12,10,8,0.55)';
    k.lineWidth = 0.8;
    k.stroke();
    if (p.cap) {
      const [a, b] = [P(...p.pts[0]), P(...p.pts[1])];
      line(k, a, b, tint(S, 1.5, 20, 0.6), 0.8);
    }
  }

  function paintRock(k, p, S, rand) {
    const points = p.pts.map(q => P(...q)), L = p.light;
    M.stone(k, points, Math.floor(rand() * 65536), [
      tint(S, L, 12), tint(S, L, -4), tint(S, L, -24)
    ]);
    const xs = points.map(q => q[0]), ys = points.map(q => q[1]),
      left = Math.min(...xs), right = Math.max(...xs),
      top = Math.min(...ys), bottom = Math.max(...ys);
    k.save();
    path(k, p.pts);
    k.clip();
    for (let i = 1; i < 5; i++) {
      const y = top + (bottom - top) * i * 0.18 + rand() * 6;
      const vein = [[left, y - 5], [left * 0.35 + right * 0.65, y + rand() * 5],
        [right, y + rand() * 11 + 4]];
      M.line(k, vein, '#101819a8', 1.8);
      M.line(k, vein.map(([x, y]) => [x, y + 1.6]), '#92a39c50', 0.8);
    }
    if (p.roots) {
      for (let i = 0; i < 3; i++) {
        const x = left + (right - left) * (0.25 + 0.17 * i);
        const root = [[x, top], [x + 4, top + 8], [x - 2, top + 16], [x + 5, bottom]];
        M.line(k, root, '#181510', 4.3 - i * 0.55);
        M.line(k, root, '#71624c', 1.9 - i * 0.3);
      }
    }
    k.restore();
  }

  function paintTread(k, p, S, rand, spec) {
    const carved = spec.mat === 'cavern',
      dark = 1 - p.depth * 0.5,
      [a0, b0] = [p.pts[0][0], p.pts[0][1]],
      [a1, b1] = [p.pts[2][0], p.pts[2][1]],
      z = p.z;
    path(k, p.pts);
    k.fillStyle = tint(S, 1.02 * dark, -2);
    k.fill();
    k.save();
    path(k, p.pts);
    k.clip();
    // Worn hollow down the middle where feet have gone for centuries.
    const [cx, cy] = P((a0 + a1) / 2, (b0 + b1) / 2, z), g = k.createRadialGradient(cx, cy, 1, cx, cy, 20);
    g.addColorStop(0, tint(S, 1.3 * dark, 14, 0.62));
    g.addColorStop(0.52, tint(S, 1.2 * dark, 1, 0.32));
    g.addColorStop(1, tint(S, 1.3 * dark, 10, 0));
    k.fillStyle = g;
    k.fillRect(cx - 30, cy - 15, 60, 30);
    // Darker at the walls, where nobody treads.
    for (const a of [a0, a1]) {
      const [x, y] = P(a, (b0 + b1) / 2, z);
      const e = k.createRadialGradient(x, y, 1, x, y, 12);
      e.addColorStop(0, 'rgba(10,8,6,0.45)');
      e.addColorStop(1, 'rgba(10,8,6,0)');
      k.fillStyle = e;
      k.fillRect(x - 14, y - 10, 28, 20);
    }
    // Joints between the tread stones (two or three stones a step).
    if (!carved) {
      const cuts = rand() < 0.5 ? [0.38 + rand() * 0.1] : [0.28 + rand() * 0.08, 0.64 + rand() * 0.08];
      for (const f of cuts) {
        const a = a0 + (a1 - a0) * f;
        line(k, P(a, b0, z), P(a, b1, z), tint(S, 0.35, 0, 0.7 * dark + 0.2), 0.8);
      }
    }
    grain(k, p.pts, rand, 30, tint(S, 1.35, 10, 0.4), tint(S, 0.4, 0, 0.5));
    if (rand() < 0.35) {
      // A hairline crack.
      let [x, y] = P(a0 + (a1 - a0) * (0.2 + rand() * 0.6), b0, z);
      k.strokeStyle = tint(S, 0.3, 0, 0.7);
      k.lineWidth = 0.6;
      k.beginPath();
      k.moveTo(x, y);
      for (let i = 0; i < 3; i++) k.lineTo((x += 2 + rand() * 3), (y -= 1 + rand() * 1.5));
      k.stroke();
    }
    if (spec.dir === 'down') {
      // The step above throws a shadow across the back of this one.
      const sh = [[a0, b0, z], [a1, b0, z], [a1, b0 + (b1 - b0) * 0.42, z], [a0, b0 + (b1 - b0) * 0.42, z]];
      path(k, sh);
      k.fillStyle = 'rgba(6,5,4,0.32)';
      k.fill();
    }
    if (spec.moss > 0.3 && rand() < spec.moss * 0.6) {
      const [x, y] = P(a0 + 0.05, b0 + (b1 - b0) * rand(), z);
      k.fillStyle = 'rgba(53,66,41,0.6)';
      k.beginPath();
      k.ellipse(x + 4, y, 4, 1.6, 0, 0, 7);
      k.fill();
    }
    k.restore();
    // The nosing: a worn, lit edge with a few chips (the front edge going up, the
    // back edge going down, which is what the eye catches on each step).
    const eb = spec.dir === 'up' ? b0 : b1,
      ez = z,
      A = P(a0, eb, ez),
      B = P(a1, eb, ez);
    line(k, A, B, tint(S, (carved ? 1.38 : 1.6) * dark, carved ? 15 : 22, 0.95), 1.3);
    if (spec.dir === 'down') line(k, [A[0], A[1] + 1.2], [B[0], B[1] + 1.2], 'rgba(8,6,4,0.55)', 1);
    for (let i = 0; i < 2; i++) {
      const f = 0.15 + rand() * 0.7,
        [x, y] = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
      k.fillStyle = tint(S, 0.4, 0, 0.8);
      k.fillRect(x - 1.2, y - 0.4, 2.4 + rand() * 1.5, 1.2);
    }
    path(k, p.pts);
    k.strokeStyle = `rgba(10,8,6,${0.35 + p.depth * 0.3})`;
    k.lineWidth = 0.6;
    k.stroke();
  }

  function paintRiser(k, p, S, rand, spec) {
    const dark = 1 - p.depth * 0.62;
    path(k, p.pts);
    const [, y0] = P(...p.pts[3]),
      [, y1] = P(...p.pts[0]),
      g = k.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, tint(S, 0.8 * dark));
    g.addColorStop(1, tint(S, 0.58 * dark));
    k.fillStyle = g;
    k.fill();
    k.save();
    path(k, p.pts);
    k.clip();
    const cut = -DIM.hw + 0.3 + rand() * 0.35,
      z0 = p.pts[0][2],
      z1 = p.pts[2][2],
      b = p.pts[0][1];
    if (spec.mat !== 'cavern') line(k, P(cut, b, z0), P(cut, b, z1), tint(S, 0.3, 0, 0.7), 0.8);
    grain(k, p.pts, rand, 14, tint(S, 1.2, 8, 0.35), tint(S, 0.4, 0, 0.5));
    k.restore();
  }

  function paintDoorway(k, p, S, rand) {
    const { a, b, w, z0, z1, glow } = p,
      L = P(a - w / 2, b, z0),
      R = P(a + w / 2, b, z0),
      spring = z1 - (w / 2) * 32 * 0.6,
      Ls = P(a - w / 2, b, spring),
      Rs = P(a + w / 2, b, spring),
      T = P(a, b, z1);
    const open = () => {
      k.beginPath();
      k.moveTo(...L);
      k.lineTo(...Ls);
      // A pointed arch: two arcs meeting at the apex.
      k.quadraticCurveTo(Ls[0] + (T[0] - Ls[0]) * 0.1, T[1] + (Ls[1] - T[1]) * 0.25, ...T);
      k.quadraticCurveTo(Rs[0] - (Rs[0] - T[0]) * 0.1, T[1] + (Rs[1] - T[1]) * 0.25, ...Rs);
      k.lineTo(...R);
      k.closePath();
    };
    // The voussoirs: a ring of lighter stone round the opening.
    k.save();
    k.translate(0, 0);
    open();
    k.lineWidth = 6;
    k.strokeStyle = tint(S, 0.95, 4);
    k.stroke();
    k.lineWidth = 1;
    k.strokeStyle = 'rgba(12,10,8,0.6)';
    k.stroke();
    k.restore();
    open();
    const g = k.createLinearGradient(0, T[1], 0, L[1]);
    if (glow === 'day') {
      g.addColorStop(0, 'rgba(190,206,214,0.95)');
      g.addColorStop(0.55, 'rgba(120,130,128,0.95)');
      g.addColorStop(1, 'rgba(40,40,36,1)');
    } else if (glow === 'warm') {
      g.addColorStop(0, 'rgba(240,180,96,0.95)');
      g.addColorStop(0.6, 'rgba(140,84,40,0.95)');
      g.addColorStop(1, 'rgba(40,26,16,1)');
    } else {
      g.addColorStop(0, 'rgba(14,12,10,1)');
      g.addColorStop(1, 'rgba(3,3,3,1)');
    }
    k.fillStyle = g;
    k.fill();
    // The keystone.
    k.fillStyle = tint(S, 1.12, 8);
    k.fillRect(T[0] - 2.5, T[1] - 4, 5, 5);
    k.strokeStyle = 'rgba(12,10,8,0.6)';
    k.lineWidth = 0.6;
    k.strokeRect(T[0] - 2.5, T[1] - 4, 5, 5);
    if (glow === 'day' || glow === 'warm') {
      // Light spilling onto the landing.
      const [x, y] = P(a, b - 0.12, z0),
        s = k.createRadialGradient(x, y, 1, x, y, 22);
      s.addColorStop(0, glow === 'day' ? 'rgba(210,220,220,0.4)' : 'rgba(255,190,110,0.4)');
      s.addColorStop(1, 'rgba(0,0,0,0)');
      k.fillStyle = s;
      k.fillRect(x - 24, y - 12, 48, 24);
    }
  }

  function paintLintel(k, p, S) {
    const A = P(p.a0, p.b, p.z),
      B = P(p.a1, p.b, p.z),
      h = 5;
    k.beginPath();
    k.moveTo(A[0], A[1]);
    k.lineTo(B[0], B[1]);
    k.lineTo(B[0], B[1] - h);
    k.lineTo(A[0], A[1] - h);
    k.closePath();
    k.fillStyle = tint(S, 0.98, 6);
    k.fill();
    k.strokeStyle = 'rgba(12,10,8,0.6)';
    k.lineWidth = 0.7;
    k.stroke();
    line(k, [A[0], A[1] - h], [B[0], B[1] - h], tint(S, 1.5, 20, 0.6), 0.7);
  }

  function paint(spec) {
    const geo = geometry(spec),
      b = geo.bounds,
      pad = 14,
      w = Math.ceil(b.r - b.l + pad * 2),
      h = Math.ceil(b.b - b.t + pad * 2),
      canvas = document.createElement('canvas');
    canvas.width = w * SCALE;
    canvas.height = h * SCALE;
    const k = canvas.getContext('2d'),
      S = STONE[spec.mat] || STONE.crypt,
      rand = rng(1 + Array.from(spec.key).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) | 0, 7));
    k.scale(SCALE, SCALE);
    k.translate(pad - b.l, pad - b.t);
    if (spec.locked) k.filter = 'saturate(0.55) brightness(0.8)';
    // The shaft is seen only through its opening: the ground hides the rest.
    const { hw, b0, b1 } = DIM;
    let clipped = false;
    for (const p of geo.parts) {
      if (p.locked && !spec.locked) continue;
      if (p.inside && !clipped) {
        k.save();
        path(k, quad(-hw, b0, hw, b1, 0));
        k.clip();
        clipped = true;
      } else if (!p.inside && clipped) {
        k.restore();
        clipped = false;
      }
      switch (p.kind) {
        case 'shadow': {
          const [x, y] = P(0, 0.1, 0),
            g = k.createRadialGradient(x, y, 4, x, y, 64);
          g.addColorStop(0, 'rgba(0,0,0,0.42)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          k.save();
          k.scale(1, 0.55);
          k.fillStyle = g;
          k.fillRect(x - 70, y / 0.55 - 70, 140, 140);
          k.restore();
          break;
        }
        case 'apron': {
          const points = p.pts.map(q => P(...q));
          M.stone(k, points, 82, [tint(S, 0.96, 8), tint(S, 0.74), tint(S, 0.54)], 1);
          // Loose chips accumulate by the side walls, clear of the travelled centre.
          for (const sign of [-1, 1]) for (let i = 0; i < 6; i++) {
            const [x, y] = P(sign * (hw + 0.14 + rand() * 0.09), b0 + 0.02 + rand() * 0.44);
            const size = 1.3 + rand() * 2.8;
            M.shadow(k, x + 0.7, y + 0.8, size * 1.5, 1.3);
            M.stone(k, [[x - size, y], [x - size * 0.52, y - size * 0.72], [x + 0.9, y - size],
              [x + size, y], [x + size * 0.32, y + 0.9]], i + sign * 47,
              [tint(S, 1.15, 14), tint(S, 0.78), tint(S, 0.49)]);
          }
          break;
        }
        case 'face':
          paintFace(k, p, S, rand, spec);
          break;
        case 'rock':
          paintRock(k, p, S, rand);
          break;
        case 'cleft':
          path(k, p.pts);
          k.fillStyle = '#090d0d';
          k.fill();
          break;
        case 'tread':
          paintTread(k, p, S, rand, spec);
          break;
        case 'riser':
          paintRiser(k, p, S, rand, spec);
          break;
        case 'stringer':
          // The stepped edge on the inner wall: a dark seam, a lit arris.
          path(k, p.pts);
          k.fillStyle = `rgba(14,11,8,${0.25 + (p.i / DOWN.n) * 0.3})`;
          k.fill();
          line(k, P(...p.pts[0]), P(...p.pts[1]), tint(S, 1.2, 8, 0.5), 0.7);
          break;
        case 'doorway':
          paintDoorway(k, { ...p, glow: p.glow || spec.glow }, S, rand);
          break;
        case 'lintel':
          paintLintel(k, p, S);
          break;
        case 'fall': {
          // The left wall's shadow falling across the flight, wider as it deepens.
          path(k, p.pts);
          k.fillStyle = 'rgba(8,6,5,0.3)';
          k.fill();
          break;
        }
        case 'dark': {
          // Each step down is darker; the foot is nearly black.
          const g = k.createLinearGradient(p.from[0], p.from[1], p.to[0], p.to[1]);
          g.addColorStop(0, 'rgba(6,5,4,0)');
          g.addColorStop(0.55, 'rgba(6,5,4,0.25)');
          g.addColorStop(1, 'rgba(6,5,4,0.7)');
          k.fillStyle = g;
          for (const pts of p.clip) {
            path(k, pts);
            k.fill();
          }
          break;
        }
        case 'arch': {
          const A = P(p.a0, p.b, p.z),
            B = P(p.a1, p.b, p.z);
          k.lineCap = 'butt';
          k.strokeStyle = 'rgba(14,12,9,0.9)';
          k.lineWidth = 8;
          k.beginPath();
          k.moveTo(...A);
          k.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - p.rise * 2, ...B);
          k.stroke();
          k.strokeStyle = tint(S, 0.98, 6);
          k.lineWidth = 6;
          k.stroke();
          for (let i = 1; i < 7; i++) {
            const f = i / 7,
              x = A[0] + (B[0] - A[0]) * f,
              y = A[1] + (B[1] - A[1]) * f - Math.sin(f * Math.PI) * p.rise;
            line(k, [x - 0.8, y - 3], [x + 0.8, y + 3], 'rgba(20,16,12,0.7)', 0.7);
          }
          break;
        }
        case 'hatch': {
          // A timber frame and the hatch thrown back against the head wall.
          const Lp = P(-DIM.hw, p.b, p.z),
            Rp = P(DIM.hw, p.b, p.z);
          k.fillStyle = '#4a3622';
          k.beginPath();
          k.moveTo(...Lp);
          k.lineTo(...Rp);
          k.lineTo(Rp[0] + 8, Rp[1] - 22);
          k.lineTo(Lp[0] + 8, Lp[1] - 22);
          k.closePath();
          k.fill();
          k.strokeStyle = '#1c140c';
          k.lineWidth = 0.8;
          k.stroke();
          for (let i = 1; i < 4; i++) {
            const f = i / 4;
            line(k, [Lp[0] + (Rp[0] - Lp[0]) * f, Lp[1] + (Rp[1] - Lp[1]) * f], [Lp[0] + 8 + (Rp[0] - Lp[0]) * f, Lp[1] - 22 + (Rp[1] - Lp[1]) * f], 'rgba(20,14,8,0.7)', 0.7);
          }
          line(k, [Lp[0] + 2, Lp[1] - 6], [Rp[0] + 2, Rp[1] - 6], '#2a2622', 1.6);
          line(k, [Lp[0] + 6, Lp[1] - 17], [Rp[0] + 6, Rp[1] - 17], '#2a2622', 1.6);
          break;
        }
        case 'lantern': {
          const [x, y] = P(p.a, p.b, p.z);
          M.lantern(k, x, y - 7, 0.82, false);
          break;
        }
        case 'grille': {
          const [A, B, , D] = p.pts.map(q => P(...q));
          const hgt = A[1] - D[1];
          for (let i = 0; i <= 7; i++) {
            const f = i / 7,
              x = A[0] + (B[0] - A[0]) * f,
              y = A[1] + (B[1] - A[1]) * f;
            line(k, [x, y], [x, y - hgt], '#26241f', 1.6);
            line(k, [x - 0.4, y], [x - 0.4, y - hgt], 'rgba(150,140,120,0.35)', 0.5);
          }
          for (const f of [0.15, 0.85]) line(k, [A[0], A[1] - hgt * f], [B[0], B[1] - hgt * f], '#2e2b26', 2);
          break;
        }
      }
    }
    if (clipped) k.restore();
    k.filter = 'none';
    if (spec.locked && C.noFilter?.())
      C.washed(k, '#22201b60', [b.l - pad, b.t - pad, w, h]);
    return { canvas, x: b.l - pad, y: b.t - pad, w, h };
  }

  /** The cached picture of a stair spec (painted on first use). */
  function sprite(spec) {
    let s = cache.get(spec.key);
    if (!s) cache.set(spec.key, (s = paint(spec)));
    return s;
  }
  /** Draws an exit's stair at the context's origin (the exit's anchor). */
  function draw(c, spec) {
    const s = sprite(spec);
    c.save();
    if (spec.run === 'x') c.scale(-1, 1);
    c.drawImage(s.canvas, s.x, s.y, s.w, s.h);
    c.restore();
    return s;
  }
  Object.assign(C.Stairway, { sprite, draw, paint });
})();
