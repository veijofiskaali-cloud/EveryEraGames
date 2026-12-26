'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const person = (name, role, frame, intro) => ({
    name,
    role,
    art: { atlas: 'people', frame },
    color: '#84765e',
    face: '#c1a28a',
    hair: '#57473c',
    intro
  });
  Object.assign(C.NPCS, {
    ub_gatekeeper: person(
      'Gatekeeper Eren',
      'The returned city · eastern road',
      7,
      'Your map says Bellhollow. The court records say no village has ever stood there. I will let you through to make your case.'
    ),
    ub_survivor: person(
      'Mira Voss',
      'Caravan survivor · Grey Borderlands',
      0,
      'The horses were cut loose. The guards wore the city badge. I saw what they carried, but the merchant calls me a liar.'
    ),
    ub_keeper: person(
      'Alder',
      'Keeper of the Blackwood',
      6,
      'The old paths are waking. If you go beneath the grove, read what the roots have kept before you take anything away.'
    ),
    ub_captain: person(
      'Captain Varda',
      'Warden of Stoneback Pass',
      4,
      'I have men on both sides of the pass. The fort is occupied and I will not send another patrol in blind.'
    ),
    ub_city_witness: person(
      'Ilyan Marr',
      'A city witness and mapmaker',
      3,
      'The streets returned where people already lived. My maps show both boundaries. The court listens only to the older one.'
    ),
    ub_marsh_guide: person(
      'Tavi Sedge',
      'A guide through Saltfen',
      2,
      'Take the raised stones. My neighbours are below the waterline and the city calls that land empty.'
    ),
    ub_sailor: person(
      'Old Doran',
      'Sailor of the ash coast',
      1,
      'I was a boy when we found the wreck. Its captain carried the order that ended the siege. Nobody has read it in years.'
    ),
    ub_magistrate: person(
      'Magistrate Alwen',
      'The last judge of the unburied city',
      5,
      'I counted the dead when your ancestors would not. I promised them their homes again. Your village now stands where those homes were.'
    )
  });
  Object.assign(C.ITEMS, {
    ub_witness_seal: {
      name: 'Seal of Two Boundaries',
      slot: 'amulet',
      tier: 'relic',
      health: 18,
      faith: 16,
      guardBonus: 0.04,
      desc: 'A record signed for both the living village and the returned city.'
    },
    ub_broken_seal: {
      name: 'Split Court Seal',
      slot: 'amulet',
      tier: 'relic',
      health: 10,
      faith: 22,
      desc: 'The court’s seal cracked when Alwen fell. It records no agreement, only a verdict taken by force.'
    },
    ub_road_mace: {
      name: 'Warden of the Long Road',
      slot: 'weapon',
      tier: 'relic',
      damage: 27,
      speed: 0.58,
      range: 1.55,
      stagger: 0.16,
      desc: 'A road mace recovered when the pass was reopened.'
    },
    ub_fen_ring: {
      name: 'Saltfen Guide’s Ring',
      slot: 'ring',
      tier: 'relic',
      health: 12,
      faith: 12,
      mendBonus: 4,
      desc: 'A guide’s ring given for keeping a family’s name in the record.'
    }
  });
  function complete(g, key, title, body, xp = 30, item) {
    if (g.flags[key]) return false;
    g.flag(key);
    g.addNote(title, body);
    g.reward(title, body, xp);
    if (item) g.acquire(item);
    g.emit('save');
    return true;
  }
  function anchor(g, base, minimum = 1.4) {
    const occupied = [...g.objects, ...g.npcs, ...g.enemies.filter(e => e.hp > 0)];
    for (let r = 0; r <= 12; r++)
      for (let i = 0; i < (r ? 16 : 1); i++) {
        const a = (i * Math.PI) / 8,
          p = {
            x: Math.floor(base.x + Math.cos(a) * r) + 0.5,
            y: Math.floor(base.y + Math.sin(a) * r) + 0.5
          };
        if (C.canStand(g.map, p.x, p.y) && occupied.every(o => dist(o, p) >= minimum)) {
          const path = C.route(g.map, g.map.spawn, p);
          if (path.length || dist(p, g.map.spawn) < 2) return p;
        }
      }
    return null;
  }
  function placeNpc(g, id, who, base) {
    if (g.npcs.some(n => n.id === id)) return;
    const p = anchor(g, base);
    if (p) g.npcs.push({ id, type: 'npc', npc: who, ...p, face: 1, step: 0 });
  }
  function placeObject(g, id, label, base, flag, text) {
    if (g.objects.some(o => o.id === id)) return;
    const p = anchor(g, base);
    if (p)
      g.objects.push({
        id,
        type: 'lore',
        ...p,
        label,
        ubStory: 'evidence',
        ubFlag: flag,
        ubText: text
      });
  }
  const areaPoints = {
    ub_border: [
      ['ub-survivor', 'ub_survivor', 22, 22],
      [
        'ub-border-record',
        'The caravan’s broken lock',
        86,
        72,
        'ub_caravan_lock',
        'The lock was opened with a city watch key. A strip of court cloth remains in the hinge.'
      ]
    ],
    ub_forest: [
      ['ub-keeper', 'ub_keeper', 22, 22],
      [
        'ub-forest-stone',
        'A boundary stone in the roots',
        86,
        72,
        'ub_forest_stone',
        'Two boundary marks were cut here: the city boundary and the later village boundary. Both have been maintained.'
      ]
    ],
    ub_pass: [
      ['ub-captain', 'ub_captain', 22, 22],
      [
        'ub-pass-roster',
        'The watch relief roster',
        86,
        72,
        'ub_pass_roster',
        'The fort was to keep the road open for both settlements. The last patrol never received relief.'
      ]
    ],
    ub_city: [
      ['ub-gatekeeper', 'ub_gatekeeper', 22, 22],
      ['ub-city-witness', 'ub_city_witness', 86, 72],
      [
        'ub-city-map',
        'Two maps of the same street',
        22,
        72,
        'ub_city_map',
        'The city map shows homes where the village map shows a road. Neither map is a forgery.'
      ]
    ],
    ub_marsh: [
      ['ub-marsh-guide', 'ub_marsh_guide', 22, 22],
      [
        'ub-marsh-record',
        'The drowned household record',
        86,
        72,
        'ub_marsh_record',
        'A family kept this land through three floods. Their names are absent from the city ledger.'
      ]
    ],
    ub_coast: [
      ['ub-sailor', 'ub_sailor', 22, 22],
      [
        'ub-coast-marker',
        'A salt-worn harbour marker',
        86,
        72,
        'ub_coast_marker',
        'The evacuation boats were ordered away before everyone had boarded. The captain carried the written order.'
      ]
    ]
  };
  G.syncUnburied = function () {
    const data = areaPoints[this.area] || [];
    for (const [id, who, x, y, flag, text] of data) {
      if (flag) placeObject(this, id, who, { x, y }, flag, text);
      else placeNpc(this, id, who, { x, y });
    }
    if (
      this.area === 'ub_court_depths' &&
      !this.flags.ub_judge_dead &&
      !this.flags.ub_ending &&
      !this.flags.ub_judge_started
    )
      placeNpc(
        this,
        'ub-magistrate',
        'ub_magistrate',
        this.map.rooms?.length
          ? {
              x: this.map.rooms.at(-1).x + this.map.rooms.at(-1).w / 2,
              y: this.map.rooms.at(-1).y + this.map.rooms.at(-1).h / 2
            }
          : this.map.spawn
      );
    if (
      this.area === 'ub_court_depths' &&
      this.flags.ub_judge_started &&
      !this.flags.ub_judge_dead &&
      !this.enemies.some(e => e.type === 'ub_judge' && e.hp > 0)
    ) {
      const origin = this.map.rooms?.length
          ? {
              x: this.map.rooms.at(-1).x + this.map.rooms.at(-1).w / 2,
              y: this.map.rooms.at(-1).y + this.map.rooms.at(-1).h / 2
            }
          : this.map.spawn,
        p = anchor(this, origin, 2);
      if (p) {
        const e = this.makeEnemy({
            id: 'boss-ub-judge',
            type: 'ub_judge',
            behavior: 'corven',
            boss: true,
            ...p
          }),
          count = ['ub_evidence_grove', 'ub_evidence_catacombs', 'ub_evidence_ship'].filter(
            k => this.flags[k]
          ).length;
        e.hp = Math.round(e.hp * (1 - count * 0.08));
        this.enemies.push(e);
      }
    }
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (result) this.syncUnburied();
    return result;
  };
  G.startUnburiedJudge = function () {
    if (this.area !== 'ub_court_depths' || this.flags.ub_judge_dead || this.flags.ub_ending)
      return false;
    this.flag('ub_judge_started');
    this.npcs = this.npcs.filter(n => n.npc !== 'ub_magistrate');
    this.syncUnburied();
    this.emit('screen', { id: 'close' });
    this.emit('save');
    return true;
  };
  G.resolveUnburied = function (choice) {
    if (this.flags.ub_ending) return false;
    const f = this.flags,
      proof = f.ub_evidence_grove && f.ub_evidence_catacombs && f.ub_evidence_ship;
    if (choice !== 'battle' && !proof) return false;
    f.ub_ending = choice;
    f.ub_judge_started = false;
    const descriptions = {
      boundary:
        'The returned city accepts its old walls. Bellhollow and the road settlements keep their land. The dead may receive visitors by agreement.',
      seal: 'The gate that draws the dead back is sealed. Those already present remain, but no more can return. The roads stay open for both communities.',
      battle:
        'Alwen falls. The city gate stands open, but no agreement protects the returned or the villages.'
    };
    complete(
      this,
      'ub_resolved',
      'The road beyond the gate',
      descriptions[choice],
      180,
      choice === 'battle' ? 'ub_broken_seal' : 'ub_witness_seal'
    );
    this.flags.trackedAdventure = null;
    this.emit('text', {
      title: 'The Unburied City',
      text: descriptions[choice] + ' Return to Branna in Riverford.'
    });
    return true;
  };
  const kill = G.kill;
  G.kill = function (e) {
    const alive = !this.worldState().dead.includes(e.id);
    const result = kill.call(this, e);
    if (alive && e.type === 'ub_judge') this.resolveUnburied('battle');
    return result;
  };
  C.extendGame('interact', 'unburied-story', function (next, o) {
    if (!o?.ubStory) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    complete(this, o.ubFlag, o.label, o.ubText, 20);
    this.emit('text', { title: o.label, text: o.ubText });
    return true;
  });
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
        if (o.type === 'exit' && (!o.requires || g.flags[o.requires]))
          q.push({ area: o.to, first: cur.first || o.id });
    }
    return null;
  }
  /**
   * The Unburied City follows Afterbell's first account: once Eda's brother in
   * the House of the Unquiet is resolved, word of the returned dead reaches the
   * roads. Saves that already began the city keep it open.
   */
  C.unburiedOpen = f => !!(f.ub_started || f.ab_portion_done);
  const definitions = [
    [
      'ub_gate',
      'A city on the road',
      'branna',
      g =>
        !g.flags.ub_started
          ? ['village', 'branna', 'npc', 'Ask Branna about the road beyond Riverford.']
          : ['ub_city', 'ub_gatekeeper', 'npc', 'Speak to the gatekeeper at the returned city.'],
      f => f.ub_gate_seen,
      'The city opens its streets.'
    ],
    [
      'ub_caravan',
      'The missing caravan',
      'ub_survivor',
      g =>
        !g.flags.ub_caravan_started
          ? ['ub_border', 'ub_survivor', 'npc', 'Speak with Mira in the Grey Borderlands.']
          : !g.flags.ub_caravan_lock
            ? ['ub_border', 'ub-border-record', 'object', 'Examine the broken caravan lock.']
            : !g.flags.ub_boss_robber_dead
              ? [
                  'ub_bandit_depths',
                  'ub_robber',
                  'enemy',
                  'Follow the stolen medicine into the Broken Caravan and face the Caravan Reaver.'
                ]
              : [
                  'ub_border',
                  'ub_survivor',
                  'npc',
                  'Bring the medicine back to Mira and decide where it goes.'
                ],
      f => f.ub_caravan_done,
      'Mira’s signed account, and the medicine sent where you choose.'
    ],
    [
      'ub_wood',
      'The two boundaries',
      'ub_keeper',
      g =>
        !g.flags.ub_wood_started
          ? ['ub_forest', 'ub_keeper', 'npc', 'Speak with Alder in Blackwood.']
          : !g.flags.ub_forest_stone
            ? ['ub_forest', 'ub-forest-stone', 'object', 'Read the boundary stone.']
            : !g.flags.ub_evidence_grove
              ? [
                  'ub_grove_depths',
                  'ub-evidence-grove',
                  'object',
                  'Find the old boundary record beneath the grove.'
                ]
              : ['ub_forest', 'ub_keeper', 'npc', 'Return the grove record to Alder.'],
      f => f.ub_wood_done,
      'The forest path has a witness.'
    ],
    [
      'ub_pass_quest',
      'Relief for the pass',
      'ub_captain',
      g =>
        !g.flags.ub_pass_started
          ? ['ub_pass', 'ub_captain', 'npc', 'Speak to Captain Varda at Stoneback Pass.']
          : !g.flags.ub_pass_roster
            ? ['ub_pass', 'ub-pass-roster', 'object', 'Find the missing relief roster.']
            : !g.flags.ub_boss_marshal_dead
              ? ['ub_fort_depths', 'ub_marshal', 'enemy', 'Defeat the fort guardian.']
              : ['ub_pass', 'ub_captain', 'npc', 'Return to Captain Varda.'],
      f => f.ub_pass_done,
      'The road mace and the pass patrol.'
    ],
    [
      'ub_marsh_quest',
      'The flooded household',
      'ub_marsh_guide',
      g =>
        !g.flags.ub_marsh_started
          ? ['ub_marsh', 'ub_marsh_guide', 'npc', 'Speak to Tavi in Saltfen.']
          : !g.flags.ub_marsh_record
            ? ['ub_marsh', 'ub-marsh-record', 'object', 'Recover the flooded household record.']
            : ['ub_marsh', 'ub_marsh_guide', 'npc', 'Return the record to Tavi.'],
      f => f.ub_marsh_done,
      'A guide’s ring and the family’s recorded claim.'
    ],
    [
      'ub_coast_quest',
      'The captain’s order',
      'ub_sailor',
      g =>
        !g.flags.ub_coast_started
          ? ['ub_coast', 'ub_sailor', 'npc', 'Speak to Doran at the ash coast.']
          : !g.flags.ub_evidence_ship
            ? [
                'ub_ship_depths',
                'ub-evidence-ship',
                'object',
                'Find the captain’s order inside the wreck.'
              ]
            : ['ub_coast', 'ub_sailor', 'npc', 'Bring the order to Doran.'],
      f => f.ub_coast_done,
      'The evacuation order enters the record.'
    ],
    [
      'ub_history',
      'Both maps',
      'ub_city_witness',
      g =>
        !g.flags.ub_history_started
          ? ['ub_city', 'ub_city_witness', 'npc', 'Speak to Ilyan in the returned city.']
          : !g.flags.ub_city_map
            ? ['ub_city', 'ub-city-map', 'object', 'Compare the two maps in the city.']
            : !g.flags.ub_evidence_catacombs
              ? [
                  'ub_catacombs_depths',
                  'ub-evidence-catacombs',
                  'object',
                  'Read the burial testimony in the catacombs.'
                ]
              : ['ub_city', 'ub_city_witness', 'npc', 'Bring the testimony to Ilyan.'],
      f => f.ub_history_done,
      'The living and the dead gain a hearing.'
    ],
    [
      'ub_hearing',
      'The unburied city',
      'ub_gatekeeper',
      g => {
        const f = g.flags;
        if (!f.ub_gate_seen)
          return ['ub_city', 'ub_gatekeeper', 'npc', 'Speak to the city gatekeeper.'];
        if (!f.ub_evidence_grove)
          return [
            'ub_grove_depths',
            'ub-evidence-grove',
            'object',
            'Find the boundary record beneath the grove.'
          ];
        if (!f.ub_evidence_catacombs)
          return [
            'ub_catacombs_depths',
            'ub-evidence-catacombs',
            'object',
            'Find the catacomb testimony.'
          ];
        if (!f.ub_evidence_ship)
          return [
            'ub_ship_depths',
            'ub-evidence-ship',
            'object',
            'Find the captain’s order in the wreck.'
          ];
        return f.ub_judge_started
          ? ['ub_court_depths', 'ub_judge', 'enemy', 'Face Magistrate Alwen in the court.']
          : [
              'ub_court_depths',
              'ub_magistrate',
              'npc',
              'Present the three records to Magistrate Alwen.'
            ];
      },
      f => f.ub_resolved,
      'Choose the city’s future. The court’s seal goes to whoever settles it.'
    ]
  ];
  G.unburiedQuests = function () {
    return definitions.map(([id, title, giver, step, done, reward]) => {
      const s = step(this),
        f = this.flags,
        complete = done(f),
        started =
          id === 'ub_gate'
            ? f.ub_started
            : id === 'ub_hearing'
              ? f.ub_gate_seen
              : f[id.replace('_quest', '') + '_started'];
      return {
        id,
        title,
        giver: C.NPCS[giver].name,
        giverId: giver,
        area: s[0],
        status: complete
          ? 'complete'
          : !C.unburiedOpen(f)
            ? 'locked'
            : started
              ? 'active'
              : 'available',
        hint: s[3],
        prerequisiteHint:
          'Resolve Eda’s brother in the House of the Unquiet, then ask Branna about the road.',
        reward,
        tracked: f.trackedAdventure === id
      };
    });
  };
  const storyQuests = G.storyQuests;
  G.storyQuests = function () {
    return [...(storyQuests?.call(this) || []), ...this.unburiedQuests()];
  };
  const track = G.trackAdventure;
  G.trackAdventure = function (id) {
    const q = this.unburiedQuests().find(q => q.id === id);
    if (!q) return track.call(this, id);
    if (['locked', 'complete'].includes(q.status)) return false;
    this.flag('trackedAdventure', id);
    this.emit('save');
    return true;
  };
  function active(g) {
    const id = g.flags.trackedAdventure;
    if (!id?.startsWith('ub_')) return null;
    const q = definitions.find(d => d[0] === id);
    if (!q) return null;
    if (q[4](g.flags)) {
      delete g.flags.trackedAdventure;
      return null;
    }
    return q[3](g);
  }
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
          title:
            definitions.find(d => d[0] === this.flags.trackedAdventure)?.[1] || 'The Unburied City',
          hint: () => s[3],
          adventure: true
        }
      : areaQuest.call(this);
  };
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint, disabled = false) =>
        d.options.unshift({ label, action, hint, disabled, group: 'task' }),
      begin = (flag, quest, title, text) => {
        complete(g, flag, title, text, 15);
        g.trackAdventure(quest);
        return text;
      };
    if (id === 'mara' && C.unburiedOpen(f) && !f.ub_started)
      add(
        'Have you heard about the road beyond Riverford?',
        () =>
          'Since the wards were opened, travellers say the same thing. A city gate stands on the eastern road, and the people inside it were buried years ago. Eda’s brother was not the only one the bell kept from rest. Branna is at Riverford. Ask her what the guard claimed, and prepare before travelling.'
      );
    if (id === 'branna' && C.unburiedOpen(f)) {
      if (!f.ub_started)
        add(
          'What happened to the road beyond Riverford?',
          () =>
            begin(
              'ub_started',
              'ub_gate',
              'A city on the road',
              'A city gate has appeared on the eastern route, full of people the bell once held. Its guard says Bellhollow never existed. Speak to the gatekeeper in the returned city.'
            ),
          'Starts The Unburied City.'
        );
      if (f.ub_resolved && !f.ub_reported)
        add('The court has reached its decision.', () => {
          complete(
            g,
            'ub_reported',
            'The roads open',
            f.ub_ending === 'boundary'
              ? 'Both communities keep a road and a voice at the new boundary.'
              : f.ub_ending === 'seal'
                ? 'The road is open, though the gate to the city is closed.'
                : 'The magistrate is dead. The people who remain must decide what comes next.',
            40
          );
          return 'I will bring the first wagon through. The people on both sides will hear what you decided.';
        });
    }
    if (id === 'ub_gatekeeper') {
      d.text =
        reply ||
        (f.st_ending === 'command'
          ? 'I know the authority in your voice. The magistrate will offer you a post. I would rather hear what you intend to do with it.'
          : f.st_ending === 'release'
            ? 'Your healer sent word. She recognised a binding in our walls. The magistrate will hear you if you bring evidence.'
            : f.st_ending === 'sever'
              ? 'You silenced the bell and your villagers survived. The magistrate says we have no such choice. Show me another.'
              : C.NPCS[id].intro);
      add('Why has the city returned now?', () =>
        f.saintDefeated
          ? 'For generations Bellhollow’s bell held our graves shut. When you ended Corven’s ritual, its hold broke, and the gate opened.'
          : 'Your village bell rings a note it was never meant to ring. Each time it sounds, our streets grow more solid. Whatever Corven calls with it, he is calling us too.'
      );
      if (!f.ub_gate_seen)
        add('Both communities live here. I want a hearing.', () => {
          complete(
            g,
            'ub_gate_seen',
            'A hearing for two communities',
            'The grove boundary, catacomb testimony and captain’s order may establish rights for the living and the returned.',
            30
          );
          g.trackAdventure('ub_hearing');
          return 'Three records. The grove kept the boundary, the catacombs kept the testimony, and the captain carried the evacuation order. Bring them to the court.';
        });
    }
    if (id === 'ub_survivor') {
      if (!reply && f.ub_caravan_done)
        d.text =
          f.ub_caravan_choice === 'road'
            ? 'Every crate went to the road families. The city will say I chose my own. I did.'
            : f.ub_caravan_choice === 'share'
              ? 'Half to the road, half through the gate. The watch’s own sick got some of it. I have not decided how I feel about that.'
              : 'My account is signed. The watch must answer for the key.';
      if (!f.ub_caravan_started)
        add('Tell me about the caravan.', () => {
          begin(
            'ub_caravan_started',
            'ub_caravan',
            'The missing caravan',
            'Find the broken lock at the far edge of the Grey Borderlands, then follow the stolen medicine into the Broken Caravan.'
          );
          return 'Medicine and flour for the road families. The watch opened the lock and carried the crates off, then sold them to a man in the old caravan. People call him the Reaver. He wears the guards’ badges like trophies. Find the lock first, so nobody can call me a liar.';
        });
      if (f.ub_caravan_lock && !f.ub_boss_robber_dead && !f.ub_caravan_done)
        add(
          'The lock was opened with a city watch key.',
          () =>
            'I knew it. The crates are with the Reaver now, in the Broken Caravan by the road. Bring them back and we will decide together who needs them most.'
        );
      if (f.ub_caravan_lock && f.ub_boss_robber_dead && !f.ub_caravan_done)
        for (const [label, choice, title, body, say] of [
          [
            'Share the medicine between the road and the city.',
            'share',
            'Medicine for both sides',
            'Mira signs her account and divides the recovered medicine between the road families and the returned city.',
            'Half and half, then. The city stole it, and the city has sick too. Write the key beside my name. Alwen should read it.'
          ],
          [
            'Send all of it to the road families.',
            'road',
            'Medicine for the road',
            'Mira signs her account and sends every recovered crate to the families outside the city wall.',
            'Then it goes where it was meant to go. Write the key beside my name. Let the city explain to Alwen why its sick went without.'
          ]
        ])
          add(label, () => {
            g.flag('ub_caravan_choice', choice);
            complete(g, 'ub_caravan_done', title, body, 70);
            return say;
          });
    }
    if (id === 'ub_keeper') {
      if (!f.ub_wood_started)
        add('What happened to the old boundaries?', () => {
          // Review D-03: the objective goes to the journal; the person answers the question.
          begin(
            'ub_wood_started',
            'ub_wood',
            'The two boundaries',
            'Read the boundary stone and find the old record beneath the grove.'
          );
          return 'Two lines were cut through this wood, and both were kept. Read the boundary stone, then look beneath the grove. The roots have the older record.';
        });
      if (f.ub_forest_stone && f.ub_evidence_grove && !f.ub_wood_done)
        add('Both settlements maintained this boundary.', () => {
          complete(
            g,
            'ub_wood_done',
            'The forest bears witness',
            'Alder agrees that both boundaries are real. The old grove record can be shown to the court.',
            60
          );
          return 'The roots crossed both marks. Put both on the map and the court will have to explain the difference.';
        });
    }
    if (id === 'ub_captain') {
      if (!f.ub_pass_started)
        add('What holds the pass?', () => {
          begin(
            'ub_pass_started',
            'ub_pass_quest',
            'Relief for the pass',
            'Find the relief roster and clear the occupied fort.'
          );
          return 'The fort’s old marshal. His relief never came, so he never left. He still turns back anyone on the road, living or returned. Find the roster that says who should have relieved him, then go up.';
        });
      if (f.ub_pass_roster && f.ub_boss_marshal_dead && !f.ub_pass_done)
        add('The fort is clear. Here is the relief roster.', () => {
          complete(
            g,
            'ub_pass_done',
            'The pass has a watch',
            'Varda posts patrols at both ends of the pass.',
            65,
            'ub_road_mace'
          );
          return 'I can send a patrol through. They will carry food in both directions.';
        });
    }
    if (id === 'ub_marsh_guide') {
      if (!f.ub_marsh_started)
        add('Who lived beneath the waterline?', () => {
          // Review D-03: the objective goes to the journal; the person answers the question.
          begin(
            'ub_marsh_started',
            'ub_marsh_quest',
            'The flooded household',
            'Recover the household record in the far fen.'
          );
          return 'A household that held this land through three floods. The city ledger never wrote them down. Their own record is in the far fen. Bring it back.';
        });
      if (f.ub_marsh_record && !f.ub_marsh_done)
        add('Your neighbours are named in this record.', () => {
          complete(
            g,
            'ub_marsh_done',
            'The household is counted',
            'Tavi keeps a copy of the record for the families in Saltfen.',
            55,
            'ub_fen_ring'
          );
          return 'I know those names. Put the children on the copy too. I will take it to their families.';
        });
      if (!f.ub_blood_consent)
        add('Would you willingly give a drop of blood to find a lost person?', () => {
          complete(
            g,
            'ub_blood_consent',
            'A freely given sample',
            'Tavi agrees to a measured sample for tracking. The guide may stop at any time.',
            0
          );
          return 'For finding them, yes. Ask me again before using it for anything else.';
        });
    }
    if (id === 'ub_sailor') {
      if (!f.ub_coast_started)
        add('Tell me about the wreck.', () => {
          // Review D-03: the objective goes to the journal; the person answers the question.
          begin(
            'ub_coast_started',
            'ub_coast_quest',
            'The captain’s order',
            'Search the wreck for the captain’s written evacuation order.'
          );
          return 'She went down with the order aboard. The captain kept it in writing. Search the wreck and bring it up.';
        });
      if (f.ub_evidence_ship && !f.ub_coast_done)
        add('I found the captain’s order.', () => {
          complete(
            g,
            'ub_coast_done',
            'The order survives',
            'Doran confirms the order forced the evacuation before every household could board.',
            60
          );
          return 'He was told to sail. That does not mean the people left on the quay agreed to stay.';
        });
    }
    if (id === 'ub_city_witness') {
      if (!f.ub_history_started)
        add('Why are there two maps?', () => {
          // Review D-03: the objective goes to the journal; the person answers the question.
          begin(
            'ub_history_started',
            'ub_history',
            'Both maps',
            'Compare the maps in the city and read the testimony in its catacombs.'
          );
          return 'One shows the city’s homes. The other shows your road. Compare them here, then read the testimony in the catacombs.';
        });
      if (f.ub_city_map && f.ub_evidence_catacombs && !f.ub_history_done)
        add('The testimony names the people on both maps.', () => {
          complete(
            g,
            'ub_history_done',
            'Both maps are true',
            'Ilyan marks the existing village beside the city’s old homes.',
            60
          );
          return 'I will leave the old line visible. A new line beside it is evidence too.';
        });
      if (!f.ub_shadow_testimony)
        add('May I listen to the shadow of your testimony?', () => {
          complete(
            g,
            'ub_shadow_testimony',
            'A witness agrees',
            'Ilyan gives permission for the shadow of his account to be heard.',
            0
          );
          return 'You may listen to my words. The testimony belongs to the people who gave it.';
        });
    }
    if (id === 'ub_magistrate') {
      const proof = f.ub_evidence_grove && f.ub_evidence_catacombs && f.ub_evidence_ship;
      if (!reply)
        d.text = [
          'The grove claims the boundary. The catacombs name our dead. The captain carried the evacuation order that sent us beyond the wall, and no one came back for us. Tell me where you intend to put my people.',
          f.ub_side_log_choice === 'first'
            ? 'Doran sent me the captain’s own log. Forty empty berths. He could have waited an hour.'
            : '',
          f.ub_side_vows_choice === 'second'
            ? 'Perrin sent me the old civic vow. I had forgotten we suspended it.'
            : '',
          f.ub_watch_raised ? 'Mira’s account is on my desk. I have not moved it.' : ''
        ]
          .filter(Boolean)
          .join(' ');
      if (f.ub_caravan_done && !f.ub_watch_raised)
        add('Your watch robbed Mira’s caravan. Her account names the key.', () => {
          complete(
            g,
            'ub_watch_raised',
            'The watch answers',
            'Alwen accepts Mira’s account into the court record. The city watch stole medicine from the road families.',
            25
          );
          return 'Then my watch stole from people who were already dying. I counted every one of our dead and never counted what we took to keep them. It goes in the record. I will not ask the court to forget it.';
        });
      add('Take up your weapon. This court ends here.', () => {
        g.startUnburiedJudge();
        return null;
      });
      add(
        'Seal the city gate and protect the living settlements.',
        () => {
          g.emit('screen', { id: 'close' });
          if (!g.resolveUnburied('seal'))
            return 'Bring me the grove record, catacomb testimony and captain’s order.';
          return null;
        },
        proof
          ? 'The return gate closes. Those already present remain, but no more can return.'
          : 'Find the grove record, the catacomb testimony and the captain’s order.',
        !proof
      );
      add(
        'Let the city return within its old walls. Both communities keep a road.',
        () => {
          g.emit('screen', { id: 'close' });
          if (!g.resolveUnburied('boundary'))
            return 'Bring the three records before asking for a settlement.';
          return null;
        },
        proof
          ? 'Both communities receive a recognised boundary.'
          : 'Find the grove record, the catacomb testimony and the captain’s order.',
        !proof
      );
    }
    return d;
  };
})();
