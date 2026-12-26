"use strict";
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
    ub_drowned: [500, 17, 6e3, 72],
    ub_captain: [550, 18, 5170, 40],
    ab_prioress: [570, 19, 6015, 39],
    bound_archivist: [590, 20, 6280, 51],
    st_exile: [520, 18, 5350, 43],
    saint: [740, 21, 3660, 44]
  };
  C.BOSS_BALANCE_BEFORE = {};
  for (const [type, [hp, damage, newHP, newDamage]] of Object.entries(C.BOSS_BALANCE)) {
    const boss = C.bosses[type];
    if (!boss) continue;
    C.BOSS_BALANCE_BEFORE[type] = { hp, damage };
    boss.hp = newHP;
    boss.damage = newDamage;
  }
})();
