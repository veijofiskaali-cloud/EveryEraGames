'use strict';
// The next chapter supplies templates before the seeded dungeon generator loads.
(() => {
  const C = Cleric,
    world = C.MAPS.village;
  const D = [
    [
      'ab_hospice',
      'The House of the Unquiet',
      'monastery',
      'village',
      'ab_hospice_wards',
      'ab_portion',
      9
    ],
    ['ab_hospice_wards', 'The Fever Wards', 'mill', 'ab_hospice', 'ab_hospice_vigil', null, 10],
    ['ab_hospice_vigil', 'The Keeper’s Vigil', 'crypt', 'ab_hospice_wards', null, null, 11],
    ['ab_mine', 'The Debtors’ Mine', 'crypt', 'village', null, 'ab_mine_open', 10],
    ['ab_road', 'The Pilgrims’ Road', 'forest', 'village', null, 'ab_road_open', 9],
    ['ab_garden', 'The Garden of a Dead God', 'forest', 'village', null, 'ab_garden_open', 11],
    [
      'ab_abbey',
      'The Abbey of Borrowed Miracles',
      'monastery',
      'village',
      null,
      'ab_abbey_open',
      12
    ]
  ];
  C.AFTERBELL_AREAS = D.map(a => a[0]);
  Object.assign(C.NPCS, {
    ab_family: {
      art: { atlas: 'people', frame: 0 },
      name: 'Eda Ash',
      role: 'A family member · the unquiet house',
      color: '#786f62',
      face: '#bd9c83',
      hair: '#40352c',
      intro:
        'You have come about the extra portion. My brother died. He is still at our table. I do not know which part of that sentence I can bear to lose.'
    },
    ab_pilgrim: {
      art: { atlas: 'people', frame: 1 },
      name: 'Sela of the Road',
      role: 'Pilgrim · separated from her company',
      color: '#8a795a',
      face: '#bb947c',
      hair: '#514238',
      intro:
        'The others reached the road shelter. I stayed behind for a child who had lost her way. Please walk with me to the sign by the shelter.'
    },
    ab_miner: {
      art: { atlas: 'people', frame: 5 },
      name: 'Orin Pike',
      role: 'Freed miner · the eastern forge',
      color: '#786e5d',
      face: '#b5957e',
      hair: '#4c4138',
      intro:
        'Hester gave me a place at the forge. We have begun making handles for tools, and I go home when the work is done.'
    },
    ab_merchant: {
      art: { atlas: 'people', frame: 2 },
      name: 'Alda Reed',
      role: 'Travelling merchant · the restored road',
      color: '#826752',
      face: '#c5a88f',
      hair: '#605045',
      intro: 'The road is open again. I have cloth, iron and the patience to trade for either.'
    },
    ab_abbess: {
      art: { atlas: 'people', frame: 3 },
      name: 'Sister Vale',
      role: 'Abbey witness · keeper of the accounts',
      color: '#75655c',
      face: '#bda28b',
      hair: '#575147',
      intro:
        'They called each recovery a miracle. I kept the accounts. The names on the other side of each page paid for them.'
    }
  });
  Object.assign(C.ITEMS, {
    ab_balm: {
      name: 'Hands of the Vigil',
      slot: 'hands',
      tier: 'relic',
      armor: 2,
      mendBonus: 9,
      faith: 8,
      desc: 'Worn by the nurses of the unquiet wards. Mend restores nine additional vitality.'
    },
    ab_bell: {
      name: 'Bell of the Unbound',
      slot: 'offhand',
      tier: 'relic',
      faith: 18,
      spellPower: 5,
      desc: 'A hand bell used to release a reluctant spirit. Adds devotion and prayer damage.'
    },
    ab_ring: {
      name: 'The Keeper’s Promise',
      slot: 'ring',
      tier: 'relic',
      health: 14,
      guardBonus: 0.05,
      desc: 'A vow to protect the sick without taking their will. Strengthens vitality and guard.'
    },
    ab_mine_mace: {
      name: 'The Debtbreaker',
      slot: 'weapon',
      tier: 'relic',
      damage: 26,
      speed: 0.6,
      range: 1.55,
      stagger: 0.12,
      desc: 'The broken chain is wound around its haft. Heavy blows stagger foes.'
    },
    ab_road_boots: {
      name: 'Pilgrims’ Road Boots',
      slot: 'boots',
      tier: 'relic',
      armor: 3,
      health: 12,
      haste: 0.04,
      desc: 'Repaired by Sela after the road opens. Reduces the time needed for weapon attacks.'
    },
    ab_garden_amulet: {
      name: 'Memory Seed',
      slot: 'amulet',
      tier: 'relic',
      faith: 16,
      mendBonus: 6,
      spellPower: 4,
      desc: 'A seed planted by its owner’s consent. Strengthens prayers and Mend.'
    },
    ab_abbey_focus: {
      name: 'Witness of the Wards',
      slot: 'offhand',
      tier: 'relic',
      faith: 20,
      spellPower: 7,
      desc: 'A reliquary whose record names both the healed and the person who bore the cost.'
    },
    ab_merchant_ring: {
      name: 'Roadkeeper’s Ring',
      slot: 'ring',
      tier: 'rare',
      health: 12,
      faith: 10,
      price: 75,
      desc: 'A road token offered after the first safe crossing.'
    }
  });
  Object.assign(C.bosses, {
    ab_keeper: {
      name: 'The Fever Keeper',
      hp: 470,
      damage: 16,
      xp: 170,
      color: '#b4a788',
      phaseText:
        'Leave the marked fever, then approach during recovery. The completed rite and register offer another resolution.'
    },
    ab_overseer: {
      name: 'The Debt Overseer',
      hp: 500,
      damage: 17,
      xp: 175,
      color: '#9f8a72',
      phaseText: 'Read the chain’s path and use the open space between its attacks.'
    },
    ab_bandit: {
      name: 'The Road Collector',
      hp: 380,
      damage: 15,
      xp: 150,
      color: '#967f68',
      phaseText: 'The collector calls a warning before each sweeping strike.'
    },
    ab_gardener: {
      name: 'The Memory Gardener',
      hp: 510,
      damage: 18,
      xp: 190,
      color: '#78956f',
      phaseText: 'Leave the growing roots. Return the memories before taking the seed.'
    },
    ab_prioress: {
      name: 'The Gilded Prioress',
      hp: 570,
      damage: 19,
      xp: 210,
      color: '#b8a577',
      phaseText:
        'Bolts, a hollow toll and crossing light. The three accounts offer a peaceful hearing.'
    }
  });
  const rooms = [
    [5, 4, 15, 14],
    [26, 4, 15, 14],
    [47, 4, 15, 14],
    [5, 25, 15, 14],
    [26, 25, 15, 14],
    [47, 25, 15, 14]
  ];
  // One name per room, in the order of `rooms`: three upper rooms, then the
  // entrance, the middle and the final room on the lower row.
  const roomNames = {
    ab_hospice: [
      'Eda’s kitchen',
      'The register room',
      'The quiet ward',
      'The cold doorway',
      'The conduit room',
      'The night stair'
    ],
    ab_hospice_wards: [
      'The register alcove',
      'The conduit hall',
      'The fever beds',
      'The nurses’ landing',
      'The medicine room',
      'The rite chapel'
    ],
    ab_hospice_vigil: [
      'The keeper’s antechamber',
      'The watchers’ gallery',
      'The basin room',
      'The vigil door',
      'The bed of borrowed breath',
      'The keeper’s sickbed'
    ],
    ab_mine: [
      'The tally office',
      'The ledger cut',
      'The vent shaft',
      'The pithead',
      'The cart run',
      'The overseer’s seam'
    ],
    ab_road: [
      'Sela’s turning',
      'The roadside shrine',
      'The milestone',
      'The road gate',
      'The toll ditch',
      'The shelter crossroads'
    ],
    ab_garden: [
      'The lullaby bed',
      'The wedding arbour',
      'The hedge of last words',
      'The garden gate',
      'The root knot',
      'The seed altar'
    ],
    ab_abbey: [
      'Sister Vale’s cell',
      'The miracle hall',
      'The locked scriptorium',
      'The abbey porch',
      'The donors’ cloister',
      'The prioress’s chancel'
    ]
  };
  const memories = [
    [
      'A lullaby, taken',
      'A mother from Hillwatch came here to grieve her son and left without the song she sang over his fever bed. The gardener took it while she slept. It is hers again: three lines, the last one always off-key.'
    ],
    [
      'A wedding morning, taken',
      'A ferryman lost the morning he married. He remembered that he was happy and could not say why. It returns to him: rain, a borrowed coat, his wife laughing at the coat.'
    ],
    [
      'A last argument, taken',
      'A daughter asked to forget the last words she spoke to her father. The gardener took the words, and the apology she made after them. You return both. She did not know there had been an apology.'
    ]
  ];
  function map([id, name, theme, back, next, requires, level]) {
    const m = {
      id,
      name,
      w: 68,
      h: 45,
      theme,
      spawn: { x: 12, y: 32 },
      grid: Array.from({ length: 45 }, () => Array(68).fill(1)),
      ground: Array.from({ length: 45 }, () => new Uint8Array(68).fill(theme === 'forest' ? 0 : 1)),
      objects: [],
      actors: [],
      props: [],
      rooms: [],
      landmarks: [],
      sanctuaries: [],
      afterbell: true,
      areaLevel: level,
      danger: level,
      roads: []
    };
    for (const [x, y, w, h] of rooms) {
      m.rooms.push({ x, y, w, h });
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.grid[yy][xx] = 0;
      m.landmarks.push({
        id: id + '-' + m.rooms.length,
        name: roomNames[id][m.rooms.length - 1],
        x: x + w / 2,
        y: y + h / 2
      });
    }
    function line(ax, ay, bx, by) {
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
      for (let i = 0; i <= n; i++) {
        const x = Math.floor(ax + ((bx - ax) * i) / n),
          y = Math.floor(ay + ((by - ay) * i) / n);
        for (let yy = y - 1; yy <= y + 1; yy++)
          for (let xx = x - 1; xx <= x + 1; xx++)
            if (m.grid[yy]?.[xx] !== undefined) m.grid[yy][xx] = 0;
      }
    }
    for (const [a, b] of [
      [
        [12, 11],
        [33, 11]
      ],
      [
        [33, 11],
        [54, 11]
      ],
      [
        [12, 32],
        [33, 32]
      ],
      [
        [33, 32],
        [54, 32]
      ],
      [
        [12, 11],
        [12, 32]
      ],
      [
        [33, 11],
        [33, 32]
      ],
      [
        [54, 11],
        [54, 32]
      ]
    ])
      line(...a, ...b);
    const obj = (id, type, x, y, label, extra = {}) =>
      m.objects.push({ id, type, x, y, label, ...extra });
    obj(
      'return',
      'exit',
      12,
      35,
      'Return to ' +
        (back === 'village' ? 'the country road' : C.MAPS[back]?.name || 'the previous floor'),
      { to: back, routeRole: 'back' }
    );
    obj(id + '-candle', 'rest', 8, 30, 'A sheltered candle');
    m.sanctuaries.push({ x: 12, y: 32, r: 5 });
    if (next)
      obj(id + '-down', 'exit', 55, 34, 'Continue to ' + D.find(a => a[0] === next)[1], {
        to: next,
        routeRole: 'forward'
      });
    obj(id + '-cache', 'chest', 31, 9, 'A sealed travelling chest', {
      loot: true,
      gold: 28 + level * 3,
      items: [],
      level
    });
    const packs = [
      ['ab_shield', 'guard', 10, 10],
      ['ab_bellbearer', 'watcher', 33, 10],
      ['ab_hound', 'rat', 53, 10],
      ['ab_duelist', 'guard', 31, 32],
      ['ab_carrier', 'sealer', 54, 30],
      ['ab_warden', 'guard', 35, 12]
    ];
    packs.forEach(([kind, behavior, x, y], i) =>
      m.actors.push({ id: id + '-foe-' + i, type: kind, behavior, x, y, patrol: i % 2 === 0 })
    );
    for (const [i, kind, behavior, x, y] of [
      [0, 'ab_hound', 'rat', 13, 14],
      [1, 'ab_hound', 'rat', 35, 14],
      [2, 'ab_shield', 'guard', 56, 14],
      [3, 'ab_carrier', 'sealer', 29, 29],
      [4, 'ab_hound', 'rat', 32, 29],
      [5, 'ab_duelist', 'guard', 57, 28],
      [6, 'ab_warden', 'guard', 56, 36],
      [7, 'ab_hound', 'rat', 9, 13]
    ])
      m.actors.push({ id: id + '-pack-' + i, type: kind, behavior, x, y, patrol: i % 3 === 0 });
    if (id === 'ab_hospice') {
      m.actors.push({ id: 'ab-family', type: 'npc', npc: 'ab_family', x: 10, y: 11 });
      obj('ab-family-portion', 'lore', 8, 12, 'A place set for one more', { abAction: 'portion' });
      obj('ab-register-one', 'lore', 33, 11, 'The first ward register', {
        abAction: 'flag',
        flag: 'ab_register_one',
        note: 'The first register records who accepted treatment. Several names are missing from the second half.'
      });
      obj('ab-patient-one', 'lore', 54, 11, 'Patient · the quiet bed', {
        abAction: 'patient',
        flag: 'ab_patient_one'
      });
      obj('ab-fever-inlet', 'valve', 33, 33, 'Ⅰ · Close the fever conduit', {
        abAction: 'valve',
        step: 1,
        flag: 'ab_fever_inlet'
      });
    }
    if (id === 'ab_hospice_wards') {
      m.actors.push({
        id: 'ab-possessed-patient',
        type: 'ab_possessed',
        behavior: 'shambler',
        x: 52,
        y: 29
      });
      obj('ab-register-two', 'lore', 12, 11, 'The second ward register', {
        abAction: 'flag',
        flag: 'ab_register_two',
        note: 'Each borrowed illness has a recipient. Neither record names consent from the recipient.'
      });
      obj('ab-patient-two', 'lore', 54, 10, 'Patient · the fever bed', {
        abAction: 'patient',
        flag: 'ab_patient_two'
      });
      obj('ab-fever-drain', 'valve', 33, 11, 'Ⅱ · Drain the fever conduit', {
        abAction: 'valve',
        step: 2,
        flag: 'ab_fever_drain'
      });
      obj('ab-medicine', 'lore', 34, 32, 'Distribute the prepared medicine', {
        abAction: 'medicine'
      });
      obj('ab-rite-one', 'lore', 53, 13, 'Ⅰ · The name of the unwilling', {
        abAction: 'rite',
        flag: 'ab_rite_one'
      });
      obj('ab-rite-two', 'lore', 12, 12, 'Ⅱ · The offered farewell', {
        abAction: 'rite',
        flag: 'ab_rite_two'
      });
      obj('ab-rite-three', 'lore', 54, 32, 'Ⅲ · The open door', {
        abAction: 'rite',
        flag: 'ab_rite_three'
      });
    }
    if (id === 'ab_hospice_vigil') {
      obj('ab-release-rite', 'lore', 53, 31, 'Complete the release at the sickbed', {
        abAction: 'release_keeper'
      });
      m.actors.push({
        id: 'boss-ab_keeper',
        type: 'ab_keeper',
        behavior: 'corven',
        boss: true,
        x: 55,
        y: 33
      });
    }
    if (id === 'ab_mine') {
      obj('ab-mine-ledger-a', 'lore', 12, 11, 'A debt record · first name', {
        abAction: 'flag',
        flag: 'ab_mine_a',
        note: 'The workers pledged wages, not their lives after death.'
      });
      obj('ab-mine-ledger-b', 'lore', 33, 11, 'A debt record · second name', {
        abAction: 'flag',
        flag: 'ab_mine_b',
        note: 'The second page records the debts after the workers had died.'
      });
      obj('ab-mine-support', 'lore', 30, 34, 'Stabilise the damaged mine support', {
        abAction: 'support'
      });
      obj('ab-mine-cart', 'chest', 35, 31, 'Push the loose mine cart', { abAction: 'cart' });
      obj('ab-mine-vent', 'valve', 53, 11, 'Open the mine ventilation', {
        abAction: 'flag',
        flag: 'ab_mine_vent',
        note: 'Air can reach the lower workings again.'
      });
      obj('ab-mine-free', 'lore', 53, 32, 'Read the workers’ names', { abAction: 'mine_free' });
      m.actors.push({
        id: 'boss-ab_overseer',
        type: 'ab_overseer',
        behavior: 'miller',
        boss: true,
        x: 55,
        y: 32
      });
    }
    if (id === 'ab_road') {
      m.actors.push({ id: 'ab-road-pilgrim', type: 'npc', npc: 'ab_pilgrim', x: 10, y: 11 });
      obj('ab-road-shelter', 'sign', 53, 31, 'Guide Sela to the road shelter', {
        abAction: 'shelter'
      });
      obj('ab-road-shrine', 'shrine', 33, 10, 'The travellers’ roadside shrine', {
        abAction: 'shrine'
      });
      m.actors.push({
        id: 'boss-ab_bandit',
        type: 'ab_bandit',
        behavior: 'warden',
        boss: true,
        x: 55,
        y: 33
      });
    }
    if (id === 'ab_garden') {
      for (const [i, x, y] of [
        [1, 12, 11],
        [2, 33, 11],
        [3, 53, 11]
      ])
        obj('ab-memory-' + i, 'lore', x, y, memories[i - 1][0], {
          abAction: 'memory',
          flag: 'ab_memory_' + i,
          memory: memories[i - 1][1]
        });
      obj('ab-garden-roots', 'valve', 33, 32, 'Unbind the living roots', { abAction: 'roots' });
      obj('ab-garden-seed', 'lore', 53, 32, 'Ask the seed for its promise', {
        abAction: 'garden_seed'
      });
      m.actors.push({
        id: 'boss-ab_gardener',
        type: 'ab_gardener',
        behavior: 'matron',
        boss: true,
        x: 55,
        y: 33
      });
    }
    if (id === 'ab_abbey') {
      m.actors.push({ id: 'ab-abbess', type: 'npc', npc: 'ab_abbess', x: 12, y: 11 });
      for (const [i, x, y] of [
        [1, 12, 12],
        [2, 33, 11],
        [3, 53, 11]
      ])
        obj('ab-account-' + i, 'lore', x, y, 'Read miracle account ' + i, {
          abAction: 'flag',
          flag: 'ab_account_' + i,
          note: [
            'A cure recorded, but the donor’s name was removed.',
            'A second recovery is dated beside a stranger’s illness.',
            'In the prioress’s hand: “The donor fainted twice. Continue. The abbey cannot be seen to fail.” She locked the account away herself.'
          ][i - 1]
        });
      obj('ab-hearing', 'lore', 53, 32, 'Read the complete accounts aloud', {
        abAction: 'abbey_hearing'
      });
      m.actors.push({
        id: 'boss-ab_prioress',
        type: 'ab_prioress',
        behavior: 'corven',
        boss: true,
        x: 55,
        y: 33
      });
    }
    C.MAPS[id] = m;
  }
  for (const d of D) map(d);
  function roadDoor(id, to, x, y, label, requires, from) {
    world.objects.push({
      id,
      type: 'exit',
      to,
      x,
      y,
      label,
      requires,
      locked: 'Speak to the village about this road after the Last Bell.',
      routeRole: 'side'
    });
    world.landmarks.push({ id: id + '-landmark', name: label, x, y });
    world.props.push({ type: 'torch', x: x - 2, y: y - 2 });
    const [ax, ay] = from,
      n = Math.ceil(Math.hypot(x - ax, y - ay) * 2);
    for (let i = 0; i <= n; i++) {
      const px = ax + ((x - ax) * i) / n,
        py = ay + ((y - ay) * i) / n;
      for (let yy = Math.floor(py) - 1; yy <= Math.floor(py) + 1; yy++)
        for (let xx = Math.floor(px) - 1; xx <= Math.floor(px) + 1; xx++)
          if (
            world.grid[yy]?.[xx] !== undefined &&
            xx > 1 &&
            yy > 1 &&
            xx < world.w - 2 &&
            yy < world.h - 2
          ) {
            world.grid[yy][xx] = 0;
            world.ground[yy][xx] = 2;
          }
    }
    world.props = world.props.filter(p => p.type !== 'tree' || Math.hypot(p.x - x, p.y - y) > 4);
    world.roads.push({ points: [from, [x, y]], width: 2.4, surface: 2 });
  }
  roadDoor(
    'ab-hospice-door',
    'ab_hospice',
    21.5,
    19.5,
    'The House of the Unquiet',
    'ab_portion',
    [12.5, 29.5]
  );
  roadDoor('ab-mine-door', 'ab_mine', 80.5, 113.5, 'The debtors’ mine', 'ab_mine_open', [92, 102]);
  roadDoor(
    'ab-road-door',
    'ab_road',
    62.5,
    101.5,
    'The pilgrims’ road',
    'ab_road_open',
    [74.5, 86.5]
  );
  roadDoor(
    'ab-garden-door',
    'ab_garden',
    21.5,
    88.5,
    'The garden beyond the wood',
    'ab_garden_open',
    [9.5, 75.5]
  );
  roadDoor(
    'ab-abbey-door',
    'ab_abbey',
    139.5,
    35.5,
    'The abbey of borrowed miracles',
    'ab_abbey_open',
    [128.5, 24.5]
  );
  // A separate fixed room, reached from the inn; the game keeps its stash in the save.
  const room = {
    id: 'pilgrim_room',
    name: 'The Pilgrim’s Room',
    w: 22,
    h: 18,
    theme: 'inn',
    spawn: { x: 11, y: 13 },
    fixed: true,
    grid: Array.from({ length: 18 }, (_, y) =>
      Array.from({ length: 22 }, (_, x) => (x > 1 && x < 20 && y > 1 && y < 16 ? 0 : 1))
    ),
    ground: Array.from({ length: 18 }, () => new Uint8Array(22).fill(1)),
    rooms: [{ x: 2, y: 2, w: 18, h: 14 }],
    actors: [],
    props: [{ type: 'torch', x: 3, y: 4 }],
    landmarks: [],
    sanctuaries: [{ x: 11, y: 12, r: 7 }],
    objects: [
      { id: 'return', type: 'exit', to: 'inn', x: 11, y: 14, label: 'Return to the inn' },
      {
        id: 'ab-stash',
        type: 'chest',
        x: 6,
        y: 6,
        label: 'Your equipment chest',
        abAction: 'stash'
      },
      {
        id: 'ab-map-table',
        type: 'lore',
        x: 11,
        y: 6,
        label: 'Your map table',
        abAction: 'map_table'
      },
      {
        id: 'ab-relic-shelf',
        type: 'lore',
        x: 17,
        y: 4,
        label: 'Your shelf of relics',
        abAction: 'relic_shelf'
      },
      { id: 'ab-vow', type: 'lore', x: 11, y: 9, label: 'The pilgrim’s vow book', abAction: 'vow' }
    ]
  };
  C.MAPS.pilgrim_room = room;
  C.MAPS.inn.objects.push({
    id: 'ab-room-door',
    type: 'exit',
    to: 'pilgrim_room',
    x: 20,
    y: 16,
    label: 'The pilgrim’s room'
  });
})();
