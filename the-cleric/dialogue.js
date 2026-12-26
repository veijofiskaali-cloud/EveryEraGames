'use strict';
(() => {
  const C = Cleric;
  C.dialogue = function (game, id, reply) {
    const screen = id => game.emit('screen', { id });
    const callingTraining = () => screen('training'),
      shop = () => screen('shop'),
      shrine = () => screen('shrine'),
      prepare = () => screen('prepare'),
      ending = () => screen('ending'),
      closeModal = () => screen('close');
    const npc = C.NPCS[id];
    if (!npc) return;
    let f = game.flags,
      opts = [],
      text = reply || npc.intro;
    const add = (label, action, hint) => opts.push({ label, action, hint });
    const flag = (name, msg) => {
      game.flag(name);
      game.reward(msg, 'Your journal has been updated.');
    };
    if (id === 'mara') {
      if (!f.maraIntro) {
        text =
          'You found us. The village is quiet for now. Take your time, speak to the people here, and prepare before going below. Auren no longer hears our prayers, but yours still answer.';
        add('I read your letter. What happened?', () => {
          game.flag('maraIntro');
          game.flag('cryptOpen');
          game.flag('altar');
          game.reward(
            'The cemetery path',
            'The crypt gate is open. The shrine and Hester offer optional preparation.'
          );
          return 'The dead took our chapel seal beneath the cemetery. I have opened the old crypt west of Bellhollow. Follow the burial road to the ruined mortuary in the cemetery. The shrine beside me and Hester’s training can help you prepare. Return the seal to me when you find it.';
        });
      } else {
        if (!f.altar)
          add(
            'How can I reach a god?',
            () =>
              'The small shrine beside me is older than the new covenant. Examine its inscription and speak your own vow there.'
          );
        if (f.altar && !f.trained)
          add(
            // The intro now opens the shrine for the player, so this must not claim a visit there.
            'How should I prepare before going below?',
            () =>
              'Decide how you will fight before you go down. Hester will show you how to stand against what waits below. Ask her about your calling.'
          );
        if (f.trained && !f.cryptOpen)
          add('Ask about the empty altar.', () => {
            game.flag('cryptOpen');
            game.reward(
              'The missing chapel seal',
              'The cemetery gate is open. Recover the seal from the crypt.'
            );
            return 'The keeper took our chapel seal below the cemetery. Bring it back. Watch for the old altar on the way: a second voice may answer there.';
          });
        if (f.graveDefeated && !f.chapelRestored)
          add('Return the recovered chapel seal.', () => {
            game.flag('chapelRestored');
            game.reward(
              'A sanctuary restored',
              'Show the separate bell fragment to Tomas in the square.',
              40
            );
            return 'The chapel is ours again. This engraved bell fragment does not belong here. Tomas knows every part of that bell. Show it to him.';
          });
        if (f.forestDone && f.millDone && !f.pactInterpreted)
          add('Compare the ritual leaf and covenant copy.', () => {
            game.flag('pactInterpreted');
            game.addNote(
              'The altered covenant',
              'Mara confirms that the prior replaced consent with obedience. The bell holds the altered clauses. Hester can design a device to stop its tongue.'
            );
            game.reward('A promise rewritten', 'Show Hester the covenant and bell fragment.', 35);
            return 'The old text offered protection. This copy takes their will. Corven carved the false clauses inside the bell itself. Hester must find a way to hold it still.';
          });
        if (f.deviceDesigned && !f.archiveOpen)
          add(
            'Where is the original covenant?',
            () =>
              'Tomas once catalogued the festival books. Ask him where the oldest records are kept.'
          );
        if (f.prepared && !f.finalOpen)
          add('The bellbinder is ready. We leave now.', () => {
            game.flag('finalOpen');
            game.reward(
              'The last toll',
              'Return through the monastery. The stair beyond Corven’s vigil now leads into the bell foundations.',
              20
            );
            game.addNote(
              'The final descent',
              'Carry Hester’s bellbinder back through the monastery. Beyond Corven’s vigil, descend through the Bell Foundations to the Last Bell. The remembered dead will help you where they can.'
            );
            return 'Take the high abbey road again. The bellbinder will hold the locked stair beyond Corven’s vigil open. The foundation lies below it, and the bell below that. We will keep the chapel candle burning.';
          });
        if (f.finalOpen && !f.saintDefeated)
          add(
            'How do I reach the Last Bell?',
            () =>
              'Return to the monastery above Hillwatch. Pass through the archive and Corven’s vigil. The bellbinder opens the lower stair into the Bell Foundations. Follow it down to the Last Bell.'
          );
        if (f.saintDefeated)
          add('What should become of the chapel?', () => {
            ending();
            return null;
          });
        if (game.unidentifiedItems) {
          opts.push({
            label: 'Read an unfamiliar piece.',
            group: 'conversation',
            action: () => {
              if (!game.unidentifiedItems().length) return 'You have nothing unfamiliar for me to read.';
              screen('identify');
              return null;
            }
          });
          if (!game.unidentifiedItems().length)
            opts.push({
              label: 'May I buy a naming taper?',
              group: 'conversation',
              action: () => {
                screen('identify');
                return null;
              }
            });
        }
        add(
          'Tell me about the village.',
          () =>
            'Hester mends anything with a hinge and calls it nothing. Rowan counts the people who leave by the west road, and the ones who come back. Nella feeds twenty-three mouths from a store meant for ten. Tomas rings the bell, and lately he cannot sleep after he does.'
        );
      }
    }
    if (id === 'hester') {
      if (!f.maraIntro)
        add(
          'Do you know what happened to the bell?',
          () => 'It is a bell, not an excuse. Mara has the wounded by the chapel. Help her first.'
        );
      if (f.altar && !f.trained)
        add('Teach me how to face the crypt.', () => {
          callingTraining();
          return null;
        });
      if (f.trained)
        add('Let me see your equipment.', () => {
          shop();
          return null;
        });
      if (f.graveDefeated && !f.confession)
        add('Show the engraved bell fragment.', () => {
          game.addNote(
            'Hester’s first reading',
            'The fragment was engraved after casting. Hester says Tomas will recognise the missing note.'
          );
          return 'These lines were cut after casting. Someone changed the thing. Tomas knows the bell’s marks. Ask him about the missing note.';
        });
      if (f.pactInterpreted && !f.deviceDesigned)
        add('Show the altered covenant and bell fragment.', () => {
          game.flag('deviceDesigned');
          game.reward(
            'A bell that can be bound',
            'Ask Tomas where the original festival books are kept.',
            30
          );
          return 'I can bind the tongue and give you time to break those clauses. The prior’s workshop has the pieces. Find the old books before you confront him.';
        });
      if (f.corvenDefeated && !f.prepared)
        add('Here are the bellbinder parts.', () => {
          prepare();
          return null;
        });
      if (f.brotherSaved && !f.brotherReported)
        add('Your brother is safe.', () => {
          game.flag('brotherReported');
          game.acquire('flint_mail');
          game.reward(
            'Home to the forge',
            'Your choice adds a stronger bellbinder to the village’s aid.',
            25
          );
          return 'He is at the back of the forge. Alive. Take the brigandine. Let me do something with my hands before I forget how.';
        });
      if (f.confession && !f.brotherSaved)
        add('You said someone was missing.', () => {
          game.flag('brotherQuest');
          game.addNote(
            'Hester’s missing brother',
            'Hester’s brother was taken to the mill. The Prison Galleries, its second floor, may still hold him.'
          );
          return 'My brother worked for the monastery. Nella saw him taken into the mill. They keep people in the galleries below the floodgate halls. Please look.';
        });
      add('Can I change my calling?', () => {
        if (!f.altar) return 'Wake the shrine first. Then we can speak of vows.';
        shrine(false);
        return null;
      });
    }
    if (id === 'tomas') {
      if (!f.chapelRestored) {
        text =
          reply ||
          'That broken altar must be restored before I can make sense of what I hear. Bring its seal back to Mara.';
      } else {
        if (!f.bellShown)
          add('Show the engraved bell fragment.', () => {
            game.flag('bellShown');
            game.addNote(
              'The bell fragment',
              'Tomas recognised the missing piece. Ask him about the third note.'
            );
            game.sound('bell');
            return 'This is from the festival bell. Three notes belong to it: gathering, remembrance, consent. The last one is missing.';
          });
        if (f.bellShown && !f.confession)
          add('Ask about the missing note.', () => {
            game.flag('confession');
            game.addNote(
              'Tomas’s confession',
              'Corven changed the festival words. Tomas copied two marks: roots from the old forest and a mill-stamped pipe fitting. Show the root sample to Rowan, and the fitting to Nella.'
            );
            game.reward('The missing note', 'Rowan and Nella can interpret the two marks.', 40);
            game.sound('bell');
            return 'Consent. That was the note. Corven told me to change the words. I should have asked why. Take my notes. Rowan will understand the roots. Nella knows the pipe mark.';
          });
        if (f.deviceDesigned && !f.archiveOpen)
          add('Where are the oldest festival books?', () => {
            game.flag('archiveOpen');
            game.reward(
              'The saint’s own will',
              'The monastery stair is open. Read the original covenant.',
              30
            );
            return 'In the monastery archive. Cross to Riverford, climb north to Hillwatch, then take the abbey track east. The old stair is still sound. I hid the key beneath its lowest stone. Read the book before listening to Corven.';
          });
        if (f.bellShown)
          add('Let me hear the three notes again.', () => {
            game.sound('quest');
            return 'Ⅰ Gathering. Ⅱ Remembrance. Ⅲ Consent. My teacher made us hold the rope on the third and wait. If anyone in the square said no, we did not finish the peal.';
          });
      }
    }
    if (id === 'rowan') {
      if (f.confession && !f.forestOpen)
        add('Show the root sample and Tomas’s notes.', () => {
          game.flag('forestOpen');
          game.reward('Roots of the covenant', 'Take the old forest road at the western gate.', 25);
          return 'These roots grow from the old spring. They carry memories toward the monastery. Follow my marked path. Something has taken root at its heart.';
        });
      if (f.flourStarted && !f.flourFound)
        add('Have you seen the missing flour?', () => {
          game.flag('flourClue');
          game.addNote(
            'Tracks to the bakehouse',
            'Rowan saw families and flour sacks at the old bakehouse. Its cellar entrance is south of the western gate.'
          );
          return 'Two families went to the old bakehouse. They carried sacks, but left no blood. Nella should hear their side. Take the meadow road west, then follow it south to the crofters’ fields. Look in the ruined bakehouse cellar.';
        });
      if (f.namesFound && !f.gravesRestored)
        add(
          'Show the names from the forest memorial.',
          () =>
            'Avel Reed. Ossa Flint. Bren Ash. Their graves are beside the cemetery gate. Return the names there. The dead deserve to be remembered.'
        );
      if (f.forestDone && !f.millDone)
        add(
          'The spring is free.',
          () =>
            'Then we have a road again. I will keep it open while the others come home. We are staying until the prisoners are free.'
        );
      add(
        'What do you know of Thalen?',
        () =>
          'Thalen takes back what falls and gives it to the next spring. Wardens used to leave their badges at the old altar in the northern clearing when they retired. Mine is still on my coat.'
      );
    }
    if (id === 'nella') {
      if (f.confession && !f.millOpen)
        add('Show the stamped pipe fitting.', () => {
          game.flag('millOpen');
          game.reward(
            'The blood mill',
            'Cross to Riverford, then follow the downstream track to the ruined watermill.',
            25
          );
          return 'My father’s stamp. Those pipes run beneath our mill. I damaged an auxiliary valve before I fled. Turn it and the pumps will lose pressure. Find the prisoners.';
        });
      if (f.confession && !f.flourStarted)
        add('You mentioned missing flour.', () => {
          game.flag('flourStarted');
          game.addNote(
            'The missing flour',
            'Nella’s grain is missing. Rowan saw movement near the old bakehouse. The bakehouse cellar is in the crofters’ fields far south-west of Bellhollow.'
          );
          game.reward(
            'The missing flour',
            'Ask Rowan about the tracks, or investigate the bakehouse.',
            15
          );
          return 'Our last sacks are gone. Rowan saw tracks at the bakehouse. I need the ledger as much as the flour. We cannot divide what we cannot count.';
        });
      if (f.flourFound && !f.flourResolved) {
        add('Return the ledger. Share the flour with the families.', () => {
          game.flag('flourResolved');
          game.flag('flourChoice', 'shared');
          game.reward('Food for the living', 'The families will help prepare the village.', 25);
          return 'They saved it before the pipes burst. They can keep their share. Tell them to come to the storehouse; no one should eat alone tonight.';
        });
        add('Return the ledger. Bring all flour to the village.', () => {
          game.flag('flourResolved');
          game.flag('flourChoice', 'village');
          game.player.gold += 25;
          game.reward(
            'A full storehouse',
            'Extra supplies are available for the last descent.',
            25
          );
          return 'We will count every sack and bring the families here. Supplies first. Then we make a plan.';
        });
      }
      if (f.millDone && !f.saintDefeated)
        add(
          'The prisoners are coming home.',
          () =>
            'I heard the wheel stop. I used to hate that sound. Today I could listen to it forever.'
        );
    }
    if (id === 'corven') {
      text = reply || npc.intro;
      add(
        'The original covenant required consent.',
        () =>
          'A word on a page. They wanted protection from hunger, grief, doubt. I can end all three. Stay the ritual and help me reduce its cost.'
      );
      add(
        'Free the prisoners and stop the ritual.',
        () =>
          'The dead are already bound. I cannot return them to their graves. This must be completed. You can accept that, or join them.'
      );
      add('Your bargain ends here.', () => {
        closeModal();
        game.startCorven();
        game.toast(
          'Break the prior’s prayer',
          'A well-timed mace strike or Rebuke can interrupt him.'
        );
        return null;
      });
    }
    return { npc, text, options: opts };
  };
})();
