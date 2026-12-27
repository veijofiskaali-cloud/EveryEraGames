'use strict';
// v0.23 "The Vestry": the rules behind the menu layer. Everything here is plain
// data and functions, safe to load in Node; the screens are in vestry-view.js.
//
//   - the bag: sorting, filters, item locks and bulk salvage;
//   - the loot filter: what is taken by walking over it, and what stays;
//   - phials: holy water and votive oil, their drops and the shared cooldown;
//   - the skill tree ("the Reliquary of Vows"): nodes, layout, ranks, spending,
//     refunds and redistribution, on top of progression.js, core.js and
//     afterbell.js's existing rules;
//   - settings: the new keys (voices, UI scale, graphics quality, the bag's sort,
//     the quest fold, the loot filter) and their normalisation;
//   - the cleric's look, name and background;
//   - the traits shown on a foe's name plate, read from the real combat rules.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    num = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : fallback);
  const hash = s => {
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  /** A number in [0, 1) fixed by a key, so drops do not depend on Math.random. */
  const roll = key => hash(key) / 4294967296;

  // ---------------------------------------------------------------- rarity and slots
  C.RARITY_ORDER = ['common', 'uncommon', 'rare', 'relic'];
  C.RARITY_NAMES = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', relic: 'Relic' };
  /** 0 for common … 3 for relic; unknown tiers count as common. */
  C.rarityRank = tier => Math.max(0, C.RARITY_ORDER.indexOf(tier));
  /** Slot groups for the loot filter. Both ring slots are one group. */
  C.LOOT_SLOT_GROUPS = {
    weapon: 'Mace',
    offhand: 'Shield / focus',
    head: 'Head',
    body: 'Torso',
    hands: 'Hands',
    legs: 'Legs',
    boots: 'Feet',
    amulet: 'Amulet',
    ring: 'Ring'
  };
  C.slotGroup = slot => (slot === 'ring2' ? 'ring' : slot);
  const SLOT_ORDER = [
    'weapon',
    'offhand',
    'head',
    'body',
    'hands',
    'legs',
    'boots',
    'amulet',
    'ring',
    'ring2'
  ];

  // ---------------------------------------------------------------- the bag
  C.BAG_SORTS = {
    rarity: 'Rarity',
    slot: 'Slot',
    level: 'Level',
    newest: 'Newest'
  };
  C.BAG_FILTERS = {
    all: 'All',
    weapon: 'Maces',
    armor: 'Armour',
    jewelry: 'Jewellery',
    better: 'Better'
  };
  const ARMOUR_SLOTS = ['body', 'head', 'hands', 'legs', 'boots', 'offhand'],
    JEWELLERY_SLOTS = ['amulet', 'ring', 'ring2'];
  /** The level shown on a piece: its item level plus its forge level. */
  C.itemPower = it => (Number(it?.itemLevel) || 1) + (Number(it?.upgradeLevel) || 0);
  /**
   * Sorts bag ids. Stable: equal pieces keep their order in the bag.
   * @param {string[]} ids item ids in bag order (oldest first)
   * @param {string} mode a key of C.BAG_SORTS
   * @param {object} [items] the item table (C.ITEMS)
   * @returns {string[]} a new array
   */
  C.bagSort = function (ids, mode = 'rarity', items = C.ITEMS) {
    const order = new Map(ids.map((id, i) => [id, i])),
      it = id => items[id] || {},
      name = id => String(it(id).name || id),
      by = {
        rarity: (a, b) =>
          C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier) ||
          C.itemPower(it(b)) - C.itemPower(it(a)) ||
          SLOT_ORDER.indexOf(it(a).slot) - SLOT_ORDER.indexOf(it(b).slot),
        slot: (a, b) =>
          SLOT_ORDER.indexOf(C.slotGroup(it(a).slot)) - SLOT_ORDER.indexOf(C.slotGroup(it(b).slot)) ||
          C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier) ||
          C.itemPower(it(b)) - C.itemPower(it(a)),
        level: (a, b) =>
          C.itemPower(it(b)) - C.itemPower(it(a)) ||
          C.rarityRank(it(b).tier) - C.rarityRank(it(a).tier),
        newest: (a, b) => order.get(b) - order.get(a)
      }[C.BAG_SORTS[mode] ? mode : 'rarity'];
    return ids
      .slice()
      .sort((a, b) => by(a, b) || (mode === 'newest' ? 0 : name(a).localeCompare(name(b))) || order.get(a) - order.get(b));
  };
  /** The next sort in C.BAG_SORTS after `mode` (the toolbar cycles them). */
  C.nextBagSort = mode => {
    const keys = Object.keys(C.BAG_SORTS);
    return keys[(keys.indexOf(mode) + 1) % keys.length];
  };
  /**
   * Whether wearing `id` would be a plain gain: no compared stat worse and at
   * least one better than the piece it replaces (an empty slot counts as nothing).
   */
  G.isUpgrade = function (id) {
    if (Object.values(this.player.equipment).includes(id)) return false;
    const c = this.compareItem?.(id);
    if (!c || !c.rows.length) return false;
    const better = r => (r.lowerBetter ? r.delta < 0 : r.delta > 0),
      worse = r => (r.lowerBetter ? r.delta > 0 : r.delta < 0);
    return c.rows.some(better) && !c.rows.some(worse);
  };
  /**
   * The bag: unworn pieces, filtered and sorted.
   * @param {{filter?:string, sort?:string, slot?:string|null}} [o]
   */
  G.bagItems = function (o = {}) {
    const worn = new Set(Object.values(this.player.equipment).filter(Boolean)),
      filter = C.BAG_FILTERS[o.filter] ? o.filter : 'all',
      fits = (it, slot) =>
        it.slot === slot || (['ring', 'ring2'].includes(slot) && ['ring', 'ring2'].includes(it.slot));
    const ids = this.inventory.filter(id => {
      const it = C.ITEMS[id];
      if (!it || worn.has(id)) return false;
      if (o.slot) return fits(it, o.slot);
      if (filter === 'weapon') return it.slot === 'weapon';
      if (filter === 'armor') return ARMOUR_SLOTS.includes(it.slot);
      if (filter === 'jewelry') return JEWELLERY_SLOTS.includes(it.slot);
      if (filter === 'better') return this.isUpgrade(id);
      return true;
    });
    return C.bagSort(ids, o.sort || this.settings?.bagSort || 'rarity');
  };
  function lockedList(g) {
    if (!Array.isArray(g.player.lockedItems)) g.player.lockedItems = [];
    return g.player.lockedItems;
  }
  G.isLocked = function (id) {
    return lockedList(this).includes(id);
  };
  /** Locks or unlocks a piece against sale and salvage. Returns the new state. */
  G.toggleLock = function (id) {
    if (!this.inventory.includes(id)) return false;
    const list = lockedList(this),
      at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1);
    else list.push(id);
    this.emit('changed');
    this.emit('save');
    return at < 0;
  };
  /** Whether the bag may salvage a piece: the forge's rule, and not locked. */
  G.canSalvage = function (id) {
    return !!this.canTrade?.(id) && !this.isLocked(id);
  };
  /** Fragments a piece would give (the forge's own yield, loot.js). */
  G.salvageYield = function (id) {
    const it = C.ITEMS[id];
    if (!it) return 0;
    return (it.tier === 'rare' ? 3 : it.tier === 'uncommon' ? 2 : 1) + (it.upgradeLevel || 0);
  };
  /** Unworn, unlocked, salvageable pieces of `maxTier` or lower. */
  G.salvageCandidates = function (maxTier = 'uncommon', visible = this.inventory) {
    const cap = C.rarityRank(maxTier);
    return visible.filter(
      id => this.canSalvage(id) && C.rarityRank(C.ITEMS[id]?.tier) <= cap
    );
  };
  /**
   * Salvages several pieces. Locked, worn and unsalvageable ids are skipped.
   * @returns {{count:number, fragments:number, skipped:string[]}}
   */
  G.salvageMany = function (ids) {
    let count = 0,
      fragments = 0;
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
      this.toast?.(
        'Salvaged at the bag',
        count + ' piece' + (count === 1 ? '' : 's') + ' · +' + fragments + ' fragments'
      );
      this.sound?.('loot');
    }
    return { count, fragments, skipped };
  };

  // ---------------------------------------------------------------- settings
  C.QUALITY = {
    high: { name: 'High', weather: 1, filters: true, fpsCap: 0 },
    medium: { name: 'Medium', weather: 0.5, filters: true, fpsCap: 0 },
    low: { name: 'Low', weather: 0, filters: false, fpsCap: 30 }
  };
  C.LOOT_FILTER_DEFAULTS = {
    take: 'all',
    floor: 'common',
    slots: Object.fromEntries(Object.keys(C.LOOT_SLOT_GROUPS).map(k => [k, true])),
    collect: true
  };
  C.LOOT_TAKE = { all: 'Everything', good: 'Only the good', none: 'Nothing' };
  C.VESTRY_SETTINGS = {
    voices: 0.8,
    uiScale: 1,
    quality: 'high',
    bagSort: 'rarity',
    questFolded: false,
    // Review F17: combat lessons and the trail are their own settings, not part
    // of "nearby location labels".
    lessons: true,
    trail: true
  };
  C.UI_SCALE = { min: 0.8, max: 1.3, step: 0.05 };
  /** A loot filter with every field present and valid. */
  C.normalizeLootFilter = function (f) {
    const d = C.LOOT_FILTER_DEFAULTS,
      src = f && typeof f === 'object' ? f : {},
      slots = src.slots && typeof src.slots === 'object' ? src.slots : {};
    return {
      take: C.LOOT_TAKE[src.take] ? src.take : d.take,
      floor: C.RARITY_ORDER.includes(src.floor) ? src.floor : d.floor,
      slots: Object.fromEntries(
        Object.keys(C.LOOT_SLOT_GROUPS).map(k => [k, typeof slots[k] === 'boolean' ? slots[k] : true])
      ),
      collect: typeof src.collect === 'boolean' ? src.collect : d.collect
    };
  };
  /**
   * Adds the v0.23 settings to a settings object, clamping broken values back to
   * their defaults. Mutates and returns `s`.
   */
  C.normalizeVestrySettings = function (s) {
    if (!s || typeof s !== 'object') return s;
    const d = C.VESTRY_SETTINGS;
    s.voices = clamp(num(s.voices, d.voices), 0, 1);
    const scale = clamp(num(s.uiScale, d.uiScale), C.UI_SCALE.min, C.UI_SCALE.max);
    s.uiScale = Math.round(scale / C.UI_SCALE.step) * C.UI_SCALE.step;
    s.uiScale = Math.round(s.uiScale * 100) / 100;
    s.quality = C.QUALITY[s.quality] ? s.quality : d.quality;
    s.bagSort = C.BAG_SORTS[s.bagSort] ? s.bagSort : d.bagSort;
    s.questFolded = typeof s.questFolded === 'boolean' ? s.questFolded : d.questFolded;
    s.lessons = typeof s.lessons === 'boolean' ? s.lessons : d.lessons;
    s.trail = typeof s.trail === 'boolean' ? s.trail : d.trail;
    s.lootFilter = C.normalizeLootFilter(s.lootFilter);
    return s;
  };
  /** The renderer's quality row for a game. */
  C.renderQuality = g => C.QUALITY[g?.settings?.quality] || C.QUALITY.high;

  // ---------------------------------------------------------------- loot filter
  /**
   * Whether the loot filter takes a piece on contact. Pure.
   * @param {{tier?:string, slot?:string}} item
   * @param {object} filter a loot filter (normalised here)
   */
  C.lootFilterAllows = function (item, filter) {
    if (!item || !item.slot) return false;
    const f = C.normalizeLootFilter(filter);
    if (f.take === 'none') return false;
    const floor = Math.max(C.rarityRank(f.floor), f.take === 'good' ? 1 : 0);
    if (C.rarityRank(item.tier) < floor) return false;
    return f.slots[C.slotGroup(item.slot)] !== false;
  };
  /** Whether a ground drop passes this game's loot filter. */
  G.lootPasses = function (drop) {
    return C.lootFilterAllows(C.ITEMS[drop?.itemId], this.settings?.lootFilter);
  };
  /**
   * Whether the game swallows a key's browser default (review UI-01). Tab, Space and
   * the arrows belong to the world (map, guard, walking) only while no window is
   * open and the key was not pressed in a field; otherwise the browser keeps them
   * for focus, buttons, sliders and typing.
   */
  C.WORLD_KEYS = ['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  C.worldTakesKey = function (key, windowOpen, target) {
    if (!C.WORLD_KEYS.includes(key) || windowOpen) return false;
    const tag = String(target?.tagName || '').toUpperCase();
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
  };
  /** Whether a key event's target is a place text is typed into. */
  C.typingTarget = function (target) {
    const tag = String(target?.tagName || '').toUpperCase(),
      type = String(target?.type || 'text').toLowerCase();
    if (target?.isContentEditable || tag === 'TEXTAREA') return true;
    return tag === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'submit', 'color'].includes(type);
  };
  /**
   * The key a press means. Letters ignore case, and the digit row counts as digits
   * whatever Shift or the keyboard layout types there: Shift holds the ground for a
   * strike, so Shift+1 must still be the first prayer.
   */
  C.keyName = function (e) {
    const digit = /^Digit(\d)$/.exec(e.code || '');
    if (digit && e.key.length === 1 && !/[a-z]/i.test(e.key)) return digit[1];
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  };
  /** "1 fragment", "2 fragments". */
  C.count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  /** One line about a saved journey for the title: who, how far along, where. */
  C.saveSummary = function (s) {
    if (!C.validateSave(s)) return '';
    return [
      C.cleanPilgrimName?.(s.player.name),
      'Level ' + (s.player.level || 1),
      C.MAPS[s.area]?.name || 'Bellhollow'
    ]
      .filter(Boolean)
      .join(' · ');
  };
  /** What a purchase or a forging still lacks ("12 more gold"), or ''. */
  C.shortfall = function (player, cost) {
    const gold = Math.max(0, (cost?.gold || 0) - (player.gold || 0)),
      scrap = Math.max(0, (cost?.scrap || 0) - (player.scrap || 0));
    return [gold && gold + ' more gold', scrap && scrap + ' more fragment' + (scrap === 1 ? '' : 's')]
      .filter(Boolean)
      .join(' and ');
  };
  /** How near to falling: 0 above 30% vitality (the vitals frame's own mark), 1 at the last. */
  C.peril = function (hp, maxHP) {
    const share = hp / Math.max(1, maxHP);
    return hp > 0 && share < 0.3 ? Math.min(1, (0.3 - share) / 0.25) : 0;
  };
  /** Distance (tiles) at which passing drops and phials are taken by walking. */
  C.PICKUP_REACH = 1.2;

  // ---------------------------------------------------------------- phials
  C.PHIALS = {
    water: {
      name: 'Phial of holy water',
      short: 'Holy water',
      restores: 'hp',
      share: 0.3,
      key: 'phial1',
      color: '#c8473f',
      text: 'Restores 30% of your vitality at once.'
    },
    oil: {
      name: 'Votive oil',
      short: 'Votive oil',
      restores: 'faith',
      share: 0.35,
      key: 'phial2',
      color: '#5f86c9',
      text: 'Restores 35% of your devotion at once.'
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
    if (!p.phials || typeof p.phials !== 'object') p.phials = { ...C.PHIAL_TUNING.start };
    for (const k of Object.keys(C.PHIALS))
      p.phials[k] = clamp(Math.floor(num(p.phials[k], 0)), 0, C.PHIAL_TUNING.cap);
    p.phialCD = clamp(num(p.phialCD, 0), 0, C.PHIAL_TUNING.cooldown);
    return p.phials;
  }
  G.phials = function () {
    const ph = phialState(this);
    return { ...ph, cooldown: this.player.phialCD, cap: C.PHIAL_TUNING.cap };
  };
  /**
   * Drinks a phial. Fails (false) with none left, during the cooldown, when the
   * cleric is already full, fallen or the game is paused.
   */
  G.usePhial = function (kind) {
    const spec = C.PHIALS[kind],
      ph = phialState(this),
      p = this.player;
    if (!spec || this.paused || p.hp <= 0 || ph[kind] <= 0 || p.phialCD > 0) return false;
    const max = spec.restores === 'hp' ? this.maxHP() : this.maxFaith(),
      now = p[spec.restores];
    if (now >= max) return false;
    const gain = Math.min(max - now, Math.round(max * spec.share));
    p[spec.restores] = Math.min(max, now + gain);
    ph[kind]--;
    p.phialCD = C.PHIAL_TUNING.cooldown;
    this.float?.(p, '+' + gain + (spec.restores === 'hp' ? ' vitality' : ' devotion'), spec.color);
    this.sound?.('heal');
    this.emit('changed');
    this.emit('save');
    return true;
  };
  /** Adds phials up to the cap; returns how many fitted. */
  G.addPhial = function (kind, n = 1) {
    const ph = phialState(this);
    if (!C.PHIALS[kind]) return 0;
    const room = Math.max(0, C.PHIAL_TUNING.cap - ph[kind]),
      add = Math.min(room, n);
    ph[kind] += add;
    return add;
  };

  // Gifts: phials and fragment piles lying on the ground (world drops of type 'gift').
  G.giftDrops = function () {
    const ws = this.worldState();
    if (!Array.isArray(ws.drops)) ws.drops = [];
    return ws.drops.filter(d => d.type === 'gift' && !d.claimed && C.validGift(d));
  };
  G.dropGift = function (source, x, y, gift, amount = 1) {
    if (!C.validGift({ gift, amount })) return null;
    const ws = this.worldState();
    if (!Array.isArray(ws.drops)) ws.drops = [];
    const id = 'gift:' + source + ':' + (ws.run || 0);
    let d = ws.drops.find(o => o.id === id);
    if (d) return d;
    d = {
      id,
      type: 'gift',
      gift,
      amount,
      x,
      y,
      label: gift === 'fragments' ? amount + ' fragment' + (amount === 1 ? '' : 's') : C.PHIALS[gift].short,
      claimed: false
    };
    ws.drops.push(d);
    return d;
  };
  /** Whether a phial gift cannot be taken because its kind is at the cap. */
  G.giftFull = function (d) {
    return !!d && d.type === 'gift' && !!C.PHIALS[d.gift] && phialState(this)[d.gift] >= C.PHIAL_TUNING.cap;
  };
  /** The interact hint for a gift: its label, marked when its kind is full. */
  G.giftHint = function (d) {
    if (!this.giftFull(d)) return d.label;
    return d.label + ' · full ' + C.PHIAL_TUNING.cap + '/' + C.PHIAL_TUNING.cap;
  };
  /**
   * Takes a gift within reach. A phial is left lying when its kind is full: a
   * deliberate take (interact, click) says so every time; walking over it says
   * so once per drop.
   */
  G.collectGift = function (value, manual = false) {
    const id = typeof value === 'string' ? value : value?.id,
      d = this.giftDrops().find(o => o.id === id);
    if (!d || this.paused || dist(d, this.player) > 2.7) return false;
    if (d.gift === 'fragments') this.player.scrap = (Number(this.player.scrap) || 0) + d.amount;
    else if (!this.addPhial(d.gift, d.amount)) {
      if (manual || !d.fullNoted) {
        d.fullNoted = true;
        const cap = C.PHIAL_TUNING.cap;
        this.toast?.(
          C.PHIALS[d.gift].short + ' is full (' + cap + '/' + cap + ')',
          'Drink one to make room. It stays where it lies.',
          manual
        );
      }
      return false;
    }
    d.claimed = true;
    if (this.giftTarget === d.id) this.giftTarget = null;
    this.float?.(this.player, '+' + d.label, d.gift === 'fragments' ? '#cdb27c' : C.PHIALS[d.gift].color);
    this.sound?.('loot');
    this.emit('changed');
    this.emit('save');
    return true;
  };
  const killBefore = G.kill;
  G.kill = function (e) {
    const ws = this.worldState(),
      already = ws.dead?.includes(e.id);
    killBefore.call(this, e);
    if (already || e.summoned) return;
    const key = (this.lootState?.seed || 0) + ':' + this.area + ':' + (ws.run || 0) + ':' + e.id,
      T = C.PHIAL_TUNING,
      source = 'enemy:' + e.id;
    const phialChance = e.boss ? 1 : e.elite ? T.drop.elite : T.drop.foe;
    if (roll(key + ':phial') < phialChance)
      this.dropGift(
        source + ':phial',
        e.x + 0.4,
        e.y - 0.3,
        e.boss || roll(key + ':kind') < 0.6 ? 'water' : 'oil'
      );
    if (e.boss) this.dropGift(source + ':fragments', e.x - 0.4, e.y + 0.3, 'fragments', T.fragments.boss);
    else if (e.elite && roll(key + ':fragments') < T.fragments.elite)
      this.dropGift(source + ':fragments', e.x - 0.4, e.y + 0.3, 'fragments', T.fragments.eliteCount);
  };
  C.extendGame('interact', 'vestry', function (next, o) {
    if (o?.type === 'gift') return this.collectGift(o, true);
    const chest = o?.type === 'chest' && !o.opened;
    const result = next(o);
    if (result && chest && o.opened)
      this.dropGift('chest:' + o.id, o.x - 0.35, o.y + 0.35, roll(this.area + ':' + o.id) < 0.5 ? 'water' : 'oil');
    return result;
  });
  const nearestBefore = G.nearest;
  G.nearest = function () {
    const old = nearestBefore.call(this),
      p = this.player,
      gift = this.giftDrops()
        .filter(d => dist(d, p) < 2.35)
        .sort((a, b) => dist(a, p) - dist(b, p))[0];
    return gift && (!old || dist(gift, p) < dist(old, p)) ? gift : old;
  };
  const tickBefore = G.tick;
  G.tick = function (dt, input = {}) {
    const area = this.area,
      p = this.player,
      from = { x: p.x, y: p.y };
    tickBefore.call(this, dt, input);
    if (p.phialCD > 0) p.phialCD = Math.max(0, p.phialCD - dt);
    if (this.paused || p.hp <= 0 || area !== this.area) return;
    // Taken by walking: a drop that falls at a standing cleric's feet waits for a step.
    if (dist(from, p) > 0.001) this.autoPickup();
    // A gift clicked from afar: taken by hand on arrival, whatever the filter says.
    if (this.giftTarget) {
      const d = this.giftDrops().find(o => o.id === this.giftTarget);
      if (!d || input.dx || input.dy) this.giftTarget = null;
      else if (dist(d, p) < 1.8) {
        this.giftTarget = null;
        this.path = [];
        this.collectGift(d, true);
      }
    }
  };
  const approachBefore = G.approach;
  G.approach = function (o) {
    if (o?.type !== 'gift') {
      this.giftTarget = null;
      return approachBefore.call(this, o);
    }
    if (!this.giftDrops().some(d => d.id === o.id)) return false;
    this.clearAttackTarget?.();
    this.moveTo(o.x, o.y);
    if (!this.path.length && dist(o, this.player) > 2.7) return false;
    this.giftTarget = o.id;
    return true;
  };
  /**
   * Takes what lies within C.PICKUP_REACH: equipment the loot filter passes, and
   * phials and fragments when "collect on contact" is on. Returns what was taken.
   */
  G.autoPickup = function () {
    const p = this.player,
      f = C.normalizeLootFilter(this.settings?.lootFilter),
      taken = [];
    for (const d of this.groundDrops?.() || [])
      if (dist(d, p) <= C.PICKUP_REACH && this.lootPasses(d) && this.pickupDrop(d)) taken.push(d.id);
    if (f.collect)
      for (const d of this.giftDrops())
        if (dist(d, p) <= C.PICKUP_REACH && this.collectGift(d)) taken.push(d.id);
    return taken;
  };

  // ---------------------------------------------------------------- the skill tree
  // v0.24 fix pass: a real tree. Only the root is lit for a new cleric (and the god
  // they follow). Every other node has one prerequisite, its `parent`, and a level;
  // it opens when the parent is learned and the level is reached, and point nodes
  // then cost a point of their kind. Nodes sit on a 9 x 5 grid (`place` is
  // [column, row]) sized so that no name label can touch another node.
  C.SKILL_BRANCHES = {
    iron: { name: 'The Iron Vow', text: 'The mace: control, breaking and the answering guard.', caption: [1, 1] },
    living: { name: 'The Living Vow', text: 'Mend: protection that outlasts the prayer.', caption: [1.5, 0], captionTall: [0, 8] },
    spoken: { name: 'The Spoken Vow', text: 'Prayer and rhythm.', caption: [6.5, 1] },
    gods: { name: 'The Four Who Answer', text: 'The gods a cleric may follow.', caption: null },
    penance: { name: 'The Penances', text: 'What the bell-rope may ask of you, and what it pays.', caption: [7, 4] }
  };
  const ATTRIBUTES = {
    power: { id: 'heavy_hand', name: 'Heavy Hand', branch: 'iron', per: 'Mace damage +2', key: 'powerPoints' },
    health: { id: 'hale_body', name: 'Hale Body', branch: 'living', per: 'Vitality +8', key: 'healthPoints' },
    faith: { id: 'deep_well', name: 'Deep Well', branch: 'spoken', per: 'Devotion +10', key: 'faithPoints' }
  };
  C.SKILL_ATTRIBUTES = ATTRIBUTES;
  /** Attribute points come one per level, so a single attribute can hold at most this many. */
  C.ATTRIBUTE_MAX = 24;
  const MASTERY_BRANCH = { mace: 'iron', mend: 'living', ritual: 'spoken' };
  const MASTERY_ATTRIBUTE = { mace: 'power', mend: 'health', ritual: 'faith' };
  const TALENT_NODE = { mace: 'mace_technique', mend: 'mend_discipline' };
  // Where each node stands: [column, row] on the grid. Chains run through
  // neighbouring cells, so every unlock line is short and crosses nothing.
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
  /** The lowest level at which a technique other than the first can be chosen. */
  const talentLevel = kind =>
    Math.min(...Object.entries(C.TALENTS?.[kind] || {}).filter(([id]) => id !== 'balanced').map(([, t]) => t.level || 1));
  /**
   * The tree's static nodes: id, kind, branch, parent (its one prerequisite), level
   * (the character level it needs), cost ('mastery' | 'development' | null) and
   * place ([column, row]).
   */
  C.skillTreeNodes = function () {
    const nodes = [
      { id: 'root', kind: 'root', branch: null, parent: null, level: 1, cost: null, place: PLACES.root, name: 'The Covenant' }
    ];
    for (const [kind, a] of Object.entries(ATTRIBUTES))
      nodes.push({ id: a.id, kind: 'attribute', attr: kind, branch: a.branch, parent: 'root', level: 1, cost: 'development', place: PLACES[a.id], name: a.name });
    for (const b of C.MASTERY_BRANCHES || []) {
      const list = Object.values(C.MASTERIES).filter(m => m.branch === b.id);
      let parent = ATTRIBUTES[MASTERY_ATTRIBUTE[b.id]].id;
      list.forEach((m, i) => {
        nodes.push({ id: m.id, kind: 'mastery', branch: MASTERY_BRANCH[b.id], parent, level: m.level, cost: 'mastery', place: PLACES['mastery_' + b.id][i], name: m.name });
        parent = m.id;
      });
    }
    nodes.push({ id: 'mace_technique', kind: 'talent', talent: 'mace', branch: 'iron', parent: 'heavy_hand', level: talentLevel('mace'), cost: null, place: PLACES.mace_technique, name: 'Mace technique' });
    let parent = 'heavy_hand';
    (C.STRIKE_UPGRADES || []).forEach((s, i) => {
      const id = 'strike_' + s.kind,
        strike = C.MELEE_ATTACKS?.[s.kind]?.name || s.kind;
      nodes.push({ id, kind: 'refinement', strike: s.kind, branch: 'iron', parent, level: s.level, cost: null, place: PLACES.refinements[i], name: strike + ' refinement', short: strike });
      parent = id;
    });
    nodes.push({ id: 'mend_discipline', kind: 'talent', talent: 'mend', branch: 'living', parent: 'hale_body', level: talentLevel('mend'), cost: null, place: PLACES.mend_discipline, name: 'Mend discipline' });
    Object.keys(C.DOMAINS).forEach((d, i) => {
      nodes.push({ id: 'god_' + d, kind: 'god', domain: d, branch: 'gods', parent: 'root', level: 1, cost: null, place: PLACES.gods[i], name: C.DOMAINS[d].god });
    });
    nodes.push({ id: 'bell_rope', kind: 'rope', branch: 'penance', parent: 'root', level: 1, cost: null, place: PLACES.bell_rope, name: 'The Bell-rope' });
    // The penances hang from the rope side by side: any of them may be taken.
    Object.keys(C.TOLL_PENANCES || {}).forEach((pid, i, all) => {
      const name = C.TOLL_PENANCES[pid].name;
      nodes.push({ id: 'penance_' + pid, kind: 'penance', penance: pid, branch: 'penance', parent: 'bell_rope', level: 1, cost: null, fan: i - (all.length - 1) / 2, name, short: name.replace(/^Penance of (the )?/, '') });
    });
    return nodes;
  };

  // -- layout: pixels, label boxes, fit --
  /** Sizes in world pixels, shared by the screen (vestry-view.js) and the layout test. */
  C.SKILL_GEOMETRY = {
    cellW: 104,
    cellH: 108,
    cols: 9,
    rows: 5,
    top: 34, // from a cell's top edge to its ring's centre
    ring: { root: 38, mastery: 29, attribute: 26, talent: 26, refinement: 26, god: 26, rope: 26, penance: 26 },
    rankDrop: 8, // the rank chip hangs this far below the ring
    labelGap: 9, // ring bottom to the label's top
    lineHeight: 14,
    font: 12,
    labelWidth: { default: 92, god: 62, penance: 62 },
    fan: { wide: 0.74, tall: 1 },
    caption: { w: 112, h: 18 },
    margin: 6,
    maxZoom: 1.25
  };
  /** A cautious estimate of a label's width in pixels (Georgia at the label size); never short. */
  C.skillLabelWidth = function (text, font = C.SKILL_GEOMETRY.font) {
    let w = 0;
    for (const ch of String(text))
      w += /[MW]/.test(ch) ? 0.9 : /[A-Z]/.test(ch) ? 0.72 : /[mw]/.test(ch) ? 0.82 : /[iljtfr.,'’:;!]/.test(ch) ? 0.38 : ch === ' ' ? 0.28 : ch === '-' ? 0.36 : 0.56;
    return Math.ceil(w * font);
  };
  /**
   * Breaks a name into at most two lines no wider than `maxWidth`; a name that
   * cannot fit is cut with an ellipsis (the full name stays in the tooltip and the
   * detail panel).
   * @returns {{lines:string[], cut:boolean}}
   */
  C.skillLabel = function (name, maxWidth) {
    const fits = s => C.skillLabelWidth(s) <= maxWidth,
      trim = s => {
        while (s.length > 1 && !fits(s + '…')) s = s.slice(0, -1);
        return s.trimEnd() + '…';
      },
      words = String(name).split(/\s+/).filter(Boolean),
      lines = [];
    let cut = false;
    for (let i = 0; i < words.length; i++) {
      const last = lines.length - 1;
      if (last >= 0 && fits(lines[last] + ' ' + words[i])) lines[last] += ' ' + words[i];
      else if (lines.length < 2) lines.push(words[i]);
      else {
        lines[1] = trim(lines[1] + ' ' + words[i]);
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
  /**
   * Places the tree in world pixels.
   * `orientation` 'wide' is the 9 x 5 grid; 'tall' turns it for an upright phone.
   * Every node gets its ring (`x`, `y`, `r`), its label (`label.lines`, and the box
   * `label.box`) and `box`, the rectangle that holds ring, rank chip and label.
   * @returns {{orientation:string, width:number, height:number, nodes:object[], edges:object[], captions:object[]}}
   */
  C.skillTreeLayout = function (orientation = 'wide') {
    const K = C.SKILL_GEOMETRY,
      tall = orientation === 'tall',
      list = C.skillTreeNodes(),
      byId = Object.fromEntries(list.map(n => [n.id, n])),
      rope = byId.bell_rope.place,
      cell = ([c, r]) => (tall ? [r, c] : [c, r]),
      px = ([c, r]) => ({ x: Math.round(c * K.cellW + K.cellW / 2), y: Math.round(r * K.cellH + K.top) });
    const nodes = list.map(n => {
      // The penances fan out under the rope (beside it, when the tree is turned).
      const place = n.kind === 'penance' ? [rope[0] + n.fan * (tall ? K.fan.tall / 1 : K.fan.wide), rope[1] + 1] : n.place,
        at = n.kind === 'penance' && tall ? [rope[1] + 1, rope[0] + n.fan * K.fan.tall] : cell(place),
        { x, y } = px(at),
        r = K.ring[n.kind],
        maxW = K.labelWidth[n.kind] || K.labelWidth.default,
        label = C.skillLabel(n.short || n.name, maxW),
        w = Math.max(...label.lines.map(s => C.skillLabelWidth(s))),
        top = y + r + K.labelGap,
        box = { x: x - w / 2, y: top, w, h: label.lines.length * K.lineHeight };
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
    const at = Object.fromEntries(nodes.map(n => [n.id, n]));
    const inside = (n, x, y) =>
      Math.hypot(x - n.x, y - n.y) <= n.r + 3 ||
      (x >= n.label.box.x - 2 && x <= n.label.box.x + n.label.box.w + 2 && y >= n.y && y <= n.label.box.y + n.label.box.h + 2 && Math.abs(x - n.x) <= Math.max(n.label.box.w / 2 + 2, 18));
    // An unlock line is drawn only between its two nodes: the part under either
    // one's ring, rank chip or name is left out, so no line runs through a label.
    const edges = nodes
      .filter(n => n.parent)
      .map(n => {
        const a = at[n.parent],
          STEPS = 200;
        let best = null,
          start = -1;
        for (let i = 0; i <= STEPS + 1; i++) {
          const t = i / STEPS,
            x = a.x + (n.x - a.x) * t,
            y = a.y + (n.y - a.y) * t,
            free = i <= STEPS && !inside(a, x, y) && !inside(n, x, y);
          if (free && start < 0) start = i;
          if (!free && start >= 0) {
            if (!best || i - 1 - start > best[1] - best[0]) best = [start, i - 1];
            start = -1;
          }
        }
        const [t0, t1] = best ? [best[0] / STEPS, best[1] / STEPS] : [0.5, 0.5],
          at2 = t => [Math.round((a.x + (n.x - a.x) * t) * 10) / 10, Math.round((a.y + (n.y - a.y) * t) * 10) / 10];
        return { from: a.id, to: n.id, x1: at2(t0)[0], y1: at2(t0)[1], x2: at2(t1)[0], y2: at2(t1)[1] };
      });
    const captions = Object.entries(C.SKILL_BRANCHES)
      .filter(([, b]) => b.caption)
      .map(([id, b]) => {
        const [c, r] = (tall && b.captionTall) || cell(b.caption),
          width = (tall ? K.rows : K.cols) * K.cellW,
          x = Math.max(K.caption.w / 2, Math.min(width - K.caption.w / 2, Math.round(c * K.cellW + K.cellW / 2))),
          y = Math.round(r * K.cellH + K.cellH / 2);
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
  /** Which way the tree is laid for a pane of this size. */
  C.skillTreeOrientation = (paneW, paneH) => (paneW < paneH * 0.9 ? 'tall' : 'wide');
  /**
   * The zoom and offset that show the whole tree, centred, inside a pane.
   * @returns {{k:number, x:number, y:number}}
   */
  C.skillTreeFit = function (paneW, paneH, layout = C.skillTreeLayout(C.skillTreeOrientation(paneW, paneH))) {
    const K = C.SKILL_GEOMETRY,
      k = Math.max(0.05, Math.min((paneW - 2 * K.margin) / layout.width, (paneH - 2 * K.margin) / layout.height, K.maxZoom));
    return { k, x: (paneW - layout.width * k) / 2, y: (paneH - layout.height * k) / 2 };
  };

  // -- rules: ranks, prerequisites, grandfathering --
  const SAFE_HINT =
    'Unlearning and redistributing are free in a safe settlement or beside a sheltered candle, outside combat.';
  const TREE_VERSION = 2;
  C.SKILL_TREE_VERSION = TREE_VERSION;
  /**
   * The tree's own record on the player: `grandfathered` lists nodes kept from a
   * save made before the tree had prerequisites. Such a node counts its
   * prerequisite as met for as long as it is kept.
   */
  function record(g) {
    const p = g.player;
    if (!p.skillTree || typeof p.skillTree !== 'object' || Array.isArray(p.skillTree)) p.skillTree = { version: TREE_VERSION, grandfathered: [] };
    if (!Array.isArray(p.skillTree.grandfathered)) p.skillTree.grandfathered = [];
    return p.skillTree;
  }
  const staticNodes = () => Object.fromEntries(C.skillTreeNodes().map(n => [n.id, n]));
  /** How many ranks of a node the cleric holds (0 or 1 for everything but attributes and penances). */
  function rankOf(g, n) {
    const p = g.player;
    switch (n.kind) {
      case 'root':
        return 1;
      case 'attribute':
        return Math.max(0, Number(p[ATTRIBUTES[n.attr].key]) || 0);
      case 'mastery':
        return g.mastery(n.id) ? 1 : 0;
      case 'talent':
        return (p[n.talent + 'Style'] || 'balanced') !== 'balanced' ? 1 : 0;
      case 'refinement':
        return (g.strikeUpgrades?.() || []).find(s => s.kind === n.strike)?.selected ? 1 : 0;
      case 'god':
        return p.domain === n.domain || p.secondary === n.domain ? 1 : 0;
      case 'rope':
        return Number(g.tollState?.()?.best) || 0;
      case 'penance':
        return Number(g.tollState?.()?.penances?.[n.penance]) || 0;
    }
    return 0;
  }
  const waived = (g, id) => record(g).grandfathered.includes(id);
  /** Whether a node's prerequisite is met: its parent is learned, or the node is grandfathered. */
  function prerequisiteMet(g, n, all = staticNodes()) {
    return !n.parent || rankOf(g, all[n.parent]) > 0 || waived(g, n.id);
  }
  const requirementName = n => n.name + (n.kind === 'attribute' ? ' (rank 1)' : '');
  /** Learned nodes that rest on `id`: its children, unless grandfathered. */
  function dependents(g, id, all = staticNodes()) {
    return Object.values(all).filter(
      n => n.parent === id && ['mastery', 'talent', 'refinement'].includes(n.kind) && rankOf(g, n) > 0 && !waived(g, n.id)
    );
  }
  const listNames = names => (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0] || '');
  /** Drops the grandfather mark of a mastery that is no longer learned. */
  function settle(g) {
    const all = staticNodes(),
      rec = record(g);
    rec.grandfathered = rec.grandfathered.filter(
      (id, i, a) => all[id] && a.indexOf(id) === i && (all[id].kind !== 'mastery' || g.mastery(id))
    );
  }
  /** Whether points may be returned here and now (the existing mastery-reset rule). */
  G.canRefundSkills = function () {
    return !!this.canResetMasteries?.();
  };
  /**
   * progression.js asks this for a mastery's prerequisites outside its own chain:
   * the first mastery of a vow grows from one rank of that vow's attribute.
   */
  G.masteryPrerequisites = function (m) {
    if (m.requires.length) return [];
    const a = ATTRIBUTES[MASTERY_ATTRIBUTE[m.branch]];
    return !a || (Number(this.player[a.key]) || 0) > 0 || waived(this, m.id) ? [] : [a.name + ' (rank 1)'];
  };
  // A technique other than the first, and a strike refinement, need their node open.
  const selectTalentBefore = G.selectTalent;
  G.selectTalent = function (kind, id) {
    const n = staticNodes()[TALENT_NODE[kind]];
    if (n && id !== 'balanced' && C.TALENTS[kind]?.[id] && !prerequisiteMet(this, n)) return false;
    return selectTalentBefore.call(this, kind, id);
  };
  const selectStrikeBefore = G.selectStrikeUpgrade;
  if (selectStrikeBefore)
    G.selectStrikeUpgrade = function (kind, id) {
      const n = staticNodes()['strike_' + kind];
      if (n && !prerequisiteMet(this, n)) return false;
      return selectStrikeBefore.call(this, kind, id);
    };
  /**
   * The tree with this game's state on every node.
   * Node fields added: rank, max, state ('learned' | 'available' | 'locked'),
   * canSpend, canRefund, requirements ([{text, met}]), lockReason (why it is
   * locked), note (what else to know), refundReason, effect (one line), text,
   * choices, grandfathered.
   */
  G.skillTree = function (orientation = 'wide') {
    const prog = this.progressionState(),
      p = this.player,
      byId = Object.fromEntries(prog.nodes.map(n => [n.id, n])),
      safe = this.canRefundSkills(),
      tolls = this.tollState?.(),
      penancesOpen = !!this.penancesOpen?.(),
      strikes = Object.fromEntries((this.strikeUpgrades?.() || []).map(s => [s.kind, s])),
      canTrain = !!this.canChangeStrikeUpgrade?.(),
      layout = C.skillTreeLayout(orientation),
      all = Object.fromEntries(layout.nodes.map(n => [n.id, n])),
      points = { mastery: prog.available, development: Number(p.points) || 0 },
      plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
    const nodes = layout.nodes.map(n => {
      const out = { ...n, rank: rankOf(this, n), max: 1, canSpend: false, canRefund: false, requirements: [], lockReason: '', note: '', refundReason: '', effect: '', choices: null, text: '', grandfathered: false };
      const parent = n.parent ? all[n.parent] : null,
        parentMet = !parent || rankOf(this, parent) > 0,
        prereq = parentMet || waived(this, n.id),
        levelMet = p.level >= n.level;
      out.grandfathered = !parentMet && prereq && (out.rank > 0 || n.kind === 'talent' || n.kind === 'refinement');
      if (parent && parent.kind !== 'root' && n.kind !== 'penance') out.requirements.push({ text: requirementName(parent), met: prereq });
      if (n.level > 1) out.requirements.push({ text: 'Level ' + n.level, met: levelMet });
      // "Requires Heavy Hand (rank 1) and level 7"
      const requires = [...(prereq ? [] : [requirementName(parent)]), ...(levelMet ? [] : ['level ' + n.level])],
        gate = requires.length ? 'Requires ' + requires.join(' and ') : '',
        open = !gate;
      if (out.grandfathered)
        out.note = 'Kept from an earlier version of the game (grandfathered): ' + requirementName(parent) + ' counts as met.';
      const waitsOn = dependents(this, n.id, all);
      if (n.kind === 'root') {
        out.rank = p.level;
        out.max = 25;
        out.state = 'learned';
        out.effect = 'Where every vow begins.';
        out.text =
          (C.DOMAINS[p.domain]?.god || '') +
          (p.secondary ? ' and ' + C.DOMAINS[p.secondary].god : '') +
          ' · ' +
          (C.CALLINGS[p.calling]?.name || '') +
          '. ' +
          (C.CALLINGS[p.calling]?.text || '');
        out.note =
          'A development point comes with every level' +
          (prog.next ? '; the next mastery point at level ' + prog.next.level + '.' : '.');
      } else if (n.kind === 'attribute') {
        const a = ATTRIBUTES[n.attr];
        out.max = C.ATTRIBUTE_MAX;
        out.requirements.push({ text: '1 development point', met: points.development > 0 });
        out.canSpend = open && points.development > 0 && out.rank < out.max;
        out.effect = a.per + ' per rank.';
        out.text =
          'The first rank opens ' + C.SKILL_BRANCHES[a.branch].name + '. One development point is earned at every level.';
        if (!out.canSpend && out.rank < out.max)
          out.lockReason = gate || 'Needs 1 development point — you have 0 (one comes with every level)';
        const pinned = out.rank === 1 && waitsOn.length > 0;
        out.canRefund = out.rank > 0 && safe && !pinned;
        if (pinned)
          out.refundReason =
            listNames(waitsOn.map(x => x.name)) +
            (waitsOn.length === 1 ? ' rests' : ' rest') +
            ' on the first rank of ' +
            a.name +
            (waitsOn.some(x => x.kind === 'mastery') ? ': unlearn ' + (waitsOn.length === 1 ? 'it' : 'them') + ' first.' : ', so it stays.');
        else if (out.rank > 0 && !safe) out.refundReason = SAFE_HINT;
      } else if (n.kind === 'mastery') {
        const m = byId[n.id];
        out.requirements.push({ text: '1 mastery point', met: m.learned || points.mastery > 0 });
        out.canSpend = m.canLearn;
        out.lockReason = m.lockReason;
        out.effect = m.effect || '';
        out.text = m.text;
        out.canRefund = m.learned && safe && !waitsOn.length;
        if (m.learned && waitsOn.length) out.refundReason = listNames(waitsOn.map(x => x.name)) + ' rests on it: unlearn that first.';
        else if (m.learned && !safe) out.refundReason = SAFE_HINT;
      } else if (n.kind === 'talent') {
        const current = p[n.talent + 'Style'] || 'balanced',
          table = C.TALENTS?.[n.talent] || {};
        out.current = current;
        out.effect = (table[current]?.name || current) + ': ' + (table[current]?.text || '');
        out.text =
          (n.talent === 'mace' ? 'How every mace swing is made. ' : 'How Mend is prayed. ') +
          'It costs no point and can be changed freely here; more ways open at higher levels.';
        out.choices = Object.entries(table).map(([id, t]) => {
          const level = t.level || 1,
            base = id === 'balanced';
          return {
            id,
            name: t.name,
            text: t.text,
            level,
            chosen: id === current,
            canChoose: id !== current && p.level >= level && (base || prereq),
            reason: base || (prereq && p.level >= level) ? '' : 'Requires ' + [...(prereq ? [] : [requirementName(parent)]), ...(p.level >= level ? [] : ['level ' + level])].join(' and ')
          };
        });
        out.canSpend = open && out.choices.some(c => c.canChoose && c.id !== 'balanced');
        out.lockReason = gate;
        out.open = open;
      } else if (n.kind === 'refinement') {
        const s = strikes[n.strike];
        out.effect = s?.selected ? (s.choices.find(c => c.id === s.selected)?.name || '') + ': ' + (s.choices.find(c => c.id === s.selected)?.text || '') : 'Choose one of two ways to refine ' + (n.short || n.name) + '.';
        out.text = (C.MELEE_ATTACKS?.[n.strike]?.text || '') + ' Trained beside Hester at the forge in Bellhollow; it costs no point and, once trained, can be changed but not given up.';
        out.choices = (s?.choices || []).map(c => ({
          id: c.id,
          name: c.name,
          text: c.text,
          chosen: s.selected === c.id,
          canChoose: open && canTrain && s.selected !== c.id,
          reason: gate || (canTrain ? '' : 'Train beside Hester at the forge in Bellhollow')
        }));
        out.lockReason = gate;
        out.open = open;
        if (open && !canTrain && !out.grandfathered) out.note = 'Train beside Hester at the forge in Bellhollow.';
        out.canSpend = out.choices.some(c => c.canChoose);
      } else if (n.kind === 'god') {
        const d = C.DOMAINS[n.domain],
          answered = !!p.unlocked?.includes(n.domain);
        out.info = true;
        out.open = answered;
        out.active = p.domain === n.domain ? 'first' : p.secondary === n.domain ? 'second' : null;
        out.effect = d.name + ' · prayers: ' + d.skill1 + ' and ' + d.skill2 + '.';
        out.text = d.mace + ' ' + d.heal;
        if (!answered) out.lockReason = 'Not yet answered: ' + d.god + ' is found on the road';
        else if (!out.rank) out.note = d.god + ' has answered. Take up this path at any shrine.';
      } else if (n.kind === 'rope') {
        out.info = true;
        out.max = 8;
        out.effect = 'Tolls answered at the rope (the best tier).';
        out.text = 'A penance may be bound from the first answered toll; a second, from the sixth.';
        if (!out.rank) out.lockReason = 'Answer the first toll at the bell-rope';
      } else if (n.kind === 'penance') {
        const pen = C.TOLL_PENANCES[n.penance];
        out.info = true;
        out.max = null;
        out.open = penancesOpen;
        out.text = pen.rule;
        out.reward = [
          pen.items ? '+' + pen.items + ' rare piece' + (pen.items === 1 ? '' : 's') : '',
          pen.gold ? 'gold ×' + pen.gold : '',
          pen.scrap ? '+' + pen.scrap + ' fragments' : '',
          pen.xp ? 'experience ×' + pen.xp : ''
        ]
          .filter(Boolean)
          .join(' · ');
        out.effect = 'Pays: ' + out.reward + '.';
        if (!penancesOpen) out.lockReason = 'Requires The Bell-rope: offered once a toll has been answered';
        else if (!out.rank) out.note = 'Bind it at the bell-rope when a toll is rung.';
      }
      if (!out.state)
        out.state = out.rank > 0 ? 'learned' : n.cost ? (out.canSpend ? 'available' : 'locked') : out.open ? 'available' : 'locked';
      return out;
    });
    const at = Object.fromEntries(nodes.map(n => [n.id, n]));
    const keep = redistributeKeeps(this, all);
    return {
      orientation: layout.orientation,
      width: layout.width,
      height: layout.height,
      captions: layout.captions,
      points,
      next: prog.next,
      nodes,
      edges: layout.edges.map(e => ({
        ...e,
        lit: at[e.to].rank > 0 && at[e.from].rank > 0 ? 'learned' : at[e.to].state === 'available' ? 'open' : 'locked'
      })),
      canRedistribute: safe && (p.masteries.length > 0 || Object.values(ATTRIBUTES).some(a => (Number(p[a.key]) || 0) > (keep[a.id]?.length ? 1 : 0))),
      refundHint: SAFE_HINT + ' Redistribute returns every mastery point and every attribute rank that nothing chosen rests on.',
      summary: plural(points.mastery, 'mastery point') + ', ' + plural(points.development, 'development point')
    };
  };
  /**
   * What Redistribute must leave in place: per attribute id, the chosen
   * techniques and trained refinements that rest on its first rank. (Masteries
   * are returned with it, so they hold nothing.)
   */
  function redistributeKeeps(g, all = staticNodes()) {
    const out = {};
    for (const a of Object.values(ATTRIBUTES))
      out[a.id] = dependents(g, a.id, all).filter(n => n.kind !== 'mastery');
    return out;
  }
  const nodeById = (g, id) => g.skillTree().nodes.find(n => n.id === id);
  /**
   * Spends on a node: learns a mastery, adds an attribute rank, or makes a choice
   * (`choice` names it, for techniques, disciplines and refinements).
   */
  G.spendSkill = function (id, choice) {
    const n = nodeById(this, id);
    if (!n) return false;
    if (n.kind === 'mastery') return n.canSpend && this.learnMastery(id);
    if (n.kind === 'attribute') return n.canSpend && this.spendPoint(n.attr);
    if (n.kind === 'talent') {
      const c = n.choices.find(x => x.id === choice);
      return !!c?.canChoose && this.selectTalent(n.talent, choice);
    }
    if (n.kind === 'refinement') {
      const c = n.choices.find(x => x.id === choice);
      return !!c?.canChoose && this.selectStrikeUpgrade(n.strike, choice);
    }
    return false;
  };
  /**
   * Returns one rank: an attribute point, or a mastery. Refused (with the node's
   * `refundReason`) when something learned rests on it, so nothing is orphaned.
   */
  G.refundSkill = function (id) {
    const n = nodeById(this, id);
    if (!n?.canRefund) return false;
    const p = this.player;
    if (n.kind === 'attribute') {
      const key = ATTRIBUTES[n.attr].key;
      p[key]--;
      p.points++;
    } else if (n.kind === 'mastery') {
      p.masteries = p.masteries.filter(m => m !== id);
      if (id === 'reserve') p.prayerReserve = false;
      this.toast?.('A vow set down', C.MASTERIES[id].name + ' · the mastery point is yours again.');
    } else return false;
    settle(this);
    p.hp = Math.min(p.hp, this.maxHP());
    p.faith = Math.min(p.faith, this.maxFaith());
    this.emit('changed');
    this.emit('save');
    return true;
  };
  /**
   * Returns every mastery point and every attribute rank, in one step and in an
   * order that orphans nothing: the masteries go with the ranks they grew from,
   * and one rank stays under each chosen technique or trained refinement (the
   * toast says which). Same place rule as unlearning.
   */
  G.redistributeSkills = function () {
    if (!this.canRefundSkills()) return false;
    const p = this.player,
      masteries = p.masteries.length;
    let returned = 0;
    if (masteries) this.resetMasteries();
    returned += masteries;
    settle(this);
    const keep = redistributeKeeps(this),
      kept = [];
    for (const a of Object.values(ATTRIBUTES)) {
      const n = Number(p[a.key]) || 0,
        stay = keep[a.id].length && n > 0 ? 1 : 0;
      if (stay) kept.push('One rank of ' + a.name + ' stays: ' + listNames(keep[a.id].map(x => x.name)) + (keep[a.id].length === 1 ? ' rests' : ' rest') + ' on it.');
      p.points = (Number(p.points) || 0) + n - stay;
      p[a.key] = stay;
      returned += n - stay;
    }
    if (!returned) return false;
    p.hp = Math.min(p.hp, this.maxHP());
    p.faith = Math.min(p.faith, this.maxFaith());
    this.toast?.('Every vow returned', returned + ' point' + (returned === 1 ? '' : 's') + ' ready to spend again.' + (kept.length ? ' ' + kept.join(' ') : ''));
    this.emit('changed');
    this.emit('save');
    return true;
  };
  /**
   * Brings a save made before the tree had prerequisites (no `skillTree` record,
   * or an older one) into it without taking anything away. Whatever the old
   * rules had open stays as it was: a learned mastery, a trained refinement, and
   * the technique and refinement choices the level already allowed are marked
   * grandfathered wherever the node they now grow from is not learned. Points are
   * not touched: ranks, masteries and unspent points stay exactly as saved.
   * @returns {string[]} the ids newly grandfathered
   */
  G.migrateSkillTree = function (fromOld) {
    const p = this.player,
      all = staticNodes(),
      rec = record(this),
      added = [];
    for (const n of Object.values(all)) {
      if (!['mastery', 'talent', 'refinement'].includes(n.kind) || rec.grandfathered.includes(n.id)) continue;
      if (rankOf(this, all[n.parent]) > 0) continue;
      const held = rankOf(this, n) > 0,
        // Old saves: choices needed only the level.
        wasOpen = fromOld && n.kind !== 'mastery' && p.level >= n.level;
      if (held || wasOpen) {
        rec.grandfathered.push(n.id);
        added.push(n.id);
      }
    }
    rec.version = TREE_VERSION;
    settle(this);
    return added;
  };

  // ---------------------------------------------------------------- the cleric's look
  // v0.24: a dye recolours the cloth only (look-art.js paints it inside a cloth
  // mask): `hue`, `sat` and `light` are the new colour, the cloth's own lightness
  // texture is kept; `swatch` is the chip on the screen.
  C.LOOK_DYES = {
    linen: { name: 'Undyed linen', swatch: '#c9b48e' },
    bronze: { name: 'Bell bronze', hue: 33, sat: 0.6, light: 0.95, swatch: '#a8742f' },
    grey: { name: 'Vigil grey', hue: 30, sat: 0.05, light: 0.92, swatch: '#7d7a74' },
    red: { name: 'Chapel red', hue: 354, sat: 0.7, light: 0.82, swatch: '#8e1f24' },
    green: { name: 'Fen green', hue: 105, sat: 0.4, light: 0.85, swatch: '#45652f' },
    blue: { name: 'Night blue', hue: 220, sat: 0.5, light: 0.78, swatch: '#263f73' }
  };
  // v0.24: the candle halo is gone; an old save's `halo` is dropped by normalizeLook.
  C.LOOK_DEFAULTS = { dye: 'linen', weathering: 0, shade: 0 };
  C.normalizeLook = function (look) {
    const l = look && typeof look === 'object' ? look : {};
    return {
      dye: C.LOOK_DYES[l.dye] ? l.dye : 'linen',
      weathering: Math.round(clamp(num(l.weathering, 0), 0, 1) * 100) / 100,
      shade: Math.round(clamp(num(l.shade, 0), -1, 1) * 100) / 100
    };
  };
  /**
   * v0.23 tinted the whole figure (skin too) with a CSS filter. Since v0.24 the
   * look is painted onto the cloth (look-art.js), so no whole-figure filter is
   * ever wanted: this stays for old callers and is always ''.
   */
  C.lookFilter = function () {
    return '';
  };
  /** A random look, from a 0–1 random source (the creation screen's dice). */
  C.randomLook = function (rnd = Math.random) {
    const dyes = Object.keys(C.LOOK_DYES);
    return C.normalizeLook({
      dye: dyes[Math.floor(rnd() * dyes.length)],
      weathering: Math.round(rnd() * 10) / 10,
      shade: Math.round((rnd() * 2 - 1) * 10) / 10
    });
  };
  G.look = function () {
    this.player.look = C.normalizeLook(this.player.look);
    return this.player.look;
  };
  G.setLook = function (look) {
    this.player.look = C.normalizeLook({ ...this.look(), ...look });
    this.emit('changed');
    this.emit('save');
    return this.player.look;
  };

  // ---------------------------------------------------------------- name and background
  C.PILGRIM_NAME = { min: 2, max: 18 };
  /**
   * A cleaned pilgrim name, or null. Letters (any script), spaces, ' and -; inner
   * runs of spaces collapse; 2–18 characters.
   */
  C.cleanPilgrimName = function (name) {
    const s = String(name ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (s.length < C.PILGRIM_NAME.min || s.length > C.PILGRIM_NAME.max) return null;
    if (!/^[\p{L}][\p{L} '’-]*$/u.test(s)) return null;
    return s;
  };
  C.BACKGROUNDS = {
    ringer: {
      name: 'The ringer’s child',
      blurb:
        'You grew up under the bell of a village two valleys away, and learned its ropes before your letters. When it cracked, you were the one who heard it first.',
      gift: 'One more phial of holy water, and +20 devotion.',
      bonus: { faith: 20 },
      grant: g => g.addPhial('water', 1)
    },
    novice: {
      name: 'The hospice novice',
      blurb:
        'You kept the night lamps at a hospice for the dying. The oil and the prayers were the same each night; only the names changed.',
      gift: 'A flask of votive oil, and Mend heals a quarter more.',
      bonus: { mend: 0.25 },
      grant: g => g.addPhial('oil', 1)
    },
    penitent: {
      name: 'The road penitent',
      blurb:
        'You walked the pilgrim road for a debt you do not speak of, mending fences and graves for bread. Your hands know iron better than psalms.',
      gift: 'Two fragments for the forge, +15 vitality, +3 armour and +2 mace damage.',
      bonus: { health: 15, armor: 3, damage: 2 },
      grant: g => {
        g.player.scrap = (Number(g.player.scrap) || 0) + 2;
        return 2;
      }
    }
  };
  /**
   * Names the cleric, chooses a background and look, and grants the background's
   * keepsake once. Returns false for an invalid name or background.
   */
  G.createPilgrim = function ({ name, background, look } = {}) {
    const clean = C.cleanPilgrimName(name),
      bg = C.BACKGROUNDS[background];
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
    this.emit('changed');
    this.emit('save');
    return true;
  };
  G.pilgrimName = function () {
    return C.cleanPilgrimName(this.player.name) || 'The pilgrim';
  };

  // ---------------------------------------------------------------- foe name plates
  const BASE_NAMES = {
    shambler: 'Shambling dead',
    guard: 'Grave guard',
    listener: 'Listener',
    sealer: 'Sealer',
    fire: 'Ember caster',
    watcher: 'Watcher',
    rat: 'Crypt rat'
  };
  const TRAITS = {
    shield: { text: 'wards its allies', tip: 'Strike it first' },
    summon: { text: 'calls the dead', tip: 'Strike it first' },
    burst: { text: 'bursts when it falls', tip: 'Step back from the kill' },
    chill: { text: 'chills on a hit' },
    frenzy: { text: 'frenzies when hurt' },
    blink: { text: 'blinks away' }
  };
  /** Behaviours that cast or shoot from range, which a Stun interrupts. */
  const CASTERS = ['listener', 'sealer', 'fire', 'watcher', 'ab_bellbearer', 'ab_carrier'];
  const caster = e => !e.boss &&
    (C.BESTIARY?.[e.type]?.role === 'ranged' || CASTERS.includes(e.behavior || e.type));
  C.keyLabel = (settings, id) => (settings.keys?.[id] || C.DEFAULT_KEYS[id]).toUpperCase();
  // Each lesson is triggered by play and recorded with the journey.
  G.fieldLesson = function (touch = false) {
    const f = this.flags, key = id => C.keyLabel(this.settings, id);
    if (this.settings.lessons === false || this.paused || this.player.hp <= 0) return;
    // A finger has no key list to look at: the first steps are told once.
    if (touch && !f.learnedTouch) {
      f.learnedTouch = true;
      if (this.player.level < 3) return ['Your first steps', 'Tap the ground to walk, or drag your left thumb to steer. Tap a person, a door or a foe to go to it.'];
    }
    if (!f.learnedInterrupt || (!f.learnedGuard && this.area.startsWith('crypt'))) {
      const near = e => e.active && e.hp > 0 && dist(e, this.player) < 9 && this.los(this.player, e);
      if (!f.learnedInterrupt && this.enemies.some(e => caster(e) && near(e))) {
        f.learnedInterrupt = true;
        return ['Interrupt a caster', 'Close the distance and ' +
          (touch ? 'tap Stun' : 'press ' + key('stun') + ' for Stun') + ' before the warning bar fills.'];
      }
      if (!f.learnedGuard && this.area.startsWith('crypt') && this.enemies.some(near)) {
        f.learnedGuard = true;
        return ['Guard the first blow', (touch ? 'Hold Guard' : 'Hold Space or the right mouse button') +
          ' as a blow lands. A perfect guard leaves the foe open.'];
      }
    }
    if (!f.learnedCompare) {
      const id = this.inventory.find(id => C.ITEMS[id]?.instance &&
        !Object.values(this.player.equipment).includes(id) &&
        (C.ITEMS[id].tier !== 'common' || this.isUpgrade(id)));
      if (id) {
        f.learnedCompare = true;
        return ['Compare your find', (touch ? 'Open Character' : 'Press ' + key('inventory') + ' for Character') +
          ' and select the new piece. Green changes improve your worn gear.'];
      }
    }
  };
  /** A readable name for a foe. */
  G.foeName = function (e) {
    if (!e) return '';
    if (e.boss) return C.bosses[e.type]?.name || e.name || 'A guardian';
    return e.name || C.BESTIARY?.[e.type]?.name || BASE_NAMES[e.behavior || e.type] || 'A foe';
  };
  /**
   * The traits on a foe's plate, from the real rules: resistances, weaknesses and
   * behaviours. Each is { kind: 'resist' | 'weak' | 'trait', text }.
   */
  G.foeTraits = function (e) {
    if (!e) return [];
    const out = [],
      spec = C.BESTIARY?.[e.type];
    if (this.bloodless?.(e)) {
      out.push({ kind: 'resist', text: 'bloodless: Veyra’s blood draws nothing' });
      out.push({ kind: 'weak', text: 'the Requiem strikes it harder' });
    }
    if (e.boss) out.push({ kind: 'resist', text: 'roots only slow it' });
    if (caster(e))
      out.push({ kind: 'weak', text: 'Stun breaks its casting' });
    if (C.WOODEN_FOES?.includes(e.type)) out.push({ kind: 'trait', text: 'bark and root' });
    for (const t of spec?.traits || [])
      if (TRAITS[t]) out.push({ kind: 'trait', text: TRAITS[t].text + (TRAITS[t].tip ? ' · ' + TRAITS[t].tip.toLowerCase() : '') });
    return out;
  };
  /** The foe the plate shows: the attack target, else the nearest awake foe within 9 steps. */
  G.plateFoe = function () {
    const p = this.player,
      alive = e => e && e.hp > 0;
    const target = this.enemies.find(e => e.id === this.attackTargetId);
    if (alive(target)) return target;
    return (
      this.enemies
        .filter(e => alive(e) && e.active && dist(e, p) < 9)
        .sort((a, b) => dist(a, p) - dist(b, p))[0] || null
    );
  };

  // ---------------------------------------------------------------- saves
  const loadBefore = G.load;
  G.load = function (s) {
    const ok = loadBefore.call(this, s);
    if (!ok) return ok;
    C.normalizeVestrySettings(this.settings);
    const p = this.player;
    phialState(this);
    p.look = C.normalizeLook(p.look);
    if (p.name !== undefined && !C.cleanPilgrimName(p.name)) delete p.name;
    if (p.background && !C.BACKGROUNDS[p.background]) delete p.background;
    const owned = new Set([...this.inventory, ...(this.flags.ab_stash || [])]);
    p.lockedItems = lockedList(this).filter((id, i, a) => owned.has(id) && a.indexOf(id) === i);
    for (const a of Object.values(ATTRIBUTES)) p[a.key] = Math.max(0, Math.floor(Number(p[a.key]) || 0));
    // The tree's record: a save without the current one is an old save.
    const saved = s?.player?.skillTree,
      current = !!saved && saved.version === TREE_VERSION && Array.isArray(saved.grandfathered);
    if (!current) p.skillTree = { version: TREE_VERSION, grandfathered: [] };
    this.migrateSkillTree(!current);
    return ok;
  };
})();
