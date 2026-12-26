'use strict';
// The village hearing: the reckoning the story promised, held after the bell.
//
// Three choices in the main story promise a reckoning. Corven is taken back to
// stand before the village, Ysra is given into Rowan's custody, and Mara says
// "ask me again at the village meeting". After the ending, Rowan sets the meeting
// table for a hearing and the cleric gives each case a verdict. Every verdict
// changes play from then on, and most carry a delayed reaction: the people who
// were promised something remember whether the promise was kept.
//  - Corven: exile (he returns on the Unburied roads at the head of the dead),
//    service (he sells draughts from the wards, and Lysa will not stay), or pardon
//    (he writes down how the bell bound the dead, so you strike the Unburied
//    harder, and Hester hangs the mill rings over her door).
//  - Ysra: exile (a letter from beyond the valley), service as a road escort
//    (ambushes lose their archer to her, and the prisoners' families petition
//    against her wage), or pardon (she teaches you the guard she used against you).
//  - Mara: hear her answer and let her keep the beds (Mend heals more), spare her
//    the answer she promised (her ward stores now, Tomas later), or hear her and
//    give the beds to someone else (Bellhollow restores you on every return).
// Tuning lives in C.HEARING.
(() => {
  const C = Cleric,
    G = C.Game.prototype,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  C.HEARING = {
    /** Returns to Bellhollow after a verdict before its delayed reaction arrives. */
    reaction: 2,
    /** Corven's draughts: carried medicine drunk when vitality falls below `below`. */
    draught: { price: 30, carry: 3, below: 0.35, heal: 0.4, cooldown: 6 },
    /** Draughts from Mara's own stores when she is spared her answer. */
    maraGift: 2,
    /** Mara keeps the beds: Mend heals this much more. */
    mendBonus: 0.1,
    /** Pardoned Corven: extra damage against foes in the Unburied regions. */
    unburiedBonus: 0.1,
    /** Pardoned Ysra: added to the guard bonus (a guarded hit is multiplied by 0.45 − bonus). */
    guardBonus: 0.07,
    /** Exiled Corven: Unburied road entries before he is heard of, and before he returns. */
    exileRumour: 2,
    exileReturn: 3,
    exileGold: 60,
    /** Escorted ambushes before the prisoners' families petition the meeting. */
    petition: 3
  };

  C.bosses.st_exile = {
    name: 'Corven Hale · the exile',
    hp: 520,
    damage: 18,
    xp: 160,
    color: '#a18d68',
    phaseText: 'He preaches to the returned dead. Break his prayer before it takes form.'
  };
  C.NPCS.st_ward_corven = {
    name: 'Corven Hale',
    role: 'Under guard · the ward dispensary',
    art: { atlas: 'people', frame: 3 },
    color: '#78564b',
    face: '#b8a58f',
    hair: '#47413c',
    intro: 'Mara keeps the beds. I keep the bottles. Rowan keeps the door. Say what you need.'
  };

  const flagOf = id => 'st_hearing_' + id,
    verdictOf = (g, id) => g.flags[flagOf(id)] || null,
    released = g => g.flags.st_ending === 'release';

  /**
   * The cases. Each has who may be heard (`when`), the scene, the verdicts and
   * what each verdict does. `deed` is the ledger column a verdict is written in.
   */
  C.HEARING_CASES = {
    corven: {
      who: 'Corven',
      when: f => f.corvenFate === 'captured',
      title: 'The hearing · Corven Hale',
      hint: 'You told Lysa he would answer to the people he bound.',
      text: g =>
        'Corven stands at the end of the meeting table with his hands bound in front of him. Lysa sits in the first row. ' +
        (g.flags.st_corven_exposed
          ? 'Tomas reads the signed collection order aloud, and Corven does not interrupt.'
          : 'Corven says he kept the village breathing through three winters, and that he would do it again.') +
        ' You told Lysa he would answer to the people he bound. Rowan waits for your verdict.',
      verdicts: () => [
        {
          id: 'exile',
          label: 'Exile him from the valley.',
          detail:
            'He leaves with nothing, onto the Unburied roads. Bellhollow is rid of him. The roads are not.'
        },
        {
          id: 'service',
          label: 'Sentence him to serve the wards.',
          detail:
            'He works under guard and sells his draughts, carried medicine that restores you when your vitality runs low. Lysa will pass his door every morning. Gain.',
          deed: ['gain', 'Sentenced Corven to sell his medicine in the wards']
        },
        {
          id: 'pardon',
          label: 'Pardon him.',
          detail:
            'He goes free and writes down how the bell bound the dead. You strike the Unburied 10% harder. Mercy.',
          deed: ['mercy', 'Pardoned Corven before the village']
        }
      ],
      outcome: {
        exile:
          'Rowan walks Corven to the boundary stone and takes the rope off his wrists there. He does not look back. Lysa watches until he is out of sight.',
        service:
          'Corven bows his head and asks for the ward keys. Mara gives him the key to the dispensary, not to the beds. He will sell his draughts at the ward door. Lysa leaves the square before he passes her.',
        pardon:
          'The rope comes off. Corven sits down at the table and writes until dark: every binding, every word, every grave. He hands you the pages without a word. Hester leaves before he finishes.'
      }
    },
    ysra: {
      who: 'Ysra',
      when: f => f.st_ysra_fate === 'judgment',
      title: 'The hearing · Sister Ysra',
      hint: 'Rowan promised the prisoners’ families she would answer here.',
      text: () =>
        'Rowan reads the prisoners’ names from the mill register, one by one. Ysra stands and hears every one. She does not ask for mercy. At the back of the square the families wait. Rowan promised them she would answer here.',
      verdicts: () => [
        {
          id: 'exile',
          label: 'Banish her from the valley.',
          detail: 'She leaves without her orders or her post. No one guards the roads in her place.'
        },
        {
          id: 'service',
          label: 'Sentence her to escort the roads.',
          detail:
            'She walks ahead of travellers under Rowan’s orders. An ambush loses its archer to her before you arrive. The families wanted a sentence, not a wage. Gain.',
          deed: ['gain', 'Sentenced Ysra to escort the roads for a wage']
        },
        {
          id: 'pardon',
          label: 'Pardon her.',
          detail:
            'She is free, and she teaches you the guard she used against you. Guarded blows hurt less. Mercy.',
          deed: ['mercy', 'Pardoned Ysra before the village']
        }
      ],
      outcome: {
        exile:
          'Ysra unbuckles her belt, lays the empty scabbard on the table and walks out through the west gate. Rowan closes it behind her.',
        service:
          'Ysra takes the road pass from Rowan and fastens it to her belt. “I will walk ahead,” she says. “Whatever waits on the road meets me first.” One of the families leaves the square.',
        pardon:
          'Ysra stays standing after the verdict, as if she has not heard it. Then she asks Rowan for the night watch. Before she goes, she shows you how she turned your strikes: the angle of the shield, the half step back.'
      }
    },
    mara: {
      who: 'Mara',
      when: f => f.st_mara_answer === 'pressed',
      title: 'The hearing · Mara Venn',
      hint: 'She promised to answer in front of everyone.',
      text: () =>
        'Mara stands before the meeting table. “The cleric asked me why I stayed silent. I said I would answer here, in front of everyone.” Tomas holds the page with the struck-out line. The square goes quiet.',
      verdicts: g => [
        {
          id: 'keep',
          label: 'Hear her answer, and let her keep the beds.',
          detail:
            'She tells the whole village what she saw and why she kept silent. She keeps the beds and teaches you again: Mend heals 10% more. Mercy.',
          deed: ['mercy', 'Let Mara keep her beds after her answer']
        },
        {
          id: 'spare',
          label: 'Spare her. She has answered enough.',
          detail:
            'The hearing moves on, and her promise goes unkept. She gives you two draughts from her own ward stores. Tomas read the line aloud when no one else would.'
        },
        {
          id: 'stepdown',
          label: 'Hear her answer, and give the beds to someone else.',
          detail:
            'She answers, then hands over the key. The beds pass to ' +
            (released(g) ? 'Ilse' : 'the village') +
            ', and every return to Bellhollow restores you fully.'
        }
      ],
      outcome: {
        keep: '“Six patients needed the monastery’s medicine,” Mara says, “and Corven held the key. I looked away. So did some of you.” Nobody answers. Then Nella stands and says she signed for the grain, and Tomas says he read the line. The hearing lets Mara keep her beds.',
        spare:
          'You raise a hand before Mara can begin. “She has answered to me,” you say, and the hearing moves on. Mara sits down slowly. Afterwards she presses two stoppered draughts from her own stores into your hands and does not meet your eyes.',
        stepdown: g =>
          'Mara answers, every word of it. Then she takes the key to the beds from her belt and lays it on the table. ' +
          (released(g)
            ? 'Ilse picks it up. “I kept people too long,” she says. “I will let them go.”'
            : 'Rowan hangs it on a nail by the door. Anyone may take a shift.')
      }
    }
  };

  /**
   * Delayed reactions that arrive in Bellhollow, `C.HEARING.reaction` returns after
   * the verdict: [title, text, effect]. Exiled Corven and Ysra's escort answer on the
   * road instead.
   */
  C.HEARING_REACTIONS = {
    corven: {
      service: [
        'Lysa has left Bellhollow',
        'Lysa could not pass the ward door every morning with Corven behind it. She has gone to her cousins in Riverford. Nella found the coffin thread folded on her pillow.',
        g => g.flag('st_hearing_lysa_gone')
      ],
      pardon: [
        'The mill rings',
        'Hester has hung the twelve mill rings over the forge door, where anyone walking to the wards has to pass under them. “He walks under them every morning,” she says. “So do I.”'
      ]
    },
    ysra: {
      exile: [
        'A letter from beyond the valley',
        'Rowan brings you a letter in a cramped, careful hand. Ysra escorts refugees from the Unburied City to the river, for no pay. She asks that the prisoners’ names be read again at the next meeting.'
      ],
      pardon: [
        'The night watch',
        'Rowan says Ysra reads the prisoners’ names under her breath before every shift. Two of the families have moved their beds to the far side of the square. Nobody asks them to move back.'
      ]
    },
    mara: {
      keep: [
        'The third note',
        'Tomas holds the third note longer since the hearing. “For anyone who wants to say no,” he says. “Mara said it first.”'
      ],
      spare: [
        'What Tomas read',
        'Tomas stops you by the bell tower. “I read the struck-out line when no one else would. You let her keep quiet about it.” He goes back up the stairs without waiting for an answer.'
      ],
      stepdown: [
        'The open beds',
        g =>
          (released(g) ? 'Ilse keeps the beds now.' : 'The beds are kept in turns now.') +
          ' Mara still comes in the mornings to fold bandages. Nobody tells her to stop.'
      ]
    }
  };
  const ROAD = {
    rumour: [
      'A robed man on the road',
      'Travellers on the Unburied roads speak of a robed man who walks with the returned dead and preaches to them about safety.'
    ],
    return: [
      'Corven Hale',
      '“You sent me away from the living,” Corven calls from the road ahead. “The dead were glad of me.”'
    ],
    fallen:
      'Corven falls on the road you sent him to. In his robe is a list of the returned dead he meant to keep safe. Your name is not on it.',
    petition: [
      'The families’ petition',
      'The families of the mill prisoners petition the meeting: the woman who chained their sons walks the roads with a wage and a mace. Rowan keeps her on the road. He does not read the petition aloud.'
    ]
  };
  const text = (g, t) => (typeof t === 'function' ? t(g) : t);

  // ---- Cases and verdicts --------------------------------------------------------------
  /** The cases this village can hear: the story left someone to answer. */
  G.hearingCases = function () {
    if (!this.flags.st_ending) return [];
    return Object.keys(C.HEARING_CASES).filter(id => C.HEARING_CASES[id].when(this.flags));
  };
  /** The cases still waiting for a verdict. */
  G.hearingPending = function () {
    return this.hearingCases().filter(id => !verdictOf(this, id));
  };
  /** Opens one case as a choice. Returns false when it cannot be heard. */
  G.openHearing = function (id) {
    const c = C.HEARING_CASES[id];
    if (!c || !this.hearingPending().includes(id)) return false;
    return this.offerChoice({
      title: c.title,
      text: c.text(this),
      options: c.verdicts(this).map(({ id, label, detail }) => ({ id, label, detail })),
      resolve: verdict => this.judge(id, verdict)
    });
  };
  /** Gives a case its verdict. Returns the outcome text, or null. */
  G.judge = function (id, verdict) {
    const c = C.HEARING_CASES[id],
      v = c?.verdicts(this).find(v => v.id === verdict);
    if (!v || !this.hearingPending().includes(id)) return null;
    const f = this.flags;
    this.flag(flagOf(id), verdict);
    f[flagOf(id) + '_at'] = f.st_hearing_visits || 0;
    if (id === 'mara' && verdict === 'spare') {
      const p = this.player;
      p.draughts = Math.min(C.HEARING.draught.carry, (p.draughts || 0) + C.HEARING.maraGift);
    }
    const out = text(this, c.outcome[verdict]);
    this.addNote(c.title, v.label + ' ' + out);
    if (v.deed) this.recordDeed(v.deed[0], v.deed[1]);
    this.sound('quest');
    this.syncStory();
    this.emit('save');
    return out;
  };

  // ---- Bellhollow: the table, the dispensary and the delayed reactions -----------------
  /** A free spot near `origin`, far enough from other people to be spoken to on its own. */
  function standNear(g, origin) {
    for (let r = 0; r <= 4; r++)
      for (let j = 0; j < (r ? 12 : 1); j++) {
        const a = (j * Math.PI) / 6,
          q = {
            x: Math.floor(origin.x + Math.cos(a) * r) + 0.5,
            y: Math.floor(origin.y + Math.sin(a) * r) + 0.5
          };
        if (
          C.canStand(g.map, q.x, q.y) &&
          g.objects.every(o => dist(o, q) >= 1.2) &&
          g.npcs.every(n => dist(n, q) >= 2.6)
        )
          return q;
      }
    return null;
  }
  const syncStory = G.syncStory;
  G.syncStory = function () {
    syncStory.call(this);
    if (this.area !== 'village' || !this.flags.st_ending) return;
    const table = this.objects.find(o => o.id === 'st-council-table');
    if (table && this.hearingCases().length) {
      const n = this.hearingPending().length;
      table.label = n ? 'The village hearing · ' + n + ' to hear' : 'The hearing register';
    }
    if (
      verdictOf(this, 'corven') === 'service' &&
      !this.npcs.some(n => n.npc === 'st_ward_corven')
    ) {
      // West of the medicine table, apart from Mara's beds.
      const at = standNear(this, { x: 41.5, y: 43 });
      if (at)
        this.npcs.push({
          id: 'st-ward-corven',
          type: 'npc',
          npc: 'st_ward_corven',
          ...at,
          face: 1,
          step: 0
        });
    }
  };
  /** Bellhollow reacts to at most one verdict per return, in case order. */
  function villageReaction(g) {
    const f = g.flags;
    for (const id of Object.keys(C.HEARING_REACTIONS)) {
      const verdict = verdictOf(g, id),
        r = verdict && C.HEARING_REACTIONS[id][verdict];
      if (!r || f[flagOf(id) + '_reacted']) continue;
      if ((f.st_hearing_visits || 0) - (f[flagOf(id) + '_at'] || 0) < C.HEARING.reaction) continue;
      f[flagOf(id) + '_reacted'] = true;
      const [title, body, effect] = r,
        t = text(g, body);
      effect?.(g);
      g.syncStory(); // The village has already been laid out for this visit.
      g.toast(title, t);
      g.addNote(title, t);
      g.emit('save');
      return;
    }
  }

  // ---- The roads: Ysra's escort and the exile's return --------------------------------
  function roadPoints(m) {
    const out = [];
    for (const r of m.roads || [])
      for (let i = 1; i < (r.points?.length || 0); i++) {
        const [ax, ay] = r.points[i - 1],
          [bx, by] = r.points[i],
          n = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let k = 0; k < n; k++)
          out.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
      }
    return out;
  }
  /** Exiled Corven waits on the road ahead with two of the returned dead. */
  G.spawnExile = function () {
    if (this.enemies.some(e => e.type === 'st_exile' && e.hp > 0)) return null;
    const p = this.player,
      q = roadPoints(this.map)
        .filter(q => {
          const d = dist(q, p);
          return d >= 12 && d <= 30 && C.canStand(this.map, q.x, q.y);
        })
        .find(q => C.route(this.map, p, q).length);
    if (!q) return null;
    // The road's own event gives way to him.
    const ev = this.roadEvent;
    if (ev?.object) this.objects = this.objects.filter(o => o !== ev.object);
    this.roadEvent = null;
    const roster = C.regionRoster?.(this.area),
      e = this.makeEnemy({
        id: 'st-exile-corven',
        type: 'st_exile',
        behavior: 'corven',
        boss: true,
        x: q.x,
        y: q.y
      });
    this.enemies.push(e);
    for (const [i, dx] of [
      [0, 1.4],
      [1, -1.4]
    ]) {
      // Each meeting has its own band: a fallen follower's id stays dead in this area.
      const at = C.canStand(this.map, q.x + dx, q.y + 0.6) ? { x: q.x + dx, y: q.y + 0.6 } : q,
        a = this.makeEnemy({
          id: 'st-exile-band-' + (this.flags.st_exile_roads || 0) + '-' + i,
          type: i ? 'listener' : 'shambler',
          ...at
        });
      if (roster && this.applyVariant) this.applyVariant(a, roster[i ? 3 : 2]);
      a.stExileBand = true;
      this.enemies.push(a);
    }
    this.toast(...ROAD.return);
    this.sound('shadow');
    return e;
  };
  const unburiedRoad = g => /^ub_/.test(g.area) && C.hasRoadEvents?.(g.map);

  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify),
      f = this.flags,
      p = this.player;
    if (!result || !f.st_ending) return result;
    if (id === 'village') {
      f.st_hearing_visits = (f.st_hearing_visits || 0) + 1;
      const pending = this.hearingPending();
      if (pending.length && !f.st_hearing_called) {
        f.st_hearing_called = true;
        const names = pending.map(id => C.HEARING_CASES[id].who),
          who =
            names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0],
          t = 'Rowan has set the meeting table for a hearing. ' + who + ' will answer there.';
        this.toast('The village hearing', t);
        this.addNote('The village hearing', t);
      }
      villageReaction(this);
      if (verdictOf(this, 'mara') === 'stepdown' && p.hp > 0) {
        p.hp = this.maxHP();
        p.faith = this.maxFaith();
      }
    } else if (verdictOf(this, 'corven') === 'exile' && !f.st_exile_fallen && unburiedRoad(this)) {
      f.st_exile_roads = (f.st_exile_roads || 0) + 1;
      if (f.st_exile_roads === C.HEARING.exileRumour) {
        this.toast(...ROAD.rumour);
        this.addNote(...ROAD.rumour);
      }
      if (f.st_exile_roads >= C.HEARING.exileReturn) this.spawnExile();
    }
    return result;
  };

  function drinkDraught(g) {
    const p = g.player,
      t = C.HEARING.draught;
    if (!(p.draughts > 0) || p.hp <= 0 || p.hp >= g.maxHP() * t.below || g.safe()) return;
    if (g.time < (g._draughtReady || 0)) return;
    g._draughtReady = g.time + t.cooldown;
    p.draughts--;
    p.hp = Math.min(g.maxHP(), p.hp + g.maxHP() * t.heal);
    g.float(p, 'DRAUGHT', '#cfe0a8');
    g.sound('heal');
    g.emit('changed');
  }
  function escortAmbush(g) {
    const ev = g.roadEvent;
    if (verdictOf(g, 'ysra') !== 'service' || ev?.kind !== 'ambush' || !ev.sprung || ev.escorted)
      return;
    ev.escorted = true;
    const archer = [...ev.foes].reverse().find(e => e.hp > 0);
    if (archer) {
      ev.foes = ev.foes.filter(e => e !== archer);
      g.enemies = g.enemies.filter(e => e !== archer);
      g.float(archer, 'YSRA', '#d8c08c');
      g.toast(
        'Ysra’s escort',
        'She was already on the road. One of them is down before you reach it.'
      );
    }
    const f = g.flags;
    f.st_ysra_escorts = (f.st_ysra_escorts || 0) + 1;
    if (f.st_ysra_escorts >= C.HEARING.petition && !f.st_hearing_petition) {
      f.st_hearing_petition = true;
      g.toast(...ROAD.petition);
      g.addNote(...ROAD.petition);
    }
    g.emit('save');
  }
  const tick = G.tick;
  G.tick = function (dt, input) {
    const out = tick.call(this, dt, input);
    if (!this.paused && this.player.hp > 0 && this.flags.st_ending) {
      drinkDraught(this);
      escortAmbush(this);
    }
    return out;
  };

  const kill = G.kill;
  G.kill = function (e) {
    const out = kill.call(this, e);
    if (e.type === 'st_exile' && !this.flags.st_exile_fallen) {
      this.flag('st_exile_fallen');
      this.player.gold += C.HEARING.exileGold;
      this.addNote('The exile falls', ROAD.fallen);
      this.reward(
        'The exile falls',
        ROAD.fallen + ' ' + C.HEARING.exileGold + ' coins.',
        C.bosses.st_exile.xp
      );
      this.emit('save');
    }
    return out;
  };

  // ---- Lasting effects ------------------------------------------------------------------
  const finishHeal = G.finishHeal;
  G.finishHeal = function (...args) {
    const p = this.player,
      hp = p.hp,
      out = finishHeal.apply(this, args),
      healed = p.hp - hp;
    if (healed > 0 && verdictOf(this, 'mara') === 'keep')
      p.hp = Math.min(this.maxHP(), p.hp + Math.round(healed * C.HEARING.mendBonus));
    return out;
  };
  const hurtEnemy = G.hurtEnemy;
  G.hurtEnemy = function (e, n, type) {
    if (verdictOf(this, 'corven') === 'pardon' && /^ub_/.test(this.area) && n > 0)
      n *= 1 + C.HEARING.unburiedBonus;
    return hurtEnemy.call(this, e, n, type);
  };
  const itemStat = G.itemStat;
  G.itemStat = function (key) {
    const n = itemStat.call(this, key);
    return key === 'guardBonus' && verdictOf(this, 'ysra') === 'pardon'
      ? n + C.HEARING.guardBonus
      : n;
  };

  // ---- Words ----------------------------------------------------------------------------
  const dialogue = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = dialogue(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint, disabled = false, topic = 'The hearing') =>
        d.options.unshift({ label, action, hint, disabled, group: 'task', topic });
    if (id === 'st_council' && g.hearingCases().length) {
      const pending = g.hearingPending();
      if (!reply) d.topicTitle = pending.length ? 'The village hearing' : 'The hearing register';
      if (!reply)
        d.text = pending.length
          ? 'Rowan has cleared the meeting table for a hearing. Tomas holds the register, Nella keeps the count, and the village fills the square. ' +
            (pending.length === 1 ? 'One case is' : pending.length + ' cases are') +
            ' still to be heard.'
          : 'The hearing is over. Tomas has copied every verdict into the register, in the column the abbey would have chosen.';
      if (g.hearingCases().some(id => verdictOf(g, id)))
        add('Read the hearing register.', () =>
          g
            .hearingCases()
            .filter(id => verdictOf(g, id))
            .map(id => C.HEARING_CASES[id].who + ': ' + g.hearingLine(id))
            .join('\n')
        );
      for (const caseId of [...pending].reverse()) {
        const c = C.HEARING_CASES[caseId];
        add(
          'Hear ' + c.who + '’s case.',
          () => {
            g.openHearing(caseId);
            return null;
          },
          c.hint
        );
      }
    }
    if (id === 'st_ward_corven' && verdictOf(g, 'corven') === 'service') {
      const t = C.HEARING.draught,
        p = g.player,
        n = p.draughts || 0;
      if (!reply)
        d.text = f.st_hearing_lysa_gone
          ? 'The girl left for Riverford. I would have treated her too. That is the part none of you believe.'
          : C.NPCS.st_ward_corven.intro;
      add(
        'Buy a draught · ' + t.price + ' gold (' + n + '/' + t.carry + ' carried).',
        () => {
          if ((p.draughts || 0) >= t.carry) return 'You cannot carry another. Drink one first.';
          if (p.gold < t.price) return t.price + ' coins. I do not set the price. Rowan does.';
          p.gold -= t.price;
          p.draughts = (p.draughts || 0) + 1;
          g.emit('changed');
          g.emit('save');
          return 'Drink it when the wound is worse than the fear. It works the moment you need it to, not before.';
        },
        'A carried draught restores ' +
          Math.round(t.heal * 100) +
          '% vitality when yours falls below ' +
          Math.round(t.below * 100) +
          '%, outside Bellhollow.',
        n >= t.carry || p.gold < t.price,
        'The dispensary'
      );
    }
    if (id === 'st_lysa' && !reply && f.st_ending !== 'command') {
      const line = {
        exile:
          'They walked him to the boundary stone. I watched until I could not see him. I wanted to be sure he kept walking.',
        service: 'He works behind the ward door now. I pass it every morning.',
        pardon: 'You let him go. I know why. I am trying to know it as well as you do.'
      }[verdictOf(g, 'corven')];
      if (line) d.text = line;
    }
    return d;
  };

  // ---- The epilogue ---------------------------------------------------------------------
  /** The epilogue line for a case with a verdict, or null. story.js asks for it. */
  G.hearingLine = function (id) {
    const f = this.flags,
      v = verdictOf(this, id);
    if (!v) return null;
    if (id === 'corven')
      return {
        exile: f.st_exile_fallen
          ? 'Corven came back along the Unburied roads with the dead behind him, and fell there.'
          : 'The hearing exiled Corven. He walked out onto the Unburied roads with nothing.',
        service:
          'Corven works Mara’s wards under guard and sells the medicine he once rationed.' +
          (f.st_hearing_lysa_gone ? ' Lysa left for Riverford rather than pass his door.' : ''),
        pardon:
          'The hearing pardoned Corven. He lives in the valley as nobody’s prior.' +
          (f.st_hearing_corven_reacted
            ? ' Hester hung the mill rings where he must pass them.'
            : '')
      }[v];
    if (id === 'ysra')
      return {
        exile:
          'The hearing exiled Ysra. She left without her orders.' +
          (f.st_hearing_ysra_reacted ? ' She writes that she escorts refugees for no pay.' : ''),
        service:
          'Ysra walks the roads ahead of travellers as her sentence.' +
          (f.st_hearing_petition
            ? ' The prisoners’ families have petitioned against her wage.'
            : ''),
        pardon:
          'The hearing pardoned Ysra. She keeps Rowan’s night watch and reads the prisoners’ names before every shift.'
      }[v];
    return {
      keep: 'Mara answered before everyone, and the village let her keep her beds.',
      spare: 'You spared Mara her answer. No one has yet said aloud why the line was struck.',
      stepdown:
        'Mara answered before everyone and gave up the key to the beds.' +
        (released(this) ? ' Ilse keeps them now.' : ' The village keeps them in turns.')
    }[v];
  };
  const storyEnding = G.storyEnding;
  G.storyEnding = function () {
    const data = storyEnding.call(this),
      n = this.hearingPending().length;
    if (data && n)
      data.consequences = [
        ...(data.consequences || []),
        'The village hearing waits at the meeting table: ' +
          n +
          (n === 1 ? ' case is' : ' cases are') +
          ' still to be heard.'
      ];
    return data;
  };
})();
