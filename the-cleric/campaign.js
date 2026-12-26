'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  // Campaign geometry is authored at walking scale. Each floor has a loop, a
  // quieter side chamber and a distinct purpose; no old grid is stretched here.
  const layouts = {
    crypt: {
      rooms: [
        [5, 44, 12, 10],
        [5, 27, 12, 11],
        [24, 28, 12, 11],
        [44, 27, 12, 12],
        [42, 5, 15, 16],
        [23, 6, 12, 12],
        [5, 6, 12, 13],
        [25, 45, 12, 9]
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [1, 6],
        [6, 5],
        [5, 4],
        [2, 5],
        [2, 7],
        [7, 0]
      ]
    },
    forest: {
      rooms: [
        [5, 43, 14, 12],
        [7, 24, 13, 13],
        [25, 29, 14, 12],
        [44, 37, 12, 13],
        [43, 6, 15, 16],
        [24, 8, 13, 12],
        [5, 5, 14, 13],
        [44, 23, 12, 10]
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 7],
        [7, 4],
        [1, 6],
        [6, 5],
        [5, 4],
        [2, 5],
        [2, 7]
      ]
    },
    mill: {
      rooms: [
        [5, 44, 12, 11],
        [5, 28, 14, 11],
        [25, 27, 11, 13],
        [44, 29, 13, 12],
        [43, 5, 14, 16],
        [24, 6, 13, 12],
        [5, 5, 14, 14],
        [25, 45, 13, 10]
      ],
      edges: [
        [0, 1],
        [1, 6],
        [6, 5],
        [5, 4],
        [4, 3],
        [3, 2],
        [2, 1],
        [2, 7],
        [7, 0]
      ]
    },
    monastery: {
      rooms: [
        [5, 43, 13, 12],
        [5, 26, 12, 11],
        [25, 24, 13, 16],
        [45, 26, 12, 12],
        [42, 5, 15, 15],
        [24, 5, 13, 12],
        [5, 5, 13, 13],
        [25, 45, 13, 10]
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [1, 6],
        [6, 5],
        [5, 4],
        [2, 5],
        [2, 7],
        [7, 0]
      ]
    }
  };
  const centers = m => m.rooms.map(r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }));
  function carve(m, x, y) {
    if (x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1) m.grid[y][x] = 0;
  }
  function room(m, r, round = false) {
    const [x, y, w, h] = r;
    m.rooms.push({ x, y, w, h });
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        if (
          !round ||
          Math.pow((xx + 0.5 - x - w / 2) / (w / 2), 2) +
            Math.pow((yy + 0.5 - y - h / 2) / (h / 2), 2) <
            1.05
        )
          carve(m, xx, yy);
      }
  }
  function lane(m, a, b, width = 3) {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 3);
    for (let i = 0; i <= steps; i++) {
      const x = Math.floor(a.x + ((b.x - a.x) * i) / steps),
        y = Math.floor(a.y + ((b.y - a.y) * i) / steps);
      for (let dy = -Math.floor(width / 2); dy <= Math.floor(width / 2); dy++)
        for (let dx = -Math.floor(width / 2); dx <= Math.floor(width / 2); dx++)
          carve(m, x + dx, y + dy);
    }
  }
  function obj(m, id, type, x, y, label, extra = {}) {
    m.objects.push({ id, type, x, y, label, ...extra });
  }
  function at(m, index, dx = 0, dy = 0) {
    const p = centers(m)[index];
    return { x: p.x + dx, y: p.y + dy };
  }
  function objectAt(m, id, type, index, label, extra = {}, dx = 0, dy = 0) {
    const p = at(m, index, dx, dy);
    obj(m, id, type, p.x, p.y, label, extra);
  }
  function group(m, index, types, serial) {
    const p = at(m, index);
    types.forEach((type, i) => {
      const pos = { x: p.x + [-2, 1, 2, -1][i % 4], y: p.y + [0, -2, 2, 2][i % 4] };
      if (C.canStand(m, pos.x, pos.y))
        m.actors.push({
          id: m.id + '-pack' + serial + '-' + i,
          type,
          ...pos,
          patrol: i === 0,
          elite: i === 0 && serial === 5
        });
    });
  }
  function build(spec) {
    const l = layouts[spec.theme] || layouts.crypt,
      m = {
        id: spec.id,
        name: spec.name,
        w: 62,
        h: 60,
        theme: spec.theme,
        grid: Array.from({ length: 60 }, () => Array(62).fill(1)),
        ground: Array.from({ length: 60 }, () =>
          new Uint8Array(62).fill(spec.theme === 'forest' ? 0 : 1)
        ),
        props: [],
        objects: [],
        actors: [],
        rooms: [],
        landmarks: [],
        sanctuaries: [],
        campaign: true,
        dungeonGroup: spec.group,
        floorNo: spec.floor,
        floorCount: spec.count,
        areaLevel: spec.level,
        danger: spec.level,
        goal: spec.goal,
        completionFlag: spec.done,
        story: spec.story
      };
    // Reorient successive floors at the same physical scale and change one loop.
    // Room identities stay stable so their story objects follow the authored room.
    const variant = (spec.floor - 1) % 4,
      mirrorX = variant === 1 || variant === 3,
      mirrorY = variant === 2 || variant === 3;
    l.rooms.forEach(([x, y, w, h], i) =>
      room(
        m,
        [mirrorX ? m.w - x - w : x, mirrorY ? m.h - y - h : y, w, h],
        spec.theme === 'forest' || (spec.round && [2, 4, 6].includes(i))
      )
    );
    const edges = l.edges.map(edge => edge.slice());
    if (variant === 1) {
      const remove = spec.theme === 'mill' ? [2, 7] : [2, 5],
        at = edges.findIndex(e => e[0] === remove[0] && e[1] === remove[1]);
      if (at >= 0) edges.splice(at, 1);
      edges.push(spec.theme === 'mill' ? [5, 7] : [3, 5]);
    }
    if (variant === 2) {
      const remove = spec.theme === 'forest' ? [2, 7] : [7, 0],
        at = edges.findIndex(e => e[0] === remove[0] && e[1] === remove[1]);
      if (at >= 0) edges.splice(at, 1);
      edges.push(spec.theme === 'forest' ? [3, 5] : [7, 3]);
    }
    if (variant === 3) {
      const at = edges.findIndex(e => e[0] === 2 && e[1] === 5);
      if (at >= 0) edges.splice(at, 1);
      edges.push([6, 2]);
    }
    m.layoutVariant = variant;
    m.connections = edges.map(e => e.slice());
    const p = centers(m);
    for (const [a, b] of edges) {
      if (spec.theme === 'forest') {
        const middle = {
          x: (p[a].x + p[b].x) / 2 + Math.sin(a + b) * 2,
          y: (p[a].y + p[b].y) / 2 + Math.cos(a + b) * 2
        };
        lane(m, p[a], middle, 3);
        lane(m, middle, p[b], 3);
      } else {
        const middle = variant % 2 ? { x: p[a].x, y: p[b].y } : { x: p[b].x, y: p[a].y };
        lane(m, p[a], middle, 3);
        lane(m, middle, p[b], 3);
      }
    }
    m.spawn = at(m, 0, 0, 1);
    objectAt(
      m,
      'return',
      'exit',
      0,
      spec.back === 'village'
        ? 'Return to the country road'
        : 'Return to ' + (C.MAPS[spec.back]?.name || 'the upper floor'),
      { to: spec.back, routeRole: 'back' },
      0,
      3
    );
    objectAt(m, m.id + '-rest', 'rest', 0, 'A sheltered pilgrim’s candle', {}, -3, -2);
    m.sanctuaries.push({ ...at(m, 0, -3, -2), r: 5 });
    if (spec.next)
      objectAt(
        m,
        'descent',
        'exit',
        4,
        'Descend · ' + spec.nextName,
        {
          to: spec.next,
          routeRole: 'forward',
          requires: spec.requires,
          locked:
            spec.requires === 'finalOpen'
              ? 'Bring the bellbinder parts to Hester, prepare the village, then speak to Mara.'
              : 'Explore this floor before continuing.'
        },
        3,
        -3
      );
    if (spec.boss) {
      const pos = at(m, 4);
      m.actors.push({ id: 'boss-' + spec.boss, type: spec.boss, boss: true, x: pos.x, y: pos.y });
      objectAt(
        m,
        'homeward',
        'exit',
        4,
        'Homeward passage · Bellhollow',
        {
          to: 'village',
          routeRole: 'shortcut',
          requires: spec.done,
          locked: 'The guardian still holds this passage.'
        },
        4,
        4
      );
    }
    const packs =
      spec.theme === 'crypt'
        ? [
            ['shambler', 'shambler'],
            ['guard', 'shambler'],
            ['listener', 'shambler'],
            ['rat', 'rat', 'shambler'],
            ['guard', 'watcher'],
            ['sealer', 'shambler']
          ]
        : spec.theme === 'forest'
          ? [
              ['rat', 'rat'],
              ['shambler', 'rat', 'rat'],
              ['fire', 'shambler'],
              ['watcher', 'rat'],
              ['guard', 'fire'],
              ['sealer', 'rat']
            ]
          : spec.theme === 'mill'
            ? [
                ['guard', 'shambler'],
                ['listener', 'guard'],
                ['sealer', 'shambler'],
                ['rat', 'rat', 'guard'],
                ['watcher', 'guard'],
                ['fire', 'shambler']
              ]
            : [
                ['guard', 'listener'],
                ['watcher', 'guard'],
                ['sealer', 'guard'],
                ['listener', 'fire'],
                ['guard', 'guard', 'watcher'],
                ['fire', 'sealer']
              ];
    [1, 2, 3, 5, 6, 7].forEach((index, i) =>
      group(m, index, packs[(i + spec.floor - 1) % packs.length], i)
    );
    if (!spec.boss && !spec.corven)
      group(m, 4, spec.theme === 'forest' ? ['rat', 'fire', 'shambler'] : ['guard', 'listener'], 6);
    objectAt(
      m,
      m.id + '-cache',
      'chest',
      6,
      'A sealed pilgrim’s cache',
      { gold: 12 + spec.level * 3, items: spec.first ? ['flint_mace'] : [], loot: true },
      -2,
      -2
    );
    objectAt(
      m,
      m.id + '-supply',
      'chest',
      7,
      'A forgotten supply chest',
      { gold: 10 + spec.level * 2, items: [], loot: true },
      2,
      1
    );
    objectAt(
      m,
      m.id + '-lore',
      'lore',
      7,
      spec.loreTitle || 'Words left behind',
      { title: spec.loreTitle || spec.name, text: spec.story },
      -3,
      -1
    );
    const roomNames = spec.names || [
      'Sheltered entrance',
      'Outer hall',
      'Crossing chamber',
      'East gallery',
      'Inner sanctuary',
      'Upper gallery',
      'Side chapel',
      'Pilgrim’s recess'
    ];
    m.rooms.forEach((r, i) => {
      m.landmarks.push({ id: m.id + '-room' + i, name: roomNames[i], ...at(m, i) });
      m.props.push(
        { type: 'torch', x: r.x + 2, y: r.y + 2 },
        { type: 'torch', x: r.x + r.w - 3, y: r.y + r.h - 3 }
      );
      const kind =
        spec.theme === 'forest'
          ? 'tree'
          : spec.theme === 'mill'
            ? 'gear'
            : spec.theme === 'monastery'
              ? 'shelf'
              : 'tomb';
      const positions = [
        [r.x + 1.5, r.y + 1.5],
        [r.x + r.w - 1.5, r.y + 1.5]
      ];
      positions.forEach(([x, y], j) => {
        m.props.push({ type: kind, x, y, seed: i * 2 + j });
      });
    });
    // A few solid pillars and banks make space matter without blocking exits.
    if (spec.theme !== 'forest') {
      for (const i of [2, 5]) {
        const r = m.rooms[i];
        for (const dx of [2, r.w - 3])
          for (const dy of [2, r.h - 3]) {
            const x = r.x + dx,
              y = r.y + dy;
            if (
              !m.actors.some(a => Math.hypot(a.x - x, a.y - y) < 1.5) &&
              !m.objects.some(o => Math.hypot(o.x - x, o.y - y) < 2)
            )
              m.grid[y][x] = 1;
          }
      }
    }
    if (spec.theme === 'forest') {
      for (let y = 2; y < 58; y += 3)
        for (let x = 2; x < 60; x += 3)
          if (m.grid[y][x] === 1 && (x * 7 + y * 11) % 5 < 2)
            m.props.push({ type: 'tree', x: x + 0.5, y: y + 0.5, seed: x + y });
    }
    if (spec.theme === 'mill') {
      for (const i of [2, 3]) {
        const r = m.rooms[i];
        for (let y = r.y + 2; y < r.y + r.h - 2; y++)
          if (y !== Math.floor(r.y + r.h / 2) && y !== Math.floor(r.y + r.h / 2) + 1) {
            const x = r.x + Math.floor(r.w / 2);
            if (
              !m.actors.some(a => Math.hypot(a.x - x, a.y - y) < 2) &&
              !m.objects.some(o => Math.hypot(o.x - x, o.y - y) < 2)
            ) {
              m.grid[y][x] = 2;
              m.ground[y][x] = 3;
            }
          }
      }
    }
    C.MAPS[m.id] = m;
    return m;
  }
  const specs = [
    {
      id: 'crypt',
      name: 'Cemetery Crypt · I · The Burial Halls',
      theme: 'crypt',
      group: 'crypt',
      floor: 1,
      count: 3,
      level: 1,
      back: 'village',
      next: 'crypt_depths',
      nextName: 'The Nameless Catacombs',
      goal: 'Find the broken altar, then descend into the catacombs.',
      first: true,
      story:
        'Fresh scratches cut through the family names. An unfinished inscription reads: No one offered this silence. The keeper carried the chapel seal farther below.',
      names: [
        'The mortuary stair',
        'Hall of family tombs',
        'The pallbearers’ crossing',
        'Gallery of broken names',
        'Catacomb stair',
        'Hall of empty lamps',
        'The keeper’s store',
        'Novice’s refuge'
      ]
    },
    {
      id: 'crypt_depths',
      name: 'Cemetery Crypt · II · The Nameless Catacombs',
      theme: 'crypt',
      group: 'crypt',
      floor: 2,
      count: 3,
      level: 2,
      back: 'crypt',
      next: 'crypt_oath',
      nextName: 'The Oath Chamber',
      round: true,
      goal: 'Follow the scratched-out names to the Oath Chamber.',
      story:
        'The old names stop at the vault door. A newer hand has written a single instruction over them: Obey the fourth note. Roots press between the stones.'
    },
    {
      id: 'crypt_oath',
      name: 'Cemetery Crypt · III · The Oath Chamber',
      theme: 'crypt',
      group: 'crypt',
      floor: 3,
      count: 3,
      level: 3,
      back: 'crypt_depths',
      boss: 'warden',
      done: 'graveDefeated',
      goal: 'Defeat the Grave Warden and recover the chapel seal.',
      story:
        'A bell fragment sits where the chapel seal once belonged. Its youngest engraving crosses the older word for consent. The keeper cannot read the change, but still defends it.'
    },
    {
      id: 'forest',
      name: 'Rootbound Wood · I · The Warden’s Trail',
      theme: 'forest',
      group: 'forest',
      floor: 1,
      count: 3,
      level: 4,
      back: 'village',
      next: 'forest_roots',
      nextName: 'The Memory Hollows',
      goal: 'Find Thalen’s altar and follow the roots deeper into the wood.',
      story:
        'The wardens marked the trail twice. Their older cuts lead toward the spring. Their newer cuts turn back toward the village, as if someone forgot why they had come.',
      names: [
        'The warden’s camp',
        'Broken trail',
        'The divided clearing',
        'Hunter’s hollow',
        'The root stair',
        'Old spring grove',
        'Thalen’s shrine',
        'The empty supply camp'
      ]
    },
    {
      id: 'forest_roots',
      name: 'Rootbound Wood · II · The Memory Hollows',
      theme: 'forest',
      group: 'forest',
      floor: 2,
      count: 3,
      level: 5,
      back: 'forest',
      next: 'forest_heart',
      nextName: 'The Rootbound Heart',
      goal: 'Recover the names and find the source of the stolen memories.',
      story:
        'A child’s name, a wedding promise and the shape of a familiar door have been pressed into the bark. The roots keep what the people have lost.'
    },
    {
      id: 'forest_heart',
      name: 'Rootbound Wood · III · The Rootbound Heart',
      theme: 'forest',
      group: 'forest',
      floor: 3,
      count: 3,
      level: 6,
      back: 'forest_roots',
      boss: 'matron',
      done: 'forestDone',
      goal: 'Defeat the Rootbound Matron and recover the ritual leaf.',
      story:
        'The Matron guards the spring around which the first covenant was spoken. She remembers the promise perfectly. The bell has made her enforce the wrong words.'
    },
    {
      id: 'mill',
      name: 'Blood Mill · I · The Floodgate Halls',
      theme: 'mill',
      group: 'mill',
      floor: 1,
      count: 3,
      level: 4,
      back: 'village',
      next: 'mill_cells',
      nextName: 'The Prison Galleries',
      goal: 'Follow the supply ledgers down to the prison galleries.',
      story:
        'Grain carts entered by the river. The ledgers record something else beneath every delivery: names, dates and the number of people who were still able to work.',
      names: [
        'The loading stair',
        'Floodgate hall',
        'Divided pump room',
        'Eastern sluice',
        'Prison stair',
        'The dry walkway',
        'Old cistern stair',
        'The tally room'
      ]
    },
    {
      id: 'mill_cells',
      name: 'Blood Mill · II · The Prison Galleries',
      theme: 'mill',
      group: 'mill',
      floor: 2,
      count: 3,
      level: 5,
      back: 'mill',
      next: 'mill_engine',
      nextName: 'The Red Engine',
      goal: 'Free Hester’s brother, then descend to the miller’s engine.',
      story:
        'The cell doors were fitted by Hester’s brother. On the back of the last lock he scratched the way to loosen it. He expected someone to come.',
      names: [
        'The warders’ stair',
        'The long gallery',
        'The counting cells',
        'The eastern galleries',
        'The engine stair',
        'The fever cells',
        'The locksmith’s cell',
        'The warders’ mess'
      ]
    },
    {
      id: 'mill_engine',
      name: 'Blood Mill · III · The Red Engine',
      theme: 'mill',
      group: 'mill',
      floor: 3,
      count: 3,
      level: 6,
      back: 'mill_cells',
      boss: 'miller',
      done: 'millDone',
      goal: 'Turn the pressure valve and defeat the Red Miller.',
      story:
        'The wheel drives no millstone. Its rods lead toward the high monastery. A copy of the covenant lists the living as fuel for their own protection.'
    },
    {
      id: 'monastery',
      name: 'Last Bell Monastery · I · The Silent Cloister',
      theme: 'monastery',
      group: 'monastery',
      floor: 1,
      count: 5,
      level: 8,
      back: 'village',
      next: 'monastery_archive',
      nextName: 'The Forbidden Archive',
      goal: 'Find the archive stair beyond the silent cloister.',
      story:
        'The doors of the guest rooms stand open. Every bed is made. No one left by the road. A bell rope hangs down a shaft whose bottom cannot be seen.'
    },
    {
      id: 'monastery_archive',
      name: 'Last Bell Monastery · II · The Forbidden Archive',
      theme: 'monastery',
      group: 'monastery',
      floor: 2,
      count: 5,
      level: 9,
      back: 'monastery',
      next: 'monastery_vigil',
      nextName: 'The Prior’s Vigil',
      goal: 'Read the original covenant before confronting Corven.',
      round: true,
      story:
        'Earlier copies repeat one condition: a household may refuse the saint’s protection. Corven’s annotations call this an error to be corrected.'
    },
    {
      id: 'monastery_vigil',
      name: 'Last Bell Monastery · III · The Prior’s Vigil',
      theme: 'monastery',
      group: 'monastery',
      floor: 3,
      count: 5,
      level: 10,
      back: 'monastery_archive',
      next: 'monastery_foundations',
      nextName: 'The Bell Foundations',
      requires: 'finalOpen',
      corven: true,
      goal: 'Confront Corven, then bring the bellbinder parts to Hester.',
      story:
        'Corven’s workbench holds the pieces Hester needs. Beside it lies a list of every person in Bellhollow. The final column has room for only one signature.'
    },
    {
      id: 'monastery_foundations',
      name: 'Last Bell Monastery · IV · The Bell Foundations',
      theme: 'monastery',
      group: 'monastery',
      floor: 4,
      count: 5,
      level: 12,
      back: 'monastery_vigil',
      next: 'sanctum',
      nextName: 'The Last Bell',
      goal: 'Carry the bellbinder through the foundations to the Last Bell.',
      story:
        'The bell’s foundation stones bear the first villagers’ handprints. The newer binding runs through them like an iron seam. The device in your pack answers each toll.'
    },
    {
      id: 'sanctum',
      name: 'Last Bell Monastery · V · The Last Bell',
      theme: 'sanctum',
      group: 'monastery',
      floor: 5,
      count: 5,
      level: 13,
      back: 'monastery_foundations',
      boss: 'saint',
      done: 'saintDefeated',
      goal: 'Defeat the Hollow Saint and free Bellhollow.',
      story:
        'The first note gathers. The second remembers. The third asks. Beneath all three, the saint’s fourth note speaks for everyone.'
    }
  ];
  for (const s of specs) build(s);
  const m = id => C.MAPS[id];
  objectAt(m('crypt'), 'borrowed-altar', 'borrow', 2, 'The broken altar');
  objectAt(
    m('crypt'),
    'ossuary-entry',
    'exit',
    6,
    'Side stair · Ossuary of Small Lights',
    { to: 'ossuary', routeRole: 'side' },
    3,
    2
  );
  objectAt(m('forest'), 'nature-altar', 'domain', 6, 'Altar of Thalen', { domain: 'nature' });
  objectAt(m('forest'), 'badge-a', 'badge', 6, 'A lost warden’s badge', {}, 2, -1);
  objectAt(m('forest_roots'), 'badge-b', 'badge', 7, 'A lost warden’s badge', {}, 2, 2);
  objectAt(m('forest_roots'), 'forest-names', 'names', 6, 'The memorial of lost names');
  objectAt(
    m('mill'),
    'cistern-entry',
    'exit',
    6,
    'Side stair · Drowned Cistern',
    { to: 'cistern', routeRole: 'side' },
    3,
    2
  );
  objectAt(m('mill_cells'), 'brother', 'prisoner', 6, 'Hester’s brother behind the bars');
  objectAt(m('mill_engine'), 'mill-valve', 'valve', 3, 'The auxiliary pressure valve');
  objectAt(m('monastery_archive'), 'archive', 'archive', 2, 'The original covenant');
  objectAt(
    m('monastery_archive'),
    'archive-burial',
    'lore',
    2,
    'The burial record',
    {
      stAction: 'evidence',
      flag: 'st_archive_burial',
      text: 'Ilse died in the fever winter after nursing the last patient through it. The village laid her beneath the bell tower so her vow would keep watch over the beds. No one wrote down whether she wished to stay.'
    },
    -3,
    2
  );
  objectAt(
    m('monastery_archive'),
    'archive-register',
    'lore',
    2,
    'Corven’s register',
    {
      stAction: 'evidence',
      flag: 'st_archive_register',
      text: 'Every forced vow is entered beside Ilse’s name, and each adds a command to the will growing around her. Breaking that will alone would not free the woman inside. The ward medicine, the unanswered rite and the original burial rite together could separate them.'
    },
    3,
    2
  );
  objectAt(m('monastery_archive'), 'burial-rite', 'rite', 7, 'The saint’s burial rite', {}, 0, 2);
  objectAt(m('monastery_archive'), 'shadow-altar', 'domain', 6, 'Altar of Neris', {
    domain: 'shadow'
  });
  objectAt(m('monastery_vigil'), 'corven-talk', 'corven', 4, 'Prior Corven Hale');
  objectAt(
    m('monastery_vigil'),
    'homeward',
    'exit',
    4,
    'Homeward passage · Hester’s forge',
    {
      to: 'village',
      routeRole: 'shortcut',
      requires: 'corvenDefeated',
      locked: 'Corven still holds the passage.'
    },
    4,
    4
  );
  // Only the final covenant uses three seals. Earlier bosses stand on their own.
  for (let i = 0; i < 3; i++)
    objectAt(
      m('sanctum'),
      'saint-seal' + i,
      'seal',
      4,
      'Covenant seal',
      { boss: 'saint' },
      [-4, 0, 4][i],
      [-3, 4, -3][i]
    );
  m('sanctum').props.push({ type: 'bell', ...at(m('sanctum'), 4, 0, -5) });
  C.CAMPAIGN = {
    revision: 5,
    mainFloors: specs.map(s => s.id),
    groups: {
      crypt: ['crypt', 'crypt_depths', 'crypt_oath'],
      forest: ['forest', 'forest_roots', 'forest_heart'],
      mill: ['mill', 'mill_cells', 'mill_engine'],
      monastery: [
        'monastery',
        'monastery_archive',
        'monastery_vigil',
        'monastery_foundations',
        'sanctum'
      ]
    }
  };
  // Side entrances stay attached to their original parent so older return links work.
  for (const id of ['ossuary', 'cistern', 'quarry', 'marshvault', 'cellar']) {
    m(id).repeatable = true;
    m(id).areaLevel = { ossuary: 3, cistern: 7, quarry: 8, marshvault: 8, cellar: 2 }[id];
    m(id).danger = m(id).areaLevel;
  }
  C.WORLD_REVISION = 5;
  const oldMigrate = C.migrateWorldSave;
  C.migrateWorldSave = function (save) {
    if ((save.worldRevision || 0) >= 5) return save;
    const s = JSON.parse(JSON.stringify(oldMigrate(save))),
      changed = new Set(C.CAMPAIGN.mainFloors);
    for (const id of changed) {
      const ws = s.world[id];
      if (ws) {
        ws.seen = [];
        delete ws.checkpoint;
        ws.dead = (ws.dead || []).filter(x => String(x).startsWith('boss-'));
      }
    }
    for (const [id, flag, boss] of [
      ['crypt_oath', 'graveDefeated', 'warden'],
      ['forest_heart', 'forestDone', 'matron'],
      ['mill_engine', 'millDone', 'miller'],
      ['monastery_vigil', 'corvenDefeated', 'corven'],
      ['sanctum', 'saintDefeated', 'saint']
    ])
      if (s.flags[flag]) {
        const ws =
          s.world[id] || (s.world[id] = { dead: [], opened: [], broken: [], seen: [], drops: [] });
        if (!ws.dead.includes('boss-' + boss)) ws.dead.push('boss-' + boss);
      }
    if (changed.has(s.area)) {
      s.player.x = m(s.area).spawn.x;
      s.player.y = m(s.area).spawn.y;
    }
    s.worldRevision = 5;
    return s;
  };
  const oldLoadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = oldLoadArea.call(this, id, notify);
    if (!result) return result;
    const map = this.map,
      ws = this.worldState();
    if (id === 'mill_engine' && this.flags.valveClosed) {
      const miller = this.enemies.find(e => e.type === 'miller');
      if (miller) miller.damage = Math.max(1, Math.round(miller.damage * 0.8));
    }
    if (map.campaign && !ws.entered) {
      ws.entered = true;
      this.addNote(map.name, map.story);
      if (notify) {
        this.toast(map.name, map.goal);
        this.emit('save');
      }
    }
    return result;
  };
  const oldObjective = G.objective;
  G.objective = function () {
    if (!this.map.campaign) {
      const f = this.flags;
      if (this.area === 'village' && f.finalOpen && !f.saintDefeated)
        return this.objects.find(o => o.to === 'monastery');
      if (
        this.area === 'village' &&
        f.confession &&
        !f.st_mara_reckoning &&
        !f.st_legacy &&
        !f.forestOpen &&
        !f.millOpen
      )
        return this.npcs.find(n => n.npc === 'mara') || oldObjective.call(this);
      return oldObjective.call(this);
    }
    const f = this.flags,
      find = id => this.objects.find(o => o.id === id),
      forward = find('descent'),
      home = find('homeward');
    if (this.area === 'crypt' && !f.borrowed) return find('borrowed-altar');
    if (this.area === 'monastery_archive' && !f.archiveRead) return find('archive');
    if (this.area === 'monastery_vigil' && !f.archiveRead) return find('return');
    if (this.area === 'monastery_vigil' && !f.corvenDefeated)
      return this.enemies.find(e => e.type === 'corven' && e.hp > 0) || find('corven-talk');
    if (this.area === 'monastery_vigil' && !f.finalOpen) return home;
    if (this.area === 'monastery_vigil' && f.finalOpen) return forward;
    const boss = this.enemies.find(e => e.boss && e.hp > 0);
    if (boss) return boss;
    if (home && (!home.requires || f[home.requires])) return home;
    if (forward) return forward;
    return find('return');
  };
  G.areaQuest = function () {
    if (!this.map.campaign) return null;
    const target = this.objective(),
      map = this.map;
    let hint = map.goal;
    if (this.area === 'monastery_vigil' && !this.flags.archiveRead)
      hint =
        'Return one floor and read the original covenant in the archive before confronting Corven.';
    if (target?.routeRole === 'forward')
      hint =
        'Follow the gold trail to ' +
        target.label.toLowerCase() +
        '. Side chambers hold supplies and testimony.';
    if (target?.routeRole === 'shortcut')
      hint = this.flags.saintDefeated
        ? 'The village is free. Return to Bellhollow.'
        : this.area === 'monastery_vigil'
          ? 'Return to Hester, prepare the bellbinder, then ask Mara about the final descent.'
          : 'Return to Bellhollow with your recovered evidence.';
    return { title: map.name, hint: () => hint, floor: map.floorNo, total: map.floorCount };
  };
  G.returnToVillage = function () {
    return this.beginHomewardPrayer();
  };
  G.canRestartExpedition = function () {
    return !!(
      this.map.repeatable &&
      this.enemies.every(e => e.hp <= 0) &&
      this.objects.some(
        o =>
          ['rest', 'exit'].includes(o.type) &&
          Math.hypot(o.x - this.player.x, o.y - this.player.y) < 3
      )
    );
  };
  G.restartExpedition = function () {
    if (!this.canRestartExpedition()) {
      this.toast(
        'The expedition is not finished',
        'Clear this side dungeon and return to its candle or stair.',
        true
      );
      return false;
    }
    const area = this.area,
      ws = this.worldState(),
      run = (ws.run || 0) + 1,
      dead = ws.dead.filter(id => id.startsWith('boss-')),
      newLayout = this.prepareNewDungeon?.(area);
    this.world[area] = {
      dead,
      opened: [],
      broken: ws.broken.slice(),
      seen: newLayout ? [] : ws.seen.slice(),
      drops: [],
      run
    };
    this.loadArea(area);
    this.toast(
      'A new expedition',
      newLayout
        ? 'Unfamiliar halls, new intruders and fresh supplies await. The freed guardian stays at rest.'
        : 'New intruders and supplies fill the abandoned passages. The freed guardian stays at rest.'
    );
    return true;
  };
  C.extendGame('interact', 'campaign', function (next, o) {
    if (
      o?.type === 'valve' &&
      this.area === 'mill_engine' &&
      !this.paused &&
      Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3
    ) {
      if (this.flags.valveClosed) {
        this.toast(
          'The pressure is already falling',
          'The Red Miller’s chains have lost some of their force.'
        );
        return true;
      }
      this.flag('valveClosed');
      const e = this.enemies.find(e => e.type === 'miller');
      if (e) e.damage = Math.max(1, Math.round(e.damage * 0.8));
      this.sound('gear');
      this.addNote(
        'A weakened engine',
        'The auxiliary valve reduced the force driving the Red Miller’s chains.'
      );
      this.toast('The pressure falls', 'The Red Miller’s chain strikes deal less damage.');
      this.emit('save');
      return true;
    }
    return next(o);
  });
  // The first two investigations remain parallel once their evidence is understood.
  C.QUESTS[8].hint = () => 'Confront Corven in the Prior’s Vigil beyond the monastery archive.';
  C.QUESTS[10].hint = f =>
    !f.finalOpen
      ? 'Tell Mara the bellbinder is ready.'
      : 'Return through the monastery to the Bell Foundations and descend to the Last Bell.';
  C.QUESTS[4].hint = f =>
    !f.st_mara_reckoning && !f.st_legacy && !f.forestOpen && !f.millOpen
      ? 'Tomas named Mara as a witness. Speak to her before you follow his clues.'
      : !f.forestOpen
        ? 'Show the root sample to Rowan at the west gate.'
        : 'Take the western copse trail. Descend through the Memory Hollows to the Rootbound Heart; the Matron holds the ritual leaf.';
  C.QUESTS[5].hint = f =>
    !f.millOpen
      ? 'Show the pipe fitting to Nella by the storehouse.'
      : 'Follow the riverbank to the mill. Search the Prison Galleries, then descend to the Red Engine.';
  // The forest and the mill are one investigation with two marks, taken in either order.
  C.TWO_MARKS = {
    id: 'marks',
    title: 'Two marks of the covenant',
    person: 'Rowan · Nella',
    check: f => f.forestDone && f.millDone,
    lines: f => [
      'The roots: ' + (f.forestDone ? 'the ritual leaf is recovered.' : C.QUESTS[4].hint(f)),
      'The pipe stamp: ' + (f.millDone ? 'the pumps are stopped.' : C.QUESTS[5].hint(f))
    ],
    hint: f => {
      if (!f.st_mara_reckoning && !f.st_legacy && !f.forestOpen && !f.millOpen)
        return C.QUESTS[4].hint(f);
      if (f.forestDone) return C.QUESTS[5].hint(f);
      if (f.millDone) return C.QUESTS[4].hint(f);
      if (f.forestOpen && f.millOpen)
        return 'Two marks, in either order: take the ritual leaf from the Rootbound Matron, and stop the Red Miller’s pumps.';
      if (f.forestOpen)
        return 'Find the ritual leaf in the Rootbound Heart, or first show Nella the pipe fitting by the storehouse.';
      if (f.millOpen)
        return 'Stop the Red Miller’s pumps, or first show Rowan the root sample at the west gate.';
      return 'Show Rowan the root sample at the west gate, and Nella the pipe fitting by the storehouse. Either can come first.';
    }
  };
  const activeQuest = C.activeQuest;
  C.activeQuest = f =>
    f.gateSaved && f.maraIntro && f.chapelRestored && f.confession && !C.TWO_MARKS.check(f)
      ? C.TWO_MARKS
      : activeQuest(f);
  C.bosses.warden.phaseText = 'Guard the sweeping mace. Strike while the keeper recovers.';
  C.bosses.matron.phaseText = 'Move between the roots. Interrupt the Matron’s growing prayer.';
  C.bosses.miller.phaseText = 'Step aside from the chain. The pressure valve weakens its force.';
})();
