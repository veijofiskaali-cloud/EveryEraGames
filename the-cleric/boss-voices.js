'use strict';
// One line when a guardian first notices the player, and one when it falls.
// The meeting line is shown once per save; the falling line is kept in the journal.
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  C.BOSS_VOICES = {
    warden: [
      '“I have a grave for you.”',
      '“Close it after me.” The Warden lets his maul fall.'
    ],
    ut_sexton: [
      '“Your bones are overdue.”',
      '“Leave mine uncounted.” His tally slips from a hand of bare bone.'
    ],
    ut_sluice_mother: [
      '“Down with the rest of them.”',
      '“Keep their heads above water.” The chain goes slack.'
    ],
    ut_rootbound_bishop: [
      '“Kneel. The roots will hold you.”',
      '“At last, I can stand.” The roots break as he falls.'
    ],
    ut_unrung: [
      '“You will be the first to hear me.”',
      '“Let it stay silent.” A crack runs from the crown to the lip.'
    ],
    ub_custodian: [
      '“Off the field. The family will want it ploughed by spring.”',
      'He sets the family papers down in the furrow, the way he must have set down his tools at the end of every day.'
    ],
    ub_robber: [
      'He rattles a ring of city keys: “Every lock opens for the right badge.”',
      'Among his keys is the one that opened Mira’s lock. Its tag reads: City Watch, Fourth Gate.'
    ],
    ub_hollowtree: [
      'Bark creaks into words: “I was told to keep the path. No one came to relieve me.”',
      'The trunk splits along an old seam. Inside is a warden’s badge, worn smooth, pinned to nothing.'
    ],
    ub_marshal: [
      '“Relief is late. Hold the gate. Turn them all back.”',
      'He lowers his shield and looks past you, down the road, as if someone has finally arrived.'
    ],
    ub_keeper: [
      'A voice like pages turning: “State your name. I will keep it for you.”',
      'The roll it carried unspools across the floor. Every name on it is still legible. None was ever crossed out.'
    ],
    ub_drowned: [
      'Water spills from his mouth as he speaks: “No light tonight. Those are the orders.”',
      'His hand opens. The lantern inside it is cold, and still full of oil.'
    ],
    ub_captain: [
      'He does not turn around: “Is the order revoked? Then I sail at the tide.”',
      'He sits down on the deck at last. The tide has been out for three hundred years.'
    ],
    ab_keeper: [
      '“Lie down. Someone else will carry it for you.”',
      'The keeper’s hands go on folding a blanket that is not there, and then they stop.'
    ],
    ab_possessed: ['The patient’s lips move: “Not mine. This fever is not mine.”', ''],
    ab_overseer: [
      '“Every debt is paid in the end. I only keep the count.”',
      'The chain snaps at the overseer’s wrist. It was never locked to anything but him.'
    ],
    ab_bandit: [
      '“Toll for the road. The pilgrim pays, or you do.”',
      'His toll box is full of pilgrims’ tokens, each still marked with its owner’s name.'
    ],
    ab_gardener: [
      '“I only keep what they cannot bear. Is that not a kindness?”',
      '“Then let them carry it,” the gardener says, and the roots let go of the seed.'
    ],
    ab_prioress: [
      '“Every miracle has a price. I only chose who paid it.”',
      'The gilt flakes from her hands. Underneath, the skin is chapped from years of turning ledger pages.'
    ],
    // v0.25, the Hallowmere.
    hm_sluice_warden: [
      'He does not leave the wheel: “The lower gate stays shut. The abbot’s word.”',
      'His hand comes off the sluice wheel one finger at a time. The loft key is on a cord round his wrist, tied by somebody else.'
    ],
    hm_abbot: [
      'He speaks without turning: “I shut it in with us. Tell me that was enough.”',
      'He looks up at the bell he drowned his house to silence. “It was cast as a question,” he says. “I answered for them. So did he.”'
    ]
  };
  // Durations of the mastered set-piece takes, used for subtitles and music ducking.
  C.SETPIECE_SPEECH = {
    warden: { intro: 1.35, death: 1.08 },
    ut_sexton: { intro: 1.28, death: 1.14 },
    ut_sluice_mother: { intro: 1.48, death: 1.59 },
    ut_rootbound_bishop: { intro: 1.80, death: 2.08 },
    ut_unrung: { intro: 1.50, death: 1.40 }
  };
  C.SETPIECE_REPEAT_RATE = 1.2;
  C.setpieceSpeechCue = (type, cue, repeat = false) =>
    'boss_speech_' + (repeat ? 'quick_' : '') + type + '_' + cue;
  const nameOf = e =>
    C.bosses[e.type]?.name ||
    (e.type === 'ab_possessed' ? 'A fevered patient' : e.name || 'A voice');
  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function (e, dt) {
    const result = updateEnemy.call(this, e, dt),
      line = C.BOSS_VOICES[e.type]?.[0],
      key = 'voice_' + e.type;
    if (line && e.active && e.hp > 0 && !this.flags[key]) {
      this.flag(key);
      this.toast(nameOf(e), line);
      this.emit('caption', { text: line });
    }
    return result;
  };
  const kill = G.kill;
  G.kill = function (e) {
    const fresh = !this.worldState().dead.includes(e.id),
      result = kill.call(this, e),
      line = C.BOSS_VOICES[e.type]?.[1];
    if (fresh && line) {
      this.addNote(nameOf(e) + ' falls', line);
      this.toast(nameOf(e), line);
    }
    return result;
  };
})();
