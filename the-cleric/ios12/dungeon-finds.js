"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hash = (s) => {
    let h = 2166136261;
    for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return (h >>> 0) / 4294967296;
  };
  C.FIND_TUNING = {
    cacheGold: [18, 40],
    remainsGold: [4, 12],
    /** Devotion the burial rite gives back when the coins are buried with them. */
    burialFaith: 18,
    reliquaryChance: 0.5,
    guardianHP: 1.8,
    blessing: { damage: 1.15, regen: 2.5 }
  };
  const EXCLUDED = /* @__PURE__ */ new Set(["village", "inn", "pilgrim_room", "sanctum", "ab_hospice", "ab_abbey"]);
  C.hasDungeonFinds = function(m) {
    if (!m || EXCLUDED.has(m.id) || /^st_/.test(m.id)) return false;
    if (m.theme === "forest" || m.id === "village") return false;
    return (m.actors || []).some((a) => a.type !== "npc");
  };
  const NOTES = {
    grave: [
      "A gravedigger\u2019s tally, scratched on a shovel blade. The count stops at forty-one.",
      "A letter to a sister: \u201CThe names on the doors keep changing. I have started writing mine on my hand.\u201D"
    ],
    water: [
      "A miller\u2019s apprentice wrote the flood levels on the wall. The last mark is above the door.",
      "A ledger page, swollen with water: \u201CPaid in flour. Paid in flour. Paid in blood.\u201D"
    ],
    cloister: [
      "A novice\u2019s copybook. Every line is the same prayer, written smaller each time.",
      "A torn bell-rope with a note tied to it: \u201CDo not ring. Whatever answers is not him.\u201D"
    ],
    fever: [
      "A nurse\u2019s list of patients, each name ticked twice: once for the medicine, once for the prayer.",
      "A child\u2019s drawing of a candle, signed with a name no one in Bellhollow remembers."
    ],
    mine: [
      "A miner\u2019s token, stamped with a debt he would have paid off next spring.",
      "Chalk on a beam: \u201CShift three did not come up. We are still digging toward them.\u201D"
    ],
    marches: [
      "A boundary warden\u2019s report: \u201CBoth sides claim the dead. Neither will bury them.\u201D",
      "A farmer\u2019s deed to a field that is now under the road."
    ],
    blackwood: [
      "A woodcutter\u2019s last mark on a tree: an arrow pointing home, cut twice.",
      "A sack of lantern oil, never opened. The lantern beside it is smashed."
    ],
    pass: [
      "A pass-guard\u2019s orders, frozen stiff: \u201CLet no one through who cannot name their village.\u201D",
      "A courier\u2019s route card. Every stop after the fortress is crossed out."
    ],
    city: [
      "A summons from the court of the returned, addressed to a man who died a hundred years ago.",
      "A shopkeeper\u2019s sign: \u201COpen again.\u201D Someone has scratched out \u201Cagain\u201D."
    ],
    fen: [
      "A fisher\u2019s net weight, carved with a prayer for the drowned.",
      "A promise written on a reed: \u201CI will come back for you when the water goes down.\u201D"
    ],
    coast: [
      "A ship\u2019s manifest listing passengers who were never landed.",
      "A sailor\u2019s knot-book, the last page tied but not finished."
    ],
    any: [
      "A pilgrim\u2019s satchel with half a loaf and a map with Bellhollow circled.",
      "A broken candle and a note: \u201CIf you find this, the way back is to the left.\u201D",
      "A wooden prayer token, worn smooth by a thumb.",
      "A boot, a rosary and a name carved into the stone: \u201CEdrin was here. Edrin went on.\u201D"
    ]
  };
  const BLESSINGS = {
    resolve: {
      name: "Blessing of Resolve",
      text: "Your blows land a little heavier until you leave this place."
    },
    mercy: {
      name: "Blessing of Mercy",
      text: "Your wounds close slowly until you leave this place."
    }
  };
  C.FIND_BLESSINGS = BLESSINGS;
  const placed = /* @__PURE__ */ new WeakMap();
  function open3x3(m, x, y) {
    var _a, _b;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (!C.canStand(m, x + dx + 0.5, y + dy + 0.5) || ((_b = (_a = m.ground) == null ? void 0 : _a[y + dy]) == null ? void 0 : _b[x + dx]) === 3)
          return false;
    return true;
  }
  C.findPlaces = function(m) {
    var _a, _b;
    if (placed.has(m)) return placed.get(m);
    const fixed = [...m.objects || [], ...m.actors || []], exits = (m.objects || []).filter((o) => o.type === "exit"), cells = [];
    for (let y = 1; y < m.h - 1; y++)
      for (let x = 1; x < m.w - 1; x++) {
        const p = { x: x + 0.5, y: y + 0.5 };
        if (!open3x3(m, x, y) || dist(p, m.spawn) < 7) continue;
        if (exits.some((o) => dist(o, p) < 4) || fixed.some((o) => dist(o, p) < 2.2)) continue;
        cells.push({ ...p, r: hash(m.id + ":" + ((_a = m.seed) != null ? _a : "") + ":" + x + "," + y) });
      }
    cells.sort((a, b) => a.r - b.r);
    const taken = [], pick = (apart) => {
      let tries = 0;
      for (const c of cells) {
        if (taken.some((t) => dist(t, c) < apart)) continue;
        if (++tries > 50) break;
        if (!C.route(m, m.spawn, c).length) continue;
        taken.push(c);
        return { x: c.x, y: c.y };
      }
      return null;
    };
    const out = {
      cache: pick(9),
      niche: pick(9),
      remains: pick(7),
      reliquary: hash(m.id + ":reliquary:" + ((_b = m.seed) != null ? _b : "")) < C.FIND_TUNING.reliquaryChance ? pick(10) : null
    };
    placed.set(m, out);
    return out;
  };
  function region(area) {
    var _a, _b;
    return ((_b = (_a = C.regionRoster) == null ? void 0 : _a.call(C, area)) == null ? void 0 : _b[1]) || "any";
  }
  function between([a, b], r) {
    return Math.round(a + (b - a) * r);
  }
  function placeFinds(g) {
    g.blessing = null;
    if (!C.hasDungeonFinds(g.map)) return;
    const p = C.findPlaces(g.map), ws = g.worldState(), run = ws.run || 0, seed = g.area + ":" + run, add = (o) => {
      if (!o || g.objects.some((x) => x.id === o.id)) return;
      g.objects.push({ ...o, find: true, opened: ws.opened.includes(o.id) });
    };
    if (p.cache)
      add({
        id: "find-cache-" + g.area,
        type: "chest",
        loot: true,
        gold: between(C.FIND_TUNING.cacheGold, hash(seed + "gold")),
        level: g.map.areaLevel || g.map.danger,
        x: p.cache.x,
        y: p.cache.y,
        label: "A hidden cache"
      });
    if (p.niche) {
      const kind = hash(seed + "niche") < 0.5 ? "resolve" : "mercy";
      add({
        id: "find-niche-" + g.area,
        type: "find_niche",
        blessingKind: kind,
        x: p.niche.x,
        y: p.niche.y,
        label: "A prayer niche"
      });
    }
    if (p.remains) {
      const pool = [...NOTES[region(g.area)] || [], ...NOTES.any], note = pool[Math.floor(hash(seed + "note") * pool.length)];
      add({
        id: "find-remains-" + g.area,
        type: "find_remains",
        note,
        gold: between(C.FIND_TUNING.remainsGold, hash(seed + "coins")),
        x: p.remains.x,
        y: p.remains.y,
        label: "Remains of a traveller"
      });
    }
    if (p.reliquary)
      add({
        id: "find-reliquary-" + g.area,
        type: "find_reliquary",
        x: p.reliquary.x,
        y: p.reliquary.y,
        label: "A sealed reliquary"
      });
  }
  const loadArea = G.loadArea;
  G.loadArea = function(id, notify) {
    const result = loadArea.call(this, id, notify);
    if (result) placeFinds(this);
    return result;
  };
  const damage = G.damage;
  G.damage = function() {
    const b = this.blessing;
    return damage.call(this) * ((b == null ? void 0 : b.kind) === "resolve" && b.area === this.area ? C.FIND_TUNING.blessing.damage : 1);
  };
  const tick = G.tick;
  G.tick = function(dt, input) {
    const out = tick.call(this, dt, input), b = this.blessing, p = this.player;
    if ((b == null ? void 0 : b.kind) === "mercy" && b.area === this.area && !this.paused && p.hp > 0)
      p.hp = Math.min(this.maxHP(), p.hp + C.FIND_TUNING.blessing.regen * dt);
    return out;
  };
  function guardianId(g, o) {
    return "find-guard-" + o.id + "-" + (g.worldState().run || 0);
  }
  function wakeGuardian(g, o) {
    var _a;
    const roster = (_a = C.regionRoster) == null ? void 0 : _a.call(C, g.area), id = guardianId(g, o);
    if (g.enemies.some((e2) => e2.id === id) || g.worldState().dead.includes(id)) return null;
    let at = { x: o.x + 1.5, y: o.y };
    for (const [dx, dy] of [
      [1.5, 0],
      [-1.5, 0],
      [0, 1.5],
      [0, -1.5],
      [1.1, 1.1],
      [-1.1, -1.1]
    ])
      if (C.canStand(g.map, o.x + dx, o.y + dy)) {
        at = { x: o.x + dx, y: o.y + dy };
        break;
      }
    const e = g.makeEnemy({ id, type: "guard", elite: true, ...at });
    if (roster && g.applyVariant) g.applyVariant(e, roster[2]);
    e.elite = true;
    e.name = "Reliquary Warden";
    e.maxHP = e.hp = Math.round(e.maxHP * C.FIND_TUNING.guardianHP);
    e.active = true;
    e.reliquary = o.id;
    g.enemies.push(e);
    g.fx.push({ type: "ring", x: at.x, y: at.y, r: 1.4, color: "#c9a35a", life: 0.8, total: 0.8 });
    return e;
  }
  C.extendGame("interact", "dungeon-finds", function(next, o) {
    var _a;
    if (!(o == null ? void 0 : o.find) || o.type === "chest") return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const ws = this.worldState(), claim = () => {
      o.opened = true;
      if (!ws.opened.includes(o.id)) ws.opened.push(o.id);
    };
    if (o.type === "find_niche") {
      if (o.opened) {
        this.toast(
          "A quiet niche",
          "The candle has burned down. Its blessing is already with you."
        );
        return true;
      }
      claim();
      const b = BLESSINGS[o.blessingKind];
      this.blessing = { kind: o.blessingKind, area: this.area };
      this.float(this.player, b.name.toUpperCase(), "#efd590");
      this.toast(b.name, b.text);
      this.sound("heal");
      this.emit("save");
      return true;
    }
    if (o.type === "find_remains") {
      if (o.opened) {
        this.emit("text", { title: "Remains of a traveller", text: o.note });
        return true;
      }
      const here = this.map.name, faith = C.FIND_TUNING.burialFaith;
      return this.offerChoice({
        title: "Remains of a traveller",
        text: o.note + "\n\nA purse of " + o.gold + " coins lies under the hand. No one is coming back for it.",
        options: [
          {
            id: "bury",
            label: "Bury them with their coins",
            detail: "Say the rite over them. +" + faith + " devotion. Mercy."
          },
          {
            id: "take",
            label: "Take the coins for the road",
            detail: o.gold + " gold. The dead do not need it. Gain."
          }
        ],
        resolve: (id) => {
          if (o.opened) return null;
          claim();
          this.addNote("Remains in " + here, o.note);
          if (id === "bury") {
            const p = this.player;
            p.faith = Math.min(this.maxFaith(), p.faith + faith);
            this.sound("chant");
            this.float(o, "AT REST", "#dfe8f0");
            this.recordDeed("mercy", "Buried a stranger in " + here + " with their coins");
            return "You lay them straight, close the purse in their hand and say the rite.";
          }
          const gold = this.findGold(o.gold);
          this.sound("chest");
          this.recordDeed("gain", "Took " + gold + " coins from the dead in " + here);
          return "You take " + gold + " coins and say a shorter prayer.";
        }
      });
    }
    if (o.type === "find_reliquary") {
      if (o.opened) {
        this.toast("An empty reliquary", "The relic has already been taken.");
        return true;
      }
      const id = guardianId(this, o), guardian = this.enemies.find((e) => e.id === id && e.hp > 0);
      if (guardian) {
        this.toast("The reliquary is sealed", "Its warden still stands.");
        return true;
      }
      if (!ws.dead.includes(id)) {
        wakeGuardian(this, o);
        this.float(o, "THE SEAL BREAKS", "#c9a35a");
        this.toast("A warden wakes", "Something sworn to the relic rises to keep it.");
        this.sound("quest");
        return true;
      }
      claim();
      (_a = this.dropLoot) == null ? void 0 : _a.call(this, "reliquary:" + o.id, o.x + 0.4, o.y + 0.4, {
        tier: "rare",
        level: this.map.areaLevel || this.map.danger || this.player.level
      });
      this.reward("Relic claimed", "The reliquary opens. Its relic lies at your feet.", 30);
      return true;
    }
    return next(o);
  });
})();
