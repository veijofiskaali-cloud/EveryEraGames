'use strict';
(() => {
  const C = Cleric;
  C.STORY = { revision: 14, areas: ['st_house', 'st_procession', 'st_shrine'] };
  const person = (name, role, frame, intro) => ({
    name,
    role,
    // The village meeting is five people, not one: it keeps the bell sigil.
    art: frame === null ? undefined : { atlas: 'people', frame },
    color: '#84765e',
    face: '#c1a28a',
    hair: '#57473c',
    intro
  });
  Object.assign(C.NPCS, {
    st_lysa: person(
      'Lysa Ash',
      'Nella’s niece · a familiar face',
      0,
      'You used to bring Mara clean bandages. She made me fold them again whenever you left the corners hanging out. My hand is worse than it looks. Will you help?'
    ),
    st_traveller: person(
      'Evin Mere',
      'A traveller with fever',
      5,
      'I stopped here because I could no longer climb the road. Mara has kept a place by the fire.'
    ),
    st_prior: person(
      'Prior Corven Hale',
      'The prior on the village road',
      3,
      'Keep the patient still. I can stop the fever.'
    ),
    st_knight: person(
      'Sister Ysra',
      'Corven’s sworn mace',
      7,
      'The prior wants the seal returned. Put it down and take your hands off the weapon.'
    ),
    st_council: person(
      'The village meeting',
      'Mara, Nella, Rowan, Hester and Tomas',
      null,
      'We need food, medicine and a way out. Tell us what the roads can support.'
    ),
    st_household: person(
      'Joren Ash',
      'The locked house',
      1,
      'I put the handbell in the cupboard. It rings there anyway. Lysa is welcome here when the rooms are safe.'
    ),
    st_healer: person(
      'Ilse',
      'The healer beneath the bell',
      2,
      'Water, please. After that, tell me how long I have been here.'
    ),
    st_predecessor: person(
      'The Last Keeper',
      'A cleric whose vow outlived its purpose',
      6,
      'I promised no pilgrim would leave my care. When they asked to go, I held the doors shut.'
    )
  });
  Object.assign(C.bosses, {
    st_knight: {
      name: 'Sister Ysra · the prior’s mace',
      hp: 290,
      damage: 12,
      xp: 75,
      color: '#ae9678',
      phaseText: 'Watch her raised mace. Her next encounter remembers your most-used strike.'
    },
    st_house_spirit: {
      name: 'The Guest in the Walls',
      hp: 250,
      damage: 11,
      xp: 85,
      color: '#b7a59b',
      phaseText: 'Break its summoned bodies, then mend the marked binding.'
    },
    st_bearer: {
      name: 'The Empty Pallbearer',
      hp: 340,
      damage: 13,
      xp: 110,
      color: '#aaa286',
      phaseText: 'Step aside from the chain. The coffin carries a living name.'
    },
    st_keeper: {
      name: 'The Last Keeper',
      hp: 420,
      damage: 15,
      xp: 140,
      color: '#bda879',
      phaseText: 'Read the toll and crossing light. Unbind the vow at the altar after the fight.'
    }
  });
  Object.assign(C.ITEMS, {
    st_ysra_mace: {
      name: 'Ysra’s Road Mace',
      slot: 'weapon',
      tier: 'relic',
      damage: 25,
      speed: 0.57,
      range: 1.55,
      stagger: 0.13,
      desc: 'The worn haft carries three tally marks. Earned at the end of Ysra’s pursuit.'
    },
    st_pilgrim_token: {
      name: 'The Unfinished Vow',
      slot: 'amulet',
      tier: 'relic',
      health: 12,
      faith: 14,
      desc: 'The abandoned shrine teaches a lasting change to Mend. Its lesson remains even without this token.'
    }
  });
  const locations = [
    [12, 11],
    [33, 11],
    [54, 11],
    [12, 32],
    [33, 32],
    [54, 32]
  ];
  function area(id, name, source, level) {
    const base = C.MAPS[source],
      m = {
        ...base,
        id,
        name,
        storyChapter: true,
        afterbell: false,
        areaLevel: level,
        danger: level,
        grid: base.grid.map(r => Array.from(r)),
        ground: base.ground.map(r => Array.from(r)),
        rooms: base.rooms.map(r => ({ ...r })),
        objects: [],
        actors: [],
        props: base.props.map(r => ({ ...r })),
        landmarks: [],
        sanctuaries: [{ x: 12, y: 32, r: 5 }],
        spawn: { x: 12, y: 32 }
      };
    const add = (key, type, i, label, extra = {}, dx = 0, dy = 0) => {
      const [x, y] = locations[i];
      m.objects.push({ id: key, type, x: x + dx, y: y + dy, label, ...extra });
    };
    add(
      'return',
      'exit',
      3,
      'Return to the country road',
      { to: 'village', routeRole: 'back' },
      0,
      3
    );
    add(id + '-rest', 'rest', 3, 'A sheltered pilgrim’s candle', {}, -4, -2);
    add(
      id + '-cache',
      'chest',
      1,
      'A travelling supply chest',
      { loot: true, gold: 30, items: [] },
      -3,
      -2
    );
    [0, 1, 2, 4, 5].forEach((i, k) => {
      const [x, y] = locations[i];
      for (let j = 0; j < 2; j++)
        m.actors.push({
          id: id + '-foe-' + k + '-' + j,
          type: j ? 'shambler' : k % 2 ? 'listener' : 'guard',
          x: x + j * 2 - 2,
          y: y - 2
        });
    });
    if (id === 'st_house') {
      add('st-house-diary', 'lore', 0, 'The household’s account', {
        stAction: 'evidence',
        flag: 'st_house_diary',
        text: 'Joren heard his dead mother call from the cupboard. The sound stopped whenever the small bell was wrapped in cloth.'
      });
      add('st-house-lock', 'lore', 1, 'A bent lock with Hester’s stamp', {
        stAction: 'evidence',
        flag: 'st_house_lock',
        text: 'Someone bent the lock from inside the cupboard. Hester’s stamp identifies the replacement she fitted.'
      });
      add('st-house-bell', 'lore', 2, 'The wrapped handbell', { stAction: 'house_anchor' });
      add('st-house-ward', 'lore', 5, 'The binding on the hearth', { stAction: 'house_rite' });
      m.actors.push({ id: 'st-joren', type: 'npc', npc: 'st_household', x: 10, y: 12 });
      m.landmarks = locations.map(([x, y], i) => ({
        id: id + i,
        x,
        y,
        name: [
          'The shuttered bedroom',
          'The joiner’s room',
          'The ringing cupboard',
          'The doorstep',
          'The broken kitchen',
          'The cold hearth'
        ][i]
      }));
    } else if (id === 'st_procession') {
      add('st-procession-cloth', 'lore', 0, 'A flour-stained burial cloth', {
        stAction: 'evidence',
        flag: 'st_procession_cloth',
        text: 'The cloth carries the Ash household mark. The fresh stitching is Nella’s.'
      });
      add('st-procession-orders', 'lore', 2, 'The prior’s collection order', {
        stAction: 'evidence',
        flag: 'st_collection_order',
        text: 'Corven promised the recovered patients could leave. His signed order instead binds Lysa Ash to permanent service at the next toll.'
      });
      add('st-coffin', 'lore', 4, 'The coffin that walks', { stAction: 'procession_start' });
      add('st-procession-cross', 'lore', 5, 'The burial-road crossing', {
        stAction: 'procession_finish'
      });
      m.actors.push({
        id: 'boss-st-bearer',
        type: 'st_bearer',
        behavior: 'miller',
        boss: true,
        x: 55,
        y: 30
      });
      m.landmarks = locations.map(([x, y], i) => ({
        id: id + i,
        x,
        y,
        name: [
          'The abandoned cart',
          'The willow track',
          'The collector’s post',
          'The quiet verge',
          'The waiting procession',
          'The burial-road crossing'
        ][i]
      }));
    } else {
      for (const [i, key, text] of [
        [0, 'name', 'The keeper was called Meret. She treated pilgrims of four faiths.'],
        [1, 'vow', 'Her first vow promised shelter until each pilgrim chose to leave.'],
        [
          2,
          'failure',
          'During the fever she barred the doors. The pilgrims died inside, and her vow kept her at the threshold.'
        ]
      ])
        add('st-shrine-' + key, 'lore', i, 'The keeper’s ' + key, {
          stAction: 'evidence',
          flag: 'st_shrine_' + key,
          text
        });
      add('st-shrine-altar', 'lore', 5, 'Renew the abandoned shrine', { stAction: 'shrine' });
      m.actors.push({
        id: 'boss-st-keeper',
        type: 'st_keeper',
        behavior: 'corven',
        boss: true,
        x: 55,
        y: 31
      });
      m.landmarks = locations.map(([x, y], i) => ({
        id: id + i,
        x,
        y,
        name: [
          'The keeper’s bed',
          'The first vow',
          'The locked threshold',
          'Pilgrim’s landing',
          'The divided sanctuary',
          'The fourfold altar'
        ][i]
      }));
    }
    C.MAPS[id] = m;
  }
  area('st_house', 'The House Behind the Shutters', 'ab_hospice', 4);
  area('st_procession', 'The Night Procession', 'ab_road', 6);
  area('st_shrine', 'The Abandoned Sanctuary', 'ab_hospice', 8);
  const world = C.MAPS.village;
  // Attach small paths to existing country roads, away from the village walls.
  function door(id, to, x, y, from, flag, label) {
    world.objects.push({
      id,
      type: 'exit',
      to,
      x,
      y,
      label,
      requires: flag,
      locked: 'Ask the villagers about this place. The journal records the person to speak with.',
      routeRole: 'side'
    });
    world.landmarks.push({ id: id + '-mark', name: label, x, y });
    world.props.push({ type: 'torch', x: x - 1.5, y: y - 1.5 });
    const n = Math.ceil(Math.hypot(x - from[0], y - from[1]) * 2);
    for (let i = 0; i <= n; i++) {
      const px = from[0] + ((x - from[0]) * i) / n,
        py = from[1] + ((y - from[1]) * i) / n;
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
  door(
    'st-house-door',
    'st_house',
    23.5,
    33.5,
    [12.5, 29.5],
    'st_house_open',
    'The shuttered house'
  );
  door(
    'st-procession-door',
    'st_procession',
    53.5,
    94.5,
    [62.5, 101.5],
    'st_procession_open',
    'The night procession'
  );
  door(
    'st-shrine-door',
    'st_shrine',
    117.5,
    18.5,
    [128.5, 24.5],
    'st_shrine_open',
    'The abandoned sanctuary'
  );
})();
