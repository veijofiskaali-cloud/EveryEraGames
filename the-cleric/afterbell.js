'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pair = (kind, a, b) => ({
    kind,
    level: { fast: 2, power: 4, stun: 6, sweep: 8, whirlwind: 10 }[kind],
    choices: [a, b]
  });
  C.STRIKE_UPGRADES = [
    pair(
      'fast',
      {
        id: 'chain',
        name: 'Gathering rhythm',
        text: 'Three successful Fast strikes shorten the next Power windup by 30%.'
      },
      {
        id: 'flank',
        name: 'Pilgrim’s opening',
        text: 'A Fast strike from behind restores 4 additional devotion.'
      }
    ),
    pair(
      'power',
      {
        id: 'push',
        name: 'Driving blow',
        text: 'Power pushes ordinary foes a short distance, if the floor is clear.'
      },
      {
        id: 'vulnerable',
        name: 'Open the way',
        text: 'Power makes the next prayer against its target deal 25% more damage.'
      }
    ),
    pair(
      'stun',
      {
        id: 'ward',
        name: 'Shelter the break',
        text: 'Interrupting a windup with Stun grants 12 protection for 8 seconds.'
      },
      {
        id: 'silence',
        name: 'Quiet the helper',
        text: 'Stun prevents the carrier from healing allies for 5 seconds.'
      }
    ),
    pair(
      'sweep',
      { id: 'slow', name: 'Holding sweep', text: 'Sweep slows its targets for 3 seconds.' },
      {
        id: 'spread',
        name: 'Shared sign',
        text: 'Sweep spreads the primary target’s light mark to up to two nearby enemies outside the strike.'
      }
    ),
    pair(
      'whirlwind',
      {
        id: 'move',
        name: 'Travelling turn',
        text: 'Whirlwind moves a short distance in the starting direction; walls still block movement.'
      },
      {
        id: 'guard',
        name: 'Sheltered turn',
        text: 'During Whirlwind, block one nearby ordinary melee hit.'
      }
    )
  ];
  const allUpgrade = new Set(
    C.STRIKE_UPGRADES.flatMap(p => p.choices.map(c => p.kind + ':' + c.id))
  );
  function upgrades(g) {
    if (
      !g.player.strikeUpgrades ||
      typeof g.player.strikeUpgrades !== 'object' ||
      Array.isArray(g.player.strikeUpgrades)
    )
      g.player.strikeUpgrades = {};
    for (const [kind, id] of Object.entries(g.player.strikeUpgrades))
      if (!allUpgrade.has(kind + ':' + id)) delete g.player.strikeUpgrades[kind];
    return g.player.strikeUpgrades;
  }
  G.strikeUpgrades = function () {
    const selected = upgrades(this);
    return C.STRIKE_UPGRADES.map(p => ({
      ...p,
      selected: selected[p.kind] || null,
      unlocked: this.player.level >= p.level,
      choices: p.choices.map(c => ({ ...c }))
    }));
  };
  G.canChangeStrikeUpgrade = function () {
    return (
      this.area === 'village' &&
      this.player.hp > 0 &&
      !this.enemies.some(e => e.hp > 0 && e.active && dist(e, this.player) < 8) &&
      this.npcs.some(n => n.npc === 'hester' && dist(n, this.player) < 5)
    );
  };
  G.selectStrikeUpgrade = function (kind, id) {
    const data = C.STRIKE_UPGRADES.find(v => v.kind === kind);
    if (
      !data ||
      !data.choices.some(c => c.id === id) ||
      this.player.level < data.level ||
      !this.canChangeStrikeUpgrade()
    )
      return false;
    upgrades(this)[kind] = id;
    this.emit('changed');
    this.emit('save');
    return true;
  };
  const selected = (g, k, id) => upgrades(g)[k] === id;
  const questDefs = [
    {
      id: 'ab_portion',
      title: 'One portion more',
      giver: 'nella',
      area: 'ab_hospice',
      done: 'ab_portion_done',
      hint: g =>
        !g.flags.ab_portion
          ? 'Ask Nella about the extra portion.'
          : !g.flags.ab_portion_clue
            ? 'Ask Hester about the repaired gate or Tomas about the song.'
            : 'Speak to Eda in the House of the Unquiet. Choose how to resolve her brother’s condition.',
      target: g =>
        !g.flags.ab_portion
          ? 'npc:nella'
          : !g.flags.ab_portion_clue
            ? 'npc:hester'
            : 'npc:ab_family'
    },
    {
      id: 'ab_names',
      title: 'Names of the wards',
      giver: 'mara',
      area: 'ab_hospice',
      done: 'ab_names_done',
      hint: g =>
        !g.flags.ab_register_one
          ? 'Read the first ward register in the house.'
          : !g.flags.ab_register_two
            ? 'Find the second register in the Fever Wards.'
            : !g.flags.ab_patient_one
              ? 'Identify the patient in the first ward.'
              : 'Identify the patient in the Fever Wards.',
      target: g =>
        !g.flags.ab_register_one
          ? 'object:ab-register-one'
          : !g.flags.ab_register_two
            ? 'object:ab-register-two'
            : !g.flags.ab_patient_one
              ? 'object:ab-patient-one'
              : 'object:ab-patient-two'
    },
    {
      id: 'ab_fever',
      title: 'The borrowed fever',
      giver: 'mara',
      area: 'ab_hospice',
      done: 'ab_fever_done',
      hint: g =>
        !g.flags.ab_fever_inlet
          ? 'Close conduit Ⅰ in the first ward.'
          : !g.flags.ab_fever_drain
            ? 'Open conduit Ⅱ in the Fever Wards.'
            : 'Distribute the medicine in the Fever Wards.',
      target: g =>
        !g.flags.ab_fever_inlet
          ? 'object:ab-fever-inlet'
          : !g.flags.ab_fever_drain
            ? 'object:ab-fever-drain'
            : 'object:ab-medicine'
    },
    {
      id: 'ab_rite',
      title: 'The unanswered rite',
      giver: 'mara',
      area: 'ab_hospice_wards',
      done: 'ab_rite_done',
      hint: g => {
        const n = [1, 2, 3].find(i => !g.flags['ab_rite_' + ['one', 'two', 'three'][i - 1]]);
        return n
          ? 'Read the three parts of the rite in the Fever Wards. Part ' + n + ' remains.'
          : 'The rite is complete.';
      },
      target: g =>
        'object:ab-rite-' + (['one', 'two', 'three'].find(k => !g.flags['ab_rite_' + k]) || 'one')
    },
    {
      id: 'ab_keeper',
      title: 'The keeper’s debt',
      giver: 'mara',
      area: 'ab_hospice_vigil',
      done: 'ab_keeper_done',
      hint: g =>
        g.flags.ab_rite_done && g.flags.ab_register_one && g.flags.ab_register_two
          ? 'At the Keeper’s Vigil, complete the release or defeat the keeper.'
          : 'Read both registers and the three parts of the rite for a peaceful option, or face the keeper.',
      target: g =>
        g.flags.ab_rite_done && g.flags.ab_register_one && g.flags.ab_register_two
          ? 'object:ab-release-rite'
          : 'enemy:ab_keeper'
    },
    {
      id: 'ab_home',
      title: 'A room for the returned',
      giver: 'mara',
      area: 'village',
      done: 'ab_home_done',
      hint: g =>
        g.flags.ab_portion_done &&
        g.flags.ab_names_done &&
        g.flags.ab_fever_done &&
        g.flags.ab_keeper_done
          ? 'Report to Mara in Bellhollow.'
          : 'Resolve Eda’s choice, identify both patients, distribute medicine and settle the keeper’s debt.',
      target: g => 'npc:mara'
    },
    {
      id: 'ab_mine_quest',
      title: 'The names on the debt',
      giver: 'hester',
      area: 'ab_mine',
      done: 'ab_mine_done',
      hint: g =>
        !g.flags.ab_mine_open
          ? 'Ask Hester about the debtors’ mine.'
          : !g.flags.ab_mine_a
            ? 'Read the first debt record.'
            : !g.flags.ab_mine_b
              ? 'Read the second debt record.'
              : !g.flags.ab_mine_vent
                ? 'Open the mine ventilation.'
                : !g.flags.ab_overseer_dead
                  ? 'Defeat the Debt Overseer.'
                  : !g.flags.ab_mine_freed
                    ? 'Read the workers’ names aloud.'
                    : 'Report to Hester at the forge.',
      target: g =>
        !g.flags.ab_mine_open || g.flags.ab_mine_freed
          ? 'npc:hester'
          : !g.flags.ab_mine_a
            ? 'object:ab-mine-ledger-a'
            : !g.flags.ab_mine_b
              ? 'object:ab-mine-ledger-b'
              : !g.flags.ab_mine_vent
                ? 'object:ab-mine-vent'
                : !g.flags.ab_overseer_dead
                  ? 'enemy:ab_overseer'
                  : 'object:ab-mine-free'
    },
    {
      id: 'ab_road_quest',
      title: 'The road to shelter',
      giver: 'rowan',
      area: 'ab_road',
      done: 'ab_road_done',
      hint: g =>
        !g.flags.ab_road_open
          ? 'Ask Rowan about the pilgrims’ road.'
          : !g.flags.ab_escort_started
            ? 'Find Sela on the pilgrims’ road.'
            : !g.flags.ab_bandit_dead
              ? 'Keep Sela safe and defeat the Road Collector.'
              : 'Lead Sela to the road shelter and examine the sign.',
      target: g =>
        !g.flags.ab_road_open
          ? 'npc:rowan'
          : !g.flags.ab_escort_started
            ? 'npc:ab_pilgrim'
            : !g.flags.ab_bandit_dead
              ? 'enemy:ab_bandit'
              : 'object:ab-road-shelter'
    },
    {
      id: 'ab_garden_quest',
      title: 'The garden of memories',
      giver: 'rowan',
      area: 'ab_garden',
      done: 'ab_garden_done',
      hint: g =>
        !g.flags.ab_garden_open
          ? 'Ask Rowan about the garden.'
          : ![1, 2, 3].every(i => g.flags['ab_memory_' + i])
            ? 'Return the three memories in the garden.'
            : !g.flags.ab_roots_open
              ? 'Unbind the living roots.'
              : !g.flags.ab_gardener_dead
                ? 'Face the Memory Gardener.'
                : 'Ask the seed for its promise.',
      target: g =>
        !g.flags.ab_garden_open
          ? 'npc:rowan'
          : ![1, 2, 3].every(i => g.flags['ab_memory_' + i])
            ? 'object:ab-memory-' + [1, 2, 3].find(i => !g.flags['ab_memory_' + i])
            : !g.flags.ab_roots_open
              ? 'object:ab-garden-roots'
              : !g.flags.ab_gardener_dead
                ? 'enemy:ab_gardener'
                : 'object:ab-garden-seed'
    },
    {
      id: 'ab_abbey_quest',
      title: 'The cost of miracles',
      giver: 'tomas',
      area: 'ab_abbey',
      done: 'ab_abbey_done',
      hint: g =>
        !g.flags.ab_abbey_open
          ? 'Ask Tomas about the abbey.'
          : ![1, 2, 3].every(i => g.flags['ab_account_' + i])
            ? 'Read all three miracle accounts.'
            : 'Read the accounts at the hearing or defeat the prioress, then report to Tomas.',
      // Review S-08: Tomas takes the accounts only when all three are read, so an
      // unread account comes before him even after the prioress has fallen.
      target: g =>
        !g.flags.ab_abbey_open
          ? 'npc:tomas'
          : ![1, 2, 3].every(i => g.flags['ab_account_' + i])
            ? 'object:ab-account-' + [1, 2, 3].find(i => !g.flags['ab_account_' + i])
            : g.flags.ab_abbey_settled
              ? 'npc:tomas'
              : 'object:ab-hearing'
    }
  ];
  C.AFTERBELL_QUESTS = questDefs.map(({ hint, target, ...q }) => ({ ...q }));
  function complete(g, flag, title, text, xp = 35, item) {
    if (g.flags[flag]) return false;
    g.flag(flag);
    if (item) g.acquire(item);
    g.addNote(title, text);
    g.reward(title, text, xp);
    return true;
  }
  function status(g, q) {
    if (g.flags[q.done]) return 'complete';
    if (
      !g.flags.saintDefeated &&
      (!g.flags.st_wards_open ||
        !['ab_portion', 'ab_names', 'ab_fever', 'ab_rite', 'ab_keeper', 'ab_home'].includes(q.id))
    )
      return 'locked';
    // Review S-04: before the bell Mara offers the wards only once the pact is read
    // (story-dialogue.js); until then nobody can start this, so it is not on offer.
    if (!g.flags.ab_started)
      return q.id === 'ab_portion' && (g.flags.saintDefeated || g.flags.pactInterpreted)
        ? 'available'
        : 'locked';
    if (
      ['ab_names', 'ab_fever', 'ab_rite', 'ab_keeper', 'ab_home'].includes(q.id) &&
      !g.flags.ab_portion
    )
      return 'locked';
    if (q.id === 'ab_portion' && !g.flags.ab_portion) return 'available';
    if (
      (q.id === 'ab_mine_quest' && !g.flags.ab_mine_open) ||
      (q.id === 'ab_road_quest' && !g.flags.ab_road_open) ||
      (q.id === 'ab_garden_quest' && !g.flags.ab_garden_open) ||
      (q.id === 'ab_abbey_quest' && !g.flags.ab_abbey_open)
    )
      return 'available';
    return 'active';
  }
  G.afterbellQuests = function () {
    return questDefs.map(q => ({
      id: q.id,
      title: q.title,
      giver:
        !this.flags.ab_started && q.id === 'ab_portion'
          ? C.NPCS.mara.name
          : C.NPCS[q.giver]?.name || q.giver,
      giverId: !this.flags.ab_started && q.id === 'ab_portion' ? 'mara' : q.giver,
      area: q.area,
      status: status(this, q),
      hint:
        !this.flags.ab_started && this.flags.saintDefeated
          ? 'Ask Mara what the village remembers after the Last Bell.'
          : !this.flags.ab_started
            ? 'Ask Mara where Corven’s patients are kept.'
            : q.hint(this),
      prerequisiteHint: this.flags.ab_started
        ? 'Ask Nella about the extra portion first.'
        : 'After the Last Bell, ask Mara about the returning memories.',
      reward:
        q.id === 'ab_portion'
          ? 'A family’s decision, experience and a changed household.'
          : q.id === 'ab_mine_quest'
            ? 'The Debtbreaker and help at the forge.'
            : q.id === 'ab_road_quest'
              ? 'Pilgrims’ Road Boots and a village merchant.'
              : q.id === 'ab_garden_quest'
                ? 'The Memory Seed.'
                : q.id === 'ab_abbey_quest'
                  ? 'Witness of the Wards.'
                  : 'Experience, records and the care of the wards.',
      tracked: this.flags.trackedAdventure === q.id
    }));
  };
  const oldQuests = G.adventureQuests;
  G.adventureQuests = function () {
    return [...oldQuests.call(this), ...this.afterbellQuests()];
  };
  const oldSummary = G.adventureSummary;
  G.adventureSummary = function () {
    const a = oldSummary.call(this),
      q = this.afterbellQuests();
    if (!this.flags.saintDefeated) return a;
    return {
      ...a,
      completed: a.completed + q.filter(x => x.status === 'complete').length,
      total: a.total + q.length,
      benefits: [
        ...a.benefits,
        ...(this.flags.ab_mine_done ? ['A freed worker helps Hester at the forge.'] : []),
        ...(this.flags.ab_road_done ? ['Sela’s road is open; Alda trades in Bellhollow.'] : []),
        ...(this.flags.ab_home_done ? ['The returned have a room and medicine in Bellhollow.'] : [])
      ]
    };
  };
  const oldTrack = G.trackAdventure;
  G.trackAdventure = function (id) {
    const q = questDefs.find(q => q.id === id);
    if (!q) return oldTrack.call(this, id);
    if (['locked', 'complete'].includes(status(this, q))) return false;
    this.flags.trackedAdventure = id;
    this.emit('changed');
    this.emit('save');
    return true;
  };
  function firstExit(g, target) {
    const queue = [{ id: g.area, first: null }],
      seen = new Set();
    while (queue.length) {
      const p = queue.shift();
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      if (p.id === target) return p.first ? g.objects.find(o => o.id === p.first) : null;
      for (const o of C.MAPS[p.id]?.objects || [])
        if (o.type === 'exit' && C.MAPS[o.to] && (!o.requires || g.flags[o.requires]))
          queue.push({ id: o.to, first: p.first || o.id });
    }
    return null;
  }
  function findGoal(g, ref) {
    const [kind, id] = ref.split(':');
    let found;
    if (kind === 'npc') found = g.npcs.find(o => o.npc === id);
    else if (kind === 'enemy') found = g.enemies.find(o => o.type === id && o.hp > 0);
    else found = g.objects.find(o => o.id === id);
    if (found) return found;
    const target = Object.values(C.MAPS).find(m =>
      kind === 'npc'
        ? m.actors.some(a => a.npc === id)
        : kind === 'enemy'
          ? m.actors.some(a => a.type === id)
          : m.objects.some(a => a.id === id)
    );
    return target ? firstExit(g, target.id) : null;
  }
  const oldObjective = G.objective;
  G.objective = function () {
    if (this.flags.saintDefeated && !this.flags.ab_started && !this.flags.trackedAdventure)
      return findGoal(this, 'npc:mara') || oldObjective.call(this);
    const q = questDefs.find(q => q.id === this.flags.trackedAdventure);
    if (!q || ['locked', 'complete'].includes(status(this, q))) return oldObjective.call(this);
    if (!this.flags.ab_started) return findGoal(this, 'npc:mara') || oldObjective.call(this);
    return findGoal(this, q.target(this)) || oldObjective.call(this);
  };
  const oldAreaQuest = G.areaQuest;
  G.areaQuest = function () {
    if (this.flags.saintDefeated && !this.flags.ab_started && !this.flags.trackedAdventure)
      return {
        title: 'After the bell',
        hint: () => 'Ask Mara what the villagers remember after the Last Bell.',
        adventure: true
      };
    const q = questDefs.find(q => q.id === this.flags.trackedAdventure);
    if (q && !['locked', 'complete'].includes(status(this, q)))
      return {
        title: q.title,
        hint: () => (!this.flags.ab_started ? 'Speak to Mara in Bellhollow.' : q.hint(this)),
        adventure: true
      };
    return oldAreaQuest?.call(this) || null;
  };
  const oldDialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = oldDialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint) => d.options.push({ label, action, hint, group: 'task' });
    if (id === 'mara' && f.saintDefeated && !f.ab_started)
      add('What do people remember after the bell?', () => {
        complete(
          g,
          'ab_started',
          'After the bell',
          'People remember the cost of the covenant. Nella knows of a household receiving one extra portion. Hester, Rowan and Tomas have news of the roads.',
          35
        );
        g.trackAdventure('ab_portion');
        return 'The silence has not ended every promise. Nella gives one family an extra portion each night. Ask her first. Hester, Rowan and Tomas have also heard from the roads.';
      });
    if (
      id === 'mara' &&
      f.ab_started &&
      f.ab_portion_done &&
      f.ab_names_done &&
      f.ab_fever_done &&
      f.ab_keeper_done &&
      !f.ab_home_done
    )
      add('The wards are safe. Bellhollow can receive the returned.', () => {
        complete(
          g,
          'ab_home_done',
          'A room for the returned',
          'Mara has opened a room for those returning from the wards. Visit the southern house and the pilgrim’s room at the inn.',
          90,
          'ab_ring'
        );
        updateRecoveryVillage(g);
        return 'They will have a room and a choice. Your own room is upstairs at the inn. I have left a chest and table there for your travels.';
      });
    if (id === 'mara' && f.ab_home_done)
      add(
        'How are the people from the wards?',
        () =>
          'They share the southern house. We ask each person before treating them. Some sleep; some want to go home. The food is counted with their names, never in place of them.'
      );
    if (id === 'nella' && f.ab_started && !f.ab_portion)
      add('Tell me about the extra portion.', () => {
        complete(
          g,
          'ab_portion',
          'One portion more',
          'Ask Hester about the repaired gate or Tomas about the song. The house lies on the northern burial road.',
          20
        );
        return 'Eda collects four portions for three living people. Hester repaired the cemetery gate after someone used it at night. Tomas heard the same household sing a burial song. Ask either of them before going to the House of the Unquiet.';
      });
    if (id === 'nella' && f.ab_portion_done)
      add(
        'What became of Eda’s household?',
        () =>
          ({
            release:
              'They eat together with one place left empty. Eda chose the hour of the farewell.',
            cure: 'Mara visits Eda’s brother each morning. He chooses whether to take the medicine.',
            sustain:
              'Eda promised to speak openly about the blood rite. The household still needs help, and we will keep count of the cost.'
          })[f.ab_portion_choice] || 'We take food to the household.'
      );
    if ((id === 'hester' || id === 'tomas') && f.ab_portion && !f.ab_portion_clue)
      add(
        id === 'hester' ? 'Ask about the repaired grave gate.' : 'Ask about the burial song.',
        () => {
          g.flag('ab_portion_clue', id);
          g.addNote(
            'The extra portion',
            id === 'hester'
              ? 'Hester saw Eda bring her brother home by the burial road. Eda asked her to repair the gate.'
              : 'Tomas heard a burial song answered from inside Eda’s house. He will not name the singer without permission.'
          );
          g.emit('save');
          return id === 'hester'
            ? 'Eda brought her brother home by the old burial road. His hands were cold. She asked me to fix the gate, and I did. Talk to her at the house.'
            : 'I heard Eda sing the farewell. Someone answered from inside. I will not name him for her. Ask Eda at the house.';
        }
      );
    if (id === 'hester' && f.ab_started && f.saintDefeated && !f.ab_mine_open)
      add('Ask about the debtors’ mine.', () => {
        complete(
          g,
          'ab_mine_open',
          'The names on the debt',
          'Find two records, open the ventilation and free the dead workers in the mine south of the quarry.',
          20
        );
        return 'They died owing wages to the monastery. Someone made the debt continue after death. The mine road leaves the quarry to the south. Bring me their names, and open the air before anyone goes below.';
      });
    if (id === 'hester' && f.ab_mine_freed && !f.ab_mine_done)
      add('The workers are free. Here are their names.', () => {
        complete(
          g,
          'ab_mine_done',
          'The debt is ended',
          'One of the freed workers comes to help at Hester’s forge.',
          90,
          'ab_mine_mace'
        );
        updateRecoveryVillage(g);
        return 'I will set their names beside the forge. One worker is fit enough to help me make handles again. Take the mace made from the overseer’s broken chain.';
      });
    if (id === 'hester' && f.ab_mine_done)
      add(
        'How is the forge after the mine?',
        () =>
          'A freed worker shapes the handles. We have begun making tools for the households as well as weapons.'
      );
    if (id === 'rowan' && f.ab_started && f.saintDefeated && !f.ab_road_open)
      add('Ask about the pilgrims’ road.', () => {
        complete(
          g,
          'ab_road_open',
          'The road to shelter',
          'Find Sela, clear the collector and guide her to the road shelter.',
          20
        );
        return 'Sela stayed behind on the southern road. Walk with her to the shelter. The road collector is between them. If Sela falls, speak to her again and try from where she recovers.';
      });
    if (id === 'rowan' && f.ab_started && f.saintDefeated && !f.ab_garden_open)
      add('Ask about the garden beyond the wood.', () => {
        complete(
          g,
          'ab_garden_open',
          'The garden of memories',
          'Find the three memories, unbind the roots and face the gardener.',
          20
        );
        return 'Before Thalen, people here prayed to an older harvest god. It died with the last of its worshippers, and its garden kept growing without it. Something tends it now. The Memory Gardener takes what mourners cannot bear, and it has started taking what they never offered. Three memories were taken without permission. Return each to its owner before asking the seed for anything. The path leaves the southern edge of the wood.';
      });
    if (id === 'tomas' && f.ab_started && f.saintDefeated && !f.ab_abbey_open)
      add('Ask about the abbey’s miracles.', () => {
        complete(
          g,
          'ab_abbey_open',
          'The cost of miracles',
          'Read three accounts in the eastern abbey. Sister Vale can explain their hidden column.',
          20
        );
        return 'There are two columns in each account. One names the person healed. The other records who carried the sickness. Sister Vale kept the books. The abbey lies east of the high road.';
      });
    if (id === 'tomas' && f.ab_confession === 'kept' && !f.ab_abbey_done)
      add(
        'Tell Tomas the donor’s name from Sister Vale’s confidence.',
        () => {
          if (f.ab_confession !== 'kept') return 'The confidence has already been disclosed.';
          g.flag('ab_confession', 'revealed');
          g.flag('ab_account_3');
          g.addNote(
            'A confidence disclosed',
            'Tomas records the donor’s name as testimony. Sister Vale did not consent to its disclosure.'
          );
          g.emit('save');
          return 'I can identify the third account from that name. I will enter the testimony. Sister Vale should hear from you that you shared what she told you in confidence.';
        },
        'This records the third account and breaks your promise to Sister Vale.'
      );
    if (
      id === 'tomas' &&
      f.ab_abbey_settled &&
      [1, 2, 3].every(i => f['ab_account_' + i]) &&
      !f.ab_abbey_done
    )
      add('The abbey accounts are open.', () => {
        complete(
          g,
          'ab_abbey_done',
          'The cost is named',
          'Tomas copies both columns so every household can read the record.',
          90,
          'ab_abbey_focus'
        );
        return 'I will copy both columns. A miracle can be remembered without hiding who paid for it. Take this reliquary. Its record should travel with you.';
      });
    if (id === 'ab_family') {
      d.text =
        reply ||
        (f.ab_portion_done
          ? {
              release:
                'My brother is at rest. We kept the place at the table until everyone had said goodbye.',
              cure: 'He rests upstairs and speaks when he wishes. We ask before each treatment.',
              sustain:
                'He is still here. We will keep the blood ledger open for everyone affected to see.'
            }[f.ab_portion_choice]
          : C.NPCS.ab_family.intro);
      if (f.ab_portion && f.ab_portion_clue && !f.ab_portion_done) {
        add('Ask him whether he wants to rest.', () => {
          if (f.ab_portion_done) return 'The household has already made its choice.';
          g.flag('ab_portion_choice', 'release');
          complete(
            g,
            'ab_portion_done',
            'A willing farewell',
            'Eda’s brother chose to rest; his family had time to say goodbye.',
            70,
            'ab_bell'
          );
          return 'He asks us to sit with him until the candle is out. Then he gives the word, and the binding comes away. I will remember what he chose.';
        });
        if (!f.ab_family_cure_promise)
          add('Promise to search for another treatment.', () => {
            g.flag('ab_family_cure_promise');
            g.addNote(
              'Eda’s request',
              'Complete the medicine and unanswered rite in the wards, then return to Eda.'
            );
            g.emit('save');
            return 'Then I will ask him to wait. Mara says the medicine and the release words might separate the binding from his will. Please bring both.';
          });
        if (f.ab_family_cure_promise && f.ab_fever_done && f.ab_rite_done)
          add('Use the medicine and the release words he accepted.', () => {
            if (f.ab_portion_done || !f.ab_fever_done || !f.ab_rite_done)
              return 'The household is not ready for that treatment.';
            g.flag('ab_portion_choice', 'cure');
            complete(
              g,
              'ab_portion_done',
              'A choice to recover',
              'Eda’s brother accepted medicine and the words that released his binding.',
              85,
              'ab_bell'
            );
            return 'He asks for the medicine himself. He is weak, but his answer is his own. We will not decide the rest for him.';
          });
        add('Help the family continue the blood rite with an open ledger.', () => {
          if (f.ab_portion_done) return 'The household has already made its choice.';
          g.flag('ab_portion_choice', 'sustain');
          complete(
            g,
            'ab_portion_done',
            'A debt named aloud',
            'Eda’s household continues the rite while recording the blood freely given and its cost.',
            55,
            'ab_bell'
          );
          return 'We will record every offering and ask each donor. I cannot promise this will always be enough. You have made us name the price.';
        });
      } else if (!f.ab_portion_clue && !f.ab_portion_done)
        add(
          'Ask about the fourth place.',
          () =>
            'I need to know why you are asking. Speak to Nella, then ask Hester or Tomas what they know.'
        );
    }
    if (id === 'ab_pilgrim') {
      d.text =
        reply ||
        (f.ab_road_done
          ? 'We reached the shelter. Alda will take the first wagon to Bellhollow.'
          : C.NPCS.ab_pilgrim.intro);
      if (f.ab_road_open && !f.ab_road_done && !f.ab_escort_started)
        add('Walk with me. We will reach the shelter.', () => {
          g.flag('ab_escort_started');
          g.flags.ab_escort_health = 60;
          g.emit('save');
          return 'I will stay close. If I fall behind, wait for me. Clear the collector, then use the shelter sign when I am beside you.';
        });
      if (f.ab_escort_started && !f.ab_road_done)
        add(
          'Stay close and follow me.',
          () => 'I am following. Clear the collector and stand with me by the shelter sign.'
        );
    }
    if (id === 'ab_abbess') {
      d.text = reply || C.NPCS.ab_abbess.intro;
      add(
        'Why are there two columns?',
        () =>
          'Every recovery has another name beside it. Read all three accounts. The hearing lectern can release the prioress if the complete record is spoken.'
      );
      if (!f.ab_confession)
        add(
          'I will keep the donor’s name private.',
          () => {
            g.flag('ab_confession', 'kept');
            g.addNote(
              'A private confidence',
              'Sister Vale identified a donor in confidence. Keeping the promise leaves the third written account to be found in the abbey.'
            );
            g.emit('save');
            return 'The donor was Alda Reed. I have not written her name in the public copy. Please leave the choice of telling her story to her.';
          },
          'You promise not to disclose the name.'
        );
      if (f.ab_confession === 'revealed')
        add(
          'I told Tomas the donor’s name.',
          () =>
            'I asked you to keep that confidence. The account is complete, but Alda should have decided whether her name appeared in it. I will speak to her myself.'
        );
      if (f.ab_confession === 'kept')
        add(
          'Your confidence remains private.',
          () =>
            'Thank you. The third written account is in the far room. It records the cost without requiring you to use her name.'
        );
      if (f.ab_abbey_settled)
        add(
          'The hearing is over.',
          () => 'Both columns will remain in the public record. Tell Tomas what was decided.'
        );
    }
    if (id === 'ab_miner')
      add(
        'What will you do now?',
        () =>
          'Hester pays for each handle. When my shift ends I leave the hammer here. I am still learning to stop working.'
      );
    if (id === 'ab_merchant' && !reply && f.ab_abbey_done && f.ab_confession)
      d.text =
        f.ab_confession === 'revealed'
          ? 'My name is in the abbey record now. Sister Vale told me you were the one who gave it. I am not angry. I wanted to be the one who said it.'
          : 'Sister Vale says someone kept my name out of the abbey book. I paid for a stranger’s fever once. I would do it again. I would only like to be asked.';
    if (
      id === 'mara' &&
      f.ab_mine_done &&
      f.ab_road_done &&
      f.ab_garden_done &&
      f.ab_abbey_done &&
      !f.ab_epilogue
    )
      add('The roads are quiet. Every account is open.', () => {
        complete(
          g,
          'ab_epilogue',
          'What Bellhollow remembers',
          'Mara reads the names from the mine, the road, the garden and the abbey aloud at the market square.',
          60
        );
        g.emit('save');
        return (
          'Sit with me a moment. The miners’ names hang beside Hester’s forge. Sela’s road brings Alda every week. The garden gave back what it took, and the abbey copies both columns now. ' +
          (f.st_ending === 'command'
            ? 'The bell still rings at your word, and people still come. That is why the asking matters. The village will be saved when people here can refuse you and still be treated.'
            : 'I used to think the village was saved the night the bell went quiet. It was not. It was saved when people here started asking each other first.')
        );
      });
    if (id === 'ab_merchant' && f.ab_road_done)
      add('Show me your road goods.', () => {
        g.emit('screen', { id: 'shop' });
        return null;
      });
    return d;
  };
  G.useRoadShrine = function () {
    const domain = this.flags.ab_shrine_domain,
      p = this.player;
    if (!C.DOMAINS[domain]) return false;
    if (domain === 'blood') {
      if (p.faith < 10) {
        this.toast('The blood shrine asks devotion', 'You need 10 devotion to use it.', true);
        return false;
      }
      p.faith -= 10;
      p.hp = Math.min(this.maxHP(), p.hp + 35);
    } else {
      p.hp = Math.min(this.maxHP(), p.hp + (domain === 'shadow' ? 15 : 25));
      if (domain === 'light') {
        p.ward = Math.max(p.ward, 10);
        p.wardTime = 8;
      }
      if (domain === 'nature') p.root = 0;
      if (domain === 'shadow') this.decoys.push({ x: p.x + 0.5, y: p.y + 0.5, life: 4 });
    }
    this.sound('heal');
    this.fx.push({
      type: 'mend',
      x: p.x,
      y: p.y,
      domain,
      life: 0.8,
      total: 0.8,
      color: C.DOMAINS[domain].color,
      r: 2
    });
    this.toast('The travellers’ shrine', C.DOMAINS[domain].god + ' answers your visit.');
    this.emit('changed');
    this.emit('save');
    return true;
  };
  G.dedicateRoadShrine = function (domain) {
    if (
      this.area !== 'ab_road' ||
      this.flags.ab_shrine_domain ||
      !C.DOMAINS[domain] ||
      !this.player.unlocked.includes(domain)
    )
      return false;
    if (domain === 'blood' && this.player.faith < 10) {
      this.toast(
        'The blood shrine asks devotion',
        'You need 10 devotion to dedicate and use it.',
        true
      );
      return false;
    }
    this.flags.ab_shrine_domain = domain;
    this.addNote(
      'The travellers’ shrine',
      'The roadside shrine is dedicated to ' +
        C.DOMAINS[domain].god +
        '. Travellers may pray there freely.'
    );
    this.emit('save');
    return this.useRoadShrine();
  };
  function safeWork(g, o) {
    if (g.enemies.some(e => e.hp > 0 && dist(e, o) < 4 && g.los(o, e))) {
      g.toast(
        'The work is interrupted',
        'Clear the enemies close to the worksite before continuing.',
        true
      );
      return false;
    }
    return true;
  }
  function peaceful(g, type, flag, choice) {
    const e = g.enemies.find(e => e.type === type && e.hp > 0);
    if (e) {
      g.cancelCast(e);
      g.enemies = g.enemies.filter(x => x !== e);
      const ws = g.worldState();
      if (!ws.dead.includes(e.id)) ws.dead.push(e.id);
      g.fx.push({ type: 'ring', x: e.x, y: e.y, r: 3, life: 1, total: 1, color: '#dac998' });
    }
    g.flag(flag);
    g.flag(flag + '_choice', choice);
    g.emit('save');
  }
  function completedPatients(g) {
    if (g.flags.ab_patient_one && g.flags.ab_patient_two)
      complete(
        g,
        'ab_names_done',
        'Names of the wards',
        'Both patients have been identified. Their records remain with Mara.',
        50,
        'ab_balm'
      );
  }
  C.extendGame('interact', 'afterbell', function (next, o) {
    if (!o?.abAction) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const f = this.flags,
      a = o.abAction;
    if (a === 'stash') {
      this.emit('screen', { id: 'ab_stash' });
      return true;
    }
    if (a === 'map_table') {
      const done = this.afterbellQuests()
        .filter(q => q.status === 'complete')
        .map(q => q.title);
      this.emit('text', {
        title: 'The map table',
        text: done.length
          ? 'Your marked journeys: ' +
            done.join('; ') +
            '. Open the journal to follow an unfinished request.'
          : 'A map of the roads. Open your journal to follow a request and mark its destination.'
      });
      return true;
    }
    if (a === 'relic_shelf') {
      const relics = [
          ['ab_balm', ['ab_names_done']],
          ['ab_bell', ['ab_portion_done']],
          ['ab_ring', ['ab_keeper_done', 'ab_home_done']],
          ['ab_mine_mace', ['ab_mine_done']],
          ['ab_road_boots', ['ab_road_done']],
          ['ab_garden_amulet', ['ab_garden_done']],
          ['ab_abbey_focus', ['ab_abbey_done']]
        ],
        stored = Array.isArray(f.ab_stash) ? f.ab_stash : [],
        equipped = Object.values(this.player.equipment || {});
      const found = relics.filter(
        ([id, flags]) =>
          C.ITEMS[id] &&
          (this.inventory.includes(id) ||
            stored.includes(id) ||
            equipped.includes(id) ||
            flags.some(flag => f[flag]))
      );
      const text = found.length
        ? found
            .map(([id]) => {
              const item = C.ITEMS[id],
                location = equipped.includes(id)
                  ? 'equipped'
                  : stored.includes(id)
                    ? 'in your chest'
                    : this.inventory.includes(id)
                      ? 'carried'
                      : 'remembered';
              return (
                item.name +
                ' (' +
                location +
                ')' +
                (item.desc ? ': ' + item.desc.replace(/[.!?]+$/, '') : '') +
                '.'
              );
            })
            .join('\n\n')
        : 'The shelf awaits the relics and stories you bring back from your travels.';
      this.emit('text', { title: 'The shelf of relics', text });
      return true;
    }
    if (a === 'vow') {
      if (f.ab_vow_fulfilled) {
        this.emit('text', {
          title: 'The pilgrim’s vow',
          text: 'Sela reached the shelter. Your promise is recorded.'
        });
        return true;
      }
      if (f.ab_vow_active) {
        this.emit('text', {
          title: 'The pilgrim’s vow',
          text: 'Protect Sela on the road to the shelter. Return here after the journey.'
        });
        return true;
      }
      if (f.ab_road_done) {
        if (!f.ab_vow_fulfilled)
          complete(
            this,
            'ab_vow_fulfilled',
            'A promise kept',
            'Sela reached the shelter. Your vow is recorded in the room.',
            30
          );
        else
          this.emit('text', {
            title: 'The pilgrim’s vow',
            text: 'Sela reached the shelter. The promise is recorded.'
          });
        return true;
      }
      complete(
        this,
        'ab_vow_active',
        'The roadward vow',
        'Protect Sela on the pilgrims’ road. Return to this book after she reaches the shelter.',
        0
      );
      return true;
    }
    if (a === 'returners') {
      this.emit('text', {
        title: 'The returned',
        text: 'The household from the wards now has medicine, food and a place to decide where to go next.'
      });
      return true;
    }
    if (a === 'road_shrine_use') return false;
    if (!f.ab_started) {
      this.toast(
        'A story remains unheard',
        this.flags.st_wards_open
          ? 'Ask Mara about treating the patients without Corven.'
          : 'After the Last Bell, ask Mara about the returning memories.',
        true
      );
      return false;
    }
    if (a === 'portion') {
      this.emit('text', {
        title: 'A place set for one more',
        text: 'A bowl is still warm. Ask Eda what her brother wants before deciding what the household should do.'
      });
      return true;
    }
    if (a === 'flag') {
      if (f[o.flag]) {
        this.emit('text', { title: o.label, text: o.note });
        return true;
      }
      complete(this, o.flag, o.label, o.note, 20);
      return true;
    }
    if (a === 'patient') {
      if (!f.ab_register_one || !f.ab_register_two) {
        this.toast(
          'The record is incomplete',
          'Read both ward registers before identifying either patient.',
          true
        );
        return false;
      }
      if (f['injured_' + o.flag] && !f.ab_fever_done) {
        this.toast(
          'The patient needs medicine',
          'Turn both fever controls and distribute the medicine before returning.',
          true
        );
        return false;
      }
      if (!safeWork(this, o)) return false;
      complete(
        this,
        o.flag,
        'A patient identified',
        'The person’s name and wishes are recorded in both ward registers.',
        20
      );
      completedPatients(this);
      return true;
    }
    if (a === 'valve') {
      if (o.step === 2 && !f.ab_fever_inlet) {
        this.toast('Close the inlet first', 'Control Ⅰ is in the House of the Unquiet.', true);
        return false;
      }
      if (!safeWork(this, o)) return false;
      complete(
        this,
        o.flag,
        o.label,
        o.step === 1
          ? 'Continue to control Ⅱ in the Fever Wards.'
          : 'The conduit is drained. The medicine can be distributed.',
        20
      );
      this.sound('gear');
      return true;
    }
    if (a === 'medicine') {
      if (!f.ab_fever_inlet || !f.ab_fever_drain) {
        this.toast(
          'The conduit still carries fever',
          'Close control Ⅰ, then drain control Ⅱ.',
          true
        );
        return false;
      }
      if (!safeWork(this, o)) return false;
      complete(
        this,
        'ab_fever_done',
        'The borrowed fever',
        'The medicine is distributed. Return to the patients and ask for their names.',
        55
      );
      return true;
    }
    if (a === 'rite') {
      if (!safeWork(this, o)) return false;
      complete(this, o.flag, o.label, 'A part of the release rite is recorded.', 15);
      if (['one', 'two', 'three'].every(k => f['ab_rite_' + k]))
        complete(
          this,
          'ab_rite_done',
          'The unanswered rite',
          'The name, the farewell and the open door form a release without taking another will.',
          55
        );
      return true;
    }
    if (a === 'release_keeper') {
      if (!f.ab_rite_done || !f.ab_register_one || !f.ab_register_two) {
        this.toast(
          'The release is incomplete',
          'Read both registers and all three parts of the rite first.',
          true
        );
        return false;
      }
      if (!f.ab_keeper_done) {
        peaceful(this, 'ab_keeper', 'ab_keeper_done', 'released');
        this.reward(
          'The keeper is released',
          'The completed rite ends the keeper’s service without another death.',
          90
        );
        this.acquire('ab_ring');
      }
      return true;
    }
    if (a === 'support') {
      if (!safeWork(this, o)) return false;
      complete(
        this,
        'ab_support_safe',
        'The support is secured',
        'The damaged support no longer drops stone on the nearby floor.',
        25
      );
      return true;
    }
    if (a === 'cart') {
      if ((o.abCartReady || 0) > this.time) {
        this.toast('The cart is settling', 'Wait for the wheels to stop.', true);
        return false;
      }
      const p = this.player,
        face = Math.atan2(o.y - p.y, o.x - p.x),
        dx = Math.cos(face),
        dy = Math.sin(face);
      for (const e of this.enemies)
        if (e.hp > 0 && dist(e, o) < 3 && this.los(o, e)) {
          const a = Math.atan2(e.y - o.y, e.x - o.x) - face;
          if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.6) {
            this.hurtEnemy(e, this.damage() * 1.4, 'mace');
            if (!e.boss) this.stepEntity(e, dx * 0.5, dy * 0.5);
          }
        }
      const next = { x: o.x + dx * 1.2, y: o.y + dy * 1.2 };
      if (C.canStand(this.map, next.x, next.y)) {
        o.x = next.x;
        o.y = next.y;
      }
      o.abCartReady = this.time + 2;
      this.sound('gear');
      this.toast('The cart rolls', 'A cart can hit enemies in front of it.');
      return true;
    }
    if (a === 'mine_free') {
      if (!f.ab_mine_a || !f.ab_mine_b || !f.ab_mine_vent || !f.ab_overseer_dead) {
        this.toast(
          'The debt remains',
          'Read both records, open the air and defeat the overseer.',
          true
        );
        return false;
      }
      complete(
        this,
        'ab_mine_freed',
        'The workers are free',
        'Return their names to Hester at the forge.',
        50
      );
      return true;
    }
    if (a === 'shrine') {
      if (f.ab_shrine_domain) {
        this.useRoadShrine();
        return true;
      }
      this.emit('screen', { id: 'ab_shrine' });
      return true;
    }
    if (a === 'shelter') {
      const escort = this.npcs.find(n => n.npc === 'ab_pilgrim');
      if (!f.ab_escort_started || !escort || dist(escort, o) > 5 || !f.ab_bandit_dead) {
        this.toast(
          'The shelter is not ready',
          'Clear the collector and bring Sela beside the shelter sign.',
          true
        );
        return false;
      }
      complete(
        this,
        'ab_road_done',
        'The road to shelter',
        'Sela reached the shelter. Alda will open a small stall in Bellhollow.',
        90,
        'ab_road_boots'
      );
      if (f.ab_vow_active)
        complete(
          this,
          'ab_vow_fulfilled',
          'A promise kept',
          'Sela reached the shelter in your care.',
          30
        );
      return true;
    }
    if (a === 'memory') {
      if (!safeWork(this, o)) return false;
      const text = o.memory || 'A memory is returned to the person who gave it.';
      complete(this, o.flag, o.label, text, 20);
      this.emit('text', { title: o.label, text });
      return true;
    }
    if (a === 'roots') {
      if (![1, 2, 3].every(i => f['ab_memory_' + i])) {
        this.toast('The roots hold', 'Return all three memories before unbinding the roots.', true);
        return false;
      }
      complete(
        this,
        'ab_roots_open',
        'The roots are unbound',
        'The seed can now be approached without taking another memory.',
        25
      );
      gardenGate(this, false);
      this.sound('roots');
      return true;
    }
    if (a === 'garden_seed') {
      if (!f.ab_roots_open || !f.ab_gardener_dead) {
        this.toast(
          'The seed is still guarded',
          'Return the memories, unbind the roots and face the gardener.',
          true
        );
        return false;
      }
      complete(
        this,
        'ab_garden_done',
        'A freely given seed',
        'The seed remains in the garden; its gift is a promise carried by choice.',
        90,
        'ab_garden_amulet'
      );
      return true;
    }
    if (a === 'abbey_hearing') {
      if (![1, 2, 3].every(i => f['ab_account_' + i])) {
        this.toast(
          'The accounts are incomplete',
          'Find all three accounts before the hearing.',
          true
        );
        return false;
      }
      if (!f.ab_abbey_settled) {
        peaceful(this, 'ab_prioress', 'ab_abbey_settled', 'hearing');
        this.reward(
          'The complete account',
          'Both columns are read aloud. Report to Tomas in Bellhollow.',
          80
        );
      }
      return true;
    }
    return false;
  });
  // Carrying is limited to unequipped items. Instance definitions stay in lootState.
  G.storedItems = function () {
    if (!Array.isArray(this.flags.ab_stash)) this.flags.ab_stash = [];
    this.flags.ab_stash = this.flags.ab_stash.filter(
      (id, i, a) =>
        typeof id === 'string' && C.ITEMS[id] && a.indexOf(id) === i && !this.inventory.includes(id)
    );
    return this.flags.ab_stash;
  };
  G.storeItem = function (id) {
    if (
      this.area !== 'pilgrim_room' ||
      !this.inventory.includes(id) ||
      Object.values(this.player.equipment).includes(id)
    )
      return false;
    const stash = this.storedItems();
    this.inventory = this.inventory.filter(x => x !== id);
    stash.push(id);
    this.emit('changed');
    this.emit('save');
    return true;
  };
  G.takeStoredItem = function (id) {
    if (this.area !== 'pilgrim_room') return false;
    const stash = this.storedItems(),
      i = stash.indexOf(id);
    if (i < 0 || !C.ITEMS[id]) return false;
    stash.splice(i, 1);
    this.inventory.push(id);
    this.emit('changed');
    this.emit('save');
    return true;
  };
  const oldAcquire = G.acquire;
  G.acquire = function (id) {
    if (this.storedItems().includes(id)) return;
    return oldAcquire.call(this, id);
  };
  const oldStock = G.shopStock;
  G.shopStock = function () {
    const stock = oldStock.call(this);
    if (
      this.flags.ab_road_done &&
      !this.inventory.includes('ab_merchant_ring') &&
      !this.storedItems().includes('ab_merchant_ring') &&
      !this.lootState.shop.sold.includes('ab_merchant_ring')
    ) {
      C.ITEMS.ab_merchant_ring.buyPrice = 75;
      stock.push('ab_merchant_ring');
    }
    return stock;
  };
  const oldKill = G.kill;
  G.kill = function (e) {
    const already = this.worldState().dead.includes(e.id);
    const result = oldKill.call(this, e);
    if (already) return result;
    const flag = {
      ab_keeper: 'ab_keeper_done',
      ab_overseer: 'ab_overseer_dead',
      ab_bandit: 'ab_bandit_dead',
      ab_gardener: 'ab_gardener_dead',
      ab_prioress: 'ab_abbey_settled'
    }[e.type];
    if (flag) {
      this.flag(flag);
      if (e.type === 'ab_keeper') {
        this.flag('ab_keeper_done_choice', 'combat');
        this.acquire('ab_ring');
      }
      if (e.type === 'ab_prioress') this.flag('ab_abbey_settled_choice', 'combat');
      this.toast(
        C.bosses[e.type].name + ' defeated',
        e.type === 'ab_keeper'
          ? 'Return to the wards and finish the patients’ care.'
          : e.type === 'ab_prioress'
            ? [1, 2, 3].every(i => this.flags['ab_account_' + i])
              ? 'The accounts still deserve a public hearing. Report to Tomas.'
              : 'The accounts still deserve a public hearing. Read the rest, then report to Tomas.'
            : 'Continue the local request.'
      );
      this.emit('save');
    }
    return result;
  };
  function gardenGate(g, close) {
    const m = g.map;
    if (!m.procedural) return;
    if (!close) {
      for (const c of m._abRootCells || []) m.grid[c.y][c.x] = c.old;
      m._abRootCells = [];
      m._abRootSet = new Set();
      g.guideKey = '';
      return;
    }
    if (m._abRootCells?.length) return;
    const boss = m.actors.find(a => a.type === 'ab_gardener');
    if (!boss) return;
    const bx = Math.floor(boss.x),
      by = Math.floor(boss.y),
      essential = m.objects.filter(
        o => o.id === 'ab-garden-roots' || o.id.startsWith('ab-memory-')
      );
    const reachable = () => {
      const sx = Math.floor(m.spawn.x),
        sy = Math.floor(m.spawn.y),
        key = (x, y) => y * m.w + x,
        seen = new Set([key(sx, sy)]),
        q = [[sx, sy]];
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i];
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          const xx = x + dx,
            yy = y + dy,
            k = key(xx, yy);
          if (!seen.has(k) && C.canStand(m, xx + 0.5, yy + 0.5)) {
            seen.add(k);
            q.push([xx, yy]);
          }
        }
      }
      return o => seen.has(key(Math.floor(o.x), Math.floor(o.y)));
    };
    for (const radius of [3, 2, 4, 5, 6, 7]) {
      const cells = [];
      for (let dy = -radius; dy <= radius; dy++)
        for (let dx = -radius; dx <= radius; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === radius) {
            const x = bx + dx,
              y = by + dy;
            if (m.grid[y]?.[x] === 0) {
              cells.push({ x, y, old: 0 });
              m.grid[y][x] = 1;
            }
          }
      const can = reachable();
      if (
        cells.length &&
        !can(boss) &&
        essential.every(can) &&
        [...m.objects, ...m.actors].every(o => C.canStand(m, o.x, o.y))
      ) {
        m._abRootCells = cells;
        m._abRootSet = new Set(cells.map(c => c.x + ',' + c.y));
        g.guideKey = '';
        return;
      }
      for (const c of cells) m.grid[c.y][c.x] = c.old;
    }
  }
  function updateRecoveryVillage(g) {
    if (g.area !== 'village') return;
    if (g.flags.ab_mine_done && !g.npcs.some(n => n.npc === 'ab_miner'))
      g.npcs.push({ id: 'ab-miner', type: 'npc', npc: 'ab_miner', x: 53.5, y: 37.5 });
    if (g.flags.ab_home_done && !g.npcs.some(n => n.npc === 'ab_family'))
      g.npcs.push({ id: 'ab-family-home', type: 'npc', npc: 'ab_family', x: 40.5, y: 55.5 });
    if (g.flags.ab_road_done && !g.npcs.some(n => n.npc === 'ab_merchant'))
      g.npcs.push({ id: 'ab-merchant', type: 'npc', npc: 'ab_merchant', x: 50.5, y: 50.5 });
    if (g.flags.ab_home_done && !g.objects.some(o => o.id === 'ab-returners-house')) {
      const extra = {
        id: 'ab-returners-house',
        type: 'lore',
        x: 39.5,
        y: 54.5,
        label: 'House for the returned',
        abAction: 'returners'
      };
      if (C.canStand(g.map, extra.x, extra.y)) {
        g.objects.push(extra);
        g.map = {
          ...g.map,
          props: [...g.map.props, { type: 'torch', x: extra.x + 0.7, y: extra.y - 1 }],
          landmarks: [
            ...g.map.landmarks,
            { id: 'ab-returners-mark', name: 'Home for the returned', x: extra.x, y: extra.y }
          ]
        };
      }
    }
  }
  const oldLoadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    const result = oldLoadArea.call(this, id, notify);
    if (!result) return result;
    this._abCombat = { fastChain: 0, powerReady: false, serial: 0 };
    if (id === 'ab_garden') gardenGate(this, !this.flags.ab_roots_open);
    if (id === 'ab_hospice' && this.flags.ab_home_done)
      this.npcs = this.npcs.filter(n => n.npc !== 'ab_family');
    if (id === 'village') updateRecoveryVillage(this);
    if (id === 'ab_hospice' && !this.flags.ab_hospice_seen) {
      this.flags.ab_hospice_seen = true;
      this.addNote(
        'The unquiet wards',
        'Eda and the patients are not enemies. A wide mace strike or area prayer can injure a patient. If hurt, restore the medicine before identifying them.'
      );
      if (notify)
        this.toast(
          'The unquiet wards',
          'Do not strike the patient beds. Careless area attacks can injure the people inside.'
        );
    }
    return result;
  };
  const oldLoad = G.load;
  G.load = function (s) {
    const ok = oldLoad.call(this, s);
    if (ok) {
      upgrades(this);
      this.storedItems();
    }
    return ok;
  };
  function harmPatients(g, center, r, arc) {
    for (const o of g.objects.filter(
      o => o.abAction === 'patient' && !g.flags[o.flag] && dist(o, center) <= r && g.los(center, o)
    )) {
      if (arc) {
        const a = Math.atan2(o.y - center.y, o.x - center.x) - arc.face;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > arc.width) continue;
      }
      if (!g.flags['injured_' + o.flag]) {
        g.flag('injured_' + o.flag);
        g.toast(
          'A patient was hurt',
          'Complete the fever controls and give the medicine before identifying this patient.',
          true
        );
        g.emit('save');
      }
    }
  }
  const oldSkill = G.skill;
  G.skill = function (which) {
    const p = this.player,
      target = this.target(6),
      center = target
        ? { x: target.x, y: target.y }
        : { x: p.x + Math.cos(p.face) * 2, y: p.y + Math.sin(p.face) * 2 },
      domain = this.skillDomain(which),
      active = which === 1 || !!p.secondary;
    const ok = oldSkill.call(this, which);
    if (ok && this.area.startsWith('ab_hospice') && domain !== 'blood')
      harmPatients(
        this,
        active ? center : p,
        active ? (domain === 'nature' ? 2.3 : domain === 'shadow' ? 2.5 : 2.1) : 2.8
      );
    return ok;
  };
  const oldAttack = G.attack;
  G.attack = function (kind = 'fast') {
    const r = this._abCombat || (this._abCombat = { fastChain: 0, powerReady: false, serial: 0 }),
      ready = kind === 'power' && r.powerReady && selected(this, 'fast', 'chain');
    const ok = oldAttack.call(this, kind);
    if (!ok) return ok;
    r.serial++;
    this.player.abSpinBlocked = false;
    if (ready) {
      const p = this.player;
      p.attack = p.attackTotal *= 0.7;
      p.attackCD = Math.max(p.attackTotal + 0.08, 0.1);
      r.powerReady = false;
      this.float(p, 'RHYTHM', '#dfc894');
    }
    return ok;
  };
  const oldImpact = G.maceImpact;
  G.maceImpact = function () {
    const p = this.player,
      kind = p.meleeKind || 'fast';
    this._abPreCast = new Set(
      this.enemies.filter(e => e.hp > 0 && e.state === 'windup').map(e => e.id)
    );
    this._abPrimaryTarget =
      this.enemies.find(e => e.id === p.attackTarget) || this.target(this.weapon().range + 0.5);
    this._abPrimaryMark = this._abPrimaryTarget?.mark || 0;
    const result = oldImpact.call(this);
    if (this.area.startsWith('ab_hospice') && (kind === 'sweep' || kind === 'whirlwind'))
      harmPatients(this, p, this.weapon().range + 0.22 + C.MELEE_ATTACKS[kind].reach, {
        face: p.attackFace,
        width: C.MELEE_ATTACKS[kind].arc
      });
    this._abPreCast = null;
    this._abPrimaryTarget = null;
    this._abPrimaryMark = 0;
    return result;
  };
  const oldHits = G.onMaceHits;
  G.onMaceHits = function (struck) {
    oldHits.call(this, struck);
    const p = this.player,
      kind = p.meleeKind || 'fast',
      r = this._abCombat || (this._abCombat = { fastChain: 0, powerReady: false, serial: 0 });
    if (kind === 'fast' && selected(this, 'fast', 'chain')) {
      r.fastChain++;
      if (r.fastChain >= 3) {
        r.fastChain = 0;
        r.powerReady = true;
        this.float(p, 'POWER READY', '#dcc795');
      }
    }
    if (
      kind === 'fast' &&
      selected(this, 'fast', 'flank') &&
      struck.some(e => {
        const a = Math.atan2(p.y - e.y, p.x - e.x) - (e.face || 0);
        return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 2.05;
      })
    )
      p.faith = Math.min(this.maxFaith(), p.faith + 4);
    if (kind === 'power')
      for (const e of struck)
        if (e.hp > 0) {
          if (selected(this, 'power', 'vulnerable')) e.abVulnerable = 5;
          if (selected(this, 'power', 'push') && !e.boss) {
            const a = Math.atan2(e.y - p.y, e.x - p.x);
            this.stepEntity(e, Math.cos(a) * 0.65, Math.sin(a) * 0.65);
          }
        }
    if (kind === 'stun') {
      if (selected(this, 'stun', 'ward') && struck.some(e => this._abPreCast?.has(e.id))) {
        p.ward = Math.max(p.ward, 12);
        p.wardTime = 8;
        this.float(p, 'WARD', '#d7c796');
      }
      if (selected(this, 'stun', 'silence')) for (const e of struck) e.abNoAid = 5;
    }
    if (kind === 'sweep') {
      if (selected(this, 'sweep', 'slow'))
        for (const e of struck) e.slow = Math.max(e.slow || 0, 3);
      if (selected(this, 'sweep', 'spread') && this._abPrimaryMark > 0) {
        for (const e of struck) e.mark = Math.max(e.mark || 0, this._abPrimaryMark);
        const source = this._abPrimaryTarget;
        let extra = 0;
        for (const e of this.enemies)
          if (
            extra < 2 &&
            e.hp > 0 &&
            !struck.includes(e) &&
            source &&
            dist(e, source) < 2.3 &&
            this.los(source, e) &&
            this.los(p, e)
          ) {
            e.mark = Math.max(e.mark || 0, this._abPrimaryMark);
            extra++;
          }
      }
    }
  };
  const oldHurt = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if (e.hp <= 0) return;
    const p = this.player;
    if (['light', 'blood', 'nature', 'shadow'].includes(type) && e.abVulnerable > 0) {
      n *= 1.25;
      e.abVulnerable = 0;
      this.float(e, 'OPEN', '#e5c68f');
    }
    if (type === 'mace' && e.type !== 'ab_shield') {
      const vx = e.x - p.x,
        vy = e.y - p.y,
        len = vx * vx + vy * vy;
      const guard = this.enemies.find(a => {
        if (
          a === e ||
          a.type !== 'ab_shield' ||
          a.hp <= 0 ||
          a.exposed > 0 ||
          a.state === 'windup' ||
          a.state === 'recover' ||
          dist(a, e) > 2.4 ||
          !len
        )
          return false;
        const t = ((a.x - p.x) * vx + (a.y - p.y) * vy) / len;
        return (
          t > 0.08 &&
          t < 0.92 &&
          Math.hypot(a.x - (p.x + t * vx), a.y - (p.y + t * vy)) < 0.75 &&
          this.los(p, a) &&
          this.los(a, e)
        );
      });
      if (guard) {
        n *= 0.55;
        if (!e.abProtectedMsg) {
          e.abProtectedMsg = 1.5;
          this.float(e, 'SHIELDED', '#d3c6a4');
        }
      }
    }
    if (
      type === 'mace' &&
      e.type === 'ab_shield' &&
      e.state !== 'windup' &&
      e.state !== 'recover' &&
      !e.exposed
    ) {
      const a = Math.atan2(p.y - e.y, p.x - e.x) - (e.face || 0);
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.05) n *= 0.55;
    }
    if (type === 'mace' && e.type === 'ab_warden') {
      const kind = p.meleeKind || 'fast';
      if (e.abResist > 0 && e.abLastKind === kind) n *= 0.55;
      if (e.abLastKind === kind) e.abSame = (e.abSame || 1) + 1;
      else {
        e.abLastKind = kind;
        e.abSame = 1;
        e.abResist = 0;
      }
      if (e.abSame === 2) {
        e.abResist = 4;
        this.float(e, 'ADAPTS', '#d9c697');
      }
    }
    return oldHurt.call(this, e, n, type);
  };
  const oldTakeDamage = G.takeDamage;
  G.takeDamage = function (n, source, interrupt = false) {
    const p = this.player;
    if (
      p.hp > 0 &&
      !p.hurt &&
      p.attack > 0 &&
      p.meleeKind === 'whirlwind' &&
      selected(this, 'whirlwind', 'guard') &&
      !p.abSpinBlocked &&
      source &&
      !source.boss &&
      dist(p, source) < 2.4 &&
      ['melee', 'sweep', 'lunge'].includes(source.attackKind)
    ) {
      p.abSpinBlocked = true;
      this.sound('guardhit');
      this.fx.push({
        type: 'guard',
        x: p.x,
        y: p.y,
        face: p.face,
        life: 0.35,
        total: 0.35,
        color: '#d5be86'
      });
      this.float(p, 'TURNING GUARD', '#dfc692');
      return;
    }
    return oldTakeDamage.call(this, n, source, interrupt);
  };
  const oldUpdateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    e.abProtectedMsg = Math.max(0, (e.abProtectedMsg || 0) - dt);
    e.abNoAid = Math.max(0, (e.abNoAid || 0) - dt);
    e.abVulnerable = Math.max(0, (e.abVulnerable || 0) - dt);
    e.abResist = Math.max(0, (e.abResist || 0) - dt);
    if (e.abResist === 0 && e.abSame >= 2) e.abSame = 0;
    const before = e.state,
      p = this.player,
      r = this._abCombat;
    if (
      e.type === 'ab_duelist' &&
      e.hp > 0 &&
      e.active &&
      !e.root &&
      !e.stagger &&
      p.attack > 0 &&
      p.meleeKind === 'power' &&
      p.attack / p.attackTotal > 0.55 &&
      dist(e, p) < 2.5 &&
      r &&
      e.abDodgeSerial !== r.serial
    ) {
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      this.stepEntity(e, Math.cos(a + 1.1) * 0.8, Math.sin(a + 1.1) * 0.8);
      e.abDodgeSerial = r.serial;
    }
    oldUpdateEnemy.call(this, e, dt);
    if (e.hp <= 0 || !e.active) return;
    if (
      e.type === 'ab_bellbearer' &&
      before === 'windup' &&
      e.state === 'recover' &&
      e.attackKind === 'rally' &&
      this.enemies.filter(x => x.hp > 0 && x.id.startsWith(e.id + '-summon')).length < 2
    ) {
      for (const [dx, dy] of [
        [1.1, 0],
        [-1.1, 0],
        [0, 1.1]
      ]) {
        const at = { x: e.x + dx, y: e.y + dy };
        if (C.canStand(this.map, at.x, at.y) && dist(at, p) > 1.2) {
          do {
            e.abSummons = (e.abSummons || 0) + 1;
          } while (this.worldState().dead.includes(e.id + '-summon-' + e.abSummons));
          this.enemies.push(
            this.makeEnemy({
              id: e.id + '-summon-' + e.abSummons,
              type: 'ab_hound',
              behavior: 'rat',
              ...at
            })
          );
          this.float(e, 'CALL', '#d2c09a');
          break;
        }
      }
    }
    if (e.type === 'ab_carrier' && !e.abNoAid) {
      e.abAidClock = (e.abAidClock || 3) - dt;
      if (e.abAidClock <= 0) {
        e.abAidClock = 3;
        const ally = this.enemies
          .filter(x => x !== e && x.hp > 0 && x.hp < x.maxHP && dist(x, e) < 4 && this.los(e, x))
          .sort((a, b) => a.hp / a.maxHP - b.hp / b.maxHP)[0];
        if (ally) {
          ally.hp = Math.min(ally.maxHP, ally.hp + 12);
          this.float(ally, '+12', '#a3bd89');
        }
      }
    }
  };
  const oldTick = G.tick;
  G.tick = function (dt, input = {}) {
    const area = this.area,
      p = this.player,
      active = !this.paused && p.hp > 0;
    const spin =
        active &&
        p.attack > 0 &&
        p.meleeKind === 'whirlwind' &&
        selected(this, 'whirlwind', 'move'),
      face = p.attackFace;
    const result = oldTick.call(this, dt, input);
    if (!active || this.paused || p.hp <= 0 || this.area !== area) return result;
    if (spin && p.attack > 0) {
      const step = Math.min(dt, 0.05) * 1.1;
      this.stepEntity(p, Math.cos(face) * step, Math.sin(face) * step);
    }
    if (area === 'ab_mine' && !this.flags.ab_mine_vent && dist(p, this.map.spawn) > 8) {
      this._abGasClock = (this._abGasClock ?? 5) - Math.min(dt, 0.05);
      if (this._abGasClock <= 0) {
        this._abGasClock = 6;
        this.hazards.push({
          kind: 'circle',
          x: p.x,
          y: p.y,
          r: 1.2,
          left: 1.25,
          total: 1.25,
          damage: 9,
          color: '#a6ac73',
          source: null
        });
        this.emit('caption', {
          text: 'Gas is rising. Move from the marked area or open the ventilation.'
        });
      }
    }
    if (area === 'ab_mine' && !this.flags.ab_support_safe) {
      const support = this.objects.find(o => o.id === 'ab-mine-support');
      if (support && dist(p, support) < 5) {
        support.abFallClock = (support.abFallClock ?? 3) - Math.min(dt, 0.05);
        if (support.abFallClock <= 0) {
          support.abFallClock = 5;
          this.hazards.push({
            kind: 'circle',
            x: p.x,
            y: p.y,
            r: 1.1,
            left: 1.2,
            total: 1.2,
            damage: 11,
            color: '#bbaa8b',
            source: null
          });
          this.emit('caption', { text: 'The support is failing. Move away or stabilise it.' });
        }
      }
    }
    if (area === 'ab_road' && this.flags.ab_escort_started && !this.flags.ab_road_done) {
      const escort = this.npcs.find(n => n.npc === 'ab_pilgrim');
      if (escort) {
        escort.prevX = escort.x;
        escort.prevY = escort.y;
        escort.escortHealth = this.flags.ab_escort_health ?? 60;
        const d = dist(escort, p);
        escort.abPathTime = (escort.abPathTime || 0) - dt;
        if (d > 1.6 && d < 20) {
          if (escort.abPathTime <= 0 || !escort.abPath?.length) {
            escort.abPath = C.route(this.map, escort, p);
            escort.abPathTime = 0.7;
          }
          if (escort.abPath.length) this.followPath(escort, escort.abPath, Math.min(dt, 0.05), 2.8);
        }
        escort.abHurtClock = (escort.abHurtClock || 0) - dt;
        const foe = this.enemies.find(
          e => e.hp > 0 && e.active && dist(e, escort) < 1.5 && this.los(e, escort)
        );
        if (foe && escort.abHurtClock <= 0) {
          escort.abHurtClock = 2;
          this.flags.ab_escort_health = Math.max(0, (this.flags.ab_escort_health ?? 60) - 8);
          escort.escortHealth = this.flags.ab_escort_health;
          this.float(escort, '−8', '#d99a89');
          if (!this.flags.ab_escort_health) {
            this.flags.ab_escort_started = false;
            this.toast('Sela needs to recover', 'Speak to her and begin guiding her again.', true);
            this.emit('save');
          }
        }
      }
    }
    return result;
  };
})();
