'use strict';
/* Full Unlock: one purchase. The rest of the game only asks LH.full().
   A native app provides window.LittleHelperStore = {price(id), owned(id), buy(id), restore(id)} (promises), see docs/IAP.md. */
(function () {
  const LH = window.LH, KEY = 'littleHelperFull', cap = window.Capacitor, native = !!window.LittleHelperNative || !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const get = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const set = function (o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), o))); } catch (e) { mem = Object.assign(mem, o); } }; let mem = {};
  const I = LH.iap = { id: LH.PRODUCT, native: native, price: '', busy: false }; let full = false;
  const store = function () { return window.LittleHelperStore; };
  I.canBuy = function () { return !!store(); };
  LH.full = function () { return full; };
  function apply() { const g = Object.assign({}, mem, get()), was = full; full = !!(g.owned || (!native && g.test)); if (full !== was && LH.onFull) LH.onFull(full); }
  const q = /[?&]unlock=(test|off)/.exec(location.search); if (q && !native) set({ test: q[1] === 'test' });
  apply();
  /* a failed look-up (no network) keeps the earlier answer: a bought game stays bought offline */
  I.refresh = function () { if (!store()) return Promise.resolve(); return Promise.all([store().price(I.id).catch(function () { return ''; }), store().owned(I.id).catch(function () { return null; })]).then(function (r) { I.price = r[0] || ''; if (r[1] !== null) { set({ owned: !!r[1] }); apply(); } }); };
  function run(name) {
    if (I.busy) return Promise.resolve('busy'); if (!store()) return Promise.resolve('none'); I.busy = true;
    return store()[name](I.id).then(function (ok) { I.busy = false; if (ok) { set({ owned: true }); apply(); } return ok ? 'ok' : 'none'; }, function (e) { I.busy = false; return e && (e.code === 'cancelled' || /cancel/i.test(e.message || '')) ? 'cancelled' : 'error'; });
  }
  I.buy = function () { return run('buy'); }; I.restore = function () { return run('restore'); };
  if (store()) I.refresh();
})();
