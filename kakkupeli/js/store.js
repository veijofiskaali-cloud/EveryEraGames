'use strict';
/* Pelitila, kolikot ja tilausten säännöt. Ei koske DOMiin, joten testattavissa Nodella. */
(function () {
  const KEY = 'pikkuKakkula1', PHOTOKEY = 'pikkuKakkulaKuvat';
  const DECOS = KK.DECOS, COLORS = KK.COLORS, TYPES = KK.TYPES, pick = KK.pick;
  const num = function (v, d) { return typeof v === 'number' && isFinite(v) ? v : d; };
  const obj = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : null; };

  KK.blank = function () {
    return { version: 2, avatar: 0, apron: '#4d7868', logo: '🍓', wall: 0, coins: 0, owned: KK.INITIAL.slice(), tools: [], completed: [], total: 0, gallery: [], active: null, difficulty: 0, sound: true, voice: true, music: true, mic: false, last: [], newItem: null, gift: 0, hearts: {}, baked: {}, waiting: [], nextId: 1 };
  };
  /* Koriste kakulla on joko pieni koriste {id}, iso koriste {top} tai kynttilä {can, c} */
  function okDeco(d) {
    if (!obj(d) || !isFinite(d.x) || !isFinite(d.y)) return false;
    return d.top ? KK.TOPPERS.some(function (t) { return t[0] === d.top; }) : d.can ? KK.CANDLES.some(function (t) { return t[0] === d.can; }) || /^n\d$/.test(d.can) : !!DECOS[d.id];
  }
  function okCake(a) {
    if (!obj(a) || !TYPES[a.type]) return null;
    a.decos = Array.isArray(a.decos) ? a.decos.filter(okDeco) : []; if (typeof a.marks !== 'string') a.marks = Array.isArray(a.marks) ? a.marks.filter(function (m) { return obj(m) && m.kind; }) : [];
    return a;
  }
  const okOrder = function (o) { return obj(o) && DECOS[o.id] && DECOS[o.other] && o.mode ? o : null; };
  KK.load = function () {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    const b = KK.blank(), S = KK.S = obj(s) ? Object.assign(b, s) : b, d = KK.blank();
    /* rikkoutunut tai vanha tallennus: jokainen kenttä palautetaan kelvolliseksi */
    Object.keys(d).forEach(function (k) { if (Array.isArray(d[k]) ? !Array.isArray(S[k]) : typeof d[k] === 'number' ? num(S[k], null) === null : obj(d[k]) && !obj(S[k])) S[k] = d[k]; });
    S.coins = Math.max(0, Math.floor(S.coins)); S.owned = S.owned.filter(function (id, i, l) { return DECOS[id] && l.indexOf(id) === i; }); if (S.owned.length < 2) S.owned = KK.INITIAL.slice();
    S.gallery = S.gallery.map(okCake).filter(Boolean).slice(0, 60);
    S.gallery.forEach(function (g) { if (!g.id) g.id = S.nextId++; if (typeof g.marks !== 'string') g.marks = KK.packMarks(g.marks); });
    S.gallery = S.gallery.slice(0, KK.ALBUM_MAX);
    const a = okCake(S.active); S.active = a && Array.isArray(a.ingredients) && a.step >= 0 && a.step <= 6 && (a.free || okOrder(a.order)) ? a : null;
    if (S.active) { if (!Array.isArray(a.history)) a.history = []; if (typeof a.marks === 'string') a.marks = KK.unpackMarks(a.marks); if (a.order) { const w = KK.CUSTOMERS.indexOf(a.order.customer); a.order.face = w < 0 ? 0 : w; } }
    S.waiting = S.waiting.filter(function (w) { return obj(w) && TYPES[w.type] && okOrder(w.order) && KK.WHO[w.order.face]; });
    if (S.newItem !== null && !DECOS[S.newItem]) S.newItem = null;
    S.version = 2;
    try { KK.photos = obj(JSON.parse(localStorage.getItem(PHOTOKEY) || 'null')) || {}; } catch (e) { KK.photos = {}; }
  };
  let timer = null;
  const put = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  /* Tilan loppuessa luovutaan vanhimmista pikkukuvista. Kakun resepti säilyy, joten kuva syntyy tarvittaessa uudelleen. */
  KK.saveNow = function () {
    clearTimeout(timer); timer = null; const S = KK.S;
    /* Peruutushistoriaa ei tallenneta: se voi olla satoja kilotavuja, ja sen kirjoittaminen joka muutoksella nykisi vanhalla iPadilla. */
    const json = function () { return JSON.stringify(S, function (k, v) { return k === 'history' ? [] : v; }); };
    if (put(KEY, json())) return true;
    for (let i = S.gallery.length - 1; i >= 0; i--) if (KK.photos[S.gallery[i].id]) { delete KK.photos[S.gallery[i].id]; put(PHOTOKEY, JSON.stringify(KK.photos)); if (put(KEY, json())) return true; }
    if (KK.toast) KK.toast('Tallennustila on täynnä. Voit jatkaa pelaamista.');
    return false;
  };
  KK.save = function () { if (!timer) timer = setTimeout(KK.saveNow, 150); };
  KK.savePhotos = function () {
    const ids = KK.S.gallery.map(function (g) { return String(g.id); }); Object.keys(KK.photos).forEach(function (k) { if (ids.indexOf(k) < 0) delete KK.photos[k]; });
    for (let i = ids.length; i >= 0; i--) { if (put(PHOTOKEY, JSON.stringify(KK.photos))) return true; if (i > 1) delete KK.photos[ids[i - 1]]; }
    return false;
  };

  /* ---------------------------------------- pursotukset tiiviinä tekstinä albumia varten */
  const KINDS = ['rose', 'star', 'sprinkle', 'paint', 'pearl', 'heart', 'mix', 'gold'];
  KK.packMarks = function (l) { return l.map(function (m) { return KINDS.indexOf(m.kind) + ',' + Math.round(m.x) + ',' + Math.round(m.y) + ',' + KK.colorIndex(m.color); }).join(';'); };
  KK.unpackMarks = function (t) { return !t ? [] : t.split(';').map(function (q) { const p = q.split(',').map(Number); return { kind: KINDS[p[0]] || 'rose', x: num(p[1], 300), y: num(p[2], 250), color: (COLORS[p[3]] || COLORS[0])[0] }; }); };
  KK.albumCake = function (g) { return Object.assign({}, g, { marks: typeof g.marks === 'string' ? KK.unpackMarks(g.marks) : g.marks }); };
  /* Lisää kakun albumiin tai päivittää saman kakun aiemman kuvan */
  KK.toAlbum = function (a, more) {
    const S = KK.S, g = Object.assign({ id: a.albumId || S.nextId++, type: a.type, color: a.color, decos: JSON.parse(JSON.stringify(a.decos)), marks: KK.packMarks(a.marks), rotation: a.rotation, layers: a.layers, cut: a.cut, plate: a.plate, mold: a.mold, flavor: a.flavor, fill: a.fill, filling: a.filling, date: new Date().toLocaleDateString('fi-FI'), who: a.order ? a.order.face : null }, more || {});
    a.albumId = g.id; delete KK.photos[g.id];
    S.gallery = [g].concat(S.gallery.filter(function (x) { return x.id !== g.id; })).slice(0, KK.ALBUM_MAX);
    return g;
  };

  /* ---------------------------------------- mitä on käytössä */
  KK.has = function (id) { return !id || KK.S.tools.includes(id); };
  KK.full = function () { return !!KK.isFull; };                 // iap.js asettaa
  /* 'ok' = saa leipoa, 'coins' = avataan kolikoilla, 'full' = kuuluu täysversioon */
  KK.lock = function (t) { const q = TYPES[t]; return q.pack ? (KK.full() ? 'ok' : 'full') : q.cost ? (KK.has('cake_' + q.key) ? 'ok' : 'coins') : 'ok'; };
  KK.canBake = function (t) { return KK.lock(t) === 'ok'; };
  KK.bakeable = function () { return TYPES.map(function (q, i) { return i; }).filter(KK.canBake); };
  KK.ownColors = function () { return COLORS.filter(function (c, i) { return i < 6 || KK.has('c_' + i); }); };
  KK.ownToppers = function () { return KK.TOPPERS.filter(function (t, i) { return i < 2 || KK.has('top_' + t[0]); }); };
  KK.ownCandles = function () { return KK.CANDLES.filter(function (t, i) { return i < 1 || KK.has('can_' + t[0]); }); };
  KK.bakeMs = function () { return KK.has('oven') ? KK.BAKE_MS / 2 : KK.BAKE_MS; };
  KK.mixNeed = function () { return KK.has('mixer') ? 4 : 8; };

  /* ---------------------------------------- kolikot */
  KK.orderCoins = function (a) {
    const o = a.order; return (o.mode === 'banquet' ? 6 : 3) + (TYPES[a.type].special ? 1 : 0) + (o.mode === 'birthday' ? 1 : 0) + (KK.S.difficulty ? 1 : 0) + (KK.has('tip') ? 1 : 0);
  };
  /* Valmiin kakun palkkio: {coins, first}. Ensimmäinen kakku jokaista lajia antaa kolme lisäkolikkoa. */
  KK.payCake = function (a) {
    if (a.remix) return { coins: 0, first: false };   // uudelleen koristeltu kakku on jo maksettu
    const S = KK.S, key = TYPES[a.type].key, first = !S.baked[key], coins = (a.free ? 2 : KK.orderCoins(a)) + (first ? 3 : 0);
    S.baked[key] = (S.baked[key] || 0) + 1; S.coins += coins; return { coins: coins, first: first };
  };
  KK.price = function (kind, id) { const g = kind === 'good' ? KK.good(id) : null; return kind === 'deco' ? 3 : kind === 'pack' ? 6 : g ? g[3] : Infinity; };
  KK.purchase = function (kind, id) {
    const S = KK.S, cost = KK.price(kind, id); if (S.coins < cost) return false;
    if (kind === 'good') { if (S.tools.includes(id)) return false; S.tools.push(id); const w = /^wall(\d)$/.exec(id); if (w) S.wall = +w[1]; }
    else { const ids = kind === 'pack' ? KK.packIds(+id) : [+id]; if ((kind === 'pack' && ids.length !== 3) || ids.some(function (x) { return S.owned.includes(x); })) return false; S.owned = S.owned.concat(ids); S.newItem = ids[0]; }
    S.coins -= cost; return true;
  };

  /* ---------------------------------------- tilaukset */
  const PARTYGROUPS = { 1: [4], 2: [0], 3: [7], 4: [1, 2, 3, 5, 6], 7: [4, 9, 0], 8: [2, 12, 0], 9: [1, 3, 5, 6] };
  KK.makeOrder = function (type, mission, who) {
    const S = KK.S, party = mission === null || mission === undefined ? null : Math.floor(mission / 5), face = who === undefined ? Math.floor(Math.random() * KK.WHO.length) : who;
    const groups = party !== null ? PARTYGROUPS[party] : TYPES[type].groups && Math.random() < .5 ? TYPES[type].groups : KK.WHO[face].groups;
    let allowed = groups ? S.owned.filter(function (id) { return groups.includes(DECOS[id].group); }) : S.owned.slice();
    if (!allowed.length) allowed = S.owned.slice();
    const fresh = allowed.filter(function (x) { return !S.last.includes(x); });
    const id = S.newItem !== null && S.owned.includes(S.newItem) ? S.newItem : pick(fresh.length ? fresh : allowed);
    let mode = party === null
      ? pick(S.difficulty ? ['picture', 'color', 'count', 'pair', 'sequence', 'repair', 'surprise', 'birthday', 'topper', 'sprinkle'] : ['picture', 'picture', 'picture', 'birthday', 'topper', 'sprinkle'])
      : party === 6 ? 'birthday' : ['picture', 'color', 'count', 'repair', 'surprise'][mission % 5];
    if (party === 5 && mission % 5 === 4) mode = 'banquet';
    if (party !== null && party !== 6 && S.difficulty && mission % 5 === 3) mode = 'sequence';
    const other = pick(S.owned.filter(function (x) { return x !== id; }));
    const count = mode === 'count' ? pick([2, 3, 4, 5]) : mode === 'birthday' ? (party === 6 ? mission % 5 + 1 : pick(S.difficulty ? [3, 4, 5, 6, 7] : [1, 2, 3, 4, 5])) : mode === 'pair' || mode === 'sequence' ? 2 : 1;
    S.last = S.last.slice(-2).concat([id]); S.newItem = null;
    const o = { customer: KK.WHO[face].name, face: face, id: id, other: other, count: count, mode: mode, color: mode === 'color' || S.difficulty ? pick(KK.ownColors())[0] : null, mission: party === null ? null : mission, served: 0 };
    if (mode === 'topper') o.top = pick(KK.ownToppers())[0];
    return o;
  };
  /* Kolme asiakasta odottaa tiskillä. Toiveena lempikakku, jos sen saa jo leipoa. */
  KK.fillWaiting = function () {
    const S = KK.S; S.waiting = S.waiting.filter(function (w) { return KK.canBake(w.type); }).slice(0, 3);
    while (S.waiting.length < 3) {
      const busy = S.waiting.map(function (w) { return w.order.face; }).concat(S.served || [], S.active && S.active.order ? [S.active.order.face] : []);
      const faces = KK.WHO.map(function (w, i) { return i; }).filter(function (i) { return !busy.includes(i); }), least = Math.min.apply(null, faces.map(function (i) { return S.hearts[i] || 0; }));
      const face = pick(faces.filter(function (i) { return (S.hearts[i] || 0) === least; })), types = S.waiting.map(function (w) { return w.type; });
      const likes = KK.WHO[face].likes.filter(KK.canBake), fresh = likes.filter(function (t) { return !types.includes(t); }), type = pick(fresh.length ? fresh : likes.length ? likes : KK.bakeable());
      S.waiting.push({ type: type, order: KK.makeOrder(type, null, face) });
    }
    return S.waiting;
  };
  KK.newCake = function (type, free, order) {
    return { type: type, free: free, order: order, step: 0, ingredients: [], mix: 0, flavor: 0, mold: 0, layers: 2, color: null, fill: null, decos: [], marks: [], rotation: 0, history: [], cut: false };
  };
  const topName = function (k) { return KK.TOPPERS.filter(function (t) { return t[0] === k; })[0][1]; };
  KK.candles = function (a) { return a.decos.filter(function (d) { return d.can; }); };
  /* Numerokynttilä merkitsee ikää, muut lasketaan yksitellen */
  KK.candleAge = function (a) { const l = KK.candles(a), n = l.filter(function (d) { return d.can[0] === 'n'; }); return n.length ? (n.length === 1 && n.length === l.length ? +n[0].can[1] : -1) : l.length; };
  KK.isSprinkle = function (k) { return KK.SPRINKLES.some(function (q) { return q[0] === k; }); };
  KK.orderText = function (a) {
    if (a.free) return 'Saat tehdä juuri sellaisen kakun kuin haluat.';
    const o = a.order, n = DECOS[o.id].name, m = DECOS[o.other].name;
    let t = TYPES[a.type].name + '. ' + (o.color ? KK.colorName(o.color) + ' kuorrutus. ' : '');
    if (o.mode === 'sequence') t += 'Lisää vasemmalta oikealle ' + [n, m, n, m].join(', ') + '.';
    else if (o.mode === 'pair') t += 'Lisää kaksi koristetta eri puolille kakkua. ' + n + '.';
    else if (o.mode === 'repair') t += 'Aseta ' + n + ' takaisin kakulle.';
    else if (o.mode === 'surprise') t += 'Yllätä minut! Käytä koristetta ' + n + '.';
    else if (o.mode === 'birthday') t += 'Täytän ' + o.count + (o.count === 1 ? ' vuoden. Laita kakulle yksi kynttilä.' : ' vuotta. Laita kakulle ' + o.count + ' kynttilää.');
    else if (o.mode === 'topper') t += 'Laita kakulle iso koriste: ' + topName(o.top) + '.';
    else if (o.mode === 'sprinkle') t += 'Ripottele kakulle paljon strösseleitä.';
    else t += 'Lisää ' + o.count + ' ' + n.toLowerCase() + '-koristetta.';
    return t + (o.mode === 'banquet' ? ' Juhlaan tarvitaan kaksi kakkua.' : '');
  };
  /* Tilauksen vaatimukset. Järjestys luetaan niin kuin lapsi sen näkee: myös käännetty kakku vasemmalta oikealle. */
  KK.checks = function (a) {
    if (a.free) return [];
    const o = a.order, req = [], vx = function (d) { return a.rotation ? 600 - d.x : d.x; };
    const ds = a.decos.filter(function (d) { return d.id === o.id; });
    /* n = montako tarvitaan, have = montako on. Avustetulla tasolla yhden koristeen tilaukseen kelpaa useampikin; laskutehtävissä liika kerrotaan lapselle (over). */
    const need = function (q, n, have, loose) { q.n = n; q.have = have; q.ok = loose ? have >= n : have === n; q.over = !q.ok && have > n; return q; };
    if (o.color) req.push({ icon: '🎨', label: KK.colorName(o.color), swatch: o.color, ok: a.color === o.color });
    if (o.mode === 'sequence') {
      const ids = a.decos.slice().sort(function (x, y) { return vx(x) - vx(y); }).map(function (d) { return d.id; }).filter(function (id) { return id === o.id || id === o.other; });
      req.push({ icon: '🔁', label: [o.id, o.other, o.id, o.other].map(function (id) { return DECOS[id].emoji; }).join(' '), say: [o.id, o.other, o.id, o.other].map(function (id) { return DECOS[id].name; }).join(', '), ok: ids.length === 4 && ids.every(function (id, i) { return id === (i % 2 ? o.other : o.id); }) });
    } else if (o.mode === 'birthday') { const age = KK.candleAge(a); req.push(need({ icon: '#candle', label: o.count + (o.count === 1 ? ' kynttilä' : ' kynttilää') }, o.count, age < 0 ? KK.candles(a).length : age)); if (age < 0) req[req.length - 1].ok = false; }
    else if (o.mode === 'topper') req.push({ icon: '#top_' + o.top, label: topName(o.top), ok: a.decos.some(function (d) { return d.top === o.top; }) });
    else if (o.mode === 'sprinkle') req.push(need({ icon: '#sprinkle', label: 'Strösselit' }, 5, Math.min(5, a.marks.filter(function (m) { return KK.isSprinkle(m.kind); }).length)));
    else req.push(need({ icon: DECOS[o.id].emoji, label: o.count + ' × ' + DECOS[o.id].name, tell: DECOS[o.id].name + ', ' + o.count + (o.count === 1 ? ' kappale' : ' kappaletta') }, o.count, ds.length, o.count === 1 && !KK.S.difficulty));
    if (o.mode === 'pair') req.push({ icon: '↔️', label: 'Molemmille puolille', ok: ds.some(function (d) { return d.x < 285; }) && ds.some(function (d) { return d.x > 315; }) });
    if (o.mode === 'banquet') req.push({ icon: '🎂', label: 'Kakku ' + (o.served + 1) + ' / 2', ok: true });
    return req;
  };
  KK.packIds = function (group) {
    return DECOS.filter(function (d) { return d.group === group && !KK.S.owned.includes(d.id); }).slice(0, 3).map(function (d) { return d.id; });
  };
  KK.checkpoint = function () {
    const a = KK.S.active;
    a.history.push(JSON.stringify({ decos: a.decos, marks: a.marks, color: a.color }));
    if (a.history.length > 25) a.history.shift();
    /* muistiraja: paljon pursotettu kakku pitää vähemmän peruutusaskelia */
    let size = a.history.reduce(function (n, h) { return n + h.length; }, 0); while (size > 400000 && a.history.length > 3) size -= a.history.shift().length;
  };
})();
