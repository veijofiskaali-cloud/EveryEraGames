'use strict';
// Flowing mace strings and hidden techniques.
//
// Repeated Fast strikes become a five-move string. Each move starts in the pose
// the previous one ended in, so a held attack flows instead of resetting to the
// ready stance; the string only settles after a short pause.
//
// Certain sequences of attacks are hidden techniques. Nothing in the interface
// lists them: the first time a player performs one, its name appears over the
// paladin and it is remembered in the save (player.techniques).
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /**
   * The Fast string. `frames` are hero_combat frames for windup, strike and
   * follow-through; a move's last frame is the next move's first, so chained
   * strikes never pass through the ready pose (frame 0).
   */
  C.FLOW_MOVES = [
    { id: 'forehand', frames: [1, 2, 3], damage: 1, tempo: 1, lunge: 3, lift: 0, tilt: 0.05 },
    { id: 'backhand', frames: [3, 2, 1], damage: 1, tempo: 1, lunge: 2, lift: 0, tilt: -0.07 },
    { id: 'thrust', frames: [1, 2, 3], damage: 1.05, tempo: 0.95, lunge: 9, lift: 0, tilt: 0.02 },
    { id: 'rising', frames: [3, 2, 1], damage: 1.1, tempo: 1, lunge: 4, lift: 7, tilt: -0.1 },
    { id: 'overhead', frames: [1, 2, 3], damage: 1.35, tempo: 1.18, lunge: 6, lift: 12, tilt: 0.12 }
  ];
  /** Seconds after a strike ends in which the next one continues the string. */
  C.FLOW_WINDOW = 0.55;
  /** Seconds between steps of a technique. */
  C.TECHNIQUE_WINDOW = 1.7;

  /**
   * Hidden techniques. `seq` is matched against the most recent attacks
   * (oldest first); 'fast:overhead' means a Fast strike that was the string's
   * finisher, 'guard' a perfect guard.
   */
  C.TECHNIQUES = {
    tolling_bell: {
      name: 'The Tolling Bell',
      seq: ['fast:overhead', 'power'],
      color: '#f1cf7a'
    },
    pilgrims_cross: {
      name: 'Pilgrim’s Cross',
      seq: ['stun', 'power'],
      color: '#f4ecc8'
    },
    reapers_circle: {
      name: 'Reaper’s Circle',
      seq: ['sweep', 'whirlwind'],
      color: '#c9b6ea'
    },
    answering_stroke: {
      name: 'The Answering Stroke',
      seq: ['guard', 'fast'],
      color: '#ffffff'
    },
    bellfall: {
      name: 'Bellfall',
      seq: ['whirlwind', 'power'],
      color: '#ffb35a'
    },
    hollow_echo: {
      name: 'Hollow Echo',
      seq: ['fast', 'stun', 'fast'],
      color: '#9fd8e0'
    }
  };
  /** Tuning for each technique's payoff. */
  C.TECHNIQUE_TUNING = {
    tolling_bell: { radius: 2.8, damage: 1.25, stagger: 0.7, faith: 10 },
    pilgrims_cross: { damage: 1.6, splash: 1.5, splashDamage: 0.6 },
    reapers_circle: { radius: 0.9, damage: 1.3, pull: 0.6 },
    answering_stroke: { damage: 2.2, interrupt: 1.2 },
    bellfall: { radius: 3.2, damage: 1.8, stagger: 0.9 },
    hollow_echo: { delay: 0.28, damage: 0.9 }
  };

  /**
   * Technique ranks by sequence length: a longer sequence is a stronger and
   * showier technique. `scale` multiplies its damage, `stop` is the hit-stop
   * (seconds of slowed time) it earns.
   */
  C.TECHNIQUE_RANKS = {
    2: { rank: 'Lesser', scale: 1, stop: 0 },
    3: { rank: 'Lesser', scale: 1.25, stop: 0.04 },
    4: { rank: 'Greater', scale: 1.6, stop: 0.12 },
    5: { rank: 'Grand', scale: 2.1, stop: 0.2 },
    6: { rank: 'Grand', scale: 2.7, stop: 0.32 }
  };
  /** Rank of a technique, from the length of its sequence. */
  C.techniqueRank = id => {
    const n = C.TECHNIQUES[id]?.seq.length || 2;
    return C.TECHNIQUE_RANKS[Math.min(6, Math.max(2, n))];
  };
  /** Actions remembered for matching; enough for the longest sequence. */
  C.TECHNIQUE_MEMORY = 12;

  function state(g) {
    return (g.flow ||= { step: -1, endedAt: -99, history: [], move: null, hold: null });
  }
  const fits = (want, h) => (want.includes(':') ? h.kind + ':' + h.move === want : h.kind === want);
  /**
   * The longest technique whose sequence ends with the latest action. Each step
   * must start within the technique window after the previous one ended, so a
   * long whirlwind does not eat the time for the next step. Shorter techniques
   * inside a longer sequence still fire on their own way through it.
   */
  function matchTechnique(history) {
    let best = null;
    for (const [id, tech] of Object.entries(C.TECHNIQUES)) {
      const n = tech.seq.length;
      if (history.length < n || (best && C.TECHNIQUES[best].seq.length >= n)) continue;
      const tail = history.slice(-n);
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        ok = fits(tech.seq[i], tail[i]);
        if (ok && i) {
          const prev = tail[i - 1];
          if (tail[i].t - (prev.t + (prev.d || 0)) > C.TECHNIQUE_WINDOW) ok = false;
        }
      }
      if (ok) best = id;
    }
    return best;
  }
  /** Remembers an action for technique matching. */
  C.flowRecord = function (g, kind, duration = 0, move = null) {
    const s = state(g);
    s.history.push({ kind, move, t: g.time, d: duration });
    if (s.history.length > C.TECHNIQUE_MEMORY) s.history.shift();
    return s;
  };

  // ---- Attack start ----------------------------------------------------------
  const attack = G.attack;
  G.attack = function (kind = 'fast') {
    if (!attack.call(this, kind)) return false;
    const s = state(this),
      p = this.player,
      chained = kind === 'fast' && this.time - s.endedAt <= C.FLOW_WINDOW && s.step >= 0;
    if (kind === 'fast') {
      s.step = chained ? (s.step + 1) % C.FLOW_MOVES.length : 0;
      const move = C.FLOW_MOVES[s.step];
      s.move = move;
      if (move.tempo !== 1) {
        p.attackTotal *= move.tempo;
        p.attack = p.attackTotal;
        p.attackCD = Math.max(p.attackCD, p.attackTotal);
      }
    } else {
      s.step = -1;
      s.move = null;
    }
    s.hold = null;
    C.flowRecord(this, kind, p.attackTotal, s.move?.id || null);
    s.technique = matchTechnique(s.history);
    s.techniqueStart = s.technique ? s.history.at(-C.TECHNIQUES[s.technique].seq.length).t : null;
    return true;
  };

  // ---- Impact -----------------------------------------------------------------
  const damage = G.damage;
  G.damage = function () {
    return damage.call(this) * (this.flowDamage || 1);
  };
  function enemiesWithin(g, r, centre = g.player) {
    return g.enemies.filter(e => e.hp > 0 && dist(e, centre) <= r && g.los(g.player, e));
  }
  function discover(g, id) {
    const p = g.player,
      tech = C.TECHNIQUES[id];
    p.techniques ||= [];
    // The name is announced by the banner (litany-view.js), not as a floating word.
    if (!p.techniques.includes(id)) {
      p.techniques.push(id);
      g.toast('Technique discovered', tech.name);
      g.sound('discover');
      g.record('Technique discovered: ' + tech.name);
      g.emit('save');
    }
  }
  function burst(g, id, x, y, r, extra = {}) {
    const life = id === 'bellfall' ? 0.95 : 0.7;
    g.fx.push({
      type: 'technique',
      technique: id,
      x,
      y,
      r,
      face: g.player.attackFace,
      life,
      total: life,
      color: C.TECHNIQUES[id].color,
      ...extra
    });
  }
  const techniques = {
    tolling_bell(g) {
      const t = C.TECHNIQUE_TUNING.tolling_bell,
        p = g.player;
      for (const e of enemiesWithin(g, t.radius)) {
        g.hurtEnemy(e, g.damage() * t.damage, 'mace');
        if (e.hp > 0) e.stagger = Math.max(e.stagger || 0, e.boss ? 0.2 : t.stagger);
      }
      p.faith = Math.min(g.maxFaith(), p.faith + t.faith);
      g.hitShake = Math.max(g.hitShake || 0, 0.09);
      g.sound('melee_power');
      burst(g, 'tolling_bell', p.x, p.y, t.radius);
    },
    pilgrims_cross(g, primary) {
      const t = C.TECHNIQUE_TUNING.pilgrims_cross,
        at = primary || g.player;
      for (const e of enemiesWithin(g, t.splash, at))
        if (e !== primary) g.hurtEnemy(e, g.damage() * t.splashDamage, 'mace');
      burst(g, 'pilgrims_cross', at.x, at.y, t.splash);
    },
    reapers_circle(g) {
      const t = C.TECHNIQUE_TUNING.reapers_circle,
        p = g.player,
        r = g.weapon().range + 0.22 + C.MELEE_ATTACKS.whirlwind.reach + t.radius;
      for (const e of enemiesWithin(g, r)) {
        const d = dist(e, p);
        if (d > 1.1 && !e.boss) {
          const k = Math.min(t.pull, d - 1);
          const nx = e.x + ((p.x - e.x) / d) * k,
            ny = e.y + ((p.y - e.y) / d) * k;
          if (C.canStand(g.map, nx, ny)) {
            e.x = nx;
            e.y = ny;
          }
        }
        if (d > r - t.radius) g.hurtEnemy(e, g.damage() * C.MELEE_ATTACKS.whirlwind.damage, 'mace');
      }
      burst(g, 'reapers_circle', p.x, p.y, r);
    },
    answering_stroke(g, primary) {
      const t = C.TECHNIQUE_TUNING.answering_stroke;
      if (primary?.hp > 0) g.interruptEnemy(primary, t.interrupt);
      const at = primary || g.player;
      burst(g, 'answering_stroke', at.x, at.y, 1);
    },
    bellfall(g) {
      const t = C.TECHNIQUE_TUNING.bellfall,
        p = g.player;
      for (const e of enemiesWithin(g, t.radius)) {
        g.hurtEnemy(e, g.damage() * t.damage, 'mace');
        if (e.hp > 0) e.stagger = Math.max(e.stagger || 0, e.boss ? 0.25 : t.stagger);
      }
      g.hitShake = Math.max(g.hitShake || 0, 0.14);
      g.sound('melee_whirlwind');
      burst(g, 'bellfall', p.x, p.y, t.radius);
    },
    hollow_echo(g, primary) {
      const t = C.TECHNIQUE_TUNING.hollow_echo;
      state(g).echo = {
        at: g.time + t.delay,
        target: primary?.id || null,
        face: g.player.attackFace
      };
    }
  };
  /** Effects by technique id; litany.js adds the longer techniques here. */
  C.TECHNIQUE_EFFECTS = techniques;
  /** Damage multiplier the technique adds to the strike itself. */
  const strikeBonus = {
    pilgrims_cross: g => C.TECHNIQUE_TUNING.pilgrims_cross.damage,
    reapers_circle: () => C.TECHNIQUE_TUNING.reapers_circle.damage,
    answering_stroke: () => C.TECHNIQUE_TUNING.answering_stroke.damage
  };

  C.TECHNIQUE_STRIKE_BONUS = strikeBonus;

  // Prayers and Mend are steps too, so techniques can weave them between blows.
  const skill = G.skill;
  G.skill = function (which) {
    const out = skill.call(this, which);
    if (out) C.flowRecord(this, which === 2 ? 'rite' : 'prayer', 0.3);
    return out;
  };
  const heal = G.heal;
  G.heal = function () {
    const out = heal.call(this);
    if (out) C.flowRecord(this, 'mend', this.player.healCastTotal || 0.7);
    return out;
  };

  const impact = G.maceImpact;
  G.maceImpact = function () {
    const s = state(this),
      p = this.player,
      tech = s.technique,
      primary = this.enemies.find(e => e.id === p.attackTarget && e.hp > 0);
    const fxBefore = this.fx.length;
    this.flowDamage =
      (s.move?.damage || 1) *
      (tech && strikeBonus[tech] ? strikeBonus[tech](this) * C.techniqueRank(tech).scale : 1);
    try {
      impact.call(this);
    } finally {
      this.flowDamage = 1;
    }
    // Tag this strike's trail so the renderer can draw the string's own shape.
    const swing = this.fx.slice(fxBefore).find(f => f.type === 'swing');
    if (swing && s.move) {
      swing.flow = s.move.id;
      swing.flowStep = s.step;
    }
    if (s.move?.id === 'overhead') {
      this.hitShake = Math.max(this.hitShake || 0, 0.05);
      this.fx.push({
        type: 'technique',
        technique: 'overhead',
        x: p.x + Math.cos(p.attackFace) * 1.1,
        y: p.y + Math.sin(p.attackFace) * 1.1,
        r: 0.9,
        life: 0.45,
        total: 0.45,
        color: '#e8d2a0'
      });
    }
    if (tech) {
      s.technique = null;
      discover(this, tech);
      // The technique's own payoff scales with its rank.
      this.flowDamage = C.techniqueRank(tech).scale;
      try {
        techniques[tech](this, primary);
      } finally {
        this.flowDamage = 1;
      }
      this.onTechnique?.(tech, primary, s.techniqueStart);
    }
  };

  // ---- Per-frame: string timing, perfect guards and echoes ---------------------
  const tick = G.tick;
  G.tick = function (dt, input) {
    const p = this.player,
      before = p.attack;
    const out = tick.call(this, dt, input);
    const s = state(this);
    if (before > 0 && p.attack <= 0) {
      s.endedAt = this.time;
      // Hold the last pose of a Fast move while the string can still continue.
      s.hold = s.move ? { frame: s.move.frames.at(-1), until: this.time + C.FLOW_WINDOW } : null;
    }
    if (s.hold && (this.time > s.hold.until || p.moving || p.guard)) s.hold = null;
    if (s.step >= 0 && this.time - s.endedAt > C.FLOW_WINDOW && p.attack <= 0) {
      s.step = -1;
      s.move = null;
    }
    if (s.echo && this.time >= s.echo.at) {
      const e = s.echo,
        t = C.TECHNIQUE_TUNING.hollow_echo,
        target =
          this.enemies.find(x => x.id === e.target && x.hp > 0) ||
          enemiesWithin(this, this.weapon().range + 0.4)[0];
      s.echo = null;
      if (target) {
        this.hurtEnemy(
          target,
          this.damage() * t.damage * C.techniqueRank('hollow_echo').scale,
          'mace'
        );
        this.fx.push({
          type: 'technique',
          technique: 'hollow_echo',
          x: target.x,
          y: target.y,
          r: 1,
          face: e.face,
          life: 0.5,
          total: 0.5,
          color: C.TECHNIQUES.hollow_echo.color
        });
        this.sound('melee_fast');
      }
    }
    return out;
  };

  // A perfect guard is the game's own 'guard' effect with perfect set.
  const takeDamage = G.takeDamage;
  G.takeDamage = function (...args) {
    const fxBefore = this.fx.length,
      out = takeDamage.apply(this, args);
    if (this.fx.slice(fxBefore).some(f => f.type === 'guard' && f.perfect)) {
      C.flowRecord(this, 'guard');
    }
    return out;
  };

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify);
    if (result) this.flow = null;
    return result;
  };
})();
