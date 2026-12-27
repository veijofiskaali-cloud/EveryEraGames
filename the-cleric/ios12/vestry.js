"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), num = (v, fallback) => Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : fallback;
  const hash = (s) => {
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  const roll = (key) => hash(key) / 4294967296;
  C.RARITY_ORDER = ["common", "uncommon", "rare", "relic"];
  C.RARITY_NAMES = { common: "Common", uncommon: "Uncommon", rare: "Rare", relic: "Relic" };
  C.rarityRank = (tier) => Math.max(0, C.RARITY_ORDER.indexOf(tier));
  C.LOOT_SLOT_GROUPS = {
    weapon: "Mace",
    offhand: "Shield / focus",
    head: "Head",
    body: "Torso",
    hands: "Hands",
    legs: "Legs",
    boots: "Feet",
    amulet: "Amulet",
    ring: "Ring"
  };
  C.slotGroup = (slot) => slot === "ring2" ? "ring" : slot;
  const SLOT_ORDER = [
    "weapon",
    "offhand",
    "head",
    "body",
    "hands",
    "legs",
    "boots",
    "amulet",
    "ring",
    "ring2"
  ];
  C.BAG_SORTS = {
    rarity: "Rarity",
    slot: "Slot",
    level: "Level",
    newest: "Newest"
  };
  C.BAG_FILTERS = {
    all: "All",
    weapon: "Maces",
    armor: "Armour",
    jewelry: "Jewellery",
    better: "Better"
  };
  const ARMOUR_SLOTS = ["body", "head", "hands", "legs", "boots", "offhand"], JEWELLERY_SLOTS = ["amulet", "ring", "ring2"];
  C.itemPower = (it) => (Number(it == null ? void 0 : it.itemLevel) || 1) + (Number(it == null ? void 0 : it.upgradeLevel) || 0);
  C.bagSort = function(ids, mode = "rarity", items = C.ITEMS) {
    const order = new Map(ids.map((id, i) => [id, i])), it = (id) => items[id] || {}, name = (id) => String(it(id).name || id), by = {
      rarity: (a, b) => C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier) || C.itemPower(it(b)) - C.itemPower(it(a)) || SLOT_ORDER.indexOf(it(a).slot) - SLOT_ORDER.indexOf(it(b).slot),
      slot: (a, b) => SLOT_ORDER.indexOf(C.slotGroup(it(a).slot)) - SLOT_ORDER.indexOf(C.slotGroup(it(b).slot)) || C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier) || C.itemPower(it(b)) - C.itemPower(it(a)),
      level: (a, b) => C.itemPower(it(b)) - C.itemPower(it(a)) || C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier),
      newest: (a, b) => order.get(b) - order.get(a)
    }[C.BAG_SORTS[mode] ? mode : "rarity"];
    return ids.slice().sort((a, b) => by(a, b) || (mode === "newest" ? 0 : name(a).localeCompare(name(b))) || order.get(a) - order.get(b));
  };
  C.nextBagSort = (mode) => {
    const keys = Object.keys(C.BAG_SORTS);
    return keys[(keys.indexOf(mode) + 1) % keys.length];
  };
  G.isUpgrade = function(id) {
    var _a;
    if (Object.values(this.player.equipment).includes(id)) return false;
    const c = (_a = this.compareItem) == null ? void 0 : _a.call(this, id);
    if (!c || !c.rows.length) return false;
    const better = (r) => r.lowerBetter ? r.delta < 0 : r.delta > 0, worse = (r) => r.lowerBetter ? r.delta > 0 : r.delta < 0;
    return c.rows.some(better) && !c.rows.some(worse);
  };
  G.bagItems = function(o = {}) {
    var _a;
    const worn = new Set(Object.values(this.player.equipment).filter(Boolean)), filter = C.BAG_FILTERS[o.filter] ? o.filter : "all", fits = (it, slot) => it.slot === slot || ["ring", "ring2"].includes(slot) && ["ring", "ring2"].includes(it.slot);
    const ids = this.inventory.filter((id) => {
      const it = C.ITEMS[id];
      if (!it || worn.has(id)) return false;
      if (o.slot) return fits(it, o.slot);
      if (filter === "weapon") return it.slot === "weapon";
      if (filter === "armor") return ARMOUR_SLOTS.includes(it.slot);
      if (filter === "jewelry") return JEWELLERY_SLOTS.includes(it.slot);
      if (filter === "better") return this.isUpgrade(id);
      return true;
    });
    return C.bagSort(ids, o.sort || ((_a = this.settings) == null ? void 0 : _a.bagSort) || "rarity");
  };
  function lockedList(g) {
    if (!Array.isArray(g.player.lockedItems)) g.player.lockedItems = [];
    return g.player.lockedItems;
  }
  G.isLocked = function(id) {
    return lockedList(this).includes(id);
  };
  G.toggleLock = function(id) {
    if (!this.inventory.includes(id)) return false;
    const list = lockedList(this), at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1);
    else list.push(id);
    this.emit("changed");
    this.emit("save");
    return at < 0;
  };
  G.canSalvage = function(id) {
    var _a;
    return !!((_a = this.canTrade) == null ? void 0 : _a.call(this, id)) && !this.isLocked(id);
  };
  G.salvageYield = function(id) {
    const it = C.ITEMS[id];
    if (!it) return 0;
    return (it.tier === "rare" ? 3 : it.tier === "uncommon" ? 2 : 1) + (it.upgradeLevel || 0);
  };
  G.salvageCandidates = function(maxTier = "uncommon", visible = this.inventory) {
    const cap = C.rarityRank(maxTier);
    return visible.filter(
      (id) => {
        var _a;
        return this.canSalvage(id) && C.rarityRank((_a = C.ITEMS[id]) == null ? void 0 : _a.tier) <= cap;
      }
    );
  };
  G.salvageMany = function(ids) {
    var _a, _b;
    let count = 0, fragments = 0;
    const skipped = [];
    this.batchChanges(() => {
      for (const id of [...new Set(ids)]) {
        const gain = this.salvageYield(id);
        if (this.canSalvage(id) && this.salvageItem(id)) {
          count++;
          fragments += gain;
        } else skipped.push(id);
      }
    });
    if (count) {
      (_a = this.toast) == null ? void 0 : _a.call(
        this,
        "Salvaged at the bag",
        count + " piece" + (count === 1 ? "" : "s") + " \xB7 +" + fragments + " fragments"
      );
      (_b = this.sound) == null ? void 0 : _b.call(this, "loot");
    }
    return { count, fragments, skipped };
  };
  C.QUALITY = {
    high: { name: "High", weather: 1, filters: true, fpsCap: 0 },
    medium: { name: "Medium", weather: 0.5, filters: true, fpsCap: 0 },
    low: { name: "Low", weather: 0, filters: false, fpsCap: 30 }
  };
  C.LOOT_FILTER_DEFAULTS = {
    take: "all",
    floor: "common",
    slots: Object.fromEntries(Object.keys(C.LOOT_SLOT_GROUPS).map((k) => [k, true])),
    collect: true
  };
  C.LOOT_TAKE = { all: "Everything", good: "Only the good", none: "Nothing" };
  C.VESTRY_SETTINGS = {
    voices: 0.8,
    uiScale: 1,
    quality: "high",
    bagSort: "rarity",
    questFolded: false,
    // Review F17: combat lessons and the trail are their own settings, not part
    // of "nearby location labels".
    lessons: true,
    trail: true
  };
  C.UI_SCALE = { min: 0.8, max: 1.3, step: 0.05 };
  C.normalizeLootFilter = function(f) {
    const d = C.LOOT_FILTER_DEFAULTS, src = f && typeof f === "object" ? f : {}, slots = src.slots && typeof src.slots === "object" ? src.slots : {};
    return {
      take: C.LOOT_TAKE[src.take] ? src.take : d.take,
      floor: C.RARITY_ORDER.includes(src.floor) ? src.floor : d.floor,
      slots: Object.fromEntries(
        Object.keys(C.LOOT_SLOT_GROUPS).map((k) => [k, typeof slots[k] === "boolean" ? slots[k] : true])
      ),
      collect: typeof src.collect === "boolean" ? src.collect : d.collect
    };
  };
  C.normalizeVestrySettings = function(s) {
    if (!s || typeof s !== "object") return s;
    const d = C.VESTRY_SETTINGS;
    s.voices = clamp(num(s.voices, d.voices), 0, 1);
    const scale = clamp(num(s.uiScale, d.uiScale), C.UI_SCALE.min, C.UI_SCALE.max);
    s.uiScale = Math.round(scale / C.UI_SCALE.step) * C.UI_SCALE.step;
    s.uiScale = Math.round(s.uiScale * 100) / 100;
    s.quality = C.QUALITY[s.quality] ? s.quality : d.quality;
    s.bagSort = C.BAG_SORTS[s.bagSort] ? s.bagSort : d.bagSort;
    s.questFolded = typeof s.questFolded === "boolean" ? s.questFolded : d.questFolded;
    s.lessons = typeof s.lessons === "boolean" ? s.lessons : d.lessons;
    s.trail = typeof s.trail === "boolean" ? s.trail : d.trail;
    s.lootFilter = C.normalizeLootFilter(s.lootFilter);
    return s;
  };
  C.renderQuality = (g) => {
    var _a;
    return C.QUALITY[(_a = g == null ? void 0 : g.settings) == null ? void 0 : _a.quality] || C.QUALITY.high;
  };
  C.lootFilterAllows = function(item, filter) {
    if (!item || !item.slot) return false;
    const f = C.normalizeLootFilter(filter);
    if (f.take === "none") return false;
    const floor = Math.max(C.rarityRank(f.floor), f.take === "good" ? 1 : 0);
    if (C.rarityRank(item.tier) < floor) return false;
    return f.slots[C.slotGroup(item.slot)] !== false;
  };
  G.lootPasses = function(drop) {
    var _a;
    return C.lootFilterAllows(C.ITEMS[drop == null ? void 0 : drop.itemId], (_a = this.settings) == null ? void 0 : _a.lootFilter);
  };
  C.WORLD_KEYS = ["Tab", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  C.worldTakesKey = function(key, windowOpen, target) {
    if (!C.WORLD_KEYS.includes(key) || windowOpen) return false;
    const tag = String((target == null ? void 0 : target.tagName) || "").toUpperCase();
    return !(tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (target == null ? void 0 : target.isContentEditable));
  };
  C.typingTarget = function(target) {
    const tag = String((target == null ? void 0 : target.tagName) || "").toUpperCase(), type = String((target == null ? void 0 : target.type) || "text").toLowerCase();
    if ((target == null ? void 0 : target.isContentEditable) || tag === "TEXTAREA") return true;
    return tag === "INPUT" && !["range", "checkbox", "radio", "button", "submit", "color"].includes(type);
  };
  C.keyName = function(e) {
    const digit = /^Digit(\d)$/.exec(e.code || "");
    if (digit && e.key.length === 1 && !/[a-z]/i.test(e.key)) return digit[1];
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  };
  C.count = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  C.saveSummary = function(s) {
    var _a, _b;
    if (!C.validateSave(s)) return "";
    return [
      (_a = C.cleanPilgrimName) == null ? void 0 : _a.call(C, s.player.name),
      "Level " + (s.player.level || 1),
      ((_b = C.MAPS[s.area]) == null ? void 0 : _b.name) || "Bellhollow"
    ].filter(Boolean).join(" \xB7 ");
  };
  C.shortfall = function(player, cost) {
    const gold = Math.max(0, ((cost == null ? void 0 : cost.gold) || 0) - (player.gold || 0)), scrap = Math.max(0, ((cost == null ? void 0 : cost.scrap) || 0) - (player.scrap || 0));
    return [gold && gold + " more gold", scrap && scrap + " more fragment" + (scrap === 1 ? "" : "s")].filter(Boolean).join(" and ");
  };
  C.peril = function(hp, maxHP) {
    const share = hp / Math.max(1, maxHP);
    return hp > 0 && share < 0.3 ? Math.min(1, (0.3 - share) / 0.25) : 0;
  };
  C.PICKUP_REACH = 1.2;
  C.PHIALS = {
    water: {
      name: "Phial of holy water",
      short: "Holy water",
      restores: "hp",
      share: 0.3,
      key: "phial1",
      color: "#c8473f",
      text: "Restores 30% of your vitality at once."
    },
    oil: {
      name: "Votive oil",
      short: "Votive oil",
      restores: "faith",
      share: 0.35,
      key: "phial2",
      color: "#5f86c9",
      text: "Restores 35% of your devotion at once."
    }
  };
  C.PHIAL_TUNING = {
    /** Carried at most, of each. */
    cap: 3,
    /** Seconds before another phial can be drunk (shared). */
    cooldown: 12,
    /** What a new pilgrimage (and an older save, once) starts with. */
    start: { water: 2, oil: 0 },
    /** Chance that a fallen foe leaves a phial; bosses and chests always do. */
    drop: { foe: 0.06, elite: 0.25 },
    /** Fragment piles: chance from an elite and its size; a boss always leaves `boss`. */
    fragments: { elite: 0.3, eliteCount: 1, boss: 2 }
  };
  function phialState(g) {
    const p = g.player;
    if (!p.phials || typeof p.phials !== "object") p.phials = { ...C.PHIAL_TUNING.start };
    for (const k of Object.keys(C.PHIALS))
      p.phials[k] = clamp(Math.floor(num(p.phials[k], 0)), 0, C.PHIAL_TUNING.cap);
    p.phialCD = clamp(num(p.phialCD, 0), 0, C.PHIAL_TUNING.cooldown);
    return p.phials;
  }
  G.phials = function() {
    const ph = phialState(this);
    return { ...ph, cooldown: this.player.phialCD, cap: C.PHIAL_TUNING.cap };
  };
  G.usePhial = function(kind) {
    var _a, _b;
    const spec = C.PHIALS[kind], ph = phialState(this), p = this.player;
    if (!spec || this.paused || p.hp <= 0 || ph[kind] <= 0 || p.phialCD > 0) return false;
    const max = spec.restores === "hp" ? this.maxHP() : this.maxFaith(), now = p[spec.restores];
    if (now >= max) return false;
    const gain = Math.min(max - now, Math.round(max * spec.share));
    p[spec.restores] = Math.min(max, now + gain);
    ph[kind]--;
    p.phialCD = C.PHIAL_TUNING.cooldown;
    (_a = this.float) == null ? void 0 : _a.call(this, p, "+" + gain + (spec.restores === "hp" ? " vitality" : " devotion"), spec.color);
    (_b = this.sound) == null ? void 0 : _b.call(this, "heal");
    this.emit("changed");
    this.emit("save");
    return true;
  };
  G.addPhial = function(kind, n = 1) {
    const ph = phialState(this);
    if (!C.PHIALS[kind]) return 0;
    const room = Math.max(0, C.PHIAL_TUNING.cap - ph[kind]), add = Math.min(room, n);
    ph[kind] += add;
    return add;
  };
  G.giftDrops = function() {
    const ws = this.worldState();
    if (!Array.isArray(ws.drops)) ws.drops = [];
    return ws.drops.filter((d) => d.type === "gift" && !d.claimed && C.validGift(d));
  };
  G.dropGift = function(source, x, y, gift, amount = 1) {
    if (!C.validGift({ gift, amount })) return null;
    const ws = this.worldState();
    if (!Array.isArray(ws.drops)) ws.drops = [];
    const id = "gift:" + source + ":" + (ws.run || 0);
    let d = ws.drops.find((o) => o.id === id);
    if (d) return d;
    d = {
      id,
      type: "gift",
      gift,
      amount,
      x,
      y,
      label: gift === "fragments" ? amount + " fragment" + (amount === 1 ? "" : "s") : C.PHIALS[gift].short,
      claimed: false
    };
    ws.drops.push(d);
    return d;
  };
  G.giftFull = function(d) {
    return !!d && d.type === "gift" && !!C.PHIALS[d.gift] && phialState(this)[d.gift] >= C.PHIAL_TUNING.cap;
  };
  G.giftHint = function(d) {
    if (!this.giftFull(d)) return d.label;
    return d.label + " \xB7 full " + C.PHIAL_TUNING.cap + "/" + C.PHIAL_TUNING.cap;
  };
  G.collectGift = function(value, manual = false) {
    var _a, _b, _c;
    const id = typeof value === "string" ? value : value == null ? void 0 : value.id, d = this.giftDrops().find((o) => o.id === id);
    if (!d || this.paused || dist(d, this.player) > 2.7) return false;
    if (d.gift === "fragments") this.player.scrap = (Number(this.player.scrap) || 0) + d.amount;
    else if (!this.addPhial(d.gift, d.amount)) {
      if (manual || !d.fullNoted) {
        d.fullNoted = true;
        const cap = C.PHIAL_TUNING.cap;
        (_a = this.toast) == null ? void 0 : _a.call(
          this,
          C.PHIALS[d.gift].short + " is full (" + cap + "/" + cap + ")",
          "Drink one to make room. It stays where it lies.",
          manual
        );
      }
      return false;
    }
    d.claimed = true;
    if (this.giftTarget === d.id) this.giftTarget = null;
    (_b = this.float) == null ? void 0 : _b.call(this, this.player, "+" + d.label, d.gift === "fragments" ? "#cdb27c" : C.PHIALS[d.gift].color);
    (_c = this.sound) == null ? void 0 : _c.call(this, "loot");
    this.emit("changed");
    this.emit("save");
    return true;
  };
  const killBefore = G.kill;
  G.kill = function(e) {
    var _a, _b;
    const ws = this.worldState(), already = (_a = ws.dead) == null ? void 0 : _a.includes(e.id);
    killBefore.call(this, e);
    if (already || e.summoned) return;
    const key = (((_b = this.lootState) == null ? void 0 : _b.seed) || 0) + ":" + this.area + ":" + (ws.run || 0) + ":" + e.id, T = C.PHIAL_TUNING, source = "enemy:" + e.id;
    const phialChance = e.boss ? 1 : e.elite ? T.drop.elite : T.drop.foe;
    if (roll(key + ":phial") < phialChance)
      this.dropGift(
        source + ":phial",
        e.x + 0.4,
        e.y - 0.3,
        e.boss || roll(key + ":kind") < 0.6 ? "water" : "oil"
      );
    if (e.boss) this.dropGift(source + ":fragments", e.x - 0.4, e.y + 0.3, "fragments", T.fragments.boss);
    else if (e.elite && roll(key + ":fragments") < T.fragments.elite)
      this.dropGift(source + ":fragments", e.x - 0.4, e.y + 0.3, "fragments", T.fragments.eliteCount);
  };
  C.extendGame("interact", "vestry", function(next, o) {
    if ((o == null ? void 0 : o.type) === "gift") return this.collectGift(o, true);
    const chest = (o == null ? void 0 : o.type) === "chest" && !o.opened;
    const result = next(o);
    if (result && chest && o.opened)
      this.dropGift("chest:" + o.id, o.x - 0.35, o.y + 0.35, roll(this.area + ":" + o.id) < 0.5 ? "water" : "oil");
    return result;
  });
  const nearestBefore = G.nearest;
  G.nearest = function() {
    const old = nearestBefore.call(this), p = this.player, gift = this.giftDrops().filter((d) => dist(d, p) < 2.35).sort((a, b) => dist(a, p) - dist(b, p))[0];
    return gift && (!old || dist(gift, p) < dist(old, p)) ? gift : old;
  };
  const tickBefore = G.tick;
  G.tick = function(dt, input = {}) {
    const area = this.area, p = this.player, from = { x: p.x, y: p.y };
    tickBefore.call(this, dt, input);
    if (p.phialCD > 0) p.phialCD = Math.max(0, p.phialCD - dt);
    if (this.paused || p.hp <= 0 || area !== this.area) return;
    if (dist(from, p) > 1e-3) this.autoPickup();
    if (this.giftTarget) {
      const d = this.giftDrops().find((o) => o.id === this.giftTarget);
      if (!d || input.dx || input.dy) this.giftTarget = null;
      else if (dist(d, p) < 1.8) {
        this.giftTarget = null;
        this.path = [];
        this.collectGift(d, true);
      }
    }
  };
  const approachBefore = G.approach;
  G.approach = function(o) {
    var _a;
    if ((o == null ? void 0 : o.type) !== "gift") {
      this.giftTarget = null;
      return approachBefore.call(this, o);
    }
    if (!this.giftDrops().some((d) => d.id === o.id)) return false;
    (_a = this.clearAttackTarget) == null ? void 0 : _a.call(this);
    this.moveTo(o.x, o.y);
    if (!this.path.length && dist(o, this.player) > 2.7) return false;
    this.giftTarget = o.id;
    return true;
  };
  G.autoPickup = function() {
    var _a, _b;
    const p = this.player, f = C.normalizeLootFilter((_a = this.settings) == null ? void 0 : _a.lootFilter), taken = [];
    for (const d of ((_b = this.groundDrops) == null ? void 0 : _b.call(this)) || [])
      if (dist(d, p) <= C.PICKUP_REACH && this.lootPasses(d) && this.pickupDrop(d)) taken.push(d.id);
    if (f.collect) {
      for (const d of this.giftDrops())
        if (dist(d, p) <= C.PICKUP_REACH && this.collectGift(d)) taken.push(d.id);
    }
    return taken;
  };
  C.SKILL_BRANCHES = {
    iron: { name: "The Iron Vow", text: "The mace: control, breaking and the answering guard.", caption: [1, 1] },
    living: { name: "The Living Vow", text: "Mend: protection that outlasts the prayer.", caption: [1.5, 0], captionTall: [0, 8] },
    spoken: { name: "The Spoken Vow", text: "Prayer and rhythm.", caption: [6.5, 1] },
    gods: { name: "The Four Who Answer", text: "The gods a cleric may follow.", caption: null },
    penance: { name: "The Penances", text: "What the bell-rope may ask of you, and what it pays.", caption: [7, 4] }
  };
  const ATTRIBUTES = {
    power: { id: "heavy_hand", name: "Heavy Hand", branch: "iron", per: "Mace damage +2", key: "powerPoints" },
    health: { id: "hale_body", name: "Hale Body", branch: "living", per: "Vitality +8", key: "healthPoints" },
    faith: { id: "deep_well", name: "Deep Well", branch: "spoken", per: "Devotion +10", key: "faithPoints" }
  };
  C.SKILL_ATTRIBUTES = ATTRIBUTES;
  C.ATTRIBUTE_MAX = 24;
  const MASTERY_BRANCH = { mace: "iron", mend: "living", ritual: "spoken" };
  const MASTERY_ATTRIBUTE = { mace: "power", mend: "health", ritual: "faith" };
  const TALENT_NODE = { mace: "mace_technique", mend: "mend_discipline" };
  const PLACES = {
    root: [4, 2],
    heavy_hand: [3, 2],
    mastery_mace: [[2, 2], [1, 2], [0, 2], [0, 1]],
    mace_technique: [2, 1],
    refinements: [[2, 3], [1, 3], [0, 3], [0, 4], [1, 4]],
    hale_body: [4, 1],
    mastery_mend: [[4, 0], [5, 0], [6, 0], [7, 0]],
    mend_discipline: [3, 0],
    deep_well: [5, 2],
    mastery_ritual: [[6, 2], [7, 2], [8, 2], [8, 1]],
    gods: [[3, 1], [5, 1], [3, 3], [5, 3]],
    bell_rope: [4, 3]
  };
  const talentLevel = (kind) => {
    var _a;
    return Math.min(...Object.entries(((_a = C.TALENTS) == null ? void 0 : _a[kind]) || {}).filter(([id]) => id !== "balanced").map(([, t]) => t.level || 1));
  };
  C.skillTreeNodes = function() {
    const nodes = [
      { id: "root", kind: "root", branch: null, parent: null, level: 1, cost: null, place: PLACES.root, name: "The Covenant" }
    ];
    for (const [kind, a] of Object.entries(ATTRIBUTES))
      nodes.push({ id: a.id, kind: "attribute", attr: kind, branch: a.branch, parent: "root", level: 1, cost: "development", place: PLACES[a.id], name: a.name });
    for (const b of C.MASTERY_BRANCHES || []) {
      const list = Object.values(C.MASTERIES).filter((m) => m.branch === b.id);
      let parent2 = ATTRIBUTES[MASTERY_ATTRIBUTE[b.id]].id;
      list.forEach((m, i) => {
        nodes.push({ id: m.id, kind: "mastery", branch: MASTERY_BRANCH[b.id], parent: parent2, level: m.level, cost: "mastery", place: PLACES["mastery_" + b.id][i], name: m.name });
        parent2 = m.id;
      });
    }
    nodes.push({ id: "mace_technique", kind: "talent", talent: "mace", branch: "iron", parent: "heavy_hand", level: talentLevel("mace"), cost: null, place: PLACES.mace_technique, name: "Mace technique" });
    let parent = "heavy_hand";
    (C.STRIKE_UPGRADES || []).forEach((s, i) => {
      var _a, _b;
      const id = "strike_" + s.kind, strike = ((_b = (_a = C.MELEE_ATTACKS) == null ? void 0 : _a[s.kind]) == null ? void 0 : _b.name) || s.kind;
      nodes.push({ id, kind: "refinement", strike: s.kind, branch: "iron", parent, level: s.level, cost: null, place: PLACES.refinements[i], name: strike + " refinement", short: strike });
      parent = id;
    });
    nodes.push({ id: "mend_discipline", kind: "talent", talent: "mend", branch: "living", parent: "hale_body", level: talentLevel("mend"), cost: null, place: PLACES.mend_discipline, name: "Mend discipline" });
    Object.keys(C.DOMAINS).forEach((d, i) => {
      nodes.push({ id: "god_" + d, kind: "god", domain: d, branch: "gods", parent: "root", level: 1, cost: null, place: PLACES.gods[i], name: C.DOMAINS[d].god });
    });
    nodes.push({ id: "bell_rope", kind: "rope", branch: "penance", parent: "root", level: 1, cost: null, place: PLACES.bell_rope, name: "The Bell-rope" });
    Object.keys(C.TOLL_PENANCES || {}).forEach((pid, i, all) => {
      const name = C.TOLL_PENANCES[pid].name;
      nodes.push({ id: "penance_" + pid, kind: "penance", penance: pid, branch: "penance", parent: "bell_rope", level: 1, cost: null, fan: i - (all.length - 1) / 2, name, short: name.replace(/^Penance of (the )?/, "") });
    });
    return nodes;
  };
  C.SKILL_GEOMETRY = {
    cellW: 104,
    cellH: 108,
    cols: 9,
    rows: 5,
    top: 34,
    // from a cell's top edge to its ring's centre
    ring: { root: 38, mastery: 29, attribute: 26, talent: 26, refinement: 26, god: 26, rope: 26, penance: 26 },
    rankDrop: 8,
    // the rank chip hangs this far below the ring
    labelGap: 9,
    // ring bottom to the label's top
    lineHeight: 14,
    font: 12,
    labelWidth: { default: 92, god: 62, penance: 62 },
    fan: { wide: 0.74, tall: 1 },
    caption: { w: 112, h: 18 },
    margin: 6,
    maxZoom: 1.25
  };
  C.skillLabelWidth = function(text, font = C.SKILL_GEOMETRY.font) {
    let w = 0;
    for (const ch of String(text))
      w += /[MW]/.test(ch) ? 0.9 : /[A-Z]/.test(ch) ? 0.72 : /[mw]/.test(ch) ? 0.82 : /[iljtfr.,'’:;!]/.test(ch) ? 0.38 : ch === " " ? 0.28 : ch === "-" ? 0.36 : 0.56;
    return Math.ceil(w * font);
  };
  C.skillLabel = function(name, maxWidth) {
    const fits = (s) => C.skillLabelWidth(s) <= maxWidth, trim = (s) => {
      while (s.length > 1 && !fits(s + "\u2026")) s = s.slice(0, -1);
      return s.trimEnd() + "\u2026";
    }, words = String(name).split(/\s+/).filter(Boolean), lines = [];
    let cut = false;
    for (let i = 0; i < words.length; i++) {
      const last = lines.length - 1;
      if (last >= 0 && fits(lines[last] + " " + words[i])) lines[last] += " " + words[i];
      else if (lines.length < 2) lines.push(words[i]);
      else {
        lines[1] = trim(lines[1] + " " + words[i]);
        cut = true;
        break;
      }
    }
    for (let i = 0; i < lines.length; i++)
      if (!fits(lines[i])) {
        lines[i] = trim(lines[i]);
        cut = true;
      }
    return { lines, cut };
  };
  C.skillTreeLayout = function(orientation = "wide") {
    const K = C.SKILL_GEOMETRY, tall = orientation === "tall", list = C.skillTreeNodes(), byId = Object.fromEntries(list.map((n) => [n.id, n])), rope = byId.bell_rope.place, cell = ([c, r]) => tall ? [r, c] : [c, r], px = ([c, r]) => ({ x: Math.round(c * K.cellW + K.cellW / 2), y: Math.round(r * K.cellH + K.top) });
    const nodes = list.map((n) => {
      const place = n.kind === "penance" ? [rope[0] + n.fan * (tall ? K.fan.tall / 1 : K.fan.wide), rope[1] + 1] : n.place, at2 = n.kind === "penance" && tall ? [rope[1] + 1, rope[0] + n.fan * K.fan.tall] : cell(place), { x, y } = px(at2), r = K.ring[n.kind], maxW = K.labelWidth[n.kind] || K.labelWidth.default, label = C.skillLabel(n.short || n.name, maxW), w = Math.max(...label.lines.map((s) => C.skillLabelWidth(s))), top = y + r + K.labelGap, box = { x: x - w / 2, y: top, w, h: label.lines.length * K.lineHeight };
      return {
        ...n,
        place,
        x,
        y,
        r,
        label: { lines: label.lines, cut: label.cut || !!n.short, width: maxW, box },
        box: { x: Math.min(x - r, box.x), y: y - r, w: Math.max(2 * r, w), h: box.y + box.h - (y - r) }
      };
    });
    const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const inside = (n, x, y) => Math.hypot(x - n.x, y - n.y) <= n.r + 3 || x >= n.label.box.x - 2 && x <= n.label.box.x + n.label.box.w + 2 && y >= n.y && y <= n.label.box.y + n.label.box.h + 2 && Math.abs(x - n.x) <= Math.max(n.label.box.w / 2 + 2, 18);
    const edges = nodes.filter((n) => n.parent).map((n) => {
      const a = at[n.parent], STEPS = 200;
      let best = null, start = -1;
      for (let i = 0; i <= STEPS + 1; i++) {
        const t = i / STEPS, x = a.x + (n.x - a.x) * t, y = a.y + (n.y - a.y) * t, free = i <= STEPS && !inside(a, x, y) && !inside(n, x, y);
        if (free && start < 0) start = i;
        if (!free && start >= 0) {
          if (!best || i - 1 - start > best[1] - best[0]) best = [start, i - 1];
          start = -1;
        }
      }
      const [t0, t1] = best ? [best[0] / STEPS, best[1] / STEPS] : [0.5, 0.5], at2 = (t) => [Math.round((a.x + (n.x - a.x) * t) * 10) / 10, Math.round((a.y + (n.y - a.y) * t) * 10) / 10];
      return { from: a.id, to: n.id, x1: at2(t0)[0], y1: at2(t0)[1], x2: at2(t1)[0], y2: at2(t1)[1] };
    });
    const captions = Object.entries(C.SKILL_BRANCHES).filter(([, b]) => b.caption).map(([id, b]) => {
      const [c, r] = tall && b.captionTall || cell(b.caption), width = (tall ? K.rows : K.cols) * K.cellW, x = Math.max(K.caption.w / 2, Math.min(width - K.caption.w / 2, Math.round(c * K.cellW + K.cellW / 2))), y = Math.round(r * K.cellH + K.cellH / 2);
      return { id, name: b.name, text: b.text, x, y, box: { x: x - K.caption.w / 2, y: y - K.caption.h / 2, w: K.caption.w, h: K.caption.h } };
    });
    return {
      orientation,
      width: (tall ? K.rows : K.cols) * K.cellW,
      height: (tall ? K.cols : K.rows) * K.cellH,
      nodes,
      edges,
      captions
    };
  };
  C.skillTreeOrientation = (paneW, paneH) => paneW < paneH * 0.9 ? "tall" : "wide";
  C.skillTreeFit = function(paneW, paneH, layout = C.skillTreeLayout(C.skillTreeOrientation(paneW, paneH))) {
    const K = C.SKILL_GEOMETRY, k = Math.max(0.05, Math.min((paneW - 2 * K.margin) / layout.width, (paneH - 2 * K.margin) / layout.height, K.maxZoom));
    return { k, x: (paneW - layout.width * k) / 2, y: (paneH - layout.height * k) / 2 };
  };
  const SAFE_HINT = "Unlearning and redistributing are free in a safe settlement or beside a sheltered candle, outside combat.";
  const TREE_VERSION = 2;
  C.SKILL_TREE_VERSION = TREE_VERSION;
  function record(g) {
    const p = g.player;
    if (!p.skillTree || typeof p.skillTree !== "object" || Array.isArray(p.skillTree)) p.skillTree = { version: TREE_VERSION, grandfathered: [] };
    if (!Array.isArray(p.skillTree.grandfathered)) p.skillTree.grandfathered = [];
    return p.skillTree;
  }
  const staticNodes = () => Object.fromEntries(C.skillTreeNodes().map((n) => [n.id, n]));
  function rankOf(g, n) {
    var _a, _b, _c, _d, _e, _f, _g;
    const p = g.player;
    switch (n.kind) {
      case "root":
        return 1;
      case "attribute":
        return Math.max(0, Number(p[ATTRIBUTES[n.attr].key]) || 0);
      case "mastery":
        return g.mastery(n.id) ? 1 : 0;
      case "talent":
        return (p[n.talent + "Style"] || "balanced") !== "balanced" ? 1 : 0;
      case "refinement":
        return ((_b = (((_a = g.strikeUpgrades) == null ? void 0 : _a.call(g)) || []).find((s) => s.kind === n.strike)) == null ? void 0 : _b.selected) ? 1 : 0;
      case "god":
        return p.domain === n.domain || p.secondary === n.domain ? 1 : 0;
      case "rope":
        return Number((_d = (_c = g.tollState) == null ? void 0 : _c.call(g)) == null ? void 0 : _d.best) || 0;
      case "penance":
        return Number((_g = (_f = (_e = g.tollState) == null ? void 0 : _e.call(g)) == null ? void 0 : _f.penances) == null ? void 0 : _g[n.penance]) || 0;
    }
    return 0;
  }
  const waived = (g, id) => record(g).grandfathered.includes(id);
  function prerequisiteMet(g, n, all = staticNodes()) {
    return !n.parent || rankOf(g, all[n.parent]) > 0 || waived(g, n.id);
  }
  const requirementName = (n) => n.name + (n.kind === "attribute" ? " (rank 1)" : "");
  function dependents(g, id, all = staticNodes()) {
    return Object.values(all).filter(
      (n) => n.parent === id && ["mastery", "talent", "refinement"].includes(n.kind) && rankOf(g, n) > 0 && !waived(g, n.id)
    );
  }
  const listNames = (names) => names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0] || "";
  function settle(g) {
    const all = staticNodes(), rec = record(g);
    rec.grandfathered = rec.grandfathered.filter(
      (id, i, a) => all[id] && a.indexOf(id) === i && (all[id].kind !== "mastery" || g.mastery(id))
    );
  }
  G.canRefundSkills = function() {
    var _a;
    return !!((_a = this.canResetMasteries) == null ? void 0 : _a.call(this));
  };
  G.masteryPrerequisites = function(m) {
    if (m.requires.length) return [];
    const a = ATTRIBUTES[MASTERY_ATTRIBUTE[m.branch]];
    return !a || (Number(this.player[a.key]) || 0) > 0 || waived(this, m.id) ? [] : [a.name + " (rank 1)"];
  };
  const selectTalentBefore = G.selectTalent;
  G.selectTalent = function(kind, id) {
    var _a;
    const n = staticNodes()[TALENT_NODE[kind]];
    if (n && id !== "balanced" && ((_a = C.TALENTS[kind]) == null ? void 0 : _a[id]) && !prerequisiteMet(this, n)) return false;
    return selectTalentBefore.call(this, kind, id);
  };
  const selectStrikeBefore = G.selectStrikeUpgrade;
  if (selectStrikeBefore)
    G.selectStrikeUpgrade = function(kind, id) {
      const n = staticNodes()["strike_" + kind];
      if (n && !prerequisiteMet(this, n)) return false;
      return selectStrikeBefore.call(this, kind, id);
    };
  G.skillTree = function(orientation = "wide") {
    var _a, _b, _c, _d;
    const prog = this.progressionState(), p = this.player, byId = Object.fromEntries(prog.nodes.map((n) => [n.id, n])), safe = this.canRefundSkills(), tolls = (_a = this.tollState) == null ? void 0 : _a.call(this), penancesOpen = !!((_b = this.penancesOpen) == null ? void 0 : _b.call(this)), strikes = Object.fromEntries((((_c = this.strikeUpgrades) == null ? void 0 : _c.call(this)) || []).map((s) => [s.kind, s])), canTrain = !!((_d = this.canChangeStrikeUpgrade) == null ? void 0 : _d.call(this)), layout = C.skillTreeLayout(orientation), all = Object.fromEntries(layout.nodes.map((n) => [n.id, n])), points = { mastery: prog.available, development: Number(p.points) || 0 }, plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
    const nodes = layout.nodes.map((n) => {
      var _a2, _b2, _c2, _d2, _e, _f, _g, _h, _i, _j, _k;
      const out = { ...n, rank: rankOf(this, n), max: 1, canSpend: false, canRefund: false, requirements: [], lockReason: "", note: "", refundReason: "", effect: "", choices: null, text: "", grandfathered: false };
      const parent = n.parent ? all[n.parent] : null, parentMet = !parent || rankOf(this, parent) > 0, prereq = parentMet || waived(this, n.id), levelMet = p.level >= n.level;
      out.grandfathered = !parentMet && prereq && (out.rank > 0 || n.kind === "talent" || n.kind === "refinement");
      if (parent && parent.kind !== "root" && n.kind !== "penance") out.requirements.push({ text: requirementName(parent), met: prereq });
      if (n.level > 1) out.requirements.push({ text: "Level " + n.level, met: levelMet });
      const requires = [...prereq ? [] : [requirementName(parent)], ...levelMet ? [] : ["level " + n.level]], gate = requires.length ? "Requires " + requires.join(" and ") : "", open = !gate;
      if (out.grandfathered)
        out.note = "Kept from an earlier version of the game (grandfathered): " + requirementName(parent) + " counts as met.";
      const waitsOn = dependents(this, n.id, all);
      if (n.kind === "root") {
        out.rank = p.level;
        out.max = 25;
        out.state = "learned";
        out.effect = "Where every vow begins.";
        out.text = (((_a2 = C.DOMAINS[p.domain]) == null ? void 0 : _a2.god) || "") + (p.secondary ? " and " + C.DOMAINS[p.secondary].god : "") + " \xB7 " + (((_b2 = C.CALLINGS[p.calling]) == null ? void 0 : _b2.name) || "") + ". " + (((_c2 = C.CALLINGS[p.calling]) == null ? void 0 : _c2.text) || "");
        out.note = "A development point comes with every level" + (prog.next ? "; the next mastery point at level " + prog.next.level + "." : ".");
      } else if (n.kind === "attribute") {
        const a = ATTRIBUTES[n.attr];
        out.max = C.ATTRIBUTE_MAX;
        out.requirements.push({ text: "1 development point", met: points.development > 0 });
        out.canSpend = open && points.development > 0 && out.rank < out.max;
        out.effect = a.per + " per rank.";
        out.text = "The first rank opens " + C.SKILL_BRANCHES[a.branch].name + ". One development point is earned at every level.";
        if (!out.canSpend && out.rank < out.max)
          out.lockReason = gate || "Needs 1 development point \u2014 you have 0 (one comes with every level)";
        const pinned = out.rank === 1 && waitsOn.length > 0;
        out.canRefund = out.rank > 0 && safe && !pinned;
        if (pinned)
          out.refundReason = listNames(waitsOn.map((x) => x.name)) + (waitsOn.length === 1 ? " rests" : " rest") + " on the first rank of " + a.name + (waitsOn.some((x) => x.kind === "mastery") ? ": unlearn " + (waitsOn.length === 1 ? "it" : "them") + " first." : ", so it stays.");
        else if (out.rank > 0 && !safe) out.refundReason = SAFE_HINT;
      } else if (n.kind === "mastery") {
        const m = byId[n.id];
        out.requirements.push({ text: "1 mastery point", met: m.learned || points.mastery > 0 });
        out.canSpend = m.canLearn;
        out.lockReason = m.lockReason;
        out.effect = m.effect || "";
        out.text = m.text;
        out.canRefund = m.learned && safe && !waitsOn.length;
        if (m.learned && waitsOn.length) out.refundReason = listNames(waitsOn.map((x) => x.name)) + " rests on it: unlearn that first.";
        else if (m.learned && !safe) out.refundReason = SAFE_HINT;
      } else if (n.kind === "talent") {
        const current = p[n.talent + "Style"] || "balanced", table = ((_d2 = C.TALENTS) == null ? void 0 : _d2[n.talent]) || {};
        out.current = current;
        out.effect = (((_e = table[current]) == null ? void 0 : _e.name) || current) + ": " + (((_f = table[current]) == null ? void 0 : _f.text) || "");
        out.text = (n.talent === "mace" ? "How every mace swing is made. " : "How Mend is prayed. ") + "It costs no point and can be changed freely here; more ways open at higher levels.";
        out.choices = Object.entries(table).map(([id, t]) => {
          const level = t.level || 1, base = id === "balanced";
          return {
            id,
            name: t.name,
            text: t.text,
            level,
            chosen: id === current,
            canChoose: id !== current && p.level >= level && (base || prereq),
            reason: base || prereq && p.level >= level ? "" : "Requires " + [...prereq ? [] : [requirementName(parent)], ...p.level >= level ? [] : ["level " + level]].join(" and ")
          };
        });
        out.canSpend = open && out.choices.some((c) => c.canChoose && c.id !== "balanced");
        out.lockReason = gate;
        out.open = open;
      } else if (n.kind === "refinement") {
        const s = strikes[n.strike];
        out.effect = (s == null ? void 0 : s.selected) ? (((_g = s.choices.find((c) => c.id === s.selected)) == null ? void 0 : _g.name) || "") + ": " + (((_h = s.choices.find((c) => c.id === s.selected)) == null ? void 0 : _h.text) || "") : "Choose one of two ways to refine " + (n.short || n.name) + ".";
        out.text = (((_j = (_i = C.MELEE_ATTACKS) == null ? void 0 : _i[n.strike]) == null ? void 0 : _j.text) || "") + " Trained beside Hester at the forge in Bellhollow; it costs no point and, once trained, can be changed but not given up.";
        out.choices = ((s == null ? void 0 : s.choices) || []).map((c) => ({
          id: c.id,
          name: c.name,
          text: c.text,
          chosen: s.selected === c.id,
          canChoose: open && canTrain && s.selected !== c.id,
          reason: gate || (canTrain ? "" : "Train beside Hester at the forge in Bellhollow")
        }));
        out.lockReason = gate;
        out.open = open;
        if (open && !canTrain && !out.grandfathered) out.note = "Train beside Hester at the forge in Bellhollow.";
        out.canSpend = out.choices.some((c) => c.canChoose);
      } else if (n.kind === "god") {
        const d = C.DOMAINS[n.domain], answered = !!((_k = p.unlocked) == null ? void 0 : _k.includes(n.domain));
        out.info = true;
        out.open = answered;
        out.active = p.domain === n.domain ? "first" : p.secondary === n.domain ? "second" : null;
        out.effect = d.name + " \xB7 prayers: " + d.skill1 + " and " + d.skill2 + ".";
        out.text = d.mace + " " + d.heal;
        if (!answered) out.lockReason = "Not yet answered: " + d.god + " is found on the road";
        else if (!out.rank) out.note = d.god + " has answered. Take up this path at any shrine.";
      } else if (n.kind === "rope") {
        out.info = true;
        out.max = 8;
        out.effect = "Tolls answered at the rope (the best tier).";
        out.text = "A penance may be bound from the first answered toll; a second, from the sixth.";
        if (!out.rank) out.lockReason = "Answer the first toll at the bell-rope";
      } else if (n.kind === "penance") {
        const pen = C.TOLL_PENANCES[n.penance];
        out.info = true;
        out.max = null;
        out.open = penancesOpen;
        out.text = pen.rule;
        out.reward = [
          pen.items ? "+" + pen.items + " rare piece" + (pen.items === 1 ? "" : "s") : "",
          pen.gold ? "gold \xD7" + pen.gold : "",
          pen.scrap ? "+" + pen.scrap + " fragments" : "",
          pen.xp ? "experience \xD7" + pen.xp : ""
        ].filter(Boolean).join(" \xB7 ");
        out.effect = "Pays: " + out.reward + ".";
        if (!penancesOpen) out.lockReason = "Requires The Bell-rope: offered once a toll has been answered";
        else if (!out.rank) out.note = "Bind it at the bell-rope when a toll is rung.";
      }
      if (!out.state)
        out.state = out.rank > 0 ? "learned" : n.cost ? out.canSpend ? "available" : "locked" : out.open ? "available" : "locked";
      return out;
    });
    const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const keep = redistributeKeeps(this, all);
    return {
      orientation: layout.orientation,
      width: layout.width,
      height: layout.height,
      captions: layout.captions,
      points,
      next: prog.next,
      nodes,
      edges: layout.edges.map((e) => ({
        ...e,
        lit: at[e.to].rank > 0 && at[e.from].rank > 0 ? "learned" : at[e.to].state === "available" ? "open" : "locked"
      })),
      canRedistribute: safe && (p.masteries.length > 0 || Object.values(ATTRIBUTES).some((a) => {
        var _a2;
        return (Number(p[a.key]) || 0) > (((_a2 = keep[a.id]) == null ? void 0 : _a2.length) ? 1 : 0);
      })),
      refundHint: SAFE_HINT + " Redistribute returns every mastery point and every attribute rank that nothing chosen rests on.",
      summary: plural(points.mastery, "mastery point") + ", " + plural(points.development, "development point")
    };
  };
  function redistributeKeeps(g, all = staticNodes()) {
    const out = {};
    for (const a of Object.values(ATTRIBUTES))
      out[a.id] = dependents(g, a.id, all).filter((n) => n.kind !== "mastery");
    return out;
  }
  const nodeById = (g, id) => g.skillTree().nodes.find((n) => n.id === id);
  G.spendSkill = function(id, choice) {
    const n = nodeById(this, id);
    if (!n) return false;
    if (n.kind === "mastery") return n.canSpend && this.learnMastery(id);
    if (n.kind === "attribute") return n.canSpend && this.spendPoint(n.attr);
    if (n.kind === "talent") {
      const c = n.choices.find((x) => x.id === choice);
      return !!(c == null ? void 0 : c.canChoose) && this.selectTalent(n.talent, choice);
    }
    if (n.kind === "refinement") {
      const c = n.choices.find((x) => x.id === choice);
      return !!(c == null ? void 0 : c.canChoose) && this.selectStrikeUpgrade(n.strike, choice);
    }
    return false;
  };
  G.refundSkill = function(id) {
    var _a;
    const n = nodeById(this, id);
    if (!(n == null ? void 0 : n.canRefund)) return false;
    const p = this.player;
    if (n.kind === "attribute") {
      const key = ATTRIBUTES[n.attr].key;
      p[key]--;
      p.points++;
    } else if (n.kind === "mastery") {
      p.masteries = p.masteries.filter((m) => m !== id);
      if (id === "reserve") p.prayerReserve = false;
      (_a = this.toast) == null ? void 0 : _a.call(this, "A vow set down", C.MASTERIES[id].name + " \xB7 the mastery point is yours again.");
    } else return false;
    settle(this);
    p.hp = Math.min(p.hp, this.maxHP());
    p.faith = Math.min(p.faith, this.maxFaith());
    this.emit("changed");
    this.emit("save");
    return true;
  };
  G.redistributeSkills = function() {
    var _a;
    if (!this.canRefundSkills()) return false;
    const p = this.player, masteries = p.masteries.length;
    let returned = 0;
    if (masteries) this.resetMasteries();
    returned += masteries;
    settle(this);
    const keep = redistributeKeeps(this), kept = [];
    for (const a of Object.values(ATTRIBUTES)) {
      const n = Number(p[a.key]) || 0, stay = keep[a.id].length && n > 0 ? 1 : 0;
      if (stay) kept.push("One rank of " + a.name + " stays: " + listNames(keep[a.id].map((x) => x.name)) + (keep[a.id].length === 1 ? " rests" : " rest") + " on it.");
      p.points = (Number(p.points) || 0) + n - stay;
      p[a.key] = stay;
      returned += n - stay;
    }
    if (!returned) return false;
    p.hp = Math.min(p.hp, this.maxHP());
    p.faith = Math.min(p.faith, this.maxFaith());
    (_a = this.toast) == null ? void 0 : _a.call(this, "Every vow returned", returned + " point" + (returned === 1 ? "" : "s") + " ready to spend again." + (kept.length ? " " + kept.join(" ") : ""));
    this.emit("changed");
    this.emit("save");
    return true;
  };
  G.migrateSkillTree = function(fromOld) {
    const p = this.player, all = staticNodes(), rec = record(this), added = [];
    for (const n of Object.values(all)) {
      if (!["mastery", "talent", "refinement"].includes(n.kind) || rec.grandfathered.includes(n.id)) continue;
      if (rankOf(this, all[n.parent]) > 0) continue;
      const held = rankOf(this, n) > 0, wasOpen = fromOld && n.kind !== "mastery" && p.level >= n.level;
      if (held || wasOpen) {
        rec.grandfathered.push(n.id);
        added.push(n.id);
      }
    }
    rec.version = TREE_VERSION;
    settle(this);
    return added;
  };
  C.LOOK_DYES = {
    linen: { name: "Undyed linen", swatch: "#c9b48e" },
    bronze: { name: "Bell bronze", hue: 33, sat: 0.6, light: 0.95, swatch: "#a8742f" },
    grey: { name: "Vigil grey", hue: 30, sat: 0.05, light: 0.92, swatch: "#7d7a74" },
    red: { name: "Chapel red", hue: 354, sat: 0.7, light: 0.82, swatch: "#8e1f24" },
    green: { name: "Fen green", hue: 105, sat: 0.4, light: 0.85, swatch: "#45652f" },
    blue: { name: "Night blue", hue: 220, sat: 0.5, light: 0.78, swatch: "#263f73" }
  };
  C.LOOK_DEFAULTS = { dye: "linen", weathering: 0, shade: 0 };
  C.normalizeLook = function(look) {
    const l = look && typeof look === "object" ? look : {};
    return {
      dye: C.LOOK_DYES[l.dye] ? l.dye : "linen",
      weathering: Math.round(clamp(num(l.weathering, 0), 0, 1) * 100) / 100,
      shade: Math.round(clamp(num(l.shade, 0), -1, 1) * 100) / 100
    };
  };
  C.lookFilter = function() {
    return "";
  };
  C.randomLook = function(rnd = Math.random) {
    const dyes = Object.keys(C.LOOK_DYES);
    return C.normalizeLook({
      dye: dyes[Math.floor(rnd() * dyes.length)],
      weathering: Math.round(rnd() * 10) / 10,
      shade: Math.round((rnd() * 2 - 1) * 10) / 10
    });
  };
  G.look = function() {
    this.player.look = C.normalizeLook(this.player.look);
    return this.player.look;
  };
  G.setLook = function(look) {
    this.player.look = C.normalizeLook({ ...this.look(), ...look });
    this.emit("changed");
    this.emit("save");
    return this.player.look;
  };
  C.PILGRIM_NAME = { min: 2, max: 18 };
  C.cleanPilgrimName = function(name) {
    const s = String(name != null ? name : "").replace(/\s+/g, " ").trim();
    if (s.length < C.PILGRIM_NAME.min || s.length > C.PILGRIM_NAME.max) return null;
    if (!/^[\p{L}][\p{L} '’-]*$/u.test(s)) return null;
    return s;
  };
  C.BACKGROUNDS = {
    ringer: {
      name: "The ringer\u2019s child",
      blurb: "You grew up under the bell of a village two valleys away, and learned its ropes before your letters. When it cracked, you were the one who heard it first.",
      gift: "One more phial of holy water, and +20 devotion.",
      bonus: { faith: 20 },
      grant: (g) => g.addPhial("water", 1)
    },
    novice: {
      name: "The hospice novice",
      blurb: "You kept the night lamps at a hospice for the dying. The oil and the prayers were the same each night; only the names changed.",
      gift: "A flask of votive oil, and Mend heals a quarter more.",
      bonus: { mend: 0.25 },
      grant: (g) => g.addPhial("oil", 1)
    },
    penitent: {
      name: "The road penitent",
      blurb: "You walked the pilgrim road for a debt you do not speak of, mending fences and graves for bread. Your hands know iron better than psalms.",
      gift: "Two fragments for the forge, +15 vitality, +3 armour and +2 mace damage.",
      bonus: { health: 15, armor: 3, damage: 2 },
      grant: (g) => {
        g.player.scrap = (Number(g.player.scrap) || 0) + 2;
        return 2;
      }
    }
  };
  G.createPilgrim = function({ name, background, look } = {}) {
    const clean = C.cleanPilgrimName(name), bg = C.BACKGROUNDS[background];
    if (!clean || !bg) return false;
    const p = this.player;
    p.name = clean;
    p.background = background;
    p.look = C.normalizeLook(look);
    phialState(this);
    if (!p.backgroundGranted) {
      bg.grant(this);
      p.backgroundGranted = true;
      if (typeof this.maxHP === 'function') p.hp = this.maxHP();
      if (typeof this.maxFaith === 'function') p.faith = this.maxFaith();
    }
    this.emit("changed");
    this.emit("save");
    return true;
  };
  G.pilgrimName = function() {
    return C.cleanPilgrimName(this.player.name) || "The pilgrim";
  };
  const BASE_NAMES = {
    shambler: "Shambling dead",
    guard: "Grave guard",
    listener: "Listener",
    sealer: "Sealer",
    fire: "Ember caster",
    watcher: "Watcher",
    rat: "Crypt rat"
  };
  const TRAITS = {
    shield: { text: "wards its allies", tip: "Strike it first" },
    summon: { text: "calls the dead", tip: "Strike it first" },
    burst: { text: "bursts when it falls", tip: "Step back from the kill" },
    chill: { text: "chills on a hit" },
    frenzy: { text: "frenzies when hurt" },
    blink: { text: "blinks away" }
  };
  const CASTERS = ["listener", "sealer", "fire", "watcher", "ab_bellbearer", "ab_carrier"];
  const caster = (e) => {
    var _a, _b;
    return !e.boss && (((_b = (_a = C.BESTIARY) == null ? void 0 : _a[e.type]) == null ? void 0 : _b.role) === "ranged" || CASTERS.includes(e.behavior || e.type));
  };
  C.keyLabel = (settings, id) => {
    var _a;
    return (((_a = settings.keys) == null ? void 0 : _a[id]) || C.DEFAULT_KEYS[id]).toUpperCase();
  };
  G.fieldLesson = function(touch = false) {
    const f = this.flags, key = (id) => C.keyLabel(this.settings, id);
    if (this.settings.lessons === false || this.paused || this.player.hp <= 0) return;
    if (touch && !f.learnedTouch) {
      f.learnedTouch = true;
      if (this.player.level < 3) return ["Your first steps", "Tap the ground to walk, or drag your left thumb to steer. Tap a person, a door or a foe to go to it."];
    }
    if (!f.learnedInterrupt || !f.learnedGuard && this.area.startsWith("crypt")) {
      const near = (e) => e.active && e.hp > 0 && dist(e, this.player) < 9 && this.los(this.player, e);
      if (!f.learnedInterrupt && this.enemies.some((e) => caster(e) && near(e))) {
        f.learnedInterrupt = true;
        return ["Interrupt a caster", "Close the distance and " + (touch ? "tap Stun" : "press " + key("stun") + " for Stun") + " before the warning bar fills."];
      }
      if (!f.learnedGuard && this.area.startsWith("crypt") && this.enemies.some(near)) {
        f.learnedGuard = true;
        return ["Guard the first blow", (touch ? "Hold Guard" : "Hold Space or the right mouse button") + " as a blow lands. A perfect guard leaves the foe open."];
      }
    }
    if (!f.learnedCompare) {
      const id = this.inventory.find((id2) => {
        var _a;
        return ((_a = C.ITEMS[id2]) == null ? void 0 : _a.instance) && !Object.values(this.player.equipment).includes(id2) && (C.ITEMS[id2].tier !== "common" || this.isUpgrade(id2));
      });
      if (id) {
        f.learnedCompare = true;
        return ["Compare your find", (touch ? "Open Character" : "Press " + key("inventory") + " for Character") + " and select the new piece. Green changes improve your worn gear."];
      }
    }
  };
  G.foeName = function(e) {
    var _a, _b, _c;
    if (!e) return "";
    if (e.boss) return ((_a = C.bosses[e.type]) == null ? void 0 : _a.name) || e.name || "A guardian";
    return e.name || ((_c = (_b = C.BESTIARY) == null ? void 0 : _b[e.type]) == null ? void 0 : _c.name) || BASE_NAMES[e.behavior || e.type] || "A foe";
  };
  G.foeTraits = function(e) {
    var _a, _b, _c;
    if (!e) return [];
    const out = [], spec = (_a = C.BESTIARY) == null ? void 0 : _a[e.type];
    if ((_b = this.bloodless) == null ? void 0 : _b.call(this, e)) {
      out.push({ kind: "resist", text: "bloodless: Veyra\u2019s blood draws nothing" });
      out.push({ kind: "weak", text: "the Requiem strikes it harder" });
    }
    if (e.boss) out.push({ kind: "resist", text: "roots only slow it" });
    if (caster(e))
      out.push({ kind: "weak", text: "Stun breaks its casting" });
    if ((_c = C.WOODEN_FOES) == null ? void 0 : _c.includes(e.type)) out.push({ kind: "trait", text: "bark and root" });
    for (const t of (spec == null ? void 0 : spec.traits) || [])
      if (TRAITS[t]) out.push({ kind: "trait", text: TRAITS[t].text + (TRAITS[t].tip ? " \xB7 " + TRAITS[t].tip.toLowerCase() : "") });
    return out;
  };
  G.plateFoe = function() {
    const p = this.player, alive = (e) => e && e.hp > 0;
    const target = this.enemies.find((e) => e.id === this.attackTargetId);
    if (alive(target)) return target;
    return this.enemies.filter((e) => alive(e) && e.active && dist(e, p) < 9).sort((a, b) => dist(a, p) - dist(b, p))[0] || null;
  };
  const loadBefore = G.load;
  G.load = function(s) {
    var _a;
    const ok = loadBefore.call(this, s);
    if (!ok) return ok;
    C.normalizeVestrySettings(this.settings);
    const p = this.player;
    phialState(this);
    p.look = C.normalizeLook(p.look);
    if (p.name !== void 0 && !C.cleanPilgrimName(p.name)) delete p.name;
    if (p.background && !C.BACKGROUNDS[p.background]) delete p.background;
    const owned = /* @__PURE__ */ new Set([...this.inventory, ...this.flags.ab_stash || []]);
    p.lockedItems = lockedList(this).filter((id, i, a) => owned.has(id) && a.indexOf(id) === i);
    for (const a of Object.values(ATTRIBUTES)) p[a.key] = Math.max(0, Math.floor(Number(p[a.key]) || 0));
    const saved = (_a = s == null ? void 0 : s.player) == null ? void 0 : _a.skillTree, current = !!saved && saved.version === TREE_VERSION && Array.isArray(saved.grandfathered);
    if (!current) p.skillTree = { version: TREE_VERSION, grandfathered: [] };
    this.migrateSkillTree(!current);
    return ok;
  };
})();
