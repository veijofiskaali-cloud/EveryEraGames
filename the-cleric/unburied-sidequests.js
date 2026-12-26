'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const person = (name, role, frame, intro) => ({
    name,
    role,
    art: { atlas: 'people', frame },
    color: '#84765e',
    face: '#c1a28a',
    hair: '#57473c',
    intro
  });
  Object.assign(C.NPCS, {
    ub_farmer: person(
      'Elva Flint',
      'Farmer · Grey Borderlands',
      0,
      'The old farm is beneath the road. My grandmother’s family had it first. I have the paper to prove it.'
    ),
    ub_woodward: person(
      'Renn',
      'Watcher of the Blackwood',
      1,
      'I mark paths for families who cannot reach the road. Alder minds the grove. I mind the people walking past it.'
    ),
    ub_archivist: person(
      'Perrin Ashby',
      'Archivist · the returned city',
      3,
      'I have room for another account, if its author is willing to sign it.'
    ),
    ub_fisher: person(
      'Lenn Corrie',
      'Fisher · Saltfen',
      2,
      'The boats are mine. The houses were my neighbours’. Do not confuse their claim with mine.'
    ),
    ub_patroller: person(
      'Stoneback patrol',
      'A guard keeping the pass',
      7,
      'The road is open. We carry messages and supplies to both ends.'
    ),
    ub_returnee: person(
      'Returned resident',
      'A neighbour of the returned city',
      5,
      'I came through the gate to see what remains of the place where I lived.'
    )
  });
  // Each request has its own question, hook and kind of dilemma. `leftText` and
  // `rightText` are the recorded outcome; `leftSay` and `rightSay` are what the
  // giver says about it afterwards. A `cost` is paid in gold for the first choice.
  const rows = [
    {
      key: 'farm',
      title: 'The farm below the road',
      giver: 'ub_farmer',
      area: 'ub_border',
      x: 86,
      y: 22,
      ask: 'Who ploughs the buried field at night?',
      hook: 'The Last Farmhand. He worked for my grandmother’s family and never stopped. Now he guards the cellar with their papers. Read the boundary stones first, then bring me what he keeps.',
      label: 'The old farm boundary',
      body: 'Two sets of marks on the same stones: the first family’s, cut deep, and the tenants’ beside them, recut every spring for sixty years. Elva’s paper names only the first family. Its ink is newer than the stones.',
      bossArea: 'ub_cellar_depths',
      bossType: 'ub_custodian',
      bossFlag: 'ub_boss_custodian_dead',
      left: 'Record that her paper is a copy',
      leftText:
        'The record names the first family and the tenants who kept the stones. Elva’s paper is filed as a copy.',
      leftSay:
        'You wrote it down as a copy. It is one. The tenants can stay. I will keep my grandmother’s name on the stone.',
      right: 'Let her copy stand',
      rightText:
        'Elva’s copy enters the record unchallenged. The tenants are told to leave the farm by spring.',
      rightSay:
        'The paper stands. I know what you saw on the stones. Do not ask me to thank you for it.'
    },
    {
      key: 'offering',
      title: 'An offering freely made',
      giver: 'ub_keeper',
      area: 'ub_forest',
      x: 22,
      y: 72,
      ask: 'Why is the grove bowl empty?',
      hook: 'Someone left grain with a note: let no one be made to stay. The Hollow Trunk took the bowl below. It was a warden once. It grew around its post rather than leave it.',
      label: 'The grove offering bowl',
      body: 'The note beneath the bowl reads: “This grain is given. Let no one be made to remain.” A second hand has added: “Except the warden.” The second hand is Alder’s.',
      bossArea: 'ub_grove_depths',
      bossType: 'ub_hollowtree',
      bossFlag: 'ub_boss_hollowtree_dead',
      left: 'Refill the bowl yourself',
      cost: 30,
      leftText:
        'The bowl returns to the grove with grain you paid for. Alder strikes his own line from the note.',
      leftSay:
        'You paid for the grain and asked for nothing back. I crossed out what I wrote. The grove does not need a warden who cannot leave.',
      right: 'Give the bowl to the village',
      rightText:
        'The bowl goes to Bellhollow, where anyone who wants to remember the grove may leave grain. The grove keeps no offering.',
      rightSay:
        'The bowl is in your village now. The grove will have to manage without being fed. So will I.'
    },
    {
      key: 'homes',
      title: 'Two keys to one home',
      giver: 'ub_city_witness',
      area: 'ub_city',
      x: 86,
      y: 22,
      ask: 'Whose names are on the door with two keys?',
      hook: 'A returned woman, Hesse, and the living family of old Jory. Both have keys. The Registrar beneath the city holds the roll that says which name is older. Go carefully. It takes names as well as keeping them.',
      label: 'A door marked by two families',
      body: 'Hesse’s name was cut before the siege. Below it, after: “Jory, aged four, carried out with the evacuation.” The old man in the living household is called Jory.',
      bossArea: 'ub_catacombs_depths',
      bossType: 'ub_keeper',
      bossFlag: 'ub_boss_keeper_dead',
      left: 'Tell Jory who she is',
      leftText:
        'Jory learns that the returned woman is his mother. The two households share the house.',
      leftSay:
        'He sat with her all evening. Neither of them said much. I have taken my maps off that door.',
      right: 'Give them separate rooms and say nothing',
      rightText:
        'The households take separate rooms. Neither is told about the name cut below the door.',
      rightSay:
        'Separate rooms. They nod to each other on the stair. I will keep what you found in my own book.'
    },
    {
      key: 'vows',
      title: 'The guest’s old vow',
      giver: 'ub_archivist',
      area: 'ub_city',
      x: 22,
      y: 72,
      ask: 'What does the civic vow actually say?',
      hook: 'It promised a guest shelter and the right to leave. Your healer’s vow says the same thing in fewer words. The book is in the hall. Read it, then tell me who should see it.',
      label: 'The civic book of vows',
      body: 'The civic vow: “A guest who comes freely is sheltered, and a guest who wishes to leave is let go.” Beneath it, in the court’s hand: “Suspended for the duration of the siege.” It was never restored.',
      left: 'Post the full vow at the gate',
      leftText: 'Perrin posts the vow at the city gate, with the suspension struck through.',
      leftSay:
        'It is on the gate. Some of the returned have read it twice. One asked me whether it meant she could go.',
      right: 'Give it to Alwen alone',
      rightText:
        'Perrin sends the full vow to Magistrate Alwen in private, so the court can restore it in its own words.',
      rightSay:
        'Alwen has it. She may restore it, or file it away again. I wanted her to choose with the page in front of her.'
    },
    {
      key: 'lantern',
      title: 'The crossing lantern',
      giver: 'ub_fisher',
      area: 'ub_marsh',
      x: 86,
      y: 22,
      ask: 'What happened to the crossing lantern?',
      hook: 'It marked the drowned crossing. The Headman keeps it now, under the water where the village was. Bring up the keeper’s log if you can. I want to know who put the light out.',
      label: 'A lantern beneath the reeds',
      body: 'The lamp keeper’s last entry: “City order: no light on the crossing tonight. Refugees are not to cross.” Signed, Teo Corrie. The village flooded before dawn.',
      bossArea: 'ub_sunken_depths',
      bossType: 'ub_drowned',
      bossFlag: 'ub_boss_drowned_dead',
      left: 'Tell Saltfen what his father did',
      leftText:
        'Lenn tells the Saltfen families that his father put out the lantern. It is relit for everyone.',
      leftSay:
        'I told them. Some will not buy my fish now. The lantern burns every night, and I light it myself.',
      right: 'Keep it between the two of you',
      rightText: 'Lenn relights the lantern and keeps the last log entry to himself.',
      rightSay: 'The lantern is lit. I have the page at home. I read it more than I should.'
    },
    {
      key: 'log',
      title: 'The captain’s own log',
      giver: 'ub_sailor',
      area: 'ub_coast',
      x: 86,
      y: 22,
      ask: 'Is the captain still aboard?',
      hook: 'He never left his deck. He is still waiting for someone to revoke the order. Find his own log, not the order. I want to know whether he chose to sail.',
      label: 'The captain’s own log',
      body: 'His last entry: “Forty berths empty. The order says sail at the tide. I could wait one hour. I did not.” Beneath it, smaller: “God forgive the quay.”',
      bossArea: 'ub_ship_depths',
      bossType: 'ub_captain',
      bossFlag: 'ub_boss_captain_dead',
      left: 'Take the log to the hearing',
      leftText:
        'Doran gives the captain’s log to the court. Alwen will know the berths were empty.',
      leftSay:
        'Let Alwen read it. She has spent three hundred years believing nobody chose. Somebody did.',
      right: 'Let the captain rest with it',
      rightText: 'Doran buries the log with the captain on the shore above the wreck.',
      rightSay:
        'He is buried with it. I was a boy who thought he was a hero. Maybe I still need him to be.'
    }
  ].map(q => ({ ...q, id: 'ub_side_' + q.key, record: 'ub-side-record-' + q.key }));
  C.UNBURIED_SIDE_QUESTS = rows;
  const spawns = {
    ub_border: ['ub_farmer', 22, 72],
    ub_forest: ['ub_woodward', 22, 72],
    ub_city: ['ub_archivist', 86, 22],
    ub_marsh: ['ub_fisher', 22, 72]
  };
  function findSpot(g, base) {
    const occupied = [...g.objects, ...g.npcs, ...g.enemies.filter(e => e.hp > 0)];
    for (let r = 0; r <= 12; r++)
      for (let i = 0; i < (r ? 16 : 1); i++) {
        const a = (i * Math.PI) / 8,
          p = {
            x: Math.floor(base.x + Math.cos(a) * r) + 0.5,
            y: Math.floor(base.y + Math.sin(a) * r) + 0.5
          };
        if (C.canStand(g.map, p.x, p.y) && occupied.every(o => dist(o, p) > 1.4)) {
          if (C.route(g.map, g.map.spawn, p).length || dist(g.map.spawn, p) < 2) return p;
        }
      }
    return null;
  }
  function npc(g, id, who, base) {
    if (g.npcs.some(n => n.id === id)) return;
    const p = findSpot(g, base);
    if (p) g.npcs.push({ id, type: 'npc', npc: who, ...p, face: 1, step: 0 });
  }
  function object(g, id, label, body, base) {
    if (g.objects.some(o => o.id === id)) return;
    const p = findSpot(g, base);
    if (p) g.objects.push({ id, type: 'lore', ...p, label, ubSide: true, body });
  }
  const sync = G.syncUnburied;
  G.syncUnburied = function () {
    sync.call(this);
    const item = spawns[this.area];
    if (item) npc(this, 'ub-side-npc-' + item[0], item[0], { x: item[1], y: item[2] });
    for (const q of rows.filter(q => q.area === this.area)) {
      object(this, q.record, q.label, q.body, { x: q.x, y: q.y });
      const outcome = this.flags[q.id + '_choice'];
      if (outcome)
        object(
          this,
          'ub-side-after-' + q.key,
          'Decision: ' + q.title,
          outcome === 'first' ? q.leftText : q.rightText,
          { x: q.x + 3, y: q.y + 3 }
        );
    }
    const f = this.flags;
    if (this.area === 'ub_pass' && f.ub_pass_done)
      npc(this, 'ub-patrol-after', 'ub_patroller', { x: 52, y: 45 });
    if (this.area === 'village' && f.ub_marsh_done)
      npc(this, 'ub-fisher-home', 'ub_fisher', { x: 47, y: 53 });
    if (this.area === 'village' && f.ub_caravan_done)
      object(
        this,
        'ub-caravan-home',
        'Mira’s recovered caravan',
        f.ub_caravan_choice === 'road'
          ? 'The caravan has reached Bellhollow with empty crates. Every dose went to the road families. Mira kept a copy of the watch account.'
          : f.ub_caravan_choice === 'share'
            ? 'The caravan has reached Bellhollow half loaded. The rest of the medicine went through the city gate. Mira kept a copy of the watch account.'
            : 'The caravan has reached Bellhollow. Mira kept a copy of the watch account.',
        { x: 60, y: 50 }
      );
    if (this.area === 'ub_city' && f.ub_ending) {
      object(
        this,
        'ub-verdict',
        'The court’s decision',
        f.ub_ending === 'boundary'
          ? 'Both communities keep their road and a place at the boundary.'
          : f.ub_ending === 'seal'
            ? 'The return gate is sealed. Those already present remain, but no more can return. The roads stay open.'
            : 'The magistrate fell. The returned and living must now settle the boundary themselves.',
        { x: 57, y: 48 }
      );
      npc(this, 'ub-city-resident-after', 'ub_returnee', { x: 59, y: 48 });
    }
  };
  C.extendGame('interact', 'unburied-sidequests', function (next, o) {
    if (!o?.ubSide) return next(o);
    if (this.paused || !this.objects.includes(o) || dist(o, this.player) > 3) return false;
    const flag = o.id.replace('ub-side-record-', 'ub_side_record_');
    if (!this.flags[flag]) {
      this.flag(flag);
      this.addNote(o.label, o.body);
      this.reward(o.label, o.body, 15);
      this.emit('save');
    }
    this.emit('text', { title: o.label, text: o.body });
    return true;
  });
  const recordFlag = q => 'ub_side_record_' + q.key;
  function step(g, q) {
    const f = g.flags;
    if (!f[q.id + '_started'])
      return [q.area, q.giver, 'npc', 'Speak to ' + C.NPCS[q.giver].name + '.'];
    if (!f[recordFlag(q)])
      return [q.area, q.record, 'object', 'Find ' + q.label.toLowerCase() + '.'];
    if (q.bossFlag && !f[q.bossFlag])
      return [
        q.bossArea,
        q.bossType,
        'enemy',
        'Defeat ' + (C.bosses[q.bossType]?.name || q.bossType) + '.'
      ];
    return [
      q.area,
      q.giver,
      'npc',
      'Return to ' + C.NPCS[q.giver].name + ' and decide what should happen.'
    ];
  }
  const quests = G.unburiedQuests;
  G.unburiedQuests = function () {
    return quests.call(this).concat(
      rows.map(q => {
        const f = this.flags,
          s = step(this, q);
        return {
          id: q.id,
          title: q.title,
          giver: C.NPCS[q.giver].name,
          giverId: q.giver,
          area: s[0],
          status: f[q.id + '_done']
            ? 'complete'
            : !f.ub_started
              ? 'locked'
              : f[q.id + '_started']
                ? 'active'
                : 'available',
          hint: s[3],
          prerequisiteHint: 'Begin The Unburied City with Branna in Riverford.',
          reward: '45 experience, 20 gold and a decision the region remembers.',
          tracked: f.trackedAdventure === q.id
        };
      })
    );
  };
  function route(g, area, id, kind) {
    if (g.area === area)
      return (kind === 'npc' ? g.npcs : kind === 'enemy' ? g.enemies : g.objects).find(o =>
        kind === 'npc' ? o.npc === id : kind === 'enemy' ? o.type === id && o.hp > 0 : o.id === id
      );
    const q = [{ area: g.area, first: null }],
      seen = new Set();
    for (let i = 0; i < q.length; i++) {
      const cur = q[i];
      if (seen.has(cur.area)) continue;
      seen.add(cur.area);
      if (cur.area === area) return g.objects.find(o => o.id === cur.first);
      for (const o of C.MAPS[cur.area]?.objects || [])
        if (o.type === 'exit' && (!o.requires || g.flags[o.requires]))
          q.push({ area: o.to, first: cur.first || o.id });
    }
    return null;
  }
  function active(g) {
    const q = rows.find(q => q.id === g.flags.trackedAdventure);
    if (!q) return null;
    if (g.flags[q.id + '_done']) {
      delete g.flags.trackedAdventure;
      return null;
    }
    return step(g, q);
  }
  const objective = G.objective;
  G.objective = function () {
    const s = active(this);
    return s ? route(this, s[0], s[1], s[2]) || objective.call(this) : objective.call(this);
  };
  const areaQuest = G.areaQuest;
  G.areaQuest = function () {
    const s = active(this);
    return s
      ? {
          title: rows.find(q => q.id === this.flags.trackedAdventure)?.title || 'The Unburied City',
          hint: () => s[3],
          adventure: true
        }
      : areaQuest.call(this);
  };
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint, disabled = false) =>
        d.options.unshift({ label, action, hint, disabled, group: 'task' });
    if (f.ub_started)
      for (const q of rows.filter(q => q.giver === id)) {
        if (!f[q.id + '_started'] && !f[q.id + '_done'])
          add(q.ask, () => {
            g.flag(q.id + '_started');
            g.trackAdventure(q.id);
            g.addNote(
              q.title,
              'Find ' +
                q.label.toLowerCase() +
                (q.bossType ? ', then face ' + C.bosses[q.bossType].name : '') +
                '. ' +
                C.NPCS[q.giver].name +
                ' will want to decide what happens next.'
            );
            g.emit('save');
            return q.hook;
          });
        if (
          f[q.id + '_started'] &&
          !f[q.id + '_done'] &&
          f[recordFlag(q)] &&
          (!q.bossFlag || f[q.bossFlag])
        )
          for (const [label, value, body, say, cost] of [
            [q.left, 'first', q.leftText, q.leftSay, q.cost || 0],
            [q.right, 'second', q.rightText, q.rightSay, 0]
          ]) {
            const short = cost > g.player.gold;
            add(
              label + '.',
              () => {
                if (cost > g.player.gold) return 'You need ' + cost + ' gold for that.';
                g.player.gold -= cost;
                g.flag(q.id + '_choice', value);
                g.flag(q.id + '_done');
                g.player.gold += 20;
                g.addNote(q.title, body, { update: true });
                g.reward(q.title, body, 45);
                g.emit('save');
                return say;
              },
              cost ? 'Costs ' + cost + ' gold.' : undefined,
              short
            );
          }
      }
    if (!reply) {
      const said = rows
        .filter(q => q.giver === id && f[q.id + '_choice'])
        .map(q => (f[q.id + '_choice'] === 'first' ? q.leftSay : q.rightSay));
      if (said.length) d.text = said.at(-1);
    }
    if (id === 'ub_patroller') d.text = reply || C.NPCS[id].intro;
    if (id === 'ub_returnee')
      d.text =
        reply ||
        (f.ub_ending === 'boundary'
          ? 'The court recognised both homes. I can visit the living without taking their room.'
          : f.ub_ending === 'seal'
            ? 'The gate is closed. I remain here, but my family who did not return cannot follow.'
            : 'The judge is gone. The people in my street are deciding who can speak for us now.');
    return d;
  };
})();
