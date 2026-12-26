"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype;
  C.BOSS_VOICES = {
    warden: [
      "\u201CI have a grave for you.\u201D",
      "\u201CClose it after me.\u201D The Warden lets his maul fall."
    ],
    ut_sexton: [
      "\u201CYour bones are overdue.\u201D",
      "\u201CLeave mine uncounted.\u201D His tally slips from a hand of bare bone."
    ],
    ut_sluice_mother: [
      "\u201CDown with the rest of them.\u201D",
      "\u201CKeep their heads above water.\u201D The chain goes slack."
    ],
    ut_rootbound_bishop: [
      "\u201CKneel. The roots will hold you.\u201D",
      "\u201CAt last, I can stand.\u201D The roots break as he falls."
    ],
    ut_unrung: [
      "\u201CYou will be the first to hear me.\u201D",
      "\u201CLet it stay silent.\u201D A crack runs from the crown to the lip."
    ],
    ub_custodian: [
      "\u201COff the field. The family will want it ploughed by spring.\u201D",
      "He sets the family papers down in the furrow, the way he must have set down his tools at the end of every day."
    ],
    ub_robber: [
      "He rattles a ring of city keys: \u201CEvery lock opens for the right badge.\u201D",
      "Among his keys is the one that opened Mira\u2019s lock. Its tag reads: City Watch, Fourth Gate."
    ],
    ub_hollowtree: [
      "Bark creaks into words: \u201CI was told to keep the path. No one came to relieve me.\u201D",
      "The trunk splits along an old seam. Inside is a warden\u2019s badge, worn smooth, pinned to nothing."
    ],
    ub_marshal: [
      "\u201CRelief is late. Hold the gate. Turn them all back.\u201D",
      "He lowers his shield and looks past you, down the road, as if someone has finally arrived."
    ],
    ub_keeper: [
      "A voice like pages turning: \u201CState your name. I will keep it for you.\u201D",
      "The roll it carried unspools across the floor. Every name on it is still legible. None was ever crossed out."
    ],
    ub_drowned: [
      "Water spills from his mouth as he speaks: \u201CNo light tonight. Those are the orders.\u201D",
      "His hand opens. The lantern inside it is cold, and still full of oil."
    ],
    ub_captain: [
      "He does not turn around: \u201CIs the order revoked? Then I sail at the tide.\u201D",
      "He sits down on the deck at last. The tide has been out for three hundred years."
    ],
    ab_keeper: [
      "\u201CLie down. Someone else will carry it for you.\u201D",
      "The keeper\u2019s hands go on folding a blanket that is not there, and then they stop."
    ],
    ab_possessed: ["The patient\u2019s lips move: \u201CNot mine. This fever is not mine.\u201D", ""],
    ab_overseer: [
      "\u201CEvery debt is paid in the end. I only keep the count.\u201D",
      "The chain snaps at the overseer\u2019s wrist. It was never locked to anything but him."
    ],
    ab_bandit: [
      "\u201CToll for the road. The pilgrim pays, or you do.\u201D",
      "His toll box is full of pilgrims\u2019 tokens, each still marked with its owner\u2019s name."
    ],
    ab_gardener: [
      "\u201CI only keep what they cannot bear. Is that not a kindness?\u201D",
      "\u201CThen let them carry it,\u201D the gardener says, and the roots let go of the seed."
    ],
    ab_prioress: [
      "\u201CEvery miracle has a price. I only chose who paid it.\u201D",
      "The gilt flakes from her hands. Underneath, the skin is chapped from years of turning ledger pages."
    ],
    // v0.25, the Hallowmere.
    hm_sluice_warden: [
      "He does not leave the wheel: \u201CThe lower gate stays shut. The abbot\u2019s word.\u201D",
      "His hand comes off the sluice wheel one finger at a time. The loft key is on a cord round his wrist, tied by somebody else."
    ],
    hm_abbot: [
      "He speaks without turning: \u201CI shut it in with us. Tell me that was enough.\u201D",
      "He looks up at the bell he drowned his house to silence. \u201CIt was cast as a question,\u201D he says. \u201CI answered for them. So did he.\u201D"
    ]
  };
  C.SETPIECE_SPEECH = {
    warden: { intro: 1.35, death: 1.08 },
    ut_sexton: { intro: 1.28, death: 1.14 },
    ut_sluice_mother: { intro: 1.48, death: 1.59 },
    ut_rootbound_bishop: { intro: 1.8, death: 2.08 },
    ut_unrung: { intro: 1.5, death: 1.4 }
  };
  C.SETPIECE_REPEAT_RATE = 1.2;
  C.setpieceSpeechCue = (type, cue, repeat = false) => "boss_speech_" + (repeat ? "quick_" : "") + type + "_" + cue;
  const nameOf = (e) => {
    var _a;
    return ((_a = C.bosses[e.type]) == null ? void 0 : _a.name) || (e.type === "ab_possessed" ? "A fevered patient" : e.name || "A voice");
  };
  const updateEnemy = G.updateEnemy;
  G.updateEnemy = function(e, dt) {
    var _a;
    const result = updateEnemy.call(this, e, dt), line = (_a = C.BOSS_VOICES[e.type]) == null ? void 0 : _a[0], key = "voice_" + e.type;
    if (line && e.active && e.hp > 0 && !this.flags[key]) {
      this.flag(key);
      this.toast(nameOf(e), line);
      this.emit("caption", { text: line });
    }
    return result;
  };
  const kill = G.kill;
  G.kill = function(e) {
    var _a;
    const fresh = !this.worldState().dead.includes(e.id), result = kill.call(this, e), line = (_a = C.BOSS_VOICES[e.type]) == null ? void 0 : _a[1];
    if (fresh && line) {
      this.addNote(nameOf(e) + " falls", line);
      this.toast(nameOf(e), line);
    }
    return result;
  };
})();
