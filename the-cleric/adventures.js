'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    near = (a, b, r = 3) => Math.hypot(a.x - b.x, a.y - b.y) <= r,
    // Review T-08: only the article is lowered; place names keep their capital.
    lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
  const definitions = [
    {
      id: 'orchard',
      title: 'The ash among the hives',
      giverId: 'sera',
      area: 'ash_orchard',
      start: 'orchardRequest',
      done: 'orchardRestored',
      ready: f => f.orchardSpring,
      available: f => f.maraIntro,
      prerequisiteHint: 'Speak to Mara, then ask Sera about the orchard.',
      reward: 'Choose Mender’s Wraps or Smoke-iron Gauntlets. 80 XP, 35 gold.',
      directions:
        'Follow the orchard south to the old smokehouse, beside the low eastern road. Clear the three hives and release the spring.',
      xp: 80,
      gold: 35
    },
    {
      id: 'ferry',
      title: 'The floodworks below Riverford',
      giverId: 'branna',
      area: 'floodworks',
      start: 'ferryRequest',
      done: 'ferryRestored',
      ready: f => f.ferryRescued,
      available: f => f.orchardRestored || f.confession,
      prerequisiteHint: 'Restore Sera’s orchard or learn Tomas’s confession, then speak to Branna.',
      reward: 'Riverward Treads. Permanent +8 maximum vitality. 170 XP, 65 gold.',
      directions:
        'The floodworks stair is on the east bank, south-east of Riverford. Close the inlet, open the spillway, then drain the cells.',
      xp: 170,
      gold: 65
    },
    {
      id: 'watch',
      title: 'Three lights for the watch',
      giverId: 'garran',
      area: 'watchfort',
      start: 'watchRequest',
      done: 'watchRestored',
      ready: f => f.watchGuardianDefeated,
      available: f => f.ferryRestored && f.graveDefeated,
      prerequisiteHint:
        'Restore the ferry and defeat the Grave Warden, then ask Garran about the watch.',
      reward: 'Greaves of the Watch. Permanent +10 maximum devotion. 220 XP, 80 gold.',
      directions:
        'Ask Tomas for the beacon sequence before leaving. The stair into the abandoned watch lies west of Hillwatch, off the northern road.',
      xp: 220,
      gold: 80
    },
    {
      id: 'testimony',
      title: 'Those who were not counted',
      giverId: 'elian',
      area: 'unwritten_archive',
      start: 'testimonyRequest',
      done: 'testimonyReturned',
      ready: f => f.testimonyOne && f.testimonyTwo && f.testimonyThree && f.testimonyReleased,
      available: f => f.watchRestored && f.archiveRead,
      prerequisiteHint: 'Restore the watch and read the original covenant, then speak to Elian.',
      reward: 'Choose the Witness Seal or Unbound Litany. 300 XP, 100 gold.',
      directions:
        'A concealed stair leaves the Pilgrim’s recess in the Forbidden Archive. Recover three depositions. Their testimony can release the bound archivist without another death.',
      xp: 300,
      gold: 100
    }
  ];
  C.ADVENTURES = {
    revision: 1,
    quests: definitions.map(({ ready, available, ...q }) => q),
    areas: definitions.map(q => q.area)
  };
  Object.assign(C.ITEMS, {
    menders_wraps: {
      name: 'Mender’s Wraps',
      slot: 'hands',
      tier: 'relic',
      armor: 1,
      mendBonus: 7,
      faith: 8,
      desc: 'Sera’s clean linen, stitched with a prayer. Mend restores seven additional vitality.'
    },
    smoke_iron_gauntlets: {
      name: 'Smoke-iron Gauntlets',
      slot: 'hands',
      tier: 'relic',
      armor: 3,
      stagger: 0.12,
      health: 5,
      desc: 'The smokehouse keeper’s iron gloves. Successful mace strikes stagger enemies for longer.'
    },
    riverward_treads: {
      name: 'Riverward Treads',
      slot: 'boots',
      tier: 'relic',
      armor: 3,
      health: 10,
      guardBonus: 0.05,
      desc: 'Branna’s ferrymen wore these on wet timbers. Guard prevents an additional five percent of incoming damage.'
    },
    watch_greaves: {
      name: 'Greaves of the Watch',
      slot: 'legs',
      tier: 'relic',
      armor: 4,
      faith: 15,
      health: 8,
      desc: 'Garran restores the watch’s engraved leg plates. They protect the knees and thighs.'
    },
    witness_seal: {
      name: 'The Witness Seal',
      slot: 'amulet',
      tier: 'relic',
      faith: 20,
      spellPower: 8,
      desc: 'Three people refused the altered covenant. Their recorded words add eight ritual damage.'
    },
    unbound_litany: {
      name: 'The Unbound Litany',
      slot: 'amulet',
      tier: 'relic',
      health: 18,
      mendBonus: 10,
      guardBonus: 0.04,
      desc: 'A prayer with room for refusal. Mend restores ten additional vitality and guarding prevents four percent more damage.'
    }
  });
  Object.assign(C.bosses, {
    ash_cantor: {
      name: 'The Ash Cantor',
      hp: 185,
      damage: 11,
      xp: 75,
      color: '#b59c68',
      phaseText: 'Leave the ash marks. Strike while the cantor recovers.'
    },
    flood_reeve: {
      name: 'The Flood Reeve',
      hp: 340,
      damage: 15,
      xp: 115,
      color: '#859d93',
      phaseText: 'Step across the chain’s path. Keep inside the toll’s outer ring.'
    },
    watch_marshal: {
      name: 'The Unrelieved Marshal',
      hp: 455,
      damage: 18,
      xp: 160,
      color: '#9b9a80',
      phaseText: 'Guard the sweep, then close the distance when the outer ring appears.'
    },
    bound_archivist: {
      name: 'The Bound Archivist',
      hp: 590,
      damage: 20,
      xp: 200,
      color: '#a08b62',
      phaseText:
        'Bolts, a hollow toll, then crossing light. The three depositions offer another solution.'
    }
  });
  function make(id, name, w, h, theme, spawn, level) {
    return {
      id,
      name,
      w,
      h,
      theme,
      spawn,
      grid: Array.from({ length: h }, () => Array(w).fill(1)),
      ground: Array.from({ length: h }, () => new Uint8Array(w).fill(theme === 'forest' ? 0 : 1)),
      objects: [],
      actors: [],
      props: [],
      rooms: [],
      landmarks: [],
      sanctuaries: [],
      adventure: true,
      areaLevel: level,
      danger: level
    };
  }
  function carve(m, x, y) {
    if (x > 1 && y > 1 && x < m.w - 2 && y < m.h - 2) m.grid[y][x] = 0;
  }
  function room(m, x, y, w, h, name, round = false) {
    m.rooms.push({ x, y, w, h });
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++)
        if (
          !round ||
          ((xx + 0.5 - x - w / 2) / (w / 2)) ** 2 + ((yy + 0.5 - y - h / 2) / (h / 2)) ** 2 < 1.15
        )
          carve(m, xx, yy);
    m.landmarks.push({ id: m.id + '-room' + m.rooms.length, name, x: x + w / 2, y: y + h / 2 });
    if (m.theme !== 'forest')
      m.props.push(
        { type: 'torch', x: x + 2, y: y + 2 },
        { type: 'torch', x: x + w - 3, y: y + h - 3 }
      );
  }
  function lane(m, points, width = 3) {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1],
        [bx, by] = points[i],
        n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let j = 0; j <= n; j++) {
        const x = Math.floor(ax + ((bx - ax) * j) / n),
          y = Math.floor(ay + ((by - ay) * j) / n);
        for (let dy = -Math.floor(width / 2); dy <= Math.floor(width / 2); dy++)
          for (let dx = -Math.floor(width / 2); dx <= Math.floor(width / 2); dx++)
            carve(m, x + dx, y + dy);
      }
    }
  }
  function object(m, id, type, x, y, label, extra = {}) {
    m.objects.push({ id, type, x, y, label, ...extra });
  }
  function encounter(m, id, x, y, types) {
    types.forEach((type, i) =>
      m.actors.push({
        id: m.id + '-' + id + '-' + i,
        type,
        x: x + [-1.5, 1.5, 0][i % 3],
        y: y + [0, 1.5, -1.5][i % 3],
        patrol: i === 0
      })
    );
  }
  function boss(m, type, behavior, x, y) {
    m.actors.push({ id: 'boss-' + type, type, behavior, boss: true, x, y });
  }
  function entry(m, back, label) {
    object(m, 'return', 'exit', m.spawn.x, m.spawn.y + 1, label, { to: back, routeRole: 'back' });
    object(m, m.id + '-rest', 'rest', m.spawn.x - 2, m.spawn.y - 2, 'A sheltered roadside candle');
    m.sanctuaries.push({ x: m.spawn.x, y: m.spawn.y, r: 5 });
  }
  function finish(m) {
    C.MAPS[m.id] = m;
    return m;
  }

  // A broad, looping orchard. Hives lie on three branches around the dry spring.
  let m = make('ash_orchard', 'The Ash Orchard', 56, 48, 'forest', { x: 9, y: 40 }, 2);
  room(m, 3, 32, 14, 13, 'The smokehouse yard', true);
  room(m, 4, 16, 16, 13, 'The western hives', true);
  room(m, 22, 26, 14, 14, 'The burned rows', true);
  room(m, 39, 29, 13, 14, 'The eastern hives', true);
  room(m, 37, 5, 16, 17, 'The choked spring', true);
  room(m, 19, 5, 14, 13, 'The old fruit store', true);
  room(m, 4, 3, 12, 10, 'The beekeeper’s shelter', true);
  lane(
    m,
    [
      [9, 39],
      [10, 24],
      [12, 9],
      [25, 11],
      [44, 13],
      [46, 35],
      [29, 33],
      [10, 24]
    ],
    3
  );
  lane(
    m,
    [
      [29, 33],
      [28, 20],
      [26, 11]
    ],
    3
  );
  entry(m, 'village', 'Return to Sera’s orchard');
  for (const [id, x, y] of [
    ['orchardHiveWest', 10, 22],
    ['orchardHiveEast', 45, 35],
    ['orchardHiveNorth', 25, 10]
  ])
    object(m, id, 'lore', x, y, 'Clear the choked hive', { adventureAction: 'hive', flag: id });
  object(m, 'orchard-spring', 'valve', 46, 9, 'Release the orchard spring', {
    adventureAction: 'orchardSpring'
  });
  object(m, 'smokehouse-ledger', 'lore', 8, 7, 'The smokehouse keeper’s note', {
    title: 'Smoke before flame',
    text: 'The ash is packed into the hive mouths. Clear a passage before opening the spring. Flooding closed hives would drown what is still alive.'
  });
  object(m, 'orchard-cache', 'chest', 31, 35, 'The beekeeper’s store', {
    gold: 20,
    items: [],
    loot: true,
    level: 2
  });
  encounter(m, 'western', 12, 24, ['rat', 'shambler', 'rat']);
  encounter(m, 'rows', 29, 31, ['shambler', 'rat']);
  encounter(m, 'eastern', 44, 34, ['fire', 'shambler']);
  encounter(m, 'store', 26, 13, ['guard', 'rat']);
  encounter(m, 'spring', 42, 19, ['shambler', 'fire']);
  boss(m, 'ash_cantor', 'candle', 45, 12);
  for (const [x, y] of [
    [5, 35],
    [17, 18],
    [22, 29],
    [34, 35],
    [48, 32],
    [40, 7],
    [29, 7],
    [8, 4]
  ])
    m.props.push({ type: 'tree', x, y, seed: x * 7 + y });
  finish(m);

  // Three dry arms around a continuous canal. The valves are a safe, signposted sequence.
  m = make('floodworks', 'The Riverford Floodworks', 62, 54, 'mill', { x: 8, y: 46 }, 5);
  room(m, 3, 39, 13, 12, 'The maintenance landing');
  room(m, 3, 22, 15, 11, 'The inlet house');
  room(m, 4, 4, 15, 12, 'The spillway control');
  room(m, 24, 4, 14, 14, 'The pressure gallery');
  room(m, 43, 4, 15, 14, 'The reeve’s chamber');
  room(m, 43, 25, 15, 12, 'The flooded cells');
  room(m, 24, 39, 15, 12, 'The workers’ store');
  lane(
    m,
    [
      [8, 45],
      [9, 28],
      [10, 10],
      [30, 10],
      [49, 10],
      [50, 30],
      [50, 45],
      [30, 45],
      [8, 45]
    ],
    3
  );
  lane(
    m,
    [
      [9, 28],
      [30, 28],
      [50, 30]
    ],
    3
  );
  for (let y = 18; y < 39; y++)
    for (let x = 20; x < 40; x++) if (m.grid[y][x] === 1) m.ground[y][x] = 3;
  entry(m, 'village', 'Return to the Riverford bank');
  object(m, 'flood-inlet', 'valve', 10, 27, 'Ⅰ · Close the inlet', {
    adventureAction: 'ferryValve',
    step: 1,
    flag: 'ferryInlet'
  });
  object(m, 'flood-spillway', 'valve', 11, 9, 'Ⅱ · Open the spillway', {
    adventureAction: 'ferryValve',
    step: 2,
    flag: 'ferrySpillway'
  });
  object(m, 'flood-drain', 'valve', 30, 9, 'Ⅲ · Drain the cells', {
    adventureAction: 'ferryValve',
    step: 3,
    flag: 'ferryDrain'
  });
  object(m, 'ferry-prisoners', 'prisoner', 52, 29, 'Release the stranded ferrymen', {
    adventureAction: 'ferryRescue'
  });
  object(m, 'flood-plan', 'lore', 6, 42, 'The floodworks instructions', {
    title: 'Three controls, one current',
    text: 'Ⅰ Close the inlet. Ⅱ Open the spillway. Ⅲ Drain the cells. The reeve keeps the cell keys. A wrong control can be left alone until the earlier step is complete.'
  });
  object(m, 'flood-cache', 'chest', 32, 45, 'The ferrymen’s strongbox', {
    gold: 35,
    items: [],
    loot: true,
    level: 5
  });
  encounter(m, 'inlet', 12, 28, ['guard', 'shambler']);
  encounter(m, 'spillway', 12, 11, ['listener', 'shambler']);
  encounter(m, 'pressure', 31, 12, ['sealer', 'guard']);
  encounter(m, 'gallery', 30, 28, ['shambler', 'listener']);
  encounter(m, 'cells', 49, 31, ['guard', 'shambler']);
  encounter(m, 'store', 30, 43, ['rat', 'rat', 'watcher']);
  boss(m, 'flood_reeve', 'drowned', 50, 10);
  for (const [x, y] of [
    [5, 24],
    [5, 6],
    [25, 6],
    [55, 7],
    [55, 34],
    [26, 41]
  ])
    m.props.push({ type: 'gear', x, y });
  finish(m);

  // A fort with staggered courts and diagonal covered bridges, rather than a room grid.
  m = make('watchfort', 'The Abandoned Watch', 60, 56, 'monastery', { x: 8, y: 47 }, 8);
  room(m, 3, 40, 13, 13, 'The lower stair');
  room(m, 5, 23, 14, 11, 'The muster court');
  room(m, 25, 33, 15, 14, 'The returning beacon');
  room(m, 39, 20, 16, 12, 'The shelter beacon');
  room(m, 24, 5, 14, 13, 'The gathering beacon');
  room(m, 4, 4, 14, 12, 'The signal office');
  room(m, 42, 3, 14, 12, 'The marshal’s watch');
  lane(
    m,
    [
      [8, 47],
      [11, 28],
      [32, 12],
      [49, 9]
    ],
    3
  );
  lane(
    m,
    [
      [11, 28],
      [12, 10],
      [32, 12],
      [47, 26],
      [32, 40],
      [8, 47]
    ],
    3
  );
  lane(
    m,
    [
      [47, 26],
      [49, 9]
    ],
    3
  );
  entry(m, 'village', 'Return to Hillwatch');
  object(m, 'beacon-gather', 'rest', 31, 11, 'Ⅰ · Gathering beacon', {
    adventureAction: 'beacon',
    step: 1,
    flag: 'watchBeaconGather'
  });
  object(m, 'beacon-shelter', 'rest', 47, 25, 'Ⅱ · Shelter beacon', {
    adventureAction: 'beacon',
    step: 2,
    flag: 'watchBeaconShelter'
  });
  object(m, 'beacon-return', 'rest', 32, 39, 'Ⅲ · Return beacon', {
    adventureAction: 'beacon',
    step: 3,
    flag: 'watchBeaconReturn'
  });
  object(m, 'watch-record', 'lore', 10, 8, 'The relief roster', {
    title: 'A watch with no relief',
    text: 'The marshal refused to abandon the people behind him. Corven removed the answering signal from the roster. Gathering, shelter, return: the old sequence can finally relieve him.'
  });
  object(m, 'watch-cache', 'chest', 10, 31, 'The watch pay chest', {
    gold: 45,
    items: [],
    loot: true,
    level: 8
  });
  encounter(m, 'muster', 12, 27, ['guard', 'listener', 'shambler']);
  encounter(m, 'office', 11, 11, ['sealer', 'guard']);
  encounter(m, 'gather', 31, 13, ['watcher', 'guard']);
  encounter(m, 'shelter', 48, 27, ['fire', 'listener']);
  encounter(m, 'return', 32, 42, ['guard', 'shambler']);
  encounter(m, 'upper', 46, 11, ['listener', 'guard']);
  object(m, 'watch-oath', 'lore', 48, 7, 'The empty marshal’s post', {
    title: 'The watch waits',
    text: 'Light the three beacons in Tomas’s order. The marshal will answer at the final beacon.'
  });
  finish(m);

  // Radial reading rooms and a central hearing chamber. Evidence replaces the final fight.
  m = make(
    'unwritten_archive',
    'The Archive of Unwritten Names',
    66,
    60,
    'crypt',
    { x: 8, y: 51 },
    12
  );
  room(m, 3, 44, 14, 13, 'The erased index');
  room(m, 5, 22, 14, 12, 'The first witness');
  room(m, 26, 24, 16, 16, 'The hearing chamber', true);
  room(m, 46, 39, 16, 15, 'The second witness');
  room(m, 47, 8, 15, 15, 'The third witness');
  room(m, 24, 4, 16, 13, 'The sealed testimony');
  room(m, 3, 4, 15, 12, 'The copying room');
  lane(
    m,
    [
      [8, 51],
      [11, 28],
      [34, 32],
      [53, 46],
      [54, 15],
      [33, 10],
      [11, 10],
      [11, 28]
    ],
    3
  );
  lane(
    m,
    [
      [34, 32],
      [33, 10]
    ],
    4
  );
  lane(
    m,
    [
      [34, 32],
      [54, 15]
    ],
    3
  );
  entry(m, 'monastery_archive', 'Return to the Forbidden Archive');
  for (const [id, x, y, title, text] of [
    [
      'testimonyOne',
      11,
      26,
      'Deposition Ⅰ · The ferryman',
      'I asked for a safe crossing. I did not promise my children’s obedience. I withdrew my name before the bell was cast.'
    ],
    [
      'testimonyTwo',
      54,
      46,
      'Deposition Ⅱ · The stonecutter',
      'We built the chapel. Our hands on its foundation are witnesses to our work, not signatures on the prior’s covenant.'
    ],
    [
      'testimonyThree',
      54,
      15,
      'Deposition Ⅲ · The first keeper',
      'Every household kept the right to leave. No keeper can speak a later vow on its behalf. The original record must be read aloud.'
    ]
  ])
    object(m, id, 'lore', x, y, title, { adventureAction: 'testimony', flag: id, title, text });
  object(m, 'hearing-lectern', 'lore', 34, 30, 'Read the three depositions to the archivist', {
    adventureAction: 'hearing'
  });
  object(m, 'archive-cache', 'chest', 11, 8, 'The copyist’s sealed coffer', {
    gold: 60,
    items: [],
    loot: true,
    level: 12
  });
  object(m, 'hearing-note', 'lore', 6, 46, 'Elian’s marginal note', {
    title: 'Names are evidence',
    text: 'Recover all three depositions before reading them at the hearing lectern. The archivist is held by an incomplete record. If he dies first, preserve the testimony all the same.'
  });
  encounter(m, 'first', 12, 29, ['guard', 'sealer']);
  encounter(m, 'second', 53, 43, ['listener', 'guard']);
  encounter(m, 'third', 53, 18, ['fire', 'guard']);
  encounter(m, 'copying', 10, 11, ['watcher', 'shambler']);
  encounter(m, 'sealed', 33, 11, ['sealer', 'listener', 'guard']);
  boss(m, 'bound_archivist', 'corven', 35, 34);
  for (const r of m.rooms) m.props.push({ type: 'shelf', x: r.x + 2, y: r.y + 2 });
  finish(m);

  // Entrances are additions, so revision-five saves keep their exact coordinates and progress.
  function countryDoor(id, to, x, y, label, requires, locked) {
    const v = C.MAPS.village;
    for (let yy = Math.floor(y) - 3; yy <= Math.floor(y) + 3; yy++)
      for (let xx = Math.floor(x) - 3; xx <= Math.floor(x) + 3; xx++)
        if (v.grid[yy]?.[xx] !== undefined && xx > 1 && xx < v.w - 2 && yy > 1 && yy < v.h - 2) {
          v.grid[yy][xx] = 0;
          v.ground[yy][xx] = 2;
        }
    v.props = v.props.filter(p => p.type !== 'tree' || !near(p, { x, y }, 4));
    v.objects.push({ id, type: 'exit', to, x, y, label, requires, locked, routeRole: 'side' });
    v.landmarks.push({ id: id + '-mark', name: label, x, y });
    v.props.push({ type: 'torch', x: x - 2, y: y - 2 });
  }
  countryDoor(
    'ash-orchard-door',
    'ash_orchard',
    74.5,
    86.5,
    'The old orchard smokehouse',
    'orchardRequest',
    'Sera knows which hives still live. Speak to her before opening the smokehouse path.'
  );
  countryDoor(
    'floodworks-door',
    'floodworks',
    133.5,
    61.5,
    'The Riverford floodworks',
    'ferryRequest',
    'Branna holds the floodworks key. Ask her after restoring the orchard or hearing Tomas’s confession.'
  );
  countryDoor(
    'watchfort-door',
    'watchfort',
    137.5,
    14.5,
    'The abandoned watch stair',
    'watchCode',
    'Garran must send you to Tomas for the beacon sequence before the watch stair opens.'
  );
  const archive = C.MAPS.monastery_archive,
    r = archive.rooms[7];
  object(
    archive,
    'unwritten-archive-door',
    'exit',
    r.x + r.w / 2 + 3,
    r.y + r.h / 2 - 2,
    'Side stair · The Archive of Unwritten Names',
    {
      to: 'unwritten_archive',
      routeRole: 'side',
      requires: 'testimonyRequest',
      locked: 'Elian can open this stair after the watch returns and the original covenant is read.'
    }
  );

  function questStatus(g, q) {
    return g.flags[q.done]
      ? 'complete'
      : g.flags[q.start]
        ? q.ready(g.flags)
          ? 'ready'
          : 'active'
        : q.available(g.flags)
          ? 'available'
          : 'locked';
  }
  function qFor(id) {
    return definitions.find(q => q.id === id);
  }
  function stage(g, q) {
    const f = g.flags;
    if (questStatus(g, q) === 'complete') return 'Completed. ' + q.reward;
    if (questStatus(g, q) === 'locked') return q.prerequisiteHint;
    if (!f[q.start]) return 'Speak to ' + C.NPCS[q.giverId].name + '. ' + q.directions;
    if (q.ready(f)) return 'Return to ' + C.NPCS[q.giverId].name + ' and report what you found.';
    if (q.id === 'orchard') {
      const left = ['orchardHiveWest', 'orchardHiveEast', 'orchardHiveNorth'].filter(
        k => !f[k]
      ).length;
      return left
        ? 'Clear the ' +
            left +
            ' remaining choked ' +
            (left === 1 ? 'hive' : 'hives') +
            '. Enemies must be kept away while you work.'
        : !f.ashCantorDefeated
          ? 'Defeat the Ash Cantor beside the spring.'
          : 'Release the spring, then return to Sera.';
    }
    if (q.id === 'ferry')
      return !f.ferryInlet
        ? 'Close control Ⅰ, the inlet.'
        : !f.ferrySpillway
          ? 'Open control Ⅱ, the spillway.'
          : !f.ferryDrain
            ? 'Use control Ⅲ to drain the cells.'
            : !f.floodReeveDefeated
              ? 'Defeat the Flood Reeve and recover the cell keys.'
              : 'Release the ferrymen in the eastern cells.';
    if (q.id === 'watch')
      return !f.watchCode
        ? 'Ask Tomas in the square for the three beacon signals.'
        : !f.watchBeaconGather
          ? 'Light Ⅰ, Gathering, in the northern court.'
          : !f.watchBeaconShelter
            ? 'Light Ⅱ, Shelter, in the eastern court.'
            : !f.watchBeaconReturn
              ? 'Light Ⅲ, Return, in the great court to the south.'
              : 'The marshal answers the final beacon. Relieve his watch.';
    const count = ['testimonyOne', 'testimonyTwo', 'testimonyThree'].filter(k => f[k]).length;
    return count < 3
      ? 'Recover the three depositions (' +
          count +
          '/3). Read the complete record at the central lectern.'
      : 'Read the three depositions at the hearing lectern. The evidence can release the archivist.';
  }
  G.adventureQuests = function () {
    return definitions.map(q => ({
      id: q.id,
      title: q.title,
      giver: C.NPCS[q.giverId].name,
      giverId: q.giverId,
      area: q.area,
      status: questStatus(this, q),
      hint: stage(this, q),
      reward: q.reward,
      prerequisiteHint: q.prerequisiteHint,
      tracked: this.flags.trackedAdventure === q.id
    }));
  };
  G.adventureSummary = function () {
    return {
      completed: definitions.filter(q => this.flags[q.done]).length,
      total: definitions.length,
      benefits: [
        ...(this.flags.orchardRestored
          ? ['Sera’s orchard supplies the village. Your chosen gloves are in your equipment.']
          : []),
        ...(this.flags.ferryRestored ? ['Riverford supply line: +8 maximum vitality.'] : []),
        ...(this.flags.watchRestored ? ['The relieved watch: +10 maximum devotion.'] : []),
        ...(this.flags.testimonyReturned
          ? ['Elian has restored the three depositions to the public record.']
          : [])
      ]
    };
  };
  G.trackAdventure = function (id) {
    if (id === null) {
      delete this.flags.trackedAdventure;
      this.emit('changed');
      this.emit('save');
      return true;
    }
    const q = qFor(id);
    if (!q || ['locked', 'complete'].includes(questStatus(this, q))) return false;
    this.flag('trackedAdventure', id);
    this.emit('save');
    return true;
  };
  function begin(g, id) {
    const q = qFor(id);
    if (!q || g.flags[q.start] || !q.available(g.flags)) return false;
    g.flag(q.start);
    g.flag('trackedAdventure', q.id);
    g.addNote(q.title, q.directions);
    g.record(q.title + ': ' + q.directions);
    g.toast(q.title, q.directions);
    g.emit('save');
    return true;
  }
  function finishQuest(g, id, item, choice) {
    const q = qFor(id);
    if (!q || g.flags[q.done] || !g.flags[q.start] || !q.ready(g.flags)) return false;
    g.flag(q.done);
    if (choice) g.flag(q.id + 'Choice', choice);
    g.acquire(item);
    g.player.gold += q.gold;
    if (g.flags.trackedAdventure === id) delete g.flags.trackedAdventure;
    g.reward(q.title, 'Return completed. ' + q.reward, q.xp);
    g.emit('save');
    return true;
  }
  const maxHP = G.maxHP;
  G.maxHP = function () {
    return maxHP.call(this) + (this.flags.ferryRestored ? 8 : 0);
  };
  const maxFaith = G.maxFaith;
  G.maxFaith = function () {
    return maxFaith.call(this) + (this.flags.watchRestored ? 10 : 0);
  };
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint) => d.options.push({ label, action, hint });
    for (const q of definitions)
      if (q.giverId === id && !f[q.start] && q.available(f))
        add(
          'Ask about ' + lowerFirst(q.title) + '.',
          () => {
            if (!begin(g, q.id)) return 'We have already recorded this request.';
            return q.directions;
          },
          q.reward
        );
    if (id === 'sera' && f.orchardSpring && !f.orchardRestored) {
      add(
        'The spring flows. Choose the Mender’s Wraps.',
        () => {
          if (!finishQuest(g, 'orchard', 'menders_wraps', 'mending'))
            return 'The orchard is already safe.';
          return 'I will bring clean linen and fruit to Mara. Take the wraps. The linen remembers every hand it has closed.';
        },
        'Hands: armour 1, Mend +7, devotion +8.'
      );
      add(
        'The spring flows. Choose the Smoke-iron Gauntlets.',
        () => {
          if (!finishQuest(g, 'orchard', 'smoke_iron_gauntlets', 'guarding'))
            return 'The orchard is already safe.';
          return 'I will repair the smokehouse and send its iron to Hester. These gauntlets will give your mace blows more time to stop an enemy.';
        },
        'Hands: armour 3, stagger +0.12 seconds, vitality +5.'
      );
    }
    if (id === 'branna' && f.ferryRescued && !f.ferryRestored)
      add('The ferrymen are free. Reopen the supply line.', () => {
        if (!finishQuest(g, 'ferry', 'riverward_treads')) return 'The ferry is already running.';
        return 'Food and clean linen can reach both banks again. My people ate at your fire, and you will eat at ours. Take the river boots; their straps still hold.';
      });
    if (id === 'tomas' && f.watchRequest && !f.watchCode)
      add('Garran needs the old watch signals.', () => {
        g.flag('watchCode');
        g.addNote(
          'The three watch beacons',
          'Ⅰ Gathering, northern court. Ⅱ Shelter, eastern court. Ⅲ Return, southern court. Light them in order. The marshal will answer at the final beacon.'
        );
        g.toast(
          'The watch signals',
          'Ⅰ Gathering. Ⅱ Shelter. Ⅲ Return. The Hillwatch stair is open.'
        );
        g.emit('save');
        return 'Gathering calls the people together. Shelter counts everyone who reached safety. Return relieves the watch. Northern court, eastern court, southern court. No one should be left keeping watch forever.';
      });
    if (id === 'garran' && f.watchGuardianDefeated && !f.watchRestored)
      add('The marshal has accepted his relief.', () => {
        if (!finishQuest(g, 'watch', 'watch_greaves')) return 'The watch has already returned.';
        return 'We will take turns again. No one keeps the night alone. I have lit a lamp with your name on it. Wear these greaves on the next road.';
      });
    if (id === 'elian' && definitions[3].ready(f) && !f.testimonyReturned) {
      add(
        'Restore the depositions. Choose the Witness Seal.',
        () => {
          if (!finishQuest(g, 'testimony', 'witness_seal', 'judgment'))
            return 'The depositions are already copied.';
          return 'Their refusal now belongs in every copy. The seal strengthens each ritual by eight damage.';
        },
        'Amulet: ritual damage +8, devotion +20.'
      );
      add(
        'Restore the depositions. Choose the Unbound Litany.',
        () => {
          if (!finishQuest(g, 'testimony', 'unbound_litany', 'mercy'))
            return 'The depositions are already copied.';
          return 'I will teach this prayer as it was written, with the answer left to its hearer. Your Mend and guard gain its protection.';
        },
        'Amulet: Mend +10, vitality +18, guard reduction +4%.'
      );
    }
    for (const q of definitions)
      if (id === q.giverId && f[q.start] && !f[q.done])
        add('Review ' + lowerFirst(q.title) + '.', () => stage(g, q));
    return d;
  };
  function findObject(g, id) {
    return g.objects.find(o => o.id === id);
  }
  function nextStageObject(g, q) {
    const f = g.flags;
    if (q.id === 'orchard')
      return (
        ['orchardHiveWest', 'orchardHiveEast', 'orchardHiveNorth']
          .map(id => findObject(g, id))
          .find(o => o && !f[o.flag]) ||
        g.enemies.find(e => e.type === 'ash_cantor' && e.hp > 0) ||
        findObject(g, 'orchard-spring')
      );
    if (q.id === 'ferry')
      return (
        ['flood-inlet', 'flood-spillway', 'flood-drain']
          .map(id => findObject(g, id))
          .find(o => o && !f[o.flag]) ||
        g.enemies.find(e => e.type === 'flood_reeve' && e.hp > 0) ||
        findObject(g, 'ferry-prisoners')
      );
    if (q.id === 'watch')
      return (
        ['beacon-gather', 'beacon-shelter', 'beacon-return']
          .map(id => findObject(g, id))
          .find(o => o && !f[o.flag]) ||
        g.enemies.find(e => e.type === 'watch_marshal' && e.hp > 0) ||
        findObject(g, 'return')
      );
    return (
      ['testimonyOne', 'testimonyTwo', 'testimonyThree']
        .map(id => findObject(g, id))
        .find(o => o && !f[o.flag]) || findObject(g, 'hearing-lectern')
    );
  }
  function exitToward(g, destination) {
    const queue = [{ id: g.area, first: null }],
      seen = new Set();
    while (queue.length) {
      const at = queue.shift();
      if (seen.has(at.id)) continue;
      seen.add(at.id);
      if (at.id === destination) return at.first ? findObject(g, at.first) : null;
      for (const o of C.MAPS[at.id]?.objects || [])
        if (o.type === 'exit' && C.MAPS[o.to] && (!o.requires || g.flags[o.requires]))
          queue.push({ id: o.to, first: at.first || o.id });
    }
    return null;
  }
  function adventureTarget(g, q) {
    const status = questStatus(g, q);
    if (status === 'available' || status === 'ready' || (q.id === 'watch' && !g.flags.watchCode)) {
      const npc = q.id === 'watch' && g.flags[q.start] && !g.flags.watchCode ? 'tomas' : q.giverId;
      return g.area === 'village' ? g.npcs.find(n => n.npc === npc) : exitToward(g, 'village');
    }
    if (g.area === q.area) return nextStageObject(g, q);
    return exitToward(g, q.area);
  }
  const objective = G.objective;
  G.objective = function () {
    const q = qFor(this.flags.trackedAdventure) || definitions.find(q => q.area === this.area);
    if (q && this.flags[q.start] && !this.flags[q.done])
      return adventureTarget(this, q) || objective.call(this);
    if (q && questStatus(this, q) === 'available')
      return adventureTarget(this, q) || objective.call(this);
    return objective.call(this);
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const q = qFor(this.flags.trackedAdventure) || definitions.find(q => q.area === this.area);
    if (q && !['complete', 'locked'].includes(questStatus(this, q)))
      return { title: q.title, hint: () => stage(this, q), adventure: true };
    return areaQuest?.call(this) || null;
  };
  function change(g, flag, title, text, xp = 15) {
    if (g.flags[flag]) {
      g.toast(title, 'This step is already complete.');
      return false;
    }
    g.flag(flag);
    g.reward(title, text, xp);
    return true;
  }
  function clearWorksite(g, o) {
    if (g.enemies.some(e => e.hp > 0 && near(e, o, 4.5))) {
      g.toast(
        'The worksite is contested',
        'Drive nearby enemies away before using this object.',
        true
      );
      return false;
    }
    return true;
  }
  C.extendGame('interact', 'adventures', function (next, o) {
    if (!o?.adventureAction) return next(o);
    if (this.paused || !this.objects.includes(o) || !near(o, this.player)) return false;
    const q = definitions.find(q => q.area === this.area),
      f = this.flags;
    if (!q || !f[q.start]) {
      this.toast(
        'A request is needed',
        'Speak to the person responsible for this place first.',
        true
      );
      return false;
    }
    if (o.adventureAction === 'hive') {
      if (f[o.flag]) {
        this.toast('The hive is clear', 'Its living colony can reach the spring.');
        return true;
      }
      if (!clearWorksite(this, o)) return false;
      change(
        this,
        o.flag,
        'A hive cleared',
        'Clear all three hives before releasing the spring.',
        20
      );
      o.label = 'A cleared hive';
      this.sound('water');
      return true;
    }
    if (o.adventureAction === 'orchardSpring') {
      if (!['orchardHiveWest', 'orchardHiveEast', 'orchardHiveNorth'].every(k => f[k])) {
        this.toast(
          'The hives still choke',
          'Clear all three hive mouths before releasing the water.',
          true
        );
        return false;
      }
      if (!f.ashCantorDefeated) {
        this.toast('The spring is held', 'Defeat the Ash Cantor before opening the spring.', true);
        return false;
      }
      change(
        this,
        'orchardSpring',
        'Water reaches the orchard',
        'Return to Sera and choose your reward.',
        35
      );
      this.sound('water');
      return true;
    }
    if (o.adventureAction === 'ferryValve') {
      const order = ['ferryInlet', 'ferrySpillway', 'ferryDrain'];
      if (order.slice(0, o.step - 1).some(k => !f[k])) {
        this.toast(
          'Follow the numbered controls',
          'Ⅰ Close the inlet. Ⅱ Open the spillway. Ⅲ Drain the cells.',
          true
        );
        return false;
      }
      if (!f[o.flag] && !clearWorksite(this, o)) return false;
      change(
        this,
        o.flag,
        'Control ' + o.step + ' set',
        o.step === 3
          ? 'The cells are drained. Recover the keys from the Flood Reeve.'
          : 'Continue to the next numbered control.',
        20
      );
      this.sound('gear');
      return true;
    }
    if (o.adventureAction === 'ferryRescue') {
      if (!f.ferryDrain || !f.floodReeveDefeated) {
        this.toast(
          'The cell gate is held',
          !f.ferryDrain
            ? 'Use all three controls to drain the cells.'
            : 'The Flood Reeve carries the cell keys.',
          true
        );
        return false;
      }
      if (!f.ferryRescued && !clearWorksite(this, o)) return false;
      change(this, 'ferryRescued', 'The ferrymen are free', 'Report to Branna in Riverford.', 45);
      o.label = 'The empty ferry cells';
      return true;
    }
    if (o.adventureAction === 'beacon') {
      if (!f.watchCode) {
        this.toast(
          'The signal is incomplete',
          'Ask Tomas for the order of the three beacons.',
          true
        );
        return false;
      }
      const order = ['watchBeaconGather', 'watchBeaconShelter', 'watchBeaconReturn'];
      if (order.slice(0, o.step - 1).some(k => !f[k])) {
        this.toast(
          'A signal has not been answered',
          'Light Ⅰ Gathering, then Ⅱ Shelter, then Ⅲ Return.',
          true
        );
        return false;
      }
      if (!f[o.flag] && !clearWorksite(this, o)) return false;
      const changed = change(
        this,
        o.flag,
        'Beacon ' + o.step + ' lit',
        o.step === 3
          ? 'The marshal answers your relief at the southern beacon.'
          : 'Continue the watch signal in order.',
        25
      );
      this.sound('bell');
      if (changed && o.step === 3) this.summonWatchMarshal();
      return true;
    }
    if (o.adventureAction === 'testimony') {
      const fresh = change(
        this,
        o.flag,
        o.title,
        'The deposition is recorded. Read all three at the central lectern.',
        25
      );
      if (fresh) this.addNote(o.title, o.text);
      this.emit('text', { title: o.title, text: o.text });
      this.sound('paper');
      return true;
    }
    if (o.adventureAction === 'hearing') {
      if (!['testimonyOne', 'testimonyTwo', 'testimonyThree'].every(k => f[k])) {
        this.toast(
          'The record is incomplete',
          'Recover all three depositions before holding the hearing.',
          true
        );
        return false;
      }
      if (!f.testimonyReleased) {
        const e = this.enemies.find(e => e.type === 'bound_archivist' && e.hp > 0);
        if (e) {
          this.cancelCast(e);
          this.enemies = this.enemies.filter(a => a !== e);
          const ws = this.worldState();
          if (!ws.dead.includes(e.id)) ws.dead.push(e.id);
          this.flag('testimonyResolution', 'released');
          this.fx.push({ type: 'ring', x: e.x, y: e.y, r: 3, color: '#d5c69e', life: 1, total: 1 });
        } else this.flag('testimonyResolution', 'recovered');
        change(
          this,
          'testimonyReleased',
          'The complete record is heard',
          'The archivist’s binding ends. Return the depositions to Elian.',
          100
        );
        this.addNote(
          'The unwritten names',
          e
            ? 'The three depositions released the archivist without a death. Each household retained its right to refuse.'
            : 'The archivist fell in combat. The recovered depositions still restore each household’s right to refuse.'
        );
      } else this.toast('The hearing is complete', 'Return the three depositions to Elian.');
      return true;
    }
    return false;
  });
  G.summonWatchMarshal = function () {
    if (
      this.area !== 'watchfort' ||
      !this.flags.watchBeaconReturn ||
      this.flags.watchGuardianDefeated ||
      this.enemies.some(e => e.type === 'watch_marshal')
    )
      return false;
    const a = {
      id: 'boss-watch_marshal',
      type: 'watch_marshal',
      behavior: 'warden',
      boss: true,
      ...(this.map.spawnPoints?.watchMarshal || { x: 35, y: 44 })
    };
    if (this.worldState().dead.includes(a.id)) return false;
    this.enemies.push(this.makeEnemy(a));
    this.emit('save');
    return true;
  };
  const bloodless = G.bloodless;
  G.bloodless = function (e) {
    return bloodless.call(this, e.behavior ? { ...e, type: e.behavior } : e);
  };
  const kill = G.kill;
  G.kill = function (e) {
    if (this.worldState().dead.includes(e.id)) return;
    kill.call(this, e);
    const flag = {
      ash_cantor: 'ashCantorDefeated',
      flood_reeve: 'floodReeveDefeated',
      watch_marshal: 'watchGuardianDefeated',
      bound_archivist: 'boundArchivistDefeated'
    }[e.type];
    if (flag) {
      this.flag(flag);
      this.toast(
        C.bosses[e.type].name + ' defeated',
        e.type === 'watch_marshal'
          ? 'Return to Garran at Hillwatch.'
          : e.type === 'bound_archivist'
            ? 'Gather the depositions and read the complete record at the lectern.'
            : 'Continue the local request.'
      );
      this.emit('save');
    }
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (!result) return result;
    if (id === 'watchfort') this.summonWatchMarshal();
    const q = definitions.find(q => q.area === id);
    if (q) {
      const ws = this.worldState();
      if (!ws.adventureEntered) {
        ws.adventureEntered = true;
        this.addNote(this.map.name, q.directions);
        if (notify) this.toast(q.title, stage(this, q));
      }
      for (const o of this.objects) {
        if (o.adventureAction === 'hive' && this.flags[o.flag]) o.label = 'A cleared hive';
        if (o.adventureAction === 'ferryRescue' && this.flags.ferryRescued)
          o.label = 'The empty ferry cells';
      }
    }
    return result;
  };
})();
