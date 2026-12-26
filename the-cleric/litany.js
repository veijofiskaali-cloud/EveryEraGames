'use strict';
// Litanies, longer techniques and canticles: the cleric's combo system.
//
// A litany is an unbroken run of blows. Every action that lands (a mace strike
// that hits, a prayer that hurts, a perfect guard) adds to it while the next one
// follows within the litany window. Its length climbs through five verses; each
// verse strengthens every blow and brightens the cleric. When the litany ends on
// its own the cleric says "Amen" and the run returns devotion. Taking a wound
// drops it one verse.
//
// Techniques (melee-flow.js) are hidden sequences of actions. The longer the
// sequence, the higher its rank (Lesser, Greater, Grand) and the stronger and
// showier its payoff. This file adds the longer ones, some of which weave prayers
// and Mend between the blows.
//
// Canticles are combos of combos: certain techniques performed one after another
// within the canticle window. They are hidden too, remembered in the save
// (player.canticles), and are the strongest things a cleric can do.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---- Tuning ---------------------------------------------------------------------
  C.LITANY = {
    /** Seconds after a counted blow in which the next one continues the litany. */
    window: 2.6,
    /** Blows needed for verses I to V. */
    verses: [5, 10, 18, 28, 40],
    /** Damage added per verse (verse V: +25%). */
    damage: 0.05,
    /** Devotion returned per blow when the litany ends on its own, and its cap. */
    amenFaith: 1.1,
    amenFaithMax: 45,
    /** Shortest litany that earns an Amen. */
    amenMin: 5,
    /** Extra blows a technique adds per step of its sequence, and a canticle adds. */
    techniqueBlows: 1,
    canticleBlows: 6,
    /** Time runs at this rate during a hit-stop. */
    stopRate: 0.15
  };
  /** Seconds between techniques for them to count as one canticle. */
  C.CANTICLE_WINDOW = 5;
  C.VERSE_COLORS = ['#d9cbb0', '#e6c97f', '#f2d58c', '#ffe3a3', '#fff6dc'];
  C.VERSE_NUMERALS = ['I', 'II', 'III', 'IV', 'V'];

  // ---- Longer techniques ------------------------------------------------------------
  // Tokens: fast, fast:<string move>, power, stun, sweep, whirlwind, guard (a perfect
  // guard), prayer (first prayer), rite (second prayer), mend. Every sequence ends on
  // a mace blow, where the technique strikes.
  Object.assign(C.TECHNIQUES, {
    lauds: { name: 'Lauds', seq: ['prayer', 'fast', 'fast'], color: '#ffe7a6' },
    shepherds_crook: {
      name: 'The Shepherd’s Crook',
      seq: ['stun', 'sweep', 'power'],
      color: '#d8c79a'
    },
    vespers: { name: 'Vespers', seq: ['stun', 'fast', 'fast', 'power'], color: '#ffb877' },
    compline: { name: 'Compline', seq: ['mend', 'fast', 'fast', 'power'], color: '#bfe3ee' },
    kyrie: { name: 'Kyrie', seq: ['sweep', 'fast', 'fast', 'whirlwind'], color: '#d9c6ff' },
    matins: {
      name: 'Matins',
      seq: ['guard', 'fast', 'stun', 'fast', 'power'],
      color: '#ffd27a'
    },
    gloria: {
      name: 'Gloria',
      seq: ['prayer', 'fast', 'sweep', 'fast', 'whirlwind'],
      color: '#fff1b8'
    },
    requiem: {
      name: 'Requiem',
      seq: ['fast:overhead', 'stun', 'sweep', 'power', 'prayer', 'whirlwind'],
      color: '#cfe6ff'
    }
  });
  Object.assign(C.TECHNIQUE_TUNING, {
    lauds: { lances: 3, spread: 0.42, length: 4.2, width: 0.55, damage: 0.8, mark: 4 },
    shepherds_crook: { radius: 3.6, pull: 1.4, damage: 0.9 },
    vespers: { maces: 3, every: 0.17, damage: 0.65, blast: 1.8, blastDamage: 0.9, stagger: 0.6 },
    compline: { heal: 0.35, radius: 3.2, slow: 3, faith: 12 },
    kyrie: { maces: 4, radius: 1.7, time: 4, damage: 0.4, rehit: 0.45, reach: 0.65 },
    matins: { rings: 3, every: 0.38, radius: 3.3, damage: 0.75, stagger: 0.55 },
    gloria: { radius: 4.6, damage: 1, mark: 6, faith: 25, ward: 15 },
    requiem: { radius: 5.6, damage: 1.25, undead: 1.5, delay: 0.55 }
  });
  /**
   * Hints shown for techniques not yet found, in the Book of Hours. Names stay
   * hidden until a technique is performed.
   */
  C.TECHNIQUE_RIDDLES = {
    tolling_bell: 'When the string closes on its heaviest note, answer it with weight.',
    pilgrims_cross: 'Still the sinner, then lay the weight of the road upon them.',
    reapers_circle: 'Open the arc, then close the circle.',
    answering_stroke: 'Meet the blow perfectly, and answer at once.',
    bellfall: 'Turn the world around you, then bring the bell down.',
    hollow_echo: 'A quick word, a silence, a quick word: the crypt answers twice.',
    lauds: 'Pray first, then two quick strokes to praise the morning.',
    shepherds_crook: 'Still one, gather the flock with a wide arc, then strike them as one.',
    vespers: 'At evening: silence the foe, two quick strokes, then the heavy bell.',
    compline: 'Mend before night, two quick strokes, then the heavy bell.',
    kyrie: 'Sweep, two quick strokes, then turn the full circle, and the maces keep turning.',
    matins:
      'Before dawn: a perfect guard, a quick stroke, silence, a quick stroke, the heavy bell.',
    gloria: 'Pray, strike, sweep, strike and turn: the light answers from every side.',
    requiem:
      'Finish the string, then silence, sweep, weight, prayer and the last turn. The buried rise to help.'
  };
  /** Human words for sequence tokens, for the Book of Hours. */
  C.TECHNIQUE_STEP_NAMES = {
    fast: 'Fast',
    'fast:overhead': 'Fast string finisher',
    power: 'Power',
    stun: 'Stun',
    sweep: 'Sweep',
    whirlwind: 'Whirlwind',
    guard: 'Perfect guard',
    prayer: 'First prayer',
    rite: 'Second prayer',
    mend: 'Mend'
  };

  // ---- Canticles ----------------------------------------------------------------------
  // `seq` lists technique ids; 'rank:N' is any technique of N or more steps and '*'
  // any technique. `distinct` asks for different techniques, `separate` for
  // techniques that share no action (a technique fired on the way through a longer
  // one does not count towards these).
  C.CANTICLES = {
    harvest_bell: {
      name: 'The Harvest Bell',
      seq: ['reapers_circle', 'bellfall'],
      color: '#ffcf7e',
      riddle: 'Close the Reaper’s Circle, then let the bell fall.'
    },
    great_peal: {
      name: 'The Great Peal',
      seq: ['tolling_bell', 'bellfall'],
      color: '#ffd98f',
      riddle: 'Toll the bell, then let it fall.'
    },
    unbroken_vigil: {
      name: 'The Unbroken Vigil',
      seq: ['answering_stroke', 'answering_stroke'],
      color: '#ffffff',
      riddle: 'Answer twice, and do not break.'
    },
    divine_office: {
      name: 'The Divine Office',
      seq: ['vespers', 'compline'],
      color: '#c9dcff',
      riddle: 'Keep the evening hour, then the night hour.'
    },
    litany_of_saints: {
      name: 'The Litany of Saints',
      seq: ['*', '*', '*'],
      distinct: true,
      separate: true,
      color: '#f6e7c1',
      riddle: 'Three different techniques, each following the last.'
    },
    te_deum: {
      name: 'Te Deum',
      seq: ['rank:4', 'rank:5'],
      separate: true,
      color: '#fff8e0',
      riddle: 'A greater technique, then a grand one.'
    }
  };
  C.CANTICLE_TUNING = {
    harvest_bell: { radius: 4.4, pull: 1, damage: 2.2, stagger: 1 },
    great_peal: { bells: 3, every: 0.3, offset: 1.8, radius: 2.6, damage: 1.4, stun: 1 },
    unbroken_vigil: { radius: 4, ward: 30, interrupt: 1.5, push: 1.6 },
    divine_office: { radius: 3.4, time: 6, every: 0.5, damage: 0.3, heal: 0.02, slow: 1 },
    litany_of_saints: { saints: 3, spacing: 2.2, radius: 2.3, delay: 0.3, damage: 1.5 },
    te_deum: { radius: 7, delay: 0.35, damage: 2.5, boss: 0.5 }
  };
  C.CANTICLE_STOP = 0.36;

  // ---- State --------------------------------------------------------------------------
  function litany(g) {
    return (g.litany ||= {
      count: 0,
      verse: 0,
      last: -99,
      techs: [],
      queue: [],
      banner: null,
      orbit: null,
      office: null
    });
  }
  C.litanyState = litany;
  const verseOf = n => C.LITANY.verses.filter(v => n >= v).length;
  function enemiesWithin(g, r, centre = g.player) {
    return g.enemies.filter(e => e.hp > 0 && dist(e, centre) <= r && g.los(g.player, e));
  }
  function later(g, delay, run) {
    litany(g).queue.push({ at: g.time + delay, run });
  }
  function banner(g, title, rank, color, total = 1.9) {
    litany(g).banner = { title, rank, color, life: total, total };
  }
  function burst(g, id, x, y, r, extra = {}) {
    const life = extra.life || 0.9;
    g.fx.push({
      type: 'technique',
      technique: id,
      x,
      y,
      r,
      face: g.player.attackFace ?? g.player.face,
      life,
      total: life,
      color: (C.TECHNIQUES[id] || C.CANTICLES[id])?.color || '#fff2c8',
      ...extra
    });
  }
  function push(g, e, from, k) {
    const d = dist(e, from) || 1,
      nx = e.x + ((e.x - from.x) / d) * k,
      ny = e.y + ((e.y - from.y) / d) * k;
    if (!e.boss && C.canStand(g.map, nx, ny)) {
      e.x = nx;
      e.y = ny;
    }
  }
  function stagger(e, t) {
    if (e.hp > 0) e.stagger = Math.max(e.stagger || 0, e.boss ? Math.min(0.25, t) : t);
  }

  /** Adds blows to the litany; announces a new verse. */
  G.litanyBlow = function (n = 1) {
    const L = litany(this);
    if (this.time - L.last > C.LITANY.window && L.count) amen(this);
    const before = L.verse;
    L.count += n;
    L.last = this.time;
    L.verse = verseOf(L.count);
    if (L.verse > before) {
      const p = this.player;
      this.fx.push({
        type: 'verse',
        x: p.x,
        y: p.y,
        verse: L.verse,
        life: 0.9,
        total: 0.9,
        color: C.VERSE_COLORS[L.verse - 1]
      });
      this.audio?.bell?.(196 * Math.pow(1.26, L.verse - 1), 0.07);
      this.sound('verse');
    }
    return L.count;
  };
  /** The litany ends on its own: its length returns devotion. */
  function amen(g) {
    const L = litany(g),
      p = g.player;
    if (L.count >= C.LITANY.amenMin) {
      const gain = Math.min(
        C.LITANY.amenFaithMax,
        Math.round(L.count * C.LITANY.amenFaith * (g.ledgerBonus?.('amen') ?? 1))
      );
      p.faith = Math.min(g.maxFaith(), p.faith + gain);
      g.float(p, 'AMEN · +' + gain, C.VERSE_COLORS[Math.max(0, L.verse - 1)]);
      g.fx.push({
        type: 'amen',
        x: p.x,
        y: p.y,
        count: L.count,
        verse: L.verse,
        life: 1.2,
        total: 1.2,
        color: C.VERSE_COLORS[Math.max(0, L.verse - 1)]
      });
      g.sound('amen');
    }
    if (L.count > (p.bestLitany || 0)) p.bestLitany = L.count;
    L.count = 0;
    L.verse = 0;
  }
  /** A wound drops the litany one verse. */
  function falter(g) {
    const L = litany(g);
    if (!L.count) return;
    if (L.count > (g.player.bestLitany || 0)) g.player.bestLitany = L.count;
    const v = Math.max(0, L.verse - 1),
      was = L.verse;
    L.count = v ? C.LITANY.verses[v - 1] : 0;
    L.verse = v;
    L.faltered = g.time;
    // Only a litany that had reached a verse is worth announcing.
    if (was)
      g.float(g.player, L.count ? 'VERSE ' + C.VERSE_NUMERALS[v - 1] : 'LITANY BROKEN', '#b9a58a');
  }

  // Every blow is stronger in a high verse.
  const damage = G.damage;
  G.damage = function () {
    return damage.call(this) * (1 + litany(this).verse * C.LITANY.damage);
  };

  // An action counts as a blow when it hurts something.
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    const before = e.hp,
      out = hurtEnemy.call(this, e, n, type);
    if (this._litanyAction) {
      this._litanyAction.landed = true;
      this._litanyAction.dealt += Math.max(0, before - e.hp);
    }
    return out;
  };
  function counted(g, run) {
    const outer = g._litanyAction,
      action = (g._litanyAction = { landed: false, dealt: 0 }),
      fxBefore = g.fx.length;
    try {
      return run(action);
    } finally {
      g._litanyAction = outer;
      if (action.landed && !outer) {
        g.litanyBlow(1);
        const verse = litany(g).verse;
        if (verse) for (const f of g.fx.slice(fxBefore)) if (f.type === 'swing') f.verse = verse;
      }
    }
  }
  const maceImpact = G.maceImpact;
  G.maceImpact = function () {
    return counted(this, () => maceImpact.call(this));
  };
  const skill = G.skill;
  G.skill = function (which) {
    return counted(this, () => skill.call(this, which));
  };

  // A perfect guard is a blow; a wound drops a verse.
  const takeDamage = G.takeDamage;
  G.takeDamage = function (...args) {
    const p = this.player,
      hp = p.hp,
      fxBefore = this.fx.length,
      out = takeDamage.apply(this, args);
    if (this.fx.slice(fxBefore).some(f => f.type === 'guard' && f.perfect)) this.litanyBlow(1);
    else if (p.hp < hp) falter(this);
    return out;
  };

  // ---- Technique and canticle hooks -------------------------------------------------
  const fitsCanticle = (want, id) =>
    want === '*'
      ? true
      : want.startsWith('rank:')
        ? (C.TECHNIQUES[id]?.seq.length || 0) >= Number(want.slice(5))
        : want === id;
  function matchCanticle(techs) {
    let best = null,
      score = -1;
    for (const [id, cant] of Object.entries(C.CANTICLES)) {
      const n = cant.seq.length;
      if (techs.length < n) continue;
      const tail = techs.slice(-n);
      let ok = tail.every((h, i) => fitsCanticle(cant.seq[i], h.id));
      for (let i = 1; i < n && ok; i++)
        if (tail[i].t - tail[i - 1].t > C.CANTICLE_WINDOW) ok = false;
      if (ok && cant.distinct && new Set(tail.map(h => h.id)).size < n) ok = false;
      if (ok && cant.separate)
        for (let i = 1; i < n && ok; i++) if (!(tail[i].start > tail[i - 1].t)) ok = false;
      if (!ok) continue;
      // Named techniques outrank ranks, ranks outrank wildcards; then length.
      const s =
        cant.seq.reduce((a, w) => a + (w === '*' ? 0 : w.startsWith('rank:') ? 5 : 10), 0) + n;
      if (s > score) {
        best = id;
        score = s;
      }
    }
    return best;
  }
  function discoverCanticle(g, id) {
    const p = g.player,
      cant = C.CANTICLES[id];
    p.canticles ||= [];
    if (!p.canticles.includes(id)) {
      p.canticles.push(id);
      g.toast('Canticle discovered', cant.name);
      g.sound('discover');
      g.record('Canticle discovered: ' + cant.name);
      g.emit('save');
    }
  }
  G.onTechnique = function (id, primary, start = this.time) {
    const L = litany(this),
      rank = C.techniqueRank(id),
      steps = C.TECHNIQUES[id].seq.length;
    this.litanyBlow(steps * C.LITANY.techniqueBlows);
    this.hitStop = Math.max(this.hitStop || 0, rank.stop);
    if (steps >= 4) this.hitShake = Math.max(this.hitShake || 0, 0.06 + steps * 0.02);
    banner(this, C.TECHNIQUES[id].name, rank.rank + ' technique', C.TECHNIQUES[id].color);
    // v0.24: a struck bell for every technique, one peal per rank.
    this.sound('technique_' + rank.rank.toLowerCase());
    L.techs.push({ id, t: this.time, start });
    if (L.techs.length > 6) L.techs.shift();
    const cant = matchCanticle(L.techs);
    if (cant) {
      L.techs = [];
      discoverCanticle(this, cant);
      this.litanyBlow(C.LITANY.canticleBlows);
      this.hitStop = Math.max(this.hitStop || 0, C.CANTICLE_STOP);
      this.hitShake = Math.max(this.hitShake || 0, 0.2);
      banner(this, C.CANTICLES[cant].name, 'Canticle', C.CANTICLES[cant].color, 2.6);
      L.flash = { color: C.CANTICLES[cant].color, life: 0.6, total: 0.6 };
      this.sound('canticle');
      canticles[cant](this);
    }
  };

  // ---- Technique payoffs --------------------------------------------------------------
  const T = C.TECHNIQUE_TUNING,
    effects = C.TECHNIQUE_EFFECTS;
  Object.assign(effects, {
    lauds(g) {
      const t = T.lauds,
        p = g.player,
        face = p.attackFace,
        hit = new Set();
      for (let i = 0; i < t.lances; i++) {
        const a = face + (i - (t.lances - 1) / 2) * t.spread,
          ux = Math.cos(a),
          uy = Math.sin(a);
        for (const e of enemiesWithin(g, t.length)) {
          const along = (e.x - p.x) * ux + (e.y - p.y) * uy,
            across = Math.abs((e.x - p.x) * uy - (e.y - p.y) * ux);
          if (along > 0 && across <= t.width && !hit.has(e)) {
            hit.add(e);
            g.hurtEnemy(e, g.damage() * t.damage, 'light');
            if (e.hp > 0) e.mark = Math.max(e.mark || 0, t.mark);
          }
        }
      }
      g.sound('light');
      burst(g, 'lauds', p.x, p.y, t.length, { life: 0.75 });
    },
    shepherds_crook(g, primary) {
      const t = T.shepherds_crook,
        p = g.player,
        at = primary || {
          x: p.x + Math.cos(p.attackFace) * 1.2,
          y: p.y + Math.sin(p.attackFace) * 1.2
        };
      for (const e of enemiesWithin(g, t.radius)) {
        if (e === primary) continue;
        const d = dist(e, at);
        if (d > 0.9 && !e.boss) {
          const k = Math.min(t.pull, d - 0.8),
            nx = e.x + ((at.x - e.x) / d) * k,
            ny = e.y + ((at.y - e.y) / d) * k;
          if (C.canStand(g.map, nx, ny)) {
            e.x = nx;
            e.y = ny;
          }
        }
        g.hurtEnemy(e, g.damage() * t.damage, 'mace');
        if (e.hp > 0) e.exposed = Math.max(e.exposed || 0, 2);
      }
      burst(g, 'shepherds_crook', at.x, at.y, t.radius, { life: 0.8 });
    },
    vespers(g, primary) {
      const t = T.vespers,
        p = g.player,
        at = primary
          ? { x: primary.x, y: primary.y }
          : { x: p.x + Math.cos(p.attackFace) * 1.4, y: p.y + Math.sin(p.attackFace) * 1.4 },
        id = primary?.id,
        scale = g.flowDamage || 1;
      for (let i = 0; i < t.maces; i++)
        later(g, 0.12 + i * t.every, g2 => {
          const e = g2.enemies.find(x => x.id === id && x.hp > 0),
            spot = e || at,
            last = i === t.maces - 1;
          if (e) g2.hurtEnemy(e, g2.damage() * scale * t.damage, 'mace');
          if (last)
            for (const o of enemiesWithin(g2, t.blast, spot)) {
              g2.hurtEnemy(o, g2.damage() * scale * t.blastDamage, 'light');
              stagger(o, t.stagger);
            }
          g2.hitShake = Math.max(g2.hitShake || 0, last ? 0.12 : 0.05);
          g2.sound(last ? 'melee_power' : 'swing_heavy');
          burst(g2, 'vespers_mace', spot.x, spot.y, last ? t.blast : 0.8, {
            life: last ? 0.8 : 0.45,
            step: i,
            last,
            color: C.TECHNIQUES.vespers.color
          });
        });
      burst(g, 'vespers', at.x, at.y, t.blast, { life: 0.9 });
    },
    compline(g) {
      const t = T.compline,
        p = g.player,
        dealt = g._litanyAction?.dealt || 0,
        heal = Math.round(dealt * t.heal);
      if (heal > 0) {
        p.hp = Math.min(g.maxHP(), p.hp + heal);
        g.float(p, '+' + heal, '#bfe3ee');
      }
      p.faith = Math.min(g.maxFaith(), p.faith + t.faith);
      for (const e of enemiesWithin(g, t.radius)) e.slow = Math.max(e.slow || 0, t.slow);
      g.sound('heal');
      burst(g, 'compline', p.x, p.y, t.radius, { life: 1.1 });
    },
    kyrie(g) {
      const t = T.kyrie,
        L = litany(g);
      L.orbit = {
        until: g.time + t.time,
        angle: g.player.attackFace || 0,
        hits: {},
        scale: g.flowDamage || 1
      };
      burst(g, 'kyrie', g.player.x, g.player.y, t.radius, { life: t.time, follow: true });
    },
    matins(g, primary) {
      const t = T.matins,
        p = g.player,
        at = primary
          ? { x: primary.x, y: primary.y }
          : { x: p.x + Math.cos(p.attackFace) * 1.5, y: p.y + Math.sin(p.attackFace) * 1.5 },
        scale = g.flowDamage || 1;
      burst(g, 'matins', at.x, at.y, t.radius, { life: 0.45 + t.rings * t.every + 0.5 });
      for (let i = 0; i < t.rings; i++)
        later(g, 0.4 + i * t.every, g2 => {
          for (const e of enemiesWithin(g2, t.radius, at)) {
            g2.hurtEnemy(e, g2.damage() * scale * t.damage, 'light');
            stagger(e, t.stagger);
          }
          g2.hitShake = Math.max(g2.hitShake || 0, 0.1 + i * 0.03);
          g2.audio?.bell?.(110 * (1 + i * 0.25), 0.12);
          g2.sound(i === t.rings - 1 ? 'burst' : 'melee_power');
        });
    },
    gloria(g) {
      const t = T.gloria,
        p = g.player;
      for (const e of enemiesWithin(g, t.radius)) {
        g.hurtEnemy(e, g.damage() * t.damage, 'light');
        if (e.hp > 0) e.mark = Math.max(e.mark || 0, t.mark);
      }
      p.faith = Math.min(g.maxFaith(), p.faith + t.faith);
      p.ward = Math.max(p.ward || 0, t.ward);
      p.wardTime = Math.max(p.wardTime || 0, 6);
      g.sound('light');
      g.sound('amen');
      burst(g, 'gloria', p.x, p.y, t.radius, { life: 1.4 });
    },
    requiem(g) {
      const t = T.requiem,
        p = g.player,
        scale = g.flowDamage || 1;
      litany(g).dark = { life: 1.8, total: 1.8 };
      burst(g, 'requiem', p.x, p.y, t.radius, { life: 1.8 });
      g.sound('bell');
      later(g, t.delay, g2 => {
        for (const e of enemiesWithin(g2, t.radius)) {
          const n = g2.damage() * scale * t.damage * (g2.bloodless(e) ? t.undead : 1);
          g2.hurtEnemy(e, n, 'light');
          stagger(e, 0.8);
          g2.fx.push({
            type: 'technique',
            technique: 'requiem_soul',
            x: e.x,
            y: e.y,
            r: 1,
            life: 0.9,
            total: 0.9,
            color: C.TECHNIQUES.requiem.color
          });
        }
        g2.hitShake = Math.max(g2.hitShake || 0, 0.22);
        g2.sound('burst');
      });
    }
  });

  // ---- Canticle payoffs -----------------------------------------------------------------
  const K = C.CANTICLE_TUNING;
  const canticles = {
    harvest_bell(g) {
      const t = K.harvest_bell,
        p = g.player;
      for (const e of enemiesWithin(g, t.radius)) push(g, e, p, -Math.min(t.pull, dist(e, p) - 1));
      later(g, 0.3, g2 => {
        for (const e of enemiesWithin(g2, t.radius)) {
          g2.hurtEnemy(e, g2.damage() * t.damage, 'mace');
          stagger(e, t.stagger);
        }
        g2.hitShake = 0.25;
        g2.sound('burst');
      });
      burst(g, 'harvest_bell', p.x, p.y, t.radius, { life: 1.3 });
    },
    great_peal(g) {
      const t = K.great_peal,
        p = g.player;
      for (let i = 0; i < t.bells; i++) {
        const a = (p.attackFace || 0) + (i * Math.PI * 2) / t.bells,
          at = { x: p.x + Math.cos(a) * t.offset, y: p.y + Math.sin(a) * t.offset };
        burst(g, 'great_peal', at.x, at.y, t.radius, {
          life: 1 + i * t.every,
          delay: i * t.every,
          bell: i
        });
        later(g, 0.25 + i * t.every, g2 => {
          for (const e of enemiesWithin(g2, t.radius, at)) {
            g2.hurtEnemy(e, g2.damage() * t.damage, 'mace');
            if (i === t.bells - 1 && e.hp > 0) {
              if (e.boss) stagger(e, 0.3);
              else g2.interruptEnemy(e, t.stun);
            }
          }
          g2.hitShake = Math.max(g2.hitShake || 0, 0.14);
          g2.audio?.bell?.(98 * (1 + i * 0.335), 0.13);
        });
      }
    },
    unbroken_vigil(g) {
      const t = K.unbroken_vigil,
        p = g.player;
      p.ward = Math.max(p.ward || 0, t.ward + p.level);
      p.wardTime = Math.max(p.wardTime || 0, 8);
      for (const e of enemiesWithin(g, t.radius)) {
        if (e.hp > 0 && !e.boss) g.interruptEnemy(e, t.interrupt);
        else stagger(e, 0.3);
        push(g, e, p, t.push);
      }
      g.sound('rally');
      burst(g, 'unbroken_vigil', p.x, p.y, t.radius, { life: 1.4 });
    },
    divine_office(g) {
      const t = K.divine_office,
        p = g.player;
      litany(g).office = { x: p.x, y: p.y, until: g.time + t.time, next: g.time };
      burst(g, 'divine_office', p.x, p.y, t.radius, { life: t.time });
      g.sound('amen');
    },
    litany_of_saints(g) {
      const t = K.litany_of_saints,
        p = g.player;
      for (let i = 0; i < t.saints; i++) {
        const a = (p.attackFace || 0) + Math.PI / 2 + (i * Math.PI * 2) / t.saints,
          at = { x: p.x + Math.cos(a) * t.spacing, y: p.y + Math.sin(a) * t.spacing };
        burst(g, 'saint', at.x, at.y, t.radius, { life: 1.2, saint: i });
        later(g, t.delay + i * 0.12, g2 => {
          for (const e of enemiesWithin(g2, t.radius, at)) {
            g2.hurtEnemy(e, g2.damage() * t.damage, 'light');
            stagger(e, 0.5);
          }
          g2.hitShake = Math.max(g2.hitShake || 0, 0.12);
          g2.sound('melee_power');
        });
      }
      g.sound('amen');
    },
    te_deum(g) {
      const t = K.te_deum,
        p = g.player,
        targets = enemiesWithin(g, t.radius);
      burst(g, 'te_deum', p.x, p.y, t.radius, { life: 1.6 });
      for (const e of targets) {
        const id = e.id;
        burst(g, 'pillar', e.x, e.y, 0.9, { life: 0.9 });
        later(g, t.delay, g2 => {
          const o = g2.enemies.find(x => x.id === id && x.hp > 0);
          if (!o) return;
          g2.hurtEnemy(o, g2.damage() * t.damage * (o.boss ? t.boss : 1), 'light');
          stagger(o, 0.7);
        });
      }
      later(g, t.delay, g2 => {
        g2.hitShake = 0.3;
        g2.sound('burst');
      });
    }
  };
  C.CANTICLE_EFFECTS = canticles;

  // ---- Per-frame: hit-stop, delayed blows, orbits, the office, timeouts ---------------
  const tick = G.tick;
  G.tick = function (dt, input) {
    let scaled = dt;
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      scaled = dt * C.LITANY.stopRate;
    }
    const out = tick.call(this, scaled, input),
      L = litany(this),
      p = this.player;
    // Delayed blows.
    if (L.queue.length) {
      const due = L.queue.filter(q => q.at <= this.time);
      L.queue = L.queue.filter(q => q.at > this.time);
      for (const q of due)
        counted(this, () => {
          if (p.hp > 0) q.run(this);
        });
    }
    // Kyrie: spectral maces circle the cleric.
    if (L.orbit) {
      const o = L.orbit,
        t = T.kyrie;
      if (this.time > o.until) L.orbit = null;
      else {
        o.angle += scaled * 4.2;
        for (let i = 0; i < t.maces; i++) {
          const a = o.angle + (i * Math.PI * 2) / t.maces,
            at = { x: p.x + Math.cos(a) * t.radius, y: p.y + Math.sin(a) * t.radius };
          for (const e of this.enemies)
            if (e.hp > 0 && dist(e, at) <= t.reach && this.time - (o.hits[e.id] ?? -9) > t.rehit) {
              o.hits[e.id] = this.time;
              counted(this, () => this.hurtEnemy(e, this.damage() * o.scale * t.damage, 'mace'));
              this.sound('impact_bone', e.x, e.y);
            }
        }
      }
      for (const f of this.fx) if (f.follow) Object.assign(f, { x: p.x, y: p.y });
    }
    // The Divine Office: a sanctuary that wears enemies down and mends the cleric.
    if (L.office) {
      const o = L.office,
        t = K.divine_office;
      if (this.time > o.until) L.office = null;
      else if (this.time >= o.next) {
        o.next = this.time + t.every;
        for (const e of enemiesWithin(this, t.radius, o)) {
          this.hurtEnemy(e, this.damage() * t.damage, 'light');
          e.slow = Math.max(e.slow || 0, t.slow);
        }
        if (dist(p, o) <= t.radius && p.hp > 0)
          p.hp = Math.min(this.maxHP(), p.hp + this.maxHP() * t.heal);
      }
    }
    // Presentation timers run in real time.
    for (const k of ['banner', 'flash', 'dark']) if (L[k] && (L[k].life -= dt) <= 0) L[k] = null;
    if (L.count && this.time - L.last > C.LITANY.window) amen(this);
    return out;
  };

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify);
    if (result) {
      if (this.litany?.count > (this.player.bestLitany || 0))
        this.player.bestLitany = this.litany.count;
      this.litany = null;
      this.hitStop = 0;
    }
    return result;
  };
})();
