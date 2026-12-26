'use strict';
// Boss sounds (v0.22): every guardian has a sound identity of its own.
//
// Five cues per boss, each a recorded sound-library id `boss_<type>_<cue>`:
//   intro  the roar or call when it first turns on the cleric
//   tell   a voice over the attack's own warning, when an attack winds up
//   hurt   when struck (at most once per C.BOSS_SOUND_TUNING.hurtGap seconds)
//   phase  the phase change (it carries the old phase bell as a layer)
//   death  in falling
// The takes are CC0 creature, human and spell recordings from OpenGameArt (see
// audio/CREDITS.txt). A take shared by two bosses is played at each one's own pitch
// (`rate`), some through a low-pass, and each cue stacks existing pack sounds
// (bells, chains, stone, wood, water, embers, choirs) as delayed layers.
//
// Resolution: the boss's type, then its behaviour's type (a guardian borrowing the
// warden's moves borrows nothing else unless it has no table of its own), then the
// generic voice (C.BOSS_CUE_FALLBACK). Every cue also has a generated neighbour
// (audio.js, synthKind) while its files have not loaded.
(() => {
  const C = Cleric,
    G = C.Game.prototype;

  C.BOSS_SOUND_TUNING = {
    /** Seconds between two hurt voices of one boss. */
    hurtGap: 1.4,
    /** Seconds between two attack tells of one boss. */
    tellGap: 3.2
  };
  C.BOSS_CUES = ['intro', 'tell', 'hurt', 'phase', 'death'];
  /** What plays for a boss with no table of its own. */
  C.BOSS_CUE_FALLBACK = {
    intro: 'vocal_boss',
    tell: 'warning',
    hurt: 'hurt',
    phase: 'bell',
    death: 'bossdeath'
  };
  /** The generated sound each cue is levelled against, and borrows until it loads. */
  const LIKE = { intro: 'bossdeath', tell: 'warning', hurt: 'hurt', phase: 'bell', death: 'bossdeath' };
  /** Loudness of each cue relative to that generated sound, and its bus gain. */
  const LEVEL = { intro: 1, tell: 0.8, hurt: 0.75, phase: 0.9, death: 1 };
  const GAIN = { intro: 0.42, tell: 0.3, hurt: 0.3, phase: 0.36, death: 0.46 };
  /** Longest each cue plays before it fades (seconds). */
  const MAX = { intro: 3.2, tell: 1.6, hurt: 0.9, phase: 2.8, death: 3.6 };

  // Each cue: [files, layers?, { rate, lowpass }?]. A layer is [library id, delay,
  // strength]. A boss's `rate` and `lowpass` apply to all its cues unless a cue
  // sets its own.
  const k = n => 'boss_' + n;
  C.BOSS_SOUNDS = {
    // ---- The first campaign ------------------------------------------------------
    // The Grave Warden: a bone keeper, troll-deep, with the great bell behind it.
    warden: {
      rate: 0.85,
      intro: [[k('troll_01'), k('troll_04')], [['bell_great', 0.25, 0.7]]],
      tell: [[k('grunt_07')], [['chain', 0.05, 0.5]]],
      hurt: [[k('hurt_05'), k('hurt_03')]],
      phase: [[k('roar_06'), k('roar_03')], [['bell', 0, 0.8]]],
      death: [[k('beast_die_01')], [['stone', 0.1, 0.8], ['bell_funeral', 0.5, 0.7]]]
    },
    // The Rootbound Matron: a low growl through creaking roots.
    matron: {
      rate: 0.9,
      intro: [[k('growl_02')], [['roots', 0.1, 0.9], ['impact_wood', 0.3, 0.6]]],
      tell: [[k('moan_05')], [['roots', 0, 0.6]], { rate: 0.95 }],
      hurt: [[k('mouth_03'), k('mouth_04')]],
      phase: [[k('growl_03')], [['roots', 0, 1], ['bell', 0.2, 0.6]]],
      death: [[k('die_04')], [['impact_wood', 0, 0.9], ['nature', 0.3, 0.7]]]
    },
    // The Red Miller: grunts over chain and gearing.
    miller: {
      rate: 0.8,
      intro: [[k('ogre_03'), k('ogre_04')], [['chain', 0.1, 0.8], ['gear', 0.25, 0.7]]],
      tell: [[k('grunt_04'), k('ogre_01')], [['chain', 0, 0.6]]],
      hurt: [[k('ogre_05'), k('ogre_02')]],
      phase: [[k('roar_04')], [['gear', 0, 0.9], ['bell', 0.15, 0.6]]],
      death: [[k('die_05')], [['chain', 0, 0.9], ['gear', 0.3, 0.6]]]
    },
    // Prior Corven Hale: a man's voice, and the dark choir he prays to.
    corven: {
      rate: 0.9,
      intro: [[k('human_03')], [['choir_dark', 0.15, 0.8]]],
      tell: [[k('human_07')], [], { rate: 0.92 }],
      hurt: [[k('human_04'), k('human_01')]],
      phase: [[k('laugh_01')], [['choir_dark', 0, 0.9], ['bell', 0.3, 0.7]]],
      death: [[k('human_06')], [['bell_funeral', 0.3, 0.8], ['choir_dark', 0.5, 0.6]]]
    },
    // The Hollow Saint: a demon's call under the great bell, the last guardian.
    saint: {
      rate: 0.78,
      intro: [[k('demon_01')], [['choir_dark', 0, 0.9], ['bell_great', 0.4, 0.9]]],
      tell: [[k('spirit_01')], [['bell', 0.05, 0.4]]],
      hurt: [[k('moan_05')], [], { rate: 0.9 }],
      phase: [[k('scream_02')], [['bell_great', 0, 1], ['choir_dark', 0.2, 0.7]]],
      death: [[k('demon_02')], [['bell_peal', 0.6, 0.8], ['choir_light', 1, 0.7]]]
    },
    // The Candle Eater: snarls through a guttering flame.
    candle: {
      rate: 0.95,
      intro: [[k('snarl_01')], [['ember', 0, 0.9], [k('fire_01_layer'), 0.1, 0.7]]],
      tell: [[k('fire_02'), k('mouth_01')], [['ember', 0, 0.6]]],
      hurt: [[k('mouth_02')]],
      phase: [[k('snarl_02')], [['ember', 0, 0.8], ['bell', 0.2, 0.6]]],
      death: [[k('die_02')], [['gutter', 0.1, 1], [k('fire_01_layer'), 0, 0.7]]]
    },
    // The Drowned Bellkeeper: a moan under water.
    drowned: {
      rate: 0.85,
      lowpass: 1600,
      intro: [[k('moan_02')], [['water', 0.1, 0.8], [k('burble_layer'), 0.35, 0.7]]],
      tell: [[k('burble_02')], [['water', 0, 0.5]]],
      hurt: [[k('slime_01'), k('slime_04')]],
      phase: [[k('moan_03')], [['bell_great', 0, 0.8], ['water', 0.2, 0.6]]],
      death: [[k('moan_04')], [['water', 0, 0.9], ['bell_funeral', 0.6, 0.7]]]
    },
    // The Stonebound Warden: a long rumble and stone on stone.
    quarry: {
      rate: 0.9,
      intro: [[k('sandworm_01')], [['stone', 0.1, 1]]],
      tell: [[k('stomp_01')], [['stone', 0, 0.7]]],
      hurt: [[k('grunt_09'), k('grunt_02')]],
      phase: [[k('deep_01')], [['stone', 0, 1], ['bell', 0.2, 0.6]]],
      death: [[k('deep_04')], [['stone', 0, 1], ['bell_funeral', 0.5, 0.6]]]
    },
    // ---- Side dungeons ---------------------------------------------------------------
    // The Ash Cantor: a smaller, higher fire voice.
    ash_cantor: {
      rate: 1.08,
      intro: [[k('mouth_05')], [[k('fire_02_layer'), 0, 0.8], ['ember', 0.2, 0.6]]],
      tell: [[k('attack_01'), k('attack_02')], [['ember', 0, 0.5]]],
      hurt: [[k('mouth_04')]],
      phase: [[k('snarl_03')], [['ember', 0, 0.8], ['bell', 0.2, 0.5]]],
      death: [[k('die_01')], [['gutter', 0.05, 0.9]]]
    },
    // The Flood Reeve: a roar half drowned.
    flood_reeve: {
      rate: 0.95,
      lowpass: 2200,
      intro: [[k('roar_05')], [['water', 0.05, 0.9]]],
      tell: [[k('burble_01'), k('attack_03')], [['water', 0, 0.5]]],
      hurt: [[k('slime_02')]],
      phase: [[k('roar_02')], [['water', 0, 0.8], ['bell', 0.2, 0.6]]],
      death: [[k('die_03')], [['water', 0, 0.9], ['stone', 0.3, 0.5]]]
    },
    // The Unrelieved Marshal: a dead soldier's moan and armour.
    watch_marshal: {
      rate: 0.88,
      intro: [[k('moan_01')], [['impact_metal', 0.1, 0.7], ['bell_great', 0.5, 0.6]]],
      tell: [[k('grunt_06')], [['impact_metal', 0, 0.4]]],
      hurt: [[k('hurt_02'), k('hurt_06')]],
      phase: [[k('roar_07')], [['impact_metal', 0, 0.7], ['bell', 0.2, 0.6]]],
      death: [[k('die_05')], [['impact_metal', 0, 0.8]], { rate: 0.92 }]
    },
    // The Bound Archivist: a spirit of turning pages.
    bound_archivist: {
      rate: 0.95,
      intro: [[k('moan_04')], [['paper', 0.1, 1]]],
      tell: [[k('weird_02')], [['paper', 0, 0.8]]],
      hurt: [[k('weird_01')]],
      phase: [[k('spirit_01')], [['paper', 0, 0.9], ['bell', 0.2, 0.6]]],
      death: [[k('moan_05')], [['paper', 0, 1], ['choir_dark', 0.3, 0.5]]]
    },
    // ---- Afterbell -------------------------------------------------------------------
    // The Fever Keeper: a tired human voice and a fevered breath.
    ab_keeper: {
      rate: 1,
      intro: [[k('human_05')], [[k('breath_layer'), 0.2, 0.7]]],
      tell: [[k('human_02')]],
      hurt: [[k('human_01')]],
      phase: [[k('scream_01')], [['bell', 0.1, 0.6]], { rate: 0.8 }],
      death: [[k('human_06')], [['choir_dark', 0.3, 0.6]], { rate: 0.85 }]
    },
    // The Debt Overseer: troll grunts and the chain of the count.
    ab_overseer: {
      rate: 0.92,
      intro: [[k('troll_02')], [['chain', 0, 1]]],
      tell: [[k('grunt_08'), k('ogre_07')], [['chain', 0, 0.7]]],
      hurt: [[k('grunt_03'), k('ogre_06')]],
      phase: [[k('troll_03')], [['chain', 0, 0.9], ['bell', 0.2, 0.6]]],
      death: [[k('die_03')], [['chain', 0, 1]]]
    },
    // The Road Collector: a bandit's laugh and his toll box of coins.
    ab_bandit: {
      rate: 1,
      intro: [[k('laugh_01')], [['loot', 0.5, 0.6]]],
      tell: [[k('human_07')], [['swing', 0.1, 0.5]], { rate: 1.05 }],
      hurt: [[k('human_04')], [], { rate: 1.05 }],
      phase: [[k('human_03')], [['impact_metal', 0, 0.6], ['bell', 0.2, 0.5]]],
      death: [[k('human_08')], [['loot', 0.2, 0.9]]]
    },
    // The Memory Gardener: a soft growl among roots and leaves.
    ab_gardener: {
      rate: 1,
      intro: [[k('growl_01')], [['nature', 0, 0.8]]],
      tell: [[k('weird_03')], [['roots', 0, 0.6]]],
      hurt: [[k('mouth_01')]],
      phase: [[k('growl_03')], [['roots', 0, 0.9], ['bell', 0.2, 0.5]], { rate: 1.05 }],
      death: [[k('die_04')], [['impact_wood', 0, 0.8]], { rate: 0.9 }]
    },
    // The Gilded Prioress: a woman's voice, raised, over the light choir.
    ab_prioress: {
      rate: 1.2,
      intro: [[k('human_02')], [['choir_light', 0.1, 0.8]]],
      tell: [[k('human_05')]],
      hurt: [[k('human_01')], [], { rate: 1.25 }],
      phase: [[k('scream_01')], [['bell', 0, 0.7]], { rate: 1.1 }],
      death: [[k('human_06')], [['choir_dark', 0.2, 0.7], ['bell_funeral', 0.5, 0.6]], { rate: 1.15 }]
    },
    // ---- The story -------------------------------------------------------------------
    // Sister Ysra with the prior's mace: a woman knight, steel on steel.
    st_knight: {
      rate: 1.18,
      intro: [[k('human_07')], [['impact_metal', 0.1, 0.7]]],
      tell: [[k('human_03')], [['swing_heavy', 0.05, 0.6]]],
      hurt: [[k('human_04')], [], { rate: 1.2 }],
      phase: [[k('human_08')], [['parry', 0, 0.8]], { rate: 1.15 }],
      death: [[k('human_02')], [['guardhit', 0, 0.7]], { rate: 1.15 }]
    },
    // The Guest in the Walls: a high, strange spirit and the house's timbers.
    st_house_spirit: {
      rate: 1.15,
      intro: [[k('weird_02')], [['creak', 0, 0.9], [k('moan_layer'), 0.3, 0.6]]],
      tell: [[k('weird_03'), k('howl_01')], [['creak', 0, 0.5]]],
      hurt: [[k('weird_01')]],
      phase: [[k('scream_02')], [['creak', 0, 0.8]], { rate: 1.2 }],
      death: [[k('moan_05')], [['door_close', 0.4, 0.8]], { rate: 1.2 }]
    },
    // The Empty Pallbearer: a deep groan, the coffin and its chains.
    st_bearer: {
      rate: 0.82,
      intro: [[k('deep_02')], [['coffin', 0.1, 0.8], ['chain', 0.3, 0.6]]],
      tell: [[k('grunt_02')], [['chain', 0, 0.6]]],
      hurt: [[k('grunt_05'), k('ogre_08')]],
      phase: [[k('deep_03')], [['coffin', 0, 0.8], ['bell', 0.2, 0.6]]],
      death: [[k('beast_die_01')], [['bell_funeral', 0.2, 0.8], ['coffin', 0.5, 0.7]], { rate: 1 }]
    },
    // The Last Keeper: an old keeper's moan and the shrine bell.
    st_keeper: {
      rate: 0.95,
      intro: [[k('moan_03')], [['bell_great', 0.2, 0.7]]],
      tell: [[k('human_08')], [], { rate: 0.85 }],
      hurt: [[k('human_02')], [], { rate: 0.85 }],
      phase: [[k('moan_01')], [['bell', 0, 0.8]]],
      death: [[k('human_06')], [['bell_funeral', 0.3, 0.8]], { rate: 0.8 }]
    },
    // Corven Hale, the exile: the prior's voice, worn, with both choirs.
    st_exile: {
      rate: 0.88,
      intro: [[k('human_07')], [['choir_dark', 0.1, 0.7], ['bell', 0.4, 0.5]]],
      tell: [[k('human_03')], [], { rate: 0.9 }],
      hurt: [[k('human_02')], [], { rate: 0.9 }],
      phase: [[k('laugh_01')], [['choir_dark', 0, 0.8]], { rate: 0.8 }],
      death: [[k('human_06')], [['bell_funeral', 0.3, 0.8], ['choir_light', 0.6, 0.7]], { rate: 0.85 }]
    },
    // ---- The Unburied City and the Tolls ---------------------------------------------
    // The Last Farmhand: a tired man and the farm's timber.
    ub_custodian: {
      rate: 0.82,
      intro: [[k('human_03')], [['impact_wood', 0.15, 0.6]]],
      tell: [[k('grunt_01')], [['swing_heavy', 0.05, 0.5]]],
      hurt: [[k('human_01')], [], { rate: 0.85 }],
      phase: [[k('human_07')], [['stone', 0, 0.6], ['bell', 0.2, 0.5]], { rate: 0.8 }],
      death: [[k('human_05')], [['bell_funeral', 0.4, 0.6]], { rate: 0.8 }]
    },
    // The Caravan Reaver: a lower laugh and his ring of keys.
    ub_robber: {
      rate: 0.85,
      intro: [[k('laugh_01')], [['chain', 0.3, 0.6]]],
      tell: [[k('human_02')], [['chain', 0, 0.5]], { rate: 0.9 }],
      hurt: [[k('hurt_04')]],
      phase: [[k('human_08')], [['chain', 0, 0.8], ['bell', 0.2, 0.5]], { rate: 0.9 }],
      death: [[k('human_06')], [['loot', 0.2, 0.8]], { rate: 0.95 }]
    },
    // The Hollow Trunk: a slow growl and splitting wood.
    ub_hollowtree: {
      rate: 0.8,
      intro: [[k('growl_03')], [['impact_wood', 0.1, 0.9], ['creak', 0.3, 0.8]]],
      tell: [[k('trollish_01')], [['roots', 0, 0.7]]],
      hurt: [[k('trollish_03'), k('trollish_02')], [['impact_wood', 0, 0.4]]],
      phase: [[k('deep_01')], [['roots', 0, 1], ['creak', 0.2, 0.8]]],
      death: [[k('growl_02')], [['impact_wood', 0, 1], ['creak', 0.3, 0.8]], { rate: 0.75 }]
    },
    // The Snowbound Marshal: a frozen soldier's roar and armour.
    ub_marshal: {
      rate: 1,
      intro: [[k('roar_01')], [['impact_metal', 0, 0.8], ['bell_great', 0.35, 0.6]]],
      tell: [[k('grunt_06')], [['impact_metal', 0, 0.5]], { rate: 0.85 }],
      hurt: [[k('hurt_03'), k('hurt_01')]],
      phase: [[k('roar_04')], [['impact_metal', 0, 0.8], ['bell', 0.2, 0.5]], { rate: 0.9 }],
      death: [[k('die_05')], [['impact_metal', 0, 0.9], ['bell_funeral', 0.4, 0.6]], { rate: 0.8 }]
    },
    // The Hollow Registrar: a higher moan and the roll of names.
    ub_keeper: {
      rate: 1.05,
      intro: [[k('moan_01')], [['paper', 0.2, 0.9]]],
      tell: [[k('spirit_01')], [], { rate: 1.1 }],
      hurt: [[k('weird_01')], [], { rate: 1.1 }],
      phase: [[k('moan_02')], [['paper', 0, 0.8]], { rate: 1.1 }],
      death: [[k('moan_03')], [['paper', 0, 0.9], ['choir_dark', 0.3, 0.5]], { rate: 1.1 }]
    },
    // The Last Judge: a deep man's voice, the gavel and the great bell.
    ub_judge: {
      rate: 0.78,
      intro: [[k('human_08')], [['bell_great', 0.2, 0.8], ['choir_dark', 0.4, 0.6]]],
      tell: [[k('human_03')], [['impact_wood', 0, 0.6]]],
      hurt: [[k('human_04')], [], { rate: 0.8 }],
      phase: [[k('human_07')], [['bell_great', 0, 0.9]], { rate: 0.75 }],
      death: [[k('human_05')], [['bell_funeral', 0.3, 0.8], ['choir_dark', 0.5, 0.6]], { rate: 0.75 }]
    },
    // The Drowned Headman: the deepest drowned voice.
    ub_drowned: {
      rate: 0.8,
      lowpass: 1300,
      intro: [[k('moan_04')], [['water', 0, 0.9], [k('burble_layer'), 0.4, 0.7]]],
      tell: [[k('burble_02')], [['water', 0, 0.5]], { rate: 0.9 }],
      hurt: [[k('slime_03')]],
      phase: [[k('moan_02')], [['water', 0, 0.8], ['bell', 0.2, 0.5]]],
      death: [[k('die_02')], [['water', 0, 0.9]]]
    },
    // The Stranded Captain: a deep call, ship's timber and the ship's bell.
    ub_captain: {
      rate: 0.9,
      intro: [[k('deep_04')], [['creak', 0, 0.8], ['water', 0.3, 0.6]]],
      tell: [[k('grunt_07')], [['chain', 0, 0.5]], { rate: 0.95 }],
      hurt: [[k('grunt_08'), k('ogre_09')]],
      phase: [[k('roar_05')], [['bell_great', 0, 0.8], ['creak', 0.2, 0.6]], { rate: 0.85 }],
      death: [[k('beast_die_01')], [['water', 0, 0.8], ['creak', 0.3, 0.7]], { rate: 0.85 }]
    },
    // ---- The Hallowmere (v0.25) ---------------------------------------------------
    // Abbot Maelor: a man's voice heard through water, and the witness bell.
    hm_abbot: {
      rate: 0.74,
      lowpass: 1500,
      intro: [[k('human_05')], [['bell_great', 0.15, 0.9], ['water', 0.35, 0.7]]],
      tell: [[k('human_07')], [['water', 0, 0.5]], { rate: 0.82 }],
      hurt: [[k('human_01'), k('human_04')], [], { rate: 0.7 }],
      phase: [[k('moan_03')], [['bell_great', 0, 1], ['choir_dark', 0.25, 0.7]]],
      death: [[k('human_06')], [['bell_funeral', 0.3, 0.9], ['water', 0.6, 0.8]], { rate: 0.7 }]
    },
    ut_sexton: {
      rate: 0.93,
      lowpass: 2200,
      intro: [[k('human_08')], [['impact_bone', 0.15, 0.55]]],
      tell: [[k('breath_01')], [['impact_bone', 0, 0.5]]],
      hurt: [[k('hurt_03')]],
      phase: [[k('snarl_02')], [['bell', 0.15, 0.7]]],
      death: [[k('die_03')], [['impact_bone', 0.2, 0.8]]]
    },
    ut_sluice_mother: {
      rate: 0.76,
      lowpass: 1350,
      intro: [[k('moan_05')], [['chain', 0.1, 0.9], ['water', 0.28, 0.8]]],
      tell: [[k('burble_01')], [['chain', 0, 0.6]]],
      hurt: [[k('slime_03'), k('hurt_06')]],
      phase: [[k('roar_06')], [['water', 0.3, 0.8]]],
      death: [[k('moan_01')], [['chain', 0.2, 0.6], ['water', 0.4, 0.8]]]
    },
    ut_rootbound_bishop: {
      rate: 0.81,
      lowpass: 1900,
      intro: [[k('deep_02')], [['creak', 0.14, 0.75]]],
      tell: [[k('mouth_03')], [['roots', 0, 0.55]]],
      hurt: [[k('grunt_06')]],
      phase: [[k('roar_02')], [['creak', 0.12, 0.8], ['bell', 0.27, 0.6]]],
      death: [[k('deep_03')], [['roots', 0.3, 0.75]]]
    },
    ut_unrung: {
      rate: 0.72,
      lowpass: 2450,
      intro: [[k('scream_01')], [['bell_great', 0.26, 0.8], ['ember', 0.4, 0.7]]],
      tell: [[k('weird_03')], [['ember', 0.05, 0.6]]],
      hurt: [[k('demon_02'), k('hurt_05')]],
      phase: [[k('roar_07')], [['bell_great', 0.12, 1]]],
      death: [[k('spirit_01')], [['bell_funeral', 0.28, 0.85], ['stone', 0.6, 0.7]]]
    }
  };
  // Layer-only takes: a second recording stacked under a cue at its own pitch.
  const LAYER_TAKES = {
    boss_fire_01_layer: { files: ['boss_fire_01'], like: 'ember', level: 0.8, max: 1.4, release: 0.5 },
    boss_fire_02_layer: { files: ['boss_fire_02'], like: 'ember', level: 0.8, max: 1, release: 0.4 },
    boss_burble_layer: { files: ['boss_burble_01', 'boss_burble_02'], like: 'water', rate: 0.8 },
    boss_breath_layer: { files: ['boss_breath_01'], like: 'hurt', level: 0.5, max: 1.8, release: 0.6 },
    boss_moan_layer: {
      files: ['boss_moan_05'],
      like: 'death',
      level: 0.6,
      rate: 1.3,
      max: 1.6,
      release: 0.5
    }
  };

  /** The table a boss sounds from: its type's, else its behaviour's, else null. */
  C.bossSoundType = function (e) {
    if (!e) return null;
    if (C.BOSS_SOUNDS[e.type]) return e.type;
    if (e.behavior && C.BOSS_SOUNDS[e.behavior]) return e.behavior;
    return null;
  };
  /** The sound id a boss plays for a cue: its own, else the generic one. */
  C.bossCue = function (e, cue) {
    const type = C.bossSoundType(e);
    return type ? 'boss_' + type + '_' + cue : C.BOSS_CUE_FALLBACK[cue] || 'bossdeath';
  };
  /** Every library id a boss may play (its cues and their layers), for prefetching. */
  C.bossSoundIds = function (e) {
    const type = C.bossSoundType(e);
    if (!type) return [];
    const ids = new Set();
    for (const cue of C.BOSS_CUES) {
      const id = 'boss_' + type + '_' + cue;
      ids.add(id);
      for (const [layer] of C.SOUND_LAYERS?.[id] || []) ids.add(layer);
    }
    if (C.SETPIECE_SPEECH?.[e.type]) {
      ids.add(C.setpieceSpeechCue(e.type, 'intro'));
      ids.add(C.setpieceSpeechCue(e.type, 'intro', true));
      ids.add(C.setpieceSpeechCue(e.type, 'death'));
    }
    return [...ids];
  };

  // ---- The sound library -----------------------------------------------------------
  if (C.SOUND_LIBRARY) {
    // The recorded library is loaded by this point. Use the actual levels of the
    // remastered files before the first track or bed can be played.
    for (const recording of [...Object.values(C.MUSIC_TRACKS), ...Object.values(C.AMBIENCE_BEDS).flat()])
      Object.assign(recording, C.RECORDED_AUDIO_LEVELS[recording.url]);

    // Boss takes are fetched with their boss (prefetchBossSounds), not at start.
    for (const [id, spec] of Object.entries(LAYER_TAKES))
      C.SOUND_LIBRARY[id] = { ...spec, lazy: true };
    for (const [type, spec] of Object.entries(C.BOSS_SOUNDS))
      for (const cue of C.BOSS_CUES) {
        const [files, layers = [], own = {}] = spec[cue],
          id = 'boss_' + type + '_' + cue,
          rate = own.rate ?? spec.rate ?? 1,
          lowpass = own.lowpass ?? spec.lowpass ?? 0;
        C.SOUND_LIBRARY[id] = {
          files,
          like: LIKE[cue],
          level: LEVEL[cue],
          lazy: true,
          max: MAX[cue],
          release: cue === 'hurt' || cue === 'tell' ? 0.3 : 0.9,
          rate,
          vary: 0.02,
          ...(lowpass ? { lowpass } : {})
        };
        if (layers.length) C.SOUND_LAYERS[id] = layers.map(l => l.slice());
        if (C.Sound?.effectGains) C.Sound.effectGains[id] = GAIN[cue];
      }
    for (const [type, durations] of Object.entries(C.SETPIECE_SPEECH || {})) {
      for (const [cue, seconds] of Object.entries(durations)) {
        const files = ['speech_' + type + '_' + cue];
        for (const repeat of cue === 'intro' ? [false, true] : [false]) {
          const id = C.setpieceSpeechCue(type, cue, repeat),
            rate = repeat ? C.SETPIECE_REPEAT_RATE : 1;
          C.SOUND_LIBRARY[id] = { files, rate, vary: 0, deferred: true, mastered: true, like: 'bossdeath' };
          C.MUSIC_DUCK[id] = { depth: 0.55, hold: seconds / rate, attack: 0.035 };
        }
      }
    }
    if (C.Sound?.effectGains)
      Object.assign(C.Sound.effectGains, {
        boss_fire_01_layer: 0.12,
        boss_fire_02_layer: 0.12,
        boss_burble_layer: 0.2,
        boss_breath_layer: 0.18,
        boss_moan_layer: 0.2,
        death_breath: 0.22,
        sealer: 0.3,
        sealbreak: 0.34,
        cancel: 0.16
      });
  }

  // The cleric's fall layers long takes (C.SOUND_LAYERS.playerdeath); they are
  // fetched the first time the cleric is below half vitality, not at start.
  C.DEATH_PREFETCH = { below: 0.5, ids: ['death_breath', 'bell_funeral', 'choir_dark'] };
  if (C.Sound) {
    const play = C.Sound.prototype.play;
    C.Sound.prototype.play = function (id, position) {
      if (!id.startsWith('boss_speech_')) return play.call(this, id, position);
      // Keep the reply intelligible across the arena and replace an interrupted opener.
      this._stop(this._setpieceSpeech);
      const opts = typeof position === 'object' && position ? position : { pan: position };
      return this._setpieceSpeech = play.call(this, id, {
        ...opts, distance: Math.min(opts.distance || 0, 4.5)
      });
    };
    const update = C.Sound.prototype.update;
    C.Sound.prototype.update = function (game, dt) {
      const out = update.call(this, game, dt),
        p = game?.player;
      if (
        !this._deathPrefetched &&
        this.ctx &&
        p &&
        game.maxHP &&
        p.hp > 0 &&
        p.hp < game.maxHP() * C.DEATH_PREFETCH.below
      ) {
        this._deathPrefetched = true;
        this.prefetch?.(...C.DEATH_PREFETCH.ids);
      }
      return out;
    };
  }

  // ---- The game ----------------------------------------------------------------------
  /** Asks the audio to fetch a boss's cues ahead of the fight. */
  G.prefetchBossSounds = function (e) {
    const ids = C.bossSoundIds(e);
    if (ids.length) this.audio?.prefetch?.(...ids);
    return ids;
  };
  const makeEnemy = G.makeEnemy;
  G.makeEnemy = function (a) {
    const e = makeEnemy.call(this, a);
    if (e?.boss) this.prefetchBossSounds(e);
    return e;
  };
  // An attack winding up: the boss's tell over the attack's own warning.
  const startEnemyAttack = G.startEnemyAttack;
  G.startEnemyAttack = function (e, ...rest) {
    const out = startEnemyAttack.call(this, e, ...rest);
    if (e?.boss && e.hp > 0 && this.time - (e.lastTell ?? -99) >= C.BOSS_SOUND_TUNING.tellGap) {
      e.lastTell = this.time;
      this.sound(C.bossCue(e, 'tell'), e.x, e.y);
    }
    return out;
  };
  // Struck: a hurt voice, not on every blow.
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, ...rest) {
    const before = e?.hp,
      out = hurtEnemy.call(this, e, n, ...rest);
    if (
      e?.boss &&
      e.hp > 0 &&
      e.hp < before &&
      this.time - (e.lastHurtVoice ?? -99) >= C.BOSS_SOUND_TUNING.hurtGap
    ) {
      e.lastHurtVoice = this.time;
      this.sound(C.bossCue(e, 'hurt'), e.x, e.y);
    }
    return out;
  };
})();
