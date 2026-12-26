'use strict';
// Bellhollow hears about the penances (penances.js, v0.20).
//
// The first time a penance is kept, its ribbon is new on the bell-rope, and the
// village notices. On a later return to Bellhollow one villager speaks about it,
// the way the hearing's verdicts get delayed reactions: Tomas about Silence,
// Nella about Ash, Mara about the Open Wound, Hester about the Short Candle, and
// Rowan about two penances kept together. At most one voice is heard per return;
// the rest wait for later ones. Ribbons kept before v0.20 are heard too.
(() => {
  const C = Cleric,
    G = C.Game.prototype;
  if (!C.TOLL_PENANCES) return;

  // ---- Tuning and text ------------------------------------------------------------
  C.PENANCE_VOICES = {
    /** Returns to Bellhollow after the ribbon is tied before its voice is heard. */
    after: 1,
    /** [title, text] per penance id, and `pair` for two kept together. */
    lines: {
      silence: [
        'The silence ribbon',
        'Tomas has found the grey-blue ribbon on the old rope. “You went down without asking the gods for anything,” he says. “I ring three notes every morning and ask for nothing either. I did not know it counted.”'
      ],
      ash: [
        'The ash ribbon',
        'Nella stops you by the storehouse. “There is a grey ribbon on the bell-rope, the colour of my name. They say you walked past every candle and did not rest.” She presses a heel of bread into your hand. “Rest here, then.”'
      ],
      wound: [
        'The red ribbon',
        'Mara holds the red ribbon between two fingers, the way she holds a bandage. “I taught you to close a wound,” she says, “not to carry one open on purpose.” She lets it fall. “Come to me after. Every time.”'
      ],
      haste: [
        'The candle ribbon',
        'Hester has hung a small iron candle-holder beside the yellow ribbon. “Seven minutes,” she says. “I can draw out a blade in that, if the iron is willing. You did it with the dead.”'
      ],
      pair: [
        'Two ribbons, one knot',
        'Rowan has seen two ribbons knotted together on the rope. “At the gate we tie two cords when one might not hold,” he says. “You tied two to make it harder. I will not pretend I understand it. I will keep the gate until you are back.”'
      ]
    }
  };
  const V = C.PENANCE_VOICES;

  // ---- State ----------------------------------------------------------------------
  /**
   * The voices waiting and heard, kept in player.tolls.voices: `pending` holds
   * { id, at } (at = Bellhollow visits when the ribbon was tied), `heard` the ids.
   * A save without voices hears the ribbons already on the rope, one per return.
   */
  G.penanceVoices = function () {
    const T = this.tollState();
    let v = T.voices;
    if (!v || typeof v !== 'object') {
      v = T.voices = { pending: [], heard: [], visits: 0 };
      for (const id of Object.keys(C.TOLL_PENANCES))
        if (T.penances[id]) v.pending.push({ id, at: -V.after });
      if (T.paired) v.pending.push({ id: 'pair', at: -V.after });
    }
    if (!Array.isArray(v.heard)) v.heard = [];
    v.heard = v.heard.filter(id => V.lines[id]);
    if (!Array.isArray(v.pending)) v.pending = [];
    v.pending = v.pending.filter(
      (p, i, all) =>
        p &&
        V.lines[p.id] &&
        !v.heard.includes(p.id) &&
        all.findIndex(q => q?.id === p.id) === i
    );
    for (const p of v.pending) p.at = Number(p.at) || 0;
    v.visits = Number(v.visits) || 0;
    return v;
  };
  /** Queues a voice for a ribbon tied now, unless it is waiting or was heard. */
  function queue(g, id) {
    const v = g.penanceVoices();
    if (v.heard.includes(id) || v.pending.some(p => p.id === id)) return;
    v.pending.push({ id, at: v.visits });
  }

  // ---- A ribbon is tied: the village will hear of it ---------------------------------
  const answerToll = G.answerToll;
  G.answerToll = function (...args) {
    this.penanceVoices(); // An old save hears the ribbons it already had, not these.
    const T = this.tollState(),
      before = { ...T.penances },
      paired = T.paired,
      out = answerToll.apply(this, args);
    if (!out) return out;
    for (const id of Object.keys(C.TOLL_PENANCES))
      if (T.penances[id] && !before[id]) queue(this, id);
    if (T.paired && !paired) queue(this, 'pair');
    return out;
  };

  // ---- Returning to Bellhollow --------------------------------------------------------
  /** The voice heard on this return, if one is due: [title, text], or null. */
  G.hearPenanceVoice = function () {
    const v = this.penanceVoices(),
      i = v.pending.findIndex(p => v.visits - p.at >= V.after);
    if (i < 0) return null;
    const [{ id }] = v.pending.splice(i, 1),
      line = V.lines[id];
    v.heard.push(id);
    this.toast(...line);
    this.addNote(...line);
    this.emit('save');
    return line;
  };
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const out = loadArea.call(this, id, notify);
    if (out && id === 'village' && C.tollsOpen(this.flags)) {
      this.penanceVoices().visits++;
      this.hearPenanceVoice();
    }
    return out;
  };
})();
