'use strict';
// Open-region activities. Each of nine outdoor regions holds:
//  - a vigil cairn: a three-wave trial of the region's own foes, repeatable;
//  - a notice board with one bounty on a named regional elite;
//  - three hidden keepsakes; finding all three raises maximum vitality.
// Places are chosen from the map itself, the same way on every visit.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hash = s => {
    let h = 2166136261;
    for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) / 4294967296;
  };

  /** Tuning. Rewards follow the side-quest scale (45 xp, 20 gold). */
  C.ACTIVITY_TUNING = {
    waves: 3,
    waveBase: 2, // foes in wave n: waveBase + n
    ringMin: 4.5,
    ringMax: 7,
    leash: 15, // walking this far from the cairn ends the trial
    firstTrial: { xp: 60, gold: 40 },
    repeatTrial: { xp: 20, gold: 15 },
    bounty: { xp: 80, gold: 60, hp: 2.2, damage: 1.15 },
    relic: { xp: 20 },
    keepsakeVitality: 6
  };

  // [area, region, trial name, bounty [name, role, notice], keepsakes [[name, text] x3]]
  const rows = [
    [
      'forest',
      'Rootbound Wood',
      'The Warden’s Cairn',
      [
        'Old Bramblejaw',
        'melee',
        'A crawler the size of a cart has been dragging snares off the warden’s trail.'
      ],
      [
        [
          'A carved walking staff',
          'Notches on the staff count the warden’s rounds. The last notch was never finished.'
        ],
        [
          'A child’s acorn charm',
          'Threaded acorns on a red string. Bellhollow children hang them for safe return.'
        ],
        [
          'A rusted snare tag',
          'The tag names a trapper who stopped coming to market the winter the bell fell silent.'
        ]
      ]
    ],
    [
      'ab_road',
      'The Pilgrims’ Road',
      'The Milestone Vigil',
      [
        'The Toll-Taker of Mile Nine',
        'melee',
        'Something still collects the old road toll. It takes more than coins.'
      ],
      [
        ['A pilgrim’s token', 'A pewter bell on a cord. Every shrine on the road stamped it.'],
        [
          'A torn map of the road',
          'Someone marked each well that was still clean. Half of them are crossed out.'
        ],
        [
          'A wooden prayer box',
          'Inside is a list of names to pray for. The handwriting changes partway down.'
        ]
      ]
    ],
    [
      'ash_orchard',
      'The Ash Orchard',
      'The Orchard Vigil',
      [
        'Old Cinderbark',
        'melee',
        'A crawler blackened by the orchard fire has been tearing open the last hives.'
      ],
      [
        [
          'A beekeeper’s veil',
          'Singed at the hem. The beekeeper went back in for the hives after the fire.'
        ],
        [
          'A jar of ash honey',
          'Dark and bitter. The label promises it keeps “until the bell rings again”.'
        ],
        [
          'A scorched pruning hook',
          'The blade is warped from the heat. Someone wrapped the handle in new cloth.'
        ]
      ]
    ],
    [
      'ub_border',
      'The Grey Borderlands',
      'The Boundary Cairn',
      [
        'Greyhand the Raider',
        'melee',
        'A raider wearing a dead marshal’s coat has been robbing both sides of the boundary.'
      ],
      [
        ['A boundary stone chip', 'Half of a carved word. The other half is in the other country.'],
        [
          'A marshal’s whistle',
          'Three short blasts meant “return home”. Nobody answered the last time it was blown.'
        ],
        ['A heather crown', 'Woven for a wedding at the border. It dried before anyone wore it.']
      ]
    ],
    [
      'ub_forest',
      'The Blackwood',
      'The Blackwood Cairn',
      [
        'The Lantern-Eater',
        'ranged',
        'Something in the Blackwood puts out every lantern it can reach. Then it waits.'
      ],
      [
        [
          'A woodward’s axe head',
          'The haft rotted away. The blade is still sharp and still oiled.'
        ],
        [
          'A red mushroom in a jar',
          'Labelled “Do not eat. Do not burn. Do not leave in the house.”'
        ],
        ['A charcoal sketch', 'A family by a fire. Someone smudged out one of the faces.']
      ]
    ],
    [
      'ub_pass',
      'The Stoneback Pass',
      'The Snowline Cairn',
      [
        'The Frost Sergeant',
        'melee',
        'A revenant in a pass-guard’s helmet still checks papers. Nobody has the right ones.'
      ],
      [
        [
          'A frozen courier satchel',
          'The letters inside are unreadable, but each is sealed with the same wax.'
        ],
        [
          'A climber’s iron spike',
          'Hammered into the rock and never pulled out. Someone tied a ribbon to it.'
        ],
        ['A soldier’s mitten', 'Hand-knitted, with a name stitched inside the cuff.']
      ]
    ],
    [
      'ub_city',
      'The Unburied City',
      'The Market Cairn',
      [
        'The Bailiff of Empty Houses',
        'melee',
        'A bailiff of the dead court still evicts the living from houses that are no longer anyone’s.'
      ],
      [
        ['A house key on a nail', 'The door it opened is gone. Somebody kept the nail it hung on.'],
        ['A court summons', 'Addressed to a family who returned, for a debt owed by the dead.'],
        [
          'A shop sign',
          'A painted loaf of bread. The baker’s name has been scraped off and painted back twice.'
        ]
      ]
    ],
    [
      'ub_marsh',
      'The Saltfen',
      'The Saltfen Cairn',
      [
        'Mother Brine',
        'ranged',
        'A lantern drifts over the fen at night and drowns those who follow it.'
      ],
      [
        [
          'A salt-crusted net float',
          'Painted with an eye, the way fen fishers mark their own floats.'
        ],
        ['A reed whistle', 'It plays only one note, low and long, like a call across water.'],
        [
          'A drowned prayer card',
          'The saint’s face has washed off. The words of the prayer are still clear.'
        ]
      ]
    ],
    [
      'ub_coast',
      'The Ash Coast',
      'The Tideline Cairn',
      [
        'The Salt Captain',
        'melee',
        'A wight in a captain’s coat walks the tideline and waits for a ship that sank.'
      ],
      [
        ['A ship’s bell clapper', 'The bell is gone. The clapper still rings against a stone.'],
        ['A blackened compass', 'The needle points inland, toward Bellhollow, every time.'],
        ['A sailor’s letter home', 'It ends: “Keep the light in the window. I know the way.”']
      ]
    ]
  ];
  C.ACTIVITY_REGIONS = rows.map(([area, region, trial, bounty, keepsakes]) => ({
    area,
    region,
    trial,
    bounty: { name: bounty[0], role: bounty[1], notice: bounty[2] },
    keepsakes: keepsakes.map(([name, text]) => ({ name, text }))
  }));
  const byArea = Object.fromEntries(C.ACTIVITY_REGIONS.map(r => [r.area, r]));
  C.activityRegion = area => byArea[area] || null;

  const flagTrial = area => 'act_trial_' + area,
    flagBountyTaken = area => 'act_bounty_taken_' + area,
    flagBountyDone = area => 'act_bounty_done_' + area,
    flagKeepsake = (area, i) => 'act_keep_' + area + '_' + i,
    flagKeepsakesDone = area => 'act_keep_done_' + area;

  // ---- Placement --------------------------------------------------------------
  // Review W-04: places belong to a layout, not to an area's name. The woods and the
  // adventure floors are rebuilt for every pilgrimage and every new expedition, so a
  // cache keyed by the area id handed the next layout the last one's places: after a
  // new game or a second expedition in the same session, keepsakes, cairns and
  // notice boards stood inside walls. Keyed by the map itself.
  const placeCache = new WeakMap();
  function open3x3(m, x, y) {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (!C.canStand(m, x + dx + 0.5, y + dy + 0.5) || m.ground?.[y + dy]?.[x + dx] === 3)
          return false;
    return true;
  }
  /**
   * Fixed places for one region's cairn, board and keepsakes, from the map alone.
   * The board stands near the arrival point; the cairn and keepsakes spread out.
   */
  C.activityPlaces = function (m) {
    if (placeCache.has(m)) return placeCache.get(m);
    const fixed = [...m.objects, ...m.actors.filter(a => a.type === 'npc')],
      exits = m.objects.filter(o => o.type === 'exit'),
      cells = [];
    for (let y = 2; y < m.h - 2; y++)
      for (let x = 2; x < m.w - 2; x++) {
        const p = { x: x + 0.5, y: y + 0.5 };
        if (!open3x3(m, x, y)) continue;
        if (exits.some(o => dist(o, p) < 5) || fixed.some(o => dist(o, p) < 3)) continue;
        cells.push({ ...p, r: hash(m.id + ':' + x + ',' + y) });
      }
    cells.sort((a, b) => a.r - b.r);
    const taken = [],
      reach = p => C.route(m, m.spawn, p).length > 0,
      pick = (test, apart) => {
        let tries = 0;
        for (const c of cells) {
          if (!test(c) || taken.some(t => dist(t, c) < apart)) continue;
          if (++tries > 60) break;
          if (!reach(c)) continue;
          taken.push(c);
          return { x: c.x, y: c.y };
        }
        return null;
      };
    const board = pick(c => dist(c, m.spawn) > 3 && dist(c, m.spawn) < 10, 4),
      cairn = pick(c => dist(c, m.spawn) > 14, 12),
      keepsakes = [0, 1, 2].map(() => pick(c => dist(c, m.spawn) > 10, 14)),
      bounty = pick(c => dist(c, m.spawn) > 22, 10);
    const places = { board, cairn, keepsakes, bounty };
    placeCache.set(m, places);
    return places;
  };

  // ---- Area setup -------------------------------------------------------------
  function spawnBounty(g, region, at) {
    const roster = C.regionRoster?.(g.area),
      type = roster ? roster[region.bounty.role === 'ranged' ? 3 : 2] : null,
      id = 'act-bounty-' + g.area;
    if (!at || g.enemies.some(e => e.id === id)) return;
    if (g.worldState().dead.includes(id)) return;
    const t = C.ACTIVITY_TUNING.bounty,
      e = g.makeEnemy({ id, type: 'guard', elite: true, x: at.x, y: at.y });
    if (type && g.applyVariant) g.applyVariant(e, type);
    e.elite = true;
    e.bounty = g.area;
    e.name = region.bounty.name;
    e.maxHP = e.hp = Math.round(e.maxHP * t.hp);
    e.damage = Math.round(e.damage * t.damage);
    g.enemies.push(e);
  }
  function placeActivities(g) {
    const region = byArea[g.area];
    g.activityTrial = null;
    if (!region) return;
    const p = C.activityPlaces(g.map),
      f = g.flags,
      add = o => g.objects.some(x => x.id === o.id) || g.objects.push(o);
    if (p.cairn)
      add({
        id: 'act-cairn-' + g.area,
        type: 'act_cairn',
        activity: 'cairn',
        x: p.cairn.x,
        y: p.cairn.y,
        label: region.trial
      });
    if (p.board)
      add({
        id: 'act-board-' + g.area,
        type: 'act_board',
        activity: 'board',
        x: p.board.x,
        y: p.board.y,
        label: 'Notice board: ' + region.region
      });
    p.keepsakes.forEach((at, i) => {
      if (at && !f[flagKeepsake(g.area, i)])
        add({
          id: 'act-keep-' + g.area + '-' + i,
          type: 'act_keepsake',
          activity: 'keepsake',
          index: i,
          x: at.x,
          y: at.y,
          label: region.keepsakes[i].name
        });
    });
    if (f[flagBountyTaken(g.area)] && !f[flagBountyDone(g.area)]) spawnBounty(g, region, p.bounty);
  }
  // Trial enemies are never reconstructed from a map. Their death effects
  // live in fx, and only unclaimed drops need to outlive the encounter.
  function compactTrial(state) {
    if (!state) return;
    state.dead = state.dead.filter(id => !id.startsWith('act-trial-'));
    if (state.drops) state.drops = state.drops.filter(d =>
      !d.claimed || !/^(?:gold:|(?:loot|gift):enemy:)act-trial-/.test(d.id));
  }
  function retireTrial(g) {
    g.enemies = g.enemies.filter(e => !e.trial && !e.summoner?.startsWith('act-trial-'));
    compactTrial(g.worldState());
    g.activityTrial = null;
  }
  const load = G.load;
  G.load = function (data) {
    if (!load.call(this, data)) return false;
    for (const state of Object.values(this.world)) compactTrial(state);
    return true;
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    if (this.activityTrial && C.MAPS[id]) retireTrial(this);
    const result = loadArea.call(this, id, notify);
    if (result) placeActivities(this);
    return result;
  };

  // ---- Progress ---------------------------------------------------------------
  /** One region's progress, for boards and the journal. */
  G.activityProgress = function (area) {
    const f = this.flags;
    return {
      trials: Number(f[flagTrial(area)]) || 0,
      bountyTaken: !!f[flagBountyTaken(area)],
      bountyDone: !!f[flagBountyDone(area)],
      keepsakes: [0, 1, 2].filter(i => f[flagKeepsake(area, i)]).length
    };
  };
  const maxHP = G.maxHP;
  G.maxHP = function () {
    const done = C.ACTIVITY_REGIONS.filter(r => this.flags[flagKeepsakesDone(r.area)]).length;
    return maxHP.call(this) + done * C.ACTIVITY_TUNING.keepsakeVitality;
  };

  // ---- Vigil cairn trial ------------------------------------------------------
  function ringSpot(g, centre, i, n) {
    const t = C.ACTIVITY_TUNING;
    for (let k = 0; k < 24; k++) {
      const a = ((i + k * 0.37) / n) * Math.PI * 2,
        r = t.ringMin + ((i + k) % 3) * ((t.ringMax - t.ringMin) / 2),
        p = { x: centre.x + Math.cos(a) * r, y: centre.y + Math.sin(a) * r };
      if (C.canStand(g.map, p.x, p.y) && dist(p, g.player) > 2.5) return p;
    }
    return { x: centre.x + 1.5, y: centre.y };
  }
  function spawnWave(g) {
    const s = g.activityTrial,
      t = C.ACTIVITY_TUNING,
      roster = C.regionRoster?.(g.area),
      n = t.waveBase + s.wave;
    s.foes = [];
    for (let i = 0; i < n; i++) {
      const ranged = i % 3 === 2,
        elite = s.wave === t.waves && i === 0,
        at = ringSpot(g, s.at, i, n),
        id = 'act-trial-' + g.area + '-' + s.run + '-' + s.wave + '-' + i,
        e = g.makeEnemy({ id, type: ranged ? 'listener' : 'guard', elite, x: at.x, y: at.y });
      if (roster && g.applyVariant) g.applyVariant(e, roster[ranged ? 3 : 2]);
      e.active = true;
      e.trial = true;
      g.enemies.push(e);
      s.foes.push(e);
    }
    g.float(s.at, 'Wave ' + s.wave + ' of ' + t.waves, '#e8c27a');
    g.sound?.('quest');
  }
  function startTrial(g, o) {
    const region = byArea[g.area], state = g.worldState();
    compactTrial(state);
    state.vigilAttempt = (Number.isSafeInteger(state.vigilAttempt) ? state.vigilAttempt : 0) + 1;
    const run = 'v' + state.vigilAttempt;
    g.activityTrial = { area: g.area, at: { x: o.x, y: o.y }, wave: 1, run, foes: [] };
    g.emit('text', {
      title: region.trial,
      text: 'You light the cairn. Hold the ground through three waves of the region’s dead. Walking away puts the flame out.'
    });
    spawnWave(g);
  }
  function finishTrial(g) {
    const s = g.activityTrial,
      region = byArea[g.area],
      count = (Number(g.flags[flagTrial(g.area)]) || 0) + 1,
      first = count === 1,
      r = first ? C.ACTIVITY_TUNING.firstTrial : C.ACTIVITY_TUNING.repeatTrial;
    retireTrial(g);
    g.flags[flagTrial(g.area)] = count;
    g.player.gold += r.gold;
    if (first)
      g.dropLoot?.('trial:' + g.area, s.at.x + 0.8, s.at.y + 0.6, {
        tier: 'rare',
        level: g.map.areaLevel || g.map.danger || g.player.level
      });
    g.reward(
      region.trial + (first ? ' held' : ' held again'),
      (first
        ? 'The cairn burns steady. A gift was left at its foot. '
        : 'The cairn burns steady. ') +
        '+' +
        r.gold +
        ' gold.',
      r.xp
    );
  }
  const tick = G.tick;
  G.tick = function (dt, input) {
    const out = tick.call(this, dt, input),
      s = this.activityTrial;
    if (s && !this.paused) {
      if (s.area !== this.area) this.activityTrial = null;
      else if (dist(this.player, s.at) > C.ACTIVITY_TUNING.leash || this.player.hp <= 0) {
        retireTrial(this);
        this.toast('The cairn goes dark', 'You left the vigil. Light it again to retry.');
      } else if (s.foes.every(e => e.hp <= 0)) {
        if (s.wave >= C.ACTIVITY_TUNING.waves) finishTrial(this);
        else {
          s.wave++;
          spawnWave(this);
        }
      }
    }
    return out;
  };

  // ---- Bounty kill ------------------------------------------------------------
  const kill = G.kill;
  G.kill = function (e) {
    const already = e.hp <= 0 && this.worldState().dead.includes(e.id);
    kill.call(this, e);
    if (already || !e.bounty || this.flags[flagBountyDone(e.bounty)]) return;
    const region = byArea[e.bounty],
      t = C.ACTIVITY_TUNING.bounty;
    this.flag(flagBountyDone(e.bounty));
    this.player.gold += t.gold;
    this.addNote(
      'Bounty: ' + region.bounty.name,
      region.bounty.notice + ' It is done. The board in ' + region.region + ' has been marked.'
    );
    this.reward('Bounty claimed: ' + region.bounty.name, '+' + t.gold + ' gold.', t.xp);
  };

  // ---- Interaction ------------------------------------------------------------
  function boardText(g, region) {
    const p = g.activityProgress(region.area),
      lines = [];
    lines.push(
      p.bountyDone
        ? 'BOUNTY — ' + region.bounty.name + ': claimed.'
        : 'BOUNTY — ' + region.bounty.name + '. ' + region.bounty.notice
    );
    lines.push(
      region.trial +
        ': ' +
        (p.trials ? 'held ' + p.trials + (p.trials === 1 ? ' time.' : ' times.') : 'not yet held.')
    );
    lines.push(
      'Keepsakes found: ' +
        p.keepsakes +
        ' / 3.' +
        (p.keepsakes === 3 ? ' The region remembers you.' : ' Lost things still lie in the region.')
    );
    return lines.join('\n\n');
  }
  C.extendGame('interact', 'activities', function (next, o) {
    if (!o?.activity) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const region = byArea[this.area];
    if (!region) return false;
    if (o.activity === 'cairn') {
      if (this.activityTrial)
        this.emit('text', {
          title: region.trial,
          text: 'The flame is lit. Wave ' + this.activityTrial.wave + ' still stands.'
        });
      else startTrial(this, o);
      return true;
    }
    if (o.activity === 'board') {
      const f = this.flags;
      if (!f[flagBountyTaken(this.area)]) {
        this.flag(flagBountyTaken(this.area));
        this.addNote('Bounty: ' + region.bounty.name, region.bounty.notice);
        spawnBounty(this, region, C.activityPlaces(this.map).bounty);
        this.toast('Bounty taken', region.bounty.name + ' is somewhere in ' + region.region + '.');
        this.emit('save');
      }
      this.emit('text', {
        title: 'Notice board · ' + region.region,
        text: boardText(this, region)
      });
      return true;
    }
    if (o.activity === 'keepsake') {
      const k = region.keepsakes[o.index],
        f = this.flags;
      this.flag(flagKeepsake(this.area, o.index));
      this.objects = this.objects.filter(x => x !== o);
      this.addNote(k.name, k.text);
      const found = this.activityProgress(this.area).keepsakes;
      if (found === 3 && !f[flagKeepsakesDone(this.area)]) {
        this.flag(flagKeepsakesDone(this.area));
        this.player.hp = Math.min(
          this.maxHP(),
          this.player.hp + C.ACTIVITY_TUNING.keepsakeVitality
        );
        this.reward(
          region.region + ' remembers',
          k.text +
            ' All three keepsakes are found. Maximum vitality +' +
            C.ACTIVITY_TUNING.keepsakeVitality +
            '.',
          C.ACTIVITY_TUNING.relic.xp * 2
        );
      } else
        this.reward(k.name + ' (' + found + ' / 3)', k.text, C.ACTIVITY_TUNING.relic.xp, {
          small: true
        });
      return true;
    }
    return false;
  });
})();
