'use strict';
(() => {
  const C = Cleric,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  C.MELEE_ATTACKS = {
    fast: {
      name: 'Fast',
      damage: 1,
      tempo: 0.86,
      impact: 0.4,
      cooldown: 0,
      reach: 0,
      arc: 1.05,
      limit: 1,
      color: '#d9cbb0',
      text: 'Quick, focused strike. Hold its key or the mouse on a foe to repeat.'
    },
    power: {
      name: 'Power',
      damage: 2.1,
      tempo: 1.4,
      impact: 0.62,
      cooldown: 1.8,
      reach: 0.12,
      arc: 0.8,
      limit: 1,
      color: '#e4ac64',
      text: 'Heavy overhead blow. Deals 210% damage and exposes armour for 2 seconds.'
    },
    stun: {
      name: 'Stun',
      damage: 0.65,
      tempo: 0.95,
      impact: 0.4,
      cooldown: 4.5,
      reach: 0,
      arc: 0.85,
      limit: 1,
      color: '#9fcad2',
      text: 'Interrupts a foe and stuns it for 1.25 seconds. Bosses stagger for 0.3 seconds.'
    },
    sweep: {
      name: 'Sweep',
      damage: 0.9,
      tempo: 1.15,
      impact: 0.46,
      cooldown: 2.3,
      reach: 0.35,
      arc: 1.9,
      limit: 6,
      color: '#d7c394',
      text: 'Wide frontal swing. Deals 90% damage to up to six foes; leaves your back open.'
    },
    whirlwind: {
      name: 'Whirlwind',
      damage: 1.45,
      tempo: 1.95,
      impact: 0.48,
      cooldown: 6,
      reach: 0.45,
      arc: Math.PI,
      limit: 12,
      color: '#d1c1e1',
      text: 'A committed full turn. Deals 145% damage all around you, up to twelve foes. Stay clear of enemy warnings.'
    }
  };
  C.DEFAULT_KEYS = {
    up: 'w',
    down: 's',
    left: 'a',
    right: 'd',
    heal: 'q',
    skill1: '1',
    skill2: '2',
    interact: 'e',
    journal: 'j',
    inventory: 'i',
    map: 'Tab',
    fast: 'f',
    power: 'r',
    stun: 't',
    sweep: 'c',
    whirlwind: 'v',
    // v0.23: the skill tree and the two phials.
    skills: 'k',
    phial1: '3',
    phial2: '4',
    // v0.27 review fix 4: the Bell of Return's homeward prayer.
    homeward: 'b'
  };
  // Existing custom bindings take priority when new actions are added to an old save.
  C.mergeKeys = function (saved = {}) {
    const out = {},
      used = new Set([' ', 'g', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    for (const id of Object.keys(C.DEFAULT_KEYS)) {
      const k = saved[id];
      if (typeof k === 'string' && k && !used.has(k)) {
        out[id] = k;
        used.add(k);
      }
    }
    for (const [id, key] of Object.entries(C.DEFAULT_KEYS))
      if (!out[id]) {
        out[id] = [
          key,
          ...Object.values(C.DEFAULT_KEYS),
          '3',
          '4',
          '5',
          '6',
          '7',
          '8',
          '9',
          '0',
          'x',
          'z',
          'b',
          'n',
          'm'
        ].find(k => !used.has(k));
        used.add(out[id]);
      }
    return out;
  };
  C.TALENTS = {
    mace: {
      balanced: { name: 'Pilgrim strike', level: 1, text: 'A focused strike with reliable reach.' },
      cleave: {
        name: 'Sweeping arc',
        level: 3,
        text: 'A wider swing strikes up to four foes for 85% damage.'
      },
      stagger: {
        name: 'Bellbreaker',
        level: 5,
        text: 'Heavy blows stagger foes and break frontal shields.'
      },
      ritual: {
        name: 'Prayer rhythm',
        level: 7,
        text: 'Strikes restore extra devotion and shorten ritual recovery.'
      }
    },
    mend: {
      balanced: { name: 'Mend', level: 1, text: 'Restore vitality with a steady prayer.' },
      quick: {
        name: 'Urgent prayer',
        level: 3,
        text: 'Cast in 0.38 seconds for a smaller heal and lower devotion cost.'
      },
      ward: {
        name: 'Sheltering vow',
        level: 5,
        text: 'A slower prayer restores vitality and grants a stronger ward.'
      },
      purify: {
        name: 'Cleansing prayer',
        level: 7,
        text: 'Mend breaks nearby suppression sigils and clears roots.'
      }
    }
  };
  C.COMBOS['light+nature'].text =
    'Marked foes struck by a light prayer are rooted. Mending leaves a protective grove.';
  C.COMBOS['light+shadow'].text =
    'Your prayers leave an echo. Marked enemies take an additional burst.';
  C.COMBOS['blood+nature'].text =
    'Mace strikes plant blood seeds. Either prayer bursts nearby seeds into binding roots.';
  C.COMBOS['blood+shadow'].text =
    'Your prayers create a blood echo. Enemies striking it restore your vitality.';
  C.COMBOS['nature+shadow'].text =
    'Your prayers create a hidden grove that slows enemies and draws them toward an echo.';
  Object.assign(C.bosses.warden, {
    phaseText: 'Step outside the sweeping mace. Move inward when the grave bell rings.'
  });
  Object.assign(C.bosses.matron, {
    phaseText: 'Leave the growing roots, then approach between prayers.'
  });
  Object.assign(C.bosses.miller, {
    phaseText: 'Step sideways out of the chain. The pressure valve weakens his blows.'
  });
  Object.assign(C.bosses.corven, {
    phaseText: 'Read his prayer: a straight bolt, a hollow toll, then crossing light.'
  });
  Object.assign(C.bosses.saint, {
    phaseText: 'Break the covenant seals and read the changing bell patterns.'
  });
  class Game {
    constructor(options = {}) {
      this.onEvent = options.onEvent || (() => {});
      this.audio = options.audio || { play() {}, update() {} };
      this.flags = { gateSaved: true, peacefulArrival: true };
      this.inventory = ['pilgrim_mace', 'pilgrim_robe', 'buckler', 'plain_hood'];
      this.log = [];
      this.notes = [];
      this.world = {};
      this.stats = { kills: 0, parries: 0, seals: 0, playtime: 0 };
      this.settings = {
        master: 0.7,
        music: 0.32,
        effects: 0.75,
        ambient: 0.4,
        captions: true,
        shake: 0.35,
        brightness: 1,
        clickMove: true,
        hints: true,
        keys: C.mergeKeys()
      };
      // v0.23: voices, UI scale, graphics quality, the bag's sort, the loot filter (vestry.js).
      C.normalizeVestrySettings?.(this.settings);
      this.player = {
        x: 15,
        y: 23,
        hp: 100,
        faith: 100,
        domain: 'light',
        secondary: null,
        calling: 'paladin',
        unlocked: ['light', 'blood'],
        level: 1,
        xp: 0,
        gold: 0,
        points: 0,
        healthPoints: 0,
        powerPoints: 0,
        faithPoints: 0,
        equipment: {
          weapon: 'pilgrim_mace',
          body: 'pilgrim_robe',
          offhand: 'buckler',
          head: 'plain_hood',
          amulet: null
        },
        maceStyle: 'balanced',
        mendStyle: 'balanced',
        relic: 'guard',
        ward: 0,
        bloodWard: 0,
        attack: 0,
        attackCD: 0,
        healCD: 0,
        skill1CD: 0,
        skill2CD: 0,
        healCast: 0,
        guard: false,
        guardStart: -99,
        hurt: 0,
        face: 1,
        step: 0
      };
      C.initDungeonRun?.(this, options.dungeonSeed);
      this.attackTargetId = null;
      this.attackTargetMode = false;
      this.attackPathClock = 0;
      this.area = 'village';
      this.time = 0;
      this.lastCombat = -99;
      /** When a foe last engaged, struck or was struck; the combat music follows this. */
      this.lastThreat = -99;
      this.saveClock = 0;
      this.paused = false;
      this.ended = false;
      this.path = [];
      this.navigation = null;
      this.exitDelay = 1.2;
      this.aim = null;
      this.fx = [];
      this.hazards = [];
      this.zones = [];
      this.decoys = [];
      this.floats = [];
      this.hitShake = 0;
      this.loadArea('village', false);
      this.addNote(
        'Mara’s letter',
        'Bellhollow has fallen silent. My prayers no longer reach Auren. Come to the chapel. I am afraid the bell has learned to listen. — Mara'
      );
    }
    // Coalesce synchronous inventory/reward notifications, never delays, dialogue or combat events.
    batchChanges(fn) {
      if (this.pendingChanges) return fn();
      const pending = this.pendingChanges = new Set();
      try {
        return fn();
      } finally {
        this.pendingChanges = null;
        for (const type of ['changed', 'save']) if (pending.has(type)) this.emit(type);
      }
    }
    emit(type, data = {}) {
      if (this.pendingChanges && (type === 'changed' || type === 'save')) {
        this.pendingChanges.add(type);
        return;
      }
      this.onEvent(type, data);
    }
    sound(id, x = this.player.x, y = this.player.y) {
      this.audio.play(id, {
        pan: (x - y - this.player.x + this.player.y) / 10,
        distance: Math.hypot(x - this.player.x, y - this.player.y)
      });
    }
    toast(title, text = '', error = false) {
      this.emit('toast', { title, text, error });
    }
    /**
     * Writes a journal note. A title is written once; `update` (review S-06) adds a
     * later entry under the same title as a new paragraph instead of dropping it,
     * so an outcome is recorded beside the directions that led to it.
     */
    addNote(title, text, { update = false } = {}) {
      const note = this.notes.find(n => n.title === title);
      if (!note) this.notes.push({ title, text });
      else if (update && text && !note.text.includes(text)) note.text += '\n' + text;
    }
    record(text) {
      this.log.push(text);
      if (this.log.length > 80) this.log.shift();
    }
    flag(name, value = true) {
      if (this.flags[name] === value) return;
      this.flags[name] = value;
      this.emit('changed');
    }
    /**
     * A quest step or objective is finished: journal, toast, the quest-complete
     * stinger and XP. `small` (a partial find such as one keepsake of three) keeps
     * the lighter 'quest' cue.
     */
    reward(title, text, xp = 25, { small = false } = {}) {
      this.record(title + ': ' + text);
      this.toast(title, text);
      this.sound(small ? 'quest' : 'questDone');
      this.gainXP(xp);
      this.emit('save');
    }
    itemStat(key) {
      return Object.values(this.player.equipment).reduce(
        (n, id) => n + (Number(C.ITEMS[id]?.[key]) || 0),
        0
      );
    }
    selectTalent(kind, id) {
      const talent = C.TALENTS[kind]?.[id];
      if (!talent || this.player.level < talent.level) return false;
      this.player[kind + 'Style'] = id;
      this.emit('changed');
      this.emit('save');
      return true;
    }
    skillDomain(which) {
      return which === 2 && this.player.secondary ? this.player.secondary : this.player.domain;
    }
    skillName(which) {
      const d = C.DOMAINS[this.skillDomain(which)];
      return which === 2 && !this.player.secondary ? d.skill2 : d.skill1;
    }
    setAttackTarget(enemy) {
      const e = typeof enemy === 'string' ? this.enemies.find(e => e.id === enemy) : enemy;
      if (!e || e.hp <= 0 || !this.enemies.includes(e)) return false;
      this.attackTargetId = e.id;
      this.attackTargetMode = true;
      this.attackPathClock = 0;
      this.navigation = null;
      this.path = [];
      this.aim = { x: e.x, y: e.y };
      return true;
    }
    clearAttackTarget() {
      this.attackTargetId = null;
      this.attackTargetMode = false;
      this.attackPathClock = 0;
    }
    /** Ends a click-target lock whose foe has died (the held input that made it is over). */
    releaseSpentTarget() {
      if (this.attackTargetMode && !this.attackTargetId) this.clearAttackTarget();
    }
    updateAttackTarget(dt) {
      if (!this.attackTargetMode) return;
      const e = this.enemies.find(e => e.id === this.attackTargetId && e.hp > 0),
        p = this.player;
      if (!e) {
        this.attackTargetId = null;
        this.path = [];
        return;
      }
      this.aim = { x: e.x, y: e.y };
      if (p.attack > 0 || p.healCast || p.guard) return;
      const reach = this.weapon().range + 0.08;
      if (dist(e, p) <= reach && this.los(p, e)) {
        this.path = [];
        p.face = Math.atan2(e.y - p.y, e.x - p.x);
        this.attack();
        return;
      }
      this.attackPathClock -= dt;
      if (this.attackPathClock <= 0 || !this.path.length) {
        this.attackPathClock = 0.18;
        const dx = e.x - p.x,
          dy = e.y - p.y,
          l = Math.hypot(dx, dy) || 1;
        const stop = { x: e.x - (dx / l) * reach * 0.88, y: e.y - (dy / l) * reach * 0.88 };
        this.path = C.route(this.map, p, C.canStand(this.map, stop.x, stop.y) ? stop : e);
      }
    }
    backgroundBonus(kind) {
      const bg = C.BACKGROUNDS && C.BACKGROUNDS[this.player.background];
      return (bg && bg.bonus && bg.bonus[kind]) || 0;
    }
    maxHP() {
      let n = 100 + (this.player.level - 1) * 7 + this.player.healthPoints * 8 + this.backgroundBonus('health');
      for (const id of Object.values(this.player.equipment)) n += C.ITEMS[id]?.health || 0;
      return n;
    }
    maxFaith() {
      let n = 100 + this.player.faithPoints * 10 + this.backgroundBonus('faith');
      for (const id of Object.values(this.player.equipment)) n += C.ITEMS[id]?.faith || 0;
      return n;
    }
    vision() {
      const radius =
        (this.area === 'village' ? 12 : this.map?.theme === 'forest' ? 10 : 7) +
        Object.values(this.player.equipment).reduce((n, id) => n + (C.ITEMS[id]?.vision || 0), 0);
      return clamp(Math.round(radius) || 1, 1, 32);
    }
    armor() {
      return Object.values(this.player.equipment).reduce(
        (a, id) => a + (C.ITEMS[id]?.armor || 0),
        0
      ) + this.backgroundBonus('armor');
    }
    weapon() {
      return C.ITEMS[this.player.equipment.weapon] || C.ITEMS.pilgrim_mace;
    }
    damage() {
      return this.weapon().damage + (this.player.level - 1) * 1.8 + this.player.powerPoints * 2 + this.backgroundBonus('damage');
    }
    combo() {
      return this.player.secondary
        ? C.COMBOS[[this.player.domain, this.player.secondary].sort().join('+')]
        : null;
    }
    has(domain) {
      return this.player.domain === domain || this.player.secondary === domain;
    }
    worldState() {
      return (
        this.world[this.area] ||
        (this.world[this.area] = { dead: [], opened: [], broken: [], seen: [], drops: [] })
      );
    }
    loadArea(id, notify = true) {
      if (!C.MAPS[id]) return false;
      this.clearAttackTarget();
      const from = this.area;
      this.area = id;
      this.map = this.mapForArea ? this.mapForArea(id) : C.MAPS[id];
      let ws = this.worldState();
      this.seen = new Set(ws.seen);
      this.visionCell = '';
      this.guideKey = '';
      this.enemies = this.map.actors
        .filter(a => a.type !== 'npc' && !ws.dead.includes(a.id))
        .map(a => this.makeEnemy(a));
      this.npcs = this.map.actors.filter(a => a.type === 'npc').map(a => ({ ...a }));
      this.objects = this.map.objects.map(a => ({
        ...a,
        hp: 30,
        broken: ws.broken.includes(a.id),
        opened: ws.opened.includes(a.id)
      }));
      const prior = this.map.objects.find(o => o.type === 'corven');
      if (
        prior &&
        this.flags.corvenStarted &&
        !this.flags.corvenDefeated &&
        !this.enemies.some(e => e.type === 'corven')
      )
        this.enemies.push(
          this.makeEnemy({ id: 'boss-corven', type: 'corven', x: prior.x, y: prior.y, boss: true })
        );
      this.fx = [];
      this.hazards = [];
      this.zones = [];
      this.decoys = [];
      this.path = [];
      this.navigation = null;
      this.exitDelay = 1.4;
      this.player.guard = false;
      this.player.healCast = 0;
      this.player.attack = 0;
      this.player.attackImpact = true;
      this.player.meleeKind = 'fast';
      this.player.meleeCooldowns = Object.fromEntries(
        Object.entries(C.MELEE_ATTACKS).map(([kind, a]) => [
          kind,
          clamp(Number(this.player.meleeCooldowns?.[kind]) || 0, 0, Math.max(a.cooldown, 2))
        ])
      );
      this.player.x = this.map.spawn.x;
      this.player.y = this.map.spawn.y;
      if (from && from !== id) {
        const exit = this.map.objects.find(o => o.to === from);
        if (exit) {
          const near = [
            { x: exit.x + 1.2, y: exit.y + 0.6 },
            { x: exit.x - 1.2, y: exit.y - 0.6 },
            { x: exit.x + 0.6, y: exit.y - 1.2 }
          ].find(o => C.walkable(this.map, o.x, o.y));
          if (near) {
            this.player.x = near.x;
            this.player.y = near.y;
          }
        }
      }
      if (id === 'sanctum') {
        this.player.ward = this.flags.support === 'ward' ? 45 : 0;
        this.player.wardTime = 60;
        this.player.reserveFaith = this.flags.support === 'supplies' ? 40 : 0;
        if (this.flags.support === 'binder')
          for (const o of this.objects) if (o.type === 'seal') o.hp = 12;
        if (this.flags.support === 'guardian') {
          const boss = this.enemies.find(e => e.type === 'saint');
          if (boss) boss.hp = Math.max(1, boss.hp - 100);
        }
      }
      this.lastCombat = this.lastThreat = this.time - 8;
      this.player.hurt = 0.8;
      if (id === 'village') {
        this.player.hp = this.maxHP();
        this.player.faith = this.maxFaith();
      }
      this.resetMotion();
      this.emit('area', { id, name: this.map.name });
      if (notify) this.emit('save');
      return true;
    }
    makeEnemy(a) {
      const boss = C.bosses[a.type],
        base =
          { shambler: 35, guard: 60, listener: 40, sealer: 45, fire: 44, watcher: 46, rat: 22 }[
            a.type
          ] || 50;
      // Foes grow with the map's danger; bosses keep their own numbers (C.bosses)
      // times the boss shares. Tuning: C.FOE_SCALING (docs/v22-balance.md).
      const F = C.FOE_SCALING,
        above = Math.max(0, (this.map?.danger || 1) - 1),
        scale = 1 + above * F.vitality,
        hp = Math.round(
          a.boss ? a.hp || (boss?.hp || base) * F.bossVitality : (a.hp || boss?.hp || base) * scale
        );
      return {
        ...a,
        hp,
        maxHP: hp,
        damage: Math.round(
          a.boss
            ? a.damage || (boss?.damage || 9) * F.bossDamage
            : (a.damage || boss?.damage || { rat: 7, guard: 12, listener: 10, sealer: 8 }[a.type] || 9) *
                F.damageBase *
                (1 + above * F.damage)
        ),
        speed:
          a.type === 'rat'
            ? 2.3
            : a.type === 'guard'
              ? 1.5
              : a.type === 'shambler'
                ? 1.25
                : a.boss
                  ? 1.55
                  : 1.7,
        cd: 0.7,
        state: 'idle',
        wind: 0,
        hit: 0,
        root: 0,
        slow: 0,
        mark: 0,
        seed: 0,
        confuse: 0,
        path: [],
        pathCD: 0,
        face: 0,
        phase: 1,
        active: false,
        homeX: a.x,
        homeY: a.y,
        attackCount: 0,
        stagger: 0,
        rally: 0,
        recover: 0
      };
    }
    load(s) {
      if (!C.validateSave(s)) return false;
      s = C.migrateWorldSave ? C.migrateWorldSave(s) : s;
      this.flags = { ...s.flags, gateSaved: true, peacefulArrival: true };
      if (this.flags.maraIntro) this.flags.cryptOpen = true;
      Object.assign(this.player, s.player);
      this.player.pendingRespawn = s.player.pendingRespawn === true;
      for (const kind of ['mace', 'mend'])
        if (
          !C.TALENTS[kind][this.player[kind + 'Style']] ||
          this.player.level < C.TALENTS[kind][this.player[kind + 'Style']].level
        )
          this.player[kind + 'Style'] = 'balanced';
      this.inventory = s.inventory.filter(id => C.ITEMS[id]);
      this.world = s.world;
      this.log = s.log;
      this.notes = s.notes || [];
      this.stats = { ...this.stats, ...s.stats };
      this.settings = { ...this.settings, ...s.settings, keys: C.mergeKeys(s.settings?.keys) };
      C.normalizeVestrySettings?.(this.settings);
      const xy = { x: this.player.x, y: this.player.y };
      this.loadArea(C.MAPS[s.area] ? s.area : 'village', false);
      if (C.walkable(this.map, xy.x, xy.y)) {
        this.player.x = xy.x;
        this.player.y = xy.y;
      }
      this.player.hp = clamp(s.player.hp, 1, this.maxHP());
      this.player.faith = clamp(s.player.faith, 0, this.maxFaith());
      this.resetMotion();
      return true;
    }
    setLoadout(domain, secondary, calling) {
      if (
        !this.player.unlocked.includes(domain) ||
        (secondary && !this.player.unlocked.includes(secondary)) ||
        domain === secondary ||
        !C.CALLINGS[calling]
      )
        return false;
      this.player.domain = domain;
      this.player.secondary = secondary;
      this.player.calling = calling;
      this.emit('changed');
      this.emit('save');
      return true;
    }
    gainXP(n) {
      this.player.xp += n;
      while (this.player.xp >= this.player.level * 65 && this.player.level < 25) {
        this.player.xp -= this.player.level * 65;
        this.player.level++;
        this.player.points++;
        this.player.hp = this.maxHP();
        this.player.faith = this.maxFaith();
        this.toast(
          'A stronger faith',
          'Level ' + this.player.level + ' · a development point is ready.'
        );
        this.sound('level');
      }
      this.emit('changed');
    }
    acquire(id) {
      if (!C.ITEMS[id] || this.inventory.includes(id)) return;
      this.inventory.push(id);
      this.toast('New equipment', C.ITEMS[id].name + ' · open Character to equip.');
      this.sound('loot');
    }
    equip(id) {
      if (!this.inventory.includes(id)) return false;
      const it = C.ITEMS[id];
      this.player.equipment[it.slot] = id;
      this.player.hp = Math.min(this.player.hp, this.maxHP());
      this.player.faith = Math.min(this.player.faith, this.maxFaith());
      this.emit('changed');
      this.emit('save');
      return true;
    }
    spendPoint(kind) {
      if (!this.player.points || !['health', 'power', 'faith'].includes(kind)) return false;
      this.player.points--;
      this.player[kind + 'Points']++;
      this.player.hp = this.maxHP();
      this.player.faith = this.maxFaith();
      this.emit('changed');
      this.emit('save');
      return true;
    }
    move(dx, dy, dt) {
      this.clearAttackTarget();
      let p = this.player;
      if (p.healCast) {
        p.healCast = 0;
        this.sound('cancel');
      }
      this.path = [];
      this.navigation = null;
      let l = Math.hypot(dx, dy) || 1;
      let x = dx / l,
        y = dy / l;
      this.stepEntity(p, x * dt * 3.1, y * dt * 3.1);
      p.face = Math.atan2(y, x);
    }
    stepEntity(e, dx, dy) {
      const ox = e.x,
        oy = e.y,
        n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.15));
      for (let i = 0; i < n; i++) {
        if (C.canStand(this.map, e.x + dx / n, e.y)) e.x += dx / n;
        if (C.canStand(this.map, e.x, e.y + dy / n)) e.y += dy / n;
      }
      const moved = Math.hypot(e.x - ox, e.y - oy);
      e.step = (e.step || 0) + moved;
      e.moving = moved > 0.0001;
      return moved;
    }
    followPath(e, path, dt, speed) {
      let budget = dt * speed,
        steps = 0;
      while (path.length && budget > 0.00001 && steps++ < 32) {
        const t = path[0],
          dx = t.x - e.x,
          dy = t.y - e.y,
          d = Math.hypot(dx, dy);
        if (d < 0.002) {
          path.shift();
          continue;
        }
        const amount = Math.min(budget, d),
          moved = this.stepEntity(e, (dx / d) * amount, (dy / d) * amount);
        e.face = Math.atan2(dy, dx);
        budget -= amount;
        if (moved < amount * 0.4) break;
        if (amount >= d - 0.00001) path.shift();
      }
    }
    resetMotion() {
      for (const e of [this.player, ...(this.enemies || [])]) {
        e.prevX = e.x;
        e.prevY = e.y;
        e.moving = false;
      }
      this.cameraSnap = true;
    }

    los(a, b) {
      let d = dist(a, b),
        steps = Math.ceil(d * 4);
      for (let i = 1; i < steps; i++)
        if (!C.walkable(this.map, a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps))
          return false;
      return true;
    }
    moveTo(x, y) {
      this.clearAttackTarget();
      this.navigation = null;
      this.path = C.route(this.map, this.player, { x, y });
    }
    /**
     * Walks towards a point of the ground, as a click or a held button asks. A point
     * nobody can stand on (a wall, a pillar, the dark beyond the floor) leads to the
     * nearest open ground between it and the cleric; with none, the walk under way
     * goes on. Returns whether a walk was set.
     */
    walkToward(x, y) {
      const p = this.player,
        d = Math.hypot(x - p.x, y - p.y);
      for (let back = 0; back < d - 0.3; back += 0.5) {
        const t = 1 - back / d,
          to = { x: p.x + (x - p.x) * t, y: p.y + (y - p.y) * t };
        if (!C.canStand(this.map, to.x, to.y)) continue;
        const path = C.route(this.map, p, to);
        if (!path.length) continue;
        this.clearAttackTarget();
        this.navigation = null;
        this.path = path;
        return true;
      }
      return false;
    }
    approach(o) {
      if (!o) return false;
      this.clearAttackTarget();
      const points = [
        { x: o.x, y: o.y },
        { x: Math.floor(o.x) + 0.5, y: Math.floor(o.y) + 1.5 },
        { x: Math.floor(o.x) + 1.5, y: Math.floor(o.y) + 0.5 },
        { x: Math.floor(o.x) - 0.5, y: Math.floor(o.y) + 0.5 }
      ];
      let best = null;
      for (const p of points) {
        if (!C.walkable(this.map, p.x, p.y)) continue;
        const path = C.route(this.map, this.player, p);
        if (path.length && (!best || path.length < best.length)) best = path;
      }
      if (!best && dist(o, this.player) > 2.2) {
        this.toast('No clear route', 'Move around the obstruction and try again.', true);
        return false;
      }
      this.path = best || [];
      this.navigation = { id: o.id, area: this.area };
      return true;
    }
    objective() {
      const f = this.flags,
        find = id => this.npcs.find(o => o.npc === id) || this.objects.find(o => o.id === id);
      if (this.area === 'village') {
        if (!f.gateSaved) return this.enemies.find(e => e.hp > 0 && /^gate[123]$/.test(e.id));
        if (!f.maraIntro) return find('mara');
        if (!f.graveDefeated) return find('crypt-door');
        if (!f.chapelRestored) return find('mara');
        if (!f.confession) return find('tomas');
        if (!f.forestDone) return f.forestOpen ? find('forest-door') : find('rowan');
        if (!f.millDone) return f.millOpen ? find('mill-door') : find('nella');
        if (!f.pactInterpreted) return find('mara');
        if (!f.deviceDesigned) return find('hester');
        if (!f.archiveOpen) return find('tomas');
        if (!f.corvenDefeated) return find('monastery-door');
        if (!f.prepared) return find('hester');
        if (!f.saintDefeated) return find('mara');
        return find('mara');
      }
      if (this.area === 'crypt' && !f.borrowed && !f.graveDefeated) return find('borrowed-altar');
      const archive = this.objects.find(o => o.type === 'archive'),
        prior = this.objects.find(o => o.type === 'corven');
      if (archive && !f.archiveRead) return archive;
      if (prior && !f.corvenDefeated)
        return this.enemies.find(e => e.type === 'corven' && e.hp > 0) || prior;
      const boss = this.enemies.find(e => e.boss && e.hp > 0);
      if (boss) return boss;
      if (this.area === 'cellar' && !f.flourFound) return find('flour-ledger');
      return find('return');
    }
    navigateObjective() {
      const target = this.objective();
      if (!target) return false;
      if (this.enemies.includes(target)) {
        this.moveTo(target.x, target.y);
        this.toast(
          'Follow the gold trail',
          target.boss ? C.bosses[target.type].name : 'Approach the marked enemy, then strike.'
        );
        return true;
      }
      return this.approach(target);
    }
    prepareFinal(support) {
      if (!this.flags.corvenDefeated || this.flags.prepared) return false;
      const available = ['ward'];
      if (this.flags.brotherSaved) available.push('binder');
      if (this.flags.gravesRestored) available.push('guardian');
      if (this.flags.flourResolved) available.push('supplies');
      if (!available.includes(support)) return false;
      this.flag('support', support);
      this.flag('prepared');
      this.reward('The village is ready', 'Tell Mara you are ready for the final descent.', 30);
      return true;
    }
    guard(down) {
      if (down && this.player.attack > 0) return false;
      if (down && !this.player.guard) {
        this.player.guardStart = this.time;
        this.sound('guard');
      }
      this.player.guard = down;
    }
    target(range = 5) {
      const p = this.player;
      if (this.attackTargetMode) {
        const e = this.enemies.find(e => e.id === this.attackTargetId && e.hp > 0);
        return e && dist(e, p) <= range && this.los(p, e) ? e : null;
      }
      return this.enemies
        .filter(e => e.hp > 0 && dist(e, p) <= range && this.los(p, e))
        .sort((a, b) => dist(a, this.aim || p) - dist(b, this.aim || p))[0];
    }
    meleeState(kind) {
      const a = C.MELEE_ATTACKS[kind];
      if (!a) return null;
      const p = this.player,
        speed = Math.max(0.24, this.weapon().speed * (1 - clamp(this.itemStat('haste'), 0, 0.3))),
        duration =
          kind === 'fast' ? Math.min(0.58, speed * a.tempo) : clamp(speed * a.tempo, 0.32, 1.3),
        cooldown = Math.max(a.cooldown, speed);
      return {
        ...a,
        duration,
        cooldown,
        remaining: Math.max(p.attack || 0, p.attackCD || 0, p.meleeCooldowns?.[kind] || 0),
        reach: this.weapon().range + 0.22 + a.reach
      };
    }
    attack(kind = 'fast') {
      const p = this.player,
        a = this.meleeState(kind);
      if (
        !a ||
        this.paused ||
        p.hp <= 0 ||
        p.attack > 0 ||
        p.attackCD > 0 ||
        p.healCast ||
        p.guard ||
        (p.meleeCooldowns?.[kind] || 0) > 0 ||
        (kind === 'fast' && this.attackTargetMode && !this.attackTargetId)
      )
        return false;
      const target = this.target(a.reach),
        seal =
          !this.attackTargetMode &&
          this.objects.find(
            o => o.type === 'seal' && !o.broken && dist(o, p) < 1.8 && this.los(p, o)
          ),
        aim = target || seal || this.aim;
      if (kind === 'fast' && (this.path.length || this.attackTargetMode) && !target && !seal)
        return false;
      if (aim) p.face = Math.atan2(aim.y - p.y, aim.x - p.x);
      if (kind !== 'fast') {
        this.clearAttackTarget();
        this.path = [];
        this.navigation = null;
      }
      p.meleeKind = kind;
      p.meleeCooldowns ||= {};
      p.meleeCooldowns[kind] = kind === 'fast' ? 0 : a.cooldown;
      p.attackFace = p.face;
      p.attackTarget = target?.id || null;
      p.attackTotal = a.duration;
      p.attack = p.attackTotal;
      p.attackImpact = false;
      p.attackCD = Math.max(a.duration, kind === 'fast' ? a.cooldown : a.duration + 0.08);
      p.moving = false;
      return true;
    }
    maceImpact() {
      const p = this.player;
      if (p.hp <= 0) return;
      p.face = p.attackFace;
      const kind = p.meleeKind || 'fast',
        action = C.MELEE_ATTACKS[kind] || C.MELEE_ATTACKS.fast,
        primary = this.enemies.find(e => e.id === p.attackTarget && e.hp > 0);
      if (this.attackTargetMode && p.attackTarget && !primary) return;
      const o =
        !this.attackTargetMode &&
        this.objects
          .filter(o => o.type === 'seal' && !o.broken && dist(o, p) < 1.8 && this.los(p, o))
          .sort((a, b) => dist(a, this.aim || p) - dist(b, this.aim || p))[0];
      // v0.24: every mace technique has its own layered sound (C.ABILITY_SOUNDS).
      this.sound('melee_' + kind);
      const group = kind === 'sweep' || kind === 'whirlwind';
      if (group)
        for (const seal of this.objects)
          if (
            seal.type === 'seal' &&
            !seal.broken &&
            dist(seal, p) <= this.weapon().range + 0.22 + action.reach &&
            this.los(p, seal)
          ) {
            const a = Math.atan2(seal.y - p.y, seal.x - p.x) - p.attackFace;
            if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= action.arc)
              this.damageSeal(seal, (18 + (p.maceStyle === 'stagger' ? 12 : 0)) * action.damage);
          }
      if (!group && o && (!primary || dist(o, p) < dist(primary, p)))
        this.damageSeal(o, (18 + (p.maceStyle === 'stagger' ? 12 : 0)) * action.damage);
      else {
        let hits = 0;
        const struck = [],
          style = p.maceStyle,
          grave = this.weapon().special === 'gravebreak',
          sweep = this.mastery?.('wide_arc'),
          focused = kind === 'power' || kind === 'stun',
          arc = focused
            ? action.arc
            : Math.max(
                action.arc,
                style === 'cleave' ? 1.55 : grave ? 1.3 : 1.05,
                sweep ? 1.35 : 0
              ),
          limit = focused
            ? 1
            : Math.max(
                action.limit,
                style === 'cleave' ? 4 : grave ? 3 : style === 'stagger' ? 2 : 1,
                sweep ? 2 : 0
              );
        const targets = this.enemies
          .filter(
            e =>
              e.hp > 0 && dist(e, p) <= this.weapon().range + 0.22 + action.reach && this.los(p, e)
          )
          .sort((a, b) => (a === primary ? -1 : b === primary ? 1 : dist(a, p) - dist(b, p)));
        const empowered = p.empowered > 0;
        if (empowered) p.empowered = 0;
        for (const e of targets) {
          let ang = Math.atan2(e.y - p.y, e.x - p.x) - p.face;
          ang = Math.atan2(Math.sin(ang), Math.cos(ang));
          if (Math.abs(ang) > arc || hits >= limit) continue;
          const wasCasting = e.state === 'windup';
          let n =
            this.damage() *
            action.damage *
            (style === 'cleave' ? 0.85 : style === 'stagger' ? 1.12 : 1) *
            (empowered ? 1.7 : 1);
          if (kind === 'power') e.exposed = Math.max(e.exposed || 0, 2);
          if (sweep && hits > 0 && kind === 'fast' && style === 'balanced' && !grave) n *= 0.75;
          this.hurtEnemy(e, n, 'mace');
          hits++;
          struck.push(e);
          if (kind === 'stun' && e.hp > 0) {
            const duration = e.boss ? 0.3 : 1.25;
            this.interruptEnemy(e, duration);
            e.stagger = Math.max(e.stagger || 0, duration);
            this.float(e, e.boss ? 'STAGGERED' : 'STUNNED', action.color);
          }
          if (this.has('light')) e.mark = 4;
          if (this.has('nature')) {
            e.slow = this.weapon().special === 'rootreach' ? 4.2 : 2.5;
            e.seed = 6;
          }
          if (this.has('shadow')) e.confuse = 2;
          if (
            (this.has('blood') || this.weapon().special === 'siphon') &&
            !this.suppressed() &&
            !this.bloodless(e)
          )
            p.hp = Math.min(
              this.maxHP(),
              p.hp +
                (this.weapon().special === 'siphon' ||
                this.weapon().baseId === 'red_mace' ||
                p.equipment.weapon === 'red_mace'
                  ? 4
                  : 2)
            );
          if (style === 'stagger' || grave || this.itemStat('stagger') > 0) {
            e.stagger = Math.max(e.stagger || 0, e.boss ? 0.16 : 0.28 + this.itemStat('stagger'));
            e.exposed = Math.max(e.exposed || 0, 1.4);
            if (wasCasting && !e.boss && p.calling !== 'templar' && kind !== 'stun')
              this.interruptEnemy(e, 0.5);
          }
          if (p.calling === 'templar' && wasCasting) {
            if (kind !== 'stun') this.interruptEnemy(e, 1.1);
            p.faith = Math.min(this.maxFaith(), p.faith + 10);
            if (p.relic === 'break') p.empowered = 3;
            this.float(e, 'BROKEN', '#e4d09e');
          }
        }
        if (hits) {
          this.onMaceHits?.(struck);
          p.faith = Math.min(
            this.maxFaith(),
            p.faith + (style === 'ritual' ? 10 : 6) + this.itemStat('faithOnHit')
          );
          if (style === 'ritual') {
            p.skill1CD = Math.max(0, p.skill1CD - 0.35);
            p.skill2CD = Math.max(0, p.skill2CD - 0.35);
          }
          this.sound(
            this.impactSound?.(primary) ||
              (primary?.type === 'guard'
                ? 'impact_metal'
                : primary && this.bloodless(primary)
                  ? 'impact_bone'
                  : 'impact_flesh'),
            primary?.x ?? p.x,
            primary?.y ?? p.y
          );
          this.hitShake = style === 'stagger' ? 0.065 : 0.025;
        }
        for (const z of this.zones)
          if (z.kind === 'enemySeal' && dist(z, p) < 1.6) {
            z.life = 0;
            this.sound('sealbreak');
            this.toast('Blood seal broken', 'Your borrowed power is free again.');
          }
      }
      const life = kind === 'whirlwind' ? 0.52 : kind === 'power' ? 0.38 : 0.26;
      this.fx.push({
        type: 'swing',
        move: kind,
        x: p.x,
        y: p.y,
        face: p.attackFace,
        life,
        total: life,
        color: action.color,
        domain: p.domain,
        heavy: kind === 'power' || p.maceStyle === 'stagger',
        r: this.weapon().range + 0.22 + action.reach,
        arc:
          kind === 'fast'
            ? Math.max(
                action.arc,
                p.maceStyle === 'cleave' ? 1.55 : this.weapon().special === 'gravebreak' ? 1.3 : 0,
                this.mastery?.('wide_arc') ? 1.35 : 0
              )
            : action.arc
      });
      this.emit('changed');
    }
    bloodless(e) {
      return ['guard', 'warden', 'saint', 'drowned', 'quarry', 'shambler'].includes(e.type);
    }
    rootEnemy(e, time) {
      if (e.boss) e.slow = Math.max(e.slow, time);
      else e.root = Math.max(e.root, time);
    }
    interruptEnemy(e, recovery = 1) {
      if (e.state === 'windup')
        this.fx.push({
          type: 'interrupt',
          x: e.x,
          y: e.y,
          z: e.boss ? 94 : 66,
          life: 0.55,
          total: 0.55,
          color: '#e7d2a2'
        });
      e.state = 'recover';
      e.wind = 0;
      e.recover = recovery;
      e.cd = recovery;
      this.cancelCast(e);
    }
    heal() {
      const p = this.player,
        cost = p.mendStyle === 'quick' ? 22 : 30;
      if (this.paused || p.healCD > 0 || p.healCast || p.attack > 0) return false;
      if (p.faith < cost) {
        this.toast('Not enough devotion', 'Strike, perfectly guard, or rest outside combat.', true);
        return false;
      }
      this.clearAttackTarget();
      p.healCast = p.mendStyle === 'quick' ? 0.38 : p.mendStyle === 'ward' ? 0.9 : 0.7;
      p.healCastTotal = p.healCast;
      p.guard = false;
      this.path = [];
      this.sound('healstart');
      return true;
    }
    finishHeal() {
      const p = this.player,
        cost = p.mendStyle === 'quick' ? 22 : 30;
      if (p.hp <= 0 || p.pendingRespawn || p.faith < cost) return;
      p.faith -= cost;
      p.healCD = p.mendStyle === 'quick' ? 3 : 4;
      let h = Math.round(
          (27 + p.level * 2 + this.itemStat('mendBonus')) * (1 + this.backgroundBonus('mend')) * (p.mendStyle === 'quick' ? 0.72 : 1)
        ),
        over = Math.max(0, p.hp + h - this.maxHP());
      p.hp = Math.min(this.maxHP(), p.hp + h);
      // A Mend holds back the out-of-combat recovery (lastCombat) but is not a threat:
      // the music follows lastThreat (review A-01).
      this.lastCombat = this.time;
      if (this.has('light') || p.calling === 'paladin' || p.mendStyle === 'ward')
        p.ward = Math.max(p.ward, (p.mendStyle === 'ward' ? 20 : 8) + over * 0.5);
      if (this.has('nature'))
        this.zones.push({ kind: 'grove', x: p.x, y: p.y, r: 1.5, life: 3, tick: 0 });
      if (this.has('shadow')) this.decoys.push({ x: p.x + 0.5, y: p.y - 0.5, life: 3 });
      if (this.combo() === C.COMBOS['blood+light']) {
        p.ward += p.bloodWard;
        p.bloodWard = 0;
      }
      if (p.mendStyle === 'purify') {
        p.root = 0;
        for (const z of this.zones) if (z.enemy && dist(z, p) < 3) z.life = 0;
      }
      p.wardTime = 8;
      this.float(p, '+' + h, '#afc990');
      this.sound('heal');
      this.fx.push({
        type: 'mend',
        x: p.x,
        y: p.y,
        color: '#d7dcad',
        domain: p.domain,
        life: 0.95,
        total: 0.95,
        r: 2
      });
      this.emit('changed');
    }
    skill(which) {
      const p = this.player,
        key = 'skill' + which + 'CD';
      if (![1, 2].includes(which) || this.paused || p[key] > 0 || p.healCast || p.attack > 0)
        return false;
      if (!this.flags.altar) {
        this.toast('The gods are silent', 'Speak to Mara, then awaken the chapel shrine.', true);
        return false;
      }
      const borrowed = which === 2 && !!p.secondary,
        active = which === 1 || borrowed,
        d = this.skillDomain(which),
        cost = this.ritualCost ? this.ritualCost(which) : which === 1 ? 20 : 25;
      if (p.faith < cost) {
        this.toast(
          'Not enough devotion',
          'Your mace, guard and quiet moments restore devotion.',
          true
        );
        return false;
      }
      p.faith -= cost;
      p.guard = false;
      p[key] = which === 1 ? 4.2 : borrowed ? 5.5 : 9;
      const combo = this.combo(),
        marked = this.enemies.filter(t => t.hp > 0 && t.mark > 0),
        e = this.target(6),
        center = e
          ? { x: e.x, y: e.y }
          : { x: p.x + Math.cos(p.face) * 2, y: p.y + Math.sin(p.face) * 2 },
        power = this.itemStat('spellPower');
      if (active) {
        if (d === 'nature') {
          for (const t of this.enemies)
            if (t.hp > 0 && dist(t, center) < 2.3 && this.los(p, t)) {
              this.rootEnemy(t, 3);
              this.hurtEnemy(t, 13 + p.level * 2 + power, 'nature');
            }
          this.fx.push({
            type: 'roots',
            spell: 'nature',
            ...center,
            r: 2.3,
            life: 1,
            total: 1,
            color: '#9eb97b'
          });
        } else if (d === 'shadow') {
          this.decoys.push({ ...center, life: 5 });
          for (const t of this.enemies)
            if (t.hp > 0 && dist(t, center) < 2.5 && this.los(p, t)) {
              t.confuse = 4;
              this.hurtEnemy(t, 14 + p.level * 2 + power, 'shadow');
            }
          this.fx.push({
            type: 'ring',
            spell: 'shadow',
            ...center,
            r: 2.5,
            life: 0.9,
            total: 0.9,
            color: '#ad9bcc'
          });
        } else if (d === 'blood') {
          if (e) {
            this.hurtEnemy(e, 25 + p.level * 3 + power, 'blood');
            if (!this.suppressed() && !this.bloodless(e)) {
              p.hp = Math.min(this.maxHP(), p.hp + 10);
              this.float(p, '+10', '#c39080');
            }
            this.fx.push({
              type: 'beam',
              spell: 'blood',
              x: p.x,
              y: p.y,
              tx: e.x,
              ty: e.y,
              r: 1.5,
              life: 0.7,
              total: 0.7,
              color: '#dc655a'
            });
          }
        } else {
          for (const t of this.enemies)
            if (t.hp > 0 && dist(t, center) < 2.1 && this.los(p, t)) {
              const marked = t.mark > 0;
              this.hurtEnemy(t, 21 + p.level * 3 + power + (marked ? 12 : 0), 'light');
              if (marked && this.has('nature')) this.rootEnemy(t, 3);
              t.mark = 0;
              if (t.state === 'windup') {
                this.interruptEnemy(t, 1.1);
                if (p.relic === 'break') p.empowered = 3;
                this.float(t, 'INTERRUPTED', '#d6c28c');
              }
            }
          this.fx.push({
            type: 'beam',
            spell: 'light',
            x: p.x,
            y: p.y,
            tx: center.x,
            ty: center.y,
            r: 2.1,
            life: 0.8,
            total: 0.8,
            color: '#e4d69e'
          });
        }
      } else {
        this.zones = this.zones.filter(z => z.enemy || z.kind === 'grove');
        this.zones.push({
          kind: { light: 'sanctuary', blood: 'bloodrite', nature: 'wild', shadow: 'shadow' }[d],
          domain: d,
          x: p.x,
          y: p.y,
          r: 2.8,
          life: 7,
          tick: 0
        });
      }
      if (combo === C.COMBOS['light+shadow']) {
        this.decoys.push({ ...center, life: 4 });
        for (const t of marked)
          if (t.hp > 0 && dist(t, center) < 2.5 && this.los(p, t))
            this.hurtEnemy(t, 8 + p.level, 'shadow');
      }
      if (combo === C.COMBOS['blood+shadow']) this.decoys.push({ ...center, life: 5, blood: true });
      if (combo === C.COMBOS['nature+shadow']) {
        this.decoys.push({ ...center, life: 4 });
        this.zones.push({ kind: 'wild', domain: 'nature', ...center, r: 2.2, life: 4, tick: 0 });
      }
      if (combo === C.COMBOS['blood+nature'])
        for (const t of this.enemies)
          if (t.hp > 0 && dist(t, center) < 3 && t.seed && this.los(p, t)) {
            this.hurtEnemy(t, 22 + p.level * 2, 'nature');
            this.rootEnemy(t, 3);
            t.seed = 0;
          }
      for (const o of this.objects)
        if (o.type === 'seal' && !o.broken && dist(o, active ? center : p) < 2.8)
          this.damageSeal(o, 20);
      this.fx.push({
        type: 'cast',
        x: p.x,
        y: p.y,
        domain: d,
        face: p.face,
        life: 0.45,
        total: 0.45,
        r: active ? 1 : 2.8
      });
      this.onRitualCast?.(which, active ? center : { x: p.x, y: p.y }, d);
      // The first prayer strikes (the god's own sound); the second consecrates ground.
      this.sound(active ? d : 'rite_' + d);
      this.emit('changed');
      return true;
    }

    suppressed() {
      return this.zones.some(
        z => z.kind === 'enemySeal' && z.life > 0 && dist(z, this.player) < z.r
      );
    }
    cancelCast(e) {
      this.hazards = this.hazards.filter(h => h.source !== e || h.left <= 0);
    }
    hurtEnemy(e, n, type) {
      if (e.hp <= 0) return;
      const p = this.player;
      if (type !== 'mace' && !p.secondary) n *= 1.2;
      let seals = e.boss ? this.objects.filter(o => o.boss === e.type && !o.broken).length : 0;
      if (seals)
        n *=
          type === 'mace' && this.weapon().special === 'oathbreaker'
            ? 0.95
            : e.type === 'saint'
              ? 0.55
              : 0.8;
      if (e.rally > 0) n *= 0.85;
      if (e.type === 'guard' && e.state !== 'windup' && e.state !== 'recover' && !e.exposed) {
        const a = Math.atan2(p.y - e.y, p.x - e.x) - (e.face || 0),
          front = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.05;
        if (front)
          n *=
            type === 'mace' &&
            (p.maceStyle === 'stagger' || this.weapon().special === 'oathbreaker')
              ? 0.9
              : 0.48;
      }
      n = Math.max(1, Math.round(n));
      e.hp -= n;
      e.hit = 0.16;
      e.active = true;
      this.lastCombat = this.lastThreat = this.time;
      this.float(e, '' + n, type === 'mace' ? '#e5d8b8' : C.DOMAINS[p.domain].color);
      this.fx.push({
        type: 'hit',
        kind: type,
        material: ['guard', 'warden', 'quarry', 'drowned'].includes(e.behavior || e.type)
          ? 'metal'
          : this.bloodless(e)
            ? 'bone'
            : 'flesh',
        x: e.x,
        y: e.y,
        face: Math.atan2(e.y - p.y, e.x - p.x),
        life: 0.36,
        total: 0.36,
        z: e.boss ? 70 : 46,
        color: '#b45242'
      });
      if (e.hp <= 0) this.kill(e);
    }
    kill(e) {
      if (e.hp <= 0 && this.worldState().dead.includes(e.id)) return;
      e.deathAt = this.time;
      e.hp = 0;
      this.cancelCast(e);
      this.worldState().dead.push(e.id);
      this.stats.kills++;
      this.gainXP(C.bosses[e.type]?.xp || 8);
      this.sound(this.deathSound?.(e) || (e.boss ? 'bossdeath' : 'death'), e.x, e.y);
      this.killImpact?.(e);
      const life = C.deathFeel?.(e).life ?? 1.2;
      this.fx.push({
        type: 'death',
        boss: !!e.boss,
        elite: !!e.elite,
        material: this.bloodless(e) ? 'bone' : 'flesh',
        x: e.x,
        y: e.y,
        life,
        total: life,
        color: e.boss ? '#ddbd7a' : '#934b39'
      });
      if (
        this.area === 'village' &&
        !this.flags.gateSaved &&
        this.enemies.filter(e => /^gate[123]$/.test(e.id)).every(e => e.hp <= 0)
      ) {
        this.flag('gateSaved');
        this.reward('The gate holds', 'Mara is waiting beside the chapel.');
      }
      if (e.type === 'warden') {
        this.flag('graveDefeated');
        this.acquire('grave_maul');
        this.addNote(
          'The crypt evidence',
          'Recovered: the chapel seal, an engraved bell fragment, a root sample and a mill-stamped pipe fitting. Return the seal to Mara before asking Tomas about the bell.'
        );
        this.reward(
          'The keeper falls',
          'The chapel seal and bell fragment are yours. Return to Mara.',
          40
        );
      }
      if (e.type === 'matron') {
        this.flag('forestDone');
        this.unlock('nature');
        this.acquire('root_mace');
        this.addNote(
          'The ritual leaf',
          'The forest remembers an older covenant: protection given with consent. The third clause has been changed.'
        );
        this.reward('The forest breathes', 'Ritual leaf recovered. The forest road is open.', 40);
      }
      if (e.type === 'miller') {
        this.flag('millDone');
        this.acquire('red_mace');
        this.addNote(
          'The covenant copy',
          'The mill carries the prior’s copy: the villagers’ will is to become the saint’s. Compare this text with the forest ritual leaf.'
        );
        this.reward(
          'The mill is still',
          'Covenant copy recovered. Bring both documents to Mara.',
          40
        );
      }
      if (e.type === 'corven') {
        this.flag('corvenDefeated');
        this.flag('parts');
        this.acquire('saint_mace');
        this.reward('The prior is defeated', 'Bellbinder parts recovered from his workshop.', 40);
        this.emit('dialog', { id: 'corven-fate' });
      }
      if (e.type === 'saint') {
        this.flag('saintDefeated');
        this.acquire('covenant_amulet');
        if (!this.storyVictory?.()) {
          this.reward(
            'The last toll',
            'The stolen wills are free. Bellhollow has a dawn again.',
            100
          );
          this.emit('ending');
        }
      }
      this.emit('save');
    }
    damageSeal(o, n) {
      if (o.broken) return;
      o.hp -= n;
      this.sound('stone');
      this.float(o, 'CRACK', '#d2b57a');
      if (o.hp <= 0) {
        o.broken = true;
        this.worldState().broken.push(o.id);
        this.stats.seals++;
        this.sound('sealbreak');
        this.player.faith = Math.min(this.maxFaith(), this.player.faith + 15);
        this.fx.push({
          type: 'ring',
          x: o.x,
          y: o.y,
          r: 2,
          life: 0.8,
          total: 0.8,
          color: '#d8b879'
        });
        this.toast('Binding broken', 'The creature’s protection weakens.');
        this.emit('save');
      }
    }
    float(e, text, color) {
      this.floats.push({ x: e.x, y: e.y, text, color, life: 1, total: 1 });
    }
    takeDamage(n, source, interrupt = false) {
      const p = this.player;
      if (p.hurt > 0 || p.hp <= 0) return;
      this.lastCombat = this.lastThreat = this.time;
      if (p.guard) {
        if (this.time - p.guardStart < 0.3) {
          this.stats.parries++;
          p.faith = Math.min(this.maxFaith(), p.faith + 12);
          p.empowered = 3;
          if (this.combo() === C.COMBOS['blood+light']) p.bloodWard = Math.min(24, p.bloodWard + 8);
          if (p.relic === 'guard' || p.equipment.offhand === 'drowned_shield') {
            p.ward = Math.max(p.ward, p.equipment.offhand === 'drowned_shield' ? 9 : 4);
            p.wardTime = 8;
          }
          this.float(p, 'PERFECT GUARD', '#e4cc8b');
          this.sound('parry');
          this.fx.push({
            type: 'guard',
            perfect: true,
            x: p.x,
            y: p.y,
            face: source ? Math.atan2(source.y - p.y, source.x - p.x) : p.face,
            life: 0.6,
            total: 0.6,
            color: '#f1d696'
          });
          p.hurt = 0.2;
          return;
        }
        n *= Math.max(0.22, 0.45 - this.itemStat('guardBonus'));
        this.sound('guardhit');
        this.fx.push({
          type: 'guard',
          x: p.x,
          y: p.y,
          face: source ? Math.atan2(source.y - p.y, source.x - p.x) : p.face,
          life: 0.35,
          total: 0.35,
          color: '#c9b78a'
        });
      }
      n = Math.max(1, n - Math.min(this.armor(), n * 0.7));
      if (source?.confuse > 0) n *= 0.65;
      if (this.zones.some(z => z.kind === 'sanctuary' && dist(z, p) < z.r)) n *= 0.7;
      if (p.ward > 0) {
        let b = Math.min(n, p.ward);
        p.ward -= b;
        n -= b;
      }
      if (n > 0) {
        if (!this.attackTargetMode) this.path = [];
        this.navigation = null;
      }
      if (n > 0)
        this.fx.push({
          type: 'hurt',
          x: p.x,
          y: p.y,
          z: 49,
          life: 0.4,
          total: 0.4,
          color: '#c95742'
        });
      else if (p.wardTime > 0)
        this.fx.push({
          type: 'guard',
          ward: true,
          x: p.x,
          y: p.y,
          life: 0.4,
          total: 0.4,
          color: '#dbc28c'
        });
      p.hp -= n;
      p.hurt = 0.34;
      this.hitShake = 0.14;
      this.sound('hurt');
      this.float(p, '−' + Math.ceil(n), '#e09c8a');
      if (interrupt && p.healCast) {
        p.healCast = 0;
        this.sound('cancel');
        // Make the lost cast visible: step back or guard before praying.
        // Offset sideways on screen so it does not cover the damage number.
        this.float({ x: p.x + 0.7, y: p.y - 0.7 }, 'MEND BROKEN', '#e2b98a');
      }
      if (p.hp <= 0 && !this.preventFatalDamage?.()) {
        p.hp = 0;
        p.pendingRespawn = true;
        this.leaveGravePurse?.();
        this.sound('playerdeath');
        this.emit('death');
      }
      this.emit('changed');
    }
    safe() {
      return C.safeAt ? C.safeAt(this.map, this.player.x, this.player.y) : this.area === 'village';
    }
    guidancePath(target = this.objective()) {
      if (!target) return [];
      const key =
        this.area +
        ':' +
        Math.floor(this.player.x) +
        ',' +
        Math.floor(this.player.y) +
        ':' +
        Math.floor(target.x) +
        ',' +
        Math.floor(target.y);
      if (key !== this.guideKey) {
        this.guideKey = key;
        this.guidePath = C.route(this.map, this.player, target);
      }
      return this.guidePath || [];
    }
    respawn() {
      this.player.pendingRespawn = false;
      const area = this.area,
        checkpoint = this.worldState().checkpoint;
      this.loadArea(area, false);
      if (checkpoint && C.walkable(this.map, checkpoint.x, checkpoint.y)) {
        this.player.x = checkpoint.x;
        this.player.y = checkpoint.y;
      }
      this.player.hp = this.maxHP();
      this.player.faith = this.maxFaith();
      this.resetMotion();
      this.toast(
        'Your vigil continues',
        'You return to the last candle. Knowledge and equipment are kept.'
      );
      this.emit('save');
    }
    unlock(d) {
      if (this.player.unlocked.includes(d)) return;
      this.player.unlocked.push(d);
      this.toast(
        'A new divine path',
        C.DOMAINS[d].god + ' offers ' + C.DOMAINS[d].name.toLowerCase() + '. Choose it at a shrine.'
      );
      this.sound('quest');
    }
    nearest() {
      const p = this.player;
      return [
        ...this.npcs,
        ...this.objects.filter(
          o =>
            !(o.type === 'seal' && o.broken) && !(o.type === 'corven' && this.flags.corvenDefeated)
        )
      ]
        .filter(o => dist(o, p) < 2.35)
        .sort((a, b) => dist(a, p) - dist(b, p))[0];
    }
    /**
     * Uses an object. Content modules add their own rules with
     * C.extendGame('interact', ...); those run first, newest first, and
     * baseInteract below handles whatever they pass on.
     * @param {object} [o] the object to use, by default the nearest one
     * @returns {boolean} whether the interaction happened
     */
    interact(o = this.nearest()) {
      return C.runGameHandlers(this, 'interact', this.baseInteract, [o]);
    }
    /** The core interaction rules for NPCs, exits, shrines, chests and story objects. */
    baseInteract(o = this.nearest()) {
      if (!o || this.paused) return false;
      if (dist(o, this.player) > 3) return false;
      if (o.type === 'npc') {
        this.emit('dialog', { id: o.npc });
        return true;
      }
      if (o.type === 'exit') {
        if (o.requires && !this.flags[o.requires]) {
          this.emit('locked', { object: o, message: o.locked });
          return false;
        }
        this.sound('door');
        return this.loadArea(o.to);
      }
      if (o.type === 'shrine') {
        if (!this.flags.maraIntro) {
          this.emit('text', {
            title: 'A silent altar',
            text: 'The candle burns, but the shrine gives no answer. Mara may know why your prayers still work.'
          });
          return true;
        }
        this.flag('altar');
        this.player.hp = this.maxHP();
        this.player.faith = this.maxFaith();
        this.emit('shrine');
        return true;
      }
      if (o.type === 'rest') {
        this.worldState().checkpoint = { x: o.x, y: o.y };
        this.player.hp = this.maxHP();
        this.player.faith = this.maxFaith();
        this.sound('heal');
        this.toast(
          'A moment of sanctuary',
          'Vitality and devotion restored. Your journey is saved.'
        );
        this.emit('save');
        this.emit('shrine', { rest: true });
        return true;
      }
      if (o.type === 'borrow') {
        if (!this.flags.borrowed) {
          this.flag('altar');
          this.flag('borrowed');
          this.player.secondary = this.player.domain === 'blood' ? 'light' : 'blood';
          this.reward(
            'A second voice',
            'A borrowed power joins your own. Try its combination.',
            20
          );
        }
        this.emit('shrine');
        return true;
      }
      if (o.type === 'seal') {
        this.aim = { x: o.x, y: o.y };
        return this.attack();
      }
      if (o.type === 'chest') {
        if (o.opened) {
          this.toast('An empty chest', 'You have already collected its contents.');
          return true;
        }
        o.opened = true;
        this.worldState().opened.push(o.id);
        this.player.gold += o.gold || 0;
        for (const id of o.items || []) this.acquire(id);
        this.sound('chest');
        this.emit('save');
        return true;
      }
      if (o.type === 'domain') {
        this.unlock(o.domain);
        this.emit('text', {
          title: 'The altar of ' + C.DOMAINS[o.domain].god,
          text: C.DOMAINS[o.domain].about + '\nThis divine path can now be chosen at any shrine.'
        });
        this.emit('save');
        return true;
      }
      if (o.type === 'archive') {
        if (this.flags.archiveRead) {
          this.emit('text', {
            title: 'The original covenant',
            text: 'Protection was a gift, freely offered. The village never surrendered its will.'
          });
          return true;
        }
        this.flag('archiveRead');
        this.addNote(
          'The original covenant',
          'Ilse, the healer buried beneath the bell, offered protection in life. Corven replaced consent with obedience. Break the rewritten covenant inside the bell, then release the bound dead.'
        );
        this.reward(
          'The saint’s own will',
          'The original covenant proves the prior’s betrayal. Confront Corven.',
          35
        );
        return true;
      }
      if (o.type === 'corven') {
        if (!this.flags.archiveRead) {
          this.emit('text', {
            title: 'The prior’s doors',
            text: 'You need the original covenant from the archive before confronting him.'
          });
          return false;
        }
        this.emit('dialog', { id: 'corven' });
        return true;
      }
      if (o.type === 'prisoner') {
        if (this.flags.brotherSaved) {
          this.toast('An empty cell', 'Hester’s brother has returned to the village.');
          return true;
        }
        this.flag('brotherSaved');
        this.reward('A smith comes home', 'Hester’s brother is free. Tell her at the forge.', 30);
        return true;
      }
      if (o.type === 'valve') {
        this.flag('valveClosed');
        for (const x of this.objects) if (x.boss === 'miller' && !x.broken) this.damageSeal(x, 18);
        this.toast('The pressure falls', 'The auxiliary valve weakens all three blood pumps.');
        this.sound('gear');
        return true;
      }
      if (o.type === 'names') {
        if (this.flags.namesFound) {
          this.toast('The names are safe', 'Return them to the graves in the village.');
          return true;
        }
        this.flag('namesFound');
        this.addNote(
          'The lost names',
          'Avel Reed. Ossa Flint. Bren Ash. Their village graves were left unnamed. Rowan can help return them.'
        );
        this.reward(
          'Names beneath the roots',
          'Ask Rowan about the village’s unmarked graves.',
          20
        );
        return true;
      }
      if (o.type === 'graves') {
        if (!this.flags.namesFound) {
          this.emit('text', {
            title: 'Names worn away',
            text: 'Three graves have lost their names. A forest memorial may remember them.'
          });
          return true;
        }
        if (!this.flags.gravesRestored) {
          this.flag('gravesRestored');
          this.reward(
            'The remembered dead',
            'The villagers can mourn. A guardian’s aid will be available.',
            25
          );
        }
        return true;
      }
      if (o.type === 'rite') {
        if (this.flags.burialRite) {
          this.toast('The rite is remembered', 'Its words are recorded in your journal.');
          return true;
        }
        this.flag('burialRite');
        this.addNote(
          'The saint’s burial rite',
          'The old rite releases the unwilling dead. In the last battle it will weaken the saint’s final form.'
        );
        this.reward(
          'A willing farewell',
          'A burial rite offers another answer to the Hollow Saint.',
          20
        );
        return true;
      }
      if (o.type === 'flour') {
        if (this.flags.flourFound) {
          this.toast('The ledger is safe', 'Return to Nella in the village.');
          return true;
        }
        if (this.enemies.some(e => e.hp > 0 && dist(e, o) < 6)) {
          this.toast('The cellar is not safe', 'Clear the rats before moving the sacks.', true);
          return false;
        }
        this.flag('flourFound');
        this.reward(
          'The flour was saved',
          'Show the torn ledger to Nella. The families left a note.',
          20
        );
        return true;
      }
      if (o.type === 'well') {
        this.player.hp = Math.min(
          this.maxHP(),
          this.player.hp + (this.flags.waterRestored ? 55 : 35)
        );
        if (this.flags.waterRestored)
          this.player.faith = Math.min(this.maxFaith(), this.player.faith + 35);
        this.sound('water');
        this.toast('Cool water', 'A small comfort, even now.');
        return true;
      }
      if (o.type === 'sign') {
        this.emit('text', { title: o.label, text: o.text || o.label });
        return true;
      }
      if (o.type === 'lore') {
        this.addNote(o.title, o.text);
        this.emit('text', { title: o.title, text: o.text });
        this.sound('paper');
        return true;
      }
      return false;
    }
    startCorven() {
      const o = this.objects.find(o => o.type === 'corven');
      if (!o || this.flags.corvenStarted || this.flags.corvenDefeated) return false;
      this.flag('corvenStarted');
      this.enemies.push(
        this.makeEnemy({ id: 'boss-corven', type: 'corven', boss: true, x: o.x, y: o.y })
      );
      this.emit('save');
      return true;
    }
    hazardContains(h, point) {
      const dx = point.x - h.x,
        dy = point.y - h.y,
        d = Math.hypot(dx, dy);
      if (h.kind === 'line') {
        const vx = h.tx - h.x,
          vy = h.ty - h.y,
          l = vx * vx + vy * vy,
          t = clamp(l ? (dx * vx + dy * vy) / l : 0, 0, 1);
        return Math.hypot(point.x - h.x - vx * t, point.y - h.y - vy * t) <= h.r;
      }
      if (h.kind === 'cone') {
        const a = Math.atan2(dy, dx) - h.face;
        return d <= h.r && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= h.arc;
      }
      if (h.kind === 'ring') return d <= h.r && d >= (h.inner || 0);
      return d <= h.r;
    }
    resolveHazard(h) {
      const p = this.player;
      if (this.hazardContains(h, p) && this.los({ x: h.x, y: h.y }, p)) {
        const hp = p.hp;
        this.takeDamage(h.damage, h.source, true);
        if (p.hp <= 0) return;
        if (p.hp < hp) {
          if (h.root) p.root = Math.max(p.root || 0, h.root);
          if (h.pull && h.source) {
            const dx = h.source.x - p.x,
              dy = h.source.y - p.y,
              l = Math.hypot(dx, dy) || 1;
            this.stepEntity(
              p,
              (dx / l) * Math.min(1.4, Math.max(0, l - 1.5)),
              (dy / l) * Math.min(1.4, Math.max(0, l - 1.5))
            );
          }
        }
      }
      for (const d of this.decoys)
        if (this.hazardContains(h, d)) {
          d.life = 0;
          if (d.blood) p.hp = Math.min(this.maxHP(), p.hp + 8);
        }
      this.fx.push({
        type: 'hostile',
        kind: h.kind,
        attackKind: h.source?.attackKind,
        x: h.x,
        y: h.y,
        tx: h.tx,
        ty: h.ty,
        r: h.r,
        inner: h.inner,
        face: h.face,
        arc: h.arc,
        color: h.color,
        life: 0.65,
        total: 0.65
      });
      this.sound(
        h.kind === 'line' ? 'arrow' : h.kind === 'cone' ? 'swing_heavy' : 'blast',
        h.x,
        h.y
      );
    }
    tick(dt, input = {}) {
      if (this.paused || this.player.hp <= 0) return;
      dt = Math.min(dt, 0.05);
      this.time += dt;
      this.stats.playtime += dt;
      const p = this.player;
      for (const e of [p, ...this.enemies]) {
        e.prevX = e.x;
        e.prevY = e.y;
        e.moving = false;
      }
      this.exitDelay = Math.max(0, this.exitDelay - dt);
      const attackBefore = p.attack;
      for (const k of [
        'attack',
        'attackCD',
        'healCD',
        'skill1CD',
        'skill2CD',
        'hurt',
        'empowered',
        'wardTime',
        'root'
      ])
        p[k] = Math.max(0, (p[k] || 0) - dt);
      if (!p.wardTime) p.ward = 0;
      for (const kind of Object.keys(p.meleeCooldowns || {}))
        p.meleeCooldowns[kind] = Math.max(0, p.meleeCooldowns[kind] - dt);
      if (
        attackBefore > 0 &&
        !p.attackImpact &&
        p.attack <= p.attackTotal * (1 - (C.MELEE_ATTACKS[p.meleeKind]?.impact ?? 0.4))
      ) {
        p.attackImpact = true;
        this.maceImpact();
      }
      if (p.healCast > 0) {
        p.healCast -= dt;
        if (p.healCast <= 0) {
          p.healCast = 0;
          this.finishHeal();
        }
      }
      if (p.reserveFaith > 0 && p.faith < 25) {
        p.faith = Math.min(this.maxFaith(), p.faith + p.reserveFaith);
        p.reserveFaith = 0;
        this.float(p, 'SUPPLIES', '#d6c68f');
        this.sound('heal');
      }
      if (input.dx || input.dy) this.clearAttackTarget();
      if (input.guard !== undefined) this.guard(input.guard);
      this.updateAttackTarget(dt);
      if (p.attack > 0 || p.root > 0 || p.guard) {
        p.moving = false;
      } else if (input.dx || input.dy) this.move(input.dx, input.dy, dt);
      else if (this.path.length && !p.healCast) this.followPath(p, this.path, dt, 3.1);
      if (this.navigation && this.navigation.area === this.area) {
        const o =
          this.npcs.find(o => o.id === this.navigation.id) ||
          this.objects.find(o => o.id === this.navigation.id);
        if (o && dist(o, p) < 1.6) {
          this.navigation = null;
          this.path = [];
          const areaBefore = this.area;
          this.interact(o);
          if (this.paused || this.area !== areaBefore) return;
        }
      }
      if (this.exitDelay <= 0 && !this.map.procedural) {
        const exit = this.objects.find(
          o => o.type === 'exit' && (!o.requires || this.flags[o.requires]) && dist(o, p) < 0.62
        );
        if (exit) {
          this.interact(exit);
          return;
        }
      }
      // Review F11: a held click on a foe does not slide onto the next foe once it
      // dies, but letting go ends that lock: a fresh F or click attacks normally.
      if (!input.attack) this.releaseSpentTarget();
      if (input.attack) this.attack();
      if (this.time - this.lastCombat > 6) {
        if (this.safe()) {
          p.hp = Math.min(this.maxHP(), p.hp + dt * 8);
          p.faith = Math.min(this.maxFaith(), p.faith + dt * 12);
        } else p.faith = Math.min(this.maxFaith(), p.faith + dt * 3);
      }
      p.moving = Math.hypot(p.x - p.prevX, p.y - p.prevY) > 0.0001;
      for (const e of this.enemies) {
        this.updateEnemy(e, dt);
        if (p.hp <= 0) return;
        e.moving = Math.hypot(e.x - e.prevX, e.y - e.prevY) > 0.0001;
      }
      for (const h of this.hazards) {
        h.left -= dt;
        if (h.left <= 0 && !h.done) {
          h.done = true;
          this.resolveHazard(h);
          if (p.hp <= 0) return;
        }
      }
      this.hazards = this.hazards.filter(h => h.left > -0.4);
      for (const z of this.zones) {
        z.life -= dt;
        z.tick = (z.tick || 0) - dt;
        if (z.tick <= 0) {
          z.tick = 0.9;
          if (!z.enemy) {
            if (z.kind === 'grove' && dist(z, p) < z.r) p.hp = Math.min(this.maxHP(), p.hp + 3);
            for (const e of this.enemies)
              if (e.hp > 0 && dist(e, z) < z.r) {
                if (this.has('nature')) e.slow = 1.3;
                if (this.has('shadow')) e.confuse = 1.3;
                this.hurtEnemy(e, 5 + p.level * 0.6, 'zone');
                if (z.kind === 'bloodrite' && !this.suppressed())
                  p.hp = Math.min(this.maxHP(), p.hp + 2);
              }
          }
        }
      }
      this.zones = this.zones.filter(z => z.life > 0);
      for (const d of this.decoys) d.life -= dt;
      this.decoys = this.decoys.filter(d => d.life > 0);
      for (const a of [this.fx, this.floats]) for (const f of a) f.life -= dt;
      this.fx = this.fx.filter(f => f.life > 0).slice(-180);
      this.floats = this.floats.filter(f => f.life > 0);
      this.hitShake = Math.max(0, this.hitShake - dt);
      this.saveClock += dt;
      if (this.saveClock > 20) {
        this.saveClock = 0;
        this.emit('save');
      }
      const gx = Math.floor(p.x),
        gy = Math.floor(p.y),
        ws = this.worldState(),
        vision = this.vision(),
        cell = gx + ',' + gy + ':' + vision;
      if (cell !== this.visionCell) {
        this.visionCell = cell;
        for (let y = Math.max(0, gy - vision + 1); y < Math.min(this.map.h, gy + vision); y++)
          for (let x = Math.max(0, gx - vision + 1); x < Math.min(this.map.w, gx + vision); x++)
            if (Math.hypot(x - gx, y - gy) < vision) {
              const i = y * this.map.w + x;
              if (!this.seen.has(i)) {
                this.seen.add(i);
                ws.seen.push(i);
              }
            }
      }
      this.audio.update(this, dt);
    }
    startEnemyAttack(e, kind, target = this.player) {
      const p = { x: target.x, y: target.y },
        face = Math.atan2(p.y - e.y, p.x - e.x),
        n = e.attackCount++;
      e.attackKind = kind;
      e.attackFace = face;
      e.face = face;
      e.lockedTarget = p;
      e.state = 'windup';
      e.path = [];
      e.windTotal = e.boss ? 1 : 0.7;
      if (kind === 'bolt') e.windTotal = 0.8;
      if (kind === 'lunge') e.windTotal = 0.55;
      if (kind === 'rally') e.windTotal = 1;
      if (kind === 'chain') e.windTotal = 1.1;
      e.wind = e.windTotal;
      const add = h =>
        this.hazards.push({
          x: e.x,
          y: e.y,
          r: 1.8,
          left: e.wind,
          total: e.wind,
          damage: e.damage,
          source: e,
          color: '#d1a66c',
          ...h
        });
      if (kind === 'melee' || kind === 'sweep')
        add({
          kind: 'cone',
          face,
          arc: kind === 'sweep' ? 1.25 : 0.68,
          r: kind === 'sweep' ? 2.7 : 1.8,
          color: kind === 'sweep' ? '#d8b88a' : '#b38c68'
        });
      else if (kind === 'lunge') add({ kind: 'line', tx: p.x, ty: p.y, r: 0.6, color: '#b9a377' });
      else if (kind === 'bolt') add({ kind: 'line', tx: p.x, ty: p.y, r: 0.48, color: '#d9c091' });
      else if (kind === 'chain')
        add({ kind: 'line', tx: p.x, ty: p.y, r: 0.7, pull: true, color: '#d18c65' });
      else if (kind === 'root') {
        add({ kind: 'circle', x: p.x, y: p.y, r: 1.35, root: 0.65, color: '#a8bd72' });
        if (e.boss && e.phase > 1) {
          const a = face + Math.PI / 2;
          for (const side of [-1, 1])
            add({
              kind: 'circle',
              x: p.x + Math.cos(a) * 2 * side,
              y: p.y + Math.sin(a) * 2 * side,
              r: 1.05,
              left: e.wind + 0.3,
              total: e.wind + 0.3,
              root: 0.5,
              color: '#a8bd72'
            });
        }
      } else if (kind === 'fire') add({ kind: 'circle', x: p.x, y: p.y, r: 1.2, color: '#d07b50' });
      else if (kind === 'toll')
        add({ kind: 'ring', r: e.boss ? 4.5 : 3.6, inner: e.boss ? 2.4 : 1.8, color: '#dfca91' });
      else if (kind === 'cross') {
        for (const a of [face, face + Math.PI / 2])
          add({
            kind: 'line',
            x: e.x - Math.cos(a) * 5,
            y: e.y - Math.sin(a) * 5,
            tx: e.x + Math.cos(a) * 5,
            ty: e.y + Math.sin(a) * 5,
            r: 0.55,
            color: '#d9c99a'
          });
      }
      this.sound(
        {
          bolt: 'arrow',
          chain: 'chain',
          root: 'roots',
          rally: 'rally',
          seal: 'sealer',
          toll: 'chant',
          cross: 'chant'
        }[kind] || 'warning',
        e.x,
        e.y
      );
    }
    moveEnemyToward(e, target, dt, stop = 1) {
      if (e.root > 0 || e.stagger > 0) return;
      const d = dist(e, target);
      if (d <= stop) {
        e.vx = 0;
        e.vy = 0;
        return;
      }
      const speed = e.speed * (e.slow > 0 ? 0.45 : 1),
        goal = { x: target.x, y: target.y };
      if (!C.clearRoute(this.map, e, goal)) {
        if (e.pathCD <= 0 || !e.path.length) {
          e.path = C.route(this.map, e, goal);
          e.pathCD = 0.4;
        }
        this.followPath(e, e.path, dt, speed);
        return;
      }
      e.path = [];
      let dx = (target.x - e.x) / d,
        dy = (target.y - e.y) / d;
      for (const other of this.enemies) {
        if (other === e || other.hp <= 0) continue;
        const ox = e.x - other.x,
          oy = e.y - other.y,
          sep = Math.hypot(ox, oy);
        if (sep > 0.001 && sep < 0.65) {
          dx += (ox / sep) * (0.65 - sep) * 1.7;
          dy += (oy / sep) * (0.65 - sep) * 1.7;
        }
      }
      const l = Math.hypot(dx, dy) || 1,
        blend = 1 - Math.exp(-12 * dt);
      e.vx = (e.vx || 0) + ((dx / l) * speed - (e.vx || 0)) * blend;
      e.vy = (e.vy || 0) + ((dy / l) * speed - (e.vy || 0)) * blend;
      const amount = Math.min(1, (d - stop) / (Math.hypot(e.vx, e.vy) * dt || 1));
      const mx = e.vx * dt * amount,
        my = e.vy * dt * amount,
        moved = this.stepEntity(e, mx, my);
      if (moved > 0.001) e.face = Math.atan2(my, mx);
    }
    updateEnemy(e, dt) {
      if (e.hp <= 0) return;
      const behavior = e.behavior || e.type;
      for (const k of [
        'hit',
        'root',
        'slow',
        'mark',
        'seed',
        'confuse',
        'cd',
        'pathCD',
        'wait',
        'stagger',
        'rally',
        'recover',
        'attack',
        'exposed'
      ])
        e[k] = Math.max(0, (e[k] || 0) - dt);
      const p = this.player,
        d = dist(e, p),
        home = { x: e.homeX, y: e.homeY },
        sanctuary = this.area === 'village' && this.safe();
      if (sanctuary || d > 19 || dist(e, home) > (e.boss ? 20 : 15)) {
        if (e.active) {
          e.active = false;
          e.state = 'idle';
          e.path = [];
          this.cancelCast(e);
        }
        e.returning = dist(e, home) > 0.35;
      }
      if (!sanctuary && d < 7.5 && this.los(e, p) && dist(e, home) < (e.boss ? 20 : 15)) {
        if (!e.active) e.flankTime = 0.65;
        e.active = true;
        e.returning = false;
        this.lastCombat = this.lastThreat = this.time;
      }
      if (!e.active) {
        if (e.root > 0 || d > 30) return;
        if (e.returning) {
          if (dist(e, home) < 0.1) {
            e.returning = false;
            e.path = [];
            e.wait = 1.5;
          } else this.moveEnemyToward(e, home, dt, 0.05);
        } else if (e.patrol && d < 18 && !sanctuary) {
          if (!e.path.length && e.wait <= 0) {
            e.patrolIndex = (e.patrolIndex || 0) + 1;
            const a = e.patrolIndex * 2.4 + e.homeX,
              pt = { x: e.homeX + Math.cos(a) * 1.7, y: e.homeY + Math.sin(a) * 1.7 };
            e.path = C.route(this.map, e, pt);
            e.wait = 1.5;
          }
          if (e.path.length) this.followPath(e, e.path, dt, 0.6);
        }
        return;
      }
      if (e.boss) {
        if (d < 10) this.emit('boss', { enemy: e });
        const phase = e.hp < e.maxHP * 0.33 ? 3 : e.hp < e.maxHP * 0.66 ? 2 : 1;
        if (phase > e.phase) {
          e.phase = phase;
          // The boss's own phase cue (boss-sounds.js) carries the bell as a layer.
          this.sound(C.bossCue ? C.bossCue(e, 'phase') : 'bell', e.x, e.y);
          this.toast(
            C.bosses[e.type]?.name || 'A darker prayer',
            behavior === 'matron'
              ? 'Roots spread across the chamber.'
              : behavior === 'miller'
                ? 'The chain gathers speed.'
                : behavior === 'saint'
                  ? 'Keep clear of the crossing bell-light.'
                  : 'The next attack changes its rhythm.'
          );
          if (behavior === 'saint' && this.flags.burialRite) e.hp = Math.max(1, e.hp - 50);
        }
      }
      if (e.stagger > 0 && e.state !== 'windup') return;
      if (e.state === 'windup') {
        e.wind -= dt;
        e.face = e.attackFace;
        if (e.wind <= 0) {
          e.wind = 0;
          e.state = 'recover';
          e.attack = 0.24;
          e.recover = e.boss ? 0.7 : 0.45;
          e.recovery = e.recover;
          e.cd = e.attackKind === 'rally' ? 4.5 : e.boss ? 1.6 : behavior === 'rat' ? 1.4 : 1.85;
          if (e.attackKind === 'seal') {
            this.zones.push({
              kind: 'enemySeal',
              enemy: true,
              ...e.lockedTarget,
              r: 1.8,
              life: 7,
              tick: 1
            });
            this.emit('caption', { text: 'Blood seal: smash it with your mace or step out.' });
          }
          if (e.attackKind === 'rally') {
            for (const ally of this.enemies)
              if (ally !== e && ally.hp > 0 && dist(ally, e) < 5.5) {
                ally.rally = 5;
                ally.cd = Math.max(0, ally.cd - 0.5);
              }
            this.fx.push({
              type: 'ring',
              x: e.x,
              y: e.y,
              r: 5.5,
              color: '#bdac80',
              life: 0.7,
              total: 0.7
            });
            this.float(e, 'RALLY', '#ddc891');
          }
          if (e.attackKind === 'lunge') e.charge = 0.28;
        }
        return;
      }
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.root > 0) return;
        const a = e.attackFace;
        this.stepEntity(e, Math.cos(a) * 3.8 * dt, Math.sin(a) * 3.8 * dt);
        return;
      }
      if (e.state === 'recover') {
        if (e.recover > 0) return;
        e.state = 'idle';
      }
      const target =
        this.decoys
          .filter(t => t.life > 0 && dist(e, t) < 5)
          .sort((a, b) => dist(e, a) - dist(e, b))[0] || p;
      let kind = 'melee',
        range = 1.45,
        stop = 1.2;
      if (behavior === 'rat') {
        kind = 'lunge';
        range = 2.65;
        stop = 2;
      }
      if (behavior === 'listener') {
        kind = 'bolt';
        range = 6;
        stop = 4.6;
      }
      if (behavior === 'fire') {
        kind = 'fire';
        range = 5.5;
        stop = 4;
      }
      if (behavior === 'sealer') {
        kind = 'seal';
        range = 4.6;
        stop = 3.6;
      }
      if (behavior === 'watcher') {
        kind = 'rally';
        range = 6.5;
        stop = 4.5;
      }
      if (e.boss) {
        if (['warden', 'quarry'].includes(behavior)) {
          kind = e.attackCount % 3 === 2 ? 'toll' : 'sweep';
          range = kind === 'toll' ? 4.6 : 2.5;
          stop = 2;
        }
        if (behavior === 'matron') {
          kind = 'root';
          range = 6;
          stop = 4;
        }
        if (behavior === 'miller') {
          kind = e.attackCount % 3 === 2 ? 'sweep' : 'chain';
          range = kind === 'chain' ? 6 : 2.6;
          stop = kind === 'chain' ? 4 : 2;
        }
        if (behavior === 'corven') {
          kind = ['bolt', 'toll', 'cross'][e.attackCount % 3];
          range = 6;
          stop = 3.8;
        }
        if (behavior === 'saint') {
          kind =
            e.phase === 1
              ? e.attackCount % 2
                ? 'toll'
                : 'sweep'
              : e.phase === 2
                ? e.attackCount % 2
                  ? 'root'
                  : 'cross'
                : ['cross', 'toll', 'root'][e.attackCount % 3];
          range = kind === 'sweep' ? 2.6 : 6.5;
          stop = kind === 'sweep' ? 2 : 4;
        }
        if (behavior === 'candle') {
          kind = e.attackCount % 2 ? 'toll' : 'fire';
          range = 5.5;
          stop = 3.8;
        }
        if (behavior === 'drowned') {
          kind = e.attackCount % 2 ? 'toll' : 'chain';
          range = 5.5;
          stop = 3.7;
        }
      }
      if (e.cd <= 0 && dist(e, target) < range && this.los(e, target)) {
        this.startEnemyAttack(e, kind, target);
        return;
      }
      if (['listener', 'fire', 'watcher'].includes(behavior) && d < 2.7 && e.cd > 0.3) {
        const dx = e.x - p.x,
          dy = e.y - p.y,
          l = Math.hypot(dx, dy) || 1,
          away = { x: e.x + (dx / l) * 2, y: e.y + (dy / l) * 2 };
        if (C.canStand(this.map, away.x, away.y)) {
          this.moveEnemyToward(e, away, dt, 0.2);
          return;
        }
      }
      if (behavior === 'rat' && (e.flankTime || 0) > 0 && d > 2.8) {
        e.flankTime -= dt;
        const a = Math.atan2(e.y - p.y, e.x - p.x) + ((e.homeX + e.homeY) % 2 > 1 ? 1 : -1) * 0.65;
        this.moveEnemyToward(
          e,
          { x: p.x + Math.cos(a) * 2.5, y: p.y + Math.sin(a) * 2.5 },
          dt,
          0.2
        );
      } else this.moveEnemyToward(e, target, dt, stop);
      if (!e.moving) e.face = Math.atan2(target.y - e.y, target.x - e.x);
    }
  }
  C.Game = Game;
  /**
   * How foes grow with a map's danger, and the shares bosses get on their own
   * numbers. A foe's vitality is base × (1 + vitality × (danger − 1)); its damage is
   * base × damageBase × (1 + damage × (danger − 1)). Bosses ignore danger: their
   * vitality and damage are C.bosses' values × bossVitality and × bossDamage (the
   * Tolls add their own growth per tier). Before v0.22: 0.075, 1, 0.03375, 1, 1;
   * foes then hit for 2-4 % of an on-curve cleric's vitality after armour, which was
   * no threat at any danger. v0.22 (docs/v22-balance.md): damage starts 1.7 times
   * higher and grows with danger as fast as vitality does. Boss numbers are tuned
   * one by one in balance.js, so the boss shares stay 1.
   */
  C.FOE_SCALING = {
    vitality: 0.075,
    damageBase: 1.7,
    damage: 0.075,
    bossVitality: 1,
    bossDamage: 1
  };
  /**
   * Handlers that content modules add to Game methods, by method name, in load
   * order. Read by tools/layer-map.js and the tests to show the order.
   */
  C.GAME_HANDLERS = {};
  /**
   * Adds a content module's rule to a Game method without replacing it.
   * The handler is called as handler.call(game, next, ...args): it either
   * handles the call and returns a result, or passes it on with next(...args).
   * Handlers run newest first; the class method runs last.
   * @param {string} method Game method name, for example 'interact'
   * @param {string} name the module adding the rule, shown in diagnostics
   * @param {Function} handler (next, ...args) => result
   */
  C.extendGame = (method, name, handler) =>
    (C.GAME_HANDLERS[method] ||= []).push({ name, handler });
  /**
   * Runs the handlers added for a method, newest first, then the base method.
   * @param {Game} game the game the call belongs to
   * @param {string} method Game method name
   * @param {Function} base the class's own implementation
   * @param {Array} args the call's arguments
   */
  C.runGameHandlers = (game, method, base, args) => {
    const list = C.GAME_HANDLERS[method] || [],
      run = (i, a) =>
        i < 0
          ? base.apply(game, a)
          : list[i].handler.call(game, (...next) => run(i - 1, next), ...a);
    return run(list.length - 1, args);
  };
})();
