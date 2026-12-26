"use strict";
(() => {
  const C = Cleric, G = C.Game.prototype;
  if (!C.TOLL_PENANCES) return;
  C.PENANCE_VOICES = {
    /** Returns to Bellhollow after the ribbon is tied before its voice is heard. */
    after: 1,
    /** [title, text] per penance id, and `pair` for two kept together. */
    lines: {
      silence: [
        "The silence ribbon",
        "Tomas has found the grey-blue ribbon on the old rope. \u201CYou went down without asking the gods for anything,\u201D he says. \u201CI ring three notes every morning and ask for nothing either. I did not know it counted.\u201D"
      ],
      ash: [
        "The ash ribbon",
        "Nella stops you by the storehouse. \u201CThere is a grey ribbon on the bell-rope, the colour of my name. They say you walked past every candle and did not rest.\u201D She presses a heel of bread into your hand. \u201CRest here, then.\u201D"
      ],
      wound: [
        "The red ribbon",
        "Mara holds the red ribbon between two fingers, the way she holds a bandage. \u201CI taught you to close a wound,\u201D she says, \u201Cnot to carry one open on purpose.\u201D She lets it fall. \u201CCome to me after. Every time.\u201D"
      ],
      haste: [
        "The candle ribbon",
        "Hester has hung a small iron candle-holder beside the yellow ribbon. \u201CSeven minutes,\u201D she says. \u201CI can draw out a blade in that, if the iron is willing. You did it with the dead.\u201D"
      ],
      pair: [
        "Two ribbons, one knot",
        "Rowan has seen two ribbons knotted together on the rope. \u201CAt the gate we tie two cords when one might not hold,\u201D he says. \u201CYou tied two to make it harder. I will not pretend I understand it. I will keep the gate until you are back.\u201D"
      ]
    }
  };
  const V = C.PENANCE_VOICES;
  G.penanceVoices = function() {
    const T = this.tollState();
    let v = T.voices;
    if (!v || typeof v !== "object") {
      v = T.voices = { pending: [], heard: [], visits: 0 };
      for (const id of Object.keys(C.TOLL_PENANCES))
        if (T.penances[id]) v.pending.push({ id, at: -V.after });
      if (T.paired) v.pending.push({ id: "pair", at: -V.after });
    }
    if (!Array.isArray(v.heard)) v.heard = [];
    v.heard = v.heard.filter((id) => V.lines[id]);
    if (!Array.isArray(v.pending)) v.pending = [];
    v.pending = v.pending.filter(
      (p, i, all) => p && V.lines[p.id] && !v.heard.includes(p.id) && all.findIndex((q) => (q == null ? void 0 : q.id) === p.id) === i
    );
    for (const p of v.pending) p.at = Number(p.at) || 0;
    v.visits = Number(v.visits) || 0;
    return v;
  };
  function queue(g, id) {
    const v = g.penanceVoices();
    if (v.heard.includes(id) || v.pending.some((p) => p.id === id)) return;
    v.pending.push({ id, at: v.visits });
  }
  const answerToll = G.answerToll;
  G.answerToll = function(...args) {
    this.penanceVoices();
    const T = this.tollState(), before = { ...T.penances }, paired = T.paired, out = answerToll.apply(this, args);
    if (!out) return out;
    for (const id of Object.keys(C.TOLL_PENANCES))
      if (T.penances[id] && !before[id]) queue(this, id);
    if (T.paired && !paired) queue(this, "pair");
    return out;
  };
  G.hearPenanceVoice = function() {
    const v = this.penanceVoices(), i = v.pending.findIndex((p) => v.visits - p.at >= V.after);
    if (i < 0) return null;
    const [{ id }] = v.pending.splice(i, 1), line = V.lines[id];
    v.heard.push(id);
    this.toast(...line);
    this.addNote(...line);
    this.emit("save");
    return line;
  };
  const loadArea = G.loadArea;
  G.loadArea = function(id, notify) {
    const out = loadArea.call(this, id, notify);
    if (out && id === "village" && C.tollsOpen(this.flags)) {
      this.penanceVoices().visits++;
      this.hearPenanceVoice();
    }
    return out;
  };
})();
