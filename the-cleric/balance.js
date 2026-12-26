'use strict';
// The v0.22 balance pass: boss numbers tuned with tools/sim-combat.js.
//
// Before v0.22 an on-curve cleric (level = the area's level, uncommon finds) felled
// every boss in 4-10 seconds and never lost more than 9 % of its vitality in a
// boss fight; the worst single blow took at most 8 %. Each boss below was calibrated (three
// passes, three seeds, the `average` priest) to a smooth curve by its area's danger d:
//   kill time  16 + 1.8 d seconds      (the Hollow Saint, the finale: ×1.2)
//   index      0.25 + 0.045 (d - 2)    damage taken ÷ vitality (the saint: ×1.2)
// Damage never falls below its old value nor above 3.5 times it (one exception, set
// by hand below: the Drowned Headman, 4.2 times). Tables, method and
// outliers: docs/v22-balance.md. The rows are [hp before, damage before, hp, damage].
// Hand-set after the toll runs: the Registrar and the Judge overshot the curve
// (damage 46 -> 38, 38 -> 34), the Headman and the Captain set the Toll VI dip and
// the Toll VII falls (6000/64, damage 51 -> 44); the Flood Reeve's rare blows took
// 29 % at the 3.5x cap, so its damage is held at 30 (it stays an easy fight). After
// the full tables the Fever Keeper (46 -> 40), the Last Keeper (48 -> 40) and Sister
// Ysra (42 -> 36) stood well above their neighbours, most for a cleric behind the curve.
// Foe growth with danger is in C.FOE_SCALING (core.js); the Tolls' own growth per
// tier is in C.TOLLS (tolls.js); penances in C.TOLL_PENANCES (penances.js).
(() => {
  const C = Cleric;
  C.BOSS_BALANCE = {
    ash_cantor: [185, 11, 960, 25],
    warden: [200, 13, 1270, 20],
    candle: [285, 15, 945, 15],
    flood_reeve: [340, 15, 2200, 30],
    matron: [330, 16, 2105, 21],
    miller: [370, 17, 2370, 26],
    st_bearer: [340, 13, 2125, 26],
    drowned: [390, 17, 2105, 48],
    quarry: [420, 17, 2740, 35],
    watch_marshal: [455, 18, 2535, 37],
    st_knight: [290, 12, 3940, 36],
    st_keeper: [420, 15, 3395, 40],
    ab_bandit: [380, 15, 4055, 30],
    corven: [420, 19, 3570, 43],
    ab_overseer: [500, 17, 4665, 35],
    ab_keeper: [470, 16, 4805, 40],
    ab_gardener: [510, 18, 4925, 29],
    ub_custodian: [310, 12, 4365, 42],
    ub_robber: [380, 14, 4440, 36],
    ub_hollowtree: [440, 15, 4980, 34],
    ub_marshal: [490, 16, 4205, 43],
    ub_keeper: [510, 17, 5245, 42],
    ub_judge: [640, 19, 4185, 34],
    ub_drowned: [500, 17, 6000, 72],
    ub_captain: [550, 18, 5170, 40],
    ab_prioress: [570, 19, 6015, 39],
    bound_archivist: [590, 20, 6280, 51],
    st_exile: [520, 18, 5350, 43],
    saint: [740, 21, 3660, 44],
  };
  /** The numbers before v0.22, by boss: { hp, damage } (the simulator's --before). */
  C.BOSS_BALANCE_BEFORE = {};
  for (const [type, [hp, damage, newHP, newDamage]] of Object.entries(C.BOSS_BALANCE)) {
    const boss = C.bosses[type];
    if (!boss) continue;
    C.BOSS_BALANCE_BEFORE[type] = { hp, damage };
    boss.hp = newHP;
    boss.damage = newDamage;
  }
})();
