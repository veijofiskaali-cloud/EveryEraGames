"use strict";
(() => {
  var _a;
  const C = globalThis.Cleric;
  C.TRIAL = {
    key: "the-cleric-bellhollow-v1-unlock",
    product: "thecleric.fullpilgrimage",
    // Bellhollow, its houses and cellars, and the whole Cemetery Crypt with its warden:
    // a small story with an ending of its own. The forest gate is where it stops.
    free: ["village", "inn", "pilgrim_room", "cellar", "quarry", "marshvault", "crypt", "crypt_depths", "crypt_oath", "ossuary"],
    // The question a grown-up answers before the purchase sheet. A store may set
    // `parentalGate: false` when the app's age rating makes it unnecessary.
    parentalGate: true,
    includes: [
      "The Rootbound Wood, the Blood Mill and the Last Bell Monastery",
      "The road beyond: the Afterbell, the Unburied City and the Hallowmere",
      "The Undertoll beneath the crypt, the tolls and their penances",
      "Every ending of the covenant"
    ]
  };
  const FREE = new Set(C.TRIAL.free), listeners = /* @__PURE__ */ new Set(), waiting = /* @__PURE__ */ new Map();
  let store = null, looked = false, owned = null, price = null, pending = false, serial = 0, storage;
  const box = () => {
    if (storage !== void 0) return storage;
    try {
      return globalThis.localStorage || null;
    } catch {
      return null;
    }
  };
  const remembered = () => {
    var _a2, _b;
    try {
      return ((_b = JSON.parse(((_a2 = box()) == null ? void 0 : _a2.getItem(C.TRIAL.key)) || "null")) == null ? void 0 : _b.owned) === true;
    } catch {
      return false;
    }
  };
  const remember = (yes) => {
    var _a2, _b;
    try {
      if (yes) (_a2 = box()) == null ? void 0 : _a2.setItem(C.TRIAL.key, JSON.stringify({ owned: true, product: C.TRIAL.product }));
      else (_b = box()) == null ? void 0 : _b.removeItem(C.TRIAL.key);
    } catch {
    }
  };
  const changed = () => {
    for (const fn of [...listeners]) fn(Unlock.state());
  };
  function learn(info) {
    if (!info || typeof info !== "object") return;
    const before = owned + "|" + price + "|" + pending;
    if (typeof info.price === "string" && info.price.trim()) price = info.price.trim().slice(0, 24);
    if (info.owned === true || info.owned === false) {
      owned = info.owned;
      remember(owned);
      if (owned) pending = false;
    }
    if (before !== owned + "|" + price + "|" + pending) changed();
  }
  function overMessages(handler) {
    const call = (action) => new Promise((done) => {
      const id = "u" + ++serial, timer = setTimeout(() => {
        if (waiting.delete(id)) done({ status: "failed", owned: null });
      }, action === "status" ? 8e3 : 12e4);
      waiting.set(id, (answer) => {
        clearTimeout(timer);
        done(answer);
      });
      try {
        handler.postMessage({ id, action, product: C.TRIAL.product });
      } catch {
        waiting.delete(id);
        clearTimeout(timer);
        done({ status: "failed", owned: null });
      }
    });
    return { owned: null, price: null, viaMessages: true, status: () => call("status"), buy: () => call("buy"), restore: () => call("restore") };
  }
  function find() {
    var _a2, _b;
    if (looked) return store;
    looked = true;
    const given = globalThis.ClericStore, handler = (_b = (_a2 = globalThis.webkit) == null ? void 0 : _a2.messageHandlers) == null ? void 0 : _b.clericStore;
    if (given && typeof given.buy === "function") Unlock.attach(given);
    else if (handler && typeof handler.postMessage === "function") Unlock.attach(overMessages(handler));
    return store;
  }
  const settle = (promise, fallback) => Promise.resolve().then(promise).then((answer) => answer && typeof answer === "object" ? answer : fallback, () => fallback);
  const Unlock = C.Unlock = {
    /** Hands the game a store (the app's, or a test's stand-in); `null` takes it away. */
    attach(next) {
      looked = true;
      store = next && typeof next.buy === "function" ? next : null;
      owned = null;
      price = null;
      pending = false;
      if (store) {
        learn({ owned: store.owned, price: store.price });
        if (typeof store.status === "function") settle(() => store.status(), null).then(learn);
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
    isFree: (area) => FREE.has(area),
    /** Whether stepping into `area` needs the full game. */
    locked: (area) => !Unlock.owned() && !FREE.has(area),
    price: () => find() ? price : null,
    needsGate: () => {
      var _a2;
      return !!find() && ((_a2 = store.parentalGate) != null ? _a2 : C.TRIAL.parentalGate) !== false;
    },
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
      if (!find()) return Promise.resolve({ status: "unavailable" });
      if (Unlock.owned()) return Promise.resolve({ status: "purchased" });
      return settle(() => store.buy(), { status: "failed" }).then((answer) => {
        const status = ["purchased", "pending", "cancelled", "failed"].includes(answer.status) ? answer.status : answer.owned === true ? "purchased" : "failed";
        if (status === "purchased") learn({ owned: true });
        else if (answer.owned === true || answer.owned === false) learn({ owned: answer.owned });
        const was = pending;
        pending = status === "pending" || pending && status !== "purchased";
        if (was !== pending) changed();
        return { status, message: typeof answer.message === "string" ? answer.message.slice(0, 200) : "" };
      });
    },
    /**
     * Asks the store for an earlier purchase.
     * @returns {Promise<{status: 'restored'|'none'|'failed'}>}
     */
    restore() {
      if (!find()) return Promise.resolve({ status: "failed" });
      return settle(() => store.restore(), null).then((answer) => {
        if (!answer || answer.owned !== true && answer.owned !== false) return { status: "failed" };
        learn({ owned: answer.owned });
        return { status: answer.owned ? "restored" : "none" };
      });
    },
    /** The app speaks: an answer to a posted message, or news (approved, refunded, price). */
    receive(message) {
      if (!message || typeof message !== "object") return false;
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
      const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], digits = [0, 1, 2].map(() => Math.min(9, Math.floor(random() * 10)));
      return { text: digits.map((d) => words[d]).join(", "), answer: digits.join("") };
    },
    /** For tests: another place to remember the purchase (`undefined` is the device's own). */
    useStorage(next) {
      storage = next;
    }
  };
  const G = (_a = C.Game) == null ? void 0 : _a.prototype;
  if (!G) return;
  G.askUnlock = function(to, object = null) {
    var _a2;
    this.path = [];
    this.navigation = null;
    this.emit("unlock", { to, object, name: ((_a2 = C.MAPS[to]) == null ? void 0 : _a2.name) || "" });
    return false;
  };
  const interact = G.interact;
  G.interact = function(o = this.nearest()) {
    if ((o == null ? void 0 : o.type) === "exit" && !this.paused && Unlock.locked(o.to) && !Unlock.locked(this.area) && (!o.requires || this.flags[o.requires]) && Math.hypot(o.x - this.player.x, o.y - this.player.y) <= 3)
      return this.askUnlock(o.to, o);
    return interact.call(this, o);
  };
  const loadArea = G.loadArea;
  G.loadArea = function(id, notify = true) {
    if (notify !== false && C.MAPS[id] && this.area && id !== this.area && Unlock.locked(id) && !Unlock.locked(this.area))
      return this.askUnlock(id);
    return loadArea.call(this, id, notify);
  };
  if (G.ringToll) {
    const ringToll = G.ringToll;
    G.ringToll = function(tier, ...rest) {
      var _a2;
      const d = (_a2 = C.tollDungeon) == null ? void 0 : _a2.call(C, tier);
      if (d && Unlock.locked(d.id) && !Unlock.locked(this.area)) return this.askUnlock(d.id);
      return ringToll.call(this, tier, ...rest);
    };
  }
})();
