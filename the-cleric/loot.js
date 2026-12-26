'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    copy = v => JSON.parse(JSON.stringify(v));
  const hash = text => {
    let n = 2166136261;
    for (const c of String(text)) {
      n ^= c.charCodeAt(0);
      n = Math.imul(n, 16777619);
    }
    return n >>> 0;
  };
  const random = seed => {
    let n = seed >>> 0;
    return () => {
      n += 0x6d2b79f5;
      let t = n;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const isInstance = id => typeof id === 'string' && id.startsWith('gear_');
  const itemCounter = id => parseInt(id.slice(id.lastIndexOf('_') + 1), 36);
  const slots = [
    'weapon',
    'offhand',
    'body',
    'head',
    'hands',
    'legs',
    'boots',
    'amulet',
    'ring',
    'ring2'
  ];
  const armorSlots = ['body', 'offhand', 'head', 'hands', 'legs', 'boots'];
  C.EQUIPMENT_SLOTS = slots;
  Object.assign(C.ITEMS, {
    iron_cudgel: {
      name: 'Iron Cudgel',
      slot: 'weapon',
      tier: 'common',
      damage: 12,
      speed: 0.43,
      range: 1.2,
      desc: 'A short iron club. Quick in close quarters.'
    },
    chapel_hammer: {
      name: 'Chapel Hammer',
      slot: 'weapon',
      tier: 'common',
      damage: 15,
      speed: 0.62,
      range: 1.45,
      stagger: 0.08,
      desc: 'A broad head with the weight to break a prayer.'
    },
    thorn_club: {
      name: 'Thornwood Club',
      slot: 'weapon',
      tier: 'common',
      damage: 11,
      speed: 0.46,
      range: 1.6,
      desc: 'A long haft keeps a little distance from the dead.'
    },
    heavy_maul: {
      name: 'Burial Maul',
      slot: 'weapon',
      tier: 'common',
      damage: 20,
      speed: 0.79,
      range: 1.7,
      stagger: 0.14,
      desc: 'Slow, wide and heavy. Make each opening count.'
    },
    censer_mace: {
      name: 'Censer Mace',
      slot: 'weapon',
      tier: 'common',
      damage: 11,
      speed: 0.52,
      range: 1.4,
      faithOnHit: 1,
      desc: 'Its hollow head carries a pilgrim’s prayer.'
    },
    pilgrim_flail: {
      name: 'Pilgrim’s Flail',
      slot: 'weapon',
      tier: 'common',
      damage: 14,
      speed: 0.57,
      range: 1.65,
      desc: 'A chained iron head reaches beyond a close guard.'
    },
    leather_vest: {
      name: 'Wayfarer’s Leather',
      slot: 'body',
      tier: 'common',
      armor: 2,
      health: 4,
      desc: 'Layered hide over travelling clothes.'
    },
    ritual_vestments: {
      name: 'Ritual Vestments',
      slot: 'body',
      tier: 'common',
      armor: 1,
      faith: 12,
      desc: 'Light cloth sewn with the words of a private vow.'
    },
    oak_shield: {
      name: 'Oak Roundshield',
      slot: 'offhand',
      tier: 'common',
      armor: 2,
      desc: 'Heavy oak with an iron rim.'
    },
    prayer_focus: {
      name: 'Carved Prayer Focus',
      slot: 'offhand',
      tier: 'common',
      faith: 14,
      spellPower: 1,
      desc: 'A small devotional figure, worn smooth by years of prayer.'
    },
    hermit_hood: {
      name: 'Hermit’s Cowl',
      slot: 'head',
      tier: 'common',
      armor: 1,
      faith: 5,
      desc: 'A dark hood lined for long watches.'
    },
    pilgrim_boots: {
      name: 'Pilgrim’s Boots',
      slot: 'boots',
      tier: 'common',
      armor: 1,
      health: 3,
      desc: 'Repaired soles for roads still worth walking.'
    },
    linen_wraps: {
      name: 'Mender’s Handwraps',
      slot: 'hands',
      tier: 'common',
      mendBonus: 3,
      faith: 4,
      desc: 'Linen wraps steady the hands during a prayer. They offer no armour.'
    },
    leather_gloves: {
      name: 'Roadwarden’s Gloves',
      slot: 'hands',
      tier: 'common',
      armor: 1,
      stagger: 0.05,
      desc: 'Thick leather covers the fingers and wrists.'
    },
    iron_gauntlets: {
      name: 'Iron Gauntlets',
      slot: 'hands',
      tier: 'common',
      armor: 2,
      desc: 'Overlapping plates protect both hands.'
    },
    pilgrim_trousers: {
      name: 'Pilgrim’s Trousers',
      slot: 'legs',
      tier: 'common',
      faith: 8,
      desc: 'Travel cloth with stitched prayer words. It offers no armour.'
    },
    leather_leggings: {
      name: 'Roadwarden’s Leggings',
      slot: 'legs',
      tier: 'common',
      armor: 1,
      health: 4,
      desc: 'Layered hide protects the thighs and knees.'
    },
    mail_chausses: {
      name: 'Mail Chausses',
      slot: 'legs',
      tier: 'common',
      armor: 3,
      desc: 'Linked iron covers the legs beneath the vestments.'
    },
    iron_boots: {
      name: 'Iron Greaves',
      slot: 'boots',
      tier: 'common',
      armor: 2,
      desc: 'Strapped plates protect the lower leg.'
    },
    pewter_charm: {
      name: 'Pewter Charm',
      slot: 'amulet',
      tier: 'common',
      health: 6,
      desc: 'A plain token of a promise freely made.'
    },
    river_bead: {
      name: 'Riverstone Bead',
      slot: 'amulet',
      tier: 'common',
      faith: 8,
      desc: 'A river stone threaded on a cord.'
    },
    vow_ring: {
      name: 'Vow Ring',
      slot: 'ring',
      tier: 'common',
      faith: 5,
      desc: 'A narrow band bearing a single word.'
    },
    ash_ring: {
      name: 'Ashwood Ring',
      slot: 'ring',
      tier: 'common',
      health: 5,
      desc: 'Dark grain, warm against the skin.'
    },
    hush_circlet: {
      name: 'The Quiet Benediction',
      slot: 'head',
      tier: 'relic',
      armor: 2,
      spellPower: 5,
      mendBonus: 4,
      desc: 'The forgotten abbess’s circlet. Rituals strike harder and Mend restores four additional vitality.'
    },
    thorn_ring: {
      name: 'The Unbroken Root',
      slot: 'ring',
      tier: 'relic',
      health: 12,
      mendBonus: 5,
      desc: 'A living ring from the old wood. Raises vitality and strengthens every Mend.'
    }
  });
  Object.assign(C.ITEMS.grave_maul, { special: 'gravebreak', stagger: 0.18 });
  Object.assign(C.ITEMS.root_mace, { special: 'rootreach' });
  Object.assign(C.ITEMS.red_mace, { special: 'siphon' });
  Object.assign(C.ITEMS.saint_mace, { special: 'oathbreaker', spellPower: 4 });
  if (C.ITEMS.vigil_mace)
    Object.assign(C.ITEMS.vigil_mace, {
      special: 'vigil',
      faithOnHit: 3,
      desc: 'A mace bearing the names of the faithful. Each successful strike restores three additional devotion.'
    });
  if (C.ITEMS.drowned_shield) Object.assign(C.ITEMS.drowned_shield, { guardBonus: 0.08 });
  if (C.ITEMS.stonebound_mace)
    Object.assign(C.ITEMS.stonebound_mace, {
      stagger: 0.25,
      desc: 'The quarry keeper’s mace. Its weight adds a quarter-second of stagger to a successful strike.'
    });
  C.LOOT_BASES = [
    'pilgrim_mace',
    'flint_mace',
    'iron_cudgel',
    'chapel_hammer',
    'thorn_club',
    'heavy_maul',
    'censer_mace',
    'pilgrim_flail',
    'pilgrim_robe',
    'flint_mail',
    'leather_vest',
    'ritual_vestments',
    'buckler',
    'oak_shield',
    'prayer_focus',
    'plain_hood',
    'iron_coif',
    'hermit_hood',
    'pilgrim_boots',
    'iron_boots',
    'pewter_charm',
    'river_bead',
    'vow_ring',
    'ash_ring',
    'linen_wraps',
    'leather_gloves',
    'iron_gauntlets',
    'pilgrim_trousers',
    'leather_leggings',
    'mail_chausses'
  ];
  C.LOOT_AFFIXES = [
    {
      id: 'force',
      kind: 'prefix',
      minLevel: 1,
      name: 'Forceful',
      key: 'damage',
      min: 2,
      max: 5,
      slots: ['weapon']
    },
    {
      id: 'swift',
      kind: 'prefix',
      minLevel: 1,
      name: 'Quick',
      key: 'speed',
      min: -0.07,
      max: -0.035,
      slots: ['weapon']
    },
    {
      id: 'reach',
      kind: 'prefix',
      minLevel: 1,
      name: 'Long-hafted',
      shortName: 'Hafted',
      key: 'range',
      min: 0.1,
      max: 0.25,
      slots: ['weapon']
    },
    {
      id: 'stagger',
      kind: 'prefix',
      minLevel: 1,
      name: 'Concussive',
      shortName: 'Stunning',
      key: 'stagger',
      min: 0.1,
      max: 0.2,
      slots: ['weapon']
    },
    {
      id: 'prayer',
      kind: 'prefix',
      minLevel: 4,
      name: 'Prayerbound',
      shortName: 'Votive',
      key: 'faithOnHit',
      min: 1,
      max: 3,
      slots: ['weapon']
    },
    {
      id: 'vigor',
      kind: 'prefix',
      minLevel: 1,
      name: 'Vigorous',
      key: 'health',
      min: 7,
      max: 13,
      slots: ['body', 'hands', 'legs', 'boots', 'amulet', 'ring']
    },
    {
      id: 'devout',
      kind: 'prefix',
      minLevel: 1,
      name: 'Devout',
      key: 'faith',
      min: 8,
      max: 15,
      slots: ['head', 'body', 'hands', 'legs', 'offhand', 'amulet', 'ring']
    },
    {
      id: 'reinforced',
      kind: 'prefix',
      minLevel: 1,
      name: 'Reinforced',
      shortName: 'Riveted',
      key: 'armor',
      min: 1,
      max: 2,
      slots: ['head', 'body', 'hands', 'legs', 'offhand', 'boots']
    },
    {
      id: 'shelter',
      kind: 'prefix',
      minLevel: 1,
      name: 'Sheltering',
      shortName: 'Warded',
      key: 'guardBonus',
      min: 0.04,
      max: 0.08,
      slots: ['body', 'hands', 'legs', 'offhand', 'ring']
    },
    {
      id: 'mending',
      kind: 'prefix',
      minLevel: 1,
      name: 'Mending',
      key: 'mendBonus',
      min: 3,
      max: 6,
      slots: ['head', 'amulet', 'ring', 'offhand']
    },
    {
      id: 'judgment',
      kind: 'prefix',
      minLevel: 3,
      name: 'Judgment',
      key: 'spellPower',
      min: 2,
      max: 4,
      slots: ['weapon', 'offhand', 'head', 'amulet', 'ring']
    },
    {
      id: 'lantern',
      kind: 'prefix',
      minLevel: 3,
      name: 'Lamplit',
      key: 'vision',
      min: 1,
      max: 1,
      slots: ['head', 'amulet']
    },
    {
      id: 'unyielding',
      kind: 'prefix',
      minLevel: 8,
      name: 'Unyielding',
      shortName: 'Steeled',
      key: 'armor',
      min: 2,
      max: 3,
      slots: ['body', 'offhand']
    },
    {
      id: 'enduring',
      kind: 'prefix',
      minLevel: 1,
      name: 'Enduring',
      key: 'health',
      min: 5,
      max: 9,
      slots: ['head', 'offhand']
    },
    {
      id: 'pilgrim',
      kind: 'prefix',
      minLevel: 1,
      name: 'Pilgrim’s',
      shortName: 'Pious',
      key: 'faith',
      min: 5,
      max: 9,
      slots: ['boots', 'weapon']
    },
    {
      id: 'merciful',
      kind: 'prefix',
      minLevel: 1,
      name: 'Merciful',
      key: 'mendBonus',
      min: 2,
      max: 4,
      slots: ['body', 'hands', 'legs', 'boots', 'weapon']
    },
    {
      id: 'solemn',
      kind: 'prefix',
      minLevel: 1,
      name: 'Solemn',
      key: 'spellPower',
      min: 1,
      max: 3,
      slots: ['body', 'hands', 'legs', 'boots']
    },
    {
      id: 'watchful',
      kind: 'prefix',
      minLevel: 1,
      name: 'Watchful',
      key: 'guardBonus',
      min: 0.03,
      max: 0.06,
      slots: ['head', 'amulet']
    },
    {
      id: 'resolute',
      kind: 'prefix',
      minLevel: 6,
      name: 'Resolute',
      key: 'stagger',
      min: 0.04,
      max: 0.09,
      slots: ['offhand', 'ring']
    },
    {
      id: 'steadfast',
      kind: 'prefix',
      minLevel: 1,
      name: 'Steadfast',
      shortName: 'Stalwart',
      key: 'health',
      min: 5,
      max: 9,
      slots: ['weapon']
    },
    {
      id: 'bellforged',
      kind: 'prefix',
      minLevel: 14,
      name: 'Bellforged',
      shortName: 'Forged',
      key: 'damage',
      min: 6,
      max: 8,
      slots: ['weapon']
    },
    {
      id: 'sepulchral',
      kind: 'prefix',
      minLevel: 16,
      name: 'Sepulchral',
      shortName: 'Buried',
      key: 'health',
      min: 13,
      max: 19,
      slots: ['body', 'head', 'offhand', 'amulet', 'ring']
    },
    {
      id: 'the_vigil',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Vigil',
      shortName: 'of Vigil',
      key: 'stagger',
      min: 0.06,
      max: 0.12,
      slots: ['weapon', 'offhand', 'ring']
    },
    {
      id: 'ashes',
      kind: 'suffix',
      minLevel: 1,
      name: 'of Ashes',
      key: 'damage',
      min: 1,
      max: 3,
      slots: ['weapon']
    },
    {
      id: 'the_lantern',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Lantern',
      shortName: 'of Lamps',
      key: 'vision',
      min: 1,
      max: 1,
      slots: ['head', 'offhand', 'amulet']
    },
    {
      id: 'the_ninth_hour',
      kind: 'suffix',
      minLevel: 6,
      name: 'of the Ninth Hour',
      shortName: 'of Hours',
      key: 'faith',
      min: 6,
      max: 11,
      slots: ['weapon', 'offhand', 'head', 'amulet', 'ring']
    },
    {
      id: 'thorns',
      kind: 'suffix',
      minLevel: 1,
      name: 'of Thorns',
      shortName: 'of Briar',
      key: 'armor',
      min: 1,
      max: 2,
      slots: armorSlots
    },
    {
      id: 'the_ossuary',
      kind: 'suffix',
      minLevel: 3,
      name: 'of the Ossuary',
      shortName: 'of Bones',
      key: 'health',
      min: 5,
      max: 9,
      slots: ['body', 'offhand', 'head', 'legs', 'amulet', 'ring']
    },
    {
      id: 'votive_wax',
      kind: 'suffix',
      minLevel: 1,
      name: 'of Votive Wax',
      shortName: 'of Wax',
      key: 'mendBonus',
      min: 2,
      max: 4,
      slots: ['body', 'head', 'hands', 'boots', 'legs', 'amulet', 'ring']
    },
    {
      id: 'the_iron_psalm',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Iron Psalm',
      shortName: 'of Iron',
      key: 'guardBonus',
      min: 0.02,
      max: 0.04,
      slots: ['body', 'hands', 'legs', 'offhand', 'boots', 'ring']
    },
    {
      id: 'matins',
      kind: 'suffix',
      minLevel: 1,
      name: 'of Matins',
      shortName: 'of Dawn',
      key: 'speed',
      min: -0.045,
      max: -0.025,
      slots: ['weapon']
    },
    {
      id: 'the_pyre',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Pyre',
      shortName: 'of Pyres',
      key: 'spellPower',
      min: 1,
      max: 3,
      slots: ['weapon', 'body', 'head', 'hands', 'legs', 'boots', 'amulet', 'ring', 'offhand']
    },
    {
      id: 'the_reed',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Reed',
      shortName: 'of Reeds',
      key: 'range',
      min: 0.06,
      max: 0.14,
      slots: ['weapon']
    },
    {
      id: 'the_bell',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Bell',
      shortName: 'of Bells',
      key: 'faith',
      min: 4,
      max: 9,
      slots: ['ring', 'head', 'offhand', 'body', 'hands', 'legs', 'boots', 'amulet']
    },
    {
      id: 'sackcloth',
      kind: 'suffix',
      minLevel: 1,
      name: 'of Sackcloth',
      shortName: 'of Cloth',
      key: 'health',
      min: 4,
      max: 8,
      slots: armorSlots
    },
    {
      id: 'the_choir',
      kind: 'suffix',
      minLevel: 1,
      name: 'of the Choir',
      shortName: 'of Hymns',
      key: 'faithOnHit',
      min: 1,
      max: 2,
      slots: ['weapon']
    },
    {
      id: 'cinders',
      kind: 'suffix',
      minLevel: 18,
      name: 'of Cinders',
      shortName: 'of Coals',
      key: 'damage',
      min: 7,
      max: 10,
      slots: ['weapon']
    },
    {
      id: 'the_last_toll',
      kind: 'suffix',
      minLevel: 17,
      name: 'of the Last Toll',
      shortName: 'of Tolls',
      key: 'stagger',
      min: 0.22,
      max: 0.32,
      slots: ['weapon']
    },
    {
      id: 'the_black_veil',
      kind: 'suffix',
      minLevel: 14,
      name: 'of the Black Veil',
      shortName: 'of Veils',
      key: 'armor',
      min: 3,
      max: 4,
      slots: armorSlots
    },
    {
      id: 'the_reliquary',
      kind: 'suffix',
      minLevel: 16,
      name: 'of the Reliquary',
      shortName: 'of Rites',
      key: 'health',
      min: 15,
      max: 21,
      slots: ['body', 'offhand', 'head', 'hands', 'legs', 'boots', 'amulet', 'ring']
    },
    {
      id: 'the_sunken_altar',
      kind: 'suffix',
      minLevel: 18,
      name: 'of the Sunken Altar',
      shortName: 'of Altars',
      key: 'spellPower',
      min: 5,
      max: 8,
      slots: ['weapon', 'offhand', 'head', 'amulet', 'ring']
    },
    {
      id: 'the_wake',
      kind: 'suffix',
      minLevel: 15,
      name: 'of the Wake',
      shortName: 'of Wakes',
      key: 'faith',
      min: 17,
      max: 24,
      slots: ['body', 'hands', 'legs', 'amulet', 'ring']
    }
  ];
  C.LOOT_TIERS = {
    common: { dropChance: 0.3, minAffixes: 0, value: 0 },
    uncommon: { minAffixes: 1, extraAffixChance: 0.45, repeatedKeys: 1, value: 6 },
    rare: {
      dropChance: 0.2,
      // Elites, champions and ordinary caches roll rare this often, otherwise
      // magic; only bosses are a guaranteed rare (v0.27 review fix 1).
      eliteChance: 0.3,
      minAffixes: 3,
      extraAffixChance: 0.22,
      repeatedKeys: 1,
      // Spread the stat budget across the additional rare affixes.
      affixPower: 0.7,
      value: 14
    },
    relic: { minAffixes: 1, onlyKind: 'prefix', value: 35 }
  };
  const lootRules = {
    maxItemLevel: 25,
    maxNameLength: 42,
    rankLevels: [6, 14],
    value: { base: 5, perLevel: 1.8, perAffix: 3, perExtraRank: 4, perUpgrade: 5, minimum: 3 }
  };
  const affixById = new Map(C.LOOT_AFFIXES.map(a => [a.id, a]));
  const statRows = [
    ['damage', 'Damage'],
    ['speed', 'Seconds per strike'],
    ['range', 'Reach'],
    ['armor', 'Armour'],
    ['health', 'Vitality'],
    ['faith', 'Devotion'],
    ['stagger', 'Stagger seconds'],
    ['faithOnHit', 'Devotion per hit'],
    ['mendBonus', 'Mend bonus'],
    ['guardBonus', 'Guard reduction'],
    ['spellPower', 'Ritual damage'],
    ['vision', 'Sight']
  ];
  const touch = g => {
    g.emit('changed');
    g.emit('save');
  };
  function init(g) {
    if (!g.lootState)
      g.lootState = {
        seed: hash(Date.now() + ':' + Math.random()),
        counter: 0,
        items: {},
        shop: null
      };
    if (!g.lootState.items) g.lootState.items = {};
    for (const slot of slots) if (!(slot in g.player.equipment)) g.player.equipment[slot] = null;
    g.player.scrap = Math.max(0, Number(g.player.scrap) || 0);
    const ws = g.worldState();
    if (!Array.isArray(ws.drops)) ws.drops = [];
    return g.lootState;
  }
  function itemStats(item) {
    return statRows
      .filter(([k]) => Number(item[k]))
      .map(([key, label]) => ({ key, label, value: item[key] }));
  }
  function forgeBase(g, id) {
    const it = C.ITEMS[id];
    return it && isInstance(id) && g.inventory.includes(id) && !it.shopReserved ? it : null;
  }
  function bonusValue(a, r, level, power) {
    const n = a.min + (a.max - a.min) * r();
    if (['speed', 'range', 'stagger', 'guardBonus'].includes(a.key))
      return Math.round(n * power * 100) / 100;
    const levelBonus = ['health', 'faith', 'damage'].includes(a.key) ? Math.floor(level / 5) : 0;
    return Math.max(1, Math.round((n + levelBonus) * power));
  }
  function eligibleAffixes(slot, level) {
    return C.LOOT_AFFIXES.filter(
      a => a.slots.includes(slot) && a.minLevel <= level && level <= (a.maxLevel ?? Infinity)
    );
  }
  function availableAffixes(pool, affixes, kind, repeatedKeys = 0, excludedId) {
    const keys = affixes.map(a => a.key),
      canRepeat = keys.length - new Set(keys).size < repeatedKeys;
    return pool.filter(a => {
      if ((kind && a.kind !== kind) || a.id === excludedId || affixes.some(b => b.id === a.id))
        return false;
      return !keys.includes(a.key) || (canRepeat && keys.indexOf(a.key) === keys.lastIndexOf(a.key));
    });
  }
  function rollAffix(a, r, item, legacy = false) {
    const power = legacy ? 1 : (C.LOOT_TIERS[item.tier]?.affixPower ?? 1);
    const affix = {
      id: a.id,
      name: a.name,
      key: a.key,
      value: bonusValue(a, r, item.itemLevel || 1, power)
    };
    if (!legacy) {
      affix.kind = a.kind;
      affix.rank = 1 + lootRules.rankLevels.filter(min => a.minLevel >= min).length;
    }
    return affix;
  }
  function rollAffixes(r, item) {
    const rules = C.LOOT_TIERS[item.tier] || C.LOOT_TIERS.uncommon,
      count = rules.minAffixes + Number(!!rules.extraAffixChance && r() < rules.extraAffixChance);
    if (!count) return;
    const kinds =
        count === 1 ? [rules.onlyKind || (r() < 0.5 ? 'prefix' : 'suffix')] : ['prefix', 'suffix'],
      pool = eligibleAffixes(item.slot, item.itemLevel);
    for (let i = 0; i < count; i++) {
      const available = availableAffixes(pool, item.affixes, kinds[i], rules.repeatedKeys),
        a = available[Math.floor(r() * available.length)];
      if (a) item.affixes.push(rollAffix(a, r, item));
    }
  }
  function rollTier(options, r) {
    if (options.tier && !(options.tier === 'common' && (options.boss || options.elite)))
      return options.tier;
    if (options.boss) return 'rare';
    if (options.elite) return r() < C.LOOT_TIERS.rare.eliteChance ? 'rare' : 'uncommon';
    const chance = r();
    if (chance < C.LOOT_TIERS.common.dropChance) return 'common';
    if (chance > 1 - C.LOOT_TIERS.rare.dropChance) return 'rare';
    return 'uncommon';
  }
  function highestAffix(affixes, kind) {
    let best;
    for (const a of affixes)
      if (a.kind === kind && (!best || Math.abs(a.value) > Math.abs(best.value))) best = a;
    return best;
  }
  function itemName(it, base) {
    const affixes = it.affixes || [],
      upgrade = it.upgradeLevel ? '+' + it.upgradeLevel : '',
      join = (prefix, suffix) => [prefix, base.name, suffix, upgrade].filter(Boolean).join(' ');
    if (!affixes.some(a => a.kind)) return join(affixes[0]?.name);
    const prefix = highestAffix(affixes, 'prefix'),
      suffix = highestAffix(affixes, 'suffix');
    let prefixName = prefix?.name,
      suffixName = suffix?.name;
    // Never two possessives: "Pilgrim’s Flint’s War Mace" reads as "Pious".
    const possessive = /['’]s\b/;
    if (prefixName && /['’]s$/.test(prefixName) && possessive.test(base.name))
      prefixName = affixById.get(prefix.id)?.shortName || prefixName;
    if (join(prefixName, suffixName).length > lootRules.maxNameLength)
      suffixName = affixById.get(suffix?.id)?.shortName || suffixName;
    if (join(prefixName, suffixName).length > lootRules.maxNameLength)
      prefixName = affixById.get(prefix?.id)?.shortName || prefixName;
    return join(prefixName, suffixName);
  }
  function rebuild(it) {
    const base = C.ITEMS[it.baseId];
    if (!base) return it;
    for (const [key] of statRows) delete it[key];
    for (const [key] of statRows) if (Number.isFinite(base[key])) it[key] = base[key];
    const level = it.itemLevel || 1;
    if (it.slot === 'weapon') it.damage = Math.round(it.damage + level * 0.72);
    if (armorSlots.includes(it.slot)) it.armor = (it.armor || 0) + Math.floor((level - 1) / 7);
    for (const a of it.affixes || [])
      it[a.key] = Math.round(((it[a.key] || 0) + a.value) * 100) / 100;
    if (it.slot === 'weapon') it.damage += 2 * (it.upgradeLevel || 0);
    else if (armorSlots.includes(it.slot)) it.armor = (it.armor || 0) + (it.upgradeLevel || 0);
    else {
      it.health = (it.health || 0) + 3 * (it.upgradeLevel || 0);
      it.faith = (it.faith || 0) + 3 * (it.upgradeLevel || 0);
    }
    if (it.speed) it.speed = clamp(it.speed, 0.3, 1.1);
    if (it.range) it.range = clamp(it.range, 1.1, 2.1);
    it.name = itemName(it, base);
    // One sentence per stat with the summed bonus ("Vitality +14."); the
    // affixes themselves stay separate for Mara's line-by-line reading.
    const totals = new Map();
    for (const a of it.affixes || [])
      totals.set(a.key, Math.round(((totals.get(a.key) || 0) + a.value) * 100) / 100);
    it.desc =
      base.desc +
      ' ' +
      [...totals]
        .map(([key, value]) => {
          const row = statRows.find(v => v[0] === key);
          return (row ? row[1] : key) + ' ' + (value > 0 ? '+' : '') + value + '.';
        })
        .join(' ');
    return it;
  }
  G.rollItem = function (source, options = {}) {
    const state = init(this),
      level = clamp(
        Math.round(
          options.level || this.map.areaLevel || this.map.danger || this.player.level || 1
        ),
        1,
        lootRules.maxItemLevel
      ),
      seed = hash(state.seed + ':' + this.area + ':' + (this.worldState().run || 0) + ':' + source),
      r = random(seed);
    const baseId = options.baseId || C.LOOT_BASES[Math.floor(r() * C.LOOT_BASES.length)],
      base = C.ITEMS[baseId];
    if (!base) return null;
    const tier = rollTier(options, r),
      id = 'gear_' + state.seed.toString(36) + '_' + (++state.counter).toString(36);
    const it = {
      id,
      baseId,
      slot: base.slot,
      tier,
      itemLevel: level,
      seed,
      upgradeLevel: 0,
      rerolls: 0,
      affixes: [],
      instance: true
    };
    rollAffixes(r, it);
    rebuild(it);
    it.buyPrice = this.itemValue(it) * 4;
    state.items[id] = it;
    C.ITEMS[id] = it;
    return id;
  };
  G.itemValue = function (id) {
    const it = typeof id === 'object' ? id : C.ITEMS[id];
    if (!it) return 0;
    const value = lootRules.value,
      affixValue = (it.affixes || []).reduce(
        (sum, a) => sum + value.perAffix + ((a.rank || 1) - 1) * value.perExtraRank,
        0
      );
    return Math.max(
      value.minimum,
      Math.round(
        value.base +
          (it.itemLevel || 1) * value.perLevel +
          (C.LOOT_TIERS[it.tier]?.value || 0) +
          affixValue +
          (it.upgradeLevel || 0) * value.perUpgrade
      )
    );
  };
  G.equipmentStats = function () {
    return Object.fromEntries(
      statRows.map(([key]) => [
        key,
        Object.values(this.player.equipment).reduce(
          (n, id) => n + (Number(C.ITEMS[id]?.[key]) || 0),
          0
        )
      ])
    );
  };
  G.compareItem = function (id, slot) {
    const it = C.ITEMS[id];
    if (!it) return null;
    slot =
      slot ||
      (it.slot === 'ring' && !this.player.equipment.ring
        ? 'ring'
        : it.slot === 'ring' && !this.player.equipment.ring2
          ? 'ring2'
          : it.slot);
    const currentId = this.player.equipment[slot],
      current = C.ITEMS[currentId] || {};
    return {
      slot,
      currentId,
      currentName: current.name || 'Empty',
      rows: statRows
        .filter(([k]) => it[k] || current[k])
        .map(([key, label]) => ({
          key,
          label,
          value: it[key] || 0,
          current: current[key] || 0,
          delta: Math.round(((it[key] || 0) - (current[key] || 0)) * 100) / 100,
          lowerBetter: key === 'speed'
        })),
      summary: itemStats(it)
        .map(s => s.label + ' ' + s.value)
        .join(' · ')
    };
  };
  G.groundDrops = function () {
    init(this);
    return this.worldState().drops.filter(
      d => d.type === 'loot' && !d.claimed && C.ITEMS[d.itemId]
    );
  };
  G.dropLoot = function (source, x, y, options = {}) {
    const state = init(this),
      ws = this.worldState(),
      key = 'loot:' + String(source) + ':' + (ws.run || 0);
    let drop = ws.drops.find(d => d.id === key);
    if (drop) return drop;
    const itemId = options.itemId || this.rollItem(source, options);
    if (!C.ITEMS[itemId]) return null;
    const it = C.ITEMS[itemId];
    drop = { id: key, type: 'loot', x, y, itemId, label: it.name, tier: it.tier, claimed: false };
    ws.drops.push(drop);
    return drop;
  };
  G.pickupDrop = function (value) {
    const id = typeof value === 'string' ? value : value?.id,
      drop = this.groundDrops().find(d => d.id === id);
    if (!drop || this.paused || Math.hypot(drop.x - this.player.x, drop.y - this.player.y) > 2.7)
      return false;
    drop.claimed = true;
    this.acquire(drop.itemId);
    this.lootTarget = null;
    touch(this);
    return true;
  };
  const nearestBefore = G.nearest;
  G.nearest = function () {
    const old = nearestBefore.call(this),
      p = this.player,
      drop = this.groundDrops()
        .filter(d => Math.hypot(d.x - p.x, d.y - p.y) < 2.35)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return drop &&
      (!old || Math.hypot(drop.x - p.x, drop.y - p.y) < Math.hypot(old.x - p.x, old.y - p.y))
      ? drop
      : old;
  };
  const approachBefore = G.approach;
  G.approach = function (o) {
    if (o?.type !== 'loot') return approachBefore.call(this, o);
    if (!this.groundDrops().some(d => d.id === o.id)) return false;
    this.moveTo(o.x, o.y);
    if (!this.path.length && Math.hypot(o.x - this.player.x, o.y - this.player.y) > 2.7)
      return false;
    this.lootTarget = o.id;
    return true;
  };
  const tickBefore = G.tick;
  G.tick = function (dt, input = {}) {
    const area = this.area;
    tickBefore.call(this, dt, input);
    if (input.dx || input.dy) this.lootTarget = null;
    if (this.paused || this.player.hp <= 0 || area !== this.area) return;
    if (this.lootTarget) {
      const d = this.groundDrops().find(o => o.id === this.lootTarget);
      if (!d) this.lootTarget = null;
      else if (Math.hypot(d.x - this.player.x, d.y - this.player.y) < 1.8) {
        this.path = [];
        this.pickupDrop(d);
      }
    }
  };
  C.extendGame('interact', 'loot', function (next, o) {
    if (o?.type === 'loot') return this.pickupDrop(o);
    const chest =
      o?.type === 'chest' &&
      !o.opened &&
      Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3 &&
      !this.paused &&
      (o.loot || !o.items?.length);
    const result = next(o);
    if (result && chest && o.opened) {
      // An ordinary cache rolls like an elite: rare or magic, never plain.
      this.dropLoot('chest:' + o.id, o.x + 0.35, o.y + 0.35, {
        level: o.level || this.map.areaLevel,
        elite: true
      });
      this.toast('Something among the coins', 'A piece of equipment lies beside the chest.');
      touch(this);
    }
    return result;
  });
  const loadAreaBefore = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = loadAreaBefore.call(this, id, notify);
    if (result) {
      init(this);
      this.lootTarget = null;
    }
    return result;
  };
  const makeEnemyBefore = G.makeEnemy;
  G.makeEnemy = function (a) {
    const e = makeEnemyBefore.call(this, a);
    if (
      !e.boss &&
      a.type !== 'npc' &&
      a.type !== 'rat' &&
      (a.elite || hash(this.area + ':' + a.id) % 13 === 0)
    ) {
      e.elite = true;
      e.name =
        'Vowed ' +
        ({
          shambler: 'Dead',
          guard: 'Sentinel',
          listener: 'Archer',
          watcher: 'Cantor',
          sealer: 'Binder',
          fire: 'Ember'
        }[e.type] || 'Hunter');
      e.hp = Math.round(e.hp * 1.35);
      e.maxHP = e.hp;
      e.damage = Math.round(e.damage * 1.1);
    }
    return e;
  };
  const killBefore = G.kill;
  G.kill = function (e) {
    return this.batchChanges(() => killWithLoot.call(this, e));
  };
  function killWithLoot(e) {
    const ws = this.worldState();
    if (ws.dead.includes(e.id)) return;
    init(this);
    const r = random(
        hash(this.lootState.seed + ':' + this.area + ':' + (ws.run || 0) + ':' + e.id)
      ),
      goldRoll = r();
    this.dropKillGold?.(e, goldRoll);
    killBefore.call(this, e);
    if (!e.boss) this.gainXP((e.elite ? 10 : 0) + Math.floor(r() * 4));
    const starter = this.lootState.starterFinds || (this.lootState.starterFinds = {}),
      firstFind = !this.lootState.firstChoice && this.stats.kills >= 2 && !e.boss,
      missing =
        !e.boss &&
        [
          ['boots', 2, 'pilgrim_boots'],
          ['hands', 5, 'leather_gloves'],
          ['legs', 9, 'leather_leggings']
        ].find(
          ([slot, kills]) =>
            this.stats.kills >= kills &&
            !starter[slot] &&
            !this.inventory.some(id => C.ITEMS[id]?.slot === slot)
        ),
      baseId = missing?.[2] || (firstFind ? 'pilgrim_boots' : undefined),
      guaranteed = !!baseId || e.boss || e.elite;
    if (guaranteed || r() < 0.22) {
      const spot = this.lootLandingSpot?.(e, goldRoll) || e;
      this.dropLoot('enemy:' + e.id, spot.x, spot.y, {
        boss: e.boss,
        elite: e.elite,
        baseId,
        origin: e,
        level: this.map.areaLevel || this.map.danger || this.player.level
      });
      this.lootState.firstChoice = true;
      if (missing) starter[missing[0]] = true;
    }
    if (e.type === 'candle') this.acquire('hush_circlet');
    if (e.type === 'matron') this.acquire('thorn_ring');
    touch(this);
  }
  const equipBefore = G.equip;
  G.equip = function (id, slot) {
    init(this);
    const it = C.ITEMS[id];
    if (!it || !this.inventory.includes(id)) return false;
    if (it.slot !== 'ring') {
      if (slot && slot !== it.slot) return false;
      return equipBefore.call(this, id);
    }
    slot =
      slot ||
      (!this.player.equipment.ring ? 'ring' : !this.player.equipment.ring2 ? 'ring2' : 'ring');
    if (!['ring', 'ring2'].includes(slot)) return false;
    for (const s of ['ring', 'ring2'])
      if (s !== slot && this.player.equipment[s] === id) this.player.equipment[s] = null;
    this.player.equipment[slot] = id;
    this.player.hp = Math.min(this.player.hp, this.maxHP());
    this.player.faith = Math.min(this.player.faith, this.maxFaith());
    touch(this);
    return true;
  };
  G.unequip = function (slot) {
    init(this);
    if (!slots.includes(slot) || slot === 'weapon' || !this.player.equipment[slot]) return false;
    this.player.equipment[slot] = null;
    this.player.hp = Math.min(this.player.hp, this.maxHP());
    this.player.faith = Math.min(this.player.faith, this.maxFaith());
    touch(this);
    return true;
  };
  // Claimed drops and sold stock are receipts, not live pieces. Keep their
  // source IDs for duplicate prevention, but release the generated definitions.
  function pruneItems(g, ids = Object.keys(g.lootState.items)) {
    const live = new Set([...g.inventory, ...Object.values(g.player.equipment), ...(g.flags.ab_stash || [])]);
    const shop = g.lootState.shop;
    if (shop) for (const id of shop.ids) if (!shop.sold.includes(id)) live.add(id);
    for (const ws of Object.values(g.world))
      for (const drop of ws.drops || []) if (!drop.claimed && drop.itemId) live.add(drop.itemId);
    for (const id of ids) {
      if (live.has(id)) continue;
      if (C.ITEMS[id] === g.lootState.items[id]) delete C.ITEMS[id];
      delete g.lootState.items[id];
    }
  }
  G.canTrade = function (id) {
    return !!forgeBase(this, id) && !this.isLocked?.(id) && !Object.values(this.player.equipment).includes(id);
  };
  G.sellItem = function (id) {
    if (!this.canTrade(id)) return false;
    this.player.gold += this.itemValue(id);
    this.inventory = this.inventory.filter(x => x !== id);
    pruneItems(this, [id]);
    touch(this);
    return true;
  };
  G.salvageItem = function (id) {
    if (!this.canTrade(id)) return false;
    const it = C.ITEMS[id];
    this.player.scrap +=
      (it.tier === 'rare' ? 3 : it.tier === 'uncommon' ? 2 : 1) + (it.upgradeLevel || 0);
    this.inventory = this.inventory.filter(x => x !== id);
    pruneItems(this, [id]);
    touch(this);
    return true;
  };
  G.upgradeCost = function (id) {
    const it = C.ITEMS[id];
    return {
      gold: 18 + (it?.itemLevel || 1) * 2 + (it?.upgradeLevel || 0) * 20,
      scrap: 1 + (it?.upgradeLevel || 0)
    };
  };
  G.rerollCost = function (id) {
    const it = C.ITEMS[id];
    return { gold: 12 + (it?.itemLevel || 1) * 2 + Math.min(3, it?.rerolls || 0) * 8, scrap: 1 };
  };
  G.canUpgrade = function (id) {
    const it = forgeBase(this, id),
      cost = this.upgradeCost(id);
    return (
      !!it &&
      (it.upgradeLevel || 0) < 3 &&
      this.player.gold >= cost.gold &&
      this.player.scrap >= cost.scrap
    );
  };
  G.canReroll = function (id) {
    const it = forgeBase(this, id),
      cost = this.rerollCost(id);
    return (
      !!it &&
      it.affixes.length > 0 &&
      this.player.gold >= cost.gold &&
      this.player.scrap >= cost.scrap
    );
  };
  G.upgradeItem = function (id) {
    if (!this.canUpgrade(id)) return false;
    const it = C.ITEMS[id],
      cost = this.upgradeCost(id);
    this.player.gold -= cost.gold;
    this.player.scrap -= cost.scrap;
    it.upgradeLevel++;
    rebuild(it);
    touch(this);
    return true;
  };
  G.rerollItem = function (id) {
    if (!this.canReroll(id)) return false;
    const it = C.ITEMS[id],
      cost = this.rerollCost(id),
      r = random(hash(it.seed + ':forge:' + (it.rerolls + 1))),
      last = it.affixes.length - 1,
      previous = it.affixes[last],
      level = it.itemLevel || 1,
      available = availableAffixes(
        eligibleAffixes(it.slot, level),
        it.affixes.slice(0, last),
        previous.kind || 'prefix',
        previous.kind ? C.LOOT_TIERS[it.tier]?.repeatedKeys : 0,
        previous.id
      ),
      a = available[Math.floor(r() * available.length)];
    if (!a) return false;
    this.player.gold -= cost.gold;
    this.player.scrap -= cost.scrap;
    it.rerolls++;
    it.affixes[last] = rollAffix(a, r, it, !previous.kind);
    rebuild(it);
    this.player.hp = Math.min(this.player.hp, this.maxHP());
    this.player.faith = Math.min(this.player.faith, this.maxFaith());
    touch(this);
    return true;
  };
  G.shopStock = function () {
    const s = init(this),
      chapter = this.flags.archiveOpen ? 3 : this.flags.confession ? 2 : 1,
      key = chapter + ':' + Math.floor((this.player.level - 1) / 3) + ':v27';
    if (s.shop?.key !== key) {
      const bases = [
        'flint_mace',
        'oak_shield',
        'ritual_vestments',
        'iron_coif',
        'pilgrim_boots',
        'vow_ring',
        'leather_gloves',
        'leather_leggings'
      ];
      s.shop = {
        key,
        ids: bases.map((baseId, i) => {
          const id = this.rollItem('shop:' + key + ':' + i, {
            baseId,
            level: this.player.level,
            tier: i === 0 ? 'rare' : 'uncommon'
          });
          C.ITEMS[id].shopReserved = true;
          return id;
        }),
        sold: []
      };
      this.emit('save');
    }
    return s.shop.ids.filter(id => !s.shop.sold.includes(id));
  };
  C.stockPrice = it => Number.isSafeInteger(it?.buyPrice) && it.buyPrice >= 0 ? it.buyPrice : null;
  G.buyItem = function (id) {
    const stock = this.shopStock(),
      it = C.ITEMS[id], price = C.stockPrice(it);
    if (!stock.includes(id) || price === null || this.inventory.includes(id) || this.player.gold < price)
      return false;
    this.player.gold -= price;
    this.lootState.shop.sold.push(id);
    delete it.shopReserved;
    this.acquire(id);
    touch(this);
    return true;
  };
  function validRolls(it) {
    const rules = C.LOOT_TIERS[it.tier], seen = new Set();
    if (it.affixes.length > rules.minAffixes + Number(!!rules.extraAffixChance)) return false;
    return it.affixes.every(a => {
      const def = affixById.get(a?.id);
      if (!def || seen.has(def.id) || def.key !== a.key || !def.slots.includes(it.slot) ||
          (a.rank !== undefined && (!Number.isInteger(a.rank) || a.rank < 1 || a.rank > 1 + lootRules.rankLevels.length)) ||
          !Number.isFinite(a.value) || (a.kind && (a.kind !== def.kind || it.itemLevel < def.minLevel))) return false;
      seen.add(def.id);
      // Prefix-only saves predate reduced rare affix power.
      const power = a.kind ? rules.affixPower ?? 1 : 1;
      return a.value >= bonusValue(def, () => 0, it.itemLevel, power) &&
        a.value <= bonusValue(def, () => 1, it.itemLevel, power) &&
        (['speed', 'range', 'stagger', 'guardBonus'].includes(a.key) || Number.isInteger(a.value));
    });
  }
  // Never resolve an imported instance against another journey's global registry.
  C.validateSavedLoot = function (s) {
    const state = s.lootState, items = state?.items, shop = state?.shop;
    const known = id => typeof id === 'string' &&
      (isInstance(id) ? !!items && Object.hasOwn(items, id) : Object.hasOwn(C.ITEMS, id));
    if (s.lootVersion !== undefined || state) {
      if (s.lootVersion !== 1 || !Number.isInteger(state?.seed) || state.seed < 0 ||
          state.seed > 0xffffffff || !Number.isSafeInteger(state.counter) || state.counter < 0 ||
          state.counter >= Number.MAX_SAFE_INTEGER ||
          !items || typeof items !== 'object' || Array.isArray(items)) return false;
      for (const [id, it] of Object.entries(items)) {
        // Leave room for the repaired counter and rollItem's pre-increment.
        if (!Number.isSafeInteger(itemCounter(id) + 2)) return false;
        if (!isInstance(id) || it?.id !== id || isInstance(it.baseId) || !Object.hasOwn(C.ITEMS, it.baseId) ||
            typeof it.name !== 'string' || typeof it.baseId !== 'string' ||
            !slots.includes(it.slot) || C.ITEMS[it.baseId].slot !== it.slot ||
            (it.upgradeLevel !== undefined && (!Number.isInteger(it.upgradeLevel) || it.upgradeLevel < 0 || it.upgradeLevel > 3)) ||
            (it.buyPrice !== undefined && (!Number.isSafeInteger(it.buyPrice) || it.buyPrice < 0)) ||
            (it.slot === 'weapon' && ![it.damage, it.speed, it.range].every(n => Number.isFinite(n) && n > 0)) ||
            !Object.hasOwn(C.LOOT_TIERS, it.tier) || !Number.isInteger(it.itemLevel) ||
            it.itemLevel < 1 || it.itemLevel > lootRules.maxItemLevel ||
            !Array.isArray(it.affixes) || !validRolls(it) ||
            statRows.some(([key]) => key in it && !Number.isFinite(it[key]))) return false;
      }
      if (shop && (!Array.isArray(shop.ids) || !Array.isArray(shop.sold) ||
          !shop.ids.every(id => shop.sold.includes(id) ||
            (known(id) && C.stockPrice(items[id]) !== null)))) return false;
    }
    const stash = s.flags.ab_stash ?? [];
    return Array.isArray(stash) && stash.every(known) && s.inventory.every(known) &&
      Object.entries(s.player.equipment).every(([slot, id]) => slots.includes(slot) &&
        (id === null || (known(id) && s.inventory.includes(id) &&
          (isInstance(id) ? items[id] : C.ITEMS[id]).slot === (slot === 'ring2' ? 'ring' : slot)))) &&
      Object.values(s.world).every(ws => !ws.drops || ws.drops.every(d =>
        d.type !== 'loot' || d.claimed || known(d.itemId)));
  };
  const saveBefore = C.saveData;
  C.saveData = function (g) {
    init(g);
    pruneItems(g);
    const s = saveBefore(g);
    s.lootVersion = 1;
    s.lootState = copy(g.lootState);
    return s;
  };
  const loadBefore = G.load;
  G.load = function (save) {
    if (!C.validateSave(save)) return false;
    const state = save.lootVersion === 1 && save.lootState ? copy(save.lootState) : null;
    this.lootState =
      state && Number.isFinite(state.seed) && Number.isFinite(state.counter)
        ? state
        : {
            seed: hash(
              'legacy:' +
                save.player.level +
                ':' +
                save.player.gold +
                ':' +
                (save.stats?.kills || 0)
            ),
            counter: 0,
            items: {},
            shop: null
          };
    this.lootState.items = this.lootState.items || {};
    for (const [id, it] of Object.entries(this.lootState.items)) {
      if (
        !isInstance(id) ||
        !it ||
        !C.ITEMS[it.baseId] ||
        !slots.includes(it.slot) ||
        !Array.isArray(it.affixes)
      ) {
        delete this.lootState.items[id];
        continue;
      }
      this.lootState.counter = Math.max(this.lootState.counter, itemCounter(id) + 1);
      // Keep saved names and descriptions (including legacy text), never
      // trust the redundant numeric totals over the actual item and rolls.
      const rebuilt = rebuild({ ...it });
      for (const [key] of statRows) {
        if (Object.hasOwn(rebuilt, key)) it[key] = rebuilt[key];
        else delete it[key];
      }
      C.ITEMS[id] = it;
    }
    const result = loadBefore.call(this, save);
    if (result) {
      init(this);
      const equipped = new Set();
      for (const slot of slots) {
        const id = this.player.equipment[slot];
        if (id && (!this.inventory.includes(id) || equipped.has(id))) this.player.equipment[slot] = null;
        else if (id) equipped.add(id);
      }
      this.player.equipment.weapon = this.player.equipment.weapon || 'pilgrim_mace';
      this.player.hp = Math.min(this.player.hp, this.maxHP());
      this.player.faith = Math.min(this.player.faith, this.maxFaith());
      pruneItems(this);
    }
    return result;
  };
})();
