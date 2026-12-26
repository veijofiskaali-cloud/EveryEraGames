'use strict';
(() => {
  const C = Cleric;
  const heard = (g, npc, id) => !!g.flags['lore_' + npc + '_' + id];
  const always = () => true;
  const topics = {
    mara: [
      {
        id: 'pupil',
        topic: 'Your pupil',
        label: 'Why did you ask me to come?',
        when: always,
        text: g =>
          'You left before the new covenant was sworn. Your name is absent from its register, so the bell has no promise of yours to turn against you. I remembered your first healing lesson. You asked whether the wounded man wanted our prayer before you touched him. I need someone who still asks.'
      },
      {
        id: 'chapel',
        topic: 'The old chapel',
        // Corven has not been introduced yet when this topic first appears.
        label: 'What did this village promise before the new covenant?',
        when: g => g.flags.maraIntro,
        text: g =>
          'After the fever winter, people brought their spare boards here. We made a room for the sick before we raised an altar. The old promise was practical: a bed, broth, and someone to sit through the night. Corven offered to make sure we would never fail one another again. We heard the comfort in that offer. We did not examine its terms.'
      },
      {
        id: 'knowledge',
        topic: 'Tomas’s account',
        label: 'Tomas says you heard the changed words.',
        when: g => g.flags.confession && heard(g, 'tomas', 'witness'),
        text: g =>
          'I did. The blessing said “we consent” where the older service asked “do you consent?” I told myself it was a copyist’s mistake. We had six people waiting for medicine, and Corven controlled the monastery stores. I feared losing them. Tomas is responsible for what he wrote. I am responsible for what I let stand.'
      },
      {
        id: 'refusal',
        topic: 'The right to refuse',
        label: 'What changes when we recover the original covenant?',
        when: g => g.flags.archiveRead,
        text: g =>
          'Auren did not make us incapable of error. Neither did the saint. The original covenant allowed a household to leave. Corven removed that condition and called the result protection. Returning the old words will expose his claim. It will not make us innocent or decide how the village should live afterward.'
      },
      {
        id: 'dawn',
        topic: 'Tomorrow',
        label: 'What will you do now?',
        when: g => g.flags.saintDefeated,
        text: g =>
          g.flags.ending === 'watch'
            ? 'I will keep treating people. The watch can govern the square without deciding which prayers belong beside a sickbed. You have given us decisions to make, and the work of living with them.'
            : g.flags.ending === 'temple'
              ? 'Ilse asks for water, then for her old bag. I will treat beside her as long as she can stand. She wants her vow read aloud at every bed, both lines of it: treat anyone who comes freely, and let every patient leave.'
              : 'The bell answers to you now, and people come when it rings. I will read every word of your covenant aloud before anyone signs it. Those who decline will still receive medicine from me. If the chapel cannot keep that promise, it should not ask for another, and I will tell them so.'
      }
    ],
    tomas: [
      {
        id: 'trade',
        topic: 'Bell work',
        label: 'How did you become the bellringer?',
        when: g => g.flags.maraIntro,
        text: g =>
          'My mother tuned handbells. I learned to hear cracks before I could read. When she died, I took the tower and her account book. Most of my work was ropes, oil, and knowing whose funeral required a slow toll. Then Corven asked me to copy a service. I thought reading words was the smaller responsibility.'
      },
      {
        id: 'night',
        topic: 'The first toll',
        label: 'Tell me about the night the village changed.',
        when: g => g.flags.chapelRestored,
        text: g =>
          'I rang for evening gathering. Nella’s wheel stopped, but its water kept running. Rowan’s dogs lay down together. No one screamed until the bell fell silent. I said the bell had sounded normal. Its metal had. I had no honest account of the words we had put inside it.'
      },
      {
        id: 'witness',
        topic: 'Who heard it',
        label: 'Who else heard the altered service?',
        when: g => g.flags.confession && heard(g, 'tomas', 'night'),
        text: g =>
          'Mara stood beside the register. She paused at the new sentence. I waited for her to object, and she waited for me to stop reading. The prior did not need to threaten either of us that evening. We each let the other person’s silence excuse our own. Ask her. She deserves the chance to answer you herself.'
      },
      {
        id: 'repair',
        topic: 'A repair',
        label: 'Can you repair the bell?',
        when: g => g.flags.confession,
        text: g =>
          'I can replace its tongue and tune a cracked rim. I cannot make the old service unspoken. If the bell rings again, I want someone else beside the rope, with the right to stop me. That is a repair I should have asked for before this began.'
      },
      {
        id: 'names',
        topic: 'The small candles',
        label: 'Whose names belong to the recovered candles?',
        when: g => g.flags.votivesReturned,
        text: g =>
          'Oren, who repaired roofs. His sister Pell, who kept the west gate keys. Little Senn, who insisted on carrying a candle twice the size of his hand. I kept saying “three missing people” because I could say it without stopping. They had names before they became my task.'
      }
    ],
    hester: [
      {
        id: 'work',
        topic: 'The forge',
        label: 'What did you make before the bell changed?',
        when: always,
        text: g =>
          'Hinges. Plough shoes. More cooking hooks than swords. My brother fitted locks at the mill. We used to argue over whether a good lock keeps something safe or keeps someone out. I thought the difference belonged to whoever paid us. I have had time to reconsider.'
      },
      {
        id: 'iron',
        topic: 'The new engraving',
        label: 'What does the bell fragment tell you?',
        when: g => g.flags.graveDefeated,
        text: g =>
          'The new cuts crossed an older inscription. Whoever did it worked slowly enough to know what they were removing. The bell did not change through age or damage. That matters. Tomas can tell you which words changed. I can tell you someone chose to cut them.'
      },
      {
        id: 'payment',
        topic: 'The iron order',
        label: 'Did the monastery buy its iron from you?',
        when: g => g.flags.confession && heard(g, 'hester', 'iron'),
        text: g =>
          'Yes. Pipe collars, hinges, and twelve binding rings. The order said the rings would brace the mill foundations. I signed it and took payment. Nella thought the work would repair the wheel. My brother went to inspect it when the fittings failed. I have not forgiven myself for being satisfied with the invoice.'
      },
      {
        id: 'brother',
        topic: 'Home again',
        label: 'How is your brother?',
        when: g => g.flags.brotherSaved,
        text: g =>
          'He checks every latch before he sleeps. I leave the back door open when the weather allows. He says he wants work, so I give him tools which need mending and let him decide when to begin. I will not tell him he is safe often enough to make him stop speaking about it.'
      },
      {
        id: 'after',
        topic: 'The next order',
        label: 'What will you build after this?',
        when: g => g.flags.saintDefeated,
        text: g =>
          'A public storehouse, with two keys held by different people. Then a new hinge for Nella’s door. Her oldest repair has survived three winters because I kept finding more urgent work. Ask me about great plans after I have finished the hinge.'
      }
    ],
    nella: [
      {
        id: 'rations',
        topic: 'The ration book',
        label: 'How do you decide who receives food?',
        when: g => g.flags.maraIntro,
        text: g =>
          'I write down who eats, who works, and who needs more than they can earn. A child’s share is not a debt. The fever patients need broth even if everyone else thinks equal portions look fairer. Corven offered a storehouse which would never run empty. I wanted to believe him because my figures did not reach spring.'
      },
      {
        id: 'sacks',
        topic: 'The missing sacks',
        label: 'Why were you certain the flour had been stolen?',
        when: g => g.flags.flourStarted,
        text: g =>
          'The sacks vanished and the storehouse door was forced. I saw the broken latch before I saw the rising water. A missing sack is a number I can explain. A family trying to save it asks more difficult questions. Sera saw the crofters leave. Ask what she saw before you repeat my accusation.'
      },
      {
        id: 'agreement',
        topic: 'The mill bargain',
        label: 'What did Corven promise the mill?',
        when: g => g.flags.confession,
        text: g =>
          'New pipes and a wheel which would turn through the dry season. I agreed to give the monastery part of the grain. That was the bargain I made. When the guards brought people instead of mechanics, I broke the auxiliary valve and ran. I left workers behind. Naming his deception does not bring them home.'
      },
      {
        id: 'sera',
        topic: 'Sera’s account',
        label: 'Sera says the families carried flour away from the flood.',
        when: g => heard(g, 'sera', 'families') && !g.flags.flourResolved,
        text: g =>
          'Then “stolen” was my conclusion, not what I knew. Bring me the ledger and we can count what survived. The families still need a share, whether the sacks end up here or in the bakehouse. I will speak to them myself. They should not have to make their case through you alone.'
      },
      {
        id: 'choice',
        topic: 'The families',
        label: 'How did the flour decision work out?',
        when: g => g.flags.flourResolved,
        text: g =>
          g.flags.flourChoice === 'shared'
            ? 'The families kept their share and sent one person to help count the rest. Our store is smaller, and everyone knows what it contains. That makes the next decision easier to discuss. It does not make winter shorter.'
            : 'The sacks are in the common store. The families come to the count each morning and receive their share before we set anything aside. Central stores are useful. A locked door and an unexplained ledger would make us repeat the problem.'
      }
    ],
    rowan: [
      {
        id: 'border',
        topic: 'The village wall',
        label: 'What can the new watch keep outside?',
        when: g => g.flags.maraIntro,
        text: g =>
          'A hungry wolf. A raider who would rather find an easier gate. The wall cannot stop a bad order spoken inside the square. We need a gate because people must come and go. A village which mistakes every departure for a threat has already chosen the wrong kind of safety.'
      },
      {
        id: 'spring',
        topic: 'The old spring',
        label: 'Why did the wardens protect Thalen’s spring?',
        when: g => g.flags.forestOpen,
        text: g =>
          'Because the water reaches every field below it. Some wardens prayed to Thalen, some to Auren, and some watched the weather. We could work together without settling which of us understood the water best. Corven wanted one promise from every mouth. He called our older arrangement disorder.'
      },
      {
        id: 'wardens',
        topic: 'The lost wardens',
        label: 'Why did the two wardens remain behind?',
        when: g => g.flags.badgeQuest,
        text: g =>
          g.flags.badgesReturned
            ? 'I ordered them to hold the trail while I brought the villagers back. Their badges are here now. I can explain why I gave the order. I cannot ask their families to be satisfied with the explanation. They will hear the whole account.'
            : 'I ordered them to hold the trail while I brought the villagers back. One was older than me and knew the wood better. The other had joined that month. I told both of them I would return. Find their badges if you can. I will give their families an answer, even if it condemns my decision.'
      },
      {
        id: 'memory',
        topic: 'A borrowed memory',
        label: 'Can we trust what the forest remembers?',
        when: g => g.flags.namesFound || g.flags.forestDone,
        text: g =>
          'A memory can keep a name and still lose the reason someone spoke it. Compare the roots with Elian’s records and the people who survived. Do not make Thalen say more than the evidence allows. The prior turned one broken account into a command. We need not answer him with another.'
      }
    ],
    elian: [
      {
        id: 'copy',
        topic: 'An honest copy',
        label: 'Does a written record settle what happened?',
        when: always,
        text: g =>
          'A record tells you what someone chose to preserve. I used to leave out repeated objections when I copied meeting notes. It made the pages easier to read. It also made a contested decision look unanimous. Ask who wrote a record, who could correct it, and whose words were too inconvenient to keep.'
      },
      {
        id: 'pages',
        topic: 'The missing pages',
        label: 'Did you remove objections from the covenant record?',
        when: g => heard(g, 'elian', 'copy') && g.flags.confession,
        text: g =>
          'From the public copy, yes. The original objections went into a separate bundle. I told myself a reader could consult it. Then the prior moved the bundle to an archive no villager could enter. I had already made their disagreement disappear from the page everyone was allowed to see.'
      },
      {
        id: 'corven',
        topic: 'The prior’s certainty',
        label: 'What did Corven say about the omitted names?',
        when: g => heard(g, 'elian', 'pages') && g.flags.archiveRead,
        text: g =>
          'He said refusal given in fear was not a person’s true will. I asked who would decide which refusals counted. He answered, “Someone able to bear the responsibility.” He meant himself. The record preserves his answer. If you confront him, ask what would make him admit he was wrong.'
      },
      {
        id: 'witnesses',
        topic: 'The three witnesses',
        label: 'Why do the depositions matter to the bound archivist?',
        when: g => g.flags.testimonyRequest,
        text: g =>
          'The archivist was ordered to preserve a unanimous covenant. He is bound to a record from which every refusal was removed. Recover the ferryman, stonecutter, and keeper’s depositions, then read them together at the lectern. A complete record gives him a duty which conflicts with the prior’s command.'
      },
      {
        id: 'record',
        topic: 'The public record',
        label: 'What will you do with the recovered testimony?',
        when: g => g.flags.testimonyReturned,
        text: g =>
          (g.flags.testimonyResolution === 'released'
            ? 'You freed the archivist by giving him the evidence he had been denied. '
            : 'The archivist died, but the people he could not record will still be heard. ') +
          'I will keep the objections beside the decisions, in the same volume. There will be copies at the chapel, storehouse, and ferry. A record which only I can correct would leave the old arrangement in place.'
      }
    ],
    sera: [
      {
        id: 'hives',
        topic: 'Keeping bees',
        label: 'Why stay with the hives?',
        when: always,
        text: g =>
          'They need water and someone to notice a blocked entrance. Leaving them would not punish the prior. It would leave us without wax for candles and fruit for next season. I know what this work changes. That helps on mornings when the bell makes every larger promise sound suspicious.'
      },
      {
        id: 'ash',
        topic: 'The ash cantor',
        label: 'What happened at the old smokehouse?',
        when: g => g.flags.orchardRequest,
        text: g =>
          'The keeper used smoke to calm the colonies while he worked. After the new toll he packed the entrances shut and kept feeding the fire. He repeats the same careful movements. The living purpose has gone out of them. Clear the hive mouths before releasing the spring. We should save what remains inside.'
      },
      {
        id: 'families',
        topic: 'The crofters',
        label: 'Did you see who took Nella’s flour?',
        when: g => g.flags.flourStarted || heard(g, 'nella', 'sacks'),
        text: g =>
          'Two families, carrying wet sacks away from the burst channel. They broke the storehouse latch because the lower doorway had jammed. I gave them a dry cloth for the ledger. Nella was at the mill and did not see that part. Search the bakehouse and let the ledger tell her what survived.'
      },
      {
        id: 'choice',
        topic: 'The orchard’s return',
        label: 'What has changed since the spring reopened?',
        when: g => g.flags.orchardRestored,
        text: g =>
          g.flags.orchardChoice === 'mending'
            ? 'We wash linen in clean water again. Mara receives a bundle every morning. Your wraps came from the first cloth we could spare. I also planted two new rows. You will not see their fruit this season, but someone has to begin before the result is certain.'
            : 'Hester has the smokehouse iron. We can repair the hive frames and keep the spring gate open without tying it to a tree. Your gauntlets were the keeper’s. Use them for work he can no longer finish, and we will keep the orchard growing.'
      }
    ],
    corven: [
      {
        id: 'winter',
        topic: 'The fever winter',
        label: 'What made you seek a single will for the village?',
        when: g => g.flags.archiveRead && !g.flags.corvenDefeated,
        text: g =>
          'I watched households hide grain while children died two doors away. Every neighbour had a reason. Every reason sounded defensible when considered alone. I decided Bellhollow would survive the next winter without asking which duty someone felt prepared to accept. You call the result captivity. I remember what our freedom permitted.'
      },
      {
        id: 'cost',
        topic: 'The cost',
        label: 'You bound the people you claimed to protect.',
        when: g => g.flags.archiveRead && heard(g, 'corven', 'winter') && !g.flags.corvenDefeated,
        text: g =>
          'I did. The first bindings were temporary. When the protection began to fail, I extended them. Then the dead would not rest and the mill required living labour. There was a point at which stopping would have admitted every earlier cost was wasted. I passed it knowingly. I will not pretend the bell made that choice for me.'
      },
      {
        id: 'wrong',
        topic: 'A contrary witness',
        label: 'Elian asks what would prove you wrong.',
        when: g => g.flags.archiveRead && heard(g, 'elian', 'corven') && !g.flags.corvenDefeated,
        text: g =>
          'Show me a village which accepts hardship without abandoning its weakest. I would have called that proof once. Now I would ask how long it lasts. Yes, I hear the convenience in that answer. My doubt no longer sets a limit on the bargain. It only supplies another reason to continue.'
      },
      {
        id: 'saint',
        topic: 'The saint’s refusal',
        label: 'The burial rite says the saint could refuse the covenant.',
        when: g => g.flags.burialRite && !g.flags.corvenDefeated,
        text: g =>
          'The saint refused to be worshipped while alive. I read the same account. I told myself the later generations understood the gift better than its giver. The bell holds the body, the name, and every promise made in that name. If the saint still has a will of its own, I have not allowed it to speak.'
      }
    ]
  };
  const key = (npc, id) => 'lore_' + npc + '_' + id;
  C.LORE = {
    revision: 1,
    people: Object.keys(topics),
    topicCount: Object.values(topics).reduce((n, list) => n + list.length, 0)
  };
  C.Game.prototype.conversationMemories = function (npc) {
    return Object.entries(topics)
      .filter(([id]) => !npc || id === npc)
      .flatMap(([id, list]) =>
        list
          .filter(t => heard(this, id, t.id))
          .map(t => ({
            id: t.id,
            npc: id,
            speaker: C.NPCS[id].name,
            topic: t.topic,
            title: C.NPCS[id].name + ' · ' + t.topic,
            text:
              this.notes.find(n => n.title === C.NPCS[id].name + ' · ' + t.topic)?.text ||
              t.text(this)
          }))
      );
  };
  const previous = C.dialogue;
  C.dialogue = function (g, id, reply) {
    const d = previous(g, id, reply);
    if (!d) return d;
    const list = topics[id] || [];
    if (!reply) {
      if (id === 'mara' && g.flags.saintDefeated)
        d.text =
          'The square is full of people speaking over one another. I had forgotten how much patience a living village requires. I would like to remember it this time.';
      if (id === 'hester' && g.flags.brotherReported)
        d.text =
          'My brother is at the workbench. He asked me to stop checking whether he was still there. I am trying. What do you need?';
      if (id === 'tomas' && g.flags.confession)
        d.text =
          'I have left the service book open at the sentence I changed. Ask what you need. I will answer without pretending the words wrote themselves.';
      if (id === 'nella' && g.flags.flourResolved)
        d.text =
          'The ledger is open. The families know their shares. We still have decisions to make, but at least we are working from the same count.';
      if (id === 'rowan' && g.flags.badgesReturned)
        d.text =
          'Their badges hang inside the gate. Their names are written beneath them. I will tell you what I know of the road, and what I only hope.';
      if (id === 'elian' && g.flags.testimonyReturned)
        d.text =
          'The three depositions now sit beside the covenant. No separate bundle, no permission required. I have begun the second copy.';
      if (id === 'sera' && g.flags.orchardRestored)
        d.text =
          'The bees are using the cleared entrances. I have stopped counting them every time I pass. Tell me what you need.';
    }
    for (const option of d.options) if (!option.group) option.group = 'task';
    for (const t of list)
      if (t.when(g)) {
        d.options.push({
          topic: t.topic,
          label: t.label,
          group: 'conversation',
          heard: heard(g, id, t.id),
          loreId: t.id,
          action: () => {
            // Recheck the gate because a callback can outlive the conversation which made it.
            if (!t.when(g)) return 'We should return to this after the current matter is resolved.';
            const text = t.text(g),
              title = C.NPCS[id].name + ' · ' + t.topic;
            if (!heard(g, id, t.id)) {
              g.flag(key(id, t.id));
              g.addNote(title, text);
              g.record('Conversation: ' + title);
            }
            g.flags['loreLast_' + id] = t.id;
            g._loreReply = { npc: id, id: t.id, text };
            g.emit('save');
            return text;
          }
        });
      }
    const current = g._loreReply;
    if (reply && current?.npc === id && current.text === reply) {
      const topic = list.find(t => t.id === current.id);
      if (topic) {
        d.topicTitle = topic.topic;
        d.text = current.text;
      }
    }
    d.conversationCount = list.filter(t => t.when(g)).length;
    d.rememberedCount = list.filter(t => heard(g, id, t.id)).length;
    return d;
  };
})();
