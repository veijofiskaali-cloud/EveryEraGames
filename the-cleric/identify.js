'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    taper = { id: 'naming_taper', label: 'Naming taper', color: '#e5c27c' };
  const T = (C.IDENTIFY = {
    // Keep even a floor full of rare rolls affordable, with a small premium
    // for a taper that can be used away from Mara.
    cost: item => item.itemLevel < 14 ? 3 : 4,
    taper,
    cap: 5,
    start: 1,
    price: 5,
    drop: { foe: 0.03, elite: 0.15, chest: 0.3 },
    unreadText: 'Its virtues are unread.'
  });
  const unread = (T.unread = item =>
    !!(item?.instance && item.tier === 'rare' && item.unidentified === true));
  T.unreadName = item =>
    'Unidentified ' +
    (C.ITEMS[item.baseId]?.name || 'equipment') +
    (item.upgradeLevel ? ' +' + item.upgradeLevel : '');

  // The roll stores effective stats as well as affixes. Removing the rolled
  // bonuses leaves the level and forge improvements in place. Speed and reach
  // are clamped after affixes, so their unmodified values come from the base.
  T.visible = function (item) {
    if (!unread(item)) return item;
    const base = C.ITEMS[item.baseId],
      view = { ...item, name: T.unreadName(item), desc: T.unreadText, affixes: [] };
    for (const { key, value } of item.affixes) {
      if (key === 'speed' || key === 'range') {
        const [min, max] = key === 'speed' ? [0.3, 1.1] : [1.1, 2.1];
        view[key] = base?.[key] ? Math.max(min, Math.min(max, base[key])) : 0;
      } else {
        view[key] = Math.round(((view[key] || 0) - value) * 100) / 100;
      }
    }
    return view;
  };

  // Reuse the game's stat readers, including bonuses other modules add on top.
  function withVisibleItems(ids, read) {
    let originals;
    try {
      for (const id of ids) {
        const item = C.ITEMS[id];
        if (unread(item) && !originals?.has(id)) {
          (originals ||= new Map()).set(id, item);
          C.ITEMS[id] = T.visible(item);
        }
      }
      return read();
    } finally {
      if (originals) for (const [id, item] of originals) C.ITEMS[id] = item;
    }
  }
  for (const method of ['itemStat', 'equipmentStats', 'armor', 'maxHP', 'maxFaith', 'vision', 'weapon', 'compareItem']) {
    const previous = G[method];
    G[method] = function (...args) {
      const ids = Object.values(this.player.equipment);
      if (method === 'compareItem') ids.push(args[0]);
      return withVisibleItems(ids, () => previous.apply(this, args));
    };
  }

  // Ground rewards from quests and completed rites are already named.
  const namedSource = /^(shop|quest|reward|trial|toll|penance)(:|$)/;
  const rollItem = G.rollItem;
  G.rollItem = function (source, options) {
    const id = rollItem.call(this, source, options),
      item = C.ITEMS[id];
    if (item?.instance && item.tier === 'rare' && !namedSource.test(source))
      item.unidentified = true;
    return id;
  };
  const dropLoot = G.dropLoot;
  G.dropLoot = function (...args) {
    const drop = dropLoot.apply(this, args),
      item = C.ITEMS[drop?.itemId];
    if (unread(item)) drop.label = T.unreadName(item);
    return drop;
  };
  const acquire = G.acquire;
  G.acquire = function (id) {
    return withVisibleItems([id], () => acquire.call(this, id));
  };
  // The forge cannot rework virtues nobody has read yet.
  const canReroll = G.canReroll;
  G.canReroll = function (id) {
    return !unread(C.ITEMS[id]) && canReroll.call(this, id);
  };
  const itemValue = G.itemValue;
  G.itemValue = function (id) {
    const item = typeof id === 'object' ? id : C.ITEMS[id];
    return itemValue.call(this, unread(item) ? { ...T.visible(item), tier: 'common' } : id);
  };

  const changed = game => {
    game.emit('changed');
    game.emit('save');
  };
  const taperCount = value =>
    Number.isFinite(value) ? Math.min(T.cap, Math.max(0, Math.floor(value))) : T.start;
  const loadArea = G.loadArea;
  G.loadArea = function (...args) {
    this.player.namingTapers = taperCount(this.player.namingTapers);
    return loadArea.apply(this, args);
  };
  const load = G.load;
  G.load = function (save) {
    if (!C.validateSave(save)) return false;
    const player = { ...save.player, namingTapers: taperCount(save.player.namingTapers) };
    return load.call(this, { ...save, player });
  };

  const failure = message => ({ ok: false, message });
  const atMara = game => game.area === 'village' && game.flags.maraIntro;
  const carried = (game, id) => game.inventory.includes(id) && unread(C.ITEMS[id]);
  G.unidentifiedItems = function () {
    return this.inventory.filter(id => carried(this, id)).map(id => C.ITEMS[id]);
  };
  function reveal(game, items) {
    for (const item of items) delete item.unidentified;
    game.player.hp = Math.min(game.player.hp, game.maxHP());
    game.player.faith = Math.min(game.player.faith, game.maxFaith());
    changed(game);
    return { ok: true, items };
  }
  function readAtMara(game, items) {
    if (!atMara(game)) return failure('Speak to Mara in Bellhollow first.');
    if (!items.length) return failure('You have no unfamiliar pieces to read.');
    const gold = items.reduce((sum, item) => sum + T.cost(item), 0);
    if (game.player.gold < gold) return failure('You need ' + gold + ' gold for this reading.');
    game.player.gold -= gold;
    return reveal(game, items);
  }
  G.identifyAtMara = function (id) {
    return readAtMara(this, carried(this, id) ? [C.ITEMS[id]] : []);
  };
  G.identifyAllAtMara = function () {
    return readAtMara(this, this.unidentifiedItems());
  };
  // Hester can arrange Mara's reading for selected junk. Quote only prices,
  // never the rolled name or virtues. Recheck every piece before charging.
  G.readSaleQuote = function (ids) {
    const pieces = [...new Set(ids)];
    if (!pieces.length || !pieces.every(id => carried(this, id) && this.canTrade(id))) return null;
    const fee = pieces.reduce((n, id) => n + T.cost(C.ITEMS[id]), 0),
      gross = pieces.reduce((n, id) => n + itemValue.call(this, id), 0);
    return { pieces, fee, net: gross - fee, available: !!atMara(this) && this.player.gold >= fee };
  };
  G.readAndSell = function (ids) {
    const quote = this.readSaleQuote(ids);
    if (!quote?.available) return false;
    return this.batchChanges(() => {
      if (!readAtMara(this, quote.pieces.map(id => C.ITEMS[id])).ok) return false;
      for (const id of quote.pieces) this.sellItem(id);
      return true;
    });
  };
  G.identifyWithTaper = function (id) {
    if (!carried(this, id)) return failure('Choose an unfamiliar piece you carry.');
    if (!this.player.namingTapers) return failure('You have no naming tapers left.');
    this.player.namingTapers--;
    return reveal(this, [C.ITEMS[id]]);
  };
  G.buyNamingTaper = function () {
    if (!atMara(this)) return failure('Speak to Mara in Bellhollow first.');
    if (this.player.namingTapers >= T.cap)
      return failure('You can carry only ' + T.cap + ' naming tapers.');
    if (this.player.gold < T.price) return failure('A naming taper costs ' + T.price + ' gold.');
    this.player.gold -= T.price;
    this.player.namingTapers++;
    changed(this);
    return { ok: true };
  };

  // These gifts use the same walking, clicking and save paths as phial drops.
  const dropGift = G.dropGift;
  G.dropGift = function (source, x, y, gift, amount) {
    if (gift !== taper.id) return dropGift.call(this, source, x, y, gift, amount);
    const ws = this.worldState(),
      id = 'gift:' + source + ':' + (ws.run || 0),
      drops = (ws.drops ||= []),
      existing = drops.find(drop => drop.id === id);
    if (existing) return existing;
    const drop = { id, type: 'gift', gift, amount: 1, x, y, label: taper.label, claimed: false };
    drops.push(drop);
    this.emit('save');
    return drop;
  };
  const giftFull = G.giftFull;
  G.giftFull = function (drop) {
    return drop?.gift === taper.id ? this.player.namingTapers >= T.cap : giftFull.call(this, drop);
  };
  const collectGift = G.collectGift;
  G.collectGift = function (value, manual = false) {
    const id = typeof value === 'string' ? value : value?.id,
      drop = this.giftDrops().find(gift => gift.id === id);
    if (drop?.gift !== taper.id) return collectGift.call(this, value, manual);
    if (this.paused || Math.hypot(drop.x - this.player.x, drop.y - this.player.y) > 2.7)
      return false;
    if (this.giftFull(drop)) {
      if (manual || !drop.fullNoted) {
        drop.fullNoted = true;
        this.toast('Naming tapers are full', 'Use a taper to make room. This one stays where it lies.', manual);
      }
      return false;
    }
    this.player.namingTapers++;
    drop.claimed = true;
    if (this.giftTarget === id) this.giftTarget = null;
    this.float(this.player, '+' + taper.label, taper.color);
    this.sound('loot');
    changed(this);
    return true;
  };

  function taperRoll(game, source, run) {
    // Keep a separate seeded roll. Mix the hash so sequential foe/chest ids
    // do not cluster around the same chance.
    const key = [game.lootState?.seed || 0, game.area, run || 0, source, taper.id].join(':');
    let hash = 2166136261;
    for (const c of key) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  }
  const kill = G.kill;
  G.kill = function (enemy, ...args) {
    return this.batchChanges(() => {
      const ws = this.worldState(),
        already = ws.dead.includes(enemy.id),
        result = kill.call(this, enemy, ...args),
        chance = enemy.elite ? T.drop.elite : T.drop.foe,
        source = 'enemy:' + enemy.id;
      if (!already && !enemy.boss && !enemy.summoned &&
          ws.dead.includes(enemy.id) && taperRoll(this, source, ws.run) < chance)
        this.dropGift(source + ':taper', enemy.x - 0.4, enemy.y - 0.3, taper.id);
      return result;
    });
  };
  const interact = G.interact;
  G.interact = function (object = this.nearest(), ...args) {
    const chest = object?.type === 'chest' && !object.opened,
      result = interact.call(this, object, ...args);
    if (result && chest && object.opened) {
      const source = 'chest:' + object.id;
      if (taperRoll(this, source, this.worldState().run) < T.drop.chest)
        this.dropGift(source + ':taper', object.x + 0.35, object.y - 0.35, taper.id);
    }
    return result;
  };
})();
