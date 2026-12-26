'use strict';
globalThis.Cleric = globalThis.Cleric || {};
(() => {
  const C = Cleric;
  C.VERSION = 1;
  C.SAVE_KEY = 'the-cleric-bellhollow-v1';
  C.DOMAINS = {
    light: {
      name: 'Light',
      god: 'Auren',
      symbol: '☀',
      color: '#e6cc85',
      mace: 'Mace strikes mark their target. Rebuke consumes marks for extra damage.',
      heal: 'Mending leaves a brief protective ward.',
      skill1: 'Rebuke',
      skill2: 'Consecrate',
      about: 'Stand your ground. Reveal the hidden. Keep your promises.'
    },
    blood: {
      name: 'Blood',
      god: 'Veyra',
      symbol: '♧',
      color: '#cf5d5b',
      mace: 'Strikes against living enemies return a little vitality.',
      heal: 'Mending draws on devotion. No blood or corpses required.',
      skill1: 'Siphon',
      skill2: 'Blood Rite',
      about: 'Life is a debt. Take a risk, then reclaim what was lost.'
    },
    nature: {
      name: 'Nature',
      god: 'Thalen',
      symbol: '♜',
      color: '#9fbd77',
      mace: 'Strikes slow enemies and plant a living seed.',
      heal: 'Mending leaves a small restorative grove.',
      skill1: 'Entangle',
      skill2: 'Wild Grove',
      about: 'Guide growth and decay. Shape the ground beneath your enemy.'
    },
    shadow: {
      name: 'Shadow',
      god: 'Neris',
      symbol: '☾',
      color: '#b3a1d8',
      mace: 'Strikes disorient a foe, weakening its next attack.',
      heal: 'Mending leaves an echo to draw enemy attention.',
      skill1: 'Unveil',
      skill2: 'False Sanctuary',
      about: 'Keep secrets. Fracture attention. Strike where no one is looking.'
    }
  };
  C.COMBOS = {
    'blood+light': {
      name: 'The Crimson Covenant',
      text: 'A perfect guard gathers a blood ward. Mending converts the stored ward into protection.',
      hint: 'Perfect guard → Mend → protective blood ward'
    },
    'light+nature': {
      name: 'The Dawn Garden',
      text: 'Rebuke roots marked foes. Your sanctuary reveals and weakens enemies within its roots.',
      hint: 'Mark with mace → Rebuke → binding light'
    },
    'light+shadow': {
      name: 'The Veiled Lantern',
      text: 'Rebuke leaves an echo. Marked enemies are drawn out of position and suffer its burst.',
      hint: 'Mark → Rebuke → lure the enemy'
    },
    'blood+nature': {
      name: 'The Thorned Heart',
      text: 'Mace strikes plant blood seeds. Your rite bursts the seeds into binding roots.',
      hint: 'Strike → plant seeds → cast a rite'
    },
    'blood+shadow': {
      name: 'The Red Echo',
      text: 'Your rite creates a blood echo. Enemies striking it restore your vitality.',
      hint: 'Place echo → step aside → reclaim vitality'
    },
    'nature+shadow': {
      name: 'The Hidden Grove',
      text: 'Your rite conceals roots and draws enemies into the thicket.',
      hint: 'Place grove → lure → bind'
    }
  };
  C.CALLINGS = {
    paladin: {
      name: 'Paladin',
      vow: 'The Guardian’s Vow',
      text: 'A perfect guard empowers your next mace strike. Excess healing becomes a temporary ward.'
    },
    templar: {
      name: 'Templar',
      vow: 'The Breaker’s Vow',
      text: 'Mace strikes break enemy casting more easily. Breaking a cast or a seal restores devotion.'
    }
  };
  C.NPCS = {
    mara: {
      name: 'Mara Venn',
      role: 'Healer · your former teacher',
      color: '#928b67',
      face: '#c2ac8e',
      hair: '#d4d0ba',
      intro:
        'I taught you to mend a wound. I never taught you how to heal a village whose prayers have been stolen.'
    },
    hester: {
      name: 'Hester Flint',
      role: 'Smith · the eastern forge',
      color: '#92705b',
      face: '#bf9377',
      hair: '#3b2924',
      intro:
        'There is work a hammer can do, and work it cannot. Bring me something real. I will tell you which is which.'
    },
    tomas: {
      name: 'Tomas Reed',
      role: 'Bellringer · the old square',
      color: '#716b81',
      face: '#bfa78b',
      hair: '#63584d',
      intro:
        'The bell has three notes. I have lived with those notes all my life. Now I hear a fourth, underneath.'
    },
    rowan: {
      name: 'Rowan Pike',
      role: 'Forest warden · the western gate',
      color: '#647452',
      face: '#b39c7b',
      hair: '#473a2a',
      intro: 'The old road returns you to the same tree. The wood has learned to keep us here.'
    },
    nella: {
      name: 'Nella Ash',
      role: 'Miller · the southern storehouse',
      color: '#7c847c',
      face: '#c3ab8b',
      hair: '#775e3d',
      intro: 'People still need to eat while the gods argue. Tell me where the missing grain went.'
    },
    corven: {
      name: 'Prior Corven Hale',
      role: 'Keeper of the altered covenant',
      color: '#78564b',
      face: '#b8a58f',
      hair: '#47413c',
      intro:
        'They asked for safety. I found a way to give it to them. A village with a single will will never tear itself apart.'
    }
  };
  C.ITEMS = {
    pilgrim_mace: {
      name: 'Pilgrim’s Mace',
      slot: 'weapon',
      tier: 'common',
      damage: 10,
      speed: 0.49,
      range: 1.35,
      desc: 'An iron head, an ash handle. Familiar weight.'
    },
    flint_mace: {
      name: 'Flint’s War Mace',
      slot: 'weapon',
      tier: 'uncommon',
      damage: 14,
      speed: 0.48,
      range: 1.4,
      price: 45,
      desc: 'A balanced mace forged at Bellhollow. Reliable against shields.'
    },
    grave_maul: {
      name: 'Gravekeeper’s Maul',
      slot: 'weapon',
      tier: 'rare',
      damage: 22,
      speed: 0.78,
      range: 1.7,
      desc: 'A heavy stone head. Wide strikes stagger nearby foes.'
    },
    root_mace: {
      name: 'Rootbound Cudgel',
      slot: 'weapon',
      tier: 'rare',
      damage: 19,
      speed: 0.48,
      range: 1.65,
      desc: 'Living wood extends its reach and strengthens roots.'
    },
    red_mace: {
      name: 'The Miller’s Mercy',
      slot: 'weapon',
      tier: 'rare',
      damage: 23,
      speed: 0.59,
      range: 1.5,
      desc: 'A red iron head. Living targets surrender extra vitality.'
    },
    saint_mace: {
      name: 'Oathbreaker',
      slot: 'weapon',
      tier: 'relic',
      damage: 29,
      speed: 0.55,
      range: 1.65,
      desc: 'The prior’s ceremonial mace. It breaks the protections it once enforced.'
    },
    pilgrim_robe: {
      name: 'Pilgrim’s Vestments',
      slot: 'body',
      tier: 'common',
      armor: 1,
      desc: 'Worn linen over old mail.'
    },
    flint_mail: {
      name: 'Flint’s Brigandine',
      slot: 'body',
      tier: 'uncommon',
      armor: 3,
      price: 40,
      desc: 'Layered steel takes the edge off an enemy strike.'
    },
    warden_mail: {
      name: 'Warden’s Hauberk',
      slot: 'body',
      tier: 'rare',
      armor: 5,
      desc: 'Salvaged from the crypt. Heavy, but still sound.'
    },
    ash_robe: {
      name: 'Ashen Vestments',
      slot: 'body',
      tier: 'rare',
      armor: 4,
      faith: 15,
      desc: 'The embroidered roots remember a living forest.'
    },
    buckler: {
      name: 'Chapel Buckler',
      slot: 'offhand',
      tier: 'common',
      armor: 1,
      desc: 'A small shield bearing a worn sun.'
    },
    reed_shield: {
      name: 'Bellringer’s Shield',
      slot: 'offhand',
      tier: 'rare',
      armor: 3,
      desc: 'Tomas kept it beneath his stairs. Better used than hidden.'
    },
    silver_bell: {
      name: 'Silver Prayer Bell',
      slot: 'offhand',
      tier: 'rare',
      faith: 25,
      desc: 'A ritual focus. Raises maximum devotion.'
    },
    plain_hood: {
      name: 'Pilgrim’s Hood',
      slot: 'head',
      tier: 'common',
      armor: 0,
      desc: 'Ivory cloth, patched many times.'
    },
    iron_coif: {
      name: 'Iron Coif',
      slot: 'head',
      tier: 'uncommon',
      armor: 2,
      price: 20,
      desc: 'A close-fitted mail hood.'
    },
    amber_amulet: {
      name: 'Amber Vow',
      slot: 'amulet',
      tier: 'rare',
      health: 15,
      desc: 'Warm amber carries the memory of a living tree.'
    },
    covenant_amulet: {
      name: 'Covenant’s End',
      slot: 'amulet',
      tier: 'relic',
      health: 20,
      faith: 20,
      desc: 'An old promise, freely renewed.'
    }
  };
  C.QUESTS = [
    {
      id: 'gate',
      title: 'Arrival in Bellhollow',
      person: 'Mara',
      check: f => f.gateSaved,
      hint: f =>
        f.gateSaved
          ? 'Find Mara on the market square, beside the chapel shrine.'
          : 'Speak to Mara on the market square when you are ready.'
    },
    {
      id: 'first',
      title: 'Mara’s request',
      person: 'Mara',
      check: f => f.maraIntro,
      hint: f =>
        !f.maraIntro
          ? 'Speak with Mara on the open market square, just ahead.'
          : 'Help Lysa first, then take the west burial road to the old cemetery.'
    },
    {
      id: 'symbol',
      title: 'The missing chapel seal',
      person: 'Mara',
      check: f => f.chapelRestored,
      hint: f =>
        // Review S-07: the journal follows the prologue's own steps (story.js st_opening),
        // as the task card does; it used to show the first step through all four.
        f.st_intro && !f.st_intro_done
          ? !f.st_patient_healed
            ? 'Speak to Lysa beside Mara on the market square, then cast Mend near her.'
            : !f.st_first_toll
              ? 'Wait beside Lysa while the dressing dries.'
              : !f.st_toll_broken
                ? 'Follow Lysa and cast Mend beside her to break the fourth note.'
                : 'Tell Mara what the bell did to Lysa.'
          : !f.cryptOpen
            ? 'Speak to Mara about her letter.'
            : !f.graveDefeated
              ? 'Follow the west burial road to the old cemetery crypt. Use the map to walk there.'
              : 'Return the chapel seal to Mara.'
    },
    {
      id: 'note',
      title: 'The missing note',
      person: 'Tomas',
      check: f => f.confession,
      hint: f =>
        !f.bellShown
          ? 'Show the bell fragment to Tomas in the square.'
          : 'Ask Tomas about the missing note.'
    },
    {
      id: 'forest',
      title: 'Roots of the covenant',
      person: 'Rowan',
      check: f => f.forestDone,
      hint: f =>
        !f.forestOpen
          ? 'Show the root sample to Rowan at the west gate.'
          : 'Cross the south meadow, then turn west into the copse. Find the ritual leaf in the deep wood.'
    },
    {
      id: 'mill',
      title: 'The blood mill',
      person: 'Nella',
      check: f => f.millDone,
      hint: f =>
        !f.millOpen
          ? 'Show the pipe fitting to Nella by the storehouse.'
          : 'Cross to Riverford, then follow the downstream road to the Blood Mill. Stop its pumps.'
    },
    {
      id: 'pact',
      title: 'A promise rewritten',
      person: 'Mara → Hester',
      check: f => f.deviceDesigned,
      hint: f =>
        !f.pactInterpreted
          ? 'Ask Mara to compare the ritual leaf and covenant copy.'
          : 'Show Hester the altered covenant and bell fragment.'
    },
    {
      id: 'archive',
      title: 'The saint’s own will',
      person: 'Tomas',
      check: f => f.archiveRead,
      hint: f =>
        !f.archiveOpen
          ? 'Ask Tomas where the old festival books are kept.'
          : 'Beyond Riverford, climb north to Hillwatch and east to the monastery. Read its original covenant.'
    },
    {
      id: 'corven',
      title: 'The prior’s bargain',
      person: 'Corven Hale',
      check: f => f.corvenDefeated,
      hint: () => 'Confront Corven beyond the monastery archive.'
    },
    {
      id: 'prepare',
      title: 'Bellhollow stands together',
      person: 'Hester → Mara',
      check: f => f.prepared,
      hint: () => 'Bring the bellbinder parts to Hester. Choose the village’s help.'
    },
    {
      id: 'saint',
      title: 'The last toll',
      person: 'Mara',
      check: f => f.saintDefeated,
      hint: f =>
        !f.finalOpen
          ? 'Tell Mara you are ready for the final descent.'
          : 'Break the covenant seals and defeat the Hollow Saint.'
    }
  ];
  C.activeQuest = function (f) {
    if (!f.gateSaved) return C.QUESTS[0];
    if (!f.maraIntro) return C.QUESTS[1];
    if (!f.chapelRestored) return C.QUESTS[2];
    if (!f.confession) return C.QUESTS[3];
    if (!f.forestDone) return C.QUESTS[4];
    if (!f.millDone) return C.QUESTS[5];
    if (!f.deviceDesigned) return C.QUESTS[6];
    if (!f.archiveRead) return C.QUESTS[7];
    if (!f.corvenDefeated) return C.QUESTS[8];
    if (!f.prepared) return C.QUESTS[9];
    return C.QUESTS[10];
  };
  C.bosses = {
    warden: {
      name: 'The Grave Warden',
      hp: 200,
      damage: 13,
      color: '#8c937e',
      xp: 70,
      phaseText: 'Break the three grave seals, or weather their dead.'
    },
    matron: {
      name: 'The Rootbound Matron',
      hp: 330,
      damage: 16,
      color: '#7d9161',
      xp: 100,
      phaseText: 'Move away from growing roots. Break the bindings.'
    },
    miller: {
      name: 'The Red Miller',
      hp: 370,
      damage: 17,
      color: '#a3634d',
      xp: 110,
      phaseText: 'Disable the blood pumps. Watch the sweeping chains.'
    },
    corven: {
      name: 'Prior Corven Hale',
      hp: 420,
      damage: 19,
      color: '#a18d68',
      xp: 130,
      phaseText: 'Break his prayer before it takes form.'
    },
    saint: {
      name: 'The Hollow Saint',
      hp: 740,
      damage: 21,
      color: '#c3b19b',
      xp: 180,
      phaseText: 'Break the three covenant seals. The bell is your enemy.'
    }
  };
  C.saveData = function (g) {
    return {
      version: C.VERSION,
      worldRevision: C.WORLD_REVISION || 1,
      flags: g.flags,
      player: {
        ...g.player,
        attack: 0,
        meleeKind: 'fast',
        attackImpact: true,
        guard: false,
        healCast: 0
      },
      area: g.area,
      world: g.world,
      inventory: g.inventory,
      log: g.log.slice(-60),
      notes: g.notes,
      settings: g.settings,
      stats: g.stats
    };
  };
  const record = v => !!v && typeof v === 'object' && !Array.isArray(v),
    strings = v => Array.isArray(v) && v.every(x => typeof x === 'string'),
    count = v => Number.isSafeInteger(v) && v >= 0,
    position = o => record(o) && [o.x, o.y].every(n => Number.isFinite(n) && n >= 0 && n < 10000);
  C.validGift = ({ gift, amount }) =>
    typeof gift === 'string' && count(amount) && amount > 0 &&
    (gift === 'fragments' || (gift === C.IDENTIFY?.taper.id && amount === 1) ||
      (Object.hasOwn(C.PHIALS || {}, gift) && amount <= C.PHIAL_TUNING.cap));
  function validArea(ws) {
    return record(ws) && strings(ws.dead) && strings(ws.opened) && strings(ws.broken) &&
      Array.isArray(ws.seen) && ws.seen.every(count) &&
      (ws.run === undefined || count(ws.run)) && (!ws.checkpoint || position(ws.checkpoint)) &&
      // Pre-loot worlds have no drops array yet.
      (ws.drops === undefined || (Array.isArray(ws.drops) && ws.drops.every(d =>
        position(d) && typeof d.id === 'string' &&
        ((d.type === 'loot' || d.type === undefined) ? typeof d.itemId === 'string' :
          d.type === 'gift' ? C.validGift(d) : d.type === 'gold' && count(d.amount)))));
  }
  /**
   * How a person is spoken of in running text: the first name, but a title keeps the
   * name after it ("Sister Ysra", not "Sister"), and a group or a stranger known only
   * by a description keeps the whole of it.
   */
  C.shortName = function (name) {
    const words = String(name).split(' ');
    if (words[0] === 'The') return 'the ' + words.slice(1).join(' ');
    if (/^(Sister|Brother|Captain|Magistrate|Gatekeeper|Prior|Reeve|Serjeant|Old)$/.test(words[0]))
      return words.slice(0, 2).join(' ');
    if (words.length > 1 && /^[a-z]/.test(words[1]) && words[1] !== 'of') return 'the ' + (words[0] === 'Stoneback' ? name : name[0].toLowerCase() + name.slice(1));
    return words[0];
  };
  C.validateSave = function (s) {
    const p = s?.player, stats = s?.stats;
    if (!record(s) || s.version !== C.VERSION || !record(p) || !record(s.flags) ||
        (s.worldRevision !== undefined && (!count(s.worldRevision) || s.worldRevision > (C.WORLD_REVISION || 1))) ||
        !position(p) || !Number.isInteger(p.level) || p.level < 1 || p.level > 25 ||
        ![p.hp, p.faith].every(n => Number.isFinite(n) && n >= 0 && n <= 1000000) ||
        ![p.xp, p.gold, p.points, p.healthPoints, p.powerPoints, p.faithPoints].every(count) ||
        ['attackCD', 'healCD', 'skill1CD', 'skill2CD', 'ward', 'bloodWard'].some(k =>
          p[k] !== undefined && !Number.isFinite(p[k])) ||
        typeof p.domain !== 'string' || typeof p.calling !== 'string' ||
        !Object.hasOwn(C.DOMAINS, p.domain) || !Object.hasOwn(C.CALLINGS, p.calling) ||
        (p.secondary && (typeof p.secondary !== 'string' || !Object.hasOwn(C.DOMAINS, p.secondary))) ||
        !strings(p.unlocked) || !p.unlocked.every(d => Object.hasOwn(C.DOMAINS, d)) ||
        !strings(s.inventory) || !record(p.equipment) || typeof p.equipment.weapon !== 'string' ||
        !Object.values(p.equipment).every(id => id === null || typeof id === 'string') ||
        !record(s.world) || typeof s.area !== 'string' || !Object.hasOwn(C.MAPS, s.area) || !Object.values(s.world).every(validArea) ||
        !strings(s.log) || (s.notes !== undefined && (!Array.isArray(s.notes) || !s.notes.every(n =>
          record(n) && typeof n.title === 'string' && typeof n.text === 'string'))) ||
        (s.settings !== undefined && !record(s.settings)) || (s.settings?.keys && !record(s.settings.keys)) ||
        (stats !== undefined && (!record(stats) ||
          ['kills', 'seals', 'parries'].some(k => stats[k] !== undefined && !count(stats[k])) ||
          (stats.playtime !== undefined && (!Number.isFinite(stats.playtime) || stats.playtime < 0))))) return false;
    return !C.validateSavedLoot || C.validateSavedLoot(s);
  };
})();
