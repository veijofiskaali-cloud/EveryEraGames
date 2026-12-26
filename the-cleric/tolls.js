'use strict';
// The Tolls: a repeatable endgame on the Unburied expeditions.
//
// Once the Unburied City's decision has been reported, Mara unties the old
// bell-rope beside Bellhollow's bell tower. Ringing it sounds a toll, and the
// bell carries the cleric to the expedition where the dead stir loudest. Every
// toll is a fresh two-floor expedition through one of the Unburied dungeons:
//  - its danger is the area level plus C.TOLLS.dangerPerTier for every tier, and
//    its guardian returns, stronger with each tier;
//  - it carries one bell-note (two from Toll IV), a rule that changes the fight.
//    Most notes answer to the litany: the Long Psalm doubles a verse's strength,
//    the Lenten Note silences Mend but lets an Amen heal, Dissonance breaks a
//    whole litany on a wound but rewards verses IV and V;
//  - every foe pays more, and silencing the guardian answers the toll: XP, gold,
//    forge scrap and rare equipment at the toll's raised level (dropLoot).
// The highest toll answered is kept in the save (player.tolls.best) and opens
// the next one. Leaving the expedition or falling in it breaks the toll.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hash = s => {
    let h = 2166136261;
    for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return h >>> 0;
  };

  // ---- Tuning ---------------------------------------------------------------------
  C.TOLLS = {
    /** Danger added to the expedition's area level per tier. */
    dangerPerTier: 2,
    /**
     * The guardian ignores map danger; it grows by these shares per tier instead.
     * v0.22 (docs/v22-balance.md): 0.12/0.06 before. With the guardians' own numbers
     * raised, vitality grew faster than the cleric's damage and the fights dragged,
     * while their blows barely grew; 0.08/0.10 makes the climb come from danger.
     */
    bossVitality: 0.08,
    bossDamage: 0.1,
    /** Extra XP per foe as a share of a plain kill (8 XP) per tier, and extra gold. */
    killXP: 0.25,
    killGold: 1,
    /** Answering a toll: XP, gold and scrap, base and per tier. */
    answerXP: [120, 60],
    answerGold: [40, 20],
    answerScrap: [1, 1 / 3],
    /** Rare items dropped by the guardian: one, plus one every three tiers, at most. */
    answerItems: 4,
    /** Highest item level rollItem accepts. */
    maxItemLevel: 25,
    /** How many tiers the bell-rope offers at once (the newest first). */
    offered: 5,
    /** Where the bell-rope hangs in Bellhollow, beside the bell tower. */
    rope: { x: 44, y: 37.2 }
  };

  /** The rules a toll can carry. Tuning sits with each note. */
  C.TOLL_NOTES = {
    psalm: {
      name: 'The Long Psalm',
      text: 'Foes have a third more vitality. Each verse of a litany strengthens your blows twice as much, and an Amen from verse III or higher pays a tithe of gold.',
      vitality: 0.33,
      tithe: 0.5
    },
    quick: {
      name: 'The Quick Peal',
      text: 'Foes move a quarter faster.',
      speed: 0.25
    },
    ward: {
      name: 'The Warding Note',
      text: 'One foe in three is a warded elite. A ward takes most of the harm until a Power blow, or any blow struck in verse III or higher, breaks it. It grows back.',
      taken: 0.35,
      verse: 3,
      regrow: 8
    },
    falling: {
      name: 'The Falling Note',
      text: 'The toll shakes the halls. Loose stone, ice or sinking ground lies in the chambers, whatever the place.'
    },
    lent: {
      name: 'The Lenten Note',
      text: 'Mend is not answered here, except beside a candle. A litany that ends in Amen mends you instead, more for a longer litany.',
      // v0.22: 0.008 before; an Amen then mended less than one guardian blow, and
      // the simulator fell in Toll VII however it fought (docs/v22-balance.md).
      perBlow: 0.02,
      max: 0.3
    },
    dissonance: {
      name: 'Dissonance',
      text: 'A wound breaks the whole litany, not only a verse. Blows struck in verse IV or V are a fifth stronger.',
      verse: 4,
      damage: 0.2
    },
    iron: {
      name: 'The Iron Note',
      text: 'Foes strike a quarter harder. A perfect guard staggers the attacker.',
      damage: 0.25,
      stagger: 1.5
    },
    dark: {
      name: 'The Dim Note',
      text: 'You see three paces less. Each verse of a litany gives one back.',
      vision: 3
    }
  };
  /** The notes of the first tiers, chosen so each one teaches a rule. */
  const FIXED_NOTES = [
    ['psalm'],
    ['quick'],
    ['ward'],
    ['falling', 'lent'],
    ['iron', 'dark'],
    ['dissonance', 'ward'],
    ['quick', 'lent'],
    ['psalm', 'iron']
  ];
  /** Names for foes the Warding Note makes elite, by behaviour. */
  const WARDED_NAMES = {
    shambler: 'Dead',
    guard: 'Sentinel',
    listener: 'Archer',
    watcher: 'Cantor',
    sealer: 'Binder',
    fire: 'Ember',
    rat: 'Hound'
  };
  /** Which ground the Falling Note shakes loose in each dungeon. */
  const FALLING_GROUND = { ub_fort: 'ice', ub_grove: 'bog', ub_sunken: 'bog' };

  /** Roman numerals for tier names. */
  C.roman = function (n) {
    if (!Number.isSafeInteger(n) || n < 1) return '';
    if (n > 3999) return String(n);
    let out = '';
    for (const [v, s] of [
      [1000, 'M'],
      [900, 'CM'],
      [500, 'D'],
      [400, 'CD'],
      [100, 'C'],
      [90, 'XC'],
      [50, 'L'],
      [40, 'XL'],
      [10, 'X'],
      [9, 'IX'],
      [5, 'V'],
      [4, 'IV'],
      [1, 'I']
    ])
      while (n >= v) {
        out += s;
        n -= v;
      }
    return out;
  };
  /** The tolls open once the Unburied City's decision has been reported. */
  C.tollsOpen = f => !!f?.ub_reported;
  /** The expeditions a toll can ring in. The court belongs to the story and is left out. */
  C.tollDungeons = () => (C.UNBURIED_DUNGEONS || []).filter(d => d.id !== 'ub_court');
  /** The expedition a tier rings in: the dungeons take turns. */
  C.tollDungeon = tier => {
    const list = C.tollDungeons();
    return list[(tier - 1) % list.length];
  };
  /** The bell-notes of a tier: one up to Toll III, two from Toll IV. */
  C.tollNotes = function (tier) {
    if (FIXED_NOTES[tier - 1]) return FIXED_NOTES[tier - 1].slice();
    const ids = Object.keys(C.TOLL_NOTES),
      a = hash('toll:' + tier) % ids.length;
    let b = hash('toll:' + tier + ':second') % (ids.length - 1);
    if (b >= a) b++;
    return [ids[a], ids[b]];
  };
  /** The area level a tier adds. */
  C.tollOffset = tier => tier * C.TOLLS.dangerPerTier;
  const floorsOf = t => {
    const d = C.UNBURIED_DUNGEONS.find(d => d.id === t.dungeon);
    return d ? [d.id, d.final] : [];
  };

  // ---- State ----------------------------------------------------------------------
  /** The cleric's toll record, kept with the player in the save. */
  G.tollState = function () {
    if (!this.player.tolls || typeof this.player.tolls !== 'object' || Array.isArray(this.player.tolls))
      this.player.tolls = null;
    const t = (this.player.tolls ||= { best: 0, answered: {}, heard: [], broken: 0, active: null });
    if (!Number.isSafeInteger(t.best) || t.best < 0 || !Number.isSafeInteger(t.best + 1)) t.best = 0;
    if (!t.answered || typeof t.answered !== 'object') t.answered = {};
    if (!Array.isArray(t.heard)) t.heard = [];
    t.broken = Number(t.broken) || 0;
    const a = t.active;
    if (
      a &&
      !(Number.isSafeInteger(a.tier) && a.tier >= 1 && a.tier <= t.best + 1 &&
        C.tollDungeon(a.tier)?.id === a.dungeon)
    )
      t.active = null;
    return t;
  };
  /** The toll being rung, or null. */
  G.activeToll = function () {
    return this.player.tolls?.active || null;
  };
  /**
   * Whether a bell-note shapes the ground the cleric stands on. Notes sound only
   * while this map's toll still rings: once it is answered the bell falls silent,
   * and the walk home is plain (foes already risen keep their strength).
   */
  G.tollNote = function (id) {
    const t = this.map?.toll;
    return !!t && this.player.tolls?.active?.tier === t.tier && t.notes.includes(id);
  };
  /** The highest tier the bell-rope will ring. */
  G.tollLimit = function () {
    return this.tollState().best + 1;
  };
  /** What a tier asks of the cleric, for the bell-rope and the Development screen. */
  G.tollPreview = function (tier) {
    const d = C.tollDungeon(tier),
      depths = C.MAPS[d.final],
      level = (depths?.areaLevel || depths?.danger || 1) + C.tollOffset(tier);
    return {
      tier,
      name: 'Toll ' + C.roman(tier),
      dungeon: d.id,
      place: d.name,
      danger: level,
      itemLevel: Math.min(C.TOLLS.maxItemLevel, level),
      notes: C.tollNotes(tier),
      answered: this.tollState().answered[tier] || 0
    };
  };

  // ---- Ringing, answering, breaking -----------------------------------------------
  /**
   * Rings a toll: both floors of the tier's expedition are made new, its guardian
   * returns, and the cleric is carried to its approach.
   * @returns {boolean} whether the toll was rung
   */
  G.ringToll = function (tier) {
    const T = this.tollState();
    if (!C.tollsOpen(this.flags) || !Number.isInteger(tier) || tier < 1 || tier > this.tollLimit())
      return false;
    const d = C.tollDungeon(tier);
    if (!d) return false;
    for (const id of [d.id, d.final]) {
      const run = (this.world[id]?.run || 0) + 1;
      this.prepareNewDungeon?.(id);
      this.world[id] = { dead: [], opened: [], broken: [], seen: [], drops: [], run };
    }
    T.active = { tier, dungeon: d.id, notes: C.tollNotes(tier) };
    this.loadArea(d.id);
    const name = 'Toll ' + C.roman(tier),
      notes = T.active.notes.map(n => C.TOLL_NOTES[n].name);
    this.tollPeal(T.active.notes);
    this.fx.push({
      type: 'tollpeal',
      x: this.player.x,
      y: this.player.y,
      tier,
      life: 2.2,
      total: 2.2,
      color: '#e6c27d'
    });
    if (C.litanyState)
      C.litanyState(this).banner = {
        title: d.name,
        rank: name + ' · ' + notes.join(' · '),
        color: '#e6c27d',
        life: 3.2,
        total: 3.2
      };
    this.toast(name + ' rings', d.name + ' · ' + notes.join(', ') + '.');
    this.record(name + ' rung in ' + d.name + '.');
    this.emit('save');
    return true;
  };
  /**
   * The sound of a toll being rung: the rope, the great bell, then each of the
   * toll's own notes in turn. The ritual score holds while the expedition opens,
   * and the answering peal is fetched ahead.
   */
  G.tollPeal = function (notes = []) {
    const a = this.audio;
    if (!a?.play) return;
    a.play('bell_rope');
    a.play('bell_great', { delay: 0.45 });
    notes.forEach((n, i) => a.play('bell_note_' + n, { delay: 1.5 + i * 1.25 }));
    a.ritual?.(undefined, this.area);
    a.prefetch?.('bell_peal');
  };
  /** Silences the toll: the guardian of its inner chamber has fallen. */
  G.answerToll = function (at = this.player) {
    const T = this.tollState(),
      t = T.active,
      k = C.TOLLS;
    if (!t || this.map?.toll?.tier !== t.tier) return false;
    const tier = t.tier,
      name = 'Toll ' + C.roman(tier),
      first = tier > T.best,
      level = Math.min(k.maxItemLevel, this.map.areaLevel || this.map.danger || 1),
      gold = k.answerGold[0] + k.answerGold[1] * tier,
      scrap = Math.floor(k.answerScrap[0] + k.answerScrap[1] * tier),
      count = Math.min(k.answerItems, 1 + Math.floor((tier - 1) / 3)),
      n = (T.answered[tier] || 0) + 1;
    T.active = null;
    T.best = Math.max(T.best, tier);
    T.answered[tier] = n;
    this.player.gold += gold;
    this.player.scrap = (this.player.scrap || 0) + scrap;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.6,
        p = { x: at.x + Math.cos(a) * 1.1, y: at.y + Math.sin(a) * 1.1 },
        q = C.canStand(this.map, p.x, p.y) ? p : at;
      this.dropLoot('toll:' + tier + ':' + n + ':' + i, q.x, q.y, { level, tier: 'rare' });
    }
    this.audio?.play?.('bell_peal');
    this.fx.push({
      type: 'tollpeal',
      x: at.x,
      y: at.y,
      tier,
      answered: true,
      life: 2.6,
      total: 2.6,
      color: '#f4dc9c'
    });
    if (C.litanyState)
      C.litanyState(this).banner = {
        title: name + ' answered',
        rank: 'The bell falls silent',
        color: '#f4dc9c',
        life: 3,
        total: 3
      };
    this.reward(
      name + ' answered',
      '+' +
        gold +
        ' gold, ' +
        scrap +
        ' scrap and ' +
        count +
        (count === 1 ? ' piece' : ' pieces') +
        ' of level ' +
        level +
        ' equipment.',
      k.answerXP[0] + k.answerXP[1] * tier
    );
    if (first)
      this.toast(
        'A deeper toll',
        'Toll ' + C.roman(tier + 1) + ' can now be rung at the bell-rope in Bellhollow.'
      );
    this.record(name + ' answered in ' + this.map.name + '.');
    this.emit('save');
    return true;
  };
  /** The toll fades unanswered. */
  G.breakToll = function (why) {
    const T = this.tollState(),
      t = T.active;
    if (!t) return false;
    T.active = null;
    T.broken++;
    this.toast('Toll ' + C.roman(t.tier) + ' fades unanswered', why);
    this.record('Toll ' + C.roman(t.tier) + ' broken.');
    this.emit('save');
    return true;
  };

  // ---- The bell-rope ----------------------------------------------------------------
  function addRope(g) {
    if (!C.tollsOpen(g.flags) || g.objects.some(o => o.type === 'tollrope')) return;
    g.objects.push({
      id: 'toll-rope',
      type: 'tollrope',
      ...C.TOLLS.rope,
      label: 'The old bell-rope · ring a toll',
      hp: 30
    });
  }
  /** Offers the tolls the bell-rope can ring. */
  G.offerTolls = function () {
    const T = this.tollState(),
      top = this.tollLimit(),
      tiers = [];
    for (let n = top; n >= 1 && tiers.length < C.TOLLS.offered; n--) tiers.push(n);
    return this.offerChoice({
      title: 'The old bell-rope',
      music: 'tolls',
      text:
        'The rope is worn smooth where Bellhollow’s ringers held it. Pull it, and the bell calls you to an expedition where the dead stir. The deeper the toll, the stronger the dead and the richer what they guard.\n\nHighest toll answered: ' +
        (T.best ? 'Toll ' + C.roman(T.best) : 'none yet') +
        '.',
      options: tiers.map(n => {
        const v = this.tollPreview(n);
        return {
          id: 'toll-' + n,
          label:
            v.name +
            ' · ' +
            v.place +
            (n === top && n > T.best ? ' · new' : v.answered ? ' · answered ×' + v.answered : ''),
          detail:
            'Danger ' +
            v.danger +
            ' · ' +
            v.notes.map(id => C.TOLL_NOTES[id].name + ': ' + C.TOLL_NOTES[id].text).join(' ')
        };
      }),
      resolve: id => {
        this.ringToll(Number(id.slice(5)));
        return true;
      }
    });
  };
  C.extendGame('interact', 'tolls', function (next, o) {
    if (o?.type !== 'tollrope') return next(o);
    if (this.paused || dist(o, this.player) > 3) return false;
    if (!C.tollsOpen(this.flags)) return false;
    return this.offerTolls();
  });
  // The rope is untied when the Unburied City's decision is reported.
  const flag = G.flag;
  G.flag = function (name, value = true) {
    const was = this.flags[name],
      out = flag.call(this, name, value);
    if (name === 'ub_reported' && value && !was) {
      const text =
        'Mara has untied the old bell-rope beside the bell tower. Ring it, and the bell will call you to wherever the dead stir loudest.';
      this.toast('A rope in Bellhollow', text);
      this.addNote('The old bell-rope', text);
      if (this.area === 'village') addRope(this);
    }
    return out;
  };

  // ---- The tolled expedition ----------------------------------------------------------
  // While a toll rings, its floors are served as tolled copies of the expedition's
  // map: raised danger and area level (so foes and their drops scale through the
  // game's own rules), stronger chests, and the toll's notes.
  const copies = new WeakMap();
  function tolled(m, t) {
    let byTier = copies.get(m);
    if (!byTier) copies.set(m, (byTier = new Map()));
    if (!byTier.has(t.tier)) {
      const off = C.tollOffset(t.tier),
        notes = C.tollNotes(t.tier);
      byTier.set(t.tier, {
        ...m,
        name: m.name + ' · Toll ' + C.roman(t.tier),
        danger: (m.danger || m.areaLevel || 1) + off,
        areaLevel: (m.areaLevel || m.danger || 1) + off,
        toll: { tier: t.tier, notes, dungeon: t.dungeon },
        tollHazard: notes.includes('falling') ? FALLING_GROUND[t.dungeon] || 'rocks' : null,
        objects: m.objects.map(o =>
          o.type === 'chest' && o.level
            ? { ...o, level: Math.min(C.TOLLS.maxItemLevel, o.level + off) }
            : o
        )
      });
    }
    return byTier.get(t.tier);
  }
  const mapForArea = G.mapForArea;
  G.mapForArea = function (id) {
    const m = mapForArea.call(this, id),
      t = this.player?.tolls?.active;
    return t && m && floorsOf(t).includes(id) ? tolled(m, t) : m;
  };
  const hazardKind = C.hazardKind;
  if (hazardKind) C.hazardKind = m => (m && typeof m === 'object' && m.tollHazard) || hazardKind(m);

  // Leaving the expedition breaks the toll; Bellhollow gets its rope.
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const t = this.player?.tolls && this.tollState().active;
    if (t && C.MAPS[id] && !floorsOf(t).includes(id))
      this.breakToll('You left the expedition before its guardian fell.');
    const out = loadArea.call(this, id, notify);
    if (!out) return out;
    if (id === 'village') addRope(this);
    const toll = this.map?.toll;
    if (toll) {
      const T = this.tollState();
      for (const n of toll.notes) if (!T.heard.includes(n)) T.heard.push(n);
    }
    return out;
  };
  // Falling in a toll breaks it.
  const respawn = G.respawn;
  G.respawn = function (...args) {
    if (this.activeToll() && this.map?.toll)
      this.breakToll('You fell, and the bell stopped ringing for you.');
    return respawn.apply(this, args);
  };

  // Foes grow with the tier and with their notes.
  const makeEnemy = G.makeEnemy;
  G.makeEnemy = function (a) {
    const e = makeEnemy.call(this, a),
      t = this.map?.toll,
      N = C.TOLL_NOTES;
    if (!t || a.type === 'npc') return e;
    let hp = 1,
      damage = 1;
    if (e.boss) {
      hp *= 1 + C.TOLLS.bossVitality * t.tier;
      damage *= 1 + C.TOLLS.bossDamage * t.tier;
    }
    if (t.notes.includes('psalm')) hp *= 1 + N.psalm.vitality;
    if (t.notes.includes('iron')) damage *= 1 + N.iron.damage;
    if (t.notes.includes('quick')) e.speed *= 1 + N.quick.speed;
    if (t.notes.includes('ward') && !e.boss && (e.elite || hash(e.id) % 3 === 0)) {
      if (!e.elite) {
        e.elite = true;
        e.name = 'Warded ' + (e.name || WARDED_NAMES[e.behavior || e.type] || 'Dead');
        hp *= 1.35;
        damage *= 1.1;
      }
      e.tollWarded = true;
      e.tollWardBack = 0;
    }
    e.hp = e.maxHP = Math.round(e.hp * hp);
    e.damage = Math.round(e.damage * damage);
    e.tollTier = t.tier;
    return e;
  };
  // A regional variant (bestiary.js) sets its own speed; the Quick Peal still applies.
  const applyVariant = G.applyVariant;
  if (applyVariant)
    G.applyVariant = function (e, type) {
      const out = applyVariant.call(this, e, type);
      if (e.tollTier && C.BESTIARY?.[type]?.speed && this.tollNote('quick'))
        e.speed *= 1 + C.TOLL_NOTES.quick.speed;
      return out;
    };
  /** Whether a warded foe's ward is up. */
  G.tollWardUp = function (e) {
    return !!(e?.tollWarded && e.hp > 0 && this.time >= (e.tollWardBack || 0));
  };

  // Every foe of a toll pays more; the guardian of the inner chamber answers it.
  const kill = G.kill;
  G.kill = function (e) {
    const was = this.worldState().dead.includes(e.id),
      out = kill.call(this, e),
      t = this.map?.toll;
    if (!was && t && this.worldState().dead.includes(e.id)) {
      if (!e.boss && !e.summoned) {
        this.gainXP(Math.round(8 * C.TOLLS.killXP * t.tier));
        // v0.27: the toll's coin falls with the kill's pile (loot-feel.js).
        const coin = C.TOLLS.killGold * t.tier;
        if (!this.dropGoldPile?.(e, coin, 'toll')) this.player.gold += coin;
      }
      const T = this.tollState(),
        final = C.UNBURIED_DUNGEONS.find(d => d.id === t.dungeon)?.final;
      if (T.active?.tier === t.tier && this.area === final) {
        const guardian = this.enemies.some(x => x.boss),
          cleared = guardian ? e.boss : this.enemies.every(x => x.hp <= 0);
        if (cleared) this.answerToll(e);
      }
    }
    return out;
  };

  // ---- The notes --------------------------------------------------------------------
  const verse = g => g.litany?.verse || 0;
  // The Warding Note: a ward takes most of the harm until it is broken.
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if (this.tollWardUp(e)) {
      const w = C.TOLL_NOTES.ward;
      if ((type === 'mace' && this.player.meleeKind === 'power') || verse(this) >= w.verse) {
        e.tollWardBack = this.time + w.regrow;
        this.float(e, 'WARD BROKEN', '#f0d79a');
        this.fx.push({
          type: 'tollward',
          x: e.x,
          y: e.y,
          life: 0.7,
          total: 0.7,
          color: '#f0d79a'
        });
        this.sound('sealbreak');
      } else {
        n *= w.taken;
        if ((e.tollWardHint || 0) <= this.time) {
          e.tollWardHint = this.time + 2.5;
          this.float(e, 'WARDED · POWER OR VERSE III', '#d8c79a');
        }
      }
    }
    return hurtEnemy.call(this, e, n, type);
  };
  // The Long Psalm and Dissonance: verses count for more.
  const damage = G.damage;
  G.damage = function () {
    let n = damage.call(this);
    const v = verse(this);
    if (v && this.tollNote('psalm')) n *= (1 + 2 * v * C.LITANY.damage) / (1 + v * C.LITANY.damage);
    if (v >= C.TOLL_NOTES.dissonance.verse && this.tollNote('dissonance'))
      n *= 1 + C.TOLL_NOTES.dissonance.damage;
    return n;
  };
  // The Lenten Note: Mend is answered only beside a candle.
  const heal = G.heal;
  G.heal = function (...args) {
    if (
      this.tollNote('lent') &&
      !this.paused &&
      !this.objects.some(o => o.type === 'rest' && dist(o, this.player) < 3)
    ) {
      this.toast(
        C.TOLL_NOTES.lent.name,
        'Mend is not answered in this toll, except beside a candle. Let a litany end in Amen.',
        true
      );
      return false;
    }
    return heal.apply(this, args);
  };
  // The Dim Note: shorter sight, given back by verses.
  const vision = G.vision;
  G.vision = function () {
    const n = vision.call(this);
    return this.tollNote('dark')
      ? Math.max(3, n - C.TOLL_NOTES.dark.vision + Math.min(C.TOLL_NOTES.dark.vision, verse(this)))
      : n;
  };
  // Dissonance breaks a wounded litany; the Iron Note rewards a perfect guard.
  const takeDamage = G.takeDamage;
  G.takeDamage = function (n, source, ...rest) {
    const p = this.player,
      hp = p.hp,
      fxBefore = this.fx.length,
      out = takeDamage.call(this, n, source, ...rest);
    if (!this.map?.toll) return out;
    if (p.hp < hp && this.tollNote('dissonance') && this.litany?.count) {
      const L = this.litany;
      if (L.count > (p.bestLitany || 0)) p.bestLitany = L.count;
      L.count = 0;
      L.verse = 0;
      this.float({ x: p.x - 0.7, y: p.y - 0.7 }, 'DISSONANCE', '#c9a0a0');
    }
    if (
      this.tollNote('iron') &&
      source?.hp > 0 &&
      this.enemies.includes(source) &&
      this.fx.slice(fxBefore).some(f => f.type === 'guard' && f.perfect)
    ) {
      const t = C.TOLL_NOTES.iron.stagger;
      source.stagger = Math.max(source.stagger || 0, source.boss ? t / 3 : t);
      this.float(source, 'STAGGERED', '#e4cc8b');
    }
    return out;
  };
  // An Amen pays the Long Psalm's tithe and the Lenten Note's mending.
  function amens(g) {
    for (const f of g.fx) {
      if (f.type !== 'amen' || f.tollSeen) continue;
      f.tollSeen = true;
      const p = g.player,
        N = C.TOLL_NOTES;
      if (g.tollNote('psalm') && f.verse >= 3) {
        const gold = Math.round(f.count * N.psalm.tithe) + g.map.toll.tier;
        p.gold += gold;
        g.float({ x: p.x + 0.8, y: p.y - 0.4 }, 'TITHE · +' + gold + ' gold', '#d9b46a');
      }
      if (g.tollNote('lent') && p.hp > 0) {
        const heal = Math.round(g.maxHP() * Math.min(N.lent.max, f.count * N.lent.perBlow));
        p.hp = Math.min(g.maxHP(), p.hp + heal);
        g.float({ x: p.x - 0.8, y: p.y - 0.4 }, 'AMEN MENDS · +' + heal, '#cfe3c0');
      }
    }
  }
  const tick = G.tick;
  G.tick = function (dt, input) {
    const out = tick.call(this, dt, input);
    if (this.map?.toll) amens(this);
    return out;
  };

  // ---- Telling the player -----------------------------------------------------------
  const storyChapter = G.storyChapter;
  G.storyChapter = function () {
    const t = this.map?.toll;
    return t
      ? 'TOLL ' +
          C.roman(t.tier) +
          ' · ' +
          t.notes.map(n => C.TOLL_NOTES[n].name.toUpperCase()).join(' · ')
      : storyChapter
        ? storyChapter.call(this)
        : null;
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const t = this.map?.toll;
    if (!t) return areaQuest ? areaQuest.call(this) : null;
    const d = C.UNBURIED_DUNGEONS.find(d => d.id === t.dungeon),
      boss = C.bosses[d?.boss]?.name || 'its guardian',
      ringing = this.activeToll()?.tier === t.tier;
    return {
      title: 'Toll ' + C.roman(t.tier) + ' · ' + (d?.name || this.map.name),
      hint: () =>
        ringing
          ? (this.area === d?.final
              ? 'Silence ' + boss + ' to answer the toll. '
              : 'Descend to the inner chamber and silence ' + boss + '. ') +
            t.notes.map(n => C.TOLL_NOTES[n].name + ': ' + C.TOLL_NOTES[n].text).join(' ')
          : 'The toll is answered. Gather what it left, then pray homeward at a candle.'
    };
  };
  // The trail leads down to the inner chamber, then to its guardian; once the toll
  // is answered, to the candle for the homeward prayer.
  const objective = G.objective;
  G.objective = function () {
    const t = this.map?.toll,
      d = t && C.UNBURIED_DUNGEONS.find(d => d.id === t.dungeon);
    if (d) {
      if (this.activeToll()?.tier === t.tier) {
        const down =
            this.area === d.id && this.objects.find(o => o.type === 'exit' && o.to === d.final),
          boss = this.enemies.find(e => e.boss && e.hp > 0);
        if (down || boss) return down || boss;
      } else {
        const candle = this.objects.find(o => o.type === 'rest');
        if (candle) return candle;
      }
    }
    return objective.call(this);
  };
})();
