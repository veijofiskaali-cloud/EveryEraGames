'use strict';
// v0.25 "The Hallowmere": its people, its six quests and what they change.
//
// The main thread (three quests) and three requests, in the Unburied quests' data
// format: [id, title, giver, step(g) -> [area, target, kind, hint], done(flags),
// reward]. They join the journal (storyQuests), tracking, the objective marker
// and the area hint the same way. The east road out of the Grey Borderlands opens
// when the Unburied City is resolved (`ub_resolved`), which sets `hm_road_open`;
// a save that resolved the city before v0.25 gets the flag when it loads.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    H = C.HALLOWMERE,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ------------------------------------------------------------------ people
  const person = (name, role, frame, intro) => ({
    name,
    role,
    art: { atlas: 'villagers', frame },
    color: '#7c7a68',
    face: '#c1a28a',
    hair: '#57473c',
    intro
  });
  Object.assign(C.NPCS, {
    hm_reeve: person(
      'Reeve Halla Durn',
      'Reeve of Cairnwatch',
      3,
      'This bank kept cattle raiders out in my grandmother’s time. Now it keeps forty people dry. Mind the east gate. The water is closer than it was at harvest.'
    ),
    hm_cadoc: person(
      'Brother Cadoc',
      'Lay brother of the Founders · infirmarer',
      4,
      'I carried charcoal for the abbey. I was on the moor with the cart the night the sluices opened. I have had every night since to ask why I was the one sent out.'
    ),
    hm_sutler: person(
      'Bram Tolland',
      'Sutler · Cairnwatch',
      0,
      'Salt, lamp oil, boots that have had one owner. I weigh fairly. Ask anyone who is still here.'
    ),
    hm_serjeant: person(
      'Serjeant Odo Brask',
      'Serjeant of the camp watch',
      7,
      'Four spears and a horn. Tell me if you see lights on the water that are not ours.'
    ),
    hm_wren: person(
      'Wren Aske',
      'Reed-cutter',
      2,
      'I cut reed for the roofs here. My brother cut beside me until he took the founders’ cord. I still tie two bundles out of habit.'
    ),
    hm_edda: person(
      'Edda Roan',
      'Waykeeper of the east road',
      6,
      'Three lamps between the Borderlands and the abbey. I trimmed them for nineteen winters. They are cold now, and that was my decision.'
    ),
    // The bell is spoken to like a person: its window offers the three decisions.
    hm_bell: {
      name: 'The witness bell',
      role: 'The Founders’ Abbey · the bell pit',
      color: '#8fb3a4',
      intro: 'The bell hangs over black water on a beam the flood did not reach. Nobody has ever rung it. It is still sounding.'
    }
  });

  // ------------------------------------------------------------------ rewards
  Object.assign(C.ITEMS, {
    hm_witness_clapper: {
      name: 'The Witness Clapper',
      slot: 'amulet',
      tier: 'relic',
      health: 16,
      faith: 20,
      guardBonus: 0.04,
      desc: 'The clapper the founders never hung in the witness bell. The bell is at Cairnwatch now; this was left over.'
    },
    hm_bell_shard: {
      name: 'Shard of the Witness Bell',
      slot: 'ring',
      tier: 'relic',
      health: 10,
      faith: 14,
      spellPower: 4,
      desc: 'A curl of bronze from the broken rim, bent into a band. It does not ring. Nothing cast from that pour will again.'
    },
    hm_sluice_key: {
      name: 'The Sluice Key',
      slot: 'amulet',
      tier: 'relic',
      health: 22,
      faith: 12,
      mendBonus: 4,
      desc: 'The key to the bell pit’s gate. Cadoc holds the other. Neither opens it alone.'
    },
    hm_lamp_ring: {
      name: 'Waykeeper’s Lamp-ring',
      slot: 'ring',
      tier: 'relic',
      faith: 12,
      vision: 1,
      desc: 'The brass ring a road lamp hangs from, worn smooth. Edda gave it when the lamps were lit again.'
    },
    hm_founders_cord: {
      name: 'A Novice’s Cord',
      slot: 'ring',
      tier: 'relic',
      faith: 14,
      mendBonus: 3,
      desc: 'Three knots, for the vows a founder took. Wren tied the fourth herself.'
    },
    hm_camp_buckler: {
      name: 'Camp-issue Buckler',
      slot: 'offhand',
      tier: 'relic',
      armor: 4,
      health: 8,
      guardBonus: 0.05,
      desc: 'From the Cairnwatch stores, entered in the serjeant’s count with your name beside it.'
    },
    hm_bram_ring: {
      name: 'Bram’s Wedding Ring',
      slot: 'ring',
      tier: 'relic',
      health: 14,
      faith: 8,
      desc: 'He said he had nothing else worth giving, and that his wife would agree it was owed.'
    }
  });

  // ------------------------------------------------------------------ helpers
  function complete(g, key, title, body, xp = 30, item) {
    if (g.flags[key]) return false;
    g.flag(key);
    g.addNote(title, body);
    g.reward(title, body, xp);
    if (item) g.acquire(item);
    g.emit('save');
    return true;
  }
  /** Sets the flag that opens the east road, once, and says so. */
  function openRoad(g, quiet = false) {
    if (g.flags[H.roadFlag]) return false;
    g.flags[H.roadFlag] = true;
    if (!quiet) {
      g.addNote(
        'The east road',
        'With the city’s matter settled, the toll-bar on the east road out of the Grey Borderlands has been taken down. Beyond it lie the Hallowmere and a camp called Cairnwatch.'
      );
      g.toast('The east road is open', 'The Grey Borderlands · the road to the Hallowmere.');
    }
    return true;
  }
  C.hallowmereOpen = f => !!(f[H.roadFlag] || f.ub_resolved);
  const LAMPS = [0, 1, 2],
    lampsLit = f => LAMPS.filter(i => f['hm_lamp_' + i]).length;

  // ------------------------------------------------------------------ what the objects say
  const TEXT = {
    milestone:
      'Flood marks, cut by the founders year by year. None stands higher than a man’s knee. Above them all is a fresh line at shoulder height with no year beside it. Below the waterline one word is cut deeper than the rest: VESPERS. While you read, a bell sounds once under the water, from the direction of the abbey.',
    milestoneIdle:
      'A milestone, half under water. Somebody has cut flood marks into it, one for each year, and one line much higher than the others.',
    lampIdle: 'The lamp is cold and its shutter is tied down with reed cord. The knots are careful ones.',
    lamp: [
      'You cut the cord and trim the wick. The High Waystation’s lamp takes the flame at once. From here a traveller can see the road as far as the fort.',
      'The Reed Waystation’s lamp burns green for a moment, from damp in the oil, then steadies. Something moves away through the reeds.',
      'The Low Waystation’s lamp lights the water on its own floor. On the far side of the mere, low on the abbey wall, another light answers and goes out.'
    ],
    handbellIdle: 'Something bright is caught in the reed roots, under a hand’s depth of water.',
    handbell:
      'A novice’s handbell, the kind rung to call the brothers to vespers. A reed-cutter’s knot holds the clapper still, tied from the inside of the cord. Whoever tied it did not want it to ring. The drowned in these reeds keep a distance from it.',
    ledgerIdle: 'A tally book wrapped in oilcloth. It is not yours to read without a reason.',
    ledger:
      'The pickers’ tally: what was taken from the drowned waystations, and what was paid for. Eleven entries read “oil, salt, from the camp, B.T.” The last is marked “for three places on the south cart, when it runs”.',
    bookGuarded:
      'The pattern book lies open on the loft’s lectern. The Sluice Warden stands between you and it, and has not looked away from the stair.',
    book:
      'The pattern for the Bellhollow bell, in a founder’s square hand. The inscription, as ordered: “Auren keep this house. Do you consent?” In the margin, later and smaller: “Recut at the buyer’s house, not by us. The witness answered at vespers. The abbot has been told.”',
    bellGuarded:
      'The witness bell hangs over the flooded pit. It has no clapper, and it is sounding. Abbot Maelor stands beneath it with his back to the stair.',
    bellDone: {
      raise: 'The beam is empty. The bell went up the pit stair on six people’s shoulders, and the water has already dropped a hand below its old line.',
      break: 'Bronze lies in pieces on the casting floor. The pit is quiet, and the water is still.',
      seal: 'The pit gate is shut and locked with two keys. Behind it the bell hangs where it was cast. It has stopped sounding.'
    }
  };

  // ------------------------------------------------------------------ the world's state
  /** Applies what the quests have changed to the area just loaded. */
  G.syncHallowmere = function () {
    const f = this.flags;
    if (this.area === H.region) {
      if (!f.hm_seen) {
        f.hm_seen = true;
        this.addNote(
          'The Hallowmere',
          'A grey moor above a mere. An old ring-fort on the road holds a camp, Cairnwatch. Across the water stands the Founders’ Abbey, where bells were cast.'
        );
      }
      // Bram leaves if the serjeant heard about the tally.
      if (f.hm_side_count_choice === 'report') this.npcs = this.npcs.filter(n => n.npc !== 'hm_sutler');
      // Fewer of the drowned walk once the pit is settled; none if the bell was broken.
      if (f.hm_ending) {
        const keep = e =>
          !/^hm_fells-patrol-/.test(e.id) ||
          // (the kind is on the map actor; the bestiary applies it after this runs)
          C.BESTIARY?.[e.variant || e.type]?.living ||
          (f.hm_ending !== 'break' && /-0$/.test(e.id));
        this.enemies = this.enemies.filter(keep);
      }
      for (const o of this.objects) {
        if (o.hmKind === 'lamp') {
          const i = +o.id.slice(-1),
            choice = f.hm_side_lamps_choice;
          o.lit = choice ? choice === 'lit' : !!f['hm_lamp_' + i];
          o.label = o.lit ? 'A burning waystation lamp' : choice === 'dark' ? 'A shuttered waystation lamp' : 'A cold waystation lamp';
        }
        if (o.hmKind === 'handbell' && f.hm_side_brother_choice) {
          o.hmKind = f.hm_side_brother_choice === 'truth' ? 'bellpost' : 'cairn';
          o.label = f.hm_side_brother_choice === 'truth' ? 'Wren’s bell post' : 'A small cairn in the reeds';
        }
      }
      if (f.hm_ending && !this.objects.some(o => o.id === 'hm-ending-mark'))
        this.objects.push({
          id: 'hm-ending-mark',
          type: 'lore',
          x: 58.5,
          y: 50.5,
          hp: 30,
          label: f.hm_ending === 'raise' ? 'The witness bell' : f.hm_ending === 'break' ? 'A founder’s cairn' : 'The pit gate’s second key',
          hmKind: f.hm_ending === 'raise' ? 'bell' : f.hm_ending === 'break' ? 'cairn' : 'keypost',
          hmStory: true
        });
    }
    if (this.area === H.final) {
      const bell = this.objects.find(o => o.id === 'hm-witness-bell');
      if (bell && f.hm_ending) {
        bell.hmKind = f.hm_ending === 'raise' ? 'beam' : f.hm_ending === 'break' ? 'shards' : 'bell';
        bell.label = f.hm_ending === 'raise' ? 'The empty beam' : f.hm_ending === 'break' ? 'The broken bell' : 'The sealed pit gate';
      }
    }
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (result) this.syncHallowmere();
    return result;
  };
  const load = G.load;
  G.load = function (s) {
    const result = load.call(this, s);
    // A save that settled the city before v0.25 finds the road already open.
    if (result && this.flags.ub_resolved) openRoad(this, true);
    return result;
  };
  const resolveUnburied = G.resolveUnburied;
  G.resolveUnburied = function (choice) {
    const result = resolveUnburied.call(this, choice);
    if (result) openRoad(this);
    return result;
  };

  /** Decides the witness bell. `choice` is 'raise', 'break' or 'seal'. */
  G.resolveHallowmere = function (choice) {
    const f = this.flags;
    if (f.hm_ending || !f.hm_boss_abbot_dead) return false;
    if (!['raise', 'break', 'seal'].includes(choice)) return false;
    if (choice === 'seal' && !f.hm_pattern_done) return false;
    f.hm_ending = choice;
    const text = {
      raise:
        'The witness bell leaves the pit for Cairnwatch, where anyone may see what Bellhollow’s bell was cast to say. The drowned founders lie down. The mere will fall slowly.',
      break:
        'The witness bell is broken on the casting floor. The water stills at once and the founders are released. The last voice of the true casting is gone; the pattern book remains.',
      seal: 'The pit gate is locked with two keys, yours and Cadoc’s. The bell is neither used nor lost. The founders lie down, and the mere will fall slowly.'
    }[choice];
    complete(
      this,
      'hm_resolved',
      'The witness bell',
      text,
      200,
      { raise: 'hm_witness_clapper', break: 'hm_bell_shard', seal: 'hm_sluice_key' }[choice]
    );
    this.syncHallowmere();
    this.emit('text', { title: 'The Founders’ Abbey', text: text + ' Tell Reeve Halla at Cairnwatch.' });
    return true;
  };

  C.extendGame('interact', 'hallowmere-story', function (next, o) {
    if (!o?.hmStory) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const f = this.flags,
      say = text => this.emit('text', { title: o.label, text });
    if (o.id === 'hm-milestone') {
      if (f.hm_started) complete(this, 'hm_milestone', 'The drowned milestone', TEXT.milestone, 25);
      say(f.hm_started ? TEXT.milestone : TEXT.milestoneIdle);
    } else if (/^hm-lamp-/.test(o.id)) {
      const i = +o.id.slice(-1),
        choice = f.hm_side_lamps_choice;
      if (choice) say(choice === 'lit' ? 'The lamp burns steadily. Edda trims it every third day.' : 'The shutter is closed and tied. The knots are Edda’s.');
      else if (!f.hm_side_lamps_started) say(TEXT.lampIdle);
      else {
        if (complete(this, 'hm_lamp_' + i, o.id === 'hm-lamp-2' ? 'The Low Waystation’s lamp' : 'A waystation lamp', TEXT.lamp[i], 15)) {
          o.lit = true;
          o.label = 'A burning waystation lamp';
          this.sound('ember');
        }
        say(TEXT.lamp[i]);
      }
    } else if (o.id === 'hm-handbell') {
      const choice = f.hm_side_brother_choice;
      if (choice)
        say(
          choice === 'truth'
            ? 'A reed-cutter’s pole stands in the shallows with the handbell hung from it. Wren rings it at vespers. Something out in the reeds stands still while she does.'
            : 'A small cairn on the first dry ground. The bell is under it. Nothing is written on the stones.'
        );
      else {
        if (f.hm_side_brother_started) complete(this, 'hm_handbell_found', 'A novice’s handbell', TEXT.handbell, 20);
        say(f.hm_side_brother_started ? TEXT.handbell : TEXT.handbellIdle);
      }
    } else if (o.id === 'hm-ledger') {
      if (f.hm_side_count_started) complete(this, 'hm_ledger_found', 'The pickers’ tally book', TEXT.ledger, 20);
      say(f.hm_side_count_started ? TEXT.ledger : TEXT.ledgerIdle);
    } else if (o.id === 'hm-pattern-book') {
      const warden = this.enemies.some(e => e.type === 'hm_sluice_warden' && e.hp > 0);
      if (warden && !f.hm_pattern_found) say(TEXT.bookGuarded);
      else {
        complete(this, 'hm_pattern_found', 'The founders’ pattern', TEXT.book, 40);
        say(TEXT.book);
      }
    } else if (o.id === 'hm-witness-bell') {
      if (f.hm_ending) say(TEXT.bellDone[f.hm_ending]);
      else if (!f.hm_boss_abbot_dead) say(TEXT.bellGuarded);
      else this.emit('dialog', { id: 'hm_bell' });
    } else if (o.id === 'hm-ending-mark') {
      say(
        f.hm_ending === 'raise'
          ? 'The witness bell hangs from a frame of ash poles inside the mere gate, at head height, so that anyone can read the inscription cast into its waist: “Do you consent?” It is silent. Children have been told not to touch it and touch it anyway.'
          : f.hm_ending === 'break'
            ? 'A cairn of moor stone for the founders, raised by the camp. One curl of bronze is set into the top.'
            : 'Cadoc’s key to the pit gate hangs here on a nail, in plain sight, where the whole camp can see whether it has been taken.'
      );
    } else return next(o);
    return true;
  });

  // ------------------------------------------------------------------ quests
  const here = H.region;
  const definitions = [
    [
      'hm_road',
      'Water on the east road',
      'hm_reeve',
      g =>
        !g.flags.hm_started
          ? [here, 'hm_reeve', 'npc', 'Speak to Reeve Halla Durn at Cairnwatch, east of the Grey Borderlands.']
          : !g.flags.hm_milestone
            ? [here, 'hm-milestone', 'object', 'Read the drowned milestone at the Low Waystation, east of Cairnwatch.']
            : [here, 'hm_reeve', 'npc', 'Tell Halla what the milestone shows.'],
      f => f.hm_road_done,
      'The key to the abbey causeway.',
      f => C.hallowmereOpen(f),
      f => f.hm_started,
      'Settle the matter of the Unburied City. The east road out of the Grey Borderlands opens afterwards.'
    ],
    [
      'hm_pattern',
      'The founders’ pattern',
      'hm_cadoc',
      g =>
        !g.flags.hm_pattern_started
          ? [here, 'hm_cadoc', 'npc', 'Ask Brother Cadoc what the founders kept in the abbey.']
          : !g.flags.hm_pattern_found
            ? !g.flags.hm_warden_dead
              ? [H.dungeon, 'hm_sluice_warden', 'enemy', 'Find the pattern loft in the Founders’ Abbey. The Sluice Warden keeps it.']
              : [H.dungeon, 'hm-pattern-book', 'object', 'Read the founders’ pattern book in the loft.']
            : [here, 'hm_cadoc', 'npc', 'Bring what the pattern says to Brother Cadoc.'],
      f => f.hm_pattern_done,
      'The inscription as it was ordered.',
      f => f.hm_road_done,
      f => f.hm_pattern_started,
      'Find out what is taking the east road first. Reeve Halla holds the causeway key.'
    ],
    [
      'hm_bell',
      'The witness bell',
      'hm_cadoc',
      g =>
        !g.flags.hm_boss_abbot_dead
          ? [H.final, 'hm_abbot', 'enemy', 'Go down to the bell pit and face Abbot Maelor.']
          : !g.flags.hm_ending
            ? [H.final, 'hm-witness-bell', 'object', 'Decide what becomes of the witness bell.']
            : [here, 'hm_reeve', 'npc', 'Tell Reeve Halla what you did in the pit.'],
      f => f.hm_reported,
      'The bell’s fate, and a relic that depends on it.',
      f => f.hm_pattern_done || f.hm_boss_abbot_dead,
      f => f.hm_pattern_done || f.hm_boss_abbot_dead,
      'Bring the pattern book’s words to Brother Cadoc.'
    ],
    [
      'hm_side_lamps',
      'Lamps on the causeway',
      'hm_edda',
      g =>
        !g.flags.hm_side_lamps_started
          ? [here, 'hm_edda', 'npc', 'Speak to Edda Roan, the waykeeper, in Cairnwatch.']
          : lampsLit(g.flags) < 3
            ? [
                here,
                'hm-lamp-' + LAMPS.find(i => !g.flags['hm_lamp_' + i]),
                'object',
                'Relight the three waystation lamps (' + lampsLit(g.flags) + ' of 3).'
              ]
            : [here, 'hm_edda', 'npc', 'Return to Edda and decide whether the lamps stay lit.'],
      f => f.hm_side_lamps_done,
      'The road’s lamps, lit or shuttered, and Edda’s thanks either way.',
      f => f.hm_started,
      f => f.hm_side_lamps_started,
      'Speak to Reeve Halla at Cairnwatch first.'
    ],
    [
      'hm_side_brother',
      'The reed-cutter’s brother',
      'hm_wren',
      g =>
        !g.flags.hm_side_brother_started
          ? [here, 'hm_wren', 'npc', 'Speak to Wren Aske, the reed-cutter, in Cairnwatch.']
          : !g.flags.hm_handbell_found
            ? [here, 'hm-handbell', 'object', 'Search the Reedbeds, north-west of Cairnwatch, for her brother’s handbell.']
            : [here, 'hm_wren', 'npc', 'Return to Wren and decide what to tell her.'],
      f => f.hm_side_brother_done,
      'What Wren is told about her brother.',
      f => f.hm_started,
      f => f.hm_side_brother_started,
      'Speak to Reeve Halla at Cairnwatch first.'
    ],
    [
      'hm_side_count',
      'The serjeant’s count',
      'hm_serjeant',
      g =>
        !g.flags.hm_side_count_started
          ? [here, 'hm_serjeant', 'npc', 'Speak to Serjeant Odo Brask in Cairnwatch.']
          : !g.flags.hm_ledger_found
            ? [here, 'hm-ledger', 'object', 'Find the tally book in the pickers’ camp, south-west of Cairnwatch.']
            : [here, 'hm_sutler', 'npc', 'Put the tally book in front of Bram Tolland.'],
      f => f.hm_side_count_done,
      'Who keeps the camp’s stores.',
      f => f.hm_started,
      f => f.hm_side_count_started,
      'Speak to Reeve Halla at Cairnwatch first.'
    ]
  ];
  C.HALLOWMERE_QUESTS = definitions.map(d => ({ id: d[0], title: d[1], giver: d[2], main: !d[0].includes('_side_') }));
  G.hallowmereQuests = function () {
    const f = this.flags;
    return definitions.map(([id, title, giver, step, done, reward, open, started, prerequisiteHint]) => {
      const s = step(this);
      return {
        id,
        title,
        giver: C.NPCS[giver].name,
        giverId: giver,
        area: s[0],
        status: done(f) ? 'complete' : !open(f) ? 'locked' : started(f) ? 'active' : 'available',
        hint: s[3],
        prerequisiteHint,
        reward,
        tracked: f.trackedAdventure === id
      };
    });
  };
  const storyQuests = G.storyQuests;
  G.storyQuests = function () {
    return [...(storyQuests?.call(this) || []), ...this.hallowmereQuests()];
  };
  const track = G.trackAdventure;
  G.trackAdventure = function (id) {
    const q = this.hallowmereQuests().find(q => q.id === id);
    if (!q) return track.call(this, id);
    if (['locked', 'complete'].includes(q.status)) return false;
    this.flag('trackedAdventure', id);
    this.emit('save');
    return true;
  };
  function active(g) {
    const id = g.flags.trackedAdventure;
    if (!id?.startsWith?.('hm_')) return null;
    const q = definitions.find(d => d[0] === id);
    if (!q) return null;
    if (q[4](g.flags)) {
      delete g.flags.trackedAdventure;
      return null;
    }
    return q[3](g);
  }
  /** The thing to walk to: the target itself here, else the exit that leads towards its area. */
  function route(g, area, id, kind) {
    if (g.area === area)
      return (kind === 'npc' ? g.npcs : kind === 'enemy' ? g.enemies : g.objects).find(o =>
        kind === 'npc' ? o.npc === id : kind === 'enemy' ? o.type === id && o.hp > 0 : o.id === id
      );
    const q = [{ area: g.area, first: null }],
      seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const cur = q[i];
      if (seen.has(cur.area)) continue;
      seen.add(cur.area);
      if (cur.area === area) return g.objects.find(o => o.id === cur.first);
      for (const o of C.MAPS[cur.area]?.objects || [])
        if (o.type === 'exit' && (!o.requires || g.flags[o.requires])) q.push({ area: o.to, first: cur.first || o.id });
    }
    return null;
  }
  C.hallowmereStep = g => active(g);
  const objective = G.objective;
  G.objective = function () {
    const s = active(this);
    return s ? route(this, s[0], s[1], s[2]) || objective.call(this) : objective.call(this);
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const s = active(this);
    return s
      ? {
          title: definitions.find(d => d[0] === this.flags.trackedAdventure)?.[1] || 'The Hallowmere',
          hint: () => s[3],
          adventure: true
        }
      : areaQuest.call(this);
  };

  // ------------------------------------------------------------------ conversations
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint, disabled = false) => d.options.unshift({ label, action, hint, disabled, group: 'task' }),
      begin = (flag, quest, title, text) => {
        complete(g, flag, title, text, 15);
        g.trackAdventure(quest);
      };
    // ---- word of the road reaches Riverford --------------------------------------
    if (id === 'branna' && C.hallowmereOpen(f) && !f.hm_started)
      add('Is there news from the east road?', () => {
        openRoad(g, true);
        return 'A reed-cutter came through the Borderlands with a cart of thatch and no wish to go home. She says the mere beyond the east gate is rising and the waystations are going under. There is a camp in the old ring-fort, Cairnwatch. Its reeve is Halla Durn. If you go, go armed. She says the founders walk.';
      });

    // ---- Reeve Halla: the main thread's first and last word ------------------------
    if (id === 'hm_reeve') {
      if (!reply && f.hm_reported)
        d.text =
          f.hm_ending === 'raise'
            ? 'The bell hangs by the mere gate. People stop and read it. Some of them came from Bellhollow to do it. I did not expect to be keeping a shrine.'
            : f.hm_ending === 'break'
              ? 'The water went down a hand the first night. The camp slept. I know what it cost, because Cadoc told me, and then he went on changing a dressing.'
              : 'Two keys. I asked Cadoc who holds yours if you do not come back. He said that was the right question and he had no answer yet.';
      if (!f.hm_started)
        add('What is taking the east road?', () => {
          begin(
            'hm_started',
            'hm_road',
            'Water on the east road',
            'Read the founders’ flood marks on the milestone at the Low Waystation, east of Cairnwatch, and tell Reeve Halla what they show.'
          );
          return 'The mere. It has come up the bank a hand a week since the bell at Bellhollow changed its note. The Low Waystation has water on its floor. There is a milestone by its lamp where the founders cut their flood marks. Read it, and tell me how long I have before I must move forty people.';
        });
      if (f.hm_milestone && !f.hm_road_done)
        add('The mere stands above every mark the founders cut. A bell is ringing under it.', () => {
          g.flag(H.doorFlag);
          complete(
            g,
            'hm_road_done',
            'The causeway key',
            'The mere is higher than in any year the founders recorded, and a bell sounds beneath it at vespers. Reeve Halla has unlocked the causeway gate. Brother Cadoc knows the abbey.',
            60
          );
          // She sends the cleric to Cadoc: the journal follows.
          g.trackAdventure('hm_pattern');
          return 'Then it is not rain. Cadoc said as much, and I told him to mind his patients. Here is the causeway key. Speak to him before you cross. He knows that house, and he has been waiting for somebody to ask.';
        });
      if (f.hm_ending && !f.hm_reported)
        add(
          {
            raise: 'The witness bell is coming up to the camp. The water will fall.',
            break: 'I broke the witness bell. The water has stopped rising.',
            seal: 'The pit is locked, and the bell is still in it. The water will fall.'
          }[f.hm_ending],
          () => {
            complete(
              g,
              'hm_reported',
              'Cairnwatch stays',
              f.hm_ending === 'raise'
                ? 'The camp keeps its ground, and keeps the witness bell beside its gate for anyone to read.'
                : f.hm_ending === 'break'
                  ? 'The camp keeps its ground. The founders have a cairn. The bell is gone.'
                  : 'The camp keeps its ground. The pit gate has two keys, and the camp can see one of them.',
              50
            );
            return f.hm_ending === 'raise'
              ? 'Then I do not move forty people. Put it by the mere gate, where it can be seen from the road. If it says what Cadoc says it does, Bellhollow should come and read it for themselves.'
              : f.hm_ending === 'break'
                ? 'Then I do not move forty people, and I will not pretend I am sorry how. Cadoc will want stones for a cairn. He will have them.'
                : 'Then I do not move forty people. A locked gate needs somebody to check the lock. That will be the watch’s work now, and I will see that it is done.';
          }
        );
    }

    // ---- Brother Cadoc: healer, and the second and third steps --------------------
    if (id === 'hm_cadoc') {
      if (!reply && f.hm_resolved)
        d.text =
          f.hm_ending === 'raise'
            ? 'I read the waist of it every morning. A question, in my own brothers’ casting. I had begun to think I had remembered it kinder than it was.'
            : f.hm_ending === 'break'
              ? 'I heard it go. I was skimming broth. I knew the note it would make breaking, because I knew the metal. They are at rest. I will not say more than that about it.'
              : 'The abbot shut a gate to keep a wrong thing in, and drowned us doing it. You shut one and nobody drowned. I keep turning that over.';
      add('Will you see to my wounds?', () => {
        g.player.hp = g.maxHP();
        g.player.faith = g.maxFaith();
        g.sound('heal');
        g.emit('changed');
        return 'Sit. Hold this. It will sting and then it will not. There. I learned on burns, so anything that is not a burn seems easy to me.';
      });
      if (f.hm_road_done && !f.hm_pattern_started)
        add('What did the founders keep in the abbey?', () => {
          begin(
            'hm_pattern_started',
            'hm_pattern',
            'The founders’ pattern',
            'The founders kept a pattern book with every bell’s inscription as it was ordered. It is in the pattern loft of the abbey, and the Sluice Warden keeps the loft.'
          );
          return 'For every bell we cast, two things. The pattern book, with the inscription as the buyer ordered it. And a witness bell, poured from the same metal on the same day, hung in the pit and never rung. Bellhollow’s bell was ours. If its words were changed after it left us, the book will show what was ordered. It is in the pattern loft, above the cloister. Brother Ansel kept the lower sluice and the loft key. He will still be keeping them.';
        });
      if (f.hm_pattern_found && !f.hm_pattern_done)
        add('The pattern reads: “Do you consent?”', () => {
          complete(
            g,
            'hm_pattern_done',
            'Cast as a question',
            'The Bellhollow bell was ordered and cast with a question: “Do you consent?” It was recut after it left the foundry. The witness bell answered the altered bell at vespers, and held the founders where they stood.',
            80
          );
          g.trackAdventure('hm_bell');
          return 'A question. We cast it as a question. I poured that bell. I skimmed the dross myself. When word came that it had been recut, the abbot said the witness would tell us whether it mattered. It told us at vespers. Brothers stopped where they stood, in the middle of the office. He could still move one arm. He sent me out with the cart, and then he went to the sluice. Go down to the pit. He is there. I do not know what he will ask of you.';
        });
    }

    // ---- The witness bell: three decisions --------------------------------------
    if (id === 'hm_bell') {
      d.options = d.options.filter(o => o.group !== 'conversation');
      d.text =
        reply ||
        'The abbot is down. The bell above the water has no clapper and has never been struck, and it is still sounding the note Bellhollow’s bell was recut to ring. Cast into its waist, where no chisel has touched it: “Do you consent?”';
      if (!f.hm_ending && f.hm_boss_abbot_dead) {
        add(
          'Lock the pit and leave the bell where it was cast.',
          () => {
            g.emit('screen', { id: 'close' });
            g.resolveHallowmere('seal');
            return null;
          },
          f.hm_pattern_done
            ? 'Two keys, yours and Cadoc’s. Nobody uses the bell and nobody loses it.'
            : 'Cadoc must have heard the pattern’s words first: he holds the second key.',
          !f.hm_pattern_done
        );
        add(
          'Break it.',
          () => {
            g.emit('screen', { id: 'close' });
            g.resolveHallowmere('break');
            return null;
          },
          'The water stills at once and the founders are released. The last voice of the true casting is lost.'
        );
        add(
          'Have it raised and carried to Cairnwatch.',
          () => {
            g.emit('screen', { id: 'close' });
            g.resolveHallowmere('raise');
            return null;
          },
          'A witness anyone can read. The founders rest, and the mere falls slowly.'
        );
      }
    }

    // ---- Bram Tolland: the shop, and the serjeant's count -------------------------
    if (id === 'hm_sutler') {
      if (!reply && f.hm_side_count_choice === 'spare')
        d.text = 'The south cart ran without us. My wife has not spoken to me since, and she is right, and the oil is all in the camp’s lamps. What do you need?';
      add('Show me what you have.', () => {
        g.emit('screen', { id: 'shop' });
        return null;
      });
      if (f.hm_ledger_found && !f.hm_side_count_done) {
        add('Stop selling to them today, and the serjeant does not hear it from me.', () => {
          g.flag('hm_side_count_choice', 'spare');
          complete(
            g,
            'hm_side_count_done',
            'The count comes right',
            'Bram Tolland sold the camp’s oil and salt to the pickers to buy his family places on the south cart. He has stopped. The serjeant has not been told.',
            70,
            'hm_bram_ring'
          );
          return 'Three places on the cart. That is all it was for. Not that it makes the oil come back. It stops today. Take this. I have nothing else that is mine to give, and she would say it was owed.';
        });
        add('The pickers’ tally has your mark in it, eleven times. The serjeant will hear this.', () => {
          g.flag('hm_side_count_choice', 'report');
          complete(
            g,
            'hm_side_count_done',
            'The count is answered',
            'Bram Tolland sold the camp’s oil and salt to the pickers. Serjeant Brask has the tally book and the keys to the stores. Bram and his family have left on foot.',
            70,
            'hm_camp_buckler'
          );
          g.syncHallowmere();
          g.emit('screen', { id: 'close' });
          return null;
        });
      }
    }

    // ---- Serjeant Odo Brask --------------------------------------------------------
    if (id === 'hm_serjeant') {
      if (!reply && f.hm_side_count_done)
        d.text =
          f.hm_side_count_choice === 'report'
            ? 'I have the stores now. I weigh worse than he did and I am slower. Nobody has complained to my face. Do you need anything issued?'
            : 'The count came right this week. Nobody has told me why. I notice when a thing stops as much as when it starts.';
      if (f.hm_side_count_choice === 'report')
        add('Open the camp stores.', () => {
          g.emit('screen', { id: 'shop' });
          return null;
        });
      if (!f.hm_side_count_started)
        add('Is the watch short of anything?', () => {
          begin(
            'hm_side_count_started',
            'hm_side_count',
            'The serjeant’s count',
            'The camp’s lamp oil and salt run short every week. The pickers who strip the drowned waystations camp to the south-west; they keep a tally book.'
          );
          return 'Lamp oil and salt. Every week the count is short by about the same, and Bram’s scales are honest. I have watched him weigh. The pickers south-west of here burn lamps all night, and they do not press their own oil. They keep a tally of everything. Men like that always do. Find it.';
        });
    }

    // ---- Wren Aske ---------------------------------------------------------------
    if (id === 'hm_wren') {
      if (!reply && f.hm_side_brother_done)
        d.text =
          f.hm_side_brother_choice === 'truth'
            ? 'I ring it at vespers. He stops, out in the reeds, and stands until I am done. Then he goes on. I do not know if that is rest. It is more than he had.'
            : 'Drowned in the flood, with the others. I thought I would feel it finish. I tie one bundle now. Some days I still reach for the second.';
      if (!f.hm_side_brother_started)
        add('Who did you cut reed with?', () => {
          begin(
            'hm_side_brother_started',
            'hm_side_brother',
            'The reed-cutter’s brother',
            'Wren’s brother Tam was a novice of the Founders. He carried the vespers handbell. She has seen something bright in the Reedbeds, north-west of Cairnwatch.'
          );
          return 'Tam. He was the novice who rang the brothers in to vespers. There is something bright in the Reedbeds, where we used to cut, and the drowned there go round it. I cannot get near. If it is his bell, I want to know what state he left it in. He was careful with knots.';
        });
      if (f.hm_handbell_found && !f.hm_side_brother_done) {
        add('He drowned in the flood with the others. I buried his bell on dry ground.', () => {
          g.flag('hm_side_brother_choice', 'mercy');
          complete(
            g,
            'hm_side_brother_done',
            'A cairn in the reeds',
            'Wren was told that her brother drowned in the flood. His handbell is buried under a cairn at the edge of the Reedbeds.',
            60
          );
          g.player.gold += 60;
          g.syncHallowmere();
          return 'Then it was quick. He hated cold water. Thank you for the cairn. Take this for the digging, and do not argue. I have been saving it for news, and that was news.';
        });
        add('He tied the clapper still himself. He is one of those who walk the shallows.', () => {
          g.flag('hm_side_brother_choice', 'truth');
          complete(
            g,
            'hm_side_brother_done',
            'A bell at vespers',
            'Wren was told that her brother walks the shallows, and that he tied his own bell silent. She has hung it on a pole in the Reedbeds and rings it at vespers.',
            60,
            'hm_founders_cord'
          );
          g.syncHallowmere();
          return 'His knot. From the inside, so he must have done it while he could still use his hands. He did not want to call anybody in. That is Tam. Give it to me. I will untie it. He should hear vespers rung properly by someone who is asking.';
        });
      }
    }

    // ---- Edda Roan -------------------------------------------------------------
    if (id === 'hm_edda') {
      if (!reply && f.hm_side_lamps_done)
        d.text =
          f.hm_side_lamps_choice === 'lit'
            ? 'A cart came in by the High Waystation last night because it could see where the road was. The watch stood to twice. I count that as a fair trade. Ask me again in a month.'
            : 'Shuttered, all three. The camp has been quiet. Two travellers went into the mere at the low bend. We found their cart. I knew that would be the price, and I chose it with you.';
      if (!f.hm_side_lamps_started)
        add('Why are the road lamps cold?', () => {
          begin(
            'hm_side_lamps_started',
            'hm_side_lamps',
            'Lamps on the causeway',
            'Edda shuttered the three waystation lamps because the drowned came towards the light. Without them, travellers lose the road at night. Relight all three, then decide with her.'
          );
          return 'Because the drowned walk towards a light. I watched four of them come up the causeway to the low lamp, slowly, like men coming in to supper. So I tied the shutters. Since then two carts have missed the road in the dark. I do not know which is worse. Light them again, all three, and see what comes. Then we will decide together.';
        });
      if (lampsLit(f) >= 3 && !f.hm_side_lamps_done) {
        add('Shutter them. The camp is forty people; the road can be walked by day.', () => {
          g.flag('hm_side_lamps_choice', 'dark');
          complete(
            g,
            'hm_side_lamps_done',
            'The lamps are shuttered',
            'The three waystation lamps are dark again, by Edda’s choice and yours. The drowned do not come towards the camp. The road cannot be followed at night.',
            60
          );
          g.player.gold += 80;
          g.syncHallowmere();
          return 'Then I will tie them down again, and put a board at the west gate: no travel after dusk. Some will not read it. Here. The reeve gave me this for oil. There will be less oil to buy.';
        });
        add('Keep them lit. A road nobody can follow is not a road.', () => {
          g.flag('hm_side_lamps_choice', 'lit');
          complete(
            g,
            'hm_side_lamps_done',
            'The lamps stay lit',
            'The three waystation lamps burn again. Travellers can follow the east road at night. The watch at Cairnwatch stands to more often.',
            60,
            'hm_lamp_ring'
          );
          g.syncHallowmere();
          return 'Then I trim them every third day and Odo curses me every night. Good. Take the old ring from the low lamp. I have hung a new one. It has had nineteen winters of my hand on it and I would like it to go on being useful.';
        });
      }
    }

    // ---- Bellhollow hears what its bell was cast to say ---------------------------
    if (id === 'tomas' && f.hm_pattern_done && !f.hm_told_tomas)
      add('The founders cast your bell with a question on it: “Do you consent?”', () => {
        complete(
          g,
          'hm_told_tomas',
          'What the bell was cast to say',
          'Tomas has been told what the founders’ pattern book records: the Bellhollow bell was cast asking “Do you consent?”',
          25
        );
        return f.hm_ending === 'break'
          ? 'Then it was made honest and I helped to make it lie. And the witness is broken? I understand why. I would have liked to hear the true note once. That is a small thing to want, and I know it.'
          : f.hm_ending === 'raise'
            ? 'Cast as a question. And the witness bell hangs where it can be read? Then I am going to walk there and read it, and I am going to take the rope-book with me and write down the day.'
            : 'Cast as a question. My mother would have known it by the sound. She said a bell tells you what it was asked to say if you listen to it and not to the ringer. I rang it for years and listened to the prior.';
      });
    if (id === 'hester' && f.hm_pattern_done && !f.hm_told_hester)
      add('The pattern book says your bell was recut after it left the foundry.', () => {
        complete(
          g,
          'hm_told_hester',
          'The older inscription',
          'Hester has been told that the founders’ own record confirms what she read in the fragment: the bell was recut at Bellhollow, across the founders’ inscription.',
          25
        );
        return 'So it was written down the day it happened, by the people who made it, and it sat under water while I argued from a fragment. I want a copy of that page on the storehouse door. Not for the prior. For the next time somebody tells us a thing was always so.';
      });
    return d;
  };
})();
