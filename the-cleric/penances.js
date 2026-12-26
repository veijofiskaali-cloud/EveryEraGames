'use strict';
// Penances at the bell-rope (v0.19; two at once and the Short Candle's voice, v0.20).
//
// Once a toll has been answered, the bell-rope asks a second question: ring the
// toll plainly, or take a penance for it. A penance is a rule the cleric keeps for
// that one toll, from the ring until its guardian falls:
//  - the Penance of Silence: no god-prayer is answered;
//  - the Penance of Ash: the candles of the expedition give no rest;
//  - the Penance of the Open Wound: a quarter less vitality;
//  - the Penance of the Short Candle: the guardian must fall within a set time
//    spent on the toll's floors, or the toll fades.
// A kept penance pays on top of the toll's own reward, and the highest toll
// answered under each one is kept in the save (player.tolls.penances).
// From Toll VI (C.TOLLS.pairFrom) two penances can be bound together: every rule
// holds at once and the rewards stack (player.tolls.paired keeps the record).
// Kept and broken penances are written in the ledger's margin, which neither
// column counts.
(() => {
  const C = Cleric,
    G = C.Game.prototype;

  // ---- Tuning ---------------------------------------------------------------------
  /**
   * The penances. `gold`, `xp` multiply the toll's own answer, `items` and `scrap`
   * are added to it. Colours are the ribbons tied to the bell-rope.
   */
  C.TOLL_PENANCES = {
    silence: {
      name: 'Penance of Silence',
      rule: 'No god-prayer is answered until the guardian falls. The mace, the guard and Mend remain.',
      refusal: 'You took the Penance of Silence. The gods are not asked in this toll.',
      // v0.22: one rare piece before. The costliest penance by far in the simulator
      // (fights up to half longer, about twice the harm taken), so it pays more.
      items: 2,
      xp: 1.25,
      color: '#9fb6d8'
    },
    ash: {
      name: 'Penance of Ash',
      rule: 'The candles of the expedition give no rest until the guardian falls. Mend beside them is still answered.',
      refusal: 'You took the Penance of Ash. This candle gives no rest until the guardian falls.',
      gold: 1.6,
      xp: 1.3,
      color: '#8f8a82'
    },
    wound: {
      name: 'Penance of the Open Wound',
      rule: 'You carry a quarter less vitality until the guardian falls.',
      vitality: 0.75,
      xp: 1.5,
      scrap: 2,
      color: '#b5574c'
    },
    haste: {
      name: 'Penance of the Short Candle',
      rule: 'The guardian must fall within six minutes spent in the expedition, or the toll fades.',
      // v0.22: 420 s before. The simulator's slowest thorough clear took 279 s (78 %
      // of 360); a rushed one never passed 200 s (docs/v22-balance.md).
      seconds: 360,
      warn: 60,
      /** Once guttering, the flame sputters audibly this often (seconds). */
      sputter: 15,
      items: 1,
      gold: 1.3,
      color: '#e3b45a'
    }
  };
  /** Penances are offered once this many tolls have been answered (the best tier). */
  C.TOLLS.penanceFrom = 1;
  /** From this tier a second penance can be bound to the first. */
  C.TOLLS.pairFrom = 6;
  /** Extra rare pieces for a toll answered under two penances. */
  C.TOLLS.pairItems = 1;
  const P = C.TOLL_PENANCES;

  /** The penances of a list of ids that can be kept together, or null when they cannot. */
  const valid = ids =>
    Array.isArray(ids) &&
    ids.length >= 1 &&
    ids.length <= 2 &&
    ids.every(id => P[id]) &&
    new Set(ids).size === ids.length;
  /** "Penance of Ash · Penance of Silence". */
  C.penanceNames = ids => ids.map(id => P[id].name).join(' · ');
  /** How the rewards of several penances stack: items and scrap add, bonuses add. */
  C.penanceStack = function (ids) {
    const out = { items: 0, gold: 1, xp: 1, scrap: 0 };
    for (const id of ids) {
      const p = P[id];
      out.items += p.items || 0;
      out.scrap += p.scrap || 0;
      out.gold += (p.gold || 1) - 1;
      out.xp += (p.xp || 1) - 1;
    }
    if (ids.length > 1) out.items += C.TOLLS.pairItems;
    out.gold = Math.round(out.gold * 100) / 100;
    out.xp = Math.round(out.xp * 100) / 100;
    return out;
  };

  /** What a penance (an id, or a list of ids kept together) adds to a toll's answer. */
  C.penanceReward = function (id) {
    const r = C.penanceStack(Array.isArray(id) ? id : [id]),
      parts = [];
    if (r.items) parts.push('+' + r.items + ' rare ' + (r.items === 1 ? 'piece' : 'pieces'));
    if (r.gold > 1) parts.push('gold ×' + r.gold);
    if (r.xp > 1) parts.push('experience ×' + r.xp);
    if (r.scrap) parts.push('+' + r.scrap + ' scrap');
    return parts.join(', ');
  };
  /** Minutes and seconds, for the Short Candle. */
  C.clock = s => {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  // ---- State ----------------------------------------------------------------------
  const tollState = G.tollState;
  G.tollState = function () {
    const t = tollState.call(this);
    if (!t.penances || typeof t.penances !== 'object') t.penances = {};
    for (const id of Object.keys(t.penances))
      if (!P[id] || !Number.isInteger(t.penances[id])) delete t.penances[id];
    if (!Number.isInteger(t.paired) || t.paired < 0) t.paired = 0;
    const a = t.active;
    if (a) {
      // v0.19 saves keep one id in `penance`; from v0.20 `penances` is the list.
      let ids = Array.isArray(a.penances) ? a.penances : a.penance ? [a.penance] : [];
      ids = [...new Set(ids.filter(id => P[id]))].slice(0, 2);
      if (ids.length) {
        a.penances = ids;
        a.penance = ids[0];
      } else {
        delete a.penances;
        if ('penance' in a) a.penance = null;
      }
      a.elapsed = Number(a.elapsed) || 0;
    }
    return t;
  };
  /** Whether the bell-rope offers penances yet. */
  G.penancesOpen = function () {
    return this.tollState().best >= C.TOLLS.penanceFrom;
  };
  /** Whether a tier lets the cleric bind two penances together. */
  G.penancePairOpen = function (tier) {
    return this.penancesOpen() && tier >= C.TOLLS.pairFrom;
  };
  /**
   * The penances the cleric keeps right now: the ringing toll's, while standing on
   * one of its floors. Empty otherwise.
   */
  G.tollPenances = function () {
    const a = this.player.tolls?.active,
      t = this.map?.toll;
    if (!a || !t || t.tier !== a.tier) return [];
    return a.penances || (a.penance ? [a.penance] : []);
  };
  /** The first penance kept right now, or null (v0.19's single penance). */
  G.tollPenance = function () {
    return this.tollPenances()[0] || null;
  };
  /** Whether one penance is kept right now. */
  G.hasPenance = function (id) {
    return this.tollPenances().includes(id);
  };
  /**
   * The Short Candle while it burns on the toll's floors: the seconds left, the
   * full length, the share left (k) and whether it gutters. Null otherwise.
   */
  G.shortCandle = function () {
    if (!this.hasPenance('haste')) return null;
    const h = P.haste,
      left = Math.max(0, h.seconds - (this.player.tolls.active.elapsed || 0));
    return { left, total: h.seconds, k: left / h.seconds, guttering: left <= h.warn };
  };

  // ---- The ledger's margin ----------------------------------------------------------
  /**
   * Writes a line in the ledger's margin. The margin is the abbey's note beside the
   * two columns: it counts toward neither, and keeps the newest C.LEDGER.memory lines.
   */
  G.writeMargin = function (text) {
    const l = this.ledger?.();
    if (!l) return null;
    if (!Array.isArray(l.margin)) l.margin = [];
    l.margin.push({ text, area: this.area });
    if (l.margin.length > (C.LEDGER?.memory || 24)) l.margin.shift();
    return l.margin;
  };

  // ---- Ringing under a penance ------------------------------------------------------
  const ringToll = G.ringToll;
  /**
   * Rings a toll, optionally under a penance: an id of C.TOLL_PENANCES, or a list
   * of two different ids from Toll VI. Penances are refused before any has been
   * opened at the rope.
   */
  G.ringToll = function (tier, penance = null) {
    const ids = penance == null ? [] : Array.isArray(penance) ? penance : [penance];
    if (ids.length) {
      if (!valid(ids) || !this.penancesOpen()) return false;
      if (ids.length > 1 && !this.penancePairOpen(tier)) return false;
    }
    const out = ringToll.call(this, tier);
    if (!out || !ids.length) return out;
    const a = this.tollState().active;
    a.penances = ids.slice();
    a.penance = ids[0];
    a.elapsed = 0;
    const names = C.penanceNames(ids);
    this.player.hp = Math.min(this.player.hp, this.maxHP());
    if (C.litanyState) {
      const b = C.litanyState(this).banner;
      if (b) b.rank += ' · ' + names;
    }
    for (const id of ids) this.toast(P[id].name, P[id].rule);
    this.record(names + ' taken for Toll ' + C.roman(tier) + '.');
    this.emit('save');
    return out;
  };
  const optionFor = (T, id) => ({
    id,
    label: P[id].name + (T.penances[id] ? ' · kept to Toll ' + C.roman(T.penances[id]) : ''),
    detail: P[id].rule + ' Reward: ' + C.penanceReward(id) + '.'
  });
  /** After the tier is chosen at the rope: ring it plainly or under a penance. */
  G.offerPenances = function (tier) {
    const T = this.tollState(),
      v = this.tollPreview(tier),
      pair = this.penancePairOpen(tier);
    return this.offerChoice({
      music: 'tolls',
      title: v.name + ' · a penance?',
      text:
        'Before you pull, you may bind yourself to a penance for this toll alone. Keep it until ' +
        v.place +
        '’s guardian falls, and the bell pays more. Break the toll, and the penance goes unremembered.' +
        (pair ? ' A toll this deep lets you bind a second penance to the first.' : ''),
      options: [
        {
          id: 'plain',
          label: 'Ring ' + v.name + ' plainly',
          detail: 'No penance. The toll’s own reward.'
        },
        ...Object.keys(P).map(id => optionFor(T, id))
      ],
      resolve: id => {
        if (id === 'plain') this.ringToll(tier, null);
        else if (pair) this.offerSecondPenance(tier, id);
        else this.ringToll(tier, id);
        return true;
      }
    });
  };
  /** From Toll VI: keep the chosen penance alone, or bind a second one to it. */
  G.offerSecondPenance = function (tier, first) {
    const T = this.tollState(),
      v = this.tollPreview(tier);
    if (!P[first] || !this.penancePairOpen(tier)) return false;
    return this.offerChoice({
      music: 'tolls',
      title: v.name + ' · a second penance?',
      text:
        'You have taken the ' +
        P[first].name +
        '. You may bind a second to it. Both hold until the guardian falls, the rewards stack, ' +
        'and the bell adds ' +
        (C.TOLLS.pairItems === 1
          ? 'one more rare piece'
          : C.TOLLS.pairItems + ' more rare pieces') +
        '.' +
        (T.paired ? ' Two penances kept together so far: to Toll ' + C.roman(T.paired) + '.' : ''),
      options: [
        {
          id: 'alone',
          label: 'Keep the ' + P[first].name + ' alone',
          detail: 'Reward: ' + C.penanceReward(first) + '.'
        },
        ...Object.keys(P)
          .filter(id => id !== first)
          .map(id => {
            const o = optionFor(T, id);
            return {
              ...o,
              label: 'Bind the ' + o.label,
              detail: P[id].rule + ' Together: ' + C.penanceReward([first, id]) + '.'
            };
          })
      ],
      resolve: id => {
        this.ringToll(tier, id === 'alone' ? first : [first, id]);
        return true;
      }
    });
  };
  const offerTolls = G.offerTolls;
  G.offerTolls = function () {
    const out = offerTolls.call(this),
      spec = this.pendingChoice;
    if (out && spec && this.penancesOpen())
      spec.resolve = id => this.offerPenances(Number(id.slice(5)));
    return out;
  };

  // ---- Answering under a penance ----------------------------------------------------
  const answerToll = G.answerToll;
  G.answerToll = function (at = this.player) {
    const T = this.tollState(),
      a = T.active,
      ids = (a?.penances || (a?.penance ? [a.penance] : [])).filter(id => P[id]),
      level = Math.min(C.TOLLS.maxItemLevel, this.map?.areaLevel || this.map?.danger || 1),
      out = answerToll.call(this, at);
    if (!out || !ids.length) return out;
    const k = C.TOLLS,
      r = C.penanceStack(ids),
      tier = a.tier,
      key = ids.join('+'),
      names = C.penanceNames(ids),
      gold = Math.round((k.answerGold[0] + k.answerGold[1] * tier) * (r.gold - 1)),
      xp = Math.round((k.answerXP[0] + k.answerXP[1] * tier) * (r.xp - 1)),
      first = ids.filter(id => !T.penances[id]),
      raised = ids.some(id => tier > (T.penances[id] || 0));
    this.player.gold += gold;
    this.player.scrap = (this.player.scrap || 0) + r.scrap;
    for (let i = 0; i < r.items; i++) {
      const q = { x: at.x + 0.6 - i * 0.6, y: at.y - 0.6 },
        spot = C.canStand(this.map, q.x, q.y) ? q : at;
      this.dropLoot(
        'penance:' + key + ':' + tier + ':' + T.answered[tier] + ':' + i,
        spot.x,
        spot.y,
        { level, tier: 'rare' }
      );
    }
    for (const id of ids) T.penances[id] = Math.max(T.penances[id] || 0, tier);
    if (ids.length > 1) T.paired = Math.max(T.paired || 0, tier);
    const extra = [
      gold && '+' + gold + ' gold',
      r.scrap && '+' + r.scrap + ' scrap',
      r.items && '+' + r.items + ' rare ' + (r.items === 1 ? 'piece' : 'pieces')
    ].filter(Boolean);
    const ribbon = id =>
      P[id].name.replace(/^Penance of (the )?/, '').toLowerCase(),
      many = ids.length > 1,
      knot = many
        ? 'The ribbons on the bell-rope are knotted '
        : 'The ribbon on the bell-rope is knotted ',
      tied = first.length > 1 ? ' ribbon are tied' : ' ribbon is tied',
      rope = first.length
        ? 'A ' + first.map(ribbon).join(' and a ') + tied + ' to the bell-rope.'
        : knot + (raised ? 'higher.' : 'again.');
    this.reward(
      names + ' kept',
      (extra.length ? extra.join(', ') + '. ' : '') + rope,
      xp
    );
    this.record(names + ' kept through Toll ' + C.roman(tier) + '.');
    this.writeMargin(names + ' kept through Toll ' + C.roman(tier) + '.');
    this.emit('save');
    return out;
  };
  /** A toll that fades under a penance leaves a line in the margin, too. */
  const breakToll = G.breakToll;
  G.breakToll = function (why) {
    const a = this.player.tolls?.active,
      ids = a?.penances || (a?.penance ? [a.penance] : []),
      tier = a?.tier,
      out = breakToll.call(this, why);
    if (out && ids.length)
      this.writeMargin(
        C.penanceNames(ids.filter(id => P[id])) + ' broken in Toll ' + C.roman(tier) + '.'
      );
    return out;
  };

  // ---- The rules ------------------------------------------------------------------------
  // Silence: the god-prayers are not answered.
  const skill = G.skill;
  G.skill = function (which, ...rest) {
    if (this.hasPenance('silence') && !this.paused) {
      this.toast(P.silence.name, P.silence.refusal, true);
      return false;
    }
    return skill.call(this, which, ...rest);
  };
  // Ash: the candles give no rest.
  const interact = G.interact;
  G.interact = function (o = this.nearest(), ...rest) {
    if (o?.type === 'rest' && this.hasPenance('ash')) {
      this.toast(P.ash.name, P.ash.refusal, true);
      return false;
    }
    return interact.call(this, o, ...rest);
  };
  // The Open Wound: less vitality.
  const maxHP = G.maxHP;
  G.maxHP = function () {
    const n = maxHP.call(this);
    return this.hasPenance('wound') ? Math.round(n * P.wound.vitality) : n;
  };
  // The Short Candle: time spent on the toll's floors burns it down. Once it
  // gutters, the flame sputters every `sputter` seconds until it is out.
  const sputters = left =>
    left > P.haste.warn ? -1 : Math.floor((P.haste.warn - left) / P.haste.sputter);
  const tick = G.tick;
  G.tick = function (dt, input) {
    const out = tick.call(this, dt, input);
    if (!this.hasPenance('haste') || this.paused || this.player.hp <= 0) return out;
    const a = this.player.tolls.active,
      h = P.haste,
      before = h.seconds - a.elapsed;
    a.elapsed += Math.min(dt, 0.05);
    const left = h.seconds - a.elapsed;
    if (left <= 0) {
      this.sound('gutter');
      this.breakToll('The short candle burned out before the guardian fell. The penance is not kept.');
      return out;
    }
    if (before > h.warn && left <= h.warn) {
      this.toast(h.name, 'The short candle gutters. A minute is left to silence the guardian.', true);
      this.emit('caption', { text: 'The short candle gutters.' });
    }
    if (sputters(left) >= 0 && sputters(left) !== sputters(before)) this.sound('gutter');
    return out;
  };

  // ---- Telling the player -------------------------------------------------------------
  const storyChapter = G.storyChapter;
  G.storyChapter = function () {
    const s = storyChapter.call(this),
      ids = this.tollPenances();
    return ids.length && s ? s + ' · ' + C.penanceNames(ids).toUpperCase() : s;
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const q = areaQuest.call(this),
      ids = this.tollPenances();
    if (!q || !ids.length) return q;
    const hint = q.hint;
    return {
      ...q,
      title: q.title + ' · ' + C.penanceNames(ids),
      hint: (...args) =>
        ids
          .map(id =>
            id === 'haste'
              ? 'The short candle: ' + C.clock(this.shortCandle()?.left ?? 0) + ' left. '
              : P[id].name + ': ' + P[id].rule + ' '
          )
          .join('') + (typeof hint === 'function' ? hint(...args) : hint || '')
    };
  };
})();
