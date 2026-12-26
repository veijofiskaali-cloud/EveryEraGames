'use strict';
(() => {
  const C = Cleric,
    m = C.MAPS.village;
  const inside = (o, pad = 0) =>
    o.x >= 29 - pad && o.x <= 66 + pad && o.y >= 25 - pad && o.y <= 61 + pad;
  const oldBuildings = m.props.filter(
    o => o.type === 'building' && o.x >= 28 && o.x < 69 && o.y >= 25 && o.y < 62
  );
  // Remove the old building footprints as well as their pictures. Country roads,
  // distant settlements and all dungeon entrances retain their existing identities.
  for (const b of oldBuildings)
    for (let y = Math.floor(b.y); y < b.y + b.h; y++)
      for (let x = Math.floor(b.x); x < b.x + b.w; x++)
        if (m.grid[y]?.[x] !== undefined) m.grid[y][x] = 0;
  m.props = m.props.filter(
    o => !oldBuildings.includes(o) && !(inside(o, 1) && ['tree', 'torch', 'crate'].includes(o.type))
  );
  for (let y = 25; y <= 61; y++)
    for (let x = 29; x <= 66; x++) {
      m.grid[y][x] = 0;
      m.ground[y][x] = 0;
    }
  m.town = { x: 30, y: 26, w: 36, h: 35 };
  m.spawn = { x: 44, y: 49 };
  const buildings = [
    { id: 'bellhollow-chapel', kind: 'chapel', x: 33, y: 28, w: 7, h: 6 },
    { id: 'bellhollow-forge', kind: 'forge', x: 51, y: 29, w: 6, h: 6 },
    { id: 'bellhollow-bell', kind: 'tower', x: 45, y: 33, w: 4, h: 4 },
    { id: 'bellhollow-store', kind: 'store', x: 54, y: 40, w: 6, h: 5 },
    { id: 'bellhollow-west-house', kind: 'house', x: 32, y: 38, w: 5, h: 4 },
    { id: 'bellhollow-south-house', kind: 'house', x: 32, y: 51, w: 6, h: 5 },
    { id: 'bellhollow-inn', kind: 'house', x: 52, y: 53, w: 7, h: 5 }
  ];
  for (const b of buildings) m.props.push({ type: 'building', ...b });
  function road(points, width = 3, surface = 1) {
    m.roads.push({ points, width, surface });
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i],
        steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let j = 0; j <= steps; j++) {
        const x = ax + ((bx - ax) * j) / steps,
          y = ay + ((by - ay) * j) / steps;
        for (let yy = Math.floor(y - width / 2); yy <= y + width / 2; yy++)
          for (let xx = Math.floor(x - width / 2); xx <= x + width / 2; xx++)
            if (m.grid[yy]?.[xx] !== undefined) {
              m.grid[yy][xx] = 0;
              m.ground[yy][xx] = surface;
            }
      }
    }
  }
  // The four streets meet at an open square. Branches finish at the visible front
  // of each service building; collision footprints are applied after paving.
  road(
    [
      [44, 64],
      [44, 49],
      [44, 41],
      [43.5, 23]
    ],
    4
  );
  road(
    [
      [27, 46.5],
      [41, 46.5],
      [49, 46.5],
      [68, 49.5]
    ],
    4
  );
  road(
    [
      [40, 46],
      [40.5, 37.5],
      [36.5, 36]
    ],
    3
  );
  road(
    [
      [48, 46],
      [55.5, 38.5],
      [58, 37]
    ],
    3
  );
  road(
    [
      [49, 49.5],
      [57, 49.5],
      [60.5, 52],
      [59.5, 56.5]
    ],
    3
  );
  road(
    [
      [66.5, 49.5],
      [70, 49.5]
    ],
    4,
    2
  );
  for (const r of m.roads)
    if (r.points[0]?.[0] === 56 && r.points[0]?.[1] === 48) r.points[0] = [66.5, 49.5];
  for (let y = 40; y <= 53; y++)
    for (let x = 40; x <= 52; x++)
      if (((x - 46) / 7) ** 2 + ((y - 47) / 7.5) ** 2 < 1) m.ground[y][x] = 1;
  for (const b of buildings)
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) m.grid[y][x] = 1;
  const npcPositions = {
    mara: [44, 45],
    hester: [55.5, 38.5],
    tomas: [47, 43.5],
    rowan: [33.5, 46.5],
    nella: [57, 49.5],
    elian: [40.5, 37.5]
  };
  for (const [npc, [x, y]] of Object.entries(npcPositions)) {
    const actor = m.actors.find(a => a.npc === npc);
    if (actor) Object.assign(actor, { x, y });
  }
  const objectPositions = {
    'chapel-shrine': [40.5, 40],
    well: [48.5, 49],
    'grave-names': [35.5, 36],
    'bell-inscription': [48.5, 39],
    'sign-bellhollow': [41, 52],
    'inn-door': [59.5, 56.5],
    'sign-wayfarer-inn': [60.5, 59],
    'sign-orchard': [63.5, 51.5]
  };
  for (const [id, [x, y]] of Object.entries(objectPositions)) {
    const o = m.objects.find(o => o.id === id);
    if (o) Object.assign(o, { x, y });
  }
  const landmark = m.landmarks.find(o => o.id === 'bellhollow');
  if (landmark) Object.assign(landmark, { name: 'Bellhollow · market square', x: 44, y: 47 });
  const innMark = m.landmarks.find(o => o.id === 'wayfarer-inn');
  if (innMark) Object.assign(innMark, { x: 59.5, y: 56.5 });
  m.villageGates = [
    {
      id: 'west',
      name: 'Burial-road gate',
      axis: 'y',
      fixed: 29,
      start: 43,
      end: 49,
      x: 29.5,
      y: 46.5,
      directions:
        'West: follow the burial road to the old cemetery crypt. South-west: the Rootbound Wood and crofters’ fields.'
    },
    {
      id: 'north',
      name: 'North-road gate',
      axis: 'x',
      fixed: 25,
      start: 40,
      end: 46,
      x: 43.5,
      y: 25.5,
      directions:
        'North: the old northern road and ruined farm. The eastern bridge leads onward to Riverford and Hillwatch.'
    },
    {
      id: 'east',
      name: 'Riverford gate',
      axis: 'y',
      fixed: 66,
      start: 46,
      end: 52,
      x: 66.5,
      y: 49.5,
      directions:
        'East: cross the bridge to Riverford. Turn north for Hillwatch and the monastery, south for the mill and floodworks.'
    },
    {
      id: 'south',
      name: 'Meadow-road gate',
      axis: 'x',
      fixed: 61,
      start: 40,
      end: 47,
      x: 44,
      y: 61.5,
      directions:
        'South: the meadow, pilgrim’s way and old quarry. The orchard path branches east beyond the wall.'
    }
  ];
  const gates = m.villageGates;
  function wallCell(x, y, axis) {
    const gate = gates.find(
      g =>
        g.axis === axis &&
        g.fixed === (axis === 'x' ? y : x) &&
        (axis === 'x' ? x : y) >= g.start &&
        (axis === 'x' ? x : y) <= g.end
    );
    if (gate) return;
    const gatePost = gates.some(
      g =>
        g.axis === axis &&
        g.fixed === (axis === 'x' ? y : x) &&
        [g.start - 1, g.end + 1].includes(axis === 'x' ? x : y)
    );
    m.grid[y][x] = 1;
    m.props.push({
      type: 'palisade',
      x: x + 0.5,
      y: y + 0.5,
      axis,
      length: 1,
      height: gatePost ? 82 : 64,
      gatePost
    });
  }
  for (let x = 29; x <= 66; x++) {
    wallCell(x, 25, 'x');
    wallCell(x, 61, 'x');
  }
  for (let y = 26; y < 61; y++) {
    wallCell(29, y, 'y');
    wallCell(66, y, 'y');
  }
  for (const [x, y, corner] of [
    [29.5, 25.5, 'nw'],
    [66.5, 25.5, 'ne'],
    [29.5, 61.5, 'sw'],
    [66.5, 61.5, 'se']
  ]) {
    const p = m.props.find(p => p.type === 'palisade' && p.x === x && p.y === y);
    if (p) Object.assign(p, { axis: 'corner', corner });
  }
  for (const g of gates) {
    const sign = { west: [32, 44], north: [46.5, 28], east: [63, 47], south: [47.5, 58] }[g.id];
    m.objects.push({
      id: 'village-gate-sign-' + g.id,
      type: 'sign',
      x: sign[0],
      y: sign[1],
      label: g.name,
      text: g.directions
    });
    m.landmarks.push({ id: 'village-gate-' + g.id, name: g.name, x: g.x, y: g.y });
  }
  for (const [x, y] of [
    [42, 43],
    [49, 46],
    [37, 36],
    [57, 37],
    [55, 48],
    [63, 58],
    [31, 43],
    [31, 50],
    [40, 27],
    [47, 27],
    [64, 46],
    [64, 53],
    [40, 59],
    [48, 59]
  ])
    m.props.push({ type: 'torch', x, y });
  // A safer settlement includes its streets and arrival square. Roaming hostiles
  // stay in the countryside; the player still walks through actual gates to leave.
  m.actors = m.actors.filter(a => a.type === 'npc' || !inside(a, 4));
  m.villageLayout = {
    revision: 1,
    spawn: { ...m.spawn },
    square: { x: 40, y: 40, w: 13, h: 14 },
    bounds: { x: 29, y: 25, w: 38, h: 37 },
    buildings: buildings.map(b => ({ ...b })),
    firstGuide: 'mara'
  };
  // Keep old save data intact. Only a position now inside a moved house or wall
  // needs relocation, and only to the nearest physically reachable clear tile.
  function nearestClear(p) {
    if (C.canStand(m, p.x, p.y)) return p;
    const choices = [];
    for (let dy = -8; dy <= 8; dy++)
      for (let dx = -8; dx <= 8; dx++) {
        const q = { x: Math.floor(p.x) + dx + 0.5, y: Math.floor(p.y) + dy + 0.5 };
        if (C.canStand(m, q.x, q.y)) choices.push(q);
      }
    choices.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    return choices.find(q => C.route(m, m.spawn, q).length) || { ...m.spawn };
  }
  const migrate = C.migrateWorldSave;
  C.migrateWorldSave = function (save) {
    let s = migrate(save);
    const player = s.area === 'village' ? nearestClear(s.player) : null,
      checkpoint = s.world?.village?.checkpoint,
      rest = checkpoint ? nearestClear(checkpoint) : null;
    if ((player && player !== s.player) || (rest && rest !== checkpoint)) {
      s = JSON.parse(JSON.stringify(s));
      if (player) {
        s.player.x = player.x;
        s.player.y = player.y;
      }
      if (rest) s.world.village.checkpoint = rest;
    }
    return s;
  };
})();
