"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype;
  C.VOCAL_FAMILIES = {
    ghoul: [
      "shambler",
      "drowned",
      "drowned_hauler",
      "salt_wight",
      "fever_bearer",
      "ab_possessed",
      "penitent",
      "ub_drowned"
    ],
    skeleton: ["guard", "warden", "quarry", "bone_brute", "frost_revenant"],
    wraith: [
      "listener",
      "watcher",
      "grave_wisp",
      "fen_lantern",
      "memory_thief",
      "st_house_spirit",
      "ub_keeper"
    ],
    // Guardians that roar on meeting and in falling (with `bossdeath`).
    boss: [
      "warden",
      "matron",
      "saint",
      "candle",
      "drowned",
      "quarry",
      "flood_reeve",
      "ub_hollowtree"
    ]
  };
  C.WOODEN_FOES = ["thorn_crawler", "root_archer", "ub_hollowtree", "matron"];
  C.VOCAL_NOTICE_GAP = 1.5;
  C.vocalFamily = function(e) {
    if (!e) return null;
    const F = C.VOCAL_FAMILIES;
    if (e.boss) return F.boss.includes(e.type) ? "boss" : null;
    for (const family of ["ghoul", "skeleton", "wraith"])
      if (F[family].includes(e.type)) return family;
    return null;
  };
  G.deathSound = function(e) {
    var _a;
    const family = C.vocalFamily(e);
    if (e == null ? void 0 : e.boss) return C.bossCue ? C.bossCue(e, "death") : "bossdeath";
    if (!family) return "death";
    const fall = "vocal_" + family + "_death";
    return ((_a = C.SOUND_LIBRARY) == null ? void 0 : _a[fall]) ? fall : "vocal_" + family;
  };
  G.impactSound = function(e) {
    if (!e) return "impact_flesh";
    if (C.WOODEN_FOES.includes(e.type)) return "impact_wood";
    if (e.type === "guard") return "impact_metal";
    return this.bloodless(e) ? "impact_bone" : "impact_flesh";
  };
  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function(e, dt) {
    var _a;
    const result = updateEnemy.call(this, e, dt);
    if (e.active && e.hp > 0 && !e.voiced && !e.summoned) {
      e.voiced = true;
      const family = C.vocalFamily(e);
      const quiet = this.time - ((_a = this._lastNotice) != null ? _a : -99) >= C.VOCAL_NOTICE_GAP;
      const own = e.boss && !!C.bossCue;
      if (own || family && (family === "boss" || quiet)) {
        this._lastNotice = this.time;
        this.sound(own ? C.bossCue(e, "intro") : "vocal_" + family, e.x, e.y);
      }
    }
    return result;
  };
  const kill = G.kill;
  G.kill = function(e) {
    var _a;
    const fresh = e && !this.worldState().dead.includes(e.id), result = kill.call(this, e);
    if (fresh && e.boss && C.vocalFamily(e) === "boss" && !((_a = C.bossSoundType) == null ? void 0 : _a.call(C, e)))
      this.sound("vocal_boss", e.x, e.y);
    return result;
  };
})();
