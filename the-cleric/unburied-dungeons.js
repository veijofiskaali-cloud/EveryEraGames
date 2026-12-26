'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  C.extendGame('interact', 'unburied-dungeons', function (next, o) {
    if (o?.ubChainSupport) {
      if (this.paused || Math.hypot(o.x - this.player.x, o.y - this.player.y) > 3) return false;
      this.toast(
        this.flags.ub_ship_support_broken ? 'The ship support collapsed' : 'The weak ship support',
        this.flags.ub_ship_support_broken
          ? 'The captain’s chain has brought the timber down.'
          : 'Stand behind the support when the captain aims his chain. Move aside before it strikes.'
      );
      return true;
    }
    if (!o?.ubDungeonEvidence) return next(o);
    if (this.paused || Math.hypot(o.x - this.player.x, o.y - this.player.y) > 3) return false;
    if (!this.flags[o.flag]) {
      this.flag(o.flag);
      this.addNote(o.label, o.text);
      this.reward('A record recovered', o.text, 30);
      this.emit('save');
    }
    this.emit('text', { title: o.label, text: o.text });
    return true;
  });
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadArea.call(this, id, notify);
    if (result && id === 'ub_ship_depths') {
      const support = this.objects.find(o => o.ubChainSupport);
      if (support && this.flags.ub_ship_support_broken) support.label = 'Collapsed ship support';
    }
    return result;
  };
  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    const result = updateEnemy.call(this, e, dt);
    if (
      e.type === 'ub_captain' &&
      e.active &&
      !e.ubSupportHint &&
      !this.flags.ub_ship_support_broken
    ) {
      e.ubSupportHint = true;
      this.toast(
        'The weak ship support',
        'Stand behind the marked timber. Lure the captain’s chain across it, then dodge.'
      );
      this.emit('caption', { text: 'Lure the captain’s chain through the marked support.' });
    }
    return result;
  };
  const resolveHazard = G.resolveHazard;
  G.resolveHazard = function (h) {
    const result = resolveHazard.call(this, h),
      captain = h.source;
    if (
      this.area !== 'ub_ship_depths' ||
      this.flags.ub_ship_support_broken ||
      !h.pull ||
      h.kind !== 'line' ||
      captain?.type !== 'ub_captain' ||
      captain.hp <= 0
    )
      return result;
    const support = this.objects.find(o => o.ubChainSupport);
    if (!support || !this.hazardContains(h, support) || !this.los({ x: h.x, y: h.y }, support))
      return result;
    this.flag('ub_ship_support_broken');
    support.label = 'Collapsed ship support';
    captain.stagger = Math.max(captain.stagger || 0, 2.5);
    captain.recover = Math.max(captain.recover || 0, 2.5);
    captain.state = 'recover';
    captain.exposed = Math.max(captain.exposed || 0, 4);
    this.hurtEnemy(captain, 45, 'physical');
    this.sound('stone');
    this.fx.push({
      type: 'ring',
      x: support.x,
      y: support.y,
      r: 2,
      life: 0.8,
      total: 0.8,
      color: '#d7b276'
    });
    this.toast(
      'The support collapses',
      'The chain struck the timber. The captain is staggered and exposed.'
    );
    this.emit('save');
    return result;
  };
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if (e.type === 'ub_marshal' && (e.ubShieldOpenUntil || 0) <= this.time) {
      if (type === 'mace' && this.player.meleeKind === 'power') {
        e.ubShieldOpenUntil = this.time + 3;
        this.float(e, 'SHIELD OPEN', '#e2c989');
        this.sound('guardhit');
      } else {
        n *= 0.45;
        if ((e.ubShieldHintAt || 0) <= this.time) {
          e.ubShieldHintAt = this.time + 2;
          this.float(e, 'POWER OPENS SHIELD', '#d4bf99');
        }
      }
    }
    return hurtEnemy.call(this, e, n, type);
  };
  const kill = G.kill;
  G.kill = function (e) {
    const dead = this.worldState().dead.includes(e.id);
    const result = kill.call(this, e);
    if (!dead && C.UNBURIED_DUNGEONS.some(d => d.boss === e.type)) {
      const key = e.type === 'ub_judge' ? 'ub_judge_dead' : 'ub_boss_' + e.type.slice(3) + '_dead';
      this.flag(key);
      this.emit('save');
    }
    return result;
  };
})();
