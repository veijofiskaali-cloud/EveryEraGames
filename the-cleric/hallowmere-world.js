'use strict';
// v0.25 "The Hallowmere": the region east of the Grey Borderlands.
//
// One fixed overworld (hm_fells, 112 x 96 like the Unburied overworlds) with the
// camp of Cairnwatch in an old ring-fort at its centre, three waystations along
// its roads, the mere along its east side, and the door of the Founders' Abbey at
// the end of a causeway; and the abbey's two floors (hm_abbey, hm_abbey_depths),
// templates the revision-2 dungeon generator rebuilds for every run.
//
// The map follows the Unburied overworlds' conventions on purpose, so everything
// the v0.24 world review built applies to it without special cases: `ubBiome`
// (terrain, planting, the coherence layer), road gates named `ub-road-<to>`, a
// rest named `<area>-rest`, patrols named `<area>-patrol-*`, four landmark caches
// named `<area>-cache-<n>`. Node-safe; nothing here is random.
(() => {
  const C = Cleric;
  const W = 112,
    H = 96,
    LEVEL = 12,
    center = [56.5, 48.5];
  /** Flags that open the way: the east gate of the Borderlands, then the abbey door. */
  C.HALLOWMERE = {
    region: 'hm_fells',
    from: 'ub_border',
    dungeon: 'hm_abbey',
    final: 'hm_abbey_depths',
    boss: 'hm_abbot',
    roadFlag: 'hm_road_open',
    doorFlag: 'hm_causeway_open',
    level: LEVEL
  };
  const d = (x, y, a) => Math.hypot(x - a[0], y - a[1]);
  function lineDistance(x, y, a, b) {
    const vx = b[0] - a[0],
      vy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy);
  }
  function roadDistance(x, y, r) {
    let best = Infinity;
    for (let i = 1; i < r.points.length; i++)
      best = Math.min(best, lineDistance(x, y, r.points[i - 1], r.points[i]));
    return best;
  }
  const road = (points, width = 3) => ({ points, width, surface: 2 });

  // ------------------------------------------------------------------ the fells
  // Places. Anchors follow the Unburied order (NW, NE, SW, SE) so the four caches
  // get their settings from the coherence plan's `caches.mere` row.
  const gate = [8, 48],
    door = [94.5, 48.5],
    anchors = [
      [26.5, 18.5],
      [80.5, 18.5],
      [26.5, 76.5],
      [80.5, 78.5]
    ],
    anchorNames = ['The Reedbeds', 'The founders’ quay', 'The pickers’ camp', 'The sluice house'],
    stations = [
      { id: 'high', name: 'The High Waystation', at: [30.5, 45.5], lamp: [31.5, 42.5], ruin: [29, 38] },
      { id: 'reed', name: 'The Reed Waystation', at: [57.5, 28.5], lamp: [60.5, 29.5], ruin: [63, 24] },
      { id: 'low', name: 'The Low Waystation', at: [76.5, 49.5], lamp: [77.5, 46.5], ruin: [74, 54] }
    ],
    fort = { x0: 47, y0: 40, x1: 66, y1: 57 },
    fortGates = [
      {
        id: 'hm-gate-west',
        name: 'Cairnwatch, the west gate',
        axis: 'y',
        fixed: fort.x0,
        start: 47,
        end: 50,
        x: fort.x0 + 0.5,
        y: 48.5,
        directions: 'West: the High Waystation, and the road back to the Grey Borderlands.'
      },
      {
        id: 'hm-gate-east',
        name: 'Cairnwatch, the mere gate',
        axis: 'y',
        fixed: fort.x1,
        start: 47,
        end: 50,
        x: fort.x1 + 0.5,
        y: 48.5,
        directions: 'East: the Low Waystation and the causeway to the Founders’ Abbey.'
      },
      {
        id: 'hm-gate-north',
        name: 'Cairnwatch, the north gate',
        axis: 'x',
        fixed: fort.y0,
        start: 55,
        end: 58,
        x: 56.5,
        y: fort.y0 + 0.5,
        directions: 'North: the Reed Waystation. Beyond it the Reedbeds, west, and the founders’ quay, east.'
      },
      {
        id: 'hm-gate-south',
        name: 'Cairnwatch, the south gate',
        axis: 'x',
        fixed: fort.y1,
        start: 55,
        end: 58,
        x: 56.5,
        y: fort.y1 + 0.5,
        directions: 'South: the moor road. West to the pickers’ camp, east to the sluice house.'
      }
    ];
  function fells() {
    const m = {
      id: 'hm_fells',
      name: 'The Hallowmere',
      w: W,
      h: H,
      theme: 'forest',
      ubBiome: 'mere',
      hallowmere: true,
      fixed: true,
      areaLevel: LEVEL,
      danger: LEVEL,
      spawn: { x: center[0], y: center[1] },
      grid: [],
      ground: [],
      objects: [],
      actors: [],
      props: [],
      rooms: [],
      landmarks: [],
      roads: [],
      villageGates: fortGates.map(g => ({ ...g })),
      sanctuaries: [{ x: center[0], y: center[1], r: 6 }],
      safeZones: [{ x: fort.x0 + 1, y: fort.y0 + 1, w: fort.x1 - fort.x0 - 1, h: fort.y1 - fort.y0 - 1 }]
    };
    for (let y = 0; y < H; y++) {
      m.grid.push(Array.from({ length: W }, (_, x) => (x < 3 || y < 3 || x >= W - 3 || y >= H - 3 ? 1 : 0)));
      m.ground.push(new Uint8Array(W));
    }
    // Roads: the gate to Cairnwatch, the north and south roads with their forks,
    // and the causeway to the abbey door. Each runs through a gate of the fort.
    const north = [57.5, 28.5],
      south = [55.5, 68.5];
    m.roads.push(
      road([[gate[0] + 0.5, gate[1] + 0.5], [20, 46.5], [30.5, 45.5], [40, 47.5], [47.5, 48.5], center], 3.7),
      road([center, [56.5, 40.5], north], 3),
      road([north, [44, 22.5], [34, 20], anchors[0]], 2.8),
      road([north, [68, 22], anchors[1]], 2.8),
      road([center, [56.5, 57.5], south], 3),
      road([south, [42, 73.5], anchors[2]], 2.8),
      road([south, [68, 75], anchors[3]], 2.8),
      road([center, [66.5, 48.5], [76.5, 49.5], [86, 49], door], 3.4)
    );
    const places = [...anchors, center, door, [gate[0] + 0.5, gate[1] + 0.5], ...stations.map(s => s.at)],
      inFort = (x, y, pad = 0) => x >= fort.x0 - pad && x <= fort.x1 + pad && y >= fort.y0 - pad && y <= fort.y1 + pad,
      nearRoad = (x, y, r) => m.roads.some(q => roadDistance(x, y, q) < r);
    // The mere: open water along the east side, and reed pools in the north-west.
    // Roads keep a raised bank; the abbey door stands on its own island.
    for (let y = 5; y < H - 5; y++)
      for (let x = 5; x < W - 5; x++) {
        const mere = x > 82 + Math.sin(y * 0.12) * 4 + Math.cos(y * 0.31) * 1.5,
          pool =
            x < 50 &&
            y < 36 &&
            Math.sin(x * 0.12 + Math.cos(y * 0.07) * 2) + Math.cos(y * 0.18 - x * 0.035) > 1.2;
        if (!(mere || pool)) continue;
        if (places.some(p => d(x + 0.5, y + 0.5, p) < 6.5) || nearRoad(x + 0.5, y + 0.5, mere ? 3.1 : 4.3)) continue;
        m.grid[y][x] = 2;
        m.ground[y][x] = 3;
      }
    // Sparse moor: a few thorn trees in clusters, none in the fort or by a road.
    for (let y = 7; y < H - 7; y += 3)
      for (let x = 7; x < W - 7; x += 3) {
        const noise = Math.sin(x * 0.47 + y * 0.31 + 28) * Math.cos(y * 0.33 - x * 0.17 + 7);
        if (noise < 0.62 || m.grid[y][x] !== 0) continue;
        if (places.some(p => d(x, y, p) < 6) || inFort(x, y, 4) || nearRoad(x, y, 4.5)) continue;
        m.grid[y][x] = 1;
        m.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, seed: x + y + 91 });
      }
    // Cairnwatch: a timber ring on the old fort's bank, with four gates.
    const wallCell = (x, y, axis) => {
      const along = axis === 'x' ? x : y,
        fixed = axis === 'x' ? y : x,
        g = fortGates.find(g => g.axis === axis && g.fixed === fixed && along >= g.start - 1 && along <= g.end + 1);
      if (g && along >= g.start && along <= g.end) return;
      m.grid[y][x] = 1;
      m.props.push({
        type: 'palisade',
        x: x + 0.5,
        y: y + 0.5,
        axis,
        length: 1,
        height: g ? 82 : 64,
        gatePost: !!g
      });
    };
    for (let x = fort.x0; x <= fort.x1; x++) {
      wallCell(x, fort.y0, 'x');
      wallCell(x, fort.y1, 'x');
    }
    for (let y = fort.y0 + 1; y < fort.y1; y++) {
      wallCell(fort.x0, y, 'y');
      wallCell(fort.x1, y, 'y');
    }
    for (const [x, y, corner] of [
      [fort.x0, fort.y0, 'nw'],
      [fort.x1, fort.y0, 'ne'],
      [fort.x0, fort.y1, 'sw'],
      [fort.x1, fort.y1, 'se']
    ]) {
      const p = m.props.find(p => p.type === 'palisade' && p.x === x + 0.5 && p.y === y + 0.5);
      if (p) Object.assign(p, { axis: 'corner', corner });
    }
    // The camp's four roofs. `lived` keeps their yards whole (world-coherence.js).
    const building = (x, y, w, h, kind, name) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.grid[j][i] = 1;
      m.props.push({ type: 'building', kind, x, y, w, h, lived: true, name });
    };
    building(49, 42, 4, 3, 'house', 'The reeve’s hall');
    building(60, 42, 4, 3, 'store', 'The sutler’s store');
    building(49, 52, 4, 3, 'house', 'The infirmary');
    building(61, 52, 3, 3, 'tower', 'The watch tower');
    for (const [x, y] of [
      [54.5, 42.5],
      [58.5, 54.5],
      [49.5, 47.5],
      [64.5, 49.5]
    ])
      m.props.push({ type: 'torch', x, y });
    // Ruins: one at each waystation and at three of the landmarks, each on the
    // nearest clear ground off the road (the Unburied placement rule).
    const builds = [
      ...stations.map(s => ['ruined_house', 4, 3, ...s.ruin]),
      ['farmhouse', 3, 2, anchors[0][0] + 5, anchors[0][1] - 5],
      ['broken_tower', 4, 4, anchors[1][0] - 6, anchors[1][1] - 5],
      ['ruined_house', 4, 3, anchors[3][0] - 6, anchors[3][1] - 5],
      ['ruined_wall', 4, 1, 73, 40],
      ['ruined_wall', 4, 1, 40, 60]
    ];
    const placed = [];
    m._ubStructureSet = new Set();
    for (const [kind, bw, bh, tx, ty] of builds) {
      let spot = null;
      for (let y = 7; y < H - bh - 7; y++)
        for (let x = 7; x < W - bw - 7; x++) {
          const cx = x + bw / 2,
            cy = y + bh / 2,
            score = Math.hypot(cx - tx, cy - ty);
          if (score > 9 || (spot && score >= spot.score)) continue;
          if (places.some(a => d(cx, cy, a) < 5) || inFort(cx, cy, 5) || placed.some(a => d(cx, cy, a) < 6)) continue;
          let clear = true;
          for (let yy = y - 1; yy <= y + bh && clear; yy++)
            for (let xx = x - 1; xx <= x + bw; xx++)
              if (m.grid[yy]?.[xx] !== 0 || nearRoad(xx + 0.5, yy + 0.5, 3.2)) {
                clear = false;
                break;
              }
          if (clear) spot = { x, y, score };
        }
      if (!spot) throw Error('No ground for the Hallowmere’s ' + kind + ' near ' + tx + ',' + ty);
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
    // The turf hut and sluice house occupy two small footprints beside the roads.
    // Their painted roofs and waterworks live in hallowmere-sites.js.
    m.hallowmereBuildings = [
      { kind: 'turfHut', landmark: 'hm_fells-landmark-2', x: 27, y: 73, w: 2, h: 2 },
      { kind: 'sluiceHouse', landmark: 'hm_fells-landmark-3', x: 83, y: 76, w: 2, h: 2 }
    ];
    for (const { x, y, w, h } of m.hallowmereBuildings)
      for (let yy = y; yy < y + h; yy++)
        for (let xx = x; xx < x + w; xx++) {
          m.grid[yy][xx] = 1;
          m._ubStructureSet.add(xx + ',' + yy);
        }
    // Landmarks, the road gate, the rest, the four caches.
    anchors.forEach(([x, y], i) => {
      m.landmarks.push({ id: 'hm_fells-landmark-' + i, name: anchorNames[i], x, y });
      m.objects.push({
        id: 'hm_fells-cache-' + i,
        type: 'chest',
        x: x + 2,
        y: y + 2,
        label: i === 2 ? 'The pickers’ strongbox' : 'A traveller’s cache',
        loot: true,
        gold: 25 + LEVEL * 3,
        items: []
      });
    });
    for (const s of stations) m.landmarks.push({ id: 'hm-station-' + s.id, name: s.name, x: s.at[0], y: s.at[1] });
    m.objects.push({
      id: 'ub-road-ub_border',
      type: 'exit',
      to: 'ub_border',
      x: gate[0] + 0.5,
      y: gate[1] + 0.5,
      label: 'Road to The Grey Borderlands',
      routeRole: 'side'
    });
    m.landmarks.push({
      id: 'ub-road-ub_border-mark',
      name: 'Road to The Grey Borderlands',
      x: gate[0] + 0.5,
      y: gate[1] + 0.5
    });
    m.props.push({ type: 'torch', x: gate[0] - 1.5, y: gate[1] - 1.5 });
    m.objects.push({ id: 'hm_fells-rest', type: 'rest', x: 56.5, y: 46.5, label: 'The Cairnwatch watch-fire' });
    m.landmarks.push({ id: 'hm_fells-shelter', name: 'Cairnwatch', x: 56.5, y: 46.5 });
    // The abbey door, shut until the reeve has heard what the milestone says.
    m.objects.push({
      id: 'hm_abbey-door',
      type: 'exit',
      to: 'hm_abbey',
      x: door[0],
      y: door[1],
      label: 'The Founders’ Abbey',
      requires: C.HALLOWMERE.doorFlag,
      locked:
        'The causeway gate is chained from the camp side. Reeve Halla Durn in Cairnwatch has the key. She wants to know what is taking her road before she opens it.',
      routeRole: 'side'
    });
    m.landmarks.push({ id: 'hm_abbey-landmark', name: 'The Founders’ Abbey', x: door[0], y: door[1] });
    m.props.push({ type: 'torch', x: door[0] - 1.5, y: door[1] - 1.5 });
    // Things the quests read. They stand in the world from the start; what they say
    // depends on the quest (hallowmere-story.js).
    const lore = (id, x, y, label, hmKind) =>
      m.objects.push({ id, type: 'lore', x, y, label, hmKind, hmStory: true });
    lore('hm-milestone', 78.5, 51.5, 'The drowned milestone', 'milestone');
    stations.forEach((s, i) => lore('hm-lamp-' + i, s.lamp[0], s.lamp[1], 'A cold waystation lamp', 'lamp'));
    lore('hm-handbell', anchors[0][0] - 3, anchors[0][1] + 1, 'Something bright in the reeds', 'handbell');
    lore('hm-ledger', anchors[2][0] - 2, anchors[2][1] - 2, 'The pickers’ tally book', 'ledger');
    // Signposts at the forks (signposts.js gives each its arms along the road).
    const sign = (id, x, y, label, text) => m.objects.push({ id, type: 'sign', x, y, label, text });
    sign('hm-sign-west', 22.5, 44.5, 'The east road', 'East: Cairnwatch. West: the Grey Borderlands.');
    sign('hm-sign-north', 59.5, 26.5, 'The Reed Waystation', 'West: the Reedbeds. East: the founders’ quay. South: Cairnwatch.');
    sign('hm-sign-south', 57.5, 70.5, 'The moor fork', 'West: the pickers’ camp. East: the sluice house. North: Cairnwatch.');
    sign('hm-sign-causeway', 72.5, 51.5, 'The causeway', 'East: the Founders’ Abbey. West: Cairnwatch.');
    // The people of Cairnwatch.
    const npc = (id, who, x, y) => m.actors.push({ id, type: 'npc', npc: who, x, y, face: 1, step: 0 });
    npc('hm-reeve', 'hm_reeve', 54.5, 45.5);
    npc('hm-cadoc', 'hm_cadoc', 54.5, 52.5);
    npc('hm-sutler', 'hm_sutler', 61.5, 46.5);
    npc('hm-serjeant', 'hm_serjeant', 63.5, 50.5);
    npc('hm-wren', 'hm_wren', 58.5, 55.5);
    npc('hm-edda', 'hm_edda', 59.5, 43.5);
    // Foes. Each pack names the look it borrows and the Hallowmere foe it is
    // (`variant`, applied by hallowmere-foes.js in place of the regional roster).
    const kinds = {
      walker: ['shambler', 'hm_walker'],
      stalker: ['shambler', 'hm_stalker'],
      founder: ['listener', 'hm_founder'],
      hauler: ['guard', 'hm_hauler'],
      cantor: ['listener', 'hm_cantor'],
      picker: ['guard', 'hm_picker']
    };
    const packs = [
      [22, 30, ['stalker', 'walker']],
      [36, 14, ['stalker', 'stalker', 'walker']],
      [14, 20, ['walker', 'stalker']],
      [70, 14, ['founder', 'walker']],
      [76, 30, ['walker', 'founder', 'walker']],
      [36, 34, ['walker', 'walker']],
      [84, 58, ['hauler', 'walker']],
      [76, 66, ['founder', 'walker', 'cantor']],
      [88, 40, ['hauler', 'founder']],
      [40, 82, ['picker', 'picker']],
      [20, 66, ['picker', 'picker', 'picker']],
      [16, 80, ['picker', 'picker']],
      [66, 84, ['walker', 'stalker']],
      [28, 56, ['walker', 'stalker']],
      [90, 70, ['hauler', 'cantor']]
    ];
    packs.forEach(([x, y, list], i) =>
      list.forEach((k, j) => {
        const base = { x: x + j * 1.7 + 0.5, y: y + (j % 2 ? 1.5 : -0.5) };
        let p = null;
        for (let r = 0; r <= 4 && !p; r++)
          for (let a = 0; a < (r ? 8 : 1) && !p; a++) {
            const q = {
              x: Math.floor(base.x + Math.cos((a * Math.PI) / 4) * r) + 0.5,
              y: Math.floor(base.y + Math.sin((a * Math.PI) / 4) * r) + 0.5
            };
            if (
              C.canStand(m, q.x, q.y) &&
              !inFort(q.x, q.y, 6) &&
              d(q.x, q.y, [gate[0], gate[1]]) > 10 &&
              m.actors.every(o => Math.hypot(o.x - q.x, o.y - q.y) > 1.2)
            )
              p = q;
          }
        if (!p) return;
        m.actors.push({
          id: 'hm_fells-patrol-' + i + '-' + j,
          type: kinds[k][0],
          variant: kinds[k][1],
          ...p,
          roamer: true,
          patrol: true
        });
      })
    );
    C.MAPS[m.id] = m;
    return m;
  }
  const region = fells();
  /** Regions beside the six Unburied ones, for the map window's list of roads. */
  C.EXTRA_REGIONS = [...(C.EXTRA_REGIONS || []), { id: 'hm_fells', name: 'The Hallowmere', links: ['ub_border'] }];
  C.HALLOWMERE.stations = stations.map(s => ({ id: s.id, name: s.name, x: s.at[0], y: s.at[1] }));
  C.HALLOWMERE.fort = { ...fort };
  C.HALLOWMERE.anchors = anchors.map(([x, y], i) => ({ x, y, name: anchorNames[i] }));

  // ------------------------------------------------------------------ the east gate
  // The Grey Borderlands gain an east road and its gate. The road swings south of
  // the farm that stands east of the lantern; nothing that was there moves.
  {
    const w = C.MAPS[C.HALLOWMERE.from],
      at = [103, 48],
      mid = [80, 52];
    if (!w) throw Error('The Hallowmere needs the Grey Borderlands');
    w.roads.push(road([[at[0] + 0.5, at[1] + 0.5], mid, [56.5, 48.5]], 3.7));
    // Trees the Borderlands grew before this road existed give way to it (the
    // rule region() applies to its own roads); terrain.js reopens their cells.
    const line = w.roads.at(-1);
    w.props = w.props.filter(p => {
      if (p.type !== 'tree' || (roadDistance(p.x, p.y, line) >= 4.5 && d(p.x, p.y, at) >= 6)) return true;
      const x = Math.floor(p.x),
        y = Math.floor(p.y);
      if (w.grid[y]?.[x] === 1) w.grid[y][x] = 0;
      return false;
    });
    w.objects.push({
      id: 'ub-road-hm_fells',
      type: 'exit',
      to: 'hm_fells',
      x: at[0] + 0.5,
      y: at[1] + 0.5,
      label: 'Road to The Hallowmere',
      requires: C.HALLOWMERE.roadFlag,
      locked:
        'A toll-bar is chained across the east road, with a board nailed to it: “Closed by order of the returned city’s court, until the court has settled who may use the roads.” Settle the matter of the Unburied City first.',
      routeRole: 'side'
    });
    w.landmarks.push({
      id: 'ub-road-hm_fells-mark',
      name: 'Road to The Hallowmere',
      x: at[0] + 0.5,
      y: at[1] + 0.5
    });
    w.props.push({ type: 'torch', x: at[0] - 1.5, y: at[1] - 1.5 });
    w.objects.push({
      id: 'hm-sign-borderlands',
      type: 'sign',
      // North of the east road, clear of the caravan road that runs south of it:
      // a sign between two roads reads the wrong one.
      x: 85.5,
      y: 48.5,
      label: 'The east road',
      text: 'East: the Hallowmere and the camp at Cairnwatch. The founders’ road, the old people called it.'
    });
  }

  // ------------------------------------------------------------------ the abbey
  // Two floors on the six-room template the Unburied expeditions use. The
  // generator moves everything into fresh rooms for each run.
  const floors = [
    {
      id: 'hm_abbey',
      name: 'The Founders’ Abbey · The Drowned Cloister',
      danger: LEVEL,
      rooms: ['The night stair', 'The chapter house', 'The pattern loft', 'The water gate', 'The cloister walk', 'The lower sluice']
    },
    {
      id: 'hm_abbey_depths',
      name: 'The Founders’ Abbey · The Bell Pit',
      danger: LEVEL + 1,
      rooms: ['The mould store', 'The furnace hall', 'The tuning gallery', 'The pit stair', 'The casting floor', 'The bell pit']
    }
  ];
  const base = C.MAPS.ab_hospice;
  if (!base) throw Error('The Hallowmere needs the six-room template');
  floors.forEach((f, n) => {
    const m = {
      ...base,
      id: f.id,
      name: f.name,
      theme: n ? 'mill' : 'monastery',
      afterbell: false,
      storyChapter: true,
      hallowmere: true,
      areaLevel: f.danger,
      danger: f.danger,
      grid: base.grid.map(r => Array.from(r)),
      ground: base.ground.map(r => Array.from(r)),
      rooms: base.rooms.map(r => ({ ...r })),
      props: base.props.map(p => ({ ...p })),
      objects: [],
      actors: [],
      landmarks: base.rooms.map((r, i) => ({
        id: f.id + '-' + (i + 1),
        name: f.rooms[i],
        x: r.x + r.w / 2,
        y: r.y + r.h / 2
      })),
      sanctuaries: [{ x: 12, y: 32, r: 5 }],
      spawn: { x: 12, y: 32 }
    };
    const add = (id, type, x, y, label, extra = {}) => m.objects.push({ id, type, x, y, label, ...extra });
    add('return', 'exit', 12, 35, n ? 'Return to the cloister' : 'Return to the causeway', {
      to: n ? 'hm_abbey' : 'hm_fells',
      routeRole: 'back'
    });
    add(f.id + '-rest', 'rest', 8, 30, 'A sheltered candle');
    if (!n)
      add('hm_abbey-down', 'exit', 55, 34, 'Descend to the bell pit', {
        to: 'hm_abbey_depths',
        routeRole: 'forward',
        requires: 'hm_pattern_found',
        locked:
          'The sluice gate over the pit stair is shut, and the Sluice Warden has its wheel. The pattern loft is on this floor; find what the founders kept there first.'
      });
    add(f.id + '-cache', 'chest', 31, 9, n ? 'The founders’ strongbox' : 'A sealed reliquary', {
      gold: 45,
      items: [n ? 'hm_founder_gauntlets' : 'hm_founder_cowl'],
      loot: false,
      level: f.danger
    });
    const foe = (i, k, x, y, extra = {}) =>
      m.actors.push({
        id: f.id + '-foe-' + i,
        type: { hm_walker: 'shambler', hm_stalker: 'shambler', hm_founder: 'listener', hm_hauler: 'guard', hm_cantor: 'listener' }[k],
        variant: k,
        x,
        y,
        patrol: i % 2 === 0,
        ...extra
      });
    const roster = n
      ? ['hm_hauler', 'hm_founder', 'hm_walker', 'hm_cantor', 'hm_founder', 'hm_hauler', 'hm_walker', 'hm_stalker']
      : ['hm_walker', 'hm_founder', 'hm_stalker', 'hm_walker', 'hm_hauler', 'hm_cantor', 'hm_walker', 'hm_founder'];
    [
      [10, 10],
      [33, 10],
      [53, 10],
      [30, 30],
      [54, 29],
      [35, 13],
      [12, 13],
      [51, 13]
    ].forEach(([x, y], i) => foe(i, roster[i], x, y));
    if (!n) {
      // The pattern loft (the third upper room): the book, and the warden who keeps it.
      add('hm-pattern-book', 'lore', 55, 9, 'The founders’ pattern book', { hmKind: 'book', hmStory: true });
      m.actors.push({
        id: 'hm-sluice-warden',
        type: 'guard',
        variant: 'hm_sluice_warden',
        elite: true,
        x: 52,
        y: 8
      });
    } else {
      add('hm-witness-bell', 'lore', 58, 31, 'The witness bell', { hmKind: 'bell', hmStory: true });
      m.actors.push({ id: 'boss-hm_abbot', type: 'hm_abbot', behavior: 'warden', boss: true, x: 55, y: 31 });
    }
    C.MAPS[f.id] = m;
  });
  region.objects.find(o => o.id === 'hm_abbey-door').floors = floors.map(f => f.id);
})();
