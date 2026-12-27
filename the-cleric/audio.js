'use strict';
(() => {
  const C = Cleric,
    TAU = Math.PI * 2,
    RATE = 22050;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : a));
  const hash = s => {
    let h = 2166136261;
    for (const c of String(s)) {
      h ^= c.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  function random(seed) {
    let x = seed >>> 0;
    return () => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function normalize(a, peak = 0.88) {
    let p = 0,
      mean = 0;
    for (const x of a) {
      p = Math.max(p, Math.abs(x));
      mean += x;
    }
    mean /= a.length || 1;
    const gain = p > 0 ? peak / p : 1;
    for (let i = 0; i < a.length; i++) a[i] = (a[i] - mean) * gain;
    return a;
  }
  function fadeEdges(a, sr) {
    const edge = Math.min(Math.floor(sr * 0.008), Math.floor(a.length / 8));
    for (let i = 0; i < edge; i++) {
      const v = i / edge;
      a[i] *= v;
      a[a.length - 1 - i] *= v;
    }
    return a;
  }
  const durations = {
    melee_power: 0.48,
    melee_stun: 0.38,
    melee_sweep: 0.4,
    melee_whirlwind: 0.7,
    impact_flesh: 0.27,
    impact_bone: 0.24,
    impact_metal: 0.62,
    step_stone: 0.19,
    step_earth: 0.25,
    step_wood: 0.28,
    swing: 0.24,
    swing_heavy: 0.36,
    arrow: 0.21,
    chain: 0.56,
    roots: 0.7,
    stone: 0.5,
    guard: 0.22,
    guardhit: 0.48,
    parry: 0.85,
    hurt: 0.5,
    death: 1.1,
    bossdeath: 2.5,
    playerdeath: 2.8,
    chant: 1.5,
    rally: 1.6,
    healstart: 0.65,
    heal: 1.4,
    cancel: 0.24,
    warning: 0.55,
    sealer: 0.85,
    sealbreak: 1.6,
    light: 1.25,
    blood: 0.9,
    nature: 1.1,
    shadow: 1.5,
    blast: 1.2,
    bell: 3.8,
    quest: 2.4,
    // v0.24: a quest or objective completed (C.SOUND_LIBRARY.questDone).
    questDone: 2.9,
    level: 2.8,
    loot: 0.55,
    chest: 0.8,
    door: 1.3,
    paper: 0.35,
    water: 0.7,
    gear: 1.5,
    ui: 0.11,
    drip: 0.7,
    creak: 1.7,
    owl: 1.5,
    ember: 0.28,
    gutter: 1.15,
    drum: 0.6
  };
  const effectGains = {
    melee_power: 0.34,
    melee_stun: 0.3,
    melee_sweep: 0.25,
    melee_whirlwind: 0.27,
    impact_flesh: 0.65,
    impact_bone: 0.6,
    impact_metal: 0.52,
    swing: 0.2,
    swing_heavy: 0.34,
    step_stone: 0.18,
    step_earth: 0.2,
    step_wood: 0.2,
    guard: 0.19,
    guardhit: 0.5,
    parry: 0.52,
    hurt: 0.48,
    death: 0.36,
    bossdeath: 0.5,
    playerdeath: 0.44,
    healstart: 0.2,
    heal: 0.4,
    light: 0.43,
    blood: 0.43,
    nature: 0.4,
    shadow: 0.4,
    blast: 0.52,
    quest: 0.34,
    questDone: 0.36,
    level: 0.38,
    loot: 0.22,
    ui: 0.11,
    warning: 0.32,
    chain: 0.35,
    arrow: 0.23,
    roots: 0.38,
    chant: 0.3,
    drip: 0.13,
    creak: 0.15,
    owl: 0.13,
    ember: 0.08,
    gutter: 0.26,
    // v0.21 recorded events. Each borrows a generated neighbour (audio-library.js
    // `like`) until its files load.
    step_mud: 0.21,
    step_water: 0.19,
    impact_wood: 0.6,
    coffin: 0.3,
    door_close: 0.26,
    bell_rope: 0.3,
    bell_great: 0.3,
    bell_note: 0.22,
    bell_peal: 0.16,
    bell_funeral: 0.14,
    choir_light: 0.15,
    choir_dark: 0.15,
    vocal_ghoul: 0.3,
    vocal_skeleton: 0.28,
    vocal_skeleton_death: 0.3,
    vocal_wraith: 0.24,
    vocal_wraith_death: 0.26,
    vocal_boss: 0.4,
    // Mastered Undertoll calls keep their distant level in the ambience mix.
    amb_ut_call_casting_draft: 0.442,
    amb_ut_call_casting_hammer: 0.519,
    amb_ut_call_caverns_roots: 0.437,
    amb_ut_call_caverns_tremor: 0.458,
    amb_ut_call_cisterns_drop: 0.453,
    amb_ut_call_cisterns_gate: 0.458,
    amb_ut_call_ossuary_chain: 0.451,
    amb_ut_call_ossuary_drip: 0.456
  };
  // Measured levels and the corresponding playback gains for the v0.28 masters.
  C.RECORDED_AUDIO_LEVELS = {
    'audio/music/boss.ogg': { rms: 0.1363, peak: 0.624, gain: 0.698 },
    'audio/music/combat.mp3': { rms: 0.1179, peak: 0.619, gain: 0.785 },
    'audio/music/crypt.ogg': { rms: 0.0462, peak: 0.661, gain: 1.494 },
    'audio/music/village.ogg': { rms: 0.0933, peak: 0.900, gain: 0.834 },
    'audio/sfx/amb_fire_02.ogg': { rms: 0.0301, peak: 0.933 },
    'audio/sfx/amb_fire_crackle_01.ogg': { rms: 0.0255, peak: 0.904 }
  };
  // The eight bell-notes share one gain.
  const gainOf = id =>
    effectGains[id] ?? (id.startsWith('bell_note_') ? effectGains.bell_note : 0.32);
  const profiles = {
    village: {
      name: 'Bellhollow',
      bed: 'wind',
      room: 0.055,
      cutoff: 3800,
      detail: ['creak', 'bell', 'ember'],
      root: 50,
      phrase: 8.4
    },
    forest: {
      name: 'The woods',
      bed: 'forest',
      room: 0.08,
      cutoff: 2800,
      detail: ['roots', 'owl', 'creak'],
      root: 45,
      phrase: 9.2
    },
    crypt: {
      name: 'Burial chambers',
      bed: 'crypt',
      room: 0.35,
      cutoff: 3200,
      detail: ['drip', 'stone', 'creak'],
      root: 38,
      phrase: 7.8
    },
    mill: {
      name: 'The mill',
      bed: 'mill',
      room: 0.17,
      cutoff: 2400,
      detail: ['water', 'gear', 'chain'],
      root: 43,
      phrase: 7.4
    },
    monastery: {
      name: 'The monastery',
      bed: 'monastery',
      room: 0.42,
      cutoff: 3600,
      detail: ['bell', 'creak', 'chant'],
      root: 45,
      phrase: 8.6
    },
    sanctum: {
      name: 'The last bell',
      bed: 'sanctum',
      room: 0.48,
      cutoff: 3000,
      detail: ['bell', 'stone', 'chant'],
      root: 38,
      phrase: 7.8
    },
    inn: {
      name: 'The hearth',
      bed: 'hearth',
      room: 0.13,
      cutoff: 2400,
      detail: ['ember', 'creak', 'paper'],
      root: 50,
      phrase: 9.2
    },
    water: {
      name: 'Flooded stone',
      bed: 'water',
      room: 0.3,
      cutoff: 2500,
      detail: ['water', 'drip', 'stone'],
      root: 41,
      phrase: 8.6
    }
  };
  // Events added for recorded takes (v0.21) are generated as their nearest neighbour
  // when no file has loaded, so they are never silent.
  const SYNTH_ALIASES = {
    step_mud: 'step_earth',
    step_water: 'step_earth',
    step_snow: 'step_earth',
    impact_wood: 'impact_bone',
    coffin: 'chest',
    door_close: 'door',
    bell_rope: 'creak',
    choir_light: 'chant',
    choir_dark: 'chant',
    amb_bird: 'owl',
    vocal_boss: 'bossdeath',
    vocal_skeleton: 'impact_bone'
  };
  /** The generated sound an event uses. */
  // Boss cues (boss-sounds.js) are named boss_<type>_<cue>; without their files the
  // cue's generated neighbour plays.
  const BOSS_CUE_SYNTH = {
    intro: 'bossdeath',
    tell: 'warning',
    hurt: 'hurt',
    phase: 'bell',
    death: 'bossdeath'
  };
  const synthKind = kind =>
    SYNTH_ALIASES[kind] ||
    (kind.startsWith('boss_') && BOSS_CUE_SYNTH[kind.slice(kind.lastIndexOf('_') + 1)]) ||
    (kind.startsWith('bell_') || kind === 'amb_bell'
      ? 'bell'
      : kind.startsWith('vocal_')
        ? 'death'
        : kind);
  // These are generated recordings, reused by the engine. They contain transient,
  // resonant-body and noise components rather than one oscillator per game event.
  function renderSample(kind, options = {}) {
    kind = synthKind(kind);
    const sr = options.sampleRate || RATE,
      variant = options.variant || 0,
      rand = random(hash(kind) + variant * 1297),
      f = options.frequency || 146.83;
    const duration =
        options.duration ||
        (kind === 'pluck' ? 3.1 : kind === 'bow' ? 5.2 : durations[kind] || 0.4),
      a = new Float32Array(Math.ceil(duration * sr));
    let low = 0,
      previous = 0,
      phase = 0,
      delay,
      di = 0;
    if (kind === 'pluck') {
      delay = new Float32Array(Math.max(2, Math.floor(sr / f)));
      for (let i = 0; i < delay.length; i++) delay[i] = (rand() * 2 - 1) * 0.75;
    }
    for (let i = 0; i < a.length; i++) {
      const t = i / sr,
        n = rand() * 2 - 1;
      low += 0.09 * (n - low);
      const high = n - previous;
      previous = n;
      const body = (hz, d, amp = 1, offset = 0) =>
        t >= offset ? Math.sin(TAU * hz * (t - offset)) * Math.exp(-(t - offset) / d) * amp : 0;
      const burst = (at, len, amp = 1) => (t >= at ? n * Math.exp(-(t - at) / len) * amp : 0);
      let v = 0;
      if (kind === 'pluck') {
        const next = (di + 1) % delay.length,
          s = delay[di];
        delay[di] = (s + delay[next]) * 0.497;
        di = next;
        v = s * 0.75 + body(f, 0.24, 0.09) + body(f * 2.01, 0.12, 0.025) + burst(0, 0.007, 0.14);
      } else if (kind === 'bow' || kind === 'chant') {
        const hz = kind === 'chant' ? f * 0.75 : f,
          env = Math.min(1, t / 0.65) * Math.pow(Math.max(0, 1 - t / duration), 0.75);
        for (let h = 1; h <= 7; h++)
          v +=
            Math.sin(TAU * (hz * h + 0.12 * h) * t + Math.sin(t * 4.1) * 0.025 * h) *
            (h === 1 ? 0.4 : 0.17 / h);
        v = (v + low * 0.035) * env;
      } else if (kind.startsWith('impact_') || kind === 'guardhit' || kind === 'parry') {
        const metal = kind === 'impact_metal' || kind === 'guardhit' || kind === 'parry';
        if (metal) {
          const ratios = [1, 1.46, 2.17, 2.93, 4.13, 5.37],
            base = kind === 'parry' ? 310 : 178 + variant * 11;
          for (let h = 0; h < ratios.length; h++)
            v += body(base * ratios[h], 0.13 + 0.28 / (h + 1), 0.23 / (h + 1));
          v += burst(0, 0.008, 0.38) + body(67, 0.065, 0.25);
        } else if (kind === 'impact_bone')
          v =
            burst(0, 0.008, 0.62) +
            burst(0.018, 0.013, 0.18) +
            body(194, 0.045, 0.3) +
            body(431, 0.035, 0.18) +
            body(873, 0.021, 0.1) +
            body(78, 0.07, 0.25);
        else {
          phase += (TAU * (55 + 86 * Math.exp(-t * 35))) / sr;
          v =
            Math.sin(phase) * Math.exp(-t * 20) * 0.65 +
            low * Math.exp(-t * 35) * 1.9 +
            burst(0.014, 0.016, 0.13);
        }
      } else if (kind.startsWith('step_')) {
        const wood = kind === 'step_wood',
          earth = kind === 'step_earth',
          heel = earth ? 0.05 : 0.027,
          toe = earth ? 0.035 : 0.017;
        v =
          low * Math.exp(-t / heel) * (earth ? 2.4 : 1.1) +
          burst(0, earth ? 0.024 : 0.007, earth ? 0.14 : 0.27) +
          burst(0.065, toe, earth ? 0.2 : 0.12);
        v +=
          body(wood ? 136 : earth ? 61 : 96, wood ? 0.09 : 0.035, wood ? 0.38 : 0.2) +
          body(wood ? 354 : 247, 0.025, 0.06);
      } else if (kind.startsWith('melee_')) {
        const env = Math.pow(Math.sin((Math.PI * t) / duration), 1.8);
        if (kind === 'melee_power') v = low * env * 1.4 + body(61, 0.18, 0.35);
        else if (kind === 'melee_stun')
          v = low * env * 0.65 + body(285, 0.12, 0.25) + body(421, 0.18, 0.1);
        else if (kind === 'melee_sweep') v = (low * 0.8 + high * 0.15) * env;
        else v = (low * 0.85 + high * 0.12) * env * (0.65 + 0.35 * Math.cos(t * 32));
      } else if (['swing', 'swing_heavy', 'arrow', 'paper'].includes(kind)) {
        const env = Math.pow(Math.sin((Math.PI * t) / duration), kind === 'paper' ? 1.6 : 2.5);
        v = (kind === 'arrow' ? high * 0.16 : low) * (kind === 'swing_heavy' ? 1.4 : 1) * env;
        if (kind === 'paper') v += high * 0.05 * Math.pow(Math.sin(t * 49), 4) * env;
      } else if (['chain', 'gear', 'loot'].includes(kind)) {
        const count = kind === 'gear' ? 7 : kind === 'loot' ? 3 : 5;
        for (let j = 0; j < count; j++) {
          const at = j * (duration / (count + 1)),
            q = t - at;
          if (q >= 0)
            v +=
              Math.sin(TAU * (480 + j * 173 + variant * 13) * q) * 0.21 * Math.exp(-q * 32) +
              burst(at, 0.004, 0.3);
        }
        if (kind === 'gear') v += body(77, 0.42, 0.2) + low * Math.exp(-t * 4) * 0.35;
      } else if (['roots', 'stone', 'chest', 'door', 'creak'].includes(kind)) {
        const creak = kind === 'door' || kind === 'creak',
          env = Math.pow(Math.sin((Math.PI * t) / duration), creak ? 0.8 : 2);
        v =
          low * env * (creak ? 0.3 : 0.85) +
          burst(0, 0.013, 0.28) +
          body(kind === 'stone' ? 74 : 123, 0.12, 0.32);
        if (creak) {
          phase += (TAU * (110 + 23 * Math.sin(t * 4) + 9 * Math.sin(t * 13))) / sr;
          v +=
            (Math.sin(phase) * 0.12 +
              Math.sin(phase * 3.03) * 0.055 +
              Math.sin(phase * 5.12) * 0.022) *
            env;
        }
        if (kind === 'roots') for (let j = 0; j < 4; j++) v += burst(0.08 + j * 0.14, 0.01, 0.3);
      } else if (
        ['hurt', 'death', 'bossdeath', 'playerdeath', 'blood', 'blast', 'drum', 'warning'].includes(
          kind
        )
      ) {
        const long = kind.includes('death'),
          q = t % (kind === 'blood' ? 0.34 : 10),
          env = Math.exp(-q * (long ? 3 : kind === 'drum' ? 12 : 9));
        phase += (TAU * (32 + (long ? 48 : 82) * Math.exp(-q * 10))) / sr;
        v = Math.sin(phase) * env * 0.63 + low * env * (kind === 'blast' ? 2 : 0.65);
        if (long) v += Math.sin(TAU * 91 * t + Math.sin(t * 16) * 0.4) * Math.exp(-t * 3) * 0.13;
        if (kind === 'warning')
          v += Math.sin(TAU * 148 * t) * Math.pow(Math.sin((Math.PI * t) / duration), 2) * 0.16;
      } else if (['water', 'drip'].includes(kind)) {
        const count = kind === 'drip' ? 1 : 3;
        for (let j = 0; j < count; j++) {
          const q = t - j * 0.18;
          if (q >= 0) {
            v +=
              Math.sin(TAU * (780 + variant * 71) * (0.017 * Math.log(1 + q / 0.017))) *
                Math.exp(-q * 18) *
                0.5 +
              burst(j * 0.18, 0.018, 0.12);
          }
        }
      } else if (kind === 'owl') {
        const env = Math.pow(Math.sin((Math.PI * t) / duration), 3);
        v = (Math.sin(TAU * (234 + t * 12) * t) + Math.sin(TAU * 468 * t) * 0.13) * env * 0.4;
      } else if (kind === 'gutter') {
        // A candle guttering (the Short Candle): a breathy hiss that flutters as the
        // flame leans, a few wet sputters, and a soft low tone sinking as it dims.
        const env = Math.pow(Math.sin((Math.PI * t) / duration), 1.4),
          flutter = 0.55 + 0.45 * Math.sin(TAU * (7 + 5 * t) * t + variant),
          sink = 220 * Math.exp(-t * 1.1);
        v = high * 0.07 * env * flutter + low * 0.5 * env * flutter;
        v += Math.sin(TAU * (sink + 60) * t) * env * Math.exp(-t * 1.6) * 0.12;
        for (let j = 0; j < 3; j++) v += burst(0.12 + j * 0.27 + variant * 0.02, 0.012, 0.35);
      } else if (kind === 'ember')
        v = burst(0, 0.005, 0.7) + burst(0.035, 0.008, 0.22) + body(180, 0.016, 0.15);
      else if (kind === 'guard' || kind === 'ui' || kind === 'cancel')
        v =
          low * Math.exp(-t * 29) +
          body(kind === 'ui' ? 460 : 155, 0.02, 0.18) +
          burst(0, 0.003, 0.15);
      else if (kind === 'questDone') {
        // A falling peal (D5, A4, D4) over a swelling D major choir pad: the generated
        // stand-in for the recorded quest_done_01 stinger.
        const out = 1 - Math.min(1, Math.max(0, (t - 1.7) / (duration - 1.75)));
        for (const [hz, at, amp] of [
          [f * 4, 0, 0.5],
          [f * 3, 0.17, 0.5],
          [f * 2, 0.36, 0.75]
        ])
          for (const [k, r] of [1, 2.01, 2.76, 4.07].entries())
            v += body(hz * r, 0.9 / (1 + k * 0.6), amp / (1 + k * 1.2), at);
        const swell = Math.min(1, Math.max(0, (t - 0.12) / 0.75));
        for (const [r, amp] of [
          [1, 0.22],
          [1.26, 0.14],
          [1.5, 0.16],
          [2, 0.1]
        ])
          for (let h = 1; h <= 4; h++)
            v +=
              Math.sin(TAU * f * r * h * t + Math.sin(t * 5.2 + r) * 0.04 * h) *
              (amp / (h * h)) *
              swell * swell * (3 - 2 * swell);
        v = (v + low * 0.02 * swell) * out;
      } else {
        // Bells and spells share resonant materials, but use distinct spectral and
        // temporal envelopes. They are not the melody's former repeated sine beep.
        const bell = ['bell', 'rally', 'quest', 'level'].includes(kind),
          ratios = bell ? [1, 2.01, 2.76, 4.07, 5.43] : [1, 1.5, 2, 2.503];
        const base =
          kind === 'heal' || kind === 'healstart'
            ? 293.66
            : kind === 'light'
              ? 392
              : kind === 'shadow'
                ? 98
                : kind === 'nature'
                  ? 196
                  : kind === 'sealer'
                    ? 164.81
                    : f;
        const attack = bell ? 0.004 : kind === 'shadow' ? 0.2 : 0.06;
        for (let h = 0; h < ratios.length; h++) {
          const dec = bell ? (duration * 0.46) / (1 + h * 0.38) : duration * 0.3;
          v += body(base * ratios[h], dec, 0.35 / (1 + h * 0.85)) * Math.min(1, t / attack);
        }
        v += low * Math.exp(-t * 6) * (kind === 'sealbreak' ? 0.8 : 0.045);
        if (kind === 'nature') v += high * 0.05 * Math.pow(Math.sin((Math.PI * t) / duration), 2);
        if (kind === 'quest' || kind === 'level') {
          const at = kind === 'level' ? 0.35 : 0.22,
            q = t - at;
          if (q > 0) v += Math.sin(TAU * base * 1.5 * q) * Math.exp(-q * 2) * 0.19;
        }
      }
      a[i] = v;
    }
    normalize(a);
    fadeEdges(a, sr);
    return { sampleRate: sr, channels: [a], duration: a.length / sr };
  }
  function renderBed(theme, options = {}) {
    const sr = options.sampleRate || 11025,
      duration = options.duration || 6,
      rand = random(hash(theme) + 71),
      len = Math.ceil(sr * duration),
      channels = [];
    for (let ch = 0; ch < 2; ch++) {
      const a = new Float32Array(len);
      let brown = 0,
        pink = 0,
        last = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr,
          n = rand() * 2 - 1;
        brown = (brown + n * 0.018) * 0.997;
        pink += (n - pink) * 0.045;
        const breath =
          0.65 +
          0.18 * Math.sin(((TAU * t) / duration) * 2 + ch) +
          0.12 * Math.sin(((TAU * t) / duration) * 5 + 0.7 * ch);
        let v = brown * breath * 0.8 + pink * 0.03;
        if (theme === 'forest') v += pink * (0.09 + 0.06 * Math.pow(Math.sin(t * 1.3 + ch), 6));
        if (theme === 'mill' || theme === 'water') {
          v += pink * 0.43 + (n - last) * 0.017;
          v += Math.sin(TAU * 62 * t) * 0.016;
          if (theme === 'mill') {
            const wheel = Math.pow(Math.max(0, Math.sin(((TAU * t) / duration) * 7)), 13);
            v += wheel * (pink * 0.32 + Math.sin(TAU * 143 * t) * 0.03);
          }
        }
        if (theme === 'crypt')
          v =
            brown * 0.28 +
            pink * 0.012 +
            Math.sin(TAU * 37 * t + Math.sin(t * 0.27)) * 0.025 +
            Math.sin(TAU * 58 * t) * 0.012;
        if (theme === 'monastery' || theme === 'sanctum') {
          v = brown * 0.4 + pink * 0.014;
          const base = theme === 'sanctum' ? 41 : 55;
          v +=
            Math.sin(TAU * base * t + Math.sin(t * 0.23) * 0.13) * 0.022 +
            Math.sin(TAU * base * 1.5 * t) * 0.011;
        }
        if (theme === 'hearth') {
          const crack = Math.pow(Math.max(0, n), 14);
          v = brown * 0.28 + pink * 0.09 + crack * 0.07;
        }
        a[i] = v;
        last = n;
      }
      // Copy a crossfaded tail into the beginning. End and start meet without a click.
      const overlap = Math.min(Math.round(sr * 0.45), Math.floor(len / 8));
      for (let i = 0; i < overlap; i++) {
        const v = i / overlap;
        a[i] = a[len - overlap + i] * (1 - v) + a[i] * v;
      }
      const edge = (a[0] + a[len - 1]) * 0.5;
      a[0] = edge;
      a[len - 1] = edge;
      channels.push(a);
    }
    let peak = 0;
    for (const a of channels) for (const x of a) peak = Math.max(peak, Math.abs(x));
    const scale = 0.52 / Math.max(0.01, peak);
    for (const a of channels) for (let i = 0; i < a.length; i++) a[i] *= scale;
    return { sampleRate: sr, channels, duration: len / sr };
  }
  function renderImpulse(sr = RATE) {
    const rand = random(41278),
      length = Math.ceil(sr * 2.7),
      channels = [];
    for (let ch = 0; ch < 2; ch++) {
      const a = new Float32Array(length);
      let low = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sr;
        low += 0.32 * (rand() * 2 - 1 - low);
        a[i] = low * Math.exp(-t * 3.1) * Math.min(1, t / 0.016) * 0.32;
      }
      for (const [at, g] of [
        [0.041, 0.42],
        [0.073, 0.28],
        [0.113, 0.19],
        [0.173, 0.12]
      ])
        a[Math.floor((at + ch * 0.003) * sr)] += g;
      channels.push(a);
    }
    return { sampleRate: sr, channels, duration: 2.7 };
  }
  function profileFor(game) {
    const id = game.area || '',
      theme = game.map?.theme || 'village';
    const region = {
      ub_border: 'village',
      ub_forest: 'forest',
      ub_pass: 'village',
      ub_city: 'monastery',
      ub_marsh: 'water',
      ub_coast: 'water',
      // v0.25: the moor is open air; the bell pit is under the waterline.
      hm_fells: 'village',
      hm_abbey_depths: 'water'
    }[id];
    if (region) return region;
    if (id === 'inn') return 'inn';
    if (/cistern|marsh|drowned/.test(id)) return 'water';
    return profiles[theme] ? theme : 'crypt';
  }
  const WATER_FLOORS = /cistern|marshvault|floodworks|drowned|^ub_sunken/,
    MUD_GROUND = /^ub_marsh/;
  function surfaceFor(game) {
    const m = game.map || {},
      p = game.player || {},
      theme = m.theme || 'village';
    // Flooded floors splash; the open marsh is mud (both before the mill's planks,
    // since the cisterns and floodworks are built on the mill's tiles).
    if (WATER_FLOORS.test(game.area || '')) return 'water';
    if (MUD_GROUND.test(game.area || '')) return 'mud';
    if (theme === 'mill' || game.area === 'inn') return 'wood';
    if (theme === 'forest') return 'earth';
    if (theme === 'village') {
      const tile = m.ground?.[Math.floor(p.y)]?.[Math.floor(p.x)];
      return tile === 1 ? 'stone' : 'earth';
    }
    return 'stone';
  }
  function param(node, name, value, time, fade = 0.08) {
    const p = node?.[name];
    if (!p) return;
    if (p.setTargetAtTime) p.setTargetAtTime(value, time, fade);
    else if (p.setValueAtTime) p.setValueAtTime(value, time);
    else p.value = value;
  }
  function envelope(p, time, gain, attack, duration, release = 0.05) {
    p.setValueAtTime(0.0001, time);
    if (p.linearRampToValueAtTime) {
      p.linearRampToValueAtTime(gain, time + attack);
      p.setValueAtTime(gain, time + Math.max(attack, duration - release));
      p.linearRampToValueAtTime(0.0001, time + duration);
    } else {
      p.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + attack);
      p.exponentialRampToValueAtTime(0.0001, time + duration);
    }
  }
  /** Sounds that are voices (foe family calls, boss cues, the falling breath) play on the Voices bus. */
  C.VOICE_SOUND = /^(vocal_[a-z_]+|boss_[a-z0-9_]+_(intro|tell|hurt|phase|death)|death_breath)$/;
  // v0.24: stingers that duck the music under themselves (play()): the music bus
  // goes to `depth` × its usual level within `attack` (time constant, s), stays
  // there `hold` seconds, then returns over the usual 0.2 s.
  C.MUSIC_DUCK = {
    questDone: { depth: 0.6, hold: 1.9, attack: 0.06 },
    // Review A-03: a new level is heard over the music (the cue lasts 1.65 s).
    level: { depth: 0.6, hold: 1.5, attack: 0.05 },
    // v0.24 spell sounds (tools/make-spell-sfx.js): the big ones make a little room
    // in the music for their body, never more than about 3 dB.
    melee_whirlwind: { depth: 0.75, hold: 0.7, attack: 0.03 },
    light: { depth: 0.72, hold: 0.9, attack: 0.04 },
    blood: { depth: 0.72, hold: 0.9, attack: 0.04 },
    nature: { depth: 0.72, hold: 0.9, attack: 0.04 },
    shadow: { depth: 0.72, hold: 1, attack: 0.04 },
    rite_light: { depth: 0.7, hold: 1.3, attack: 0.04 },
    rite_blood: { depth: 0.7, hold: 1.3, attack: 0.04 },
    rite_nature: { depth: 0.7, hold: 1.3, attack: 0.04 },
    rite_shadow: { depth: 0.7, hold: 1.4, attack: 0.04 },
    technique_grand: { depth: 0.72, hold: 1.1, attack: 0.03 },
    canticle: { depth: 0.65, hold: 1.8, attack: 0.03 },
    rally: { depth: 0.72, hold: 1.2, attack: 0.04 },
    amen: { depth: 0.8, hold: 1.4, attack: 0.08 }
  };
  /** The bus a sound event plays on: 'voices' or 'effects'. */
  C.soundGroup = id => (C.VOICE_SOUND.test(String(id)) ? 'voices' : 'effects');
  /**
   * Gains of the music and ambience buses while a menu or a dialogue is open:
   * a gentle duck, never a stop (v0.24). A Settings preview of a bus lifts it to 1.
   */
  const MENU_DUCK = { music: 0.6, ambient: 0.6 };
  class Sound {
    constructor() {
      this.ctx = null;
      this.active = 0;
      this.settings = { master: 0.7, music: 0.32, effects: 0.75, ambient: 0.4, voices: 0.8 };
      this.state = 'village';
      this.paused = false;
      this.profile = null;
      this.lastArea = null;
      this.lastStep = 0;
      this.foot = 0;
      this.nextMusic = 0;
      this.nextAmb = 0;
      this.phrase = 0;
      this._voices = new Set();
      this._beds = [];
      this._cache = new Map();
      this._bedCache = new Map();
      this._idleToken = null;
      this._variants = {};
      this._recent = {};
      this._previewGroup = null;
      this._previewTimer = null;
      this._duckUntil = 0;
    }
    init() {
      try {
        if (!this.ctx) {
          const Context = window.AudioContext || window.webkitAudioContext;
          if (!Context) return false;
          this.ctx = new Context();
          this._buildGraph();
        }
        const resumed = this.ctx.resume();
        this.apply(this.settings);
        return resumed || true;
      } catch {
        return false;
      }
    }
    /** Silences the game while its tab is hidden; only what this paused is resumed. */
    hidden(hide) {
      if (!this.ctx) return;
      if (hide && this.ctx.state === 'running') {
        this._hushed = true;
        this.ctx.suspend()?.catch?.(() => {});
      } else if (!hide && this._hushed) {
        this._hushed = false;
        this.ctx.resume()?.catch?.(() => {});
      }
    }
    _buildGraph() {
      const c = this.ctx;
      this.master = c.createGain();
      if (c.createDynamicsCompressor) {
        this.limiter = c.createDynamicsCompressor();
        this.limiter.threshold.value = -7;
        this.limiter.knee.value = 9;
        this.limiter.ratio.value = 6;
        this.limiter.attack.value = 0.004;
        this.limiter.release.value = 0.16;
        this.master.connect(this.limiter);
        this.limiter.connect(c.destination);
      } else this.master.connect(c.destination);
      this.groups = {};
      for (const name of ['music', 'effects', 'ambient', 'voices']) this.groups[name] = c.createGain(); if (name === "music" && window.__eegReg) window.__eegReg(this.groups[name]); if (name === 'music' && window.__eegReg) window.__eegReg(this.groups[name]);
      this.musicDuck = c.createGain();
      this.ambientDuck = c.createGain();
      this.groups.effects.connect(this.master);
      // v0.23: foe calls and boss cues have their own bus (the Voices slider).
      this.groups.voices.connect(this.master);
      this.groups.music.connect(this.musicDuck);
      this.musicDuck.connect(this.master);
      this.groups.ambient.connect(this.ambientDuck);
      this.ambientDuck.connect(this.master);
      if (c.createConvolver) {
        this.room = c.createConvolver();
        this.room.buffer = this._buffer(renderImpulse());
        this.roomGain = c.createGain();
        this.roomFilter = c.createBiquadFilter();
        this.roomFilter.type = 'lowpass';
        this.roomFilter.frequency.value = 3200;
        this.room.connect(this.roomFilter);
        this.roomFilter.connect(this.roomGain);
        this.roomGain.connect(this.master);
        this.sends = [];
        for (const [bus, level] of [
          [this.groups.effects, 0.8],
          [this.groups.voices, 0.6],
          [this.musicDuck, 0.24],
          [this.ambientDuck, 0.12]
        ]) {
          const s = c.createGain();
          s.gain.value = level;
          bus.connect(s);
          s.connect(this.room);
          this.sends.push(s);
        }
      }
      this._mix();
    }
    _buffer(data) {
      const b = this.ctx.createBuffer(
        data.channels.length,
        data.channels[0].length,
        data.sampleRate
      );
      data.channels.forEach((a, i) => b.getChannelData(i).set(a));
      return b;
    }
    _sample(kind, variant = 0, frequency) {
      const base = kind === 'pluck' ? 110 : kind === 'bow' ? 55 : frequency,
        pitch = frequency && base ? frequency / base : 1;
      const key = kind + ':' + variant + ':' + (base || 0);
      if (this._cache.has(key)) return { ...this._cache.get(key), pitch };
      const data = renderSample(kind, { variant, frequency: base }),
        entry = { buffer: this._buffer(data), duration: data.duration };
      this._cache.set(key, entry);
      if (this._cache.size > 96) this._cache.delete(this._cache.keys().next().value);
      return { ...entry, pitch };
    }
    /** The music bus level the current state asks for (paused, boss, combat, calm). */
    _musicLevel() {
      return this.paused && this._previewGroup !== 'music'
        ? MENU_DUCK.music
        : this.state === 'boss'
          ? 0.8
          : this.state === 'combat'
            ? 0.68
            : 1;
    }
    _mix() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // A stinger's scheduled release (play()) gives way to the state's own level.
      this.musicDuck.gain.cancelScheduledValues?.(now);
      param(this.musicDuck, 'gain', this._musicLevel(), now, 0.2);
      param(
        this.ambientDuck,
        'gain',
        this.paused && this._previewGroup !== 'ambient'
          ? MENU_DUCK.ambient
          : this.state === 'boss'
            ? 0.62
            : 1,
        now,
        0.3
      );
      param(this.roomGain, 'gain', profiles[this.profile]?.room || 0.08, now, 0.6);
      param(this.roomFilter, 'frequency', profiles[this.profile]?.cutoff || 3200, now, 0.5);
    }
    apply(settings) {
      this.settings = { ...this.settings, ...settings };
      for (const key of ['master', 'music', 'effects', 'ambient', 'voices'])
        this.settings[key] = clamp(this.settings[key]);
      if (!this.ctx) return;
      param(this.master, 'gain', this.settings.master, this.ctx.currentTime, 0.04);
      for (const name of Object.keys(this.groups))
        param(this.groups[name], 'gain', this.settings[name], this.ctx.currentTime, 0.04);
      this._mix();
    }
    _voice(
      kind,
      {
        gain = 0.4,
        delay = 0,
        pan = 0,
        group = 'effects',
        variant = 0,
        frequency,
        rate = 1,
        attack = 0.002,
        distance = 0
      } = {}
    ) {
      if (!this.ctx || this.ctx.state !== 'running' || this.active >= 56) return null;
      const entry = this._sample(kind, variant, frequency),
        c = this.ctx,
        start = c.currentTime + Math.max(0, delay),
        source = c.createBufferSource(),
        amp = c.createGain(),
        panner = c.createStereoPanner?.();
      source.buffer = entry.buffer;
      rate *= entry.pitch || 1;
      if (source.playbackRate) source.playbackRate.value = rate;
      const duration = entry.duration / rate,
        attenuation = 1 / (1 + Math.pow(Math.max(0, distance) / 7, 1.5));
      // A take may ask for a low-pass (a drowned voice, say) between source and gain.
      const filter = entry.lowpass && c.createBiquadFilter ? c.createBiquadFilter() : null;
      if (filter) {
        filter.type = 'lowpass';
        filter.frequency.value = entry.lowpass;
        source.connect(filter);
        filter.connect(amp);
      } else source.connect(amp);
      // A take cut short (a capped recording) fades over its own release.
      const release = (entry.release || 0.05) / rate;
      // A mastered take (audio-library.js) carries its own level: `level` undoes the
      // event gain so the file plays exactly as loud as it was mastered.
      envelope(amp.gain, start, gain * attenuation * (entry.level || 1), attack, duration, release);
      if (panner) {
        panner.pan.value = clamp(pan, -0.9, 0.9);
        amp.connect(panner);
        panner.connect(this.groups[group]);
      } else amp.connect(this.groups[group]);
      const v = {
        source,
        amp,
        panner,
        filter,
        group,
        start,
        end: start + duration,
        stopped: false
      };
      this._voices.add(v);
      this.active++;
      const cleanup = () => {
        if (v.cleaned) return;
        v.cleaned = true;
        this._voices.delete(v);
        this.active = Math.max(0, this.active - 1);
        for (const n of [source, filter, amp, panner])
          try {
            n?.disconnect();
          } catch {}
      };
      v.cleanup = cleanup;
      source.onended = cleanup;
      source.start(start);
      source.stop(v.end + 0.025);
      return v;
    }
    _stop(v) {
      if (!v || v.cleaned) return;
      try {
        v.source.stop();
      } catch {}
      v.cleanup?.();
    }
    // The older methods remain available for integrations. Game sounds use samples.
    tone(
      freq,
      dur = 0.2,
      type = 'sine',
      gain = 0.1,
      delay = 0,
      pan = 0,
      group = 'effects',
      end = null
    ) {
      return this._voice(type === 'sine' ? 'bow' : 'pluck', {
        frequency: freq,
        gain,
        delay,
        pan,
        group,
        rate: clamp(3.1 / Math.max(0.1, dur), 0.25, 4)
      });
    }
    noise(dur = 0.12, gain = 0.15, low = 1000, pan = 0, group = 'effects', delay = 0) {
      return this._voice(low < 900 ? 'swing_heavy' : 'paper', {
        gain,
        pan,
        group,
        delay,
        rate: clamp(0.24 / dur, 0.25, 4)
      });
    }
    bell(f = 220, g = 0.1, group = 'effects', delay = 0, pan = 0) {
      return this._voice('bell', { frequency: f, gain: g, group, delay, pan });
    }
    play(id, position = 0) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      id = id === 'impact' ? 'impact_flesh' : id;
      const opts = typeof position === 'object' && position ? position : { pan: position },
        now = this.ctx.currentTime,
        minGap = id.startsWith('step_') ? 0.13 : id === 'ui' ? 0.05 : id === 'guard' ? 0.15 : 0.025;
      if (now - (this._recent[id] ?? -100) < minGap) return;
      this._recent[id] = now;
      const variant = (this._variants[id] || 0) % 4;
      this._variants[id] = variant + 1;
      const gain = gainOf(id) * clamp(opts.strength ?? 1, 0.1, 1.5),
        v = this._voice(id, {
          gain,
          group: C.soundGroup(id),
          variant,
          pan: opts.pan || 0,
          distance: opts.distance || 0,
          delay: opts.delay || 0,
          rate: id.startsWith('step_') ? 0.96 + variant * 0.026 : 1
        });
      if (
        ['impact_flesh', 'impact_bone', 'impact_metal', 'hurt', 'blast', 'bossdeath'].includes(
          id
        ) ||
        /^boss_.+_(intro|death)$/.test(id)
      ) {
        this._duckUntil = Math.max(this._duckUntil, now + 0.16);
        param(this.musicDuck, 'gain', 0.48, now, 0.014);
      }
      // A stinger lowers the music a little under itself; the music keeps playing.
      // The release is scheduled on the bus itself, so it comes back on time even
      // while a dialogue holds update(); any later _mix() takes over from it.
      const duck = C.MUSIC_DUCK[id];
      if (v && duck) {
        const level = this._musicLevel();
        this._duckUntil = Math.max(this._duckUntil, now + duck.hold);
        param(this.musicDuck, 'gain', level * duck.depth, now, duck.attack);
        param(this.musicDuck, 'gain', level, now + duck.hold, 0.2);
      }
      return v;
    }
    _bed(theme) {
      if (!this._bedCache.has(theme)) this._bedCache.set(theme, this._buffer(renderBed(theme)));
      return this._bedCache.get(theme);
    }
    prepare(game) {
      if (!this.ctx) return;
      for (const v of [...this._voices]) this._stop(v);
      this._recent = {};
      this.phrase = 0;
      this.lastArea = game?.area || null;
      this.lastStep = game?.player?.step || 0;
      this._setProfile(game ? profileFor(game) : 'village');
      for (const id of [
        'pluck',
        'bow',
        'impact_flesh',
        'impact_bone',
        'impact_metal',
        'step_stone',
        'step_earth',
        'step_wood',
        'swing',
        'guardhit',
        'heal'
      ])
        this._sample(id);
      if (window.requestIdleCallback) {
        if (this._idleToken) window.cancelIdleCallback?.(this._idleToken);
        const queue = [...new Set(Object.values(profiles).map(p => p.bed))].filter(
          id => !this._bedCache.has(id)
        );
        const work = deadline => {
          this._idleToken = null;
          if (!this.ctx || !queue.length) return;
          if (deadline.timeRemaining() > 28) this._bed(queue.shift());
          if (queue.length) this._idleToken = window.requestIdleCallback(work);
        };
        this._idleToken = window.requestIdleCallback(work);
      }
    }
    _setProfile(key) {
      if (this.profile === key) return;
      const c = this.ctx,
        now = c.currentTime;
      this.profile = key;
      const config = profiles[key] || profiles.crypt;
      for (const old of this._beds) {
        param(old.amp, 'gain', 0.0001, now, 0.45);
        try {
          old.source.stop(now + 2.5);
        } catch {}
      }
      // At most two beds can overlap. Rapid map changes cannot accumulate loops.
      while (this._beds.length > 1) {
        const old = this._beds.shift();
        try {
          old.source.stop();
        } catch {}
        old.cleanup();
      }
      const source = c.createBufferSource(),
        amp = c.createGain();
      source.buffer = this._bed(config.bed);
      source.loop = true;
      source.connect(amp);
      amp.gain.setValueAtTime(0.0001, now);
      param(amp, 'gain', 0.24, now, 0.6);
      amp.connect(this.groups.ambient);
      const bed = { source, amp, cleaned: false };
      bed.cleanup = () => {
        if (bed.cleaned) return;
        bed.cleaned = true;
        source.disconnect();
        amp.disconnect();
        this._beds = this._beds.filter(b => b !== bed);
      };
      source.onended = bed.cleanup;
      this._beds.push(bed);
      source.start(now);
      this.nextMusic = now + 0.1;
      this.nextAmb = now + 1.2;
      this._mix();
    }
    _phrase(preview = false) {
      const now = this.ctx.currentTime,
        p = profiles[this.profile] || profiles.village,
        combat = this.state === 'combat' || this.state === 'boss',
        boss = this.state === 'boss',
        step = combat ? 0.42 : 0.72,
        index = this.phrase++ % 4,
        roots = [0, -2, 3, -5],
        root = p.root + roots[index];
      const patterns = [
          [0, 7, 12, 15, 14, 7],
          [0, 12, 7, 10, 7, 3],
          [0, 7, 10, 12, 7, 2],
          [0, 3, 7, 12, 10, 7]
        ],
        notes = patterns[index];
      this._voice('bow', {
        frequency: midi(root - 12),
        gain: combat ? 0.15 : 0.12,
        group: 'music',
        attack: 0.25,
        pan: -0.12
      });
      this._voice('bow', {
        frequency: midi(root - 5),
        gain: 0.055,
        group: 'music',
        delay: 0.18,
        attack: 0.4,
        pan: 0.2
      });
      for (let i = 0; i < notes.length; i++)
        this._voice('pluck', {
          frequency: midi(root + notes[i]),
          gain: (i === 0 ? 0.21 : 0.14) * (combat ? 0.86 : 1),
          group: 'music',
          delay: 0.3 + i * step + (i % 2 ? 0.045 : 0),
          pan: i % 2 ? 0.24 : -0.23
        });
      if (combat)
        for (let i = 0; i < (boss ? 4 : 2); i++)
          this._voice('drum', {
            gain: boss ? 0.24 : 0.17,
            group: 'music',
            delay: i * 1.05,
            rate: i % 2 ? 0.82 : 1
          });
      if (!combat && index === 3) this.bell(midi(root + 12), 0.045, 'music', 4.9, 0.35);
      this.nextMusic = now + (boss ? 4.5 : combat ? 5.7 : p.phrase);
      return preview ? 6.4 : this.nextMusic;
    }
    _detail() {
      const p = profiles[this.profile] || profiles.crypt,
        index = Math.floor(Math.random() * p.detail.length),
        kind = p.detail[index],
        pan = Math.random() * 1.5 - 0.75;
      this._voice(kind, {
        group: 'ambient',
        gain: kind === 'bell' ? 0.1 : kind === 'chant' ? 0.065 : kind === 'stone' ? 0.06 : 0.13,
        variant: index,
        pan,
        frequency: this.profile === 'village' ? 146.83 : 73.42
      });
      this.nextAmb = this.ctx.currentTime + 3.5 + Math.random() * 5;
    }
    surfaceFor(game) {
      return surfaceFor(game);
    }
    /**
     * The music state for this moment: 'boss', 'combat', or the area's calm state
     * ('village' in a safe place, else 'explore').
     */
    _stateFor(game) {
      const calm = game.safe() ? 'village' : 'explore',
        // Review A-01: the music follows threat (a foe engaging, a blow either way),
        // not the regeneration stamp a Mend also sets.
        combat = game.time - (game.lastThreat ?? game.lastCombat) < 5;
      let state = combat ? 'combat' : calm;
      if (game.enemies.some(e => e.boss && e.active && e.hp > 0)) state = 'boss';
      // Review A-05: when the cleric has fallen the fight's music lets go; the
      // area's own music plays under "The vigil is not over".
      if (game.player && game.player.hp <= 0) state = calm;
      // Review A-04: when the boss falls and nothing else is fighting, go straight
      // to the area's music instead of five seconds of the combat track first.
      const fighting = game.enemies.some(e => e.active && e.hp > 0);
      if (this.state === 'boss' && state === 'combat' && !fighting) this._afterBoss = game.time;
      if (state === 'combat' && this._afterBoss !== undefined) {
        if (!fighting && game.time >= this._afterBoss && game.time - this._afterBoss < 6) state = calm;
        else this._afterBoss = undefined;
      }
      return state;
    }
    update(game, dt) {
      // A menu or a dialogue holds the game, not the music: phrases and ambience
      // go on being scheduled (lowered by _mix); only the cleric's steps wait.
      if (!this.ctx || this.ctx.state !== 'running') return;
      const held = this.paused || game.paused,
        now = this.ctx.currentTime,
        key = profileFor(game),
        state = this._stateFor(game);
      if (state !== this.state) {
        this.state = state;
        this.nextMusic = Math.min(this.nextMusic, now + 0.35);
        this._mix();
      }
      if (this.lastArea !== game.area) {
        this.lastArea = game.area;
        this.lastStep = game.player.step || 0;
      }
      this._setProfile(key);
      if (now >= this._duckUntil && this._duckUntil) {
        this._duckUntil = 0;
        this._mix();
      }
      const stride = game.player.step || 0;
      if (!held && game.player.moving && stride - this.lastStep > 0.9) {
        this.lastStep = stride;
        this.foot++;
        this.play('step_' + surfaceFor(game), {
          pan: this.foot % 2 ? 0.045 : -0.045,
          strength: 0.92 + (this.foot % 3) * 0.05
        });
      }
      if (now >= this.nextMusic && this.settings.music > 0) this._phrase();
      if (now >= this.nextAmb && this.settings.ambient > 0) this._detail();
    }
    /**
     * Marks a menu or a dialogue over the game. Music and ambience go on, ducked
     * to MENU_DUCK; nothing is stopped or rescheduled. Closing ends any Settings
     * preview and lifts the duck.
     */
    pause(value) {
      const v = !!value;
      if (this.paused === v) return;
      this.paused = v;
      if (!this.ctx) return;
      if (!v) {
        for (const voice of [...this._voices]) if (voice.preview) this._stop(voice);
        if (this._previewTimer) clearTimeout(this._previewTimer);
        this._previewGroup = null;
      }
      this._mix();
    }
    preview(kind = 'combat', game = null) {
      const ready = this.init(),
        run = () => {
          if (!this.ctx || this.ctx.state !== 'running') return;
          if (game) this._setProfile(profileFor(game));
          for (const v of [...this._voices])
            if (v.preview || (kind === 'music' && v.group === 'music')) this._stop(v);
          const existing = new Set(this._voices);
          this._previewGroup = kind === 'music' ? 'music' : kind === 'ambience' ? 'ambient' : null;
          if (this._previewTimer) clearTimeout(this._previewTimer);
          this._mix();
          if (kind === 'music') this._phrase(true);
          else if (kind === 'ambience') {
            const key = this.profile || 'crypt';
            this._setProfile(key);
            const p = profiles[key];
            for (let i = 0; i < 3; i++)
              this._voice(p.detail[i % p.detail.length], {
                group: 'ambient',
                gain: 0.18,
                delay: i * 1.4,
                pan: i % 2 ? 0.5 : -0.4,
                frequency: 110
              });
          } else {
            const sequence =
              kind === 'magic'
                ? [
                    ['healstart', 0],
                    ['heal', 0.6],
                    ['light', 2.1],
                    ['blood', 3.4],
                    ['nature', 4.6],
                    ['shadow', 5.9]
                  ]
                : [
                    ['step_stone', 0],
                    ['swing', 0.5],
                    ['impact_flesh', 0.7],
                    ['swing_heavy', 1.5],
                    ['impact_metal', 1.75],
                    ['guardhit', 2.6],
                    ['parry', 3.4],
                    ['impact_bone', 4.3]
                  ];
            for (const [id, delay] of sequence)
              this._voice(id, {
                gain: gainOf(id),
                delay,
                pan: id === 'parry' ? 0.35 : id === 'impact_bone' ? -0.35 : 0
              });
          }
          for (const v of this._voices) if (!existing.has(v)) v.preview = true;
          this._previewTimer = setTimeout(() => {
            this._previewGroup = null;
            this._mix();
          }, 8000);
          this._previewTimer.unref?.();
        };
      if (ready && typeof ready.then === 'function') ready.then(run).catch(() => {});
      else run();
    }
    dispose() {
      if (this._idleToken) window.cancelIdleCallback?.(this._idleToken);
      if (this._previewTimer) clearTimeout(this._previewTimer);
      for (const v of [...this._voices]) this._stop(v);
      for (const b of [...this._beds]) {
        try {
          b.source.stop();
        } catch {}
        b.cleanup();
      }
      for (const n of [
        ...Object.values(this.groups || {}),
        this.musicDuck,
        this.ambientDuck,
        ...(this.sends || []),
        this.room,
        this.roomFilter,
        this.roomGain,
        this.master,
        this.limiter
      ])
        try {
          n?.disconnect();
        } catch {}
      this._cache.clear();
      this._bedCache.clear();
      const context = this.ctx;
      this.ctx = null;
      this.active = 0;
      this.profile = null;
      context?.close?.();
    }
  }
  Sound.profileFor = profileFor;
  Sound.surfaceFor = surfaceFor;
  Sound.synthKind = synthKind;
  Sound.effectGains = effectGains;
  /** The event gain play() gives a sound kind. */
  Sound.gainOf = gainOf;
  Sound.profiles = profiles;
  Sound.MENU_DUCK = MENU_DUCK;
  C.AudioSynth = { sampleRate: RATE, renderSample, renderBed, renderImpulse, profiles };
  C.Sound = Sound;
})();
