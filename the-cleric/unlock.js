'use strict';
// Free to Try with one Full Unlock (docs/IPAD-FABLE-REVIEW.md, S-01 to S-05).
//
// The game itself never talks to a shop. An app that sells it hands the page a store,
// and only then is there a free part and a paid part:
//
//   window.ClericStore = {
//     owned: true | false | null,            // null: not known yet
//     price: '4,99 €',                       // as StoreKit reports it, or null
//     parentalGate: true | false,            // optional, see C.TRIAL.parentalGate
//     buy():     Promise<{ status: 'purchased' | 'pending' | 'cancelled' | 'failed', message? }>,
//     restore(): Promise<{ owned: boolean }>
//   };
//
// or, for a bare WKWebView, a message handler named `clericStore`. The page posts
// { id, action: 'status' | 'buy' | 'restore' } and the app answers with
// Cleric.Unlock.receive({ id, ... }); it may also call receive({ owned, price }) at any
// time (a purchase approved later by a parent, a refund).
//
// Without a store (a browser, the desktop build, every test that does not attach one)
// the whole game is open, exactly as before. A journey is never locked: saves load
// wherever they are, and only a step from the free part into the paid part is asked for.
(() => {
  const C = globalThis.Cleric;
  C.TRIAL = {
    key: 'the-cleric-bellhollow-v1-unlock',
    product: 'thecleric.fullpilgrimage',
    // Bellhollow, its houses and cellars, and the whole Cemetery Crypt with its warden:
    // a small story with an ending of its own. The forest gate is where it stops.
    free: ['village', 'inn', 'pilgrim_room', 'cellar', 'quarry', 'marshvault', 'crypt', 'crypt_depths', 'crypt_oath', 'ossuary'],
    // The question a grown-up answers before the purchase sheet. A store may set
    // `parentalGate: false` when the app's age rating makes it unnecessary.
    parentalGate: true,
    includes: [
      'The Rootbound Wood, the Blood Mill and the Last Bell Monastery',
      'The road beyond: the Afterbell, the Unburied City and the Hallowmere',
      'The Undertoll beneath the crypt, the tolls and their penances',
      'Every ending of the covenant'
    ]
  };
  const FREE = new Set(C.TRIAL.free),
    listeners = new Set(),
    waiting = new Map();
  let store = null,
    looked = false,
    owned = null,
    price = null,
    pending = false,
    serial = 0,
    storage;
  const box = () => {
    if (storage !== undefined) return storage;
    try {
      return globalThis.localStorage || null;
    } catch {
      return null;
    }
  };
  const remembered = () => {
    try {
      return JSON.parse(box()?.getItem(C.TRIAL.key) || 'null')?.owned === true;
    } catch {
      return false;
    }
  };
  const remember = yes => {
    try {
      if (yes) box()?.setItem(C.TRIAL.key, JSON.stringify({ owned: true, product: C.TRIAL.product }));
      else box()?.removeItem(C.TRIAL.key);
    } catch {}
  };
  const changed = () => {
    for (const fn of [...listeners]) fn(Unlock.state());
  };
  /** Takes what the store says about ownership and price. `null` and `undefined` say nothing. */
  function learn(info) {
    if (!info || typeof info !== 'object') return;
    const before = owned + '|' + price + '|' + pending;
    if (typeof info.price === 'string' && info.price.trim()) price = info.price.trim().slice(0, 24);
    if (info.owned === true || info.owned === false) {
      owned = info.owned;
      remember(owned);
      if (owned) pending = false;
    }
    if (before !== owned + '|' + price + '|' + pending) changed();
  }
  /** A message handler of a bare web view, given the promise shape of `ClericStore`. */
  function overMessages(handler) {
    const call = action =>
      new Promise(done => {
        const id = 'u' + ++serial,
          timer = setTimeout(() => {
            if (waiting.delete(id)) done({ status: 'failed', owned: null });
          }, action === 'status' ? 8000 : 120000);
        waiting.set(id, answer => {
          clearTimeout(timer);
          done(answer);
        });
        try {
          handler.postMessage({ id, action, product: C.TRIAL.product });
        } catch {
          waiting.delete(id);
          clearTimeout(timer);
          done({ status: 'failed', owned: null });
        }
      });
    return { owned: null, price: null, viaMessages: true, status: () => call('status'), buy: () => call('buy'), restore: () => call('restore') };
  }
  function find() {
    if (looked) return store;
    looked = true;
    const given = globalThis.ClericStore,
      handler = globalThis.webkit?.messageHandlers?.clericStore;
    if (given && typeof given.buy === 'function') Unlock.attach(given);
    else if (handler && typeof handler.postMessage === 'function') Unlock.attach(overMessages(handler));
    return store;
  }
  const settle = (promise, fallback) =>
    Promise.resolve()
      .then(promise)
      .then(answer => (answer && typeof answer === 'object' ? answer : fallback), () => fallback);

  const Unlock = (C.Unlock = {
    /** Hands the game a store (the app's, or a test's stand-in); `null` takes it away. */
    attach(next) {
      looked = true;
      store = next && typeof next.buy === 'function' ? next : null;
      owned = null;
      price = null;
      pending = false;
      if (store) {
        learn({ owned: store.owned, price: store.price });
        if (typeof store.status === 'function') settle(() => store.status(), null).then(learn);
      }
      changed();
      return !!store;
    },
    /** Whether an app's store is present. Without one there is nothing to buy or lock. */
    hasStore: () => !!find(),
    /**
     * Whether the full game is open: always without a store; with one, what it last
     * said, or what was remembered on this device while it has not answered (offline).
     */
    owned() {
      if (!find()) return true;
      return owned === null ? remembered() : owned;
    },
    isFree: area => FREE.has(area),
    /** Whether stepping into `area` needs the full game. */
    locked: area => !Unlock.owned() && !FREE.has(area),
    price: () => (find() ? price : null),
    needsGate: () => !!find() && (store.parentalGate ?? C.TRIAL.parentalGate) !== false,
    state: () => ({ store: Unlock.hasStore(), owned: Unlock.owned(), price: Unlock.price(), pending, gate: Unlock.needsGate() }),
    /** Calls `fn(state)` after every change; returns the way to stop. */
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /**
     * Asks the store to sell the full game.
     * @returns {Promise<{status: 'purchased'|'pending'|'cancelled'|'failed'|'unavailable', message?: string}>}
     */
    buy() {
      if (!find()) return Promise.resolve({ status: 'unavailable' });
      if (Unlock.owned()) return Promise.resolve({ status: 'purchased' });
      return settle(() => store.buy(), { status: 'failed' }).then(answer => {
        const status = ['purchased', 'pending', 'cancelled', 'failed'].includes(answer.status) ? answer.status : answer.owned === true ? 'purchased' : 'failed';
        if (status === 'purchased') learn({ owned: true });
        else if (answer.owned === true || answer.owned === false) learn({ owned: answer.owned });
        const was = pending;
        pending = status === 'pending' || (pending && status !== 'purchased');
        if (was !== pending) changed();
        return { status, message: typeof answer.message === 'string' ? answer.message.slice(0, 200) : '' };
      });
    },
    /**
     * Asks the store for an earlier purchase.
     * @returns {Promise<{status: 'restored'|'none'|'failed'}>}
     */
    restore() {
      if (!find()) return Promise.resolve({ status: 'failed' });
      return settle(() => store.restore(), null).then(answer => {
        if (!answer || (answer.owned !== true && answer.owned !== false)) return { status: 'failed' };
        learn({ owned: answer.owned });
        return { status: answer.owned ? 'restored' : 'none' };
      });
    },
    /** The app speaks: an answer to a posted message, or news (approved, refunded, price). */
    receive(message) {
      if (!message || typeof message !== 'object') return false;
      const answer = message.id && waiting.get(message.id);
      if (answer) {
        waiting.delete(message.id);
        answer(message);
      }
      learn(message);
      return true;
    },
    /**
     * The grown-up's question: three figures written as words, answered on a number
     * pad. `random` is injectable so that tests are the same every run.
     */
    question(random = Math.random) {
      const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
        digits = [0, 1, 2].map(() => Math.min(9, Math.floor(random() * 10)));
      return { text: digits.map(d => words[d]).join(', '), answer: digits.join('') };
    },
    /** For tests: another place to remember the purchase (`undefined` is the device's own). */
    useStorage(next) {
      storage = next;
    }
  });

  const G = C.Game?.prototype;
  if (!G) return;
  /** Asks for the full game instead of taking the step. Always returns false. */
  G.askUnlock = function (to, object = null) {
    this.path = [];
    this.navigation = null;
    this.emit('unlock', { to, object, name: C.MAPS[to]?.name || '' });
    return false;
  };
  // A door that the story has opened, leading out of the free part.
  const interact = G.interact;
  G.interact = function (o = this.nearest()) {
    if (
      o?.type === 'exit' &&
      !this.paused &&
      Unlock.locked(o.to) &&
      !Unlock.locked(this.area) &&
      (!o.requires || this.flags[o.requires]) &&
      Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3
    )
      return this.askUnlock(o.to, o);
    return interact.call(this, o);
  };
  // Every other way to travel. A journey that is already beyond the gate (a save from
  // the full game, a purchase since refunded) is carried on where it stands: loading
  // and returning to a candle pass `notify === false` or start in the paid part.
  const loadArea = G.loadArea;
  G.loadArea = function (id, notify = true) {
    if (notify !== false && C.MAPS[id] && this.area && id !== this.area && Unlock.locked(id) && !Unlock.locked(this.area))
      return this.askUnlock(id);
    return loadArea.call(this, id, notify);
  };
  if (G.ringToll) {
    const ringToll = G.ringToll;
    G.ringToll = function (tier, ...rest) {
      const d = C.tollDungeon?.(tier);
      if (d && Unlock.locked(d.id) && !Unlock.locked(this.area)) return this.askUnlock(d.id);
      return ringToll.call(this, tier, ...rest);
    };
  }
})();
