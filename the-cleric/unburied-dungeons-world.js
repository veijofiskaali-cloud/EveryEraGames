'use strict';
// Seeded two-floor expeditions. Overworld entrances retain physical return links.
(() => {
  const C = Cleric;
  const definitions = [
    [
      'ub_cellar',
      'The Buried Farm',
      'ub_border',
      'crypt',
      'ub_custodian',
      'warden',
      'The Last Farmhand'
    ],
    [
      'ub_bandit',
      'The Broken Caravan',
      'ub_border',
      'mill',
      'ub_robber',
      'miller',
      'The Caravan Reaver'
    ],
    [
      'ub_grove',
      'The Hollow Grove',
      'ub_forest',
      'forest',
      'ub_hollowtree',
      'matron',
      'The Hollow Trunk'
    ],
    [
      'ub_fort',
      'The Pass Fortress',
      'ub_pass',
      'crypt',
      'ub_marshal',
      'warden',
      'The Snowbound Marshal'
    ],
    [
      'ub_catacombs',
      'The Unburied Catacombs',
      'ub_city',
      'crypt',
      'ub_keeper',
      'corven',
      'The Hollow Registrar'
    ],
    [
      'ub_court',
      'The Court Beneath the City',
      'ub_city',
      'monastery',
      'ub_judge',
      'corven',
      'The Last Judge'
    ],
    [
      'ub_sunken',
      'The Drowned Village',
      'ub_marsh',
      'mill',
      'ub_drowned',
      'drowned',
      'The Drowned Headman'
    ],
    [
      'ub_ship',
      'The Stranded Ship',
      'ub_coast',
      'mill',
      'ub_captain',
      'miller',
      'The Stranded Captain'
    ]
  ];
  C.UNBURIED_DUNGEONS = definitions.map(([id, name, region, theme, boss, behavior, bossName]) => ({
    id,
    name,
    region,
    boss,
    final: id + '_depths'
  }));
  const bossData = [
    [
      'ub_custodian',
      'The Last Farmhand',
      310,
      12,
      'Step out of his heavy sweep, then strike as he recovers.'
    ],
    ['ub_robber', 'The Caravan Reaver', 380, 14, 'Sidestep the chain and close in between casts.'],
    [
      'ub_hollowtree',
      'The Hollow Trunk',
      440,
      15,
      'Leave the growing roots, then strike between attacks.'
    ],
    [
      'ub_marshal',
      'The Snowbound Marshal',
      490,
      16,
      'His shield reduces damage. Power opens it for three seconds; guard the sweeping mace.'
    ],
    [
      'ub_keeper',
      'The Hollow Registrar',
      510,
      17,
      'Read the bolts and crossing light; use the space between them.'
    ],
    [
      'ub_judge',
      'The Last Judge',
      640,
      19,
      'Watch the crossing light and move between the marked strikes.'
    ],
    [
      'ub_drowned',
      'The Drowned Headman',
      500,
      17,
      'Leave the marked water before the wave arrives.'
    ],
    [
      'ub_captain',
      'The Stranded Captain',
      550,
      18,
      'Lure his chain across the marked ship support. Its collapse staggers him.'
    ]
  ];
  for (const [id, name, hp, damage, phaseText] of bossData)
    C.bosses[id] = {
      name,
      hp,
      damage,
      xp: 130 + Math.round((hp - 300) / 4),
      color: '#b29f84',
      phaseText
    };
  const texts = {
    ub_grove:
      'Two boundary lines are cut into the oldest roots: the city wall, and the village line drawn after the city fell. The grove has kept both, and both were tended.',
    ub_catacombs:
      'The burial testimony names each citizen laid here, and beside many names the living family that still tends the grave. The returned and the villagers share the same dead.',
    ub_ship:
      'The captain’s evacuation order: the citizens were to leave the city and be granted a new home beyond the old wall. The council’s seal is intact. The order was never revoked.'
  };
  // Room names follow the template's six rooms: three upper, then entrance,
  // middle and final room on the lower row.
  const roomNames = {
    ub_cellar: [
      'The root cellar',
      'The seed store',
      'The tenants’ stair',
      'The cellar door',
      'The furrowed hall',
      'The threshing floor'
    ],
    ub_bandit: [
      'The wagon yard',
      'The split crates',
      'The badge pile',
      'The broken axle',
      'The Reaver’s camp',
      'The strongbox pit'
    ],
    ub_grove: [
      'The warden’s post',
      'The ring of stumps',
      'The root gallery',
      'The grove mouth',
      'The boundary roots',
      'The hollow heart'
    ],
    ub_fort: [
      'The guardroom',
      'The relief board',
      'The cold armoury',
      'The gatehouse',
      'The parade ground',
      'The marshal’s wall'
    ],
    ub_catacombs: [
      'The family niches',
      'The roll chamber',
      'The unnamed shelves',
      'The catacomb stair',
      'The ossuary walk',
      'The registrar’s desk'
    ],
    ub_court: [
      'The witness benches',
      'The clerks’ hall',
      'The sealed archive',
      'The court steps',
      'The gallery of claims',
      'The judgment hall'
    ],
    ub_sunken: [
      'The drowned lane',
      'The lamp keeper’s house',
      'The submerged chapel',
      'The flood line',
      'The headman’s yard',
      'The black crossing'
    ],
    ub_ship: [
      'The empty berths',
      'The chart room',
      'The hold',
      'The gangway',
      'The broken mast',
      'The captain’s deck'
    ]
  };
  const base = C.MAPS.ab_hospice;
  for (const [id, name, region, theme, boss, behavior, bossName] of definitions) {
    for (let floor = 1; floor <= 2; floor++) {
      const mid = floor === 1 ? id : id + '_depths';
      const m = {
        ...base,
        id: mid,
        name: name + ' · ' + (floor === 1 ? 'The Approach' : 'The Inner Chamber'),
        theme,
        afterbell: false,
        storyChapter: true,
        areaLevel: floor + 9,
        danger: floor + 9,
        grid: base.grid.map(r => Array.from(r)),
        ground: base.ground.map(r => Array.from(r)),
        rooms: base.rooms.map(r => ({ ...r })),
        props: base.props.map(p => ({ ...p })),
        objects: [],
        actors: [],
        landmarks: base.rooms.map((r, i) => ({
          id: mid + '-' + (i + 1),
          name: roomNames[id][i],
          x: r.x + r.w / 2,
          y: r.y + r.h / 2
        })),
        sanctuaries: [{ x: 12, y: 32, r: 5 }],
        spawn: { x: 12, y: 32 }
      };
      const add = (id, type, x, y, label, extra = {}) =>
        m.objects.push({ id, type, x, y, label, ...extra });
      add(
        'return',
        'exit',
        12,
        35,
        floor === 1 ? 'Return to the open road' : 'Return to the approach',
        { to: floor === 1 ? region : id, routeRole: 'back' }
      );
      add(mid + '-rest', 'rest', 8, 30, 'A sheltered candle');
      if (floor === 1)
        add(mid + '-down', 'exit', 55, 34, 'Descend to the inner chamber', {
          to: id + '_depths',
          routeRole: 'forward'
        });
      const named =
        {
          ub_cellar_depths: 'ub_pilgrim_wraps',
          ub_bandit_depths: 'ub_echo_ring',
          ub_grove_depths: 'ub_grove_boots',
          ub_sunken_depths: 'ub_marsh_veil',
          ub_ship_depths: 'ub_choir_ring',
          ub_court_depths: 'ub_witness_amulet',
          ub_fort: 'ub_cantor_robe',
          ub_fort_depths: 'ub_wardshield',
          ub_catacombs_depths: 'ub_benediction_mace'
        }[mid] || null;
      add(
        mid + '-cache',
        'chest',
        31,
        9,
        named ? 'A sealed reliquary' : 'A travelling supply chest',
        { gold: 35, items: named ? [named] : [], loot: !named, level: 10 + floor }
      );
      const kinds = [
        ['guard', 'guard'],
        ['listener', 'listener'],
        ['shambler', 'shambler'],
        ['ab_hound', 'rat'],
        ['ab_shield', 'guard'],
        ['ab_duelist', 'guard']
      ];
      const positions = [
        [10, 10],
        [33, 10],
        [53, 10],
        [30, 30],
        [54, 29],
        [35, 13]
      ];
      positions.forEach(([x, y], i) => {
        const [type, behavior] = kinds[(i + floor) % kinds.length];
        m.actors.push({ id: mid + '-foe-' + i, type, behavior, x, y, patrol: i % 2 === 0 });
      });
      if (floor === 2 && id !== 'ub_court')
        m.actors.push({ id: 'boss-' + boss, type: boss, behavior, boss: true, x: 55, y: 31 });
      if (floor === 2 && texts[id]) {
        const part = id.slice(3);
        add(
          'ub-evidence-' + part,
          'lore',
          33,
          32,
          'Evidence: ' +
            {
              grove: 'the forest record',
              catacombs: 'the burial testimony',
              ship: 'the captain’s order'
            }[part],
          { ubDungeonEvidence: true, flag: 'ub_evidence_' + part, text: texts[id] }
        );
      }
      if (floor === 2 && id === 'ub_ship')
        add('ub-ship-support', 'lore', 51, 32, 'Ship support · lure the chain here', {
          ubChainSupport: true,
          stAction: 'ub_chain_support'
        });
      if (floor === 2 && id === 'ub_court')
        add('ub-judge-seat', 'lore', 54, 32, 'The empty judgment seat', {
          ubDungeonEvidence: true,
          flag: 'ub_court_found',
          text: 'The Last Judge waits nearby. Bring the three records to the hearing before choosing the future of the city.'
        });
      C.MAPS[mid] = m;
    }
  }
  const counts = {};
  for (const [id, name, region] of definitions) {
    const n = counts[region] || 0;
    counts[region] = n + 1;
    const w = C.MAPS[region];
    if (!w) throw Error('Missing expansion region ' + region);
    const [x, y] = n ? [86.5, 72.5] : [22.5, 22.5];
    w.objects.push({
      id: id + '-door',
      type: 'exit',
      to: id,
      x,
      y,
      label: name,
      routeRole: 'side'
    });
    w.landmarks.push({ id: id + '-landmark', name, x, y });
    w.props.push({ type: 'torch', x: x - 1.5, y: y - 1.5 });
  }
})();
