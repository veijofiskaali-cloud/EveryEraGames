'use strict';
// Monster voices: the recorded family vocals (audio-library.js) heard when a foe
// first turns on the cleric and when it falls. Families are listed by species,
// because a look is shared by the dead and the living (a `guard` look is an ossuary
// brute and also a court bailiff). Foes in no family, the living among them, keep
// the generic `death`. Only the monstrous guardians roar; the ones who speak (the
// prior, the keepers, the reavers) keep their words in boss-voices.js.
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  C.VOCAL_FAMILIES = {
    ghoul: [
      'shambler',
      'drowned',
      'drowned_hauler',
      'salt_wight',
      'fever_bearer',
      'ab_possessed',
      'penitent',
      'ub_drowned'
    ],
    skeleton: ['guard', 'warden', 'quarry', 'bone_brute', 'frost_revenant'],
    wraith: [
      'listener',
      'watcher',
      'grave_wisp',
      'fen_lantern',
      'memory_thief',
      'st_house_spirit',
      'ub_keeper'
    ],
    // Guardians that roar on meeting and in falling (with `bossdeath`).
    boss: [
      'warden',
      'matron',
      'saint',
      'candle',
      'drowned',
      'quarry',
      'flood_reeve',
      'ub_hollowtree'
    ]
  };
  // Foes of bark and root: the mace lands on wood.
  C.WOODEN_FOES = ['thorn_crawler', 'root_archer', 'ub_hollowtree', 'matron'];
  // At most one meeting voice in this many seconds, so a waking room is not a choir.
  C.VOCAL_NOTICE_GAP = 1.5;

  /** The family whose voice a foe has: 'boss', 'ghoul', 'skeleton', 'wraith' or null. */
  C.vocalFamily = function (e) {
    if (!e) return null;
    const F = C.VOCAL_FAMILIES;
    if (e.boss) return F.boss.includes(e.type) ? 'boss' : null;
    for (const family of ['ghoul', 'skeleton', 'wraith'])
      if (F[family].includes(e.type)) return family;
    return null;
  };
  /** The sound a foe makes in falling. A boss falls with its own cue (boss-sounds.js). */
  G.deathSound = function (e) {
    const family = C.vocalFamily(e);
    if (e?.boss) return C.bossCue ? C.bossCue(e, 'death') : 'bossdeath';
    if (!family) return 'death';
    const fall = 'vocal_' + family + '_death';
    return C.SOUND_LIBRARY?.[fall] ? fall : 'vocal_' + family;
  };
  /** The mace's impact on a foe, by its material. */
  G.impactSound = function (e) {
    if (!e) return 'impact_flesh';
    if (C.WOODEN_FOES.includes(e.type)) return 'impact_wood';
    if (e.type === 'guard') return 'impact_metal';
    return this.bloodless(e) ? 'impact_bone' : 'impact_flesh';
  };

  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    const result = updateEnemy.call(this, e, dt);
    // Once per foe, the first time it is active (noticed, or struck while unaware).
    if (e.active && e.hp > 0 && !e.voiced && !e.summoned) {
      e.voiced = true;
      const family = C.vocalFamily(e);
      const quiet = this.time - (this._lastNotice ?? -99) >= C.VOCAL_NOTICE_GAP;
      // Every boss meets the cleric with its own call (v0.22); others by family.
      const own = e.boss && !!C.bossCue;
      if (own || (family && (family === 'boss' || quiet))) {
        this._lastNotice = this.time;
        this.sound(own ? C.bossCue(e, 'intro') : 'vocal_' + family, e.x, e.y);
      }
    }
    return result;
  };
  const kill = G.kill;
  G.kill = function (e) {
    const fresh = e && !this.worldState().dead.includes(e.id),
      result = kill.call(this, e);
    // A boss with a table of its own already falls with its voice (deathSound).
    if (fresh && e.boss && C.vocalFamily(e) === 'boss' && !C.bossSoundType?.(e))
      this.sound('vocal_boss', e.x, e.y);
    return result;
  };
})();
