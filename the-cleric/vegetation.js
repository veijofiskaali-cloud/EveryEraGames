'use strict';
// v0.24 vegetation: groves, forest edges, undergrowth and ground cover for every
// outdoor area. Node-safe (no canvas here); vegetation-art.js paints it.
//
// Two layers:
//  1. Blocking growth (`C.plantVegetation`): extra trees and large shrubs on the open
//     country maps (Bellhollow and the Unburied overworlds). Each one is a prop that
//     fills its grid cell (`grid = 1`), exactly like the existing village trees, so
//     collision, routing and the minimap see it. A new blocker is planted only where
//     all eight neighbouring cells are open ground, so it is always an island:
//     removing one cell surrounded by open cells cannot cut any route, and two
//     blockers are never adjacent, so a full-cell gap always remains between them.
//  2. Ground cover (`C.vegetationLayout`): tufts, ferns, flowers, weeds, bushes,
//     reeds, logs, stumps, rocks, mushrooms and path-edge grass. Purely decorative:
//     never in the grid, never in routing. Each item has a quality tier, so Low
//     graphics quality draws only a share of it (C.VEGETATION.quality).
// Both are deterministic: every choice comes from a hash of the map id and the
// cell, never from Math.random, so a layout is the same on every load and save.
(() => {
  const C = Cleric;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    smooth = (a, b, v) => {
      const t = clamp((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
  /** Integer hash of a cell and a salt, in [0, 1). */
  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  const seedOf = id =>
    Array.from(String(id || 'area')).reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) | 0, 7);
  function valueNoise(x, y, s) {
    const xx = Math.floor(x),
      yy = Math.floor(y),
      u = x - xx,
      v = y - yy,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v),
      top = hash(xx, yy, s) + (hash(xx + 1, yy, s) - hash(xx, yy, s)) * a,
      bottom = hash(xx, yy + 1, s) + (hash(xx + 1, yy + 1, s) - hash(xx, yy + 1, s)) * a;
    return top + (bottom - top) * b;
  }
  /** Grove field in [0, 1]: large woods with ragged edges. */
  const grove = (x, y, s) =>
    valueNoise(x / 11, y / 11, s) * 0.62 + valueNoise(x / 4.5, y / 4.5, s + 17) * 0.38;

  // Weighted species tables. Tree variants (painted by tree-art.js since the v0.24
  // fix pass): 0 old oak, 1 pine, 2 oak, 3 alder, 4 spruce, 5 maple.
  const PROFILES = {
    meadow: {
      trees: 0.34,
      shrubs: 0.2,
      treeKinds: { 2: 6, 3: 3, 4: 3, 5: 1, 0: 1 },
      cover: 0.62,
      edge: 1.1,
      mix: { tuft: 26, grass: 14, flowers: 12, weeds: 8, fern: 5, bush: 7, mushroom: 2, pebbles: 4, stump: 1.4, log: 0.8, rock: 1.6 }
    },
    woodland: {
      cover: 0.62,
      edge: 0.6,
      wall: 0.7,
      mix: { fern: 16, tuft: 18, grass: 8, bush: 8, mushroom: 5, moss: 8, flowers: 3, stump: 2, log: 1.5, rock: 2, pebbles: 2 }
    },
    blackwood: {
      trees: 0.4,
      shrubs: 0.22,
      treeKinds: { 4: 5, 1: 3, 5: 2, 2: 1 },
      cover: 0.7,
      edge: 0.8,
      wall: 0.7,
      mix: { fern: 18, tuft: 16, grass: 6, mushroom: 7, bush: 8, moss: 10, log: 2, stump: 2, rock: 2, weeds: 3 }
    },
    heath: {
      trees: 0.22,
      shrubs: 0.22,
      treeKinds: { 3: 4, 2: 3, 0: 2, 4: 1 },
      cover: 0.62,
      edge: 1,
      mix: { heather: 22, tuft: 18, grass: 12, flowers: 4, bush: 5, rock: 3, pebbles: 4, stump: 1, weeds: 5 }
    },
    // v0.25, the Hallowmere: heather and rough grass, reeds wherever water is near.
    mere: {
      trees: 0.1,
      shrubs: 0.2,
      treeKinds: { 3: 4, 0: 3, 2: 1 },
      cover: 0.62,
      edge: 1,
      water: 1.5,
      mix: { heather: 16, reeds: 12, tuft: 18, grass: 14, flowers: 2, bush: 4, rock: 3, pebbles: 4, weeds: 5, deadbush: 2 }
    },
    frost: {
      trees: 0.18,
      shrubs: 0.14,
      treeKinds: { 4: 5, 1: 3, 0: 2 },
      cover: 0.42,
      edge: 0.7,
      wall: 0.5,
      mix: { tuft: 18, grass: 6, rock: 7, pebbles: 9, deadbush: 6, bush: 5, stump: 1.2, log: 0.6 }
    },
    salt: {
      trees: 0.12,
      shrubs: 0.18,
      treeKinds: { 3: 3, 0: 3, 2: 1 },
      cover: 0.6,
      edge: 1,
      water: 1.4,
      mix: { reeds: 18, tuft: 18, grass: 14, flowers: 3, bush: 5, rock: 1.5, pebbles: 3, weeds: 6 }
    },
    ash: {
      trees: 0.12,
      shrubs: 0.06,
      treeKinds: { 0: 6, 1: 1 },
      cover: 0.38,
      edge: 0.6,
      wall: 0.4,
      water: 0.6,
      mix: { deadbush: 12, tuft: 10, rock: 5, pebbles: 10, stump: 4, log: 2, weeds: 5 }
    },
    city: {
      trees: 0.07,
      shrubs: 0.06,
      treeKinds: { 0: 4, 3: 1 },
      cover: 0.4,
      edge: 0.8,
      mix: { weeds: 16, tuft: 14, rock: 5, pebbles: 10, deadbush: 4, bush: 3, flowers: 2 }
    },
    pilgrim: {
      cover: 0.6,
      edge: 0.9,
      wall: 0.6,
      mix: { tuft: 20, grass: 12, fern: 8, bush: 8, weeds: 8, flowers: 5, stump: 2, log: 1.5, rock: 2, pebbles: 3, mushroom: 2 }
    },
    garden: {
      cover: 0.72,
      edge: 0.9,
      wall: 0.7,
      mix: { flowers: 22, tuft: 14, grass: 10, bush: 10, fern: 8, weeds: 6, mushroom: 2, moss: 4 }
    },
    heartwood: {
      cover: 0.62,
      edge: 0.6,
      wall: 0.7,
      mix: { fern: 14, tuft: 14, mushroom: 10, bush: 7, moss: 8, stump: 3, log: 2, rock: 2, deadbush: 3 }
    },
    hollows: {
      cover: 0.6,
      edge: 0.6,
      wall: 0.7,
      mix: { fern: 16, tuft: 14, mushroom: 9, moss: 10, bush: 6, flowers: 3, rock: 2, stump: 1.5 }
    }
  };
  // Biomes (terrain.js) that are themselves the profile's name.
  const BIOME_PROFILE = {
    frost: 'frost',
    ash: 'ash',
    salt: 'salt',
    blackwood: 'blackwood',
    heath: 'heath',
    mere: 'mere',
    city: 'city',
    pilgrim: 'pilgrim',
    garden: 'garden',
    heartwood: 'heartwood',
    hollows: 'hollows'
  };
  // Tall items join the depth-sorted layers; the rest are drawn flat on the floor.
  const TALL = new Set(['fern', 'bush', 'reeds', 'heather', 'deadbush', 'log', 'stump', 'rock', 'grass']);
  const BULKY = new Set(['rock', 'log', 'stump', 'bush']);
  const PATCHY = new Set(['tuft', 'grass', 'flowers', 'fern', 'heather', 'reeds', 'moss', 'weeds', 'deadbush']);
  // How far each kind keeps from interactables, NPCs and exits (tiles).
  const KEEP = { log: 2.4, stump: 1.8, rock: 1.8, bush: 1.8, fern: 1.5, deadbush: 1.5, reeds: 1.3, heather: 1.3, grass: 1.3 };

  C.VEGETATION = {
    revision: 1,
    profiles: PROFILES,
    /** Share of ground cover drawn per graphics quality (tiers 0, 1 and 2). */
    quality: { high: 1, medium: 0.68, low: 0.3 },
    tall: TALL,
    /** Distances (tiles) that blocking growth keeps from things the player needs. */
    clearance: { road: 2, exit: 4.5, spawn: 4.5, object: 3, npc: 3, actor: 1.8, landmark: 3, gate: 4.5 },
    /** Minimum share of open grass cells carrying ground cover, per profile (tests). */
    minCover: 0.3,
    hash
  };

  /** True for maps under open sky (the same rule the renderer and biomes.js use). */
  C.isOutdoorMap = m => !!m && (m.id === 'village' || m.theme === 'forest');

  /** The vegetation profile name of a map, or null for indoor maps. */
  C.vegetationProfile = function (m) {
    if (!C.isOutdoorMap(m)) return null;
    if (m.id === 'village') return 'meadow';
    const b = C.biomeOf?.(m);
    return (b && BIOME_PROFILE[b.key]) || 'woodland';
  };

  const openMap = m => m.id === 'village' || !!m.ubBiome;
  function pick(table, r) {
    let total = 0;
    for (const k in table) total += table[k];
    let t = r * total;
    for (const k in table) {
      t -= table[k];
      if (t < 0) return k;
    }
    return Object.keys(table).at(-1);
  }
  const roadAt = (m, x, y) => (m.roads?.some(r => r.surface === 2) && C.roadEdgeDistance ? C.roadEdgeDistance(m, x, y) : 20);

  /** Points the blocking growth must keep away from, each with its own radius. */
  function protectedPoints(m) {
    const k = C.VEGETATION.clearance,
      out = [];
    const add = (o, r) => Number.isFinite(o?.x) && Number.isFinite(o?.y) && out.push({ x: o.x, y: o.y, r });
    add(m.spawn, k.spawn);
    for (const o of m.objects || []) add(o, o.type === 'exit' ? k.exit : k.object);
    for (const a of m.actors || []) add(a, a.type === 'npc' ? k.npc : a.boss ? k.npc : k.actor);
    for (const l of m.landmarks || []) add(l, k.landmark);
    for (const g of m.villageGates || []) add(g, k.gate);
    for (const s of m.sanctuaries || []) add(s, (s.r || 3.5) + 1);
    if (m.spawnPoints) for (const p of Object.values(m.spawnPoints)) add(p, k.spawn);
    return out;
  }
  const inRect = (r, x, y, pad = 0) =>
    x >= r.x - pad && y >= r.y - pad && x < r.x + r.w + pad && y < r.y + r.h + pad;

  /** True when the cell and its eight neighbours are open land (no wall, water or prop). */
  function islandCell(m, x, y, occupied) {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (m.grid[y + dy]?.[x + dx] !== 0) return false;
        if (occupied.has((y + dy) * m.w + x + dx)) return false;
      }
    return true;
  }

  /**
   * Plants blocking trees and shrubs on an open country map. Idempotent. Returns
   * the number of new blockers. Only Bellhollow and the Unburied overworlds get
   * them: the room-built forest floors are regenerated per run and keep their own.
   */
  C.plantVegetation = function (m) {
    const name = C.vegetationProfile(m),
      prof = PROFILES[name];
    if (!m || m.vegetationPlanted || !openMap(m) || !prof?.trees) return 0;
    m.vegetationPlanted = true;
    if (m.roads?.some(r => r.surface === 2)) C.prepareTerrain?.(m);
    const s = seedOf(m.id),
      k = C.VEGETATION.clearance,
      keep = protectedPoints(m),
      zones = [...(m.safeZones || [])],
      occupied = new Set(),
      existing = m.props.filter(p => p.type === 'tree' || p.type === 'rock' || p.type === 'shrub'),
      town = m.town,
      landGround = m.id === 'village' ? [0] : [0, 1];
    for (const p of m.props) {
      if (p.type === 'building') {
        for (let y = Math.floor(p.y) - 2; y < p.y + p.h + 2; y++)
          for (let x = Math.floor(p.x) - 2; x < p.x + p.w + 2; x++) occupied.add(y * m.w + x);
      } else if (Number.isFinite(p.x) && p.type !== 'tree') {
        // Boulders are drawn about two tiles wide: keep growth from hiding inside them.
        const r = p.type === 'rock' ? 2 : 1;
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) occupied.add((Math.floor(p.y) + dy) * m.w + Math.floor(p.x) + dx);
      }
    }
    // Existing trees seed the woods: growth thickens around them (forest edges).
    const near = new Float32Array(m.w * m.h);
    for (const t of existing) {
      const tx = Math.floor(t.x),
        ty = Math.floor(t.y);
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
          const x = tx + dx,
            y = ty + dy;
          if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
          near[y * m.w + x] = Math.max(near[y * m.w + x], 1 - Math.hypot(dx, dy) / 5);
        }
    }
    let planted = 0;
    for (let y = 2; y < m.h - 2; y++)
      for (let x = 2; x < m.w - 2; x++) {
        if (m.grid[y][x] !== 0 || !landGround.includes(C.groundAt ? C.groundAt(m, x, y) : 0)) continue;
        const px = x + 0.5,
          py = y + 0.5;
        if (town && inRect(town, px, py, 2)) continue;
        if (zones.some(z => inRect(z, px, py, 1))) continue;
        // Walled places (the cemetery, graveyard.js) keep the countryside's growth out.
        if (m.vegetationZones?.some(z => inRect(z, px, py, z.pad ?? 1))) continue;
        const road = roadAt(m, px, py);
        if (road < k.road) continue;
        const field = grove(x, y, s),
          deep = smooth(k.road, 11, road),
          border = 1 - smooth(4, 12, Math.min(x, y, m.w - 1 - x, m.h - 1 - y)),
          edgeOfWood = near[y * m.w + x],
          wood = clamp(0.22 + smooth(0.36, 0.66, field) * (0.5 + 0.5 * deep) + border * 0.5 + edgeOfWood * 0.35),
          r = hash(x, y, s + 101);
        let type = null;
        if (r < prof.trees * wood) type = 'tree';
        else if (r < prof.trees * wood + prof.shrubs * clamp(wood * 0.6 + smooth(0.3, 0.5, field) * 0.5))
          type = 'shrub';
        if (!type || !islandCell(m, x, y, occupied)) continue;
        if (keep.some(o => Math.hypot(px - o.x, py - o.y) < o.r)) continue;
        const jx = (hash(x, y, s + 7) - 0.5) * 0.36,
          jy = (hash(x, y, s + 8) - 0.5) * 0.36,
          size = hash(x, y, s + 9),
          prop =
            type === 'tree'
              ? {
                  type: 'tree',
                  x: px + jx,
                  y: py + jy,
                  seed: x + y,
                  variant: Number(pick(prof.treeKinds, hash(x, y, s + 11))),
                  scale: Math.round((0.74 + size * 0.46) * 20) / 20,
                  grown: true
                }
              : {
                  type: 'shrub',
                  x: px + jx,
                  y: py + jy,
                  seed: x * 7 + y,
                  variant: Math.floor(hash(x, y, s + 12) * 4),
                  scale: Math.round((0.8 + size * 0.4) * 20) / 20,
                  grown: true
                };
        m.props.push(prop);
        m.grid[y][x] = 1;
        occupied.add(y * m.w + x);
        planted++;
      }
    return planted;
  };

  /** Counts of blocking growth on a map (planted trees and shrubs). */
  C.vegetationBlockers = m => (m?.props || []).filter(p => p.grown);

  /**
   * The ground cover of a map: { profile, items, buckets, open, covered }, built once
   * and cached on the map. Items: { kind, x, y, v, s, flip, tier, tall, depth, veg }.
   * `buckets` maps by * 4096 + bx (8×8 cells) to item arrays for viewport culling.
   */
  C.vegetationLayout = function (m) {
    if (!m) return null;
    if (m.vegetation && m.vegetation.revision === C.VEGETATION.revision && m.vegetation.id === m.id)
      return m.vegetation;
    const name = C.vegetationProfile(m),
      prof = PROFILES[name];
    const layout = { id: m.id, revision: C.VEGETATION.revision, profile: name, items: [], buckets: new Map(), open: 0, covered: 0 };
    if (!prof) return (m.vegetation = layout);
    if (m.roads?.some(r => r.surface === 2)) C.prepareTerrain?.(m);
    const s = seedOf(m.id) + 9001,
      things = [
        ...(m.objects || []).map(o => ({ x: o.x, y: o.y, r: o.type === 'exit' ? 2.2 : 1 })),
        ...(m.actors || []).filter(a => a.type === 'npc').map(a => ({ x: a.x, y: a.y, r: 1 })),
        ...(m.spawn ? [{ x: m.spawn.x, y: m.spawn.y, r: 1.2 }] : []),
        // Free-standing pieces of the world's sites (camp fires, gates; world-coherence.js).
        ...(m.vegetationKeep || [])
      ].filter(o => Number.isFinite(o.x) && Number.isFinite(o.y)),
      village = m.id === 'village',
      landGround = village ? [0] : [0, 1],
      buildings = (m.props || []).filter(p => p.type === 'building'),
      roomMap = !openMap(m);
    const near = (x, y, r) => {
      for (const o of things) if (Math.abs(o.x - x) < o.r * r + 0.01 && Math.hypot(o.x - x, o.y - y) < o.r * r) return true;
      return false;
    };
    const add = (kind, x, y, salt) => {
      const tierRoll = hash(Math.floor(x * 7), Math.floor(y * 7), s + salt + 3),
        item = {
          kind,
          x,
          y,
          v: Math.floor(hash(Math.floor(x * 5), Math.floor(y * 5), s + salt + 4) * 4),
          flip: hash(Math.floor(x * 3), Math.floor(y * 3), s + salt + 5) < 0.5,
          tier: tierRoll < 0.3 ? 0 : tierRoll < 0.68 ? 1 : 2,
          tall: TALL.has(kind),
          depth: x + y,
          veg: true
        };
      layout.items.push(item);
      const key = Math.floor(y / 8) * 4096 + Math.floor(x / 8);
      let list = layout.buckets.get(key);
      if (!list) layout.buckets.set(key, (list = []));
      list.push(item);
    };
    const blockedNear = (x, y) => {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (m.grid[Math.floor(y) + dy]?.[Math.floor(x) + dx] === 1) return true;
      return false;
    };
    // Only plants grow in single-kind swaths; stones, logs and fungi stay scattered.
    const patchMix = Object.fromEntries(Object.entries(prof.mix).filter(([k]) => PATCHY.has(k)));
    // Undergrowth gathers beside trees, shrubs and wall masses.
    const shelter = (x, y) => {
      let n = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) if (m.grid[y + dy]?.[x + dx] === 1) n++;
      return Math.min(1, n / 4);
    };
    const underBuilding = (x, y) => buildings.some(b => x >= b.x - 0.6 && y >= b.y - 0.6 && x < b.x + b.w + 0.6 && y < b.y + b.h + 0.6);
    for (let y = 1; y < m.h - 1; y++)
      for (let x = 1; x < m.w - 1; x++) {
        const cell = m.grid[y][x];
        // Room-built woods: the wall mass next to a clearing becomes a thicket edge.
        if (cell === 1 && roomMap && prof.wall) {
          let open = 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.grid[y + dy]?.[x + dx] === 0) open++;
          if (!open) continue;
          const r = hash(x, y, s + 31);
          if (r < prof.wall) {
            const kind = r < prof.wall * 0.45 ? 'bush' : r < prof.wall * 0.75 ? 'fern' : prof.mix.deadbush && r < prof.wall * 0.85 ? 'deadbush' : 'grass';
            add(kind, x + 0.3 + hash(x, y, s + 32) * 0.4, y + 0.3 + hash(x, y, s + 33) * 0.4, 30);
          }
          continue;
        }
        if (cell !== 0) {
          continue;
        }
        const ground = C.groundAt ? C.groundAt(m, x, y) : 0;
        const water = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m.grid[y + dy]?.[x + dx] === 2 || (C.groundAt && C.groundAt(m, x + dx, y + dy) === 3));
        if (!landGround.includes(ground)) continue;
        if (village && underBuilding(x + 0.5, y + 0.5)) continue;
        layout.open++;
        let placed = 0;
        const zone = m.vegetationZones?.find(z => inRect(z, x + 0.5, y + 0.5));
        // Cover grows in patches (and thickest under woods and walls), with bare
        // ground between; up to three candidates per cell, jittered inside it.
        const want = prof.cover * (0.12 + 1.45 * smooth(0.32, 0.72, valueNoise(x / 6.5, y / 6.5, s + 5)) + 0.55 * shelter(x, y)),
          // A patch of one kind (a swath of ferns, flowers or reeds) over a mixed field.
          patchKind = pick(patchMix, hash(Math.floor(x / 5), Math.floor(y / 5), s + 6));
        for (let i = 0; i < 3; i++) {
          if (hash(x, y, s + 40 + i) > want / (i === 0 ? 1 : 2.2)) continue;
          const px = x + 0.12 + hash(x, y, s + 50 + i) * 0.76,
            py = y + 0.12 + hash(x, y, s + 60 + i) * 0.76,
            road = roadAt(m, px, py);
          let kind = hash(x, y, s + 75 + i) < 0.5 ? patchKind : pick(prof.mix, hash(x, y, s + 70 + i));
          // Inside a walled zone only its own (dull) kinds grow.
          if (zone?.cover && !zone.cover.includes(kind)) kind = zone.cover[Math.floor(hash(x, y, s + 77 + i) * zone.cover.length)];
          if (water && prof.water && hash(x, y, s + 80 + i) < prof.water * 0.6) kind = prof.mix.reeds ? 'reeds' : 'grass';
          const tall = TALL.has(kind),
            keepRoad = tall ? (kind === 'log' || kind === 'rock' ? 1.6 : 0.8) : 0.35;
          if (road < keepRoad) continue;
          if (near(px, py, KEEP[kind] || 0.9)) continue;
          // Bulky cover keeps out from under trees, shrubs and boulders.
          if (BULKY.has(kind) && blockedNear(px, py)) continue;
          if ((kind === 'log' || kind === 'stump') && road < 3) continue;
          add(kind, px, py, i * 10);
          placed++;
        }
        // Verge grass: long blades leaning out of the road's feathered edge.
        if (prof.edge) {
          const road = roadAt(m, x + 0.5, y + 0.5);
          if (road > -0.4 && road < 1.4)
            for (let i = 0; i < 2; i++) {
              const px = x + 0.1 + hash(x, y, s + 90 + i) * 0.8,
                py = y + 0.1 + hash(x, y, s + 95 + i) * 0.8,
                d = roadAt(m, px, py);
              if (d < 0.02 || d > 1.1 || hash(x, y, s + 99 + i) > prof.edge * 0.7) continue;
              if (near(px, py, 0.9)) continue;
              add('edge', px, py, 70 + i);
              placed++;
            }
        }
        if (placed) layout.covered++;
      }
    for (const list of layout.buckets.values()) list.sort((a, b) => a.depth - b.depth);
    return (m.vegetation = layout);
  };

  /** The ground-cover items a quality setting draws (tiers below its share). */
  C.vegetationTierLimit = quality => {
    const share = C.VEGETATION.quality[quality] ?? 1;
    return share >= 1 ? 2 : share >= 0.6 ? 1 : 0;
  };

  // Authored open maps reload for every save, so the growth is planted at load.
  if (C.MAPS)
    for (const m of Object.values(C.MAPS)) if (openMap(m)) C.plantVegetation(m);
})();
