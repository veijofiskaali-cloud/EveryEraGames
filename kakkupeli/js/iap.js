'use strict';
/* Täysversio: yksi kertaostos. Pelin muu koodi kysyy vain KK.full() ja kutsuu KK.iap.buy / KK.iap.restore.
   Kaupan toteutus on vaihdettava sovitin: {name, price(), owned(), buy(), restore()}, jotka palauttavat Promisen.
   Natiivisovellus antaa sovittimen muuttujassa window.KakkulaStore (katso docs/IAP.md). */
(function () {
  const KEY = 'pikkuKakkulaTaysi', cap = window.Capacitor, build = window.KK_BUILD || {};
  /* Natiivisovellus: koonti on tehty lipulla --native tai sivu pyörii Capacitorin sisällä */
  const native = !!(build.native || (cap && cap.isNativePlatform && cap.isNativePlatform()) || (window.location && window.location.protocol === 'capacitor:'));
  const get = function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const set = function (o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), o))); } catch (e) { /* tila säilyy istunnon ajan */ } };
  const web = {
    name: 'web', price: function () { return Promise.resolve(''); }, owned: function () { return Promise.resolve(!!get().owned); },
    buy: function () { return Promise.reject(new Error('web')); }, restore: function () { return Promise.resolve(!!get().owned); }
  };
  const I = KK.iap = { productId: 'fi.everyeragames.pikkukakkula.taysversio', native: native, price: '', busy: false };
  const store = function () { return window.KakkulaStore || web; };
  I.canBuy = function () { return !!window.KakkulaStore; };
  function apply() { const before = KK.isFull, g = get(); KK.isFull = !!(g.owned || (!native && (g.dev || build.unlock))); if (before !== KK.isFull && KK.S) { KK.fillWaiting(); if (KK.render && KK.screen) KK.render(); } }
  /* Testiavaus selaimessa: ?unlock=1 avaa ja ?unlock=0 poistaa. Natiivisovelluksessa osoite ei vaikuta. */
  const q = /[?&]unlock=([01])/.exec(window.location ? window.location.search : ''); if (q && !native) set({ dev: q[1] === '1' });
  apply();
  I.refresh = function () {
    return Promise.all([store().price(I.productId).catch(function () { return ''; }), store().owned(I.productId).catch(function () { return null; })]).then(function (r) { I.price = r[0] || ''; if (r[1] !== null) { set({ owned: !!r[1] }); apply(); } });
  };
  function run(fn) {
    if (I.busy) return Promise.resolve('busy'); I.busy = true;
    return fn().then(function (ok) { I.busy = false; if (ok) { set({ owned: true }); apply(); } return ok ? 'ok' : 'none'; }, function (e) { I.busy = false; const c = e && (e.code || e.message || ''); return /pending/i.test(c) ? 'pending' : /cancel/i.test(c) ? 'cancelled' : 'error'; });
  }
  I.buy = function () { return run(function () { return store().buy(I.productId); }); };
  I.restore = function () { return run(function () { return store().restore(I.productId); }); };
  if (window.KakkulaStore) I.refresh();
})();
/* Aikuisten portti: kertolasku ja numeronäppäimet. Kolmen väärän jälkeen portti sulkeutuu hetkeksi. */
(function () {
  let a = 7, b = 8, typed = '', wrong = 0, until = 0, next = null, why = '';
  const roll = function () { a = 6 + Math.floor(Math.random() * 4); b = 3 + Math.floor(Math.random() * 7); typed = ''; };
  function show(msg) {
    KK.modal('<h2>🔒 Kysy aikuista</h2><p>' + why + '</p><div class="gateq">' + a + ' × ' + b + ' = <span class="gatea">' + (typed || '?') + '</span></div><p class="gatemsg" role="status">' + (msg || 'Kirjoita vastaus.') + '</p><div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return KK.B('gateKey', n, String(n)); }).join('') + KK.B('gateKey', 'x', '↩', '', 'aria-label="Pyyhi"') + KK.B('gateKey', 0, '0') + KK.B('gateOk', null, '✓', 'primary', 'aria-label="Valmis"') + '</div>' + KK.mid(KK.B('close', null, 'Takaisin peliin')), 'gate');
  }
  KK.gate = function (reason, fn) {
    if (Date.now() < until) { KK.toast('Portti on hetken kiinni. Yritä uudelleen pian.'); return; }
    why = reason; next = fn; wrong = 0; roll(); show(); KK.speak('Tämä on aikuisten asia. Pyydä aikuinen avuksi.');
  };
  KK.gateKey = function (v) { if (v === 'x') typed = typed.slice(0, -1); else if (typed.length < 3) typed += v; show(); };
  KK.gateOk = function () {
    if (!next || !typed) return; if (+typed === a * b) { const f = next; next = null; KK.gatePassed = Date.now(); KK.closeModal(); f(); return; }
    wrong++; if (wrong >= 3) { until = Date.now() + 30000; next = null; KK.closeModal(); KK.toast('Portti sulkeutui hetkeksi.'); return; } roll(); show('Ei aivan. Kokeile uutta laskua.');
  };
})();
