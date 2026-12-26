'use strict';
// The two columns: a hidden ledger of what the cleric gave and what the cleric took.
//
// The abbey keeps its books in two columns, what was given and what was taken.
// The cleric's small choices on the road are kept the same way. Burying a
// stranger with their coins, tending a traveller without payment or leaving a
// cart for its owner goes in the column of mercy. Taking the coins, the fee or
// the goods goes in the column of gain. Neither column is wrong. Each one has a
// price, and the world answers to whichever runs longer:
//  - the Open Hand (mercy leads): Mend heals more and a litany's Amen returns more
//    devotion;
//  - the Counted Coin (gain leads): the cleric searches the dead and the road more
//    thoroughly and finds more gold.
// Bellhollow hears about the cleric's deeds, and the ending remembers the ledger.
(() => {
  const C = Cleric,
    G = C.Game.prototype;

  C.LEDGER = {
    /** How far one column must lead the other for a standing. */
    lead: 3,
    /** Open Hand: extra Mend healing and extra Amen devotion. */
    mendBonus: 0.15,
    amenBonus: 0.25,
    /** Counted Coin: extra gold from searching objects. */
    goldBonus: 0.25,
    /** Deeds remembered for the Development screen. */
    memory: 24
  };
  C.LEDGER_STANDINGS = {
    mercy: {
      name: 'The Open Hand',
      text: 'Mercy runs longer in your ledger. Mend heals 15% more and an Amen returns 25% more devotion.'
    },
    gain: {
      name: 'The Counted Coin',
      text: 'Gain runs longer in your ledger. You search the dead and the road more thoroughly: 25% more gold.'
    },
    even: {
      name: 'Both Columns',
      text: 'Your ledger is even. Neither column answers for you yet.'
    }
  };
  /** What Bellhollow says when the cleric's standing changes. */
  C.LEDGER_RUMOURS = {
    mercy: [
      'Word reached Bellhollow before you did',
      'Nella says the cleric buries strangers with their coins. She saved you bread.'
    ],
    gain: [
      'Word reached Bellhollow before you did',
      'Tomas heard the cleric counts the coins of the dead. He keeps his voice level when you pass.'
    ],
    even: [
      'Bellhollow is not sure of you',
      'Some say you give, some say you take. Mara says both columns are still open.'
    ]
  };

  /** The ledger, kept with the player in the save. */
  G.ledger = function () {
    return (this.player.ledger ||= { mercy: 0, gain: 0, deeds: [] });
  };
  /** 'mercy', 'gain' or 'even'. */
  G.ledgerStanding = function () {
    const l = this.ledger(),
      d = l.mercy - l.gain;
    return d >= C.LEDGER.lead ? 'mercy' : -d >= C.LEDGER.lead ? 'gain' : 'even';
  };
  /** Writes a deed in a column. */
  G.recordDeed = function (column, text) {
    const l = this.ledger(),
      before = this.ledgerStanding();
    l[column] = (l[column] || 0) + 1;
    l.deeds.push({ column, text, area: this.area });
    if (l.deeds.length > C.LEDGER.memory) l.deeds.shift();
    const after = this.ledgerStanding();
    this.float(
      this.player,
      column === 'mercy' ? 'GIVEN' : 'TAKEN',
      column === 'mercy' ? '#cfe3c0' : '#d9b46a'
    );
    if (after !== before) {
      l.heard = false; // Bellhollow has news to share on the next visit.
      if (after !== 'even')
        this.toast(C.LEDGER_STANDINGS[after].name, C.LEDGER_STANDINGS[after].text);
    }
    this.emit('save');
    return after;
  };
  /** Multiplier for a ledger-dependent bonus: 'mend', 'amen' or 'gold'. */
  G.ledgerBonus = function (kind) {
    const s = this.ledgerStanding();
    if (s === 'mercy' && kind === 'mend') return 1 + C.LEDGER.mendBonus;
    if (s === 'mercy' && kind === 'amen') return 1 + C.LEDGER.amenBonus;
    if (s === 'gain' && kind === 'gold') return 1 + C.LEDGER.goldBonus;
    return 1;
  };

  /** Adds gold found by searching, with the Counted Coin's bonus. Returns the amount. */
  G.findGold = function (n) {
    const gold = Math.round(n * this.ledgerBonus('gold'));
    this.player.gold += gold;
    return gold;
  };

  // ---- Choices -------------------------------------------------------------------------
  /**
   * Offers the player a choice. `options` are { id, label, detail, disabled }, and
   * `music` optionally names the scene music to play while it is open; the
   * interface calls choose(id). Until then nothing happens; leaving the choice open
   * (closing the window) changes nothing.
   */
  G.offerChoice = function (spec) {
    this.pendingChoice = spec;
    this.emit('choice', {
      title: spec.title,
      // A screen with music of its own (Sound.scene), such as the bell-rope's.
      music: spec.music || null,
      text: spec.text,
      options: spec.options.map(({ id, label, detail, disabled }) => ({
        id,
        label,
        detail,
        disabled: !!disabled
      }))
    });
    return true;
  };
  /**
   * Resolves the pending choice. Returns the outcome text, true when the choice
   * was made without one, or null when it could not be made.
   */
  G.choose = function (id) {
    const spec = this.pendingChoice,
      option = spec?.options.find(o => o.id === id);
    if (!option || option.disabled) return null;
    this.pendingChoice = null;
    const out = spec.resolve(id);
    this.emit('changed');
    return out || true;
  };

  // ---- Standing effects --------------------------------------------------------------------
  const finishHeal = G.finishHeal;
  G.finishHeal = function (...args) {
    const p = this.player,
      hp = p.hp,
      out = finishHeal.apply(this, args),
      healed = p.hp - hp,
      k = this.ledgerBonus('mend');
    if (healed > 0 && k > 1) p.hp = Math.min(this.maxHP(), p.hp + Math.round(healed * (k - 1)));
    return out;
  };
  // Searching objects (chests, remains, carts, caches) finds more with the Counted Coin.
  const interact = G.interact;
  G.interact = function (...args) {
    const p = this.player,
      gold = p.gold,
      out = interact.apply(this, args),
      found = p.gold - gold,
      k = this.ledgerBonus('gold');
    if (found > 0 && k > 1) {
      const extra = Math.max(1, Math.round(found * (k - 1)));
      p.gold += extra;
      this.float(p, '+' + extra + ' gold', '#d9b46a');
    }
    return out;
  };

  // ---- Bellhollow hears, the ending remembers ------------------------------------------------
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify) {
    const result = loadArea.call(this, id, notify),
      l = this.player.ledger;
    if (result && id === 'village' && l && l.heard === false && l.mercy + l.gain > 0) {
      l.heard = true;
      const [title, text] = C.LEDGER_RUMOURS[this.ledgerStanding()];
      this.toast(title, text);
      this.addNote?.(title, text);
    }
    return result;
  };
  const storyEnding = G.storyEnding;
  if (storyEnding)
    G.storyEnding = function () {
      const data = storyEnding.call(this),
        l = this.player.ledger;
      if (data && l && l.mercy + l.gain > 0) {
        const s = this.ledgerStanding();
        data.consequences = [
          ...(data.consequences || []),
          s === 'mercy'
            ? 'The abbey copies your ledger in its left column: what you gave on the roads outweighs what you took.'
            : s === 'gain'
              ? 'The abbey copies your ledger in its right column. You were paid for most of what you did, and people remember the price.'
              : 'The abbey copies your ledger in both columns, line for line. No one can say yet which one you are.'
        ];
      }
      return data;
    };
})();
