'use strict';
(() => {
  const C = Cleric,
    m = C.MAPS.village;
  C.WORLD_REVISION = 4;
  // Preserve object identities and save coordinates. Only the entrances move.
  function clearing(x, y, r = 4) {
    for (let yy = Math.floor(y - r); yy <= y + r; yy++)
      for (let xx = Math.floor(x - r); xx <= x + r; xx++)
        if (xx > 0 && yy > 0 && xx < m.w - 1 && yy < m.h - 1) {
          m.grid[yy][xx] = 0;
          if (m.ground[yy][xx] !== 3) m.ground[yy][xx] = 0;
        }
    m.props = m.props.filter(p => p.type !== 'tree' || Math.hypot(p.x - x, p.y - y) > r);
  }
  function road(points, width = 3) {
    m.roads.push({ points, width, surface: 2 });
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3);
      for (let j = 0; j <= n; j++) {
        const x = a[0] + ((b[0] - a[0]) * j) / n,
          y = a[1] + ((b[1] - a[1]) * j) / n;
        for (let yy = Math.floor(y - width / 2 - 1); yy <= y + width / 2 + 1; yy++)
          for (let xx = Math.floor(x - width / 2 - 1); xx <= x + width / 2 + 1; xx++)
            if (m.grid[yy]?.[xx] !== undefined) {
              m.grid[yy][xx] = 0;
              m.ground[yy][xx] = 2;
            }
      }
    }
  }
  const entrances = [
    [
      'crypt-door',
      12.5,
      29.5,
      'The old cemetery crypt',
      [
        [32, 46],
        [24, 41],
        [17, 35],
        [12.5, 29.5]
      ],
      'West of Bellhollow, follow the burial road through the old cemetery. The crypt is beneath the ruined mortuary.'
    ],
    [
      'forest-door',
      9.5,
      75.5,
      'The deep Rootbound Wood',
      [
        [18, 72],
        [13, 73],
        [9.5, 75.5]
      ],
      'Take the south road, turn west across the meadow, then follow the trees into the western copse.'
    ],
    [
      'mill-door',
      98.5,
      61.5,
      'The Blood Mill · riverside entrance',
      [
        [112, 48],
        [106, 54],
        [99, 58],
        [98.5, 61.5]
      ],
      'Cross the east bridge to Riverford. Follow the downstream track south-west to the watermill on the east bank.'
    ],
    [
      'monastery-door',
      128.5,
      24.5,
      'The Monastery of the Last Bell',
      [
        [117, 14],
        [123, 18],
        [126, 22],
        [128.5, 24.5]
      ],
      'Beyond Riverford, climb north to Hillwatch. The old abbey road continues east into the high ruins.'
    ],
    [
      'cellar-door',
      12.5,
      104.5,
      'The crofters’ bakehouse cellar',
      [
        [16, 99],
        [14, 102],
        [12.5, 104.5]
      ],
      'The old bakehouse stands in the crofters’ fields far south-west of the village.'
    ]
  ];
  for (const [id, x, y, label, points, directions] of entrances) {
    const o = m.objects.find(o => o.id === id);
    Object.assign(o, { x, y, label, directions });
    clearing(x, y, 4);
    road(points);
    const name = label.split(' · ')[0];
    m.landmarks.push({ id: 'landmark-' + id, name, x: x + 2, y: y + 3 });
    m.objects.push({
      id: 'signpost-' + id,
      type: 'sign',
      x: x - 2,
      y: y + 2,
      label: name,
      text: directions
    });
    m.props.push({ type: 'torch', x: x - 1.5, y: y - 1.8 });
    C.MAPS[o.to].objects.find(o => o.id === 'return').label =
      'Return to ' +
      {
        crypt: 'the old cemetery',
        forest: 'the western copse',
        mill: 'the riverbank',
        monastery: 'the high abbey road',
        cellar: 'the crofters’ fields'
      }[o.to];
  }
  // Give each entrance a physical setting rather than a door standing in a square.
  for (const [x, y] of [
    [8, 27],
    [9, 32],
    [15, 26],
    [17, 29],
    [15, 34]
  ])
    m.props.push({ type: 'tomb', x, y });
  for (const [x, y] of [
    [125, 21],
    [131, 22],
    [131, 27],
    [126, 28]
  ])
    m.props.push({ type: 'tomb', x, y });
  m.props.push(
    { type: 'building', kind: 'store', x: 95, y: 56, w: 5, h: 4 },
    { type: 'gear', x: 93, y: 58 },
    { type: 'gear', x: 95, y: 60 },
    { type: 'building', kind: 'house', x: 7, y: 100, w: 4, h: 3 }
  );
  for (const b of m.props.filter(o => o.type === 'building'))
    for (let y = Math.floor(b.y); y < b.y + b.h; y++)
      for (let x = Math.floor(b.x); x < b.x + b.w; x++) m.grid[y][x] = 1;
  // Shelter before each long descent; none of the entrances is in the central town.
  for (const [id, x, y] of [
    ['cemetery-road', 19, 37],
    ['mill-bank', 102, 63],
    ['abbey-road', 130, 17]
  ]) {
    m.objects.push({ id: 'rest-' + id, type: 'rest', x, y, label: 'A sheltered roadside candle' });
    clearing(x, y, 1);
  }
  // Keep approach paths legible and arrival free of ambushes.
  m.actors = m.actors.filter(
    a => a.type === 'npc' || !entrances.some(e => Math.hypot(a.x - e[1], a.y - e[2]) < 4)
  );
  // Open countryside must also be walkable countryside. The former rectangular
  // clearing boundaries would otherwise become invisible walls in the new grass.
  for (let y = 2; y < m.h - 2; y++)
    for (let x = 2; x < m.w - 2; x++) if (m.grid[y][x] === 1) m.grid[y][x] = 0;
  for (const b of m.props.filter(o => o.type === 'building'))
    for (let y = Math.floor(b.y); y < b.y + b.h; y++)
      for (let x = Math.floor(b.x); x < b.x + b.w; x++) m.grid[y][x] = 1;
  for (const tree of m.props.filter(o => o.type === 'tree')) {
    const x = Math.floor(tree.x),
      y = Math.floor(tree.y);
    if (
      Math.hypot(tree.x - m.spawn.x, tree.y - m.spawn.y) < 3 ||
      m.ground[y]?.[x] === 2 ||
      m.objects.some(o => Math.hypot(o.x - tree.x, o.y - tree.y) < 1.6) ||
      m.actors.some(o => Math.hypot(o.x - tree.x, o.y - tree.y) < 2)
    )
      continue;
    if (m.grid[y]?.[x] === 0) m.grid[y][x] = 1;
  }
  for (let y = 3; y < m.h - 3; y += 3)
    m.props.push({ type: 'tree', x: m.w - 2.5, y: y + 0.5, seed: y });
  for (let x = 3; x < m.w - 3; x += 3) m.props.push({ type: 'tree', x: x + 0.5, y: 1.5, seed: x });
  const migrate = C.migrateWorldSave;
  C.migrateWorldSave = function (save) {
    if ((save.worldRevision || 0) >= 4) return save;
    const s = migrate(save);
    s.worldRevision = 4;
    return s;
  };
  // Travel from the directory follows the same physical roads as mouse movement.
  C.Game.prototype.townTravel = function (id) {
    if (this.area !== 'village') return false;
    const o = this.npcs.find(n => n.id === id) || this.objects.find(o => o.id === id);
    return o ? this.approach(o) : false;
  };
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const doors = {
      mara: 'crypt-door',
      rowan: 'forest-door',
      nella: 'mill-door',
      tomas: 'monastery-door'
    };
    // Review D-06: each asks to be asked only once the story has named the place.
    const f = g.flags || {},
      named = {
        mara: f.maraIntro,
        rowan: f.confession || f.forestOpen,
        nella: f.confession || f.millOpen,
        tomas: f.archiveOpen || f.millDone
      };
    const o = named[id] && m.objects.find(o => o.id === doors[id]);
    if (o)
      d.options.push({
        label: 'Ask for directions to ' + o.label.split(' · ')[0].replace(/^The /, 'the ') + '.',
        action: () => {
          g.addNote(o.label, o.directions);
          return o.directions;
        }
      });
    return d;
  };
  C.MAPS.crypt.name = 'The Cemetery Crypt';
})();
