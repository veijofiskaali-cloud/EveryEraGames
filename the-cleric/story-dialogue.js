'use strict';
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  C.STORY_LESSONS = {
    light: { name: 'The Open Hand', text: 'Mend grants at least 18 ward for 10 seconds.' },
    blood: {
      name: 'A Freely Given Offering',
      text: 'Mend stores 12 devotion for use when devotion falls below 25.'
    },
    nature: { name: 'The Living Threshold', text: 'Mend leaves an eight-second healing grove.' },
    shadow: {
      name: 'The Unwritten Name',
      text: 'Mend creates a six-second echo and interrupts nearby enemies.'
    }
  };
  const voices = {
    mara: {
      pupil:
        'You learned at this table. Lysa still remembers the bandages you folded. You were the one I trusted to come without asking what it would cost.',
      knowledge:
        'I heard it. Tomas looked at me and I looked away. Six patients needed the monastery’s medicine that night. I kept telling myself I would challenge Corven after they recovered.',
      chapel:
        'Before the altar, we had six beds and a stove. The oldest villagers still call them Ilse’s beds. I would like those working again.'
    },
    hester: {
      work: 'Hinges, hooks, plough shoes. My brother fitted the mill locks. I made the rings. Bring me one and I can tell you when it left this forge.',
      payment:
        'Twelve rings. The invoice said foundation braces. I took the money. My brother went down to find out why the fittings kept coming loose. He did not come back.',
      brother:
        'He sleeps with the door open. Yesterday he asked for a file. I put three on the bench so he would have to choose one.',
      after:
        'Nella’s hinge. Then the west gate. You can keep the speeches until those are finished.'
    },
    tomas: {
      night:
        'The wheel stopped before the last note. No, after it. I keep getting that wrong. Rowan’s dogs were already lying down when I looked out.',
      witness:
        'Mara stood beside me. She put her finger on the changed line. I thought she would stop me. I read it anyway. Ask her what she remembers.',
      repair:
        'The rim is sound. The words are not. I can help hold the tongue still, if you get me close enough.'
    },
    nella: {
      rations:
        'Twenty-three portions. Four need broth. Joren asks for another bowl every night and will not tell me who eats it. If you bring people home, tell me before supper.',
      agreement:
        'A new wheel, dry-season pipes, one share of the grain. That was the price I signed. Then the guards arrived with workers in chains.',
      sera: 'Wet sacks? She saw that herself? Bring the ledger back. I need to speak to those families before they hear what I called them.'
    },
    rowan: {
      spring:
        'The spring feeds the lower fields. Thalen’s wardens kept it clear. I can show you the path. I cannot promise the wardens will recognise you.',
      wardens:
        'I told them to hold the trail. One had watched it for twelve years. The other had been with us a month. I said I would come back. Their badges are still out there.'
    },
    corven: {
      winter:
        'There were houses with full bins beside houses burying children. I asked. I bargained. I threatened. The bins stayed shut. The next winter I made sure no one could refuse.',
      cost: 'The dead kept working. The grain came in. Then the mill needed living workers too. I knew what that meant. I ordered the guards to fill the places.',
      wrong:
        'Show me your stores. Your medicines. Your watch. Show me something which will still be here when you leave. Then we can discuss the price of my protection.'
    }
  };
  function record(g, flag, title, text, xp = 15) {
    if (g.flags[flag]) return false;
    g.flag(flag);
    g.addNote(title, text, { update: true });
    g.reward(title, text, xp);
    g.syncStory();
    return true;
  }
  function begin(g, flag, title, text, quest) {
    record(g, flag, title, text);
    if (quest) g.trackAdventure(quest);
    return text;
  }
  const previous = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = previous(g, id, reply);
    if (!d) return d;
    const f = g.flags,
      add = (label, action, hint, disabled = false) =>
        d.options.unshift({ label, action, hint, disabled, group: 'task' });
    for (const o of d.options) {
      const replacement = voices[id]?.[o.loreId];
      if (!replacement) continue;
      const action = o.action;
      o.action = () => {
        action();
        const title = C.NPCS[id].name + ' · ' + o.topic,
          n = g.notes.find(n => n.title === title);
        if (n) n.text = replacement;
        g._loreReply = { npc: id, id: o.loreId, text: replacement };
        g.emit('save');
        return replacement;
      };
    }
    if (!reply) {
      // The first matching line wins: later story beats come first.
      const pick = rows => rows.find(([when]) => when)?.[1];
      const line = {
        hester: () =>
          pick([
            [
              f.saintDefeated,
              'The forge is cold for the first time in weeks. I let it. What do you need?'
            ],
            [
              f.brotherSaved,
              'He asked for work this morning. I have a handle ready for him. What did you bring?'
            ],
            [f.millDone, 'The mill rings came back in a sack. Twelve. I counted them twice.'],
            [
              f.confession,
              'Tomas told me what he changed. I made rings for that mill. Ask what you need to ask.'
            ],
            [true, 'Put it on the bench. Keep your hands clear of the coals.']
          ]),
        nella: () =>
          pick([
            [
              f.saintDefeated,
              'Twenty-three portions tonight, and nobody asked me for a fifth bowl. Sit, if you want.'
            ],
            [
              f.st_council_food,
              'The expedition sacks are tied. Leave the small ones. Those are for the patients.'
            ],
            [
              f.millDone,
              'The pumps are quiet. I keep listening for them anyway. How many are coming home?'
            ],
            [
              f.millOpen,
              'You have my father’s stamp in your pack. Turn that valve before you fight anything down there.'
            ],
            [
              true,
              'I have counted this flour twice. Tell me how many people you are bringing back.'
            ]
          ]),
        tomas: () =>
          pick([
            [
              f.saintDefeated,
              'I rang it this morning. Three notes, and a pause long enough for anyone to say no.'
            ],
            [
              f.archiveRead,
              'Ilse’s vow. I copied it out four times, so my hand would remember the second line.'
            ],
            [f.confession, 'I have the book open. The line I changed is here.'],
            [true, 'Wait. Listen to the tower. There should be a pause after that note.']
          ]),
        rowan: () =>
          pick([
            [f.saintDefeated, 'The dogs sleep through the bell now. So do I, some nights.'],
            [
              f.forestDone && f.millDone,
              'Both roads are open. I walked the west one at dawn, just to be sure it was still there.'
            ],
            [
              f.forestDone && f.badgesReturned,
              'The spring runs clear. Both badges are back on the gate post. The west road is mine again.'
            ],
            [f.forestDone, 'The spring runs clear. The west road is mine again.'],
            [
              f.forestOpen,
              'Follow my marks through the copse. If they stop, turn back. Do not guess.'
            ],
            [true, 'The west road is passable as far as the burial turn. Stay off the soft ground.']
          ]),
        mara: () =>
          (f.maraIntro && (f.st_intro_done || f.st_legacy)) || f.saintDefeated
            ? pick([
                [
                  f.ab_epilogue,
                  'Ilse’s beds are full, and every patient in them knows where the door is. That is all I ever wanted from this place.'
                ],
                [
                  f.saintDefeated,
                  'The beds are full of people who are allowed to leave. I still check the door at night.'
                ],
                [
                  f.corvenDefeated,
                  'Corven’s register is on my table. I have been reading the names aloud. It takes longer than you would think.'
                ],
                [
                  f.archiveRead,
                  'Ilse’s beds. I said that name for years without once asking who she was.'
                ],
                [f.st_mara_reckoning, 'You know what I did not say. Ask me anything else.']
              ])
            : null
      }[id]?.();
      if (line) d.text = line;
    }
    if (id === 'mara') {
      if (f.st_intro && !f.st_intro_done && !f.st_legacy)
        d.options = d.options.filter(o => o.group === 'conversation');
      if (!f.maraIntro && !f.st_legacy && !f.saintDefeated) {
        d.text =
          reply ||
          'You came back. I wrote to you because your name is not in Corven’s register: he cannot use a promise you never made. Leave your pack here. Lysa cut her hand on a cart hook and the wound will not close. She remembers you. Speak to her, then use Mend beside her. The rest of the letter can wait.';
        d.options = d.options.filter(o => o.group === 'conversation');
        add(
          'I read your letter. I will help Lysa.',
          () => {
            g.flag('maraIntro');
            g.flag('altar');
            g.flag('st_intro');
            g.flags.cryptOpen = false;
            g.syncStory();
            g.addNote(
              'A familiar face',
              'Lysa waits beside Mara in the market square. Speak to her and cast Mend nearby. The village seems quiet, but the bell has not sounded right in weeks.'
            );
            g.emit('save');
            return 'She is beside the table. Use your own prayer. Mine has stopped answering.';
          },
          'Speak to Lysa beside the square, then press your Mend key.'
        );
      }
      if (f.st_toll_broken && !f.st_intro_done)
        add('Lysa spoke with another voice. My prayer stopped it.', () => {
          record(
            g,
            'st_intro_done',
            'The first refusal',
            'The bell directed Lysa to the gate. Your prayer freed her. Mara sends you to recover the chapel seal and find the source of the command.',
            30
          );
          g.flag('cryptOpen');
          g.emit('save');
          return 'She said the same words as the people taken last week. We have a way to interrupt it now. The chapel seal is below the cemetery, west along the burial road. Bring it back and we will learn what the bell is doing.';
        });
      if (f.confession && !f.st_mara_reckoning && !f.st_legacy) {
        const answer = (choice, text) => {
          g.flag('st_mara_answer', choice);
          record(
            g,
            'st_mara_reckoning',
            'What Mara remembers',
            'Mara saw Corven’s changed line on the night it was read and said nothing. Six patients needed the monastery’s medicine.',
            20
          );
          g.emit('save');
          return text;
        };
        if (!reply)
          d.text =
            'Tomas told you. Good. I would rather hear it from you than keep waiting for it.';
        add(
          'You saw the changed line. Why did you stay silent?',
          () =>
            answer(
              'pressed',
              'Because six patients needed the monastery’s medicine that night, and Corven held the key. I told myself I would challenge him once they recovered. They recovered. I did not. Ask me again at the village meeting, and I will answer in front of everyone.'
            ),
          'Press Mara about the night the covenant was changed.'
        );
        add(
          'Tomas told me. I am not here to judge you.',
          () =>
            answer(
              'forgiven',
              'Then you are kinder than I have been to myself. I saw his finger on the line and looked away. I will not look away again. Go to Rowan and Nella. I will keep the beds ready.'
            ),
          'Let Mara carry it in her own way.'
        );
      }
      if (f.pactInterpreted && !f.ab_started)
        add(
          'We need a treatment without Corven. Where are his patients?',
          () => {
            g.flag('st_wards_open');
            g.flag('ab_started');
            g.trackAdventure('ab_portion');
            g.addNote(
              'The patients before the Last Bell',
              'The House of the Unquiet holds the medicine and release rite. Ask Nella about the extra portion, then Hester or Tomas about the household. This investigation can change the final descent.'
            );
            g.emit('save');
            return 'Nella has been taking food to a household on the northern burial road. Start with her. If we can separate a patient from the binding, we can try the same rite on the person inside the bell.';
          },
          'Opens the House of the Unquiet during the main campaign.'
        );
      if (f.archiveOpen && !f.st_shrine_open)
        add('Where did the earlier clerics keep their vows?', () =>
          begin(
            g,
            'st_shrine_open',
            'The unfinished vow',
            'Take the high road toward Hillwatch. The abandoned sanctuary lies west of the abbey track. Read the keeper’s name, vow and failure before approaching its altar.',
            'st_shrine'
          )
        );
      if (f.pactInterpreted && !f.saintDefeated)
        add('Gather the village. We need a plan for the bell.', () => {
          g.flag('st_council_open');
          g.syncStory();
          g.emit('dialog', { id: 'st_council' });
          return null;
        });
      if (f.st_ending) {
        d.options = d.options.filter(o => o.label !== 'What should become of the chapel?');
        add('Walk through what our choice has changed.', () => {
          g.emit('ending');
          return null;
        });
        if (!reply)
          d.text =
            f.st_ending === 'command'
              ? 'You have given me permission to keep treating people. I remember when I did not need it.'
              : (f.st_hearing_lysa_gone ? 'Lysa has gone to Riverford.' : 'Lysa has gone home.') +
                ' There are still patients waiting. Sit down if you want to talk; you can fold these bandages while we do.';
      }
    }
    if (id === 'st_lysa') {
      d.text =
        reply ||
        (f.st_ending === 'command'
          ? 'May I go through the gate?'
          : f.st_procession_done
            ? 'Nella burned the cloth from that coffin. I kept the thread. I want to mend something with it.'
            : f.st_toll_broken
              ? 'I knew the road. I knew my feet were moving. I could not decide to stop.'
              : f.st_first_toll
                ? 'Come to the gate. Come to the gate.'
                : f.st_patient_healed
                  ? 'The pain has stopped. I can move my fingers again.'
                  : C.NPCS.st_lysa.intro);
      if (f.st_intro && f.st_patient_healed && !f.st_first_toll)
        add('Let the dressing dry. Stay beside Lysa.', () => {
          g.emit('screen', { id: 'close' });
          return null;
        });
      if (
        f.st_intro &&
        !f.st_intro_done &&
        (!f.st_patient_healed || (f.st_first_toll && !f.st_toll_broken))
      )
        add(
          f.st_first_toll && !f.st_toll_broken
            ? 'Mend the binding around her.'
            : 'Mend Lysa’s injured hand.',
          () => {
            const l = g.npcs.find(n => n.npc === 'st_lysa');
            if (!l || Math.hypot(l.x - g.player.x, l.y - g.player.y) > 3)
              return 'Come closer. I cannot hear you from there.';
            // Review F18: Mend still settling from the last cast used to close this
            // window and fail without a word. Say how long to wait and keep it open.
            const p = g.player;
            if (p.healCD > 0 || p.healCast)
              return 'Your last prayer is still settling. Step back for ' +
                Math.max(1, Math.ceil(p.healCD || p.healCast)) +
                ' s, then mend me (or press your Mend key beside me).';
            g.emit('screen', { id: 'close' });
            if (!g.heal() && g.player.faith >= (p.mendStyle === 'quick' ? 22 : 30))
              g.toast('Mend did not begin', 'Stand still a moment, then press your Mend key beside Lysa.', true);
            return null;
          },
          'Uses your normal Mend prayer. You can also cast it beside her with its key.'
        );
      if (f.st_council_open && f.st_toll_broken && !f.st_donor_consent)
        add('Would you freely help with a blood rite?', () => {
          record(
            g,
            'st_donor_consent',
            'Lysa’s offering',
            'Lysa agrees to a measured offering. The blood release rite begins with a stronger ward.',
            0
          );
          return 'A small offering, with Mara here. I decide when it stops. Write that part down too.';
        });
    }
    if (id === 'st_traveller')
      d.text =
        reply ||
        (!f.st_corven_first && g.npcs.some(n => n.npc === 'st_prior')
          ? 'It hurts when I breathe. Tell him to hurry.'
          : f.st_corven_first
          ? 'I can take a full breath again. For a moment I heard myself repeat his words. He said I can leave. I want to hear Mara say it too.'
          : C.NPCS.st_traveller.intro);
    if (id === 'st_prior') {
      d.text =
        reply ||
        (!f.st_corven_first
          ? 'The traveller’s fever has reached her chest. Mara has done what she can. Stand there and watch.'
          : !f.millDone
            ? 'The fever is gone. She can leave when she can walk. Tell Mara I have room for the other patients.'
            : 'The mill is empty. The wards still need hands. Send the recovered patients to me before the next service.');
      if (!f.st_corven_first)
        add(
          'Watch Corven treat the traveller.',
          () => {
            g.flag('st_miracle_started');
            g._stScene = { kind: 'miracle', time: 3 };
            g.emit('screen', { id: 'close' });
            g.sound('light');
            g.fx.push({
              type: 'beam',
              x: 51,
              y: 48,
              tx: 52,
              ty: 46,
              domain: 'light',
              life: 1.2,
              total: 1.2,
              r: 2
            });
            return null;
          },
          'A short scene plays in the square.'
        );
      if (f.st_corven_first && !f.millDone)
        add('I heard your promise. She is free to leave.', () => {
          g.flag('st_prior_departed');
          g.syncStory();
          g.emit('save');
          return 'When she is well enough. You heard me.';
        });
      if (f.st_corven_first && f.millDone && !f.st_corven_demand) {
        const answer = choice => {
          g.flag('st_demand_answer', choice);
          g.flag('st_wards_open');
          record(
            g,
            'st_corven_demand',
            'The prior’s demand',
            'Corven demanded the recovered patients after the mill fell silent. Rowan has seen a funeral party travelling without a mourner. Ask him about the night procession.',
            30
          );
          return choice === 'refuse'
            ? 'Then you will see how much work those wards require. Ysra will bring you the written order.'
            : 'Ask them, then. I need their hands by the next service. The order is already on the road.';
        };
        add('The recovered patients will decide for themselves.', () => answer('ask'));
        add('You will take no one from this village.', () => answer('refuse'));
      }
    }
    if (id === 'nella') {
      if (f.confession && !f.st_house_open)
        add('You mentioned another bowl for Joren’s house.', () =>
          begin(
            g,
            'st_house_open',
            'Behind the shutters',
            'Joren’s house lies beyond the western burial road. Read his account and examine the cupboard lock. Bring the lock to Hester before touching the handbell.',
            'st_house'
          )
        );
      if (f.st_procession_cloth && !f.st_procession_named)
        add('Show the flour-stained burial cloth.', () => {
          record(
            g,
            'st_procession_named',
            'A funeral for Lysa',
            'Nella made the cloth for Lysa’s bed. The procession is collecting a person who is still alive. Recover its order and turn the coffin away from the monastery.',
            20
          );
          return 'I stitched that corner yesterday. It was on Lysa’s bed. She is here, she is alive. Go back to that procession and find out whose name they put on the lid.';
        });
      if (f.st_procession_done && !f.st_hearing_lysa_gone && !reply)
        d.text =
          'Lysa is helping me count. She keeps talking while she works. I have stopped asking her to be quiet.';
    }
    if (id === 'hester') {
      if (f.st_house_lock && !f.st_house_identified)
        add('Show the bent cupboard lock.', () => {
          record(
            g,
            'st_house_identified',
            'The bell inside the cupboard',
            'Hester recognises the lock. Joren wrapped the bell before it started ringing through the wood. Read the household account, silence the bell, then mend the hearth binding.',
            20
          );
          return 'Mine. Fitted it last month. The screws pulled through from the inside. Joren wrapped a handbell in there. Stop its sound first. If you hit the cupboard while it is ringing, you give it somewhere else to go.';
        });
      if (f.graveDefeated && !f.st_knight_3)
        add('A sworn mace is following Corven’s orders.', () => {
          g.trackAdventure('st_knight_quest');
          return 'Ysra. I sharpened her first blade. She watches which stroke you favour. Change your rhythm if you meet her again. The cemetery, the mill cells, then the prior’s vigil: that is her collection road.';
        });
    }
    if (id === 'rowan' && f.millDone && !f.st_procession_open)
      add('Tell me about the funeral without mourners.', () =>
        begin(
          g,
          'st_procession_open',
          'A funeral for the living',
          'A procession follows the southern burial track near the pilgrims’ road. Find the cloth and show it to Nella. Recover the collector’s order before turning the coffin.',
          'st_procession'
        )
      );
    if (id === 'st_knight') {
      d.text =
        reply ||
        (f.st_knight_3
          ? 'The prior wrote “return every recovered patient”. I carried that order. I have no defence left for it.'
          : f.st_knight_2
            ? 'I read the order. I know it contradicts his promise. Put down the bellbinder. I will not ask again.'
            : f.st_knight_1
              ? 'You have opened cells the prior ordered shut. I brought a different guard for your favourite strike.'
              : 'The seal belongs to the chapel. The prior speaks for the chapel. Hand it over.');
      if (!f.st_knight_3)
        add('These people leave with me. Defend your order.', () => {
          g.beginKnight();
          return null;
        });
      if (f.st_collection_order && !f.st_knight_3)
        add('Show Corven’s permanent collection order.', () => {
          g.flag('st_ysra_evidence');
          g.emit('save');
          return 'That is his hand. I heard him promise they could leave. Give me a moment. No. I still have my orders.';
        });
      if (f.st_knight_3 && !f.st_ysra_fate) {
        const fate = (value, text) => {
          g.flag('st_ysra_fate', value);
          g.npcs = g.npcs.filter(n => n.npc !== 'st_knight');
          g.addNote('Ysra’s decision', text);
          g.emit('save');
          return text;
        };
        add('Leave your weapon and take the road out.', () =>
          fate('released', 'Ysra leaves the valley on foot. Her mace remains with you.')
        );
        add('You will answer for the prisoners here.', () =>
          fate('judgment', 'Ysra accepts custody. Rowan will bring her before the village.')
        );
        add(
          'Help Rowan keep the road open.',
          () =>
            fate(
              'ally',
              'Ysra agrees to keep the road with Rowan. In the final battle her work weakens the bell’s body, unless you claim the covenant yourself.'
            ),
          f.st_ysra_evidence
            ? 'She has seen the order which broke Corven’s promise.'
            : 'Show her the collection order before asking her to change sides.',
          !f.st_ysra_evidence
        );
      }
    }
    if (id === 'corven') {
      if (!reply)
        d.text =
          'You brought the book. I sent you patients who could breathe again. Tell me which of those things your village needed first.';
      if (f.st_collection_order && !f.st_corven_exposed)
        add('Present your signed order. You promised they could leave.', () => {
          record(
            g,
            'st_corven_exposed',
            'The broken promise',
            'Corven promised freedom, then ordered permanent service. His defence falters. His first battle begins with less vitality.',
            30
          );
          return 'The protection was failing. I changed the terms. Yes, after I spoke to you. I knew what I was asking Ysra to do.';
        });
      if (f.ab_fever_done && f.ab_rite_done)
        add(
          'The wards have medicine. We separated a patient from the binding.',
          () =>
            'For how long? I have kept these wards through three winters. Bring me your answer after the next one.'
        );
    }
    if (id === 'st_household')
      d.text =
        reply ||
        (f.st_house_done
          ? 'The cupboard is quiet. I am taking the table home first. Nella can keep the extra bowls until we are settled.'
          : 'The cupboard rings after dark. The house book is in the bedroom. Hester fitted the lock. I have told you everything I know.');
    if (id === 'st_healer')
      d.text =
        reply ||
        'Water, please. After that, tell me how long I have been here. I remember the first patient. I do not remember agreeing to keep the others.';
    if (id === 'st_predecessor') {
      d.text =
        reply ||
        'The barred threshold opens. A worn prayer book remains on the altar. Choose the promise you will carry from this place.';
      if (f.st_keeper_dead && f.st_shrine_name && f.st_shrine_vow && f.st_shrine_failure)
        for (const domain of g.player.unlocked) {
          const lesson = C.STORY_LESSONS[domain];
          add(
            C.DOMAINS[domain].god + ' · ' + lesson.name,
            () => {
              g.flag('st_shrine_domain', domain);
              record(g, 'st_shrine_done', 'The unfinished vow', lesson.text, 100);
              g.acquire('st_pilgrim_token');
              g.emit('save');
              return lesson.text + ' You can return to this altar to change the lesson.';
            },
            lesson.text
          );
        }
    }
    if (id === 'st_council') {
      g.flag('st_council_open');
      d.text =
        reply ||
        (f.saintDefeated
          ? 'The table is still in the square. Nella’s ration book lies open on a new page. Hester has taken back her tools. Rowan’s map has more roads on it than it had. Nobody has moved the bench where the patients sat.'
          : 'Nella brings the ration book. Hester lays the bellbinder on the table. Rowan marks the roads he can hold. Mara asks where the returning patients will sleep. The village can carry two of these three. What you choose goes with you to the Last Bell, and what you leave behind stays behind. Then choose a plan for the bell.');
      const preparations = ['st_council_food', 'st_council_medicine', 'st_council_watch'],
        made = preparations.filter(k => f[k]).length,
        full = made >= C.COUNCIL_PREPARATIONS;
      for (const [flag, label, ready, text, cost] of [
        [
          'st_council_food',
          'Nella: set aside food for the households and expedition.',
          f.flourResolved || f.orchardRestored,
          'Return the missing flour or restore Sera’s orchard. Food gives 55 reserve devotion in the last battle.',
          'Without it, the households go hungry after the bell.'
        ],
        [
          'st_council_medicine',
          'Mara: bring the medicine and open the patient beds.',
          f.ab_fever_done,
          'Distribute the ward medicine. Medical preparation grants 40 protection at the last battle.',
          'Without it, the returning patients have beds and nothing more.'
        ],
        [
          'st_council_watch',
          'Rowan: organise the road watch.',
          f.forestDone && (f.ferryRestored || f.watchRestored || f.st_procession_done),
          'Free the forest, and do one of these: restore the ferry, restore Hillwatch or turn the procession. The watch reduces the final enemy’s damage by 15%.',
          'Without it, no one watches the outer roads.'
        ]
      ])
        if (!f[flag] && !f.st_ending)
          add(
            label,
            () => {
              if (!ready || g.flags.st_final_started || full)
                return 'That preparation is not available now.';
              record(g, flag, 'The village prepares', text, 20);
              return flag === 'st_council_food'
                ? 'Nella ties the first sack and asks Hester to carry it.'
                : flag === 'st_council_medicine'
                  ? 'Mara gives Lysa the linen bundle and opens the southern room.'
                  : 'Rowan marks three posts. The first patrol leaves before dusk.';
            },
            full
              ? 'The village has made two preparations and can carry no more. ' + cost
              : text +
                  ' Two of three: ' +
                  (made ? 'this would be the last.' : 'a preparation made cannot be undone.') +
                  ' ' +
                  cost,
            !ready || !!f.st_final_started || full
          );
      if (!f.saintDefeated)
        for (const plan of g.storyPlans())
          add(
            (f.st_plan === plan.id ? 'Chosen: ' : 'Plan: ') + plan.name,
            () =>
              g.chooseStoryPlan(plan.id)
                ? 'The meeting records the plan. Finish Hester’s bellbinder preparation, then tell Mara you are ready.'
                : 'The descent is already under way.',
            plan.text,
            !plan.ready || !!f.st_final_started
          );
      add('Read the preparations already agreed.', () =>
        [
          made > C.COUNCIL_PREPARATIONS
            ? 'Preparations: all three, agreed before the village could carry only two'
            : 'Preparations: ' + made + ' of ' + C.COUNCIL_PREPARATIONS,
          'Food: ' + (f.st_council_food ? 'packed' : full ? 'left behind' : 'not arranged'),
          'Medicine: ' + (f.st_council_medicine ? 'ready' : full ? 'left behind' : 'not arranged'),
          'Road watch: ' + (f.st_council_watch ? 'posted' : full ? 'left behind' : 'not arranged'),
          'Plan: ' + (g.storyPlans().find(p => p.id === f.st_plan)?.name || 'not chosen')
        ].join('\n')
      );
    }
    return d;
  };
  const startCorven = G.startCorven;
  G.startCorven = function () {
    const ok = startCorven.call(this);
    if (ok && this.flags.st_corven_exposed) {
      const e = this.enemies.find(e => e.type === 'corven');
      if (e) e.hp = Math.round(e.hp * 0.82);
    }
    return ok;
  };
})();
