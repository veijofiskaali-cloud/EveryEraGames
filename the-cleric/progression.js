'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pointLevels = [2, 4, 6, 8, 10, 12, 15, 18, 21, 24];
  const branches = [
    {
      id: 'mace',
      name: 'The Iron Vow',
      text: 'Control groups, break a cast and answer a perfect guard.'
    },
    {
      id: 'mend',
      name: 'The Living Vow',
      text: 'Turn healing into protection that continues after the prayer.'
    },
    {
      id: 'ritual',
      name: 'The Spoken Vow',
      text: 'Join mace strikes, divine prayers and Mend into a rhythm.'
    }
  ];
  const nodes = [
    {
      id: 'wide_arc',
      effect: 'Fast strikes reach a second foe for 75% damage.',
      branch: 'mace',
      name: 'Wide Arc',
      level: 2,
      requires: [],
      text: 'Your Fast strike reaches a second foe in a wider arc for 75% damage. Power and Stun stay focused; Sweep and Whirlwind already strike groups.'
    },
    {
      id: 'breach',
      effect: 'Every third swing exposes and interrupts.',
      branch: 'mace',
      name: 'Third Toll',
      level: 4,
      requires: ['wide_arc'],
      text: 'Every third successful mace swing exposes its targets for 2 seconds and interrupts ordinary foes. Bosses suffer a brief stagger.'
    },
    {
      id: 'counterstroke',
      effect: 'A perfect guard pulses, interrupts and readies the mace.',
      branch: 'mace',
      name: 'Ringing Guard',
      level: 8,
      requires: ['breach'],
      text: 'A perfect guard sends out a 2.4-step pulse, interrupts nearby ordinary foes and immediately readies your mace.'
    },
    {
      id: 'shockwave',
      effect: 'Third Toll adds a 2.8-step shockwave for 50% damage.',
      branch: 'mace',
      name: 'Bellquake',
      level: 12,
      requires: ['counterstroke'],
      text: 'Third Toll also releases a 2.8-step shockwave for 50% mace damage. It reaches foes outside the swing.'
    },
    {
      id: 'shelter',
      effect: 'Every Mend grants at least 20 protection for 8 seconds.',
      branch: 'mend',
      name: 'Sheltering Hands',
      level: 2,
      requires: [],
      text: 'Every completed Mend gives at least 20 protection for 8 seconds. Works with every god and calling.'
    },
    {
      id: 'afterglow',
      effect: 'Mend heals 6 more each second for 3 seconds.',
      branch: 'mend',
      name: 'Afterglow',
      level: 4,
      requires: ['shelter'],
      text: 'Mend restores 6 more vitality each second for 3 seconds. Moving and attacking do not cancel these pulses. Recasting refreshes them.'
    },
    {
      id: 'release',
      effect: 'Mend clears roots and nearby suppression circles.',
      branch: 'mend',
      name: 'Unbinding Prayer',
      level: 8,
      requires: ['afterglow'],
      text: 'Every Mend removes roots and destroys enemy suppression circles within 3 steps. Choose any Mend discipline with it.'
    },
    {
      id: 'last_candle',
      effect: 'A fatal blow restores 25% vitality instead (60 s).',
      branch: 'mend',
      name: 'The Last Candle',
      level: 12,
      requires: ['release'],
      text: 'A fatal blow instead restores 25% vitality and grants 1 second of protection from hits. Recovers after 60 seconds of play.'
    },
    {
      id: 'reserve',
      effect: 'Every third swing halves the next prayer’s cost.',
      branch: 'ritual',
      name: 'Gathered Prayer',
      level: 2,
      requires: [],
      text: 'Every third successful mace swing halves the devotion cost of your next divine prayer. The charge remains until used.'
    },
    {
      id: 'echo',
      effect: 'Each prayer leaves an echo that strikes for 40%.',
      branch: 'ritual',
      name: 'Answered Prayer',
      level: 4,
      requires: ['reserve'],
      text: 'Each divine prayer leaves a visible echo. After 0.65 seconds it strikes foes within 2 steps for 40% of a light prayer’s base damage.'
    },
    {
      id: 'quickening',
      effect: 'A divine prayer readies a 0.15-second Mend.',
      branch: 'ritual',
      name: 'Ready Mercy',
      level: 8,
      requires: ['echo'],
      text: 'Casting either divine prayer readies a 0.15-second Mend for the next 6 seconds. It keeps its normal cost and healing.'
    },
    {
      id: 'concord',
      effect: 'Alternate prayers: +6 devotion, cooldowns 1.5 s shorter.',
      branch: 'ritual',
      name: 'Living Litany',
      level: 12,
      requires: ['quickening'],
      text: 'Alternate prayer 1 and prayer 2 within 6 seconds to recover 6 devotion and shorten both prayer cooldowns by 1.5 seconds.'
    }
  ];
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  C.MASTERIES = byId;
  C.MASTERY_BRANCHES = branches;
  C.MASTERY_LEVELS = pointLevels;
  const earned = g => pointLevels.filter(n => n <= g.player.level).length;
  function init(g) {
    if (!Array.isArray(g.player.masteries)) g.player.masteries = [];
    if (!g.masteryRuntime)
      g.masteryRuntime = {
        swings: 0,
        afterglow: 0,
        afterglowClock: 0,
        quickMend: 0,
        echoes: [],
        lastPrayer: 0,
        lastPrayerAt: -99
      };
    if (!Number.isFinite(g.player.mercyCooldown)) g.player.mercyCooldown = 0;
    return g.masteryRuntime;
  }
  function sanitize(g) {
    init(g);
    const valid = [];
    for (const id of g.player.masteries) {
      const n = byId[id];
      if (
        n &&
        !valid.includes(id) &&
        g.player.level >= n.level &&
        n.requires.every(r => valid.includes(r)) &&
        valid.length < earned(g)
      )
        valid.push(id);
    }
    g.player.masteries = valid;
    g.player.prayerReserve = valid.includes('reserve') && g.player.prayerReserve === true;
    g.player.mercyCooldown = Math.max(0, Math.min(60, g.player.mercyCooldown));
  }
  G.mastery = function (id) {
    return !!this.player.masteries?.includes(id);
  };
  G.canResetMasteries = function () {
    return (
      (this.safe() ||
        this.objects.some(
          o => ['rest', 'shrine'].includes(o.type) && distance(o, this.player) < 3
        )) &&
      this.time - this.lastCombat > 5 &&
      !this.enemies.some(e => e.hp > 0 && e.active && distance(e, this.player) < 8)
    );
  };
  G.progressionState = function () {
    init(this);
    const available = Math.max(0, earned(this) - this.player.masteries.length),
      nextLevel = pointLevels.find(level => level > this.player.level);
    return {
      earned: earned(this),
      spent: this.player.masteries.length,
      available,
      branches: branches.map(b => ({ ...b })),
      next: nextLevel ? { level: nextLevel, label: 'Next mastery point' } : null,
      nodes: nodes.map(n => {
        const learned = this.mastery(n.id),
          missing = n.requires.filter(id => !this.mastery(id));
        // The tree's own gate (vestry.js): the attribute a first mastery grows from.
        const rooted = learned ? [] : this.masteryPrerequisites?.(n) || [],
          needs = [...rooted, ...missing.map(id => byId[id].name)],
          levelMet = this.player.level >= n.level;
        let lockReason = '';
        if (!learned) {
          if (needs.length || !levelMet)
            lockReason = 'Requires ' + [...needs, ...(levelMet ? [] : ['level ' + n.level])].join(' and ');
          else if (!available)
            lockReason =
              'Needs 1 mastery point — you have 0' +
              (nextLevel ? ' (the next comes at level ' + nextLevel + ')' : '');
        }
        return {
          ...n,
          requires: n.requires.slice(),
          prerequisitesMet: !needs.length,
          levelMet,
          learned,
          canLearn: !learned && !lockReason,
          lockReason
        };
      }),
      canReset: this.player.masteries.length > 0 && this.canResetMasteries(),
      resetHint:
        'Redistribute mastery points for free in a safe settlement or beside a sheltered candle, outside combat.'
    };
  };
  G.learnMastery = function (id) {
    const n = this.progressionState().nodes.find(n => n.id === id);
    if (!n?.canLearn) return false;
    this.player.masteries.push(id);
    this.record('Mastery learned: ' + n.name + '. ' + n.text);
    this.toast('A vow made stronger', n.name + ' · ' + n.text);
    this.sound('level');
    this.emit('changed');
    this.emit('save');
    return true;
  };
  G.resetMasteries = function () {
    if (!this.canResetMasteries() || !this.player.masteries?.length) return false;
    this.player.masteries = [];
    this.player.prayerReserve = false;
    this.masteryRuntime = null;
    init(this);
    this.toast(
      'Your vows are ready to change',
      'All mastery points returned. Choose how you will fight and mend.'
    );
    this.emit('changed');
    this.emit('save');
    return true;
  };
  G.ritualCost = function (which) {
    return (
      (which === 1 ? 20 : 25) * (this.mastery('reserve') && this.player.prayerReserve ? 0.5 : 1)
    );
  };
  G.onMaceHits = function (struck) {
    const r = init(this),
      p = this.player;
    r.swings = (r.swings + 1) % 3;
    if (r.swings !== 0) return;
    if (this.mastery('reserve')) {
      p.prayerReserve = true;
      this.float(p, 'PRAYER READY', '#c4b3e2');
    }
    if (this.mastery('breach')) {
      for (const e of struck)
        if (e.hp > 0) {
          e.exposed = 2;
          e.stagger = Math.max(e.stagger, e.boss ? 0.22 : 0.7);
          if (!e.boss) this.interruptEnemy(e, Math.max(0.7, e.stagger || 0));
        }
      this.float(p, 'THIRD TOLL', '#d6ba77');
    }
    if (this.mastery('shockwave')) {
      for (const e of this.enemies)
        if (e.hp > 0 && distance(e, p) < 2.8 && this.los(p, e))
          this.hurtEnemy(e, this.damage() * 0.5, 'mace');
      this.fx.push({
        type: 'ring',
        x: p.x,
        y: p.y,
        r: 2.8,
        life: 0.4,
        total: 0.4,
        color: '#d8b981'
      });
      this.sound('stone');
    }
  };
  G.onRitualCast = function (which, center, domain) {
    const r = init(this),
      p = this.player;
    p.prayerReserve = false;
    if (this.mastery('echo')) {
      r.echoes.push({
        x: center.x,
        y: center.y,
        domain,
        delay: 0.65,
        damage: (21 + p.level * 3 + this.itemStat('spellPower')) * 0.4,
        area: this.area
      });
      this.fx.push({
        type: 'ring',
        ...center,
        r: 2,
        life: 0.65,
        total: 0.65,
        color: C.DOMAINS[domain].color
      });
    }
    if (this.mastery('quickening')) r.quickMend = 6;
    if (
      this.mastery('concord') &&
      r.lastPrayer &&
      r.lastPrayer !== which &&
      this.time - r.lastPrayerAt <= 6
    ) {
      p.faith = Math.min(this.maxFaith(), p.faith + 6);
      p.skill1CD = Math.max(0, p.skill1CD - 1.5);
      p.skill2CD = Math.max(0, p.skill2CD - 1.5);
      this.float(p, 'LITANY +6', '#c9b5e8');
    }
    r.lastPrayer = which;
    r.lastPrayerAt = this.time;
  };
  G.preventFatalDamage = function () {
    const p = this.player;
    if (!this.mastery('last_candle') || p.mercyCooldown > 0) return false;
    p.hp = Math.max(1, Math.round(this.maxHP() * 0.25));
    p.hurt = 1;
    p.mercyCooldown = 60;
    this.float(p, 'LAST CANDLE', '#e4d29b');
    this.sound('heal');
    this.fx.push({ type: 'ring', x: p.x, y: p.y, r: 2.5, life: 1, total: 1, color: '#f0dca8' });
    return true;
  };
  const healBefore = G.heal;
  G.heal = function () {
    const ok = healBefore.call(this),
      r = init(this);
    if (ok && this.mastery('quickening') && r.quickMend > 0) {
      this.player.healCast = this.player.healCastTotal = 0.15;
      r.quickMend = 0;
    }
    return ok;
  };
  const mendBefore = G.finishHeal;
  G.finishHeal = function () {
    const p = this.player,
      cost = p.mendStyle === 'quick' ? 22 : 30;
    if (p.faith < cost) return mendBefore.call(this);
    const result = mendBefore.call(this),
      r = init(this);
    if (this.mastery('shelter')) {
      p.ward = Math.max(p.ward, 20);
      p.wardTime = 8;
    }
    if (this.mastery('afterglow')) {
      r.afterglow = 3;
      r.afterglowClock = 1;
    }
    if (this.mastery('release')) {
      p.root = 0;
      for (const z of this.zones) if (z.enemy && distance(z, p) < 3) z.life = 0;
    }
    return result;
  };
  const damageBefore = G.takeDamage;
  G.takeDamage = function (n, source, interrupt = false) {
    const before = this.stats.parries;
    const result = damageBefore.call(this, n, source, interrupt);
    if (this.stats.parries > before && this.mastery('counterstroke')) {
      const p = this.player;
      p.attackCD = 0;
      if (p.meleeCooldowns) p.meleeCooldowns.fast = 0;
      for (const e of this.enemies)
        if (e.hp > 0 && distance(e, p) < 2.4 && this.los(p, e)) {
          e.stagger = Math.max(e.stagger, e.boss ? 0.22 : 0.7);
          if (!e.boss) this.interruptEnemy(e, Math.max(0.7, e.stagger || 0));
        }
      this.fx.push({
        type: 'ring',
        x: p.x,
        y: p.y,
        r: 2.4,
        life: 0.4,
        total: 0.4,
        color: '#dcc389'
      });
    }
    return result;
  };
  const tickBefore = G.tick;
  G.tick = function (dt, input = {}) {
    if (this.paused || this.player.hp <= 0) return tickBefore.call(this, dt, input);
    const area = this.area,
      r = init(this),
      step = Math.min(dt, 0.05);
    const result = tickBefore.call(this, dt, input);
    if (this.area !== area || this.paused || this.player.hp <= 0) return result;
    this.player.mercyCooldown = Math.max(0, this.player.mercyCooldown - step);
    r.quickMend = Math.max(0, r.quickMend - step);
    if (r.afterglow > 0) {
      r.afterglowClock -= step;
      if (r.afterglowClock <= 0) {
        r.afterglow--;
        r.afterglowClock += 1;
        const p = this.player,
          amount = Math.min(6, this.maxHP() - p.hp);
        p.hp += amount;
        if (amount > 0) this.float(p, '+' + Math.ceil(amount), '#a9c789');
      }
    }
    for (const echo of r.echoes) {
      echo.delay -= step;
      if (echo.delay <= 0 && !echo.done) {
        echo.done = true;
        if (echo.area !== this.area) continue;
        for (const e of this.enemies)
          if (e.hp > 0 && distance(e, echo) < 2 && this.los(echo, e) && this.los(this.player, e))
            this.hurtEnemy(e, echo.damage, echo.domain);
        this.fx.push({
          type: 'ring',
          x: echo.x,
          y: echo.y,
          r: 2,
          life: 0.3,
          total: 0.3,
          color: C.DOMAINS[echo.domain].color
        });
        this.sound(echo.domain, echo.x, echo.y);
      }
    }
    r.echoes = r.echoes.filter(e => !e.done);
    return result;
  };
  const gainBefore = G.gainXP;
  G.gainXP = function (n) {
    const before = earned(this),
      level = this.player.level,
      result = gainBefore.call(this, n);
    if (earned(this) > before)
      this.toast(
        'Choose a mastery',
        'Open Character → Skills. ' +
          (earned(this) - before) +
          ' new mastery point' +
          (earned(this) - before === 1 ? '' : 's') +
          '.'
      );
    if (this.player.level !== level) this.emit('save');
    return result;
  };
  const loadAreaBefore = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadAreaBefore.call(this, id, notify);
    if (result) {
      this.masteryRuntime = null;
      init(this);
    }
    return result;
  };
  const loadBefore = G.load;
  G.load = function (save) {
    const ok = loadBefore.call(this, save);
    if (ok) {
      sanitize(this);
      this.masteryRuntime = null;
      init(this);
    }
    return ok;
  };
})();
