'use strict';
// Recorded sound library. Sound events listed in C.SOUND_LIBRARY play recorded
// files (see audio/CREDITS.txt) instead of the generated samples in audio.js.
// Each file is levelled to the loudness of the generated sound it replaces, so the
// existing mix and per-event gains keep working. Until a file has loaded, or if it
// cannot load, the generated sound plays as before.
//
// C.MUSIC_LIBRARY maps a music profile to a recorded track. When the current
// profile has a track, it streams in place of the generated phrases, crossfading
// on area changes; profiles without one keep the generated music. Scenes (title,
// hearing, the bell-rope) and the ritual after a toll have tracks of their own.
//
// C.AMBIENCE_BEDS maps a generated ambience bed to recorded loops that stream in
// its place once they play; the generated bed returns if they fail.
(() => {
  const C = Cleric;
  if (!C.Sound) return;
  const S = C.Sound.prototype,
    DIR = 'audio/sfx/',
    // Kenney's numbering: base_000 .. base_004.
    range = (base, n = 5) => Array.from({ length: n }, (_, i) => base + '_00' + i),
    // The v0.21 pack's numbering: base_01 .. base_0n.
    takes = (base, n) => Array.from({ length: n }, (_, i) => base + '_0' + (i + 1));

  // Spec fields:
  //   files    recorded takes (audio/sfx/<name>.ogg); one is picked at random, never
  //            the same twice in a row
  //   like     the generated sound used for levelling and as the fallback
  //   level    loudness relative to that generated sound
  //   lazy     fetched on first use instead of at start (long takes)
  //   max      seconds of the take that play; the rest fades over `release`
  //   vary     random pitch spread per play (default 0.03 = ±3 %)
  //   pitched  a request with a frequency (Sound.bell(f)) keeps the tuned synth
  //   hz       frequency of the generated fallback
  //   rate     fixed playback rate (pitch) of the takes, on top of `vary`
  //   lowpass  cutoff (Hz) of a low-pass between the take and its gain
  const TOLL_NOTE_STEPS = {
    dark: -7,
    iron: -5,
    lent: -4,
    falling: -2,
    psalm: 0,
    ward: 2,
    quick: 4,
    dissonance: 6
  };
  // ---- v0.24: spell and ability sounds -------------------------------------------
  // Built by tools/make-spell-sfx.js: three layered takes per kind (an attack, a
  // tonal body of choir, organ, tuned bells or shimmer, a hall tail), each mastered
  // to its kind's loudness (`M`, the loudest 400 ms in LUFS) with peaks under 0.89.
  // They are `mastered`: played at exactly that level (strength still scales them),
  // not levelled to a generated sound. `deferred`: fetched right after the eager
  // library, so they do not hold up the first sounds; until then each kind plays
  // its generated stand-in (`like`). Table: docs/v24-spell-sfx.md.
  //   kind: [ability, generated stand-in, M target]
  C.SPELL_SOUNDS = {
    melee_fast: ['Fast strike', 'swing', -20],
    melee_power: ['Power strike', 'melee_power', -17],
    melee_stun: ['Stun', 'melee_stun', -18],
    melee_sweep: ['Sweep', 'melee_sweep', -18],
    melee_whirlwind: ['Whirlwind', 'melee_whirlwind', -16.5],
    guard: ['Guard raised', 'guard', -22],
    guardhit: ['A blow on the guard', 'guardhit', -18],
    parry: ['Perfect guard', 'parry', -16.5],
    healstart: ['Mend begins', 'healstart', -21],
    heal: ['Mend answered (also shrines, Last Candle)', 'heal', -17],
    light: ['Rebuke (Light)', 'light', -16.5],
    blood: ['Siphon (Blood)', 'blood', -16.5],
    nature: ['Entangle (Nature)', 'nature', -16.5],
    shadow: ['Unveil (Shadow)', 'shadow', -16.5],
    rite_light: ['Consecrate (Light)', 'light', -16.5],
    rite_blood: ['Blood Rite (Blood)', 'blood', -16.5],
    rite_nature: ['Wild Grove (Nature)', 'nature', -16.5],
    rite_shadow: ['False Sanctuary (Shadow)', 'shadow', -16.5],
    verse: ['A litany verse rises', 'parry', -20],
    amen: ['Amen, Gloria, Divine Office, Litany of Saints', 'chant', -18],
    technique_lesser: ['A Lesser technique', 'blast', -20],
    technique_greater: ['A Greater technique', 'blast', -18],
    technique_grand: ['A Grand technique', 'blast', -16.5],
    canticle: ['A canticle', 'bell', -15.5],
    burst: ['Holy burst (technique and canticle payoffs)', 'blast', -16.5],
    rally: ['Unbroken Vigil', 'rally', -16.5]
  };
  C.SPELL_TAKES = 3;
  function spellLibrary() {
    return Object.fromEntries(
      Object.entries(C.SPELL_SOUNDS).map(([kind, [, like]]) => [
        kind,
        {
          files: Array.from({ length: C.SPELL_TAKES }, (_, i) => 'spell_' + kind + '_0' + (i + 1)),
          mastered: true,
          deferred: true,
          vary: 0.04,
          ...(like !== kind ? { like } : {})
        }
      ])
    );
  }
  /**
   * Which sound each ability plays (a technique's own payoff may add more).
   * Keys are the game's action names; values are sound kinds.
   */
  C.ABILITY_SOUNDS = {
    'mace:fast': 'melee_fast',
    'mace:power': 'melee_power',
    'mace:stun': 'melee_stun',
    'mace:sweep': 'melee_sweep',
    'mace:whirlwind': 'melee_whirlwind',
    'guard:raise': 'guard',
    'guard:block': 'guardhit',
    'guard:perfect': 'parry',
    'mend:begin': 'healstart',
    'mend:answer': 'heal',
    'prayer:light': 'light',
    'prayer:blood': 'blood',
    'prayer:nature': 'nature',
    'prayer:shadow': 'shadow',
    'rite:light': 'rite_light',
    'rite:blood': 'rite_blood',
    'rite:nature': 'rite_nature',
    'rite:shadow': 'rite_shadow',
    'litany:verse': 'verse',
    'litany:amen': 'amen',
    'technique:Lesser': 'technique_lesser',
    'technique:Greater': 'technique_greater',
    'technique:Grand': 'technique_grand',
    canticle: 'canticle'
  };

  C.SOUND_LIBRARY = {
    // Footsteps
    step_stone: { files: takes('step_stone', 5) },
    step_earth: { files: takes('step_earth', 4) },
    step_wood: { files: takes('step_wood', 6) },
    // Played in place of step_earth in the snow areas.
    step_snow: { files: takes('step_snow', 4), like: 'step_earth' },
    step_mud: { files: takes('step_mud', 4), like: 'step_earth' },
    step_water: { files: takes('step_water', 4), like: 'step_earth' },
    // The mace, by material, and the guard
    impact_flesh: { files: [...takes('impact_flesh', 4), 'impact_flesh_wet_01'] },
    impact_bone: { files: takes('impact_bone', 4) },
    impact_metal: { files: takes('impact_metal', 5) },
    impact_wood: { files: takes('impact_wood', 3), like: 'impact_bone' },
    swing: { files: takes('swing', 4) },
    swing_heavy: { files: ['swing_heavy_01'] },
    // The cleric's grunt among Kenney's body thuds, so not every blow is a voice.
    hurt: { files: ['hurt_01', ...range('impactSoft_heavy', 3)] },
    death: { files: ['death_01'] },
    // The monastery's chant (an ambient detail).
    chant: { files: ['chant_01', 'chant_swell_01'], lazy: true, max: 5, release: 1.6 },
    // An enemy's area attack lands (core.js hazards).
    blast: { files: ['blast_01'] },
    // v0.24: every spell and ability sound (C.SPELL_SOUNDS below).
    ...spellLibrary(),
    // CC-BY choir swells (ERH), layered under the god-powers (C.SOUND_LAYERS).
    choir_light: {
      files: ['choir_angels_01', 'choir_c_01'],
      like: 'chant',
      level: 0.5,
      lazy: true,
      max: 3.6,
      release: 1.6
    },
    choir_dark: {
      files: ['choir_a_01'],
      like: 'chant',
      level: 0.5,
      lazy: true,
      max: 3.2,
      release: 1.4
    },
    // Bells. The generic bell is a single strike; the tolls have their own.
    bell: {
      files: ['bell_toll_clean_01', 'bell_strike_mid_01', 'bell_toll_great_01'],
      pitched: true
    },
    bell_rope: {
      files: ['bell_rope_pull_01', 'bell_rope_creak_01', 'bell_rope_chain_01'],
      like: 'creak',
      max: 2.4,
      release: 0.6
    },
    bell_great: {
      files: ['bell_toll_great_01', 'bell_toll_deep_01', 'bell_toll_clean_01'],
      like: 'bell',
      hz: 110,
      vary: 0.015
    },
    ...Object.fromEntries(
      Object.entries(TOLL_NOTE_STEPS).map(([note, st]) => [
        'bell_note_' + note,
        {
          files: ['bell_note_' + note + '_01'],
          like: 'bell',
          hz: 220 * Math.pow(2, st / 12),
          vary: 0
        }
      ])
    ),
    // A peal when a toll is answered (prefetched when it is rung).
    bell_peal: {
      files: ['bell_peal_church_01', 'bell_peal_large_01', 'bell_peal_konstanz_01'],
      like: 'bell',
      lazy: true,
      max: 12,
      release: 4
    },
    // The procession's low toll, every six seconds.
    bell_funeral: {
      files: ['bell_low_solo_01', 'bell_deep_01', 'bell_deep_asharp_01'],
      like: 'bell',
      hz: 82.41,
      lazy: true,
      max: 5.5,
      release: 1.8,
      vary: 0.01
    },
    // Far bells and birds, heard now and then in the open (C.AMBIENT_CALLS).
    amb_bell: {
      files: [
        'amb_bell_crows_01',
        'bell_peal_konstanz_01',
        'bell_enkhuizen_01',
        'bell_clock_strike_1_01',
        'bell_clock_strike_2_01',
        'bell_hand_01'
      ],
      like: 'bell',
      lazy: true,
      max: 11,
      release: 3
    },
    amb_bird: {
      files: ['amb_crow_01', 'amb_crows_02', 'amb_raven_01', 'amb_crows_01'],
      like: 'owl',
      lazy: true,
      max: 8,
      release: 2.5
    },
    // Monster voices by family (monster-voices.js)
    vocal_ghoul: { files: takes('vocal_ghoul', 4), like: 'death' },
    vocal_skeleton: { files: ['vocal_skeleton_01'], like: 'impact_bone', max: 2, release: 0.7 },
    vocal_skeleton_death: { files: ['vocal_skeleton_fall_01', 'impact_bone_03'], like: 'death' },
    vocal_wraith: {
      files: ['vocal_wraith_02', 'vocal_wraith_03'],
      like: 'death',
      max: 2.6,
      release: 1
    },
    vocal_wraith_death: {
      files: ['vocal_wraith_01', 'vocal_wraith_scream_01'],
      like: 'death',
      max: 3,
      release: 1.2
    },
    vocal_boss: { files: takes('vocal_boss', 3), like: 'bossdeath', max: 3.5, release: 1.2 },
    // v0.22: the gaps v0.21 left (CC0, OpenGameArt; see CREDITS.txt).
    // qubodup's Earth Element spell (reversed, sped-up boiling water) for roots.
    roots: { files: ['roots_01'], max: 1.8, release: 0.5 },
    // A blood seal cast, and broken: rubberduck's dark spells, lock and metal.
    sealer: { files: ['sealer_01', 'sealer_02'] },
    sealbreak: { files: ['sealbreak_02', 'sealbreak_03', 'sealbreak_01'] },
    // An interrupted cast: a cloth rustle (Kenney), kept low.
    cancel: { files: ['cloth1', 'cloth3'], level: 0.8 },
    // The cleric's last breath, under the generated fall (C.SOUND_LAYERS.playerdeath).
    death_breath: {
      files: ['boss_breath_01'],
      like: 'playerdeath',
      level: 0.5,
      rate: 0.82,
      vary: 0,
      // Fetched once the cleric is badly hurt (boss-sounds.js), with the layers it joins.
      lazy: true,
      max: 2.6,
      release: 1
    },
    // The world
    stone: { files: takes('stone', 2), max: 2, release: 0.8 },
    water: { files: ['water_01'] },
    chain: { files: takes('chain', 3), max: 2, release: 0.6 },
    gutter: { files: takes('gutter', 2), max: 1.6, release: 0.5 },
    ember: { files: ['ember_01'], max: 1.4, release: 0.5 },
    door: { files: takes('door', 2) },
    door_close: { files: takes('door_close', 2), like: 'door' },
    chest: { files: takes('chest', 4), max: 2.6, release: 0.8 },
    coffin: { files: ['coffin_01'], like: 'chest', max: 4.5, release: 1.2 },
    creak: { files: takes('creak', 3) },
    gear: { files: ['gear_01'], max: 2, release: 0.6 },
    // Pages, coins and cues
    loot: { files: takes('loot', 4) },
    paper: { files: takes('paper', 3) },
    ui: { files: ['ui_01'] },
    // Small finds and turns (a wave begins, a warden wakes, a path unlocks).
    quest: { files: ['quest_01'], level: 0.5 },
    // v0.24: a quest or objective completed (Game.reward). A peal, choir and organ
    // in D, arranged by tools/make-quest-stinger.js; it ducks the music a little
    // (C.MUSIC_DUCK). Levelled about 1 dB above the old quest jingle.
    questDone: { files: ['quest_done_01'], level: 0.53 },
    // Review A-03: the level-up cue was the quietest reward sound (momentary loudness
    // about 4 LU under the quest stinger, 10 under a prayer). 0.95 puts it 1 LU
    // above the stinger (peak 0.31 after its event gain); it ducks the music too.
    level: { files: ['level_01'], level: 0.95 },
    discover: { files: ['discover_01'], like: 'quest', level: 0.5 }
  };
  // Areas whose open ground is snow.
  C.SNOW_AREAS = /^ub_pass/;

  // Recorded takes played under an event, each [id, delay, strength]. A layer only
  // plays once its own files have loaded, so the generated event alone stays the
  // fallback.
  // v0.24: the spell sounds carry their own layers (choir, bells, swings) in their
  // takes, so none are added under them here.
  C.SOUND_LAYERS = {
    sealbreak: [
      ['stone', 0, 0.8],
      ['choir_dark', 0.15, 0.8]
    ],
    // A designed sting (v0.22): the grunt, a falling breath, the Dim Note, then the
    // funeral bell and the dark choir.
    playerdeath: [
      ['hurt', 0, 1],
      ['death_breath', 0.12, 0.9],
      ['bell_note_dark', 0.5, 0.9],
      ['bell_funeral', 0.95, 0.8],
      ['choir_dark', 1.1, 0.6]
    ]
  };

  // Recorded music (see audio/CREDITS.txt). Each gain levels the track to about
  // the same loudness (RMS near 0.1). `rms` and `peak` are the files' own levels,
  // measured with tools/measure-audio.js.
  const M = 'audio/music/',
    T = {
      // The Bellhollow theme and its dusk movement share one 187 s file loop.
      village: { url: M + 'village.ogg', gain: 0.7, rms: 0.1111, peak: 0.779 },
      // Review A-02: inn, crypt, water and sanctum ended in 3-7 s of digital silence
      // (and began with up to 1.6 s of it), a hole at every turn of the loop. The
      // files themselves are trimmed to their music (ffmpeg, 15 ms in / 60 ms out);
      // the numbers are re-measured. (Looping inside the old files by seeking was
      // tried first: the game's own server cannot seek in a media file.)
      inn: { url: M + 'inn.mp3', gain: 1, rms: 0.0895, peak: 0.696 },
      forest: { url: M + 'forest.mp3', gain: 0.8, rms: 0.1027, peak: 0.643 },
      // 9.2 (was 9.5, 11) keeps its peak under 1 before the buses: the trimmed
      // re-encode peaks at 0.107.
      crypt: { url: M + 'crypt.ogg', gain: 9.2, rms: 0.0075, peak: 0.107 },
      monastery: { url: M + 'monastery.ogg', gain: 1.2, rms: 0.0516, peak: 0.323 },
      water: { url: M + 'water.ogg', gain: 0.55, rms: 0.1316, peak: 0.667 },
      pass: { url: M + 'pass.ogg', gain: 1.35, rms: 0.0536, peak: 0.339 },
      sanctum: { url: M + 'sanctum.mp3', gain: 1, rms: 0.0872, peak: 0.951 },
      combat: { url: M + 'combat.mp3', gain: 0.5, rms: 0.185, peak: 0.843 },
      boss: { url: M + 'boss.ogg', gain: 0.3, rms: 0.3171, peak: 1.123 },
      // v0.21
      // v0.24: a 3 min 10 s score built from the v0.21 title piece and its sister
      // piece (tools/make-title-score.js); the creation screen keeps it playing.
      // `loop` is the file's own length: its reverb tail is folded into its head.
      title: { url: M + 'music_title_02.ogg', gain: 1.15, rms: 0.074, peak: 0.513, loop: 190.5 },
      hearing: { url: M + 'music_hearing_01.ogg', gain: 1.4, rms: 0.0601, peak: 0.302 },
      tolls: { url: M + 'music_tolls_ritual_01.ogg', gain: 1, rms: 0.0841, peak: 0.326 },
      city: { url: M + 'music_city_01.ogg', gain: 1.05, rms: 0.0835, peak: 0.712 },
      unquiet: { url: M + 'music_haunting_01.ogg', gain: 1.18, rms: 0.0659, peak: 0.293 },
      fort: { url: M + 'music_castle_01.ogg', gain: 1.2, rms: 0.0716, peak: 0.537 },
      // v0.25, the Hallowmere: a dark choir with the witness bell heard through
      // water (tools/make-hallowmere-audio.js, from CC0 takes already in the pack).
      hallowmere: { url: M + 'music_hallowmere_01.ogg', gain: 1.3, rms: 0.0668, peak: 0.3972 }
    };
  C.MUSIC_TRACKS = T;
  // music profile (or area key below) -> { explore, combat } tracks; combat is optional.
  C.MUSIC_LIBRARY = {
    village: { explore: T.village, combat: T.combat },
    inn: { explore: T.inn },
    forest: { explore: T.forest, combat: T.combat },
    crypt: { explore: T.crypt, combat: T.combat },
    mill: { explore: T.crypt, combat: T.combat },
    monastery: { explore: T.monastery, combat: T.combat },
    water: { explore: T.water, combat: T.combat },
    pass: { explore: T.pass, combat: T.combat },
    sanctum: { explore: T.sanctum, combat: T.boss },
    boss: { explore: T.boss },
    city: { explore: T.city, combat: T.combat },
    unquiet: { explore: T.unquiet, combat: T.combat },
    fort: { explore: T.fort, combat: T.combat },
    hallowmere: { explore: T.hallowmere, combat: T.combat }
  };
  // Areas that get their own music regardless of their sound profile.
  C.MUSIC_AREAS = [
    [/^ub_pass/, 'pass'],
    [/^ub_border/, 'forest'],
    [/^ub_city/, 'city'],
    [/^ub_fort/, 'fort'],
    [/^hm_/, 'hallowmere']
  ];
  // Screens with music of their own, played over the paused game (Sound.scene).
  C.MUSIC_SCENES = { title: T.title, hearing: T.hearing, tolls: T.tolls };
  // After a toll is rung, the ritual holds this long before the dungeon's music.
  C.RITUAL_MUSIC = { track: T.tolls, hold: 24 };
  C.MUSIC_FADE = 2.5;

  // The overworld stays on the village map after the cleric leaves Bellhollow.
  const villageZones = {
    village: { music: 'village', bed: 'wind' },
    graveyard: { music: 'crypt', bed: 'graveyard' },
    forest: { music: 'forest', bed: 'forest' },
    unquiet: { music: 'unquiet', bed: 'forest' },
    settlement: { music: 'city', bed: 'wind' },
    sedgefen: { music: 'water', bed: 'forest' }
  };
  const within = (box, x, y, inset = 0) =>
    x >= box.x + inset && x < box.x + box.w - inset && y >= box.y + inset && y < box.y + box.h - inset;

  /** The positional zone at the cleric's feet. Other maps use their area profiles. */
  C.musicZone = function (game) {
    if (game?.area !== 'village') return null;
    const map = game.map,
      bounds = map?.villageLayout?.bounds;
    const { x, y } = game.player || {};
    if (!bounds || !Number.isFinite(x) || !Number.isFinite(y)) return 'village';
    if (within(bounds, x, y, 1)) return 'village';
    if (C.graveyardInside?.(map, x, y)) return 'graveyard';

    // The approach runs from the north gate to the hospice door, whose final
    // position is set by the world layout passes.
    const gate = map.graveyard?.gates.find(g => g.id === 'back');
    if (gate && y < gate.y) {
      const door = map.objects.find(o => o.id === 'ab-hospice-door');
      const width = 3;
      if (
        door && y >= door.y - width &&
        x >= Math.min(door.x, gate.x) - width && x <= Math.max(door.x, gate.x) + width
      )
        return 'unquiet';
    }
    const district = map.rooms.find(r =>
      ['riverford', 'hillwatch', 'sedgefen'].includes(r.id) && within(r, x, y)
    );
    if (district?.id === 'sedgefen') return 'sedgefen';
    if (district) return 'settlement';
    // Includes the Borderlands road, quarry, pilgrim’s way and crofters’ fields.
    return 'forest';
  };

  const ZONE_DWELL = 0.8;
  function updateMusicZone(sound, game, dt = 0) {
    const zone = C.musicZone(game);
    if (zone === sound._musicZone) {
      sound._pendingMusicZone = null;
      return;
    }
    if (zone && sound._musicZone) {
      if (sound._pendingMusicZone?.zone !== zone) sound._pendingMusicZone = { zone, seconds: 0 };
      sound._pendingMusicZone.seconds += dt;
      if (sound._pendingMusicZone.seconds < ZONE_DWELL) return;
    }
    sound._musicZone = zone;
    sound._pendingMusicZone = null;
    sound._nextCall = null;
  }
  /**
   * v0.24: the sound levels for the title, before any game exists: the save's own
   * settings under the shared Settings copy (the newer one, written by the Settings
   * window). Only the five bus levels, and only numbers.
   */
  C.titleSoundSettings = function (saved, shared) {
    const out = {};
    for (const src of [saved, shared])
      if (src && typeof src === 'object')
        for (const k of ['master', 'music', 'effects', 'ambient', 'voices'])
          if (typeof src[k] === 'number' && Number.isFinite(src[k])) out[k] = Math.max(0, Math.min(1, src[k]));
    return out;
  };

  // Recorded ambience beds, keyed like the generated beds (profiles[*].bed) plus
  // area beds. Gains come from each file's measured RMS so a bed matches the
  // generated bed it replaces (RMS about C.BED_LEVEL at the ambient bus), and never
  // let its peak pass 1.
  C.BED_LEVEL = 0.032;
  const bed = (file, rms, peak) => ({ url: DIR + file + '.ogg', rms, peak });
  C.AMBIENCE_BEDS = {
    wind: [bed('amb_wind_01', 0.0512, 0.34)],
    forest: [bed('amb_forest_night_01', 0.0877, 0.747)],
    crypt: [bed('amb_crypt_01', 0.0547, 0.387), bed('amb_cave_01', 0.0584, 0.665)],
    mill: [bed('amb_mill_wheel_01', 0.0551, 0.499), bed('amb_mill_01', 0.1659, 0.847)],
    monastery: [bed('amb_monastery_organ_01', 0.0431, 0.355)],
    sanctum: [bed('amb_dark_01', 0.0616, 0.276)],
    hearth: [
      bed('amb_fire_crackle_01', 0.0263, 1.041),
      bed('amb_fire_01', 0.0588, 0.833),
      bed('amb_fire_02', 0.0211, 1.06)
    ],
    water: [bed('amb_drip_cave_01', 0.0433, 0.586)],
    pass: [bed('amb_wind_strong_01', 0.0365, 0.605)],
    city: [bed('amb_wind_foreboding_01', 0.0966, 0.519), bed('amb_dark_01', 0.0616, 0.276)],
    catacombs: [bed('amb_crypt_horror_01', 0.0651, 0.41)],
    graveyard: [bed('amb_graveyard_01', 0.0579, 0.331)],
    // v0.25: moor wind over standing water (tools/make-hallowmere-audio.js).
    mere: [bed('amb_mere_01', 0.0592, 0.4083)]
  };
  C.AMBIENCE_AREAS = [
    [/^ub_pass/, 'pass'],
    [/^ub_city/, 'city'],
    [/^ub_catacombs/, 'catacombs'],
    [/^ub_(sunken|ship)/, 'water'],
    // Open ground whose sound profile is 'water': night air, not a dripping cave.
    [/^ub_marsh/, 'forest'],
    [/^ub_coast/, 'pass'],
    [/^st_procession/, 'graveyard'],
    [/^hm_/, 'mere']
  ];
  /** The gain that brings a recorded bed to the generated bed's loudness. */
  C.bedGain = b => Math.min(C.BED_LEVEL / b.rms, 0.98 / b.peak);
  // Recorded calls heard now and then over a bed: [kinds, seconds between].
  C.AMBIENT_CALLS = {
    wind: [['amb_bell', 'amb_bird'], 40, 90],
    forest: [['amb_bird'], 35, 80],
    pass: [['amb_bird'], 45, 100],
    city: [['amb_bird'], 50, 110],
    monastery: [['amb_bell'], 70, 140],
    graveyard: [['amb_bird'], 30, 70]
  };

  function rms(buffer) {
    let s = 0,
      n = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      n += d.length;
    }
    return Math.sqrt(s / Math.max(1, n));
  }
  function peak(buffer) {
    let p = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++)
      for (const v of buffer.getChannelData(c)) p = Math.max(p, Math.abs(v));
    return p;
  }
  /**
   * Scales a decoded buffer in place to the target loudness, never past 0.95 peak.
   * @returns {number} the gain applied
   */
  C.levelBuffer = function (buffer, target) {
    const r = rms(buffer),
      p = peak(buffer);
    if (!r || !p) return 1;
    const k = Math.min(target / r, 0.95 / p);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
    return k;
  };

  // Keep the browser's working set bounded. Playing sources keep their own
  // references until playback ends. Explicit offline library loads stay eager.
  function remember(sound, id) {
    const recent = sound._recentFiles;
    if (!recent) return;
    recent.delete(id);
    recent.add(id);
    // Review r1 #11: pinned takes (the combat core and the current kit) are never
    // evicted, so a fight does not switch between a recording and the synthesiser.
    const pinned = sound._pinned;
    let loose = 0;
    for (const k of recent) if (!pinned?.has(k)) loose++;
    if (loose <= 32) return;
    for (const k of recent)
      if (!pinned?.has(k)) {
        recent.delete(k);
        delete sound._files[k];
        return;
      }
  }
  /** Review r1 #11: the takes every fight plays, kept loaded for the whole journey. */
  C.SOUND_CORE = ['ui', 'melee_fast', 'guard', 'healstart', 'heal', 'swing', 'guardhit', 'impact_flesh', 'impact_bone', 'impact_metal',
    'step_stone', 'step_earth', 'step_wood', 'pluck', 'bow'];
  /** Loads `ids` and keeps them out of the eviction. */
  S.pin = function (...ids) {
    const pinned = (this._pinned ||= new Set());
    for (const id of ids) if (C.SOUND_LIBRARY[id]) pinned.add(id);
    this.prefetch(...ids.filter(id => C.SOUND_LIBRARY[id]));
  };
  async function loadTake(sound, name) {
    const queue = sound._decodeQueue;
    if (queue) {
      if (queue.busy < 4) queue.busy++;
      else await new Promise(resolve => queue.waiting.push(resolve));
    }
    try {
      const response = await sound._fetcher((C.audioUrl || (u => u))(DIR + name + '.ogg'));
      if (!response || response.ok === false) return null;
      return await sound.ctx.decodeAudioData(await response.arrayBuffer());
    } finally {
      if (queue?.waiting.length) queue.waiting.shift()();
      else if (queue) queue.busy--;
    }
  }
  /** Fetches, decodes and levels one library entry. Resolves when done (or failed). */
  S._loadSound = function (id) {
    const spec = C.SOUND_LIBRARY[id];
    this._files = this._files || {};
    this._loading = this._loading || {};
    if (!spec || !this.ctx || !this._fetcher) return Promise.resolve(null);
    if (this._files[id]) return Promise.resolve(this._files[id]);
    if (this._recentFiles && (!this.settings.master || !this.settings[C.soundGroup(id)]))
      return Promise.resolve(null);
    if (this._loading[id]) return this._loading[id];
    // Loudness of the generated sound this replaces.
    let target = 0.12;
    try {
      target = rms(sample.call(this, spec.like || id, 0, spec.hz).buffer) || target;
    } catch {}
    target *= spec.level || 1;
    this._loading[id] = Promise.all(
      spec.files.map(name =>
        loadTake(this, name)
          .then(buffer => {
            // A mastered take keeps its own level (see C.SPELL_SOUNDS).
            if (buffer && !spec.mastered) C.levelBuffer(buffer, target);
            return buffer;
          })
          .catch(() => null)
      )
    ).then(list => {
      const ok = list.filter(Boolean);
      if (ok.length && this.ctx) {
        this._files[id] = ok;
        remember(this, id);
      }
      return ok;
    }).finally(() => { delete this._loading[id]; });
    return this._loading[id];
  };
  /** Starts loading lazy entries ahead of need (a toll's peal, say). */
  S.prefetch = function (...ids) {
    for (const id of ids) if (!this._files?.[id]) this._loadSound(id);
  };
  /** Loads and levels every library file that is not lazy. Safe to call more than once. */
  S.loadLibrary = function (fetcher = globalThis.fetch) {
    if (this._libraryLoading || !this.ctx || !fetcher) return this._libraryLoading || null;
    this._fetcher = fetcher;
    const ids = test =>
      Object.entries(C.SOUND_LIBRARY)
        .filter(([, spec]) => test(spec))
        .map(([id]) => id);
    const first = ids(spec => !spec.lazy && !spec.deferred).map(id => this._loadSound(id));
    // The deferred takes (the spell sounds) follow once the first ones are in.
    this._libraryLoading = Promise.all(first)
      .then(() => Promise.all(ids(spec => spec.deferred && !spec.lazy).map(id => this._loadSound(id))))
      .then(() => this._files);
    return this._libraryLoading;
  };

  // Recorded files take the place of generated samples; generated stays the fallback.
  const sample = S._sample;
  S._sample = function (kind, variant = 0, frequency) {
    const spec = C.SOUND_LIBRARY[kind];
    // A request for a pitch (Sound.bell(f) in the story chords and generated music)
    // keeps the tuned generated bell.
    if (!(spec?.pitched && frequency)) {
      const snow =
          kind === 'step_earth' &&
          this._area &&
          C.SNOW_AREAS.test(this._area) &&
          this._files?.step_snow,
        files = snow || this._files?.[kind],
        take = snow ? C.SOUND_LIBRARY.step_snow : spec;
      if (files?.length) {
        remember(this, snow ? 'step_snow' : kind);
        // Never the same take twice in a row.
        let i = Math.floor(Math.random() * files.length);
        if (files.length > 1 && i === this._lastTake?.[kind]) i = (i + 1) % files.length;
        (this._lastTake ||= {})[kind] = i;
        const buffer = files[i],
          vary = take.vary ?? 0.03,
          cut = take.max && buffer.duration > take.max;
        return {
          buffer,
          duration: cut ? take.max : buffer.duration,
          release: cut ? take.release || 0.4 : 0.05,
          // A fixed pitch (`rate`) lets a shared take still sound like its owner.
          pitch: (take.rate || 1) * (1 + (Math.random() * 2 - 1) * vary),
          lowpass: take.lowpass || 0,
          // A mastered take plays at its own level, whatever the event's gain.
          level: take.mastered ? 1 / C.Sound.gainOf(kind) : 1
        };
      }
      if (spec && (spec.lazy || this._recentFiles)) this._loadSound(kind);
    }
    if (spec?.like) return sample.call(this, spec.like, variant, frequency || spec.hz);
    return sample.call(this, kind, variant, frequency || spec?.hz);
  };

  const play = S.play;
  S.play = function (id, position = 0) {
    const v = play.call(this, id, position),
      layers = C.SOUND_LAYERS[id];
    if (v && layers) {
      const opts = typeof position === 'object' && position ? position : { pan: position };
      for (const [layer, delay = 0, strength = 1] of layers)
        if (this._files?.[layer]?.length)
          play.call(this, layer, {
            ...opts,
            delay: (opts.delay || 0) + delay,
            strength: (opts.strength ?? 1) * strength
          });
        else this._loadSound(layer);
    }
    return v;
  };

  const init = S.init;
  S.init = function (...args) {
    const out = init.apply(this, args);
    if (this.ctx && !this._fetcher && typeof window !== 'undefined' && window.fetch) {
      this._fetcher = window.fetch.bind(window);
      this._recentFiles = new Set();
      this._decodeQueue = { busy: 0, waiting: [] };
    }
    return out;
  };

  // ---- Streams (music and recorded beds) ----------------------------------------
  // A track is a URL, or { url, gain } when it needs levelling.
  const spec = t => (typeof t === 'string' ? { url: t, gain: 1 } : t || null);
  /** The element for a URL, created once and routed to a bus; null without media. */
  function stream(sound, url, group) {
    if (typeof Audio === 'undefined' || !sound.ctx.createMediaElementSource) return null;
    sound._tracks = sound._tracks || new Map();
    let t = sound._tracks.get(url);
    if (!t) {
      const el = new Audio((C.audioUrl || (u => u))(url));
      el.loop = true;
      el.preload = 'auto';
      const node = sound.ctx.createMediaElementSource(el),
        gain = sound.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, sound.ctx.currentTime);
      node.connect(gain);
      gain.connect(sound.groups[group]);
      t = { url, el, node, gain, group, ready: false };
      el.onplaying = () => {
        t.ready = true;
      };
      // A file that cannot load is not asked for again; the generated sound returns.
      el.onerror = () => {
        (sound._failed ||= new Set()).add(url);
        if (sound._track === t) sound._musicTo(null);
        if (sound._bedTrack === t) sound._bedTo(null);
      };
      sound._tracks.set(url, t);
    }
    return t;
  }
  function fadeOut(sound, old, keep) {
    const now = sound.ctx.currentTime,
      fade = C.MUSIC_FADE;
    old.gain.gain.cancelScheduledValues?.(now);
    old.gain.gain.setTargetAtTime(0, now, fade / 4);
    old.wanted = false;
    clearTimeout(old.timer);
    old.timer = setTimeout(
      () => {
        if (!keep())
          try {
            old.el.pause();
          } catch {}
      },
      fade * 1000 + 200
    );
  }
  function fadeIn(sound, t, gain) {
    const now = sound.ctx.currentTime;
    clearTimeout(t.timer);
    t.gain.gain.cancelScheduledValues?.(now);
    t.gain.gain.setTargetAtTime(gain, now, C.MUSIC_FADE / 4);
    t.wanted = true;
    t.el.play()?.catch?.(() => {});
  }
  /**
   * The streams that should be heard but stand still: iPadOS refuses a play() outside a
   * touch for an element it has not heard before, and pauses every element when the game
   * goes to the background. S.wake starts them again at the next touch.
   */
  const stalled = sound => [...(sound._tracks?.values() || []), sound._hearth].filter(t => t?.wanted && t.el?.paused && !failed(sound, t));
  const failed = (sound, t) => !!t && !!sound._failed?.has(t.url);

  function trackFor(sound) {
    const scene = sound._scene && C.MUSIC_SCENES[sound._scene];
    if (scene) return spec(scene);
    const fight = sound.state === 'combat' || sound.state === 'boss';
    if (sound.state === 'boss' && C.MUSIC_LIBRARY.boss) return spec(C.MUSIC_LIBRARY.boss.explore);
    if (
      !fight &&
      sound.ctx &&
      sound._ritualUntil > sound.ctx.currentTime &&
      (!sound._ritualArea || sound._ritualArea === sound._area)
    )
      return spec(C.RITUAL_MUSIC.track);
    const area = C.MUSIC_AREAS.find(([re]) => re.test(sound._area || ''))?.[1],
      zone = villageZones[sound._musicZone],
      lib = C.MUSIC_LIBRARY[area || zone?.music] || C.MUSIC_LIBRARY[sound.profile];
    if (!lib) return null;
    return spec((fight && lib.combat) || lib.explore);
  }
  S._trackFor = function () {
    const t = trackFor(this);
    return failed(this, t) ? null : t;
  };
  /** Crossfades to a track (or to silence with null); a track left resumes where it was. */
  S._musicTo = function (track) {
    if (failed(this, track)) track = null;
    const url = track?.url || null;
    if (!this.ctx || (this._track?.url || null) === url) return;
    if (this._track) {
      const old = this._track;
      fadeOut(this, old, () => this._track === old);
    }
    this._track = null;
    if (!url) return;
    const t = stream(this, url, 'music');
    if (!t) return;
    fadeIn(this, t, track.gain ?? 1);
    this._track = t;
  };

  /** The recorded bed for the current zone, area or profile. */
  function bedKey(sound) {
    return (
      C.AMBIENCE_AREAS.find(([re]) => re.test(sound._area || ''))?.[1] ||
      villageZones[sound._musicZone]?.bed ||
      C.Sound.profiles[sound.profile]?.bed ||
      null
    );
  }
  /** Crossfades the recorded bed to `key`'s loop, or away with null. */
  S._bedTo = function (key) {
    if (!this.ctx) return;
    const choices = (C.AMBIENCE_BEDS[key] || []).filter(b => !this._failed?.has(b.url));
    if (key && key === this._bedKey && this._bedTrack && !failed(this, this._bedTrack)) return;
    this._bedKey = key;
    if (this._bedTrack) {
      const old = this._bedTrack;
      fadeOut(this, old, () => this._bedTrack === old);
    }
    this._bedTrack = null;
    if (!choices.length) {
      this._bedKey = null;
      this._unmuteBeds();
      return;
    }
    const b = choices[Math.floor(Math.random() * choices.length)],
      t = stream(this, b.url, 'ambient');
    if (!t) return;
    fadeIn(this, t, C.bedGain(b));
    this._bedTrack = t;
  };
  /** Generated beds come back while no recorded bed plays. */
  S._unmuteBeds = function () {
    if (!this.ctx) return;
    for (const b of this._beds)
      if (b.muted) {
        b.amp.gain.setTargetAtTime?.(0.24, this.ctx.currentTime, 0.6);
        b.muted = false;
      }
  };
  /** The generated bed fades once the recorded one is actually playing. */
  S._muteBeds = function () {
    if (!this._bedTrack?.ready || failed(this, this._bedTrack)) return;
    for (const b of this._beds)
      if (!b.muted) {
        b.amp.gain.setTargetAtTime?.(0.0001, this.ctx.currentTime, 0.6);
        b.muted = true;
      }
  };
  /** Now and then, a recorded call (a far bell, crows) over the bed. */
  S._call = function () {
    const now = this.ctx.currentTime,
      calls = C.AMBIENT_CALLS[this._bedKey || bedKey(this)];
    if (!calls) return;
    if (this._nextCall == null) {
      this._nextCall = now + calls[1] * 0.4;
      for (const kind of calls[0]) this.prefetch(kind);
      return;
    }
    if (now < this._nextCall || this.settings.ambient <= 0) return;
    const [kinds, low, high] = calls,
      kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (this._files?.[kind])
      this._voice(kind, { group: 'ambient', gain: 0.12, pan: Math.random() * 1.2 - 0.6 });
    else this.prefetch(kind);
    this._nextCall = now + low + Math.random() * (high - low);
  };

  const prepare = S.prepare;
  S.prepare = function (game) {
    this._musicZone = null;
    this._pendingMusicZone = null;
    if (this._recentFiles) {
      this._pinned = new Set();
      this._soundKit = null;
      this.pin(...C.SOUND_CORE);
    }
    return prepare.call(this, game);
  };

  const update = S.update;
  S.update = function (game, dt) {
    const area = game?.area;
    if (this._recentFiles && game?.player) {
      const { domain, secondary } = game.player;
      const kit = [area, domain, secondary, this.settings.master > 0 && this.settings.effects > 0].join(':');
      if (kit !== this._soundKit) {
        this._soundKit = kit;
        // The current kit stays pinned (the core too); the previous area's kit may go.
        this._pinned = new Set(C.SOUND_CORE.filter(id => C.SOUND_LIBRARY[id]));
        if (C.SNOW_AREAS.test(area)) this.pin('step_snow');
        for (const id of [domain, secondary]) if (id) this.pin(id, 'rite_' + id);
      }
    }
    if (area !== this._area) this._nextCall = null;
    this._area = area;
    updateMusicZone(this, game, dt);
    const out = update.call(this, game, dt);
    // Under a menu or a dialogue too: the track and the bed play on (ducked) and
    // still follow the area, so nothing stops or starts over when it closes.
    if (this.ctx) {
      this._musicTo(this._trackFor());
      this._bedTo(bedKey(this));
      this._muteBeds();
      this._call();
    }
    return out;
  };
  /**
   * Plays a screen's own music over the paused game: 'title', 'hearing', 'tolls',
   * or null to go back to the area's music.
   */
  S.scene = function (name = null) {
    this._scene = (name && C.MUSIC_SCENES[name] && name) || null;
    if (!this.ctx) return;
    this._mix();
    this._musicTo(this._trackFor());
  };
  /**
   * Holds the ritual score for the first seconds after a toll is rung, in `area`
   * (the toll's first floor) only: leaving it ends the ritual.
   */
  S.ritual = function (seconds = C.RITUAL_MUSIC.hold, area = null) {
    if (!this.ctx) return;
    this._ritualUntil = this.ctx.currentTime + seconds;
    this._ritualArea = area;
  };
  // A scene's music is not ducked by the pause it plays over.
  const mix = S._mix;
  S._mix = function () {
    const out = mix.call(this);
    if (this.ctx && this._scene && this.musicDuck)
      this.musicDuck.gain.setTargetAtTime?.(1, this.ctx.currentTime, 0.2);
    return out;
  };
  // Generated phrases rest while a recorded track plays.
  const phrase = S._phrase;
  // A Settings preview of the music lifts the recorded track itself (it plays on
  // under the menu) rather than laying a generated phrase over it.
  S._phrase = function (preview) {
    if (preview && this._track) return 6.4;
    if (!preview && this._track) {
      this.nextMusic = this.ctx.currentTime + 2;
      return this.nextMusic;
    }
    return phrase.call(this, preview);
  };
  /**
   * v0.24: wakes audio after a browser's autoplay block: resumes a suspended
   * context and plays the current track's element again if a scene (or the
   * unpaused game) wants it. Resolves to the context's state.
   */
  /** Whether a sound engine exists but is not running (review A-06). */
  C.soundNeedsWake = s =>
    !!s?.ctx && s.ctx.state !== 'closed' && (s.ctx.state !== 'running' || stalled(s).length > 0);
  S.wake = function () {
    if (!this.ctx) return Promise.resolve(null);
    const want = t => t && this._track === t && t.el?.paused;
    const replay = () => {
      const t = this._track;
      if (want(t)) t.el.play()?.catch?.(() => {});
      for (const other of stalled(this)) if (other !== t) other.el.play()?.catch?.(() => {});
    };
    let resumed = null;
    try {
      resumed = this.ctx.state !== 'running' ? this.ctx.resume?.() : null;
    } catch {}
    replay();
    return Promise.resolve(resumed)
      .catch(() => {})
      .then(() => {
        if (this.ctx.state === 'running') replay();
        return this.ctx.state;
      });
  };
  // A menu or a dialogue only ducks the recorded track (Sound#pause): it is never
  // paused, so closing goes on from the same place. One stopped from outside
  // (the browser) is picked up again where it was when the menu closes.
  const pause = S.pause;
  S.pause = function (value) {
    const out = pause.call(this, value);
    if (!value && this._track?.el?.paused === true)
      try {
        this._track.el.play()?.catch?.(() => {});
      } catch {}
    return out;
  };
})();
