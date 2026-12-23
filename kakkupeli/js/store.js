'use strict';
/* Pelitila ja tilausten säännöt. Ei koske DOMiin, joten testattavissa Nodella. */
(function () {
  const KEY = 'pikkuKakkula1';
  const DECOS = KK.DECOS, COLORS = KK.COLORS, TYPES = KK.TYPES, pick = KK.pick;

  KK.blank = function () {
    return { version: 1, avatar: 0, apron: '#4d7868', logo: '🍓', wall: 0, coins: 0, owned: KK.INITIAL.slice(), tools: [], completed: [], total: 0, gallery: [], active: null, difficulty: 0, sound: true, voice: true, last: [], newItem: null, gift: 0 };
  };
  KK.load = function () {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    const b = KK.blank();
    KK.S = s && typeof s === 'object' ? Object.assign(b, s) : b;
    ['owned', 'tools', 'completed', 'gallery', 'last'].forEach(function (k) { if (!Array.isArray(KK.S[k])) KK.S[k] = KK.blank()[k]; });
  };
  let timer = null;
  KK.saveNow = function () {
    clearTimeout(timer); timer = null;
    try { localStorage.setItem(KEY, JSON.stringify(KK.S)); } catch (e) { if (KK.toast) KK.toast('Tallennustila on täynnä. Voit jatkaa pelaamista.'); }
  };
  KK.save = function () { if (!timer) timer = setTimeout(KK.saveNow, 150); };

  KK.makeOrder = function (type, mission) {
    const S = KK.S, party = mission === null ? null : Math.floor(mission / 5);
    let allowed = S.owned.filter(function (id) {
      const g = DECOS[id].group;
      return party === 1 ? g === 4 : party === 2 ? g === 0 : party === 3 ? g === 7 : party === 4 ? [1, 2, 3, 5, 6].includes(g) : true;
    });
    if (!allowed.length) allowed = S.owned.slice();
    const fresh = allowed.filter(function (x) { return !S.last.includes(x); });
    const id = S.newItem !== null && S.owned.includes(S.newItem) ? S.newItem : pick(fresh.length ? fresh : allowed);
    let mode = mission === null
      ? (S.difficulty ? pick(['picture', 'color', 'count', 'pair', 'sequence', 'repair', 'surprise']) : 'picture')
      : ['picture', 'color', 'count', 'repair', 'surprise'][mission % 5];
    if (mission !== null && party === 5 && mission % 5 === 4) mode = 'banquet';
    if (mission !== null && S.difficulty && mission % 5 === 3) mode = 'sequence';
    const other = pick(S.owned.filter(function (x) { return x !== id; }));
    const count = mode === 'count' ? pick([2, 3, 4, 5]) : mode === 'pair' || mode === 'sequence' ? 2 : 1;
    S.last = S.last.slice(-2).concat([id]);
    S.newItem = null;
    return { customer: pick(KK.CUSTOMERS), face: Math.floor(Math.random() * 8), id: id, other: other, count: count, mode: mode, color: mode === 'color' || S.difficulty ? pick(COLORS)[0] : null, mission: mission, served: 0 };
  };
  KK.newCake = function (type, free, order) {
    return { type: type, free: free, order: order, step: 0, ingredients: [], mix: 0, flavor: 0, mold: 0, layers: 2, color: null, fill: null, decos: [], marks: [], rotation: 0, history: [], cut: false };
  };
  KK.orderText = function (a) {
    if (a.free) return 'Saat tehdä juuri sellaisen kakun kuin haluat.';
    const o = a.order, n = DECOS[o.id].name, m = DECOS[o.other].name;
    let t = TYPES[a.type].name + '. ' + (o.color ? KK.colorName(o.color) + ' kuorrutus. ' : '');
    if (o.mode === 'sequence') t += 'Lisää vasemmalta oikealle ' + [n, m, n, m].join(', ') + '.';
    else if (o.mode === 'pair') t += 'Lisää kaksi koristetta eri puolille kakkua. ' + n + '.';
    else if (o.mode === 'repair') t += 'Aseta ' + n + ' takaisin kakulle.';
    else if (o.mode === 'surprise') t += 'Yllätä minut! Käytä koristetta ' + n + '.';
    else t += 'Lisää ' + o.count + ' ' + n.toLowerCase() + '-koristetta.';
    return t + (o.mode === 'banquet' ? ' Juhlaan tarvitaan kaksi kakkua.' : '');
  };
  /* Tilauksen vaatimukset. Järjestys luetaan niin kuin lapsi sen näkee: myös käännetty kakku vasemmalta oikealle. */
  KK.checks = function (a) {
    if (a.free) return [];
    const o = a.order, req = [], vx = function (d) { return a.rotation ? 600 - d.x : d.x; };
    const ds = a.decos.filter(function (d) { return d.id === o.id; });
    if (o.color) req.push({ icon: '🎨', label: KK.colorName(o.color), swatch: o.color, ok: a.color === o.color });
    if (o.mode === 'sequence') {
      const ids = a.decos.slice().sort(function (x, y) { return vx(x) - vx(y); }).map(function (d) { return d.id; }).filter(function (id) { return id === o.id || id === o.other; });
      req.push({ icon: '🔁', label: [o.id, o.other, o.id, o.other].map(function (id) { return DECOS[id].emoji; }).join(' '), say: [o.id, o.other, o.id, o.other].map(function (id) { return DECOS[id].name; }).join(', '), ok: ids.length === 4 && ids.every(function (id, i) { return id === (i % 2 ? o.other : o.id); }) });
    } else req.push({ icon: DECOS[o.id].emoji, label: o.count + ' × ' + DECOS[o.id].name, ok: ds.length === o.count });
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
  };
})();
