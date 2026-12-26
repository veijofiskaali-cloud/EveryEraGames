'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clone = x => JSON.parse(JSON.stringify(x));
  const has = (g, key) => !!g.flags[key];
  function note(g, key, title, text, xp = 20) {
    if (g.flags[key]) return false;
    g.flag(key);
    g.addNote(title, text);
    g.reward(title, text, xp);
    g.syncStory();
    return true;
  }
  function mark(g, text, id = 'bell') {
    g.sound(id);
    g.emit('caption', { text });
    g.toast('The fourth note', text);
  }
  function spot(g, origin, gap = 1.3, far = 0) {
    const occupied = [...g.objects, ...g.npcs, ...g.enemies.filter(e => e.hp > 0)];
    for (let r = 0; r <= 10; r++)
      for (let j = 0; j < (r ? 16 : 1); j++) {
        const a = (j * Math.PI) / 8,
          q = {
            x: Math.floor(origin.x + Math.cos(a) * r) + 0.5,
            y: Math.floor(origin.y + Math.sin(a) * r) + 0.5
          };
        if (
          C.canStand(g.map, q.x, q.y) &&
          dist(q, g.player) >= far &&
          occupied.every(o => dist(o, q) >= gap)
        ) {
          const route = C.route(g.map, g.map.spawn, q);
          if (route.length || dist(q, g.map.spawn) < 1) return q;
        }
      }
    return null;
  }
  function object(g, id, type, origin, label, extra = {}) {
    let o = g.objects.find(o => o.id === id);
    if (o) return o;
    const p = spot(g, origin);
    if (!p) return null;
    o = { id, type, ...p, label, hp: 30, ...extra };
    g.objects.push(o);
    return o;
  }
  function npc(g, id, who, origin) {
    let n = g.npcs.find(n => n.id === id);
    if (n) return n;
    const p = spot(g, origin);
    if (!p) return null;
    n = { id, type: 'npc', npc: who, ...p, face: 1, step: 0 };
    g.npcs.push(n);
    return n;
  }
  function enemy(g, id, type, behavior, origin, extra = {}) {
    let e = g.enemies.find(e => e.id === id && e.hp > 0);
    if (e) return e;
    const p = spot(g, origin, 1, 3.3);
    if (!p) return null;
    e = g.makeEnemy({ id, type, behavior, ...p, ...extra });
    g.enemies.push(e);
    return e;
  }
  function go(g, area, id, kind = 'object') {
    if (g.area === area)
      return (kind === 'npc' ? g.npcs : kind === 'enemy' ? g.enemies : g.objects).find(o =>
        kind === 'npc' ? o.npc === id : kind === 'enemy' ? o.type === id && o.hp > 0 : o.id === id
      );
    const queue = [{ id: g.area, first: null }],
      seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      if (p.id === area) return g.objects.find(o => o.id === p.first);
      for (const o of C.MAPS[p.id]?.objects || [])
        if (o.type === 'exit' && (!o.requires || g.flags[o.requires]))
          queue.push({ id: o.to, first: p.first || o.id });
    }
    return null;
  }
  const intro = g =>
    !g.flags.st_intro_done &&
    !g.flags.st_legacy &&
    !g.flags.graveDefeated &&
    !g.flags.confession &&
    !g.flags.saintDefeated;
  const knightAreas = ['crypt_oath', 'mill_cells', 'monastery_vigil'];
  function knightStage(g) {
    const f = g.flags;
    return !f.st_knight_1 ? 1 : !f.st_knight_2 ? 2 : !f.st_knight_3 ? 3 : 0;
  }
  function knightReady(g) {
    const n = knightStage(g);
    return n && g.area === knightAreas[n - 1] && (n !== 1 || g.flags.graveDefeated);
  }
  function setHouseLabels(g) {
    for (const o of g.objects) {
      if (o.id === 'st-house-bell')
        o.label = g.flags.st_house_anchor ? 'The silenced handbell' : 'The wrapped handbell';
      if (o.id === 'st-house-ward')
        o.label = g.flags.st_house_done
          ? 'The restored hearth'
          : g.flags.st_house_active
            ? 'Mend the binding · ' + (g.flags.st_house_mends || 0) + '/3'
            : 'The binding on the hearth';
    }
  }
  G.syncStory = function () {
    const f = this.flags;
    if (!f.st_revision) f.st_revision = 14;
    if (this.area === 'village') {
      // Lysa leaves for Riverford if Corven serves the wards (hearing.js).
      if (f.st_hearing_lysa_gone) this.npcs = this.npcs.filter(n => n.npc !== 'st_lysa');
      else if (!this.npcs.some(n => n.npc === 'st_lysa'))
        npc(this, 'st-lysa', 'st_lysa', { x: 41, y: 48 });
      const l = this.npcs.find(n => n.npc === 'st_lysa');
      if (l) {
        l.storyBound = !!(f.st_first_toll && !f.st_toll_broken) || f.st_ending === 'command';
        l.storyWounded = !!(f.st_intro && !f.st_patient_healed);
      }
      // Review S-01: a prior who fell (or was taken) in the monastery is not in the square.
      const priorNeeded =
        f.graveDefeated &&
        !f.saintDefeated &&
        !f.corvenDefeated &&
        (!f.st_corven_first ||
          (!f.st_prior_departed && !f.millDone) ||
          (f.millDone && !f.st_corven_demand));
      if (priorNeeded) {
        npc(this, 'st-prior', 'st_prior', { x: 51, y: 48 });
        npc(this, 'st-fever-traveller', 'st_traveller', { x: 52, y: 46 });
      } else this.npcs = this.npcs.filter(n => !['st-prior', 'st-fever-traveller'].includes(n.id));
      if (f.pactInterpreted || f.st_council_open)
        object(this, 'st-council-table', 'lore', { x: 49, y: 52 }, 'The village meeting', {
          stAction: 'council'
        });
      if (f.st_house_done)
        object(this, 'st-family-rest', 'rest', { x: 39.5, y: 52 }, 'Joren and Lysa’s open hearth', {
          stDecor: 'hearth'
        });
      if (f.st_council_food)
        object(this, 'st-food-crates', 'lore', { x: 58, y: 48 }, 'Nella’s expedition supplies', {
          stAction: 'supplies'
        });
      if (f.st_council_medicine)
        object(this, 'st-medicine', 'lore', { x: 42, y: 41 }, 'The village medicine table', {
          stAction: 'supplies'
        });
      if (f.st_council_watch)
        object(this, 'st-watch-banner', 'lore', { x: 31.5, y: 48 }, 'Rowan’s road watch', {
          stAction: 'watch'
        });
      if (f.st_ending) {
        object(
          this,
          'st-village-future',
          'lore',
          { x: 46, y: 51 },
          f.st_ending === 'command'
            ? 'The new covenant register'
            : f.st_ending === 'release'
              ? 'The recovered healer'
              : 'The silent bell',
          { stAction: 'future' }
        );
        if (f.st_ending === 'release') npc(this, 'st-healer-home', 'st_healer', { x: 40, y: 43 });
      }
    }
    if (knightReady(this) && !this.enemies.some(e => e.type === 'st_knight' && e.hp > 0)) {
      const anchor =
        this.objects.find(o => o.type === 'lore') || this.objects.find(o => o.type === 'chest');
      if (anchor) npc(this, 'st-ysra', 'st_knight', anchor);
    }
    if (this.area === 'monastery_vigil' && f.st_knight_3 && !f.st_ysra_fate) {
      const a = this.objects.find(o => o.type === 'corven') || this.map.spawn;
      npc(this, 'st-ysra-yielded', 'st_knight', a);
    }
    if (this.area === 'st_house') setHouseLabels(this);
  };
  const areaLoad = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const ok = areaLoad.call(this, id, notify);
    if (!ok) return ok;
    this._stScene = null;
    this._stRitual = null;
    this._stTick = 0;
    this.syncStory();
    if (this.flags.st_knight_active && knightReady(this)) this.beginKnight(true);
    if (id === 'st_house' && this.flags.st_house_active && !this.flags.st_house_done)
      this.spawnHouseWave();
    if (id === 'st_procession' && this.flags.st_procession_moving && !this.flags.st_procession_done)
      this._stProcessionRoute = null;
    if (id === 'monastery_vigil' && this.flags.st_corven_exposed) {
      const e = this.enemies.find(e => e.type === 'corven');
      if (e) e.hp = Math.round(e.hp * 0.82);
    }
    if (id === 'sanctum' && this.flags.st_plan && !this.flags.saintDefeated) this.setupStoryFinal();
    if (this.map.campaign && !['sanctum', 'crypt_oath', 'monastery_vigil'].includes(id))
      this.setupStoryPocket();
    return ok;
  };
  const load = G.load;
  G.load = function (s) {
    if (!C.validateSave(s)) return false;
    const data = clone(s);
    const lesson = data.flags.st_shrine_domain;
    if (data.flags.st_shrine_done !== true || typeof lesson !== 'string' ||
        !Object.hasOwn(C.STORY_LESSONS || {}, lesson)) {
      delete data.flags.st_shrine_done;
      delete data.flags.st_shrine_domain;
    }
    if (!data.flags.st_revision) {
      data.flags.st_revision = 14;
      data.flags.st_legacy = !!(
        data.flags.maraIntro ||
        data.flags.graveDefeated ||
        data.flags.saintDefeated
      );
      if (data.flags.st_legacy) data.flags.st_intro_done = true;
    }
    const ok = load.call(this, data);
    if (ok) {
      if (intro(this) && this.flags.st_intro && !this.flags.st_intro_done)
        this.flags.cryptOpen = false;
      this.syncStory();
    }
    return ok;
  };
  const steps = {
    st_opening: g => {
      const f = g.flags;
      return !f.st_intro
        ? ['village', 'mara', 'npc', 'Speak to Mara in the market square.']
        : !f.st_patient_healed
          ? ['village', 'st_lysa', 'npc', 'Stand beside Lysa and cast Mend.']
          : !f.st_first_toll
            ? [
                'village',
                'st_lysa',
                'npc',
                'Wait beside Lysa while the dressing dries. Close any conversation to continue.'
              ]
            : !f.st_toll_broken
              ? [
                  'village',
                  'st_lysa',
                  'npc',
                  'Follow Lysa. Cast Mend beside her to break the fourth note.'
                ]
              : ['village', 'mara', 'npc', 'Tell Mara what the bell did to Lysa.'];
    },
    st_prior: g => [
      'village',
      'st_prior',
      'npc',
      g.flags.st_corven_first
        ? 'Corven has returned. Hear his demand for the recovered patients.'
        : 'Meet Corven in the square and watch his treatment.'
    ],
    st_house: g => {
      const f = g.flags;
      return !f.st_house_open
        ? ['village', 'nella', 'npc', 'Ask Nella about Joren’s shuttered house.']
        : !f.st_house_diary
          ? [
              'st_house',
              'st-house-diary',
              'object',
              'Read Joren’s account in the shuttered bedroom.'
            ]
          : !f.st_house_lock
            ? ['st_house', 'st-house-lock', 'object', 'Examine Hester’s bent cupboard lock.']
            : !f.st_house_identified
              ? ['village', 'hester', 'npc', 'Show the bent lock to Hester.']
              : !f.st_house_anchor
                ? ['st_house', 'st-house-bell', 'object', 'Wrap the handbell and stop its call.']
                : [
                    'st_house',
                    'st-house-ward',
                    'object',
                    f.st_house_active
                      ? 'Defeat the spirit’s body, then cast Mend beside the hearth. Three bindings remain.'
                      : 'Begin the exorcism at the hearth.'
                  ];
    },
    st_procession: g => {
      const f = g.flags;
      return !f.st_procession_open
        ? ['village', 'rowan', 'npc', 'Ask Rowan about the night procession.']
        : !f.st_procession_cloth
          ? [
              'st_procession',
              'st-procession-cloth',
              'object',
              'Find the flour-stained burial cloth.'
            ]
          : !f.st_procession_named
            ? ['village', 'nella', 'npc', 'Show the cloth to Nella.']
            : !f.st_collection_order
              ? [
                  'st_procession',
                  'st-procession-orders',
                  'object',
                  'Find the prior’s collection order.'
                ]
              : !f.st_bearer_dead
                ? ['st_procession', 'st_bearer', 'enemy', 'Defeat the Empty Pallbearer.']
                : !f.st_procession_moving
                  ? [
                      'st_procession',
                      'st-coffin',
                      'object',
                      'Turn the coffin away from the monastery.'
                    ]
                  : [
                      'st_procession',
                      'st-procession-cross',
                      'object',
                      'Walk beside the coffin to the burial-road crossing, then release it.'
                    ];
    },
    st_shrine: g => {
      const f = g.flags;
      return !f.st_shrine_open
        ? ['village', 'mara', 'npc', 'Ask Mara about the abandoned sanctuary.']
        : !f.st_shrine_name
          ? ['st_shrine', 'st-shrine-name', 'object', 'Find the keeper’s name.']
          : !f.st_shrine_vow
            ? ['st_shrine', 'st-shrine-vow', 'object', 'Read her first vow.']
            : !f.st_shrine_failure
              ? ['st_shrine', 'st-shrine-failure', 'object', 'Examine the locked threshold.']
              : !f.st_keeper_dead
                ? ['st_shrine', 'st_keeper', 'enemy', 'Defeat the keeper’s bound body.']
                : [
                    'st_shrine',
                    'st-shrine-altar',
                    'object',
                    'Renew the altar in the name of your chosen god.'
                  ];
    },
    st_knight_quest: g => {
      const n = knightStage(g) || 3;
      return [
        knightAreas[n - 1],
        'st_knight',
        g.flags.st_knight_active ? 'enemy' : 'npc',
        'Find Sister Ysra in ' +
          C.MAPS[knightAreas[n - 1]].name +
          '. Her orders and fighting style change after each encounter.'
      ];
    },
    st_council: g => [
      'village',
      'st-council-table',
      'object',
      'Meet the villagers. Arrange aid and choose how to face the Last Bell.'
    ],
    st_final: g => {
      const f = g.flags;
      if (!f.prepared)
        return [
          'village',
          'hester',
          'npc',
          'Bring the bellbinder parts to Hester and prepare for the final descent.'
        ];
      if (!f.finalOpen) return ['village', 'mara', 'npc', 'Tell Mara the bellbinder is ready.'];
      if (g.area !== 'sanctum')
        return [
          'sanctum',
          'st-final-1',
          'object',
          'Reach the Last Bell through the monastery foundations.'
        ];
      if (f.st_plan === 'sever') {
        const seals = g.objects
          .filter(o => o.type === 'seal' && !o.broken)
          .sort((a, b) => dist(a, g.player) - dist(b, g.player));
        if (seals.length)
          return [
            'sanctum',
            seals[0].id,
            'object',
            'Break the covenant seals with your mace. ' + seals.length + ' remain.'
          ];
      }
      const n = [1, 2, 3].find(i => !f['st_final_' + i]);
      if (!n && f.st_plan === 'command') {
        const e = g.enemies.find(e => e.stFinal && e.hp > 0);
        if (e)
          return [
            'sanctum',
            e.type,
            'enemy',
            'Defeat the echoes resisting your command before facing the bell’s will.'
          ];
      }
      return n && f.st_plan !== 'sever'
        ? [
            'sanctum',
            'st-final-' + n,
            'object',
            f.st_plan === 'release'
              ? 'Complete the three release stations. Mend restores a threatened ritual ward.'
              : 'Claim the three command stations. Each costs 20 devotion and summons resistance.'
          ]
        : [
            'sanctum',
            'saint',
            'enemy',
            f.st_plan === 'sever'
              ? 'Break every covenant seal, then destroy the Hollow Saint.'
              : 'The rite is ready. Defeat the will inside the bell.'
          ];
    }
  };
  const quests = [
    [
      'st_opening',
      'A familiar face',
      'mara',
      g => !g.flags.st_legacy,
      'st_intro',
      'st_intro_done',
      'Mend frees a familiar neighbour.'
    ],
    [
      'st_prior',
      'The prior on the road',
      'mara',
      g => g.flags.graveDefeated,
      'st_corven_first',
      'st_corven_demand',
      'See Corven’s cure and answer his demand.'
    ],
    [
      'st_house',
      'Behind the shutters',
      'nella',
      g => g.flags.confession,
      'st_house_open',
      'st_house_done',
      'A household returns, with a safe hearth in Bellhollow.'
    ],
    [
      'st_procession',
      'A funeral for the living',
      'rowan',
      g => g.flags.millDone,
      'st_procession_open',
      'st_procession_done',
      'Save Lysa from collection and obtain Corven’s signed order.'
    ],
    [
      'st_shrine',
      'The unfinished vow',
      'mara',
      g => g.flags.archiveOpen,
      'st_shrine_open',
      'st_shrine_done',
      'A permanent change to Mend and the Unfinished Vow relic.'
    ],
    [
      'st_knight_quest',
      'The prior’s sworn mace',
      'hester',
      g => g.flags.graveDefeated,
      'st_knight_1',
      'st_knight_3',
      'Ysra’s mace, and a choice about her final allegiance.'
    ],
    [
      'st_council',
      'What the village can carry',
      'mara',
      g => g.flags.pactInterpreted,
      'st_council_open',
      'st_plan',
      'Food, medicine and road watch change the last battle.'
    ],
    [
      'st_final',
      'The will inside the bell',
      'mara',
      g => !!g.flags.st_plan,
      'finalOpen',
      'st_ending',
      'A playable ending shaped by your preparations.'
    ]
  ];
  G.storyQuests = function () {
    return quests.map(([id, title, giver, available, start, done, reward]) => ({
      id,
      title,
      giver: C.NPCS[giver].name,
      giverId: giver,
      area: steps[id](this)[0],
      // Review S-02: once Corven is gone his errand in the square is over, answered or not.
      status: this.flags[done] ||
        (id === 'st_prior' && (this.flags.corvenDefeated || this.flags.saintDefeated))
        ? 'complete'
        : !available(this) ||
            (id === 'st_prior' && this.flags.st_corven_first && !this.flags.millDone) ||
            (id === 'st_knight_quest' &&
              ((knightStage(this) === 2 && !this.flags.millOpen) ||
                (knightStage(this) === 3 && !this.flags.archiveOpen)))
          ? 'locked'
          : this.flags[start]
            ? 'active'
            : 'available',
      hint: steps[id](this)[3],
      prerequisiteHint:
        id === 'st_house'
          ? 'Hear Tomas’s confession.'
          : id === 'st_procession'
            ? 'Stop the blood mill.'
            : id === 'st_shrine'
              ? 'Open the monastery archive.'
              : 'Continue the village investigation.',
      reward,
      tracked: this.flags.trackedAdventure === id
    }));
  };
  const adventureQuests = G.adventureQuests;
  G.adventureQuests = function () {
    return [...adventureQuests.call(this), ...this.storyQuests()];
  };
  const track = G.trackAdventure;
  G.trackAdventure = function (id) {
    const q = this.storyQuests().find(q => q.id === id);
    if (!q) return track.call(this, id);
    if (['locked', 'complete'].includes(q.status)) return false;
    this.flag('trackedAdventure', id);
    this.emit('save');
    return true;
  };
  function activeStep(g) {
    let id = g.flags.trackedAdventure;
    if (
      steps[id] &&
      ['complete', 'locked'].includes(g.storyQuests().find(q => q.id === id)?.status)
    ) {
      delete g.flags.trackedAdventure;
      id = null;
    }
    if (steps[id]) return steps[id](g);
    if (id) return null;
    if (intro(g)) return steps.st_opening(g);
    if (
      g.area === 'village' &&
      g.flags.graveDefeated &&
      !g.flags.saintDefeated &&
      !g.flags.corvenDefeated &&
      (!g.flags.st_corven_first || (g.flags.millDone && !g.flags.st_corven_demand))
    )
      return steps.st_prior(g);
    if (g.area === 'st_house' && !g.flags.st_house_done) return steps.st_house(g);
    if (g.area === 'st_procession' && !g.flags.st_procession_done) return steps.st_procession(g);
    if (g.area === 'st_shrine' && !g.flags.st_shrine_done) return steps.st_shrine(g);
    if (g.flags.st_plan && !g.flags.saintDefeated && g.flags.corvenDefeated)
      return steps.st_final(g);
    return null;
  }
  const objective = G.objective;
  G.objective = function () {
    const step = activeStep(this);
    return step
      ? go(this, step[0], step[1], step[2]) || objective.call(this)
      : objective.call(this);
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const step = activeStep(this);
    return step
      ? {
          title:
            this.area === 'sanctum'
              ? 'The will inside the bell'
              : intro(this)
                ? 'A familiar face'
                : this.map.name,
          hint: () => step[3],
          adventure: true
        }
      : areaQuest.call(this);
  };
  G.storyChapter = function () {
    const f = this.flags;
    return f.st_ending
      ? { sever: 'THE BELL IS SILENT', release: 'THE HEALER RETURNS', command: 'YOUR COVENANT' }[
          f.st_ending
        ]
      : intro(this)
        ? 'PROLOGUE · A FAMILIAR FACE'
        : null;
  };
  G.beginKnight = function (resume = false) {
    const n = knightStage(this);
    if (!knightReady(this) || (this.flags.st_knight_active && !resume)) return false;
    const a = this.npcs.find(n => n.npc === 'st_knight');
    if (!a) return false;
    const e = enemy(this, 'st-ysra-fight-' + n, 'st_knight', 'warden', a, {
      boss: true,
      // Each duel is a share of her own numbers (C.bosses.st_knight, tuned in
      // balance.js): before v0.22 these came to 180/310/430 vitality, 8/12/15 damage.
      hp: Math.round(C.bosses.st_knight.hp * [0, 180 / 290, 310 / 290, 430 / 290][n]),
      damage: Math.round(C.bosses.st_knight.damage * [0, 8 / 12, 1, 15 / 12][n]),
      stStage: n
    });
    if (!e) return false;
    this.npcs = this.npcs.filter(o => o !== a);
    this.flags.st_knight_active = n;
    this.flags.st_knight_attacks = {};
    e.stAdapt = n > 1 ? this.flags.st_knight_style : null;
    this.emit('screen', { id: 'close' });
    this.toast(
      'Sister Ysra',
      e.stAdapt
        ? 'She has prepared for your ' +
            C.MELEE_ATTACKS[e.stAdapt].name +
            ' strike. Other strikes retain their full force.'
        : 'Read the raised mace, then move or guard.'
    );
    this.emit('save');
    return true;
  };
  G.finishKnight = function (e) {
    const n = e.stStage;
    if (!n || this.flags['st_knight_' + n]) return;
    this.cancelCast(e);
    e.hp = 0;
    e.deathAt = this.time;
    this.enemies = this.enemies.filter(a => a !== e);
    this.worldState().dead.push(e.id);
    this.flags.st_knight_active = false;
    const attacks = this.flags.st_knight_attacks || {};
    this.flags.st_knight_style =
      Object.keys(attacks).sort((a, b) => attacks[b] - attacks[a])[0] || 'fast';
    note(
      this,
      'st_knight_' + n,
      n === 3 ? 'Ysra lays down her mace' : 'Ysra withdraws',
      n === 3
        ? 'Speak to Ysra in the vigil. Her last order is still in her hand.'
        : 'Her armour is broken. She withdraws toward the ' +
            (n === 1 ? 'mill cells.' : 'prior’s vigil.'),
      45 + n * 15
    );
    if (n === 3) {
      this.acquire('st_ysra_mace');
      npc(this, 'st-ysra-yielded', 'st_knight', e);
    }
    this.emit('save');
  };
  G.spawnHouseWave = function () {
    const n = (this.flags.st_house_mends || 0) + 1,
      anchor = this.objects.find(o => o.id === 'st-house-ward');
    if (!anchor || n > 3 || this.enemies.some(e => e.stHouse && e.hp > 0)) return;
    enemy(
      this,
      'st-house-body-' + n,
      'st_house_spirit',
      n === 2 ? 'listener' : 'shambler',
      anchor,
      { stHouse: true, hp: 65 + n * 12, damage: 8 + n }
    );
    this.flags.st_house_wave = n;
  };
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if (e.type === 'st_knight') {
      const k = this.player.meleeKind || 'fast';
      if (type === 'mace') {
        const a = this.flags.st_knight_attacks || (this.flags.st_knight_attacks = {});
        a[k] = (a[k] || 0) + 1;
        if (e.stAdapt === k) n *= 0.65;
      }
      if (e.hp <= n + e.maxHP * 0.18) {
        this.finishKnight(e);
        return;
      }
    }
    if (
      e.type === 'saint' &&
      this.flags.st_plan &&
      !this.storyFinalReady() &&
      e.hp <= n * 1.3 + 1
    ) {
      e.hp = Math.max(1, e.hp);
      this.float(e, 'BREAK THE BINDING', '#d7c39b');
      return;
    }
    return hurtEnemy.call(this, e, n, type);
  };
  const kill = G.kill;
  G.kill = function (e) {
    if (e.type === 'st_knight') {
      this.finishKnight(e);
      return;
    }
    if (e.type === 'saint' && this.flags.st_plan && !this.storyFinalReady()) {
      e.hp = 1;
      return;
    }
    const wasDead = this.worldState().dead.includes(e.id);
    const result = kill.call(this, e);
    if (!wasDead) {
      if (e.type === 'st_bearer')
        note(
          this,
          'st_bearer_dead',
          'The bearer falls',
          'The coffin can now turn toward the burial-road crossing.',
          25
        );
      if (e.type === 'st_keeper')
        note(
          this,
          'st_keeper_dead',
          'The keeper’s body rests',
          'Return to the fourfold altar and renew the vow.',
          25
        );
      if (e.type === 'warden') this.syncStory();
    }
    return result;
  };
  const finishHeal = G.finishHeal;
  G.finishHeal = function () {
    finishHeal.call(this);
    const f = this.flags,
      p = this.player,
      l = this.npcs.find(n => n.npc === 'st_lysa');
    if (intro(this) && f.st_intro && l && dist(p, l) < 3) {
      if (!f.st_patient_healed) {
        note(
          this,
          'st_patient_healed',
          'Lysa’s hand',
          'The wound closes. Lysa stays beside Mara while the dressing dries.',
          15
        );
        this._stScene = { kind: 'toll', time: 2 };
      } else if (f.st_first_toll && !f.st_toll_broken) {
        note(
          this,
          'st_toll_broken',
          'The borrowed voice',
          'Your prayer interrupted the fourth note. Lysa remembers walking, but not deciding to leave. Tell Mara.',
          25
        );
        l.path = [];
        l.storyBound = false;
        this.sound('sealbreak');
      }
    } else if (
      intro(this) &&
      f.st_intro &&
      l &&
      (!f.st_patient_healed || (f.st_first_toll && !f.st_toll_broken))
    )
      // Mend only reaches Lysa from close by; say so instead of failing silently.
      this.toast('Lysa is too far away', 'Stand beside her until the prayer finishes.');
    if (this.area === 'st_house' && f.st_house_active && !f.st_house_done) {
      const o = this.objects.find(o => o.id === 'st-house-ward');
      if (o && dist(o, p) < 3) {
        if (this.enemies.some(e => e.stHouse && e.hp > 0))
          this.toast(
            'The binding resists',
            'Defeat the spirit’s summoned body before mending the hearth.'
          );
        else {
          f.st_house_mends = (f.st_house_mends || 0) + 1;
          this.sound('sealbreak');
          if (f.st_house_mends >= 3) {
            note(
              this,
              'st_house_done',
              'The shutters open',
              'Joren’s family returns to Bellhollow. Their hearth beside the southern house is now a place to rest.',
              90
            );
            f.st_house_active = false;
          } else {
            this.spawnHouseWave();
            this.toast(
              'A binding released',
              3 - f.st_house_mends + ' remain. The guest forms another body.'
            );
          }
          setHouseLabels(this);
          this.emit('save');
        }
      }
    }
    if (this._stRitual && dist(this._stRitual, p) < 3)
      this._stRitual.health = Math.min(this._stRitual.maxHealth, this._stRitual.health + 32);
    if (f.st_shrine_done) {
      const d = f.st_shrine_domain;
      if (d === 'light') {
        p.ward = Math.max(p.ward, 18);
        p.wardTime = 10;
      }
      if (d === 'nature')
        this.zones.push({ kind: 'grove', x: p.x, y: p.y, r: 3, life: 8, tick: 0 });
      if (d === 'blood') {
        p.reserveFaith = Math.max(p.reserveFaith || 0, 12);
      }
      if (d === 'shadow') {
        this.decoys.push({ x: p.x + 0.6, y: p.y, life: 6 });
        for (const e of this.enemies)
          if (e.hp > 0 && dist(e, p) < 3) {
            this.interruptEnemy(e, 0.5);
            e.confuse = 4;
          }
      }
    }
  };
  const prepare = G.prepareFinal;
  G.prepareFinal = function (support) {
    if (!this.flags.st_plan && !this.flags.st_legacy) {
      this.syncStory();
      this.emit('dialog', { id: 'st_council' });
      return false;
    }
    return prepare.call(this, support);
  };
  /** The village can carry two of the three council preparations (food, medicine, road watch). */
  C.COUNCIL_PREPARATIONS = 2;
  G.storyPlans = function () {
    const f = this.flags;
    return [
      {
        id: 'sever',
        name: 'Silence the bell',
        ready: true,
        text: 'Break its seals and defeat the Hollow Saint. The village lives without the covenant. Food, medicine and the watch determine its recovery.'
      },
      {
        id: 'release',
        name: 'Free the healer',
        ready: !!(f.ab_rite_done && f.ab_fever_done && f.burialRite),
        text: 'Protect three release stations, then defeat the will in the bell. Requires the ward medicine, the unanswered rite and the saint’s burial rite.'
      },
      {
        id: 'command',
        name: 'Claim the covenant',
        ready: !!(f.archiveRead && f.st_collection_order),
        text: 'Claim three command stations, defeat the resisting echoes and take the bell. Requires the original covenant and Corven’s collection order. The villagers will live under your command.'
      }
    ];
  };
  G.chooseStoryPlan = function (id) {
    const plan = this.storyPlans().find(p => p.id === id);
    if (!plan?.ready || this.flags.saintDefeated || this.flags.st_final_started) return false;
    this.flag('st_plan', id);
    this.flag('st_rite_domain', this.player.domain);
    this.addNote('The chosen descent', plan.name + '. ' + plan.text);
    this.toast(
      plan.name,
      'The plan is recorded. You can change it at the meeting until entering the Last Bell.'
    );
    this.emit('save');
    return true;
  };
  G.storyFinalReady = function () {
    if (!this.flags.st_plan) return true;
    return this.flags.st_plan === 'sever'
      ? this.objects.filter(o => o.type === 'seal').every(o => o.broken)
      : [1, 2, 3].every(i => this.flags['st_final_' + i]) &&
          !this.enemies.some(e => e.stFinal && e.hp > 0);
  };
  G.setupStoryFinal = function () {
    const f = this.flags;
    f.st_final_started = true;
    const seals = this.objects.filter(o => o.type === 'seal');
    if (f.st_plan !== 'sever')
      for (let i = 0; i < 3; i++) {
        const o = object(
          this,
          'st-final-' + (i + 1),
          'lore',
          seals[i] || this.map.spawn,
          (f.st_plan === 'release' ? 'Release station ' : 'Command station ') + (i + 1),
          { stAction: 'final_station', station: i + 1 }
        );
        if (o) o.stDone = !!f['st_final_' + (i + 1)];
      }
    const boss = this.enemies.find(e => e.type === 'saint');
    if (boss) {
      if (f.st_council_watch) boss.damage = Math.round(boss.damage * 0.85);
      if (f.st_ysra_fate === 'ally' && f.st_plan !== 'command') boss.hp = Math.max(1, boss.hp - 70);
    }
    if (f.st_council_food) this.player.reserveFaith = Math.max(this.player.reserveFaith || 0, 55);
    if (f.st_council_medicine) {
      this.player.ward = Math.max(this.player.ward, 40);
      this.player.wardTime = 120;
    }
    if (f.st_plan === 'command')
      for (let i = 1; i <= 3; i++)
        if (f['st_final_' + i] && !f['st_final_resistance_' + i]) this.spawnFinalResistance(i);
    this.emit('save');
  };
  G.spawnFinalResistance = function (n) {
    const o = this.objects.find(o => o.id === 'st-final-' + n) || this.player;
    let count = 0;
    for (let j = 0; j < 2; j++) {
      const id = 'st-final-echo-' + n + '-' + j;
      if (
        !this.worldState().dead.includes(id) &&
        enemy(this, id, j ? 'guard' : 'listener', j ? 'guard' : 'listener', o, {
          stFinal: true,
          stStation: n,
          hp: 85,
          damage: 12
        })
      )
        count++;
    }
    if (!count && !this.enemies.some(e => e.stStation === n && e.hp > 0))
      this.flags['st_final_resistance_' + n] = true;
  };
  G.beginFinalStation = function (o) {
    const f = this.flags,
      n = o.station;
    if (f['st_final_' + n]) {
      this.toast(
        'This station is complete',
        'Continue the rite or defeat the bell’s remaining will.'
      );
      return true;
    }
    if ([1, 2, 3].some(i => i < n && !f['st_final_' + i])) {
      this.toast('The rite has an order', 'Complete the earlier numbered station first.', true);
      return false;
    }
    if (this._stRitual) {
      this.toast('A rite is in progress', 'Stay near the marked station and protect its ward.');
      return false;
    }
    if (f.st_plan === 'command') {
      if (this.player.faith < 20) {
        this.toast(
          '20 devotion required',
          'Strike or wait outside combat to restore devotion.',
          true
        );
        return false;
      }
      this.player.faith -= 20;
      f['st_final_' + n] = true;
      o.stDone = true;
      const seal = this.objects.filter(o => o.type === 'seal')[n - 1];
      if (seal && !seal.broken) this.damageSeal(seal, 100);
      this.spawnFinalResistance(n);
      this.sound('shadow');
      this.toast(
        'A command taken',
        'The covenant raises the voices that refuse you. Defeat their echoes.'
      );
      this.emit('save');
      return true;
    }
    const health =
      f.st_rite_domain === 'light' || (f.st_rite_domain === 'blood' && f.st_donor_consent)
        ? 135
        : 105;
    this._stRitual = { ...o, time: 0, health, maxHealth: health, spawned: true };
    for (let j = 0; j < 2; j++)
      enemy(
        this,
        'st-release-' + n + '-' + j + '-' + (f.st_ritual_attempt || 0),
        'shambler',
        'shambler',
        o,
        { stRite: true, hp: 65, damage: 10 }
      );
    if (f.st_rite_domain === 'shadow') this.decoys.push({ x: o.x + 0.6, y: o.y + 0.6, life: 8 });
    this.toast(
      'Protect the release',
      'Stay within three paces for 8 seconds. Nearby enemies damage the ward. Mend restores it.'
    );
    this.sound('chant');
    return true;
  };
  G.storyVictory = function () {
    const f = this.flags;
    if (!f.st_plan) return false;
    f.st_ending = f.st_plan;
    f.ending = { sever: 'watch', release: 'temple', command: 'command' }[f.st_plan];
    f.trackedAdventure = null;
    const title = {
      sever: 'The bell is silent',
      release: 'The healer returns',
      command: 'Your covenant begins'
    }[f.st_plan];
    this.reward(
      title,
      f.st_plan === 'command'
        ? 'The fourth note now carries your voice. Return to the village.'
        : 'The stolen wills return. Walk through Bellhollow and see who came home.',
      100
    );
    this.sound(f.st_plan === 'command' ? 'story_toll' : 'story_release');
    this.emit('ending');
    return true;
  };
  /** What the village gave up: with two of three preparations made, the third stays behind. */
  const leftBehind = f => {
    const made = ['st_council_food', 'st_council_medicine', 'st_council_watch'].filter(k => f[k]);
    return k => !f[k] && made.length >= C.COUNCIL_PREPARATIONS;
  };
  G.storyEnding = function () {
    const f = this.flags;
    if (!f.st_ending) return null;
    const given = leftBehind(f),
      verdict = id => this.hearingLine?.(id),
      plan = f.st_ending,
      text = {
        sever:
          'The bell breaks above the empty foundation. Lysa stops in the road, turns around and walks home. No voice calls her back. What remained of Ilse goes quiet with it. That evening Tomas stands in the empty tower and calls the village with his own voice: gathering, remembrance, and a pause where anyone may say no.',
        release:
          'The fourth note dies. Beneath it, Ilse draws a breath and asks for water. Mara gives her a blanket. No one kneels. That evening Tomas rings three notes: gathering, remembrance, and a silence long enough for anyone to refuse.',
        command:
          'The bell answers your prayer. Every person in the square turns toward you. Nella stops counting the bread. Lysa waits at the gate until you give her permission to pass. Tomas rings gathering and remembrance, then looks to you before the third note.'
      }[plan];
    return {
      title: {
        sever: 'A village without the bell',
        release: 'Ilse’s own voice',
        command: 'A village under your will'
      }[plan],
      text,
      consequences: [
        f.st_council_food
          ? 'Nella has stocked the households and the first road expedition.'
          : given('st_council_food')
            ? 'Nothing was set aside for the households. Nella’s storehouse was empty by the first frost, and two families walked to Riverford for bread.'
            : 'Nella begins rationing until the next grain delivery.',
        f.st_council_medicine
          ? 'Mara treats the returning patients with medicine from the wards.'
          : given('st_council_medicine')
            ? 'The medicine stayed locked in the wards. Mara had beds and nothing to give, and three of the returning patients did not see the thaw.'
            : 'Mara has beds ready, but too few medicines.',
        f.st_council_watch
          ? 'Rowan’s patrol keeps a route open to Riverford.'
          : given('st_council_watch')
            ? 'No one watched the outer roads. The first cart from Riverford never arrived, and Rowan found it in the ditch.'
            : 'Rowan keeps the village gates. The outer roads still need a watch.',
        verdict('corven') ||
          (f.corvenFate === 'captured'
            ? f.st_corven_exposed
              ? 'Corven answers before the village with his own signed order read aloud.'
              : 'Corven answers before the people he bound. He still calls it protection.'
            : f.corvenFate === 'killed'
              ? 'Corven is buried outside the monastery. His altered page stays in the archive.'
              : 'Corven’s altered page stays in the archive as evidence.'),
        verdict('mara') ||
          (f.st_mara_answer === 'pressed'
            ? 'Mara reads the struck-out line aloud at the first village meeting.'
            : f.st_mara_answer === 'forgiven'
              ? 'Mara keeps the restored page beside her beds.'
              : 'Mara keeps her beds open and says little about that night.'),
        f.st_house_done
          ? f.st_hearing_lysa_gone
            ? 'Joren keeps the reopened hearth. Lysa’s chair stands empty beside it.'
            : 'Joren and Lysa share the reopened hearth.'
          : 'Joren’s shutters remain closed.',
        verdict('ysra') ||
          (f.st_ysra_fate === 'ally'
            ? plan === 'command'
              ? 'Ysra leaves her mace at the gate and refuses your service.'
              : 'Ysra takes the first night watch beside Rowan.'
            : f.st_ysra_fate === 'released'
              ? 'Ysra leaves the valley on foot.'
              : f.st_ysra_fate === 'judgment'
                ? 'Rowan brings Ysra before the village. She hears every prisoner’s name read out, and does not ask for mercy.'
                : 'Ysra’s road ends at the monastery.')
      ]
    };
  };
  G.setupStoryPocket = function () {
    const run = this.worldState().run || 0,
      key = 'st_pocket_' + this.area + '_' + run;
    if (this.flags[key]) return;
    const anchor = this.objects.find(o => o.type === 'chest');
    if (!anchor) return;
    let h = this.dungeonRun?.seed || 1;
    for (const c of this.area) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
    const kind = h % 3;
    object(
      this,
      'st-pocket',
      'lore',
      anchor,
      ['A traveller behind the crates', 'An interrupted binding', 'Two rival burial bands'][kind],
      { stAction: 'pocket', stPocket: kind, flag: key }
    );
  };
  G.resolveStoryPocket = function (o) {
    if (this.flags[o.flag]) return true;
    if (o.stPocket === 0) {
      note(
        this,
        o.flag,
        'A traveller finds shelter',
        'You bind the traveller’s wound and point out the sheltered candle. A small supply pouch is left in thanks.',
        15
      );
      this.player.gold += 12;
      this.sound('heal');
      return true;
    }
    if (!o.stStarted) {
      o.stStarted = true;
      for (let i = 0; i < 3; i++)
        enemy(
          this,
          o.flag + '-' + i,
          i % 2 ? 'guard' : 'shambler',
          i % 2 ? 'guard' : 'shambler',
          o,
          { stPocket: o.flag, stFaction: o.stPocket === 2 ? i % 2 : null, hp: 45, damage: 8 }
        );
      this.toast(
        o.stPocket === 1 ? 'The interrupted binding' : 'The burial bands',
        o.stPocket === 1
          ? 'The broken prayer gathers bodies. Clear them, then return to the mark.'
          : 'The bands turn on one another. You can intervene, then release the disputed grave.'
      );
      return true;
    }
    if (this.enemies.some(e => e.stPocket === o.flag && e.hp > 0)) {
      this.toast('The chamber is contested', 'Clear the remaining enemies first.');
      return false;
    }
    note(
      this,
      o.flag,
      'A small release',
      'The chamber is quiet. Supplies remain beside the abandoned work.',
      25
    );
    this.player.gold += 20;
    return true;
  };
  C.extendGame('interact', 'story', function (next, o) {
    if (!o || this.paused || dist(o, this.player) > 3) return false;
    if (
      o.type === 'exit' &&
      o.to === 'crypt' &&
      intro(this) &&
      this.flags.st_intro &&
      !this.flags.st_intro_done
    ) {
      this.toast('Lysa still needs help', 'Return to Mara and finish treating Lysa.', true);
      return false;
    }
    if (!o.stAction) {
      const result = next(o);
      if (o.type === 'archive' && result) {
        const text =
          'The oldest page is not a saint’s charter. It is a healer’s vow, signed Ilse of Bellhollow: treat anyone who comes freely, and let every patient leave. Someone has struck through the second line. The burial record and Corven’s register lie open on the desks nearby.';
        if (!this.flags.st_healer_truth) {
          this.flag('st_healer_truth');
          this.addNote('The person inside the bell', text);
          this.emit('save');
        }
        this.emit('text', { title: 'The person inside the bell', text });
      }
      return result;
    }
    const f = this.flags,
      a = o.stAction;
    if (a === 'evidence') {
      note(this, o.flag, o.label, o.text, 15);
      this.emit('text', { title: o.label, text: o.text });
      return true;
    }
    if (a === 'house_anchor') {
      if (!f.st_house_identified || !f.st_house_diary) {
        this.toast(
          'Identify the binding',
          'Read the household account and show the bent lock to Hester first.',
          true
        );
        return false;
      }
      note(
        this,
        'st_house_anchor',
        'The wrapped handbell',
        'The cupboard falls silent. Begin the exorcism at the cold hearth.',
        20
      );
      this.sound('sealbreak');
      setHouseLabels(this);
      return true;
    }
    if (a === 'house_rite') {
      if (f.st_house_done) {
        this.player.hp = this.maxHP();
        this.player.faith = this.maxFaith();
        this.toast('The hearth is safe', 'Joren’s family can return.');
        return true;
      }
      if (!f.st_house_anchor) {
        this.toast('Silence its call first', 'Find the handbell in the cupboard.', true);
        return false;
      }
      f.st_house_active = true;
      this.spawnHouseWave();
      this.toast(
        'The guest forms a body',
        'Defeat it, then cast Mend beside the hearth. Repeat for all three bindings.'
      );
      setHouseLabels(this);
      this.emit('save');
      return true;
    }
    if (a === 'procession_start') {
      if (!f.st_procession_named || !f.st_collection_order || !f.st_bearer_dead) {
        this.toast(
          'A living person’s funeral',
          'Identify the cloth with Nella, recover the order and defeat the bearer.',
          true
        );
        return false;
      }
      note(
        this,
        'st_procession_moving',
        'The procession turns',
        'Walk beside the coffin toward the burial-road crossing. It waits when you fall behind.',
        20
      );
      this._stProcessionRoute = null;
      return true;
    }
    if (a === 'procession_finish') {
      const coffin = this.objects.find(o => o.id === 'st-coffin');
      if (!f.st_procession_moving || !coffin || dist(o, coffin) > 3) {
        this.toast(
          'The coffin has not arrived',
          'Walk beside it from the waiting procession to this crossing.',
          true
        );
        return false;
      }
      note(
        this,
        'st_procession_done',
        'A funeral refused',
        'The empty coffin opens. Lysa’s name leaves its lid. The signed collection order can be shown to Corven.',
        100
      );
      this.sound('coffin');
      this.sound('sealbreak');
      return true;
    }
    if (a === 'shrine') {
      if (!f.st_shrine_name || !f.st_shrine_vow || !f.st_shrine_failure || !f.st_keeper_dead) {
        this.toast(
          'The keeper’s vow is incomplete',
          'Read the three traces of her life and defeat the bound keeper.',
          true
        );
        return false;
      }
      this.emit('dialog', { id: 'st_predecessor' });
      return true;
    }
    if (a === 'council') {
      this.emit('dialog', { id: 'st_council' });
      return true;
    }
    if (a === 'final_station') return this.beginFinalStation(o);
    if (a === 'pocket') return this.resolveStoryPocket(o);
    if (a === 'future') {
      this.emit('ending');
      return true;
    }
    if (a === 'watch') {
      this.emit('text', {
        title: 'The road watch',
        text: 'Rowan’s patrol is ready. Its preparation reduces the Hollow Saint’s damage by 15%.'
      });
      return true;
    }
    if (a === 'supplies') {
      this.player.hp = this.maxHP();
      this.player.faith = this.maxFaith();
      this.sound('heal');
      this.toast(
        'The village’s supplies',
        'Vitality and devotion restored. This aid also travels to the Last Bell.'
      );
      return true;
    }
    return false;
  });
  const tick = G.tick;
  G.tick = function (dt, input = {}) {
    if (this.paused || this.player.hp <= 0) return;
    dt = Math.min(dt, 0.05);
    if (
      this.navigation?.id === 'st-lysa' &&
      this.flags.st_first_toll &&
      !this.flags.st_toll_broken
    ) {
      const target = this.npcs.find(n => n.id === 'st-lysa'),
        end = this.path.at(-1);
      if (target && (!end || dist(end, target) > 1.5)) this.approach(target);
    }
    tick.call(this, dt, input);
    if (this.paused || this.player.hp <= 0) return;
    const f = this.flags;
    this._stTick = (this._stTick || 0) + dt;
    if (this._stTick > 1) {
      this._stTick = 0;
      this.syncStory();
    }
    if (
      this.area === 'village' &&
      intro(this) &&
      f.st_patient_healed &&
      !f.st_first_toll &&
      !this._stScene
    )
      this._stScene = { kind: 'toll', time: 2 };
    if (this.area === 'village' && f.st_miracle_started && !f.st_corven_first && !this._stScene)
      this._stScene = { kind: 'miracle', time: 3 };
    if (this._stScene) {
      this._stScene.time -= dt;
      if (this._stScene.time <= 0) {
        const kind = this._stScene.kind;
        this._stScene = null;
        if (kind === 'toll') {
          f.st_first_toll = true;
          const l = this.npcs.find(n => n.npc === 'st_lysa');
          if (l) {
            l.path = C.route(this.map, l, { x: 30.5, y: 46.5 });
            l.storyBound = true;
          }
          mark(
            this,
            'Lysa speaks with another voice: “Come to the gate.” Follow her and cast Mend.',
            'story_toll'
          );
          this.emit('save');
        }
        if (kind === 'miracle') {
          note(
            this,
            'st_corven_first',
            'The prior’s cure',
            'Corven stopped a traveller’s fever. The patient repeated his words before speaking her own. He promised she could leave.',
            30
          );
          this.fx.push({ type: 'mend', x: 52, y: 46, domain: 'light', life: 1, total: 1, r: 2 });
          this.sound('heal');
          this.toast(
            'The fever breaks',
            'The traveller stands. Corven promises: “No one recovered here will be kept.”'
          );
        }
      }
    }
    const lysa = this.npcs.find(n => n.npc === 'st_lysa');
    if (lysa && intro(this) && f.st_first_toll && !f.st_toll_broken) {
      if (!lysa.path?.length && dist(lysa, { x: 30.5, y: 46.5 }) > 1)
        lysa.path = C.route(this.map, lysa, { x: 30.5, y: 46.5 });
      this.followPath(lysa, lysa.path || [], dt, 0.95);
    }
    if (this.area === 'st_procession' && f.st_procession_moving && !f.st_procession_done) {
      this._stMarchSound = (this._stMarchSound || 0) - dt;
      if (this._stMarchSound <= 0) {
        this.sound('story_procession');
        this._stMarchSound = 6;
      }
      const coffin = this.objects.find(o => o.id === 'st-coffin'),
        end = this.objects.find(o => o.id === 'st-procession-cross');
      if (coffin && end && dist(coffin, this.player) < 6) {
        if (!this._stProcessionRoute) this._stProcessionRoute = C.route(this.map, coffin, end);
        this.followPath(coffin, this._stProcessionRoute, dt, 1.5);
        if (dist(coffin, end) < 2.5 && !f.st_procession_arrived) {
          f.st_procession_arrived = true;
          this.toast(
            'The crossing',
            'The coffin has arrived. Use the crossing to release the living name.'
          );
        }
      }
    }
    const ritual = this._stRitual;
    if (ritual) {
      const near = dist(this.player, ritual) < 3,
        attackers = this.enemies.filter(
          e => e.hp > 0 && dist(e, ritual) < 3 && this.los(e, ritual)
        );
      ritual.health -= attackers.length * dt * 9;
      if (f.st_rite_domain === 'nature' && ritual.health > 0)
        ritual.health = Math.min(ritual.maxHealth, ritual.health + dt * 3);
      if (near) ritual.time += dt;
      if (ritual.health <= 0) {
        f.st_ritual_attempt = (f.st_ritual_attempt || 0) + 1;
        this._stRitual = null;
        this.enemies = this.enemies.filter(e => {
          if (e.stRite) {
            this.cancelCast(e);
            return false;
          }
          return true;
        });
        this.toast(
          'The ward breaks',
          'Use the station to try again. Completed stations remain free.',
          true
        );
      } else if (ritual.time >= 8) {
        f['st_final_' + ritual.station] = true;
        const o = this.objects.find(o => o.id === ritual.id);
        if (o) o.stDone = true;
        const seal = this.objects.filter(o => o.type === 'seal')[ritual.station - 1];
        if (seal && !seal.broken) this.damageSeal(seal, 100);
        this._stRitual = null;
        for (const e of this.enemies.filter(e => e.stRite && e.hp > 0)) {
          this.cancelCast(e);
          e.hp = 0;
          this.worldState().dead.push(e.id);
        }
        this.sound('sealbreak');
        this.toast('A voice released', 'Station ' + ritual.station + ' is complete.');
        this.emit('save');
      }
    }
    if (this.area === 'sanctum' && f.st_plan === 'command')
      for (let i = 1; i <= 3; i++)
        if (f['st_final_' + i] && !this.enemies.some(e => e.stStation === i && e.hp > 0))
          f['st_final_resistance_' + i] = true;
    for (const e of this.enemies)
      if (e.hp > 0 && e.stFaction !== null && e.stFaction !== undefined) {
        const other = this.enemies.find(
          o => o !== e && o.hp > 0 && o.stPocket === e.stPocket && o.stFaction !== e.stFaction
        );
        if (other && dist(e, this.player) > 4) {
          this.moveEnemyToward(e, other, dt, 1.1);
          e.stDuel = (e.stDuel || 0) - dt;
          if (dist(e, other) < 1.7 && e.stDuel <= 0) {
            e.stDuel = 1.2;
            this.hurtEnemy(other, 10, 'mace');
          }
        }
      }
  };
})();
